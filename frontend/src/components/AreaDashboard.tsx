import type { ReactNode } from 'react'
import { Button } from 'mws-ui-kit'
import { MwsIcon } from './MwsIcon'
import { TimePickerDialog } from './TimePickerDialog'
import { openHaMoreInfo } from './areaDashboardUtils'

export type AreaTone = 'success' | 'info' | 'warning' | 'neutral'
export type AreaMetric = { icon: string; label: string; value: string; note: string; tone?: AreaTone }
export type AreaDevice = { icon: string; label: string; value: string; tone?: AreaTone; entityId?: string; onClick?: () => void; disabled?: boolean }
export type AreaActivity = { icon: string; title: string; detail: string; time: string }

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

export function AreaDashboard({
  title, icon, overviewLabel, operatingModeEntity, mode, automation, healthy,
  forceClosed, metrics, devices, activity, automationSubtitle, lastDecision,
  decisionReason, controls, notice, overtimeDialog, onBack,
}: AreaDashboardProps) {
  return (
    <div className="area-app">
      <main className="area-shell">
        <header className="area-header">
          <div className="area-title-wrap">
            <button className="area-back" type="button" onClick={onBack} aria-label="Back to building">
              <MwsIcon name="arrow" size={18} />
            </button>
            <span className="area-room-icon"><MwsIcon name={icon} size={26} /></span>
            <div>
              <p className="area-kicker">Room control</p>
              <h1>{title}</h1>
              <div className="area-status-line">
                <span className={healthy ? 'is-success' : 'is-warning'}>{healthy ? 'Normal' : 'Needs attention'}</span>
                <span>{mode}</span>
              </div>
            </div>
          </div>
          <div className="area-header-actions">
            <Button className="area-more-info" variant="outline" size="md" onClick={() => openHaMoreInfo(operatingModeEntity)} leftIcon={<MwsIcon name="diagnostics" size={18} />}>
              HA details
            </Button>
          </div>
        </header>

        {forceClosed && (
          <div className="area-force-banner" role="status">
            <MwsIcon name="shield" size={22} />
            <div><strong>Building force closed</strong><p>Room controls that could reopen operation are temporarily locked.</p></div>
          </div>
        )}

        <section className="area-metrics" aria-label={overviewLabel}>
          {metrics.map(({ icon: metricIcon, label, value, note, tone = 'neutral' }) => (
            <article key={label} className={`area-metric is-${tone}`}>
              <span className="area-metric-icon"><MwsIcon name={metricIcon} size={21} /></span>
              <div><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
            </article>
          ))}
        </section>

        <section className="area-content-grid">
          <article className="area-panel area-controls-panel">
            <div className="area-panel-head"><h2>Quick controls</h2><p>Admin room actions</p></div>
            <div className="area-control-list">{controls}</div>
          </article>
          <details className="area-panel area-collapsible">
            <summary className="area-panel-summary">
              <span><strong>Device status</strong><small>Current Home Assistant entities</small></span>
              <MwsIcon name="chevronRight" size={18} />
            </summary>
            <div className="area-collapsible-content">
              <div className="area-device-list">
                {devices.length ? devices.map(({ icon: deviceIcon, label, value, tone = 'neutral', entityId, onClick, disabled }) => {
                  const content = <><span className={`area-device-icon is-${tone}`}><MwsIcon name={deviceIcon} size={20} /></span><span className="area-device-copy"><strong>{label}</strong><small>{value}</small></span>{(entityId || onClick) && <MwsIcon name="chevronRight" size={18} />}</>
                  return entityId || onClick
                    ? <button className="area-device-row" type="button" key={label} disabled={disabled} onClick={onClick ?? (() => openHaMoreInfo(entityId!))}>{content}</button>
                    : <div className="area-device-row" key={label}>{content}</div>
                }) : <p className="area-empty">No devices configured for this room.</p>}
              </div>
            </div>
          </details>
          <details className="area-panel area-collapsible">
            <summary className="area-panel-summary">
              <span><strong>Automation</strong><small>{automationSubtitle}</small></span>
              <MwsIcon name="chevronRight" size={18} />
            </summary>
            <div className="area-collapsible-content">
              <dl className="area-automation-summary">
                <div><dt>Operating mode</dt><dd>{mode}</dd></div>
                <div><dt>Automation status</dt><dd className={healthy ? 'is-success' : 'is-warning'}>{automation}</dd></div>
                <div><dt>Last decision</dt><dd>{lastDecision}</dd></div>
                <div><dt>Decision reason</dt><dd>{decisionReason}</dd></div>
              </dl>
            </div>
          </details>
          <details className="area-panel area-collapsible">
            <summary className="area-panel-summary">
              <span><strong>Recent state changes</strong><small>Latest timestamps from Home Assistant</small></span>
              <MwsIcon name="chevronRight" size={18} />
            </summary>
            <div className="area-collapsible-content">
              <div className="area-activity-list">
                {activity.length ? activity.map((item) => (
                  <div className="area-activity-row" key={item.title}>
                    <span className="area-activity-icon"><MwsIcon name={item.icon} size={20} /></span>
                    <div><strong>{item.title}</strong><small>{item.detail}</small></div>
                    <time>{item.time}</time>
                  </div>
                )) : <p className="area-empty">No state changes provided by Home Assistant yet.</p>}
              </div>
            </div>
          </details>
        </section>
      </main>
      {notice && <div className="area-toast" role="status">{notice}</div>}
      {overtimeDialog && <TimePickerDialog title={overtimeDialog.title} subtitle={overtimeDialog.subtitle} value={overtimeDialog.value} tone="gold" onCancel={overtimeDialog.onCancel} onConfirm={overtimeDialog.onConfirm} />}
    </div>
  )
}
