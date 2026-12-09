# Tacto `v2.0.0`: informe de preparación para el lanzamiento

Producción: https://bali-six-ebon.vercel.app/ (la URL pública no se volvió a comprobar en esta pasada; todo lo siguiente se midió en local el 9 de diciembre de 2026).

## Estado verificado

| Área | Resultado |
| --- | --- |
| Catálogo | 122 bloques React con licencia MIT (`npm run registry`: `registro: 122 bloques + core`) |
| Pruebas | `npm test` 71/71 (incluye el escáner estático de seguridad de los 123 paquetes del registro), `npm run test:vision` 2/2 |
| Lint | `oxlint --deny-warnings`: 0 errores y 0 avisos |
| Tipos | TypeScript `strict: true` en ambas configuraciones, 0 errores |
| Build | 0 errores, 0 `data:font/` en el CSS; `dist/index.html` precarga las dos tipografías críticas (Bricolage Grotesque y Geist) con `<link rel="preload">` |
| Tamaños del build | `index-*.css` 55 095 B, `blocks-*.css` 53 560 B, `index-*.js` 130 450 B; 421 archivos en `dist/assets` |
| Dependencias | `npm audit`: 0 vulnerabilidades; `npm ci --dry-run`: sin diferencias |
| Navegador | `npm run audit:blocks` bajo el CSP exacto de `vercel.json`: 122/122 páginas de bloques, escenarios de catálogo/paleta/docs/almacenamiento corrupto y axe claro/oscuro, 0 fallos, 0 violaciones de CSP |
| CLI real | `npx shadcn@4.24.1 add` contra el registro local: `huddle`, `animated-beam` y `prompt-box` instalan con exit 0 en `components/tacto/…` (núcleo `blocks.css` + `lib/` incluido en los bloques propios) y sin alertas de seguridad en los archivos |

## Experiencia y Core Web Vitals

Medición en Chromium real (Playwright) contra el build de producción servido con las cabeceras exactas de `vercel.json`, sin límite de red, 1440×900 claro y oscuro y 390×844 móvil oscuro:

| Métrica | Resultado |
| --- | --- |
| LCP | 64 ms en `/` (héroe de texto sin animación de entrada), 388 ms en `/docs` y fichas, 728 ms en `/bloques` (cuadrícula con 122 demos) |
| FCP | 56–64 ms en todas las rutas |
| CLS | 0 en todas las rutas y condiciones |
| Tareas largas | 0 en todas las rutas medidas |
| axe-core | 0 violaciones en las 6 rutas, en claro y oscuro, en móvil y con movimiento reducido |
| Desbordamiento horizontal | 0 en todas las rutas |
| Errores de consola o de página | 0 |
| Cookies / peticiones a terceros | 0 / 0 |
| Peso de `/` | 1 025 KB totales (605 KB JS, 82 KB CSS, 923 nodos DOM); `/docs` 729 KB |

- Scroll suave con Lenis (se desactiva con `prefers-reduced-motion`), View Transitions al alternar el tema y movimiento reducido respetado en todo el sitio.
- Revisión visual completada en escritorio (claro y oscuro) y móvil sobre `/`, `/bloques`, `/b/huddle`, `/b/prompt-box`, `/docs`, `/novedades` y `public/og.png`.

## Seguridad y privacidad

- CSP estricto (`script-src 'self'`, sin `unsafe-inline` en scripts), CORP, COOP, HSTS, `Referrer-Policy: no-referrer` y SRI `sha384` en `/theme-init.js`. El bloque `application/ld+json` del HTML produce 0 violaciones de CSP medidas en Chromium.
- `/.well-known/security.txt` (RFC 9116) apuntando a `/docs#privacidad` y a los avisos privados de GitHub.
- Escáner estático del registro en las pruebas: los 123 paquetes se verifican en cada ejecución contra `eval`, `new Function`, `dangerouslySetInnerHTML`, cookies, balizas, llamadas de red y rutas de escape.
- MCP de solo lectura con 9 herramientas y 8 recursos (`/api/mcp` y stdio): cuerpo máximo de 32 KB, defensa contra contaminación de prototipos y bombas de anidamiento, validación exacta de orígenes sin comodines, límite de 60 peticiones por minuto por IP y `Content-Security-Policy: default-src 'none'` en las respuestas de la API. SSRF bloqueado en Tacto Vision, incluidos IPv6 mapeados y el comodín de despliegues eliminado.
- 0 cookies y 0 peticiones a terceros medidas en la navegación; la API no registra datos en el servidor.
- Datos locales: tres claves en `localStorage` (`tacto-theme`, `tacto-feel`, `tacto-muted`), con el botón «Borrar datos locales» en `/docs#privacidad`.
- Metadatos por ruta (título, descripción, canonical, Open Graph y `noindex` en 404), `manifest.webmanifest` y `sitemap.xml` regenerado.

## Qué no está hecho

- La generación con un LLM real no está activa: `generate` responde 503 sin clave de proveedor.
- Stripe sigue diferido (ver `docs/STRIPE_CHECKLIST.md`); no hay cobros.
- La skill instalable para editores sigue en desarrollo.
- Bloques importados de Bencho y adaptados de SmoothUI, Motion Primitives y Magic UI conservan sus avisos MIT (`/licencias.txt`).

## Comandos ejecutados

```bash
npm run registry && npm test && npm run test:vision && npm run lint
npm run build && npm audit && npm ci --dry-run
TACTO_BASE_URL=http://127.0.0.1:4174 npm run audit:blocks   # servidor local con las cabeceras y reescrituras de vercel.json
npx --yes shadcn@4.24.1 add http://127.0.0.1:4174/r/huddle.json --yes --overwrite   # + animated-beam y prompt-box
```
