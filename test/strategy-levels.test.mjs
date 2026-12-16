import test from 'node:test';
import assert from 'node:assert/strict';
import {start,play,view} from '../src/games.mjs';
import {botAction} from '../src/bots.mjs';
import {meld} from '../public/melds.mjs';

test('Burraco: long runs, visible pickups and protection of a wild card',()=>{
  const s=start('burraco');
  s.hands[0]=[2,3,4,5,6,7,8,33];
  s.discard=[9];
  assert.equal(botAction(s,0,{level:0}).type,'draw');
  assert.equal(botAction(s,0,{level:2}).type,'collect');
  s.phase='play';
  const move=botAction(s,0,{level:2});
  assert.equal(move.groups[0].length,7);
  assert.equal(play(s,move).melds[0].joker,null);
  s.hands[0]=[2,15,104,22,44,38,58];
  assert.equal(botAction(s,0,{level:1}).type,'meld');
  assert.equal(botAction(s,0,{level:2}).type,'discard');
  assert.notEqual(botAction(s,0,{level:2}).card,104);
});
test('Burraco: scores carry, first player rotates, ties continue and targets are validated',()=>{
  assert.throws(()=>start('burraco',{target:1}));
  for(const target of [1005,1505,2005]){
    const s=start('burraco',{target});
    s.phase='play';s.taken=[true,true];s.hands=[[9],[16]];
    s.melds=[{...meld([2,3,4,5,6,7,8],true),owner:0}];
    const end=()=>play(s,{type:'discard',card:9});
    const next=end();
    assert.deepEqual(next.scores,[345,-5]);
    assert.deepEqual(next.lastScores,next.scores);
    assert.equal(next.turn,1);assert.equal(next.round,2);
    assert.equal(next.result,null);assert.equal(next.pots.length,2);
    s.scores=[target-345,target+5];
    assert.equal(end().result,null);
    s.scores[1]=0;
    assert.equal(end().result,0);
  }
});
for(const id of ['burraco','scala40','tressette','briscola','scopa','uno','poker-italiano','texas-holdem','stoppa','sette-mezzo']){
  test(id+': hidden deals do not influence the choice at equal random seed',()=>{
    const random=Math.random;
    let seed=127;
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    try{
      let s=start(id);
      for(let n=0;n<12&&s.result===null;n++){
        const i=s.turn,other=structuredClone(s);
        const pool=[];
        for(const [j,h] of other.hands.entries())if(j!==i)pool.push(...h);
        const stock=other.stock??other.deck??[];
        pool.push(...stock,...(other.pots??[]).flat());
        for(const [j,h] of other.hands.entries())if(j!==i)other.hands[j]=h.map(()=>pool.pop());
        for(const h of [stock,...(other.pots??[])])for(let j=0;j<h.length;j++)h[j]=pool.pop();
        // Keep public cards (e.g. exposed Sette e mezzo cards) unchanged.
        if(id==='sette-mezzo')other.hands.forEach((h,j)=>h.splice(1,h.length,...s.hands[j].slice(1)));
        assert.deepEqual(view(s,i),view(other,i));
        let action;
        for(const level of [0,1,2]){
          const before=seed;
          action=botAction(s,i,{level});
          seed=before;
          assert.deepEqual(botAction(other,i,{level}),action);
        }
        s=play(s,action,i);
      }
    }finally{Math.random=random;}
  });
}
