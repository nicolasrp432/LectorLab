// Repackage ONLY the pinned, SHA-256 verified private edition. Never user files.
// Keep the original compressed PDF payloads; inflate only the small practice files.
const encoder=new TextEncoder(), decoder=new TextDecoder();
function crc32(bytes){
 let c=-1;
 for(const b of bytes){
  c^=b;
  for(let n=0;n<8;n++)c=(c>>>1)^((c&1)?0xedb88320:0);
 }
 return (c^-1)>>>0
}
function bundle(entries){
 const rows=[],index=[];
 let offset=0,central=0;
 for(const [path,item] of entries){
  const name=encoder.encode(path);
  const bytes=item.data||item;
  const h=new Uint8Array(30+name.length),v=new DataView(h.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);
  v.setUint16(8,item.data?8:0,true);v.setUint16(12,0x5e21,true);
  v.setUint32(14,item.data?item.crc:crc32(bytes),true);
  v.setUint32(18,bytes.length,true);v.setUint32(22,item.size||bytes.length,true);
  v.setUint16(26,name.length,true);h.set(name,30);
  const dir=new Uint8Array(46+name.length),d=new DataView(dir.buffer);
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);dir.set(h.subarray(4,30),6);
  d.setUint32(42,offset,true);dir.set(name,46);
  rows.push(h,bytes);index.push(dir);offset+=h.length+bytes.length;central+=dir.length
 }
 const result=new Uint8Array(offset+central+22),end=new DataView(result.buffer,offset+central);
 let at=0;for(const part of [...rows,...index]){result.set(part,at);at+=part.length}
 end.setUint32(0,0x06054b50,true);end.setUint16(8,entries.length,true);end.setUint16(10,entries.length,true);
 end.setUint32(12,central,true);end.setUint32(16,offset,true);
 return result
}
export async function readerEdition(source){
 const files=new Map(),v=new DataView(source.buffer,source.byteOffset,source.byteLength);
 for(let i=0;v.getUint32(i,true)===0x04034b50;){
  const n=v.getUint16(i+26,true),start=i+30+n+v.getUint16(i+28,true),end=start+v.getUint32(i+18,true);
  if(v.getUint16(i+6,true)||v.getUint16(i+8,true)!==8||end>source.length)throw Error('edition');
  const name=decoder.decode(source.subarray(i+30,i+30+n)).split('/').pop();
  files.set(name,{data:source.subarray(start,end),size:v.getUint32(i+22,true),crc:v.getUint32(i+14,true)});
  i=end
 }
 async function read(name){
  const {data,size}=files.get(name);
  if(size>50000)throw Error('resource');
  const stream=new Response(data).body.pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text()
 }
 const cases=[];
 for(let i=1;i<=12;i++)cases.push(await read(String(i).padStart(2,'0')+'-Lectura.txt'));
 const literal=obj=>JSON.stringify(obj).replaceAll('<','\\u003c');
 const extras=`<details style="margin:12px 0"><summary style="cursor:pointer">Lecturas y descargas opcionales</summary>
 <p>Selecciona un capítulo arriba para leerlo aquí.</p>
 <div id="reading" style="white-space:pre-wrap;line-height:1.75;max-width:65ch"></div>
 <div class="bar"><button id="txt">Guardar esta lectura</button><button id="anki">Tarjetas para Anki</button><button id="ideas">Mi laboratorio</button></div></details>`;
 const script=`const readings=${literal(cases)};
 function resource(name,text){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
  a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
 $('txt').onclick=()=>resource(String(n+1).padStart(2,'0')+'-Lectura.txt',readings[n]);
 $('ideas').onclick=()=>resource('Laboratorio.json',${literal(await read('Laboratorio.json'))});
 $('anki').onclick=()=>resource('Repaso.tsv',${literal(await read('Repaso.tsv'))});`;
 const html=(await read('Tarjetas.html')).replaceAll('https://lectorlab.nicolasrp432.workers.dev','https://lectorlab.space')
  .replaceAll('https://app-lector-journal.vercel.app','https://lectorapp.space')
  .replace('Para la biblioteca de la app utiliza los archivos TXT del kit.','Para importar un caso, pulsa «Guardar esta lectura».')
  .replace('<progress id="progress"',extras+'<progress id="progress"')
  .replace('function draw(focus=false){',m=>script+'\n'+m+"$('reading').textContent=readings[n];");
 if(!html.includes('const readings=')||!html.includes('id="reading"'))throw Error('cards');
 return bundle([
  ['01-Despues-de-leer.pdf',files.get('Despues-de-leer.pdf')],
  ['02-Cuaderno-rellenable.pdf',files.get('Cuaderno.pdf')],
  ['03-Tarjetas-y-lecturas.html',encoder.encode(html)],
  ['Para-imprimir/Cuaderno-A5.pdf',files.get('Cuaderno-A5.pdf')],
  ['Para-imprimir/Cuaderno-A4-plegar.pdf',files.get('Cuaderno-A4-plegar.pdf')]
 ])
}
