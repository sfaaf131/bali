# Tacto

Bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento con un resorte global, pensados para que un agente de código los instale y los adapte.

- **124 bloques** React: MIT, con créditos en /licencias.txt.
- **10 sonidos** sintetizados con Web Audio, con tono ajustable. No hay archivos de audio.
- **5 pieles** (Tacto, Cobalto, Bosque, Chicle, Lima), tema claro y oscuro.
- **Resorte global** con tres ajustes (Calma, Elástico y Seco) y afinado en vivo de rigidez, amortiguación y masa.
- **Tacto Lab** en `/lab`: banco de composición con física y tema en vivo, enlaces compartibles y exportación a comando de instalación, JSX, tokens CSS y contexto para agentes.
- **Tacto DNA** (`/r/dna.json`, `src/lib/dna.ts`): identidad de diseño portable en W3C DTCG 2025.10 con validador de contraste y resorte, recetas de disposición y exportación a CSS, Tailwind v4 y `AGENTS.md`.
- **Compilador de diseño** (`src/platform/compiler.ts`): (intención → `TactoSpec v1` → cinco archivos reales) con tres direcciones, edición con deshacer y rehacer y proyectos locales, todo en el navegador y a coste $0.
- **Tacto Connect**: servidor MCP de solo lectura con nueve herramientas (incluye `compile_design_spec`, `validate_design_spec` y `audit_existing_css`) por stdio (`npm run mcp`) y por HTTP (`/api/mcp`).
- **Tacto Upgrade**: `npm run upgrade-audit -- --dir <carpeta>` analiza CSS y TSX de forma estática y de solo lectura.
- **`/api/engine`**: compilación determinista y estimación de costes; la generación con LLM sigue inactiva sin `TACTO_AI_API_KEY` en el servidor. `src/platform/billing.ts` modela la economía por unidad; no hay ningún procesador de pagos activo.
- **Tacto Vision**: `npm run vision -- --url <url>` audita una página con un navegador real y un veredicto determinista.
- **Hecho para agentes**: `/llms.txt`, `/llms-full.txt`, el manifiesto estructurado `/r/catalog.json`, un registro compatible con shadcn en `/r/*.json` y la guía [`AGENTS.md`](AGENTS.md).
- **Tipografías autoalojadas**: el sitio no hace peticiones a terceros.
- Licencia MIT.

## Inicio rápido

Instala un bloque como código editable en tu proyecto:

```bash
npx shadcn@latest add https://bali-six-ebon.vercel.app/r/prompt-box.json
```

Los bloques propios comparten un núcleo (`src/lib/feel.tsx`, `src/lib/sound.ts`, `src/blocks/blocks.css`) que el instalador ya incluye. Envuelve la aplicación una sola vez e importa los estilos:

```tsx
import { FeelProvider } from '@/lib/feel'
import '@/blocks/blocks.css'

<FeelProvider>
  <App />
</FeelProvider>
```

Los bloques con estilos propios (`components/tacto/<bloque>/`) son autocontenidos: no necesitan `FeelProvider`, y cada instalador trae sus estilos y el aviso MIT.

### Con agentes de código

- `/llms.txt` es el índice de bloques; `/llms-full.txt` trae la ficha completa con el código; `/r/catalog.json` es el manifiesto estructurado de los 124 bloques.
- [`AGENTS.md`](AGENTS.md) resume las reglas para agentes que usan o modifican Tacto.
- `/lab` permite armar una composición y exportar su contexto.
- Cada página de bloque tiene un botón **Copiar para agente** con el código, las dependencias y las reglas de uso.

## Desarrollo

Requiere Node 24 (recomendado) o 22.18+; `npm test` ejecuta archivos TypeScript directamente.

