/*
* MWS Schedule Card
* Version: 1.0.0
*
* Desktop-first school schedule overview for MWS Smart Building.
* Presentation-only component: uses existing Home Assistant entities and
* keeps editing inside the existing #popup-schedule-settings workflow.
*/
class MwsScheduleCard extends HTMLElement {
static get version() { return "1.0.0"; }
setConfig(config) {
const required = [
"weekday_close_entity",
"saturday_open_entity",
"saturday_close_entity",
"early_close_enabled_entity",
"early_close_time_entity",
"today_close_entity",
"holiday_entity",
"operating_day_entity",
];
for (const key of required) {
if (!config?.[key]) throw new Error(`MWS Schedule Card requires '${key}'.`);
}
this._config = {
title: config.title || "School Schedule",
subtitle: config.subtitle || "Global schedule used by all managed rooms",
weekday_close_entity: config.weekday_close_entity,
saturday_open_entity: config.saturday_open_entity,
saturday_close_entity: config.saturday_close_entity,
early_close_enabled_entity: config.early_close_enabled_entity,
early_close_time_entity: config.early_close_time_entity,
today_close_entity: config.today_close_entity,
holiday_entity: config.holiday_entity,
operating_day_entity: config.operating_day_entity,
regular_hours_open_entity: config.regular_hours_open_entity || null,
schedule_status_entity: config.schedule_status_entity || null,
force_closed_entity: config.force_closed_entity || null,
settings_path: config.settings_path || "#popup-schedule-settings",
calendar_path: config.calendar_path || "/calendar?disable_km",
};
this._lastSignature = "";
if (!this.shadowRoot) this.attachShadow({ mode: "open" });
}
set hass(hass) {
this._hass = hass;
if (!hass || !this._config) return;
const ids = [
this._config.weekday_close_entity,
this._config.saturday_open_entity,
this._config.saturday_close_entity,
this._config.early_close_enabled_entity,
this._config.early_close_time_entity,
this._config.today_close_entity,
this._config.holiday_entity,
this._config.operating_day_entity,
this._config.regular_hours_open_entity,
this._config.schedule_status_entity,
this._config.force_closed_entity,
].filter(Boolean);
const signature = ids.map((id) => {
const obj = hass.states[id];
return [
id,
obj?.state ?? "__missing__",
obj?.attributes?.source ?? "",
obj?.attributes?.message ?? "",
].join(":");
}).join("|");
if (signature === this._lastSignature) return;
this._lastSignature = signature;
this._render();
}
getCardSize() { return 4; }
getGridOptions() {
return { rows: 4, columns: 12, min_rows: 3, min_columns: 6 };
}
_state(id) { return id ? this._hass?.states?.[id] : null; }
_is(id, value) { return this._state(id)?.state === value; }
_unavailable(id) {
const obj = this._state(id);
return !obj || ["unknown", "unavailable"].includes(String(obj.state).toLowerCase());
}
_time(id) {
const raw = String(this._state(id)?.state ?? "--:--");
const match = raw.match(/(\d{1,2}):(\d{2})/);
return match ? `${match[1].padStart(2, "0")}:${match[2]}` : raw;
}
_scheduleStatus() {
const state = this._state(this._config.schedule_status_entity)?.state;
return state && !["unknown", "unavailable"].includes(String(state).toLowerCase())
? state : "Schedule";
}
_buildingStatus() {
const forced = this._config.force_closed_entity &&
this._is(this._config.force_closed_entity, "on");
const holiday = this._is(this._config.holiday_entity, "on");
const operating = this._is(this._config.operating_day_entity, "on");
const open = this._config.regular_hours_open_entity
? this._is(this._config.regular_hours_open_entity, "on")
: operating;
if (forced) return { label: "FORCE CLOSED", tone: "danger", detail: "Global override active" };
if (this._unavailable(this._config.holiday_entity))
return { label: "CONFIG ERROR", tone: "danger", detail: "Holiday calendar unavailable" };
if (holiday) return { label: "HOLIDAY", tone: "warning", detail: "School holiday is active" };
if (!operating) return { label: "CLOSED DAY", tone: "neutral", detail: "Not an operating day" };
if (open) return { label: "OPEN NOW", tone: "success", detail: "Regular hours currently open" };
return { label: "CLOSED NOW", tone: "info", detail: "Operating day outside regular hours" };
}
_holidayInfo() {
const obj = this._state(this._config.holiday_entity);
if (!obj || ["unknown", "unavailable"].includes(String(obj.state).toLowerCase())) {
return { value: "CALENDAR ERROR", detail: "Fail-safe closed", tone: "danger" };
}
if (obj.state === "on") {
return {
value: "ACTIVE",
detail: obj.attributes?.message || "School Holiday",
tone: "warning",
};
}
return { value: "NONE", detail: "No active holiday", tone: "success" };
}
_todayInfo() {
const obj = this._state(this._config.today_close_entity);
const source = obj?.attributes?.source || "Schedule";
return {
value: this._time(this._config.today_close_entity),
detail: source,
tone: source === "Early Close Today" ? "warning" : "success",
};
}
_icon(name) {
const icons = {
clock: `<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>`,
weekend: `<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 9h16"/><path d="M8 13h3M8 16h5"/>`,
alertClock: `<circle cx="11" cy="12" r="8"/><path d="M11 8v4l2.5 1.5"/><path d="M19 4v4M19 11v.01"/>`,
today: `<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5h4"/><path d="m17.5 17.5 2 2"/>`,
calendar: `<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><path d="m8 14 2.2 2.2L16 11"/>`,
building: `<path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-5h6v5M8 10h1M12 10h1M16 10h1M8 13h1M16 13h1"/>`,
settings: `<circle cx="12" cy="12" r="3"/><path d="M19 13.5v-3l-2-.4a7 7 0 0 0-.7-1.7l1.1-1.7-2.1-2.1-1.7 1.1A7 7 0 0 0 12 5l-.4-2h-3l-.4 2a7 7 0 0 0-1.7.7L4.8 4.6 2.7 6.7l1.1 1.7a7 7 0 0 0-.7 1.7l-2 .4v3l2 .4a7 7 0 0 0 .7 1.7l-1.1 1.7 2.1 2.1 1.7-1.1a7 7 0 0 0 1.7.7l.4 2h3l.4-2a7 7 0 0 0 1.7-.7l1.7 1.1 2.1-2.1-1.1-1.7a7 7 0 0 0 .7-1.7z"/>`,
arrow: `<path d="M5 12h14M14 7l5 5-5 5"/>`,
};
return `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name] || icons.clock}</svg>`;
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
_moreInfo(entityId) {
if (!entityId) return;
this.dispatchEvent(new CustomEvent("hass-more-info", {
bubbles: true,
composed: true,
detail: { entityId },
}));
}
_render() {
if (!this.shadowRoot || !this._hass || !this._config) return;
const saturdayOpen = this._is(this._config.saturday_open_entity, "on");
const earlyEnabled = this._is(this._config.early_close_enabled_entity, "on");
const holiday = this._holidayInfo();
const today = this._todayInfo();
const building = this._buildingStatus();
const scheduleStatus = this._scheduleStatus();
const operating = this._is(this._config.operating_day_entity, "on");
const saturdayValue = saturdayOpen ? "OPEN" : "CLOSED";
const saturdayDetail = `Close ${this._time(this._config.saturday_close_entity)}`;
const earlyValue = earlyEnabled ? "ACTIVE" : "OFF";
const earlyDetail = earlyEnabled
? `Close ${this._time(this._config.early_close_time_entity)}`
: "Normal schedule";
this.shadowRoot.innerHTML = `
<style>${this._styles()}</style>
<article class="schedule-card">
<header class="schedule-header">
<div class="heading">
<div class="heading-icon">${this._icon("building")}</div>
<div class="heading-copy">
<div class="title-row">
<h2>${this._escape(this._config.title)}</h2>
<span class="schedule-pill" data-tone="${building.tone}">
<span class="schedule-dot"></span>
<span>${this._escape(scheduleStatus)}</span>
</span>
</div>
<p>${this._escape(this._config.subtitle)}</p>
</div>
</div>
<button class="manage-button" type="button" data-action="settings">
<span class="manage-icon">${this._icon("settings")}</span>
<span>Manage Schedule</span>
</button>
</header>
<section class="primary-grid">
${this._primaryItem("settings", "info", "clock", "Weekday Close",
this._time(this._config.weekday_close_entity), "Default Mon-Fri")}
${this._primaryItem("settings", saturdayOpen ? "success" : "neutral", "weekend",
"Saturday School", saturdayValue, saturdayDetail)}
${this._primaryItem("settings", earlyEnabled ? "warning" : "neutral", "alertClock",
"Early Close Today", earlyValue, earlyDetail)}
${this._primaryItem("today", today.tone, "today",
"Today's Close", today.value, today.detail)}
</section>
<section class="secondary-grid">
<button class="holiday-panel" type="button" data-action="calendar" data-tone="${holiday.tone}">
<span class="secondary-icon">${this._icon("calendar")}</span>
<span class="secondary-copy">
<small>School Holiday</small>
<strong>${this._escape(holiday.value)}</strong>
<span>${this._escape(holiday.detail)}</span>
</span>
<span class="holiday-action">
Manage Holidays
${this._icon("arrow")}
</span>
</button>
<button class="operating-panel" type="button" data-action="operating" data-tone="${building.tone}">
<span class="secondary-icon">${this._icon("building")}</span>
<span class="secondary-copy">
<small>School Operating Day</small>
<strong>${building.label}</strong>
<span>${this._escape(building.detail)}</span>
</span>
<span class="operating-status">${operating ? "OPERATING" : "CLOSED"}</span>
</button>
</section>
</article>
`;
this.shadowRoot.querySelectorAll("[data-action]").forEach((el) => {
el.addEventListener("click", () => {
const action = el.dataset.action;
if (action === "settings") this._navigate(this._config.settings_path);
else if (action === "calendar") this._navigate(this._config.calendar_path);
else if (action === "today") this._moreInfo(this._config.today_close_entity);
else if (action === "operating") this._moreInfo(this._config.operating_day_entity);
});
});
}
_primaryItem(action, tone, icon, label, value, detail) {
return `
<button class="schedule-item" type="button" data-action="${action}" data-tone="${tone}">
<span class="item-icon">${this._icon(icon)}</span>
<span class="item-copy">
<small>${this._escape(label)}</small>
<strong>${this._escape(value)}</strong>
<span>${this._escape(detail)}</span>
</span>
<span class="item-arrow">${this._icon("arrow")}</span>
</button>
`;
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
.schedule-card {
height:274px;
min-height:274px;
padding:19px;
border-radius:var(--mws-radius-xl,22px);
border:1px solid var(--mws-border-default,rgba(255,255,255,.13));
background:
radial-gradient(circle at 2% 0%,color-mix(in srgb,var(--mws-status-info,#7bbcea) 8%,transparent),transparent 29%),
linear-gradient(145deg,
color-mix(in srgb,var(--mws-surface-card,#151b22) 97%,var(--mws-brand-primary,#df9399)),
var(--mws-surface-card,#151b22));
box-shadow:var(--mws-shadow-xs,0 1px 2px rgba(0,0,0,.18));
}
.schedule-header {
min-height:60px;
display:flex;
align-items:center;
justify-content:space-between;
gap:16px;
padding:0 2px 15px;
}
.heading {
min-width:0;
display:flex;
align-items:center;
gap:12px;
}
.heading-icon {
width:42px;
height:42px;
flex:0 0 42px;
display:grid;
place-items:center;
padding:9px;
border-radius:13px;
border:1px solid color-mix(in srgb,var(--mws-status-info,#7bbcea) 19%,transparent);
color:var(--mws-status-info,#7bbcea);
background:color-mix(in srgb,var(--mws-status-info,#7bbcea) 11%,var(--mws-surface-sunken,#10161d));
}
.heading-copy { min-width:0; }
.title-row {
display:flex;
align-items:center;
gap:9px;
}
h2 {
margin:0;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:18px;
line-height:1.2;
font-weight:800;
letter-spacing:-.015em;
}
.schedule-pill {
max-width:205px;
min-height:25px;
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
padding:5px 9px;
display:inline-flex;
align-items:center;
gap:6px;
border-radius:999px;
--schedule-tone:var(--mws-status-success,#8ebb8b);
border:1px solid color-mix(in srgb,var(--schedule-tone) 16%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:color-mix(in srgb,var(--schedule-tone) 7%,var(--mws-surface-sunken,#10161d));
color:var(--schedule-tone);
font-size:8.5px;
line-height:1;
font-weight:800;
letter-spacing:.045em;
text-transform:uppercase;
}
.schedule-pill[data-tone="info"] { --schedule-tone:var(--mws-status-info,#7bbcea); }
.schedule-pill[data-tone="warning"] { --schedule-tone:var(--mws-status-warning,#e0b45b); }
.schedule-pill[data-tone="danger"] { --schedule-tone:var(--mws-status-danger,#e27e86); }
.schedule-pill[data-tone="neutral"] { --schedule-tone:var(--mws-text-muted,#788392); }
.schedule-pill[data-tone="success"] { --schedule-tone:var(--mws-status-success,#8ebb8b); }
.schedule-dot {
width:6px;
height:6px;
flex:0 0 6px;
border-radius:50%;
background:currentColor;
box-shadow:0 0 8px color-mix(in srgb,currentColor 55%,transparent);
}
.heading-copy p {
margin:4px 0 0;
font-size:10.5px;
line-height:1.4;
font-weight:650;
color:var(--mws-text-muted,#788392);
}
.manage-button {
min-height:37px;
flex:0 0 auto;
display:inline-flex;
align-items:center;
gap:7px;
padding:0 12px;
border-radius:11px;
border:1px solid color-mix(in srgb,var(--mws-status-info,#7bbcea) 19%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:color-mix(in srgb,var(--mws-status-info,#7bbcea) 7%,var(--mws-surface-sunken,#10161d));
color:var(--mws-status-info,#7bbcea);
font-size:9.5px;
font-weight:800;
cursor:pointer;
transition:border-color 160ms ease,background 160ms ease,box-shadow 160ms ease;
}
.manage-icon { width:15px;height:15px; }
.primary-grid {
display:grid;
grid-template-columns:repeat(4,minmax(0,1fr));
gap:10px;
}
.schedule-item {
position:relative;
min-width:0;
min-height:91px;
display:grid;
grid-template-columns:37px minmax(0,1fr) 15px;
align-items:center;
gap:10px;
padding:11px;
border-radius:14px;
border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
background:color-mix(in srgb,var(--mws-surface-sunken,#10161d) 58%,transparent);
color:var(--mws-text-primary,#edf2f7);
text-align:left;
cursor:pointer;
overflow:hidden;
transition:border-color 160ms ease,background 160ms ease,box-shadow 160ms ease;
}
.schedule-item::before {
content:"";
position:absolute;
inset:0 auto 0 0;
width:2px;
background:var(--item-tone,var(--mws-border-default,rgba(255,255,255,.13)));
opacity:.94;
}
[data-tone="info"] { --item-tone:var(--mws-status-info,#7bbcea); }
[data-tone="success"] { --item-tone:var(--mws-status-success,#8ebb8b); }
[data-tone="warning"] { --item-tone:var(--mws-status-warning,#e0b45b); }
[data-tone="danger"] { --item-tone:var(--mws-status-danger,#e27e86); }
[data-tone="neutral"] { --item-tone:var(--mws-text-muted,#788392); }
.item-icon,.secondary-icon {
display:grid;
place-items:center;
border-radius:11px;
color:var(--item-tone);
background:color-mix(in srgb,var(--item-tone) 11%,var(--mws-surface-card,#151b22));
}
.item-icon {
width:37px;
height:37px;
padding:8px;
}
.item-copy,.secondary-copy {
min-width:0;
display:flex;
flex-direction:column;
}
.item-copy small,.secondary-copy small {
font-size:8px;
line-height:1;
font-weight:800;
letter-spacing:.07em;
text-transform:uppercase;
color:var(--mws-text-muted,#788392);
}
.item-copy strong {
margin-top:5px;
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:14px;
line-height:1.12;
font-weight:800;
}
.item-copy > span:last-child {
margin-top:4px;
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
font-size:9px;
line-height:1.25;
font-weight:700;
color:var(--mws-text-secondary,#a7b0bd);
}
.item-arrow {
width:14px;
height:14px;
color:var(--mws-text-muted,#788392);
opacity:.68;
transition:transform 160ms ease,opacity 160ms ease;
}
.secondary-grid {
display:grid;
grid-template-columns:minmax(0,1.55fr) minmax(280px,.95fr);
gap:10px;
margin-top:10px;
}
.holiday-panel,.operating-panel {
min-width:0;
min-height:73px;
display:grid;
grid-template-columns:39px minmax(0,1fr) auto;
align-items:center;
gap:10px;
padding:11px 12px;
border-radius:14px;
border:1px solid var(--mws-border-subtle,rgba(255,255,255,.08));
background:color-mix(in srgb,var(--mws-surface-sunken,#10161d) 54%,transparent);
color:var(--mws-text-primary,#edf2f7);
text-align:left;
cursor:pointer;
transition:border-color 160ms ease,background 160ms ease,box-shadow 160ms ease;
}
.secondary-icon {
width:39px;
height:39px;
padding:9px;
}
.secondary-copy strong {
margin-top:4px;
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
font-family:var(--mws-font-heading,"Plus Jakarta Sans",system-ui,sans-serif);
font-size:12px;
line-height:1.18;
font-weight:800;
}
.secondary-copy > span {
margin-top:4px;
overflow:hidden;
text-overflow:ellipsis;
white-space:nowrap;
font-size:9px;
line-height:1.2;
font-weight:700;
color:var(--mws-text-secondary,#a7b0bd);
}
.holiday-action {
min-height:27px;
display:inline-flex;
align-items:center;
gap:6px;
padding:0 8px;
border-radius:9px;
border:1px solid color-mix(in srgb,var(--item-tone) 15%,transparent);
background:color-mix(in srgb,var(--item-tone) 6%,transparent);
color:var(--item-tone);
font-size:9px;
font-weight:800;
white-space:nowrap;
transition:border-color 160ms ease,background 160ms ease;
}
.holiday-action svg { width:13px;height:13px; }
.operating-status {
min-height:25px;
padding:5px 8px;
display:inline-flex;
align-items:center;
border-radius:999px;
border:1px solid color-mix(in srgb,var(--item-tone) 17%,transparent);
background:color-mix(in srgb,var(--item-tone) 7%,transparent);
color:var(--item-tone);
font-size:7.5px;
line-height:1;
font-weight:800;
letter-spacing:.045em;
}
@media (hover:hover) and (pointer:fine) {
.manage-button:hover,
.schedule-item:hover,
.holiday-panel:hover,
.operating-panel:hover {
border-color:color-mix(in srgb,var(--item-tone,var(--mws-status-info,#7bbcea)) 30%,var(--mws-border-subtle,rgba(255,255,255,.08)));
background:color-mix(in srgb,var(--item-tone,var(--mws-status-info,#7bbcea)) 7%,var(--mws-surface-sunken,#10161d));
box-shadow:inset 0 1px 0 rgba(255,255,255,.025);
}
.manage-button:hover {
background:color-mix(in srgb,var(--mws-status-info,#7bbcea) 11%,var(--mws-surface-sunken,#10161d));
}
.schedule-item:hover .item-arrow {
transform:translateX(2px);
opacity:1;
}
.holiday-panel:hover .holiday-action {
border-color:color-mix(in srgb,var(--item-tone) 28%,transparent);
background:color-mix(in srgb,var(--item-tone) 10%,transparent);
}
}
button:focus-visible {
outline:none;
box-shadow:0 0 0 3px color-mix(in srgb,var(--item-tone,var(--mws-status-info,#7bbcea)) 20%,transparent);
}
@media (max-width:1080px) {
.primary-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
.secondary-grid { grid-template-columns:1fr; }
.schedule-card {
height:auto;
min-height:354px;
}
}
@media (max-width:620px) {
.schedule-header { align-items:flex-start; }
.manage-button span:last-child { display:none; }
.manage-button { width:38px;padding:0;justify-content:center; }
.primary-grid { grid-template-columns:1fr; }
.schedule-card { min-height:unset; }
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
if (!customElements.get("mws-schedule-card")) {
customElements.define("mws-schedule-card", MwsScheduleCard);
}
window.customCards = window.customCards || [];
window.customCards.push({
type: "mws-schedule-card",
name: "MWS Schedule Card",
description: "Desktop-first global school schedule overview for MWS Smart Building.",
preview: true,
});
console.info(
`%c MWS SCHEDULE CARD %c v${MwsScheduleCard.version} `,
"background:#7E1518;color:#fff;font-weight:700;border-radius:4px 0 0 4px;padding:3px 6px",
"background:#7BBCEA;color:#10151A;font-weight:700;border-radius:0 4px 4px 0;padding:3px 6px"
);
