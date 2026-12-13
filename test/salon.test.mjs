import test from 'node:test';
import assert from 'node:assert/strict';
import {start,play,view} from '../src/games.mjs';
import {botAction} from '../src/bots.mjs';
import {create,snapshot,spectator} from '../src/room.mjs';
import {candidates} from '../public/salon.mjs';

test('Volti keeps the secrets private and rejects repeated questions',()=>{
  const room=create('volti','Anna','host',{bots:1});
  assert.equal(snapshot(room,spectator).game.mine,null);
  let s=room.game;
  assert.equal(view(s,0).secrets,undefined);
  assert.equal(view(s,1).reveal,null);
  s=play(play(s,{ask:1}),{ask:0});
  assert.throws(()=>play(s,{ask:1}));
  assert.equal(candidates(s.history,0).length,8);
  assert.equal(play(s,{guess:s.secrets[1]}).result,0);
  assert.equal(play(s,{guess:s.secrets[1]^1}).result,1);
});
test('Intrecci scores matching letters and rejects unknown placements',()=>{
  const s=start('intrecci'),{word,plays}=s.options[0],{path}=plays[0];
  assert.throws(()=>play(s,{word:0,place:-1}));
  const next=play(s,{word:0,place:0});
  assert.equal(path.map(at=>next.cells[at]).join(''),word);
  assert.equal(next.points[0],word.length+2*path.filter(at=>s.cells[at]).length);
  assert.ok(next.options.every(o=>o.word!==word));
});
for(const id of ['volti','intrecci'])test(id+' plays to completion',()=>{
  for(let i=0;i<20;i++){
    let s=start(id);
    for(let n=0;n<12&&s.result===null;n++)s=play(s,botAction(s,s.turn));
    assert.notEqual(s.result,null);
  }
});
