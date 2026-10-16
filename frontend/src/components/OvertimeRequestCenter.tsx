import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { MwsIcon } from './MwsIcon'
import { formatTime } from './areaDashboardUtils'
import { entities } from '../ha/entities'
import { useHass } from '../ha/HassContext'
import { useDialogFocus } from './useDialogFocus'
import { entityState, isOn } from '../ha/selectors'
import {
  PREVIEW_OVERTIME_EVENT,
  readPreviewOvertimeRequest,
  updatePreviewOvertimeStatus,
  type PreviewOvertimeRequest,
} from '../preview/overtimePreview'
import '../styles/v2-overtime-approval.css'

function buildingRoot(): Document | ShadowRoot {
  const panel = document.querySelector('mws-building-panel') as (HTMLElement & { shadowRoot: ShadowRoot | null }) | null
  return panel?.shadowRoot ?? document
}


export function OvertimeRequestCenter() {
  const { hass, isMock } = useHass()
  const [mount, setMount] = useState<HTMLElement | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null)
  const [mockResolved, setMockResolved] = useState(false)
  const [previewRequest, setPreviewRequest] = useState<PreviewOvertimeRequest | null>(() => readPreviewOvertimeRequest())
  const dialogRef = useDialogFocus<HTMLElement>({ open, closeDisabled: Boolean(busy), onClose: () => setOpen(false) })

  const params = useMemo(() => typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams(), [])
  const urlMockPending = isMock && params.get('request') === 'pending' && !mockResolved
  const storedMockPending = isMock && previewRequest?.status === 'pending'
  const mockPending = urlMockPending || storedMockPending
  const pending = mockPending || isOn(hass, entities.overtimeRequest.pending)

  const room = urlMockPending
    ? (params.get('requestRoom') === 'makerspace' ? 'Makerspace' : 'IT Room')
    : storedMockPending && previewRequest
      ? previewRequest.room
      : entityState(hass, entities.overtimeRequest.room, 'IT Room')
  const endTime = urlMockPending
    ? formatTime(params.get('requestEnd') ?? '18:00', '18:00', '18:00')
    : storedMockPending && previewRequest
      ? formatTime(previewRequest.endTime, '18:00', '18:00')
      : formatTime(entityState(hass, entities.overtimeRequest.end, '18:00'), '18:00', '18:00')
  const reason = urlMockPending
    ? (params.get('requestReason') ?? 'Robotics Club')
    : storedMockPending && previewRequest
      ? previewRequest.reason
      : entityState(hass, entities.overtimeRequest.reason, 'Room use extension')
  const requestedBy = urlMockPending
    ? (params.get('requestBy') ?? 'Teacher Preview')
    : storedMockPending && previewRequest
      ? previewRequest.requestedBy
      : entityState(hass, entities.overtimeRequest.userName, 'Home Assistant user')

  const forceClosed = isOn(hass, entities.school.forceClosed)
  const holiday = isOn(hass, entities.school.holiday)
  const approvalBlocked = forceClosed || holiday

  useEffect(() => {
    if (!isMock) return
    const sync = () => setPreviewRequest(readPreviewOvertimeRequest())
    window.addEventListener(PREVIEW_OVERTIME_EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(PREVIEW_OVERTIME_EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [isMock])

  useEffect(() => {
    if (!pending) return

    let cancelled = false
    let host: HTMLDivElement | null = null
    let frame = 0

    const attach = () => {
      if (cancelled) return
      const root = buildingRoot()
      const header = root.querySelector<HTMLElement>('.bcv2-header-right')
        ?? root.querySelector<HTMLElement>('.rcv2-header-actions')
        ?? root.querySelector<HTMLElement>('.rcv2-header')
      if (!header) {
        frame = window.requestAnimationFrame(attach)
        return
      }
      host = document.createElement('div')
      host.className = 'mws-overtime-request-host'
      const moreInfo = header.querySelector<HTMLElement>('.rcv2-more-info')
      header.insertBefore(host, moreInfo ?? header.firstChild)
      setMount(host)
    }

    attach()
    return () => {
      cancelled = true
      if (frame) window.cancelAnimationFrame(frame)
      setMount(null)
      host?.remove()
    }
  }, [pending])

  useEffect(() => {
    if (!pending) setOpen(false)
  }, [pending])


  const decide = async (decision: 'approve' | 'reject') => {
    if (busy || (decision === 'approve' && approvalBlocked)) return
    setBusy(decision)

    if (isMock) {
      window.setTimeout(() => {
        if (storedMockPending) updatePreviewOvertimeStatus(decision === 'approve' ? 'approved' : 'rejected')
        if (urlMockPending) setMockResolved(true)
        setBusy(null)
        setOpen(false)
      }, 450)
      return
    }

    try {
      await hass.callService('script', decision === 'approve' ? 'mws_approve_overtime_request' : 'mws_reject_overtime_request')
    } catch (error) {
      console.error(`[MWS V2] Failed to ${decision} overtime request`, error)
    } finally {
      setBusy(null)
    }
  }

  const openRoom = () => {
    setOpen(false)
    window.dispatchEvent(new CustomEvent('mws-open-room-control', { detail: { room }, cancelable: true }))
  }

  if (!pending) return null

  const launcher = mount ? createPortal(
    <button className="mws-overtime-request-launcher" type="button" aria-label={`Pending overtime request for ${room}`} onClick={() => setOpen(true)}>
      <MwsIcon name="overtime" size={18} />
      <span>1</span>
    </button>,
    mount,
  ) : null

  return (
    <>
      {launcher}
      {open && (
        <div className="mws-overtime-approval-backdrop" role="presentation" onMouseDown={() => !busy && setOpen(false)}>
          <section ref={dialogRef} className="mws-overtime-approval" role="dialog" aria-modal="true" aria-label={`${room} overtime request`} onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <span className="mws-overtime-approval-icon"><MwsIcon name="overtime" size={21} /></span>
              <div><span>NOC / ADMIN REQUEST</span><h2>Overtime Approval</h2><small>{room}</small></div>
              <button type="button" aria-label="Close overtime request" disabled={Boolean(busy)} onClick={() => setOpen(false)}><MwsIcon name="close" size={19} /></button>
            </header>

            <div className="mws-overtime-approval-body">
              <div className="mws-overtime-request-hero">
                <div><span>Requested until</span><strong>{endTime}</strong></div>
                <span className="mws-overtime-request-room"><MwsIcon name={room === 'IT Room' ? 'itRoom' : 'makerspace'} size={20} /> {room}</span>
              </div>

              <div className="mws-overtime-request-grid">
                <div><span>Requested by</span><strong>{requestedBy}</strong></div>
                <div><span>Reason</span><strong>{reason}</strong></div>
                <div><span>Building state</span><strong>{forceClosed ? 'Force Closed' : holiday ? 'Holiday' : 'Schedule protected'}</strong></div>
                <div><span>Approval result</span><strong>{approvalBlocked ? 'Blocked by safety policy' : `Enable ${room} overtime until ${endTime}`}</strong></div>
              </div>

              {approvalBlocked && (
                <div className="mws-overtime-policy-warning">
                  <MwsIcon name="shield" size={17} />
                  <span>This request cannot be approved while Force Close or the school holiday policy is active.</span>
                </div>
              )}
            </div>

            <footer>
              <button className="is-room" type="button" disabled={Boolean(busy)} onClick={openRoom}>
                <MwsIcon name={room === 'IT Room' ? 'itRoom' : 'makerspace'} size={16} /> Open Room
              </button>
              <button className="is-reject" type="button" disabled={Boolean(busy)} onClick={() => decide('reject')}>
                {busy === 'reject' ? 'Rejecting…' : 'Reject'}
              </button>
              <button className="is-approve" type="button" data-dialog-autofocus disabled={Boolean(busy) || approvalBlocked} onClick={() => decide('approve')}>
                <MwsIcon name="check" size={16} /> {busy === 'approve' ? 'Approving…' : 'Approve'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  )
}
