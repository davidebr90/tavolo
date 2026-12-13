import {traits,has,candidates} from '../public/salon.mjs';
const words='ALBA ARCO ARIA ARTE AGO APE ANNO ASTRO AUTO AMORE BARCA BICI BOSCO BOCCA BUE CASA CANE CIELO CORO CERA CORDA CUORE CIBO CORSA COLLE CENA DADO DENTE DONO DITO ERBA ESTATE FIORE FESTA FOGLIA FARO FILO FATA FRENO FUOCO GATTO GELO GIRO GOLA GARA GUFO ISOLA LAGO LANA LUNA LUCE LIBRO LINEA LIDO LEONE LIRA MANO MELA MARE MONTE MIELE MURO MOTO MENTE NAVE NIDO NODO NOME NERO NOTTE NEVE NUBE ORO ONDA ORSO OLIO OCA ORTO PANE PERA PORTA PESCE PONTE PIETRA PARCO PENNA PIANO PISTA PRATO QUOTA RANA RAMO RETE ROSA RISO RIVA RUOTA SALE SERA SOLE STELLA STRADA SASSO SEDIA SEME SETA SOGNO SUONO TAZZA TORRE TRENO TELA TETTO TERRA UOVO UVA VELA VENTO VISO VITA VETRO VOCE VOLO ZONA'.split(' ');
export const salonIds=['volti','intrecci'];
export function startSalon(id){
  const base={id,result:null,turn:0};
  if(id==='volti')return {...base,secrets:[0,1].map(()=>Math.floor(Math.random()*16)),history:[]};
  const starters=words.filter(w=>w.length===4);
  const first=starters[Math.floor(Math.random()*starters.length)];
  const cells=Array(64).fill('');
  cells.splice(26,4,...first);
  return deal({...base,cells,used:[first],points:[0,0],recent:[],round:0});
}
function deal(s){
  s.options=[];
  const pool=words.filter(w=>!s.used.includes(w));
  while(pool.length&&s.options.length<6&&s.round<10){
    const [word]=pool.splice(Math.floor(Math.random()*pool.length),1),plays=[];
    for(const step of [1,8])for(let at=0;at<64;at++){
      const end=at+step*(word.length-1);
      if(end>=64||step===1&&at%8>end%8)continue;
      const path=Array.from(word,(_,i)=>at+i*step);
      if(path.some((n,i)=>s.cells[n]&&s.cells[n]!==word[i]))continue;
      const hits=path.filter(n=>s.cells[n]).length;
      if(hits&&hits<word.length)plays.push({path,score:word.length+2*hits});
    }
    if(plays.length)s.options.push({word,plays});
  }
  if(!s.options.length)s.result=s.points[0]===s.points[1]?'draw':Number(s.points[1]>s.points[0]);
  return s;
}
export function viewSalon(s,side){
  if(s.id!=='volti')return s;
  const {secrets,...data}=s;
  return {...data,mine:secrets[side],reveal:s.result===null?null:secrets};
}
export function playSalon(state,{ask,guess,word,place}){
  const s=structuredClone(state),side=s.turn;
  s.turn=1-side;
  if(s.id==='volti'){
    const secret=s.secrets[s.turn];
    if(Number.isInteger(guess)&&candidates(s.history,side).includes(guess))s.result=guess===secret?side:s.turn;
    else if(Number.isInteger(ask)&&ask>=0&&ask<traits.length&&!s.history.some(h=>h.side===side&&h.q===ask)){
      s.history.push({side,q:ask,yes:has(secret,ask)});
    }else throw Error('Scegli una domanda nuova o un volto rimasto.');
    return s;
  }
  const option=Number.isInteger(word)&&s.options[word],play=Number.isInteger(place)&&option?.plays?.[place];
  if(!play)throw Error('Incrocio non disponibile.');
  s.points[side]+=play.score;
  play.path.forEach((at,i)=>s.cells[at]=option.word[i]);
  s.recent=play.path;
  s.used.push(option.word);
  s.round++;
  return deal(s);
}
export function salonBot(s,side,level=1){
  if(s.id==='volti'){
    const left=candidates(s.history,side);
    if(left.length===1)return {guess:left[0]};
    const split=q=>Math.abs(left.filter(i=>has(i,q)).length-left.length/2);
    return {ask:traits.map((_,q)=>q).sort((a,b)=>split(a)-split(b))[0]};
  }
  const moves=s.options.flatMap((o,word)=>o.plays.map(({score},place)=>({word,place,score})));
  return level?moves.sort((a,b)=>b.score-a.score)[0]:moves[0];
}
