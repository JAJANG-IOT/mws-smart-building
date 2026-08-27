import { useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import '../styles/v2-room-user.css'

type RoomKind = 'it-room' | 'makerspace'
type BusyControl = 'light' | 'left' | 'right' | null

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']

function formatTime(value: string, fallback = '—') {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value.toLowerCase())) return fallback
  const match = value.match(/(\d{1,2}):(\d{2})/)
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : value
}

function ToggleRow({
  icon,
  label,
  note,
  on,
  disabled,
  busy,
  onClick,
}: {
  icon: string
  label: string
  note: string
  on: boolean
  disabled?: boolean
  busy?: boolean
  onClick: () => void
}) {
  return (
    <button
      className={`ruv2-control-row ${on ? 'is-on' : ''}`}
      type="button"
      disabled={disabled}
      onClick={onClick}
    >
      <span className="ruv2-control-icon"><MwsIcon name={icon} size={20} /></span>
      <span className="ruv2-control-copy"><strong>{label}</strong><small>{note}</small></span>
      <span className={`ruv2-switch ${on ? 'is-on' : ''}`} aria-hidden="true"><i /></span>
      {busy && <span className="ruv2-busy">…</span>}
    </button>
  )
}

function StatusPill({ icon, label, value, tone = 'neutral' }: { icon: string; label: string; value: string; tone?: 'success' | 'info' | 'warning' | 'neutral' }) {
  return (
    <div className={`ruv2-status-pill is-${tone}`}>
      <span><MwsIcon name={icon} size={17} /></span>
      <div><small>{label}</small><strong>{value}</strong></div>
    </div>
  )
}

function OvertimeRequestDialog({
  roomName,
  currentClose,
  onClose,
  onSubmit,
}: {
  roomName: string
  currentClose: string
  onClose: () => void
  onSubmit: (endTime: string, reason: string) => void
}) {
  const [endTime, setEndTime] = useState('18:00')
  const [reason, setReason] = useState('Lesson / activity extension')

  return (
    <div className="ruv2-dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <section className="ruv2-dialog" role="dialog" aria-modal="true" aria-label={`${roomName} overtime request`} onMouseDown={(event) => event.stopPropagation()}>
        <header>
          <span className="ruv2-dialog-icon"><MwsIcon name="overtime" size={21} /></span>
          <div><span>ROOM REQUEST</span><h2>Request Overtime</h2><small>{roomName}</small></div>
          <button type="button" aria-label="Close request" onClick={onClose}><MwsIcon name="close" size={19} /></button>
        </header>

        <div className="ruv2-dialog-body">
          <div className="ruv2-request-summary">
            <span>Normal availability</span>
            <strong>Until {currentClose}</strong>
          </div>

          <label className="ruv2-field">
            <span>Need room until</span>
            <input type="time" value={endTime} step={300} onChange={(event) => setEndTime(event.target.value)} />
          </label>

          <label className="ruv2-field">
            <span>Reason</span>
            <select value={reason} onChange={(event) => setReason(event.target.value)}>
              <option>Lesson / activity extension</option>
              <option>Robotics Club</option>
              <option>Meeting</option>
              <option>Maintenance</option>
              <option>Other</option>
            </select>
          </label>

          <div className="ruv2-request-note">
            <MwsIcon name="shield" size={16} />
            <span>This sends a room-use request. It does not expose NOC safety or automation controls.</span>
          </div>
        </div>

        <footer>
          <button type="button" onClick={onClose}>Cancel</button>
          <button className="is-primary" type="button" onClick={() => onSubmit(endTime, reason)}>
            <MwsIcon name="check" size={16} /> Send Request
          </button>
        </footer>
      </section>
    </div>
  )
}

