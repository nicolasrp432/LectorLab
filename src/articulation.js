// Follow the audio clock, not the frame count. A suspended context or a
// missed frame can never put the mouth ahead of the end of the letter.
export function articulation(buffer,clips){
  const samples=buffer.getChannelData(0), rate=buffer.sampleRate;
  function sample(ms){
    for(const [offset,duration] of clips){
      if(ms>=duration){ms-=duration;continue;}
      if(ms<0)break;
      const start=Math.floor((offset+ms)*rate/1000);
      const end=Math.min(samples.length,start+Math.floor(Math.min(22,duration-ms)*rate/1000));
      let power=0,slope=0;
      for(let i=start;i<end;i++){
        const s=samples[i];
        power+=s*s;
        if(i>start)slope+=(s-samples[i-1])**2;
      }
      const rms=Math.sqrt(power/Math.max(1,end-start));
      // Spectral brightness: reduce jaw excursion for fricatives and
      // narrow the opening during dark, rounded sounds.
      const tone=Math.sqrt(slope/(power+1e-8))*rate/(2*Math.PI);
      const level=Math.min(1,Math.max(0,(rms-.012)*5.5));
      return [level*Math.min(1,1350/(tone+1)),Math.min(1,Math.max(0,(1250-tone)/700))];
    }
    return [0,0];
  }
  return seconds=>{
    if(seconds<0)return {jaw:0,round:0};
    let jaw=0,colour=0;
    for(let i=0;i<5;i++){
      const [opening,round]=sample(seconds*1000-43+i*22);
      const weight=[1,2,4,3,1][i]/11;
      jaw+=opening*weight;
      colour+=round*opening*weight;
    }
    return {jaw,round:colour/(jaw+.001)};
  };
}
