import { useEffect, useMemo, useState } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import { TimePickerDialog } from '../components/TimePickerDialog'
import { WeatherPill } from '../components/WeatherPill'
import { formatTime, openHaMoreInfo } from '../components/areaDashboardUtils'
import type { ManagedRoom } from '../config/areaManifest'
import type { MwsTheme } from '../theme'
import { useDialogFocus } from '../components/useDialogFocus'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityAttribute, entityAvailable, entityState, isOn, isUnavailableState } from '../ha/selectors'
import { callScript } from '../ha/services'
import {
  PREVIEW_OVERTIME_EVENT,
  readPreviewOvertimeRequest,
  writePreviewOvertimeRequest,
  type PreviewOvertimeRequest,
  type PreviewOvertimeStatus,
} from '../preview/overtimePreview'

type RoomKind = ManagedRoom
type BusyControl = 'light' | 'ac' | 'left' | 'right' | null
type RequestStatus = PreviewOvertimeStatus | 'idle'

const healthyAutomationStates = ['Active', 'Running', 'Bright Grace', 'Closed Lock', 'Manual Choice']
const overtimeReasons = [
  'Lesson / activity extension',
  'Robotics Club',
  'Meeting',
  'Maintenance',
  'Other',
]


function timeToMinutes(value: string) {
  const match = value.match(/(\d{1,2}):(\d{2})/)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

function extensionMinutes(from: string, to: string) {
  const start = timeToMinutes(from)
  const end = timeToMinutes(to)
  if (start === null || end === null) return null
  return end - start
}

function formatExtension(minutes: number | null) {
  if (minutes === null) return 'Select requested end time'
  if (minutes <= 0) return 'Choose a time after current availability'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (hours && rest) return `+${hours}h ${rest}m extension`
  if (hours) return `+${hours}h extension`
  return `+${rest}m extension`
}

function timerRemainingSeconds(entity: ReturnType<typeof useHass>['hass']['states'][string] | undefined, now: number) {
  if (!entity || entity.state !== 'active') return 0
  const finishesAt = entity.attributes.finishes_at
  if (typeof finishesAt === 'string') {
    const finishTime = Date.parse(finishesAt)
    if (Number.isFinite(finishTime)) return Math.max(0, Math.ceil((finishTime - now) / 1000))
  }
  const remaining = entity.attributes.remaining
  if (typeof remaining !== 'string') return 0
  const parts = remaining.split(':').map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return 0
  const reportedSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2]
  const reportedAt = Date.parse(entity.last_updated || entity.last_changed || '')
  const elapsed = Number.isFinite(reportedAt) ? Math.floor((now - reportedAt) / 1000) : 0
  return Math.max(0, reportedSeconds - elapsed)
}

function formatShortCountdown(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safe / 60)
  const secs = safe % 60
  return `${minutes}:${String(secs).padStart(2, '0')}`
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
      aria-pressed={on}
      aria-busy={busy}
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

