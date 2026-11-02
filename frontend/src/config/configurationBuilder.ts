export type AreaCategory = 'staff-room' | 'class-room' | 'makerspace' | 'corridor' | 'outdoor'
export type LightingPolicy = 'staff-room-presence-schedule' | 'class-room-presence-schedule' | 'building-corridor-lighting' | 'outdoor-night-weather-lighting'
export type AcPolicy = 'room-ac-precooling-overtime' | 'disabled'
export type OvertimeMode = 'auto_approve' | 'admin_approval' | 'disabled'

export type BuilderLightingGroup = {
  id: string
  entity: string
  priority: number
}

export type AreaBuilderConfig = {
  id: string
  name: string
  building: string
  floor: string
  category: AreaCategory
  lightingGroups: BuilderLightingGroup[]
  acEntity: string
  presenceEntity: string
  illuminanceEntity: string
  lightingPolicy: LightingPolicy
  acPolicy: AcPolicy
  overtimeMode: OvertimeMode
  overtimeMaximumMinutes: number
  overtimeLatestEnd: string
  schoolStart: string
  schoolEnd: string
  acStart: string
  acEnd: string
  vacancyMinutes: number
  stageOffDelaySeconds: number
  relatedAreas: string[]
}

export type BuilderIssue = {
  level: 'error' | 'warning'
  message: string
}

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const entityPattern = /^[a-z_]+\.[a-z0-9_]+$/
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

export const defaultAreaBuilderConfig: AreaBuilderConfig = {
  id: 'smp-it-room',
  name: 'IT Room',
  building: 'smp',
  floor: 'floor-1',
  category: 'staff-room',
  lightingGroups: [
    { id: 'main', entity: 'switch.it_lamp_switch_zigbee_left', priority: 1 },
  ],
  acEntity: 'input_boolean.it_room_ac_expected_state',
  presenceEntity: 'binary_sensor.smp_it_room_presence',
  illuminanceEntity: '',
  lightingPolicy: 'staff-room-presence-schedule',
  acPolicy: 'room-ac-precooling-overtime',
  overtimeMode: 'auto_approve',
  overtimeMaximumMinutes: 240,
  overtimeLatestEnd: '22:00',
  schoolStart: '07:00',
  schoolEnd: '16:00',
  acStart: '06:30',
  acEnd: '16:00',
  vacancyMinutes: 10,
  stageOffDelaySeconds: 30,
  relatedAreas: ['smp-floor-1-corridor', 'smp-main-entrance'],
}

export function parseLightingGroups(value: string): BuilderLightingGroup[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const [id = '', entity = '', priority = ''] = line.split(',').map((part) => part.trim())
      return { id, entity, priority: Number(priority || index + 1) }
    })
}

export function formatLightingGroups(groups: BuilderLightingGroup[]) {
  return groups.map((group) => `${group.id}, ${group.entity}, ${group.priority}`).join('\n')
}

export function parseRelatedAreas(value: string) {
  return value.split(/[\n,]/).map((item) => item.trim()).filter(Boolean)
}

export function validateAreaConfig(config: AreaBuilderConfig, knownEntityIds: Set<string>): BuilderIssue[] {
  const issues: BuilderIssue[] = []
  const requiredIds = [
    ['Area ID', config.id],
    ['Building ID', config.building],
    ['Floor ID', config.floor],
  ] as const

  for (const [label, value] of requiredIds) {
    if (!idPattern.test(value)) issues.push({ level: 'error', message: `${label} must use lowercase letters, numbers, and hyphens.` })
  }

  if (!config.name.trim()) issues.push({ level: 'error', message: 'Area name is required.' })
  if (config.lightingGroups.length === 0) issues.push({ level: 'error', message: 'Add at least one lighting group.' })

  const groupIds = new Set<string>()
  const priorities = new Set<number>()
  for (const group of config.lightingGroups) {
    if (!idPattern.test(group.id)) issues.push({ level: 'error', message: `Lighting group ID "${group.id || '(empty)'}" is invalid.` })
    if (groupIds.has(group.id)) issues.push({ level: 'error', message: `Lighting group ID "${group.id}" is duplicated.` })
    groupIds.add(group.id)

    if (!entityPattern.test(group.entity)) issues.push({ level: 'error', message: `Light entity "${group.entity || '(empty)'}" is invalid.` })
    else if (!knownEntityIds.has(group.entity)) issues.push({ level: 'warning', message: `Entity ${group.entity} was not found in Home Assistant.` })

    if (!Number.isInteger(group.priority) || group.priority < 1) issues.push({ level: 'error', message: `Priority for group ${group.id || '(no ID)'} must be a positive whole number.` })
    if (priorities.has(group.priority)) issues.push({ level: 'error', message: `Priority ${group.priority} is used by more than one group.` })
    priorities.add(group.priority)
  }

  const optionalEntities = [
    ['AC', config.acEntity],
    ['Presence', config.presenceEntity],
    ['Illuminance', config.illuminanceEntity],
  ] as const
  for (const [label, entity] of optionalEntities) {
    if (!entity) continue
    if (!entityPattern.test(entity)) issues.push({ level: 'error', message: `${label} entity is invalid.` })
    else if (!knownEntityIds.has(entity)) issues.push({ level: 'warning', message: `Entity ${entity} was not found in Home Assistant.` })
  }

  if (config.lightingPolicy.includes('presence') && !config.presenceEntity) {
    issues.push({ level: 'error', message: 'A presence policy needs a logical presence entity.' })
  }
  if (config.acPolicy !== 'disabled' && !config.acEntity) issues.push({ level: 'error', message: 'The AC policy is enabled but no AC entity is set.' })
  if (config.vacancyMinutes <= 0) issues.push({ level: 'error', message: 'Vacancy timeout must be greater than zero.' })
  if (config.stageOffDelaySeconds < 0) issues.push({ level: 'error', message: 'Staged off delay cannot be negative.' })

  const times = [
    ['School start', config.schoolStart],
    ['School end', config.schoolEnd],
    ['AC start', config.acStart],
    ['AC end', config.acEnd],
    ['Overtime latest end', config.overtimeLatestEnd],
  ] as const
  for (const [label, value] of times) {
    if (!timePattern.test(value)) issues.push({ level: 'error', message: `${label} must use the HH:MM format.` })
  }

  if (config.overtimeMode === 'auto_approve') {
    if (config.overtimeMaximumMinutes <= 0) issues.push({ level: 'error', message: 'Auto approve needs a maximum duration.' })
    if (!config.overtimeLatestEnd) issues.push({ level: 'error', message: 'Auto approve needs a latest end time.' })
  }

  const related = new Set<string>()
  for (const area of config.relatedAreas) {
    if (!idPattern.test(area)) issues.push({ level: 'error', message: `Related area "${area}" is invalid.` })
    if (area === config.id) issues.push({ level: 'error', message: 'An area cannot be its own related area.' })
    if (related.has(area)) issues.push({ level: 'error', message: `Related area "${area}" is duplicated.` })
    related.add(area)
  }

  return issues
}

