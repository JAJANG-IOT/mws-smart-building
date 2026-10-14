import { useEffect, useRef, type RefObject } from 'react'

const focusableSelector = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

type DialogFocusOptions = {
  open?: boolean
  paused?: boolean
  closeDisabled?: boolean
  onClose: () => void
}

export function useDialogFocus<T extends HTMLElement>({
  open = true,
  paused = false,
  closeDisabled = false,
  onClose,
}: DialogFocusOptions): RefObject<T | null> {
  const dialogRef = useRef<T>(null)
  const pausedRef = useRef(paused)
  const closeDisabledRef = useRef(closeDisabled)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    pausedRef.current = paused
    closeDisabledRef.current = closeDisabled
    onCloseRef.current = onClose
  }, [closeDisabled, onClose, paused])

  useEffect(() => {
    if (!open) return

    const dialog = dialogRef.current
    const root = dialog?.getRootNode()
    const previousFocus = root instanceof ShadowRoot ? root.activeElement : document.activeElement
    const controls = () => Array.from(dialog?.querySelectorAll<HTMLElement>(focusableSelector) ?? [])
    const activeElement = () => root instanceof ShadowRoot ? root.activeElement : document.activeElement

    const initialFocus = dialog?.querySelector<HTMLElement>('[data-dialog-autofocus]:not(:disabled)') ?? controls()[0]
    initialFocus?.focus()

    const handleKey = (event: KeyboardEvent) => {
      if (pausedRef.current) return
      if (event.key === 'Escape' && !closeDisabledRef.current) {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const items = controls()
      const first = items[0]
      const last = items.at(-1)
      if (!first || !last) return
      if (event.shiftKey && activeElement() === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && activeElement() === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus()
    }
  }, [open])

  return dialogRef
}
