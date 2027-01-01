// The files of one model, fetched when its page is opened. Each is a file of its own in
// the build, so a page downloads its own model and nothing of the others.
// Only the pages of a model and the studio import this: it names every folder.
const PAGES = import.meta.glob('../models/*/page.js')
const MODELS = import.meta.glob('../models/*/model.js')
const at = (slug, file) => `../models/${slug}/${file}`

export const hasModel = (slug) => Object.hasOwn(PAGES, at(slug, 'page.js')) && Object.hasOwn(MODELS, at(slug, 'model.js'))

/** { model, page }, null when there is no such model. */
export async function loadModel(slug) {
  if (!hasModel(slug)) return null
  const [page, model] = await Promise.all([PAGES[at(slug, 'page.js')](), MODELS[at(slug, 'model.js')]()])
  return { page: page.default, model: model.default }
}
/** Only the numbers: the studio needs no texts. */
export const loadNumbers = (slug) => (hasModel(slug) ? MODELS[at(slug, 'model.js')]().then((m) => m.default) : Promise.resolve(null))
