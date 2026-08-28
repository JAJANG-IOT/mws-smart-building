import { createRoot, type Root } from 'react-dom/client'
import App from './App'
import { HassProvider } from './ha/HassContext'
import type { HomeAssistantLike } from './ha/types'
import mwsTokens from './styles/mws-tokens.css?inline'
import appStyles from './index.css?inline'
import productTheme from './styles/smart-building-theme.css?inline'
import buildingControlPreview from './styles/building-control-preview.css?inline'
import mwsGlobalBridge from './styles/mws-global-bridge.css?inline'
import dialogRefinement from './styles/dialog-refinement.css?inline'
import controlRefinement from './styles/control-refinement.css?inline'
import safetyConfirm from './styles/safety-confirm.css?inline'
import stateFeedback from './styles/building-state-feedback.css?inline'
import mobileRefinement from './styles/mobile-refinement.css?inline'
import visualUnification from './styles/visual-unification.css?inline'
import weatherMiniRefinement from './styles/weather-mini-refinement.css?inline'
import headerLayoutRefinement from './styles/header-layout-refinement.css?inline'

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

// V2 refinement layers.
import buildingControlV2Balance from './styles/building-control-v2-balance.css?inline'
import v2SoftVisual from './styles/v2-soft-visual.css?inline'
import v2AmbientRefinement from './styles/v2-ambient-refinement.css?inline'
import v2LegibilityIcons from './styles/v2-legibility-icons.css?inline'
import v2TimepickerRefinement from './styles/v2-timepicker-refinement.css?inline'
import v2MetricRail from './styles/v2-metric-rail.css?inline'
import v2MobileOverviewPolish from './styles/v2-mobile-overview-polish.css?inline'
import v2RoomUniformity from './styles/v2-room-uniformity.css?inline'
import v2MobileRoomControl from './styles/v2-mobile-room-control.css?inline'
import v2MobileShellRefinement from './styles/v2-mobile-shell-refinement.css?inline'
import v2RoomTimerPlacement from './styles/v2-room-timer-placement.css?inline'
import v2AlertCenterMobilePolish from './styles/v2-alert-center-mobile-polish.css?inline'
import v2RoomUserRefinement from './styles/v2-room-user-refinement.css?inline'
import v2RoomUserMobileFix from './styles/v2-room-user-mobile-fix.css?inline'
import v2RoomUserTimepickerLayer from './styles/v2-room-user-timepicker-layer.css?inline'
import v2AccessGate from './styles/v2-access-gate.css?inline'
import { installBuildingStateFeedback } from './ui/buildingStateFeedback'
import { installWeatherDetailsBridge } from './ui/weatherDetailsBridge'
import { installBuildingLocationBridge } from './ui/buildingLocationBridge'
import { installCompanionFullscreenBridge } from './ui/companionFullscreen'

const MWS_GLOBAL_URL = '/local/mws/dist/mws-global.js?v=20260828-v2-haos2'
const MWS_FONT_STYLESHEET = 'https://fonts.googleapis.com/css2?family=Nunito+Sans:opsz,wght@6..12,400..800&family=Plus+Jakarta+Sans:wght@400..800&display=swap'

// The tokens intentionally use Plus Jakarta Sans for headings/labels and
// Nunito Sans for body copy. HA does not ship either family, so merely naming
// them in CSS falls back to Segoe/Roboto and makes the HAOS panel look different
// from the V2 design. Load the product fonts once per panel document. If the
// network is unavailable the existing system-font fallback remains functional.
function ensureProductFonts() {
  const head = document.head
  if (!head || head.querySelector('link[data-mws-product-fonts="true"]')) return

  if (!head.querySelector('link[data-mws-font-preconnect="google"]')) {
    const preconnect = document.createElement('link')
    preconnect.rel = 'preconnect'
    preconnect.href = 'https://fonts.googleapis.com'
    preconnect.dataset.mwsFontPreconnect = 'google'
    head.appendChild(preconnect)
  }

  if (!head.querySelector('link[data-mws-font-preconnect="gstatic"]')) {
    const preconnect = document.createElement('link')
    preconnect.rel = 'preconnect'
    preconnect.href = 'https://fonts.gstatic.com'
    preconnect.crossOrigin = 'anonymous'
    preconnect.dataset.mwsFontPreconnect = 'gstatic'
    head.appendChild(preconnect)
  }

  const stylesheet = document.createElement('link')
  stylesheet.rel = 'stylesheet'
  stylesheet.href = MWS_FONT_STYLESHEET
  stylesheet.dataset.mwsProductFonts = 'true'
  head.appendChild(stylesheet)
}

