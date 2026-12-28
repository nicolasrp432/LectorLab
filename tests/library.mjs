import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {validState} from '../worker/student.js';
import {appOwner,origin} from '../scripts/academy-pilot/identity.js';
const source=await readFile(new URL('../public/alumno/library.js',import.meta.url),'utf8');

test('login checks a confirmed user with the identity server, rejects anonymous users and malformed tokens',async()=>{
 const auth='Bearer '+('a'.repeat(36)),uid=crypto.randomUUID();
 const ask=user=>async(url,params)=>{
  assert.equal(url,origin+'/auth/v1/user');assert.equal(params.headers.authorization,auth);
  return Response.json(user)
 };
 assert.equal(await appOwner('bad','key',()=>assert.fail()),null);
 assert.equal(await appOwner(auth,'key',ask({id:uid})),null);
 assert.equal(await appOwner(auth,'key',ask({id:uid,is_anonymous:true,email_confirmed_at:'today'})),null);
 assert.equal(await appOwner(auth,'key',ask({id:uid,email_confirmed_at:'today'})),uid);
 assert.equal(await appOwner(auth,'key',()=>Response.json({},{status:401})),null);
 await assert.rejects(appOwner(auth,'key',()=>Response.json({},{status:503})));
});

const trainer=await readFile(new URL('../public/alumno/coach.js',import.meta.url),'utf8');
function model(data={},account=null,day='2026-12-27'){
 const events={},ui={},ctx={window:{lectorAccount:account},data,sessionStorage:{getItem:()=>null},location:{hash:''},crypto,TextEncoder,
  document:{addEventListener:(k,fn)=>{const prev=events[k];events[k]=prev?e=>{prev(e);fn(e)}:fn},createElement:()=>({}),body:{append(){}},querySelector:()=>null,querySelectorAll:()=>[]},
  $:k=>ui[k]??={},E:s=>String(s??''),slot:null,save(){},guard:()=>true,confirm:()=>true,
  scrollTo(){},clock:t=>t.toISOString().slice(0,10),today:()=>day,date:(v,n=0)=>{if(!v)return null;const t=new Date(v+'T12:00:00');t.setDate(t.getDate()+n);return t},
  fmt:x=>String(x).padStart(2,'0')
 };
 runInNewContext(trainer+'\n'+source+';this.lib=readingLibrary({today,date,clock,show(){},icon:()=>"",repaint(){}})',ctx);
 const click=(lib,id='')=>events.click({target:{closest:()=>({dataset:{lib,id}})}});
 return {ctx,events,ui,click,lib:ctx.lib}
}
test('legacy book migrates once and imports reject malformed keys and oversized payloads',async()=>{
 const state={reading:'El viaje',question:'¿Dónde?'};
 const {lib}=model(state);
 await lib.start();await lib.start();
 assert.equal(state.bk_legacy01_title,'El viaje');
 assert.equal(state.bk_legacy01_question,'¿Dónde?');
 assert.equal(validState(state),true);assert.equal(validState({...state,role:'admin'}),false);
 assert.equal(validState({...state,bk_legacy01_summary:'x'.repeat(650000)}),false)
});
test('review cards are independent and an unsuccessful attempt returns tomorrow',()=>{
 const token='c'.repeat(32),state={bk_book01_title:'Uno',bk_book02_title:'Dos'};
 for(const id of ['book01','book02']){
  state['bk_'+id+'_ask_'+token]='¿Qué aprendí?';state['bk_'+id+'_due_'+token]='2026-12-27';
 }
 const {lib,click,ui}=model(state);
 assert.equal(lib.schedule().length,2);
 ui.answerTry={value:'Respuesta'};click('try','book01:'+token);click('again');
 assert.equal(state['bk_book01_due_'+token],'2026-12-28');
 assert.equal(state['bk_book02_due_'+token],'2026-12-27');
 click('try','book02:'+token);click('pass');
 assert.equal(state['bk_book02_due_'+token],'2026-12-29');
 assert.equal(validState(state),true);
 state.bk_book01_state='Archivado';assert.equal(lib.schedule().length,1)
});
test('app imports progress, then preserves unshared changes when the remote book changes',async()=>{
 const state={},row={id:'remote1',title:'Libro',author:'A',progress:0.2};
 const {lib}=model(state,{uid:'user',name:'Ana',list:async()=>[row]});
 await lib.start();await lib.pull(true);
 const k=Object.keys(state).find(k=>k.endsWith('_title')).slice(0,-5);
 assert.equal(state.reader,'Ana');assert.equal(state[k+'remote'],row.id);
 state[k+'total']='200';state[k+'summary']='Reflexión privada';row.progress=.55;
 await lib.pull(true);assert.equal(state[k+'page'],'110');
 state[k+'progress']='0.7';row.progress=.8;
 await lib.pull(true);assert.equal(state[k+'progress'],'0.7');
 assert.equal(state[k+'summary'],'Reflexión privada');assert.equal(validState(state),true)
});
test('only opt-in manual book changes send progress, without text, answers or notes',async()=>{
 const row={id:'remote1',title:'Libro',author:'A',progress:.2},state={};let write;
 const {lib,click,events}=model(state,{uid:'user',name:'Ana',list:async()=>[row],write:async(id,change,previous)=>{
  write={id,change,previous};return {...row,...change}
 }});
 await lib.start();await lib.pull(true);
 const k=Object.keys(state).find(k=>k.endsWith('_title')).slice(0,-5);
 state[k+'summary']='Privado';state[k+'total']='300';state[k+'progress']='0.5';
 click('open',k.split('_')[1]);const event={target:{dataset:{key:k+'page'}}};
 events.change(event);assert.equal(write,undefined);
 state[k+'auto']=true;events.change(event);await new Promise(r=>setImmediate(r));
 assert.equal(write.id,row.id);assert.equal(JSON.stringify(write.change),'{"progress":0.5}');
 assert.equal(write.previous.progress,.2);assert.equal(validState(state),true);
});


