import {cardView} from './card-view.mjs';
import {officeControls,officeHome,officeLabel,currentOffice,registerOffice} from './offices.mjs';
import {salonTable,salonArt,faces,traits} from './salon.mjs';
import {installTableMenu} from './table-menu.mjs';
import {commands,roomList,checkpointTime} from './game-menu.mjs';
import {tableBalances,tableValue,fundForm,fundInput,fundButton,fundDetails} from './fund.mjs';
import {soloId,solitaire,bindSolo,setupSolo,soloRects,animateSolo} from './solitaire.mjs';
import {traditionalGame,traditionalTable,traditionalLog} from './traditional-table.mjs';
import {clubIds,clubTable,saveOrder} from './club-table.mjs';
const selection=new Set(),groups=[];
function resetGroups(){selection.clear();groups.length=0;}
import { guides } from './guides.mjs';
import { chessPiece } from './chess-styles.mjs';
import { chessStyleButton, chessPicker, paintChessStyle } from './chess-picker.mjs';
import { memoryTable, patchMemoryTable, memoryKeydown } from './memory-table.mjs';
import { memoryFigures, warmMemoryFigures } from './memory-figures.mjs';
import { catalog,gameRank,gameTitle } from './catalog.mjs';
import { savedSeats, roomStatus, roomTransport, watchRoom, chatEntries, unreadChat, lastChessMove, isTeamRoom, tiedLeaders, comparingMemory } from './rooms.mjs';
import { renderBriscola } from './briscola.mjs';
import { seatPositions, handSize } from './table-layout.mjs';
import { pokerTable, pokerRaiseForm, isPoker, pokerBack, cardFace as frenchCard, chipColors } from './poker-table.mjs';
import { icon } from './icons.mjs';
import { parseChat, chatColors, renderChatMessage } from './chat-format.mjs';
import { cardKey, deckImages, loadDeck, scopaDecks } from './card-art.mjs';
import { moveEffects, seatHasTurn, kingSquare, cardTransition, scopaProgress } from './effects.mjs';
import * as fx from './motion.mjs';
import * as sound from './sound.mjs';
import { version, updatedAt } from './version.mjs';
import { shipTiles, shipSectors as fleetSectors, rotateShip } from './fleet.mjs';
import './naval-fields.mjs';
import { seatStat, turnNotes, chessMaterial } from './stats.mjs';
import * as rich from './rich-editor.mjs';
import * as personal from './profile.mjs';

const app=document.querySelector('#app'), modal=document.querySelector('#modal'), joinButton=document.querySelector('#join-room');
const codePattern=/^[a-f0-9]{24}$/;
const codeParam=new URLSearchParams(location.search).get('stanza');
let code=codePattern.test(codeParam)?codeParam:null, token=code?localStorage.getItem('tavolo:'+code):null;
// A room opened with `&guarda` and no seat of one's own is watched, not played.
const watchParam=new URLSearchParams(location.search).has('guarda');
let watching=false;
let state, tab='play', prefix=[], connected=false, pending=null, busy=false, draft=[], editingShip=null, anchor=null, vertical=false;
let toastTimer, stopLive, restoring=false, restoreError='', expired=false, transport='ws';
const seenRooms=new Map(), monitors=new Map(), unavailable=new Set();
const closingRooms=new Set();
let chatOpen=false, chatDraft='', selectedCard=null, hoverAt=null, drag=null;
let pokerDraftKey='', raiseTo=null;
const discards=new Set();
const compactRoom=matchMedia('(max-width: 900px)');
const mobileRoom=matchMedia('(max-width:1200px), (max-height:820px)');
const roomMenuToggle=document.querySelector('#room-menu-toggle');
const compactRoomTitle=document.querySelector('#compact-room-title');
const quickChat=document.createElement('button');
quickChat.className='outline quick-chat';
quickChat.innerHTML=icon('chat');
quickChat.onclick=()=>app.querySelector('#chat-toggle')?.click();
roomMenuToggle.before(quickChat);
const visibleWindow=window.visualViewport;
let watchingOverlay=false, viewportFrame=0;
let mobileMovesOpen=false;
let movesOpen=!compactRoom.matches;
const chatCursor=room=>Number(localStorage.getItem('tavolo:chat-read:'+room))||0;
const unreadCount=(room,s)=>unreadChat(s,chatCursor(room)).length;
function markChatRead() {
  if(chatOpen&&state&&!document.hidden) localStorage.setItem('tavolo:chat-read:'+code,Math.max(chatCursor(code),state.chatVersion??state.chat?.length??0));
}
function chatLabel(s) {
  const count=unreadCount(code,s);
  return icon('chat')+'Chat'+(count?'<span class="unread-pill" aria-label="'+count+' messaggi non letti">'+count+'</span>':'');
}
function syncRoomMenuBadge(){
  const count=state&&!chatOpen?unreadCount(code,state):0;
  quickChat.classList.toggle('unread',count>0);
  quickChat.setAttribute('aria-label',chatOpen?'Chiudi chat':'Apri chat'+(count?', '+count+' non letti':''));
  quickChat.setAttribute('aria-expanded',String(chatOpen));
  roomMenuToggle.classList.toggle('unread',count>0);
  roomMenuToggle.setAttribute('aria-label','Menu partita'+(count?', '+count+' messaggi non letti':''));
}
// Pinch zoom and many phone keyboards resize only the visual viewport.
// Follow its visible edges while a drawer is open, leaving native pan and zoom intact.
function paintOverlayViewport(){
  viewportFrame=0;
  const {width,height,offsetTop,offsetLeft}=visibleWindow, style=document.body.style;
  style.setProperty('--room-visible-width',width+'px');
  style.setProperty('--room-visible-top',offsetTop+'px');
  style.setProperty('--room-visible-right',(offsetLeft+width)+'px');
  style.setProperty('--room-visible-bottom',(offsetTop+height)+'px');
}
function scheduleOverlayViewport(){
  if(!viewportFrame)viewportFrame=requestAnimationFrame(paintOverlayViewport);
}
function watchOverlayViewport(open){
  if(!visibleWindow||watchingOverlay===open)return;
  watchingOverlay=open;
  if(open){
    visibleWindow.addEventListener('resize',scheduleOverlayViewport);
    visibleWindow.addEventListener('scroll',scheduleOverlayViewport);
    paintOverlayViewport();
  }else{
    visibleWindow.removeEventListener('resize',scheduleOverlayViewport);
    visibleWindow.removeEventListener('scroll',scheduleOverlayViewport);
    cancelAnimationFrame(viewportFrame);viewportFrame=0;
    for(const edge of ['width','top','right','bottom'])document.body.style.removeProperty('--room-visible-'+edge);
  }
}
function syncOverlayViewport(){
  watchOverlayViewport(mobileRoom.matches&&Boolean(state)&&(roomMenuToggle.getAttribute('aria-expanded')==='true'||Boolean(app.querySelector('.side-dock'))));
}
addEventListener('pagehide',()=>watchOverlayViewport(false));
addEventListener('pageshow',syncOverlayViewport);
function setRoomMenu(open,focusToggle=false){
  document.body.classList.toggle('room-menu-open',open);
  roomMenuToggle.setAttribute('aria-expanded',String(open));
  syncOverlayViewport();
  if(focusToggle)roomMenuToggle.focus({preventScroll:true});
}
function closeMobilePanel(){
  const close=app.querySelector('.side-dock .panel-close');
  if(close)close.click();
}
roomMenuToggle.addEventListener('click',()=>{
  const open=roomMenuToggle.getAttribute('aria-expanded')!=='true';
  if(open)closeMobilePanel();
  setRoomMenu(open);
});
document.querySelector('#room-menu-scrim').addEventListener('click',()=>{
  if(document.body.classList.contains('room-menu-open'))setRoomMenu(false,true);
  else closeMobilePanel();
});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!mobileRoom.matches||modal.open||event.defaultPrevented)return;
  if(document.body.classList.contains('room-menu-open'))setRoomMenu(false,true);
  else if(app.querySelector('.side-dock'))closeMobilePanel();
  else return;
  event.preventDefault();
});
document.addEventListener('focusin',event=>{
  if(document.body.classList.contains('room-menu-open')&&!event.target.closest('#room-commands,header.top'))setRoomMenu(false);
});
mobileRoom.addEventListener('change',()=>{
  setRoomMenu(false);
  if(state)render();
});
let boardDrag=null, ignoreClick=false;
// After a touch drag Chromium can take the next tap as the end of the gesture and never send its
// click: the button looks dead until it is pressed again. The first tap after a drag is therefore
// watched, and completed here if its click has not come.
let afterDrag=false, watchedTap=null, completed=null;
function forgetTap() {
  clearTimeout(watchedTap?.timer);
  watchedTap=null;
}
document.addEventListener('pointerdown',event=>{
  forgetTap();
  completed=null;
  if(afterDrag&&event.pointerType==='touch'&&event.isPrimary)
    watchedTap={id:event.pointerId,x:event.clientX,y:event.clientY,at:event.timeStamp,target:event.target.closest('button,a[href]')};
},true);
document.addEventListener('pointerup',event=>{
  const tap=watchedTap;
  if(!tap||tap.id!==event.pointerId)return;
  if(!tap.target||event.timeStamp-tap.at>=340||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>=9){forgetTap();return;}
  tap.timer=setTimeout(()=>{
    watchedTap=null;
    afterDrag=false;
    if(!tap.target.isConnected||tap.target.disabled)return;
    completed={x:tap.x,y:tap.y,until:performance.now()+500};
    tap.target.dispatchEvent(new PointerEvent('click',{bubbles:true,cancelable:true,detail:1,pointerType:'touch',clientX:tap.x,clientY:tap.y}));
  },80);
},true);
document.addEventListener('click',event=>{
  forgetTap();
  afterDrag=false;
  // The browser's own click, should it come late, must not count a second time.
  if(!event.isTrusted||!completed)return;
  const {x,y,until}=completed;
  completed=null;
  if(performance.now()<until&&Math.hypot(event.clientX-x,event.clientY-y)<9){event.preventDefault();event.stopImmediatePropagation();}
},true);
let cardGesture=null;
let cardHints=localStorage.getItem('tavolo-card-hints')==='1';
let scopaDeck=localStorage.getItem('tavolo:scopa-deck');
if(!Object.hasOwn(scopaDecks,scopaDeck))scopaDeck='napoletane';
const deckCache=new Map();
const sizes=()=>game()?.lengths??[5,4,3,3,2];
const seaSize=()=>game()?.size??10;
const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const coord=(i,width)=>String.fromCharCode(65+i%width)+(Math.floor(i/width)+1);
const square=i=>String.fromCharCode(97+i%8)+(8-(i>>3));
const pieceLabel={k:'re',q:'donna',r:'torre',b:'alfiere',n:'cavallo',p:'pedone'};
function chessPieceLabel(piece) {
  const kind=piece.toLowerCase(), feminine=kind==='r'||kind==='q';
  const side=piece===kind?(feminine?'nera':'nero'):(feminine?'bianca':'bianco');
  return pieceLabel[kind]+' '+side;
}
const game=()=>state?.game;
const href=()=>location.origin+'/?stanza='+code;
const watchHref=()=>href()+'&guarda=1';
function savePending(value) {
  pending=value;
  try {
    const key='tavolo:pending:'+code;
    if(value)sessionStorage.setItem(key,JSON.stringify(value));
    else sessionStorage.removeItem(key);
  } catch {}
}
if(code&&token) {
  try {
    const cached=JSON.parse(sessionStorage.getItem('tavolo:pending:'+code));
    if(cached?.id&&Number.isInteger(cached.version)&&cached.action)pending=cached;
  } catch {}
}
// Release badge next to the logo: the version is known at once, the core update time comes from the server.
function paintRelease(updated) {
  const el=document.querySelector('#release'), date=updatedAt(updated);
  const day=date&&new Intl.DateTimeFormat('it-IT',{day:'2-digit',month:'2-digit',year:'2-digit'}).format(date);
  const hour=date&&new Intl.DateTimeFormat('it-IT',{hour:'2-digit',minute:'2-digit'}).format(date);
  const long=date&&new Intl.DateTimeFormat('it-IT',{dateStyle:'long',timeStyle:'short'}).format(date);
  el.innerHTML='<span class="sr-only">Versione </span><span class="release-version">v'+escape(version)+'</span>'+
    (date?'<span class="sr-only">, core aggiornato il </span><time datetime="'+date.toISOString()+'"><span>'+escape(day)+'</span> <span>'+escape(hour)+'</span></time>':'');
  el.title='Tavolo '+version+(date?' · core aggiornato il '+long:'');
  el.classList.toggle('recent',Boolean(date)&&Date.now()-date.getTime()<864e5);
  el.classList.toggle('dated',Boolean(date));
  el.hidden=false;
}
paintRelease();
const settings=fetch('/api/config',{signal:AbortSignal.timeout(2000)}).then(r=>r.ok?r.json():null).then(config=>{transport=roomTransport(config);paintRelease(config?.updated);}).catch(()=>{});

