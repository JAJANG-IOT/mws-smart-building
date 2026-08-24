import { useMemo, useState } from 'react'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityState, formatWeatherState, isOn } from '../ha/selectors'

type ModalName = 'weather' | 'schedule' | 'overtime' | null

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

  const weatherState = entityState(hass, entities.weather.building, 'partlycloudy')
  const weatherTemperature = entityAttribute<number>(hass, entities.weather.building, 'temperature', 30.8)
  const weatherHumidity = entityAttribute<number>(hass, entities.weather.building, 'humidity', 63)
  const weatherPressure = entityAttribute<number>(hass, entities.weather.forecast, 'pressure', 1014.7)
  const weatherCloud = entityAttribute<number>(hass, entities.weather.forecast, 'cloud_coverage', 52)
  const weatherWind = entityAttribute<number>(hass, entities.weather.forecast, 'wind_speed', 9.43)
  const weatherVisibility = entityAttribute<number>(hass, entities.weather.forecast, 'visibility', 8.47)
  const weatherDewPoint = entityAttribute<number>(hass, entities.weather.forecast, 'dew_point', 23)
  const weatherFeelsLike = entityAttribute<number>(hass, entities.weather.forecast, 'apparent_temperature', 38.7)

  const scheduleStatus = entityState(hass, entities.school.scheduleStatus, 'School Day')
  const closeTime = entityState(hass, entities.school.closeTime, '16:00')
  const schoolOpen = isOn(hass, entities.school.regularHoursOpen)
  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)

  const weekdayClose = formatTime(entityState(hass, 'input_datetime.school_weekday_close_time', '16:00:00'), '16:00')
  const saturdayClose = formatTime(entityState(hass, 'input_datetime.school_saturday_close_time', '13:00:00'), '13:00')
  const saturdayOpen = isOn(hass, 'input_boolean.school_saturday_open')
  const earlyClose = isOn(hass, 'input_boolean.school_early_close_enabled')
  const earlyCloseTime = formatTime(entityState(hass, 'input_datetime.school_early_close_time', '14:00:00'), '14:00')

  const itMode = entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const itAutomation = entityState(hass, entities.itRoom.automationStatus, 'Active')
  const itOccupied = isOn(hass, entities.itRoom.occupancy)
  const itLamp = isOn(hass, entities.itRoom.lampLeft)
  const itAc = isOn(hass, entities.itRoom.acExpected)
  const itOvertime = isOn(hass, entities.itRoom.overtimeEnabled)
  const itOvertimeEnd = formatTime(entityState(hass, entities.itRoom.overtimeEnd, '18:00:00'), '18:00')

  const makerMode = entityState(hass, entities.makerspace.operatingMode, 'School Hours')
  const makerAutomation = entityState(hass, entities.makerspace.automationStatus, 'Active')
  const makerLight = entityState(hass, entities.makerspace.lightCondition, 'Bright')
  const makerLeft = isOn(hass, entities.makerspace.lampLeft)
  const makerRight = isOn(hass, entities.makerspace.lampRight)
  const makerOvertime = isOn(hass, entities.makerspace.overtimeEnabled)
  const makerOvertimeEnd = formatTime(entityState(hass, entities.makerspace.overtimeEnd, '18:00:00'), '18:00')

  const activeRooms = [itMode, makerMode].filter((mode) => ['School Hours', 'Overtime'].includes(mode)).length
  const activeOvertime = [itOvertime, makerOvertime].filter(Boolean).length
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

  return (
    <div className="bc-app" data-theme="dark">
      <main className="bc-canvas" id="overview">
        <section className="bc-hero bc-card">
          <div className="bc-hero-main">
            <div className="bc-hero-icon">⌂</div>
            <div>
              <p className="bc-kicker">BUILDING CONTROL</p>
              <h1>Building Control</h1>
              <p className="bc-muted">{dateLabel}</p>
              <div className="bc-chip-row">
                <span className="bc-chip bc-chip-green">▣ {scheduleStatus}</span>
                <span className="bc-chip bc-chip-green">● {schoolOpen ? 'Open Now' : 'Closed'}</span>
                <span className="bc-chip">♢ Schedule protected · Automation active</span>
                {isMock && <span className="bc-chip bc-chip-blue">Local preview</span>}
              </div>
            </div>
          </div>

          <div className="bc-hero-close">
            <div className="bc-building-mark" aria-hidden="true"><i /><i /><i /></div>
            <div>
              <span>TODAY'S CLOSE</span>
              <strong>{closeTime === 'Closed' ? '—' : closeTime}</strong>
              <small>Effective building schedule</small>
            </div>
          </div>

          <button className="bc-weather-mini" type="button" onClick={() => setModal('weather')}>
            <div className="bc-weather-art" aria-hidden="true"><span className="sun" /><span className="cloud">☁</span></div>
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
              <h2>▣ &nbsp; SCHOOL SCHEDULE</h2>
              <button className="bc-link-button" type="button" onClick={() => setModal('schedule')}>Manage Schedule →</button>
            </div>
            <div className="bc-schedule-metrics">
              <Metric label="WEEKDAY CLOSE" value={weekdayClose} />
              <Metric label="SATURDAY SCHOOL" value={saturdayOpen ? 'Enabled' : 'Disabled'} />
              <Metric label="EARLY CLOSE" value={earlyClose ? earlyCloseTime : 'Off'} />
              <Metric label="TODAY'S CLOSE" value={closeTime === 'Closed' ? 'Closed' : closeTime} accent="green" />
            </div>
            <div className="bc-card-footer"><span>◎ Global schedule in use</span><span>♢ Safety override protected</span></div>
          </article>

          <article className="bc-card bc-safety-card">
            <div className="bc-section-head"><h2>♢ &nbsp; SAFETY ACTION</h2><span className="bc-safety-badge">△ SAFETY</span></div>
            <button className="bc-safety-action danger" type="button">
              <span className="bc-action-icon">▣</span>
              <span><strong>Force Close School</strong><small>Close building and cancel room overtime</small></span>
            </button>
            <button className="bc-safety-action resume" type="button">
              <span className="bc-action-icon">↻</span>
              <span><strong>Resume Normal Schedule</strong><small>Normal schedule is already active</small></span>
            </button>
          </article>
        </section>

        <section className="bc-card bc-room-section" id="rooms">
          <div className="bc-section-head">
            <h2>▣ &nbsp; ROOM OVERVIEW</h2>
            <span className="bc-muted-small">2 Managed Rooms</span>
          </div>

          <div className="bc-room-grid">
            <article className="bc-room-card bc-room-it">
              <div className="bc-room-head">
                <div className="bc-room-title"><span className="bc-room-icon">▣</span><div><h3>IT Room</h3><p>{itMode}</p></div></div>
                <span className="bc-health">● &nbsp; HEALTHY</span>
              </div>
              <div className="bc-room-metrics">
                <Metric label="OCCUPANCY" value={itOccupied ? 'Occupied' : 'No Motion'} />
                <Metric label="LIGHTING" value={prettyBoolean(itLamp)} />
                <Metric label="AIR CONDITIONER" value={itAc ? 'Expected ON' : 'Expected OFF'} accent="blue" />
                <Metric label="OVERTIME" value={itOvertime ? `Until ${itOvertimeEnd}` : 'No Overtime'} />
              </div>
              <div className="bc-room-footer"><span>Automation &nbsp; <strong>{itAutomation}</strong></span><button type="button">Open Room →</button></div>
            </article>

            <article className="bc-room-card bc-room-maker">
              <div className="bc-room-head">
                <div className="bc-room-title"><span className="bc-room-icon">⌁</span><div><h3>Makerspace</h3><p>{makerMode}</p></div></div>
                <span className="bc-health">● &nbsp; HEALTHY</span>
              </div>
              <div className="bc-room-metrics">
                <Metric label="NATURAL LIGHT" value={makerLight} />
                <Metric label="LEFT LAMP" value={prettyBoolean(makerLeft)} />
                <Metric label="RIGHT LAMP" value={prettyBoolean(makerRight)} />
                <Metric label="OVERTIME" value={makerOvertime ? `Until ${makerOvertimeEnd}` : 'No Overtime'} />
              </div>
              <div className="bc-room-footer"><span>Automation &nbsp; <strong>{makerAutomation}</strong></span><button type="button">Open Room →</button></div>
            </article>
          </div>

          <div className="bc-system-strip" id="alerts">
            <div><span className="bc-strip-icon green">♢</span><strong>{activeRooms}/2</strong><small>Rooms Active</small></div>
            <div><span className="bc-strip-icon">♢</span><strong>{issues}</strong><small>Active Alerts</small></div>
            <div><span className="bc-strip-icon gold">◷</span><strong>{activeOvertime}</strong><small>Overtime Active</small></div>
            <div><span className="bc-strip-icon blue">◉</span><strong>{lightsOn}/3</strong><small>Lights On</small></div>
            <div className="bc-strip-status"><span className="bc-strip-icon green">✓</span><strong>{roomsHealthy && issues === 0 ? 'All Systems' : 'Needs Attention'}</strong><small>{roomsHealthy && issues === 0 ? 'Operational' : `${issues} issue(s)`}</small></div>
          </div>
        </section>

        <div className="bc-page-spacer" />
      </main>

      <nav className="bc-floating-nav" aria-label="Building control navigation">
        <button className="active" type="button" onClick={() => scrollTo('overview')}><span>⌂</span>Overview</button>
        <button type="button" onClick={() => scrollTo('rooms')}><span>▦</span>Rooms</button>
        <button type="button" onClick={() => setModal('schedule')}><span>▣</span>Schedule</button>
        <button type="button" onClick={() => scrollTo('alerts')}><span>♢</span>Alerts</button>
        <div className="bc-more-wrap">
          <button type="button" onClick={() => setMoreOpen((value) => !value)}><span>•••</span>More</button>
          {moreOpen && (
            <div className="bc-more-menu">
              <button type="button" onClick={() => { setModal('weather'); setMoreOpen(false) }}>☁ Weather</button>
              <button type="button" onClick={() => { setModal('overtime'); setMoreOpen(false) }}>◷ Overtime</button>
              <button type="button" onClick={toggleFullscreen}>⛶ Fullscreen</button>
            </div>
          )}
        </div>
      </nav>

      {modal && (
        <div className="bc-modal-backdrop" role="presentation" onMouseDown={() => setModal(null)}>
          <section className={`bc-modal ${modal === 'weather' ? 'bc-modal-wide' : ''}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <button className="bc-modal-close" type="button" onClick={() => setModal(null)}>×</button>

            {modal === 'weather' && (
              <>
                <p className="bc-modal-kicker">MWS WEATHER</p>
                <h2>Building Weather</h2>
                <div className="bc-weather-hero">
                  <div className="bc-weather-art large"><span className="sun" /><span className="cloud">☁</span></div>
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
                    <div className="bc-forecast-day" key={item.day}><span>{item.day}</span><div>🌤</div><strong>{item.hi}</strong><small>{item.lo}</small><em>{item.rain}</em></div>
                  ))}
                </div>
              </>
            )}

            {modal === 'schedule' && (
              <>
                <div className="bc-modal-titlebar"><span className="bc-title-icon">▣</span><h2>School Schedule Settings</h2></div>
                <div className="bc-modal-section"><h3>Default Schedule</h3><p>These settings remain in effect until you change them.</p>
                  <div className="bc-setting-grid">
                    <div className="bc-setting-card blue"><span>◷</span><div><strong>Weekday Close</strong><small>Default Monday–Friday</small></div><b>{weekdayClose}</b><em>EDIT</em></div>
                    <div className="bc-setting-card blue"><span>▣</span><div><strong>Saturday School</strong><small>Tap to enable Saturday school</small></div><b>{saturdayOpen ? 'ON' : 'OFF'}</b><em>TOGGLE</em></div>
                    <div className="bc-setting-card gold"><span>◷</span><div><strong>Saturday Close</strong><small>Used when Saturday is enabled</small></div><b>{saturdayClose}</b><em>EDIT</em></div>
                    <div className="bc-setting-card green"><span>◷</span><div><strong>Effective Close Today</strong><small>{scheduleStatus}</small></div><b>{closeTime}</b><em>LIVE</em></div>
                  </div>
                </div>
                <div className="bc-modal-section"><h3>Today Override</h3><p>Early Close resets automatically after midnight.</p>
                  <div className="bc-setting-grid">
                    <div className="bc-setting-card blue"><span>◷</span><div><strong>Early Close Today</strong><small>Enable one-day override</small></div><b>{earlyClose ? 'ON' : 'OFF'}</b><em>TOGGLE</em></div>
                    <div className="bc-setting-card gold"><span>◷</span><div><strong>Early Close Time</strong><small>Override closing time</small></div><b>{earlyCloseTime}</b><em>EDIT</em></div>
                    <div className="bc-setting-card full blue"><span>▣</span><div><strong>School Holidays</strong><small>Manage school calendar</small></div><b>{holiday ? 'ACTIVE' : 'CLEAR'}</b><em>OPEN</em></div>
                  </div>
                </div>
              </>
            )}

            {modal === 'overtime' && (
              <>
                <div className="bc-modal-titlebar"><span className="bc-title-icon">◷</span><h2>Room Overtime</h2></div>
                <div className="bc-overtime-close"><div><strong>Today's Regular Close</strong><small>Room overtime must end later than this time</small></div><b>{closeTime}</b><span>LIVE</span></div>
                <div className="bc-modal-section"><h3>IT Room</h3><p>Flexible overtime for IT Room only.</p>
                  <div className="bc-setting-grid"><div className="bc-setting-card blue"><span>◷</span><div><strong>IT Room Overtime</strong><small>Enable room overtime</small></div><b>{itOvertime ? 'ON' : 'OFF'}</b><em>TOGGLE</em></div><div className="bc-setting-card gold"><span>◷</span><div><strong>IT Room Overtime Until</strong><small>Select when IT Room overtime ends</small></div><b>{itOvertimeEnd}</b><em>EDIT</em></div></div>
                </div>
                <div className="bc-modal-section"><h3>Makerspace</h3><p>Flexible overtime for Makerspace only.</p>
                  <div className="bc-setting-grid"><div className="bc-setting-card blue"><span>◷</span><div><strong>Makerspace Overtime</strong><small>Enable room overtime</small></div><b>{makerOvertime ? 'ON' : 'OFF'}</b><em>TOGGLE</em></div><div className="bc-setting-card rose"><span>◷</span><div><strong>Makerspace Overtime Until</strong><small>Select overtime end</small></div><b>{makerOvertimeEnd}</b><em>EDIT</em></div></div>
                </div>
                <div className="bc-validation">♢ <div><strong>Overtime Validation</strong><p>Invalid overtime is rejected automatically if it is before today's close, already expired, or the school is not operating.</p></div></div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default BuildingControl
