import test from 'node:test';
import assert from 'node:assert/strict';
import {clubId,clubStep} from '../scripts/academy-pilot/club.js';

function setup(){
 let db={},time=Date.parse('2026-12-29T12:15:00Z');
 function run(name,cmd,body={},status=200,state={}){
  const me={name,id:clubId(name),photo:''};
  const x=clubStep(db,me,false,{op:'duo',cmd,zone:'Europe/Madrid',...body},time,state);
  assert.equal(x.status,status,name+' '+cmd+' '+JSON.stringify(x.result.error));
  if(x.next)db=x.next;
  return x.result
 }
 const {id,invite:code}=run('Ana','create').duo;
 return {run,id,code,tick:(ms=86400000)=>time+=ms,db:()=>db,join:()=>run('Ben','join',{code})}
}
function evidence(id,n,date){
 const key='bk_book01_',ref='a'.repeat(32),note='Prueba privada '+n;
 return {[key+'title']:'Libro secreto',[key+'duo_'+id+'_'+n]:ref,[key+'when_'+ref]:date,
  [key+'note_'+ref]:note,[key+'ref_'+ref]:'Reto en pareja · '+n+' / 7',
  [key+'use_'+ref]:JSON.stringify({action:'Plan',outcome:note,date,level:'yes'})}
}
test('Invitación de un uso, sin autoaceptación ni datos previos',()=>{
 const {run,code,id,join,db}=setup();
 assert.equal(run('Ben','inspect',{code}).host,'Ana');
 assert.equal(db().pairs[0].members.length,1);
 run('Ana','join',{code},409);
 run('Ben','join',{code,zone:'Wrong/Zone'},422);
 join();
 run('Carlos','join',{code},410);
 run('Ana','leave',{id,stage:'waiting'},409);
 run('Carlos','leave',{id,stage:'active'},410);
 assert.equal(run('Ana','status').duo.name,'Ben');
 assert.doesNotMatch(JSON.stringify(run('Ana','status')),new RegExp(code+'|'+clubId('Ben')));
 run('Ben','create',{},409)
});
test('Caducidad, cancelación, pausa por moderación y salida',()=>{
 const {run,id,tick,code}=setup();
 tick(7*86400000);run('Ben','join',{code},410);
 assert.equal(run('Ana','status').duo.stage,'idle');
 const p=run('Ana','create').duo;
 assert.notEqual(p.id,id);
 run('Ana','leave',{id:p.id,stage:'waiting'});
 run('Ben','join',{code:p.invite},410);
 const b=setup();b.join();b.db().suspended.push(clubId('Ana'));
 b.run('Ana','cheer',{id:b.id},403);
 assert.ok(b.run('Ben','status').duo.paused);
 b.run('Ben','leave',{id:b.id,stage:'active'});
 assert.equal(b.run('Ana','status').duo.stage,'idle')
});
test('Un paso por fecha local, días separados y ánimos limitados',()=>{
 const {run,code,id,tick}=setup();
 const b=run('Ben','join',{code,zone:'Pacific/Auckland'}).duo;
 assert.equal(b.day,'2026-12-30');
 const step={id,step:1,day:b.day};
 run('Ben','step',step,409);
 run('Ben','step',step,200,evidence(id,1,b.day));
 run('Ben','step',{...step,step:2,zone:'Europe/Madrid'},409,evidence(id,2,b.day));
 run('Ana','cheer',{id});run('Ana','cheer',{id});
 assert.equal(run('Ben','status').duo.encouraged,true);
 tick(4*86400000);
 const next=run('Ben','status').duo;
 assert.equal(next.encouraged,false);assert.equal(next.steps,1);
 run('Ben','step',{id,step:2,day:next.day},200,evidence(id,2,next.day))
});
test('El sello exige 7 + 7, aplicación acreditada y publicación voluntaria sin libro ni notas',()=>{
 const {run,join,id,db,tick}=setup();join();
 const publish=(expected,status)=>run('Ana','',{op:'post',topic:'milestone',award:{index:'duo',expected}},status);
 publish(null,409);
 for(let step=1;step<=7;step++){
  for(const name of ['Ana','Ben']){
   const {day}=run(name,'status').duo;
   const body={day,step,id},state=evidence(id,step,day);
   if(step===5)run(name,'step',body,409,{...state,['bk_book01_use_'+'a'.repeat(32)]:'{}'});
   run(name,'step',body,200,state);
   if(name==='Ana')assert.equal(run(name,'status').duo.win,null);
  }tick()
 }
 const win=run('Ana','status').duo.win;
 assert.deepEqual(win,run('Ben','status').duo.win);
 assert.equal(win.count,1);assert.equal(win.card.name,'A dos voces');
 assert.equal(db().items.length,0);
 publish({...win.card,name:'Falso'},409);publish(win.card,200);
 assert.doesNotMatch(JSON.stringify(db()),/Libro secreto|Prueba privada|book01/);
 assert.equal(run('Ana','create').duo.win.count,1)
});