function toast(message) {
  const el=document.querySelector('#toast');
  el.hidden=true;
  void el.offsetWidth;
  el.textContent=message;
  el.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{el.hidden=true;},4200);
}
document.querySelector('#toast').addEventListener('click',e=>{e.currentTarget.hidden=true;clearTimeout(toastTimer);});
async function api(path='',body,room=code,seat=token,pollCache) {
  const headers={Authorization:'Bearer '+seat};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(pollCache?.tag)headers['If-None-Match']=pollCache.tag;
  const response=await fetch('/api/rooms/'+room+path+(watching&&room===code&&body===undefined&&!path?'?guarda=1':''),{
    method:body===undefined?'GET':'POST',
    headers,
    body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(9000)
  });
  if(response.status===401&&!response.headers.has('Content-Type'))location.reload();
  if(response.status===304&&pollCache?.state)return pollCache.state;
  const data=await response.json().catch(()=>null);
  if(!response.ok) throw Object.assign(new Error(data?.error||'Richiesta non riuscita.'),{status:response.status});
  if(!data)throw Error('Risposta del server incompleta.');
  if(pollCache){pollCache.tag=response.headers.get('ETag');pollCache.state=data;}
  return data;
}
function roomReader(room,seat) {
  const cache={};
  return ()=>api('',undefined,room,seat,cache);
}
function closeMessage(current,command) {
  if(typeof current.closed!=='boolean') throw Error('Il server usa una versione precedente. Riavvia node dev.mjs per abilitare la chiusura.');
  return {id:random(16),version:current.version,action:{close:command}};
}
// The newest state and when it arrived: boards animate the last move while it is fresh, and a
// re-render in that window continues the animation instead of cutting or restarting it.
let fresh={version:-1,at:0,prev:null};
const FRESH=4800;
const isFresh=()=>Boolean(state)&&state.version===fresh.version&&performance.now()-fresh.at<FRESH;
const elapsedStyle=()=>isFresh()?'--fx-elapsed:-'+Math.round(performance.now()-fresh.at)+'ms':'';
let held=null, underTop=null;
function accept(next,{joining=false,reconnect=false}={}) {
  if(state?.game.id==='chess'&&next.game.id==='chess'){
    const current=state.chessStyle, change=next.chessStyle;
    if((change?.revision??0)>(current?.revision??0)){
      state={...state,chessStyle:change};
      paintChessStyle(change.id);
      if(change.author){
        const notice=change.author+' ha cambiato colore e stile degli scacchi!';
        toast(notice);
        const author=modal.querySelector('.chess-style-author');
        if(author)author.textContent='Ultimo cambio di '+change.author+'.';
        const pickerStatus=modal.querySelector('.chess-picker-status');
        if(modal.open&&pickerStatus)pickerStatus.textContent=notice;
      }
    } else if((current?.revision??0)>(change?.revision??0))next={...next,chessStyle:current};
  }
  if(state && next.version<state.version) return;
  // The live channel often delivers our own move before the HTTP answer. Keep it until the
  // answer clears the pending move, so the board is drawn once and its animation is not cut.
  if(busy&&state&&next.version>state.version) {
    if(!held||next.version>=held.version)held=next;
    return;
  }
  if((next.requestRevision??0)>=(state?.requestRevision??0)){
    officeUI.notify(code,next);
    if(state&&next.version===state.version)state={...state,requests:next.requests,requestRevision:next.requestRevision};
  }
  if(state && next.version===state.version) {
    if((next.chatVersion??0)>(state.chatVersion??0)) {
      if(unreadChat(next,state.chatVersion??0).length) {
        sound.play('message');
        if(!chatOpen||document.hidden)toast('Nuovo messaggio in chat.');
      }
      state={...state,chat:next.chat,chatVersion:next.chatVersion};
      paintChat();
    }
    return;
  }
  if((state?.chatVersion??0)>(next.chatVersion??0)) next={...next,chat:state.chat,chatVersion:state.chatVersion};
  const incoming=next.game.id==='naval'&&state?.game.id==='naval'&&next.game.incoming.length>state.game.incoming.length?next.game.incoming.at(-1):null;
  const previousRoom=state;
  cancelCardGesture();
  clearBoardDrag();
  const consecutive=previousRoom&&next.version===previousRoom.version+1;
  const soloFrom=soloId(next.game.id)&&consecutive&&!reconnect&&next.game.moves>0?soloRects():null;
  const transition=reconnect?null:cardTransition(state,next,joining);
  const cardOrigins=transition?cardSnapshot():null;
  const pokerOrigins=!reconnect&&isPoker(next.game.id)&&(joining||state?.version===next.version-1)?pokerSnapshot():null;
  const boardOrigins=boardSnapshot(next.game.id);
  const oldHand=consecutive&&!reconnect&&fx.lively()&&['scala40','burraco'].includes(next.game.id)?cardsUI.positions():null;
  notifyClosure(state,next);
  if(reconnect||!consecutive)underTop=null;
  else if(next.game.id==='uno'&&previousRoom.game.id==='uno'&&previousRoom.game.top!==next.game.top)underTop=previousRoom.game.top;
  if(previousRoom&&next.game.result!==null&&(next.rematch??[]).some(i=>i!==next.side&&!(previousRoom.rematch??[]).includes(i))&&!(next.rematch??[]).includes(next.side))
    toast(next.players[(next.rematch??[]).find(i=>i!==next.side)]+' vuole la rivincita.');
  if(previousRoom&&previousRoom.game.result!==null&&next.game.result===null)underTop=null;
  state=next;
  if(!previousRoom&&new URLSearchParams(location.search).get('carica')==='1'){
    history.replaceState({},'',href());
    queueMicrotask(()=>confirmCheckpoint('restore'));
  }
  resetGroups();
  prefix=[];
  selectedCard=null;
  seenRooms.set(code,next);
  fresh={version:!reconnect&&consecutive?next.version:-1,at:performance.now(),prev:previousRoom?.game??null};
  render();
  const soloBoard=app.querySelector('.solo');
  if(soloBoard&&(joining||consecutive)&&!reconnect)animateSolo(soloBoard,soloFrom,next.game.result===0&&previousRoom?.game.result!==0);
  if(oldHand)cardsUI.settle(oldHand);
  if(incoming&&!reconnect&&consecutive)showStrike(incoming);
  cardTiming.landed=cardTiming.cleared=0;
  if(traditionalGame(next.game.id)&&!reconnect&&tab==='play'&&fx.lively()&&(consecutive||joining)){
    const table=app.querySelector('.trad'),g=next.game;
    if(table){
      const {seatPoint,seatColor,box,find}=tableProbe(table),scope=cardFlightScope();
      const last=g.last,back='<i class="pile-back scopa"></i>';
      const from=box(find('.trad-stock i'));
      const old=previousRoom?.game.hand??[];
      const deal=joining||!old.length||previousRoom.game.phase==='settled'||previousRoom.game.result!==null;
      let order=0;
      for(const el of table.querySelectorAll('.trad-hand [data-card]')){
        const c=Number(el.dataset.card);
        if(!deckCache.has(scopaDeck)||!deal&&old.includes(c))continue;
        const to=restRect(el);
        if(from&&to?.width)fx.flight({scope,from,to,face:playingCard('scopa',c),back,flip:true,duration:410,delay:order++*55,arrival:()=>[el]});
      }
      if(last&&consecutive&&last.cards.length&&!draggedMove){
        const el=find('.trad-faces [data-card]:last-child');
        if(el){
          const to=restRect(el),arrival=()=>[el],face=playingCard('scopa',Number(el.dataset.card));
          if(g.id==='stoppa')fx.throwCard({scope,origin:seatPoint(last.side),color:seatColor(last.side),to,face,back,arrival});
          else if(from)fx.flight({scope,from,to,face,back,flip:true,duration:420,arrival});
        }
      }
      if(last&&consecutive)fx.flash(table.querySelectorAll('.trad-seat')[last.side],'fx-sweep',650);
    }
  }
  if(cardOrigins)animateCards(next,transition,cardOrigins);
  if(pokerOrigins)animatePoker(previousRoom,next,pokerOrigins);
  if(!reconnect&&consecutive) {
    const effects=moveEffects(previousRoom,next);
    playSounds(effects,previousRoom,next,transition);
    if(!soloBoard)playEffects(effects,previousRoom,next,boardOrigins);
  }
  draggedMove=false;
  scheduleBot();
}
// ---- Computer players ----
// The server plays the computer's seats, but only when someone at the table asks: that keeps
// its moves in step with the animations. Each person waits a little longer than the one before,
// so one request is normally enough; a late one changes nothing.
let botTimer=0, botQuick=false, botFailures=0;
function botDelay(g) {
  const think=380+Math.random()*420;
  if(isPoker(g.id)) {
    if(g.phase==='complete')return 4600;
    const dealt=g.last?.type==='next'||!g.last, street=fresh.prev?.board&&fresh.prev.board.length!==g.board.length;
    return (dealt?2700:street?2300:1250)+think;
  }
  if(gameType(g.id)==='cards')return Math.max(950,cardTiming.cleared+300)+(g.id==='briscola'&&!g.trick.length&&g.previousTrick?1200:0)+think;
  if(g.id==='naval')return 1700+think;
  if(g.id==='backgammon')return 650+think*.6;
  return 700+think;
}
function scheduleBot() {
  clearTimeout(botTimer);
  if(!state||watching||state.closed||!(state.botTurn>=0))return;
  const version=state.version, people=state.bots.flatMap((bot,seat)=>bot?[]:[seat]);
  botTimer=setTimeout(async()=>{
    if(!state||state.version!==version)return;
    if(!connected||busy||pending){botTimer=setTimeout(scheduleBot,800);return;}
    try {
      const next=await api('/bot',{version,...(botQuick?{quick:true}:{})});
      botFailures=0;
      accept(next);
    } catch(error) {
      // A host that cuts the computer's thinking short gets quicker answers from then on.
      if(error.status>=500)botQuick=true;
      botFailures++;
      botTimer=setTimeout(scheduleBot,Math.min(8000,1200*botFailures));
    }
  },botDelay(state.game)+Math.max(0,people.indexOf(state.side))*450);
}
function setConnected(value) {
  if(connected===value)return;
  connected=value;
  render();
}
async function live() {
  await settings;
  if(!code||!token||state?.closed)return;
  stopLive?.();
  stopLive=watchRoom({code,token:watching?'guarda':token},transport,(next,transportState)=>{
    const reconnect=!connected||transportState?.reconnect===true;
    if(!connected) {
      connected=true;
      if(state?.version===next.version)render();
    }
    accept(next,{reconnect});
    if(reconnect)scheduleBot();
    if(state?.closed)stopLive?.();
  },roomReader(code,token),{interval:1200,onError:error=>{
    if(error.status===404) {
      stopLive?.();
      state=null;
      expired=true;
    } else if(!connected)return;
    connected=false;
    render();
  }});
}
// Opens the room without taking a seat. The token is a throwaway: the server only checks its shape.
function startWatching() {
  if(!code||localStorage.getItem('tavolo:'+code))return;
  watching=true;
  token=random(32);
  history.replaceState({},'',watchHref());
  restoreRoom();
}
async function restoreRoom() {
  if(!code||!token||restoring)return;
  restoring=true;
  restoreError='';
  render();
  try {
    const next=await api();
    expired=false;
    connected=true;
    if(state?.version===next.version) {accept(next);render();}
    else accept(next,{reconnect:true});
    live();
  } catch(error) {
    expired=error.status===404;
    restoreError='Connessione alla partita non riuscita.';
    connected=false;
    if(expired)state=null;
    else if(state)live();
  } finally {
    restoring=false;
    if(!state||restoreError)render();
  }
}
function showModal(content) {
  modal.innerHTML='<form method="dialog" class="dialog-close"><button aria-label="Chiudi">×</button></form>'+content;
  modal.showModal();
}
function openChessPicker(){
  if(!connected||state?.game.id!=='chess'||state.spectator||state.closed||!state.chessStyle)return;
  showModal(chessPicker(state));
  modal.setAttribute('aria-labelledby','chess-picker-title');
  modal.addEventListener('close',()=>{
    modal.removeAttribute('aria-labelledby');
    if(document.activeElement===document.body)app.querySelector('[data-action="chess-style"]')?.focus({preventScroll:true});
  },{once:true});
  if(state.chessStyle.author)modal.querySelector('.chess-style-author').textContent='Ultimo cambio di '+state.chessStyle.author+'.';
  modal.querySelector('[aria-pressed=true]')?.focus();
}
async function chooseChessStyle(button){
  const picker=button.closest('.chess-picker'), id=button.dataset.chooseStyle, roomCode=code;
  if(!picker||picker.getAttribute('aria-busy')==='true'||!state?.chessStyle||state.spectator||state.closed)return;
  if(id===state.chessStyle.id){modal.close();return;}
  picker.setAttribute('aria-busy','true');
  const message=picker.querySelector('.chess-picker-status');
  message.textContent='Applico lo stile…';
  try {
    const next=await api('/chess-style',{id,revision:state.chessStyle.revision});
    if(code!==roomCode)return;
    accept(next);
    if(picker.isConnected&&modal.open)modal.close();
  } catch(error) {
    if(code!==roomCode)return;
    if(error.status===409){
      try {const latest=await api();if(code===roomCode)accept(latest);} catch {}
    }
    message.textContent=error.message;
  } finally {picker.removeAttribute('aria-busy');}
}
const modeTitle=mode=>mode==='code'?'Modalità codice attiva: torna al testo formattato':'Mostra i codici di formattazione';
function editorTools() {
  const mode=rich.editorMode();
  return '<div class="editor-tools" role="group" aria-label="Formattazione">'+
    [['b','Grassetto (Ctrl+B)','B'],['i','Corsivo (Ctrl+I)','I'],['u','Sottolineato (Ctrl+U)','U'],['s','Barrato','S']].map(([tag,label,text])=>'<button type="button" class="outline format-'+tag+'" data-format="'+tag+'" aria-label="'+label+'" aria-pressed="false" title="'+label+'">'+text+'</button>').join('')+
    '<details class="color-picker"><summary aria-label="Colore del testo" title="Colore del testo"><span class="color-sample">A</span></summary><div class="color-grid">'+
    Object.entries(chatColors).map(([color,label])=>'<button type="button" class="swatch chat-color-'+color+'" data-color="'+color+'" aria-label="'+label+'" title="'+label+'">A</button>').join('')+
    '<button type="button" class="swatch swatch-clear" data-color="" aria-label="Nessun colore" title="Nessun colore">⌀</button></div></details>'+
    '<details class="emoji-picker"><summary aria-label="Emoji" title="Emoji">☺</summary><div class="emoji-grid">'+['😀','😂','😉','😎','🤔','😮','😅','😬','👍','👏','🙌','❤️','🔥','🎉','🤝','🎯','🏆','♟️'].map(emoji=>'<button type="button" data-emoji="'+emoji+'">'+emoji+'</button>').join('')+'</div></details>'+
    '<button type="button" class="outline editor-mode" data-editor-mode aria-pressed="'+(mode==='code')+'" aria-label="Modalità codice" title="'+modeTitle(mode)+'"><span aria-hidden="true">&lt;/&gt;</span></button></div>';
}
// Visual field plus the markup textarea; only the one for the current mode is visible.
function editorField({id,label,value,limit,maxlength,placeholder='',multiline=false,disabled=false}) {
  const mode=rich.editorMode();
  return '<div class="rich-input" id="'+id+'-rich" contenteditable="'+(disabled?'false':'true')+'" role="textbox" aria-label="'+escape(label)+'" aria-multiline="'+multiline+'" data-for="'+id+'" data-placeholder="'+escape(placeholder)+'"'+(mode==='code'?' hidden':'')+'>'+rich.richHtml(value)+'</div>'+
    '<textarea id="'+id+'" rows="1" maxlength="'+maxlength+'" data-editor-limit="'+limit+'" aria-label="'+escape(label)+'" placeholder="'+escape(placeholder)+'"'+(mode==='rich'?' hidden':'')+'>'+escape(value)+'</textarea>';
}
function editorPreview(value,limit) {
  const parsed=parseChat(value);
  return '<div class="editor-preview" '+(parsed.text===value||rich.editorMode()==='rich'?'hidden':'')+'>'+parsed.html+'</div><small class="editor-limit" '+(parsed.text.trim().length<=limit?'hidden':'')+'>Massimo '+limit+' caratteri.</small>';
}
function dialogForm(title,label,submitText,handler,value='',formatted=false) {
  const field=formatted?editorField({id:'room-field',label,value,limit:24,maxlength:240}):
    '<input id="room-field" required maxlength="100" autocomplete="off" aria-describedby="room-error" value="'+escape(value)+'">';
  showModal('<h2>'+title+'</h2><form class="form"><label for="room-field" id="room-label">'+label+'</label>'+(formatted?editorTools():'')+'<div class="form-row">'+field+'<button class="primary">'+submitText+'</button></div>'+(formatted?editorPreview(value,24):'')+'<p id="room-error" role="alert" class="error"></p></form>');
  const form=modal.querySelector('.form'), input=form.querySelector('#room-field'), visual=form.querySelector('.rich-input');
  form.querySelector('#room-label').onclick=e=>{if(visual&&!visual.hidden){e.preventDefault();rich.caretToEnd(visual);}};
  // On a phone the keyboard would hide the very choices this window is about. When the name is
  // already filled in, it waits to be asked for.
  if(value&&matchMedia('(pointer:coarse)').matches)modal.focus();
  else if(visual&&!visual.hidden) {
    visual.focus();
    if(value)getSelection().selectAllChildren(visual);
  } else if(value)input.select();else input.focus();
  form.onsubmit=async e=>{
    e.preventDefault();
    const button=form.querySelector('.form-row .primary');
    button.disabled=true;
    try {await handler(input.value.trim());modal.close();}
    catch(error){form.querySelector('.error').textContent=error.message;}
    finally {button.disabled=false;}
  };
}
function enterDialog() {
  dialogForm('Entra in una partita','Link o codice partita','Continua',value=>{
    let target=value;
    try{target=new URL(value).searchParams.get('stanza')??'';}catch{}
    if(!codePattern.test(target)) throw Error('Inserisci un link o un codice partita valido.');
    location.assign('/?stanza='+target);
  });
}
async function startSolitaire(id,button){
  if(button.disabled)return;
  button.disabled=true;
  const room=random(12),seat=random(32);
  try{
    const next=await api('',{game:id,name:'Io',options:{players:1}},room,seat);
    code=room;token=seat;watching=false;chatOpen=false;
    localStorage.setItem('tavolo:'+code,token);
    profileAdd(code,token);
    history.replaceState({},'',href());
    setConnected(true);
    accept(next,{joining:true});
    live();
  }catch(e){button.disabled=false;toast(e.message);}
}
function nameDialog(gameId,{rival}={}) {
  let room=code??random(12), seat=token??random(32);
  dialogForm(gameId?'Crea partita · '+catalog[gameId].name:'Entra nella partita','Il tuo nickname',gameId?'Crea partita':'Entra',async name=>{
    const options=gameId==='naval'?{size:Number(modal.querySelector('#sea-size').value),ships:Number(modal.querySelector('#ship-count').value)}:modal.querySelector('#room-players')?{players:Number(modal.querySelector('#room-players').value)}:undefined;
    if(gameId==='stoppa')options.variant=modal.querySelector('#stoppa-variant').value;
    if(gameId==='burraco')options.target=Number(modal.querySelector('#room-target').value);
    if(gameId==='scopa'&&options?.players===4)options.target=Number(modal.querySelector('#room-target').value);
    const roomName=modal.querySelector('#room-name')?.value;
    const bots=Number(modal.querySelector('#room-bots')?.value??0);
    const fund=fundInput(modal);
    const setup=bots||fund?{...options,...(bots?{bots,level:Number(modal.querySelector('#room-level').value)}:{}),...(fund?{fund}:{})}:options;
    const office=gameId?await registerOffice(parseChat(name).text.trim()):undefined;
    const next=await api(gameId?'':'/join',gameId?{game:gameId,name,office,options:setup,roomName,format:'basic'}:{name,format:'basic'},room,seat);
    if(!gameId&&next.office)registerOffice(parseChat(name).text.trim(),next.office).catch(()=>{});
    code=room;token=seat;watching=false;
    localStorage.setItem('tavolo:'+code,token);
    localStorage.setItem('tavolo:nickname',name);
    profileAdd(code,token);
    history.replaceState({},'',href());
    setConnected(true);
    accept(next,{joining:true});
    live();
  },localStorage.getItem('tavolo:nickname')||localStorage.getItem('office-name')||'',true);
  if(gameId)modal.querySelector('.form').insertAdjacentHTML('afterbegin','<label class="room-name-label" for="room-name">'+officeLabel(currentOffice)+' · Nome partita <input id="room-name" maxlength="48" placeholder="Facoltativo"></label>');
  if(gameId) {
    const counts=catalog[gameId].seats??[2];
    const description=n=>gameId==='scopa'?(n===4?'Scopone scientifico · Due coppie, posti alternati. Dieci carte ciascuno, tavolo vuoto.':'Scopa classica · Tre carte ciascuno e quattro sul tavolo.'):gameId==='briscola'&&n===4?'Due coppie a posti alternati. Si gioca una smazzata da 120 punti.':n+' posti. La partita inizia quando tutti sono entrati.';
    const field=counts.length===1?'<strong>'+counts[0]+' giocatori</strong>':'<label>Posti al tavolo <select id="room-players">'+counts.map(n=>'<option value="'+n+'">'+n+(gameId==='scopa'?(n===4?' · Scopone scientifico':' · Scopa classica'):' giocatori')+'</option>').join('')+'</select></label>';
    modal.querySelector('.room-name-label').insertAdjacentHTML('afterend','<div class="room-capacity">'+field+'<small aria-live="polite">'+description(counts[0])+'</small></div>');
    if(gameId==='burraco')modal.querySelector('.room-capacity').insertAdjacentHTML('beforeend',
      '<label>Durata della partita<select id="room-target"><option value="0">Una smazzata</option><option value="1005">A 1.005 punti</option><option value="1505">A 1.505 punti</option><option value="2005">A 2.005 punti</option></select></label>');
    if(gameId==='scopa')modal.querySelector('.room-capacity').insertAdjacentHTML('beforeend',
      '<label hidden id="target-field">Punti per vincere <select id="room-target"><option value="21">21 punti</option><option value="11">11 punti</option></select></label>');
    if(gameId==='stoppa'){
      modal.querySelector('.room-capacity').insertAdjacentHTML('beforeend',
        '<label>Variante <select id="stoppa-variant" aria-describedby="variant-note"><option value="pugliese">Pugliese · Andria</option><option value="classica">Classica</option></select></label><small id="variant-note" aria-live="polite"></small>');
      const variant=modal.querySelector('#stoppa-variant');
      variant.onchange=()=>{modal.querySelector('#variant-note').textContent=variant.value==='pugliese'?
        'Somma più alta, passo finale a pagamento e chiusure speciali.':'Prima il numero di carte del seme, poi la somma. Passo gratuito e nessuna chiusura speciale.';};
      variant.onchange();
    }
    const select=modal.querySelector('#room-players');
    // Against the computer a table of four is livelier than a duel, where the game allows it.
    if(rival==='computer'&&select&&counts.includes(4)&&!['scopa','briscola'].includes(gameId))select.value='4';
    modal.querySelector('.room-capacity').insertAdjacentHTML('afterend','<div class="room-rivals"><label>Giocatori al computer <select id="room-bots"></select></label>'+
      '<label id="room-level-field">Livello del computer <select id="room-level"><option value="0">Facile</option><option value="1" selected>Normale</option><option value="2">Difficile</option></select></label><small aria-live="polite"></small></div>');
    fundForm(modal.querySelector('.room-rivals'));
    const botSelect=modal.querySelector('#room-bots'), levelField=modal.querySelector('#room-level-field'), note=modal.querySelector('.room-rivals small'), submit=modal.querySelector('.form-row .primary');
    const places=()=>Number(select?.value??counts[0]);
    let full=rival==='computer';
    const syncBots=()=>{
      const n=places(), bots=Number(botSelect.value);
      full=bots===n-1;
      levelField.hidden=!bots;
      note.textContent=!bots?'La partita sarà visibile nell’ufficio. In attesa puoi assegnare posti al computer.':full?'Si gioca subito: il computer occupa '+(n===2?'l’altro posto.':'gli altri '+bots+' posti.'):
        'Il computer occupa '+bots+(bots===1?' posto':' posti')+'. '+(n-1-bots===1?'Un posto resta':'Gli altri '+(n-1-bots)+' restano')+' per gli altri membri.';
      submit.textContent=full?'Gioca':'Crea partita';
    };
    const paintBots=()=>{
      if(gameId==='scopa')modal.querySelector('#target-field').hidden=places()!==4;
      const n=places(), chosen=full?n-1:Math.min(Number(botSelect.value||0),n-1);
      botSelect.innerHTML=Array.from({length:n},(_,k)=>'<option value="'+k+'"'+(k===chosen?' selected':'')+'>'+(k===0?'Nessuno · solo persone':n===2?'Sì · sfida il computer':k===n-1?k+' · tutti gli altri posti':k)+'</option>').join('');
      syncBots();
    };
    botSelect.onchange=syncBots;
    paintBots();
    if(select) {
      modal.querySelector('.room-capacity small').textContent=description(places());
      select.onchange=()=>{modal.querySelector('.room-capacity small').textContent=description(places());paintBots();};
    }
  }
  if(gameId==='naval') modal.querySelector('.room-capacity').insertAdjacentHTML('beforeend','<div class="sea-options"><label for="sea-size">Griglia<select id="sea-size"><option value="8">8 × 8</option><option value="10" selected>10 × 10</option><option value="12">12 × 12</option></select></label><label for="ship-count">Navi<select id="ship-count"><option>3</option><option>4</option><option selected>5</option><option>6</option></select></label></div>');
}
function renameDialog() {
  dialogForm('Cambia nickname','Il tuo nickname','Salva',async name=>{
    const visible=parseChat(name).text.trim();
    if(!visible||visible.length>24)throw Error('Inserisci un nickname da 1 a 24 caratteri.');
    const seats=savedSeats();
    const results=await Promise.allSettled(seats.map(async entry=>{
      try {
        const next=await api('/nickname',{name,format:'basic'},entry.code,entry.token);
        if(entry.code===code)accept(next);
        else if(!seenRooms.has(entry.code)||seenRooms.get(entry.code).version<=next.version)seenRooms.set(entry.code,next);
      } catch(error) {if(error.status!==404)throw error;}
    }));
    localStorage.setItem('tavolo:nickname',name);
    profileUpdate({nickname:name});
    paintRooms();
    if(results.some(result=>result.status==='rejected'))throw Error('Alcune partite non sono state aggiornate. Riprova quando la connessione è disponibile.');
    toast('Nickname aggiornato.');
  },state?.playerMarkup?.[state.side]??state?.players?.[state.side]??localStorage.getItem('tavolo:nickname')??'',true);
}
const pipLayout={1:[5],2:[1,9],3:[1,5,9],4:[1,3,7,9],5:[1,3,5,7,9],6:[1,3,4,6,7,9]};
const pips=value=>(pipLayout[value]??[]).map(n=>'<b style="grid-area:'+(Math.ceil(n/3))+'/'+((n-1)%3+1)+'"></b>').join('');
function art(id) {
  const scene=(name,body)=>'<div class="scene '+name.split(' ').map(part=>part+'-scene').join(' ')+'">'+body+'</div>';
  switch(id) {
    case 'volti':case 'intrecci':return scene('salon',salonArt(id));
    case 'memory': return scene('memory','<img src="/memory/pulcinella.webp" alt="" decoding="async"><img src="/memory/fenicottero.webp" alt="" decoding="async">');
    case 'chess': return scene('chess','<i class="board-patch"></i><span class="knight">♞</span><span class="pawn">♟</span>');
    case 'naval': return scene('naval','<i class="wave"></i><i class="wave"></i><i class="hull"></i><i class="sonar"></i><i class="blip"></i>');
    case 'four': return '<div class="scene four-scene">'+('.....'+'...g.'+'.c.cg'+'cg.gc').split('').map(c=>'<i'+(c==='.'?'':' class="'+c+'"')+'></i>').join('')+'<b class="drop"></b></div>';
    case 'reversi': return scene('duo reversi','<i></i><i></i>');
    case 'dama': return scene('duo dama','<i></i><i></i>');
    case 'tris': return scene('tris','<svg viewBox="0 0 96 96" aria-hidden="true"><path class="grid" d="M33 6v84M63 6v84M6 33h84M6 63h84"/><path class="x" pathLength="1" d="M12 12l14 14M26 12 12 26"/><circle class="o" pathLength="1" cx="48" cy="48" r="9"/><path class="x" pathLength="1" d="M70 70l14 14M84 70 70 84"/></svg>');
    case 'burraco': return scene('fan poker','<i>5♣</i><i>6♣</i><i>7♣</i>');
    case 'scala40': return scene('fan poker','<i>Q♣</i><i>Q♦</i><i>Q♠</i>');
    case 'klondike':return scene('fan poker','<i>♠</i><i>♥</i><i>A</i>');
    case 'golf':return scene('fan poker','<i>6</i><i>7</i><i>8</i>');
    case 'sette-mezzo':return scene('fan poker','<i>7</i><i>½</i><i>R</i>');
    case 'stoppa':return scene('fan poker','<i>A</i><i>6</i><i>7</i>');
    case 'tressette':
    case 'scopa': return scene('fan scopa','<i></i><i></i><i></i>');
    case 'briscola': return scene('fan scopa','<i></i><i></i><i></i>');
    case 'poker-italiano': return scene('fan poker','<i>J♣</i><i>Q♦</i><i>K♠</i>');
    case 'texas-holdem': return scene('fan poker','<i>K♣</i><i>A♥</i><i>A♠</i>');
    case 'uno': return scene('fan uno','<i><b>7</b></i><i><b>+2</b></i><i><b>↺</b></i>');
    case 'backgammon': return scene('dice','<i class="die-art">'+pips(5)+'</i><i class="die-art">'+pips(3)+'</i>');
    case 'go': return scene('go','<i></i><i class="w"></i><i></i><i class="w"></i><i></i>');
    case 'nim': return scene('nim','<span><i></i></span><span><i></i><i></i><i></i></span><span><i></i><i></i><i></i><i></i><i></i></span>');
    case 'dots': return scene('dots','<b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b><i class="e1"></i><i class="v e2"></i><i class="e3"></i><i class="v e4"></i><i class="fill"></i>');
  }
  return '';
}
function lobby() {
  const seats=savedSeats();
  const requested=new URLSearchParams(location.search).get('vista');
  const dashboard=requested==='partite',directory=!requested||requested==='uffici';
  const nav='<nav class="dashboard-nav" aria-label="Menu Home"><a href="/?vista=uffici" '+(directory?'aria-current="page"':'')+'>Uffici</a><a href="/?vista=partite" '+(dashboard?'aria-current="page"':'')+'>Le mie partite</a><a href="/?vista=giochi" '+(!dashboard&&!directory?'aria-current="page"':'')+'>Giochi</a></nav>';
  if(directory)return nav+officeHome();
  if(dashboard) return nav+'<section class="catalog"><div class="section-head"><div><span class="eyebrow">Le tue partite</span><h1>Partite <em>in corso</em></h1><p>Riprendi una partita o controlla a chi tocca.</p>'+profileHint()+'</div><a class="primary" href="/?vista=giochi">'+icon('plus')+'Nuova partita</a></div><label class="room-filter"><input type="checkbox" id="attention-only" '+(attentionOnly?'checked':'')+'> Solo partite da seguire</label><div id="saved-rooms"></div></section>';
  return nav+'<section class="catalog" aria-labelledby="catalog-title"><div class="section-head"><div><span class="eyebrow">'+officeLabel(currentOffice)+' · '+Object.keys(catalog).length+' giochi</span><h1 id="catalog-title">Scegli il <em>gioco</em></h1><p>I solitari sono personali. Le altre partite sono visibili nell’ufficio.</p></div><span>Da 1 a 10 giocatori secondo il gioco</span></div>'+
    '<div class="catalog-tools"><label class="game-search">'+icon('search')+'<input type="search" id="game-search" aria-label="Cerca un gioco" aria-keyshortcuts="/" placeholder="Cerca un gioco…" value="'+escape(gameQuery)+'"><kbd aria-hidden="true">/</kbd></label><div class="game-filters" role="group" aria-label="Tipo di gioco">'+Object.entries(gameFilters).map(([key,label])=>'<button class="outline" type="button" data-filter="'+key+'" aria-pressed="'+(gameFilter===key)+'">'+label+'</button>').join('')+'</div></div>'+
    '<p class="empty-rooms" id="catalog-empty" role="status" hidden>Nessun gioco trovato.</p><div class="cards">'+Object.entries(catalog).map(([id,g],i)=>
    '<article class="card" data-game="'+id+'" style="--i:'+i+'"><div class="art '+g.color+'" aria-hidden="true">'+art(id)+'</div><div class="card-body"><h2>'+g.name+'</h2><p>'+g.desc+'</p><div class="card-actions">'+(g.solo?'<button class="primary" data-create="'+id+'">'+icon('board')+'Gioca da solo</button>':'<button class="primary" data-create="'+id+'" aria-label="Crea partita · '+g.name+'">'+icon('plus')+'Crea partita</button><button class="outline card-computer" data-create="'+id+'" data-rival="computer" aria-label="Gioca a '+g.name+' contro il computer">'+icon('cpu')+'Computer</button>')+'<button class="link" data-info="'+id+'" aria-label="Regole di '+g.name+'">'+icon('book')+'Regole</button></div></div></article>').join('')+'</div></section>';
}
const gameFilters={all:'Tutti',cards:'Carte',board:'Con pezzi',quick:'Altri'};
let gameQuery='',gameFilter='all',attentionOnly=false;
const gameType=id=>catalog[id].category==='Carte'?'cards':['chess','dama','reversi','go','backgammon','four','nim'].includes(id)?'board':'quick';
function filterCatalog() {
  const query=gameQuery.trim().toLocaleLowerCase('it');
  let count=0;
  for(const card of app.querySelectorAll('[data-game]')) {
    const id=card.dataset.game;
    card.hidden=!(catalog[id].name.toLocaleLowerCase('it').includes(query)&&(gameFilter==='all'||gameType(id)===gameFilter));
    if(!card.hidden)count++;
  }
  for(const button of app.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',button.dataset.filter===gameFilter);
  const empty=document.querySelector('#catalog-empty');
  if(empty)empty.hidden=count>0;
}
const needsAttention=key=>seenRooms.has(key)&&(roomStatus(seenRooms.get(key)).tone==='your'||unreadCount(key,seenRooms.get(key))>0);
function paintRoomList(){
  const list=modal.open&&modal.querySelector('[data-room-list]');
  if(!list)return;
  const content=roomList(list.dataset.roomList,seenRooms,unavailable,code,escape);
  if(content===list.dataset.rendered)return;
  const focused=list.contains(document.activeElement)?document.activeElement:null;
  list.innerHTML=content;
  list.dataset.rendered=content;
  if(focused)Array.from(list.querySelectorAll('a,button')).find(el=>el.href===focused.href&&el.dataset.file===focused.dataset.file)?.focus({preventScroll:true});
}
function paintRooms() {
  paintRoomList();
  const badge=document.querySelector('#turn-count');
  const seats=savedSeats();
  const actionable=seats.filter(({code:key})=>key!==code&&needsAttention(key)).length;
  badge.hidden=!actionable;
  badge.textContent=actionable;
  badge.setAttribute('aria-label',actionable+' partite richiedono la tua attenzione');
  const target=document.querySelector('#saved-rooms');
  if(!target)return;
  const showClosed=target.querySelector('.closed-rooms')?.open;
  const focus=document.activeElement?.getAttribute('href');
  seats.sort((a,b)=>{
    const rank=seat=>{const data=seenRooms.get(seat.code);return data?({your:0,other:1,waiting:2,done:3})[roomStatus(data).tone]:4;};
    return rank(a)-rank(b)||gameRank(seenRooms.get(a.code)?.game.id)-gameRank(seenRooms.get(b.code)?.game.id)||(seenRooms.get(b.code)?.createdAt??0)-(seenRooms.get(a.code)?.createdAt??0)||a.code.localeCompare(b.code);
  });
  function row({code:key},index) {
    const s=seenRooms.get(key), status=s?roomStatus(s):{tone:'waiting',label:unavailable.has(key)?'Non disponibile':'Connessione…'};
    const unread=s?unreadCount(key,s):0;
    const date=Number.isFinite(s?.createdAt)?new Date(s.createdAt):null;
    const created=date&&Number.isFinite(date.getTime())?'<time datetime="'+date.toISOString()+'">'+escape(new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short'}).format(date))+'</time>':'<span>Data non disponibile</span>';
    const game=s&&catalog[s.game.id];
    const title=gameTitle(s?.game.id,s?.maxPlayers,s?.game.variant);
    const capacity=s?.maxPlayers??2, free=s?Math.max(0,capacity-s.players.length):0;
    const active=s&&!s.closed&&s.game.result===null;
    const people=s?s.players.map((name,i)=>{
      const turn=s.closeRequest==null&&seatHasTurn(s,i);
      return '<li class="room-person">'+icon('profile')+'<span class="person-name">'+displayNickname(name,s.playerMarkup?.[i])+'</span>'+(i===s.side?' <em>Tu</em>':'')+(turn?' <em>Di turno</em>':'')+'</li>';
    }).join(''):'';
    const seats=capacity===1?'<div class="room-seats"><span>'+(s.game.deck==='italiano'?'Italiane · 40 carte':'Poker · 52 carte')+'</span><b>'+s.game.moves+(s.game.moves===1?' mossa':' mosse')+'</b></div>':s?'<div class="room-seats"><span>Giocatori <b>'+s.players.length+' / '+capacity+'</b></span>'+
      (active&&free?'<small>'+free+(free===1?' posto libero':' posti liberi')+'</small>':'')+'</div><ul class="room-people">'+people+'</ul>':'';
    const remove=status.tone==='done'||unavailable.has(key);
    const action=remove?'<button class="link" data-dismiss="'+key+'">Rimuovi</button>':
      s&&s.closeRequest==null?'<button class="link room-manage" data-close-room="'+key+'" '+(closingRooms.has(key)?'disabled aria-busy="true"':'')+'>Chiudi partita</button>':'';
    const artwork=game?'<span class="room-thumbnail '+game.color+'" aria-hidden="true"><span>'+art(s.game.id)+'</span></span>':'';
    const open=unavailable.has(key)?'':'<a class="primary" href="/?stanza='+key+'">'+(remove?'Vedi partita':'Apri partita')+'</a>';
    return '<article class="room-summary" data-tone="'+status.tone+'" style="--i:'+index+'"><header>'+artwork+'<div><h2>'+escape(s?.roomName||title)+'</h2><small>'+escape((s?.roomName?title+' · ':'')+'#'+key.slice(-8))+'</small></div>'+
      '<span class="room-status '+status.tone+'">'+status.label+'</span></header>'+seats+
      '<footer><div class="room-record">'+(date?'Creata il '+created:'')+(unread?' <span class="unread-pill">'+icon('chat')+unread+' non letti</span>':'')+'</div><div class="room-actions">'+action+open+'</div></footer></article>';
  }
  const finished=entry=>unavailable.has(entry.code)||(seenRooms.has(entry.code)&&roomStatus(seenRooms.get(entry.code)).tone==='done');
  const active=seats.filter(entry=>!finished(entry)&&(!attentionOnly||needsAttention(entry.code))), recent=seats.filter(finished);
  const entering=!target.dataset.painted&&fx.lively();
  target.dataset.painted='1';
  target.innerHTML=(active.length?'<div class="saved-rooms'+(entering?' enter':'')+'">'+active.map(row).join('')+'</div>':'<p class="empty-rooms">'+(attentionOnly?'Nessuna partita in attesa di una tua azione.':'Nessuna partita in corso.')+'</p>')+
    (recent.length&&!attentionOnly?'<details class="closed-rooms" '+(showClosed?'open':'')+'><summary>Partite concluse o non disponibili ('+recent.length+')</summary><div class="saved-rooms">'+recent.map(row).join('')+'</div></details>':'');
  if(focus)Array.from(target.querySelectorAll('a')).find(a=>a.getAttribute('href')===focus)?.focus({preventScroll:true});
}
function notifyClosure(previous,next) {
  if(next.closed&&!previous?.closed&&previous) {
    toast('Partita chiusa · '+catalog[next.game.id].name);
    return true;
  }
  if(next.closeRequest!=null&&next.closeRequest!==next.side&&previous?.closeRequest!==next.closeRequest) {
    toast(next.players[next.closeRequest]+' chiede di chiudere · '+catalog[next.game.id].name);
    return true;
  }
  if(previous?.closeRequest===next.side&&next.closeRequest==null&&next.game.result===null) {
    toast('Richiesta di chiusura rifiutata · '+catalog[next.game.id].name);
    return true;
  }
  return false;
}
async function closeFromDashboard(room) {
  if(closingRooms.has(room))return;
  const seat=localStorage.getItem('tavolo:'+room);
  if(!seat)return;
  closingRooms.add(room);
  paintRooms();
  try {
    const current=seenRooms.get(room)??await api('',undefined,room,seat);
    if(current.closed||current.game.result!==null||current.closeRequest!=null) {
      seenRooms.set(room,current);
      return;
    }
    const next=await api('/moves',closeMessage(current,'request'),room,seat);
    seenRooms.set(room,next);
    if(next.closed) {
      monitors.get(room)?.();
      toast('Partita chiusa.');
    } else toast('Richiesta di chiusura inviata.');
  } catch(error) {
    toast(error.message);
    try {seenRooms.set(room,await api('',undefined,room,seat));}catch {}
  } finally {
    closingRooms.delete(room);
    paintRooms();
  }
}
let roomPaintFrame=0;
function scheduleRoomPaint(){
  if(!roomPaintFrame)roomPaintFrame=requestAnimationFrame(()=>{roomPaintFrame=0;paintRooms();});
}
async function monitorRooms() {
  const entries=savedSeats().filter(entry=>entry.code!==code&&!monitors.has(entry.code));
  await Promise.all(entries.map(async entry=>{
    let stopped=false, unsubscribe, botTimer;
    const stop=()=>{stopped=true;unsubscribe?.();clearTimeout(botTimer);};
    monitors.set(entry.code,stop);
    const receive=next=>{
      if(stopped)return;
      const previous=seenRooms.get(entry.code);
      if(previous&&previous.version>=next.version&&(previous.requestRevision??0)>=(next.requestRevision??0)&&(previous.chatVersion??0)>=(next.chatVersion??0))return;
      officeUI.notify(entry.code,next);
      seenRooms.set(entry.code,next);
      unavailable.delete(entry.code);
      if(!notifyClosure(previous,next)&&previous&&roomStatus(previous).tone!=='your'&&roomStatus(next).tone==='your')
        toast('Tocca a te · '+(next.roomName||catalog[next.game.id].name));
      else if(previous&&unreadChat(next,Math.max(chatCursor(entry.code),previous.chatVersion??0)).length)
        toast('Nuovo messaggio · '+(next.roomName||catalog[next.game.id].name));
      scheduleRoomPaint();
      if(next.closed||next.game.result!==null) {
        stop();
      }
      // The computer also answers in rooms that are only listed here, so "Tocca a te" shows up.
      clearTimeout(botTimer);
      if(!stopped&&next.botTurn>=0)botTimer=setTimeout(()=>{
        if(seenRooms.get(entry.code)?.version===next.version)api('/bot',{version:next.version,...(botQuick?{quick:true}:{})},entry.code,entry.token).then(receive).catch(()=>{});
      },1500);
    };
    const get=roomReader(entry.code,entry.token);
    try {
      const next=await get();
      receive(next);
      if(!next.closed&&next.game.result===null) {
        await settings;
        if(stopped)return;
        unsubscribe=watchRoom(entry,transport,receive,get);
      }
    } catch(error) {
      if(stopped)return;
      unavailable.add(entry.code);
      if(!error.status) {
        monitors.delete(entry.code);
        setTimeout(monitorRooms,5000);
      }
      scheduleRoomPaint();
    }
  }));
}
addEventListener('storage',e=>{
  if(e.key===null||/^tavolo:[a-f0-9]{24}$/.test(e.key)){
    for(const [key,stop] of monitors)if(e.key==='tavolo:'+key||!localStorage.getItem('tavolo:'+key)){
      stop();monitors.delete(key);seenRooms.delete(key);unavailable.delete(key);
    }
    paintRooms();monitorRooms();
  }else if(e.key.startsWith('tavolo:chat-read:'))paintRooms();
});
addEventListener('pagehide',()=>{stopLive?.();for(const stop of monitors.values())stop();monitors.clear();});
addEventListener('pageshow',e=>{if(e.persisted){restoreRoom();monitorRooms();}});
let tabChanged=false;
// A freshly opened panel slides in; on narrow screens it sits below the board, so bring it into view.
function revealPanel(selector,focusComposer) {
  const panel=document.querySelector(selector);
  if(!panel)return;
  fx.flash(panel,'panel-enter',600);
  if(mobileRoom.matches)panel.querySelector('.panel-close')?.focus({preventScroll:true});
  else if(compactRoom.matches)panel.scrollIntoView({block:'nearest',behavior:fx.lively()?'smooth':'auto'});
  if(focusComposer&&!compactRoom.matches&&!mobileRoom.matches) {
    const box=panel.querySelector('.rich-input:not([hidden])');
    if(box)rich.caretToEnd(box);else panel.querySelector('textarea:not([hidden])')?.focus({preventScroll:true});
  }
}
function rules(id,enter=true) {
  const g=catalog[id];
  return '<div class="rules'+(enter?' enter':'')+'"><h2>Come si gioca a <em>'+(id==='chess'?'scacchi':id==='dama'?'dama':g.name.toLowerCase())+'</em></h2>'+
    (isPoker(id)||traditionalGame(id)?'<p>Saldi e puntate sono espressi in '+(state?.game.id===id&&state.fund?(state.fund.currency==='USD'?'dollari virtuali ($)':'euro virtuali (€)'):'gettoni, oppure nella valuta virtuale scelta per il fondo')+'.</p>':'')+
    guides[id].map(([title,copy,kind],i)=>'<section'+(kind?' class="rule-'+kind+'"':'')+' style="--i:'+i+'"><h3>'+title+'</h3>'+
      (Array.isArray(copy)?'<ul>'+copy.map(item=>'<li>'+item+'</li>').join('')+'</ul>':'<p>'+copy+'</p>')+'</section>').join('')+
    (g.source?'<a href="'+g.source[1]+'" target="_blank" rel="noopener noreferrer">'+g.source[0]+' ↗</a>':'<p>Gioco originale di Tavolo</p>')+'</div>';
}
function banner(s) {
  const g=s.game;
  if(s.closed) return ['neutral','Partita chiusa'];
  const me=s.spectator?-1:s.side;
  const leaders=tiedLeaders(s);
  if(leaders)return ['neutral','Primi a pari merito · '+leaders.map(i=>s.players[i]).join(' e ')];
  if(Number.isInteger(g.result)&&isTeamRoom(s))return ['neutral','Ha vinto la squadra '+(g.result+1)];
  if(g.result!==null) return ['neutral',g.result==='draw'?'Partita pari':g.result===me?'Hai vinto!':s.players[g.result]+' ha vinto'];
  if(!connected) return ['neutral','Riconnessione…'];
  if(pending) return ['neutral',busy?(pending.action.close?'Chiusura in invio…':'Mossa in invio…'):'Conferma da recuperare'];
  if(s.players.length<(s.maxPlayers??2)) return ['neutral','In attesa · '+s.players.length+' di '+(s.maxPlayers??2)+' giocatori'];
  if(comparingMemory(g))return ['neutral','Confronto delle carte'];
  if(g.id==='naval'&&!g.ready.every(Boolean)) return ['neutral',s.spectator?'Le flotte si stanno schierando':g.ready[s.side]?'In attesa della flotta avversaria':'Schiera la tua flotta'];
  // Between two poker hands the turn only says who deals the next one.
  if(isPoker(g.id)&&g.phase==='complete') return g.turn===me?['green','Mano conclusa · distribuisci la prossima']:['neutral','Mano conclusa · '+s.players[g.turn]+' distribuisce la prossima'];
  if(g.id==='naval'&&!s.spectator)return g.turn===me?['green','Tocca una casella nemica per sparare']:['neutral','Difesa · Attendi il tiro avversario'];
  if(soloId(g.id))return ['green','Solitario · '+(g.deck==='poker'?'52 carte':'40 carte')];
  if(g.turn===me) return ['green',g.check?'Tocca a te · Sei sotto scacco':'Tocca a te'];
  if(s.bots?.[g.turn]) return ['red',(s.players[g.turn]==='Computer'?'Il computer':s.players[g.turn])+' sta pensando…'];
  return ['red','Turno di '+s.players[g.turn]];
}
const acting=()=>connected&&!pending&&!state.spectator&&!state.closed&&state.players.length===(state.maxPlayers??2)&&game().turn===state.side&&game().result===null;

function bannerText(s,tone,wording){
  const full=escape(wording);
  if(tone!=='red')return full;
  const turn=s.game.turn, two=(s.maxPlayers??2)===2;
  let compact;
  if(['chess','dama'].includes(s.game.id))compact='Muove il '+catalog[s.game.id].players[turn];
  else if(two&&!s.spectator)compact=s.bots?.[turn]?'Il computer sta pensando…':'Turno avversario';
  else if(s.players[turn]?.length>15)compact='Turno del posto '+(turn+1);
  if(!compact)return full;
  return '<span class="full-turn">'+full+'</span><span class="compact-turn" title="'+full+'">'+escape(compact)+'</span>';
}

const distance=(a,b,width=8)=>Math.max(Math.abs(a%width-b%width),Math.abs(Math.floor(a/width)-Math.floor(b/width)));
function cell(content,classes,attrs,label,enabled) {
  return '<button type="button" class="cell '+classes+'" '+attrs+' aria-label="'+escape(label)+'" '+(enabled?'':'disabled')+'>'+content+'</button>';
}
function boardRuler(boardHtml,files,ranks,chessStyle) {
  const ruler=(name,values)=>'<div class="chess-ruler '+name+'" aria-hidden="true">'+Array.from(values,c=>'<span>'+c+'</span>').join('')+'</div>';
  return '<div class="chess-frame"'+(chessStyle?' data-chess-style="'+escape(chessStyle)+'"':'')+' style="--ruler-count:'+files.length+'">'+ruler('chess-ranks',ranks)+boardHtml+ruler('chess-files',files)+'</div>';
}
function checker(g) {
  const {id,board,moves,last}=g, chess=id==='chess';
  const flip=chess||id==='dama';
  const paths=flip?moves.map(m=>chess?[m.from,m.to]:m.path):[];
  const choices=new Set(paths.filter(path=>prefix.every((at,i)=>path[i]===at)).map(path=>path[prefix.length]));
  const newest=isFresh();
  const mayReverse=flip&&state.side===1;
  const checkAt=chess&&g.check&&g.result===null?kingSquare(board,g.turn):-1;
  const origin=prefix.at(-1);
  const flipped=id==='reversi'&&newest&&Array.isArray(last?.changed)?last.changed:[];
  const mustTake=id==='dama'&&acting()&&!prefix.length&&moves.some(m=>m.taken?.length);
  const cells=Array.from({length:board.length},(_,i)=>mayReverse?board.length-1-i:i).map(i=>{
    const v=board[i];
    const width=id==='tris'?3:id==='four'?7:8;
    const dark=(i%width+Math.floor(i/width))%2===(id==='dama'?0:1);
    const viable=flip?choices.has(i):moves.some(m=>m.at===(id==='four'?i%7:i));
    const isLast=last?.at===i||last?.to===i;
    const target=viable&&acting()&&(id==='reversi'||(flip&&prefix.length>0));
    const line=last?.line?.indexOf(i)??-1;
    const style=[flip?(dark?'dark':'light'):'',origin===i?'selected':'',!target&&!flip&&viable&&acting()&&id!=='four'?'viable':'',
      line>=0?'win':'',isLast?'last':'',checkAt===i?'in-check':'',newest&&isLast?'animate':'',id==='dama'&&newest&&last?.path?.includes(i)&&!isLast?'trail':''].join(' ');
    const cellStyle=[line>=0?'--k:'+line:'',id==='four'&&newest&&isLast?'--row:'+Math.floor(i/7):''].filter(Boolean).join(';');
    let content='', label=flip||id==='reversi'?square(i):coord(i,width);
    if(v && chess) {
      content=pieceHtml(v);
      label+=' '+chessPieceLabel(v);
    } else if(v) {
      const flipping=flipped.indexOf(i);
      content=id==='tris'?'<svg class="mark p'+v+'" viewBox="0 0 100 100" aria-hidden="true">'+(v===1?'<path pathLength="1" d="M24 24 76 76M76 24 24 76"/>':'<circle pathLength="1" cx="50" cy="50" r="28"/>')+'</svg>':
        '<span class="disc p'+((v-1)%2+1)+(flipping>=0?' flip-in':'')+'"'+(flipping>=0?' style="--d:'+(80+distance(i,last.at)*70)+'ms"':'')+'>'+(v>=3?'♛':'')+'</span>';
      label+=' '+catalog[id].players[(v-1)%2];
    }
    const movable=flip&&moves.some(m=>(chess?m.from:m.path[0])===i);
    const choose=acting()&&(viable||movable);
    if(target) {
      const capture=chess?Boolean(v||moves.some(m=>m.from===prefix[0]&&m.to===i&&m.ep)):
        id==='dama'&&Math.abs(i%8-prefix.at(-1)%8)===2;
      const delay=origin===undefined?0:distance(i,origin)*38;
      content+='<span aria-hidden="true" class="chess-target '+(capture?'chess-capture':'')+'" style="--d:'+delay+'ms"></span>';
      label+=capture?' · Cattura disponibile':' · Destinazione disponibile';
    }
    return cell(content,style+(movable?' draggable-piece'+(mustTake?' must':''):''),'data-cell="'+i+'"'+(cellStyle?' style="'+cellStyle+'"':''),id==='four'?'Colonna '+(i%7+1):label,choose);
  }).join('');
  const boardHtml='<div class="board '+id+'">'+cells+'</div>';
  return flip||id==='reversi'?boardRuler(boardHtml,mayReverse?'hgfedcba':'abcdefgh',mayReverse?'12345678':'87654321',chess?(state.chessStyle?.id??'classico'):null):boardHtml;
}
function tiles(ship,length) {
  return shipTiles(ship,length,seaSize());
}
function navyGrid(ships,shots,target,placing) {
  const size=seaSize();
  const hull=new Map();
  ships?.forEach((ship,index)=>{
    const cells=shipSectors(ship,sizes()[index]);
    cells.forEach((at,i)=>hull.set(at,{index,sector:i+1,length:cells.length}));
  });
  const fired=new Map(shots.map(m=>[m.at,m]));
  const sunk=new Set(shots.flatMap(m=>m.sunk??[]));
  const grid='<div class="navy-grid" style="--sea-size:'+size+'">'+Array.from({length:size*size},(_,i)=>{
    const shot=fired.get(i), ship=hull.get(i), down=sunk.has(i);
    const number=ship?'<small class="sector-number">'+ship.sector+'</small>':'';
    const tile=cell(number+(shot?(shot.hit?'×':'·'):''),[ship?'hull ship-color-'+ship.index:'',placing&&ship&&ship.index===editingShip?'moving-origin':'',shot?.hit?'hit':shot?'miss':'',down?'sunk':'',isFresh()&&game().last?.at===i&&game().last.side===(target?state.side:1-state.side)?'animate':''].join(' '),
      'data-naval="'+i+'"',coord(i,size)+(shot?(shot.hit?' colpito':' acqua'):ship?' nave '+(ship.index+1)+' settore '+ship.sector+(ship.sector===1?' prua':ship.sector===ship.length?' poppa':''):''),placing||(target&&acting()&&!shot));
    if(!placing||!ship||ship.length===1)return tile;
    return '<div class="ship-sector">'+tile+'<span class="turn-ship">'+[-1,1].map(dir=>'<button data-pivot="'+i+'" data-spin="'+dir+'" aria-label="Ruota '+(dir===1?'in senso orario':'in senso antiorario')+'">'+(dir===1?'↻':'↺')+'</button>').join('')+'</span></div>';
  }).join('')+'</div>';
  return '<div class="sea-chart" style="--n:'+size+'"><div class="sea-cols">'+Array.from({length:size},(_,i)=>'<span>'+String.fromCharCode(65+i)+'</span>').join('')+'</div><div class="sea-rows">'+Array.from({length:size},(_,i)=>'<span>'+(i+1)+'</span>').join('')+'</div>'+grid+'</div>';
}
function showStrike(shot) {
  const target=app.querySelector('.own-grid [data-naval="'+shot.at+'"]');
  if(!target||target.closest('[inert]')||!fx.lively()||document.hidden)return;
  const effect=document.createElement('span');
  effect.className='sea-strike '+(shot.hit?'strike-hit':'strike-water');
  effect.setAttribute('aria-hidden','true');
  effect.innerHTML='<i class="flyover">✈</i><i class="falling-bomb">●</i><i class="impact"></i>';
  target.append(effect);
  setTimeout(()=>effect.remove(),1800);
}
let draggedMove=false;
const pieceHtml=p=>chessPiece(p,state?.chessStyle?.id);
const discHtml=v=>'<span class="disc p'+((v-1)%2+1)+'">'+(v>=3?'♛':'')+'</span>';
function boardSnapshot(id) {
  if(id!=='nim'||!fx.lively()||document.hidden||tab!=='play')return null;
  return Array.from(app.querySelectorAll('.nim-row'),row=>Array.from(row.querySelectorAll('.cell'),el=>el.getBoundingClientRect()));
}
// What a move sounds like. Sounds follow the same events as the effects, but they also play
// with reduced motion, so they are timed here and not inside the animations.
function playSounds(list,prev,next,transition) {
  if(!prev||!sound.soundOn()||tab!=='play'||document.hidden)return;
  const g=next.game, old=prev.game, step=prev.version===next.version-1;
  if(transition) {
    const {played,draws,table}=transition, dealt=draws.reduce((sum,count)=>sum+count,table.length);
    if(played)sound.play('card',{delay:draggedMove?0:300});
    if(played?.take?.length||played?.clear)sound.play('slide',{delay:THROW+260});
    for(let i=0;i<Math.min(dealt,12);i++)sound.play('deal',{delay:(played?cardTiming.cleared:80)+i*85});
  }
  if(isPoker(g.id)&&old.id===g.id&&step) {
    const last=g.last, dealt=old.round!==g.round;
    if(dealt) {
      const cards=Math.min(12,g.handCounts.reduce((sum,count)=>sum+count,0));
      for(let i=0;i<cards;i++)sound.play('deal',{delay:i*90});
      sound.play('chips',{delay:cards*90+500});
    } else if(last?.type==='check'){sound.play('knock',{delay:190});sound.play('knock',{delay:345});}
    else if(last?.type==='call'||last?.type==='raise')sound.play('chips',{delay:330});
    else if(last?.type==='fold'||last?.type==='draw')sound.play('card',{delay:300});
    if(!dealt&&old.bets.some(Boolean)&&g.bets.every(bet=>!bet))sound.play('chips',{delay:1150});
    const turned=g.board.length-old.board.length;
    for(let i=0;i<turned&&!dealt;i++)sound.play('card',{delay:1500+i*170});
    if(old.phase!=='complete'&&g.phase==='complete'&&g.showdown)sound.play('chips',{delay:1700});
  }
  for(const e of list) switch(e.type) {
    case 'slide': case 'checker': sound.play('move',{delay:draggedMove?0:400});break;
    case 'hop': sound.play('move',{delay:draggedMove?0:Math.max(1,e.path.length-1)*340});break;
    case 'capture': case 'hit': sound.play('capture',{delay:420});break;
    case 'capture-stones': sound.play('capture',{delay:180});break;
    case 'promote': case 'crown': case 'line': case 'boxes': case 'bear-off': sound.play('chime',{delay:620});break;
    case 'check': case 'uno': sound.play('check',{delay:520});break;
    case 'place': sound.play(g.id==='go'?'stone':'place',{delay:60});break;
    case 'edge': sound.play('place',{delay:40});break;
    case 'flip': case 'remove': sound.play('flip',{delay:300});break;
    case 'drop': sound.play('drop');break;
    case 'dice': sound.play('dice');break;
    case 'strike': {
      const delay=e.grid==='own'?1050:80;
      sound.play(e.hit?'explosion':'splash',{delay});
      if(e.sunk.length)sound.play('explosion',{delay:delay+420});
      break;
    }
    case 'sweep': sound.play('sweep',{delay:cardTiming.cleared+150});break;
    case 'points': sound.play('chips',{delay:THROW+GRAB+500});break;
    case 'wild': case 'skip': case 'reverse': case 'penalty': sound.play('chime',{delay:(cardTiming.landed||520)+80});break;
    case 'start': case 'battle': sound.play('start',{delay:150});break;
    case 'join': sound.play('join');break;
    case 'result': sound.play(next.spectator?'chime':e.outcome==='win'?'win':e.outcome==='draw'?'draw':'lose',{delay:900});break;
    case 'your-turn': if(!next.spectator&&g.result===null)sound.play('turn',{delay:Math.max(650,cardTiming.cleared+250)});break;
  }
}
function playEffects(list,prev,next,before) {
  if(!list.length||!fx.lively()||tab!=='play'||document.hidden)return;
  const g=next.game, id=g.id, own=prev.game.turn===prev.side, quick=own&&draggedMove;
  const q=selector=>app.querySelector(selector);
  const at=i=>q('[data-cell="'+i+'"]')??q('[data-go="'+i+'"]')??q('[data-bg="'+i+'"]');
  const rect=el=>el?.getBoundingClientRect?.();
  const board=q('.board,.bg-board,.dots-board,.nim-board,.table-ring,.navy-battle');
  const scope=cardFlightScope(), later=(ms,run)=>afterTable(scope,ms,run);
  // Chips come from the bank; on small screens, where it is hidden, from beside the deck.
  const chipSource=()=>{
    const bank=rect(q('[data-bank]'));
    return bank?.width?bank:rect(q('[data-stock]'));
  };
  let landing=quick?0:360, captures=0;
  for(const e of list) switch(e.type) {
    case 'slide': {
      if(quick)break;
      const knight=/n/i.test(g.board[e.to]??'');
      const target=at(e.to);
      fx.travel(target?.querySelector('.chess-piece'),[rect(at(e.from)),rect(target)],{scope,arrival:()=>[at(e.to)?.querySelector('.chess-piece')],duration:knight?500:400,arc:knight?(target?.offsetHeight??40)*.9:0})
        .then(()=>fx.ring(target,{scale:1.5,duration:480}));
      landing=knight?560:440;
      break;
    }
    case 'hop': {
      const end=at(e.path.at(-1));
      if(!quick&&e.path.length>1) {
        fx.travel(end?.querySelector('.disc'),e.path.map(i=>rect(at(i))),{scope,arrival:()=>[at(e.path.at(-1))?.querySelector('.disc')],duration:340,arc:(end?.offsetHeight??40)*.7,host:'dama'});
        landing=e.path.length*340;
      }
      later(landing,()=>fx.ring(end,{scale:1.5,duration:480}));
      break;
    }
    case 'capture': {
      const r=rect(at(e.at));
      const delay=id==='dama'&&!quick?220+captures*340:landing*.8;
      captures++;
      later(delay,()=>{
        fx.vanish(r,id==='chess'?pieceHtml(e.piece):discHtml(e.piece),{host:id});
        fx.burst(...fx.centerOf(r),{kind:'spark',count:26,colors:fx.palettes.fuoco,speed:[2,8],life:[400,800]});
        fx.shake(board,3);
      });
      break;
    }
    case 'promote':
    case 'crown': later(landing+120,()=>{fx.sparkle(at(e.at),fx.palettes.oro,28);fx.ring(at(e.at),{scale:2.6,duration:800});});break;
    case 'check': later(landing+100,()=>{fx.ring(at(e.at),{color:'#ff6a4d',scale:2.8,duration:900,width:3});fx.announce('Scacco!',{tone:'red',hold:850});});break;
    case 'place': {
      const cellEl=at(e.at);
      later(id==='go'?120:60,()=>{
        fx.ring(cellEl,{color:id==='go'?'#3a2410':id==='tris'?(prev.game.turn?'#58c4b4':'#ff8a6a'):'#f4dc9c',scale:id==='go'?1.4:1.8,duration:500});
        if(id==='go')fx.burstAt(cellEl,{kind:'smoke',count:5,colors:['#c9a06a'],speed:[.3,1],gravity:0,life:[400,700],size:[3,6]});
      });
      break;
    }
    case 'flip': for(const i of e.cells) later(380+distance(i,e.origin)*70,()=>fx.burstAt(at(i),{kind:'star',count:4,colors:fx.palettes.oro,speed:[.5,2.5],life:[300,600],size:[1.5,3]}));break;
    case 'drop': later(620,()=>{fx.ring(at(e.at),{color:prev.game.turn?'#f5c04a':'#ff8a6a',scale:1.7,duration:500});fx.shake(board,2);});break;
    case 'line': e.cells.slice().sort((a,b)=>a-b).forEach((i,k)=>later(720+k*130,()=>{fx.sparkle(at(i),fx.palettes.oro,14);fx.ring(at(i),{scale:1.8});}));break;
    case 'capture-stones': e.cells.forEach((i,k)=>later(160+k*70,()=>{
      fx.vanish(rect(at(i)),'<span class="disc p'+e.color+'"></span>',{host:'go'});
      fx.burstAt(at(i),{kind:'smoke',count:6,colors:fx.palettes.fumo,speed:[.3,1.2],gravity:-.02,life:[500,900],size:[3,7]});
    }));break;
    case 'remove': {
      const row=before?.[e.pile]??[];
      row.slice(e.from-e.count).forEach((r,k)=>later(k*70,()=>{
        fx.vanish(r,'<span class="fx-match"></span>',{drift:-70,duration:700});
        fx.burst(r.left+r.width/2,r.top,{kind:'ember',count:10,colors:fx.palettes.fuoco,speed:[.5,2.5],gravity:-.05,life:[500,900],size:[1.5,3]});
      }));
      break;
    }
    case 'edge': later(200,()=>fx.burstAt(q('[data-edge="'+e.edge+'"]'),{kind:'star',count:6,colors:prev.game.turn?['#b5d4ff','#6fb4ff']:['#d9c8ff','#a98be8'],speed:[.5,2],life:[300,600],size:[1.5,3]}));break;
    case 'boxes': e.cells.forEach((i,k)=>later(300+k*120,()=>{
      const box=q('[data-box="'+i+'"]');
      fx.flash(box,'fresh',800);
      fx.burstAt(box,{kind:'confetti',count:18,colors:e.owner===1?['#d9c8ff','#a98be8','#f4dc9c']:['#b5d4ff','#6fb4ff','#f4dc9c'],speed:[2,5],gravity:.15,life:[700,1100],size:[2,4]});
    }));break;
    case 'dice': app.querySelectorAll('.die').forEach((die,k)=>die.animate([
      {transform:'translate(-60px,-40px) rotate(-540deg) scale(.4)',opacity:0},
      {transform:'translate(6px,-10px) rotate(25deg) scale(1.15)',opacity:1,offset:.65},
      {transform:'translate(-2px,0) rotate(-6deg)',offset:.85},{transform:'none'}],{duration:760+k*140,easing:'cubic-bezier(.2,.8,.3,1)'}));break;
    case 'checker': {
      const dest=at(e.to)?.querySelectorAll('.checker');
      const piece=dest?.[dest.length-1];
      const origin=e.from==='bar'?q('[data-bg="bar"]'):at(e.from);
      if(piece&&origin) {
        const size=rect(piece), o=rect(origin);
        fx.travel(piece,[{left:o.left+o.width/2-size.width/2,top:o.top+o.height/2-size.height/2,width:size.width,height:size.height},size],{scope,arrival:()=>[at(e.to)?.querySelector('.checker:last-of-type')],duration:460,arc:60});
      }
      break;
    }
    case 'hit': later(440,()=>{fx.explosion(at(e.at));fx.ring(at(e.at),{color:'#ff6a4d',scale:2.2});});break;
    case 'bear-off': fx.sparkle(at(e.from),fx.palettes.oro,20);break;
    case 'strike': {
      const grid=q(e.grid==='target'?'.target-grid':'.own-grid');
      const target=grid?.querySelector('[data-naval="'+e.at+'"]');
      const delay=e.grid==='own'?1050:80;
      later(delay,()=>{
        if(!grid?.isConnected||grid.inert)return;
        if(e.hit){fx.explosion(target);fx.shake(grid?.querySelector('.navy-grid'),5);fx.ring(target,{color:'#ffb03d',scale:2.6,duration:700});}
        else {fx.splash(target);fx.ring(target,{color:'#9be3f5',scale:2.4,duration:800});later(160,()=>fx.ring(target,{color:'#9be3f5',scale:1.6,duration:700}));}
      });
      if(e.sunk.length) {
        later(delay+350,()=>e.sunk.forEach((i,k)=>later(k*110,()=>{
          if(grid?.isConnected&&!grid.inert)fx.explosion(grid.querySelector('[data-naval="'+i+'"]'));
        })));
        fx.announce(e.grid==='target'?'Affondata!':'Nave persa',{tone:e.grid==='target'?'gold':'red',hold:1100});
      }
      break;
    }
    case 'battle': fx.announce('Battaglia!',{tone:'teal',sub:'Le flotte sono schierate'});break;
    case 'sweep': {
      // A gold chip leaves the bank for the team that cleared the table.
      const target=q('[data-score="'+e.team+'"] .sweep .chip:last-child')??q('[data-score="'+e.team+'"]');
      fx.chipFly({from:chipSource(),to:rect(target),color:'#d99a16',delay:cardTiming.cleared,duration:CHIP});
      later(cardTiming.cleared+200,()=>{
        const ours=e.mine&&!next.spectator;
        fx.announce('Scopa!',{tone:ours||next.spectator?'gold':'red',sub:next.spectator?(isTeamRoom(next)?'Squadra '+(e.team+1):next.players[e.team]??''):ours?'':'per gli avversari'});
        if(ours)fx.burstAt(q('.card-center'),{kind:'confetti',count:60,colors:fx.palettes.festa,speed:[4,11],angle:[-Math.PI*.9,-Math.PI*.1],gravity:.2,life:[1200,2000],size:[3,6]});
      });
      break;
    }
    case 'points': {
      // One chip per point of the smazzata, paid by the bank to each team.
      const source=chipSource();
      e.points.forEach((points,team)=>{
        const stack=q('[data-score="'+team+'"] .score')??q('[data-score="'+team+'"]');
        const color=getComputedStyle(q('[data-score="'+team+'"]')??document.body).getPropertyValue('--seat-color').trim()||'#c4323b';
        for(let i=0;i<points;i++)fx.chipFly({from:source,to:rect(stack),color,delay:THROW+GRAB+280+i*150,duration:CHIP});
      });
      break;
    }
    case 'round': later(cardTiming.cleared,()=>fx.flash(q('.scopa-progress'),'new-round',1200));break;
    case 'wild': later(cardTiming.landed||520,()=>{const top=q('.card-center .playing-card:not(.under)');fx.ring(top,{color:({R:'#ff6b5a',G:'#3fd087',B:'#4d95f0',Y:'#ffd84d'})[e.color],scale:2.6,duration:900,width:4});fx.burstAt(top,{kind:'star',count:30,colors:fx.palettes[e.color]??fx.palettes.festa,speed:[2,7],life:[600,1100]});});break;
    case 'penalty': later((cardTiming.landed||520)+120,()=>fx.announce('+'+e.amount,{tone:'red',hold:700}));break;
    case 'reverse': later(cardTiming.landed||520,()=>q('.card-center .playing-card:not(.under)')?.animate([{transform:'none'},{transform:'rotate(-360deg) scale(1.15)',offset:.7},{transform:'none'}],{duration:700,easing:'cubic-bezier(.3,.7,.3,1)'}));break;
    case 'skip': later(cardTiming.landed||520,()=>fx.ring(q('.card-center .playing-card:not(.under)'),{color:'#ff6a4d',scale:2,duration:600,width:4}));break;
    case 'uno': later((cardTiming.landed||520)+260,()=>fx.announce('UNO!',{tone:'red',sub:e.mine?'Ultima carta':next.players[e.seat]+' ha una carta',hold:1000}));break;
    case 'pass': fx.flash(q('.banner'),'fx-sweep',1200);break;
    case 'start':
      // At a card table the deal itself opens the game.
      if(e.rematch)fx.announce('Rivincita!',{tone:'gold',sub:'Partita '+(next.games??2)+' · i posti ruotano'});
      else if(!q('.card-table'))fx.announce('Si gioca!',{tone:'gold',sub:catalog[id].name});
      break;
    case 'join': {
      const chip=q('.player[data-seat="'+e.seat+'"]')??q('.seat[data-other="'+e.seat+'"]');
      fx.flash(chip,'fx-join',900);
      fx.sparkle(chip?.querySelector('.avatar'));
      break;
    }
    case 'result': later(landing+300,()=>{
      if(e.winners)fx.announce('Primi a pari merito',{tone:'gold',sub:e.winners.map(seat=>next.players[seat]).join(' e '),hold:1900});
      else if(next.spectator)fx.announce(e.outcome==='draw'?'Pareggio':(isTeamRoom(next)?'Squadra '+(g.result+1):next.players[g.result]??'')+' vince',{tone:'gold',sub:catalog[id].name,hold:1900});
      else if(e.outcome==='win'){fx.confetti();fx.announce(isTeamRoom(next)?'Vittoria di squadra!':'Hai vinto!',{tone:'gold',sub:catalog[id].name,hold:2200});}
      else if(e.outcome==='draw')fx.announce('Pareggio',{tone:'teal',hold:1600});
      else fx.announce('Sconfitta',{tone:'ash',sub:(isTeamRoom(next)?'Squadra '+(g.result+1):next.players[g.result]??'Avversario')+' vince',hold:1800});
    });break;
    case 'your-turn': if(!next.spectator)later(Math.max(landing,cardTiming.cleared),()=>{fx.flash(q('.banner'),'fx-sweep',1200);fx.ring(q('.player.current .avatar')??q('.seat[aria-current=true] .avatar'),{scale:2,duration:700});});break;
  }
}
function activeShip() {
  return editingShip??sizes().findIndex((_,i)=>!draft[i]);
}
function fleetPanel(ships,shots,reserve,editable) {
  const hits=new Set(shots.filter(shot=>shot.hit).map(shot=>shot.at));
  const rows=sizes().map((length,i)=>{
    const ship=ships?.[i];
    if(reserve?!!ship:!ship)return '';
    const cells=ship?shipSectors(ship,length):Array(length).fill(-1);
    const label='Nave '+(i+1)+' · '+length+' caselle'+(ship?' · '+coord(ship.at,seaSize()):'');
    const body='<span>'+label+'</span><span class="fleet-segments">'+cells.map((at,i)=>'<b class="'+(hits.has(at)?'damage':'')+'" title="Settore '+(i+1)+(i===0?' · prua':i===length-1?' · poppa':'')+'">'+(i+1)+(hits.has(at)?'×':'')+'</b>').join('')+'</span>';
    return editable?'<button class="outline fleet-row ship-color-'+i+'" data-ship="'+i+'" aria-pressed="'+(activeShip()===i)+'">'+body+'</button>':'<div class="fleet-row ship-color-'+i+'">'+body+'</div>';
  }).join('');
  return '<aside class="fleet-panel"><h3>'+(reserve?'Da posizionare':'La tua squadra navale')+'</h3>'+ (rows||(reserve?'Tutte posizionate':'Nessuna nave posizionata'))+'</aside>';
}
function navalCombat(g) {
  const watching=state.spectator;
  const names=watching?['Mare di '+escape(state.players[1]),'Mare di '+escape(state.players[0])]:['Campo nemico','La tua flotta'];
  const fields=['target','own-fleet'];
  const choices=fields.map((field,i)=>'<button class="outline" data-action="'+field+'" aria-pressed="'+(i===0)+'" aria-controls="sea-'+field+'">'+names[i]+'</button>').join('');
  const shot=g.last;
  const shooter=shot&&(watching?escape(state.players[shot.side]):shot.side===state.side?'Il tuo tiro':'Tiro avversario');
  const last=shot?shooter+' · '+coord(shot.at,g.size??10)+' · '+(shot.sunk?'Affondata':shot.hit?'Colpita':'Acqua'):'Nessun tiro';
  return '<naval-fields class="naval-combat'+(watching?' spectator-seas':'')+'" data-round="'+code+'/'+state.games+'" data-turn="'+(watching?'watch':g.turn===state.side?'play':'wait')+'"><div class="navy-switch" role="group" aria-label="Campo visibile">'+choices+'</div>'+
    '<div class="navy-battle"><section class="target-grid'+(acting()?' armed':'')+'" id="sea-target" aria-label="'+names[0]+'"><h3>'+names[0]+'</h3>'+navyGrid(null,g.outgoing,true,false)+'</section>'+
    '<section class="own-grid" id="sea-own-fleet" aria-label="'+names[1]+'"><h3>'+names[1]+'</h3>'+navyGrid(watching?null:g.mine,g.incoming,false,false)+'</section></div>'+
    (watching?'':fleetPanel(g.mine,g.incoming,false,false))+
    '<div class="navy-readout"><span role="status">'+last+'</span>'+(watching?'':'<button class="link" data-action="fleet-status" aria-haspopup="dialog">Stato flotta</button>')+'</div></naval-fields>';
}
function naval(g) {
  if(g.ready.every(Boolean))return navalCombat(g);
  if(state.spectator)return '<div class="navy-setup"><p role="status">I giocatori stanno schierando le flotte. La battaglia comincia quando sono pronte entrambe.</p></div>';
  const editable=connected&&!state.closed&&!g.ready[state.side]&&!pending;
  const ships=g.ready[state.side]?g.mine:draft;
  const selected=draft[activeShip()];
  const complete=sizes().every((_,i)=>ships?.[i]);
  const missing=sizes().filter((_,i)=>!ships?.[i]).length;
  const status=g.ready[state.side]?(state.players.length<2?'Flotta confermata. Invita il secondo giocatore.':'Flotta confermata. In attesa della flotta avversaria.'):!connected?'Connessione in corso…':pending?'Conferma in corso…':missing?'Navi ancora da posizionare: '+missing:state.players.length<2?'Flotta completa. Invita il secondo giocatore per abilitare la conferma.':'Flotta completa. Puoi confermare anche se l’avversario sta ancora posizionando le navi.';
  const active=activeShip();
  const picker=editable?'<label class="fleet-picker">Nave<select data-fleet-pick><option value="" disabled '+(active<0?'selected':'')+'>Scegli una nave</option>'+
    sizes().map((length,i)=>'<option value="'+i+'" '+(active===i?'selected':'')+'>'+(i+1)+' · '+length+' caselle'+(ships[i]?' · '+coord(ships[i].at,seaSize()):' · da posare')+'</option>').join('')+'</select></label>':'';
  const controls=editable?'<div class="fleet-actions">'+
    '<button class="outline ship-drag" data-drag-ship '+(active<0?'disabled':'')+'>Trascina nave</button>'+
    '<button class="outline" data-action="rotate" aria-keyshortcuts="R" title="Ruota nave (R)" '+(sizes()[active]>1?'':'disabled')+'>Ruota '+(vertical?'↕':'↔')+' <kbd>R</kbd></button>'+
    '<button class="outline" data-action="remove-ship" '+(selected?'':'disabled')+'>Rimuovi</button>'+
    '<button class="outline" data-action="random">Disponi a caso</button><button class="link" data-action="reset">Svuota</button>'+
    '<button class="primary" data-action="fleet" '+(complete&&state.players.length===2?'':'disabled')+'>Conferma flotta</button></div>':'';
  return '<div class="navy-setup fleet-layout">'+fleetPanel(ships,[],true,editable)+'<div class="fleet-chart"><h3>La tua flotta</h3>'+picker+navyGrid(ships,[],false,editable)+'</div><div class="fleet-command">'+
    fleetPanel(ships,[],false,editable)+controls+'<p role="status">'+status+'</p></div></div>'+
    (editable?'<p class="fleet-help">Scegli una nave e tocca una casella per posarla. Seleziona una nave posata per spostarla, ruotarla o rimuoverla.</p>':'');
}
const unoColors={R:'Rosso',B:'Blu',G:'Verde',Y:'Giallo',W:'Jolly'};
const unoValues={skip:'Salta',reverse:'Inverti',two:'+2',four:'+4',wild:'Jolly'};
function cardFace(id,value) {
  if(id==='uno') {
    const [color,rank]=value.split(':');
    return {face:unoValues[rank]??rank,label:(unoValues[rank]??rank)+' '+unoColors[color],style:'uno-'+color};
  }
  const suit=Math.floor(value/10), rank=value%10+1;
  return {face:(['','A','2','3','4','5','6','7','F','C','R'][rank])+' '+['◉','♜','∥','♠'][suit],label:({1:'Asso (1)',8:'Fante (8)',9:'Cavallo (9)',10:'Re (10)'}[rank]??rank)+' di '+['denari','coppe','bastoni','spade'][suit],style:'scopa-'+suit};
}
function playingCard(id,value,attribute='',enabled=false,selected=false,inline='',extra='') {
  const {label,style}=cardFace(id,value);
  const artwork=deckCache.get(id==='uno'?'uno':scopaDeck)?.(cardKey(id,value));
  const body=artwork?'<img alt="" draggable="false" src="'+artwork+'">':'<span class="card-text">'+escape(label)+'</span>';
  const cls='playing-card '+style+(extra?' '+extra:'');
  if(!attribute)return '<span class="'+cls+'" role="img" aria-label="'+label+'" data-card="'+escape(value)+'"'+(inline?' style="'+inline+'"':'')+'>'+body+'</span>';
  return '<button class="'+cls+'" '+attribute+' aria-label="'+label+'" '+(id==='scopa'?'aria-pressed="'+selected+'"':'')+' '+(enabled?'':'disabled')+'>'+body+'</button>';
}
const loadingDecks=new Set();
function ensureDeck(deck) {
  if(deckCache.has(deck)||loadingDecks.has(deck))return;
  loadingDecks.add(deck);
  loadDeck(deck).catch(()=>{
    toast('Le immagini del mazzo sono indisponibili. Puoi giocare con i nomi delle carte.');
    return {};
  }).then(cards=>{
    deckCache.set(deck,deckImages(cards));
    if(game()?.id==='uno'?deck==='uno':['scopa','briscola','tressette','stoppa','sette-mezzo','klondike','golf'].includes(game()?.id)&&deck===scopaDeck)render();
  }).finally(()=>loadingDecks.delete(deck));
}
app.addEventListener('change',event=>{
  const {id,value}=event.target;
  if(!['scopa-deck','room-card-deck'].includes(id)||!Object.hasOwn(scopaDecks,value))return;
  scopaDeck=value;
  localStorage.setItem('tavolo:scopa-deck',value);
  render();
});
// Seats around the card table: you sit at the bottom, the others follow clockwise from your left.
// `custom` lets a game replace what a seat shows: detail (text under the name), fan (cards and
// chips in front of the seat), badge, state (extra classes), spot (chips bet on the felt) and turn.
function tableSeats(g,custom={}) {
  const total=state.maxPlayers??2, waiting=state.players.length<total;
  const positions=seatPositions(total);
  const position=seat=>positions[(seat-state.side+total)%total];
  let spots='';
  const seats=Array.from({length:total},(_,offset)=>{
    const seat=(state.side+offset)%total;
    const {x,y,style,onAxis}=position(seat);
    const occupied=seat<state.players.length, own=seat===state.side&&!state.spectator;
    const count=g.handCounts?.[seat]??(own?g.hand.length:g.opponentCount??0);
    const info={seat,occupied,own,count,waiting,x,y};
    const team=isTeamRoom(state)?'Squadra '+(seat%2+1):'';
    const cardsText=count===1?'1 carta':count+' carte';
    const details=custom.detail?custom.detail(info):!occupied?'In attesa':waiting?'In attesa della distribuzione':own?(team||cardsText):[cardsText,team].filter(Boolean).join(' · ');
    const shown=own||!occupied?0:Math.min(count,7);
    const fan=custom.fan?custom.fan(info):shown?'<span class="seat-cards" aria-hidden="true">'+Array.from({length:shown},(_,i)=>'<i class="pile-back '+g.id+'" style="--o:'+(i-(shown-1)/2).toFixed(1)+'"></i>').join('')+'</span>':'';
    const name=occupied?displayNickname(state.players[seat],state.playerMarkup?.[seat]):'Posto libero';
    const uno=g.id==='uno'&&occupied&&!waiting&&count===1;
    // Bets lie on the felt in front of their seat; a seat in the middle keeps clear of the cards.
    if(custom.spot)spots+='<span class="bet-spot'+(onAxis?' on-axis':'')+'" data-bet="'+seat+'" style="'+style+'">'+custom.spot(info)+'</span>';
    const title=occupied?escape(state.players[seat]+(own?' (tu)':'')):'';
    const plate=occupied?'<button type="button" class="seat-plate" data-seat-info="'+seat+'" aria-haspopup="dialog" aria-label="Posto '+(seat+1)+' · '+title+'" title="'+title+'">':'<span class="seat-plate">';
    return '<li class="seat'+(own?' me':'')+(onAxis?' on-axis':'')+(occupied?'':' vacant')+(custom.state?.(info)??'')+'" data-other="'+seat+'" style="'+style+'"'+(seatHasTurn(state,seat)&&custom.turn!==null?' aria-current="true"':'')+'>'+
      plate+'<span class="avatar seat-'+seat+'" aria-hidden="true">'+(occupied?initial(state.players[seat],state.playerMarkup?.[seat]):'+')+'<i class="turn-ring"></i></span>'+
      '<span class="seat-info"><strong>'+name+(own?' (tu)':'')+(occupied?botTag(state,seat):'')+'</strong><small>'+(uno?'<b class="uno-call">UNO!</b> ':'') +details+'</small>'+(g.id==='briscola'&&total===4?'<small class="brief-seat">'+(occupied&&!waiting?'S'+(seat%2+1)+' · '+cardsText:'In attesa')+'</small>':'')+'</span>'+
      (occupied&&!custom.detail?'<b class="seat-count'+(uno?' calling':'')+'" aria-hidden="true">'+(uno?'UNO!':count)+'</b>':'')+(custom.badge?.(info)??'')+
      (occupied?'</button>':'</span>')+fan+'</li>';
  }).join('');
  // A marker rests on the felt in front of whoever must play; poker puts the dealer button there instead.
  const markerSeat=custom.marker!==undefined?custom.marker:custom.turn!==undefined?custom.turn:(!waiting&&g.result===null&&!state.closed?g.turn:null);
  const turn=Number.isInteger(markerSeat)?position(markerSeat):null;
  const marker=turn?'<i class="turn-chip'+(turn.onAxis?' on-axis':'')+(custom.marker!==undefined?' dealer-button':'')+'" aria-hidden="true" style="'+turn.style+'"></i>':'';
  return '<ul class="table-seats'+(total>5?' compact':'')+'" data-scroll-key="seats" aria-label="Giocatori al tavolo">'+seats+'</ul>'+spots+marker;
}
// Chips in columns of five. The last `incoming` chips are still on their way from the bank.
function chipRack(count,kind,incoming=0,land=0) {
  let index=0;
  const columns=[];
  for(let left=count;left>0;left-=5)columns.push(Math.min(5,left));
  return '<span class="chip-rack '+kind+'" aria-hidden="true"'+(incoming?' style="--land:'+land+'ms"':'')+'>'+(columns.map(size=>'<span class="chip-stack" style="--n:'+size+'">'+
    Array.from({length:size},(_,i)=>{
      const late=index>=count-incoming, k=index-(count-incoming);
      index++;
      return '<i class="chip'+(late?' incoming':'')+'" style="--i:'+i+(late?';--k:'+k:'')+'"></i>';
    }).join('')+'</span>').join('')||'<span class="chip-stack empty" style="--n:1"></span>')+'</span>';
}
const THROW=780, GRAB=1040, CHIP=620;
const tiltOf=card=>{
  let hash=7;
  for(const ch of String(card))hash=(hash*31+ch.charCodeAt(0))%997;
  return ((hash%9-4)*1.2).toFixed(1);
};
// A team's side of the felt: the cards it took and the chips for its points.
function teamZone(g,team,mine) {
  const label=state.spectator?(state.maxPlayers===4?'Prese della squadra '+(team+1):'Prese di '+escape(state.players[team]??'')):!mine?'Prese avversarie':state.maxPlayers===4?'Prese della squadra':'Le tue prese';
  const cards=g.captured?.[team]??[], sweeps=g.sweepCards?.[team]??[];
  const markers=sweeps.slice(-3).map((card,i)=>'<i style="--i:'+i+'">'+playingCard('scopa',card)+'</i>').join('');
  const gallery=cards.map(card=>'<span class="taken-face">'+scopaFace(card)+(sweeps.includes(card)?'<b>Scopa</b>':'')+'</span>').join('');
  const before=isFresh()&&fresh.prev?.id==='scopa'?fresh.prev:null;
  const roundEnded=before&&(before.round!==g.round||(before.result===null&&g.result!==null));
  const gained=roundEnded?Math.min(g.scores[team],g.points?.[team]??0):0;
  const swept=before&&!roundEnded&&g.sweeps[team]>(before.sweeps?.[team]??0)?1:0;
  return '<div class="team-zone '+(mine?'mine':'theirs')+' seat-'+team+'">'+
    '<div class="capture-stack" data-pile="'+team+'"><button class="table-pile pile-inspect" type="button" aria-label="'+label+', '+cards.length+' carte. Mostra le prese">'+
    '<span class="capture-art"><i class="pile-back scopa" '+(cards.length?'':'hidden')+'></i>'+markers+'</span><span>'+label+' <b>'+g.captureCounts[team]+'</b><small>Punti sicuri · '+(g.securedPoints?.[team]??g.sweeps[team])+'</small></span></button>'+
    '<section class="capture-preview" tabindex="0" aria-label="'+label+'"><strong>'+label+' · Scope '+g.sweeps[team]+'</strong><div>'+(gallery||'Nessuna presa')+'</div></section></div>'+
    '<div class="score-chips" data-score="'+team+'" role="img" aria-label="'+(mine?'I tuoi punti':'Punti avversari')+': '+g.scores[team]+(g.sweeps[team]?', scope in questa smazzata: '+g.sweeps[team]:'')+'">'+
    chipRack(g.scores[team],'score',gained,THROW+GRAB+280+CHIP)+(g.sweeps[team]?chipRack(g.sweeps[team],'sweep',swept,THROW+GRAB+CHIP):'')+
    '<span class="score-label"><b>'+g.scores[team]+'</b> / '+g.target+' pt'+'</span></div></div>';
}
const bankTray=()=>'<div class="bank" data-bank aria-hidden="true"><span class="seat-0">'+chipRack(4,'score')+'</span><span>'+chipRack(5,'sweep')+'</span><span class="seat-1">'+chipRack(4,'score')+'</span><small>Banco</small></div>';
function playHand(value) {
  if(!acting()||pending)return;
  if(game().id==='stoppa'){send({choice:String(Number(value)%10+1),card:Number(value)});return;}
  if(['briscola','tressette'].includes(game().id)){send({card:Number(value)});return;}
    if(game().id==='scopa') {
      selectedCard=Number(value);
      const options=game().takes[selectedCard];
      if(options.length===1)send({card:selectedCard,take:options[0]});
      else {
        render();
        openTakeChoices();
      }
    } else if(value.startsWith('W:')) {
      selectedCard=value;
      showModal('<h2>Scegli il <em>colore</em></h2><div class="promotion">'+Object.entries(unoColors).filter(([color])=>color!=='W').map(([color,name])=>'<button class="uno-active uno-'+color+'" data-uno-color="'+color+'">'+name+'</button>').join('')+'</div>');
    } else send({card:value});
  }
function scopaFace(card,inline='') {
  const face=playingCard('scopa',card,'',false,false,inline);
  return cardHints?cardCaption(face,cardFace('scopa',card).label):face;
}
// Rectangle an element would have without its tilt, so flights start and end on the card itself.
function restRect(el) {
  if(!el)return null;
  const r=el.getBoundingClientRect(), width=el.offsetWidth||r.width, height=el.offsetHeight||r.height;
  return {left:r.left+r.width/2-width/2,top:r.top+r.height/2-height/2,width,height};
}
function cardFlightScope() {
  return state&&tab==='play'&&connected?[code,state.version,scopaDeck,cardHints,chatOpen,movesOpen].join('/'):'';
}
function afterTable(scope,delay,run) {
  fx.afterMotion(delay,()=>{if(scope&&scope===cardFlightScope())run();});
}
function cardSnapshot() {
  if(!fx.lively()||document.hidden||tab!=='play')return null;
  const map=selector=>new Map(Array.from(app.querySelectorAll(selector),el=>[el.dataset.card??el.dataset.hand,restRect(el)]));
  return {faces:map('.card-center [data-card]'),hand:map('.hand [data-hand]'),
    stock:app.querySelector('[data-stock] .pile-back:not([hidden]),[data-stock] .playing-card')?.getBoundingClientRect(),
    turn:app.querySelector('.turn-chip')?.getBoundingClientRect()??null};
}
// Where seats are and which colour they wear, for hands that reach in from them.
function tableProbe(table) {
  const find=selector=>table.querySelector(selector);
  const box=el=>{
    const rect=el?.getBoundingClientRect();
    return rect?.width&&rect.height?rect:null;
  };
  const seatEl=side=>find('.seat[data-other="'+side+'"]');
  // A compact roster is a legend, not the physical location of the players.
  const felt=table.matches('.table-scopa,.table-briscola,.trick-table,.table-uno,.trad')&&box(find('.table-felt,.club-felt'));
  const total=state.maxPlayers??2;
  // Measure the complete move before inserting overlays or hiding destination cards.
  const effects=[];
  return {find,box,seatEl,
    schedule:(effect,options)=>effects.push(()=>effect(options)),
    glide(el,from,options) {
      if(!el||!from?.width)return;
      const to=box(el);
      if(to)effects.push(()=>fx.glide(el,from,{...options,to}));
    },
    start:()=>fx.playTableEffects(effects),
    seatPoint(side) {
      if(felt){
        const place=(side-state.side+total)%total;
        const {x,y}=seatPositions(total)[place];
        const dx=total===4?[0,-1,0,1][place]:x;
        const dy=total===4?[1,0,-1,0][place]:y;
        return {x:felt.left+felt.width/2+dx*Math.max(0,felt.width/2-28),
          y:felt.top+felt.height/2+dy*Math.max(0,felt.height/2-25)};
      }
      const r=box(seatEl(side)?.querySelector('.avatar'))??box(seatEl(side))??
        box(find('.club-players>span:nth-child('+(side+1)+')'))??box(find('.game-stat:nth-child('+(side%2+2)+')'));
      return r?{x:Math.min(innerWidth-32,Math.max(32,r.left+r.width/2)),y:r.top+r.height/2}:null;
    },
    seatColor(side) {
      const avatar=seatEl(side)?.querySelector('.avatar');
      return (avatar&&getComputedStyle(avatar).getPropertyValue('--seat-color').trim())||'#d9b366';
    },
    // Elements revealed when a flight lands on them.
    reveal:selectors=>()=>selectors.map(selector=>{
      const el=app.querySelector(selector);
      return el?.closest('.caption-card,.trick-card')??el;
    })};
}
// When the thrown card has landed and when a capture has left the table, for the effects that follow.
const cardTiming={landed:0,cleared:0};
function animateCards(next,transition,origins) {
  const table=app.querySelector('.card-table'), g=next.game, scope=cardFlightScope();
  if(!scope||!table)return;
  const {find,box,seatEl,seatPoint,seatColor,reveal,schedule,glide,start}=tableProbe(table);
  let sample=restRect(find('.hand .playing-card,.card-center .playing-card'))??origins.hand.values().next().value??origins.faces.values().next().value;
  if(!sample?.width) {
    const probe=document.createElement('span');
    probe.className='playing-card';
    find('.card-center .card-line').append(probe);
    sample=box(probe);
    probe.remove();
  }
  const sized=(r,scale=1)=>r?.width&&sample?{left:r.left+(r.width-sample.width*scale)/2,top:r.top+(r.height-sample.height*scale)/2,width:sample.width*scale,height:sample.height*scale}:r;
  const destinationAt=side=>{
    const point=seatPoint(side);
    return point&&sized({left:point.x-1,top:point.y-1,width:2,height:2},.24);
  };
  const stockNow=box(find('[data-stock] .pile-back:not([hidden]),[data-stock] .playing-card'));
  const stock=origins.stock?.width?origins.stock:stockNow?.width?stockNow:sized(box(find('[data-stock]')),.45);
  const center=sized(box(find('.card-center .card-line')));
  const fanBack=(side,index)=>'.seat[data-other="'+side+'"] .seat-cards .pile-back:nth-child('+index+')';
  const centerCard=card=>'.card-center [data-card="'+CSS.escape(String(card))+'"]:not(.under)';
  const back='<i class="pile-back '+(g.id==='tressette'?'scopa':g.id)+'"></i>';
  const fly=(card,options,selectors=[])=>schedule(fx.flight,{scope,back,face:card===null?back:playingCard(g.id,card),...options,arrival:reveal(selectors)});
  const indicate=(side,delay=0)=>{
    const label=seatEl(side)?.querySelector('.seat-plate')??find('.club-players>span:nth-child('+(side+1)+')');
    if(label&&fx.lively())label.animate([
      {boxShadow:'inset 0 0 0 0 transparent'},
      {boxShadow:'inset 0 0 0 2px #ffe4a0',offset:.22},
      {boxShadow:'inset 0 0 0 2px #ffe4a0',offset:.7},
      {boxShadow:'inset 0 0 0 0 transparent'}
    ],{duration:760,delay});
  };
  const {played,draws}=transition;
  let wait=0, captured=false;
  if(played) {
    const mine=played.side===next.side&&!next.spectator, face=playingCard(g.id,played.card), color=seatColor(played.side);
    const held=mine?origins.hand.get(String(played.card)):null;
    const origin=held&&g.id==='scopa'?{x:held.left+held.width/2,y:held.top+held.height*.5}:seatPoint(played.side);
    const takes=g.id==='scopa'?played.take??[]:[];
    // Leave the completed trick readable until the next lead.
    let lead=0;
    const previous=g.id==='briscola'?g.previousTrick:g.id==='tressette'?g.previous:null;
    if(previous&&g.trick.length===1&&seatPoint(previous.winner)){
      const winner=previous.winner,target=destinationAt(winner);
      if(target){
        // Finish the collecting hand's reach, pull and retreat before the winner leads.
        lead=200+300+460+220;
        indicate(winner);
        schedule(fx.grab,{scope,origin:seatPoint(winner),color:seatColor(winner),gather:200,to:target,
          items:(previous.plays??previous.trick).map(({card})=>({html:playingCard(g.id,card),from:origins.faces.get(String(card))}))});
      }
    }
    indicate(played.side,lead);
    const gone=g.id==='scopa'&&(takes.length>0||played.clear||transition.newRound);
    const landingEl=gone?null:find(centerCard(played.card));
    const beside=takes.length?origins.faces.get(String(takes[0])):null;
    // A card that takes lands beside what it takes; one that stays lands on its own place.
    const landing=landingEl?restRect(landingEl):beside?{left:beside.left+beside.width*.34,top:beside.top+beside.height*.12,width:beside.width,height:beside.height}:center;
    if(!(mine&&draggedMove)&&origin&&landing?.width) {
      schedule(fx.throwCard,{scope,origin,to:landing,face,back,flip:!mine,tilt:g.trick?0:landingEl?Number(tiltOf(played.card)):8,color,duration:THROW,delay:lead,
        arrival:reveal(landingEl?[centerCard(played.card)]:[])});
      wait=THROW+lead;
    }
    cardTiming.landed=wait;
    if(g.id==='scopa') {
      const gathers=[];
      if(takes.length)gathers.push({team:played.side%2,seat:played.side,cards:[played.card,...takes]});
      if(played.clear)gathers.push({...played.clear,seat:played.clear.team===played.side%2?played.side:(played.side+1)%next.players.length});
      for(const {team,seat,cards} of gathers) {
        const pile='[data-pile="'+team+'"]';
        schedule(fx.grab,{scope,origin:seatPoint(seat)??origin,color:seatColor(seat),delay:wait,to:destinationAt(seat)??box(find(pile)),
          items:cards.map(card=>card===played.card?{html:face,from:landing,tilt:8,late:wait>0}:{html:playingCard('scopa',card),from:origins.faces.get(String(card)),tilt:Number(tiltOf(card))}),
          arrival:reveal(cards.map(card=>pile+' .capture-art [data-card="'+card+'"]'))});
        wait+=GRAB;
        captured=true;
      }
      if(captured)afterTable(scope,wait,()=>fx.sparkle(find('[data-pile="'+gathers[0].team+'"] .capture-art'),fx.palettes.oro,8));
    }
  }
  cardTiming.cleared=wait;
  // Cards that stay on the table wait for a capture to leave, then glide to their new places.
  for(const el of table.querySelectorAll('.card-center [data-card]')) {
    const from=origins.faces.get(el.dataset.card);
    if(from&&!(played&&el.dataset.card===String(played.card)))glide(el,from,{delay:captured?wait:120});
  }
  const marker=find('.turn-chip');
  if(marker&&origins.turn)glide(marker,origins.turn,{delay:wait,duration:640});

  // Reserve all landing places synchronously, including cards late in the deal.
  const dealCount=draws.reduce((n,count)=>n+count,transition.table.length);
  const stagger=Math.min(85,Math.floor(1250/Math.max(1,dealCount)));
  let order=0;
  const deal=(card,to,flip,selectors,rest=0)=>fly(card,{from:stock,to,flip,rest,delay:wait+order++*stagger,duration:430},selectors);
  for(const card of transition.table) {
    const selector=centerCard(card);
    deal(card,restRect(find(selector)),true,[selector],Number(tiltOf(card)));
  }
  const count=draws.length;
  const first=g.id==='briscola'&&played?(g.previousTrick?.winner??0):0;
  // The dealer serves every game's opening; a UNO player who draws later reaches for the deck.
  const served=g.id!=='uno'||transition.table.length>0;
  for(let i=0;i<Math.max(...draws);i++) {
    for(let offset=0;offset<count;offset++) {
      const side=(first+offset)%count;
      if(i>=draws[side])continue;
      const endCount=g.handCounts?.[side]??(side===next.side?g.hand.length:g.opponentCount);
      const index=endCount-draws[side]+i+1;
      const mini=fanBack(side,index), masks=index<=7?[mini]:[];
      if(side===next.side&&!next.spectator) {
        const card=transition.hand[i];
        if(card===undefined)continue;
        const selector='.hand [data-hand="'+CSS.escape(String(card))+'"]';
        const destination=find(selector);
        if(g.id==='uno'&&destination){
          const hand=destination.closest('.hand'),r=destination.getBoundingClientRect(),area=hand.getBoundingClientRect();
          if(r.right>area.right||r.left<area.left)hand.scrollLeft+=r.right-area.right+6;
        }
        deal(card,restRect(destination),true,[selector]);
        continue;
      }
      const to=(g.id==='scopa'?null:destinationAt(side))??box(find(mini))??sized(box(seatEl(side)?.querySelector('.seat-cards'))??box(seatEl(side)),.32);
      if(served) {
        const publicTrump=g.id==='briscola'&&played&&!g.remaining&&stock&&side===(first+count-1)%count;
        deal(publicTrump?g.trumpCard:null,to,false,masks);
      } else if(i===0&&seatPoint(side)&&to&&stock) {
        const taken=Math.min(draws[side],4);
        schedule(fx.grab,{scope,origin:seatPoint(side),color:seatColor(side),delay:wait,gather:120,to:{...to,width:stock.width,height:stock.height,left:Math.max(14,Math.min(innerWidth-stock.width-14,to.left+to.width/2-stock.width/2)),top:to.top+to.height/2-stock.height/2},
          items:Array.from({length:taken},()=>({html:back,from:stock})),
          arrival:reveal(Array.from({length:draws[side]},(_,k)=>fanBack(side,endCount-draws[side]+k+1)))});
      }
    }
  }
  start();
}

function cardCaption(face,label,style='') {
  return '<span class="caption-card"'+(style?' style="'+style+'"':'')+'>'+face+'<small>'+label+'</small></span>';
}
function takeButtons(takes) {
  return takes.map((take,i)=>'<button type="button" class="primary" data-take="'+i+'">'+(take.length?'Prendi '+take.map(c=>cardFace('scopa',c).label).join(' + '):'Lascia sul tavolo')+'</button>').join('');
}
function restoreCardControl(selector) {
  const roomCode=code;
  // A live update can replace the original button while its dialog is open.
  const focusBack=()=>{
    if(code===roomCode&&!modal.open)app.querySelector(selector)?.focus({preventScroll:true});
  };
  const cancel=event=>{event.preventDefault();modal.close();focusBack();};
  modal.addEventListener('cancel',cancel);
  modal.addEventListener('close',()=>{
    modal.removeEventListener('cancel',cancel);
    focusBack();
  },{once:true});
}
function openTakeChoices() {
  const card=selectedCard, takes=game().takes?.[card], version=state.version;
  if(!acting()||!takes?.length)return;
  showModal('<h2>Scegli la presa</h2><p>'+cardFace('scopa',card).label+'</p><div class="take-choices">'+takeButtons(takes)+'</div>');
  restoreCardControl('[data-hand="'+card+'"]:enabled');
  modal.querySelector('.take-choices').onclick=event=>{
    const button=event.target.closest('[data-take]');
    if(!button)return;
    modal.close();
    if(acting()&&state.version===version&&selectedCard===card)send({card,take:takes[Number(button.dataset.take)]});
  };
}
function openPokerBet() {
  const version=state.version;
  if(!acting()||!Number.isInteger(game().legal?.maxRaiseTo))return;
  showModal('<h2>La tua puntata</h2>'+pokerRaiseForm(game(),raiseTo,'mobile-raise-to',state.fund));
  restoreCardControl('[data-action="choose-bet"]:enabled');
  const form=modal.querySelector('.poker-raise'), input=form.querySelector('input');
  form.onclick=event=>{
    const button=event.target.closest('[data-raise-set]');
    if(button)input.value=raiseTo=Number(button.dataset.raiseSet);
  };
  form.oninput=()=>{raiseTo=Number.isSafeInteger(input.valueAsNumber)?input.valueAsNumber:null;};
  form.onsubmit=event=>{
    event.preventDefault();
    if(!form.reportValidity())return;
    modal.close();
    if(acting()&&state.version===version)send({type:'raise',to:input.valueAsNumber});
  };
}
// Deck choice and reading aids, shown beside the turn banner.
function cardTools(g,inMenu=false) {
  if(soloId(g.id))return '';
  if(isPoker(g.id)||clubIds.includes(g.id))return '';
  const deck=traditionalGame(g.id)||g.id==='scopa'||g.id==='briscola'?'<label class="card-deck-picker">Mazzo <select id="'+(inMenu?'room-card-deck':'scopa-deck')+'">'+
    Object.entries(scopaDecks).map(([id,name])=>'<option value="'+id+'" '+(id===scopaDeck?'selected':'')+'>'+name+'</option>').join('')+'</select></label>':'';
  return '<span class="table-tools">'+deck+'<button class="outline card-help" data-action="'+(inMenu?'menu-card-hints':'card-hints')+'" title="Mostra il nome sotto ogni carta" aria-label="Nomi delle carte" aria-pressed="'+cardHints+'">'+(inMenu?'Nomi delle carte':'Aa')+'</button></span>';
}
function cardTable(g) {
  const scopa=g.id==='scopa', deckId=scopa?scopaDeck:'uno';
  const ready=deckCache.has(deckId);
  if(!ready)ensureDeck(deckId);
  const active=ready&&acting();
  const options=scopa?g.takes[selectedCard]??[]:[];
  const total=state.maxPlayers??2, mine=state.side%2, waiting=state.players.length<total;
  const stockBody='<i class="pile-back '+g.id+'" '+(g.remaining?'':'hidden')+'></i><span>Mazzo <b>'+g.remaining+'</b></span>';
  const canDraw=!scopa&&active&&!g.drawn;
  const stock=canDraw?'<button type="button" class="table-pile stock can-draw" data-stock data-action="uno-draw" aria-label="Pesca una carta dal mazzo, ne restano '+g.remaining+'">'+stockBody+'</button>':
    '<div class="table-pile stock" data-stock>'+stockBody+'</div>';
  let left, label, cards, right;
  if(scopa) {
    const progress=g.awaitingDeal?{label:'In attesa della distribuzione',detail:''}:scopaProgress(g);
    left=stock+teamZone(g,1-mine,false);
    label='<div class="scopa-progress" role="status"><strong>Mazzo '+g.round+' · '+progress.label+'</strong><span>'+
      (waiting?'Si distribuisce quando tutti hanno preso posto.':progress.detail)+'</span></div>';
    cards=g.awaitingDeal?'':g.table.map(c=>scopaFace(c,'--tilt:'+tiltOf(c)+'deg')).join('');
    right=bankTray()+teamZone(g,mine,true);
  } else {
    const tilt=card=>'--tilt:'+tiltOf(card)+'deg';
    const top=g.top?playingCard('uno',g.top,'',false,false,tilt(g.top)):'';
    left=stock;
    label='<h3 class="felt-label">'+(g.top?'Colore attivo · <b class="uno-ink uno-ink-'+escape(g.color)+'">'+unoColors[g.color]+'</b>':'In attesa della distribuzione')+'</h3>';
    cards=!g.top?'':'<span class="discard">'+(underTop&&underTop!==g.top?playingCard('uno',underTop,'',false,false,tilt(underTop),'under'):'')+
      (cardHints?cardCaption(top,unoColors[g.color]):top)+'</span>'+(g.top.startsWith('W:')?'<i class="wild-color uno-'+escape(g.color)+'" role="img" aria-label="Colore scelto: '+unoColors[g.color]+'"></i>':'');
    const reverse=g.direction===-1;
    right=total>2?'<div class="direction '+(reverse?'ccw':'cw')+'" role="img" aria-label="'+(reverse?'Giro antiorario':'Giro orario')+'"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8a24 24 0 0 1 22 14M32 56a24 24 0 0 1-22-14" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M57 9v15H42zM7 55V40h15z" fill="currentColor"/></svg><small>'+(reverse?'Giro antiorario':'Giro orario')+'</small></div>':'';
  }
  const n=g.hand.length, squeeze=Math.max(0,Math.min(22,(n-6)*4));
  return '<div class="card-table table-'+g.id+'"'+(scopa?' data-deck="'+scopaDeck+'"':' data-color="'+escape(g.color)+'"')+' data-seats="'+total+'">'+
    '<div class="table-stage"><div class="table-ring"><div class="table-rail"><div class="table-felt"><div class="felt-grid">'+
    '<div class="felt-side left">'+left+'</div><div class="card-center">'+label+'<div class="card-line" data-scroll-key="felt">'+cards+'</div></div><div class="felt-side right">'+right+'</div>'+
    '</div></div></div>'+tableSeats(g)+'</div></div>'+
    (cardHints?'<small class="card-hint">Fai clic o trascina sul tavolo. Da tastiera, premi Invio.</small>':'')+
    '<div class="card-player"'+(waiting||state.spectator?' hidden':'')+'><h3 class="sr-only">La tua mano</h3><div class="card-line hand'+(n<=12?' fan':'')+(n>6?' long-hand':'')+handSize(n)+'" data-scroll-key="hand" style="--squeeze:'+squeeze+'px;--n-half:'+((n-1)/2).toFixed(1)+'">'+g.hand.map((c,i)=>{
      const vars='--i:'+i+';--o:'+(i-(n-1)/2).toFixed(2);
      const face=playingCard(g.id,c,'data-hand="'+c+'"'+(cardHints?'':' style="'+vars+'"'),active&&(scopa||g.playable.includes(c)),selectedCard===c);
      return cardHints?cardCaption(face,scopa?cardFace(g.id,c).label:unoColors[c[0]],vars):face;
    }).join('')+'</div>'+
    '<div class="card-moves" data-hand-label="'+(n>6?n+' carte in mano · Scorri la mano':n+(n===1?' carta in mano':' carte in mano'))+'">'+(scopa?takeButtons(options)+(options.length?'<button type="button" class="primary compact-card-action" data-action="choose-take" aria-haspopup="dialog">Scegli la presa</button>':''):
    (active?'<span class="uno-draw-choice" role="status">'+(g.drawn?'Gioca la carta pescata o passa.':n+(n===1?' carta in mano':' carte in mano'))+'</span><button class="outline" data-action="'+(g.drawn?'uno-pass':'uno-draw')+'">'+(g.drawn?'Passa':'Pesca')+'</button>':''))+'</div></div></div>';
}
// ---- Poker: chips and cards in motion ----
function pokerSnapshot() {
  if(!fx.lively()||document.hidden||tab!=='play')return null;
  const box=selector=>app.querySelector(selector)?.getBoundingClientRect()??null;
  return {turn:box('.turn-chip'),pot:box('[data-pot]')};
}
function animatePoker(prev,next,origins) {
  const table=app.querySelector('.poker-table'), g=next.game, old=prev?.game, scope=cardFlightScope(), total=next.maxPlayers;
  if(!scope||!table||next.players.length<total)return;
  const {find,box,seatEl,seatPoint,seatColor,reveal,schedule,glide,start}=tableProbe(table);
  const deck=box(find('[data-stock] .pile-back')), pot=box(find('[data-pot]'))??origins.pot;
  const spot=seat=>box(find('[data-bet="'+seat+'"]'));
  const sizedLike=(target,size)=>target&&size?{left:target.left+target.width/2-size.width/2,top:target.top+target.height/2-size.height/2,width:size.width,height:size.height}:null;
  const fresh=!old||prev.players.length<total||old.round!==g.round;
  if(!fresh&&JSON.stringify(old)===JSON.stringify(g))return;
  const last=g.last;
  let wait=0;
  if(fresh&&deck) {
    // The dealer serves one card at a time around the table, starting after the button.
    const seats=Array.from({length:total},(_,i)=>(g.dealer+1+i)%total).filter(seat=>g.handCounts[seat]>0);
    const perSeat=Math.max(0,...g.handCounts), stagger=Math.min(90,Math.floor(1300/Math.max(1,seats.length*perSeat)));
    let order=0;
    for(let i=0;i<perSeat;i++) for(const seat of seats) {
      const delay=order++*stagger;
      if(seat===next.side&&!next.spectator) {
        const card=g.hand[i], selector='.hand [data-pocket-card="'+card+'"]';
        schedule(fx.flight,{scope,back:pokerBack,face:frenchCard(card),from:deck,to:restRect(find(selector)),flip:true,delay,duration:430,arrival:reveal([selector])});
      } else {
        const selector='.seat[data-other="'+seat+'"] .seat-cards .pile-back:nth-child('+(i+1)+')';
        schedule(fx.flight,{scope,back:pokerBack,face:pokerBack,from:deck,to:box(find(selector))??sizedLike(box(seatEl(seat)),deck),delay,duration:430,rise:12,arrival:reveal([selector])});
      }
    }
    wait=order*stagger+430;
    // Antes and blinds go in once the cards are down.
    g.contributions.forEach((amount,seat)=>{
      if(amount>0&&seatPoint(seat))schedule(fx.pushChips,{scope,size:18,origin:seatPoint(seat),to:g.bets[seat]>0?spot(seat)??pot:pot,colors:chipColors(amount,4),color:seatColor(seat),delay:wait,
        arrival:reveal(g.bets[seat]>0?['[data-bet="'+seat+'"]']:[])});
    });
  } else if(last&&Number.isInteger(last.side)&&seatPoint(last.side)) {
    const seat=last.side, origin=seatPoint(seat), color=seatColor(seat);
    const middle=pot?{x:pot.left+pot.width/2,y:pot.top+pot.height/2}:origin;
    if(last.type==='fold'||(last.type==='draw'&&last.count>0)) {
      // Cards a player gives up are tossed face down towards the deck.
      const muck=sizedLike(deck??pot,deck??{width:40,height:56});
      const thrown=last.type==='fold'?Math.min(2,old.handCounts[seat]||2):Math.min(3,last.count);
      for(let i=0;i<thrown;i++)schedule(fx.throwCard,{scope,origin,to:muck,face:pokerBack,color,fade:true,tilt:(i-1)*22,delay:i*110,duration:THROW});
      wait=THROW+thrown*110;
    } else if(last.type==='check') {
      schedule(fx.knock,{scope,origin,toward:middle,color});
      wait=420;
    } else if(last.type==='call'||last.type==='raise') {
      const added=g.contributions[seat]-old.contributions[seat];
      schedule(fx.pushChips,{scope,size:18,origin,to:spot(seat)??pot,colors:chipColors(added),color,arrival:reveal(g.bets[seat]>0?['[data-bet="'+seat+'"]']:[])});
      wait=620;
    }
    // A closed betting round sends every bet to the pot.
    if(old.bets.some(Boolean)&&g.bets.every(bet=>bet===0)&&pot) {
      old.bets.forEach((bet,other)=>{
        const amount=bet+(other===seat?g.contributions[seat]-old.contributions[seat]:0);
        if(amount>0&&spot(other))schedule(fx.chipFly,{scope,size:18,low:true,from:spot(other),to:pot,colors:chipColors(amount,3),delay:wait,duration:CHIP,stagger:60});
      });
      wait+=CHIP+200;
    }
    // New community cards are turned one after the other.
    g.board.filter(card=>!old.board.includes(card)).forEach((card,i)=>{
      const selector='[data-board-card="'+card+'"]';
      if(deck)schedule(fx.flight,{scope,back:pokerBack,face:frenchCard(card),from:deck,to:restRect(find(selector)),flip:true,delay:wait+i*170,duration:460,arrival:reveal([selector])});
    });
    // Whoever changed cards is served the replacements from the deck.
    if(last.type==='draw'&&last.count>0&&deck) {
      const fresh=seat===next.side&&!next.spectator?g.hand.filter(card=>!old.hand.includes(card)):Array(last.count).fill(null);
      fresh.forEach((card,i)=>{
        const selector=card?'.hand [data-pocket-card="'+card+'"]':'.seat[data-other="'+seat+'"] .seat-cards .pile-back:nth-child('+(g.handCounts[seat]-i)+')';
        const to=card?restRect(find(selector)):box(find(selector));
        schedule(fx.flight,{scope,back:pokerBack,face:card?frenchCard(card):pokerBack,from:deck,to,flip:!!card,delay:wait+i*130,duration:430,rise:card?undefined:12,arrival:reveal([selector])});
      });
      wait+=fresh.length*130+430;
    }
    // The pot is pushed to whoever won it.
    if(old.phase!=='complete'&&g.phase==='complete'&&g.showdown&&origins.pot) g.showdown.payouts.forEach((amount,winner)=>{
      const stack=box(find('[data-stack="'+winner+'"]'))??box(seatEl(winner));
      if(amount>0&&stack) {
        schedule(fx.chipFly,{scope,size:18,low:true,from:origins.pot,to:stack,colors:chipColors(amount,6),delay:wait+500,duration:CHIP+120,stagger:70});
        afterTable(scope,wait+500+CHIP,()=>{fx.sparkle(seatEl(winner)?.querySelector('.avatar'),fx.palettes.oro,18);fx.flash(seatEl(winner),'fx-join',900);});
      }
    });
  }
  const marker=find('.turn-chip');
  if(marker&&origins.turn)glide(marker,origins.turn,{delay:wait,duration:640});
  start();
}
function strategyBoard(g) {
  const active=acting();
  const newest=isFresh();
  if(g.id==='go') {
    const files='ABCDEFGHJ', ranks='987654321', moves=g.moves?new Set(g.moves):null, stars=new Set([20,24,40,56,60]);
    const stones=g.board.map((v,i)=>{
      const legal=active&&!v&&(moves?.has(i)??true);
      const content=v?'<span class="disc p'+v+'"></span>':legal&&moves?'<span class="chess-target" aria-hidden="true"></span>':'';
      const classes=[g.last?.at===i?'last':'',newest&&g.last?.at===i?'animate':'',stars.has(i)?'hoshi':''].join(' ');
      return cell(content,classes,'data-go="'+i+'"',files[i%9]+ranks[Math.floor(i/9)]+(v?' occupato':''),legal);
    }).join('');
    return boardRuler('<div class="board go">'+stones+'</div>',files,ranks)+
      '<div class="strategy-actions"><span>'+(g.scores?'Punteggio finale · Nero '+g.scores[0]+' · Bianco '+String(g.scores[1]).replace('.',',')+' (con 7,5 di komi)':(g.last?.pass?'Ultima mossa: passaggio · ':'')+'Il Bianco riceve 7,5 punti di komi')+'</span>'+(!state.spectator&&g.result===null?'<button class="outline" data-action="go-pass" '+(active?'':'disabled')+'>Passa</button>':'')+'</div>';
  }
  if(g.id==='nim')return '<div class="nim-board">'+g.piles.map((n,i)=>'<div class="nim-row" data-row="'+i+'"><strong>Fila '+(i+1)+'</strong>'+Array.from({length:n},(_,k)=>cell('','','data-nim="'+i+':'+(n-k)+'"','Togli '+(n-k)+' dalla fila '+(i+1),active)).join('')+'</div>').join('')+'</div><div class="strategy-actions">Restano <strong>'+g.piles.reduce((a,b)=>a+b,0)+'</strong> gettoni · chi prende l’ultimo vince</div>';
  if(g.id==='dots') {
    const grid=Array.from({length:49},(_,i)=>{
      const r=i/7|0,c=i%7;
      if(r%2===0&&c%2===0)return '<span class="point"></span>';
      if(r%2&&c%2)return '<span class="box claimed-'+g.boxes[(r>>1)*3+(c>>1)]+'" data-box="'+((r>>1)*3+(c>>1))+'"></span>';
      const edge=r%2?12+(r>>1)*4+(c>>1):(r>>1)*3+(c>>1);
      return cell('',(r%2?'vertical ':'horizontal ')+'claimed-'+g.edges[edge]+(newest&&g.last?.edge===edge?' animate':''),'data-edge="'+edge+'"','Lato '+(edge+1),active&&!g.edges[edge]);
    }).join('');
    return '<div class="dots-board">'+grid+'</div><div class="strategy-actions">Viola '+(g.counts?.[0]??0)+' · Blu '+(g.counts?.[1]??0)+'</div>';
  }
  const chosen=prefix[0];
  const possible=g.moves.filter(m=>m.from===chosen);
  const points=[...Array.from({length:12},(_,i)=>12+i),...Array.from({length:12},(_,i)=>11-i)];
  const buttonAt=i=>{
    const v=g.points[i], piece=v>0?'light':'dark', count=Math.abs(v);
    const options=g.moves.some(m=>m.from===i)||(chosen!==undefined&&possible.some(m=>m.to===i));
    const stack=v?'<span class="bg-stack" aria-hidden="true">'+('<i class="checker '+piece+'"></i>').repeat(Math.min(count,5))+(count>5?'<b>'+count+'</b>':'')+'</span>':'';
    return cell('<small>'+(i+1)+'</small>'+stack,
      chosen===i?'selected':possible.some(m=>m.to===i)?'move-option':'','data-bg="'+i+'"','Punta '+(i+1)+(v?' · '+count+' pedine '+(v>0?'chiare':'scure'):''),active&&options);
  };
  const dice=g.dice.length?'<span class="dice" aria-label="Dadi '+g.dice.join(' e ')+'">'+g.dice.map(v=>'<i class="die" aria-hidden="true">'+pips(v)+'</i>').join('')+'</span>':'<strong>Dadi —</strong>';
  return '<div class="bg-board">'+points.map(buttonAt).join('')+'</div><div class="strategy-actions bg-actions"><span class="bg-dice">'+dice+'</span><span>Uscite '+g.off[state.side]+'–'+g.off[1-state.side]+'</span>'+
    '<button class="outline" data-bg="bar" '+(active&&g.moves.some(m=>m.from==='bar')?'':'disabled')+'>Barra '+g.bar[state.side]+'</button>'+
    '<span class="bg-command">'+(active&&g.dice.length===0?'<button class="primary" data-action="bg-roll">Lancia dadi</button>':'')+
    (active&&g.dice.length&&!g.moves.length?'<button class="outline" data-action="bg-pass">Passa</button>':'')+
    (active&&possible.some(m=>m.to==='off')?'<button class="primary" data-bg="off">Porta fuori</button>':'')+'</span></div>';
}
let chatPainted=-1;
function chatMessages() {
  const cursor=chatCursor(code), since=chatPainted;
  chatPainted=Math.max(chatPainted,state.chatVersion??state.chat?.length??0);
  return chatEntries(state).map(m=>{
    const replaced=m.author&&m.author!==state.players[m.side];
    const author=replaced?'<s class="former-nickname">'+displayNickname(m.author,m.authorMarkup)+'</s> ':'';
    const body=renderChatMessage(m);
    return '<li class="'+(m.side===state.side&&!state.spectator?'mine':m.sequence>cursor?'unread-message':'')+(since>=0&&m.sequence>since?' fresh':'')+'"><strong class="chat-author">'+author+displayNickname(state.players[m.side],state.playerMarkup?.[m.side])+'</strong><p>'+body+'</p></li>';
  }).join('')||'<li class="chat-empty"><strong>Nessun messaggio</strong>Scrivi il primo: puoi usare grassetto, colori ed emoji.</li>';
}
const displayNickname=(name,markup)=>markup?parseChat(markup).html:escape(name);
// Live figure for a seat chip; in chess also the pieces that seat has captured.
function chipStat(s,seat) {
  const text=seatStat(s,seat);
  const taken=s.game.id==='chess'?chessMaterial(s.game.board).captured[seat]:[];
  if(!text&&!taken.length)return '';
  const label=taken.length?'Catturati: '+taken.map(p=>pieceLabel[p.toLowerCase()]).join(', '):'';
  return '<span class="stat">'+(taken.length?'<span class="taken '+(seat===0?'black':'white')+'" role="img" aria-label="'+escape(label)+'">'+taken.map(pieceHtml).join('')+'</span>':'')+(text?'<b>'+escape(text)+'</b>':'')+'</span>';
}
const initial=(name,markup)=>escape(Array.from(((markup?parseChat(markup).text:name)??'').trim())[0]?.toLocaleUpperCase('it')??'?');
function chatPanel() {
  const disabled=state.closed||state.players.length<2?'disabled':'';
  const head='<section class="chat-panel" id="chat-panel" aria-labelledby="chat-title"><div class="chat-head"><h2 id="chat-title">Chat</h2><button class="link panel-close" data-action="chat" aria-label="Chiudi la chat">'+icon('close')+'</button></div><ol id="chat-messages" class="chat-messages" role="log" aria-live="polite">'+chatMessages()+'</ol>';
  if(state.spectator)return head+'<p class="chat-readonly">Chi guarda legge la chat ma non scrive.</p></section>';
  return head+'<form id="chat-form"><fieldset '+disabled+'><details class="chat-tools"><summary>Formattazione ed emoji</summary>'+editorTools()+'</details><div class="composer-row">'+editorField({id:'chat-input',label:'Messaggio',value:chatDraft,limit:280,maxlength:1600,placeholder:'Scrivi un messaggio',multiline:true,disabled:Boolean(disabled)})+'<button type="submit" class="primary chat-send" aria-label="Invia messaggio" title="Invia messaggio">'+icon('send')+'</button></div>'+editorPreview(chatDraft,280)+'</fieldset></form></section>';
}
function paintChat() {
  const messages=document.querySelector('#chat-messages');
  if(messages) {
    const atEnd=messages.scrollHeight-messages.scrollTop-messages.clientHeight<45;
    messages.innerHTML=chatMessages();
    if(atEnd)messages.scrollTop=messages.scrollHeight;
  }
  const indicator=document.querySelector('#chat-toggle');
  markChatRead();
  if(indicator)indicator.innerHTML=chatLabel(state);
  syncRoomMenuBadge();
}
function moveCell(entry,chess) {
  if(!entry)return '—';
  const san=escape(entry.san);
  if(!chess||!entry.san.includes('x'))return san;
  const captured=entry.captured;
  if(!captured)return '<span title="Pezzo catturato non registrato">'+san+'</span>';
  const label='Pezzo catturato: '+chessPieceLabel(captured);
  return '<span class="chess-capture-move">'+san+
    '<span class="chess-move-capture" role="img" title="'+label+'" aria-label="'+label+'">'+pieceHtml(captured)+'</span></span>';
}
function movePanel(g) {
  const chess=g.id==='chess';
  const rows=new Map();
  for(const entry of g.history??[]) {
    const {ply}=entry;
    const number=Math.ceil(ply/2);
    if(!rows.has(number))rows.set(number,[]);
    rows.get(number)[(ply-1)%2]=entry;
  }
  const last=g.id==='chess'?lastChessMove(g):null;
  const empty=last?'<p class="move-empty">Ultima mossa disponibile: <strong>'+escape(last)+'</strong></p>':'';
  const hint=!Array.isArray(g.history)?'Riavvia node dev.mjs dalla cartella aggiornata per registrare le prossime mosse.':
    last?'La cronologia completa non è disponibile per le mosse precedenti all’aggiornamento.':'Le mosse registrate compariranno qui.';
  return '<section class="move-panel" id="move-panel" aria-labelledby="moves-title"><div class="chat-head"><h2 id="moves-title">Mosse</h2><button class="link panel-close" data-action="moves" aria-label="Chiudi cronologia">'+icon('close')+'</button></div>'+
    (rows.size?'<div class="move-list'+(chess?' chess-moves':'')+'"><table><thead><tr><th scope="col">N.</th><th scope="col">Bianco</th><th scope="col">Nero</th></tr></thead><tbody>'+
    Array.from(rows,([n,[white,black]])=>'<tr><th scope="row">'+n+'</th><td>'+moveCell(white,chess)+'</td><td>'+moveCell(black,chess)+'</td></tr>').join('')+
    '</tbody></table></div><button class="outline move-copy" type="button" data-action="copy-moves">'+icon('copy')+'Copia mosse</button>':empty+'<p class="move-empty">'+hint+'</p>')+'</section>';
}
function gameTable(g) {
  if(soloId(g.id)){
    if(g.deck==='italiano')ensureDeck(scopaDeck);
    return solitaire(g,playingCard);
  }
  if(traditionalGame(g.id)){
    ensureDeck(scopaDeck);
    return traditionalTable(state,{escape,active:acting(),playingCard,cardHints,cardFace});
  }
  if(['volti','intrecci'].includes(g.id))return salonTable(g,state.side,acting());
  if(clubIds.includes(g.id)){
    if(g.id==='tressette')ensureDeck(scopaDeck);
    return clubTable(state,{escape,active:acting(),playingCard,selection,groups});
  }
  if(g.id==='memory'){
    warmMemoryFigures();
    return memoryTable(state,{active:acting(),escape,figures:memoryFigures,cardHints});
  }
  if(g.id==='briscola') {
    ensureDeck(scopaDeck);
    return renderBriscola(g,{...state,deck:scopaDeck,cardHints,active:acting()&&deckCache.has(scopaDeck),playingCard,tableSeats,tiltOf,watching:state.spectator===true});
  }
  if(isPoker(g.id)) {
    const key=[code,g.round,g.phase,g.turn,g.bets.join('-')].join('/');
    if(pokerDraftKey!==key) {discards.clear();raiseTo=null;pokerDraftKey=key;}
    return pokerTable(state,{active:acting(),escape,selected:discards,raiseTo,tableSeats});
  }
  if(g.id==='scopa'||g.id==='uno')return cardTable(g);
  if(g.id==='naval')return naval(g);
  if(['go','dots','nim','backgammon'].includes(g.id))return strategyBoard(g);
  return checker(g);
}
// Marks a seat played by the computer, unless its name already says so.
const botTag=(s,seat)=>s.bots?.[seat]&&s.players[seat]!=='Computer'?' <span class="bot-tag" title="Giocatore al computer">computer</span>':'';
function waitingRoom(s,free,disabled,invite) {
  const host=!s.spectator&&s.side===0;
  const teams=isTeamRoom(s);
  const places=s.places??s.players.map((_,i)=>i);
  const rows=Array.from({length:s.maxPlayers},(_,place)=>{
    const i=places.indexOf(place), vacant=i<0, pc=s.bots[i];
    const label='Posto '+(place+1)+(teams?' · Squadra '+(place%2+1):'');
    const name=vacant?'Libero':escape(s.players[i])+(i===s.side&&!s.spectator?' (tu)':'');
    const control=host&&(vacant||pc)?'<button class="outline" data-computer="'+place+'" '+disabled+
      ' aria-label="'+(pc?'Libera il posto ':'Assegna al computer il posto ')+(place+1)+'">'+(pc?'Libera':free===1?'Avvia con PC':'Aggiungi PC')+'</button>':'';
    return '<li class="'+(vacant?'empty':pc?'cpu':'human')+'"><span><small>'+label+(pc?' · PC':'')+'</small><b>'+name+'</b></span>'+control+'</li>';
  }).join('');
  return '<section class="waiting" aria-labelledby="waiting-title">'+
    '<div class="waiting-lights" aria-hidden="true"><i></i><i></i><i></i></div>'+
    '<h2 id="waiting-title">In attesa di giocatori</h2><p role="status">'+s.players.length+' di '+s.maxPlayers+
    ' posti occupati'+((s.game.id==='scopa'||s.game.id==='burraco'&&s.game.target)?' · Si gioca a '+s.game.target+' punti':'')+' · Si parte a tavolo completo</p><div class="waiting-tools">'+fundButton(s)+invite+
    (host&&free>1?'<button class="outline" data-computer="all" '+disabled+'>Completa con '+free+' PC</button>':'')+
    '</div><ol>'+rows+'</ol>'+(pending&&!busy?'<button class="primary" data-action="retry">Riprova</button>':'')+'</section>';
}
function room() {
  const s=state,g=s.game,meta=catalog[g.id], [tone,wording]=banner(s);
  const hasMoveHistory=g.id==='chess'||g.id==='dama';
  const showMoves=hasMoveHistory&&(mobileRoom.matches?mobileMovesOpen&&!chatOpen:movesOpen)&&tab==='play';
  const dock=showMoves||chatOpen;
  const pass=g.id!=='reversi'||g.last?.pass===undefined?'':'<p class="subnote">'+escape(s.players[g.last.pass])+' passa il turno. Nessuna mossa valida.</p>';
  const disabled=!connected||pending?'disabled':'';
  const closure=s.closed?'<div class="closure-notice" role="status">Partita chiusa <a href="/?vista=partite">Torna alle partite in corso</a></div>':
    s.closeRequest==null?'':s.spectator?'<div class="closure-notice" role="status">'+escape(s.players[s.closeRequest])+' chiede di chiudere la partita.</div>':s.closeRequest===s.side?
    '<div class="closure-notice" role="status">Richiesta di chiusura inviata. In attesa di risposta.</div>':
    '<div class="closure-notice"><span role="status">'+escape(s.players[s.closeRequest])+' chiede di chiudere la partita.</span><div><button class="outline" data-action="decline-close" '+disabled+'>Rifiuta</button><button class="primary" data-action="accept-close" '+disabled+'>Accetta</button></div></div>';
  const capacity=s.maxPlayers??2;
  const free=capacity-s.players.length;
  const asked=s.rematch??[];
  const others=asked.filter(i=>i!==s.side).map(i=>s.players[i]);
  const humans=(s.bots??[]).filter(bot=>!bot).length, alone=humans===1;
  const again=capacity===1||g.result===null||s.closed||s.spectator||!Array.isArray(s.rematch)?'':asked.includes(s.side)?
    '<div class="closure-notice rematch" role="status">Rivincita richiesta. In attesa '+(capacity>2?'degli altri giocatori ('+asked.length+' di '+humans+').':'dell’avversario.')+'</div>':
    '<div class="closure-notice rematch"><span role="status">'+(others.length?escape(others.join(', '))+(others.length>1?' vogliono':' vuole')+' la rivincita.':alone?'Partita conclusa. Vuoi la rivincita contro il computer?':'Partita conclusa. Volete giocare ancora?')+'</span><div><button class="primary" data-action="rematch" '+disabled+'>'+icon('redo')+'Rivincita</button></div></div>';
  const canInvite=free>0&&!s.spectator&&!s.closed&&g.result===null&&s.closeRequest==null;
  const invite=canInvite?'<button class="primary room-invite" data-action="invite" aria-label="Invita giocatori: copia il link della partita">'+icon('link')+'Invita giocatori</button>':'';
  const cards=gameType(g.id)==='cards';
  // In two-player board games the opponent sits across the board and you sit below it.
  const around=!cards&&!['naval','volti','intrecci'].includes(g.id)&&capacity===2;
  const canSelect=['chess','dama','backgammon'].includes(g.id)&&!s.spectator&&!s.closed&&g.result===null;
  const actions='<div class="match-actions">'+(g.canDraw&&acting()?'<button class="outline" data-action="draw">'+icon('draw')+'Richiedi patta</button>':'')+
    (pending&&!busy?'<button class="primary" data-action="retry">'+icon('redo')+'Recupera mossa</button>':'')+
    (canSelect?'<button class="link cancel-selection" data-action="cancel" '+(prefix.length?'':'disabled')+'>Annulla selezione</button>':'')+'</div>';
  const plate=i=>{
    const seated=i<s.players.length;
    return '<div class="player'+(seatHasTurn(s,i)?' current':'')+(seated?'':' vacant')+'" data-seat="'+i+'"><span class="avatar seat-'+i+'" aria-hidden="true">'+(seated?initial(s.players[i],s.playerMarkup?.[i]):'+')+'<i class="turn-ring"></i></span><span><strong title="'+escape(s.players[i]??'Posto libero')+'">'+displayNickname(s.players[i]??'Posto libero',s.playerMarkup?.[i])+(i===s.side&&!s.spectator?' (tu)':'')+botTag(s,i)+'</strong><small>'+(s.maxPlayers>2?(g.id==='scopa'?'Squadra '+(i%2+1):'Posto '+(i+1)):meta.players[i])+'</small></span>'+(seated?chipStat(s,i):'')+'</div>';
  };
  const waiting=free>0&&!s.closed;
  const board=tab!=='play'||waiting?'':gameTable(g);
  return '<div id="room-commands" class="room-title phase-header'+(capacity===1?' solo-room':'')+'"><div class="room-identity"><div class="room-heading"><span class="room-thumbnail '+meta.color+'" aria-hidden="true"><span>'+art(g.id)+'</span></span><div><h1>'+gameTitle(g.id,capacity,g.variant)+'</h1>'+
    '<div class="room-byline">'+(s.office?officeLabel(s.office)+' · ':'')+(s.roomName?'<strong>'+escape(s.roomName)+'</strong>':'')+(capacity===1?'<span>Solitario</span>':'<span>'+s.players.length+' / '+capacity+' giocatori</span>')+
    (s.level!=null&&s.bots?.some(Boolean)?'<span>Computer · livello '+['facile','normale','difficile'][s.level]+'</span>':'')+(s.spectator?'<span class="watching-pill">'+icon('eye')+'Stai guardando</span>':'')+
    (canInvite?'<span>'+free+(free===1?' posto libero':' posti liberi')+'</span>':'')+'</div></div></div>'+(tab==='rules'?invite:'')+'</div>'+
    '<div class="room-tools"><div class="tabs" role="tablist" aria-label="Partita e regole"><button id="tab-play" role="tab" aria-controls="tabpanel" aria-selected="'+(tab==='play')+'" tabindex="'+(tab==='play'?0:-1)+'" data-tab="play">'+icon('board')+'Partita</button><button id="tab-rules" role="tab" aria-controls="tabpanel" aria-selected="'+(tab==='rules')+'" tabindex="'+(tab==='rules'?0:-1)+'" data-tab="rules">'+icon('book')+'Regole</button></div>'+
    '<div class="room-actions" role="group" aria-label="Comandi della partita">'+
    (hasMoveHistory?'<button class="outline" data-action="moves" aria-expanded="'+showMoves+'">'+icon('history')+'Mosse</button>':'')+
    (capacity===1?'':'<button class="outline" id="chat-toggle" data-action="chat" aria-expanded="'+chatOpen+'">'+chatLabel(s)+'</button>')+
    (!s.closed&&capacity>1?'<button class="outline watch-link" data-action="watch-link" aria-label="Copia il link per chi vuole solo guardare" title="Copia il link per chi vuole solo guardare">'+icon('eye')+'<span>Spettatori</span></button>':'')+
    (!s.closed&&!s.spectator&&g.result===null&&s.closeRequest==null?'<button class="link close-game" data-action="close-game" aria-label="Chiudi partita" title="Chiudi partita" '+disabled+'>'+icon('close')+'<span>Chiudi partita</span></button>':'')+'</div></div>'+
    (mobileRoom.matches?commands(s):'')+'<nav class="compact-room-settings" aria-label="Navigazione e preferenze"><button class="outline" data-action="profile">'+icon('profile')+'Profilo</button><button class="outline" data-action="room-effects" aria-pressed="'+(fx.motionLevel()==='full')+'" '+(fx.systemReduced()?'disabled title="Movimento ridotto dalle impostazioni di sistema"':'')+'><span aria-hidden="true">✦</span> Effetti visivi</button>'+(cards&&capacity>1&&g.id!=='memory'?cardTools(g,true):'')+'</nav></div>'+
    closure+again+'<div class="room-layout'+(dock?' has-dock':'')+(tab==='play'&&!s.spectator&&seatHasTurn(s,s.side)&&!pending?' your-turn':'')+'">'+
    '<div id="tabpanel" role="tabpanel" aria-labelledby="tab-'+tab+'"'+(mobileRoom.matches&&dock?' inert':'')+'>'+(tab==='rules'?rules(g.id,tabChanged):waiting?waitingRoom(s,free,disabled,invite):
    '<div class="match" data-game-id="'+g.id+'"'+(elapsedStyle()?' style="'+elapsedStyle()+'"':'')+'>'+
    '<div class="banner-row"><div class="banner '+tone+'" role="status"><i></i>'+bannerText(s,tone,wording)+'</div>'+fundButton(s)+(cards&&capacity>1&&g.id!=='memory'?'<button class="outline quick-info" data-summary aria-haspopup="dialog">Dettagli</button>':'')+(g.id==='chess'?chessStyleButton(s,connected):cards&&g.id!=='memory'?cardTools(g):'')+'</div>'+
    pass+turnNotes(s,acting()).map(note=>'<p class="subnote turn-note" role="status">'+escape(note)+'</p>').join('')+
    (cards?board:around?'<div class="duel"><div class="players top">'+plate(1-s.side)+'</div><div class="duel-board">'+board+'</div><div class="players bottom">'+plate(s.side)+'</div>'+actions+'</div>':
      '<div class="players">'+Array.from({length:capacity},(_,i)=>plate(i)).join('')+'</div>'+board)+
    (around?'':actions)+'</div>')+'</div>'+
    (dock?'<aside class="side-dock" aria-label="'+(showMoves&&chatOpen?'Mosse e chat':showMoves?'Mosse':'Chat')+'"><div class="dock-inner">'+(showMoves?movePanel(g):'')+(chatOpen?chatPanel():'')+'</div></aside>':'')+'</div>';
}
let paintedRoom=null, arrivedAt=0;
let paintedView=null;
let memoryMatch=null, memoryVersion=null;
const baseTitle=document.title;
function updateTitle() {
  document.body.classList.toggle('in-room',Boolean(state));
  const menuMarkup=commands(state);
  if(filePanel.dataset.markup!==menuMarkup){
    filePanel.innerHTML=menuMarkup;
    filePanel.dataset.markup=menuMarkup;
  }
  if(!state){document.title=baseTitle;setRoomMenu(false);return;}
  const [tone,wording]=banner(state), name=state.game.id==='scopa'&&state.maxPlayers===4?'Scopone scientifico':catalog[state.game.id].name;
  const shortName=state.game.id==='texas-holdem'?'Texas Hold’em':name==='Scopone scientifico'?'Scopone':name;
  if(compactRoomTitle.textContent!==shortName){
    compactRoomTitle.textContent=shortName;
    compactRoomTitle.title=name;
  }
  syncOverlayViewport();
  syncRoomMenuBadge();
  document.title=(tone==='green'?'● ':'')+wording+' · '+name+' — Tavolo';
}
function render() {
  cardsUI.hide();
  closeTableMenu();
  cancelCardGesture();
  clearBoardDrag();
  const focused=document.activeElement;
  const toolsOpen=app.querySelector('.chat-tools')?.open;
  const previousMenu=document.body.classList.contains('room-menu-open')?app.querySelector('#room-commands'):null;
  const menuScroll=previousMenu?.scrollTop??0;
  const view=state?code+'/'+tab:null;
  const sameView=view!==null&&paintedView===view;
  const starting=app.querySelector('.waiting')&&state?.players.length===state?.maxPlayers;
  const scrollYBefore=sameView&&!starting?window.scrollY:0;
  const meldScroll=sameView?app.querySelector('.meld-rack')?.scrollTop:0;
  const handScroll=sameView?app.querySelector('.meld-hand')?.scrollTop:0;
  const stripOffsets=new Map();
  if(sameView)for(const strip of app.querySelectorAll('[data-scroll-key]')){
    if(strip.scrollLeft)stripOffsets.set(strip.dataset.scrollKey,strip.scrollLeft);
  }
  const previousMoves=sameView&&app.querySelector('.move-list');
  const moveOffset=previousMoves&&previousMoves.scrollHeight-previousMoves.scrollTop-previousMoves.clientHeight>8?previousMoves.scrollTop:null;
  const previousLog=document.querySelector('#chat-messages');
  const chatScroll=previousLog?.scrollTop??0;
  const chatAtEnd=!previousLog||previousLog.scrollHeight-chatScroll-previousLog.clientHeight<40;
  const deckFocused=['scopa-deck','room-card-deck'].includes(focused?.id)?focused.id:null;
  const chatFocused=focused?.id==='chat-input', cursor=chatFocused?focused.selectionStart:null;
  const richFocused=focused?.id==='chat-input-rich', richAt=richFocused?rich.getOffsets(focused):null;
  const inDock=Boolean(focused?.closest('.side-dock'));
  const focusData=focused?.closest('#app')&&Object.entries(focused.dataset).find(([key])=>['tab','cell','pick','club','computer','action','naval','discard','poker','hand','memory','seatInfo','edge','nim','go','bg'].includes(key));
  const entry=restoring?'<section class="entry"><h1>Caricamento partita…</h1></section>':
    expired?'<section class="entry"><h1>Partita non disponibile</h1><p>La partita potrebbe essere scaduta o il server locale potrebbe essere stato riavviato.</p><a class="primary" href="/">Torna alla Home</a></section>':
    restoreError?'<section class="entry"><h1>Connessione interrotta</h1><p>'+restoreError+'</p><button class="primary" data-action="restore">Riprova</button></section>':
    '<section class="entry"><h1>Entra nella partita.</h1><p>Scegli un nome per partecipare o guarda il tavolo.</p><div class="entry-actions"><button class="primary" data-action="enter">Scegli il nickname</button><button class="outline" data-action="watch">'+icon('eye')+'Guarda soltanto</button></div></section>';
  if(state&&paintedRoom!==code){paintedRoom=code;arrivedAt=performance.now();}
  const arriving=Boolean(state)&&fx.lively()&&performance.now()-arrivedAt<1100;
  app.classList.toggle('arrive',arriving);
  app.style.setProperty('--arrive-elapsed',arriving?'-'+Math.round(performance.now()-arrivedAt)+'ms':'0ms');
  const match=state?.game.id==='memory'&&tab==='play'?code+'/'+state.games:null;
  const previousMemory=match&&memoryMatch===match?app.querySelector('.memory-table'):null;
  app.innerHTML=state?room():code?entry:lobby();
  if(!state&&!code)officeUI.refresh();
  if(state?.office)sessionStorage.setItem('office',state.office);
  paintedView=view;
  const fresh=previousMemory&&app.querySelector('.memory-table');
  if(fresh){
    patchMemoryTable(previousMemory,fresh,{animate:fx.lively()&&!document.hidden&&isFresh()&&state.version===memoryVersion+1});
    fresh.replaceWith(previousMemory);
  }
  memoryMatch=match;
  memoryVersion=state?.version;
  app.classList.toggle('awaiting-players',!!state&&state.players.length<(state.maxPlayers??2));
  fx.syncCardFlights(cardFlightScope());
  fx.syncAnnouncements(code,state,tab);
  updateTitle();
  const again=app.querySelector('.rematch');
  if(again)app.querySelector('.meld-hand + .club-actions,.table-uno .card-moves,.table-briscola .hand,.trick-table .hand,.trad-actions')?.append(again);
  if(state&&!soloId(state.game.id))cardsUI.measure();
  const sol=app.querySelector('.solo');
  if(sol&&state.closed)sol.querySelectorAll('button').forEach(b=>b.disabled=true);
  else if(sol)bindSolo(sol,state.game,()=>connected&&!pending&&!state.closed&&!state.spectator,send,reset=>setupSolo(state.game,modal,showModal,send,reset));
  
  if(!state&&!code)filterCatalog();
  if(state&&chatOpen&&!document.hidden){
    markChatRead();
    document.querySelector('#chat-toggle').innerHTML=chatLabel(state);
  }
  if(sameView&&toolsOpen&&app.querySelector('.chat-tools'))app.querySelector('.chat-tools').open=true;
  const nextLog=document.querySelector('#chat-messages');
  if(nextLog)nextLog.scrollTop=chatAtEnd?nextLog.scrollHeight:chatScroll;
  const moveList=document.querySelector('.move-list');
  if(moveList)moveList.scrollTop=moveOffset??moveList.scrollHeight;
  joinButton.hidden=!!state;
  paintRooms();
  if(focusData) {
    const [key,value]=focusData;
    const scope=inDock?app.querySelector('.side-dock'):app;
    const button=scope&&Array.from(scope.querySelectorAll('button')).find(el=>el.dataset[key]===value);
    button?.focus({preventScroll:true});
  }
  if(chatFocused) {
    const input=document.querySelector('#chat-input');
    input?.focus({preventScroll:true});
    input?.setSelectionRange(cursor,cursor);
  }
  if(richFocused) {
    const box=document.querySelector('#chat-input-rich');
    if(box&&!box.hidden) {
      box.focus({preventScroll:true});
      if(richAt)rich.setOffsets(box,richAt.start,richAt.end);else rich.caretToEnd(box);
    }
  }
  if(anchor!==null&&app.querySelector('.navy-setup'))preview(null);
  if(deckFocused)document.getElementById(deckFocused)?.focus({preventScroll:true});
  if(previousMenu){
    const menu=app.querySelector('#room-commands');
    if(menu&&previousMenu.contains(focused)&&document.activeElement===document.body){
      (focused.matches('a')?menu.querySelector('.compact-room-settings a'):roomMenuToggle)?.focus({preventScroll:true});
    }
    if(menu)menu.scrollTop=menuScroll;
  }
  const meldArea=app.querySelector('.meld-rack');
  const meldHand=app.querySelector('.meld-hand');
  if(meldHand&&handScroll)meldHand.scrollTop=handScroll;
  if(meldArea&&meldScroll)meldArea.scrollTop=meldScroll;
  if(stripOffsets.size)for(const strip of app.querySelectorAll('[data-scroll-key]')){
    const offset=stripOffsets.get(strip.dataset.scrollKey);
    if(offset!==undefined)strip.scrollLeft=offset;
  }
  // An ordinary move replaces the old board. Keep the reader's position when
  // the browser lost its scroll anchor. Opening a different view starts fresh.
  if(state&&window.scrollY!==scrollYBefore)
    window.scrollTo({top:scrollYBefore,behavior:'instant'});
}
async function send(action) {
  if(watching || busy || (!action && !pending)) return;
  if(action) {
    if(pending)return;
    try {savePending(action.close?closeMessage(state,action.close):{id:random(16),version:state.version,action});}
    catch(error){toast(error.message);return;}
  }
  busy=true;
  // Only the controls and turn indicator change while the request is travelling.
  // Keep cards, boards, chat, focus and any flights attached to their current DOM.
  const [tone,wording]=banner(state), status=app.querySelector('.banner');
  if(status) {
    status.className='banner '+tone;
    status.replaceChildren(document.createElement('i'),wording);
  }
  app.querySelector('.room-layout')?.classList.remove('your-turn');
  // With every card disabled the unplayable ones would light up until the answer comes.
  for(const hand of app.querySelectorAll('.hand'))if(hand.querySelector('button:enabled'))
    for(const card of hand.querySelectorAll('button:disabled'))card.classList.add('kept-dim');
  for(const control of app.querySelectorAll('.waiting button,.match button:enabled,.match input:enabled,.close-game,.closure-notice button')) {
    if(control.hasAttribute('data-memory'))control.setAttribute('aria-disabled','true');
    else if(!control.closest('.banner-row,.navy-switch,.pile-inspect,.memory-header,.seat-plate'))control.disabled=true;
  }
  updateTitle();
  let answer=null, failure=null;
  try {answer=await api('/moves',pending);}
  catch(error) {failure=error;}
  busy=false;
  const pushed=held, before=state;
  held=null;
  if(answer) {
    savePending(null);
    accept(pushed&&pushed.version>answer.version?pushed:answer);
  } else if(failure.status&&failure.status<500) {
    savePending(null);
    toast(failure.message);
    if(pushed)accept(pushed);
    try {accept(await api());}catch {}
  } else {
    toast('Connessione interrotta. Puoi recuperare la stessa mossa.');
    if(pushed)accept(pushed);
  }
  if(state?.version===before?.version)render();
  if(answer&&action?.checkpoint){
    toast(action.checkpoint==='load'?'Posizione ripristinata.':answer.canRestore?'Posizione salvata.':'Partita salvata. Riprenderai dalla situazione aggiornata.');
  }
}
function playCell(i) {
  if(!acting())return;
  const g=game();
  if(g.id==='four'){send({at:i%7});return;}
  if(g.id!=='chess'&&g.id!=='dama'){send({at:i});return;}
  const chess=g.id==='chess';
  const path=[...prefix,i];
  const compatible=g.moves.filter(m=>path.every((at,n)=>at===(chess?[m.from,m.to]:m.path)[n]));
  if(compatible.length) {
    if(chess&&path.length===2) {
      if(compatible.length===1) send(compatible[0]);
      else showModal('<h2>Promuovi il pedone</h2><div class="promotion">'+compatible.map(m=>'<button class="outline" data-promote="'+m.promote+'">'+pieceHtml(state.side===0?m.promote.toUpperCase():m.promote)+pieceLabel[m.promote]+'</button>').join('')+'</div>');
      return;
    }
    if(!chess&&compatible[0].path.length===path.length){send({path});return;}
    prefix=path;
  } else prefix=g.moves.some(m=>(chess?m.from:m.path[0])===i)?[i]:[];
  render();
}
function autoPlace() {
  draft=[];
  const filled=new Set();
  for(const size of sizes()) {
    const options=[];
    for(let at=0;at<seaSize()**2;at++)for(const vertical of [true,false]) {
      const ship={at,vertical};
      if(tiles(ship,size).every(i=>i>=0&&!filled.has(i))) options.push(ship);
    }
    const ship=options[Math.floor(Math.random()*options.length)];
    tiles(ship,size).forEach(i=>filled.add(i));
    draft.push(ship);
  }
  render();
}
function placement(at) {
  const length=sizes()[activeShip()];
  if(at===null||!length)return {cells:[],fits:false};
  const size=seaSize(), ship=draft[editingShip];
  const offset=ship&&anchor!==null?(anchor-ship.at)/(ship.vertical?size:1):0;
  const col=at%size-(vertical?0:offset), row=Math.floor(at/size)-(vertical?offset:0);
  const cells=Array.from({length},(_,i)=>{
    const x=col+(vertical?0:i), y=row+(vertical?i:0);
    return x>=0&&x<size&&y>=0&&y<size?y*size+x:-1;
  });
  const occupied=draft.flatMap((other,i)=>i===editingShip?[]:tiles(other,sizes()[i]));
  return {cells,fits:cells.every(i=>i>=0&&!occupied.includes(i))};
}
let previewCells=[];
function preview(at) {
  hoverAt=at;
  const {cells,fits}=placement(at??anchor);
  const next=cells.filter(i=>i>=0).map(i=>app.querySelector('.navy-setup [data-naval="'+i+'"]')).filter(Boolean);
  for(const el of previewCells)if(!next.includes(el))el.classList.remove('ghost-ok','ghost-bad');
  for(const el of next) {
    el.classList.toggle('ghost-ok',fits);
    el.classList.toggle('ghost-bad',!fits);
  }
  previewCells=next;
}
const shipSectors=(ship,length)=>fleetSectors(ship,length,seaSize());
// Turns the ship under `pivot`. When the clicked sector has no room, another sector or the
// other direction is used, so the turn is refused only when no quarter turn fits at all.
function spinShip(pivot,dir) {
  const index=draft.findIndex((ship,i)=>ship&&tiles(ship,sizes()[i]).includes(pivot));
  if(index<0)return;
  const turned=rotateShip(draft,sizes(),index,pivot,dir,seaSize());
  if(!turned){toast('La nave non può ruotare qui: un’altra nave o il bordo occupano ogni rotazione possibile. Spostala prima.');return;}
  draft[index]=turned.ship;
  selectShip(index,turned.pivot);
}
function selectShip(index,pivot=draft[index]?.at??null) {
  editingShip=index;
  anchor=pivot;
  vertical=draft[index]?.vertical??vertical;
  render();
}
function placeShip(at) {
  const landing=placement(at);
  if(!landing.fits){toast('La nave esce dalla griglia o si sovrappone.');return;}
  draft[activeShip()]={at:landing.cells[0],vertical,reversed:!!draft[activeShip()]?.reversed};
  editingShip=null;
  anchor=null;
  hoverAt=null;
  render();
}
app.addEventListener('pointerover',e=>{
  const cell=e.target.closest('.navy-setup [data-naval]:enabled');
  if(cell&&!drag)preview(Number(cell.dataset.naval));
});
app.addEventListener('pointerout',e=>{
  if(!drag&&e.target.closest('.navy-setup [data-naval]')&&!e.relatedTarget?.closest?.('.navy-setup [data-naval]'))preview(null);
});
app.addEventListener('focusin',e=>{
  if(e.target.matches('.navy-setup [data-naval]:enabled'))preview(Number(e.target.dataset.naval));
});
app.addEventListener('focusout',e=>{
  if(e.target.matches('.navy-setup [data-naval]'))preview(null);
});
app.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.target.closest('[data-drag-ship]'))return;
  e.preventDefault();
  const marker=document.createElement('div');
  marker.className='drag-ghost '+(vertical?'vertical':'');
  marker.style.setProperty('--ship-length',sizes()[activeShip()]);
  document.body.append(marker);
  drag={marker,pointer:e.pointerId};
  syncGrabCursor();
  moveShip(e);
});
function moveShip(e) {
  if(drag?.pointer!==e.pointerId)return;
  const d=drag;
  d.x=e.clientX;
  d.y=e.clientY;
  if(!d.frame)d.frame=requestAnimationFrame(()=>{
    d.frame=0;
    if(d!==drag)return;
    const el=document.elementFromPoint(d.x,d.y)?.closest('.navy-setup [data-naval]:enabled');
    const at=el?Number(el.dataset.naval):null;
    d.marker.style.transform='translate('+d.x+'px,'+d.y+'px)';
    d.marker.classList.toggle('over-grid',!!el);
    if(at!==hoverAt)preview(at);
  });
}
window.addEventListener('pointermove',moveShip);
function finishDrag(e) {
  if(drag?.pointer!==e.pointerId)return;
  const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('.navy-setup [data-naval]:enabled');
  const at=target?Number(target.dataset.naval):null;
  if(e.pointerType==='touch')afterDrag=true;
  drag.marker.remove();
  drag=null;
  syncGrabCursor();
  preview(null);
  if(e.type==='pointerup'&&at!==null)placeShip(at);
}
window.addEventListener('blur',()=>{
  if(!drag)return;
  drag.marker.remove();drag=null;syncGrabCursor();preview(null);
});
window.addEventListener('pointerup',finishDrag);
window.addEventListener('pointercancel',finishDrag);
function previewGroup(button) {
  for(const el of app.querySelectorAll('.move-preview'))el.classList.remove('move-preview');
  if(!button||button.disabled)return;
  const g=game();
  if(button.hasAttribute('data-nim')) {
    for(let el=button;el;el=el.nextElementSibling)el.classList.add('move-preview');
  } else if(button.closest('.four')) {
    const column=Number(button.dataset.cell)%7;
    for(let i=35+column;i>=0;i-=7) {
      if(!g.board[i]) {
        button.parentElement.querySelector('[data-cell="'+i+'"]').classList.add('move-preview');
        break;
      }
    }
  } else if(button.hasAttribute('data-take')) {
    const take=g.takes[selectedCard]?.[Number(button.dataset.take)]??[];
    const cards=app.querySelectorAll('.card-center .playing-card');
    g.table.forEach((card,i)=>cards[i].classList.toggle('move-preview',take.includes(card)));
  }
}
const previewSelector='[data-take],[data-nim],.four [data-cell]';
for(const type of ['pointerover','focusin','pointerout','focusout']) {
  app.addEventListener(type,event=>{
    const button=event.target.closest(previewSelector);
    if(!button||button.contains(event.relatedTarget))return;
    previewGroup(type==='focusin'||type==='pointerover'?button:null);
  });
}
function syncGrabCursor() {
  document.documentElement.classList.toggle('holding-piece',Boolean(drag||boardDrag||cardGesture));
}
function cancelCardGesture() {
  if(!cardGesture)return;
  const {ghost,zone,source,frame,marker,scrollFrame}=cardGesture;
  cancelAnimationFrame(scrollFrame);
  marker?.classList.remove('insert-left','insert-right');
  cancelAnimationFrame(frame);
  ghost?.remove();
  zone.classList.remove('card-drop-ready','card-drop-hover');
  source.classList.remove('card-in-flight');
  cardGesture=null;
  syncGrabCursor();
}
// Use the exposed hit boxes, not the overlapping artwork. Dropping on
// a card moves the dragged card into that slot, including across rows.
function handSlot(d,x,y){
  if(!overCardTable(d.strip,x,y))return null;
  let best=null,dist=Infinity;
  for(const el of d.strip.children){
    const box=el.getBoundingClientRect();
    const dx=Math.max(0,box.left-x,x-box.right);
    const dy=Math.max(0,box.top-y,y-box.bottom);
    const score=dy*innerWidth+dx;
    if(score<dist){best=el;dist=score;}
  }
  return best;
}
function previewOrder(d){
  cancelAnimationFrame(d.scrollFrame);
  d.marker?.classList.remove('insert-left','insert-right');
  const target=handSlot(d,d.x,d.y);
  if(!target)return;
  if(target!==d.source){
    d.marker=target;
    const after=d.source.compareDocumentPosition(target)&Node.DOCUMENT_POSITION_FOLLOWING;
    target.classList.add(after?'insert-right':'insert-left');
  }
  const box=d.strip.getBoundingClientRect(),top=d.strip.scrollTop;
  const speed=d.y<box.top+24?-6:d.y>box.bottom-24?6:0;
  if(speed){
    d.strip.scrollTop+=speed;
    if(top!==d.strip.scrollTop)d.scrollFrame=requestAnimationFrame(()=>previewOrder(d));
  }
}
function overCardTable(zone,x,y) {
  const r=zone.getBoundingClientRect();
  return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom&&!modal.open;
}
app.addEventListener('pointerdown',event=>{
  const source=event.target.closest('[data-hand]:enabled,[data-pick]:enabled');
  if(!source||cardGesture||event.button!==0||!event.isPrimary||(!source.matches('.club-card')&&!acting()))return;
  const table=source.closest('.card-table,.club');
  const zone=table.querySelector('.table-felt,.club-felt')??table.querySelector('.card-center');
  if(!zone)return;
  cardGesture={source,zone,started:event.timeStamp,id:event.pointerId,startX:event.clientX,startY:event.clientY,frame:0};
  syncGrabCursor();
});
window.addEventListener('pointermove',event=>{
  const d=cardGesture;
  if(!d||event.pointerId!==d.id)return;
  const {clientX:x,clientY:y}=event;
  if(!d.ghost) {
    if(Math.hypot(x-d.startX,y-d.startY)<9)return;
    const hand=d.source.closest('.hand');
    if(event.pointerType==='touch'&&!hand?.classList.contains('free-drag')&&hand?.scrollWidth>hand?.clientWidth&&Math.abs(x-d.startX)>Math.abs(y-d.startY)){
      cancelCardGesture();
      return;
    }
    if(!d.source.isConnected){cancelCardGesture();return;}
    if(d.source.hasPointerCapture?.(d.id)===false&&event.buttons)d.source.setPointerCapture(d.id);
    cardsUI.hide();
    const face=d.source.querySelector('.printed')??d.source;
    const box=face.getBoundingClientRect();
    d.hw=box.width/2;d.hh=box.height/2;
    d.ghost=face.cloneNode(true);
    d.ghost.removeAttribute('data-hand');
    d.ghost.inert=true;
    d.ghost.classList.add('flying-card');
    d.ghost.style.width=box.width+'px';
    d.ghost.style.height=box.height+'px';
    d.ghost.style.setProperty('--face-width',box.width+'px');
    document.body.append(d.ghost);
    d.source.classList.add('card-in-flight');
    if(!d.source.hasAttribute('data-sort-only'))d.zone.classList.add('card-drop-ready');
    if(d.source.matches('.club-card'))d.strip=hand;
  }
  d.x=x;
  d.y=y;
  if(!d.frame)d.frame=requestAnimationFrame(()=>{
    d.frame=0;
    if(d.strip)previewOrder(d);
    const over=!d.source.hasAttribute('data-sort-only')&&overCardTable(d.zone,d.x,d.y);
    d.zone.classList.toggle('card-drop-hover',over);
    const {hw,hh}=d;
    const cx=Math.max(hw+4,Math.min(innerWidth-hw-4,d.x));
    const cy=Math.max(hh+4,Math.min(innerHeight-hh-4,d.y));
    d.ghost.style.transform='translate('+cx+'px,'+cy+'px) translate(-50%,-50%)';
  });
});
window.addEventListener('pointerup',event=>{
  const d=cardGesture;
  if(!d||event.pointerId!==d.id)return;
  if(d.ghost&&event.pointerType==='touch')afterDrag=true;
  const destination=d.strip&&d.source.isConnected?handSlot(d,event.clientX,event.clientY):null;
  const play=d.source.isConnected&&d.ghost&&!d.source.hasAttribute('data-sort-only')&&overCardTable(d.zone,event.clientX,event.clientY);
  cancelCardGesture();
  if(!d.ghost){
    // After a winning drag Chromium may omit the next synthesized click.
    // Commit short touches once, leaving long presses to the card inspector.
    if(event.pointerType==='touch'&&d.source.matches('[data-hand]:enabled')&&
       d.source.closest('.table-briscola,.trick-table,.table-uno,.trad')&&d.source.isConnected&&
       event.timeStamp-d.started<340&&Math.hypot(event.clientX-d.startX,event.clientY-d.startY)<9&&acting()){
      d.source.addEventListener('touchend',e=>e.preventDefault(),{once:true,passive:false});
      forgetTap();
      playHand(d.source.dataset.hand);
    }
    return;
  }
  if(destination){
    const cards=[...d.strip.children],from=cards.indexOf(d.source),to=cards.indexOf(destination);
    if(from!==to){
      const ids=cards.map(el=>Number(el.dataset.pick));
      const before=cardsUI.positions();
      ids.splice(to,0,ids.splice(from,1)[0]);
      saveOrder(state,ids);
      render();cardsUI.settle(before);
    }
  }else if(play&&acting()){
    if(d.source.dataset.pick!==undefined){
      const cards=[...new Set([...selection,Number(d.source.dataset.pick)])];
      const hit=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-club]');
      if(hit?.dataset.club.startsWith('add-'))send({type:'attach',cards,index:Number(hit.dataset.club.slice(4))});
      else if(cards.length>=3)send({type:'meld',groups:[...groups,cards]});
      else {cards.forEach(c=>selection.add(c));render();toast('Seleziona almeno tre carte per calare.');}
    }else{draggedMove=true;playHand(d.source.dataset.hand);}
  }
  ignoreClick=true;
  setTimeout(()=>{ignoreClick=false;},0);
});
window.addEventListener('pointercancel',event=>{
  if(cardGesture?.id===event.pointerId)cancelCardGesture();
});
window.addEventListener('blur',cancelCardGesture);
function clearBoardDrag() {
  if(!boardDrag)return;
  cancelAnimationFrame(boardDrag.frame);
  boardDrag.marker?.remove();
  boardDrag.source.classList.remove('drag-origin');
  boardDrag.target?.classList.remove('drop-preview');
  for(const cell of boardDrag.targets)cell.classList.remove('drop-option');
  boardDrag=null;
  syncGrabCursor();
}
app.addEventListener('pointerdown',e=>{
  const source=e.target.closest('.chess .cell:enabled,.dama .cell:enabled');
  if(boardDrag||!source||!e.isPrimary||e.button!==0||!source.firstElementChild||!acting())return;
  const from=Number(source.dataset.cell), g=game();
  const destinations=new Set();
  for(const move of g.moves) {
    const path=g.id==='chess'?[move.from,move.to]:move.path;
    if(path[0]===from)destinations.add(path[1]);
  }
  if(!destinations.size)return;
  const board=source.closest('.chess,.dama');
  const targets=new Set([...board.querySelectorAll('[data-cell]')].filter(cell=>destinations.has(Number(cell.dataset.cell))));
  boardDrag={pointer:e.pointerId,from,x:e.clientX,y:e.clientY,source,targets,marker:null,frame:0};
  syncGrabCursor();
});
function dragTarget(x,y) {
  const cell=document.elementFromPoint(x,y)?.closest('[data-cell]');
  return boardDrag.targets.has(cell)?cell:null;
}
function paintBoardDrag() {
  const d=boardDrag;
  d.frame=0;
  const target=dragTarget(d.clientX,d.clientY);
  if(target!==d.target) {
    d.target?.classList.remove('drop-preview');
    target?.classList.add('drop-preview');
    d.target=target;
  }
  const box=target?.getBoundingClientRect();
  const x=box?box.left+box.width/2:d.clientX;
  const y=box?box.top+box.height/2:d.clientY;
  d.marker.style.transform='translate('+x+'px,'+y+'px) translate(-50%,-50%)';
}
window.addEventListener('pointermove',e=>{
  const d=boardDrag;
  if(d?.pointer!==e.pointerId)return;
  if(!d.marker) {
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
    if(!d.source.isConnected){clearBoardDrag();return;}
    if(e.buttons)d.source.setPointerCapture(e.pointerId);
    d.marker=document.createElement('div');
    d.marker.className='piece-ghost '+game().id;
    d.marker.style.width=d.source.getBoundingClientRect().width+'px';
    d.marker.append(d.source.firstElementChild.cloneNode(true));
    document.body.append(d.marker);
    d.source.classList.add('drag-origin');
    for(const cell of d.targets)cell.classList.add('drop-option');
  }
  d.clientX=e.clientX;
  d.clientY=e.clientY;
  if(!d.frame)d.frame=requestAnimationFrame(paintBoardDrag);
});
function finishBoardDrag(e) {
  if(boardDrag?.pointer!==e.pointerId)return;
  const {marker,from}=boardDrag;
  const target=marker&&e.type==='pointerup'&&dragTarget(e.clientX,e.clientY);
  clearBoardDrag();
  if(!marker)return;
  if(e.pointerType==='touch')afterDrag=true;
  ignoreClick=true;
  setTimeout(()=>{ignoreClick=false;},0);
  if(!target||!acting())return;
  promotionTarget=Number(target.dataset.cell);
  prefix=[from];
  draggedMove=true;
  playCell(promotionTarget);
}
window.addEventListener('pointerup',finishBoardDrag);
window.addEventListener('pointercancel',finishBoardDrag);
window.addEventListener('blur',clearBoardDrag);
app.addEventListener('click',async e=>{
  if(ignoreClick)return;
  const b=e.target.closest('button');if(!b)return;
  const d=b.dataset;
  if(d.fund!==undefined&&state?.fund){showModal(fundDetails(state,escape));return;}
  if(mobileRoom.matches&&b.closest('#room-commands')&&d.action!=='room-effects'&&d.action!=='menu-card-hints')setRoomMenu(false,true);
  if(b.matches('.capture-stack .pile-inspect')){
    const preview=b.nextElementSibling;
    showModal('<h2>'+preview.querySelector('strong').innerHTML+'</h2><div class="capture-gallery">'+preview.querySelector('div').innerHTML+'</div>');
    return;
  }
  if(d.trad!==undefined){if(acting())send({choice:d.trad});return;}
  if((d.tradLog!==undefined||d.summary!==undefined)&&traditionalGame(game()?.id)){
    showModal(traditionalLog(state,escape,playingCard));return;
  }
  if(d.summary!==undefined){
    const labels=[...app.querySelectorAll('.match :is(.seat-info,.stock,.pile-inspect,.score-label,.scopa-progress,.club-players>span,.club-score,.poker-pot,.poker-event,.direction)')];
    showModal('<h2>Al tavolo</h2><div class="summary-list">'+labels.map(el=>'<p>'+escape(el.matches('.seat-info,.scopa-progress')?[...el.children].map(c=>c.textContent.trim()).join(' · '):(el.querySelector('.full-name')??el).textContent.trim())+'</p>').join('')+'</div>');
    return;
  }
  if(['ask','clues','word','face'].some(k=>k in d)){
    const g=game(),version=state.version;
    const choose=(title,choices)=>{
      showModal('<h2>'+title+'</h2><div class="salon-options">'+choices.map(([label])=>'<button class="outline">'+label+'</button>').join('')+'</div>');
      modal.querySelectorAll('.salon-options button').forEach((el,i)=>el.onclick=()=>{
        modal.close();
        if(state?.version===version&&acting())send(choices[i][1]);
      });
    };
    if('clues' in d)showModal('<h2>Indizi</h2>'+(g.history.map(h=>'<p>'+(h.side===state.side?'Tu':escape(state.players[h.side]))+' · '+traits[h.q]+' <b>'+(h.yes?'Sì':'No')+'</b></p>').join('')||'<p>Nessuna domanda finora.</p>'));
    else if('face' in d)choose('È '+faces[d.face]+'?',[['Conferma · Se sbagli perdi',{guess:Number(d.face)}]]);
    else if('ask' in d)choose('Chiedi un indizio',traits.flatMap((label,ask)=>g.history.some(h=>h.side===state.side&&h.q===ask)?[]:[[label,{ask}]]));
    else {
      const word=Number(d.word),option=g.options[word];
      choose(option.word,option.plays.map(({path,score},place)=>['<span class="cross">'+g.cells.map((c,i)=>'<span class="'+(path.includes(i)?'fresh':c?'set':'')+'">'+(c||option.word[path.indexOf(i)]||'')+'</span>').join('')+'</span>Gioca · '+score+' punti',{word,place}]));
    }
    return;
  }
  if(d.computer!==undefined){send({computerSeat:d.computer==='all'?'all':Number(d.computer)});return;}
  if(d.seatInfo!==undefined){
    const seat=Number(d.seatInfo), label=b.querySelector('.seat-info small').textContent;
    showModal('<div class="seat-details"><h2 id="seat-details-title">'+displayNickname(state.players[seat],state.playerMarkup?.[seat])+'</h2><p>Posto '+(seat+1)+(seat===state.side&&!state.spectator?' · Tu':'')+(state.bots?.[seat]?' · Computer':'')+'</p><p>'+escape(label)+'</p></div>');
    modal.setAttribute('aria-labelledby','seat-details-title');
    modal.addEventListener('close',()=>modal.removeAttribute('aria-labelledby'),{once:true});
    restoreCardControl('[data-seat-info="'+seat+'"]');
    return;
  }
  if(d.action==='chess-style'){openChessPicker();return;}
  if(d.memory!==undefined) {
    if(acting()&&b.getAttribute('aria-disabled')==='false')send({at:Number(d.memory)});
    return;
  }
  if(d.discard&&acting()&&game().legal?.draw) {
    if(discards.has(d.discard))discards.delete(d.discard);
    else if(discards.size<game().legal.draw)discards.add(d.discard);
    else {toast('Puoi cambiare fino a '+game().legal.draw+' carte.');return;}
    render();
    return;
  }
  if(d.action==='choose-take'){openTakeChoices();return;}
  if(d.action==='choose-bet'){openPokerBet();return;}
  if(d.poker&&acting()) {
    send(d.poker==='draw'?{type:'draw',cards:[...discards]}:{type:d.poker});
    return;
  }
  if(d.raiseSet) {
    raiseTo=Number(d.raiseSet);
    const input=app.querySelector('#raise-to');
    if(input)input.value=raiseTo;
    return;
  }
  if(d.filter){gameFilter=d.filter;filterCatalog();return;}
  if(d.closeRoom){closeFromDashboard(d.closeRoom);return;}
  if(d.dismiss) {
    localStorage.removeItem('tavolo:'+d.dismiss);
    profileUpdate({remove:[d.dismiss]});
    monitors.get(d.dismiss)?.();
    monitors.delete(d.dismiss);
    seenRooms.delete(d.dismiss);
    unavailable.delete(d.dismiss);
    paintRooms();
    return;
  }
  if(d.create&&soloId(d.create)){startSolitaire(d.create,b);return;}
  if(d.create)nameDialog(d.create,{rival:d.rival});
  if(d.info)showModal(rules(d.info));
  if(d.hand!==undefined&&acting()&&e.detail<2)playHand(d.hand);
  if(d.stock&&acting()){send({type:d.stock});return;}
  if(d.layoutSwitch){
    const bottom=!app.querySelector('.split-club').classList.contains('bottom-hand');
    localStorage.setItem('tavolo:hand-layout',bottom?'bottom':'right');
    render();
    app.querySelector('[data-layout-switch]')?.focus({preventScroll:true});
    return;
  }
  if(d.sortHand){
    const before=cardsUI.positions();
    saveOrder(state,null);
    sessionStorage.setItem('club-sort',d.sortHand);
    render();cardsUI.settle(before);
    app.querySelector('[data-sort-hand="'+d.sortHand+'"]')?.focus({preventScroll:true});
    return;
  }
  if(d.pick!==undefined&&d.sortOnly===undefined&&acting()){
    const c=Number(d.pick);
    if(selection.has(c))selection.delete(c);else selection.add(c);
    render();
    const picked=app.querySelector('[data-pick="'+c+'"]');
    if(!e.detail)picked?.focus({preventScroll:true});
    cardsUI.lift(picked,selection.has(c));
    return;
  }
  if(d.club&&acting()){
    const cards=[...selection],type=d.club;
    if(type==='reset'){resetGroups();render();}
    else if(type==='stage'){groups.push(cards);selection.clear();render();}
    else if(type==='meld')send({type,groups:cards.length?[...groups,cards]:[...groups]});
    else if(type.startsWith('add-'))send({type:'attach',cards,index:Number(type.slice(4))});
    else if(type==='discard')send({type,card:cards[0]});
    else send({type});
    return;
  }
  if(d.take!==undefined&&acting())send({card:selectedCard,take:game().takes[selectedCard][Number(d.take)]});
  if(d.go!==undefined&&acting())send({at:Number(d.go)});
  if(d.edge!==undefined&&acting())send({edge:Number(d.edge)});
  if(d.nim!==undefined&&acting()) {
    const [pile,count]=d.nim.split(':').map(Number);
    send({pile,count});
  }
  if(d.bg!==undefined&&acting()) {
    const point=/^\d+$/.test(d.bg)?Number(d.bg):d.bg;
    const move=game().moves.find(m=>m.from===prefix[0]&&m.to===point);
    if(move)send(move);else {prefix=[point];render();}
  }
  if(d.tab&&d.tab!==tab) {
    const next=d.tab, go=()=>{tab=next;tabChanged=true;render();tabChanged=false;};
    if(fx.lively()&&document.startViewTransition)document.startViewTransition(go);else go();
  }
  if(d.cell!==undefined)playCell(Number(d.cell));
  if(d.spin){spinShip(Number(d.pivot),Number(d.spin));return;}
  if(d.ship!==undefined)selectShip(Number(d.ship));
  if(d.naval!==undefined) {
    const at=Number(d.naval);
    if(game().ready.every(Boolean)){
      if(b.closest('.target-grid')&&acting()&&!b.disabled){
        // A fired cell is disabled until the next game. Put keyboard focus on
        // the persistent field selector before the shot replaces the grid.
        if(e.detail===0&&mobileRoom.matches)app.querySelector('.navy-switch [aria-pressed="true"]')?.focus({preventScroll:true});
        send({at});
      }
    }else {
      const index=draft.findIndex((ship,i)=>ship&&tiles(ship,sizes()[i]).includes(at));
      if(index>=0&&index!==editingShip)selectShip(index,at);
      else if(activeShip()>=0)placeShip(at);
    }
  }
  switch(d.action) {
    case 'enter': nameDialog();break;
    case 'watch': startWatching();break;
    case 'watch-link':
      try{await navigator.clipboard.writeText(watchHref());toast('Link per gli spettatori copiato.');}
      catch{showModal('<h2>Link per gli spettatori</h2><input aria-label="Link per gli spettatori" readonly value="'+escape(watchHref())+'">');modal.querySelector('input').select();}
      break;
    case 'profile': profileDialog();break;
    case 'restore': restoreRoom();break;
    case 'invite':
      try{await navigator.clipboard.writeText(href());toast('Link di invito copiato.');}
      catch{showModal('<h2>Link di invito</h2><input aria-label="Link di invito" readonly value="'+escape(href())+'">');modal.querySelector('input').select();}
      break;
    case 'remove-ship':
      delete draft[editingShip];
      anchor=null;render();break;
    case 'rotate':
      if(draft[editingShip])spinShip(anchor,1);
      else {vertical=!vertical;render();}
      break;
    case 'menu-card-hints':
    case 'card-hints': cardHints=!cardHints;localStorage.setItem('tavolo-card-hints',cardHints?'1':'0');render();break;
    case 'room-effects': toggleEffects(b);break;
    case 'chat':
      chatOpen=!chatOpen;
      if(mobileRoom.matches)mobileMovesOpen=false;
      render();
      if(chatOpen)revealPanel('#chat-panel',true);
      else if(mobileRoom.matches)roomMenuToggle.focus({preventScroll:true});
      break;
    case 'moves': {
      const open=tab==='rules'||!(mobileRoom.matches?mobileMovesOpen:movesOpen);
      if(mobileRoom.matches){mobileMovesOpen=open;chatOpen=false;}
      else movesOpen=open;
      tab='play';render();
      if(open)revealPanel('#move-panel',false);
      else if(mobileRoom.matches)roomMenuToggle.focus({preventScroll:true});
      break;
    }
    case 'copy-moves': {
      const value=(game().history??[]).map(({ply,san},index)=>((ply%2)?Math.ceil(ply/2)+'. ':index===0?Math.ceil(ply/2)+'... ':'')+san).join(' ');
      try {await navigator.clipboard.writeText(value);toast('Mosse copiate.');}
      catch {showModal('<h2>Copia mosse</h2><textarea class="copy-notation" aria-label="Mosse della partita" readonly>'+escape(value)+'</textarea>');modal.querySelector('textarea').select();}
      break;
    }
    case 'uno-draw': send({draw:true});break;
    case 'uno-pass': send({pass:true});break;
    case 'go-pass':
    case 'bg-pass': send({pass:true});break;
    case 'bg-roll': send({roll:true});break;
    case 'fleet-status':
      showModal(fleetPanel(game().mine,game().incoming,false,false));
      modal.setAttribute('aria-label','Stato della flotta');
      modal.addEventListener('close',()=>{
        modal.removeAttribute('aria-label');
        if(document.activeElement===document.body)app.querySelector('[data-action="fleet-status"]')?.focus({preventScroll:true});
      },{once:true});
      break;
    case 'random': editingShip=null;anchor=null;autoPlace();break;
    case 'reset': editingShip=null;anchor=null;draft=[];render();break;
    case 'fleet': send({ships:draft});break;
    case 'cancel': prefix=[];render();break;
    case 'draw': send({draw:true});break;
    case 'retry': send();break;
    case 'close-game': showModal('<h2>Chiudere la partita?</h2><p>'+(state.requiresConsent?'L’altra persona ha già giocato. La partita si chiuderà se accetta.':'La partita verrà chiusa subito.')+'</p><button class="primary" data-confirm>'+(state.requiresConsent?'Invia richiesta':'Chiudi partita')+'</button>');break;
    case 'accept-close': send({close:'accept'});break;
    case 'rematch': send({rematch:true});break;
    case 'decline-close': send({close:'decline'});break;
  }
});
modal.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.chooseStyle){chooseChessStyle(b);return;}
  if(b.dataset.unoColor&&selectedCard&&acting()) {modal.close();send({card:selectedCard,color:b.dataset.unoColor});}
  if(b.dataset.promote) {
    const move=game().moves.find(m=>m.from===prefix[0]&&m.promote===b.dataset.promote&&m.to===promotionTarget);
    modal.close();
    if(move&&acting())send(move);
  }
  if(b.hasAttribute('data-confirm')){modal.close();send({close:'request'});}
});
let promotionTarget;
app.addEventListener('click',e=>{
  const b=e.target.closest('[data-cell]');
  if(b)promotionTarget=Number(b.dataset.cell);
},true);
app.addEventListener('keydown',memoryKeydown);
app.addEventListener('keydown',e=>{
  if(e.target.getAttribute('role')==='tab'&&['ArrowLeft','ArrowRight'].includes(e.key)){
    e.preventDefault();tab=tab==='play'?'rules':'play';render();document.querySelector('#tab-'+tab).focus();
  }
});
const closeTableMenu=installTableMenu({app,toast,save:()=>confirmCheckpoint('save'),
  canSave:()=>state&&!state.spectator&&!state.closed&&state.game.result===null&&connected&&!pending&&!busy});
