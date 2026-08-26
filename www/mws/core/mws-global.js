/*
 * MWS Global Design Foundation
 * Version: 1.0.1
 *
 * Shared visual/runtime primitives for MWS Smart Building.
 * This is intentionally framework-agnostic so the same source can be used by:
 * - Home Assistant custom Lovelace cards
 * - the React custom panel/frontend
 * - future MWS UI modules
 *
 * Keep feature/business logic out of this file. It should only contain shared
 * tokens, icons, formatting helpers and small UI primitives.
 */

export const MWS_GLOBAL_VERSION = "1.0.1";

export const MWS_TOKENS = Object.freeze({
  font: {
    display: 'var(--mws-font-display, "Plus Jakarta Sans", system-ui, sans-serif)',
    heading: 'var(--mws-font-heading, "Plus Jakarta Sans", system-ui, sans-serif)',
    body: 'var(--mws-font-body, "Nunito Sans", system-ui, sans-serif)',
    mono: 'var(--mws-font-mono, "SFMono-Regular", Consolas, monospace)',
  },
  surface: {
    base: 'var(--mws-surface-base, #0a0f14)',
    card: 'var(--mws-surface-card, #151b22)',
    elevated: 'var(--mws-surface-elevated, #1b232c)',
    sunken: 'var(--mws-surface-sunken, #10161c)',
  },
  text: {
    primary: 'var(--mws-text-primary, #edf2f7)',
    secondary: 'var(--mws-text-secondary, #a7b0bd)',
    tertiary: 'var(--mws-text-tertiary, #8995a3)',
    muted: 'var(--mws-text-muted, #788392)',
  },
  border: {
    subtle: 'var(--mws-border-subtle, rgba(255,255,255,.08))',
    default: 'var(--mws-border-default, rgba(255,255,255,.14))',
    strong: 'var(--mws-border-strong, rgba(255,255,255,.22))',
  },
  status: {
    success: 'var(--mws-status-success, #7FA779)',
    info: 'var(--mws-status-info, #6EAED8)',
    warning: 'var(--mws-status-warning, #D4A64D)',
    danger: 'var(--mws-status-danger, #D96F78)',
  },
  brand: {
    primary: 'var(--mws-brand-primary, #7E1518)',
    gold: 'var(--mws-brand-gold, #C9952D)',
  },
});

export const MWS_TONES = Object.freeze({
  neutral: { color: MWS_TOKENS.text.secondary, soft: 'rgba(137,149,163,.10)' },
  info: { color: MWS_TOKENS.status.info, soft: 'rgba(110,174,216,.13)' },
  success: { color: MWS_TOKENS.status.success, soft: 'rgba(127,167,121,.13)' },
  warning: { color: MWS_TOKENS.status.warning, soft: 'rgba(212,166,77,.14)' },
  danger: { color: MWS_TOKENS.status.danger, soft: 'rgba(217,111,120,.12)' },
  gold: { color: MWS_TOKENS.brand.gold, soft: 'rgba(201,149,45,.12)' },
});

/*
 * SVG bodies use a shared 24x24 viewBox and stroke-based visual language.
 * Existing paths are consolidated from the current MWS card library; missing
 * product/navigation icons are added here so new UIs do not invent ad-hoc
 * unicode symbols.
 */
