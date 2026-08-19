# MWS Building Control - Desktop Baseline v1.0.0

This document freezes the first approved desktop baseline for the MWS Building Control dashboard.

## Approved baseline

The approved visual baseline is **Building Control R18** (19 August 2026). The layout was tested directly in Home Assistant OS before this release branch was created.

The baseline includes:

- Building Control hero/header
- MWS animated weather card and weather details
- MWS Schedule Card
- MWS Safety Action panel
- destructive-action confirmation dialog
- MWS Room Card for IT Room and Makerspace
- MWS Summary Card
- MWS Alerts Card
- MWS Quick Actions
- floating desktop navbar

## Component versions

| Component | Version | Resource |
|---|---:|---|
| MWS Time Wheel | 1.0.0 | `/local/mws/cards/mws-time-wheel-card.js?v=1.0.0` |
| MWS Weather | 1.0.0 | `/local/mws/cards/mws-weather-card.js?v=1.0.0` |
| MWS Room Card | 1.0.0 | `/local/mws/cards/mws-room-card.js?v=1.0.0` |
| MWS Schedule Card | 1.0.0 | `/local/mws/cards/mws-schedule-card.js?v=1.0.0` |
| MWS Action Panel | 1.0.0 | `/local/mws/cards/mws-action-panel.js?v=1.0.0` |
| MWS Summary Card | 1.0.0 | `/local/mws/cards/mws-summary-card.js?v=1.0.0` |
| MWS Alerts Card | 1.0.0 | `/local/mws/cards/mws-alerts-card.js?v=1.0.0` |

All resources are JavaScript modules.

## Desktop layout contract

The v1 desktop baseline intentionally uses matched visual rows:

- School Schedule and Safety Action: equal desktop height (`274px`).
- Building Summary, Alerts and Quick Actions: equal desktop height (`346px`).
- Below the desktop breakpoints the components return to responsive/natural heights.

## Safety behavior

`MWS Action Panel` is reusable, but the Building Control safety variant follows stricter rules:

1. `Force Close School` must use confirmation before execution.
2. The confirmation dialog explains the impact before the destructive service is called.
3. Force Close becomes state-aware and cannot be repeatedly executed while already active.
4. `Resume Normal Schedule` is disabled when the normal schedule is already active.

The approved Force Close confirmation explains that the action will close managed rooms, cancel room overtime and keep controlled rooms closed.

## Reusable component strategy

The following components are intentionally generic and can be reused in later dashboards:

- `mws-room-card.js` - rooms such as IT Room, Makerspace and future classrooms.
- `mws-action-panel.js` - safety actions, quick actions and room actions.
- `mws-summary-card.js` - building or room summary metrics.
- `mws-alerts-card.js` - availability/status monitoring for different groups of entities.

`mws-schedule-card.js`, weather components and the time wheel are purpose-specific components.

## Home Assistant deployment

Repository mapping remains:

```text
www/mws/  ->  /config/www/mws/
dashboards/ -> dashboard YAML configured in Home Assistant
```

Before updating the live dashboard:

1. Copy the approved component files from Git to `/config/www/mws/cards/`.
2. Confirm Lovelace resources use the `v=1.0.0` URLs above.
3. Hard refresh each Home Assistant origin used for testing (local IP and external domain can have separate caches).
4. Run Home Assistant **Check configuration** before restarting if backend/package files were changed.
5. Dashboard-only JavaScript/YAML changes do not require changing the automation backend.

## Next phase

With Building Control desktop v1 frozen, new UI work should reuse this component library for the **IT Room dashboard**, followed by Makerspace. Mobile-specific optimization is intentionally deferred until the desktop room dashboards are stable.