function OvertimeRequestStatus({ status, endTime, reason }: { status: Exclude<RequestStatus, 'idle'>; endTime: string; reason: string }) {
  const content = status === 'pending'
    ? { icon: 'overtime', eyebrow: 'REQUEST PENDING', title: `Awaiting NOC approval · Until ${endTime}`, note: reason, badge: 'Pending' }
    : status === 'approved'
      ? { icon: 'check', eyebrow: 'LATEST REQUEST', title: `Overtime approved · Until ${endTime}`, note: reason, badge: 'Approved' }
      : { icon: 'close', eyebrow: 'LATEST REQUEST', title: `Request not approved · Until ${endTime}`, note: `${reason} · You may submit a new request`, badge: 'Rejected' }

  return (
    <div className={`ruv2-request-status is-${status}`} role="status">
      <span><MwsIcon name={content.icon} size={18} /></span>
      <div className="ruv2-request-status-copy">
        <small>{content.eyebrow}</small>
        <strong>{content.title}</strong>
        <span>{content.note}</span>
      </div>
      <b>{content.badge}</b>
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
  const currentMinutes = timeToMinutes(currentClose)
  const defaultEnd = currentMinutes === null
    ? '18:00'
    : `${String(Math.min(23, Math.floor(currentMinutes / 60) + 2)).padStart(2, '0')}:${String(currentMinutes % 60).padStart(2, '0')}`
  const [endTime, setEndTime] = useState(defaultEnd)
  const [reason, setReason] = useState(overtimeReasons[0])
  const [timePickerOpen, setTimePickerOpen] = useState(false)
  const dialogRef = useDialogFocus<HTMLElement>({ paused: timePickerOpen, onClose })
  const extension = extensionMinutes(currentClose, endTime)
  const canSubmit = extension === null ? Boolean(endTime) : extension > 0

  return (
    <>
      <div className="ruv2-dialog-backdrop" role="presentation" onMouseDown={onClose}>
        <section ref={dialogRef} className="ruv2-dialog" role="dialog" aria-modal="true" aria-label={`${roomName} overtime request`} onMouseDown={(event) => event.stopPropagation()}>
          <header>
            <span className="ruv2-dialog-icon"><MwsIcon name="overtime" size={21} /></span>
            <div><span>ROOM REQUEST</span><h2>Request Overtime</h2><small>{roomName}</small></div>
            <button type="button" aria-label="Close request" onClick={onClose}><MwsIcon name="close" size={19} /></button>
          </header>

          <div className="ruv2-dialog-body">
            <div className="ruv2-request-overview">
              <div>
                <span>Available now</span>
                <strong>{currentClose}</strong>
                <small>Current approved end</small>
              </div>
              <span className="ruv2-request-arrow"><MwsIcon name="chevronRight" size={18} /></span>
              <div className={canSubmit ? 'is-requested' : 'is-invalid'}>
                <span>Request until</span>
                <strong>{endTime}</strong>
                <small>{formatExtension(extension)}</small>
              </div>
            </div>

            <div className="ruv2-field-group">
              <span className="ruv2-field-label">Need room until</span>
              <button className="ruv2-time-select" type="button" data-dialog-autofocus onClick={() => setTimePickerOpen(true)}>
                <span className="ruv2-time-select-icon"><MwsIcon name="clock" size={18} /></span>
                <span><small>Requested end time</small><strong>{endTime}</strong></span>
                <MwsIcon name="chevronRight" size={16} />
              </button>
            </div>

            <div className="ruv2-field-group">
              <span className="ruv2-field-label">Reason</span>
              <div className="ruv2-reason-grid">
                {overtimeReasons.map((option) => (
                  <button
                    className={reason === option ? 'is-selected' : ''}
                    key={option}
                    type="button"
                    aria-pressed={reason === option}
                    onClick={() => setReason(option)}
                  >
                    {reason === option && <MwsIcon name="check" size={13} />}
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div className="ruv2-request-note">
              <MwsIcon name="shield" size={16} />
              <span>This sends a room-use request only. Building safety and NOC automation controls remain protected.</span>
            </div>
          </div>

          <footer>
            <button type="button" onClick={onClose}>Cancel</button>
            <button className="is-primary" type="button" disabled={!canSubmit} onClick={() => onSubmit(endTime, reason)}>
              <MwsIcon name="check" size={16} /> Send Request
            </button>
          </footer>
        </section>
      </div>

      {timePickerOpen && (
        <TimePickerDialog
          title="Overtime End"
          subtitle={`Choose when ${roomName} access should end`}
          value={endTime}
          tone="gold"
          onCancel={() => setTimePickerOpen(false)}
          onConfirm={(value) => {
            setEndTime(value)
            setTimePickerOpen(false)
          }}
        />
      )}
    </>
  )
}

export default function RoomUserDashboardV2({ room, theme, onToggleTheme }: {
  room: RoomKind
  theme: MwsTheme
  onToggleTheme: () => void
}) {
  const { hass, isMock } = useHass()
  const [busy, setBusy] = useState<BusyControl>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestSubmitting, setRequestSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [previewItLight, setPreviewItLight] = useState<boolean | null>(null)
  const [previewItAc, setPreviewItAc] = useState<boolean | null>(null)
  const [previewLeft, setPreviewLeft] = useState<boolean | null>(null)
  const [previewRight, setPreviewRight] = useState<boolean | null>(null)
  const [previewRequest, setPreviewRequest] = useState<PreviewOvertimeRequest | null>(() => readPreviewOvertimeRequest())
  const [optimisticRequest, setOptimisticRequest] = useState<PreviewOvertimeRequest | null>(null)
  const [now, setNow] = useState(() => Date.now())

  const isItRoom = room === 'it-room'
  const roomName = isItRoom ? 'IT Room' : 'Makerspace'
  const roomIcon = isItRoom ? 'itRoom' : 'makerspace'

  const weatherEntity = entities.weather.current
  const weatherState = entityState(hass, weatherEntity, 'unavailable')
  const weatherConditionState = entityState(hass, entities.weather.condition, 'unavailable')
  const weatherCondition = !isUnavailableState(weatherConditionState)
    ? weatherConditionState
    : !isUnavailableState(weatherState)
      ? weatherState
      : 'unavailable'
  const weatherTemperature = entityAvailable(hass, weatherEntity)
    ? entityAttribute<number | undefined>(hass, weatherEntity, 'temperature', undefined)
    : undefined
  const weatherHumidity = entityAvailable(hass, weatherEntity)
    ? entityAttribute<number | undefined>(hass, weatherEntity, 'humidity', undefined)
    : undefined

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)
  const schoolOpen = isOn(hass, entities.school.regularHoursOpen) && !forceClosed
  const closeTime = formatTime(entityState(hass, entities.school.closeTime, '16:00'), '16:00')
  const scheduleStatus = forceClosed ? 'Force Closed' : holiday ? 'Holiday' : entityState(hass, entities.school.scheduleStatus, 'School Day')

  const operatingMode = entityState(hass, isItRoom ? entities.itRoom.operatingMode : entities.makerspace.operatingMode, 'School Hours')
  const automation = entityState(hass, isItRoom ? entities.itRoom.automationStatus : entities.makerspace.automationStatus, 'Active')
  const healthy = healthyAutomationStates.includes(automation)
  const overtimeEnabled = isOn(hass, isItRoom ? entities.itRoom.overtimeEnabled : entities.makerspace.overtimeEnabled)
  const overtimeEnd = formatTime(entityState(hass, isItRoom ? entities.itRoom.overtimeEnd : entities.makerspace.overtimeEnd, '18:00:00'), '18:00')
  const roomAvailable = (schoolOpen || overtimeEnabled) && !forceClosed && !holiday
  const roomReady = roomAvailable && healthy
  const availableUntil = overtimeEnabled ? overtimeEnd : closeTime

  const itOccupancyAvailable = Boolean(hass.states[entities.itRoom.occupancy])
  const occupied = isOn(hass, entities.itRoom.occupancy)
  const itLightBase = isOn(hass, entities.itRoom.lampLeft)
  const itLight = previewItLight ?? itLightBase
  const itNaturalLight = entityState(hass, entities.itRoom.lightCondition, 'Unknown')
  const acTargetBase = isOn(hass, entities.itRoom.acExpected)
  const acTarget = previewItAc ?? acTargetBase
  const acProtectionTimer = hass.states[acTarget ? entities.itRoom.acMinOnTimer : entities.itRoom.acMinOffTimer]
  const acProtectionSeconds = timerRemainingSeconds(acProtectionTimer, now)
  const acProtectionActive = acProtectionTimer?.state === 'active'
  const acNextAction = acTarget ? 'off' : 'on'
  const acCountdown = formatShortCountdown(acProtectionSeconds)

  const leftBase = isOn(hass, entities.makerspace.lampLeft)
  const rightBase = isOn(hass, entities.makerspace.lampRight)
  const leftOn = previewLeft ?? leftBase
  const rightOn = previewRight ?? rightBase
  const naturalLight = entityState(hass, entities.makerspace.lightCondition, 'Unknown')

  const haRequestStatusRaw = entityState(hass, entities.overtimeRequest.status, 'idle').toLowerCase()
  const haRequestStatus: RequestStatus = ['pending', 'approved', 'rejected'].includes(haRequestStatusRaw)
    ? haRequestStatusRaw as Exclude<RequestStatus, 'idle'>
    : 'idle'
  const haRequestRoom = entityState(hass, entities.overtimeRequest.room, '')
  const haRequestUserId = entityState(hass, entities.overtimeRequest.userId, '')
  const haRequestMatchesUser = haRequestRoom === roomName && Boolean(hass.user?.id) && haRequestUserId === hass.user?.id
  const previewRequestMatchesRoom = previewRequest?.room === roomName
  const optimisticRequestMatchesRoom = optimisticRequest?.room === roomName
  const requestStatus: RequestStatus = isMock
    ? (previewRequestMatchesRoom ? previewRequest?.status ?? 'idle' : 'idle')
    : haRequestMatchesUser
      ? haRequestStatus
      : optimisticRequestMatchesRoom
        ? optimisticRequest?.status ?? 'idle'
        : 'idle'
  const requestEnd = formatTime(
    isMock && previewRequestMatchesRoom
      ? previewRequest?.endTime ?? '18:00'
      : !haRequestMatchesUser && optimisticRequestMatchesRoom
        ? optimisticRequest?.endTime ?? '18:00'
        : entityState(hass, entities.overtimeRequest.end, '18:00'),
    '18:00',
  )
  const requestReason = isMock && previewRequestMatchesRoom
    ? previewRequest?.reason ?? 'Room use extension'
    : !haRequestMatchesUser && optimisticRequestMatchesRoom
      ? optimisticRequest?.reason ?? 'Room use extension'
      : entityState(hass, entities.overtimeRequest.reason, 'Room use extension')
  const globalRequestPending = isMock
    ? previewRequest?.status === 'pending'
    : isOn(hass, entities.overtimeRequest.pending)
      || (!haRequestMatchesUser && optimisticRequest?.status === 'pending')
  const ownRequestPending = requestStatus === 'pending'
  const requestQueueBusy = globalRequestPending && !ownRequestPending

  useEffect(() => {
    if (!isItRoom || acProtectionTimer?.state !== 'active') return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [acProtectionTimer?.state, isItRoom])

  useEffect(() => {
    if (!isMock) return
    const sync = () => setPreviewRequest(readPreviewOvertimeRequest())
    window.addEventListener(PREVIEW_OVERTIME_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PREVIEW_OVERTIME_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [isMock])

  const notify = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2600)
  }


  useEffect(() => {
    if (!optimisticRequest) return
    const timer = window.setTimeout(() => setOptimisticRequest(null), 10000)
    return () => window.clearTimeout(timer)
  }, [optimisticRequest])

  useEffect(() => {
    const previews: Array<[boolean | null, boolean, (value: boolean | null) => void]> = [
      [previewItLight, itLightBase, setPreviewItLight],
      [previewItAc, acTargetBase, setPreviewItAc],
      [previewLeft, leftBase, setPreviewLeft],
      [previewRight, rightBase, setPreviewRight],
    ]
    const timers = previews.flatMap(([preview, actual, clear]) => {
      if (preview === null) return []
      if (preview === actual) {
        clear(null)
        return []
      }
      return [window.setTimeout(() => clear(null), 5000)]
    })
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [acTargetBase, itLightBase, leftBase, previewItAc, previewItLight, previewLeft, previewRight, rightBase])

  const toggleControl = async (key: BusyControl, scriptId: string, current: boolean, preview: (value: boolean | null) => void) => {
    if (busy || forceClosed) return
    if (key === 'ac' && (!schoolOpen || holiday)) {
      notify('AC control is available during school hours only')
      return
    }

    if (isMock) {
      preview(!current)
      notify(`${roomName} control updated in local preview`)
      return
    }

    const next = !current
    if (key === 'ac') {
      const protectionTimer = next ? entities.itRoom.acMinOffTimer : entities.itRoom.acMinOnTimer
      if (entityState(hass, protectionTimer, 'unavailable') === 'active') {
        notify(`AC ${next ? 'ON' : 'OFF'} blocked by minimum ${next ? 'OFF' : 'ON'} compressor protection. Wait for the timer to finish.`)
        return
      }
    }
    if (key !== 'ac') preview(next)
    setBusy(key)
    try {
      await callScript(hass, scriptId, { action: next ? 'on' : 'off' })
      notify(key === 'ac' ? 'AC request accepted. Command delivery continues in Home Assistant.' : 'Room control updated')
    } catch (error) {
      preview(null)
      console.error('[MWS V2] Room User control failed', error)
      notify('Could not update room control')
    } finally {
      setBusy(null)
    }
  }

  const submitOvertime = async (endTime: string, reason: string) => {
    setRequestOpen(false)

    if (isMock) {
      writePreviewOvertimeRequest({
        room: roomName,
        endTime,
        reason,
        requestedBy: 'Teacher Preview',
        requestedById: `local-${room}`,
        status: 'pending',
      })
      notify(`Request pending until ${endTime} · Awaiting NOC approval`)
      return
    }

    const request: PreviewOvertimeRequest = {
      room: roomName,
      endTime,
      reason,
      requestedBy: hass.user?.name ?? 'Home Assistant user',
      requestedById: hass.user?.id ?? 'unknown',
      status: 'pending',
      updatedAt: new Date().toISOString(),
    }
    setOptimisticRequest(request)
    setRequestSubmitting(true)
    notify('Sending overtime request…')

    try {
      await hass.callService('script', 'mws_submit_overtime_request', {
        room: roomName,
        end_time: `${endTime}:00`,
        reason,
        requested_by_name: request.requestedBy,
        requested_by_id: request.requestedById,
      })
      notify('Overtime request is pending NOC approval')
    } catch (error) {
      setOptimisticRequest(null)
      console.error('[MWS V2] Failed to submit overtime request', error)
      notify('Could not submit overtime request')
    } finally {
      setRequestSubmitting(false)
    }
  }

  const roomSummary = useMemo(() => {
    if (forceClosed) return 'Building safety override is active'
    if (holiday) return 'School holiday schedule is active'
    if (!healthy) return 'Room automation needs attention'
    if (overtimeEnabled) return `Approved overtime is active until ${overtimeEnd}`
    if (!schoolOpen) return 'Room is outside normal operating hours'
    return 'Room is ready for scheduled use'
  }, [forceClosed, healthy, holiday, overtimeEnabled, overtimeEnd, schoolOpen])

  const overtimeButtonTitle = requestSubmitting
    ? 'Sending Request…'
    : ownRequestPending
      ? 'Request Pending'
      : requestQueueBusy
        ? 'Request Queue Busy'
        : overtimeEnabled
          ? 'Extend Overtime'
          : 'Request Overtime'
  const overtimeButtonNote = requestSubmitting
    ? 'Sending your request to Home Assistant'
    : ownRequestPending
      ? `Until ${requestEnd} · Awaiting NOC approval`
      : requestQueueBusy
        ? 'Another overtime request is currently being reviewed by NOC'
        : overtimeEnabled
          ? `Current access ends at ${overtimeEnd}`
          : requestStatus === 'rejected'
            ? 'Previous request was not approved · You can submit a new request'
            : 'Ask to keep the room available beyond normal hours'

  return (
    <div className="ruv2-app room-user-template">
      <main className="ruv2-shell">
        <header className="ruv2-header">
          <div className="ruv2-title">
            <span className="ruv2-room-icon"><MwsIcon name={roomIcon} size={25} /></span>
            <div><span>Room operations</span><h1>{roomName}</h1></div>
          </div>
          <div className="ruv2-header-actions">
            <WeatherPill
              condition={weatherCondition}
              conditionLabel={weatherCondition}
              temperature={weatherTemperature}
              humidity={weatherHumidity}
              onClick={() => openHaMoreInfo(weatherEntity)}
              compact
            />
            <button
              className="room-user-theme-toggle"
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
              <MwsIcon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
            </button>
            {isMock && <span className="ruv2-preview-chip">Local Preview</span>}
          </div>
        </header>

        <section className={`ruv2-hero ${roomReady ? 'is-ready' : forceClosed ? 'is-closed' : 'is-neutral'}`}>
          <div className="ruv2-hero-status">
            <span className="ruv2-hero-icon"><MwsIcon name={roomReady ? 'check' : forceClosed ? 'power' : 'shield'} size={27} /></span>
            <div><small>{roomReady ? 'ROOM IS READY' : forceClosed ? 'ROOM CLOSED' : 'ROOM STATUS'}</small><h2>{roomReady ? 'Ready to use' : forceClosed ? 'Temporarily unavailable' : scheduleStatus}</h2><p>{roomSummary}</p></div>
          </div>
          <div className="ruv2-hero-side">
            <div className="ruv2-availability">
              <span>{overtimeEnabled ? 'OVERTIME ACCESS' : 'AVAILABLE TODAY'}</span>
              <strong>{roomAvailable ? `Until ${availableUntil}` : 'Not currently available'}</strong>
              <small>{overtimeEnabled ? 'Approved extended access' : 'Protected school schedule'}</small>
            </div>
            <div className="ruv2-mode-card">
              <span><MwsIcon name="schedule" size={17} /></span>
              <div><small>Room mode</small><strong>{operatingMode}</strong></div>
            </div>
          </div>
        </section>

        <section className="ruv2-status-grid" aria-label={`${roomName} room status`}>
          {isItRoom ? (
            <>
              <StatusPill icon="occupancy" label="Occupancy" value={itOccupancyAvailable ? (occupied ? 'Occupied' : 'Clear') : 'Unavailable'} tone={itOccupancyAvailable ? 'success' : 'warning'} />
              <StatusPill icon="light" label="Lighting" value={itLight ? 'On' : 'Off'} tone={itLight ? 'info' : 'neutral'} />
              <StatusPill icon="weather" label="Natural Light" value={itNaturalLight} tone={itNaturalLight === 'Bright' ? 'success' : itNaturalLight === 'Dim' ? 'warning' : 'info'} />
              <StatusPill icon="snow" label="AC command state" value={acProtectionActive ? `${acTarget ? 'On' : 'Off'}. ${acNextAction === 'off' ? 'Off' : 'On'} in ${acProtectionSeconds > 0 ? acCountdown : 'a moment'}` : acTarget ? 'On' : 'Off'} tone={acTarget ? 'info' : 'neutral'} />
              <StatusPill icon="overtime" label="Overtime" value={overtimeEnabled ? `Until ${overtimeEnd}` : 'Off'} tone={overtimeEnabled ? 'warning' : 'neutral'} />
            </>
          ) : (
            <>
              <StatusPill icon="light" label="Left Lighting" value={leftOn ? 'On' : 'Off'} tone={leftOn ? 'info' : 'neutral'} />
              <StatusPill icon="light" label="Right Lighting" value={rightOn ? 'On' : 'Off'} tone={rightOn ? 'info' : 'neutral'} />
              <StatusPill icon="weather" label="Natural Light" value={naturalLight} tone={naturalLight === 'Bright' ? 'success' : naturalLight === 'Dim' ? 'warning' : 'info'} />
              <StatusPill icon="overtime" label="Overtime" value={overtimeEnabled ? `Until ${overtimeEnd}` : 'Off'} tone={overtimeEnabled ? 'warning' : 'neutral'} />
            </>
          )}
        </section>

        <section className="ruv2-main-grid">
          <article className="ruv2-panel ruv2-controls">
            <div className="ruv2-panel-head"><div><span>QUICK CONTROLS</span><small>Simple controls available for this room</small></div></div>
            <div className="ruv2-control-list">
              {isItRoom ? (
                <>
                  <ToggleRow
                    icon="light"
                    label="Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : holiday ? 'Unavailable during school holidays' : !roomAvailable && !itLight ? 'Available during room access hours' : itLight ? 'Tap to turn room light off' : 'Tap to turn room light on'}
                    on={itLight}
                    disabled={forceClosed || holiday || Boolean(busy) || (!roomAvailable && !itLight)}
                    busy={busy === 'light'}
                    onClick={() => toggleControl('light', entities.roomUserActions.itLighting, itLight, setPreviewItLight)}
                  />
                  <ToggleRow
                    icon="snow"
                    label="AC"
                    note={forceClosed ? 'AC control is locked while the building is closed.' : holiday ? 'AC control is not available on school holidays.' : !schoolOpen ? 'AC control is available during school hours only.' : acProtectionActive ? acProtectionSeconds > 0 ? `Wait ${acCountdown} before turning AC ${acNextAction}.` : `Please wait before turning AC ${acNextAction}.` : busy === 'ac' ? 'Sending AC request.' : acTarget ? 'Tap to turn AC off. This shows the last command sent.' : 'Tap to turn AC on. This shows the last command sent.'}
                    on={acTarget}
                    disabled={!schoolOpen || holiday || acProtectionActive || Boolean(busy)}
                    busy={busy === 'ac'}
                    onClick={() => toggleControl('ac', entities.roomUserActions.itAc, acTarget, setPreviewItAc)}
                  />
                </>
              ) : (
                <>
                  <ToggleRow
                    icon="light"
                    label="Left Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : holiday ? 'Unavailable during school holidays' : !roomAvailable && !leftOn ? 'Available during room access hours' : leftOn ? 'Tap to turn left lighting off' : 'Tap to turn left lighting on'}
                    on={leftOn}
                    disabled={forceClosed || holiday || Boolean(busy) || (!roomAvailable && !leftOn)}
                    busy={busy === 'left'}
                    onClick={() => toggleControl('left', entities.roomUserActions.makerspaceLeftLighting, leftOn, setPreviewLeft)}
                  />
                  <ToggleRow
                    icon="light"
                    label="Right Lighting"
                    note={forceClosed ? 'Unavailable while building is Force Closed' : holiday ? 'Unavailable during school holidays' : !roomAvailable && !rightOn ? 'Available during room access hours' : rightOn ? 'Tap to turn right lighting off' : 'Tap to turn right lighting on'}
                    on={rightOn}
                    disabled={forceClosed || holiday || Boolean(busy) || (!roomAvailable && !rightOn)}
                    busy={busy === 'right'}
                    onClick={() => toggleControl('right', entities.roomUserActions.makerspaceRightLighting, rightOn, setPreviewRight)}
                  />
                </>
              )}
            </div>
          </article>

          <article className="ruv2-panel ruv2-schedule-panel">
            <div className="ruv2-panel-head"><div><span>TODAY&apos;S ACCESS</span><small>Your protected room availability</small></div></div>
            <div className="ruv2-schedule-card">
              <div><span>Building</span><strong>{forceClosed ? 'Force Closed' : schoolOpen ? 'Open Now' : 'Closed'}</strong></div>
              <div><span>Room access</span><strong>{roomAvailable ? `Until ${availableUntil}` : 'Unavailable'}</strong></div>
              <div><span>Room mode</span><strong>{operatingMode}</strong></div>
            </div>

            {requestStatus !== 'idle' && (
              <OvertimeRequestStatus status={requestStatus} endTime={requestEnd} reason={requestReason} />
            )}

            <button
              className="ruv2-overtime-button"
              type="button"
              disabled={forceClosed || holiday || ownRequestPending || requestQueueBusy || requestSubmitting}
              onClick={() => setRequestOpen(true)}
            >
              <MwsIcon name="overtime" size={19} />
              <span><strong>{overtimeButtonTitle}</strong><small>{overtimeButtonNote}</small></span>
              {!ownRequestPending && !requestQueueBusy && !requestSubmitting && <MwsIcon name="chevronRight" size={16} />}
            </button>
          </article>
        </section>

        <section className="ruv2-policy-note">
          <MwsIcon name="shield" size={18} />
          <div><strong>Protected room access</strong><span>Only everyday room controls are shown here. Building safety, diagnostics and NOC settings remain protected.</span></div>
        </section>
      </main>

      {notice && <div className="ruv2-toast" role="status">{notice}</div>}
      {requestOpen && <OvertimeRequestDialog roomName={roomName} currentClose={availableUntil} onClose={() => setRequestOpen(false)} onSubmit={submitOvertime} />}
    </div>
  )
}
