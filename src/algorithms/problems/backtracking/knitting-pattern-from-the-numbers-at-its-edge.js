const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const runsOf = (line) => line.split('.').filter(Boolean).map((x) => x.length)
const columnOf = (pattern, x) => pattern.map((row) => row[x]).join('')
// The numbers at the edge of a pattern
const edge = (pattern) => ({ rows: pattern.map(runsOf), columns: upTo(pattern[0].length).map((x) => runsOf(columnOf(pattern, x))) })
const clues = (text) => text.split(',').map((t) => (t ? t.split(' ').map(Number) : []))
const said = (runs) => (runs.length ? listed(runs) : 'nothing dark')
// All ways to lay runs into n stitches
const layings = (runs, n) => {
  if (!runs.length) return ['.'.repeat(n)]
  const [first, ...rest] = runs, need = rest.reduce((a, b) => a + b + 1, 0), found = []
  for (let start = 0; start + first + need <= n; start++) {
    const head = '.'.repeat(start) + '#'.repeat(first)
    if (rest.length) for (const tail of layings(rest, n - start - first - 1)) found.push(`${head}.${tail}`)
    else found.push(head + '.'.repeat(n - start - first))
  }
  return found
}
// Hard ones, found by program: thousands of random patterns of 18 to 25 stitches were tried. Kept were those on which the
// second way had not finished after four million looks at a line, while the third one needs a few thousand.
// For those without a pattern one dark stitch was moved from one run of a row to another, so that all sums still agree.
const DEEP = { rows: clues('1 2 1 2 1 2,3 2 1 1 2,2 3 4 1 2,1 5 1 1 1 1,1 1 2 1 2 1 1,1 1 1 2 1 3,1 3 1 1 1 1,1 1 1 2 1 3 1,1 1 1 1 3 2 3,1 1 2 6 1 1 1,5 1 1 2 2 1 1 1,1 2 1 2 1 3 1 3,3 1 2 1,1 1 5 1 1,3 1 3 4,4 1 1 1 4,1 2 3 1 1,1 1 1 1 3 2 1 1 1,1 3 2 3 1 1 2,7 1 1 2 1 1 1,5 3 2 2 1 1 1 1,1 1 3 1 1 1 1,1 2 2 4 1 1 1,2 1 7 1 1,2 1 1 4 3'), columns: clues('2 1 5 1 3 3,2 2 1,6 4 5 5,1 1 1 4 1 3,3 5 2 2,4 7 2 3,2 1 1 6,1 2 1,2 5 2 2,2 1 6 1,4 2 2 5,8 2 2,1 3 3 1 3,2 1 1 2 8,1 2 1 2 1 3,3 1 2 3,1 1 2 1 1,2 6 1 1 2,2 2 1 6,2 3 2 1,2 5 5,1 2 6,1 1 1 1 5 2 2,1 2 1 2 2,2 2 3 2 3') }
const WIDE = { rows: clues('4 1 3 3 2,1 2 1 1 4 2,1 1 3 1 1 1 1 2,2 1 6 2 1 1 3,5 1 1 1,1 1 1 1 3 1,1 1 1 2 5,3 5 2 1 1 1 1,2 1 3 1 1 1,3 1 1 1 2 2,3 1 1 3 1 1,1 2 1 1 1 1 1,1 7 1 4 3,1 2 1 4 3 2,2 3 5 1 2 1,4 2 1 1 1,2 4 3 2 4 1,1 3 1 1 2 2 1,2 1 2 1 1,1 5 4 2 2 1 1'), columns: clues('1 2 1 4,1 1 1 3 2 1,1 1 2 2 2 1,1 1 3 2 1,3 1 1 2 1 2,1 1 4 1 1,1 1 1 1 1 1 2 1,1 1 1 3 2,1 1 1 8,3 4 1 1 2,3 2 1,4 2 1 1 3,1 2 2 1 3,1 1 5 1 1,4 1 3 2 1 1,1 1 2 1 2 1,1 1 2 1 2 1,1 1 1 1 1 2 1,1 3 1 1 2 1,3 3 3 1,2 1 1 4 2,3 4 1 2 1,1 1 1 2 1,4 1 2 2,5 1 1 5 1') }
const SPOILT = { rows: clues('1 1 4 1 1,1 1 1 1 2 1,1 1 1 1 2 1 1,1 1 1 1 1 1 1,1 1 2 2,2 1 1 1 2,1 1 1 1 2 1,1 1 1 3 1,2 1 1 1 1,1 2 1 1 2 1,1 1 2,1 1 2 2 2,1 3 1 2 1 1,1 2 1 2 1 1 2 1,2 2 1 1 2 1 1,1 1 2 1 1 1 4 1,1 3 1 1 1 3,2 3 1 1,2 1 1 1,2 1 3 2,1 3 2 2 2,1 1 3 3 1'), columns: clues('1 1 2 1,1,1 2 1 1,1 1 6,1 4 2,1 2 1 1,1 2 2 2 2,3 1 4 2,1 5 2,3 1 1,1 1 2 1,1 5 1 2,1 1 3,6 1 4 2,1 3 1,3 1 1 1 1,4 2 2 2,6 1,3 2 2,1 1 1 2,4 1,1 1 8 1,2 2 1 2 1,1 1,1 8 3') }
const SPOILT_TOO = { rows: clues('3 2 2 2 1 2,2 1 1 1 1 1,1 1 2 2 1 3 1 1,4 4 1 1 1 1 1,1 2 1 1 1 2 1,1 1 2 1 1 1 1,1 2 1 1 2 1 2,1 1 1 1 1 2,4 1 2 1 1 1 1,1 1 1 5 1,2 1 1 1 2 1 1,1 1 2 3 2 1 1 1,2 1 2 1 1 3,1 5 5 2 1,1 2 1 1 1 1,1 1 3 1 2 1 1,2 1 1 2 5,1 1 3 1 1 2 1,1 1 1 3 4,5 1 2 3 1,1 1 2 4 3 2,1 1 3 1 3 1 1,4 1 2 1 1 1,3 3 3 2 1 2,2 1 1 1 1 2 1 1'), columns: clues('1 1 1 3 2 1 2,1 1 1 1 1 1 2 2 4,4 3 2 1 2,1 4 1 1 1 5 2,1 2 5 2 1 1 1,1 2 1 1 4 3 1,1 1 3 1 2,1 1 2 1 1 3 2,1 3 1 2 1 2,1 1 2 1 4 2 1 1,3 1 3 4 1,1 1 3 3 1 3 1 1,2 1 1 2 10 2,1 3 1 2 2 1,1 1 1 3 2,1 1 3 1 1 1 1 4 1,1 1 1 3 8,2 2 1 5 1,2 1 1 1 2,6 1 1,1 1 1 6,1 1 2 1 1 1,4 1 1 1 2') }

const BOARD = { type: 'grid', label: 'the pattern, and its numbers' }
const WAYS = { type: 'grid', label: 'ways that fit, below what all share' }
// `pattern` holds '#', '.' and '?'. `now` are new stitches, `tried` guessed or tried ones, as [y, x]
// The numbers of the columns stand in pale rows above it
const draw = (rows, columns, pattern, tone = {}) => {
  const high = Math.max(1, ...columns.map((c) => c.length)), above = upTo(high).map((i) => columns.map((c) => (c.length ? c[i - high + c.length] ?? '' : i === high - 1 ? 0 : '')))
  const moved = Object.fromEntries(Object.entries(tone).map(([name, cells]) => [name, cells.map(([y, x]) => [y + high, x])]))
  return {
    rows: [...above, ...pattern.map((row) => [...row].map((c) => (c === '?' ? '' : c)))],
    left: [...above.map(() => ''), ...rows.map((r) => r.join(' ') || '0')],
    tone: { ...moved, gone: above.flatMap((row, i) => row.map((_, x) => [i, x])) },
  }
}
const MOST_WAYS = 5
function waysView(ways, line) {
  if (!ways) return { rows: [], left: [] }
  const shared = ways.length ? upTo(line.length).map((i) => (ways.every((w) => w[i] === ways[0][i]) ? ways[0][i] : '')) : []
  const shown = ways.slice(0, MOST_WAYS).map((w) => [...w])
  return { rows: ways.length ? [...shown, shared] : [[...line].map((c) => (c === '?' ? '' : c))], left: [...shown.map((_, i) => i + 1), ways.length ? 'all' : 'no way'], tone: ways.length ? { good: shared.flatMap((c, i) => (c ? [[shown.length, i]] : [])) } : { bad: [[...line].map((_, i) => [0, i])].flat() } }
}

