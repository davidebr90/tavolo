import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {create} from '../src/room.mjs';
import {botAction} from '../src/bots.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Touch play against three computers in both orientations',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:850000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory);
  async function play(game,width,height){
    const code=randomBytes(12).toString('hex'),token=randomBytes(32).toString('hex');
    let room,seed=game==='uno'?24:2;
    const randomValues=crypto.getRandomValues;
    try{
      crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0);return a;};
      room=create(game,'Anna',token,{players:4,bots:3});
    }finally{crypto.getRandomValues=randomValues;}
    assert.equal(room.players.filter(p=>p.bot).length,3);
    store.save(code,room);
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
    p.setDefaultTimeout(7500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.addInitScript(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
    const client=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});
    await p.goto(origin+'/?stanza='+code);
    await p.locator('.hand').waitFor();
    await p.waitForTimeout(1400);
    await p.evaluate(()=>{
      const stats=window.stats={frames:0,animated:0,ghost:0,cancels:0,issues:{}};
      document.addEventListener('pointercancel',()=>stats.cancels++);
      const rect=el=>el.getBoundingClientRect();
      let base;
      const seen=new WeakSet();
      stats.edges=[0,0,0,0];
      stats.collections=0;
      function frame(){
        const table=document.querySelector('.table-rail,.club-felt'),hand=document.querySelector('.hand');
        if(!table||!hand)return;
        stats.frames++;
        const hands=document.querySelectorAll('.fx-hand');
        if(document.querySelector('.trick-table,.table-briscola')&&
           [...hands].filter(el=>Number(getComputedStyle(el).opacity)>.08).length>1)stats.issues.overlap=true;
        for(const el of hands){
          const animation=el.getAnimations()[0];
          if(!animation||seen.has(el))continue;
          seen.add(el);
          const frames=animation.effect.getKeyframes();
          const start=new DOMMatrix(frames[0].transform);
          const felt=rect(document.querySelector('.table-felt,.club-felt'));
          const x=(start.e+el.offsetWidth/2-felt.x)/felt.width-.5;
          const y=(start.f+el.offsetHeight*.15-felt.y)/felt.height-.5;
          stats.edges[Math.abs(x)>Math.abs(y)?(x<0?1:3):(y<0?2:0)]++;
          if(frames.length===6&&Number(frames[1].opacity)===0)stats.collections++;
        }
        const bounds=[table,hand].flatMap(el=>{const b=rect(el);return [b.x,b.y,b.width,b.height]});
        base??=bounds;
        if(!document.querySelector('dialog[open]')&&bounds.some((n,i)=>Math.abs(n-base[i])>1))stats.issues.shift??=[base,bounds];
        if(document.documentElement.scrollHeight>innerHeight+1||scrollY>0)stats.issues.scroll??=document.documentElement.scrollHeight;
        for(const el of document.querySelectorAll('.fx-card,.flying-card')){
          if(Number(getComputedStyle(el).opacity)<.08)continue;
          if(el.matches('.flying-card'))stats.ghost++;
          else stats.animated++;
          const r=rect(el);
          if(r.left< -1||r.top< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)
            stats.issues[el.className]??=[r.x,r.y,r.width,r.height];
        }
        requestAnimationFrame(frame);
      }
      frame();
    });
    let taps=0,drags=0,draws=0,colors=0,last=room.version,progress=Date.now();
    for(let i=0;i<500;i++){
      const r=store.read(code),s=r.game;
      if(r.version!==last){
        progress=Date.now();last=r.version;
        if(last%40===0)console.log(game,width,last);
      }
      assert.ok(Date.now()-progress<20000,'Stalled '+game+' '+width);
      if(s.result!==null)break;
      if(s.turn!==0){
        await p.waitForTimeout(180);
        i--;
        continue;
      }
      await p.waitForFunction(()=>!document.querySelector('.fx-card,.awaiting-card')&&document.querySelector('.hand [data-hand]:enabled,[data-action=uno-draw]:enabled,[data-action=uno-pass]:enabled'));
      const sent=p.waitForResponse(r=>r.url().endsWith('/moves'),{timeout:5000}).catch(()=>null);
      const action=botAction(s,0);
      if(action.card===undefined){
        await p.locator('.card-moves [data-action="'+(action.draw?'uno-draw':'uno-pass')+'"]').tap();
        draws++;
      }else{
        const card=p.locator('.hand [data-hand="'+action.card+'"]');
        await card.scrollIntoViewIfNeeded();
        if(taps<drags){await card.tap();taps++;}
        else{
          const b=await card.boundingBox(),z=await p.locator('.table-felt,.club-felt').first().boundingBox();
          const x=b.x+b.width/2,y=b.y+b.height/2;
          await touch('touchStart',x,y);
          for(let k=1;k<=10;k++)await touch('touchMove',x+(z.x+z.width/2-x)*k/10,y+(z.y+z.height/2-y)*k/10);
          if(!drags&&process.env.TAVOLO_SCREENSHOTS)await p.screenshot({path:'../drag'+game+width+'.png'});
          await touch('touchEnd');
          drags++;
        }
        if(action.color){await p.locator('[data-uno-color="'+action.color+'"]').tap();colors++;}
      }
      const reply=await sent;
      if(reply&&!reply.ok())console.log(game,width,reply.status(),(await reply.text()).slice(0,80));
      if(reply)await reply.finished();
      if(!reply?.ok()||store.read(code).version===r.version){
        console.log('FAILED',game,width,taps,drags,action,JSON.stringify(await p.evaluate(()=>window.stats)));
        if(process.env.TAVOLO_SCREENSHOTS)await p.screenshot({path:'../fail'+game+width+'.png'});
        throw Error('Input ignored '+game+' '+width);
      }
    }
    await p.waitForTimeout(2500);
    const end=store.read(code),stats=await p.evaluate(()=>window.stats);
    console.log(game,width,end.version-room.version,end.game.result,{taps,drags,draws,colors},JSON.stringify(stats),errors);
    await p.close();
    assert.notEqual(end.game.result,null);
    assert.ok(taps&&drags&&stats.ghost&&stats.animated);
    assert.ok(stats.edges.every(Boolean));
    if(game!=='uno')assert.equal(stats.collections,(end.version-room.version)/4-1);
    assert.equal(stats.cancels,0);
    assert.deepEqual(errors,[]);
    assert.deepEqual(stats.issues,{});
  }
  const results=await Promise.allSettled(['briscola','tressette','uno'].flatMap(g=>[play(g,390,844),play(g,844,390)]));
  for(const r of results)if(r.status==='rejected')console.log(r.reason.message);
  for(const r of results)if(r.status==='rejected')throw r.reason;
});
