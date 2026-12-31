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
  // Only index.html is an entry. Without this the dev server also crawls the
  // prebuilt apps under public/ looking for dependencies.
  optimizeDeps: { entries: ['index.html'], esbuildOptions: { plugins: [jsonImports] } },
  server: {
    port: 3000,
  },
})
