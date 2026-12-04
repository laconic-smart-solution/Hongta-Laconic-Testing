const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require.resolve('../app.js'), 'utf8');
const ctx = vm.createContext({effectiveInstallDate:p=>p.installDate});
for (const name of ['_installRounds','_visitTimeline','_visitNumber']) {
  const start=source.indexOf('function '+name+'('), lineEnd=source.indexOf('\n',start);
  const end=source.slice(start,lineEnd).includes('}') ? lineEnd : source.indexOf('\n}',start)+2;
  vm.runInContext(source.slice(start,end),ctx);
}
function fixture() { return {installDate:'2026-11-24',installRounds:[
  {seq:2,date:'2026-11-25',type:'downtime'},
  {seq:3,date:'2026-11-26',type:'additional'},
  {seq:4,date:'2026-11-23',type:'demolition'},
],installAssignments:[{forRound:4,price:7000,paid:true,paidPS:'old-PS'}],files:[{installRoundSeq:4,url:'demolition-photo'}]}; }
test('backdated visit precedes main installation without changing financial or photo links',()=>{
  const p=fixture(), before=JSON.stringify(p), timeline=ctx._visitTimeline(p);
  assert.deepEqual(Array.from(timeline,r=>r.seq),[4,1,2,3]);
  assert.deepEqual(Array.from(timeline,r=>r.displayNo),[1,2,3,4]);
  assert.equal(ctx._visitNumber(p,4),1);
  assert.equal(JSON.stringify(p),before);
  p.installRounds[2].date='2026-11-27';
  assert.equal(ctx._visitNumber(p,4),4);
  assert.equal(p.installAssignments[0].forRound,4);
  assert.equal(p.files[0].installRoundSeq,4);
  assert.equal(p.installAssignments[0].paidPS,'old-PS');
});
test('same-day ordering stays stable; undated visits sort last and main type is independent',()=>{
  const p=fixture(); p.installMainType='demolition';
  p.installRounds[0].date='2026-11-24'; p.installRounds[1].date='';
  const rows=ctx._visitTimeline(p);
  assert.deepEqual(Array.from(rows,r=>r.seq),[4,1,2,3]);
  assert.equal(rows.find(r=>r.seq===1).type,'demolition');
});


test('wiring before main is round one; undated legacy wiring never claims a numbered visit',()=>{
  const p={installDate:'2026-12-10',installRounds:[{seq:2,type:'wiring',date:'2026-11-26',done:true}],
    installAssignments:[{forRound:2,price:2000,paid:true}],files:[{installRoundSeq:1,url:'legacy'}]};
  const before=JSON.stringify(p);
  assert.equal(ctx._visitNumber(p,2),1);
  assert.equal(ctx._visitNumber(p,1),2);
  assert.equal(JSON.stringify(p),before);
  p.installRounds[0].date='';
  assert.equal(ctx._visitNumber(p,2),'ยังไม่ระบุวัน');
  assert.equal(p.installAssignments[0].forRound,2);
  assert.equal(p.files[0].installRoundSeq,1);
});
