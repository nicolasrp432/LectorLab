import test from 'node:test';
import assert from 'node:assert/strict';
import {clubId,clubModerator,clubProfile,clubStep} from '../scripts/academy-pilot/club.js';

const reader=name=>({name,photo:'',id:clubId(name)});
const a=reader('Alba'),b=reader('Luis'),admin=reader('Moderador');
function room(){
 let state={},now=100000;
 return (who,op,body={},status=200)=>{
  const change=clubStep(state,who,who===admin,{op,...body},now++);
  assert.equal(change.status,status,JSON.stringify(change.result.error));
  if(change.next)state=change.next;
  return change.result
 }
}
const post={topic:'idea',book:'Libro',body:'Una idea'};
test('profile uses only name and the matching public avatar, never email',async()=>{
 const photo='https://bxrofvzuvjxefpjcplof.supabase.co/storage/v1/object/public/avatars/abc/avatar.jpg?t=1';
 const get=p=>clubProfile('abc','Bearer -','key',async url=>{
  assert.match(url,/profiles\?select=name,avatar_url&id=eq.abc/);
  return Response.json([p])
 });
 assert.equal((await get({name:'a@b.c',avatar_url:'https://example.com/a'})).name,'Lector');
 assert.equal((await get({name:'A',avatar_url:photo})).photo,photo);
 assert.equal((await get({name:'A',avatar_url:photo.replace('/abc/','/def/')})).photo,'');
 assert.equal(clubModerator(a.id),false);
 assert.equal(clubModerator(a.id,b.id+','+a.id),true)
});
test('spoofing ignored, author refresh, thread and removal permissions',()=>{
 const run=room();
 const p=run(a,'post',{...post,author:b,mod:true,me:admin}).posts[0];
 assert.deepEqual(p.author,a);
 const c=run(b,'comment',{id:p.id,body:'Sí',thread:p.id}).posts[0].replies[0];
 run(a,'comment',{id:c.id,body:'Otro'},422);
 run(b,'delete',{id:p.id},403);
 run(a,'delete',{id:c.id},403);
 run({...a,name:'Ana'},'list');
 assert.equal(run(b,'list').posts[0].author.name,'Ana');
 assert.equal(run(a,'delete',{id:p.id}).posts.length,0);
 run(b,'react',{id:c.id,kind:'try'},404)
});
test('unique reactions and private reports on comments, moderation and restore',()=>{
 const run=room(),p=run(a,'post',post).posts[0];
 const id=run(b,'comment',{id:p.id,thread:p.id,body:'Mensaje'}).posts[0].replies[0].id;
 const react=kind=>run(a,'react',{id,thread:p.id,kind}).posts[0].replies[0];
 assert.equal(react('inspire').inspire,1);assert.equal(react('inspire').inspire,1);
 assert.equal(react('try').inspire,0);assert.equal(react('').try,0);
 for(const op of ['hide','restore','dismiss','suspend','allow'])run(a,op,{id,mod:true},403);
 for(let i=0;i<2;i++)run(a,'report',{id,reason:'abuse'});
 assert.equal(JSON.stringify(run(b,'list',{thread:p.id})).includes('abuse'),false);
 assert.deepEqual(run(admin,'list').queue[0].reasons,['abuse']);
 run(admin,'hide',{id});assert.equal(run(a,'list',{thread:p.id}).posts[0].total,0);
 run(a,'react',{id,kind:'try'},404);
 run(admin,'restore',{id});assert.equal(run(a,'list').posts[0].total,1);
 run(admin,'hide',{id:p.id});run(a,'react',{id,kind:'try'},404);
 assert.equal(run(b,'list').posts.length,0)
});
test('temporary suspension protects the club without locking out reads',()=>{
 const run=room(),id=run(a,'post',post).posts[0].id;
 run(admin,'suspend',{id:a.id});
 assert.equal(run(a,'list').blocked,true);
 run(a,'post',post,403);run(a,'comment',{id,body:'hello'},403);run(a,'react',{id,kind:'try'},403);
 run(admin,'allow',{id:a.id});run(a,'comment',{id,body:'ok'})
});
test('validation, duplicate protection and rate limit',()=>{
 const run=room();
 for(const body of ['   ','x'.repeat(1801),false])run(a,'post',{...post,body},422);
 run(a,'post',post);run(a,'post',post,409);
 for(let i=1;i<6;i++)run(a,'post',{...post,body:String(i)});
 run(a,'post',{...post,body:'another'},429)
});
test('filter and paginate posts for members',()=>{
 const run=room();
 for(let i=0;i<12;i++)run(i%2?a:b,'post',{topic:i%2?'question':'idea',body:String(i)});
 assert.equal(run(a,'list').more,true);assert.equal(run(a,'list',{offset:10}).posts.length,2);
 assert.equal(run(a,'list',{filter:'mine'}).posts.length,6);
 assert.equal(run(b,'list',{filter:'question'}).posts[0].author.id,a.id)
});

