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

type BusyControl = 'leftLight' | 'rightLight' | 'overtime' | 'observer' | 'automation' | null

const healthyAutomationStates = ['Active', 'Bright Grace', 'Closed Lock']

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
  const leftOnBase = isOn(hass, entities.makerspace.lampLeft)
  const rightOnBase = isOn(hass, entities.makerspace.lampRight)
  const leftOn = previewLeft ?? leftOnBase
  const rightOn = previewRight ?? rightOnBase
  const lightCondition = entityState(hass, entities.makerspace.lightCondition, 'Bright')
  const lightConditionTone: AreaTone = lightCondition === 'Bright' ? 'success' : lightCondition === 'Dim' ? 'warning' : 'info'
  const overtime = previewOvertime ?? isOn(hass, entities.makerspace.overtimeEnabled)
  const overtimeEndBase = formatTime(entityState(hass, entities.makerspace.overtimeEnd, '18:00:00'), '18:00')
  const overtimeEnd = previewOvertimeEnd ?? overtimeEndBase
  const observer = previewObserver ?? isOn(hass, entities.makerspace.observerMode)
  const vacationMode = isOn(hass, entities.makerspace.vacationMode)
  const lampAutoOffEnabled = isOn(hass, entities.makerspace.lampAutoOffEnabled)
  const lampAutoOffMinutes = entityState(hass, entities.makerspace.lampAutoOffMinutes, '60')
  const automationEntityAvailable = Boolean(hass.states[entities.makerspace.smartLampEnabled])
  const automationEnabledBase = automationEntityAvailable ? isOn(hass, entities.makerspace.smartLampEnabled) : true
  const automationEnabled = previewAutomation ?? automationEnabledBase
  const lastDecision = entityState(hass, entities.makerspace.lastDecision, 'No decision recorded')
  const decisionReason = entityState(hass, entities.makerspace.decisionReason, 'No decision reason available')

  const metrics: AreaMetric[] = [
    { icon: 'light', label: 'Left Lighting', value: leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable', note: 'Left lamp circuit', tone: leftOn ? 'info' : 'neutral' },
    { icon: 'light', label: 'Right Lighting', value: rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable', note: 'Right lamp circuit', tone: rightOn ? 'info' : 'neutral' },
    { icon: 'weather', label: 'Natural Light', value: lightCondition, note: 'Weather + sun', tone: lightConditionTone },
    { icon: 'overtime', label: 'Overtime', value: overtime ? overtimeEnd : 'Off', note: overtime ? 'Active until' : 'No active overtime', tone: overtime ? 'warning' : 'neutral' },
    { icon: 'automation', label: 'Automation', value: automation, note: automationEnabled ? 'Smart Control enabled' : 'Smart Control disabled', tone: healthy ? 'success' : 'warning' },
    { icon: 'visibility', label: 'Observer Mode', value: observer ? 'On' : 'Off', note: observer ? 'Recommendations only' : 'Automation can act', tone: observer ? 'warning' : 'success' },
    { icon: 'timer', label: 'Lamp Auto-Off', value: lampAutoOffEnabled ? `${lampAutoOffMinutes} min` : 'Off', note: 'Vacancy shutoff', tone: lampAutoOffEnabled ? 'info' : 'neutral' },
    { icon: 'calendar', label: 'Vacation Mode', value: vacationMode ? 'On' : 'Off', note: 'Schedule override', tone: vacationMode ? 'warning' : 'neutral' },
  ]

  const devices: AreaDevice[] = [
    { icon: 'light', label: 'Left Lighting', value: leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable', tone: leftOn ? 'info' : 'neutral', entityId: entities.makerspace.lampLeft },
    { icon: 'light', label: 'Right Lighting', value: rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable', tone: rightOn ? 'info' : 'neutral', entityId: entities.makerspace.lampRight },
    { icon: 'weather', label: 'Natural Light', value: lightCondition, tone: lightConditionTone, entityId: entities.makerspace.lightCondition },
    { icon: 'overtime', label: 'Overtime', value: overtime ? `Until ${overtimeEnd}` : 'Off', tone: overtime ? 'warning' : 'neutral', entityId: entities.makerspace.overtimeEnabled },
    { icon: 'visibility', label: 'Observer Mode', value: observer ? 'On' : 'Off', tone: observer ? 'warning' : 'success', entityId: entities.makerspace.observerMode },
    { icon: 'timer', label: 'Lamp Auto-Off', value: lampAutoOffEnabled ? `${lampAutoOffMinutes} minutes` : 'Off', tone: lampAutoOffEnabled ? 'info' : 'neutral', entityId: entities.makerspace.lampAutoOffEnabled },
    { icon: 'calendar', label: 'Vacation Mode', value: vacationMode ? 'On' : 'Off', tone: vacationMode ? 'warning' : 'neutral', entityId: entities.makerspace.vacationMode },
  ]

  const activity = useMemo<AreaActivity[]>(() => [
    { icon: 'automation', title: 'Automation status', detail: automation, time: formatChanged(hass.states[entities.makerspace.automationStatus]?.last_changed) },
    { icon: 'weather', title: 'Natural light', detail: lightCondition, time: formatChanged(hass.states[entities.makerspace.lightCondition]?.last_changed) },
    { icon: 'light', title: 'Left lighting', detail: leftAvailable ? (leftOn ? 'On' : 'Off') : 'Unavailable', time: formatChanged(hass.states[entities.makerspace.lampLeft]?.last_changed) },
    { icon: 'light', title: 'Right lighting', detail: rightAvailable ? (rightOn ? 'On' : 'Off') : 'Unavailable', time: formatChanged(hass.states[entities.makerspace.lampRight]?.last_changed) },
    { icon: 'overtime', title: 'Overtime', detail: overtime ? `Until ${overtimeEnd}` : 'Off', time: formatChanged(hass.states[entities.makerspace.overtimeEnabled]?.last_changed) },
  ], [automation, hass.states, leftAvailable, leftOn, lightCondition, overtime, overtimeEnd, rightAvailable, rightOn])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }

  useEffect(() => {
    const previews: Array<[boolean | null, boolean, (value: boolean | null) => void]> = [
      [previewLeft, leftOnBase, setPreviewLeft],
      [previewRight, rightOnBase, setPreviewRight],
    ]
    const timeouts = previews.flatMap(([preview, actual, clear]) => {
      if (preview === null) return []
      if (preview === actual) {
        clear(null)
        return []
      }
      return [window.setTimeout(() => clear(null), 5000)]
    })
    return () => timeouts.forEach((timeout) => window.clearTimeout(timeout))
  }, [leftOnBase, previewLeft, previewRight, rightOnBase])

  const toggleSwitch = async (
    side: 'leftLight' | 'rightLight',
    currentValue: boolean,
    setPreview: (value: boolean | null) => void,
  ) => {
    if (busy || forceClosed) return
    if (isMock) {
      setPreview(!currentValue)
      notify(`${side === 'leftLight' ? 'Left' : 'Right'} lighting ${currentValue ? 'off' : 'on'} in local preview`)
      return
    }

    const nextValue = !currentValue
    setPreview(nextValue)
    setBusy(side)
    try {
      await callScript(hass, entities.nocActions.makerspace, {
        action: side === 'leftLight'
          ? nextValue ? 'left_on' : 'left_off'
          : nextValue ? 'right_on' : 'right_off',
      })
      notify(`${side === 'leftLight' ? 'Left' : 'Right'} lighting command sent`)
    } catch (error) {
      setPreview(null)
      console.error('[MWS V2] Failed to toggle Makerspace lighting', error)
      notify('Could not update lighting')
    } finally {
      setBusy(null)
    }
  }

  const toggleControl = async (
    control: Exclude<BusyControl, 'leftLight' | 'rightLight' | null>,
    currentValue: boolean,
    setPreview: (value: boolean | null) => void,
    label: string,
  ) => {
    if (busy || (forceClosed && control === 'overtime')) return
    if (isMock) {
      setPreview(!currentValue)
      notify(`${label} ${currentValue ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    const nextValue = !currentValue
    setPreview(nextValue)
    setBusy(control)
    try {
      const action = control === 'overtime'
        ? nextValue ? 'overtime_on' : 'overtime_off'
        : control === 'observer' ? 'observer_toggle' : 'automation_toggle'
      await callScript(hass, entities.nocActions.makerspace, { action })
      setPreview(null)
      notify(`${label} updated`)
    } catch (error) {
      setPreview(null)
      console.error(`[MWS V2] Failed to toggle Makerspace ${label}`, error)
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
      await callScript(hass, entities.nocActions.makerspace, {
        action: 'overtime_end',
        time: `${value}:00`,
      })
      setOvertimePickerOpen(false)
      notify('Overtime end updated')
    } catch (error) {
      console.error('[MWS V2] Failed to set Makerspace overtime end', error)
      notify('Could not update overtime end')
      throw error
    }
  }

  const controls = (
    <>
      <button className={`rcv2-control-button ${leftOn ? 'is-on' : ''}`} type="button" disabled={busy === 'leftLight' || forceClosed || !leftAvailable} aria-busy={busy === 'leftLight'} onClick={() => toggleSwitch('leftLight', leftOn, setPreviewLeft)}>
        <span><MwsIcon name="light" size={20} /></span><div><strong>Left Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : leftOn ? 'Turn left lighting off' : 'Turn left lighting on'}</small></div><b>{leftOn ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${rightOn ? 'is-on' : ''}`} type="button" disabled={busy === 'rightLight' || forceClosed || !rightAvailable} aria-busy={busy === 'rightLight'} onClick={() => toggleSwitch('rightLight', rightOn, setPreviewRight)}>
        <span><MwsIcon name="light" size={20} /></span><div><strong>Right Lighting</strong><small>{forceClosed ? 'Locked by Force Close' : rightOn ? 'Turn right lighting off' : 'Turn right lighting on'}</small></div><b>{rightOn ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${overtime ? 'is-warning' : ''}`} type="button" disabled={busy === 'overtime' || forceClosed} aria-busy={busy === 'overtime'} onClick={() => toggleControl('overtime', overtime, setPreviewOvertime, 'Overtime')}>
        <span><MwsIcon name="overtime" size={20} /></span><div><strong>Overtime</strong><small>{forceClosed ? 'Unavailable while Force Closed' : overtime ? `Active until ${overtimeEnd}` : 'Enable extended room operation'}</small></div><b>{overtime ? 'ON' : 'OFF'}</b>
      </button>
      {overtime && !forceClosed && (
        <button className="rcv2-control-button is-time" type="button" disabled={Boolean(busy)} onClick={() => setOvertimePickerOpen(true)}>
          <span><MwsIcon name="clock" size={20} /></span><div><strong>Overtime End</strong><small>Change extended operation end time</small></div><b>{overtimeEnd}</b>
        </button>
      )}
      <button className={`rcv2-control-button ${observer ? 'is-warning' : ''}`} type="button" disabled={busy === 'observer'} aria-busy={busy === 'observer'} onClick={() => toggleControl('observer', observer, setPreviewObserver, 'Observer Mode')}>
        <span><MwsIcon name="visibility" size={20} /></span><div><strong>Observer Mode</strong><small>{observer ? 'Recommendations only; no lamp action' : 'Automation can control lamps'}</small></div><b>{observer ? 'ON' : 'OFF'}</b>
      </button>
      <button className={`rcv2-control-button ${automationEnabled ? 'is-on' : 'is-warning'}`} type="button" disabled={busy === 'automation'} aria-busy={busy === 'automation'} onClick={() => toggleControl('automation', automationEnabled, setPreviewAutomation, 'Smart Control')}>
        <span><MwsIcon name="automation" size={20} /></span><div><strong>Smart Control</strong><small>{automationEnabled ? 'Weather automation enabled' : 'Weather automation disabled'}</small></div><b>{automationEnabled ? 'ON' : 'OFF'}</b>
      </button>
    </>
  )

  return (
    <AreaDashboard
      title="Makerspace"
      icon="makerspace"
      overviewLabel="Makerspace overview"
      operatingModeEntity={entities.makerspace.operatingMode}
      mode={mode}
      automation={automation}
      healthy={healthy}
      forceClosed={forceClosed}
      metrics={metrics}
      devices={devices}
      activity={activity}
      automationSubtitle="Weather-driven room decision state"
      lastDecision={lastDecision}
      decisionReason={decisionReason}
      controls={controls}
      notice={notice}
      overtimeDialog={overtimePickerOpen ? {
        title: 'Makerspace Overtime End',
        subtitle: 'Select when extended room operation should stop',
        value: overtimeEnd,
        onCancel: () => setOvertimePickerOpen(false),
        onConfirm: setOvertimeEnd,
      } : undefined}
      onBack={onBack}
    />
  )
}
