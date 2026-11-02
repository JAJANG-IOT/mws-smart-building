import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const packages = new URL('../../packages/', import.meta.url)
const expectedCallers = {
  'noc_actions_v2.yaml': 4,
  'room_user_actions_v2.yaml': 4,
  'overtime_request_v2.yaml': 3,
  'school_schedule_global.yaml': 2,
}

for (const [file, count] of Object.entries(expectedCallers)) {
  const source = readFileSync(new URL(file, packages), 'utf8')
  assert.ok(!source.includes('this.context.user_id'), `${file}: stale entity context`)
  assert.equal(
    source.match(/caller_id: "\{\{ context\.user_id \| default\('', true\) \}\}"/g)?.length,
    count,
    `${file}: use the current execution context for every protected script`,
  )
}

const noc = readFileSync(new URL('noc_actions_v2.yaml', packages), 'utf8').replace(/\r\n/g, '\n')

assert.equal(
  noc.match(/- if: "\{\{ caller_id == '' or caller_id not in allowlist\.split\(','\) \}\}"\n        then:\n          - stop: "NOC access denied: caller is not in the allowlist"\n            error: true/g)?.length,
  4,
  'Every NOC script must report authorization denial as an error',
)
assert.equal(noc.match(/action denied: Force Close is active or unavailable, or a holiday is active"\n            error: true/g)?.length, 2)

const userActions = readFileSync(new URL('room_user_actions_v2.yaml', packages), 'utf8')
const userAc = userActions.slice(userActions.indexOf('  mws_room_user_it_ac:'), userActions.indexOf('  mws_room_user_makerspace_left_lighting:'))
assert.match(userAc, /- if: "\{\{ not is_state\('binary_sensor\.school_regular_hours_open', 'on'\) \}\}"\r?\n        then:\r?\n          - stop: "AC command denied: Room User control is available during school hours only"\r?\n            error: true/, 'Every Room User AC command must fail closed outside regular school hours')
assert.ok(userAc.indexOf('school_regular_hours_open') < userAc.indexOf('event: mws_room_user_it_ac_requested'), 'School hours must be checked before the AC request is published')
assert.ok(!userAc.includes('school_dawn_access') && !userAc.includes('it_room_overtime_enabled'), 'Dawn access and overtime must not bypass the Room User AC school-hours guard')
const adminAc = noc.slice(noc.indexOf('  mws_noc_it_room:'), noc.indexOf('  mws_noc_makerspace:'))
assert.ok(adminAc.includes('requests_ac_on'), 'AC ON must participate in NOC closure protection')
for (const source of [adminAc, userAc]) {
  assert.ok(source.includes('AC command denied: compressor protection timer is active'), 'Manual AC commands must retain compressor protection')
}
assert.ok(adminAc.includes('action: script.it_room_send_ac_on'), 'Admin AC ON must use the protected room command script')
assert.ok(adminAc.includes('action: script.it_room_send_ac_off'), 'Admin AC OFF must use the room safety command script')
assert.ok(userAc.includes('event: mws_room_user_it_ac_requested'), 'Room User AC must enqueue a fixed internal request instead of inheriting MQTT authorization')
assert.ok(!userAc.includes('action: script.it_room_send_ac_on') && !userAc.includes('action: script.it_room_send_ac_off'), 'Room User script must not call MQTT-backed AC scripts in user context')
const userAcExecutor = userActions.slice(userActions.indexOf('automation:'), userActions.length)
assert.ok(userAcExecutor.includes("requester_id: \"{{ trigger.event.context.user_id | default('', true) }}\""), 'AC executor must authorize the original event user context')
assert.ok(userAcExecutor.includes('claimed_requester_id != requester_id'), 'AC executor must reject forged requester IDs')
assert.ok(userAcExecutor.includes("requester_id not in allowlist.split(',')"), 'AC executor must recheck the IT Room allowlist')
assert.ok(userAcExecutor.includes("not is_state('binary_sensor.school_regular_hours_open', 'on')"), 'AC executor must recheck regular school hours')
assert.ok(userAcExecutor.includes('action: script.it_room_send_ac_on') && userAcExecutor.includes('action: script.it_room_send_ac_off'), 'Only the revalidated automation may call MQTT-backed AC scripts')
const roomSettings = readFileSync(new URL('room_timer_controls_v2.yaml', packages), 'utf8')
for (const file of ['it_room_smart_control.yaml', 'makerspace_smart_lamp.yaml', 'room_timer_controls_v2.yaml']) {
  const source = readFileSync(new URL(file, packages), 'utf8')
  const booleans = source.slice(source.indexOf('input_boolean:'), source.indexOf('input_select:') === -1 ? source.indexOf('input_number:') : source.indexOf('input_select:'))
  assert.ok(!booleans.includes('initial: true'), `${file}: operational toggles must restore across restarts`)
  const numbers = source.slice(source.indexOf('input_number:'), source.indexOf('input_text:') === -1 ? source.indexOf('input_datetime:') : source.indexOf('input_text:'))
  assert.ok(!numbers.includes('initial:'), `${file}: number settings must restore across restarts`)
}
assert.ok(roomSettings.includes('at: "00:05:00"') && roomSettings.includes('event: start'), 'Daily defaults need scheduled reset and startup catch-up')
assert.ok(roomSettings.includes("else today_at('00:05') - timedelta(days=1)"), 'Startup before the daily boundary must use the previous reset day')
const dailyReset = roomSettings.slice(roomSettings.indexOf('  - id: mws_room_settings_daily_defaults'), roomSettings.indexOf('  - id: makerspace_v2_lamp_runtime_timer_sync'))
for (const protectedSetting of ['school_force_closed', 'vacation_mode', 'overtime_enabled', 'ac_expected_state', 'user_ids']) {
  assert.ok(!dailyReset.includes(protectedSetting), `Daily reset must not change ${protectedSetting}`)
}
console.log('Script auth, manual AC routing and daily settings source checks passed')
