import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {create,join,submit,snapshot} from '../src/room.mjs';
import {rummyBot} from '../src/rummy.mjs';
import {randomBytes} from 'node:crypto';
const id=()=>randomBytes(32).toString('hex');
function gameRun(game,seed){
  const tokens=Array.from({length:4},id);
  const old=Math.random;
  let room;
  try{
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    room=create(game,'Anna',tokens[0],{players:4});
    tokens.slice(1).forEach((token,i)=>join(room,['Marta','Carlo','Luca'][i],token));
  }finally{Math.random=old;}
  const start=structuredClone(room),states=[];
  let peak=0,collected=false;
  while(room.game.result===null&&states.length<350){
    const s=room.game;
    const collect=game==='burraco'&&!collected&&s.turn===0&&s.phase==='draw'&&s.discard.length>=17;
    const action=collect?{type:'collect'}:rummyBot(s,s.turn,1);
    collected||=collect;
    submit(room,tokens[s.turn],{version:room.version,id:id(),action});
    states.push(snapshot(room,tokens[0]));
    peak=Math.max(peak,room.game.hands[0].length);
  }
  return {start,states,token:tokens[0],peak,count:room.game.melds.flatMap(m=>m.cards).length};
}

test('Complete Scala 40 and Burraco deals and Scopa with chat, sampled during motion',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:240000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory),errors=[];
  async function open(start,token,width,height){
    const code=id().slice(0,24);
    store.save(code,start);
    const p=await browser.newPage({viewport:{width,height},reducedMotion:'no-preference'});
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
    // Feed the same snapshots as the live transport, without network polling delays.
    await p.route('**/*',async r=>{
      const url=new URL(r.request().url());
      if(url.origin!==origin)return r.abort();
      if(url.pathname!=='/app.mjs')return r.continue();
      const res=await r.fetch();
      await r.fulfill({response:res,body:await res.text()+'\nwindow.feed=accept;'});
    });
    await p.goto(origin+'/?stanza='+code);
    await p.locator('.hand').waitFor();
    await p.waitForTimeout(1150);
    return p;
  }
  async function monitor(p){
    await p.evaluate(()=>{
      const stats=window.stats={frames:0,lifting:0,issues:{},moving:0};
      const fail=(k,v)=>stats.issues[k]??=v;
      const rect=el=>el.getBoundingClientRect();
      let base;
      function frame(){
        stats.frames++;
        const table=document.querySelector('.club-felt,.table-rail'),hand=document.querySelector('.hand');
        if(!table||!hand)return;
        const bounds=[table,hand].flatMap(el=>{const b=rect(el);return [b.x,b.y,b.width,b.height];});
        base??=bounds;
        if(!document.querySelector('dialog[open]')&&bounds.some((n,i)=>Math.abs(n-base[i])>1))fail('shift',[base,bounds]);
        const clips=(b,r)=>b.left<r.left-1||b.top<r.top-1||b.right>r.right+1||b.bottom>r.bottom+1;
        for(const row of [hand,table]){
          const r=rect(row);
          // A crowded rack or hand scrolls on purpose: what lies beyond its edge can be reached.
          const scrolls=el=>{const box=el.closest('.meld-rack,.hand');return box&&box.scrollHeight>box.clientHeight+1&&/auto|scroll/.test(getComputedStyle(box).overflowY);};
          for(const el of row.querySelectorAll('.club-card,.stack-faces .printed,.playing-card:not(.pile-back)')){
            const b=rect(el);
            if(!b.width)continue;
            if(clips(b,r)&&!scrolls(el))fail('clip '+el.className,[b.toJSON(),r.toJSON()]);
            if(el.getAnimations().length)stats.moving++;
          }
        }
        for(const node of document.querySelectorAll('.card-lift:not([hidden])')){
          stats.lifting++;
          const b=rect(node.firstElementChild);
          if(clips(b,{left:0,top:0,right:innerWidth,bottom:innerHeight}))fail('lift',b.toJSON());
          if(!document.querySelector('.lift-origin'))fail('duplicate',true);
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
  }
  async function hover(p,locator){
    await locator.hover();
    await p.waitForTimeout(310);
    await p.mouse.move(2,2);
    await p.waitForTimeout(230);
  }
  async function report(p,name){
    const stats=await p.evaluate(()=>window.stats);
    console.log(name,JSON.stringify(stats));
    if(!stats.lifting||(!name.startsWith('Scopa')&&!stats.moving)||Object.keys(stats.issues).length)errors.push(name);
    await p.close();
  }
  async function deal(game,width,height){
    const {start,states,token,peak,count}=gameRun(game,game==='burraco'?6:8);
    assert.equal(states.at(-1).game.phase,'end');
    assert.ok(count>=40&&peak>=(game==='burraco'?24:14));
    const p=await open(start,token,width,height);
    await p.waitForSelector('html.printed-ready');
    await monitor(p);
    let largest=false;
    for(const [i,state] of states.entries()){
      await p.evaluate(s=>window.feed(s),state);
      await p.waitForTimeout(185);
      if(!largest&&state.game.hand.length===peak){
        largest=true;
        await hover(p,p.locator('.club-card').last());
      }
      if(i===states.length-2){
        if(process.env.TAVOLO_SCREENSHOTS)await p.screenshot({path:'../'+game+width+'.png'});
        const next=p.locator('.rack-control').last();
        const pages=await next.count()?Number((await next.textContent()).split('/')[1]):1;
        for(let j=0;j<pages;j++){
          const stack=p.locator('.meld-stack:visible .printed').last();
          await hover(p,stack);
          assert.ok(await stack.evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
          if(pages>1)await next.click();
        }
      }
    }
    await report(p,[game,width,states.length,peak,count].join(' '));
  }
  // A real click exercises the throw and capture, including the temporary hand graphic.
  await Promise.all([[1440,724],[390,844],[320,568],[1440,900]].map(async ([w,h])=>{
    const token=id(),room=create('scopa','Anna',token,{players:2});
    join(room,'Luca',id());
    const s=room.game;s.turn=0;
    s.table=[0,1,2,3];s.hands[0]=[10,12,16];
    const p=await open(room,token,w,h);
    await p.route('**/moves',async route=>{await new Promise(r=>setTimeout(r,210));return route.continue()});
    const card=p.locator('.hand [data-hand="10"]');
    await card.hover();await p.waitForTimeout(300);
    await p.evaluate(()=>{
      window.framesLog=[];
      function measure(){
        const info=['.match','.banner-row','.table-rail','.table-felt','.felt-grid','.card-center .card-line','.hand'].flatMap(sel=>{
          const b=document.querySelector(sel).getBoundingClientRect();return [b.top,b.width,b.height].map(Math.round)
        });
        info.push(document.documentElement.scrollHeight,document.documentElement.clientWidth,document.querySelectorAll('.fx-card').length);
        const last=window.framesLog.at(-1);
        if(!last||info.some((n,i)=>n!==last[i]))window.framesLog.push(info);
        requestAnimationFrame(measure);
      }measure();
    });
    await card.click();
    await p.waitForFunction(()=>window.framesLog.some(frame=>frame.at(-1)>0));
    await p.waitForFunction(()=>!document.querySelector('.fx-card,.fx-hand'));
    const log=await p.evaluate(()=>window.framesLog);
    assert.ok(log.every(frame=>frame.at(-3)===h&&frame.at(-2)===w),'Flight changed viewport '+w+'x'+h);
    for(const frame of log)assert.deepEqual(frame.slice(0,12),log[0].slice(0,12),'Layout shift while throwing a card');
    await p.close();
  }));
  {
    const {start,token}=gameRun('scala40',7);
    start.game.hands[0]=[52,7,21,73,26,30,32,34,39,41,42,43,47,50];
    start.game.turn=0;
    start.game.phase='play';
    const p=await open(start,token,1440,724);
    await p.waitForSelector('html.printed-ready');
    const card=p.locator('[data-pick="32"]');
    await card.click();
    await p.mouse.move(1,1);
    await card.hover();
    const lifted=p.locator('#card-glass .lift-selected');
    await lifted.waitFor();
    assert.deepEqual(await lifted.evaluate(el=>{
      const css=getComputedStyle(el);
      return [el.dataset.face,css.backgroundSize,css.backgroundImage.startsWith('url(')];
    }),['32','100% 100%',true]);
    await p.close();
  }
  {
    const {start,token}=gameRun('burraco',7);
    start.game.melds=[[37,89,105],[39,52,26],[5,6,7,8,40,10],[45,97,1],[23,49,101]].map((cards,i)=>({cards,owner:i<2?0:1}));
    start.game.discard=[];
    const p=await open(start,token,1440,724);
    await p.waitForSelector('html.printed-ready');
    const card=p.locator('.meld-stack.team-1 .printed').nth(3);
    const b=await card.boundingBox();
    await p.mouse.move(b.x+12,b.y+7);
    await p.waitForSelector('#card-glass:not([hidden])');
    await p.waitForTimeout(230);
    const enlarged=await p.locator('#card-glass').boundingBox();
    assert.ok(enlarged.width>b.width);
    assert.equal(await card.evaluate(el=>getComputedStyle(el).opacity),'0');
    const focused=await card.evaluate(el=>({
      shift:new DOMMatrix(getComputedStyle(el.nextElementSibling,'::before').transform).m42,
      step:parseFloat(getComputedStyle(el).getPropertyValue('--step')),
      shade:Number(getComputedStyle(el.closest('.match'),'::after').opacity),
      drawing:getComputedStyle(el.previousElementSibling,'::before').backgroundImage
    }));
    assert.equal(focused.shift,-focused.step);
    assert.ok(focused.shade>.35);
    assert.equal(focused.drawing,'none');
    await p.mouse.move(1,1);
    await p.waitForTimeout(260);
    assert.equal(await card.evaluate(el=>getComputedStyle(el).opacity),'1');
    assert.deepEqual(await card.boundingBox(),b);
    assert.equal(await p.locator('.card-lift:visible').count(),0);
    await p.close();
  }
  const token=id(),room=create('scopa','Anna',token,{players:2});
  join(room,'Luca',id());
  room.game.table=Array.from({length:6},(_,i)=>i);
  const scopa=await open(room,token,1440,900);
  await scopa.locator('#chat-toggle').click();
  await scopa.locator('#chat-panel').waitFor();
  await scopa.waitForTimeout(500);
  await monitor(scopa);
  const cards=scopa.locator('[data-scroll-key=felt] .playing-card');
  assert.equal(await cards.count(),6);
  if(process.env.TAVOLO_SCREENSHOTS)await scopa.screenshot({path:'../scopa304.png'});
  await hover(scopa,cards.last());
  await report(scopa,'Scopa 6');
  const small=await open(room,token,320,568);
  await monitor(small);
  for(let n=1;n<=16;n++){
    room.game.table=Array.from({length:n},(_,i)=>i);
    room.version+=2;
    await small.evaluate(s=>window.feed(s),snapshot(room,token));
    await small.waitForTimeout(70);
  }
  await hover(small,small.locator('[data-scroll-key=felt] .playing-card').last());
  await report(small,'Scopa 320');
  for(const [w,h] of [[1440,900],[360,740]])await Promise.all(['scala40','burraco'].map(g=>deal(g,w,h)));
  assert.deepEqual(errors,[]);
});
