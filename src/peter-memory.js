import { clubPrefix, libraryKey, worldKeys } from './passport-keys.js';

export const memoryKeys = {
  visit:'lectorlab.peter.visit.v1',
  reading:'lectorlab.peter.reading.v1',
  hidden:'lectorlab.peter.hidden.v1'
};
function read(key){
  try {return JSON.parse(localStorage.getItem(key));} catch {return null;}
}
function valid(value){
  return Number.isFinite(value) && value>0 && Number.isFinite(new Date(value).valueOf());
}
function write(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));}catch{ /* The pier works without storage. */ }
}
function day(ms){
  const d=new Date(ms);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())/86400000;
}

// Keep two timestamps only. Internal links and refreshes don't turn the
// previous visit into "today". Use civil days, including across DST.
export function recordVisit(now=Date.now()){
  const data=read(memoryKeys.visit);
  const last=valid(data?.last) && data.last<=now ? data.last : null;
  const newVisit=last && (now-last>=1800000 || day(last)!==day(now));
  const previous=newVisit ? last : last && valid(data.previous) && data.previous<=last ? data.previous : null;
  write(memoryKeys.visit,{last:now,previous});
  return now;
}
export function trackVisit(){
  let entered;
  const visible=()=>{if(!document.hidden) entered=recordVisit();};
  visible();
  window.addEventListener('pageshow',event=>{if(event.persisted)visible();});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden) return visible();
    const data=read(memoryKeys.visit);
    if(entered && entered===data?.last) write(memoryKeys.visit,{last:Date.now(),previous:data.previous});
  });
}
export function bookmark(id,page){
  const date=Date.now();
  write(memoryKeys.reading,{id,page,date});
  write('lectorlab.carta.v1.issued.'+id,{page,date});
}
export function hideGreeting(hide){
  write(memoryKeys.hidden,hide);
}

export function readProgress(ids){
  const rows=[];
  let worlds=[],available=true;
  try {
    worlds=worldKeys.map((key,i)=>localStorage.getItem(key)==='1'?i:-1).filter(i=>i>=0);
    for(const id of ids){
      const entry=read(clubPrefix+id);
      if(valid(entry?.date) && ['question','challenge','won'].includes(entry.step))
        rows.push({id,step:entry.step,date:entry.date,alternate:entry.alternate===true});
    }
  } catch {available=false;}
  rows.sort((a,b)=>b.date-a.date);
  const won=rows.filter(row=>row.step==='won');
  return {rows,won,worlds,total:available ? worlds.length+won.length : null};
}

// Only catalog IDs are eligible. No free text, URLs, names or answers are stored.
export function homecoming(ids,pages,now=Date.now()){
  const {rows,won,worlds,total}=readProgress(ids);
  if(total===null) return null;
  const visit=read(memoryKeys.visit);
  const previous=visit?.previous;
  const days=valid(previous) && previous<=now ? day(now)-day(previous) : null;
  const hidden=read(memoryKeys.hidden)===true;
  const done=new Set(won.map(row=>row.id));
  const mark=read(memoryKeys.reading);
  const pending=rows.filter(r=>r.step!=='won');
  let next=pending[0];
  if(valid(mark?.date) && mark.date>=(next?.date||0)){
    if(mark.id==='sample' && Number.isInteger(mark.page) && mark.page>=2 && mark.page<=pages){
      next={step:'sample',page:mark.page};
    } else if(ids.includes(mark.id) && !done.has(mark.id)){
      next=rows.find(row=>row.id===mark.id) || {id:mark.id,step:'story'};
    }
  }
  const saved=read(libraryKey);
  const savedId=Array.isArray(saved) && saved.slice().reverse().find(id=>ids.includes(id)&&!done.has(id));
  if(!next && savedId) next={step:'saved',id:savedId};
  if(!next && total) next={step:total===ids.length+worldKeys.length?'complete':'seal'};
  if(!next && days===null) return null;
  return {days,hidden,next,total,worlds,seal:won[0]?.id,world:worlds.at(-1)};
}
