// Colours for a whole file of the code panel: [[token, …], …], one list per line.
// A page of Vue or Svelte, HTML and an Angular component are read part by part,
// each in its own language.
import { highlight } from '../../swarm/lib/highlight'
import { sections } from '../../../data/labCode/fill'

export function colour(text, ext) {
  const lines = [[]]
  for (const part of sections(text.replace(/\n$/, ''), ext)) {
    highlight(part.text, part.lang).forEach(({ tokens }, i) => { if (i) lines.push([...tokens]); else lines.at(-1).push(...tokens) })
  }
  return lines
}
