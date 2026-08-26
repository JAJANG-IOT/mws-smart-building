import { useEffect, useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { WeatherPill } from '../components/WeatherPill'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityState, isOn } from '../ha/selectors'
import '../styles/building-control-v2.css'

function formatDateTime(date: Date) {
  const datePart = new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
  const timePart = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
  return `${datePart} · ${timePart}`
}

function openHaMoreInfo(entityId: string) {
  try {
    const event = new CustomEvent('hass-more-info', {
      bubbles: true,
      composed: true,
      detail: { entityId },
    })

    if (window.parent !== window) {
      const parentTarget = window.parent.document.querySelector('home-assistant') ?? window.parent.document.body
      parentTarget.dispatchEvent(event)
      return
    }

    document.dispatchEvent(event)
  } catch {
    // Local Vite preview has no Home Assistant more-info host.
  }
}

function KpiCard({
  icon,
  label,
  value,
  note,
  tone = 'neutral',
}: {
  icon: string
  label: string
  value: string
  note: string
  tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
}) {
  return (
    <article className={`bcv2-kpi is-${tone}`}>
      <span className="bcv2-kpi-icon"><MwsIcon name={icon} size={21} /></span>
      <span className="bcv2-kpi-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </span>
    </article>
  )
}

export default function BuildingControlV2() {
  const { hass, isMock } = useHass()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  // V2 intentionally uses PirateWeather directly from Home Assistant.
  const weatherEntity = entities.weather.forecast
  const weatherState = entityState(hass, weatherEntity, 'partlycloudy')
  const weatherTemperature = entityAttribute<number>(hass, weatherEntity, 'temperature', 30.8)
  const weatherHumidity = entityAttribute<number>(hass, weatherEntity, 'humidity', 63)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)
  const regularHoursOpen = isOn(hass, entities.school.regularHoursOpen)
  const scheduleStatus = entityState(hass, entities.school.scheduleStatus, 'School Day')
  const schoolOpen = !forceClosed && regularHoursOpen

  const itMode = entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const makerMode = entityState(hass, entities.makerspace.operatingMode, 'School Hours')
  const itAutomation = entityState(hass, entities.itRoom.automationStatus, 'Active')
  const makerAutomation = entityState(hass, entities.makerspace.automationStatus, 'Active')

  const activeRooms = [itMode, makerMode].filter((mode) => ['School Hours', 'Overtime'].includes(mode)).length
  const healthyAutomations = [itAutomation, makerAutomation].filter((status) =>
    ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice'].includes(status),
  ).length
  const activeIssues = Number(forceClosed) + Number(holiday) + Math.max(0, 2 - healthyAutomations)
  const systemHealthy = activeIssues === 0

  const buildingStatus = forceClosed ? 'Force Closed' : holiday ? 'Holiday' : schoolOpen ? 'Normal' : 'Closed'
  const buildingTone = forceClosed ? 'danger' : holiday ? 'warning' : schoolOpen ? 'success' : 'neutral'

  const dateTimeLabel = useMemo(() => formatDateTime(now), [now])

  return (
    <div className="bcv2-app" data-theme="dark">
      <main className="bcv2-shell">
        <header className="bcv2-header">
          <div className="bcv2-brand">
            <span className="bcv2-brand-icon"><MwsIcon name="building" size={25} /></span>
            <div>
              <span className="bcv2-kicker">BUILDING CONTROL</span>
              <h1>Junior High</h1>
            </div>
          </div>

          <div className="bcv2-header-center">
            <span className={`bcv2-chip ${forceClosed ? 'is-danger' : 'is-success'}`}>
              <MwsIcon name={forceClosed ? 'power' : 'calendar'} size={13} />
              {forceClosed ? 'Force Closed' : scheduleStatus}
            </span>
            <span className={`bcv2-chip ${schoolOpen ? 'is-success' : ''}`}>
              <MwsIcon name={schoolOpen ? 'check' : 'power'} size={13} />
              {schoolOpen ? 'Open Now' : 'Closed'}
            </span>
            {isMock && <span className="bcv2-chip is-info">Local Preview</span>}
          </div>

          <div className="bcv2-header-right">
            <WeatherPill
              condition={weatherState}
              temperature={weatherTemperature}
              humidity={weatherHumidity}
              onClick={() => openHaMoreInfo(weatherEntity)}
            />
            <span className="bcv2-date">{dateTimeLabel}</span>
          </div>
        </header>

        <section className="bcv2-kpi-grid" aria-label="Building overview">
          <KpiCard
            icon={buildingTone === 'success' ? 'check' : buildingTone === 'danger' ? 'alert' : 'building'}
            label="Building Status"
            value={buildingStatus}
            note={forceClosed ? 'Safety override active' : schoolOpen ? 'All scheduled systems operational' : 'Outside normal operating hours'}
            tone={buildingTone}
          />
          <KpiCard
            icon="rooms"
            label="Active Rooms"
            value={`${activeRooms} / 2`}
            note="IT Room + Makerspace"
            tone="info"
          />
          <KpiCard
            icon="alert"
            label="Active Alerts"
            value={String(activeIssues)}
            note={activeIssues ? 'Requires attention' : 'No active building issues'}
            tone={activeIssues ? 'danger' : 'success'}
          />
          <KpiCard
            icon="shield"
            label="System Health"
            value={systemHealthy ? 'Healthy' : 'Attention'}
            note={`${healthyAutomations} / 2 room automations healthy`}
            tone={systemHealthy ? 'success' : 'warning'}
          />
        </section>

        <section className="bcv2-foundation-card">
          <div>
            <span className="bcv2-kicker">BETA V2 FOUNDATION</span>
            <h2>Header + Weather Pill are now separated from the heavy weather view.</h2>
            <p>PirateWeather stays in Home Assistant. React only renders the current condition, a lightweight animated SVG and the overview metrics.</p>
          </div>
          <div className="bcv2-next-list">
            <span><MwsIcon name="rooms" size={17} /> Room Status</span>
            <span><MwsIcon name="alert" size={17} /> Active Alerts</span>
            <span><MwsIcon name="power" size={17} /> Safety Action</span>
            <span><MwsIcon name="schedule" size={17} /> Today&apos;s Schedule</span>
          </div>
        </section>
      </main>
    </div>
  )
}
