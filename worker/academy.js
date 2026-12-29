import { classroom, classHeaders } from './student.js';
import { filmsReady } from './lessons.js';
import { academyAssets, academyScript } from './academy-assets.js';

export const academyKey = asset => 'academy:v1:' + asset.hash;
export const releaseKey = academyKey(academyAssets.archivo) + ':ready';
export async function academyReady(env) {
  return env.ACADEMY_EDITION === 'criterio-v1' &&
    (await env.PACKS.get(releaseKey)) === academyAssets.aula.hash;
}

// The payment handler checks the purchase again on every request.
export async function serveAcademy(resource, env, {headers, digest, json, films=false}) {
  if (!Object.hasOwn(academyAssets,resource) || !await academyReady(env)) {
    return json({error:'not_available'},404);
  }
  const asset = academyAssets[resource];
  const bytes = await env.PACKS.get(academyKey(asset),'arrayBuffer');
  if (bytes?.byteLength !== asset.size || await digest(bytes) !== asset.hash) {
    return json({error:'not_available'},503);
  }
  const html = resource === 'aula';
  if (html && env.STUDENT_STATE) {
    const page=classroom(new TextDecoder().decode(bytes),false,films && await filmsReady(env));
    return new Response(page,{headers:await classHeaders(page)});
  }
  return new Response(bytes, {headers:{
    ...headers,
    'X-Robots-Tag':'noindex, nofollow',
    'Cross-Origin-Resource-Policy':'same-origin',
    'Content-Type':html ? 'text/html; charset=utf-8' : 'application/zip',
    'Content-Disposition': (html ? 'inline' : 'attachment') + '; filename="'+asset.file+'"',
    'Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src '"+academyScript+"'"
  }});
}
