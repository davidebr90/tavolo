import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Touch, click, drag cancellation and compact room layout', {
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true,reducedMotion:'reduce'});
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
    await page.locator('.hand').waitFor();
  }
  async function fits(selector){
    const box=await page.locator(selector).evaluate(el=>el.getBoundingClientRect().toJSON());
    const size=page.viewportSize();
    console.log(selector,size.width,size.height,box.y,box.bottom);
    assert.ok(box.y>=0&&box.bottom<=size.height+1,selector+' fits');
    assert.equal(await page.evaluate(()=>scrollY),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  }
  for(const id of ['burraco','scala40']){
    await open(id,4);
    await fits('.club-actions');
    await page.locator('[data-club=draw]').tap();
    const card=page.locator('[data-pick]:enabled').first();
    await card.tap();
    assert.equal(await card.getAttribute('aria-pressed'),'true');
    await page.locator('[data-club=discard]').click();
    await page.locator('[data-club=draw]').waitFor();
    await fits('.club-actions');
  }
  await open('tressette',4);
  await fits('.hand');
  await page.locator('[data-hand]:enabled').first().tap();
  await page.locator('.trick-card').first().waitFor();
  await page.setViewportSize({width:1280,height:720});
  await open('scopa',4);
  const first=page.locator('[data-hand]:enabled').first();
  await first.waitFor();
  await fits('.hand');
  assert.equal(await page.locator('#room-menu-toggle').isVisible(),true);
  const drag=async target=>{
    const from=await first.boundingBox(),to=await page.locator(target).boundingBox();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await page.mouse.down();
    await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10});
    await page.mouse.up();
  };
  await drag('header.top');
  assert.equal(await page.locator('.hand [data-hand]').count(),10);
  await drag('.table-felt');
  await page.waitForFunction(()=>document.querySelectorAll('.hand [data-hand]').length===9);
  await fits('.hand');
  await open('scopa',2);
  await first.click();
  await page.waitForFunction(()=>document.querySelectorAll('.hand [data-hand]').length===2||document.querySelector('[data-take]'));
  assert.deepEqual(errors,[]);
});

test('Burraco target selection reaches the mobile scoreboard',{skip:!process.env.TAVOLO_BROWSER_TEST,timeout:60000},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const p=await browser.newPage({viewport:{width:360,height:640},hasTouch:true});
  p.setDefaultTimeout(10000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.addInitScript(()=>localStorage.setItem('tavolo:nickname','Anna'));
  await p.goto(origin+'/?vista=giochi');
  await p.locator('[data-rival=computer][data-create=burraco]').click();
  await p.selectOption('#room-target','2005');
  await p.selectOption('#room-level','2');
  assert.equal(await p.locator('#room-target').inputValue(),'2005');
  await p.locator('.form-row .primary').tap();
  await p.locator('.club-score').waitFor();
  assert.match(await p.locator('.club-score').textContent(),/2[.]?005/);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.ok(await p.locator('[data-club=draw]').isVisible());
});