// :root and body selectors from the normal Vite app do not target an HA
// ShadowRoot. Promote the token scope to :host and establish the app-level
// typography/background directly on the custom element instead.
const shadowTokenCss = mwsTokens.replace(/^:root,/m, ':host,')
const shadowHostCss = `
:host {
  display: block;
  min-width: 0;
  min-height: 100vh;
  color-scheme: dark;
  background: var(--mws-color-surface-base, #0d1620);
  color: var(--mws-color-text-primary, #f7f9fb);
  font-family: var(--mws-font-body, "Nunito Sans", "Segoe UI", system-ui, sans-serif);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}
:host *, :host *::before, :host *::after { box-sizing: border-box; }
#mws-react-root {
  min-width: 0;
  min-height: 100vh;
  background: var(--mws-color-surface-base, #0d1620);
  color: var(--mws-color-text-primary, #f7f9fb);
  font-family: inherit;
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
  private stateFeedbackCleanup?: () => void
  private weatherBridgeCleanup?: () => void
  private locationBridgeCleanup?: () => void
  private companionFullscreenCleanup?: () => void
  private ready = false
  private initialising?: Promise<void>

  constructor() {
    super()
    ensureProductFonts()
    const shadow = this.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = [
      shadowTokenCss,
      shadowHostCss,
      appStyles,
      productTheme,
      buildingControlPreview,
      mwsGlobalBridge,
      dialogRefinement,
      controlRefinement,
      safetyConfirm,
      stateFeedback,
      mobileRefinement,
      visualUnification,
      weatherMiniRefinement,
      headerLayoutRefinement,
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
      v2MetricRail,
      v2MobileOverviewPolish,
      v2RoomUniformity,
      v2MobileRoomControl,
      v2MobileShellRefinement,
      v2RoomTimerPlacement,
      v2AlertCenterMobilePolish,
      v2RoomUserRefinement,
      v2RoomUserMobileFix,
      v2RoomUserTimepickerLayer,
      v2AccessGate,
    ].join('\n')
    shadow.appendChild(style)

    this.mountNode = document.createElement('div')
    this.mountNode.id = 'mws-react-root'
    shadow.appendChild(this.mountNode)
  }

  connectedCallback() {
    void this.initialisePanel()
  }

  disconnectedCallback() {
    this.stateFeedbackCleanup?.()
    this.stateFeedbackCleanup = undefined
    this.weatherBridgeCleanup?.()
    this.weatherBridgeCleanup = undefined
    this.locationBridgeCleanup?.()
    this.locationBridgeCleanup = undefined
    this.companionFullscreenCleanup?.()
    this.companionFullscreenCleanup = undefined
    this.root?.unmount()
    this.root = undefined
  }

  set hass(value: HomeAssistantLike) {
    this.currentHass = value
    if (this.ready) this.renderPanel()
  }

  private async initialisePanel() {
    if (this.initialising) return this.initialising

    this.initialising = (async () => {
      await ensureMwsGlobalRuntime()
      if (!this.isConnected || !this.shadowRoot) return

      this.ready = true
      this.stateFeedbackCleanup ??= installBuildingStateFeedback(this.shadowRoot)
      this.weatherBridgeCleanup ??= installWeatherDetailsBridge(
        this.shadowRoot,
        () => this.currentHass,
      )
      this.locationBridgeCleanup ??= installBuildingLocationBridge(
        this.shadowRoot,
        () => this.currentHass,
      )
      this.companionFullscreenCleanup ??= installCompanionFullscreenBridge(this.shadowRoot)
      this.renderPanel()
    })()

    return this.initialising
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
