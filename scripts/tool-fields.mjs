// Which settings of a tool can be filled in by its address, for scripts/llms.mjs:
//
//   /tools/loan-calculator?sum=250000&rate=8.5&years=20
//
// The page of a tool reads them from the fields of its kit (src/tools/parts/values.js,
// inAddress in kits/design/studio.jsx), so they are taken from there. The kits are
// made for the browser: here everything that isn't our own code is a stand-in that
// does nothing, which is enough to read what a kit says about itself.
import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { OWN_TOOLS, exportName } from '../src/tools/registry.js'

const root = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/')
const NOTHING = 'const it = new Proxy(function () {}, { get: (_, k) => (k === "then" ? undefined : k === Symbol.toPrimitive ? () => "" : k === Symbol.iterator ? function* () {} : it), getPrototypeOf: () => it, apply: () => it, construct: () => it }); module.exports = it'
const onlyOurs = {
  name: 'only-ours',
  setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => (a.kind === 'entry-point' || (/^(\.|\/|[A-Z]:)/.test(a.path) && !/\?|\.(?!jsx?$|json$)\w+$/.test(a.path)) ? null : { path: a.path, namespace: 'nothing' }))
    b.onLoad({ filter: /.*/, namespace: 'nothing' }, () => ({ contents: NOTHING, loader: 'js' }))
  },
}

/** The exports of some of our own files, as one object per file. */
export async function readOurs(files) {
  const contents = files.map((f, i) => `export * as f${i} from ${JSON.stringify(root + f)}`).join('\n')
  const { outputFiles } = await build({ stdin: { contents, resolveDir: root }, bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', define: { 'import.meta.env': '{}' }, logLevel: 'silent', plugins: [onlyOurs] })
  try {
    const all = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
    return files.map((_, i) => all[`f${i}`])
  } catch (e) { throw new Error(`our own files can't be read outside a browser: ${e.message}`) }
}

const plain = (v) => typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length < 60 && !v.includes('\n')) || (Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string'))

/** slug → [{ id, label, type, options, min, max, usual }]; `usual` is what it starts with, where nothing else says what it may be. Tools without any are left out. */
export async function toolFields() {
  // names as they are written: on Windows zones.js would pass for Zones.jsx
  const there = new Set(readdirSync(`${root}src/tools/kits`, { recursive: true }).map((f) => f.replaceAll('\\', '/')))
  const kits = [...new Set(OWN_TOOLS.map((t) => t.kit.split('#')[0]))].map((k) => [k, `src/tools/kits/${k}.${there.has(`${k}.js`) ? 'js' : 'jsx'}`])
  const read = await readOurs(kits.map(([, file]) => file))
  const kitAt = new Map(kits.map(([k], i) => [k, read[i]]))
  const out = new Map()
  for (const t of OWN_TOOLS) {
    const def = kitAt.get(t.kit.split('#')[0])[exportName(t)]
    if (!def || t.secret) continue // what is typed into a secret tool belongs in no address
    const fields = (typeof def.fields === 'function' ? def.fields([]) : def.fields) ?? []
    // a hidden field has a control of its own on the page: only what it starts with shows what it takes
    const list = fields.length ? fields.filter((f) => !f.hidden || (plain(f.default) && f.default !== '')).map((f) => ({ id: f.id, label: typeof f.label === 'string' ? f.label : '', type: f.type, options: f.type === 'choice' ? f.options.map((o) => String(o[0])) : null, min: f.min, max: f.max, usual: f.hidden ? String(f.default) : null }))
      : def.given ? Object.entries(def.start).filter(([, v]) => plain(v)).map(([id, v]) => ({ id, usual: String(v) })) : []
    if (list.length) out.set(t.slug, list)
  }
  return out
}
