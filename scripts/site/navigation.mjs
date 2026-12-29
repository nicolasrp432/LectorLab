import { lightPicker } from './daylight.mjs';
import { club } from '../../src/data/club.js';

const places = [
  ['skills','/habilidades/','La biblioteca','Elegir un libro'],
  ['shop','/tienda/','El gabinete','Visitar la tienda'],
  ['passport','/pasaporte/','El barco','Mi pasaporte'],
  ['faro','/#reto','El faro','Probar el reto'],
];

const compass = '<circle cx="12" cy="12" r="9.5"/><path d="m16.5 7.5-2.9 6.1-6.1 2.9 2.9-6.1z"/>';
const passport = '<rect x="4" y="2" width="16" height="20" rx="3"/><circle cx="12" cy="10" r="4.3"/><path d="M7.8 10h8.4M12 5.7q-4 4.3 0 8.6 4-4.3 0-8.6M9 18h6"/>';
const svg = shape=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
const win = svg('<path d="M6 18 18 6M7 6h11v11"/>');
const icons = {
  academy:'<path d="m2 9 10-5 10 5-10 5zM6 11v6q6 5 12 0v-6m4-2v7"/>',
  home:'<path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/>',
  story:'<path d="M4 5h12m-12 7h9m-9 7h6m4-1 2 2 5-6"/>',
  kit:'<path d="M6 18a2 2 0 0 0 0 4h13V2H6a2 2 0 0 0-2 2v16m2-2h13M10 3v8l2-2 2 2V3"/>',
  club:'<path d="M12 7Q8 3 2 5v14q6-2 10 2 4-4 10-2V5q-6-2-10 2v14"/>',
  lab:'<path d="M8 3h8m-6 0v7L4 19q-1 2 1 2h14q2 0 1-2l-6-9V3M8 14h8"/>',
  app:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><circle cx="17.5" cy="17.5" r="3.5"/>',
};
export function navigation(active,star,book,pack){
  const current = key=>key===active?' aria-current="page"':'';
  const shortcuts = [
    ['home','/','Inicio'],['story','/#historia','Método'],['kit',book,'El libro'],
    ['club','/habilidades/#club','Club de lectura'],['lab','/laboratorio/','Laboratorio'],['app','/#lectorapp','LectorApp'],['academy','/academia/','Academia']
  ];
  const primary = [shortcuts[6],shortcuts[2],['skills','/habilidades/','Biblioteca'],
    ['shop','/tienda/','Tienda'],['app','/#viaje','LectorApp']];
  const links = (items,illustrate=false)=>items.map(([key,url,label])=>`<a href="${url}" data-stop="${key}"${current(key)}>${illustrate?svg(icons[key]):''}${label}</a>`).join('');
  return `<header class="site-header port" data-seals="${Object.keys(club).join(' ')}">
    <div class="port-bar">
      <a class="brand" href="/" aria-label="LectorLab, inicio">lectorlab${star}</a>
      <nav class="port-direct" aria-label="Principal">${links(primary)}</nav>
      <a class="port-try" data-buy="${pack.type==='kit'?'libro':'cuadernos'}" href="/tienda/${pack.slug}/#kit" id="header-cta">Comprar ${pack.type==='kit'?'libro':'cuadernos'} ${win}</a>
      <a class="port-pass" href="/pasaporte/"${current('passport')} aria-label="Mi pasaporte">${svg(passport)}
        <span>Pasaporte</span> <b hidden></b>
      </a>
      <a class="port-login" href="https://lectorapp.space/aula?vista=espacio&amp;entrada=1" aria-label="Iniciar sesión en mi Academia">${svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')}<span>Entrar</span></a>
      <details class="port-menu">
        <summary aria-controls="port-destinations">
          ${svg(compass)}<span>Explorar</span><i aria-hidden="true"></i>
        </summary>
        <div class="port-shade" aria-hidden="true"></div>
        <nav class="port-chart" id="port-destinations" aria-labelledby="port-title">
          <div class="port-bound">
            <div class="port-top">
              <h2 id="port-title">¿Adónde <em>vamos?</em></h2>
              <span class="port-coordinate" aria-hidden="true">BERMEO &nbsp; ✦ &nbsp; BIZKAIA</span>
              ${lightPicker()}
              <button type="button" class="port-close" aria-label="Cerrar mapa" hidden>${svg('<path d="m6 6 12 12M6 18 18 6"/>')}</button>
            </div>
            <div class="port-places">${places.map(([key,url,name,detail],i)=>`
              <a class="port-place" data-stop="${key}" href="${url}"${current(key)}>
                <i class="port-art" aria-hidden="true"><i></i></i>
                <span class="port-pin" aria-hidden="true"><span>0${i+1}</span><b>Estás aquí</b></span>
                <span class="port-caption"><strong>${name}</strong><span>${detail}</span></span>${win}
              </a>`).join('')}
            </div>
            <div class="port-routes">${links(shortcuts,true)}<a href="https://lectorapp.space/aula?vista=formacion&amp;entrada=1">${svg(icons.academy)}Mis clases</a></div>
          </div>
        </nav>
      </details>
    </div>
  </header>`;
}
