// The page generator also uses this self-contained function for the first image hint.
// No geolocation. All times are minutes on the visitor's wall clock.
export function lightPlan(date, preview, page, narrow) {
  const phaseNames = ['alba','dia','ocaso','noche'];
  const minute = date.getHours()*60 + date.getMinutes();
  const choice = preview && preview.until>date.getTime() && preview.until-date.getTime()<=300000 ? phaseNames.indexOf(preview.phase) : -1;
  // Hold a single plate at midday and overnight. Dissolve only between neighbours.
  const stops = [[0,3],[330,3],[400,0],[455,0],[555,1],[990,1],[1100,2],[1160,2],[1260,3],[1440,3]];
  const index = stops.findIndex(([m])=>m>minute);
  const [start,a] = stops[index-1], [end,b] = stops[index];
  const u = (minute-start)/(end-start);
  const t = u*u*(3-2*u);
  const weights = phaseNames.map((_,i)=>choice<0 ?
    (a===i ? 1-t : 0)+(b===i ? t : 0) : Number(choice===i));
  const [dawn,day,sunset,night] = weights;
  const phase = phaseNames[weights.indexOf(Math.max(...weights))];
  const layers = [];
  function add(name, weight){
    if(weight>0) layers.push({src:'/assets/'+name+'.webp',weight});
  }
  if(page==='home'){
    ['luz/alba','luz/dia','bermeo-ocaso','luz/noche'].forEach((name,i)=>add(name,weights[i]));
  } else if(page==='skills'){
    add('biblioteca/sala',night);
    add('luz/sala',1-night);
  } else if(page==='passport'){
    add('planos/travesia',night);
    add('planos/barco',1-night);
  } else if(page==='shop'){
    add(narrow?'planos/vertical':'planos/gabinete',1-night);
    add(narrow?'planos/vertical-noche':'planos/gabinete-noche',night);
  }
  return {phase, auto:choice<0, weights:{dawn,day,sunset,"sky-night":night}, layers};
}
