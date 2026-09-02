import { DialogHeader } from './DialogHeader'
import { MwsIcon } from './MwsIcon'
import '../styles/room-quick-view.css'

type RoomMetric = {
  icon: string
  label: string
  value: string
  tone?: 'success' | 'info' | 'warning' | 'neutral'
}

type RoomQuickViewProps = {
  name: string
  icon: string
  healthy: boolean
  automation: string
  mode: string
  metrics: RoomMetric[]
  onClose: () => void
  onOpenRoom: () => void
}

export function RoomQuickView({
  name,
  icon,
  healthy,
  automation,
  mode,
  metrics,
  onClose,
  onOpenRoom,
}: RoomQuickViewProps) {
  const openRoomControl = () => {
    const event = new CustomEvent('mws-open-room-control', {
      cancelable: true,
      detail: { room: name },
    })

    // App can preventDefault() when it owns a native MWS room screen.
    // Otherwise we preserve the existing fallback from BuildingControlV2.
    const useFallback = window.dispatchEvent(event)
    if (useFallback) onOpenRoom()
  }

  return (
    <div className="bcv2-room-quick-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="bcv2-room-quick-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`${name} quick view`}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <DialogHeader
          icon={icon}
          title={name}
          subtitle="Room quick view"
          onClose={onClose}
          tone={healthy ? 'blue' : 'gold'}
        />

        <div className={`bcv2-room-quick-status ${healthy ? 'is-healthy' : 'is-warning'}`}>
          <span className="bcv2-room-quick-status-icon">
            <MwsIcon name={healthy ? 'check' : 'alert'} size={20} />
          </span>
          <div>
            <span>ROOM STATUS</span>
            <strong>{healthy ? 'Normal' : 'Needs Attention'}</strong>
            <small>{automation}</small>
          </div>
          <span className="bcv2-room-quick-mode">{mode}</span>
        </div>

        <div className="bcv2-room-quick-metrics">
          {metrics.map((metric) => (
            <div className={`bcv2-room-quick-metric is-${metric.tone ?? 'neutral'}`} key={`${metric.label}-${metric.value}`}>
              <span className="bcv2-room-quick-metric-icon"><MwsIcon name={metric.icon} size={19} /></span>
              <div>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
              </div>
            </div>
          ))}
        </div>

        <div className="bcv2-room-quick-note">
          <MwsIcon name="info" size={16} />
          <span>Quick View shows the room state only. Detailed controls and diagnostics live in Room Control.</span>
        </div>

        <button className="bcv2-room-quick-open" type="button" onClick={openRoomControl}>
          <span>Open Room Control</span>
          <MwsIcon name="arrow" size={17} />
        </button>
      </section>
    </div>
  )
}
