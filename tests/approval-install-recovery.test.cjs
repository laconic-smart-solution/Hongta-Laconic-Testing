const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const between = (a, b) => source.slice(source.indexOf(a), source.indexOf(b, source.indexOf(a)));
const context = {
  window: {}, projects: [], currentUser: { name: 'Test approver' },
  ok: p => !p.closeStatus && p.status !== 'cancelled',
  hd: (p, k) => !!p.stages?.[k]?.docNumber,
  _ogCanApproveOpen: () => true, _ogCompliant: p => !!p.poNumber,
  _ogIsNewFlow: p => p.startDate >= '2026-10-07',
  _ogAllsoDated: p => p.startDate >= '2026-09-01',
  OG_SENDSO_FROM: '2026-10-25',
  _ogQtStageOpenSoOK: () => { throw Error('Must not restart opening'); },
  db: {}, doc: (_, collection, id) => ({ collection, id }),
  serverTimestamp: () => 'timestamp', logActivity() {}, toast() {},
  renderHomeTodos() {}, confirm: () => true,
  prompt: () => '2026-12-01', _ogDeadline: () => '',
};
vm.createContext(context);
for (const name of ['_ogIsSoSn', '_hasSoNo', '_ogStatus', '_ogPending']) {
  vm.runInContext(source.match(new RegExp('function ' + name + '\\(p\\) \\{[^\\n]+'))[0], context);
}
vm.runInContext(between('function _ogInstallRecoveryPending(p)', 'function _ogApproved'), context);
const definition = between('    { key: "opengate",', '    // 📦 批准库存拿去用');
context.card = vm.runInContext('(' + definition.trim().replace(/,$/, '') + ')', context);
vm.runInContext(between('window._ogApprove = async', '// 🚦 Paul 批准开SO'), context);
vm.runInContext(between('window._apApprove = (typeKey, id)', 'window._apReject ='), context);
context._apRun = fn => fn();
const sample = () => ({
  id: 'synthetic-order', docNumber: 'SO0000001', orderType: 'SO',
  startDate: '2026-05-25', status: 'active', qtApproved: true,
  poNumber: 'PO supplied', soReleased: false,
  openGate: { status: 'pending', reason: 'A', note: 'Existing request' },
  stages: { STEP: { installApproved: true } },
  total: 100, currentStage: 'IVWAIT', installDate: '2026-11-18',
});
let cases = 0;
function check(name, fn) { fn(); cases++; console.log('PASS', name); }
check('installed old order with PO remains visible only before release and billing', () => {
  assert.equal(context.card.pending(sample()), true);
  assert.match(context.card.what(sample()), /ติดตั้งเสร็จแล้ว/);
});
// Both the recovery predicate and the real card must reject every released/billed combination.
for (const reason of ['A', 'B', 'qtnodep', 'allso']) {
  for (const [released, iv, bi] of [[true, '', ''], [false, 'IV0001', ''], [false, '', 'BI0001'], [true, 'IV0001', 'BI0001']]) {
    check(`installed + released/billed excluded (${reason}, ${released}, ${iv}, ${bi})`, () => {
      const p = { ...sample(), soReleased: released,
        openGate: { status: 'pending', reason },
        stages: { STEP: { installApproved: true }, IV: { docNumber: iv }, BI: { docNumber: bi } } };
      assert.equal(context._ogInstallRecoveryPending(p), false);
      assert.equal(context.card.pending(p), false);
    });
  }
}
check('blank IV/BI numbers do not hide a genuinely stuck installed order', () => {
  const p = sample();
  p.stages.IV = { docNumber: '   ' }; p.stages.BI = { docNumber: '' };
  assert.equal(context._ogInstallRecoveryPending(p), true);
  assert.equal(context.card.pending(p), true);
});
for (const patch of [
  { openGate: { status: 'approved' } }, { openGate: { status: 'rejected' } },
  { openGate: undefined }, { status: 'cancelled' }, { closeStatus: 'paid' },
  { cancelPending: true }, { cancelCollect: true }, { orderType: 'SX' },
  { docNumber: '' }, { stages: { STEP: { installApproved: false }, IV: { docNumber: 'IV0001' } } },
]) check('excluded state: ' + JSON.stringify(patch), () => {
  assert.equal(context.card.pending({ ...sample(), ...patch }), false);
});
check('ordinary new QT approval still appears', () => {
  assert.equal(context.card.pending({ ...sample(), docNumber: '', soReleased: false,
    stages: {}, openGate: {}, startDate: '2026-11-19', qtSentToOpenSO: true }), true);
});
check('recovery does not waive deposits at customer level', () => {
  const p = sample(); p.openGate.reason = 'qtnodep'; context.projects = [p];
  let orderCalls = 0;
  const original = context.window._ogApprove;
  context.window._ogApprove = () => orderCalls++;
  context.window._ogWaiveCustDeposit = () => { throw Error('Customer change'); };
  context.window._apApprove('opengate-any', p.id);
  assert.equal(orderCalls, 1);
  context.window._ogApprove = original;
});
(async () => {
  let writes = [];
  context.setDoc = async (ref, patch, options) => writes.push({ ref, patch, options });
  const p = sample(); context.projects = [p];
  const before = structuredClone(p);
  await context.window._ogApprove(p.id);
  assert.equal(writes.length, 1);
  assert.equal(writes[0].ref.collection, 'projects');
  assert.deepEqual(Object.keys(writes[0].patch).sort(), ['openGate', 'updatedAt']);
  assert.equal(writes[0].patch.openGate.status, 'approved');
  assert.equal(writes[0].patch.openGate.note, before.openGate.note);
  assert.equal(writes[0].patch.openGate.approvedBy, 'Test approver');
  assert.equal(writes[0].options.merge, true);
  assert.equal(context.card.pending(p), false);
  assert.deepEqual({ ...p, openGate: before.openGate }, before);
  console.log('PASS approval preserves installation, stage, amount and request history'); cases++;
  for (const mode of ['no-permission', 'cancel-confirm', 'write-failure']) {
    const record = sample(); context.projects = [record]; writes = [];
    context._ogCanApproveOpen = () => mode !== 'no-permission';
    context.confirm = () => mode !== 'cancel-confirm';
    context.setDoc = async () => { throw Error('Simulated write failure'); };
    await context.window._ogApprove(record.id);
    assert.equal(record.openGate.status, 'pending');
    assert.equal(writes.length, 0);
    console.log('PASS', mode, 'does not locally approve'); cases++;
  }
  console.log(`${cases} cases passed; all persistence mocked, no Firebase access.`);
})().catch(e => { console.error(e); process.exitCode = 1; });
