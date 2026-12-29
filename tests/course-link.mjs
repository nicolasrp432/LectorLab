import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,createHash} from 'node:crypto';
import {courseRequest,quickView} from '../scripts/academy-pilot/course.js';
import {courseRoute,indexCourse,updateWatch,authentic} from '../worker/course.js';
import {serveLesson,filmsReady,filmKey,filmRelease} from '../worker/lessons.js';
import {StudentState} from '../worker/student-state.js';
const key=generateKeyPairSync('ed25519');
const secret=key.privateKey.export({format:'der',type:'pkcs8'}).toString('base64');
const pub=key.publicKey.export({format:'der',type:'spki'}).toString('base64');
const origin='https://lectorlab-aula-piloto.vercel.app',site='https://lectorlab.space';
const ids=[0,...Array.from({length:21},(_,i)=>i+1),28];
async function fixture(kind='curso'){
 const kv=new Map(),storage=new Map(),media=new Map([[filmRelease,'ok']]);
 const state=new StudentState({storage:{transaction:handler=>handler({get:k=>storage.get(k),put:(k,v)=>storage.set(k,v)})}});
 for(const d of ids)for(const ext of ['mp4','jpg','vtt'])media.set(filmKey(d,ext),Buffer.from('0123456789'));
 const env={PACKS:{get:k=>kv.get(k),put:(k,v)=>kv.set(k,v)},STUDENT_STATE:{idFromName:s=>s,get:()=>({fetch:(url,opts)=>state.fetch(new Request(url,opts))})},
 LESSONS:{head:async k=>media.has(k)?{size:media.get(k).length}:null,get:async(k,o)=>({body:o?.range?media.get(k).subarray(o.range.offset,o.range.offset+o.range.length):media.get(k)})}};
 const id='cs_live_testonly',email='reader@example.org',ref=createHash('sha256').update(id).digest('hex');
 const check={email,ref,state:'paid'};
 const cfg={live:true,offer:{films:kind!=='libro'},kind};
 await indexCourse(env,cfg,check,id);
 const options={configuration:()=>cfg,verify:async(e,c,i)=>{assert.equal(i,id);return check},
  academyReady:async()=>true,academyAccess:async()=>({check}),filmsReady,serveLesson,headers:{'Cache-Control':'private, no-store'},
  json:(v,status=200)=>Response.json(v,{status}),authenticate:(b,s)=>authentic(b,s,pub)};
 const send=(url,opts)=>courseRoute(new Request(url,opts),env,new URL(url).pathname.replace('/api/pack/',''),options);
 const ask=(input,who=email)=>courseRequest(who,input,secret,send);
 const get=(day,ext,pass,o=origin)=>send(site+'/api/pack/academia/video/'+day+'.'+ext+'?pass='+pass,{headers:{origin:o,Range:'bytes=2-5'}});
 return {check,ask,get,kv,send}
}
test('Both offers, 23 titles, private cover, Spanish captions, byte ranges, immediate revocation',async()=>{
 for(const kind of ['curso','completo']){
  const {check,ask,get,kv}=await fixture(kind);
  assert.equal((await ask({op:'state'},'another@example.org')).available,false);
  assert.ok(!JSON.stringify([...kv]).includes(check.email));
  for(const day of ids){
   const {pass}=await ask({op:'play',day},' READER@example.org ');
   assert.ok(pass);
   for(const ext of ['jpg','mp4','vtt']){
    const r=await get(day,ext,pass);
    assert.equal(r.status,206);assert.equal(r.headers.get('access-control-allow-origin'),origin);
    assert.equal(r.headers.get('Content-Range'),'bytes 2-5/10');assert.equal(await r.text(),'2345')
   }
  }
  const {pass}=await ask({op:'play',day:1});
  assert.equal((await get(2,'mp4',pass)).status,403);
  assert.equal((await get(1,'mp4',pass,'https://example.org')).status,403);
  check.state='blocked';
  assert.equal((await get(1,'mp4',pass)).status,403);
  assert.equal((await ask({op:'play',day:1})).available,false);
 }
});
test('Book has no course. Account and shop see the same lesson, stale devices cannot overwrite it',async()=>{
 assert.equal((await (await fixture('libro')).ask({op:'state'})).available,false);
 const {ask,send}=await fixture();
 const change={revision:0,day:1,seconds:29,duration:200,ended:false};
 const result=await ask({op:'save',change});
 assert.equal(result.items[1].seconds,29);
 const page=site+'/api/pack/academia/avance';
 const saved=await (await send(page,{})).json();
 assert.equal(saved.items[1].seconds,29);
 const req={method:'POST',headers:{origin:site,'content-type':'application/json'},body:JSON.stringify({day:1,revision:1,practice:true})};
 assert.equal((await send(page,req)).status,200);
 const stale=await ask({op:'save',change});assert.equal(stale.conflict,true);
 assert.equal(stale.items[1].practice,true);
 assert.equal(stale.items[1].ended,false);
 const end=await ask({op:'save',change:{...change,revision:2,seconds:200,ended:true}});
 assert.equal(end.items[1].ended,true);assert.equal(end.items[1].practice,true);
 assert.equal(updateWatch(end,{day:22,revision:0,practice:true}),null)
});
test('Preview discloses only calendar counts and course milestones',()=>{
 const preview=quickView({reader:'test',done1:true,n1_1:'private'},'2026-02-20',{minutes:()=>0,goal:()=>15,due:['2026-02-20']},
  (d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10),{available:true,items:{2:{practice:true}}});
 assert.equal(preview.calendar.length,28);assert.equal(preview.calendar[19].review,true);
 assert.deepEqual(preview.done,[1,2]);assert.ok(!JSON.stringify(preview).includes('private'))
});
