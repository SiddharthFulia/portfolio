const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const joined = (xs) => xs.reduce((a, b) => a ^ b, 0)
// Fields are numbers: 8 · row + column. So the field to the right is 1 more, the one below 8 more, and column 7 stays empty
const freeOf = (tray) => tray.flatMap((row, r) => [...row].flatMap((x, c) => (x === '.' ? [8 * r + c] : [])))
function areasOf(cells) {
  const left = new Set(cells), out = []
  for (const first of cells) {
    if (!left.delete(first)) continue
    const area = [first]
    for (const f of area) for (const g of [f + 1, f - 1, f + 8, f - 8]) if (left.delete(g)) area.push(g)
    out.push(area.sort((a, b) => a - b))
  }
  return out
}
const dominoes = (cells) => { const on = new Set(cells); return cells.flatMap((f) => [1, 8].filter((s) => on.has(f + s)).map((s) => [f, f + s])) }
const lessOf = (cells, gone) => cells.filter((f) => !gone.includes(f))
// An area in the corner, in the one of its eight positions that comes first
function alike(area) {
  const at = area.map((f) => [f >> 3, f & 7]), looks = []
  for (const [a, b, turn] of [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 1, 1], [1, -1, 1], [-1, 1, 1], [-1, -1, 1]]) {
    const now = at.map(([r, c]) => (turn ? [b * c, a * r] : [a * r, b * c])), r0 = Math.min(...now.map((x) => x[0])), c0 = Math.min(...now.map((x) => x[1]))
    looks.push(now.map(([r, c]) => 8 * (r - r0) + c - c0).sort((x, y) => x - y))
  }
  return looks.sort((x, y) => x.length - y.length || (x.join() < y.join() ? -1 : 1))[0]
}
const figure = (area) => upTo(1 + Math.max(...area.map((f) => f >> 3))).map((r) => upTo(1 + Math.max(...area.map((f) => f & 7))).map((c) => (area.includes(8 * r + c) ? '■' : '·')).join('')).join('/')
// The worth of every shape that comes up, each worked out once
function book() {
  const known = new Map()
  const all = (cells) => joined(areasOf(cells).map(one))
  function one(area) {
    const key = alike(area).join()
    if (!known.has(key)) { const near = new Set(dominoes(area).map((d) => all(lessOf(area, d)))); let w = 0; while (near.has(w)) w++; known.set(key, w) }
    return known.get(key)
  }
  return { all, one, known }
}
const two = (f) => [f >> 3, f & 7]
const spot = ([a, b]) => `${two(a).join(',')} and ${two(b).join(',')}`
const board = (tray, laid = [], tone = {}) => {
  const rows = tray.map((row) => [...row].map((x) => (x === '.' ? '' : '#')))
  laid.forEach((d, i) => d.forEach((f) => { rows[f >> 3][f & 7] = i + 1 }))
  const closed = tray.flatMap((row, r) => [...row].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
  return { rows, top: [...tray[0]].map((_, c) => String(c)), left: tray.map((_, r) => String(r)), tone: { gone: closed, ...Object.fromEntries(Object.entries(tone).map(([k, fs]) => [k, fs.map(two)])) } }
}
const TRAY = { type: 'grid', label: 'the tray, rows and columns from 0', look: 'table' }
// Closes fields until no area has more than `most` free ones
function thin(r, rows, most) {
  for (;;) {
    const big = areasOf(freeOf(rows.map((x) => x.join('')))).find((a) => a.length > most)
    if (!big) return rows.map((x) => x.join(''))
    const [y, x] = two(r.pick(big))
    rows[y][x] = '#'
  }
}

export default {
  rank: 23045,
  title: 'Lay dominoes in turns',
  known: ['Cram', 'Sprague-Grundy theorem'],
  also: ['impartial domineering', 'Plugg', 'Dots-and-pairs', 'domino placement game', 'canonical shapes with memoization', 'Grundy numbers of polyominoes'],
  level: 'very hard',
  sections: ['matrices', 'bits'],
  parts: { games: 'several-games-at-once', bits: 'bitmasks' },
  tags: ['game theory', 'memoization', 'bitmask', 'matrix', 'recursion'],
  topics: [],
  about: 'Two players lay dominoes on a tray with closed fields until nothing fits any more. Find a first domino that wins, in time.',

  task: [
    'A tray for sweets has up to 7 rows and 7 columns. In `tray` every row is a text: `.` is a free field, and `#` is one that is already taken. At most 21 free fields hang together, where fields hang together if they share a side.',
    'You and your sister lay bars of chocolate into it in turns. Every bar covers exactly **two** free fields that share a side, next to each other or one below the other. Bars stay where they are. Whoever finds no place for another bar loses.',
    'You begin, and both of you play as well as you can. Return your first bar as `[row, column, row, column]`, first the field further up or further left, then the other one, all counted from 0. If several first bars win, take the one whose first field comes first when you read the tray row by row, and there the bar to the right before the one downwards. If none wins, return an empty list.',
  ],
  call: {
    name: 'firstBar',
    takes: { tray: { type: 'string[]', label: 'Rows of the tray', letters: '.#', lettersSay: 'only . for a free field and # for a closed one', least: 1, upTo: 7, most: 7 } },
    gives: 'int[]',
    valid({ tray }) {
      if (!tray[0].length || tray[0].length > 7 || tray.some((row) => row.length !== tray[0].length)) return 'All rows need the same length, from 1 to 7.'
      if (areasOf(freeOf(tray)).some((a) => a.length > 21)) return 'At most 21 free fields may hang together.'
    },
  },
  examples: [
    { in: { tray: ['..###.', '.####.', '##..#.', '##..#.'] }, out: [0, 5, 1, 5], why: 'After it two fields are left on the right, as good as the three on the left: one bar fits into each. In the square two bars fit, whoever begins there. So your sister runs out of places first.' },
    { in: { tray: ['..#..', '.###.'] }, out: [], why: 'Both corners take one bar each. You lay the first one and your sister the second one.' },
    { in: { tray: ['...', '...'] }, out: [0, 0, 1, 0], why: 'A square of four fields is left, and there two more bars fit in any case. Another first bar, like the one on 0,0 and 0,1, leaves your sister a choice that wins.' },
  ],
  limits: [
    { is: 'Up to 7 rows and 7 columns', so: 'With 49 fields the whole tray can look different in more ways than any memory can hold.' },
    { is: 'At most 21 free fields hang together', so: 'One area alone can still be left in some hundred thousand ways, but most of them fall into small pieces that look alike.', met: ({ tray }) => areasOf(freeOf(tray)).some((a) => a.length === 21) },
  ],
  hints: [
    'If the tray falls into two areas that have nothing to do with each other, a bar in one of them changes nothing in the other. Is it enough to know of each area whether the one who begins there wins?',
    'Give each area a number: the smallest one from 0 upwards that no bar laid into it can leave behind. What is left after a bar may be several areas. Join their numbers with XOR.',
    'The same few shapes come back all the time, at other places, as mirror images and turned by a quarter. Move an area into the corner and choose one of its eight pictures as the name under which its number is kept.',
  ],
  asks: {
    views: { tray: TRAY },
    *steps({ tray }) {
      yield { say: 'A # marks a field that is taken. Each bar of chocolate needs two free fields that share a side.', tray: board(tray) }
      yield { say: 'This is not allowed: 1,0 and 0,1 only touch at a corner.', tray: board(tray, [], { bad: [8, 1] }) }
      yield { say: 'You lay your first bar on 0,5 and 1,5.', tray: board(tray, [[5, 13]], { now: [5, 13] }) }
      yield { say: 'Your sister takes two fields of the square. The other two are left for you.', tray: board(tray, [[5, 13], [18, 26], [19, 27]], { now: [18, 26], pair: [19, 27] }) }
      yield { say: 'She lays one into the corner on the left, and you close the right side.', tray: board(tray, [[5, 13], [18, 26], [19, 27], [0, 1], [21, 29]], { now: [0, 1], pair: [21, 29] }) }
      yield { say: 'Only 1,0 is free, and that is too little for a bar. Your sister loses. So return [0, 5, 1, 5].', tray: board(tray, [[5, 13], [18, 26], [19, 27], [0, 1], [21, 29]], { bad: [8], good: [5, 13] }) }
    },
  },
  hidden: [
    { name: 'One free field', in: { tray: ['.'] }, breaks: 'Taking for granted that something fits. One field is too little for a bar, so you have lost at once.' },
    { name: 'Three areas that all win', in: { tray: ['..#..', '####.', '...##'] }, breaks: 'Halving the number of free fields. Four bars would fit into 8 fields, but each of the three areas takes exactly one, so the first bar wins.', catches: ['Counts how many bars fit', 'Adds the numbers of the areas'] },
    { name: 'A row of five', in: { tray: ['.....'] }, breaks: 'Counting the free fields. Two bars fit in any case, wherever the first one lies, so you lose.' },
    { name: 'A row of four and a row of three', in: { tray: ['....#', '#####', '...##'] }, breaks: 'Playing in the row of four alone. The bar in its middle leaves nothing there, but then your sister takes the row of three.', catches: ['Plays in one area and forgets the others', 'Adds the numbers of the areas'] },
    { name: 'As many fields, another shape', in: { tray: ['..#.', '..#.', '###.', '###.'] }, breaks: 'Treating areas with the same number of fields alike. The square is worth 0 and the column 2, though both have four fields.', catches: ['Names an area by its number of fields'] },
    { name: 'A square with a tail', in: { tray: ['...#.', '..##.', '####.', '####.'] }, breaks: 'Knowing only whether an area is won. A bar in the square with the tail leaves a won area beside the won column, but 1 and 2 do not cancel out.', catches: ['Asks each area only whether it is won', 'Takes one more than the largest number', 'Counts how many bars fit'] },
    { name: 'Three different areas', in: { tray: ['.#...', '.####', '..##.', '###..', '####.'] }, breaks: 'Adding the numbers of the areas. The row and the area at the right edge are both worth 1 and cancel out, so only the first area has to become 0.', catches: ['Adds the numbers of the areas', 'Names an area by its number of fields'] },
    { name: 'The same shape, turned', in: { tray: ['.#...', '.###.', '..###'] }, breaks: 'Looking for a bar in one area alone. The second area is the first one turned, so your sister copies every bar, and you lose.', catches: ['Plays in one area and forgets the others'] },
    { name: 'Right before down', in: { tray: ['..', '.#'] }, breaks: 'Trying the bar downwards before the one to the right. Both bars win here, and the one to the right comes first.' },
    { name: 'An area with a large number', in: { tray: ['..#.#.#', '#...##.', '######.', '#......', '##..###', '##.####', '##.#..#'] }, breaks: 'Taking for granted that the numbers end at 3. The largest area can leave each of 0, 1, 2 and 3 behind, so it is worth 4.' },
    { name: 'A tray of middle size', size: 20, make: (r, n) => ({ tray: thin(r, upTo(4).map(() => [...'.....'.slice(0, Math.max(2, Math.min(5, n >> 2)))]), 18) }), breaks: 'Trying every order of the bars without keeping anything. In a tray of 4 by 5 fields the same picture comes back thousands of times.' },
    { name: 'Two rooms of three rows', size: 49, make: (r, n) => { const w = Math.max(2, Math.min(7, Math.ceil(n / 7))); return { tray: ['.'.repeat(w), '.'.repeat(w), '.'.repeat(w), '#'.repeat(w), '.'.repeat(w), '.'.repeat(w), '.'.repeat(w)] } }, want: () => [], breaks: 'Judging the tray as a whole. Every state of the upper room comes with every state of the lower one, and both rooms are the same.', catches: ['whole-tray'] },
    { name: 'A large room and a long way round', size: 49, make: (r, n) => { const w = Math.max(3, Math.min(7, Math.ceil(n / 7))), cut = (text) => text.slice(7 - w); return { tray: ['##..##.', '.....#.', '.....#.', '.....#.', '#....#.', '######.', '.......'].map(cut) } }, breaks: 'Any way that keeps whole trays in mind. The room has 21 fields and the way round it 13, and both are free to change at the same time.', catches: ['whole-tray'] },
    { name: 'Most fields, closed by chance', size: 49, make: (r, n) => { const w = Math.max(2, Math.min(7, Math.ceil(n / 7))); return { tray: thin(r, upTo(7).map(() => r.list(w, () => (r.chance(0.13) ? '#' : '.'))), 16) } }, breaks: 'Looking at the whole tray for every bar. The closed fields cut it into rooms, and every room can be judged by itself.', near: ['whole-tray'] },
  ],
  random: (r, n) => {
    const w = n ? Math.max(1, Math.min(7, Math.ceil(n / 7))) : r.int(1, 5), h = n ? 7 : r.int(1, w > 3 ? 3 : 4), open = r.pick([0.6, 0.75, 0.9])
    return { tray: thin(r, upTo(h).map(() => r.list(w, () => (r.chance(open) ? '.' : '#'))), n ? 16 : 11) }
  },
  worst: (n) => { const w = Math.max(1, Math.min(7, Math.ceil(n / 7))); return { tray: upTo(7).map((i) => (i === 3 ? '#' : '.').repeat(w)) } },

  approaches: [
    {
      id: 'whole-tray',
      name: 'Keep the whole tray in mind',
      time: 'O(2ⁿ · n)', space: 'O(2ⁿ)', growth: false,
      cost: 'n is the number of free fields. One room of 21 fields works, because most sets of fields can never be left. But two rooms of 21 fields multiply their thousands of states, and three rooms do it once more.',
      idea: [
        'The tray is a set of free fields, and a set of fields is one number with a switch for each field. Every row gets eight switches, one more than it needs, so that no bar can reach from the end of one row to the beginning of the next.',
        'A tray is **won** if one bar leaves a tray that is lost for the other one. If no bar does, or if none fits, it is lost. Each tray that comes up is judged once and then looked up, since the same fields can be covered in many orders.',
        'At the start go through the bars in reading order and return the first one that leaves a lost tray.',
      ],
      right: 'Every bar takes two fields away, so a game ends after 24 bars at most, and a tray without a place is lost for the one to move. From there each answer follows from those of smaller trays. All bars are tried, so nobody can find a better one.',
      use: 'For a single small area, and to check the numbers of the other way.',
      views: { tray: TRAY },
      *steps({ tray }) {
        const free = freeOf(tray), known = new Map()
        function won(cells) { const key = cells.join(); if (!known.has(key)) known.set(key, dominoes(cells).some((d) => !won(lessOf(cells, d)))); return known.get(key) }
        yield { at: 'free', say: `${free.length} ${free.length === 1 ? 'field is' : 'fields are'} free. Try the bars in reading order, each time to the right before downwards.`, vars: {}, tray: board(tray) }
        for (const d of dominoes(free)) {
          const rest = lessOf(free, d)
          if (won(rest)) {
            const reply = dominoes(rest).find((e) => !won(lessOf(rest, e)))
            yield { at: 'try', say: `A bar on ${spot(d)}? Your sister answers on ${spot(reply)}, and that tray is lost for you.`, vars: {}, tray: board(tray, [d, reply], { bad: d, now: reply }) }
            continue
          }
          yield { at: ['try', 'found'], say: `A bar on ${spot(d)} leaves a tray that is lost for your sister. ${known.size} trays were judged. Return [${[...two(d[0]), ...two(d[1])].join(', ')}].`, vars: {}, tray: board(tray, [d], { good: d }) }
          return [...two(d[0]), ...two(d[1])]
        }
        yield { at: 'none', say: dominoes(free).length ? 'Every bar leaves a tray that your sister wins. Return an empty list.' : 'No bar fits at all, so you have lost at once. Return an empty list.', vars: {}, tray: board(tray, [], { bad: free }) }
        return []
      },
      code: {
        python: `
def first_bar(tray):
    free = 0
    for r, row in enumerate(tray):
        for c, x in enumerate(row):
            if x == ".":
                free |= 1 << 8 * r + c               #@ free
    bars = [(i, i + step) for i in range(56) for step in (1, 8)]
    bars = [(1 << a | 1 << b, a, b) for a, b in bars if free >> a & free >> b & 1]
    known = {}

    def won(board):
        if board not in known:
            known[board] = any(board & bar == bar and not won(board ^ bar)
                               for bar, _, _ in bars)
        return known[board]

    for bar, a, b in bars:
        if not won(free ^ bar):                      #@ try
            return [*divmod(a, 8), *divmod(b, 8)]    #@ found
    return []                                        #@ none
`,
        js: `
function firstBar(tray) {
  let free = 0n;
  tray.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === '.') free |= 1n << BigInt(8 * r + c);   //@ free
  }));
  const bars = [], known = new Map();
  for (let a = 0; a < 56; a++) {
    for (const b of [a + 1, a + 8]) {
      const bar = 1n << BigInt(a) | 1n << BigInt(b);
      if ((free & bar) === bar) bars.push([bar, a, b]);
    }
  }
  function won(board) {
    if (known.has(board)) return known.get(board);
    const good = bars.some(([bar]) => (board & bar) === bar && !won(board ^ bar));
    known.set(board, good);
    return good;
  }
  for (const [bar, a, b] of bars) {
    if (!won(free ^ bar)) {                          //@ try
      return [a >> 3, a & 7, b >> 3, b & 7];         //@ found
    }
  }
  return [];                                         //@ none
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static List<Long> bars;
  static Map<Long, Boolean> known;

  static boolean won(long board) {
    Boolean mark = known.get(board);
    if (mark != null) return mark;
    boolean good = false;
    for (long bar : bars) {
      if ((board & bar) == bar && !won(board ^ bar)) {
        good = true;
        break;
      }
    }
    known.put(board, good);
    return good;
  }

  static int[] firstBar(String[] tray) {
    long free = 0;
    for (int r = 0; r < tray.length; r++) {
      for (int c = 0; c < tray[r].length(); c++) {
        if (tray[r].charAt(c) == '.') free |= 1L << 8 * r + c;   //@ free
      }
    }
    bars = new ArrayList<>();
    known = new HashMap<>();
    for (int a = 0; a < 56; a++) {
      for (int step = 1; step <= 8; step += 7) {
        long bar = 1L << a | 1L << a + step;
        if ((free & bar) == bar) bars.add(bar);
      }
    }
    for (long bar : bars) {
      if (!won(free ^ bar)) {                        //@ try
        int a = Long.numberOfTrailingZeros(bar);
        int b = 63 - Long.numberOfLeadingZeros(bar);
        return new int[] {a >> 3, a & 7, b >> 3, b & 7};   //@ found
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

struct Tray {
  vector<long long> bars;
  unordered_map<long long, bool> known;

  bool won(long long board) {
    const auto mark = known.find(board);
    if (mark != known.end()) return mark->second;
    bool good = false;
    for (long long bar : bars) {
      if ((board & bar) == bar && !won(board ^ bar)) {
        good = true;
        break;
      }
    }
    return known[board] = good;
  }
};

vector<int> firstBar(const vector<string>& tray) {
  long long free = 0;
  for (size_t r = 0; r < tray.size(); r++) {
    for (size_t c = 0; c < tray[r].size(); c++) {
      if (tray[r][c] == '.') free |= 1LL << (8 * r + c);   //@ free
    }
  }
  Tray game;
  vector<pair<int, int>> spots;
  for (int a = 0; a < 56; a++) {
    for (int b : {a + 1, a + 8}) {
      const long long bar = 1LL << a | 1LL << b;
      if ((free & bar) != bar) continue;
      game.bars.push_back(bar);
      spots.push_back({a, b});
    }
  }
  for (size_t i = 0; i < spots.size(); i++) {
    if (!game.won(free ^ game.bars[i])) {            //@ try
      const auto [a, b] = spots[i];
      return {a >> 3, a & 7, b >> 3, b & 7};         //@ found
    }
  }
  return {};                                         //@ none
}
`,
      },
    },
    {
      id: 'shapes-with-numbers',
      name: 'A number for every shape, whatever its position',
      time: 'O(s · n²)', space: 'O(s)', growth: false,
      cost: 's is the number of different shapes that can be left, n the number of free fields. In a room of 3 by 7 fields only 2,764 shapes have to be worked out, because mirrored and turned ones count once.',
      idea: [
        'Bars cut the free fields into **areas** that never touch each other again. Give each area a number: the smallest one from 0 upwards that no bar laid into it leaves behind. From an area with the number 3 you can get to 0, 1 and 2, like from a pile of three stones.',
        'If a bar leaves several areas, the number of the rest is the XOR of their numbers. A single field is worth 0. So numbers are worked out from small areas to large ones, and the function calls itself.',
        'The number belongs to the **shape**. So push an area into the corner at the top left, write down its eight pictures, mirrored and turned, and keep the number under the smallest of them. A winning bar is one after which the XOR of the whole tray is 0.',
      ],
      right: [
        'Say the XOR of all areas is 0, and a bar is laid. The number of its area changes, because no bar leaves the same number behind, so the XOR is not 0 any more. If it is not 0, take an area whose number has the highest switch of the XOR. It can be turned into exactly the smaller number that makes the XOR 0.',
        'So whoever leaves 0 behind can do it again after every answer, and the full tray without a place has the number 0. Mirroring or turning a shape turns every bar along with it, so all eight pictures have the same bars, the same rests and the same number.',
      ],
      use: 'Whenever a game falls into parts on its way, above all if the parts look alike.',
      views: { tray: TRAY, shapes: { type: 'map', label: 'shapes and their numbers' } },
      *steps({ tray }) {
        const free = freeOf(tray), list = areasOf(free), notes = book(), shown = new Map(), { all, one } = notes
        yield { at: 'cut', say: `The free fields fall into ${list.length === 1 ? 'a single area' : `${list.length} areas`}. Each bar changes only the area in which it lies.`, vars: {}, tray: board(tray), shapes: { pairs: new Map() } }
        for (const area of list) {
          const key = figure(alike(area)), near = [...new Set(dominoes(area).map((d) => all(lessOf(area, d))))].sort((a, b) => a - b), again = shown.has(key), w = one(area)
          shown.set(key, w)
          yield { at: area.length < 2 ? [] : again ? 'look' : ['look', 'missing'], say: area.length < 2 ? 'A single field. No bar fits, so it is worth 0.' : again ? `This area of ${area.length} fields has been seen before, in another place or turned. Its number is ${w}.` : `${area.length} fields. The bars laid here can leave ${near.length === 1 ? `only the number ${near[0]}` : `the numbers ${sayAll(near)}`}. So the area gets ${w}, the smallest one that is missing.`, vars: {}, tray: board(tray, [], { now: area }), shapes: { pairs: new Map(shown), tone: { now: [key] } } }
        }
        yield { at: 'cut', say: `Joined with XOR: ${list.map(one).join(' XOR ') || 'nothing at all'}${list.length > 1 ? ` = ${all(free)}` : list.length ? '' : ', which is 0'}. ${all(free) ? 'That is not 0, so a bar that wins exists.' : 'No bar can keep that at 0.'}`, vars: {}, tray: board(tray), shapes: { pairs: new Map(shown) } }
        const seen = new Set()
        for (const d of dominoes(free)) {
          const rest = lessOf(free, d), total = all(rest), home = list.find((a) => a.includes(d[0])), left = figureOr(lessOf(home, d))
          if (total) {
            const text = `A bar on ${spot(d)} leaves ${left.join(' and ') || 'nothing'} of its area, and the whole tray at ${total}.`
            if (!seen.has(`${list.indexOf(home)} ${total}`) && seen.size < 12) yield { at: 'try', say: `${text} That is not 0.`, vars: {}, tray: board(tray, [d], { bad: d }), shapes: { pairs: new Map(shown) } }
            seen.add(`${list.indexOf(home)} ${total}`)
            continue
          }
          yield { at: ['try', 'found'], say: `A bar on ${spot(d)} makes the XOR of the whole tray 0. Return [${[...two(d[0]), ...two(d[1])].join(', ')}].`, vars: {}, tray: board(tray, [d], { good: d }), shapes: { pairs: new Map(shown) } }
          return [...two(d[0]), ...two(d[1])]
        }
        yield { at: 'none', say: 'No first bar leaves 0 behind. Your sister can answer everything. Return an empty list.', vars: {}, tray: board(tray, [], { bad: free }), shapes: { pairs: new Map(shown) } }
        return []
      },
      code: {
        python: `
LEFT = sum(1 << 8 * r for r in range(8))             # the first field of each row


def first_bar(tray):
    free = sum(1 << 8 * r + c for r, row in enumerate(tray)
               for c, x in enumerate(row) if x == ".")
    boards, shapes = {}, {}

    def alike(area):
        cells = [divmod(i, 8) for i in range(area.bit_length()) if area >> i & 1]
        h, w = max(r for r, _ in cells), max(c for _, c in cells)
        looks = []
        for k in range(4):
            look = turned = 0
            for r, c in cells:
                r, c = h - r if k & 1 else r, w - c if k & 2 else c
                look |= 1 << 8 * r + c
                turned |= 1 << 8 * c + r
            looks += [look, turned]
        return min(looks)

    def worth(board):
        if board not in boards:
            total, rest = 0, board
            while rest:
                area, more = 0, rest & -rest
                while more != area:                  # grow from one field
                    area = more
                    near = area << 1 | area >> 1 | area << 8 | area >> 8
                    more = (area | near) & rest
                rest ^= area
                if area & area - 1:
                    total ^= shape(area)             #@ cut
            boards[board] = total
        return boards[board]

    def shape(area):
        while not area & 255:
            area >>= 8
        while not area & LEFT:
            area >>= 1
        if area not in shapes:                       #@ look
            name = alike(area)
            if name not in shapes:
                near = set()
                for step in (1, 8):
                    for i in range(56):
                        bar = 1 << i | 1 << i + step
                        if name & bar == bar:
                            near.add(worth(name ^ bar))
                number = 0
                while number in near:
                    number += 1
                shapes[name] = number                #@ missing
            shapes[area] = shapes[name]
        return shapes[area]

    for i in range(56):
        for step in (1, 8):
            bar = 1 << i | 1 << i + step
            if free & bar == bar and worth(free ^ bar) == 0:   #@ try
                return [*divmod(i, 8), *divmod(i + step, 8)]   #@ found
    return []                                        #@ none
`,
        js: `
const LEFT = 0x0101010101010101n;   // the first field of each row

function firstBar(tray) {
  let free = 0n;
  tray.forEach((row, r) => [...row].forEach((x, c) => {
    if (x === '.') free |= 1n << BigInt(8 * r + c);
  }));
  const ONE = Array.from({ length: 65 }, (_, i) => 1n << BigInt(i));
  const boards = new Map(), shapes = new Map();

  function alike(area) {
    const cells = [];
    for (let i = 0; i < 56; i++) if (area & ONE[i]) cells.push([i >> 3, i & 7]);
    let h = 0, w = 0, best = area;
    for (const [r, c] of cells) {
      h = Math.max(h, r);
      w = Math.max(w, c);
    }
    for (let k = 0; k < 8; k++) {
      let look = 0n;
      for (const cell of cells) {
        const r = k & 1 ? h - cell[0] : cell[0], c = k & 2 ? w - cell[1] : cell[1];
        look |= ONE[k & 4 ? 8 * c + r : 8 * r + c];
      }
      if (look < best) best = look;
    }
    return best;
  }

  function worth(board) {
    if (boards.has(board)) return boards.get(board);
    let total = 0;
    for (let rest = board; rest;) {
      let area = 0n, more = rest & -rest;
      while (more !== area) {   // grow from one field
        area = more;
        more = (area | area << 1n | area >> 1n | area << 8n | area >> 8n) & rest;
      }
      rest ^= area;
      if (area & (area - 1n)) total ^= shape(area);   //@ cut
    }
    boards.set(board, total);
    return total;
  }

  function shape(area) {
    while (!(area & 255n)) area >>= 8n;
    while (!(area & LEFT)) area >>= 1n;
    if (shapes.has(area)) return shapes.get(area);   //@ look
    const name = alike(area);
    if (!shapes.has(name)) {
      let near = 0, number = 0;
      for (const step of [1, 8]) {
        for (let i = 0; i < 56; i++) {
          const bar = ONE[i] | ONE[i + step];
          if ((name & bar) === bar) near |= 1 << worth(name ^ bar);
        }
      }
      while (near >> number & 1) number++;
      shapes.set(name, number);                      //@ missing
    }
    shapes.set(area, shapes.get(name));
    return shapes.get(name);
  }

  for (let i = 0; i < 56; i++) {
    for (const step of [1, 8]) {
      const bar = ONE[i] | ONE[i + step], j = i + step;
      if ((free & bar) === bar && worth(free ^ bar) === 0) {   //@ try
        return [i >> 3, i & 7, j >> 3, j & 7];       //@ found
      }
    }
  }
  return [];                                         //@ none
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final long LEFT = 0x0101010101010101L;   // the first field of each row
  static Map<Long, Integer> boards, shapes;

  static long alike(long area) {
    int h = (63 - Long.numberOfLeadingZeros(area)) >> 3, w = 7;
    while ((area & LEFT << w) == 0) w--;
    long best = area;
    for (int k = 0; k < 8; k++) {
      long look = 0;
      for (long left = area; left != 0; left &= left - 1) {
        int i = Long.numberOfTrailingZeros(left), r = i >> 3, c = i & 7;
        if ((k & 1) > 0) r = h - r;
        if ((k & 2) > 0) c = w - c;
        look |= 1L << ((k & 4) > 0 ? 8 * c + r : 8 * r + c);
      }
      best = Math.min(best, look);
    }
    return best;
  }

  static int worth(long board) {
    Integer mark = boards.get(board);
    if (mark != null) return mark;
    int total = 0;
    for (long rest = board; rest != 0;) {
      long area = 0, more = rest & -rest;
      while (more != area) {   // grow from one field
        area = more;
        more = (area | area << 1 | area >> 1 | area << 8 | area >> 8) & rest;
      }
      rest ^= area;
      if ((area & area - 1) != 0) total ^= shape(area);   //@ cut
    }
    boards.put(board, total);
    return total;
  }

  static int shape(long area) {
    while ((area & 255) == 0) area >>= 8;
    while ((area & LEFT) == 0) area >>= 1;
    Integer mark = shapes.get(area);                 //@ look
    if (mark != null) return mark;
    long name = alike(area);
    if (!shapes.containsKey(name)) {
      int near = 0, number = 0;
      for (int step = 1; step <= 8; step += 7) {
        for (int i = 0; i < 56; i++) {
          long bar = 1L << i | 1L << i + step;
          if ((name & bar) == bar) near |= 1 << worth(name ^ bar);
        }
      }
      while ((near >> number & 1) == 1) number++;
      shapes.put(name, number);                      //@ missing
    }
    shapes.put(area, shapes.get(name));
    return shapes.get(name);
  }

  static int[] firstBar(String[] tray) {
    boards = new HashMap<>();
    shapes = new HashMap<>();
    long free = 0;
    for (int r = 0; r < tray.length; r++) {
      for (int c = 0; c < tray[r].length(); c++) {
        if (tray[r].charAt(c) == '.') free |= 1L << 8 * r + c;
      }
    }
    for (int i = 0; i < 56; i++) {
      for (int step = 1; step <= 8; step += 7) {
        long bar = 1L << i | 1L << i + step;
        if ((free & bar) == bar && worth(free ^ bar) == 0) {   //@ try
          int j = i + step;
          return new int[] {i >> 3, i & 7, j >> 3, j & 7};   //@ found
        }
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

typedef unsigned long long Fields;
static const Fields LEFT = 0x0101010101010101ULL;   // the first field of each row

struct Tray {
  unordered_map<Fields, int> boards, shapes;

  static Fields alike(Fields area) {
    int h = 7, w = 7;
    while (!(area >> 8 * h & 255)) h--;
    while (!(area & LEFT << w)) w--;
    Fields best = area;
    for (int k = 0; k < 8; k++) {
      Fields look = 0;
      for (int i = 0; i < 56; i++) {
        if (!(area >> i & 1)) continue;
        const int r = k & 1 ? h - (i >> 3) : i >> 3, c = k & 2 ? w - (i & 7) : i & 7;
        look |= 1ULL << (k & 4 ? 8 * c + r : 8 * r + c);
      }
      best = min(best, look);
    }
    return best;
  }

  int worth(Fields board) {
    const auto mark = boards.find(board);
    if (mark != boards.end()) return mark->second;
    int total = 0;
    for (Fields rest = board; rest;) {
      Fields area = 0, more = rest & -rest;
      while (more != area) {   // grow from one field
        area = more;
        more = (area | area << 1 | area >> 1 | area << 8 | area >> 8) & rest;
      }
      rest ^= area;
      if (area & (area - 1)) total ^= shape(area);   //@ cut
    }
    return boards[board] = total;
  }

  int shape(Fields area) {
    while (!(area & 255)) area >>= 8;
    while (!(area & LEFT)) area >>= 1;
    const auto mark = shapes.find(area);             //@ look
    if (mark != shapes.end()) return mark->second;
    const Fields name = alike(area);
    if (!shapes.count(name)) {
      int near = 0, number = 0;
      for (int step : {1, 8}) {
        for (int i = 0; i < 56; i++) {
          const Fields bar = 1ULL << i | 1ULL << (i + step);
          if ((name & bar) == bar) near |= 1 << worth(name ^ bar);
        }
      }
      while (near >> number & 1) number++;
      shapes[name] = number;                         //@ missing
    }
    return shapes[area] = shapes[name];
  }
};

vector<int> firstBar(const vector<string>& tray) {
  Fields free = 0;
  for (size_t r = 0; r < tray.size(); r++) {
    for (size_t c = 0; c < tray[r].size(); c++) {
      if (tray[r][c] == '.') free |= 1ULL << (8 * r + c);
    }
  }
  Tray game;
  for (int i = 0; i < 56; i++) {
    for (int step : {1, 8}) {
      const Fields bar = 1ULL << i | 1ULL << (i + step);
      if ((free & bar) == bar && game.worth(free ^ bar) == 0) {   //@ try
        const int j = i + step;
        return {i >> 3, i & 7, j >> 3, j & 7};       //@ found
      }
    }
  }
  return {};                                         //@ none
}
`,
      },
    },
  ],
  // The first one only counts. The others work with areas, and differ in the name, the number, or the way the numbers are joined
  wrong: [
    { name: 'Counts how many bars fit', js: `
function firstBar(tray) {
  const open = (r, c) => tray[r]?.[c] === '.';
  const free = tray.join('').split('.').length - 1;
  if ((free >> 1) % 2 === 0) return [];
  for (let r = 0; r < tray.length; r++) for (let c = 0; c < tray[0].length; c++) {
    if (open(r, c) && open(r, c + 1)) return [r, c, r, c + 1];
    if (open(r, c) && open(r + 1, c)) return [r, c, r + 1, c];
  }
  return [];
}
` },
    ...[
      ['Asks each area only whether it is won', 'area.join()', 'near.has(0) ? 1 : 0', 'a ^ b', 'rest'],
      ['Names an area by its number of fields', 'area.length', 'missing(near)', 'a ^ b', 'rest'],
      ['Adds the numbers of the areas', 'area.join()', 'missing(near)', 'a + b', 'rest'],
      ['Takes one more than the largest number', 'area.join()', 'Math.max(-1, ...near) + 1', 'a ^ b', 'rest'],
      ['Plays in one area and forgets the others', 'area.join()', 'missing(near)', 'a ^ b', 'rest.filter((f) => home(f) === home(d[0]))'],
    ].map(([name, key, number, join, rest]) => ({
      name,
      js: `
function firstBar(tray) {
  const free = [], known = new Map();
  tray.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.') free.push(8 * r + c); }));
  const missing = (near) => { let w = 0; while (near.has(w)) w++; return w; };
  const areas = (cells) => {
    const left = new Set(cells), out = [];
    for (const first of cells) {
      if (!left.delete(first)) continue;
      const area = [first];
      for (const f of area) for (const g of [f + 1, f - 1, f + 8, f - 8]) if (left.delete(g)) area.push(g);
      out.push(area.sort((a, b) => a - b));
    }
    return out;
  };
  const home = (f) => areas(free).findIndex((a) => a.includes(f));
  const bars = (cells) => cells.flatMap((f) => [1, 8].filter((s) => cells.includes(f + s)).map((s) => [f, f + s]));
  const without = (cells, d) => cells.filter((f) => !d.includes(f));
  const worth = (cells) => areas(cells).map(shape).reduce((a, b) => ${join}, 0);
  function shape(area) {
    const key = ${key};
    if (!known.has(key)) { const near = new Set(bars(area).map((d) => worth(without(area, d)))); known.set(key, ${number}); }
    return known.get(key);
  }
  for (const d of bars(free)) {
    const rest = without(free, d);
    if (worth(${rest}) === 0) return [d[0] >> 3, d[0] & 7, d[1] >> 3, d[1] & 7];
  }
  return [];
}
`,
    })),
  ],
  mistakes: [
    { title: 'Counting the bars', text: 'How many bars find a place depends on how the free fields hang together and how the bars lie. In a row of four it is one or two, and that is what the players fight about.', wrong: 'Counts how many bars fit', shows: { tray: ['.#.', '..#'] } },
    { title: 'Knowing only who wins in each area', text: 'With two areas in which the first player would win, the result is open. Two rows of three cancel out, a row of three and a row of four do not, because the row of four is worth 2.', wrong: 'Asks each area only whether it is won', shows: { tray: ['####.', '..##.', '..##.', '.###.'] } },
    { title: 'Adding the numbers', text: 'Two areas of the same shape cancel out, because your sister can copy every bar. With a sum they would look like an advantage for somebody.', wrong: 'Adds the numbers of the areas', shows: { tray: ['..#..', '##..#'] } },
    { title: 'Counting fields as the name of a shape', text: 'The square and the row have four fields each, but the square is worth 0 and the row 2. Only moving, mirroring and turning leave the number as it is.', wrong: 'Names an area by its number of fields', shows: { tray: ['..#....', '..#####'] } },
  ],
  questions: [
    { q: 'Why does a copy of the opponent’s bar win on some full boards?', a: 'If both sides of a full board are even, the second player lays each bar at the place that lies opposite through the middle. If exactly one side is even, the first player covers the two middle fields and does the same from then on. With closed fields or two odd sides that does not work.' },
    { q: 'How do I find the areas with shifts alone?', a: 'Begin with one free field. Shift the set by one field in all four directions, join the results with it, and keep only free fields. When nothing is added any more, the area is complete. The empty eighth column keeps the rows apart.' },
    { q: 'Is it worth checking all eight pictures?', a: 'For small areas hardly. For large ones it pays: fewer shapes have to be worked out, and each of them costs a look at all its bars. Every picture that came up is kept too, so each is turned round only once.' },
    { q: 'How large do the numbers get?', a: 'They stay small, mostly below 8 on trays of this size. A number w needs bars that leave all numbers from 0 to w − 1, and large areas often offer the same few numbers again and again.' },
    { q: 'What if one player may only lay bars across and the other one only down?', a: 'Then it is a different game, in which areas are worth fractions and the two players count with opposite signs. Joining with XOR is wrong there, because both no longer have the same bars.' },
  ],
  related: ['split-a-pile-into-two-unequal-ones', 'rows-of-coins-only-from-the-ends', 'many-tokens-on-a-network'],
}

// What is left of an area, each piece drawn in the corner
function figureOr(cells) { return areasOf(cells).map((a) => figure(alike(a))) }
