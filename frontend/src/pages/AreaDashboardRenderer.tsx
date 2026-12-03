import { useEffect, useState } from 'react'
import {
  AreaDashboard,
  type AreaActivity,
  type AreaDevice,
  type AreaMetric,
  type AreaTone,
} from '../components/AreaDashboard'
import { formatChanged, formatTime } from '../components/areaDashboardUtils'
import { MwsIcon } from '../components/MwsIcon'
import type {
  AreaDefinition,
  DashboardControlId,
  DashboardWidgetId,
} from '../config/areaManifest'
import { useStoredAreaDashboard } from '../ha/dashboardStorage'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import { callScript } from '../ha/services'

type PreviewState = Record<string, boolean | null>

function lightingGroup(area: AreaDefinition, id: string) {
  return area.lightingGroups.find((group) => group.id === id)
}

function lightingId(value: string) {
  return value.startsWith('lighting:') ? value.slice('lighting:'.length) : null
}

function toneForLightCondition(value: string): AreaTone {
  return value === 'Bright' ? 'success' : value === 'Dim' ? 'warning' : 'info'
}

export default function AreaDashboardRenderer({ area: manifestArea, onBack, previewOnly = false }: {
  area: AreaDefinition
  onBack: () => void
  previewOnly?: boolean
}) {
  const { hass, isMock } = useHass()
  const area = useStoredAreaDashboard(manifestArea, hass.callWS, isMock, !previewOnly)
  const [busy, setBusy] = useState<DashboardControlId | null>(null)
  const [preview, setPreview] = useState<PreviewState>({})
  const [overtimePickerOpen, setOvertimePickerOpen] = useState(false)
  const [previewOvertimeEnd, setPreviewOvertimeEnd] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const mode = forceClosed ? 'Closed' : entityState(hass, area.runtime.operatingMode, 'School Hours')
  const automation = forceClosed ? 'Closed Lock' : entityState(hass, area.runtime.automationStatus, 'Active')
  const healthy = area.dashboard.admin.healthyStates.includes(automation)
  const lightCondition = entityState(hass, area.runtime.lightCondition, 'Unknown')
  const overtime = preview.overtime ?? isOn(hass, area.runtime.overtimeEnabled)
  const overtimeEndBase = formatTime(entityState(hass, area.runtime.overtimeEnd, '18:00:00'), '18:00')
  const overtimeEnd = previewOvertimeEnd ?? overtimeEndBase
  const observer = preview.observer ?? isOn(hass, area.runtime.observerMode ?? '')
  const manualHold = preview['manual-hold'] ?? isOn(hass, area.runtime.manualHold ?? '')
  const automationEnabled = preview.automation ?? (area.runtime.smartControlEnabled ? isOn(hass, area.runtime.smartControlEnabled) : true)
  const vacationMode = isOn(hass, area.runtime.vacationMode ?? '')
  const lampAutoOffEnabled = isOn(hass, area.runtime.lampAutoOffEnabled ?? '')
  const lampAutoOffMinutes = entityState(hass, area.runtime.lampAutoOffMinutes ?? '', '60')
  const acAvailable = area.runtime.acExpected
    ? ['on', 'off'].includes(entityState(hass, area.runtime.acExpected, 'unavailable'))
    : false
  const acTarget = preview.ac ?? isOn(hass, area.runtime.acExpected ?? '')
  const lastDecision = entityState(hass, area.runtime.lastDecision, 'No decision recorded')
  const decisionReason = entityState(hass, area.runtime.decisionReason, 'No decision reason available')

  const lightingStates = Object.fromEntries(area.lightingGroups.map((group) => {
    const key = `lighting:${group.id}`
    return [group.id, {
      available: Boolean(hass.states[group.entity]),
      on: preview[key] ?? isOn(hass, group.entity),
    }]
  }))

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => current === message ? null : current), 2600)
  }

  useEffect(() => {
    const timers = Object.entries(preview).flatMap(([key, value]) => {
      if (value === null) return []
      const groupId = lightingId(key)
      const actual = groupId
        ? isOn(hass, lightingGroup(area, groupId)?.entity ?? '')
        : key === 'ac'
          ? isOn(hass, area.runtime.acExpected ?? '')
          : key === 'overtime'
            ? isOn(hass, area.runtime.overtimeEnabled)
            : key === 'observer'
              ? isOn(hass, area.runtime.observerMode ?? '')
              : key === 'manual-hold'
                ? isOn(hass, area.runtime.manualHold ?? '')
                : isOn(hass, area.runtime.smartControlEnabled ?? '')
      return [window.setTimeout(() => {
        setPreview((current) => current[key] === value && (value === actual || !isMock)
          ? { ...current, [key]: null }
          : current)
      }, value === actual ? 0 : 5000)]
    })
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [area, hass, isMock, preview])

  async function runControl(control: DashboardControlId, current: boolean, action: string) {
    if (previewOnly || busy || (forceClosed && control !== 'observer' && control !== 'automation')) return
    const next = !current

    if (control === 'ac') {
      const protectionTimer = next ? area.runtime.acMinOffTimer : area.runtime.acMinOnTimer
      if (!isMock && protectionTimer && entityState(hass, protectionTimer, 'unavailable') === 'active') {
        notify(`AC ${next ? 'ON' : 'OFF'} blocked by minimum ${next ? 'OFF' : 'ON'} protection. Check Automation Timers.`)
        return
      }
    }

    if (isMock) {
      setPreview((currentPreview) => ({ ...currentPreview, [control]: next }))
      notify(`${control === 'ac' ? 'AC command' : 'Control'} simulated in local preview`)
      return
    }

    setPreview((currentPreview) => ({ ...currentPreview, [control]: next }))
    setBusy(control)
    try {
      await callScript(hass, area.runtime.adminScript, { action })
      notify(control === 'ac'
        ? 'AC request completed. Check command state; physical operation is not confirmed.'
        : 'Control updated')
    } catch (error) {
      setPreview((currentPreview) => ({ ...currentPreview, [control]: null }))
      console.error(`[MWS] ${area.id} control failed`, error)
      notify('Could not update control')
    } finally {
      setBusy(null)
    }
  }

  async function setOvertimeEnd(value: string) {
    if (isMock) {
      setPreviewOvertimeEnd(value)
      setOvertimePickerOpen(false)
      notify('Overtime end updated in local preview')
      return
    }

    try {
      await callScript(hass, area.runtime.adminScript, { action: 'overtime_end', time: `${value}:00` })
      setOvertimePickerOpen(false)
      notify('Overtime end updated')
    } catch (error) {
      console.error(`[MWS] ${area.id} overtime end failed`, error)
      notify('Could not update overtime end')
      throw error
    }
  }

  function metric(widget: DashboardWidgetId): AreaMetric | null {
    const groupId = lightingId(widget)
    if (groupId) {
      const group = lightingGroup(area, groupId)
      const state = lightingStates[groupId]
      if (!group || !state) return null
      return { icon: 'light', label: group.name, value: state.available ? state.on ? 'On' : 'Off' : 'Unavailable', note: `${group.name} circuit`, tone: state.on ? 'info' : 'neutral' }
    }

    switch (widget) {
      case 'presence': {
        const available = Boolean(area.sensors.presence && hass.states[area.sensors.presence])
        const occupied = isOn(hass, area.sensors.presence ?? '')
        return { icon: 'occupancy', label: 'Occupancy', value: available ? occupied ? 'Occupied' : 'Clear' : 'Unavailable', note: 'Motion / presence', tone: available ? 'success' : 'warning' }
      }
      case 'natural-light':
        return { icon: 'weather', label: 'Natural Light', value: lightCondition, note: 'Weather + sun', tone: toneForLightCondition(lightCondition) }
      case 'ac-command':
        return { icon: 'snow', label: 'AC command state', value: acAvailable ? acTarget ? 'On' : 'Off' : 'Unavailable', note: 'Expected state, no physical feedback', tone: acTarget ? 'info' : 'neutral' }
      case 'overtime':
        return { icon: 'overtime', label: 'Overtime', value: overtime ? overtimeEnd : 'Off', note: overtime ? 'Active until' : 'No active overtime', tone: overtime ? 'warning' : 'neutral' }
      case 'automation':
        return { icon: 'automation', label: 'Automation', value: automation, note: automationEnabled ? 'Smart Control enabled' : 'Smart Control disabled', tone: healthy ? 'success' : 'warning' }
      case 'observer':
        return { icon: 'visibility', label: 'Observer Mode', value: observer ? 'On' : 'Off', note: observer ? 'Recommendations only' : 'Automation can act', tone: observer ? 'warning' : 'success' }
      case 'manual-hold':
        return { icon: 'shield', label: 'Manual Hold', value: manualHold ? 'On' : 'Off', note: 'Operator override', tone: manualHold ? 'warning' : 'neutral' }
      case 'lamp-auto-off':
        return { icon: 'timer', label: 'Lamp Auto-Off', value: lampAutoOffEnabled ? `${lampAutoOffMinutes} min` : 'Off', note: 'Vacancy shutoff', tone: lampAutoOffEnabled ? 'info' : 'neutral' }
      case 'vacation':
        return { icon: 'calendar', label: 'Vacation Mode', value: vacationMode ? 'On' : 'Off', note: 'Schedule override', tone: vacationMode ? 'warning' : 'neutral' }
      default:
        return null
    }
  }

  function device(widget: DashboardWidgetId): AreaDevice | null {
    const item = metric(widget)
    if (!item) return null
    const groupId = lightingId(widget)
    const entityId = groupId
      ? lightingGroup(area, groupId)?.entity
      : widget === 'presence'
        ? area.sensors.presence
        : widget === 'natural-light'
          ? area.runtime.lightCondition
          : widget === 'overtime'
            ? area.runtime.overtimeEnabled
            : widget === 'observer'
              ? area.runtime.observerMode
              : widget === 'manual-hold'
                ? area.runtime.manualHold
                : widget === 'lamp-auto-off'
                  ? area.runtime.lampAutoOffEnabled
                  : widget === 'vacation'
                    ? area.runtime.vacationMode
                    : undefined

    if (widget === 'ac-command') {
      return { ...item, value: acAvailable ? `${acTarget ? 'Send OFF' : 'Send ON'} command · Expected ${acTarget ? 'on' : 'off'}` : 'Unavailable', onClick: () => void runControl('ac', acTarget, acTarget ? 'ac_off' : 'ac_on'), disabled: previewOnly || Boolean(busy) || forceClosed || !acAvailable }
    }
    if (widget === 'lamp-auto-off') return { ...item, value: lampAutoOffEnabled ? `${lampAutoOffMinutes} minutes` : 'Off', entityId }
    return { ...item, entityId }
  }

  function activityItem(widget: DashboardWidgetId): AreaActivity | null {
    const item = metric(widget)
    if (!item) return null
    const groupId = lightingId(widget)
    const entityId = groupId
      ? lightingGroup(area, groupId)?.entity
      : widget === 'automation'
        ? area.runtime.automationStatus
        : widget === 'natural-light'
          ? area.runtime.lightCondition
          : widget === 'presence'
            ? area.sensors.presence
            : widget === 'overtime'
              ? area.runtime.overtimeEnabled
              : undefined
    const titles: Partial<Record<DashboardWidgetId, string>> = {
      automation: 'Automation status',
      'natural-light': 'Natural light',
      presence: 'Occupancy sensor',
      overtime: 'Overtime',
    }
    return { icon: item.icon, title: groupId ? item.label.toLowerCase() : titles[widget] ?? item.label, detail: item.value, time: formatChanged(entityId ? hass.states[entityId]?.last_changed : undefined) }
  }

  const metrics = area.dashboard.admin.metrics.map(metric).filter((item): item is AreaMetric => Boolean(item))
  const devices = area.dashboard.admin.devices.map(device).filter((item): item is AreaDevice => Boolean(item))
  const activity = area.dashboard.admin.activity.map(activityItem).filter((item): item is AreaActivity => Boolean(item))

  function control(controlId: DashboardControlId) {
    const groupId = lightingId(controlId)
    if (groupId) {
      const group = lightingGroup(area, groupId)
      const state = lightingStates[groupId]
      if (!group || !state) return null
      return (
        <button className={`rcv2-control-button ${state.on ? 'is-on' : ''}`} type="button" key={controlId} disabled={previewOnly || busy === controlId || forceClosed || !state.available} aria-busy={busy === controlId} onClick={() => void runControl(controlId, state.on, state.on ? group.adminActions.off : group.adminActions.on)}>
          <span><MwsIcon name="light" size={20} /></span><div><strong>{group.name}</strong><small>{forceClosed ? 'Locked by Force Close' : state.on ? `Turn ${group.name.toLowerCase()} off` : `Turn ${group.name.toLowerCase()} on`}</small></div><b>{state.on ? 'ON' : 'OFF'}</b>
        </button>
      )
    }

    if (controlId === 'overtime-end') {
      return overtime && !forceClosed ? (
        <button className="rcv2-control-button is-time" type="button" key={controlId} disabled={previewOnly || Boolean(busy)} onClick={() => setOvertimePickerOpen(true)}>
          <span><MwsIcon name="clock" size={20} /></span><div><strong>Overtime End</strong><small>Change extended operation end time</small></div><b>{overtimeEnd}</b>
        </button>
      ) : null
    }

    const definitions = {
      ac: { icon: 'snow', label: 'AC', value: acTarget, available: acAvailable, note: forceClosed ? 'Locked by Force Close' : 'Send ON/OFF command. State is expected, not physical feedback.', action: acTarget ? 'ac_off' : 'ac_on' },
      overtime: { icon: 'overtime', label: 'Overtime', value: overtime, available: true, note: forceClosed ? 'Unavailable while Force Closed' : overtime ? `Active until ${overtimeEnd}` : 'Enable extended room operation', action: overtime ? 'overtime_off' : 'overtime_on' },
      'manual-hold': { icon: 'shield', label: 'Manual Hold', value: manualHold, available: true, note: forceClosed ? 'Unavailable while Force Closed' : manualHold ? 'Operator override is active' : 'Keep room under normal automation', action: 'manual_hold_toggle' },
      observer: { icon: 'visibility', label: 'Observer Mode', value: observer, available: true, note: observer ? 'Recommendations only; no device action' : 'Automation can control room devices', action: 'observer_toggle' },
      automation: { icon: 'automation', label: 'Smart Control', value: automationEnabled, available: true, note: automationEnabled ? 'Room automation enabled' : 'Room automation disabled', action: 'automation_toggle' },
    } as const
    const definition = definitions[controlId as keyof typeof definitions]
    if (!definition) return null
    return (
      <button className={`rcv2-control-button ${definition.value ? controlId === 'overtime' || controlId === 'manual-hold' || controlId === 'observer' ? 'is-warning' : 'is-on' : controlId === 'automation' ? 'is-warning' : ''}`} type="button" key={controlId} disabled={previewOnly || busy === controlId || !definition.available || (forceClosed && controlId !== 'observer' && controlId !== 'automation')} aria-pressed={definition.value} aria-busy={busy === controlId} onClick={() => void runControl(controlId, definition.value, definition.action)}>
        <span><MwsIcon name={definition.icon} size={20} /></span><div><strong>{definition.label}</strong><small>{definition.note}</small></div><b>{definition.value ? 'ON' : 'OFF'}</b>
      </button>
    )
  }

  return (
    <AreaDashboard
      title={area.name}
      icon={area.icon}
      overviewLabel={`${area.name} overview`}
      operatingModeEntity={area.runtime.operatingMode}
      mode={mode}
      automation={automation}
      healthy={healthy}
      forceClosed={forceClosed}
      metrics={metrics}
      devices={devices}
      activity={activity}
      automationSubtitle={area.dashboard.admin.automationSubtitle}
      lastDecision={lastDecision}
      decisionReason={decisionReason}
      controls={area.dashboard.admin.controls.map(control)}
      notice={notice}
      overtimeDialog={overtimePickerOpen ? {
        title: `${area.name} Overtime End`,
        subtitle: 'Select when extended room operation should stop',
        value: overtimeEnd,
        onCancel: () => setOvertimePickerOpen(false),
        onConfirm: setOvertimeEnd,
      } : undefined}
      onBack={onBack}
    />
  )
}
