import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'

const baseURL = process.env.TACTO_BASE_URL ?? 'http://127.0.0.1:4173'
const outDir = process.env.TACTO_AUDIT_OUT ?? '.tacto-mission/browser-audit'
const routes = ['/', '/blocks', '/b/context-meter', '/b/prompt-box', '/docs', '/changelog', '/cloud', '/missing-route']
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'mobile', width: 390, height: 844 },
]

const slug = (route) => route === '/' ? 'home' : route.replaceAll('/', '-').replace(/^-/, '')
try {
  const probe = await fetch(baseURL, { signal: AbortSignal.timeout(5000) })
  if (!probe.ok) throw new Error(`status ${probe.status}`)
} catch (error) {
  console.error(`browser audit cannot reach ${baseURL} (${error instanceof Error ? error.message : error}).`)
  console.error('Build and serve the app first: npm run build && npm run preview  (or pass TACTO_BASE_URL).')
  process.exit(1)
}
const mockCloud = ['localhost', '127.0.0.1', '::1'].includes(new URL(baseURL).hostname)
const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const report = { baseURL, startedAt: new Date().toISOString(), routes: [] }
await mkdir(outDir, { recursive: true })

for (const viewport of viewports) {
  for (const route of routes) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, isMobile: viewport.name === 'mobile', hasTouch: viewport.name === 'mobile' })
    if (mockCloud) await context.route('**/api/cloud', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ enabled: false, configured: false, authentication: 'optional', transport: 'same-origin' }) }))
    const page = await context.newPage()
    const consoleMessages = []
    const pageErrors = []
    const failedRequests = []
    const externalRequests = []
    const responses = []
    page.on('console', (msg) => {
      if (['error', 'warning'].includes(msg.type())) consoleMessages.push({ type: msg.type(), text: msg.text() })
    })
    page.on('pageerror', (error) => pageErrors.push(String(error)))
    page.on('requestfailed', (request) => failedRequests.push({ url: request.url(), method: request.method(), failure: request.failure()?.errorText }))
    page.on('request', (request) => {
      const url = new URL(request.url())
      if (url.origin !== new URL(baseURL).origin) externalRequests.push({ url: request.url(), resourceType: request.resourceType() })
    })
    page.on('response', (response) => responses.push({ url: response.url(), status: response.status(), resourceType: response.request().resourceType() }))
    const started = Date.now()
    let navigationError = null
    try {
      await page.goto(`${baseURL}${route}`, { waitUntil: 'domcontentloaded', timeout: 20000 })
      await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {})
      await page.waitForTimeout(1200)
    } catch (error) {
      navigationError = String(error)
    }
    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0]
      const resources = performance.getEntriesByType('resource')
      const transferSize = resources.reduce((sum, r) => sum + (r.transferSize || 0), 0)
      const encodedSize = resources.reduce((sum, r) => sum + (r.encodedBodySize || 0), 0)
      return {
        title: document.title,
        url: location.href,
        lang: document.documentElement.lang,
        horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        domContentLoaded: nav?.domContentLoadedEventEnd ?? null,
        loadEvent: nav?.loadEventEnd ?? null,
        resourceCount: resources.length,
        transferSize,
        encodedSize,
        headings: [...document.querySelectorAll('h1,h2,h3')].slice(0, 20).map((h) => ({ level: h.tagName, text: h.textContent?.trim().slice(0, 120) })),
        buttonsWithoutNames: [...document.querySelectorAll('button')].filter((b) => !b.textContent?.trim() && !b.getAttribute('aria-label') && !b.getAttribute('aria-labelledby') && !b.getAttribute('title') && !b.closest('label')?.textContent?.trim()).length,
        imagesWithoutAlt: [...document.querySelectorAll('img')].filter((img) => !img.hasAttribute('alt')).length,
        linksWithoutNames: [...document.querySelectorAll('a')].filter((a) => !a.textContent?.trim() && !a.getAttribute('aria-label') && !a.getAttribute('aria-labelledby') && !a.getAttribute('title')).length,
      }
    }).catch((error) => ({ evaluationError: String(error) }))
    const axe = navigationError ? null : await new AxeBuilder({ page }).analyze().catch((error) => ({ error: String(error) }))
    const screenshot = path.join(outDir, `${viewport.name}-${slug(route)}.png`)
    await page.screenshot({ path: screenshot, fullPage: true }).catch(() => {})
    report.routes.push({
      viewport: viewport.name,
      route,
      elapsedMs: Date.now() - started,
      navigationError,
      metrics,
      axeViolations: axe && !axe.error ? axe.violations.map(({ id, impact, help, nodes }) => ({ id, impact, help, nodes: nodes.length })) : [],
      axeError: axe?.error,
      consoleMessages,
      pageErrors,
      failedRequests,
      externalRequests: [...new Map(externalRequests.map((r) => [r.url, r])).values()],
      responseCount: responses.length,
      badResponses: responses.filter((r) => r.status >= 400).slice(0, 30),
      screenshot,
    })
    await context.close()
  }
}
await browser.close()
report.finishedAt = new Date().toISOString()
await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2))
const errors = report.routes.flatMap((r) => [...r.pageErrors, ...r.consoleMessages.filter((m) => m.type === 'error').map((m) => m.text), ...(r.navigationError ? [r.navigationError] : [])])
console.log(`browser audit: ${report.routes.length} route/viewport captures, ${errors.length} errors, output ${outDir}`)
