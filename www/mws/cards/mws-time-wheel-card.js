/*
 * MWS Time Wheel Card
 * Version: 1.0.0
 * Purpose: iOS-style scroll wheel time picker for Home Assistant input_datetime helpers.
 *
 * Example:
 * type: custom:mws-time-wheel-card
 * entity: input_datetime.school_weekday_close_time
 * title: Weekday Close
 * subtitle: Default Monday-Friday closing time
 * minute_step: 5
 * accent: info
 */

class MWSTimeWheelCard extends HTMLElement {
  static getStubConfig() {
    return {
      entity: "input_datetime.school_weekday_close_time",
      title: "Close Time",
      subtitle: "Tap to change time",
      minute_step: 5,
      accent: "info",
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._hass = null;
    this._entityState = null;
    this._lastEntityState = null;
    this._modalOpen = false;
    this._selectedHour = 0;
    this._selectedMinute = 0;
    this._saving = false;
    this._saveError = "";
    this._scrollTimers = new Map();
    this._loopCount = 7;
    this._middleLoop = Math.floor(this._loopCount / 2);
    this._itemHeight = 52;
  }

  setConfig(config) {
    if (!config || !config.entity) {
      throw new Error("MWS Time Wheel Card: 'entity' is required.");
    }
    if (!String(config.entity).startsWith("input_datetime.")) {
      throw new Error("MWS Time Wheel Card: entity must be an input_datetime helper.");
    }

    const minuteStep = Number(config.minute_step ?? 5);
    if (!Number.isInteger(minuteStep) || minuteStep < 1 || minuteStep > 30 || 60 % minuteStep !== 0) {
      throw new Error("MWS Time Wheel Card: minute_step must divide 60 (1, 2, 3, 4, 5, 6, 10, 12, 15, 20, or 30).");
    }

    this._config = {
      title: "Time",
      subtitle: "Tap to edit",
      minute_step: 5,
      accent: "info",
      confirm_text: "Set Time",
      cancel_text: "Cancel",
      icon: "clock",
      show_seconds: false,
      ...config,
      minute_step: minuteStep,
    };

    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;

    const stateObj = hass.states[this._config.entity];
    this._entityState = stateObj || null;

    const nextState = stateObj?.state ?? "";
    if (nextState !== this._lastEntityState) {
      this._lastEntityState = nextState;
      if (!this._modalOpen && stateObj) {
        const parsed = this._parseStateTime(stateObj.state);
        this._selectedHour = parsed.hour;
        this._selectedMinute = parsed.minute;
      }
      this._render();
    }
  }

  getCardSize() {
    return 2;
  }

  getGridOptions() {
    return {
      columns: 12,
      min_columns: 4,
      rows: 2,
      min_rows: 1,
      max_rows: 3,
    };
  }

  connectedCallback() {
    if (this._config) this._render();
  }

  disconnectedCallback() {
    for (const timer of this._scrollTimers.values()) clearTimeout(timer);
    this._scrollTimers.clear();
  }

  _parseStateTime(state) {
    const match = String(state || "").match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?/);
    if (!match) return { hour: 0, minute: 0, second: 0 };
    return {
      hour: Math.min(23, Math.max(0, Number(match[1]))),
      minute: Math.min(59, Math.max(0, Number(match[2]))),
      second: Math.min(59, Math.max(0, Number(match[3] || 0))),
    };
  }

  _nearestMinute(minute) {
    const step = this._config.minute_step;
    let rounded = Math.round(minute / step) * step;
    if (rounded >= 60) rounded = 60 - step;
    return Math.max(0, rounded);
  }

  _formatTime(hour = this._selectedHour, minute = this._selectedMinute) {
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  }

