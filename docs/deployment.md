# MWS Smart Building - HAOS Deployment Workflow

This repository is the source of truth for the MWS Home Assistant project.

## Safety rules

1. Never commit `secrets.yaml`, `.storage/`, databases, logs, or backups.
2. Keep only one active copy of each package inside `/config/packages/`.
3. Use stable production filenames such as `school_schedule_global.yaml` instead of version suffixes.
4. Versioning is handled by Git commits, pull requests, and tags/release notes.
5. Before restarting Home Assistant, always run **Check configuration**.
6. Keep a rollback copy of the currently deployed frontend bundle before replacing it.
7. Test physical-control changes deliberately; the Force Close / Resume scripts are real safety actions when the React panel is connected to HAOS.

## Repository to HAOS mapping

| Repository | HAOS |
| --- | --- |
| `packages/` | `/config/packages/` |
| `themes/` | `/config/themes/` |
| `dashboards/` | dashboard YAML location configured in HA |
| `www/mws/` | `/config/www/mws/` |
| `frontend/dist-haos/config/www/mws-building/` | `/config/www/mws-building/` |
| `frontend/dist-haos/config/www/mws/dist/` | `/config/www/mws/dist/` |

## Junior High Building Control Beta v1

The React panel is built from `frontend/` and deployed as a Home Assistant custom panel.

Build on the development computer:

```powershell
cd frontend
npm install
npm run build:haos
```

Expected output:

```text
frontend/dist-haos/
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

### Back up the current HAOS frontend

Before replacing files, copy the existing deployed files if present:

```text
/config/www/mws-building/mws-building-panel.js
/config/www/mws/dist/mws-global.js
```

Recommended rollback names:

```text
mws-building-panel.previous.js
mws-global.previous.js
```

Do not keep rollback files registered as active Home Assistant resources; they are only emergency copies.

### Copy Beta v1 files to HAOS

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

Create destination folders first if they do not exist.

You can transfer the files using the Home Assistant File Editor / Studio Code Server, Samba, SFTP, or another already-authorised method. The repository does not store Home Assistant credentials.

### Home Assistant configuration

Use the current reference in:

```text
frontend/haos/panel_custom.yaml
```

Add the block to `/config/configuration.yaml` only if the panel is not already registered. If it already exists, update only the relevant fields such as `module_url` cache-buster.

Beta v1 remains admin-only:

```yaml
require_admin: true
```

After editing configuration:

1. Go to **Settings -> System**.
2. Run **Check configuration**.
3. If valid, restart Home Assistant when required for `panel_custom` changes.
4. Open **MWS Smart Building**.
5. Hard refresh once if the previous bundle is still cached.

### First validation after deployment

Validate in this order:

1. The dashboard header shows **Junior High**.
2. The `Local preview` badge is absent.
3. School schedule states match Home Assistant.
4. Weather values match the live weather entities.
5. Weather location comes from Home Assistant configuration / `zone.home`.
6. IT Room and Makerspace states update in realtime.
7. Desktop layout is correct.
8. Companion App portrait layout is correct.
9. Companion App landscape weather popup remains within the viewport.
10. Only after read-only checks pass, test write controls.

Write-control test order:

1. One schedule time edit, then restore it.
2. One low-risk boolean toggle, then restore it.
3. IT Room or Makerspace overtime, then disable it.
4. Force Close / Resume only during a controlled test window.

## Rollback

If the new panel is blank or unstable:

1. Restore the previous `mws-building-panel.js`.
2. Restore the previous `mws-global.js` if it was also replaced.
3. Restore the previous `module_url` cache-buster if necessary.
4. Run **Check configuration**.
5. Restart Home Assistant if required.
6. Hard refresh the browser / Companion App frontend.

If only the React panel has a problem, Home Assistant backend automations and entities remain separate; do not modify packages simply to fix a frontend rendering issue.

## Recommended Git workflow

1. Create a branch such as `feature/...`, `fix/...`, or `design/...`.
2. Make one logical group of changes.
3. Validate YAML/JavaScript/TypeScript syntax.
4. Test localhost/mobile layouts where relevant.
5. Open a pull request into `main`.
6. Review the diff.
7. Merge only after the change is ready to deploy.
8. Build from the merged commit.
9. Deploy to HAOS.
10. Verify the result.

## Commit prefixes

- `feat:` new functionality
- `fix:` bug fix
- `style:` visual-only change
- `refactor:` internal restructuring without intended behavior change
- `docs:` documentation
- `chore:` repository/tooling maintenance

## Production principle

`main` represents the latest reviewed configuration intended for production or the currently approved beta. Experimental work should remain on feature branches until it has been tested and reviewed.
