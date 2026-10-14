export function formatTime(value: string, fallback = 'Unavailable', malformedFallback?: string) {
  if (!value || ['unknown', 'unavailable', '00:00:00'].includes(value.toLowerCase())) return fallback
  const match = value.match(/(\d{1,2}):(\d{2})/)
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : malformedFallback ?? value
}

export function formatChanged(value?: string) {
  if (!value) return 'No timestamp'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'No timestamp'
  return new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}

export function openHaMoreInfo(entityId: string) {
  try {
    const event = new CustomEvent('hass-more-info', {
      bubbles: true,
      composed: true,
      detail: { entityId },
    })

    if (window.parent !== window) {
      const parentTarget = window.parent.document.querySelector('home-assistant') ?? window.parent.document.body
      parentTarget.dispatchEvent(event)
      return
    }

    document.dispatchEvent(event)
  } catch {
    // Local preview has no Home Assistant more-info host.
  }
}
