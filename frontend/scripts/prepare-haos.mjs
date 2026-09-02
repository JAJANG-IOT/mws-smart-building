import { copyFileSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const RELEASE_NAME = 'Junior High Building Control - V2 HAOS Integration Candidate'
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
    source: resolve(frontendRoot, 'haos', 'panel_custom.yaml'),
    target: resolve(outputRoot, 'panel_custom.yaml'),
    label: 'Home Assistant panel configuration reference',
  },
  {
    source: resolve(repoRoot, 'docs', 'jh-building-control-v2-haos-integration.md'),
    target: resolve(outputRoot, 'HAOS-INTEGRATION.md'),
    label: 'V2 HAOS integration guide',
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

const manifest = `${RELEASE_NAME}\n\nMWS Smart Building - HAOS deployment staging\nGenerated: ${new Date().toISOString()}\n\nIMPORTANT DEPLOYMENT ORDER\nInstall and verify the V2 backend packages before replacing the frontend panel. Keep Beta v1 available as the rollback point until real HAOS testing is complete.\n\nDEPLOYMENT FILES\n\n1. Backend package additions:\n   dist-haos/config/packages/room_timer_controls_v2.yaml\n   dist-haos/config/packages/overtime_request_v2.yaml\n   dist-haos/config/packages/room_user_actions_v2.yaml\n   -> /config/packages/\n\n2. React panel:\n   dist-haos/config/www/mws-building/mws-building-panel.js\n   -> /config/www/mws-building/mws-building-panel.js\n\n3. MWS global runtime:\n   dist-haos/config/www/mws/dist/mws-global.js\n   -> /config/www/mws/dist/mws-global.js\n\n4. Panel configuration reference:\n   dist-haos/panel_custom.yaml\n\n5. Controlled installation guide:\n   dist-haos/HAOS-INTEGRATION.md\n\nBACKEND-FIRST GATE\n- Back up the current HAOS configuration and deployed frontend.\n- Confirm /config/packages is already loaded by Home Assistant.\n- Copy the three V2 package files only.\n- Run Home Assistant Check configuration.\n- Restart only after the configuration check passes.\n- Verify V2 timers, overtime request helpers/scripts, and room-user authorization helpers exist.\n- Configure NOC / IT Room / Makerspace Home Assistant user IDs before testing non-admin controls.\n\nFRONTEND GATE\n- Copy the panel and MWS global runtime only after backend verification.\n- Update panel_custom.module_url to the cache-buster in dist-haos/panel_custom.yaml.\n- V2 uses require_admin: false because signed-in users are routed by role/room assignment.\n- Hard refresh/reload the browser or Companion App frontend once.\n\nFIRST REAL-BACKEND TEST ORDER\n1. Admin read-only state verification.\n2. Junior High header, live weather and schedule.\n3. IT Room / Makerspace entity state and timer dock.\n4. One low-risk Admin room-light toggle and restore.\n5. One assigned Room User light control.\n6. Room User overtime request -> NOC Approve/Reject -> user result.\n7. Schedule edit and restore.\n8. Force Close / Resume only during a controlled maintenance window.\n9. Companion App portrait, landscape and immersive/fullscreen validation.\n\nROLLBACK\nFrontend issue: restore the previous mws-building-panel.js, mws-global.js and previous module_url cache-buster.\nBackend issue: restore the previous /config/packages state independently of the frontend. Always run Check configuration before restarting.\n\nFull V2 guide: dist-haos/HAOS-INTEGRATION.md\nRepository docs: docs/jh-building-control-v2-haos-integration.md and docs/jh-building-control-v2-qa.md\n`

writeFileSync(resolve(outputRoot, 'README.txt'), manifest, 'utf8')

console.log(`[prepare-haos] Release: ${RELEASE_NAME}`)
console.log(`[prepare-haos] Ready: ${outputRoot}`)
