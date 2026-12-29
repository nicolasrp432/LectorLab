# Leer con criterio en LectorApp

La cabecera de lectorlab.space lleva a [Mi espacio](https://lectorapp.space/aula?vista=espacio&entrada=1) y [Mis clases](https://lectorapp.space/aula?vista=formacion&entrada=1). La sesión la mantiene LectorApp. El acceso desde Academia y Perfil incluye un resumen de hábitos, clases y progreso. Las 16 piezas de la colección general conservan su propio historial.

## Despliegue de la tienda

En la rama principal de LectorLab, revisa los cambios locales antes de actualizar. Usa la configuración de Cloudflare del Worker lectorlab y conserva los enlaces de PACKS, LESSONS y STUDENT_STATE.

```sh
git pull --ff-only
npm run check && npm test && node --test tests/course-link.mjs
npm run build && npx wrangler deploy --keep-vars
```

El despliegue no requiere habilitar la venta. Con los dos originales fuera de Git, `node scripts/academy-assets.mjs /ruta/privada` verifica las firmas de la edición. El argumento adicional `--publish` carga los originales en el almacén privado mediante Wrangler. Se requiere `ACADEMY_EDITION=criterio-v1` y el marcador de publicación de las clases en R2. Mantener el control de ventas independiente.

## Acceso y datos

- El webhook y la consulta de pago indexan las compras reales de curso y completo por correo normalizado. Para recuperar un pedido previo, abrir el enlace de compra. El lector debe verificar ese mismo correo en LectorApp. El libro por sí solo conserva su acceso anterior.
- El servidor del aula comprueba la identidad en Supabase y firma las solicitudes con `COURSE_SIGNING_KEY_V1`, solo en producción. La parte pública correspondiente está en `worker/course.js`. No registrar URL de reproducción, credenciales ni datos de pedidos. Para rotar la clave hay que actualizar ambos extremos.
- Cada pase da acceso temporal a una sola clase, incluida su portada y subtítulos. El Worker revalida el pedido en las solicitudes de vídeo. Las 23 piezas corresponden a la apertura, los días 1 a 21 y el control del día 28.
- El identificador de pedido determina el historial común de reproducción y las marcas de las 22 prácticas. Se guarda al pausar, al finalizar y aproximadamente cada 20 segundos de reproducción. La última escritura no confirmada puede perderse al cerrar abruptamente. Si otro dispositivo avanzó en esa clase, abrirla de nuevo.
- El aula de la tienda y el perfil de LectorApp mantienen sus notas por separado. El calendario usa el perfil de LectorApp. Los archivos descargados funcionan aparte.

## Prueba de aceptación

1. Comprobar la sesión y el destino al entrar desde Mis clases y Mi espacio. Verificar que la colección general funciona sin una compra.
2. Con un pedido autorizado, abrir una clase en móvil, activar CC, cambiar velocidad y pausar. Esperar a que se guarde. Abrir la misma clase en la tienda desde otro dispositivo y comprobar el segundo de inicio.
3. Completar una práctica y comprobar el contador en Perfil. Verificar el indicador de vídeo visto al finalizar. Repetir con la segunda oferta.
4. Comprobar que una cuenta distinta y un pedido revocado no recuperan los medios. Los ensayos locales usan datos simulados y no generan cargos.
