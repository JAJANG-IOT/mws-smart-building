import { DialogHeader } from './DialogHeader'
import { MwsIcon } from './MwsIcon'
import { useDialogFocus } from './useDialogFocus'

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
      'Building schedule changes to Force Closed immediately.',
      'Active room overtime is cancelled and managed rooms close safely.',
      'Force Closed stays active until an administrator resumes the schedule.',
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
      'Weekday, Saturday, holiday and Early Close rules become active again.',
      'Rooms reopen only when the current school schedule allows operation.',
      'Holidays, Sundays and closed hours remain protected.',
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
  const dialogRef = useDialogFocus<HTMLElement>({ closeDisabled: busy, onClose: onCancel })

  return (
    <div className="bc-safety-confirm-backdrop" role="presentation" onMouseDown={busy ? undefined : onCancel}>
      <section
        ref={dialogRef}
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
          <span>{isDanger ? 'This action stays active until it is manually resumed.' : 'Home Assistant recalculates the building state immediately.'}</span>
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
