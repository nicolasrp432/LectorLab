import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {validState} from '../worker/student.js';

const source=name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8');
const code=['habit-core','habits','sync'].map(source).join('\n');
const {habitModel,habitCalendar,habitCalendarWithTips,tipsEnabled,readingTipGroup,readingTip,combineEdits}=runInNewContext(
 code+'\n;({habitModel,habitCalendar,habitCalendarWithTips,tipsEnabled,readingTipGroup,readingTip,combineEdits})');
const day='2026-12-31',token='a'.repeat(32);
const state=()=>({bk_book01_title:'Libro privado',habitReadAt:'00:00'});

test('picks an appropriate prompt for the session, changes by date and on demand',()=>{
 for(const [args,key] of [
  [{minutes:5},'brief'],[{minutes:50},'focus'],[{minutes:25},'start'],
  [{minutes:25,returning:true},'resume'],[{book:{tested:{weak:true}}},'review'],
  [{book:{unclear:true}},'clarify'],[{book:{attempt:['idea']}},'apply'],
  [{phase:'read',book:{explained:{ok:true}}},'apply'],
  [{phase:'read',book:{applied:true}},'end'],[{phase:'rest'},'resume']
 ]){
  assert.equal(readingTipGroup(args),key);
  assert.notEqual(readingTip(key,day)[0],readingTip(key,day,1)[0]);
  assert.equal(readingTip(key,day,1)[0],readingTip(key,'2027-01-01')[0])
 }
});

test('one synced option survives an independent session saved on the other device',()=>{
 const before=state(),remote={...before,['bk_book01_session_'+token]:JSON.stringify({day,ms:900000})};
 for(const options of [{habitTips:'on',habitTipQuiet:day},{habitTips:'off',habitTipQuiet:''}]){
  const {mixed,conflict}=combineEdits(before,{...before,...options},remote);
  assert.equal(conflict.length,0);
  assert.ok(validState(mixed));
  assert.equal(habitModel(mixed,day).summary.minutes,15);
  assert.equal(tipsEnabled(mixed,day,100),false);
  assert.equal(tipsEnabled(mixed,'2027-01-01',100),options.habitTips==='on')
 }
 assert.equal(validState({habitTipUnknown:true}),false);
 assert.equal(tipsEnabled({habitQuiet:day},day,100),false);
 assert.equal(tipsEnabled({habitSnooze:150},day,100),false);
 assert.equal(tipsEnabled({habitSnooze:150},day,151),true)
});

test('opt-in calendar changes only existing local alert descriptions and never includes reader data',()=>{
 const data={...state(),habitReadAt:'17:00',habitGoal20261231:45,habitReviewAt:'18:00',
  ['bk_book01_ask_'+token]:'Pregunta privada',['bk_book01_due_'+token]:day};
 const model=habitModel(data,day),now=new Date(day+'T11:00:00');
 model.rooms=[{start:+now+3600000,minutes:25}];
 const normal=habitCalendar(model,now),withTips=habitCalendarWithTips(model,now,true);
 assert.equal(habitCalendarWithTips(model,now,false),normal);
 assert.doesNotMatch(withTips,/privad|book01/i);
 const unfolded=withTips.replace(/\r\n /g,'');
 assert.ok(unfolded.includes('DESCRIPTION:Leer 45 min · '+readingTip('focus',day)[0]));
 assert.ok(unfolded.includes('DESCRIPTION:Repasar ideas · '+readingTip('review',day)[0]));
 assert.ok(unfolded.includes('DESCRIPTION:Club de Peter · Sala Faro\r\n'));
 assert.equal(unfolded.replace(/(DESCRIPTION:(?:Leer|Repasar)[^\r]*?) · [^\r]+/g,'$1'),normal);
 for(const line of withTips.split('\r\n'))assert.ok(Buffer.byteLength(line)<=75)
});

test('in-app reminders respect focus, pause and opt-out without removing the normal alarm',()=>{
 const host={},data=state(),body={dataset:{view:'home'},append(){}};
 const mock={data,window:{},setInterval(){},$:id=>id==='student'?{hidden:false}:host,
  document:{body,createElement:()=>({addEventListener(){}}),addEventListener(){}},
  E:String,fmt:n=>String(n).padStart(2,'0'),today:()=>day};
 const desk=runInNewContext(code+'\nhabitCalendarView({today,icon:()=>""})',mock);
 desk.notify(true);assert.equal(host.hidden,false);assert.match(host.innerHTML,/hcAlertTip/);
 assert.doesNotMatch(host.innerHTML,/Libro privado/);
 for(const phase of ['read','rest']){
  const run={phase,token,start:0};
  data.bk_book01_readingRun=JSON.stringify(run);desk.notify(true);
  assert.equal(host.hidden,true);assert.equal(desk.tip({},run,false,'...',15),'...');
  assert.match(desk.tip({},run,true,'...',15),/hcDialTip/)
 }
 delete data.bk_book01_readingRun;
 body.dataset.view='coach';desk.notify(true);
 assert.equal(host.hidden,true);
 data['bk_book01_ask_'+token]='¿Qué has aprendido?';data['bk_book01_due_'+token]=day;data.habitReviewAt='00:00';
 desk.notify(true);assert.equal(host.hidden,false);assert.match(host.innerHTML,/1 repaso/);
 assert.doesNotMatch(host.innerHTML,/hcAlertTip|min de lectura/);
 assert.match(desk.tip({},null,false,'...',5),/data-group="brief"/);
 body.dataset.view='home';data.habitTips='off';desk.notify(true);
 assert.equal(host.hidden,false);assert.match(host.innerHTML,/hcAlertLink/);
 assert.doesNotMatch(host.innerHTML,/hcAlertTip/);
 assert.doesNotMatch(desk.tip({},null,false,'...',5),/hcDialTip/)
});
