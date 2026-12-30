// What vite does with the lists of the site:
//
//   src/data/counts.js   becomes the bare numbers, so that a page that only says
//                        "55 games" does not download the list of games
//   src/tools/names.js   becomes the bare names, for the same reason
//   sitemap.xml          is written next to index.html, with the parts it names
//   every address        gets its own HTML file (page-heads.mjs)
//   llms.txt, *.md       so are the lists for AI assistants (scripts/llms.mjs)
//   src/tools/icons/     gets icons of its own (iconSet, at the end)
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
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
      const { sitemapFiles } = await import(here('./site-map.mjs').href)
      for (const [fileName, source] of Object.entries(sitemapFiles())) this.emitFile({ type: 'asset', fileName, source })
      const { llmsFiles } = await import(here('./llms.mjs').href)
      for (const [fileName, source] of Object.entries(await llmsFiles())) this.emitFile({ type: 'asset', fileName, source })
    },
    writeBundle: async ({ dir }) => (await import(here('./page-heads.mjs').href)).writePages(dir),
  }
}

// An icon that several pages use becomes a file of its own, half a kilobyte each.
// The lists in src/tools/icons name so many of them that /tools had to ask for
// seventy files. With "?set" they get copies that nothing else uses, and those
// end up together in one file.
export function iconSet() {
  const all = path.join(path.dirname(createRequire(import.meta.url).resolve('lucide-react/package.json')), 'dist/esm').replaceAll('\\', '/')
  const files = new Map()
  const fileOf = (name) => {
    if (!files.size) for (const [, names, file] of readFileSync(`${all}/lucide-react.mjs`, 'utf8').matchAll(/export \{([^}]+)\} from '\.\/(icons\/[^']+)'/g)) for (const [, n] of names.matchAll(/default as (\w+)/g)) files.set(n, file)
    if (!files.has(name)) throw new Error(`lucide-react has no icon ${name}`)
    return `${all}/${files.get(name)}?set`
  }
  return {
    name: 'icon-set',
    apply: 'build',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/src\/tools\/icons\/\w+\.js$/.test(id)) return null
      return { code: code.replace(/import \{([^}]+)\} from "lucide-react";/, (_, names) => names.split(',').map((n) => n.trim()).filter(Boolean)
        .map((n) => { const [name, as = name] = n.split(/\s+as\s+/); return `import ${as} from "${fileOf(name)}";` }).join('\n')), map: null }
    },
  }
}
