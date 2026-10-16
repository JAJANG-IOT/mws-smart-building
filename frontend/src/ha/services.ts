import type { HomeAssistantLike } from './types'

function normaliseTime(value: string) {
  const match = String(value).match(/(\d{1,2}):(\d{2})/)
  if (!match) throw new Error(`Invalid time value: ${value}`)
  return `${match[1].padStart(2, '0')}:${match[2]}:00`
}

export async function setInputDatetime(
  hass: HomeAssistantLike,
  entityId: string,
  value: string,
) {
  await hass.callService(
    'input_datetime',
    'set_datetime',
    { time: normaliseTime(value) },
    { entity_id: entityId },
  )
}

export async function setInputNumber(
  hass: HomeAssistantLike,
  entityId: string,
  value: number,
) {
  await hass.callService(
    'input_number',
    'set_value',
    { value },
    { entity_id: entityId },
  )
}

export async function setInputBooleanState(
  hass: HomeAssistantLike,
  entityId: string,
  on: boolean,
) {
  await hass.callService(
    'input_boolean',
    on ? 'turn_on' : 'turn_off',
    undefined,
    { entity_id: entityId },
  )
}

export async function toggleInputBoolean(
  hass: HomeAssistantLike,
  entityId: string,
) {
  await hass.callService(
    'input_boolean',
    'toggle',
    undefined,
    { entity_id: entityId },
  )
}

export async function setSwitchState(
  hass: HomeAssistantLike,
  entityId: string,
  on: boolean,
) {
  await hass.callService(
    'switch',
    on ? 'turn_on' : 'turn_off',
    undefined,
    { entity_id: entityId },
  )
}

export async function runScript(
  hass: HomeAssistantLike,
  entityId: string,
) {
  await hass.callService(
    'script',
    'turn_on',
    undefined,
    { entity_id: entityId },
  )
}

export async function callScript(
  hass: HomeAssistantLike,
  entityId: string,
  fields?: Record<string, unknown>,
) {
  const service = entityId.startsWith('script.') ? entityId.slice('script.'.length) : entityId
  await hass.callService('script', service, fields)
}
