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

console.log(`[verify-panel] OK: ${bundlePath}`)
console.log(`[verify-panel] Size: ${(size / 1024).toFixed(2)} kB`)
console.log('[verify-panel] No process.env.NODE_ENV reference remains')
