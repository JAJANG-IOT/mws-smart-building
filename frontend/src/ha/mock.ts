import type { HassEntity, HomeAssistantLike } from './types'

const state = (value: string, attributes: Record<string, unknown> = {}): HassEntity => ({
  state: value,
  attributes,
})

export const mockHass: HomeAssistantLike = {
  user: {
    id: 'local-admin',
    name: 'Admin User',
    is_admin: true,
    is_owner: true,
  },
  states: {
    'sensor.school_schedule_status': state('School Day'),
    'sensor.school_today_close_time': state('16:00'),
    'input_boolean.school_force_closed': state('off'),
    'calendar.school_holidays': state('off'),
    'binary_sensor.school_regular_hours_open': state('on'),
    'binary_sensor.school_operating_day': state('on'),
    'input_datetime.school_weekday_close_time': state('16:00:00'),
    'input_boolean.school_saturday_open': state('off'),
    'input_datetime.school_saturday_close_time': state('13:00:00'),
    'input_boolean.school_early_close_enabled': state('off'),
    'input_datetime.school_early_close_time': state('14:00:00'),

    'weather.it_room_weather_visual': state('partlycloudy', {
      temperature: 29,
      humidity: 72,
      friendly_name: 'Building Weather',
    }),

    'sensor.it_room_operating_mode': state('School Hours'),
    'sensor.it_room_automation_status': state('Running'),
    'binary_sensor.it_motion_sensor_zigbee_occupancy': state('on'),
    'switch.it_lamp_switch_zigbee_left': state('on'),
    'input_boolean.it_room_ac_expected_state': state('on'),
    'input_boolean.it_room_overtime_enabled': state('off'),
    'input_datetime.it_room_overtime_end': state('18:00:00'),

    'sensor.makerspace_operating_mode': state('School Hours'),
    'sensor.makerspace_automation_status': state('Running'),
    'sensor.makerspace_light_condition': state('Bright'),
    'switch.jh_mkrspace_lamp_sw_left': state('off'),
    'switch.jh_mkrspace_lamp_sw_right': state('on'),
    'input_boolean.makerspace_overtime_enabled': state('off'),
    'input_datetime.makerspace_overtime_end': state('18:00:00'),
  },
  async callService(domain, service, serviceData, target) {
    console.info('[Mock HA] callService', { domain, service, serviceData, target })
    return undefined
  },
  async callWS<T>(message: Record<string, unknown>): Promise<T> {
    console.info('[Mock HA] callWS', message)
    return undefined as T
  },
}
