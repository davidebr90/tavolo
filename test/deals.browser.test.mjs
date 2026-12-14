import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {startRoomBrowser} from '../support/mobile-browser.mjs';
import {localRooms} from '../src/local-rooms.mjs';
import {create,join} from '../src/room.mjs';
import {anyAction,botAction} from '../src/bots.mjs';

const games=['scala40','burraco','tressette','briscola','uno','scopa','poker-italiano','texas-holdem','memory'];
const id=()=>randomBytes(32).toString('hex');
test('Twelve actions per card game at desktop and phone widths',{
  skip:!process.env.TAVOLO_BROWSER_TEST,timeout:480000
},async t=>{
  const {origin,browser,directory}=await startRoomBrowser(t);
  const store=localRooms(directory),errors=[];
  async function play(game){
    const page=await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    const tokens=Array.from({length:game==='memory'?2:4},id);
    const code=id().slice(0,24);
    const room=create(game,'Anna',tokens[0],{players:tokens.length});
    tokens.slice(1).forEach((token,i)=>join(room,['Marta','Carlo','Luca'][i],token));
    store.save(code,room);
    await page.evaluate(([code,token])=>localStorage.setItem('tavolo:'+code,token),[code,tokens[0]]);
    await page.goto(origin+'/?stanza='+code);
    await page.locator('.match').waitFor();
    const initial={},issues=new Set();
    const faces=page.locator(game==='memory'?'.memory-tile':'.hand .playing-card,.hand .french-card');
    await faces.first().waitFor();
    for(let i=0;i<=12;i++){
      await page.waitForTimeout(540);
      const r=store.read(code),s=r.game;
      for(const [width,height] of [[1366,768],[320,568]]){
        await page.setViewportSize({width,height});
        await page.evaluate(async()=>{await document.fonts.ready;for(let i=0;i<4;i++)await new Promise(requestAnimationFrame);});
        const check=await page.evaluate(()=>{
          const rect=el=>{const b=el.getBoundingClientRect();return [b.x,b.y,b.width,b.height].map(Math.round);};
          const table=document.querySelector('.club-felt,.table-rail,.memory-grid');
          const hand=document.querySelector('.hand');
          return {table:rect(table),hand:hand&&rect(hand),overflow:[document.documentElement.scrollWidth-innerWidth,document.documentElement.scrollHeight-innerHeight]};
        });
        if(!initial[width])initial[width]=check;
        const bad=Object.keys(check).filter(k=>k==='overflow'?check[k].some(n=>n>1):check[k]?.some((v,j)=>Math.abs(v-initial[width][k][j])>1));
        for(const k of bad){
          const key=width+' '+k;
          if(!issues.has(key))console.log(game,key,i,s.phase,initial[width][k],check[k]);
          issues.add(key);
        }
        if([0,1,6,12].includes(i)&&await faces.count()){
          const face=i%2?faces.last():faces.first();
          await face.evaluate(el=>el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'}));
          await page.mouse.move(1,1);
          await face.hover();
          await page.waitForTimeout(300);
          const clipped=await face.evaluate(el=>{
            const b=el.getBoundingClientRect(),row=el.closest('.hand,.memory-grid').getBoundingClientRect();
            const check=(r,l,t,w,h)=>r.left<l-1||r.top<t-1||r.right>w+1||r.bottom>h+1;
            if(check(b,row.left,row.top,row.right,row.bottom))return 'row';
            if(check(b,0,0,innerWidth,innerHeight))return 'viewport';
            if(el.matches('.memory-tile'))return '';
            const glass=document.querySelector('#card-glass');
            return glass.hidden?'missing':check(glass.firstElementChild.getBoundingClientRect(),0,0,innerWidth,innerHeight)?'preview':'';
          });
          if(clipped)issues.add(width+' hover '+i+' '+clipped);
        }
      }
      if(i===12)break;
      const side=s.turn;
      const action=game==='memory'?{at:s.pictures.findIndex((v,j)=>v===Math.floor(i/2)&&!s.open.includes(j))}:
        ['scala40','burraco'].includes(game)?botAction(s,side):anyAction(s,side);
      const old=await page.locator('.match').elementHandle();
      const response=await fetch(origin+'/api/rooms/'+code+'/moves',{method:'POST',
        headers:{Authorization:'Bearer '+tokens[side],'Content-Type':'application/json'},
        body:JSON.stringify({id:id(),version:r.version,action})});
      assert.equal(response.status,200,game+' '+i+' '+JSON.stringify(action));
      await page.waitForFunction(el=>!el.isConnected,old);
      await old.dispose();
    }
    console.log(game,'12 moves', [...issues]);
    errors.push(...[...issues].map(x=>game+' '+x));
    await page.close();
  }
  for(let i=0;i<games.length;i+=3)await Promise.all(games.slice(i,i+3).map(play));
  assert.deepEqual(errors,[]);
});
