import { readPreviewFaults } from '../preview/failurePreview'
import type { HassEntity, HomeAssistantLike } from './types'

const state = (value: string, attributes: Record<string, unknown> = {}): HassEntity => ({
  state: value,
  attributes,
})

const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams()
const previewAlertMode = params.get('alerts')
const faults = readPreviewFaults()
const previewForceClosed = previewAlertMode === 'critical'
const previewHoliday = faults.has('holiday')
const previewOutsideHours = faults.has('outside-hours') || previewHoliday
const previewItAutomation = faults.has('it-automation') ? 'Warning' : 'Running'
const previewMakerAutomation = faults.has('maker-automation') ? 'Warning' : 'Active'

function faultState(fault: boolean, normal: string, attributes: Record<string, unknown> = {}) {
  return state(fault ? 'unavailable' : normal, attributes)
}

function forecastIso(dayOffset: number, hour = 12) {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  date.setDate(date.getDate() + dayOffset)
  return date.toISOString()
}

const dailyForecast = [
  { datetime: forecastIso(0), condition: 'partlycloudy', temperature: 32.5, templow: 26.8, precipitation_probability: 22 },
  { datetime: forecastIso(1), condition: 'partlycloudy', temperature: 32.7, templow: 26.6, precipitation_probability: 50 },
  { datetime: forecastIso(2), condition: 'partlycloudy', temperature: 32.6, templow: 27.0, precipitation_probability: 80 },
  { datetime: forecastIso(3), condition: 'partlycloudy', temperature: 32.3, templow: 26.9, precipitation_probability: 90 },
  { datetime: forecastIso(4), condition: 'partlycloudy', temperature: 32.2, templow: 26.8, precipitation_probability: 70 },
  { datetime: forecastIso(5), condition: 'partlycloudy', temperature: 32.3, templow: 27.1, precipitation_probability: 12 },
  { datetime: forecastIso(6), condition: 'partlycloudy', temperature: 32.2, templow: 26.9, precipitation_probability: 30 },
  { datetime: forecastIso(7), condition: 'partlycloudy', temperature: 33.0, templow: 27.6, precipitation_probability: 44 },
]

const twiceDailyForecast = Array.from({ length: 10 }, (_, index) => {
  const isDaytime = index % 2 === 0
  const dayOffset = Math.floor(index / 2)
  return {
    datetime: forecastIso(dayOffset, isDaytime ? 12 : 23),
    condition: isDaytime ? 'partlycloudy' : 'clear-night',
    is_daytime: isDaytime,
    temperature: isDaytime ? 32.4 - dayOffset * 0.1 : 27.2 - dayOffset * 0.05,
    precipitation_probability: isDaytime ? 30 + dayOffset * 7 : 18 + dayOffset * 4,
  }
})

const hourlyForecast = Array.from({ length: 24 }, (_, index) => ({
  datetime: forecastIso(0, index),
  condition: index >= 18 || index < 6 ? 'clear-night' : 'partlycloudy',
  temperature: 27.2 + Math.sin((index / 24) * Math.PI) * 5.2,
  precipitation_probability: Math.max(8, Math.round(46 - Math.abs(13 - index) * 2.6)),
}))

const weatherAttributes = {
  friendly_name: 'PirateWeather',
  supported_features: 3,
  temperature: 32.4,
  wind_speed: 1.4,
  wind_bearing: 314,
  temperature_unit: '°C',
  wind_speed_unit: 'km/h',
  pressure_unit: 'hPa',
  visibility_unit: 'km',
  precipitation_unit: 'mm',
}

