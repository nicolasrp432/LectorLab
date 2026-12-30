import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {validState} from '../worker/student.js';

const source=name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8');
const code=source('habit-core')+'\n'+source('habits');
const {habitModel,habitDate,habitReminder,habitCalendar}=runInNewContext(code+'\n;({habitModel,habitDate,habitReminder,habitCalendar})');
const day='2026-12-28',newState=()=>({bk_book01_title:'Uno',bk_book02_title:'Dos'});
let n=0;
const add=(s,d,ms,id='book01')=>s['bk_'+id+'_session_'+String(++n).padStart(32,'0')]=JSON.stringify({day:d,ms});
const card=(s,d,id='book01')=>{
 const token=String(++n).padStart(32,'0');
 s['bk_'+id+'_ask_'+token]='Pregunta privada';s['bk_'+id+'_due_'+token]=d
};
test('real calendar days across leap, DST and year boundaries',()=>{
 assert.equal(habitDate('2026-02-29'),'');
 assert.equal(habitDate('2024-02-28',1),'2024-02-29');
 assert.equal(habitDate('2026-03-29',1),'2026-03-30');
 assert.equal(habitDate('2026-12-31',1),'2027-01-01')
});
test('combine books at millisecond precision, preserve yesterday, ignore corrupt and future records',()=>{
 const s=newState();add(s,'2026-12-27',900000);add(s,day,899000);add(s,'2026-12-29',999999);
 s.bk_book01_session_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa='broken';
 let r=habitModel(s,day);assert.equal(r.streak,1);assert.equal(r.reached(day),false);
 add(s,day,1000,'book02');r=habitModel(s,day);assert.equal(r.streak,2);
 assert.equal(r.best,2);assert.equal(r.summary.minutes,15);
 assert.equal(habitModel(s,'2026-12-31').streak,0)
});
test('goal changes do not rewrite previous dates or longest run. Archived books keep saved minutes',()=>{
 const s={...newState(),habitGoal20261228:30,bk_book01_state:'Archivado'};
 for(const d of [23,24,25,27,28])add(s,'2026-12-'+d,900000);
 const r=habitModel(s,day);
 assert.equal(r.goal(day),30);assert.equal(r.goal('2026-12-27'),15);
 assert.equal(r.best,3);assert.equal(r.streak,1);assert.equal(r.bookIds.length,1);
 assert.ok(validState(s));assert.equal(validState({...s,habitOwner:'forged'}),false)
});
test('pending reviews include overdue books, enabled course tasks and no future, completed or archived tasks',()=>{
 const s={...newState(),wb_6_1_date:'2026-12-21',wb_6_2_ready:true,done16:true,mem16:'0',bk_book02_state:'Archivado'};
 card(s,'2026-12-20');card(s,'2027-01-01');card(s,day,'book02');
 assert.equal(habitModel(s,day).pending,2);
 s.wb_6_4_ready=true;assert.equal(habitModel(s,day).pending,1)
});
test('one combined reminder, snooze, silence, focus and completion rules',()=>{
 const s={...newState(),habitReadAt:'18:30',habitReviewAt:'18:50'};
 card(s,day);
 const remind=time=>habitReminder(habitModel(s,day),s,time,100000);
 assert.equal(remind('18:29'),'');assert.equal(remind('18:30'),'read');assert.equal(remind('18:50'),'both');
 s.habitSnooze=100001;assert.equal(remind('19:00'),'');s.habitSnooze=1;
 s.bk_book01_readingRun=JSON.stringify({phase:'read',minutes:25,start:99000});assert.equal(remind('19:00'),'');
 s.bk_book01_readingRun=JSON.stringify({phase:'read',minutes:25,start:0});assert.equal(remind('19:00'),'both');
 s.bk_book01_readingRun=JSON.stringify({phase:'read',minutes:1,start:1});assert.equal(remind('19:00'),'both');
 s.bk_book01_readingRun='';
 add(s,day,900000);assert.equal(remind('19:00'),'review');
 s.habitQuiet=day;assert.equal(remind('19:00'),'');s.habitQuiet='';s.habitReviewAt='';assert.equal(remind('19:00'),'');
 assert.equal(validState(s),true)
});
test('private calendar export batches reviews without copying private data and honors disabled hours',()=>{
 const s={...newState(),bk_book01_title:'Secret Book',habitReadAt:'19:00',habitReviewAt:'19:00'};
 card(s,day);card(s,day);card(s,'2027-01-01');
 const exportAt=hour=>habitCalendar(habitModel(s,day),new Date(day+'T'+hour+':00'));
 const c=exportAt('13:00');
 assert.equal(c.match(/BEGIN:VEVENT/g).length,30);
 assert.equal(c.match(/BEGIN:VALARM/g).length,30);
 assert.match(c,/DTSTART:20261228T190000/);
 assert.doesNotMatch(c,/Secret Book|Pregunta privada|book01/);
 s.habitReadAt='';assert.match(exportAt('20:00'),/DTSTART:20261229T190000/);
 s.habitReviewAt='';assert.equal(exportAt('20:00'),'')
});
test('calendar uses no tutor and correctly renders December and January after changing months',()=>{
 const data=newState(),events={};let html='';
 const host={hidden:false},modal={addEventListener(){}},mock={data,window:{panel:()=>{html=desk.render()},lectorAccount:{tutor(){assert.fail()}}},guard:()=>true,E:String,
  document:{body:{dataset:{view:'habits'},append(){}},createElement:()=>modal,addEventListener:(k,fn)=>{events[k]=fn}},
  setInterval(){},$:()=>host,fmt:n=>String(n).padStart(2,'0'),today:()=>day,clock:()=>day,date:d=>new Date(d+'T12:00:00')};
 const desk=runInNewContext(code+'\nhabitCalendarView({today,date,clock,icon:()=>"",reviews:()=>[],visit(){}})',mock);
 html=desk.render();assert.match(html,/Diciembre de 2026/);assert.equal(html.match(/data-daykey=/g).length,31);
 events.click({target:{closest:()=>({dataset:{habit:'next'}})}});assert.match(html,/Enero de 2027/);
 assert.equal(html.match(/aria-pressed="true"/g).length,1)
});
test('two devices can update a goal and a session independently. Concurrent goal edits surface a conflict',()=>{
 const combine=runInNewContext(source('sync')+'\ncombineEdits');
 const before=newState(),local={...before,habitGoal20261228:20,habitReadAt:'17:00'},remote={...before};add(remote,day,1200000);
 const merged=combine(before,local,remote);
 assert.ok(validState(merged.mixed));assert.equal(merged.conflict.length,0);
 assert.equal(habitModel(merged.mixed,day).streak,1);
 remote.habitGoal20261228=30;
 assert.equal(combine(before,local,remote).conflict[0],'habitGoal20261228')
});

