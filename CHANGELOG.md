# Registro de cambios

Todos los cambios relevantes de Tacto. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/). La versión publicada en el sitio está en `/novedades`.

## [2.0.0-rc.1] - 2026-12-08

### Añadido
- Sistema de diseño de precisión: paleta alabastro y obsidiana, bordes de 1 px y radios de 14 px, con contraste WCAG AA en las cinco pieles.
- Portada asimétrica con un instrumento interactivo (dial, píldora, menú radial y mazo) y el resorte global ajustable en vivo.
- 5 bloques insignia originales: Dial con muescas, Píldora de estado, Menú radial, Mazo con inercia y Revisión de diff. El catálogo suma 121 bloques: 78 propios y 43 de Bencho (MIT).
- **Tacto Lab** (`/lab`): banco de composición con física y tema en vivo, enlaces compartibles y exportación a comando de instalación, JSX, tokens CSS y contexto para agentes.
- **Catálogo 2.0**: filtro por origen, conteos en vivo, vistas Galería, Compacto e Índice, y atajo `/` para buscar.
- Estudio de sonidos: osciloscopio, control de tono y pads con las teclas 1 a 0.
- **Tacto DNA** (`/dna`): identidad de diseño portable en W3C DTCG 2025.10, con validador de contraste WCAG y de resorte, recetas de disposición y exportación a CSS, Tailwind v4 y `AGENTS.md`.
- **Tacto Connect**: servidor MCP de solo lectura con nueve herramientas, por stdio (`npm run mcp`) y por HTTP (`/api/mcp`).
- **Tacto Create** (`/create`): compilador de diseño de intención a `TactoSpec v1` y cinco archivos reales, con tres direcciones, deshacer y rehacer y proyectos locales.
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
