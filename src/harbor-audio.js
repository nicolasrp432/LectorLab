// Original stereo soundscape. Only imported after opting in. Levels are
// relative to the open water at midday. Doors change the mix, not the clock.
const rooms={
  //            swell, foam, wind, ripples, wood, hearth, birds, low-pass Hz
  harbor:       [1, .84, .58, .62, .32, 0, 1, 9600],
  lighthouse:   [.82, .72, 1, .15, .12, 0, .48, 8100],
  deck:         [.68, .47, .61, 1, 1, 0, .33, 7300],
  library:      [.27, .11, .13, 0, .33, .85, .05, 3800],
  cabinet:      [.32, .14, .19, .08, .73, .24, .08, 4600],
  desk:         [.2, .07, .09, 0, .12, .68, 0, 3000],
  reading:      [.13, .045, .05, 0, .06, .25, 0, 1900],
  atlas:        [.38, .25, .48, .27, .12, 0, .2, 6200],
  quiet:        [.055, .02, .02, 0, 0, 0, 0, 1200],
};
export function tide(room,{dawn,day,sunset,'sky-night':night}){
  const [sea,foam,wind,water,wood,fire,gulls,cutoff]=rooms[room]||rooms.quiet;
  return {
    sea:sea*(.82+.18*day+.07*sunset-.24*night),
    foam:foam*(.65+.35*day+.13*dawn-.38*night),
    wind:wind*(.5+.48*day+.23*sunset+.09*night),
    water:water*(.8+.2*dawn+.17*day-.21*night),
    wood:wood*(.55+.24*sunset+.22*night),
    fire:fire*(.38+.18*dawn+.36*sunset+.62*night),
    gulls:gulls*(dawn+.48*day+.16*sunset),
    buoy:(room==='lighthouse'||room==='deck'||room==='harbor')*(.62*sunset+.46*night),
    cutoff:cutoff*(1-.46*night-.14*sunset)
  };
}

const tau=Math.PI*2;
const between=(lo,hi)=>lo+Math.random()*(hi-lo);
const jitter=()=>Math.random()*2-1;
const rate=24000;

// Close sounds are little clusters of impacts, friction and resonances.
// Render only a few milliseconds of PCM per gesture. No per-frame audio work.
function texture(ctx,seconds,draw){
  const buffer=ctx.createBuffer(1,Math.ceil(rate*seconds),rate);
  const a=buffer.getChannelData(0);
  const add=(start,length,sample)=>{
    const first=Math.round(start*rate),end=Math.min(a.length-first,Math.ceil(length*rate));
    for(let i=0;i<end;i++)a[first+i]+=sample(i/rate,i/end);
  };
  function ring(at,f,amp,decay,bend=0){
    add(at,decay*6,t=>amp*Math.sin(tau*t*(f+bend*t))*Math.exp(-t/decay));
  }
  function rub(at,duration,amp,bright=.5){
    let low=0,base=0;
    add(at,duration,(t,p)=>{
      low+=bright*(jitter()-low);
      base+=.08*(low-base);
      return (low-base)*amp*Math.sin(Math.PI*p);
    });
  }
  draw(add,ring,rub);
  return buffer;
}

