/*
 * MWS Weather Responsive Guard
 *
 * Applies a final responsive layer to the shared MWS weather-details dialog.
 * The dialog owns a Shadow DOM and re-renders itself when forecast data arrives,
 * so the guard watches that Shadow DOM and re-applies the mobile overrides when
 * required. This keeps the global weather UI safe inside narrow HA mobile views.
 */

const STYLE_MARKER = 'mws-weather-responsive-guard';

const RESPONSIVE_CSS = `
  :host {
    max-width: 100vw !important;
    max-inline-size: 100vw !important;
    overflow: hidden !important;
  }

  .backdrop,
  .dialog,
  .body,
  .hero,
  .metrics,
  .forecast-section,
  .tabs,
  .forecast-panel,
  .forecast-strip,
  .sun-footer {
    min-width: 0 !important;
    max-width: 100% !important;
    max-inline-size: 100% !important;
  }

  .backdrop {
    overflow: hidden !important;
  }

  .dialog {
    box-sizing: border-box !important;
  }

  .body {
    overflow-x: hidden !important;
    overscroll-behavior: contain;
  }

  .forecast-panel {
    overflow: hidden !important;
  }

  .forecast-strip {
    width: 100% !important;
    overflow-x: auto !important;
    overflow-y: hidden !important;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-x;
  }

  .metric,
  .metric-copy,
  .hero-info,
  .section-heading,
  .section-heading > div {
    min-width: 0 !important;
  }

  @media (max-width: 760px) {
    .backdrop {
      align-items: flex-end !important;
      padding:
        max(6px, env(safe-area-inset-top))
        max(6px, env(safe-area-inset-right))
        max(6px, env(safe-area-inset-bottom))
        max(6px, env(safe-area-inset-left)) !important;
    }

    .dialog {
      width: 100% !important;
      max-width: calc(100vw - 12px) !important;
      max-height: calc(100dvh - 12px) !important;
      border-radius: 22px 22px 16px 16px !important;
    }

    .header {
      min-height: 64px !important;
      padding: 12px 12px 11px 14px !important;
      gap: 10px !important;
    }

    .header h2 {
      font-size: 18px !important;
    }

    .close {
      width: 40px !important;
      height: 40px !important;
      flex: 0 0 40px !important;
      font-size: 26px !important;
    }

    .body {
      padding: 11px !important;
    }

    .hero {
      min-height: 158px !important;
      grid-template-columns: minmax(102px, 36%) minmax(0, 1fr) !important;
      gap: 5px !important;
      padding: 11px !important;
    }

    .hero-visual {
      height: 130px !important;
      overflow: hidden !important;
    }

    .hero-scene {
      width: min(138px, 38vw) !important;
      height: 126px !important;
      max-width: 100% !important;
    }

    .hero-condition {
      font-size: 12px !important;
    }

    .hero-temperature strong {
      font-size: clamp(40px, 13vw, 54px) !important;
    }

    .hero-temperature span {
      font-size: 14px !important;
    }

    .metrics {
      grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
      gap: 7px !important;
    }

    .metric {
      min-height: 61px !important;
      padding: 8px 9px !important;
      gap: 7px !important;
    }

    .metric-icon {
      width: 29px !important;
      height: 29px !important;
      flex: 0 0 29px !important;
    }

    .metric-icon svg {
      width: 16px !important;
      height: 16px !important;
    }

    .metric-copy strong {
      font-size: 10px !important;
    }

    .forecast-section {
      margin-top: 14px !important;
    }

    .section-heading {
      margin-bottom: 7px !important;
    }

    .section-heading span {
      font-size: 15px !important;
    }

    .tabs {
      width: 100% !important;
    }

    .tab {
      min-width: 0 !important;
      min-height: 35px !important;
      padding: 0 8px !important;
      white-space: nowrap !important;
      font-size: 9px !important;
    }

    .forecast-panel {
      min-height: 159px !important;
      padding: 8px !important;
    }

    .forecast-card {
      width: 88px !important;
      min-width: 88px !important;
      min-height: 137px !important;
      padding: 8px 6px 7px !important;
    }

    .forecast-icon {
      width: 72px !important;
      height: 61px !important;
    }

    .mini-scene {
      width: 70px !important;
      height: 58px !important;
    }

    .sun-footer {
      grid-template-columns: minmax(72px, auto) minmax(38px, 1fr) minmax(72px, auto) !important;
      gap: 5px !important;
      padding: 9px !important;
    }
  }

  @media (max-width: 420px) {
    .backdrop {
      align-items: stretch !important;
      padding:
        max(4px, env(safe-area-inset-top))
        max(4px, env(safe-area-inset-right))
        max(4px, env(safe-area-inset-bottom))
        max(4px, env(safe-area-inset-left)) !important;
    }

    .dialog {
      width: 100% !important;
      max-width: calc(100vw - 8px) !important;
      max-height: calc(100dvh - 8px) !important;
      border-radius: 19px 19px 13px 13px !important;
    }

    .header {
      min-height: 60px !important;
      padding: 10px 10px 9px 12px !important;
    }

    .header-kicker {
      font-size: 8px !important;
    }

    .header h2 {
      font-size: 16px !important;
    }

    .close {
      width: 37px !important;
      height: 37px !important;
      flex-basis: 37px !important;
      font-size: 24px !important;
    }

    .body {
      padding: 9px !important;
    }

    .hero {
      min-height: 142px !important;
      grid-template-columns: minmax(86px, 33%) minmax(0, 1fr) !important;
      gap: 3px !important;
      padding: 9px !important;
      border-radius: 16px !important;
    }

    .hero-visual {
      height: 112px !important;
    }

    .hero-scene {
      width: min(112px, 32vw) !important;
      height: 106px !important;
    }

    .hero-condition {
      font-size: 10px !important;
    }

    .hero-temperature {
      gap: 3px !important;
    }

    .hero-temperature strong {
      font-size: clamp(34px, 12.5vw, 46px) !important;
    }

    .hero-temperature span {
      margin-top: 4px !important;
      font-size: 12px !important;
    }

    .high-low {
      gap: 4px 8px !important;
      margin-top: 6px !important;
      font-size: 9px !important;
    }

    .source {
      margin-top: 6px !important;
      font-size: 8px !important;
    }

    .metrics {
      gap: 6px !important;
    }

    .metric {
      min-height: 57px !important;
      padding: 7px !important;
      border-radius: 11px !important;
    }

    .metric-icon {
      width: 26px !important;
      height: 26px !important;
      flex-basis: 26px !important;
      border-radius: 8px !important;
    }

    .metric-copy small {
      font-size: 7px !important;
    }

    .metric-copy strong {
      margin-top: 3px !important;
      font-size: 9px !important;
    }

    .forecast-section {
      margin-top: 12px !important;
    }

    .section-heading span {
      font-size: 14px !important;
    }

    .section-heading small {
      font-size: 8px !important;
    }

    .tab {
      min-height: 33px !important;
      padding: 0 5px !important;
      font-size: 8px !important;
    }

    .forecast-panel {
      min-height: 151px !important;
      margin-top: 6px !important;
      padding: 7px !important;
      border-radius: 14px !important;
    }

    .forecast-strip {
      gap: 6px !important;
      padding-bottom: 6px !important;
    }

    .forecast-card {
      width: 80px !important;
      min-width: 80px !important;
      min-height: 131px !important;
      border-radius: 12px !important;
    }

    .forecast-icon {
      width: 65px !important;
      height: 56px !important;
    }

    .mini-scene {
      width: 63px !important;
      height: 53px !important;
    }

    .sun-footer {
      min-height: 62px !important;
      grid-template-columns: minmax(68px, auto) minmax(28px, 1fr) minmax(68px, auto) !important;
      gap: 3px !important;
      padding: 7px !important;
      border-radius: 14px !important;
    }

    .sun-footer small {
      font-size: 6.5px !important;
    }

    .sun-footer strong {
      font-size: 10px !important;
    }

    .track-sun {
      width: 25px !important;
      height: 25px !important;
    }
  }

  @media (max-width: 340px) {
    .metrics {
      grid-template-columns: 1fr !important;
    }

    .hero {
      grid-template-columns: 92px minmax(0, 1fr) !important;
    }

    .hero-scene {
      width: 96px !important;
    }

    .sun-track {
      display: none !important;
    }

    .sun-footer {
      grid-template-columns: 1fr 1fr !important;
    }
  }
`;

