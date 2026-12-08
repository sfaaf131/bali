import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const font = (path) => readFileSync(path).toString('base64')
const jakarta = font('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')
const geist = font('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')
const mono = font('node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2')

const C = 150, SWEEP = 135, VALUE = 0.65
const polar = (r, deg) => { const a = ((deg - 90) * Math.PI) / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)] }
const arc = (r, from, to) => { const [x1, y1] = polar(r, from), [x2, y2] = polar(r, to); return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}` }
const active = -SWEEP + VALUE * SWEEP * 2
const ticks = Array.from({ length: 25 }, (_, i) => {
  const deg = -SWEEP + (i / 24) * SWEEP * 2
  const big = i % 6 === 0
  const [x1, y1] = polar(108, deg), [x2, y2] = polar(big ? 128 : 121, deg)
  return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${deg <= active ? '#141311' : '#bbb4a3'}" stroke-width="${big ? 3.2 : 2.2}" stroke-linecap="round"/>`
}).join('')
const [px1, py1] = polar(40, active), [px2, py2] = polar(64, active)

let x = 0, v = 0, curve = ''
for (let t = 0; t <= 1.2; t += 1 / 240) {
  v += ((-430 * (x - 1) - 17 * v) / 1) * (1 / 240)
  x += v * (1 / 240)
  curve += `${t === 0 ? 'M' : 'L'}${((t / 1.2) * 300).toFixed(1)},${(78 - Math.min(1.4, x) * 52).toFixed(1)} `
}

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${jakarta}) format('woff2');font-weight:200 800}
@font-face{font-family:Geist;src:url(data:font/woff2;base64,${geist}) format('woff2');font-weight:100 900}
@font-face{font-family:Mono;src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#f4f2ec;color:#141311;font-family:Geist,system-ui;position:relative}
.frame{position:absolute;inset:18px;border:1px solid #d8d3c6;border-radius:18px}
.bay{position:absolute;right:18px;top:18px;bottom:18px;width:520px;border-left:1px solid #d8d3c6;border-radius:0 18px 18px 0;background-color:#ece8de;background-image:radial-gradient(#bbb4a3 1.1px,transparent 1.3px);background-size:20px 20px}
.left{position:absolute;left:62px;top:56px;width:590px;height:518px}
.brand{display:flex;align-items:center;gap:14px;font:650 32px Jakarta;letter-spacing:-.03em}
.mark{position:relative;width:38px;height:38px;border-radius:9px;background:#141311}.mark i{position:absolute;right:8px;top:8px;width:12px;height:12px;border-radius:50%;background:#e8481c}
.pill{font:600 15px Mono;letter-spacing:.04em;padding:5px 10px;border:1px solid #bbb4a3;border-radius:6px;color:#57544c}
h1{margin-top:74px;font:750 76px/.98 Jakarta;letter-spacing:-.045em}
.sub{margin-top:26px;font:450 24px/1.38 Geist;color:#57544c;max-width:560px}
.strip{position:absolute;left:0;bottom:0;font:500 13px Mono;letter-spacing:.03em;white-space:nowrap;color:#57544c}.strip b{color:#b8320e;font-weight:600}
.dial{position:absolute;left:772px;top:92px;width:300px;height:300px}
.read{position:absolute;left:772px;top:372px;width:300px;text-align:center;font:600 44px Mono;letter-spacing:-.02em}.read small{display:block;margin-top:2px;font:500 13px Mono;letter-spacing:.14em;color:#57544c}
.curve{position:absolute;left:772px;top:468px;width:300px;height:92px}
</style></head><body>
<div class="frame"></div><div class="bay"></div>
<div class="left">
  <div class="brand"><span class="mark"><i></i></span>tacto<span class="pill">2.0</span></div>
  <h1>Interfaces que se sienten al tacto.</h1>
  <p class="sub">121 bloques React MIT · Física de resortes en vivo · Tacto Lab · Nativo para agentes</p>
  <div class="strip">0 KB AUDIO · 0 PETICIONES EXTERNAS · <b>/llms.txt</b> · <b>/r/catalog.json</b></div>
</div>
<svg class="dial" viewBox="0 0 300 300">
  <path d="${arc(138, -SWEEP, SWEEP)}" fill="none" stroke="#e4dfd4" stroke-width="7" stroke-linecap="round"/>
  <path d="${arc(138, -SWEEP, active)}" fill="none" stroke="#e8481c" stroke-width="7" stroke-linecap="round"/>
  ${ticks}
  <circle cx="150" cy="150" r="90" fill="#fdfcfa" stroke="#bbb4a3" stroke-width="2" style="filter:drop-shadow(0 8px 12px rgba(20,19,17,.18))"/>
  <circle cx="150" cy="150" r="74" fill="#e4dfd4" stroke="#d8d3c6" stroke-width="1.5"/>
  <line x1="${px1.toFixed(1)}" y1="${py1.toFixed(1)}" x2="${px2.toFixed(1)}" y2="${py2.toFixed(1)}" stroke="#e8481c" stroke-width="7" stroke-linecap="round"/>
</svg>
<div class="read">65 %<small>GANANCIA</small></div>
<svg class="curve" viewBox="0 0 300 92"><line x1="0" x2="300" y1="26" y2="26" stroke="#bbb4a3" stroke-width="1.5" stroke-dasharray="3 5"/><path d="${curve}" fill="none" stroke="#e8481c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
</body></html>`

const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: 'load' })
await page.screenshot({ path: 'public/og.png', type: 'png' })
await browser.close()
console.log('og: public/og.png')
