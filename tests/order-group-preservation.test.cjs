const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const nodes = {
  'f-group': { value: '', tagName: 'SELECT' },
  'f-group-auto-hint': { style: {}, textContent: '' },
  'f-group-nogroup': { style: {} },
  'f-customer-code': { value: 'C-001' },
  'f-customer': { value: 'Synthetic customer' },
};
const handlers = {};
const context = {
  customers: [], $: id => nodes[id] || { addEventListener: (event, fn) => { handlers[id] = fn; } },
  refreshWorkGroupDropdown: value => { nodes['f-group'].value = value; },
  findCustomersByName: name => context.customers.filter(c => c.customerName === name),
  isQcStaff: () => true, currentUser: { name: 'Test QC' }, applyQcUI() {}, toast() {},
  _qcPassed: false, _qcLoadedVal: false, _qcBy: '', _qcAt: '',
};
vm.createContext(context);
const start = source.indexOf('function _workGroupFromCustomer(');
const end = source.indexOf('function renderGroups()', start);
vm.runInContext(source.slice(start, end), context);
const qcStart = source.indexOf('$("btn-qc-pass")?.addEventListener');
const qcEnd = source.indexOf('$("btn-qc-undo")', qcStart);
vm.runInContext(source.slice(qcStart, qcEnd), context);
const openingLine = source.split('\n').find(l => l.includes('linkGroupFromCustomer(p?.customerCode, p?.customer, p?.group,'));
assert.ok(openingLine, 'Existing-order opening must use the preservation mode');
const groupExpression = source.match(/^    group: (_workGroupForSave\(.+\)),\r?$/m)?.[1];
assert.ok(groupExpression, 'Actual save payload must use the group guard');
const qcPatchLine = source.split('\n').find(l => l.includes('if (_qcPassed !== _qcLoadedVal)'));
let count = 0;
function check(name, fn) { fn(); count++; console.log('PASS', name); }
const original = () => ({ customerCode: 'C-001', customer: 'Synthetic customer', group: 'MINOR', orderType: 'SX' });
for (const master of ['', undefined, '  ', 'CRC', 'MINOR']) {
  check(`open existing order + save QC preserves MINOR (customer group ${JSON.stringify(master)})`, () => {
    const customer = { customerCode: 'C-001', customerName: 'Synthetic customer', group: master };
    context.customers = [customer]; context.p = original(); context.editingProj = context.p;
    nodes['f-customer-code'].value = 'C-001'; nodes['f-customer'].value = 'Synthetic customer';
    vm.runInContext(openingLine, context);
    assert.equal(nodes['f-group'].value, 'MINOR');
    context._qcPassed = false; handlers['btn-qc-pass']();
    context.data = { group: vm.runInContext(groupExpression, context) };
    vm.runInContext(qcPatchLine, context);
    assert.equal(context.data.group, 'MINOR');
    assert.equal(context.data.qcPassed, true);
    assert.equal(context.data.qcPassedBy, 'Test QC');
    assert.deepEqual(customer, { customerCode: 'C-001', customerName: 'Synthetic customer', group: master });
  });
}
check('missing customer record preserves existing order group', () => {
  context.customers = []; context.p = original();
  vm.runInContext(openingLine, context);
  assert.equal(nodes['f-group'].value, 'MINOR');
});
check('display explains fallback and still warns about empty customer master', () => {
  context.customers = [{ customerCode: 'C-001', group: '' }];
  context.linkGroupFromCustomer('C-001', 'Synthetic customer', 'MINOR', { preserveSaved: true });
  assert.equal(nodes['f-group-auto-hint'].style.display, 'block');
  assert.match(nodes['f-group-auto-hint'].textContent, /บันทึกไว้ในใบงาน/);
  assert.equal(nodes['f-group-nogroup'].style.display, 'block');
});
for (const [master, saved, expected] of [['MINOR', '', 'MINOR'], ['', '', ''], ['', 'MINOR', 'MINOR'], ['CRC', 'MINOR', 'CRC']]) {
  check(`new order / explicit relink ${JSON.stringify([master, saved])}`, () => {
    assert.equal(context._workGroupFromCustomer(master, saved), expected);
  });
}
check('save guard preserves a populated group if same customer form is unexpectedly empty', () => {
  assert.equal(context._workGroupForSave('', original(), 'C-001', 'Synthetic customer'), 'MINOR');
  assert.equal(context._workGroupForSave('   ', original(), ' C-001 ', 'Synthetic customer'), 'MINOR');
});
check('same-name different-code customer must not inherit previous group', () => {
  assert.equal(context._workGroupForSave('', original(), 'C-002', 'Synthetic customer'), '');
});
check('switching to a customer without a code must not inherit previous coded customer group', () => {
  assert.equal(context._workGroupForSave('', original(), '', 'Synthetic customer'), '');
});
check('legacy no-code order retains group only for same customer name', () => {
  const p = { ...original(), customerCode: '' };
  assert.equal(context._workGroupForSave('', p, '', 'Synthetic customer'), 'MINOR');
  assert.equal(context._workGroupForSave('', p, '', 'Other customer'), '');
});
check('new order does not reuse previous group', () => {
  assert.equal(context._workGroupForSave('', null, 'C-001', 'Synthetic customer'), '');
});
check('explicit nonempty group is retained', () => {
  assert.equal(context._workGroupForSave(' CRC ', original(), 'C-002', 'Other customer'), 'CRC');
});
check('already-lost group is not inferred from other orders or history', () => {
  assert.equal(context._workGroupForSave('', { ...original(), group: '' }, 'C-001', 'Synthetic customer'), '');
});
console.log(`${count} cases passed; no live writes.`);
