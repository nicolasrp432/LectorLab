// Shared by the classroom and the authenticated LectorApp summary.
// Work with local calendar labels, using UTC only for arithmetic between labels.
function habitDate(s,offset=0){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s))return '';
 const ms=Date.parse(s+'T00:00:00Z');
 if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==s)return '';
 return new Date(ms+offset*86400000).toISOString().slice(0,10)
}
// A marker is an invitation to return, never evidence of a reading session.
function nextRead(data,id){
 if(!/^[a-z0-9]{6,40}$/.test(id))return null;
 const pre='bk_'+id+'_',title=data[pre+'title'];
 if(!title||data[pre+'state']==='Archivado'||!data[pre+'nextRead'])return null;
 try{
  const {day,cue}=JSON.parse(data[pre+'nextRead']);
  if(!habitDate(day)||typeof cue!=='string'||cue.length>160)return null;
  return {id,title,day,cue}
 }catch{return null}
}
function readingWeek(model){
 const now=model.today,offset=(new Date(now+'T12:00:00Z').getUTCDay()+6)%7;
 const days=Array.from({length:7},(_,i)=>{
  const d=habitDate(now,i-offset);
  return {day:d,today:d===now,read:model.ms(d)>0,met:model.reached(d),minutes:model.minutes(d),planned:model.returns.some(x=>x.day===d)}
 });
 return {days,count:days.filter(d=>d.read).length,met:days.filter(d=>d.met).length}
}
function habitModel(data,today){
 const totals=new Map(),rows=new Map(),goals=[],due=[];
 let running=false,focusUntil=0;
 const bookIds=[];
 for(const k of Object.keys(data)){
  const g=k.match(/^habitGoal(\d{4})(\d\d)(\d\d)$/);
  if(g){
   const day=habitDate(g.slice(1).join('-')),n=Number(data[k]);
   if(day&&Number.isInteger(n)&&n>=1&&n<=240)goals.push({day,n})
  }
  const m=k.match(/^bk_([a-z0-9]{6,40})_(title|readingRun|session_[a-z0-9]{32}|due_[a-z0-9]{32})$/);
  if(!m)continue;
  const [,id,f]=m,pre='bk_'+id+'_',title=data[pre+'title'];
  if(!title)continue;
  const active=data[pre+'state']!=='Archivado';
  if(f==='title'&&active)bookIds.push(id);
  if(f==='readingRun'&&active&&data[k]){
   try{
    const run=JSON.parse(data[k]);
    if(run&&['read','rest'].includes(run.phase)&&!data[pre+'session_'+run.token]){
     running=true;
     const duration=run.phase==='rest'?run.rest*60000:run.minutes*60000||43200000;
     if(run.start>0&&Number.isFinite(duration))focusUntil=Math.max(focusUntil,Number.isFinite(run.room?.until-run.room?.skew)?run.room.until-run.room.skew:Number(run.start)+duration-(run.spent||0))
    }
   }catch{}
  }
  if(f.startsWith('due_')&&active&&data[pre+'ask_'+f.slice(4)]&&habitDate(data[k]))due.push(data[k]);
  if(!f.startsWith('session_'))continue;
  let r;try{r=JSON.parse(data[k])}catch{continue}
  if(!habitDate(r?.day)||r.day>today||!Number.isSafeInteger(r.ms)||r.ms<1000||r.ms>86400000)continue;
  totals.set(r.day,(totals.get(r.day)||0)+r.ms);
  if(!rows.has(r.day))rows.set(r.day,[]);
  rows.get(r.day).push({id,title,ms:r.ms,room:r.room,manual:r.manual===true,page:r.page})
 }
 const anchor=habitDate(data.wb_6_1_date);
 if(anchor)[1,3,7,30].forEach((n,j)=>{
  const d=[14,16,20][j],scored=d&&data['done'+d]&&data['mem'+d]!==undefined&&data['mem'+d]!=='';
  if(!data['wb_6_'+(j+2)+'_ready']&&!scored)due.push(habitDate(anchor,n))
 });
 if(habitDate(data.reviewDate)&&!data.done28)due.push(habitDate(data.reviewDate,7));
 goals.sort((a,b)=>a.day.localeCompare(b.day));
 function goal(day){
  let l=0,h=goals.length;
  while(l<h){const mid=(l+h)>>1;if(goals[mid].day<=day)l=mid+1;else h=mid}
  return l?goals[l-1].n:15
 }
 const ms=d=>totals.get(d)||0;
 const minutes=d=>Math.floor(ms(d)/60000);
 const reached=d=>ms(d)>=goal(d)*60000;
 let best=0,last='',chain=0;
 for(const d of [...totals.keys()].sort()){
  if(!reached(d))continue;
  chain=last&&habitDate(last,1)===d?chain+1:1;
  best=Math.max(chain,best);last=d
 }
 const streak=last===today||last===habitDate(today,-1)?chain:0;
 const returns=bookIds.map(id=>nextRead(data,id)).filter(Boolean)
  .sort((a,b)=>a.day.localeCompare(b.day)||Number(b.id===data.focusBook)-Number(a.id===data.focusBook));
 const pending=due.filter(d=>d<=today).length;
 const summary={minutes:minutes(today),goal:goal(today),streak,pending};
 const time=(v,fallback)=>v===''?'':typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:fallback;
 const readAt=time(data.habitReadAt,'19:00'),reviewAt=time(data.habitReviewAt,'10:00');
 return {returns,rooms:typeof sharedPlans==='function'?sharedPlans(data):[],today,summary,rows,bookIds,goal,ms,minutes,reached,best,streak,due,pending,running,focusUntil,readAt,reviewAt}
}
function habitReminder(model,state,hhmm,now){
 const {today,focusUntil,summary,readAt,reviewAt}=model;
 if(focusUntil>now||Number(state.habitSnooze)>now||state.habitQuiet===today)return '';
 const read=model.bookIds.length&&readAt&&hhmm>=readAt&&summary.minutes<summary.goal;
 const review=reviewAt&&hhmm>=reviewAt&&summary.pending;
 return read&&review?'both':review?'review':read?'read':''
}
// A calendar export is an opt-in snapshot. Do not copy titles, notes, account IDs or credentials.
function habitCalendar(model,now){
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//LectorLab//Habitos//ES','CALSCALE:GREGORIAN'];
 const stamp=now.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const format=(day,time)=>day.replaceAll('-','')+'T'+time.replace(':','')+'00';
 let count=0;
 const slots=new Map();
 function add(day,time,type){
  if(!time)return;
  const key=format(day,time),instant=new Date(day+'T'+time+':00');
  if(+instant<=+now)return;
  const slot=slots.get(key)||{day,read:false,review:false};
  slot[type]=true;slots.set(key,slot)
 }
 for(let i=0;i<30;i++){
  const day=habitDate(model.today,i);
  if(i||!model.reached(day))add(day,model.readAt,'read')
 }
 for(const d of new Set(model.due)){
  const soon=model.reviewAt&&+new Date(model.today+'T'+model.reviewAt+':00')<=+now?habitDate(model.today,1):model.today;
  const day=d<soon?soon:d;
  if(day<=habitDate(model.today,29))add(day,model.reviewAt,'review')
 }
 for(const [key,slot] of slots){
  const n=slot.read?model.goal(slot.day):0;
  const title=slot.read?'Leer '+n+' min'+(slot.review?' y repasar':''):'Repasar ideas';
  const url='https://lectorlab.space/academia/aula/#'+(slot.review?'habitos':'entrenador');
  lines.push('BEGIN:VEVENT','UID:ll-'+slot.day+'-'+key.slice(9)+'@lectorlab.space','DTSTAMP:'+stamp,'DTSTART:'+key,
   'DURATION:PT'+(n+(slot.review?5:0))+'M','SUMMARY:LectorLab · '+title,'URL:'+url,'DESCRIPTION:'+url,
   'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT');
  count++
 }
 for(const {start,minutes} of model.rooms||[]){
  if(start<=+now||start>+now+30*86400000)continue;
  const instant=new Date(start).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const title='Club de Peter · Sala '+(minutes===25?'Faro':'Bahía');
  lines.push('BEGIN:VEVENT','UID:ll-room-'+start+'@lectorlab.space','DTSTAMP:'+stamp,'DTSTART:'+instant,
   'DURATION:PT'+minutes+'M','SUMMARY:'+title,'URL:https://lectorlab.space/academia/aula/?cuenta=1#salas',
   'BEGIN:VALARM','TRIGGER:-PT5M','ACTION:DISPLAY','DESCRIPTION:'+title,'END:VALARM','END:VEVENT');
  count++
 }
 lines.push('END:VCALENDAR','');
 return count?lines.join('\r\n'):''
}
