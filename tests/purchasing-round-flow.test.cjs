const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const source = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const ctx = vm.createContext({
  effectiveInstallDate: p => p.installDate,
  _installerById: id => id ? { name: id, phone: 'phone-' + id } : null,
  docLabel: p => p.docNumber,
  escapeHTML: String, escapeAttr: String, displayDate: String,
  _canMarkInstall: () => true,
  _asgLegacyWiring: () => false, _wiringDone: () => false,
  _fcSplitUrls: x => [x],
});
function load(name) {
  const start = source.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name);
  const end = source.indexOf('\n}', start) + 2;
  vm.runInContext(source.slice(start, end), ctx);
}
// One-line helpers must be sliced separately.
for (const name of ['_installRounds', '_assignmentRoundSeq', '_instCostSum', '_instBaseAmt', '_instAsgAmt', '_instPayable', '_instPaidAmt', '_instRemain']) {
  const start = source.indexOf('function ' + name + '(');
  vm.runInContext(source.slice(start, source.indexOf('\n', start)), ctx);
}
for (const name of ['_instSnapshot', '_visitTimeline', '_visitNumber', '_instAssigns', '_purchRoundAssigns', '_purchRoundQueue', '_assignmentVisitDate', '_assignmentPhotos', '_purchRoundRowHTML', '_instAsgReady', '_instLegacyPatch', '_reconcileRoundAssigns', '_instAsgRR', '_instAsgPS']) load(name);
function job() {
  return { docNumber: 'SO-example', closeStatus: 'paid', installDate: '2026-11-24',
    stages: { STEP: { installApproved: true } },
    installAssignments: [{id:'first', installerId:'old', price:5000, paid:true, settled:true, paidAmount:5000, paidPS:'PS-old'}],
    installRounds: [
      { seq:2, date:'2026-11-25', crewType:'outside', awaitingInstaller:true, done:false },
      { seq:3, date:'2026-11-26', installerId:'third', installerName:'third', done:false },
      { seq:4, date:'2026-11-23', installerId:'fourth', done:false },
    ], files:[{url:'old-photo', tags:{site:true}, installRoundSeq:1}],
  };
}
const seqs = (p,k) => Array.from(ctx._purchRoundQueue(p,k), r => r.seq);
test('closed SO retains separate pending visits, including old rounds without routing flag', () => {
  const p=job();
  assert.deepEqual(seqs(p,'pu-toassign'),[2]);
  assert.deepEqual(seqs(p,'pu-assigned'),[4,3]);
  p.installRounds[2].crewType='inhouse';
  assert.deepEqual(seqs(p,'pu-assigned'),[3]);
  p.status='cancelled'; assert.deepEqual(seqs(p,'pu-assigned'),[]);
});
test('queue transitions and legacy summary preserve first payment', () => {
  const p=job(), first=JSON.stringify(p.installAssignments[0]);
  const a={id:'new',forRound:2,installerId:'new',price:1500,paid:false,settled:false};
  p.installAssignments.push(a);
  assert.deepEqual(seqs(p,'pu-toassign'),[]);
  assert.deepEqual(seqs(p,'pu-assigned'),[4,2,3]);
  assert.equal(ctx._instAsgReady(p,a),false); // Main completion cannot complete a new visit.
  p.installRounds[0].done=true;
  assert.equal(ctx._instAsgReady(p,a),true);
  assert.deepEqual(seqs(p,'pu-assigned'),[4,3]);
  p.installRounds[1].done=true;
  assert.deepEqual(seqs(p,'pu-fill'),[3]);
  a.settled=true; a.paid=true;
  assert.equal(JSON.stringify(p.installAssignments[0]),first);
  assert.equal(ctx._instLegacyPatch(p.installAssignments).installerId,'old');
  assert.equal(ctx._instLegacyPatch(p.installAssignments).installPrice,5000);
  assert.equal(ctx._instLegacyPatch(p.installAssignments).installPaid,true);
});
test('actual scoped save persists chosen round and preserves other paid records; stale dialog is rejected', async () => {
  const p=job(); p.id='example';
  p.installAssignments.push(...[3,4,5].map(seq=>({id:'existing-'+seq,forRound:seq,installerId:'crew-'+seq,price:500})));
  let persisted, stale=false;
  const notices=[];
  Object.assign(ctx, {
    window:{}, projects:[p], canAssignInstaller:()=>true,
    currentUser:{name:'tester'}, db:{}, doc:()=>({}), serverTimestamp:()=> 'timestamp',
    toast:(msg)=>notices.push(msg), logActivity:()=>{}, renderHomeTodos:()=>{}, _showTodo:()=>{},
    runTransaction:async (_db,fn)=>fn({
      get:async()=>({exists:()=>true,data:()=> stale ? {...p,installAssignments:p.installAssignments.map((a,i)=>i===0?{...a,price:999}:a)} : {...p, installAssignments:p.installAssignments.map(a=>Object.fromEntries(Object.entries(a).reverse())), installRounds:p.installRounds.map(r=>Object.fromEntries(Object.entries(r).reverse()))}}),
      set:(_ref,patch)=>{persisted=patch;},
    }),
  });
  const start=source.indexOf('window._saveInstTechs =');
  const end=source.indexOf('\n};',start)+3;
  vm.runInContext(source.slice(start,end),ctx);
  const row={dataset:{},querySelector:sel=>({
    '.it-installer':{value:'new'}, '.it-price':{value:'1500'}, '.it-extra':{value:'0'},
    '.it-note':{value:'second visit'}, '.it-round':{value:'1'},
  }[sel] || null),querySelectorAll:()=>[]};
  const ov={dataset:{roundSeq:'2',assignmentSnapshot:ctx._instSnapshot(p.installAssignments),roundSnapshot:ctx._instSnapshot(p.installRounds),otherCostSnapshot:ctx._instSnapshot([])},
    querySelectorAll:sel=> sel==='.it-row' ? [row] : sel==='.it-installer' ? [{value:'new'}] : [],remove:()=>{}};
  const first=JSON.stringify(p.installAssignments[0]);
  await ctx.window._saveInstTechs('example',ov,'pu-toassign');
  assert.ok(persisted);
  assert.equal(JSON.stringify(persisted.installAssignments[0]),first);
  assert.equal(persisted.installAssignments.at(-1).forRound,2);
  assert.equal(persisted.installerId,'old');
  assert.equal(persisted.installRounds[0].installerId,'new');
  assert.equal(persisted.installRounds[0].awaitingInstaller,false);
  assert.deepEqual(seqs(p,'pu-assigned'),[4,2,3]);
  persisted=null; stale=true;
  await ctx.window._saveInstTechs('example',ov,'pu-toassign');
  assert.equal(persisted,null);
  assert.ok(notices.some(x=>x.includes('ข้อมูลช่างหรือรอบเปลี่ยนแล้ว')));
});
test('new-only assignments do not become the main installer or main installation fee', () => {
  const patch=ctx._instLegacyPatch([{forRound:3,installerId:'third',price:7000}]);
  assert.equal(patch.installerId,''); assert.equal(patch.installPrice,0);
  assert.equal(patch.installPaid,false);
});
test('RR and PS of the original SO are not inherited by another visit', () => {
  const p=job(); p.stages.STEP.rrNumber='RR-first'; p.installPaidPS='PS-first';
  assert.equal(ctx._instAsgRR(p,{forRound:3}),'');
  assert.equal(ctx._instAsgPS(p,{forRound:3}),'');
  assert.equal(ctx._instAsgRR(p,{forRound:3,rrNo:'RR-third'}),'RR-third');
  assert.equal(ctx._instAsgPS(p,{forRound:3,paidPS:'PS-third'}),'PS-third');
  assert.equal(ctx._instAsgRR(p,{}),'RR-first');
});
test('round evidence and date stay separate; missing round never falls back to main completion', () => {
  const p=job();
  assert.equal(ctx._assignmentVisitDate(p,{forRound:3}),'2026-11-26');
  assert.deepEqual(Array.from(ctx._assignmentPhotos(p,{forRound:3})),[]);
  assert.equal(ctx._instAsgReady(p,{forRound:99}),false);
  const html=ctx._purchRoundRowHTML(p,p.installRounds[1],'pu-assigned',true);
  assert.match(html,/รอบ 4/); assert.match(html,/2026-11-26/);
  assert.match(html,/roundSeq:3/); assert.match(html,/data-round-seq="3"/);
  assert.match(html,/ยังไม่มีรูป/); assert.doesNotMatch(html,/old-photo/);
});
test('reconciliation preserves settled and partially paid amounts and creates no duplicate manual fee', () => {
  for (const payment of [{settled:true},{paid:true},{paidAmount:500}]) {
    const p=job(); p.installAssignments=[{id:'round3',fromRound:true,roundSeq:3,price:1000,installerId:'third',...payment}];
    p.installRounds[1].charge=true; p.installRounds[1].fee=9999;
    assert.equal(ctx._reconcileRoundAssigns(p,p.installRounds)[0].price,1000);
    p.installRounds[1].charge=false;
    assert.equal(ctx._reconcileRoundAssigns(p,p.installRounds)[0].price,1000);
    assert.equal(ctx._reconcileRoundAssigns(p,[])[0].price,1000);
  }
  const p=job(); p.installRounds[1].charge=true; p.installRounds[1].fee=1500;
  p.installAssignments.push({id:'manual',forRound:3,installerId:'third',price:1500});
  assert.equal(ctx._reconcileRoundAssigns(p,p.installRounds).length,2);
});


