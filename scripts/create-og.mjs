import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'

const font = (path) => readFileSync(path).toString('base64')
const jakarta = font('node_modules/@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2')
const geist = font('node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2')
const mono = font('node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2')

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Jakarta;src:url(data:font/woff2;base64,${jakarta}) format('woff2');font-weight:200 800}
@font-face{font-family:Geist;src:url(data:font/woff2;base64,${geist}) format('woff2');font-weight:100 900}
@font-face{font-family:Mono;src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#f6f4ef;color:#17160f;font-family:Geist,system-ui;background-image:radial-gradient(#dedacf 1px,transparent 1px);background-size:22px 22px;position:relative}
.wrap{position:relative;z-index:1;height:100%;padding:48px 58px}.brand{display:flex;align-items:center;gap:12px;font:750 30px Jakarta}.mark{width:34px;height:34px;border-radius:11px;background:#17160f;display:grid;place-items:center}.mark i{width:13px;height:13px;border-radius:50%;background:#ff5b22;transform:translate(4px,-4px)}
.badge{position:absolute;right:58px;top:50px;background:#17160f;color:#fff;border-radius:999px;padding:11px 18px;font:600 17px Geist}.hero{margin-top:78px;width:690px}h1{font:750 60px/.96 Jakarta;letter-spacing:-.052em}.lead{margin-top:24px;font:450 25px/1.35 Geist;color:#666257;max-width:620px}.lead b{color:#17160f}
.command{margin-top:28px;display:inline-flex;align-items:center;gap:12px;background:#fff;border:1px solid #dedacf;border-radius:999px;padding:15px 20px;font:500 15px Mono;color:#3d3a32;box-shadow:0 12px 30px -20px rgba(23,22,15,.35)}.command span{color:#ff5b22}.facts{display:flex;gap:10px;margin-top:18px}.facts i{font:600 14px Geist;font-style:normal;border-radius:999px;background:#ece9e1;padding:8px 13px;color:#6e6b60}
.demo{position:absolute;right:70px;top:150px;width:390px;height:350px}.card{position:absolute;background:#fff;border-radius:26px;box-shadow:0 24px 60px -32px rgba(23,22,15,.35);border:1px solid rgba(222,220,207,.7)}
.prompt{inset:0 0 auto auto;width:360px;padding:20px}.prompt .field{height:88px;border-radius:18px;background:#f0eee7;padding:14px;color:#8a867a;font:500 16px Geist}.row{display:flex;align-items:center;margin-top:14px}.model{font:600 13px Geist;background:#ece9e1;border-radius:999px;padding:7px 10px;color:#6e6b60}.send{margin-left:auto;width:38px;height:38px;border-radius:50%;background:#17160f;display:grid;place-items:center}.send::before{content:'';width:13px;height:13px;border:solid #fff;border-width:0 2px 2px 0;transform:rotate(-45deg) translate(1px,-1px)}
.chart{right:20px;top:190px;width:300px;padding:22px}.chart h3{font:650 18px Geist}.bars{height:112px;display:flex;align-items:end;gap:13px;margin-top:18px}.bars i{flex:1;border-radius:9px 9px 4px 4px;background:#dedacf}.bars i:nth-child(1){height:38%}.bars i:nth-child(2){height:64%}.bars i:nth-child(3){height:50%}.bars i:nth-child(4){height:86%;background:#ff5b22}.bars i:nth-child(5){height:58%}
.stars{right:225px;top:255px;width:160px;padding:18px;display:flex;gap:7px}.stars b{width:22px;height:22px;background:#ff5b22;clip-path:polygon(50% 0,63% 35%,100% 38%,71% 60%,81% 100%,50% 76%,19% 100%,29% 60%,0 38%,37% 35%)}.stars b:nth-child(n+4){background:#dedacf}
</style></head><body><div class="wrap"><div class="brand"><span class="mark"><i></i></span>tacto</div><div class="badge">Open source · MIT</div><div class="hero"><h1>Bloques de interfaz vivos<br>para agentes de código</h1><p class="lead"><b>116 componentes React interactivos</b>, sonidos sintetizados y un sistema de movimiento listo para copiar en tu proyecto.</p><div class="command"><span>$</span>npx shadcn add &lt;origen&gt;/r/prompt-box.json</div><div class="facts"><i>React 19</i><i>llms.txt</i><i>shadcn registry</i><i>sin cuenta</i></div></div></div><div class="demo"><div class="card prompt"><div class="field">Pídele algo al agente…</div><div class="row"><span class="model">Equilibrado</span><span class="send"></span></div></div><div class="card chart"><h3>10.401</h3><div class="bars"><i></i><i></i><i></i><i></i><i></i></div></div><div class="card stars"><b></b><b></b><b></b><b></b><b></b></div></div></body></html>`

const browser = await chromium.launch({ headless: true, channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.setContent(html, { waitUntil: 'load' })
await page.screenshot({ path: 'public/og.png', type: 'png' })
await browser.close()
console.log('og: public/og.png')
