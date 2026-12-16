import {sessionLifetime} from './room.mjs';
const ok=body=>Response.json(body,{headers:{'Cache-Control':'no-store'}});
const valid=k=>typeof k==='string'&&/^[a-f0-9]{64}$/.test(k);
export const officeNumber=n=>Number.isSafeInteger(n)&&n>=1&&n<=9999;
export function directory(){
  return {next:2,offices:{1:{members:{}}},tables:{}};
}
export function record(index,table){
  const old=index.tables[table.code];
  if(old&&(old.createdAt>table.createdAt||old.createdAt===table.createdAt&&old.revision>table.revision))return;
  index.tables[table.code]=table;
  for(const [code,t] of Object.entries(index.tables))if(Date.now()-t.updatedAt>=sessionLifetime)delete index.tables[code];
}
export function summary(code,r){
  const active=!r.closed&&r.game.result===null;
  return {code,office:r.office,game:r.game.id,...(r.fund?{fund:r.fund}:{}),...(r.game.variant?{variant:r.game.variant}:{}),title:r.roomName,active,createdAt:r.createdAt,updatedAt:r.updatedAt,
    revision:r.indexRevision,players:r.players.map(p=>p.name),bots:r.players.map(p=>!!p.bot),
    capacity:r.game.playerCount??r.game.hands?.length??2,
    requests:active?pending(r).map(({name,id,seat,time})=>({id,name,seat,time})):[]};
}
const clean=s=>s.normalize('NFKC').replace(/[\p{Cf}\uFE0F]/gu,'').trim().replace(/\s+/gu,' ');
const canonical=s=>clean(s).toLocaleLowerCase('it');
const numbered=s=>/^ufficio[\s#.-]*\d+$/i.test(s);
function assignNames(index){
  const used=new Set(),missing=[];
  for(const o of Object.values(index.offices)){
    const name=clean(o.title||'');
    if(!name||numbered(name)||used.has(canonical(name)))missing.push(o);
    else used.add(canonical(name));
  }
  const places=['Glicine','Magnolia','Girasole','Mimosa','Cedro','Lavanda','Orchidea','Papavero'];
  let i=0;
  for(const o of missing){
    do{
      const cycle=Math.floor(i/places.length);
      o.title='Ufficio '+places[i++%places.length]+(cycle?' '+(cycle+1):'');
    }while(used.has(canonical(o.title)));
    used.add(canonical(o.title));
  }
  return missing.length>0;
}
export async function offices(request,read,save){
  const key=request.headers.get('Authorization')?.replace(/^Bearer /,'');
  if(!valid(key))return new Response(null,{status:401});
  const data=request.method==='POST'?await request.json().catch(()=>null):null;
  const index=read()??directory();
  if(assignNames(index))save(index);
  let selected=Number(new URL(request.url).searchParams.get('id'));
  if(data?.action==='edit'||data?.create===true){
    const title=data.title??'',description=data.description??'';
    if(typeof title!=='string'||title.length>48||typeof description!=='string'||description.length>240)
      return ok({error:'Usa al massimo 48 caratteri per il nome e 240 per la descrizione.'});
    const name=clean(title);
    if(!name||name.length>48||numbered(name))return ok({error:'Scegli un nome distintivo per l’ufficio, ad esempio Ufficio Aurora.'});
    if(Object.entries(index.offices).some(([id,o])=>(data.action!=='edit'||Number(id)!==selected)&&canonical(o.title)===canonical(name)))
      return ok({error:'Esiste già un ufficio con questo nome. Scegline un altro.'});
    if(data.action==='edit'){
      const office=officeNumber(selected)&&index.offices[selected];
      if(!office||office.admin!==key)return ok({error:'Solo l’amministratore può modificare questo ufficio.'});
      office.title=name;
      office.description=description.trim();
      save(index);
    }
  }
  if(data&&data.action!=='edit'){
    const name=typeof data.name==='string'?data.name.trim():'';
    if(!name||name.length>24)return ok({error:'Scegli un nome di massimo 24 caratteri.'});
    selected=data.create===true?index.next:data.id;
    if(!officeNumber(selected))return ok({error:'Numero non valido.'});
    if(data.create===true)index.offices[index.next++]={members:{},title:clean(data.title),description:data.description?.trim()||''};
    const office=index.offices[selected];
    if(!office)return ok({error:'Ufficio non trovato.'});
    office.admin??=key;
    office.members[key]={name,time:Date.now()};
    save(index);
  }
  const visible=Object.values(index.tables).filter(t=>t.active&&Date.now()-t.updatedAt<sessionLifetime);
  const items=Object.entries(index.offices).map(([n,o])=>({
    id:Number(n),title:o.title||'',description:o.description||'',admin:o.admin===key,joined:!!o.members[key],count:visible.filter(t=>t.office===Number(n)).length,
    members:Object.values(o.members).filter(m=>Date.now()-m.time<sessionLifetime).map(m=>m.name)
  }));
  const office=items.find(o=>o.id===selected);
  return ok({items,selected,tables:office?.joined?visible.filter(t=>t.office===selected).map(t=>({...t,requests:office.admin?t.requests.filter(q=>Date.now()-q.time<300000):[]})):[]});
}
const pending=r=>(r.requests??[]).filter(q=>q.round===(r.games??1)&&r.players[q.seat]?.bot&&Date.now()-q.time<300000);
export function permissions(r,token){
  if(r.closed||r.game.result!==null)return [];
  return pending(r).map(({id,seat,name,votes})=>({id,seat,name,voted:votes.includes(token),count:votes.length}));
}
export function changeSeat(r,token,data,adminOffice){
  if(r.closed||r.game.result!==null||!r.office)throw Error('Partita non disponibile.');
  const requests=pending(r),player=r.players.find(p=>p.token===token);
  if(data.action==='status'){
    if(player)return 'accepted';
    return requests.some(q=>q.token===token)?'pending':'ended';
  }
  if(data.action==='ask'){
    if(player||!Number.isInteger(data.seat)||!r.players[data.seat]?.bot||r.players.length!==(r.game.playerCount??r.game.hands?.length??2))throw Error('Posto non disponibile.');
    const name=typeof data.name==='string'?data.name.trim():'';
    if(!name||name.length>24||requests.length>=24)throw Error('Richiesta non valida.');
    r.requests=requests.filter(q=>q.token!==token);
    r.requests.push({id:crypto.randomUUID(),token,seat:data.seat,name,time:Date.now(),round:r.games??1,votes:[]});
    return 'pending';
  }
  const q=requests.find(q=>q.id===data.id);
  if(!q||(!player&&adminOffice!==r.office))throw Error('Richiesta non disponibile.');
  if(data.action==='decline'){
    r.requests=requests.filter(a=>a!==q);
    return 'declined';
  }
  if(data.action!=='approve')throw Error('Operazione non valida.');
  if(player&&!q.votes.includes(token))q.votes.push(token);
  if(adminOffice!==r.office&&token!==r.creator&&!r.players.every(p=>p.bot||q.votes.includes(p.token)))return 'voted';
  if(r.players.some(p=>p.token===q.token))throw Error('Posto già assegnato.');
  r.players[q.seat]={name:q.name,token:q.token};
  r.requests=requests.filter(a=>a.seat!==q.seat&&a.token!==q.token);
  delete r.checkpoint;
  r.version++;
  return 'accepted';
}
