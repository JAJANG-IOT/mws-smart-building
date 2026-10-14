import { useEffect, useState } from 'react'
import { MwsIcon } from './MwsIcon'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { entityState, isOn } from '../ha/selectors'
import { callScript } from '../ha/services'
import '../styles/automation-settings-v2.css'

type PreviewNumbers = Record<string, number>

type TimerRowProps = {
  icon: string
  label: string
  description: string
  value: number
  min: number
  max: number
  step: number
  disabled?: boolean
  busy?: boolean
  onChange: (value: number) => void
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function TimerRow({
  icon,
  label,
  description,
  value,
  min,
  max,
  step,
  disabled,
  busy,
  onChange,
}: TimerRowProps) {
  return (
    <div className={`mws-auto-setting-row ${disabled ? 'is-disabled' : ''}`}>
      <span className="mws-auto-setting-icon"><MwsIcon name={icon} size={19} /></span>
      <div className="mws-auto-setting-copy">
        <strong>{label}</strong>
        <small>{description}</small>
      </div>
      <div className="mws-auto-stepper" aria-label={`${label} minutes`}>
        <button
          type="button"
          disabled={disabled || busy || value <= min}
          onClick={() => onChange(clamp(value - step, min, max))}
          aria-label={`Decrease ${label}`}
        >
          −
        </button>
        <span><b>{Math.round(value)}</b><small>min</small></span>
        <button
          type="button"
          disabled={disabled || busy || value >= max}
          onClick={() => onChange(clamp(value + step, min, max))}
          aria-label={`Increase ${label}`}
        >
          +
        </button>
      </div>
    </div>
  )
}

export function AutomationSettingsLauncher() {
  const { hass, isMock } = useHass()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [previewNumbers, setPreviewNumbers] = useState<PreviewNumbers>({})
  const [previewMakerAutoOff, setPreviewMakerAutoOff] = useState<boolean | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  const numberValue = (entityId: string, fallback: number) => {
    if (previewNumbers[entityId] !== undefined) return previewNumbers[entityId]
    const parsed = Number(entityState(hass, entityId, String(fallback)))
    return Number.isFinite(parsed) ? parsed : fallback
  }

  const itSchoolVacancy = numberValue(entities.itRoom.schoolVacancyMinutes, 60)
  const itOvertimeVacancy = numberValue(entities.itRoom.overtimeVacancyMinutes, 30)
  const itRoomIdle = numberValue(entities.itRoom.roomIdleMinutes, 15)
  const makerAutoOffMinutes = numberValue(entities.makerspace.lampAutoOffMinutes, 120)

  const makerAutoOffEntityAvailable = Boolean(hass.states[entities.makerspace.lampAutoOffEnabled])
  const makerAutoOffBase = makerAutoOffEntityAvailable
    ? isOn(hass, entities.makerspace.lampAutoOffEnabled)
    : true
  const makerAutoOff = previewMakerAutoOff ?? makerAutoOffBase

  const makerLeftTimer = entityState(hass, entities.makerspace.leftLampAutoOffTimer, 'idle')
  const makerRightTimer = entityState(hass, entities.makerspace.rightLampAutoOffTimer, 'idle')
  const itLampTimer = entityState(hass, entities.itRoom.lampAutoOffTimer, 'idle')

  const flashNotice = (message: string) => {
    setNotice(message)
    window.setTimeout(() => setNotice((current) => (current === message ? null : current)), 2400)
  }

  const changeNumber = async (entityId: string, action: string, value: number, label: string) => {
    if (busy) return

    if (isMock) {
      setPreviewNumbers((current) => ({ ...current, [entityId]: value }))
      flashNotice(`${label} set to ${value} min in local preview`)
      return
    }

    setBusy(entityId)
    try {
      await callScript(hass, entities.nocActions.automationTimers, { action, minutes: value })
      flashNotice(`${label} updated`)
    } catch (error) {
      console.error(`[MWS V2] Failed to update ${label}`, error)
      flashNotice(`Could not update ${label}`)
    } finally {
      setBusy(null)
    }
  }

  const toggleMakerAutoOff = async () => {
    if (busy) return

    if (isMock) {
      setPreviewMakerAutoOff(!makerAutoOff)
      flashNotice(`Makerspace auto-off ${makerAutoOff ? 'disabled' : 'enabled'} in local preview`)
      return
    }

    setBusy(entities.makerspace.lampAutoOffEnabled)
    try {
      await callScript(hass, entities.nocActions.automationTimers, {
        action: 'makerspace_auto_off_toggle',
      })
      flashNotice('Makerspace auto-off updated')
    } catch (error) {
      console.error('[MWS V2] Failed to toggle Makerspace auto-off', error)
      flashNotice('Could not update Makerspace auto-off')
    } finally {
      setBusy(null)
    }
  }

  const openHaSettings = () => {
    if (isMock) {
      flashNotice('Home Assistant Settings opens when this panel is running inside HAOS')
      return
    }

    const target = '/config/dashboard'
    try {
      if (window.parent !== window) {
        window.parent.location.assign(target)
        return
      }
      window.location.assign(target)
    } catch {
      window.location.assign(target)
    }
  }

  return (
    <>
      <button className="mws-settings-launcher" type="button" onClick={() => setOpen(true)} aria-label="Automation and Home Assistant settings">
        <MwsIcon name="settings" size={19} />
        <span>Settings</span>
      </button>

      {open && (
        <div className="mws-auto-settings-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
          <section className="mws-auto-settings-dialog" role="dialog" aria-modal="true" aria-label="Automation timer settings" onMouseDown={(event) => event.stopPropagation()}>
            <header className="mws-auto-settings-head">
              <div className="mws-auto-settings-title">
                <span><MwsIcon name="settings" size={21} /></span>
                <div>
                  <small>AUTOMATION SETTINGS</small>
                  <h2>Room timers</h2>
                  <p>Configure the automatic lamp timers for every managed room.</p>
                </div>
              </div>
              <button type="button" className="mws-auto-settings-close" onClick={() => setOpen(false)} aria-label="Close settings">
                <MwsIcon name="close" size={18} />
              </button>
            </header>

            <div className="mws-auto-settings-body">
              <section className="mws-auto-room-section">
                <div className="mws-auto-room-heading">
                  <span className="is-blue"><MwsIcon name="itRoom" size={21} /></span>
                  <div>
                    <h3>IT Room</h3>
                    <p>Presence-based vacancy control. Detected presence immediately cancels the active vacancy timer.</p>
                  </div>
                  <span className={`mws-auto-timer-state is-${itLampTimer === 'active' ? 'active' : 'idle'}`}>{itLampTimer === 'active' ? 'Timer active' : 'Timer idle'}</span>
                </div>

                <div className="mws-auto-settings-list">
                  <TimerRow
                    icon="light"
                    label="School Hours lamp auto-off"
                    description="No presence before an automation-owned lamp switches off."
                    value={itSchoolVacancy}
                    min={15}
                    max={180}
                    step={5}
                    busy={busy === entities.itRoom.schoolVacancyMinutes}
                    onChange={(value) => changeNumber(entities.itRoom.schoolVacancyMinutes, 'it_school_vacancy', value, 'IT Room School Hours auto-off')}
                  />
                  <TimerRow
                    icon="overtime"
                    label="Overtime lamp auto-off"
                    description="Shorter vacancy timer used during approved overtime."
                    value={itOvertimeVacancy}
                    min={15}
                    max={120}
                    step={5}
                    busy={busy === entities.itRoom.overtimeVacancyMinutes}
                    onChange={(value) => changeNumber(entities.itRoom.overtimeVacancyMinutes, 'it_overtime_vacancy', value, 'IT Room Overtime auto-off')}
                  />
                  <TimerRow
                    icon="occupancy"
                    label="Room idle detection"
                    description="Marks the room idle after continuous no-motion and controls re-entry behaviour."
                    value={itRoomIdle}
                    min={5}
                    max={60}
                    step={5}
                    busy={busy === entities.itRoom.roomIdleMinutes}
                    onChange={(value) => changeNumber(entities.itRoom.roomIdleMinutes, 'it_room_idle', value, 'IT Room idle detection')}
                  />
                </div>

                <div className="mws-auto-room-note">
                  <MwsIcon name="info" size={15} />
                  <span>IT Room currently protects recent manual lamp choices. The vacancy auto-off values above control lamps owned by automation.</span>
                </div>
              </section>

              <section className="mws-auto-room-section">
                <div className="mws-auto-room-heading">
                  <span className="is-gold"><MwsIcon name="makerspace" size={21} /></span>
                  <div>
                    <h3>Makerspace</h3>
                    <p>No PIR sensor. Each lamp gets a maximum ON-time starting whenever it turns on, manually or automatically.</p>
                  </div>
                  <div className="mws-auto-dual-state" aria-label="Makerspace timer states">
                    <span className={makerLeftTimer === 'active' ? 'is-active' : ''}>L {makerLeftTimer === 'active' ? 'Active' : 'Idle'}</span>
                    <span className={makerRightTimer === 'active' ? 'is-active' : ''}>R {makerRightTimer === 'active' ? 'Active' : 'Idle'}</span>
                  </div>
                </div>

                <div className="mws-auto-toggle-row">
                  <span className="mws-auto-setting-icon"><MwsIcon name="timer" size={19} /></span>
                  <div className="mws-auto-setting-copy">
                    <strong>Universal lamp auto-off</strong>
                    <small>Applies to both manual and automation-driven lamp ON events.</small>
                  </div>
                  <button
                    type="button"
                    className={`mws-auto-toggle ${makerAutoOff ? 'is-on' : ''}`}
                    disabled={busy === entities.makerspace.lampAutoOffEnabled}
                    onClick={toggleMakerAutoOff}
                    aria-pressed={makerAutoOff}
                  >
                    <span />
                    <b>{makerAutoOff ? 'ON' : 'OFF'}</b>
                  </button>
                </div>

                <div className="mws-auto-settings-list">
                  <TimerRow
                    icon="clock"
                    label="Maximum lamp ON time"
                    description="Timer starts separately for each lamp from the moment that lamp turns on."
                    value={makerAutoOffMinutes}
                    min={15}
                    max={240}
                    step={15}
                    disabled={!makerAutoOff}
                    busy={busy === entities.makerspace.lampAutoOffMinutes}
                    onChange={(value) => changeNumber(entities.makerspace.lampAutoOffMinutes, 'makerspace_auto_off_minutes', value, 'Makerspace maximum lamp ON time')}
                  />
                </div>
              </section>
            </div>

            <footer className="mws-auto-settings-footer">
              <div>
                <strong>Need advanced configuration?</strong>
                <small>Open the native Home Assistant Settings page for devices, entities, automations and system configuration.</small>
              </div>
              <button className="mws-ha-settings-button" type="button" onClick={openHaSettings}>
                <MwsIcon name="settings" size={17} />
                Home Assistant Settings
                <MwsIcon name="arrow" size={15} />
              </button>
            </footer>
          </section>
        </div>
      )}

      {notice && <div className="mws-auto-settings-toast" role="status">{notice}</div>}
    </>
  )
}
