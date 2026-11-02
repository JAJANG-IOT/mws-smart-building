import { useEffect, useMemo, useState } from 'react'
import {
  AreaDashboard,
  type AreaActivity,
  type AreaDevice,
  type AreaMetric,
  type AreaTone,
} from '../components/AreaDashboard'
import { formatChanged, formatTime } from '../components/areaDashboardUtils'
import { MwsIcon } from '../components/MwsIcon'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import { callScript } from '../ha/services'

type BusyControl = 'lighting' | 'ac' | 'overtime' | 'manualHold' | 'observer' | 'automation' | null

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']

export default function ItRoomControlV2({ onBack }: { onBack: () => void }) {
  const { hass, isMock } = useHass()
  const [busy, setBusy] = useState<BusyControl>(null)
  const [overtimePickerOpen, setOvertimePickerOpen] = useState(false)
  const [previewLamp, setPreviewLamp] = useState<boolean | null>(null)
  const [previewOvertime, setPreviewOvertime] = useState<boolean | null>(null)
  const [previewManualHold, setPreviewManualHold] = useState<boolean | null>(null)
  const [previewObserver, setPreviewObserver] = useState<boolean | null>(null)
  const [previewAutomation, setPreviewAutomation] = useState<boolean | null>(null)
  const [previewOvertimeEnd, setPreviewOvertimeEnd] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const mode = forceClosed ? 'Closed' : entityState(hass, entities.itRoom.operatingMode, 'School Hours')
  const automation = forceClosed ? 'Closed Lock' : entityState(hass, entities.itRoom.automationStatus, 'Active')
  const healthy = healthyAutomationStates.includes(automation)

  const occupancyAvailable = Boolean(hass.states[entities.itRoom.occupancy])
  const occupied = isOn(hass, entities.itRoom.occupancy)
  const lampAvailable = Boolean(hass.states[entities.itRoom.lampLeft])
  const lampOnBase = isOn(hass, entities.itRoom.lampLeft)
  const lampOn = previewLamp ?? lampOnBase
  const [previewAc, setPreviewAc] = useState<boolean | null>(null)
  const acTarget = previewAc ?? isOn(hass, entities.itRoom.acExpected)
  const acAvailable = ['on', 'off'].includes(entityState(hass, entities.itRoom.acExpected, 'unavailable'))
  const overtime = previewOvertime ?? isOn(hass, entities.itRoom.overtimeEnabled)
  const overtimeEndBase = formatTime(entityState(hass, entities.itRoom.overtimeEnd, '18:00:00'), '18:00')
  const overtimeEnd = previewOvertimeEnd ?? overtimeEndBase
  const manualHold = previewManualHold ?? isOn(hass, entities.itRoom.manualHold)
  const lightCondition = entityState(hass, entities.itRoom.lightCondition, 'Unknown')
  const lightConditionTone: AreaTone = lightCondition === 'Bright' ? 'success' : lightCondition === 'Dim' ? 'warning' : 'info'
  const observer = previewObserver ?? isOn(hass, entities.itRoom.observerMode)
  const automationEnabled = previewAutomation ?? isOn(hass, entities.itRoom.smartControlEnabled)
  const lastDecision = entityState(hass, entities.itRoom.lastDecision, 'No decision recorded')
  const decisionReason = entityState(hass, entities.itRoom.decisionReason, 'No decision reason available')

  const metrics: AreaMetric[] = [
    { icon: 'occupancy', label: 'Occupancy', value: occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable', note: 'Motion / presence', tone: occupancyAvailable ? 'success' : 'warning' },
    { icon: 'light', label: 'Lighting', value: lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable', note: 'Room lamp', tone: lampOn ? 'info' : 'neutral' },
    { icon: 'weather', label: 'Natural Light', value: lightCondition, note: 'Weather + sun', tone: lightConditionTone },
    { icon: 'snow', label: 'AC command state', value: acAvailable ? (acTarget ? 'On' : 'Off') : 'Unavailable', note: 'Expected state, no physical feedback', tone: acTarget ? 'info' : 'neutral' },
    { icon: 'overtime', label: 'Overtime', value: overtime ? overtimeEnd : 'Off', note: overtime ? 'Active until' : 'No active overtime', tone: overtime ? 'warning' : 'neutral' },
    { icon: 'automation', label: 'Automation', value: automation, note: automationEnabled ? 'Smart Control enabled' : 'Smart Control disabled', tone: healthy ? 'success' : 'warning' },
    { icon: 'visibility', label: 'Observer Mode', value: observer ? 'On' : 'Off', note: observer ? 'Recommendations only' : 'Automation can act', tone: observer ? 'warning' : 'success' },
    { icon: 'shield', label: 'Manual Hold', value: manualHold ? 'On' : 'Off', note: 'Operator override', tone: manualHold ? 'warning' : 'neutral' },
  ]

  const devices: AreaDevice[] = [
    { icon: 'light', label: 'Lighting', value: lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable', tone: lampOn ? 'info' : 'neutral', entityId: entities.itRoom.lampLeft },
    { icon: 'weather', label: 'Natural Light', value: lightCondition, tone: lightConditionTone, entityId: entities.itRoom.lightCondition },
    { icon: 'occupancy', label: 'Occupancy Sensor', value: occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable', tone: occupancyAvailable ? 'success' : 'warning', entityId: entities.itRoom.occupancy },
    { icon: 'snow', label: 'AC', value: acAvailable ? `${acTarget ? 'Send OFF' : 'Send ON'} command · Expected ${acTarget ? 'on' : 'off'}` : 'Unavailable', tone: acTarget ? 'info' : 'neutral', onClick: () => { void toggleAc() }, disabled: Boolean(busy) || forceClosed || !acAvailable },
    { icon: 'overtime', label: 'Overtime', value: overtime ? `Until ${overtimeEnd}` : 'Off', tone: overtime ? 'warning' : 'neutral', entityId: entities.itRoom.overtimeEnabled },
    { icon: 'visibility', label: 'Observer Mode', value: observer ? 'On' : 'Off', tone: observer ? 'warning' : 'success', entityId: entities.itRoom.observerMode },
    { icon: 'shield', label: 'Manual Hold', value: manualHold ? 'On' : 'Off', tone: manualHold ? 'warning' : 'neutral', entityId: entities.itRoom.manualHold },
  ]

  const activity = useMemo<AreaActivity[]>(() => [
    { icon: 'automation', title: 'Automation status', detail: automation, time: formatChanged(hass.states[entities.itRoom.automationStatus]?.last_changed) },
    { icon: 'weather', title: 'Natural light', detail: lightCondition, time: formatChanged(hass.states[entities.itRoom.lightCondition]?.last_changed) },
    { icon: 'occupancy', title: 'Occupancy sensor', detail: occupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable', time: formatChanged(hass.states[entities.itRoom.occupancy]?.last_changed) },
    { icon: 'light', title: 'Lighting', detail: lampAvailable ? (lampOn ? 'On' : 'Off') : 'Unavailable', time: formatChanged(hass.states[entities.itRoom.lampLeft]?.last_changed) },
    { icon: 'overtime', title: 'Overtime', detail: overtime ? `Until ${overtimeEnd}` : 'Off', time: formatChanged(hass.states[entities.itRoom.overtimeEnabled]?.last_changed) },
  ], [automation, hass.states, lampAvailable, lampOn, lightCondition, occupied, occupancyAvailable, overtime, overtimeEnd])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  useEffect(() => {
    if (previewLamp === null) return
    const timeout = window.setTimeout(
      () => setPreviewLamp(null),
      previewLamp === lampOnBase ? 0 : 5000,
    )
    return () => window.clearTimeout(timeout)
  }, [lampOnBase, previewLamp])

  async function toggleAc() {
    if (busy || forceClosed || !acAvailable) return
    const next = !acTarget
    const protectionTimer = next ? entities.itRoom.acMinOffTimer : entities.itRoom.acMinOnTimer

    if (!isMock && entityState(hass, protectionTimer, 'unavailable') === 'active') {
      notify(`AC ${next ? 'ON' : 'OFF'} blocked by minimum ${next ? 'OFF' : 'ON'} protection. Check Automation Timers.`)
      return
    }
    if (isMock) {
      setPreviewAc(next)
      notify(`AC ${next ? 'ON' : 'OFF'} command simulated in local preview`)
      return
    }
    setBusy('ac')
    try {
      await callScript(hass, entities.nocActions.itRoom, { action: next ? 'ac_on' : 'ac_off' })
      notify('AC request completed. Check command state; physical operation is not confirmed.')
    } catch (error) {
      console.error('[MWS] AC command failed', error)
      notify('AC command failed or blocked. Check compressor timers and room diagnostics.')
    } finally {
      setBusy(null)
    }
  }

  const toggleLight = async () => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreviewLamp(!lampOn)
      notify(`Lighting ${lampOn ? 'off' : 'on'} in local preview`)
      return
    }

    const nextLampOn = !lampOn
    setPreviewLamp(nextLampOn)
    setBusy('lighting')
    try {
      await callScript(hass, entities.nocActions.itRoom, { action: nextLampOn ? 'light_on' : 'light_off' })
      notify('Lighting command sent')
    } catch (error) {
      setPreviewLamp(null)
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

    const nextOvertime = !overtime
    setPreviewOvertime(nextOvertime)
    setBusy('overtime')
    try {
      await callScript(hass, entities.nocActions.itRoom, {
        action: nextOvertime ? 'overtime_on' : 'overtime_off',
      })
      setPreviewOvertime(null)
      notify('Overtime updated')
    } catch (error) {
      setPreviewOvertime(null)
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

    setPreviewManualHold(!manualHold)
    setBusy('manualHold')
    try {
      await callScript(hass, entities.nocActions.itRoom, { action: 'manual_hold_toggle' })
      setPreviewManualHold(null)
      notify('Manual Hold updated')
    } catch (error) {
      setPreviewManualHold(null)
      console.error('[MWS V2] Failed to toggle IT Room manual hold', error)
      notify('Could not update Manual Hold')
    } finally {
      setBusy(null)
    }
  }

  const toggleAutomationControl = async (
    control: 'observer' | 'automation',
    currentValue: boolean,
    setPreview: (value: boolean | null) => void,
    label: string,
  ) => {
    if (busy) return
    if (isMock) {
      setPreview(!currentValue)
      notify(`${label} ${currentValue ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setPreview(!currentValue)
    setBusy(control)
    try {
      await callScript(hass, entities.nocActions.itRoom, {
        action: control === 'observer' ? 'observer_toggle' : 'automation_toggle',
      })
      setPreview(null)
      notify(`${label} updated`)
    } catch (error) {
      setPreview(null)
      console.error(`[MWS V2] Failed to toggle IT Room ${label}`, error)
      notify(`Could not update ${label}`)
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
      await callScript(hass, entities.nocActions.itRoom, {
        action: 'overtime_end',
        time: `${value}:00`,
      })
      setOvertimePickerOpen(false)
      notify('Overtime end updated')
    } catch (error) {
      console.error('[MWS V2] Failed to set IT Room overtime end', error)
      notify('Could not update overtime end')
      throw error
    }
  }

  const controls = (
    <>
      <button className={`rcv2-control-button ${acTarget ? 'is-on' : ''}`} type="button" disabled={Boolean(busy) || forceClosed || !acAvailable} aria-pressed={acTarget} aria-busy={busy === 'ac'} onClick={() => { void toggleAc() }}>
        <span><MwsIcon name="snow" size={20} /></span><div><strong>AC</strong><small>{forceClosed ? 'Locked by Force Close' : 'Send ON/OFF command. State is expected, not physical feedback.'}</small></div><b>{acTarget ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${lampOn ? 'is-on' : ''}`} type="button" disabled={busy === 'lighting' || forceClosed || !lampAvailable} aria-busy={busy === 'lighting'} onClick={toggleLight}>
        <span><MwsIcon name="light" size={20} /></span><div><strong>Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : lampOn ? 'Turn room light off' : 'Turn room light on'}</small></div><b>{lampOn ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${overtime ? 'is-warning' : ''}`} type="button" disabled={busy === 'overtime' || forceClosed} aria-busy={busy === 'overtime'} onClick={toggleOvertime}>
        <span><MwsIcon name="overtime" size={20} /></span><div><strong>Overtime</strong><small>{forceClosed ? 'Unavailable while Force Closed' : overtime ? `Active until ${overtimeEnd}` : 'Enable extended room operation'}</small></div><b>{overtime ? 'ON' : 'OFF'}</b>
      </button>
      {overtime && !forceClosed && (
        <button className="rcv2-control-button is-time" type="button" disabled={Boolean(busy)} onClick={() => setOvertimePickerOpen(true)}>
          <span><MwsIcon name="clock" size={20} /></span><div><strong>Overtime End</strong><small>Change extended operation end time</small></div><b>{overtimeEnd}</b>
        </button>
      )}
      <button className={`rcv2-control-button ${manualHold ? 'is-warning' : ''}`} type="button" disabled={busy === 'manualHold' || forceClosed} aria-busy={busy === 'manualHold'} onClick={toggleManualHoldControl}>
        <span><MwsIcon name="shield" size={20} /></span><div><strong>Manual Hold</strong><small>{forceClosed ? 'Unavailable while Force Closed' : manualHold ? 'Operator override is active' : 'Keep room under normal automation'}</small></div><b>{manualHold ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${observer ? 'is-warning' : ''}`} type="button" disabled={busy === 'observer'} aria-busy={busy === 'observer'} onClick={() => toggleAutomationControl('observer', observer, setPreviewObserver, 'Observer Mode')}>
        <span><MwsIcon name="visibility" size={20} /></span><div><strong>Observer Mode</strong><small>{observer ? 'Recommendations only; no device action' : 'Automation can control room devices'}</small></div><b>{observer ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${automationEnabled ? 'is-on' : 'is-warning'}`} type="button" disabled={busy === 'automation'} aria-busy={busy === 'automation'} onClick={() => toggleAutomationControl('automation', automationEnabled, setPreviewAutomation, 'Smart Control')}>
        <span><MwsIcon name="automation" size={20} /></span><div><strong>Smart Control</strong><small>{automationEnabled ? 'Room automation enabled' : 'Room automation disabled'}</small></div><b>{automationEnabled ? 'ON' : 'OFF'}</b>
      </button>
    </>
  )

  return (
    <AreaDashboard
      title="IT Room"
      icon="itRoom"
      overviewLabel="IT Room overview"
      operatingModeEntity={entities.itRoom.operatingMode}
      mode={mode}
      automation={automation}
      healthy={healthy}
      forceClosed={forceClosed}
      metrics={metrics}
      devices={devices}
      activity={activity}
      automationSubtitle="Current room decision state"
      lastDecision={lastDecision}
      decisionReason={decisionReason}
      controls={controls}
      notice={notice}
      overtimeDialog={overtimePickerOpen ? {
        title: 'IT Room Overtime End',
        subtitle: 'Select when extended room operation should stop',
        value: overtimeEnd,
        onCancel: () => setOvertimePickerOpen(false),
        onConfirm: setOvertimeEnd,
      } : undefined}
      onBack={onBack}
    />
  )
}
