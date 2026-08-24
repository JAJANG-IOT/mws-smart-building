import type { HomeAssistantLike } from './types'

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

export function isOn(hass: HomeAssistantLike, entityId: string) {
  return entityState(hass, entityId, 'off') === 'on'
}

export function formatWeatherState(value: string) {
  return value
    .replaceAll('_', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (character) => character.toUpperCase())
}
