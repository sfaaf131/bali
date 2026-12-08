# Tacto

Librería propia de bloques React interactivos, sonidos de interfaz sintetizados y un sistema de movimiento con un solo resorte global, pensada para agentes de código.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173
npm run registry   # regenera public/r/*.json (registro compatible con shadcn)
npm run build
```

## Estructura

- `src/blocks/` — un archivo por bloque más `blocks.css` (clases `tb-`) e `index.ts` (catálogo y ficha de cada bloque).
- `src/lib/feel.tsx` — resorte global (Calma, Elástico, Seco), tema y silencio.
- `src/lib/sound.ts` — 10 sonidos sintetizados con Web Audio, sin archivos.
- `src/pages/` — inicio, catálogo, ficha de bloque, sonidos, docs, open source y novedades.
- `public/llms.txt`, `public/r/` — índice para agentes y registro.

Los comandos de instalación que aparecen en el sitio usan el origen desde el que se abre la página. El registro incluye los archivos compartidos en cada instalador; no depende de un servidor local. Al regenerar los índices, define `TACTO_URL` para publicar enlaces absolutos fuera de Vercel (en Vercel se usa la URL del despliegue).

## Origen del código y licencias

**Código de terceros:** `src/vendor/bencho/` contiene 43 bloques gratuitos de Bencho (bencho.dev), tomados sin cambios de su registro público y publicados bajo licencia MIT (© 2026 Lorenzo Cabra). El aviso de licencia está en `src/vendor/bencho/LICENSE` y debe conservarse. Las fotografías originales no se incluyen: las imágenes de `public/lab`, `public/crowd` y `public/blocks` son propias. El nombre y la marca Bencho no se usan para identificar a Tacto.

Salvo el código de terceros indicado arriba, el código, los textos, el nombre, el logotipo y los sonidos de este repositorio se escribieron desde cero para este proyecto. Fuera de eso no se copió código, texto, marca ni recurso gráfico o de audio de otras librerías; solo se tomaron ideas generales de producto (catálogo de demos vivos, ficha por componente, sistema de movimiento, entrega a agentes), que no son protegibles.

Dependencias de terceros: React, React Router, Motion y Lucide (MIT/ISC). Las tipografías se autoalojan con Fontsource bajo SIL Open Font License: Plus Jakarta Sans, Geist, Geist Mono e Inter; sus licencias se copian a `public/licenses/` en la build.

## Licencia

El código propio de Tacto se publica bajo licencia MIT; ver `LICENSE`. El código de Bencho incluido en `src/vendor/bencho/` también es MIT y conserva su copyright y aviso de licencia.

Pendiente antes del lanzamiento público: confirmar la titularidad y disponibilidad del nombre/dominio “Tacto”, decidir la URL definitiva del repositorio y completar la preparación de contribución/seguridad. El servidor MCP y la skill siguen en desarrollo y no son necesarios para usar el registro actual.
