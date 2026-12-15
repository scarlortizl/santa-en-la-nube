# Acceso y publicación en AWS

**Estado:** desplegado en us-east-1 (pila CloudFormation). Sitio: https://dtbhgmyu8n27w.cloudfront.net

## Actualizar el portal del equipo

Para integrar el portal en el entorno existente, reutiliza el grupo de usuarios de Cognito y la API que ya utiliza el sitio. Conserva las cuentas, las tablas y los datos actuales. La publicación del frontend se hace por separado del push a GitHub.

1. Ejecuta `npm ci` y `npm test`. En una terminal de compilación usa las salidas de la pila existente. Define `VITE_API_URL` con `Endpoint` sin barra final, `VITE_CLIENT_ID` con `ClientId` y `VITE_REGION` con la región de la pila. Todas las variables `VITE_*` son visibles para el navegador. Mantén las contraseñas y claves de AWS fuera del frontend y de Git.
2. Ejecuta `npm run build`. Cuando el equipo vaya a publicar, sube el contenido de `frontend/dist/` a la raíz de `SiteBucket` e invalida la caché de la distribución identificada por `DistributionId`.
3. Abre `Site` en una ventana privada. Comprueba el nombre en **Perfil** y la carga de pedidos. La API indica si se permite simular incidentes. En el entorno del equipo, `santa` tiene ese permiso y `jurado` no. Cierra la sesión antes de cambiar de cuenta.

La demo local se compila sin esas tres variables y admite el acceso sin contraseña. Para probar el flujo de Cognito con respuestas simuladas, ejecuta `npm run test:ui -- tests/acceso.spec.ts` con el navegador de Playwright instalado.

## Solo para crear un entorno nuevo

1. Revisa la creación de Cognito, CloudFront, S3, API Gateway v2, Lambda, Streams y DynamoDB en la región del laboratorio. Usa un bucket de artefactos de esa misma región para subir el paquete de Lambda.
2. La plantilla crea los roles de Lambda y del programador. Revisa sus permisos, los costes y las restricciones del laboratorio antes de crear recursos.
3. Ejecuta `npm ci` y `npm run build`. Desde `.artifacts/function` comprime `index.js` en la raíz de un ZIP y súbelo al bucket de artefactos con una clave nueva para cada versión. No incluyas el CSV, la base local, archivos de usuario o credenciales.
4. En CloudFormation crea la pila con `infrastructure/taller.yaml` e indica `ArtifactBucket`, `ArtifactKey` y `AlertEmail`. Confirma la suscripción a las alertas. El simulador está apagado por defecto. Para una demo del equipo establece `EnableSimulation` en `true` y añade solo a los presentadores al grupo `demostradores`.
5. En el pool que indica `PoolId` crea las cuentas de acceso necesarias con contraseña permanente mediante la administración de Cognito. La aplicación admite autenticación por usuario y contraseña. No implementa el flujo de cambio de contraseña temporal. Guarda las credenciales fuera del repositorio.

### Carga inicial de datos

Para la carga inicial, asigna `AWS_REGION` a la región y `LIVE_TABLE`, `TRUSTED_TABLE` y `OUTBOX_TABLE` a las salidas `LiveTable`, `TrustedTable` y `OutboxTable`. Con el archivo oficial en `.local/dataset.csv` ejecuta `npm run seed`. La carga omite los IDs con referencia existente, incluidas las bajas autorizadas.

Después de la carga inicial, sigue los pasos de publicación del portal indicados arriba.

## Prueba de aceptación

- Comprueba la URL en una ventana privada, el acceso con la credencial y la apertura del mapa y que las rutas API rechazan sesiones sin token. Comprueba que un usuario común no puede ejecutar la simulación.
- Repite la demostración del README. Guarda evidencia real de los resultados y de las ejecuciones de Guardian en CloudWatch. Verifica también un evento externo al simulador en un entorno de pruebas aislado.
- Prueba una baja autorizada, un cambio posterior que deba preservarse y una solicitud de recuperación repetida. El barrido manual sirve como respaldo si falla un evento.
- Confirma acceso al repositorio y a la aplicación antes del cierre. Al finalizar la evaluación, el equipo responsable debe revisar los recursos que conserva y el costo de mantenerlos.
