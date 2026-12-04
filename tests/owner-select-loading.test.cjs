const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../app.js'), 'utf8');
function setup() {
  const select = { value: '', disabled: false, innerHTML: '' };
  const status = { textContent: '', style: {} };
  const retry = { hidden: true };
  const elements = { 'f-primary-owner': select, 'f-primary-owner-status': status, 'f-primary-owner-retry': retry };
  let next, fail, unsubscribed = 0, subscriptions = 0;
  const ctx = vm.createContext({
    $: id => elements[id], window: {}, console: { warn() {} },
    db: {}, collection: () => ({}),
    onSnapshot: (_, success, error) => { next = success; fail = error; subscriptions++; return () => unsubscribed++; },
    escapeAttr: s => s, escapeHTML: s => s,
    _ownerIsExec: u => u.role === 'admin', _ownerActiveKnown: () => true,
    renderUsers() {},
  });
  vm.runInContext('let allUsers = []; let ownerUsersState = "loading"; let unsubUsers; let currentTab = "billing";', ctx);
  const sub = source.slice(source.indexOf('function subscribeUsers()'), source.indexOf('// 🧩 重构批text: _permEsc', source.indexOf('function subscribeUsers()')));
  const populate = source.slice(source.indexOf('function populateOwnerSelect('), source.indexOf('// 👤 通用用户下拉', source.indexOf('function populateOwnerSelect(')));
  vm.runInContext(populate + '\n' + sub, ctx);
  const load = users => next({ docs: users.map((u, i) => ({ id: String(i), data: () => u })) });
  return { ctx, select, status, retry, load, fail: () => fail(new Error('offline')), counts: () => ({ unsubscribed, subscriptions }) };
}
const sales = { email: 'test@example.invalid', department: 'ฝ่ายขาย', firstName: 'Sales' };
test('form opened before users arrive fills automatically', () => {
  const s = setup(); s.ctx.subscribeUsers();
  assert.match(s.status.textContent, /กำลังโหลด/);
  assert.doesNotMatch(s.select.innerHTML, /Sales/);
  s.load([sales]);
  assert.match(s.select.innerHTML, /Sales/);
  assert.equal(s.status.textContent, '');
  assert.equal(s.select.value, '');
});
test('snapshot refresh preserves selection and permission disabled state', () => {
  const s = setup(); s.select.value = 'Original'; s.select.disabled = true;
  s.ctx.subscribeUsers(); s.load([sales]);
  assert.equal(s.select.value, 'Original');
  assert.match(s.select.innerHTML, /Original/);
  assert.equal(s.select.disabled, true);
});
test('load failure shows retry and retry replaces listener then recovers', () => {
  const s = setup(); s.ctx.subscribeUsers(); s.fail();
  assert.match(s.status.textContent, /ไม่สำเร็จ/);
  assert.equal(s.retry.hidden, false);
  s.ctx.window._retryOwnerUsers();
  assert.deepEqual(s.counts(), { unsubscribed: 1, subscriptions: 2 });
  assert.equal(s.retry.hidden, true);
  s.load([sales]); assert.equal(s.status.textContent, '');
});
test('failed refresh keeps cached options and selected owner', () => {
  const s = setup(); s.ctx.subscribeUsers(); s.load([sales]); s.select.value = 'Sales';
  s.ctx.subscribeUsers(); s.fail();
  assert.match(s.select.innerHTML, /Sales/); assert.equal(s.select.value, 'Sales');
});
test('successful empty result is distinguished from loading and failure', () => {
  const s = setup(); s.ctx.subscribeUsers(); s.load([]);
  assert.match(s.status.textContent, /ไม่พบผู้รับผิดชอบ/); assert.equal(s.retry.hidden, true);
});
test('eligibility filter still excludes non-sales, hidden, resigned and missing email', () => {
  const s = setup(); s.ctx.subscribeUsers(); s.load([
    sales,
    { ...sales, firstName: 'Hidden', ownerHide: true },
    { ...sales, firstName: 'Resigned', resigned: true },
    { ...sales, firstName: 'NoEmail', email: '' },
    { ...sales, firstName: 'Accounting', department: 'ฝ่ายบัญชี' },
    { ...sales, firstName: 'Admin', department: 'ผู้บริหาร', role: 'admin' },
  ]);
  assert.match(s.select.innerHTML, /Sales/); assert.match(s.select.innerHTML, /Admin/);
  assert.doesNotMatch(s.select.innerHTML, /Hidden|Resigned|NoEmail|Accounting/);
});
