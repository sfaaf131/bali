// Tacto Vision: auditor determinista de calidad visual y consistencia con la identidad de diseño. Sin puntuaciones subjetivas.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { AxeBuilder } from '@axe-core/playwright'
import { chromium } from 'playwright'

const DEFAULT_HOSTS = ['localhost', '127.0.0.1', '[::1]', 'bali-six-ebon.vercel.app']
const vercelHost = () => (/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(process.env.VERCEL_URL ?? '') ? process.env.VERCEL_URL.toLowerCase() : null)
const VIEWPORTS = {
  desktop: { width: 1440, height: 900, isMobile: false, hasTouch: false },
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true },
}

const isLinkLocal = (host) => /^169\.254\./.test(host) || host === 'metadata.google.internal' || /^\[?fe80:/i.test(host) || host === '[fd00:ec2::254]' || /^\[?::ffff:/i.test(host)
const isUnspecified = (host) => /^\[?(?:0*:){1,7}0?\]?$/.test(host)
const isPrivate = (host) => /^10\./.test(host) || /^192\.168\./.test(host) || /^172\.(1[6-9]|2\d|3[01])\./.test(host) || /^0\./.test(host) || /^127\./.test(host) && host !== '127.0.0.1' || /^\[?f[cd][0-9a-f]{2}:/i.test(host)

export function assertAllowedTargetUrl(urlStr, allowOrigins = []) {
  let url
  try { url = new URL(urlStr) } catch { throw new Error(`URL no válida: ${urlStr}`) }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error(`Protocolo no permitido (${url.protocol}): solo http y https.`)
  const host = url.hostname.toLowerCase()
  if (isLinkLocal(host)) throw new Error(`Host bloqueado (enlace local o metadatos de la nube): ${host}.`)
  const explicit = allowOrigins.some((o) => o === url.origin || o === host)
  if ((isPrivate(host) || isUnspecified(host)) && !explicit) throw new Error(`Host bloqueado (red privada): ${host}. Añádelo con --allow-origin si es intencional.`)
  if (!(DEFAULT_HOSTS.includes(host) || host === vercelHost() || explicit)) throw new Error(`Host no permitido: ${host}. Permitidos: ${DEFAULT_HOSTS.join(', ')} o --allow-origin.`)
  return url
}

const hexOf = (token) => (typeof token?.$value === 'string' ? token.$value : token?.$value?.hex)?.toLowerCase()
function loadDna(dnaPath) {
  if (!dnaPath) return null
  const json = JSON.parse(readFileSync(dnaPath, 'utf8'))
  const pick = (mode) => Object.fromEntries(['bg', 'surface', 'ink', 'muted', 'accent'].map((k) => [`--${k}`, hexOf(json.color?.[mode]?.[k])]).filter(([, v]) => v))
  return { light: pick('light'), dark: pick('dark'), radius: json.dimension?.radius?.$value?.value }
}

const OBSERVERS = () => {
  window.__vision = { lcp: 0, cls: 0, longTasks: [] }
  const watch = (type, fn) => { try { new PerformanceObserver((list) => list.getEntries().forEach(fn)).observe({ type, buffered: true }) } catch { /* tipo no disponible */ } }
  watch('largest-contentful-paint', (e) => { window.__vision.lcp = e.startTime })
  watch('layout-shift', (e) => { if (!e.hadRecentInput) window.__vision.cls += e.value })
  watch('longtask', (e) => { window.__vision.longTasks.push(Math.round(e.duration)) })
}

function inspectPage({ tokens, mobile, width }) {
  const visible = (el) => {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) !== 0
  }
  const sel = (el) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : ''}`
  const iw = width
  const clippedByScroller = (el) => {
    for (let p = el.parentElement; p; p = p.parentElement) {
      const o = getComputedStyle(p).overflowX
      if (['auto', 'scroll', 'hidden', 'clip'].includes(o) && p.getBoundingClientRect().right <= iw + 1) return true
    }
    return false
  }
  const interactive = [...document.querySelectorAll('a, button, input:not([type=hidden])')].filter(visible)
  const clipped = interactive.filter((el) => el.getBoundingClientRect().right > iw + 1 && !clippedByScroller(el)).map((el) => ({ selector: sel(el), left: Math.round(el.getBoundingClientRect().left), right: Math.round(el.getBoundingClientRect().right) }))
  const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter(visible).map((h) => ({ level: Number(h.tagName[1]), selector: sel(h), size: parseFloat(getComputedStyle(h).fontSize) }))
  const probe = document.createElement('div')
  document.body.append(probe)
  const rootStyle = getComputedStyle(document.documentElement)
  const colors = {}
  for (const name of Object.keys(tokens)) {
    probe.style.color = ''
    probe.style.color = `var(${name})`
    const raw = rootStyle.getPropertyValue(name).trim()
    const m = raw ? getComputedStyle(probe).color.match(/\d+(\.\d+)?/g) : null
    colors[name] = m ? `#${m.slice(0, 3).map((n) => Math.round(Number(n)).toString(16).padStart(2, '0')).join('')}` : null
  }
  probe.remove()
  const dark = document.documentElement.dataset.theme === 'oscuro' || document.documentElement.classList.contains('dark')
  const radiusRaw = rootStyle.getPropertyValue('--r').trim()
  return {
    scrollWidth: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth), innerWidth: iw, clipped, headings, dark,
    bodySize: parseFloat(getComputedStyle(document.body).fontSize), colors, radius: radiusRaw ? parseFloat(radiusRaw) : null,
    small: mobile ? interactive.filter((el) => !(el.tagName === 'A' && getComputedStyle(el).display === 'inline')).map((el) => {
      const target = el.tagName === 'INPUT' && el.type === 'range' ? el.closest('label') ?? el : el
      const r = target.getBoundingClientRect()
      return { selector: sel(el), w: Math.round(r.width), h: Math.round(r.height) }
    }).filter((t) => t.w < 32 || t.h < 32) : [],
    brokenImages: [...document.images].filter((img) => img.loading !== 'lazy' && (!img.complete || img.naturalWidth === 0)).map((img) => img.getAttribute('src') ?? '(sin src)'),
    vitals: window.__vision ?? { lcp: 0, cls: 0, longTasks: [] },
  }
}

