export const solos=['klondike','golf'];
const range=n=>Array.from({length:n},(_,i)=>i);
const invalid=()=>{throw Error('Mossa non consentita.');};

export function startSolo(id,{players=1,deck='poker'}={}){
  if(players!==1||!['poker','italiano'].includes(deck))invalid();
  const size=deck==='poker'?13:10,stock=range(size*4);
  for(let i=stock.length-1;i;i--){
    const j=Math.floor(Math.random()*(i+1));
    [stock[j],stock[i]]=[stock[i],stock[j]];
  }
  const golf=id==='golf';
  const columns=range(7).map(i=>stock.splice(0,golf?(size===13?5:4):i+1));
  return {id,deck,size,playerCount:1,turn:0,result:null,stock,columns,
    hidden:range(7).map(i=>golf?0:i),waste:golf?[stock.pop()]:[],bases:[[],[],[],[]],moves:0,undo:[]};
}
// Targets 0..6 are columns, 7..10 foundations and 11 the Golf discard.
export function soloMoves(s){
  const {size,columns,bases,hidden,waste}=s,legal=[];
  const red=suit=>size===10?suit<2:suit===1||suit===2;
  const rank=c=>c%size,suit=c=>Math.floor(c/size);
  function source(pile,index,start){
    for(let j=start;j<pile.length;j++){
      const card=pile[j],last=j===pile.length-1;
      const add=to=>legal.push({card,to});
      if(s.id==='golf'){
        if(last&&Math.abs(rank(card)-rank(waste.at(-1)))===1)add(11);
        continue;
      }
      if(last&&(index<7||index===11)&&bases[suit(card)].length===rank(card))add(7+suit(card));
      columns.forEach((p,k)=>{
        if(k===index)return;
        const top=p.at(-1);
        if(!p.length?rank(card)===size-1:rank(top)===rank(card)+1&&red(suit(top))!==red(suit(card)))add(k);
      });
    }
  }
  columns.forEach((p,k)=>source(p,k,hidden[k]));
  if(s.id==='klondike'){
    if(waste.length)source(waste,11,waste.length-1);
    bases.forEach((p,k)=>{if(p.length)source(p,k+7,p.length-1);});
  }
  return legal;
}
export function playSolo(state,a){
  if(a.type==='restart')return startSolo(state.id,{deck:a.deck??state.deck});
  if(a.type==='undo'){
    if(!state.undo.length)invalid();
    return {...state.undo.at(-1),undo:state.undo.slice(0,-1)};
  }
  const {undo,...before}=state,s=structuredClone(before);
  const golf=s.id==='golf';
  if(a.type==='draw'){
    if(!s.stock.length&&!golf)s.stock=s.waste.splice(0).reverse();
    else if(s.stock.length)s.waste.push(s.stock.pop());
    else invalid();
    if(!s.stock.length&&!s.waste.length)invalid();
  }else{
    if(!soloMoves(s).some(m=>m.card===a.card&&m.to===a.to))invalid();
    const piles=[...s.columns,...s.bases,s.waste];
    const i=piles.findIndex(p=>p.includes(a.card));
    piles[a.to].push(...piles[i].splice(piles[i].indexOf(a.card)));
    if(i<7&&s.hidden[i]&&s.hidden[i]===piles[i].length)s.hidden[i]--;
  }
  s.moves++;
  s.undo=[...undo.slice(-49),before];
  if(s.columns.every(p=>!p.length)&&(golf||!s.stock.length&&!s.waste.length))s.result=0;
  return s;
}
export function viewSolo(s){
  const {stock,undo,bases,waste,columns,...visible}=s;
  return {...visible,remaining:stock.length,canUndo:undo.length>0,legal:s.result===null?soloMoves(s):[],
    bases:bases.map(p=>p.at(-1)??null),waste:waste.at(-1)??null,
    columns:columns.map((p,k)=>p.map((c,j)=>j<s.hidden[k]?null:c))};
}
