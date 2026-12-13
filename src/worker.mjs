import {directory,offices,record,summary} from './offices.mjs';
import {authorize,gate,privateResponse} from './access.mjs';
import { DurableObject } from 'cloudflare:workers';
import { route, answer, handle, validToken, settings } from './service.mjs';
import { snapshot, spectator, sessionLifetime, advanceRoomClock } from './room.mjs';
import { handleProfile, profileId, profileLifetime, validProfileKey } from './profiles.mjs';

export default {
  async fetch(request,env) {
    const denied=await authorize(request,env);
    if(denied)return denied;
    return privateResponse(await dispatch(request,env));
  }
};
async function dispatch(request,env) {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if(url.pathname==='/api/offices')return env.ROOMS.getByName('office-list').fetch(request);
    if(url.pathname==='/api/config') return answer(settings('ws',env.CF_VERSION_METADATA?.timestamp));
    if(url.pathname==='/api/profile') {
      const origin=request.headers.get('Origin');
      if(origin && origin!==url.origin) return answer({error:'Origine non autorizzata.'},403);
      const key=request.headers.get('Authorization')?.replace(/^Bearer /,'');
      if(!validProfileKey(key)) return answer({error:'Profilo non valido.'},401);
      return env.PROFILES.getByName(await profileId(key)).fetch(request);
    }
    const match=route.exec(url.pathname);
    if(!match) return answer({error:'Percorso sconosciuto.'},404);
    const origin=request.headers.get('Origin');
    if(origin && origin!==url.origin) return answer({error:'Origine non autorizzata.'},403);
    return env.ROOMS.getByName(match[1]).fetch(request);
}
export class GameRoom extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, json TEXT NOT NULL)');
  }
  read() {
    const row=this.sql.exec('SELECT json FROM state WHERE id=1').toArray()[0];
    return row?JSON.parse(row.json):null;
  }
  publish(room) {
    for(const socket of this.ctx.getWebSockets()) {
      const token=socket.deserializeAttachment();
      if(!token) continue;
      try {socket.send(JSON.stringify(snapshot(room,token)));} catch {try {socket.close(1011,'Sync');} catch {}}
    }
  }
  nextAlarm(room) {
    const expires=room.updatedAt+sessionLifetime;
    return room.closed||room.game.coverAt==null?expires:Math.min(expires,room.game.coverAt);
  }
  save(room,code) {
    if(room.office&&code)room.indexRevision=(room.indexRevision??0)+1;
    this.sql.exec('INSERT OR REPLACE INTO state (id,json) VALUES (1,?)',JSON.stringify(room));
    this.ctx.waitUntil(this.ctx.storage.setAlarm(this.nextAlarm(room)));
    this.publish(room);
    if(room.office&&code)this.ctx.waitUntil(this.env.ROOMS.getByName('office-list').fetch('https://internal/register',{method:'POST',body:JSON.stringify(summary(code,room))}));

  }
  async fetch(request) {
    if(request.url==='https://internal/gate')return gate(request,this.sql);
    const url=new URL(request.url);
    const store=index=>this.sql.exec('INSERT OR REPLACE INTO state (id,json) VALUES (1,?)',JSON.stringify(index));
    if(request.url==='https://internal/register'){
      const table=await request.json(),index=this.read()??directory();
      record(index,table);
      store(index);
      return answer({ok:true});
    }
    if(url.pathname==='/api/offices')return offices(request,()=>this.read(),store);
    const [,code,operation]=route.exec(url.pathname);
    let adminOffice=null;
    const officeKey=request.headers.get('X-Office-Key');
    if(operation==='seat'&&validToken(officeKey)){
      const office=this.read()?.office;
      const response=await this.env.ROOMS.getByName('office-list').fetch('https://internal/api/offices?id='+office,{headers:{Authorization:'Bearer '+officeKey}});
      if((await response.json()).items.some(o=>o.id===office&&o.admin))adminOffice=office;
    }
    if(operation==='live') {
      if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket') return answer({error:'WebSocket richiesto.'},426);
      if(!this.read()) return answer({error:'Stanza non trovata.'},404);
      const [client,server]=Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(server);
      return new Response(null,{status:101,webSocket:client});
    }
    return handle(request,operation,()=>this.read(),room=>this.save(room,code),adminOffice);
  }
  async alarm() {
    const room=this.read();
    if(!room)return;
    const expires=(room.updatedAt??0)+sessionLifetime;
    if(expires>Date.now()) {
      if(advanceRoomClock(room))this.save(room);
      else await this.ctx.storage.setAlarm(this.nextAlarm(room));
      return;
    }
    this.sql.exec('DELETE FROM state');
    for(const socket of this.ctx.getWebSockets()) socket.close(1000,'Stanza scaduta');
  }
  webSocketMessage(socket,token) {
    if(socket.deserializeAttachment() || !(validToken(token) || token===spectator)) {
      socket.close(1008,'Accesso non valido');
      return;
    }
    try {
      const room=this.read();
      if(advanceRoomClock(room))this.save(room);
      const state=snapshot(room,token);
      socket.serializeAttachment(token);
      socket.send(JSON.stringify(state));
    } catch {socket.close(1008,'Accesso non valido');}
  }
  webSocketClose(socket,code) {
    socket.close(code===1005||code===1006?1000:code,'');
  }
}
export class PlayerProfile extends DurableObject {
  constructor(ctx,env) {
    super(ctx,env);
    this.sql=ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS profile (id INTEGER PRIMARY KEY, json TEXT NOT NULL)');
  }
  read() {
    const row=this.sql.exec('SELECT json FROM profile WHERE id=1').toArray()[0];
    return row?JSON.parse(row.json):undefined;
  }
  fetch(request) {
    return handleProfile(request,{read:()=>this.read(),save:(id,profile)=>{
      this.sql.exec('INSERT OR REPLACE INTO profile (id,json) VALUES (1,?)',JSON.stringify(profile));
      this.ctx.waitUntil(this.ctx.storage.setAlarm(profile.updatedAt+profileLifetime));
    }});
  }
  async alarm() {
    const profile=this.read();
    if(!profile)return;
    const expires=(profile.updatedAt??0)+profileLifetime;
    if(expires>Date.now()) {await this.ctx.storage.setAlarm(expires);return;}
    this.sql.exec('DELETE FROM profile');
  }
}
