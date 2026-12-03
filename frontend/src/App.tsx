import { useEffect, useState } from 'react'
import { AlertCenterLauncher } from './components/AlertCenterLauncher'
import { AutomationSettingsLauncher } from './components/AutomationSettingsLauncher'
import { OvertimeRequestBridge } from './components/OvertimeRequestBridge'
import { OvertimeRequestCenter } from './components/OvertimeRequestCenter'
import { RoomTimerDock } from './components/RoomTimerDock'
import { RoomUserProtectedBoundary } from './components/RoomUserProtectedBoundary'
import { resolveDashboardAccess } from './config/dashboardAccess'
import { areaForRoom, areaManifest, resolveAreaId } from './config/areaManifest'
import type { AreaBuilding, AreaId } from './config/areaManifest'
import { useHass } from './ha/HassContext'
import { MWS_SPACE, useMwsTheme } from './theme'
import AccessPendingV2 from './pages/AccessPendingV2'
import BuildingOverviewV3 from './pages/BuildingOverviewV3'
import ConfigurationBuilderV1 from './pages/ConfigurationBuilderV1'
import DashboardStudio from './pages/DashboardStudio'
import AreaDashboardRenderer from './pages/AreaDashboardRenderer'
import RoomUserDashboardV2 from './pages/RoomUserDashboardV2'

type AdminView = 'building' | 'builder' | 'studio' | AreaId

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
    const handleStudioNavigation = () => setAdminView('studio')

    window.addEventListener('mws-open-room-control', handleRoomNavigation)
    window.addEventListener('mws-open-builder', handleBuilderNavigation)
    window.addEventListener('mws-open-dashboard-studio', handleStudioNavigation)
    return () => {
      window.removeEventListener('mws-open-room-control', handleRoomNavigation)
      window.removeEventListener('mws-open-builder', handleBuilderNavigation)
      window.removeEventListener('mws-open-dashboard-studio', handleStudioNavigation)
    }
  }, [access.role])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [adminView, access.role])

  if (access.role === 'room-user') {
    const area = areaForRoom(access.room)
    if (!area) {
      return (
        <div className="mws-app-root" data-theme={theme} data-space={MWS_SPACE}>
          <AccessPendingV2 user={hass.user} isMock={isMock} />
        </div>
      )
    }
    return (
      <div className="mws-app-root" data-theme={theme} data-space={MWS_SPACE}>
        <RoomUserProtectedBoundary>
          <RoomUserDashboardV2 area={area} theme={theme} onToggleTheme={toggleTheme} />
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

  const activeArea = adminView === 'building' || adminView === 'builder' || adminView === 'studio'
    ? undefined
    : areaManifest[adminView]

  if (adminView === 'builder') {
    page = <ConfigurationBuilderV1 onBack={() => setAdminView('building')} />
  } else if (adminView === 'studio') {
    page = <DashboardStudio onBack={() => setAdminView('building')} />
  } else if (activeArea) {
    page = <AreaDashboardRenderer area={activeArea} onBack={() => setAdminView('building')} />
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
