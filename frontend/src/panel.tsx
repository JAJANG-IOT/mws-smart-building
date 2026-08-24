import { createRoot, type Root } from 'react-dom/client'
import App from './App'
import { HassProvider } from './ha/HassContext'
import type { HomeAssistantLike } from './ha/types'
import { installBuildingStateFeedback } from './ui/buildingStateFeedback'
import mwsTokens from './styles/mws-tokens.css?inline'
import appStyles from './index.css?inline'
import productTheme from './styles/smart-building-theme.css?inline'
import buildingControlPreview from './styles/building-control-preview.css?inline'
import mwsGlobalBridge from './styles/mws-global-bridge.css?inline'
import dialogRefinement from './styles/dialog-refinement.css?inline'
import controlRefinement from './styles/control-refinement.css?inline'
import safetyConfirm from './styles/safety-confirm.css?inline'
import buildingStateFeedback from './styles/building-state-feedback.css?inline'

class MwsBuildingPanel extends HTMLElement {
  private root?: Root
  private mountNode?: HTMLDivElement
  private currentHass?: HomeAssistantLike
  private stateFeedbackCleanup?: () => void

  constructor() {
    super()
    const shadow = this.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = `${mwsTokens}\n${appStyles}\n${productTheme}\n${buildingControlPreview}\n${mwsGlobalBridge}\n${dialogRefinement}\n${controlRefinement}\n${safetyConfirm}\n${buildingStateFeedback}\n:host{display:block;min-height:100vh}`
    shadow.appendChild(style)

    this.mountNode = document.createElement('div')
    this.mountNode.id = 'mws-react-root'
    shadow.appendChild(this.mountNode)
  }

  connectedCallback() {
    if (!this.stateFeedbackCleanup && this.shadowRoot) {
      this.stateFeedbackCleanup = installBuildingStateFeedback(this.shadowRoot)
    }
    this.renderPanel()
  }

  disconnectedCallback() {
    this.stateFeedbackCleanup?.()
    this.stateFeedbackCleanup = undefined
    this.root?.unmount()
    this.root = undefined
  }

  set hass(value: HomeAssistantLike) {
    this.currentHass = value
    this.renderPanel()
  }

  private renderPanel() {
    if (!this.isConnected || !this.mountNode) return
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
