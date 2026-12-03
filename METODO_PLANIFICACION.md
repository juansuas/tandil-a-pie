# Tandil a pie · Planificación de accesibilidad peatonal

El simulador agrega **una parada de colectivo o un centro de salud hipotético** a los destinos registrados por categoría. No elimina ni relocaliza servicios existentes. La red de calles y los escenarios son los mismos que en el [mapa de brechas](barrios.html).

## Comparación

- El universo incluye 7.165 puntos de calles residenciales asignados inequívocamente a un barrio dentro del recorte. No se ponderan por población. Los puntos ya accesibles mantienen su condición; de los que están a más de 15 minutos se cuentan los que pasarían a quedar a 15 minutos o menos. El denominador se mantiene fijo: solo puntos evaluables en la línea de base.
- Se excluyen de la comparación los casos inciertos por borde, conexión o falta de dato. Se mantienen los mínimos del mapa de brechas: 10 puntos evaluados y por lo menos 75 % de los puntos evaluables para informar un porcentaje barrial.
- El escenario de referencia es 1,4 m/s, en plano y con escaleras; el alternativo es 0,9 m/s, con pendientes y sin escaleras. El cálculo va desde el origen al destino (incluida la dirección de la pendiente). Para una propuesta se calcula el acceso por la red al punto ajustado a una calle no escalonada, con distancia de ajuste informada para los clics.
- Las sugerencias buscan maximizar la cantidad de puntos que ganan acceso en el área elegida (todo el recorte o un barrio). Se evalúan 1.098 ubicaciones, una por celda de 160 m, a partir de los puntos muestreados sobre calles. Se muestran hasta tres alternativas separadas al menos 240 m. No son un óptimo continuo ni representan un escenario acumulado. Una alternativa puede quedar fuera del barrio objetivo y beneficiar a otros barrios.
- La visualización de destinos existentes muestra los registros de la categoría seleccionada. Como en el mapa de brechas, se computan los conectados a menos de 40 m de la red. No se verifican líneas, horarios, frecuencia, cruces, terrenos, capacidad, habilitaciones ni factibilidad operativa. El resultado sirve para orientar la revisión en territorio, no para decidir una instalación por sí solo.

## Fuentes

Callejero y red peatonal: [OpenStreetMap contributors, ODbL 1.0](https://www.openstreetmap.org/copyright). Límites de barrios: Overture Maps Divisions y OpenStreetMap (ODbL). Destinos: [IDE Tandil](https://mapa.tandil.gob.ar/geoservicios/). Fondos cartográficos: Argenmap/IGN (en línea), con respaldo de la red local. Pendientes aproximadas: Copernicus DEM GLO-30, créditos y limitaciones en el explorador. El archivo plan-data.js contiene una base derivada de la red y del muestreo de OpenStreetMap, bajo ODbL 1.0 con la misma atribución.
