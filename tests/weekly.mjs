import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const js=['retention','habit-core','weekly'].map(name=>readFileSync(new URL('../public/alumno/'+name+'.js',import.meta.url),'utf8')).join('\n');
const week=runInNewContext(js+'\nlearningWeek');
const id='book01',prefix='bk_'+id+'_',n='a'.repeat(32),j='b'.repeat(32),day='2027-01-01';
const data=()=>({bk_book01_title:'Uno',bk_book02_title:'Dos',[prefix+'ask_'+n]:'¿Por qué?',[prefix+'answer_'+n]:'Porque…'});
const read=(s,...args)=>JSON.parse(JSON.stringify(week(Object.freeze({...s}),day,...args)));
test('Local Monday across New Year, excludes future, unsaved and outside sessions',()=>{
 const s=data();
 for(const [i,d] of ['2026-12-27','2026-12-28',day,'2027-01-02'].entries())s[prefix+'session_'+String(i).repeat(32)]=JSON.stringify({day:d,ms:35000});
 const w=read(s);
 assert.equal(w.start,'2026-12-28');assert.equal(w.end,'2027-01-03');assert.equal(w.ms,70000);assert.equal(w.days,2);
 assert.equal(read(s,-1).days,1);assert.equal(read(s,0,'book02').days,0);
 assert.equal(week(s,'2026-03-29').start,'2026-03-23')
});
test('An annotation, a date or a reading plan cannot count as learning',()=>{
 const s=data();
 Object.assign(s,{[prefix+'note_'+n]:'Primera idea',[prefix+'when_'+n]:day,[prefix+'due_'+n]:day,bk_book01_action:'Reto',bk_book01_nextRead:JSON.stringify({day,cue:'privado'})});
 const w=read(s);assert.deepEqual(w.totals,{explain:0,recall:0,apply:0});assert.equal(w.notes.length,1);assert.equal(w.days,0);assert.equal(w.due.n,n)
});
test('Only delayed retrieval, first try per day and latest tested day per week',()=>{
 const s=data(),k=prefix+'ret_'+n;
 s[k]=JSON.stringify([['2026-12-28','pass']]);assert.equal(read(s).totals.recall,0);
 s[prefix+'base_'+n]='2026-12-27';
 s[k]=JSON.stringify([['2026-12-28','pass'],[day,'again'],[day,'pass'],['2027-01-03','pass']]);
 const w=read(s);assert.equal(w.rows.recall.length,1);assert.equal(w.totals.recall,0);
 s[k]=JSON.stringify([['2026-12-28','pass'],[day,'claro']]);assert.equal(read(s).totals.recall,1);assert.equal(read(s).rows.recall[0].age,5);
 assert.equal(read(s,0,'book02').totals.recall,0)
});
test('Attempts are distinct from results, stale or aided assessments excluded',()=>{
 const s=data();
 s[prefix+'use_'+n]=JSON.stringify({action:'Probar',outcome:'Hecho',date:day,level:'yes'});
 s[prefix+'use_'+j]=JSON.stringify({action:'Hablar',outcome:'Parcial',date:day,level:'part'});
 s[prefix+'explain_'+n+'_20261231']=JSON.stringify({answer:'Mi ejemplo',level:'parcial'});
 s[prefix+'explain_'+n+'_20270101']=JSON.stringify({answer:'Mi ejemplo mejor',level:'claro'});
 s[prefix+'coach20270101_ai1']=JSON.stringify({answer:'Ejemplo',level:'claro',aided:true});
 s[prefix+'coach20270101_bridge']='Ejemplo';
 const w=read(s);assert.deepEqual(w.totals,{explain:1,recall:0,apply:1});assert.equal(w.rows.apply.length,2);
 assert.equal(w.rows.explain.length,1);assert.equal(w.rows.explain[0].body,'Mi ejemplo mejor');
 s.bk_book01_state='Archivado';assert.equal(read(s).rows.apply.length,0)
});
test('No account, network or tutor calls in the weekly module',()=>{
 assert.doesNotMatch(js.slice(js.indexOf('function learningWeek(')),/fetch\(|localStorage|\.tutor\(|\.write\(/);
 const w=read({});assert.equal(w.days,0);assert.equal(w.focus,undefined);
 assert.equal(read({...data(),[prefix+'ret_'+n]:'bad',[prefix+'use_'+n]:'bad'}).rows.recall.length,0)
});
