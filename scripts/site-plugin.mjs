// What vite does with the lists of the site:
//
//   src/data/counts.js   becomes the bare numbers, so that a page that only says
//                        "55 games" does not download the list of games
//   src/tools/names.js   becomes the bare names, for the same reason
//   sitemap.xml          is written next to index.html
import path from 'node:path'
import { build } from 'esbuild'

const PLAIN = ['/src/data/counts.js', '/src/tools/names.js']
const here = (file) => new URL(file, import.meta.url)

export default function siteLists() {
  return {
    name: 'site-lists',
    async transform(_, id) {
      const file = id.split('?')[0]
      if (!PLAIN.some((name) => file.endsWith(name))) return null
      const { outputFiles, metafile } = await build({ entryPoints: [file], bundle: true, write: false, format: 'esm', metafile: true })
      for (const f of Object.keys(metafile.inputs)) this.addWatchFile(path.resolve(f).replaceAll('\\', '/'))
      const all = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
      return { code: Object.entries(all).map(([name, value]) => `export const ${name} = ${JSON.stringify(value)}`).join('\n'), map: null }
    },
    async generateBundle() {
      const { sitemapXml } = await import(here('./site-map.mjs').href)
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() })
    },
  }
}
