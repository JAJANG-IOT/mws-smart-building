import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MwsIcon } from './MwsIcon'
import { openHaMoreInfo } from './areaDashboardUtils'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn, isUnavailableState } from '../ha/selectors'
import '../styles/v2-alert-center.css'

type AlertSeverity = 'warning' | 'danger'

type AlertRecord = {
  id: string
  title: string
  summary: string
  severity: AlertSeverity
  icon: string
  entityId: string
  room?: 'IT Room' | 'Makerspace'
  currentState: string
  impact: string
  relatedSystem: string
  detected: string
}

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']

function formatDetected(value?: string) {
  if (!value) return 'Now'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Now'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function buildingRoot(): Document | ShadowRoot {
  const panel = document.querySelector('mws-building-panel') as (HTMLElement & { shadowRoot: ShadowRoot | null }) | null
  return panel?.shadowRoot ?? document
}


function BellGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
      <path d="M10 21h4" />
    </svg>
  )
}

export function AlertCenterLauncher() {
  const { hass } = useHass()
  const [bellMount, setBellMount] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const itAutomation = entityState(hass, entities.itRoom.automationStatus, 'Active')
  const makerAutomation = entityState(hass, entities.makerspace.automationStatus, 'Active')
  const itHealthy = healthyAutomationStates.includes(itAutomation)
  const makerHealthy = healthyAutomationStates.includes(makerAutomation)

  const alerts = useMemo<AlertRecord[]>(() => {
    const items: AlertRecord[] = []

    if (forceClosed) {
      items.push({
        id: 'school-force-closed',
        title: 'School Force Closed',
        summary: 'Global safety override is active',
        severity: 'danger',
        icon: 'power',
        entityId: entities.school.forceClosed,
        currentState: 'Force Closed',
        impact: 'All managed rooms remain closed and active overtime is cancelled until schedule control is restored.',
        relatedSystem: 'Building Safety Override',
        detected: formatDetected(hass.states[entities.school.forceClosed]?.last_changed),
      })
    }

    const currentWeatherState = hass.states[entities.weather.current]?.state
    const fallbackWeatherState = hass.states[entities.weather.fallback]?.state
    const normalizedWeatherState = hass.states[entities.weather.condition]?.state
    const currentWeatherUnavailable = isUnavailableState(currentWeatherState)
    const fallbackWeatherUnavailable = isUnavailableState(fallbackWeatherState)

    if ((currentWeatherUnavailable && fallbackWeatherUnavailable) || isUnavailableState(normalizedWeatherState)) {
      const entityId = isUnavailableState(normalizedWeatherState)
        ? entities.weather.condition
        : entities.weather.current
      items.push({
        id: 'weather-degraded',
        title: 'Building Weather',
        summary: currentWeatherUnavailable && fallbackWeatherUnavailable
          ? 'Both weather providers are unavailable'
          : 'Normalized weather condition is unavailable',
        severity: 'danger',
        icon: 'weather',
        entityId,
        currentState: currentWeatherUnavailable && fallbackWeatherUnavailable ? 'No provider available' : 'Unknown',
        impact: 'Natural-light decisions may use degraded fallback behavior until weather data is restored.',
        relatedSystem: 'Building Weather Normalization',
        detected: formatDetected(hass.states[entityId]?.last_changed),
      })
    }

    const itPresenceState = hass.states[entities.itRoom.occupancy]?.state
    if (isUnavailableState(itPresenceState)) {
      items.push({
        id: 'it-room-presence-unavailable',
        title: 'IT Room',
        summary: 'Presence sensor is unavailable',
        severity: 'warning',
        icon: 'occupancy',
        entityId: entities.itRoom.occupancy,
        room: 'IT Room',
        currentState: itPresenceState ?? 'Unavailable',
        impact: 'Occupancy-based lighting and AC decisions may fall back to their safe timeout behavior.',
        relatedSystem: 'IT Room Presence',
        detected: formatDetected(hass.states[entities.itRoom.occupancy]?.last_changed),
      })
    }

    const itLampState = hass.states[entities.itRoom.lampLeft]?.state
    if (isUnavailableState(itLampState)) {
      items.push({
        id: 'it-room-lamp-unavailable',
        title: 'IT Room',
        summary: 'Main lamp switch is unavailable',
        severity: 'warning',
        icon: 'light',
        entityId: entities.itRoom.lampLeft,
        room: 'IT Room',
        currentState: itLampState ?? 'Unavailable',
        impact: 'Automatic and manual lighting commands may not reach the IT Room lamp circuit.',
        relatedSystem: 'IT Room Lighting',
        detected: formatDetected(hass.states[entities.itRoom.lampLeft]?.last_changed),
      })
    }

    if (!itHealthy) {
      items.push({
        id: 'it-room-automation',
        title: 'IT Room',
        summary: `Automation: ${itAutomation}`,
        severity: 'warning',
        icon: 'alert',
        entityId: entities.itRoom.automationStatus,
        room: 'IT Room',
        currentState: itAutomation,
        impact: 'IT Room automation is outside its normal healthy state. Lighting and occupancy decisions may not follow the expected room policy.',
        relatedSystem: 'IT Room Automation',
        detected: formatDetected(hass.states[entities.itRoom.automationStatus]?.last_changed),
      })
    }

    const acRuntimeState = hass.states[entities.itRoom.acMaxRuntimeTimer]?.state
    if (isUnavailableState(acRuntimeState)) {
      items.push({
        id: 'it-room-ac-runtime-protection-unavailable',
        title: 'IT Room',
        summary: 'AC maximum runtime protection is unavailable',
        severity: 'warning',
        icon: 'timer',
        entityId: entities.itRoom.acMaxRuntimeTimer,
        room: 'IT Room',
        currentState: acRuntimeState ?? 'Unavailable',
        impact: 'The 10-hour School Hours AC safety limit cannot be confirmed while this timer is unavailable.',
        relatedSystem: 'IT Room AC Runtime Protection',
        detected: formatDetected(hass.states[entities.itRoom.acMaxRuntimeTimer]?.last_changed),
      })
    }

    const makerLeftState = hass.states[entities.makerspace.lampLeft]?.state
    const makerRightState = hass.states[entities.makerspace.lampRight]?.state
    const unavailableMakerLamps = [
      isUnavailableState(makerLeftState) ? 'left' : null,
      isUnavailableState(makerRightState) ? 'right' : null,
    ].filter(Boolean)

    if (unavailableMakerLamps.length) {
      const entityId = unavailableMakerLamps[0] === 'left'
        ? entities.makerspace.lampLeft
        : entities.makerspace.lampRight
      items.push({
        id: 'makerspace-lamp-unavailable',
        title: 'Makerspace',
        summary: `${unavailableMakerLamps.join(' and ')} lamp ${unavailableMakerLamps.length === 1 ? 'switch is' : 'switches are'} unavailable`,
        severity: 'warning',
        icon: 'light',
        entityId,
        room: 'Makerspace',
        currentState: unavailableMakerLamps.length === 2 ? 'Both unavailable' : `${unavailableMakerLamps[0]} unavailable`,
        impact: 'Automatic and manual lighting commands may not reach the affected Makerspace lamp circuit.',
        relatedSystem: 'Makerspace Lighting',
        detected: formatDetected(hass.states[entityId]?.last_changed),
      })
    }

    if (!makerHealthy) {
      items.push({
        id: 'makerspace-automation',
        title: 'Makerspace',
        summary: `Automation: ${makerAutomation}`,
        severity: 'warning',
        icon: 'alert',
        entityId: entities.makerspace.automationStatus,
        room: 'Makerspace',
        currentState: makerAutomation,
        impact: 'Makerspace automation is outside its normal healthy state. Smart lighting decisions may need operator attention.',
        relatedSystem: 'Makerspace Smart Lamp Automation',
        detected: formatDetected(hass.states[entities.makerspace.automationStatus]?.last_changed),
      })
    }

    return items
  }, [forceClosed, hass.states, itAutomation, itHealthy, makerAutomation, makerHealthy])

  const alertsRef = useRef(alerts)
  useEffect(() => {
    alertsRef.current = alerts
    if (selectedId && !alerts.some((alert) => alert.id === selectedId)) setSelectedId(null)
  }, [alerts, selectedId])

  useEffect(() => {
    let cancelled = false
    let host: HTMLDivElement | null = null
    let frame = 0

    const mount = () => {
      if (cancelled) return
      const root = buildingRoot()
      const header = root.querySelector<HTMLElement>('.bcv2-header-right')
        ?? root.querySelector<HTMLElement>('.rcv2-header-actions')
        ?? root.querySelector<HTMLElement>('.rcv2-header')
      if (!header) {
        frame = window.requestAnimationFrame(mount)
        return
      }

      host = document.createElement('div')
      host.className = 'mws-alert-bell-host'
      const moreInfo = header.querySelector<HTMLElement>('.rcv2-more-info')
      header.insertBefore(host, moreInfo ?? header.firstChild)
      setBellMount(host)
    }

    mount()

    return () => {
      cancelled = true
      if (frame) window.cancelAnimationFrame(frame)
      setBellMount(null)
      host?.remove()
    }
  }, [])

  useEffect(() => {
    const root = buildingRoot()

    const handleAlertPanelClick = (event: Event) => {
      const path = event.composedPath()
      const button = path.find((node) => node instanceof HTMLElement && node.classList.contains('bcv2-alert-item')) as HTMLElement | undefined
      if (!button) return

      const title = button.querySelector('strong')?.textContent?.trim()
      const summary = button.querySelector('small')?.textContent?.trim()
      const match = alertsRef.current.find((alert) => alert.title === title && (!summary || alert.summary === summary))
      if (!match) return

      event.preventDefault()
      event.stopPropagation()
      setSelectedId(match.id)
      setOpen(true)
    }

    root.addEventListener('click', handleAlertPanelClick, true)
    return () => root.removeEventListener('click', handleAlertPanelClick, true)
  }, [])

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setSelectedId(null)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [open])

  const selected = alerts.find((alert) => alert.id === selectedId) ?? null

  const close = () => {
    setOpen(false)
    setSelectedId(null)
  }

  const openRoom = (room: 'IT Room' | 'Makerspace') => {
    close()
    window.dispatchEvent(new CustomEvent('mws-open-room-control', { detail: { room }, cancelable: true }))
  }

  const bell = bellMount ? createPortal(
    <button
      className={`mws-alert-bell ${alerts.length ? 'has-alerts' : ''}`}
      type="button"
      aria-label={alerts.length ? `${alerts.length} active alerts` : 'No active alerts'}
      onClick={() => {
        setSelectedId(null)
        setOpen(true)
      }}
    >
      <BellGlyph />
      {alerts.length > 0 && <span className="mws-alert-badge">{alerts.length > 9 ? '9+' : alerts.length}</span>}
    </button>,
    bellMount,
  ) : null

  return (
    <>
      {bell}
      {open && (
        <div className="mws-alert-backdrop" role="presentation" onMouseDown={close}>
          <section className={`mws-alert-center ${selected ? 'is-detail' : ''}`} role="dialog" aria-modal="true" aria-label={selected ? `${selected.title} alert detail` : 'Alert Center'} onMouseDown={(event) => event.stopPropagation()}>
            <header className="mws-alert-center-header">
              <div className="mws-alert-center-heading">
                {selected ? (
                  <button className="mws-alert-back" type="button" aria-label="Back to alerts" onClick={() => setSelectedId(null)}>
                    <MwsIcon name="arrow" size={18} />
                  </button>
                ) : (
                  <span className={`mws-alert-center-icon ${alerts.length ? 'has-alerts' : ''}`}><BellGlyph /></span>
                )}
                <div>
                  <span>{selected ? 'ALERT DETAIL' : 'NOC / ADMIN'}</span>
                  <h2>{selected ? selected.title : 'Alert Center'}</h2>
                  <small>{selected ? selected.summary : `${alerts.length} active ${alerts.length === 1 ? 'issue' : 'issues'} across managed rooms`}</small>
                </div>
              </div>
              <button className="mws-alert-close" type="button" aria-label="Close alert center" onClick={close}>
                <MwsIcon name="close" size={19} />
              </button>
            </header>

            {selected ? (
              <div className="mws-alert-detail">
                <div className={`mws-alert-severity is-${selected.severity}`}>
                  <MwsIcon name={selected.icon} size={19} />
                  <div><strong>{selected.severity === 'danger' ? 'Critical' : 'Warning'}</strong><span>{selected.summary}</span></div>
                  <time>{selected.detected}</time>
                </div>

                <div className="mws-alert-detail-grid">
                  <div><span>Current State</span><strong>{selected.currentState}</strong></div>
                  <div><span>Detected</span><strong>{selected.detected}</strong></div>
                  <div className="is-wide"><span>Impact</span><p>{selected.impact}</p></div>
                  <div className="is-wide"><span>Related System</span><strong>{selected.relatedSystem}</strong></div>
                </div>

                <footer className="mws-alert-actions">
                  {selected.room && (
                    <button className="is-primary" type="button" onClick={() => openRoom(selected.room!)}>
                      <MwsIcon name={selected.room === 'IT Room' ? 'itRoom' : 'makerspace'} size={17} />
                      Open {selected.room}
                    </button>
                  )}
                  <button type="button" onClick={() => openHaMoreInfo(selected.entityId)}>
                    <MwsIcon name="diagnostics" size={17} /> HA Details
                  </button>
                </footer>
              </div>
            ) : alerts.length ? (
              <div className="mws-alert-list">
                {alerts.map((alert) => (
                  <button className={`mws-alert-row is-${alert.severity}`} key={alert.id} type="button" onClick={() => setSelectedId(alert.id)}>
                    <span className="mws-alert-row-icon"><MwsIcon name={alert.icon} size={18} /></span>
                    <span className="mws-alert-row-copy"><strong>{alert.title}</strong><small>{alert.summary}</small></span>
                    <time>{alert.detected}</time>
                    <MwsIcon name="chevronRight" size={15} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="mws-alert-all-clear">
                <span><MwsIcon name="check" size={27} /></span>
                <strong>All clear</strong>
                <p>No active alerts. All managed room automations are operating normally.</p>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  )
}
