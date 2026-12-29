import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import {circleWeek,circleStep,circleMinutes} from '../scripts/academy-pilot/circle.js';
import {validState} from '../worker/student.js';
const source=name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8');
const lib=runInNewContext(['circle','routine','habit-core'].map(source).join('\n')+'\n;({readingTime,sharedSlot,sharedPlans,habitModel,habitCalendar})');
const at=Date.parse('2026-12-29T13:00:00Z'),week=circleWeek(at).start;
const key='bk_abcdef_session_'+'a'.repeat(32);
const session=(ms,extra={})=>JSON.stringify({day:'2026-12-29',end:at,ms,...extra});
const notebook={version:3,data:{bk_abcdef_title:'Privado',[key]:session(185000),[key+'x']:session(900000),[key.replace('abcdef','xyz123')]:session(185000),[key.replace('aaa','bbb')]:session(600000,{manual:true})}};
test('Madrid Monday boundary, manual time, deduplication and one-time opt-in',()=>{
 assert.equal(circleWeek(Date.parse('2026-12-27T23:00:00Z')).start,week);
 assert.notEqual(circleWeek(Date.parse('2026-12-27T22:59:59Z')).start,week);
 assert.equal(circleMinutes(notebook.data,circleWeek(at),at),3);
 const step=(data,cmd,user='userA',t=at,n=notebook)=>circleStep(data,user,n,{cmd,week},t);
 assert.equal(step({},'status').result.week.mine,null);
 const one=step({},'join');assert.equal(one.result.week.total,3);
 assert.equal(step(one.next,'join').result.week.total,3);
 const two=step(one.next,'join','userB');
 assert.equal(two.result.week.total,6);assert.equal(two.result.week.people,2);
 assert.doesNotMatch(JSON.stringify(two.result),/userA|userB|Privado|abcdef/);
 assert.equal(step(two.next,'status','userA',at,{version:2,data:{}}).result.week.total,6);
 assert.equal(step(two.next,'status','userA',at,{version:4,data:{}}).result.week.total,3);
 assert.equal(step(two.next,'withdraw').result.week.people,1);
 assert.equal(step(two.next,'status','userA',at+604800000).result.week.people,0)
});
test('shared presence expires, suspended accounts cannot enter, duplicate tabs count once',()=>{
 const enter={cmd:'enter',minutes:25,start:at};
 const act=(data,u='A',t=at,cmd=enter,blocked=false)=>circleStep(data,u,notebook,cmd,t,blocked);
 assert.equal(act({},'A',at,enter,true).status,403);
 assert.equal(act({},'A',at+1499900).status,409);
 const a=act({}),b=act(a.next,'B');
 assert.equal(act(a.next).result.counts[25],1);
 assert.equal(b.result.counts[25],2);
 assert.equal(act(b.next,'A',at+106000,{cmd:'pulse',minutes:25,start:at}).result.counts[25],1);
 assert.equal(act(b.next,'A',at+50000,{cmd:'exit',until:at+1500000}).result.counts[25],1);
 assert.equal(act(b.next,'A',at+1500000,{cmd:'status'}).result.counts[25],0)
});
test('late arrival, pause, clock offset, and closing with no retroactive credit',()=>{
 const slot=lib.sharedSlot(25,at+500000);
 const run={minutes:25,start:at+500000,spent:0,phase:'read',total:0,room:{...slot,skew:3000}};
 assert.equal(lib.readingTime(run,at+600000).reading,100000);
 const paused={...run,start:0,spent:100000};
 assert.equal(lib.readingTime(paused,at+800000).left,697000);
 assert.equal(lib.readingTime(paused,at+1600000).reading,100000);
 const result=lib.readingTime({...paused,start:at+1000000},at+3600000);
 assert.equal(result.reading,597000);assert.equal(result.finished,true);assert.equal(result.left,0);
 assert.equal(lib.sharedSlot(25,at+1600000).open,false);
 assert.equal(lib.sharedSlot(50,at+1600000).open,true)
});
test('room plan persists independently, alarm uses UTC and contains no library data',()=>{
 const data={...notebook.data,['roomAt'+at]:50};
 assert.ok(validState(data));assert.equal(lib.sharedPlans(data).length,1);
 const model=lib.habitModel(data,'2026-12-29');
 const ics=lib.habitCalendar(model,new Date(at-600000));
 assert.match(ics,/DTSTART:20261229T130000Z\r\nDURATION:PT50M/);
 assert.match(ics,/TRIGGER:-PT5M/);assert.doesNotMatch(ics,/Privado|abcdef/);
 data['roomAt'+at]='';assert.equal(lib.sharedPlans(data).length,0)
});
test('dictation inserts a final result only once, respects maxlength, music is manual and pauses',async()=>{
 const handlers={},status={},button={setAttribute(){},querySelector:()=>({})};
 const bar={lastElementChild:status,querySelector:()=>button,contains:()=>false,remove(){}};
 let sr,song,events=0;
 const document={addEventListener:(name,f)=>handlers[name]=f,createElement:()=>bar,querySelectorAll:()=>[]};
 const context={window:{addEventListener(){},SpeechRecognition:class{start(){sr=this}}},document,confirm:()=>true,Event,
 Audio:class{constructor(){song=this}play(){this.paused=false}pause(){this.paused=true}}};
 const focus=runInNewContext(source('focus')+'\nreadingFocus()',context);
 assert.equal(song,undefined);
 await handlers.click({target:{closest:()=>true}});assert.equal(song.loop,true);
 const target={value:'Mi',selectionStart:2,selectionEnd:2,maxLength:7,after(){},closest:()=>null,matches:()=>true,isConnected:true,
 setRangeText(t){this.value+=t},dispatchEvent(e){assert.equal(e.type,'input');events++}};
 handlers.focusin({target});button.onclick();
 assert.equal(sr,undefined);assert.match(status.textContent,/Activar/);
 button.onclick();assert.equal(song.paused,true);
 const event={resultIndex:0,results:[{0:{transcript:'libro'},isFinal:false}]};
 sr.onresult(event);assert.equal(events,0);
 event.results[0].isFinal=true;sr.onresult(event);sr.onresult(event);sr.onend();
 assert.equal(target.value,'Mi libr');assert.equal(events,1)
});
