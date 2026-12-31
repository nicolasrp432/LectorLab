import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/alumno/focus.js',import.meta.url),'utf8');

function rig(saved={}){
 let time=0,loads=0,ac;
 const starts=[],stops=[],haptics=[],listeners={};
 class Context{
  constructor(){ac=this;this.state='running';this.currentTime=0;this.sampleRate=44100}
  createBuffer(channels,length,rate){
   const data=Array.from({length:channels},()=>new Float32Array(length));
   return {getChannelData:n=>data[n],numberOfChannels:channels,length,sampleRate:rate,duration:length/rate}
  }
  createGain(){return {connect(){},gain:{cancelScheduledValues(){},setTargetAtTime(){}}}}
  createBufferSource(){return {connect(){},start(t,offset){starts.push({buffer:this.buffer,offset,loop:this.loop,start:this.loopStart})},stop(t){stops.push(t)}}}
  decodeAudioData(){return this.createBuffer(2,8000*8,8000)}
 }
 const document={addEventListener:(type,fn)=>listeners[type]=fn,querySelectorAll:()=>[],
  createElement:()=>({lastElementChild:{},querySelector(){return {setAttribute(){},querySelector(){return {}}}},remove(){}})};
 const ctx={document,window:{AudioContext:Context,addEventListener(){},navigator:{vibrate:t=>haptics.push(t)}},
  localStorage:{getItem:()=>JSON.stringify(saved)},performance:{now:()=>time},
  fetch:async path=>{assert.equal(path,'/assets/lectura/faro.mp3');loads++;return {ok:true,arrayBuffer(){}}}};
 const api=runInNewContext(source+'\nreadingFocus()',ctx);
 return {api,starts,stops,haptics,advance(ms){time+=ms;if(ac)ac.currentTime+=ms/1000},loads:()=>loads,
  play:()=>listeners.click({target:{closest:s=>s==='[data-music]'}})}
}

test('dial detents have a rate limit and haptics only at major touch marks',()=>{
 const r=rig();
 assert.equal(r.loads(),0);assert.equal(r.starts.length,0);
 r.api.detent(1,true);r.api.detent(2,true);r.advance(50);r.api.detent(5,true);
 r.advance(100);r.api.detent(10,false);
 assert.equal(r.starts.length,3);assert.deepEqual(r.haptics,[8]);
 assert.notEqual(r.starts[0].buffer,r.starts[1].buffer);
 const silent=rig({tick:false,haptic:false});
 silent.api.detent(5,true);
 assert.equal(silent.starts.length,0);assert.deepEqual(silent.haptics,[])
});

test('explicit playback mixes layers, loops inside crossfade and restores the cursor after a timer pause',async()=>{
 const r=rig({sea:30});
 await r.play();assert.equal(r.loads(),1);assert.equal(r.starts.length,2);
 for(const voice of r.starts){assert.equal(voice.loop,true);assert.equal(voice.start,1.6)}
 r.advance(2400);r.api.pause(true);assert.equal(r.stops.length,2);
 await r.api.resume();
 assert.equal(r.loads(),1);
 assert.equal(r.starts.findLast(v=>v.buffer.duration===8).offset,2.4);
 r.api.page('home');assert.equal(r.stops.length,4);
 await r.api.resume();assert.equal(r.starts.length,4)
});

test('ambient-only mode never fetches music and cancellation cannot resurrect the mix',async()=>{
 const r=rig({faro:0,sea:10});
 await r.play();assert.equal(r.loads(),0);assert.equal(r.starts.length,1);r.api.pause();
 const pending=rig(),start=pending.play();pending.api.pause();
 await start;assert.equal(pending.starts.length,0)
});
