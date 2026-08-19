/*
 * MWS Alerts Card
 * Version: 1.0.0
 *
 * Reusable availability/status alert overview for MWS dashboards.
 */

class MwsAlertsCard extends HTMLElement {
  static get version() { return "1.0.0"; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._lastSignature = "";
  }

  setConfig(config) {
    if (!config?.title) throw new Error("MWS Alerts Card requires 'title'.");
    if (!Array.isArray(config.monitors) || !config.monitors.length) {
      throw new Error("MWS Alerts Card requires 'monitors'.");
    }

    this._config = {
      title: config.title,
      subtitle: config.subtitle || "",
      monitors: config.monitors,
      details_path: config.details_path || null,
      context: config.context || null,
    };
    this._lastSignature = "";
  }

  set hass(hass) {
    this._hass = hass;
    if (!hass || !this._config) return;

    const ids = [
      ...this._config.monitors.map((m) => m.entity),
      this._config.context?.status_entity,
      this._config.context?.open_entity,
      this._config.context?.holiday_entity,
      this._config.context?.force_closed_entity,
    ].filter(Boolean);

    const sig = ids.map((id) => `${id}:${hass.states[id]?.state ?? "__missing__"}`).join("|");
    if (sig === this._lastSignature && this.shadowRoot.querySelector(".alerts-card")) return;

    this._lastSignature = sig;
    this._render();
  }

  getCardSize() { return 3; }

  getGridOptions() {
    return { rows: 3, columns: 6, min_rows: 2, min_columns: 4 };
  }

  _state(id) {
    return this._hass?.states?.[id]?.state;
  }

  _unavailable(id) {
    const state = String(this._state(id) ?? "unavailable").toLowerCase();
    return ["unknown", "unavailable"].includes(state);
  }

  _warnings() {
    return this._config.monitors.filter((m) => this._unavailable(m.entity));
  }

  _context() {
    const c = this._config.context;
    if (!c) return null;

    const status = this._state(c.status_entity) || "Schedule";
    const forced = c.force_closed_entity && this._state(c.force_closed_entity) === "on";
    const holiday = c.holiday_entity && this._state(c.holiday_entity) === "on";
    const open = c.open_entity && this._state(c.open_entity) === "on";

    if (forced) return { title: c.label || "School Schedule", value: status, detail: "Force Closed", tone: "danger" };
    if (holiday) return { title: c.label || "School Schedule", value: status, detail: "Holiday active", tone: "warning" };
    if (open) return { title: c.label || "School Schedule", value: status, detail: "Regular hours open", tone: "success" };
    return { title: c.label || "School Schedule", value: status, detail: "Regular hours closed", tone: "info" };
  }

  _icon(name) {
    const icons = {
      shield: `<path d="M12 3 5 6v5c0 4.8 2.8 8.2 7 10 4.2-1.8 7-5.2 7-10V6l-7-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>`,
      warning: `<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17v.01"/>`,
      calendar: `<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><path d="M8 13h3M8 16h6"/>`,
      arrow: `<path d="M5 12h14M14 7l5 5-5 5"/>`,
      sensor: `<circle cx="12" cy="12" r="2"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><path d="M4.8 4.8a10 10 0 0 0 0 14.4M19.2 4.8a10 10 0 0 1 0 14.4"/>`,
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.warning}</svg>`;
  }

  _escape(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  _navigate(path) {
    if (!path) return;
    if (path.startsWith("#")) {
      window.location.hash = path.slice(1);
      return;
    }
    try {
      history.pushState(null, "", path);
      window.dispatchEvent(new Event("location-changed"));
    } catch {
      window.location.href = path;
    }
  }

  _render() {
    const warnings = this._warnings();
    const ok = warnings.length === 0;
    const context = this._context();
    const monitoredCount = this._config.monitors.length;
    const availableCount = Math.max(0, monitoredCount - warnings.length);

    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>

      <article class="alerts-card">
        <header>
          <div>
            <h3>${this._escape(this._config.title)}</h3>
            ${this._config.subtitle ? `<p>${this._escape(this._config.subtitle)}</p>` : ""}
          </div>
          <span class="count" data-tone="${ok ? "success" : "danger"}">
            ${warnings.length}
          </span>
        </header>

        <button
          type="button"
          class="primary-alert"
          data-tone="${ok ? "success" : "danger"}"
          ${this._config.details_path ? "" : "disabled"}
        >
          <span class="primary-icon">${this._icon(ok ? "shield" : "warning")}</span>
          <span class="primary-copy">
            <strong>${ok ? "All systems available" : `${warnings.length} warning${warnings.length === 1 ? "" : "s"} detected`}</strong>
            <span>${ok ? "No availability problem is currently detected." : "One or more monitored entities need attention."}</span>
          </span>
          <span class="primary-arrow">${this._config.details_path ? this._icon("arrow") : ""}</span>
        </button>

        ${warnings.length ? `
          <section class="warning-list">
            ${warnings.slice(0, 3).map((w) => `
              <div class="warning-item">
                <span class="warning-icon">${this._icon("sensor")}</span>
                <span>
                  <strong>${this._escape(w.name || w.entity)}</strong>
                  <small>${this._escape(w.location || "Unavailable")}</small>
                </span>
              </div>
            `).join("")}
            ${warnings.length > 3 ? `<div class="more">+${warnings.length - 3} more</div>` : ""}
          </section>
        ` : ""}

        ${context ? `
          <button
            type="button"
            class="context-row"
            data-tone="${this._escape(context.tone)}"
            ${this._config.context?.navigation_path ? "" : "disabled"}
          >
            <span class="context-icon">${this._icon("calendar")}</span>
            <span class="context-copy">
              <small>${this._escape(context.title)}</small>
              <strong>${this._escape(context.value)}</strong>
              <span>${this._escape(context.detail)}</span>
            </span>
            <span class="context-arrow">${this._config.context?.navigation_path ? this._icon("arrow") : ""}</span>
          </button>
        ` : ""}

        <section class="monitor-summary" aria-label="Monitor summary">
          <div>
            <small>Monitored</small>
            <strong>${monitoredCount}</strong>
          </div>
          <div data-tone="success">
            <small>Available</small>
            <strong>${availableCount}</strong>
          </div>
          <div data-tone="${warnings.length ? "danger" : "success"}">
            <small>Issues</small>
            <strong>${warnings.length}</strong>
          </div>
        </section>
      </article>
    `;

    this.shadowRoot.querySelector(".primary-alert")?.addEventListener("click", () => {
      if (this._config.details_path) this._navigate(this._config.details_path);
    });

    this.shadowRoot.querySelector(".context-row")?.addEventListener("click", () => {
      if (this._config.context?.navigation_path) this._navigate(this._config.context.navigation_path);
    });
  }

