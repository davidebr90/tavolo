import test from 'node:test';
import assert from 'node:assert/strict';
import {create,snapshot,spectator,join,playBot} from '../src/room.mjs';
import {changeSeat,summary,directory,record} from '../src/offices.mjs';
function game(){
  const r=create('scopa','Anna','owner',{players:4,bots:2});
  join(r,'Eva','other');
  return {...r,creator:'owner',office:2};
}
const ask=(r,token='candidate')=>changeSeat(r,token,{action:'ask',name:'Nuovo',seat:1});
test('A request never grants a hand, the approved member keeps the position and a stale bot cannot act',()=>{
  const r=game();
  r.game.turn=1;
  const before=structuredClone(r.game),version=r.version;
  ask(r);
  assert.throws(()=>snapshot(r,'candidate'));
  assert.equal(snapshot(r,spectator).requests,undefined);
  assert.equal(JSON.stringify(summary('code',r)).includes('candidate'),false);
  const {id}=snapshot(r,'owner').requests[0];
  const approve={action:'approve',id};
  assert.throws(()=>changeSeat(r,'stranger',approve));
  assert.equal(changeSeat(r,'other',approve),'voted');
  assert.equal(changeSeat(r,'owner',approve),'accepted');
  assert.equal(playBot(r,'owner',{version}),false);
  assert.deepEqual(r.game,before);
  assert.equal(snapshot(r,'candidate').side,1);
  assert.deepEqual(snapshot(r,'candidate').game.hand,before.hands[1]);
  assert.throws(()=>changeSeat(r,'other',approve));
});
test('An administrator may grant only their own office and a second applicant never inherits that seat',()=>{
  const r=game();
  ask(r);ask(r,'second');
  const action={action:'approve',id:r.requests[0].id};
  assert.throws(()=>changeSeat(r,'admin',action,3));
  assert.equal(changeSeat(r,'admin',action,2),'accepted');
  assert.equal(changeSeat(r,'second',{action:'status'}),'ended');
  assert.throws(()=>ask(r,'second'));
});
test('Rejection, time limits and delayed directory updates preserve the actual seat',()=>{
  const r=game(),index=directory();
  ask(r);
  changeSeat(r,'owner',{action:'decline',id:r.requests[0].id});
  assert.equal(changeSeat(r,'candidate',{action:'status'}),'ended');
  ask(r);r.requests[0].time-=310000;
  assert.throws(()=>changeSeat(r,'owner',{action:'approve',id:r.requests[0].id}));
  const first=summary('code',{...r,indexRevision:1});
  record(index,{...first,active:false,revision:2});
  record(index,first);
  assert.equal(index.tables.code.active,false);
});

test('Only office administrators can edit persistent titles and descriptions',async()=>{
  const {offices}=await import('../src/offices.mjs');
  let index;
  async function send(user,data){
    const req=new Request('https://test.invalid/api/offices?id=1',{headers:{Authorization:'Bearer '+user.repeat(64)},
      method:'POST',body:JSON.stringify(data)});
    return (await offices(req,()=>structuredClone(index),value=>{index=value;})).json();
  }
  await send('a',{id:1,name:'Anna'});
  await send('b',{id:1,name:'Luca'});
  const edit={action:'edit',title:'Pausa',description:'Dalle 13'};
  assert.ok((await send('b',edit)).error);
  assert.ok((await send('a',{...edit,title:'x'.repeat(49)})).error);
  const {items}=await send('a',edit);
  assert.equal(items[0].title,'Pausa');
  assert.equal(items[0].description,edit.description);
  assert.deepEqual(items[0].members,['Anna','Luca']);
  assert.ok((await send('a',{...edit,title:''})).error);
  const create=title=>send('a',{name:'Anna',create:true,title});
  for(const title of [undefined,'  ','Ufficio 01','  PAUSA  '])assert.ok((await create(title)).error);
  assert.equal((await create('  Dopo   cena ')).items[1].title,'Dopo cena');
  assert.ok((await send('a',{...edit,title:'dopo cena'})).error);
});
