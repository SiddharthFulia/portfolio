// Opens the pages of the machine learning section in Chrome and presses every button.
//
//   BASE_URL=http://localhost:4173 node scripts/ml/test-pages.mjs              all three pages
//   BASE_URL=… node scripts/ml/test-pages.mjs hub | model | studio             only these
//   BASE_URL=… node scripts/ml/test-pages.mjs model k-means pca                 only these models
//   BASE_URL=… node scripts/ml/test-pages.mjs model sources                 only the makers and licences of the data sets
//   SHOTS=<folder>   saves pictures on the way
//   LOOK=1           model pages: looks at every page in all eight sizes, and presses nothing
//
// Needs a build that is served, or the dev server; never the live site. Nothing leaves this
// machine: the server of the section is answered by a stand-in (scripts/ml/pages).
import { existsSync, mkdirSync } from 'node:fs'
import { MODELS } from '../../src/ml/list.js'
import { SHOTS, browser, done } from './pages/kit.mjs'

const asked = process.argv.slice(2), pages = ['hub', 'model', 'studio'], which = pages.filter((p) => asked.includes(p)), names = asked.filter((a) => !pages.includes(a))
for (const n of names) if (n !== 'sources' && !MODELS.some((m) => m.slug === n)) { console.log(`There is no model ${n}.`); process.exit(1) }
if (SHOTS) mkdirSync(SHOTS, { recursive: true })
for (const p of which.length ? which : pages) {
  if (!existsSync(new URL(`./pages/${p}.mjs`, import.meta.url))) { console.log(`${p}: no test yet`); continue }
  await (await import(`./pages/${p}.mjs`)).default(names)
}
await browser.close()
process.exit(done('The pages of machine learning'))
