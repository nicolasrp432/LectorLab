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
