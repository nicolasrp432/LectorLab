# Academia de LectorLab

La página pública /academia/ presenta la ruta escrita, el ejercicio gratuito, los cuadernos y el pago del pack existente. La ficha del curso audiovisual sigue independiente. No hay un precio nuevo ni cambios en la activación de LectorApp.

El material de pago se mantiene fuera de Git y de public/. La ruta utiliza el acceso del pack Después de leer durante los 30 días de descarga desde el pago. El ZIP permite seguir sin conexión. El plazo de Premium comienza al activar el beneficio en LectorApp. El HTML descargado y los PDF son independientes. En la web, el espacio del alumno recibe la edición privada y guarda los datos por pedido en STUDENT_STATE.

## Preparar una edición privada

1. Guarda LectorLab-Academia-interactiva.html y LectorLab-10-cuadernos.zip juntos fuera del repositorio. Usa las dos descargas originales sin volver a comprimir.
2. Desde la raíz, ejecuta `node scripts/academy-assets.mjs /ruta/privada`. Comprueba los dos archivos y la política del script sin subir nada.
3. Ejecuta `npm run check`, `npm test` y `npm run build`. En el entorno de despliegue autorizado, confirma que Wrangler apunta al binding PACKS correcto. Para cargar los dos recursos privados usa `node scripts/academy-assets.mjs /ruta/privada --publish`. El último registro confirma la edición.
4. Activa ACADEMY_EDITION con valor criterio-v1 en el Worker solo después de comprobar el pack y el periodo de acceso comercial. Sin la variable y el registro, la web indica que la ruta está en preparación. Retirar la variable desactiva la ruta privada sin afectar a los pedidos.
5. Comprueba con un pedido autorizado la continuidad desde el correo, la apertura de una clase por su día, la copia sin conexión y el cierre de acceso al vencer el plazo. El servidor comprueba cada compra con Stripe.

La edición actual permite leer y practicar sin vídeos. Para próximas versiones usa el número de día como identificador de clase. Una edición con vídeos alojados fuera requiere revisar el origen permitido por la política de contenido, la protección de los medios y las sumas de los dos recursos.

## Espacio personal

El acceso web depende del pedido vigente. Al abrir el enlace de recuperación en otro dispositivo y volver a la Academia, se recupera el mismo espacio. El identificador se deriva de la referencia del pedido verificado. El navegador no elige la identidad. Cada lectura o escritura pasa por la validación del pedido y de la edición. No hay un inicio de sesión único con LectorApp.

La migración student-v1 registra StudentState en el Worker. Cada pedido tiene un objeto con transacciones y revisión propia. Al coincidir dos ediciones, el cliente combina las claves independientes y pide decidir cuando cambia la misma respuesta. Los cambios pendientes se guardan en este navegador hasta que se confirman. Las respuestas ya confirmadas se recuperan del servidor. El perfil permite exportar/importar el formato de la edición original. La caducidad impide el acceso y no borra el objeto.

Antes de publicar en la tienda se debe comprobar el binding, las condiciones de conservación y el acceso del comprador. La invitación del piloto en Vercel utiliza su propio almacén privado y no recibe pedidos, datos de Stripe ni credenciales de LectorApp.

Para reproducir el piloto desde la raíz usa `node scripts/academy-pilot/build.mjs /ruta/privada/LectorLab-Academia-interactiva.html /ruta/externa/piloto`. La carpeta resultante incluye el contenido completo. Se despliega desde una carpeta privada en el proyecto piloto, sin publicar la carpeta lib como contenido estático. La única raíz de recursos públicos es public/. Cada invitación privada de 32 caracteres aleatorios en base64url identifica un perfil. En AULA_INVITES solo se conservan los resúmenes SHA-256 de las invitaciones, separados por comas. La sesión dura 14 días. Al retirar una invitación hay que desplegar de nuevo la configuración. Los originales, los códigos y las respuestas nunca se suben al repositorio.
