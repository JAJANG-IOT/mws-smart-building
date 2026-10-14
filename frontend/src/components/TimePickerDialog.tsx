import { useMemo, useState, type WheelEvent } from 'react'
import { DialogHeader } from './DialogHeader'
import { useDialogFocus } from './useDialogFocus'

type TimePickerDialogProps = {
  title: string
  subtitle: string
  value: string
  onCancel: () => void
  onConfirm: (value: string) => void | Promise<void>
  tone?: 'blue' | 'gold' | 'rose' | 'neutral'
}

const pad = (value: number) => String(value).padStart(2, '0')
const wrap = (value: number, max: number) => ((value % max) + max) % max

function parseTime(value: string) {
  const match = value.match(/(\d{1,2}):(\d{2})/)
  return {
    hour: wrap(Number(match?.[1] ?? 16), 24),
    minute: wrap(Number(match?.[2] ?? 0), 60),
  }
}

export function TimePickerDialog({
  title,
  subtitle,
  value,
  onCancel,
  onConfirm,
  tone = 'blue',
}: TimePickerDialogProps) {
  const initial = useMemo(() => parseTime(value), [value])
  const [hour, setHour] = useState(initial.hour)
  const [minute, setMinute] = useState(initial.minute)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useDialogFocus<HTMLElement>({ closeDisabled: saving, onClose: onCancel })

  const hourOptions = [-2, -1, 0, 1, 2].map((offset) => wrap(hour + offset, 24))
  const minuteOptions = [-10, -5, 0, 5, 10].map((offset) => wrap(minute + offset, 60))

  const stepHour = (delta: number) => {
    if (!saving) setHour((current) => wrap(current + delta, 24))
  }

  const stepMinute = (delta: number) => {
    if (!saving) setMinute((current) => wrap(current + delta, 60))
  }

  const handleHourWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    stepHour(event.deltaY > 0 ? 1 : -1)
  }

  const handleMinuteWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault()
    stepMinute(event.deltaY > 0 ? 5 : -5)
  }

  const selectedValue = `${pad(hour)}:${pad(minute)}`

  const confirm = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await onConfirm(selectedValue)
    } catch (cause) {
      console.error('[MWS] Failed to save time', cause)
      setError('Could not save this time. Please try again.')
      setSaving(false)
    }
  }

  return (
    <div className="bc-time-backdrop" role="presentation" onMouseDown={() => !saving && onCancel()}>
      <section ref={dialogRef} className={`bc-time-dialog tone-${tone}`} role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <DialogHeader icon="clock" title={title} subtitle={subtitle} onClose={() => !saving && onCancel()} tone={tone} />

        <div className="bc-time-selected">
          <span>SELECTED TIME</span>
          <strong>{selectedValue}</strong>
        </div>

        <div className="bc-time-wheel" aria-label="24 hour time picker" aria-busy={saving}>
          <div className="bc-time-column" onWheel={handleHourWheel}>
            {hourOptions.map((option, index) => (
              <button
                key={`${option}-${index}`}
                className={index === 2 ? 'selected' : ''}
                type="button"
                disabled={saving}
                data-dialog-autofocus={index === 2 || undefined}
                onClick={() => setHour(option)}
                aria-label={`Hour ${pad(option)}`}
              >
                {pad(option)}
              </button>
            ))}
          </div>

          <div className="bc-time-separator" aria-hidden="true">:</div>

          <div className="bc-time-column" onWheel={handleMinuteWheel}>
            {minuteOptions.map((option, index) => (
              <button
                key={`${option}-${index}`}
                className={index === 2 ? 'selected' : ''}
                type="button"
                disabled={saving}
                onClick={() => setMinute(option)}
                aria-label={`Minute ${pad(option)}`}
              >
                {pad(option)}
              </button>
            ))}
          </div>
        </div>

        <p className="bc-time-help">24-hour format · 5 minute intervals · scroll or tap to adjust</p>
        {error && <p className="bc-time-error" role="alert">{error}</p>}

        <footer className="bc-time-actions">
          <button className="secondary" type="button" disabled={saving} onClick={onCancel}>Cancel</button>
          <button className="primary" type="button" disabled={saving} onClick={confirm}>{saving ? 'Saving…' : 'Set Time'}</button>
        </footer>
      </section>
    </div>
  )
}
