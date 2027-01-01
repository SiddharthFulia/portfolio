// The lists of the algorithm library for the browser, made from the files in
// src/algorithms/problems when the site is built:
//
//   virtual:algorithms/counts       how many there are, by section and level. TOTAL counts each once,
//                                   a section also those that are at home in another one
//   virtual:algorithms/parts        topic → its parts, [id, title, how many], and where guests are
//                                   among them a fourth: how many are at home in the topic
//   virtual:algorithms/names        a short row for each (src/algorithms/entry.js)
//   virtual:algorithms/words        its other names, in the same order, for the search
//   virtual:algorithms/sections     section → its problems with their sentences, guests too:
//                                   `section` is their home, `part` the place they have in this one
//   virtual:algorithms/topics       topic page → the problems that belong to it, by the same rows
//   virtual:algorithms/shards       address → the file of the problem and its neighbours,
//                                   cut into small files, so that no page has to
//                                   download the addresses of thousands
//
// The problem files themselves do not go through the bundler: a thousand of them
// need more memory than Node has. Each is made small and laid beside the bundles
// as it is, which works because a problem file imports nothing.
import { readFile } from 'node:fs/promises'
import { transformWithEsbuild } from 'vite'
import { bestTime } from '../../src/algorithms/cost.js'
import { LEVELS, SECTIONS } from '../../src/algorithms/sections.js'
import { otherNames, packed, shardOf } from '../../src/algorithms/entry.js'
import { allProblems, partsOf, relatedTo } from './files.mjs'

const NAME = 'virtual:algorithms/', INSIDE = '\0algorithms/'
const PER_SHARD = 48
const js = JSON.stringify

export default function algorithmLists() {
  let all, config
  // Inside a topic they stand in the order of its parts, and each knows its part. The list
  // has every problem once, at home; `inside` has the topics with their guests.
  const inside = new Map()
  const arrange = async (list) => {
    inside.clear()
    await Promise.all(SECTIONS.map(async ({ id }) => inside.set(id, (await partsOf(id, list)).map((part) => ({ ...part, problems: part.problems.map((p) => ({ ...p, part })) })))))
    return SECTIONS.flatMap(({ id }) => inside.get(id).flatMap((part) => part.problems.filter((p) => p.section === id)))
  }
  const problems = () => (all ??= allProblems().then(arrange))
  const line = (p) => ({ slug: p.slug, title: p.title, section: p.section, part: p.part.id, level: p.level, about: p.about, tags: p.tags, time: bestTime(p.approaches), ways: p.approaches.length })
  const short = ({ slug, title, level, section, about, approaches }) => ({ slug, title, level, section, about, time: bestTime(approaches) })
  const atHome = (list, id) => list.filter((p) => p.section === id)
  const inSection = (id) => inside.get(id).flatMap((part) => part.problems)
  const filled = () => SECTIONS.filter((s) => inside.get(s.id).length)

  async function address(p) {
    if (config.command === 'serve') return js(p.file)
    const { code } = await transformWithEsbuild(await readFile(p.file, 'utf8'), p.file, { minify: true, legalComments: 'none', target: config.build.target, sourcemap: false })
    return `import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name: `${p.slug}.js`, source: code })}`
  }

  const make = {
    counts: (list) => `export const TOTAL = ${list.length}\nexport const BY_SECTION = ${js(Object.fromEntries(filled().map((s) => [s.id, inSection(s.id).length])))}
export const BY_LEVEL = ${js(Object.fromEntries(filled().map((s) => [s.id, LEVELS.map((l) => inSection(s.id).filter((p) => p.level === l.id).length)])))}`,
    names: (list) => `export default ${js(list.map(packed))}`,
    words: (list) => `export default ${js(list.map(otherNames))}`,
    sections: () => `export default {${filled().map((s) => `${js(s.id)}: () => import(${js(`${NAME}section/${s.id}`)})`).join(',')}}`,
    section: (list, id) => `export default ${js(inSection(id).map(line))}\nexport const parts = ${js(inside.get(id).map(({ id: part, title, about }) => ({ id: part, title, about })))}`,
    parts: () => `export default ${js(Object.fromEntries(filled().map((s) => [s.id, inside.get(s.id).map((part) => { const all = part.problems.length, own = atHome(part.problems, s.id).length; return [part.id, part.title, all, ...(own < all ? [own] : [])] })])))}`,
    topics: (list) => `export default {${[...new Set(list.flatMap((p) => p.topics ?? []))].map((t) => `${js(t)}: () => import(${js(`${NAME}topic/${t}`)})`).join(',')}}`,
    topic: (list, slug) => `export default ${js(list.filter((p) => p.topics?.includes(slug)).map(line))}`,
    shards: (list) => `export default [${Array.from({ length: Math.ceil(list.length / PER_SHARD) || 1 }, (_, k) => `() => import(${js(`${NAME}shard/${k}`)})`).join(',')}]`,
    async shard(list, k) {
      const n = Math.ceil(list.length / PER_SHARD) || 1
      const rows = await Promise.all(list.filter((p) => shardOf(p.slug, n) === +k).map(async (p) => {
        const row = atHome(list, p.section), i = row.indexOf(p)
        const around = { section: p.section, part: { id: p.part.id, title: p.part.title }, related: relatedTo(p, list).map(short), before: row[i - 1] && short(row[i - 1]), after: row[i + 1] && short(row[i + 1]) }
        return `${js(p.slug)}: { load: () => import(${await address.call(this, p)}), ...${js(around)} }`
      }))
      return `export default {${rows.join(',\n')}}`
    },
  }

  return {
    name: 'algorithm-lists',
    enforce: 'pre',
    configResolved(c) { config = c },
    buildStart() { all = null },
    async resolveId(id, from) {
      if (id.startsWith(NAME)) return INSIDE + id.slice(NAME.length)
      if (id.endsWith('/algorithms/places.js')) return this.resolve(id.replace('places.js', 'places.browser.js'), from, { skipSelf: true })
      return null
    },
    async load(id) {
      if (!id.startsWith(INSIDE)) return null
      const [what, which] = id.slice(INSIDE.length).split('/')
      return make[what].call(this, await problems(), which)
    },
  }
}
