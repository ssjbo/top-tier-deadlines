import { defineConfig } from 'vite'
import { copyPublic } from './scripts/public-files'
export default defineConfig({
  base: './',
  build: { copyPublicDir: false },
  plugins: [{ name: 'copy-tracker-assets', apply: 'build', writeBundle: copyPublic }],
})
