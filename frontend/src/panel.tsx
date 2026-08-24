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
import { installBuildingStateFeedback } from './ui/buildingStateFeedback'
import { installWeatherDetailsBridge } from './ui/weatherDetailsBridge'
import { installBuildingLocationBridge } from './ui/buildingLocationBridge'
import { installCompanionFullscreenBridge } from './ui/companionFullscreen'

const MWS_GLOBAL_URL = '/local/mws/dist/mws-global.js?v=20260824-1424-beta1'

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
    const shadow = this.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = `${mwsTokens}\n${appStyles}\n${productTheme}\n${buildingControlPreview}\n${mwsGlobalBridge}\n${dialogRefinement}\n${controlRefinement}\n${safetyConfirm}\n${stateFeedback}\n${mobileRefinement}\n${visualUnification}\n${weatherMiniRefinement}\n${headerLayoutRefinement}\n:host{display:block;min-height:100vh}`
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