function findingsFor(vp, data, extras, dna, axeViolations) {
  const out = []
  const add = (dimension, severity, code, message, fix, extra = {}) => out.push({ viewport: vp, dimension, severity, code, message, fix, ...extra })

  if (data.scrollWidth > data.innerWidth) add('layout-overflow', 'error', 'HORIZONTAL_OVERFLOW', `La página se desborda horizontalmente: scrollWidth ${data.scrollWidth} px > ancho ${data.innerWidth} px.`, 'Quita anchos fijos, usa max-width: 100% y min-width: 0 en los hijos de rejillas y flex.', { measured: data.scrollWidth, expected: `<= ${data.innerWidth}` })
  for (const c of data.clipped) add('layout-overflow', c.left >= data.innerWidth ? 'error' : 'warning', 'CLIPPED_INTERACTIVE', `${c.selector} queda fuera del borde derecho (${c.left}-${c.right} px de ${data.innerWidth}).`, 'Haz que el elemento quepa en el ancho disponible o permite que su contenedor haga scroll.', { selector: c.selector })

  const levels = data.headings
  if (!levels.some((h) => h.level === 1)) add('typography-hierarchy', 'error', 'NO_H1', 'No hay ningún h1 visible.', 'Añade un único h1 con el título de la página.')
  for (let i = 1; i < levels.length; i++) if (levels[i].level - levels[i - 1].level > 1) add('typography-hierarchy', 'warning', 'HEADING_SKIP', `Se salta de h${levels[i - 1].level} a h${levels[i].level} (${levels[i].selector}).`, `Usa h${levels[i - 1].level + 1} en ese punto.`, { selector: levels[i].selector })
  if (data.bodySize < 14) add('typography-hierarchy', 'warning', 'BODY_TOO_SMALL', `El texto base mide ${data.bodySize} px.`, 'Define body { font-size: 16px } (mínimo 14 px).', { measured: data.bodySize, expected: '>= 14' })
  const h1 = levels.find((h) => h.level === 1)
  if (h1 && h1.size < 24) add('typography-hierarchy', 'warning', 'H1_TOO_SMALL', `El h1 mide ${h1.size} px.`, 'Sube el h1 a 24 px o más.', { selector: h1.selector, measured: h1.size, expected: '>= 24' })

  for (const v of axeViolations) add('accessibility-wcag', v.impact === 'critical' || v.impact === 'serious' ? 'error' : 'warning', `AXE_${v.id}`, `${v.help} (${v.nodes.length} elemento${v.nodes.length === 1 ? '' : 's'}).`, v.nodes[0]?.failureSummary?.replace(/\s+/g, ' ').trim() ?? v.description, { selector: v.nodes[0]?.target?.join(' ') })
  for (const t of data.small) {
    const floor = t.w < 24 || t.h < 24
    add('accessibility-wcag', floor ? 'error' : 'warning', floor ? 'TAP_TARGET_WCAG_AA' : 'TAP_TARGET_COMFORT', `${t.selector} mide ${t.w}x${t.h} px en móvil; ${floor ? 'por debajo del mínimo de 24 px de WCAG 2.2 AA (2.5.8)' : 'el tamaño cómodo es 32 px por lado'}.`, floor ? 'Dale al elemento al menos 24 px de ancho y de alto (idealmente 40 px o más).' : 'Dale al elemento al menos 32 px de ancho y de alto (idealmente 40 px o más).', { selector: t.selector, measured: `${t.w}x${t.h}`, expected: floor ? '>= 24x24' : '>= 32x32' })
  }

  if (dna) {
    const expected = data.dark ? dna.dark : dna.light
    for (const [name, want] of Object.entries(expected)) {
      const got = data.colors[name]
      if (got !== want) add('dna-consistency', name === '--bg' || name === '--ink' ? 'error' : 'warning', `DRIFT_${name.slice(2).toUpperCase()}`, `${name} es ${got ?? 'no está definido'} y la identidad pide ${want} (tema ${data.dark ? 'oscuro' : 'claro'}).`, `:root { ${name}: ${want}; }`, { measured: got, expected: want })
    }
    if (dna.radius !== undefined && data.radius !== dna.radius) add('dna-consistency', 'warning', 'DRIFT_R', `--r es ${data.radius === null ? 'indefinido' : `${data.radius}px`} y la identidad pide ${dna.radius}px.`, `:root { --r: ${dna.radius}px; }`, { measured: data.radius, expected: dna.radius })
  }

  for (const src of data.brokenImages) add('media-privacy', 'error', 'BROKEN_IMAGE', `La imagen ${src} no se carga.`, 'Corrige la ruta de la imagen o elimínala.', { selector: `img[src="${src}"]` })
  for (const m of extras.pageErrors) add('media-privacy', 'error', 'PAGE_ERROR', `Excepción no capturada: ${m}`, 'Corrige el error de JavaScript.')
  for (const m of extras.consoleErrors) add('media-privacy', 'error', 'CONSOLE_ERROR', `console.error: ${m}`, 'Revisa el mensaje y corrige su causa.')
  for (const m of extras.badResponses) add('media-privacy', 'error', 'BAD_RESPONSE', `Respuesta HTTP ${m}`, 'Corrige o elimina el recurso que falla.')
  if (extras.external.length) add('media-privacy', 'warning', 'EXTERNAL_REQUESTS', `${extras.external.length} petición(es) a otros orígenes: ${extras.external.slice(0, 5).join(', ')}.`, 'Aloja esos recursos en tu propio origen para no compartir datos de visitantes con terceros.')

  const { lcp, cls, longTasks } = data.vitals
  if (lcp > 2500) add('performance-vitals', 'error', 'LCP_SLOW', `LCP de ${Math.round(lcp)} ms (límite 2500 ms).`, 'Reduce el recurso más grande de la primera pantalla o precárgalo.', { measured: Math.round(lcp), expected: '<= 2500' })
  if (cls > 0.1) add('performance-vitals', 'error', 'CLS_HIGH', `CLS de ${cls.toFixed(3)} (límite 0.1).`, 'Reserva espacio con width y height o aspect-ratio en imágenes y bloques que cargan tarde.', { measured: Number(cls.toFixed(3)), expected: '<= 0.1' })
  for (const d of longTasks.filter((n) => n > 200)) add('performance-vitals', 'warning', 'LONG_TASK', `Tarea larga de ${d} ms en el hilo principal.`, 'Divide el trabajo pesado o muévelo fuera del hilo principal.', { measured: d, expected: '<= 200' })
  return out
}

