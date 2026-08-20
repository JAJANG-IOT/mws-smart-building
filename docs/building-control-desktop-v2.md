# MWS Building Control - Desktop v2.0.0

This document records the second approved desktop generation of the MWS Building Control dashboard.

## Release status

- Version: **v2.0.0**
- Approved: **20 August 2026**
- Dashboard source: `dashboards/building_control.yaml`
- Backend baseline: existing **V1.16** schedule and room logic
- Backend changes in this release: **none**

The v2 interface was iterated in Home Assistant OS as development candidates through `v0.3.x`. The approved candidate was promoted to production version `v2.0.0` rather than keeping the development candidate number in the release history.

## Main visual changes from v1

- New premium dark Building Control layout based on the approved MWS Smart Building mockup.
- Building Control hero rebuilt with a lightweight inline SVG building illustration.
- Hero and Weather use the new desktop 8/4 proportion.
- School Schedule and Safety Action use the new 8/4 row.
- Room Overview remains full-width with IT Room and Makerspace cards.
- Building Summary, Alerts and Quick Actions use an equal 4/4/4 bottom row.
- School Schedule values are center-aligned and use the revised compact presentation.
- Summary footer status icon and text are locked together as one visual group.

## Schedule popup

The School Schedule Settings popup keeps the existing V1.16 helpers and includes:

- Weekday Close
- Saturday School
- Saturday Close
- Effective Close Today
- Early Close Today
- Early Close Time
- School Holidays

Interactive schedule controls now share a consistent 88px visual family. The School Holidays control spans the full popup width.

## Overtime popup

The Room Overtime popup keeps the existing room helpers and validation behavior:

- Today's Regular Close
- IT Room Overtime
- IT Room Overtime End
- Makerspace Overtime
- Makerspace Overtime End
- Overtime Validation

IT Room and Makerspace overtime toggle cards use the same visual language as the schedule popup controls.

## Navigation

The Building Control navbar is now docked to the bottom rather than floating.

Only two top-level routes remain:

- **Display**
  - Fullscreen
  - Standard UI
- **Settings**
  - Opens native Home Assistant Settings at `/config?disable_km`
  - Restores the standard Home Assistant header/sidebar when entering from kiosk/fullscreen mode

The custom Building Settings popup used during development was removed before the v2 release.

## Safety behavior

No safety backend logic was changed.

- `Force Close School` still requires confirmation.
- `Resume Normal Schedule` keeps the existing V1.16 behavior.
- Per-room overtime remains validated against the effective school close time and operating-day rules.
- No global `Open All Rooms` backend action was introduced.

## Existing components retained

The release continues to use the existing MWS component library, including:

- MWS Time Wheel v1.0.0
- MWS Weather v1.0.0
- MWS Room Card v1.0.0
- Bubble Card
- Mushroom
- button-card
- card-mod
- Layout Card / grid-layout
- Navbar Card
- Kiosk Mode

## Deployment

Repository mapping remains:

```text
www/mws/    -> /config/www/mws/
dashboards/ -> Home Assistant dashboard YAML
```

For dashboard-only deployment:

1. Back up the current Home Assistant Raw dashboard configuration.
2. Apply `dashboards/building_control.yaml` to the Building Control dashboard.
3. Confirm the existing MWS JavaScript resources are available.
4. Hard-refresh each Home Assistant origin used for testing.
5. Confirm Schedule, Overtime, Alerts, Display and Settings behavior.

No Home Assistant package restart is required solely because of this dashboard YAML release.

## Versioning

Future changes should follow semantic versioning:

- `v2.0.x` - fixes without changing the dashboard contract
- `v2.1.0` - backward-compatible features
- `v3.0.0` - another major dashboard redesign or incompatible UI contract change
