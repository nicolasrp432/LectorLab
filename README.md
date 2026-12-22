# LectorLab

La [identidad 2.0](docs/IDENTIDAD_LECTORLAB.md) es la referencia vigente de tipografía, color, personajes y voz. La portada conecta el método, el reto gratuito de LectorApp y el libro Después de leer.

Web y tienda de LectorLab: **la lectura construye habilidades de éxito**. El conocimiento de los libros se convierte en habilidades al practicar: comunicar, vender, pensar y crear.

## Enfoque editorial

- **Habilidades como eje**: hub de habilidades (`/habilidades/`) con páginas específicas por habilidad, libros recomendados y ejercicios de 10 minutos para practicar de inmediato.
- **Tienda integrada** (`/tienda/`): catálogo filtrable por tipo (Cursos, Libros, Gadgets) y habilidad.
- **La llave maestra**: producto propio **«Lectura rápida y estratégica»** (`/tienda/curso-lectura-rapida/`) con temario estructurado y visor 3D interactivo.
- **Experiencia con Peter**: ilustraciones nuevas sin fondo basadas en las referencias aprobadas. Hero → historia en tres momentos → nave que despega con el scroll → habilidades y productos. Banner GSAP, profundidad y respuesta Motion; Three.js solo se descarga en las fichas que lo requieren.
- **Cuadernos de lectura** (`/tienda/cuadernos-lectorlab/`): pack de dos PDF en edición de prueba, 19 € previstos. Curso: 49 € previstos de lanzamiento. Venta no abierta hasta configurar contenido, cobro y entrega.
- **Laboratorio gratuito** (`/laboratorio/`): cuaderno de ejercicios interactivo de 7 días con persistencia local opcional y exportación de notas.
- **Personaje**: Peter como compañero de aprendizaje honesto y curioso.

Referencias originales de Peter y prompts de las ilustraciones: [EXPERIENCIA_PETER.md](docs/EXPERIENCIA_PETER.md).

Decisiones anteriores, referencias y límites comerciales: [STOREFRONT_2026-10-24.md](docs/STOREFRONT_2026-10-24.md).

## Después de leer

La portada conserva la historia de Peter, el despegue y las habilidades. El libro aparece en la sección de productos, en el menú y en el filtro Libros de la tienda.

- La ruta pública `/tienda/despues-de-leer/` sirve también como destino directo de las campañas. Incluye la presentación, el pack digital de 9,90 €, un visor de las doce páginas gratuitas, una prueba de recuerdo con exportación para Mi laboratorio y la semana de práctica en `/laboratorio/?ruta=despues-de-leer#laboratorio`.
- El enlace de revisión `/tienda/despues-de-leer/?demo=1#kit` muestra el simulador de compra y la ampliación opcional. Es público para quien conozca la URL. No cobra, recoge datos ni concede acceso a material de pago. El único PDF del kit publicado es una muestra.
- El precio de la ampliación es provisional. El vídeo de Peter usa `kit.video` en `src/data/catalog.js`: miniatura en portada, MP4 a demanda (480p en móvil o con ahorro de datos, 720p en escritorio) y subtítulos WebVTT en español.
- En la ficha, `kit.contents` describe los archivos descargables y `kit.training` el acceso a LectorApp Premium y los módulos de la Academia de Lectura. El ZIP no concede permisos en LectorApp. Antes de abrir esta oferta, definir la duración del acceso, verificar la activación del comprador y probar los módulos en su cuenta. Las imágenes `muestra-1.webp` a `muestra-12.webp` reproducen exclusivamente el PDF gratuito. Mantener el enlace estable en `kit.sample`.
- El contenido y la estructura están en `scripts/site/kit.mjs`. Los estilos y las interacciones propios se cargan solo en esa página desde `src/kit.css` y `src/kit.js`. Los archivos completos deben quedar fuera de `public/` y del repositorio público.

## Desarrollo

Requiere Node.js 22.12 o superior.

```bash
npm ci
npm run dev
```

La página se sirve en `http://localhost:4173`.

```bash
npm run check    # Comprobación de sintaxis de scripts y módulos
npm test         # Pruebas del cuaderno y validación del catálogo
npm run build    # Generación de páginas estáticas y bundle de producción en dist/
npm run preview  # Previsualización del build estático
npx playwright install chromium # Una vez, para las pruebas de navegador
npm run test:browser # Build ya generado: responsive, WCAG, filtros, cuaderno y movimiento
```

`npm run build` genera `dist/`, configurado para despliegue estático en Cloudflare Pages / Workers (`wrangler.jsonc` con `404-page`).

## Estructura

- `src/data/catalog.js`: catálogo centralizado de habilidades, libros, gadgets y cursos.
- `scripts/site/`: plantillas HTML y componentes compartidos de la web.
- `scripts/generate-pages.mjs`: generador de las páginas estáticas multipágina.
- `scripts/site/home.mjs`: portada con componentes reutilizables.
- `scripts/site/story.mjs`: banner, capítulos de Peter y despegue.
- `src/narrative.css`: composición y responsive de la historia.
- `src/editorial.css`: paleta y componentes de la experiencia actual.
- `src/course-viewer.js`: visor 3D interactivo del curso de lectura rápida.
- `src/common.js`: gestión de movimiento reducido, barra de lectura, tilt 3D y apariciones.
- `src/main.js`: entrada y profundidad GSAP, respuesta Motion, limpieza al pausar.
- `src/site.js`: lógica de páginas interiores y filtrado dinámico de la tienda.
- `src/notebook.js`: lógica del cuaderno de ejercicios del laboratorio.
- `src/store.css`: estilos del nuevo sistema de tienda, habilidades, cohete y componentes responsive.
- `src/style.css`: base heredada y estilos del cuaderno. Los tokens actuales se definen en `editorial.css`.
- `public/assets/products/`: imágenes ilustrativas de gadgets en WebP; el modelo se comprueba en la tienda externa.
- `tests/`: pruebas automatizadas de persistencia del cuaderno y relaciones del catálogo.

### Laboratorio de lectura

En `/laboratorio/despues-de-leer/` se puede ensayar el caso de Inés sin registro. Los TXT de la edición de laboratorio se leen solo en el dispositivo. Para añadir una prueba al tablero, se transfiere una ficha validada mediante sessionStorage en la misma pestaña. La acción no sustituye el tablero. Los archivos de pago quedan fuera del repositorio.
