# Contribuir a Tacto

Gracias por querer mejorar Tacto. Esta guía resume cómo trabajar en el repositorio.

## Entorno local

Node 24 (recomendado) o 22.18+.

```bash
npm ci
npm run dev   # http://localhost:5173
```

## Crear o modificar un bloque

- Un solo archivo por bloque: `src/blocks/<Nombre>.tsx`, con export por defecto.
- Estilos en `src/blocks/blocks.css`, con clases de prefijo `tb-`. Usa solo variables CSS, para que funcione en los temas claro y oscuro.
- El movimiento sale de `useFeel().spring`; no definas resortes propios.
- El sonido es opcional y está silenciado por defecto: llama a `play(nombre)` solo como respuesta directa a una acción del usuario, nunca al cargar ni en bucle.
- Respeta `prefers-reduced-motion`: sin desplazamientos ni escalas, solo cambios de opacidad.
- Debe poder usarse con teclado y cumplir contraste WCAG AA en ambos temas.
- Completa la ficha en el catálogo (`src/blocks/index.ts`, `more.ts` o `more2.ts`): `use`, `avoid`, `motion`, `a11y`, `ai`, `controls` y `sounds`.

Ten en cuenta que las rutas que ve quien instala un bloque no son las del repositorio: el núcleo y los bloques propios se empaquetan bajo `components/tacto/` (`components/tacto/lib/feel.tsx`, `components/tacto/blocks.css`, `components/tacto/<bloque>/`), así que las fichas y los textos para agentes deben referirse a esas rutas de destino.

Después de tocar bloques, archivos del núcleo o metadatos del catálogo, ejecuta `npm run registry`. Así `public/r/`, `public/llms.txt`, `public/llms-full.txt`, `public/robots.txt` y `public/sitemap.xml` quedan sincronizados; la integración continua falla si no lo están.

## Código de terceros

`src/vendor/bencho/` conserva el código de Bencho bajo licencia MIT. Mantén `src/vendor/bencho/LICENSE`, no edites esos archivos salvo para corregir errores o accesibilidad, y documenta cada cambio en el README.

## Antes de abrir un pull request

```bash
npm run registry
npm test
npm run lint
npm run build
npm run audit:blocks   # si cambias interfaz o bloques; necesita vite preview en el puerto 4173
```

El repositorio compila con TypeScript `strict: true` y el lint es `oxlint --deny-warnings`: la política es de cero avisos, así que corrige también las advertencias antes de enviar.

Describe qué cambia y por qué, y adjunta capturas si hay cambios visuales. Al participar aceptas el [Código de conducta](CODE_OF_CONDUCT.md).
