# Santa en la nube
## Despliegue en AWS

Aplicación: https://dtbhgmyu8n27w.cloudfront.net (región us-east-1)

| Servicio | Uso |
|---|---|
| CloudFormation | Crea toda la infraestructura |
| CloudFront y S3 | Publican el sitio |
| Cognito y API Gateway | Inicio de sesión y API protegida |
| Lambda | Operaciones, Guardian, Archivista y Auditor |
| DynamoDB | Tablas Operativa, Confiable, Incidentes y Outbox |
| S3 con Object Lock | Archivo de registros con retención de 30 días |
| EventBridge Scheduler | Auditoría periódica |
| SNS | Alertas por correo |
| IAM y CloudWatch | Permisos y registros |

```mermaid
flowchart LR
  U[Usuario] --> CF[CloudFront] --> S3[S3 sitio]
  U --> C[Cognito]
  U --> API[API Gateway] --> OP[Lambda Operaciones] --> DB[(DynamoDB)]
  DB -- Streams --> G[Lambda Guardian]
  DB -- Outbox --> A[Lambda Archivista] --> S3A[S3 Object Lock]
  E[EventBridge] --> AU[Lambda Auditor] --> DB
  AU --> SNS[SNS alertas]
```
**MEGATHLON 2026 · UCSG · E01 · Quien es JSON**

El taller gestiona destinatarios, regalos y entregas. Guardian compara cada pedido con su última versión autorizada antes de permitir un envío. Si alguien cambia el regalo o borra la solicitud en la copia operativa, el taller bloquea el despacho y ofrece recuperar esa solicitud. Una baja hecha desde la aplicación conserva su marca de eliminación.

![Entrada de Santa en la nube](docs/entrada.jpg)

## Exposición del equipo

[Guion ilustrado en PDF](docs/Guion-Santa-en-la-nube-E01.pdf) · [Texto editable](docs/guion.md) · [Video de la ruta a Guayaquil](docs/atlas.mp4)

El guion está pensado para 4 minutos de exposición y demo más 2 de preguntas. Incluye la demostración del bloqueo, la recuperación de dos solicitudes, los cambios desde el ZIP inicial, la arquitectura prevista en AWS y preguntas del jurado.

## Abrir el taller

Usa Node.js 22.12 o posterior con npm. En macOS también puedes abrir `Abrir-Taller.command`. Para iniciar desde una terminal, en la raíz del proyecto ejecuta

```sh
npm ci
npm run build
npm start
```

