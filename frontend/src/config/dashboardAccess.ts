import type { HassUser } from '../ha/types'

export type ManagedRoom = 'it-room' | 'makerspace'

export type DashboardAccess =
  | { role: 'noc-admin' }
  | { role: 'room-user'; room: ManagedRoom }
  | { role: 'unassigned'; reason: 'missing-user' | 'not-assigned' }

/**
 * V2 dashboard access registry.
 *
 * Home Assistant administrators/owners are always routed to the NOC/Admin UI.
 * Non-admin users must be assigned here by their Home Assistant user ID.
 *
 * IMPORTANT FOR HAOS DEPLOYMENT:
 * Keep these IDs aligned with the backend allowlist helpers created by
 * packages/room_user_actions_v2.yaml:
 * - input_text.mws_it_room_user_ids
 * - input_text.mws_makerspace_user_ids
 * - input_text.mws_noc_user_ids
 *
 * The frontend registry decides which dashboard a user sees. The backend
 * allowlists decide which protected scripts are actually allowed to actuate.
 * MWS Smart Building Studio will replace this hand-edited duplication after
 * V2 is released.
 */
export const roomUserAssignments: Record<string, ManagedRoom> = {
  // 'HOME_ASSISTANT_USER_ID': 'it-room',
  // 'ANOTHER_HOME_ASSISTANT_USER_ID': 'makerspace',
}

/** Optional: allow a trusted non-admin account to use the NOC UI. */
export const extraNocUserIds = new Set<string>([
  // 'HOME_ASSISTANT_USER_ID',
])

function previewAccess(search: string): DashboardAccess | null {
  const params = new URLSearchParams(search)
  const role = params.get('role')

  if (role === 'unassigned') {
    return { role: 'unassigned', reason: 'not-assigned' }
  }

  if (role !== 'user') return null

  return {
    role: 'room-user',
    room: params.get('room') === 'makerspace' ? 'makerspace' : 'it-room',
  }
}

export function resolveDashboardAccess({
  user,
  isMock,
  search = '',
}: {
  user?: HassUser | null
  isMock: boolean
  search?: string
}): DashboardAccess {
  // Query-string role switching is LOCAL PREVIEW ONLY. It is intentionally
  // ignored inside Home Assistant so a URL cannot elevate or change access.
  if (isMock) {
    const preview = previewAccess(search)
    if (preview) return preview
  }

  if (!user) return { role: 'unassigned', reason: 'missing-user' }

  if (user.is_admin || user.is_owner || extraNocUserIds.has(user.id)) {
    return { role: 'noc-admin' }
  }

  const assignedRoom = roomUserAssignments[user.id]
  if (assignedRoom) return { role: 'room-user', room: assignedRoom }

  return { role: 'unassigned', reason: 'not-assigned' }
}
