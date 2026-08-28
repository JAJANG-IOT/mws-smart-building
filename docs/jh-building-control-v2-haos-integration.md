# Junior High Building Control V2 - HAOS Integration Gate

This document is the controlled first-install procedure for V2. Keep Beta v1 available as the rollback point until every item below passes on the real Home Assistant system.

## Deployment order

Do not copy the V2 frontend first. Install and verify the backend additions before exposing the V2 panel to real users.

1. Back up the currently deployed panel files and Home Assistant configuration.
2. Confirm Home Assistant already loads `/config/packages/`.
3. Copy the three V2 additive packages into `/config/packages/`.
4. Run **Settings -> System -> Check configuration**.
5. Restart Home Assistant only after the configuration check passes.
6. Verify the new V2 helpers/scripts exist and are available.
7. Configure NOC and room-user Home Assistant user IDs in the V2 input-text helpers.
8. Build and copy the V2 frontend bundle/runtime.
9. Update the panel cache-buster and set `require_admin: false` only when role routing is ready to test.
10. Test Admin/NOC first, then one test room user, then Companion App.

## V2 additive backend packages

Copy these files from the build staging folder to `/config/packages/`:

- `room_timer_controls_v2.yaml`
- `overtime_request_v2.yaml`
- `room_user_actions_v2.yaml`

These packages depend on the existing production packages:

- `school_schedule_global.yaml`
- `it_room_smart_control.yaml`
- `makerspace_smart_lamp.yaml`

Do not duplicate the existing production packages if they are already active in HAOS.

## Package loading check

If the existing HAOS configuration already uses packages, do not add a second packages declaration. If not, the intended pattern is:

```yaml
homeassistant:
  packages: !include_dir_named packages
```

Run **Check configuration** immediately after copying the V2 packages and before restarting.

## Required V2 entities after restart

### Room timers

- `input_boolean.makerspace_lamp_auto_off_enabled`
- `input_number.makerspace_lamp_auto_off_minutes`
- `timer.makerspace_left_lamp_auto_off`
- `timer.makerspace_right_lamp_auto_off`

The IT Room timer entities are provided by the existing IT Room smart-control package and should also be present:

- `timer.it_room_lamp_auto_off`
- `timer.it_room_room_idle`
- `input_number.it_room_school_vacancy_minutes`
- `input_number.it_room_overtime_vacancy_minutes`
- `input_number.it_room_room_idle_minutes`

### Overtime request workflow

- `input_boolean.mws_overtime_request_pending`
- `input_select.mws_overtime_request_room`
- `input_datetime.mws_overtime_request_end`
- `input_text.mws_overtime_request_reason`
- `input_text.mws_overtime_request_user_name`
- `input_text.mws_overtime_request_user_id`
- `input_text.mws_overtime_request_status`
- `input_text.mws_overtime_request_last_decision`
- `script.mws_submit_overtime_request`
- `script.mws_approve_overtime_request`
- `script.mws_reject_overtime_request`

### Room-user authorization helpers

- `input_text.mws_noc_user_ids`
- `input_text.mws_it_room_user_ids`
- `input_text.mws_makerspace_user_ids`
- `script.mws_room_user_it_lighting`
- `script.mws_room_user_makerspace_left_lighting`
- `script.mws_room_user_makerspace_right_lighting`

All three user-ID helpers are intentionally empty by default. Empty means deny room-user/NOC protected actions until the correct Home Assistant user IDs are added.

## User-ID configuration

Use Home Assistant user IDs, not display names. Store comma-separated IDs with no requirement for spaces.

Example only:

```text
input_text.mws_noc_user_ids
admin_user_id

input_text.mws_it_room_user_ids
teacher_a_user_id,teacher_b_user_id

input_text.mws_makerspace_user_ids
teacher_c_user_id
```

V2 frontend role routing now reads these same Home Assistant helpers directly. There is no normal HAOS deployment step that requires copying the IDs into `frontend/src/config/dashboardAccess.ts`.

Routing rules:

- native Home Assistant admin/owner -> NOC/Admin dashboard;
- ID in `input_text.mws_noc_user_ids` -> NOC/Admin dashboard;
- ID in exactly one room helper -> that Room User dashboard;
- ID in both room helpers -> fail closed to `Dashboard not assigned`;
- ID in no helper -> `Dashboard not assigned`.

The backend protected scripts still re-check the same allowlists, so frontend routing is not the authorization boundary.

## Frontend deployment files

After backend verification, copy:

```text
dist-haos/config/www/mws-building/mws-building-panel.js
-> /config/www/mws-building/mws-building-panel.js

dist-haos/config/www/mws/dist/mws-global.js
-> /config/www/mws/dist/mws-global.js
```

Use `dist-haos/panel_custom.yaml` as the current V2 registration reference.

## First real-system validation

Keep the first pass read-only:

1. Admin account routes to NOC/Admin Building Control.
2. `Local Preview` is absent.
3. Building schedule, room modes and weather match HA states.
4. Alert Center opens and shows real HA state.
5. IT Room and Makerspace detail pages show real entities.
6. Timer dock shows Idle/Live/Unavailable accurately.

Then test writes in this order:

1. Admin: one low-risk room-light toggle, then restore it.
2. Admin: one schedule setting edit, then restore it.
3. Test room user: allowed lighting control only.
4. Test room user: overtime request -> Pending.
5. NOC: Approve or Reject the request.
6. Confirm room user sees the resulting status.
7. Test Force Close / Resume only during a controlled maintenance window.

## Role validation

Verify at least three accounts:

- Admin/Owner -> NOC/Admin dashboard.
- Assigned non-admin -> only assigned Room User dashboard.
- Unassigned non-admin -> locked `Dashboard not assigned` screen.

A non-admin must not gain another room by changing the URL.

## Companion App validation

Test at minimum:

- portrait 414 x 896 class layout;
- landscape;
- Alert Center;
- Schedule modal;
- Request Overtime and Time Picker;
- Room Timer Settings;
- immersive/fullscreen behavior;
- no clipped text, overlay collisions or unreachable controls.

## Rollback

If the V2 frontend is unstable, restore the Beta v1 panel/runtime and previous panel cache-buster. Backend V2 packages can remain disabled/removed separately if they are the source of the problem.

If a V2 package causes a Home Assistant configuration problem, restore the previous `/config/packages/` state before changing the frontend. Never edit generated `mws-building-panel.js` by hand.
