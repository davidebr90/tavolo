import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {catalog} from '../public/catalog.mjs';
import {create,join} from '../src/room.mjs';
import {randomBytes} from 'node:crypto';
const id=()=>randomBytes(32).toString('hex');
test('Catalog fit',{skip:!process.env.TAVOLO_BROWSER_TEST,timeout:180000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory),errors=[];
  const p=await browser.newPage({reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.goto(origin);
  for(const game of Object.keys(catalog)){
    const token=id(),code=id().slice(0,24),players=catalog[game].seats?.[0]||2;
    const r=create(game,'Anna',token,{players});
    for(let i=1;i<players;i++)join(r,'Marta'+i,id());
    store.save(code,r);
    await p.evaluate(([c,t])=>localStorage.setItem('tavolo:'+c,t),[code,token]);
    await p.goto(origin+'/?stanza='+code);
    await p.locator('.match').waitFor({timeout:3000});
    const line=[];
    for(const [width,height] of [[1440,726],[1440,900],[390,844],[844,390],[320,568],[1366,768],[1024,768],[768,1024],[375,667],[360,740],[812,375],[667,375],[430,932]]){
      await p.setViewportSize({width,height});
      await p.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);});
      const stats=await p.evaluate(()=>{
        const el=document.querySelector('.duel-board>:first-child,.salon .faces,.salon .cross,.sea-chart,.memory-grid,.club-felt,.table-rail');
        const b=el?.getBoundingClientRect();
        const d=document.documentElement;
        return [b?.width,b?.height,innerHeight-document.querySelector('.match').getBoundingClientRect().bottom,d.scrollWidth-innerWidth,d.scrollHeight-innerHeight].map(Math.round);
      });
      const [w,h,free,overflow]=stats;
      if(!w||!h||free<0||overflow>1||stats[4]>1)errors.push([game,width,height,stats]);
      if(game==='chess'&&width===1440){
        assert.ok(w===h&&w>=height*.78);
        if(process.env.TAVOLO_SCREENSHOTS)await p.screenshot({path:'../chess'+height+'.png'});
      }
      line.push(stats.join('/'));
    }
    console.log(game,line.join(' '));
  }
  assert.deepEqual(errors,[]);
});
