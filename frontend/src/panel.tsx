import { createRoot, type Root } from 'react-dom/client'
import mwsUiKitStyles from 'mws-ui-kit/style.css?inline'
import App from './App'
import { HassProvider } from './ha/HassContext'
import type { HomeAssistantLike } from './ha/types'
import { MWS_SPACE } from './theme'
import appStyles from './styles/app.css?inline'


// Home Assistant renders the app inside a ShadowRoot. Adapt document-root
// selectors once, then use the same application stylesheet as localhost.
const shadowUiKitCss = mwsUiKitStyles
  .replace(/^@import\s+"[^"]+";/, '')
  .replaceAll(':root', ':host')
  .replaceAll('html[data-space=', '[data-space=')
  .replaceAll('html:is([data-space=', ':is([data-space=')
const shadowAppCss = appStyles.replaceAll(':root', ':host')
const shadowHostCss = `
:host {
  display: block;
  min-width: 0;
  min-height: 100vh;
  background: var(--mws-color-surface-base);
  color: var(--mws-color-text-primary);
  font-family: var(--mws-font-body);
  font-size: 16px;
  line-height: 1.4;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;

}
:host *, :host *::before, :host *::after { box-sizing: border-box; }
#mws-react-root {
  width: 100%;
  min-width: 0;
  min-height: 100vh;
  background: var(--mws-color-surface-base);
  color: var(--mws-color-text-primary);
  font-family: inherit;
  font-size: 16px;
  line-height: 1.5;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
`


class MwsBuildingPanel extends HTMLElement {
  private root?: Root
  private mountNode?: HTMLDivElement
  private currentHass?: HomeAssistantLike
  private ready = false
  private renderFrame?: number

  constructor() {
    super()
    const shadow = this.attachShadow({ mode: 'open' })

    const style = document.createElement('style')
    style.textContent = [
      shadowUiKitCss,
      shadowAppCss,
      shadowHostCss,
    ].join('\n')
    shadow.appendChild(style)

    this.mountNode = document.createElement('div')
    this.mountNode.id = 'mws-react-root'
    this.mountNode.dataset.space = MWS_SPACE
    this.mountNode.dataset.theme = 'light'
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
    this.ready = true
    this.renderPanel()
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
