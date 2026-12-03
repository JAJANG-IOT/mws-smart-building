import { useEffect, useRef, useState, type DragEvent } from 'react'
import { MwsIcon } from '../components/MwsIcon'
import {
  managedAreas,
  type AreaDefinition,
  type DashboardControlId,
  type DashboardWidgetId,
} from '../config/areaManifest'
import { loadAreaInventory, type HaAreaInventory } from '../ha/areaRegistry'
import { loadDashboard, saveDashboard } from '../ha/dashboardStorage'
import { useHass } from '../ha/HassContext'
import AreaDashboardRenderer from './AreaDashboardRenderer'

type DashboardConfig = AreaDefinition['dashboard']
type DashboardListKey = 'admin.metrics' | 'admin.devices' | 'admin.activity' | 'admin.controls' | 'roomUser.status' | 'roomUser.controls'
type History = { past: DashboardConfig[]; present: DashboardConfig; future: DashboardConfig[] }
type StudioExport = { schemaVersion: 1; areaId: string; dashboard: DashboardConfig }
type Option = { id: string; label: string }

const widgetLabels: Record<Exclude<DashboardWidgetId, `lighting:${string}`>, string> = {
  presence: 'Occupancy',
  'natural-light': 'Natural light',
  'ac-command': 'AC command state',
  overtime: 'Overtime',
  automation: 'Automation status',
  observer: 'Observer mode',
  'manual-hold': 'Manual hold',
  'lamp-auto-off': 'Lamp auto-off',
  vacation: 'Vacation mode',
}

const controlLabels: Record<Exclude<DashboardControlId, `lighting:${string}`>, string> = {
  ac: 'AC control',
  overtime: 'Overtime control',
  'overtime-end': 'Overtime end time',
  'manual-hold': 'Manual hold',
  observer: 'Observer mode',
  automation: 'Smart control',
}

function cloneDashboard(dashboard: DashboardConfig): DashboardConfig {
  return structuredClone(dashboard)
}

function storageErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message) return error.message
  if (error && typeof error === 'object') {
    const { code, message } = error as { code?: unknown; message?: unknown }
    const errorCode = typeof code === 'string' ? code : ''
    const errorMessage = typeof message === 'string' ? message : ''
    if (errorCode && errorMessage) return `${errorCode}: ${errorMessage}`
    if (errorMessage || errorCode) return errorMessage || errorCode
  }
  return fallback
}

function replaceList(dashboard: DashboardConfig, key: DashboardListKey, items: string[]): DashboardConfig {
  const next = cloneDashboard(dashboard)
  switch (key) {
    case 'admin.metrics': next.admin.metrics = items as DashboardWidgetId[]; break
    case 'admin.devices': next.admin.devices = items as DashboardWidgetId[]; break
    case 'admin.activity': next.admin.activity = items as DashboardWidgetId[]; break
    case 'admin.controls': next.admin.controls = items as DashboardControlId[]; break
    case 'roomUser.status': next.roomUser.status = items as DashboardWidgetId[]; break
    case 'roomUser.controls': next.roomUser.controls = items as DashboardControlId[]; break
  }
  return next
}

function widgetOptions(area: AreaDefinition): Option[] {
  const options: Option[] = [
    { id: 'natural-light', label: widgetLabels['natural-light'] },
    { id: 'overtime', label: widgetLabels.overtime },
    { id: 'automation', label: widgetLabels.automation },
  ]
  if (area.sensors.presence) options.unshift({ id: 'presence', label: widgetLabels.presence })
  if (area.runtime.acExpected) options.push({ id: 'ac-command', label: widgetLabels['ac-command'] })
  if (area.runtime.observerMode) options.push({ id: 'observer', label: widgetLabels.observer })
  if (area.runtime.manualHold) options.push({ id: 'manual-hold', label: widgetLabels['manual-hold'] })
  if (area.runtime.lampAutoOffEnabled) options.push({ id: 'lamp-auto-off', label: widgetLabels['lamp-auto-off'] })
  if (area.runtime.vacationMode) options.push({ id: 'vacation', label: widgetLabels.vacation })
  return [
    ...area.lightingGroups.map((group) => ({ id: `lighting:${group.id}`, label: group.name })),
    ...options,
  ]
}

