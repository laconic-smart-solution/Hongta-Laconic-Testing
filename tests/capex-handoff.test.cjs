const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const app = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const cardLine = app.split('\n').find(s => s.includes('key: "s-capex-installed"'));
const optionStart = app.indexOf('    if (c.key === "s-capex-installed")');
const optionEnd = app.indexOf('\n    if (', optionStart + 10);
const button = app.split('\n').find(s => s.includes('opts && opts.capexHandoff'));
const handlerStart = app.indexOf('window._capexToAcctToggle = async');
const handler = app.slice(handlerStart, app.indexOf('\n};', handlerStart) + 3);
// 2026-11-30: accounting Capex card = base conditions + accounting ticked "documents are at accounting" (capexDocAcct)
const predicateStart = app.indexOf('const _capexCardBase = p =>');
const predicateEndMark = 'const _capexDocWait  = p =>';
const predicate = app.slice(predicateStart, app.indexOf('\n', app.indexOf(predicateEndMark, predicateStart)) + 1);
const sliceFn = (startMark, endMark = '\n};') => { const a = app.indexOf(startMark); return app.slice(a, app.indexOf(endMark, a) + endMark.length); };
const tickHandlers = sliceFn('const _cxDocStamp = iso =>', '\n') + sliceFn('window._cxDocAcctSet = async') + '\n' + sliceFn('window._cxDocReturn = async');
const entryFns = sliceFn('const _capexEntryTick = p =>') + '\n';
let count = 0;
async function check(name, test) { await test(); console.log('PASS', name); count++; }
function harness({ allowed = true, fail = false } = {}) {
  const p = { id: 'synthetic', docNumber: 'SO6900001', needsCapex: true, stages: { STEP: { installApproved: true } }, capexToAcct: false, value: 1000 };
  const writes = [];
  const ctx = vm.createContext({ window: {}, projects: [p], db: {}, currentUser: { name: 'Test' },
    permIsAdmin: () => false, permCan: () => allowed, canEditThisOrder: () => false,
    toast() {}, logActivity() {}, renderHomeTodos() {}, docLabel: () => 'SYNTHETIC',
    doc: (_, collection, id) => ({ collection, id }), serverTimestamp: () => 'SERVER_TIME',
    setDoc: async (_, patch) => { if (fail) throw Error('write failed'); writes.push(patch); },
    confirm: () => true, deleteField: () => '__DELETE__', _cxKindCanSet: () => allowed, _showTodo() {},
    _hasSoNo: p => /^(?:SO|SN)\d/i.test(String(p.docNumber || '')),
    projectNeedsCapex: p => p.needsCapex, _capexHasRE: p => !!p.stages?.PAID?.docNumber && p.stages.PAID.paidAmount > 0,
  });
  vm.runInContext(handler + '\n' + predicate + '\n' + tickHandlers + '\n' + entryFns, ctx);
  return { p, writes, ctx, open: () => vm.runInContext('_capexCardOpen(projects[0])', ctx) };
}
(async () => {
  await check('sales card options survive kind filters and render the actual handoff button', () => {
    const c = vm.runInNewContext('(' + cardLine.trim().replace(/,$/, '') + ')', { _salesCapex: [] });
    const ctx = vm.createContext({ c, _cxKindBar: () => ({ items: [], html: '' }), _items: [], _tabs: '', _opts: c.rowOpts });
    vm.runInContext(app.slice(optionStart, optionEnd), ctx);
    assert.equal(ctx._opts.capexHandoff, true); assert.equal(ctx._opts.capexKind, true);
    Object.assign(ctx, { opts: ctx._opts, p: { id: 'synthetic', capexToAcct: false } });
    assert.ok(vm.runInContext('`' + button.trim() + '`', ctx).includes('_capexToAcctToggle'));
    ctx.p.capexToAcct = true; assert.equal(vm.runInContext('`' + button.trim() + '`', ctx), '');
  });
  await check('authorized handoff writes the existing flag only and does NOT enter accounting until accounting ticks', async () => {
    const h = harness(); assert.equal(h.open(), false);
    await h.ctx.window._capexToAcctToggle('synthetic', 'acct');
    assert.equal(h.open(), false); assert.equal(h.writes.length, 1);
    assert.equal(vm.runInContext('_capexDocWait(projects[0])', h.ctx), true);
    assert.deepEqual(Object.keys(h.writes[0]).sort(), ['capexToAcct', 'capexToAcctAt', 'capexToAcctBy', 'updatedAt'].sort());
    assert.equal(h.p.value, 1000); assert.equal(h.p.stages.STEP.installApproved, true);
  });
  await check('repeated successful handoff does not write twice', async () => {
    const h = harness(); await h.ctx.window._capexToAcctToggle('synthetic', 'acct'); await h.ctx.window._capexToAcctToggle('synthetic', 'acct'); assert.equal(h.writes.length, 1);
  });
  await check('failed save keeps the work on sales side', async () => {
    const h = harness({ fail: true }); await h.ctx.window._capexToAcctToggle('synthetic', 'acct'); assert.equal(h.p.capexToAcct, false); assert.equal(h.open(), false);
  });
  await check('read-only user cannot hand off', async () => {
    const h = harness({ allowed: false }); await h.ctx.window._capexToAcctToggle('synthetic', 'acct'); assert.equal(h.writes.length, 0); assert.equal(h.p.capexToAcct, false);
  });
  await check('existing return path keeps amounts and installation unchanged', async () => {
    const h = harness(); h.p.capexToAcct = true; await h.ctx.window._capexToAcctToggle('synthetic', 'sales'); assert.equal(h.p.capexToAcct, false); assert.equal(h.p.value, 1000); assert.equal(h.p.stages.STEP.installApproved, true);
  });
  await check('accounting tick moves the job into the accounting card; entry date = tick date', async () => {
    const h = harness(); await h.ctx.window._cxDocAcctSet('synthetic');
    assert.equal(h.open(), true); assert.equal(h.p.capexDocAcct, true); assert.equal(h.writes.length, 1);
    const d = new Date(), z = n => String(n).padStart(2, '0');
    assert.equal(vm.runInContext('_capexEntryTick(projects[0])', h.ctx), d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()));
  });
  await check('return button clears the tick and the job leaves the accounting card', async () => {
    const h = harness(); await h.ctx.window._cxDocAcctSet('synthetic'); assert.equal(h.open(), true);
    await h.ctx.window._cxDocReturn('synthetic');
    assert.equal(h.open(), false); assert.equal(h.p.capexDocAcct, undefined); assert.equal(h.p.capexToAcct, false);
    assert.equal(h.p.value, 1000); assert.equal(h.p.stages.STEP.installApproved, true);
  });
  await check('not-installed job stays out even when ticked, handed off and force-tracked', async () => {
    const h = harness(); h.p.stages.STEP.installApproved = false; h.p.capexForceTrack = true; h.p.capexToAcct = true; h.p.capexDocAcct = true;
    assert.equal(h.open(), false);
  });
  await check('QT-only job (no SO number) stays out even when ticked', async () => {
    const h = harness(); h.p.docNumber = ''; h.p.stages.QT = { docNumber: 'QT6901515' }; h.p.capexDocAcct = true; assert.equal(h.open(), false);
  });
  await check('accounting "accepted" flag alone does not count for Capex: job stays on the sales side until ticked', async () => {
    const h = harness(); h.p.billingAccepted = true;
    assert.equal(h.open(), false); assert.equal(vm.runInContext('_capexDocWait(projects[0])', h.ctx), true);
    assert.equal(vm.runInContext('_cxHoldSales(projects[0])', h.ctx), true); assert.equal(h.writes.length, 0); assert.equal(h.p.billingAccepted, true);
    await h.ctx.window._cxDocAcctSet('synthetic');
    assert.equal(h.open(), true); assert.equal(vm.runInContext('_cxHoldSales(projects[0])', h.ctx), false);
    assert.ok(app.includes('const isAcct = p => (p.billingAccepted && !_cxHoldSales(p)) || hd(p, "IV")'));
  });
  await check('BI number counts as documents at accounting; neither flag keeps the job waiting on sales', async () => {
    const h = harness(); assert.equal(vm.runInContext('_capexDocWait(projects[0])', h.ctx), true);
    h.p.stages.BI = { docNumber: 'BI-SYNTHETIC' }; assert.equal(h.open(), true);
  });
  await check('sales side removes exactly the jobs that are in the accounting card', () => {
    assert.ok(app.includes('if (typeof _capexCardOpen === "function" && _capexCardOpen(p)) return false;'));
    assert.ok(!app.includes('projectNeedsCapex(p) && (p.capexToAcct || p.capexForceTrack)) return false;'));
  });
  for (const [name, change] of [
    ['IV already issued', p => p.stages.IV = { docNumber: 'IV-SYNTHETIC' }],
    ['RE with payment', p => p.stages.PAID = { docNumber: 'RE-SYNTHETIC', paidAmount: 10 }],
    ['cancelled', p => p.status = 'cancelled'], ['pending cancellation', p => p.cancelPending = true],
    ['parked', p => p.parkPending = true], ['not capex customer', p => p.needsCapex = false],
  ]) await check(name + ' remains outside capex even after handoff and tick', async () => {
    const h = harness(); change(h.p); await h.ctx.window._capexToAcctToggle('synthetic', 'acct'); h.p.capexDocAcct = true; assert.equal(h.open(), false);
  });
  await check('card and help describe IV exit and planned payment rather than RE completion', () => {
    const start = app.indexOf('function _capexCardHelpHTML('), end = app.indexOf('\n}', start) + 2;
    const ctx = vm.createContext({}); vm.runInContext(app.slice(start, end), ctx);
    const help = ctx._capexCardHelpHTML(4, 2);
    assert.ok(help.includes('จนมีเลข IV')); assert.ok(help.includes('ไม่ยืนยันเงินเข้าจริง'));
    assert.ok(!app.includes('title: "Capex ตามจนออกใบเสร็จ RE'));
    assert.ok(app.includes('tutorials/capex.html')); assert.ok(app.includes('วันนัดรับเงิน<br>'));
  });
  console.log(`${count} cases passed; all database writes mocked.`);
})().catch(e => { console.error(e); process.exitCode = 1; });
