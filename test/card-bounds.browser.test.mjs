import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';

test('Ranks, suits and selection borders fit the hand, including adjacent selections', {
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const page=await browser.newPage({viewport:{width:1366,height:683},hasTouch:true,reducedMotion:'reduce'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const token=randomBytes(32).toString('hex');
  await page.goto(origin);
  async function open(game,players=4){
    const code=randomBytes(12).toString('hex');
    const res=await fetch(origin+'/api/rooms/'+code,{method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({name:'Anna',game,options:{players,bots:players-1}})});
    assert.equal(res.status,200);
    await page.evaluate(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
    await page.goto(origin+'/?stanza='+code);
    await page.locator('.hand button').first().waitFor();
  }
  for(const game of ['scala40','burraco']){
    await open(game);
    await page.locator('[data-stock=draw]').click();
    await page.locator('[data-sort-hand=rank]').click();
    assert.equal(await page.locator('[data-sort-hand=rank]').getAttribute('aria-pressed'),'true');
    const cards=page.locator('.club-card:enabled');
    await cards.nth(6).click();
    await cards.nth(7).tap();
    await cards.first().press('Enter');
    await cards.last().click();
    assert.equal(await page.locator('.club-card[aria-pressed=true]').count(),4);
    assert.ok(await cards.last().locator('.printed').evaluate(el=>getComputedStyle(el).backgroundImage.startsWith('url(')));
    for(const [width,height] of [[1366,683],[1440,900],[1024,600],[768,1024],[390,844],[360,640],[320,568],[844,390]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>innerWidth===w,width);
      // Check a selected card at the edge and one next to another selection.
      for(const face of [cards.nth(6),cards.last()]){
        await page.mouse.move(1,1);
        await face.hover();
        const preview=page.locator('#card-glass > *');
        await preview.waitFor({timeout:3000});
        const box=await preview.boundingBox();
        assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,
          game+' '+width+'×'+height+' preview outside viewport');
        assert.equal(await face.getAttribute('aria-pressed'),'true');
      }
      const issues=await page.locator('.club .hand').evaluate(hand=>{
        const bounds=hand.getBoundingClientRect(),errors=[];
        const rects=Array.from(hand.children,c=>c.getBoundingClientRect());
        const felt=document.querySelector('.club-felt').getBoundingClientRect();
        if(innerWidth>=900&&felt.right>bounds.left)errors.push('table not on left');
        for(const c of hand.children){
          const printed=c.querySelector('.printed'),face=printed.getBoundingClientRect();
          if(c.querySelector('.corner')||getComputedStyle(printed.querySelector('.index')).display!=='none')errors.push('duplicate index');
          if(face.right>bounds.right+1||face.left<bounds.left-1||face.top<bounds.top-1||face.bottom>bounds.bottom+1)errors.push('face clipped');
          if(c.clientWidth<face.width*.22)errors.push('rank covered');
        }
        for(const [i,r] of rects.entries()){
          if(r.top<bounds.top||r.bottom>bounds.bottom||r.left<bounds.left||r.right>bounds.right)errors.push('clipped '+i);
          if(rects.slice(0,i).some(b=>r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top))errors.push('overlap '+i);
        }
        if(document.querySelector('.club-actions').getBoundingClientRect().bottom>innerHeight+1)errors.push('actions off screen');
        if(document.documentElement.scrollWidth>innerWidth||scrollY)errors.push('page scroll');
        return errors;
      });
      assert.deepEqual(issues,[],game+' '+width+'×'+height+' '+issues.join(', '));
    }
    await page.setViewportSize({width:1366,height:683});
  }
  await open('scopa',2);
  await page.locator('.hand [data-hand]:enabled').first().waitFor();
  const rail=await page.locator('.table-rail').boundingBox();
  assert.ok(rail.width>1200);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&
    document.querySelector('.hand').getBoundingClientRect().bottom>=innerHeight-30));
  const menu=page.locator('.table-menu');
  await page.locator('.table-felt').click({button:'right'});
  await menu.waitFor({timeout:3000});
  await page.keyboard.press('Escape');
  assert.equal(await menu.isVisible(),false);
  assert.ok(await page.evaluate(()=>{
    const event=()=>new MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:innerWidth-1,clientY:innerHeight-1});
    return document.querySelector('input,select').dispatchEvent(event())&&
      !document.querySelector('.table-felt').dispatchEvent(event());
  }));
  const box=await menu.boundingBox();
  assert.ok(box.x>=0&&box.y>=0&&box.x+box.width<=1366&&box.y+box.height<=683);
  await menu.getByText('Regole del gioco').click({timeout:3000});
  assert.equal(await page.locator('#tab-rules').getAttribute('aria-selected'),'true');
  await page.emulateMedia({reducedMotion:'no-preference'});
  for(const [game,players] of [['scopa',2],['briscola',2],['uno',10]]){
    await open(game,players);
    for(const [width,height] of [[1366,683],[390,844]]){
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>innerWidth===w&&document.querySelector('.table-seats')?.clientHeight>0,width);
      const stats=await page.evaluate(()=>{
        const el=document.querySelector('.table-seats');
        const ring=el.getAnimations({subtree:true}).find(a=>a.animationName==='turn-ring');
        const overflow=[];
        if(ring)ring.pause();
        for(let i=0;i<16;i++){
          if(ring)ring.currentTime=i*137.5;
          overflow.push(el.scrollHeight-el.clientHeight);
        }
        el.scrollLeft=el.scrollWidth;
        return {animated:Boolean(ring),overflow:Math.max(...overflow),horizontal:el.scrollLeft,vertical:getComputedStyle(el).overflowY};
      });
      assert.equal(stats.vertical,'hidden',game+' '+width);
      if(game==='scopa')assert.ok(stats.animated);
      assert.equal(stats.overflow,0,game+' '+width);
      if(players===10&&width===390)assert.ok(stats.horizontal>0);
    }
  }
  await page.setViewportSize({width:1366,height:683});
  await open('tressette');
  const first=page.locator('.hand [data-hand]').first();
  await first.hover();
  await page.keyboard.press('Tab');
  assert.ok(await first.evaluate(el=>el.getBoundingClientRect().top>=el.parentElement.getBoundingClientRect().top));
});

