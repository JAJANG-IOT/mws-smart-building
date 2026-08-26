import { useEffect, useState } from 'react'
import BuildingControlV2 from './pages/BuildingControlV2'
import ItRoomControlV2 from './pages/ItRoomControlV2'
import './styles/building-control-v2-balance.css'
import './styles/v2-soft-visual.css'
import './styles/v2-ambient-refinement.css'
import './styles/v2-legibility-icons.css'
import './styles/v2-timepicker-refinement.css'
import './styles/v2-metric-rail.css'
import './styles/v2-mobile-overview-polish.css'

type ViewName = 'building' | 'it-room'

function App() {
  const [view, setView] = useState<ViewName>('building')

  useEffect(() => {
    const handleRoomNavigation = (event: Event) => {
      const roomEvent = event as CustomEvent<{ room?: string }>
      if (roomEvent.detail?.room !== 'IT Room') return

      roomEvent.preventDefault()
      setView('it-room')
    }

    window.addEventListener('mws-open-room-control', handleRoomNavigation)
    return () => window.removeEventListener('mws-open-room-control', handleRoomNavigation)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [view])

  if (view === 'it-room') {
    return <ItRoomControlV2 onBack={() => setView('building')} />
  }

  return <BuildingControlV2 />
}

export default App
