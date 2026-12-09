# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| `2.0.0` y `main` | Sí |
| Anteriores | No |

## Cómo reportar una vulnerabilidad

No abras un issue público. Usa los avisos de seguridad privados de GitHub:
<https://github.com/sfaaf131/bali/security/advisories/new>

Incluye una descripción, los pasos para reproducirla, la ruta o el bloque afectado y el impacto que estimas. Los contactos y la política también están publicados en `/.well-known/security.txt`.

## Postura de seguridad y privacidad

- Tacto es una aplicación estática de React y Vite, más un registro de código MIT para copiar. No tiene cuentas, cookies ni telemetría, y no hace peticiones a terceros: las tipografías están autoalojadas.
- `vercel.json` define una CSP estricta (`script-src 'self'`, sin `unsafe-inline` para scripts) junto a `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`. `/theme-init.js` se carga con integridad de subrecurso `sha384`, verificada en las pruebas.
- Las respuestas de la API (`/api/mcp`, `/api/engine`) añaden `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`.
- El servidor MCP (HTTP y stdio) está blindado: cuerpo máximo de 32 KB, defensa contra contaminación de prototipos y bombas de anidamiento JSON, validación exacta de orígenes (sin comodines de subdominios) y límite de 60 peticiones por minuto por IP.
- Las pruebas incluyen un escáner estático de seguridad del registro: los 123 paquetes instalables (`/r/*.json` y `core.json`) se verifican en cada ejecución contra `eval`, `new Function`, `dangerouslySetInnerHTML`, cookies, balizas, llamadas de red y rutas de escape (`..` o rutas absolutas).
- El resaltado de código se renderiza con elementos de React, sin `dangerouslySetInnerHTML`.
- Solo tres claves se guardan en `localStorage`, en tu navegador: `tacto-theme`, `tacto-feel` y `tacto-muted`. Puedes borrarlas con el botón «Borrar datos locales» en `/docs#privacidad`.

## Divulgación

Procuramos acusar recibo en un plazo de 7 días y avisarte cuando la corrección esté publicada. Pedimos que no divulgues el problema hasta entonces. Este es un proyecto mantenido por personas voluntarias, así que no podemos prometer plazos de resolución.