function repairPromptFor(url, verdict, findings) {
  const lines = [`# Reparaciones de Tacto Vision para ${url}`, '', `Veredicto: ${verdict}. Corrige primero los errores y después los avisos; no cambies nada que no aparezca aquí.`, '']
  for (const [severity, title] of [['error', 'Errores'], ['warning', 'Avisos']]) {
    const list = findings.filter((f) => f.severity === severity)
    if (!list.length) continue
    lines.push(`## ${title} (${list.length})`, '')
    for (const f of list.slice(0, 30)) lines.push(`- [${f.viewport}] ${f.dimension}/${f.code}${f.selector ? ` en \`${f.selector}\`` : ''}: ${f.message} Arreglo: ${f.fix}`)
    if (list.length > 30) lines.push(`- … y ${list.length - 30} más en vision-report.json.`)
    lines.push('')
  }
  return lines.join('\n')
}

export async function auditUrl({ url, dnaPath = 'public/r/dna.json', outDir, viewports = ['desktop', 'mobile'], allowOrigins = [] }) {
  const target = assertAllowedTargetUrl(url, allowOrigins)
  const dna = loadDna(dnaPath)
  const tokens = dna ? { ...dna.light, ...dna.dark } : {}
  if (outDir) mkdirSync(outDir, { recursive: true })
  const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
  const results = []
  try {
    for (const name of viewports) {
      const vp = VIEWPORTS[name]
      if (!vp) throw new Error(`Viewport desconocido: ${name}. Usa desktop o mobile.`)
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: 1 })
      await context.addInitScript(OBSERVERS)
      const page = await context.newPage()
      const extras = { pageErrors: [], consoleErrors: [], badResponses: [], external: [] }
      await page.route('**/*', (route) => {
        const request = route.request()
        try {
          const u = new URL(request.url())
          if (u.protocol === 'http:' || u.protocol === 'https:') {
            if (request.isNavigationRequest() && request.frame() === page.mainFrame()) assertAllowedTargetUrl(u.href, allowOrigins)
            else if (isLinkLocal(u.hostname) || ((isPrivate(u.hostname) || isUnspecified(u.hostname)) && !allowOrigins.some((o) => o === u.origin || o === u.hostname))) throw new Error('interno')
          }
        } catch { return route.abort('blockedbyclient') }
        return route.continue()
      })
      page.on('pageerror', (e) => extras.pageErrors.push(e.message))
      page.on('console', (m) => { if (m.type() === 'error') extras.consoleErrors.push(m.text().slice(0, 200)) })
      page.on('response', (r) => { if (r.status() >= 400) extras.badResponses.push(`${r.status()} ${r.url()}`) })
      page.on('request', (r) => { const u = r.url(); if (/^https?:/.test(u) && new URL(u).origin !== target.origin) extras.external.push(u) })
      await page.goto(target.href, { waitUntil: 'load' })
      await page.waitForTimeout(600)
      await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity), undefined, { timeout: 4000 }).catch(() => {})
      await page.waitForTimeout(200)
      const screenshot = outDir ? join(outDir, `${name}.png`) : undefined
      if (screenshot) await page.screenshot({ path: screenshot, fullPage: false })
      const axe = await new AxeBuilder({ page }).analyze()
      const data = await page.evaluate(inspectPage, { tokens, mobile: name === 'mobile', width: vp.width })
      const findings = findingsFor(name, data, extras, dna, axe.violations)
      results.push({ name, width: vp.width, height: vp.height, screenshot, metrics: { lcpMs: Math.round(data.vitals.lcp), cls: Number(data.vitals.cls.toFixed(3)), longTasksMs: data.vitals.longTasks, scrollWidth: data.scrollWidth }, findings })
      await context.close()
    }
  } finally {
    await browser.close()
  }
  const findings = results.flatMap((r) => r.findings)
  const dimensions = {}
  for (const f of findings) { dimensions[f.dimension] ??= { errors: 0, warnings: 0 }; dimensions[f.dimension][f.severity === 'error' ? 'errors' : 'warnings']++ }
  const summary = { errors: findings.filter((f) => f.severity === 'error').length, warnings: findings.filter((f) => f.severity === 'warning').length }
  const verdict = summary.errors > 0 ? 'fail' : summary.warnings > 0 ? 'warn' : 'pass'
  const report = { url: target.href, generatedAt: new Date().toISOString(), dna: dnaPath ?? null, viewports: results, dimensions, summary, verdict, repairPrompt: repairPromptFor(target.href, verdict, findings) }
  if (outDir) writeFileSync(join(outDir, 'vision-report.json'), JSON.stringify(report, null, 2))
  return report
}

function parseArgs(argv) {
  const args = { allowOrigins: [], viewports: ['desktop', 'mobile'], dna: 'public/r/dna.json', strict: false }
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i]
    const value = () => argv[++i]
    if (flag === '--url') args.url = value()
    else if (flag === '--dna') args.dna = value()
    else if (flag === '--out') args.out = value()
    else if (flag === '--viewports') args.viewports = String(value()).split(',').map((s) => s.trim()).filter(Boolean)
    else if (flag === '--allow-origin') args.allowOrigins.push(value())
    else if (flag === '--strict') args.strict = true
    else throw new Error(`Opción desconocida: ${flag}`)
  }
  return args
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = parseArgs(process.argv.slice(2))
    if (!args.url) throw new Error('Falta --url. Uso: npm run vision -- --url http://127.0.0.1:4173/ [--dna ruta] [--out carpeta] [--viewports desktop,mobile] [--allow-origin origen] [--strict]')
    const report = await auditUrl({ url: args.url, dnaPath: args.dna, outDir: args.out, viewports: args.viewports, allowOrigins: args.allowOrigins })
    console.log(`Tacto Vision · ${report.url}`)
    for (const [dimension, { errors, warnings }] of Object.entries(report.dimensions)) console.log(`  ${dimension}: ${errors} errores, ${warnings} avisos`)
    console.log(`Veredicto: ${report.verdict} (${report.summary.errors} errores, ${report.summary.warnings} avisos)`)
    if (report.verdict !== 'pass') console.log(`\n${report.repairPrompt}`)
    if (args.out) console.log(`Informe: ${join(args.out, 'vision-report.json')}`)
    process.exit(report.verdict === 'fail' || (args.strict && report.verdict === 'warn') ? 1 : 0)
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}
