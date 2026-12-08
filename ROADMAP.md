# Hoja de ruta

Esta hoja de ruta separa lo que existe hoy de lo que está en desarrollo o es solo una intención. Si algo no aparece en «Disponible hoy», no lo des por funcionando.

## Disponible hoy (MIT, código abierto)

- 116 bloques React (73 propios y 43 de Bencho, MIT) con registro compatible con shadcn.
- Compilador de diseño (`src/platform/compiler.ts`): compilador de intención a `TactoSpec v1` y cinco archivos, en el navegador y a coste $0.
- Tacto Lab (`/lab`) y Tacto DNA (`/r/dna.json`, W3C DTCG 2025.10).
- Tacto Connect: servidor MCP de solo lectura con nueve herramientas, por stdio y en `/api/mcp`.
- Tacto Vision (`npm run vision`) y Tacto Upgrade (`npm run upgrade-audit`).
- `/api/engine`: compilación determinista y estimación de costes.
- `AGENTS.md`, `/llms.txt`, `/llms-full.txt` y `/r/catalog.json` para agentes de código.

## En desarrollo

- Skill instalable para editores, para buscar y aplicar bloques sin salir del editor.
- Variantes de cada bloque en Tailwind.
- Adaptador de un proveedor de modelos de lenguaje en `/api/engine`. Hoy, `generate` responde 503 `unconfigured` sin `TACTO_AI_API_KEY`, y no se produce ningún contenido simulado.

## Futuro Tacto Cloud (opcional, sin fecha)

- Proyectos alojados con varios usuarios y sincronización.
- Inferencia gestionada con créditos y auditoría visual alojada.
- Facturación con Stripe. **No está activa**: los pagos en vivo están diferidos hasta una aprobación expresa (ver `docs/STRIPE_CHECKLIST.md`).

## Principios

- Todo lo de «Disponible hoy» seguirá siendo MIT y funcionará sin cuenta.
- Las herramientas locales y el servidor MCP de solo lectura no dependerán de un servicio de pago.
- Ninguna fecha ni cifra aparece aquí sin respaldo; lo que no está construido se dice tal cual.
