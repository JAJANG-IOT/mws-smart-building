import { useMemo, useState } from 'react'
import { DialogHeader } from '../components/DialogHeader'
import { MwsIcon } from '../components/MwsIcon'
import { SafetyConfirmDialog } from '../components/SafetyConfirmDialog'
import { TimePickerDialog } from '../components/TimePickerDialog'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityState, formatWeatherState, isOn } from '../ha/selectors'
import { runScript, setInputDatetime, toggleInputBoolean } from '../ha/services'

type ModalName = 'weather' | 'schedule' | 'overtime' | null
type TimeFieldKey = 'weekdayClose' | 'saturdayClose' | 'earlyCloseTime' | 'itOvertimeEnd' | 'makerOvertimeEnd'
type ToggleKey = 'saturdayOpen' | 'earlyClose' | 'itOvertime' | 'makerOvertime'
type SafetyAction = 'force-close' | 'resume' | null
type TimeTone = 'blue' | 'gold' | 'rose' | 'neutral'
type NoticeTone = 'success' | 'danger' | 'info'
type TimePickerState = {
  key: TimeFieldKey
  title: string
  subtitle: string
  value: string
  tone: TimeTone
} | null

type ControlNotice = {
  tone: NoticeTone
  text: string
} | null

const timeFieldEntities: Record<TimeFieldKey, string> = {
  weekdayClose: entities.school.weekdayClose,
  saturdayClose: entities.school.saturdayClose,
  earlyCloseTime: entities.school.earlyCloseTime,
  itOvertimeEnd: entities.itRoom.overtimeEnd,
  makerOvertimeEnd: entities.makerspace.overtimeEnd,
}

const mockForecast = [
  { day: 'Mon', hi: '32.5°', lo: '26.8°', rain: '22%' },
  { day: 'Tue', hi: '32.9°', lo: '26.9°', rain: '50%' },
  { day: 'Wed', hi: '32.6°', lo: '26.9°', rain: '80%' },
  { day: 'Thu', hi: '32.3°', lo: '26.7°', rain: '90%' },
  { day: 'Fri', hi: '32.3°', lo: '26.8°', rain: '70%' },
  { day: 'Sat', hi: '32.2°', lo: '26.8°', rain: '12%' },
  { day: 'Sun', hi: '32.2°', lo: '26.9°', rain: '30%' },
]

function formatTime(value: string, fallback = '—') {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value)) return fallback
  return value.slice(0, 5)
}

function prettyBoolean(value: boolean) {
  return value ? 'ON' : 'OFF'
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: 'blue' | 'gold' | 'green' }) {
  return (
    <div className="bc-metric">
      <span>{label}</span>
      <strong className={accent ? `bc-${accent}` : ''}>{value}</strong>
    </div>
  )
}

