import test from 'node:test';
import assert from 'node:assert/strict';
import {start,play,view} from '../src/games.mjs';
import {create,snapshot,spectator} from '../src/room.mjs';
import {botAction,anyAction} from '../src/bots.mjs';
import {meld} from '../public/melds.mjs';

test('Tressette requires following suit, three beats ace and winning team takes thirds',()=>{
  let s=start('tressette');
  s.hands=[[0,4],[1,14],[2,13],[27,28]];
  s=play(s,{card:0});
  assert.throws(()=>play(s,{card:14}));
  for(const card of [1,2,27])s=play(s,{card});
  assert.equal(s.turn,2);
  assert.deepEqual(s.thirds,[6,0]);
});
test('Melds accept two as a natural or wild, A low or high, never two jokers',()=>{
  assert.equal(meld([0,1,2],true).joker,null);
  assert.equal(meld([1,4,6],true).joker,1);
  assert.equal(meld([11,12,0],false).points,31);
  assert.equal(meld([0,1,2],false).points,6);
  assert.equal(meld([104,105,4],true),null);
  assert.equal(meld([4,56,17],false),null);
});
test('Scala 40 checks a combined opening atomically and reserves a discard',()=>{
  const s=start('scala40');
  s.phase='play';s.hands[0]=[9,10,11,4,17,30,7];
  assert.throws(()=>play(s,{type:'meld',groups:[[9,10,11]]}));
  const next=play(s,{type:'meld',groups:[[9,10,11],[4,17,30]]});
  assert.deepEqual(next.hands[0],[7]);
  assert.equal(play(next,{type:'discard',card:7}).result,0);
});
test('Burraco takes a pozzetto on the fly, only closes with seven and a natural discard',()=>{
  const s=start('burraco');s.phase='play';s.hands[0]=[3,4,5];
  const next=play(s,{type:'meld',groups:[[3,4,5]]});
  assert.equal(next.hands[0].length,11);
  assert.equal(next.taken[0],true);
  next.hands[0]=[9];
  assert.throws(()=>play(next,{type:'discard',card:9}));
  next.hands[0]=[6,7,8,9,10];
  const ready=play(next,{type:'attach',index:0,cards:[6,7,8,9]});
  assert.equal(play(ready,{type:'discard',card:10}).result,0);
});
for(const [id,players] of [['tressette',4],['burraco',4],['burraco',2],['scala40',2],['scala40',6]]){
  test(id+' '+players+' seats keep private hands and computers complete a game',()=>{
    const room=create(id,'Anna','host',{players,bots:players-1});
    const watch=snapshot(room,spectator).game;
    assert.deepEqual(watch.hand,[]);
    assert.equal(watch.discards?.length??0,0);
    let s=room.game;
    for(let n=0;n<800&&s.result===null;n++){
      const v=view(s,s.turn);
      assert.ok(!v.hands&&!v.stock&&!v.pots);
      play(s,anyAction(s,s.turn));
      s=play(s,botAction(s,s.turn,{level:1}));
    }
    assert.notEqual(s.result,null);
  });
}
