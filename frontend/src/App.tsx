import { useEffect, useState } from 'react'
import { AlertCenterLauncher } from './components/AlertCenterLauncher'
import { AutomationSettingsLauncher } from './components/AutomationSettingsLauncher'
import { RoomTimerDock } from './components/RoomTimerDock'
import BuildingControlV2 from './pages/BuildingControlV2'
import ItRoomControlV2 from './pages/ItRoomControlV2'
import MakerspaceControlV2 from './pages/MakerspaceControlV2'
import './styles/building-control-v2-balance.css'
import './styles/v2-soft-visual.css'
import './styles/v2-ambient-refinement.css'
import './styles/v2-legibility-icons.css'
import './styles/v2-timepicker-refinement.css'
import './styles/v2-metric-rail.css'
import './styles/v2-mobile-overview-polish.css'
import './styles/v2-room-uniformity.css'
import './styles/v2-mobile-room-control.css'
import './styles/v2-mobile-shell-refinement.css'
import './styles/v2-room-timer-placement.css'
import './styles/v2-alert-center-mobile-polish.css'

type ViewName = 'building' | 'it-room' | 'makerspace'

function App() {
  const [view, setView] = useState<ViewName>('building')

  useEffect(() => {
    const handleRoomNavigation = (event: Event) => {
      const roomEvent = event as CustomEvent<{ room?: string }>
      const room = roomEvent.detail?.room

      if (room === 'IT Room') {
        roomEvent.preventDefault()
        setView('it-room')
        return
      }

      if (room === 'Makerspace') {
        roomEvent.preventDefault()
        setView('makerspace')
      }
    }

    window.addEventListener('mws-open-room-control', handleRoomNavigation)
    return () => window.removeEventListener('mws-open-room-control', handleRoomNavigation)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  let page = <BuildingControlV2 />

  if (view === 'it-room') {
    page = <ItRoomControlV2 onBack={() => setView('building')} />
  } else if (view === 'makerspace') {
    page = <MakerspaceControlV2 onBack={() => setView('building')} />
  }

  return (
    <>
      {page}
      {view === 'building' && <AlertCenterLauncher />}
      {view === 'it-room' && <RoomTimerDock room="it-room" />}
      {view === 'makerspace' && <RoomTimerDock room="makerspace" />}
      <AutomationSettingsLauncher />
    </>
  )
}

export default App