const transfer=await readFile(new URL('../public/alumno/transfer.js',import.meta.url),'utf8');
const importer=runInNewContext(transfer+';planImport',{crypto,TextEncoder});
const sourceDoc={format:'lectorlab.books.v1',books:[
 {id:'a'.repeat(32),title:'Una prueba',author:'N.',total:100,page:23,state:'Leyendo',note:'Nota de estudio',questions:[['Pregunta','Respuesta']]},
 {id:'b'.repeat(32),title:'Ensayo',author:'M.',page:15,state:'Leyendo',note:'Apunte',questions:[]}
]};
const dateOf=offset=>'2026-12-'+(28+offset);
test('book transfer is private, additive, scoped to owner and repeatable',async()=>{
 const base={done7:true,n7_1:'original'};
 const first=await importer(sourceDoc,base,[],'alice',dateOf);
 assert.equal(first.add.length,2);
 assert.equal(first.add[0].progress,.23);
 assert.equal(first.questions,1);
 assert.equal(validState(first.state),true);
 assert.equal(Object.keys(first.state).filter(k=>k.includes('_note_')).length,2);
 assert.equal(JSON.stringify(first.add).includes('Nota de estudio'),false);
 assert.equal(first.state.n7_1,base.n7_1);
 const second=await importer(sourceDoc,first.state,first.add,'alice',dateOf);
 assert.equal(second.add.length,0);assert.equal(second.questions,0);
 assert.deepEqual(second.state,first.state);
 assert.notEqual((await importer(sourceDoc,base,[],'bob',dateOf)).add[0].id,first.add[0].id);
 assert.equal(Object.keys(base).length,2);
});
test('remote progress and preexisting notes win, interruption after insert is recoverable',async()=>{
 const old={bk_legacy01_title:'Una prueba',bk_legacy01_summary:'Resumen personal',bk_legacy01_author:'N.'};
 const remote=[{id:'one',title:'Una prueba',author:'N.',progress:.65}];
 const first=await importer(sourceDoc,old,remote,'person',dateOf);
 assert.equal(first.add.length,1);
 assert.equal(first.state.bk_legacy01_summary,old.bk_legacy01_summary);
 assert.equal(first.state.bk_legacy01_page,'65');
 const retry=await importer(sourceDoc,old,remote.concat(first.add),'person',dateOf);
 assert.equal(retry.add.length,0);assert.equal(retry.state.bk_legacy01_remote,'one');
 assert.equal(retry.state.bk_legacy01_summary,'Resumen personal');
});
test('anonymous import, author ambiguity and invalid pagination never overwrite an existing book',async()=>{
 const old={bk_legacy01_title:'Una prueba',bk_legacy01_author:'Otra persona'};
 await assert.rejects(importer(sourceDoc,{},[],null,dateOf));
 await assert.rejects(importer(sourceDoc,old,[],'a',dateOf));
 const invalid=structuredClone(sourceDoc);invalid.books[0].page=101;
 await assert.rejects(importer(invalid,{},[],'a',dateOf));
 assert.equal(Object.keys(old).length,2)
});

