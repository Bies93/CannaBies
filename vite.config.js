export default {
  base: './',
  optimizeDeps: { entries: ['index.html'] },
  server: { port: 4178, strictPort: true, watch: { ignored: ['**/work/**', '**/CannaBies.html'] } },
  preview: { port: 4177, strictPort: true },
  build: { chunkSizeWarningLimit: 1800 },
}
