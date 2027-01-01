// Private KV assets shared by the two independent payment flows.
export const packs = {
  "libro": {
    "file": "LectorLab-Despues-de-leer-v2.zip",
    "size": 8599835,
    "hash": "f5425a70591700c22ce1cda340504793bac07cce69df497a20391249fa2e7afc",
    "chunks": 4,
    "sku": "despues-de-leer-128",
    "amount": 990,
    "title": "Después de leer",
    "slug": "despues-de-leer",
    "description": "Libro, cuaderno y 36 tarjetas. Incluye 30 días de Academia escrita desde la compra y 30 días de LectorApp Premium desde la activación.",
    "first": "Abre «Hoy» en la Academia. Añade Después de leer o elige otro libro y pulsa «Una idea en 7 días». Empieza por una situación que quieras mejorar esta semana."
  },
  "cuadernos": {
    "file": "LectorLab-Cuadernos-v2.zip",
    "size": 1075866,
    "hash": "090c1608189df72e0a8579c7f581d85c9aea3ee530fc8c4da62a794b93cd1941",
    "chunks": 1,
    "sku": "cuadernos-lectorlab",
    "amount": 1900,
    "title": "Lee y hazlo tuyo",
    "slug": "cuadernos-lectorlab",
    "description": "Los cuadernos Lee y hazlo tuyo y Vuelve al libro, en versiones para imprimir y rellenar, con sus plantillas.",
    "first": "Elige un libro y escribe una pregunta que quieras resolver en tu próxima lectura."
  }
};

// Course offers. Neither one expires. Only the complete one includes the book files and Premium.
packs.curso = {
  sku: 'leer-con-criterio', amount: 3900, title: 'Leer con criterio', slug: 'curso-lectura-rapida',
  description: 'Las 23 clases en vídeo y la Academia de LectorLab, con sus ejercicios y cuadernos. Acceso sin caducidad.',
  first: 'Empieza por «El hábito de abrirlo». Dura poco más de dos minutos y termina con tu plan de lectura.',
  films: true, forever: true
};
packs.completo = {
  file: packs.libro.file, size: packs.libro.size, hash: packs.libro.hash, chunks: packs.libro.chunks,
  sku: 'leer-con-criterio-completo', amount: 4900, title: 'Leer con criterio · Completo', slug: 'leer-con-criterio-completo',
  description: 'Las 23 clases en vídeo, la Academia, el pack Después de leer y 12 meses de LectorApp Premium.',
  first: packs.curso.first, films: true, forever: true, premium: '12 meses'
};
// The original Stripe sessions and private email links remain valid until expiry.
export const legacyBook = {...packs.libro, premium:'30 días'};
packs.libro = {...legacyBook, sku:'despues-de-leer-anual', videoPass:true, amount:1200, premium:'12 meses',
  description:'Libro digital de 128 páginas, cuaderno de 7 días, 36 tarjetas y 12 lecturas. Incluye 30 días de Academia con vídeos desde la compra y 12 meses de LectorApp Premium desde la activación.'};

export async function archive(env, offer, digest) {
  const bytes = new Uint8Array(offer.size);
  let offset = 0;
  for (let i=0; i<offer.chunks; i++) {
    const key = offer.file+'.b64'+(offer.chunks>1 ? '.'+i : '');
    const part = await env.PACKS.get(key,'text');
    if (!part) throw Error('missing');
    if (bytes.setFromBase64) {
      const result = bytes.subarray(offset).setFromBase64(part);
      if (result.read !== part.length) throw Error('length');
      offset += result.written;
    } else {
      const decoded = atob(part);
      for (let j=0; j<decoded.length; j++) bytes[offset++] = decoded.charCodeAt(j);
    }
  }
  if (offset!==offer.size || await digest(bytes)!==offer.hash) throw Error('integrity');
  return bytes;
}
