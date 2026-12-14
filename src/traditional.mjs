// Card IDs are shared with Scopa. Only the server sees the stock and closed hands.
export const traditional=['sette-mezzo','stoppa'];
const rank=c=>c%10+1;
const sum=values=>values.reduce((a,b)=>a+b,0);
const indices=n=>Array.from({length:n},(_,i)=>i);
function pack(n=40){
  const cards=indices(n);
  for(let i=n-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}
function finish(s){
  const best=Math.max(...s.scores),winners=indices(s.playerCount).filter(i=>s.scores[i]===best);
  s.phase='end';
  s.result=winners.length===1?winners[0]:'draw';
}
function record(s,side,label,cards=[]){
  s.last={side,label,cards};
  s.history=[s.last,...s.history].slice(0,12);
}

export function sevenValue(hand){
  let total=sum(hand.map(c=>c===9?0:rank(c)>7?.5:rank(c)));
  if(hand.includes(9)){
    const options=hand.length===1?[.5]:[.5,1,2,3,4,5,6,7];
    total+=options.filter(v=>v+total<=7.5).at(-1)??.5;
  }
  return total;
}
function dealSeven(s){
  s.stock=pack();
  s.hands=indices(s.playerCount).map(()=>[s.stock.pop()]);
  s.bets=Array(s.playerCount).fill(0);
  s.turn=(s.dealer+1)%s.playerCount;
  s.phase='bet';
}
function seven(s,key){
  const i=s.turn,hand=s.hands[i],bank=i===s.dealer;
  if(s.phase==='settled'){
    s.dealer=(s.dealer+1)%s.playerCount;
    s.round++;
    dealSeven(s);
    record(s,s.dealer,'Distribuisce');
    return;
  }
  if(s.phase==='bet'){
    s.bets[i]=Number(key);
    record(s,i,'Punta '+key);
    s.phase='play';
    return;
  }
  if(key==='hit'){
    hand.push(s.stock.pop());
    const value=sevenValue(hand);
    record(s,i,value>7.5?'Sballa':value===7.5?'Sette e mezzo':'Carta',[hand.at(-1)]);
    if(value<7.5&&s.stock.length)return;
  }else record(s,i,'Sta');
  if(!bank){
    s.turn=(i+1)%s.playerCount;
    s.phase=s.turn===s.dealer?'play':'bet';
    return;
  }
  const score=sevenValue(hand);
  s.changes=s.hands.map((h,j)=>{
    const points=sevenValue(h);
    return j===i?0:points<=7.5&&(score>7.5||points>score)?s.bets[j]:-s.bets[j];
  });
  s.changes[i]=-sum(s.changes);
  s.scores=s.scores.map((n,j)=>n+s.changes[j]);
  record(s,i,'Banco · '+(score>7.5?'sballato':score));
  if(s.round===s.playerCount)finish(s);
  else s.phase='settled';
}

const prime=[16,12,13,14,15,18,21,10,10,10];
export function point(cards,variant){
  return indices(4).map(suit=>{
    const group=cards.filter(c=>Math.floor(c/10)===suit)
      .sort((a,b)=>prime[b%10]-prime[a%10]).slice(0,3);
    const value=sum(group.map(c=>prime[c%10]));
    return {cards:group,value,order:value+(variant==='classica'?100*group.length:0)};
  }).sort((a,b)=>b.order-a.order)[0];
}
function dealPoint(s){
  s.turn=0;
  s.folded=Array(s.playerCount).fill(false);
  s.bets=Array(s.playerCount).fill(0);
  s.bid=0;
  s.phase=s.stock.length?'small':'big';
  s.batch=s.phase==='big'?10:Math.min(3,s.stock.length/s.playerCount);
  if(s.phase==='small')for(const h of s.hands)h.push(...s.stock.splice(0,s.batch));
}
function pay(s,i,amount){
  s.scores[i]-=amount;
  s.pot+=amount;
}
function settleStop(s,i,kings=false){
  s.hands.forEach((h,j)=>{if(j!==i)pay(s,j,Math.floor(h.length/2)*3);});
  s.scores[i]+=s.pot;
  record(s,i,(kings?'Stoppa di Re':'Chiude')+' · +'+s.pot,s.last?.side===i&&!kings?s.last.cards:[]);
  s.pot=0;
  finish(s);
}
function startSequence(s){
  s.phase='sequence';
  s.turn=0;
  s.need=0;
  if(s.variant!=='pugliese')return;
  const kings=s.hands.findIndex(h=>h.filter(c=>rank(c)===10).length===4);
  if(kings>=0)return settleStop(s,kings,true);
  s.claims=indices(s.playerCount).filter(i=>special(s.hands[i]));
  if(s.claims.length){
    s.phase='claim';
    s.turn=s.claims[0];
  }
}
function special(h){
  if(h.filter(c=>rank(c)===2).length>=3)return 'Stoppa di due';
  if(h.every(c=>rank(c)<8))return 'Stoppa povera';
}
function wager(s,key){
  const i=s.turn,big=s.phase==='big',unit=big?6:3;
  if(key==='pass'){
    s.folded[i]=true;
    if(big&&s.variant==='pugliese')pay(s,i,3);
    record(s,i,'Passa');
  }else{
    const amount=Number(key)*unit;
    pay(s,i,amount-s.bets[i]);
    record(s,i,amount===s.bid?'Vede · '+amount:(s.bid?'Rilancia · ':'Punta · ')+amount);
    s.bid=s.bets[i]=amount;
  }
  const seats=indices(s.playerCount);
  const next=seats.map(j=>(i+1+j)%s.playerCount).find(j=>!s.folded[j]&&(!s.bid||s.bets[j]<s.bid));
  if(next!==undefined){s.turn=next;return;}
  const active=seats.filter(j=>!s.folded[j]);
  const points=s.hands.map(h=>point(h.slice(-s.batch),s.variant));
  const winner=active.sort((a,b)=>points[b].order-points[a].order)[0]??s.dealer;
  const prize=big?s.pot:3+sum(s.bets);
  s.pot-=prize;
  s.scores[winner]+=prize;
  const shown=active.length>1?points[winner].cards:[];
  record(s,winner,(big?'Punto grosso':'Giro '+s.round)+(shown.length?' · '+points[winner].value+' punti':'')+' · +'+prize,shown);
  if(big)startSequence(s);
  else {s.round++;dealPoint(s);}
}
function sequence(s,key,card){
  if(s.phase==='claim'){
    if(key==='claim'){
      record(s,s.turn,special(s.hands[s.turn]));
      finish(s);
    }else{
      s.claims.shift();
      s.turn=s.claims[0]??0;
      if(!s.claims.length)s.phase='sequence';
    }
    return;
  }
  const i=s.turn,h=s.hands[i],r=Number(key);
  const played=h.filter(c=>rank(c)===r);
  if(card!==undefined){
    if(!played.includes(card))throw Error('Carta non valida.');
    played.unshift(...played.splice(played.indexOf(card),1));
  }
  const group=s.variant==='pugliese'&&(played.length===4||r===1&&(i===0||h.some(c=>rank(c)===2)));
  if(!group)played.length=1;
  s.hands[i]=h.filter(c=>!played.includes(c));
  record(s,i,'Cala',played);
  if(!s.hands[i].length)return settleStop(s,i);
  s.need=r===10?0:r+1;
  if(!s.need)return;
  // Skip seats with no legal continuation. A depleted rank closes the run.
  for(let k=0;k<s.playerCount;k++){
    const j=(i+k)%s.playerCount;
    if(s.hands[j].some(c=>rank(c)===s.need)){s.turn=j;return;}
  }
  s.need=0;
}
export function startTraditional(id,{players=4,variant='pugliese'}={}){
  const stop=id==='stoppa';
  if(!(stop?[3,4]:[2,3,4,5,6]).includes(players))throw Error('Numero di posti non valido.');
  const s={id,playerCount:players,dealer:players-1,round:1,result:null,history:[],scores:Array(players).fill(100)};
  if(!stop){dealSeven(s);return s;}
  if(!['pugliese','classica'].includes(variant))throw Error('Variante non valida.');
  s.variant=variant;
  s.stock=pack(players*10);
  s.hands=indices(players).map(()=>[]);
  s.pot=0;
  indices(players).forEach(i=>pay(s,i,24/players));
  dealPoint(s);
  return s;
}
function choices(s){
  const h=s.hands[s.turn];
  switch(s.phase){
    case 'bet':return ['1','2','3'];
    case 'settled':return ['next'];
    case 'play':return s.stock.length?['hit','stand']:['stand'];
    case 'claim':return ['claim','continue'];
    case 'sequence':return [...new Set(h.map(rank))].filter(r=>!s.need||r===s.need).map(String);
    case 'big':case 'small':return ['pass',...['1','2','3'].filter(k=>Number(k)*(s.phase==='big'?6:3)>=s.bid)];
    default:return [];
  }
}
export function playTraditional(state,{choice,card}){
  if(!choices(state).includes(choice))throw Error('Mossa non valida.');
  const s=structuredClone(state);
  if(s.id==='sette-mezzo')seven(s,choice);
  else if(['small','big'].includes(s.phase))wager(s,choice);
  else sequence(s,choice,card);
  return s;
}
export function viewTraditional(s,i){
  const {hands,stock,claims,...v}=s;
  const hand=hands[i],show=['settled','end'].includes(s.phase);
  const mine={choices:s.turn===i?choices(s):[]};
  if(s.id==='sette-mezzo'){
    v.exposed=hands.map(h=>h.slice(show?0:1));
    mine.value=sevenValue(hand);
  }else if(['small','big'].includes(s.phase))mine.point=point(hand.slice(-s.batch),s.variant);
  else if(s.phase==='claim'&&s.turn===i)mine.claim=special(hand);
  return {...v,hand,handCounts:hands.map(h=>h.length),remaining:stock.length,mine};
}
export function traditionalBot(s,i,level=1){
  const {mine:m,hand}=viewTraditional(s,i),keys=m.choices;
  let choice=keys[0];
  if(keys.length>1){
    const value=sevenValue(hand);
    if(level===0)choice=keys[Math.floor(Math.random()*keys.length)];
    else if(s.phase==='play')choice=value<(i===s.dealer?5.5:5)?'hit':'stand';
    else if(s.phase==='bet')choice=value>=6||hand.includes(9)?'3':'1';
    else if(m.point){
      const ratio=m.point.value/(s.batch===1?21:s.phase==='big'?55:40);
      choice=ratio>.88?'3':ratio>.62?keys[1]:level===2&&Math.random()<.14?keys[1]:'pass';
    }else if(s.phase==='sequence'){
      const run=k=>{let r=Number(k);while(r<=10&&hand.some(c=>rank(c)===r))r++;return r-Number(k)+(r>10?3:0);};
      choice=keys.sort((a,b)=>run(b)-run(a))[0];
    }
  }
  return {choice};
}
