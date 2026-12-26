// Pass the folder containing the two private originals. Never place them in public/.
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {academyAssets,academyScript} from '../worker/academy-assets.js';
import {academyKey,releaseKey} from '../worker/academy.js';
const directory=process.argv[2];
if(!directory)throw Error('Indica la carpeta privada con el HTML y el ZIP.');
const files=[];
for(const asset of Object.values(academyAssets)){
  const path=resolve(directory,asset.file);
  const buffer=await readFile(path);
  if(buffer.length!==asset.size || createHash('sha256').update(buffer).digest('hex')!==asset.hash)
    throw Error('Archivo inesperado · '+asset.file);
  if(asset===academyAssets.aula){
    const script=buffer.toString('utf8').match(/<script>([\s\S]*?)<\/script>/)?.[1];
    if(!script||'sha256-'+createHash('sha256').update(script).digest('base64')!==academyScript)
      throw Error('Revisa la política del aula.');
  }
  files.push([academyKey(asset),path]);
}
console.log('HTML y ZIP verificados.');
if(process.argv[3]==='--publish'){
  const put=(key,...args)=>execFileSync('wrangler',['kv','key','put',key,...args,'--binding','PACKS','--remote'],{stdio:'inherit'});
  for(const [key,path] of files)put(key,'--path',path);
  put(releaseKey,academyAssets.aula.hash);
}
