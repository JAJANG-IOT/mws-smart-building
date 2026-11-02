// Dev-only: open the panel at one width, run clicks, and print the box of a
// selector plus its widest descendants. Pairs with measure-layout.mjs when it
// reports an overflow. Usage:
// node scripts/inspect-element.mjs <width> <selector> [click selectors...]
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findBrowser } from './find-browser.mjs'

const [width = '360', selector = 'body', ...clicks] = process.argv.slice(2)
const browser = findBrowser()
const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'mws-inspect-'))}`, 'about:blank'])
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let target
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200)
  try { target = (await (await fetch('http://127.0.0.1:9334/json')).json()).find((t) => t.type === 'page') } catch { /* starting */ }
}
const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }))
let id = 0
const pending = new Map()
ws.addEventListener('message', (event) => { const m = JSON.parse(event.data); pending.get(m.id)?.(m) })
const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.result?.value

await send('Emulation.setDeviceMetricsOverride', { width: Number(width), height: 860, deviceScaleFactor: 1, mobile: true })
await send('Page.navigate', { url: process.env.MWS_URL ?? 'http://localhost:5173/' })
await sleep(1400)
for (const click of clicks) { await evaluate(`document.querySelector(${JSON.stringify(click)})?.click()`); await sleep(500) }

console.log(JSON.stringify(await evaluate(`(() => {
  const el = document.querySelector(${JSON.stringify(selector)})
  if (!el) return 'not found'
  const box = (n) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return { el: n.tagName.toLowerCase() + '.' + String(n.className).split(' ')[0], left: Math.round(r.left), right: Math.round(r.right), width: Math.round(r.width), padding: s.padding, minWidth: s.minWidth, boxSizing: s.boxSizing } }
  const kids = [...el.querySelectorAll('*')].map(box).sort((a, b) => b.right - a.right).slice(0, 6)
  return { viewport: document.documentElement.clientWidth, self: box(el), parent: box(el.parentElement), widest: kids }
})()`), null, 1))
ws.close()
proc.kill()
