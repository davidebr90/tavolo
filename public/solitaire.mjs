import {loadDeck} from './club-table.mjs';
import {lively} from './motion.mjs';
const patterns={rubino:'Rubino',notte:'Notte',bosco:'Bosco',sole:'Sole'};
let back=localStorage.getItem('tavolo:back');
if(!Object.hasOwn(patterns,back))back='notte';
export const soloId=id=>id==='klondike'||id==='golf';
const rank=(c,n)=> (n===13?['A','2','3','4','5','6','7','8','9','10','J','Q','K']:['A','2','3','4','5','6','7','F','C','R'])[c%n];
const symbols=n=>n===13?['♣','♦','♥','♠']:['D','C','B','S'];
const suitName=n=>n===13?['fiori','quadri','cuori','picche']:['denari','coppe','bastoni','spade'];

export function solitaire(g,playingCard){
  const golf=g.id==='golf',n=g.size,ended=g.result!==null;
  if(n===13)loadDeck();
  const backFace='<span class="sol-back" aria-hidden="true"></span>';
  function face(c,covered=false){
    const suit=Math.floor(c/n),pip=rank(c,n)+symbols(n)[suit];
    const ink=(n===13?suit===1||suit===2:suit<2)?' red':'';
    return '<span class="sol-face'+ink+(n===13?' printed" data-face="'+c:'')+'">'+
      (n===10?playingCard('scopa',c):'')+'<b class="sol-index">'+pip+'</b>'+
      (covered?'<b class="sol-strip">'+pip+'</b>':'')+'</span>';
  }
  const card=(c,covered=false)=>'<button class="sol-card" data-sol="'+c+'" aria-label="'+rank(c,n)+' di '+suitName(n)[Math.floor(c/n)]+'">'+face(c,covered)+'</button>';
  const remaining=g.columns.reduce((a,p)=>a+p.length,0);
  const progress=golf?(ended?'7 / 7 colonne':remaining+' da togliere'):g.bases.reduce((a,c)=>a+(c===null?0:c%n+1),0)+' / '+4*n;
  const hint=ended?'Completato!':!g.legal.length&&!g.remaining&&(golf||g.waste===null)?'Nessuna mossa · Annulla o ricomincia':
    golf?'Tocca una carta di valore adiacente':'Alterna i colori · Assi sulle basi';
  const adjacent=golf?[g.waste%n-1,g.waste%n+1].filter(v=>v>=0&&v<n).map(v=>rank(v,n)).join(' o '):'';
  const top='<button class="sol-stock" data-solo-action="draw" aria-label="'+(ended?'Partita conclusa':g.remaining?'Pesca':golf?'Mazzo esaurito':'Ricicla')+'" '+(ended||!g.remaining&&(golf||g.waste===null)?'disabled':'')+'>'+
    (g.remaining?backFace:golf?'–':'↻')+'<small>'+g.remaining+'</small></button>'+
    '<div class="sol-slot" data-place="11">'+(g.waste===null?'':card(g.waste))+'</div>'+
    (golf?'<div class="sol-golf-info">'+(ended?'Tavolo libero<strong>'+g.moves+' mosse</strong>':'Puoi giocare<strong>'+adjacent+'</strong>')+'</div>':'<span></span>'+g.bases.map((c,i)=>
      '<button class="sol-slot" data-place="'+(i+7)+'" aria-label="Base di '+suitName(n)[i]+'" '+(c===null?'':'data-sol="'+c+'"')+'>'+
        (c===null?symbols(n)[i]:face(c))+'</button>').join(''));
  const columns=g.columns.map((p,i)=>{
    const layers=Math.max(1,p.length-1);
    return '<div class="sol-column" data-place="'+i+'" style="--layers:'+layers+'">'+
      (p.length?p.map((c,j)=>'<div class="sol-layer" style="--i:'+j+'">'+(c===null?backFace:card(c,j<p.length-1))+'</div>').join(''):
        '<button aria-label="Colonna libera '+(i+1)+'" class="sol-empty">'+(golf?'✓':n===13?'K':'R')+'</button>')+'</div>';
  }).join('');
  return '<section class="solo" data-solo="'+g.id+'" data-back="'+back+'" data-deck="'+g.deck+'">'+
    '<div class="sol-tools"><button class="outline" data-solo-action="setup">Mazzo · '+patterns[back]+'</button><span>'+g.moves+(g.moves===1?' mossa':' mosse')+'</span>'+
    '<button class="outline" data-solo-action="undo" '+(!g.canUndo||ended?'disabled':'')+'>↶ Annulla</button>'+
    '<button class="outline" data-solo-action="new">Nuova</button></div>'+
    '<div class="table-rail sol-board"><div class="sol-top">'+top+'</div><div class="sol-columns">'+columns+'</div></div>'+
    '<div class="sol-caption"><span role="status">'+hint+'</span><strong>'+progress+'</strong></div></section>';
}

