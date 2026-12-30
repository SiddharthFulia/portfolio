// What the server takes for the saved chess games (sid-be services/chess/gameInput.js
// has the same numbers), said here before anything is sent.
import { keyStays } from './browserKey'

export const MOST = { pgn: 100_000, games: 500, file: 5_000_000 }

// Rounded up, so a file that is a little too large doesn't seem to fit.
export const megabytes = (bytes) => `${(Math.ceil(bytes / 1e5) / 10).toLocaleString('en-US')} MB`
export const tooLong = (pgn) => (pgn.length > MOST.pgn
  ? `it is ${pgn.length.toLocaleString('en-US')} characters long with its comments, and ${MOST.pgn.toLocaleString('en-US')} is the most.` : null)

/** Added to "Saved" where the browser keeps no data. Empty everywhere else. */
export const notForLong = () => (keyStays('chess') ? '' : 'This browser keeps no data, so Saved is empty again after a reload. Copy the PGN to keep the game.')