test('Meld areas preserve owners, selected cards and layout across reloads',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:90000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const p=await browser.newPage({viewport:{width:1366,height:720},reducedMotion:'reduce'});
  p.setDefaultTimeout(9000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.route('**/app.mjs',async r=>{
    const res=await r.fetch();
    await r.fulfill({response:res,body:await res.text()+'\nwindow.setMelds=melds=>{state.game.melds=melds;render();};'});
  });
  const token=randomBytes(32).toString('hex');
  await p.goto(origin);
  for(const game of ['scala40','burraco']){
    const code=randomBytes(12).toString('hex');
    const res=await fetch(origin+'/api/rooms/'+code,{method:'POST',
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({name:'Anna',game,options:{players:4,bots:3}})});
    assert.equal(res.status,200);
    await p.evaluate(([c,k])=>localStorage.setItem('tavolo:'+c,k),[code,token]);
    await p.goto(origin+'/?stanza='+code);
    await p.click('[data-club=draw]');
    await p.locator('.club-card:enabled').first().click();
    const count=game==='scala40'?4:2;
    await p.evaluate(n=>window.setMelds(Array.from({length:12},(_,i)=>({
      owner:i%n,kind:'run',cards:[0,1,2].map(j=>13*(i%4)+3*Math.floor(i/4)+j)
    }))),count);
    assert.equal(await p.locator('[data-owner]').count(),count);
    for(let i=0;i<12;i++)
      assert.equal(await p.locator('[data-owner="'+(i%count)+'"] [data-club="add-'+i+'"]').count(),1);
    for(const bottom of [false,true]){
      if(bottom)await p.click('[data-layout-switch]');
      assert.equal(await p.locator('.club-card[aria-pressed=true]').count(),1);
      const hand=await p.locator('.meld-hand').boundingBox(),felt=await p.locator('.club-felt').boundingBox();
      assert.ok(bottom?hand.y>=felt.y+felt.height:hand.x>=felt.x+felt.width);
      assert.ok(await p.locator('.meld-rack').evaluate(r=>r.scrollHeight<=r.clientHeight+1&&r.scrollWidth<=r.clientWidth+1));
      assert.equal(await p.locator('.meld-area[data-owner] .meld-stack:visible').count(),12);
    }
    await p.reload();
    await p.waitForSelector('.bottom-hand');
    await p.click('[data-layout-switch]');
    await p.waitForSelector('.split-club:not(.bottom-hand)');
  }
});

test('Manual order survives drawing, discarding and reload with mouse and touch',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:120000
},async t=>{
  const {origin,browser}=await startRoomBrowser(t);
  const p=await browser.newPage({viewport:{width:1366,height:720},hasTouch:true});
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await p.goto(origin);
  const token=randomBytes(32).toString('hex'),cdp=await p.context().newCDPSession(p);
  const hand=p.locator('.meld-hand .club-card');
  const ids=()=>hand.evaluateAll(els=>els.map(e=>e.dataset.pick));
  async function drag(from,to,touch){
    const cards=await ids(),a=await hand.nth(from).boundingBox(),b=await hand.nth(to).boundingBox();
    const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
    const x=a.x+a.width/2,y=a.y+a.height/2,X=b.x+b.width/2,Y=b.y+b.height/2;
    if(touch){
      await send('touchStart',x,y);
      await send('touchMove',(x+X)/2,(y+Y)/2);
      await send('touchMove',X,Y);
      await send('touchEnd');
    }else{
      await p.mouse.move(x,y);await p.mouse.down();
      await p.mouse.move(X,Y,{steps:10});await p.mouse.up();
    }
    await p.waitForTimeout(360);
    cards.splice(to,0,cards.splice(from,1)[0]);
    assert.deepEqual(await ids(),cards);
    assert.equal(await p.locator('.club-card[aria-pressed=true]').count(),0);
    return cards;
  }
  for(const game of ['scala40','burraco'])for(const touch of [false,true]){
    await p.setViewportSize(touch?{width:390,height:844}:{width:1366,height:720});
    const code=randomBytes(12).toString('hex');
    const res=await fetch(origin+'/api/rooms/'+code,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
      body:JSON.stringify({name:'Anna',game,options:{players:2,bots:1}})});
    assert.equal(res.status,200);
    await p.evaluate(([c,k])=>localStorage.setItem('tavolo:'+c,k),[code,token]);
    await p.goto(origin+'/?stanza='+code);
    await hand.first().waitFor();
    if(!touch)await p.click('[data-layout-switch]');
    const before=await drag(0,8,touch);
    await p.click('[data-club=draw]');
    await p.waitForSelector('[data-club=discard]');
    assert.deepEqual((await ids()).slice(0,-1),before);
    await p.waitForTimeout(400);
    const sorted=await drag(9,1,touch);
    await hand.nth(3).tap();
    await p.click('[data-club=discard]');
    await p.waitForSelector('[data-club=draw]');
    sorted.splice(3,1);
    assert.deepEqual(await ids(),sorted);
    await p.reload();await hand.first().waitFor();
    assert.deepEqual(await ids(),sorted);
    await p.click('[data-sort-hand=rank]');
    assert.equal(await p.locator('[data-sort-hand=rank]').getAttribute('aria-pressed'),'true');
  }
  assert.deepEqual(errors,[]);
});