export function setupSolo(g,modal,showModal,send,newDeal){
  showModal('<h2>'+(newDeal?'Nuova partita':'Personalizza il mazzo')+'</h2><div class="sol-settings">'+
    '<div class="sol-patterns">'+Object.entries(patterns).map(([id,label])=>'<button data-back="'+id+'" aria-pressed="'+(id===back)+'"><span class="sol-back"></span>'+label+'</button>').join('')+'</div>'+
    '<label>Carte<select><option value="poker">Poker · 52 carte</option><option value="italiano">Italiane · 40 carte</option></select></label>'+
    '<p role="status"></p><button class="primary" data-sol-apply></button></div>');
  const select=modal.querySelector('.sol-settings select'),apply=modal.querySelector('[data-sol-apply]');
  select.value=g.deck;
  let pattern=back;
  const refresh=()=>{
    const reset=newDeal||select.value!==g.deck;
    apply.textContent=reset?'Inizia nuova partita':'Applica';
    modal.querySelector('.sol-settings p').textContent=reset?'La partita corrente verrà sostituita.':'Puoi cambiare il dorso senza perdere le mosse.';
  };
  for(const b of modal.querySelectorAll('.sol-patterns button'))b.onclick=()=>{
    pattern=b.dataset.back;
    for(const el of b.parentElement.children)el.setAttribute('aria-pressed',String(el===b));
  };
  select.onchange=refresh;
  refresh();
  apply.onclick=()=>{
    back=pattern;
    localStorage.setItem('tavolo:back',back);
    document.querySelector('.solo').dataset.back=back;
    document.querySelector('[data-solo-action=setup]').textContent='Mazzo · '+patterns[back];
    modal.close();
    if(newDeal||select.value!==g.deck)send({type:'restart',deck:select.value});
  };
}

