# AGENTS.md

Guía para agentes de código que usan o modifican Tacto 2.0: 122 bloques React (MIT).

## Descubrimiento

- `/r/catalog.json`: metadatos estructurados de todos los bloques (categoría, origen, dependencias, controles, sonidos y reglas de uso).
- `/r/registry.json`: índice del registro compatible con shadcn.
- `/r/<slug>.json`: paquete autocontenido de un bloque, con sus archivos y dependencias.
- `/llms.txt`: índice legible. `/llms-full.txt`: ficha completa de cada bloque con su código.

- `/r/dna.json` (W3C DTCG 2025.10), `/r/dna-presets.json` y `/r/recipes.json`: identidad de diseño y recetas de disposición.
- Servidor MCP de solo lectura: `node scripts/mcp-server.mjs` (stdio) o `POST /api/mcp` (HTTP). Herramientas: `search_components`, `get_component`, `get_design_system`, `get_layout_recipe`, `inspect_design_consistency`, `export_design_context`.
- Las nueve herramientas MCP incluyen además `compile_design_spec`, `validate_design_spec` y `audit_existing_css`. El compilador de diseño (`TactoSpec v1`) está en `src/platform/compiler.ts` y `npm run upgrade-audit -- --dir <carpeta>` audita CSS y TSX de forma estática. `POST /api/engine` ofrece compilación determinista y estimación de costes; la generación con LLM requiere `TACTO_AI_API_KEY` y no devuelve contenido simulado.
- La identidad de diseño vive en `/r/dna.json` y `src/lib/dna.ts`; `npm run vision -- --url <url>` audita una página con navegador real y devuelve un veredicto determinista.

## Instalación

```bash
npx shadcn@latest add <origen>/r/<slug>.json
```

- Los bloques propios de Tacto comparten un núcleo. Envuelve la aplicación una sola vez en `<FeelProvider>` (`components/tacto/lib/feel.tsx`) e importa `components/tacto/blocks.css`.
- Los bloques instalados en `components/tacto/<bloque>/` (MIT) son autocontenidos. Conserva `components/tacto/LICENSES.txt` junto al código.

## Restricciones de movimiento, sonido y estilo

- Lee el resorte con `useFeel().spring`. No definas resortes propios incompatibles con el global.
- Llama a `play(nombre)` solo como respuesta directa a una acción del usuario, nunca al montar ni en bucles.
- Respeta `prefers-reduced-motion`.
- Usa variables CSS (`--bg`, `--surface`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`, `--ok`, `--bad`) en lugar de colores fijos, para que funcionen en claro y oscuro.
- Mantén el prefijo `tb-` en las clases de los bloques propios.
- Lee "cuándo usarlo" y "cuándo no" de la ficha antes de elegir un bloque.

## Comandos y verificaciones

```bash
npm run registry       # regenera public/r, llms*.txt, robots.txt y sitemap.xml
npm test
npm run lint
npm run build
npm run audit:blocks   # navegador: fichas y flujos clave (requiere un servidor en TACTO_BASE_URL)
```

Tras cambiar bloques, el núcleo o los metadatos del catálogo, ejecuta `npm run registry` y revisa que los archivos generados no queden desfasados. No modifiques `src/vendor/bencho/` salvo para corregir errores o accesibilidad, y documenta el cambio.
