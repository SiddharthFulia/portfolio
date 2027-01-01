import { readFile } from 'node:fs/promises'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import siteLists, { iconSet } from './scripts/site-plugin.mjs'
import algorithmLists from './scripts/algorithms/plugin.mjs'

// The dev server's esbuild can't read `import … with { type: 'json' }`, and needs no such words for .json.
const jsonImports = {
  name: 'json-imports',
  setup(build) {
    build.onLoad({ filter: /pdf-lib[\\/]es[\\/]packages[\\/]standard-fonts[\\/]\w+\.js$/ }, async ({ path }) => ({ contents: (await readFile(path, 'utf8')).replace(/ with \{ type: 'json' \}/g, ''), loader: 'js' }))
  },
}

export default defineConfig({
  plugins: [react(), siteLists(), iconSet(), algorithmLists()],
  assetsInclude: ['**/*.glb'],
  base: '/',
  // Every worker here is started as a module. Built as one, it can fetch what it needs when it needs it:
  // the one that trains (src/ml/core/worker.js) loads only the model that was chosen.
  // In a folder of their own, because a part that the page uses too would get the same name twice.
  worker: { format: 'es', rollupOptions: { output: { entryFileNames: 'assets/work/[name]-[hash].js', chunkFileNames: 'assets/work/[name]-[hash].js' } } },
  // Only index.html is an entry. Without this the dev server also crawls the
  // prebuilt apps under public/ looking for dependencies.
  optimizeDeps: { entries: ['index.html'], esbuildOptions: { plugins: [jsonImports] } },
  server: {
    port: 3000,
  },
})
