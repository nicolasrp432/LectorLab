import { poseFor, paint } from './peter-features.js';
import { skeleton } from './peter-skeleton.js';

const mix = (a,b,t) => a+(b-a)*t;
const move = (x,y) => `translate3d(${x}px,${y}px,0)`;

// The encounter has no clock of its own. Gaze, body, light and flight are
// functions of the same scroll position, even on a seek from the exercise.
export function encounter(frame, memo, ease) {
  const stage = frame.querySelector('.voy-meet');
  const pier = stage.querySelector('.voy-pier');
  const peter = stage.querySelector('.voy-friend');
  const flame = peter.querySelector('.voy-flame');
  const dust = frame.querySelector('.voy-glints');
  const glints = [...dust.children];
  const rig = peter.querySelector('.p-rig');
  const img = rig.querySelector('img');
  const canvas = rig.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const actor = {img, rig, canvas, ctx, plate:{left:0,top:0,width:'100%',height:'100%'}};
  if (ctx) {
    ctx.bounds = [200,30,192,145];
    ctx.translate(-200,-30);
  }
  let w,h,pw,ph,lift,size,unit,foot,center,baseWidth,last;
  function measure(width,height,pageWidth,pageHeight,offset) {
    w=width; h=height; pw=pageWidth; ph=pageHeight; lift=offset;
    size = Math.min(w*.78,h*.716,(h-51)*.755);
    foot = Math.min(.92*h, h-49);
    center = w*.5 - Math.min(w*.052,size*.135);
    baseWidth = Math.max(50, Math.min(100, innerWidth*.07));
    unit = size/625;
    peter.style.width = size+'px';
    actor.skin?.resize();
  }
  const beat = (t,a,b,c,hold=b) => ease(t,a,b)*(1-ease(t,hold,c));
  function pose(t) {
    const look = ease(t,.366,.426), follow = ease(t,.617,.71);
    const offer = beat(t,.37,.45,.64,.532);
    const nod = beat(t,.519,.552,.603);
    const breath = Math.sin((t-.3)*26);
    const swing = Math.sin((t-.398)*42)*offer;
    const motion = {
      pitch:.118*(1-look)-.038*look+.14*nod+.085*follow,
      yaw:.07*look-.16*follow,
      roll:.085*(1-look)-.056*look+.091*nod-.04*follow,
      arm:.075*swing, lift:-19*offer+3*nod, bob:2*breath+3*nod
    };
    if (ctx && img.naturalWidth===625) {
      if (actor.skin === undefined) actor.skin = skeleton(actor,'lantern') || null;
      const glance = ease(t,.344,.377);
      paint(ctx,img,poseFor(img),{
        x:.11-.1*glance-.19*follow,
        y:.27-.32*glance+.13*nod+.26*follow,
        lid:Math.max(beat(t,.34,.347,.36),beat(t,.539,.547,.562)),
        jaw:0,round:0
      });
      if (actor.skin) actor.skin.draw(motion,true);
      else rig.style.setProperty('--lean',motion.roll*.26+'rad');
    }
    flame.style.transform = move(-119*Math.sin(motion.arm)*unit,(motion.lift+motion.bob)*unit);
    flame.style.opacity = .58+.38*offer+.04*breath;
  }
  img.addEventListener('load',()=>{ if (last!=null) pose(last); },{once:true});

  function render(t,endX,endY) {
    const active = t>.222 && t<.8;
    stage.hidden = !active || t>=.747;
    dust.hidden = !active;
    if (!active) {
      if (last!=null) {
        memo.removeAttribute('style');
        memo.classList.remove('voy-lit');
      }
      last = null;
      return false;
    }
    last=t;
    const spread = ease(t,.27,.374);
    const out = ease(t,.632,.747);
    const push = ease(t,.31,.681);
    const arrival = ease(t,.29,.375);
    const bow = beat(t,.455,.493,.541);
    const liftOff = beat(t,.534,.571,.639);
    const float = Math.sin((t-.42)*32);
    const fly = ease(t,.606,.8);
    const arc = Math.sin(Math.PI*fly);
    const rise = ease(t,.327,.423);
    const pop = beat(t,.403,.421,.449);
    const scale = .94+.12*push;
    const side = size*scale;
    const px = center-size*(.5+.09*(1-arrival)+.105*out);
    const py = foot-size+size*(.15*(1-arrival)+.16*out);
    if (!stage.hidden) {
      stage.style.opacity = ease(t,.222,.276)*(1-out);
      stage.style.clipPath = spread===1 ? 'none' :
        `inset(${((h-ph)*.5+lift)*(1-spread)}px ${(w*.5-pw)*(1-spread)}px ${((h-ph)*.5-lift)*(1-spread)}px round 6px)`;
      pier.style.transform = `scale(${1.105-.105*spread+.056*push})`;
      peter.style.transform = move(px,py)+' scale('+scale+')';
      peter.style.opacity = ease(t,.307,.36);
      stage.style.setProperty('--dawn', Math.sin(out*Math.PI)*.74);
      pose(t);
    }

    // Memo follows the ember up the right side of the lantern. Eyes lead
    // the turn, then a short bow, Peter's answer and a glance at the path.
    const mx = px+size*.5+side*(.307+.123*rise-.018*bow+.021*liftOff);
    const my = py+size-side*(.615+.364*rise+.011*float-.052*bow+.029*liftOff);
    const x = mix(mx,endX,fly)+arc*size*.074;
    const y = mix(my,endY,fly)-arc*size*(w>h ? .288 : .222);
    const turn = ease(t,.565,.61);
    const tilt = (-12+15*rise-14*bow+8*liftOff-6*float)*(1-fly)-arc*15;
    const width = mix(side*.267*(.14+.86*rise+.06*pop),baseWidth,fly);
    const blink = Math.max(beat(t,.415,.422,.434),beat(t,.573,.58,.591));
    const smile = beat(t,.45,.47,.552,.533);
    memo.style.transform = move(x,y)+` translate(-50%,-82%) rotate(${tilt}deg) scale(${width/baseWidth})`;
    memo.style.opacity = ease(t,.334,.37);
    memo.style.visibility = t>.334 ? 'visible':'hidden';
    memo.style.setProperty('--look',`translate(${(-11+turn*5)*(1-fly)}px,${(4+bow*4+turn*6)*(1-fly)}px)`);
    memo.style.setProperty('--blink',1-blink*.96);
    memo.style.setProperty('--smile',smile);
    memo.style.setProperty('--shine',1-fly);
    memo.classList.add('voy-lit');

    // The light remains attached to the palm until the bow is complete.
    const give = ease(t,.51,.61);
    const glowX = mix(px+size*.5+side*.307,x-width*.28,give);
    const glowY = mix(py+size-side*(.608+.03*beat(t,.37,.45,.64,.532)),y-width*.065,give);
    const intensity = ease(t,.303,.365)*(1-ease(t,.722,.8));
    glints.forEach((star,i)=>{
      const phase = i*2.4+t*8;
      const r = i ? side*(.082+.017*i)*(1-.67*fly) : 0;
      const a = i ? (.52+.44*Math.sin(i*9+t*42))*intensity : intensity;
      const dx = Math.cos(phase)*r+arc*i*size*.012;
      const dy = Math.sin(phase)*r*.94-arc*i*size*.014;
      star.style.opacity = a;
      star.style.transform = move(glowX+dx,glowY+dy)+` rotate(${phase}rad) scale(${unit*(i ? .75+a : 1+give*.5)})`;
    });
    return true;
  }
  function reset() {
    last=null;
    memo.classList.remove('voy-lit');
    stage.hidden=dust.hidden=true;
  }
  return {measure,render,reset};
}
