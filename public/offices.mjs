import {amount} from './fund.mjs';
import {gameRank,gameTitle} from './catalog.mjs';
import {icon} from './icons.mjs';
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
const key=localStorage.getItem('office-key')||random();
localStorage.setItem('office-key',key);
const query=new URLSearchParams(location.search);
const number=n=>Number.isInteger(+n)&&+n>0&&+n<=9999?+n:0;
export const currentOffice=number(query.get('ufficio'))||number(sessionStorage.getItem('office'))||1;
const selected=number(query.get('ufficio'));
const names=new Map();
const label=n=>names.get(n)||'Ufficio';
export const officeLabel=n=>'<span data-office-title="'+n+'">'+esc(label(n))+'</span>';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const localName=()=>localStorage.getItem('office-name')||'';
const own=code=>localStorage.getItem('tavolo:'+code);
const pendingKey=code=>'request:'+code;
async function call(url,token,data,admin=false){
  const res=await fetch(url,{headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(admin?{'X-Office-Key':key}:{})},
    method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(9000)});
  if(res.status===401){location.reload();throw Error('Accesso scaduto.');}
  const result=await res.json();
  if(!res.ok||result.error)throw Error(result.error||'Riprova tra poco.');
  return result;
}
async function list(id,data){
  const result=await call('/api/offices?id='+id,key,data);
  for(const o of result.items)names.set(o.id,o.title);
  for(const el of document.querySelectorAll('[data-office-title]'))el.textContent=label(+el.dataset.officeTitle);
  return result;
}
const seat=(code,token,data,admin=false)=>call('/api/rooms/'+code+'/seat',token,data,admin);
export async function registerOffice(name,id=currentOffice,create=false,details={}){
  const data=await list(id,{name,id,create,...details});
  localStorage.setItem('office-name',name);
  sessionStorage.setItem('office',data.selected);
  return data.selected;
}
export function officeHome(){
  return `<section class="offices"><div class="office-title"><div><span class="eyebrow">Area condivisa</span><h1>${selected?label(selected):'Uffici'}</h1></div>
    ${selected?'<a class="outline" href="/?vista=uffici">Tutti gli uffici</a>':'<button class="primary" data-office="create">'+icon('plus')+'Nuovo ufficio</button>'}</div>
    <div id="office-list" aria-busy="true">Caricamento…</div></section>`;
}
const vote=(code,q,bot,admin=false,context='')=>`<div class="office-vote"><span>${context?'<small>'+esc(context)+'</small><br>':''}<b>${esc(q.name)}</b> chiede il posto di ${esc(bot)} · n. ${q.seat+1}</span>${q.voted?'<small>Voto registrato</small>':'<button class="primary" data-vote="approve">Accetta</button>'}<button class="outline" data-vote="decline">Rifiuta</button><input type="hidden" value="${code}" data-id="${q.id}" data-admin="${admin}"></div>`;
const editButton=o=>o.admin?'<button class="outline" data-edit-office="'+o.id+'">Modifica</button>':'';
const description=o=>o.description?'<p class="office-description">'+esc(o.description)+'</p>':'';
function content({items,tables}){
  if(!selected)return `<p>Entra con il tuo nome per giocare o seguire una partita.</p><div class="office-grid">${items.map(o=>`<article><div class="office-meta">${icon('rooms')} ${o.count} ${o.count===1?'partita':'partite'} · ${o.members.length} ${o.members.length===1?'membro':'membri'}</div><h2>${esc(o.title||label(o.id))}</h2>${description(o)}<p>${esc(o.members.slice(0,5).join(' · ')||'Nessun membro')}</p><div class="office-links"><button class="outline" data-office="${o.id}">Entra ${icon('enter')}</button>${editButton(o)}</div></article>`).join('')}</div>`;
  const office=items.find(o=>o.id===selected);
  if(!office)return '<p>Ufficio non trovato.</p>';
  const heading=document.querySelector('.office-title');
  heading.querySelector('h1').textContent=office.title||label(selected);
  heading.querySelector('.eyebrow').textContent='Ufficio';
  if(!office.joined)return '<button class="primary" data-office="'+selected+'">Entra in ufficio</button>';
  sessionStorage.setItem('office',selected);
  return `${description(office)}<div class="office-members"><div><b>Membri</b> ${office.admin?' · Sei amministratore':''}<p>${esc(office.members.join(' · '))}</p></div>${editButton(office)}<a class="primary" href="/?vista=giochi&ufficio=${selected}">${icon('plus')}Nuova partita</a></div>
    <h2>Partite aperte · ${tables.length}</h2><div class="office-grid">${tables.slice().sort((a,b)=>gameRank(a.game)-gameRank(b.game)).map(t=>{
      const playing=own(t.code),waiting=localStorage.getItem(pendingKey(t.code)),free=t.capacity-t.players.length;
      return `<article><div class="office-meta">${free?'In attesa':'In corso'} · ${t.players.length} / ${t.capacity}${t.fund?' · Fondo virtuale '+amount(t.fund):''}</div><h2>${esc(gameTitle(t.game,t.capacity,t.variant))}</h2><p>${t.title?'<strong>'+esc(t.title)+'</strong><br>':''}${t.players.map((n,i)=>esc(n)+(t.bots[i]?' · PC':'')).join(' / ')}</p>
      <div class="office-links">${playing?'<a class="primary" href="/?stanza='+t.code+'">Riprendi</a>':(free?'<button class="primary" data-sit="'+t.code+'">Partecipa</button>':'')+'<a class="outline" href="/?stanza='+t.code+'&guarda=1">Guarda</a>'}</div>
      ${playing||free?'':waiting?'<small role="status">Richiesta inviata · In attesa di conferma</small>':t.bots.map((bot,i)=>bot?`<button class="outline" data-replace="${t.code}" data-index="${i}">Chiedi il posto di ${esc(t.players[i])} · ${i+1}</button>`:'').join('')}
      ${t.requests.map(q=>vote(t.code,q,t.players[q.seat],true)).join('')}</article>`;
    }).join('')||'<p>Nessuna partita aperta. Scegli un gioco per iniziare.</p>'}</div>`;
}
export function officeControls({showModal,modal,toast,remember}){
  if(query.get('vista')==='giochi'||query.has('stanza'))list(currentOffice).catch(()=>{});
  const notifications=document.createElement('aside');
  notifications.className='requests';
  notifications.setAttribute('aria-live','polite');
  document.body.append(notifications);
  const notices=new Map();
  let active='',refreshing=false,items=[];
  async function refresh(){
    const el=document.querySelector('#office-list');
    if(!el||refreshing||document.hidden)return;
    refreshing=true;
    try{
      const data=await list(selected);
      if(!el.isConnected)return;
      items=data.items;
      const html=content(data);
      if(html!==active||el.hasAttribute('aria-busy')){el.innerHTML=html;active=html;el.removeAttribute('aria-busy');}
    }catch(e){if(el.hasAttribute('aria-busy'))el.textContent=e.message;}
    finally{refreshing=false;}
  }
  async function wait(code,token){
    try{
      const {status}=await seat(code,token,{action:'status'});
      if(status==='pending')return;
      if(status==='accepted'){
        remember(code,token);
        toast('Posto confermato. Puoi entrare nella partita.');
        if((document.querySelector('#office-list')&&selected||query.get('stanza')===code)&&!document.hidden)location.assign('/?stanza='+code);
      }else toast('Richiesta rifiutata o scaduta.');
    }catch(e){if(e.name!=='Error')return;toast(e.message);}
    localStorage.removeItem(pendingKey(code));
    refresh();
  }
  function check(){
    if(document.hidden)return;
    refresh();
    for(const k of Object.keys(localStorage))if(/^request:[0-9a-f]{24}$/.test(k))wait(k.slice(8),localStorage.getItem(k));
  }
  setInterval(check,4000);
  document.addEventListener('visibilitychange',check);
  document.addEventListener('click',async e=>{
    const button=e.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.office||d.editOffice){
      const edit=!!d.editOffice,create=d.office==='create';
      const office=items.find(o=>o.id===Number(d.editOffice||d.office));
      const title=create?'Nuovo ufficio':edit?'Modifica '+esc(office.title):esc(office?.title||label(+d.office));
      const details=edit||create?`<label>Nome ufficio<input name="title" maxlength="48" required pattern=".*[^ ]+.*" placeholder="Es. Ufficio Aurora" value="${esc(office?.title||'')}"></label>
        <label>Descrizione<textarea name="description" rows="3" maxlength="240" placeholder="Quali giochi preferite? Quando vi trovate?">${esc(office?.description||'')}</textarea></label>`:'';
      showModal(`<form class="office-form"><h2>${title}</h2>${edit?'':'<label>Il tuo nome<input name="member" required maxlength="24" autofocus value="'+esc(localName())+'"></label>'}
        ${details}<p role="alert"></p><button class="primary">${create?'Crea ed entra':edit?'Salva modifiche':'Entra'}</button></form>`);
      const form=modal.querySelector('.office-form');
      form.querySelector('input').focus();
      form.onsubmit=async ev=>{
        ev.preventDefault();form.querySelector('button').disabled=true;
        const {member,...fields}=Object.fromEntries(new FormData(form));
        try{
          if(edit){
            await list(office.id,{action:'edit',...fields});
            modal.close();toast('Ufficio aggiornato.');refresh();return;
          }
          const id=await registerOffice(member.trim(),+d.office||1,create,fields);
          location.assign('/?vista=uffici&ufficio='+id);
        }catch(error){form.querySelector('p').textContent=error.message;form.querySelector('button').disabled=false;}
      };
    }
    if(!d.sit&&!d.replace&&!d.vote)return;
    button.disabled=true;
    try{
      if(d.vote){
        const row=button.closest('.office-vote'),input=row.querySelector('input'),code=input.value;
        const {status}=await seat(code,own(code)||random(),{id:input.dataset.id,action:d.vote},true);
        row.remove();
        toast(status==='accepted'?'Posto assegnato.':status==='voted'?'Voto registrato.':'Richiesta rifiutata.');
      }else{
        const code=d.sit||d.replace,token=random(),name=localName();
        if(d.sit){
          await call('/api/rooms/'+code+'/join',token,{name});
          remember(code,token);
          location.assign('/?stanza='+code);
        }else{
          await seat(code,token,{action:'ask',name,seat:+d.index});
          localStorage.setItem(pendingKey(code),token);
          toast('Richiesta inviata ai giocatori.');
        }
      }
      refresh();
    }catch(error){toast(error.message);button.disabled=false;}
  });
  return {refresh,notify(code,state){
    if(!code)return;
    if(state?.requests?.length&&!state.closed&&state.game.result===null)notices.set(code,state);
    else notices.delete(code);
    const html=[...notices].map(([id,s])=>s.requests.map(q=>vote(id,q,s.players[q.seat],false,label(s.office)+' · '+gameTitle(s.game.id,s.maxPlayers,s.game.variant))).join('')).join('');
    if(html!==notifications.innerHTML)notifications.innerHTML=html;
  }};
}
