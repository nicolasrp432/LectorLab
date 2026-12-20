import { lightPlan } from '../../src/harbor-time.js';

// The preload and runtime share a single clock and asset table. Avoid downloading
// the sunset at noon, or the desktop cabinet on a phone.
export function lightHint(page){
  if(!['home','skills','shop','passport'].includes(page)) return '';
  return `<script>
  (()=>{
    let preview;
    try{preview=JSON.parse(sessionStorage.getItem('lectorlab.light.v1'));}catch{}
    const {layers}=(${lightPlan.toString()})(new Date(),preview,'${page}',matchMedia('(max-width: 700px)').matches);
    for(const layer of layers){
      const link=document.createElement('link');
      link.rel='preload';link.as='image';link.href=layer.src;
      link.fetchPriority=layer.weight>=.5?'high':'auto';
      document.head.append(link);
    }
  })();
  </script>`;
}

export function lightPicker(){
  return `<label class="harbor-clock" hidden>
    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path data-hour="alba" d="M2 17h20M6 20h12M6 17a6 6 0 0 1 12 0M12 7V2m-3 3 3-3 3 3M5 10 3 8m16 2 2-2"/>
      <path data-hour="dia" d="M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>
      <path data-hour="ocaso" d="M2 17h20M6 20h12M6 17a6 6 0 0 1 12 0M12 2v5M9 4l3 3 3-3M5 10 3 8m16 2 2-2"/>
      <path data-hour="noche" d="M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11ZM17 3v5m-2.5-2.5h5"/>
    </svg>
    <b aria-hidden="true"></b>
    <select aria-label="Luz del puerto">
      <option value="auto">Automática · hora local</option>
      <optgroup label="Vista previa · 5 minutos">
        <option value="alba">Amanecer</option>
        <option value="dia">Día</option>
        <option value="ocaso">Atardecer</option>
        <option value="noche">Noche</option>
      </optgroup>
    </select>
  </label>`;
}
