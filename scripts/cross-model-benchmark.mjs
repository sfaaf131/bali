// Banco de pruebas controlado de consistencia de diseño: 3 pantallas x 3 condiciones, medidas en Chromium real.
// No llama a ninguna API de modelos: las pantallas de la condición A imitan la deriva típica de generaciones independientes.
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { applySpecPatch, compileIntentToSpec } from './compiler-runtime.mjs'
import { DNA_PRESETS, toCssTokens } from './dna-runtime.mjs'
import { auditCssAndMarkup } from './upgrade-runtime.mjs'
import { auditUrl } from './tacto-vision.mjs'

const OUT = '.tacto-mission/singularity/benchmark'
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==', 'base64')
const SCREENS = ['landing', 'dashboard', 'settings']
const head = (title) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>${title}</title>`

// Condición A: tres pantallas con estilos independientes, como saldrían de modelos distintos sin una identidad compartida.
const A = {
  landing: { css: `*{box-sizing:border-box}body{margin:0;background:#ffffff;color:#b4b4b4;font:16px/1.5 Arial,sans-serif}.hero{padding:48px 20px;background:linear-gradient(135deg,#7c3aed,#4f46e5);border-radius:24px;margin:16px}.hero h1{margin:0;font-size:40px;color:#ffffff}.card{background:#f5f3ff;border-radius:24px;padding:20px;margin:16px}.btn{min-height:44px;padding:0 20px;border:0;border-radius:24px;background:#7c3aed;color:#ffffff}`,
    body: `<main><div class="hero"><h1>Lanza tu producto</h1></div><div class="card"><h2>Rápido y bonito</h2><p>Texto de apoyo con poco contraste sobre blanco.</p><img src="/ok.png" width="40" height="40"><button class="btn" type="button">Empezar</button></div></main>` },
  dashboard: { css: `*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#0f172a;font:16px/1.5 Georgia,serif}main{padding:16px}h1{font-size:34px}.panel{width:620px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;padding:16px}.btn{min-height:44px;padding:0 16px;border:0;border-radius:6px;background:#2563eb;color:#ffffff}`,
    body: `<main><h1>Resumen</h1><h4>Métricas del mes</h4><div class="panel"><p>Ingresos 120.400 · Gastos 80.100</p><button class="btn" type="button">Exportar</button></div></main>` },
  settings: { css: `*{box-sizing:border-box}body{margin:0;background:#111827;color:#e5e7eb;font:16px/1.5 Verdana,sans-serif}main{padding:16px}h1{font-size:32px}.row{background:#1f2937;border-radius:0;padding:16px;margin-bottom:8px}.go{color:#10b981;cursor:pointer}.tiny{width:18px;height:18px;padding:0;border:1px solid #10b981;border-radius:0;background:transparent}`,
    body: `<main><h1>Ajustes</h1><div class="row"><div class="go" onClick="save()">Guardar cambios</div></div><div class="row"><button class="tiny" type="button" aria-label="Cerrar"></button></div></main>` },
}

