import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { MwsIcon } from './MwsIcon'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { hasRoomTimerFault } from '../preview/failurePreview'
import '../styles/v2-room-timer-dock.css'

type RoomTimerDockProps = {
  room: 'it-room' | 'makerspace'
}

type TimerView = {
  label: string
  state: 'active' | 'paused' | 'idle' | 'missing'
  remainingSeconds: number | null
  durationSeconds: number | null
  icon: string
}

function parseDuration(value: unknown) {
  if (typeof value !== 'string') return null
  const parts = value.split(':').map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isFinite(part))) return null
  return Math.max(0, parts[0] * 3600 + parts[1] * 60 + parts[2])
}

function formatCountdown(seconds: number | null) {
  if (seconds === null) return '—'
  const safe = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safe / 3600)
  const minutes = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

function normalizeTimer(timer: TimerView): TimerView {
  if (timer.state === 'active' && timer.remainingSeconds !== null && timer.remainingSeconds <= 0) {
    return { ...timer, state: 'idle', remainingSeconds: null }
  }
  return timer
}

function isTimerActive(timer: TimerView) {
  return timer.state === 'active' && (timer.remainingSeconds === null || timer.remainingSeconds > 0)
}

function readTimer(
  hass: ReturnType<typeof useHass>['hass'],
  entityId: string,
  label: string,
  icon: string,
  now: number,
): TimerView {
  const entity = hass.states[entityId]
  if (!entity || ['unavailable', 'unknown'].includes(String(entity.state).toLowerCase())) {
    return { label, state: 'missing', remainingSeconds: null, durationSeconds: null, icon }
  }

  const rawState = String(entity.state || 'idle').toLowerCase()
  const state: TimerView['state'] = rawState === 'active' ? 'active' : rawState === 'paused' ? 'paused' : 'idle'
  const durationSeconds = parseDuration(entity.attributes?.duration)
  let remainingSeconds = parseDuration(entity.attributes?.remaining)

  const finishesAt = entity.attributes?.finishes_at
  if (state === 'active' && typeof finishesAt === 'string') {
    const finishMs = Date.parse(finishesAt)
    if (Number.isFinite(finishMs)) remainingSeconds = Math.max(0, Math.ceil((finishMs - now) / 1000))
  }

  return normalizeTimer({ label, state, remainingSeconds, durationSeconds, icon })
}

function TimerItem({ timer }: { timer: TimerView }) {
  const active = isTimerActive(timer)
  const paused = timer.state === 'paused'
  const progress = active && timer.durationSeconds && timer.remainingSeconds !== null
    ? Math.min(100, Math.max(0, ((timer.durationSeconds - timer.remainingSeconds) / timer.durationSeconds) * 100))
    : 0

  const status = timer.state === 'missing'
    ? 'Timer entity unavailable or not installed'
    : active
      ? 'remaining'
      : paused
        ? 'paused'
        : 'Timer idle'

  return (
    <div className={`mws-room-timer-item is-${active ? 'active' : timer.state}`}>
      <span className="mws-room-timer-icon"><MwsIcon name={timer.icon} size={17} /></span>
      <div className="mws-room-timer-copy">
        <strong>{timer.label}</strong>
        <small>{status}</small>
        {active && <span className="mws-room-timer-progress" aria-hidden="true"><i style={{ width: `${progress}%` }} /></span>}
      </div>
      <div className="mws-room-timer-value">
        {active || paused ? <b>{formatCountdown(timer.remainingSeconds)}</b> : <b>{timer.state === 'missing' ? 'Unavailable' : 'Idle'}</b>}
        {active && <span>LIVE</span>}
      </div>
    </div>
  )
}

function findRoomContentGrid() {
  const panel = document.querySelector('mws-building-panel') as (HTMLElement & { shadowRoot: ShadowRoot | null }) | null
  const root: Document | ShadowRoot = panel?.shadowRoot ?? document
  return root.querySelector<HTMLElement>('.rcv2-content-grid')
}

