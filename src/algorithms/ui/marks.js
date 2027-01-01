// Where two answers differ, for "wanted" and "got" beside each other.
//
//   differ('[2, 5]', '[2, 6]') → { want: [['[2, ', false], ['5', true], [']', false]], got: […] }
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

export function differ(want, got) {
  const a = want.match(PIECES) ?? [], b = got.match(PIECES) ?? []
  let from = 0, tail = 0
  while (from < a.length && from < b.length && a[from] === b[from]) from++
  while (tail < a.length - from && tail < b.length - from && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++
  const level = a.length === b.length // piece by piece only where nothing was left out or added
  const show = (mine, other) => {
    const on = (i) => i >= from && i < mine.length - tail && (!level || mine[i] !== other[i]) && mine[i] !== ' '
    const start = mine.length > MOST ? Math.max(0, from - AROUND) : 0, end = Math.min(mine.length, start + MOST)
    return join([
      ...(start ? [[`… ${signs(mine.slice(0, start))} letters that agree … `, false]] : []),
      ...mine.slice(start, end).map((t, i) => [t, on(start + i)]),
      ...(end < mine.length ? [[` … ${signs(mine.slice(end))} more letters`, false]] : []),
    ])
  }
  return { want: show(a, b), got: show(b, a) }
}
