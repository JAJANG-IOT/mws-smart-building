/*
 * MWS Font Loader
 * Version: 1.0.0
 *
 * Loads the MWS web fonts globally for Home Assistant.
 * Typography tokens remain defined in the MWS themes.
 *
 * Load through Home Assistant frontend.extra_module_url:
 *   /local/mws/core/mws-font-loader.js?v=1.0.0
 */

(() => {
  const FONT_STYLESHEET_ID = "mws-google-fonts";
  const SMOOTHING_STYLE_ID = "mws-font-smoothing";

  const GOOGLE_FONTS_URL =
    "https://fonts.googleapis.com/css2?family=Lora:ital,wght@1,500&family=Nunito+Sans:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap";

  const addPreconnect = (href, crossOrigin = false) => {
    if (document.head.querySelector(`link[rel=\"preconnect\"][href=\"${href}\"]`)) return;

    const link = document.createElement("link");
    link.rel = "preconnect";
    link.href = href;
    if (crossOrigin) link.crossOrigin = "anonymous";
    document.head.appendChild(link);
  };

  if (!document.getElementById(FONT_STYLESHEET_ID)) {
    addPreconnect("https://fonts.googleapis.com");
    addPreconnect("https://fonts.gstatic.com", true);

    const stylesheet = document.createElement("link");
    stylesheet.id = FONT_STYLESHEET_ID;
    stylesheet.rel = "stylesheet";
    stylesheet.href = GOOGLE_FONTS_URL;
    stylesheet.dataset.mws = "font-loader";
    document.head.appendChild(stylesheet);
  }

  if (!document.getElementById(SMOOTHING_STYLE_ID)) {
    const style = document.createElement("style");
    style.id = SMOOTHING_STYLE_ID;
    style.textContent = `
      html,
      body {
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        text-rendering: optimizeLegibility;
      }
    `;
    document.head.appendChild(style);
  }

  document.documentElement.dataset.mwsFontLoader = "1.0.0";
})();
