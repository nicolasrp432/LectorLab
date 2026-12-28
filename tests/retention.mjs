import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {validState} from '../worker/student.js';
const source=name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8');
const code=source('retention'),report=runInNewContext(code+'\nretentionReport');
const id='book01',n='a'.repeat(32),pre='bk_book01_',today='2026-12-28';
const initial=()=>({bk_book01_title:'Uno',[pre+'ask_'+n]:'¿Qué ocurre?',[pre+'answer_'+n]:'Ejemplo'});
const read=s=>JSON.parse(JSON.stringify(report(s,today)));
test('No date inferred from import, deadlines, reading progress or a first success',()=>{
 const state={...initial(),bk_book01_progress:'1',[pre+'due_'+n]:'2026-04-04'};
 assert.equal(read(state)[0].recall.length,0);
 state[pre+'log_'+n]='2026-04-10 · Recordado · respuesta\n';
 assert.equal(read(state)[0].recall.length,0)
});
test('First scored attempt per elapsed window, late practice, leap day, duplicate and invalid dates',()=>{
 const s=initial();
 s[pre+'base_'+n]='2024-02-28';
 s[pre+'log_'+n]=[
  '2024-02-28 · Recordado · inicial','2024-02-29 · Practicar mañana · difícil',
  '2024-02-29 · Recordado · otra vez','2024-03-01 · Recordado · repetición',
  '2024-03-02 · Tutor · Idea clara · ejemplo','2024-03-09 · Tutor · Falta un matiz · ejemplo',
  '2024-04-01 · Tutor · Reforzar · ejemplo','2024-02-31 · Recordado · error',
  '2030-01-01 · Recordado · futuro','2024-05-28 · Recordado · tres meses'
 ].join('\n');
 assert.deepEqual(read(s)[0].recall.map(r=>[r.band,r.ok,r.ai]),[[1,false,false],[3,true,true],[7,false,true],[30,false,true],[90,true,false]])
});
test('Keep books independent, exclude retired books and deleted questions',()=>{
 const s={...initial(),bk_book02_title:'Dos',bk_book03_title:'Tres',bk_book03_state:'Archivado',[pre+'base_'+n]:'2026-01-01',[pre+'ret_'+n]:'[["2026-04-01","pass"]]'};
 assert.deepEqual(read(s).map(b=>b.recall.length),[0,1]);
 delete s[pre+'ask_'+n];assert.deepEqual(read(s).map(b=>b.recall.length),[0,0])
});
test('Tutor only counts a matching, unaided, assessable explanation. No credit for a plan or ambiguous outcome',()=>{
 const s=initial(),c=pre+'coach20261210_';
 s[c+'bridge']='Lo   explico';s[c+'done']=n;s[c+'trial']='Aplicarlo';s[c+'outcome']='No lo hice';
 for(const [level,aided,answer,expected] of [['claro',true,'Lo explico',0],['incierto',false,'Lo explico',0],['claro',false,'Editada',0],['claro',false,'Lo explico',1]]){
  s[c+'ai1']=JSON.stringify({level,aided,answer});
  assert.equal(read(s)[0].explain.length,expected)
 }
 assert.equal(read(s)[0].apply.length,0);
 assert.equal(read(s)[0].plans.length,1);
 s[c+'used']='no';s[c+'usedOn']=today;
 assert.equal(read(s)[0].apply[0].ok,false);assert.equal(read(s)[0].plans.length,0)
});
function session(data,day=today){
 const events=[],elements={},modal={querySelector:()=>({})};
 const ui=k=>elements[k]??={value:'0',scrollIntoView(){},focus(){}};
 const date=(v,d=0)=>new Date(Date.parse(v+'T00:00:00Z')+d*86400000);
 const ctx={data,window:{lectorAccount:{tutor(){assert.fail('automatic tutor call')}}},save(){},guard:()=>true,fmt:i=>String(i).padStart(2,'0'),location:{hash:''},crypto,scrollTo(){},
  document:{body:{append(){}},createElement:()=>modal,addEventListener:(k,fn)=>{if(k==='click')events.push(fn)},querySelectorAll:()=>[],querySelector:()=>null},
  E:s=>String(s),$:ui,today:()=>day,clock:t=>t.toISOString().slice(0,10),date};
 runInNewContext([code,source('coach'),source('library'),'readingLibrary({today,date,clock,icon:()=>"",show(){}})'].join('\n'),ctx);
 const panel=ctx.window.retentionPanel;
 const click=dataset=>events.forEach(fn=>fn({target:{closest:()=>({dataset})}}));
 const submit=async args=>{
  ctx.FormData=class{constructor(){return Object.entries(args)}};
  await modal.querySelectorForm.onsubmit({currentTarget:modal,preventDefault(){}})
 };
 modal.querySelectorForm={};
 modal.querySelector=k=>k==='form'?modal.querySelectorForm:ui(k);
 modal.close=()=>{};modal.showModal=()=>{};
 return {click,ui,panel,submit}
}
test('Real library actions from a migrated card through day 90, round-trip storage, no tutor call',()=>{
 let s={...initial(),[pre+'due_'+n]:'2026-01-01'};
 for(const day of ['01-01','01-02','01-04','01-08','01-31','04-01']){
  assert.equal(s[pre+'due_'+n],'2026-'+day);
  const {click,ui,panel}=session(s,'2026-'+day);
  ui('answerTry').value='Mi intento\n2026-03-01 · Recordado · texto libre';
  click({lib:'try',id:id+':'+n});click({lib:'pass'});panel.draw();
  assert.ok(validState(s));s=JSON.parse(JSON.stringify(s))
 }
 assert.deepEqual(read(s)[0].recall.map(r=>r.age),[1,3,7,30,90]);
 assert.equal(s[pre+'due_'+n],'')
});
test('Free comparison and application write evidence, leave an upcoming review intact, support reopening',async()=>{
 const s={...initial(),[pre+'due_'+n]:'2027-01-04',bk_book01_action:'Hacer un dibujo'};
 const {click,submit,panel,ui}=session(s);
 panel.draw();click({ret:'pick',ref:id});click({ret:'explain'});
 await submit({choice:'0',answer:'Una idea explicada con mi ejemplo'});
 assert.equal(read(s)[0].explain.length,0);
 await submit({level:'parcial'});
 assert.equal(read(s)[0].explain[0].ok,false);
 assert.equal(s[pre+'due_'+n],'2027-01-04');
 click({ret:'apply'});await submit({plan:'0',action:s.bk_book01_action,outcome:'Dibujé una pera',level:'yes'});
 assert.ok(validState(s));assert.equal(read(s)[0].apply[0].ok,true);assert.equal(read(s)[0].plans.length,0);
 assert.match(ui('perBook').innerHTML,/Dibujé una pera/);
 const copy=session(JSON.parse(JSON.stringify(s)));copy.panel.draw();
 assert.match(copy.ui('perBook').innerHTML,/1 de 1 acciones realizadas/);
 assert.match(copy.ui('perBook').innerHTML,/0 de 1 explicaciones claras/)
});
test('Imported checklists preserve the original and only confirmed tasks enter the denominator',async()=>{
 const original='- [ ] Preparar un resumen\n- [x] Preguntar por un ejemplo';
 const s={...initial(),bk_book01_action:original};
 assert.deepEqual(read(s)[0].plans.map(p=>p.action),['Preparar un resumen','Preguntar por un ejemplo']);
 const {click,submit}=session(s);
 click({ret:'pick',ref:id});click({ret:'apply',ref:'1'});
 await submit({plan:'1',action:'Preguntar por un ejemplo',outcome:'Me dieron uno',level:'yes'});
 assert.equal(s.bk_book01_action,original);
 assert.equal(read(s)[0].apply.length,1);assert.equal(read(s)[0].plans[0].action,'Preparar un resumen');
 assert.equal(read(s)[0].plans.length,1)
});
test('The next review takes priority over an unrelated reading focus',()=>{
 const s={...initial(),bk_book02_title:'Otro',focusBook:'book02',[pre+'due_'+n]:'2026-12-29'};
 const {ui,panel}=session(s);panel.draw();
 assert.match(ui('perBook').innerHTML,/data-ref="book01"[^>]*>Ver progreso del libro/)
});
