# MWS Smart Building

Home Assistant automations, dashboards, themes, shared UI resources, and the React frontend used by Millennia World School.

## Current beta

**Junior High Building Control - Beta v1**

This is the first held beta of the new React-based overall Building Control dashboard for Junior High. The dashboard keeps Home Assistant as the backend and uses React only for presentation and interaction.

Highlights:

- Realtime Home Assistant state updates.
- Junior High Building Control overview.
- School schedule settings and 24-hour time picker.
- Saturday school and early-close controls.
- IT Room and Makerspace overtime controls.
- Safety confirmation flow for Force Close / Resume Normal Schedule.
- Responsive desktop, tablet, mobile portrait, and mobile landscape layouts.
- Animated compact weather widget plus detailed PirateWeather popup.
- Building location sourced from Home Assistant configuration.
- Shared MWS icon/runtime under `www/mws/`.
- MWS Technical Navy / Sky / Sage / Gold / Rose design language.

See [`docs/jh-building-control-beta-v1.md`](docs/jh-building-control-beta-v1.md) for operation, deployment, testing, rollback, and known beta limitations.

## Repository layout

| Path | Purpose |
| --- | --- |
| `frontend/` | React + TypeScript + Vite Building Control frontend |
| `packages/` | Home Assistant packages and automation backend |
| `themes/` | Home Assistant themes |
| `www/mws/` | Shared MWS cards, modules, icons, and global runtime |
| `dashboards/` | Legacy / YAML dashboard resources |
| `docs/` | Deployment, UI, release, and operating documentation |

## Local development

From the repository root:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Localhost uses mock Home Assistant data, so schedule, overtime, and safety actions are safe preview actions only.

## Build for Home Assistant OS

```powershell
cd frontend
npm run build:haos
```

The deployment staging folder is created at:

```text
frontend/dist-haos/
```

It contains the React panel, MWS global runtime, the `panel_custom` reference, and deployment notes.

## Production policy

`main` is the reviewed production source. Feature work stays on branches until tested. Before restarting Home Assistant, always run **Check configuration** and keep a rollback copy of the current panel bundle.

Detailed workflow: [`docs/deployment.md`](docs/deployment.md).
