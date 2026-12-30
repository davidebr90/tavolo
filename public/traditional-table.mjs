import {tableValue} from './fund.mjs';
import {handSize} from './table-layout.mjs';
const logLabel=(s,label)=>s.fund?label.replace(/^(Punta |.* · \+?)(\d+)$/, (all,prefix,n)=>
  /^(Punta|Vede|Rilancia|Chiude|Stoppa di Re|Giro |Punto grosso)/.test(prefix)?prefix+tableValue(s.fund,n):all):label;
const values=['','Asso','2','3','4','5','6','7','Fante','Cavallo','Re'];
const names={hit:'Carta',stand:'Sto',next:'Nuova mano',pass:'Passo',continue:'Gioca',claim:'Annulla stoppata'};
const total=h=>h.reduce((a,b)=>a+b,0);
export const traditionalGame=id=>id==='sette-mezzo'||id==='stoppa';

export function traditionalTable(s,{escape,active,playingCard,cardHints,cardFace}){
  const money=n=>tableValue(s.fund,n);
  const g=s.game,seven=g.id==='sette-mezzo',m=g.mine;
  const name=i=>escape(s.players[i]);
  const sequence=g.phase==='sequence',show=['settled','end'].includes(g.phase);
  const title=seven?'Mano '+g.round+' / '+s.maxPlayers:
    (g.phase==='small'?(g.round===4?'Carta singola':'Punto piccolo '+g.round+' / 3'):
      g.phase==='big'?'Punto grosso':g.phase==='end'?'Risultato':'Stoppata');
  const subtitle=seven?'Banco · '+name(g.dealer):g.variant==='pugliese'?'Pugliese · Andria':'Classica';
  const balance=seven?'Puntate '+money(total(g.bets)):g.pot?'Piatto '+money(g.pot):'Riepilogo';
  const roster=s.players.map((n,i)=>{
    const role=i===g.dealer?(seven?'Banco':'Mazziere'):i===s.side&&!s.spectator?'Tu':'';
    const detail=seven&&show?(g.changes[i]>0?'+':'')+money(g.changes[i]):
      sequence||g.phase==='end'?g.handCounts[i]+(g.handCounts[i]===1?' carta':' carte'):g.folded?.[i]?'Passo':g.bets[i]?'Punta '+money(g.bets[i]):role;
    return '<button class="trad-seat" data-trad-log="'+i+'" '+(g.turn===i&&g.result===null?'aria-current="true"':'')+'><strong>'+name(i)+'</strong><span>'+(s.fund?'':'◉ ')+money(g.scores[i])+'</span><small>'+detail+'</small></button>';
  }).join('');
  const chosen=seven?(show?g.dealer:g.last?.side??g.dealer):null;
  const cards=seven?g.exposed[chosen]:g.last?.cards.length?g.last.cards:[];
  const label=g.last?name(g.last.side)+' · '+escape(logLabel(s,g.last.label)):'Carte distribuite';
  const picture=c=>playingCard('scopa',c);
  const center=(seven&&!show?'<i class="pile-back scopa"></i>':'')+cards.map(picture).join('');
  const prompt=!m?'Spettatore':seven?
    (g.phase==='bet'&&active?'Scegli la puntata':g.phase==='settled'?'Mano conclusa':active&&g.dealer===s.side?'Sei il banco':'Le tue carte')+' · '+String(m.value).replace('.',',')+(m.value>7.5?' · Sballato':''):
    sequence?(g.need?'Serve '+values[g.need]:active?'Apri una sequenza':'Apertura libera'):m.claim??(m.point?'Il tuo punto · '+m.point.value:g.phase==='claim'?'Verifica speciale':'Risultato');
  const hand=g.hand.map((c,i)=>{
    const legal=active&&sequence&&m.choices.includes(String(c%10+1));
    const extra=m?.point?.cards.includes(c)?'best':g.phase==='small'&&i<g.hand.length-g.batch?'aside-card':'';
    const face=playingCard('scopa',c,sequence?'data-hand="'+c+'"':'',legal,false,'',extra);
    return '<div class="trad-slot">'+face+(cardHints?'<small>'+escape(cardFace('scopa',c).label)+'</small>':'')+'</div>';
  }).join('');
  function action(key){
    const amount=Number(key)*(g.phase==='big'?6:3);
    const label=names[key]??(seven?'Punta '+money(key):(amount===g.bid?'Vedo':['','Uno','Di più','Tutto'][key])+' · '+money(amount));
    return '<button class="'+(key==='pass'||key==='stand'||key==='continue'?'outline':'primary')+'" data-trad="'+key+'">'+label+'</button>';
  }
  const controls=active&&!sequence?m.choices.map(action).join(''):active?'Tocca o trascina una carta':g.result===null?'Attendi il turno':'';
  return '<section class="club trad" data-count="'+s.maxPlayers+'">'+
    '<div class="trad-players">'+roster+'</div>'+
    '<div class="club-felt trad-felt"><div class="trad-strip"><strong>'+title+'</strong><span>'+subtitle+'</span></div>'+
    '<div class="trad-center"><div class="trad-stock">'+(g.remaining?'<i class="pile-back scopa"></i>'+g.remaining:'')+'</div>'+
    '<div class="trad-faces'+(cards.length+(seven&&!show)>4?' crowded':'')+'">'+(center||'<span class="trad-pot"><b>◉</b>'+balance+'</span>')+'</div></div>'+
    '<div class="trad-last" role="status">'+label+'</div></div>'+
    '<div class="trad-controls"><div class="trad-hint"><strong>'+prompt+'</strong><button class="outline" data-trad-log>'+balance+' ›</button></div>'+
    '<div class="trad-hand hand'+handSize(g.hand.length)+'" data-scroll-key="hand">'+(hand||(!s.spectator&&show?'Hai chiuso la stoppata':''))+'</div>'+
    '<div class="trad-actions">'+controls+'</div></div></section>';
}

export function traditionalLog(s,escape,playingCard){
  const g=s.game,open=['end','settled'].includes(g.phase);
  return '<h2>Al tavolo</h2><div class="trad-log">'+s.players.map((n,i)=>
    '<p><b>'+escape(n)+'</b> · '+tableValue(s.fund,g.scores[i])+(s.fund?'':' gettoni')+(i===g.dealer?(g.exposed?' · Banco':' · Mazziere'):'')+'</p>'+
    (g.exposed?'<div>'+(!open?'<i class="pile-back scopa"></i>':'')+g.exposed[i].map(c=>playingCard('scopa',c)).join('')+'</div>':'')).join('')+
    '<h3>Ultime azioni</h3>'+g.history.map(e=>'<p>'+escape(s.players[e.side])+' · '+escape(logLabel(s,e.label))+'</p>').join('')+'</div>';
}
