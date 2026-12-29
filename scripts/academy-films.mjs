// Pass the private folder with clase-NN-*.mp4, .vtt and .jpg. Never place it in public/.
import {readdir,stat,readFile,writeFile,mkdtemp} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {filmKey,filmRelease} from '../worker/lessons.js';
const [folder,flag,bucket]=process.argv.slice(2);
if(!folder)throw Error('Indica la carpeta privada con las clases.');
const directory=resolve(folder),names=await readdir(directory),files=[];
let total=0;
for(const day of [...Array(22).keys(),28])for(const ext of ['mp4','vtt','jpg']){
  const prefix='clase-'+String(day).padStart(2,'0')+'-';
  const found=names.filter(n=>n.startsWith(prefix)&&n.endsWith('.'+ext));
  if(found.length!==1)throw Error('Se esperaba un archivo '+prefix+'*.'+ext+' y hay '+found.length);
  const path=join(directory,found[0]),{size}=await stat(path);
  if(!size)throw Error('Archivo vacío · '+found[0]);
  if(ext==='vtt'&&!(await readFile(path,'utf8')).startsWith('WEBVTT'))throw Error('Subtítulos no válidos · '+found[0]);
  total+=size;
  files.push({key:filmKey(day,ext),path,type:{mp4:'video/mp4',vtt:'text/vtt',jpg:'image/jpeg'}[ext]});
}
console.log(files.length+' archivos verificados · '+(total/1e6).toFixed(0)+' MB');
if(flag==='--publish'){
  if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||''))throw Error('Indica el nombre del almacén R2.');
  const put=(key,path,type)=>execFileSync('wrangler',['r2','object','put',bucket+'/'+key,'--file',path,'--content-type',type,'--remote'],{stdio:'inherit'});
  for(const {key,path,type} of files)put(key,path,type);
  const marker=join(await mkdtemp(join(tmpdir(),'clases-')),'lista.json');
  await writeFile(marker,JSON.stringify({clases:files.length/3}));
  put(filmRelease,marker,'application/json');
}
