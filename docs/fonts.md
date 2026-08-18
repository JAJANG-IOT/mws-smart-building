# MWS Fonts

MWS uses the following typography families:

- **Plus Jakarta Sans** for display, headings and labels
- **Nunito Sans** for body text
- **Lora** for optional editorial/quote accents
- system monospace fallbacks for technical values

The font-family tokens themselves live in:

- `themes/mws_dashboard.yaml`
- `themes/mws_haos_ui.yaml`

The global web-font loader lives in:

- `www/mws/core/mws-font-loader.js`

## Home Assistant deployment

Copy the repository file to:

`/config/www/mws/core/mws-font-loader.js`

Then add the loader to `configuration.yaml` under the existing `frontend:` section:

```yaml
frontend:
  themes: !include_dir_merge_named themes
  extra_module_url:
    - /hacsfiles/lovelace-card-mod/card-mod.js
    - /local/mws/core/mws-font-loader.js?v=1.0.0
```

Do not create a second `frontend:` block if one already exists.

Run **Check configuration**, restart Home Assistant, then hard-refresh the browser / Companion App frontend.

## Migration from the legacy CSS loader

The previous file used a Google Fonts `@import` and also re-declared MWS typography variables. Those variables are now maintained centrally in the MWS themes, so the new loader only loads the web fonts and applies font smoothing.

After the new loader has been tested successfully:

1. remove any Lovelace/resource reference to the legacy `mws_haos_fonts_final.css` / `mws_haos_fonts.css` file;
2. remove the legacy CSS file from `/config/www/`;
3. keep only the Git-managed loader above.

Do not delete the legacy CSS before confirming the new module loads correctly.

## Current hosting model

Version 1.0.0 intentionally preserves the existing Google Fonts dependency so the migration changes only the loading mechanism, not typography or font files.

A future release may self-host WOFF2 files under `www/mws/fonts/` if offline operation or removal of the Google Fonts dependency is desired.
