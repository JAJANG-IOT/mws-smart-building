/*
 * MWS Animated Weather Card
 * Version: 1.0.0
 *
 * MWS Smart Building custom Lovelace card.
 * Pure Web Component + SVG/CSS animation. No image/GIF dependency.
 *
 * Example:
 * type: custom:mws-weather-card
 * entity: weather.it_room_weather_visual
 * sun_entity: sun.sun
 * name: Building Weather
 * show_details: true
 */

class MwsWeatherCard extends HTMLElement {
  static get version() { return "1.0.0"; }

  setConfig(config) {
    if (!config?.entity) {
      throw new Error("MWS Weather Card requires a weather entity.");
    }

    this._config = {
      entity: config.entity,
      sun_entity: config.sun_entity || "sun.sun",
      name: config.name || "Building Weather",
      show_details: config.show_details !== false,
      compact: config.compact === true,
      tap_action: config.tap_action || (config.forecast_entity ? "details" : "more-info"),
      forecast_entity: config.forecast_entity || config.entity,
      details: {
        enabled: config.details?.enabled !== false,
        module_url: config.details?.module_url || "/local/mws/modules/mws-weather-details.js?v=1.0.0",
      },
      // Candidate-only visual test helpers. Remove these keys in normal use.
      debug_scene: config.debug_scene || null,
      debug_night: typeof config.debug_night === "boolean" ? config.debug_night : null,
    };

    this._lastSignature = "";
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
    this._ensureShell();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config || !hass) return;

    const weather = hass.states[this._config.entity];
    const sun = hass.states[this._config.sun_entity];

    const signature = JSON.stringify({
      weather: weather?.state,
      wa: weather?.attributes,
      sun: sun?.state,
      compact: this._config.compact,
      details: this._config.show_details,
      name: this._config.name,
      debug_scene: this._config.debug_scene,
      debug_night: this._config.debug_night,
    });

