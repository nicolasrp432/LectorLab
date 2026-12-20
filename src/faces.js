import { bodyFor } from './peter-motion.js';
import { poseFor, paint } from './peter-features.js';
import './faces.css';

let speech, wake;
export function speaker(job){
  speech=job;
  wake?.();
}

const selector=[
  '.p-actor','.p-prize img','.dusk-peter img','.lib-peter img','.lib-reader img','.studio-peter img',
  '.night-actor.otter img','img.night-duo','.book-invite-art img:first-child',
  '.at-peter img','.quick-intro img','.peter-guide img','.peter-quote img'
].join(',');
const clamp=n=>Math.min(1,Math.max(-1,n));
const ease=t=>t*t*(3-2*t);
function blink(ms){
  if(ms<0 || ms>=245)return 0;
  if(ms<82)return ease(ms/82);
  return ms<107?1:ease((245-ms)/138);
}

// A small transparent overlay in source coordinates. The parent carries
// the actor's existing GSAP/CSS transforms, so both layers move as one.
function register(img,pose){
  const rig=document.createElement('span');
  rig.className='p-rig';
  if(img.classList.contains('night-duo')){
    img.classList.remove('night-duo');
    rig.classList.add('night-duo');
  }
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  canvas.className='p-expression';
  img.before(rig);
  rig.append(img,canvas);
  const [a,b,m]=pose;
  const left=a[0]-2*a[2],top=Math.min(a[1]-2*a[3],b[1]-2*b[3]);
  const bottom=Math.max(a[1]+2*a[3],b[1]+2*b[3],m?m[1]+m[3]:0);
  canvas.width=Math.max(b[0]+2*b[2],m?m[0]+m[3]*1.3:0)-left;
  canvas.height=bottom-top;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  ctx.bounds=[left,top,canvas.width,canvas.height];
  ctx.translate(-left,-top);
  const face={img,canvas,pose,ctx,rig,dialog:rig.closest('dialog')};
  face.body=bodyFor(face);
  face.fit=()=>{
    const w=img.clientWidth,h=img.clientHeight,iw=img.naturalWidth,ih=img.naturalHeight;
    if(!iw || !w || !h)return;
    const css=getComputedStyle(img);
    const [px,py]=css.objectPosition.split(' ').map(v=>parseFloat(v)/100);
    let sx=w/iw,sy=h/ih;
    if(css.objectFit==='cover')sx=sy=Math.max(sx,sy);
    if(css.objectFit==='contain')sx=sy=Math.min(sx,sy);
    Object.assign(canvas.style,{
      left:((w-iw*sx)*px+left*sx)+'px',top:((h-ih*sy)*py+top*sy)+'px',
      width:canvas.width*sx+'px',height:canvas.height*sy+'px'
    });
    face.plate={left:((w-iw*sx)*px)+'px',top:((h-ih*sy)*py)+'px',width:iw*sx+'px',height:ih*sy+'px'};
    face.skin?.resize();
    face.ready=true;
  };
  img.addEventListener('load',()=>{face.fit();wake?.();},{once:true});
  return face;
}

