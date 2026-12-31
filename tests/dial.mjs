import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../public/alumno/routine.js',import.meta.url),'utf8');
const {minuteSweep,minuteAtTap,minuteArc}=runInNewContext(source+'\n;({minuteSweep,minuteAtTap,minuteArc})');

test('one tick = one minute, clockwise from twelve, for countdown and free mode',()=>{
 for(const [minutes,angle] of [[0,0],[1,6],[15,90],[25,150],[60,360],[67.5,45],[240,360]]){
  assert.equal(minuteSweep(minutes),angle)
 }
 assert.equal(minuteAtTap(25,15),15);
 assert.equal(minuteAtTap(25,0),60);
 assert.equal(minuteAtTap(85,30),90);
 assert.equal(minuteAtTap(60,1),61);
 assert.equal(minuteAtTap(59,0),60);
 assert.equal(minuteArc(59,1),2);
 assert.equal(minuteArc(1,59),-2)
});

// Simulate the wheel without browser automation or access to a reader account.
function rig(){
 const listeners={},fields={},attributes={'aria-valuemin':'1','aria-valuemax':'240','aria-valuenow':'25'};
 const dial={
  isConnected:true,dataset:{dial:'clock'},
  closest:selector=>selector==='[data-dial]'?dial:{querySelector:()=>({querySelectorAll:()=>[]})},
  querySelector:key=>fields[key]??={classList:{toggle(){}}},
  getAttribute:k=>attributes[k],setAttribute:(k,v)=>attributes[k]=v,
  classList:{add(){},remove(){},contains(){return false}},style:{setProperty(){}},
  getBoundingClientRect:()=>({width:200,height:200,left:0,top:0}),focus(){},setPointerCapture(){}
 };
 let writes=0,preference;
 const ctx={
  window:{},location:{hash:''},guard:()=>true,data:{},E:x=>String(x??''),save(){writes++},
  document:{addEventListener:(type,fn)=>{(listeners[type]??=[]).push(fn)}},
  retentionJSON:()=>null
 };
 const make=runInNewContext(source+'\n;readingRoutine',ctx);
 ctx.readingPlans=()=>[{id:'book01',title:'Mi libro',ready:[],attempt:[],progress:0}];
 const desk=make({
  today:()=>'2026-12-30',date:()=>new Date(0),val:()=>'',ids:()=>['book01'],icon:()=>'',picture:()=>'',
  put(id,key,raw){
   assert.equal(id,'book01');
   assert.equal(key,'focusSetup');
   preference=JSON.parse(raw)
  }
 });
 desk.render();
 function emit(type,tick,more={}){
  const angle=tick*Math.PI/30;
  for(const fn of listeners[type])fn({type,target:dial,isPrimary:true,button:0,pointerId:1,preventDefault(){},
    clientX:100+90*Math.sin(angle),clientY:100-90*Math.cos(angle),...more})
 }
 return {emit,value:()=>Number(attributes['aria-valuenow']),writes:()=>writes,preference:()=>preference}
}

test('rotating across twelve previews continuously, saving the chosen book only on release',()=>{
 const r=rig();
 r.emit('pointerdown',55);
 for(let t=56;t<=73;t++)r.emit('pointermove',t);
 assert.equal(r.writes(),0);
 assert.equal(r.value(),73);
 r.emit('pointerup',73);
 r.emit('lostpointercapture',73);
 assert.equal(r.writes(),1);
 assert.deepEqual(r.preference(),{minutes:73,rest:5,custom:true})
});

test('cancel restores the prior selection and keyboard steps stay inside the allowed range',()=>{
 const r=rig();
 r.emit('pointerdown',45);
 r.emit('pointercancel',45);
 assert.equal(r.value(),25);
 assert.equal(r.writes(),0);
 const press=key=>r.emit('keydown',0,{key});
 press('PageDown');assert.equal(r.value(),20);
 press('ArrowUp');assert.equal(r.value(),21);
 press('Home');press('ArrowDown');assert.equal(r.value(),1);
 press('End');press('PageUp');assert.equal(r.value(),240);
 assert.equal(r.writes(),4)
});
