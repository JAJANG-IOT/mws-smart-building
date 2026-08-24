# Junior High Building Control - Beta v1

Status: **Held beta / approved visual baseline**

Date: **24 August 2026**

This document freezes the first beta version of the Junior High overall Building Control dashboard. Future changes should treat this version as the visual and functional baseline unless a deliberate redesign is approved.

## Scope

Beta v1 is the overall Junior High Building Control dashboard, not the final room-specific dashboard set.

It provides:

- Junior High building status overview.
- School schedule overview and controls.
- IT Room overview.
- Makerspace overview.
- Overtime controls for both rooms.
- Force Close / Resume safety actions with confirmation.
- Weather summary and detailed forecast popup.
- Realtime Home Assistant state rendering.
- Responsive desktop and Home Assistant Companion App layouts.

## Header

The held header composition is:

```text
BUILDING CONTROL
Junior High
Current date

[Schedule state] [Open/Closed] [Automation protected]
                                      [Weather]
```

`Today's Close` is intentionally not repeated in the header. The effective close time remains available in **School Schedule**.

Weather is intentionally compact. The detailed weather view opens as a popup.

The location label is sourced from Home Assistant rather than the viewer's mobile GPS so the dashboard always describes the building location.

Location priority:

1. `hass.config.location_name`
2. `zone.home` friendly name
3. Home Assistant latitude / longitude
4. `MWS Smart Building` fallback

## Main sections

### School Schedule

Displays:

- Weekday Close
- Saturday School
- Early Close
- Today's Close

**Manage Schedule** opens the schedule settings dialog.

Available controls:

- Weekday Close time
- Saturday School toggle
- Saturday Close time
- Early Close Today toggle
- Early Close Time
- School Holidays entry point

Time editing uses the custom 24-hour wheel-style time picker.

### Safety Action

Two protected actions:

- **Force Close School**
- **Resume Normal Schedule**

Both require confirmation before a real Home Assistant service/script is called.

Force Close is treated as a high-impact action. It should only be tested intentionally.

### Room Overview

Beta v1 includes two room summaries:

**IT Room**

- Occupancy
- Lighting
- Expected AC state
- Overtime
- Automation status

**Makerspace**

- Natural light condition
- Left lamp
- Right lamp
- Overtime
- Automation status

Room cards use a shared surface style with restrained room accents rather than different full-card colour systems.

### Overtime

The Overtime dialog supports:

- IT Room overtime enable/disable
- IT Room overtime end time
- Makerspace overtime enable/disable
- Makerspace overtime end time
- Validation against school operating state and close time

## Weather

The compact weather widget uses subtle motion:

- slow sun pulse / halo
- slow cloud drift
- reduced-motion accessibility fallback

The detailed popup reuses the MWS weather module and displays live Home Assistant weather data including:

- temperature
- humidity
- pressure
- wind
- visibility
- apparent temperature
- cloud coverage
- dew point
- wind gust where available
- daily forecast
- twice-daily forecast
- hourly forecast
- sunrise / sunset

Forecast uses Home Assistant weather forecast subscription when connected to the real backend.

## Responsive behaviour

Validated development targets include:

- Desktop wide layout
- `390 x 844` portrait
- `844 x 390` landscape

Important mobile rules:

- no page-level horizontal overflow
- weather metrics reflow on portrait
- forecast may scroll horizontally inside its own area
- floating navigation stays compact and respects safe-area insets
- dialogs remain inside the device viewport
- short landscape weather view uses a compact layout

## Visual language

The Beta v1 product palette is based on the MWS UI Kit direction:

- Technical Navy - product surfaces
- Sky - information / primary actions
- Sage - success / healthy
- Gold - attention / Makerspace accent
- Rose - safety / danger

Gradients are intentionally subtle and are mainly used for elevated popups and actionable controls.

## Home Assistant backend behaviour

The React frontend reads Home Assistant through the supplied `hass` object and calls existing Home Assistant services/scripts.

The backend remains authoritative. React is not a second automation engine.

Localhost uses mock data and preview-only control state. In HAOS, `Local preview` disappears and controls use the real backend.

## Operator usage

Normal daily use:

1. Open **MWS Smart Building**.
2. Confirm building state and room health.
3. Use **Manage Schedule** only when schedule settings need adjustment.
4. Use **Overtime** only for approved room operation beyond the effective close time.
5. Use **Force Close School** only for an intentional building-wide override.
6. Use **Resume Normal Schedule** to return control to the normal school schedule rules.
7. Tap the compact weather widget for detailed weather and forecast.

## Build

From `frontend/`:

```powershell
npm install
npm run build:haos
```

The build verifies the React panel and stages deployment files under `frontend/dist-haos/`.

## HAOS deployment

Copy:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

to:

```text
/config/www/mws-building/mws-building-panel.js
```

Copy:

```text
frontend/dist-haos/config/www/mws/dist/mws-global.js
```

to:

```text
/config/www/mws/dist/mws-global.js
```

Use `frontend/haos/panel_custom.yaml` as the current panel registration reference.

Run Home Assistant **Check configuration** before restart.

Full deployment and rollback procedure: [`deployment.md`](deployment.md).

## Beta limitations / deferred work

Not part of Beta v1 freeze:

- final non-admin user routing and per-user dashboard access rules
- final IT Room dedicated React page
- final Makerspace dedicated React page
- full theme token synchronization between Web UI Kit, HAOS shell, legacy cards, and React
- final production naming/version tagging strategy
- automated deployment from GitHub directly into the private HAOS instance

These should be developed after Beta v1 is confirmed stable in real Home Assistant and the Companion App.

## Change policy after this freeze

For Beta v1 bug fixes:

- preserve the overall layout unless a bug requires change
- prefer fixes over redesign
- keep backend entity/service contracts stable
- test desktop and mobile after UI changes
- document any safety-action change explicitly
