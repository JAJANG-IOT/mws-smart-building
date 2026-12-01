import { useEffect, useState } from 'react'
import { AlertCenterLauncher } from './components/AlertCenterLauncher'
import { AutomationSettingsLauncher } from './components/AutomationSettingsLauncher'
import { OvertimeRequestBridge } from './components/OvertimeRequestBridge'
import { OvertimeRequestCenter } from './components/OvertimeRequestCenter'
import { RoomTimerDock } from './components/RoomTimerDock'
import { RoomUserProtectedBoundary } from './components/RoomUserProtectedBoundary'
import { resolveDashboardAccess } from './config/dashboardAccess'
import { areaManifest, resolveAreaId } from './config/areaManifest'
import type { AreaBuilding, AreaId } from './config/areaManifest'
import { useHass } from './ha/HassContext'
import { MWS_SPACE, useMwsTheme } from './theme'
import AccessPendingV2 from './pages/AccessPendingV2'
import BuildingOverviewV3 from './pages/BuildingOverviewV3'
import ConfigurationBuilderV1 from './pages/ConfigurationBuilderV1'
import ItRoomControlV2 from './pages/ItRoomControlV2'
import MakerspaceControlV2 from './pages/MakerspaceControlV2'
import RoomUserDashboardV2 from './pages/RoomUserDashboardV2'

type AdminView = 'building' | 'builder' | AreaId

function App() {
  const { hass, isMock } = useHass()
  const { theme, toggleTheme } = useMwsTheme()
  const [adminView, setAdminView] = useState<AdminView>('building')
  // Kept here so leaving a room returns to its building, not the home overview.
  const [openBuilding, setOpenBuilding] = useState<AreaBuilding | null>(null)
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
      const areaId = resolveAreaId(roomEvent.detail?.room)

      if (!areaId) return
      roomEvent.preventDefault()
      setOpenBuilding(areaManifest[areaId].building)
      setAdminView(areaId)
    }
    const handleBuilderNavigation = () => setAdminView('builder')

    window.addEventListener('mws-open-room-control', handleRoomNavigation)
    window.addEventListener('mws-open-builder', handleBuilderNavigation)
    return () => {
      window.removeEventListener('mws-open-room-control', handleRoomNavigation)
      window.removeEventListener('mws-open-builder', handleBuilderNavigation)
    }
  }, [access.role])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [adminView, access.role])

  if (access.role === 'room-user') {
    return (
      <div className="mws-app-root" data-theme={theme} data-space={MWS_SPACE}>
        <RoomUserProtectedBoundary>
          <RoomUserDashboardV2 room={access.room} theme={theme} onToggleTheme={toggleTheme} />
        </RoomUserProtectedBoundary>
        <OvertimeRequestBridge />
      </div>
    )
  }

  if (access.role === 'unassigned') {
    return (
      <div className="mws-app-root" data-theme={theme} data-space={MWS_SPACE}>
        <AccessPendingV2 user={hass.user} isMock={isMock} />
      </div>
    )
  }

  let page = <BuildingOverviewV3 theme={theme} onToggleTheme={toggleTheme} openBuilding={openBuilding} onOpenBuildingChange={setOpenBuilding} />

  const activeArea = adminView === 'building' || adminView === 'builder'
    ? undefined
    : areaManifest[adminView]

  if (adminView === 'builder') {
    page = <ConfigurationBuilderV1 onBack={() => setAdminView('building')} />
  } else if (activeArea?.controlProfile === 'it-room-pilot') {
    page = <ItRoomControlV2 onBack={() => setAdminView('building')} />
  } else if (activeArea?.controlProfile === 'makerspace-pilot') {
    page = <MakerspaceControlV2 onBack={() => setAdminView('building')} />
  }

  return (
    <div className="mws-app-root" data-theme={theme} data-space={MWS_SPACE}>
      {page}
      <OvertimeRequestBridge />
      <AlertCenterLauncher key={`alerts-${adminView}`} />
      <OvertimeRequestCenter key={`overtime-${adminView}`} />
      {activeArea && <RoomTimerDock room={activeArea.room} />}
      <AutomationSettingsLauncher />
    </div>
  )
}

export default App
