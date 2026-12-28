import {createHash} from 'node:crypto';
import {get,put,head} from '@vercel/blob';
import {classroom,validState,studentHeaders,classHeaders} from '../lib/student.js';
import {appOwner} from '../lib/identity.js';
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
 if(req.method==='POST'&&(req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json')))return json(403,{error:'origin'});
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
 if(!authorized(key))return action==='sync'?json(401,{error:'access'}):res.redirect(303,'/');
 if(!action&&req.method==='GET'){
  const html=classroom(edition,true);
  for(const [k,v] of Object.entries(await classHeaders(html)))res.setHeader(k,v);
  return res.status(200).end(html);
 }
 if(action!=='sync'||!['GET','POST'].includes(req.method))return json(405,{error:'method'});
 let owner=digest('piloto:'+key).slice(0,32);
 if(req.query.scope==='app'){
   try{
    const uid=await appOwner(req.headers.authorization,process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY);
    if(!uid)return json(401,{error:'account'});
    owner=digest('lectorapp:v1:'+uid).slice(0,32);
   }catch{return json(503,{error:'identity'})}
 }
 const path='academy/v1/'+owner+'.json';
 try {
  const metadata=req.method==='POST'&&req.body?.version>0?await head(path):null;
  const {tag,version,data}=await snapshot(path);
  if(req.method==='GET')return json(200,{owner,version,data});
  if(req.body?.owner!==owner)return json(403,{error:'account'});
  if(req.body.version!==version)return json(409,{owner,version,data});
  if(!validState(req.body.data,3400000))return json(422,{error:'input'});
  const next={version:version+1,data:req.body.data};
  if(version&&(!metadata?.etag||!tag))return json(503,{error:'consistency'});
  const canon=s=>String(s).replace(/^W\//,'').replaceAll('"','');
  if(tag&&canon(tag)!==canon(metadata.etag)){console.warn('etag mismatch');return json(409,{retry:true})}
  await put(path,JSON.stringify(next),{access:'private',contentType:'application/json',addRandomSuffix:false,...(tag?{allowOverwrite:true,ifMatch:metadata.etag}:{allowOverwrite:false})});
  return json(200,{owner,version:next.version});
 }catch(err){
  if(/Precondition|already exists/i.test(err.name+' '+err.message)){console.warn('conflicto al guardar',err.name,/already exists/i.test(err.message)?'exists':'precondition');return json(409,{retry:true})}
  console.error('aula',err.name);return json(503,{error:'sync'})
 }
}
