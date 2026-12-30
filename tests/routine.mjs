import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {validState} from '../worker/student.js';
const code=['habit-core','retention','routine','coach','library'].map(k=>readFileSync(new URL('../public/alumno/'+k+'.js',import.meta.url),'utf8')).join('\n');
const api=runInNewContext(code+'\n;({readingPlans,readingTime,readingSessions,readingDuration})');
const day='2026-12-28',n='f'.repeat(32),pre='bk_book01_',m='e'.repeat(32);
const initial=()=>({bk_book01_title:'La práctica',bk_book01_total:'180',bk_book02_title:'Otro libro',bk_book02_state:'Leyendo',focusBook:'book02'});
const card=(s,when=day,token=n)=>{
 s[pre+'ask_'+token]='¿Cómo se aprende?';s[pre+'answer_'+token]='Con práctica';s[pre+'due_'+token]=when;
};
test('due failed idea beats later and stronger cards, never assigns an early or archived review',()=>{
 const s=initial();card(s);card(s,'2026-12-17',m);
 s[pre+'ret_'+n]=JSON.stringify([['2026-12-25','pass'],['2026-12-27','again']]);
 s[pre+'ret_'+m]=JSON.stringify([['2026-12-01','claro']]);
 let [p]=api.readingPlans(s,day);
 assert.equal(p.id,'book01');assert.equal(p.ready[0].n,n);assert.ok(p.ready[0].weak);
 s[pre+'due_'+n]='2027-01-03';
 assert.equal(api.readingPlans(s,day)[0].ready.length,1);
 s.bk_book01_state='Archivado';assert.equal(api.readingPlans(s,day).length,1)
});
test('newer evidence retires a misunderstanding, unfinished action returns another day',()=>{
 const s=initial();card(s,'2027-01-01');
 const q=pre+'explain_'+n+'_';
 s[q+'20261225']=JSON.stringify({answer:'Mi ejemplo',level:'parcial'});
 assert.equal(api.readingPlans(s,day)[0].unclear.n,n);
 s[q+'20261227']=JSON.stringify({answer:'Mejor',level:'claro'});
 s[pre+'use_'+m]=JSON.stringify({date:'2026-12-27',action:'Probar',outcome:'Me faltó tiempo',level:'part'});
 const b=api.readingPlans(s,day)[0];assert.equal(b.unclear,undefined);assert.equal(b.attempt[0].action,'Probar');
 s[pre+'use_'+n]=JSON.stringify({date:day,action:'Probar',outcome:'Lo logré',level:'yes'});
 assert.equal(api.readingPlans(s,day).find(p=>p.id==='book01').attempt.length,0)
});
test('reuses a saved tutor prompt, ignores assisted and edited answers',()=>{
 const s=initial(),c=pre+'coach20261225_';
 s[c+'bridge']='Me cuesta';s[c+'ai1']=JSON.stringify({answer:'Me cuesta',level:'reforzar',practice:'Busca otra razón',reference:'Razones'});
 assert.equal(api.readingPlans(s,day)[0].unclear.label,'Busca otra razón');
 s[c+'bridge']='Cambio';assert.ok(!api.readingPlans(s,day).some(b=>b.unclear));
});
function app(data,clubDesk){
 let now=Date.parse(day+'T11:00:00Z'),saves=0;
 const fields={},events=[],get=k=>fields[k]??={value:'0',classList:{toggle(){}},closest:()=>({style:{setProperty(){}}}),scrollIntoView(){},focus(){}};
 const modal={querySelector:get,showModal(){this.open=true},close(){this.open=false}};
 const ctx={document:{body:{dataset:{view:'coach'},append(){}},addEventListener:(k,fn)=>{if(k==='click')events.push(fn)},createElement:()=>modal,querySelector:()=>null,querySelectorAll:()=>[]},
  window:{clubDesk,lectorAccount:{tutor(){assert.fail('automatic tutor call')}}},data,crypto,location:{hash:''},guard:()=>true,save(){saves++},scrollTo(){},confirm:()=>true,E:s=>String(s??''),$:get,
  Date:class extends Date{static now(){return now}},fmt:n=>String(n).padStart(2,'0'),today:()=>day,clock:t=>t.toISOString().slice(0,10),date:(d,n=0)=>new Date(Date.parse(d+'T12:00:00Z')+n*86400000)};
 const library=runInNewContext(code+'\nreadingLibrary({today,date,clock,icon:()=>"",show(){}})',ctx);
 const r=library.routine;
 let html;
 ctx.window.panel=()=>{html=r.render()};ctx.window.panel();
 const click=(routine,value='')=>events.forEach(fn=>fn({target:{closest:()=>({dataset:{routine,value}})}}));
 const submit=async a=>{
  ctx.FormData=class{constructor(){return Object.entries(a)}};
  await get('form').onsubmit({currentTarget:modal,preventDefault(){}});
  assert.ok(!get('[role=alert]').textContent,get('[role=alert]').textContent)
 };
 return {r,click,submit,advance:ms=>{now+=ms},html:()=>html,saves:()=>saves}
}
test('real timer actions cap elapsed, exclude pause and rest, resume after reload and only save once',async()=>{
 const s=initial();let a=app(s);a.click('open','book01');a.click('start');a.advance(90000);a.click('pause');
 a.advance(300000);a.click('resume');a.advance(3000000);
 assert.equal(a.saves(),3);
 assert.match(a.r.render(),/Bloque completado/);
 a.click('rest');a.advance(480000);assert.match(a.r.render(),/Descanso terminado/);
 a.click('next');a.advance(120000);a.click('pause');a=app(s);assert.match(a.html(),/23:00/);
 a.click('finish');await a.submit({page:'48',note:'Una idea'});
 assert.equal(s.bk_book01_page,'48');assert.equal(s.bk_book01_readingRun,'');
 assert.equal(api.readingSessions(s,day,['book01']).today,27*60000);
 assert.equal(api.readingSessions(s,day,['book02']).total,0);
 assert.equal(api.readingSessions(s,'2027-01-04',['book01']).last7,0);
 assert.equal(Object.keys(s).filter(k=>k.includes('_note_')).length,1);
 assert.ok(validState(s));assert.match(a.r.stats([{id:'book01'}]),/27 min/)
});
test('free timer, cancel and focus mode do not award sessions or run inference',async()=>{
 const s=initial(),a=app(s);a.click('mode','0');a.click('start');a.advance(3900000);
 assert.match(a.r.render(),/01:05:00/);a.click('quiet');assert.match(a.html(),/rlQuiet/);
 a.click('cancel');assert.ok(a.r.activeSession());await a.submit({});assert.equal(a.r.activeSession(),null);assert.equal(api.readingSessions(s,day,['book02']).total,0)
});
test('daily actions grade exactly once, a proposed action is never credited before its result',async()=>{
 const s=initial();card(s);s[pre+'base_'+n]='2026-12-26';
 const a=app(s);a.click('recall');await a.submit({answer:'Algo'});await a.submit({grade:'again'});
 assert.equal(s[pre+'due_'+n],'2026-12-29');
 assert.match(a.html(),/Repaso registrado/);
 a.click('plan');await a.submit({body:'Usarlo en mi clase'});
 assert.match(a.html(),/Usarlo en mi clase/);
 assert.equal(a.r.preferred().apply.length,0);
 a.click('apply');await a.submit({plan:'0',action:'Usarlo en mi clase',level:'yes',outcome:'Lo expliqué'});
 assert.ok(a.r.preferred().applied.ok);assert.equal(a.r.preferred().plans.length,0);assert.ok(validState(s))
});
test('partial explanation gets a new attempt with the original reference, a future review keeps its date',async()=>{
 const s=initial();card(s,'2027-01-02');
 s[pre+'explain_'+n+'_20261226']=JSON.stringify({answer:'Parte',level:'parcial'});
 const a=app(s);a.click('explain');await a.submit({choice:'0',answer:'Mejor ejemplo'});await a.submit({level:'claro'});
 assert.ok(a.r.preferred().explained.ok);assert.equal(a.r.preferred().unclear,undefined);assert.equal(s[pre+'due_'+n],'2027-01-02')
});
test('an imported intention is only context. A question counts once the reader chooses it today',async()=>{
 const s=initial();s.bk_book02_intent='Aprender a conversar';
 const a=app(s);assert.equal(a.r.preferred().progress,0);
 a.click('aim');await a.submit({body:'¿Cómo escucho mejor?'});
 assert.equal(a.r.preferred().progress,1);
 assert.equal(api.readingPlans(s,'2026-12-29')[0].progress,0);
 assert.equal(s.bk_book02_intent,'Aprender a conversar')
});
test('a fourth focus round has a 15 minute break. An overdue break adds no reading time',()=>{
 const s=initial(),a=app(s);a.click('start');
 for(let i=1;i<=4;i++){
  a.advance(25*60000);a.click('rest');
  const run=JSON.parse(s.bk_book02_readingRun);
  assert.equal(run.rest,i===4?15:5);
  assert.equal(api.readingTime(run,run.start+3600000).reading,i*25*60000);
  if(i<4){a.advance(5*60000);a.click('next')}
 }
});
test('rereading does not overwrite the original page or completed progress',async()=>{
 const s={...initial(),bk_book01_state:'Terminado',bk_book01_page:'180',bk_book01_progress:'1'};
 const a=app(s);a.click('open','book01');assert.match(a.html(),/Empezar relectura/);
 a.click('start');a.advance(10000);a.click('finish');await a.submit({page:'26',note:''});
 assert.equal(s.bk_book01_page,'180');assert.equal(s.bk_book01_progress,'1');assert.equal(s.bk_book01_revisitPage,'26');
 assert.match(a.html(),/Relectura · Página 26/);assert.ok(validState(s))
});
test('sharing is offered after saving a reading block, never during the timer',async()=>{
 const s=initial(),a=app(s,{share:(id,ref)=>'share:'+id+':'+ref});
 a.click('open','book01');a.click('start');a.advance(90000);
 assert.doesNotMatch(a.html(),/share:/);a.click('finish');await a.submit({page:'10',note:'Privado'});
 const r=api.readingSessions(s,day,['book01']).rows[0];
 assert.ok(a.html().includes('share:book01:session_'+r.token));assert.ok(a.r.stats([{id:'book01'}]).includes('share:book01:session_'+r.token));
 a.click('start');assert.doesNotMatch(a.html(),/share:/)
});
test('room clock ends with the group and keeps only personal reading time in history',async()=>{
 const state=initial(),reader=app(state),start=Date.parse(day+'T11:00:00Z');
 const room={minutes:25,start,until:start+1500000,skew:0};
 reader.advance(300000);
 assert.ok(reader.r.startRoom('book01',room));
 assert.equal(reader.r.startRoom('book02',room),false);
 assert.match(reader.html(),/20:00/);
 assert.equal(reader.r.activeSession().room.start,start);
 reader.advance(300000);reader.click('pause');reader.advance(180000);reader.click('resume');
 reader.advance(900000);
 assert.match(reader.r.render(),/Guardar sesión/);
 assert.doesNotMatch(reader.r.render(),/Descansar 5/);
 reader.click('finish');await reader.submit({page:'29',note:'Mi apunte privado'});
 assert.equal(reader.r.activeSession(),null);
 const result=api.readingSessions(state,day,['book01']);
 assert.equal(result.today,17*60000);assert.equal(result.rows[0].room,25);
 assert.match(reader.r.stats([{id:'book01'}]),/Sala Faro/);
 assert.equal(state.bk_book01_page,'29');assert.ok(validState(state))
});

