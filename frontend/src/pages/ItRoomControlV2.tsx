import { useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { TimePickerDialog } from '../components/TimePickerDialog'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import { setInputDatetime, toggleInputBoolean } from '../ha/services'
import '../styles/it-room-control-v2.css'

type BusyControl = 'lighting' | 'overtime' | 'manualHold' | null

type MetricProps = {
  icon: string
  label: string
  value: string
  note: string
  tone?: 'success' | 'info' | 'warning' | 'neutral'
}

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']

function formatTime(value: string, fallback = '—') {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value.toLowerCase())) return fallback
  const match = value.match(/(\d{1,2}):(\d{2})/)
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : value
}

function formatChanged(value?: string) {
  if (!value) return 'No timestamp'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No timestamp'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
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

function MetricCard({ icon, label, value, note, tone = 'neutral' }: MetricProps) {
  return (
    <article className={`rcv2-metric is-${tone}`}>
      <span className="rcv2-metric-icon"><MwsIcon name={icon} size={21} /></span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </article>
  )
}

function DeviceRow({
  icon,
  label,
  value,
  tone = 'neutral',
  onClick,
}: {
  icon: string
  label: string
  value: string
  tone?: 'success' | 'info' | 'warning' | 'neutral'
  onClick?: () => void
}) {
  const content = (
    <>
      <span className={`rcv2-device-icon is-${tone}`}><MwsIcon name={icon} size={18} /></span>
      <span className="rcv2-device-copy"><strong>{label}</strong><small>{value}</small></span>
      {onClick && <MwsIcon name="chevronRight" size={15} />}
    </>
  )

  if (onClick) {
    return <button className="rcv2-device-row" type="button" onClick={onClick}>{content}</button>
  }

  return <div className="rcv2-device-row">{content}</div>
}

export default function ItRoomControlV2({ onBack }: { onBack: () => void }) {
  const { hass, isMock } = useHass()
  const [busy, setBusy] = useState<BusyControl>(null)
  const [overtimePickerOpen, setOvertimePickerOpen] = useState(false)
  const [previewLamp, setPreviewLamp] = useState<boolean | null>(null)
  const [previewOvertime, setPreviewOvertime] = useState<boolean | null>(null)
  const [previewManualHold, setPreviewManualHold] = useState<boolean | null>(null)
  const [previewOvertimeEnd, setPreviewOvertimeEnd] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const mode = forceClosed ? 'Closed' : entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const automation = forceClosed ? 'Closed Lock' : entityState(hass, entities.itRoom.automationStatus, 'Active')
  const healthy = healthyAutomationStates.includes(automation)

  const occupancyAvailable = Boolean(hass.states[entities.itRoom.occupancy])
  const occupied = isOn(hass, entities.itRoom.occupancy)
  const lampAvailable = Boolean(hass.states[entities.itRoom.lampLeft])
  const lampBase = isOn(hass, entities.itRoom.lampLeft)
  const lampOn = previewLamp ?? lampBase
  const acExpected = isOn(hass, entities.itRoom.acExpected)
  const overtimeBase = isOn(hass, entities.itRoom.overtimeEnabled)
  const overtime = previewOvertime ?? overtimeBase
  const overtimeEndBase = formatTime(entityState(hass, entities.itRoom.overtimeEnd, '18:00:00'), '18:00')
  const overtimeEnd = previewOvertimeEnd ?? overtimeEndBase
  const manualHoldBase = isOn(hass, entities.itRoom.manualHold)
  const manualHold = previewManualHold ?? manualHoldBase
  const lightCondition = entityState(hass, entities.itRoom.lightCondition, 'Unknown')
  const lastDecision = entityState(hass, entities.itRoom.lastDecision, 'No decision recorded')
  const decisionReason = entityState(hass, entities.itRoom.decisionReason, 'No decision reason available')

  const activity = useMemo(() => [
    {
      icon: 'automation',
      title: 'Automation status',
      detail: automation,
      time: formatChanged(hass.states[entities.itRoom.automationStatus]?.last_changed),
    },
    {
      icon: 'occupancy',
      title: 'Occupancy sensor',
      detail: occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable',
      time: formatChanged(hass.states[entities.itRoom.occupancy]?.last_changed),
    },
    {
      icon: 'light',
      title: 'Lighting',
      detail: lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable',
      time: formatChanged(hass.states[entities.itRoom.lampLeft]?.last_changed),
    },
    {
      icon: 'overtime',
      title: 'Overtime',
      detail: overtime ? `Until ${overtimeEnd}` : 'Off',
      time: formatChanged(hass.states[entities.itRoom.overtimeEnabled]?.last_changed),
    },
  ], [automation, hass.states, lampAvailable, lampOn, occupied, occupancyAvailable, overtime, overtimeEnd])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  const toggleLight = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewLamp(!lampOn)
      notify(`Lighting ${lampOn ? 'off' : 'on'} in local preview`)
      return
    }

    setBusy('lighting')
    try {
      await hass.callService('switch', 'toggle', undefined, { entity_id: entities.itRoom.lampLeft })
      notify('Lighting command sent')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle IT Room lighting', error)
      notify('Could not update lighting')
    } finally {
      setBusy(null)
    }
  }

  const toggleOvertime = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewOvertime(!overtime)
      notify(`Overtime ${overtime ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setBusy('overtime')
    try {
      await toggleInputBoolean(hass, entities.itRoom.overtimeEnabled)
      notify('Overtime updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle IT Room overtime', error)
      notify('Could not update overtime')
    } finally {
      setBusy(null)
    }
  }

  const toggleManualHoldControl = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewManualHold(!manualHold)
      notify(`Manual Hold ${manualHold ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setBusy('manualHold')
    try {
      await toggleInputBoolean(hass, entities.itRoom.manualHold)
      notify('Manual Hold updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle IT Room manual hold', error)
      notify('Could not update Manual Hold')
    } finally {
      setBusy(null)
    }
  }

  const setOvertimeEnd = async (value: string) => {
    if (isMock) {
      setPreviewOvertimeEnd(value)
      setOvertimePickerOpen(false)
      notify('Overtime end updated in local preview')
      return
    }

    try {
      await setInputDatetime(hass, entities.itRoom.overtimeEnd, value)
      setOvertimePickerOpen(false)
      notify('Overtime end updated')
    } catch (error) {
      console.error('[MWS V2] Failed to set IT Room overtime end', error)
      notify('Could not update overtime end')
      throw error
    }
  }

  return (
    <div className="rcv2-app">
      <main className="rcv2-shell">
        <header className="rcv2-header">
          <div className="rcv2-title-wrap">
            <button className="rcv2-back" type="button" onClick={onBack} aria-label="Back to Building Control">
              <MwsIcon name="arrow" size={18} />
            </button>
            <span className="rcv2-room-icon"><MwsIcon name="itRoom" size={27} /></span>
            <div>
              <span className="rcv2-kicker">ROOM CONTROL · NOC / ADMIN</span>
              <h1>IT Room</h1>
              <div className="rcv2-status-line">
                <span className={healthy ? 'is-success' : 'is-warning'}>● {healthy ? 'Normal' : 'Needs Attention'}</span>
                <span>Automation {automation}</span>
                <span>{mode}</span>
              </div>
            </div>
          </div>

          <button className="rcv2-more-info" type="button" onClick={() => openHaMoreInfo(entities.itRoom.operatingMode)}>
            <MwsIcon name="diagnostics" size={17} /> HA Details
          </button>
        </header>

        {forceClosed && (
          <div className="rcv2-force-banner">
            <MwsIcon name="shield" size={19} />
            <div><strong>Building Force Closed</strong><span>Room controls that could reopen operation are temporarily locked.</span></div>
          </div>
        )}

        <section className="rcv2-metrics" aria-label="IT Room overview">
          <MetricCard icon="occupancy" label="Occupancy" value={occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable'} note="Motion / presence" tone={occupancyAvailable ? 'success' : 'warning'} />
          <MetricCard icon="light" label="Lighting" value={lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable'} note={lightCondition} tone={lampOn ? 'info' : 'neutral'} />
          <MetricCard icon="snow" label="Air Conditioner" value={acExpected ? 'Expected On' : 'Expected Off'} note="Automation expectation" tone={acExpected ? 'info' : 'neutral'} />
          <MetricCard icon="overtime" label="Overtime" value={overtime ? overtimeEnd : 'Off'} note={overtime ? 'Active until' : 'No active overtime'} tone={overtime ? 'warning' : 'neutral'} />
          <MetricCard icon="automation" label="Automation" value={automation} note="Room controller" tone={healthy ? 'success' : 'warning'} />
          <MetricCard icon="shield" label="Manual Hold" value={manualHold ? 'On' : 'Off'} note="Operator override" tone={manualHold ? 'warning' : 'neutral'} />
        </section>

        <section className="rcv2-content-grid">
          <article className="rcv2-panel rcv2-devices">
            <div className="rcv2-panel-head"><div><span>DEVICE STATUS</span><small>Live Home Assistant entities</small></div></div>
            <div className="rcv2-device-list">
              <DeviceRow icon="light" label="Lighting" value={lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable'} tone={lampOn ? 'info' : 'neutral'} onClick={() => openHaMoreInfo(entities.itRoom.lampLeft)} />
              <DeviceRow icon="occupancy" label="Occupancy Sensor" value={occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable'} tone={occupancyAvailable ? 'success' : 'warning'} onClick={() => openHaMoreInfo(entities.itRoom.occupancy)} />
              <DeviceRow icon="snow" label="AC Expected State" value={acExpected ? 'On' : 'Off'} tone={acExpected ? 'info' : 'neutral'} onClick={() => openHaMoreInfo(entities.itRoom.acExpected)} />
              <DeviceRow icon="overtime" label="Overtime" value={overtime ? `Until ${overtimeEnd}` : 'Off'} tone={overtime ? 'warning' : 'neutral'} onClick={() => openHaMoreInfo(entities.itRoom.overtimeEnabled)} />
              <DeviceRow icon="shield" label="Manual Hold" value={manualHold ? 'On' : 'Off'} tone={manualHold ? 'warning' : 'neutral'} onClick={() => openHaMoreInfo(entities.itRoom.manualHold)} />
            </div>
          </article>

          <article className="rcv2-panel rcv2-automation-panel">
            <div className="rcv2-panel-head"><div><span>AUTOMATION</span><small>Current room decision state</small></div></div>
            <div className="rcv2-automation-summary">
              <div><span>Operating Mode</span><strong>{mode}</strong></div>
              <div><span>Automation Status</span><strong className={healthy ? 'is-success' : 'is-warning'}>{automation}</strong></div>
              <div><span>Last Decision</span><strong>{lastDecision}</strong></div>
              <div className="is-wide"><span>Decision Reason</span><p>{decisionReason}</p></div>
            </div>
          </article>

          <article className="rcv2-panel rcv2-activity-panel">
            <div className="rcv2-panel-head"><div><span>RECENT STATE CHANGES</span><small>Latest timestamps from Home Assistant</small></div></div>
            <div className="rcv2-activity-list">
              {activity.map((item) => (
                <div className="rcv2-activity-row" key={item.title}>
                  <span className="rcv2-activity-icon"><MwsIcon name={item.icon} size={17} /></span>
                  <div><strong>{item.title}</strong><small>{item.detail}</small></div>
                  <time>{item.time}</time>
                </div>
              ))}
            </div>
          </article>

          <article className="rcv2-panel rcv2-controls-panel">
            <div className="rcv2-panel-head"><div><span>QUICK CONTROLS</span><small>Admin room actions</small></div></div>
            <div className="rcv2-control-list">
              <button className={`rcv2-control-button ${lampOn ? 'is-on' : ''}`} type="button" disabled={Boolean(busy) || forceClosed || !lampAvailable} onClick={toggleLight}>
                <span><MwsIcon name="light" size={20} /></span><div><strong>Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : lampOn ? 'Turn room light off' : 'Turn room light on'}</small></div><b>{busy === 'lighting' ? '…' : lampOn ? 'ON' : 'OFF'}</b>
              </button>

              <button className={`rcv2-control-button ${overtime ? 'is-warning' : ''}`} type="button" disabled={Boolean(busy) || forceClosed} onClick={toggleOvertime}>
                <span><MwsIcon name="overtime" size={20} /></span><div><strong>Overtime</strong><small>{forceClosed ? 'Unavailable while Force Closed' : overtime ? `Active until ${overtimeEnd}` : 'Enable extended room operation'}</small></div><b>{busy === 'overtime' ? '…' : overtime ? 'ON' : 'OFF'}</b>
              </button>

              {overtime && !forceClosed && (
                <button className="rcv2-control-button is-time" type="button" onClick={() => setOvertimePickerOpen(true)}>
                  <span><MwsIcon name="clock" size={20} /></span><div><strong>Overtime End</strong><small>Change extended operation end time</small></div><b>{overtimeEnd}</b>
                </button>
              )}

              <button className={`rcv2-control-button ${manualHold ? 'is-warning' : ''}`} type="button" disabled={Boolean(busy) || forceClosed} onClick={toggleManualHoldControl}>
                <span><MwsIcon name="shield" size={20} /></span><div><strong>Manual Hold</strong><small>{forceClosed ? 'Unavailable while Force Closed' : manualHold ? 'Operator override is active' : 'Keep room under normal automation'}</small></div><b>{busy === 'manualHold' ? '…' : manualHold ? 'ON' : 'OFF'}</b>
              </button>
            </div>
          </article>
        </section>
      </main>

      {notice && <div className="rcv2-toast" role="status">{notice}</div>}

      {overtimePickerOpen && (
        <TimePickerDialog
          title="IT Room Overtime End"
          subtitle="Select when extended room operation should stop"
          value={overtimeEnd}
          tone="gold"
          onCancel={() => setOvertimePickerOpen(false)}
          onConfirm={setOvertimeEnd}
        />
      )}
    </div>
  )
}
