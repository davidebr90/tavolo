// The preview is outside the scrolling row. It never replaces a playable card.
export function cardView(app){
  const selector='.hand .playing-card,.hand .french-card,.card-center .playing-card,.card-center .french-card,.briscola-stock .trump';
  // A meld button receives the pointer, while its printed face ignores hit testing.
  const faceOf=target=>target.closest(selector)??target.closest('.club-card,.exchange-card,.pocket-card')?.querySelector('.french-card');
  let source,timer,press,blocked,geometry;
  const glass=document.createElement('div');
  glass.id='card-glass';
  glass.inert=true;
  glass.hidden=true;
  glass.setAttribute('aria-hidden','true');
  document.body.append(glass);
  function hide(){
    clearTimeout(timer);
    glass.hidden=true;
    glass.replaceChildren();
    source=press=null;
  }
  function show(card){
    if(!card.isConnected||card.closest('.awaiting-card,.card-in-flight')||document.querySelector('dialog[open],.table-menu:not([hidden])'))return;
    const rect=card.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=innerHeight;
    if(!rect.width||!rect.height)return;
    const h=Math.min(vh*.42,Math.max(150,card.offsetHeight*1.48),298);
    const w=h*card.offsetWidth/card.offsetHeight;
    const x=Math.max(10,Math.min(vw-w-10,rect.left+(rect.width-w)/2));
    const y=rect.top>h+70?rect.top-h-12:rect.bottom+h+12<vh?rect.bottom+10:Math.max(8,(vh-h)/2);
    const copy=card.cloneNode(true);
    copy.removeAttribute('disabled');
    copy.removeAttribute('data-hand');
    copy.removeAttribute('style');
    copy.classList.remove('trump','under','move-preview','awaiting-card');
    Object.assign(glass.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
    glass.replaceChildren(copy);
    glass.hidden=false;
  }
  function schedule(card,ms){
    clearTimeout(timer);
    source=card;
    timer=setTimeout(()=>show(card),ms);
  }
  app.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||e.buttons)return;
    const c=faceOf(e.target);
    if(c&&c!==source&&!c.classList.contains('under'))schedule(c,220);
  });
  app.addEventListener('pointerout',e=>{
    if(e.pointerType==='mouse'&&source&&(!e.relatedTarget?.closest||faceOf(e.relatedTarget)!==source))hide();
  });
  app.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible'))return;
    const c=faceOf(e.target);
    if(c)schedule(c,260);
  });
  app.addEventListener('focusout',hide);
  document.addEventListener('pointerdown',e=>{
    hide();
    blocked=null;
    const c=faceOf(e.target);
    if(!c||!app.contains(c)||e.button!==0)return;
    if(!c.closest('button:enabled')){
      source=c;show(c);timer=setTimeout(hide,1600);
    }else if(e.pointerType!=='mouse'){
      press={id:e.pointerId,x:e.clientX,y:e.clientY,button:c.closest('button')};
      schedule(c,340);
    }
  },true);
  window.addEventListener('pointermove',e=>{
    if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)hide();
  },true);
  window.addEventListener('pointerup',e=>{
    if(press?.id!==e.pointerId)return;
    if(!glass.hidden)blocked=press.button;
    hide();
  },true);
  app.addEventListener('click',e=>{
    if(blocked?.contains(e.target)&&e.detail){e.preventDefault();e.stopImmediatePropagation();blocked=null;}
  },true);
  window.addEventListener('pointercancel',hide);
  window.addEventListener('blur',hide);
  window.addEventListener('keydown',hide);
  document.addEventListener('scroll',hide,true);
  function measure(){
    const hand=app.querySelector('.match .hand');
    if(!hand||!hand.clientWidth)return;
    const game=hand.closest('.match').dataset.gameId;
    const id=[game,innerWidth,innerHeight,hand.clientWidth,!!app.querySelector('.card-hint')].join(':');
    if(geometry?.id!==id)geometry={id,height:0};
    const card=hand.firstElementChild;
    if(card){
      const style=getComputedStyle(hand);
      const gap=parseFloat(style.columnGap)||0,rowGap=parseFloat(style.rowGap)||0;
      const available=hand.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const columns=Math.max(1,Math.floor((available+gap)/(parseFloat(getComputedStyle(card).width)+gap)+.001));
      const rows=hand.matches('.meld-hand')?Math.ceil(14/columns):1;
      const height=rows*parseFloat(getComputedStyle(card).height)+(rows-1)*rowGap+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
      geometry.height=Math.max(geometry.height,height);
    }
    if(geometry.height)hand.style.setProperty('--reserved',geometry.height+'px');
  }
  window.addEventListener('resize',()=>{hide();measure();});
  return {hide,measure};
}
