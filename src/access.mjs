const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const digest=async text=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(text)));
const setupPublicKey={kty:'EC',x:'9cB4Ll9CUYex6vaMOMRKaL0ZAuuKfj4qfXQeXShqxe0',y:'8qk6F359YTGjUJ-wycVe-ZtW6hW8RpWRwMAywzsuPOk',crv:'P-256'};
const cookie='__Host-access';
const headers={'X-Access-Schema':'2','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff'};
const cookieValue=(id,age)=>cookie+'='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
function screen(error='',status=200){
  return new Response(`<!doctype html><html lang="it"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Accesso</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:20px;background:radial-gradient(ellipse at 30% 0,#223630,transparent 65%),#0e1514;color:#fff9e9;font:16px system-ui,sans-serif}
main{width:min(100%,360px);padding:36px 28px;background:#17211fe6;border:1px solid #49534b;border-radius:26px;box-shadow:0 20px 70px #0005}
svg{display:block;color:#ecd299;margin:auto}h1{text-align:center;font-size:1.55rem;font-weight:600;letter-spacing:-.03em;margin:19px 0 30px}
label{color:#d4dfd8;font-size:.88rem}input,button{width:100%;border-radius:12px;padding:14px;font:inherit}
input{display:block;margin:7px 0 16px;border:1px solid #58655c;background:#0d1715;color:#fff}
button{color:#211d14;background:linear-gradient(120deg,#f9e6b4,#dfba74);border:none;font-weight:700;cursor:pointer}
:focus-visible{outline:3px solid #86ddca;outline-offset:3px}p{color:#ffc7b6;font-size:.9rem}
</style><main><svg width="48" height="48" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2"><circle cx="24" cy="24" r="23" opacity=".3"/><rect x="14" y="21" width="20" height="15" rx="4"/><path d="M18 21v-4a6 6 0 0 1 12 0v4M24 27v4"/></svg>
<h1>Accesso riservato</h1><form action="/access" method="post"><label>Password<input type="password" name="password" autocomplete="current-password" maxlength="128" required autofocus></label>${error?'<p role="alert">'+error+'</p>':''}<button>Entra</button></form></main></html>`,{status,headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}});
}
const blank=status=>new Response(null,{status,headers});
const redirect=(path,id,age)=>new Response(null,{status:303,headers:{...headers,Location:path,'Set-Cookie':cookieValue(id,age)}});
const getCookie=(r,key)=>r.headers.get('Cookie')?.split(/;\s*/).find(c=>c.startsWith(key+'='))?.slice(key.length+1);
export async function authorize(request,env){
  const url=new URL(request.url),path=url.pathname,origin=request.headers.get('Origin');
  if(path==='/robots.txt')return new Response('User-agent: *\nDisallow: /\n',{headers});
  if(origin&&origin!==url.origin&&(request.method!=='GET'||request.headers.has('Upgrade')))return blank(403);
  const post=request.method==='POST'&&['/access','/initialize','/logout'].includes(path);
  const session=getCookie(request,cookie);
  const id=/^[a-f0-9]{64}$/.test(session)?session:'';
  if(post||id){
    if(post&&(!origin||Number(request.headers.get('Content-Length')??0)>2048))return blank(403);
    const auth=env.ROOMS.getByName('private-access-v1');
    const result=await auth.fetch('https://internal/gate',{method:'POST',redirect:'manual',body:JSON.stringify({
      path:post?path:'check',ip:request.headers.get('cf-connecting-ip'),id,
      body:post?(await request.text()).slice(0,2048):''
    })});
    if(post){
      if(path==='/access'&&result.status===303){
        const out=new Response(null,result);
        const next=getCookie(request,'__Host-next');
        if(next?.startsWith('%3F')&&next.length<1600){
          try{out.headers.set('Location','/'+new URL(decodeURIComponent(next),url.origin).search);}catch{}
        }
        out.headers.append('Set-Cookie','__Host-next=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0');
        return out;
      }
      return result;
    }
    if(result.status===204)return null;
  }
  if(request.method!=='GET'||path.startsWith('/api/')||request.headers.has('Upgrade'))return blank(401);
  const response=screen();
  if(path==='/'&&url.search.length<512)response.headers.append('Set-Cookie','__Host-next='+encodeURIComponent(url.search)+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600');
  return response;
}
export async function gate(request,sql){
  const {path,ip,id,body}=await request.json(),now=Date.now();
  sql.exec('CREATE TABLE IF NOT EXISTS access_store (k TEXT PRIMARY KEY, v TEXT, until_ms INTEGER)');
  const read=k=>sql.exec('SELECT v FROM access_store WHERE k=? AND until_ms>?',k,now).toArray()[0]?.v;
  const set=(k,v,ms)=>sql.exec('INSERT OR REPLACE INTO access_store VALUES (?,?,?)',k,v,now+ms);
  const key=id?'session:'+await digest(id):'';
  if(path==='check')return blank(key&&read(key)?204:401);
  sql.exec('DELETE FROM access_store WHERE until_ms<=?',now);
  if(path==='/logout'){
    if(key)sql.exec('DELETE FROM access_store WHERE k=?',key);
    return redirect('/','',0);
  }
  const fields=new URLSearchParams(body);
  if(path==='/initialize'){
    const proof=fields.get('signature'),password=fields.get('password');
    if(!password||!proof||!/^[a-f0-9]{128}$/.test(proof)||read('salt'))return blank(403);
    const pub=await crypto.subtle.importKey('jwk',setupPublicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    const bytes=Uint8Array.from(proof.match(/../g),pair=>parseInt(pair,16));
    if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},pub,bytes,encoder.encode('initialize:v1:'+password)))return blank(403);
    const secret=hex(crypto.getRandomValues(new Uint8Array(32)));
    const verifier=await digest(secret+':'+password);
    if(read('salt'))return blank(403);
    set('salt',secret,8e15);
    set('verifier',verifier,8e15);
    return blank(204);
  }
  const salt=read('salt');
  if(!salt)return screen('Accesso temporaneamente sospeso.',503);
  const limit='attempt:'+ip,attempts=Number(read(limit)??0);
  if(attempts>=8)return screen('Troppi tentativi. Riprova tra qualche minuto.',429);
  set(limit,String(attempts+1),300000);
  const value=await digest(salt+':'+fields.get('password'));
  if(value!==read('verifier'))return screen('Password non corretta.',401);
  sql.exec('DELETE FROM access_store WHERE k=?',limit);
  const session=hex(crypto.getRandomValues(new Uint8Array(32)));
  set('session:'+await digest(session),'1',86400000);
  return redirect('/',session,86400);
}
export function privateResponse(response){
  if(response.status===101)return response;
  const out=new Response(response.body,response);
  for(const [k,v] of Object.entries(headers))out.headers.set(k,v);
  return out;
}
