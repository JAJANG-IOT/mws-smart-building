/*
* MWS Action Panel
* Version: 1.0.0
*
* Reusable action panel for MWS Smart Building.
*
* Intended uses:
* - Building Safety Action
* - Building Quick Actions
* - IT Room actions
* - Makerspace actions
* - Future classroom/admin dashboards
*
* Supports:
* - navigate
* - Home Assistant service/script calls
* - entity toggle / turn_on / turn_off
* - more-info
* - state-aware labels and disabled states
* - MWS confirmation dialog for destructive actions
* - list / grid layouts
*/
class MwsActionPanel extends HTMLElement {
static get version() { return "1.0.0"; }
constructor() {
super();
this.attachShadow({ mode: "open" });
this._hass = null;
this._config = null;
this._lastSignature = "";
this._pendingAction = null;
}
setConfig(config) {
if (!config?.title) {
throw new Error("MWS Action Panel requires 'title'.");
}
if (!Array.isArray(config.actions) || !config.actions.length) {
throw new Error("MWS Action Panel requires at least one action.");
}
this._config = {
title: config.title,
subtitle: config.subtitle || "",
variant: config.variant || "quick",
layout: config.layout || (config.variant === "safety" ? "list" : "grid"),
columns: Math.max(1, Math.min(4, Number(config.columns || 2))),
actions: config.actions,
};
this._lastSignature = "";
}
set hass(hass) {
this._hass = hass;
if (!hass || !this._config) return;
const ids = this._config.actions
.flatMap((a) => [a.state_entity, a.entity])
.filter(Boolean);
const signature = ids
.map((id) => {
const obj = hass.states[id];
return `${id}:${obj?.state ?? "__missing__"}`;
})
.join("|");
if (signature !== this._lastSignature || !this.shadowRoot.querySelector(".panel")) {
this._lastSignature = signature;
this._render();
}
}
getCardSize() {
return this._config?.layout === "list" ? 3 : 4;
}
getGridOptions() {
return {
rows: this._config?.layout === "list" ? 3 : 4,
columns: 6,
min_rows: 2,
min_columns: 4,
};
}
_state(id) {
return id ? this._hass?.states?.[id] : null;
}
_effectiveAction(action) {
const stateObj = this._state(action.state_entity);
const state = stateObj?.state;
const active = action.state_entity &&
state === String(action.active_state ?? "on");
const enabledStates = Array.isArray(action.enabled_states)
? action.enabled_states.map(String)
: null;
const disabledStates = Array.isArray(action.disabled_states)
? action.disabled_states.map(String)
: [];
const disabled =
(enabledStates && !enabledStates.includes(String(state))) ||
disabledStates.includes(String(state));
return {
...action,
_state: state,
_active: Boolean(active),
_disabled: Boolean(disabled),
_name: active && action.active_name ? action.active_name : action.name,
_description:
active && action.active_description
? action.active_description
: disabled && action.disabled_description
? action.disabled_description
: action.description || "",
_tone: active && action.active_tone
? action.active_tone
: action.tone || "neutral",
};
}
_escape(value) {
return String(value ?? "")
.replaceAll("&", "&amp;")
.replaceAll("<", "&lt;")
.replaceAll(">", "&gt;")
.replaceAll('"', "&quot;")
.replaceAll("'", "&#039;");
}
_icon(name) {
const icons = {
power: `<path d="M12 2v9"/><path d="M7 5.5a8 8 0 1 0 10 0"/>`,
restore: `<path d="M4 8V3m0 0h5M4 3l3.5 3.5"/><path d="M5.4 9A8 8 0 1 1 4 15"/>`,
calendar: `<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><path d="M8 13h3M8 16h6"/>`,
schedule: `<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><circle cx="14.5" cy="14.5" r="3"/><path d="M14.5 13v2l1.2.7"/>`,
timer: `<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 5v2M18 7l1.5-1.5"/><path d="M12 13h4"/>`,
monitor: `<rect x="3.5" y="4.5" width="17" height="11" rx="2"/><path d="M8 20h8M10 15.5V20M14 15.5V20"/>`,
tools: `<path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L3.7 17.3a2.1 2.1 0 1 0 3 3l5.2-5.2a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-3-3 2.6-2.6Z"/><path d="m14.2 14.2 6 6"/>`,
settings: `<circle cx="12" cy="12" r="3"/><path d="M19 13.5v-3l-2-.4a7 7 0 0 0-.7-1.7l1.1-1.7-2.1-2.1-1.7 1.1A7 7 0 0 0 12 5l-.4-2h-3l-.4 2a7 7 0 0 0-1.7.7L4.8 4.6 2.7 6.7l1.1 1.7a7 7 0 0 0-.7 1.7l-2 .4v3l2 .4a7 7 0 0 0 .7 1.7l-1.1 1.7 2.1 2.1 1.7-1.1a7 7 0 0 0 1.7.7l.4 2h3l.4-2a7 7 0 0 0 1.7-.7l1.7 1.1 2.1-2.1-1.1-1.7a7 7 0 0 0 .7-1.7z"/>`,
alert: `<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17v.01"/>`,
diagnostics: `<path d="M4 19V9M10 19V5M16 19v-7M22 19V3"/>`,
light: `<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5C14.5 15.3 14 16 14 17h-4c0-1-.5-1.7-1.5-2.5Z"/>`,
snow: `<path d="M12 2v20M4.2 6.5l15.6 11M19.8 6.5l-15.6 11"/><path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>`,
arrow: `<path d="M5 12h14M14 7l5 5-5 5"/>`,
check: `<path d="m5 12 4 4L19 6"/>`,
};
return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.settings}</svg>`;
}
async _execute(action) {
if (action._disabled) return;
if (action.confirmation) {
this._openConfirmation(action);
return;
}
await this._executeConfirmed(action);
}
async _executeConfirmed(action) {
try {
if (action.navigation_path) {
this._navigate(action.navigation_path);
return;
}
if (action.more_info_entity) {
this._moreInfo(action.more_info_entity);
return;
}
if (action.perform_action) {
const [domain, service] = String(action.perform_action).split(".", 2);
if (!domain || !service) {
throw new Error(`Invalid perform_action: ${action.perform_action}`);
}
await this._hass.callService(
domain,
service,
action.service_data || {},
action.target || {}
);
return;
}
if (action.entity && action.action) {
const domain = String(action.entity).split(".", 1)[0];
const serviceMap = {
toggle: "toggle",
turn_on: "turn_on",
turn_off: "turn_off",
};
const service = serviceMap[action.action];
if (!service) throw new Error(`Unsupported action: ${action.action}`);
await this._hass.callService(
domain,
service,
{},
{ entity_id: action.entity }
);
}
} catch (err) {
console.error("[MWS Action Panel] Action failed", action, err);
}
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
_moreInfo(entityId) {
this.dispatchEvent(new CustomEvent("hass-more-info", {
bubbles: true,
composed: true,
detail: { entityId },
}));
}
_openConfirmation(action) {
this._pendingAction = action;
const overlay = this.shadowRoot.querySelector(".confirm-overlay");
if (!overlay) return;
const c = action.confirmation || {};
overlay.querySelector(".confirm-title").textContent =
c.title || `Confirm ${action._name || action.name}?`;
overlay.querySelector(".confirm-text").textContent =
c.text || action._description || "Please confirm this action.";
overlay.querySelector(".confirm-action").textContent =
c.confirm_text || "Confirm";
overlay.querySelector(".confirm-cancel").textContent =
c.dismiss_text || "Cancel";
const impacts = Array.isArray(c.impacts) ? c.impacts : [];
const impactBox = overlay.querySelector(".confirm-impacts");
impactBox.innerHTML = impacts
.map((item) => `<li>${this._escape(item)}</li>`)
.join("");
impactBox.hidden = impacts.length === 0;
overlay.dataset.tone = action._tone || action.tone || "danger";
overlay.hidden = false;
requestAnimationFrame(() => overlay.classList.add("open"));
}
_closeConfirmation() {
const overlay = this.shadowRoot.querySelector(".confirm-overlay");
if (!overlay) return;
overlay.classList.remove("open");
window.setTimeout(() => {
overlay.hidden = true;
this._pendingAction = null;
}, 140);
}
async _confirmPending() {
const action = this._pendingAction;
this._closeConfirmation();
if (action) await this._executeConfirmed(action);
}
_renderAction(action, index) {
const a = this._effectiveAction(action);
const disabled = a._disabled ? "disabled" : "";
const active = a._active ? "active" : "";
return `
<button
class="action-card ${active}"
type="button"
data-index="${index}"
data-tone="${this._escape(a._tone)}"
${disabled}
>
<span class="action-icon">${this._icon(a.icon || "settings")}</span>
<span class="action-copy">
<strong>${this._escape(a._name)}</strong>
<span>${this._escape(a._description)}</span>
</span>
<span class="action-meta">
${a._active ? `<span class="active-dot"></span>` : ""}
<span class="action-arrow">${this._icon("arrow")}</span>
</span>
</button>
`;
}
_render() {
const actions = this._config.actions.map((a) => this._effectiveAction(a));
const layout = this._config.layout;
const variant = this._config.variant;
this.shadowRoot.innerHTML = `
<style>${this._styles()}</style>
<section
class="panel"
data-variant="${this._escape(variant)}"
data-layout="${this._escape(layout)}"
style="--panel-columns:${this._config.columns}"
>
<header class="panel-header">
<div>
<h3>${this._escape(this._config.title)}</h3>
${this._config.subtitle
? `<p>${this._escape(this._config.subtitle)}</p>`
: ""}
</div>
${variant === "safety"
? `<span class="panel-badge">${this._icon("alert")} SAFETY</span>`
: ""}
</header>
<div class="actions">
${actions.map((a, i) => this._renderAction(a, i)).join("")}
</div>
</section>
<div class="confirm-overlay" hidden>
<div class="confirm-backdrop"></div>
<section class="confirm-dialog" role="dialog" aria-modal="true">
<div class="confirm-icon">${this._icon("alert")}</div>
<div class="confirm-copy">
<small>Confirmation Required</small>
<h4 class="confirm-title">Confirm action?</h4>
<p class="confirm-text"></p>
<ul class="confirm-impacts" hidden></ul>
</div>
<div class="confirm-buttons">
<button type="button" class="confirm-cancel">Cancel</button>
<button type="button" class="confirm-action">Confirm</button>
</div>
</section>
</div>
`;
this.shadowRoot.querySelectorAll(".action-card").forEach((el) => {
el.addEventListener("click", () => {
const index = Number(el.dataset.index);
const action = this._effectiveAction(this._config.actions[index]);
this._execute(action);
});
});
this.shadowRoot.querySelector(".confirm-cancel")
?.addEventListener("click", () => this._closeConfirmation());
this.shadowRoot.querySelector(".confirm-backdrop")
?.addEventListener("click", () => this._closeConfirmation());
this.shadowRoot.querySelector(".confirm-action")
?.addEventListener("click", () => this._confirmPending());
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
.panel {
min-width:0;
padding:16px;
border-radius:var(--mws-radius-xl,22px);
border:1px solid var(--mws-border-default,rgba(255,255,255,.13));
background:
radial-gradient(circle at 100% 0%,
color-mix(in srgb,var(--panel-accent,var(--mws-status-info,#7bbcea)) 7%,transparent),
transparent 34%),
linear-gradient(
145deg,
color-mix(in srgb,var(--mws-surface-card,#151b22) 97%,var(--panel-accent,var(--mws-status-info,#7bbcea))),
var(--mws-surface-card,#151b22)
);
box-shadow:var(--mws-shadow-xs,0 1px 2px rgba(0,0,0,.18));
}
.panel[data-variant="safety"] {
--panel-accent:var(--mws-status-danger,#e27e86);
height:274px;
min-height:274px;
display:flex;
flex-direction:column;
}
.panel[data-variant="quick"] {
--panel-accent:var(--mws-status-info,#7bbcea);
height:346px;
min-height:346px;
display:flex;
flex-direction:column;
}
.panel[data-variant="quick"] .actions {
flex:1;
grid-auto-rows:minmax(0,1fr);
}
.panel[data-variant="quick"] .action-card {
min-height:0;
height:100%;
}
.panel-header {
min-height:58px;
display:flex;
align-items:center;
justify-content:space-between;
gap:12px;
padding:0 2px 13px;
border-bottom:1px solid var(--mws-border-subtle,rgba(255,255,255,.055));
margin-bottom:11px;
}
h3 {
margin:0;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:17px;
line-height:1.2;
font-weight:800;
letter-spacing:-.01em;
}
.panel-header p {
margin:5px 0 0;
font-size:10.5px;
line-height:1.3;
font-weight:650;
color:var(--mws-text-muted,#788392);
}
.panel-badge {
min-height:27px;
display:inline-flex;
align-items:center;
gap:5px;
padding:0 9px;
border-radius:999px;
border:1px solid color-mix(in srgb,var(--mws-status-danger,#e27e86) 18%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:color-mix(in srgb,var(--mws-status-danger,#e27e86) 7%,var(--mws-surface-sunken,#10161d));
color:var(--mws-status-danger,#e27e86);
font-size:7.5px;
font-weight:800;
letter-spacing:.055em;
}
.panel-badge svg { width:13px;height:13px; }
.actions {
display:grid;
grid-template-columns:repeat(var(--panel-columns),minmax(0,1fr));
gap:9px;
}
.panel[data-variant="safety"] .actions {
flex:1;
grid-template-rows:repeat(2,minmax(0,1fr));
}
.panel[data-layout="list"] .actions {
grid-template-columns:1fr;
}
.action-card {
--action-tone:var(--mws-text-muted,#788392);
position:relative;
min-width:0;
min-height:70px;
display:grid;
grid-template-columns:37px minmax(0,1fr) 22px;
align-items:center;
gap:10px;
padding:10px 11px;
border-radius:14px;
border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
background:
linear-gradient(145deg,
color-mix(in srgb,var(--action-tone) 4%,var(--mws-surface-card,#151b22)),
var(--mws-surface-card,#151b22));
color:var(--mws-text-primary,#edf2f7);
text-align:left;
cursor:pointer;
overflow:hidden;
transition:
border-color 160ms ease,
background 160ms ease,
box-shadow 160ms ease;
}
.action-card::before {
content:"";
position:absolute;
inset:0 auto 0 0;
width:2px;
background:var(--action-tone);
opacity:.86;
}
.action-card[data-tone="info"] { --action-tone:var(--mws-status-info,#7bbcea); }
.action-card[data-tone="gold"],
.action-card[data-tone="warning"] { --action-tone:var(--mws-status-warning,#e0b45b); }
.action-card[data-tone="success"] { --action-tone:var(--mws-status-success,#8ebb8b); }
.action-card[data-tone="danger"] { --action-tone:var(--mws-status-danger,#e27e86); }
.action-card[data-tone="neutral"] { --action-tone:var(--mws-text-muted,#788392); }
.action-icon {
width:37px;
height:37px;
display:grid;
place-items:center;
padding:9px;
border-radius:11px;
border:1px solid color-mix(in srgb,var(--action-tone) 14%,transparent);
background:color-mix(in srgb,var(--action-tone) 9%,var(--mws-surface-sunken,#10161d));
color:var(--action-tone);
}
.action-copy {
min-width:0;
display:flex;
flex-direction:column;
gap:4px;
}
.action-copy strong {
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:11px;
line-height:1.18;
font-weight:800;
}
.action-copy > span {
overflow:hidden;
display:-webkit-box;
-webkit-line-clamp:2;
-webkit-box-orient:vertical;
font-size:8.5px;
line-height:1.25;
font-weight:700;
color:var(--mws-text-secondary,#a7b0bd);
}
.action-meta {
display:flex;
align-items:center;
justify-content:flex-end;
gap:5px;
color:var(--action-tone);
}
.active-dot {
width:6px;
height:6px;
border-radius:50%;
background:currentColor;
box-shadow:0 0 8px color-mix(in srgb,currentColor 60%,transparent);
}
.action-arrow {
width:14px;
height:14px;
opacity:.72;
transition:transform 160ms ease,opacity 160ms ease;
}
.action-card.active {
border-color:color-mix(in srgb,var(--action-tone) 26%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:
linear-gradient(145deg,
color-mix(in srgb,var(--action-tone) 9%,var(--mws-surface-card,#151b22)),
var(--mws-surface-card,#151b22));
}
.action-card:disabled {
cursor:not-allowed;
opacity:.55;
}
.panel[data-variant="safety"] .action-card {
min-height:0;
height:100%;
padding:12px 13px;
grid-template-columns:41px minmax(0,1fr) 22px;
}
.panel[data-variant="safety"] .action-icon {
width:41px;
height:41px;
}
.panel[data-variant="safety"] .action-copy strong {
font-size:11.5px;
}
.panel[data-variant="safety"] .action-copy > span {
font-size:9px;
}
.panel[data-variant="safety"] .action-card[data-tone="danger"] {
border-color:color-mix(in srgb,var(--mws-status-danger,#e27e86) 54%,var(--mws-border-default,rgba(255,255,255,.13)));
background:
linear-gradient(145deg,
color-mix(in srgb,var(--mws-status-danger,#e27e86) 10%,var(--mws-surface-card,#151b22)),
var(--mws-surface-card,#151b22));
}
@media (hover:hover) and (pointer:fine) {
.action-card:not(:disabled):hover {
border-color:color-mix(in srgb,var(--action-tone) 30%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:
linear-gradient(145deg,
color-mix(in srgb,var(--action-tone) 8%,var(--mws-surface-card,#151b22)),
var(--mws-surface-card,#151b22));
box-shadow:inset 0 1px 0 rgba(255,255,255,.025);
}
.action-card:not(:disabled):hover .action-arrow {
transform:translateX(2px);
opacity:1;
}
}
.action-card:focus-visible,
.confirm-buttons button:focus-visible {
outline:none;
box-shadow:0 0 0 3px color-mix(in srgb,var(--action-tone,var(--mws-status-info,#7bbcea)) 20%,transparent);
}
/* Confirmation */
.confirm-overlay {
position:fixed;
inset:0;
z-index:10080;
}
.confirm-overlay[hidden] { display:none; }
.confirm-backdrop {
position:absolute;
inset:0;
background:rgba(3,6,10,.7);
backdrop-filter:blur(12px);
-webkit-backdrop-filter:blur(12px);
opacity:0;
transition:opacity 140ms ease;
}
.confirm-dialog {
--confirm-tone:var(--mws-status-danger,#e27e86);
position:absolute;
left:50%;
top:50%;
width:min(500px,calc(100vw - 32px));
transform:translate(-50%,-47%) scale(.985);
opacity:0;
padding:22px;
border-radius:24px;
border:1px solid color-mix(in srgb,var(--confirm-tone) 35%,var(--mws-border-default,rgba(255,255,255,.13)));
background:
radial-gradient(circle at 0% 0%,color-mix(in srgb,var(--confirm-tone) 10%,transparent),transparent 36%),
var(--mws-surface-elevated,#19212a);
box-shadow:0 30px 90px rgba(0,0,0,.5);
transition:opacity 160ms ease,transform 160ms cubic-bezier(.16,1,.3,1);
}
.confirm-overlay[data-tone="warning"] .confirm-dialog {
--confirm-tone:var(--mws-status-warning,#e0b45b);
}
.confirm-overlay[data-tone="info"] .confirm-dialog {
--confirm-tone:var(--mws-status-info,#7bbcea);
}
.confirm-overlay.open .confirm-backdrop { opacity:1; }
.confirm-overlay.open .confirm-dialog {
opacity:1;
transform:translate(-50%,-50%) scale(1);
}
.confirm-icon {
width:43px;
height:43px;
display:grid;
place-items:center;
padding:10px;
border-radius:13px;
border:1px solid color-mix(in srgb,var(--confirm-tone) 20%,transparent);
background:color-mix(in srgb,var(--confirm-tone) 10%,var(--mws-surface-sunken,#10161d));
color:var(--confirm-tone);
}
.confirm-copy {
margin-top:14px;
}
.confirm-copy small {
font-size:8px;
line-height:1;
font-weight:800;
letter-spacing:.08em;
text-transform:uppercase;
color:var(--confirm-tone);
}
.confirm-copy h4 {
margin:6px 0 0;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:19px;
line-height:1.25;
font-weight:800;
}
.confirm-copy p {
margin:9px 0 0;
font-size:11px;
line-height:1.45;
font-weight:650;
color:var(--mws-text-secondary,#a7b0bd);
}
.confirm-impacts {
margin:12px 0 0;
padding:10px 10px 10px 27px;
border-radius:12px;
border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
background:var(--mws-surface-sunken,#10161d);
font-size:9.5px;
line-height:1.55;
font-weight:700;
color:var(--mws-text-secondary,#a7b0bd);
}
.confirm-buttons {
display:grid;
grid-template-columns:1fr 1.15fr;
gap:9px;
margin-top:18px;
}
.confirm-buttons button {
min-height:43px;
border-radius:12px;
border:1px solid var(--mws-border-default,rgba(255,255,255,.13));
font-size:10px;
font-weight:800;
cursor:pointer;
}
.confirm-cancel {
background:var(--mws-surface-sunken,#10161d);
color:var(--mws-text-secondary,#a7b0bd);
}
.confirm-action {
border-color:color-mix(in srgb,var(--confirm-tone) 34%,transparent) !important;
background:var(--confirm-tone);
color:#11151a;
}
@media (max-width:1100px) {
.panel[data-variant="safety"] {
height:auto;
min-height:258px;
}
.panel[data-variant="quick"] {
height:auto;
min-height:0;
}
.panel[data-variant="quick"] .actions {
grid-auto-rows:auto;
}
.panel[data-variant="quick"] .action-card {
min-height:70px;
height:auto;
}
}
@media (max-width:620px) {
.actions {
grid-template-columns:1fr !important;
}
.panel[data-variant="safety"] {
min-height:unset;
}
.panel[data-variant="safety"] .actions {
grid-template-rows:none;
}
}
@media (prefers-reduced-motion:reduce) {
*,*::before,*::after {
transition-duration:.001ms !important;
animation-duration:.001ms !important;
}
}
`;
}
}
if (!customElements.get("mws-action-panel")) {
customElements.define("mws-action-panel", MwsActionPanel);
}
window.customCards = window.customCards || [];
window.customCards.push({
type: "mws-action-panel",
name: "MWS Action Panel",
description: "Reusable safety and quick action panel for MWS Smart Building.",
preview: true,
});
console.info(
`%c MWS ACTION PANEL %c v${MwsActionPanel.version} `,
"background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
"background:#E0B45B;color:#111;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
