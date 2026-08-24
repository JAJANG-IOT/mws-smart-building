import { useMemo, useState, type WheelEvent } from 'react'
import { DialogHeader } from './DialogHeader'

type TimePickerDialogProps = {
  title: string
  subtitle: string
  value: string
  onCancel: () => void
  onConfirm: (value: string) => void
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

  const hourOptions = [-2, -1, 0, 1, 2].map((offset) => wrap(hour + offset, 24))
  const minuteOptions = [-10, -5, 0, 5, 10].map((offset) => wrap(minute + offset, 60))

  const stepHour = (delta: number) => setHour((current) => wrap(current + delta, 24))
  const stepMinute = (delta: number) => setMinute((current) => wrap(current + delta, 60))

  const handleHourWheel = (event: WheelEvent<HTMLDivElement>) => {
    stepHour(event.deltaY > 0 ? 1 : -1)
  }

  const handleMinuteWheel = (event: WheelEvent<HTMLDivElement>) => {
    stepMinute(event.deltaY > 0 ? 5 : -5)
  }

  const selectedValue = `${pad(hour)}:${pad(minute)}`

  return (
    <div className="bc-time-backdrop" role="presentation" onMouseDown={onCancel}>
      <section className="bc-time-dialog" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(event) => event.stopPropagation()}>
        <DialogHeader icon="clock" title={title} subtitle={subtitle} onClose={onCancel} tone={tone} />

        <div className="bc-time-selected">
          <span>SELECTED TIME</span>
          <strong>{selectedValue}</strong>
        </div>

        <div className="bc-time-wheel" aria-label="24 hour time picker">
          <div className="bc-time-column" onWheel={handleHourWheel}>
            {hourOptions.map((option, index) => (
              <button
                key={`${option}-${index}`}
                className={index === 2 ? 'selected' : ''}
                type="button"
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
                onClick={() => setMinute(option)}
                aria-label={`Minute ${pad(option)}`}
              >
                {pad(option)}
              </button>
            ))}
          </div>
        </div>

        <p className="bc-time-help">Scroll, swipe, or tap a value · 24-hour format</p>

        <footer className="bc-time-actions">
          <button className="secondary" type="button" onClick={onCancel}>Cancel</button>
          <button className="primary" type="button" onClick={() => onConfirm(selectedValue)}>Set Time</button>
        </footer>
      </section>
    </div>
  )
}
