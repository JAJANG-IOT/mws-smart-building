import { useMemo, type PropsWithChildren } from 'react'
import { entities } from '../ha/entities'
import { HassValueProvider, useHass } from '../ha/HassContext'
import type { HomeAssistantLike } from '../ha/types'

const protectedSwitchScripts: Record<string, string> = {
  [entities.itRoom.lampLeft]: entities.roomUserActions.itLighting,
  [entities.makerspace.lampLeft]: entities.roomUserActions.makerspaceLeftLighting,
  [entities.makerspace.lampRight]: entities.roomUserActions.makerspaceRightLighting,
}

function scriptService(entityId: string) {
  return entityId.startsWith('script.') ? entityId.slice('script.'.length) : entityId
}

/**
 * Application-level guard for the Teacher / Staff dashboard.
 *
 * RoomUserDashboardV2 still renders ordinary switch-like controls, but inside
 * Home Assistant every switch action is intercepted here and translated to a
 * fixed, allow-listed Home Assistant script. Unknown switch targets are denied
 * rather than being forwarded to Home Assistant.
 *
 * The HA scripts perform the real authorization check using the service-call
 * user context and the room allowlists from room_user_actions_v2.yaml.
 */
export function RoomUserProtectedBoundary({ children }: PropsWithChildren) {
  const { hass, isMock } = useHass()

  const protectedHass = useMemo<HomeAssistantLike>(() => {
    if (isMock) return hass

    return {
      ...hass,
      callService: async (domain, service, serviceData, target) => {
        if (domain !== 'switch') {
          return hass.callService(domain, service, serviceData, target)
        }

        const targetEntity = target?.entity_id
        if (typeof targetEntity !== 'string') {
          throw new Error('[MWS V2] Room User switch action denied: invalid target')
        }

        const protectedScript = protectedSwitchScripts[targetEntity]
        if (!protectedScript) {
          throw new Error(`[MWS V2] Room User switch action denied: ${targetEntity} is not allow-listed`)
        }

        const action = service === 'turn_on'
          ? 'on'
          : service === 'turn_off'
            ? 'off'
            : service === 'toggle'
              ? 'toggle'
              : null

        if (!action) {
          throw new Error(`[MWS V2] Room User switch action denied: ${service} is not supported`)
        }

        return hass.callService('script', scriptService(protectedScript), { action })
      },
    }
  }, [hass, isMock])

  if (isMock) return children

  return (
    <HassValueProvider value={{ hass: protectedHass, isMock: false }}>
      {children}
    </HassValueProvider>
  )
}