// Condiciones B y C: las tres pantallas salen de una misma identidad y una TactoSpec v1.
const base = { name: 'Benchmark', skin: 'tacto', mode: 'claro' }
const specs = {
  landing: compileIntentToSpec({ ...base, prompt: 'Portada de un producto', archetype: 'landing', createdAt: '2026-12-09T00:00:00.000Z' }),
  dashboard: compileIntentToSpec({ ...base, prompt: 'Panel de métricas', archetype: 'dashboard', createdAt: '2026-12-09T00:00:00.000Z' }),
  settings: ['kpi-strip-1', 'workspace-split-2'].reduce((s, id) => applySpecPatch(s, { op: 'remove-section', sectionId: id }), compileIntentToSpec({ ...base, prompt: 'Ajustes de cuenta', archetype: 'dashboard', createdAt: '2026-12-09T00:00:00.000Z' })),
}
specs.settings.pages[0].h1 = 'Ajustes de la cuenta'
const tokens = toCssTokens(DNA_PRESETS.tacto)
const layout = `
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 var(--sans)}
.app{max-width:${DNA_PRESETS.tacto.geometry.maxWidth}px;margin:0 auto;padding:16px;display:grid;gap:16px}
h1{font:650 clamp(30px,4vw,48px)/1.05 var(--display);margin:0}
.sec{display:grid;gap:12px;padding:16px;border:1px solid var(--line-strong);border-radius:var(--r);background:var(--surface)}
.sec h2{font:650 22px var(--display);margin:0}.sec p{color:var(--muted);margin:0}
.grid{display:grid;gap:12px}.grid[data-columns='2']{grid-template-columns:repeat(2,minmax(0,1fr))}.grid[data-columns='3']{grid-template-columns:repeat(3,minmax(0,1fr))}
@media (max-width:720px){.grid[data-columns]{grid-template-columns:minmax(0,1fr)}}
.card{display:grid;gap:8px;padding:12px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--bg)}.card h3{font:600 16px var(--sans);margin:0}
.btn{min-height:44px;padding:0 16px;border:1px solid var(--ink);border-radius:var(--r-sm);background:var(--ink);color:var(--bg);font:inherit}
table{border-collapse:collapse;min-width:520px;width:100%}th,td{padding:8px;border-bottom:1px solid var(--line);text-align:left}th{color:var(--muted);font-weight:500}`
const pretty = (slug) => slug.split('-').map((w, i) => (i ? w : w[0].toUpperCase() + w.slice(1))).join(' ')
const table = (fixed) => {
  const t = `<table><caption class="tb-sr" style="position:absolute;left:-9999px">Movimientos recientes</caption><thead><tr><th scope="col">Concepto</th><th scope="col">Importe</th><th scope="col">Estado</th><th scope="col">Fecha</th></tr></thead><tbody><tr><td>Proveedor A</td><td>1.200 €</td><td>Aprobado</td><td>01/12</td></tr><tr><td>Proveedor B</td><td>860 €</td><td>Pendiente</td><td>03/12</td></tr></tbody></table>`
  return fixed ? `<div class="table-wrap" style="overflow-x:auto" tabindex="0" role="region" aria-label="Movimientos recientes">${t}</div>` : `<div class="table-wrap">${t}</div>`
}
const compiled = (screen, fixed) => {
  const spec = specs[screen]
  const sections = spec.pages[0].sections.filter((s) => s.visible).map((s) => `<section class="sec" aria-labelledby="${s.id}"><h2 id="${s.id}">${s.title}</h2><p>${s.subtitle}</p><div class="grid" data-columns="${s.columns}">${s.blocks.map((b) => `<div class="card"><h3>${pretty(b)}</h3><p>Bloque ${b} de Tacto.</p><button class="btn" type="button">Probar</button></div>`).join('')}</div></section>`).join('')
  const extra = screen === 'dashboard' ? `<section class="sec" aria-labelledby="mov"><h2 id="mov">Movimientos</h2>${table(fixed)}</section>` : ''
  const hero = screen === 'landing' ? '<img src="/ok.png" width="40" height="40" alt="Marca del producto">' : ''
  return { css: `${tokens}${layout}`, body: `<main class="app"><h1>${spec.pages[0].h1}</h1>${hero}${sections}${extra}</main>` }
}

const pages = {}
for (const s of SCREENS) {
  pages[`a-${s}`] = A[s]
  pages[`b-${s}`] = compiled(s, false)
  pages[`c-${s}`] = compiled(s, true)
}

const server = createServer((req, res) => {
  const name = req.url.slice(1).replace(/\.html$/, '')
  if (req.url === '/ok.png') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(PNG) }
  if (pages[name]) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(`${head(name)}<style>${pages[name].css}</style></head><body>${pages[name].body}</body></html>`) }
  res.writeHead(404); res.end('no encontrado')
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
mkdirSync(join(OUT, 'shots'), { recursive: true })

