import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { DEFAULT_ORIGIN } from './src/lib/dna.ts'

const SITE_ORIGIN = (process.env.TACTO_URL || DEFAULT_ORIGIN).replace(/\/+$/, '')

// Build-time origin for canonical, Open Graph, Twitter and JSON-LD URLs so TACTO_URL drives
// both the generated indexes and the HTML metadata.
function siteOriginHtml(): Plugin {
  return {
    name: 'site-origin-html',
    transformIndexHtml: (html) => html.replaceAll('__SITE_ORIGIN__', SITE_ORIGIN),
  }
}

// Preload the two critical variable fonts (display and body) so first paint does not wait for CSS.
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
  plugins: [react(), siteOriginHtml(), preloadCriticalFonts()],
  define: { __SITE_ORIGIN__: JSON.stringify(SITE_ORIGIN) },
  build: {
    assetsInlineLimit: 0,
    rolldownOptions: {
      // Only code shared across all routes goes into fixed chunks; heavy block deps stay lazy.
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
