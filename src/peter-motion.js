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

// Use the same clock as the eyes. Timed actions sleep between movements.
// The first pass of a page is automatic, later turns can be requested.
export function bodyFor(f){
  const model=actor(f.img);
  if(!model)return;
  const {stage,kind,award}=model;
  const reader=kind==='reader',stamp=kind==='seal';
  const reading=!award&&!stamp;
  let entered,scheduled,turn=-Infinity,ack=-Infinity,win=-Infinity;
  let cue,paper,oldPage=0,look=0,previous,pose,interest=-Infinity;
  const start=now=>{
    turn=now;
    scheduled=now+14500+Math.random()*8000;
  };
  return {
    stop(){
      entered=0;
      turn=ack=win=interest=-Infinity;
      oldPage=look=0;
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
        if(now-signal.at<1800){
          if(signal.name==='hello')ack=now;
          if(signal.name==='near' && now-interest>2500)interest=now;
          if(signal.name==='turn'){
            ack=-Infinity;
            if(now-turn>1690)start(now);
          }
          if(signal.name==='win')win=now;
        }
      }
      const salute=now-ack;
      const won=now-win;
      const speaking=voiced?beat(accent,0,180,590):0;
      const open=reader && !!stage.querySelector('.dusk-hello[aria-expanded=true]');
      const hidden=!reader && reading && stage.classList.contains('guided');
      if(hidden || (stamp && stage.dataset.view!=='won' && !voiced)){
        if(previous)this.stop();
        pose=null;
        return {tx,ty,next:Infinity};
      }
      const recent=salute<2900;
      const listen=reader && (open||recent||voiced);
      if(reading && now>=scheduled && !listen)start(now);
      if(listen)scheduled=now+5300;
      const elapsed=now-turn;
      const flipping=elapsed<1690;
      const page=ease((elapsed-219)/1280);
      const liftPage=beat(elapsed,0,670,1650);
      const liftGaze=listen?1:0;
      look+=(liftGaze-look)*(1-Math.exp(-dt/(listen?155:260)));
      if(Math.abs(liftGaze-look)<.004)look=liftGaze;
      const dip=beat(won,260,550,900)+.46*beat(won,1020,1240,1580);
      const eyesUp=beat(won,280,820,2370);
      const point=beat(won,100,650,2100);
      const press=beat(won,260,724,970)-1.51*beat(won,796,970,1290);
      const curiosity=beat(salute,170,700,2450);
      const tilt=beat(now-interest,70,540,1680)*(1-look);
      const inclined=reading ? (1-look)*ease((now-entered-540)/940) : 0;
      const attentive=flipping?beat(elapsed,65,360,1580):0;
      let pitch=0,yaw=0,roll=0,arm=0,lift=0,bob=0,lid=0;
      if(reader){
        pitch=.375*inclined-.038*look+.043*speaking+.025*liftPage;
        yaw=.36*inclined+.092*look;
        roll=-.225*inclined-.12*curiosity-.045*look+.034*speaking+.087*tilt;
        lift=-8*liftPage+5*look;
        bob=-5*look-4*curiosity;
        // Shift fixation immediately. The heavier head follows with damping.
        tx=tx*.52+(listen ? .2 : .46*inclined)+(.1-.20*page)*attentive;
        ty=ty*.4+(listen ? -.10 : .54*inclined);
        lid=.105*inclined;
      }else if(stamp){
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
        pitch=.21*inclined+.18*dip-.08*point;
        yaw=-.13*inclined;
        roll=.095*inclined-.085*point+.052*dip;
        arm=-.18*point+.08*dip;
        bob=-9*point+7*dip;
        tx+=.18*point+(.1-.24*page)*attentive;
        ty+=.38*inclined-.19*point;
        lid=.48*dip;
      }
      // A glance precedes the neck, and support from the feet is unchanged.
      roll+=tx*.049;
      pitch+=ty*.032;
      pose={pitch,yaw,roll,arm,lift,bob};
      if((flipping || oldPage) && reading){
        if(!paper)paper=leaf(f.rig,kind);
        if(page>.09 && oldPage<=.09 && page<.5 && reader) sound('paper',1);
        paper(page,lift+bob);
        oldPage=flipping?page:0;
      }
      const active=flipping || look!==liftGaze || (reading && now-entered<1850) ||
        salute<2950 || won<2450 || now-interest<1730;
      return {tx,ty,lid,active,next:reading&&!listen?scheduled:Infinity};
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
