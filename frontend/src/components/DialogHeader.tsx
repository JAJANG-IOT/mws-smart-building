import { MwsIcon } from './MwsIcon'

type DialogHeaderProps = {
  icon: string
  title: string
  subtitle?: string
  onClose: () => void
  tone?: 'blue' | 'gold' | 'rose' | 'neutral'
}

export function DialogHeader({
  icon,
  title,
  subtitle,
  onClose,
  tone = 'blue',
}: DialogHeaderProps) {
  return (
    <header className="bc-dialog-header">
      <div className="bc-dialog-heading">
        <span className={`bc-dialog-icon bc-dialog-icon-${tone}`}>
          <MwsIcon name={icon} size={21} />
        </span>
        <div className="bc-dialog-copy">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      <button className="bc-dialog-close" type="button" onClick={onClose} aria-label={`Close ${title}`}>
        <MwsIcon name="close" size={20} />
      </button>
    </header>
  )
}
