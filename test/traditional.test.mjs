import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,gameRank} from '../public/catalog.mjs';
import {create,snapshot,spectator} from '../src/room.mjs';
import {start,view,play} from '../src/games.mjs';
import {botAction} from '../src/bots.mjs';
import {sevenValue,point} from '../src/traditional.mjs';

test('Catalog keeps cards and boards together',()=>{
  const keys=Object.keys(catalog);
  assert.deepEqual(keys.filter(k=>catalog[k].category==='Carte'),keys.slice(0,gameRank('chess')));
  assert.equal(keys[gameRank('chess')+1],'dama');
  assert.ok(gameRank('stoppa')<gameRank('chess')&&gameRank('dama')<gameRank('naval'));
});

test('Stoppa defaults to Andria, ranks by sum and pays the dealer on all passes',()=>{
  let s=start('stoppa');
  assert.equal(s.variant,'pugliese');
  assert.throws(()=>start('stoppa',{variant:'other'}));
  assert.throws(()=>start('stoppa',{players:2}));
  assert.throws(()=>play(s,{choice:'4'}));
  assert.deepEqual(point([6,5,0,9],'pugliese').value,55);
  assert.deepEqual(point([6,17,18],'pugliese').value,21);
  assert.deepEqual(point([6,17,18],'classica').value,20);
  for(const size of [3,6,9,10,10]){
    assert.equal(s.hands[0].length,size);
    for(let i=0;i<4;i++)s=play(s,{choice:'pass'});
  }
  assert.equal(s.pot,0);
  assert.deepEqual(s.scores,[91,91,91,127]);
});

test('Stoppa reopens raised bets and respects the selected card and mandatory continuation',()=>{
  let s=start('stoppa');
  for(const choice of ['1','pass','3','pass'])s=play(s,{choice});
  assert.equal(s.turn,0);
  assert.throws(()=>play(s,{choice:'2'}));
  s=play(s,{choice:'pass'});
  assert.equal(s.last.side,2);
  assert.deepEqual(s.last.cards,[]);
  Object.assign(s,{phase:'sequence',turn:0,need:3,hands:[[2,12,4],[3,15],[7],[8]]});
  assert.throws(()=>play(s,{choice:'5'}));
  assert.throws(()=>play(s,{choice:'3',card:22}));
  s=play(s,{choice:'3',card:12});
  assert.deepEqual(s.last.cards,[12]);
  assert.equal(s.turn,1);
  assert.equal(s.need,4);
});

test('Matta, busts, ties and bank rotation',()=>{
  assert.equal(sevenValue([9]),.5);
  assert.equal(sevenValue([9,6]),7.5);
  assert.equal(sevenValue([5,9]),7);
  assert.equal(sevenValue([9,17]),7.5);
  let s=start('sette-mezzo',{players:3});
  s.hands=[[6],[5,4],[16]];
  for(const choice of ['2','stand','3','stand','stand'])s=play(s,{choice});
  assert.deepEqual(s.scores,[98,97,105]);
  assert.equal(s.phase,'settled');
  assert.equal(play(s,{choice:'next'}).dealer,0);
});

test('Closed cards stay private in waiting rooms and for spectators',()=>{
  for(const id of ['stoppa','sette-mezzo']){
    const waiting=create(id,'Anna','token',{players:4});
    assert.equal(snapshot(waiting,'token').game.mine,null);
    const room=create(id,'Anna','token',{players:4,bots:3});
    const v=snapshot(room,spectator).game;
    assert.deepEqual(v.hand,[]);
    assert.equal(v.mine,null);
    assert.ok(!v.exposed?.flat().length);
    assert.equal('stock' in v||'hands' in v,false);
  }
});

test('Complete all variants and seat counts while conserving tokens',()=>{
  for(const id of ['stoppa','sette-mezzo'])for(const players of catalog[id].seats)
    for(const variant of ['pugliese','classica'])for(let n=0;n<12;n++){
      let s=start(id,{players,variant});
      for(let j=0;j<180&&s.result===null;j++){
        const side=s.turn;
        assert.ok(view(s,side).mine.choices.length);
        s=play(s,botAction(s,side,{level:n%3}));
        assert.equal(s.scores.reduce((a,b)=>a+b)+(s.pot??0),100*players);
      }
      assert.notEqual(s.result,null);
    }
});
