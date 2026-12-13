import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {create,join,submit,snapshot,chat,spectator,botTurn} from '../src/room.mjs';

test('Only the host can fill vacancies and waiting changes preserve team order and chat',()=>{
  const room=create('scopa','Anna','host',{players:4});
  const change=(computerSeat,token='host',version=room.version)=>submit(room,token,{version,id:'change-'+version,action:{computerSeat}});
  change(1);
  join(room,'Luca','guest');
  chat(room,'guest',{id:'a'.repeat(32),text:'Pronto'});
  assert.equal(botTurn(room),-1);
  assert.throws(()=>change(3,'guest'));
  assert.throws(()=>change(3,spectator));
  assert.throws(()=>change(2));
  assert.throws(()=>change(3,'host',1));
  change(1);
  assert.deepEqual(snapshot(room,'guest').places,[0,2]);
  assert.equal(room.chat[0].side,1);
  change('all');
  const view=snapshot(room,'guest');
  assert.deepEqual(view.bots,[false,true,false,true]);
  assert.equal(view.side,2);
  assert.equal(view.chat[0].side,2);
  assert.equal(view.game.hand.length,10);
  assert.equal(view.requiresConsent,false);
  assert.throws(()=>change(1));
});

test('A host can complete every multiplayer table alone',()=>{
  for(const game of ['memory','briscola','scopa','uno','poker-italiano','texas-holdem']){
    const room=create(game,'Anna','host',{players:4});
    submit(room,'host',{version:0,id:'fill',action:{computerSeat:'all'}});
    assert.deepEqual(snapshot(room,'host').bots,[false,true,true,true]);
    assert.throws(()=>join(room,'Late','late'));
  }
});

test('A guest and two computers start a four-seat table without scrolling', {
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:60000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const code=randomBytes(12).toString('hex'), host=randomBytes(32).toString('hex'), guest=randomBytes(32).toString('hex');
  async function post(token,path,body){
    const res=await fetch(origin+'/api/rooms/'+code+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal(res.status,200);
  }
  await post(host,'',{game:'scopa',name:'Anna',options:{players:4}});
  const page=await browser.newPage({viewport:{width:360,height:640},reducedMotion:'reduce'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await page.addInitScript(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,host]);
  await page.goto(origin+'/?vista=giochi');
  await page.locator('.primary[data-create="scopa"]').click();
  const target=page.locator('#room-target');
  assert.equal(await target.isVisible(),false);
  await page.selectOption('#room-players','4');
  assert.equal(await target.isVisible(),true);
  assert.equal(await target.inputValue(),'21');
  await target.selectOption('11');
  await page.goto(origin+'/?stanza='+code);
  await page.locator('[data-computer="1"]').click();
  await page.locator('.waiting .cpu').waitFor();
  await post(guest,'/join',{name:'Luca'});
  await page.locator('.waiting').getByText('Luca').waitFor();
  await page.locator('[data-computer="3"]').click();
  await page.locator('.hand [data-hand]:enabled').first().waitFor();
  for(const [width,height] of [[360,640],[1366,768],[1280,720],[1024,768]]){
    await page.setViewportSize({width,height});
    await page.waitForFunction(w=>innerWidth===w&&document.querySelector('.hand')?.offsetHeight>0,width);
    const hand=await page.locator('.hand').evaluate(el=>el.getBoundingClientRect().toJSON());
    assert.ok(hand.y>=0&&hand.y+hand.height<=height,'hand visible at '+width);
    assert.equal(await page.evaluate(()=>scrollY),0);
  }
  const top=()=>page.locator('.hand').evaluate(el=>Math.round(el.getBoundingClientRect().y));
  const initial=await top();
  await page.locator('.hand [data-hand]:enabled').first().press('Enter');
  await page.waitForFunction(()=>document.querySelector('.banner')?.textContent.includes('Luca'));
  assert.equal(await page.evaluate(()=>scrollY),0);
  assert.equal(await top(),initial);
});
