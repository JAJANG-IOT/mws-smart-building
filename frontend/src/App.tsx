import { useEffect, useState } from 'react'
import { AlertCenterLauncher } from './components/AlertCenterLauncher'
import { AutomationSettingsLauncher } from './components/AutomationSettingsLauncher'
import { OvertimeRequestBridge } from './components/OvertimeRequestBridge'
import { OvertimeRequestCenter } from './components/OvertimeRequestCenter'
import { RoomTimerDock } from './components/RoomTimerDock'
import { RoomUserProtectedBoundary } from './components/RoomUserProtectedBoundary'
import { resolveDashboardAccess } from './config/dashboardAccess'
import { useHass } from './ha/HassContext'
import AccessPendingV2 from './pages/AccessPendingV2'
import BuildingControlV2 from './pages/BuildingControlV2'
import ItRoomControlV2 from './pages/ItRoomControlV2'
import MakerspaceControlV2 from './pages/MakerspaceControlV2'
import RoomUserDashboardV2 from './pages/RoomUserDashboardV2'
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
import './styles/v2-room-user-refinement.css'
import './styles/v2-room-user-mobile-fix.css'
import './styles/v2-room-user-timepicker-layer.css'
import './styles/v2-access-gate.css'
import './styles/v2-typography-balance.css'
import './styles/v2-flat-surface-refinement.css'

type AdminView = 'building' | 'it-room' | 'makerspace'

function App() {
  const { hass, isMock } = useHass()
  const [adminView, setAdminView] = useState<AdminView>('building')
  const access = resolveDashboardAccess({
    user: hass.user,
    states: hass.states,
    isMock,
    search: typeof window !== 'undefined' ? window.location.search : '',
  })

  useEffect(() => {
    if (access.role !== 'noc-admin') return

    const handleRoomNavigation = (event: Event) => {
      const roomEvent = event as CustomEvent<{ room?: string }>
      const room = roomEvent.detail?.room

      if (room === 'IT Room') {
        roomEvent.preventDefault()
        setAdminView('it-room')
        return
      }

      if (room === 'Makerspace') {
        roomEvent.preventDefault()
        setAdminView('makerspace')
      }
    }

    window.addEventListener('mws-open-room-control', handleRoomNavigation)
    return () => window.removeEventListener('mws-open-room-control', handleRoomNavigation)
  }, [access.role])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [adminView, access.role])

  if (access.role === 'room-user') {
    return (
      <>
        <RoomUserProtectedBoundary>
          <RoomUserDashboardV2 room={access.room} />
        </RoomUserProtectedBoundary>
        <OvertimeRequestBridge />
      </>
    )
  }

  if (access.role === 'unassigned') {
    return <AccessPendingV2 user={hass.user} isMock={isMock} />
  }

  let page = <BuildingControlV2 />

  if (adminView === 'it-room') {
    page = <ItRoomControlV2 onBack={() => setAdminView('building')} />
  } else if (adminView === 'makerspace') {
    page = <MakerspaceControlV2 onBack={() => setAdminView('building')} />
  }

  return (
    <>
      {page}
      <OvertimeRequestBridge />
      {adminView === 'building' && <AlertCenterLauncher />}
      {adminView === 'building' && <OvertimeRequestCenter />}
      {adminView === 'it-room' && <RoomTimerDock room="it-room" />}
      {adminView === 'makerspace' && <RoomTimerDock room="makerspace" />}
      <AutomationSettingsLauncher />
    </>
  )
}

export default App
