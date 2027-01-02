const upTo = (k, from = 0) => Array.from({ length: Math.max(0, k - from) }, (_, i) => i + from)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const LIST = { type: 'grid', look: 'table', label: 'rows are tents, columns are days' }
const THREADS = { type: 'graph', label: 'threads: who still needs which duty' }
/** The list with its empty cells, as a picture. */
const sheet = (table, tone = {}, arrows) => ({ rows: table.map((row) => row.map((v) => v || '')), top: upTo(table.length), left: upTo(table.length), tone, ...(arrows ? { arrows } : {}) })
const turn = (table) => table.map((_, c) => table.map((row) => row[c]))
const begun = (n, rota) => upTo(n).map((i) => upTo(n).map((c) => rota[i]?.[c] ?? 0))
const given = (rota) => rota.flatMap((row, i) => row.map((_, c) => [i, c]))
const right = (n, rota, table) => table.length === n && table.every((row) => Array.isArray(row) && row.length === n && row.every((v) => Number.isInteger(v) && v >= 1 && v <= n) && new Set(row).size === n) && upTo(n).every((c) => new Set(table.map((row) => row[c])).size === n) && rota.every((row, i) => row.every((v, c) => table[i][c] === v))

export default {
  rank: 17037,
  title: 'Finish the duty list of a camp',
  known: ['Ryser’s theorem', 'Latin square', 'edge colouring'],
  also: ['finish a table so that no number repeats in a line', 'complete a latin rectangle', 'latin square completion', 'bipartite edge colouring', 'Kempe chain'],
  level: 'very hard',
  sections: ['matrices', 'backtracking'],
  parts: { 'advanced-graphs': 'matching' },
  tags: ['matching', 'graph', 'matrix', 'backtracking'],
  topics: ['graphs'],
  about: 'Every tent does every duty once, and never two tents the same one on a day. The list has been begun. Can it be finished, and how?',

  task: [
    'A camp has `n` tents and `n` duties and lasts `n` days. Tents and days are numbered from 0, duties from 1. On each day every tent has one duty and every duty one tent, and in the end each tent has done each duty exactly once.',
    '`rota` is the beginning of the list. It has one row for each of the first tents, with their duties on the first days, and all rows are equally long. So far no duty stands twice in a row or in a column. The list can also be empty.',
    'Return the whole list, `n` rows of `n` duties, with the beginning unchanged in its upper left corner. If that is impossible, return an empty list. Often there are many right answers, and every one of them counts.',
  ],
  call: {
    name: 'finishRota',
    takes: {
      n: { type: 'int', label: 'Tents, duties and days', min: 1, max: 100, most: 6 },
      rota: { type: 'int[][]', label: 'The list so far', min: 1, max: 100, least: 0, upTo: 100, most: 6 },
    },
    gives: 'int[][]',
    valid({ n, rota }) {
      if (rota.length > n) return `With n = ${n} there are only ${n} tents, so there cannot be ${rota.length} rows.`
      if (rota.some((row) => !row.length || row.length !== rota[0].length)) return 'All rows need the same length, and at least one duty.'
      if (rota.length && rota[0].length > n) return `The camp lasts only ${n} days.`
      if (rota.some((row) => row.some((v) => v > n))) return `There are only the duties 1 to ${n}.`
      if (rota.some((row) => new Set(row).size < row.length)) return 'A tent has the same duty twice.'
      if (rota.length && rota[0].some((_, c) => new Set(rota.map((row) => row[c])).size < rota.length)) return 'On one day two tents have the same duty.'
    },
  },
  same: (got, want, { n, rota }) => Array.isArray(got) && (want.length ? right(n, rota, got) : got.length === 0),
  examples: [
    { in: { n: 5, rota: [[5, 1, 2], [4, 3, 5], [2, 5, 4]] }, out: [[5, 1, 2, 3, 4], [4, 3, 5, 2, 1], [2, 5, 4, 1, 3], [1, 2, 3, 4, 5], [3, 4, 1, 5, 2]], why: 'The upper left corner is as it was, and every row and every column has the duties 1 to 5. If tent 1 took duty 1 on day 3, tent 2 would be stuck: it still needs 1 and 3, and tent 0 has 3 on that day.' },
    { in: { n: 4, rota: [[3, 1, 2], [1, 2, 3], [2, 3, 4]] }, out: [], why: 'Tents 0 and 1 both still need duty 4, and both have only day 3 left.' },
    { in: { n: 3, rota: [] }, out: [[1, 2, 3], [2, 3, 1], [3, 1, 2]], why: 'Nothing is fixed, so any list will do in which no duty repeats in a line.' },
  ],
  limits: [
    { is: '`n` from 1 to 100', so: 'The list has up to 10,000 cells, and trying all numbers in them would never end. A few hundred steps for each cell are fine.' },
    { is: '0 to `n` rows, each with 1 to `n` duties', so: 'The beginning can be a narrow strip, a few full rows, or the whole list.' },
  ],
  hints: [
    'First think only of the tents that stand in the list already, and of the days that are left. A duty can be done once a day. How many of these tents may still need it at most?',
    'Draw a thread from each tent to each duty it still needs. One day is a set of threads in which nobody stands twice. Which duties must not be left out on that day, if the rest of the days should still be enough?',
    'You can also go duty by duty and repair: if a tent needs a duty on a day on which another tent has it, let that other tent swap two of its days. What may happen then, and why does it end?',
  ],
  asks: {
    views: { table: LIST },
    *steps({ n, rota }) {
      const start = begun(n, rota), put = (cells) => { const t = start.map((row) => [...row]); for (const [i, c, v] of cells) t[i][c] = v; return t }, kept = given(rota)
      const done = finish(n, rota)
      yield { say: 'Five tents, five days, five duties. The first three tents know their duties for the first three days.', table: sheet(start, { kept }) }
      yield { say: 'No duty may stand twice in a row or in a column. Tent 0 still needs 3 and 4, so this is allowed.', table: sheet(put([[0, 3, 3], [0, 4, 4]]), { kept, now: [[0, 3], [0, 4]] }) }
      yield { say: 'Tent 1 needs 1 and 2. This looks fine too. But now tent 2 needs 1 and 3, and on day 3 both are taken.', table: sheet(put([[0, 3, 3], [0, 4, 4], [1, 3, 1], [1, 4, 2]]), { kept, now: [[1, 3], [1, 4]], bad: [[2, 3]] }) }
      yield { say: 'The other way round it works for these three tents.', table: sheet(put([[0, 3, 3], [0, 4, 4], [1, 3, 2], [1, 4, 1], [2, 3, 1], [2, 4, 3]]), { kept, good: [[0, 3], [0, 4], [1, 3], [1, 4], [2, 3], [2, 4]] }) }
      yield { say: 'And this is a whole list. Every row and every column has the duties 1 to 5.', table: sheet(done, { kept, good: upTo(n).flatMap((i) => upTo(n).filter((c) => !rota[i]?.[c]).map((c) => [i, c])) }) }
    },
  },
  hidden: [
    { name: 'One tent, nothing fixed', in: { n: 1, rota: [] }, breaks: 'Reading the length of the first row although there is no row.' },
    { name: 'The list is full already', in: { n: 3, rota: [[2, 1, 3], [3, 2, 1], [1, 3, 2]] }, breaks: 'Asking for more places than a duty can have. Each stands there three times, and that is exactly what it takes.', catches: ['Asks for one place too many'] },
    { name: 'The first day of all tents', in: { n: 4, rota: [[1], [3], [2], [4]] }, breaks: 'Taking the first duty that fits. One column is complete, all rows are still open, and then a tent gets stuck.', catches: ['Takes the first duty that fits'] },
    { name: 'A duty that nobody has done yet', in: { n: 4, rota: [[1, 3], [3, 2], [2, 1]] }, breaks: 'Counting only the duties that stand in the corner. Duty 4 is not there, so three tents need it, and two days are left.', catches: ['Counts only duties that are in the corner', 'Never says that it is impossible'] },
    { name: 'Two tents, two days', in: { n: 3, rota: [[2, 3], [3, 2]] }, breaks: 'Overlooking duty 1, because it is not in the corner. Both tents need it on the only day that is left.', catches: ['Counts only duties that are in the corner'] },
    { name: 'One place too few', in: { n: 5, rota: [[1, 2, 3, 4], [2, 3, 4, 1], [3, 4, 5, 2]] }, breaks: 'Saying yes because nothing repeats so far. Duty 5 stands once, two places are needed.', catches: ['Never says that it is impossible'] },
    { name: 'Exactly as many as needed', in: { n: 4, rota: [[4, 2, 1], [2, 1, 3], [1, 3, 4]] }, breaks: 'Asking for one place more than necessary. Duties 2, 3 and 4 stand twice, and two is enough.', catches: ['Asks for one place too many'] },
    { name: 'Three tents, two days', in: { n: 5, rota: [[3, 1], [1, 2], [2, 3]] }, breaks: 'Filling one row after the other, even with the best pairs inside each row. The rows above take away what the third tent needs.', catches: ['Row by row, each with pairs'] },
    { name: 'Eight duties nobody has done', size: 20, make: (r, n) => narrow(r, n), want: () => [], breaks: 'Looking only at duties that stand in the corner. And trying everything: eight duties can be written down in endless ways before it is clear that they do not fit.', catches: ['try-and-go-back', 'Counts only duties that are in the corner', 'Never says that it is impossible'] },
    { name: 'Largest size, nothing fixed', size: 100, make: (r, n) => ({ n, rota: [] }), breaks: 'Trying and going back. The first rows are quickly filled, then the same dead ends come again and again.', catches: ['try-and-go-back', 'Takes the first duty that fits'] },
    { name: 'Largest size, only the first day', size: 100, make: (r, n) => corner(r, n, n, 1), breaks: 'Code that is slow when all rows are there already, but almost empty: 9,900 cells in 100 rows.', catches: ['try-and-go-back', 'Takes the first duty that fits'] },
    { name: 'Largest size, a quarter is fixed', size: 100, make: (r, n) => corner(r, n, n >> 1, n >> 1), breaks: 'Trying and going back, or taking the first duty that fits. In 7,500 empty cells one is stuck for sure.', catches: ['try-and-go-back'] },
    { name: 'Largest size, every place counts', size: 100, make: (r, n) => corner(r, n, Math.ceil(0.7 * n), Math.ceil(0.7 * n), true), breaks: 'Choosing any pairs at all. Many duties stand in the corner exactly 40 times, and those have to be done on each of the 30 days that are left.', catches: ['try-and-go-back', 'Row by row, each with pairs'] },
    { name: 'Largest size, one duty too seldom', size: 100, make: (r, n) => seldom(r, n), want: () => [], breaks: 'Trying everything before saying no. All duties but one stand often enough.', catches: ['try-and-go-back', 'Never says that it is impossible'] },
    { name: 'Largest size, 99 rows are there', size: 100, make: (r, n) => corner(r, n, n - 1, n), breaks: 'New rows that do not look at the columns. The last row is the only thing missing, and there is a single right one.', catches: ['Adds rows that are only shifted'] },
  ],
  random(r, n) {
    if (n) return corner(r, n, Math.ceil(0.6 * n), Math.ceil(0.6 * n))
    const size = r.int(1, 5), rows = r.int(0, size), long = r.int(1, size), rota = []
    for (let i = 0; i < rows; i++) {
      const row = []
      for (let c = 0; c < long; c++) { const free = upTo(size + 1, 1).filter((v) => !row.includes(v) && !rota.some((other) => other[c] === v)); if (free.length) row.push(r.pick(free)) }
      if (row.length < long) break
      rota.push(row)
    }
    return { n: size, rota }
  },

  approaches: [
    {
      id: 'try-and-go-back',
      name: 'Try a duty, go back when stuck',
      time: 'O(nᵉ)', space: 'O(n²)',
      growth: false,
      cost: 'e is the number of empty cells. Each of them has up to n duties to try. With 20 tents and a corner that cannot be finished, no machine gets to the end of the tries.',
      idea: [
        'Go through the empty cells row by row. Write down the smallest duty that is still missing in this row and in this column.',
        'If nothing fits in a cell, an earlier choice was wrong. Clear the cell, go back to the one before, and take the next larger duty there. If you come back to the very first cell and nothing is left there either, there is no list.',
      ],
      right: 'Every cell tries all its duties for every filling of the cells before it. So each possible list would come up, and only fillings that already break a rule are cut short.',
      use: 'For small lists up to about 8 days, and when there are more rules, such as boxes or wishes of single tents.',
      views: { table: LIST },
      *steps({ n, rota }) {
        const t = begun(n, rota), kept = given(rota), cells = upTo(n).flatMap((i) => upTo(n).filter((c) => !t[i][c]).map((c) => [i, c]))
        const fits = (i, c, v) => !t[i].includes(v) && !t.some((row) => row[c] === v)
        yield { at: 'begin', say: cells.length ? `${cells.length === 1 ? 'One cell is' : `${cells.length} cells are`} empty. Fill them row by row, always with the smallest duty that fits.` : 'No cell is empty, so the list is finished.', vars: {}, table: sheet(t, { kept }) }
        let k = 0, backs = 0, told = 0, calm = false
        while (k >= 0 && k < cells.length) {
          const [i, c] = cells[k], old = t[i][c]
          t[i][c] = 0
          let v = old + 1
          while (v <= n && !fits(i, c, v)) v++
          if (v <= n) {
            t[i][c] = v
            const end = k === cells.length - 1
            if (!calm && (old || c === n - 1 || end || cells[k + 1][0] !== i) && told++ < 24) yield { at: 'put', say: old ? `Back at tent ${i}, day ${c}: after ${old} comes ${v}. Go on from here.` : c === n - 1 && cells[k - 1]?.[0] === i ? `Tent ${i} gets ${list(cells.slice(0, k + 1).filter((x) => x[0] === i).map((x) => t[i][x[1]]))}, in each cell the smallest duty that fits.` : `Tent ${i}, day ${c}: ${v} is the smallest duty that fits.`, vars: {}, table: sheet(t, { kept, now: cells.slice(0, k + 1).filter((x) => x[0] === i) }) }
            k++
          } else {
            backs++
            if (!calm && told++ < 24) yield { at: 'back', say: old ? `After ${old} nothing else fits for tent ${i} on day ${c}. Go back one more cell.` : `Tent ${i}, day ${c}: nothing fits any more. Go back to the cell before.`, vars: {}, table: sheet(t, { kept, bad: [[i, c]] }) }
            calm = told >= 24
            k--
          }
        }
        yield { at: 'end', say: k < 0 ? `Even the first empty cell has nothing left to try. There is no list, so return an empty one.` : `All cells are filled. ${backs ? `That took ${backs === 1 ? 'one step' : `${backs} steps`} back.` : 'Nobody had to go back.'}`, vars: {}, table: sheet(t, k < 0 ? { kept } : { kept, good: cells }) }
        return k < 0 ? [] : t
      },
      code: {
        python: `
def finish_rota(n, rota):
    table = [[0] * n for _ in range(n)]
    for i, row in enumerate(rota):
        table[i][:len(row)] = row
    in_row = [[v in row for v in range(n + 1)] for row in table]
    in_day = [[v in day for v in range(n + 1)] for day in zip(*table)]
    empty = [(i, c) for i in range(n) for c in range(n) if table[i][c] == 0]   #@ begin

    k = 0
    while 0 <= k < len(empty):
        i, c = empty[k]
        old = table[i][c]
        if old > 0:
            in_row[i][old] = in_day[c][old] = False
        v = old + 1
        while v <= n and (in_row[i][v] or in_day[c][v]):
            v += 1
        if v <= n:
            table[i][c] = v                        #@ put
            in_row[i][v] = in_day[c][v] = True     #@ put
            k += 1
        else:
            table[i][c] = 0                        #@ back
            k -= 1                                 #@ back
    return [] if k < 0 else table                  #@ end
`,
        js: `
function finishRota(n, rota) {
  const table = Array.from({ length: n }, () => Array(n).fill(0)), empty = [];
  const inRow = Array.from({ length: n }, () => Array(n + 1).fill(false));
  const inDay = Array.from({ length: n }, () => Array(n + 1).fill(false));
  rota.forEach((row, i) => row.forEach((v, c) => {
    table[i][c] = v;
    inRow[i][v] = inDay[c][v] = true;
  }));
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < n; c++) if (table[i][c] === 0) empty.push([i, c]);   //@ begin
  }

  let k = 0;
  while (k >= 0 && k < empty.length) {
    const [i, c] = empty[k], old = table[i][c];
    if (old > 0) inRow[i][old] = inDay[c][old] = false;
    let v = old + 1;
    while (v <= n && (inRow[i][v] || inDay[c][v])) v++;
    if (v <= n) {
      table[i][c] = v;                             //@ put
      inRow[i][v] = inDay[c][v] = true;            //@ put
      k++;
    } else {
      table[i][c] = 0;                             //@ back
      k--;                                         //@ back
    }
  }
  return k < 0 ? [] : table;                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] finishRota(int n, int[][] rota) {
    int[][] table = new int[n][n];
    boolean[][] inRow = new boolean[n][n + 1], inDay = new boolean[n][n + 1];
    for (int i = 0; i < rota.length; i++) {
      for (int c = 0; c < rota[i].length; c++) {
        int v = rota[i][c];
        table[i][c] = v;
        inRow[i][v] = inDay[c][v] = true;
      }
    }
    List<int[]> empty = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      for (int c = 0; c < n; c++) if (table[i][c] == 0) empty.add(new int[] {i, c});   //@ begin
    }

    int k = 0;
    while (k >= 0 && k < empty.size()) {
      int i = empty.get(k)[0], c = empty.get(k)[1], old = table[i][c];
      if (old > 0) inRow[i][old] = inDay[c][old] = false;
      int v = old + 1;
      while (v <= n && (inRow[i][v] || inDay[c][v])) v++;
      if (v <= n) {
        table[i][c] = v;                           //@ put
        inRow[i][v] = inDay[c][v] = true;          //@ put
        k++;
      } else {
        table[i][c] = 0;                           //@ back
        k--;                                       //@ back
      }
    }
    return k < 0 ? new int[0][] : table;           //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> finishRota(int n, const vector<vector<int>>& rota) {
  vector<vector<int>> table(n, vector<int>(n, 0));
  vector<vector<char>> inRow(n, vector<char>(n + 1, 0)), inDay = inRow;
  for (int i = 0; i < (int)rota.size(); i++) {
    for (int c = 0; c < (int)rota[i].size(); c++) {
      int v = rota[i][c];
      table[i][c] = v;
      inRow[i][v] = inDay[c][v] = 1;
    }
  }
  vector<pair<int, int>> empty;
  for (int i = 0; i < n; i++) {
    for (int c = 0; c < n; c++) if (table[i][c] == 0) empty.push_back({i, c});   //@ begin
  }

  int k = 0;
  while (k >= 0 && k < (int)empty.size()) {
    auto [i, c] = empty[k];
    int old = table[i][c];
    if (old > 0) inRow[i][old] = inDay[c][old] = 0;
    int v = old + 1;
    while (v <= n && (inRow[i][v] || inDay[c][v])) v++;
    if (v <= n) {
      table[i][c] = v;                             //@ put
      inRow[i][v] = inDay[c][v] = 1;               //@ put
      k++;
    } else {
      table[i][c] = 0;                             //@ back
      k--;                                         //@ back
    }
  }
  if (k < 0) return {};
  return table;                                    //@ end
}
`,
      },
    },
    {
      id: 'a-whole-day-at-once',
      name: 'Fill a whole day at once, with perfect pairs',
      time: 'O(n² · e)', space: 'O(n²)',
      growth: false,
      cost: 'e is the number of empty cells. Each day and each new row is one search for n pairs, and each pair may look at up to n² threads. With 100 tents that is 198 searches at most, and nearly all pairs are found after a short look.',
      idea: [
        'Take the r tents that are in the list and the s days that are filled. A duty that stands `k` times in the corner is still needed by `r − k` tents, and only `n − s` days are left. So each duty must stand there at least `r + s − n` times.',
        'Draw a thread from each tent to each duty it needs. Every tent has `n − s` threads, but some duties have fewer. Add helper tents for the missing ones, `n − r` in all. Now every tent and every duty has exactly `n − s` threads.',
        'Then there is a choice of n threads in which nobody stands twice: that is one day. Take them out, and everybody has one thread less, so it works again for the next day. In the end forget the helpers.',
        'Now all given rows are full. For each new row do the same with days and the duties that are still missing on them.',
      ],
      right: [
        'If a duty stands too seldom, it cannot fit into the days that are left. Otherwise all have the same number of threads. Take any group of tents: their threads end at duties that hold no more threads each, so they reach at least as many duties as there are tents. That is exactly when everybody can be paired.',
        'After the corner has been widened, each duty stands once in every full row. So it is missing on `n − r` days, and each day lacks `n − r` duties. All are equal again, without any helper.',
      ],
      use: 'When you want to see why it always works. It also fills shifts, lessons and tournaments day by day.',
      views: { table: LIST, threads: THREADS },
      *steps({ n, rota }) {
        const kept = given(rota), none = !rota.length
        if (none) rota = [upTo(n + 1, 1)]
        const r = rota.length, s = rota[0].length, t = begun(n, rota), count = countOf(n, rota), must = r + s - n
        const wants = upTo(n).map((i) => upTo(n + 1).map((v) => (i < r && v && !rota[i].includes(v) ? 1 : 0)))
        const pos = [...upTo(n).map((i) => [0, 0.62 * i]), ...upTo(n).map((i) => [2.6, 0.62 * i])]
        const net = (names, who, tone = {}) => ({ nodes: [...names, ...upTo(n + 1, 1)], pos, edges: wants.flatMap((row, i) => row.flatMap((k, v) => upTo(k).map(() => [i, n + v - 1]))), tone, paths: who ? { good: who.flatMap((i, v) => (v ? [[i, n + v - 1]] : [])) } : {} })
        const tents = upTo(n).map((i) => (i < r ? `t${i}` : '+')), days = upTo(n).map((c) => `d${c}`), rare = upTo(n + 1, 1).filter((v) => count[v] < must), tight = upTo(n + 1, 1).filter((v) => count[v] === must)
        const size = `${r === 1 ? 'one tent' : `${r} tents`} and ${s === 1 ? 'one day' : `${s} days`}`
        if (rare.length) {
          yield { at: ['count', 'no'], say: `With ${size} in the corner each duty must stand there at least ${must === 1 ? 'once' : `${must} times`}. ${rare.length > 1 ? `Duties ${list(rare)} do` : `Duty ${rare[0]} does`} not. Return an empty list.`, vars: {}, table: sheet(t, { kept }), threads: net(tents, null, { bad: rare.map((v) => n + v - 1) }) }
          return []
        }
        yield { at: none ? ['any', 'count'] : 'count', say: must > 0 ? `${none ? 'Nothing is fixed, so begin with any first row. ' : ''}With ${size} in the corner each duty must stand there at least ${must === 1 ? 'once' : `${must} times`}. All of them do${tight.length && tight.length < n ? `, ${list(tight)} just so` : ''}.` : 'The corner is so small that every duty still has days enough.', vars: {}, table: sheet(t, { kept }), threads: net(tents.map((x) => (x === '+' ? '' : x)), null, { gone: upTo(n, r) }) }
        if (r < n && s < n) {
          let helper = r, room = n - s
          for (let v = 1; v <= n; v++) for (let k = count[v] - must; k > 0; k--) { wants[helper][v]++; if (--room === 0) { helper++; room = n - s } }
          yield { at: 'helper', say: `Put in ${n - r === 1 ? 'one helper tent' : `${n - r} helper tents`}, each marked +. Now ${n - s === 1 ? 'one thread leaves' : `${n - s} threads leave`} every tent and every duty.`, vars: {}, table: sheet(t, { kept }), threads: net(tents, null, { pair: upTo(n, r) }) }
        }
        for (let c = s; c < n; c++) {
          const who = pairs(n, wants), cells = upTo(n + 1, 1).filter((v) => who[v] < r).map((v) => [who[v], c])
          for (let v = 1; v <= n; v++) if (who[v] < r) t[who[v]][c] = v
          yield { at: 'day', say: `Day ${c}: choose ${n === 1 ? 'the thread' : `${n} threads so that nobody stands twice`}. ${r < n ? 'What a helper gets is not written down.' : 'All tents have a duty.'}`, vars: {}, table: sheet(t, { kept, now: cells }), threads: net(tents, who, { pair: upTo(n, r) }) }
          for (let v = 1; v <= n; v++) wants[who[v]][v]--
        }
        for (let c = 0; c < n; c++) for (let v = 1; v <= n; v++) wants[c][v] = upTo(r).some((i) => t[i][c] === v) ? 0 : 1
        if (r < n) yield { at: 'turn', say: `These tents are done. Now for the new rows: threads lead from each day to the duties it still lacks, ${n - r === 1 ? 'one' : n - r} everywhere.`, vars: {}, table: sheet(t, { kept }), threads: net(days, null) }
        for (let i = r; i < n; i++) {
          const who = pairs(n, wants)
          for (let v = 1; v <= n; v++) t[i][who[v]] = v
          yield { at: 'row', say: `Tent ${i}: again ${n === 1 ? 'one thread' : `${n} threads, one from each day and one to each duty`}. That is its whole row.`, vars: {}, table: sheet(t, { kept, now: upTo(n).map((c) => [i, c]) }), threads: net(days, who) }
          for (let v = 1; v <= n; v++) wants[who[v]][v]--
        }
        yield { at: 'end', say: 'No thread is left, and every cell is filled. Return the list.', vars: {}, table: sheet(t, { kept, good: upTo(n).flatMap((i) => upTo(n).filter((c) => !rota[i]?.[c]).map((c) => [i, c])) }), threads: net(days, null) }
        return t
      },
      code: {
        python: `
def finish_rota(n, rota):
    if not rota:
        rota = [list(range(1, n + 1))]             #@ any
    r, s = len(rota), len(rota[0])
    must, count = r + s - n, [0] * (n + 1)
    for row in rota:
        for v in row:
            count[v] += 1                          #@ count
    if min(count[1:]) < must:                      #@ count
        return []                                  #@ no
    table = [[0] * n for _ in range(n)]
    wants = [[0] * (n + 1) for _ in range(n)]
    for i, row in enumerate(rota):
        table[i][:s] = row
        wants[i] = [0] + [0 if v in row else 1 for v in range(1, n + 1)]
    helper, room = r, n - s
    for v in range(1, n + 1):
        for _ in range(count[v] - must):
            wants[helper][v] += 1                  #@ helper
            room -= 1
            if room == 0:
                helper, room = helper + 1, n - s

    def perfect_pairs():
        who = [-1] * (n + 1)

        def find(x, seen):
            for v in range(1, n + 1):
                if wants[x][v] > 0 and not seen[v]:
                    seen[v] = True
                    if who[v] < 0 or find(who[v], seen):
                        who[v] = x
                        return True
            return False

        for x in range(n):
            find(x, [False] * (n + 1))
        for v in range(1, n + 1):
            wants[who[v]][v] -= 1
        return who

    for c in range(s, n):
        who = perfect_pairs()                      #@ day
        for v in range(1, n + 1):
            if who[v] < r:
                table[who[v]][c] = v               #@ day
    for c in range(n):
        above = {table[i][c] for i in range(r)}    #@ turn
        wants[c] = [0] + [0 if v in above else 1 for v in range(1, n + 1)]   #@ turn
    for i in range(r, n):
        who = perfect_pairs()                      #@ row
        for v in range(1, n + 1):
            table[i][who[v]] = v                   #@ row
    return table                                   #@ end
`,
        js: `
function finishRota(n, rota) {
  if (rota.length === 0) rota = [Array.from({ length: n }, (_, c) => c + 1)];   //@ any
  const r = rota.length, s = rota[0].length, must = r + s - n, count = Array(n + 1).fill(0);
  const table = Array.from({ length: n }, () => Array(n).fill(0));
  const wants = Array.from({ length: n }, (_, i) => Array(n + 1).fill(i < r ? 1 : 0));
  rota.forEach((row, i) => row.forEach((v, c) => {
    table[i][c] = v;
    wants[i][v] = 0;
    count[v]++;                                    //@ count
  }));
  for (let v = 1; v <= n; v++) {
    if (count[v] < must) return [];                //@ no
  }
  let helper = r, room = n - s;
  for (let v = 1; v <= n; v++) {
    for (let k = count[v]; k > must; k--) {
      wants[helper][v]++;                          //@ helper
      if (--room === 0) {
        helper++;
        room = n - s;
      }
    }
  }

  function perfectPairs() {
    const who = Array(n + 1).fill(-1);
    function find(x, seen) {
      for (let v = 1; v <= n; v++) {
        if (wants[x][v] <= 0 || seen[v]) continue;
        seen[v] = true;
        if (who[v] < 0 || find(who[v], seen)) {
          who[v] = x;
          return true;
        }
      }
      return false;
    }
    for (let x = 0; x < n; x++) find(x, Array(n + 1).fill(false));
    for (let v = 1; v <= n; v++) wants[who[v]][v]--;
    return who;
  }

  for (let c = s; c < n; c++) {
    const who = perfectPairs();                    //@ day
    for (let v = 1; v <= n; v++) if (who[v] < r) table[who[v]][c] = v;   //@ day
  }
  for (let c = 0; c < n; c++) {
    wants[c].fill(1);                              //@ turn
    for (let i = 0; i < r; i++) wants[c][table[i][c]] = 0;   //@ turn
  }
  for (let i = r; i < n; i++) {
    const who = perfectPairs();                    //@ row
    for (let v = 1; v <= n; v++) table[i][who[v]] = v;   //@ row
  }
  return table;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int n;
  static int[][] wants;

  static boolean find(int x, boolean[] seen, int[] who) {
    for (int v = 1; v <= n; v++) {
      if (wants[x][v] <= 0 || seen[v]) continue;
      seen[v] = true;
      if (who[v] < 0 || find(who[v], seen, who)) {
        who[v] = x;
        return true;
      }
    }
    return false;
  }

  static int[] perfectPairs() {
    int[] who = new int[n + 1];
    Arrays.fill(who, -1);
    for (int x = 0; x < n; x++) find(x, new boolean[n + 1], who);
    for (int v = 1; v <= n; v++) wants[who[v]][v]--;
    return who;
  }

  static int[][] finishRota(int size, int[][] rota) {
    n = size;
    if (rota.length == 0) {
      rota = new int[1][n];
      for (int c = 0; c < n; c++) rota[0][c] = c + 1;   //@ any
    }
    int r = rota.length, s = rota[0].length, must = r + s - n;
    int[] count = new int[n + 1];
    int[][] table = new int[n][n];
    wants = new int[n][n + 1];
    for (int i = 0; i < r; i++) {
      Arrays.fill(wants[i], 1);
      for (int c = 0; c < s; c++) {
        int v = rota[i][c];
        table[i][c] = v;
        wants[i][v] = 0;
        count[v]++;                                //@ count
      }
    }
    for (int v = 1; v <= n; v++) {
      if (count[v] < must) return new int[0][];    //@ no
    }
    int helper = r, room = n - s;
    for (int v = 1; v <= n; v++) {
      for (int k = count[v]; k > must; k--) {
        wants[helper][v]++;                        //@ helper
        if (--room == 0) {
          helper++;
          room = n - s;
        }
      }
    }

    for (int c = s; c < n; c++) {
      int[] who = perfectPairs();                  //@ day
      for (int v = 1; v <= n; v++) if (who[v] < r) table[who[v]][c] = v;   //@ day
    }
    for (int c = 0; c < n; c++) {
      Arrays.fill(wants[c], 1);                    //@ turn
      for (int i = 0; i < r; i++) wants[c][table[i][c]] = 0;   //@ turn
    }
    for (int i = r; i < n; i++) {
      int[] who = perfectPairs();                  //@ row
      for (int v = 1; v <= n; v++) table[i][who[v]] = v;   //@ row
    }
    return table;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Table = vector<vector<int>>;

bool findPair(int x, const Table& wants, vector<char>& seen, vector<int>& who) {
  for (int v = 1; v < (int)who.size(); v++) {
    if (wants[x][v] <= 0 || seen[v]) continue;
    seen[v] = 1;
    if (who[v] < 0 || findPair(who[v], wants, seen, who)) {
      who[v] = x;
      return true;
    }
  }
  return false;
}

vector<int> perfectPairs(int n, Table& wants) {
  vector<int> who(n + 1, -1);
  for (int x = 0; x < n; x++) {
    vector<char> seen(n + 1, 0);
    findPair(x, wants, seen, who);
  }
  for (int v = 1; v <= n; v++) wants[who[v]][v]--;
  return who;
}

Table finishRota(int n, const Table& given) {
  Table rota = given;
  if (rota.empty()) {
    rota.push_back(vector<int>(n));
    for (int c = 0; c < n; c++) rota[0][c] = c + 1;   //@ any
  }
  int r = rota.size(), s = rota[0].size(), must = r + s - n;
  vector<int> count(n + 1, 0);
  Table table(n, vector<int>(n, 0)), wants(n, vector<int>(n + 1, 0));
  for (int i = 0; i < r; i++) {
    wants[i].assign(n + 1, 1);
    for (int c = 0; c < s; c++) {
      int v = rota[i][c];
      table[i][c] = v;
      wants[i][v] = 0;
      count[v]++;                                  //@ count
    }
  }
  for (int v = 1; v <= n; v++) {
    if (count[v] < must) return {};                //@ no
  }
  int helper = r, room = n - s;
  for (int v = 1; v <= n; v++) {
    for (int k = count[v]; k > must; k--) {
      wants[helper][v]++;                          //@ helper
      if (--room == 0) {
        helper++;
        room = n - s;
      }
    }
  }

  for (int c = s; c < n; c++) {
    vector<int> who = perfectPairs(n, wants);      //@ day
    for (int v = 1; v <= n; v++) if (who[v] < r) table[who[v]][c] = v;   //@ day
  }
  for (int c = 0; c < n; c++) {
    wants[c].assign(n + 1, 1);                     //@ turn
    for (int i = 0; i < r; i++) wants[c][table[i][c]] = 0;   //@ turn
  }
  for (int i = r; i < n; i++) {
    vector<int> who = perfectPairs(n, wants);      //@ row
    for (int v = 1; v <= n; v++) table[i][who[v]] = v;   //@ row
  }
  return table;                                    //@ end
}
`,
      },
    },
    {
      id: 'swap-two-days',
      name: 'Put in each duty, and swap two days in the way',
      time: 'O(n · e)', space: 'O(n²)',
      growth: false,
      cost: 'e is the number of empty cells, up to 10,000. Each takes a look for two free days and a chain of swaps that meets every tent once at most. That is a few hundred steps for each cell.',
      idea: [
        'Check the count first: each duty must stand in the corner at least `r + s − n` times. Then no search is needed any more, only repairs.',
        'Take a tent and a duty it still needs. The tent has a free day `a`, and the duty has a day `b` on which nobody does it yet. Write the duty into day `a`.',
        'If another tent has this duty on day `a`, let that tent swap its days `a` and `b`. The first duty is fine now. But perhaps the swap has brought another duty to day `a` that somebody has there too. Then that tent swaps `a` and `b` as well, and so on.',
        'When the given rows are full, turn the list on its side, so that days become rows. Filling those rows by the same method gives the missing tents.',
      ],
      right: [
        'A swap inside a row never harms the row. And the chain comes to an end: on each of the two days a duty stands once at most, so from each tent there is only one way on, and no tent can come up twice. The chain always reaches a tent through its duty on day `a`. The first tent had none there, so the chain does not come back to it.',
        'The free days always exist. A tent that needs a duty has an empty cell. And a duty that stands often enough in the corner is needed by no more tents than there are days left, so one of these days is still without it.',
      ],
      use: 'The usual way for larger lists, and short to write. The same swaps give lessons to hours and matches to rounds.',
      views: { table: LIST },
      *steps({ n, rota }) {
        const r = rota.length, s = r ? rota[0].length : 0, kept = given(rota), count = countOf(n, rota), must = r + s - n
        let t = begun(n, rota), side = false
        const draw = (tone = {}, arrows) => { const at = ([i, c]) => (side ? [c, i] : [i, c]), good = []; (side ? turn(t) : t).forEach((row, i) => row.forEach((v, c) => { if (v && !rota[i]?.[c]) good.push([i, c]) })); const real = Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, v.map(at)])); return sheet(side ? turn(t) : t, { kept, good, ...real }, arrows?.map((x) => x.map(at))) }
        const rare = upTo(n + 1, 1).filter((v) => count[v] < must)
        if (rare.length) { yield { at: ['count', 'no'], say: `Each duty must stand in the corner at least ${must === 1 ? 'once' : `${must} times`}. Duty ${rare[0]} stands there ${['not at all', 'only once'][count[rare[0]]] ?? `only ${count[rare[0]]} times`}. Return an empty list.`, vars: {}, table: draw() }; return [] }
        yield { at: 'count', say: must > 0 ? `Each duty must stand in the corner at least ${must === 1 ? 'once' : `${must} times`}. All of them do, so it can be finished.` : 'The corner is small. Every duty has days enough, so it can be finished.', vars: {}, table: draw() }
        const A = () => (side ? 'tent' : 'day'), B = () => (side ? 'Day' : 'Tent')
        const fill = function* (rows, cols) {
          const at = upTo(n).map(() => Array(n + 1).fill(-1))
          for (let i = 0; i < rows; i++) {
            let calm = []
            const needs = upTo(n + 1, 1).filter((v) => !t[i].includes(v)), flush = function* (more) { if (!calm.length) return; const cells = calm; calm = []; yield { at: 'put', say: `${B()} ${i} still needs ${list(more)}. ${cells.length > 1 ? `Write them down for ${A()}s ${list(cells.map((c) => c[1]))}. Nobody is` : `Write it down for ${A()} ${cells[0][1]}. Nobody is`} in the way.`, vars: {}, table: draw({ now: cells }) } }
            let fresh = []
            for (const v of needs) {
              let a = cols, b = cols
              while (t[i][a]) a++
              while (at[b][v] >= 0) b++
              const other = at[a][v]
              if (other < 0) { t[i][a] = v; at[a][v] = i; calm.push([i, a]); fresh.push(v); continue }
              yield* flush(fresh)
              fresh = []
              const names = [], arrows = [], cells = []
              let j = i, x = v
              const first = t.map((row) => [...row])
              first[i][a] = v
              const was = t
              t = first
              yield { at: 'put', say: `${B()} ${i} still needs ${v}, and its first free ${A()} is ${a}. But ${B().toLowerCase()} ${other} has ${v} there already.`, vars: {}, table: draw({ now: [[i, a]], bad: [[other, a]] }) }
              t = was
              while (x) {
                const next = at[a][x]
                t[j][a] = x
                at[b][x] = next
                at[a][x] = j
                if (next < 0) break
                const y = t[next][b]
                t[next][b] = x
                t[next][a] = 0
                names.push(next); arrows.push([[next, a], [next, b]]); cells.push([next, a], [next, b])
                j = next; x = y
              }
              yield { at: ['put', 'swap'], say: `${side ? `Tent ${b} does not have ${v} yet` : `On day ${b} nobody does ${v} yet`}. So ${B().toLowerCase()} ${names[0]} swaps its ${A()}s ${a} and ${b}.${names.length > 1 ? ` Then ${B().toLowerCase()}${names.length > 2 ? 's' : ''} ${list(names.slice(1))} ${names.length > 2 ? 'have' : 'has'} to do the same.` : ''} Nothing repeats now.`, vars: {}, table: draw({ now: [[i, a]], pair: cells.filter(([p, q]) => t[p][q]) }, arrows) }
            }
            yield* flush(fresh)
          }
        }
        yield* fill(r, s)
        t = turn(t)
        side = true
        if (r < n) yield { at: 'turn', say: `${r ? 'The given tents are done. ' : ''}Now go through the list day by day: each day still needs ${n - r === 1 ? 'one duty' : `${n - r} duties`}, for the new ${n - r === 1 ? 'tent' : 'tents'}.`, vars: {}, table: draw() }
        yield* fill(n, r)
        yield { at: 'end', say: 'Every cell is filled, and no duty repeats in a line. Return the list.', vars: {}, table: draw() }
        return turn(t)
      },
      code: {
        python: `
def finish_rota(n, rota):
    r, s = len(rota), len(rota[0]) if rota else 0
    count = [0] * (n + 1)
    for row in rota:
        for v in row:
            count[v] += 1                          #@ count
    if min(count[1:]) < r + s - n:                 #@ count
        return []                                  #@ no

    def fill(table, rows, filled):
        at = [[-1] * (n + 1) for _ in range(n)]
        for i in range(rows):
            there = set(table[i])
            for v in range(1, n + 1):
                if v in there:
                    continue
                a = b = filled
                while table[i][a] > 0:
                    a += 1
                while at[b][v] >= 0:
                    b += 1
                row, duty = i, v
                while duty > 0:
                    other = at[a][duty]
                    table[row][a] = duty           #@ put
                    at[b][duty] = other
                    at[a][duty] = row
                    if other < 0:
                        break
                    row = other
                    moved = table[row][b]          #@ swap
                    table[row][b] = duty           #@ swap
                    table[row][a] = 0              #@ swap
                    duty = moved

    table = [list(row) + [0] * (n - s) for row in rota] + [[0] * n for _ in range(n - r)]
    fill(table, r, s)
    table = [list(day) for day in zip(*table)]     #@ turn
    fill(table, n, r)
    return [list(row) for row in zip(*table)]      #@ end
`,
        js: `
function finishRota(n, rota) {
  const r = rota.length, s = r > 0 ? rota[0].length : 0, count = Array(n + 1).fill(0);
  for (const row of rota) for (const v of row) count[v]++;   //@ count
  for (let v = 1; v <= n; v++) {
    if (count[v] < r + s - n) return [];           //@ no
  }

  function fill(table, rows, filled) {
    const at = Array.from({ length: n }, () => Array(n + 1).fill(-1));
    for (let i = 0; i < rows; i++) {
      const there = new Set(table[i]);
      for (let v = 1; v <= n; v++) {
        if (there.has(v)) continue;
        let a = filled, b = filled, row = i, duty = v;
        while (table[i][a] > 0) a++;
        while (at[b][v] >= 0) b++;
        while (duty > 0) {
          const other = at[a][duty];
          table[row][a] = duty;                    //@ put
          at[b][duty] = other;
          at[a][duty] = row;
          if (other < 0) break;
          row = other;
          const moved = table[row][b];             //@ swap
          table[row][b] = duty;                    //@ swap
          table[row][a] = 0;                       //@ swap
          duty = moved;
        }
      }
    }
  }

  const turned = (table) => table.map((_, c) => table.map((row) => row[c]));
  let table = Array.from({ length: n }, (_, i) => {
    return Array.from({ length: n }, (_, c) => (i < r && c < s ? rota[i][c] : 0));
  });
  fill(table, r, s);
  table = turned(table);                           //@ turn
  fill(table, n, r);
  return turned(table);                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void fill(int n, int[][] table, int rows, int filled) {
    int[][] at = new int[n][n + 1];
    for (int[] day : at) Arrays.fill(day, -1);
    for (int i = 0; i < rows; i++) {
      boolean[] there = new boolean[n + 1];
      for (int v : table[i]) there[v] = true;
      for (int v = 1; v <= n; v++) {
        if (there[v]) continue;
        int a = filled, b = filled, row = i, duty = v;
        while (table[i][a] > 0) a++;
        while (at[b][v] >= 0) b++;
        while (duty > 0) {
          int other = at[a][duty];
          table[row][a] = duty;                    //@ put
          at[b][duty] = other;
          at[a][duty] = row;
          if (other < 0) break;
          row = other;
          int moved = table[row][b];               //@ swap
          table[row][b] = duty;                    //@ swap
          table[row][a] = 0;                       //@ swap
          duty = moved;
        }
      }
    }
  }

  static int[][] turned(int[][] table) {
    int n = table.length;
    int[][] other = new int[n][n];
    for (int i = 0; i < n; i++) for (int c = 0; c < n; c++) other[c][i] = table[i][c];
    return other;
  }

  static int[][] finishRota(int n, int[][] rota) {
    int r = rota.length, s = r > 0 ? rota[0].length : 0;
    int[] count = new int[n + 1];
    for (int[] row : rota) for (int v : row) count[v]++;   //@ count
    for (int v = 1; v <= n; v++) {
      if (count[v] < r + s - n) return new int[0][];   //@ no
    }
    int[][] table = new int[n][n];
    for (int i = 0; i < r; i++) System.arraycopy(rota[i], 0, table[i], 0, s);
    fill(n, table, r, s);
    table = turned(table);                         //@ turn
    fill(n, table, n, r);
    return turned(table);                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void fillRows(vector<vector<int>>& table, int rows, int filled) {
  int n = table.size();
  vector<vector<int>> at(n, vector<int>(n + 1, -1));
  for (int i = 0; i < rows; i++) {
    vector<char> there(n + 1, 0);
    for (int v : table[i]) there[v] = 1;
    for (int v = 1; v <= n; v++) {
      if (there[v]) continue;
      int a = filled, b = filled, row = i, duty = v;
      while (table[i][a] > 0) a++;
      while (at[b][v] >= 0) b++;
      while (duty > 0) {
        int other = at[a][duty];
        table[row][a] = duty;                      //@ put
        at[b][duty] = other;
        at[a][duty] = row;
        if (other < 0) break;
        row = other;
        int moved = table[row][b];                 //@ swap
        table[row][b] = duty;                      //@ swap
        table[row][a] = 0;                         //@ swap
        duty = moved;
      }
    }
  }
}

vector<vector<int>> turned(const vector<vector<int>>& table) {
  int n = table.size();
  vector<vector<int>> other(n, vector<int>(n));
  for (int i = 0; i < n; i++) for (int c = 0; c < n; c++) other[c][i] = table[i][c];
  return other;
}

vector<vector<int>> finishRota(int n, const vector<vector<int>>& rota) {
  int r = rota.size(), s = r > 0 ? rota[0].size() : 0;
  vector<int> count(n + 1, 0);
  for (const auto& row : rota) for (int v : row) count[v]++;   //@ count
  for (int v = 1; v <= n; v++) {
    if (count[v] < r + s - n) return {};           //@ no
  }
  vector<vector<int>> table(n, vector<int>(n, 0));
  for (int i = 0; i < r; i++) copy(rota[i].begin(), rota[i].end(), table[i].begin());
  fillRows(table, r, s);
  table = turned(table);                           //@ turn
  fillRows(table, n, r);
  return turned(table);                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the first duty that fits', js: `
function finishRota(n, rota) {
  const table = Array.from({ length: n }, (_, i) => (rota[i] ? rota[i].slice() : []));
  for (const row of table) {
    for (let c = row.length; c < n; c++) {
      let v = 1;
      while (v <= n && (row.includes(v) || table.some((other) => other[c] === v))) v++;
      if (v > n) return [];
      row[c] = v;
    }
  }
  return table;
}
` },
    { name: 'Row by row, each with pairs', js: `
function finishRota(n, rota) {
  const table = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, c) => (rota[i] && rota[i][c]) || 0));
  for (const row of table) {
    const who = Array(n + 1).fill(-1);
    const find = (c, seen) => {
      for (let v = 1; v <= n; v++) {
        if (seen[v] || row.includes(v) || table.some((other) => other[c] === v)) continue;
        seen[v] = true;
        if (who[v] < 0 || find(who[v], seen)) { who[v] = c; return true; }
      }
      return false;
    };
    for (let c = 0; c < n; c++) if (row[c] === 0 && !find(c, [])) return [];
    who.forEach((c, v) => { if (c >= 0) row[c] = v; });
  }
  return table;
}
` },
    { name: 'Never says that it is impossible', js: swapWith({ check: 'false' }) },
    { name: 'Counts only duties that are in the corner', js: swapWith({ check: 'count[v] > 0 && count[v] < r + s - n' }) },
    { name: 'Asks for one place too many', js: swapWith({ check: 'r > 0 && count[v] <= r + s - n' }) },
    { name: 'Adds rows that are only shifted', js: swapWith({ rest: `
  for (let i = Math.max(r, 1); i < n; i++) table[i] = table[i - 1].map((_, c) => table[i - 1][(c + 1) % n]);
  return table;` }) },
  ],
  mistakes: [
    { title: 'Taking the first duty that fits', text: 'It goes well for a while, and then a tent has nothing left that is still free on its day. The fault lies some rows above. Going back helps in small lists only.', wrong: 'Takes the first duty that fits', shows: { n: 3, rota: [[1, 2, 3]] } },
    { title: 'Making each row perfect by itself', text: 'Pairs between the days and the duties of one tent find a good row whenever there is one. But they do not see what the tents below need. Fill all given tents together, or repair the rows above.', wrong: 'Row by row, each with pairs', shows: { n: 4, rota: [[2, 3], [4, 1], [3, 4]] } },
    { title: 'Believing that it always works', text: 'With full rows it always does. With a corner it does not: a duty that stands there too seldom is still needed by more tents than there are days. It is not enough that nothing repeats so far.', wrong: 'Never says that it is impossible', shows: { n: 4, rota: [[4, 2, 3], [2, 3, 4], [3, 4, 1]] } },
    { title: 'Forgetting the duties that are not there', text: 'Count for all duties from 1 to `n`, not only for those you meet in the corner. The one that is missing completely is the one that causes the most trouble.', wrong: 'Counts only duties that are in the corner', shows: { n: 3, rota: [[3, 1], [1, 3]] } },
  ],
  questions: [
    { q: 'Where does the number r + s − n come from?', a: 'A duty that stands k times in the corner is still needed by r − k of the r tents. Each of them needs it on another one of the n − s days that are left. So r − k may be n − s at most, and that is the same as k being at least r + s − n. Herbert Ryser proved in 1951 that nothing else is needed.' },
    { q: 'And if the filled cells are scattered over the list?', a: 'Then no simple count decides any more, and no quick way is known for all cases. That is why number puzzles can be hard. The corner is a special case in which all empty cells of a tent lie on the same days.' },
    { q: 'How many such lists are there?', a: 'Very many. With 5 tents there are 161,280, with 6 already more than 800 million. That is why it pays to build one instead of looking for one.' },
    { q: 'What does this have to do with colouring?', a: 'Give every day a colour. Then each thread from a tent to a duty gets the colour of the day on which it happens, and threads that meet need different colours. A network between two sides never needs more colours than the busiest point has threads, and the swaps are the proof.' },
    { q: 'Can I get a random list this way?', a: 'You get a mixed one if you shuffle the order of the tents, days and duties before you fill. But not all lists come up equally often then. For that there are other methods, which change a full list in many small random steps.' },
  ],
  related: ['most-pairs-between-two-sides', 'fill-a-number-puzzle', 'everybody-plays-everybody', 'network-from-the-number-of-links'],
}

function countOf(n, rota) { const count = Array(n + 1).fill(0); for (const v of rota.flat()) count[v]++; return count }
/** For each number the row that gets it, from the threads that are left. */
function pairs(n, wants) {
  const who = Array(n + 1).fill(-1)
  const find = (x, seen) => { for (let v = 1; v <= n; v++) { if (wants[x][v] <= 0 || seen[v]) continue; seen[v] = true; if (who[v] < 0 || find(who[v], seen)) { who[v] = x; return true } } return false }
  for (let x = 0; x < n; x++) find(x, [])
  return who
}
// A full list for the picture of the question
function finish(n, rota) { return new Function(`${swapWith({})}; return finishRota`)()(n, rota) }
// The corner of a full list, in which tents, days and duties are mixed
// With `tight` many duties stand in it exactly as often as they have to
function corner(r, n, rows, days, tight = false) {
  const p = r.shuffle(upTo(tight ? rows : n)), q = r.shuffle(upTo(tight ? days : n)), z = r.shuffle(upTo(n + 1, 1))
  return { n, rota: upTo(rows).map((i) => upTo(days).map((c) => z[(p[i] + q[c]) % n])) }
}
// A square corner that uses only as many duties as it has rows
function narrow(r, n) {
  const k = Math.min(n, (n >> 1) + 2), { rota } = corner(r, k, k, k), z = r.shuffle(upTo(n + 1, 1))
  return { n, rota: rota.map((row) => row.map((v) => z[v - 1])) }
}
// A corner in which one duty stands once less than it has to
function seldom(r, n) {
  const k = Math.min(n, (n >> 1) + 2), { rota } = corner(r, n, k, k), must = 2 * k - n
  for (const z of r.shuffle(upTo(n + 1, 1))) {
    const places = given(rota).filter(([i, c]) => rota[i][c] === z), was = rota.map((row) => [...row])
    let left = places.length
    for (const [i, c] of places) {
      if (left < must) break
      const free = upTo(n + 1, 1).filter((v) => v !== z && !rota[i].includes(v) && !rota.some((row) => row[c] === v))
      if (free.length) { rota[i][c] = r.pick(free); left-- }
    }
    if (left < must) return { n, rota }
    was.forEach((row, i) => { rota[i] = row })
  }
  return { n, rota }
}
// The best way with one thing changed, for the answers that are wrong
function swapWith({ check = 'count[v] < r + s - n', rest = `
  table = turned(table);
  fill(table, n, r);
  return turned(table);` }) {
  return `
