const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
let modules;
async function load() {
  if (!modules) modules = (async () => {
    const context = vm.createContext({ console, Date, Set, Map, window: {}, document: {} });
    const core = new vm.SourceTextModule(fs.readFileSync(path.join(root, 'shared/online-documents.js'), 'utf8'), { context });
    const ui = new vm.SourceTextModule(fs.readFileSync(path.join(root, 'shared/online-documents-ui.js'), 'utf8'), { context });
    await core.link(() => { throw Error('unexpected dependency'); }); await core.evaluate();
    await ui.link(() => core); await ui.evaluate();
    return { ...core.namespace, ...ui.namespace };
  })();
  return modules;
}
const company = { name: 'Test Company', address: 'Test Address', taxId: '0000000000000' };
const project = () => ({ orderType: 'SO', customer: 'Test Customer', customerCode: 'TEST', primaryOwner: 'Test Sales', qtItems: [{ desc: 'Test item', qty: 5, unit: 'piece', price: 0.48, amount: 2.4, prodSteps: { print: { doneAt: 'old' } } }], qtAmount: 2.57, qtDiscount: 0, noVat: false, stages: { STEP: { marker: 'preserve' } } });
const config = () => ({ company, QT: { prefix: 'QT69', last: 100, from: '2026-01-01', to: '2026-12-31' }, SO: { prefix: 'SO69', last: 200, from: '2026-01-01', to: '2026-12-31' } });
function fakeStore({ cfg = config(), records = { a: project() }, allowed = true, fail = false } = {}) {
  const data = new Map([['settings/onlineDocuments', cfg], ['settings/counters', {}], ...Object.entries(records).map(([k, v]) => ['projects/' + k, v])]);
  const versions = new Map(); let retries = 0;
  const snap = key => ({ exists: () => data.has(key), data: () => structuredClone(data.get(key)) });
  const ops = {
    db: {}, doc: (_, c, id) => c + '/' + id, collection: (_, c) => c,
    getDoc: async key => snap(key),
    query: (c, w) => ({ collection: c, ...w }), where: (field, op, value) => ({ field, value }), limit: n => n,
    getDocs: async c => ({ docs: [...data.entries()].filter(([k, v]) => k.startsWith((c.collection || c) + '/') && (!c.field || c.field.split('.').reduce((a, f) => a?.[f], v) === c.value)).map(([key, v]) => ({ id: key.split("/").pop(), data: () => structuredClone(v) })) }),
    runTransaction: async (_, task) => {
      if (fail) throw Error('offline');
      for (let attempt = 0; attempt < 30; attempt++) {
        const reads = new Map(), writes = [];
        const result = await task({
          get: async key => { reads.set(key, versions.get(key) || 0); return snap(key); },
          set: (key, value, options) => writes.push([key, structuredClone(value), options])
        });
        if ([...reads].some(([key, ver]) => (versions.get(key) || 0) !== ver)) { retries++; continue; }
        for (const [key, val, options] of writes) { data.set(key, options?.merge ? { ...data.get(key), ...val } : val); versions.set(key, (versions.get(key) || 0) + 1); }
        return result;
      }
      throw Error('too many retries');
    },
    serverTimestamp: () => 'timestamp', today: () => '2026-11-21', actor: () => 'Test Actor', canIssue: () => allowed,
    checkSo: p => { if (!p.qtApproved || !p.openSoApproved) throw Error('approval'); }, isAdmin: () => allowed
  };
  return { data, ops, retries: () => retries };
}
test('calculates small unit amounts without integer rounding', async () => {
  const m = await load(), t = m.quoteTotals([{ desc: 'small', qty: 5, price: 0.48 }]);
  assert.equal(t.gross, 2.4); assert.equal(t.vat, 0.17); assert.equal(t.total, 2.57);
});
test('discount precedes VAT and fractional quantities work', async () => {
  const m = await load(), t = m.quoteTotals([{ desc: 'area', qty: 1.25, price: 100 }], 25);
  assert.equal(t.gross, 125); assert.equal(t.vat, 7); assert.equal(t.total, 107);
});
test('rejects invalid, negative, missing and overflowing line values', async () => {
  const m = await load();
  for (const x of [{ desc: '', qty: 1, price: 1 }, { desc: 'x', qty: 0, price: 1 }, { desc: 'x', qty: 1, price: -1 }, { desc: 'x', qty: 1e300, price: 1e300 }]) assert.throws(() => m.quoteTotals([x]));
  assert.throws(() => m.quoteTotals([])); assert.throws(() => m.quoteTotals(project().qtItems, 100));
});
test('counter requires explicit configuration and active period', async () => {
  const m = await load();
  assert.throws(() => m.nextDocumentNumber('QT', null, 0, '2026-11-21'));
  assert.throws(() => m.nextDocumentNumber('QT', config().QT, 100, '2027-01-01'));
  assert.equal(m.nextDocumentNumber('QT', config().QT, 105, '2026-11-21').number, 'QT6900106');
});
test('counter never moves backwards and cannot overflow', async () => {
  const m = await load();
  assert.equal(m.nextDocumentNumber('SO', config().SO, 10, '2026-11-21').number, 'SO6900201');
  assert.throws(() => m.nextDocumentNumber('SO', config().SO, 99999, '2026-11-21'));
});
test('monthly prefixes are explicit, not inferred from attachments', async () => {
  const m = await load();
  assert.equal(m.nextDocumentNumber('QT', { ...config().QT, prefix: 'QT6911' }, 100, '2026-11-21').number, 'QT691100101');
  assert.throws(() => m.validateNumberConfig('SO', { ...config().SO, prefix: 'QT69' }));
});
test('QT issue keeps unrelated production and financial fields out of patch', async () => {
  const m = await load(), p = project(), patch = m.issueDocumentPatch(p, 'QT', 'QT6900101', '2026-11-21', company, 'sales');
  assert.equal(patch.stages.STEP.marker, 'preserve');
  assert.equal(patch.qtNumber, 'QT6900101'); assert.equal(patch.onlineDocuments.QT.totals.total, 2.57);
  for (const k of ['soReleased', 'qcPassed', 'productionDone', 'qtApproved', 'value', 'closeStatus']) assert.equal(Object.hasOwn(patch, k), false);
});
test('SO requires all approvals, source QT and unused number', async () => {
  const m = await load(), p = { ...project(), qtNumber: 'QT6900101' };
  for (const extra of [{}, { qtApproved: true }, { qtApproved: true, openSoApproved: true }, { qtApproved: true, openSoApproved: true, qtSentToOpenSO: true, openGate: { status: 'pending' } }]) assert.throws(() => m.issueDocumentPatch({ ...p, ...extra }, 'SO', 'SO6900201', '2026-11-21', company, 'acct'));
  const approved = { ...p, qtApproved: true, openSoApproved: true, qtSentToOpenSO: true };
  const patch = m.issueDocumentPatch(approved, 'SO', 'SO6900201', '2026-11-21', company, 'acct');
  assert.equal(patch.docNumber, 'SO6900201'); assert.equal(patch.value, 2.57);
  assert.equal(patch.onlineDocuments.SO.sourceQt, 'QT6900101');
  assert.equal(Object.hasOwn(patch, 'soReleased'), false);
  assert.throws(() => m.issueDocumentPatch({ ...approved, docNumber: 'SOold' }, 'SO', 'SO6900201', '2026-11-21', company, 'acct'));
});
test('rejects closed/no VAT/non-SO and mismatched totals', async () => {
  const m = await load();
  for (const extra of [{ closeStatus: 'closed' }, { noVat: true }, { orderType: 'SX' }, { qtAmount: 999 }, { soReleased: true }, { stages: { IV: { docNumber: 'IVold' } } }, { stages: { BI: { docNumber: 'BIold' } } }]) assert.throws(() => m.issueDocumentPatch({ ...project(), ...extra }, 'QT', 'QT6900101', '2026-11-21', company, 'x'));
});
test('cannot silently change issued QT content when converting SO', async () => {
  const m = await load(), p = project();
  const qt = m.issueDocumentPatch(p, 'QT', 'QT6900101', '2026-11-21', company, 'x');
  assert.throws(() => m.issueDocumentPatch({ ...p, ...qt, qtApproved: true, openSoApproved: true, qtSentToOpenSO: true, customer: 'Changed' }, 'SO', 'SO6900201', '2026-11-21', company, 'x'));
});
test('print escapes untrusted content and SO contains no prices or totals', async () => {
  const m = await load(), p = { ...project(), customer: '<script>bad()</script>' };
  const s = m.documentSnapshot(p, 'QT', 'QT6900101', '2026-11-21', company), qt = m.documentHTML(s);
  assert.ok(qt.includes('&lt;script&gt;')); assert.ok(!qt.includes('<script>bad'));
  const so = m.documentHTML({ ...s, kind: 'SO', number: 'SO6900201' });
  assert.ok(!so.includes('0.48')); assert.ok(!so.includes('2.57')); assert.ok(!so.includes('VAT 7%'));
  assert.ok(m.documentHTML(s, true).includes('ฉบับร่าง'));
});
test('two simultaneous requests on same project consume one number', async () => {
  const m = await load(), f = fakeStore(), s = m.onlineDocumentStore(f.ops);
  const results = await Promise.all([s.issue('QT', 'a'), s.issue('QT', 'a')]);
  assert.equal(results[0].number, results[1].number); assert.equal(f.data.get('settings/counters').online_QT69, 101);
  assert.ok(f.retries() > 0);
});
test('concurrent projects get distinct numbers after transaction retry', async () => {
  const m = await load(), f = fakeStore({ records: { a: project(), b: project(), c: project() } }), s = m.onlineDocumentStore(f.ops);
  const results = await Promise.all(['a', 'b', 'c'].map(id => s.issue('QT', id)));
  assert.equal(new Set(results.map(x => x.number)).size, 3); assert.equal(f.data.get('settings/counters').online_QT69, 103);
});
test('skips numbers present in cancelled/legacy projects', async () => {
  const m = await load(), f = fakeStore({ records: { a: project(), old: { qtNumber: 'QT6900101', closeStatus: 'ยกเลิก' } } });
  assert.equal((await m.onlineDocumentStore(f.ops).issue('QT', 'a')).number, 'QT6900102');
});
test('permission, missing configuration and offline failures consume nothing', async () => {
  const m = await load();
  for (const opts of [{ allowed: false }, { cfg: {} }, { fail: true }]) {
    const f = fakeStore(opts); await assert.rejects(m.onlineDocumentStore(f.ops).issue('QT', 'a'));
    assert.deepEqual(f.data.get('settings/counters'), {});
    assert.equal(f.data.get('projects/a').qtNumber, undefined);
  }
});
test('configuration refuses historical or allocated numbers moving backwards', async () => {
  const m = await load(), f = fakeStore({ records: { a: { docNumber: 'SO6900250' } } }), s = m.onlineDocumentStore(f.ops);
  await assert.rejects(s.configure(config()));
  f.data.set('settings/counters', { online_QT69: 1000 });
  const cfg = config(); cfg.SO.last = 300;
  await assert.rejects(s.configure(cfg));
});
test('failed SO approval leaves counter and project unchanged', async () => {
  const m = await load(), f = fakeStore();
  await assert.rejects(m.onlineDocumentStore(f.ops).issue('SO', 'a'));
  assert.deepEqual(f.data.get('settings/counters'), {}); assert.equal(f.data.get('projects/a').docNumber, undefined);
});
test('stale screen cannot issue a document after another user edits pricing', async () => {
  const m = await load(), expected = project(), changed = project();
  changed.qtItems[0].price = 100; changed.qtAmount = 535;
  const f = fakeStore({ records: { a: changed } });
  await assert.rejects(m.onlineDocumentStore(f.ops).issue('QT', 'a', expected));
  assert.deepEqual(f.data.get('settings/counters'), {});
});
test('new document is immutable when source project is edited later', async () => {
  const m = await load(), p = project();
  const snap = m.documentSnapshot(p, 'QT', 'QT6900101', '2026-11-21', company);
  p.qtItems[0].desc = 'changed'; p.qtItems[0].price = 999;
  assert.equal(snap.totals.lines[0].desc, 'Test item'); assert.equal(snap.totals.lines[0].price, 0.48);
});
test('discount is rounded before calculating net and VAT', async () => {
  const m = await load(), t = m.quoteTotals([{ desc: 'x', qty: 1, price: 100 }], 0.005);
  assert.equal(t.discount, 0.01); assert.equal(t.total, 106.99);
});
test('non-numeric saved totals cannot pass validation', async () => {
  const m = await load();
  assert.throws(() => m.documentSnapshot({ ...project(), qtAmount: 'bad' }, 'QT', 'QT6900101', '2026-11-21', company));
});

// 📝 #305(aom): 手填单号(不配号段)— 跨单唯一 + 并发重试, 幂等重发同号
test('typed QT numbers are unique across jobs and retryable without a configured number series', async () => {
  const m = await load();
  const {ops,data} = fakeStore({cfg:{company},records:{a:project(),b:project()}});
  const store = m.onlineDocumentStore(ops);
  const issue = id => store.issue('QT',id,project(),'QT6901234');
  const results = await Promise.allSettled([issue('a'),issue('b')]);
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  const owner = data.get('projects/a').qtNumber ? 'a' : 'b';
  assert.equal((await issue(owner)).number,'QT6901234');
  assert.equal(data.get('settings/counters').online_QT69,undefined);
  await assert.rejects(store.issue('SO',owner,undefined,'SO6901234'));
});