const conditions = [['A', 'a', 'no-tacto'], ['B', 'b', 'tacto-dna-spec'], ['C', 'c', 'tacto-dna-spec-vision']]
const results = { note: 'Banco de pruebas controlado con 3 pantallas por condición. No usa APIs de modelos de terceros: la condición A imita la deriva típica de generaciones independientes.', origin: 'local', generatedAt: new Date().toISOString(), conditions: {} }
const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
for (const [label, key, name] of conditions) {
  const entry = { name, screens: {}, totals: { errors: 0, warnings: 0, dimensions: {}, upgradeErrors: 0, upgradeWarnings: 0 } }
  const styles = new Set()
  for (const screen of SCREENS) {
    const id = `${key}-${screen}`
    const report = await auditUrl({ url: `${origin}/${id}.html`, dnaPath: 'public/r/dna.json', outDir: join(OUT, 'shots', id) })
    const upgrade = auditCssAndMarkup({ css: pages[id].css, tsx: pages[id].body })
    entry.screens[screen] = { verdict: report.verdict, summary: report.summary, dimensions: report.dimensions, upgrade: upgrade.summary }
    entry.totals.errors += report.summary.errors
    entry.totals.warnings += report.summary.warnings
    entry.totals.upgradeErrors += upgrade.summary.errors
    entry.totals.upgradeWarnings += upgrade.summary.warnings
    for (const [d, c] of Object.entries(report.dimensions)) { entry.totals.dimensions[d] ??= { errors: 0, warnings: 0 }; entry.totals.dimensions[d].errors += c.errors; entry.totals.dimensions[d].warnings += c.warnings }
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(`${origin}/${id}.html`)
    styles.add(JSON.stringify(await page.evaluate(() => {
      const cs = (el) => (el ? getComputedStyle(el) : null)
      const body = cs(document.body), btn = cs(document.querySelector('button, .btn, .go')), box = cs(document.querySelector('.card, .sec, .hero, .panel, .row'))
      return { bg: body.backgroundColor, text: body.color, font: body.fontFamily.split(',')[0].trim(), action: btn?.backgroundColor ?? btn?.color, radius: box?.borderRadius }
    })))
    await page.close()
  }
  entry.totals.distinctVisualIdentities = styles.size
  entry.verdicts = Object.fromEntries(SCREENS.map((s) => [s, entry.screens[s].verdict]))
  results.conditions[label] = entry
}
await browser.close()
server.close()

for (const [src, dest] of [['a-dashboard/mobile.png', 'cond-a-dashboard-mobile.png'], ['c-dashboard/mobile.png', 'cond-c-dashboard-mobile.png'], ['a-landing/desktop.png', 'cond-a-landing-desktop.png'], ['c-landing/desktop.png', 'cond-c-landing-desktop.png']]) copyFileSync(join(OUT, 'shots', src), join(OUT, dest))
writeFileSync(join(OUT, 'results.json'), JSON.stringify(results, null, 2))

const dims = ['layout-overflow', 'typography-hierarchy', 'accessibility-wcag', 'dna-consistency', 'media-privacy', 'performance-vitals']
const rows = [['Condición', 'Veredictos (landing/dashboard/settings)', 'Errores', 'Avisos', ...dims.map((d) => d.split('-')[0]), 'Upgrade err/avisos', 'Identidades visuales']]
for (const [label, entry] of Object.entries(results.conditions)) {
  rows.push([`${label} ${entry.name}`, Object.values(entry.verdicts).join('/'), entry.totals.errors, entry.totals.warnings, ...dims.map((d) => { const c = entry.totals.dimensions[d]; return c ? `${c.errors}e/${c.warnings}w` : '0' }), `${entry.totals.upgradeErrors}/${entry.totals.upgradeWarnings}`, entry.totals.distinctVisualIdentities])
}
const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)))
console.log('Banco de pruebas de consistencia (3 pantallas x desktop y mobile; 18 renders en Chromium)\n')
for (const r of rows) console.log(r.map((c, i) => String(c).padEnd(widths[i])).join(' | '))
console.log(`\nResultados: ${join(OUT, 'results.json')}`)
