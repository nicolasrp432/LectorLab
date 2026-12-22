// Static assets can ignore Range. Stream the requested interval without buffering the film.
export async function serveFilm(request, assets) {
  const response = await assets.fetch(request);
  if (response.status !== 200 || !['HEAD', 'GET'].includes(request.method)) return response;
  const size = Number(response.headers.get('Content-Length'));
  if (!size || response.headers.has('Content-Encoding')) return response;
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') || '');
  const validator = request.headers.get('If-Range');
  if (request.method === 'HEAD' || !range || !(range[1] || range[2]) ||
      (validator && validator !== headers.get('ETag'))) {
    return new Response(response.body, { headers });
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
  if (start > end) {
    await response.body.cancel();
    return new Response(null, {status: 416, headers: {'Content-Range': 'bytes */' + size}});
  }
  const length = end - start + 1;
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(length));
  if (length === size) return new Response(response.body, {status: 206, headers});

  const { readable, writable } = typeof FixedLengthStream === 'undefined'
    ? new TransformStream() : new FixedLengthStream(length);
  sendPart(response.body, writable, start, end).catch(() => {}); // A seek can cancel the stream.
  return new Response(readable, { status: 206, headers });
}

async function sendPart(body, writable, start, end) {
  const reader = body.getReader();
  const writer = writable.getWriter();
  try {
    let offset = 0;
    while (offset <= end) {
      const {done, value} = await reader.read();
      if (done) throw new Error('Incomplete video asset');
      const first = Math.max(0, start - offset);
      const last = Math.min(value.byteLength, end + 1 - offset);
      if (first < last) await writer.write(value.subarray(first, last));
      offset += value.byteLength;
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error);
  } finally {
    await reader.cancel();
  }
}
