# MWS Design System

This repository treats the Home Assistant themes and custom Lovelace components as one shared MWS design system.

## Theme roles

- **MWS HAOS UI** — Home Assistant shell, settings, forms, dialogs, tables, sidebar, light/dark mode.
- **MWS Dashboard** — operational Lovelace dashboards such as Building Control, IT Room, and Makerspace.

The two themes share the same design language but intentionally use different surface contrast and motion intensity.

## Install MWS HAOS UI

`MWS HAOS UI` uses Home Assistant's native theme modes, so one theme provides light and dark variants. Do not create separate light and dark theme files.

### 1. Back up the active HAOS configuration

Before replacing the theme, back up:

- `/config/configuration.yaml`
- `/config/themes/mws_haos_ui.yaml`, if it already exists

Keep the previous theme file until both modes pass verification.

### 2. Copy the theme

Copy:

```text
themes/mws_haos_ui.yaml
```

to:

```text
/config/themes/mws_haos_ui.yaml
```

Create `/config/themes/` first if it does not exist.

### 3. Enable themes in Home Assistant

Add this to the existing `frontend:` block in `/config/configuration.yaml`:

```yaml
frontend:
  themes: !include_dir_merge_named themes
```

Do not create a second `frontend:` block. If `frontend:` already contains `extra_module_url` or other settings, add only the `themes:` line beneath it.

The complete setup used by this repository can look like:

```yaml
frontend:
  themes: !include_dir_merge_named themes
  extra_module_url:
    - /hacsfiles/lovelace-card-mod/card-mod.js
    - /local/mws/core/mws-font-loader.js?v=1.0.0
```

`card-mod` is required for the shell, sidebar, card, and dialog styling in the theme. The font loader is optional but required to display the intended MWS web fonts instead of system fallbacks. See [`fonts.md`](fonts.md) for its installation.

### 4. Validate and restart

In Home Assistant:

1. Open **Settings > System > YAML configuration**.
2. Run **Check configuration**.
3. Do not restart if validation fails.
4. If validation succeeds, restart Home Assistant.
5. Hard-refresh the browser or reload the frontend in the Companion App.

### 5. Select the theme and color mode

For each Home Assistant user:

1. Open the user profile from the bottom-left sidebar.
2. Set **Theme** to **MWS HAOS UI**.
3. Set the color mode to **Light**, **Dark**, or **Auto**.

`Auto` follows the operating-system preference. The preference is per user and may also be stored per client, so verify it on each browser or Companion App device used operationally.

Operational Lovelace views continue to use `MWS Dashboard` at view level. This installation changes the Home Assistant shell, settings, forms, tables, and dialogs only.

### 6. Verify both modes

Check **Light** and **Dark** separately:

- Header and sidebar are readable, including selected navigation.
- Settings pages, cards, tables, menus, and dialogs use the correct surfaces.
- Inputs, selects, switches, and sliders remain visible and usable.
- Keyboard focus is clearly visible while navigating with `Tab`.
- Success, information, warning, danger, unavailable, and inactive states remain distinguishable by label or icon as well as color.
- No text or control is clipped at desktop width, mobile width, or 200% browser zoom.
- `Auto` switches to the expected mode after the operating-system preference changes.

### Rollback

If either mode is unreadable or a Home Assistant page breaks:

1. Restore the previous `/config/themes/mws_haos_ui.yaml` backup.
2. Run **Check configuration**.
3. Restart Home Assistant.
4. Hard-refresh the client.
5. Keep `MWS Dashboard` and automation packages unchanged during this theme-only rollback.

## Core token groups

### Typography

- Plus Jakarta Sans: display / heading
- Nunito Sans: body
- Lora: optional editorial accent
- SFMono / Consolas / Liberation Mono / Menlo: technical values

### Spacing

Use the shared spacing scale instead of arbitrary values whenever possible:

- `--mws-space-1`: 4px
- `--mws-space-2`: 8px
- `--mws-space-3`: 12px
- `--mws-space-4`: 16px
- `--mws-space-5`: 20px
- `--mws-space-6`: 24px
- `--mws-space-8`: 32px
- `--mws-space-10`: 40px

### Semantic color policy

- Primary / rose: brand identity and active navigation
- Gold: selection, attention, lighting, overtime
- Success: healthy, ready, open
- Info: automation, AC, informational states
- Warning: attention required
- Danger: shutdown, fault, critical state only

Do not use danger/red merely as decoration for normal automation decisions.

### Accessibility

- Preserve visible `:focus-visible` states.
- Important actions should meet a 44–48px touch target when practical.
- Do not communicate state through color alone; pair color with text/icon state.
- Respect `prefers-reduced-motion` in dashboard/custom UI components.

## Custom MWS UI components

New custom cards should consume MWS CSS variables instead of defining a new independent palette.

Planned component family:

- `mws-time-wheel-card`
- `mws-weather-card`
- `mws-room-card`
- `mws-building-summary-card`
- `mws-alert-card`

## Maintenance rule

Home Assistant business logic remains in standard entities, helpers, scripts, automations and template sensors. MWS JavaScript components are presentation components only.

Avoid relying on undocumented Home Assistant internal DOM/components when a documented Lovelace/custom element interface or normal browser API is sufficient.
