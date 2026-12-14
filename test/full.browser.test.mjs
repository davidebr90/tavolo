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
          for(const el of row.querySelectorAll('.club-card,.stack-faces .printed,.playing-card:not(.pile-back)')){
            const b=rect(el);
            if(!b.width)continue;
            if(clips(b,r))fail('clip '+el.className,[b.toJSON(),r.toJSON()]);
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
    const {start,states,token,peak,count}=gameRun(game,game==='burraco'?7:12);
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
