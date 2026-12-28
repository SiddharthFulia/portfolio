import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  base: '/',
  // Only index.html is an entry. Without this the dev server also crawls the
  // prebuilt apps under public/ looking for dependencies.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    port: 3000,
  },
})
