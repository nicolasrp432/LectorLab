import webpush from 'web-push';
import {get,put} from '@vercel/blob';
import {createHash,randomUUID} from 'node:crypto';
import {appOwner} from '../lib/identity.js';
import {parents,linkedSpace} from '../lib/portal.js';
import {habitModel} from '../lib/habit-core.js';
import {clubId} from '../lib/club.js';
import {duoView} from '../lib/duo.js';
import {due,message,subscription,preferences,partner} from '../lib/peter.js';

const registry='push/v1/devices.json';
const hash=v=>createHash('sha256').update(v).digest('hex');
async function snapshot(path){
 const r=await get(path,{access:'private',useCache:false});
 if(!r)return {data:{}};
 return {...await new Response(r.stream).json(),etag:r.blob.etag}
}
async function write(row){
 const {keys,devices,etag}=row;
 const content=JSON.stringify({keys,devices});
 if(Buffer.byteLength(content)>3500000)throw Error('capacity');
 await put(registry,content,{contentType:'application/json',access:'private',addRandomSuffix:false,
  ...(etag?{allowOverwrite:true,ifMatch:etag}:{allowOverwrite:false})})
}
const conflict=e=>/Precondition|already exists/i.test(e.name+' '+e.message);
async function update(fn){
 for(let attempt=0;attempt<4;attempt++){
  const row=await snapshot(registry);
  if(!row.devices){row.devices={};row.keys=webpush.generateVAPIDKeys()}
  if(!fn(row))return row;
  try{await write(row);return row}catch(e){if(!conflict(e))throw e}
 }
 throw Error('busy')
}
const club=async()=>{const {data}=await snapshot('club/v1/peter.json');return {suspended:[],people:{},...data}};
const view=(db,id,now)=>partner(duoView(db,id,now));
const book=owner=>snapshot('academy/v1/'+owner+'.json');
async function send(row,d,payload){
 try{
  await webpush.sendNotification(d.sub,JSON.stringify(payload),{TTL:1800,timeout:6500,urgency:'normal',topic:payload.tag,
   vapidDetails:{subject:'https://lectorlab.space',publicKey:row.keys.publicKey,privateKey:row.keys.privateKey}});
  return 'sent'
 }catch(e){return [404,410].includes(e.statusCode)?'gone':'retry'}
}
async function dispatch(now){
 const row=await snapshot(registry);
 const devices=Object.entries(row.devices||{});
 if(!devices.length)return;
 const db=devices.some(([,d])=>d.prefs.duo)?await club():null;
 const queue=[];
 let changed=false;
 // A due slot is reserved with an ETag before any network send, including on concurrent retries.
 const candidates=[];
 for(const [id,d] of devices){
  const live=d.prefs.duo?view(db,d.member,now):null;
  if(live&&!live.cheer&&d.seen.cheer){d.seen.cheer=false;changed=true}
  if(live&&live.paused){if(d.seen.pair){d.seen=live;changed=true}continue}
  const slot=due(d,now,live);
  if(slot)candidates.push({id,d,slot,live})
 }
 const batch=candidates.sort((a,b)=>a.d.last-b.d.last).slice(0,40);
 for(let i=0;i<batch.length;i+=8){
  await Promise.all(batch.slice(i,i+8).map(async({id,d,slot,live})=>{
   const notebook=await book(d.owner);
   if(!linkedSpace(notebook)){delete row.devices[id];changed=true;return}
   const state=notebook.data;
   const content=message(d,slot,live,state,habitModel(state,slot.day),now);
   if(!content)return;
   const before={...d};
   if(content.view==='duo')d.seen=live;
   else d.daySent=slot.day;
   d.last=now;d.revision=randomUUID();changed=true;
   queue.push({id,d,content,before})
  }))
 }
 if(!changed)return;
 await write(row);
 const retry=[];
 for(let i=0;i<queue.length;i+=10){
  await Promise.all(queue.slice(i,i+10).map(async job=>{
   const status=await send(row,job.d,job.content);
   if(status!=='sent')retry.push({...job,status})
  }))
 }
 if(retry.length)await update(next=>{
  for(const {id,d,before,status} of retry){
   if(next.devices[id]?.revision!==d.revision)continue;
   if(status==='gone')delete next.devices[id];else next.devices[id]=before
  }
  return true
 })
}
async function verified(req){
 const at=req.headers['x-peter-at'],proof=req.headers['x-peter-proof'];
 if(!/^\d{13}$/.test(at)||Math.abs(Date.now()-Number(at))>90000||!/^[a-f0-9]{64}$/.test(proof))return false;
 const r=await fetch('https://lectorlab.space/api/pack/peter/verify',{method:'POST',redirect:'error',headers:{'x-peter-at':at,'x-peter-proof':proof},signal:AbortSignal.timeout(6000)});
 return r.ok&&(await r.json()).valid===true
}
export default async function handle(req,res){
 const reply=(status,x={ok:false})=>res.status(status).json(x);
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Origin');
 try{
  if(req.method==='POST'&&req.headers['x-peter-at']){
   if(!await verified(req))return reply(403);
   await dispatch(Date.now());console.info('peter:tick ok');return reply(200,{ok:true})
  }
  if(!parents.includes(req.headers.origin))return reply(403);
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
  res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST,OPTIONS');
  if(req.method==='OPTIONS')return res.status(204).end();
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json')||JSON.stringify(req.body||{}).length>6000)return reply(400);
  const uid=await appOwner(req.headers.authorization,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
  if(!uid)return reply(401);
  const owner=hash('lectorapp:v1:'+uid).slice(0,32),member=clubId(uid);
  const {cmd,sub:raw,prefs}=req.body||{},sub=subscription(raw);
  if(!['status','save','off','test'].includes(cmd)||(!sub&&cmd!=='status'))return reply(422);
  const id=sub&&hash(sub.endpoint);
  const notebook=await book(owner);
  if(cmd!=='off'&&!linkedSpace(notebook))return reply(403);
  let flags=preferences(prefs);
  if(cmd==='save'&&!flags)return reply(422);
  const now=Date.now();
  const live=cmd==='save'&&flags.duo?view(await club(),member,now):null;
  let error=0;
  const row=await update(r=>{
   error=0;
   const d=id&&r.devices[id],mine=d?.owner===owner;
   if(cmd==='status')return !r.etag;
   if(cmd==='off'){if(!mine)return false;delete r.devices[id];return true}
   if(cmd==='test'){
    if(!mine){error=403;return false}
    if(now-(d.tested||0)<60000){error=429;return false}
    d.tested=now;return true
   }
   if(d&&!mine){error=409;return false}
   if(!d&&Object.values(r.devices).filter(v=>v.owner===owner).length>=8){error=429;return false}
   r.devices[id]={owner,member,sub,prefs:flags,seen:d?.prefs.duo&&flags.duo?d.seen:live,
    last:d?.last||0,daySent:d?.daySent||'',tested:d?.tested||0,revision:randomUUID()};
   return true
  });
  if(error)return reply(error);
  const current=id&&row.devices[id];
  if(cmd==='test'){
   const sent=await send(row,current,{title:'Peter · LectorApp',body:'Tus avisos están listos. Toca para abrir el reloj de lectura.',view:'entrenador',tag:'peter-test'});
   if(sent!=='sent')return reply(sent==='gone'?410:503)
  }
  const time=habitModel(notebook.data||{},'2000-01-01').readAt||'19:00';
  return reply(200,{ok:true,key:row.keys.publicKey,prefs:current?.owner===owner?current.prefs:null,time,
   tips:notebook.data?.habitTips!=='off',other:!!current&&current.owner!==owner})
 }catch(e){return reply(conflict(e)?409:503)}
}
