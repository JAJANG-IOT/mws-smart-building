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
import App from './App.tsx'
import { HassProvider } from './ha/HassContext'
import { installBuildingStateFeedback } from './ui/buildingStateFeedback'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HassProvider>
      <App />
    </HassProvider>
  </StrictMode>,
)

installBuildingStateFeedback(document)
