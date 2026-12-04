const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const pure = fs.readFileSync(path.join(root, 'shared/variation-so.js'), 'utf8').replace(/export /g, '');
const clone = x => JSON.parse(JSON.stringify(x));
function node() {
  const classes = new Set(['hidden']);
  return { value: '', innerHTML: '', textContent: '', hidden: false, disabled: false,
    classList: { add: c => classes.add(c), remove: c => classes.delete(c), contains: c => classes.has(c) } };
}
function harness() {
  let record, writes = 0, fail = false, retry = false, canEdit = true, paul = true, uploads = 0;
  let tail = Promise.resolve();
  const nodes = Object.fromEntries(['var-modal', 'modal', 'var-modal-title', 'var-desc', 'var-amount', 'var-evi-urls',
    'var-evi-thumbs', 'var-so-wrap', 'var-so-status', 'var-so-rows', 'var-so-pick', 'var-submit'].map(k => [k, node()]));
  const radios = [{ value: '1', checked: true }, { value: '-1', checked: false }];
  const context = {
    window: {}, projects: [], editingId: null, currentUser: { name: 'Test user' }, db: {},
    crypto: crypto.webcrypto, $: id => nodes[id] || null, escapeHTML: s => String(s).replaceAll('<', '&lt;'), escapeAttr: s => String(s).replaceAll('"', '&quot;'),
    document: { querySelectorAll: () => radios, querySelector: () => radios.find(r => r.checked) },
    permCan: () => canEdit, permIsAdmin: () => false, _ownerIsMe: () => false,
    isPaulApprover: () => paul, confirm: () => true, prompt: () => 'Rejected for test',
    _inclVatOf: (p, n) => n * 1.07, _todayStr: () => '2026-11-19',
    _parseSize: () => ({}), serverTimestamp: () => 'SERVER_TIME', doc: (_, collection, id) => ({ collection, id }),
    logActivity() {}, toast() {}, renderSoVariationSection() {}, renderHomeTodos() {}, openModal() {},
    _doUpload: async () => { uploads++; return 'https://drive.google.com/file/d/synthetic/view'; },
  };
  context.crypto.randomUUID = crypto.randomUUID;
  context.runTransaction = (_, action) => {
    const task = async () => {
      if (fail) throw Error('simulated write failure');
      let staged;
      const tx = { get: async () => ({ exists: () => true, data: () => clone(record) }),
        set: (ref, patch, opts) => { assert.equal(ref.collection, 'projects'); assert.equal(opts.merge, true); staged = clone(patch); } };
      if (retry) { await action(tx); staged = undefined; retry = false; }
      const result = await action(tx);
      if (staged) { Object.assign(record, staged); writes++; }
      return result;
    };
    const result = tail.then(task); tail = result.catch(() => {}); return result;
  };
  vm.createContext(context); vm.runInContext(pure, context);
  vm.runInContext(app.slice(app.indexOf('function _soVars(p)'), app.indexOf('// ───── 面板渲染')), context);
  return { context, nodes, radios,
    seed(p) { record = clone(p); context.projects = [{ ...clone(p), id: 'job' }]; },
    get record() { return record; }, get writes() { return writes; }, get uploads() { return uploads; },
    fail(value) { fail = value; }, retry() { retry = true; }, edit(value) { canEdit = value; }, paul(value) { paul = value; },
  };
}
const oldItem = () => ({ desc: 'Existing finished item', prodSteps: { A: { doneAt: 'old-time', doneBy: 'Old worker' } },
  extraSteps: [{ sid: 'A', key: 'A' }], stepGroup: { A: 'B' } });
const project = () => ({ id: 'job', docNumber: 'SO0000001', orderType: 'SO', value: 500, qtItems: [oldItem()],
  productionDone: true, productionReceived: true, productionArranged: true, prodHandoffReceived: true,
  qcPassed: true, qcPassedBy: 'Old QC', qcPassedAt: 'old-qc',
  stages: { STEP: { installApproved: true }, IV: { docNumber: 'IV-old' }, PAID: { paidAmount: 500, docNumber: 'RE-old' } },
  history: [{ note: 'Original history' }], status: 'paid', closeStatus: 'รับชำระเรียบร้อย', closedDate: 'old-date', soVariations: [] });
const pdfRows = () => Array.from({ length: 5 }, (_, i) => ({ desc: `PDF item ${i + 1}`, qty: i + 1, unit: 'pieces', size: '10x20',
  prodSteps: { fake: { doneAt: 'must-not-import' } }, amount: 99999 }));
