import {createHash,randomUUID} from 'node:crypto';
import {duoStep,duoView,duoCard} from './duo.js';
import {origin} from './identity.js';

export const clubId=uid=>createHash('sha256').update('peter:member:v1:'+uid).digest('hex').slice(0,24);
export const clubModerator=(id,config='')=>/^[a-f0-9]{24}$/.test(id)&&config.split(',').map(s=>s.trim()).includes(id);
export async function clubProfile(uid,authorization,key,request=fetch){
 const res=await request(origin+'/rest/v1/profiles?select=name,avatar_url&id=eq.'+uid+'&limit=1',{
  headers:{authorization,apikey:key},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)
 });
 if(!res.ok)throw Error('profile');
 const [p]=await res.json();
 if(!p)throw Error('profile');
 const name=typeof p.name==='string'&&!p.name.includes('@')?p.name.trim().slice(0,48):'';
 const base=origin+'/storage/v1/object/public/avatars/'+uid+'/';
 const photo=typeof p.avatar_url==='string'&&p.avatar_url.startsWith(base)&&/^avatar\.(?:jpg|jpeg|png|webp)(?:\?t=\d+)?$/i.test(p.avatar_url.slice(base.length))?p.avatar_url:'';
 return {id:clubId(uid),name:name||'Lector',photo}
}
const topics=['idea','question','applied'];
const reasons=['spam','abuse','privacy','other'];
function clean(t,n){
 if(typeof t!=='string')return '';
 const v=t.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim();
 return v.length<=n?v:''
}
// Look up references in the signed-in author's private notebook only.
const normalize=s=>String(s||'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\p{P}\s]+/gu,' ').trim();
function verifiedLink(src,privateState,title,author){
 if(typeof src?.bookId!=='string'||!/^[a-z0-9]{6,40}$/.test(src.bookId))return null;
 const pre='bk_'+src.bookId+'_';
 if(!title||clean(privateState[pre+'title'],500)!==title||clean(privateState[pre+'author'],500)!==author)return null;
 const result={bookId:src.bookId};
 if(src.session){
  const key=src.session;
  if(typeof key!=='string')return null;
  if(/^[a-z0-9]{32}$/.test(key)){
   let r;try{r=JSON.parse(privateState[pre+'session_'+key])}catch{return null}
   if(!Number.isSafeInteger(r?.ms)||r.ms<1000||r.ms>86400000||r.manual)return null
  }else if(!/^coach\d{8}$/.test(key)||!privateState[pre+key+'_done'])return null;
  result.session=key
 }
 return result
}
// An achievement is a snapshot of synced evidence, never a client-provided label.
function achievement(submit,state,now,proof){
 if(!proof||!submit||typeof submit!=='object')return null;
 const {index,filter,day,showCount,expected}=submit;
 if(!Number.isInteger(index)||index<0||typeof filter!=='string'||(filter&&!/^[a-z0-9]{6,40}$/.test(filter)))return null;
 if(typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day)||typeof showCount!=='boolean')return null;
 const midnight=Date.parse(day+'T00:00:00Z');
 if(!Number.isFinite(midnight)||new Date(midnight).toISOString().slice(0,10)!==day||midnight>now+14*3600000||midnight<=now-36*3600000)return null;
 const report=proof.transformationPassport(state,day,filter);
 const card=proof.passportCard(report,index);
 if(!card)return null;
 const result={name:card.name,line:card.line,month:card.month};
 if(showCount&&card.count)result.count=card.count;
 if(JSON.stringify(expected)!==JSON.stringify(result))return null;
 return result
}
export function clubStep(previous,me,mod,input,now=Date.now(),privateState={},proof=null){
 const error=(error,status=422)=>({status,result:{error}});
 if(!input||typeof input!=='object'||Array.isArray(input)||JSON.stringify(input).length>9000)return error('invalid');
 const {op,id}=input,uid=me.id;
 const db=structuredClone(previous?.items?previous:{people:{},items:[],rates:{},suspended:[],audit:[]});
 if(op==='duo')return duoStep(db,me,mod,input,now,privateState);
 const byId=new Map(db.items.map(x=>[x.id,x]));
 const target=byId.get(id);
 const visible=x=>!!x&&!x.hidden&&(!x.parent||!!byId.get(x.parent)&&!byId.get(x.parent).hidden);
 const blocked=db.suspended.includes(uid)&&!mod;
 let dirty=false;
 if(db.people[uid]&&JSON.stringify(me)!==JSON.stringify(db.people[uid])){db.people[uid]=me;dirty=true}
 const ownInvite=()=>db.codes?.[uid];
 const validInvite=c=>c&&c.until>now;
 if(op!=='list'){
  if(blocked&&!['delete','report'].includes(op))return error('suspended',403);
  const admin=['hide','restore','dismiss','suspend','allow'].includes(op);
  if(admin&&!mod)return error('forbidden',403);
  const referral=['issue','revoke','accept'].includes(op);
  if(!referral&&!['post','suspend','allow'].includes(op)&&!target)return error('gone',404);
  if(!referral&&!admin&&op!=='post'&&op!=='delete'&&!visible(target))return error('gone',404);
  const rate=(db.rates[uid]||[]).filter(t=>now-t<60000);
  if(rate.length>=24)return error('slow',429);
  db.rates[uid]=[...rate,now];
  if(referral){
   db.codes??={};db.referrals??={};
   if(op==='issue'){
    if(!validInvite(ownInvite()))db.codes[uid]={key:randomUUID().replaceAll('-',''),until:now+30*86400000}
   }else if(op==='revoke'){
    if(!ownInvite()||input.code!==ownInvite().key)return error('expired',409);
    delete db.codes[uid]
   }else{
    if(typeof input.code!=='string'||!/^[a-f0-9]{32}$/.test(input.code))return error('expired');
    const inviter=Object.keys(db.codes).find(k=>db.codes[k].key===input.code&&validInvite(db.codes[k]));
    if(!inviter||db.suspended.includes(inviter))return error('expired',410);
    if(inviter===uid)return error('self');
    if(db.referrals[uid]&&db.referrals[uid]!==inviter)return error('joined',409);
    db.referrals[uid]=inviter
   }
  }else if(op==='post'||op==='comment'){
   const reply=op==='comment';
   if(reply&&target.parent)return error('invalid');
   const milestone=!reply&&input.topic==='milestone';
   if((!!input.award!==milestone)||(milestone&&(input.book||input.writer||input.source)))return error('invalid');
   const paired=milestone&&input.award.index==='duo';
   const badge=paired?duoCard(db,uid):milestone?achievement(input.award,privateState,now,proof):null;
   if(paired&&JSON.stringify(input.award.expected)!==JSON.stringify(badge))return error('evidence',409);
   if(milestone&&!badge)return error('evidence',409);
   const body=badge?badge.line:clean(input.body,reply?600:1800);
   const book=reply?'':clean(input.book||'',500);
   const writer=!reply&&input.source?clean(input.writer,500):'';
   const source=!reply&&input.source?verifiedLink(input.source,privateState,book,writer):null;
   if(!reply&&input.source&&!source)return error('source',409);
   if(!body||(!reply&&(!milestone&&!topics.includes(input.topic)||(input.book&&String(input.book).trim()&&!book))))return error('invalid');
   if(badge&&db.items.some(x=>x.author===uid&&x.badge?.name===badge.name&&x.badge.month===badge.month&&x.body===body&&x.badge.count===badge.count))return error('already',409);
   if(db.items.some(x=>x.author===uid&&now-x.at<30000&&x.body===body&&(!badge||x.badge?.month===badge.month)&&x.parent===(reply?id:null)))return error('duplicate',409);
   if(db.items.filter(x=>x.author===uid&&now-x.at<60000).length>=6)return error('slow',429);
   db.people[uid]=me;
   db.items.unshift({id:randomUUID(),author:uid,at:now,body,book,writer,source,...(badge?{badge}:{}),topic:reply?'':input.topic,parent:reply?id:null,votes:{},flags:{},hidden:false});
  }else if(op==='delete'){
   if(target.author!==uid)return error('forbidden',403);
   db.items=db.items.filter(x=>x.id!==id&&x.parent!==id)
  }else if(op==='react'){
   if(!['inspire','try',''].includes(input.kind))return error('invalid');
   if(input.kind)target.votes[uid]=input.kind;else delete target.votes[uid]
  }else if(op==='report'){
   if(target.author===uid||!reasons.includes(input.reason))return error('invalid');
   if(!target.flags[uid])target.flags[uid]=input.reason
  }else if(admin){
   if(op==='suspend'||op==='allow'){
    if(typeof id!=='string'||!Object.hasOwn(db.people,id)||uid===id)return error('invalid');
    db.suspended=db.suspended.filter(k=>k!==id);
    if(op==='suspend')db.suspended.push(id)
   }else{
    if(op!=='dismiss')target.hidden=op==='hide';
    target.flags={}
   }
   db.audit=[{actor:uid,op,id,at:now},...db.audit].slice(0,500)
  }else return error('invalid');
  dirty=true
 }
 // Project explicit public fields only. Reports and votes do not expose reader identities.
 const rows=db.items.filter(visible);
 const pack=x=>({
  id:x.id,author:db.people[x.author],at:x.at,body:x.body,book:x.book,topic:x.topic,parent:x.parent,
  ...(x.badge?{badge:x.badge}:{}),writer:x.writer||'',fromSession:!!x.source?.session,
  ...(x.author===uid&&x.source?{source:x.source}:{}),
  mine:x.author===uid,vote:x.votes[uid]||'',reported:!!x.flags[uid],
  inspire:Object.values(x.votes).filter(v=>v==='inspire').length,
  try:Object.values(x.votes).filter(v=>v==='try').length
 });
 const filter=(topics.includes(input.filter)||input.filter==='milestone')?input.filter:'';
 const own=input.filter==='mine';
 const title=normalize(clean(input.bookFilter,500)),author=normalize(clean(input.authorFilter,500));
 const posts=rows.filter(x=>!x.parent&&(!title||normalize(x.book)===title&&(!author||!x.writer||normalize(x.writer)===author))&&(!filter||x.topic===filter)&&(!own||x.author===uid));
 const count=Number.isSafeInteger(input.limit)?Math.max(10,Math.min(input.limit,100)):10;
 const offset=Number.isSafeInteger(input.offset)&&input.offset>=0?input.offset:0;
 const page=posts.slice(offset,offset+count).map(x=>{
  const replies=rows.filter(c=>c.parent===x.id);
  return {...pack(x),total:replies.length,replies:x.id===input.thread?replies.reverse().map(pack):[]}
 });
 const result={me,mod,blocked,duo:duoView(db,uid,now),posts:page,more:posts.length>offset+count,mine:rows.filter(x=>!x.parent&&x.author===uid).length};
 if(!blocked){
  result.invitation={accepted:Object.values(db.referrals||{}).filter(x=>x===uid).length,...(validInvite(ownInvite())?ownInvite():{})}
 }
 if(mod){
  result.queue=db.items.filter(x=>x.hidden||Object.keys(x.flags).length).map(x=>({...pack(x),hidden:x.hidden,reasons:Object.values(x.flags)}));
  result.suspended=db.suspended.map(i=>db.people[i])
 }
 return {status:200,result,next:dirty?db:null}
}
