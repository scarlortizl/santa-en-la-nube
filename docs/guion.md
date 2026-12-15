# Santa en la nube · E01 · Quien es JSON

## Exposición de cuatro minutos

Ensayen con una persona al teclado. Tengan abierto [el taller en AWS](https://dtbhgmyu8n27w.cloudfront.net/) con una cuenta que pueda simular incidentes. Comprueben los dos pedidos, la cantidad y la versión inicial antes de exponer. Si ya hay incidencias, usen dos pedidos disponibles. Reserven dos minutos adicionales para las preguntas.

### 0:00–0:35 · La promesa

«¿Qué pasaría si una bicicleta se convirtiera en carbón justo antes del envío? En Santa en la nube gestionamos destinatarios, regalos y estados de entrega. Guardian protege la última versión aprobada de cada pedido».

Enseña el tablero de AWS y abre Solicitudes. El conjunto inicial tiene mil solicitudes. El recorrido de Santa representa una entrega simulada en un lugar público de la ciudad. El recorrido no da por entregado un pedido.

### 0:35–1:05 · Un cambio válido

Abre NAV-0129. Si tiene una bicicleta, edita la cantidad a dos y guarda. Muestra el nuevo valor y su versión. Si ya había dos, elige otra cantidad y úsala durante el resto de la prueba.

«Esta edición sí está autorizada. La copia de trabajo y la de referencia se actualizan juntas. Al recuperar el pedido, queremos conservar las dos bicicletas».

### 1:05–2:00 · Dos sabotajes

En Guardian, abre Ataque del Grinch, selecciona **Por un botón** y los dos casos. Verifica NAV-0129 para la modificación y NAV-0002 para la eliminación. Deja desactivada la autorreparación. Ejecuta la simulación una sola vez. Si el tiempo apremia, pulsa **Saltar**. Muestra la evidencia y pulsa **Intentar despacho** sobre el caso alterado.

«En Operativa, el regalo cambió a carbón y la segunda solicitud desapareció. Confiable mantiene las versiones aprobadas. El servidor vuelve a comparar ambas copias al despachar y rechaza el envío. La animación representa el incidente que registró el sistema».

### 2:00–2:55 · Recuperación y prueba

Pulsa **Recuperar** para cada caso. Muestra que uno sigue pendiente mientras el otro ya se recuperó. Pulsa **Verificar datos**. Señala el resultado obtenido y descarga el informe. Si persisten diferencias, revisa los casos pendientes antes de afirmar que hay igualdad.

«Restauramos solo los pedidos afectados. Comparamos las huellas SHA-256 del conjunto operativo y del autorizado, y conservamos el historial. Volvieron las dos bicicletas y el rompecabezas. Se conservó el cambio legítimo».

### 2:55–3:45 · AWS y prevención

«CloudFront publica la aplicación desde S3. Cognito identifica al usuario. API Gateway y Lambda procesan las operaciones sobre DynamoDB. La simulación por botón invoca el detector directamente. Ante un cambio externo, DynamoDB Streams activa la función Guardian. Además de restaurar, queremos evitar que se acepte una escritura desactualizada».

En **Intento bloqueado**, pulsa **Intentar el cambio** y enseña el conflicto 409 y las huellas sin cambios. Prepara como respaldo una evidencia de la integración adicional desplegada, por ejemplo la alerta SNS vinculada a un incidente, una versión archivada en S3 con Object Lock o una ejecución del auditor programado. Identifica el pedido y la hora sin revelar datos personales ni credenciales. El botón por sí solo no demuestra el disparo de Streams ni la entrega de un correo.

### 3:45–4:00 · Cierre

«Guardian detecta el cambio y la eliminación, bloquea el despacho y recupera la última versión autorizada. El historial nos permite explicar qué ocurrió y cómo lo comprobamos».

## Dos minutos de preguntas

- **¿Por qué no recargar el CSV?** Se perderían los cambios válidos posteriores a la carga.
- **¿Qué protege la huella?** Permite comprobar que los datos coinciden con la referencia. La confianza depende también de proteger esa referencia y su archivo.
- **¿Qué pasa si la alerta tarda?** El servidor valida las copias antes de despachar. El auditor programado es una segunda vía de detección.
- **¿Qué diferencia hay entre los modos?** La simulación por botón modifica la copia operativa de prueba. El intento bloqueado se rechaza antes de escribir. El monitor observa incidentes externos. Reproducir una escena no altera solicitudes.
