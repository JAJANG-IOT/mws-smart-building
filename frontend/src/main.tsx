import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/mws-tokens.css'
import './index.css'
import './styles/smart-building-theme.css'
import './styles/building-control-preview.css'
import './styles/mws-global-bridge.css'
import './styles/dialog-refinement.css'
import './styles/control-refinement.css'
import './styles/safety-confirm.css'
import './styles/building-state-feedback.css'
import './styles/mobile-refinement.css'
import './styles/visual-unification.css'
import './styles/weather-mini-refinement.css'
import './styles/header-layout-refinement.css'
import './styles/building-control-v2-reference-refinement.css'
import App from './App.tsx'
import { HassProvider } from './ha/HassContext'
import { mockHass } from './ha/mock'
import { installBuildingStateFeedback } from './ui/buildingStateFeedback'
import { installWeatherDetailsBridge } from './ui/weatherDetailsBridge'
import { installBuildingLocationBridge } from './ui/buildingLocationBridge'

installBuildingStateFeedback(document)
installWeatherDetailsBridge(document, () => window.__MWS_HASS__ ?? mockHass)
installBuildingLocationBridge(document, () => window.__MWS_HASS__ ?? mockHass)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HassProvider>
      <App />
    </HassProvider>
  </StrictMode>,
)
