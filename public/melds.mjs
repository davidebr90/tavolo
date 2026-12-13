// Physical cards 0..107. The two packs have distinct IDs even for identical faces.
export const rank=c=>c>=104?0:c%13+1;
export const suit=c=>Math.floor(c%52/13);
export const wild=(c,burraco)=>!rank(c)||(burraco&&rank(c)===2);
export function value(c,burraco){
  const n=rank(c);
  if(!burraco)return !n?25:n===1?11:Math.min(10,n);
  return !n?30:n===2?20:n===1?15:n<8?5:10;
}
export function meld(cards,burraco){
  if(cards.length<3||cards.length>14||new Set(cards).size!==cards.length)return null;
  const variants=[];
  for(const joker of [null,...cards.filter(c=>wild(c,burraco))]){
    const natural=cards.filter(c=>c!==joker),n=rank(natural[0]);
    if(natural.some(c=>!rank(c)))continue;
    if(natural.every(c=>rank(c)===n)&&
       (burraco?n!==2:cards.length<=4&&new Set(natural.map(suit)).size===natural.length)){
      variants.push({kind:'set',joker,cards,points:value(natural[0],false)*cards.length});
    }
    if(!natural.every(c=>suit(c)===suit(natural[0])))continue;
    for(let start=1;start+cards.length<=15;start++){
      const left=[...natural],ordered=[];
      let points=0,used=false;
      for(let r=start;r<start+cards.length;r++){
        const i=left.findIndex(c=>rank(c)===(r===14?1:r));
        if(i!==-1)ordered.push(left.splice(i,1)[0]);
        else if(joker!==null&&!used){ordered.push(joker);used=true;}
        else break;
        points+=r===14?11:Math.min(r,10);
      }
      if(ordered.length===cards.length)variants.push({kind:'run',joker,cards:ordered,points});
    }
  }
  return variants.sort((a,b)=>Number(a.joker!==null)-Number(b.joker!==null)||b.points-a.points)[0]??null;
}
