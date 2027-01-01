// The search of the algorithm library, without anything about a browser, so that
// scripts/test-algo-find.mjs can measure it with thousands of entries.
//
//   const index = makeIndex([{ item, names: ['Pair with a given sum', 'Two Sum'], fields: [[text, weight], …] }])
//   index.find('bianry serch')   → { hits: [item, …], near: false }
//   index.grow(200)              takes up 200 entries beforehand, so that the first search is quick
//
// `names`: what it is called, its title first. Whoever types a name wants that one, so it
// comes before everything that only has the words in it. `fields`: what else speaks of it.
//
// All words of the index stand in one list, each with the entries it is in. So a word
// that is typed is compared with a few thousand words and not with every text, and an
// entry has to have all of the words that were typed. A word is found
//   as it is, in the plural or singular, at the beginning of a longer word, inside of
//   one, and, only when none of that gives anything, with a mistake or two in it.
// When no entry has all of them, those with all but one come, and `near` says so.
// `meant` are the words that were looked for after the mistakes were taken out.

/** Signs that people leave out or type another way: Dijkstra's, Floyd–Warshall, k-th, 0/1. */
export const plain = (text) => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’']/g, '').replace(/[^\p{L}\p{N}+#*]+/gu, ' ').trim()
export const wordsOf = (text) => plain(text).split(' ').filter(Boolean)
const single = (w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w)

/** How many mistakes a word of this length may have. In a short one every letter counts. */
const allowed = (n) => (n < 4 ? 0 : n < 8 ? 1 : 2)

// How far `typed` is from `word`: wrong, missing, extra and swapped letters count one each.
// A beginning of the word will do too, because somebody may still be typing: that is half a
// mistake more. Ends early when it is more than `most`.
const rows = [new Uint8Array(64), new Uint8Array(64), new Uint8Array(64)]
export function away(typed, word, most) {
  const n = typed.length, m = Math.min(word.length, n + most)
  if (n > 40 || m < n - most) return most + 1
  let [before, last, now] = rows
  for (let j = 0; j <= m; j++) last[j] = j
  for (let i = 1; i <= n; i++) {
    let least = now[0] = i
    const a = typed.charCodeAt(i - 1)
    for (let j = 1; j <= m; j++) {
      const b = word.charCodeAt(j - 1)
      let d = last[j - 1] + (a === b ? 0 : 1)
      if (last[j] + 1 < d) d = last[j] + 1
      if (now[j - 1] + 1 < d) d = now[j - 1] + 1
      if (i > 1 && j > 1 && a === word.charCodeAt(j - 2) && typed.charCodeAt(i - 2) === b && before[j - 2] + 1 < d) d = before[j - 2] + 1
      now[j] = d
      if (d < least) least = d
    }
    if (least > most) return most + 1
    const free = before
    before = last; last = now; now = free
  }
  let best = last[m] + (m === word.length ? 0 : 0.5)
  for (let j = Math.max(1, n - most); j < m; j++) if (last[j] + 0.5 < best) best = last[j] + 0.5
  return best
}

export function makeIndex(entries) {
  const at = new Map() // word → [entry, weight, entry, weight, …]
  const called = []
  const put = (word, entry, weight) => {
    const list = at.get(word)
    if (!list) at.set(word, [entry, weight])
    else if (list[list.length - 2] !== entry) list.push(entry, weight)
    else if (list[list.length - 1] < weight) list[list.length - 1] = weight
  }
  const cut = new Map(), known = (text) => { let w = cut.get(text); if (!w) cut.set(text, w = wordsOf(text)); return w }
  const add = ({ names, fields = [] }, entry) => {
    called.push(names.map(plain))
    called[entry].forEach((name, k) => {
      const weight = k ? 7 : 10, words = name.split(' ')
      words.forEach((w, i) => {
        put(w, entry, weight)
        // "two sum" is also found as "twosum", "k-th" as "kth"
        if (i && w.length + words[i - 1].length < 20) put(words[i - 1] + w, entry, weight * 0.8)
      })
    })
    for (const [text, weight] of fields) for (const w of known(text)) put(w, entry, weight)
  }
  let all = null
  /** Takes up so many more entries; true when all are in. A search takes up what is left by itself. */
  const grow = (many = Infinity) => {
    for (const end = Math.min(entries.length, called.length + many); called.length < end;) add(entries[called.length], called.length)
    if (called.length === entries.length) all ??= [...at]
    return all !== null
  }

  /** What each entry is worth for this word, and the word that was probably meant. */
  function withWord(word) {
    const worth = new Float32Array(entries.length), one = single(word)
    let some = false
    const take = (list, how) => {
      some = true
      for (let k = 0; k < list.length; k += 2) { const v = list[k + 1] * how; if (v > worth[list[k]]) worth[list[k]] = v }
    }
    for (const [w, list] of all) {
      if (w === word) take(list, 1)
      else if (single(w) === one) take(list, 0.96)
      else if (w.startsWith(word) || (one !== word && w.startsWith(one))) take(list, 0.84)
      else if (word.length > 2 && w.includes(word)) take(list, 0.5)
    }
    const most = allowed(word.length)
    if (some || !most) return some ? { worth, meant: word } : null
    let meant = word, least = Infinity
    for (const [w, list] of all) {
      let d = away(word, w, most)
      if (d > most + 0.5) continue
      if (w.charCodeAt(0) !== word.charCodeAt(0)) d += 0.4 // most people get the first letter right
      take(list, 0.6 - 0.16 * d)
      // Of two words as near as each other the one that stands in more entries.
      if (d < least || (d === least && list.length > at.get(meant).length)) { least = d; meant = w }
    }
    return some ? { worth, meant } : null
  }

  /** A name that is the search, begins with it or holds it. The title counts a little more than the other names. */
  const named = (names, phrase) => {
    let best = 0
    for (let k = 0; k < names.length; k++) {
      const name = names[k], less = k ? 0.85 : 1
      const v = name === phrase ? 60 : name.startsWith(phrase) ? 26 : ` ${name}`.includes(` ${phrase}`) ? 18 : 0
      if (v * less > best) best = v * less
    }
    return best
  }

  function find(query) {
    const words = [...new Set(wordsOf(query))].slice(0, 8)
    if (!words.length) return { hits: [], near: false, meant: [] }
    grow()
    const found = words.map(withWord), phrase = words.join(' '), meant = words.map((w, i) => found[i]?.meant ?? w).join(' '), all = meant.split(' ')
    const gather = (missing) => {
      const hits = []
      for (let e = 0; e < entries.length; e++) {
        let sum = 0, without = 0
        for (const word of found) { const v = word ? word.worth[e] : 0; if (v) sum += v; else without += 1 }
        if (!sum || without !== missing) continue
        sum += Math.max(named(called[e], phrase), meant === phrase ? 0 : 0.8 * named(called[e], meant))
        // Of two that are alike the one with the shorter name is nearer, then the one that comes first.
        hits.push([sum - called[e][0].length / 200, e])
      }
      return hits.sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, e]) => entries[e].item)
    }
    const hits = gather(0)
    if (hits.length || words.length < 2) return { hits, near: false, meant: all }
    const close = gather(1)
    return { hits: close, near: close.length > 0, meant: all }
  }
  return { find, grow, get words() { grow(); return all.length } }
}
