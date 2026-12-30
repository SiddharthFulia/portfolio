// The same as places.js for the browser: nothing at first, and the names of the
// problems once somebody opens a search.
import { problemPlace, sectionPlace, unpacked } from './entry.js'
import { SECTIONS } from './sections.js'

export const PROBLEM_PLACES = []
export const morePlaces = async () => {
  const [{ default: names }, { BY_SECTION }] = await Promise.all([import('virtual:algorithms/names'), import('virtual:algorithms/counts')])
  return [...SECTIONS.filter((s) => BY_SECTION[s.id]).map(sectionPlace), ...names.map(unpacked).map(problemPlace)]
}
