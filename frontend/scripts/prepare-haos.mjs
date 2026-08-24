import { copyFileSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const frontendRoot = resolve('.')
const repoRoot = resolve('..')
const outputRoot = resolve(frontendRoot, 'dist-haos')

const files = [
  {
    source: resolve(frontendRoot, 'dist-panel', 'mws-building-panel.js'),
    target: resolve(outputRoot, 'config', 'www', 'mws-building', 'mws-building-panel.js'),
    label: 'React Home Assistant panel',
  },
  {
    source: resolve(repoRoot, 'www', 'mws', 'dist', 'mws-global.js'),
    target: resolve(outputRoot, 'config', 'www', 'mws', 'dist', 'mws-global.js'),
    label: 'MWS global runtime',
  },
  {
    source: resolve(frontendRoot, 'haos', 'panel_custom.yaml'),
    target: resolve(outputRoot, 'panel_custom.yaml'),
    label: 'Home Assistant panel configuration reference',
  },
]

for (const file of files) {
  if (!existsSync(file.source)) {
    console.error(`[prepare-haos] Missing ${file.label}: ${file.source}`)
    console.error('[prepare-haos] Run `npm run build:haos` from the frontend directory.')
    process.exit(1)
  }
}

rmSync(outputRoot, { recursive: true, force: true })

for (const file of files) {
  mkdirSync(dirname(file.target), { recursive: true })
  copyFileSync(file.source, file.target)
  const kb = (statSync(file.target).size / 1024).toFixed(2)
  console.log(`[prepare-haos] ${file.label}: ${kb} kB`)
}

const manifest = `MWS Smart Building - HAOS deployment staging\n\nGenerated: ${new Date().toISOString()}\n\nCopy these files to Home Assistant:\n\n1. dist-haos/config/www/mws-building/mws-building-panel.js\n   -> /config/www/mws-building/mws-building-panel.js\n\n2. dist-haos/config/www/mws/dist/mws-global.js\n   -> /config/www/mws/dist/mws-global.js\n\nPanel configuration reference:\n   dist-haos/panel_custom.yaml\n\nAfter replacing the JavaScript bundle, bump the ?v= cache-buster in panel_custom.module_url, then hard refresh/reload Home Assistant.\n\nFirst real-backend test order:\n- Verify realtime states only.\n- Test one schedule time edit.\n- Test one harmless toggle and revert it.\n- Test room overtime and revert it.\n- Test Force Close / Resume only when you are ready to exercise the real safety scripts.\n`

writeFileSync(resolve(outputRoot, 'README.txt'), manifest, 'utf8')

console.log(`[prepare-haos] Ready: ${outputRoot}`)
