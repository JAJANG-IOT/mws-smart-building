import { entities } from './ha/entities'
import { useHass } from './ha/HassContext'
import { entityAttribute, entityState, formatWeatherState, isOn } from './ha/selectors'

const roomPresentation = [
  { name: 'IT Room', temperature: '22.4°C', humidity: '52%' },
  { name: 'Makerspace', temperature: '26.1°C', humidity: '48%' },
  { name: 'Classroom 1', temperature: '25.7°C', humidity: '56%' },
  { name: 'Classroom 2', temperature: '24.8°C', humidity: '50%' },
]

const navItems = ['Overview', 'Building Control', 'IT Room', 'Makerspace', 'Schedules', 'Alerts']
const mobileNavItems = ['Overview', 'Rooms', 'Alerts', 'More']

function App() {
  const { hass, isMock } = useHass()

  const userName = hass.user?.name || 'Home Assistant User'
  const weatherState = entityState(hass, entities.weather.building, 'partlycloudy')
  const weatherTemperature = entityAttribute<number>(hass, entities.weather.building, 'temperature', 29)
  const schoolOpen = isOn(hass, entities.school.regularHoursOpen)
  const scheduleStatus = entityState(hass, entities.school.scheduleStatus, 'School Day')
  const closeTime = entityState(hass, entities.school.closeTime, '16:00')

  const itOccupied = isOn(hass, entities.itRoom.occupancy)
  const itMode = entityState(hass, entities.itRoom.operatingMode, 'Unknown')
  const makerspaceMode = entityState(hass, entities.makerspace.operatingMode, 'Unknown')

  const rooms = roomPresentation.map((room) => {
    if (room.name === 'IT Room') {
      return {
        ...room,
        state: itOccupied ? 'Occupied' : 'Empty',
        tone: itOccupied ? 'green' : 'muted',
        detail: itMode,
      }
    }

    if (room.name === 'Makerspace') {
      const active = ['School Hours', 'Overtime'].includes(makerspaceMode)
      return {
        ...room,
        state: active ? 'Active' : 'Idle',
        tone: active ? 'green' : 'muted',
        detail: makerspaceMode,
      }
    }

    return { ...room, state: 'Occupied', tone: 'green', detail: 'Preview data' }
  })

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
            <h1>Good Morning</h1>
            <p className="subtle">Building systems are operating normally.</p>
          </div>

          <div className="topbar-actions">
            <div className="weather-pill">
              <span className="weather-icon" aria-hidden="true">☁</span>
              <div>
                <strong>{weatherTemperature}°C</strong>
                <span>{formatWeatherState(weatherState)}</span>
              </div>
            </div>
            <div className="connection-pill">
              <span className="online-dot" />
              {isMock ? 'Local preview' : 'Home Assistant'}
            </div>
          </div>
        </header>

        <section className="overview-grid" aria-label="Building overview">
          <article className="panel status-panel">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">BUILDING STATUS</p>
                <h2 className="status-ok">{schoolOpen ? 'Normal' : 'Closed'}</h2>
                <p className="subtle">
                  {schoolOpen ? 'All monitored systems are operating normally.' : `Schedule status: ${scheduleStatus}.`}
                </p>
              </div>
              <div className="building-illustration" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>

            <div className="stats-row">
              <div className="stat"><strong>12</strong><span>Active rooms</span></div>
              <div className="stat"><strong>156</strong><span>Occupancy</span></div>
              <div className="stat"><strong className="warning-text">3</strong><span>Alerts</span></div>
              <div className="stat"><strong>98%</strong><span>System health</span></div>
            </div>
          </article>

          <article className="panel schedule-panel">
            <div className="panel-title-row">
              <p className="eyebrow">TODAY'S SCHEDULE</p>
              <span className={`badge ${schoolOpen ? 'success' : ''}`}>{schoolOpen ? 'Active' : scheduleStatus}</span>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>School Hours</strong><span>07:30 – {closeTime}</span></div>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>IT Room Mode</strong><span>{itMode}</span></div>
            </div>
            <div className="schedule-item">
              <div className="schedule-icon" aria-hidden="true">◷</div>
              <div><strong>Makerspace Mode</strong><span>{makerspaceMode}</span></div>
            </div>
          </article>

          <article className="panel energy-panel">
            <div className="panel-title-row">
              <p className="eyebrow">ENERGY USAGE</p>
              <span className="badge">Today</span>
            </div>
            <div className="energy-value">248.7 <span>kWh</span></div>
            <p className="energy-delta">↓ 12% vs yesterday</p>
            <div className="energy-chart" aria-hidden="true">
              <svg viewBox="0 0 320 90" preserveAspectRatio="none">
                <polyline points="0,70 28,61 55,25 82,54 110,45 138,58 165,34 192,43 220,26 248,57 276,47 320,39" />
              </svg>
            </div>
          </article>
        </section>

        <section className="section-block">
          <div className="section-heading">
            <div>
              <p className="eyebrow">BUILDING</p>
              <h2>Rooms Overview</h2>
            </div>
            <button className="secondary-button" type="button">View all rooms</button>
          </div>

          <div className="room-grid">
            {rooms.map((room) => (
              <article className="room-card" key={room.name}>
                <div className="room-title-row">
                  <div className="room-icon" aria-hidden="true">▦</div>
                  <strong>{room.name}</strong>
                  <button type="button" className="icon-button" aria-label={`More options for ${room.name}`}>•••</button>
                </div>
                <div className="room-metrics">
                  <div><strong>{room.temperature}</strong><span>Temperature</span></div>
                  <div><strong>{room.humidity}</strong><span>Humidity</span></div>
                </div>
                <div className={`occupancy ${room.tone}`}>
                  <span className="occupancy-dot" />
                  {room.state} · {room.detail}
                </div>
                <div className="mini-chart" aria-hidden="true">
                  <svg viewBox="0 0 240 45" preserveAspectRatio="none">
                    <polyline points="0,30 22,24 46,27 68,13 92,23 116,19 140,33 164,25 188,28 214,12 240,21" />
                  </svg>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="lower-grid">
          <article className="panel alerts-panel">
            <div className="panel-title-row">
              <div>
                <p className="eyebrow">RECENT ALERTS</p>
                <h3>Needs attention</h3>
              </div>
              <button className="text-button" type="button">View all</button>
            </div>
            <div className="alert-row danger"><span>!</span><div><strong>IT Room · High temperature</strong><small>21:02 · Temperature is above 26°C</small></div></div>
            <div className="alert-row warning"><span>!</span><div><strong>Makerspace · Door open</strong><small>20:45 · Door has been open for 10 min</small></div></div>
            <div className="alert-row info"><span>i</span><div><strong>Classroom 2 · AC maintenance</strong><small>19:30 · Filter needs cleaning</small></div></div>
          </article>

          <article className="panel health-panel">
            <p className="eyebrow">BUILDING SUMMARY</p>
            <div className="health-content">
              <div className="health-ring"><strong>98%</strong><span>Health</span></div>
              <ul>
                <li><span className="online-dot" /> HVAC systems <b>12/12</b></li>
                <li><span className="online-dot" /> Lighting systems <b>18/18</b></li>
                <li><span className="online-dot" /> Security systems <b>8/8</b></li>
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