function finishRota(n, rota) {
  const r = rota.length, s = r > 0 ? rota[0].length : 0, count = Array(n + 1).fill(0);
  for (const row of rota) for (const v of row) count[v]++;
  for (let v = 1; v <= n; v++) if (${check}) return [];
  function fill(table, rows, filled) {
    const at = Array.from({ length: n }, () => Array(n + 1).fill(-1));
    for (let i = 0; i < rows; i++) {
      const there = new Set(table[i]);
      for (let v = 1; v <= n; v++) {
        if (there.has(v)) continue;
        let a = filled, b = filled, row = i, duty = v;
        while (a < n && table[i][a] > 0) a++;
        while (b < n && at[b][v] >= 0) b++;
        if (b === n) { table[i][a] = v; at[a][v] = i; continue; }
        while (duty > 0) {
          const other = at[a][duty];
          table[row][a] = duty;
          at[b][duty] = other;
          at[a][duty] = row;
          if (other < 0) break;
          row = other;
          const moved = table[row][b];
          table[row][b] = duty;
          table[row][a] = 0;
          duty = moved;
        }
      }
    }
  }
  const turned = (table) => table.map((_, c) => table.map((row) => row[c]));
  let table = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, c) => (i < r && c < s ? rota[i][c] : r === 0 && i === 0 && ${rest.includes('shift') || rest.includes('% n')} ? c + 1 : 0)));
  fill(table, r, s);${rest}
}
`
}
