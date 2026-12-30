import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {create} from '../src/room.mjs';
import {startSolo,soloMoves,playSolo} from '../src/solitaire.mjs';
function deal(id,seed){
  const saved=Math.random;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  try{return startSolo(id);}finally{Math.random=saved;}
}
function solve(initial){
  let s=initial;
  const path=[];
  while(s.result===null&&path.length<145){
    const moves=soloMoves(s);
    const score=({card,to})=>{
      if(s.id==='golf')return s.columns.find(p=>p.includes(card)).length;
      if(to>=7)return 100;
      if(s.waste.at(-1)===card)return 10;
      const i=s.columns.findIndex(p=>p.includes(card));
      if(i<0||s.columns[i][s.hidden[i]]!==card)return 0;
      if(s.hidden[i])return 30+s.hidden[i];
      return card%13===12?0:5;
    };
    let a=moves.filter(m=>score(m)>0).sort((a,b)=>score(b)-score(a))[0];
    if(!a){
      if(!s.stock.length&&(s.id==='golf'||!s.waste.length))break;
      a={type:'draw'};
    }
    const p=s.columns.find(p=>p.includes(a.card));
    path.push({...a,length:p?p.length-p.indexOf(a.card):1});
    s=playSolo(s,a);
  }
  if(s.result===0)return path;
}

// Reproducible, solvable shuffles. The solver only plans the moves.
// The browser must execute every action through the ordinary room service.
test('Full solitaire games and victory effects',{skip:!process.env.TAVOLO_BROWSER_TEST,timeout:360000},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory);
  async function run(id,width,height){
    const token=randomBytes(32).toString('hex'),code=randomBytes(12).toString('hex');
    const room=create(id,'Io',token);
    room.game=deal(id,3);
    const path=solve(room.game);
    assert.ok(path);
    store.save(code,room);
    const mobile=width<1000;
    const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
    const press=q=>mobile?p.locator(q).tap():p.locator(q).click();
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(9000);
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    await p.addInitScript(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,token]);
    await p.goto(origin+'/?stanza='+code);
    await p.locator('.sol-stock').waitFor();
    await p.waitForTimeout(1000);
    assert.ok(await p.evaluate(()=>{
      const b=document.querySelector('.sol-board').getBoundingClientRect();
      return [...document.querySelectorAll('.sol-layer')].every(el=>el.getBoundingClientRect().bottom<=b.bottom);
    }));
    const client=await p.context().newCDPSession(p);
    const touch=(type,x,y)=>mobile?client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:1}]}):
      type==='touchStart'?p.mouse.move(x,y).then(()=>p.mouse.down()):type==='touchMove'?p.mouse.move(x,y):p.mouse.up();
    await p.evaluate(()=>{
      const stats=window.stats={frames:0,bounces:0,clipped:0,drag:0,selection:0,shift:0};
      const felt=()=>document.querySelector('.sol-board').getBoundingClientRect(),initial=felt();
      function check(){
        stats.frames++;
        const b=felt();
        if(Math.abs(b.height-initial.height)>1||Math.abs(b.y-initial.y)>1)stats.shift++;
        if(getSelection().toString())stats.selection++;
        stats.drag=Math.max(stats.drag,document.querySelectorAll('.sol-drag').length);
        for(const el of document.querySelectorAll('.sol-bounce,.sol-drag')){
          if(+getComputedStyle(el).opacity<.05)continue;
          if(el.matches('.sol-bounce'))stats.bounces++;
          const r=el.getBoundingClientRect();
          if(r.x<b.x-1||r.y<b.y-1||r.right>b.right+1||r.bottom>b.bottom+1)stats.clipped++;
        }
        requestAnimationFrame(check);
      }
      check();
    });
    let groups=0;
    for(const [i,m] of path.entries()){
      const old=await p.locator('.solo').elementHandle();
      if(m.type==='draw')await press('.sol-stock');
      else{
        const q='[data-sol="'+m.card+'"]',target='[data-place="'+m.to+'"]';
        if(m.length>1){
          groups++;
          // On a busy machine the cards may still be sliding into place after any fixed delay.
          await p.waitForFunction(()=>!document.querySelector('.sol-board').getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime!==Infinity));
          const broken=await p.evaluate(()=>[...document.querySelectorAll('.sol-strip')].filter(el=>{
            const layer=el.closest('.sol-layer'),range=document.createRange();
            range.selectNodeContents(el);
            const text=range.getBoundingClientRect();
            const top=layer.getBoundingClientRect().top,bottom=layer.nextElementSibling.getBoundingClientRect().top;
            return text.top<top-1||text.bottom>bottom+1;
          }).map(el=>el.textContent));
          assert.deepEqual(broken,[]);
          const a=await p.locator(q).boundingBox(),b=await p.locator(target).boundingBox();
          const strip=await p.locator(q+' .sol-strip').boundingBox();
          assert.ok(Math.abs(strip.height-a.height)<1);
          const x=a.x+a.width/2,y=a.y+4;
          await touch('touchStart',x,y);
          for(let k=1;k<=8;k++)await touch('touchMove',x+(b.x+b.width/2-x)*k/8,y+(b.y+b.height*.53-y)*k/8);
          await p.evaluate(()=>new Promise(requestAnimationFrame));
          await touch('touchEnd');
        }else{
          await press(q);
          if(id==='klondike')await press(target);
        }
      }
      try{await p.waitForFunction(el=>!el.isConnected,old);}
      catch(e){console.log('Stalled',id,width,i,m,await p.locator('.sol-caption').innerText());throw e;}
      await old.dispose();
      if(process.env.SOLO_SCREEN&&i===28){await p.waitForTimeout(330);await p.screenshot({path:'../'+id+width+'-321.png'});}
    }
    await p.waitForTimeout(1250);
    assert.equal(await p.locator('.sol-board button:enabled').count(),0);
    assert.ok(!(await p.locator('.solo').innerText()).includes('Puoi giocare'));
    assert.ok(await p.locator('.sol-bounce').evaluateAll(cards=>new Set(cards.map(el=>el.dataset.face)).size>4));
    if(process.env.SOLO_SCREEN)await p.screenshot({path:'../win'+id+width+'-321.png'});
    await p.waitForTimeout(4300);
    const stats=await p.evaluate(()=>window.stats);
    console.log(id,width,path.length,groups,stats,errors);
    assert.equal(store.read(code).game.result,0);
    assert.equal(await p.locator('.sol-bounce').count(),0);
    assert.ok(stats.bounces>50);
    assert.equal(stats.clipped+stats.shift+stats.selection,0);
    if(id==='klondike')assert.equal(stats.drag,5);
    assert.deepEqual(errors,[]);
    await p.close();
  }
  for(const id of ['golf','klondike'])await Promise.all([run(id,390,844),run(id,844,390),run(id,1400,740)]);
});
