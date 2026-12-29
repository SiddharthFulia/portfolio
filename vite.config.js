import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import siteLists from './scripts/site-plugin.mjs'

export default defineConfig({
  plugins: [react(), siteLists()],
  assetsInclude: ['**/*.glb'],
  base: '/',
  // Only index.html is an entry. Without this the dev server also crawls the
  // prebuilt apps under public/ looking for dependencies.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    port: 3000,
  },
})
