import { createContext, useContext, type PropsWithChildren } from 'react'
import { mockHass } from './mock'
import type { HassContextValue, HomeAssistantLike } from './types'

declare global {
  interface Window {
    __MWS_HASS__?: HomeAssistantLike
  }
}

const HassContext = createContext<HassContextValue>({
  hass: mockHass,
  isMock: true,
})

export function HassProvider({ children }: PropsWithChildren) {
  const hass = window.__MWS_HASS__ ?? mockHass
  const isMock = !window.__MWS_HASS__

  return (
    <HassContext.Provider value={{ hass, isMock }}>
      {children}
    </HassContext.Provider>
  )
}

export function useHass() {
  return useContext(HassContext)
}
