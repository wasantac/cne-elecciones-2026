# Resultados Elecciones Seccionales 2026 · Ecuador

Visor de resultados de prefecturas y alcaldías del 29 de noviembre de 2026.
Hecho con Astro 7 (SSR, adaptador Node), React 19, Tailwind 4, shadcn/ui y d3-geo.

```bash
pnpm install
pnpm dev                    # http://localhost:4321
pnpm build              # despliegue: Netlify (adaptador @astrojs/netlify, ver netlify.toml)
```

## Fuente de datos

| `RESULTS_SOURCE` | Qué hace |
|---|---|
| `teleamazonas` (por defecto) | JSON estático `origin.teleamazonas.com/Elecciones2027/data/resultados.json` (cada lugar indica `"fuente": "CNE"`). Se lee en el servidor porque no tiene CORS. |
| `mock` | Datos ficticios deterministas con nombres genéricos. La UI muestra el aviso "Datos de demostración". |
| `cne` | Deshabilitado. Documenta el contrato observado del sitio oficial (ver `src/lib/providers/cne.ts`). |

> **Ojo:** el feed de Teleamazonas es suyo. Revisa sus términos de uso antes de publicar
> y cita siempre la fuente. El feed trae porcentajes, no votos absolutos, y solo cubre
> las 23 prefecturas y 28 alcaldías principales.

### Por qué no se usa la API del CNE

- `https://www.cne.gob.ec/resultados-electorales/` responde 404. El visor oficial está en `https://elecciones2027.cne.gob.ec/`.
- Ese sitio llama a `api/Resultados/GetTotales`, `GetElectores`, `GetProcesadasReferendum` y `GetPregunta`.
  No son una API pública:
  - Están detrás de un reto anti-bot de Azure WAF.
  - Piden un token antiforgery ligado a la cookie de sesión.
  - Solo aceptan peticiones del mismo origen.
  - La noche de la elección respondían HTTP 500.
- Habrá datos directos del CNE cuando el CNE publique un endpoint abierto o un feed autorizado.

## Arquitectura

- `src/lib/providers/*`: adaptadores que convierten la fuente a `ResultsSnapshot` (`src/lib/types.ts`).
  - Un caché en memoria hace a lo sumo una petición al origen por intervalo (`cada` = 30 s).
  - Si el origen falla, se sirve el último corte bueno marcado como `stale`.
- `src/pages/api/resultados.json.ts`: endpoint que consume el cliente.
- `src/pages/index.astro`: hace SSR del primer corte, con lo que la página es útil sin JS y no hay un "0 %" inicial.
- `src/components/results/*`: isla React con el mapa, los filtros, las tarjetas y el detalle.
- `src/data/ecuador-provincias.json`: límites provinciales de geoBoundaries (CC0 1.0, dominio público), simplificados (~53 KB) y con el código de provincia del CNE.

## Mi zona (geolocalización)

- Botón "Usar mi ubicación". El navegador pide permiso solo cuando el usuario hace clic.
  - Si el permiso ya estaba concedido, la zona se actualiza sola al cargar.
  - La zona elegida se recuerda en `localStorage`.
- **Detección del cantón:** las coordenadas se resuelven *en el navegador*, viendo en qué polígono cantonal caen (`public/geo/cantones.json`, ~250 KB gzip, que se descarga solo al usarla). No se miden distancias.
  - Así La Puntilla cae en Samborondón y no en Guayaquil, y Cumbayá en Quito.
  - La ubicación nunca se envía al servidor.
- **Qué muestra:** la alcaldía del cantón (si está en la cobertura del feed) y la prefectura de la provincia, con sus candidatos.
- **Sin GPS o con el permiso denegado:** selector manual de ciudad o provincia.
- **Requisito:** la geolocalización necesita HTTPS en producción (en `localhost` funciona).
- **Licencia de los límites cantonales:** INEC / OCHA ROLAC vía geoBoundaries, **CC BY 3.0 IGO**. Requiere atribución, que ya está en el pie de página.

## Mejoras de UX frente al sitio oficial

- **Mapa interactivo:**
  - Prefecturas: provincias coloreadas por quién lidera.
  - Alcaldías: un punto por ciudad.
  - Tooltip con el top 3, clic para filtrar y Galápagos en un recuadro.
  - Accesible con teclado.
- **Todo de un vistazo:** tarjetas con el top 3, la ventaja en puntos y el avance de actas, sin tener que elegir combos y pulsar "Buscar".
- **Resumen:**
  - KPIs: lugares con resultados, avance de actas, partido que lidera más lugares y contienda más reñida (clicable).
  - Etiqueta "Reñido" cuando la ventaja es menor a 3 pp.
- **Búsqueda y orden:** búsqueda por lugar, candidato u organización; orden A–Z, más reñidas o más avance.
- **Enlaces compartibles:** el estado vive en la URL (`?d=alcaldes&p=9&lugar=…`). Botón "Compartir" en el detalle.
- **Actualización:**
  - Automática con cuenta regresiva y hora del corte; se pausa con la pestaña oculta.
  - Estados de error y de "último corte disponible".
- **Accesibilidad:** detalle con vista de barras o de tabla; los nombres no dependen solo del color.
- **Visual:** diseño mobile-first y modo oscuro.
