import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const font = (path) => readFileSync(path).toString('base64')
const display = font('node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')
const geist = font('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')
const mono = font('node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2')
const ava1 = `data:image/jpeg;base64,${readFileSync('public/crowd/four.jpg').toString('base64')}`
const ava2 = `data:image/jpeg;base64,${readFileSync('public/crowd/one.jpg').toString('base64')}`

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
.command{margin-top:26px;display:inline-flex;align-items:center;gap:12px;background:#121213;border:1px solid rgba(255,255,255,.1);border-radius:999px;padding:14px 22px;font:500 15px Mono;color:#d4d4d8}.command span{color:#ff6a35}
.facts{display:flex;gap:10px;margin-top:18px}.facts i{font:600 14px Geist;font-style:normal;border-radius:999px;background:#121213;border:1px solid rgba(255,255,255,.08);padding:8px 14px;color:#98989f}
.card{position:absolute;background:#121213;border-radius:24px;box-shadow:0 30px 70px -30px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.06)}
.huddle{right:96px;top:122px;width:360px;padding:22px 24px;display:flex;flex-direction:column;gap:16px}
.huddle-top{display:flex;align-items:center;justify-content:space-between;font:500 15px Geist;color:#fff}
.huddle-live{display:inline-flex;align-items:center;gap:6px;font:500 12px Mono;color:#3ccf8a}.huddle-live i{width:7px;height:7px;border-radius:50%;background:#3ccf8a}
.huddle-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.huddle-avatars{display:flex;align-items:center;gap:12px}
.huddle-avatars img{width:46px;height:46px;border-radius:50%;object-fit:cover;border:2px solid #222226}
.huddle-btn{background:#fff;color:#000;border-radius:999px;padding:10px 20px;font:600 14px Geist}
.ctx{right:58px;top:318px;width:420px;height:210px;padding:24px 26px}
.ctx h3{font:500 16px Geist;color:#fff}.ctx .n{margin-top:6px;font:650 40px Bricolage;letter-spacing:-.03em}.ctx .n small{font:400 15px Geist;color:#98989f;letter-spacing:0;margin-left:8px}
.bar{display:flex;gap:3px;height:34px;margin-top:14px}.bar i{border-radius:6px}
.chips{display:flex;gap:8px;margin-top:16px}.chips i{font:500 12.5px Geist;font-style:normal;background:#222226;border-radius:999px;padding:6px 12px;color:#d4d4d8}
</style></head><body><canvas id="w" width="2400" height="340"></canvas><div class="wrap"><div class="brand"><span class="mark"><i></i></span>tacto</div><div class="badge">Open source · MIT · MCP</div>
<h1>Living UI blocks for coding agents</h1>
<p class="lead"><b>111 interactive React blocks</b>, 1-click CLI, light/dark mode &amp; MCP server. 0 cookies.</p>
<div class="command"><span>$</span>npx shadcn@latest add bali-six-ebon.vercel.app/r/huddle.json</div>
<div class="facts"><i>111 blocks</i><i>MIT</i><i>MCP</i><i>0 cookies</i></div>
<div class="card huddle"><div class="huddle-top"><span>Huddle</span><span class="huddle-live"><i></i>2 live</span></div><div class="huddle-row"><div class="huddle-avatars"><img src="${ava1}" alt=""><img src="${ava2}" alt=""></div><span class="huddle-btn">Join huddle</span></div></div>
<div class="card ctx"><h3>Context</h3><div class="n">175.6K<small>of 200K</small></div><div class="bar"><i style="flex:46;background:#3b7bff"></i><i style="flex:20;background:#d77bf0"></i><i style="flex:5;background:#ff8a1f"></i><i style="flex:2;background:#ffc21a"></i><i style="flex:2;background:#2fd36b"></i><i style="flex:14;background:#2a2a2e"></i></div><div class="chips"><i>Chat</i><i>Files</i><i>Tools</i><i>Memory</i></div></div></div>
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
