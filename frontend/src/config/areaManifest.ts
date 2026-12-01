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

export type AreaDefinition = {
  id: AreaId
  room: ManagedRoom
  name: string
  building: AreaBuilding
  floor: string
  category: 'staff-room' | 'class-room' | 'makerspace' | 'corridor' | 'outdoor'
  icon: string
  controlProfile?: 'it-room-pilot' | 'makerspace-pilot'
  capabilities: AreaCapability[]
  lightingGroups: Array<{
    id: string
    entity: string
    priority: number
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

export const managedAreas = Object.values(areaModules)

export const areaManifest: Record<AreaId, AreaDefinition> = managedAreas.reduce((manifest, area) => {
  if (manifest[area.id]) throw new Error(`Duplicate area ID: ${area.id}`)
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
