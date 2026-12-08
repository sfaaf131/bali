# Política de seguridad

## Versiones con soporte

| Versión | Soporte |
| --- | --- |
| `1.0.0-rc.1` y `main` | Sí |
| Anteriores | No |

## Cómo reportar una vulnerabilidad

No abras un issue público. Usa los avisos de seguridad privados de GitHub:
<https://github.com/sfaaf131/bali/security/advisories/new>

Incluye una descripción, los pasos para reproducirla, la ruta o el bloque afectado y el impacto que estimas.

## Postura de seguridad y privacidad

- Tacto es una aplicación estática de React y Vite, más un registro de código MIT para copiar. No tiene servidor propio, cuentas, cookies ni telemetría.
- El sitio no hace peticiones a terceros: las tipografías están autoalojadas.
- `vercel.json` define `Content-Security-Policy`, `Strict-Transport-Security`, `Cross-Origin-Opener-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.
- El resaltado de código se renderiza con elementos de React, sin `dangerouslySetInnerHTML`.
- Los hashes de URL malformados se manejan sin errores.
- La preferencia de tema, piel, resorte y sonido se guarda solo en `localStorage`, en tu navegador.

## Divulgación

Procuramos acusar recibo en un plazo de 7 días y avisarte cuando la corrección esté publicada. Pedimos que no divulgues el problema hasta entonces. Este es un proyecto mantenido por personas voluntarias, así que no podemos prometer plazos de resolución.
