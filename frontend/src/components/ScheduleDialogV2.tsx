import { useState } from 'react'
import { DialogHeader } from './DialogHeader'
import { MwsIcon } from './MwsIcon'
import { TimePickerDialog } from './TimePickerDialog'
import { useDialogFocus } from './useDialogFocus'

type TimeKey = 'weekdayClose' | 'saturdayClose' | 'earlyCloseTime'
type TimeTone = 'blue' | 'gold' | 'rose' | 'neutral'
type PickerState = {
  key: TimeKey
  title: string
  subtitle: string
  value: string
  tone: TimeTone
} | null

type ScheduleDialogV2Props = {
  weekdayClose: string
  saturdayOpen: boolean
  saturdayClose: string
  effectiveClose: string
  earlyClose: boolean
  earlyCloseTime: string
  holiday: boolean
  forceClosed: boolean
  busyToggle?: 'saturdayOpen' | 'earlyClose' | null
  onClose: () => void
  onSetWeekdayClose: (value: string) => void | Promise<void>
  onToggleSaturday: () => void | Promise<void>
  onSetSaturdayClose: (value: string) => void | Promise<void>
  onToggleEarlyClose: () => void | Promise<void>
  onSetEarlyCloseTime: (value: string) => void | Promise<void>
  onOpenHoliday: () => void
}

function ToggleSwitch({ value, busy }: { value: boolean; busy?: boolean }) {
  return (
    <span className={`bcv2-schedule-switch ${value ? 'is-on' : ''} ${busy ? 'is-busy' : ''}`.trim()} aria-hidden="true">
      <span />
    </span>
  )
}

