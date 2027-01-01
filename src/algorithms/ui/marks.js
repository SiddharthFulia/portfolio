// Where two answers differ, for "wanted" and "got" beside each other.
//
//   differ('[2, 5]', '[2, 6]') → { want: [['[2, ', false], ['5', true], [']', false]], got: […] }
//
//   differ('[2, 5]', '[5, 3]', true)   in any order: marks 2 and 3, which the other side doesn't have
//
// Equal beginnings and ends stay unmarked. Of a long answer only the part around the
// first difference is shown, and the rest is counted in words.
const PIECES = /[^\s,[\](){}:]+|[\s\S]/g
const AROUND = 24, MOST = 260 // pieces before the first difference, and pieces in all

const join = (pieces) => {
  const out = []
  for (const [text, on] of pieces) { if (out.length && out.at(-1)[1] === on) out.at(-1)[0] += text; else out.push([text, on]) }
  return out
}
const signs = (list) => list.reduce((n, t) => n + t.length, 0).toLocaleString('en-US')

// Pieces that the other side has no partner for.
function alone(mine, other) {
  const left = new Map()
  for (const t of other) left.set(t, (left.get(t) ?? 0) + 1)
  return mine.map((t) => { const n = left.get(t) ?? 0; if (n) { left.set(t, n - 1); return false } return /[^\s,[\](){}:]/.test(t) })
}

export function differ(want, got, loose = false) {
  const a = want.match(PIECES) ?? [], b = got.match(PIECES) ?? []
  let from = 0, tail = 0
  while (from < a.length && from < b.length && a[from] === b[from]) from++
  while (tail < a.length - from && tail < b.length - from && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  const lone = loose && new Map([[a, alone(a, b)], [b, alone(b, a)]])
  if (loose) { const first = (list) => { const i = lone.get(list).indexOf(true); return i < 0 ? list.length : i }; from = Math.min(first(a), first(b)) }
  const level = a.length === b.length // piece by piece only where nothing was left out or added
  const show = (mine, other) => {
    const on = (i) => (lone ? lone.get(mine)[i] : i >= from && i < mine.length - tail && (!level || mine[i] !== other[i]) && mine[i] !== ' ')
    const start = mine.length > MOST ? Math.max(0, from - AROUND) : 0, end = Math.min(mine.length, start + MOST)
    return join([
      ...(start ? [[`… ${signs(mine.slice(0, start))} letters that agree … `, false]] : []),
      ...mine.slice(start, end).map((t, i) => [t, on(start + i)]),
      ...(end < mine.length ? [[` … ${signs(mine.slice(end))} more letters`, false]] : []),
    ])
  }
  return { want: show(a, b), got: show(b, a) }
}
