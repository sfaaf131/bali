// Controlled design consistency benchmark: 3 screens x 3 conditions measured in real Chromium.
// Calls no third-party LLM APIs: Condition A emulates typical unguided cross-screen drift.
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
const head = (title) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="icon" href="data:,"><title>${title}</title>`

// Condition A: three independently styled screens typical of uncoordinated generations without shared DNA.
const A = {
  landing: { css: `*{box-sizing:border-box}body{margin:0;background:#ffffff;color:#b4b4b4;font:16px/1.5 Arial,sans-serif}.hero{padding:48px 20px;background:linear-gradient(135deg,#7c3aed,#4f46e5);border-radius:24px;margin:16px}.hero h1{margin:0;font-size:40px;color:#ffffff}.card{background:#f5f3ff;border-radius:24px;padding:20px;margin:16px}.btn{min-height:44px;padding:0 20px;border:0;border-radius:24px;background:#7c3aed;color:#ffffff}`,
    body: `<main><div class="hero"><h1>Launch your product</h1></div><div class="card"><h2>Fast and sleek</h2><p>Low-contrast supporting copy on white.</p><img src="/ok.png" width="40" height="40"><button class="btn" type="button">Get started</button></div></main>` },
  dashboard: { css: `*{box-sizing:border-box}body{margin:0;background:#f8fafc;color:#0f172a;font:16px/1.5 Georgia,serif}main{padding:16px}h1{font-size:34px}.panel{width:620px;background:#ffffff;border:1px solid #cbd5e1;border-radius:6px;padding:16px}.btn{min-height:44px;padding:0 16px;border:0;border-radius:6px;background:#2563eb;color:#ffffff}`,
    body: `<main><h1>Overview</h1><h4>Monthly metrics</h4><div class="panel"><p>Revenue $120,400 · Expenses $80,100</p><button class="btn" type="button">Export</button></div></main>` },
  settings: { css: `*{box-sizing:border-box}body{margin:0;background:#111827;color:#e5e7eb;font:16px/1.5 Verdana,sans-serif}main{padding:16px}h1{font-size:32px}.row{background:#1f2937;border-radius:0;padding:16px;margin-bottom:8px}.go{color:#10b981;cursor:pointer}.tiny{width:18px;height:18px;padding:0;border:1px solid #10b981;border-radius:0;background:transparent}`,
    body: `<main><h1>Settings</h1><div class="row"><div class="go" onClick="save()">Save changes</div></div><div class="row"><button class="tiny" type="button" aria-label="Close"></button></div></main>` },
}

// Conditions B and C: all three screens share one Tacto DNA identity and TactoSpec v1.
const base = { name: 'Benchmark', skin: 'tacto', mode: 'light' }
const specs = {
  landing: compileIntentToSpec({ ...base, prompt: 'Product landing page', archetype: 'landing', createdAt: '2026-12-09T00:00:00.000Z' }),
  dashboard: compileIntentToSpec({ ...base, prompt: 'Metrics dashboard', archetype: 'dashboard', createdAt: '2026-12-09T00:00:00.000Z' }),
  settings: ['kpi-strip-1', 'workspace-split-2'].reduce((s, id) => applySpecPatch(s, { op: 'remove-section', sectionId: id }), compileIntentToSpec({ ...base, prompt: 'Account settings', archetype: 'dashboard', createdAt: '2026-12-09T00:00:00.000Z' })),
}
specs.settings.pages[0].h1 = 'Account settings'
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
  const t = `<table><caption class="tb-sr" style="position:absolute;left:-9999px">Recent activity</caption><thead><tr><th scope="col">Item</th><th scope="col">Amount</th><th scope="col">Status</th><th scope="col">Date</th></tr></thead><tbody><tr><td>Vendor A</td><td>$1,200</td><td>Approved</td><td>12/01</td></tr><tr><td>Vendor B</td><td>$860</td><td>Pending</td><td>12/03</td></tr></tbody></table>`
  return fixed ? `<div class="table-wrap" style="overflow-x:auto" tabindex="0" role="region" aria-label="Recent activity">${t}</div>` : `<div class="table-wrap">${t}</div>`
}
const compiled = (screen, fixed) => {
  const spec = specs[screen]
  const sections = spec.pages[0].sections.filter((s) => s.visible).map((s) => `<section class="sec" aria-labelledby="${s.id}"><h2 id="${s.id}">${s.title}</h2><p>${s.subtitle}</p><div class="grid" data-columns="${s.columns}">${s.blocks.map((b) => `<div class="card"><h3>${pretty(b)}</h3><p>Tacto ${b} block.</p><button class="btn" type="button">Try</button></div>`).join('')}</div></section>`).join('')
  const extra = screen === 'dashboard' ? `<section class="sec" aria-labelledby="mov"><h2 id="mov">Activity</h2>${table(fixed)}</section>` : ''
  const hero = screen === 'landing' ? '<img src="/ok.png" width="40" height="40" alt="Product mark">' : ''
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
  res.writeHead(404); res.end('Not found')
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${server.address().port}`
mkdirSync(join(OUT, 'shots'), { recursive: true })

const conditions = [['A', 'a', 'no-tacto'], ['B', 'b', 'tacto-dna-spec'], ['C', 'c', 'tacto-dna-spec-vision']]
const results = { note: 'Controlled benchmark with 3 screens per condition. Calls no third-party LLM APIs: Condition A models typical unguided drift.', origin: 'local', generatedAt: new Date().toISOString(), conditions: {} }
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
const rows = [['Condition', 'Verdicts (landing/dashboard/settings)', 'Errors', 'Warnings', ...dims.map((d) => d.split('-')[0]), 'Upgrade err/warn', 'Visual identities']]
for (const [label, entry] of Object.entries(results.conditions)) {
  rows.push([`${label} ${entry.name}`, Object.values(entry.verdicts).join('/'), entry.totals.errors, entry.totals.warnings, ...dims.map((d) => { const c = entry.totals.dimensions[d]; return c ? `${c.errors}e/${c.warnings}w` : '0' }), `${entry.totals.upgradeErrors}/${entry.totals.upgradeWarnings}`, entry.totals.distinctVisualIdentities])
}
const widths = rows[0].map((_, i) => Math.max(...rows.map((r) => String(r[i]).length)))
console.log('Design consistency benchmark (3 screens x desktop & mobile; 18 renders in Chromium)\n')
for (const r of rows) console.log(r.map((c, i) => String(c).padEnd(widths[i])).join(' | '))
console.log(`\nResults: ${join(OUT, 'results.json')}`)
