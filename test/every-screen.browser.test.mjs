import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {create,join} from '../src/room.mjs';
import {catalog} from '../public/catalog.mjs';
const skip=!process.env.TAVOLO_BROWSER_TEST, id=()=>randomBytes(32).toString('hex');
const names=['Anna','Marta','Carlo','Luca','Elena','Paolo'];
function table(store,game,players) {
  const seats=players??catalog[game].seats?.[0]??2, tokens=Array.from({length:seats},id), code=id().slice(0,24);
  const room=create(game,names[0],tokens[0],catalog[game].seats?{players:seats}:undefined);
  for(let i=room.players.length;i<seats;i++)join(room,names[i],tokens[i]);
  return {room,code,token:tokens[0],save(){store.save(code,room);}};
}
async function enter(page,origin,{code,token}) {
  await page.goto(origin);
  await page.evaluate(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
  await page.goto(origin+'/?stanza='+code);
  await page.locator('.match').waitFor();
}
test('Every game fits the smallest phone, a phone on its side, a laptop and a large monitor',{skip,timeout:120000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t), store=localRooms(directory), wrong=[];
  const games=Object.keys(catalog);
  await Promise.all([0,1,2].map(async lane=>{
    const context=await browser.newContext({hasTouch:true,reducedMotion:'reduce'}), page=await context.newPage();
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    page.on('pageerror',e=>wrong.push(e.message));
    for(const game of games.filter((_,i)=>i%3===lane)) {
      const seat=table(store,game);seat.save();
      await enter(page,origin,seat);
      for(const [width,height] of [[320,568],[667,375],[1440,900],[2560,1440]]) {
        await page.setViewportSize({width,height});
        await page.evaluate(async()=>{for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);});
        const over=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]);
        if(over.some(n=>n>1))wrong.push(game+' '+width+'x'+height+' '+over);
      }
    }
  }));
  assert.deepEqual(wrong,[]);
});
test('A collected pile of 24 cards stays in sight on a phone, and turning it back moves nothing',{skip,timeout:60000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t), store=localRooms(directory);
  const seat=table(store,'burraco',4), game=seat.room.game;
  game.turn=0;
  while(game.hands[0].length<24)game.hands[0].push(game.stock.pop());
  seat.save();
  const page=await (await browser.newContext({viewport:{width:360,height:724},hasTouch:true,isMobile:true,reducedMotion:'reduce'})).newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await enter(page,origin,seat);
  const measure=()=>page.evaluate(async()=>{
    for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
    const hand=document.querySelector('.meld-hand'), box=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round);};
    return {hidden:hand.scrollHeight-hand.clientHeight,hand:box(hand),felt:box(document.querySelector('.club-felt'))};
  });
  const before=await measure();
  assert.ok(before.hidden<=1,JSON.stringify(before));
  await page.setViewportSize({width:724,height:360});await measure();
  await page.setViewportSize({width:360,height:724});
  assert.deepEqual(await measure(),before);
});
test('Crowned pieces stay round and leave the draughts board square',{skip,timeout:60000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t), store=localRooms(directory);
  const seat=table(store,'dama');
  seat.room.game.board=seat.room.game.board.map(piece=>piece?piece+2:piece);
  seat.save();
  const page=await (await browser.newContext({hasTouch:true,reducedMotion:'reduce'})).newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await enter(page,origin,seat);
  for(const [width,height] of [[320,568],[667,375],[844,390],[1366,768]]) {
    await page.setViewportSize({width,height});
    const uneven=await page.evaluate(async()=>{
      for(let i=0;i<5;i++)await new Promise(requestAnimationFrame);
      return [...document.querySelectorAll('.board .cell,.board .disc')].filter(e=>{const b=e.getBoundingClientRect();return Math.abs(b.width-b.height)>1;}).length;
    });
    assert.equal(uneven,0,width+'x'+height);
  }
});
test('The page opens while the font host is silent',{skip,timeout:30000},async t=>{
  const {origin,browser}=await startRoomBrowser(t), page=await browser.newPage();
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():undefined);
  await page.goto(origin,{waitUntil:'commit'});
  await page.locator('#app h1').waitFor({timeout:8000});
});
test('Cards that cannot be played stay dim while a move is on its way',{skip,timeout:30000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t), store=localRooms(directory);
  const seat=table(store,'uno',2), game=seat.room.game;
  game.turn=0;
  seat.save();
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await enter(page,origin,seat);
  const dim=()=>page.locator('.hand button').evaluateAll(cards=>cards.map(card=>getComputedStyle(card).filter!=='none'));
  const before=await dim();
  let release;
  const gate=new Promise(resolve=>{release=resolve;});
  await page.route('**/moves',async r=>{await gate;await r.continue();});
  const playable=page.locator('.hand button:enabled');
  const first=await playable.count()?playable.first():page.locator('[data-action=uno-draw]:enabled').first();
  await first.click();
  const color=page.locator('[data-uno-color]').first();
  if(await color.isVisible().catch(()=>false))await color.click();
  await page.locator('.hand button:enabled').first().waitFor({state:'detached'});
  assert.deepEqual(await dim(),before);
  release();
});