// The second and the third way differ in one thing: what happens before a guess
function looking(both) {
  return function* steps({ rows, columns }) {
    const h = rows.length, w = columns.length, pattern = rows.map(() => Array(w).fill('?')), trail = [], guessed = [], events = []
    const other = (c) => (c === '#' ? '.' : '#'), colour = (c) => (c === '#' ? 'dark' : 'light'), spot = (y, x) => `row ${y + 1}, column ${x + 1}`
    const lineName = (at) => (at < h ? `row ${at + 1}` : `column ${at - h + 1}`)
    const lineOf = (at) => (at < h ? pattern[at].join('') : columnOf(pattern, at - h)), runsAt = (at) => (at < h ? rows[at] : columns[at - h])
    const note = (e) => events.push({ ...e, pattern: pattern.map((r) => r.join('')), guessed: [...guessed] })
    const memory = new Map()
    const waysAt = (at) => {
      const line = lineOf(at), key = `${runsAt(at)}|${line.length}`
      if (!memory.has(key)) memory.set(key, layings(runsAt(at), line.length))
      return [line, memory.get(key).filter((way) => [...way].every((c, i) => line[i] === '?' || line[i] === c))]
    }
    const settle = (first, loud) => {
      const waiting = [...first]
      for (const at of waiting) {
        const [line, ways] = waysAt(at)
        if (!ways.length) { if (loud) note({ at: 'dead', line: at, was: line, ways }); return at }
        const fresh = []
        for (let i = 0; i < line.length; i++) {
          if (line[i] !== '?' || ways.some((way) => way[i] !== ways[0][i])) continue
          const [y, x] = at < h ? [at, i] : [i, at - h]
          pattern[y][x] = ways[0][i]
          trail.push([y, x])
          fresh.push([y, x])
          waiting.push(at < h ? h + x : y)
        }
        if (fresh.length && loud) note({ at: 'line', line: at, was: line, ways, fresh })
      }
      return -1
    }
    const put = (y, x, c, loud) => { pattern[y][x] = c; trail.push([y, x]); return settle([y, h + x], loud) }
    const undo = (mark) => { for (const [y, x] of trail.splice(mark)) pattern[y][x] = '?' }
    const open = () => pattern.flatMap((row, y) => row.flatMap((c, x) => (c === '?' ? [[y, x]] : [])))
    const guess = (y, x, first) => {
      const mark = trail.length
      for (const c of [first, other(first)]) {
        guessed.push([y, x])
        pattern[y][x] = c
        note({ at: c === first ? 'guess' : 'other', y, x, c, second: c !== first })
        pattern[y][x] = '?'
        if (put(y, x, c, true) < 0 && search()) return true
        undo(mark)
        guessed.pop()
        note({ at: 'back', y, x, c, last: c !== first })
      }
      return false
    }
    const search = () => {
      if (!open().length) return true
      if (!both) return guess(...open()[0], '#')
      const begin = trail.length, [first] = open()
      let dead = -1
      while (dead < 0 && open().length) dead = put(...open()[0], '#')
      note({ at: 'dive', y: first[0], x: first[1], dead, came: trail.slice(begin) })
      if (dead < 0) return true
      undo(begin)
      const fine = new Set()
      let news = false, best, most = 0
      for (const [y, x] of open()) for (const c of '#.') {
        if (pattern[y][x] !== '?' || fine.has(`${y} ${x} ${c}`)) continue
        const mark = trail.length, dead = put(y, x, c), came = trail.slice(mark).map(([a, b]) => [a, b, pattern[a][b]])
        note({ at: 'try', y, x, c, came, dead })
        undo(mark)
        if (dead < 0) {
          for (const s of came) fine.add(s.join(' '))
          if (came.length > most) { most = came.length; best = [y, x, c] }
          continue
        }
        pattern[y][x] = other(c)
        note({ at: 'sure', y, x, c: other(c), dead })
        pattern[y][x] = '?'
        if (put(y, x, other(c), true) >= 0) return false
        news = true
      }
      return news ? search() : guess(...best)
    }
    yield { at: 'begin', say: 'Nothing is known yet. For each line, lay its dark runs in every way that fits and see what all these ways share.', vars: {}, board: draw(rows, columns, pattern.map((r) => r.join(''))), ways: waysView() }
    const found = settle(upTo(h + w), true) < 0 && search(), MOST = 26
    for (const [i, e] of events.entries()) {
      if (events.length > MOST + 2 && i >= MOST && i < events.length - 1) continue
      const later = events.length > MOST + 2 && i === events.length - 1 ? `${events.length - 1 - MOST} steps later. ` : ''
      const board = (tone) => draw(rows, columns, e.pattern, { kept: e.guessed.filter(([y, x]) => !Object.values(tone ?? {}).flat().some(([a, b]) => a === y && b === x)), ...tone })
      if (e.at === 'line') yield { at: ['line', 'new'], say: `${later}${lineName(e.line).replace(/^./, (c) => c.toUpperCase())} needs ${said(runsAt(e.line))}. ${e.ways.length === 1 ? 'Only one way fits' : `${e.ways.length} ways fit, and they share ${e.fresh.length === 1 ? 'a new stitch' : `${e.fresh.length} new stitches`}`}.`, vars: {}, board: board({ now: e.fresh }), ways: waysView(e.ways, e.was) }
      if (e.at === 'dead') yield { at: 'dead', say: `${later}Now no way fits ${lineName(e.line)}, which needs ${said(runsAt(e.line))}. A dead end.`, vars: {}, board: board({ bad: e.line < h ? upTo(w).map((x) => [e.line, x]) : upTo(h).map((y) => [y, e.line - h]) }), ways: waysView([], e.was) }
      if (e.at === 'guess') yield { at: 'guess', say: `${later}No line gives anything more. ${both ? `Nothing speaks against either colour anywhere, so guess what brought most` : 'Guess the first open stitch'}: ${spot(e.y, e.x)} ${colour(e.c)}.`, vars: {}, board: board({ now: [[e.y, e.x]] }), ways: waysView() }
      if (e.at === 'other') yield { at: 'other', say: `${later}Then ${spot(e.y, e.x)} has to be ${colour(e.c)}, if the guesses before are right.`, vars: {}, board: board({ now: [[e.y, e.x]] }), ways: waysView() }
      if (e.at === 'back') yield { at: e.last ? ['back', 'none'] : 'back', say: `${later}Take back everything since ${spot(e.y, e.x)} became ${colour(e.c)}.${e.last ? ' Both colours have failed there.' : ''}`, vars: {}, board: board(), ways: waysView() }
      if (e.at === 'dive') yield { at: e.dead < 0 ? 'dive' : ['dive', 'back'], say: `${later}Dare a dive. Make the first open stitch dark, follow it up, then the next one. ${e.dead < 0 ? 'It goes well to the end.' : `After ${e.came.length} stitches no way fits ${lineName(e.dead)}. Take them all back.`}`, vars: {}, board: board({ [e.dead < 0 ? 'pair' : 'bad']: e.came }), ways: waysView() }
      if (e.at === 'try') yield { at: e.dead < 0 ? ['try', 'fine'] : ['try', 'back'], say: `${later}Try ${spot(e.y, e.x)} ${colour(e.c)}. ${e.came.length > 1 ? `${e.came.length - 1} more ${e.came.length === 2 ? 'stitch follows' : 'stitches follow'}` : 'Nothing follows'}${e.dead < 0 ? `, and nothing speaks against it. Take it back${e.came.length > 1 ? ', and do not try these again' : ''}.` : `, and then no way fits ${lineName(e.dead)}.`}`, vars: {}, board: board({ [e.dead < 0 ? 'pair' : 'bad']: e.came.map(([y, x]) => [y, x]) }), ways: waysView() }
      if (e.at === 'sure') yield { at: 'other', say: `${later}So ${spot(e.y, e.x)} is ${colour(e.c)} for sure. That was no guess.`, vars: {}, board: board({ now: [[e.y, e.x]] }), ways: waysView() }
    }
    const last = pattern.map((r) => r.join(''))
    if (!found) { yield { at: 'nothing', say: 'No pattern has these numbers at its edge. Return an empty list.', vars: {}, board: draw(rows, columns, last), ways: waysView() }; return [] }
    yield { at: 'done', say: 'No stitch is open any more, and every line fits its numbers. Return the pattern.', vars: {}, board: draw(rows, columns, last, { good: last.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[y, x]] : []))) }), ways: waysView() }
    return last
  }
}

