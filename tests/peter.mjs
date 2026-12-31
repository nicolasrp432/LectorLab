import test from 'node:test';
import assert from 'node:assert/strict';
import {due,message,subscription,preferences,localTime,partner} from '../scripts/academy-pilot/peter.js';
import {verifyPeter,peterTick} from '../worker/peter-clock.js';
const now=Date.parse('2026-12-31T18:01:00Z');
const prefs={zone:'Europe/Madrid',time:'19:00',read:true,tips:true,duo:true};
const d={prefs,last:0,seen:partner({stage:'idle'})};
const model={summary:{minutes:0,goal:15}};
const slot=due(d,now,d.seen);
test('Device prefs, endpoint allowlist and time zone',()=>{
 assert.deepEqual(preferences(prefs),prefs);
 assert.equal(preferences({...prefs,time:'24:00'}),null);
 assert.equal(preferences({...prefs,zone:'bad'}),null);
 const keys={auth:'a'.repeat(22),p256dh:'B'.repeat(87)};
 for(const host of ['fcm.googleapis.com','web.push.apple.com','updates.push.services.mozilla.com'])
  assert.ok(subscription({endpoint:'https://'+host+'/wp/example',keys}));
 for(const host of ['localhost','web.push.apple.com.example.org','127.0.0.1','fcm.googleapis.com@localhost'])
  assert.equal(subscription({endpoint:'https://'+host+'/wp/example',keys}),null);
 assert.equal(localTime('Europe/Madrid',now).minute,1141);
 assert.equal(localTime('Europe/Madrid',Date.parse('2026-07-14T17:01:00Z')).minute,1141)
});
test('One combined daily notification, no notes, respect silence, focus and goals',()=>{
 assert.equal(slot.day,'2026-12-31');
 const m=message(d,slot,null,{bk_secret_title:'SECRETO'},model,now);
 assert.equal(m.view,'entrenador');assert.doesNotMatch(JSON.stringify(m),/SECRETO/);
 assert.equal(due({...d,daySent:slot.day},now,d.seen),null);
 assert.equal(due(d,now-120000,d.seen),null);
 assert.equal(message(d,slot,null,{habitQuiet:slot.day},model,now),null);
 assert.equal(message(d,slot,null,{}, {...model,focusUntil:now+1},now),null);
 assert.equal(message(d,slot,null,{habitTips:'off'}, {summary:{minutes:15,goal:15}},now),null)
});
test('Duo join, step, cheer and paired seal are distinct and deduplicated',()=>{
 const day=now-3600000,live=partner({stage:'active',id:'A',other:0});
 assert.equal(due(d,day,live).event,'join');
 const a={...d,seen:live};
 assert.equal(due(a,day,live),null);
 assert.equal(due(a,day,{...live,steps:1}).event,'step');
 assert.equal(due(a,day,{...live,cheer:true}).event,'cheer');
 assert.equal(due(a,day,{...live,wins:1}).event,'prize');
 assert.equal(due(a,day+6*3600000,{...live,wins:1}),null);
 assert.equal(due({...a,last:day-900000},day,{...live,wins:1}),null)
});
test('Only a signed clock can run the dispatcher',async t=>{
 const kv=new Map(),env={PACKS:{get:k=>kv.get(k),put:(k,v)=>kv.set(k,v)}};
 let signed;
 t.mock.method(globalThis,'fetch',async(url,init)=>{signed=new Request(url,init);return Response.json({ok:true})});
 await peterTick(env);assert.ok(await verifyPeter(signed,env));
 signed.headers.set('x-peter-at',String(Date.now()+999999));assert.equal(await verifyPeter(signed,env),false)
});

import { StudentState } from '../worker/student-state.js';
import { clockName } from '../worker/peter-clock.js';
test('The watchdog is isolated from student objects, self-rearms and does not send on a status read',async t=>{
 let at=null,calls=0;
 const kv=new Map(),storage={getAlarm:async()=>at,setAlarm:async v=>{at=v},get:k=>kv.get(k),put:(k,v)=>kv.set(k,v)};
 const env={STUDENT_STATE:{idFromName:s=>'id:'+s},PACKS:storage};
 const actor=new StudentState({id:'id:'+clockName,storage},env);
 const student=new StudentState({id:'id:123',storage},env);
 const req=new Request('https://internal/peter-clock');
 t.mock.method(globalThis,'fetch',async()=>{calls++;return Response.json({ok:true})});
 assert.equal((await student.fetch(req)).status,403);await student.alarm();assert.equal(at,null);
 assert.equal((await (await actor.fetch(req)).json()).ready,false);
 const first=at;await actor.fetch(req);assert.equal(at,first);assert.equal(calls,0);
 await actor.alarm();assert.equal(calls,1);assert.ok(at>Date.now());
 assert.equal((await (await actor.fetch(req)).json()).ready,true)
});
