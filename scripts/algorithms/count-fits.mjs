// How many drawings of the whole library can be seen without scrolling beside their code?
// Counted from the layouts alone, no browser needed, in about half a minute.
//
//   node scripts/algorithms/count-fits.mjs                       the usual windows
//   node scripts/algorithms/count-fits.mjs 1366x650 1024x768     others, inner width by inner height
//
// The sizes around the left half are those of src/algorithms/ui/desk.css. When they change, change them here.
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { runSteps } from '../../src/algorithms/scene/run.js'
import { spell } from '../../src/algorithms/scene/words.js'
import { arrange } from '../../src/algorithms/ui/fit.js'
import { allProblems } from './files.mjs'

// What a stage knows about its words, taken from the stage itself.
const text = readFileSync('src/algorithms/ui/Stage.jsx', 'utf8'), from = text.indexOf('function usedTones'), to = text.indexOf('export default function Stage')
const code = `import { word } from './src/algorithms/scene/words.js'\n${text.match(/^const TONES = .*$/m)[0]}\n${text.slice(from, to)}\nexport { TONES, usedTones, valuesOf }`
const { outputFiles } = await build({ stdin: { contents: code, resolveDir: process.cwd() }, bundle: true, write: false, format: 'esm' })
const { TONES, usedTones, valuesOf } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`)

const sizes = process.argv.slice(2).length ? process.argv.slice(2) : ['1920x1080', '1536x730', '1440x900', '1366x768', '1366x650', '1280x650', '1024x768', '1000x700']
const drawings = (await allProblems()).flatMap((p) => p.approaches.map((a) => {
  const { frames, answer } = runSteps(a, structuredClone(p.examples[0].in)), says = [...new Set(frames.map((f) => f.say))].sort((x, y) => y.length - x.length)
  return {
    name: `${p.slug}/${a.id}`, say: says[0], tones: usedTones(frames).map((t) => TONES[t].length), chips: [...valuesOf(frames).map((v) => v.name.length + v.room), Math.min(40, spell(answer).length + 6)],
    parts: Object.entries(a.views).map(([name, view]) => ({ name, view, states: frames.map((f) => f.views[name]).filter(Boolean) })).filter((q) => q.states.length),
  }
}))
for (const size of sizes) {
  const [w, h] = size.split('x').map(Number), wide = Math.floor((w - 48) / 2), high = h - (h <= 740 ? 235 : 263)
  const all = drawings.map(({ name, parts, ...words }) => ({ name, ...arrange(parts, { wide, high, bar: 0, narrow: false, fill: true, ...words }) })), push = all.filter((r) => r.over > 0).sort((a, b) => b.over - a.over)
  const part = (least, most = 9) => `${Math.round((100 * all.filter((r) => r.scale >= least && r.scale < most).length) / all.length)} %`
  console.log(`${size.padEnd(10)} a picture of ${wide} by ${high}: ${all.length - push.length} of ${all.length} without scrolling, ${part(1.1)} larger than usual, ${part(0.8, 1)} smaller, ${part(0, 0.8)} very small${push.length ? `. The others miss ${push[push.length >> 1].over} px in the middle case, at most ${push[0].over} (${push[0].name})` : ''}`)
}