function foley(ctx,name){
  if(name==='gull')return texture(ctx,1.9,add=>{
    const f=between(755,900);
    for(const [at,len,scale] of [[0,.66,1],[.84,.47,.87],[1.44,.32,.82]]){
      if(at>1 && Math.random()<.54)break;
      let phase=0;
      add(at,len,(t,x)=>{
        const pitch=f*scale*(.78+.42*(1-Math.exp(-x*16))-.63*x*x+.016*Math.sin(40*t)+.014*jitter());
        phase+=tau*pitch/rate;
        const breath=Math.sin(Math.PI*x)**1.35*(.78+.15*Math.sin(67*t)+.07*jitter());
        return breath*(Math.sin(phase)+.44*Math.sin(2*phase)+.19*Math.sin(3*phase)+.1*jitter())*.16;
      });
    }
  });
  if(name==='buoy')return texture(ctx,2.9,(add,ring,rub)=>{
    const f=between(350,407);
    rub(.003,.031,.083,.4);
    for(const [ratio,amp,time] of [[1,.034,.49],[1.008,.016,.47],[2.66,.018,.29],[4.12,.009,.15]]){
      ring(.007,f*ratio,amp,time);
    }
  });
  if(name==='creak')return texture(ctx,1.22,(add,ring,rub)=>{
    const f=between(125,215);
    rub(.03,.89,.032,.17);
    for(let t=0;t<.85;){
      const tension=Math.sin(t*3.68);
      const volume=between(.009,.046)*tension;
      ring(t,f*(.93+.1*tension),volume,.024);
      ring(t,f*2.71,volume*.43,.016);
      t+=between(.018,.056)/(1+.96*tension);
    }
    ring(.87,f*.68,.048,.045);
  });
  if(name==='lap')return texture(ctx,1.42,(add,ring,rub)=>{
    rub(0,.71,.075,.22);
    for(let i=0;i<88;i++){
      const t=between(.02,.99), f=between(320,2100);
      ring(t,f,between(.006,.049)*Math.sin(Math.PI*t),between(.003,.017),f*3);
    }
    rub(.51,.89,.037,.42);
  });
  if(name==='ember')return texture(ctx,.34,(add,ring,rub)=>{
    for(let i=0;i<6;i++)rub(Math.random()**3*.25,between(.002,.018),between(.014,.081),.72);
    ring(0,between(250,470),.038,.017);
  });
  if(name==='nib')return texture(ctx,.84,(add,ring,rub)=>{
    for(const [a,d] of [[0,.13],[.15,.052],[.25,.17],[.435,.064],[.54,.06],[.63,.19]]){
      rub(a,d,.145,.45);
      for(let j=0;j<14;j++)rub(a+Math.random()*d,.007,between(.015,.09),.83);
    }
  });
  if(name==='seal'||name==='wax')return texture(ctx,.45,(add,ring,rub)=>{
    if(name==='wax'){
      rub(.01,.056,.26,.45);rub(.055,.014,.45,.69);rub(.084,.04,.16,.53);
      ring(.054,525,.084,.013);ring(.055,203,.13,.021);
    }else{
      rub(0,.024,.42);ring(0,118,.24,.064);ring(.002,254,.15,.04);
      ring(.009,388,.089,.023);rub(.14,.059,.11,.29);
    }
  });
  return texture(ctx,.68,(add,ring,rub)=>{
    rub(0,.19,.076,.4);rub(.09,.34,.15,.29);rub(.33,.22,.076,.53);
    for(let i=0;i<52;i++){
      const t=between(.055,.5);
      rub(t,between(.003,.02),between(.018,.15)*Math.sin(6.1*t),.59);
    }
    for(const t of [.135,.213,.37]){
      ring(t,between(127,214),.072,.022,-420);
      rub(t,.04,.12,.19);
    }
    rub(.47,.032,.15,.23);ring(.47,109,.075,.031);
  });
}

