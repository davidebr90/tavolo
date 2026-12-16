import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Office members find simultaneous games and take over the exact computer seat after consent',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const errors=[];
  async function visit(name,create){
    const p=await browser.newPage({viewport:{width:360,height:740},hasTouch:true,reducedMotion:'reduce'});
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.goto(origin);
    await p.locator('[data-office="'+(create?'create':'2')+'"]').tap();
    await p.locator('.office-form input[name=member]').fill(name);
    if(create)await p.fill('[name=title]','Ufficio Aurora');
    await p.locator('.office-form button').tap();
    await p.locator('.office-members').waitFor();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    return p;
  }
  const host=await visit('Lia',true);
  async function start(id){
    await host.locator('.office-members a').tap();
    await host.locator('[data-rival=computer][data-create="'+id+'"]').tap();
    await host.locator('.form-row .primary').tap();
    await host.locator('.match').waitFor();
  }
  await start('tris');
  await host.goto(origin+'/?vista=uffici&ufficio=2');
  await start('scopa');
  const match=host.url();
  await host.goto(origin+'/?vista=uffici');
  await host.locator('[data-edit-office="2"]').tap();
  await host.fill('.office-form input[name=title]','Dopo cena');
  await host.fill('.office-form textarea','Carte & amici <3');
  await host.locator('.office-form button').tap();
  await host.getByText('Dopo cena',{exact:true}).waitFor();
  await host.reload();
  await host.getByText('Carte & amici <3',{exact:true}).waitFor();
  await host.goto(match);
  const guest=await visit('Leo',false);
  assert.equal(await guest.locator('.office-title h1').textContent(),'Dopo cena');
  assert.equal(await guest.locator('[data-edit-office]').count(),0);
  assert.equal(await guest.locator('.office-grid article').count(),2);
  const table=guest.locator('.office-grid article').filter({hasText:'Scopa'});
  await table.locator('[data-replace]').tap();
  await host.locator('.requests [data-vote=approve]').waitFor();
  assert.equal(await guest.locator('.hand').count(),0);
  await host.locator('.requests [data-vote=approve]').tap();
  await guest.locator('.hand').waitFor();
  assert.equal(await guest.locator('.hand [data-hand]').count(),3);
  assert.equal(new URL(guest.url()).searchParams.get('stanza'),new URL(host.url()).searchParams.get('stanza'));
  assert.deepEqual(errors,[]);
});