function controlOptions(area: AreaDefinition, roomUser: boolean): Option[] {
  const options: Option[] = area.lightingGroups.map((group) => ({ id: `lighting:${group.id}`, label: group.name }))
  if (roomUser) {
    if (area.runtime.roomUserAcScript) options.push({ id: 'ac', label: controlLabels.ac })
    return options
  }
  if (area.runtime.acExpected) options.push({ id: 'ac', label: controlLabels.ac })
  options.push({ id: 'overtime', label: controlLabels.overtime }, { id: 'overtime-end', label: controlLabels['overtime-end'] })
  if (area.runtime.manualHold) options.push({ id: 'manual-hold', label: controlLabels['manual-hold'] })
  if (area.runtime.observerMode) options.push({ id: 'observer', label: controlLabels.observer })
  if (area.runtime.smartControlEnabled) options.push({ id: 'automation', label: controlLabels.automation })
  return options
}

function validateDashboard(value: unknown, area: AreaDefinition): DashboardConfig {
  if (!value || typeof value !== 'object') throw new Error('The imported file does not contain a dashboard configuration.')
  const dashboard = value as Partial<DashboardConfig>
  if (!dashboard.admin || !dashboard.roomUser) throw new Error('The imported file must include admin and roomUser sections.')

  const widgetIds = new Set(widgetOptions(area).map((option) => option.id))
  const adminControlIds = new Set(controlOptions(area, false).map((option) => option.id))
  const roomControlIds = new Set(controlOptions(area, true).map((option) => option.id))
  const lists: Array<[unknown, Set<string>, string]> = [
    [dashboard.admin.metrics, widgetIds, 'admin metrics'],
    [dashboard.admin.devices, widgetIds, 'admin devices'],
    [dashboard.admin.activity, widgetIds, 'admin activity'],
    [dashboard.admin.controls, adminControlIds, 'admin controls'],
    [dashboard.roomUser.status, widgetIds, 'room user status'],
    [dashboard.roomUser.controls, roomControlIds, 'room user controls'],
  ]
  for (const [items, allowed, label] of lists) {
    if (!Array.isArray(items) || items.some((item) => typeof item !== 'string' || !allowed.has(item))) {
      throw new Error(`The imported ${label} list contains an item that is not available in ${area.name}.`)
    }
    if (new Set(items).size !== items.length) throw new Error(`The imported ${label} list contains duplicate items.`)
  }
  if (typeof dashboard.admin.automationSubtitle !== 'string' || !Array.isArray(dashboard.admin.healthyStates) || dashboard.admin.healthyStates.some((state) => typeof state !== 'string')) {
    throw new Error('The imported admin metadata is incomplete.')
  }
  return cloneDashboard(dashboard as DashboardConfig)
}

