// The preview is outside the scrolling row. It never replaces a playable card.
export function cardView(app){
  const selector='.hand .playing-card,.hand .french-card,.card-center .playing-card,.card-center .french-card,.briscola-stock .trump';
  // A meld button receives the pointer, while its printed face ignores hit testing.
  const faceOf=target=>target.closest(selector)??target.closest('.club-card,.exchange-card,.pocket-card')?.querySelector('.french-card');
  let source,timer,press,blocked,geometry;
  // Keep the hit target in flow. Only the moving face is painted, outside scroll containers.
  const calm=()=>document.documentElement.dataset.motion==='calm'||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lifts=new Map();
  function layer(){
    const node=document.createElement('div');
    node.className='card-lift';
    node.inert=true;
    node.hidden=true;
    node.setAttribute('aria-hidden','true');
    document.body.append(node);
    return node;
  }
  let glass=layer();
  glass.id='card-glass';
  function release(card){
    const lift=lifts.get(card);
    if(!lift)return;
    lifts.delete(card);
    lift.motion.cancel();
    card.classList.remove('lift-origin','lift-away');
    if(lift.node===glass){glass.hidden=true;glass.replaceChildren();}
    else lift.node.remove();
  }
  function hide(){
    clearTimeout(timer);
    for(const card of lifts.keys())release(card);
    source=press=null;
  }
  function lower(){
    clearTimeout(timer);
    const lift=lifts.get(source);
    if(lift){
      source.classList.remove('lift-away');
      if(calm())release(source);
      else if(lift.motion.playbackRate>0)lift.motion.reverse();
    }
    source=press=null;
  }
  function show(card){
    if(!card.isConnected||card.closest('.awaiting-card,.card-in-flight')||document.querySelector('dialog[open],.table-menu:not([hidden])'))return;
    const existing=lifts.get(card);
    if(existing){
      card.classList.add('lift-away');
      if(existing.motion.playbackRate<0)existing.motion.reverse();
      if(existing.node!==glass){
        if(glass.hidden)glass.remove();
        else{glass.removeAttribute('id');glass.style.zIndex='43';}
        glass=existing.node;
        glass.id='card-glass';
      }
      glass.style.zIndex='44';
      return;
    }
    const rect=card.getBoundingClientRect(),vw=document.documentElement.clientWidth,vh=innerHeight;
    if(!rect.width||!rect.height)return;
    const scale=Math.min(vw*.88/rect.width,vh*.65/rect.height,Math.max(1.42,Math.min(2.15,168/rect.height)));
    const w=rect.width*scale,h=rect.height*scale;
    const stack=card.closest('.meld-stack');
    const direction=rect.left+rect.width/2<vw/2?1:-1;
    const slide=stack?direction*(w*.5+rect.width*.035):0;
    if(stack)stack.style.setProperty('--reveal',(-direction*Math.min(15,rect.width*.16))+'px');
    const x=Math.max(8,Math.min(vw-w-8,rect.left+(rect.width-w)/2+slide));
    const y=Math.max(8,Math.min(vh-h-8,rect.bottom-h-Math.min(14,rect.height*.12)));
    if(!glass.hidden){
      glass.removeAttribute('id');
      glass.style.zIndex='43';
      glass=layer();
      glass.id='card-glass';
    }
    const copy=card.cloneNode(true);
    copy.removeAttribute('disabled');
    copy.removeAttribute('data-hand');
    copy.removeAttribute('style');
    copy.classList.remove('trump','under','move-preview','awaiting-card');
    if(card.closest('[aria-pressed=true]'))copy.classList.add('lift-selected');
    Object.assign(glass.style,{width:rect.width+'px',height:rect.height+'px',left:rect.left+'px',top:rect.top+'px'});
    glass.replaceChildren(copy);
    glass.hidden=false;
    card.classList.add('lift-origin','lift-away');
    const motion=glass.animate([{transform:'none'},{transform:'translate3d('+(x-rect.left)+'px,'+(y-rect.top)+'px,0) scale('+scale+')'}],
      {duration:calm()?0:190,easing:'cubic-bezier(.25,.65,.32,1)',fill:'both'});
    lifts.set(card,{node:glass,motion});
    motion.onfinish=()=>{if(motion.playbackRate<0&&lifts.get(card)?.motion===motion)release(card);};
  }
  function schedule(card,ms){
    if(source&&source!==card)lower();
    clearTimeout(timer);
    source=card;
    timer=setTimeout(()=>show(card),ms);
  }
  app.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||e.buttons)return;
    const c=faceOf(e.target);
    if(c&&c!==source&&!c.classList.contains('under'))schedule(c,65);
  });
  app.addEventListener('pointerout',e=>{
    if(e.pointerType==='mouse'&&source&&(!e.relatedTarget?.closest||faceOf(e.relatedTarget)!==source))lower();
  });
  app.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible'))return;
    const c=faceOf(e.target);
    if(c)schedule(c,260);
  });
  app.addEventListener('focusout',lower);
  document.addEventListener('pointerdown',e=>{
    hide();
    blocked=null;
    const c=faceOf(e.target);
    if(!c||!app.contains(c)||e.button!==0)return;
    if(!c.closest('button:enabled')){
      source=c;show(c);timer=setTimeout(lower,1600);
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
    lower();
  },true);
  app.addEventListener('click',e=>{
    if(blocked?.contains(e.target)&&e.detail){e.preventDefault();e.stopImmediatePropagation();blocked=null;}
  },true);
  window.addEventListener('pointercancel',hide);
  window.addEventListener('blur',hide);
  window.addEventListener('keydown',hide);
  document.addEventListener('scroll',hide,true);
  function fitFelt(){
    const row=app.querySelector('.table-scopa [data-scroll-key="felt"]');
    if(!row||!row.childElementCount)return;
    row.style.removeProperty('--fit');
    const card=row.querySelector('.playing-card');
    if(!card)return;
    const style=getComputedStyle(row);
    const space=row.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
    const count=row.childElementCount,ratio=parseFloat(getComputedStyle(card).width)/parseFloat(getComputedStyle(card).height);
    const gap=parseFloat(style.columnGap),height=card.offsetHeight;
    const rows=count>6&&space/count<height*ratio*.83?2:1;
    const cols=Math.ceil(count/rows);
    const width=Math.floor((space-(cols-1)*gap)/cols);
    const limit=innerHeight<=620?(height-gap)/2:innerHeight*.105;
    const maxHeight=rows===1?height:Math.min(height,limit);
    row.style.setProperty('--fit',Math.max(1,Math.floor(Math.min(maxHeight,(width-1)/ratio)))+'px');
    row.style.setProperty('--label-width',width+'px');
  }
  let page=0,roomKey='';
  function fitStacks(){
    const rack=app.querySelector('.meld-rack');
    if(!rack)return;
    const stacks=[...rack.querySelectorAll('.meld-stack')];
    const key=location.search+app.querySelector('.match').dataset.gameId;
    if(roomKey!==key){page=0;roomKey=key;}
    const width=rack.clientWidth-16,height=rack.clientHeight-12;
    const min=width<500?57:72;
    const paged=stacks.length*min>width;
    const available=width-(paged?80:0);
    const perPage=Math.max(1,Math.floor(available/min));
    const pages=Math.ceil(stacks.length/perPage);
    page=Math.min(page,pages-1);
    const column=Math.min(150,Math.floor(available/Math.min(stacks.length,perPage)));
    rack.style.setProperty('--column',column+'px');
    rack.querySelectorAll('.rack-control').forEach(el=>el.remove());
    const draw=()=>{
      hide();
      stacks.forEach((stack,i)=>{
        stack.hidden=Math.floor(i/perPage)!==page;
        if(stack.hidden)return;
        const count=stack.querySelector('.stack-faces').childElementCount;
        const area=height-(height<110?18:28);
        const width=Math.max(20,Math.floor(Math.min(column-16,122,area/(1.4+(count-1)*.32))));
        const step=Math.max(1,Math.min(39,Math.floor((area-width*1.4)/Math.max(1,count-1))));
        stack.style.setProperty('--stack-height',(width*1.4+(count-1)*step)+'px');
        stack.style.setProperty('--step',step+'px');
        stack.style.setProperty('--face',width+'px');
      });
      const counter=rack.querySelector('output');
      if(counter)counter.textContent=(page+1)+'/'+pages;
    };
    if(paged){
      for(const delta of [-1,1]){
        const btn=document.createElement('button');
        btn.type='button';
        btn.className='rack-control';
        btn.setAttribute('aria-label',delta<0?'Pile precedenti':'Pile successive');
        btn.innerHTML=delta<0?'‹':'›<output></output>';
        btn.onclick=()=>{page=(page+delta+pages)%pages;draw();};
        rack.append(btn);
      }
    }
    draw();
  }
  function measure(){
    const area=app.querySelector('.match>:is(.duel,.salon,.memory-table,.fleet-layout,.naval-combat)');
    if(area){
      const start=area.getBoundingClientRect().top+scrollY;
      const available=Math.max(180,Math.floor(innerHeight-start-20));
      area.style.setProperty('--play-space',available+'px');
    }
    fitFelt();
    const hand=app.querySelector('.match .hand');
    if(!hand||!hand.clientWidth){fitStacks();return;}
    if(hand.matches('.split-club .meld-hand')){
      const wide=getComputedStyle(hand.parentElement).display==='grid';
      const n=Math.max(hand.childElementCount,1);
      const space=hand.clientWidth-24;
      const room=wide?hand.clientHeight:Math.max(122,Math.min(260,innerHeight*.29));
      const capacity=Math.max(1,Math.floor((space-25)/30));
      const rows=Math.max(1,Math.min(Math.ceil(n/Math.min(7,capacity)),Math.floor((room-5)/71)||1));
      const cols=Math.min(Math.ceil(n/rows),capacity);
      const w=Math.max(37,Math.min(126,Math.floor((room-rows*18-6)/rows/1.4),Math.floor(space/(1+(cols-1)*.52))));
      const step=Math.max(29,Math.min(Math.floor(w*.74),Math.floor((space-w)/Math.max(1,cols-1))));
      hand.style.setProperty('--dense',w+'px');
      hand.style.setProperty('--stride',step+'px');
      hand.style.setProperty('--cols',cols);
      hand.style.setProperty('--rows',rows);
      hand.style.setProperty('--row-h',Math.ceil(w*1.4+18)+'px');
      for(const [j,el] of [...hand.children].entries())el.classList.toggle('row-end',(j+1)%cols===0||j===n-1);
      fitStacks();
      return;
    }
    const game=hand.closest('.match').dataset.gameId;
    const id=[game,innerWidth,innerHeight,hand.clientWidth,!!app.querySelector('.card-hint')].join(':');
    if(geometry?.id!==id)geometry={id,height:0};
    hand.style.removeProperty('--dense');
    const card=hand.querySelector(':scope > :not(.rematch)');
    if(card){
      const style=getComputedStyle(hand);
      const gap=parseFloat(style.columnGap)||0,rowGap=parseFloat(style.rowGap)||0;
      const available=hand.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const columns=Math.max(1,Math.floor((available+gap)/(parseFloat(getComputedStyle(card).width)+gap)+.001));
      const rows=hand.matches('.meld-hand')?Math.ceil(14/columns):Number(style.getPropertyValue('--hand-rows'))||1;
      const height=rows*parseFloat(getComputedStyle(card).height)+(rows-1)*rowGap+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom);
      geometry.height=Math.max(geometry.height,height);
      if(game==='uno'&&rows===2&&hand.childElementCount>columns*rows){
        const fit=Math.floor((available+gap)/Math.ceil(hand.childElementCount/rows)-gap);
        hand.style.setProperty('--dense',Math.min(parseFloat(getComputedStyle(card).width),Math.max(40,fit))+'px');
      }
      // The pot or a collected discard pile can more than double a Burraco hand.
      if(hand.matches('.meld-hand')&&hand.childElementCount>0&&hand.childElementCount<=columns&&rows>1){
        const width=Math.min(96,(available+gap)/hand.childElementCount-gap,(height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom))*5/7);
        hand.style.setProperty('--dense',Math.floor(width)+'px');
      }
      if(hand.matches('.meld-hand')&&hand.childElementCount>columns*rows){
        let best=0;
        for(let r=rows;r<=hand.childElementCount;r++){
          const cols=Math.ceil(hand.childElementCount/r);
          const w=Math.min((available+gap)/cols-gap,((height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)+rowGap)/r-rowGap)*5/7);
          if(w<=0)break;
          best=Math.max(best,w);
        }
        hand.style.setProperty('--dense',Math.max(28,Math.floor(best))+'px');
      }
    }
    if(['uno','briscola','tressette','stoppa'].includes(game)){
      hand.classList.toggle('free-drag',hand.scrollWidth<=hand.clientWidth+1);
    }
    if(geometry.height)hand.style.setProperty('--reserved',geometry.height+'px');
    if(game==='uno'){
      const label=hand.parentElement.querySelector('[data-hand-label]');
      const count=hand.childElementCount;
      if(label)label.dataset.handLabel=count+(count===1?' carta in mano':' carte in mano')+(hand.scrollWidth>hand.clientWidth+1?' · Scorri la mano':'');
    }
    fitStacks();
  }
  window.addEventListener('resize',()=>{hide();measure();});
  function positions(){
    const boxes=new Map();
    for(const el of app.querySelectorAll('.club-card'))boxes.set(el.dataset.pick,el.querySelector('.printed').getBoundingClientRect());
    for(const face of app.querySelectorAll('.meld-stack:not([hidden]) [data-physical]'))
      boxes.set('table:'+face.dataset.physical,face.getBoundingClientRect());
    const deck=app.querySelector('.stock-back');
    if(deck)boxes.set('stock',deck.getBoundingClientRect());
    return boxes;
  }
  function travel(face,from,to){
    if(!from?.width||!to?.width||!to.height)return;
    const clone=face.cloneNode(true);
    clone.classList.remove('lift-origin','lift-away');
    clone.setAttribute('aria-hidden','true');
    Object.assign(clone.style,{position:'fixed',pointerEvents:'none',zIndex:41,left:to.x+'px',top:to.y+'px',
      width:to.width+'px',height:to.height+'px',transformOrigin:'top left',boxShadow:'0 6px 12px #0005'});
    document.body.append(clone);
    const flight=clone.animate([
      {transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px) scale('+from.width/to.width+') rotate(-5deg)'},
      {transform:'none'}],{duration:320,easing:'cubic-bezier(.22,.68,.24,1)'});
    flight.finished.then(()=>clone.remove(),()=>clone.remove());
  }
  function settle(before){
    if(!before.size||calm())return;
    const after=positions();
    for(const face of app.querySelectorAll('.meld-stack:not([hidden]) [data-physical]')){
      const key=face.dataset.physical;
      if(before.has(key))travel(face,before.get(key),after.get('table:'+key));
    }
    for(const el of app.querySelectorAll('.club-card')){
      const from=before.get(el.dataset.pick),to=after.get(el.dataset.pick);
      if(!from&&before.has('stock')){
        travel(el.querySelector('.printed'),before.get('table:'+el.dataset.pick)??before.get('stock'),to);
        el.animate([{opacity:0},{opacity:0,offset:.85},{opacity:1}],{duration:330});
        continue;
      }
      if(from&&Math.abs(from.x-to.x)<.5&&Math.abs(from.y-to.y)<.5&&from.width===to.width)continue;
      // Do not fly across another row or out through the clipped hand.
      const sameRow=from&&Math.abs(from.y-to.y)<1&&from.width===to.width;
      const start=!from?{transform:'translateY(18px) scale(.88)',opacity:0}:sameRow?{transform:'translateX('+(from.x-to.x)+'px)'}:{transform:'scale(.93)',opacity:.55};
      el.animate([start,{transform:'none',opacity:1}],{duration:from?215:310,easing:'cubic-bezier(.2,.7,.25,1)'});
    }
  }
  function lift(el,up){
    if(!el||calm())return;
    el.animate([{translate:up?'0 0':'0 -9px'},{translate:up?'0 -9px':'0 0'}],
      {duration:185,easing:'cubic-bezier(.18,.75,.22,1)'});
  }
  return {hide,measure,positions,settle,lift};
}