test('only non-archived material enables free practice and comparisons',()=>{
 const state={bk_book01_title:'Uno',bk_book02_title:'Dos',bk_book02_state:'Archivado'};
 const {lib}=model(state);
 assert.doesNotMatch(lib.render(),/data-lib="cards"/);
 state.bk_book01_summary='Recordar con ejemplos';
 state.bk_book02_summary='Explicar con ejemplos';
 assert.match(lib.render(),/data-lib="cards"/);
 assert.doesNotMatch(lib.render(),/data-lib="compare"/);
 state.bk_book02_state='Terminado';
 assert.match(lib.render(),/data-lib="compare"/)
});

test('activity sums local calendar days and keeps zero days visible',async()=>{
 const code=await readFile(new URL('../public/alumno/studio.js',import.meta.url),'utf8');
 const training={lastElementChild:{}},ui={training,activeDays:{},body:{}};
 const now=Date.now(),before=new Date();before.setDate(before.getDate()-12);
 const ctx={window:{lectorAccount:{uid:'demo',stats:async()=>({profile:{xp:150,level:2},times:[now,now,before.getTime()]})}},
  data:{done1:true},days:[1,2],books:[],modules:[],valid:()=>false,score:()=>'—',dashboard(){},E:String,$:k=>ui[k]};
 runInNewContext(code,ctx);
 ctx.window.showProgress();
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(training.innerHTML,/150/);
 assert.match(training.lastElementChild.innerHTML,/2 ejercicios/);
 assert.match(training.lastElementChild.innerHTML,/0 ejercicios/);
 assert.equal(ui.activeDays.textContent,'1');
 training.lastElementChild.onclick({target:{closest:()=>({dataset:{period:'30'}})}});
 assert.equal(ui.activeDays.textContent,'2');
 assert.match(training.lastElementChild.innerHTML,/3 ejercicios/);
 assert.match(ui.body.innerHTML,/1 de 2/);
});


test('coach prioritizes due cards, resumes, grades once and stores a real-life outcome on the original note',()=>{
 const token='c'.repeat(32),pre='bk_book01_',key=pre+'coach20261227_';
 const state={bk_book01_title:'Uno',bk_book01_take:'Crear hábitos pequeños',bk_book02_title:'Dos',bk_book02_summary:'Los hábitos duran',bk_book02_state:'Terminado',
  [pre+'ask_'+token]:'¿Cómo empezar?',[pre+'answer_'+token]:'Un paso',[pre+'due_'+token]:'2026-12-22'};
 const {lib,ui}=model(state);
 const before=JSON.stringify(state);
 assert.match(lib.coach.render(),/Repaso programado/);
 assert.equal(JSON.stringify(state),before);
 ui.coachAnswer={hidden:true,scrollIntoView(){}};
 lib.coach.act('pass');
 assert.equal(state[key+'mark'],undefined);
 lib.coach.act('reveal');lib.coach.act('pass');lib.coach.act('pass');
 assert.equal(state[pre+'step_'+token],'1');
 assert.equal(state[pre+'due_'+token],'2026-12-29');
 const next=model(state).lib.coach;
 assert.match(next.render(),/hábitos/);
 state[key+'bridge']='Combinar una señal con una tarea';next.act('link');
 assert.match(next.render(),/Experimento/);
 state[key+'trial']='Leer una página al desayunar';next.act('finish');next.act('finish');
 assert.equal(Object.keys(state).filter(k=>k.includes('_note_')).length,1);
 const later=model(state,null,'2026-12-28');
 assert.match(later.lib.coach.render(),/¿Qué pasó/);
 later.ui.outcome={value:'Leí dos páginas'};later.lib.coach.act('outcome');
 assert.match(state[pre+'note_'+state[key+'done']],/Leí dos páginas/);
 assert.equal(validState(state),true);
 assert.equal(later.lib.coach.history().length,1)
});

test('practice creates one reminder when recall fails and ignores archived material',()=>{
 const state={bk_book01_title:'Uno',bk_book01_summary:'Una palanca',bk_book02_title:'Dos',bk_book02_state:'Archivado',bk_book02_take:'otra'};
 const {lib,ui}=model(state);
 assert.match(lib.coach.render(),/Práctica libre/);
 ui.coachAnswer={hidden:false};lib.coach.act('again');lib.coach.act('again');
 assert.equal(lib.schedule().length,1);
 assert.equal(lib.schedule()[0].id,'book01');
 assert.ok(Object.entries(state).some(([k,v])=>k.includes('_due_')&&v==='2026-12-28'));
 assert.equal(validState(state),true)
});