  _styles() {
    return `
      :host {
        display:block;
        min-width:0;
        height:100%;
        font-family:var(--mws-font-body,"Nunito Sans",system-ui,sans-serif);
        color:var(--mws-text-primary,#edf2f7);
      }

      * { box-sizing:border-box; }
      button { font:inherit; }

      svg {
        width:100%;
        height:100%;
        fill:none;
        stroke:currentColor;
        stroke-width:1.75;
        stroke-linecap:round;
        stroke-linejoin:round;
      }

      .alerts-card {
        height:346px;
        min-height:346px;
        display:flex;
        flex-direction:column;
        padding:17px;
        border-radius:var(--mws-radius-xl,22px);
        border:1px solid var(--mws-border-default,rgba(255,255,255,.13));
        background:
          radial-gradient(circle at 100% 0%,color-mix(in srgb,var(--mws-status-success,#8ebb8b) 5%,transparent),transparent 32%),
          var(--mws-surface-card,#151b22);
        box-shadow:var(--mws-shadow-xs,0 1px 2px rgba(0,0,0,.18));
      }

      header {
        min-height:48px;
        display:flex;
        align-items:flex-start;
        justify-content:space-between;
        gap:12px;
        padding:0 2px 12px;
      }

      h3 {
        margin:0;
        font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
        font-size:16px;
        line-height:1.2;
        font-weight:800;
      }

      header p {
        margin:5px 0 0;
        font-size:10px;
        line-height:1.3;
        font-weight:650;
        color:var(--mws-text-muted,#788392);
      }

      .count {
        --tone:var(--mws-status-success,#8ebb8b);
        min-width:28px;
        height:28px;
        display:grid;
        place-items:center;
        border-radius:999px;
        border:1px solid color-mix(in srgb,var(--tone) 18%,transparent);
        background:color-mix(in srgb,var(--tone) 8%,var(--mws-surface-sunken,#10161d));
        color:var(--tone);
        font-size:9px;
        font-weight:800;
      }

      [data-tone="success"] { --tone:var(--mws-status-success,#8ebb8b); }
      [data-tone="danger"] { --tone:var(--mws-status-danger,#e27e86); }
      [data-tone="warning"] { --tone:var(--mws-status-warning,#e0b45b); }
      [data-tone="info"] { --tone:var(--mws-status-info,#7bbcea); }

      .primary-alert,
      .context-row {
        --tone:var(--mws-status-info,#7bbcea);
        width:100%;
        display:grid;
        align-items:center;
        border-radius:14px;
        border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
        background:color-mix(in srgb,var(--tone) 4%,var(--mws-surface-sunken,#10161d));
        color:var(--mws-text-primary,#edf2f7);
        text-align:left;
        cursor:pointer;
        transition:border-color 160ms ease,background 160ms ease;
      }

      .primary-alert {
        min-height:82px;
        grid-template-columns:40px minmax(0,1fr) 15px;
        gap:10px;
        padding:11px;
      }

      .primary-alert:disabled,
      .context-row:disabled {
        cursor:default;
        opacity:1;
      }

      .primary-icon,
      .context-icon {
        display:grid;
        place-items:center;
        border-radius:11px;
        color:var(--tone);
        background:color-mix(in srgb,var(--tone) 10%,var(--mws-surface-card,#151b22));
      }

      .primary-icon {
        width:40px;
        height:40px;
        padding:9px;
      }

      .primary-copy,
      .context-copy {
        min-width:0;
        display:flex;
        flex-direction:column;
      }

      .primary-copy strong {
        font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
        font-size:11.5px;
        line-height:1.2;
        font-weight:800;
      }

      .primary-copy span {
        margin-top:4px;
        font-size:9px;
        line-height:1.3;
        font-weight:700;
        color:var(--mws-text-secondary,#a7b0bd);
      }

      .primary-arrow,
      .context-arrow {
        width:14px;
        height:14px;
        color:var(--tone);
        opacity:.66;
      }

      .warning-list {
        display:grid;
        gap:6px;
        margin-top:8px;
      }

      .warning-item {
        min-height:42px;
        display:grid;
        grid-template-columns:28px minmax(0,1fr);
        align-items:center;
        gap:8px;
        padding:7px 9px;
        border-radius:11px;
        border:1px solid color-mix(in srgb,var(--mws-status-danger,#e27e86) 14%,var(--mws-border-subtle,rgba(255,255,255,.08)));
        background:color-mix(in srgb,var(--mws-status-danger,#e27e86) 4%,var(--mws-surface-sunken,#10161d));
      }

      .warning-icon {
        width:28px;
        height:28px;
        padding:6px;
        border-radius:9px;
        color:var(--mws-status-danger,#e27e86);
        background:color-mix(in srgb,var(--mws-status-danger,#e27e86) 9%,var(--mws-surface-card,#151b22));
      }

      .warning-item strong {
        display:block;
        font-size:9px;
        line-height:1.2;
        font-weight:800;
      }

      .warning-item small {
        display:block;
        margin-top:2px;
        font-size:8px;
        color:var(--mws-text-muted,#788392);
      }

      .more {
        padding-left:8px;
        font-size:8px;
        font-weight:800;
        color:var(--mws-status-danger,#e27e86);
      }

      .context-row {
        min-height:58px;
        grid-template-columns:34px minmax(0,1fr) 14px;
        gap:9px;
        padding:9px 10px;
        margin-top:8px;
      }

      .context-icon {
        width:34px;
        height:34px;
        padding:8px;
      }

      .context-copy small {
        font-size:7.5px;
        font-weight:800;
        letter-spacing:.06em;
        text-transform:uppercase;
        color:var(--mws-text-muted,#788392);
      }

      .context-copy strong {
        margin-top:3px;
        font-size:10px;
        line-height:1.15;
        font-weight:800;
      }

      .context-copy span {
        margin-top:2px;
        font-size:8px;
        color:var(--mws-text-secondary,#a7b0bd);
      }

      .monitor-summary {
        display:grid;
        grid-template-columns:repeat(3,minmax(0,1fr));
        gap:7px;
        margin-top:auto;
        padding-top:10px;
      }

      .monitor-summary > div {
        --tone:var(--mws-status-info,#7bbcea);
        min-width:0;
        min-height:46px;
        display:flex;
        flex-direction:column;
        justify-content:center;
        padding:7px 9px;
        border-radius:11px;
        border:1px solid color-mix(in srgb,var(--tone) 12%,var(--mws-border-subtle,rgba(255,255,255,.08)));
        background:color-mix(in srgb,var(--tone) 4%,var(--mws-surface-sunken,#10161d));
      }

      .monitor-summary > div[data-tone="success"] {
        --tone:var(--mws-status-success,#8ebb8b);
      }

      .monitor-summary > div[data-tone="danger"] {
        --tone:var(--mws-status-danger,#e27e86);
      }

      .monitor-summary small {
        overflow:hidden;
        text-overflow:ellipsis;
        white-space:nowrap;
        font-size:7px;
        line-height:1;
        font-weight:800;
        letter-spacing:.06em;
        text-transform:uppercase;
        color:var(--mws-text-muted,#788392);
      }

      .monitor-summary strong {
        margin-top:4px;
        font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
        font-size:12px;
        line-height:1;
        font-weight:800;
        color:var(--tone);
      }

      @media (hover:hover) and (pointer:fine) {
        .primary-alert:not(:disabled):hover,
        .context-row:not(:disabled):hover {
          border-color:color-mix(in srgb,var(--tone) 27%,var(--mws-border-subtle,rgba(255,255,255,.08)));
          background:color-mix(in srgb,var(--tone) 7%,var(--mws-surface-sunken,#10161d));
        }
      }

      @media (max-width:1100px) {
        .alerts-card {
          height:auto;
          min-height:218px;
        }
      }

      @media (prefers-reduced-motion:reduce) {
        *,*::before,*::after { transition-duration:.001ms !important; }
      }
    `;
  }
}

if (!customElements.get("mws-alerts-card")) {
  customElements.define("mws-alerts-card", MwsAlertsCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "mws-alerts-card",
  name: "MWS Alerts Card",
  description: "Reusable availability and context alert overview for MWS Smart Building.",
  preview: true,
});

console.info(
  `%c MWS ALERTS CARD %c v${MwsAlertsCard.version} `,
  "background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
  "background:#8EBB8B;color:#10151A;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
