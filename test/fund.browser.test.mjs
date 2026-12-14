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
