import { useEffect, useState } from 'react'
import type { AreaDefinition } from '../config/areaManifest'
import type { HomeAssistantLike } from './types'

type DashboardConfig = AreaDefinition['dashboard']
type DashboardResponse = { dashboard: DashboardConfig | null }
type CallWS = HomeAssistantLike['callWS']

const mockKey = (areaId: string) => `mws-dashboard:${areaId}`

export async function loadDashboard(callWS: CallWS, areaId: string, isMock: boolean): Promise<DashboardConfig | null> {
  if (isMock) {
    const value = window.localStorage.getItem(mockKey(areaId))
    return value ? JSON.parse(value) as DashboardConfig : null
  }
  if (!callWS) throw new Error('Home Assistant WebSocket API is unavailable.')
  const response = await callWS<DashboardResponse>({ type: 'mws_smart_building/dashboard/get', area_id: areaId })
  return response.dashboard
}

export async function saveDashboard(callWS: CallWS, areaId: string, dashboard: DashboardConfig, isMock: boolean): Promise<void> {
  if (isMock) {
    window.localStorage.setItem(mockKey(areaId), JSON.stringify(dashboard))
    return
  }
  if (!callWS) throw new Error('Home Assistant WebSocket API is unavailable.')
  await callWS({ type: 'mws_smart_building/dashboard/save', area_id: areaId, dashboard })
}

export function useStoredAreaDashboard(area: AreaDefinition, callWS: CallWS, isMock: boolean, enabled = true) {
  const [stored, setStored] = useState<{ areaId: string; dashboard: DashboardConfig | null } | null>(null)

  useEffect(() => {
    if (!enabled) return
    let active = true
    void loadDashboard(callWS, area.id, isMock)
      .then((dashboard) => { if (active) setStored({ areaId: area.id, dashboard }) })
      .catch((error) => {
        console.error(`[MWS] Could not load ${area.id} dashboard layout`, error)
        if (active) setStored({ areaId: area.id, dashboard: null })
      })
    return () => { active = false }
  }, [area.id, callWS, enabled, isMock])

  return enabled && stored?.areaId === area.id && stored.dashboard ? { ...area, dashboard: stored.dashboard } : area
}
