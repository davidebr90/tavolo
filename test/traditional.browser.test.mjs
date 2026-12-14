import test from 'node:test';
import assert from 'node:assert/strict';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {botAction} from '../src/bots.mjs';

test('Play both Stoppa variants and Sette e mezzo from the mobile catalog',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:360000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory);
  async function check(game,variant,width,height){
    const p=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
    const errors=[];
    p.setDefaultTimeout(12000);
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.goto(origin);
    await p.locator('[data-office="1"]').tap();
    await p.locator('.office-form input[name=member]').fill('Anna'+width);
    await p.locator('.office-form button').tap();
    await p.locator('.office-members a').tap();
    await p.locator('[data-rival=computer][data-create="'+game+'"]').tap();
    if(variant){
      const select=p.locator('#stoppa-variant');
      assert.equal(await select.inputValue(),'pugliese');
      if(variant==='classica')await select.selectOption(variant);
    }
    await p.locator('.form-row .primary').tap();
    await p.locator('.trad').waitFor();
    const code=new URL(p.url()).searchParams.get('stanza');
    const start=store.read(code);
    assert.equal(start.game.variant,variant);
    assert.equal(start.players.filter(x=>x.bot).length,3);
    const phases=new Set();
    for(let i=0;i<100;i++){
      await p.waitForFunction(()=>document.querySelector('.trad-actions .rematch,.trad-actions [data-trad]:enabled,.trad-hand [data-hand]:enabled'),null,{timeout:60000});
      await p.waitForTimeout(850);
      const r=store.read(code),s=r.game;
      if(process.env.TAVOLO_SCREENSHOTS&&!phases.has(s.phase))await p.screenshot({path:'../'+game+width+s.phase+'.png'});
      phases.add(s.phase);
      const bounds=await p.evaluate(()=>[document.documentElement.scrollHeight-innerHeight,document.documentElement.scrollWidth-innerWidth,document.querySelector('.trad-hand').scrollWidth-document.querySelector('.trad-hand').clientWidth]);
      if(bounds.some(n=>n>1))errors.push([s.phase,bounds]);
      if(s.result!==null)break;
      assert.equal(s.turn,0);
      const {choice}=botAction(s,0);
      const action=s.phase==='sequence'?p.locator('[data-hand="'+s.hands[0].find(c=>c%10+1===Number(choice))+'"]'):p.locator('[data-trad="'+choice+'"]');
      const sent=p.waitForResponse(r=>r.url().endsWith('/moves'));
      if(s.phase==='sequence'&&!phases.has('drag')){
        const client=await p.context().newCDPSession(p);
        const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]});
        const a=await action.boundingBox(),b=await p.locator('.trad-felt').boundingBox();
        const x=a.x+a.width/2,y=a.y+a.height/2;
        await touch('touchStart',x,y);
        for(let k=1;k<=8;k++)await touch('touchMove',x+(b.x+b.width/2-x)*k/8,y+(b.y+b.height/2-y)*k/8);
        await touch('touchEnd');
        phases.add('drag');
      }else await action.tap();
      assert.equal((await sent).status(),200);
      await p.waitForTimeout(180);
    }
    console.log(game,variant,width,store.read(code).version,[...phases],errors);
    assert.notEqual(store.read(code).game.result,null);
    assert.deepEqual(errors,[]);
    await p.close();
  }
  const results=await Promise.allSettled([check('stoppa','pugliese',390,844),check('stoppa','classica',844,390),check('sette-mezzo',undefined,320,568)]);
  for(const r of results)if(r.status==='rejected')throw r.reason;
});
