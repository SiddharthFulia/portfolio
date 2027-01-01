// Why a run ended before it was done, in the same words for the browser, the server and the graphics card.
//   endingOf(t)   a sentence or two, or null for a run that came to its end. t: a Training (ui/run/training.js)
const lasted = (ms) => (ms >= 90_000 ? `${Math.round(ms / 60_000)} minutes` : ms >= 1500 ? `${Math.round(ms / 1000)} seconds` : 'a second')
const LESS = ' Fewer rows or smaller settings help.'
const WHY = {
  user: () => 'You stopped it before it was done. Train again to let it finish.',
  time: (ms) => `Its time was up${ms > 0 ? ` after ${lasted(ms)},` : ''} before it was done.`,
  memory: () => 'It came to the limit of its memory before it was done.',
  other: () => 'It ended before it was done.',
}

/** A server that had to end a run at once sends nothing that it has learned. */
export const isBare = (result) => !!result && result.steps === undefined
/**
 * Who stopped a run knows that it was cut, so there the words of the model stand alone if it has any. Otherwise the reason comes first: of most
 * models the words say only what is kept. Some are not true of a run that was cut: “All 0 rounds are kept.”, the points that DBSCAN has not
 * looked at yet and counts as noise, and “All three lines are ready.”
 */
const EMPTY = /(?<![\d.,])0 (?:rounds|steps|trees)\b|\bcore point\b/, READY = /^All \w+ lines are ready\. /
function why({ stopped, ms, words: said, steps }) {
  const words = steps > 0 && said && !EMPTY.test(said) ? said.replace(READY, '') : '', by = stopped ?? 'user'
  if (by === 'user') return words || WHY.user()
  return `${(WHY[by] ?? WHY.other)(ms)}${/\bFewer rows\b/.test(words) ? '' : LESS}${words && ` ${words.replace(/^It ended early, after ([^.]+)\. The /, 'After $1, the ')}`}`
}
export const endingOf = ({ state, result, remote }) => (remote?.status === 'stopping' || (state === 'stopped' && !result) ? 'You stopped it. The scores of what it has learned are being worked out.' : state !== 'stopped' ? null : isBare(result) ? 'You stopped it before there was a result. Train again when you like.' : why(result))