export const mockHass: HomeAssistantLike = {
  user: {
    id: 'local-admin',
    name: 'Admin User',
    is_admin: true,
    is_owner: true,
  },
  locale: { language: 'en' },
  config: {
    unit_system: {
      temperature: '°C',
      wind_speed: 'km/h',
      length: 'km',
    },
  },
  states: {
    'sensor.school_schedule_status': state(previewForceClosed ? 'Force Closed' : previewHoliday ? 'Holiday' : previewOutsideHours ? 'Closed' : 'School Day'),
    'sensor.school_today_close_time': state('16:00'),
    'input_boolean.school_force_closed': state(previewForceClosed ? 'on' : 'off'),
    'calendar.school_holidays': state(previewHoliday ? 'on' : 'off'),
    'binary_sensor.school_regular_hours_open': state(previewForceClosed || previewOutsideHours ? 'off' : 'on', {
      open_time: '07:00',
      close_time: '16:00',
      operating_day: !previewForceClosed && !previewHoliday,
    }),
    'binary_sensor.school_dawn_access': state('off', {
      start_basis: 'Civil dawn (sun elevation -6 degrees while rising)',
      end_time: '07:00',
      manual_controls_only: true,
    }),
    'binary_sensor.school_operating_day': state(previewHoliday ? 'off' : 'on'),
    'input_datetime.school_weekday_close_time': state('16:00:00'),
    'input_boolean.school_saturday_open': state('off'),
    'input_datetime.school_saturday_close_time': state('13:00:00'),
    'input_boolean.school_early_close_enabled': state('off'),
    'input_datetime.school_early_close_time': state('14:00:00'),

    'weather.it_room_weather_visual': faultState(faults.has('weather'), 'partlycloudy', {
      temperature: 32.4,
      humidity: 58,
      friendly_name: 'Building Weather',
    }),
    'weather.pirateweather': faultState(faults.has('weather'), 'partlycloudy', { ...weatherAttributes, humidity: 64 }),
    'sensor.mws_weather_condition': faultState(faults.has('weather'), 'PARTLY_CLOUDY', {
      source: 'pirateweather',
      source_entity: 'weather.pirateweather',
      provider_condition: 'partlycloudy',
    }),
    'sun.sun': state('above_horizon', {
      next_rising: forecastIso(1, 5),
      next_setting: forecastIso(0, 17),
    }),

    'sensor.it_room_operating_mode': state(previewForceClosed || previewOutsideHours ? 'Closed' : 'School Hours'),
    'sensor.it_room_automation_status': state(previewForceClosed ? 'Closed Lock' : previewItAutomation),
    'sensor.it_room_light_condition': state('Unknown'),
    ...(!faults.has('it-sensor') ? { 'binary_sensor.smp_it_room_presence': state('on') } : {}),
    ...(!faults.has('it-light') ? { 'switch.it_lamp_switch_zigbee_left': state('on') } : {}),
    'input_boolean.it_room_ac_expected_state': state(previewOutsideHours ? 'off' : 'on'),
    'input_boolean.it_room_smart_control_enabled': state('on'),
    'input_boolean.it_room_observer_mode': state('off'),
    'input_boolean.it_room_overtime_enabled': state('off'),
    'input_datetime.it_room_overtime_end': state('18:00:00'),
    'input_boolean.it_room_manual_hold': state('off'),
    'timer.it_room_ac_min_on': state('idle', { duration: '00:03:00', remaining: '00:00:00', restore: true }),
    'timer.it_room_ac_min_off': state('idle', { duration: '00:03:00', remaining: '00:00:00', restore: true }),
    'timer.it_room_ac_max_runtime': state('idle', { duration: '10:00:00', restore: true }),
    'input_text.it_room_last_decision': state('No decision recorded'),
    'input_text.it_room_decision_reason': state('No decision reason available'),

    'sensor.makerspace_operating_mode': state(previewForceClosed || previewOutsideHours ? 'Closed' : 'School Hours'),
    'sensor.makerspace_automation_status': state(previewForceClosed ? 'Closed Lock' : previewMakerAutomation),
    'sensor.makerspace_light_condition': state('Bright'),
    ...(!faults.has('maker-left') ? { 'switch.jh_mkrspace_lamp_sw_left': state('off') } : {}),
    ...(!faults.has('maker-right') ? { 'switch.jh_mkrspace_lamp_sw_right': state('on') } : {}),
    'input_boolean.makerspace_smart_lamp_enabled': state('on'),
    'input_boolean.makerspace_observer_mode': state('off'),
    'input_boolean.makerspace_vacation_mode': state('off'),
    'input_boolean.makerspace_overtime_enabled': state('off'),
    'input_datetime.makerspace_overtime_end': state('18:00:00'),
    'input_text.makerspace_last_decision': state('No decision recorded'),
    'input_text.makerspace_decision_reason': state('No decision reason available'),
  },
  connection: {
    subscribeMessage(callback, message) {
      const type = String(message.forecast_type || 'daily')
      const forecast = type === 'hourly'
        ? hourlyForecast
        : type === 'twice_daily'
          ? twiceDailyForecast
          : dailyForecast

      queueMicrotask(() => callback({ forecast }))
      return Promise.resolve(() => undefined)
    },
  },
  async callService(domain, service, serviceData, target) {
    console.info('[Mock HA] callService', { domain, service, serviceData, target })
    return undefined
  },
  async callWS<T>(message: Record<string, unknown>): Promise<T> {
    console.info('[Mock HA] callWS', message)
    const type = String(message.type ?? '')
    const registryResponses: Record<string, unknown> = {
      'mws_smart_building/dashboard/get': { dashboard: null },
      'config/area_registry/list': [
        { area_id: 'smp-it-room', name: 'IT Room', floor_id: 'floor-1' },
        { area_id: 'smp-makerspace', name: 'Makerspace', floor_id: 'floor-1' },
        { area_id: 'smp-library', name: 'Library', floor_id: 'floor-2' },
      ],
      'config/floor_registry/list': [
        { floor_id: 'floor-1', name: 'SMP Floor 1' },
        { floor_id: 'floor-2', name: 'SMP Floor 2' },
      ],
      'config/device_registry/list': [
        { id: 'it-light', area_id: 'smp-it-room' },
        { id: 'maker-left', area_id: 'smp-makerspace' },
        { id: 'maker-right', area_id: 'smp-makerspace' },
        { id: 'library-presence', area_id: 'smp-library' },
      ],
      'config/entity_registry/list': [
        { entity_id: 'switch.it_lamp_switch_zigbee_left', device_id: 'it-light' },
        { entity_id: 'binary_sensor.smp_it_room_presence', area_id: 'smp-it-room' },
        { entity_id: 'switch.jh_mkrspace_lamp_sw_left', device_id: 'maker-left' },
        { entity_id: 'switch.jh_mkrspace_lamp_sw_right', device_id: 'maker-right' },
        { entity_id: 'binary_sensor.smp_library_presence', device_id: 'library-presence' },
      ],
    }
    return registryResponses[type] as T
  },
}
