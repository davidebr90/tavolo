import {decide} from './rummy-strategy.mjs';
import {wild,value,meld} from '../public/melds.mjs';

export const rummyIds=['burraco','scala40'];
function check(ok,message='Giocata non valida.'){
  if(!ok)throw Error(message);
}
export function startRummy(id,options){
  const n=options?.players??2,b=id==='burraco';
  check((b?[2,4]:[2,3,4,5,6]).includes(n));
  const target=b?(options?.target??0):0;
  check([0,1005,1505,2005].includes(target),'Traguardo non valido.');
  const stock=Array.from({length:108},(_,i)=>i);
  for(let i=107;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [stock[i],stock[j]]=[stock[j],stock[i]];
  }
  return {id,...(b?{target,round:1}:{}),turn:0,result:null,phase:'draw',stock,discard:[stock.pop()],melds:[],
    hands:Array.from({length:n},()=>stock.splice(0,b?11:13)),
    pots:b?[stock.splice(0,11),stock.splice(0,11)]:[],taken:[false,false],
    scores:Array(b?2:n).fill(0),picked:null};
}
const owner=(s,i)=>s.id==='burraco'?i%2:i;
const opened=(s,i)=>s.melds.some(m=>m.owner===owner(s,i));
const made=(s,i)=>s.melds.some(m=>m.owner===i%2&&m.cards.length>=7);
const points=(cards,b)=>cards.reduce((sum,c)=>sum+value(c,b),0);
function finish(s,closer){
  const b=s.id==='burraco';
  const totals=s.scores;
  s.scores=s.scores.map((_,team)=>{
    if(!b)return points(s.hands[team],false);
    let total=(closer!==null&&closer%2===team?100:0)-(s.taken[team]?0:100);
    for(const m of s.melds.filter(m=>m.owner===team)){
      total+=points(m.cards,true);
      if(m.cards.length>=7)total+=m.joker===null?200:100;
    }
    s.hands.forEach((hand,i)=>{if(i%2===team)total-=points(hand,true);});
    return total;
  });
  if(b&&s.target){
    const lastScores=s.scores;
    s.scores=totals.map((n,j)=>n+lastScores[j]);
    s.lastScores=lastScores;
    if(Math.max(...s.scores)<s.target||s.scores[0]===s.scores[1]){
      const {round,target,scores}=s,players=s.hands.length;
      Object.assign(s,startRummy(s.id,{players,target}),{round:round+1,turn:round%players,scores,lastScores});
      return;
    }
  }
  const best=(b?Math.max:Math.min)(...s.scores);
  s.result=s.scores.filter(n=>n===best).length>1?'draw':s.scores.indexOf(best);
  s.phase='end';
}
function takePot(s,i){
  s.hands[i]=s.pots.pop();
  s.taken[i%2]=true;
}
function canDiscard(s,i,c){
  if(s.picked===c)return false;
  if(s.id!=='burraco'||s.hands[i].length>1||!s.taken[i%2])return true;
  return made(s,i)&&!wild(c,true);
}
function canCollect(s,i){
  if(!s.discard.length)return false;
  if(s.id==='scala40')return opened(s,i);
  return s.discard.length>1||s.hands[i].length>1||!s.taken[i%2]||made(s,i);
}
export function playRummy(state,a){
  const s=structuredClone(state),i=s.turn,b=s.id==='burraco',team=owner(s,i),hand=s.hands[i];
  if(s.phase==='draw'){
    if(a.type==='draw')hand.push(s.stock.pop());
    else {
      check(a.type==='collect'&&canCollect(s,i),'Non puoi raccogliere gli scarti ora.');
      const pile=b?s.discard.splice(0):[s.discard.pop()];
      if(pile.length===1)s.picked=pile[0];
      hand.push(...pile);
    }
    s.phase='play';
    return s;
  }
  if(a.type==='discard'){
    check(hand.includes(a.card)&&canDiscard(s,i,a.card),'Scarto non consentito. Verifica la chiusura o scegli unâ€™altra carta.');
    hand.splice(hand.indexOf(a.card),1);
    s.discard.push(a.card);
    s.picked=null;
    if(!hand.length){
      if(b&&!s.taken[team])takePot(s,i);
      else {finish(s,i);return s;}
    }
    if(s.stock.length<=(b?2:0)){finish(s,null);return s;}
    s.turn=(i+1)%s.hands.length;
    s.phase='draw';
    return s;
  }
  const groups=a.type==='meld'?a.groups:[a.cards];
  check(Array.isArray(groups)&&groups.length&&groups.length<=hand.length);
  let sum=0;
  const needsOpening=!b&&!opened(s,i);
  for(const cards of groups){
    check(Array.isArray(cards)&&cards.length&&cards.length<=hand.length);
    for(const c of cards){
      check(hand.includes(c));
      hand.splice(hand.indexOf(c),1);
    }
    if(a.type==='meld'){
      const m=meld(cards,b);
      check(m,'Seleziona un tris o una scala valida.');
      sum+=m.points;
      s.melds.push({...m,owner:team});
    }else{
      check(a.type==='attach'&&Number.isInteger(a.index)&&!needsOpening);
      const old=s.melds[a.index];
      check(old&&(!b||old.owner===team));
      const m=meld([...old.cards,...cards],b);
      check(m&&m.kind===old.kind,'Le carte non si legano a questo gioco.');
      s.melds[a.index]={...m,owner:old.owner};
    }
  }
  check(!needsOpening||sum>=40,'Per aprire servono almeno 40 punti.');
  if(!hand.length){
    check(b&&!s.taken[team],'Conserva una carta per lo scarto finale.');
    takePot(s,i);
  }else check(hand.some(c=>canDiscard(s,i,c)),'Lascia in mano uno scarto valido.');
  return s;
}
export function viewRummy(s,i){
  const {hands,stock,pots,discard,picked,...visible}=s;
  return {...visible,hand:hands[i],handCounts:hands.map(h=>h.length),remaining:stock.length,
    pile:s.id==='burraco'?discard:discard.slice(-1),pileCount:discard.length,opened:opened(s,i),
    collect:canCollect(s,i),discards:i===s.turn?hands[i].filter(c=>canDiscard(s,i,c)):[]};
}
// Keep the game state outside the strategy, including when evaluating a potential move.
export function rummyBot(s,i,level=1){
  return decide(viewRummy(s,i),i,level);
}
