const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(require('node:path').join(__dirname, '../app.js'), 'utf8');
const context = vm.createContext({
  _todayStr: () => '2026-11-17', isoDate: x => String(x || ''),
  daysInCurrentStage: p => p.waitDays || 0, QT_FOLLOW_DAYS: 3,
});
for (const name of ['_ogIsSoSn', '_hasSoNo']) {
  const line = source.split('\n').find(s => s.startsWith('function ' + name + '('));
  assert.ok(line, name); vm.runInContext(line, context);
}
const start = source.indexOf('function _qtInstallDays(');
vm.runInContext(source.slice(start, source.indexOf('// ⏰ 超期未标完成', start)), context);
const qt = { orderType:'SO', docNumber:'QT6900001', stages:{QT:{docNumber:'QT6900001'}}, currentStage:'PO', stepNeeded:true, installDate:'2026-12-02' };
const eligible = patch => context._qtFollowItem({...qt, ...patch});
assert.equal(eligible({}), true, '15 days inclusive, PO stage still a QT without SO');
assert.equal(eligible({installDate:'2026-12-03'}), false, '16 days excluded');
assert.equal(eligible({installDate:'2026-11-17'}), true, 'today');
assert.equal(eligible({installDate:'2026-11-01'}), true, 'overdue retained');
for (const date of ['', 'invalid', '2026-11-31']) assert.equal(eligible({installDate:date}), false, 'invalid/missing date');
for (const patch of [{status:'cancelled'}, {cancelPending:true}, {cancelCollect:true}, {closeStatus:'paid'}, {stepNeeded:false}, {orderType:'SS'}, {orderType:'SX'}, {orderType:'Stock'}, {docNumber:'SO6900001'}, {stages:{SO:{docNumber:'SO6900001'},QT:{docNumber:'QT6900001'}}}]) assert.equal(eligible(patch), false, JSON.stringify(patch));
assert.equal(eligible({installRevisions:[{date:'2026-12-20'}]}), true, 'use sales installDate as requested');
assert.equal(eligible({currentStage:'QT', qtDocUrl:'file', installDate:'', waitDays:3}), true, 'original aging reminder preserved');
assert.equal(eligible({currentStage:'QT', qtDocUrl:'file', installDate:'2027-01-01', waitDays:3}), true, 'old reminder remains even outside 15 days');
assert.equal(eligible({currentStage:'QT', qtDocUrl:'file', waitDays:2, installDate:'2026-12-03'}), false);
assert.equal(context._qtInstallDays({...qt,installDate:'2027-01-01'},'2026-12-31'),1,'year boundary');
assert.equal(context._qtInstallDays({...qt,installDate:'2028-03-01'},'2028-02-28'),2,'leap year');
assert.equal(context._qtInstallDays({...qt,installDate:'2026-02-29'}),null,'invalid leap date');
// Check the actual card wiring and QT-only rendering extension.
const card = source.slice(source.indexOf('{ key: "s-qtfollow"'), source.indexOf('// 📧📎 合并', source.indexOf('{ key: "s-qtfollow"')));
assert.match(card, /_P\.filter\(p => ok\(p\) && _qtFollowItem\(p\)\)/);
assert.ok(!source.includes('key: "s-qt-install-due"'), 'reuse existing card, no new card');
assert.ok(!source.includes('c.qtInstallDue'), 'no abandoned renderer');
context.window={_listSearchCfg:{},_listKw:{},_listSearchBox:()=>''};
context.escapeHTML=context.escapeAttr=x=>String(x ?? '');
context.displayDate=x=>x || ''; context.docLabel=p=>p.docNumber;
const renderStart=source.indexOf('    // ⏰ เฟส1:',source.indexOf('else if (c.agingFollow)'));
const renderEnd=source.indexOf('\n  }\n  else if (c.prodSheet)',renderStart);
vm.runInContext('function renderFollow(c){let bodyHtml;'+source.slice(renderStart,renderEnd)+';return bodyHtml;}',context);
const agingCfg={kind:'qt',daysOf:p=>p.waitDays || 0,when:()=>'',link:()=>''};
const late={...qt,id:'late',qtNumber:'QT-late',installDate:'2026-11-01'};
const near={...qt,id:'near',qtNumber:'QT-near'};
const old={...qt,id:'old',qtNumber:'QT-old',installDate:'2027-01-01',waitDays:20};
const html=context.renderFollow({items:[old,near,late],agingCfg});
assert.ok(html.includes('เลยกำหนด 16 วัน'));assert.ok(html.includes('เหลือ 15 วัน'));
assert.ok(html.indexOf('<b>QT-late')<html.indexOf('<b>QT-near'));
assert.ok(html.indexOf('<b>QT-near')<html.indexOf('<b>QT-old'));
const other=context.renderFollow({items:[old],agingCfg:{...agingCfg,kind:'mail'}});
assert.ok(!other.includes('⏰ กำหนดติดตั้ง'),'other aging cards retain original columns');
console.log('PASS: existing QT card, 15-day boundary, overdue, SO exit, exclusions, original reminders and calendar dates');
