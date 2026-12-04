const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const context = vm.createContext({ Intl, Date });
vm.runInContext(fs.readFileSync(path.join(root, 'shared/debt-followup.js'), 'utf8').replace(/export /g, ''), context);
const today = '2026-11-19';
const alerts = ps => JSON.parse(JSON.stringify(context.debtFollowupAlerts(ps, today)));
const p = (date, extra = {}) => ({ id: 'p1', debtNextDate: date, debtNextAt: '2026-11-10T03:00:00Z', ...extra });
const fu = (at, extra = {}) => ({ at, by: 'Test collector', note: 'Called customer', ...extra });
let count = 0;
function check(name, test) { test(); console.log('PASS', name); count++; }
for (const [date, days] of [['2026-11-16', -3], ['2026-11-18', -1], [today, 0], ['2026-11-20', 1], ['2026-11-22', 3]]) {
  check(`remind ${date} with correct calendar difference ${days}`, () => assert.equal(alerts([p(date)])[0].days, days));
}
check('4 days away is not yet shown', () => assert.equal(alerts([p('2026-11-23')]).length, 0));
check('no schedule, invalid dates and impossible leap date create no alerts', () => {
  for (const date of ['', null, '19/11/2026', '2026-02-30', '2026-13-01', '2026-11-31']) assert.equal(alerts([p(date)]).length, 0);
});
check('calendar day changes at Bangkok midnight, independent of device timezone', () => {
  assert.equal(context.debtBangkokDay(new Date('2026-11-18T16:59:59Z')), '2026-11-18');
  assert.equal(context.debtBangkokDay(new Date('2026-11-18T17:00:00Z')), today);
});
check('completed contact on/after appointment suppresses overdue reminder', () => {
  assert.equal(alerts([p('2026-11-18', { debtFollowUps: [fu('2026-11-18T02:00:00Z')] })]).length, 0);
});
check('note before the appointment does not satisfy it', () => {
  assert.equal(alerts([p(today, { debtFollowUps: [fu('2026-11-17T02:00:00Z')] })])[0].round, 2);
});
check('document-only updates do not count as follow-ups', () => {
  assert.equal(alerts([p('2026-11-18', { updatedAt: today, docDoneAt: today, debtFollowUps: [{ at: today }] })])[0].round, 1);
});
check('individual contact does not clear another invoice appointment', () => {
  const result = alerts([p('2026-11-18', { debtFollowUps: [fu('2026-11-18T02:00:00Z')] }), p('2026-11-18', { id: 'p2' })]);
  assert.deepEqual(result[0].ids, ['p2']);
});
check('company follow-up covers all company invoices and is counted once', () => {
  const entries = [fu('2026-11-17T02:00:00Z', { scope: 'company', kind: 'progress' }), fu('2026-11-17T02:00:00Z', { scope: 'company' })];
  const ps = [p(today, { debtFollowUps: entries }), p(today, { id: 'p2', debtFollowUps: entries })];
  assert.equal(alerts(ps)[0].round, 2); assert.deepEqual(alerts(ps)[0].ids, ['p1', 'p2']);
  ps[0].debtFollowUps.push(fu('2026-11-19T02:00:00Z', { scope: 'company' }));
  assert.equal(alerts(ps).length, 0);
});
check('new appointment after previous contact is not accidentally cleared', () => {
  assert.equal(alerts([p('2026-11-18', { debtNextAt: '2026-11-19T04:00:00Z', debtFollowUps: [fu('2026-11-19T02:00:00Z')] })]).length, 1);
});
check('saving a late contact with same timestamp as company schedule clears it', () => {
  assert.equal(alerts([p('2026-11-18', { debtNextAt: '2026-11-19T04:00:00Z', debtFollowUps: [fu('2026-11-19T04:00:00Z')] })]).length, 0);
});
check('legacy records without schedule timestamp still work', () => {
  assert.equal(alerts([p('2026-11-18', { debtNextAt: '', debtFollowUps: [fu('2026-11-18T02:00:00Z')] })]).length, 0);
});
check('future-dated history cannot falsely complete a reminder', () => {
  assert.equal(alerts([p(today, { debtFollowUps: [fu('2026-11-25T02:00:00Z')] })])[0].round, 1);
});
check('different appointment dates remain visible, earliest overdue first', () => {
  assert.deepEqual(alerts([p('2026-11-22'), p('2026-11-17', { id: 'p2' }), p(today, { id: 'p3' })]).map(a => a.days), [-2, 0, 3]);
});
check('rendering reminders never mutates saved orders', () => {
  const ps = [p('2026-11-18', { debtFollowUps: [fu('2026-11-17T02:00:00Z')] })], before = JSON.stringify(ps);
  alerts(ps); assert.equal(JSON.stringify(ps), before);
});
const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
const ui = vm.createContext({ debtFollowupAlerts: ps => context.debtFollowupAlerts(ps, today),
  _curDebtCard: 'a-debt', _debtDateShort: s => s.split('-').reverse().join('/'),
  encArg: s => encodeURIComponent(s).replaceAll("'", '%27'), escapeHTML: esc, escapeAttr: esc,
  window: {}, _debtGrpExpanded: new Set(), _debtOwed: p => p.value || 0,
  _debtGrpKeyOf: () => 'ตัวอย่าง', _debtGrpLabel: s => s,
  _debtIsOverdue: () => false, _ownerNameResigned: () => false,
  _debtRenderCompany: () => '<div>Expanded company</div>',
});
const from = source.indexOf('function _debtFollowAlertHTML('), to = source.indexOf('function _debtRenderCompany(', from);
vm.runInContext(source.slice(from, to), ui);
const groups = { 'บริษัทตัวอย่าง A': [p('2026-11-17', { value: 12500 })], 'บริษัทตัวอย่าง B': [p(today, { id: 'p2', value: 8000 })], 'บริษัทตัวอย่าง C': [p('2026-11-22', { id: 'p3', value: 3000 })] };
const render = () => ui._debtRenderByGroup(Object.keys(groups), groups, true, false, 'debt');
check('both requested cards show overdue/today/soon inside collapsed group headers', () => {
  for (const card of ['a-debt', 'a-debt-month']) {
    ui._curDebtCard = card; const html = render();
    for (const expected of ['debt-follow-alerts', 'is-overdue', 'is-today', 'is-soon', 'เลยกำหนดติดตามด่วน', 'ครั้งที่ 1', '22/11/2026']) assert.ok(html.includes(expected), expected);
    assert.ok(!html.includes('Expanded company')); assert.ok(html.includes('฿23,500'));
    assert.ok(html.includes('event.stopPropagation()')); assert.ok(html.includes('_debtOpenCompany'));
  }
});
check('other cards keep their existing group headers without new reminders', () => {
  for (const card of ['s-debt', 'a-debt-notdue', 's-debt-month']) { ui._curDebtCard = card; assert.ok(!render().includes('debt-follow-alerts')); }
});
check('company names are escaped in alert text and click arguments', () => {
  ui._curDebtCard = 'a-debt'; const html = ui._debtFollowAlertHTML("<script>unsafe</script>'", groups['บริษัทตัวอย่าง A']);
  assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;')); assert.ok(html.includes('%27'));
});
if (process.argv[2]) {
  ui._curDebtCard = 'a-debt';
  const css = fs.readFileSync(path.join(root, 'styles/debt-followup.css'), 'utf8');
  const block = render();
  const mobile = `<html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:12px;font-family:Tahoma,sans-serif}${css}</style>${block}</html>`;
  fs.writeFileSync(process.argv[2], `<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ทดสอบแจ้งเตือนติดตามหนี้</title><style>body{margin:24px;background:#f8fafc;font-family:Tahoma,sans-serif;color:#1e293b}h1{font-size:24px}h2{font-size:17px}p{line-height:1.7}${css}</style><h1>แจ้งเตือนนัดติดตามหนี้</h1><p>ตัวอย่างทดสอบในเครื่อง · ข้อมูลสังเคราะห์ · วันนี้ 19/11/2026 · ยังไม่ใช่เว็บจริง</p><h2>📌 ติดตามหนี้เก่า</h2>${block}<h2>📅 หนี้รายเดือน</h2>${block}<h2>ตัวอย่างจอมือถือ</h2><iframe title="ตัวอย่างมือถือ" style="width:375px;height:600px;border:1px solid #cbd5e1;border-radius:16px" srcdoc="${esc(mobile)}"></iframe></html>`);
}
console.log(`${count} cases passed; no live writes.`);
