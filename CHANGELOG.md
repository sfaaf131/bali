# Registro de cambios

Todos los cambios relevantes de Tacto. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/). La versión publicada en el sitio está en `/novedades`.

## [2.0.0] - 2026-12-09

### Añadido
- El catálogo queda en 122 bloques MIT pulidos uno a uno: propios, importados de Bencho y adaptados de SmoothUI, Motion Primitives y Magic UI, todos con licencia y atribución en `/licencias.txt`.
- Tipografía editorial Bricolage Grotesque para titulares y Geist para el texto, con héroe asimétrico alineado a la izquierda y una jerarquía de radios intencional.
- Desplazamiento suave con Lenis, View Transitions al alternar tema claro y oscuro e iconos geométricos propios en la interfaz del sitio.
- `/docs` rediseñado con índice adhesivo y sección `#privacidad`: 0 cookies, 0 telemetría y borrado de datos locales con un botón.
- Escáner automático de seguridad del registro en las pruebas: sin `eval`, sin código ofuscado, sin llamadas de red y sin rutas de escape en los 123 paquetes instalables.
- MCP blindado por HTTP y stdio: límite de 32 KB, defensa contra contaminación de prototipos y bombas de anidamiento, orígenes restringidos y CSP en las respuestas de la API.
- Verificación continua en navegador real de los 122 bloques: accesibilidad WCAG, desbordes, errores de consola, CSP estricta y ausencia de cookies.
- Metadatos por ruta (título, descripción, canonical y Open Graph), `manifest.webmanifest` y precarga de las tipografías críticas.

### Retirado
- Doce bloques de menor calidad (`rank-bars`, `gauge`, `heatmap`, `donut-chart`, `dot-field`, `grid-beams`, `word-rotate`, `split-reveal`, `spotlight-cards`, `section-hero`, `section-cta`, `section-features`) y las páginas internas sin uso (estudio de sonidos, laboratorio y `Open source` como página propia, ahora integrada en `/docs#privacidad`).
- Las pieles visuales del sitio y la dependencia de `@fontsource/inter` y Plus Jakarta Sans.

## [2.0.0-rc.1] - 2026-12-08

### Añadido
- Sistema de diseño de precisión: paleta alabastro y obsidiana, bordes de 1 px y contraste WCAG AA.
- El catálogo crece con bloques propios, 43 importados de Bencho y adaptaciones de SmoothUI y Motion Primitives, todo bajo licencia MIT.
- Catálogo con filtro por origen, conteos en vivo y atajo `/` para buscar.
- **Tacto DNA**: identidad de diseño portable en W3C DTCG 2025.10, con validador de contraste WCAG y de resorte, recetas de disposición y exportación a CSS, Tailwind v4 y `AGENTS.md`.
- **Tacto Connect**: servidor MCP de solo lectura con nueve herramientas, por stdio (`npm run mcp`) y por HTTP (`/api/mcp`).
- **Compilador de diseño**: compilador de diseño de intención a `TactoSpec v1` y cinco archivos reales, con tres direcciones y validación.
- **Tacto Upgrade** (`npm run upgrade-audit`): análisis estático y de solo lectura de CSS y TSX.
- **Tacto Vision** (`npm run vision`): auditor determinista de calidad visual con navegador real.
- `api/engine.mjs`: compilación determinista y estimación de costes. La generación con modelo de lenguaje responde 503 mientras no haya `TACTO_AI_API_KEY` en el servidor.
- Manifiesto estructurado `/r/catalog.json`, `AGENTS.md`, `CHANGELOG.md`, `ROADMAP.md` y `docs/ARCHITECTURE.md`.
- Tema y piel aplicados antes del primer pintado con `public/theme-init.js`, un script externo sin JavaScript en línea, compatible con la CSP estricta.
- Economía por unidad modelada (`src/platform/billing.ts`) y frontera del proveedor de pagos (`src/platform/billing-provider.ts`). Stripe y los pagos en vivo siguen diferidos: ver `docs/STRIPE_CHECKLIST.md`.

## [1.0.0-rc.1] - 2026-12-08

### Añadido
- Distribución open source bajo licencia MIT para los 116 bloques.
- Tipografías autoalojadas, sin peticiones a terceros.
- Encabezados CSP y de seguridad, y metadatos sociales Open Graph.
- Navegación móvil, foco dentro de los modales y contraste WCAG AA.
- Inferencia exacta de dependencias en el registro y resaltado de código sin `dangerouslySetInnerHTML`.

## [0.4.0] - 2026-12-07

### Cambiado
- De 84 a 116 bloques: importación de 43 bloques MIT de Bencho, retirando los equivalentes propios.
- Línea visual clara con ficha tipo banco de trabajo.
- Carga bajo demanda del código y de los demos.

## [0.3.0] - 2026-12-07

### Añadido
- Categoría Secciones: portada, funciones, testimonios, cifras, logos, llamado final y pie de página.
- Respuesta pasa de 3 a 11 bloques (botón con progreso, esqueleto, aviso, tooltip, estado vacío, confeti y más).
- Agentes suma hilo de chat, razonamiento plegable, bloque de código, selector de modelo, acciones y versiones de respuesta.
- Navegación suma diálogo, hoja inferior, menú, paginación y barra lateral; Entradas suma rango doble, calendario, buscador, contraseña y lista.
- Datos suma anillo, ranking en vivo y línea de tiempo. El catálogo llega a 84 bloques.

## [0.2.0] - 2026-12-07

### Añadido
- 35 bloques nuevos y cuatro categorías más: Datos, Texto, Fondos y Efectos (50 bloques en total).
- Gráficos de barras y de línea, indicador de aguja, tarjeta de métrica, tabla ordenable y mapa de actividad.
- Revisión de cambios, árbol de archivos, terminal, fuentes citadas y sugerencias para interfaces de agentes.
- Cinco pieles que cambian acento, radios, tipografía y fondo de todo el sitio.
- Registro compatible con shadcn en `/r` y `llms-full.txt` con la ficha completa de cada bloque.

## [0.1.0] - 2026-12-07

### Añadido
- Primera versión: 15 bloques en cuatro categorías (Agentes, Entradas, Respuesta y Navegación).
- Sistema de movimiento con tres ajustes globales: Calma, Elástico y Seco.
- 10 sonidos de interfaz sintetizados con Web Audio.
- Ficha por bloque con movimiento, accesibilidad y notas para el agente.
