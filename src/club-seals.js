// A small postal print shop. All geometry and pigments are local constants.
// The 132 × 144 print area crops the ink before the perforated border is added.
const paper = '#fff0c8';
const repeat = (n, fn) => Array.from({length:n}, (_, i)=>fn(i)).join('');
const path = (d, fill, stroke='none', width=1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const line = (d, ink, width=1) => path(d,'none',ink,width);
const circle = (x,y,r,fill,stroke='none',width=1) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const ring = (x,y,r,ink,width=1) => circle(x,y,r,'none',ink,width);
const group = (transform,body) => `<g transform="${transform}">${body}</g>`;
const star = (x,y,s,color) => group(`translate(${x} ${y}) scale(${s})`,
  path('M0-1Q.08-.1 .78 0Q.08 .1 0 1Q-.08 .1-.78 0Q-.08-.1 0-1',color));
const n2 = n => +n.toFixed(2);
const points = (count,fn) => repeat(count,i=>fn(i).map(n2).join(' ')+' ');
function burst(x,y,r,R,n,color,w=1){
  const at=(a,b)=>[n2(x+Math.cos(a)*b),n2(y+Math.sin(a)*b)].join(' ');
  return line(repeat(n,i=>{
    const a=2*Math.PI*i/n;
    return 'M'+at(a,r)+'L'+at(a,i%2?R:R*.92);
  }),color,w);
}
const sky = color => path('M0 0H132V144H0Z',color);
const hills = (color,y) => path(`M0 ${y}l18 -25 8 10 14 -14 27 29 25 -17 9 10 31 -40V160H0Z`,color);
const water = (y,ink,light) => path(`M0 ${y}H132V150H0Z`,ink)+
  line(repeat(18,i=>`M${(i*27)%111-6} ${y+i*3+2}h${7+i%4*6}m16 0h8`),light,1.3);
const pine = (x,y,size,color) => group(`translate(${x} ${y})scale(${size})`,
  path('M-1 0V-7H-9L-4-16H-7L-3-24H-6L0-39L6-24H3L7-16H4L9-7H1V0Z',color));
const sparkle = ink => star(16,25,9,ink)+star(110,44,7,ink)+star(89,12,4,ink)+
  star(28,66,5,ink)+star(117,115,8,ink)+star(11,97,5,ink);
const rays = ink => burst(66,72,16,115,60,ink,1.1);

// Each plate uses a key colour, two spot colours and the bare paper.
const plates = {
  'como-leer-un-libro': ['#103b40','#308879','#d34227', (a,b,c)=>
    sky(b)+rays(a)+water(109,a,b)+circle(66,70,56,a)+ring(66,70,52,paper)+
    circle(66,70,48,paper)+burst(66,70,40,47,48,a,1.6)+ring(66,70,35,a)+
    repeat(8,i=>group(`rotate(${i*45} 66 70)`,path('M66 70L56 60L66 30L76 60Z',a)+path('M66 70V30L76 60Z',b)))+
    group('rotate(30 66 70)',path('M66 17L78 69L66 123L54 69Z',c,paper,2)+path('M66 123L78 69H54Z',a)+
    path('M66 18L66 69H55Z','#ffb262'))+circle(66,70,6,paper,a,2)+
    star(12,13,7,paper)+star(120,13,7,paper)],

  'aprender-a-aprender': ['#122d61','#317bb5','#ef873b', (a,b,c)=>
    sky(a)+circle(58,63,45,b)+sparkle(paper)+
    path('M37 134V99Q37 90 55 84V75H75V84Q93 90 93 99V134Q65 139 37 134Z',a,paper,3)+
    path('M41 101H89V130H41Z',b)+line('M47 104V126M52 104V112',paper,2)+
    path('M67 83Q62 12 119 6Q116 23 105 36L113 32Q110 46 95 54L104 51Q97 66 79 64L85 67Z',paper)+
    line('M63 81Q85 38 115 10M80 53L81 35M85 44L101 38M93 33L97 21',a,1.8)+
    line('M62 84Q70 58 92 34',c,2)+path('M49 73H80V81H49Z',c,a,2)+
    path('M67 103Q49 125 67 126Q85 125 67 103',paper)+star(34,48,13,paper)],

  'charlas-ted': ['#242331','#c53330','#f99c42', (a,b,c)=>
    sky(a)+burst(66,74,37,110,40,'#534053')+sparkle(c)+
    group('rotate(-20 42 100)',path('M18 61H66V119H18Z',b)+
    line(repeat(10,i=>'M18 '+(67+i*5)+'l48 -4'),c,1.6)+
    line('M13 60H71M13 120H71',paper,9))+
    group('rotate(16 93 65)',path('M90 27Q94 5 99 27L94 128Z',paper,paper,2)+line('M94 26V43',a,3))+
    line('M29 81C-10 33 65 7 62 30S49 68 87 36C131 0 138 77 103 85Q80 89 101 106Q119 120 103 149',b,6)+
    line('M28 79C-9 33 65 7 62 30S49 68 87 36Q96 29 100 29',c,1.4)],

  'hable-como-en-ted': ['#112959','#ac3432','#ffb634', (a,b,c)=>
    sky(a)+path('M54 0H78L126 126H6Z',c)+path('M0 0H43Q37 62 13 81Q29 111 27 144H0ZM132 0H89Q95 62 119 81Q103 111 105 144H132Z',b)+
    line('M14 0Q20 57 4 82L13 144M31 0Q29 49 9 80Q23 115 20 144M118 0Q112 57 128 82L119 144M101 0Q103 49 123 80Q109 115 112 144',a,2.4)+
    path('M6 127Q66 109 126 127Q66 145 6 127',b)+line('M66 84V125M50 125H82',a,6)+
    line('M39 54V63A27 27 0 0 0 93 63V54',a,5)+
    path('M47 41A19 19 0 0 1 85 41V62A19 19 0 0 1 47 62Z',paper,a,3)+
    line(repeat(5,i=>'M47 '+(39+i*6)+'h14m10 0h14'),a,3.8)+star(91,26,10,paper)],

  influencia: ['#811e26','#ee5521','#ffc054', (a,b,c)=>{
    const spiral=(r0,t,n)=>points(n,i=>{
      const r=r0+i*.55;
      const theta=t+i*.105;
      return [66+r*Math.cos(theta),72+r*Math.sin(theta)];
    });
    return sky(a)+burst(66,72,54,104,48,c,1.6)+circle(66,72,56,b)+
      line('M'+spiral(3,0,96),a,10)+line('M'+spiral(3,Math.PI,95),c,8)+
      circle(66,72,13,paper)+circle(66,72,8,a)+star(66,72,6,paper)+
      star(16,26,10,paper)+star(112,122,10,paper);
  }],

  'vender-es-humano': ['#103737','#398577','#efa643', (a,b,c)=>
    sky(paper)+circle(70,49,32,c)+hills(b,72)+water(98,a,b)+
    path('M0 52L22 72L41 144H0ZM132 61L101 86L87 144H132Z',a)+
    pine(7,70,1.35,a)+pine(20,73,.87,a)+pine(117,81,1.3,a)+
    path('M0 67H132V108H98C98 64 34 64 34 108H0Z',a)+
    line('M0 67H132M29 111C29 55 103 55 103 111',paper,2)+
    line('M15 57H120M49 108H88M55 114H78M60 121H72',c,2)+
    line(repeat(13,i=>'M'+(18+i*8)+' 56v10'),a,1.7)],

  'rompe-la-barrera-del-no': ['#162947','#377b9c','#ef6545', (a,b,c)=>
    sky(a)+circle(66,56,11,c)+repeat(6,i=>ring(66,56,17+i*8,i%2?b:paper,1.5))+
    hills(b,103)+path('M0 91L36 42L80 128L112 70L132 92V151H0Z',a)+
    path('M14 74L36 42L60 90L38 71L32 75L34 60ZM94 103L112 70L130 91L110 84Z',paper)+
    path('M0 92L51 122L132 98V153H0Z',b)+water(125,a,c)+pine(12,130,1.15,a)+pine(25,126,.66,a)+pine(124,130,1.3,a)],

  'conversaciones-cruciales': ['#102f55','#207075','#f89540', (a,b,c)=>{
    const shore=path('M0 77L34 88L48 132L31 130L39 144H0Z',a)+
      path('M9 85L14 44H27L33 91Z',paper)+path('M12 61H29L30 71H11ZM8 39L20 27L33 39ZM11 46H30V51H11Z',c)+
      line('M16 40V46M25 40V46M21 75V84',a,3)+line('M0 106L24 112L36 124M8 120L25 126',b,2);
    return sky(a)+water(89,b,paper)+path('M21 43L132 69V88ZM111 43L0 69V88Z',c)+
      path('M48 54L66 59L84 54L66 52Z',paper)+shore+group('translate(132 0)scale(-1 1)',shore)+
      star(66,24,12,paper)+star(42,14,5,paper)+star(87,9,4,paper);
  }],

  'como-ganar-amigos': ['#154337','#639448','#e6a438', (a,b,c)=>
    sky(paper)+circle(66,55,47,c)+burst(66,55,32,46,48,paper)+
    path('M0 93Q34 74 66 86Q101 66 132 90V155H0Z',a)+
    line('M66 99Q62 77 71 52M65 76L47 63',a,4)+
    path('M68 63Q60 33 106 29Q105 64 68 63M63 73Q25 78 23 41Q61 42 63 73',a)+
    line('M69 62L97 37M79 54L80 43M84 49L95 48M61 71L29 48M48 63L49 55M44 59L36 59',paper,1.5)+
    line('M66 86L63 112L76 132M65 94L49 108L33 112M63 108L46 129M68 89L82 99L99 98M81 99L92 119L105 123M91 117L84 130',paper,2)+
    circle(66,91,7,b,paper,2)+star(13,17,7,a)],

  'psicologia-del-dinero': ['#123861','#167780','#eb8538', (a,b,c)=>
    sky(paper)+circle(95,49,29,c)+water(103,b,a)+
    path('M-3 100C32 105 10 42 49 34Q82 27 91 69Q64 53 60 78Q67 130 140 70V147H-3Z',a)+
    line(repeat(5,i=>`M-5 ${109+i*6}C40 ${107+i*6} 12 ${57+i*6} ${40+i*3} ${48+i*6}Q${56+i*3} ${38+i*6} ${66+i*2} ${40+i*8}`),b,3)+
    line(repeat(4,i=>`M${31+i*8} 149Q${74+i*6} ${98-i*3} 75 ${111+i*4}Q108 ${115+i*6} 141 ${82+i*10}`),paper,1.4)+
    path('M33 40Q62 19 84 46L92 69L79 59L80 72L69 63L61 75L61 58L50 62L53 45L40 52Z',paper)+
    circle(51,26,4,a)+circle(23,46,3,b)+circle(103,77,5,paper)],

  'hombre-mas-rico-de-babilonia': ['#1b443e','#d2492c','#edab39', (a,b,c)=>{
    const envelope=(x,y,t,color)=>group(`translate(${x} ${y})rotate(${t})`,
      path('M-42-25H42V25H-42Z',color,a,3)+line('M-42 25L0-6L42 25',a,1.8)+
      path('M-42-25L0 6L42-25Z',color,a,2)+line('M-37-23H36',paper,1));
    return sky(a)+rays('#457061')+circle(65,71,55,c)+
      envelope(52,54,-31,b)+envelope(78,61,24,c)+envelope(65,91,-6,paper)+
      circle(65,93,13,b,a,1.4)+ring(65,93,10,c)+star(65,93,8,paper)+sparkle(paper);
  }],

  enfocate: ['#0e4042','#2a8b89','#ed5b25', (a,b,c)=>
    sky(paper)+circle(93,39,26,c)+hills(b,76)+
    path('M0 26L14 47L35 53L64 100H0ZM132 45L107 69L76 99H132Z',a)+
    path('M0 26L14 47L35 53L16 43L8 30L23 45Z',b)+water(90,a,b)+
    path('M67 28V102H26Q55 78 67 28',paper,a,1.5)+path('M71 48L103 101H71Z',c,a,1.5)+
    path('M25 105H107L94 115H39Z',paper)+
    line('M46 119H92M56 124H83M62 129H79M55 135H68',c,2)],

  'habitos-atomicos': ['#723134','#cf4d29','#fab933', (a,b,c)=>
    sky(b)+rays(a)+circle(66,53,43,c)+
    path('M15 42Q37 47 45 67Q46 41 27 20Q59 23 69 47Q98 18 105 27L117 31L105 35Q95 68 67 75L45 92L51 72Q24 70 15 42',paper)+
    circle(99,30,2,a)+line('M64 60Q59 47 44 36M59 66L34 54',c,2)+
    path('M4 99Q36 86 66 105Q96 86 128 99V131Q94 116 66 134Q38 116 4 131Z',paper,a,2)+
    repeat(4,i=>line(`M9 ${102+i*6}Q38 ${92+i*6} 66 ${111+i*6}Q96 ${92+i*6} 123 ${102+i*6}`,a,1.5))+
    star(111,77,9,paper)],

  'el-poder-de-tu-alter-ego': ['#2f1e46','#963450','#e9a33b', (a,b,c)=>{
    const mask=path('M66 51Q45 33 6 38Q17 46 16 66Q16 101 49 95L66 115Z',c)+
      path('M66 59Q36 44 13 40Q29 54 28 72Q41 89 59 82L66 99Z',b)+
      path('M57 76Q30 84 27 59Q47 59 57 76',a,paper,2)+
      line('M22 49L45 54M23 77Q35 94 52 89',paper,2)+star(52,51,6,paper);
    return sky(a)+burst(66,73,34,104,40,b,2)+ring(66,72,57,c)+mask+
      group('translate(132 0)scale(-1 1)',mask)+star(66,42,19,paper)+star(66,125,7,paper);
  }],

  'el-poder-de-los-habitos': ['#122d4e','#256f92','#e7892a', (a,b,c)=>{
    const gear=(x,y,r,n,color)=>group(`translate(${x} ${y})scale(${r})`,
      path('M'+points(n*4,i=>{
        const angle=i*Math.PI/(2*n),size=i%4<2?48:38;
        return [Math.sin(angle)*size,Math.cos(angle)*size];
      })+'Z',color,a,1)+ring(0,0,33,a,1.5)+circle(0,0,27,a)+
      burst(0,0,8,30,6,color,6)+circle(0,0,11,color)+circle(0,0,5,a));
    return sky(a)+ring(67,74,62,b,2)+burst(67,74,55,61,60,b,1.5)+gear(44,55,1,13,c)+
      gear(98,102,.73,11,paper)+gear(119,28,.58,9,b)+gear(24,128,.67,10,b);
  }],

  'el-mundo-y-sus-demonios': ['#22263c','#b94122','#f7a433', (a,b,c)=>
    sky(a)+burst(66,82,21,80,48,b,1.5)+circle(66,82,45,b)+sparkle(paper)+
    ring(66,31,20,c,4)+path('M32 57L50 31H82L100 57ZM40 111H92L100 129H32Z',a,paper,2)+
    path('M37 60H95L90 109H42Z',c,a,2)+line('M36 58L93 112M96 58L39 112',b,3)+
    path('M66 104Q41 96 69 67Q68 76 76 87Q83 98 66 104',paper)+
    line('M43 54H90M52 35H81M39 124H93',c,2)+line('M48 47H86',b,3)],

  feynman: ['#213d36','#568c76','#eb7839', (a,b,c)=>{
    const wing=path('M54 55Q17 14 29 55Q31 63 42 63Q20 78 38 85Q50 88 54 63Z',c,a,2)+
      line('M53 59L32 46M50 64L38 78M54 51Q52 42 47 42',a,2)+circle(35,52,3,paper);
    return sky(b)+rays(a)+sparkle(paper)+
      line('M78 83L123 130',paper,17)+line('M78 83L123 130',a,12)+
      circle(54,58,47,a,paper,2)+circle(54,58,40,paper,c,2)+wing+group('translate(108 0)scale(-1 1)',wing)+
      line('M54 50V74',a,4)+line('M88 101L98 91M110 123L119 114',c,3);
  }],

  cosmos: ['#141e49','#605797','#ffb54c', (a,b,c)=>
    sky(a)+ring(66,61,54,b)+ring(66,61,46,b)+burst(66,61,49,53,40,b)+
    circle(64,58,37,c)+circle(80,48,33,a)+
    star(79,48,17,paper)+star(97,29,6,paper)+star(56,65,4,c)+sparkle(paper)+
    circle(27,24,3,c)+circle(111,81,4,c)+hills(b,119)+
    path('M0 92L64 134L132 100V144H0Z',a)+pine(11,136,1.36,a)+pine(26,136,.86,a)+
    pine(120,144,1.42,a)+pine(107,130,.72,a)+line('M49 134H90M59 139H83',b,1.8)]
};

// Inward paper scallops leave real transparent notches against any album colour.
const edge = 'M0 0'+[
  [16,'h2.5','5 0'], [20,'v2.5','0 5'], [16,'h-2.5','-5 0'], [20,'v-2.5','0 -5']
].map(([count,step,delta])=>repeat(count,()=>step+'a2.5 2.5 0 0 0 '+delta+step)).join('')+'Z';
const ids = Object.keys(plates);
export function stamp(id) {
  const index = ids.indexOf(id);
  if (index < 0) return '';
  const [ink,mid,accent,draw] = plates[id];
  const serial = String(index+1).padStart(2,'0');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="club-stamp" viewBox="0 0 160 200" style="display:block;width:100%;height:auto;fill:none;stroke:none;stroke-linecap:butt;stroke-linejoin:round" aria-hidden="true" focusable="false">
    ${path(edge,paper)}
    ${line('M7 7H153V193H7ZM10 10H150V190H10ZM10 161H150',ink,1.5)}
    <svg x="14" y="14" viewBox="0 0 132 144" width="132" height="144" style="width:132px;height:144px;stroke:none;overflow:hidden">
      ${draw(ink,mid,accent)}
    </svg>
    ${line('M14 14H146V158H14Z',ink)}
    ${path('M14 165H38V186H14Z',ink)}
    <g font-family="Arial,sans-serif" font-size="12" font-weight="bold" text-anchor="middle">
      <text x="26" y="180" fill="${paper}">${serial}</text>
      <text x="84" y="180" fill="${ink}" letter-spacing=".75">LECTORLAB</text>
    </g>
    ${burst(137,175.5,0,9,8,ink,2.4)}
  </svg>`;
}