export function ScheduleDialogV2({
  weekdayClose,
  saturdayOpen,
  saturdayClose,
  effectiveClose,
  earlyClose,
  earlyCloseTime,
  holiday,
  forceClosed,
  busyToggle = null,
  onClose,
  onSetWeekdayClose,
  onToggleSaturday,
  onSetSaturdayClose,
  onToggleEarlyClose,
  onSetEarlyCloseTime,
  onOpenHoliday,
}: ScheduleDialogV2Props) {
  const [picker, setPicker] = useState<PickerState>(null)
  const dialogRef = useDialogFocus<HTMLElement>({ paused: Boolean(picker), onClose })

  const openPicker = (
    key: TimeKey,
    title: string,
    subtitle: string,
    value: string,
    tone: TimeTone,
  ) => setPicker({ key, title, subtitle, value, tone })

  const confirmPicker = async (value: string) => {
    if (!picker) return
    if (picker.key === 'weekdayClose') await onSetWeekdayClose(value)
    if (picker.key === 'saturdayClose') await onSetSaturdayClose(value)
    if (picker.key === 'earlyCloseTime') await onSetEarlyCloseTime(value)
    setPicker(null)
  }

  return (
    <>
      <div className="bcv2-schedule-backdrop" role="presentation" onMouseDown={onClose}>
        <section ref={dialogRef} className="bcv2-schedule-dialog" role="dialog" aria-modal="true" aria-label="School Schedule" onMouseDown={(event) => event.stopPropagation()}>
          <DialogHeader
            icon="schedule"
            title="School Schedule"
            subtitle="Protected operating hours and daily overrides"
            onClose={onClose}
            tone="blue"
          />

          <div className="bcv2-schedule-live">
            <div>
              <span>Effective close today</span>
              <strong>{effectiveClose}</strong>
              <small>{forceClosed ? 'Force Close is currently authoritative' : 'Calculated by Home Assistant schedule logic'}</small>
            </div>
            <span className={`bcv2-schedule-live-state ${forceClosed ? 'is-danger' : ''}`}>
              <MwsIcon name={forceClosed ? 'power' : 'shield'} size={16} />
              {forceClosed ? 'Force Closed' : 'Protected'}
            </span>
          </div>

          <section className="bcv2-schedule-section">
            <div className="bcv2-schedule-section-head">
              <div>
                <span>REGULAR SCHEDULE</span>
                <small>Default weekly operating hours</small>
              </div>
            </div>

            <div className="bcv2-schedule-list">
              <button className="bcv2-schedule-row" type="button" onClick={() => openPicker('weekdayClose', 'Weekday Close', 'Default Monday–Friday closing time', weekdayClose, 'blue')}>
                <span className="bcv2-schedule-row-icon is-blue"><MwsIcon name="clock" size={18} /></span>
                <span className="bcv2-schedule-row-copy"><strong>Weekday Close</strong><small>Monday–Friday</small></span>
                <span className="bcv2-schedule-row-value">{weekdayClose}</span>
                <MwsIcon name="chevronRight" size={15} />
              </button>

              <button className="bcv2-schedule-row" type="button" disabled={busyToggle !== null} aria-pressed={saturdayOpen} onClick={() => void onToggleSaturday()}>
                <span className="bcv2-schedule-row-icon is-blue"><MwsIcon name="calendar" size={18} /></span>
                <span className="bcv2-schedule-row-copy"><strong>Saturday School</strong><small>{saturdayOpen ? `Enabled · closes at ${saturdayClose}` : 'Allow scheduled operation on Saturday'}</small></span>
                <span className="bcv2-schedule-row-value">{busyToggle === 'saturdayOpen' ? 'Updating…' : saturdayOpen ? 'On' : 'Off'}</span>
                <ToggleSwitch value={saturdayOpen} busy={busyToggle === 'saturdayOpen'} />
              </button>

              {saturdayOpen && (
                <button className="bcv2-schedule-row bcv2-schedule-row-reveal" type="button" onClick={() => openPicker('saturdayClose', 'Saturday Close', 'Closing time used when Saturday School is enabled', saturdayClose, 'gold')}>
                  <span className="bcv2-schedule-row-icon is-gold"><MwsIcon name="clock" size={18} /></span>
                  <span className="bcv2-schedule-row-copy"><strong>Saturday Close</strong><small>Saturday closing time</small></span>
                  <span className="bcv2-schedule-row-value is-gold-value">{saturdayClose}</span>
                  <MwsIcon name="chevronRight" size={15} />
                </button>
              )}
            </div>
          </section>

          <section className="bcv2-schedule-section">
            <div className="bcv2-schedule-section-head">
              <div>
                <span>TODAY OVERRIDE</span>
                <small>Temporary settings for the current day</small>
              </div>
            </div>

            <div className="bcv2-schedule-list">
              <button className="bcv2-schedule-row" type="button" disabled={busyToggle !== null} aria-pressed={earlyClose} onClick={() => void onToggleEarlyClose()}>
                <span className="bcv2-schedule-row-icon is-gold"><MwsIcon name="timer" size={18} /></span>
                <span className="bcv2-schedule-row-copy"><strong>Early Close Today</strong><small>{earlyClose ? `Enabled · closes at ${earlyCloseTime}` : 'Enable a one-day closing-time override'}</small></span>
                <span className="bcv2-schedule-row-value">{busyToggle === 'earlyClose' ? 'Updating…' : earlyClose ? 'On' : 'Off'}</span>
                <ToggleSwitch value={earlyClose} busy={busyToggle === 'earlyClose'} />
              </button>

              {earlyClose && (
                <button className="bcv2-schedule-row bcv2-schedule-row-reveal" type="button" onClick={() => openPicker('earlyCloseTime', 'Early Close Time', 'Closing time used by today’s override', earlyCloseTime, 'gold')}>
                  <span className="bcv2-schedule-row-icon is-gold"><MwsIcon name="clock" size={18} /></span>
                  <span className="bcv2-schedule-row-copy"><strong>Early Close Time</strong><small>Override closing time for today</small></span>
                  <span className="bcv2-schedule-row-value is-gold-value">{earlyCloseTime}</span>
                  <MwsIcon name="chevronRight" size={15} />
                </button>
              )}

              <button className="bcv2-schedule-row" type="button" onClick={onOpenHoliday}>
                <span className="bcv2-schedule-row-icon is-neutral"><MwsIcon name="calendar" size={18} /></span>
                <span className="bcv2-schedule-row-copy"><strong>School Holiday</strong><small>Open the Home Assistant school calendar</small></span>
                <span className={`bcv2-schedule-row-value ${holiday ? 'is-holiday' : ''}`}>{holiday ? 'Active' : 'Clear'}</span>
                <MwsIcon name="chevronRight" size={15} />
              </button>
            </div>
          </section>

          <div className="bcv2-schedule-note">
            <MwsIcon name="info" size={16} />
            <span>{forceClosed ? 'Schedule changes are saved, but rooms stay closed until Normal Schedule is resumed.' : 'Changes are written directly to Home Assistant and become the new protected schedule values.'}</span>
          </div>
        </section>
      </div>

      {picker && (
        <TimePickerDialog
          title={picker.title}
          subtitle={picker.subtitle}
          value={picker.value}
          tone={picker.tone}
          onCancel={() => setPicker(null)}
          onConfirm={confirmPicker}
        />
      )}
    </>
  )
}
