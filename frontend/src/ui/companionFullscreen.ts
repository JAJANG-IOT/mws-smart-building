type ImmersiveSnapshot = {
  frame: HTMLElement
  frameStyle: string | null
  htmlStyle: string | null
  bodyStyle: string | null
}

let immersiveSnapshot: ImmersiveSnapshot | null = null
let immersiveActive = false

function setImportant(element: HTMLElement, property: string, value: string) {
  element.style.setProperty(property, value, 'important')
}

function enterImmersive(frame: HTMLElement) {
  if (immersiveActive) return

  const ownerDocument = frame.ownerDocument
  immersiveSnapshot = {
    frame,
    frameStyle: frame.getAttribute('style'),
    htmlStyle: ownerDocument.documentElement.getAttribute('style'),
    bodyStyle: ownerDocument.body?.getAttribute('style') ?? null,
  }

  setImportant(frame, 'position', 'fixed')
  setImportant(frame, 'inset', '0')
  setImportant(frame, 'width', '100vw')
  setImportant(frame, 'height', '100dvh')
  setImportant(frame, 'min-width', '100vw')
  setImportant(frame, 'min-height', '100dvh')
  setImportant(frame, 'max-width', 'none')
  setImportant(frame, 'max-height', 'none')
  setImportant(frame, 'margin', '0')
  setImportant(frame, 'border', '0')
  setImportant(frame, 'z-index', '2147483647')
  setImportant(frame, 'background', '#081018')

  setImportant(ownerDocument.documentElement, 'overflow', 'hidden')
  if (ownerDocument.body) setImportant(ownerDocument.body, 'overflow', 'hidden')

  frame.setAttribute('data-mws-immersive', 'true')
  immersiveActive = true
}

function restoreAttribute(element: HTMLElement, name: string, value: string | null) {
  if (value === null) element.removeAttribute(name)
  else element.setAttribute(name, value)
}

function exitImmersive() {
  const snapshot = immersiveSnapshot
  if (!snapshot) {
    immersiveActive = false
    return
  }

  const ownerDocument = snapshot.frame.ownerDocument
  restoreAttribute(snapshot.frame, 'style', snapshot.frameStyle)
  restoreAttribute(ownerDocument.documentElement, 'style', snapshot.htmlStyle)
  if (ownerDocument.body) restoreAttribute(ownerDocument.body, 'style', snapshot.bodyStyle)
  snapshot.frame.removeAttribute('data-mws-immersive')

  immersiveSnapshot = null
  immersiveActive = false
}

function findFullscreenButton(root: ShadowRoot) {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('.bc-more-menu button')).find((button) =>
    /(?:^|\s)(?:Exit )?Fullscreen\s*$/.test(button.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
  )
}

function updateFullscreenLabel(root: ShadowRoot) {
  const button = findFullscreenButton(root)
  if (!button) return

  const label = immersiveActive ? 'Exit Fullscreen' : 'Fullscreen'
  const textNode = Array.from(button.childNodes).findLast((node) => node.nodeType === Node.TEXT_NODE)
  if (textNode) textNode.textContent = label
  button.setAttribute('aria-pressed', immersiveActive ? 'true' : 'false')
  button.setAttribute('title', immersiveActive ? 'Exit immersive view' : 'Open immersive view')
}

function eventButton(event: Event) {
  return event.composedPath().find((node): node is HTMLButtonElement => node instanceof HTMLButtonElement)
}

export function installCompanionFullscreenBridge(root: ShadowRoot) {
  const observer = new MutationObserver(() => updateFullscreenLabel(root))

  const onClickCapture = (event: Event) => {
    const button = eventButton(event)
    if (!button || !button.closest('.bc-more-menu')) return

    const label = button.textContent?.replace(/\s+/g, ' ').trim() ?? ''
    if (!/(?:Exit )?Fullscreen$/.test(label)) return

    // In the Home Assistant custom panel the React app is embedded in a
    // same-origin iframe. Companion App WebViews do not reliably implement
    // the browser Fullscreen API for that iframe, so make the panel iframe
    // cover the Home Assistant shell instead. Localhost/non-iframe usage is
    // left to the normal browser Fullscreen API handled by React.
    const frame = window.frameElement
    if (!(frame instanceof HTMLElement)) return

    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()

    if (immersiveActive) exitImmersive()
    else enterImmersive(frame)

    updateFullscreenLabel(root)

    // React normally closes this menu after its fullscreen handler runs. We
    // intercepted that handler, so close the More menu through its own toggle.
    queueMicrotask(() => {
      const moreButton = root.querySelector<HTMLButtonElement>('.bc-more-wrap > button')
      moreButton?.click()
    })
  }

  root.addEventListener('click', onClickCapture, true)
  observer.observe(root, { childList: true, subtree: true })
  updateFullscreenLabel(root)

  return () => {
    observer.disconnect()
    root.removeEventListener('click', onClickCapture, true)
    exitImmersive()
  }
}
