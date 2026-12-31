import {createHash} from 'node:crypto';
import {get,put,head} from '@vercel/blob';
import {classroom,validState,studentHeaders,classHeaders} from '../lib/student.js';
import {appOwner} from '../lib/identity.js';
import {parents,portalShell,linkedSpace} from '../lib/portal.js';
import {habitModel,habitDate} from '../lib/habit-core.js';
import {courseRequest,quickView} from '../lib/course.js';
import {circleStep} from '../lib/circle.js';
import {clubId,clubModerator,clubProfile,clubStep} from '../lib/club.js';
import * as proof from '../lib/proof.js';
import {edition} from '../lib/book.js';
const digest=s=>createHash('sha256').update(s).digest('hex');
const cookie='__Host-llpilot';
const authorized=secret=>/^[\w-]{32}$/.test(secret||'')&&(process.env.AULA_INVITES||'').split(',').includes(digest(secret));
const settings='; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=';
async function snapshot(path){
 const r=await get(path,{access:'private',useCache:false});
 if(!r)return {version:0,data:{}};
 const row=await new Response(r.stream).json();
 return {...row,tag:r.blob.etag};
}
export default async function handle(req,res){
 for(const [k,v] of Object.entries(studentHeaders))res.setHeader(k,v);
 const {action}=req.query;
 const json=(status,msg)=>res.status(status).json(msg);
 const portal=action==='course'||action==='club'||action==='access'||action==='room'||(action==='sync'&&req.query.scope==='linked');
 if((action==='portal'||action==='web')&&req.method==='GET'){
  let html=classroom(edition,true);
  html=html.replace('name="referrer" content="no-referrer"','name="referrer" content="strict-origin"');
  const headers=await classHeaders(html);
  headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("frame-ancestors 'none'","frame-ancestors "+(action==='web'?'https://lectorlab.space':parents.join(' ')));
  headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("media-src 'self'","media-src 'self' https://lectorlab.space").replace("img-src 'self'","img-src 'self' https://lectorlab.space");
  headers['Content-Security-Policy']=headers['Content-Security-Policy'].replace("form-action 'self'","form-action 'self' https://lectorlab.space");
  headers['Referrer-Policy']='strict-origin';
  headers['Cross-Origin-Resource-Policy']='cross-origin';
  for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
  return res.status(200).end(portalShell(html).shell);
 }
 if(portal){
  res.setHeader('Vary','Origin');
  if(!parents.includes(req.headers.origin))return json(403,{error:'origin'});
  res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');
  res.setHeader('Access-Control-Max-Age','600');
  if(req.method==='OPTIONS')return res.status(204).end();
 }
 if(req.method==='POST'&&((!portal&&req.headers.origin!=='https://'+req.headers.host)||!req.headers['content-type']?.startsWith('application/json')))return json(403,{error:'origin'});
 if(action==='login'&&req.method==='POST'){
   const key=req.body?.invite;
   if(!authorized(key))return json(403,{error:'link'});
   res.setHeader('Set-Cookie',cookie+'='+key+settings+1209600);
   return json(200,{ok:true});
 }
 if(action==='logout'&&req.method==='POST'){
   res.setHeader('Set-Cookie',cookie+'='+settings+0);return json(200,{ok:true})
 }
 const key=req.cookies[cookie];
 if(!portal&&!authorized(key))return action==='sync'?json(401,{error:'access'}):res.redirect(303,'/');
 if(!action&&req.method==='GET'){
  const html=classroom(edition,true);
  for(const [k,v] of Object.entries(await classHeaders(html)))res.setHeader(k,v);
  return res.status(200).end(html);
 }
 if(action==='club'||action==='course'?req.method!=='POST':(action==='room'||action==='access')?req.method!=='GET':action!=='sync'||!['GET','POST'].includes(req.method))return json(405,{error:'method'});
 let actor,email;
 let owner=digest('piloto:'+key).slice(0,32);
 if(portal||req.query.scope==='app'){
   try{
    const uid=await appOwner(req.headers.authorization,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,fetch,address=>{email=address});
    if(!uid)return json(401,{error:'account'});
    actor=uid;
    owner=digest('lectorapp:v1:'+uid).slice(0,32);
   }catch{return json(503,{error:'identity'})}
 }
 // The single moderator ID was bound to this account before the trial.
 // No request parameter, editable user name or client claim can opt another ID in.
 const accessCourse=async input=>{
  const id=process.env.CLUB_MODERATORS?.trim();
  const pilot=process.env.COURSE_TRIAL_PROFILE?.trim();
  if(actor&&email&&pilot&&id&&/^[a-f0-9]{24}$/.test(id)&&clubId(actor)===id&&Date.now()<Date.parse('2027-01-30T00:00:00+01:00')){
   const me=await clubProfile(actor,req.headers.authorization,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
   if(me.id===id&&digest(me.name)===pilot){
    const result=await courseRequest(email,input,undefined,fetch,digest('class-trial:v1:'+actor)).catch(()=>({error:'offline'}));
    if(!input&&!result.available)return {available:false,waiting:true};
    return result
   }
  }
  return courseRequest(email,input)
 };
 const canRead=c=>c.available===true||c.written===true;
 const path='academy/v1/'+owner+'.json';
 try {
  if(action==='course'){
   if(req.body?.op==='check'){
    const group=req.body.group;
    if(!Number.isInteger(group)||group<0||group>3)return json(400,{error:'invalid'});
    const state=await accessCourse();
    if(!state.trial||!state.available)return json(403,{error:'inactive'});
    const request=input=>courseRequest(email,input,undefined,fetch,digest('class-trial:v1:'+actor));
    return json(200,await verifyGroup(group,request,state))
   }
   const result=await accessCourse(req.body);
   return json(200,result)
  }
  if(action==='club'){
   const notebook=await snapshot(path);
   if(!linkedSpace(notebook)||notebook.courseOnly&&!canRead(await accessCourse()))return json(403,{error:'inactive'});
   const circle=req.body?.op==='circle';
   const target=circle?'club/v1/circle.json':'club/v1/peter.json';
   const current=await snapshot(target);
   let change;
   if(circle){
    const who=clubId(actor);
    const check=['join','enter','pulse'].includes(req.body.cmd);
    const blocked=check&&(await snapshot('club/v1/peter.json')).data.suspended?.includes(who);
    change=circleStep(current.data,who,notebook,req.body,Date.now(),blocked)
   }else{
    const me=await clubProfile(actor,req.headers.authorization,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
    const mod=clubModerator(me.id,process.env.CLUB_MODERATORS);
    change=clubStep(current.data,me,mod,req.body,Date.now(),notebook.data,proof)
   }
   if(change.next){
    const value=JSON.stringify({version:current.version+1,data:change.next});
    if(Buffer.byteLength(value)>3400000&&!(req.body.op==='duo'&&req.body.cmd==='leave')&&!['delete','hide','dismiss','allow','restore','suspend'].includes(req.body.op))return json(413,{error:'capacity'});
    let options={allowOverwrite:false};
    if(current.version){
     const latest=await head(target);
     const canon=s=>String(s).replace(/^W\//,'').replaceAll('"','');
     if(!current.tag||!latest?.etag||canon(current.tag)!==canon(latest.etag))return json(409,{error:'conflict'});
     options={allowOverwrite:true,ifMatch:latest.etag}
    }
    await put(target,value,{access:'private',contentType:'application/json',addRandomSuffix:false,...options})
   }
   return json(change.status,change.result)
  }
  if(action==='access'){
   const expanded=req.query.preview==='1';
   const row=await snapshot(path);
   const course=(expanded||row.courseOnly||!linkedSpace(row))?await accessCourse().catch(()=>({error:'offline'})):{};
   const enabled=!!(canRead(course)||linkedSpace(row)&&!row.courseOnly);
   const day=typeof req.query.day==='string'&&habitDate(req.query.day);
   if(!enabled||!day)return json(200,{enabled,unavailable:!!course.error});
   const m=habitModel(row.data,day);
   return json(200,{enabled,club:true,summary:m.summary,...(expanded?quickView(row.data,day,m,habitDate,course):{})})
  }
  const metadata=req.method==='POST'&&req.body?.version>0?await head(path):null;
  let row=await snapshot(path);
  if(action==='room'){
   const course=await accessCourse().catch(()=>({error:'offline'}));
   if(!canRead(course)&&(row.courseOnly||!linkedSpace(row)))return json(course.error?503:403,{error:course.error||'inactive'});
   if(!linkedSpace(row)){
    if(row.version!==0)return json(409,{error:'conflict'});
    row={version:1,data:{},courseOnly:true};
    await put(path,JSON.stringify(row),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false})
   }
   return json(200,{script:portalShell(classroom(edition,true)).raw,initial:{owner,version:row.version,data:row.data},course})
  }
  const {tag,version,data}=row;
  if(portal&&(!linkedSpace(row)||row.courseOnly&&!canRead(await accessCourse())))return json(403,{error:'inactive'});
  if(req.method==='GET')return json(200,{owner,version,data});
  if(req.body?.owner!==owner)return json(403,{error:'account'});
  if(req.body.version!==version)return json(409,{owner,version,data});
  if(!validState(req.body.data,3400000))return json(422,{error:'input'});
  const next={version:version+1,data:req.body.data,...(row.courseOnly?{courseOnly:true}:{})};
  if(version&&(!metadata?.etag||!tag))return json(503,{error:'consistency'});
  const canon=s=>String(s).replace(/^W\//,'').replaceAll('"','');
  if(tag&&canon(tag)!==canon(metadata.etag)){console.warn('etag mismatch');return json(409,{retry:true})}
  await put(path,JSON.stringify(next),{access:'private',contentType:'application/json',addRandomSuffix:false,...(tag?{allowOverwrite:true,ifMatch:metadata.etag}:{allowOverwrite:false})});
  return json(200,{owner,version:next.version});
 }catch(err){
  if(/Precondition|already exists/i.test(err.name+' '+err.message)){console.warn('conflicto al guardar',err.name,/already exists/i.test(err.message)?'exists':'precondition');return json(409,action==='club'?{error:'conflict'}:{retry:true})}
  console.error('aula',err.name);return json(503,{error:'sync'})
 }
}

// Only callable after the trial identity has passed both account checks.
// Read a bounded byte range, never log URLs, identities, or lesson records.
async function verifyGroup(group,request,state){
 const site='https://lectorlab.space',origin='https://lectorlab-aula-piloto.vercel.app';
 const base=site+'/api/pack/academia/',web=base+'ensayo/';
 const get=(url,options)=>fetch(url,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(6000),...options});
 const range=async(url,headers)=>{
  const r=await get(url,{headers:{...headers,Range:'bytes=0-63'}});
  if(r.status!==206||!/^bytes 0-63\/[1-9]\d+$/.test(r.headers.get('content-range'))||headers.origin&&r.headers.get('access-control-allow-origin')!==origin){
   await r.body?.cancel();return false
  }
  return Buffer.from(await r.arrayBuffer()).toString('ascii',4,8)==='ftyp'
 };
 const days=[...Array.from({length:22},(_,i)=>i),28].slice(group*6,group*6+6);
 const results=await Promise.all(days.map(async day=>{
  try{
   const p=await request({op:'play',day});
   return !!p.trial&&!!p.pass&&await range(base+'video/'+day+'.mp4?pass='+encodeURIComponent(p.pass),{origin})
  }catch{return false}
 }));
 const out={group,checked:days.length,failed:days.filter((_,i)=>!results[i])};
 if(group===3){
  let cookie;
  out.same=false;out.web=false;
  try{
   const ticket=await request({op:'screen'});
   const r=await get(web+'entrar',{method:'POST',headers:{origin},body:new URLSearchParams(ticket)});
   cookie=r.headers.get('set-cookie')?.match(/^__Host-ll-class-test=[a-f0-9]{64}(?=;)/)?.[0];
   if(r.status===303&&cookie){
    const read=await get(web+'avance',{headers:{cookie}});
    const webState=await read.json(),current=await request({op:'state'});
    out.same=read.ok&&!!current.trial&&current.last===webState.last&&JSON.stringify(current.items)===JSON.stringify(webState.items);
    out.hasProgress=!!Object.keys(state.items).length;
    out.web=await range(web+'clase/1.mp4',{cookie})
   }
  }catch{}finally{
   if(cookie)await get(web+'salir',{method:'POST',headers:{cookie,origin:site}}).catch(()=>{})
  }
 }
 console.info('LL-check-v1 '+JSON.stringify(out));
 return out
}
