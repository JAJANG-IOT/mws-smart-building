# Final V2 RC1 patch before freeze

One visual correction remains from the latest mobile review.

In `frontend/src/styles/v2-responsive-core.css`, inside the mobile container rule (`@container mws-panel (max-width: 599px)`), change the Room User hero-side columns from the asymmetric layout to equal columns.

Replace:

```css
.ruv2-hero-side {
  display: grid !important;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, .75fr) !important;
  gap: 7px !important;
}
```

with:

```css
.ruv2-hero-side {
  display: grid !important;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 7px !important;
}
```

Then update `frontend/haos/panel_custom.yaml` to:

```yaml
module_url: /local/mws-building/mws-building-panel.js?v=20260902-v2-rc1
```

Build:

```powershell
cd frontend
npm run build:haos
```

This becomes the V2 RC1 visual baseline.
