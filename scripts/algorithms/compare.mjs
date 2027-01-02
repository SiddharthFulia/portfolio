// What only shows beside all other questions: the same address, title, rank, sentence, text or
// sample twice. It runs in a process of its own, because a thousand files and more take several
// hundred MB, and the script that runs the solutions needs that room for their tests.
//
//   await compare(['pair-with-given-sum', …])     [[slug, what is wrong], …]
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { checkText, sameSamples, twins } from './check-text.mjs'
import { allProblems, problemFiles } from './files.mjs'

/** What is wrong with these questions beside the others. `all` are the questions themselves, where they are open anyway. */
export function beside(all, asked) {
  const found = [], slugs = new Set(all.map((p) => p.slug))
  for (const [what, of] of [['address', (p) => p.slug], ['title', (p) => p.title.toLowerCase()], ['rank', (p) => p.rank], ['sentence', (p) => p.about]]) {
    const seen = new Map()
    for (const p of all) { const k = of(p); if (seen.has(k) && (asked.has(p.slug) || asked.has(seen.get(k)))) found.push([p.slug, `has the same ${what} as ${seen.get(k)}`]); seen.set(k, p.slug) }
  }
  // This collects the texts of each one, which are compared next.
  for (const p of all) if (!p.texts) checkText(p, slugs)
  return [...found, ...twins(all, asked), ...sameSamples(all, asked)]
}

export const compare = (asked) => new Promise((done, no) => {
  const other = fork(fileURLToPath(import.meta.url), ['--beside'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
  let found
  other.on('message', (m) => { found = m }); other.on('error', no)
  other.on('close', (code) => (found ? done(found) : no(new Error(`the comparison with the other questions ended with ${code}`))))
  other.send(asked)
})

if (process.argv[2] === '--beside') process.once('message', async (asked) => {
  const found = beside(await allProblems(problemFiles()), new Set(asked))
  process.send(found, () => process.exit(0))
})
