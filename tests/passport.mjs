import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const {transformationPassport:project,passportCard:card,passportMonths:months}=runInNewContext(
 ['retention','routine','passport'].map(name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8')).join('\n')+'\n;({transformationPassport,passportCard,passportMonths})',{});
const day='2026-01-31',n='a'.repeat(32),b='b'.repeat(32),initial={bk_book01_title:'Privado',bk_book02_title:'Otro libro'};
const rec=(level,date=day)=>JSON.stringify({date,action:'Privado',outcome:'Secreto',level});
test('Ningún logro por abrir la herramienta o preparar una sesión',()=>{
 const state={...initial,bk_book01_action:'plan',bk_book01_sessionDraft:JSON.stringify({day,ms:60000}),['bk_book01_when_'+n]:day,['bk_book01_note_'+n]:' ',['bk_book01_use_'+n]:rec('part'),['bk_book02_use_'+n]:rec('no')};
 const r=project(state,day);
 assert.equal(r.events.length,0);assert.equal(card(r,0),null);
});
test('Resultados privados con fecha, filtro y tarjeta sin datos libres',()=>{
 const state={...initial,['bk_book01_use_'+n]:rec('yes'),['bk_book01_use_'+b]:rec('yes','2026-02-01'),['bk_book02_use_'+b]:rec('yes','2025-02-29'),['bk_book02_session_'+n]:JSON.stringify({day,ms:1500}),bk_book03_title:'Archivado',bk_book03_state:'Archivado',['bk_book03_use_'+n]:rec('yes')};
 const r=project(Object.freeze(state),day);
 assert.equal(r.events.length,2);assert.equal(r.totals.use,1);assert.equal(r.totals.read,1);
 assert.equal(project(state,day,'book02').totals.use,0);
 assert.equal(project(state,day,'book01').events[0].body,'Secreto');
 const output=card(r,r.stamps.findIndex(s=>s.kind==='use'));
 assert.equal(output.month,'2026-01');assert.equal(output.count,1);
 assert.doesNotMatch(JSON.stringify(output),/Secreto|Privado|book01|Otro libro/);
});
test('Recuerdo diferido por tarjeta y día, incluidos los cambios de año',()=>{
 const state={...initial,['bk_book01_ask_'+n]:'¿Qué?', ['bk_book01_base_'+n]:'2025-12-01',
 ['bk_book01_ret_'+n]:JSON.stringify([['2025-12-01','pass'],['2025-12-08','again'],['2025-12-08','pass'],['2025-12-10','pass'],['2025-12-12','pass'],['2026-01-01','claro'],['2026-02-01','pass']]),
 ['bk_book01_explain_'+n+'_20260101']:JSON.stringify({level:'claro',answer:'Privado'})};
 const r=project(state,day);
 assert.equal(r.totals.recall,3);assert.equal(r.totals.clear,1);
 assert.equal(r.stamps.filter(s=>s.kind==='recall'&&s.date).length,2);
 const chart=months(r.events,day,'recall',0);
 assert.equal(chart[4].join(','),'2025-12,2');assert.equal(chart[5].join(','),'2026-01,1');
 assert.equal(months(r.events,day,'recall',-6)[5][0],'2025-07');
});
test('El reto requiere siete apuntes distintos ordenados y nunca certifica aplicación',()=>{
 const state={...initial},refs=[];
 for(let i=1;i<=7;i++){const ref=String(i).repeat(32);refs.push(ref);state['bk_book01_note_'+ref]='Nota';state['bk_book01_when_'+ref]='2026-01-0'+i}
 state.bk_book01_ideaWeek=JSON.stringify({refs,day:'2026-01-07'});
 const r=project(state,day);assert.equal(r.totals.week,1);assert.equal(r.totals.note,7);assert.equal(r.totals.use,0);
 state['bk_book01_when_'+refs[0]]='2026-01-02';assert.equal(project(state,day).totals.week,0);
 state['bk_book01_note_'+refs[0]]='';assert.equal(project(state,day).totals.note,6);
});

test('El balance no revela títulos ni texto privado',()=>{
 const state={...initial,['bk_book01_use_'+n]:rec('yes'),['bk_book01_note_'+b]:'Secreto',['bk_book01_when_'+b]:day};
 const r=project(state,day);
 const balance=card(r,r.stamps.length);
 assert.equal(balance.line,'1 aplicación  ·  1 apunte');
 assert.doesNotMatch(JSON.stringify(balance),/Secreto|Privado|book01|Otro libro/);
});
