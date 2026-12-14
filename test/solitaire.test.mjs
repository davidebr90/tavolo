import test from 'node:test';
import assert from 'node:assert/strict';
import {start,play,view} from '../src/games.mjs';
import {create,submit} from '../src/room.mjs';

for(const id of ['klondike','golf'])for(const deck of ['poker','italiano']){
  test(id+' · '+deck+' deals a private pack, draws, undoes, and restarts',()=>{
    const s=start(id,{deck}),v=view(s,0),count=deck==='poker'?52:40;
    const all=[...s.stock,...s.waste,...s.columns.flat()];
    assert.equal(all.length,count);
    assert.equal(new Set(all).size,count);
    assert.equal(v.columns.flat().filter(c=>c===null).length,id==='klondike'?21:0);
    assert.ok(!('stock' in v)&&!('undo' in v));
    assert.throws(()=>play(s,{card:s.stock[0],to:11},0));
    assert.throws(()=>create(id,'Io','token',{bots:1}));
    const next=play(s,{type:'draw'},0);
    assert.equal(next.waste.at(-1),s.stock.at(-1));
    assert.deepEqual(play(next,{type:'undo'},0),s);
    let drained=s;
    for(let i=0;i<s.stock.length;i++)drained=play(drained,{type:'draw'},0);
    if(id==='golf')assert.throws(()=>play(drained,{type:'draw'},0));
    else assert.deepEqual(play(drained,{type:'draw'},0).stock,s.stock);
    assert.equal(play(next,{type:'restart'},0).deck,deck);
  });
}
test('Klondike moves a full run, flips a card and respects Italian colours',()=>{
  const s={...start('klondike',{deck:'italiano'}),columns:[[13,8,27],[29],[19],[],[],[],[]],hidden:[1,0,0,0,0,0,0]};
  assert.throws(()=>play(s,{card:8,to:2},0));
  const n=play(s,{card:8,to:1},0);
  assert.equal(n.hidden[0],0);
  assert.deepEqual(n.columns[1],[29,8,27]);
  assert.deepEqual(play(n,{type:'undo'},0),s);
});
test('Golf and Klondike wins permit a fresh deal after the last card',()=>{
  for(const id of ['golf','klondike']){
    const room=create(id,'Io','a');
    Object.assign(room.game,{columns:[[12],[],[],[],[],[],[]],hidden:Array(7).fill(0),stock:[],
      waste:id==='golf'?[11]:[],bases:[Array.from({length:12},(_,i)=>i),[],[],[]]});
    submit(room,'a',{id:'finish',version:0,action:{card:12,to:id==='golf'?11:7}});
    assert.equal(room.game.result,0);
    submit(room,'a',{id:'restart',version:1,action:{type:'restart',deck:'italiano'}});
    assert.equal(room.game.result,null);
    assert.equal(room.game.size,10);
  }
});
