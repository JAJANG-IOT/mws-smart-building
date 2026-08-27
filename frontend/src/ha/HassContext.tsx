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

type HassProviderProps = PropsWithChildren<{
  hass?: HomeAssistantLike
}>

export function HassProvider({ children, hass: injectedHass }: HassProviderProps) {
  const hass = injectedHass ?? window.__MWS_HASS__ ?? mockHass
  const isMock = !injectedHass && !window.__MWS_HASS__

  return (
    <HassContext.Provider value={{ hass, isMock }}>
      {children}
    </HassContext.Provider>
  )
}

export function HassValueProvider({ children, value }: PropsWithChildren<{ value: HassContextValue }>) {
  return (
    <HassContext.Provider value={value}>
      {children}
    </HassContext.Provider>
  )
}

export function useHass() {
  return useContext(HassContext)
}
