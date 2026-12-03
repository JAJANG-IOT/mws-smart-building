export type AreaId = string
export type AreaBuilding = string
export type ManagedRoom = string

export type AreaCapability =
  | 'lighting'
  | 'presence'
  | 'air-conditioning'
  | 'overtime'
  | 'observer-mode'
  | 'automation-timers'

export type DashboardWidgetId =
  | 'presence'
  | 'natural-light'
  | 'ac-command'
  | 'overtime'
  | 'automation'
  | 'observer'
  | 'manual-hold'
  | 'lamp-auto-off'
  | 'vacation'
  | `lighting:${string}`

export type DashboardControlId =
  | 'ac'
  | 'overtime'
  | 'overtime-end'
  | 'manual-hold'
  | 'observer'
  | 'automation'
  | `lighting:${string}`

export type AreaDefinition = {
  id: AreaId
  room: ManagedRoom
  name: string
  building: AreaBuilding
  floor: string
  category: 'staff-room' | 'class-room' | 'makerspace' | 'corridor' | 'outdoor'
  icon: string
  capabilities: AreaCapability[]
  lightingGroups: Array<{
    id: string
    name: string
    entity: string
    priority: number
    adminActions: { on: string; off: string }
    roomUserScript: string
  }>
  sensors: {
    presence?: string
    illuminance?: string
  }
  runtime: {
    operatingMode: string
    automationStatus: string
    lightCondition: string
    overtimeEnabled: string
    overtimeEnd: string
    adminScript: string
    acExpected?: string
    acMinOnTimer?: string
    acMinOffTimer?: string
    smartControlEnabled?: string
    observerMode?: string
    manualHold?: string
    vacationMode?: string
    lampAutoOffEnabled?: string
    lampAutoOffMinutes?: string
    roomUserAcScript?: string
    lastDecision: string
    decisionReason: string
  }
  dashboard: {
    admin: {
      automationSubtitle: string
      healthyStates: string[]
      metrics: DashboardWidgetId[]
      devices: DashboardWidgetId[]
      activity: DashboardWidgetId[]
      controls: DashboardControlId[]
    }
    roomUser: {
      status: DashboardWidgetId[]
      controls: DashboardControlId[]
    }
  }
  timers: Array<{
    entity: string
    label: string
    icon: string
  }>
  access: {
    userIdsHelper: string
  }
}

const areaModules = import.meta.glob('./areas/*.json', { eager: true, import: 'default' }) as Record<string, AreaDefinition>

function validateArea(area: AreaDefinition) {
  const groupIds = new Set<string>()
  for (const group of area.lightingGroups) {
    if (groupIds.has(group.id)) throw new Error(`Duplicate lighting group ID in ${area.id}: ${group.id}`)
    groupIds.add(group.id)
  }

  const configuredItems = [
    ...area.dashboard.admin.metrics,
    ...area.dashboard.admin.devices,
    ...area.dashboard.admin.activity,
    ...area.dashboard.admin.controls,
    ...area.dashboard.roomUser.status,
    ...area.dashboard.roomUser.controls,
  ]
  for (const item of configuredItems) {
    if (item.startsWith('lighting:') && !groupIds.has(item.slice('lighting:'.length))) {
      throw new Error(`Unknown lighting group in ${area.id} dashboard: ${item}`)
    }
  }

  if (area.dashboard.roomUser.controls.includes('ac') && !area.runtime.roomUserAcScript) {
    throw new Error(`Missing room-user AC script for ${area.id}`)
  }
}

export const managedAreas = Object.values(areaModules)

export const areaManifest: Record<AreaId, AreaDefinition> = managedAreas.reduce((manifest, area) => {
  if (manifest[area.id]) throw new Error(`Duplicate area ID: ${area.id}`)
  validateArea(area)
  manifest[area.id] = area
  return manifest
}, {} as Record<AreaId, AreaDefinition>)

export const buildingOptions: Array<{ id: AreaBuilding; label: string }> = [
  { id: 'tk', label: 'TK' },
  { id: 'sd', label: 'SD' },
  { id: 'smp', label: 'SMP' },
]

export function areaForRoom(room: ManagedRoom): AreaDefinition | undefined {
  return managedAreas.find((area) => area.room === room)
}

export function resolveAreaId(value?: string | null): AreaId | null {
  if (!value) return null
  const normalized = value.trim().toLowerCase()
  return managedAreas.find((area) => (
    area.id === normalized
    || area.room === normalized
    || area.name.toLowerCase() === normalized
  ))?.id ?? null
}
