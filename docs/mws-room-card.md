# MWS Room Card

`mws-room-card` is the reusable room overview component for the MWS Smart Building Home Assistant dashboard.

## Version

Current production version: **v1.0.0**

## HAOS path

Copy the component to:

```text
/config/www/mws/cards/mws-room-card.js
```

Register it as a Lovelace JavaScript Module:

```text
/local/mws/cards/mws-room-card.js?v=1.0.0
```

## Purpose

The component replaces large per-room `custom:button-card` configurations with one consistent, reusable room card.

It handles:

- room name and icon
- operating mode
- HEALTHY / WARNING / OFFLINE availability status
- up to four room metrics
- semantic metric colors
- automation status
- room navigation
- desktop/mobile responsive behavior
- keyboard focus and reduced-motion support

## Example: IT Room

```yaml
type: custom:mws-room-card
name: IT Room
icon: monitor
accent: info
mode_entity: sensor.it_room_operating_mode
status_entity: sensor.it_room_automation_status
navigation_path: /lovelace/it-room

health_entities:
  - binary_sensor.it_motion_sensor_zigbee_occupancy
  - switch.it_lamp_switch_zigbee_left

metrics:
  - label: Occupancy
    entity: binary_sensor.it_motion_sensor_zigbee_occupancy
    type: occupancy

  - label: Lighting
    entity: switch.it_lamp_switch_zigbee_left
    type: switch
    active_tone: gold

  - label: Air Conditioner
    entity: input_boolean.it_room_ac_expected_state
    type: expected

  - label: Overtime
    entity: input_boolean.it_room_overtime_enabled
    end_entity: input_datetime.it_room_overtime_end
    type: overtime
```

## Example: Makerspace

```yaml
type: custom:mws-room-card
name: Makerspace
icon: tools
accent: gold
mode_entity: sensor.makerspace_operating_mode
status_entity: sensor.makerspace_automation_status
navigation_path: /lovelace/makerspace-jh

health_entities:
  - switch.jh_mkrspace_lamp_sw_left
  - switch.jh_mkrspace_lamp_sw_right

metrics:
  - label: Natural Light
    entity: sensor.makerspace_light_condition
    type: state

  - label: Left Lamp
    entity: switch.jh_mkrspace_lamp_sw_left
    type: switch
    active_tone: gold

  - label: Right Lamp
    entity: switch.jh_mkrspace_lamp_sw_right
    type: switch
    active_tone: gold

  - label: Overtime
    entity: input_boolean.makerspace_overtime_enabled
    end_entity: input_datetime.makerspace_overtime_end
    type: overtime
```

## Health logic

`health_entities` are checked for availability:

- all available → `HEALTHY`
- some unavailable/unknown → `WARNING`
- all unavailable/unknown → `OFFLINE`

The badge indicates entity availability, not a physical room safety certification.

## Metric types

Supported in v1.0.0:

- `occupancy`
- `switch`
- `expected`
- `boolean`
- `overtime`
- `state`

The IT Room intentionally displays **Expected ON/OFF** for the air conditioner because the IR-controlled AC does not provide physical-state feedback.

## Cache/versioning

During candidate testing, bump the resource query string whenever the JavaScript changes.

Production resource:

```text
/local/mws/cards/mws-room-card.js?v=1.0.0
```

When Home Assistant is accessed through both a local IP and an external domain, hard refresh each origin after frontend-resource changes.
