// Club weeks start on Monday in Madrid. Room slots are instants shared by all time zones.
export function circleWeek(now){
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const d=new Date(day+'T00:00:00Z');
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);
 const start=d.toISOString().slice(0,10);
 const index=Math.floor(+d/604800000)%3;
 return {start,goal:[150,180,120][index],title:['Una página más','Travesía en equipo','El primer paso'][index]}
}
export function circleMinutes(state,week,now){
 const seen=new Set();let total=0;
 for(const [key,value] of Object.entries(state)){
  const token=key.match(/^bk_[a-z0-9]{6,40}_session_([a-z0-9]{32})$/)?.[1];
  if(!token||seen.has(token))continue;
  let row;try{row=JSON.parse(value)}catch{continue}
  if(!Number.isSafeInteger(row?.ms)||row.manual||row.ms<1000||row.ms>86400000||
    !Number.isSafeInteger(row.end)||row.end>now+300000||row.end<now-8*86400000||circleWeek(row.end).start!==week.start)continue;
  seen.add(token);total+=row.ms
 }
 return Math.floor(total/60000)
}
export function circleStep(before,member,notebook,input,now=Date.now(),blocked=false){
 const week=circleWeek(now),act=input.cmd;
 const data=before?.start===week.start?structuredClone(before):{start:week.start,joined:{},live:before?.live||{}};
 const bad=(error,status=422)=>({status,result:{error}});
 if(!['status','join','withdraw','enter','pulse','exit'].includes(act))return bad('invalid');
 if(blocked&&['join','enter','pulse'].includes(act))return bad('suspended',403);
 const live=data.live,joined=data.joined;
 let write=false;
 for(const [k,item] of Object.entries(live))if(item.until<=now||item.seen<=now-105000)delete live[k];
 if(act==='enter'||act==='pulse'){
  const minutes=input.minutes;
  if(![25,50].includes(minutes))return bad('invalid');
  const step=(minutes===25?30:60)*60000,start=Math.floor(now/step)*step,until=start+minutes*60000;
  if(input.start!==start||now>=until)return bad('closed',409);
  if(act==='enter'&&until-now<10000)return bad('closed',409);
  if(act==='enter'||!live[member]||now-live[member].seen>20000){
   live[member]={minutes,seen:now,until};write=true
  }
 }
 if(act==='exit'&&live[member]&&live[member].until===input.until){delete live[member];write=true}
 if(act==='join'&&input.week!==week.start)return bad('closed',409);
 if(act==='withdraw'){delete joined[member];write=true}
 if((act==='join'||Object.hasOwn(joined,member))&&!blocked){
  const n=circleMinutes(notebook.data,week,now);
  const old=joined[member];
  if(!old||old.version<=notebook.version&&n!==old.n){joined[member]={n,version:notebook.version};write=true}
 }
 const list=Object.values(joined),present=Object.values(live);
 return {status:200,next:write?data:null,result:{now,week:{...week,mine:joined[member]?.n??null,people:list.length,total:list.reduce((sum,p)=>sum+p.n,0)},
  counts:{25:present.filter(p=>p.minutes===25).length,50:present.filter(p=>p.minutes===50).length}}}
}
