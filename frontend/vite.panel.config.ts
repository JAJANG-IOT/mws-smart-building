import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  // React packages still contain process.env.NODE_ENV checks in their browser
  // bundles. Home Assistant's custom panel runtime has no Node `process`
  // global, so replace the check at build time.
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    assetsInlineLimit: 100_000_000,
    lib: {
      entry: fileURLToPath(new URL('./src/panel.tsx', import.meta.url)),
      formats: ['es'],
      fileName: () => 'mws-building-panel.js',
    },
    outDir: 'dist-panel',
    emptyOutDir: true,
    cssCodeSplit: false,
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
})