test('embedded entry shell contains no private lesson content, and no new account inherits access',async()=>{
 const {parents,linkedSpace,portalShell}=await import('../scripts/academy-pilot/portal.js');
 assert.equal(parents.includes('https://lectorapp.space'),true);
 assert.equal(parents.includes('http://lectorapp.space'),false);
 assert.equal(linkedSpace({version:0,data:{}}),false);
 assert.equal(linkedSpace({version:3,data:{}}),true);
 const {shell,raw}=portalShell('<html><body><script>privateLecture()</script><script src="unused.js"></script></body></html>');
 assert.equal(raw,'privateLecture()');
 assert.doesNotMatch(shell,/privateLecture|unused/);
 assert.match(shell,/portal.js/)
});


const sampleState=()=>({
 bk_book01_title:'Uno',bk_book01_take:'Recordar sin pistas en días distintos fortalece el recuerdo.',
 bk_book01_coach20261227_recall:'Explicar lo que leo con mis propias palabras.'
});
const assess=level=>({level,feedback:'Explica el intervalo entre los intentos.',practice:'¿Qué ocurre si dejas pasar dos días?'});
test('tutor only sends on demand, coalesces double taps and reuses the synchronized review',async()=>{
 const state=sampleState(),requests=[];
 const account={tutor:async input=>{requests.push(input);return assess('parcial')}};
 const {lib,ctx}=model(state,account);
 ctx.document.body.dataset={view:'other'};
 assert.match(lib.coach.render(),/Revisar con IA/);
 assert.equal(requests.length,0);
 await Promise.all([lib.coach.act('review'),lib.coach.act('review')]);
 const second=model(state,account).lib.coach;
 assert.match(second.render(),/Repasar en 2 días/);
 await second.act('review');
 assert.equal(requests.length,1);
 assert.deepEqual(Object.keys(requests[0]).sort(),['answer','question','reference','stage']);
 assert.equal(second.history().length,0);
 second.act('adapt');
 assert.match(second.render(),/Relaciona una pista/);
 assert.equal(lib.schedule()[0].date.toISOString().slice(0,10),'2026-12-29');
 assert.equal(validState(state),true)
});
test('tutor preserves manual recall with insufficient context, revised text, a hint or an exhausted quota',async()=>{
 for(const mode of ['incierto','edit','hint','quota']){
  const state=sampleState();
  const {lib,ctx,ui}=model(state,{tutor:async()=>{if(mode==='quota')throw Error('quota');return assess(mode==='incierto'?mode:'claro')}});
  ctx.document.body.dataset={view:'other'};
  ui.coachAnswer={hidden:true,scrollIntoView(){}};
  lib.coach.render();
  if(mode==='hint')lib.coach.act('reveal');
  await lib.coach.act('review');
  if(mode==='edit')state.bk_book01_coach20261227_recall+=' He cambiado mi idea.';
  if(mode==='quota')assert.match(ui.tutorStatus.textContent,/cupo/);
  assert.doesNotMatch(lib.coach.render(),/data-coach="adapt"/);
  lib.coach.act('adapt');
  assert.equal(lib.schedule().length,0);
  lib.coach.act('reveal');lib.coach.act('again');
  assert.equal(lib.schedule().length,1)
 }
});
test('repeated recall widens intervals, partial transfer brings a focused question forward',async()=>{
 const state=sampleState(),token='d'.repeat(32);
 state['bk_book01_ask_'+token]='¿Para qué sirve recuperar la idea?';
 state['bk_book01_answer_'+token]=state.bk_book01_take;
 state['bk_book01_due_'+token]='2026-12-27';
 state['bk_book01_step_'+token]='2';
 const {lib,ctx}=model(state,{tutor:async q=>assess(q.stage==='recall'?'claro':'reforzar')});
 ctx.document.body.dataset={view:'other'};
 const c=lib.coach;
 c.render();await c.act('review');assert.match(c.render(),/Repasar en 30 días/);c.act('adapt');
 assert.equal(state['bk_book01_due_'+token],'2027-01-26');
 state.bk_book01_coach20261227_bridge='Encuentro una relación entre las ideas.';
 c.render();await c.act('review');c.act('link');
 assert.match(c.render(),/paso pequeño/);
 state.bk_book01_coach20261227_trial='Lo voy a probar por la tarde.';
 await c.act('review');c.act('finish');
 assert.equal(lib.schedule().length,2);
 assert.equal(state.bk_book01_coach20261227_planned,'2026-12-28');
 assert.equal(state['bk_book01_due_'+token],'2026-12-28');
 assert.match(c.render(),/Mi historial/);
 assert.equal(validState(state),true)
});
