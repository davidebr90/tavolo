import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Scopa reserves the same felt and hand across deals, including an empty hand and preview',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const p=await browser.newPage({reducedMotion:'reduce'});
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.goto(origin);
  const id=()=>randomBytes(32).toString('hex');
  for(const [width,height] of [[320,568],[1366,768]]){
    const code=id().slice(0,24),tokens=[id(),id()];
    async function call(side,path='',data){
      const res=await fetch(origin+'/api/rooms/'+code+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+tokens[side],'Content-Type':'application/json'},body:JSON.stringify(data)});
      assert.equal(res.status,200);
      return res.json();
    }
    await call(0,'',{name:'Anna',game:'scopa'});
    await call(1,'/join',{name:'Luca'});
    await p.setViewportSize({width,height});
    await p.evaluate(([c,t])=>localStorage.setItem('tavolo:'+c,t),[code,tokens[0]]);
    await p.goto(origin+'/?stanza='+code);
    const card=p.locator('.hand [data-hand]').first();
    await card.waitFor();
    await card.hover();
    await p.locator('#card-glass').waitFor({timeout:4000});
    const box=await p.locator('#card-glass').boundingBox();
    assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height);
    const measure=()=>p.evaluate(()=>['.table-rail','.table-felt','.hand'].flatMap(sel=>{
      const r=document.querySelector(sel).getBoundingClientRect();
      return [r.x,r.y,r.width,r.height].map(Math.round);
    }));
    const first=await measure();
    for(let i=0;i<12;i++){
      const side=i%2,s=await call(side),card=s.game.hand[0];
      const next=await call(side,'/moves',{version:s.version,id:id(),action:{card,take:s.game.takes[card][0]}});
      await p.waitForFunction(([num,turn])=>document.querySelectorAll('.hand [data-hand]').length===num&&
        document.querySelector('.seat[aria-current=true]')?.getAttribute('data-other')===String(turn),[next.game.handCounts[0],next.game.turn],{timeout:4000});
      assert.deepEqual(await measure(),first,width+' move '+i+' '+JSON.stringify(await measure())+' vs '+JSON.stringify(first));
    }
  }
});
