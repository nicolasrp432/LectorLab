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
 const check={email,ref,state:'paid',expires:Math.floor(Date.now()/1000)+86400};
 const cfg={live:true,offer:{films:kind!=='libro'},kind};
 await indexCourse(env,cfg,check,id);
 const options={configuration:()=>cfg,verify:async(e,c,i)=>{assert.equal(i,id);return check},
  academyReady:async()=>true,academyAccess:async()=>({check,films:cfg.offer.films||!!check.offer?.videoPass}),filmsReady,serveLesson,headers:{'Cache-Control':'private, no-store'},
  json:(v,status=200)=>Response.json(v,{status}),authenticate:(b,s)=>authentic(b,s,pub)};
 const send=(url,opts)=>courseRoute(new Request(url,opts),env,new URL(url).pathname.replace('/api/pack/',''),options);
 const ask=(input,who=email)=>courseRequest(who,input,secret,send);
 const get=(day,ext,pass,o=origin)=>send(site+'/api/pack/academia/video/'+day+'.'+ext+'?pass='+pass,{headers:{origin:o,Range:'bytes=2-5'}});
 return {check,ask,get,kv,send,env,options}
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
test('Legacy book has no course. Account and shop see the same lesson, stale devices cannot overwrite it',async()=>{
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
 const preview=quickView({reader:'test',done1:true,n1_1:'private'},'2026-02-20',{minutes:()=>0,goal:()=>15,due:['2026-02-20'],returns:[{day:'2026-02-20',cue:'private',title:'private'}]},
  (d,i)=>new Date(Date.parse(d)+86400000*i).toISOString().slice(0,10),{available:true,items:{2:{practice:true}}});
 assert.equal(preview.calendar.length,28);assert.equal(preview.calendar[19].review,true);
 assert.equal(preview.calendar[19].planned,true);assert.equal(preview.returnToday,true);assert.equal(preview.calendar[18].planned,false);
 assert.deepEqual(preview.done,[1,2]);assert.ok(!JSON.stringify(preview).includes('private'))
});

test('Private trial plays all 23, independent of Stripe and KV. Web handoff is one-use and progress goes both ways',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-12-30T12:00Z')});
 const {env,send,get,options,kv}=await fixture('libro');
 kv.clear();
 options.verify=options.academyAccess=options.configuration=options.academyReady=()=>assert.fail('commerce called');
 const ref='c'.repeat(64);
 const trial=(input,who=ref)=>courseRequest('tester@example.invalid',input,secret,send,who);
 const page=site+'/api/pack/academia/ensayo/';
 assert.equal((await send(page+'clase/1.mp4')).status,403);
 assert.equal((await send(page+'avance')).status,403);
 assert.equal((await trial({op:'state'})).trial,true);
 assert.equal((await trial({op:'state'},'e'.repeat(64))).available,false);
 assert.equal((await trial({op:'play',day:23})).error,'invalid');
 const entry=async(ticket,from=origin)=>send(page+'entrar',{method:'POST',headers:{origin:from},body:new URLSearchParams(ticket)});
 const ticket=await trial({op:'screen'});
 assert.equal((await entry(ticket,'https://different.invalid')).status,403);
 assert.equal((await entry({...ticket,body:ticket.body+' '})).status,403);
 const accepted=await entry(ticket);
 assert.equal(accepted.status,303);
 assert.equal((await entry(ticket)).status,403);
 const header=accepted.headers.get('set-cookie');
 assert.ok(header.includes('HttpOnly')&&header.includes('Secure'));
 const cookie=header.split(';')[0];
 const web=(path='',options={})=>send(page+path,{...options,headers:{cookie,...options.headers}});
 assert.match(await (await web()).text(),/ensayo\.js/);
 for(const day of ids){
  const {pass}=await trial({op:'play',day});
  for(const ext of ['jpg','vtt','mp4']){
   assert.equal((await get(day,ext,pass)).status,206);
   const part=await web('clase/'+day+'.'+ext,{headers:{Range:'bytes=0-4'}});
   assert.equal(part.status,206);assert.equal(await part.text(),'01234')
  }
 }
 const change={day:0,revision:0,seconds:28.2,duration:154,ended:false};
 const firstSave=await trial({op:'save',change});
 assert.equal(firstSave.trial,true);
 assert.equal(firstSave.items[0].seconds,Math.floor(change.seconds));
 assert.equal((await (await web('avance')).json()).items[0].seconds,28);
 const save=(revision,from=site)=>web('avance',{method:'POST',headers:{'content-type':'application/json',origin:from},body:JSON.stringify({...change,seconds:59,revision})});
 assert.equal((await save(1,origin)).status,403);
 assert.equal((await save(0)).status,409);
 assert.equal((await save(1)).status,200);
 assert.equal((await trial({op:'state'})).items[0].seconds,59);
 const media=await trial({op:'play',day:0});
 assert.equal(media.trial,true);assert.equal(media.items[0].seconds,59);
 assert.equal((await get(1,'mp4',media.pass)).status,403);
 assert.equal((await web('salir',{method:'POST',headers:{origin:site}})).status,303);
 assert.equal((await web('clase/0.mp4')).status,403);
 env.COURSE_TRIAL_OFF='1';
 assert.equal((await get(0,'mp4',media.pass)).status,403);
 assert.equal((await trial({op:'state'})).available,false);
 assert.equal(kv.size,0);
 delete env.COURSE_TRIAL_OFF;
 t.mock.timers.tick(33*86400000);
 assert.equal((await trial({op:'state'})).available,false)
});

