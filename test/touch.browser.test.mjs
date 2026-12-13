import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Touch tables, chat, mobile card size and hover bounds', {
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  let page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,reducedMotion:'no-preference'});
  page.setDefaultTimeout(12000);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const token=randomBytes(32).toString('hex'),headers={Authorization:'Bearer '+token,'Content-Type':'application/json'};
  await page.goto(origin);
  async function open(game,players){
    const code=randomBytes(12).toString('hex');
    const res=await fetch(origin+'/api/rooms/'+code,{method:'POST',headers,body:JSON.stringify({name:'Anna',game,options:{players,bots:players-1}})});
    assert.equal(res.status,200);
    await page.evaluate(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
    await page.goto(origin+'/?stanza='+code);
    await page.locator('.match').waitFor();
  }
  await page.setViewportSize({width:320,height:568});
  await open('volti',2);
  await page.locator('[data-ask]').tap();
  await page.locator('.salon-options button').first().tap();
  await page.locator('.faces .excluded').first().waitFor();
  await open('intrecci',2);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('[data-word]').first().tap();
  await page.locator('.salon-options button').first().tap();
  await page.locator('.salon .fresh').first().waitFor();
  await open('scopa',2);
  await page.locator('[data-hand]:enabled').first().waitFor();
  await page.locator('.quick-chat').tap();
  await page.locator('#chat-panel').waitFor();
  await page.locator('.chat-tools>summary').tap();
  await page.locator('#chat-panel .editor-tools').waitFor();
  await page.locator('#chat-panel .panel-close').tap();
  await page.locator('[data-summary]').tap();
  await page.locator('dialog .summary-list').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.capture-stack button').first().tap();
  await page.locator('dialog .capture-gallery').waitFor();
  await page.keyboard.press('Escape');
  assert.ok((await page.locator('.hand .playing-card').first().boundingBox()).height>100);
  assert.ok((await page.locator('.card-center .playing-card').first().boundingBox()).height>85);
  await page.close();
  page=await browser.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.goto(origin);
  await open('scopa',2);
  await page.locator('[data-hand]:enabled').first().waitFor();
  assert.ok(await page.evaluate(()=>matchMedia('(hover:hover)').matches));
  for(const [width,height] of [[320,568],[390,844],[1024,600],[1366,768],[1600,920]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(500);
    for(const card of await page.locator('.hand [data-hand]').all()){
      await card.hover();
      const clipped=await card.evaluate(async el=>{
        const row=el.closest('.hand');
        for(let i=0;i<8;i++){
          await new Promise(requestAnimationFrame);
          const a=el.getBoundingClientRect(),b=row.getBoundingClientRect();
          if(a.top<b.top||a.left<b.left||a.bottom>b.bottom||a.right>b.right||a.bottom>innerHeight)return true;
        }
        return false;
      });
      assert.equal(clipped,false,'card outside hand at '+width);
    }
  }
  assert.deepEqual(errors,[]);
});
