import { createRoot, type Root } from 'react-dom/client'
import App from './App'
import { HassProvider } from './ha/HassContext'
import type { HomeAssistantLike } from './ha/types'
import mwsTokens from './styles/mws-tokens.css?inline'
import appStyles from './index.css?inline'
import mwsGlobalBridge from './styles/mws-global-bridge.css?inline'
import dialogRefinement from './styles/dialog-refinement.css?inline'
import controlRefinement from './styles/control-refinement.css?inline'
import safetyConfirm from './styles/safety-confirm.css?inline'
import visualUnification from './styles/visual-unification.css?inline'
import buildingControlReferenceRefinement from './styles/building-control-v2-reference-refinement.css?inline'

// V2 base styles are imported inline because the HA custom panel renders inside
// a ShadowRoot. Regular CSS imports emitted into document <head> cannot style
// elements inside that shadow tree.
import buildingControlV2 from './styles/building-control-v2.css?inline'
import itRoomControlV2 from './styles/it-room-control-v2.css?inline'
import roomQuickViewV2 from './styles/room-quick-view.css?inline'
import roomUserV2 from './styles/v2-room-user.css?inline'
import roomUserRequestStatusV2 from './styles/v2-room-user-request-status.css?inline'
import automationSettingsV2 from './styles/automation-settings-v2.css?inline'
import alertCenterV2 from './styles/v2-alert-center.css?inline'
import overtimeApprovalV2 from './styles/v2-overtime-approval.css?inline'
import roomTimerDockV2 from './styles/v2-room-timer-dock.css?inline'
import scheduleDialogV2 from './styles/schedule-dialog-v2.css?inline'

// V2 appearance layers. Responsive behaviour is intentionally consolidated in
// v2-responsive-core.css so localhost and HAOS share one sizing model.
import buildingControlV2Balance from './styles/building-control-v2-balance.css?inline'
import v2SoftVisual from './styles/v2-soft-visual.css?inline'
import v2AmbientRefinement from './styles/v2-ambient-refinement.css?inline'
import v2LegibilityIcons from './styles/v2-legibility-icons.css?inline'
import v2TimepickerRefinement from './styles/v2-timepicker-refinement.css?inline'
import v2RoomUserRefinement from './styles/v2-room-user-refinement.css?inline'
import v2AccessGate from './styles/v2-access-gate.css?inline'
import v2TypographyBalance from './styles/v2-typography-balance.css?inline'
import v2FlatSurfaceRefinement from './styles/v2-flat-surface-refinement.css?inline'
import v2ResponsiveCore from './styles/v2-responsive-core.css?inline'
import v2DesignHarmonization from './styles/v2-design-harmonization.css?inline'
import mwsBrandIdentity from './styles/mws-brand-identity.css?inline'

const MWS_GLOBAL_URL = '/local/mws/dist/mws-global.js?v=20261014-pirateweather'

// Keep the panel typography cascade identical to localhost. The local Vite
// preview currently relies on the font stacks defined in mws-tokens.css and
// the browser/system fallback when the named product fonts are not installed.
// Loading a panel-only webfont changes glyph metrics and makes 600/700/800
// weights look heavier than the approved localhost reference.
const shadowTokenCss = mwsTokens.replace(/^:root,/m, ':host,')
const shadowHostCss = `
:host {
  display: block;
  min-width: 0;
  min-height: 100vh;
  color-scheme: dark;
  background: var(--mws-color-surface-base, #0d1620);
  color: var(--mws-color-text-primary, #f7f9fb);
  font-family: var(--mws-font-body);
  font-size: 16px;
  line-height: 1.4;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;

  /* Keep rem-based product typography independent from Home Assistant's
   * document-level font size and Companion App accessibility scaling. */
  --mws-text-xs: 12px;
  --mws-text-sm: 14px;
  --mws-text-md: 16px;
  --mws-text-lg: 18px;
  --mws-text-xl: 20px;
  --mws-text-2xl: 24px;
  --mws-text-3xl: 30px;
  --mws-text-4xl: 36px;
}
:host *, :host *::before, :host *::after { box-sizing: border-box; }
#mws-react-root {
  width: 100%;
  min-width: 0;
  min-height: 100vh;
  background: var(--mws-color-surface-base, #0d1620);
  color: var(--mws-color-text-primary, #f7f9fb);
  font-family: inherit;
  font-size: 16px;
  line-height: inherit;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
#mws-react-root button,
#mws-react-root input,
#mws-react-root select,
#mws-react-root textarea { font: inherit; }
`

