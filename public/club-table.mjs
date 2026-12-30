import {cardLabel} from './poker-table.mjs';
import {rank,suit,meld} from './melds.mjs';
import {handSize} from './table-layout.mjs';

export const clubIds=['scala40','burraco','tressette'];
const faces=['★','A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const suits=['♣','♦','♥','♠'];
const colors=['nero','rosso','rosso','nero'];
const face=c=>rank(c)?faces[rank(c)]+suits[suit(c)]:'Jolly';
const ink=c=>rank(c)?colors[suit(c)]:'rosso';
const pokerCode=c=>'_A23456789TJQK'[rank(c)]+'CDHS'[suit(c)];
const fullFace=c=>'<span class="french-card printed" role="img" data-physical="'+c+'" data-face="'+(rank(c)?c%52:52+c%2)+'" aria-label="'+
  (rank(c)?cardLabel(pokerCode(c)):'Jolly')+'"><span class="index '+ink(c)+'">'+face(c)+'</span></span>';
const button=(key,text,ok)=>'<button class="outline" data-club="'+key+'" '+(ok?'':'disabled')+'>'+text+'</button>';
function stack(label,cards,owner,index,allowed,bonus=false){
  const tag=index==null&&!(owner==='pile'&&allowed)?'div':'button';
  const action=owner==='pile'&&allowed?' type="button" data-stock="collect" aria-label="Raccogli gli scarti"':tag==='button'?' type="button" data-club="add-'+index+'" '+(allowed?'':'disabled'):'';
  return '<'+tag+action+' class="meld-stack team-'+owner+(bonus?' complete':'')+'">'+
    '<span class="stack-label">'+label+(allowed&&owner!=='pile'?' +':'')+'</span>'+
    '<span class="stack-faces">'+(cards.map(fullFace).join('')||'<span class="empty-pile">–</span>')+'</span></'+tag+'>';
}
let deck;
export function loadDeck(){
  if(deck)return;
  deck=document.createElement('link');
  deck.rel='stylesheet';
  deck.href='/french-deck.css';
  deck.onload=()=>document.documentElement.classList.add('printed-ready');
  document.head.append(deck);
}
// Order is private to this tab, seat and deal. Two cards with the same
// rank and suit still have different physical IDs in the double pack.
const orderKey=s=>['club-order',s.createdAt??location.search,s.game.id,s.side,s.games??1,s.game.round??1].join(':');
export function saveOrder(s,ids){
  if(ids)sessionStorage.setItem(orderKey(s),JSON.stringify(ids));
  else sessionStorage.removeItem(orderKey(s));
}
function manualHand(s){
  const hand=s.game.hand;
  if(!hand.length)return null;
  const raw=sessionStorage.getItem(orderKey(s));
  if(!raw)return null;
  const pending=new Set(hand);
  const ordered=JSON.parse(raw).filter(id=>pending.delete(id));
  ordered.push(...pending);
  if(JSON.stringify(ordered)!==raw)saveOrder(s,ordered);
  return ordered;
}
export function clubTable(s,{escape,active,playingCard,selection,groups}){
  const g=s.game,t=g.id==='tressette',b=g.id==='burraco',draw=g.phase==='draw';
  const manual=t||s.spectator?null:manualHand(s);
  const names=s.players.map((name,i)=>'<span '+(g.turn===i&&g.result===null?'aria-current="true"':'')+'>'+
    (t?'<b class="short-name">'+escape(name)+' · '+g.handCounts[i]+'</b><span class="full-name">':'')+
    ((b||t)&&s.maxPlayers===4?'S'+(i%2+1)+' · ':'')+escape(name)+(s.bots[i]&&name!=='Computer'?' (PC)':'')+(i===s.side&&!s.spectator?' · tu':'')+
    ' · '+g.handCounts[i]+(g.handCounts[i]===1?' carta':' carte')+(t?'</span>':'')+'</span>').join('');
  const stat=(label,value)=>'<span class="game-stat"><span>'+label+'</span> <b>'+value+'</b></span>';
  let scores='',center='',actions='',note='',hand='';
  if(t){
    scores=stat('Mazzo',g.round)+g.scores.map((score,i)=>{
      const label=s.spectator?'Squadra '+(i+1):i===s.side%2?'La tua squadra':'Avversari';
      return stat(label,score+' / 21<small>Terzi '+g.thirds[i]+'</small>');
    }).join('');
    const plays=g.trick.length?g.trick:g.previous?.trick??[];
    note=g.trick.length?'Rispondi al seme, se puoi':g.previous?'Presa di '+escape(s.players[g.previous.winner]):'Inizia la prima presa';
    center=plays.map(p=>'<span class="trick-card">'+playingCard('scopa',p.card)+'<small>'+escape(s.players[p.side])+'</small></span>').join('');
    hand=g.hand.map(c=>playingCard('scopa',c,'data-hand="'+c+'"',active&&g.playable.includes(c))).join('');
  }else{
    scores=g.result!==null?stat('Punteggi finali',g.scores.join(' / ')):stat('Mazzo',g.remaining)+stat('Scarti',g.pileCount)+
      (b?stat('Pozzetti',g.taken.map((v,i)=>'S'+(i+1)+' '+(v?'✓':'–')).join('  ')):stat('Apertura',g.opened?'Fatta':40));
    if(b&&g.target){
      const team=j=>stat('S'+(j+1)+' · '+(s.spectator?'Punti':j===s.side%2?(s.maxPlayers===2?'Tu':'Noi'):'Loro'),g.scores[j]+
        (g.lastScores?'<small>Ultima '+(g.lastScores[j]>0?'+':'')+g.lastScores[j]+'</small>':''));
      scores=team(0)+team(1)+stat('Mano '+g.round+' · '+g.target.toLocaleString('it-IT')+' pt',
        g.result!==null?'Fine':'Mazzo '+g.remaining+'<small>Pozzetti '+g.taken.map(v=>v?'✓':'–').join(' / ')+'</small>');
    }
    const chosen=[...selection],staged=groups.flat();
    const points=groups.reduce((sum,cards)=>sum+meld(cards,b).points,0)+(meld(chosen,b)?.points??0);
    note=g.result!==null?'Fine smazzata':!active?'In attesa della giocata':draw?'Pesca o raccogli dagli scarti':
      (!b&&!g.opened?'Apertura '+points+' / 40 · ':'')+(chosen.length?chosen.length+(chosen.length===1?' selezionata':' selezionate'):'Scegli le carte da calare o scartare');
    loadDeck();
    const piles=['<button type="button" class="meld-stack stock-pile" data-stock="draw" aria-label="Pesca dal mazzo" '+(active&&draw?'':'disabled')+'><span class="stack-label">Mazzo</span><span class="stack-faces"><span class="stock-back"><span>♦</span></span></span></button>'];
    const chunks=Math.max(1,Math.ceil(g.pile.length/10));
    for(let i=0;i<chunks;i++){
      const n=Math.ceil(g.pile.length/chunks);
      piles.push(stack(chunks===1?'Scarti':'Sc. '+(i+1),g.pile.slice(i*n,(i+1)*n),'pile',null,active&&draw&&g.collect));
    }
    const areas=new Map();
    const pairs=b&&s.maxPlayers===4;
    const ordered=g.melds.map((m,i)=>({...m,i})).sort((a,b)=>a.owner-b.owner);
    for(const m of ordered){
      const allowed=active&&!draw&&chosen.length&&(b?m.owner===s.side%2:g.opened)&&meld([...m.cards,...chosen],b)?.kind===m.kind;
      const bonus=b&&m.cards.length>=7;
      if(!areas.has(m.owner))areas.set(m.owner,[]);
      areas.get(m.owner).push(stack((m.kind==='run'?'Scala':'Gruppo')+(bonus?' ★':''),m.cards,m.owner,m.i,allowed,bonus));
    }
    if(groups.length)areas.set('draft',groups.map(cards=>stack('Pronta',cards,'draft')));
    const sections=[...areas].map(([owner,plays])=>{
      const mine=!s.spectator&&owner===(pairs?s.side%2:s.side);
      const label=owner==='draft'?'In preparazione':pairs?'S'+(owner+1)+' · '+[owner,owner+2].map(j=>escape(s.players[j])).join(' e '):escape(s.players[owner]);
      const name=label+(mine?' · '+(pairs?'voi':'tu'):'');
      return '<section class="meld-area owner-'+owner+(mine?' own-area':'')+'" data-owner="'+owner+'"><h3 title="'+name+'">'+name+'</h3>'+plays.join('')+'</section>';
    }).join('');
    if(draw&&active&&!b&&!g.opened)note='Pesca dal mazzo. Puoi prendere gli scarti dopo l’apertura.';
    if(!draw&&active&&chosen.length===1)note='Scarta la carta selezionata o aggiungine altre.';
    if(!draw&&active&&chosen.length>=3&&!b&&!g.opened)note=!meld(chosen,b)?'Scegli un tris o una scala dello stesso seme.':'Apertura · '+points+' / 40 punti'+(points<40?' · Usa Gruppo + per continuare':' · Puoi calare');
    center='<div class="meld-rack'+(!sections&&piles.length===2?' opening-rack':' grouped-rack')+'">'+
      '<div class="meld-area bank-area">'+piles.join('')+'</div>'+sections+'</div>';
    const byRank=sessionStorage.getItem('club-sort')==='rank';
    hand=(manual??[...g.hand].sort((a,c)=>byRank?rank(a)-rank(c)||suit(a)-suit(c):suit(a)-suit(c)||rank(a)-rank(c))).map(c=>
      '<button type="button" data-pick="'+c+'" aria-pressed="'+selection.has(c)+'" aria-label="'+(rank(c)?cardLabel(pokerCode(c)):'Jolly')+'" class="club-card'+(staged.includes(c)?' staged':'')+'" '+(active&&!draw&&!staged.includes(c)?'':'data-sort-only')+'>'+
      fullFace(c)+'</button>').join('');
    if(draw)actions=button('draw','Pesca',active)+button('collect',b?'Prendi scarti':'Prendi '+(g.pile.length?face(g.pile.at(-1)):'scarto'),active&&g.collect);
    else if(g.result===null)actions=(!b&&!g.opened?button('stage','Gruppo +',active&&meld(chosen,b)):'')+
      button('meld','Cala',active&&(chosen.length?meld(chosen,b):groups.length)&&(b||g.opened||points>=40)&&(b&&!g.taken[s.side%2]||chosen.length+staged.length<g.hand.length))+button('discard','Scarta',active&&!groups.length&&chosen.length===1&&g.discards.includes(chosen[0]))+
      button('reset','Annulla',chosen.length||groups.length);
  }
  const sort=sessionStorage.getItem('club-sort')==='rank';
  const bottom=localStorage.getItem('tavolo:hand-layout')==='bottom';
  const position=bottom?'Mano a destra':'Mano sotto';
  const toggle='<button type="button" class="layout-switch" data-layout-switch="1" aria-label="'+position+'" title="'+position+'">'+(bottom?'▥ Destra':'▤ Sotto')+'</button>';
  const tools=t||s.spectator?'':'<div class="hand-tools"><strong title="Trascina per riordinare">'+(manual?'Manuale':'La tua mano')+' · '+g.hand.length+'</strong>'+toggle+'<div role="group" aria-label="Ordina carte">'+
    ['Seme','Valore'].map((name,i)=>'<button type="button" data-sort-hand="'+(i?'rank':'suit')+'" aria-pressed="'+(!manual&&!!i===sort)+'">'+name+'</button>').join('')+'</div></div>';
  return '<section class="club '+(tools?'split-club '+(bottom?'bottom-hand ':''):'')+(t?'card-table table-scopa trick-table':'')+'"><div class="club-players" data-scroll-key="roster">'+names+'</div>'+
    '<div class="club-score">'+scores+'</div><div class="club-felt"><div class="card-center">'+center+'</div></div>'+
    tools+'<div class="club-note" role="status">'+note+'</div>'+(s.spectator?'':'<div class="hand'+(t?'':' meld-hand')+handSize(g.hand.length)+'" data-scroll-key="hand">'+hand+'</div><div class="club-actions">'+actions+'</div>')+'</section>';
}