test('Legacy Worker save acknowledgement requires a verified trial readback at the same revision',async()=>{
 const {send}=await fixture('libro');
 const ref='c'.repeat(64);
 const old=async(url,opts)=>{
  const response=await send(url,opts);
  if(JSON.parse(opts.body).op!=='save')return response;
  const {trial,...watch}=await response.json();
  return Response.json(watch,{status:response.status})
 };
 const change={day:1,revision:0,seconds:23.5,duration:200,ended:false};
 const save=()=>courseRequest('tester@example.invalid',{op:'save',change},secret,old,ref);
 const result=await save();
 assert.equal(result.trial,true);
 assert.equal(result.items[1].seconds,23);
 assert.equal(result.conflict,false);
 assert.equal((await save()).conflict,true);
});

test('Reopening Ruta fetches the playhead saved by the other tab without losing expanded lessons',async()=>{
 const {readFileSync}=await import('node:fs'),{runInNewContext}=await import('node:vm');
 const video=seconds=>({available:true,trial:true,last:28,items:{28:{seconds,revision:seconds}}});
 const days=Array.from({length:21},(_,i)=>i+1).concat(28);
 const open=[{open:true},{open:false}];
 const root={querySelector:()=>true,querySelectorAll:()=>open,innerHTML:''};
 let calls=0;
 const ctx={window:{lectorAccount:{course:video(7),watching:async body=>{
  calls++;assert.equal(body.op,'state');return video(8)
 }},addEventListener(){}},document:{hidden:true,body:{dataset:{view:'course'}},addEventListener(){}},
 $:id=>id==='home'?root:null,E:String,lessons:days.map(day=>({day,title:'Día '+day})),days,data:{},modules:Array.from({length:7},()=>['Curso'])};
 const player=runInNewContext(readFileSync(new URL('../public/alumno/player.js',import.meta.url),'utf8')+'\ncoursePlayer()',ctx);
 assert.match(player.catalog(),/Continuar en 0:07/);
 await Promise.all([player.refreshCatalog(),player.refreshCatalog()]);
 assert.equal(calls,1);assert.match(root.innerHTML,/Continuar en 0:08/);
 assert.equal(open[0].open,true);assert.equal(open[1].open,false)
});
test('Written pack opens only the private workspace, for the verified buyer and the paid term',async()=>{
 const {ask,check,kv}=await fixture('libro');
 const state=await ask({op:'state'},' READER@example.org ');
 assert.deepEqual(state,{available:false,written:true,expires:check.expires});
 assert.equal(quickView({},'2026-12-31',{minutes:()=>0,goal:()=>15,due:[]},d=>d,state).video,null);
 assert.ok(!JSON.stringify([...kv]).includes(check.email));
 for(const op of ['play','save'])assert.deepEqual(await ask({op,day:1}),{available:false});
 assert.deepEqual(await ask({op:'state'},'other@example.org'),{available:false});
 check.state='blocked';assert.deepEqual(await ask({op:'state'}),{available:false});
 check.state='paid';check.expires=1;assert.deepEqual(await ask({op:'state'}),{available:false});
});

test('Annual pack: signed playback for 30-day access only; no cross-account or expired reuse',async()=>{
 const {ask,check,get}=await fixture('libro');
 check.offer={videoPass:true};
 assert.equal((await ask({op:'state'})).available,true);
 assert.equal((await ask({op:'play',day:1},'other@example.org')).available,false);
 const {pass}=await ask({op:'play',day:1});
 assert.equal((await get(1,'mp4',pass)).status,206);
 check.expires=1;
 assert.equal((await get(1,'mp4',pass)).status,403);
 assert.equal((await ask({op:'state'})).available,false);
});
