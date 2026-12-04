const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const slice = (a, b) => source.slice(source.indexOf(a), source.indexOf(b, source.indexOf(a)));
const fields = {};
let rows = [], details = {};
const box = {
  querySelectorAll: selector => selector === 'tr.qi-main' ? rows : [],
  querySelector: selector => details[Number(selector.match(/data-qi="(\d+)"/)[1])] || null,
};
const callbacks = {};
const context = {
  window: {}, _qtItemsState: [], _qtOpenSet: new Set(),
  $: id => id === 'qt-items-table' ? box : fields[id] || { addEventListener: (_, fn) => { callbacks[id] = fn; } },
  _GFX_KEYS: ['design', 'print', 'diecut'],
  PRODUCTION_STEPS: ['A', 'B', 'C', 'D', 'qc', 'pack', 'print', 'diecut'].map(key => ({ key, label: key, dept: 'test' })),
  _isStickerCat: () => false, _isStickerByDesc: () => false,
  isQcStaff: () => true, currentUser: { name: 'Test QC' }, applyQcUI() {}, toast() {},
  _qcPassed: false, _qcLoadedVal: false, _qcBy: '', _qcAt: '',
};
vm.createContext(context);
vm.runInContext(slice('let _flowSidN =', 'function _zhOnly'), context);
vm.runInContext(source.match(/function _crIsFallback\(x\) \{[^\n]+/)[0], context);
vm.runInContext(slice('function _readQtRowsFromDOM()', 'window._readQtItemsFromDOM ='), context);
vm.runInContext(slice('$("btn-qc-pass")?.addEventListener', '$("btn-qc-undo")'), context);
const qcPatch = source.split('\n').find(line => line.includes('if (_qcPassed !== _qcLoadedVal)'));
function makeRow(item, i, edits = {}) {
  const values = { desc: item.desc, size: item.size, qty: item.qty, unit: item.unit,
    price: item.price, amount: item.amount, crnote: item.crNote, ...edits };
  return { dataset: { qi: String(i) }, querySelector(selector) {
    if (selector === '.qi-cr') return { checked: !!item.crFlag };
    const key = selector.replace('.qi-', '');
    return key in values ? { value: String(values[key] ?? '') } : null;
  } };
}
function load(items) { context._qtItemsState = structuredClone(items); rows = items.map((it, i) => makeRow(it, i)); details = {}; }
function item(n) {
  const extraSteps = Array.from({ length: n }, (_, i) => ({ sid: `custom-${i}`, key: null, label: `Step ${i}`, dept: 'test', note: `material-${i}` }));
  return { desc: 'Synthetic repair item', size: '100x50', qty: '1', unit: 'piece', price: 0, amount: 0,
    crFlag: false, crNote: '', subSizes: [], extraSteps, prodSteps: Object.fromEntries(extraSteps.map(s => [s.sid, {
      claimedAt: '2026-11-18T08:00:00Z', claimedBy: 'Worker', doneAt: '2026-11-19T08:00:00Z', doneBy: 'Worker',
    }])), stepPar: { 'custom-0': true }, stepOrder: { 'custom-0': 2 }, stepGroup: { 'custom-0': 'B' },
    gfx: { print: false, diecut: false }, productName: 'Original product name',
    productionExtension: { original: true } };
}
const plain = x => JSON.parse(JSON.stringify(x));
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS', name); }
for (const n of [6, 1]) check(`QC + card save preserves ${n}/${n} completed custom production steps`, () => {
  const before = item(n); load([before]);
  callbacks['btn-qc-pass']();
  context.data = { qtItems: context._readQtItemsFromDOM() };
  vm.runInContext(qcPatch, context);
  const after = context.data.qtItems[0];
  const flow = context._itemFlow(after, null);
  assert.equal(flow.length, n);
  assert.equal(flow.filter(s => after.prodSteps[s.sid]?.doneAt).length, n);
  for (const k of ['extraSteps', 'prodSteps', 'stepPar', 'stepOrder', 'stepGroup', 'gfx', 'productName', 'productionExtension']) {
    assert.deepEqual(plain(after[k]), before[k], k);
  }
  assert.equal(context.data.qcPassed, true);
  assert.equal(context.data.qcPassedBy, 'Test QC');
  assert.deepEqual(context._qtItemsState[0], before, 'Reader must not mutate loaded item');
});
check('editable row fields still take current DOM values', () => {
  const before = item(1); load([before]);
  rows[0] = makeRow(before, 0, { desc: 'Edited description', qty: '3', amount: '25' });
  const after = context._readQtItemsFromDOM()[0];
  assert.equal(after.desc, 'Edited description'); assert.equal(after.qty, '3'); assert.equal(after.amount, 25);
  assert.deepEqual(plain(after.extraSteps), before.extraSteps);
});
check('reordered rows preserve metadata by data-qi rather than screen position', () => {
  const a = item(6), b = { ...item(1), desc: 'Second item' }; load([a, b]); rows.reverse();
  const after = context._readQtItemsFromDOM();
  assert.equal(after[0].extraSteps.length, 1); assert.equal(after[1].extraSteps.length, 6);
});
check('selected graphics and print reroute survive an unrelated save', () => {
  const before = { ...item(0), gfx: { print: true, diecut: true }, printReroute: { active: true, at: 'original' } };
  load([before]); const after = context._readQtItemsFromDOM()[0];
  assert.deepEqual(plain(after.printReroute), before.printReroute);
  assert.deepEqual(Array.from(context._itemFlow(after, null), s => s.key), ['print', 'diecut']);
});
check('outsource, stock and fee metadata survive', () => {
  const before = { ...item(1), outsource: { active: true, vendor: 'Synthetic vendor' }, oldStock: { use: true, no: 'ST-test' },
    feeItem: true, pickStock: true, prodId: 'product-id', pickCat: 'category', pickNote: 'keep note' };
  load([before]); const after = context._readQtItemsFromDOM()[0];
  for (const key of ['outsource', 'oldStock', 'feeItem', 'pickStock', 'prodId', 'pickCat', 'pickNote']) assert.deepEqual(plain(after[key]), before[key]);
});
check('deleting a row does not resurrect it', () => {
  load([item(6), item(1)]); rows.splice(0, 1);
  const after = context._readQtItemsFromDOM(); assert.equal(after.length, 1); assert.equal(after[0].extraSteps.length, 1);
});
check('explicit production-state reset is not resurrected', () => {
  load([{ ...item(1), extraSteps: [], prodSteps: {} }]);
  const after = context._readQtItemsFromDOM()[0];
  assert.equal(after.extraSteps.length, 0); assert.equal(Object.keys(after.prodSteps).length, 0);
});
check('fallback credit note remains separate from real production rows', () => {
  load([item(1)]); fields['qt-cr-fallback'] = { value: 'Credit note' }; fields['qt-cr-fallback-amt'] = { value: '10' };
  const after = context._readQtItemsFromDOM(); assert.equal(after.length, 2);
  assert.equal(after[0].extraSteps.length, 1); assert.equal(after[1].crOnly, true);
});
// Exercise the real production-board collector after a mocked save + reload.
const functionSource = name => {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, 'missing production function ' + name);
  return source.slice(start, source.indexOf('\n}', start) + 2);
};
Object.assign(context, {
  projects: [], products: [], hasPendingPrintReroute: () => false,
  pendingPrintReroute: () => false, _prodByName: () => null,
  _isFeeItem: () => false, _isServiceCat: () => false, _itemIsSticker: () => false,
  _orderDesignUrls: () => [], docLabel: p => p.docNumber,
  _FINISH_STEP_KEYS: ['qc', 'pack'],
});
vm.runInContext(source.match(/function _zhOnly\(label\) \{[^\n]+/)[0], context);
vm.runInContext(functionSource('_stepLetterMap') + '\n' + functionSource('_pbCollectUnits'), context);
for (const [label, n] of [['free-work', 6], ['repair-A', 1], ['repair-B', 1]]) {
  check(`production card ${label}: QC + save/reload keeps board ${n}/${n}, original workers/times and track settings`, () => {
    const before = item(n); load([before]);
    const p = { id: label, docNumber: 'SYNTHETIC-' + label, productionArranged: true,
      productionReceived: true, productionDone: false, qcPassed: false, qtItems: [before] };
    context.projects = [p];
    const originalUnits = plain(context._pbCollectUnits()); assert.equal(originalUnits.length, n);
    callbacks['btn-qc-pass'](); context.data = { qtItems: context._readQtItemsFromDOM() };
    vm.runInContext(qcPatch, context);
    // Serialize exactly as persisted JSON then open the card again. No live writes.
    const stored = plain({ ...p, ...context.data }); context.projects = [stored]; load(stored.qtItems);
    const afterUnits = plain(context._pbCollectUnits());
    assert.deepEqual(afterUnits, originalUnits);
    assert.equal(afterUnits.filter(u => u.status === 'done').length, n);
    assert.equal(stored.qcPassed, true); assert.equal(stored.productionDone, false);
    assert.deepEqual(stored.qtItems[0], before);
    // A second ordinary card save must not remove the steps either.
    assert.deepEqual(plain(context._readQtItemsFromDOM()[0]), before);
  });
}
check('13 completed production cards can pass QC without losing their saved definitions', () => {
  const batch = Array.from({ length: 13 }, (_, i) => ({ id: 'pending-' + i, docNumber: 'SYNTHETIC-' + i,
    productionArranged: true, productionDone: false, qtItems: [item(i % 2 ? 1 : 6)] }));
  context.projects = batch; const before = plain(context._pbCollectUnits());
  for (const p of batch) {
    load(p.qtItems); callbacks['btn-qc-pass'](); context.data = { qtItems: context._readQtItemsFromDOM() };
    vm.runInContext(qcPatch, context); Object.assign(p, plain(context.data));
  }
  assert.deepEqual(plain(context._pbCollectUnits()), before);
  assert.ok(batch.every(p => p.qcPassed));
});
check('orders outside production keep their steps without being dispatched by QC', () => {
  load([item(1)]); callbacks['btn-qc-pass'](); context.data = { qtItems: context._readQtItemsFromDOM() };
  vm.runInContext(qcPatch, context);
  context.projects = [{ id: 'outside', productionArranged: false, ...plain(context.data) }];
  assert.equal(context._pbCollectUnits().length, 0); assert.equal(context.data.qtItems[0].extraSteps.length, 1);
});
check('already-lost definitions are not guessed from orphan completion records', () => {
  const broken = item(1); delete broken.extraSteps; load([broken]);
  const saved = context._readQtItemsFromDOM()[0];
  assert.equal(saved.extraSteps, undefined); assert.equal(context._itemFlow(saved, null).length, 0);
  assert.deepEqual(plain(saved.prodSteps), broken.prodSteps);
});
for (const changed of [true, false]) check(`card history records QC only when it changes (${changed})`, () => {
  const start = source.indexOf('const _nowISO = new Date().toISOString(), _byNm');
  const end = source.indexOf('\n      }', start);
  context.p = { qcPassed: false }; context.data = { qcPassed: changed, history: [] }; context.changes = [];
  vm.runInContext('{ ' + source.slice(start, end) + ' }', context);
  assert.equal(context.data.history.length, changed ? 1 : 0);
  if (changed) assert.match(context.data.history[0].note, /QC.*✗ → ✔/);
});
console.log(`${count} cases passed; no live writes.`);
