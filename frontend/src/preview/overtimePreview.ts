export type PreviewOvertimeStatus = 'pending' | 'approved' | 'rejected'

export type PreviewOvertimeRequest = {
  room: 'IT Room' | 'Makerspace'
  endTime: string
  reason: string
  requestedBy: string
  requestedById: string
  status: PreviewOvertimeStatus
  updatedAt: string
}

const STORAGE_KEY = 'mws:v2:overtime-preview'
export const PREVIEW_OVERTIME_EVENT = 'mws-preview-overtime-request-changed'

export function readPreviewOvertimeRequest(): PreviewOvertimeRequest | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PreviewOvertimeRequest>
    if (
      (parsed.room !== 'IT Room' && parsed.room !== 'Makerspace')
      || !parsed.endTime
      || !parsed.reason
      || !parsed.status
    ) return null
    return {
      room: parsed.room,
      endTime: parsed.endTime,
      reason: parsed.reason,
      requestedBy: parsed.requestedBy || 'Teacher Preview',
      requestedById: parsed.requestedById || 'local-room-user',
      status: parsed.status,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function writePreviewOvertimeRequest(request: Omit<PreviewOvertimeRequest, 'updatedAt'>) {
  if (typeof window === 'undefined') return
  const value: PreviewOvertimeRequest = { ...request, updatedAt: new Date().toISOString() }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
  window.dispatchEvent(new CustomEvent(PREVIEW_OVERTIME_EVENT, { detail: value }))
}

export function updatePreviewOvertimeStatus(status: PreviewOvertimeStatus) {
  const current = readPreviewOvertimeRequest()
  if (!current) return
  writePreviewOvertimeRequest({ ...current, status })
}

export function clearPreviewOvertimeRequest() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(STORAGE_KEY)
  window.dispatchEvent(new CustomEvent(PREVIEW_OVERTIME_EVENT, { detail: null }))
}