test('paid old visit does not re-enter purchasing queues; new and partial visits remain', () => {
  const p=job();
  const paid={id:'paid-third',forRound:3,installerId:'third',price:3000,paid:true};
  p.installAssignments.push(paid);
  assert.deepEqual(seqs(p,'pu-assigned'),[4]);
  paid.paid=false; paid.paidAmount=3000;
  assert.deepEqual(seqs(p,'pu-assigned'),[4]);
  paid.paidAmount=1500;
  assert.deepEqual(seqs(p,'pu-assigned'),[4,3]);
  paid.paid=true;
  p.installAssignments.push({id:'another-third',forRound:3,installerId:'another',price:500});
  assert.deepEqual(seqs(p,'pu-assigned'),[4,3]);
  assert.deepEqual(seqs(p,'pu-toassign'),[2]);
});

test('snapshot ignores nested map key order, but detects financial, round and array changes',()=>{
  const a=[{id:'a',price:500,payments:[{amount:200,ps:'PS1'}]}];
  const b=[{payments:[{ps:'PS1',amount:200}],price:500,id:'a'}];
  assert.equal(ctx._instSnapshot(a),ctx._instSnapshot(b));
  b[0].payments[0].amount=201;
  assert.notEqual(ctx._instSnapshot(a),ctx._instSnapshot(b));
  assert.notEqual(ctx._instSnapshot([{seq:2},{seq:3}]),ctx._instSnapshot([{seq:3},{seq:2}]));
});