export const MWS_ICONS = Object.freeze({
  home: '<path d="M3.5 11.2 12 4l8.5 7.2"/><path d="M5.5 10.2V20h13v-9.8M9.5 20v-6h5v6"/>',
  building: '<path d="M4 21V7l8-4 8 4v14"/><path d="M8 10h2M14 10h2M8 14h2M14 14h2M8 18h2M14 18h2"/><path d="M2 21h20"/>',
  monitor: '<rect x="3.5" y="4.5" width="17" height="11" rx="2"/><path d="M8 20h8M10 15.5V20M14 15.5V20"/><path d="M7 8h4M7 11h7"/>',
  tools: '<path d="M14.7 6.3a4.5 4.5 0 0 0-5.8 5.8L3.7 17.3a2.1 2.1 0 1 0 3 3l5.2-5.2a4.5 4.5 0 0 0 5.8-5.8l-2.6 2.6-3-3 2.6-2.6Z"/><path d="m14.2 14.2 6 6"/>',
  room: '<path d="M4 20V8l8-4 8 4v12"/><path d="M9 20v-6h6v6M8 10h.01M16 10h.01"/>',
  rooms: '<rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="8" height="7" rx="1.5"/><rect x="13" y="13" width="8" height="7" rx="1.5"/>',
  book: '<path d="M4 5.5c3.4-.8 5.9-.2 8 1.5v12c-2.1-1.7-4.6-2.3-8-1.5v-12Z"/><path d="M20 5.5c-3.4-.8-5.9-.2-8 1.5v12c2.1-1.7 4.6-2.3 8-1.5v-12Z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><path d="M8 13h3M8 16h6"/>',
  schedule: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M8 3v4M16 3v4M3.5 9h17"/><circle cx="14.5" cy="14.5" r="3"/><path d="M14.5 13v2l1.2.7"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.2 2"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M9 2h6M12 5v2M18 7l1.5-1.5"/><path d="M12 13h4"/>',
  overtime: '<circle cx="11" cy="12" r="7.5"/><path d="M11 8v4l2.8 1.8M18.5 16.5V22M15.75 19.25h5.5"/>',
  light: '<path d="M9 18h6M10 21h4"/><path d="M8.5 14.5A6 6 0 1 1 15.5 14.5C14.5 15.3 14 16 14 17h-4c0-1-.5-1.7-1.5-2.5Z"/>',
  snow: '<path d="M12 2v20M4.2 6.5l15.6 11M19.8 6.5l-15.6 11"/><path d="m9.5 4 2.5 2 2.5-2M9.5 20l2.5-2 2.5 2"/>',
  shield: '<path d="M12 3 19 6v5.2c0 4.4-2.8 7.8-7 9.8-4.2-2-7-5.4-7-9.8V6l7-3Z"/><path d="m9 12 2 2 4-4"/>',
  alert: '<path d="M12 3 2.8 20h18.4L12 3Z"/><path d="M12 9v5M12 17v.01"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  power: '<path d="M12 2v9"/><path d="M7 5.5a8 8 0 1 0 10 0"/>',
  energy: '<path d="M13.5 2.5 5.8 13h5.4l-.7 8.5L18.2 11h-5.4l.7-8.5Z"/>',
  occupancy: '<circle cx="9" cy="8" r="3"/><path d="M3.8 19c.5-3.4 2.3-5.2 5.2-5.2s4.7 1.8 5.2 5.2"/><circle cx="17" cy="9" r="2"/><path d="M15.2 14.4c2.7-.5 4.6.9 5 3.6"/>',
  automation: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  restore: '<path d="M20 6v5h-5"/><path d="M4 18v-5h5"/><path d="M18.4 9A7 7 0 0 0 6.1 5.8L4 8"/><path d="M5.6 15A7 7 0 0 0 17.9 18.2L20 16"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 13.5v-3l-2-.4a7 7 0 0 0-.7-1.7l1.1-1.7-2.1-2.1-1.7 1.1A7 7 0 0 0 12 5l-.4-2h-3l-.4 2a7 7 0 0 0-1.7.7L4.8 4.6 2.7 6.7l1.1 1.7a7 7 0 0 0-.7 1.7l-2 .4v3l2 .4a7 7 0 0 0 .7 1.7l-1.1 1.7 2.1 2.1 1.7-1.1a7 7 0 0 0 1.7.7l.4 2h3l.4-2a7 7 0 0 0 1.7-.7l1.7 1.1 2.1-2.1-1.1-1.7a7 7 0 0 0 .7-1.7z"/>',
  diagnostics: '<path d="M4 19V9M10 19V5M16 19v-7M22 19V3"/>',
  weather: '<path d="M7 17.5h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.3 8.2 4.7 4.7 0 0 0 7 17.5Z"/><path d="M8.2 5.1 7 3.5M4.8 7.3 2.8 6.8M11 4V1.8"/>',
  humidity: '<path d="M12 2.8s6 6.7 6 11.3a6 6 0 1 1-12 0C6 9.5 12 2.8 12 2.8Z"/><path d="M9.5 15.5c.5 1.2 1.4 1.8 2.7 1.8"/>',
  wind: '<path d="M3 8h10.5a2.5 2.5 0 1 0-2.1-3.9M3 12h15a2.5 2.5 0 1 1-2.1 3.9M3 16h7"/>',
  visibility: '<path d="M2.5 12s3.4-5 9.5-5 9.5 5 9.5 5-3.4 5-9.5 5-9.5-5-9.5-5Z"/><circle cx="12" cy="12" r="2.5"/>',
  pressure: '<circle cx="12" cy="12" r="8.5"/><path d="M12 12 16 8M7 16h10"/>',
  cloud: '<path d="M6.5 18h10a4 4 0 0 0 .7-7.94A6 6 0 0 0 5.9 8.6 4.8 4.8 0 0 0 6.5 18Z"/>',
  fullscreen: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  fullscreenExit: '<path d="M3 8h5V3M21 8h-5V3M3 16h5v5M21 16h-5v5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  arrow: '<path d="M5 12h14M14 7l5 5-5 5"/>',
  chevronRight: '<path d="m9 5 7 7-7 7"/>',
});