import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('the classroom renders community text as text and exposes no hidden comments or moderator tools to readers',async()=>{
 const run=room(),listeners={},status={},content={};
 const x=run(a,'post',{topic:'question',book:'Libro <i>',body:'<script>test</script>'}).posts[0];
 const c=run(b,'comment',{id:x.id,thread:x.id,body:'hola <b>equipo</b>'}).posts[0].replies[0];
 const dialog={setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return null}};
 const root={setAttribute(){},removeAttribute(){},querySelector:s=>s==='.cpContent'?content:s==='[role=status]'?status:null};
 const document={createElement:()=>dialog,getElementById:()=>root,querySelector:()=>null,body:{append(){}},addEventListener:(k,fn)=>listeners[k]=fn};
 const club=runInNewContext(readFileSync(new URL('../public/alumno/club.js',import.meta.url),'utf8')+'\npeterClub',{document,queueMicrotask})(async input=>run(b,input.op,input));
 const tick=()=>new Promise(r=>setImmediate(r));
 const click=async(cp,cid=x.id)=>{listeners.click({target:{closest:()=>({dataset:{cp,cid}})}});await tick()};
 club.render();await tick();
 assert.match(content.innerHTML,/&lt;script&gt;/);
 assert.doesNotMatch(content.innerHTML,/Moderación|<script>|<i>|hola &lt;/);
 await click('thread');assert.match(content.innerHTML,/hola &lt;b&gt;equipo/);
 await click('inspire');assert.match(content.innerHTML,/Me inspira · 1/);
 await click('options');assert.match(dialog.innerHTML,/Denunciar/);
 dialog.close();run(admin,'hide',{id:c.id});
 await click('refresh');assert.doesNotMatch(content.innerHTML,/hola &lt;/);
 await click('new');assert.match(dialog.innerHTML,/Nueva publicación/)
});

const ui=readFileSync(new URL('../public/alumno/club.js',import.meta.url),'utf8');
const {clubBooks,clubExcerpt,clubPublication}=runInNewContext(ui+'\n;({clubBooks,clubExcerpt,clubPublication})');
const token='9'.repeat(32),pre='bk_book01_';
const personal={bk_book01_title:'Hábito',bk_book01_author:'Ana',
 [pre+'session_'+token]:JSON.stringify({day:'2026-12-29',page:83,ms:240000,end:7394}),
 [pre+'note_'+token]:'Mi anotación privada',bk_book01_summary:'Resumen privado',
 bk_book01_coach20261229_done:token,bk_book01_coach20261229_bridge:'Mi conexión',
 bk_book01_coach20261229_ai1:'Comentarios del tutor'};
