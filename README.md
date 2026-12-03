# Tandil a pie

Prototipo de análisis de accesibilidad peatonal a 5, 10 y 15 minutos en Tandil, Argentina.

- **Explorador:** elegí un barrio y después un origen para estimar el alcance a pie, con controles de velocidad, pendientes y escaleras.
- **Mapa de brechas:** resume por barrio el porcentaje de puntos evaluables sobre calles residenciales desde los que se estiman más de 15 minutos al destino más cercano de cada categoría.
- **[Planificación](planificacion.html):** simulá una parada o centro de salud y compará brechas a 15 minutos. [Método](METODO_PLANIFICACION.md).
- **Resultados:** `BRECHAS_POR_BARRIO.csv` contiene los conteos por barrio, indicador y escenario. Los valores sin evidencia suficiente quedan sin porcentaje. Los espacios verdes figuran como referencia cartográfica, sin medir acceso mientras no se verifiquen sus entradas.

Página estática. Para correrla localmente, abrí `index.html` con los demás archivos en la misma carpeta. Solamente Argenmap necesita una conexión. Fuentes, atribuciones y limitaciones: [Créditos y método](CREDITOS.md).

El mapa es una estimación exploratoria, no una guía de navegación ni una auditoría de accesibilidad. La publicación en esta cuenta es una demostración técnica, no un portal oficial de la Facultad ni del Municipio.
