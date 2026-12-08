# Arquitectura, economía y estrategia de Tacto

Este documento separa lo que existe y se puede comprobar hoy de lo que está preparado o planeado. Si algo no figura en la primera sección, no lo des por funcionando.

## 1. Verificado y funcionando hoy

| Pieza | Qué es | Dónde está | Cómo se comprueba |
| --- | --- | --- | --- |
| Catálogo | 116 bloques React: 73 propios y 43 de Bencho (MIT, con crédito) | `src/blocks/`, `src/vendor/bencho/` | `npm run audit:blocks` carga las 116 fichas |
| Registro | Paquetes compatibles con shadcn y manifiesto `/r/catalog.json` | `public/r/`, `scripts/build-registry.mjs` | `npm run registry` y `npm test` |
| Tacto Lab | Banco de composición con física y tema en vivo y exportación | `src/pages/Lab.tsx` | `/lab` |
| Tacto DNA | Identidad de diseño en W3C DTCG 2025.10, cinco pieles, recetas de disposición, validador de contraste y resorte | `src/lib/dna.ts`, `public/r/dna.json`, `public/r/recipes.json` | `npm test` (contraste WCAG y física calculados, sin puntuaciones inventadas) |
| Tacto Connect | Servidor MCP de solo lectura con nueve herramientas por stdio y por HTTP (`/api/mcp`) | `scripts/mcp-core.mjs`, `scripts/mcp-server.mjs`, `api/mcp.mjs` | `scripts/mcp.test.mjs` ejecuta una sesión real |
| Tacto Vision | Auditor determinista de calidad visual en un navegador real | `scripts/tacto-vision.mjs` | `npm run test:vision`: una página con defectos falla y la reparada pasa |
| Compilador de diseño | Compilador de diseño: intención → `TactoSpec v1` → cinco archivos, con tres direcciones, validación y proyectos locales | `src/platform/compiler.ts`, `src/lib/projects.ts` | `scripts/unit.test.mjs` y `scripts/unit.test.mjs` |
| Tacto Upgrade | Análisis estático y de solo lectura de CSS y TSX | `src/platform/upgrade.ts`, `scripts/tacto-upgrade.mjs` | `npm run upgrade-audit` y `scripts/unit.test.mjs` |
| API del motor | Compilación determinista y estimación de costes; `generate` responde 503 sin clave | `api/engine.mjs` | `scripts/mcp.test.mjs` |
| Economía por unidad | Libro de créditos idempotente y simulador de márgenes; solo modelado, sin procesador de pagos | `src/platform/billing.ts` | `scripts/unit.test.mjs` |
| Guía para agentes | Reglas de uso y contribución | `AGENTS.md`, `/llms.txt`, `/llms-full.txt` | Pruebas del registro |

Tacto Vision mide seis dimensiones sin juicio subjetivo: desbordamiento de diseño, jerarquía tipográfica, accesibilidad (axe y objetivos táctiles), consistencia con la identidad (tokens calculados frente al archivo DTCG), medios y privacidad (imágenes rotas, errores, peticiones externas) y rendimiento (LCP, CLS y tareas largas). El veredicto es `fail` si hay errores, `warn` si solo hay avisos y `pass` si no hay nada. No hay puntuación numérica.

## 2. Preparado, con claves propias o en el plan

- **`src/platform/ai-engine.ts`**: selector de modelos, estimador de coste y bucle de reparación acotado. Es código puro, sin claves ni respuestas simuladas. No llama a ningún proveedor: para usarlo hay que aportar un adaptador `repair`. Sin adaptador, el bucle se detiene con `status: 'unconfigured'` y no inventa código.
- **Uso con claves propias (BYOK)**: quien quiera generación asistida conecta su proveedor y paga directamente. Tacto no guarda claves ni código ajeno.
- **Hoja de ruta, sin construir**: generación alojada con LLM para el compilador de diseño, bucle multimodal de reparación gestionado y proyectos de usuario alojados. Nada de esto está implementado ni se promete con fecha.

## 3. Economía por unidad

Los precios son por millón de tokens y son los que se indicaron para diciembre de 2026 al preparar este documento. Compruébalos en la página de cada proveedor antes de basar decisiones en ellos.

| Modelo | Proveedor | Entrada | Entrada en caché | Salida | Nivel |
| --- | --- | --- | --- | --- | --- |
| `gemini-2.5-flash-lite` | Google | $0.10 | $0.01 | $0.40 | económico |
| `deepseek-v4-flash` | DeepSeek | $0.30 | $0.006 | $1.20 | económico |
| `qwen3-coder-flash` | Alibaba Qwen | $0.30 | $0.03 | $1.50 | económico |
| `gemini-3.1-flash-lite` | Google | $0.25 | $0.025 | $1.50 | equilibrado |
| `gemini-4-neon` | Google | $3.00 | $0.15 | $15.00 | frontera |

Una pantalla compacta usa 1 000 tokens nuevos, unos 3 000 de contexto en caché (identidad de diseño y componentes) y 2 500 de salida. Con esos números, `estimateCostUsd` da:

- Modelos económicos y equilibrado: entre $0.0011 y $0.0041 por llamada.
- `gemini-4-neon`: unos $0.041 por llamada.

Con el bucle acotado (un borrador y hasta dos reparaciones, tres llamadas como máximo) una pantalla cuesta entre $0.003 y $0.012. Un bucle ingenuo con un modelo de frontera, de cuatro a diez vueltas sin tope, cuesta entre $0.16 y $0.41. La inspección determinista (contraste, resorte, geometría, Tacto Vision) cuesta $0.000: se ejecuta en local.

El selector sube a un modelo de frontera solo si la tarea es de arquitectura compleja y se permitió de forma expresa. El bucle se detiene si no quedan errores, si faltan datos para reparar, si se agota el presupuesto (0.05 USD por defecto), si el número de errores no baja o tras dos iteraciones.

## 4. Seguridad y privacidad

- **Vistas aisladas**: Tacto Vision abre cada URL en un contexto de navegador nuevo y sin sesión.
- **Contra SSRF**: solo admite `http` y `https`, y por defecto solo `localhost`, `127.0.0.1`, `[::1]` y los despliegues propios. Bloquea redes privadas, direcciones de enlace local y metadatos de la nube antes de lanzar el navegador, y también aborta las peticiones internas durante la carga.
- **Servidor MCP remoto**: solo lectura, validación estricta de `Origin` contra reenlace de DNS, límite de 60 peticiones por minuto y por IP, cuerpo máximo de 32 KB y comprobación de cada slug antes de leer ningún archivo.
- **Claves**: nunca en el navegador ni en el repositorio; si se usan, solo en el servidor.
- **Datos**: el sitio no tiene cuentas, cookies ni telemetría y no hace peticiones a terceros. Ningún código privado sale a un proveedor externo sin una opción explícita del usuario.

## 5. Camino sostenible

- **Siempre gratis y MIT**: el catálogo, el registro, Tacto DNA, Tacto Vision, el servidor MCP de solo lectura y la guía para agentes.
- **Opcional con claves propias**: la generación asistida, pagada directamente al proveedor elegido.
- **Futuro de pago, si se construye**: créditos gestionados y QA alojado para quien no quiera operar su propia infraestructura. Siempre sin bloqueo: los archivos generados son código normal del usuario y las herramientas locales siguen funcionando sin cuenta.
