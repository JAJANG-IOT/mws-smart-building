import type { HomeAssistantLike } from '../ha/types'

type QueryRoot = Document | ShadowRoot

type LocationConfig = {
  location_name?: unknown
  latitude?: unknown
  longitude?: unknown
}

function asFiniteNumber(value: unknown) {
  const parsed = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function buildingLocationLabel(hass?: HomeAssistantLike) {
  const config = (hass?.config ?? {}) as LocationConfig
  const configuredName = typeof config.location_name === 'string' ? config.location_name.trim() : ''

  if (configuredName) return configuredName

  const zoneName = hass?.states?.['zone.home']?.attributes?.friendly_name
  if (typeof zoneName === 'string' && zoneName.trim()) return zoneName.trim()

  const latitude = asFiniteNumber(config.latitude)
  const longitude = asFiniteNumber(config.longitude)

  if (latitude !== null && longitude !== null) {
    return `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`
  }

  return 'MWS Smart Building'
}

/**
 * Reuses the compact weather widget's former title slot for the building
 * location. The source is Home Assistant's configured location rather than
 * the viewer's phone GPS, so the weather card continues to describe the
 * building even when an admin opens the dashboard away from school.
 */
export function installBuildingLocationBridge(
  root: QueryRoot,
  getHass: () => HomeAssistantLike | undefined,
) {
  let scheduled = 0

  const apply = () => {
    scheduled = 0
    const label = root.querySelector<HTMLElement>('.bc-weather-mini > div:last-child > span')
    if (!label) return

    const location = buildingLocationLabel(getHass())
    if (label.textContent !== location) label.textContent = location
    label.classList.add('bc-weather-location')
    label.title = `Building location: ${location}`
  }

  const scheduleApply = () => {
    if (scheduled) return
    scheduled = window.requestAnimationFrame(apply)
  }

  scheduleApply()

  const observer = new MutationObserver(scheduleApply)
  observer.observe(root, { childList: true, subtree: true, characterData: true })

  return () => {
    observer.disconnect()
    if (scheduled) window.cancelAnimationFrame(scheduled)
  }
}
