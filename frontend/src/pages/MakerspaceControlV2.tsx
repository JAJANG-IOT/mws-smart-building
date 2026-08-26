import { useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { TimePickerDialog } from '../components/TimePickerDialog'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import { setInputDatetime, toggleInputBoolean } from '../ha/services'
import '../styles/it-room-control-v2.css'

type BusyControl = 'leftLight' | 'rightLight' | 'overtime' | 'observer' | 'automation' | null

type MetricProps = {
  icon: string
  label: string
  value: string
  note: string
  tone?: 'success' | 'info' | 'warning' | 'neutral'
}

const healthyAutomationStates = ['Active', 'Bright Grace', 'Closed Lock']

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

export default function MakerspaceControlV2({ onBack }: { onBack: () => void }) {
  const { hass, isMock } = useHass()
  const [busy, setBusy] = useState<BusyControl>(null)
  const [overtimePickerOpen, setOvertimePickerOpen] = useState(false)
  const [previewLeft, setPreviewLeft] = useState<boolean | null>(null)
  const [previewRight, setPreviewRight] = useState<boolean | null>(null)
  const [previewOvertime, setPreviewOvertime] = useState<boolean | null>(null)
  const [previewObserver, setPreviewObserver] = useState<boolean | null>(null)
  const [previewAutomation, setPreviewAutomation] = useState<boolean | null>(null)
  const [previewOvertimeEnd, setPreviewOvertimeEnd] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const mode = forceClosed ? 'Closed' : entityState(hass, entities.makerspace.operatingMode, 'School Hours')
  const automation = forceClosed ? 'Closed Lock' : entityState(hass, entities.makerspace.automationStatus, 'Active')
  const healthy = healthyAutomationStates.includes(automation)

  const leftAvailable = Boolean(hass.states[entities.makerspace.lampLeft])
  const rightAvailable = Boolean(hass.states[entities.makerspace.lampRight])
  const leftOn = previewLeft ?? isOn(hass, entities.makerspace.lampLeft)
  const rightOn = previewRight ?? isOn(hass, entities.makerspace.lampRight)
  const lightCondition = entityState(hass, entities.makerspace.lightCondition, 'Bright')
  const lightConditionTone: MetricProps['tone'] = lightCondition === 'Bright' ? 'success' : lightCondition === 'Dim' ? 'warning' : 'info'

  const overtimeBase = isOn(hass, entities.makerspace.overtimeEnabled)
  const overtime = previewOvertime ?? overtimeBase
  const overtimeEndBase = formatTime(entityState(hass, entities.makerspace.overtimeEnd, '18:00:00'), '18:00')
  const overtimeEnd = previewOvertimeEnd ?? overtimeEndBase

  const observerBase = isOn(hass, entities.makerspace.observerMode)
  const observer = previewObserver ?? observerBase
  const automationEntityAvailable = Boolean(hass.states[entities.makerspace.smartLampEnabled])
  const automationEnabledBase = automationEntityAvailable ? isOn(hass, entities.makerspace.smartLampEnabled) : true
  const automationEnabled = previewAutomation ?? automationEnabledBase

  const lastDecision = entityState(hass, entities.makerspace.lastDecision, 'No decision recorded')
  const decisionReason = entityState(hass, entities.makerspace.decisionReason, 'No decision reason available')

  const activity = useMemo(() => [
    {
      icon: 'automation',
      title: 'Automation status',
      detail: automation,
      time: formatChanged(hass.states[entities.makerspace.automationStatus]?.last_changed),
    },
    {
      icon: 'weather',
      title: 'Natural light',
      detail: lightCondition,
      time: formatChanged(hass.states[entities.makerspace.lightCondition]?.last_changed),
    },
    {
      icon: 'light',
      title: 'Left lighting',
      detail: leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable',
      time: formatChanged(hass.states[entities.makerspace.lampLeft]?.last_changed),
    },
    {
      icon: 'light',
      title: 'Right lighting',
      detail: rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable',
      time: formatChanged(hass.states[entities.makerspace.lampRight]?.last_changed),
    },
    {
      icon: 'overtime',
      title: 'Overtime',
      detail: overtime ? `Until ${overtimeEnd}` : 'Off',
      time: formatChanged(hass.states[entities.makerspace.overtimeEnabled]?.last_changed),
    },
  ], [automation, hass.states, leftAvailable, leftOn, lightCondition, overtime, overtimeEnd, rightAvailable, rightOn])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  const toggleSwitch = async (
    side: 'leftLight' | 'rightLight',
    entityId: string,
    currentValue: boolean,
    setPreview: (value: boolean) => void,
  ) => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreview(!currentValue)
      notify(`${side === 'leftLight' ? 'Left' : 'Right'} lighting ${currentValue ? 'off' : 'on'} in local preview`)
      return
    }

    setBusy(side)
    try {
      await hass.callService('switch', 'toggle', undefined, { entity_id: entityId })
      notify(`${side === 'leftLight' ? 'Left' : 'Right'} lighting command sent`)
    } catch (error) {
      console.error('[MWS V2] Failed to toggle Makerspace lighting', error)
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
      await toggleInputBoolean(hass, entities.makerspace.overtimeEnabled)
      notify('Overtime updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle Makerspace overtime', error)
      notify('Could not update overtime')
    } finally {
      setBusy(null)
    }
  }

  const toggleObserver = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewObserver(!observer)
      notify(`Observer Mode ${observer ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setBusy('observer')
    try {
      await toggleInputBoolean(hass, entities.makerspace.observerMode)
      notify('Observer Mode updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle Makerspace Observer Mode', error)
      notify('Could not update Observer Mode')
    } finally {
      setBusy(null)
    }
  }

  const toggleAutomation = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewAutomation(!automationEnabled)
      notify(`Smart Lamp automation ${automationEnabled ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setBusy('automation')
    try {
      await toggleInputBoolean(hass, entities.makerspace.smartLampEnabled)
      notify('Smart Lamp automation updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle Makerspace automation', error)
      notify('Could not update automation')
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
      await setInputDatetime(hass, entities.makerspace.overtimeEnd, value)
      setOvertimePickerOpen(false)
      notify('Overtime end updated')
    } catch (error) {
      console.error('[MWS V2] Failed to set Makerspace overtime end', error)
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
            <span className="rcv2-room-icon"><MwsIcon name="makerspace" size={27} /></span>
            <div>
              <span className="rcv2-kicker">ROOM CONTROL · NOC / ADMIN</span>
              <h1>Makerspace</h1>
              <div className="rcv2-status-line">
                <span className={healthy ? 'is-success' : 'is-warning'}>● {healthy ? 'Normal' : 'Needs Attention'}</span>
                <span>Automation {automation}</span>
                <span>{mode}</span>
              </div>
            </div>
          </div>

          <button className="rcv2-more-info" type="button" onClick={() => openHaMoreInfo(entities.makerspace.operatingMode)}>
            <MwsIcon name="diagnostics" size={17} /> HA Details
          </button>
        </header>

        {forceClosed && (
          <div className="rcv2-force-banner">
            <MwsIcon name="shield" size={19} />
            <div><strong>Building Force Closed</strong><span>Room controls that could reopen operation are temporarily locked.</span></div>
          </div>
        )}

        <section className="rcv2-metrics" aria-label="Makerspace overview">
          <MetricCard icon="light" label="Left Lighting" value={leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable'} note="Left lamp circuit" tone={leftOn ? 'info' : 'neutral'} />
          <MetricCard icon="light" label="Right Lighting" value={rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable'} note="Right lamp circuit" tone={rightOn ? 'info' : 'neutral'} />
          <MetricCard icon="weather" label="Natural Light" value={lightCondition} note="Weather + sun" tone={lightConditionTone} />
          <MetricCard icon="overtime" label="Overtime" value={overtime ? overtimeEnd : 'Off'} note={overtime ? 'Active until' : 'No active overtime'} tone={overtime ? 'warning' : 'neutral'} />
          <MetricCard icon="automation" label="Automation" value={automation} note={automationEnabled ? 'Smart Lamp enabled' : 'Smart Lamp disabled'} tone={healthy ? 'success' : 'warning'} />
          <MetricCard icon="visibility" label="Observer Mode" value={observer ? 'On' : 'Off'} note={observer ? 'Recommendations only' : 'Automation can act'} tone={observer ? 'warning' : 'success'} />
        </section>

        <section className="rcv2-content-grid">
          <article className="rcv2-panel rcv2-devices">
            <div className="rcv2-panel-head"><div><span>DEVICE STATUS</span><small>Live Home Assistant entities</small></div></div>
            <div className="rcv2-device-list">
              <DeviceRow icon="light" label="Left Lighting" value={leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable'} tone={leftOn ? 'info' : 'neutral'} onClick={() => openHaMoreInfo(entities.makerspace.lampLeft)} />
              <DeviceRow icon="light" label="Right Lighting" value={rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable'} tone={rightOn ? 'info' : 'neutral'} onClick={() => openHaMoreInfo(entities.makerspace.lampRight)} />
              <DeviceRow icon="weather" label="Natural Light" value={lightCondition} tone={lightConditionTone} onClick={() => openHaMoreInfo(entities.makerspace.lightCondition)} />
              <DeviceRow icon="overtime" label="Overtime" value={overtime ? `Until ${overtimeEnd}` : 'Off'} tone={overtime ? 'warning' : 'neutral'} onClick={() => openHaMoreInfo(entities.makerspace.overtimeEnabled)} />
              <DeviceRow icon="visibility" label="Observer Mode" value={observer ? 'On' : 'Off'} tone={observer ? 'warning' : 'success'} onClick={() => openHaMoreInfo(entities.makerspace.observerMode)} />
            </div>
          </article>

          <article className="rcv2-panel rcv2-automation-panel">
            <div className="rcv2-panel-head"><div><span>AUTOMATION</span><small>Weather-driven room decision state</small></div></div>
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
              <button className={`rcv2-control-button ${leftOn ? 'is-on' : ''}`} type="button" disabled={Boolean(busy) || forceClosed || !leftAvailable} onClick={() => toggleSwitch('leftLight', entities.makerspace.lampLeft, leftOn, setPreviewLeft)}>
                <span><MwsIcon name="light" size={20} /></span><div><strong>Left Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : leftOn ? 'Turn left lighting off' : 'Turn left lighting on'}</small></div><b>{busy === 'leftLight' ? '…' : leftOn ? 'ON' : 'OFF'}</b>
              </button>

              <button className={`rcv2-control-button ${rightOn ? 'is-on' : ''}`} type="button" disabled={Boolean(busy) || forceClosed || !rightAvailable} onClick={() => toggleSwitch('rightLight', entities.makerspace.lampRight, rightOn, setPreviewRight)}>
                <span><MwsIcon name="light" size={20} /></span><div><strong>Right Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : rightOn ? 'Turn right lighting off' : 'Turn right lighting on'}</small></div><b>{busy === 'rightLight' ? '…' : rightOn ? 'ON' : 'OFF'}</b>
              </button>

              <button className={`rcv2-control-button ${overtime ? 'is-warning' : ''}`} type="button" disabled={Boolean(busy) || forceClosed} onClick={toggleOvertime}>
                <span><MwsIcon name="overtime" size={20} /></span><div><strong>Overtime</strong><small>{forceClosed ? 'Unavailable while Force Closed' : overtime ? `Active until ${overtimeEnd}` : 'Enable extended room operation'}</small></div><b>{busy === 'overtime' ? '…' : overtime ? 'ON' : 'OFF'}</b>
              </button>

              {overtime && !forceClosed && (
                <button className="rcv2-control-button is-time" type="button" onClick={() => setOvertimePickerOpen(true)}>
                  <span><MwsIcon name="clock" size={20} /></span><div><strong>Overtime End</strong><small>Change extended operation end time</small></div><b>{overtimeEnd}</b>
                </button>
              )}

              <button className={`rcv2-control-button ${observer ? 'is-warning' : ''}`} type="button" disabled={Boolean(busy) || forceClosed} onClick={toggleObserver}>
                <span><MwsIcon name="visibility" size={20} /></span><div><strong>Observer Mode</strong><small>{forceClosed ? 'Unavailable while Force Closed' : observer ? 'Recommendations only; no lamp action' : 'Automation can control lamps'}</small></div><b>{busy === 'observer' ? '…' : observer ? 'ON' : 'OFF'}</b>
              </button>

              <button className={`rcv2-control-button ${automationEnabled ? 'is-on' : 'is-warning'}`} type="button" disabled={Boolean(busy) || forceClosed} onClick={toggleAutomation}>
                <span><MwsIcon name="automation" size={20} /></span><div><strong>Smart Lamp Automation</strong><small>{forceClosed ? 'Unavailable while Force Closed' : automationEnabled ? 'Weather automation enabled' : 'Weather automation disabled'}</small></div><b>{busy === 'automation' ? '…' : automationEnabled ? 'ON' : 'OFF'}</b>
              </button>
            </div>
          </article>
        </section>
      </main>

      {notice && <div className="rcv2-toast" role="status">{notice}</div>}

      {overtimePickerOpen && (
        <TimePickerDialog
          title="Makerspace Overtime End"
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
