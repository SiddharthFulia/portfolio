// Which topic a lesson belongs to first. A lesson can stand in several: the one that
// names it earliest is its home, and of two alike the one that comes first.
import { SECTIONS } from '../../sections.js'

const BETTER = { 'fenwick-trees': 'range-queries', tries: 'search-trees' }

export function homeOf(lesson) {
  const place = (s) => (s.id === BETTER[lesson] ? -1 : s.topics.indexOf(lesson))
  return SECTIONS.filter((s) => s.topics.includes(lesson)).reduce((a, b) => (place(b) < place(a) ? b : a))
}
