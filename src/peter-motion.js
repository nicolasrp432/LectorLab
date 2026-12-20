import { skeleton } from './peter-skeleton.js';
import { leaf } from './peter-page.js';
import { sound } from './sound.js';
import './peter-motion.css';

const cues=new WeakMap();
export function gesture(stage,name){
  if(!stage)return;
  cues.set(stage,{name,at:performance.now()});
  stage.dispatchEvent(new Event('peter:gesture',{bubbles:true}));
}

function ease(t){
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
}
const beat=(t,a,b,c)=>ease((t-a)/(b-a))-ease((t-b)/(c-b));
const rad=Math.PI/180;
function actor(img){
  const dock=img.closest('.dusk-peter');
  if(dock)return {stage:dock,kind:'reader'};
  const club=img.closest('#club');
  if(club)return {stage:club,kind:'seal'};
  const prize=img.closest('.p-prize');
  if(prize)return {stage:prize,kind:'guide',award:true};
  if(img.matches('.lib-peter img[src$="peter-0.webp"]'))return {stage:img.closest('.library'),kind:'guide'};
}

// Keep the pier portrait in its original proportions. A page may turn
// on request, but the head and eyes never follow the page.
function pageOnly(f,stage){
  let cue,paper,start=-Infinity,previous=0;
  return {
    stop(){
      start=-Infinity;
      previous=0;
      paper?.(0,0);
    },
    update(now){
      const signal=cues.get(stage);
      if(signal && signal!==cue){
        cue=signal;
        if(signal.name==='turn' && now-signal.at<1800 && now-start>1690)start=now;
      }
      const elapsed=now-start;
      const active=elapsed<1690;
      if(active || previous){
        const page=ease((elapsed-219)/1280);
        if(!paper)paper=leaf(f.rig,'reader');
        if(page>.09 && previous<=.09 && page<.5)sound('paper',1);
        paper(page,0);
        previous=active?page:0;
      }
      return {tx:0,ty:0,active,next:Infinity};
    }
  };
}

export function bodyFor(f){
  const model=actor(f.img);
  if(!model)return;
  const {stage,kind,award}=model;
  if(kind==='reader')return pageOnly(f,stage);
  const stamp=kind==='seal';
  const reading=!award&&!stamp;
  let entered,scheduled,turn=-Infinity,win=-Infinity;
  let cue,paper,oldPage=0,previous,pose;
  const start=now=>{
    turn=now;
    scheduled=now+14500+Math.random()*8000;
  };
  return {
    stop(){
      entered=0;
      turn=win=-Infinity;
      oldPage=0;
      paper?.(0,0);
      previous=null;
      f.rig.classList.remove('p-posed');
      f.rig.style.removeProperty('--lean');
    },
    update(now,dt,tx,ty,voiced,accent){
      if(!entered){
        entered=now;
        scheduled=now+4500;
      }
      const signal=cues.get(stage);
      if(signal && signal!==cue){
        cue=signal;
        if(signal.name==='win' && now-signal.at<1800)win=now;
      }
      const won=now-win;
      const speaking=voiced?beat(accent,0,180,590):0;
      const hidden=reading && stage.classList.contains('guided');
      if(hidden || (stamp && stage.dataset.view!=='won' && !voiced)){
        if(previous)this.stop();
        pose=null;
        return {tx,ty,next:Infinity};
      }
      if(reading && now>=scheduled)start(now);
      const elapsed=now-turn;
      const flipping=elapsed<1690;
      const page=ease((elapsed-219)/1280);
      const dip=beat(won,260,550,900)+.46*beat(won,1020,1240,1580);
      const eyesUp=beat(won,280,820,2370);
      const point=beat(won,100,650,2100);
      const press=beat(won,260,724,970)-1.51*beat(won,796,970,1290);
      const attentive=flipping?beat(elapsed,65,360,1580):0;
      let pitch=0,yaw=0,roll=0,arm=0,lift=0,bob=0,lid=0;
      if(stamp){
        const nod=beat(won,721,988,1320);
        pitch=.095*nod-.17*eyesUp+.05*speaking;
        yaw=-.09*eyesUp;
        roll=.12*eyesUp-.06*nod;
        lift=-27*press;
        bob=7*nod-10*eyesUp;
        tx-=.05*eyesUp;
        ty-=.35*eyesUp;
        lid=.75*nod;
      }else{
        pitch=.18*dip-.08*point;
        roll=-.085*point+.052*dip;
        arm=-.18*point+.08*dip;
        bob=-9*point+7*dip;
        tx+=.18*point+(.1-.24*page)*attentive;
        ty-=.19*point;
        lid=.48*dip;
      }
      // A glance precedes the neck, and support from the feet is unchanged.
      roll+=tx*.049;
      pitch+=ty*.032;
      pose={pitch,yaw,roll,arm,lift,bob};
      if((flipping || oldPage) && reading){
        if(!paper)paper=leaf(f.rig,kind);
        paper(page,lift+bob);
        oldPage=flipping?page:0;
      }
      const active=flipping || won<2450;
      return {tx,ty,lid,active,next:reading?scheduled:Infinity};
    },
    render(changed){
      if(!pose || (!changed && previous && Object.keys(pose).every(key=>previous[key]===pose[key])))return;
      previous=pose;
      if(f.skin===undefined)f.skin=skeleton(f,kind)||null;
      if(f.skin)f.skin.draw(pose,changed);
      else {
        const lean=Math.max(-2,Math.min(2,pose.roll/rad*.25));
        f.rig.style.setProperty('--lean',lean+'deg');
      }
    }
  };
}
