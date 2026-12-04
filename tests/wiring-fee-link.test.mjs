import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// 🔁 ค่าช่างแต่ละแถวผูกกับรอบเข้าหน้างาน (forRound) — อัง 2026-11-24, SO6901444
const source = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const context = vm.createContext({
  effectiveInstallDate: p => p.installDate,
  _instAssigns: p => p.installAssignments || [],
  _instAsgAmt: a => (a.free ? 0 : (Number(a.price) || 0) + (Number(a.extraCost) || 0)),
  _crewIsInhouse: p => p.installCrew === 'inhouse',
  _retAway: p => !!p.returnedTo,
  escapeAttr: s => String(s), escapeHTML: s => String(s), displayDate: s => String(s),
});
const grab = (marker) => {
  const start = source.indexOf(marker);
  assert.ok(start >= 0, 'missing ' + marker);
  const lineEnd = source.indexOf('\n', start);
  const end = source.slice(start, lineEnd).includes('}') || marker.startsWith('const ') ? lineEnd : source.indexOf('\n}', start) + 2;
  vm.runInContext(source.slice(start, end).replace(/^const /, 'var '), context);
};
grab('const _WIRING_NOTE_RE'); grab('const _ROUND_TYPE_LBL');
for (const name of ['_visitTimeline', '_visitNumber', '_visitTypeLabel', '_assignmentRoundSeq', '_installRounds', '_needsWiringRound', '_asgRound', '_asgLegacyWiring', '_isWiringAsg', '_wiringDone', '_instAsgReady', '_hasWiringJob', '_wiringFeePending', '_asgRoundOptions', '_reconcileRoundAssigns']) grab(`function ${name}(`);
const R = (code) => vm.runInContext(code, context);
let n = 0; const eq = (code, want, msg) => { assert.deepEqual(R(code), want, msg); n++; };

// ① ข้อมูลจริง SO6901444 (ย่อ): แถว 1500 หมายเหตุ ทำซัพพอร์/ร้อยสายไฟ ยังไม่เคยเลือกรอบ · รอบร้อยสายไฟเสร็จ · ยังไม่ติดตั้ง
context.so = {
  needWiring: true, soReleased: true, installCrew: 'outside', stages: { STEP: { installApproved: false } },
  installRounds: [{ seq: 2, type: 'wiring', done: true, charge: false, fee: 0 }],
  installAssignments: [{ id: 'a1', price: 5000, note: '' }, { id: 'a2', price: 1500, note: 'ทำซัพพอร์/ร้อยสายไฟ' }],
};
eq('_instAsgReady(so, so.installAssignments[0])', false, 'ค่าติดตั้งหลักยังรอติดตั้งเสร็จ');
eq('_instAsgReady(so, so.installAssignments[1])', true, 'แถวเก่า หมายเหตุร้อยสายไฟ → จ่ายได้เลย ไม่ต้องเปิดแก้');
eq('_wiringFeePending(so)', false, 'มีค่าร้อยสายไฟแล้ว ไม่เตือน');
eq('/<option value="2" selected/.test(_asgRoundOptions(so, so.installAssignments[1]))', true, 'ช่องเลือกเดารอบร้อยสายไฟไว้ให้');