type MwsWindow = Window & {
  MWS?: {
    iconBody?: (name: string) => string
  }
}

function hasMwsGlobalRuntime() {
  return typeof (window as MwsWindow).MWS?.iconBody === 'function'
}

async function ensureMwsGlobalRuntime() {
  if (hasMwsGlobalRuntime()) return

  try {
    await import(/* @vite-ignore */ MWS_GLOBAL_URL)
  } catch (error) {
    console.warn(
      `[MWS Building Panel] Could not load ${MWS_GLOBAL_URL}. ` +
        'The panel will continue with fallback icons until the MWS global runtime is deployed.',
      error,
    )
  }
}

class MwsBuildingPanel extends HTMLElement {
  private root?: Root
  private mountNode?: HTMLDivElement
  private currentHass?: HomeAssistantLike
  private ready = false
  private initialising?: Promise<void>
  private renderFrame?: number

  constructor() {
    super()
    const shadow = this.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = [
      shadowTokenCss,
      shadowHostCss,
      appStyles,
      mwsGlobalBridge,
      dialogRefinement,
      controlRefinement,
      safetyConfirm,
      visualUnification,
      buildingControlReferenceRefinement,
      buildingControlV2,
      itRoomControlV2,
      roomQuickViewV2,
      roomUserV2,
      roomUserRequestStatusV2,
      automationSettingsV2,
      alertCenterV2,
      overtimeApprovalV2,
      roomTimerDockV2,
      scheduleDialogV2,
      buildingControlV2Balance,
      v2SoftVisual,
      v2AmbientRefinement,
      v2LegibilityIcons,
      v2TimepickerRefinement,
      v2RoomUserRefinement,
      v2AccessGate,
      v2TypographyBalance,
      v2FlatSurfaceRefinement,
      v2ResponsiveCore,
      v2DesignHarmonization,
      mwsBrandIdentity,
    ].join('\n')
    shadow.appendChild(style)

    this.mountNode = document.createElement('div')
    this.mountNode.id = 'mws-react-root'
    shadow.appendChild(this.mountNode)
  }

  connectedCallback() {
    this.initialisePanel()
  }

  disconnectedCallback() {
    this.ready = false
    if (this.renderFrame) window.cancelAnimationFrame(this.renderFrame)
    this.renderFrame = undefined
    this.root?.unmount()
    this.root = undefined
  }

  set hass(value: HomeAssistantLike) {
    this.currentHass = value
    if (!this.ready || this.renderFrame) return
    this.renderFrame = window.requestAnimationFrame(() => {
      this.renderFrame = undefined
      this.renderPanel()
    })
  }

  private initialisePanel() {
    if (!this.isConnected || !this.shadowRoot) return

    // Render immediately. The shared MWS runtime is an enhancement, not a
    // startup requirement; React icons are bundled with the panel.
    this.ready = true
    this.renderPanel()

    // Load optional shared helpers without blocking the first dashboard paint.
    if (!this.initialising) {
      this.initialising = ensureMwsGlobalRuntime()
        .then(() => {
          if (this.isConnected) this.renderPanel()
        })
        .finally(() => {
          this.initialising = undefined
        })
    }
  }

  private renderPanel() {
    if (!this.ready || !this.isConnected || !this.mountNode) return
    if (!this.root) this.root = createRoot(this.mountNode)

    this.root.render(
      <HassProvider hass={this.currentHass}>
        <App />
      </HassProvider>,
    )
  }
}

if (!customElements.get('mws-building-panel')) {
  customElements.define('mws-building-panel', MwsBuildingPanel)
}
