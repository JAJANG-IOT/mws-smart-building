export type BuildingVisualState = 'open' | 'closed' | 'holiday' | 'force-closed'

type QueryRoot = Document | ShadowRoot

function localPreviewOverride(): BuildingVisualState | null {
  if (!['localhost', '127.0.0.1'].includes(window.location.hostname)) return null

  const value = new URLSearchParams(window.location.search).get('state')
  if (value === 'open' || value === 'closed' || value === 'holiday' || value === 'force-closed') {
    return value
  }
  return null
}

function inferState(app: HTMLElement): BuildingVisualState {
  const chips = Array.from(app.querySelectorAll<HTMLElement>('.bc-chip-row .bc-chip'))
  const text = chips.map((chip) => chip.textContent ?? '').join(' ').toLowerCase()

  if (app.querySelector('.bc-chip-danger') || text.includes('force closed')) return 'force-closed'
  if (text.includes('holiday')) return 'holiday'
  if (text.includes('open now')) return 'open'
  return 'closed'
}

function applyState(root: QueryRoot) {
  const app = root.querySelector<HTMLElement>('.bc-app')
  if (!app) return

  const state = localPreviewOverride() ?? inferState(app)
  if (app.dataset.buildingState !== state) app.dataset.buildingState = state

  const scheduleChip = app.querySelector<HTMLElement>('.bc-chip-row .bc-chip:first-child')
  if (scheduleChip) scheduleChip.dataset.stateTone = state
}

export function installBuildingStateFeedback(root: QueryRoot) {
  let frame = 0
  const update = () => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => applyState(root))
  }

  const observer = new MutationObserver(update)
  observer.observe(root, { childList: true, subtree: true, characterData: true })
  update()

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
  }
}
