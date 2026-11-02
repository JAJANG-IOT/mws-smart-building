import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'mws-ui-kit/style.css'
import './styles/app.css'
import App from './App.tsx'
import { HassProvider } from './ha/HassContext'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HassProvider>
      <App />
    </HassProvider>
  </StrictMode>,
)
