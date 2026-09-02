# HAOS Deployment - Junior High Building Control V2

## Release candidate

Recommended deployment candidate: `v2.0.0-rc.1`

Recommended module cache key:

```yaml
module_url: /local/mws-building/mws-building-panel.js?v=20260902-v2-rc1
```

## 1. Update the repository

```powershell
cd C:\Users\MWS-ITSUP\Documents\ITSM\mws-smart-building
git fetch
git checkout refactor/v2-responsive-cleanup
git pull
```

Before creating the production release, the approved RC commit should be checkpointed on a dedicated release branch such as:

```text
release/jh-building-control-v2-rc1
```

## 2. Install frontend dependencies

```powershell
cd frontend
npm ci
```

## 3. Build the HAOS deployment bundle

```powershell
npm run build:haos
```

Expected staged output includes:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
frontend/dist-haos/config/www/mws/dist/mws-global.js
```

## 4. Back up the currently deployed panel

Before replacing the production panel, save a copy of:

```text
/config/www/mws-building/mws-building-panel.js
```

Example backup name:

```text
mws-building-panel.pre-v2-rc1.js
```

Do not remove the previous known-good release until RC1 has passed real-device testing.

## 5. Copy frontend files to HAOS

Copy:

```text
frontend/dist-haos/config/www/mws-building/mws-building-panel.js
```

to:

```text
/config/www/mws-building/mws-building-panel.js
```

If the shared MWS runtime changed, also copy:

```text
frontend/dist-haos/config/www/mws/dist/mws-global.js
```

to:

```text
/config/www/mws/dist/mws-global.js
```

## 6. Verify V2 backend packages

The V2 frontend expects the additive backend packages already used during development, including room timer, overtime request, and room-user actions.

Confirm required entities/scripts exist before deployment.

## 7. Configure the custom panel

Reference configuration:

```yaml
panel_custom:
  - name: mws-building-panel
    url_path: mws-building
    sidebar_title: MWS Smart Building
    sidebar_icon: mdi:office-building-cog
    module_url: /local/mws-building/mws-building-panel.js?v=20260902-v2-rc1
    embed_iframe: true
    require_admin: false
```

## 8. Validate Home Assistant configuration

In Home Assistant:

```text
Settings
-> System
-> YAML configuration / Check configuration
```

Only continue when configuration validation succeeds.

## 9. Restart Home Assistant

Restart Home Assistant after changing the panel cache key or configuration.

## 10. Refresh clients

Desktop browser:

```text
Ctrl + Shift + R
```

Companion App:

- close/reopen the panel
- reload frontend if necessary
- confirm the current bundle is loaded

## 11. Required smoke test

Immediately verify:

- Building Overview loads
- weather state loads
- room state loads
- IT Room opens
- Makerspace opens
- Settings opens
- Schedule modal opens
- Alert Center opens
- room user routing works
- no obvious mobile clipping

Then run the full `V2_TEST_CHECKLIST.md`.

## Rollback

If RC1 causes a blocking issue:

1. Restore the previous `mws-building-panel.js` backup.
2. Restore the previous `module_url` cache key or use a new rollback key.
3. Check configuration.
4. Restart Home Assistant.
5. Hard-refresh the client.

Backend packages should not be removed during a frontend-only rollback unless the release specifically changed backend logic.
