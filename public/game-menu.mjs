import {officeLabel} from './offices.mjs';
import {icon} from './icons.mjs';
import {catalog} from './catalog.mjs';
import {savedSeats,roomStatus} from './rooms.mjs';

export function commands(s){
  const item=(key,glyph,label,disabled=false)=>'<button type="button" data-file="'+key+'" '+(disabled?'disabled':'')+'>'+icon(glyph)+label+'</button>';
  return '<nav class="file-actions" aria-label="Gestione partite">'+
    '<a href="/?vista=giochi">'+icon('plus')+'Nuova partita</a>'+
    (s&&!s.spectator?item('save','save','Salva partita',s.closed||s.game.result!==null):'')+
    item('load','folder','Carica partita')+
    (s?.canRestore?item('restore','restore','Ripristina posizione'):'')+
    '<a href="/?vista=uffici">'+icon('rooms')+'Uffici</a>'+
    (s?.office?'<a href="/?vista=uffici&ufficio='+s.office+'">'+icon('enter')+officeLabel(s.office)+'</a>':'')+
    item('join','link','Apri un invito')+
    item('rooms','board','Partite aperte')+
    '<a href="/?vista=partite">'+icon('history')+'Le mie partite</a>'+item('logout','close','Esci dal portale')+'</nav>';
}

const when=time=>new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short'}).format(time);
export function roomList(mode,seen,unavailable,current,escape){
  const saving=mode==='load';
  const rooms=savedSeats().map(({code})=>({code,s:seen.get(code)}));
  const pending=rooms.some(({code,s})=>!s&&!unavailable.has(code));
  const rows=rooms.filter(({s})=>s&&!s.closed&&(s.game.result===null||(saving&&s.canRestore)))
    .sort((a,b)=>saving?(b.s.savedAt??0)-(a.s.savedAt??0):(b.s.maxPlayers-b.s.players.length)-(a.s.maxPlayers-a.s.players.length));
  return rows.map(({s,code})=>{
    const game=s.game.id==='scopa'&&s.maxPlayers===4?'Scopone scientifico':catalog[s.game.id].name;
    const free=s.maxPlayers-s.players.length;
    const text=saving?(s.savedAt?when(s.savedAt)+' · '+(s.canRestore?'Posizione salvata':'Stato attuale'):'Automatico · '+roomStatus(s).label):
      s.maxPlayers===1?roomStatus(s).label:s.players.length+'/'+s.maxPlayers+' posti · '+(free?free+(free===1?' libero':' liberi'):roomStatus(s).label);
    const title=(s.roomName?s.roomName+' · ':'')+game;
    const restore=saving&&s.canRestore;
    const label=restore?'Carica':code===current?'Torna al tavolo':'Apri';
    const attrs=code===current?'button type="button" data-file="'+(restore?'restore':'back')+'"':'a href="/?stanza='+code+(restore?'&amp;carica=1':'')+'"';
    return '<li><div><strong>'+escape(title)+'</strong><small>'+escape(text)+'</small><small>'+escape(s.players.join(' · '))+'</small></div><'+attrs+' class="outline">'+label+'</'+(code===current?'button':'a')+'></li>';
  }).join('')+(pending?'<li>Verifica delle partite…</li>':rows.length?'':'<li>'+(saving?'Non ci sono partite da caricare.':'Non hai partite aperte.')+'</li>');
}
export const checkpointTime=when;
