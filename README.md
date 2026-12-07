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
- `src/pages/` — inicio, catálogo, ficha de bloque, sonidos, docs, precios, novedades.
- `public/llms.txt`, `public/r/` — índice para agentes y registro.

## Origen del código y licencias

Todo el código, los textos, el nombre, el logotipo y los sonidos de este repositorio se escribieron desde cero para este proyecto. No se copió código, texto, marca ni recurso gráfico o de audio de otras librerías; solo se tomaron ideas generales de producto (catálogo de demos vivos, ficha por componente, sistema de movimiento, entrega a agentes), que no son protegibles.

Dependencias de terceros: React, React Router, Motion y Lucide (MIT/ISC). Tipografías de Google Fonts bajo SIL Open Font License: Bricolage Grotesque, Geist, Geist Mono e Instrument Serif.

Pendiente antes de vender: verificar disponibilidad del nombre y dominio "Tacto" y registrar la marca; redactar la licencia comercial de los bloques Pro; conectar el cobro; construir el servidor MCP y la skill (hoy figuran como "pronto").
