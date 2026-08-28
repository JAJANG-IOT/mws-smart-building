import type { HassEntity, HassUser } from '../ha/types'

export type ManagedRoom = 'it-room' | 'makerspace'

export type DashboardAccess =
  | { role: 'noc-admin' }
  | { role: 'room-user'; room: ManagedRoom }
  | { role: 'unassigned'; reason: 'missing-user' | 'not-assigned' }

const ACCESS_HELPERS = {
  noc: 'input_text.mws_noc_user_ids',
  itRoom: 'input_text.mws_it_room_user_ids',
  makerspace: 'input_text.mws_makerspace_user_ids',
} as const

/**
 * Optional static fallback registry.
 *
 * HAOS V2 normally reads room assignments directly from the three
 * input_text.mws_*_user_ids helpers created by room_user_actions_v2.yaml.
 * Keep this registry empty unless a temporary fallback is deliberately needed
 * while the helper package is unavailable.
 */
export const roomUserAssignments: Record<string, ManagedRoom> = {
  // 'HOME_ASSISTANT_USER_ID': 'it-room',
}

/** Optional static fallback for a trusted non-admin NOC account. */
export const extraNocUserIds = new Set<string>([
  // 'HOME_ASSISTANT_USER_ID',
])

function parseUserIds(value?: string): Set<string> {
  return new Set(
    (value || '')
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean),
  )
}

function helperState(states: Record<string, HassEntity> | undefined, entityId: string): string | undefined {
  return states?.[entityId]?.state
}

function resolveHelperAccess(
  userId: string,
  states: Record<string, HassEntity> | undefined,
): DashboardAccess | null {
  if (!states) return null

  const nocState = helperState(states, ACCESS_HELPERS.noc)
  const itState = helperState(states, ACCESS_HELPERS.itRoom)
  const makerspaceState = helperState(states, ACCESS_HELPERS.makerspace)
  const helpersAvailable = [nocState, itState, makerspaceState].some((value) => value !== undefined)

  if (!helpersAvailable) return null

  if (parseUserIds(nocState).has(userId)) {
    return { role: 'noc-admin' }
  }

  const roomMatches: ManagedRoom[] = []
  if (parseUserIds(itState).has(userId)) roomMatches.push('it-room')
  if (parseUserIds(makerspaceState).has(userId)) roomMatches.push('makerspace')

  // One non-admin account maps to one room in V2. If the same ID is entered in
  // both room helpers, fail closed instead of guessing which room to expose.
  if (roomMatches.length === 1) {
    return { role: 'room-user', room: roomMatches[0] }
  }

  return { role: 'unassigned', reason: 'not-assigned' }
}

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
  states,
  isMock,
  search = '',
}: {
  user?: HassUser | null
  states?: Record<string, HassEntity>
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

  // Native HA administrators/owners always retain NOC access.
  if (user.is_admin || user.is_owner) {
    return { role: 'noc-admin' }
  }

  // In HAOS, use the same helpers that authorize protected backend scripts.
  // This removes the previous duplicate hard-coded room assignment step.
  const helperAccess = resolveHelperAccess(user.id, states)
  if (helperAccess) return helperAccess

  // Fallback only when the helper package is not loaded.
  if (extraNocUserIds.has(user.id)) return { role: 'noc-admin' }

  const assignedRoom = roomUserAssignments[user.id]
  if (assignedRoom) return { role: 'room-user', room: assignedRoom }

  return { role: 'unassigned', reason: 'not-assigned' }
}