export function RoomTimerDock({ room }: RoomTimerDockProps) {
  const { hass, isMock } = useHass()
  const [now, setNow] = useState(() => Date.now())
  const [expanded, setExpanded] = useState(true)
  const [mountNode, setMountNode] = useState<HTMLElement | null>(null)
  const mockStartedAt = useRef(Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    let host: HTMLDivElement | null = null
    let frame = 0

    const mount = () => {
      if (cancelled) return
      const contentGrid = findRoomContentGrid()
      const shell = contentGrid?.parentElement

      if (!contentGrid || !shell) {
        frame = window.requestAnimationFrame(mount)
        return
      }

      host = document.createElement('div')
      host.className = 'mws-room-timer-host'
      shell.insertBefore(host, contentGrid)
      setMountNode(host)
    }

    mount()

    return () => {
      cancelled = true
      if (frame) window.cancelAnimationFrame(frame)
      setMountNode(null)
      host?.remove()
    }
  }, [room])

  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 760px)').matches
    setExpanded(!mobile)
  }, [room])

  const timers = useMemo<TimerView[]>(() => {
    if (isMock) {
      if (hasRoomTimerFault(room)) {
        return room === 'it-room'
          ? [
              { label: 'Lamp Auto-Off', state: 'missing', remainingSeconds: null, durationSeconds: null, icon: 'light' },
              { label: 'Room Idle', state: 'missing', remainingSeconds: null, durationSeconds: null, icon: 'occupancy' },
            ]
          : [
              { label: 'Left Lamp Auto-Off', state: 'missing', remainingSeconds: null, durationSeconds: null, icon: 'light' },
              { label: 'Right Lamp Auto-Off', state: 'missing', remainingSeconds: null, durationSeconds: null, icon: 'light' },
            ]
      }

      const elapsed = Math.floor((now - mockStartedAt.current) / 1000)
      if (room === 'it-room') {
        return [
          normalizeTimer({ label: 'Lamp Auto-Off', state: 'active', remainingSeconds: Math.max(0, 42 * 60 - elapsed), durationSeconds: 60 * 60, icon: 'light' }),
          { label: 'Room Idle', state: 'idle', remainingSeconds: null, durationSeconds: 15 * 60, icon: 'occupancy' },
          { label: 'AC Min ON', state: 'idle', remainingSeconds: null, durationSeconds: 3 * 60, icon: 'snow' },
          { label: 'AC Min OFF', state: 'idle', remainingSeconds: null, durationSeconds: 3 * 60, icon: 'snow' },
          { label: 'AC Max Runtime', state: 'idle', remainingSeconds: null, durationSeconds: 10 * 60 * 60, icon: 'timer' },
        ]
      }

      return [
        { label: 'Left Lamp Auto-Off', state: 'idle', remainingSeconds: null, durationSeconds: 120 * 60, icon: 'light' },
        normalizeTimer({ label: 'Right Lamp Auto-Off', state: 'active', remainingSeconds: Math.max(0, 84 * 60 - elapsed), durationSeconds: 120 * 60, icon: 'light' }),
      ]
    }

    if (room === 'it-room') {
      return [
        readTimer(hass, entities.itRoom.lampAutoOffTimer, 'Lamp Auto-Off', 'light', now),
        readTimer(hass, entities.itRoom.roomIdleTimer, 'Room Idle', 'occupancy', now),
        readTimer(hass, entities.itRoom.acMinOnTimer, 'AC Min ON', 'snow', now),
        readTimer(hass, entities.itRoom.acMinOffTimer, 'AC Min OFF', 'snow', now),
        readTimer(hass, entities.itRoom.acMaxRuntimeTimer, 'AC Max Runtime', 'timer', now),
      ]
    }

    return [
      readTimer(hass, entities.makerspace.leftLampAutoOffTimer, 'Left Lamp Auto-Off', 'light', now),
      readTimer(hass, entities.makerspace.rightLampAutoOffTimer, 'Right Lamp Auto-Off', 'light', now),
    ]
  }, [hass, isMock, now, room])

  const activeCount = timers.filter(isTimerActive).length
  const missingCount = timers.filter((timer) => timer.state === 'missing').length
  const summary = missingCount
    ? `${missingCount} unavailable`
    : activeCount
      ? `${activeCount} active`
      : 'All timers idle'

  const dock = (
    <aside className={`mws-room-timer-dock ${expanded ? 'is-expanded' : 'is-collapsed'} ${missingCount ? 'has-missing' : ''}`} aria-label="Live room automation timers">
      <button className="mws-room-timer-summary" type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded}>
        <span className={`mws-room-timer-live-dot ${activeCount ? 'is-active' : ''} ${missingCount ? 'is-warning' : ''}`} />
        <span><strong>Automation Timers</strong><small>{summary}</small></span>
        <MwsIcon name={expanded ? 'close' : 'timer'} size={16} />
      </button>

      {expanded && (
        <div className="mws-room-timer-list">
          {timers.map((timer) => <TimerItem key={timer.label} timer={timer} />)}
        </div>
      )}
    </aside>
  )

  return mountNode ? createPortal(dock, mountNode) : null
}
