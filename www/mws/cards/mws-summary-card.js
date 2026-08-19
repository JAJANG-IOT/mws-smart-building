/*
 * MWS Summary Card
 * Version: 1.0.0
 *
 * Reusable metric summary for MWS Smart Building dashboards.
 * Supports count_on, count_states and unavailable_count metrics.
 */

class MwsSummaryCard extends HTMLElement {
  static get version() { return "1.0.0"; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._hass = null;
    this._config = null;
    this._lastSignature = "";
  }

  setConfig(config) {
    if (!config?.title) throw new Error("MWS Summary Card requires 'title'.");
    if (!Array.isArray(config.metrics) || !config.metrics.length) {
      throw new Error("MWS Summary Card requires at least one metric.");
    }

    this._config = {
      title: config.title,
      subtitle: config.subtitle || "",
      columns: Math.max(1, Math.min(6, Number(config.columns || 4))),
      metrics: config.metrics,
    };
    this._lastSignature = "";
  }

  set hass(hass) {
    this._hass = hass;
    if (!hass || !this._config) return;

    const ids = this._config.metrics
      .flatMap((m) => m.entities || [])
      .filter(Boolean);

    const sig = ids.map((id) => `${id}:${hass.states[id]?.state ?? "__missing__"}`).join("|");
    if (sig === this._lastSignature && this.shadowRoot.querySelector(".summary-card")) return;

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

  _isUnavailable(id) {
    const state = String(this._state(id) ?? "unavailable").toLowerCase();
    return ["unknown", "unavailable"].includes(state);
  }

  _metric(metric) {
    const entities = Array.isArray(metric.entities) ? metric.entities : [];
    let value = 0;

    if (metric.type === "count_states") {
      const activeStates = Array.isArray(metric.active_states) ? metric.active_states : [];
      value = entities.filter((id) => activeStates.includes(this._state(id))).length;
    } else if (metric.type === "unavailable_count") {
      value = entities.filter((id) => this._isUnavailable(id)).length;
    } else {
      value = entities.filter((id) => this._state(id) === (metric.active_state || "on")).length;
    }

    const total = metric.total ?? entities.length;
    const text =
      metric.format === "active"
        ? `${value} active`
        : metric.format === "number"
          ? String(value)
          : `${value} of ${total}`;

    const ratio = total > 0 ? Math.max(0, Math.min(1, value / total)) : 0;

    let tone = metric.tone || "info";
    if (metric.type === "unavailable_count") {
      tone = value === 0 ? (metric.zero_tone || "success") : (metric.active_tone || "danger");
    } else if (value > 0 && metric.active_tone) {
      tone = metric.active_tone;
    }

    return { value, total, text, ratio, tone };
  }

  _icon(name) {
    const icons = {
      building: `<path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-5h6v5M8 10h1M12 10h1M16 10h1M8 13h1M16 13h1"/>`,
      timer: `<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 5v2M18 7l1.5-1.5"/><path d="M12 13h4"/>`,
      light: `<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5C14.5 15.3 14 16 14 17h-4c0-1-.5-1.7-1.5-2.5Z"/>`,
      warning: `<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17v.01"/>`,
      people: `<circle cx="9" cy="8" r="3"/><path d="M3.5 20v-2a5.5 5.5 0 0 1 11 0v2"/><circle cx="17" cy="9" r="2.2"/><path d="M16 14.5a4.5 4.5 0 0 1 4.5 4.5v1"/>`,
      device: `<rect x="4" y="4" width="16" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>`,
      arrow: `<path d="M5 12h14M14 7l5 5-5 5"/>`,
    };
    return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.building}</svg>`;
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
    const metrics = this._config.metrics.map((m) => ({ config: m, result: this._metric(m) }));

    this.shadowRoot.innerHTML = `
      <style>${this._styles()}</style>

      <article class="summary-card">
        <header>
          <div>
            <h3>${this._escape(this._config.title)}</h3>
            ${this._config.subtitle ? `<p>${this._escape(this._config.subtitle)}</p>` : ""}
          </div>
          <span class="summary-mark">${this._icon("building")}</span>
        </header>

        <section class="metric-grid" style="--summary-columns:${this._config.columns}">
          ${metrics.map(({ config, result }, index) => `
            <button
              type="button"
              class="metric-card"
              data-index="${index}"
              data-tone="${this._escape(result.tone)}"
              ${config.navigation_path ? "" : "disabled"}
            >
              <span class="metric-top">
                <span class="metric-icon">${this._icon(config.icon || "building")}</span>
                <span class="metric-arrow">${config.navigation_path ? this._icon("arrow") : ""}</span>
              </span>

              <span class="metric-label">${this._escape(config.label || "Metric")}</span>
              <strong>${this._escape(result.text)}</strong>

              <span class="progress" aria-hidden="true">
                <span style="--progress:${Math.round(result.ratio * 100)}%"></span>
              </span>
            </button>
          `).join("")}
        </section>
      </article>
    `;

    this.shadowRoot.querySelectorAll(".metric-card").forEach((el) => {
      el.addEventListener("click", () => {
        const metric = this._config.metrics[Number(el.dataset.index)];
        if (metric?.navigation_path) this._navigate(metric.navigation_path);
      });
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

      .summary-card {
        height:346px;
        min-height:346px;
        padding:17px;
        border-radius:var(--mws-radius-xl,22px);
        border:1px solid var(--mws-border-default,rgba(255,255,255,.13));
        background:
          radial-gradient(circle at 0% 0%,color-mix(in srgb,var(--mws-status-info,#7bbcea) 6%,transparent),transparent 30%),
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
        letter-spacing:-.01em;
      }

      header p {
        margin:5px 0 0;
        font-size:10px;
        line-height:1.3;
        font-weight:650;
        color:var(--mws-text-muted,#788392);
      }

      .summary-mark {
        width:30px;
        height:30px;
        padding:7px;
        border-radius:10px;
        color:var(--mws-status-info,#7bbcea);
        background:color-mix(in srgb,var(--mws-status-info,#7bbcea) 8%,var(--mws-surface-sunken,#10161d));
      }

      .metric-grid {
        display:grid;
        grid-template-columns:repeat(var(--summary-columns),minmax(0,1fr));
        gap:8px;
      }

      .metric-card {
        --tone:var(--mws-status-info,#7bbcea);
        min-width:0;
        min-height:128px;
        padding:11px;
        display:flex;
        flex-direction:column;
        align-items:stretch;
        text-align:left;
        border-radius:14px;
        border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
        background:
          linear-gradient(145deg,
            color-mix(in srgb,var(--tone) 5%,var(--mws-surface-sunken,#10161d)),
            var(--mws-surface-sunken,#10161d));
        color:var(--mws-text-primary,#edf2f7);
        cursor:pointer;
        transition:border-color 160ms ease,background 160ms ease;
      }

      .metric-card:disabled {
        cursor:default;
        opacity:1;
      }

      .metric-card[data-tone="success"] { --tone:var(--mws-status-success,#8ebb8b); }
      .metric-card[data-tone="warning"],
      .metric-card[data-tone="gold"] { --tone:var(--mws-status-warning,#e0b45b); }
      .metric-card[data-tone="danger"] { --tone:var(--mws-status-danger,#e27e86); }
      .metric-card[data-tone="neutral"] { --tone:var(--mws-text-muted,#788392); }
      .metric-card[data-tone="info"] { --tone:var(--mws-status-info,#7bbcea); }

      .metric-top {
        display:flex;
        align-items:center;
        justify-content:space-between;
      }

      .metric-icon {
        width:31px;
        height:31px;
        padding:7px;
        border-radius:10px;
        color:var(--tone);
        background:color-mix(in srgb,var(--tone) 10%,var(--mws-surface-card,#151b22));
      }

      .metric-arrow {
        width:13px;
        height:13px;
        color:var(--tone);
        opacity:.65;
      }

      .metric-label {
        margin-top:12px;
        font-size:8px;
        line-height:1;
        font-weight:800;
        letter-spacing:.065em;
        text-transform:uppercase;
        color:var(--mws-text-muted,#788392);
      }

      strong {
        margin-top:5px;
        overflow:hidden;
        text-overflow:ellipsis;
        white-space:nowrap;
        font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
        font-size:15px;
        line-height:1.15;
        font-weight:800;
      }

      .progress {
        height:3px;
        margin-top:auto;
        overflow:hidden;
        border-radius:999px;
        background:var(--mws-border-subtle,rgba(255,255,255,.07));
      }

      .progress > span {
        display:block;
        width:var(--progress);
        height:100%;
        border-radius:inherit;
        background:var(--tone);
        opacity:.86;
        transition:width 240ms ease;
      }

      @media (hover:hover) and (pointer:fine) {
        .metric-card:not(:disabled):hover {
          border-color:color-mix(in srgb,var(--tone) 27%,var(--mws-border-subtle,rgba(255,255,255,.08)));
          background:
            linear-gradient(145deg,
              color-mix(in srgb,var(--tone) 8%,var(--mws-surface-sunken,#10161d)),
              var(--mws-surface-sunken,#10161d));
        }
      }

      @media (max-width:1100px) {
        .summary-card {
          height:auto;
          min-height:218px;
        }
      }

      @media (max-width:900px) {
        .metric-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      }

      @media (max-width:520px) {
        .metric-grid { grid-template-columns:1fr; }
      }

      @media (prefers-reduced-motion:reduce) {
        *,*::before,*::after { transition-duration:.001ms !important; }
      }
    `;
  }
}

if (!customElements.get("mws-summary-card")) {
  customElements.define("mws-summary-card", MwsSummaryCard);
}

window.customCards = window.customCards || [];
window.customCards.push({
  type: "mws-summary-card",
  name: "MWS Summary Card",
  description: "Reusable metric summary card for MWS Smart Building.",
  preview: true,
});

console.info(
  `%c MWS SUMMARY CARD %c v${MwsSummaryCard.version} `,
  "background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
  "background:#7BBCEA;color:#10151A;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