```bash
npm install
npm run dev            # http://localhost:5173
npm run registry       # regenera public/r, llms*.txt, robots.txt y sitemap.xml
npm test               # pruebas del registro, unitarias y del servidor MCP
npm run test:vision    # prueba de Tacto Vision en Chromium (página con defectos frente a la reparada)
npm run lint
npm run build
npm run audit:blocks   # revisa en un navegador las 124 fichas y los flujos clave (requiere un servidor en TACTO_BASE_URL, por defecto http://127.0.0.1:4173)
npm run audit:browser  # auditoría de rutas con capturas y axe-core
npm run mcp            # servidor MCP de solo lectura por stdio
npm run vision -- --url <url>              # auditoría visual determinista de una URL
npm run upgrade-audit -- --dir <carpeta>   # análisis estático de CSS y TSX
npm run benchmark:consistency              # banco de pruebas controlado de consistencia de diseño
```

`TACTO_URL` define el origen de los enlaces absolutos al regenerar los índices fuera de Vercel. Las variables opcionales están en [`.env.example`](.env.example).

## Estructura

- `src/blocks/`: un archivo por bloque propio, `blocks.css` (clases `tb-`) e `index.ts` con el catálogo.
- `src/lib/`: resorte global y tema (`feel.tsx`), sonidos (`sound.ts`), lienzo y resaltado de código.
- `src/pages/`, `src/ui/`: las páginas del sitio y sus piezas.
- `src/vendor/bencho/`: bloques de Bencho y su licencia.
- `public/r/`: registro compatible con shadcn. `public/llms.txt`, `public/llms-full.txt`, `public/robots.txt` y `public/sitemap.xml` se generan con `npm run registry`.
- `scripts/`: generador del registro, pruebas y auditorías.
- `.github/workflows/ci.yml`: registro, pruebas, lint y build en cada cambio, y verificación en navegador.

## Origen del código y licencias

`src/vendor/bencho/` contiene 43 bloques gratuitos de [Bencho](https://bencho.dev), publicados bajo licencia MIT (© 2026 Lorenzo Cabra). El aviso está en `src/vendor/bencho/LICENSE` y debe conservarse. Se mantienen como en el origen salvo un ajuste mínimo de contraste WCAG AA en `huddle/Huddle.css` (`--hdl-mute`); además, `src/bench.css` sobrescribe el color de `.ctx-of` en la vitrina. Las fotografías de demostración de `public/lab`, `public/crowd` y `public/blocks` se almacenan en el propio sitio: cinco son de dominio público (CC0 1.0, vía Wikimedia Commons) y dos se publican bajo la Unsplash License; los autores están en `public/licencias.txt`. No forman parte de la licencia MIT del código. Tacto no está afiliado a Bencho.

El resto del código, los textos, el nombre y los sonidos se escribieron para este proyecto.

Las tipografías (Plus Jakarta Sans, Geist, Geist Mono e Inter) se autoalojan con Fontsource bajo SIL Open Font License; sus textos están en `public/licenses/`.

El servidor MCP, Tacto DNA y Tacto Vision ya están incluidos (ver `docs/ARCHITECTURE.md`). Solo la skill instalable para editores sigue en desarrollo y no hace falta para usar el registro ni `llms.txt`.

## Documentación

- [`CHANGELOG.md`](CHANGELOG.md): qué cambió en cada versión.
- [`ROADMAP.md`](ROADMAP.md): qué existe hoy y qué está en desarrollo.
- [`AGENTS.md`](AGENTS.md): reglas para agentes de código.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): arquitectura, economía por unidad y seguridad.
- [`docs/STRIPE_CHECKLIST.md`](docs/STRIPE_CHECKLIST.md): lista para una futura activación de Stripe, que hoy está diferida.

## Contribuir y seguridad

- [`LICENSE`](LICENSE): MIT.
- [`CONTRIBUTING.md`](CONTRIBUTING.md): cómo proponer o modificar bloques.
- [`SECURITY.md`](SECURITY.md): cómo reportar una vulnerabilidad.
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md): código de conducta.