const trackedDialogs = new WeakSet();

function ensureResponsiveStyle(dialog) {
  const root = dialog?.shadowRoot;
  if (!root) return;

  if (!root.querySelector(`style[data-${STYLE_MARKER}]`)) {
    const style = document.createElement('style');
    style.dataset[STYLE_MARKER.replaceAll('-', '')] = '';
    // setAttribute keeps the selector stable even though dataset normalises names.
    style.setAttribute(`data-${STYLE_MARKER}`, '');
    style.textContent = RESPONSIVE_CSS;
    root.appendChild(style);
  }

  if (trackedDialogs.has(dialog)) return;
  trackedDialogs.add(dialog);

  const shadowObserver = new MutationObserver(() => ensureResponsiveStyle(dialog));
  shadowObserver.observe(root, { childList: true });
}

function inspectNode(node) {
  if (!(node instanceof Element)) return;

  if (node.matches('mws-weather-details-dialog')) {
    ensureResponsiveStyle(node);
  }

  node.querySelectorAll?.('mws-weather-details-dialog').forEach(ensureResponsiveStyle);
}

export function installMwsWeatherResponsiveGuard() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;

  const start = () => {
    document.querySelectorAll('mws-weather-details-dialog').forEach(ensureResponsiveStyle);

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach(inspectNode);
      }
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
}

installMwsWeatherResponsiveGuard();
