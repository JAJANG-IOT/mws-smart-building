import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Button } from 'mws-ui-kit'
import { AnimatedWeatherIcon } from '../components/AnimatedWeatherIcon'
import { MwsBrandLogo } from '../components/MwsBrandLogo'
import { MwsIcon } from '../components/MwsIcon'
import { SafetyConfirmDialog } from '../components/SafetyConfirmDialog'
import { ScheduleDialogV2 } from '../components/ScheduleDialogV2'
import { formatTime, openHaMoreInfo } from '../components/areaDashboardUtils'
import { buildingOptions, managedAreas, type AreaBuilding, type ManagedRoom } from '../config/areaManifest'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityAvailable, entityState, isOn, isUnavailableState } from '../ha/selectors'
import { callScript } from '../ha/services'
import type { MwsTheme } from '../theme'

type SafetyAction = 'force-close' | 'resume' | null
type ScheduleTimeKey = 'weekdayClose' | 'saturdayClose' | 'earlyCloseTime'
type ScheduleToggleKey = 'saturdayOpen' | 'earlyClose'
type Tone = 'success' | 'warning' | 'neutral'

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']
const scheduleTimeActions: Record<ScheduleTimeKey, string> = {
  weekdayClose: 'weekday_close',
  saturdayClose: 'saturday_close',
  earlyCloseTime: 'early_close',
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function formatClock(date: Date) {
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

function formatCondition(condition: string) {
  if (isUnavailableState(condition)) return 'Unavailable'
  const label = condition
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
  const sentenceCase = label === label.toUpperCase() ? label.toLowerCase() : label
  return sentenceCase.replace(/^./, (character) => character.toUpperCase())
}

function StatusLabel({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={"bov3-status is-" + tone}><span aria-hidden="true" />{children}</span>
}

function formatAreaLabel(value: string) {
  return value
    .split('-')
    .map((part) => part.replace(/^./, (character) => character.toUpperCase()))
    .join(' ')
}

type BuildingOverviewV3Props = {
  theme: MwsTheme
  onToggleTheme: () => void
  openBuilding: AreaBuilding | null
  onOpenBuildingChange: (building: AreaBuilding | null) => void
}

export default function BuildingOverviewV3({ theme, onToggleTheme, openBuilding, onOpenBuildingChange }: BuildingOverviewV3Props) {
  const { hass, isMock } = useHass()
  const [now, setNow] = useState(() => new Date())
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduleBusy, setScheduleBusy] = useState<ScheduleToggleKey | null>(null)
  const [previewTimes, setPreviewTimes] = useState<Partial<Record<ScheduleTimeKey, string>>>({})
  const [previewToggles, setPreviewToggles] = useState<Partial<Record<ScheduleToggleKey, boolean>>>({})
  const [safetyAction, setSafetyAction] = useState<SafetyAction>(null)
  const [safetyBusy, setSafetyBusy] = useState(false)
  const [previewForceClosed, setPreviewForceClosed] = useState<boolean | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [selectedFloor, setSelectedFloor] = useState('all')
  const buildingDetailOpen = openBuilding !== null
  const selectedBuilding = openBuilding ?? 'smp'

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const weatherEntity = entities.weather.current
  const weatherState = entityState(hass, weatherEntity, 'unavailable')
  const normalizedWeather = entityState(hass, entities.weather.condition, 'unavailable')
  const weatherCondition = !isUnavailableState(normalizedWeather)
    ? normalizedWeather
    : !isUnavailableState(weatherState) ? weatherState : 'unavailable'
  const weatherOnline = entityAvailable(hass, weatherEntity)
  const weatherTemperature = weatherOnline
    ? entityAttribute<number | undefined>(hass, weatherEntity, 'temperature', undefined)
    : undefined
  const weatherTemperatureLabel = typeof weatherTemperature === 'number' && Number.isFinite(weatherTemperature)
    ? `${weatherTemperature.toFixed(1)}°C`
    : 'Unavailable'
  const weatherConditionLabel = formatCondition(weatherCondition)

  const forceClosedBase = isOn(hass, entities.school.forceClosed)
  const forceClosed = previewForceClosed ?? forceClosedBase
  const holiday = isOn(hass, entities.school.holiday)
  const scheduleAvailable = entityAvailable(hass, entities.school.scheduleStatus)
    && entityAvailable(hass, entities.school.regularHoursOpen)
  const dawnAccessAvailable = entityAvailable(hass, entities.school.dawnAccess)
  const dawnAccess = dawnAccessAvailable && isOn(hass, entities.school.dawnAccess)
  const schoolOpen = scheduleAvailable && !forceClosed && isOn(hass, entities.school.regularHoursOpen)
  const scheduleStatus = forceClosed
    ? 'Force Closed'
    : entityState(hass, entities.school.scheduleStatus, 'Unavailable')

  const weekdayClose = previewTimes.weekdayClose
    ?? formatTime(entityState(hass, entities.school.weekdayClose, 'unavailable'), 'Unavailable')
  const saturdayClose = previewTimes.saturdayClose
    ?? formatTime(entityState(hass, entities.school.saturdayClose, 'unavailable'), 'Unavailable')
  const earlyCloseTime = previewTimes.earlyCloseTime
    ?? formatTime(entityState(hass, entities.school.earlyCloseTime, 'unavailable'), 'Unavailable')
  const saturdayOpen = previewToggles.saturdayOpen ?? isOn(hass, entities.school.saturdayOpen)
  const earlyClose = previewToggles.earlyClose ?? isOn(hass, entities.school.earlyCloseEnabled)
  const closeTimeBase = formatTime(entityState(hass, entities.school.closeTime, 'unavailable'), 'Unavailable')
  const previewCloseTime = (() => {
    if (forceClosed || holiday) return 'Unavailable'
    if (earlyClose) return earlyCloseTime
    if (now.getDay() === 0) return 'Closed'
    if (now.getDay() === 6) return saturdayOpen ? saturdayClose : 'Closed'
    return weekdayClose
  })()
  const closeTime = isMock ? previewCloseTime : closeTimeBase
  const openTime = scheduleAvailable
    ? formatTime(entityAttribute<string>(hass, entities.school.regularHoursOpen, 'open_time', 'unavailable'), 'Unavailable')
    : 'Unavailable'

  const hassStatesLoaded = isMock || Object.keys(hass.states).length > 0
  const areaRows = managedAreas.map((area) => {
    const connected = entityAvailable(hass, area.runtime.automationStatus)
    const automation = forceClosed
      ? 'Closed Lock'
      : entityState(hass, area.runtime.automationStatus, 'Unavailable')
    const mode = forceClosed
      ? 'Closed'
      : entityState(hass, area.runtime.operatingMode, 'Unavailable')
    const healthy = connected && healthyAutomationStates.includes(automation)
    const availableLights = area.lightingGroups.filter((group) => entityAvailable(hass, group.entity))
    const lightsOn = availableLights.filter((group) => isOn(hass, group.entity)).length
    const unavailableLights = area.lightingGroups.length - availableLights.length
    const lighting = unavailableLights > 0
      ? availableLights.length > 0
        ? `${lightsOn} on, ${unavailableLights} unavailable`
        : 'Unavailable'
      : area.lightingGroups.length === 1
        ? lightsOn ? 'On' : 'Off'
        : `${lightsOn} of ${area.lightingGroups.length} on`

    return {
      ...area,
      automation,
      connected,
      healthy,
      lighting,
      mode,
      overtime: !forceClosed && isOn(hass, area.runtime.overtimeEnabled),
    }
  })
  const selectedBuildingLabel = buildingOptions.find((building) => building.id === selectedBuilding)?.label ?? selectedBuilding
  const areasForBuilding = areaRows.filter((area) => area.building === selectedBuilding)
  const floorOptions = [...new Set(areasForBuilding.map((area) => area.floor))]
  const visibleAreas = selectedFloor === 'all'
    ? areasForBuilding
    : areasForBuilding.filter((area) => area.floor === selectedFloor)
  const selectedBuildingIssues = areasForBuilding.filter((area) => !area.healthy)
  const selectedBuildingOvertime = areasForBuilding.filter((area) => area.overtime)
  const visibleAreaDataUnavailable = hassStatesLoaded
    && visibleAreas.length > 0
    && visibleAreas.every((area) => !area.connected)
  const overtimeAreas = areaRows.filter((area) => area.overtime)
  const issueAreas = hassStatesLoaded ? areaRows.filter((area) => !area.healthy) : []
  const activeOvertime = overtimeAreas.length
  const roomIssues = issueAreas.length
  const dateLabel = useMemo(() => formatDate(now), [now])
  const clockLabel = useMemo(() => formatClock(now), [now])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => current === message ? null : current), 2600)
  }

  const openRoom = (room: ManagedRoom) => {
    window.dispatchEvent(new CustomEvent('mws-open-room-control', { detail: { room } }))
  }

  const openBuilder = () => window.dispatchEvent(new CustomEvent('mws-open-builder'))
  const openDashboardStudio = () => window.dispatchEvent(new CustomEvent('mws-open-dashboard-studio'))

  const setScheduleTime = async (key: ScheduleTimeKey, value: string, label: string) => {
    if (isMock) {
      setPreviewTimes((current) => ({ ...current, [key]: value }))
      notify(`${label} updated in local preview`)
      return
    }
    try {
      await callScript(hass, entities.nocActions.schoolSchedule, {
        action: scheduleTimeActions[key],
        time: `${value}:00`,
      })
      notify(`${label} updated`)
    } catch (error) {
      console.error(`[MWS V3] Failed to update ${label}`, error)
      notify(`Could not update ${label}`)
      throw error
    }
  }

  const toggleScheduleControl = async (key: ScheduleToggleKey, currentValue: boolean, label: string) => {
    if (scheduleBusy) return
    if (isMock) {
      setPreviewToggles((current) => ({ ...current, [key]: !currentValue }))
      notify(`${label} updated in local preview`)
      return
    }
    setScheduleBusy(key)
    try {
      await callScript(hass, entities.nocActions.schoolSchedule, {
        action: key === 'saturdayOpen' ? 'saturday_open_toggle' : 'early_close_toggle',
      })
      notify(`${label} updated`)
    } catch (error) {
      console.error(`[MWS V3] Failed to toggle ${label}`, error)
      notify(`Could not update ${label}`)
    } finally {
      setScheduleBusy(null)
    }
  }

  const confirmSafetyAction = async () => {
    if (!safetyAction || safetyBusy) return
    const closing = safetyAction === 'force-close'
    if (isMock) {
      setPreviewForceClosed(closing)
      setSafetyAction(null)
      notify(closing ? 'Force Close applied in local preview' : 'Normal schedule restored in local preview')
      return
    }
    setSafetyBusy(true)
    try {
      await callScript(hass, closing ? entities.school.forceCloseScript : entities.school.resumeScheduleScript)
      setSafetyAction(null)
      notify(closing ? 'School force closed' : 'Normal schedule resumed')
    } catch (error) {
      console.error('[MWS V3] Failed to apply safety action', error)
      notify('Could not apply safety action')
    } finally {
      setSafetyBusy(false)
    }
  }

  const operationTitle = forceClosed
    ? 'School force closed'
    : !scheduleAvailable
      ? 'Schedule unavailable'
    : holiday
      ? 'Holiday schedule'
      : dawnAccess
        ? 'Dawn access is open'
      : schoolOpen
        ? 'School is open'
        : 'School is closed'
  const operationDescription = forceClosed
    ? 'Safety override is active for all managed areas.'
    : !scheduleAvailable
      ? 'Home Assistant schedule state is unavailable.'
    : dawnAccess
      ? `Authorized manual controls are available until ${openTime}.`
    : closeTime === 'Closed'
      ? `${scheduleStatus}. No regular close time today.`
      : closeTime === 'Unavailable'
        ? `${scheduleStatus}. Close time is unavailable.`
        : `Closes at ${closeTime} today. ${scheduleStatus}.`

  return (
    <div className="bov3-app">
      <main className="bov3-main">
        <header className="bov3-topbar">
          <div className="bov3-heading-group">
            <MwsBrandLogo className="bov3-brand-logo" />
            <MwsBrandLogo variant="crest" className="bov3-brand-crest" />
            <div className="bov3-title-block">
              <h1>Room operations</h1>
              <p>{dateLabel}</p>
            </div>
          </div>
          <div className="bov3-topbar-tools">
            <button
              className="bov3-weather"
              type="button"
              onClick={() => openHaMoreInfo(weatherEntity)}
              title="Open weather details"
            >
              <AnimatedWeatherIcon condition={weatherCondition} size={30} />
              <strong>{weatherTemperatureLabel}</strong>
              <span>{weatherConditionLabel}</span>
            </button>
            <time className="bov3-clock" dateTime={now.toISOString()}>{clockLabel}</time>
            <button
              className="bov3-theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              <MwsIcon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
            </button>

          </div>
        </header>

        {!buildingDetailOpen && (
          <>
        <section className={`bov3-card bov3-operation-card ${forceClosed ? 'is-force-closed' : ''}`}> 
          <div className="bov3-operation-head">
            <div className="bov3-operation-summary">
              <span className="bov3-operation-label">Current operation</span>
              <div className="bov3-operation-status">
                <h2>{operationTitle}</h2>
                <p>{operationDescription}</p>
              </div>
            </div>
            <div className="bov3-safety-control">
              <div>
                <strong>{forceClosed ? 'Safety override active' : 'Safety control'}</strong>
                <span>{forceClosed ? 'Resume only when normal operation is safe.' : 'Overrides schedules for managed areas.'}</span>
              </div>
              <div className="bov3-operation-actions">
                <Button
                  className="bov3-ui-button bov3-outline-button"
                  variant="outline"
                  size="md"
                  leftIcon={<MwsIcon name="schedule" size={18} />}
                  onClick={() => setScheduleOpen(true)}
                >
                  Edit school schedule
                </Button>
                <Button
                  className={`bov3-ui-button ${forceClosed ? 'is-resume bov3-outline-button' : ''}`}
                  variant={forceClosed ? 'outline' : 'destructive'}
                  size="md"
                  leftIcon={<MwsIcon name={forceClosed ? 'restore' : 'power'} size={18} />}
                  onClick={() => setSafetyAction(forceClosed ? 'resume' : 'force-close')}
                >
                  {forceClosed ? 'Resume schedule' : 'Force Close'}
                </Button>
              </div>
            </div>
          </div>

        </section>

        <div className="bov3-operator-grid">
          <aside className="bov3-card bov3-attention-card" aria-labelledby="bov3-attention-title">
            <div className={`bov3-attention-head ${!hassStatesLoaded ? 'is-neutral' : roomIssues ? 'is-warning' : 'is-success'}`}>
              <div>
                <span>Operator queue</span>
                <h2 id="bov3-attention-title">Needs attention</h2>
              </div>
              <MwsIcon name={!hassStatesLoaded ? 'diagnostics' : roomIssues ? 'alert' : 'check'} size={22} />
            </div>
            {!hassStatesLoaded ? (
              <div className="bov3-attention-clear" role="status" aria-live="polite">
                <strong>Loading operator queue</strong>
                <p>Waiting for Home Assistant area status.</p>
              </div>
            ) : roomIssues ? (
              <div className="bov3-attention-list" aria-label="Areas that need review">
                {issueAreas.map((area) => (
                  <button type="button" key={area.id} onClick={() => openRoom(area.room)}>
                    <span>
                      <strong>{area.name}</strong>
                      <small>{area.connected ? area.automation : 'Home Assistant entities unavailable'}</small>
                    </span>
                    <MwsIcon name="chevronRight" size={17} />
                  </button>
                ))}
              </div>
            ) : (
              <div className="bov3-attention-clear">
                <strong>All managed areas are normal</strong>
                <p>No area automation currently needs operator review.</p>
              </div>
            )}
            <div className="bov3-overtime-summary">
              <span className="bov3-overtime-summary-icon"><MwsIcon name="overtime" size={18} /></span>
              <span>
                <strong>Active overtime</strong>
                <small>{!hassStatesLoaded ? 'Waiting for Home Assistant area status.' : activeOvertime ? overtimeAreas.map((area) => area.name).join(', ') : 'No area is using overtime.'}</small>
              </span>
            </div>
          </aside>
        </div>
          </>
        )}

        {!buildingDetailOpen ? (
          <section className="bov3-card bov3-buildings-card" aria-labelledby="bov3-buildings-title">
            <div className="bov3-card-head bov3-buildings-head">
              <div>
                <h2 id="bov3-buildings-title">Buildings</h2>
                <p>Choose a building to review its current activity and rooms.</p>
              </div>
              <div className="bov3-builder-actions">
                <Button className="bov3-ui-button bov3-outline-button" variant="outline" size="md" onClick={openDashboardStudio}>Dashboard Studio</Button>
                <Button
                  className="bov3-ui-button bov3-outline-button"
                  variant="outline"
                  size="md"
                  leftIcon={<MwsIcon name="mapArea" size={18} />}
                  onClick={openBuilder}
                >
                  Area configuration
                </Button>
              </div>
            </div>
            <div className="bov3-building-grid">
              {buildingOptions.map((building) => {
                const buildingAreas = areaRows.filter((area) => area.building === building.id)
                const buildingIssues = buildingAreas.filter((area) => !area.healthy)
                return (
                  <button
                    className="bov3-building-card"
                    type="button"
                    key={building.id}
                    onClick={() => {
                      setSelectedFloor('all')
                      onOpenBuildingChange(building.id)
                    }}
                  >
                    <span className="bov3-building-icon" aria-hidden="true"><MwsIcon name="building" size={22} /></span>
                    <span className="bov3-building-copy">
                      <strong>{building.label}</strong>
                      <small>{buildingAreas.length ? `${buildingAreas.length} managed ${buildingAreas.length === 1 ? 'room' : 'rooms'}` : 'No rooms configured'}</small>
                    </span>
                    <StatusLabel tone={!hassStatesLoaded ? 'neutral' : buildingIssues.length ? 'warning' : buildingAreas.length ? 'success' : 'neutral'}>
                      {!hassStatesLoaded ? 'Checking' : buildingIssues.length ? 'Needs attention' : buildingAreas.length ? 'Normal' : 'Not configured'}
                    </StatusLabel>
                    <MwsIcon name="chevronRight" size={19} />
                  </button>
                )
              })}
            </div>
          </section>
        ) : (
          <section className="bov3-card bov3-areas-card" aria-labelledby="bov3-building-detail-title">
            <div className="bov3-building-detail-head">
              <button className="bov3-back-button" type="button" onClick={() => onOpenBuildingChange(null)}>
                <MwsIcon name="arrow" size={18} className="bov3-back-icon" />
                All buildings
              </button>
              <div className="bov3-card-head bov3-areas-head">
                <div>
                  <h2 id="bov3-building-detail-title">{selectedBuildingLabel} building</h2>
                  <p>Current activity and managed rooms in this building.</p>
                </div>
                <div className="bov3-areas-actions">
                  {hassStatesLoaded && areasForBuilding.length > 0 && (
                    <p className="bov3-connection-summary">
                      <strong>{areasForBuilding.filter((area) => area.connected).length}</strong>
                      <span>of {areasForBuilding.length} connected</span>
                    </p>
                  )}
                  <Button className="bov3-ui-button bov3-outline-button" variant="outline" size="md" onClick={openBuilder}>Prepare area configuration</Button>
                </div>
              </div>
            </div>

            <div className="bov3-building-events" aria-label={`${selectedBuildingLabel} current activity`}>
              <div>
                <span className="bov3-event-icon is-warning" aria-hidden="true"><MwsIcon name="alert" size={19} /></span>
                <span><strong>Needs attention</strong><small>{!hassStatesLoaded ? 'Checking room status.' : selectedBuildingIssues.length ? selectedBuildingIssues.map((area) => area.name).join(', ') : 'No room needs review.'}</small></span>
              </div>
              <div>
                <span className="bov3-event-icon" aria-hidden="true"><MwsIcon name="overtime" size={19} /></span>
                <span><strong>Active overtime</strong><small>{!hassStatesLoaded ? 'Checking overtime status.' : selectedBuildingOvertime.length ? selectedBuildingOvertime.map((area) => area.name).join(', ') : 'No room is using overtime.'}</small></span>
              </div>
            </div>

            {floorOptions.length > 0 && (
              <label className="bov3-floor-filter bov3-detail-floor-filter">
                <span>Floor</span>
                <select value={selectedFloor} onChange={(event) => setSelectedFloor(event.target.value)}>
                  <option value="all">All floors</option>
                  {floorOptions.map((floor) => <option value={floor} key={floor}>{formatAreaLabel(floor)}</option>)}
                </select>
              </label>
            )}

            <div className="bov3-area-table" aria-label={`${selectedBuildingLabel}${selectedFloor === 'all' ? '' : ` ${formatAreaLabel(selectedFloor)}`} rooms`}>
              <div className="bov3-area-header" aria-hidden="true">
                <span>Room</span><span>Status</span><span>Mode</span><span>Lighting</span><span>Automation</span><span aria-hidden="true" />
              </div>
              {!hassStatesLoaded ? (
                <div className="bov3-area-state" role="status" aria-live="polite"><MwsIcon name="rooms" size={24} /><div><strong>Loading room status</strong><p>Waiting for Home Assistant to provide the current room entities.</p></div></div>
              ) : visibleAreaDataUnavailable ? (
                <div className="bov3-area-state is-error" role="alert"><MwsIcon name="alert" size={24} /><div><strong>Room status unavailable</strong><p>Home Assistant did not provide status entities for this building. Check the entity configuration, then reload the panel.</p></div></div>
              ) : visibleAreas.length > 0 ? visibleAreas.map((area) => {
                const statusLabel = !area.connected ? 'Unavailable' : area.healthy ? 'Normal' : 'Needs attention'
                const statusTone: Tone = !area.connected ? 'neutral' : area.healthy ? 'success' : 'warning'
                return (
                  <button className="bov3-area-row" type="button" key={area.id} onClick={() => openRoom(area.room)}>
                    <span className="bov3-area-name"><strong>{area.name}</strong><small>{formatAreaLabel(area.floor)} · {formatAreaLabel(area.category)}</small></span>
                    <StatusLabel tone={statusTone}>{statusLabel}</StatusLabel>
                    <span className="bov3-area-meta"><span>{area.mode}</span><span>{area.lighting}</span><span>{area.automation}</span></span>
                    <MwsIcon name="chevronRight" size={18} />
                  </button>
                )
              }) : (
                <div className="bov3-area-state"><MwsIcon name="building" size={24} /><div><strong>No rooms configured</strong><p>Prepare and export the first area configuration for {selectedBuildingLabel}.</p><button className="bov3-area-state-action" type="button" onClick={openBuilder}>Prepare area configuration</button></div></div>
              )}
            </div>
          </section>
        )}
      </main>

      {notice && <div className="bov3-toast" role="status">{notice}</div>}

      {scheduleOpen && (
        <ScheduleDialogV2
          weekdayClose={weekdayClose}
          saturdayOpen={saturdayOpen}
          saturdayClose={saturdayClose}
          effectiveClose={closeTime}
          earlyClose={earlyClose}
          earlyCloseTime={earlyCloseTime}
          holiday={holiday}
          forceClosed={forceClosed}
          busyToggle={scheduleBusy}
          onClose={() => setScheduleOpen(false)}
          onSetWeekdayClose={(value) => setScheduleTime('weekdayClose', value, 'Weekday Close')}
          onToggleSaturday={() => toggleScheduleControl('saturdayOpen', saturdayOpen, 'Saturday School')}
          onSetSaturdayClose={(value) => setScheduleTime('saturdayClose', value, 'Saturday Close')}
          onToggleEarlyClose={() => toggleScheduleControl('earlyClose', earlyClose, 'Early Close Today')}
          onSetEarlyCloseTime={(value) => setScheduleTime('earlyCloseTime', value, 'Early Close Time')}
          onOpenHoliday={() => openHaMoreInfo(entities.school.holiday)}
        />
      )}

      {safetyAction && (
        <SafetyConfirmDialog
          action={safetyAction}
          busy={safetyBusy}
          onCancel={() => setSafetyAction(null)}
          onConfirm={confirmSafetyAction}
        />
      )}
    </div>
  )
}
