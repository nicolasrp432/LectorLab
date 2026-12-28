// An import is additive. Title conflicts and ambiguous matches are never overwritten.
// Serialize only the five reader columns to LectorApp. Notes stay in account storage.
async function planImport(input,base,remote,owner,day){
 if(!owner)throw Error('Conecta tu cuenta de LectorApp.');
 if(input?.format!=='lectorlab.books.v1'||!Array.isArray(input.books)||!input.books.length||input.books.length>100)throw Error('Usa un archivo de libros de LectorLab.');
 const norm=s=>String(s||'').trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[\W_]+/g,' ');
 const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))).slice(0,16),x=>x.toString(16).padStart(2,'0')).join('');
 const state={...base},add=[],items=[],seen=new Set();
 const str=(s,max=30000)=>{if(s==null)return '';if(!['string','number'].includes(typeof s)||String(s).length>max)throw Error('Hay un campo no válido.');return String(s).trim()};
 const count=n=>{if(!n)return '';if(!Number.isInteger(n)||n<0||n>99999)throw Error('Revisa la paginación.');return String(n)};
 let questions=0;
 for(const b of input.books){
  if(!/^[a-f0-9]{32}$/.test(b?.id)||!str(b.title,200)||seen.has(norm(b.title))||!['Pendiente','Leyendo','Terminado','En pausa'].includes(b.state))throw Error('Título duplicado o ficha incompleta.');
  seen.add(norm(b.title));
  const title=str(b.title),author=str(b.author,160);
  const local=Object.keys(state).filter(k=>/^bk_[a-z0-9]+_title$/.test(k)).map(k=>k.split('_')[1]);
  const rid='ll_'+await hash(owner+'|notion|'+b.id);
  const actual=remote.filter(r=>r.id===rid||norm(r.title)===norm(title));
  const match=local.filter(id=>state['bk_'+id+'_origin']===b.id||norm(state['bk_'+id+'_title'])===norm(title)||actual.some(r=>r.id===state['bk_'+id+'_remote']));
  if(actual.length>1||match.length>1)throw Error('Hay varias coincidencias para «'+title+'».');
  const existing=actual[0],id=match[0]||await hash('book|'+(existing?.id||rid)),pre='bk_'+id+'_';
  const get=k=>state[pre+k], set=(k,v)=>{if(v!==''&&v!=null&&(get(k)==null||get(k)===''))state[pre+k]=v};
  if((get('remote')&&get('remote')!==existing?.id)||(get('origin')&&get('origin')!==b.id)||[existing?.author,get('author')].some(a=>a&&author&&norm(a)!==norm(author)))throw Error('Revisa la coincidencia de «'+title+'».');
  const total=count(b.total),page=count(b.page);
  if(total&&+page>+total)throw Error('Revisa las páginas de «'+title+'».');
  const progress=existing?.progress??(get('progress')!==undefined?Number(get('progress')):b.state==='Terminado'?1:total?Number(page)/Number(total):0);
  const row=existing||{id:rid,title:get('title')||title,author:get('author')||author||null,progress};
  if(!existing)add.push(row);
  const first=!get('origin');
  if(first){
   set('title',row.title);set('author',row.author||author);set('origin',b.id);
   set('state',existing&&progress===1?'Terminado':existing&&progress>0?'Leyendo':b.state);
   set('total',total);set('page',existing&&total&&progress?String(Math.round(progress*Number(total))):page);
   set('progress',String(progress));
   for(const k of ['take','finished','rating','reread','source','intent','summary','action'])set(k,str(b[k]));
   if(b.note){
    const nid=await hash('note|'+b.id);
    set('note_'+nid,str(b.note));set('when_'+nid,day(0));set('ref_'+nid,'Notion · '+(str(b.source,400)||'Ficha original'));
   }
   if(!Array.isArray(b.questions)||b.questions.length>40)throw Error('Revisa las preguntas.');
   for(const [j,pair] of b.questions.entries()){
    if(!Array.isArray(pair)||!str(pair[0],550)||!str(pair[1]))throw Error('Falta una respuesta.');
    const n=await hash('review|'+b.id+'|'+j);
    set('ask_'+n,str(pair[0]));set('answer_'+n,str(pair[1]));set('due_'+n,day(1));questions++;
   }
  }
  set('remote',row.id);set('remoteCover',row.cover_url||'');
  set('baseline',JSON.stringify({title:row.title,author:row.author,progress:row.progress}));
  items.push({id,title,remote:row.id,first})
 }
 if(Object.keys(state).length>=38000||new TextEncoder().encode(JSON.stringify(state)).length>3250000)throw Error('La biblioteca supera el espacio disponible. No se ha importado nada.');
 return {state,items,questions,add}
}
