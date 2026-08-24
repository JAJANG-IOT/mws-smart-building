import { DialogHeader } from './DialogHeader'
import { MwsIcon } from './MwsIcon'

type SafetyAction = 'force-close' | 'resume'

type SafetyConfirmDialogProps = {
  action: SafetyAction
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void | Promise<void>
}

const copy = {
  'force-close': {
    icon: 'power',
    tone: 'rose' as const,
    title: 'Force Close School?',
    subtitle: 'Safety confirmation required',
    eyebrow: 'IMMEDIATE BUILDING OVERRIDE',
    description: 'Use this only when normal school operation needs to stop immediately.',
    points: [
      'The global school schedule changes to Force Closed immediately.',
      'V1.16 room packages cancel active overtime and hard-close managed rooms.',
      'Force Closed remains active until an administrator resumes the normal schedule.',
    ],
    confirmLabel: 'Force Close School',
    confirmIcon: 'power',
  },
  resume: {
    icon: 'restore',
    tone: 'blue' as const,
    title: 'Resume Normal Schedule?',
    subtitle: 'Safety confirmation required',
    eyebrow: 'RETURN TO SCHEDULE CONTROL',
    description: 'This removes the Force Closed override and returns control to the protected school schedule.',
    points: [
      'Weekday, Saturday, holiday and Early Close rules become authoritative again.',
      'Rooms only reopen if the current school schedule says the building should be operating.',
      'This does not bypass holidays, Sundays, disabled Saturdays or closed hours.',
    ],
    confirmLabel: 'Resume Normal Schedule',
    confirmIcon: 'restore',
  },
}

export function SafetyConfirmDialog({
  action,
  busy = false,
  onCancel,
  onConfirm,
}: SafetyConfirmDialogProps) {
  const details = copy[action]
  const isDanger = action === 'force-close'

  return (
    <div className="bc-safety-confirm-backdrop" role="presentation" onMouseDown={busy ? undefined : onCancel}>
      <section
        className={`bc-safety-confirm-dialog ${isDanger ? 'danger' : 'resume'}`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="bc-safety-confirm-title"
        aria-describedby="bc-safety-confirm-description"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <DialogHeader
          icon={details.icon}
          title={details.title}
          subtitle={details.subtitle}
          onClose={onCancel}
          tone={details.tone}
        />

        <div className="bc-safety-confirm-hero">
          <span className="bc-safety-confirm-symbol" aria-hidden="true">
            <MwsIcon name={details.icon} size={28} />
          </span>
          <div>
            <span className="bc-safety-confirm-eyebrow">{details.eyebrow}</span>
            <h3 id="bc-safety-confirm-title">{isDanger ? 'Close the building now' : 'Restore schedule control'}</h3>
            <p id="bc-safety-confirm-description">{details.description}</p>
          </div>
        </div>

        <div className="bc-safety-confirm-points">
          {details.points.map((point) => (
            <div key={point}>
              <span><MwsIcon name={isDanger ? 'alert' : 'shield'} size={16} /></span>
              <p>{point}</p>
            </div>
          ))}
        </div>

        <div className="bc-safety-confirm-note">
          <MwsIcon name="info" size={17} />
          <span>{isDanger ? 'This action is persistent and will not reset automatically.' : 'Home Assistant will recalculate the effective operating state immediately.'}</span>
        </div>

        <footer className="bc-safety-confirm-actions">
          <button className="secondary" type="button" disabled={busy} onClick={onCancel}>Cancel</button>
          <button
            className={isDanger ? 'danger' : 'primary'}
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
          >
            <MwsIcon name={details.confirmIcon} size={18} />
            {busy ? 'Applying…' : details.confirmLabel}
          </button>
        </footer>
      </section>
    </div>
  )
}