export function createHarbor(ctx){
  const now=()=>ctx.currentTime;
  const gain=(level,out)=>{
    const g=ctx.createGain();g.gain.value=level;g.connect(out);return g;
  };
  function filter(type,freq,q,out){
    const node=ctx.createBiquadFilter();
    node.type=type;node.frequency.value=freq;node.Q.value=q;
    node.connect(out);return node;
  }
  const master=gain(0,ctx.destination);
  let meter;
  function levels(data){
    if(!meter){
      meter=ctx.createAnalyser();
      meter.fftSize=1024;
      meter.smoothingTimeConstant=.72;
      master.connect(meter);
    }
    meter.getByteFrequencyData(data);
  }
  const air=filter('lowpass',7000,-3,master);
  const groups={};
  for(const key of ['sea','foam','wind','water','wood','fire','gulls','buoy'])groups[key]=gain(0,air);
  const detail=gain(.67,master);
  // Two very quiet, unequal early reflections give the desk some depth.
  function pan(pos,out){
    if(!ctx.createStereoPanner)return out;
    const node=ctx.createStereoPanner();node.pan.value=pos;node.connect(out);return node;
  }
  for(const [time,x] of [[.031,-.52],[.053,.51]]){
    const echo=ctx.createDelay(.1);echo.delayTime.value=time;
    echo.connect(gain(.105,pan(x,master)));detail.connect(echo);
  }
  function source(buffer,out,speed,at=now(),loop=false){
    const node=ctx.createBufferSource();
    node.buffer=buffer;node.loop=loop;node.playbackRate.value=speed;node.connect(out);
    node.start(at,loop?Math.random()*buffer.duration:0);return node;
  }
  const noise=ctx.createBuffer(2,rate*6,rate);
  for(let n=0;n<2;n++){
    const channel=noise.getChannelData(n);
    for(let i=0;i<channel.length;i++)channel[i]=jitter();
  }
  function tideBed(bus,high,low,volume,speed,period){
    const level=gain(volume,bus);
    const top=filter('lowpass',low,-4,level);
    source(noise,filter('highpass',high,-4,top),speed,now(),true);
    for(const [seconds,depth] of [[period,.31],[period*1.791,.18]]){
      const osc=ctx.createOscillator();
      osc.frequency.value=1/seconds;
      osc.connect(gain(depth*volume,level.gain));osc.start();
    }
  }
  tideBed(groups.sea,58,420,.42,.73,8.85);
  tideBed(groups.wind,145,980,.137,.97,13.2);
  tideBed(groups.water,215,1550,.079,.86,4.7);
  tideBed(groups.fire,120,680,.19,.59,6.1);

  // The face of a wave breaks quickly. Higher frequencies drain first.
  function breaker(at){
    const length=between(5.4,9.3),crest=between(1.05,2.38);
    const x=between(-.59,.59);
    for(const [start,hz,level,side] of [[0,1240,.27,x],[.39,5000,.132,-x],[1.06,7600,.067,x*.58]]){
      const env=gain(0,pan(side,groups.foam));
      const t=at+start, end=t+length;
      const amp=level*between(.76,1.13);
      env.gain.setValueAtTime(0,t);
      env.gain.linearRampToValueAtTime(amp*.13,t+crest*.46);
      env.gain.linearRampToValueAtTime(amp,t+crest);
      env.gain.exponentialRampToValueAtTime(amp*.006,end);
      env.gain.linearRampToValueAtTime(0,end+.06);
      const top=filter('lowpass',hz*.42,-4,env);
      top.frequency.setValueAtTime(hz*.42,t);
      top.frequency.linearRampToValueAtTime(hz,t+crest);
      top.frequency.exponentialRampToValueAtTime(hz*.18,end);
      const wave=source(noise,filter('highpass',hz*.085,-4,top),between(.64,1.07),t,true);
      wave.stop(end+.07);
    }
  }
  function play(name,bus,level,x,at=now()){
    const out=gain(level,pan(x,bus));
    source(foley(ctx,name),out,between(.91,1.06),at);
  }
  const events=[
    ['foam',.03,3.8,6.3,breaker],
    ['water',1.25,2.7,6.4,t=>play('lap',groups.water,1.22,jitter()*.57,t)],
    ['wood',3.3,8,19,t=>play('creak',groups.wood,1.2,jitter()*.53,t)],
    ['fire',.8,.82,3.9,t=>play('ember',groups.fire,.86,jitter()*.47,t)],
    ['buoy',8.4,39,71,t=>play('buoy',groups.buoy,.76,.53,t)],
    ['gulls',4.6,26,54,t=>play('gull',groups.gulls,.151,jitter()*.72,t)]
  ];
  let mix,previous='',lastFX=-1;
  function tick(){
    const t=now();
    for(const event of events){
      const [name,next,min,max,emit]=event;
      if(next>t+.45 || !mix?.[name])continue;
      const due=Math.max(t+.02,next);
      emit(due);
      event[1]=due+between(min,max);
    }
  }
  // Smoothing follows the instantaneous value even when the visitor
  // changes direction midway through a dissolve.
  const approach=(param,target,time)=>{
    param.setTargetAtTime(target,now(),time);
  };
  return {
    mix(room,weights){
      const first=!mix;
      mix=tide(room,weights);
      for(const [key,bus] of Object.entries(groups)){
        approach(bus.gain,mix[key],first ? .09 : .52);
      }
      approach(air.frequency,mix.cutoff,first ? .09 : .47);
      if(previous!==room){
        for(const e of events)if(e[1]<now())e[1]=now()+between(.22,Math.min(e[2],4));
        previous=room;
      }
    },
    volume(amount,time=.07){approach(master.gain,amount,time);},
    tick,levels,
    cue(name,direction=0){
      const at=now();
      if(at-lastFX<.065)return;
      lastFX=at;
      play(name,detail,name==='nib' ? 1.05 : .99,direction*.26,at);
    }
  };
}
