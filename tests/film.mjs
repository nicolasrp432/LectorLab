import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { filmSizes } from '../worker/film.js';
import { stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';

test('El visor puede saltar al final de ambos vídeos aunque el origen no indique su tamaño', async () => {
  for (const [path, size] of filmSizes) {
    const file = 'public' + path;
    assert.equal((await stat(file)).size, size);
    const assets = {fetch: () => new Response(Readable.toWeb(createReadStream(file)))};
    const req = new Request('https://lectorlab.space' + path, {headers: {range: 'bytes=-512'}});
    const response = await worker.fetch(req, {ASSETS: assets});
    assert.equal(response.status, 206);
    assert.equal((await response.arrayBuffer()).byteLength, 512);
  }
});

const url = 'https://lectorlab.space/assets/despues-de-leer/el-cordon-azul-480.mp4';
const ASSETS = {fetch() {
  const body = new ReadableStream({start(c) {
    for (const part of ['abc', 'defgh', 'ij']) c.enqueue(new TextEncoder().encode(part));
    c.close();
  }});
  return new Response(body, {headers: {'Content-Length': '10', 'Content-Type': 'video/mp4'}});
}};
test('El vídeo entrega solo el tramo que pide el reproductor aunque ASSETS responda con todo', async () => {
  for (const [range, status, interval, expected] of [
    ['', 200, null, 'abcdefghij'], ['bytes=0-1', 206, '0-1', 'ab'],
    ['bytes=2-8', 206, '2-8', 'cdefghi'], ['bytes=5-', 206, '5-9', 'fghij'],
    ['bytes=-2', 206, '8-9', 'ij'], ['bytes=0-', 206, '0-9', 'abcdefghij'],
    ['bytes=9-15', 206, '9-9', 'j'], ['bytes=10-', 416, '*', '']
  ]) {
    const response = await worker.fetch(new Request(url, {headers: {range}}), {ASSETS});
    assert.equal(response.status, status);
    assert.equal(response.headers.get('Content-Range'), interval && 'bytes ' + interval + '/10');
    assert.equal(await response.text(), expected);
  }
});
