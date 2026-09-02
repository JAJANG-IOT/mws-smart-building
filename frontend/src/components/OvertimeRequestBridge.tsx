import { useEffect } from 'react'
import { useHass } from '../ha/HassContext'

export function OvertimeRequestBridge() {
  const { hass, isMock } = useHass()

  useEffect(() => {
    const handleRequest = async (event: Event) => {
      const request = event as CustomEvent<{ room?: string; endTime?: string; reason?: string }>
      const room = request.detail?.room
      const endTime = request.detail?.endTime
      const reason = request.detail?.reason

      if (!room || !endTime || !reason || isMock) return

      try {
        await hass.callService('script', 'mws_submit_overtime_request', {
          room,
          end_time: `${endTime}:00`,
          reason,
          requested_by_name: hass.user?.name ?? 'Home Assistant user',
          requested_by_id: hass.user?.id ?? 'unknown',
        })
        window.dispatchEvent(new CustomEvent('mws-room-overtime-request-result', {
          detail: { ok: true, room, endTime },
        }))
      } catch (error) {
        console.error('[MWS V2] Failed to submit overtime request', error)
        window.dispatchEvent(new CustomEvent('mws-room-overtime-request-result', {
          detail: { ok: false, room, endTime },
        }))
      }
    }

    window.addEventListener('mws-room-overtime-request', handleRequest)
    return () => window.removeEventListener('mws-room-overtime-request', handleRequest)
  }, [hass, isMock])

  return null
}
