import { useMemo, useState, type ReactNode } from 'react'
import {
  defaultAreaBuilderConfig,
  describeAreaLogic,
  formatLightingGroups,
  generateAreaYaml,
  parseLightingGroups,
  parseRelatedAreas,
  validateAreaConfig,
  type AcPolicy,
  type AreaBuilderConfig,
  type AreaCategory,
  type LightingPolicy,
  type OvertimeMode,
} from '../config/configurationBuilder'
import { useHass } from '../ha/HassContext'
import { MwsIcon } from '../components/MwsIcon'

type ConfigurationBuilderV1Props = {
  onBack: () => void
}

type FieldProps = {
  label: string
  hint?: string
  children: ReactNode
}

function Field({ label, hint, children }: FieldProps) {
  return (
    <label className="cbv1-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

function downloadYaml(id: string, yaml: string) {
  const blob = new Blob([yaml], { type: 'application/yaml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${id || 'area-manifest'}.yaml`
  anchor.click()
  URL.revokeObjectURL(url)
}

export default function ConfigurationBuilderV1({ onBack }: ConfigurationBuilderV1Props) {
  const { hass } = useHass()
  const [config, setConfig] = useState<AreaBuilderConfig>(defaultAreaBuilderConfig)
  const [lightingText, setLightingText] = useState(formatLightingGroups(defaultAreaBuilderConfig.lightingGroups))
  const [relatedText, setRelatedText] = useState(defaultAreaBuilderConfig.relatedAreas.join('\n'))
  const [showValidation, setShowValidation] = useState(false)
  const [notice, setNotice] = useState('')
  const [draftChanged, setDraftChanged] = useState(false)

  const knownEntityIds = useMemo(() => new Set(Object.keys(hass.states)), [hass.states])
  const currentConfig = useMemo(() => ({
    ...config,
    lightingGroups: parseLightingGroups(lightingText),
    relatedAreas: parseRelatedAreas(relatedText),
  }), [config, lightingText, relatedText])
  const issues = useMemo(() => validateAreaConfig(currentConfig, knownEntityIds), [currentConfig, knownEntityIds])
  const errors = issues.filter((issue) => issue.level === 'error')
  const warnings = issues.filter((issue) => issue.level === 'warning')
  const preview = describeAreaLogic(currentConfig)
  const yaml = generateAreaYaml(currentConfig)

  const update = <Key extends keyof AreaBuilderConfig>(key: Key, value: AreaBuilderConfig[Key]) => {
    setConfig((current) => ({ ...current, [key]: value }))
    setDraftChanged(true)
  }

  const updateLightingText = (value: string) => {
    setLightingText(value)
    setDraftChanged(true)
  }

  const updateRelatedText = (value: string) => {
    setRelatedText(value)
    setDraftChanged(true)
  }

  const leaveBuilder = () => {
    if (draftChanged && !window.confirm('Leave Area configuration and discard the current form?')) return
    onBack()
  }

  const reset = () => {
    if (draftChanged && !window.confirm('Reset Area configuration to the IT Room example?')) return
    setConfig(defaultAreaBuilderConfig)
    setLightingText(formatLightingGroups(defaultAreaBuilderConfig.lightingGroups))
    setRelatedText(defaultAreaBuilderConfig.relatedAreas.join('\n'))
    setShowValidation(false)
    setDraftChanged(false)
    setNotice('Form reset to the IT Room example.')
  }

  const exportYaml = () => {
    setShowValidation(true)
    if (errors.length > 0) {
      setNotice('Fix the errors before downloading the YAML.')
      return
    }
    downloadYaml(currentConfig.id, yaml)
    setNotice('Manifest downloaded. Review it and run Home Assistant Check configuration before deploying.')
  }

  return (
    <div className="cbv1-app">
      <main className="cbv1-shell">
        <header className="cbv1-header">
          <div className="cbv1-heading">
            <button type="button" className="cbv1-back" onClick={leaveBuilder}>
              <MwsIcon name="arrow" size={18} />
              Back to dashboard
            </button>
            <p>Admin configuration</p>
            <h1>Area configuration</h1>
            <span>Prepare an area manifest, review its policy, then export YAML for an administrator to install.</span>
            <div className={`cbv1-draft-state ${draftChanged ? 'is-changed' : ''}`} role="status">
              {draftChanged ? 'Form has changes' : 'Using IT Room example'}
            </div>
          </div>
          <div className="cbv1-safety-note">
            <MwsIcon name="shield" size={20} />
            <div>
              <strong>Export only</strong>
              <span>This form does not create an area or change Home Assistant. Check configuration is still required before installation.</span>
            </div>
          </div>
        </header>

        <div className="cbv1-workspace">
          <form className="cbv1-form" onSubmit={(event) => event.preventDefault()}>
            <section className="cbv1-section" aria-labelledby="cbv1-location-title">
              <div className="cbv1-section-head">
                <div><span>01</span><div><h2 id="cbv1-location-title">Location and category</h2><p>The ID is the permanent reference for the manifest and related areas.</p></div></div>
              </div>
              <div className="cbv1-grid cbv1-grid-2">
                <Field label="Area name"><input value={config.name} onChange={(event) => update('name', event.target.value)} /></Field>
                <Field label="Area ID" hint="Lowercase letters, numbers, and hyphens"><input value={config.id} onChange={(event) => update('id', event.target.value)} /></Field>
                <Field label="Building ID"><input value={config.building} onChange={(event) => update('building', event.target.value)} /></Field>
                <Field label="Floor ID"><input value={config.floor} onChange={(event) => update('floor', event.target.value)} /></Field>
                <Field label="Area category">
                  <select value={config.category} onChange={(event) => update('category', event.target.value as AreaCategory)}>
                    <option value="staff-room">Staff room</option>
                    <option value="class-room">Class room</option>
                    <option value="makerspace">Makerspace</option>
                    <option value="corridor">Corridor</option>
                    <option value="outdoor">Outdoor</option>
                  </select>
                </Field>
              </div>
            </section>

            <section className="cbv1-section" aria-labelledby="cbv1-device-title">
              <div className="cbv1-section-head"><div><span>02</span><div><h2 id="cbv1-device-title">Devices and sensors</h2><p>One lighting group per line, formatted as ID, entity, priority.</p></div></div></div>
              <div className="cbv1-grid cbv1-grid-2">
                <Field label="Lighting groups" hint="Example: main, switch.room_light, 1"><textarea rows={5} value={lightingText} onChange={(event) => updateLightingText(event.target.value)} /></Field>
                <div className="cbv1-stack">
                  <Field label="AC entity"><input placeholder="Leave empty if the room has no AC" value={config.acEntity} onChange={(event) => update('acEntity', event.target.value)} /></Field>
                  <Field label="Logical presence entity"><input placeholder="binary_sensor.area_presence" value={config.presenceEntity} onChange={(event) => update('presenceEntity', event.target.value)} /></Field>
                  <Field label="Illuminance entity"><input placeholder="Optional" value={config.illuminanceEntity} onChange={(event) => update('illuminanceEntity', event.target.value)} /></Field>
                </div>
              </div>
            </section>

            <section className="cbv1-section" aria-labelledby="cbv1-policy-title">
              <div className="cbv1-section-head"><div><span>03</span><div><h2 id="cbv1-policy-title">Policy and schedule</h2><p>Choose one of the presets defined in the PRD.</p></div></div></div>
              <div className="cbv1-grid cbv1-grid-3">
                <Field label="Lighting policy">
                  <select value={config.lightingPolicy} onChange={(event) => update('lightingPolicy', event.target.value as LightingPolicy)}>
                    <option value="staff-room-presence-schedule">Staff Room Presence and Schedule</option>
                    <option value="class-room-presence-schedule">Class Room Presence and Schedule</option>
                    <option value="building-corridor-lighting">Building Corridor Lighting</option>
                    <option value="outdoor-night-weather-lighting">Outdoor Night and Weather Lighting</option>
                  </select>
                </Field>
                <Field label="AC policy">
                  <select value={config.acPolicy} onChange={(event) => update('acPolicy', event.target.value as AcPolicy)}>
                    <option value="room-ac-precooling-overtime">Room AC Pre-cooling and Overtime</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </Field>
                <Field label="Overtime mode">
                  <select value={config.overtimeMode} onChange={(event) => update('overtimeMode', event.target.value as OvertimeMode)}>
                    <option value="auto_approve">Auto approve</option>
                    <option value="admin_approval">Admin approval</option>
                    <option value="disabled">Disabled</option>
                  </select>
                </Field>
                <Field label="School start"><input type="time" value={config.schoolStart} onChange={(event) => update('schoolStart', event.target.value)} /></Field>
                <Field label="School end"><input type="time" value={config.schoolEnd} onChange={(event) => update('schoolEnd', event.target.value)} /></Field>
                <Field label="Vacancy minutes"><input type="number" min="1" value={config.vacancyMinutes} onChange={(event) => update('vacancyMinutes', Number(event.target.value))} /></Field>
                <Field label="AC start"><input type="time" value={config.acStart} disabled={config.acPolicy === 'disabled'} onChange={(event) => update('acStart', event.target.value)} /></Field>
                <Field label="AC end"><input type="time" value={config.acEnd} disabled={config.acPolicy === 'disabled'} onChange={(event) => update('acEnd', event.target.value)} /></Field>
                <Field label="Staged off delay (seconds)"><input type="number" min="0" value={config.stageOffDelaySeconds} onChange={(event) => update('stageOffDelaySeconds', Number(event.target.value))} /></Field>
                <Field label="Overtime maximum minutes"><input type="number" min="1" disabled={config.overtimeMode === 'disabled'} value={config.overtimeMaximumMinutes} onChange={(event) => update('overtimeMaximumMinutes', Number(event.target.value))} /></Field>
                <Field label="Overtime latest end"><input type="time" disabled={config.overtimeMode === 'disabled'} value={config.overtimeLatestEnd} onChange={(event) => update('overtimeLatestEnd', event.target.value)} /></Field>
              </div>
              <Field label="Related areas" hint="One area ID per line"><textarea rows={4} value={relatedText} onChange={(event) => updateRelatedText(event.target.value)} /></Field>
            </section>
          </form>

          <aside className="cbv1-review" aria-label="Configuration review">
            <section className="cbv1-review-card cbv1-focal">
              <div className="cbv1-review-title"><MwsIcon name="automation" size={19} /><div><span>Logic preview</span><h2>{config.name || 'Unnamed area'}</h2></div></div>
              <ol>{preview.map((line) => <li key={line}>{line}</li>)}</ol>
            </section>

            <section className="cbv1-review-card">
              <div className="cbv1-validation-head">
                <div><span>Form validation</span><h2>{errors.length === 0 ? 'Form checks passed' : `${errors.length} ${errors.length === 1 ? 'error' : 'errors'} to fix`}</h2></div>
                <button type="button" onClick={() => setShowValidation(true)}>Check</button>
              </div>
              {(showValidation || issues.length === 0) && (
                <div className="cbv1-issues" aria-live="polite">
                  {issues.length === 0 && <p className="is-success"><MwsIcon name="check" size={16} /> Form checks passed. Home Assistant Check configuration is still required.</p>}
                  {errors.map((issue) => <p className="is-error" key={issue.message}><MwsIcon name="alert" size={16} /> {issue.message}</p>)}
                  {warnings.map((issue) => <p className="is-warning" key={issue.message}><MwsIcon name="info" size={16} /> {issue.message}</p>)}
                </div>
              )}
            </section>

            <section className="cbv1-review-card cbv1-yaml-card">
              <div><span>Generated manifest</span><h2>{currentConfig.id || 'area-manifest'}.yaml</h2></div>
              <pre tabIndex={0}>{yaml}</pre>
            </section>

            <div className="cbv1-actions">
              <button type="button" className="cbv1-secondary" onClick={reset}>Reset to example</button>
              <button type="button" className="cbv1-primary" onClick={exportYaml}><MwsIcon name="download" size={17} /> Download YAML</button>
            </div>
            {notice && <p className="cbv1-notice" role="status">{notice}</p>}
          </aside>
        </div>
      </main>
    </div>
  )
}