Abre [el taller local](http://127.0.0.1:4321/). Pulsa **Descubre tu acceso** o toca la credencial del elfo para girarla. Puedes arrastrarla por el cordón y pulsar **Fijar credencial** para detener el balanceo. En local los campos son opcionales. **Recordarme** conserva solo el nombre en ese navegador. En AWS el formulario usa Cognito.

Pulsa **Entrar al taller**. Tras la ventisca, el contador circular del 0 al 100 % acompaña la apertura del mapa. Indica el avance de la introducción, una vez preparadas las texturas. Con **Omitir intro** o Escape pasas al globo interactivo. **Repetir intro** reproduce la apertura. Desde el perfil puedes elegir **Ver presentación** para volver al elfo. Si el dispositivo pide reducir el movimiento, se omiten los efectos de entrada.

El altavoz abre **Sonido del taller**. Ahí puedes ajustar música y efectos por separado o pulsar **Silenciar todo**. Los efectos empiezan con la primera interacción y la música es opcional. Las preferencias se guardan en este navegador. La aplicación sintetiza el viento, las campanillas y los sonidos de los controles con Web Audio. El efecto de tecleo solo responde al evento de edición.

[Ver una demostración con audio y datos de muestra](docs/ventisca.mp4)

![Panel ilustrado del taller con datos de muestra](docs/taller.jpg)

Cada sección tiene una escena propia. Consulta las [ilustraciones y el origen del emblema de la Facultad de Ingeniería](docs/arte.md).

- Con el archivo ficticio de competición en `.local/dataset.csv` se carga el conjunto oficial. El CSV no se publica. Descárgalo con la cuenta del equipo desde el [portal del reto](https://retosbgaws.beatlech.com/evento/dataset).
- Si falta el CSV, se generan 120 solicitudes de prueba. Cada conjunto usa una base SQLite independiente en `.local/`. El servidor solo escucha en la interfaz local. Su perfil Santa es una identidad de demostración.
- Para probar cambios del frontend con recarga en vivo, usa `npm run dev` en otra terminal y conserva el servidor anterior. El proyecto incluye las fuentes y los gráficos. No depende de una CDN para la presentación.

## Rutas de Santa

Al abrir **Resumen**, una franja de luz retira el papel de regalo desde el Polo Norte y descubre el mapa. Las estelas doradas señalan las rutas y los paquetes en movimiento. Para saltar a los indicadores, la tabla y los controles de alta, pulsa **Ir al taller** o desplázate hacia abajo. El botón de países en la ilustración te devuelve al mapa.

![Rutas de Santa en el resumen](docs/atlas.jpg)

[Ver el recorrido hasta Guayaquil con sonido](docs/atlas.mp4)

1. Arrastra el globo para girarlo. Usa la rueda, dos dedos o los botones de zoom. Con el foco en el globo puedes usar las flechas, las teclas de suma y resta e Inicio.
2. Selecciona una zona, un país y una ciudad. Prueba **Sudamérica → Ecuador → Guayaquil**. Puedes elegir un destino sobre la esfera o en la lista de pedidos. El trineo sobrevuela la ciudad y se acerca a una parada simulada.
3. Santa saluda y deja el regalo en una escena de juguete. Arrastra para girar la cámara y mantener la escena abierta. **Explorar ciudad** te devuelve al mapa. **Ver a Santa** reproduce la llegada otra vez.
4. Prueba **Ciudad completa**, **Girar ciudad**, **Centrar entrega** y **Ampliar ciudad**. El selector de paradas muestra los puntos de referencia y cuántos pedidos corresponden a cada uno. Al elegir una parada se selecciona su primer pedido.
5. El avión de papel junto al regalo repite su ruta desde el Polo Norte. También puedes abrir **Ver recorrido de Santa** desde una ficha de solicitudes. Para volver a las ciudades de ese país, pulsa la flecha del mapa.

![Mapa urbano en perspectiva](docs/ciudad.jpg)

El archivo del reto trae país y ciudad. El mapa usa puntos de referencia públicos seleccionados para la demostración y asignados de forma estable por ID. La escena de entrega es ficticia. Los vuelos no modifican estados, no señalan domicilios de destinatarios y no muestran seguimiento GPS.

El copo de nieve permite pausar los efectos. Con movimiento reducido puedes abrir la escena estática. El globo funciona a menor resolución sin WebGL 2. Los edificios en perspectiva y la animación tridimensional de Santa necesitan WebGL 2. La cobertura y las alturas dependen de los datos disponibles.

El proyecto incluye la cartografía de detalle de las 210 paradas de las 44 ciudades del catálogo. Para explorar los alrededores, cargar etiquetas y ver la panorámica urbana se necesita conexión a [OpenFreeMap](https://openfreemap.org/). La [guía de arte y cartografía](docs/arte.md) describe las fuentes, los créditos y los recursos locales. El video y las capturas usan pedidos de muestra.

## Demostración

1. Edita una solicitud (por ejemplo, la bicicleta de NAV-0129) y cambia la cantidad a dos. El cambio legítimo actualiza la copia operativa y la versión autorizada en la misma transacción.
2. En **Guardian → Ataque del Grinch** elige uno de los tres modos:
   - **Por la terminal**: el panel muestra los comandos de la CLI de AWS para modificar un registro (bicicleta de NAV-0129 a carbón) y borrar otro (NAV-0002) directamente en DynamoDB, sin pasar por la aplicación. El orden es:
     1. Comprueba que NAV-0129 y NAV-0002 están sanos; si quedaron de un ensayo anterior, recupéralos antes desde Guardian.
     2. Pulsa **Ya ataqué**: guarda los incidentes que ya existen y arranca el cronómetro. Se pulsa *antes* de atacar; si el ataque ocurre primero, su incidente cuenta como previo y el cronómetro no se detiene.
     3. Ejecuta los comandos en una terminal con credenciales de AWS. El panel consulta Guardian cada 5 s y el cronómetro se detiene en «Detectado en X s» con la animación del Grinch.
     4. Recupera los dos registros desde Guardian para dejar la demo lista para repetirse.

     Si un antivirus inspecciona HTTPS y la CLI responde `CERTIFICATE_VERIFY_FAILED`, añade `--ca-bundle <certificado raíz del antivirus>` a cada comando `aws`.
   - **Por un botón**: la operación `simulate` de la API modifica (cambia el regalo por carbón), elimina o hace ambas cosas sobre los IDs elegidos. Requiere el grupo de Cognito `demostradores`.
   - **Intento bloqueado**: el Grinch intenta editar por la API con una versión falsa. La escritura condicional lo rechaza (409) y las huellas SHA-256 antes y después son idénticas. Una animación lo muestra: la mano del Grinch intenta agarrar el saco de regalos, choca contra el escudo de Guardian (409) y se retira; el saco queda intacto. Aquí no hay nada que reparar porque el daño nunca ocurre: es la prevención, frente a la detección y recuperación de los otros dos modos.
   Cada incidente nuevo dispara una animación: el Grinch se lleva el saco de regalos (eliminación) o convierte el regalo en carbón (modificación).
3. Intenta despachar el pedido alterado. La API lo bloquea. En **Ver evidencia** se comparan la versión autorizada (Confiable) y lo que hay ahora (Operativa), con los campos cambiados resaltados y las huellas SHA-256.
4. Recupera cada caso desde Guardian. La recuperación copia la versión autorizada solo en los pedidos afectados (vuelven las dos bicicletas, no la versión del CSV). **Verificar datos** compara la huella SHA-256 del conjunto autorizado con la del operativo, muestra cero diferencias y descarga el informe.
5. Repite la simulación con autorreparación y confirma la revisión en el historial. La decisión queda asociada a quien la registró.

## Arquitectura

| Componente | Responsabilidad |
|---|---|
| React, Vite, Motion, MapLibre GL JS y Three.js | Panel, filtros, animación, formularios, reportes y revisión de incidentes. |
| S3 privado y CloudFront | Publicación del sitio por HTTPS con control de acceso al origen. |
| Cognito y API Gateway HTTP | Usuarios creados por el administrador y validación del JWT para ambas rutas. |
| Lambda de operaciones | Validación, edición, cambios de estado y recuperación selectiva mediante transacciones condicionales. |
| DynamoDB | Operativa contiene la copia de trabajo, Confiable la última versión válida e Incidentes la evidencia de cada caso. |
| DynamoDB Streams y Lambda Guardian | El flujo de claves de Operativa dispara una lectura de ambas copias. Los reintentos reutilizan el incidente abierto. |
| Outbox y Lambda Archivista | Cada versión autorizada pasa por la tabla Outbox y se archiva en S3. |
| S3 con Object Lock | Archivo inmutable de versiones autorizadas (modo Governance, retención de 30 días). |
| Lambda Auditor y EventBridge Scheduler | Auditoría completa cada 10 minutos, por si un evento de Streams se pierde. |
| SNS | Alertas por correo cuando Guardian detecta un incidente. |
| PITR en DynamoDB | Recuperación a un punto en el tiempo de las tablas como último recurso. |
| CloudWatch | Registros de ejecución de las funciones cuando los roles tienen permisos para escribirlos. |

La implementación local usa SQLite y la misma lógica de negocio de las funciones. El simulador invoca al detector inmediatamente para que el bloqueo se pueda mostrar sin esperar la entrega asíncrona. La autorreparación es una opción explícita de esa simulación. El consumidor de Streams registra discrepancias independientemente del panel. La pantalla vuelve a leer el estado cada 20 segundos y al terminar cada acción.

Las escrituras comparan las imágenes completas observadas. El hash se calcula sobre el ID, la versión y los campos validados. La transacción de recuperación repone el registro y archiva el incidente. Una lectura posterior confirma el resultado. Las operaciones de listado y la huella general usan recorridos paginados en AWS, sin garantía de una instantánea global durante cambios simultáneos. Para comparar el conjunto completo, pausa las demás ediciones durante la demostración.

**Límite de confianza**. Guardian compara Operativa con Confiable. Si el atacante también reescribe Confiable y recalcula sus hashes, existe una tercera fuente independiente: el archivo inmutable en S3 con Object Lock, que no se puede borrar ni sobrescribir durante la retención salvo con un permiso explícito de omisión (modo Governance). Cuando Confiable no coincide con ese archivo, Guardian registra el caso como **Referencia comprometida** y no restaura automáticamente: la recuperación requiere aprobación humana. Una referencia con formato o hash inválido detiene la carga y las reparaciones hasta su revisión. El aislamiento de las tablas en la demo local es lógico.

## Verificación y despliegue

```sh
npm test
npx playwright install chromium
npm run test:ui
```

Para devolver los datos al dataset oficial cuando quieras: `npm run restaurar-csv` muestra en simulación qué solicitudes difieren de `.local/dataset.csv`, y `npm run restaurar-csv -- --aplicar` las corrige con cambios autorizados de la propia app (nueva versión y hash SHA-256 en Operativa, Confiable y Outbox). No toca solicitudes con incidentes abiertos; `--incluir-nuevas` da de baja las solicitudes creadas que no están en el CSV. Con `LIVE_TABLE`, `TRUSTED_TABLE` y `OUTBOX_TABLE` definidas actúa sobre DynamoDB; si no, sobre la base local.

Las pruebas del navegador usan un servidor separado con una base en memoria. Para probar con Google Chrome instalado se puede usar `TEST_CHROME=1 npm run test:ui` en macOS o Linux. Los casos del backend usan un conjunto sintético. Las pruebas del mapa verifican la proyección, el encuadre de las ciudades, la selección de países, los controles, la navegación móvil sin WebGL y que los vuelos no escriban en la API.

Para publicar una nueva versión del frontend en la pila existente, compila con las salidas de la pila (`VITE_API_URL` = `Endpoint`, `VITE_CLIENT_ID` = `ClientId`, `VITE_REGION`), sube `frontend/dist/` a `SiteBucket` e invalida la caché de `DistributionId`:

```powershell
npx vite build --config frontend/vite.config.ts
aws s3 sync frontend/dist s3://<SiteBucket>/
aws cloudfront create-invalidation --distribution-id <DistributionId> --paths "/*"
```

La [plantilla CloudFormation](infrastructure/taller.yaml) y la [guía del laboratorio](docs/aws.md) preparan el despliegue. Ejecutar la versión local no crea infraestructura. La [dirección de arte](docs/arte.md) incluye los prompts y el origen del material. La credencial y la apertura del globo se dibujan en tiempo real. Los videos en `docs/` son grabaciones de la demostración.