// ② หลายรอบ คนละงาน: รอบ 2 ร้อยสายไฟเสร็จ · รอบ 3 แก้งานยังไม่เสร็จ · รอบ 4 แก้งานไม่เก็บเงิน (ไม่มีแถว)
context.multi = {
  stages: { STEP: { installApproved: false } },
  installRounds: [
    { seq: 2, type: 'wiring', done: true }, { seq: 3, type: 'rework', done: false }, { seq: 4, type: 'rework', done: true, charge: false },
  ],
  installAssignments: [
    { id: 'm', price: 5000, forRound: null, note: 'ร้อยสายไฟ+ติดตั้ง' },
    { id: 'w', price: 1500, forRound: 2 }, { id: 'r', price: 800, forRound: 3 },
  ],
};
eq('_instAsgReady(multi, multi.installAssignments[0])', false, 'เลือกติดตั้งหลักแล้ว หมายเหตุมีคำร้อยสายไฟก็ไม่ปล่อยก่อน');
eq('_instAsgReady(multi, multi.installAssignments[1])', true, 'รอบร้อยสายไฟเสร็จ → จ่าย');
eq('_instAsgReady(multi, multi.installAssignments[2])', false, 'รอบแก้งานยังไม่เสร็จ → ยังไม่จ่าย');
R('multi.installRounds[1].done = true');
eq('_instAsgReady(multi, multi.installAssignments[2])', true, 'รอบแก้งานเสร็จ → จ่าย');
R('multi.installRounds[0].done = false; multi.stages.STEP.installApproved = true');
eq('_instAsgReady(multi, multi.installAssignments[1])', false, 'ค่าร้อยสายไฟรอรอบร้อยสายไฟเสร็จเท่านั้น');
eq('_instAsgReady(multi, { price: 1, forRound: 9 })', false, 'รอบที่หาไม่พบต้องไม่ใช้สถานะเสร็จของรอบแรก');

// ③ ขายติ๊กร้อยสายไฟ → เตือนจัดซื้อ · ช่องเลือกมี「สร้างรอบใหม่」
context.fresh = { needWiring: true, soReleased: true, stages: {}, installAssignments: [] };
eq('_wiringFeePending(fresh)', true, 'ขายติ๊กแล้วเด้งไปจัดซื้อ');
eq('/value="wiring-new" selected/.test(_asgRoundOptions(fresh, { pickWiring: true }))', true, 'เปิดจากกล่องเตือน → เลือกสร้างรอบร้อยสายไฟไว้ให้');
eq('_wiringFeePending({ ...fresh, wiringNoFee: true })', false, 'ร้อยเอง ไม่มีค่า → ออก');
eq('_wiringFeePending({ ...fresh, installCrew: "inhouse" })', false, 'ช่างบริษัทไม่เข้าจัดซื้อ');
eq('_wiringFeePending({ ...fresh, soReleased: false })', false, 'ยังเป็นใบเสนอราคา ไม่เตือน');
eq('_wiringFeePending({ ...fresh, installAssignments: [{ price: 900, forRound: 5 }], installRounds: [{ seq: 5, type: "wiring" }] })', false, 'มีแถวผูกรอบร้อยสายไฟแล้ว ไม่เตือน');

// ④ รอบที่ตั้งเก็บเงินในตารางรอบไว้แล้ว ไม่ให้เลือกซ้ำ · ผูกแถวเองแล้ว ระบบไม่สร้างแถวซ้ำ (กันจ่ายสองรอบ)
context.chg = { installRounds: [{ seq: 2, type: 'rework', charge: true, fee: 700, installerId: 'x' }], installAssignments: [{ id: 'a', price: 700, forRound: 2 }] };
eq('/value="2"/.test(_asgRoundOptions(chg, {}))', false, 'รอบเก็บเงินแล้วไม่อยู่ในตัวเลือก');
eq('_reconcileRoundAssigns(chg).length', 1, 'ไม่สร้างแถวค่ารอบซ้ำกับแถวที่ผูกเอง');
context.chg2 = { installRounds: context.chg.installRounds, installAssignments: [{ id: 'a', price: 5000 }] };
eq('_reconcileRoundAssigns(chg2).length', 2, 'ไม่ได้ผูกเอง → ระบบสร้างแถวค่ารอบเหมือนเดิม');
eq('_instAsgReady({ installRounds: [{ seq: 3, type: "wiring", done: false }], stages: { STEP: { installApproved: true } } }, { roundSeq: 3, price: 1 })', false, 'แถวจากตารางรอบใช้กติกาเดิม');
console.log(`✅ wiring-fee-link.test.mjs PASS (${n} assertions)`);
