import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const entry = fileURLToPath(new URL('../www/mws/mws-global.entry.js', import.meta.url))
const outDir = fileURLToPath(new URL('../www/mws/dist', import.meta.url))

export default defineConfig({
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
  },
  build: {
    lib: {
      entry,
      formats: ['es'],
      fileName: () => 'mws-global.js',
    },
    outDir,
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: true,
    rolldownOptions: {
      output: {
        codeSplitting: false,
      },
    },
  },
})
