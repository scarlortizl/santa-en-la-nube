# Ensayo en AWS

La versión local funciona sin cuenta de AWS. La plantilla es una propuesta ejecutable pendiente de un ensayo real en la cuenta autorizada del equipo. Crear la pila puede generar cargos. Confirma primero la región, los permisos del laboratorio y el acceso que tendrá el jurado.

## Preparar los recursos

1. Revisa la creación de Cognito, CloudFront, S3, API Gateway v2, Lambda, Streams y DynamoDB en la región del laboratorio. Usa un bucket de artefactos de esa misma región para subir el paquete de Lambda.
2. Proporciona dos roles existentes para Lambda mediante los parámetros `ApiRole` y `GuardianRole`. La API necesita lecturas, escaneos y escrituras condicionales transaccionales en las tres tablas. Guardian necesita leer las tres tablas, comprobar condiciones en Operativa y Confiable, escribir en Incidentes y leer el stream. Ambos requieren registros de CloudWatch. La persona que despliega necesita poder pasar esos roles. Revisa los permisos concretos sobre las tablas creadas. Si el laboratorio solo permite LabRole, documenta la limitación y evita presentar el aislamiento como probado.
3. Ejecuta `npm ci` y `npm run build`. Desde `.artifacts/function` comprime `index.js` en la raíz de un ZIP y súbelo al bucket de artefactos con una clave nueva para cada versión. No incluyas el CSV, la base local, archivos de usuario o credenciales.
4. En CloudFormation crea la pila con `infrastructure/taller.yaml` e indica `ArtifactBucket`, `ArtifactKey`, `ApiRole` y `GuardianRole`. El simulador está apagado por defecto. Para una demo del equipo establece `EnableSimulation` en `true` y añade solo a los presentadores al grupo `demostradores`.
5. En el pool que indica `PoolId` crea las cuentas de acceso necesarias con contraseña permanente mediante la administración de Cognito. La aplicación admite autenticación por usuario y contraseña. No implementa el flujo de cambio de contraseña temporal. Guarda las credenciales fuera del repositorio.

## Cargar datos y compilar el cliente

Con credenciales temporales del laboratorio en el entorno, asigna `AWS_REGION`, `LIVE_TABLE` y `TRUSTED_TABLE` a la región y las salidas `LiveTable` y `TrustedTable`. Con el archivo oficial en `.local/dataset.csv` ejecuta `npm run seed`. La carga omite los IDs con referencia existente, incluidas las bajas autorizadas. No sirve para recuperar un incidente.

En una terminal de compilación define `VITE_API_URL` con la salida `Endpoint` sin barra final, `VITE_CLIENT_ID` con `ClientId` y `VITE_REGION` con la región. Ejecuta `npm run build` y sube el contenido de `frontend/dist/` a la raíz de `SiteBucket`. Evita guardar estas variables en el entorno habitual de la demo local. El origen web público es la salida `Site`. Invalida la caché de la distribución al reemplazar los archivos de una versión ya publicada.

## Prueba de aceptación

- Comprueba la URL en una ventana privada, la reproducción del MP4 y que las rutas API rechazan sesiones sin token. Comprueba que un usuario común no puede ejecutar la simulación.
- Repite la demostración del README. Guarda evidencia real de los resultados y de las ejecuciones de Guardian en CloudWatch. Verifica también un evento externo al simulador en un entorno de pruebas aislado.
- Prueba una baja autorizada, un cambio posterior que deba preservarse y una solicitud de recuperación repetida. El barrido manual sirve como respaldo si falla un evento.
- Confirma acceso al repositorio y a la aplicación antes del cierre. Al finalizar la evaluación, el equipo responsable debe revisar los recursos que conserva y el costo de mantenerlos.
