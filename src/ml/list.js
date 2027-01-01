// Every model that is there, as plain data for the hub, the menu, the search, the
// counts and the lists for search engines. A model counts as soon as its folder has a
// model.js and a page.js: src/ml/models/<slug>/.
//
// A browser cannot look into a folder, so the build and the dev server put the bare
// list in the place of this file (scripts/site-plugin.mjs). Scripts run in the folder
// of the project, and several bundle this file, which an import of node:fs would not
// survive.
//
//   { slug, title, also, about, family, level, task, where, ways, needs: { y, rows, features } | null, stream: learns from pieces }
import { familyOf, inOrder } from './families.js'

const node = globalThis.process?.getBuiltinModule
const DIR = 'src/ml/models'

function found() {
  const fs = node?.('node:fs')
  if (!fs?.existsSync(DIR)) return []
  const load = node('node:module').createRequire(`${process.cwd()}/package.json`) // reads a module at once, without waiting
  return fs.readdirSync(DIR).filter((slug) => ['model.js', 'page.js'].every((f) => fs.existsSync(`${DIR}/${slug}/${f}`))).flatMap((slug) => {
    try {
      const model = load(`./${DIR}/${slug}/model.js`).default, page = load(`./${DIR}/${slug}/page.js`).default
      return [{
        slug, title: page.title, also: page.also ?? [], about: page.about, family: familyOf(slug, page.family).id, level: page.level ?? 2,
        task: model.task, where: model.where ?? ['browser'], ways: model.ways?.length ?? 1, needs: model.needs ?? null, stream: !!model.stream,
      }]
    } catch (e) { console.warn(`${DIR}/${slug} is left out of the list: ${e.message}`); return [] } // check-workbench.mjs compares the list with the folders
  })
}

export const MODELS = inOrder(found())