// The code of the second and the third way. They differ only in `search`.
// The pattern stands in one list, with a light column and a light row more, so that a light stitch follows every run
const lineCode = {
  python: (both) => `
def knit_pattern(rows, columns):
    h, w = len(rows), len(columns) + 1
    lines = [(y * w, 1, w, runs) for y, runs in enumerate(rows)]
    lines += [(x, w, h + 1, runs) for x, runs in enumerate(columns)]
    pattern = ([0] * (w - 1) + [2]) * h + [2] * w         # 0 open, 1 dark, 2 light   #@ begin
    trail = []

    # For each stitch of a line: 1 if it is dark in every way to lay the runs,
    # 2 if it is light in every way, 3 if both come up. False without a way
    def look(line, runs):
        n, seen, known = len(line), [0] * len(line), {}

        def fits(i, j):                                   # runs from j, stitches from i
            if i == n:
                return j == len(runs)
            if (i, j) in known:
                return known[i, j]
            ok = line[i] != 1 and fits(i + 1, j)
            if ok:
                seen[i] |= 2
            end = i + runs[j] if j < len(runs) else n
            if end < n and line[end] != 1 and 2 not in line[i:end] and fits(end + 1, j + 1):
                for k in range(i, end):
                    seen[k] |= 1
                seen[end] |= 2
                ok = True
            known[i, j] = ok
            return ok

        return fits(0, 0) and seen

    # Looks at these lines, and at all that change by it. False if one has no way left
    def settle(*first):
        waiting = list(first)
        for at in waiting:                                # grows while we walk along it
            start, step, n, runs = lines[at]
            seen = look(pattern[start:start + step * n:step], runs)   #@ line
            if not seen:
                return False                              #@ dead
            for k, colour in enumerate(seen):
                s = start + k * step
                if pattern[s] == 0 and colour != 3:
                    pattern[s] = colour                   #@ new
                    trail.append(s)
                    waiting.append(h + s % w if at < h else s // w)
        return True

    def put(s, colour):
        pattern[s] = colour${both ? '                               #@ try' : '                               #@ guess other'}
        trail.append(s)
        return settle(s // w, h + s % w)

    def undo(mark):
        while len(trail) > mark:
            pattern[trail.pop()] = 0                      #@ back

${both ? `    def search():
        begin, ok = len(trail), True
        while ok and 0 in pattern:
            ok = put(pattern.index(0), 1)                 #@ dive
        if ok:
            return True
        undo(begin)
        fine, news, best, most = set(), False, 0, 0
        for t in range(3 * h * w):
            s, colour = divmod(t, 3)
            if colour == 0 or pattern[s] or t in fine:
                continue
            mark = len(trail)
            ok = put(s, colour)
            if ok:
                fine.update(3 * a + pattern[a] for a in trail[mark:])   #@ fine
                if len(trail) - mark > most:
                    best, most = t, len(trail) - mark
            undo(mark)
            if not ok:
                if not put(s, 3 - colour):                #@ other
                    return False
                news = True
        if news:
            return search()
        if put(best // 3, best % 3) and search():         #@ guess
            return True
        undo(begin)
        return put(best // 3, 3 - best % 3) and search()
` : `    def search():
        if 0 not in pattern:
            return True
        s, mark = pattern.index(0), len(trail)
        for colour in (1, 2):
            if put(s, colour) and search():
                return True
            undo(mark)
        return False                                      #@ none
`}
    if not settle(*range(len(lines))) or not search():
        return []                                         #@ nothing
    text = ''.join(' #.'[colour] for colour in pattern)
    return [text[y * w:y * w + w - 1] for y in range(h)]  #@ done
`,
  js: (both) => `
function knitPattern(rows, columns) {
  const h = rows.length, w = columns.length + 1, runs = [...rows, ...columns];
  const pattern = Array.from({ length: (h + 1) * w },     // 0 open, 1 dark, 2 light
    (_, s) => (s < h * w && s % w < w - 1 ? 0 : 2));      //@ begin
  const trail = [];
  let start, step, n, lengths, seen, known;               // the line in hand

  // Can the runs from j on fill the stitches from i on? Notes each colour in seen
  function fits(i, j) {
    if (i === n) return j === lengths.length;
    if (known[i][j] !== undefined) return known[i][j];
    let ok = pattern[start + i * step] !== 1 && fits(i + 1, j);
    if (ok) seen[i] |= 2;
    const end = j < lengths.length ? i + lengths[j] : n;
    let free = end < n && pattern[start + end * step] !== 1;
    for (let k = i; free && k < end; k++) free = pattern[start + k * step] !== 2;
    if (free && fits(end + 1, j + 1)) {
      for (let k = i; k < end; k++) seen[k] |= 1;
      seen[end] |= 2;
      ok = true;
    }
    return (known[i][j] = ok);
  }

  // Looks at these lines, and at all that change by it. False if one has no way left
  function settle(...waiting) {
    for (const at of waiting) {                           // grows while we walk along it
      [start, step, n] = at < h ? [at * w, 1, w] : [at - h, w, h + 1];
      lengths = runs[at];
      seen = Array(n).fill(0);
      known = Array.from({ length: n }, () => []);
      if (!fits(0, 0)) return false;                      //@ line dead
      for (let k = 0; k < n; k++) {
        const s = start + k * step;
        if (pattern[s] || seen[k] === 3) continue;
        pattern[s] = seen[k];                             //@ new
        trail.push(s);
        waiting.push(at < h ? h + (s % w) : Math.floor(s / w));
      }
    }
    return true;
  }

  function put(s, colour) {
    pattern[s] = colour;                                  //@ ${both ? 'try' : 'guess other'}
    trail.push(s);
    return settle(Math.floor(s / w), h + (s % w));
  }

  function undo(mark) {
    while (trail.length > mark) pattern[trail.pop()] = 0;   //@ back
  }

${both ? `  function search() {
    const begin = trail.length, fine = new Set();
    let s = pattern.indexOf(0);
    while (s >= 0 && put(s, 1)) s = pattern.indexOf(0);   //@ dive
    if (s < 0) return true;
    undo(begin);
    let news = false, best = 0, most = 0;
    for (let t = 0; t < 3 * h * w; t++) {
      const colour = t % 3;
      s = Math.floor(t / 3);
      if (!colour || pattern[s] || fine.has(t)) continue;
      const mark = trail.length, ok = put(s, colour), came = trail.slice(mark);
      if (ok) for (const a of came) fine.add(3 * a + pattern[a]);   //@ fine
      if (ok && came.length > most) [best, most] = [t, came.length];
      undo(mark);
      if (ok) continue;
      if (!put(s, 3 - colour)) return false;              //@ other
      news = true;
    }
    if (news) return search();
    if (put(Math.floor(best / 3), best % 3) && search()) return true;   //@ guess
    undo(begin);
    return put(Math.floor(best / 3), 3 - (best % 3)) && search();
  }
` : `  function search() {
    const s = pattern.indexOf(0), mark = trail.length;
    if (s < 0) return true;
    for (const colour of [1, 2]) {
      if (put(s, colour) && search()) return true;
      undo(mark);
    }
    return false;                                         //@ none
  }
`}
  if (!settle(...runs.keys()) || !search()) return [];    //@ nothing
  const text = pattern.map((colour) => ' #.'[colour]).join('');
  return rows.map((_, y) => text.slice(y * w, y * w + w - 1));   //@ done
}
`,
  java: (both) => `
IMPORT java.util.*;
IMPORT java.util.stream.*;

class Solution {
  static int[][] runs;                                    // the columns behind the rows
  static int[] pattern, trail, seen;                      // 0 open, 1 dark, 2 light
  static int h, w, size, at, front, step, n;              // at to n: the line in hand
  static Boolean[][] known;

  static boolean fits(int i, int j) {                     // runs from j, stitches from i
    if (i == n) return j == runs[at].length;
    if (known[i][j] != null) return known[i][j];
    boolean ok = pattern[front + i * step] != 1 && fits(i + 1, j);
    if (ok) seen[i] |= 2;
    int end = j < runs[at].length ? i + runs[at][j] : n;
    boolean free = end < n && pattern[front + end * step] != 1;
    for (int k = i; free && k < end; k++) free = pattern[front + k * step] != 2;
    if (free && fits(end + 1, j + 1)) {
      for (int k = i; k < end; k++) seen[k] |= 1;
      seen[end] |= 2;
      ok = true;
    }
    return known[i][j] = ok;
  }

  static boolean settle(Integer... first) {               // false if a line has no way left
    ArrayDeque<Integer> waiting = new ArrayDeque<>(List.of(first));
    while (!waiting.isEmpty()) {
      at = waiting.poll();
      front = at < h ? at * w : at - h;
      step = at < h ? 1 : w;
      n = at < h ? w : h + 1;
      seen = new int[n];
      known = new Boolean[n][runs[at].length + 1];
      if (!fits(0, 0)) return false;                      //@ line dead
      for (int s = front, k = 0; k < n; s += step, k++) {
        if (pattern[s] != 0 || seen[k] == 3) continue;    // 3: both colours came up
        pattern[s] = seen[k];                             //@ new
        trail[size++] = s;
        waiting.add(at < h ? h + s % w : s / w);
      }
    }
    return true;
  }

  static boolean put(int s, int colour) {
    pattern[s] = colour;                                  //@ ${both ? 'try' : 'guess other'}
    trail[size++] = s;
    return settle(s / w, h + s % w);
  }
  static void undo(int mark) { while (size > mark) pattern[trail[--size]] = 0; }   //@ back

${both ? `  static boolean search() {
    boolean[] fine = new boolean[3 * pattern.length];     // 3 * stitch + colour
    int best = 0, most = 0, news = 0, mark = size, s = 0;
    while (s < pattern.length && (pattern[s] != 0 || put(s, 1))) s++;   //@ dive
    if (s == pattern.length) return true;
    undo(mark);
    for (int t = 0; t < fine.length; t++) {
      if (t % 3 == 0 || pattern[t / 3] != 0 || fine[t]) continue;
      int from = size;
      boolean ok = put(t / 3, t % 3);
      for (int k = from; ok && k < size; k++) fine[3 * trail[k] + pattern[trail[k]]] = true;   //@ fine
      if (ok && size - from > most) best = t;
      if (ok) most = Math.max(most, size - from);
      undo(from);
      if (!ok && !put(t / 3, 3 - t % 3)) return false;    //@ other
      if (!ok) news++;
    }
    if (news > 0) return search();
    if (put(best / 3, best % 3) && search()) return true;   //@ guess
    undo(mark);
    return put(best / 3, 3 - best % 3) && search();
  }
` : `  static boolean search() {
    int s = 0, mark = size;
    while (s < pattern.length && pattern[s] != 0) s++;
    if (s == pattern.length) return true;
    for (int colour = 1; colour <= 2; colour++) {
      if (put(s, colour) && search()) return true;
      undo(mark);
    }
    return false;                                         //@ none
  }
`}
  static String[] knitPattern(int[][] rows, int[][] columns) {
    h = rows.length;
    w = columns.length + 1;                               // a light column and row more
    runs = Stream.of(rows, columns).flatMap(Arrays::stream).toArray(int[][]::new);
    pattern = new int[(h + 1) * w];
    for (int s = 0; s < (h + 1) * w; s++) pattern[s] = s < h * w && s % w < w - 1 ? 0 : 2;   //@ begin
    trail = new int[h * w];
    size = 0;
    for (int k = 0; k < runs.length; k++) if (!settle(k)) return new String[0];
    if (!search()) return new String[0];                  //@ nothing
    return IntStream.range(0, h).mapToObj(y -> IntStream.range(y * w, y * w + w - 1)
        .mapToObj(s -> pattern[s] == 1 ? "#" : ".").collect(Collectors.joining()))
        .toArray(String[]::new);                          //@ done
  }
}
`,
  cpp: (both) => `
#include <cstring>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> runs;                                 // the columns behind the rows
vector<int> pattern, trail;                               // 0 open, 1 dark, 2 light
int h, w, at, front, step, n, seen[26];                   // at to seen: the line in hand
signed char known[26][27];                                // -1 as long as nobody has asked

bool fits(int i, int j) {                                 // runs from j, stitches from i
  if (i == n) return j == (int)runs[at].size();
  if (known[i][j] >= 0) return known[i][j];
  bool ok = pattern[front + i * step] != 1 && fits(i + 1, j);
  if (ok) seen[i] |= 2;
  int end = j < (int)runs[at].size() ? i + runs[at][j] : n;
  bool free = end < n && pattern[front + end * step] != 1;
  for (int k = i; free && k < end; k++) free = pattern[front + k * step] != 2;
  if (free && fits(end + 1, j + 1)) {
    for (int k = i; k < end; k++) seen[k] |= 1;
    seen[end] |= 2;
    ok = true;
  }
  return known[i][j] = ok;
}

bool settle(vector<int> waiting) {                        // false if a line has no way left
  for (size_t q = 0; q < waiting.size(); q++) {           // grows while we walk along it
    at = waiting[q];
    front = at < h ? at * w : at - h;
    step = at < h ? 1 : w;
    n = at < h ? w : h + 1;
    memset(seen, 0, sizeof seen);
    memset(known, -1, sizeof known);
    if (!fits(0, 0)) return false;                        //@ line dead
    for (int s = front, k = 0; k < n; s += step, k++) {
      if (pattern[s] || seen[k] == 3) continue;           // 3: both colours came up
      pattern[s] = seen[k];                               //@ new
      trail.push_back(s);
      waiting.push_back(at < h ? h + s % w : s / w);
    }
  }
  return true;
}

bool put(int s, int colour) {
  pattern[s] = colour;                                    //@ ${both ? 'try' : 'guess other'}
  trail.push_back(s);
  return settle({s / w, h + s % w});
}
void undo(int mark) {
  for (; (int)trail.size() > mark; trail.pop_back()) pattern[trail.back()] = 0;   //@ back
}

${both ? `bool search() {
  vector<bool> fine(3 * h * w);                           // 3 * stitch + colour
  int best = 0, most = 0, news = 0, mark = trail.size(), s = 0;
  while (s < h * w && (pattern[s] || put(s, 1))) s++;     //@ dive
  if (s == h * w) return true;
  undo(mark);
  for (int t = 0; t < 3 * h * w; t++) {
    if (t % 3 == 0 || pattern[t / 3] || fine[t]) continue;
    int from = trail.size();
    bool ok = put(t / 3, t % 3);
    int came = trail.size() - from;
    for (int k = came; ok && k--;) fine[3 * trail[from + k] + pattern[trail[from + k]]] = 1;   //@ fine
    if (ok && came > most) best = t, most = came;
    undo(from);
    if (!ok && !put(t / 3, 3 - t % 3)) return false;      //@ other
    if (!ok) news++;
  }
  if (news) return search();
  if (put(best / 3, best % 3) && search()) return true;   //@ guess
  undo(mark);
  return put(best / 3, 3 - best % 3) && search();
}
` : `bool search() {
  int s = 0, mark = trail.size();
  while (s < h * w && pattern[s]) s++;
  if (s == h * w) return true;
  for (int colour : {1, 2}) {
    if (put(s, colour) && search()) return true;
    undo(mark);
  }
  return false;                                           //@ none
}
`}
vector<string> knitPattern(vector<vector<int>> rows, const vector<vector<int>>& columns) {
  h = rows.size(), w = columns.size() + 1;                // a light column and row more
  runs = rows;
  runs.insert(runs.end(), columns.begin(), columns.end());
  pattern.assign((h + 1) * w, 2);
  trail.clear();
  for (int s = 0; s < h * w; s++) if (s % w < w - 1) pattern[s] = 0;   //@ begin
  for (int k = 0; k < h + w - 1; k++) if (!settle({k})) return {};
  if (!search()) return {};                               //@ nothing
  vector<string> answer(h);
  for (int s = 0; s < h * w; s++) if (s % w < w - 1) answer[s / w] += " #."[pattern[s]];
  return answer;                                          //@ done
}
`,
}
const codeOf = (both) => Object.fromEntries(Object.entries(lineCode).map(([language, write]) => [language, write(both).replaceAll('IMPORT', 'import')]))

export default {
  rank: 18022,
  title: 'Knitting pattern from the numbers at its edge',
  known: ['nonogram'],
  also: ['nonogram solver', 'picross', 'griddlers', 'hanjie', 'paint by numbers', 'line solving'],
  level: 'very hard',
  sections: ['matrices', 'dp-grids'],
  parts: { backtracking: 'queens-and-sudoku', matrices: 'tables-with-a-trick' },
  tags: ['backtracking', 'recursion', 'dynamic programming', 'queue'],
  topics: [],
  about: 'Of an old knitting pattern only the numbers at the edge can be read: how long the dark runs are. Find out which stitches are dark.',

  task: [
    'A knitting pattern has dark and light stitches in rows and columns. The drawing has faded, but beside each row and above each column you can still read how long its dark runs are, in their order. Between two runs of a line there is at least one light stitch.',
    '`rows` holds the runs of every row from top to bottom, each read from left to right. `columns` holds the runs of every column from left to right, each read from top to bottom. A line without a dark stitch has an empty list.',
    'Return a pattern with these numbers as a list of rows, with `#` for a dark stitch and `.` for a light one. If several patterns fit, any of them is right. If none does, because a number was read wrong, return an empty list.',
  ],
  call: {
    name: 'knitPattern',
    takes: {
      rows: { type: 'int[][]', label: 'Dark runs of each row', min: 1, max: 25, least: 1, upTo: 25, most: 8 },
      columns: { type: 'int[][]', label: 'Dark runs of each column', min: 1, max: 25, least: 1, upTo: 25, most: 8 },
    },
    gives: 'string[]',
    valid({ rows, columns }) {
      if ([...rows, ...columns].some((runs) => runs.length > 13)) return 'A line of 25 stitches has room for 13 runs at most.'
    },
  },
  same: (got, want, { rows, columns }) => {
    if (!Array.isArray(got)) return false
    if (!want.length) return !got.length
    if (got.length !== rows.length || got.some((row) => typeof row !== 'string' || row.length !== columns.length || /[^#.]/.test(row))) return false
    const mine = edge(got)
    return String(mine.rows.map(String).join('|')) === rows.map(String).join('|') && mine.columns.map(String).join('|') === columns.map(String).join('|')
  },
  examples: [
    { in: { rows: [[1], [2, 1], [2, 2], [3]], columns: [[2], [3], [1, 1], [2], [2]] }, out: ['..#..', '##..#', '##.##', '.###.'], why: 'Row 3 has dark runs of 2 and 2, row 4 one of 3. The third column has two runs of 1, in rows 1 and 4. No other pattern has these numbers.' },
    { in: { rows: [[1], [2], [1, 1], [1, 1]], columns: [[1, 1], [1, 1], [1], [1, 1]] }, out: [], why: 'Both sides ask for 7 dark stitches. Columns 1, 2 and 4 each have one in rows 1 and 2, so the run of 2 in row 2 lies in columns 1 and 2. Both then need their second one in row 4, where the two would touch.' },
    { in: { rows: [[1], [1], [1], [1], [1]], columns: [[1], [2], [], [1, 1]] }, out: ['#...', '...#', '.#..', '.#..', '...#'], why: 'Column 2 takes two rows that touch, column 4 two that do not, and column 1 the one that is left. Column 3 stays light. There are other ways to do this, for example the same pattern upside down, and each is right.' },
  ],
  limits: [
    { is: '1 to 25 rows and 1 to 25 columns', so: 'A pattern has up to 625 stitches. That is 2 to the power of 625 ways to colour them, a number with 189 digits.' },
    { is: 'Up to 13 runs in a line, each of 1 to 25 stitches', met: ({ rows }) => rows.some((runs) => runs.length === 13), so: 'Seven runs of one stitch already lie in a row of 25 in 50,388 ways. A table for each line is better than a list of them.' },
  ],
  hints: [
    'Take one line alone, 5 stitches long with a run of 4. Where can it lie? Is there a stitch that is dark wherever it lies?',
    'What is sure in a row helps the columns it crosses, and the other way round. Go on until no line tells you anything new. But what if stitches are still open then?',
    'Try a colour for one open stitch and follow it up. If a line comes out that has no way left, the other colour is sure, without any guess. What did you learn if nothing went wrong?',
  ],
  asks: {
    views: { board: BOARD },
    *steps({ rows, columns }) {
      const h = rows.length, w = columns.length, no = Array(h).fill('?'.repeat(w)), out = ['..#..', '##..#', '##.##', '.###.']
      yield { say: 'Four rows and five columns. The numbers say how long the dark runs are, in their order.', board: draw(rows, columns, no) }
      yield { say: 'Row 3 needs 2 and 2 with a light stitch between. That takes all five stitches, so there is one way only.', board: draw(rows, columns, out.map((r, y) => (y === 2 ? r : '?'.repeat(w))), { now: upTo(w).map((x) => [2, x]) }) }
      yield { say: 'Column 1 needs a run of 2. It is not in rows 1 and 2, nor in 3 and 4, but in rows 2 and 3.', board: draw(rows, columns, out.map((r) => [...r].map((c, x) => (x === 0 ? c : '?')).join('')), { now: upTo(h).map((y) => [y, 0]) }) }
      yield { say: 'This pattern has the right runs in every row and every column. Return its rows.', board: draw(rows, columns, out, { good: out.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[y, x]] : []))) }) }
    },
  },
  hidden: [
    { name: 'One light stitch', in: { rows: [[]], columns: [[]] }, breaks: 'Expecting a run in every line. The right answer is one row with one light stitch, and not an empty list.', catches: ['Takes an empty list for an unknown line'] },
    { name: 'A single row', in: { rows: [[2, 1]], columns: [[], [1], [1], [], [1], []] }, breaks: 'Looking at the rows only. Three ways would fit the row, and the columns leave one.' },
    { name: 'A single column', in: { rows: [[1], [1], [], [1], [1]], columns: [[2, 2]] }, breaks: 'Mixing up rows and columns where the pattern is not a square.' },
    { name: 'A run that is too long', in: { rows: [[3], []], columns: [[1], [2]] }, breaks: 'Running past the end of a line. Both sums are 3, but a row of two stitches has no room for a run of three.' },
    { name: 'No guess needed', in: edge(['..##', '.###', '###.']), breaks: 'Keeping the first way that suits a row. Here the lines settle everything alone, while the way that lies furthest to the left is wrong.', catches: ['Takes the first way that fits for each row'] },
    { name: 'No line gives a first stitch', in: edge(['.#.##.', '....##', '#.##..', '#.#...', '..#.#.', '.#.#.#']), breaks: 'Giving up when no line alone is sure of anything. Here that is so from the very beginning, and there is still one pattern only.', catches: ['Stops when no line helps', 'Checks only how many are dark'] },
    { name: 'Again nothing to begin with', in: edge(['#....#.#', '.##.#..#', '#...#.#.', '..##.#.#', '#..#....', '.##..##.', '.##..#..', '##.#....']), breaks: 'Undoing too little after a dead end. Several trials fail before the first stitch is sure.', catches: ['Undoes only the guess', 'Lets two runs touch'] },
    { name: 'One dark stitch in every line', make: () => ({ rows: Array(25).fill([1]), columns: Array(25).fill([1]) }), breaks: 'Trying everything twice where nothing can be learned. There are 25 · 24 · 23 and so on patterns, each one is right, and no trial ever fails.' },
    { name: 'A chessboard', make: () => edge(upTo(25).map((y) => upTo(25).map((x) => ((x + y) % 2 ? '.' : '#')).join(''))), want: () => upTo(25).map((y) => upTo(25).map((x) => ((x + y) % 2 ? '.' : '#')).join('')), breaks: 'Leaving too little room for the runs of a line. Every second line has 13 runs of one stitch, the most there can be.' },
    { name: 'All light', make: () => ({ rows: Array(25).fill([]), columns: Array(25).fill([]) }), want: () => Array(25).fill('.'.repeat(25)), breaks: 'Treating a line without numbers as one you know nothing about.', catches: ['Takes an empty list for an unknown line'] },
    { name: 'By chance, largest size', size: 25, make: 'random', breaks: 'Stopping too early. Even where most stitches are dark, a few stay open after all lines have spoken, and one wrong way early on spoils the rest.', },
    { name: 'A guess that fails late, 25 by 25', make: () => DEEP, breaks: 'Guessing the first open stitch. What follows from a wrong one shows only many guesses later, and until then the work is done for nothing.', catches: ['row-by-row', 'sure-stitches'] },
    { name: 'A guess that fails late, 20 by 25', make: () => WIDE, breaks: 'Trusting a good start. More than half of the stitches come out without a guess, and the rest holds on for a long time.', catches: ['row-by-row', 'sure-stitches'] },
    { name: 'A misread number, 22 by 25', make: () => SPOILT, want: () => [], breaks: 'Hoping for a lucky guess. No pattern has these numbers, although all sums agree, so every branch has to fail.', catches: ['row-by-row', 'sure-stitches'] },
    { name: 'A misread number, 25 by 23', make: () => SPOILT_TOO, want: () => [], breaks: 'Looking for the contradiction in one place only. It shows after thousands of trials, and no single stitch is to blame.', catches: ['row-by-row', 'sure-stitches'] },
  ],
  random: (r, n = r.int(1, 5)) => {
    const w = n > 5 ? n : r.int(1, 5), dark = n > 5 ? 0.6 : r.pick([0.3, 0.5, 0.7])
    const input = edge(upTo(n).map(() => upTo(w).map(() => (r.chance(dark) ? '#' : '.')).join('')))
    if (n <= 5 && r.chance(0.25)) { const runs = r.pick([...input.rows, ...input.columns]); if (runs.length) runs[r.int(0, runs.length - 1)]++; else runs.push(1) }
    return input
  },

  approaches: [
    {
      id: 'row-by-row',
      name: 'Row by row, with an eye on the columns',
      time: 'O(kʰ · h · w)', space: 'O(k · h · w)',
      cost: 'For h rows, w columns and up to k ways to lay a row. In the first rows the columns rule out little, so a mistake in row 1 often shows only in row 10. Up to there everything is tried.',
      idea: [
        'List for every row all ways to lay its runs. The first run can begin anywhere, as long as the others still have room behind it.',
        'Then go down row by row. Take the first way, and look at each column from the top: do the runs that are finished have the right lengths? Is the last one not too long? Is there room left for the others? If all columns agree, go on with the next row. If no way fits, go back to the row above and take its next one.',
      ],
      right: 'Each pattern that fits the rows is one choice of a way for every row. A choice is only given up when a column can no longer become right, whatever comes below. So no pattern that fits is lost.',
      use: 'For patterns of up to about ten rows, and as a check.',
      views: { board: BOARD },
      *steps({ rows, columns }) {
        const h = rows.length, w = columns.length, options = rows.map((runs) => layings(runs, w)), pattern = [], events = []
        const wrongColumn = () => upTo(w).find((x) => {
          const column = columnOf(pattern, x), want = columns[x], have = runsOf(column), ends = column.endsWith('#')
          if (have.length > want.length || have.some((n, i) => (i === have.length - 1 && ends ? n > want[i] : n !== want[i]))) return true
          const rest = want.slice(have.length).reduce((a, b) => a + b + 1, 0) - (ends || have.length === want.length ? 0 : 1) + (ends ? want[have.length - 1] - have.at(-1) : 0)
          return rest > h - pattern.length
        })
        const search = () => {
          const y = pattern.length
          if (y === h) return true
          for (const [i, way] of options[y].entries()) {
            pattern.push(way)
            const bad = wrongColumn()
            events.push({ y, i, bad, pattern: [...pattern] })
            if (bad === undefined && search()) return true
            pattern.pop()
          }
          events.push({ y, back: true, pattern: [...pattern] })
          return false
        }
        const full = (some) => upTo(h).map((y) => some[y] ?? '?'.repeat(w))
        yield { at: 'begin', say: `The rows can be laid in ${listed(options.map((o) => o.length))} ways, from top to bottom.`, vars: {}, board: draw(rows, columns, full([])) }
        const found = search(), MOST = 24
        for (const [i, e] of events.entries()) {
          if (events.length > MOST + 2 && i >= MOST && i < events.length - 1) continue
          const later = events.length > MOST + 2 && i === events.length - 1 ? `${events.length - 1 - MOST} steps later. ` : ''
          if (e.back) yield { at: 'back', say: `${later}Row ${e.y + 1} has no further way. ${e.y ? `Go back to row ${e.y}.` : 'There is no row above it.'}`, vars: {}, board: draw(rows, columns, full(e.pattern)) }
          else yield { at: e.bad === undefined ? 'lay' : ['lay', 'wrong'], say: `${later}Row ${e.y + 1}, way ${e.i + 1} of ${options[e.y].length}. ${e.bad === undefined ? 'All columns can still become right.' : `Column ${e.bad + 1} can no longer become ${said(columns[e.bad])}.`}`, vars: {}, board: draw(rows, columns, full(e.pattern), e.bad === undefined ? { now: upTo(w).map((x) => [e.y, x]) } : { bad: upTo(e.y + 1).map((y) => [y, e.bad]), now: upTo(w).filter((x) => x !== e.bad).map((x) => [e.y, x]) }) }
        }
        if (!found) { yield { at: 'nothing', say: 'All ways for row 1 have failed. Return an empty list.', vars: {}, board: draw(rows, columns, full([])) }; return [] }
        yield { at: 'done', say: 'The last row is laid, and all columns are right. Return the pattern.', vars: {}, board: draw(rows, columns, pattern, { good: pattern.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [[y, x]] : []))) }) }
        return pattern
      },
      code: {
        python: `
def ways(runs, n):
    if not runs:
        return ['.' * n]
    first, rest, found = runs[0], runs[1:], []
    for start in range(n - first - sum(rest) - len(rest) + 1):
        head = '.' * start + '#' * first
        if rest:
            found += [head + '.' + tail for tail in ways(rest, n - len(head) - 1)]
        else:
            found.append(head + '.' * (n - len(head)))
    return found


def knit_pattern(rows, columns):
    h, w = len(rows), len(columns)
    options = [ways(runs, w) for runs in rows]
    pattern = []                                          #@ begin

    # Can the column still become right, with the rows that come below?
    def possible(x):
        runs, j, grown = columns[x], -1, 0                # grown: length of the run in hand
        for row in pattern:
            if row[x] == '#':
                if grown == 0:
                    j += 1
                grown += 1
                if j == len(runs) or grown > runs[j]:
                    return False
            else:
                if grown and grown < runs[j]:
                    return False
                grown = 0
        rest = runs[j + 1:]
        need = sum(rest) + len(rest)                      # with a light stitch before each
        need += runs[j] - grown if grown else -1 if rest else 0
        return need <= h - len(pattern)

    def search():
        y = len(pattern)
        if y == h:
            return True
        for way in options[y]:
            pattern.append(way)                           #@ lay
            if all(possible(x) for x in range(w)) and search():   #@ wrong
                return True
            pattern.pop()
        return False                                      #@ back

    if search():
        return pattern                                    #@ done
    return []                                             #@ nothing
`,
        js: `
function ways(runs, n) {
  if (!runs.length) return ['.'.repeat(n)];
  const [first, ...rest] = runs, found = [];
  const need = rest.reduce((sum, run) => sum + run + 1, first);
  for (let start = 0; start + need <= n; start++) {
    const head = '.'.repeat(start) + '#'.repeat(first), left = n - start - first;
    if (!rest.length) found.push(head + '.'.repeat(left));
    else for (const tail of ways(rest, left - 1)) found.push(head + '.' + tail);
  }
  return found;
}

function knitPattern(rows, columns) {
  const h = rows.length, w = columns.length;
  const options = rows.map((runs) => ways(runs, w));
  const pattern = [];                                     //@ begin

  // Can the column still become right, with the rows that come below?
  function possible(x) {
    const runs = columns[x];
    let j = -1, grown = 0;                                // grown: length of the run in hand
    for (const row of pattern) {
      if (row[x] === '#') {
        if (grown === 0) j++;
        grown++;
        if (j === runs.length || grown > runs[j]) return false;
      } else {
        if (grown && grown < runs[j]) return false;
        grown = 0;
      }
    }
    let need = grown ? runs[j] - grown : j + 1 < runs.length ? -1 : 0;
    for (let k = j + 1; k < runs.length; k++) need += runs[k] + 1;
    return need <= h - pattern.length;
  }

  function search() {
    const y = pattern.length;
    if (y === h) return true;
    for (const way of options[y]) {
      pattern.push(way);                                  //@ lay
      if (columns.every((_, x) => possible(x)) && search()) return true;   //@ wrong
      pattern.pop();
    }
    return false;                                         //@ back
  }

  return search() ? pattern : [];                         //@ done nothing
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<String>> options;
  static List<String> pattern;
  static int[][] columns;

  static List<String> ways(int[] runs, int j, int n) {
    if (j == runs.length) return List.of(".".repeat(n));
    int need = runs[j];
    for (int k = j + 1; k < runs.length; k++) need += runs[k] + 1;
    List<String> found = new ArrayList<>();
    for (int start = 0; start + need <= n; start++) {
      String head = ".".repeat(start) + "#".repeat(runs[j]);
      int left = n - head.length();
      if (j == runs.length - 1) found.add(head + ".".repeat(left));
      else for (String tail : ways(runs, j + 1, left - 1)) found.add(head + "." + tail);
    }
    return found;
  }

  // Can the column still become right, with the rows that come below?
  static boolean possible(int x) {
    int[] runs = columns[x];
    int j = -1, grown = 0;                                // grown: length of the run in hand
    for (String row : pattern) {
      if (row.charAt(x) == '#') {
        if (grown == 0) j++;
        grown++;
        if (j == runs.length || grown > runs[j]) return false;
      } else {
        if (grown > 0 && grown < runs[j]) return false;
        grown = 0;
      }
    }
    int need = grown > 0 ? runs[j] - grown : j + 1 < runs.length ? -1 : 0;
    for (int k = j + 1; k < runs.length; k++) need += runs[k] + 1;
    return need <= options.size() - pattern.size();
  }

  static boolean search() {
    int y = pattern.size();
    if (y == options.size()) return true;
    for (String way : options.get(y)) {
      pattern.add(way);                                   //@ lay
      boolean good = true;
      for (int x = 0; good && x < columns.length; x++) good = possible(x);   //@ wrong
      if (good && search()) return true;
      pattern.remove(y);
    }
    return false;                                         //@ back
  }

  static String[] knitPattern(int[][] rows, int[][] theColumns) {
    columns = theColumns;
    options = new ArrayList<>();
    for (int[] runs : rows) options.add(ways(runs, 0, columns.length));
    pattern = new ArrayList<>();                          //@ begin
    if (!search()) return new String[0];                  //@ nothing
    return pattern.toArray(new String[0]);                //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> options;
vector<string> pattern;
vector<vector<int>> cols;

vector<string> ways(const vector<int>& runs, size_t j, int n) {
  if (j == runs.size()) return {string(n, '.')};
  int need = runs[j];
  for (size_t k = j + 1; k < runs.size(); k++) need += runs[k] + 1;
  vector<string> found;
  for (int start = 0; start + need <= n; start++) {
    string head = string(start, '.') + string(runs[j], '#');
    int left = n - head.size();
    if (j + 1 == runs.size()) found.push_back(head + string(left, '.'));
    else for (auto& tail : ways(runs, j + 1, left - 1)) found.push_back(head + "." + tail);
  }
  return found;
}

// Can the column still become right, with the rows that come below?
bool possible(int x) {
  const vector<int>& runs = cols[x];
  int j = -1, grown = 0, m = runs.size();                 // grown: length of the run in hand
  for (auto& row : pattern) {
    if (row[x] == '#') {
      if (grown == 0) j++;
      grown++;
      if (j == m || grown > runs[j]) return false;
    } else {
      if (grown > 0 && grown < runs[j]) return false;
      grown = 0;
    }
  }
  int need = grown > 0 ? runs[j] - grown : j + 1 < m ? -1 : 0;
  for (int k = j + 1; k < m; k++) need += runs[k] + 1;
  return need <= (int)options.size() - (int)pattern.size();
}

bool search() {
  size_t y = pattern.size();
  if (y == options.size()) return true;
  for (auto& way : options[y]) {
    pattern.push_back(way);                               //@ lay
    bool good = true;
    for (size_t x = 0; good && x < cols.size(); x++) good = possible(x);   //@ wrong
    if (good && search()) return true;
    pattern.pop_back();
  }
  return false;                                           //@ back
}

vector<string> knitPattern(vector<vector<int>> rows, const vector<vector<int>>& columns) {
  cols = columns;
  options.clear();
  for (auto& runs : rows) options.push_back(ways(runs, 0, columns.size()));
  pattern.clear();                                        //@ begin
  if (!search()) return {};                               //@ nothing
  return pattern;                                         //@ done
}
`,
      },
    },
    {
      id: 'sure-stitches',
      name: 'What every way of a line shares',
      time: 'O(2ᵒ · l · n · r)', space: 'O(h · w + n · r)',
      cost: 'For lines of n stitches with r runs, l looks after each guess and o open stitches. By chance with 60 of 100 stitches dark, most patterns need no guess. With 30 to 40 of 100 dark, nearly none was finished after 200,000 looks.',
      idea: [
        'Look at a single line. Of all ways to lay its runs, which stitches are dark in every one, and which are light in every one? These are sure. There may be thousands of ways, but a table gets by without listing them: can the runs from number j on fill the stitches from place i on? Either stitch i is light and the same runs fill the rest, or run j begins here and a light stitch follows it.',
        'While the table is filled, each stitch notes the colours it can have. A stitch that comes up in one colour only is sure. A light column and a light row behind the pattern save a special case at the end of a line.',
        'A new stitch is news for the line that crosses there, so this line goes into the queue. When the queue is empty and stitches are still open, guess the first one dark and go on as before. If some line has no way left, take back everything since the guess, and the stitch is light.',
      ],
      right: 'A stitch is set only if all ways of its line agree on it, so it has this colour in every pattern that fits what is known. Only a guess may be wrong, and for a guess both colours are tried. When no stitch is open, each line was looked at after its last change and has a way, and that way is the line itself.',
      use: 'For puzzles made for people. They nearly always come out without a guess.',
      views: { board: BOARD, ways: WAYS },
      steps: looking(false),
      code: codeOf(false),
    },
    {
      id: 'try-both-colours',
      name: 'Try both colours before you guess',
      time: 'O(2ᵍ · o · l · n · r)', space: 'O(h · w + n · r)',
      cost: 'As before, but every open stitch may be tried twice before a guess, o of them. For this price the number g of guesses stays small: 0 to 4 in the hard tests, where the way before it has not finished after 190,000.',
      idea: [
        'A wrong guess costs much when the fault shows late. So try first. Give an open stitch a colour, follow it up and take everything back. If some line had no way left, the other colour is sure, without a guess. Go round again until a whole round brings nothing new.',
        'Most trials can be left out. Say dark at one stitch led to nine others and to no contradiction. Trying one of these nine, in the colour it got, leads to a part of the same stitches. So it cannot fail.',
        'If a round fails nowhere, guess the trial that settled most stitches, and if it is wrong, take its other colour.',
        'Where nearly everything fits, trials teach nothing: with one dark stitch in every line they need 200,000 looks. So dare a dive before each round. Make the first open stitch dark, follow it up, then the next one, without turning round. If that goes well to the end, you are done. If not, take it all back.',
      ],
      right: 'If a colour leads to a line without a way, no pattern has this colour there. So setting the other one loses nothing. Leaving a trial out loses nothing either: the more is known, the more a line says, so a trial that starts with less never finds a contradiction that the larger one did not meet. And a guess still has both sides.',
      use: 'When looks are cheap and guesses are expensive. The same trial before the guess helps with number puzzles and with timetables.',
      views: { board: BOARD, ways: WAYS },
      steps: looking(true),
      code: codeOf(true),
    },
  ],
  wrong: [
    {
      name: 'Takes the first way that fits for each row',
      js: `
function ways(runs, n) {
  if (!runs.length) return ['.'.repeat(n)];
  const [first, ...rest] = runs, found = [];
  const need = rest.reduce((sum, run) => sum + run + 1, first);
  for (let start = 0; start + need <= n; start++) {
    const head = '.'.repeat(start) + '#'.repeat(first), left = n - start - first;
    if (!rest.length) found.push(head + '.'.repeat(left));
    else for (const tail of ways(rest, left - 1)) found.push(head + '.' + tail);
  }
  return found;
}
function knitPattern(rows, columns) {
  const pattern = [];
  const possible = (runs, x) => {
    const have = pattern.map((row) => row[x]).join('').split('.').filter(Boolean).map((r) => r.length);
    const open = pattern.at(-1)[x] === '#';
    if (have.length > runs.length) return false;
    if (have.some((n, i) => (open && i === have.length - 1 ? n > runs[i] : n !== runs[i]))) return false;
    const rest = runs.slice(have.length), left = rows.length - pattern.length;
    return rest.reduce((a, b) => a + b + 1, 0) - (open || !rest.length ? 0 : 1) + (open ? runs[have.length - 1] - have.at(-1) : 0) <= left;
  };
  for (const runs of rows) {
    const way = ways(runs, columns.length).find((w) => {
      pattern.push(w);
      const good = columns.every(possible);
      pattern.pop();
      return good;
    });
    if (!way) return [];
    pattern.push(way);
  }
  return pattern;
}
`,
    },
    ...[
      ['Stops when no line helps', { stop: true }],
      ['Undoes only the guess', { little: true }],
      ['Lets two runs touch', { touch: true }],
      ['Takes an empty list for an unknown line', { empty: true }],
      ['Checks only how many are dark', { count: true }],
    ].map(([name, { stop, little, touch, empty, count }]) => ({
      name,
      js: `
function knitPattern(rows, columns) {
  const h = rows.length, w = columns.length, lines = [...rows, ...columns];
  const pattern = rows.map(() => Array(w).fill('?')), trail = [];
  const cells = (at) => (at < h ? pattern[at].map((_, x) => [at, x]) : pattern.map((_, y) => [y, at - h]));
  function look(at) {
    const line = cells(at).map(([y, x]) => pattern[y][x]), runs = lines[at], n = line.length, known = new Map();
    const dark = Array(n).fill(false), light = Array(n).fill(false);
${empty ? "    if (!runs.length) return line;\n" : ''}${count ? `    if (at >= h) {
      const sum = runs.reduce((a, b) => a + b, 0), have = line.filter((c) => c === '#').length, open = line.filter((c) => c === '?').length;
      if (have > sum || have + open < sum) return null;
      return line.map((c) => (c !== '?' ? c : have === sum ? '.' : have + open === sum ? '#' : '?'));
    }
` : ''}    const fits = (i, j) => {
      if (i >= n) return j === runs.length;
      const key = i * 50 + j;
      if (known.has(key)) return known.get(key);
      let ok = false;
      if (line[i] !== '#' && fits(i + 1, j)) ok = light[i] = true;
      const end = j < runs.length ? i + runs[j] : n + 1;
      if (end <= n && ${touch ? '' : "line[end] !== '#' && "}!line.slice(i, end).includes('.') && fits(end${touch ? '' : ' + 1'}, j + 1)) {
        dark.fill(true, i, end);
        ${touch ? '' : 'light.fill(true, end, end + 1);'}
        ok = true;
      }
      known.set(key, ok);
      return ok;
    };
    return fits(0, 0) ? line.map((_, i) => (dark[i] === light[i] ? '?' : dark[i] ? '#' : '.')) : null;
  }
  function settle(waiting) {
    for (const at of waiting) {
      const after = look(at);
      if (!after) return false;
      cells(at).forEach(([y, x], k) => {
        if (pattern[y][x] !== '?' || after[k] === '?') return;
        pattern[y][x] = after[k];
        trail.push([y, x]);
        waiting.push(at < h ? h + x : y);
      });
    }
    return true;
  }
  function search() {
    const y = pattern.findIndex((row) => row.includes('?'));
    if (y < 0) return true;
${stop ? '    return false;\n' : ''}    const x = pattern[y].indexOf('?'), mark = trail.length;
    for (const stitch of '#.') {
      pattern[y][x] = stitch;
      trail.push([y, x]);
      if (settle([y, h + x]) && search()) return true;
${little ? "      pattern[y][x] = '?';\n      trail.length = mark;" : "      for (const [a, b] of trail.splice(mark)) pattern[a][b] = '?';"}
    }
    return false;
  }
  return settle(lines.map((_, at) => at)) && search() ? pattern.map((row) => row.join('')) : [];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Stopping when the lines fall silent', text: 'In the first sample ten stitches come out of single lines, and the rest needs a trial. Some patterns have no sure stitch at all at the start.', wrong: 'Stops when no line helps', shows: edge(['.##', '###', '##.']) },
    { title: 'Undoing only the stitch you guessed', text: 'Everything that followed from it has to go too, in rows and in columns. So write down the order in which stitches were set, and take them off from the end.', wrong: 'Undoes only the guess', shows: edge(['.#.', '.##', '..#', '#..']) },
    { title: 'Keeping the first way that suits a row', text: 'A way that the columns still allow in row 2 may turn out wrong much further down, so you have to be able to come back to it.', wrong: 'Takes the first way that fits for each row', shows: edge(['.##', '#.#', '...']) },
    { title: 'Forgetting the gap between two runs', text: 'Two runs of 1 need three stitches, for side by side they would be a run of 2.', wrong: 'Lets two runs touch', shows: edge(['#.#', '...', '.#.']) },
    { title: 'Reading an empty list as a faded number', text: 'An empty list says that the line has no dark stitch, and so all its stitches are sure at once.', wrong: 'Takes an empty list for an unknown line', shows: edge(['...', '...', '#.#']) },
    { title: 'Counting the dark stitches of a column only', text: 'Two runs of 1 and one run of 2 have the same sum and are not the same column.', wrong: 'Checks only how many are dark', shows: edge(['.##', '##.', '#.#']) },
  ],
  questions: [
    { q: 'How long does a look at one line take?', a: 'The table has one entry for each stitch and each run, at most 26 · 14. For each entry a run has to be checked for light stitches, which is at most 25 steps. In practice a look takes a few millionths of a second.' },
    { q: 'Why does the third way not try stitches that came out of another trial?', a: 'Say dark at A led to light at B and to no contradiction. Then light at B alone leads to some of the same stitches, and to nothing else. So nothing can go wrong there. Dark at B is another matter and is still tried.' },
    { q: 'Is there a quick way for every pattern?', a: 'Nobody knows one. To say whether numbers belong to a pattern is as hard as the hardest puzzles of this kind. The trials keep the guesses few on patterns of this size, but larger ones can be made that need very many.' },
    { q: 'How would I find out whether there is one pattern only?', a: 'Do not stop at the first one. Note it, go on as if it had been a dead end, and stop when a second one comes up. Only what comes from guesses has to be searched again.' },
    { q: 'Could I remember what a line said before?', a: 'Yes. The same line in the same state comes up again and again while trying, so a table from its state to the answer saves many looks. It costs memory, so throw it away when it gets too large.' },
  ],
  related: ['fill-a-number-puzzle', 'fill-the-crossword', 'every-column-covered-exactly-once', 'settings-that-please-guests-with-three-wishes'],
}
