import { entities } from '../ha/entities'

export type AreaId = 'smp-it-room' | 'smp-makerspace'
export type AreaBuilding = 'tk' | 'sd' | 'smp'
export type ManagedRoom = 'it-room' | 'makerspace'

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
  floor: 'floor-1'
  category: 'staff-room' | 'makerspace'
  icon: string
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
}

export const areaManifest: Record<AreaId, AreaDefinition> = {
  'smp-it-room': {
    id: 'smp-it-room',
    room: 'it-room',
    name: 'IT Room',
    building: 'smp',
    floor: 'floor-1',
    category: 'staff-room',
    icon: 'itRoom',
    capabilities: ['lighting', 'presence', 'air-conditioning', 'overtime', 'observer-mode', 'automation-timers'],
    lightingGroups: [
      { id: 'main', entity: entities.itRoom.lampLeft, priority: 1 },
    ],
    sensors: {
      presence: entities.itRoom.occupancy,
    },
    runtime: {
      operatingMode: entities.itRoom.operatingMode,
      automationStatus: entities.itRoom.automationStatus,
      lightCondition: entities.itRoom.lightCondition,
      overtimeEnabled: entities.itRoom.overtimeEnabled,
      overtimeEnd: entities.itRoom.overtimeEnd,
      adminScript: entities.nocActions.itRoom,
    },
    timers: [
      { entity: entities.itRoom.lampAutoOffTimer, label: 'Lamp Auto-Off', icon: 'light' },
      { entity: entities.itRoom.roomIdleTimer, label: 'Room Idle', icon: 'occupancy' },
      { entity: entities.itRoom.acMinOnTimer, label: 'AC Min ON', icon: 'snow' },
      { entity: entities.itRoom.acMinOffTimer, label: 'AC Min OFF', icon: 'snow' },
      { entity: entities.itRoom.acMaxRuntimeTimer, label: 'AC Max Runtime', icon: 'timer' },
    ],
  },
  'smp-makerspace': {
    id: 'smp-makerspace',
    room: 'makerspace',
    name: 'Makerspace',
    building: 'smp',
    floor: 'floor-1',
    category: 'makerspace',
    icon: 'makerspace',
    capabilities: ['lighting', 'overtime', 'observer-mode', 'automation-timers'],
    lightingGroups: [
      { id: 'left', entity: entities.makerspace.lampLeft, priority: 1 },
      { id: 'right', entity: entities.makerspace.lampRight, priority: 2 },
    ],
    sensors: {},
    runtime: {
      operatingMode: entities.makerspace.operatingMode,
      automationStatus: entities.makerspace.automationStatus,
      lightCondition: entities.makerspace.lightCondition,
      overtimeEnabled: entities.makerspace.overtimeEnabled,
      overtimeEnd: entities.makerspace.overtimeEnd,
      adminScript: entities.nocActions.makerspace,
    },
    timers: [
      { entity: entities.makerspace.leftLampAutoOffTimer, label: 'Left Lamp Auto-Off', icon: 'light' },
      { entity: entities.makerspace.rightLampAutoOffTimer, label: 'Right Lamp Auto-Off', icon: 'light' },
    ],
  },
}

export const buildingOptions: Array<{ id: AreaBuilding; label: string }> = [
  { id: 'tk', label: 'TK' },
  { id: 'sd', label: 'SD' },
  { id: 'smp', label: 'SMP' },
]

export const managedAreas = Object.values(areaManifest)

export function areaForRoom(room: ManagedRoom): AreaDefinition {
  return managedAreas.find((area) => area.room === room)!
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
