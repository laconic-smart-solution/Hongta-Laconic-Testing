import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const helper = fs.readFileSync(new URL('../shared/print-reroute.js', import.meta.url), 'utf8').replaceAll('export function ', 'function ');
const source = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const section = (start, end) => source.slice(source.indexOf(start), source.indexOf(end, source.indexOf(start)));
const original = {desc:'test print',size:'154×90',qty:1,price:123,prodSteps:{},outsource:{active:true,route:'design',sentToSub:true,subName:'vendor',printUrl:'saved-file',amount:99}};
let stored, writes = 0, answers = [], allowed = true;
const context = vm.createContext({
  console, window:{}, projects:[], products:[], currentUser:{name:'tester'}, db:{},
  doc:()=>({}), serverTimestamp:()=> 'timestamp',
  runTransaction:async (_db, fn)=>fn({get:async()=>({exists:()=>true,data:()=>structuredClone(stored)}),update:(_ref,patch)=>{stored={...stored,...structuredClone(patch)};writes++;}}),
  prompt:()=>answers.shift(),confirm:()=>true,toast:()=>{},permCan:()=>allowed,
  docLabel:p=>p.id,logActivity:()=>{},renderHomeTodos:()=>{},renderProdBoard:()=>{},
  _prodByName:()=>null,_isFeeItem:()=>false,_isServiceCat:()=>false,
  _itemIsSticker:()=>false,_gfxLegacy:()=>false,_zhOnly:x=>x,_orderDesignUrls:()=>[],
  _GFX_KEYS:['design','print','diecut'], _FINISH_STEP_KEYS:[],
  PRODUCTION_STEPS:[{key:'print',label:'print',dept:'design'},{key:'diecut',label:'diecut',dept:'design'}],
});
vm.runInContext(helper + '\n' + section('function _gfxStepOf(', 'function _gfxLegacy('), context);
// Only the corrected-item branch of the real flow function is needed here.
vm.runInContext(section('function _itemFlow(', '\nfunction _pbCollectUnits(') + '\n' + section('function _pbCollectUnits(', '\n// 写回一个项目'),context);
vm.runInContext(section('function _osRerouteCan()', 'window._osUploadPrint') + '\n' + section('function _osInPurch(', 'function _osPurchHas(') + '\n' + section('function _printOsItems(', 'function _printOsUnpaid('),context);
const transform = (item,diecut=false)=>context.reroutePrintItem(item,{diecut,reason:'wrong route',by:'tester',at:'now'});
const converted=transform(original,true);
assert.equal(original.outsource.active,true);
assert.equal(converted.outsource.active,false);
assert.equal(converted.price,123);
assert.equal(converted.size,original.size);
assert.equal(converted.outsource.printUrl,'saved-file');
assert.deepEqual(JSON.parse(JSON.stringify(converted.printReroute.previousOutsource)),original.outsource);
assert.equal(context._osInPurch(converted),false);
assert.equal(context._printOsItems({qtItems:[converted]}).length,0,'not a new print cost until graphics submits');
vm.runInContext(section('function _osRoundMoney(', 'window._printOsSetDiff') + '\n' + section('function _osPrintPartPrefix(', 'window._pbOutsourceDesign'),context);
const submitted=context._osPrintBatchItems([converted,{desc:'untouched'}],[{idx:0,sid:'print',key:'print',details:{osPw:1.54,osPh:.9,osQty:1,osShotId:'test-evidence'}}],{osVendor:'chosen vendor'},'graphic','now');
assert.equal(context._printOsItems({qtItems:submitted}).length,1,'graphics submission appears in printing purchasing');
assert.equal(context._osInPurch(submitted[0]),false,'never returns to whole-item subcontract purchasing');
assert.equal(submitted[1].desc,'untouched');
for(const patch of [{paid:true},{paidAmount:1},{paidAt:'old'},{lastPS:'PS'},{payments:[{amt:1}]}]) assert.throws(()=>transform({...original,outsource:{...original.outsource,...patch}}));
for(const flag of ['osOut','osSettled','osPaid','claimedAt','doneAt']) assert.throws(()=>transform({...original,prodSteps:{print:{[flag]:true}}}));
assert.throws(()=>transform({...original,feeItem:true}));
assert.throws(()=>transform(converted),'cannot convert twice');
assert.throws(()=>context.reroutePrintItem(original,{reason:' '}));
for(const flags of [{closeStatus:'closed'},{productionDone:true},{productionArranged:false},{closeStatus:'partial',productionDone:true,designStageOnly:true}]) {
  const p={id:'test',productionArranged:true,...flags,qtItems:[converted,{desc:'unrelated',prodSteps:{}}]};
  context.projects=[p];
  const units=context._pbCollectUnits();
  assert.equal(units.length,2,'closed orders expose only corrected print/diecut');
  assert.ok(units.every(u=>u.idx===0));
  p.status='cancelled'; assert.equal(context._pbCollectUnits().length,0);
}
const printOnly=transform(original);
assert.equal(context.pendingPrintReroute({...printOnly,prodSteps:{print:{doneAt:'now'}}}),false);
assert.equal(context.pendingPrintReroute({...converted,prodSteps:{print:{doneAt:'now'}}}),true);
assert.equal(context.pendingPrintReroute({...converted,prodSteps:{print:{doneAt:'now'},diecut:{doneAt:'now'}}}),false);
function reset(){stored={id:'test',closeStatus:'closed',productionDone:true,total:987,qtItems:[structuredClone(original),{desc:'sibling',price:555}]};context.projects=[structuredClone(stored)];answers=['2','wrong route'];writes=0;allowed=true;}
reset(); await context.window._osReroutePrint('test',0);
assert.equal(writes,1);assert.equal(stored.qtItems[0].gfx.diecut,true);
assert.equal(stored.closeStatus,'closed');assert.equal(stored.total,987);assert.equal(stored.productionDone,true);
assert.deepEqual(stored.qtItems[1],{desc:'sibling',price:555});
await context.window._osReroutePrint('test',0);assert.equal(writes,1);
reset();stored.qtItems[0].outsource.paidAmount=1;await context.window._osReroutePrint('test',0);assert.equal(writes,0,'stale conversion cannot discard payment');
reset();stored.qtItems[1].price=777;await context.window._osReroutePrint('test',0);assert.equal(stored.qtItems[1].price,777,'fresh sibling edits preserved');
reset();allowed=false;await context.window._osReroutePrint('test',0);assert.equal(writes,0);
reset();stored.cancelPending=true;await context.window._osReroutePrint('test',0);assert.equal(writes,0);
reset();stored.qtItems[0]=transform(stored.qtItems[0]);assert.equal(await context._osPatchItem('test',0,{paidAmount:99},original),false);assert.equal(writes,0,'old payment cannot revive converted route');
reset();await context._osPatchItem('test',0,{paidAmount:1},original);assert.equal(stored.qtItems[0].outsource.paidAmount,1);
console.log('PASS: routing, payment blocks, closed-order queues, sibling preservation, permissions, stale-write guards');
