// The same as places.js for the browser: nothing at first, and the names of the
// problems once somebody opens a search.
import { loadNames } from './data.js'
import { problemPlace, sectionPlace } from './entry.js'
import { SECTIONS } from './sections.js'

export const PROBLEM_PLACES = []
export const morePlaces = async () => {
  const [list, { BY_SECTION }] = await Promise.all([loadNames(), import('virtual:algorithms/counts')])
  return [...SECTIONS.filter((s) => BY_SECTION[s.id]).map(sectionPlace), ...list.map(problemPlace)]
}
