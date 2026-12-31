import {randomUUID} from 'node:crypto';

// All mutations are part of the Club's existing optimistic write. No reads
// against the other reader's notebook. No text or book IDs in the Club record.
const ticket=()=>randomUUID().replaceAll('-','');
const valid=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s);
const own=(db,uid,now)=>(db.pairs||[]).find(p=>p.members.some(m=>m.uid===uid)&&(p.members.length===2||now<p.until));
function dateIn(zone,now){
 if(typeof zone!=='string'||zone.length>72||!zone)return '';
 try{
  return new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 }catch{return ''}
}
export function duoCard(db,uid){
 const win=db.pairWins?.[uid];
 if(!win)return null;
 return {name:'A dos voces',line:'Completamos siete días de lectura y pusimos dos ideas en práctica.',month:win.date.slice(0,7)}
}
export function duoView(db,uid,now){
 const pair=own(db,uid,now),win=db.pairWins?.[uid];
 const summary={win:win?{...win,card:duoCard(db,uid)}:null};
 if(!pair)return {...summary,stage:'idle'};
 if(pair.members.length===1)return {...summary,stage:'waiting',id:pair.id,invite:pair.invite,until:pair.until};
 const me=pair.members.find(m=>m.uid===uid),partner=pair.members.find(m=>m.uid!==uid);
 const day=dateIn(me.zone,now);
 return {...summary,id:pair.id,stage:'active',day,steps:me.steps,other:partner.steps,
  name:db.people[partner.uid]?.name||'Tu compañero',locked:me.last>=day,cheered:me.cheer===day,
  encouraged:partner.cheer&&partner.cheerAt>now-86400000||false,
  paused:db.suspended.includes(partner.uid)||db.suspended.includes(uid)}
}
function evidence(state,id,n,day,start){
 const suffix='_duo_'+id+'_'+n;
 for(const [key,ref] of Object.entries(state)){
  if(!key.endsWith(suffix)||!valid(ref))continue;
  const book=key.slice(0,-suffix.length);
  if(!/^bk_[a-z0-9]{6,40}$/.test(book)||!String(state[book+'_title']||'').trim()||state[book+'_state']==='Archivado')continue;
  const when=state[book+'_when_'+ref],note=state[book+'_note_'+ref];
  if(typeof when!=='string'||!/^\d{4}-\d\d-\d\d$/.test(when)||when<start||when>day||typeof note!=='string'||!note.trim())continue;
  if(state[book+'_ref_'+ref]!=='Reto en pareja · '+n+' / 7')continue;
  if(n===5){
   let used;
   try{used=JSON.parse(state[book+'_use_'+ref])}catch{continue}
   if(used?.date!==when||used?.level!=='yes'||used?.outcome!==note||typeof used.action!=='string'||!used.action.trim())continue
  }
  return true
 }
 return false
}
export function duoStep(db,me,mod,input,now,state){
 const {cmd,id,code,zone}=input,uid=me.id;
 const fail=(error,status=409)=>({status,result:{error}});
 const blocked=db.suspended.includes(uid)&&!mod;
 const result=(write=false,extra={})=>({status:200,result:{duo:duoView(db,uid,now),...extra},next:write?db:null});
 const pair=own(db,uid,now);
 if(cmd==='status')return result(false,{blocked});
 if(blocked&&cmd!=='leave')return fail('suspended',403);
 const target=valid(code)&&db.pairs?.find(p=>p.invite===code&&p.members.length===1&&now<p.until);
 if(cmd==='inspect'||cmd==='join'){
  if(!target||db.suspended.includes(target.members[0].uid))return fail('unavailable',410);
  if(pair===target)return fail('self');
  if(pair)return fail('occupied');
  if(cmd==='inspect')return result(false,{host:db.people[target.members[0].uid]?.name||'Un lector'})
 }
 const rate=(db.rates[uid]||[]).filter(t=>now-t<60000);
 if(rate.length>=24)return fail('slow',429);
 db.rates[uid]=[...rate,now];
 db.pairs=(db.pairs||[]).filter(p=>p.members.length===2||now<p.until);
 if(cmd==='create'||cmd==='join'){
  if(pair)return fail('occupied');
  if(!dateIn(zone,now))return fail('zone',422);
  const member={uid,zone,steps:0};
  db.people[uid]=me;
  if(cmd==='create')db.pairs.push({id:ticket(),invite:ticket(),members:[member],until:now+7*86400000});
  else{
   target.members.push(member);target.started=now;
   delete target.invite;delete target.until
  }
  return result(true)
 }
 if(!pair||pair.id!==id)return fail('ended',410);
 if(cmd==='leave'){
  if(input.stage!==(pair.members.length===1?'waiting':'active'))return fail('changed');
  db.pairs=db.pairs.filter(p=>p!==pair);
  return result(true)
 }
 if(pair.members.length!==2)return fail('waiting');
 if(pair.members.some(m=>db.suspended.includes(m.uid)))return fail('suspended',403);
 const row=pair.members.find(m=>m.uid===uid);
 const day=dateIn(row.zone,now);
 if(cmd==='cheer'){
  if(row.cheer===day)return result();
  row.cheer=day;row.cheerAt=now;return result(true)
 }
 if(cmd!=='step')return fail('invalid',422);
 if(!day||input.day!==day||input.step!==row.steps+1||row.steps>=7||row.last>=day)return fail('changed');
 if(!evidence(state,id,input.step,day,dateIn(row.zone,pair.started)))return fail('evidence');
 row.steps++;row.last=day;
 if(pair.members.every(m=>m.steps===7)){
  db.pairWins??={};
  const date=dateIn(pair.members[0].zone,now);
  for(const person of pair.members)db.pairWins[person.uid]={date,count:(db.pairWins[person.uid]?.count||0)+1};
  db.pairs=db.pairs.filter(p=>p!==pair)
 }
 return result(true)
}