export function bindSolo(root,g,active,send,setup){
  const board=root.querySelector('.sol-board'),status=root.querySelector('.sol-caption span');
  if(!board||!active)return;
  if(g.result!==null)board.querySelectorAll('button').forEach(button=>button.disabled=true);
  const hint=status.textContent;
  let selected=null,drag=null,ignore=false;
  const golf=g.id==='golf';
  function select(c){
    selected=c;
    root.querySelectorAll('.chosen,.target').forEach(el=>el.classList.remove('chosen','target'));
    if(c===null){status.textContent=hint;return;}
    root.querySelector('[data-sol="'+c+'"]').classList.add('chosen');
    const moves=g.legal.filter(m=>m.card===c);
    for(const m of moves)root.querySelector('[data-place="'+m.to+'"]').classList.add('target');
    status.textContent=moves.length?'Scegli una destinazione illuminata':'Nessuna destinazione per questa carta';
  }
  function move(card,to){
    if(!g.legal.some(m=>m.card===card&&m.to===to))return false;
    send({card,to});return true;
  }
  // A swipe may suppress the next synthetic click on mobile. Commit a
  // short tap at release and discard only its compatibility mouse event.
  let touch=null;
  root.addEventListener('pointerdown',e=>{
    touch=e.pointerType==='touch'&&e.isPrimary?{x:e.clientX,y:e.clientY,id:e.pointerId}:null;
  },true);
  root.addEventListener('pointerup',e=>{
    if(touch?.id!==e.pointerId||ignore||Math.hypot(e.clientX-touch.x,e.clientY-touch.y)>=7)return;
    touch=null;
    activate(e);
  });
  root.onclick=e=>{
    if(ignore||e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents)return;
    activate(e);
  };
  function activate(e){
    if(!active()||e.target.closest('button:disabled'))return;
    const a=e.target.closest('[data-solo-action]')?.dataset.soloAction;
    if(a){if(a==='setup'||a==='new')setup(a==='new');else send({type:a});return;}
    const item=e.target.closest('[data-sol]'),dest=e.target.closest('[data-place]');
    if(!dest)return;
    const c=item?Number(item.dataset.sol):null;
    if(golf){
      if(c!==null&&!move(c,11))status.textContent='Scegli un valore adiacente o pesca';
      return;
    }
    if(selected!==null&&move(selected,Number(dest.dataset.place)))return;
    if(c===selected&&c!==null){
      if(!move(c,7+Math.floor(c/g.size)))select(null);
    }else select(c);
  }
  board.onpointerdown=e=>{
    const item=e.target.closest('[data-sol]');
    if(!item||!active()||!e.isPrimary||e.button!==0)return;
    ignore=false;
    const card=Number(item.dataset.sol);
    if(!g.legal.some(m=>m.card===card))return;
    drag={id:e.pointerId,item,card,x:e.clientX,y:e.clientY};
    item.setPointerCapture(e.pointerId);
  };
  board.onpointermove=e=>{
    const d=drag;
    if(!d||d.id!==e.pointerId)return;
    if(!d.nodes){
      if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<7)return;
      select(d.card);
      const layer=d.item.closest('.sol-layer');
      d.nodes=layer?[...layer.parentElement.children].slice(Number(layer.style.getPropertyValue('--i'))):[d.item];
      const area=board.getBoundingClientRect(),first=d.nodes[0].getBoundingClientRect(),last=d.nodes.at(-1).getBoundingClientRect();
      d.bounds={left:area.left-first.left+6,right:area.right-first.right-6,top:area.top-first.top+6,bottom:area.bottom-last.bottom-6};
      for(const el of d.nodes)el.classList.add('sol-drag');
      d.item.closest('[data-place]').classList.add('drag-stack');
    }
    d.dx=Math.max(d.bounds.left,Math.min(d.bounds.right,e.clientX-d.x));
    d.dy=Math.max(d.bounds.top,Math.min(d.bounds.bottom,e.clientY-d.y));
    if(!d.frame)d.frame=requestAnimationFrame(()=>{
      d.frame=0;
      if(d===drag)for(const el of d.nodes)el.style.transform='translate3d('+d.dx+'px,'+d.dy+'px,0)';
    });
  };
  function end(e){
    const d=drag;
    if(!d||d.id!==e.pointerId)return;
    drag=null;
    if(!d.nodes)return;
    ignore=true;
    setTimeout(()=>ignore=false,0);
    const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-place]');
    select(null);
    // Leave the cards under the finger until the response. FLIP starts
    // at the drop location, so a slow connection never replays the drag.
    if(e.type==='pointerup'&&target&&active()&&move(d.card,Number(target.dataset.place)))return;
    for(const el of d.nodes){
      const transform=el.style.transform;
      el.style.transform='';el.classList.remove('sol-drag');
      if(transform&&lively())el.animate([{transform},{transform:'none'}],{duration:170,easing:'ease-out'});
    }
    d.item.closest('[data-place]').classList.remove('drag-stack');
  }
  board.onpointerup=board.onpointercancel=board.onlostpointercapture=end;
}

