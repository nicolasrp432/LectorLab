// Scheduling decisions are local to the device's IANA zone. Nothing typed by a reader is used in the payload.
export function localTime(zone,now){
 const parts=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 return {day:p.year+'-'+p.month+'-'+p.day,minute:Number(p.hour)*60+Number(p.minute)}
}
export function subscription(value){
 try{
  const {endpoint,keys}=value;
  if(typeof endpoint!=='string'||endpoint.length>2800||!/^https:\/\/[a-z0-9.-]+\/[a-zA-Z0-9./_~%:=?&+-]+$/.test(endpoint))return null;
  const u=new URL(endpoint);
  if(!['web.push.apple.com','fcm.googleapis.com','updates.push.services.mozilla.com','push.services.mozilla.com'].includes(u.hostname)&&!/^([a-z0-9-]+\.)+notify\.windows\.com$/.test(u.hostname))return null;
  if(u.href!==endpoint||u.pathname.length<5||u.hostname==='fcm.googleapis.com'&&!/^\/(fcm|wp)\//.test(u.pathname))return null;
  if(!/^[A-Za-z0-9_-]{87}$/.test(keys.p256dh)||!/^[A-Za-z0-9_-]{22}$/.test(keys.auth))return null;
  return {endpoint,keys:{auth:keys.auth,p256dh:keys.p256dh}}
 }catch{return null}
}
export function preferences(p){
 if(!p||typeof p.zone!=='string'||!p.zone||p.zone.length>72||!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))return null;
 try{localTime(p.zone,Date.now())}catch{return null}
 if(!['read','tips','duo'].every(k=>typeof p[k]==='boolean')||!(p.read||p.tips||p.duo))return null;
 return {zone:p.zone,time:p.time,read:p.read,tips:p.tips,duo:p.duo}
}
export function partner(view){
 return {pair:view.stage==='active'?view.id:'',steps:view.other||0,cheer:!!view.encouraged,wins:view.win?.count||0,paused:!!view.paused}
}
export function due(device,now,live){
 const {prefs:p,seen:s,last,daySent}=device;
 const {day,minute}=localTime(p.zone,now);
 const [h,m]=p.time.split(':').map(Number);
 const elapsed=minute-(60*h+m);
 const daily=(p.read||p.tips)&&elapsed>=0&&elapsed<60&&daySent!==day;
 let event='';
 if(p.duo&&live&&!live.paused){
  if(live.wins>s.wins)event='prize';
  else if(live.pair&&live.pair!==s.pair)event='join';
  else if(live.pair&&live.steps>s.steps)event='step';
  else if(live.pair&&live.cheer&&!s.cheer)event='cheer'
 }
 if(minute<540||minute>=1260||now-last<1800000)event='';
 if(now-last<900000)return null;
 return daily||event?{day,daily,event}:null
}
const advice=[
 'Convierte el título en una pregunta. Busca la respuesta mientras lees.',
 'Al terminar, cierra el libro y cuenta una idea con tus palabras.',
 'Piensa en una situación de hoy en la que puedas probar una idea.',
 'Antes de seguir, recuerda sin mirar dónde te quedaste.',
 'Lee un párrafo y ponle un título de cinco palabras.',
 'Imagina que explicas la idea a un amigo. ¿Qué ejemplo usarías?',
 'Escribe una pregunta que quieras poder responder mañana.',
 'Detente en una idea difícil. Busca un ejemplo y un contraejemplo.',
 'Elige dónde vas a parar. Al llegar, resume lo leído en una frase.'
];
export function message(device,slot,live,state,model,now){
 if(Number(state.habitSnooze)>now||state.habitQuiet===slot.day||model.focusUntil>now)return null;
 const {daily,event,day}=slot;
 if(event){
  const copy={prize:'¡Lo habéis logrado! Vuestro sello A dos voces ya está en el pasaporte.',
   join:'Ya sois dos. El primer paso del reto os espera.',
   step:'Tu compañero ha completado '+live.steps+' de 7 pasos. Podéis seguir a vuestro ritmo.',
   cheer:'Tu compañero te ha enviado ánimos. Sigue cuando te venga bien.'};
  return {title:'Club de Peter',body:copy[event],view:'duo',tag:'peter-duo'}
 }
 if(!daily)return null;
 const read=device.prefs.read&&model.summary.minutes<model.summary.goal;
 const tips=device.prefs.tips&&state.habitTips!=='off'&&state.habitTipQuiet!==day;
 if(!read&&!tips)return null;
 const tip=advice[Math.floor(Date.parse(day+'T00:00:00Z')/86400000)%advice.length];
 return {title:read?'Tu momento de lectura':'Un consejo de Peter',body:tips?tip:'Abre tu libro, elige una pregunta y empieza el reloj.',view:'entrenador',tag:'peter-read'}
}
