import {build} from 'esbuild';
import {origin} from './lib/identity.js';
const key=process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();
if(!key)throw Error('Falta la configuración pública de LectorApp');
const {role,ref}=JSON.parse(Buffer.from(key.split('.')[1],'base64url'));
if(role!=='anon'||origin!=='https://'+ref+'.supabase.co')throw Error('Se requiere la clave pública de LectorApp');
await build({entryPoints:['account.js'],outfile:'public/alumno/account.js',bundle:true,format:'iife',minify:true,define:{PUBLIC_URL:JSON.stringify(origin),PUBLIC_ANON:JSON.stringify(key)}});