  _accentVars() {
    const accent = String(this._config?.accent || "info").toLowerCase();
    const map = {
      primary: {
        main: "var(--mws-brand-primary, var(--primary-color, #d99096))",
        soft: "var(--mws-brand-primary-soft, rgba(217,144,150,0.12))",
      },
      gold: {
        main: "var(--mws-brand-gold, var(--accent-color, #ddb05a))",
        soft: "var(--mws-brand-gold-soft, rgba(221,176,90,0.13))",
      },
      success: {
        main: "var(--mws-status-success, #8cB586)",
        soft: "var(--mws-status-success-soft, rgba(140,181,134,0.13))",
      },
      warning: {
        main: "var(--mws-status-warning, #ddb05a)",
        soft: "var(--mws-status-warning-soft, rgba(221,176,90,0.13))",
      },
      danger: {
        main: "var(--mws-status-danger, #df7881)",
        soft: "var(--mws-status-danger-soft, rgba(223,120,129,0.13))",
      },
      info: {
        main: "var(--mws-status-info, #7ab8e1)",
        soft: "var(--mws-status-info-soft, rgba(122,184,225,0.13))",
      },
    };
    return map[accent] || map.info;
  }

  _clockSvg() {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5"></circle>
        <path d="M12 7.5v5l3.4 2"></path>
      </svg>`;
  }

  _xSvg() {
    return `
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M7 7l10 10M17 7L7 17"></path>
      </svg>`;
  }

  _render() {
    if (!this.shadowRoot || !this._config) return;

    const entity = this._entityState;
    const unavailable = !entity || entity.state === "unknown" || entity.state === "unavailable";
    const parsed = entity ? this._parseStateTime(entity.state) : { hour: 0, minute: 0 };
    const displayTime = unavailable ? "--:--" : this._formatTime(parsed.hour, parsed.minute);
    const accent = this._accentVars();

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          box-sizing: border-box;
          color: var(--mws-text-primary, var(--primary-text-color, #f6f7f9));
          font-family: var(--mws-font-body, var(--paper-font-body1_-_font-family, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif));
          --mws-wheel-accent: ${accent.main};
          --mws-wheel-accent-soft: ${accent.soft};
          --mws-wheel-card: var(--mws-surface-card, var(--ha-card-background, var(--card-background-color, #14171b)));
          --mws-wheel-elevated: var(--mws-surface-elevated, #191d22);
          --mws-wheel-sunken: var(--mws-surface-sunken, #20252c);
          --mws-wheel-hover: var(--mws-surface-hover, #272d35);
          --mws-wheel-overlay: var(--mws-surface-overlay, rgba(20,23,27,0.96));
          --mws-wheel-text: var(--mws-text-primary, var(--primary-text-color, #f6f7f9));
          --mws-wheel-text-2: var(--mws-text-secondary, var(--secondary-text-color, #c6ccd4));
          --mws-wheel-text-3: var(--mws-text-tertiary, #929ca8);
          --mws-wheel-muted: var(--mws-text-muted, var(--disabled-text-color, #69727d));
          --mws-wheel-border: var(--mws-border-subtle, var(--divider-color, #272d35));
          --mws-wheel-border-strong: var(--mws-border-default, #353e48);
          --mws-wheel-radius: var(--mws-radius-lg, var(--ha-card-border-radius, 16px));
          --mws-wheel-radius-xl: var(--mws-radius-xl, 24px);
          --mws-wheel-shadow: var(--mws-shadow-sm, 0 7px 20px rgba(0,0,0,0.20));
          --mws-wheel-shadow-float: var(--mws-shadow-float, 0 22px 60px rgba(0,0,0,0.42));
          --mws-wheel-fast: var(--mws-motion-fast, 140ms);
          --mws-wheel-base: var(--mws-motion-base, 190ms);
          --mws-wheel-ease: var(--mws-motion-ease, cubic-bezier(0.22, 1, 0.36, 1));
        }

        *, *::before, *::after { box-sizing: border-box; }

        .card {
          position: relative;
          min-height: 88px;
          display: grid;
          grid-template-columns: 48px minmax(0, 1fr) auto;
          gap: 14px;
          align-items: center;
          padding: 16px 18px;
          border: 1px solid var(--mws-wheel-border);
          border-radius: var(--mws-wheel-radius);
          background:
            radial-gradient(circle at 0% 0%, var(--mws-wheel-accent-soft), transparent 42%),
            var(--mws-wheel-card);
          box-shadow: var(--mws-wheel-shadow);
          cursor: ${unavailable ? "not-allowed" : "pointer"};
          user-select: none;
          overflow: hidden;
          transition:
            transform var(--mws-wheel-base) var(--mws-wheel-ease),
            border-color var(--mws-wheel-base) var(--mws-wheel-ease),
            background-color var(--mws-wheel-base) var(--mws-wheel-ease),
            box-shadow var(--mws-wheel-base) var(--mws-wheel-ease);
        }

        .card::after {
          content: "";
          position: absolute;
          inset: auto 18px 0 18px;
          height: 1px;
          background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--mws-wheel-accent) 55%, transparent), transparent);
          opacity: 0.55;
        }

        @media (hover: hover) and (pointer: fine) {
          .card:not(.disabled):hover {
            transform: translateY(-2px);
            border-color: color-mix(in srgb, var(--mws-wheel-accent) 45%, var(--mws-wheel-border));
            box-shadow: var(--mws-shadow-hover, 0 10px 28px rgba(0,0,0,0.24));
          }
        }

        .card:focus-visible {
          outline: 2px solid var(--mws-wheel-accent);
          outline-offset: 3px;
        }

        .card.disabled { opacity: 0.6; }

        .icon-wrap {
          width: 48px;
          height: 48px;
          display: grid;
          place-items: center;
          border-radius: 14px;
          color: var(--mws-wheel-accent);
          background: var(--mws-wheel-accent-soft);
          border: 1px solid color-mix(in srgb, var(--mws-wheel-accent) 24%, transparent);
        }

        .icon-wrap svg,
        .modal-icon svg,
        .close svg {
          width: 23px;
          height: 23px;
          fill: none;
          stroke: currentColor;
          stroke-width: 1.8;
          stroke-linecap: round;
          stroke-linejoin: round;
        }

        .copy { min-width: 0; }
        .title {
          font-family: var(--mws-font-heading, inherit);
          font-size: 14px;
          font-weight: 700;
          letter-spacing: 0.01em;
          color: var(--mws-wheel-text);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .subtitle {
          margin-top: 4px;
          font-size: 12px;
          color: var(--mws-wheel-text-3);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .time {
          display: flex;
          align-items: center;
          gap: 10px;
          font-family: var(--mws-font-heading, inherit);
          font-size: clamp(22px, 4vw, 28px);
          font-weight: 700;
          line-height: 1;
          letter-spacing: -0.03em;
          color: ${unavailable ? "var(--mws-wheel-muted)" : "var(--mws-wheel-accent)"};
          font-variant-numeric: tabular-nums;
        }

        .edit-pill {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .04em;
          text-transform: uppercase;
          color: var(--mws-wheel-text-2);
          border: 1px solid var(--mws-wheel-border);
          border-radius: 999px;
          padding: 6px 9px;
          background: color-mix(in srgb, var(--mws-wheel-sunken) 72%, transparent);
        }

        .scrim {
          position: fixed;
          inset: 0;
          z-index: 9999;
          display: grid;
          place-items: center;
          padding: 20px;
          background: var(--mws-popup-scrim, rgba(0,0,0,0.58));
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          animation: mwsScrimIn var(--mws-wheel-base) ease-out both;
        }

        .modal {
          width: min(430px, calc(100vw - 28px));
          max-height: min(690px, calc(100vh - 28px));
          overflow: hidden;
          border: 1px solid var(--mws-wheel-border-strong);
          border-radius: var(--mws-wheel-radius-xl);
          background:
            radial-gradient(circle at 50% -20%, var(--mws-wheel-accent-soft), transparent 45%),
            var(--mws-wheel-overlay);
          box-shadow: var(--mws-wheel-shadow-float);
          animation: mwsModalIn 240ms var(--mws-wheel-ease) both;
        }

        .modal-head {
          display: grid;
          grid-template-columns: 42px minmax(0, 1fr) 38px;
          gap: 12px;
          align-items: center;
          padding: 18px 18px 14px;
          border-bottom: 1px solid var(--mws-wheel-border);
        }

        .modal-icon {
          width: 42px;
          height: 42px;
          display: grid;
          place-items: center;
          border-radius: 13px;
          color: var(--mws-wheel-accent);
          background: var(--mws-wheel-accent-soft);
        }

        .modal-title {
          font-family: var(--mws-font-heading, inherit);
          font-size: 16px;
          font-weight: 750;
          color: var(--mws-wheel-text);
        }
        .modal-subtitle {
          margin-top: 2px;
          font-size: 12px;
          color: var(--mws-wheel-text-3);
        }

        .close {
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border: 0;
          border-radius: 12px;
          color: var(--mws-wheel-text-3);
          background: transparent;
          cursor: pointer;
        }
        .close:hover { background: var(--mws-wheel-sunken); color: var(--mws-wheel-text); }

        .picker-wrap { padding: 18px 18px 8px; }

        .current-label {
          text-align: center;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .08em;
          text-transform: uppercase;
          color: var(--mws-wheel-text-3);
        }

        .selected-preview {
          margin-top: 5px;
          text-align: center;
          font-family: var(--mws-font-heading, inherit);
          font-size: 30px;
          font-weight: 750;
          letter-spacing: -0.035em;
          color: var(--mws-wheel-accent);
          font-variant-numeric: tabular-nums;
        }

        .picker {
          position: relative;
          height: 260px;
          display: grid;
          grid-template-columns: 1fr 28px 1fr;
          align-items: center;
          margin: 10px auto 4px;
          max-width: 300px;
          overflow: hidden;
        }

        .picker::before,
        .picker::after {
          content: "";
          pointer-events: none;
          position: absolute;
          left: 8px;
          right: 8px;
          height: ${this._itemHeight}px;
          top: 50%;
          transform: translateY(-50%);
          z-index: 4;
          border-top: 1px solid color-mix(in srgb, var(--mws-wheel-accent) 50%, transparent);
          border-bottom: 1px solid color-mix(in srgb, var(--mws-wheel-accent) 50%, transparent);
        }
        .picker::after {
          top: 0;
          bottom: 0;
          height: auto;
          transform: none;
          border: 0;
          z-index: 3;
          background: linear-gradient(
            to bottom,
            var(--mws-wheel-overlay) 0%,
            color-mix(in srgb, var(--mws-wheel-overlay) 86%, transparent) 18%,
            transparent 42%,
            transparent 58%,
            color-mix(in srgb, var(--mws-wheel-overlay) 86%, transparent) 82%,
            var(--mws-wheel-overlay) 100%
          );
        }

        .wheel {
          position: relative;
          z-index: 2;
          height: 260px;
          overflow-y: auto;
          overscroll-behavior: contain;
          scroll-snap-type: y mandatory;
          scrollbar-width: none;
          -ms-overflow-style: none;
          padding-block: 104px;
          touch-action: pan-y;
          -webkit-overflow-scrolling: touch;
        }
        .wheel::-webkit-scrollbar { display: none; }

        .wheel-item {
          height: ${this._itemHeight}px;
          display: grid;
          place-items: center;
          scroll-snap-align: center;
          font-family: var(--mws-font-heading, inherit);
          font-size: 24px;
          font-weight: 650;
          letter-spacing: -0.02em;
          font-variant-numeric: tabular-nums;
          color: var(--mws-wheel-text-3);
          opacity: 0.62;
          transition: color var(--mws-wheel-fast), opacity var(--mws-wheel-fast), transform var(--mws-wheel-fast);
          cursor: pointer;
        }

        .wheel-item.selected {
          color: var(--mws-wheel-text);
          opacity: 1;
          transform: scale(1.08);
        }

        .colon {
          position: relative;
          z-index: 5;
          text-align: center;
          font-family: var(--mws-font-heading, inherit);
          font-size: 25px;
          font-weight: 750;
          color: var(--mws-wheel-accent);
          pointer-events: none;
        }

        .hint {
          margin: 2px 0 0;
          text-align: center;
          color: var(--mws-wheel-muted);
          font-size: 11px;
        }

        .error {
          display: ${this._saveError ? "block" : "none"};
          margin: 10px 18px 0;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid color-mix(in srgb, var(--mws-status-danger, #df7881) 45%, transparent);
          color: var(--mws-status-danger, #df7881);
          background: var(--mws-status-danger-soft, rgba(223,120,129,0.13));
          font-size: 12px;
        }

        .actions {
          display: grid;
          grid-template-columns: 1fr 1.35fr;
          gap: 10px;
          padding: 14px 18px 18px;
        }

        .btn {
          min-height: 46px;
          border-radius: 14px;
          border: 1px solid var(--mws-wheel-border);
          font-family: var(--mws-font-heading, inherit);
          font-size: 13px;
          font-weight: 750;
          cursor: pointer;
          transition: transform var(--mws-wheel-fast), background-color var(--mws-wheel-fast), border-color var(--mws-wheel-fast);
        }
        .btn:active { transform: scale(.985); }
        .btn.cancel { color: var(--mws-wheel-text-2); background: var(--mws-wheel-sunken); }
        .btn.confirm {
          color: var(--mws-text-inverse, #15171a);
          background: var(--mws-wheel-accent);
          border-color: var(--mws-wheel-accent);
          box-shadow: 0 8px 24px color-mix(in srgb, var(--mws-wheel-accent) 20%, transparent);
        }
        .btn:disabled { opacity: .55; cursor: wait; }

        @keyframes mwsScrimIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes mwsModalIn {
          from { opacity: 0; transform: translateY(14px) scale(.985); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        @media (max-width: 520px) {
          .card { grid-template-columns: 44px minmax(0, 1fr) auto; padding: 14px; gap: 11px; }
          .icon-wrap { width: 44px; height: 44px; border-radius: 13px; }
          .time { font-size: 23px; }
          .edit-pill { display: none; }
          .scrim { padding: 10px; align-items: end; }
          .modal { width: 100%; border-radius: 24px 24px 16px 16px; }
          .picker { height: 286px; }
          .wheel { height: 286px; padding-block: 117px; }
        }

        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation: none !important;
            transition: none !important;
            scroll-behavior: auto !important;
          }
          .card:hover { transform: none !important; }
        }
      </style>

      <div class="card ${unavailable ? "disabled" : ""}" tabindex="${unavailable ? "-1" : "0"}" role="button" aria-label="${this._escape(this._config.title)} ${displayTime}. Edit time.">
        <div class="icon-wrap">${this._clockSvg()}</div>
        <div class="copy">
          <div class="title">${this._escape(this._config.title)}</div>
          <div class="subtitle">${this._escape(unavailable ? "Entity unavailable" : this._config.subtitle)}</div>
        </div>
        <div class="time">
          <span>${displayTime}</span>
          <span class="edit-pill">Edit</span>
        </div>
      </div>

      ${this._modalOpen ? this._renderModal() : ""}
    `;

    const card = this.shadowRoot.querySelector(".card");
    if (card && !unavailable) {
      card.addEventListener("click", () => this._openModal());
      card.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this._openModal();
        }
      });
    }

    if (this._modalOpen) this._bindModal();
  }

  _renderModal() {
    return `
      <div class="scrim" role="presentation">
        <section class="modal" role="dialog" aria-modal="true" aria-label="${this._escape(this._config.title)} time picker">
          <header class="modal-head">
            <div class="modal-icon">${this._clockSvg()}</div>
            <div>
              <div class="modal-title">${this._escape(this._config.title)}</div>
              <div class="modal-subtitle">${this._escape(this._config.subtitle)}</div>
            </div>
            <button class="close" type="button" aria-label="Close">${this._xSvg()}</button>
          </header>

          <div class="picker-wrap">
            <div class="current-label">Selected time</div>
            <div class="selected-preview">${this._formatTime()}</div>

            <div class="picker">
              <div class="wheel hour-wheel" role="listbox" aria-label="Hour">
                ${this._buildWheelItems("hour")}
              </div>
              <div class="colon">:</div>
              <div class="wheel minute-wheel" role="listbox" aria-label="Minute">
                ${this._buildWheelItems("minute")}
              </div>
            </div>
            <div class="hint">Scroll or swipe vertically • 24-hour format</div>
          </div>

          <div class="error">${this._escape(this._saveError)}</div>

          <div class="actions">
            <button type="button" class="btn cancel">${this._escape(this._config.cancel_text)}</button>
            <button type="button" class="btn confirm" ${this._saving ? "disabled" : ""}>${this._saving ? "Saving…" : this._escape(this._config.confirm_text)}</button>
          </div>
        </section>
      </div>
    `;
  }

  _buildWheelItems(kind) {
    const values = kind === "hour"
      ? Array.from({ length: 24 }, (_, i) => i)
      : Array.from({ length: 60 / this._config.minute_step }, (_, i) => i * this._config.minute_step);

    const selected = kind === "hour" ? this._selectedHour : this._selectedMinute;
    const out = [];
    for (let loop = 0; loop < this._loopCount; loop += 1) {
      for (let i = 0; i < values.length; i += 1) {
        const value = values[i];
        const isSelected = value === selected && loop === this._middleLoop;
        out.push(`<div class="wheel-item ${isSelected ? "selected" : ""}" role="option" data-value="${value}" aria-selected="${isSelected ? "true" : "false"}">${String(value).padStart(2, "0")}</div>`);
      }
    }
    return out.join("");
  }

  _bindModal() {
    const scrim = this.shadowRoot.querySelector(".scrim");
    const modal = this.shadowRoot.querySelector(".modal");
    const close = this.shadowRoot.querySelector(".close");
    const cancel = this.shadowRoot.querySelector(".cancel");
    const confirm = this.shadowRoot.querySelector(".confirm");
    const hourWheel = this.shadowRoot.querySelector(".hour-wheel");
    const minuteWheel = this.shadowRoot.querySelector(".minute-wheel");

    close?.addEventListener("click", () => this._closeModal());
    cancel?.addEventListener("click", () => this._closeModal());
    confirm?.addEventListener("click", () => this._save());

    scrim?.addEventListener("click", (ev) => {
      if (ev.target === scrim) this._closeModal();
    });
    modal?.addEventListener("click", (ev) => ev.stopPropagation());

    const onKey = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        this._closeModal();
      }
    };
    modal?.addEventListener("keydown", onKey);

    this._setupWheel(hourWheel, "hour");
    this._setupWheel(minuteWheel, "minute");

    requestAnimationFrame(() => {
      this._scrollWheelToValue(hourWheel, "hour", this._selectedHour, false);
      this._scrollWheelToValue(minuteWheel, "minute", this._selectedMinute, false);
      close?.focus({ preventScroll: true });
    });
  }

  _setupWheel(wheel, kind) {
    if (!wheel) return;
    const values = kind === "hour"
      ? Array.from({ length: 24 }, (_, i) => i)
      : Array.from({ length: 60 / this._config.minute_step }, (_, i) => i * this._config.minute_step);

    wheel.addEventListener("scroll", () => {
      const oldTimer = this._scrollTimers.get(kind);
      if (oldTimer) clearTimeout(oldTimer);
      const timer = setTimeout(() => {
        const index = Math.round(wheel.scrollTop / this._itemHeight);
        const localIndex = ((index % values.length) + values.length) % values.length;
        const value = values[localIndex];

        if (kind === "hour") this._selectedHour = value;
        else this._selectedMinute = value;

        this._updatePickerVisuals(kind, wheel, value);

        const currentLoop = Math.floor(index / values.length);
        if (currentLoop < 2 || currentLoop > this._loopCount - 3) {
          const recenteredIndex = this._middleLoop * values.length + localIndex;
          wheel.scrollTo({ top: recenteredIndex * this._itemHeight, behavior: "auto" });
        }
      }, 90);
      this._scrollTimers.set(kind, timer);
    }, { passive: true });

    wheel.addEventListener("click", (ev) => {
      const item = ev.target.closest(".wheel-item");
      if (!item) return;
      const value = Number(item.dataset.value);
      this._scrollWheelToValue(wheel, kind, value, true);
    });
  }

  _scrollWheelToValue(wheel, kind, value, smooth) {
    if (!wheel) return;
    const values = kind === "hour"
      ? Array.from({ length: 24 }, (_, i) => i)
      : Array.from({ length: 60 / this._config.minute_step }, (_, i) => i * this._config.minute_step);

    let targetValue = value;
    if (kind === "minute" && !values.includes(targetValue)) targetValue = this._nearestMinute(targetValue);
    const localIndex = Math.max(0, values.indexOf(targetValue));
    const index = this._middleLoop * values.length + localIndex;
    wheel.scrollTo({ top: index * this._itemHeight, behavior: smooth ? "smooth" : "auto" });

    if (kind === "hour") this._selectedHour = targetValue;
    else this._selectedMinute = targetValue;
    this._updatePickerVisuals(kind, wheel, targetValue);
  }

  _updatePickerVisuals(kind, wheel, value) {
    const preview = this.shadowRoot.querySelector(".selected-preview");
    if (preview) preview.textContent = this._formatTime();

    const items = wheel.querySelectorAll(".wheel-item");
    items.forEach((item) => {
      const selected = Number(item.dataset.value) === value;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", selected ? "true" : "false");
    });
  }

  _openModal() {
    if (!this._entityState || this._entityState.state === "unknown" || this._entityState.state === "unavailable") return;
    const parsed = this._parseStateTime(this._entityState.state);
    this._selectedHour = parsed.hour;
    this._selectedMinute = this._nearestMinute(parsed.minute);
    this._saveError = "";
    this._saving = false;
    this._modalOpen = true;
    this._render();
  }

  _closeModal() {
    this._modalOpen = false;
    this._saveError = "";
    this._saving = false;
    this._render();
  }

  async _save() {
    if (!this._hass || !this._config || this._saving) return;

    this._saving = true;
    this._saveError = "";
    this._render();

    const time = `${String(this._selectedHour).padStart(2, "0")}:${String(this._selectedMinute).padStart(2, "0")}:00`;

    try {
      await this._hass.callService("input_datetime", "set_datetime", {
        entity_id: this._config.entity,
        time,
      });
      this._modalOpen = false;
      this._saving = false;
      this._render();
    } catch (err) {
      this._saving = false;
      this._saveError = err?.message || "Unable to save the selected time.";
      this._render();
    }
  }

  _escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
}

if (!customElements.get("mws-time-wheel-card")) {
  customElements.define("mws-time-wheel-card", MWSTimeWheelCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((card) => card.type === "mws-time-wheel-card")) {
  window.customCards.push({
    type: "mws-time-wheel-card",
    name: "MWS Time Wheel",
    description: "MWS-themed iOS-style wheel time picker for input_datetime helpers.",
    preview: false,
    getEntitySuggestion: (_hass, entityId) => {
      if (!entityId || !entityId.startsWith("input_datetime.")) return null;
      return {
        config: {
          type: "custom:mws-time-wheel-card",
          entity: entityId,
          title: "Time",
          subtitle: "Tap to edit",
          minute_step: 5,
          accent: "info",
        },
      };
    },
  });
}

console.info("%c MWS Time Wheel Card v1.0.0 ", "background:#7E1518;color:#fff;padding:4px 8px;border-radius:6px;font-weight:700;");
