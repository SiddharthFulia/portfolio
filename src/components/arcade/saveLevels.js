// Writes how far somebody has come in the levels of a game. Another tab or another
// device may have got further since this page was opened, so what is better there
// stays. The level one is in and what one has drawn are this page's.
import { mergeSave } from '../../lib/player/saves.js'

export default function saveLevels(key, now) {
  try {
    const best = JSON.parse(mergeSave(key, JSON.stringify(now), localStorage.getItem(key))), { last, tracks } = now
    localStorage.setItem(key, JSON.stringify({ ...best, last, tracks }))
  } catch { /* private window */ }
}
