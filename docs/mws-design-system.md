# MWS Design System

This repository treats the Home Assistant themes and custom Lovelace components as one shared MWS design system.

## Theme roles

- **MWS HAOS UI** — Home Assistant shell, settings, forms, dialogs, tables, sidebar, light/dark mode.
- **MWS Dashboard** — operational Lovelace dashboards such as Building Control, IT Room, and Makerspace.

The two themes share the same design language but intentionally use different surface contrast and motion intensity.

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
