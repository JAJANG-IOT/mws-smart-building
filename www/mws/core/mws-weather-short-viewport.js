/*
 * MWS Weather Short-Viewport Guard
 *
 * Complements the width-based responsive guard for phones used in landscape
 * or other short browser viewports. The weather dialog remains internally
 * scrollable, but its header and hero no longer consume most of the screen.
 */

const STYLE_MARKER = 'mws-weather-short-viewport';

const SHORT_VIEWPORT_CSS = `
  @media (orientation: landscape) and (max-height: 520px) {
    .backdrop {
      align-items: stretch !important;
      justify-content: center !important;
      padding:
        max(4px, env(safe-area-inset-top))
        max(4px, env(safe-area-inset-right))
        max(4px, env(safe-area-inset-bottom))
        max(4px, env(safe-area-inset-left)) !important;
    }

    .dialog {
      width: min(920px, calc(100vw - 8px)) !important;
      max-width: calc(100vw - 8px) !important;
      height: calc(100dvh - 8px) !important;
      max-height: calc(100dvh - 8px) !important;
      border-radius: 18px !important;
    }

    .header {
      min-height: 52px !important;
      padding: 7px 10px 7px 13px !important;
    }

    .header-kicker {
      margin-bottom: 2px !important;
      font-size: 7px !important;
    }

    .header h2 {
      font-size: 16px !important;
    }

    .close {
      width: 36px !important;
      height: 36px !important;
      flex: 0 0 36px !important;
      font-size: 23px !important;
    }

    .body {
      padding: 8px !important;
      overflow-y: auto !important;
      overflow-x: hidden !important;
    }

    .hero {
      min-height: 116px !important;
      grid-template-columns: minmax(145px, 31%) minmax(0, 1fr) !important;
      gap: 8px !important;
      padding: 8px 12px !important;
      border-radius: 15px !important;
    }

    .hero-visual {
      height: 102px !important;
      overflow: hidden !important;
    }

    .hero-scene {
      width: 130px !important;
      height: 100px !important;
      max-width: 100% !important;
    }

    .hero-condition {
      margin-bottom: 1px !important;
      font-size: 11px !important;
    }

    .hero-temperature strong {
      font-size: 43px !important;
    }

    .hero-temperature span {
      margin-top: 4px !important;
      font-size: 13px !important;
    }

    .high-low {
      margin-top: 5px !important;
      font-size: 8px !important;
    }

    .source {
      margin-top: 4px !important;
      font-size: 8px !important;
    }

    .metrics {
      grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
      gap: 5px !important;
      margin-top: 7px !important;
    }

    .metric {
      min-height: 49px !important;
      gap: 5px !important;
      padding: 6px 7px !important;
      border-radius: 10px !important;
    }

    .metric-icon {
      width: 25px !important;
      height: 25px !important;
      flex: 0 0 25px !important;
      border-radius: 7px !important;
    }

    .metric-icon svg {
      width: 14px !important;
      height: 14px !important;
    }

    .metric-copy small {
      font-size: 6.5px !important;
    }

    .metric-copy strong {
      margin-top: 2px !important;
      font-size: 8.5px !important;
    }

    .forecast-section {
      margin-top: 9px !important;
    }

    .section-heading {
      margin-bottom: 5px !important;
    }

    .section-heading span {
      font-size: 14px !important;
    }

    .section-heading small {
      margin-top: 1px !important;
      font-size: 7px !important;
    }

    .tabs {
      padding: 2px !important;
      border-radius: 10px !important;
    }

    .tab {
      min-height: 30px !important;
      padding: 0 9px !important;
      font-size: 8px !important;
    }

    .forecast-panel {
      min-height: 127px !important;
      margin-top: 5px !important;
      padding: 6px !important;
      border-radius: 12px !important;
    }

    .forecast-strip {
      gap: 5px !important;
      padding-bottom: 5px !important;
    }

    .forecast-card {
      width: 76px !important;
      min-width: 76px !important;
      min-height: 112px !important;
      padding: 6px 5px !important;
      border-radius: 10px !important;
    }

    .forecast-day {
      min-height: 14px !important;
      font-size: 8px !important;
    }

    .forecast-icon {
      width: 62px !important;
      height: 48px !important;
    }

    .mini-scene {
      width: 60px !important;
      height: 47px !important;
    }

    .forecast-temp {
      font-size: 11px !important;
    }

    .forecast-temp small,
    .forecast-rain {
      font-size: 7px !important;
    }

    .sun-footer {
      min-height: 48px !important;
      margin-top: 7px !important;
      padding: 6px 9px !important;
      border-radius: 11px !important;
    }

    .sun-footer small {
      font-size: 6.5px !important;
    }

    .sun-footer strong {
      margin-top: 2px !important;
      font-size: 10px !important;
    }

    .sun-track {
      height: 24px !important;
    }

    .track-sun {
      width: 23px !important;
      height: 23px !important;
    }
  }
`;

const trackedDialogs = new WeakSet();

function ensureShortViewportStyle(dialog) {
  const root = dialog?.shadowRoot;
  if (!root) return;

  if (!root.querySelector(`style[data-${STYLE_MARKER}]`)) {
    const style = document.createElement('style');
    style.setAttribute(`data-${STYLE_MARKER}`, '');
    style.textContent = SHORT_VIEWPORT_CSS;
    root.appendChild(style);
  }

  if (trackedDialogs.has(dialog)) return;
  trackedDialogs.add(dialog);

  const shadowObserver = new MutationObserver(() => ensureShortViewportStyle(dialog));
  shadowObserver.observe(root, { childList: true });
}

function inspectNode(node) {
  if (!(node instanceof Element)) return;

  if (node.matches('mws-weather-details-dialog')) {
    ensureShortViewportStyle(node);
  }

  node.querySelectorAll?.('mws-weather-details-dialog').forEach(ensureShortViewportStyle);
}

export function installMwsWeatherShortViewportGuard() {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;

  const start = () => {
    document.querySelectorAll('mws-weather-details-dialog').forEach(ensureShortViewportStyle);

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

installMwsWeatherShortViewportGuard();
