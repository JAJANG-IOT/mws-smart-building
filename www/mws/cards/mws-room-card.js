class MwsRoomCard extends HTMLElement {
static get version() { return "1.0.0"; }
setConfig(config) {
if (!config?.name) {
throw new Error("MWS Room Card requires 'name'.");
}
if (!Array.isArray(config.metrics) || !config.metrics.length) {
throw new Error("MWS Room Card requires at least one metric.");
}
this._config = {
name: config.name,
icon: config.icon || "room",
accent: config.accent || "info",
mode_entity: config.mode_entity || null,
status_entity: config.status_entity || null,
navigation_path: config.navigation_path || null,
action_label: config.action_label || "Open Room",
health_entities: Array.isArray(config.health_entities) ? config.health_entities : [],
metrics: config.metrics.slice(0, 4),
compact: config.compact === true,
};
this._lastSignature = "";
if (!this.shadowRoot) this.attachShadow({ mode: "open" });
this._ensureShell();
}
set hass(hass) {
this._hass = hass;
if (!this._config || !hass) return;
const ids = [
this._config.mode_entity,
this._config.status_entity,
...this._config.health_entities,
...this._config.metrics.flatMap((m) => [m.entity, m.end_entity]),
].filter(Boolean);
const signature = ids
.map((id) => `${id}:${hass.states[id]?.state ?? "__missing__"}`)
.join("|");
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
<article class="room-card" tabindex="0" role="button">
<div class="accent-line" aria-hidden="true"></div>
<header class="room-header">
<div class="room-identity">
<div class="room-icon" aria-hidden="true"></div>
<div class="room-copy">
<div class="room-name"></div>
<div class="room-mode">Unknown</div>
</div>
</div>
<div class="health-badge">
<span class="health-dot" aria-hidden="true"></span>
<span class="health-label">HEALTHY</span>
</div>
</header>
<section class="metrics"></section>
<footer class="room-footer">
<div class="automation">
<span class="automation-label">Automation</span>
<strong class="automation-value">Unknown</strong>
</div>
<div class="open-room">
<span class="open-label"></span>
<span class="arrow" aria-hidden="true">→</span>
</div>
</footer>
</article>
`;
const card = this.shadowRoot.querySelector(".room-card");
card.addEventListener("click", () => this._navigate());
card.addEventListener("keydown", (ev) => {
if (ev.key === "Enter" || ev.key === " ") {
ev.preventDefault();
this._navigate();
}
});
}
_navigate() {
const path = this._config?.navigation_path;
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
_state(entityId) {
return entityId ? this._hass?.states?.[entityId] : null;
}
_isUnavailable(entityId) {
const stateObj = this._state(entityId);
if (!stateObj) return true;
return ["unknown", "unavailable"].includes(String(stateObj.state).toLowerCase());
}
_health() {
if (!this._config.health_entities.length) {
return { level: "healthy", label: "HEALTHY" };
}
const badCount = this._config.health_entities.filter((id) => this._isUnavailable(id)).length;
if (badCount === 0) return { level: "healthy", label: "HEALTHY" };
if (badCount < this._config.health_entities.length) return { level: "warning", label: "WARNING" };
return { level: "danger", label: "OFFLINE" };
}
_mode() {
const stateObj = this._state(this._config.mode_entity);
return stateObj?.state || "Unknown";
}
_automation() {
const stateObj = this._state(this._config.status_entity);
if (!stateObj) return "Not configured";
return stateObj.state || "Unknown";
}
_timeShort(value) {
const raw = String(value || "");
const match = raw.match(/(\d{1,2}):(\d{2})/);
if (!match) return raw || "—";
return `${match[1].padStart(2, "0")}:${match[2]}`;
}
_metricValue(metric) {
const stateObj = this._state(metric.entity);
const state = String(stateObj?.state ?? "unavailable").toLowerCase();
if (["unknown", "unavailable"].includes(state)) {
return { text: "Unavailable", active: false, unavailable: true };
}
switch (metric.type || "state") {
case "occupancy":
return {
text: state === "on"
? (metric.on_label || "Occupied")
: (metric.off_label || "No Motion"),
active: state === "on",
};
case "switch":
return {
text: state === "on"
? (metric.on_label || "ON")
: (metric.off_label || "OFF"),
active: state === "on",
};
case "expected":
return {
text: `Expected ${state === "on" ? "ON" : "OFF"}`,
active: state === "on",
};
case "boolean":
return {
text: state === "on"
? (metric.on_label || "ON")
: (metric.off_label || "OFF"),
active: state === "on",
};
case "overtime": {
const enabled = state === "on";
if (!enabled) {
return { text: metric.off_label || "No Overtime", active: false };
}
const end = this._state(metric.end_entity)?.state;
return {
text: end ? `Until ${this._timeShort(end)}` : (metric.on_label || "Enabled"),
active: true,
};
}
case "state":
default:
return {
text: stateObj?.state ?? "Unavailable",
active: metric.active_values?.includes?.(stateObj?.state) || false,
};
}
}
_tone(metric, value) {
if (value.unavailable) return "danger";
if (metric.type === "overtime" && value.active) return "warning";
if (metric.type === "expected" && value.active) return "info";
if (metric.type === "switch" && value.active) return metric.active_tone || "gold";
if (metric.type === "occupancy" && value.active) return metric.active_tone || "success";
if (metric.active_values?.includes?.(value.text)) return metric.active_tone || "gold";
return metric.tone || "neutral";
}
_iconSvg(name) {
const icons = {
monitor: `
<rect x="3.5" y="4.5" width="17" height="11" rx="2"/>
<path d="M8 20h8M10 15.5V20M14 15.5V20"/>
<path d="M7 8h4M7 11h7"/>
`,
tools: `
<path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L3.7 17.3a2.1 2.1 0 1 0 3 3l5.2-5.2a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-3-3 2.6-2.6Z"/>
<path d="m14.2 14.2 6 6"/>
`,
book: `
<path d="M4 5.5c3.4-.8 5.9-.2 8 1.5v12c-2.1-1.7-4.6-2.3-8-1.5v-12Z"/>
<path d="M20 5.5c-3.4-.8-5.9-.2-8 1.5v12c2.1-1.7 4.6-2.3 8-1.5v-12Z"/>
`,
room: `
<path d="M4 20V8l8-4 8 4v12"/>
<path d="M9 20v-6h6v6M8 10h.01M16 10h.01"/>
`,
};
return `<svg viewBox="0 0 24 24">${icons[name] || icons.room}</svg>`;
}
_render() {
this._ensureShell();
const card = this.shadowRoot.querySelector(".room-card");
const health = this._health();
const mode = this._mode();
const automation = this._automation();
card.dataset.accent = this._config.accent;
card.dataset.health = health.level;
card.classList.toggle("compact", this._config.compact);
card.setAttribute(
"aria-label",
`${this._config.name}, ${mode}, ${health.label}. ${this._config.navigation_path ? "Open room dashboard." : ""}`
);
this.shadowRoot.querySelector(".room-icon").innerHTML = this._iconSvg(this._config.icon);
this.shadowRoot.querySelector(".room-name").textContent = this._config.name;
this.shadowRoot.querySelector(".room-mode").textContent = mode;
const healthBadge = this.shadowRoot.querySelector(".health-badge");
const healthLabel = this.shadowRoot.querySelector(".health-label");
healthLabel.textContent = health.label;
healthBadge.dataset.level = health.level;
const metricContainer = this.shadowRoot.querySelector(".metrics");
metricContainer.innerHTML = this._config.metrics.map((metric) => {
const value = this._metricValue(metric);
const tone = this._tone(metric, value);
return `
<div class="metric" data-tone="${tone}">
<span class="metric-label">${this._escape(metric.label || "Metric")}</span>
<strong class="metric-value">${this._escape(value.text)}</strong>
</div>
`;
}).join("");
this.shadowRoot.querySelector(".automation-value").textContent = automation;
this.shadowRoot.querySelector(".open-label").textContent = this._config.action_label;
const footer = this.shadowRoot.querySelector(".open-room");
footer.hidden = !this._config.navigation_path;
}
_escape(value) {
return String(value ?? "")
.replaceAll("&", "&amp;")
.replaceAll("<", "&lt;")
.replaceAll(">", "&gt;")
.replaceAll('"', "&quot;")
.replaceAll("'", "&#039;");
}
_styles() {
return `
:host {
display: block;
min-width: 0;
font-family: var(--mws-font-body, "Nunito Sans", system-ui, sans-serif);
--room-accent: var(--mws-status-info, #7bbcea);
}
* {
box-sizing: border-box;
}
.room-card {
position: relative;
min-height: 204px;
overflow: hidden;
padding: 20px 21px 16px;
border-radius: var(--mws-radius-xl, 22px);
border: 1px solid var(--mws-border-default, rgba(255,255,255,.13));
background:
radial-gradient(circle at 0% 0%, color-mix(in srgb, var(--room-accent) 8%, transparent), transparent 35%),
linear-gradient(
145deg,
color-mix(in srgb, var(--mws-surface-card, #151b22) 96%, var(--room-accent)),
var(--mws-surface-card, #151b22)
);
box-shadow: var(--mws-shadow-xs, 0 1px 2px rgba(0,0,0,.18));
color: var(--mws-text-primary, #edf2f7);
outline: none;
cursor: pointer;
transition:
transform var(--mws-motion-base, 190ms) var(--mws-motion-ease, ease),
box-shadow var(--mws-motion-base, 190ms) ease,
border-color var(--mws-motion-base, 190ms) ease;
}
.room-card[data-accent="gold"] {
--room-accent: var(--mws-brand-gold, #e0b45b);
}
.room-card[data-accent="success"] {
--room-accent: var(--mws-status-success, #8ebb8b);
}
.room-card[data-accent="warning"] {
--room-accent: var(--mws-status-warning, #e0b45b);
}
.room-card[data-accent="primary"] {
--room-accent: var(--mws-brand-primary, #df9399);
}
.room-card[data-health="warning"] {
border-color: color-mix(in srgb, var(--mws-status-warning, #e0b45b) 32%, var(--mws-border-default));
}
.room-card[data-health="danger"] {
border-color: color-mix(in srgb, var(--mws-status-danger, #e27e86) 42%, var(--mws-border-default));
}
.accent-line {
position: absolute;
inset: 0 0 auto;
height: 3px;
background:
linear-gradient(
90deg,
var(--room-accent),
color-mix(in srgb, var(--room-accent) 52%, transparent) 62%,
transparent
);
opacity: .96;
}
.room-header {
display: flex;
align-items: flex-start;
justify-content: space-between;
gap: 14px;
}
.room-identity {
min-width: 0;
display: flex;
align-items: center;
gap: 13px;
}
.room-icon {
width: 48px;
height: 48px;
flex: 0 0 48px;
display: grid;
place-items: center;
border-radius: 15px;
border: 1px solid color-mix(in srgb, var(--room-accent) 20%, transparent);
background:
linear-gradient(
145deg,
color-mix(in srgb, var(--room-accent) 15%, var(--mws-surface-sunken, #10161d)),
color-mix(in srgb, var(--room-accent) 7%, var(--mws-surface-sunken, #10161d))
);
box-shadow: inset 0 1px 0 rgba(255,255,255,.035);
}
.room-icon svg {
width: 24px;
height: 24px;
fill: none;
stroke: var(--room-accent);
stroke-width: 1.8;
stroke-linecap: round;
stroke-linejoin: round;
}
.room-copy {
min-width: 0;
}
.room-name {
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
font-family: var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif);
font-size: 18px;
line-height: 1.25;
font-weight: 800;
letter-spacing: -.015em;
}
.room-mode {
margin-top: 4px;
font-size: 11.5px;
line-height: 1.2;
font-weight: 700;
color: var(--mws-text-secondary, #a7b0bd);
}
.health-badge {
flex: 0 0 auto;
min-height: 28px;
padding: 6px 10px;
display: inline-flex;
align-items: center;
gap: 6px;
border-radius: 999px;
border: 1px solid color-mix(in srgb, var(--mws-status-success, #8ebb8b) 14%, var(--mws-border-subtle, rgba(255,255,255,.08)));
background: color-mix(in srgb, var(--mws-status-success, #8ebb8b) 7%, var(--mws-surface-sunken, #10161d));
font-size: 9px;
line-height: 1;
font-weight: 800;
letter-spacing: .05em;
color: var(--mws-status-success, #8ebb8b);
}
.health-dot {
width: 6px;
height: 6px;
flex: 0 0 6px;
border-radius: 50%;
background: currentColor;
box-shadow: 0 0 8px color-mix(in srgb, currentColor 55%, transparent);
}
.health-badge[data-level="warning"] {
color: var(--mws-status-warning, #e0b45b);
border-color: color-mix(in srgb, var(--mws-status-warning, #e0b45b) 18%, var(--mws-border-subtle, rgba(255,255,255,.08)));
background: color-mix(in srgb, var(--mws-status-warning, #e0b45b) 7%, var(--mws-surface-sunken, #10161d));
}
.health-badge[data-level="danger"] {
color: var(--mws-status-danger, #e27e86);
border-color: color-mix(in srgb, var(--mws-status-danger, #e27e86) 21%, var(--mws-border-subtle, rgba(255,255,255,.08)));
background: color-mix(in srgb, var(--mws-status-danger, #e27e86) 8%, var(--mws-surface-sunken, #10161d));
}
.metrics {
display: grid;
grid-template-columns: repeat(4, minmax(0, 1fr));
gap: 14px;
margin-top: 23px;
}
.metric {
position: relative;
min-width: 0;
display: flex;
flex-direction: column;
gap: 5px;
}
.metric:not(:first-child)::before {
content: "";
position: absolute;
top: 1px;
bottom: 1px;
left: -7px;
width: 1px;
background: var(--mws-border-subtle, rgba(255,255,255,.065));
}
.metric-label {
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
font-size: 8.5px;
line-height: 1.2;
font-weight: 800;
letter-spacing: .075em;
text-transform: uppercase;
color: var(--mws-text-muted, #788392);
}
.metric-value {
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
font-size: 13px;
line-height: 1.3;
font-weight: 800;
color: var(--mws-text-primary, #edf2f7);
}
.metric[data-tone="gold"] .metric-value {
color: var(--mws-brand-gold, #e0b45b);
}
.metric[data-tone="info"] .metric-value {
color: var(--mws-status-info, #7bbcea);
}
.metric[data-tone="success"] .metric-value {
color: var(--mws-status-success, #8ebb8b);
}
.metric[data-tone="warning"] .metric-value {
color: var(--mws-status-warning, #e0b45b);
}
.metric[data-tone="danger"] .metric-value {
color: var(--mws-status-danger, #e27e86);
}
.room-footer {
min-height: 42px;
margin-top: 18px;
padding-top: 12px;
display: flex;
align-items: flex-end;
justify-content: space-between;
gap: 14px;
border-top: 1px solid var(--mws-border-subtle, rgba(255,255,255,.07));
}
.automation {
min-width: 0;
display: flex;
align-items: center;
gap: 8px;
}
.automation-label {
font-size: 8px;
font-weight: 800;
letter-spacing: .07em;
text-transform: uppercase;
color: var(--mws-text-muted, #788392);
}
.automation-value {
min-width: 0;
max-width: 190px;
overflow: hidden;
text-overflow: ellipsis;
white-space: nowrap;
padding: 4px 7px;
border-radius: 999px;
border: 1px solid var(--mws-border-subtle, rgba(255,255,255,.07));
background: var(--mws-surface-sunken, #10161d);
font-size: 9px;
line-height: 1;
font-weight: 800;
color: var(--mws-text-secondary, #a7b0bd);
}
.open-room {
flex: 0 0 auto;
min-height: 31px;
display: flex;
align-items: center;
gap: 7px;
padding: 0 10px;
border-radius: 10px;
border: 1px solid color-mix(in srgb, var(--room-accent) 17%, transparent);
background: color-mix(in srgb, var(--room-accent) 7%, transparent);
font-size: 10px;
font-weight: 800;
color: var(--room-accent);
transition:
background 160ms ease,
border-color 160ms ease,
transform 160ms ease;
}
.arrow {
font-family: system-ui, sans-serif;
font-size: 14px;
transition: transform 160ms ease;
}
.room-card:focus-visible {
box-shadow:
0 0 0 3px color-mix(in srgb, var(--room-accent) 23%, transparent),
var(--mws-shadow-md, 0 14px 36px rgba(0,0,0,.25));
}
@media (hover: hover) and (pointer: fine) {
.room-card:hover {
transform: translateY(var(--mws-motion-hover-y, -2px));
border-color: color-mix(in srgb, var(--room-accent) 28%, var(--mws-border-default));
box-shadow: var(--mws-motion-hover-shadow, 0 10px 28px rgba(0,0,0,.24));
}
.room-card:hover .open-room {
background: color-mix(in srgb, var(--room-accent) 11%, transparent);
border-color: color-mix(in srgb, var(--room-accent) 28%, transparent);
}
.room-card:hover .arrow {
transform: translateX(3px);
}
}
.room-card.compact {
min-height: 174px;
padding: 16px;
}
.room-card.compact .metrics {
margin-top: 16px;
}
.room-card.compact .room-footer {
margin-top: 12px;
}
@media (max-width: 620px) {
.room-card {
min-height: 210px;
padding: 17px;
}
.metrics {
grid-template-columns: repeat(2, minmax(0, 1fr));
row-gap: 14px;
margin-top: 18px;
}
.metric::before {
display: none !important;
}
.room-footer {
margin-top: 14px;
}
}
@media (max-width: 390px) {
.room-header {
gap: 8px;
}
.room-icon {
width: 42px;
height: 42px;
flex-basis: 42px;
}
.room-name {
font-size: 15px;
}
.health-badge {
padding: 5px 7px;
font-size: 8px;
}
.automation {
flex-direction: column;
align-items: flex-start;
gap: 2px;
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
.room-card:hover {
transform: none !important;
}
}
`;
}
}
if (!customElements.get("mws-room-card")) {
customElements.define("mws-room-card", MwsRoomCard);
}
window.customCards = window.customCards || [];
window.customCards.push({
type: "mws-room-card",
name: "MWS Room Card",
description: "Reusable responsive room overview card for MWS Smart Building.",
preview: true,
documentationURL: "https://developers.home-assistant.io/docs/frontend/custom-ui/custom-card",
});
console.info(
`%c MWS ROOM CARD %c v${MwsRoomCard.version} `,
"background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
"background:#7BBCEA;color:#10151A;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
