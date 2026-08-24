import { entities } from './ha/entities'
import { useHass } from './ha/HassContext'
import { entityAttribute, entityState, formatWeatherState, isOn } from './ha/selectors'

const navItems = ['Overview', 'Building Control', 'IT Room', 'Makerspace', 'Schedules', 'Alerts']
const mobileNavItems = ['Overview', 'Rooms', 'Alerts', 'More']

function yesNo(value: boolean) {
  return value ? 'On' : 'Off'
}

function formatTime(value: string) {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value)) return 'Not set'
  return value.slice(0, 5)
}

function App() {
  const { hass, isMock } = useHass()

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good Morning' : hour < 18 ? 'Good Afternoon' : 'Good Evening'

  const userName = hass.user?.name || 'Home Assistant User'
  const weatherState = entityState(hass, entities.weather.building, 'unavailable')
  const weatherTemperature = entityAttribute<number>(hass, entities.weather.building, 'temperature', 0)
  const weatherHumidity = entityAttribute<number>(hass, entities.weather.building, 'humidity', 0)

  const schoolOpen = isOn(hass, entities.school.regularHoursOpen)
  const operatingDay = isOn(hass, entities.school.operatingDay)
  const scheduleStatus = entityState(hass, entities.school.scheduleStatus, 'Unknown')
  const closeTime = entityState(hass, entities.school.closeTime, 'Closed')
  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)

  const itMode = entityState(hass, entities.itRoom.operatingMode, 'Unknown')
  const itAutomation = entityState(hass, entities.itRoom.automationStatus, 'Unknown')
  const itLightCondition = entityState(hass, entities.itRoom.lightCondition, 'Unknown')
  const itOccupied = isOn(hass, entities.itRoom.occupancy)
  const itLamp = isOn(hass, entities.itRoom.lampLeft)
  const itAc = isOn(hass, entities.itRoom.acExpected)
  const itOvertime = isOn(hass, entities.itRoom.overtimeEnabled)
  const itOvertimeEnd = entityState(hass, entities.itRoom.overtimeEnd, '00:00:00')
  const itLastDecision = entityState(hass, entities.itRoom.lastDecision, 'No recent decision')

  const makerspaceMode = entityState(hass, entities.makerspace.operatingMode, 'Unknown')
  const makerspaceAutomation = entityState(hass, entities.makerspace.automationStatus, 'Unknown')
  const makerspaceLight = entityState(hass, entities.makerspace.lightCondition, 'Unknown')
  const makerspaceLeft = isOn(hass, entities.makerspace.lampLeft)
  const makerspaceRight = isOn(hass, entities.makerspace.lampRight)
  const makerspaceOvertime = isOn(hass, entities.makerspace.overtimeEnabled)
  const makerspaceOvertimeEnd = entityState(hass, entities.makerspace.overtimeEnd, '00:00:00')
  const makerspaceLastDecision = entityState(hass, entities.makerspace.lastDecision, 'No recent decision')

  const activeRooms = [itMode, makerspaceMode].filter((mode) => ['School Hours', 'Overtime'].includes(mode)).length
  const activeLamps = [itLamp, makerspaceLeft, makerspaceRight].filter(Boolean).length
  const activeOvertime = [itOvertime, makerspaceOvertime].filter(Boolean).length
  const automationsHealthy = [itAutomation, makerspaceAutomation].filter((status) =>
    ['Active', 'Running', 'Bright Grace', 'Closed Lock'].includes(status),
  ).length

  const schoolStatusLabel = forceClosed
    ? 'Force Closed'
    : holiday
      ? 'Holiday'
      : schoolOpen
        ? 'Open Now'
        : operatingDay
          ? 'After Hours'
          : 'Closed'

  return (
    <div className="app-shell" data-theme="dark">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">M</div>
          <div>
            <strong>MWS</strong>
            <span>Smart Building</span>
          </div>
        </div>

        <nav className="nav" aria-label="Primary navigation">
          {navItems.map((item, index) => (
            <button key={item} className={`nav-item ${index === 0 ? 'active' : ''}`} type="button">
              <span className="nav-dot" aria-hidden="true" />
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{userName.slice(0, 1).toUpperCase()}</div>
          <div>
            <strong>{userName}</strong>
            <span>{hass.user?.is_admin ? 'Administrator' : 'Home Assistant'}</span>
          </div>
          <span className="online-dot" aria-label="Online" />
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="eyebrow">MWS SMART BUILDING</p>
            <h1>{greeting}</h1>
            <p className="subtle">{scheduleStatus} · closes {closeTime === 'Closed' ? '—' : closeTime}</p>
          </div>

          <div className="topbar-actions">
            <div className="weather-pill">
              <span className="weather-icon" aria-hidden="true">☁</span>
              <div>
                <strong>{weatherTemperature}°C</strong>
                <span>{formatWeatherState(weatherState)} · {weatherHumidity}% RH</span>
              </div>
            </div>
            <div className="connection-pill">
              <span className="online-dot" />
              {isMock ? 'Local preview' : 'Home Assistant live'}
            </div>
          </div>
        </header>

        <section className="overview-grid" aria-label="Building overview">
          <article className="panel status-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">BUILDING STATUS</p>
                <h2 className="status-ok">{schoolStatusLabel}</h2>
                <p className="subtle">{entityAttribute(hass, entities.school.operatingDay, 'reason', scheduleStatus)}</p>
              </div>
              <div className="building-illustration" aria-hidden="true"><span /><span /><span /></div>
            </div>

            <div className="stats-row">
              <div className="stat"><strong>{activeRooms}/2</strong><span>Active rooms</span></div>
              <div className="stat"><strong>{activeLamps}/3</strong><span>Lamps on</span></div>
              <div className="stat"><strong className={activeOvertime ? 'warning-text' : ''}>{activeOvertime}</strong><span>Overtime</span></div>
              <div className="stat"><strong>{automationsHealthy}/2</strong><span>Automation healthy</span></div>
            </div>
          </article>

          <article className="panel schedule-panel">
            <div className="panel-title-row">
              <p className="eyebrow">TODAY'S SCHEDULE</p>
              <span className={`badge ${schoolOpen ? 'success' : ''}`}>{scheduleStatus}</span>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>Regular Hours</strong><span>06:00 – {closeTime}</span></div>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>IT Room</strong><span>{itMode}{itOvertime ? ` · until ${formatTime(itOvertimeEnd)}` : ''}</span></div>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>Makerspace</strong><span>{makerspaceMode}{makerspaceOvertime ? ` · until ${formatTime(makerspaceOvertimeEnd)}` : ''}</span></div>
            </div>
          </article>

          <article className="panel energy-panel">
            <div className="panel-title-row">
              <p className="eyebrow">AUTOMATION STATUS</p>
              <span className="badge">Live</span>
            </div>
            <div className="automation-summary">
              <div className="automation-line"><span>IT Room</span><strong>{itAutomation}</strong></div>
              <div className="automation-line"><span>Makerspace</span><strong>{makerspaceAutomation}</strong></div>
              <div className="automation-line"><span>Natural light</span><strong>{makerspaceLight}</strong></div>
              <div className="automation-line"><span>IT occupancy</span><strong>{itOccupied ? 'Occupied' : 'Vacant'}</strong></div>
            </div>
          </article>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <div><p className="eyebrow">BUILDING</p><h2>Rooms Overview</h2></div>
          </div>

          <div className="room-grid backend-room-grid">
            <article className="room-card">
              <div className="room-title-row"><div className="room-icon" aria-hidden="true">▦</div><strong>IT Room</strong></div>
              <div className="room-metrics backend-metrics">
                <div><strong>{itOccupied ? 'Occupied' : 'Vacant'}</strong><span>Occupancy</span></div>
                <div><strong>{yesNo(itLamp)}</strong><span>Lighting</span></div>
                <div><strong>{yesNo(itAc)}</strong><span>AC expected</span></div>
                <div><strong>{itLightCondition}</strong><span>Light condition</span></div>
              </div>
              <div className={`occupancy ${itAutomation === 'Disabled' ? '' : 'green'}`}><span className="occupancy-dot" />{itMode} · {itAutomation}</div>
            </article>

            <article className="room-card">
              <div className="room-title-row"><div className="room-icon" aria-hidden="true">▦</div><strong>Makerspace</strong></div>
              <div className="room-metrics backend-metrics">
                <div><strong>{makerspaceLight}</strong><span>Natural light</span></div>
                <div><strong>{yesNo(makerspaceLeft)}</strong><span>Left lamp</span></div>
                <div><strong>{yesNo(makerspaceRight)}</strong><span>Right lamp</span></div>
                <div><strong>{makerspaceOvertime ? formatTime(makerspaceOvertimeEnd) : 'Off'}</strong><span>Overtime</span></div>
              </div>
              <div className={`occupancy ${makerspaceAutomation === 'Disabled' ? '' : 'green'}`}><span className="occupancy-dot" />{makerspaceMode} · {makerspaceAutomation}</div>
            </article>
          </div>
        </section>

        <section className="lower-grid">
          <article className="panel alerts-panel">
            <div className="panel-title-row"><div><p className="eyebrow">LATEST AUTOMATION DECISIONS</p><h3>Backend diagnostics</h3></div></div>
            <div className="alert-row info"><span>i</span><div><strong>IT Room</strong><small>{itLastDecision}</small></div></div>
            <div className="alert-row info"><span>i</span><div><strong>Makerspace</strong><small>{makerspaceLastDecision}</small></div></div>
            {forceClosed && <div className="alert-row danger"><span>!</span><div><strong>School Force Closed</strong><small>Administrator override is active.</small></div></div>}
            {holiday && <div className="alert-row warning"><span>!</span><div><strong>School Holiday</strong><small>Holiday calendar is currently active.</small></div></div>}
          </article>

          <article className="panel health-panel">
            <p className="eyebrow">BACKEND SUMMARY</p>
            <div className="health-content">
              <div className="health-ring"><strong>{automationsHealthy}/2</strong><span>Automation</span></div>
              <ul>
                <li><span className="online-dot" /> IT Room <b>{itAutomation}</b></li>
                <li><span className="online-dot" /> Makerspace <b>{makerspaceAutomation}</b></li>
                <li><span className="online-dot" /> Schedule <b>{scheduleStatus}</b></li>
              </ul>
            </div>
          </article>
        </section>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {mobileNavItems.map((item, index) => (
          <button key={item} type="button" className={`mobile-nav-item ${index === 0 ? 'active' : ''}`}>
            <span className="mobile-nav-icon" aria-hidden="true">{index === 0 ? '⌂' : index === 1 ? '▦' : index === 2 ? '!' : '•••'}</span>
            <span>{item}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

export default App
