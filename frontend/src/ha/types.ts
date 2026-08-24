export interface HassEntity {
  entity_id?: string
  state: string
  attributes: Record<string, unknown>
  last_changed?: string
  last_updated?: string
}

export interface HassUser {
  id: string
  name: string
  is_admin: boolean
  is_owner?: boolean
}

export interface HomeAssistantLike {
  states: Record<string, HassEntity>
  user?: HassUser | null
  config?: Record<string, unknown>
  callService: (
    domain: string,
    service: string,
    serviceData?: Record<string, unknown>,
    target?: Record<string, unknown>,
  ) => Promise<unknown>
  callWS?: <T = unknown>(message: Record<string, unknown>) => Promise<T>
}

export interface HassContextValue {
  hass: HomeAssistantLike
  isMock: boolean
}
