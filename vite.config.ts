import { defineConfig } from 'vite'

export default defineConfig({
  // Relative paths, so the built game works from any folder or host.
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
})