function BuildingControl() {
  const { hass, isMock } = useHass()
  const [modal, setModal] = useState<ModalName>(null)
  const [moreOpen, setMoreOpen] = useState(false)
  const [timePicker, setTimePicker] = useState<TimePickerState>(null)
  const [safetyAction, setSafetyAction] = useState<SafetyAction>(null)
  const [safetyBusy, setSafetyBusy] = useState(false)
  const [previewForceClosed, setPreviewForceClosed] = useState<boolean | null>(null)
  const [previewTimes, setPreviewTimes] = useState<Partial<Record<TimeFieldKey, string>>>({})
  const [previewToggles, setPreviewToggles] = useState<Partial<Record<ToggleKey, boolean>>>({})
  const [busyControl, setBusyControl] = useState<ToggleKey | null>(null)
  const [controlNotice, setControlNotice] = useState<ControlNotice>(null)

  const weatherState = entityState(hass, entities.weather.building, 'partlycloudy')
  const weatherTemperature = entityAttribute<number>(hass, entities.weather.building, 'temperature', 30.8)
  const weatherHumidity = entityAttribute<number>(hass, entities.weather.building, 'humidity', 63)
  const weatherPressure = entityAttribute<number>(hass, entities.weather.forecast, 'pressure', 1014.7)
  const weatherCloud = entityAttribute<number>(hass, entities.weather.forecast, 'cloud_coverage', 52)
  const weatherWind = entityAttribute<number>(hass, entities.weather.forecast, 'wind_speed', 9.43)
  const weatherVisibility = entityAttribute<number>(hass, entities.weather.forecast, 'visibility', 8.47)
  const weatherDewPoint = entityAttribute<number>(hass, entities.weather.forecast, 'dew_point', 23)
  const weatherFeelsLike = entityAttribute<number>(hass, entities.weather.forecast, 'apparent_temperature', 38.7)

  const scheduleStatusBase = entityState(hass, entities.school.scheduleStatus, 'School Day')
  const closeTimeBase = entityState(hass, entities.school.closeTime, '16:00')
  const schoolOpenBase = isOn(hass, entities.school.regularHoursOpen)
  const forceClosedBase = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)

  const weekdayCloseBase = formatTime(entityState(hass, entities.school.weekdayClose, '16:00:00'), '16:00')
  const saturdayCloseBase = formatTime(entityState(hass, entities.school.saturdayClose, '13:00:00'), '13:00')
  const saturdayOpenBase = isOn(hass, entities.school.saturdayOpen)
  const earlyCloseBase = isOn(hass, entities.school.earlyCloseEnabled)
  const earlyCloseTimeBase = formatTime(entityState(hass, entities.school.earlyCloseTime, '14:00:00'), '14:00')

  const itModeBase = entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const itAutomationBase = entityState(hass, entities.itRoom.automationStatus, 'Active')
  const itOccupied = isOn(hass, entities.itRoom.occupancy)
  const itLamp = isOn(hass, entities.itRoom.lampLeft)
  const itAc = isOn(hass, entities.itRoom.acExpected)
  const itOvertimeBase = isOn(hass, entities.itRoom.overtimeEnabled)
  const itOvertimeEndBase = formatTime(entityState(hass, entities.itRoom.overtimeEnd, '18:00:00'), '18:00')

  const makerModeBase = entityState(hass, entities.makerspace.operatingMode, 'School Hours')
  const makerAutomationBase = entityState(hass, entities.makerspace.automationStatus, 'Active')
  const makerLight = entityState(hass, entities.makerspace.lightCondition, 'Bright')
  const makerLeft = isOn(hass, entities.makerspace.lampLeft)
  const makerRight = isOn(hass, entities.makerspace.lampRight)
  const makerOvertimeBase = isOn(hass, entities.makerspace.overtimeEnabled)
  const makerOvertimeEndBase = formatTime(entityState(hass, entities.makerspace.overtimeEnd, '18:00:00'), '18:00')

  const forceClosed = previewForceClosed ?? forceClosedBase
  const scheduleStatus = forceClosed ? 'Force Closed' : scheduleStatusBase
  const closeTime = forceClosed ? 'Closed' : closeTimeBase
  const schoolOpen = forceClosed ? false : schoolOpenBase

  const weekdayClose = previewTimes.weekdayClose ?? weekdayCloseBase
  const saturdayClose = previewTimes.saturdayClose ?? saturdayCloseBase
  const earlyCloseTime = previewTimes.earlyCloseTime ?? earlyCloseTimeBase
  const itOvertimeEnd = previewTimes.itOvertimeEnd ?? itOvertimeEndBase
  const makerOvertimeEnd = previewTimes.makerOvertimeEnd ?? makerOvertimeEndBase

  const saturdayOpen = previewToggles.saturdayOpen ?? saturdayOpenBase
  const earlyClose = previewToggles.earlyClose ?? earlyCloseBase
  const itOvertime = previewToggles.itOvertime ?? itOvertimeBase
  const makerOvertime = previewToggles.makerOvertime ?? makerOvertimeBase

  const itMode = forceClosed ? 'Closed' : itModeBase
  const makerMode = forceClosed ? 'Closed' : makerModeBase
  const itAutomation = forceClosed ? 'Closed Lock' : itAutomationBase
  const makerAutomation = forceClosed ? 'Closed Lock' : makerAutomationBase

  const activeRooms = [itMode, makerMode].filter((mode) => ['School Hours', 'Overtime'].includes(mode)).length
  const activeOvertime = forceClosed ? 0 : [itOvertime, makerOvertime].filter(Boolean).length
  const lightsOn = [itLamp, makerLeft, makerRight].filter(Boolean).length
  const healthyAutomations = [itAutomation, makerAutomation].filter((status) =>
    ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice'].includes(status),
  ).length

  const issues = Number(forceClosed) + Number(holiday) + Math.max(0, 2 - healthyAutomations)
  const roomsHealthy = healthyAutomations === 2

  const dateLabel = useMemo(
    () => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()),
    [],
  )

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.()
    } else {
      await document.exitFullscreen?.()
    }
    setMoreOpen(false)
  }

  const notify = (tone: NoticeTone, text: string) => {
    setControlNotice({ tone, text })
    window.setTimeout(() => {
      setControlNotice((current) => (current?.text === text ? null : current))
    }, 2600)
  }

  const closeModal = () => {
    setTimePicker(null)
    setModal(null)
  }

  const openTimePicker = (
    key: TimeFieldKey,
    title: string,
    subtitle: string,
    value: string,
    tone: TimeTone = 'blue',
  ) => {
    setTimePicker({ key, title, subtitle, value, tone })
  }

  const confirmTimePicker = async (value: string) => {
    if (!timePicker) return
    const picker = timePicker

    if (isMock) {
      setPreviewTimes((current) => ({ ...current, [picker.key]: value }))
      setTimePicker(null)
      notify('info', `${picker.title} updated in local preview`)
      return
    }

    try {
      await setInputDatetime(hass, timeFieldEntities[picker.key], value)
      setTimePicker(null)
      notify('success', `${picker.title} updated`)
    } catch (error) {
      notify('danger', `Could not update ${picker.title}`)
      throw error
    }
  }

  const toggleControl = async (
    key: ToggleKey,
    entityId: string,
    currentValue: boolean,
    label: string,
  ) => {
    if (busyControl) return

    if (isMock) {
      setPreviewToggles((current) => ({ ...current, [key]: !currentValue }))
      notify('info', `${label} updated in local preview`)
      return
    }

    setBusyControl(key)
    try {
      await toggleInputBoolean(hass, entityId)
      notify('success', `${label} updated`)
    } catch (error) {
      console.error(`[MWS] Failed to toggle ${label}`, error)
      notify('danger', `Could not update ${label}`)
    } finally {
      setBusyControl(null)
    }
  }

  const confirmSafetyAction = async () => {
    if (!safetyAction || safetyBusy) return
    const action = safetyAction
    const closing = action === 'force-close'

    if (isMock) {
      setPreviewForceClosed(closing)
      if (closing) {
        setPreviewToggles((current) => ({ ...current, itOvertime: false, makerOvertime: false }))
      }
      setSafetyAction(null)
      notify('info', `${closing ? 'Force Close School' : 'Normal Schedule'} applied in local preview`)
      return
    }

    setSafetyBusy(true)
    try {
      await runScript(
        hass,
        closing ? entities.school.forceCloseScript : entities.school.resumeScheduleScript,
      )
      setSafetyAction(null)
      notify('success', closing ? 'School force closed' : 'Normal schedule resumed')
    } catch (error) {
      console.error('[MWS] Failed to apply school safety action', error)
      notify('danger', closing ? 'Could not force close school' : 'Could not resume normal schedule')
    } finally {
      setSafetyBusy(false)
    }
  }

  return (
    <div className="bc-app" data-theme="dark">
      <main className="bc-canvas" id="overview">
        <section className="bc-hero bc-card">
          <div className="bc-hero-main">
            <div className="bc-hero-icon"><MwsIcon name="building" size={27} /></div>
            <div>
              <p className="bc-kicker">BUILDING CONTROL</p>
              <h1>Building Control</h1>
              <p className="bc-muted">{dateLabel}</p>
              <div className="bc-chip-row">
                <span className={`bc-chip ${forceClosed ? 'bc-chip-danger' : 'bc-chip-green'}`}><MwsIcon name={forceClosed ? 'power' : 'calendar'} size={13} />{scheduleStatus}</span>
                <span className={`bc-chip ${schoolOpen ? 'bc-chip-green' : ''}`}><MwsIcon name={schoolOpen ? 'check' : 'power'} size={13} />{schoolOpen ? 'Open Now' : 'Closed'}</span>
                <span className="bc-chip"><MwsIcon name="shield" size={13} />Schedule protected · Automation active</span>
                {isMock && <span className="bc-chip bc-chip-blue"><MwsIcon name="info" size={13} />Local preview</span>}
              </div>
            </div>
          </div>

          <div className="bc-hero-close">
            <div className="bc-hero-close-icon" aria-hidden="true"><MwsIcon name="clock" size={22} /></div>
            <div>
              <span>TODAY'S CLOSE</span>
              <strong>{closeTime === 'Closed' ? '—' : closeTime}</strong>
              <small>{forceClosed ? 'Force Closed override active' : 'Effective building schedule'}</small>
            </div>
          </div>

          <button className="bc-weather-mini" type="button" onClick={() => setModal('weather')}>
            <div className="bc-weather-art" aria-hidden="true"><span className="sun" /><MwsIcon name="cloud" size={54} className="cloud" /></div>
            <div>
              <span>Building Weather</span>
              <strong>{weatherTemperature}°<small>C</small></strong>
              <small>{formatWeatherState(weatherState)} · {weatherHumidity}% RH</small>
            </div>
          </button>
        </section>

        <section className="bc-top-grid" id="schedule">
          <article className="bc-card bc-schedule-card">
            <div className="bc-section-head">
              <h2><MwsIcon name="schedule" size={17} />SCHOOL SCHEDULE</h2>
              <button className="bc-link-button" type="button" onClick={() => setModal('schedule')}>Manage Schedule →</button>
            </div>
            <div className="bc-schedule-metrics">
              <Metric label="WEEKDAY CLOSE" value={weekdayClose} />
              <Metric label="SATURDAY SCHOOL" value={saturdayOpen ? 'Enabled' : 'Disabled'} />
              <Metric label="EARLY CLOSE" value={earlyClose ? earlyCloseTime : 'Off'} />
              <Metric label="TODAY'S CLOSE" value={closeTime} accent={forceClosed ? undefined : 'green'} />
            </div>
            <div className="bc-card-footer">
              <span><MwsIcon name="schedule" size={13} />Global schedule in use</span>
              <span><MwsIcon name="shield" size={13} />Safety override protected</span>
            </div>
          </article>

          <article className="bc-card bc-safety-card">
            <div className="bc-section-head"><h2><MwsIcon name="shield" size={17} />SAFETY ACTION</h2><span className="bc-safety-badge">SAFETY</span></div>
            <button
              className="bc-safety-action danger"
              type="button"
              disabled={forceClosed || safetyBusy}
              onClick={() => setSafetyAction('force-close')}
            >
              <span className="bc-action-icon"><MwsIcon name="power" size={23} /></span>
              <span><strong>Force Close School</strong><small>{forceClosed ? 'School is already force closed' : 'Close building and cancel room overtime'}</small></span>
            </button>
            <button
              className="bc-safety-action resume"
              type="button"
              disabled={!forceClosed || safetyBusy}
              onClick={() => setSafetyAction('resume')}
            >
              <span className="bc-action-icon"><MwsIcon name="restore" size={23} /></span>
              <span><strong>Resume Normal Schedule</strong><small>{forceClosed ? 'Return to protected school schedule' : 'Normal schedule is already active'}</small></span>
            </button>
          </article>
        </section>

        <section className="bc-card bc-room-section" id="rooms">
          <div className="bc-section-head">
            <h2><MwsIcon name="rooms" size={17} />ROOM OVERVIEW</h2>
            <span className="bc-muted-small">2 Managed Rooms</span>
          </div>

          <div className="bc-room-grid">
            <article className="bc-room-card bc-room-it">
              <div className="bc-room-head">
                <div className="bc-room-title"><span className="bc-room-icon"><MwsIcon name="monitor" size={21} /></span><div><h3>IT Room</h3><p>{itMode}</p></div></div>
                <span className="bc-health">● &nbsp; HEALTHY</span>
              </div>
              <div className="bc-room-metrics">
                <Metric label="OCCUPANCY" value={itOccupied ? 'Occupied' : 'No Motion'} />
                <Metric label="LIGHTING" value={prettyBoolean(itLamp)} />
                <Metric label="AIR CONDITIONER" value={itAc ? 'Expected ON' : 'Expected OFF'} accent="blue" />
                <Metric label="OVERTIME" value={!forceClosed && itOvertime ? `Until ${itOvertimeEnd}` : 'No Overtime'} />
              </div>
              <div className="bc-room-footer"><span>Automation &nbsp; <strong>{itAutomation}</strong></span><button type="button">Open Room →</button></div>
            </article>

            <article className="bc-room-card bc-room-maker">
              <div className="bc-room-head">
                <div className="bc-room-title"><span className="bc-room-icon"><MwsIcon name="tools" size={21} /></span><div><h3>Makerspace</h3><p>{makerMode}</p></div></div>
                <span className="bc-health">● &nbsp; HEALTHY</span>
              </div>
              <div className="bc-room-metrics">
                <Metric label="NATURAL LIGHT" value={makerLight} />
                <Metric label="LEFT LAMP" value={prettyBoolean(makerLeft)} />
                <Metric label="RIGHT LAMP" value={prettyBoolean(makerRight)} />
                <Metric label="OVERTIME" value={!forceClosed && makerOvertime ? `Until ${makerOvertimeEnd}` : 'No Overtime'} />
              </div>
              <div className="bc-room-footer"><span>Automation &nbsp; <strong>{makerAutomation}</strong></span><button type="button">Open Room →</button></div>
            </article>
          </div>

          <div className="bc-system-strip" id="alerts">
            <div><span className="bc-strip-icon green"><MwsIcon name="rooms" size={18} /></span><strong>{activeRooms}/2</strong><small>Rooms Active</small></div>
            <div><span className="bc-strip-icon"><MwsIcon name="alert" size={18} /></span><strong>{issues}</strong><small>Active Alerts</small></div>
            <div><span className="bc-strip-icon gold"><MwsIcon name="overtime" size={18} /></span><strong>{activeOvertime}</strong><small>Overtime Active</small></div>
            <div><span className="bc-strip-icon blue"><MwsIcon name="light" size={18} /></span><strong>{lightsOn}/3</strong><small>Lights On</small></div>
            <div className="bc-strip-status"><span className={`bc-strip-icon ${issues === 0 ? 'green' : 'gold'}`}><MwsIcon name={issues === 0 ? 'check' : 'alert'} size={18} /></span><strong>{roomsHealthy && issues === 0 ? 'All Systems' : forceClosed ? 'Force Closed' : 'Needs Attention'}</strong><small>{roomsHealthy && issues === 0 ? 'Operational' : forceClosed ? 'Safety override active' : `${issues} issue(s)`}</small></div>
          </div>
        </section>

        <div className="bc-page-spacer" />
      </main>

      <nav className="bc-floating-nav" aria-label="Building control navigation">
        <button className="active" type="button" onClick={() => scrollTo('overview')}><MwsIcon name="home" size={20} />Overview</button>
        <button type="button" onClick={() => scrollTo('rooms')}><MwsIcon name="rooms" size={20} />Rooms</button>
        <button type="button" onClick={() => setModal('schedule')}><MwsIcon name="schedule" size={20} />Schedule</button>
        <button type="button" onClick={() => scrollTo('alerts')}><MwsIcon name="alert" size={20} />Alerts</button>
        <div className="bc-more-wrap">
          <button type="button" onClick={() => setMoreOpen((value) => !value)}><MwsIcon name="more" size={20} />More</button>
          {moreOpen && (
            <div className="bc-more-menu">
              <button type="button" onClick={() => { setModal('weather'); setMoreOpen(false) }}><MwsIcon name="weather" size={18} />Weather</button>
              <button type="button" onClick={() => { setModal('overtime'); setMoreOpen(false) }}><MwsIcon name="overtime" size={18} />Overtime</button>
              <button type="button" onClick={toggleFullscreen}><MwsIcon name="fullscreen" size={18} />Fullscreen</button>
            </div>
          )}
        </div>
      </nav>

      {controlNotice && (
        <div className={`bc-control-toast ${controlNotice.tone}`} role="status">
          <MwsIcon name={controlNotice.tone === 'danger' ? 'alert' : controlNotice.tone === 'success' ? 'check' : 'info'} size={17} />
          <span>{controlNotice.text}</span>
        </div>
      )}

      {modal && (
        <div className="bc-modal-backdrop" role="presentation" onMouseDown={closeModal}>
          <section className={`bc-modal ${modal === 'weather' ? 'bc-modal-wide' : ''}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            {modal === 'weather' && (
              <>
                <DialogHeader icon="weather" title="Building Weather" subtitle="Live building conditions" onClose={closeModal} />
                <div className="bc-weather-hero">
                  <div className="bc-weather-art large"><span className="sun" /><MwsIcon name="cloud" size={96} className="cloud" /></div>
                  <div><h3>{formatWeatherState(weatherState)}</h3><strong>{weatherTemperature}<small>°C</small></strong><p>PirateWeather</p></div>
                </div>
                <div className="bc-weather-stats">
                  <Metric label="AIR PRESSURE" value={`${weatherPressure.toLocaleString()} hPa`} />
                  <Metric label="HUMIDITY" value={`${weatherHumidity}%`} />
                  <Metric label="WIND SPEED" value={`${weatherWind} km/h`} />
                  <Metric label="VISIBILITY" value={`${weatherVisibility} km`} />
                  <Metric label="FEELS LIKE" value={`${weatherFeelsLike}°C`} />
                  <Metric label="CLOUD COVERAGE" value={`${weatherCloud}%`} />
                  <Metric label="DEW POINT" value={`${weatherDewPoint}°C`} />
                  <Metric label="SOURCE" value="PirateWeather" />
                </div>
                <div className="bc-forecast-head"><div><h3>Forecast</h3><p>Preview layout for forecast service</p></div><span>Daily</span></div>
                <div className="bc-forecast-row">
                  {mockForecast.map((item) => (
                    <div className="bc-forecast-day" key={item.day}><span>{item.day}</span><div><MwsIcon name="weather" size={29} /></div><strong>{item.hi}</strong><small>{item.lo}</small><em>{item.rain}</em></div>
                  ))}
                </div>
              </>
            )}

            {modal === 'schedule' && (
              <>
                <DialogHeader icon="schedule" title="School Schedule Settings" onClose={closeModal} />
                <div className="bc-modal-section"><h3>Default Schedule</h3><p>These settings remain in effect until you change them.</p>
                  <div className="bc-setting-grid">
                    <button className="bc-setting-card blue bc-setting-action" type="button" onClick={() => openTimePicker('weekdayClose', 'Weekday Close', 'Default Monday–Friday closing time', weekdayClose, 'blue')}><span><MwsIcon name="clock" size={21} /></span><div><strong>Weekday Close</strong><small>Default Monday–Friday</small></div><b>{weekdayClose}</b><em>EDIT</em></button>
                    <button className="bc-setting-card blue bc-setting-action" type="button" disabled={Boolean(busyControl)} aria-pressed={saturdayOpen} onClick={() => toggleControl('saturdayOpen', entities.school.saturdayOpen, saturdayOpen, 'Saturday School')}><span><MwsIcon name="calendar" size={21} /></span><div><strong>Saturday School</strong><small>Tap to enable Saturday school</small></div><b>{saturdayOpen ? 'ON' : 'OFF'}</b><em>{busyControl === 'saturdayOpen' ? 'WAIT' : 'TOGGLE'}</em></button>
                    <button className="bc-setting-card gold bc-setting-action" type="button" onClick={() => openTimePicker('saturdayClose', 'Saturday Close', 'Closing time used when Saturday school is enabled', saturdayClose, 'gold')}><span><MwsIcon name="clock" size={21} /></span><div><strong>Saturday Close</strong><small>Used when Saturday is enabled</small></div><b>{saturdayClose}</b><em>EDIT</em></button>
                    <div className="bc-setting-card green"><span><MwsIcon name="schedule" size={21} /></span><div><strong>Effective Close Today</strong><small>{scheduleStatus}</small></div><b>{closeTime}</b><em>LIVE</em></div>
                  </div>
                </div>
                <div className="bc-modal-section"><h3>Today Override</h3><p>Early Close resets automatically after midnight.</p>
                  <div className="bc-setting-grid">
                    <button className="bc-setting-card blue bc-setting-action" type="button" disabled={Boolean(busyControl)} aria-pressed={earlyClose} onClick={() => toggleControl('earlyClose', entities.school.earlyCloseEnabled, earlyClose, 'Early Close Today')}><span><MwsIcon name="clock" size={21} /></span><div><strong>Early Close Today</strong><small>Enable one-day override</small></div><b>{earlyClose ? 'ON' : 'OFF'}</b><em>{busyControl === 'earlyClose' ? 'WAIT' : 'TOGGLE'}</em></button>
                    <button className="bc-setting-card gold bc-setting-action" type="button" onClick={() => openTimePicker('earlyCloseTime', 'Early Close Time', 'One-day override closing time', earlyCloseTime, 'gold')}><span><MwsIcon name="clock" size={21} /></span><div><strong>Early Close Time</strong><small>Override closing time</small></div><b>{earlyCloseTime}</b><em>EDIT</em></button>
                    <div className="bc-setting-card full blue"><span><MwsIcon name="calendar" size={21} /></span><div><strong>School Holidays</strong><small>Manage school calendar</small></div><b>{holiday ? 'ACTIVE' : 'CLEAR'}</b><em>OPEN</em></div>
                  </div>
                </div>
              </>
            )}

            {modal === 'overtime' && (
              <>
                <DialogHeader icon="overtime" title="Room Overtime" onClose={closeModal} />
                <div className="bc-overtime-close"><div><strong>Today's Regular Close</strong><small>Room overtime must end later than this time</small></div><b>{closeTime}</b><span>LIVE</span></div>
                <div className="bc-modal-section"><h3>IT Room</h3><p>Flexible overtime for IT Room only.</p>
                  <div className="bc-setting-grid">
                    <button className="bc-setting-card blue bc-setting-action" type="button" disabled={Boolean(busyControl) || forceClosed} aria-pressed={itOvertime} onClick={() => toggleControl('itOvertime', entities.itRoom.overtimeEnabled, itOvertime, 'IT Room Overtime')}><span><MwsIcon name="overtime" size={21} /></span><div><strong>IT Room Overtime</strong><small>{forceClosed ? 'Unavailable while school is Force Closed' : 'Enable room overtime'}</small></div><b>{forceClosed ? 'OFF' : itOvertime ? 'ON' : 'OFF'}</b><em>{busyControl === 'itOvertime' ? 'WAIT' : 'TOGGLE'}</em></button>
                    <button className="bc-setting-card gold bc-setting-action" type="button" disabled={forceClosed} onClick={() => openTimePicker('itOvertimeEnd', 'IT Room Overtime Until', 'Select when IT Room overtime ends', itOvertimeEnd, 'gold')}><span><MwsIcon name="clock" size={21} /></span><div><strong>IT Room Overtime Until</strong><small>Select when IT Room overtime ends</small></div><b>{itOvertimeEnd}</b><em>EDIT</em></button>
                  </div>
                </div>
                <div className="bc-modal-section"><h3>Makerspace</h3><p>Flexible overtime for Makerspace only.</p>
                  <div className="bc-setting-grid">
                    <button className="bc-setting-card blue bc-setting-action" type="button" disabled={Boolean(busyControl) || forceClosed} aria-pressed={makerOvertime} onClick={() => toggleControl('makerOvertime', entities.makerspace.overtimeEnabled, makerOvertime, 'Makerspace Overtime')}><span><MwsIcon name="overtime" size={21} /></span><div><strong>Makerspace Overtime</strong><small>{forceClosed ? 'Unavailable while school is Force Closed' : 'Enable room overtime'}</small></div><b>{forceClosed ? 'OFF' : makerOvertime ? 'ON' : 'OFF'}</b><em>{busyControl === 'makerOvertime' ? 'WAIT' : 'TOGGLE'}</em></button>
                    <button className="bc-setting-card rose bc-setting-action" type="button" disabled={forceClosed} onClick={() => openTimePicker('makerOvertimeEnd', 'Makerspace Overtime Until', 'Select when Makerspace overtime ends', makerOvertimeEnd, 'rose')}><span><MwsIcon name="clock" size={21} /></span><div><strong>Makerspace Overtime Until</strong><small>Select overtime end</small></div><b>{makerOvertimeEnd}</b><em>EDIT</em></button>
                  </div>
                </div>
                <div className="bc-validation"><MwsIcon name="shield" size={22} /><div><strong>Overtime Validation</strong><p>Invalid overtime is rejected automatically if it is before today's close, already expired, or the school is not operating.</p></div></div>
              </>
            )}
          </section>
        </div>
      )}

      {timePicker && (
        <TimePickerDialog
          title={timePicker.title}
          subtitle={timePicker.subtitle}
          value={timePicker.value}
          tone={timePicker.tone}
          onCancel={() => setTimePicker(null)}
          onConfirm={confirmTimePicker}
        />
      )}

      {safetyAction && (
        <SafetyConfirmDialog
          action={safetyAction}
          busy={safetyBusy}
          onCancel={() => { if (!safetyBusy) setSafetyAction(null) }}
          onConfirm={confirmSafetyAction}
        />
      )}
    </div>
  )
}

export default BuildingControl
