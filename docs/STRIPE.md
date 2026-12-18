# Después de leer · Pago único de 9,90 €

La tienda pública consulta `GET /api/pack/estado`. Con la venta cerrada, solo la ruta de revisión [Probar Stripe](https://lectorlab.nicolasrp432.workers.dev/tienda/despues-de-leer/?prueba=stripe#kit) ofrece un enlace de sandbox. Stripe muestra la confirmación y no hay descarga. El simulador antiguo `?demo=1` permanece aislado. El curso y la edición física no se cobran.

## Conectar el Worker lectorlab

1. En Stripe selecciona el entorno correcto. Usa un precio de pago único en EUR de 990 céntimos, impuestos incluidos, y la categoría fiscal que corresponda al pack. Configura Stripe Tax y comprueba la sede, los registros y el cálculo en las jurisdicciones de venta. No copies las direcciones ni los registros de ejemplo al entorno real.
2. En Workbench configura un destino de eventos de tu cuenta para `https://lectorlab.nicolasrp432.workers.dev/api/pack/webhook` con `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Reutiliza el existente si ya figura. Copia su secreto de firma directamente a Cloudflare.
3. En Cloudflare, en el Worker **lectorlab**, guarda como secretos de ejecución los cuatro valores siguientes. No uses variables VITE, variables de compilación ni ficheros versionados.

| Nombre | Valor |
| --- | --- |
| STRIPE_SECRET_KEY | Clave restringida del mismo entorno con escritura en Checkout Sessions y lectura en precios, productos, Payment Intents y cargos |
| STRIPE_PRICE_ID | ID del precio con prefijo price_ |
| STRIPE_WEBHOOK_SECRET | Secreto de firma del destino con prefijo whsec_ |
| PACK_SALES | test para probar, live para vender, closed para pausar |

4. En modo test usa el enlace de revisión. Un pago confirmado debe volver a la ficha y entregar únicamente un TXT de prueba. En Stripe revisa el resultado del evento y reenvía cualquier evento fallido durante la puesta en marcha. El enlace directo de prueba inicial siempre finaliza en Stripe.
5. Para producción, carga en el KV privado enlazado como PACKS el ZIP de la edición de laboratorio con clave `despues-de-leer-128-v1.zip` y el SHA-256 en hexadecimal como texto en `ready:despues-de-leer-128-v1.zip`. Comprueba tamaño y hash frente a worker/index.js. El servidor comprueba el contenido al abrir el cobro y en la descarga. No lo pongas en public, dist ni Git.
6. Cambia juntas las credenciales y el precio al entorno real. Activa live solo tras revisar la cuenta, la fiscalidad, la atención al cliente y las condiciones de la venta digital. Verifica el estado y la ficha normal sin parámetros antes de anunciarla.

## Operación

- El servidor consulta el precio de Stripe y fija moneda, producto, importe, IVA incluido, una unidad y pago único. La tarjeta se introduce en Stripe. Se bloquean las descargas si Stripe indica devolución o disputa.
- La vuelta del navegador y el webhook firmado verifican el pago por separado. En KV se registra una referencia por sesión. La redirección por sí sola no acredita una compra.
- La sesión de descarga usa una cookie HttpOnly de 30 días en el navegador de compra. El lector conserva los archivos descargados. Si borra la cookie, cambia de dispositivo o caduca el acceso, hay que atender la incidencia manualmente tras comprobar la compra en Stripe. No hay reenvío automático del ZIP por correo.
- Para pausar nuevas sesiones, cambia solo PACK_SALES a closed. Las sesiones ya emitidas pueden seguir abiertas. Si procede, expíralas en Stripe. Conserva la configuración original para las descargas de pedidos anteriores. No cambies precio, cuenta o edición sin prever su migración.
- Si cambias de dominio, actualiza SITE en el Worker, el destino de eventos y la documentación. Las cookies están vinculadas al dominio original.

## Verificación

Ejecuta `npm run check`, `npm test`, `npm run build` y `npm run test:browser`. Para incluir el ZIP original en la prueba de integridad, usa `PACK_FILE=/ruta/privada/edicion.zip npm test`. Las pruebas automáticas simulan Stripe y no generan cargos.

[Configuración fiscal de Stripe](https://docs.stripe.com/tax/set-up) · [Pruebas de tarjeta](https://docs.stripe.com/testing) · [Entrega de pedidos](https://docs.stripe.com/checkout/fulfillment) · [Secretos de Cloudflare](https://developers.cloudflare.com/workers/configuration/secrets/)