const draft={...clubBooks(personal)[0],topic:'idea',body:'Esto sí lo comparto',ref:'session_'+token};
test('only the selected text and book metadata are included in a session post',()=>{
 assert.equal(clubExcerpt(personal,draft),'Mi anotación privada');
 assert.equal(clubExcerpt(personal,{...draft,ref:'coach20261229'}),'Mi conexión');
 assert.equal(clubExcerpt(personal,{...draft,ref:'coach20261229_ai1'}),'');
 const payload=clubPublication({...draft,feedback:'secreto',ms:12345});
 assert.doesNotMatch(JSON.stringify(payload),/privad|secreto|12345|tutor/);
 const result=clubStep({},a,false,payload,12345,personal);
 assert.equal(result.status,200);assert.equal(result.result.posts[0].source.session,token);
 for(const member of [b,admin]){
  const other=clubStep(result.next,member,member===admin,{op:'list'}).result;
  assert.equal(other.posts[0].fromSession,true);
  assert.equal(other.posts[0].writer,'Ana');
  assert.doesNotMatch(JSON.stringify(other),/privad|book01|99999999|240000|2026-12-29|tutor/);
 }
});
test('linked posts reject missing or changed books and invalid session references',()=>{
 const post=clubPublication(draft);
 for(const state of [{},{...personal,bk_book01_author:'B'},{...personal,[pre+'session_'+token]:null},{...personal,[pre+'session_'+token]:'{"manual":true,"ms":2000}'}]){
  assert.equal(clubStep({},a,false,post,1,state).result.error,'source')
 }
 const coach=clubPublication({...draft,ref:'coach20261229'});
 assert.equal(clubStep({},a,false,coach,1,personal).status,200);
 assert.equal(clubStep({},a,false,{...coach,source:{bookId:'book01',session:'coach20261230'}},1,personal).status,409)
});
test('book filter matches accented titles across accounts and separates other authors',()=>{
 const db=clubStep({},a,false,clubPublication(draft),1,personal).next;
 const query=authorFilter=>clubStep(db,b,false,{op:'list',bookFilter:'HABITO!',authorFilter}).result.posts;
 assert.equal(query('ana').length,1);assert.equal(query('José').length,0);
 assert.equal(clubStep(db,b,false,{op:'list',bookFilter:'Otro'}).result.posts.length,0);
 assert.equal(clubStep(db,b,false,{op:'list',bookFilter:'Hábito',filter:'mine'}).result.posts.length,0)
});
test('a session draft requires an explicit preview and confirmation and leaves the notebook untouched',async()=>{
 const events={},calls=[],original=JSON.stringify(personal);
 const dialog={setAttribute(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector(){return null}};
 const document={createElement:()=>dialog,getElementById:()=>null,body:{append(){}},addEventListener:(k,fn)=>events[k]=fn};
 const ctx={document,FormData:class{constructor(f){return Object.entries(f.values)}}};
 const start=runInNewContext(ui+'\npeterClub',ctx);
 start(async input=>{calls.push(input);return clubStep({},a,false,input,1,personal).result},()=>personal);
 async function press(cp,cid='',refSource=''){
  await events.click({target:{closest:()=>({dataset:{cp,cid,refSource}})}});await new Promise(r=>setImmediate(r))
 }
 await press('share','book01',draft.ref);
 assert.match(dialog.innerHTML,/Nueva publicación/);
 assert.match(dialog.innerHTML,/placeholder="[^"]+"><\/textarea>/);
 const submit=()=>events.submit({preventDefault(){},target:{id:'cpForm',values:{body:draft.body,topic:'idea'}}});
 submit();assert.match(dialog.innerHTML,/Vista previa/);
 assert.doesNotMatch(dialog.innerHTML,/anotación privada|2026-12-29|99999999|7394/);
 await press('edit');submit();assert.equal(calls.length,1);assert.equal(calls[0].op,'list');
 await press('publish');assert.equal(calls.length,2);assert.equal(calls[1].source.session,token);
 assert.match(dialog.innerHTML,/Publicado en el Club/);assert.equal(JSON.stringify(personal),original)
});