export default function RoomUserDashboardV2({ room }: { room: RoomKind }) {
  const { hass, isMock } = useHass()
  const [busy, setBusy] = useState<BusyControl>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [previewItLight, setPreviewItLight] = useState<boolean | null>(null)
  const [previewLeft, setPreviewLeft] = useState<boolean | null>(null)
  const [previewRight, setPreviewRight] = useState<boolean | null>(null)

  const isItRoom = room === 'it-room'
  const roomName = isItRoom ? 'IT Room' : 'Makerspace'
  const roomIcon = isItRoom ? 'itRoom' : 'makerspace'

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)
  const schoolOpen = isOn(hass, entities.school.regularHoursOpen) && !forceClosed
  const closeTime = formatTime(entityState(hass, entities.school.closeTime, '16:00'), '16:00')
  const scheduleStatus = forceClosed ? 'Force Closed' : holiday ? 'Holiday' : entityState(hass, entities.school.scheduleStatus, 'School Day')

  const operatingMode = entityState(hass, isItRoom ? entities.itRoom.operatingMode : entities.makerspace.operatingMode, 'School Hours')
  const automation = entityState(hass, isItRoom ? entities.itRoom.automationStatus : entities.makerspace.automationStatus, 'Active')
  const healthy = healthyAutomationStates.includes(automation)
  const roomReady = schoolOpen && healthy && !forceClosed

  const itOccupancyAvailable = Boolean(hass.states[entities.itRoom.occupancy])
  const occupied = isOn(hass, entities.itRoom.occupancy)
  const itLightBase = isOn(hass, entities.itRoom.lampLeft)
  const itLight = previewItLight ?? itLightBase
  const acExpected = isOn(hass, entities.itRoom.acExpected)

  const leftBase = isOn(hass, entities.makerspace.lampLeft)
  const rightBase = isOn(hass, entities.makerspace.lampRight)
  const leftOn = previewLeft ?? leftBase
  const rightOn = previewRight ?? rightBase
  const naturalLight = entityState(hass, entities.makerspace.lightCondition, 'Bright')

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  const toggleSwitch = async (key: BusyControl, entityId: string, current: boolean, preview: (value: boolean) => void) => {
    if (busy || forceClosed) return

    if (isMock) {
      preview(!current)
      notify(`${roomName} control updated in local preview`)
      return
    }

    setBusy(key)
    try {
      await hass.callService('switch', 'toggle', undefined, { entity_id: entityId })
      notify('Room control updated')
    } catch (error) {
      console.error('[MWS V2] Room User control failed', error)
      notify('Could not update room control')
    } finally {
      setBusy(null)
    }
  }

  const submitOvertime = (endTime: string, reason: string) => {
    setRequestOpen(false)
    if (isMock) {
      notify(`Overtime request sent until ${endTime} · ${reason}`)
      return
    }

    window.dispatchEvent(new CustomEvent('mws-room-overtime-request', {
      detail: { room: roomName, endTime, reason },
    }))
    notify('Overtime request sent')
  }

  const roomSummary = useMemo(() => {
    if (forceClosed) return 'Building safety override is active'
    if (holiday) return 'School holiday schedule is active'
    if (!healthy) return 'Room automation needs attention'
    if (!schoolOpen) return 'Room is outside normal operating hours'
    return 'Room is ready for scheduled use'
  }, [forceClosed, healthy, holiday, schoolOpen])

  return (
    <div className="ruv2-app">
      <main className="ruv2-shell">
        <header className="ruv2-header">
          <div className="ruv2-title">
            <span className="ruv2-room-icon"><MwsIcon name={roomIcon} size={25} /></span>
            <div><span>ROOM USER · TEACHER / STAFF</span><h1>{roomName}</h1></div>
          </div>
          {isMock && <span className="ruv2-preview-chip">Local Preview</span>}
        </header>

        <section className={`ruv2-hero ${roomReady ? 'is-ready' : forceClosed ? 'is-closed' : 'is-neutral'}`}>
          <div className="ruv2-hero-status">
            <span className="ruv2-hero-icon"><MwsIcon name={roomReady ? 'check' : forceClosed ? 'power' : 'shield'} size={27} /></span>
            <div><small>{roomReady ? 'ROOM IS READY' : forceClosed ? 'ROOM CLOSED' : 'ROOM STATUS'}</small><h2>{roomReady ? 'Ready to use' : forceClosed ? 'Temporarily unavailable' : scheduleStatus}</h2><p>{roomSummary}</p></div>
          </div>
          <div className="ruv2-availability">
            <span>Today</span>
            <strong>{schoolOpen ? `Available until ${closeTime}` : 'Not currently available'}</strong>
          </div>
        </section>

        <section className="ruv2-status-grid" aria-label={`${roomName} room status`}>
          {isItRoom ? (
            <>
              <StatusPill icon="occupancy" label="Occupancy" value={itOccupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable'} tone={itOccupancyAvailable ? 'success' : 'warning'} />
              <StatusPill icon="light" label="Lighting" value={itLight ? 'On' : 'Off'} tone={itLight ? 'info' : 'neutral'} />
              <StatusPill icon="snow" label="Air Conditioner" value={acExpected ? 'Auto · On' : 'Auto · Off'} tone={acExpected ? 'info' : 'neutral'} />
              <StatusPill icon="schedule" label="Room Mode" value={operatingMode} tone="success" />
            </>
          ) : (
            <>
              <StatusPill icon="light" label="Left Lighting" value={leftOn ? 'On' : 'Off'} tone={leftOn ? 'info' : 'neutral'} />
              <StatusPill icon="light" label="Right Lighting" value={rightOn ? 'On' : 'Off'} tone={rightOn ? 'info' : 'neutral'} />
              <StatusPill icon="weather" label="Natural Light" value={naturalLight} tone="success" />
              <StatusPill icon="schedule" label="Room Mode" value={operatingMode} tone="success" />
            </>
          )}
        </section>

        <section className="ruv2-main-grid">
          <article className="ruv2-panel ruv2-controls">
            <div className="ruv2-panel-head"><div><span>QUICK CONTROLS</span><small>Only room controls available to you</small></div></div>
            <div className="ruv2-control-list">
              {isItRoom ? (
                <>
                  <ToggleRow
                    icon="light"
                    label="Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : itLight ? 'Tap to turn room light off' : 'Tap to turn room light on'}
                    on={itLight}
                    disabled={forceClosed || Boolean(busy)}
                    busy={busy === 'light'}
                    onClick={() => toggleSwitch('light', entities.itRoom.lampLeft, itLight, setPreviewItLight)}
                  />
                  <div className="ruv2-readonly-row">
                    <span><MwsIcon name="snow" size={20} /></span>
                    <div><strong>Air Conditioner</strong><small>Managed automatically by the room controller</small></div>
                    <b>{acExpected ? 'AUTO ON' : 'AUTO OFF'}</b>
                  </div>
                </>
              ) : (
                <>
                  <ToggleRow
                    icon="light"
                    label="Left Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : leftOn ? 'Tap to turn left lighting off' : 'Tap to turn left lighting on'}
                    on={leftOn}
                    disabled={forceClosed || Boolean(busy)}
                    busy={busy === 'left'}
                    onClick={() => toggleSwitch('left', entities.makerspace.lampLeft, leftOn, setPreviewLeft)}
                  />
                  <ToggleRow
                    icon="light"
                    label="Right Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : rightOn ? 'Tap to turn right lighting off' : 'Tap to turn right lighting on'}
                    on={rightOn}
                    disabled={forceClosed || Boolean(busy)}
                    busy={busy === 'right'}
                    onClick={() => toggleSwitch('right', entities.makerspace.lampRight, rightOn, setPreviewRight)}
                  />
                </>
              )}
            </div>
          </article>

          <article className="ruv2-panel ruv2-schedule-panel">
            <div className="ruv2-panel-head"><div><span>TODAY&apos;S SCHEDULE</span><small>Your room availability</small></div></div>
            <div className="ruv2-schedule-card">
              <div><span>Building status</span><strong>{forceClosed ? 'Force Closed' : schoolOpen ? 'Open Now' : 'Closed'}</strong></div>
              <div><span>Available until</span><strong>{schoolOpen ? closeTime : '—'}</strong></div>
              <div><span>Room mode</span><strong>{operatingMode}</strong></div>
            </div>
            <button className="ruv2-overtime-button" type="button" disabled={forceClosed || holiday} onClick={() => setRequestOpen(true)}>
              <MwsIcon name="overtime" size={19} />
              <span><strong>Request Overtime</strong><small>Ask to keep the room available beyond normal hours</small></span>
              <MwsIcon name="chevronRight" size={16} />
            </button>
          </article>
        </section>

        <section className="ruv2-policy-note">
          <MwsIcon name="shield" size={18} />
          <div><strong>Protected room controls</strong><span>Building-wide safety actions, automation diagnostics and NOC settings are intentionally hidden from this view.</span></div>
        </section>
      </main>

      {notice && <div className="ruv2-toast" role="status">{notice}</div>}
      {requestOpen && <OvertimeRequestDialog roomName={roomName} currentClose={closeTime} onClose={() => setRequestOpen(false)} onSubmit={submitOvertime} />}
    </div>
  )
}
