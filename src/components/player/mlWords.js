// What "Your machine learning" on /player says: how much is there, how much room it takes, and what goes when
// everything is deleted. No JSX and no server, so that scripts/ml/test-owner.mjs can read every sentence.
import { rows, size } from '../../ml/ui/flow/fmt.js'

const KINDS = [['runs', 'run'], ['datasets', 'table'], ['models', 'trained model']]
const count = (n, one) => `${rows(n)} ${n === 1 ? one : `${one}s`}`
const listed = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const parts = (of) => KINDS.filter(([k]) => of[k] > 0).map(([k, one]) => count(of[k], one))

/** [[12, 'runs'], …] of what there is. */
export const sumsOf = (mine) => KINDS.filter(([k]) => mine[k] > 0).map(([k, one]) => [mine[k], mine[k] === 1 ? one : `${one}s`])
export const nothingIn = (mine, here) => !here && !KINDS.some(([k]) => mine[k] > 0)
export const roomWords = ({ bytes, maxBytes }) => (bytes > maxBytes * 0.9 ? `${size(bytes)} of ${size(maxBytes)} are taken. Delete what you don't need, and there is room again.` : `${size(bytes)} of ${size(maxBytes)}`)

/** here: so many runs rest in this browser and not on the server. */
export function questionOf(mine, here = 0) {
  const all = [...parts(mine), here && `${count(here, 'run')} that ${here === 1 ? 'rests' : 'rest'} in this browser`].filter(Boolean)
  const one = all.length === 1 && KINDS.reduce((n, [k]) => n + mine[k], here) === 1
  const going = mine.atWork ? ` ${mine.atWork === 1 ? 'One run is still going on and is' : `${rows(mine.atWork)} runs are still going on and are`} stopped first.` : ''
  return `${listed(all)} ${one ? 'goes' : 'go'} at once.${going} It can't be brought back.`
}
export const goneWords = (gone) => `Everything is deleted.${gone?.bytes > 0 ? ` You have ${size(gone.bytes)} more room.` : ''}`
