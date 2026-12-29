// What vite does with the lists in src/data: counts.js becomes the bare numbers, so
// that a page that only says "55 games" does not download the list of games.
import path from 'node:path'
import { build } from 'esbuild'

const COUNTS = '/src/data/counts.js'

export default function siteLists() {
  return {
    name: 'site-lists',
    async transform(_, id) {
      const file = id.split('?')[0]
      if (!file.endsWith(COUNTS)) return null
      const { outputFiles, metafile } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', metafile: true })
      for (const f of Object.keys(metafile.inputs)) this.addWatchFile(path.resolve(f).replaceAll('\\', '/'))
      const all = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
      return { code: Object.entries(all).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`).join('\n'), map: null }
    },
  }
}
