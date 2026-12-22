import { articulation } from './articulation.js';
import { speaker } from './faces.js';
import cues from './data/voice.json';
import './voice.css';

// Peter's Spanish narration. One file per book, with offsets in milliseconds.
// The browser asks for the book only. Progress and the chosen ending stay here.
const Context=window.AudioContext||window.webkitAudioContext;
const time=seconds=>'0:'+String(Math.ceil(seconds)).padStart(2,'0');
let current;

export function ending(letter){
  if(letter.id==='sample' && letter.page)return 'p'+letter.page;
  if(letter.id==='habitos-atomicos' && letter.version==='challenge0' && !letter.ps.includes(' anoche'))return 'today0';
  return letter.version;
}

function hush(on){
  window.dispatchEvent(new CustomEvent('lectorlab:voice',{detail:on}));
}
function state(job,mode){
  const {button,holder}=job;
  const playing=mode==='playing';
  button.dataset.state=mode;
  const action={loading:'Cancelar',playing:'Pausar',paused:'Continuar',error:'Reintentar'}[mode]||job.label;
  button.querySelector('strong').textContent=action;
  button.title=mode==='error'?'Audio no disponible. Toca para reintentar.':action;
  holder?.toggleAttribute('data-speaking',playing);
  speaker(playing ? job : null);
  hush(playing);
}
function measure(job){
  const t=job.audio.currentTime-job.start;
  job.button.style.setProperty('--played',Math.min(100,t/job.length*100)+'%');
  job.button.querySelector('small').textContent=time(Math.max(0,job.length-t));
  if(job.sheet) job.sheet.dataset.reading=t>=job.first?'ps':'body';
}
function finish(job,mode='idle'){
  if(current!==job)return;
  current=null;
  job.cancel.abort();
  clearInterval(job.timer);
  if(job.sheet)delete job.sheet.dataset.reading;
  job.button.style.removeProperty('--played');
  job.button.querySelector('small').textContent=time(job.length);
  state(job,mode);
  job.audio?.close().catch(()=>{});
}
function pause(job){
  if(current!==job)return;
  if(job.button.dataset.state!=='playing')return;
  clearInterval(job.timer);
  job.audio.suspend().catch(()=>finish(job,'error'));
  state(job,'paused');
}
function playing(job){
  if(current!==job)return;
  state(job,'playing');
  job.timer=setInterval(()=>measure(job),100);
  if(document.hidden)pause(job);
}

async function start(button,book,clips,label,length){
  if(current?.button===button){
    const job=current;
    if(button.dataset.state==='playing')return pause(job);
    if(button.dataset.state==='paused'){
      state(job,'loading');
      return job.audio.resume().then(()=>playing(job),()=>finish(job,'error'));
    }
    return finish(job);
  }
  if(current)finish(current);
  const holder=button.closest('dialog,.dusk-peter');
  const job=current={button,holder,label,length,sheet:button.closest('.post-page'),cancel:new AbortController()};
  state(job,'loading');
  try{
    const audio=job.audio=new Context();
    const [buffer]=await Promise.all([
      fetch('/assets/voz/'+book+'.mp3?v=christian-1',{signal:job.cancel.signal}).then(response=>{
        if(!response.ok)throw Error('voice');
        return response.arrayBuffer();
      }).then(bytes=>audio.decodeAudioData(bytes)),
      audio.resume()
    ]);
    if(current!==job)return;
    const gain=audio.createGain();
    gain.gain.value=.78;
    gain.connect(audio.destination);
    job.start=audio.currentTime+.035;
    job.first=clips[0][1]/1000;
    let at=job.start;
    for(const [offset,duration] of clips){
      const segment=audio.createBufferSource();
      segment.buffer=buffer;
      segment.connect(gain);
      segment.start(at,offset/1000,duration/1000);
      at+=duration/1000;
      if(at>=job.start+length-.001)segment.onended=()=>finish(job);
    }
    // Acquire the analysis channel after scheduling all sources.
    job.articulate=articulation(buffer,clips);
    playing(job);
  }catch{finish(job,'error');}
}

export function voiceButton(book,parts,label='Escuchar a Peter'){
  const button=document.createElement('button');
  const clips=parts.map(part=>cues[book]?.[part]);
  button.type='button';
  button.className='p-voice';
  if(!Context||clips.some(v=>!v)){button.hidden=true;return button;}
  const length=clips.reduce((n,clip)=>n+clip[1],0)/1000;
  button.innerHTML=`<span aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
    <strong>${label}</strong><small aria-hidden="true">${time(length)}</small>`;
  button.title=label;
  button.onclick=()=>start(button,book,clips,label,length);
  return button;
}

function check(){
  if(!current)return;
  const {button}=current;
  if(!button.isConnected || button.closest('[hidden],dialog:not([open])') ||
    (document.querySelector('dialog[open]') && !button.closest('dialog[open]')))finish(current);
}
// An interrupted scene must never continue over another letter or page.
const observer=new MutationObserver(check);
observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open','hidden']});
document.addEventListener('close',check,true);
document.addEventListener('visibilitychange',()=>{
  if(!current||!document.hidden)return;
  if(current.button.dataset.state==='loading')finish(current);
  else pause(current);
});
window.addEventListener('pagehide',()=>{if(current)finish(current);});
export function stopVoice(container){
  if(current && container.contains(current.button))finish(current);
}
