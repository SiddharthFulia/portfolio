// How much fits where. The numbers of the server and the graphics card are those of services/ml/README.md and config.js of the server.
const MB = 1024 * 1024
export const LIMITS = {
  fileBytes: 50 * MB,         // one file read in the browser
  cellChars: 100000,          // one cell; a longer one is a quote that never closes
  columns: 1000,
  classes: 200,               // names in one column of classes
  hot: 30,                    // columns that one column of classes may turn into
  nameChars: 120,
  largest: 1e15,              // numbers beyond it count as missing
  places: {
    browser: { rows: 1000000, cells: 20000000 },
    server: { rows: 200000, cells: 20000000, packBytes: 8 * MB },
    gpu: { rows: 200000, cells: 200000000, packBytes: 8 * MB },
  },
}
// Own data travel as one pack of 32-bit numbers at the smallest; 64 KB are left for its head.
const SAY = { browser: 'This browser', server: 'The server', gpu: 'The graphics card' }
const many = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, ',')

// null, or one sentence that says why n rows of d columns (and the answer) are too many there.
export function tooBigFor(place, { n, d }) {
  const limit = LIMITS.places[place]
  if (d > LIMITS.columns) return `${SAY[place]} takes at most ${many(LIMITS.columns)} columns, here are ${many(d)}.`
  const byPack = limit.packBytes ? Math.floor((limit.packBytes - 65536) / (4 * (d + 1))) : Infinity
  const rows = Math.min(limit.rows, Math.floor(limit.cells / Math.max(1, d)), byPack)
  return n > rows ? `${SAY[place]} takes at most ${many(rows)} rows of ${many(d)} columns, here are ${many(n)}.` : null
}
// An error whose sentence a visitor may read. It can name a column, never a value of the data. reason: a short word for the code around it.
export const friendly = (text, reason = 'DATA') => Object.assign(new Error(text), { friendly: true, code: 'input', reason })
export { many }
