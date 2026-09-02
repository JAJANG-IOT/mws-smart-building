# Junior High Building Control V2 - QA Matrix

This checklist is for the final V2 pass before installing the V2 packages and panel in Home Assistant OS.

## Local preview baseline

Run from `frontend/`:

```powershell
npm ci
npm run dev
```

Normal NOC/Admin preview:

```text
http://localhost:5173/
```

IT Room user preview:

```text
http://localhost:5173/?role=user&room=it-room
```

Makerspace user preview:

```text
http://localhost:5173/?role=user&room=makerspace
```

## Failure-state preview

`fault=` is local-preview only. Multiple faults can be comma-separated. These parameters do not change Home Assistant state.

| Scenario | Local preview URL suffix | Expected behaviour |
| --- | --- | --- |
| PirateWeather unavailable | `?fault=weather` | Weather health becomes unavailable; UI remains usable. |
| IT occupancy sensor missing | `?fault=it-sensor` | IT occupancy shows unavailable rather than a false occupied/clear state. |
| IT light entity missing | `?fault=it-light` | IT light shows unavailable and room control must not imply a working device. |
| IT automation warning | `?fault=it-automation` | IT Room shows Needs Attention / warning state. |
| Makerspace left light missing | `?fault=maker-left` | Left light shows unavailable without breaking the room page. |
| Makerspace right light missing | `?fault=maker-right` | Right light shows unavailable without breaking the room page. |
| Makerspace automation warning | `?fault=maker-automation` | Makerspace shows Needs Attention / warning state. |
| School holiday | `?fault=holiday` | Building and room access become unavailable according to holiday policy. |
| Outside school hours | `?fault=outside-hours` | Building shows Closed; room user access is unavailable unless overtime is active. |
| Missing timer package | `?fault=timer` | Room timer dock reports unavailable timers rather than crashing. |
| IT timers only missing | `?fault=it-timer` | IT Room timer dock reports unavailable timers. |
| Makerspace timers only missing | `?fault=maker-timer` | Makerspace timer dock reports unavailable timers. |
| Multiple failures | `?fault=weather,it-sensor,maker-left` | Independent failures render together without overlapping or crashing. |
| Broad stress preview | `?fault=all` | Common sensor/device/automation/timer failures render together. |

Legacy alert-preview URLs remain supported:

```text
?alerts=warning
?alerts=critical
```

## Mobile sizes

Minimum checks:

- iPhone XR / 414 x 896 portrait
- 390 x 844 portrait
- 844 x 390 landscape
- Home Assistant Companion App portrait
- Home Assistant Companion App landscape

Verify on each relevant screen:

- no horizontal page overflow;
- no card overlap;
- safe-area spacing is respected;
- modal close buttons remain visible;
- time picker remains above its parent dialog;
- touch targets remain usable;
- room metric rail can be swiped where applicable;
- Settings does not cover room timer content;
- Alert Center scrolls internally when content is long.

## Safety / access checks

- Force Close always wins over room controls and overtime.
- Holiday policy blocks overtime approval.
- A pending overtime request cannot be overwritten by another request.
- Teacher/Staff users only receive their assigned room dashboard.
- Unassigned non-admin users receive the access-pending screen.
- Room-user Quick Controls use protected Home Assistant scripts, not direct physical switch calls.
- NOC approve/reject actions require a NOC allowlisted Home Assistant user ID.
- Room user actions require the corresponding room allowlisted Home Assistant user ID.

## HAOS integration gate

Do not mark V2 complete until all of these are true:

1. `packages/room_timer_controls_v2.yaml` installed and configuration check passes.
2. `packages/overtime_request_v2.yaml` installed and configuration check passes.
3. `packages/room_user_actions_v2.yaml` installed and configuration check passes.
4. NOC and room-user Home Assistant user IDs are entered into the V2 allowlist helpers.
5. `npm run build:haos` passes.
6. V2 panel bundle and MWS global bundle are deployed to HAOS.
7. Desktop browser test passes against real HA entities.
8. Companion App portrait and landscape tests pass.
9. Force Close / Resume tested against real backend logic.
10. Overtime request -> NOC approval/rejection -> room-user result tested end-to-end.
11. Timer countdown tested with real HA timer entities.
12. Rollback to Beta V1 remains documented and available.
