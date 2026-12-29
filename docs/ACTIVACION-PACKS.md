# LectorLab · Activación de los dos packs

La web está preparada para Stripe Checkout y el envío de enlaces por Resend. Desplegar el código deja la venta cerrada por defecto. El estado de la ficha depende del Worker. Las suscripciones y las funciones de Supabase de LectorApp permanecen independientes.

| Pack digital | Pago único en EUR | Identificador interno | Variable del precio real |
|---|---:|---|---|
| Después de leer | 9,90 € | `despues-de-leer-128` | `STRIPE_PRICE_ID` |
| Lee y hazlo tuyo | 19,00 € | `cuadernos-lectorlab` | `STRIPE_NOTEBOOKS_PRICE_ID` |

## Preparación con la venta cerrada

1. Mantén `PACK_SALES` en `closed` o sin definir. Conserva el enlace de Workers KV `PACKS` y los archivos privados v2. Los nombres, tamaños y huellas están en [packs.js](../worker/packs.js). Los ZIP y las credenciales se quedan fuera del repositorio y de la carpeta pública.
2. En la cuenta LectorLab de Stripe comprueba la activación del comercio, el destino de los abonos y los datos de soporte. En [Stripe Tax](https://dashboard.stripe.com/tax) revisa la sede real, los registros aplicables y la categoría fiscal de cada pack. La configuración simulada de España y su dirección de ejemplo pertenecen al entorno de pruebas. El cálculo automático depende de los registros reales. Comprueba el desglose del precio final antes de abrir.
3. En el [catálogo de Stripe](https://dashboard.stripe.com/products) crea los dos productos con precios de pago único en EUR, impuestos incluidos, por 990 y 1900 céntimos. Guarda sus dos identificadores de precio reales y distintos en las variables indicadas. Los enlaces privados de prueba no sirven para cobrar.
4. En [Webhooks](https://dashboard.stripe.com/webhooks) añade el destino de la cuenta en modo real con la ruta `/api/pack/webhook` sobre el origen HTTPS de la tienda (`STORE_ORIGIN`). Selecciona eventos completos de tipo `checkout.session.completed` y `checkout.session.async_payment_succeeded`. Conserva separado el destino privado de pruebas `/api/pack/pruebas/eventos`.
5. En Cloudflare, en los secretos del Worker de la web, guarda `STRIPE_WEBHOOK_SECRET` con la firma de ese destino y `STRIPE_SECRET_KEY` con una clave restringida real. El servidor necesita consultar precios, crear y leer sesiones de Checkout y consultar sus líneas, PaymentIntents y cargos. Mantén `STRIPE_PACK_TEST_SIGNING_SECRET` independiente. No uses variables que empiecen por `VITE_` para secretos.
6. Verifica el dominio del remitente en [Resend](https://resend.com/domains). Utiliza un buzón atendido y desactiva el seguimiento de clics para conservar el enlace privado sin reescrituras. Guarda `PACK_FROM` con la dirección sola, `RESEND_API_KEY` con una clave limitada a envíos de ese dominio y `PACK_LINK_SECRET` con un valor aleatorio independiente de al menos 32 bytes generado por un gestor de secretos. No compartas claves por chat.

## Dominio de la tienda y correo

- Con la venta cerrada, conecta `lectorlab.space` al Worker de LectorLab y comprueba el certificado HTTPS en la portada y en ambas fichas. Conserva el acceso por `workers.dev` para los enlaces y eventos del entorno de pruebas.
- Antes de publicar, confirma que `STORE_ORIGIN` en [origins.js](../src/data/origins.js) coincide con `https://lectorlab.space`. La web, los retornos de Stripe y los enlaces de entrega comparten ese valor. Conserva `PREVIEW_ORIGIN` mientras Stripe de prueba vuelva al dominio anterior. Publica el cambio y comprueba que las fichas muestran la venta cerrada.
- Tras confirmar la titularidad, verifica `lectorlab.space` en Resend para usar `pedidos@lectorlab.space` como remitente propuesto. Copia los valores de DKIM, SPF y MX de rebotes que muestre su panel. Respeta los nombres de host indicados, conserva el correo entrante existente y deja el seguimiento de clics desactivado. Comprueba el estado verificado antes de asociar el remitente y la clave de envío. La autenticación del dominio no crea un buzón de soporte.
- Confirma que el destino real de Stripe es `https://lectorlab.space/api/pack/webhook` y que los pedidos de prueba siguen llegando a la ruta privada. Las cookies son propias de cada dominio.

## Ensayo completo sin cobrar

Con autorización del titular, guarda temporalmente `PACK_TEST_RECIPIENT` en los secretos del Worker. Abre la ficha privada de cada pack con el código de pruebas y usa esa misma dirección de correo en el Checkout de prueba. Solo esa dirección puede recibir el ensayo. Los enlaces de prueba expiran al terminar las 24 horas desde el inicio. Retira la variable después.

Comprueba la entrega de los dos mensajes, abre los enlaces en otro navegador, descarga los ZIP y verifica sus contenidos. El correo del libro incluye una invitación a recordar la historia de Inés. El segundo propone escribir una pregunta antes de leer. Comprueba también el texto plano y la carpeta de spam. Un identificador aceptado por Resend acredita la aceptación del mensaje, no su llegada a la bandeja de entrada.

Para repetir las comprobaciones locales, define `PACK_DIR` con el directorio privado que contiene ambos ZIP y el código de pruebas en `.review`. Usa un navegador de pruebas compatible con Playwright. Los servicios externos se simulan.

```sh
npm run check
npm test
npm run build
node tests/preview.mjs
npm run test:browser
```

## Apertura y pausa

Tras validar los dos productos, los impuestos, el remitente, el correo recibido y las condiciones de compra, abre las ventas con `PACK_SALES=live-v2` únicamente cuando se autorice el lanzamiento. Revisa las dos fichas, el importe y el regreso desde Checkout. Esta preparación no requiere efectuar una compra real.

Para pausar las nuevas compras, vuelve a `PACK_SALES=closed`. No retires los secretos ni los precios ni el almacenamiento mientras haya pedidos pendientes o accesos vigentes. El cierre no invalida las sesiones de Stripe ya emitidas. Si procede, revisa esas sesiones en Stripe.

## Entregas y soporte

El remitente y la dirección de respuesta son `pedidos@lectorlab.space`. Resend gestiona el envío. El reenvío entrante se configura en Cloudflare Email Routing para esa dirección exacta. Para probarlo, utiliza un remitente distinto de la bandeja de destino. Al contestar desde Gmail revisa el campo «De» para evitar exponer una dirección personal.

| Momento | Mensaje y condiciones |
|---|---|
| Pago confirmado | Agradecimiento, nombre del pack, importe, acceso privado, instrucciones, primer ejercicio y soporte. El enlace da acceso al ZIP durante 30 días sin crear cuenta ni contraseña. |
| A petición del comprador | La ficha con sesión pagada permite un reenvío por día UTC al correo original. El plazo del acceso no se amplía. |
| Siete días desde el pago | Una petición privada de reseña por respuesta al correo, solo si se pidió desde la ficha pagada. Allí también se cancela antes del envío. No se publica automáticamente. |
| Tres días antes de caducar | Un aviso con el mismo enlace si el servidor aún no ha servido el ZIP. |

El disparador horario de `wrangler.jsonc` revisa hasta ocho tareas por ejecución, vuelve a comprobar el pago en Stripe y descarta las tareas con dos días de retraso. Las tareas solo guardan la referencia de sesión, el tipo de pack y la fecha. Comprueba los errores `notice_retry` en Cloudflare y la cola `follow:` si aumenta el volumen. El correo inicial viaja por el webhook, independientemente de este disparador. Las pruebas privadas nunca generan seguimiento.

Si un comprador pierde el acceso en todos los dispositivos, solicita que escriba desde la dirección de compra. Verifica el pedido antes de ayudarle. Nunca solicites contraseñas ni datos completos de tarjeta.

- El Worker verifica el evento y vuelve a consultar el pedido en Stripe. Comprueba el importe, la moneda, el producto, la cantidad y el estado del cargo. El envío funciona aunque el comprador no vuelva a la web.
- La ficha ofrece una descarga inmediata y el enlace del correo permite abrir el mismo pack en otro dispositivo durante 30 días. Quien tenga el enlace podrá acceder durante su vigencia. No lo compartas. Una devolución o disputa bloquea las nuevas descargas.
- Si falla el proveedor, el Worker devuelve un error transitorio y Stripe puede reintentar el evento. Ante una incidencia, revisa primero el historial de [eventos de Stripe](https://dashboard.stripe.com/webhooks) y los envíos del proveedor. Corrige el origen del error antes de reenviar el evento original. No solicites otro pago.
- El identificador de entrega en KV y la clave de idempotencia reducen duplicados. Si Resend ya aceptó el mensaje, repetir el evento no reenvía el correo. Ante un rebote, verifica el destinatario y gestiona la incidencia manualmente con el titular. No se ha habilitado un reenvío público.
- El acceso temporal en KV guarda el identificador de la sesión y vence automáticamente. Las direcciones de clientes no se copian al registro de pedidos. Evita registrar cuerpos de eventos, correos, cookies y enlaces privados.

Referencias técnicas · [Stripe Checkout](https://docs.stripe.com/api/checkout/sessions/create) · [Eventos y reintentos](https://docs.stripe.com/webhooks) · [Configuración de Stripe Tax](https://docs.stripe.com/tax/set-up) · [Idempotencia de Resend](https://resend.com/docs/dashboard/emails/idempotency-keys)

## Vender el curso

| Oferta | Pago único en EUR | Identificador interno | Variable del precio real |
| --- | --- | --- | --- |
| Leer con criterio | 39,00 € | `leer-con-criterio` | `STRIPE_COURSE_PRICE_ID` |
| Leer con criterio · Completo | 49,00 € | `leer-con-criterio-completo` | `STRIPE_COMPLETE_PRICE_ID` |

El curso incluye los vídeos y la Academia, sin caducidad. La oferta completa añade el ZIP de Después de leer y 12 meses de LectorApp Premium desde su activación. Los cuadernos «Lee y hazlo tuyo» se venden aparte.

Orden de apertura:

1. En LectorApp, aplicar la migración `20261229120000_lectorlab_voucher_days.sql`, desplegar la función `lectorlab-book` y publicar la app. Sin este paso, la oferta completa no debe abrirse: el receptor rechazaría el producto.
2. Subir los vídeos al almacén LESSONS y activar el aula (academia.md).
3. Crear en Stripe los dos precios de 3900 y 4900 céntimos, impuestos incluidos, y guardar sus identificadores en las dos variables.
4. Cambiar `courseOpen` a true en `src/data/catalog.js`, publicar la web y definir `COURSE_SALES=live-v1`. Es un interruptor independiente de `PACK_SALES`. Aunque esté activo, la venta sigue cerrada si falta el aula, los vídeos, el correo o un precio propio.

Para pausar las ventas, cambiar `COURSE_SALES` a closed. Quien ya compró conserva su acceso.
