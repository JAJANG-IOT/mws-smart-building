import type { HomeAssistantLike } from './types'

const unavailableStates = new Set(['unavailable', 'unknown'])

export function entityState(hass: HomeAssistantLike, entityId: string, fallback = 'unavailable') {
  return hass.states[entityId]?.state ?? fallback
}

export function entityAttribute<T>(
  hass: HomeAssistantLike,
  entityId: string,
  attribute: string,
  fallback: T,
): T {
  const value = hass.states[entityId]?.attributes?.[attribute]
  return (value as T | undefined) ?? fallback
}

export function isUnavailableState(value?: string | null) {
  return !value || unavailableStates.has(String(value).toLowerCase())
}

export function entityAvailable(hass: HomeAssistantLike, entityId: string) {
  const entity = hass.states[entityId]
  return Boolean(entity) && !isUnavailableState(entity?.state)
}

export function isOn(hass: HomeAssistantLike, entityId: string) {
  return entityAvailable(hass, entityId) && entityState(hass, entityId, 'off') === 'on'
}

export function formatWeatherState(value: string) {
  return value
    .replaceAll('_', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase())
}
