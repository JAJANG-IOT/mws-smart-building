import { useEffect, useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { RoomQuickView } from '../components/RoomQuickView'
import { SafetyConfirmDialog } from '../components/SafetyConfirmDialog'
import { ScheduleDialogV2 } from '../components/ScheduleDialogV2'
import { WeatherPill } from '../components/WeatherPill'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityState, isOn } from '../ha/selectors'
import { runScript, setInputDatetime, toggleInputBoolean } from '../ha/services'
import '../styles/building-control-v2.css'

type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'
type SafetyAction = 'force-close' | 'resume' | null
type ScheduleTimeKey = 'weekdayClose' | 'saturdayClose' | 'earlyCloseTime'
type ScheduleToggleKey = 'saturdayOpen' | 'earlyClose'
type RoomQuickName = 'itRoom' | 'makerspace' | null

type AlertItem = {
  title: string
  detail: string
  tone: 'warning' | 'danger'
  icon: string
  entityId?: string
}

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']

const scheduleTimeEntities: Record<ScheduleTimeKey, string> = {
  weekdayClose: entities.school.weekdayClose,
  saturdayClose: entities.school.saturdayClose,
  earlyCloseTime: entities.school.earlyCloseTime,
}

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

function formatTime(value: string, fallback = '—') {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value.toLowerCase())) return fallback
  const match = value.match(/(\d{1,2}):(\d{2})/)
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : value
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
  tone?: Tone
}) {
  return (
    <article className={`bcv2-kpi is-${tone}`}>
      <span className="bcv2-kpi-icon"><MwsIcon name={icon} size={22} /></span>
      <span className="bcv2-kpi-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </span>
    </article>
  )
}

function StatusDot({ tone = 'success' }: { tone?: Tone }) {
  return <span className={`bcv2-status-dot is-${tone}`} aria-hidden="true" />
}

function HealthItem({
  icon,
  label,
  value,
  tone,
}: {
  icon: string
  label: string
  value: string
  tone: Tone
}) {
  return (
    <div className={`bcv2-health-item is-${tone}`}>
      <MwsIcon name={icon} size={19} />
      <div>
        <strong>{label}</strong>
        <span>{value}</span>
      </div>
    </div>
  )
}

