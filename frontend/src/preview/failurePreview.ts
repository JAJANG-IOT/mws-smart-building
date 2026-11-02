import type { ManagedRoom } from '../config/areaManifest'

export type PreviewFault =
  | 'weather'
  | 'it-sensor'
  | 'it-light'
  | 'it-automation'
  | 'maker-left'
  | 'maker-right'
  | 'maker-automation'
  | 'holiday'
  | 'outside-hours'
  | 'timer'
  | 'it-timer'
  | 'maker-timer'

const knownFaults = new Set<PreviewFault>([
  'weather',
  'it-sensor',
  'it-light',
  'it-automation',
  'maker-left',
  'maker-right',
  'maker-automation',
  'holiday',
  'outside-hours',
  'timer',
  'it-timer',
  'maker-timer',
])

function expandAll(target: Set<PreviewFault>) {
  ;[
    'weather',
    'it-sensor',
    'it-light',
    'it-automation',
    'maker-left',
    'maker-right',
    'maker-automation',
    'timer',
  ].forEach((fault) => target.add(fault as PreviewFault))
}

export function readPreviewFaults(search = typeof window !== 'undefined' ? window.location.search : '') {
  const params = new URLSearchParams(search)
  const faults = new Set<PreviewFault>()

  for (const raw of params.getAll('fault')) {
    for (const token of raw.split(',')) {
      const value = token.trim().toLowerCase()
      if (value === 'all') {
        expandAll(faults)
      } else if (knownFaults.has(value as PreviewFault)) {
        faults.add(value as PreviewFault)
      }
    }
  }

  // Keep the earlier Alert Center preview URLs working.
  const alertMode = params.get('alerts')
  if (alertMode === 'warning') faults.add('it-automation')

  return faults
}

export function hasPreviewFault(fault: PreviewFault, search?: string) {
  return readPreviewFaults(search).has(fault)
}

export function hasRoomTimerFault(room: ManagedRoom, search?: string) {
  const faults = readPreviewFaults(search)
  return faults.has('timer') || faults.has(room === 'it-room' ? 'it-timer' : 'maker-timer')
}

export function previewFaultSummary(search = typeof window !== 'undefined' ? window.location.search : '') {
  const faults = Array.from(readPreviewFaults(search))
  return faults.length ? faults.join(', ') : null
}
