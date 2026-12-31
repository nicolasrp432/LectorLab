// Prepare a separate Vercel pilot outside the site repository.
// Supply AULA_INVITES (comma-separated SHA-256 digests of random invitation codes)
// and connect a private Vercel Blob store to the pilot project.
import {readFile,mkdir,writeFile,cp} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {academyAssets} from '../../worker/academy-assets.js';

const [source,directory]=process.argv.slice(2);
if(!source||!directory)throw Error('Indica el HTML privado y una carpeta de salida externa.');
const dest=resolve(directory);
if((dest+sep).startsWith(process.cwd()+sep))throw Error('Utiliza una carpeta fuera de Git.');
const raw=await readFile(source);
if(createHash('sha256').update(raw).digest('hex')!==academyAssets.aula.hash)throw Error('Edición incorrecta');
const text=raw.toString('utf8').replace(/data:font\/ttf;base64,[a-zA-Z0-9+/=]+/g,'/fonts/SpaceGrotesk.ttf');
const edition=text.slice(0,text.indexOf('<header>'))+text.slice(text.indexOf('<script>'));
await mkdir(dest,{recursive:true});
for(const [src,file] of [
 ['scripts/academy-pilot/course.js','lib/course.js'],
 ['scripts/academy-pilot/circle.js','lib/circle.js'],
 ['scripts/academy-pilot/club.js','lib/club.js'],
 ['scripts/academy-pilot/peter.js','lib/peter.js'],
 ['scripts/academy-pilot/avisos.js','api/avisos.js'],
 ['scripts/academy-pilot/duo.js','lib/duo.js'],
 ['scripts/academy-pilot/handler.js','api/aula.js'],
 ['scripts/academy-pilot/login.html','public/index.html'],
 ['scripts/academy-pilot/identity.js','lib/identity.js'],
 ['scripts/academy-pilot/portal.js','lib/portal.js'],
 ['scripts/academy-pilot/account.js','account.js'],
 ['scripts/prepare-voice.mjs','prepare-voice.mjs'],
 ['scripts/academy-pilot/compile.mjs','compile.mjs'],
 ['worker/student.js','lib/student.js'],
 ...['voz','alumno','assets/lectura','assets/club/peter.webp','assets/mark.svg','assets/peter-reading-cutout.webp','assets/planos/lago.webp','fonts/SpaceGrotesk.ttf','fonts/SpaceGrotesk-OFL.txt','fonts/Fraunces-OFL.txt','fonts/fraunces-latin-full-normal.woff2'].map(n=>['public/'+n,'public/'+n])
]){
 const path=resolve(dest,file);
 await mkdir(dirname(path),{recursive:true});
 await cp(src,path,{recursive:true});
}
// Reuse the same dated evidence rules as the browser, excluding all UI functions.
const parts=[];
for(const [file,boundary] of [['retention','createRetention'],['routine','readingRoutine'],['passport','passportArtwork']]){
 const code=await readFile('public/alumno/'+file+'.js','utf8');
 const end=code.indexOf('function '+boundary+'(');
 if(end<0)throw Error('Missing passport source boundary: '+file);
 parts.push(code.slice(0,end));
}
await writeFile(resolve(dest,'lib/proof.js'),parts.join('\n')+'\nexport {transformationPassport,passportCard};\n');
// The account card and the private classroom must agree on goals, dates and streaks.
await writeFile(resolve(dest,'lib/habit-core.js'),(await readFile('public/alumno/habit-core.js','utf8'))+'\nexport {habitModel,habitDate};\n');
await writeFile(resolve(dest,'lib/book.js'),'export const edition='+JSON.stringify(edition)+';');
await writeFile(resolve(dest,'package.json'),JSON.stringify({name:'lectorlab-piloto',private:true,type:'module',scripts:{build:'node compile.mjs && node prepare-voice.mjs'},dependencies:{'web-push':'3.6.7','@vercel/blob':'latest','@supabase/supabase-js':'2.105.4','esbuild':'0.25.12'}}));
