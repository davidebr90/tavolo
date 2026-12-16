const suit=c=>Math.floor(c/10);
const strength=c=>[8,9,10,1,2,3,4,5,6,7][c%10];
const thirds=c=>c%10===0?3:[1,2,7,8,9].includes(c%10)?1:0;
function deal(state){
  const cards=Array.from({length:40},(_,i)=>i);
  for(let i=39;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return {...state,hands:Array.from({length:4},()=>cards.splice(0,10).sort((a,b)=>a-b)),
    turn:state.first,trick:[],thirds:[0,0],previous:null};
}
export function startTressette(options){
  if((options?.players??4)!==4)throw Error('Servono quattro giocatori.');
  return deal({id:'tressette',result:null,first:0,round:1,scores:[0,0]});
}
function legal(s,i){
  const hand=s.hands[i];
  if(!s.trick.length)return hand;
  const follow=hand.filter(c=>suit(c)===suit(s.trick[0].card));
  return follow.length?follow:hand;
}
function best(trick){
  return trick.reduce((a,b)=>suit(a.card)===suit(b.card)&&strength(b.card)>strength(a.card)?b:a);
}
export function playTressette(state,{card}){
  if(!legal(state,state.turn).includes(card))throw Error('Devi rispondere al seme di uscita.');
  const s=structuredClone(state),side=s.turn;
  s.hands[side].splice(s.hands[side].indexOf(card),1);
  s.trick.push({side,card});
  s.turn=(side+1)%4;
  if(s.trick.length<4)return s;
  s.turn=best(s.trick).side;
  const team=s.turn%2;
  s.thirds[team]+=s.trick.reduce((sum,p)=>sum+thirds(p.card),0);
  s.previous={winner:s.turn,trick:s.trick};
  s.trick=[];
  if(s.hands[0].length)return s;
  s.thirds[team]+=3;
  s.scores=s.scores.map((n,i)=>n+Math.floor(s.thirds[i]/3));
  if(Math.max(...s.scores)>=21&&s.scores[0]!==s.scores[1]){
    s.result=Number(s.scores[1]>s.scores[0]);
    return s;
  }
  // Keep the four public plays visible until the next lead, including across deals.
  return {...deal({...s,round:s.round+1,first:(s.first+1)%4}),previous:s.previous};
}
export function viewTressette(s,i){
  const {hands,...visible}=s;
  return {...visible,hand:hands[i],handCounts:hands.map(h=>h.length),playable:i===s.turn&&s.result===null?legal(s,i):[]};
}
export function tressetteBot(s,i,level){
  const choices=[...legal(s,i)].sort((a,b)=>strength(a)-strength(b));
  if(!level)return {card:choices[Math.floor(Math.random()*choices.length)]};
  if(level===2){
    const leadScore=c=>choices.filter(x=>suit(x)===suit(c)).length*2+
      (strength(c)===10?12:0)-thirds(c)*4;
    if(!s.trick.length)return {card:choices.sort((a,b)=>leadScore(b)-leadScore(a))[0]};
    const high=best(s.trick),partner=high.side%2===i%2;
    const secure=s.trick.length===3||strength(high.card)===10;
    if(partner&&secure)return {card:choices.sort((a,b)=>thirds(b)-thirds(a))[0]};
    const winners=choices.filter(c=>suit(c)===suit(high.card)&&strength(c)>strength(high.card));
    if(winners.length&&(!partner||s.trick.some(p=>thirds(p.card)===3)))
      return {card:s.trick.length===3?winners[0]:winners.at(-1)};
    return {card:choices.sort((a,b)=>thirds(a)-thirds(b))[0]};
  }
  if(!s.trick.length)return {card:choices[0]};
  if(best(s.trick).side%2===i%2)return {card:choices.sort((a,b)=>thirds(b)-thirds(a))[0]};
  return {card:choices.find(card=>best([...s.trick,{card,side:i}]).side===i)??choices.sort((a,b)=>thirds(a)-thirds(b))[0]};
}
