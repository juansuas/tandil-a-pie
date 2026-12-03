# Créditos y método

- **Red y calles residenciales:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). `data.js` contiene la base derivada de red y sus metadatos de origen; se ofrece en el repositorio bajo ODbL 1.0.
- **Límites de barrios:** © OpenStreetMap contributors, [Overture Maps Foundation](https://docs.overturemaps.org/attribution/#divisions), ODbL 1.0. Los 60 identificadores de división y los vértices, comparados a seis decimales, coinciden con las entidades de la versión 2026-11-18.0. La geometría derivada está en barrio-data.js; el ZIP de trabajo no se incluye.
- **Argenmap gris:** [Instituto Geográfico Nacional](https://www.ign.gob.ar/AreaServicios/Argenmap/introduccion). Las teselas se solicitan al servicio oficial y no se incluyen en el repositorio.
- **Elevaciones:** Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. [Licencia de Copernicus DEM](https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf). Las organizaciones a cargo del programa Copernicus por ley o por delegación no incurren en responsabilidad por el uso de Copernicus WorldDEM-30.
- **Destinos y semáforos:** [IDE del Municipio de Tandil, servicio WFS](https://mapa.tandil.gob.ar/geoservicios/). Recorte piloto, consulta de diciembre de 2026. Solo se usan atributos cartográficos; no incluye información de contacto. La publicación del mapa no cambia los términos de las fuentes.
- **Identidad visual:** Facultad de Ciencias Humanas, UNICEN. El logotipo no forma parte de una licencia de software. **Lato** se distribuye de acuerdo con su [SIL Open Font License](OFL.txt).

## Lectura de resultados

La unidad del indicador son los puntos, ubicados aproximadamente cada 45 m sobre las calles residenciales cartografiadas. El cálculo busca por la red peatonal el destino con menor tiempo, sin limitarlo al barrio del origen. No se estima el porcentaje de población. Solo se muestran porcentajes con al menos 10 puntos evaluados y 75 % de cobertura. El mapa separa los casos no evaluables y no los cuenta como brechas. Declara cobertura parcial donde corresponde. El escenario alternativo de 0,9 m/s integra la pendiente y excluye escaleras; por eso no representa solo el efecto de ir más lento.

El acceso a una parada no incluye esperas ni frecuencias; el de un centro de salud no refleja horarios, turnos ni prestaciones. Los espacios verdes son polígonos, no entradas verificadas. Los límites barriales son una referencia de análisis, no una delimitación municipal certificada.
