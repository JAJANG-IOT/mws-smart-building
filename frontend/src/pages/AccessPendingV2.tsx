import { MwsIcon } from '../components/MwsIcon'
import type { HassUser } from '../ha/types'

export default function AccessPendingV2({ user, isMock }: { user?: HassUser | null; isMock: boolean }) {
  return (
    <div className="acv2-app" data-theme="dark" data-space="shield">
      <main className="acv2-shell">
        <section className="acv2-card">
          <span className="acv2-icon"><MwsIcon name="shield" size={30} /></span>
          <div className="acv2-copy">
            <span>SMART BUILDING ACCESS</span>
            <h1>Dashboard not assigned</h1>
            <p>
              This Home Assistant account does not have an MWS Smart Building room assignment yet.
              Ask the system administrator to assign the account to a room dashboard.
            </p>
          </div>

          <div className="acv2-account">
            <div><span>Signed in as</span><strong>{user?.name || (isMock ? 'Local Preview User' : 'Unknown user')}</strong></div>
            <div><span>Home Assistant User ID</span><code>{user?.id || 'Not available'}</code></div>
          </div>

          <div className="acv2-note">
            <MwsIcon name="lock" size={17} />
            <span>No building, room, diagnostics or control dashboard is exposed while this account is unassigned.</span>
          </div>

          {isMock && (
            <div className="acv2-preview">
              <strong>Local preview shortcuts</strong>
              <span>Use <code>?role=user&amp;room=it-room</code> or <code>?role=user&amp;room=makerspace</code> to preview a room-user dashboard.</span>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