function draft(h, selected = [1, 3]) {
  h.context.window._varAdd('job'); h.nodes['var-desc'].value = 'New items'; h.nodes['var-evi-urls'].value = 'https://example.test/evidence';
  h.context.fixtureRows = pdfRows(); h.context.fixtureSelected = selected;
  vm.runInContext('_varSoDraft.rows = fixtureRows; _varSoDraft.selected = new Set(fixtureSelected); _varSoDraft.url = "https://example.test/so.pdf"; _varSoDraft.name = "SO0000001.pdf"; _varSoDraft.digest = "synthetic-hash";', h.context);
}
let count = 0;
async function check(name, fn) { await fn(); count++; console.log('PASS', name); }
(async () => {
  await check('choose 2 of 5 stores only selected rows, preserves evidence, and waits for Paul', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit();
    const v = h.record.soVariations[0]; assert.equal(v.status, 'pending'); assert.equal(v.addedItems.length, 2);
    assert.deepEqual(v.addedItems.map(r => r.sourceRow), [2, 4]);
    assert.deepEqual(v.evidenceUrls, ['https://example.test/evidence']); assert.equal(v.soSource.name, 'SO0000001.pdf');
    assert.deepEqual(h.record.qtItems, [oldItem()]); assert.equal(h.record.productionDone, true);
    assert.equal('prodSteps' in v.addedItems[0], false); assert.equal('amount' in v.addedItems[0], false);
  });
  for (const invalid of [[], [99], [-1], [1.5]]) await check(`invalid/no selection ${JSON.stringify(invalid)} cannot save`, async () => {
    const h = harness(); h.seed(project()); draft(h, invalid); await h.context.window._varSubmit(); assert.equal(h.writes, 0);
  });
  await check('missing evidence, missing SO and in-flight upload cannot save', async () => {
    for (const mode of ['evidence', 'source', 'busy']) {
      const h = harness(); h.seed(project()); draft(h);
      if (mode === 'evidence') h.nodes['var-evi-urls'].value = '';
      else vm.runInContext(mode === 'source' ? '_varSoDraft.url = ""' : '_varSoDraft.busy = true', h.context);
      await h.context.window._varSubmit(); assert.equal(h.writes, 0);
    }
  });
  await check('failed save keeps the modal and draft available; retry saves once', async () => {
    const h = harness(); h.seed(project()); draft(h); h.fail(true);
    await h.context.window._varSubmit(); assert.equal(h.writes, 0); assert.equal(h.nodes['var-modal'].classList.contains('hidden'), false);
    assert.equal(vm.runInContext('_varSoDraft.selected.size', h.context), 2);
    h.fail(false); await h.context.window._varSubmit(); assert.equal(h.writes, 1);
  });
  await check('double submit and transaction retry create one request', async () => {
    const h = harness(); h.seed(project()); draft(h); h.retry();
    await Promise.all([h.context.window._varSubmit(), h.context.window._varSubmit()]);
    assert.equal(h.record.soVariations.length, 1); assert.equal(h.writes, 1);
  });
  await check('same PDF row cannot be requested again under a new request ID', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit();
    draft(h, [1]); await h.context.window._varSubmit(); assert.equal(h.record.soVariations.length, 1);
  });
  await check('unselected rows from the same PDF may be requested later', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit();
    draft(h, [0]); await h.context.window._varSubmit(); assert.equal(h.record.soVariations.length, 2);
  });
  await check('approval appends only new items, preserves old steps/documents/history and reopens production', async () => {
    const h = harness(); const p = project(); h.seed(p); draft(h); await h.context.window._varSubmit();
    await h.context.window._varApprovePaul('job');
    assert.equal(h.record.qtItems.length, 3); assert.deepEqual(h.record.qtItems[0], oldItem());
    assert.deepEqual(h.record.stages, p.stages); assert.deepEqual(h.record.history, p.history); assert.equal(h.record.value, 500);
    assert.deepEqual(h.record.qtItems[1].prodSteps, {}); assert.equal(h.record.qtItems[1].variationSourceRow, 2);
    assert.equal(h.record.productionReceived, false); assert.equal(h.record.productionDone, false);
    assert.equal(h.record.variationProductionActive, true); assert.equal(h.record.reopenForWork, true);
    assert.equal(h.record.soVariations[0].productionBefore.qcPassedAt, 'old-qc');
  });
  await check('double approval and later amount approval never duplicate items or reset production again', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit(); h.retry();
    await Promise.all([h.context.window._varApprovePaul('job'), h.context.window._varApprovePaul('job')]);
    assert.equal(h.record.qtItems.length, 3);
    h.record.productionReceived = true;
    h.record.soVariations[0].status = 'fillpending'; h.record.soVariations[0].amountPre = 10;
    h.context.projects[0].soVariations = clone(h.record.soVariations);
    await h.context.window._varApprovePaul('job');
    assert.equal(h.record.qtItems.length, 3); assert.equal(h.record.productionReceived, true); assert.equal(h.record.value, 510.7);
  });
  await check('no permission to submit or approve produces no writes', async () => {
    const h = harness(); h.seed(project()); draft(h); h.edit(false); await h.context.window._varSubmit(); assert.equal(h.writes, 0);
    h.edit(true); await h.context.window._varSubmit(); h.paul(false); await h.context.window._varApprovePaul('job'); assert.equal(h.record.qtItems.length, 1);
  });
  await check('rejection does not reopen production', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit();
    await h.context.window._varReject('job'); assert.equal(h.record.soVariations[0].status, 'rejected'); assert.equal(h.record.qtItems.length, 1);
  });
  await check('decrease remains compatible without requiring SO upload and does not reopen production', async () => {
    const h = harness(); h.seed(project()); draft(h); h.radios[0].checked = false; h.radios[1].checked = true;
    h.nodes['var-amount'].value = '10'; await h.context.window._varSubmit(); await h.context.window._varApprovePaul('job');
    assert.equal(h.record.value, 489.3); assert.equal(h.record.qtItems.length, 1); assert.equal(h.record.productionDone, true);
  });
  await check('cancelled work rejects production release atomically', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit(); h.record.cancelPending = true;
    await h.context.window._varApprovePaul('job'); assert.equal(h.record.soVariations[0].status, 'pending'); assert.equal(h.record.qtItems.length, 1);
  });
  await check('latest production edits are preserved when approving a stale open modal', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit();
    h.record.qtItems[0].prodSteps.A.doneAt = 'newer-production-update';
    await h.context.window._varApprovePaul('job'); assert.equal(h.record.qtItems[0].prodSteps.A.doneAt, 'newer-production-update');
  });
  for (const mode of ['bad-signature', 'wrong-SO', 'scan', 'upload-failure']) await check(`PDF ${mode} leaves no selectable source or request`, async () => {
    const h = harness(); h.seed(project()); draft(h);
    const pdf = { numPages: 1, getPage: async () => ({ getTextContent: async () => ({ items: [{ str: mode === 'wrong-SO' ? 'SO9999999' : 'SO0000001' }] }) }), destroy: async () => {} };
    h.context.pdfjsLib = h.context.window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({ promise: Promise.resolve(pdf) }) };
    h.context._parseQtItems = () => mode === 'scan' ? [] : pdfRows();
    if (mode === 'upload-failure') h.context._doUpload = async () => undefined;
    await h.context.window._varReadSoFile({ name: 'test.pdf', size: 5, arrayBuffer: async () => new Uint8Array(mode === 'bad-signature' ? [78, 79, 84, 80, 68] : [37, 80, 68, 70, 45]).buffer });
    await h.context.window._varSubmit(); assert.equal(h.writes, 0);
    assert.equal(vm.runInContext('_varSoDraft.url', h.context), '');
  });
  await check('multi-page SO uses continuation parser and selects nothing by default', async () => {
    const h = harness(); h.seed(project()); draft(h); const calls = [];
    const pdf = { numPages: 2, getPage: async () => ({ getTextContent: async () => ({ items: [{ str: 'SO0000001' }] }) }), destroy: async () => {} };
    h.context.pdfjsLib = h.context.window.pdfjsLib = { GlobalWorkerOptions: {}, getDocument: () => ({ promise: Promise.resolve(pdf) }) };
    h.context._parseQtItems = (_, start, previous) => { calls.push({ start, previous }); return [{ desc: `Item ${start}`, qty: 1 }]; };
    await h.context.window._varReadSoFile({ name: 'test.pdf', size: 5, arrayBuffer: async () => new Uint8Array([37, 80, 68, 70, 45]).buffer });
    assert.deepEqual(calls.map(x => x.start), [1, 2]); assert.equal(calls[1].previous.desc, 'Item 1');
    assert.equal(vm.runInContext('_varSoDraft.rows.length', h.context), 2); assert.equal(vm.runInContext('_varSoDraft.selected.size', h.context), 0);
    assert.equal(h.uploads, 1);
  });
  await check('approved additions appear in receive/making queues despite old installation and accounting documents', async () => {
    const h = harness(); h.seed(project()); draft(h); await h.context.window._varSubmit(); await h.context.window._varApprovePaul('job');
    const context = vm.createContext({ _P: [h.record], ok: () => true, isAcct: () => true, hasPendingPrintReroute: () => false });
    const pools = app.match(/      const _pRecvPool[^\n]+\n      const _pTorunPool[^\n]+\n      const _pMakingPool[^\n]+/)[0];
    const done = app.match(/function _prodStageDone\(p\) \{[^\n]+/)[0];
    const hold = app.slice(app.indexOf('function _reopenHold(p)'), app.indexOf('function _reopenHold(p)') + 600).split('\n}')[0] + '\n}';
    vm.runInContext(done + '\n' + hold, context);
    const sizes = () => vm.runInContext('(function(){' + pools + '\n;return [_pRecvPool.length,_pTorunPool.length,_pMakingPool.length,_prodStageDone(_P[0]),_reopenHold(_P[0])];})()', context);
    assert.deepEqual(Array.from(sizes()), [1, 0, 0, false, true]);
    h.record.productionReceived = true; assert.deepEqual(Array.from(sizes()), [0, 1, 0, false, true]);
    h.record.productionArranged = true; assert.deepEqual(Array.from(sizes()), [0, 0, 1, false, true]);
    h.record.productionDone = true; assert.deepEqual(Array.from(sizes()), [0, 0, 0, true, false]);
  });
  console.log(`${count} cases passed; all uploads and Firestore writes mocked.`);
})().catch(error => { console.error(error); process.exitCode = 1; });

