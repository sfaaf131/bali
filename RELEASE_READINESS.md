# Tacto `v2.0.0-rc.1`: informe de preparación para el lanzamiento

Producción: https://bali-six-ebon.vercel.app/ (la URL pública no se volvió a comprobar en esta pasada; todo lo siguiente se midió en local).

## Estado verificado

| Área | Resultado |
| --- | --- |
| Catálogo | 122 bloques React con licencia MIT (`npm run registry`: `registro: 122 bloques + core`) |
| Pruebas | `npm test` 69/69, `npm run test:vision` 2/2 |
| Lint | 0 errores; un aviso en `src/blocks/ContextMeter.tsx` (archivo protegido) |
| Build | 0 errores, 0 `data:font/` en el CSS |
| Dependencias | `npm audit`: 0 vulnerabilidades; `npm ci --dry-run`: sin diferencias |
| Navegador | `npm run audit:blocks` bajo el CSP exacto de `vercel.json`: 122/122 páginas, escenarios y axe claro/oscuro, 0 fallos, 0 violaciones de CSP |

## Experiencia

- Scroll suave con Lenis 1.3.30 (MIT, sin dependencias): se desactiva con `prefers-reduced-motion`, respeta los hashes y deja el scroll nativo en paneles internos (`data-lenis-prevent`).
- Cambio de tema claro/oscuro con View Transitions (círculo desde el botón), con respaldo de fundido y sin animación con movimiento reducido.
- `overscroll-behavior: none`, sin fondo de puntos fijo y `contain: layout style` en las tarjetas.
- Medición en Chromium (sin límite de red, ventana de 1440×900, rueda de ratón de arriba abajo): `/` a 60 fps de media, 0 tareas largas, fotograma máximo de 17 ms; `/bloques` con 122 tarjetas a 54 fps de media y p95 de 17 ms. Esa ruta tuvo una tarea larga de unos 900 ms al montarse una demo pesada de Bencho (cerca de `particles` o `glass-bubble`), que no se puede corregir sin tocar `src/vendor/bencho/`.
- CLS: 0,002 en `/` y 0,011 en `/bloques`.

## Seguridad y privacidad

- CSP estricto, CORP, COOP, HSTS, `Referrer-Policy: no-referrer` y SRI en `/theme-init.js`.
- `/.well-known/security.txt` (RFC 9116).
- MCP de solo lectura con 9 herramientas y 8 recursos (`/api/mcp`, Streamable HTTP, y stdio); la API exige `application/json`, rechaza claves de contaminación de prototipos, anidamiento mayor de 16 y más de 250 elementos, y limita las peticiones con memoria acotada.
- 0 cookies y 0 peticiones a terceros medidas en la navegación; la API no registra datos en el servidor.
- Datos locales: cuatro claves `tacto-*` en `localStorage`, con un botón para borrarlas en `/open-source`.

## Qué no está hecho

- La generación con un LLM real no está activa: `generate` responde 503 sin clave de proveedor.
- Stripe sigue diferido (ver `docs/STRIPE_CHECKLIST.md`); no hay cobros.
- La skill instalable para editores sigue en desarrollo.
- Bloques importados de Bencho y adaptados de SmoothUI y Motion Primitives conservan sus avisos MIT (`/licencias.txt`).

## Comandos ejecutados

```bash
npm run registry && npm test && npm run test:vision && npm run lint
npm run build && npm audit && npm ci --dry-run
TACTO_BASE_URL=http://127.0.0.1:4174 npm run audit:blocks   # servidor local con las cabeceras de vercel.json
```
