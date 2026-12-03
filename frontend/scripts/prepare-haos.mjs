import { copyFileSync, cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const RELEASE_NAME = 'MWS Smart Building Studio v0.1.1 - HAOS Release'
const frontendRoot = resolve('.')
const repoRoot = resolve('..')
const outputRoot = resolve(frontendRoot, 'dist-haos')
const integrationSource = resolve(repoRoot, 'custom_components', 'mws_smart_building')
const integrationTarget = resolve(outputRoot, 'config', 'custom_components', 'mws_smart_building')

const files = [
  {
    source: resolve(frontendRoot, 'dist-panel', 'mws-building-panel.js'),
    target: resolve(outputRoot, 'config', 'www', 'mws-building', 'mws-building-panel.js'),
    label: 'React Home Assistant panel',
  },
  {
    source: resolve(frontendRoot, 'public', 'mws-building', 'brand', 'mws-logo-horizontal.png'),
    target: resolve(outputRoot, 'config', 'www', 'mws-building', 'brand', 'mws-logo-horizontal.png'),
    label: 'MWS horizontal logo',
  },
  {
    source: resolve(frontendRoot, 'public', 'mws-building', 'brand', 'mws-logo-crest.png'),
    target: resolve(outputRoot, 'config', 'www', 'mws-building', 'brand', 'mws-logo-crest.png'),
    label: 'MWS crest logo',
  },

  {
    source: resolve(repoRoot, 'packages', 'mws_environment.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'mws_environment.yaml'),
    label: 'Normalized weather and light environment package',
  },
  {
    source: resolve(repoRoot, 'packages', 'it_room_smart_control.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'it_room_smart_control.yaml'),
    label: 'IT Room smart control package',
  },
  {
    source: resolve(repoRoot, 'packages', 'makerspace_smart_lamp.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'makerspace_smart_lamp.yaml'),
    label: 'Makerspace smart lamp package',
  },
  {
    source: resolve(repoRoot, 'packages', 'room_timer_controls_v2.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'room_timer_controls_v2.yaml'),
    label: 'V2 room timer package',
  },
  {
    source: resolve(repoRoot, 'packages', 'overtime_request_v2.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'overtime_request_v2.yaml'),
    label: 'V2 overtime request package',
  },
  {
    source: resolve(repoRoot, 'packages', 'room_user_actions_v2.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'room_user_actions_v2.yaml'),
    label: 'V2 protected room-user actions package',
  },
  {
    source: resolve(repoRoot, 'packages', 'noc_actions_v2.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'noc_actions_v2.yaml'),
    label: 'V2 protected NOC actions package',
  },
  {
    source: resolve(repoRoot, 'packages', 'school_schedule_global.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'school_schedule_global.yaml'),
    label: 'Protected school schedule package',
  },
  {
    source: resolve(repoRoot, 'packages', 'special_schedule_v1.yaml'),
    target: resolve(outputRoot, 'config', 'packages', 'special_schedule_v1.yaml'),
    label: 'Protected one-time special schedule package',
  },
  {
    source: resolve(frontendRoot, 'haos', 'panel_custom.yaml'),
    target: resolve(outputRoot, 'panel_custom.yaml'),
    label: 'Home Assistant panel configuration reference',
  },
  {
    source: resolve(frontendRoot, 'haos', 'lovelace_launcher.yaml'),
    target: resolve(outputRoot, 'lovelace_launcher.yaml'),
    label: 'Optional Lovelace launcher configuration reference',
  },
  {
    source: resolve(repoRoot, 'dashboards', 'mws_launcher.yaml'),
    target: resolve(outputRoot, 'config', 'dashboards', 'mws_launcher.yaml'),
    label: 'Optional Lovelace launcher dashboard',
  },
  {
    source: resolve(repoRoot, 'docs', 'jh-building-control-v2-haos-integration.md'),
    target: resolve(outputRoot, 'HAOS-INTEGRATION.md'),
    label: 'V2 HAOS integration guide',
  },
]

if (!existsSync(integrationSource)) {
  console.error(`[prepare-haos] Missing MWS custom integration: ${integrationSource}`)
  process.exit(1)
}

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

cpSync(integrationSource, integrationTarget, {
  recursive: true,
  filter: (source) => !source.endsWith('test_dashboard_storage.py') && !source.includes('__pycache__'),
})
console.log('[prepare-haos] MWS Dashboard Studio storage integration copied')

const manifest = `${RELEASE_NAME}\n\nMWS Smart Building - HAOS deployment staging\nGenerated: ${new Date().toISOString()}\n\nSOURCE AND OUTPUT\n- Edit Home Assistant logic only in the repository packages/ directory.\n- dist-haos/config/packages/ contains generated deployment copies. Do not edit them.\n\nDEPLOY BACKEND FIRST\nBack up HAOS and the current frontend bundle. Copy config/custom_components/mws_smart_building to /config/custom_components/, then copy the nine package files to /config/packages/. Run Check configuration and restart only if it passes. After restart, add MWS Smart Building from Settings > Devices & services.\n\nSTAGED FILES\n- config/custom_components/mws_smart_building/: Dashboard Studio storage integration\n- config/packages/: mws_environment.yaml, it_room_smart_control.yaml, makerspace_smart_lamp.yaml, room_timer_controls_v2.yaml, overtime_request_v2.yaml, room_user_actions_v2.yaml, noc_actions_v2.yaml, school_schedule_global.yaml, special_schedule_v1.yaml\n- config/www/mws-building/mws-building-panel.js\n- config/www/mws-building/brand/: mws-logo-horizontal.png, mws-logo-crest.png\n- panel_custom.yaml\n- lovelace_launcher.yaml\n- config/dashboards/mws_launcher.yaml\n- HAOS-INTEGRATION.md\n\nAfter backend verification, copy config/www/, apply the module_url from panel_custom.yaml, run Check configuration, restart, and hard refresh Home Assistant.\n\nFull deployment and rollback guide: HAOS-INTEGRATION.md\nQA checklist: docs/V2_TEST_CHECKLIST.md in the repository\n`

writeFileSync(resolve(outputRoot, 'README.txt'), manifest, 'utf8')

console.log(`[prepare-haos] Release: ${RELEASE_NAME}`)
console.log(`[prepare-haos] Ready: ${outputRoot}`)
