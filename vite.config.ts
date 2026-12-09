import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// Precarga las dos tipografías críticas (display y texto) en el HTML emitido para que el primer pintado no espere al CSS.
function preloadCriticalFonts(): Plugin {
  return {
    name: 'preload-critical-fonts',
    apply: 'build' as const,
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx.bundle) return html
        const wanted = ['bricolage-grotesque-latin-wght-normal', 'geist-latin-wght-normal']
        const links: string[] = []
        for (const name of Object.keys(ctx.bundle)) {
          if (!name.endsWith('.woff2')) continue
          if (wanted.some((w) => name.includes(w))) links.push(`    <link rel="preload" as="font" type="font/woff2" href="/${name}" crossorigin>`)
        }
        if (!links.length) return html
        return html.replace('</head>', `${links.join('\n')}\n  </head>`)
      },
    },
  }
}


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), preloadCriticalFonts()],
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      // Solo lo que usan todas las páginas va en paquetes fijos; three y el resto viajan con el bloque que los pide.
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules\/(react|react-dom|react-router|react-router-dom|scheduler)\// },
            { name: 'motion', test: /node_modules\/(motion|framer-motion|motion-dom|motion-utils)\// },
          ],
        },
      },
    },
  },
})
