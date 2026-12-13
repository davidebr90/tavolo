import {icon} from './icons.mjs';

// Reuse the commands already available to this player. No move is sent on right-click.
export function installTableMenu({app,toast,save,canSave}){
  const menu=document.createElement('div');
  menu.className='table-menu file-actions';
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','Azioni del tavolo');
  menu.hidden=true;
  document.body.append(menu);
  let origin;
  function close(restore=false){
    if(menu.hidden)return;
    menu.hidden=true;
    if(restore&&origin?.isConnected)origin.focus({preventScroll:true});
    menu.replaceChildren();
  }
  function entry(name,label,run){
    const button=document.createElement('button');
    button.type='button';
    button.setAttribute('role','menuitem');
    button.tabIndex=-1;
    button.innerHTML=icon(name);
    button.append(label);
    button.onclick=()=>{close(true);run();};
    menu.append(button);
  }
  function proxy(selector,name,label){
    const button=app.querySelector(selector);
    if(button&&!button.disabled)entry(name,label,()=>app.querySelector(selector)?.click());
  }
  document.addEventListener('contextmenu',e=>{
    if(!document.body.classList.contains('in-room')||e.target.closest('input,textarea,select,[contenteditable],dialog,.chat-panel,a'))return;
    e.preventDefault();
    close();
    if(!e.target.closest('.room-layout,.waiting')||e.target.closest('.side-dock')||
      document.documentElement.classList.contains('holding-piece'))return;
    origin=e.target.closest('button,[tabindex]')??document.activeElement;
    const playing=app.querySelector('#tab-play[aria-selected=true]');
    proxy(playing?'#tab-rules':'#tab-play',playing?'book':'board',playing?'Regole del gioco':'Torna alla partita');
    proxy('[data-action="card-hints"]','eye',app.querySelector('[data-action="card-hints"][aria-pressed=true]')?'Nascondi nomi carte':'Mostra nomi carte');
    proxy('[data-action="cancel"]','close','Annulla selezione');
    proxy('[data-club="reset"]','close','Annulla selezione');
    proxy('[data-action="moves"]','history','Cronologia mosse');
    proxy('#chat-toggle','chat',app.querySelector('#chat-panel')?'Chiudi chat':'Apri chat');
    proxy('[data-action="invite"]','link','Copia invito');
    if(canSave())entry('save','Salva partita',save);
    if(document.fullscreenEnabled)entry('expand',document.fullscreenElement?'Esci da schermo intero':'Schermo intero',async()=>{
      try{
        if(document.fullscreenElement)await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      }catch{toast('Schermo intero non disponibile.');}
    });
    if(!menu.childElementCount)return;
    menu.hidden=false;
    const view=window.visualViewport;
    const left=view?.offsetLeft??0,top=view?.offsetTop??0;
    const width=view?.width??innerWidth,height=view?.height??innerHeight;
    menu.style.maxHeight=Math.max(44,height-16)+'px';
    menu.style.maxWidth=Math.max(44,width-16)+'px';
    const box=origin?.getBoundingClientRect();
    const x=e.clientX||box?.left||left,y=e.clientY||box?.bottom||top;
    menu.style.left=Math.max(left+8,Math.min(x,left+width-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(top+8,Math.min(y,top+height-menu.offsetHeight-8))+'px';
    menu.firstElementChild.focus({preventScroll:true});
  });
  menu.addEventListener('keydown',e=>{
    const list=[...menu.children],i=list.indexOf(document.activeElement);
    const target={ArrowDown:(i+1)%list.length,ArrowUp:(i+list.length-1)%list.length,Home:0,End:list.length-1}[e.key];
    if(e.key==='Escape'||e.key==='Tab'){close(true);}
    else if(target!==undefined)list[target].focus();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  document.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))close();},true);
  document.addEventListener('focusin',e=>{if(!menu.contains(e.target))close();});
  window.addEventListener('scroll',()=>close(),{passive:true});
  window.addEventListener('resize',()=>close());
  window.addEventListener('blur',()=>close());
  return close;
}
