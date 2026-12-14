import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
test('Virtual pot in mobile creation, office and table',{skip:!process.env.TAVOLO_BROWSER_TEST},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  p.setDefaultTimeout(7500);
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const tap=q=>p.locator(q).tap();
  await p.goto(origin);
  await tap('[data-office="1"]');
  await p.locator('.office-form input[name=member]').fill('Anna');
  await tap('.office-form button');
  await tap('.office-members a');
  await tap('[data-create=briscola][data-rival=computer]');
  assert.equal(await p.locator('#fund-enable').isChecked(),false);
  await tap('#fund-enable');
  assert.equal(await p.locator('#fund-currency').inputValue(),'EUR');
  await p.locator('#fund-currency').selectOption('USD');
  await p.locator('#fund-value').fill('87,55');
  if(process.env.SOLO_SCREEN)await p.screenshot({path:'../fund321.png'});
  await tap('.form-row .primary');
  await p.locator('[data-fund]').waitFor();
  await p.reload();
  await tap('[data-fund]');
  assert.match(await p.locator('.fund-total').innerText(),/87,55.*USD/);
  await p.keyboard.press('Escape');
  for(const [width,height] of [[320,568],[844,390],[1400,740]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(300);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1));
  }
  await p.goto(origin+'/?vista=uffici&ufficio=1');
  await p.getByText(/Fondo virtuale 87,55/).first().waitFor();
  assert.deepEqual(errors,[]);
});

import {create,join} from '../src/room.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {randomBytes} from 'node:crypto';
test('Currency on seats, bets, pot, logs and personal balances',{skip:!process.env.TAVOLO_BROWSER_TEST},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory);
  const p=await browser.newPage({viewport:{width:1400,height:800},reducedMotion:'reduce'});
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
  p.setDefaultTimeout(7500);
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.goto(origin);
  for(const [id,currency] of [['texas-holdem','EUR'],['poker-italiano','USD'],['sette-mezzo','USD'],['stoppa','EUR'],['texas-holdem',null]]){
    const token=randomBytes(32).toString('hex'),code=randomBytes(12).toString('hex');
    const room=create(id,'Ada',token,{players:4,...(currency?{fund:{currency,cents:17345}}:{})});
    for(const n of ['Bea','Elia','Gino'])join(room,n,randomBytes(32).toString('hex'));
    store.save(code,room);
    await p.evaluate(([c,t])=>localStorage.setItem('tavolo:'+c,t),[code,token]);
    await p.goto(origin+'/?stanza='+code);
    const poker=id.includes('poker')||id.includes('texas'),sym=currency==='USD'?'$':'€';
    const seats=p.locator(poker?'.stack-amount':'.trad-seat span');
    await seats.first().waitFor();
    assert.equal(await seats.count(),4);
    assert.doesNotMatch(await p.locator('.match').innerHTML(),/fiches|fishes/i);
    if(!currency){assert.match(await p.locator('.match').innerText(),/gettoni/);continue;}
    const amount=(poker?room.game.stacks:room.game.scores)[0];
    assert.ok((await seats.allTextContents()).every(text=>text.includes(sym)));
    if(poker)assert.ok((await p.locator('[data-pot]').innerText()).includes(sym));
    await p.locator('[data-fund]').click();
    assert.equal(await p.locator('.fund-awards strong').count(),4);
    assert.ok((await p.locator('.fund-awards strong').first().innerText()).includes(sym));
    await p.keyboard.press('Escape');
    await p.locator('#profile-button').evaluate(b=>b.click());
    assert.ok((await p.locator('.profile-dialog .fund-awards').innerText()).includes(amount+'\u00a0'+sym));
    await p.keyboard.press('Escape');
    for(const [width,height] of [[390,844],[844,390],[1400,800]]){
      await p.setViewportSize({width,height});
      await p.waitForTimeout(250);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.documentElement.scrollHeight<=innerHeight+1),id+' '+width);
    }
    await p.locator(poker?'[data-seat-info="0"]':'[data-trad-log="0"]').click();
    assert.ok((await p.locator('dialog[open]').innerText()).includes(sym));
    await p.keyboard.press('Escape');
  }
  assert.deepEqual(errors,[]);
});