const cardsUI=cardView(app);
const officeUI=officeControls({showModal,modal,toast,remember:(id,seat)=>{
  localStorage.setItem('tavolo:'+id,seat);
  profileAdd(id,seat);
}});
joinButton.onclick=()=>location.assign('/?vista=uffici');
const fileMenu=document.createElement('details');
fileMenu.className='file-menu';
fileMenu.innerHTML='<summary class="outline" aria-label="Menu di gioco">'+icon('menu')+'<span>Menu</span></summary><div class="file-panel"></div>';
const filePanel=fileMenu.querySelector('.file-panel');
document.querySelector('.top-nav').append(fileMenu);
function confirmCheckpoint(mode){
  if(!state||pending||busy||!connected){toast('Attendi la sincronizzazione della partita.');return;}
  const load=mode==='restore',solo=state.players.length===state.maxPlayers&&state.bots.filter(b=>!b).length===1;
  const savedAt=state.savedAt;
  if(load&&!state.canRestore){toast('Posizione non disponibile.');return;}
  const title=load?'Ripristina posizione':solo?'Salva posizione':'Salva partita';
  const info=load?'Tornerai alla posizione del '+checkpointTime(savedAt)+'. Le mosse successive saranno perse.':
    solo?'Potrai tornare a questa posizione finché la partita è attiva. '+(state.canRestore?'Sostituirai il salvataggio del '+checkpointTime(savedAt)+'.':''):
    'La partita verrà aggiunta ai tuoi salvataggi. Al rientro vedrai le ultime mosse di tutti i giocatori.';
  showModal('<section class="file-dialog"><h2>'+title+'</h2><p>'+info+'</p><div><button class="outline" data-file="back">Annulla</button> <button class="primary" id="commit-save">'+icon(load?'restore':'save')+(load?'Ripristina':'Salva')+'</button></div></section>');
  modal.querySelector('#commit-save').onclick=()=>{
    modal.close();
    if(busy||pending||!connected){toast('Attendi la sincronizzazione della partita.');return;}
    send({checkpoint:load?'load':'save',savedAt});
  };
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-file]')?.dataset.file;
  if(!fileMenu.contains(e.target)||action)fileMenu.open=false;
  if(!action)return;
  if(roomMenuToggle.getAttribute('aria-expanded')==='true')setRoomMenu(false,true);
  if(modal.open)modal.close();
  if(action==='join')enterDialog();
  if(action==='logout'){const form=document.createElement('form');form.method='post';form.action='/logout';document.body.append(form);form.submit();}
  if(action==='save'||action==='restore')confirmCheckpoint(action);
  if(action==='rooms'||action==='load'){
    const load=action==='load';
    showModal('<section class="file-dialog"><h2>'+(load?'Carica partita':'Partite aperte')+'</h2><p>'+
      (load?'I salvataggi manuali sono in cima. Le partite scadono dopo sette giorni di inattività.':'Le tue partite attive, con i tavoli che aspettano giocatori in cima.')+
      '</p><ul data-room-list="'+action+'"></ul><a href="/?vista=partite">'+icon('history')+' Tutte le mie partite</a></section>');
    paintRoomList();
    monitorRooms();
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&fileMenu.open){fileMenu.open=false;fileMenu.querySelector('summary').focus({preventScroll:true});}
});
fileMenu.addEventListener('focusout',e=>{if(e.relatedTarget&&!fileMenu.contains(e.relatedTarget))fileMenu.open=false;});
app.addEventListener('input',event=>{
  if(event.target.id==='game-search'){gameQuery=event.target.value;filterCatalog();}
});
app.addEventListener('change',event=>{
  if(event.target.id==='attention-only'){attentionOnly=event.target.checked;paintRooms();}
  if(event.target.hasAttribute('data-fleet-pick')){
    selectShip(Number(event.target.value));
    app.querySelector('[data-fleet-pick]')?.focus({preventScroll:true});
  }
});
app.addEventListener('keydown',event=>{
  if(event.target.id==='chat-input'&&event.key==='Enter'&&!event.shiftKey&&!event.isComposing){
    event.preventDefault();event.target.form.requestSubmit();
  }
});
joinButton.insertAdjacentHTML('beforebegin','<button class="outline profile-button" type="button" id="profile-button" aria-haspopup="dialog" title="Profilo, link personale e nickname">'+icon('profile')+'<span class="nav-label profile-name">Profilo</span></button>');
document.querySelector('#profile-button').onclick=()=>profileDialog();
joinButton.insertAdjacentHTML('afterbegin',icon('enter'));
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state)paintChat();});
function updateEditor(field) {
  const parsed=parseChat(field.value), form=field.form;
  const preview=form.querySelector('.editor-preview'), limit=form.querySelector('.editor-limit');
  preview.hidden=parsed.text===field.value||rich.editorMode()==='rich';
  preview.innerHTML=parsed.html;
  limit.hidden=parsed.text.trim().length<=Number(field.dataset.editorLimit);
  if(field.id==='chat-input')chatDraft=field.value;
}
function editSelection(control,tag,emoji,clearColor=false) {
  const field=control.closest('form')?.querySelector('[data-editor-limit]');
  if(!field||field.matches(':disabled'))return;
  const start=field.selectionStart, end=field.selectionEnd, selected=field.value.slice(start,end);
  if(clearColor) {
    field.setRangeText(selected.replace(/\[\/?(red|green|blue|violet|amber)\]/g,''),start,end,'select');
    field.focus();
    updateEditor(field);
    return;
  }
  const open=tag?'['+tag+']':'', close=tag?'[/'+tag+']':'';
  field.setRangeText(emoji??open+selected+close,start,end,'end');
  field.focus();
  if(tag)field.setSelectionRange(start+open.length,start+open.length+selected.length);
  updateEditor(field);
}
document.addEventListener('input',e=>{if(e.target.matches('[data-editor-limit]'))updateEditor(e.target);});
// ---- Visual editor wiring ----
let savedSelection={box:null,at:null};
function syncRich(box) {
  const field=document.getElementById(box.dataset.for);
  if(!field)return;
  field.value=rich.readMarkup(box);
  if(!box.textContent)box.innerHTML='';
  updateEditor(field);
  updateToolbar(box);
}
function updateToolbar(box) {
  const tools=box.closest('form')?.querySelector('.editor-tools');
  if(!tools)return;
  const style=rich.selectionStyle(box)??{};
  for(const button of tools.querySelectorAll('[data-format]'))button.setAttribute('aria-pressed',String(Boolean(style[button.dataset.format])));
  const sample=tools.querySelector('.color-sample');
  if(sample)sample.className='color-sample'+(style.color?' chat-color-'+style.color:'');
}
function toggleEditorMode(form) {
  const next=rich.editorMode()==='rich'?'code':'rich';
  rich.setEditorMode(next);
  for(const box of document.querySelectorAll('.rich-input')) {
    const field=document.getElementById(box.dataset.for);
    if(!field)continue;
    if(next==='rich')box.innerHTML=rich.richHtml(field.value);
    box.hidden=next==='code';
    field.hidden=next==='rich';
    updateEditor(field);
  }
  for(const button of document.querySelectorAll('[data-editor-mode]')) {
    button.setAttribute('aria-pressed',String(next==='code'));
    button.title=modeTitle(next);
  }
  const box=form?.querySelector('.rich-input'), field=form?.querySelector('[data-editor-limit]');
  if(next==='rich'&&box)rich.caretToEnd(box);
  else if(field){field.focus();field.setSelectionRange(field.value.length,field.value.length);}
}
document.addEventListener('mousedown',e=>{
  if(e.target.closest('.editor-tools button,.editor-tools summary')&&document.activeElement?.matches?.('.rich-input'))e.preventDefault();
});
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-format],[data-emoji],[data-color],[data-editor-mode]');
  if(!control?.closest('.editor-tools'))return;
  const form=control.closest('form');
  if(control.hasAttribute('data-editor-mode')){toggleEditorMode(form);return;}
  const box=form?.querySelector('.rich-input');
  if(box&&!box.hidden) {
    if(box.getAttribute('contenteditable')!=='true')return;
    const saved=savedSelection.box===box?savedSelection.at:null;
    if(control.dataset.emoji)rich.insertRich(box,control.dataset.emoji,saved);
    else if(control.dataset.color!==undefined)rich.formatRich(box,'color',control.dataset.color||null,saved);
    else rich.formatRich(box,control.dataset.format,null,saved);
    syncRich(box);
  } else editSelection(control,control.dataset.format??(control.dataset.color||undefined),control.dataset.emoji,control.dataset.color==='');
  control.closest('details')?.removeAttribute('open');
});
document.addEventListener('input',e=>{if(e.target.matches?.('.rich-input'))syncRich(e.target);});
document.addEventListener('selectionchange',()=>{
  const box=document.activeElement?.closest?.('.rich-input');
  const at=box&&rich.getOffsets(box);
  if(!at)return;
  savedSelection={box,at};
  updateToolbar(box);
});
document.addEventListener('keydown',e=>{
  const box=e.target.closest?.('.rich-input');
  if(!box||e.isComposing)return;
  if(e.key==='Enter') {
    e.preventDefault();
    if(e.shiftKey&&box.getAttribute('aria-multiline')==='true'){rich.insertRich(box,'\n');syncRich(box);}
    else if(!e.shiftKey)box.closest('form')?.requestSubmit();
    return;
  }
  const key=e.key.toLowerCase();
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&['b','i','u'].includes(key)){e.preventDefault();rich.formatRich(box,key);syncRich(box);}
});
document.addEventListener('paste',e=>{
  const box=e.target.closest?.('.rich-input');
  if(!box)return;
  e.preventDefault();
  let text=(e.clipboardData?.getData('text/plain')??'').replace(/\r\n?/g,'\n');
  if(box.getAttribute('aria-multiline')!=='true')text=text.replace(/\n+/g,' ');
  if(text){rich.insertRich(box,text);syncRich(box);}
});
document.addEventListener('drop',e=>{if(e.target.closest?.('.rich-input'))e.preventDefault();});
let chatSending=false;
app.addEventListener('input',event=>{
  if(event.target.id==='raise-to')raiseTo=Number.isSafeInteger(event.target.valueAsNumber)?event.target.valueAsNumber:null;
});
app.addEventListener('submit',async e=>{
  if(e.target.matches('.poker-raise')) {
    e.preventDefault();
    if(acting()&&e.target.reportValidity())send({type:'raise',to:e.target.querySelector('input').valueAsNumber});
    return;
  }
  if(e.target.id!=='chat-form')return;
  e.preventDefault();
  const text=chatDraft.trim();
  if(!text||chatSending)return;
  const visible=parseChat(text).text.trim();
  if(!visible||visible.length>280){toast('Scrivi un messaggio da 1 a 280 caratteri.');return;}
  chatSending=true;
  const room=code, seat=token, previous=chatDraft;
  try {
    accept(await api('/chat',{text,id:random(16),format:'basic'},room,seat));
    if(chatDraft===previous) {
      chatDraft='';
      const input=document.querySelector('#chat-input'), box=document.querySelector('#chat-input-rich');
      if(input){input.value='';updateEditor(input);}
      if(box)box.innerHTML='';
    }
  } catch(error){toast(error.message);}
  finally{chatSending=false;}
});
// ---- Profile: a passwordless identity that follows the player across devices ----
// The key lives in this browser and in the personal link (#profilo=…). The server keeps the
// profile's rooms, so opening the link anywhere brings the same rooms and games back.
const PROFILES='tavolo:profiles', ACTIVE='tavolo:profile';
function noticeAfterReload(message) {try {sessionStorage.setItem('tavolo:notice',message);} catch {}}
function knownProfiles() {
  try {
    const list=JSON.parse(localStorage.getItem(PROFILES));
    return Array.isArray(list)?list.filter(entry=>personal.validKey(entry?.key)):[];
  } catch {return [];}
}
function rememberProfile(key,name) {
  const list=knownProfiles(), old=list.find(entry=>entry.key===key);
  const next=[{key,name:name??old?.name??''},...list.filter(entry=>entry.key!==key)];
  localStorage.setItem(PROFILES,JSON.stringify(next.slice(0,12)));
}
const activeProfile=()=>{const key=localStorage.getItem(ACTIVE);return personal.validKey(key)?key:null;};
const profileName=key=>knownProfiles().find(entry=>entry.key===key)?.name||'';
const plainNickname=()=>parseChat(localStorage.getItem('tavolo:nickname')??'').text.trim().slice(0,40);
let profileView=null, profileSync=null, lastProfileSync=0;
async function profileApi(key,body) {
  const response=await fetch('/api/profile',{
    method:body===undefined?'GET':'POST',
    headers:{Authorization:'Bearer '+key,...(body===undefined?{}:{'Content-Type':'application/json'})},
    body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(9000)
  });
  const data=await response.json().catch(()=>null);
  if(!response.ok)throw Object.assign(new Error(data?.error||'Profilo non disponibile.'),{status:response.status});
  return data;
}
// Creates a profile on the server and makes it the active one on this device.
async function createProfile(name=plainNickname(),seats=savedSeats()) {
  const key=random(32);
  const view=await profileApi(key,{name,nickname:localStorage.getItem('tavolo:nickname'),add:seats});
  localStorage.setItem(ACTIVE,key);
  rememberProfile(key,view.name);
  profileView=view;
  paintProfileButton();
  return key;
}
function profileUpdate(change) {
  const key=activeProfile();
  if(!key)return;
  profileApi(key,change).then(view=>{profileView=view;rememberProfile(key,view.name);paintProfileButton();}).catch(()=>{});
}
// A new room joins the profile; the first room on a device creates the profile.
function profileAdd(room,seat) {
  (activeProfile()?Promise.resolve():createProfile().catch(()=>{})).then(()=>profileUpdate({add:[{code:room,token:seat}]}));
}
function syncProfile() {
  profileSync??=runProfileSync().catch(()=>false).finally(()=>{profileSync=null;lastProfileSync=Date.now();});
  return profileSync;
}
async function runProfileSync() {
  const key=activeProfile();
  if(!key)return false;
  let remote;
  try {remote=await profileApi(key);}
  catch(error) {
    if(error.status!==404)return false;
    // Expired on the server: rebuild it from the rooms this device still knows.
    remote=await profileApi(key,{name:profileName(key)||plainNickname(),nickname:localStorage.getItem('tavolo:nickname'),add:savedSeats()});
  }
  const {download,upload,drop}=personal.mergeSeats(savedSeats(),remote);
  for(const seat of download)localStorage.setItem('tavolo:'+seat.code,seat.token);
  for(const room of drop) {
    localStorage.removeItem('tavolo:'+room);
    monitors.get(room)?.();
    monitors.delete(room);
    seenRooms.delete(room);
  }
  if(upload.length)remote=await profileApi(key,{add:upload});
  profileView=remote;
  rememberProfile(key,remote.name);
  if(remote.nickname&&!localStorage.getItem('tavolo:nickname'))localStorage.setItem('tavolo:nickname',remote.nickname);
  paintProfileButton();
  if(download.length||drop.length) {
    if(!state&&!code)render();else paintRooms();
    monitorRooms();
  }
  return true;
}
// Switching keeps every profile intact: this device's rooms stay with the profile they belong to.
async function switchProfile(key) {
  const current=activeProfile();
  if(current===key)return;
  if(current)await syncProfile();
  else if(savedSeats().length)await createProfile();
  for(const {code:room} of savedSeats())localStorage.removeItem('tavolo:'+room);
  localStorage.setItem(ACTIVE,key);
  rememberProfile(key);
  profileView=null;
  await syncProfile();
}
async function forgetProfile(key) {
  if(key===activeProfile()) {
    await syncProfile();
    for(const {code:room} of savedSeats())localStorage.removeItem('tavolo:'+room);
    localStorage.removeItem(ACTIVE);
  }
  localStorage.setItem(PROFILES,JSON.stringify(knownProfiles().filter(entry=>entry.key!==key)));
}
function paintProfileButton() {
  const button=document.querySelector('#profile-button');
  if(!button)return;
  const name=profileName(activeProfile());
  button.querySelector('.profile-name').textContent=name||'Profilo';
  button.setAttribute('aria-label','Profilo'+(name?': '+name:'')+', link personale e nickname');
  const hint=document.querySelector('.profile-hint');
  if(hint)hint.outerHTML=profileHint();
}
function profileHint() {
  const key=activeProfile();
  return '<button class="profile-hint" type="button" data-action="profile">'+icon('link')+(key?'<span>Profilo <strong>'+escape(profileName(key)||'senza nome')+'</strong> · copia il link personale per ritrovare queste partite su altri dispositivi</span>':'<span>Gioca da più dispositivi: crea il tuo profilo e il link personale</span>')+'</button>';
}
const profileAvatar=(key,name)=>'<span class="avatar seat-'+personal.profileHue(key)+'" aria-hidden="true">'+escape(Array.from(name||'?')[0].toLocaleUpperCase('it'))+'</span>';
function profileMarkup() {
  const key=activeProfile(), name=profileName(key), list=knownProfiles();
  const seats=savedSeats(),rooms=seats.length;
  const accounts=seats.map(({code})=>{
    const s=seenRooms.get(code);
    if(!s||s.closed||s.spectator||s.game.result!==null)return '';
    const balance=tableBalances(s)?.[s.side];
    if(balance==null)return '';
    return '<li>'+escape(s.roomName||catalog[s.game.id].name)+' · #'+code.slice(-4)+'<strong>'+tableValue(s.fund,balance)+'</strong></li>';
  }).join('');
  const card=key?
    '<section class="profile-card">'+profileAvatar(key,name)+'<form class="profile-name-form"><label for="profile-name">Nome del profilo</label><div class="form-row"><input id="profile-name" maxlength="40" autocomplete="off" value="'+escape(name)+'" placeholder="Per esempio: Davide · ufficio"><button class="outline">Salva</button></div>'+
    '<small>'+(rooms===1?'1 partita collegata':rooms+' partite collegate')+' · il profilo resta attivo 90 giorni dall’ultimo uso</small></form></section>'+
    '<div class="profile-link-box"><span class="profile-label">Link personale</span><code id="profile-link">'+escape(personal.maskedLink(location.origin,key))+'</code>'+
    '<div class="profile-link-actions"><button type="button" class="primary" data-profile="copy">'+icon('copy')+'Copia link</button>'+(navigator.share?'<button type="button" class="outline" data-profile="share">'+icon('send')+'Invia</button>':'')+'</div>'+
    '<p class="profile-warning">Aprilo su un altro dispositivo, browser o app per ritrovare le tue partite. Tienilo per te: chi lo apre entra nel profilo e gioca al tuo posto.</p></div>':
    '<section class="profile-empty"><p>Su questo dispositivo non c’è ancora un profilo. Si crea da solo con la prima partita, oppure crealo adesso per avere subito il link personale.</p><button type="button" class="primary" data-profile="create">Crea il mio profilo</button></section>';
  const others=list.length?'<h3>Profili su questo dispositivo</h3><ul class="profile-list">'+list.map(entry=>'<li'+(entry.key===key?' aria-current="true"':'')+'>'+profileAvatar(entry.key,entry.name)+
    '<span><strong>'+escape(entry.name||'Senza nome')+'</strong><small>'+(entry.key===key?'In uso adesso':'Chiave …'+entry.key.slice(-4))+'</small></span>'+
    (entry.key===key?'':'<button type="button" class="outline" data-profile="use" data-key="'+entry.key+'">Usa</button>')+
    '<button type="button" class="link" data-profile="forget" data-key="'+entry.key+'">Dimentica</button></li>').join('')+'</ul>':'';
  return '<div class="profile-dialog"><h2>Il tuo <em>profilo</em></h2><p class="profile-lead">Il profilo raccoglie le tue partite e il tuo nickname, senza password. Con il link personale lo riapri ovunque e ritrovi le partite in corso.</p>'+
    card+(accounts?'<h3>Saldi virtuali per partita</h3><ul class="fund-awards">'+accounts+'</ul>':'')+others+
    '<details class="profile-more"><summary>Apri un profilo con il link personale</summary><form class="profile-open"><div class="form-row"><input id="profile-paste" autocomplete="off" placeholder="Incolla qui il link personale"><button class="primary">Apri</button></div></form></details>'+
    '<details class="profile-more"><summary>Crea un altro profilo</summary><form class="profile-new"><div class="form-row"><input id="profile-new-name" maxlength="40" autocomplete="off" placeholder="Nome del nuovo profilo"><button class="outline">Crea e usa</button></div><small>Le partite del profilo attuale restano raggiungibili dal suo link.</small></form></details>'+
    '<div class="profile-footer"><button type="button" class="outline" data-profile="nickname">'+icon('profile')+'Cambia nickname</button></div>'+
    '<p class="error profile-error" role="alert"></p></div>';
}
function profileDialog() {
  showModal(profileMarkup());
  const box=modal.querySelector('.profile-dialog'), error=box.querySelector('.profile-error');
  const fail=message=>{error.textContent=message;};
  box.querySelector('.profile-name-form')?.addEventListener('submit',async e=>{
    e.preventDefault();
    const key=activeProfile(), name=box.querySelector('#profile-name').value.trim();
    try {
      profileView=await profileApi(key,{name});
      rememberProfile(key,profileView.name);
      paintProfileButton();
      toast('Nome del profilo salvato.');
      profileDialog();
    } catch(failure) {fail(failure.message);}
  });
  box.querySelector('.profile-open').addEventListener('submit',async e=>{
    e.preventDefault();
    const key=personal.keyFromText(box.querySelector('#profile-paste').value);
    if(!key){fail('Incolla il link personale completo, quello che contiene #profilo=.');return;}
    try {
      const view=await profileApi(key);
      await switchProfile(key);
      noticeAfterReload('Profilo «'+(view.name||'senza nome')+'» attivo.');
      location.assign('/?vista=partite');
    } catch(failure) {fail(failure.status===404?'Questo link non corrisponde a un profilo attivo. Potrebbe essere scaduto.':failure.message);}
  });
  box.querySelector('.profile-new').addEventListener('submit',async e=>{
    e.preventDefault();
    const name=box.querySelector('#profile-new-name').value.trim();
    if(!name){fail('Dai un nome al nuovo profilo.');return;}
    try {
      const key=random(32);
      const view=await profileApi(key,{name,nickname:localStorage.getItem('tavolo:nickname'),add:[]});
      rememberProfile(key,view.name);
      await switchProfile(key);
      noticeAfterReload('Nuovo profilo «'+view.name+'» attivo. Copia il suo link personale dal menu Profilo.');
      location.assign('/?vista=partite');
    } catch(failure) {fail(failure.message);}
  });
  // Refresh the count of linked rooms once the profile is in sync.
  if(activeProfile())syncProfile().then(changed=>{if(changed&&modal.open&&modal.querySelector('.profile-dialog'))modal.querySelector('.profile-card small').textContent=(savedSeats().length===1?'1 partita collegata':savedSeats().length+' partite collegate')+' · il profilo resta attivo 90 giorni dall’ultimo uso';});
}
modal.addEventListener('click',async e=>{
  const button=e.target.closest('[data-profile]');
  if(!button)return;
  const action=button.dataset.profile, key=button.dataset.key, error=modal.querySelector('.profile-error');
  try {
    if(action==='copy'||action==='share') {
      const link=personal.profileLink(location.origin,activeProfile());
      if(action==='share'){await navigator.share({title:'Tavolo · il mio profilo',url:link});return;}
      try {await navigator.clipboard.writeText(link);toast('Link personale copiato. Aprilo sugli altri dispositivi per ritrovare le partite.');}
      catch {
        const code=modal.querySelector('#profile-link');
        code.outerHTML='<input id="profile-link" readonly aria-label="Link personale" value="'+escape(link)+'">';
        modal.querySelector('#profile-link').select();
      }
    } else if(action==='create') {
      await createProfile();
      profileDialog();
    } else if(action==='use') {
      button.disabled=true;
      await switchProfile(key);
      noticeAfterReload('Profilo «'+(profileName(key)||'senza nome')+'» attivo.');
      location.assign('/?vista=partite');
    } else if(action==='forget') {
      if(!button.dataset.confirm) {
        button.dataset.confirm='1';
        button.textContent=key===activeProfile()?'Conferma: esci da questo profilo':'Conferma';
        setTimeout(()=>{if(button.isConnected){delete button.dataset.confirm;button.textContent='Dimentica';}},5000);
        return;
      }
      const wasActive=key===activeProfile();
      await forgetProfile(key);
      const message='Profilo dimenticato su questo dispositivo. Il suo link personale continua a funzionare.';
      if(wasActive){noticeAfterReload(message);location.assign('/?vista=partite');}
      else {toast(message);profileDialog();}
    } else if(action==='nickname') {
      modal.close();
      renameDialog();
    }
  } catch(failure) {if(error)error.textContent=failure.message;}
});
// Arriving from a personal link: adopt that profile, then drop the key from the address bar.
const linkKey=personal.keyFromText(location.hash);
if(location.hash.includes('profilo='))history.replaceState(history.state,'',location.pathname+location.search);
async function startProfile() {
  if(linkKey&&linkKey!==activeProfile()) {
    try {
      const view=await profileApi(linkKey);
      await switchProfile(linkKey);
      const message='Profilo «'+(view.name||'senza nome')+'» attivo: qui trovi le sue partite.';
      if(code)toast(message);else noticeAfterReload(message);
      return;
    } catch(failure) {
      toast(failure.status===404?'Il link personale non corrisponde a un profilo attivo. Potrebbe essere scaduto.':'Impossibile aprire il profilo. Riprova più tardi.');
    }
  }
  // Players from before profiles existed: gather this device's rooms into one.
  if(!activeProfile()&&savedSeats().length)await createProfile().catch(()=>{});
  await syncProfile();
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&activeProfile()&&Date.now()-lastProfileSync>20000)syncProfile();});
paintProfileButton();
const fxToggle=document.querySelector('#fx-toggle');
function syncFxToggle() {
  const full=fx.motionLevel()==='full', locked=fx.systemReduced();
  fxToggle.setAttribute('aria-pressed',String(full));
  fxToggle.disabled=locked;
  fxToggle.title=locked?'Movimento ridotto dalle impostazioni di sistema':full?'Effetti attivi · clic per ridurli':'Effetti ridotti · clic per attivarli';
  const compact=app.querySelector('[data-action="room-effects"]');
  if(compact){
    compact.setAttribute('aria-pressed',String(full));
    compact.disabled=locked;
    compact.title=fxToggle.title;
  }
}
function toggleEffects(button){
  fx.setMotionLevel(fx.motionLevel()==='full'?'calm':'full');
  syncFxToggle();
  toast(fx.lively()?'Effetti e animazioni attivi.':'Effetti ridotti al minimo.');
  fx.sparkle(button,fx.palettes.oro,16);
}
fxToggle.addEventListener('click',()=>toggleEffects(fxToggle));
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',syncFxToggle);
fx.applyMotionLevel();
syncFxToggle();
const soundToggle=document.querySelector('#sound-toggle');
function syncSoundToggle() {
  const on=sound.soundOn();
  soundToggle.setAttribute('aria-pressed',String(on));
  soundToggle.querySelector('.sound-label').textContent=on?'Audio':'Muto';
  soundToggle.title=on?'Disattiva tutti i suoni':'Attiva tutti i suoni';
}
soundToggle.addEventListener('click',()=>{
  sound.setSound(!sound.soundOn());
  toast(sound.soundOn()?'Audio attivo.':'Tutti i suoni sono disattivati.');
  if(sound.soundOn())sound.play('chime',{delay:60});
});
sound.onSoundChange(syncSoundToggle);
syncSoundToggle();
// Game tiles lean towards the pointer and catch the lamp light.
let hoverFrame=0, hoverTile=null, hoverX=0, hoverY=0;
app.addEventListener('pointermove',e=>{
  if(state||e.pointerType!=='mouse'||!fx.lively())return;
  const tile=e.target.closest?.('.cards .card');
  if(!tile)return;
  hoverTile=tile;hoverX=e.clientX;hoverY=e.clientY;
  if(!hoverFrame)hoverFrame=requestAnimationFrame(()=>{
    hoverFrame=0;
    const target=hoverTile;
    if(!target?.isConnected)return;
    const r=target.getBoundingClientRect(), x=(hoverX-r.left)/r.width, y=(hoverY-r.top)/r.height;
    target.style.setProperty('--rx',((.5-y)*7).toFixed(2)+'deg');
    target.style.setProperty('--ry',((x-.5)*9).toFixed(2)+'deg');
    target.style.setProperty('--mx',(x*100).toFixed(1)+'%');
    target.style.setProperty('--my',(y*100).toFixed(1)+'%');
  });
});
app.addEventListener('pointerout',e=>{
  const tile=e.target.closest?.('.cards .card');
  if(tile&&!tile.contains(e.relatedTarget)){
    if(tile===hoverTile)hoverTile=null;
    tile.style.removeProperty('--rx');tile.style.removeProperty('--ry');
  }
});
// R turns the ship being placed, also while it is dragged.
document.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()!=='r'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]')||modal.open)return;
  const rotate=app.querySelector('.navy-setup [data-action="rotate"]');
  if(!rotate)return;
  e.preventDefault();
  if(drag&&!draft[editingShip]) {
    vertical=!vertical;
    drag.marker.classList.toggle('vertical',vertical);
    preview(hoverAt);
  } else rotate.click();
});
document.addEventListener('keydown',e=>{
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]')||modal.open)return;
  const search=document.querySelector('#game-search');
  if(!search)return;
  e.preventDefault();
  search.focus();
  search.select();
});
render();
try {
  const message=sessionStorage.getItem('tavolo:notice');
  if(message){sessionStorage.removeItem('tavolo:notice');toast(message);}
} catch {}
// A personal link, or a room link on a device that has not synced yet, waits for the profile.
if(linkKey||(code&&!token&&activeProfile())) {
  startProfile().finally(()=>{
    if(code)token=localStorage.getItem('tavolo:'+code);
    if(linkKey&&!code)location.replace('/?vista=partite');
    else {render();monitorRooms();if(!token&&watchParam)startWatching();else restoreRoom();}
  });
} else {
  monitorRooms();
  if(code&&!token&&watchParam)startWatching();else restoreRoom();
  startProfile();
}
