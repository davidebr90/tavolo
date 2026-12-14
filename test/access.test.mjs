import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authorize,gate} from '../src/access.mjs';
function testGate(){
  const rows=new Map();
  const sql={exec(query,...args){
    if(query.startsWith('INSERT'))rows.set(args[0],args[1]);
    if(query.startsWith('DELETE')&&query.endsWith('k=?'))rows.delete(args[0]);
    return {toArray:()=>[{v:rows.get(args[0])}]};
  }};
  const hash=s=>createHash('sha256').update(s).digest('hex');
  rows.set('salt','example');rows.set('verifier',hash('example:example'));
  const env={ROOMS:{getByName:()=>({fetch:(url,init)=>gate(new Request(url,init),sql)})}};
  const origin='https://test.invalid';
  return (path,cookie='',body)=>authorize(new Request(origin+path,{method:body===undefined?'GET':'POST',body,
    headers:{Origin:origin,Cookie:cookie,'Content-Length':String(body?.length??0)}}),env);
}
test('Anonymous visitors see the same gate on direct links and assets',async()=>{
  const send=testGate(),home=await send('/');
  assert.equal(home.headers.get('Referrer-Policy'),'same-origin');
  for(const origin of ['null','https://other.invalid']){
    const denied=await authorize(new Request('https://test.invalid/access',{method:'POST',headers:{Origin:origin}}),{});
    assert.equal(denied.status,403);
  }
  const html=await home.text();
  assert.ok(!/tavolo|app.mjs|scopa/i.test(html));
  assert.equal(await (await send('/app.mjs')).text(),html);
  assert.equal((await send('/api/config')).status,401);
  assert.equal((await send('/api/rooms/'+'a'.repeat(24)+'/live')).status,401);
  assert.equal((await send('/initialize','','secret=fake')).status,403);
  assert.match(home.headers.get('X-Robots-Tag'),/noindex/);
});
test('Sessions protect the app, preserve the original query and end on logout',async()=>{
  const send=testGate();
  const next=(await send('/?vista=uffici')).headers.get('set-cookie').split(';')[0];
  const response=await send('/access',next,'password=example');
  assert.equal(response.status,303);
  assert.equal(response.headers.get('location'),'/?vista=uffici');
  assert.match(response.headers.get('set-cookie'),/Secure; HttpOnly/);
  const cookie=response.headers.get('set-cookie').split(';')[0];
  assert.equal(await send('/api/config',cookie),null);
  await send('/logout',cookie,'');
  assert.equal((await send('/api/config',cookie)).status,401);
  assert.equal((await send('/',cookie)).status,200);
});
test('Repeated wrong passwords are throttled',async()=>{
  const send=testGate();
  for(let i=0;i<8;i++)assert.equal((await send('/access','','password=other')).status,401);
  assert.equal((await send('/access','','password=other')).status,429);
});
