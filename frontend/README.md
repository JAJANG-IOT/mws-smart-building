# Junior High Building Control Frontend

React + TypeScript + Vite frontend for the MWS Smart Building Home Assistant project.

Current held release: **Junior High Building Control - Beta v1**.

## Architecture

```text
Home Assistant
  states / services / scripts / websocket
                |
                v
        React Building Control
                |
        MWS shared runtime
        /local/mws/dist/mws-global.js
```

Home Assistant remains the source of truth. React does not replace Home Assistant authentication, entities, automations, scripts, or permissions.

## Development

Requirements:

- Node.js compatible with the installed Vite toolchain.
- npm.
- Git.

From `frontend/`:

```powershell
npm install
npm run dev
```

`npm run dev` automatically builds the MWS global runtime first and then starts Vite.

Open:

```text
http://localhost:5173
```

Local preview uses `src/ha/mock.ts`. Controls in localhost update preview state only and do not call a real Home Assistant backend.

## Useful scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Build MWS global runtime and run localhost development server |
| `npm run build:mws-global` | Build shared `www/mws/dist/mws-global.js` |
| `npm run build:panel` | Build and verify the Home Assistant custom panel |
| `npm run build:haos` | Build all HAOS deployment files and create `dist-haos/` |
| `npm run lint` | Run Oxlint |

## HAOS build output

After:

```powershell
npm run build:haos
```

use:

```text
dist-haos/
├── config/
│   └── www/
│       ├── mws-building/
│       │   └── mws-building-panel.js
│       └── mws/
│           └── dist/
│               └── mws-global.js
├── panel_custom.yaml
└── README.txt
```

Deployment paths:

```text
dist-haos/config/www/mws-building/mws-building-panel.js
  -> /config/www/mws-building/mws-building-panel.js

dist-haos/config/www/mws/dist/mws-global.js
  -> /config/www/mws/dist/mws-global.js
```

## Home Assistant panel

Reference configuration is stored in `haos/panel_custom.yaml`.

The Beta v1 rollout is intentionally admin-only:

```yaml
require_admin: true
```

User-specific dashboard routing will be added after the beta is stable against the real backend.

## Real-backend test order

After deploying to HAOS:

1. Confirm the `Local preview` badge is gone.
2. Confirm weather, schedule, IT Room, and Makerspace states update in realtime.
3. Edit one schedule time and restore it.
4. Test one low-risk toggle and restore it.
5. Test room overtime and restore it.
6. Test Force Close / Resume only when deliberately exercising the real safety scripts.
7. Test Home Assistant Companion App in portrait and landscape.

## UI conventions

- Technical Navy = primary product surface.
- Sky = information and primary interaction.
- Sage = healthy / success.
- Gold = attention and Makerspace accent.
- Rose = safety / danger.
- Shared icons come from the MWS global runtime where available.
- Popup/dialog headers, mobile safe areas, and floating navigation follow the same design system.

## Documentation

- `../docs/jh-building-control-beta-v1.md` - Beta v1 release and operator guide.
- `../docs/deployment.md` - repository-to-HAOS deployment workflow.
- `../docs/mws-design-system.md` - MWS design system notes.
