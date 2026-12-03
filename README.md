# MWS Smart Building

Home Assistant based smart-building control system for Millennia World School.

The project keeps **Home Assistant OS (HAOS)** as the automation, entity, service, authentication, and permission platform while a React/Vite frontend provides the operational dashboard used by NOC/Admin and room users.

## Current deployment candidate

**Junior High Building Control V2 RC1**  
Baseline date: **2026-09-02**

V2 RC1 is the frozen UI baseline intended for real HAOS use while final functional QA is completed. Visual redesign is frozen; future changes should be limited to bug fixes, interaction polish, entity additions, and automation changes.

Recommended HAOS cache key:

```yaml
module_url: /local/mws-building/mws-building-panel.js?v=20261031-mobile-nav1
```

## What V2 includes

- Configuration-driven area dashboards and Dashboard Studio layout storage
- Area configuration YAML export with form validation
- Junior High Building Overview for NOC/Admin
- IT Room control dashboard
- Makerspace control dashboard
- Room User / Teacher / Staff dashboards
- Role-based dashboard routing using the signed-in Home Assistant user
- Protected room actions through Home Assistant backend scripts
- School schedule management
- Early Close / Saturday School controls
- Force Close / Resume Normal Schedule safety workflow
- Room automation timers
- Overtime request workflow with NOC approval / rejection
- Alert Center
- PirateWeather / Home Assistant weather integration
- Responsive desktop and mobile layouts designed for the HAOS custom panel
- Lucide icons and MWS UI Kit design tokens bundled directly into React

## Architecture

```text
Home Assistant OS
|
|-- entities / helpers / automations / scripts
|-- authentication + users
|-- protected backend actions
|
`-- custom panel
    |
    `-- React + Vite frontend
        |-- NOC/Admin Building Overview
        |-- IT Room Control
        |-- Makerspace Control
        `-- Room User Dashboard
```

Home Assistant remains the source of truth. React does not replace HA authentication or backend automation logic.

## Repository structure

```text
mws-smart-building/
|-- custom_components/        HACS-compatible Dashboard Studio storage integration
|-- frontend/                 React/Vite HAOS panel and generated deployment staging
|-- packages/                 Home Assistant package source files
|-- docs/                     Active documentation and archived migration notes
`-- .github/workflows/        HAOS build workflow
```

## Install the Dashboard Studio integration with HACS

The HACS integration stores Dashboard Studio layouts in Home Assistant. It does not install the React panel and does not control devices or automations.

1. Open **HACS > Integrations**.
2. Open the menu and choose **Custom repositories**.
3. Enter `https://github.com/JAJANG-IOT/mws-smart-building`.
4. Select the **Integration** category and add the repository.
5. Open **MWS Smart Building** in HACS and download the latest release.
6. Run **Settings > System > Check configuration**.
7. Restart Home Assistant only if the check passes.
8. Open **Settings > Devices & services > Add integration**.
9. Search for **MWS Smart Building** and add it once.

A tagged GitHub release is required before normal HACS installation. Until a release exists, use the manual integration procedure in [`docs/jh-building-control-v2-haos-integration.md`](docs/jh-building-control-v2-haos-integration.md).

The React panel, Home Assistant packages, and `panel_custom.yaml` are installed separately from the generated `frontend/dist-haos/` staging directory. This separation prevents HACS from silently changing production automations.

## Frontend development

```powershell
cd frontend
npm ci
npm run dev
```

Localhost is a development preview only. **HAOS is the visual source of truth** because the production panel runs inside the Home Assistant shell/iframe.

## Build for HAOS

```powershell
cd frontend
npm ci
npm run build:haos
```

The staged deployment output is generated under:

```text
frontend/dist-haos/
```

`packages/` is the source of truth for Home Assistant backend logic. `frontend/dist-haos/config/packages/` contains generated copies for deployment and must not be edited manually. The entire `dist-haos/` directory can be deleted and regenerated with `npm run build:haos`.

Primary panel bundle:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

Deploy it to:

```text
/config/www/mws-building/mws-building-panel.js
```

Then update the `module_url` cache key, run **Check configuration**, restart Home Assistant, and hard-refresh the client.

## Access model

The V2 panel reads the signed-in Home Assistant user and the protected helper allowlists.

- Native HA Admin/Owner -> NOC/Admin dashboard
- Assigned IT Room user -> IT Room user dashboard
- Assigned Makerspace user -> Makerspace user dashboard
- Unassigned or ambiguous user -> fail-closed / dashboard not assigned

Backend scripts must continue to enforce authorization before physical actions are executed.

## V2 design rules

- Technical navy surfaces
- Semantic colour only for status/action meaning
- Green: healthy / connected / normal
- Blue: active / information
- Gold: warning / overtime / timer
- Rose: danger / force-close
- Grey: inactive / neutral
- Animated visual treatment is reserved primarily for weather
- System fonts are preferred for V2 to keep HAOS and localhost rendering lightweight and consistent
- HAOS panel width, not physical viewport width, is the responsive source of truth

## Documentation

- [`docs/JH_BUILDING_CONTROL_V2_RC1.md`](docs/JH_BUILDING_CONTROL_V2_RC1.md) - V2 RC1 scope and frozen baseline
- [`docs/jh-building-control-v2-haos-integration.md`](docs/jh-building-control-v2-haos-integration.md) - HAOS deployment and rollback procedure
- [`docs/V2_TEST_CHECKLIST.md`](docs/V2_TEST_CHECKLIST.md) - functional and release QA checklist

## Release policy

V2 RC1 freezes the approved UI. New visual concepts should not be added to this release candidate.

Allowed before promotion to `v2.0.0`:

- bug fixes
- responsive fixes
- optimistic/seamless control behaviour
- entity mapping corrections
- automation fixes
- security/permission fixes
- documentation updates

After the release is stable, the next major project is **MWS Smart Building Studio**, intended to make future room/sensor/dashboard additions configuration-driven rather than requiring repeated dashboard code edits.