test('five minute return uses the selected book and only an explicit opt-in schedules recall',async()=>{
 const s=initial(),reader=app(s);
 reader.r.quick('book01',5);assert.match(reader.html(),/05:00/);
 reader.r.quick('book02',10);assert.equal(reader.r.activeSession().id,'book01');
 reader.advance(300000);reader.click('finish');
 await reader.submit({page:'45',note:'Una idea concreta',backDay:'1',cue:'¿Por qué?' ,remember:'on'});
 assert.deepEqual(JSON.parse(s.bk_book01_nextRead),{day:'2026-12-29',cue:'¿Por qué?'});
 const key=Object.keys(s).find(k=>k.startsWith(pre+'ask_')).slice(-32);
 assert.equal(s[pre+'answer_'+key],'Una idea concreta');assert.equal(s[pre+'due_'+key],'2026-12-29');
 assert.equal(api.readingPlans(s,day).find(b=>b.id==='book01').ready.length,0);
 assert.equal(api.readingPlans(s,'2026-12-29').find(b=>b.id==='book01').ready.length,1);
 assert.ok(validState(s));assert.equal(s.bk_book01_page,'45');
 const other=app(s);other.r.quick('book01',5);other.advance(120000);other.click('finish');
 await other.submit({note:'Otra idea',page:'46'});
 assert.equal(Object.keys(s).filter(k=>k.startsWith(pre+'ask_')).length,1);
 assert.equal(JSON.parse(s.bk_book01_nextRead).day,'2026-12-29')
});
test('a due marker clears only after saving, and discard does not count as a return',async()=>{
 const s=initial();s.bk_book01_nextRead=JSON.stringify({day,cue:'Un detalle'});
 const reader=app(s);
 reader.r.quick('book01',5);reader.advance(2000);reader.click('cancel');await reader.submit({});
 assert.ok(s.bk_book01_nextRead);assert.equal(api.readingSessions(s,day,['book01']).today,0);
 reader.r.quick('book01',5);reader.advance(65000);reader.click('finish');await reader.submit({page:'10',note:''});
 assert.equal(s.bk_book01_nextRead,'');assert.equal(api.readingSessions(s,day,['book01']).today,65000)
});

