// What the search knows of a problem, from its row in `virtual:algorithms/names`.
// On its own, so that scripts/test-algo-find.mjs searches in the same.
import { SECTION_BY_ID, sectionsOf } from '../sections.js'

/** `also`: the other names people know it by, in one line. */
export const entryOf = (p) => ({
  item: p,
  names: [p.title, ...(p.also ? p.also.split(', ') : [])],
  fields: [[p.tags.join(' '), 4], [sectionsOf(p).map((id) => `${SECTION_BY_ID[id].name} ${SECTION_BY_ID[id].title}`).join(' '), 4], [p.part?.title ?? '', 4], [p.level, 3]],
})
