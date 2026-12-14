import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {create,join,submit,snapshot} from '../src/room.mjs';
import {botAction} from '../src/bots.mjs';
import {randomBytes} from 'node:crypto';
const id=()=>randomBytes(32).toString('hex');
function gameRun(game){
  const tokens=Array.from({length:4},id),old=Math.random;
  let seed=game==='uno'?24:2;
  // Fixed shuffles in the isolated test process only. UNO includes a +4 and a 12-card hand.
  const randomValues=crypto.getRandomValues;
  crypto.getRandomValues=a=>{for(let i=0;i<a.length;i++)a[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0);return a;};
  try{
    Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const room=create(game,'Anna',tokens[0],{players:4});
    tokens.slice(1).forEach((token,i)=>join(room,['Marta','Carlo','Luca'][i],token));
    const start=structuredClone(room),states=[];
    while(room.game.result===null&&states.length<400){
      const s=room.game,action=botAction(s,s.turn);
      submit(room,tokens[s.turn],{version:room.version,id:id(),action});
      states.push(snapshot(room,tokens[0]));
    }
    assert.notEqual(room.game.result,null);
    return {start,states,token:tokens[0]};
  }finally{crypto.getRandomValues=randomValues;Math.random=old;}
}

test('Complete four-player Briscola, Tressette and UNO on touch screens',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:480000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory),errors=[];
  async function open(start,token,width,height){
    const code=id().slice(0,24);
    store.save(code,start);
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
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
  async function complete(game,width,height){
    const {start,states,token}=gameRun(game),p=await open(start,token,width,height);
    const stats=await p.evaluate(async states=>{
      const stats={frames:0,motion:0,throws:0,grabs:0,draws:0,issues:{}};
      const rect=e=>e.getBoundingClientRect();
      const bounds=()=>['.table-rail,.club-felt','.hand'].flatMap(q=>{
        const b=rect(document.querySelector(q));return [b.x,b.y,b.width,b.height];
      });
      const base=bounds(),frame=()=>new Promise(requestAnimationFrame);
      for(const [i,state] of states.entries()){
        const g=state.game;
        const fail=(key,value)=>stats.issues[key]??=[i,value];
        window.feed(state);
        const initial=document.querySelectorAll('.fx-card').length;
        const play=g.id==='tressette'||g.last.type==='play';
        const grab=g.trick?.length===1&&i>0;
        if(play&&initial)stats.throws++;
        if(grab&&initial>=5)stats.grabs++;
        if(play&&!initial||grab&&initial<5)fail('missing flight',initial);
        let moving=false,peak=initial;
        const start=performance.now();
        do{
          await frame();
          stats.frames++;
          const ghosts=[...document.querySelectorAll('.fx-card')];
          peak=Math.max(peak,ghosts.length);
          const live=ghosts.filter(el=>Number(getComputedStyle(el).opacity)>.08);
          if(live.length){stats.motion++;moving=true;}
          const d=document.documentElement;
          if(d.scrollHeight>innerHeight+1||d.scrollWidth>innerWidth+1)fail('overflow',[d.scrollWidth,d.scrollHeight]);
          const now=bounds();
          if(now.some((v,j)=>Math.abs(v-base[j])>1))fail('shift',[base,now]);
          const hand=rect(document.querySelector('.hand'));
          for(const card of document.querySelectorAll('.hand .playing-card')){
            const r=rect(card);
            if(r.top<hand.top-1||r.bottom>hand.bottom+1||r.left<hand.left-1||r.right>hand.right+1)fail('hand clipped',[r.x,r.y,r.width,r.height]);
          }
          for(const el of live){
            const r=rect(el);
            if(r.left< -1||r.top< -1||r.bottom>innerHeight+1||r.right>innerWidth+1)
              fail('flight clipped',[r.x,r.y,r.width,r.height]);
          }
          for(const el of document.querySelectorAll('.card-center .playing-card:not(.under)')){
            const r=rect(el),t=rect(el.closest('.table-rail,.club-felt'));
            if(r.left<t.left-1||r.right>t.right+1||r.top<t.top-1||r.bottom>t.bottom+1)fail('table card clipped',[r.x,r.y,r.width,r.height]);
          }
          if(performance.now()-start>4500){fail('stuck',ghosts.length);break;}
        }while(document.querySelector('.fx-card,.awaiting-card')||performance.now()-start<100);
        if((play||g.last?.type==='draw')&&!moving)fail('no visible frames',initial);
        if(peak>initial||!play&&peak)stats.draws++;
      }
      return stats;
    },states);
    console.log(game,width,states.length,Math.max(...states.map(s=>s.game.hand.length)),states.at(-1).game.scores,states.at(-1).game.result,JSON.stringify(stats));
    if(game!=='uno')assert.equal(stats.grabs,states.length/4-1); // The final trick stays on the felt.
    if(!stats.motion||Object.keys(stats.issues).length)errors.push(game+' '+width);
    await p.close();
  }
  await Promise.all([390,320].flatMap(w=>['briscola','tressette','uno'].map(game=>complete(game,w,w===390?844:568))));
  assert.deepEqual(errors,[]);
});
