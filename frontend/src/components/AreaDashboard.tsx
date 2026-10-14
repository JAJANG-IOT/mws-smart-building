import type { ReactNode } from 'react'
import { MwsIcon } from './MwsIcon'
import { TimePickerDialog } from './TimePickerDialog'
import { openHaMoreInfo } from './areaDashboardUtils'
import '../styles/it-room-control-v2.css'

export type AreaTone = 'success' | 'info' | 'warning' | 'neutral'

export type AreaMetric = {
  icon: string
  label: string
  value: string
  note: string
  tone?: AreaTone
}

export type AreaDevice = {
  icon: string
  label: string
  value: string
  tone?: AreaTone
  entityId?: string
}

export type AreaActivity = {
  icon: string
  title: string
  detail: string
  time: string
}

type AreaDashboardProps = {
  title: string
  icon: string
  overviewLabel: string
  operatingModeEntity: string
  mode: string
  automation: string
  healthy: boolean
  forceClosed: boolean
  metrics: AreaMetric[]
  devices: AreaDevice[]
  activity: AreaActivity[]
  automationSubtitle: string
  lastDecision: string
  decisionReason: string
  controls: ReactNode
  notice: string | null
  overtimeDialog?: {
    title: string
    subtitle: string
    value: string
    onCancel: () => void
    onConfirm: (value: string) => Promise<void>
  }
  onBack: () => void
}


function MetricCard({ icon, label, value, note, tone = 'neutral' }: AreaMetric) {
  return (
    <article className={`rcv2-metric is-${tone}`}>
      <span className="rcv2-metric-icon"><MwsIcon name={icon} size={21} /></span>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{note}</small>
      </div>
    </article>
  )
}

function DeviceRow({ icon, label, value, tone = 'neutral', entityId }: AreaDevice) {
  const content = (
    <>
      <span className={`rcv2-device-icon is-${tone}`}><MwsIcon name={icon} size={18} /></span>
      <span className="rcv2-device-copy"><strong>{label}</strong><small>{value}</small></span>
      {entityId && <MwsIcon name="chevronRight" size={15} />}
    </>
  )

  if (entityId) {
    return <button className="rcv2-device-row" type="button" onClick={() => openHaMoreInfo(entityId)}>{content}</button>
  }

  return <div className="rcv2-device-row">{content}</div>
}

export function AreaDashboard({
  title,
  icon,
  overviewLabel,
  operatingModeEntity,
  mode,
  automation,
  healthy,
  forceClosed,
  metrics,
  devices,
  activity,
  automationSubtitle,
  lastDecision,
  decisionReason,
  controls,
  notice,
  overtimeDialog,
  onBack,
}: AreaDashboardProps) {
  return (
    <div className="rcv2-app" data-theme="dark" data-space="shield">
      <main className="rcv2-shell">
        <header className="rcv2-header">
          <div className="rcv2-title-wrap">
            <button className="rcv2-back" type="button" onClick={onBack} aria-label="Back to Building Control">
              <MwsIcon name="arrow" size={18} />
            </button>
            <span className="rcv2-room-icon"><MwsIcon name={icon} size={27} /></span>
            <div>
              <span className="rcv2-kicker">ROOM CONTROL · NOC / ADMIN</span>
              <h1>{title}</h1>
              <div className="rcv2-status-line">
                <span className={healthy ? 'is-success' : 'is-warning'}>● {healthy ? 'Normal' : 'Needs Attention'}</span>
                <span>Automation {automation}</span>
                <span>{mode}</span>
              </div>
            </div>
          </div>

          <div className="rcv2-header-actions">
            <button className="rcv2-more-info" type="button" onClick={() => openHaMoreInfo(operatingModeEntity)}>
              <MwsIcon name="diagnostics" size={17} /> HA Details
            </button>
          </div>
        </header>

        {forceClosed && (
          <div className="rcv2-force-banner" role="status">
            <MwsIcon name="shield" size={19} />
            <div><strong>Building Force Closed</strong><span>Room controls that could reopen operation are temporarily locked.</span></div>
          </div>
        )}

        <section className="rcv2-metrics" aria-label={overviewLabel}>
          {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
        </section>

        <section className="rcv2-content-grid">
          <article className="rcv2-panel rcv2-devices">
            <div className="rcv2-panel-head"><div><span>DEVICE STATUS</span><small>Live Home Assistant entities</small></div></div>
            <div className="rcv2-device-list">
              {devices.map((device) => <DeviceRow key={device.label} {...device} />)}
            </div>
          </article>

          <article className="rcv2-panel rcv2-automation-panel">
            <div className="rcv2-panel-head"><div><span>AUTOMATION</span><small>{automationSubtitle}</small></div></div>
            <div className="rcv2-automation-summary">
              <div><span>Operating Mode</span><strong>{mode}</strong></div>
              <div><span>Automation Status</span><strong className={healthy ? 'is-success' : 'is-warning'}>{automation}</strong></div>
              <div><span>Last Decision</span><strong>{lastDecision}</strong></div>
              <div className="is-wide"><span>Decision Reason</span><p>{decisionReason}</p></div>
            </div>
          </article>

          <article className="rcv2-panel rcv2-activity-panel">
            <div className="rcv2-panel-head"><div><span>RECENT STATE CHANGES</span><small>Latest timestamps from Home Assistant</small></div></div>
            <div className="rcv2-activity-list">
              {activity.map((item) => (
                <div className="rcv2-activity-row" key={item.title}>
                  <span className="rcv2-activity-icon"><MwsIcon name={item.icon} size={17} /></span>
                  <div><strong>{item.title}</strong><small>{item.detail}</small></div>
                  <time>{item.time}</time>
                </div>
              ))}
            </div>
          </article>

          <article className="rcv2-panel rcv2-controls-panel">
            <div className="rcv2-panel-head"><div><span>QUICK CONTROLS</span><small>Admin room actions</small></div></div>
            <div className="rcv2-control-list">{controls}</div>
          </article>
        </section>
      </main>

      {notice && <div className="rcv2-toast" role="status">{notice}</div>}

      {overtimeDialog && (
        <TimePickerDialog
          title={overtimeDialog.title}
          subtitle={overtimeDialog.subtitle}
          value={overtimeDialog.value}
          tone="gold"
          onCancel={overtimeDialog.onCancel}
          onConfirm={overtimeDialog.onConfirm}
        />
      )}
    </div>
  )
}
