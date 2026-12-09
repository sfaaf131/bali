// Renders public/icon.svg into the PNG/ICO icons used by index.html and manifest.webmanifest.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const svg = readFileSync('public/icon.svg', 'utf8')
const browser = await chromium.launch({ headless: true }).catch(() => chromium.launch({ headless: true, channel: 'chrome' }))
const page = await browser.newPage()

async function render(size) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`)
  return page.screenshot({ type: 'png', omitBackground: true })
}

const png192 = await render(192)
const png512 = await render(512)
const png180 = await render(180)
const png32 = await render(32)
await browser.close()

writeFileSync('public/icon-192.png', png192)
writeFileSync('public/icon-512.png', png512)
writeFileSync('public/apple-touch-icon.png', png180)

// ICO container: 6-byte ICONDIR + 16-byte ICONDIRENTRY + PNG payload (PNG-in-ICO, supported everywhere modern).
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0) // reserved
header.writeUInt16LE(1, 2) // type: icon
header.writeUInt16LE(1, 4) // count
const entry = Buffer.alloc(16)
entry.writeUInt8(32, 0) // width
entry.writeUInt8(32, 1) // height
entry.writeUInt8(0, 2) // palette
entry.writeUInt8(0, 3) // reserved
entry.writeUInt16LE(1, 4) // color planes
entry.writeUInt16LE(32, 6) // bits per pixel
entry.writeUInt32LE(png32.length, 8)
entry.writeUInt32LE(22, 12) // data offset
writeFileSync('public/favicon.ico', Buffer.concat([header, entry, png32]))
console.log('icons: icon-192.png, icon-512.png, apple-touch-icon.png, favicon.ico')