test('custom focus and pause saved per book, optional goal, completed block saved once',async()=>{
 const s=initial(),a=app(s);
 a.click('custom');await a.submit({minutes:'37',rest:'8',goal:'on'});
 assert.equal(s.habitGoal20261228,37);
 assert.match(a.html(),/37:00/);
 a.click('start');a.advance(37*60000);a.click('rest');
 assert.equal(JSON.parse(s.bk_book02_readingRun).rest,8);
 a.advance(8*60000);a.click('saveTime');a.click('saveTime');
 assert.equal(api.readingSessions(s,day,['book02']).total,37*60000);
 const b=app(s);assert.match(b.html(),/37:00/);
 b.click('open','book01');assert.match(b.html(),/25:00/);
 assert.ok(validState(s))
});
test('switch saves elapsed on original book and leaves new timer stopped',async()=>{
 const s=initial(),a=app(s);a.r.quick('book01',43);a.advance(182000);
 a.r.open('book02');a.advance(90000);await a.submit({});
 assert.equal(api.readingSessions(s,day,['book01']).today,182000);
 assert.equal(api.readingSessions(s,day,['book02']).today,0);
 assert.equal(s.focusBook,'book02');assert.equal(a.r.activeSession(),null);
 assert.ok(validState(s))
});
test('changing a paused duration keeps elapsed, preserves goal and drops rest time',async()=>{
 const s=initial(),a=app(s);a.r.quick('book02',90);a.advance(40000);
 a.click('pause');a.click('custom');await a.submit({minutes:'11',rest:'2'});
 assert.match(a.html(),/10:20/);assert.equal(s.habitGoal20261228,undefined);
 a.advance(60000);a.click('resume');a.advance(620000);a.click('saveTime');
 assert.equal(api.readingSessions(s,day,['book02']).today,660000)
});