    if (signature === this._lastSignature) return;
    this._lastSignature = signature;
    this._render();
  }

  getCardSize() {
    return this._config?.compact ? 2 : 3;
  }

  getGridOptions() {
    return {
      rows: this._config?.compact ? 2 : 3,
      columns: 6,
      min_rows: 2,
      min_columns: 4,
    };
  }

  _ensureShell() {
    if (!this.shadowRoot || this.shadowRoot.innerHTML) return;
    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>
      <ha-card class="mws-weather" tabindex="0" role="button" aria-label="Weather details">
        <div class="ambient" aria-hidden="true"></div>
        <div class="content">
          <div class="visual" aria-hidden="true"></div>
          <div class="info">
            <div class="eyebrow"></div>
            <div class="temperature-row">
              <span class="temperature">--</span>
              <span class="unit"></span>
            </div>
            <div class="condition">Weather unavailable</div>
            <div class="details"></div>
          </div>
        </div>
      </ha-card>
    `;

    const card = this.shadowRoot.querySelector(".mws-weather");
    card.addEventListener("click", () => this._handleTap());
    card.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        this._handleTap();
      }
    });
  }

  async _handleTap() {
    if (!this._config || this._config.tap_action === "none") return;

    if (
      this._config.tap_action === "details" &&
      this._config.details?.enabled !== false
    ) {
      try {
        const module = await import(this._config.details.module_url);
        if (typeof module.openMwsWeatherDetails !== "function") {
          throw new Error("MWS Weather Details module did not export openMwsWeatherDetails().");
        }

        module.openMwsWeatherDetails({
          hass: this._hass,
          currentEntity: this._config.entity,
          forecastEntity: this._config.forecast_entity,
          sunEntity: this._config.sun_entity,
          name: this._config.name,
        });
        return;
      } catch (err) {
        console.error("[MWS Weather Card] Could not open MWS Weather Details.", err);
        // Fall back to native More Info so the weather card remains usable.
      }
    }

    this.dispatchEvent(new CustomEvent("hass-more-info", {
      bubbles: true,
      composed: true,
      detail: { entityId: this._config.forecast_entity || this._config.entity },
    }));
  }

  _render() {
    this._ensureShell();

    const weather = this._hass?.states?.[this._config.entity];
    const sun = this._hass?.states?.[this._config.sun_entity];

    const card = this.shadowRoot.querySelector(".mws-weather");
    const visual = this.shadowRoot.querySelector(".visual");
    const eyebrow = this.shadowRoot.querySelector(".eyebrow");
    const temp = this.shadowRoot.querySelector(".temperature");
    const unit = this.shadowRoot.querySelector(".unit");
    const condition = this.shadowRoot.querySelector(".condition");
    const details = this.shadowRoot.querySelector(".details");

    if (!weather) {
      card.dataset.scene = "unavailable";
      visual.innerHTML = this._scene("exceptional", false);
      eyebrow.textContent = this._config.name;
      temp.textContent = "--";
      unit.textContent = "";
      condition.textContent = "Weather entity unavailable";
      details.innerHTML = "";
      return;
    }

    const rawCondition = String(
      this._config.debug_scene || weather.state || "unknown"
    ).toLowerCase();
    const isNight = this._config.debug_night !== null
      ? this._config.debug_night
      : this._isNight(rawCondition, sun);
    const scene = this._normalizeScene(rawCondition, isNight);
    const attrs = weather.attributes || {};

    card.dataset.scene = scene;
    card.dataset.period = isNight ? "night" : "day";
    card.classList.toggle("compact", this._config.compact);

    visual.innerHTML = this._scene(scene, isNight);
    eyebrow.textContent = this._config.name;

    const temperature = this._number(attrs.temperature);
    temp.textContent = temperature ?? "--";
    unit.textContent = this._temperatureUnit(attrs);

    condition.textContent = this._friendlyCondition(scene, isNight);

    if (!this._config.show_details) {
      details.innerHTML = "";
      details.hidden = true;
      return;
    }

    details.hidden = false;
    details.innerHTML = this._detailMarkup(attrs);
  }

  _isNight(condition, sun) {
    if (condition === "clear-night") return true;
    if (condition === "sunny" && sun?.state === "below_horizon") return true;
    return sun?.state === "below_horizon";
  }

  _normalizeScene(condition, isNight) {
    const known = new Set([
      "sunny", "clear-night", "partlycloudy", "cloudy",
      "rainy", "pouring", "lightning", "lightning-rainy",
      "fog", "windy", "windy-variant", "hail",
      "snowy", "snowy-rainy", "exceptional"
    ]);

    if (!known.has(condition)) return "cloudy";
    if (condition === "sunny" && isNight) return "clear-night";
    if (condition === "windy-variant") return "windy";
    return condition;
  }

  _temperatureUnit(attrs) {
    if (attrs.temperature_unit) return attrs.temperature_unit;
    return this._hass?.config?.unit_system?.temperature || "°C";
  }

  _number(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return Math.round(n * 10) / 10;
  }

  _detailMarkup(attrs) {
    const chips = [];

    const feels = this._number(
      attrs.apparent_temperature ??
      attrs.feels_like ??
      attrs.apparentTemperature
    );
    if (feels !== null) {
      chips.push(this._chip("thermometer", "Feels", `${feels}${this._temperatureUnit(attrs)}`));
    }

    const humidity = this._number(attrs.humidity);
    if (humidity !== null) {
      chips.push(this._chip("humidity", "Humidity", `${humidity}%`));
    }

    const wind = this._number(attrs.wind_speed);
    if (wind !== null) {
      const windUnit = attrs.wind_speed_unit || this._hass?.config?.unit_system?.wind_speed || "";
      chips.push(this._chip("wind", "Wind", `${wind} ${windUnit}`.trim()));
    }

    const pressure = this._number(attrs.pressure);
    if (!chips.length && pressure !== null) {
      chips.push(this._chip("pressure", "Pressure", `${pressure} ${attrs.pressure_unit || ""}`.trim()));
    }

    if (!chips.length) {
      return `<span class="detail-empty">Live weather from Home Assistant</span>`;
    }

    return chips.slice(0, 3).join("");
  }

  _chip(icon, label, value) {
    const icons = {
      thermometer: `<path d="M10 3v10.2a4 4 0 1 0 4 0V3a2 2 0 0 0-4 0Z"/><path d="M12 7v8"/>`,
      humidity: `<path d="M12 3s5 5.4 5 9a5 5 0 0 1-10 0c0-3.6 5-9 5-9Z"/><path d="M9.5 13.3c.6 1.2 1.6 1.8 3 1.8"/>`,
      wind: `<path d="M3 8h10.5c2.5 0 2.5-4 0-4-1.2 0-2 .7-2.4 1.5"/><path d="M3 12h14c3 0 3 5 0 5-1.2 0-2.2-.6-2.6-1.5"/><path d="M3 16h7"/>`,
      pressure: `<circle cx="12" cy="12" r="8"/><path d="m12 12 3-3"/><path d="M7 15h10"/>`,
    };
    return `
      <div class="detail-chip">
        <svg viewBox="0 0 24 24" aria-hidden="true">${icons[icon] || ""}</svg>
        <span class="detail-text"><small>${label}</small><strong>${value}</strong></span>
      </div>`;
  }

  _friendlyCondition(scene, isNight) {
    const labels = {
      sunny: "Sunny",
      "clear-night": "Clear night",
      partlycloudy: isNight ? "Partly cloudy night" : "Partly cloudy",
      cloudy: "Cloudy",
      rainy: "Rainy",
      pouring: "Heavy rain",
      lightning: "Thunderstorm",
      "lightning-rainy": "Thunderstorm with rain",
      fog: "Fog",
      windy: "Windy",
      hail: "Hail",
      snowy: "Snowy",
      "snowy-rainy": "Snow and rain",
      exceptional: "Exceptional weather",
      unavailable: "Weather unavailable",
    };
    return labels[scene] || "Weather";
  }

  _scene(scene, isNight) {
    const sun = `
      <g class="sun">
        <g class="sun-rays">
          ${Array.from({ length: 8 }, (_, i) =>
            `<line x1="52" y1="16" x2="52" y2="7" transform="rotate(${i * 45} 52 44)"/>`
          ).join("")}
        </g>
        <circle class="sun-glow" cx="52" cy="44" r="24"/>
        <circle class="sun-core" cx="52" cy="44" r="15"/>
      </g>`;

    const moon = `
      <g class="moon">
        <circle class="moon-glow" cx="55" cy="42" r="25"/>
        <path class="moon-body" d="M68 48c-13 5-25-5-22-19 1.6-7 6.6-12.5 13-15-2.4 4.2-3.2 9-2.1 13.7C58.5 35 63 41.8 68 48Z"/>
      </g>`;

    const stars = `
      <g class="stars">
        <circle cx="28" cy="22" r="1.7"/>
        <circle cx="84" cy="20" r="1.3"/>
        <circle cx="97" cy="36" r="1.6"/>
        <circle cx="23" cy="54" r="1.1"/>
        <circle cx="76" cy="8" r="1.1"/>
      </g>`;

    const cloudBack = `
      <g class="cloud cloud-back">
        <ellipse cx="76" cy="53" rx="22" ry="12"/>
        <circle cx="64" cy="49" r="12"/>
        <circle cx="79" cy="43" r="15"/>
        <circle cx="93" cy="51" r="12"/>
      </g>`;

    const cloudFront = `
      <g class="cloud cloud-front">
        <ellipse cx="94" cy="69" rx="31" ry="15"/>
        <circle cx="73" cy="66" r="15"/>
        <circle cx="94" cy="57" r="20"/>
        <circle cx="117" cy="65" r="16"/>
      </g>`;

    const rain = (heavy = false) => `
      <g class="rain ${heavy ? "rain-heavy" : ""}">
        ${[72, 84, 96, 108, 120].map((x, i) =>
          `<line class="drop d${i + 1}" x1="${x}" y1="82" x2="${x - 5}" y2="${heavy ? 105 : 99}"/>`
        ).join("")}
      </g>`;

    const snow = `
      <g class="snow">
        ${[[74,87],[89,94],[103,86],[117,96],[127,86]].map(([x,y], i) =>
          `<circle class="flake f${i + 1}" cx="${x}" cy="${y}" r="2.2"/>`
        ).join("")}
      </g>`;

    const lightning = `
      <g class="lightning">
        <path d="M98 76h13l-9 12h8l-18 21 6-16h-9Z"/>
      </g>`;

    const fog = `
      <g class="fog">
        <path class="fog-line f1" d="M38 58h82"/>
        <path class="fog-line f2" d="M25 72h96"/>
        <path class="fog-line f3" d="M46 87h78"/>
      </g>`;

    const wind = `
      <g class="wind">
        <path class="wind-line w1" d="M29 50h80c14 0 14-18 1-18-7 0-10 4-11 8"/>
        <path class="wind-line w2" d="M19 68h105c16 0 16 23 0 23-7 0-11-4-12-9"/>
        <path class="wind-line w3" d="M35 85h52"/>
      </g>`;

    const baseStart = `<svg class="weather-svg" viewBox="0 0 160 120" xmlns="http://www.w3.org/2000/svg" role="img">`;
    const baseEnd = `</svg>`;

    let body = "";
    switch (scene) {
      case "sunny":
        body = sun;
        break;
      case "clear-night":
        body = `${stars}${moon}`;
        break;
      case "partlycloudy":
        body = `${isNight ? `${stars}${moon}` : sun}${cloudBack}${cloudFront}`;
        break;
      case "cloudy":
        body = `${isNight ? stars : ""}${cloudBack}${cloudFront}`;
        break;
      case "rainy":
        body = `${isNight ? stars : ""}${cloudBack}${cloudFront}${rain(false)}`;
        break;
      case "pouring":
        body = `${cloudBack}${cloudFront}${rain(true)}`;
        break;
      case "lightning":
        body = `${cloudBack}${cloudFront}${lightning}`;
        break;
      case "lightning-rainy":
        body = `${cloudBack}${cloudFront}${rain(true)}${lightning}`;
        break;
      case "fog":
        body = `${isNight ? `${stars}${moon}` : ""}${fog}`;
        break;
      case "windy":
        body = `${isNight ? stars : ""}${wind}`;
        break;
      case "hail":
        body = `${cloudBack}${cloudFront}${snow}`;
        break;
      case "snowy":
        body = `${cloudBack}${cloudFront}${snow}`;
        break;
      case "snowy-rainy":
        body = `${cloudBack}${cloudFront}${rain(false)}${snow}`;
        break;
      case "exceptional":
      default:
        body = `${cloudBack}<g class="exception"><path d="M80 38 56 91h48L80 38Z"/><line x1="80" y1="56" x2="80" y2="73"/><circle cx="80" cy="82" r="2"/></g>`;
        break;
    }

    return `${baseStart}${body}${baseEnd}`;
  }

  _styles() {
    return `
      :host {
        display: block;
        min-width: 0;
        font-family: var(--mws-font-body, "Nunito Sans", system-ui, sans-serif);
        --weather-gold: var(--mws-brand-gold, #e0b45b);
        --weather-sky: var(--mws-status-info, #7bbcea);
        --weather-green: var(--mws-status-success, #8ebb8b);
        --weather-warning: var(--mws-status-warning, #e0b45b);
        --weather-danger: var(--mws-status-danger, #e27e86);
        --weather-cloud-front: color-mix(in srgb, var(--mws-text-primary, #edf2f7) 78%, #7d8998);
        --weather-cloud-back: color-mix(in srgb, var(--mws-text-secondary, #a7b0bd) 66%, #536171);
      }

      ha-card.mws-weather {
        position: relative;
        overflow: hidden;
        min-height: 190px;
        height: 190px;
        border-radius: var(--mws-radius-2xl, 26px);
        border: 1px solid var(--mws-border-default, rgba(255,255,255,.13));
        background:
          radial-gradient(circle at 82% 10%, color-mix(in srgb, var(--weather-sky) 12%, transparent), transparent 42%),
          var(--mws-surface-card, #151b22);
        box-shadow: var(--mws-shadow-xs, 0 1px 2px rgba(0,0,0,.18));
        color: var(--mws-text-primary, #edf2f7);
        cursor: pointer;
        outline: none;
        transition:
          transform var(--mws-motion-base, 190ms) var(--mws-motion-ease, ease),
          box-shadow var(--mws-motion-base, 190ms) ease,
          border-color var(--mws-motion-base, 190ms) ease;
      }

      ha-card.mws-weather:focus-visible {
        box-shadow:
          0 0 0 3px color-mix(in srgb, var(--mws-brand-primary, #df9399) 28%, transparent),
          var(--mws-shadow-md, 0 14px 36px rgba(0,0,0,.25));
      }

      ha-card[data-period="night"] {
        background:
          radial-gradient(circle at 18% 10%, rgba(101,132,205,.15), transparent 38%),
          radial-gradient(circle at 88% 92%, rgba(55,87,150,.12), transparent 40%),
          var(--mws-surface-card, #151b22);
      }

      ha-card[data-scene="sunny"] {
        background:
          radial-gradient(circle at 25% 16%, color-mix(in srgb, var(--weather-gold) 18%, transparent), transparent 36%),
          var(--mws-surface-card, #151b22);
      }

      ha-card[data-scene="rainy"],
      ha-card[data-scene="pouring"] {
        background:
          radial-gradient(circle at 30% 0%, color-mix(in srgb, var(--weather-sky) 14%, transparent), transparent 40%),
          linear-gradient(145deg, color-mix(in srgb, #263849 26%, var(--mws-surface-card, #151b22)), var(--mws-surface-card, #151b22));
      }

      ha-card[data-scene="lightning"],
      ha-card[data-scene="lightning-rainy"] {
        background:
          radial-gradient(circle at 28% 12%, color-mix(in srgb, var(--weather-warning) 13%, transparent), transparent 35%),
          var(--mws-surface-card, #151b22);
      }

      .ambient {
        position: absolute;
        width: 180px;
        height: 180px;
        left: -45px;
        top: -70px;
        border-radius: 50%;
        background: color-mix(in srgb, var(--weather-sky) 7%, transparent);
        filter: blur(2px);
        pointer-events: none;
      }

      .content {
        position: relative;
        z-index: 1;
        height: 100%;
        box-sizing: border-box;
        padding: 19px 20px;
        display: grid;
        grid-template-columns: minmax(128px, 42%) minmax(0, 1fr);
        align-items: center;
        gap: 12px;
      }

      .visual {
        min-width: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        height: 142px;
      }

      .weather-svg {
        width: min(165px, 100%);
        height: 125px;
        overflow: visible;
        filter: drop-shadow(0 9px 16px rgba(0,0,0,.18));
      }

      .info {
        min-width: 0;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }

      .eyebrow {
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 12px;
        line-height: 1.2;
        font-weight: 800;
        letter-spacing: .045em;
        color: var(--mws-text-secondary, #a7b0bd);
        margin-bottom: 5px;
      }

      .temperature-row {
        display: flex;
        align-items: flex-start;
        gap: 4px;
        margin-bottom: 2px;
      }

      .temperature {
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 32px;
        line-height: 1;
        font-weight: 800;
        letter-spacing: -.035em;
      }

      .unit {
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 13px;
        font-weight: 700;
        color: var(--mws-text-secondary, #a7b0bd);
        margin-top: 4px;
      }

      .condition {
        font-size: 12px;
        line-height: 1.35;
        font-weight: 700;
        color: var(--mws-text-secondary, #a7b0bd);
        margin-bottom: 12px;
      }

      .details {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }

      .detail-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
        padding: 6px 7px;
        border-radius: 10px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        background: color-mix(in srgb, var(--mws-surface-sunken, #0f141a) 72%, transparent);
      }

      .detail-chip svg {
        width: 14px;
        height: 14px;
        flex: 0 0 14px;
        fill: none;
        stroke: var(--weather-sky);
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .detail-text {
        display: flex;
        flex-direction: column;
        line-height: 1.05;
      }

      .detail-text small {
        font-size: 8px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: .055em;
        color: var(--mws-text-muted, #788392);
      }

      .detail-text strong {
        margin-top: 3px;
        font-size: 10px;
        white-space: nowrap;
        color: var(--mws-text-primary, #edf2f7);
      }

      .detail-empty {
        font-size: 10px;
        color: var(--mws-text-muted, #788392);
      }

      /* SVG artwork ------------------------------------------------------ */
      .sun-rays line {
        stroke: var(--weather-gold);
        stroke-width: 3;
        stroke-linecap: round;
        opacity: .92;
      }

      .sun-rays {
        transform-origin: 52px 44px;
        animation: mws-weather-spin 18s linear infinite;
      }

      .sun-glow {
        fill: color-mix(in srgb, var(--weather-gold) 16%, transparent);
        animation: mws-weather-glow 3.8s ease-in-out infinite;
      }

      .sun-core {
        fill: var(--weather-gold);
        filter: drop-shadow(0 0 8px color-mix(in srgb, var(--weather-gold) 44%, transparent));
      }

      .moon-glow {
        fill: rgba(150,174,229,.09);
        animation: mws-weather-glow 4.8s ease-in-out infinite;
      }

      .moon-body {
        fill: #c8d7f3;
        filter: drop-shadow(0 0 8px rgba(155,184,237,.26));
      }

      .stars circle {
        fill: #d9e5ff;
        opacity: .65;
        animation: mws-weather-twinkle 3.2s ease-in-out infinite alternate;
      }

      .stars circle:nth-child(2n) { animation-delay: -1.5s; }
      .stars circle:nth-child(3n) { animation-delay: -.8s; }

      .cloud {
        filter: drop-shadow(0 7px 9px rgba(0,0,0,.14));
      }

      .cloud-back {
        fill: var(--weather-cloud-back);
        opacity: .78;
        animation: mws-weather-cloud-back 8s ease-in-out infinite alternate;
      }

      .cloud-front {
        fill: var(--weather-cloud-front);
        animation: mws-weather-cloud-front 6.5s ease-in-out infinite alternate;
      }

      .rain line {
        stroke: var(--weather-sky);
        stroke-width: 3;
        stroke-linecap: round;
        opacity: .85;
        animation: mws-weather-rain 1.15s linear infinite;
      }

      .rain-heavy line {
        stroke-width: 3.3;
        animation-duration: .78s;
      }

      .rain .d2 { animation-delay: -.25s; }
      .rain .d3 { animation-delay: -.52s; }
      .rain .d4 { animation-delay: -.15s; }
      .rain .d5 { animation-delay: -.66s; }

      .snow circle {
        fill: #d9e9f7;
        opacity: .9;
        animation: mws-weather-snow 2.6s ease-in-out infinite;
      }

      .snow .f2 { animation-delay: -.7s; }
      .snow .f3 { animation-delay: -1.2s; }
      .snow .f4 { animation-delay: -.25s; }
      .snow .f5 { animation-delay: -1.8s; }

      .lightning {
        fill: var(--weather-warning);
        filter: drop-shadow(0 0 9px color-mix(in srgb, var(--weather-warning) 55%, transparent));
        animation: mws-weather-lightning 4.8s steps(1,end) infinite;
      }

      .fog-line {
        fill: none;
        stroke: color-mix(in srgb, var(--weather-cloud-front) 82%, transparent);
        stroke-width: 7;
        stroke-linecap: round;
        opacity: .72;
      }

      .fog .f1 { animation: mws-weather-fog 7s ease-in-out infinite alternate; }
      .fog .f2 { animation: mws-weather-fog 8.4s ease-in-out -2s infinite alternate-reverse; }
      .fog .f3 { animation: mws-weather-fog 6.6s ease-in-out -1s infinite alternate; }

      .wind-line {
        fill: none;
        stroke: var(--weather-sky);
        stroke-width: 4;
        stroke-linecap: round;
        opacity: .78;
        stroke-dasharray: 150;
        stroke-dashoffset: 150;
        animation: mws-weather-wind 3.2s ease-in-out infinite;
      }

      .wind .w2 { animation-delay: -.9s; }
      .wind .w3 { animation-delay: -1.7s; }

      .exception path {
        fill: color-mix(in srgb, var(--weather-danger) 18%, transparent);
        stroke: var(--weather-danger);
        stroke-width: 2;
      }
      .exception line {
        stroke: var(--weather-danger);
        stroke-width: 3;
        stroke-linecap: round;
      }
      .exception circle { fill: var(--weather-danger); }

      @keyframes mws-weather-spin {
        to { transform: rotate(360deg); }
      }

      @keyframes mws-weather-glow {
        0%, 100% { opacity: .58; transform: scale(.94); transform-origin: center; }
        50% { opacity: 1; transform: scale(1.08); transform-origin: center; }
      }

      @keyframes mws-weather-twinkle {
        from { opacity: .28; }
        to { opacity: .95; }
      }

      @keyframes mws-weather-cloud-back {
        from { transform: translateX(-4px) translateY(1px); }
        to { transform: translateX(6px) translateY(-1px); }
      }

      @keyframes mws-weather-cloud-front {
        from { transform: translateX(4px); }
        to { transform: translateX(-5px); }
      }

      @keyframes mws-weather-rain {
        0% { transform: translateY(-4px); opacity: 0; }
        18% { opacity: .9; }
        80% { opacity: .9; }
        100% { transform: translateY(11px); opacity: 0; }
      }

      @keyframes mws-weather-snow {
        0% { transform: translate(0,-4px) rotate(0); opacity: 0; }
        25% { opacity: .95; }
        100% { transform: translate(7px,15px) rotate(90deg); opacity: 0; }
      }

      @keyframes mws-weather-lightning {
        0%, 82%, 86%, 100% { opacity: 0; }
        83%, 85% { opacity: 1; }
      }

      @keyframes mws-weather-fog {
        from { transform: translateX(-8px); opacity: .5; }
        to { transform: translateX(9px); opacity: .86; }
      }

      @keyframes mws-weather-wind {
        0% { stroke-dashoffset: 150; opacity: 0; }
        35% { opacity: .85; }
        75% { stroke-dashoffset: 0; opacity: .8; }
        100% { stroke-dashoffset: -150; opacity: 0; }
      }

      @media (hover: hover) and (pointer: fine) {
        ha-card.mws-weather:hover {
          transform: translateY(var(--mws-motion-hover-y, -2px));
          box-shadow: var(--mws-motion-hover-shadow, 0 10px 28px rgba(0,0,0,.24));
          border-color: color-mix(in srgb, var(--weather-sky) 30%, var(--mws-border-default, rgba(255,255,255,.13)));
        }
      }

      @media (max-width: 760px) {
        ha-card.mws-weather {
          min-height: 178px;
          height: auto;
        }

        .content {
          padding: 16px;
          grid-template-columns: 125px minmax(0,1fr);
        }

        .temperature { font-size: 29px; }
        .visual { height: 132px; }
      }

      ha-card.mws-weather.compact {
        min-height: 132px;
        height: 132px;
      }

      ha-card.mws-weather.compact .content {
        grid-template-columns: 105px minmax(0,1fr);
        padding: 12px 15px;
      }

      ha-card.mws-weather.compact .visual { height: 104px; }
      ha-card.mws-weather.compact .weather-svg { height: 100px; }
      ha-card.mws-weather.compact .temperature { font-size: 27px; }
      ha-card.mws-weather.compact .details { display: none; }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: .001ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: .001ms !important;
          scroll-behavior: auto !important;
        }

        ha-card.mws-weather:hover {
          transform: none !important;
        }
      }
    `;
  }
}

if (!customElements.get("mws-weather-card")) {
  customElements.define("mws-weather-card", MwsWeatherCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "mws-weather-card",
  name: "MWS Animated Weather Card",
  description: "Animated MWS weather card with day/night awareness.",
  preview: true,
});

console.info(
  `%c MWS WEATHER CARD %c v${MwsWeatherCard.version} `,
  "background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
  "background:#E0B45B;color:#111;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
