import test from 'node:test';
import assert from 'node:assert/strict';
import {create,join,submit,snapshot} from '../src/room.mjs';
import {fundView} from '../src/fund.mjs';
import {summary} from '../src/offices.mjs';

test('Optional pot stays with the match, awards once and resets on rematch',()=>{
  const room=create('tris','Ada','a',{fund:{cents:10003}});
  join(room,'Leo','b');
  assert.deepEqual(summary('code',room).fund,{currency:'EUR',cents:10003});
  const move=(token,action)=>submit(room,token,{version:room.version,id:'v'+room.version,action});
  for(const [i,at] of [0,3,1,4,2].entries())move(i%2?'b':'a',{at});
  for(const seat of ['a','b','guarda'])assert.deepEqual(snapshot(room,seat).fund.awards,[{side:0,cents:10003}]);
  move('a',{rematch:true});move('b',{rematch:true});
  assert.deepEqual(snapshot(room,'a').fund,{currency:'EUR',cents:10003,awards:[]});
});
test('Reject invalid funds, keep ordinary games and solitaires free',()=>{
  for(const fund of [{cents:0},{cents:-1},{cents:1.9},{cents:100000000},{cents:2,currency:'GBP'}])
    assert.throws(()=>create('tris','Ada','a',{fund}),/Fondo/);
  assert.throws(()=>create('golf','Ada','a',{fund:{cents:50}}),/Fondo/);
  assert.equal(snapshot(create('tris','Ada','a'),'a').fund,undefined);
});
test('Only winners split the fund and keep the last cent',()=>{
  const split=game=>fundView({players:[0,1,2,3],game,fund:{cents:999,currency:'USD'}}).awards;
  for(const game of [{id:'briscola',result:1},{id:'memory',result:'draw',winners:[1,3]},
    {id:'scala40',result:'draw',scores:[12,10,20,10]},{id:'stoppa',result:'draw',scores:[70,120,90,120]}])
    assert.deepEqual(split(game),[{side:1,cents:500},{side:3,cents:499}]);
  assert.equal(split({id:'burraco',result:'draw'}).reduce((n,a)=>n+a.cents,0),999);
});

import {pokerRaiseForm} from '../public/poker-table.mjs';
test('Raise shortcuts retain integer values in both currencies',()=>{
  const game={legal:{minRaiseTo:6,maxRaiseTo:97,call:2},pot:8,bets:[2,4]};
  for(const [currency,symbol] of [['USD','$'],['EUR','€']]){
    const html=pokerRaiseForm(game,10,'mobile-raise-to',{currency});
    assert.ok(html.includes('Rilancia a '+symbol));
    assert.ok(html.includes('All-in · 97\u00a0'+symbol));
    assert.ok(html.includes('data-raise-set="97"'));
    assert.ok(html.includes('Puntata totale in '+currency));
    assert.doesNotMatch(html,/fiches/i);
  }
});
