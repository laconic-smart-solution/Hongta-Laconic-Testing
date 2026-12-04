const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
let loaded;
async function api(){
  if(!loaded)loaded=(async()=>{const mod=new vm.SourceTextModule(fs.readFileSync(require.resolve('../shared/damage-order.js'),'utf8'));await mod.link(()=>{throw Error('unexpected dependency');});await mod.evaluate();return mod.namespace;})();
  return loaded;
}
const context={source:{id:'source',orderType:'SO',docNumber:'SO-TEST',installAssignments:[{id:'a2',installerId:'crew'}]},installers:[{id:'crew'}],employees:[{id:'e1',name:'Employee'}],products:[{id:'prod1',category:'หมวดจริงจากผลิต',name:'ชิ้นงานผลิต'}],roundIds:[1,2]};
const draft=()=>({type:'B',installerId:'crew',assignmentId:'a2',items:[{productId:'prod1',quantity:2}],cause:'missing_items',kinds:['material','labor','visits'],visits:[{roundId:2,date:'2026-11-27'}]});
test('A/B numbering uses Buddhist year in Bangkok and never wraps sequence',async()=>{const a=await api();assert.equal(a.damageNumber('A','69',1),'A69-001');assert.equal(a.damageNumber('B','69',1000),'B69-1000');assert.equal(a.damageYear(new Date('2026-12-31T17:00:00Z')),'70');assert.throws(()=>a.damageNumber('SD','69',1));});
test('B uses production catalogue, exact source assignment and stable visit IDs',async()=>{const a=await api();const out=a.validateDamageDraft(draft(),context);assert.equal(out.items[0].category,'หมวดจริงจากผลิต');assert.equal(out.assignmentId,'a2');assert.equal(out.visits[0].roundId,2);assert.throws(()=>a.validateDamageDraft({...draft(),assignmentId:'wrong'},context));assert.throws(()=>a.validateDamageDraft({...draft(),installerId:'unknown'},context));});
test('A accepts known employee or free text and does not leak installer/financial fields',async()=>{const a=await api();for(const who of [{personId:'e1'},{personName:'New employee'}]){const out=a.validateDamageDraft({...draft(),type:'A',...who,amount:999,dmgDeduct:888,approved:true},context);assert.ok(out.personName);assert.equal(out.installerId,'');assert.equal(out.assignmentId,'');assert.equal(out.amount,undefined);assert.equal(out.dmgDeduct,undefined);assert.equal(out.approved,undefined);}});
test('invalid quantities, missing other reason and duplicate visits are rejected',async()=>{const a=await api();for(const quantity of [0,-1,NaN,Infinity])assert.throws(()=>a.validateDamageDraft({...draft(),items:[{productId:'prod1',quantity}]},context));assert.throws(()=>a.validateDamageDraft({...draft(),cause:'other',causeNote:''},context));assert.throws(()=>a.validateDamageDraft({...draft(),visits:[{roundId:2,date:'2026-11-27'},{roundId:2,date:'2026-11-27'}]},context));});
test('B warning exists before approval or any amount is entered',async()=>{const a=await api();assert.equal(a.damageWarning({type:'B',status:'draft'}),true);assert.equal(a.damageWarning({type:'A'}),false);assert.equal(a.damageWarning({type:'B',deductionStatus:'completed'}),false);});
test('deduction is capped, repeated application is idempotent, locked payments are rejected',async()=>{const a=await api();const p={approvedCents:150000,assignment:{availableCents:100000}};assert.equal(a.deductionPlan(p).applyCents,100000);assert.equal(a.deductionPlan(p).remainingCents,50000);assert.equal(a.deductionPlan({...p,applicationExists:true}).applyCents,0);for(const lock of [{paid:true},{settled:true},{paidAmount:1}])assert.throws(()=>a.deductionPlan({...p,assignment:{availableCents:100000,...lock}}));});
test('SD deduction requires approved B, matching source and exactly one matching row', async()=>{
  const {validateSdDeduction}=await api();
  const sd={orderType:'SD',dmgParty:'installer',dmgApproved:true,dmgInstaller:'i',dmgSo:'so123'};
  const source={docNumber:'SO123'}, rows=[{id:'a',installerId:'i'}];
  assert.equal(validateSdDeduction(sd,source,rows,'a'),rows[0]);
  for(const change of [{dmgParty:'employee'},{dmgApproved:false},{dmgDeductDone:true},{dmgSo:'SX999'},{dmgInstaller:'other'}])
    assert.throws(()=>validateSdDeduction({...sd,...change},source,rows,'a'));
  assert.throws(()=>validateSdDeduction(sd,source,[...rows,...rows],'a'));
});
