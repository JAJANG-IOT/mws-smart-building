import type { HomeAssistantLike } from './types'

type RegistryArea = {
  area_id: string
  name: string
  floor_id?: string | null
}

type RegistryFloor = {
  floor_id: string
  name: string
}

type RegistryDevice = {
  id: string
  area_id?: string | null
}

type RegistryEntity = {
  entity_id: string
  area_id?: string | null
  device_id?: string | null
}

export type HaAreaInventory = {
  areaId: string
  name: string
  floorId: string | null
  floorName: string
  deviceCount: number
  entityCount: number
}

type CallWS = HomeAssistantLike['callWS']

function registryList<T>(value: unknown, label: string): T[] {
  if (!Array.isArray(value)) throw new Error(`Home Assistant returned an invalid ${label} registry response.`)
  return value as T[]
}

export async function loadAreaInventory(callWS: CallWS): Promise<HaAreaInventory[]> {
  if (!callWS) throw new Error('Home Assistant WebSocket API is unavailable.')

  const [areaValue, floorValue, deviceValue, entityValue] = await Promise.all([
    callWS({ type: 'config/area_registry/list' }),
    callWS({ type: 'config/floor_registry/list' }),
    callWS({ type: 'config/device_registry/list' }),
    callWS({ type: 'config/entity_registry/list' }),
  ])
  const areas = registryList<RegistryArea>(areaValue, 'area')
  const floors = registryList<RegistryFloor>(floorValue, 'floor')
  const devices = registryList<RegistryDevice>(deviceValue, 'device')
  const entities = registryList<RegistryEntity>(entityValue, 'entity')
  const floorNames = new Map(floors.map((floor) => [floor.floor_id, floor.name]))
  const deviceAreas = new Map(devices.map((device) => [device.id, device.area_id ?? null]))

  return areas
    .map((area) => {
      const deviceIds = new Set(devices.filter((device) => device.area_id === area.area_id).map((device) => device.id))
      const entityIds = new Set(entities
        .filter((entity) => (entity.area_id ?? (entity.device_id ? deviceAreas.get(entity.device_id) : null)) === area.area_id)
        .map((entity) => entity.entity_id))
      return {
        areaId: area.area_id,
        name: area.name,
        floorId: area.floor_id ?? null,
        floorName: area.floor_id ? floorNames.get(area.floor_id) ?? 'Unknown floor' : 'No floor assigned',
        deviceCount: deviceIds.size,
        entityCount: entityIds.size,
      }
    })
    .sort((left, right) => left.floorName.localeCompare(right.floorName) || left.name.localeCompare(right.name))
}
