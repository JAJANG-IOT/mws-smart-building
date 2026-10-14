import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'mws-ui-kit/style.css'
import './styles/mws-tokens.css'
import './index.css'
import './styles/mws-global-bridge.css'
import './styles/dialog-refinement.css'
import './styles/control-refinement.css'
import './styles/safety-confirm.css'
import './styles/visual-unification.css'
import './styles/building-control-v2-reference-refinement.css'
import App from './App.tsx'
import { HassProvider } from './ha/HassContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HassProvider>
      <App />
    </HassProvider>
  </StrictMode>,
)