export function setupFaces(motion){
  if(!window.ResizeObserver || !window.IntersectionObserver)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const faces=new Map(),visible=new Set();
  let frame,timer,previous=0,attention,glance=0,nextLook=0,gx=0,gy=0;
  let lidAt=performance.now()+1780,reactAt=-2000,lastAccent=0,quietSince=0;
  const still=()=>document.hidden || motion?.stopped || reduced.matches ||
    document.documentElement.dataset.motion==='off';
  const reset=f=>{
    f.ctx.clearRect(...f.ctx.bounds);
    f.body?.stop();
    f.x=f.y=0;
    f.last=null;
  };
  const resized=new ResizeObserver(entries=>{
    for(const {target} of entries)faces.get(target)?.fit();
    wake();
  });
  const seen=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      const f=faces.get(target);
      if(!f)continue;
      if(isIntersecting)visible.add(f);
      else {visible.delete(f);reset(f);}
    }
    wake();
  });
  function tick(now){
    frame=0;
    if(still()||!visible.size)return;
    const dt=Math.max(0,Math.min(90,now-previous));previous=now;
    const active=document.querySelector('dialog[open]');
    const talking=speech?.holder;
    const sound=talking?speech.articulate(speech.audio.currentTime-speech.start):null;
    if(sound && sound.jaw>.18){
      if(now-quietSince>170 && now-lastAccent>900){
        // Catch the listener's eye on a phrase entrance.
        lastAccent=now;
        nextLook=now+750;
      }
      quietSince=now;
    }else if(sound && now-quietSince>125 && now-lastAccent>650 && lidAt-now<1300 && lidAt>now){
      lidAt=now;
    }
    if(now>lidAt+255)lidAt=now+2450+Math.random()*3300;
    if(now>=nextLook){
      nextLook=now+1100+Math.random()*2300;
      glance=Math.random()>.4?1:0;
      gx=glance*(Math.random()-.5)*.24;
      gy=glance*(Math.random()-.5)*.16;
    }
    if(attention && now>=attention.until)attention=null;
    const lid=blink(now-lidAt);
    const smile=now-reactAt;
    let moving=false,nextPose=Infinity;
    for(const f of visible){
      if(!f.ready || (active && active!==f.dialog))continue;
      const isVoice=talking?.contains(f.img);
      const engaged=attention && now<attention.until;
      let tx=gx,ty=gy;
      if(engaged){
        const r=f.canvas.getBoundingClientRect();
        tx=.21*clamp((attention.x-r.left-r.width/2)/Math.max(100,r.width));
        ty=.17*clamp((attention.y-r.top-r.height*.36)/Math.max(100,r.height));
      }
      if(isVoice && now-lastAccent<700){
        tx=f.pose[0][4]>30 ? .2 : -.12;
        ty=-.21;
      }
      const body=f.body?.update(now,dt,tx,ty,isVoice,now-lastAccent);
      if(body){
        tx=body.tx;ty=body.ty;
        nextPose=Math.min(nextPose,body.next);
        moving ||= body.active;
      }
      // Fast acquisition, slower release. Smooth independently of frame rate.
      const k=1-Math.exp(-dt/(engaged||isVoice?48:86));
      f.x=(f.x||0)+k*(tx-(f.x||0));
      f.y=(f.y||0)+k*(ty-(f.y||0));
      const state={
        x:Math.round(f.x*200)/200,y:Math.round(f.y*200)/200,
        lid:Math.max(lid,body?.lid||0,smile>=0&&smile<620 ? .13*Math.sin(Math.PI*smile/620):0),
        jaw:isVoice?sound.jaw:0,round:isVoice?sound.round:0
      };
      const changed=!f.last || Object.keys(state).some(key=>state[key]!==f.last[key]);
      if(changed){
        paint(f.ctx,f.img,f.pose,state);
        f.last=state;
      }
      f.body?.render?.(changed);
      if(Math.abs(f.x-tx)+Math.abs(f.y-ty)>.004 || isVoice)moving=true;
    }
    if(moving || (now>=lidAt && now<=lidAt+255) || smile<620)frame=requestAnimationFrame(tick);
    else timer=setTimeout(wake,Math.max(12,Math.min(nextPose,nextLook,lidAt,attention?.until??Infinity)-now));
  }
  wake=()=>{
    clearTimeout(timer);
    if(still() || !visible.size){
      cancelAnimationFrame(frame);frame=0;
      for(const f of visible)reset(f);
    }else if(!frame)frame=requestAnimationFrame(tick);
  };
  function add(root){
    const images=root.matches?.(selector)?[root]:root.querySelectorAll(selector);
    for(const img of images){
      if(faces.has(img))continue;
      const pose=poseFor(img);
      if(!pose)continue;
      const f=register(img,pose);
      if(!f)continue;
      faces.set(img,f);
      resized.observe(img);seen.observe(img);
    }
  }
  add(document);
  // Light changes and letters can replace their plates without a navigation.
  new MutationObserver(changes=>{
    let update=false;
    for(const change of changes){
      if(change.type==='attributes')update=true;
      for(const el of change.addedNodes)if(el.nodeType===1)add(el);
    }
    for(const [img,f] of faces){
      if(img.isConnected)continue;
      f.skin?.release();
      resized.unobserve(img);seen.unobserve(img);faces.delete(img);visible.delete(f);
    }
    if(update)wake();
  }).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  function attend(e){
    if(!visible.size || still() || (e.type==='pointermove' && e.pointerType==='touch'))return;
    const now=performance.now(),react=e.type!=='pointermove';
    if(!react && attention && now-attention.at<70)return;
    const r=e.type==='focusin'?e.target.getBoundingClientRect():null;
    attention={at:now,until:now+(react?1150:690),x:r?r.left+r.width/2:e.clientX,y:r?r.top+r.height/2:e.clientY};
    if(react && now-reactAt>1100){
      reactAt=now;
      if(now-lidAt>300 || lidAt-now>320)lidAt=now+145;
    }
    wake();
  }
  for(const name of ['pointermove','pointerdown','focusin'])document.addEventListener(name,attend,{passive:true});
  document.addEventListener('peter:gesture',wake);
  document.addEventListener('visibilitychange',wake);
  window.addEventListener('resize',()=>{for(const f of visible)f.fit();wake();});
  motion?.onChange(wake);
  reduced.addEventListener('change',wake);
}