export function mwsIconBody(name) {
  return MWS_ICONS[name] || MWS_ICONS.settings;
}

export function mwsIconSvg(name, options = {}) {
  const {
    size = 24,
    strokeWidth = 1.8,
    className = "",
    title = "",
  } = options;
  const safeClass = String(className).replace(/[^a-zA-Z0-9 _-]/g, "");
  const aria = title
    ? `role="img" aria-label="${String(title).replaceAll('"', '&quot;')}"`
    : 'aria-hidden="true"';

  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="${safeClass}" ${aria} fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${mwsIconBody(name)}</svg>`;
}

export function mwsFormatTime(value, fallback = "—") {
  const raw = String(value ?? "");
  if (!raw || ["unknown", "unavailable", "00:00:00"].includes(raw.toLowerCase())) return fallback;
  const match = raw.match(/(\d{1,2}):(\d{2})/);
  if (!match) return raw;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function mwsFormatBoolean(value, onLabel = "ON", offLabel = "OFF") {
  const normalized = typeof value === "string" ? value.toLowerCase() === "on" : Boolean(value);
  return normalized ? onLabel : offLabel;
}

export function mwsStateTone(state, options = {}) {
  const normalized = String(state ?? "").toLowerCase();
  const success = options.success || ["on", "active", "running", "healthy", "open"];
  const warning = options.warning || ["warning", "overtime", "manual", "pending"];
  const danger = options.danger || ["unavailable", "offline", "error", "critical"];
  if (danger.some((item) => normalized.includes(String(item).toLowerCase()))) return "danger";
  if (warning.some((item) => normalized.includes(String(item).toLowerCase()))) return "warning";
  if (success.some((item) => normalized.includes(String(item).toLowerCase()))) return "success";
  return "neutral";
}

export const MWS_GLOBAL = {
  version: MWS_GLOBAL_VERSION,
  tokens: MWS_TOKENS,
  tones: MWS_TONES,
  icons: MWS_ICONS,
  iconBody: mwsIconBody,
  iconSvg: mwsIconSvg,
  formatTime: mwsFormatTime,
  formatBoolean: mwsFormatBoolean,
  stateTone: mwsStateTone,
};

if (typeof globalThis !== "undefined") {
  globalThis.MWS = Object.assign(globalThis.MWS || {}, MWS_GLOBAL);
}

console.info(`[MWS Global] v${MWS_GLOBAL_VERSION} ready`);
