# Santa en la nube

**MEGATHLON 2026 · UCSG · E01 · Quien es JSON**

Guion editable para 5 minutos y 3 voces. [Ver el PDF con capturas, arquitectura, cambios y defensa](Guion-Santa-en-la-nube-E01.pdf). Las cifras corresponden al CSV antes de las ediciones. Si usas la muestra de 120 solicitudes, lee los datos que aparezcan en pantalla.

## 0:00 a 0:35 · Voz 1 · La carta que cambió de regalo

Imaginen que una niña pide una bicicleta. El taller aprueba su carta, pero, justo antes del despacho, alguien cambia el regalo por carbón. ¿Cómo lo descubrimos a tiempo? ¿Y cómo recuperamos su pedido sin afectar a los demás?

Somos el equipo E01, Quien es JSON, de la Facultad de Ingeniería de la UCSG. Hoy vamos a seguir una entrega y después les vamos a mostrar qué pasa cuando alguien altera la lista de Santa.

**En pantalla**

Pulsa Descubre tu acceso para girar la credencial. En local, deja los campos vacíos y pulsa Entrar al taller. Deja que la animación llegue al 100 % y aparezcan los países.

*Ensayo sugerido para tres voces. Una sola persona también puede leer los seis bloques. Los tiempos incluyen las acciones.*

## 0:35 a 1:30 · Voz 1 · Del Polo Norte a Guayaquil

En el archivo del reto hay mil solicitudes de doce países. Algunas incluyen más de una unidad. Por eso, al inicio, esas mil solicitudes representan mil ciento ochenta y ocho regalos.

Vamos a Ecuador. Guayaquil tiene veintitrés solicitudes y veinticuatro regalos. Al elegir la ciudad, podemos seguir al trineo entre los edificios y ver dónde termina el viaje.

El archivo llega hasta la ciudad. Para recrear la entrega elegimos puntos públicos. La escena de Santa es una simulación y el pedido conserva su estado. ¿Qué tendría que pasar para autorizar un envío?

**En pantalla**

Elige Sudamérica, Ecuador y Guayaquil. Deja sonar el «¡Jo, jo, jo!» sin hablar encima. Al volver al mapa, pulsa Ciudad completa y después Centrar entrega.

*Las cifras corresponden al CSV inicial. El video y las capturas usan 120 pedidos de muestra. En ese modo, lee los totales visibles.*

## 1:30 a 2:20 · Voz 2 · Una edición que debe sobrevivir

Antes de enviar un regalo, necesitamos saber cuál es la última versión que aprobó el taller. Aquí tenemos la solicitud NAV-0129, una bicicleta para Guayaquil. Vamos a cambiar la cantidad a dos y a guardar.

Este cambio es legítimo. La aplicación actualiza la copia de trabajo y la referencia autorizada en una misma operación. En una base recién cargada, acabamos de crear la versión dos.

Recuerden ese número. Si al final de la prueba vuelve una sola bicicleta, habremos perdido una edición válida.

**En pantalla**

Pulsa Ir al taller. Abre NAV-0129, elige Editar, cambia Cantidad a 2 y pulsa Guardar cambios. Abre la ficha de nuevo para mostrar las dos bicicletas y ciérrala.

*Si el pedido ya fue editado, anota su versión y elige una cantidad distinta. Usa ese valor al verificar la recuperación.*

*Antes de ensayar con el conjunto oficial, comprueba que ambos pedidos estén disponibles. Si usas la muestra de 120 pedidos, elige la bicicleta que aparezca y usa el mismo ID durante toda la demostración.*

## 2:20 a 3:15 · Voz 2 · Dos incidentes y un despacho bloqueado

Vamos a provocar dos incidentes en la copia de trabajo. Las bicicletas se convierten en carbón y la solicitud del rompecabezas desaparece. Dejamos la autorreparación apagada para ver el daño.

En Guardian podemos comparar el registro alterado con el que aprobó el taller. Aquí siguen autorizadas dos bicicletas. Junto a cada valor vemos su huella digital.

Ahora intentemos despachar el carbón. El servidor vuelve a comparar los datos y bloquea la operación. Aunque alguien tenga la pantalla abierta desde antes del incidente, el control se aplica al intentar el envío.

**En pantalla**

Entra en **Guardian** y pulsa **Ataque Grinch**. En **Por un botón**, elige **Ambos casos**. Comprueba que el cambio a carbón corresponda a NAV-0129 y el robo a NAV-0002. Deja la autorreparación apagada y pulsa **Lanzar ataque**. Cuando termine la animación, pulsa **Ver los pedidos bloqueados**. Abre **Ver evidencia** en NAV-0129, cierra el detalle y pulsa **Intentar despacho** en esa fila.

*Señala el aviso rojo antes de que desaparezca. Si cambia el orden de los casos, guíate por el identificador del pedido.*

## 3:15 a 4:10 · Voz 3 · La prueba de las dos bicicletas

Vamos a recuperar primero la solicitud de las bicicletas. Fíjense en que el otro incidente sigue abierto. Ahora recuperamos también el rompecabezas.

Verificamos el conjunto. El taller calcula dos huellas SHA-256 sobre los registros ordenados. Aquí coinciden y vemos cero diferencias. En el historial podemos consultar qué se detectó, quién recuperó el pedido y qué se verificó.

Volvamos a la ficha. Ahí están las dos bicicletas. Ese detalle demuestra que conservamos el cambio que hicimos al principio. También recuperamos la solicitud eliminada sin reemplazar el resto de la lista.

**En pantalla**

Pulsa Recuperar en cada caso y luego Verificar datos. Muestra Las huellas coinciden y pulsa Descargar informe. Abre la evidencia del historial. Vuelve a Solicitudes y busca NAV-0129.

*El informe de verificación se descarga en JSON. Para repetir el ensayo, conserva el estado original de la solicitud y anota la cantidad que quedó guardada.*

## 4:10 a 5:00 · Voz 3 · Qué protegemos y cómo lo probamos

Hoy ejecutamos el taller en local con SQLite. Para AWS preparamos una plantilla con tres tablas en DynamoDB. Una guarda el trabajo diario, otra conserva la última versión aprobada y la tercera registra los incidentes.

En ese diseño, los cambios de la tabla operativa activan Guardian mediante DynamoDB Streams. El servidor también valida cada despacho. Así puede detenerlo incluso si la alerta todavía está en camino.

Al principio preguntamos qué pasaría si alguien reemplazara las bicicletas por carbón. Lo vimos en pantalla. El despacho se detuvo, recuperamos las dos bicicletas y quedó evidencia. Muchas gracias.

**En pantalla**

En Reportes señala la distribución por país. Regresa a Guardian y deja visible el historial. Si preguntan por AWS, abre el diagrama de la página 8.

*No presentes la infraestructura como desplegada. La aplicación local y sus pruebas son la evidencia disponible para esta exposición.*


## Prueba opcional para el jurado

En **Intento bloqueado**, pulsa **Intentar el cambio**. La mano del Grinch choca contra el escudo. Enseña la respuesta 409 y las dos huellas. Aquí Guardian impidió el cambio antes de que se guardara. En la prueba anterior detectó un cambio en la copia operativa, bloqueó el despacho y permitió la recuperación. Para esta presentación basta con los botones del taller.
