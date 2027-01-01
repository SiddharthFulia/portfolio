// How a problem is written in the lists that the browser downloads. The names of
// all of them travel as short rows, because there can be thousands.
import { bestTime } from './cost.js'
import { LEVELS, SECTIONS, TECHNIQUES } from './sections.js'

/** A problem as a row of `virtual:algorithms/names`. */
export const packed = (p) => [p.slug, p.title, SECTIONS.findIndex((s) => s.id === p.section), LEVELS.findIndex((l) => l.id === p.level), p.tags.map((t) => TECHNIQUES.indexOf(t)), bestTime(p.approaches), ...(p.sections?.length ? [p.sections.map((id) => SECTIONS.findIndex((s) => s.id === id))] : [])]
export const unpacked = ([slug, title, section, level, tags, time, more]) => ({ slug, title, section: SECTIONS[section].id, level: LEVELS[level].id, tags: tags.map((t) => TECHNIQUES[t]), time, ...(more && { sections: more.map((i) => SECTIONS[i].id) }) })

/** What else it is called, a row of `virtual:algorithms/words`. Only a search needs it, and it is more than half of the whole. */
export const otherNames = (p) => [...(p.known ?? []), ...(p.also ?? [])].join(', ')

export const pathOf = (slug) => `/algorithms/${slug}`
export const sectionPath = (id) => `/algorithms/problems/${id}`

/** Which of n files knows where the problem behind an address is. */
export function shardOf(slug, n) {
  let h = 7
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0
  return h % n
}

/** A problem and a section as entries of data/collections.js. */
export const problemPlace = ({ slug, title, about, section, level, tags, known, also }) => {
  const { title: home } = SECTIONS.find((s) => s.id === section)
  return { path: pathOf(slug), title, within: sectionPath(section), what: home, blurb: about ?? `${home}, ${level}`, kind: 'Problem', media: 'algorithms', keywords: `algorithm problem ${level} ${tags.join(' ')} ${[known, also].flat().filter(Boolean).join(' ')}` }
}
export const sectionPlace = (s) => ({ path: sectionPath(s.id), title: `Problems: ${s.title}`, what: s.title, blurb: s.about, kind: 'Problems', media: 'algorithms', keywords: 'algorithm problems practice' })