function downloadDashboard(area: AreaDefinition, dashboard: DashboardConfig) {
  const payload: StudioExport = { schemaVersion: 1, areaId: area.id, dashboard }
  const blob = new Blob([`${JSON.stringify(payload, null, 2)}\n`], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${area.id}-dashboard.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

function ConfigList({ title, description, items, options, onChange }: {
  title: string
  description: string
  items: string[]
  options: Option[]
  onChange: (items: string[]) => void
}) {
  const [selected, setSelected] = useState('')
  const [dragged, setDragged] = useState<number | null>(null)
  const labels = new Map(options.map((option) => [option.id, option.label]))
  const available = options.filter((option) => !items.includes(option.id))

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }

  const drop = (event: DragEvent<HTMLLIElement>, target: number) => {
    event.preventDefault()
    if (dragged !== null) move(dragged, target)
    setDragged(null)
  }

  return (
    <details className="ds-list" open>
      <summary className="ds-list-head">
        <span className="ds-list-title"><strong>{title}</strong><small>{description}</small></span>
        <span className="ds-list-count">{items.length}</span>
      </summary>
      <div className="ds-list-content">
      {items.length ? (
        <ol className="ds-items">
          {items.map((item, index) => (
            <li key={item} draggable onDragStart={() => setDragged(index)} onDragEnd={() => setDragged(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, index)} className={dragged === index ? 'is-dragging' : ''}>
              <span className="ds-grip" aria-hidden="true">⋮⋮</span>
              <span className="ds-item-copy"><strong>{labels.get(item) ?? item}</strong><small>{item}</small></span>
              <span className="ds-item-actions">
                <button type="button" aria-label={`Move ${labels.get(item) ?? item} up`} disabled={index === 0} onClick={() => move(index, index - 1)}>↑</button>
                <button type="button" aria-label={`Move ${labels.get(item) ?? item} down`} disabled={index === items.length - 1} onClick={() => move(index, index + 1)}>↓</button>
                <button type="button" aria-label={`Remove ${labels.get(item) ?? item}`} onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
              </span>
            </li>
          ))}
        </ol>
      ) : <p className="ds-empty">No items in this section. Add one below if this view needs it.</p>}
      <div className="ds-add-row">
        <label><span>Add item</span><select value={selected} onChange={(event) => setSelected(event.target.value)}><option value="">Choose an available item</option>{available.map((option) => <option value={option.id} key={option.id}>{option.label}</option>)}</select></label>
        <button type="button" disabled={!selected} onClick={() => { if (!selected) return; onChange([...items, selected]); setSelected('') }}>Add item</button>
      </div>
      </div>
    </details>
  )
}

export default function DashboardStudio({ onBack }: { onBack: () => void }) {
  const { hass, isMock } = useHass()
  const firstArea = managedAreas[0]
  const [areaId, setAreaId] = useState(firstArea?.id ?? '')
  const area = managedAreas.find((item) => item.id === areaId)
  const [history, setHistory] = useState<History | null>(() => firstArea ? { past: [], present: cloneDashboard(firstArea.dashboard), future: [] } : null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [mobileView, setMobileView] = useState<'editor' | 'preview'>('editor')
  const [storageBusy, setStorageBusy] = useState(true)
  const [storedDashboard, setStoredDashboard] = useState<DashboardConfig | null>(null)
  const [areaInventory, setAreaInventory] = useState<HaAreaInventory[]>([])
  const [registryBusy, setRegistryBusy] = useState(true)
  const [registryError, setRegistryError] = useState('')
  const importRef = useRef<HTMLInputElement>(null)

  const baselineDashboard = storedDashboard ?? area?.dashboard
  const draftChanged = Boolean(baselineDashboard && history && JSON.stringify(history.present) !== JSON.stringify(baselineDashboard))

  useEffect(() => {
    let active = true
    void loadAreaInventory(hass.callWS)
      .then((inventory) => { if (active) setAreaInventory(inventory) })
      .catch((registryLoadError) => {
        if (!active) return
        console.error('[MWS] Could not load Home Assistant area registry', registryLoadError)
        setAreaInventory([])
        setRegistryError(storageErrorMessage(registryLoadError, 'Could not load Areas from Home Assistant.'))
      })
      .finally(() => { if (active) setRegistryBusy(false) })
    return () => { active = false }
  }, [hass.callWS])

  useEffect(() => {
    if (!area) return
    let active = true
    void loadDashboard(hass.callWS, area.id, isMock)
      .then((stored) => {
        if (!active) return
        const dashboard = stored ?? area.dashboard
        setStoredDashboard(stored)
        setHistory({ past: [], present: cloneDashboard(dashboard), future: [] })
      })
      .catch((loadError) => {
        if (!active) return
        console.error(`[MWS] Could not load ${area.id} dashboard layout`, loadError)
        setStoredDashboard(null)
        setHistory({ past: [], present: cloneDashboard(area.dashboard), future: [] })
        setError(storageErrorMessage(loadError, 'Could not load the saved dashboard layout.'))
      })
      .finally(() => { if (active) setStorageBusy(false) })
    return () => { active = false }
  }, [area, hass.callWS, isMock])

  const selectArea = (nextId: string) => {
    if (draftChanged && !window.confirm('Switch area and discard the current draft? Export it first if you want to keep it.')) return
    const nextArea = managedAreas.find((item) => item.id === nextId)
    setAreaId(nextId)
    setHistory(nextArea ? { past: [], present: cloneDashboard(nextArea.dashboard), future: [] } : null)
    setStoredDashboard(null)
    setStorageBusy(true)
    setMobileView('editor')
    setNotice('')
    setError('')
  }

  const leaveStudio = () => {
    if (draftChanged && !window.confirm('Leave Dashboard Studio and discard the current draft?')) return
    onBack()
  }

  const update = (key: DashboardListKey, items: string[]) => {
    setHistory((current) => current ? {
      past: [...current.past, current.present],
      present: replaceList(current.present, key, items),
      future: [],
    } : current)
    setNotice('Current area draft updated. Export it before switching areas.')
    setError('')
  }

  const undo = () => setHistory((current) => {
    if (!current?.past.length) return current
    const previous = current.past[current.past.length - 1]
    return { past: current.past.slice(0, -1), present: previous, future: [current.present, ...current.future] }
  })
  const redo = () => setHistory((current) => {
    if (!current?.future.length) return current
    const [next, ...future] = current.future
    return { past: [...current.past, current.present], present: next, future }
  })

  const resetDraft = () => {
    if (!area || !baselineDashboard || !draftChanged || !window.confirm(`Reset ${area.name} to its last saved layout?`)) return
    setHistory({ past: [], present: cloneDashboard(baselineDashboard), future: [] })
    setNotice('Draft reset to the last saved layout.')
    setError('')
  }

  const saveCurrentDashboard = async () => {
    if (!area || !history || storageBusy) return
    setStorageBusy(true)
    setError('')
    try {
      await saveDashboard(hass.callWS, area.id, history.present, isMock)
      setStoredDashboard(cloneDashboard(history.present))
      setHistory({ past: [], present: history.present, future: [] })
      setNotice(isMock ? 'Dashboard saved in this browser preview.' : 'Dashboard saved in Home Assistant.')
    } catch (saveError) {
      console.error(`[MWS] Could not save ${area.id} dashboard layout`, saveError)
      setError(storageErrorMessage(saveError, 'Could not save the dashboard layout.'))
      setNotice('')
    } finally {
      setStorageBusy(false)
    }
  }

  const importDashboard = async (file: File | undefined) => {
    if (!file || !area) return
    try {
      const parsed = JSON.parse(await file.text()) as Partial<StudioExport> | DashboardConfig
      if ('areaId' in parsed && parsed.areaId !== area.id) throw new Error(`This file belongs to ${parsed.areaId}, not ${area.id}.`)
      const dashboard = validateDashboard('dashboard' in parsed ? parsed.dashboard : parsed, area)
      setHistory((current) => current ? { past: [...current.past, current.present], present: dashboard, future: [] } : current)
      setNotice('Dashboard JSON imported into the local draft.')
      setError('')
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : 'Could not read the dashboard JSON file.')
      setNotice('')
    } finally {
      if (importRef.current) importRef.current.value = ''
    }
  }

  if (!area || !history) {
    return (
      <div className="ds-app"><main className="ds-shell"><button className="ds-back" type="button" onClick={leaveStudio}><MwsIcon name="arrow" size={18} /> Back to dashboard</button><section className="ds-no-areas"><h1>No managed areas available</h1><p>Create an area manifest before arranging its dashboard.</p></section></main></div>
    )
  }

  const widgets = widgetOptions(area)
  const adminControls = controlOptions(area, false)
  const roomControls = controlOptions(area, true)
  const draftArea = { ...area, dashboard: history.present }

  return (
    <div className="ds-app">
      <main className="ds-shell">
        <header className="ds-header">
          <div className="ds-heading">
            <button className="ds-back" type="button" onClick={leaveStudio}><MwsIcon name="arrow" size={18} /> Back to dashboard</button>
            <p>Dashboard configuration</p><h1>Dashboard Studio</h1>
            <span>Arrange the information and controls shown to admins and room users. Changes remain a local draft until exported.</span>
          </div>
          <aside className="ds-safety"><MwsIcon name="shield" size={20} /><div><strong>Preview only</strong><span>The Studio cannot run device controls or change Home Assistant automations.</span></div></aside>
        </header>

        <details className="ds-registry">
          <summary className="ds-registry-head">
            <span className="ds-registry-title"><span>Home Assistant registry</span><strong>Detected areas</strong></span>
            <span>{registryBusy ? 'Loading registry' : registryError ? 'Registry unavailable' : `${areaInventory.length} areas found`}</span>
          </summary>
          {registryBusy ? (
            <p className="ds-registry-state" role="status">Loading Areas, floors, devices, and entities from Home Assistant.</p>
          ) : registryError ? (
            <p className="ds-registry-state is-error" role="alert">{registryError} Existing manifest dashboards remain available below.</p>
          ) : areaInventory.length ? (
            <ul className="ds-registry-list">
              {areaInventory.map((item) => {
                const configuredArea = managedAreas.find((managedArea) => managedArea.id === item.areaId || managedArea.name.toLowerCase() === item.name.toLowerCase())
                return (
                  <li key={item.areaId}>
                    <span className="ds-registry-copy"><strong>{item.name}</strong><small>{item.areaId} · {item.floorName} · {item.deviceCount} devices · {item.entityCount} entities</small></span>
                    <span className={`ds-registry-status ${configuredArea ? 'is-configured' : ''}`}>{configuredArea ? 'Dashboard configured' : 'Needs configuration'}</span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="ds-registry-state">No Areas were found. Create one in Home Assistant Settings, then reopen Dashboard Studio.</p>
          )}
        </details>

        <section className="ds-toolbar" aria-label="Dashboard Studio tools">
          <div className="ds-area-control">
            <label><span>Area</span><select value={area.id} onChange={(event) => selectArea(event.target.value)}>{managedAreas.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
            <span className={`ds-draft-state ${draftChanged ? 'is-changed' : ''}`}>{storageBusy ? 'Loading layout' : draftChanged ? 'Unsaved changes' : storedDashboard ? isMock ? 'Saved in browser preview' : 'Saved in Home Assistant' : 'Using manifest'}</span>
          </div>
          <div className="ds-toolbar-groups">
            <div className="ds-history-actions"><button type="button" disabled={!history.past.length} onClick={undo}>Undo</button><button type="button" disabled={!history.future.length} onClick={redo}>Redo</button><button type="button" disabled={!draftChanged} onClick={resetDraft}>Reset</button></div>
            <div className="ds-file-actions">
              <input ref={importRef} type="file" accept="application/json,.json" onChange={(event) => void importDashboard(event.target.files?.[0])} />
              <button type="button" disabled={storageBusy} onClick={() => importRef.current?.click()}>Import</button>
              <button type="button" disabled={storageBusy || !draftChanged} onClick={() => void saveCurrentDashboard()}>{isMock ? 'Save preview' : 'Save to HA'}</button>
              <button className="is-primary" type="button" disabled={storageBusy} onClick={() => { downloadDashboard(area, history.present); setNotice('Dashboard JSON downloaded. No Home Assistant configuration was changed.') }}><MwsIcon name="download" size={17} /> Export</button>
            </div>
          </div>
        </section>

        <div className="ds-mobile-tabs" role="tablist" aria-label="Dashboard Studio view">
          <button type="button" role="tab" aria-selected={mobileView === 'editor'} aria-controls="ds-editor-panel" onClick={() => setMobileView('editor')}>Arrange</button>
          <button type="button" role="tab" aria-selected={mobileView === 'preview'} aria-controls="ds-preview-panel" onClick={() => setMobileView('preview')}>Preview</button>
        </div>

        {(notice || error) && <p className={`ds-notice ${error ? 'is-error' : ''}`} role={error ? 'alert' : 'status'}>{error || notice}</p>}

        <div className="ds-workspace">
          <div className={`ds-editor ${mobileView === 'editor' ? 'is-mobile-active' : ''}`} id="ds-editor-panel" role="tabpanel">
            <section className="ds-group" aria-labelledby="ds-admin-title"><div className="ds-group-head"><div><p>Admin view</p><h2 id="ds-admin-title">Operations dashboard</h2></div><span>Drag a row or use the arrow buttons to change its order.</span></div>
              <ConfigList title="Overview metrics" description="Status cards at the top of the room dashboard." items={history.present.admin.metrics} options={widgets} onChange={(items) => update('admin.metrics', items)} />
              <ConfigList title="Device status" description="Entities listed in the device section." items={history.present.admin.devices} options={widgets} onChange={(items) => update('admin.devices', items)} />
              <ConfigList title="Recent state changes" description="Items shown in the activity section." items={history.present.admin.activity} options={widgets} onChange={(items) => update('admin.activity', items)} />
              <ConfigList title="Quick controls" description="Admin actions available for this area." items={history.present.admin.controls} options={adminControls} onChange={(items) => update('admin.controls', items)} />
            </section>
            <section className="ds-group" aria-labelledby="ds-room-title"><div className="ds-group-head"><div><p>Room user view</p><h2 id="ds-room-title">Assigned area dashboard</h2></div><span>Only controls already allowed by the area manifest can be selected.</span></div>
              <ConfigList title="Room status" description="Read-only status available to assigned users." items={history.present.roomUser.status} options={widgets} onChange={(items) => update('roomUser.status', items)} />
              <ConfigList title="Safe controls" description="Allowlisted actions available to assigned users." items={history.present.roomUser.controls} options={roomControls} onChange={(items) => update('roomUser.controls', items)} />
            </section>
          </div>

          <aside className={`ds-preview ${mobileView === 'preview' ? 'is-mobile-active' : ''}`} id="ds-preview-panel" role="tabpanel" aria-labelledby="ds-preview-title">
            <div className="ds-preview-head"><div><p>Live layout preview</p><h2 id="ds-preview-title">{area.name}</h2></div><span>Controls disabled</span></div>
            <div className="ds-preview-frame"><AreaDashboardRenderer area={draftArea} onBack={() => undefined} previewOnly /></div>
          </aside>
        </div>
      </main>
    </div>
  )
}
