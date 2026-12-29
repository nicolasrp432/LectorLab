// Full lessons live in a private R2 bucket (LESSONS). Never place them in public/.
// Without the binding or the release marker, the classroom keeps the short introductions.
export const lessonRoute = /^academia\/clase\/(0|[1-9]|1\d|2[01]|28)\.(mp4|vtt|jpg)$/;
export const filmKey = (day, ext) => 'clases/v1/' + String(day).padStart(2,'0') + '.' + ext;
export const filmRelease = 'clases/v1/lista.json';
const types = {mp4:'video/mp4', vtt:'text/vtt; charset=utf-8', jpg:'image/jpeg'};

export async function filmsReady(env) {
  return !!env.LESSONS && !!await env.LESSONS.head(filmRelease).catch(() => null);
}

function interval(header, size) {
  const range = /^bytes=(\d*)-(\d*)$/i.exec(header || '');
  if (!range || !(range[1] || range[2])) return null;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  return {start, end, valid: start <= end};
}

// The payment handler verifies the purchase before every call, including each range.
export async function serveLesson(req, env, day, ext, {headers, json}) {
  if (!await filmsReady(env)) return json({error:'not_available'},404);
  const key = filmKey(day, ext);
  const info = await env.LESSONS.head(key);
  if (!info) return json({error:'not_available'},404);
  const out = {...headers, 'X-Robots-Tag':'noindex, nofollow', 'Cross-Origin-Resource-Policy':headers['Access-Control-Allow-Origin']?'cross-origin':'same-origin',
    'Content-Type':types[ext], 'Accept-Ranges':'bytes'};
  const part = interval(req.headers.get('Range'), info.size);
  if (part && !part.valid) {
    return new Response(null,{status:416,headers:{...headers,'Content-Range':'bytes */' + info.size}});
  }
  const length = part ? part.end - part.start + 1 : info.size;
  const object = await env.LESSONS.get(key, part ? {range:{offset:part.start,length}} : undefined);
  if (!object) return json({error:'not_available'},404);
  out['Content-Length'] = String(length);
  if (part) out['Content-Range'] = 'bytes ' + part.start + '-' + part.end + '/' + info.size;
  return new Response(object.body,{status:part ? 206 : 200, headers:out});
}
