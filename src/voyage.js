import './voyage.css';
import { encounter } from './lantern.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const mix = (a, b, t) => a + (b - a) * t;
const clamp = t => Math.max(0, Math.min(1, t));
function ease(t, from, to) {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
}
function opacity(element, value) {
  element.style.opacity = value;
  element.style.visibility = value > 0 ? 'visible' : 'hidden';
}
const place = (x, y, scale = 1) => `translate3d(${x}px,${y}px,0) scale(${scale})`;

// The two coast panels keep the original engraving's aspect ratio. Only the
// empty strip of paper between them changes width as the camera moves in.
function camera(root) {
  const get = name => root.querySelector('.voy-' + name);
  const frame = get('frame'), volume = get('volume'), sun = get('sun');
  const cover = get('cover'), leaf = get('leaf'), atlas = get('atlas'), stack = get('stack');
  const strips = Array.from(leaf.querySelectorAll('.voy-strip'));
  const ribbon = get('ribbon');
  const panorama = get('panorama'), fold = get('fold'), intro = get('intro');
  const west = get('panorama .voy-west'), east = get('panorama .voy-east');
  const light = get('panorama .voy-light'), title = get('title'), compass = get('title .voy-rose');
  const reveal = get('reveal'), line = get('line'), chart = get('chart');
  const haze = get('haze'), halo = get('halo');
  const memo = get('memo'), origin = get('origin'), meter = get('meter i');
  const captions = Array.from(title.children).filter(el => el !== compass);
  const flight = get('flight'), hud = get('hud');
  const dock = root.querySelector('.ll-dock'), seat = root.querySelector('.ll-seat');
  const card = root.querySelector('.ll-case');
  const wake = get('wake'), trail = [...wake.children];
  const friends = encounter(frame, memo, ease);
  let seatX, seatY, memoScale;
  let w, h, portrait, pw, ph, startScale, points, ratio, lift;

  function measure() {
    w = frame.clientWidth;
    h = frame.clientHeight;
    // The slot and its paper have no transformed ancestors. Measure only
    // on layout changes, even when the actor is still out over the coast.
    const dest = seat.getBoundingClientRect();
    seatX = dest.left - dock.getBoundingClientRect().left + dest.width * .5;
    // Exclude the paper's temporary entrance transform from the resting position.
    seatY = dest.top - card.getBoundingClientRect().top + card.offsetTop + dest.height * .82;
    memoScale = dest.width / Math.max(50, Math.min(100, innerWidth * .07));
    portrait = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const compact = h < 480;
    // Leave room beneath the turning edge, including in landscape phones.
    lift = -Math.max(22, h * .04);
    ph = Math.min(h * (compact ? .51 : .645), w * .665);
    pw = ph * 2 / 3;
    const initialHeight = portrait ? Math.min(h * .5, w * .93, h - 190) : Math.min(h * (compact ? .55 : .65), w * .54);
    friends.measure(w, h, pw, ph, lift);
    startScale = Math.max(.45, initialHeight / ph);
    frame.style.setProperty('--pw', pw + 'px');
    frame.style.setProperty('--ph', ph + 'px');
    frame.style.setProperty('--distance', Math.max(720, ph * 3.3) + 'px');
    // Keep both margins available on a narrow phone. Enlarge the artwork
    // on wide screens without cropping the lantern or the sailboat.
    ratio = Math.max(1, Math.min(1.47, w / h * .71));
    const extent = Math.min(w * .275, h * ratio * .285);
    const x0 = extent * .87;
    const y0 = h * .755;
    const x1 = w - Math.min(w * .34, h * ratio * .204);
    const y1 = h * ratio * .205;
    const d = portrait
      ? `M${x0} ${y0} C${w*.48} ${h*.842} ${w*.83} ${h*.80} ${w*.85} ${h*.67}
         S${w*.926} ${h*.36} ${w*.51} ${h*.29} S${w*.47} ${h*.141} ${x1} ${y1}`
      : `M${x0} ${y0} C${w*.30} ${h*.88} ${w*.77} ${h*.84} ${w*.758} ${h*.60}
         S${w*.66} ${h*.19} ${x1} ${y1}`;
    halo.setAttribute('d', d);
    line.setAttribute('d', d);
    reveal.setAttribute('d', d);
    origin.style.transform = place(x0 - 7, y0 - 7);
    // Compute the arc-length lookup only on resize, never on a scroll frame.
    const length = line.getTotalLength();
    points = Array.from({length: 181}, (_, i) => line.getPointAtLength(length*i/180));
  }

  function approach(time, left, top) {
    const t = ease(time, .035, .73);
    const arc = Math.sin(Math.PI * t);
    return {
      x: mix(left, seatX, t) - arc * Math.min(w * .155, 125),
      y: mix(top, seatY + (1-time)*h, t) - arc * Math.min(h*.18, 115),
      arc, size: mix(1, memoScale, t) + arc*.17,
    };
  }

  function paint(t, landing) {
    // Let the last spread breathe while the two guides meet. The paper
    // resumes its zoom underneath the pier before the light dissolves.
    const p = t < .265 ? t * .503 / .265
      : t < .575 ? .503
      : t < .8 ? mix(.503, .785, clamp((t-.575)/.058))
      : mix(.785, 1, (t-.8)/.2);
    const open = ease(p, 0, .28);
    const flatten = ease(p, .13, .484);
    const zoom = ease(p, .505, .785);
    const travel = ease(p, .785, .995);
    const x = mix(portrait ? -pw * startScale / 2 : w * .203 - pw * startScale / 2, 0, open);
    const y = mix(portrait ? h * .062 : lift, lift, open);
    const scale = mix(startScale, 1, open);
    opacity(intro, 1 - ease(p, 0, .133));
    intro.style.transform = portrait
      ? `translateY(${-open * 80}px)`
      : `translate3d(${-open*170}px,-50%,0)`;
    sun.style.transform = place(x + pw * scale * (portrait ? -.27 : -.09), y, scale * (1.62 + open * .6));
    opacity(sun, .8 * (1 - ease(p, .03, .29)));
    // A hard cover and two sheets share a spine. The hinge moves down
    // through the stack, keeping the final printed verso above the jacket.
    if (p <= .51) {
      volume.style.transform = place(x,y,scale) + ` rotateX(${mix(8,0,flatten)}deg) rotateY(${mix(-13,0,flatten)}deg) rotateZ(${mix(portrait ? 4 : 7,0,flatten)}deg)`;
      const a = ease(p, .025, .32), b = ease(p, .14, .411), c = ease(p, .23, .486);
      cover.style.transform = `translateZ(${mix(5,-5,a)}px) rotateY(${-180*a}deg)`;
      leaf.style.transform = `translateZ(${mix(2.5,-2.5,b)}px) rotateY(${-180*b}deg)`;
      // Approach a circular arc near the vertical, flat again at rest.
      const bend = 5 * Math.sin(Math.PI * b);
      for (let i=0; i<strips.length; i++) {
        strips[i].style.transform = `rotateY(${i ? bend : -bend*3.5}deg)`;
      }
      ribbon.style.transform = `translate3d(0,${-61*ease(p,.04,.235)}%, -1px)`;
      atlas.style.transform = `translateZ(${mix(1,-.15,c)}px) rotateY(${-180*c}deg)`;
      stack.style.transform = `translate3d(${9*(1-a)}px,5px,-7px)`;
      leaf.style.setProperty('--shade', Math.sin(Math.PI * b) * .19);
      atlas.style.setProperty('--shade', Math.sin(Math.PI * c) * .2);
    }
    volume.style.visibility = p < .503 ? 'visible' : 'hidden';
    panorama.style.visibility = p >= .503 ? 'visible' : 'hidden';
    if (p >= .503) {
      const dx = (w/2 - pw) * (1-zoom);
      const dy = ((h-ph) * .5 + lift) * (1-zoom);
      const bottom = dy - 2*lift*(1-zoom);
      const size = mix(ph / h, ratio, zoom);
      panorama.style.clipPath = `inset(${dy}px ${dx}px ${bottom}px round ${6*(1-zoom)}px)`;
      west.style.transform = place(dx,dy,size);
      east.style.transform = place(-dx,dy,size);
      fold.style.opacity = 1 - ease(p, .508, .67);
      haze.style.opacity = zoom;
      light.style.transform = `rotate(${mix(-37,18, ease(p,.54,1))}deg)`;
    }
    const enter = ease(t, .753, .834);
    const leave = ease(landing, 0, .45);
    opacity(title, ease(t, .723, .792) * (1-leave));
    for (const child of captions) child.style.opacity = enter;
    title.style.transform = `translate(-50%,${-20-30*enter-42*leave}%) scale(${.82+enter*.18})`;
    compass.style.transform = `rotate(${-90+travel*110}deg)`;
    opacity(chart, ease(t,.727,.793) * (1-ease(landing,0,.62)));
    reveal.style.strokeDashoffset = 1 - travel;
    const n = Math.min(179, Math.floor(travel*180));
    const s = 180*travel - n;
    const left = mix(points[n].x,points[n+1].x,s);
    const top = mix(points[n].y,points[n+1].y,s);
    const hop = Math.sin(travel*8*Math.PI);
    // One Memo. The last part of the arc follows the physical sheet, so
    // reversing the wheel or touching the screen also reverses the landing.
    const docked = landing >= .87;
    const tracing = landing > .09 && landing < .81;
    wake.hidden = !tracing;
    if (tracing) {
      // The end of the printed route separates into a short dotted wake.
      const strength = ease(landing,.09,.3) * (1-ease(landing,.58,.81));
      trail.forEach((dot,i) => {
        const pos = approach(landing - (i+1)*.025, left, top);
        dot.style.transform = place(pos.x, pos.y - Math.min(34,h*.045), strength*(1-i*.09));
      });
    }
    const host = docked ? seat : flight;
    if (memo.parentNode !== host) host.append(memo);
    const together = friends.render(t, left, top);
    if (docked) memo.removeAttribute('style');
    else if (!together) {
      const {x,y,arc,size} = approach(landing, left, top - hop*hop*7);
      const spring = Math.sin(ease(landing,.72,.865)*Math.PI*2);
      memo.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-82%) rotate(${hop*7-arc*13+spring*4}deg) scale(${size*(1+spring*.09)},${size*(1-spring*.12)})`;
      opacity(memo, ease(p,.686,.737));
    }
    opacity(hud, 1-ease(landing,0,.18));
    hud.style.transform = `translateY(${-landing*h}px)`;
    card.style.opacity = ease(landing,.01,.37);
    panorama.style.setProperty('--sea', ease(landing, .12, .95));

    meter.style.transform = `scaleX(${t})`;
    root.classList.toggle('voy-landed', t > .689);
  }
  function reset() {
    wake.hidden = true;
    friends.reset();
    seat.append(memo);
    memo.removeAttribute('style');
    card.style.removeProperty('opacity');
  }
  return { measure, paint, reset };
}

export function setupVoyage(motion) {
  const root = document.getElementById('viaje');
  if (!root || !window.ResizeObserver || !CSS.supports('height: 100svh') || !CSS.supports('transform-style: preserve-3d')) return;
  const play = root.querySelector('.voy-play');
  const label = play.querySelector('span');
  const frame = root.querySelector('.voy-frame');
  const lens = camera(root);
  const gap = root.querySelector('.voy-gap');
  const dock = root.querySelector('.ll-dock');
  const replayButton = dock.querySelector('.ll-replay');
  let progress = 0, landing = 0, crossing, trigger, observer, ride, resizeFrame, scrub;
  let active = false;
  function refreshLabel() {
    const next = ride ? 'Pausar' : progress > .985 ? 'Seguir a Memo' : progress > .01 ? 'Continuar' : 'Abrir el libro';
    if (label.textContent !== next) label.textContent = next;
    play.classList.toggle('is-playing', Boolean(ride));
  }
  function render(value) {
    progress = value;
    lens.paint(landing > 0 ? 1 : value, landing);
    refreshLabel();
  }
  function cancel() {
    ride?.kill();
    ride = null;
    refreshLabel();
  }
  function jump(y) {
    window.scrollTo({top:y, behavior:'instant'});
  }
  function finish() {
    cancel();
    dock.querySelector('#ll-case').focus({preventScroll:true});
  }
  // Manual playback is optional. Native gestures always take priority.
  function run(event) {
    if (!active) return;
    if (ride) return cancel();
    const replay = event.currentTarget === replayButton;
    const start = replay ? 0 : progress;
    const resumeFlight = !replay && landing > 0;
    if (resumeFlight) {
      ride = gsap.to({y:scrollY},{y:crossing.end,duration:Math.max(.35, (1-landing)*1.55),
        ease:'sine.inOut',onUpdate(){ jump(this.targets()[0].y); },onComplete:finish});
      refreshLabel();
      return;
    }
    const cursor = { value: start };
    const previous = scrollY;
    const target = trigger.start + start * (trigger.end - trigger.start);
    ride = gsap.timeline({onComplete:finish});
    if (replay || Math.abs(previous-target) > 3) {
      ride.to({y:previous},{y:target,duration:replay ? .82 : .48,ease:'power2.inOut',
        onUpdate(){ jump(this.targets()[0].y); }});
    }
    ride.to(cursor,{value:1,duration:Math.max(.5, (1-start)*8.8),ease:'none',
      onUpdate(){ jump(mix(trigger.start,trigger.end,cursor.value)); }});
    ride.to(cursor,{value:2,duration:1.55,ease:'sine.inOut',
      onUpdate(){ jump(mix(crossing.start, crossing.end, cursor.value-1)); }}, '+=.36');
    refreshLabel();
  }
  const interrupt = event => {
    if (!ride) return;
    if (event.type === 'keydown') {
      if (event.key === ' ' && play.contains(event.target)) return;
      if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Tab','Escape'].includes(event.key)) cancel();
    } else if (event.type === 'wheel' || !play.contains(event.target)) cancel();
  };
  function destroy() {
    cancel();
    active = false;
    observer?.disconnect();
    cancelAnimationFrame(resizeFrame);
    crossing?.kill();
    trigger?.kill();
    scrub?.kill();
    for (const type of ['pointerdown','wheel','touchstart','keydown']) window.removeEventListener(type,interrupt);
    lens.reset();
    root.classList.remove('is-live','voy-landed');
    frame.querySelectorAll('[style]').forEach(el => {
      if (el.classList.contains('voy-strip')) el.style.removeProperty('transform');
      else el.removeAttribute('style');
    });
    replayButton.hidden = true;
    landing = 0;
    play.hidden = true;
    progress = 0;
  }
  function init(stopped) {
    if (active) destroy();
    if (stopped) { ScrollTrigger.refresh(); return; }
    active = true;
    root.classList.add('is-live');
    replayButton.hidden = false;
    play.hidden = false;
    refreshLabel();
    lens.measure();
    const state = {p:0};
    scrub = gsap.to(state, {p:1, paused:true, ease:'none', onUpdate:()=>render(state.p)});
    trigger = ScrollTrigger.create({
      id: "lectorapp-viaje",
      trigger:root, animation:scrub, scrub:.28,
      start:()=>`top ${parseFloat(getComputedStyle(frame).top)}px`,
      end:()=>'+='+gap.offsetHeight,
      onRefresh:self=>{ lens.measure(); render(self.progress); },
    });
    function move(self) {
      landing = self.progress;
      render(trigger.progress);
    }
    crossing = ScrollTrigger.create({
      trigger:root, start:()=>trigger.end, end:()=>trigger.end + frame.offsetHeight,
      onUpdate:move, onRefresh:move,
    });
    move(crossing);
    observer = new ResizeObserver(()=>{
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(()=>{ if(active) {trigger.refresh(); crossing.refresh();} });
    });
    observer.observe(frame);
    observer.observe(dock);
    observer.observe(dock.querySelector('.ll-case'));
    for(const type of ['pointerdown','wheel','touchstart','keydown']) window.addEventListener(type, interrupt, {passive:true});
  }
  dock.querySelector('.ll-case').addEventListener('click',event => {
    if (active && landing < .98 && event.target.closest('button:not(.ll-view)')) {
      dock.scrollIntoView({block:'start', behavior:'smooth'});
    }
  });
  replayButton.addEventListener('click',run);
  play.addEventListener('click',run);
  motion.onChange(init);
  init(motion.stopped);
  addEventListener('pagehide',()=>{ if (active) destroy(); });
  addEventListener('pageshow', event=>{ if (event.persisted) init(motion.stopped); });
}
