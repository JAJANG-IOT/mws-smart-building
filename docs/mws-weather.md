# MWS Weather v1

MWS Weather is the custom weather presentation system used by the MWS Smart Building dashboards.

## Components

- `www/mws/cards/mws-weather-card.js` — animated current-condition Lovelace card.
- `www/mws/modules/mws-weather-details.js` — lazy-loaded detail dialog with current metrics and forecasts.

Both components are versioned as **v1.0.0**.

## Home Assistant paths

Copy the repository files to:

```text
/config/www/mws/cards/mws-weather-card.js
/config/www/mws/modules/mws-weather-details.js
```

Register only the card as a Lovelace JavaScript Module:

```text
/local/mws/cards/mws-weather-card.js?v=1.0.0
```

Do **not** register `mws-weather-details.js` as a Lovelace resource. The card loads it only when the detail dialog is opened.

## Example

```yaml
type: custom:mws-weather-card
entity: weather.it_room_weather_visual
forecast_entity: weather.pirateweather
sun_entity: sun.sun
name: Building Weather
show_details: true
tap_action: details
details:
  enabled: true
  module_url: /local/mws/modules/mws-weather-details.js?v=1.0.0
```

## Behavior

The current-condition artwork uses animated inline SVG and checks `sun.sun` so day and night visuals are different. Supported visual scenes include sunny, clear night, partly cloudy, cloudy, rainy, pouring, lightning, lightning with rain, fog, windy, hail, snow, snow with rain, and exceptional weather.

The detail dialog uses the forecast entity for richer current attributes and subscribes to the forecast types that the entity advertises: Daily, Twice daily, and Hourly. Time labels use 24-hour formatting.

Forecast tab changes update only the forecast panel. The dialog shell, current weather hero, metrics, scroll position, and sunrise/sunset footer remain mounted, which avoids the page-refresh feeling during tab changes.

## Accessibility and fallback

- `prefers-reduced-motion` disables continuous animation.
- The detail dialog can be closed with the close button, backdrop click/tap, or Escape on desktop.
- If the detail module cannot be loaded, the card falls back to Home Assistant native More Info.

## Validation

The production files are assembled with checksum verification and pass `node --check` before being committed to the feature branch.
