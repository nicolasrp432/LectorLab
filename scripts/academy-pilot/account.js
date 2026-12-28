import {createClient} from '@supabase/supabase-js';

// The password goes directly to Auth. Credentials are scoped to this tab,
// separate from the invitation cookie. A failed account request never falls
// through to the invitation's storage.
const storageKey='ll.library.session.v1';
const client=createClient(PUBLIC_URL,PUBLIC_ANON,{auth:{
 storageKey,storage:sessionStorage,detectSessionInUrl:false,persistSession:true,autoRefreshToken:true
}});
const fields='id,title,author,progress,cover_url';
const account={
 uid:null,name:'',
 async init(){
  const {data:{session},error}=await client.auth.getSession();
  if(error)throw error;
  if(!session)return;
  this.uid=session.user.id;
  const {data}=await client.from('profiles').select('name').eq('id',this.uid).maybeSingle();
  this.name=data?.name||session.user.email?.split('@')[0]||'Lector';
 },
 async token(){
  if(!this.uid)return '';
  const {data:{session}}=await client.auth.getSession();
  if(!session||session.user.id!==this.uid)throw Error('session');
  return session.access_token;
 },
 async login(email,password){
  const {data:{user},error}=await client.auth.signInWithPassword({email:email.trim(),password});
  if(error||!user?.email_confirmed_at){await this.leave();throw Error('login')}
  return user.id;
 },
 async leave(){
  await client.auth.signOut({scope:'local'}).catch(()=>{});
  sessionStorage.removeItem(storageKey);
 },
 async stats(){
  await this.token();
  const uid=this.uid;
  const {data:profile,error}=await client.from('profiles').select('xp,level').eq('id',uid).maybeSingle();
  if(error||!profile)throw Error('profile');
  const times=[];
  let last=Date.now()-31*86400000;
  for(;;){
   const result=await client.from('training_events').select('finished_ms').eq('user_id',uid)
    .gt('finished_ms',last).order('finished_ms').limit(500);
   if(result.error)return {profile,times:null};
   if(!result.data.length)break;
   times.push(...result.data.map(row=>Number(row.finished_ms)));
   if(times.at(-1)<=last)throw Error('date');
   last=times.at(-1);
  }
  return {profile,times};
 },
 async list(){
  await this.token();
  const result=[];
  for(let offset=0;;offset+=100){
   const {data,error}=await client.from('library_items').select(fields).eq('user_id',this.uid).eq('kind','book').order('id').range(offset,offset+99);
   if(error)throw error;
   result.push(...data);
   if(data.length<100)return result;
  }
 },
 async addBooks(items){
  await this.token();
  const rows=items.map(({id,title,author,progress})=>({id,title,author,progress,user_id:this.uid,source:'custom',kind:'book',words:0,cover_color:'#245847'}));
  const {data,error}=await client.from('library_items').insert(rows).select(fields);
  if(error||data.length!==rows.length)throw Error('La biblioteca cambió. Vuelve a revisar la importación.');
 },
 async write(id,meta,previous){
  await this.token();
  const table=client.from('library_items');
  const op=previous?table.update(meta).eq('user_id',this.uid).eq('kind','book').eq('id',id)
    .eq('title',previous.title).eq('progress',previous.progress)
   :table.insert({...meta,id,user_id:this.uid,source:'custom',kind:'book',words:0,cover_color:'#245847'});
  const guarded=previous?(previous.author==null?op.is('author',null):op.eq('author',previous.author)):op;
  const {data,error}=await guarded.select(fields).single();
  if(error||!data)throw Error('conflict');
  return data;
 }
};
window.lectorAccount=account;