export function soloRects(){
  if(!lively())return;
  const rects=new Map();
  for(const el of document.querySelectorAll('.solo [data-sol],.sol-stock'))rects.set(el.dataset.sol??'stock',el.getBoundingClientRect());
  return rects;
}
export function animateSolo(root,old,won){
  if(!root||!lively())return;
  const nodes=[...root.querySelectorAll('[data-sol],.sol-layer:has(.sol-back)')];
  const boxes=nodes.map(el=>el.getBoundingClientRect());
  const deck=root.querySelector('.sol-stock').getBoundingClientRect();
  nodes.forEach((el,i)=>{
    if(old?.size&&!el.dataset.sol)return;
    const previous=old?.get(el.dataset.sol),b=boxes[i];
    if(old?.size&&!previous&&el.closest('.sol-column')){
      el.animate([{transform:'perspective(520px) rotateY(-88deg)'},{transform:'none'}],{duration:210,easing:'ease-out'});
      return;
    }
    const from=previous??deck;
    const x=from.left-b.left,y=from.top-b.top;
    if(Math.abs(x)+Math.abs(y)<1)return;
    const delay=old?.size?0:i*17;
    el.animate([{transform:'translate3d('+x+'px,'+y+'px,0)'},{transform:'none'}],
      {duration:260,delay,fill:'backwards',easing:'cubic-bezier(.18,.74,.26,1)'});
  });
  if(won)celebrate(root);
}
// Ballistic paths sampled once, then run by the compositor.
function celebrate(root){
  const area=root.querySelector('.sol-board'),b=area.getBoundingClientRect();
  const sources=[...root.querySelectorAll('.sol-top .sol-face')];
  if(!sources.length)return;
  const origins=sources.map(el=>el.closest('.sol-slot').getBoundingClientRect());
  for(let i=0;i<32;i++){
    const j=i%sources.length,r=origins[j],el=sources[j].cloneNode(true);
    el.classList.add('sol-bounce');
    el.setAttribute('aria-hidden','true');
    if(el.classList.contains('printed')){
      // Deal the celebration down through each suit, even in Golf where
      // only one discard remains visible at the end.
      const suit=sources.length===1?i%4:Math.floor(Number(el.dataset.face)/13);
      const c=suit*13+12-Math.floor(i/4);
      el.dataset.face=String(c);
      el.querySelector('.sol-index').textContent=rank(c,13)+symbols(13)[suit];
    }
    area.append(el);
    let x=r.left-b.left,y=r.top-b.top,vy=-2-Math.random()*4;
    el.style.width=r.width+'px';el.style.height=r.height+'px';
    let vx=(x>b.width/2?-1:1)*b.width*(.009+Math.random()*.009);
    const frames=[];
    for(let k=0;k<=95;k++){
      // Keep the entire rotated card within the felt at each bounce.
      const angle=Math.sin(k*.105+i)*Math.min(18,k*2),rad=Math.abs(angle)*Math.PI/180;
      const dx=6+Math.sin(rad)*r.height/2,dy=6+Math.sin(rad)*r.width/2;
      if(x<dx||x>b.width-r.width-dx){
        vx=x<dx?Math.abs(vx):-Math.abs(vx);
        x=Math.max(dx,Math.min(x,b.width-r.width-dx));
      }
      if(y<dy){y=dy;vy=Math.abs(vy)*.7;}
      if(y>b.height-r.height-dy){y=b.height-r.height-dy;vy=-Math.abs(vy)*.76;}
      frames.push({transform:'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg)',opacity:Math.min(1,(95-k)/12)});
      x+=vx;vy+=.42;y+=vy;
    }
    const a=el.animate(frames,{duration:2060,delay:360+i*92});
    a.onfinish=a.oncancel=()=>el.remove();
  }
}
