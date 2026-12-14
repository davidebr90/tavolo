// The pot belongs to a single match. Derive the prize from its result
// so reads, reconnections and checkpoint restores cannot credit it twice.
export function createFund(input,count){
  if(count<2||!Number.isSafeInteger(input?.cents)||input.cents<1||input.cents>99999999||
     !['EUR','USD'].includes(input.currency??'EUR'))throw Error('Fondo virtuale non valido.');
  return {cents:input.cents,currency:input.currency??'EUR'};
}
export function fundView({fund,game:g,players}){
  if(g.result===null)return {...fund,awards:[]};
  const seats=players.map((_,i)=>i);
  const pairs=seats.length===4&&['scopa','briscola','tressette','burraco'].includes(g.id);
  let winners;
  if(g.result==='draw'){
    if(g.winners?.length)winners=g.winners;
    else if(['sette-mezzo','stoppa','scala40'].includes(g.id)){
      const best=g.id==='scala40'?Math.min(...g.scores):Math.max(...g.scores);
      winners=seats.filter(i=>g.scores[i]===best);
    }else winners=seats;
  }else winners=pairs?seats.filter(i=>i%2===g.result):[g.result];
  const share=Math.floor(fund.cents/winners.length);
  return {...fund,awards:winners.map((side,i)=>({side,cents:share+Number(i<fund.cents%winners.length)}))};
}
