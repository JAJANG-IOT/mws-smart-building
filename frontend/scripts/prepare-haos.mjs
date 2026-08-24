import { copyFileSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const RELEASE_NAME = 'Junior High Building Control - Beta v1'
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

const manifest = `${RELEASE_NAME}\n\nMWS Smart Building - HAOS deployment staging\nGenerated: ${new Date().toISOString()}\n\nDEPLOYMENT FILES\n\n1. dist-haos/config/www/mws-building/mws-building-panel.js\n   -> /config/www/mws-building/mws-building-panel.js\n\n2. dist-haos/config/www/mws/dist/mws-global.js\n   -> /config/www/mws/dist/mws-global.js\n\n3. Panel configuration reference:\n   dist-haos/panel_custom.yaml\n\nBEFORE DEPLOYMENT\n- Back up the currently deployed panel and MWS global runtime.\n- Confirm the Home Assistant packages/entities used by Building Control are available.\n\nAFTER COPYING FILES\n- Update panel_custom.module_url to the cache-buster in dist-haos/panel_custom.yaml.\n- Run Home Assistant Check configuration.\n- Restart Home Assistant if the panel registration/configuration changed.\n- Hard refresh/reload the browser or Companion App frontend once.\n\nFIRST REAL-BACKEND TEST ORDER\n1. Verify realtime states only.\n2. Confirm Junior High header and live weather/location.\n3. Test one schedule time edit and restore it.\n4. Test one low-risk toggle and restore it.\n5. Test room overtime and restore it.\n6. Test Force Close / Resume only during a controlled safety test.\n7. Verify mobile portrait and landscape.\n\nROLLBACK\nRestore the previous mws-building-panel.js and mws-global.js, restore the previous module_url cache-buster if needed, run Check configuration, then reload/restart Home Assistant as required.\n\nFull guide: docs/jh-building-control-beta-v1.md and docs/deployment.md\n`

writeFileSync(resolve(outputRoot, 'README.txt'), manifest, 'utf8')

console.log(`[prepare-haos] Release: ${RELEASE_NAME}`)
console.log(`[prepare-haos] Ready: ${outputRoot}`)
