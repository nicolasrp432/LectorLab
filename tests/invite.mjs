import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {clubId,clubStep} from '../scripts/academy-pilot/club.js';

const proof=runInNewContext(['retention','routine','passport'].map(name=>readFileSync('public/alumno/'+name+'.js','utf8')).join('\n')+'\n;({transformationPassport,passportCard})');
const actor=name=>({name,id:clubId(name),photo:''}),a=actor('Ana'),b=actor('Ben'),c=actor('Cris'),m=actor('Mod');
const start=Date.parse('2026-12-30T12:00Z'),day='2026-12-30',ref='a'.repeat(32);
const state={bk_book01_title:'PRIVADO',['bk_book01_when_'+ref]:day,['bk_book01_note_'+ref]:'SECRETO'};
const award={index:0,day,showCount:false,filter:'book01',expected:{name:'Primera idea',line:'Guardé mi primera idea.',month:'2026-12'}};
const post={op:'post',topic:'milestone',award};
function group(){
 let db={};
 return (who,input,status=200,stamp=start,src=state)=>{
  const change=clubStep(db,who,who===m,input,stamp,src,proof);
  assert.equal(change.status,status,JSON.stringify(change.result.error));
  if(change.next)db=change.next;
  return change.result
 }
}
test('Publicación mínima y moderable, con comentarios y reacciones',()=>{
 const run=group(),out=run(a,{...post,body:'SECRETO',note:'PRIVADO'});
 const id=out.posts[0].id;
 assert.deepEqual(out.posts[0].badge,award.expected);
 assert.doesNotMatch(JSON.stringify(out),/SECRETO|book01|PRIVADO/);
 assert.equal(run(a,post,409).error,'already');
 assert.equal(run(b,{op:'list',filter:'milestone'}).posts.length,1);
 assert.equal(run(b,{op:'list',filter:'idea'}).posts.length,0);
 assert.equal(run(b,{op:'react',kind:'inspire',id}).posts[0].inspire,1);
 assert.equal(run(b,{op:'comment',id,body:'¡Bien!'}).posts[0].total,1);
 run(m,{op:'hide',id});assert.equal(run(b,{op:'list'}).posts.length,0);
 run(m,{op:'restore',id});run(a,{op:'delete',id});assert.equal(run(b,{op:'list'}).posts.length,0)
});
test('Rechaza sellos inventados, filtros cambiados, fechas falsas y contenidos mezclados',()=>{
 const run=group();
 for(const delta of [{filter:'book09'},{day:'2028-12-01'},{index:4},{expected:{...award.expected,line:'inventado'}}]){
  assert.equal(run(a,{...post,award:{...award,...delta}},409).error,'evidence')
 }
 run(a,post,409,start,{});run(a,{...post,book:'PRIVADO'},422);
 run(a,{...post,topic:'idea'},422);
 assert.equal(run(a,{op:'list'}).posts.length,0)
});
test('Resumen sin apuntes y recuento opcional previamente autorizado',()=>{
 const run=group(),src={...state,['bk_book01_use_'+ref]:JSON.stringify({date:day,level:'yes',action:'SECRETO',outcome:'PRIVADO'})};
 const r=proof.transformationPassport(src,day);
 for(const index of [r.stamps.length,4]){
  const {name,line,month,count}=proof.passportCard(r,index);
  const expected={name,line,month,...(count?{count}:{})};
  const item=run(a,{...post,award:{...award,index,expected,showCount:true}},200,start,src).posts[0];
  assert.deepEqual(item.badge,expected);assert.doesNotMatch(JSON.stringify(item),/PRIVADO|SECRETO|book01/)
 }
});
test('La invitación requiere aceptación, no identifica a la persona y solo cuenta una vez',()=>{
 const run=group(),issue={op:'issue'},list={op:'list'};
 const {key,until}=run(a,issue).invitation;
 assert.match(key,/^[a-f0-9]{32}$/);
 assert.equal(until-start,30*86400000);
 assert.equal(run(a,issue).invitation.key,key);
 assert.ok(!JSON.stringify(run(b,list)).includes(key));
 const accept={op:'accept',code:key};
 assert.equal(run(a,accept,422).error,'self');
 assert.equal(run(a,list).invitation.accepted,0);
 run(b,accept);run(b,accept);assert.equal(run(a,list).invitation.accepted,1);
 assert.ok(!JSON.stringify(run(a,list)).includes(b.id));
 const other=run(c,issue).invitation.key;
 assert.equal(run(b,{op:'accept',code:other},409).error,'joined');
 run(a,{op:'revoke',code:key});assert.equal(run(c,accept,410).error,'expired');
 assert.equal(run(a,list).invitation.accepted,1);
 assert.notEqual(run(a,issue).invitation.key,key)
});
test('Caducidad y suspensión invalidan enlaces y publicaciones',()=>{
 const run=group(),invite=run(a,{op:'issue'}).invitation;
 const accept={op:'accept',code:invite.key};
 run(c,accept,410,invite.until);
 run(a,post);run(m,{op:'suspend',id:a.id});
 run(a,{op:'issue'},403);run(a,post,403);run(c,accept,410);
 assert.equal(run(a,{op:'list'}).invitation,undefined)
});
