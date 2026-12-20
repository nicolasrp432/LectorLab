import { letters, followups } from './data/letters.js';
import { prompts } from './data/peter-prompts.js';
import { club } from './data/club.js';
import { memoryKeys, readProgress } from './peter-memory.js';

export const letterIds=Object.keys(letters);
const ids=Object.keys(club);
const prefix='lectorlab.carta.v1.';
const record=id=>{
  try{return JSON.parse(localStorage.getItem(id));}catch{return null;}
};
const valid=n=>Number.isFinite(n) && n>0 && Number.isFinite(new Date(n).valueOf());
const samplePage=n=>Number.isInteger(n) && n>=2 && n<=12;
const pad=n=>String(n).padStart(2,'0');

// A letter belongs to one book. A changed task updates only its postscript.
// Never trust stored strings as copy, hrefs or templates.
export function mailbox(volumes){
  const {rows}=readProgress(ids);
  const marker=record(memoryKeys.reading);
  const result=[];
  for(const [i,id] of letterIds.entries()){
    const entry=rows.find(row=>row.id===id);
    const opened=record(prefix+id);
    const issued=record(prefix+'issued.'+id);
    const latest=marker?.id===id && valid(marker.date)?marker:issued;
    const visited=valid(latest?.date) && (id!=='sample' || samplePage(latest.page));
    const collected=valid(opened?.date);
    if(id!=='puerto' && !entry && !visited && !collected) continue;
    const [subject,body,invitation]=letters[id];
    let ps=invitation;
    let version=entry?.step||'story';
    const book=volumes.get(id)?.dataset.title || (id==='sample'?'Después de leer':'Bienvenida al puerto');
    const lastPage=visited?latest.page:opened?.page;
    const page=id==='sample' && samplePage(lastPage)?lastPage:undefined;
    const choice=entry?.alternate?1:0;
    if(id==='sample' && samplePage(page)){
      ps='Te guardé la página '+page+'. '+invitation;
      version='sample';
    }else if(entry?.step==='question'){
      ps='Dejamos una pregunta abierta. '+club[id].question;
    }else if(entry?.step==='challenge'){
      ps=prompts[id][choice];
      const yesterday=new Date();
      yesterday.setDate(yesterday.getDate()-1);
      if(new Date(entry.date).toDateString()!==yesterday.toDateString())ps=ps.replace(' anoche','');
      version+=choice;
    }else if(entry?.step==='won'){
      ps='Ya tienes el sello «'+club[id].seal+'». '+followups[id][choice];
      version+=choice;
    }
    const updated=collected && opened.version!==version;
    const date=Math.max(entry?.date||0,visited?latest.date:0,collected?opened.date:0);
    result.push({id,number:pad(i+1),subject,body,ps,book,version,page,updated,unread:!collected||updated,
      date,opened:collected?opened.date:null,step:entry?.step});
  }
  return result.sort((a,b)=>(a.id==='puerto')-(b.id==='puerto') || b.date-a.date);
}

export function collectLetter(item){
  try{
    const existing=record(prefix+item.id);
    const date=valid(existing?.date)?existing.date:Date.now();
    localStorage.setItem(prefix+item.id,JSON.stringify({date,version:item.version,page:item.page}));
    return true;
  }catch{return false;}
}
