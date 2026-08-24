import type { HomeAssistantLike } from '../ha/types'
import { entities } from '../ha/entities'

type QueryRoot = Document | ShadowRoot

type MwsWeatherOpenOptions = {
  hass: HomeAssistantLike
  currentEntity: string
  forecastEntity: string
  sunEntity: string
  name: string
}

type MwsWindow = Window & {
  MWS?: {
    weather?: {
      openDetails?: (options: MwsWeatherOpenOptions) => unknown
    }
  }
}

function weatherTrigger(target: EventTarget | null) {
  const element = target instanceof Element ? target : null
  if (!element) return null

  const mini = element.closest<HTMLButtonElement>('.bc-weather-mini')
  if (mini) return { button: mini, fromMoreMenu: false }

  const menuButton = element.closest<HTMLButtonElement>('.bc-more-menu button')
  if (menuButton && menuButton.textContent?.trim().toLowerCase().includes('weather')) {
    return { button: menuButton, fromMoreMenu: true }
  }

  return null
}

export function installWeatherDetailsBridge(
  root: QueryRoot,
  getHass: () => HomeAssistantLike | undefined,
) {
  const onClick = (event: Event) => {
    const trigger = weatherTrigger(event.target)
    if (!trigger) return

    const hass = getHass()
    const openDetails = (window as MwsWindow).MWS?.weather?.openDetails
    if (!hass || typeof openDetails !== 'function') return

    // Prefer the existing MWS weather-details module over the temporary React
    // weather preview. It already owns the animated weather scene, current
    // metrics, live Home Assistant forecast subscription, forecast tabs and
    // sunrise/sunset footer used by the original MWS weather card.
    event.preventDefault()
    event.stopPropagation()
    ;(event as MouseEvent).stopImmediatePropagation?.()

    if (trigger.fromMoreMenu) {
      const moreToggle = root.querySelector<HTMLButtonElement>('.bc-more-wrap > button')
      moreToggle?.click()
    }

    openDetails({
      hass,
      currentEntity: entities.weather.building,
      forecastEntity: entities.weather.forecast,
      sunEntity: entities.weather.sun,
      name: 'Building Weather',
    })
  }

  root.addEventListener('click', onClick, { capture: true })

  return () => root.removeEventListener('click', onClick, { capture: true })
}
