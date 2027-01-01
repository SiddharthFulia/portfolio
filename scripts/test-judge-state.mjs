// The number by which page and server see whether they mean the same version of a question (code/state.js).
//
//   node scripts/test-judge-state.mjs      a few seconds
//
// Each file is read twice: as it is written and as the build makes it, shorter. Both have to
// give the same number, or everybody would be sent away for ever.
import { readdirSync } from 'node:fs'
import { build } from 'esbuild'
import { coreOf, stateOf } from '../src/algorithms/code/state.js'
import { hiddenOf } from '../src/algorithms/code/tests.js'
import { TIMES } from '../src/algorithms/run/limits.js'

const AT = new URL('../src/algorithms/problems/', import.meta.url), files = readdirSync(AT, { withFileTypes: true }).filter((d) => d.isDirectory()).flatMap((d) => readdirSync(new URL(`${d.name}/`, AT)).filter((f) => f.endsWith('.js')).map((f) => `${d.name}/${f}`))
let bad = 0
const say = (ok, name, text = '') => { if (!ok) bad++; console.log(`${ok ? '  ok ' : 'FAIL '} ${name.padEnd(58)} ${text}`) }

const all = new Map(), other = [], same = []
let most = 0
for (let i = 0; i < files.length; i += 100) {
  const part = files.slice(i, i + 100)
  const { outputFiles } = await build({ stdin: { contents: part.map((f, n) => `export { default as p${n} } from './${f}'`).join('\n'), resolveDir: decodeURIComponent(AT.pathname.slice(process.platform === 'win32' ? 1 : 0)) }, bundle: true, write: false, format: 'esm', minify: true, target: 'es2020' })
  const built = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  for (const [n, f] of part.entries()) {
    const p = (await import(new URL(f, AT))).default, begin = performance.now(), core = coreOf(p)
    most = Math.max(most, performance.now() - begin)
    if (core !== coreOf(built[`p${n}`])) other.push(f)
    if (all.has(core)) same.push(`${f} and ${all.get(core)}`)
    all.set(core, f)
  }
}
say(files.length > 800 && !other.length, 'the same as written and as built', `${files.length} questions${other.length ? `, not: ${other.slice(0, 5).join(', ')}` : ''}, ${most.toFixed(1)} ms at most`)
say(!same.length, 'no two questions have the same', same.slice(0, 3).join('; '))

const p = (await import(new URL('hashing/pair-with-given-sum.js', AT))).default, [key] = Object.keys(p.call.takes), was = stateOf(p, 'js')
const hidden = hiddenOf(p), one = (at, change) => ({ ...p, hidden: hidden.map((h, i) => (i === at ? { ...h, ...change } : h)) }), withHidden = (change) => one(0, change)
const takes = (change) => ({ ...p, call: { ...p.call, takes: { ...p.call.takes, [key]: { ...p.call.takes[key], ...change } } } })
for (const [what, now] of Object.entries({
  'another name to call': { ...p, call: { ...p.call, name: 'other' } }, 'another kind of value': takes({ type: 'string[]' }), 'larger values allowed': takes({ most: 7 }),
  'another sample': { ...p, examples: [{ ...p.examples[0], out: [9, 9] }, ...p.examples.slice(1)] }, 'one sample less': { ...p, examples: p.examples.slice(1) },
  'a hidden test with another name': withHidden({ name: 'Other' }), 'a small hidden input with another value': withHidden({ in: { nums: [1, 2], target: 3 } }), 'a large hidden test with another size': one(hidden.findIndex((h) => h.size), { size: 7 }), 'a hidden test less': { ...p, hidden: hidden.slice(1) }, 'more time': { ...p, time: 1700 }, 'more memory': { ...p, memory: 300 },
})) say(stateOf(now, 'js') !== was, what, 'is another question')
for (const [what, now] of Object.entries({
  'another title and another text': { ...p, title: 'Other', goal: 'Other' }, 'another label': takes({ label: 'Other' }), 'another sentence about a hidden test': withHidden({ breaks: 'Other.', catches: ['other'] }),
  'another way to make random inputs': { ...p, random: () => ({}) }, 'another way to compare': { ...p, same: 'any order' }, 'an explanation of a sample': { ...p, examples: p.examples.map((e) => ({ ...e, note: 'Other' })) },
})) say(stateOf(now, 'js') === was, what, 'is the same question')
const states = Object.keys(TIMES).map((l) => stateOf(p, l))
say(states.every((s) => /^[0-9a-z]{6,12}\.\d+\.\d+$/.test(s)) && stateOf(p, 'python') !== was && stateOf(p, 'ts') === was, 'each language has its own limits in it', states.slice(0, 3).join(' '))
console.log(bad ? `${bad} not as they should be.` : 'All right.')
process.exitCode = bad ? 1 : 0
