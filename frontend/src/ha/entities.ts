export const entities = {
  school: {
    scheduleStatus: 'sensor.school_schedule_status',
    closeTime: 'sensor.school_today_close_time',
    forceClosed: 'input_boolean.school_force_closed',
    holiday: 'calendar.school_holidays',
    regularHoursOpen: 'binary_sensor.school_regular_hours_open',
    operatingDay: 'binary_sensor.school_operating_day',
  },
  weather: {
    building: 'weather.it_room_weather_visual',
    forecast: 'weather.pirateweather',
    sun: 'sun.sun',
  },
  itRoom: {
    operatingMode: 'sensor.it_room_operating_mode',
    automationStatus: 'sensor.it_room_automation_status',
    occupancy: 'binary_sensor.it_motion_sensor_zigbee_occupancy',
    lampLeft: 'switch.it_lamp_switch_zigbee_left',
    acExpected: 'input_boolean.it_room_ac_expected_state',
    overtimeEnabled: 'input_boolean.it_room_overtime_enabled',
    overtimeEnd: 'input_datetime.it_room_overtime_end',
  },
  makerspace: {
    operatingMode: 'sensor.makerspace_operating_mode',
    automationStatus: 'sensor.makerspace_automation_status',
    lightCondition: 'sensor.makerspace_light_condition',
    lampLeft: 'switch.jh_mkrspace_lamp_sw_left',
    lampRight: 'switch.jh_mkrspace_lamp_sw_right',
    overtimeEnabled: 'input_boolean.makerspace_overtime_enabled',
  },
} as const
