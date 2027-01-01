// Why a run ended before it was done, in the same words for the browser, the server and the graphics card.
//   endingOf(t)   a sentence or two, or null for a run that came to its end. t: a Training (ui/run/training.js)
const lasted = (ms) => (ms >= 90_000 ? `${Math.round(ms / 60_000)} minutes` : ms >= 1500 ? `${Math.round(ms / 1000)} seconds` : 'a second')
const LESS = 'Fewer rows or smaller settings help.'
const WHY = {
  user: () => 'You stopped it before it was done. Train again to let it finish.',
  time: (ms) => `${ms > 0 ? `Its time was up after ${lasted(ms)}, before it was done.` : 'Its time was up before it was done.'} ${LESS}`,
  memory: () => `It came to the limit of its memory before it was done. ${LESS}`,
  other: () => `It ended before it was done. ${LESS}`,
}

/** A server that had to end a run at once sends nothing that it has learned. */
export const isBare = (result) => !!result && result.steps === undefined
export const endingOf = ({ state, result, remote }) => (remote?.status === 'stopping' || (state === 'stopped' && !result) ? 'You stopped it. The scores of what it has learned are being worked out.' : state !== 'stopped' ? null : isBare(result) ? 'You stopped it before there was a result. Train again when you like.' : (result.steps > 0 ? result.words : null) ?? (WHY[result.stopped ?? 'user'] ?? WHY.other)(result.ms)) // words: what the model itself says about it. Before its first step that is only how it begins
