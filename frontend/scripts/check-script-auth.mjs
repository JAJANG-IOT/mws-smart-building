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

console.log('Script auth source checks passed: 13 caller contexts, 4 NOC denial guards, 2 closure errors')
