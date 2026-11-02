import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const bundlePath = resolve('dist-panel/mws-building-panel.js')
const source = readFileSync(bundlePath, 'utf8')
const size = statSync(bundlePath).size

const forbiddenPatterns = [
  'process.env.NODE_ENV',
]

const found = forbiddenPatterns.filter((pattern) => source.includes(pattern))

if (found.length > 0) {
  console.error(`[verify-panel] FAILED: browser-incompatible token(s) found: ${found.join(', ')}`)
  process.exit(1)
}

if (!source.includes('mws-building-panel')) {
  console.error('[verify-panel] FAILED: custom element name not found in bundle')
  process.exit(1)
}

if (!source.includes('--mws-color-action-primary-background') || !source.includes('.min-h-11')) {
  console.error('[verify-panel] FAILED: MWS UI Kit styles are missing from the ShadowRoot bundle')
  process.exit(1)
}

if (!/\.replaceAll\(["']:root["'],\s*["']:host["']\)/.test(source)
  || !source.includes('--mws-color-status-success-background:var(--mws-color-brand-sage-soft)')) {
  console.error('[verify-panel] FAILED: UI Kit root tokens or semantic success background are missing from the ShadowRoot')
  process.exit(1)
}

if (!source.includes('data:font/woff2')) {
  console.error('[verify-panel] FAILED: bundled WOFF2 fonts are missing from the ShadowRoot bundle')
  process.exit(1)
}

if (!source.includes('dataset.space') || !source.includes('"learn"')) {
  console.error('[verify-panel] FAILED: panel is not using the shared Learnspace root theme')
  process.exit(1)
}

console.log(`[verify-panel] OK: ${bundlePath}`)
console.log(`[verify-panel] Size: ${(size / 1024).toFixed(2)} kB`)
console.log('[verify-panel] No process.env.NODE_ENV reference remains')
console.log('[verify-panel] MWS UI Kit styles, root status tokens, and WOFF2 fonts are embedded for the ShadowRoot')
console.log('[verify-panel] Shared Learnspace scope is applied to the panel root')