export function describeAreaLogic(config: AreaBuilderConfig) {
  const lightMode = config.lightingPolicy === 'staff-room-presence-schedule'
    ? `Lights follow the schedule, light condition, and presence. After ${config.vacancyMinutes} minutes without presence, automation-owned lights turn off in stages.`
    : config.lightingPolicy === 'class-room-presence-schedule'
      ? `Classroom lights follow the schedule, light condition, and presence, with a ${config.vacancyMinutes} minute vacancy timeout.`
      : config.lightingPolicy === 'building-corridor-lighting'
        ? 'Corridor lights follow the sun phase, light condition, and group priority.'
        : 'Outdoor lights follow night, weather, and security lighting, and release at dawn.'

  const acMode = config.acPolicy === 'disabled'
    ? 'This area has no AC policy.'
    : `AC can start pre-cooling at ${config.acStart} and stop at ${config.acEnd}. Overtime mode: ${config.overtimeMode.replace('_', ' ')}.`

  return [
    `${config.name || 'This area'} is in ${config.building || 'an unset building'}, ${config.floor || 'an unset floor'}.`,
    lightMode,
    acMode,
    config.relatedAreas.length > 0
      ? `Related areas used during special schedules: ${config.relatedAreas.join(', ')}.`
      : 'No related areas are mapped yet.',
    'This YAML is a configuration manifest. Home Assistant still runs and authorizes every automation.',
  ]
}

function yamlString(value: string) {
  return JSON.stringify(value)
}

export function generateAreaYaml(config: AreaBuilderConfig) {
  const lines = [
    `id: ${config.id}`,
    `name: ${yamlString(config.name)}`,
    `building: ${config.building}`,
    `floor: ${config.floor}`,
    `category: ${config.category}`,
    '',
    'lighting_groups:',
    ...config.lightingGroups.flatMap((group) => [
      `  - id: ${group.id}`,
      `    entity: ${group.entity}`,
      `    priority: ${group.priority}`,
    ]),
    '',
    'air_conditioners:',
    ...(config.acEntity ? ['  - id: ac-1', `    entity: ${config.acEntity}`] : ['  []']),
    '',
    'sensors:',
    `  presence: ${config.presenceEntity || 'null'}`,
    `  illuminance: ${config.illuminanceEntity || 'null'}`,
    '',
    'policies:',
    `  lighting: ${config.lightingPolicy}`,
    `  air_conditioning: ${config.acPolicy}`,
    '  overtime:',
    `    mode: ${config.overtimeMode}`,
    `    maximum_duration_minutes: ${config.overtimeMode === 'disabled' ? 'null' : config.overtimeMaximumMinutes}`,
    `    latest_end_time: ${config.overtimeMode === 'disabled' ? 'null' : yamlString(config.overtimeLatestEnd)}`,
    '',
    'schedule:',
    `  school_start: ${yamlString(config.schoolStart)}`,
    `  school_end: ${yamlString(config.schoolEnd)}`,
    `  ac_start: ${yamlString(config.acStart)}`,
    `  ac_end: ${yamlString(config.acEnd)}`,
    '',
    'settings:',
    `  vacancy_minutes: ${config.vacancyMinutes}`,
    `  stage_off_delay_seconds: ${config.stageOffDelaySeconds}`,
    '',
    'related_areas:',
    ...(config.relatedAreas.length > 0 ? config.relatedAreas.map((area) => `  - ${area}`) : ['  []']),
    '',
  ]

  return lines.join('\n')
}
