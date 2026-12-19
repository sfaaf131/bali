import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { resolveSiteOrigin } from './dna-runtime.mjs'

const font = (path) => readFileSync(path).toString('base64')
const display = font('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')
const geist = font('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')
const mono = font('node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2')

const ORIGIN = resolveSiteOrigin(process.env)
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Bricolage;src:url(data:font/woff2;base64,${display}) format('woff2');font-weight:200 800}
@font-face{font-family:Geist;src:url(data:font/woff2;base64,${geist}) format('woff2');font-weight:100 900}
@font-face{font-family:Mono;src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#000;color:#fff;font-family:Geist,system-ui;position:relative}
canvas{position:absolute;left:0;bottom:0;width:1200px;height:170px}
.wrap{position:relative;z-index:1;height:100%;padding:46px 58px}
.brand{display:flex;align-items:center;gap:12px;font:750 30px Bricolage;letter-spacing:-.03em}
.mark{width:34px;height:34px;border-radius:11px 11px 11px 4px;background:#fff;display:grid;place-items:center}.mark i{width:12px;height:12px;border-radius:50%;background:#ff6a35;transform:translate(4px,-4px)}
.badge{position:absolute;right:58px;top:46px;background:#121213;border:1px solid rgba(255,255,255,.12);color:#b8b8be;border-radius:999px;padding:10px 18px;font:600 16px Geist}
h1{margin-top:62px;width:640px;font:750 62px/1.02 Bricolage;letter-spacing:-.048em}
.lead{margin-top:22px;width:600px;font:450 23px/1.38 Geist;color:#98989f}.lead b{color:#fff;font-weight:600}
.command{margin-top:26px;display:inline-flex;align-items:center;gap:12px;background:#121213;border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:14px 20px;font:500 13.5px Mono;color:#d4d4d8;white-space:nowrap}.command span{color:#ff6a35}
.facts{display:flex;gap:10px;margin-top:18px}.facts i{font:600 14px Geist;font-style:normal;border-radius:999px;background:#121213;border:1px solid rgba(255,255,255,.08);padding:8px 14px;color:#98989f}
.card{position:absolute;background:#121213;border-radius:24px;box-shadow:0 30px 70px -30px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.06)}
.approval{right:96px;top:118px;width:380px;padding:20px 22px;display:flex;flex-direction:column;gap:14px}
.approval-top{display:flex;align-items:center;justify-content:space-between;font:600 15px Geist;color:#fff}
.ready{display:inline-flex;align-items:center;gap:6px;font:500 11.5px Mono;color:#3ccf8a;background:rgba(60,207,138,.1);border:1px solid rgba(60,207,138,.3);border-radius:999px;padding:4px 10px}.ready i{width:6px;height:6px;border-radius:50%;background:#3ccf8a}
.cmd{background:#0a0a0b;border:1px solid rgba(255,255,255,.09);border-radius:12px;padding:11px 14px;font:500 12.5px Mono;color:#d4d4d8}.cmd span{color:#ff6a35}
.actions{display:flex;gap:10px;justify-content:flex-end}
.deny{border:1px solid rgba(255,255,255,.18);color:#d4d4d8;border-radius:999px;padding:9px 18px;font:600 13px Geist}
.allow{background:#fff;color:#000;border-radius:999px;padding:9px 18px;font:600 13px Geist}
.steps{right:58px;top:330px;width:420px;padding:22px 24px;display:flex;flex-direction:column;gap:13px}
.steps-top{display:flex;align-items:center;justify-content:space-between;font:600 15px Geist;color:#fff}
.steps-top small{font:500 12px Mono;color:#98989f}
.progress{display:flex;gap:3px;height:8px}.progress i{border-radius:99px}
.step{display:flex;align-items:center;gap:10px;font:450 13.5px Geist;color:#d4d4d8}
.step b{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#3ccf8a;color:#000;font:700 11px Geist}
</style></head><body><canvas id="w" width="2400" height="340"></canvas><div class="wrap"><div class="brand"><span class="mark"><i></i></span>tacto</div><div class="badge">Open source · MIT · MCP</div>
<h1>Living UI blocks for coding agents</h1>
<p class="lead"><b>111 interactive React blocks</b>, 1-click CLI, light/dark mode &amp; MCP server. 0 cookies.</p>
<div class="command"><span>$</span>npx shadcn@latest add ${ORIGIN}/r/prompt-box.json</div>
<div class="facts"><i>111 blocks</i><i>MIT</i><i>MCP</i><i>0 cookies</i></div>
<div class="card approval"><div class="approval-top"><span>Tool approval</span><span class="ready"><i></i>Ready</span></div><div class="cmd"><span>$</span> npm run build &amp;&amp; deploy</div><div class="actions"><span class="deny">Deny</span><span class="allow">Allow</span></div></div>
<div class="card steps"><div class="steps-top"><span>Agent steps</span><small>5 / 5</small></div><div class="progress"><i style="flex:3;background:#ff6a35"></i><i style="flex:2;background:#3ccf8a"></i><i style="flex:2;background:#ff6a35"></i><i style="flex:2;background:#3ccf8a"></i><i style="flex:1;background:#3ccf8a"></i></div><div class="step"><b>&#10003;</b>Inspect catalog</div><div class="step"><b>&#10003;</b>Install prompt-box</div><div class="step"><b>&#10003;</b>Verify WCAG 2.2 AA</div></div></div>
<script>
const c=document.getElementById('w'),x=c.getContext('2d');x.scale(2,2);const cols=122,rows=19,step=9
for(let i=0;i<cols;i++){const u=i/(cols-1),env=Math.sin(u*Math.PI)**0.6,h=env*(0.34+0.3*Math.abs(Math.sin(u*21))+0.36*Math.abs(Math.sin(u*7.3+1)))
for(let j=0;j<rows;j++){const d=(rows-j)/rows;if(d>h+0.04)continue;const a=0.5*(1-d/(h+0.05))**0.5*(0.35+0.65*j/rows);x.fillStyle='rgba(255,255,255,'+a.toFixed(3)+')';x.beginPath();x.arc(i*step+step/2,j*step+step/2,1.2+a*1.8,0,Math.PI*2);x.fill()}}
</script></body></html>`

const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: 'load' })
await page.screenshot({ path: 'public/og.png', type: 'png' })
await browser.close()
console.log('og: public/og.png')
