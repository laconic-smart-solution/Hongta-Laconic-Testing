const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const context = {
  hd: (p, key) => !!String(p.stages?.[key]?.docNumber || '').trim(),
  _isPartialPaid: () => false, _billAcceptedByHuman: () => true,
  _ivbEver: () => false, _isCrWait: () => false, escapeHTML: s => s,
  computeRERemaining: p => p.value,
  _debtGotAmt: p => Number(p.stages?.PAID?.paidAmount) || 0,
};
vm.createContext(context);
for (const name of ['_paidFlagRolledBack', '_gotPaid', '_biMissing', '_billDocsReadyP', '_orderDeptLabel', '_whichCard', '_flowStepHTML', 'isOutstandingTracking']) {
  const fn = source.match(new RegExp('function ' + name + '\\([^\\n]*\\) \\{[\\s\\S]*?\\n\\}'));
  assert.ok(fn, name); vm.runInContext(fn[0], context);
}
vm.runInContext(source.match(/function _biReady\(p\) \{[^\n]+/)[0], context);
const classifier = source.match(/const _acctStage = (p => \{[\s\S]*?\n      \});/);
assert.ok(classifier); context.classify = vm.runInContext('(' + classifier[1] + ')', context);
const sample = () => ({
  docNumber: 'SO0000001', value: 15515, status: 'paid', statusText: 'จ่ายเงินแล้ว', currentStage: 'BI',
  closeStatus: '', docQT: true, docPO: true, hasPhoto: true, deliveryDone: false,
  stages: { IV: { docNumber: 'IV-test' }, BI: { docNumber: 'BI-test', amount: 15515, dueDate: '2026-11-27' },
    PAID: { status: 'pending', startDate: '2026-08-31', amount: 15515, paidAmount: 0, paidDate: '', docNumber: '' } },
});
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS', name); }
check('stale paid flag and RE document date do not prove receipt after rollback to BI', () => {
  const p = sample(), before = structuredClone(p);
  assert.equal(context._gotPaid(p), false);
  assert.equal(context.classify(p), 'bibad');
  assert.match(context._whichCard(p), /ข้อมูลไม่ครบ/);
  assert.match(context._orderDeptLabel(p), /ฝ่ายบัญชี/);
  assert.match(context._flowStepHTML(p), /วางบิลแล้ว/);
  assert.equal(context.isOutstandingTracking(p), true);
  assert.deepEqual(p, before, 'Routing must not mutate accounting records');
});
check('when billing documents are complete the order returns to BI waiting for payment', () => {
  const p = sample(); p.deliveryDone = true;
  assert.equal(context.classify(p), 'bi');
  assert.match(context._whichCard(p), /รอรับเงิน/);
});
for (const stage of ['IV', 'IVWAIT']) check(`rollback to ${stage} resumes the invoice path`, () => {
  const p = sample(); p.currentStage = stage; delete p.stages.BI;
  if (stage === 'IVWAIT') delete p.stages.IV;
  assert.equal(context._gotPaid(p), false);
  assert.equal(context.classify(p), stage === 'IV' ? 'ivdone' : 'ivwait');
});
for (const [name, patch] of [
  ['real RE number', { docNumber: 'RE-test' }],
  ['receipt amount', { paidAmount: 100 }],
  ['receipt date', { paidDate: '2026-11-19' }],
  ['payment installment amount', { payments: [{ gross: 100 }] }],
  ['payment installment receipt', { payments: [{ reNum: 'RE-test' }] }],
  ['payment installment date', { payments: [{ date: '2026-11-19' }] }],
]) check(`${name} keeps actual receipt in RE even if stage status is pending`, () => {
  const p = sample(); Object.assign(p.stages.PAID, patch);
  assert.equal(context._gotPaid(p), true); assert.equal(context.classify(p), 're');
});
check('blank installment does not manufacture receipt evidence', () => {
  const p = sample(); p.stages.PAID.payments = [{ gross: '', date: '  ', reNum: '' }];
  assert.equal(context._gotPaid(p), false);
});
for (const [name, mutate] of [
  ['legacy paid without RE fields', p => { delete p.stages.PAID; }],
  ['legacy paid with RE complete', p => { p.stages.PAID.status = 'done'; }],
  ['legacy paid still in PAID stage', p => { p.currentStage = 'PAID'; }],
  ['closed paid order', p => { p.closeStatus = 'รับชำระเรียบร้อย'; }],
]) check(`${name} keeps existing legacy behavior`, () => {
  const p = sample(); mutate(p);
  assert.equal(context._gotPaid(p), true); assert.equal(context.classify(p), 're');
});
check('merely typing paid status text or a planned payment date does not imply receipt', () => {
  const p = sample(); p.status = 'active'; p.workflow = { capex: { received: '2026-12-01' } };
  assert.equal(context._gotPaid(p), false);
});
check('partial payment with no RE number still follows existing RE rule', () => {
  const p = sample(); p.status = 'active'; p.stages.PAID.paidAmount = 100;
  assert.equal(context._gotPaid(p), true); assert.equal(context.classify(p), 're');
});
check('RE filtering and total retain the unpaid order while removing fully collected orders', () => {
  context._acctStage = context.classify;
  for (const name of ['_reGot', '_reCollected', '_reOpen', '_acctMain']) {
    const line = source.split('\n').find(l => l.trim().startsWith(`const ${name} =`));
    assert.ok(line, name); vm.runInContext(line.replace('const ', 'var '), context);
  }
  const unpaid = sample(), ready = sample(), partial = sample(), collected = sample();
  ready.deliveryDone = true;
  partial.stages.PAID.paidAmount = 100;
  collected.stages.PAID.paidAmount = collected.value;
  const all = [unpaid, ready, partial, collected].filter(context._acctMain);
  assert.equal(all.length, 3);
  assert.deepEqual(all.filter(context._reOpen), [partial]);
  assert.deepEqual(all.filter(p => context.classify(p) === 'bibad'), [unpaid]);
  assert.deepEqual(all.filter(p => context.classify(p) === 'bi'), [ready]);
});
console.log(`${count} cases passed; all records synthetic, no live writes.`);