export default function BuildingControlV2() {
  const { hass, isMock } = useHass()
  const [now, setNow] = useState(() => new Date())
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleBusy, setScheduleBusy] = useState<ScheduleToggleKey | null>(null)
  const [previewTimes, setPreviewTimes] = useState<Partial<Record<ScheduleTimeKey, string>>>({})
  const [previewToggles, setPreviewToggles] = useState<Partial<Record<ScheduleToggleKey, boolean>>>({})
  const [roomQuickView, setRoomQuickView] = useState<RoomQuickName>(null)
  const [safetyAction, setSafetyAction] = useState<SafetyAction>(null)
  const [safetyBusy, setSafetyBusy] = useState(false)
  const [previewForceClosed, setPreviewForceClosed] = useState<boolean | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  // V2 intentionally uses PirateWeather directly from Home Assistant.
  const weatherEntity = entities.weather.forecast
  const weatherState = entityState(hass, weatherEntity, 'partlycloudy')
  const weatherTemperature = entityAttribute<number>(hass, weatherEntity, 'temperature', 30.8)
  const weatherHumidity = entityAttribute<number>(hass, weatherEntity, 'humidity', 63)
  const weatherOnline = Boolean(hass.states[weatherEntity]) && weatherState !== 'unavailable'

  const forceClosedBase = isOn(hass, entities.school.forceClosed)
  const forceClosed = previewForceClosed ?? forceClosedBase
  const holiday = isOn(hass, entities.school.holiday)
  const regularHoursOpen = isOn(hass, entities.school.regularHoursOpen)
  const scheduleStatusBase = entityState(hass, entities.school.scheduleStatus, 'School Day')
  const scheduleStatus = forceClosed ? 'Force Closed' : scheduleStatusBase
  const closeTimeBase = formatTime(entityState(hass, entities.school.closeTime, '16:00'))
  const schoolOpen = !forceClosed && regularHoursOpen

  const weekdayCloseBase = formatTime(entityState(hass, entities.school.weekdayClose, '16:00:00'), '16:00')
  const saturdayCloseBase = formatTime(entityState(hass, entities.school.saturdayClose, '13:00:00'), '13:00')
  const earlyCloseTimeBase = formatTime(entityState(hass, entities.school.earlyCloseTime, '14:00:00'), '14:00')
  const saturdayOpenBase = isOn(hass, entities.school.saturdayOpen)
  const earlyCloseBase = isOn(hass, entities.school.earlyCloseEnabled)

  const weekdayClose = previewTimes.weekdayClose ?? weekdayCloseBase
  const saturdayClose = previewTimes.saturdayClose ?? saturdayCloseBase
  const earlyCloseTime = previewTimes.earlyCloseTime ?? earlyCloseTimeBase
  const saturdayOpen = previewToggles.saturdayOpen ?? saturdayOpenBase
  const earlyClose = previewToggles.earlyClose ?? earlyCloseBase

  const previewEffectiveClose = (() => {
    if (forceClosed || holiday) return '—'
    if (earlyClose) return earlyCloseTime
    const day = now.getDay()
    if (day === 0) return 'Closed'
    if (day === 6) return saturdayOpen ? saturdayClose : 'Closed'
    return weekdayClose
  })()

  const closeTime = forceClosed ? '—' : isMock ? previewEffectiveClose : closeTimeBase

  const itModeBase = entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const makerModeBase = entityState(hass, entities.makerspace.operatingMode, 'School Hours')
  const itMode = forceClosed ? 'Closed' : itModeBase
  const makerMode = forceClosed ? 'Closed' : makerModeBase

  const itAutomationBase = entityState(hass, entities.itRoom.automationStatus, 'Active')
  const makerAutomationBase = entityState(hass, entities.makerspace.automationStatus, 'Active')
  const itAutomation = forceClosed ? 'Closed Lock' : itAutomationBase
  const makerAutomation = forceClosed ? 'Closed Lock' : makerAutomationBase
  const itHealthy = healthyAutomationStates.includes(itAutomation)
  const makerHealthy = healthyAutomationStates.includes(makerAutomation)

  const itLamp = isOn(hass, entities.itRoom.lampLeft)
  const itAcExpected = isOn(hass, entities.itRoom.acExpected)
  const itOvertime = !forceClosed && isOn(hass, entities.itRoom.overtimeEnabled)
  const itOvertimeEnd = formatTime(entityState(hass, entities.itRoom.overtimeEnd, '18:00:00'), '18:00')
  const makerLeft = isOn(hass, entities.makerspace.lampLeft)
  const makerRight = isOn(hass, entities.makerspace.lampRight)
  const makerLightCondition = entityState(hass, entities.makerspace.lightCondition, 'Bright')
  const makerOvertime = !forceClosed && isOn(hass, entities.makerspace.overtimeEnabled)
  const makerOvertimeEnd = formatTime(entityState(hass, entities.makerspace.overtimeEnd, '18:00:00'), '18:00')
  const lightsOn = [itLamp, makerLeft, makerRight].filter(Boolean).length
  const itOccupancyAvailable = Boolean(hass.states[entities.itRoom.occupancy])
  const itOccupied = isOn(hass, entities.itRoom.occupancy)

  const activeRooms = forceClosed
    ? 0
    : [itMode, makerMode].filter((mode) => ['School Hours', 'Overtime'].includes(mode)).length
  const healthyAutomations = [itHealthy, makerHealthy].filter(Boolean).length

  const alerts = useMemo<AlertItem[]>(() => {
    const items: AlertItem[] = []

    if (forceClosed) {
      items.push({
        title: 'School Force Closed',
        detail: 'Global safety override is active',
        tone: 'danger',
        icon: 'power',
        entityId: entities.school.forceClosed,
      })
    }

    if (!itHealthy) {
      items.push({
        title: 'IT Room',
        detail: `Automation: ${itAutomation}`,
        tone: 'warning',
        icon: 'alert',
        entityId: entities.itRoom.automationStatus,
      })
    }

    if (!makerHealthy) {
      items.push({
        title: 'Makerspace',
        detail: `Automation: ${makerAutomation}`,
        tone: 'warning',
        icon: 'alert',
        entityId: entities.makerspace.automationStatus,
      })
    }

    return items
  }, [forceClosed, itAutomation, itHealthy, makerAutomation, makerHealthy])

  const activeIssues = alerts.length
  const systemHealthy = activeIssues === 0
  const buildingStatus = forceClosed ? 'Force Closed' : holiday ? 'Holiday' : schoolOpen ? 'Normal' : 'Closed'
  const buildingTone: Tone = forceClosed ? 'danger' : holiday ? 'warning' : schoolOpen ? 'success' : 'neutral'
  const dateTimeLabel = useMemo(() => formatDateTime(now), [now])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  const setScheduleTime = async (key: ScheduleTimeKey, value: string, label: string) => {
    if (isMock) {
      setPreviewTimes((current) => ({ ...current, [key]: value }))
      notify(`${label} updated in local preview`)
      return
    }

    try {
      await setInputDatetime(hass, scheduleTimeEntities[key], value)
      notify(`${label} updated`)
    } catch (error) {
      console.error(`[MWS V2] Failed to update ${label}`, error)
      notify(`Could not update ${label}`)
      throw error
    }
  }

  const toggleScheduleControl = async (
    key: ScheduleToggleKey,
    entityId: string,
    currentValue: boolean,
    label: string,
  ) => {
    if (scheduleBusy) return

    if (isMock) {
      setPreviewToggles((current) => ({ ...current, [key]: !currentValue }))
      notify(`${label} updated in local preview`)
      return
    }

    setScheduleBusy(key)
    try {
      await toggleInputBoolean(hass, entityId)
      notify(`${label} updated`)
    } catch (error) {
      console.error(`[MWS V2] Failed to toggle ${label}`, error)
      notify(`Could not update ${label}`)
    } finally {
      setScheduleBusy(null)
    }
  }

  const openRoomControl = (room: Exclude<RoomQuickName, null>) => {
    setRoomQuickView(null)
    if (isMock) {
      notify(`${room === 'itRoom' ? 'IT Room' : 'Makerspace'} Control is the next V2 screen`)
      return
    }
    openHaMoreInfo(room === 'itRoom' ? entities.itRoom.operatingMode : entities.makerspace.operatingMode)
  }

  const confirmSafetyAction = async () => {
    if (!safetyAction || safetyBusy) return
    const closing = safetyAction === 'force-close'

    if (isMock) {
      setPreviewForceClosed(closing)
      setSafetyAction(null)
      notify(closing ? 'Force Close applied in local preview' : 'Normal schedule restored in local preview')
      return
    }

    setSafetyBusy(true)
    try {
      await runScript(hass, closing ? entities.school.forceCloseScript : entities.school.resumeScheduleScript)
      setSafetyAction(null)
      notify(closing ? 'School force closed' : 'Normal schedule resumed')
    } catch (error) {
      console.error('[MWS V2] Failed to apply safety action', error)
      notify('Could not apply safety action')
    } finally {
      setSafetyBusy(false)
    }
  }

  return (
    <div className="bcv2-app" data-theme="dark">
      <main className="bcv2-shell">
        <header className="bcv2-header">
          <div className="bcv2-brand">
            <span className="bcv2-brand-icon"><MwsIcon name="building" size={25} /></span>
            <div>
              <h1>Junior High Building Control</h1>
              <span className="bcv2-brand-subtitle">Overview</span>
            </div>
          </div>

          <div className="bcv2-header-center">
            <span className={`bcv2-chip ${forceClosed ? 'is-danger' : 'is-success'}`}>
              <MwsIcon name={forceClosed ? 'power' : 'calendar'} size={13} />
              {scheduleStatus}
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
            note={forceClosed ? 'Safety override active' : schoolOpen ? 'All scheduled systems operational' : holiday ? 'Holiday schedule active' : 'Outside normal operating hours'}
            tone={buildingTone}
          />
          <KpiCard
            icon="rooms"
            label="Active Rooms"
            value={`${activeRooms} / 2`}
            note="Managed rooms online"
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
            icon="energy"
            label="Energy Monitoring"
            value="—"
            note="Meter not connected yet"
            tone="neutral"
          />
          <KpiCard
            icon="shield"
            label="System Health"
            value={systemHealthy ? 'Healthy' : 'Attention'}
            note={`${healthyAutomations} / 2 room automations healthy`}
            tone={systemHealthy ? 'success' : 'warning'}
          />
        </section>

        <section className="bcv2-main-grid">
          <article className="bcv2-panel bcv2-room-panel">
            <div className="bcv2-panel-head">
              <div>
                <span className="bcv2-panel-eyebrow">ROOM STATUS</span>
                <small>2 managed rooms</small>
              </div>
            </div>

            <div className="bcv2-room-table" role="table" aria-label="Managed room status">
              <div className="bcv2-room-table-head" role="row">
                <span>Room</span><span>Status</span><span>Mode</span><span>Lights</span>
              </div>

              <button className="bcv2-room-row" type="button" onClick={() => setRoomQuickView('itRoom')}>
                <span className="bcv2-room-name"><MwsIcon name="itRoom" size={17} /><strong>IT Room</strong></span>
                <span className="bcv2-room-status"><StatusDot tone={itHealthy ? 'success' : 'warning'} />{itHealthy ? 'Normal' : 'Warning'}</span>
                <span>{itMode}</span>
                <span>{itLamp ? 'On' : 'Off'}</span>
              </button>

              <button className="bcv2-room-row" type="button" onClick={() => setRoomQuickView('makerspace')}>
                <span className="bcv2-room-name"><MwsIcon name="makerspace" size={17} /><strong>Makerspace</strong></span>
                <span className="bcv2-room-status"><StatusDot tone={makerHealthy ? 'success' : 'warning'} />{makerHealthy ? 'Normal' : 'Warning'}</span>
                <span>{makerMode}</span>
                <span>{makerLeft || makerRight ? `${Number(makerLeft) + Number(makerRight)}/2 On` : 'Off'}</span>
              </button>
            </div>

            <div className="bcv2-room-foot">
              <span><MwsIcon name="occupancy" size={14} /> IT occupancy: {itOccupancyAvailable ? (itOccupied ? 'Occupied' : 'Clear') : 'Sensor unavailable'}</span>
              <span>{lightsOn} / 3 managed lights currently on</span>
            </div>
          </article>

          <article className="bcv2-panel bcv2-alert-panel">
            <div className="bcv2-panel-head">
              <div>
                <span className="bcv2-panel-eyebrow">ACTIVE ALERTS</span>
                <small>Live from Home Assistant states</small>
              </div>
            </div>

            <div className="bcv2-alert-list">
              {alerts.length ? alerts.map((alert) => (
                <button
                  className={`bcv2-alert-item is-${alert.tone}`}
                  key={`${alert.title}-${alert.detail}`}
                  type="button"
                  onClick={alert.entityId ? () => openHaMoreInfo(alert.entityId!) : undefined}
                >
                  <span className="bcv2-alert-icon"><MwsIcon name={alert.icon} size={18} /></span>
                  <span><strong>{alert.title}</strong><small>{alert.detail}</small></span>
                  <MwsIcon name="chevronRight" size={15} />
                </button>
              )) : (
                <div className="bcv2-alert-empty">
                  <span><MwsIcon name="check" size={20} /></span>
                  <div><strong>All clear</strong><small>No active building alerts</small></div>
                </div>
              )}
            </div>
          </article>

          <article className="bcv2-panel bcv2-safety-panel">
            <div className="bcv2-panel-head">
              <div>
                <span className="bcv2-panel-eyebrow">SAFETY ACTION</span>
                <small>Protected global controls</small>
              </div>
            </div>

            <div className="bcv2-safety-actions">
              <button
                className="bcv2-safety-button is-danger"
                type="button"
                disabled={forceClosed}
                onClick={() => setSafetyAction('force-close')}
              >
                <span><MwsIcon name="power" size={23} /></span>
                <div><strong>{forceClosed ? 'School Force Closed' : 'Force Close School'}</strong><small>Close building & cancel overtime</small></div>
              </button>
              <button
                className="bcv2-safety-button is-resume"
                type="button"
                disabled={!forceClosed}
                onClick={() => setSafetyAction('resume')}
              >
                <span><MwsIcon name="restore" size={22} /></span>
                <div><strong>Resume Normal Schedule</strong><small>Return to protected schedule control</small></div>
              </button>
            </div>
          </article>
        </section>

        <section className="bcv2-bottom-grid">
          <article className="bcv2-panel bcv2-health-panel">
            <div className="bcv2-panel-head is-compact">
              <span className="bcv2-panel-eyebrow">SYSTEM HEALTH</span>
            </div>
            <div className="bcv2-health-grid">
              <HealthItem icon="automation" label="Automation" value={`${healthyAutomations}/2 healthy`} tone={healthyAutomations === 2 ? 'success' : 'warning'} />
              <HealthItem icon="light" label="Lighting" value={`${lightsOn}/3 on`} tone="info" />
              <HealthItem icon="occupancy" label="Occupancy" value={itOccupancyAvailable ? 'Connected' : 'Unavailable'} tone={itOccupancyAvailable ? 'success' : 'warning'} />
              <HealthItem icon="weather" label="Weather" value={weatherOnline ? 'Online' : 'Unavailable'} tone={weatherOnline ? 'success' : 'warning'} />
              <HealthItem icon="schedule" label="Schedule" value={scheduleStatus} tone={forceClosed ? 'danger' : 'success'} />
              <HealthItem icon="shield" label="HA Core" value="Online" tone="success" />
            </div>
          </article>

          <article className="bcv2-panel bcv2-schedule-panel">
            <div className="bcv2-panel-head is-compact">
              <span className="bcv2-panel-eyebrow">TODAY&apos;S SCHEDULE</span>
            </div>
            <div className="bcv2-schedule-content">
              <div className="bcv2-schedule-lines">
                <div><strong>{schoolOpen ? 'OPEN' : 'CLOSED'}</strong><span>Current building state</span></div>
                <div><strong>{closeTime}</strong><span>Effective close today</span></div>
              </div>
              <button className="bcv2-manage-button" type="button" onClick={() => setScheduleOpen(true)}>
                <MwsIcon name="schedule" size={16} /> Manage Schedule
              </button>
            </div>
          </article>
        </section>
      </main>

      {notice && <div className="bcv2-toast" role="status">{notice}</div>}

      {roomQuickView === 'itRoom' && (
        <RoomQuickView
          name="IT Room"
          icon="itRoom"
          healthy={itHealthy}
          automation={itAutomation}
          mode={itMode}
          metrics={[
            { icon: 'occupancy', label: 'Occupancy', value: itOccupancyAvailable ? (itOccupied ? 'Occupied' : 'Clear') : 'Unavailable', tone: itOccupancyAvailable ? 'success' : 'warning' },
            { icon: 'light', label: 'Lighting', value: itLamp ? 'On' : 'Off', tone: itLamp ? 'info' : 'neutral' },
            { icon: 'snow', label: 'Air Conditioner', value: itAcExpected ? 'Expected On' : 'Expected Off', tone: itAcExpected ? 'info' : 'neutral' },
            { icon: 'overtime', label: 'Overtime', value: itOvertime ? `Until ${itOvertimeEnd}` : 'Off', tone: itOvertime ? 'warning' : 'neutral' },
          ]}
          onClose={() => setRoomQuickView(null)}
          onOpenRoom={() => openRoomControl('itRoom')}
        />
      )}

      {roomQuickView === 'makerspace' && (
        <RoomQuickView
          name="Makerspace"
          icon="makerspace"
          healthy={makerHealthy}
          automation={makerAutomation}
          mode={makerMode}
          metrics={[
            { icon: 'light', label: 'Lighting', value: makerLeft || makerRight ? `${Number(makerLeft) + Number(makerRight)} / 2 On` : 'Off', tone: makerLeft || makerRight ? 'info' : 'neutral' },
            { icon: 'weather', label: 'Natural Light', value: makerLightCondition, tone: 'success' },
            { icon: 'overtime', label: 'Overtime', value: makerOvertime ? `Until ${makerOvertimeEnd}` : 'Off', tone: makerOvertime ? 'warning' : 'neutral' },
            { icon: 'automation', label: 'Automation', value: makerAutomation, tone: makerHealthy ? 'success' : 'warning' },
          ]}
          onClose={() => setRoomQuickView(null)}
          onOpenRoom={() => openRoomControl('makerspace')}
        />
      )}

      {scheduleOpen && (
        <ScheduleDialogV2
          weekdayClose={weekdayClose}
          saturdayOpen={saturdayOpen}
          saturdayClose={saturdayClose}
          effectiveClose={closeTime}
          earlyClose={earlyClose}
          earlyCloseTime={earlyCloseTime}
          holiday={holiday}
          forceClosed={forceClosed}
          busyToggle={scheduleBusy}
          onClose={() => setScheduleOpen(false)}
          onSetWeekdayClose={(value) => setScheduleTime('weekdayClose', value, 'Weekday Close')}
          onToggleSaturday={() => toggleScheduleControl('saturdayOpen', entities.school.saturdayOpen, saturdayOpen, 'Saturday School')}
          onSetSaturdayClose={(value) => setScheduleTime('saturdayClose', value, 'Saturday Close')}
          onToggleEarlyClose={() => toggleScheduleControl('earlyClose', entities.school.earlyCloseEnabled, earlyClose, 'Early Close Today')}
          onSetEarlyCloseTime={(value) => setScheduleTime('earlyCloseTime', value, 'Early Close Time')}
          onOpenHoliday={() => openHaMoreInfo(entities.school.holiday)}
        />
      )}

      {safetyAction && (
        <SafetyConfirmDialog
          action={safetyAction}
          busy={safetyBusy}
          onCancel={() => setSafetyAction(null)}
          onConfirm={confirmSafetyAction}
        />
      )}
    </div>
  )
}