test('week stays Monday through Sunday across New Year and distinguishes saved minutes from goals and plans',()=>{
 const s=newState();
 s.bk_book01_nextRead=JSON.stringify({day:'2027-01-03',cue:'Texto privado'});
 add(s,'2026-12-28',900000);add(s,'2026-12-30',300000);add(s,'2026-12-30',60000,'book02');
 const week=runInNewContext(code+'\nreadingWeek');
 const model=habitModel(s,'2027-01-01'),w=week(model);
 assert.equal(w.days[0].day,'2026-12-28');assert.equal(w.days[6].day,'2027-01-03');
 assert.equal(w.count,2);assert.equal(w.met,1);assert.equal(w.days[6].planned,true);
 assert.equal(model.streak,0);assert.equal(model.pending,0);assert.equal(w.days[2].minutes,6);
 assert.ok(validState(s));assert.doesNotMatch(habitCalendar(model,new Date('2027-01-01T10:00:00')),/Texto privado|Uno|book01/);
 assert.equal(week(habitModel(s,'2027-01-04')).count,0);
 assert.equal(habitModel(s,'2027-01-04').returns[0].id,'book01')
});
test('archived, malformed and impossible markers never prompt a return',()=>{
 const s=newState();s.bk_book01_nextRead='{';s.bk_book02_nextRead=JSON.stringify({day:'2027-02-29',cue:''});
 assert.equal(habitModel(s,day).returns.length,0);
 s.bk_book02_nextRead=JSON.stringify({day,cue:''});s.bk_book02_state='Archivado';
 assert.equal(habitModel(s,day).returns.length,0)
});
test('weekly strip and calendar navigate to the same date and show the prepared question',()=>{
 const data=newState(),events={};let html='';
 data.bk_book01_nextRead=JSON.stringify({day:'2026-12-29',cue:'¿Qué estaba buscando?'});
 const mock={data,window:{panel:()=>{html=desk.render()}},guard:()=>true,E:String,
  document:{body:{dataset:{view:'habits'},append(){}},createElement:()=>({addEventListener(){}}),addEventListener:(k,fn)=>{events[k]=fn}},
  setInterval(){},$:()=>({hidden:true}),fmt:n=>String(n).padStart(2,'0'),today:()=>day,clock:()=>day,date:d=>new Date(d+'T12:00:00'),visit:()=>{html=desk.render()}};
 const desk=runInNewContext(code+'\nhabitCalendarView({today,date,clock,icon:()=>"",reviews:()=>[],visit})',mock);
 const week=desk.week();
 assert.equal(week.match(/data-habit="week"/g).length,7);
 assert.match(week,/rrPlanned/);assert.match(week,/aria-current="date"/);
 events.click({target:{closest:()=>({dataset:{habit:'week',date:'2026-12-29'}})}});
 assert.match(html,/Qué estaba buscando/);assert.match(html,/rrBooked/);assert.doesNotMatch(html,/Retomar 5 min/)
});
