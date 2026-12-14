import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {catalog} from '../public/catalog.mjs';
import {anyAction} from '../src/bots.mjs';
import {create,join,submit} from '../src/room.mjs';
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

test('Four-seat Briscola and Tressette keep the trick, hand and counters visible on phones',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:60000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory);
  const page=await browser.newPage({hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin);
  for(const game of ['briscola','tressette']){
    const code=id().slice(0,24),tokens=[id(),id(),id(),id()];
    const room=create(game,'Anna',tokens[0],{players:4});
    ['Davide','Luca','Marta'].forEach((name,i)=>join(room,name,tokens[i+1]));
    for(let i=0;i<8;i++){
      const s=room.game;
      submit(room,tokens[s.turn],{version:room.version,id:id(),action:anyAction(s,s.turn)});
    }
    store.save(code,room);
    await page.evaluate(([c,t])=>localStorage.setItem('tavolo:'+c,t),[code,tokens[0]]);
    await page.goto(origin+'/?stanza='+code);
    await page.locator('.card-center .playing-card').last().waitFor();
    for(const [width,height] of [[320,568],[360,640],[375,667],[390,844],[412,915],[430,932]]){
      await page.setViewportSize({width,height});
      const issues=await page.evaluate(async()=>{
        await document.fonts.ready;
        for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);
        const rect=q=>document.querySelector(q)?.getBoundingClientRect();
        const all=q=>[...document.querySelectorAll(q)].map(e=>e.getBoundingClientRect());
        const trump=rect('.trump'),stock=rect('.stock span:last-child'),felt=rect('.table-felt,.club-felt');
        const cards=all('.card-center .playing-card'),hand=rect('.hand'),errors=[];
        if(document.documentElement.scrollHeight>innerHeight+1)errors.push('page overflow');
        if(trump&&stock.left<trump.right)errors.push('trump overlaps stock count');
        if(cards.length!==4||cards.some(c=>c.x<felt.x||c.right>felt.right||c.top<felt.top||c.bottom>felt.bottom))errors.push('trick');
        if(all('.hand .playing-card').some(c=>c.left<hand.left-1||c.right>hand.right+1))errors.push('hand');
        if(all('.seat-plate').some(c=>c.x<0||c.right>innerWidth))errors.push('seat');
        if(rect('.briscola-outcome')?.top<Math.max(...cards.map(c=>c.bottom)))errors.push('overlapping outcome');
        return errors;
      });
      assert.deepEqual(issues,[],game+' '+width+'x'+height);
    }
  }
});
