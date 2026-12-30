// The preview is outside the scrolling row. It never replaces a playable card.
export function cardView(app){
  const selector='.hand .playing-card,.hand .french-card,.card-center .playing-card,.card-center .french-card,.briscola-stock .trump';
  // A meld button receives the pointer, while its printed face ignores hit testing.
  const faceOf=target=>target.closest(selector)??target.closest('.club-card,.exchange-card,.pocket-card')?.querySelector('.french-card');
  let source,timer,press,blocked,geometry,playSpace,heightsOf;
  // The height a hand was dealt with, remembered for each size of the window: turning the phone
  // and back, or resizing, must not move the table above it.
  const heights=new Map();
  function remembered(game,id){
    if(heightsOf!==game){heightsOf=game;heights.clear();}
    if(!heights.has(id))heights.set(id,{height:0});
    return heights.get(id);
  }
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
    const compact=card.closest('.compact-plays [data-owner]');
    const scale=compact?Math.min(112/rect.width,vh*.55/(rect.width*1.4)):Math.min(vw*.88/rect.width,vh*.65/rect.height,Math.max(1.42,Math.min(2.15,168/rect.height)));
    const w=rect.width*scale,h=compact?w*1.4:rect.height*scale;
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
    Object.assign(glass.style,{width:rect.width+'px',height:(compact?rect.width*1.4:rect.height)+'px',left:rect.left+'px',top:rect.top+'px'});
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
  function fitStacks(){
    const rack=app.querySelector('.meld-rack');
    if(!rack||!rack.clientWidth)return;
    const opening=rack.classList.contains('opening-rack');
    const width=rack.clientWidth-22,height=rack.clientHeight-14;
    const areas=[...rack.children].map(node=>({node,bank:node.classList.contains('bank-area'),
      items:[...node.querySelectorAll('.meld-stack')].map(el=>({el,count:el.querySelector('.stack-faces').childElementCount}))}));
    // Try actual stack heights, keeping each player's combinations together.
    // A tall run needs more room than a group of three, even at the same scale.
    function pack(face,compact=false){
      const column=face+8,step=Math.max(14,Math.round(face*.32));
      const rows=[];
      let row;
      for(const area of areas){
        const cols=Math.min(area.items.length,Math.max(1,Math.floor((width-10)/column)));
        const span=Math.min(width,Math.max(area.bank?0:80,cols*column+10));
        if(!row||row.width+span+6>width){
          row={width:0,height:0,areas:[]};rows.push(row);
        }
        let h=area.bank?9:30;
        const stacks=area.items.map(({el,count})=>({el,size:(compact&&!area.bank?step:Math.ceil(face*1.4))+(count-1)*step}));
        for(let i=0;i<stacks.length;i+=cols)
          h+=Math.max(...stacks.slice(i,i+cols).map(x=>x.size))+6+(area.bank?21:0);
        row.height=Math.max(h,row.height);
        row.width+=span+(row.width?6:0);
        row.areas.push({area,cols,span,stacks});
      }
      return {rows,face,column,step,total:rows.reduce((n,r)=>n+r.height+6,-6)};
    }
    const min=36;
    let layout;
    for(let w=Math.round(Math.max(opening?122:102,innerHeight*(opening?.13:.11)));w>=min;w--){
      layout=pack(w);
      if(layout.total<=height)break;
    }
    const compact=layout.total>height&&!opening;
    if(compact){
      for(let w=56;w>=min;w--){
        layout=pack(w,true);
        if(layout.total<=height)break;
      }
    }
    rack.classList.toggle('compact-plays',compact);
    const {rows,face,column,step,total}=layout;
    rack.style.setProperty('--column',column+'px');
    rack.style.setProperty('--face',face+'px');
    rack.style.setProperty('--step',step+'px');
    let y=Math.max(0,Math.floor((height-total)/2))+6;
    for(const row of rows){
      let x=Math.max(0,Math.floor((width-row.width)/2))+8;
      for(const {area,cols,span,stacks} of row.areas){
        Object.assign(area.node.style,{left:x+'px',top:y+'px',width:span+'px',height:row.height+'px',
          gridTemplateColumns:'repeat('+cols+','+column+'px)'});
        for(const {el,size} of stacks)el.style.setProperty('--stack-height',size+'px');
        x+=span+6;
      }
      y+=row.height+6;
    }
  }
  function measure(){
    const area=app.querySelector('.match>:is(.duel,.salon,.memory-table,.fleet-layout,.naval-combat)');
    if(area){
      // Offsets ignore the entrance animation. Measured in mid flight, the board would take a
      // slightly different size and change it at the first move.
      const topOf=el=>{let y=el.offsetTop;for(let p=el.offsetParent;p;p=p.offsetParent)y+=p.offsetTop+p.clientTop;return y;};
      const top=topOf(area);
      let below=0;
      // Notes about the turn are laid out under the board: leave them their room.
      for(const note of area.parentElement.querySelectorAll(':scope>.subnote')){
        if(note.offsetHeight&&topOf(note)>=top+area.offsetHeight-1)below+=note.offsetHeight+6;
      }
      const available=Math.max(180,Math.floor(innerHeight-top-below-20))+'px';
      // Kept on the node that survives every render. Written on the new board instead, it would
      // restyle each of its cells a second time after every move.
      if(playSpace!==available){playSpace=available;app.style.setProperty('--play-space',available);}
    }
    fitFelt();
    const hand=app.querySelector('.match .hand');
    if(!hand||!hand.clientWidth){fitStacks();return;}
    if(hand.matches('.split-club .meld-hand')){
      const bottom=hand.parentElement.classList.contains('bottom-hand')&&(innerWidth>=740||innerWidth>=600&&innerHeight<=500);
      const wide=!bottom&&getComputedStyle(hand.parentElement).display==='grid';
      // Turned on its side, the phone gives the hand a column of its own.
      if(wide)hand.style.minHeight='';
      const n=Math.max(hand.childElementCount,1);
      const space=hand.clientWidth-24;
      const key=['split',bottom,wide,innerWidth,innerHeight,hand.clientWidth].join(':');
      geometry=remembered(hand.closest('.match').dataset.gameId,key);
      // A shrinking hand keeps the height it was dealt with: the table above it must not move.
      const room=Math.max(geometry.height,wide?hand.clientHeight:bottom?Math.min(177,Math.max(76,innerHeight*.21)):Math.max(122,Math.min(260,innerHeight*.29)));
      const capacity=Math.max(1,Math.floor((space-25)/30));
      let rows=Math.max(1,Math.min(Math.ceil(n/Math.min(bottom?14:7,capacity)),Math.floor((room-5)/71)||1));
      // A collected pile can double the hand. One more row of small cards beats scrolling for them.
      if(!bottom&&rows*capacity<n)rows=Math.max(rows,Math.min(Math.ceil(n/capacity),Math.floor((room-6)/66)));
      const gap=rows>2&&!bottom?15:18;
      const cols=Math.min(Math.ceil(n/rows),capacity);
      const w=Math.max(36,Math.min(bottom?98:Math.max(126,innerHeight*.13),Math.floor((room-rows*gap-6)/rows/1.4),Math.floor(space/(1+(cols-1)*(bottom?.84:.52)))));
      const step=Math.max(29,Math.min(Math.floor(w*(bottom||w<50?1:.74)),Math.floor((space-w)/Math.max(1,cols-1))));
      hand.style.setProperty('--dense',w+'px');
      hand.style.setProperty('--stride',step+'px');
      hand.style.setProperty('--cols',cols);
      hand.style.setProperty('--rows',rows);
      hand.style.setProperty('--row-h',Math.ceil(w*1.4+gap)+'px');
      if(!wide){
        geometry.height=Math.max(geometry.height,rows*Math.ceil(w*1.4+gap)+6);
        hand.style.minHeight=geometry.height+'px';
      }
      for(const [j,el] of [...hand.children].entries())el.classList.toggle('row-end',(j+1)%cols===0||j===n-1);
      fitStacks();
      return;
    }
    const game=hand.closest('.match').dataset.gameId;
    const id=[game,innerWidth,innerHeight,hand.clientWidth,!!app.querySelector('.card-hint')].join(':');
    geometry=remembered(game,id);
    hand.style.removeProperty('--dense');
    hand.style.removeProperty('--overlap');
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
      // One row that does not fit closes up like a hand held together: every card keeps its
      // corner in sight, none waits beyond the edge of the table.
      const width=parseFloat(getComputedStyle(card).width),n=hand.childElementCount;
      if(rows===1&&n>1&&!hand.matches('.meld-hand,.trad-hand,.pocket')&&n*width+(n-1)*gap>available+1){
        const step=(available-width)/(n-1);
        if(step>=26)hand.style.setProperty('--overlap',(step-width).toFixed(2)+'px');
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
  // Labels take their final size only when the fonts arrive, which can be after the first deal.
  document.fonts?.addEventListener('loadingdone',()=>{if(app.querySelector('.match'))measure();});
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
