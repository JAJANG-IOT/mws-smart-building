// Dev-only layout probe: drives headless Edge/Chrome over the DevTools protocol
// (Node 22+ built-in WebSocket, no dependency) and reports horizontal overflow,
// undersized tap targets, sub-12px text, and clipped text per view and width.
// Usage: npm run dev, then `npm run check:layout` (optional args: baseUrl browserPath).
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findBrowser } from './find-browser.mjs'

const base = process.argv[2] ?? 'http://localhost:5173/'
const browser = process.argv[3] ?? findBrowser()
const widths = [360, 390, 600, 820, 1024, 1366]
const views = [
  { name: 'building', query: '', click: null },
  { name: 'building-detail', query: '', click: '.bov3-building-card:last-child' },
  { name: 'it-room', query: '', click: ['.bov3-building-card:last-child', '.bov3-area-row'] },
  { name: 'room-back', query: '', click: ['.bov3-building-card:last-child', '.bov3-area-row', '.area-back'], expect: 'SMP building' },
  { name: 'makerspace', query: '', click: ['.bov3-building-card:last-child', '.bov3-area-row:last-of-type'] },
  { name: 'schedule-dialog', query: '', click: '.bov3-operation-actions button' },
  { name: 'alert-center', query: '', click: ['.bov3-building-card:last-child', '.bov3-area-row', '.mws-alert-bell'] },
  { name: 'safety-confirm', query: '', click: '.bov3-operation-actions button:last-child' },
  { name: 'time-picker', query: '', click: '.bov3-operation-actions button', after: '.bcv2-schedule-row' },
  { name: 'dashboard-studio', query: '', click: ['.bov3-builder-actions button:first-child', '.ds-registry-head'] },
  { name: 'area-configuration', query: '', click: '.bov3-builder-actions button:last-child' },
  { name: 'room-user', query: '?role=user&room=it-room', click: null },
  { name: 'room-user-maker', query: '?role=user&room=makerspace', click: null },
  { name: 'overtime-request', query: '?role=user&room=it-room', click: '.ruv2-overtime-button' },
]

const profile = mkdtempSync(join(tmpdir(), 'mws-probe-'))
const proc = spawn(browser, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'])
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

let target
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200)
  try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page') } catch { /* starting */ }
}
if (!target) throw new Error('Browser did not start')

const ws = new WebSocket(target.webSocketDebuggerUrl)
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }))
let id = 0
const pending = new Map()
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id) }
})
const send = (method, params = {}) => new Promise((resolve) => { const n = ++id; pending.set(n, resolve); ws.send(JSON.stringify({ id: n, method, params })) })
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value

const probe = `(() => {
  const vw = document.documentElement.clientWidth
  const issues = { h1: (document.querySelector('[role="dialog"] h2, [role="dialog"] h1') ?? document.querySelector('h1'))?.textContent.trim(), overflowX: Math.max(0, document.documentElement.scrollWidth - vw), wide: [], tap: [], small: [], clipped: [] }
  const label = (el) => (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\\s+/)[0] : el.tagName.toLowerCase()) + (el.textContent ? ' "' + el.textContent.trim().slice(0, 24) + '"' : '')
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el)
    if (s.display === 'none' || s.visibility === 'hidden') continue
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) continue
    if (r.right > vw + 1 && !el.closest('[class*="table"],pre')) issues.wide.push(label(el) + ' right=' + Math.round(r.right))
    if (el.matches('button,a[href],select,input:not([type="file"]),[role="button"]') && !el.closest('[aria-hidden="true"]') && (r.width < 44 || r.height < 44)) issues.tap.push(label(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height))
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
    if (own && parseFloat(s.fontSize) < 12) issues.small.push(label(el) + ' ' + s.fontSize)
    const scrolls = ['auto', 'scroll'].includes(s.overflowX)
    if (own && el.scrollWidth > el.clientWidth + 1 && s.overflow !== 'visible' && !scrolls && s.textOverflow !== 'ellipsis') issues.clipped.push(label(el))
  }
  for (const k of ['wide', 'tap', 'small', 'clipped']) issues[k] = [...new Set(issues[k])].slice(0, 8)
  return issues
})()`

let failures = 0
for (const view of views) {
  for (const width of widths) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 860, deviceScaleFactor: 1, mobile: width < 820 })
    await send('Page.navigate', { url: base + view.query })
    await sleep(1400)
    for (const selector of [view.click, view.after].flat().filter(Boolean)) {
      await evaluate(`document.querySelector(${JSON.stringify(selector)})?.click()`)
      await sleep(500)
    }
    const r = await evaluate(probe)
    const heading = await evaluate(`document.querySelector('#bov3-building-detail-title')?.textContent`)
    const navFail = view.expect && heading !== view.expect
    if (navFail) r.nav = `expected "${view.expect}", got "${heading}"`
    const bad = navFail || r.overflowX || r.wide.length || r.tap.length || r.small.length || r.clipped.length
    if (bad) failures++
    console.log(`${bad ? 'FAIL' : 'ok  '} ${view.name.padEnd(16)} ${String(width).padStart(4)}px [${r.h1}]` + (bad ? ' ' + JSON.stringify({ ...r, h1: undefined }) : ''))
  }
}
ws.close()
proc.kill()
await sleep(300)
try { rmSync(profile, { recursive: true, force: true }) } catch { /* locked by exiting browser */ }
process.exitCode = failures ? 1 : 0
