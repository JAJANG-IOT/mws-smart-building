/*
 * MWS Weather Details Module
 * Version: 1.0.0
 *
 * Lazy-loaded detail dialog for MWS Animated Weather Card.
 * Uses Home Assistant's weather/subscribe_forecast WebSocket API.
 *
 * This file is NOT registered as a Lovelace resource.
 * It is dynamically imported by mws-weather-card.js only when needed.
 */

const MWS_WEATHER_DETAILS_VERSION = "1.0.0";

const FORECAST_FEATURES = {
  daily: 1,
  hourly: 2,
  twice_daily: 4,
};

const FORECAST_ORDER = ["daily", "twice_daily", "hourly"];

function supportsForecast(stateObj, type) {
  const features = Number(stateObj?.attributes?.supported_features || 0);
  return Boolean(features & FORECAST_FEATURES[type]);
}

function numberOrNull(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function round1(value) {
  const n = numberOrNull(value);
  return n === null ? null : Math.round(n * 10) / 10;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function cardinalDirection(value) {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "string" && !Number.isFinite(Number(value))) {
    return value.toUpperCase();
  }

  const degree = Number(value);
  if (!Number.isFinite(degree)) return String(value);

  const directions = [
    "N","NNE","NE","ENE","E","ESE","SE","SSE",
    "S","SSW","SW","WSW","W","WNW","NW","NNW"
  ];
  return directions[Math.round(((degree % 360) + 360) % 360 / 22.5) % 16];
}

function localeFromHass(hass) {
  return hass?.locale?.language || navigator.language || "en";
}

function formatDate(hass, iso, options) {
  try {
    return new Intl.DateTimeFormat(localeFromHass(hass), options).format(new Date(iso));
  } catch {
    return iso || "";
  }
}

function formatTime(hass, iso) {
  return formatDate(hass, iso, {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

function formatShortDay(hass, iso) {
  return formatDate(hass, iso, { weekday: "short" });
}

function formatLongDay(hass, iso) {
  return formatDate(hass, iso, { weekday: "long", day: "numeric", month: "short" });
}

function formatAttribute(hass, stateObj, attribute, value, fallbackUnit = "") {
  if (value === null || value === undefined || value === "") return null;

  try {
    if (typeof hass?.formatEntityAttributeValue === "function") {
      return hass.formatEntityAttributeValue(stateObj, attribute, value);
    }
  } catch {
    // Fall through to local formatting.
  }

  const n = round1(value);
  if (n === null) return String(value);
  return `${n}${fallbackUnit ? ` ${fallbackUnit}` : ""}`;
}

function tempUnit(hass, stateObj) {
  return (
    stateObj?.attributes?.temperature_unit ||
    hass?.config?.unit_system?.temperature ||
    "°C"
  );
}

function windUnit(hass, stateObj) {
  return (
    stateObj?.attributes?.wind_speed_unit ||
    hass?.config?.unit_system?.wind_speed ||
    ""
  );
}

function pressureUnit(stateObj) {
  return stateObj?.attributes?.pressure_unit || "hPa";
}

function visibilityUnit(hass, stateObj) {
  return (
    stateObj?.attributes?.visibility_unit ||
    hass?.config?.unit_system?.length ||
    "km"
  );
}

function precipitationUnit(stateObj) {
  return stateObj?.attributes?.precipitation_unit || "mm";
}

function conditionLabel(condition) {
  const labels = {
    "clear-night": "Clear night",
    cloudy: "Cloudy",
    exceptional: "Exceptional weather",
    fog: "Fog",
    hail: "Hail",
    lightning: "Thunderstorm",
    "lightning-rainy": "Thunderstorm with rain",
    partlycloudy: "Partly cloudy",
    pouring: "Heavy rain",
    rainy: "Rainy",
    snowy: "Snowy",
    "snowy-rainy": "Snow and rain",
    sunny: "Sunny",
    windy: "Windy",
    "windy-variant": "Windy and cloudy",
  };
  return labels[String(condition || "").toLowerCase()] || "Weather";
}

function conditionIconSvg(condition, isNight = false, size = "large") {
  const c = String(condition || "cloudy").toLowerCase();
  const night = c === "clear-night" || isNight;
  const cls = size === "mini" ? "mini-scene" : "hero-scene";

  const sun = `
    <g class="sun">
      <g class="sun-rays">
        ${Array.from({ length: 8 }, (_, i) =>
          `<line x1="47" y1="13" x2="47" y2="5" transform="rotate(${i * 45} 47 40)"/>`
        ).join("")}
      </g>
      <circle class="sun-glow" cx="47" cy="40" r="21"/>
      <circle class="sun-core" cx="47" cy="40" r="13"/>
    </g>`;

  const moon = `
    <g class="moon">
      <circle class="moon-glow" cx="49" cy="38" r="23"/>
      <path class="moon-body" d="M61 43c-12 5-23-4-20-17 1-6.5 5.8-11.5 12-14-2.3 4-3 8.5-2 12.5 1.4 6.9 5.3 13 10 18.5Z"/>
    </g>`;

  const stars = `
    <g class="stars">
      <circle cx="24" cy="20" r="1.5"/>
      <circle cx="76" cy="16" r="1.2"/>
      <circle cx="90" cy="31" r="1.4"/>
      <circle cx="22" cy="51" r="1"/>
    </g>`;

  const cloudBack = `
    <g class="cloud cloud-back">
      <ellipse cx="69" cy="53" rx="20" ry="11"/>
      <circle cx="58" cy="49" r="10"/>
      <circle cx="72" cy="44" r="13"/>
      <circle cx="85" cy="51" r="10"/>
    </g>`;

  const cloudFront = `
    <g class="cloud cloud-front">
      <ellipse cx="86" cy="68" rx="29" ry="14"/>
      <circle cx="67" cy="65" r="14"/>
      <circle cx="86" cy="57" r="18"/>
      <circle cx="107" cy="64" r="15"/>
    </g>`;

  const rain = `
    <g class="rain">
      ${[66,78,90,102,114].map((x, i) =>
        `<line class="drop d${i + 1}" x1="${x}" y1="80" x2="${x - 4}" y2="98"/>`
      ).join("")}
    </g>`;

  const lightning = `
    <g class="lightning">
      <path d="M91 75h12l-8 11h7L86 104l6-14h-8Z"/>
    </g>`;

  const fog = `
    <g class="fog">
      <path class="fog-line f1" d="M31 54h78"/>
      <path class="fog-line f2" d="M20 68h93"/>
      <path class="fog-line f3" d="M42 83h74"/>
    </g>`;

  const snow = `
    <g class="snow">
      ${[[67,84],[81,91],[95,84],[108,93],[119,84]].map(([x,y], i) =>
        `<circle class="flake f${i + 1}" cx="${x}" cy="${y}" r="2"/>`
      ).join("")}
    </g>`;

  const wind = `
    <g class="wind">
      <path class="wind-line w1" d="M24 46h75c13 0 13-17 1-17-6 0-9 4-10 7"/>
      <path class="wind-line w2" d="M17 65h99c15 0 15 21 0 21-6 0-10-3-11-8"/>
      <path class="wind-line w3" d="M30 82h49"/>
    </g>`;

  let body = "";
  switch (c) {
    case "sunny":
      body = night ? `${stars}${moon}` : sun;
      break;
    case "clear-night":
      body = `${stars}${moon}`;
      break;
    case "partlycloudy":
      body = `${night ? `${stars}${moon}` : sun}${cloudBack}${cloudFront}`;
      break;
    case "rainy":
      body = `${cloudBack}${cloudFront}${rain}`;
      break;
    case "pouring":
      body = `${cloudBack}${cloudFront}${rain}`;
      break;
    case "lightning":
      body = `${cloudBack}${cloudFront}${lightning}`;
      break;
    case "lightning-rainy":
      body = `${cloudBack}${cloudFront}${rain}${lightning}`;
      break;
    case "fog":
      body = `${night ? `${stars}${moon}` : ""}${fog}`;
      break;
    case "windy":
    case "windy-variant":
      body = wind;
      break;
    case "hail":
    case "snowy":
      body = `${cloudBack}${cloudFront}${snow}`;
      break;
    case "snowy-rainy":
      body = `${cloudBack}${cloudFront}${rain}${snow}`;
      break;
    case "cloudy":
    default:
      body = `${night ? stars : ""}${cloudBack}${cloudFront}`;
      break;
  }

  return `<svg class="${cls}" viewBox="0 0 140 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;
}

class MwsWeatherDetailsDialog extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._currentEntity = null;
    this._forecastEntity = null;
    this._sunEntity = "sun.sun";
    this._name = "Building Weather";
    this._activeTab = null;
    this._forecastData = {
      daily: null,
      twice_daily: null,
      hourly: null,
    };
    this._unsubs = [];
    this._open = false;
    this._tabSwitching = false;
    this._tabSwitchTimer = null;
    this._previousOverflow = "";
    this._escapeHandler = (ev) => {
      if (ev.key === "Escape") this.close();
    };
  }

  async open(options) {
    this._hass = options.hass;
    this._currentEntity = options.currentEntity || options.entity;
    this._forecastEntity = options.forecastEntity || options.entity;
    this._sunEntity = options.sunEntity || "sun.sun";
    this._name = options.name || "Building Weather";

    if (!this.isConnected) document.body.appendChild(this);

    this._open = true;
    this._previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", this._escapeHandler);

    this._render();
    await this._subscribeForecasts();
  }

  close() {
    if (!this._open) return;
    this._open = false;

    for (const pending of this._unsubs.splice(0)) {
      Promise.resolve(pending)
        .then((unsub) => typeof unsub === "function" && unsub())
        .catch(() => {});
    }

    if (this._tabSwitchTimer) {
      clearTimeout(this._tabSwitchTimer);
      this._tabSwitchTimer = null;
    }
    this._tabSwitching = false;

    window.removeEventListener("keydown", this._escapeHandler);
    document.body.style.overflow = this._previousOverflow || "";

    this.remove();
  }

  disconnectedCallback() {
    if (this._open) {
      for (const pending of this._unsubs.splice(0)) {
        Promise.resolve(pending)
          .then((unsub) => typeof unsub === "function" && unsub())
          .catch(() => {});
      }
      if (this._tabSwitchTimer) {
        clearTimeout(this._tabSwitchTimer);
        this._tabSwitchTimer = null;
      }
      this._tabSwitching = false;

      window.removeEventListener("keydown", this._escapeHandler);
      document.body.style.overflow = this._previousOverflow || "";
      this._open = false;
    }
  }

  async _subscribeForecasts() {
    const forecastState = this._hass?.states?.[this._forecastEntity];
    if (!forecastState || !this._hass?.connection?.subscribeMessage) {
      this._render();
      return;
    }

    const supported = FORECAST_ORDER.filter((type) => supportsForecast(forecastState, type));
    if (!supported.length) {
      this._activeTab = null;
      this._render();
      return;
    }

    if (!this._activeTab || !supported.includes(this._activeTab)) {
      this._activeTab = supported[0];
    }

    this._render();

    for (const type of supported) {
      try {
        const unsub = this._hass.connection.subscribeMessage(
          (event) => {
            this._forecastData[type] = Array.isArray(event?.forecast)
              ? event.forecast
              : [];

            // Keep the dialog shell stable. Only refresh the visible forecast
            // panel if this forecast type is currently selected.
            if (this._activeTab === type && this.shadowRoot?.querySelector(".forecast-panel")) {
              this._updateForecastPanel(type, false);
            } else if (!this.shadowRoot?.querySelector(".forecast-panel")) {
              this._render();
            }
          },
          {
            type: "weather/subscribe_forecast",
            forecast_type: type,
            entity_id: this._forecastEntity,
          }
        );
        this._unsubs.push(unsub);
      } catch (err) {
        console.warn(`[MWS Weather Details] Forecast subscription failed for ${type}`, err);
      }
    }
  }

  _currentState() {
    return (
      this._hass?.states?.[this._forecastEntity] ||
      this._hass?.states?.[this._currentEntity]
    );
  }

  _visualState() {
    return (
      this._hass?.states?.[this._currentEntity] ||
      this._currentState()
    );
  }

  _isNight(condition) {
    if (condition === "clear-night") return true;
    return this._hass?.states?.[this._sunEntity]?.state === "below_horizon";
  }

  _dailyHighLow() {
    const daily = this._forecastData.daily;
    if (!Array.isArray(daily) || !daily.length) return null;

    const item = daily[0];
    const hi = round1(item.temperature);
    const lo = round1(item.templow);
    if (hi === null && lo === null) return null;

    const stateObj = this._currentState();
    const unit = tempUnit(this._hass, stateObj);
    return {
      hi: hi === null ? null : `${hi}${unit}`,
      lo: lo === null ? null : `${lo}${unit}`,
    };
  }

  _detailItems(stateObj) {
    const attrs = stateObj?.attributes || {};
    const items = [];

    const add = (icon, label, value) => {
      if (value === null || value === undefined || value === "") return;
      items.push({ icon, label, value });
    };

    add(
      "pressure",
      "Air pressure",
      formatAttribute(this._hass, stateObj, "pressure", attrs.pressure, pressureUnit(stateObj))
    );

    add(
      "humidity",
      "Humidity",
      formatAttribute(this._hass, stateObj, "humidity", attrs.humidity, "%")
    );

    const windSpeed = formatAttribute(
      this._hass,
      stateObj,
      "wind_speed",
      attrs.wind_speed,
      windUnit(this._hass, stateObj)
    );
    if (windSpeed) {
      const dir = cardinalDirection(attrs.wind_bearing);
      add("wind", "Wind speed", dir ? `${windSpeed} (${dir})` : windSpeed);
    }

    add(
      "visibility",
      "Visibility",
      formatAttribute(
        this._hass,
        stateObj,
        "visibility",
        attrs.visibility,
        visibilityUnit(this._hass, stateObj)
      )
    );

    add(
      "feels",
      "Feels like",
      formatAttribute(
        this._hass,
        stateObj,
        "apparent_temperature",
        attrs.apparent_temperature,
        tempUnit(this._hass, stateObj)
      )
    );

    add(
      "cloud",
      "Cloud coverage",
      formatAttribute(this._hass, stateObj, "cloud_coverage", attrs.cloud_coverage, "%")
    );

    add(
      "dew",
      "Dew point",
      formatAttribute(
        this._hass,
        stateObj,
        "dew_point",
        attrs.dew_point,
        tempUnit(this._hass, stateObj)
      )
    );

    add(
      "uv",
      "UV index",
      attrs.uv_index === null || attrs.uv_index === undefined
        ? null
        : String(round1(attrs.uv_index))
    );

    add(
      "gust",
      "Wind gust",
      formatAttribute(
        this._hass,
        stateObj,
        "wind_gust_speed",
        attrs.wind_gust_speed,
        windUnit(this._hass, stateObj)
      )
    );

    return items;
  }

  _icon(name) {
    const paths = {
      pressure: `<circle cx="12" cy="12" r="8"/><path d="m12 12 3-3"/><path d="M7 15h10"/>`,
      humidity: `<path d="M12 3s5 5.4 5 9a5 5 0 0 1-10 0c0-3.6 5-9 5-9Z"/><path d="M9.5 13.3c.6 1.2 1.6 1.8 3 1.8"/>`,
      wind: `<path d="M3 8h10.5c2.5 0 2.5-4 0-4-1.2 0-2 .7-2.4 1.5"/><path d="M3 12h14c3 0 3 5 0 5-1.2 0-2.2-.6-2.6-1.5"/><path d="M3 16h7"/>`,
      visibility: `<path d="M2.5 12s3.4-5 9.5-5 9.5 5 9.5 5-3.4 5-9.5 5-9.5-5-9.5-5Z"/><circle cx="12" cy="12" r="2.6"/>`,
      feels: `<path d="M10 3v10.2a4 4 0 1 0 4 0V3a2 2 0 0 0-4 0Z"/><path d="M12 7v8"/>`,
      cloud: `<path d="M7 17h10a4 4 0 0 0 .6-8A6 6 0 0 0 6.2 10.3 3.5 3.5 0 0 0 7 17Z"/>`,
      dew: `<path d="M12 4s4 4.2 4 7a4 4 0 0 1-8 0c0-2.8 4-7 4-7Z"/><path d="M5 19h14"/>`,
      uv: `<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>`,
      gust: `<path d="M3 7h12c3 0 3-4 0-4-1 0-1.8.4-2.2 1.2"/><path d="M3 12h16"/><path d="M3 17h10c3 0 3 4 0 4-1 0-1.8-.4-2.2-1.2"/>`,
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${paths[name] || ""}</svg>`;
  }

  _forecastLabel(type, item) {
    if (type === "hourly") return formatTime(this._hass, item.datetime);
    if (type === "twice_daily") {
      const day = formatShortDay(this._hass, item.datetime);
      return `${day} ${item.is_daytime === false ? "Night" : "Day"}`;
    }
    return formatShortDay(this._hass, item.datetime);
  }

  _forecastItems(type) {
    const data = this._forecastData[type];
    if (data === null) {
      return `<div class="forecast-loading">
        <span class="spinner"></span>
        <span>Loading ${type.replace("_", " ")} forecast…</span>
      </div>`;
    }

    if (!Array.isArray(data) || !data.length) {
      return `<div class="forecast-empty">No ${type.replace("_", " ")} forecast is available.</div>`;
    }

    const stateObj = this._currentState();
    const unit = tempUnit(this._hass, stateObj);
    const precipUnit = precipitationUnit(stateObj);

    const maxItems = type === "hourly" ? 24 : type === "twice_daily" ? 14 : 10;

    return `
      <div class="forecast-strip">
        ${data.slice(0, maxItems).map((item) => {
          const condition = item.condition || "cloudy";
          const isNight = type === "twice_daily"
            ? item.is_daytime === false
            : condition === "clear-night";

          const t = round1(item.temperature);
          const low = round1(item.templow);
          const pop = round1(item.precipitation_probability);
          const precipitation = round1(item.precipitation);

          return `
            <div class="forecast-card">
              <div class="forecast-day">${escapeHtml(this._forecastLabel(type, item))}</div>
              <div class="forecast-icon">
                ${conditionIconSvg(condition, isNight, "mini")}
              </div>
              <div class="forecast-temp">
                ${t === null ? "—" : `${t}${unit}`}
                ${low === null || type !== "daily" ? "" : `<small>${low}${unit}</small>`}
              </div>
              ${pop === null
                ? (precipitation === null
                    ? ""
                    : `<div class="forecast-rain">${precipitation}${escapeHtml(precipUnit)}</div>`)
                : `<div class="forecast-rain">${pop}%</div>`}
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  _tabMarkup(supported) {
    if (!supported.length) {
      return `<div class="forecast-empty">This weather entity does not advertise forecast support.</div>`;
    }

    const labels = {
      daily: "Daily",
      twice_daily: "Twice daily",
      hourly: "Hourly",
    };

    return `
      <div class="tabs" role="tablist" aria-label="Weather forecast type">
        ${supported.map((type) => `
          <button
            class="tab ${this._activeTab === type ? "active" : ""}"
            type="button"
            data-tab="${type}"
            role="tab"
            aria-selected="${this._activeTab === type ? "true" : "false"}">
            ${labels[type]}
          </button>
        `).join("")}
      </div>
      <div class="forecast-panel">
        ${this._forecastItems(this._activeTab || supported[0])}
      </div>
    `;
  }

  _updateTabButtons(activeType) {
    this.shadowRoot?.querySelectorAll(".tab").forEach((button) => {
      const active = button.dataset.tab === activeType;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", active ? "true" : "false");
      button.tabIndex = active ? 0 : -1;
    });
  }

  _updateForecastPanel(type, animate = true) {
    const panel = this.shadowRoot?.querySelector(".forecast-panel");
    if (!panel || !type) return;

    const applyNewContent = () => {
      this._activeTab = type;
      this._updateTabButtons(type);

      // Only this panel changes. The dialog, hero, metrics, scroll position,
      // backdrop and header remain untouched.
      panel.innerHTML = this._forecastItems(type);
      panel.classList.remove("switch-out");

      if (animate) {
        // Force a new animation frame without rebuilding the component.
        panel.classList.remove("switch-in");
        void panel.offsetWidth;
        panel.classList.add("switch-in");
        panel.addEventListener(
          "animationend",
          () => panel.classList.remove("switch-in"),
          { once: true }
        );
      }

      this._tabSwitching = false;
      this._tabSwitchTimer = null;
    };

    if (!animate) {
      applyNewContent();
      return;
    }

    if (this._tabSwitching || type === this._activeTab) return;

    this._tabSwitching = true;
    panel.classList.remove("switch-in");
    panel.classList.add("switch-out");

    this._tabSwitchTimer = window.setTimeout(applyNewContent, 90);
  }

  _render() {
    if (!this.shadowRoot || !this._hass) return;

    const current = this._currentState();
    const visual = this._visualState();
    const sun = this._hass.states?.[this._sunEntity];
    const attrs = current?.attributes || {};
    const condition = visual?.state || current?.state || "cloudy";
    const isNight = condition === "clear-night" || sun?.state === "below_horizon";
    const temperature = round1(attrs.temperature ?? visual?.attributes?.temperature);
    const unit = tempUnit(this._hass, current || visual);
    const details = this._detailItems(current || visual);
    const highLow = this._dailyHighLow();

    const supported = current
      ? FORECAST_ORDER.filter((type) => supportsForecast(current, type))
      : [];

    if (supported.length && !this._activeTab) this._activeTab = supported[0];

    const nextRising = sun?.attributes?.next_rising;
    const nextSetting = sun?.attributes?.next_setting;

    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>

      <div class="backdrop" data-close="true">
        <section class="dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(this._name)} details">
          <header class="header">
            <div>
              <div class="header-kicker">MWS Weather</div>
              <h2>${escapeHtml(this._name)}</h2>
            </div>
            <button class="close" type="button" aria-label="Close weather details">×</button>
          </header>

          <main class="body">
            <section class="hero">
              <div class="hero-visual">
                ${conditionIconSvg(condition, isNight, "large")}
              </div>
              <div class="hero-info">
                <div class="hero-condition">${escapeHtml(conditionLabel(condition))}</div>
                <div class="hero-temperature">
                  <strong>${temperature === null ? "—" : temperature}</strong>
                  <span>${escapeHtml(unit)}</span>
                </div>
                ${highLow
                  ? `<div class="high-low">
                      ${highLow.hi ? `<span>High ${escapeHtml(highLow.hi)}</span>` : ""}
                      ${highLow.lo ? `<span>Low ${escapeHtml(highLow.lo)}</span>` : ""}
                    </div>`
                  : ""}
                <div class="source">${escapeHtml(current?.attributes?.friendly_name || this._forecastEntity)}</div>
              </div>
            </section>

            <section class="metrics">
              ${details.length
                ? details.map((item) => `
                    <div class="metric">
                      <span class="metric-icon">${this._icon(item.icon)}</span>
                      <span class="metric-copy">
                        <small>${escapeHtml(item.label)}</small>
                        <strong>${escapeHtml(item.value)}</strong>
                      </span>
                    </div>
                  `).join("")
                : `<div class="metric-empty">No additional current weather attributes are available.</div>`}
            </section>

            <section class="forecast-section">
              <div class="section-heading">
                <div>
                  <span>Forecast</span>
                  <small>Live forecast from ${escapeHtml(current?.attributes?.friendly_name || this._forecastEntity)}</small>
                </div>
              </div>
              ${this._tabMarkup(supported)}
            </section>

            <footer class="sun-footer">
              <div>
                <small>Next sunrise</small>
                <strong>${nextRising ? escapeHtml(formatTime(this._hass, nextRising)) : "—"}</strong>
              </div>
              <div class="sun-track" aria-hidden="true">
                <span class="track-line"></span>
                <span class="track-sun">☀</span>
              </div>
              <div>
                <small>Next sunset</small>
                <strong>${nextSetting ? escapeHtml(formatTime(this._hass, nextSetting)) : "—"}</strong>
              </div>
            </footer>
          </main>
        </section>
      </div>
    `;

    this.shadowRoot.querySelector(".close")?.addEventListener("click", () => this.close());

    this.shadowRoot.querySelector(".backdrop")?.addEventListener("click", (ev) => {
      if (ev.target?.dataset?.close === "true") this.close();
    });

    this.shadowRoot.querySelectorAll(".tab").forEach((button) => {
      button.addEventListener("click", () => {
        const nextTab = button.dataset.tab;
        this._updateForecastPanel(nextTab, true);
      });
    });
  }

  _styles() {
    return `
      :host {
        position: fixed;
        inset: 0;
        z-index: 10050;
        display: block;
        font-family: var(--mws-font-body, "Nunito Sans", system-ui, sans-serif);
        color: var(--mws-text-primary, #edf2f7);
      }

      * {
        box-sizing: border-box;
      }

      button {
        font: inherit;
      }

      .backdrop {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: max(22px, env(safe-area-inset-top))
                 max(22px, env(safe-area-inset-right))
                 max(22px, env(safe-area-inset-bottom))
                 max(22px, env(safe-area-inset-left));
        background: rgba(4, 7, 11, .68);
        backdrop-filter: blur(15px) saturate(120%);
        -webkit-backdrop-filter: blur(15px) saturate(120%);
        animation: mws-details-backdrop-in 180ms ease both;
      }

      .dialog {
        width: min(920px, 100%);
        max-height: min(840px, calc(100dvh - 44px));
        display: flex;
        flex-direction: column;
        overflow: hidden;
        border-radius: var(--mws-radius-2xl, 26px);
        border: 1px solid var(--mws-border-strong, rgba(255,255,255,.18));
        background:
          radial-gradient(circle at 8% 0%, rgba(123,188,234,.09), transparent 34%),
          radial-gradient(circle at 92% 5%, rgba(224,180,91,.08), transparent 29%),
          var(--mws-surface-elevated, #19212a);
        box-shadow: var(--mws-shadow-xl, 0 28px 80px rgba(0,0,0,.48));
        animation: mws-details-dialog-in 220ms cubic-bezier(.16,1,.3,1) both;
      }

      .header {
        min-height: 76px;
        padding: 17px 20px 15px 22px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        border-bottom: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        background: color-mix(in srgb, var(--mws-surface-elevated, #19212a) 86%, transparent);
      }

      .header-kicker {
        margin-bottom: 3px;
        font-size: 9px;
        line-height: 1;
        font-weight: 800;
        letter-spacing: .11em;
        text-transform: uppercase;
        color: var(--mws-brand-gold, #e0b45b);
      }

      .header h2 {
        margin: 0;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 20px;
        line-height: 1.2;
        font-weight: 800;
      }

      .close {
        width: 42px;
        height: 42px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.09));
        border-radius: 50%;
        background: var(--mws-surface-sunken, #10161d);
        color: var(--mws-text-secondary, #a7b0bd);
        font-size: 29px;
        line-height: 1;
        cursor: pointer;
        transition: 160ms ease;
      }

      .close:hover,
      .close:focus-visible {
        color: var(--mws-text-primary, #edf2f7);
        border-color: color-mix(in srgb, var(--mws-brand-primary, #df9399) 40%, transparent);
        background: color-mix(in srgb, var(--mws-brand-primary, #df9399) 10%, var(--mws-surface-sunken, #10161d));
        outline: none;
      }

      .body {
        min-height: 0;
        overflow: auto;
        scrollbar-width: thin;
        scrollbar-color: var(--mws-border-strong, rgba(255,255,255,.18)) transparent;
        padding: 20px;
      }

      .hero {
        min-height: 210px;
        display: grid;
        grid-template-columns: minmax(230px, 42%) minmax(0, 1fr);
        align-items: center;
        gap: 24px;
        padding: 20px 22px;
        border: 1px solid var(--mws-border-default, rgba(255,255,255,.13));
        border-radius: var(--mws-radius-xl, 22px);
        background:
          radial-gradient(circle at 18% 12%, rgba(123,188,234,.12), transparent 39%),
          var(--mws-surface-card, #151b22);
      }

      .hero-visual {
        min-width: 0;
        height: 172px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .hero-scene {
        width: min(235px, 100%);
        height: 170px;
        overflow: visible;
        filter: drop-shadow(0 14px 22px rgba(0,0,0,.22));
      }

      .hero-info {
        min-width: 0;
      }

      .hero-condition {
        margin-bottom: 3px;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 15px;
        font-weight: 800;
        color: var(--mws-text-secondary, #a7b0bd);
      }

      .hero-temperature {
        display: flex;
        align-items: flex-start;
        gap: 6px;
      }

      .hero-temperature strong {
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: clamp(48px, 7vw, 68px);
        line-height: .98;
        letter-spacing: -.055em;
        font-weight: 800;
      }

      .hero-temperature span {
        margin-top: 7px;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 16px;
        font-weight: 800;
        color: var(--mws-text-secondary, #a7b0bd);
      }

      .high-low {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 14px;
        margin-top: 10px;
        font-size: 11px;
        font-weight: 800;
        color: var(--mws-text-secondary, #a7b0bd);
      }

      .source {
        margin-top: 11px;
        font-size: 10px;
        font-weight: 700;
        color: var(--mws-text-muted, #788392);
      }

      .metrics {
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 9px;
        margin-top: 13px;
      }

      .metric {
        min-height: 68px;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 11px 12px;
        border-radius: var(--mws-radius-md, 14px);
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        background: var(--mws-surface-card, #151b22);
      }

      .metric-icon {
        width: 33px;
        height: 33px;
        flex: 0 0 33px;
        display: grid;
        place-items: center;
        border-radius: 10px;
        background: color-mix(in srgb, var(--mws-status-info, #7bbcea) 11%, transparent);
      }

      .metric-icon svg {
        width: 18px;
        height: 18px;
        fill: none;
        stroke: var(--mws-status-info, #7bbcea);
        stroke-width: 1.75;
        stroke-linecap: round;
        stroke-linejoin: round;
      }

      .metric-copy {
        min-width: 0;
        display: flex;
        flex-direction: column;
      }

      .metric-copy small {
        font-size: 8px;
        line-height: 1.1;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: .065em;
        color: var(--mws-text-muted, #788392);
      }

      .metric-copy strong {
        margin-top: 5px;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 11px;
        font-weight: 800;
        color: var(--mws-text-primary, #edf2f7);
      }

      .metric-empty {
        grid-column: 1 / -1;
        padding: 14px;
        font-size: 11px;
        color: var(--mws-text-muted, #788392);
      }

      .forecast-section {
        margin-top: 18px;
      }

      .section-heading {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 8px;
      }

      .section-heading span {
        display: block;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 16px;
        font-weight: 800;
      }

      .section-heading small {
        display: block;
        margin-top: 3px;
        font-size: 9px;
        font-weight: 700;
        color: var(--mws-text-muted, #788392);
      }

      .tabs {
        display: flex;
        gap: 3px;
        overflow-x: auto;
        padding: 3px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        border-radius: 13px;
        background: var(--mws-surface-sunken, #10161d);
        scrollbar-width: none;
      }

      .tabs::-webkit-scrollbar {
        display: none;
      }

      .tab {
        min-height: 38px;
        flex: 1 0 auto;
        padding: 0 16px;
        border: 0;
        border-radius: 10px;
        color: var(--mws-text-secondary, #a7b0bd);
        background: transparent;
        font-size: 10px;
        font-weight: 800;
        cursor: pointer;
        transform: translateY(0);
        transition:
          color 180ms ease,
          background 180ms ease,
          box-shadow 180ms ease,
          transform 180ms ease;
      }

      .tab.active {
        color: #11151a;
        background: var(--mws-brand-gold, #e0b45b);
        box-shadow: 0 5px 15px rgba(0,0,0,.18);
        transform: translateY(-1px);
      }

      .tab:not(.active):hover {
        color: var(--mws-text-primary, #edf2f7);
        background: rgba(255,255,255,.045);
      }

      .forecast-panel {
        min-height: 176px;
        margin-top: 8px;
        padding: 10px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        border-radius: var(--mws-radius-lg, 18px);
        background: var(--mws-surface-card, #151b22);
        transform: translateX(0);
        opacity: 1;
        will-change: transform, opacity;
      }

      .forecast-panel.switch-out {
        pointer-events: none;
        animation: mws-forecast-panel-out 90ms ease-out both;
      }

      .forecast-panel.switch-in {
        animation: mws-forecast-panel-in 180ms cubic-bezier(.16,1,.3,1) both;
      }

      .forecast-strip {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding: 2px 1px 8px;
        scroll-snap-type: x proximity;
        overscroll-behavior-x: contain;
        scrollbar-width: thin;
        scrollbar-color: var(--mws-border-strong, rgba(255,255,255,.18)) transparent;
      }

      .forecast-card {
        width: 103px;
        min-width: 103px;
        min-height: 145px;
        scroll-snap-align: start;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 10px 7px 8px;
        border-radius: 14px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.075));
        background: color-mix(in srgb, var(--mws-surface-sunken, #10161d) 72%, transparent);
      }

      .forecast-day {
        min-height: 18px;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: 9px;
        font-weight: 800;
        color: var(--mws-text-secondary, #a7b0bd);
      }

      .forecast-icon {
        height: 68px;
        width: 82px;
        display: grid;
        place-items: center;
      }

      .mini-scene {
        width: 78px;
        height: 65px;
        overflow: visible;
      }

      .forecast-temp {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 13px;
        font-weight: 800;
      }

      .forecast-temp small {
        font-size: 9px;
        font-weight: 700;
        color: var(--mws-text-secondary, #a7b0bd);
      }

      .forecast-rain {
        margin-top: 5px;
        padding: 3px 6px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--mws-status-info, #7bbcea) 10%, transparent);
        color: var(--mws-status-info, #7bbcea);
        font-size: 8px;
        font-weight: 800;
      }

      .forecast-loading,
      .forecast-empty {
        min-height: 150px;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 9px;
        text-align: center;
        font-size: 10px;
        font-weight: 700;
        color: var(--mws-text-muted, #788392);
      }

      .spinner {
        width: 17px;
        height: 17px;
        border-radius: 50%;
        border: 2px solid var(--mws-border-strong, rgba(255,255,255,.17));
        border-top-color: var(--mws-brand-gold, #e0b45b);
        animation: mws-details-spin 800ms linear infinite;
      }

      .sun-footer {
        min-height: 70px;
        margin-top: 13px;
        display: grid;
        grid-template-columns: auto 1fr auto;
        align-items: center;
        gap: 13px;
        padding: 10px 13px;
        border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.08));
        border-radius: var(--mws-radius-lg, 18px);
        background: var(--mws-surface-card, #151b22);
      }

      .sun-footer > div:first-child,
      .sun-footer > div:last-child {
        display: flex;
        flex-direction: column;
      }

      .sun-footer > div:last-child {
        text-align: right;
      }

      .sun-footer small {
        font-size: 8px;
        text-transform: uppercase;
        letter-spacing: .06em;
        font-weight: 800;
        color: var(--mws-text-muted, #788392);
      }

      .sun-footer strong {
        margin-top: 4px;
        font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
        font-size: 12px;
        font-weight: 800;
      }

      .sun-track {
        position: relative;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .track-line {
        position: absolute;
        left: 0;
        right: 0;
        height: 1px;
        background: linear-gradient(90deg, transparent, var(--mws-brand-gold, #e0b45b), transparent);
        opacity: .42;
      }

      .track-sun {
        position: relative;
        z-index: 1;
        display: grid;
        place-items: center;
        width: 29px;
        height: 29px;
        border-radius: 50%;
        color: var(--mws-brand-gold, #e0b45b);
        background: var(--mws-surface-card, #151b22);
        filter: drop-shadow(0 0 7px color-mix(in srgb, var(--mws-brand-gold, #e0b45b) 35%, transparent));
      }

      /* Weather SVG animation */
      .sun-rays line {
        stroke: var(--mws-brand-gold, #e0b45b);
        stroke-width: 3;
        stroke-linecap: round;
      }

      .sun-rays {
        transform-origin: 47px 40px;
        animation: mws-weather-spin 18s linear infinite;
      }

      .sun-glow {
        fill: color-mix(in srgb, var(--mws-brand-gold, #e0b45b) 14%, transparent);
        animation: mws-weather-glow 4s ease-in-out infinite;
      }

      .sun-core {
        fill: var(--mws-brand-gold, #e0b45b);
        filter: drop-shadow(0 0 8px color-mix(in srgb, var(--mws-brand-gold, #e0b45b) 45%, transparent));
      }

      .moon-glow {
        fill: rgba(150,174,229,.09);
        animation: mws-weather-glow 5s ease-in-out infinite;
      }

      .moon-body {
        fill: #c8d7f3;
        filter: drop-shadow(0 0 8px rgba(155,184,237,.25));
      }

      .stars circle {
        fill: #d9e5ff;
        animation: mws-weather-twinkle 3.2s ease-in-out infinite alternate;
      }

      .stars circle:nth-child(2n) { animation-delay: -1.4s; }

      .cloud-back {
        fill: color-mix(in srgb, var(--mws-text-secondary, #a7b0bd) 65%, #526070);
        opacity: .76;
        animation: mws-weather-cloud-back 8s ease-in-out infinite alternate;
      }

      .cloud-front {
        fill: color-mix(in srgb, var(--mws-text-primary, #edf2f7) 79%, #7d8998);
        animation: mws-weather-cloud-front 6.4s ease-in-out infinite alternate;
      }

      .rain line {
        stroke: var(--mws-status-info, #7bbcea);
        stroke-width: 3;
        stroke-linecap: round;
        animation: mws-weather-rain 1.05s linear infinite;
      }

      .rain .d2 { animation-delay: -.22s; }
      .rain .d3 { animation-delay: -.48s; }
      .rain .d4 { animation-delay: -.13s; }
      .rain .d5 { animation-delay: -.62s; }

      .lightning {
        fill: var(--mws-status-warning, #e0b45b);
        filter: drop-shadow(0 0 8px rgba(224,180,91,.45));
        animation: mws-weather-lightning 4.9s steps(1,end) infinite;
      }

      .fog-line {
        fill: none;
        stroke: color-mix(in srgb, var(--mws-text-secondary, #a7b0bd) 80%, transparent);
        stroke-width: 6;
        stroke-linecap: round;
      }

      .fog .f1 { animation: mws-weather-fog 7s ease-in-out infinite alternate; }
      .fog .f2 { animation: mws-weather-fog 8.4s ease-in-out -2s infinite alternate-reverse; }
      .fog .f3 { animation: mws-weather-fog 6.6s ease-in-out -1s infinite alternate; }

      .snow circle {
        fill: #d9e9f7;
        animation: mws-weather-snow 2.5s ease-in-out infinite;
      }

      .snow .f2 { animation-delay: -.7s; }
      .snow .f3 { animation-delay: -1.2s; }
      .snow .f4 { animation-delay: -.3s; }
      .snow .f5 { animation-delay: -1.7s; }

      .wind-line {
        fill: none;
        stroke: var(--mws-status-info, #7bbcea);
        stroke-width: 4;
        stroke-linecap: round;
        stroke-dasharray: 150;
        stroke-dashoffset: 150;
        animation: mws-weather-wind 3.2s ease-in-out infinite;
      }

      .wind .w2 { animation-delay: -.8s; }
      .wind .w3 { animation-delay: -1.6s; }

      @keyframes mws-details-backdrop-in {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes mws-details-dialog-in {
        from { transform: translateY(12px) scale(.985); opacity: .7; }
        to { transform: translateY(0) scale(1); opacity: 1; }
      }

      @keyframes mws-forecast-panel-out {
        from {
          opacity: 1;
          transform: translateY(0);
        }
        to {
          opacity: .18;
          transform: translateY(3px);
        }
      }

      @keyframes mws-forecast-panel-in {
        from {
          opacity: .18;
          transform: translateY(3px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes mws-details-spin {
        to { transform: rotate(360deg); }
      }

      @keyframes mws-weather-spin {
        to { transform: rotate(360deg); }
      }

      @keyframes mws-weather-glow {
        0%,100% { opacity: .55; transform: scale(.94); transform-origin: center; }
        50% { opacity: 1; transform: scale(1.07); transform-origin: center; }
      }

      @keyframes mws-weather-twinkle {
        from { opacity: .28; }
        to { opacity: .92; }
      }

      @keyframes mws-weather-cloud-back {
        from { transform: translateX(-3px); }
        to { transform: translateX(5px); }
      }

      @keyframes mws-weather-cloud-front {
        from { transform: translateX(4px); }
        to { transform: translateX(-4px); }
      }

      @keyframes mws-weather-rain {
        0% { transform: translateY(-3px); opacity: 0; }
        20% { opacity: .9; }
        80% { opacity: .9; }
        100% { transform: translateY(10px); opacity: 0; }
      }

      @keyframes mws-weather-lightning {
        0%,82%,86%,100% { opacity: 0; }
        83%,85% { opacity: 1; }
      }

      @keyframes mws-weather-fog {
        from { transform: translateX(-7px); opacity: .5; }
        to { transform: translateX(8px); opacity: .85; }
      }

      @keyframes mws-weather-snow {
        0% { transform: translate(0,-4px); opacity: 0; }
        25% { opacity: .92; }
        100% { transform: translate(7px,14px); opacity: 0; }
      }

      @keyframes mws-weather-wind {
        0% { stroke-dashoffset: 150; opacity: 0; }
        35% { opacity: .82; }
        75% { stroke-dashoffset: 0; opacity: .8; }
        100% { stroke-dashoffset: -150; opacity: 0; }
      }

      @media (max-width: 760px) {
        .backdrop {
          align-items: flex-end;
          padding: max(8px, env(safe-area-inset-top))
                   max(8px, env(safe-area-inset-right))
                   max(8px, env(safe-area-inset-bottom))
                   max(8px, env(safe-area-inset-left));
        }

        .dialog {
          width: 100%;
          max-height: calc(100dvh - 16px);
          border-radius: 24px 24px 18px 18px;
        }

        .header {
          min-height: 68px;
          padding: 13px 14px 12px 16px;
        }

        .body {
          padding: 13px;
        }

        .hero {
          min-height: 182px;
          grid-template-columns: 145px minmax(0,1fr);
          gap: 8px;
          padding: 13px;
        }

        .hero-visual {
          height: 145px;
        }

        .hero-scene {
          width: 155px;
          height: 140px;
        }

        .hero-condition {
          font-size: 12px;
        }

        .hero-temperature strong {
          font-size: clamp(42px, 13vw, 56px);
        }

        .metrics {
          grid-template-columns: repeat(2, minmax(0,1fr));
        }

        .forecast-card {
          width: 94px;
          min-width: 94px;
        }

        .sun-footer {
          grid-template-columns: auto 1fr auto;
          gap: 7px;
        }
      }

      @media (max-width: 440px) {
        .hero {
          grid-template-columns: 118px minmax(0,1fr);
        }

        .hero-visual {
          height: 126px;
        }

        .hero-scene {
          width: 128px;
          height: 120px;
        }

        .metric {
          padding: 9px;
        }

        .metric-icon {
          width: 29px;
          height: 29px;
          flex-basis: 29px;
        }

        .metric-copy strong {
          font-size: 10px;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        *,
        *::before,
        *::after {
          animation-duration: .001ms !important;
          animation-iteration-count: 1 !important;
          transition-duration: .001ms !important;
        }
      }
    `;
  }
}

if (!customElements.get("mws-weather-details-dialog")) {
  customElements.define("mws-weather-details-dialog", MwsWeatherDetailsDialog);
}

export function openMwsWeatherDetails(options) {
  const old = document.querySelector("mws-weather-details-dialog");
  if (old) old.remove();

  const dialog = document.createElement("mws-weather-details-dialog");
  dialog.open(options);
  return dialog;
}

export const version = MWS_WEATHER_DETAILS_VERSION;

console.info(
  `%c MWS WEATHER DETAILS %c v${MWS_WEATHER_DETAILS_VERSION} `,
  "background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
  "background:#E0B45B;color:#111;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
