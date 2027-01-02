const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const calls = (verb, numbers) => numbers.map((x) => [verb, x])

// The tree of pages for the drawings. Each step of the work is handed over as { at, say, pages, nums }.
const place = (keys, x) => { const i = keys.findIndex((k) => k >= x); return i < 0 ? keys.length : i }
const slotOf = (page, x) => Math.max(0, place(page.keys, x + 1) - 1)
function* putBelow(s, page, x, level) {
  if (!level) {
    const at = place(page.keys, x)
    if (page.keys[at] === x) { yield { at: ['way', 'there'], say: `\`put(${x})\`: it is on its page already. The answer is false.`, nums: { bad: [x] } }; return null }
    page.keys.splice(at, 0, x)
    s.changed = true
    yield { at: ['way', 'write'], say: `\`put(${x})\`: ${at ? `the next smaller number is ${page.keys[at - 1]}, so it goes onto that page.` : 'nothing there is smaller, so it goes onto the first page.'} Now it has ${page.keys.length} of ${s.room}.`, nums: { now: [x] }, pages: { pair: [page] } }
  } else {
    const slot = slotOf(page, x), child = page.pages[slot], right = yield* putBelow(s, child, x, level - 1)
    page.keys[slot] = child.keys[0]
    if (right) {
      page.keys.splice(slot + 1, 0, right.keys[0])
      page.pages.splice(slot + 1, 0, right)
      yield { at: ['split', 'hang'], say: `${child.keys.length + right.keys.length} entries are too many. The page splits into ${child.keys.length} and ${right.keys.length}, and the page above gets one entry more.`, pages: { now: [child, right], pair: [page] } }
    }
  }
  if (page.keys.length <= s.room) return null
  const half = page.keys.length >> 1
  s.count[level]++
  return { keys: page.keys.splice(half), pages: page.pages.splice(half) }
}
function* put(s, x) {
  s.changed = false
  const right = yield* putBelow(s, s.top, x, s.count.length - 1)
  if (right) {
    const left = s.top
    s.top = { keys: [left.keys[0], right.keys[0]], pages: [left, right] }
    s.count.push(1)
    yield { at: ['split', 'grow'], say: `${left.keys.length + right.keys.length} entries are too many. The page splits into ${left.keys.length} and ${right.keys.length}. It was the top page, so both get a new one above them.`, pages: { now: [left, right], good: [s.top] } }
  }
  return s.changed
}
function* removeBelow(s, page, x, level) {
  if (!level) {
    const at = place(page.keys, x)
    s.changed = page.keys[at] === x
    if (s.changed) page.keys.splice(at, 1)
    yield s.changed ? { at: ['way', 'take'], say: `\`remove(${x})\`: it is taken off its page, which has ${page.keys.length} left${page !== s.top && page.keys.length < s.least ? `. It needs ${s.least}` : ''}.`, pages: { [page !== s.top && page.keys.length < s.least ? 'bad' : 'pair']: [page] } } : { at: ['way', 'take'], say: `\`remove(${x})\`: the number is not there. The answer is false.`, pages: { pair: [page] } }
    return
  }
  const slot = slotOf(page, x), child = page.pages[slot], left = page.pages[slot - 1], right = page.pages[slot + 1]
  yield* removeBelow(s, child, x, level - 1)
  if (child.keys.length >= s.least) { page.keys[slot] = child.keys[0]; return }
  const give = (from, to, take, lay) => { to.keys[lay](from.keys[take]()); if (to.pages.length) to.pages[lay](from.pages[take]()) }
  let next
  if (left?.keys.length > s.least) { give(left, child, 'pop', 'unshift'); next = { at: ['left'], say: `The left neighbour can spare one. Its last entry, ${child.keys[0]}, comes over.`, pages: { now: [child], pair: [left] } } }
  else if (right?.keys.length > s.least) { const x1 = right.keys[0]; give(right, child, 'shift', 'push'); next = { at: ['right'], say: `${left ? 'The left neighbour has none to spare, but the right one does' : 'There is no left neighbour, and the right one can spare one'}. Its first entry, ${x1}, comes over.`, pages: { now: [child], pair: [right] } } }
  else {
    const a = left ?? child, b = left ? child : right
    a.keys.push(...b.keys)
    a.pages.push(...b.pages)
    page.pages.splice(left ? slot : slot + 1, 1)
    s.count[level - 1]--
    next = { at: ['join'], say: `No neighbour can spare an entry. So the page is joined with its ${left ? 'left' : 'right'} neighbour, and that makes ${a.keys.length}.`, pages: { now: [a] } }
  }
  page.keys = page.pages.map((p) => p.keys[0])
  yield next
}
function* remove(s, x) {
  yield* removeBelow(s, s.top, x, s.count.length - 1)
  if (s.top.pages.length === 1) { s.top = s.top.pages[0]; s.count.pop(); yield { at: ['shrink'], say: 'The top page has a single page below it. It is of no more use, and the one below becomes the top.', pages: { now: [s.top] } } }
  return s.changed
}
/** The pages as the drawing of a tree takes them: a page shows its first number, the numbers hang below the lowest pages. */
function treeOf(top, { pages = {}, nums = {} } = {}) {
  const cells = [], kids = [], tone = {}
  const mark = (i, t) => { (tone[t] ??= []).push(i) }
  const add = (text, t) => { cells.push(text); kids.push([]); if (t) mark(cells.length - 1, t); return cells.length - 1 }
  const walk = (page) => {
    const i = add(page.keys[0] ?? '–', Object.keys(pages).find((t) => pages[t].includes(page)) ?? 'kept')
    kids[i] = page.pages.length ? page.pages.map(walk) : page.keys.map((x) => add(x, Object.keys(nums).find((t) => nums[t].includes(x))))
    return i
  }
  return { cells, kids, root: walk(top), tone }
}
const levelsOf = (count) => [...count].reverse()
const newStore = (room) => ({ room, least: room >> 1, top: { keys: [], pages: [] }, count: [1], changed: false })

const PLAIN = `
class PageStore {
  constructor(room) {
    this.room = room;
    this.least = room >> 1;
    this.levels = [[[]]];                        //@ begin
  }
  pageOf(number) {
    const pages = this.levels[0];
    let i = 0;                                   //@ search
    while (i + 1 < pages.length && pages[i + 1][0] <= number) i++;   //@ search
    return i;
  }
  above(level, i) {
    let parent = 0;
    const row = this.levels[level + 1];
    while (i >= row[parent].length) i -= row[parent++].length;
    return [parent, i];
  }
  put(number) {
    let i = this.pageOf(number), level = 0;
    const page = this.levels[0][i];
    if (page.includes(number)) return false;     //@ there
    page.push(number);                           //@ write
    page.sort((a, b) => a - b);                  //@ write
    while (this.levels[level][i].length > this.room) {
      const row = this.levels[level], half = row[i].length >> 1;   //@ split
      row.splice(i + 1, 0, row[i].splice(half));   //@ split
      if (level + 1 === this.levels.length) this.levels.push([[0]]);   //@ grow
      i = this.above(level, i)[0];
      this.levels[++level][i].push(0);           //@ split
    }
    return true;
  }
  remove(number) {
    let i = this.pageOf(number), level = 0;
    const at = this.levels[0][i].indexOf(number);
    if (at < 0) return false;
    this.levels[0][i].splice(at, 1);             //@ take
    while (level + 1 < this.levels.length && this.levels[level][i].length < this.least) {
      const row = this.levels[level], [parent, slot] = this.above(level, i);
      const left = slot > 0, right = slot + 1 < this.levels[level + 1][parent].length;
      if (left && row[i - 1].length > this.least) {
        row[i].unshift(row[i - 1].pop());        //@ left
        break;
      }
      if (right && row[i + 1].length > this.least) {
        row[i].push(row[i + 1].shift());         //@ right
        break;
      }
      const a = left ? i - 1 : i;                //@ join
      row[a].push(...row[a + 1]);                //@ join
      row.splice(a + 1, 1);                      //@ join
      this.levels[level + 1][parent].pop();      //@ join
      i = parent;
      level++;
    }
    if (this.levels.length > 1 && this.levels.at(-1)[0].length === 1) this.levels.pop();   //@ shrink
    return true;
  }
  atLeast(number) {
    const i = this.pageOf(number);
    for (const page of this.levels[0].slice(i, i + 2)) {   //@ look
      for (const x of page) if (x >= number) return x;     //@ look
    }
    return -1;                                   //@ look
  }
  pages() {
    return this.levels.map((row) => row.length).reverse();   //@ count
  }
}
`
/** The plain way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), PLAIN.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31017,
  title: 'Store with pages on a slow disk',
  known: ['B-tree', 'B+ tree'],
  also: ['b plus tree with insert and delete', 'database index from scratch', 'balanced tree with many keys in a node'],
  level: 'very hard',
  sections: ['search-trees', 'sorting'],
  parts: { design: 'large-and-lasting', 'search-trees': 'balanced-trees' },
  tags: ['design', 'tree', 'binary search', 'recursion'],
  topics: ['balanced-trees'],
  about: 'Numbers lie on pages, and pages hang below pages. Full ones split, empty ones borrow or join, and the tree stays low.',

  task: [
    'Numbers lie on the pages of a slow disk. The lowest pages hold them in rising order, a page above holds pages. None has more than `room` entries, all but the top one at least half of that, rounded down. Build the class `PageStore(room)`. It begins with one empty page.',
    '`put(number)` writes onto the page of the next smaller number, else onto the first one. A page with `room + 1` entries splits, the left part gets half, rounded down. So the page above has one more. A split top page gets a new top.',
    '`remove(number)`: a page with too few entries takes the nearest of its left neighbour, else of the right, if they can spare it. Else it joins the left, or the right if there is no left. Neighbours hang below the same page. A top over a single page goes.',
    'Both return if anything changed. `atLeast(number)` returns the smallest number from there on, or -1, `pages()` counts the pages by level, top first.',
  ],
  call: {
    kind: 'class',
    name: 'PageStore',
    takes: {
      room: { type: 'int', label: 'Most entries on a page', min: 4, max: 100, most: 100 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 120000, most: 12 },
    },
    does: { put: { takes: { number: 'int' }, gives: 'bool' }, remove: { takes: { number: 'int' }, gives: 'bool' }, atLeast: { takes: { number: 'int' }, gives: 'int' }, pages: { takes: {}, gives: 'int[]' } },
  },
  examples: [
    { in: { room: 4, calls: [...calls('put', [52, 17, 80, 33, 61]), ['pages'], ['atLeast', 40], ['remove', 33], ['pages'], ['remove', 61], ['pages']] }, out: [true, true, true, true, true, [1, 2], 52, true, [1, 2], true, [1]], why: 'The fifth number splits the page into 17, 33 and 52, 61, 80. Without 33 the first page has too few and gets 52 from its right neighbour. Without 61 the second one has only 80, and nobody can spare a number, so both become one page.' },
    { in: { room: 4, calls: [...calls('put', [3, 8, 11, 16, 20, 27, 29, 34, 38, 45, 46]), ['pages']] }, out: [...Array(11).fill(true), [1, 2, 5]], why: 'The last page splits again and again and leaves pages with two numbers behind. The fifth page is one too many for the top page, so that splits as well: 2 and 3 pages, and a new top above.' },
  ],
  limits: [
    { is: 'Up to 120,000 calls', so: 'Going through all pages for each call takes billions of steps.' },
    { is: '4 to 100 entries on a page', so: 'With 100 entries three levels are enough for 120,000 numbers. With 4 there are up to 16 levels.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: '-1 is free for “nothing that large”.' },
  ],
  hints: [
    'How do you find the right page without reading all of them? It helps if a page knows the first number of each page below it. Then one look tells you where to go on.',
    'A split changes only two things: the page itself and one entry in the page above. What does the page above do if it has too many entries then? The same. So go down by calling yourself, and repair on the way back.',
    'Repair a page with too few entries from the page above it, because only that one knows both neighbours. Afterwards, correct the first numbers it has noted for its pages.',
  ],
  asks: {
    views: { store: { type: 'tree', label: 'pages in violet, numbers below' } },
    *steps() {
      const low = (...lists) => { const pages = lists.map((keys) => ({ keys, pages: [] })); return pages.length > 1 ? { keys: pages.map((p) => p.keys[0]), pages } : pages[0] }
      const draw = (say, top, tone) => ({ say, store: treeOf(top, tone?.(top)) })
      yield draw('Four numbers fit on the first page. A page is shown by the first number on it.', low([17, 33, 52, 80]))
      yield draw('With 61 it would have five. So it splits into 2 and 3 numbers, and a new top page holds both.', low([17, 33], [52, 61, 80]), (t) => ({ nums: { now: [61] }, pages: { good: [t] } }))
      yield draw('The smallest number from 40 on is 52. It stands on the next page.', low([17, 33], [52, 61, 80]), () => ({ nums: { good: [52] } }))
      yield draw('33 is removed. One number alone is too few, each page needs two.', low([17], [52, 61, 80]), (t) => ({ pages: { bad: [t.pages[0]] } }))
      yield draw('The right neighbour has three and can spare one: 52 comes over.', low([17, 52], [61, 80]), () => ({ nums: { now: [52] } }))
      yield draw('61 is removed. Now the neighbour has only two itself and can spare none.', low([17, 52], [80]), (t) => ({ pages: { bad: [t.pages[1]] } }))
      yield draw('So both become one page, and the top page above it is not needed any more.', low([17, 52, 80]), (t) => ({ pages: { good: [t] } }))
    },
  },
  hidden: [
    { name: 'Nothing was written yet', in: { room: 4, calls: [['atLeast', 0]] }, breaks: 'Reading the first number of an empty page. There is one page, but no number on it.' },
    { name: 'Full is not too full', in: { room: 4, calls: [['remove', 6], ...calls('put', [9, 2, 6, 2, 4]), ['pages'], ['put', 7], ['pages']] }, breaks: 'Splitting a page that is just full, or writing the 2 twice. Four numbers fit, only the 7 makes two pages.', catches: ['Splits a page as soon as it is full'] },
    { name: 'The answer is on the next page', in: { room: 4, calls: [...calls('put', [10, 20, 30, 40, MOST]), ['atLeast', 21], ['atLeast', 20], ['atLeast', 41], ['remove', MOST], ['atLeast', 41]] }, breaks: 'Looking on a single page. The smallest number from 21 on is the first one of the page to the right.', catches: ['Looks for the next number on one page only'] },
    { name: 'Both neighbours have one to spare', in: { room: 4, calls: [...calls('put', [12, 24, 36, 48, 60, 72, 84, 18, 78]), ['remove', 36], ['put', 90], ['pages']] }, breaks: 'Asking the right neighbour first, or the one with more numbers. The left one has three, gives one away, and the last page still has four.', catches: ['Asks the right neighbour first', 'Joins without asking a neighbour'] },
    { name: 'The neighbour hangs below another page', in: { room: 4, calls: [...calls('put', [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 17]), ['remove', 25], ['pages']] }, breaks: 'Taking from a page that hangs below another one. 15, 17, 20 could spare one, but it is no neighbour. So two pages join.', catches: ['Takes from a page below another one'] },
    { name: 'The left half is the smaller one', in: { room: 4, calls: [...calls('put', [41, 43, 47, 53, 59, 42, 44]), ['pages']] }, breaks: 'Leaving the larger half on the left. With 2 and 3 numbers, two more still fit on the left page.', catches: ['Leaves the larger half on the left'] },
    { name: 'Six on a page for five', in: { room: 5, calls: [...calls('put', [8, 6, 4, 3, 2, 1]), ['remove', 1], ['remove', 2], ['pages'], ['remove', 3], ['pages']] }, breaks: 'Rounding the half of 5 up. A page needs only two numbers here, so the pages join after the third removal.', catches: ['Keeps a top page over a single one'] },
    { name: 'A new smallest number', in: { room: 4, calls: [...calls('put', [50, 60, 70, 80, 90, 40]), ['remove', 40], ['remove', 50], ['atLeast', 0], ['put', 55], ['atLeast', 41]] }, breaks: 'Keeping an old first number in the page above. It was 50, then 40, 50 and 60 again, and then 55.' },
    { name: 'Filled and emptied, every step counted', size: 2000, make: (r, n) => { const a = r.shuffle(range(1, (n >> 3) + 1)), b = r.shuffle(a); return { room: 4, calls: [...a.flatMap((x) => [['put', 7 * x], ['pages']]), ...b.flatMap((x) => [['remove', 7 * x], ['pages']]), ['atLeast', 0]] } }, breaks: 'Any slip in a repair that goes up several levels. In the end there is one empty page again.', catches: ['Splits a page as soon as it is full', 'Joins without asking a neighbour', 'Asks the right neighbour first', 'Takes from a page below another one', 'Keeps a top page over a single one', 'Leaves the larger half on the left'] },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only now and then. Numbers come and go in all places, and the pages are counted often.', catches: ['Looks for the next number on one page only', 'Splits a page as soon as it is full', 'Asks the right neighbour first'] },
    { name: 'Largest size, questions about the end', size: 120000, make: 'worst', breaks: 'Going through the pages from the first one on. 60,000 numbers lie on 30,000 pages, and every question is about the last ones.', catches: ['page-after-page'] },
    { name: 'Large pages, filled and emptied', size: 20000, make: (r, n) => ({ room: 100, calls: [...range(1, n / 2).map((i) => ['put', i * 20000]), ...range(1, n / 2).map((i) => ['remove', (n / 2 - i) * 20000]), ['pages'], ['atLeast', 0]] }), want: ({ calls: all }) => all.map(([verb]) => (verb === 'pages' ? [1] : verb === 'atLeast' ? -1 : true)), breaks: 'Losing a page on the way. All numbers go again in the opposite order, until one empty page is left.' },
    { name: 'Largest size, changes near the end', size: 120000, make(r, n) {
      const k = Math.floor((3 * n) / 4), late = () => 8000 * r.int(k - Math.floor(k / 20), k)
      return { room: 4, calls: [...r.shuffle(range(1, k + 1)).map((i) => ['put', 8000 * i]), ...r.list(n - k - 1, () => [r.pick(['put', 'remove', 'atLeast']), late()]), ['pages']] }
    }, breaks: 'Going through the pages from the first one on. Numbers come and go among the last ones, behind about 30,000 other pages.', catches: ['page-after-page'] },
  ],
  random(r, n = r.int(8, 9)) {
    const small = n <= 12, room = small ? r.pick([4, 4, 4, 5]) : n <= 1000 ? 5 : 4, most = small ? 30 : n <= 1000 ? 2000 : MOST, there = []
    return { room, calls: r.list(n, (i) => {
      if (i === n - 1) return ['pages']
      const verb = small && i < 5 ? 'put' : r.pick(small ? ['put', 'put', 'remove', 'remove', 'atLeast', 'pages'] : ['put', 'put', 'put', 'put', 'remove', 'remove', 'atLeast', 'atLeast', 'atLeast', 'pages'])
      if (verb === 'pages') return [verb]
      if (verb === 'remove' && there.length && r.chance(0.9)) { const k = r.int(0, there.length - 1), x = there[k]; there[k] = there.at(-1); there.pop(); return [verb, x] }
      const x = r.int(0, most)
      if (verb === 'put') there.push(x)
      return [verb, x]
    }) }
  },
  worst: (n) => ({ room: 4, calls: range(0, n).map((i) => (i < n >> 1 ? ['put', 3 * i] : ['atLeast', 3 * (n >> 1) - 4 - (i % 5)])) }),

  approaches: [
    {
      id: 'page-after-page',
      name: 'Keep each level as one long row',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. To find a page, its left neighbours are looked at one after the other, up to 30,000 of them. The levels above add fewer and fewer, but every call pays this.',
      idea: [
        'Keep the lowest pages in one row from left to right, each as a sorted list. To find the page of a number, go through the row until the next page begins with something larger.',
        'For the levels above it only matters how many entries each page has, not which. Keep them as rows too. The page above is found by counting: go through the row above and subtract what each page holds.',
        'After a change look at the one page that changed. Split it, let it borrow or join it, and go one level up as long as that changes a page there.',
      ],
      right: 'The rules speak only about the number of entries and about neighbours, and both can be read from the rows. Two pages that stand side by side in a row are neighbours if counting leads to the same page above. Each rule is applied from the lowest level up, one page at a time, just as the task says.',
      use: 'For a few hundred numbers, and as a check of the quick way: it is short, and its rows show every rule directly.',
      views: { store: { type: 'grid', look: 'table', label: 'counts above, then the pages' } },
      *steps({ room, calls: all }) {
        const levels = [[[]]], least = room >> 1, out = []
        const draw = (at, say, tone = {}) => {
          const rows = [], left = [], marks = {}
          for (let k = levels.length - 1; k >= 1; k--) { rows.push(levels[k].map((p) => p.length)); left.push(k === levels.length - 1 ? 'top' : 'above') }
          const first = rows.length
          levels[0].forEach((p, i) => { rows.push(p.length ? p : ['–']); left.push(`page ${i}`) })
          for (const [t, list] of Object.entries(tone)) marks[t] = list.flatMap(([k, i]) => (k ? [[levels.length - 1 - k, i]] : levels[0][i] ? rows[first + i].map((_, c) => [first + i, c]) : []))
          return { at, say, vars: {}, store: { rows: rows.map((r) => [...r]), left, tone: marks } }
        }
        const pageOf = (x) => { let i = 0; while (i + 1 < levels[0].length && levels[0][i + 1][0] <= x) i++; return i }
        const above = (k, i) => { let q = 0; while (i >= levels[k + 1][q].length) i -= levels[k + 1][q++].length; return [q, i] }
        yield draw('begin', `One empty page. It can hold ${room} numbers.`)
        for (const [verb, x] of all) {
          if (verb === 'pages') { out.push(levels.map((r) => r.length).reverse()); yield draw('count', `\`pages()\`: ${levels.length === 1 ? 'there is a single row with one page' : `the rows have ${out.at(-1).join(', ')} pages, from the top`}.`); continue }
          let i = pageOf(x), level = 0
          if (verb === 'atLeast') {
            const at = [i, i + 1].find((k) => levels[0][k]?.some((y) => y >= x)), got = at === undefined ? -1 : levels[0][at].find((y) => y >= x)
            out.push(got)
            yield draw(['search', 'look'], `\`atLeast(${x})\`: go through the row to page ${i}. ${got < 0 ? 'Neither there nor behind it is anything that large.' : at === i ? `There is ${got}.` : `All of it is smaller, so the next page has the answer, ${got}.`}`, { pair: [[0, i]], ...(at > i ? { good: [[0, at]] } : {}) })
            continue
          }
          const row0 = levels[0][i], has = row0.indexOf(x)
          if (verb === 'put' ? has >= 0 : has < 0) { out.push(false); yield draw(['search', ...(verb === 'put' ? ['there'] : [])], `\`${verb}(${x})\`: page ${i} is the right one, and ${verb === 'put' ? 'the number is on it already' : 'the number is not on it'}. false.`, { pair: [[0, i]] }); continue }
          out.push(true)
          if (verb === 'put') {
            row0.push(x)
            row0.sort((a, b) => a - b)
            yield draw(['search', 'write'], `\`put(${x})\`: ${i ? `go past ${some(i, 'page')}, then ` : ''}write it onto page ${i}, in its place.`, { now: [[0, i]] })
            while (levels[level][i].length > room) {
              const row = levels[level], n = row[i].length
              row.splice(i + 1, 0, row[i].splice(n >> 1))
              const grows = level + 1 === levels.length
              if (grows) levels.push([[0]])
              const was = i
              i = above(level, i)[0]
              levels[level + 1][i].push(0)
              yield draw(['split', ...(grows ? ['grow'] : [])], `${n} entries are too many, so there are two pages now with ${n >> 1} and ${n - (n >> 1)}.${grows ? ' A new top page counts both.' : ' The page above counts one more.'}`, { now: [[level, was], [level, was + 1]], pair: [[level + 1, i]] })
              level++
            }
            continue
          }
          row0.splice(has, 1)
          const few = levels.length > 1 && row0.length < least
          yield draw(['search', 'take'], `\`remove(${x})\`: it goes off page ${i}.${few ? ` That leaves ${row0.length}, and ${least} are needed.` : ''}`, { [few ? 'bad' : 'now']: [[0, i]] })
          while (level + 1 < levels.length && levels[level][i].length < least) {
            const row = levels[level], [q, slot] = above(level, i), left = slot > 0, right = slot + 1 < levels[level + 1][q].length
            if (left && row[i - 1].length > least) { row[i].unshift(row[i - 1].pop()); yield draw('left', 'The page to the left has more than it needs. Its last entry moves over.', { now: [[level, i]], pair: [[level, i - 1]] }); break }
            if (right && row[i + 1].length > least) { row[i].push(row[i + 1].shift()); yield draw('right', `${left ? 'The page to the left needs all it has' : 'There is no page to the left'}. The one to the right has more, so its first entry moves over.`, { now: [[level, i]], pair: [[level, i + 1]] }); break }
            const a = left ? i - 1 : i
            row[a].push(...row[a + 1])
            row.splice(a + 1, 1)
            levels[level + 1][q].pop()
            yield draw('join', `Nobody has anything to spare. Two pages become one with ${some(row[a].length, 'entry').replace('entrys', 'entries')}, and the page above counts one less.`, { now: [[level, a]], pair: [[level + 1, q]] })
            i = q
            level++
          }
          if (levels.length > 1 && levels.at(-1)[0].length === 1) { levels.pop(); yield draw('shrink', 'The top page counts a single page now, so its row goes.') }
        }
        yield draw([], 'All calls are answered. Each one went through the pages from the left to find its place.')
        return out
      },
      code: {
        python: `
from bisect import insort

class PageStore:
    def __init__(self, room):
        self.room, self.least = room, room // 2
        self.levels = [[[]]]                     #@ begin

    def page_of(self, number):
        pages, i = self.levels[0], 0             #@ search
        while i + 1 < len(pages) and pages[i + 1][0] <= number:   #@ search
            i += 1                               #@ search
        return i

    def above(self, level, i):
        for parent, page in enumerate(self.levels[level + 1]):
            if i < len(page):
                return parent, i
            i -= len(page)

    def put(self, number):
        i, level = self.page_of(number), 0
        if number in self.levels[0][i]:
            return False                         #@ there
        insort(self.levels[0][i], number)        #@ write
        while len(self.levels[level][i]) > self.room:
            row = self.levels[level]             #@ split
            half = len(row[i]) // 2              #@ split
            row[i:i + 1] = [row[i][:half], row[i][half:]]   #@ split
            if level + 1 == len(self.levels):
                self.levels.append([[0]])        #@ grow
            i = self.above(level, i)[0]
            level += 1
            self.levels[level][i].append(0)      #@ split
        return True

    def remove(self, number):
        i, level = self.page_of(number), 0
        if number not in self.levels[0][i]:
            return False
        self.levels[0][i].remove(number)         #@ take
        while level + 1 < len(self.levels) and len(self.levels[level][i]) < self.least:
            row = self.levels[level]
            parent, slot = self.above(level, i)
            left = slot > 0
            right = slot + 1 < len(self.levels[level + 1][parent])
            if left and len(row[i - 1]) > self.least:
                row[i].insert(0, row[i - 1].pop())   #@ left
                break
            if right and len(row[i + 1]) > self.least:
                row[i].append(row[i + 1].pop(0))     #@ right
                break
            a = i - 1 if left else i             #@ join
            row[a] += row.pop(a + 1)             #@ join
            self.levels[level + 1][parent].pop()   #@ join
            i, level = parent, level + 1
        if len(self.levels) > 1 and len(self.levels[-1][0]) == 1:
            self.levels.pop()                    #@ shrink
        return True

    def at_least(self, number):
        i = self.page_of(number)
        for page in self.levels[0][i:i + 2]:     #@ look
            for x in page:                       #@ look
                if x >= number:                  #@ look
                    return x                     #@ look
        return -1                                #@ look

    def pages(self):
        return [len(row) for row in reversed(self.levels)]   #@ count
`,
        js: PLAIN,
        java: `
import java.util.*;

class PageStore {
  private final int room, least;
  private final List<List<List<Integer>>> levels = new ArrayList<>();

  PageStore(int room) {
    this.room = room;
    least = room / 2;
    levels.add(row(new ArrayList<>()));          //@ begin
  }

  private static List<List<Integer>> row(List<Integer> page) {
    return new ArrayList<>(List.of(page));
  }

  private int pageOf(int number) {
    List<List<Integer>> pages = levels.get(0);
    int i = 0;                                   //@ search
    while (i + 1 < pages.size() && pages.get(i + 1).get(0) <= number) i++;   //@ search
    return i;
  }

  private int[] above(int level, int i) {
    int parent = 0;
    for (List<Integer> page : levels.get(level + 1)) {
      if (i < page.size()) break;
      i -= page.size();
      parent++;
    }
    return new int[]{parent, i};
  }

  boolean put(int number) {
    int i = pageOf(number), at = Collections.binarySearch(levels.get(0).get(i), number);
    if (at >= 0) return false;                   //@ there
    levels.get(0).get(i).add(-at - 1, number);   //@ write
    for (int level = 0; levels.get(level).get(i).size() > room; ) {
      List<List<Integer>> row = levels.get(level);   //@ split
      List<Integer> page = row.get(i), right = page.subList(page.size() / 2, page.size());   //@ split
      row.add(i + 1, new ArrayList<>(right));    //@ split
      right.clear();                             //@ split
      if (level + 1 == levels.size()) levels.add(row(new ArrayList<>(List.of(0))));   //@ grow
      i = above(level, i)[0];
      levels.get(++level).get(i).add(0);         //@ split
    }
    return true;
  }

  boolean remove(int number) {
    int i = pageOf(number), at = levels.get(0).get(i).indexOf(number);
    if (at < 0) return false;
    levels.get(0).get(i).remove(at);             //@ take
    for (int k = 0; k + 1 < levels.size() && levels.get(k).get(i).size() < least; k++) {
      List<List<Integer>> row = levels.get(k);
      int parent = above(k, i)[0], slot = above(k, i)[1];
      boolean left = slot > 0, right = slot + 1 < levels.get(k + 1).get(parent).size();
      if (left && row.get(i - 1).size() > least) {
        row.get(i).add(0, row.get(i - 1).remove(row.get(i - 1).size() - 1));   //@ left
        break;
      }
      if (right && row.get(i + 1).size() > least) {
        row.get(i).add(row.get(i + 1).remove(0));   //@ right
        break;
      }
      int a = left ? i - 1 : i;                  //@ join
      row.get(a).addAll(row.remove(a + 1));      //@ join
      levels.get(k + 1).get(parent).remove(0);   //@ join
      i = parent;
    }
    int top = levels.size() - 1;
    if (top > 0 && levels.get(top).get(0).size() == 1) levels.remove(top);   //@ shrink
    return true;
  }

  int atLeast(int number) {
    List<List<Integer>> pages = levels.get(0);
    for (int i = pageOf(number), end = Math.min(pages.size(), i + 2); i < end; i++)   //@ look
      for (int x : pages.get(i)) if (x >= number) return x;   //@ look
    return -1;                                   //@ look
  }

  int[] pages() {
    int n = levels.size();                       //@ count
    int[] out = new int[n];                      //@ count
    for (int k = 0; k < n; k++) out[k] = levels.get(n - 1 - k).size();   //@ count
    return out;                                  //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class PageStore {
  int room, least;
  vector<vector<vector<int>>> levels;

  int pageOf(int number) {
    auto& pages = levels[0];
    int i = 0;                                   //@ search
    while (i + 1 < (int)pages.size() && pages[i + 1][0] <= number) i++;   //@ search
    return i;
  }

  pair<int, int> above(int level, int i) {
    int parent = 0;
    auto& row = levels[level + 1];
    while (i >= (int)row[parent].size()) i -= row[parent++].size();
    return {parent, i};
  }

 public:
  PageStore(int room) : room(room), least(room / 2), levels(1, {{}}) {}   //@ begin

  bool put(int number) {
    int i = pageOf(number), level = 0;
    auto& page = levels[0][i];
    auto at = lower_bound(page.begin(), page.end(), number);
    if (at != page.end() && *at == number) return false;   //@ there
    page.insert(at, number);                     //@ write
    while ((int)levels[level][i].size() > room) {
      auto& left = levels[level][i];             //@ split
      vector<int> right(left.begin() + left.size() / 2, left.end());   //@ split
      left.resize(left.size() / 2);              //@ split
      levels[level].insert(levels[level].begin() + i + 1, right);   //@ split
      if (level + 1 == (int)levels.size()) levels.push_back({{0}});   //@ grow
      i = above(level, i).first;
      levels[++level][i].push_back(0);           //@ split
    }
    return true;
  }

  bool remove(int number) {
    int i = pageOf(number);
    auto& page = levels[0][i];
    auto at = find(page.begin(), page.end(), number);
    if (at == page.end()) return false;
    page.erase(at);                              //@ take
    for (int k = 0; k + 1 < (int)levels.size() && (int)levels[k][i].size() < least; k++) {
      auto& row = levels[k];
      auto [parent, slot] = above(k, i);
      bool left = slot > 0, right = slot + 1 < (int)levels[k + 1][parent].size();
      if (left && (int)row[i - 1].size() > least) {
        row[i].insert(row[i].begin(), row[i - 1].back());   //@ left
        row[i - 1].pop_back();                   //@ left
        break;
      }
      if (right && (int)row[i + 1].size() > least) {
        row[i].push_back(row[i + 1][0]);         //@ right
        row[i + 1].erase(row[i + 1].begin());    //@ right
        break;
      }
      int a = left ? i - 1 : i;                  //@ join
      row[a].insert(row[a].end(), row[a + 1].begin(), row[a + 1].end());   //@ join
      row.erase(row.begin() + a + 1);            //@ join
      levels[k + 1][parent].pop_back();          //@ join
      i = parent;
    }
    if (levels.size() > 1 && levels.back()[0].size() == 1) levels.pop_back();   //@ shrink
    return true;
  }

  int atLeast(int number) {
    for (int i = pageOf(number), k = 0; k < 2 && i < (int)levels[0].size(); i++, k++)   //@ look
      for (int x : levels[0][i]) if (x >= number) return x;   //@ look
    return -1;                                   //@ look
  }

  vector<int> pages() {
    vector<int> out;                             //@ count
    for (auto& row : levels) out.insert(out.begin(), row.size());   //@ count
    return out;                                  //@ count
  }
};
`,
      },
    },
    {
      id: 'tree-of-pages',
      name: 'Go down the tree and repair on the way back',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls. Each one visits a single page on every level, that is 3 pages with 100 entries each and at most 16 with 4 entries. A split or a join touches two pages and the one above.',
      idea: [
        'Let each page above keep the **first number** of every page below it. Then a search in this short list says which way to go, and no other page is read.',
        'Write `put` and `remove` so that they call themselves for the page below. When that call is back, the page above is the one who repairs: it hangs in the second half of a split page, or lets a page borrow or join.',
        'Whatever this does to its own number of entries is the business of the next page up. So each level has the same few lines. Only the top is special: a split makes a new top page, and one with a single page below disappears.',
        'For `atLeast`, remember on the way down with which number the next page to the right begins. If the lowest page has nothing large enough, that is the answer.',
      ],
      right: 'After a call for a page below, only that page can break a rule, and only by one entry. A split makes two pages with at least half of `room` each. A joined page has one entry less than half and half, which is never too many. So the page above is in order again, except that it may have gained or lost one entry itself, and the same argument holds one level higher. All lowest pages stay equally deep, because levels appear and disappear only at the top.',
      use: 'This is how databases and file systems keep their indexes. One page is as large as what the disk reads at once, so a few reads find one number among millions.',
      views: { store: { type: 'tree', label: 'pages in violet, numbers below' } },
      *steps({ room, calls: all }) {
        const s = newStore(room), out = []
        const draw = ({ at, say, pages, nums }) => ({ at, say, vars: {}, store: treeOf(s.top, { pages, nums }) })
        yield draw({ at: 'begin', say: `One empty page with room for ${room} numbers. It is the lowest and the top page at once.` })
        for (const [verb, x] of all) {
          if (verb === 'pages') { out.push(levelsOf(s.count)); yield draw({ at: 'count', say: `\`pages()\`: ${s.count.length === 1 ? 'one page, lowest and top at once' : `from the top down ${out.at(-1).join(', ')}. These numbers are kept all the time`}.` }); continue }
          if (verb === 'atLeast') {
            let page = s.top, after = -1
            while (page.pages.length) { const i = place(page.keys, x + 1); after = page.keys[i] ?? after; page = page.pages[Math.max(0, i - 1)] }
            const got = page.keys[place(page.keys, x)]
            out.push(got ?? after)
            yield draw({ at: ['down', 'answer'], say: `\`atLeast(${x})\`: ${got === undefined ? (after < 0 ? 'nothing on the last page is that large, and no page follows. -1.' : `the lowest page has nothing that large. But on the way down we saw that the next page begins with ${after}.`) : `the page where it would stand has ${got}.`}`, pages: { pair: [page] }, nums: { good: [got ?? after] } })
            continue
          }
          const work = verb === 'put' ? put(s, x) : remove(s, x)
          let step = work.next()
          for (; !step.done; step = work.next()) yield draw(step.value)
          out.push(step.value)
        }
        yield draw({ at: [], say: 'All calls are answered. Each way down read one page on every level, and neighbours were read only when a page got too small.' })
        return out
      },
      code: {
        python: `
from bisect import bisect_left

# An entry is [first number, page below], and a page is a list of entries.
class PageStore:
    def __init__(self, room):
        self.room, self.least = room, room // 2
        self.top, self.count = [], [1]           #@ begin

    def put_below(self, page, number, level):
        i = bisect_left(page, [number + 1])      #@ way
        if level == 0:
            if i and page[i - 1][0] == number:
                return None                      #@ there
            page.insert(i, [number, None])       #@ write
            self.changed = True                  #@ write
        else:
            entry = page[max(0, i - 1)]
            right = self.put_below(entry[1], number, level - 1)
            entry[0] = entry[1][0][0]
            if right:
                page.insert(max(1, i), [right[0][0], right])   #@ hang
        if len(page) <= self.room:
            return None
        half = len(page) // 2                    #@ split
        right = page[half:]                      #@ split
        del page[half:]                          #@ split
        self.count[level] += 1                   #@ split
        return right

    def put(self, number):
        self.changed = False
        right = self.put_below(self.top, number, len(self.count) - 1)
        if right:
            self.top = [[page[0][0], page] for page in (self.top, right)]   #@ grow
            self.count.append(1)                 #@ grow
        return self.changed

    def remove_below(self, page, number, level):
        slot = max(0, bisect_left(page, [number + 1]) - 1)   #@ way
        if level == 0:
            self.changed = slot < len(page) and page[slot][0] == number   #@ take
            if self.changed:
                page.pop(slot)                   #@ take
            return
        child = page[slot][1]
        self.remove_below(child, number, level - 1)
        if len(child) < self.least:
            left = page[slot - 1][1] if slot else []
            right = page[slot + 1][1] if slot + 1 < len(page) else []
            if len(left) > self.least:
                child.insert(0, left.pop())      #@ left
            elif len(right) > self.least:
                child.append(right.pop(0))       #@ right
            else:
                a = max(0, slot - 1)             #@ join
                page[a][1].extend(page.pop(a + 1)[1])   #@ join
                self.count[level - 1] -= 1       #@ join
        for entry in page:
            entry[0] = entry[1][0][0]

    def remove(self, number):
        self.remove_below(self.top, number, len(self.count) - 1)
        if len(self.count) > 1 and len(self.top) == 1:
            self.top = self.top[0][1]            #@ shrink
            self.count.pop()                     #@ shrink
        return self.changed

    def at_least(self, number):
        page, best = self.top, -1
        while page:
            i = bisect_left(page, [number])      #@ down
            if i < len(page):                    #@ down
                best = page[i][0]                #@ down
            page = page[max(0, i - 1)][1]        #@ down
        return best                              #@ answer

    def pages(self):
        return self.count[::-1]                  #@ count
`,
        js: `
// An entry is { key, page }, first number and the page below. A page is a list of entries.
const place = (page, number) => {
  let low = 0, high = page.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (page[mid].key < number) low = mid + 1;
    else high = mid;
  }
  return low;
};

class PageStore {
  constructor(room) {
    this.room = room;
    this.least = room >> 1;
    this.top = [];                               //@ begin
    this.count = [1];                            //@ begin
  }
  putBelow(page, number, level) {
    const i = place(page, number + 1);           //@ way
    if (level === 0) {
      if (i && page[i - 1].key === number) return null;   //@ there
      page.splice(i, 0, { key: number, page: null });     //@ write
      this.changed = true;                       //@ write
    } else {
      const entry = page[Math.max(0, i - 1)];
      const right = this.putBelow(entry.page, number, level - 1);
      entry.key = entry.page[0].key;
      if (right) page.splice(Math.max(1, i), 0, { key: right[0].key, page: right });   //@ hang
    }
    if (page.length <= this.room) return null;
    this.count[level]++;                         //@ split
    return page.splice(page.length >> 1);        //@ split
  }
  put(number) {
    this.changed = false;
    const right = this.putBelow(this.top, number, this.count.length - 1);
    if (right) {
      this.top = [this.top, right].map((page) => ({ key: page[0].key, page }));   //@ grow
      this.count.push(1);                        //@ grow
    }
    return this.changed;
  }
  removeBelow(page, number, level) {
    const slot = Math.max(0, place(page, number + 1) - 1);   //@ way
    if (level === 0) {
      this.changed = page[slot]?.key === number;   //@ take
      if (this.changed) page.splice(slot, 1);    //@ take
      return;
    }
    const child = page[slot].page;
    this.removeBelow(child, number, level - 1);
    if (child.length < this.least) {
      const left = page[slot - 1]?.page ?? [], right = page[slot + 1]?.page ?? [];
      if (left.length > this.least) child.unshift(left.pop());         //@ left
      else if (right.length > this.least) child.push(right.shift());   //@ right
      else {
        const a = Math.max(0, slot - 1);         //@ join
        page[a].page.push(...page[a + 1].page);  //@ join
        page.splice(a + 1, 1);                   //@ join
        this.count[level - 1]--;                 //@ join
      }
    }
    for (const entry of page) entry.key = entry.page[0].key;
  }
  remove(number) {
    this.removeBelow(this.top, number, this.count.length - 1);
    if (this.count.length > 1 && this.top.length === 1) {
      this.top = this.top[0].page;               //@ shrink
      this.count.pop();                          //@ shrink
    }
    return this.changed;
  }
  atLeast(number) {
    let page = this.top, best = -1;
    while (page && page.length) {
      const i = place(page, number);             //@ down
      if (i < page.length) best = page[i].key;   //@ down
      page = page[Math.max(0, i - 1)].page;      //@ down
    }
    return best;                                 //@ answer
  }
  pages() {
    return [...this.count].reverse();            //@ count
  }
}
`,
        java: `
import java.util.*;
import java.util.stream.IntStream;

class PageStore {
  private static class Entry {
    int key;
    List<Entry> page;
    Entry(int key, List<Entry> page) { this.key = key; this.page = page; }
  }

  private final int room, least, count[] = new int[20];
  private int height;
  private boolean changed;
  private List<Entry> top = new ArrayList<>();   //@ begin
  PageStore(int room) { this.room = room; least = room / 2; count[0] = 1; }   //@ begin

  private static int place(List<Entry> page, int number) {
    Entry wanted = new Entry(number, null);
    int i = Collections.binarySearch(page, wanted, Comparator.comparingInt(e -> e.key));
    return i < 0 ? -i - 1 : i;
  }

  private List<Entry> putBelow(List<Entry> page, int number, int level) {
    int i = place(page, number + 1);             //@ way
    if (level == 0) {
      if (i > 0 && page.get(i - 1).key == number) return null;   //@ there
      page.add(i, new Entry(number, null));      //@ write
      changed = true;                            //@ write
    } else {
      Entry entry = page.get(Math.max(0, i - 1));
      List<Entry> right = putBelow(entry.page, number, level - 1);
      entry.key = entry.page.get(0).key;
      if (right != null) page.add(Math.max(1, i), new Entry(right.get(0).key, right));   //@ hang
    }
    if (page.size() <= room) return null;
    List<Entry> half = page.subList(page.size() / 2, page.size());   //@ split
    List<Entry> right = new ArrayList<>(half);   //@ split
    half.clear();                                //@ split
    count[level]++;                              //@ split
    return right;
  }

  boolean put(int number) {
    changed = false;
    List<Entry> left = top, right = putBelow(top, number, height);
    if (right == null) return changed;
    top = new ArrayList<>();                     //@ grow
    for (List<Entry> page : List.of(left, right)) top.add(new Entry(page.get(0).key, page));   //@ grow
    count[++height] = 1;                         //@ grow
    return changed;
  }

  private void removeBelow(List<Entry> page, int number, int level) {
    if (level == 0) { changed = page.removeIf(entry -> entry.key == number); return; }   //@ take
    int slot = Math.max(0, place(page, number + 1) - 1);   //@ way
    List<Entry> child = page.get(slot).page;
    removeBelow(child, number, level - 1);
    if (child.size() < least) {
      List<Entry> left = slot > 0 ? page.get(slot - 1).page : List.of();
      List<Entry> right = slot + 1 < page.size() ? page.get(slot + 1).page : List.of();
      if (left.size() > least) child.add(0, left.remove(left.size() - 1));   //@ left
      else if (right.size() > least) child.add(right.remove(0));             //@ right
      else {
        int a = Math.max(0, slot - 1);           //@ join
        page.get(a).page.addAll(page.remove(a + 1).page);   //@ join
        count[level - 1]--;                      //@ join
      }
    }
    for (Entry entry : page) entry.key = entry.page.get(0).key;
  }

  boolean remove(int number) {
    removeBelow(top, number, height);
    if (height > 0 && top.size() == 1) { top = top.get(0).page; height--; }   //@ shrink
    return changed;
  }

  int atLeast(int number) {
    int best = -1;
    for (List<Entry> page = top; page != null && !page.isEmpty(); ) {
      int i = place(page, number);               //@ down
      if (i < page.size()) best = page.get(i).key;   //@ down
      page = page.get(Math.max(0, i - 1)).page;  //@ down
    }
    return best;                                 //@ answer
  }
  int[] pages() {
    return IntStream.rangeClosed(0, height).map(i -> count[height - i]).toArray();   //@ count
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class PageStore {
  struct Entry { int key; vector<Entry>* page; };   // a first number and the page below it
  typedef vector<Entry> Page;
  int room, least;
  bool changed = false;
  Page* top = new Page();                        //@ begin
  vector<int> count = {1};                       //@ begin
  static int place(const Page& page, int number) {
    auto less = [](const Entry& entry, int x) { return entry.key < x; };
    return lower_bound(page.begin(), page.end(), number, less) - page.begin();
  }

  Page* putBelow(Page& page, int number, int level) {
    int i = place(page, number + 1);             //@ way
    if (level == 0) {
      if (i && page[i - 1].key == number) return nullptr;   //@ there
      page.insert(page.begin() + i, {number, nullptr});     //@ write
      changed = true;                            //@ write
    } else {
      Entry& entry = page[max(0, i - 1)];
      Page* right = putBelow(*entry.page, number, level - 1);
      entry.key = entry.page->front().key;
      if (right) page.insert(page.begin() + max(1, i), {right->front().key, right});   //@ hang
    }
    if ((int)page.size() <= room) return nullptr;
    Page* right = new Page(page.begin() + page.size() / 2, page.end());   //@ split
    page.resize(page.size() / 2);                //@ split
    count[level]++;                              //@ split
    return right;
  }

  void removeBelow(Page& page, int number, int level) {
    int slot = max(0, place(page, number + 1) - 1), size = page.size();   //@ way
    if (level == 0) {
      changed = slot < size && page[slot].key == number;   //@ take
      if (changed) page.erase(page.begin() + slot);        //@ take
      return;
    }
    Page& child = *page[slot].page;
    removeBelow(child, number, level - 1);
    if ((int)child.size() < least) {
      Page* left = slot ? page[slot - 1].page : nullptr;
      Page* right = slot + 1 < size ? page[slot + 1].page : nullptr;
      if (left && (int)left->size() > least) {
        child.insert(child.begin(), left->back());   //@ left
        left->pop_back();                        //@ left
      } else if (right && (int)right->size() > least) {
        child.push_back(right->front());         //@ right
        right->erase(right->begin());            //@ right
      } else {
        Page *kept = left ? left : &child, *gone = left ? &child : right;   //@ join
        kept->insert(kept->end(), gone->begin(), gone->end());   //@ join
        delete gone;                             //@ join
        page.erase(page.begin() + (left ? slot : slot + 1));     //@ join
        count[level - 1]--;                      //@ join
      }
    }
    for (Entry& entry : page) entry.key = entry.page->front().key;
  }
 public:
  PageStore(int room) : room(room), least(room / 2) {}
  bool put(int number) {
    changed = false;
    Page *left = top, *right = putBelow(*top, number, count.size() - 1);
    if (right) top = new Page{{left->front().key, left}, {right->front().key, right}};   //@ grow
    if (right) count.push_back(1);               //@ grow
    return changed;
  }

  bool remove(int number) {
    removeBelow(*top, number, count.size() - 1);
    if (count.size() > 1 && top->size() == 1) { top = top->front().page; count.pop_back(); }   //@ shrink
    return changed;
  }

  int atLeast(int number) {
    int best = -1;
    for (Page* page = top; page && !page->empty(); ) {
      int i = place(*page, number);              //@ down
      if (i < (int)page->size()) best = (*page)[i].key;   //@ down
      page = (*page)[max(0, i - 1)].page;        //@ down
    }
    return best;                                 //@ answer
  }
  vector<int> pages() { return {count.rbegin(), count.rend()}; }   //@ count
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks for the next number on one page only', js: flaw(['.slice(i, i + 2)', '.slice(i, i + 1)']) },
    { name: 'Splits a page as soon as it is full', js: flaw(['.length > this.room', '.length >= this.room']) },
    { name: 'Keeps a top page over a single one', js: flaw([/ {4}if \(this\.levels\.length > 1 && .*\n/, '']) },
    { name: 'Joins without asking a neighbour', js: flaw(['if (left &&', 'if (false &&'], ['if (right &&', 'if (false &&'], ['row.splice(a + 1, 1);', 'row.splice(a + 1, 1);\n      if (row[a].length > this.room) { row.splice(a + 1, 0, row[a].splice(row[a].length >> 1)); break; }']) },
    { name: 'Asks the right neighbour first', js: flaw([/( {6}if \(left && [^}]*\}\n)( {6}if \(right && [^}]*\}\n)/, '$2$1']) },
    { name: 'Takes from a page below another one', js: flaw(['if (left && row[i - 1].length', 'if (i > 0 && row[i - 1].length'], ['if (right && row[i + 1].length', 'if (i + 1 < row.length && row[i + 1].length']) },
    { name: 'Leaves the larger half on the left', js: flaw(['half = row[i].length >> 1', 'half = (row[i].length + 1) >> 1']) },
  ],
  mistakes: [
    { title: 'Stopping at the end of a page', text: 'The page on which a number would stand may have only smaller ones. The next larger number is then the first one of the page to the right, and that may even hang below another page. Remember its first number on the way down.', wrong: 'Looks for the next number on one page only', shows: { room: 4, calls: [...calls('put', [14, 25, 39, 44, 58]), ['atLeast', 30]] } },
    { title: 'Splitting too early', text: 'A page with exactly `room` entries is allowed. Only one more makes it split. Whoever splits at `room` gets pages with fewer entries than half and more levels than needed.', wrong: 'Splits a page as soon as it is full', shows: { room: 4, calls: [...calls('put', [7, 21, 13, 19]), ['pages']] } },
    { title: 'Any page to the left is a neighbour', text: 'In the row of the lowest pages, the one on the left may hang below another page. Taking from it would change the first numbers in two pages above, and maybe higher up too. The rule avoids that: only pages with the same page above help each other.' },
    { title: 'Old first numbers in the page above', text: 'If the first number of a page goes, or a smaller one comes, or an entry moves over, the page above has noted a wrong number. Searches then end on the wrong page. Write the first numbers anew after every repair, on each level on the way back.' },
  ],
  questions: [
    { q: 'Why so many entries on a page, and not two as in a binary tree?', a: 'Because reading a page from a disk takes far longer than searching in it. A binary tree with a million numbers is 20 levels high, so it needs 20 reads. With a few hundred entries on a page it is three, and the top page is kept in memory anyway.' },
    { q: 'What is the difference between a B-tree and a B+ tree?', a: 'In a B-tree the pages above hold numbers of their own, and these are not repeated below. In a B+ tree, as here, all numbers lie on the lowest pages, and above there are only signposts. So all numbers from one to another can be read along the lowest level.' },
    { q: 'How do I return all numbers from a to b?', a: 'Go down to the page of a, read on, and go to the next page when one ends. Most systems keep an arrow from each lowest page to the next one for that. Without it, go back up as far as needed.' },
    { q: 'Why is a page only required to be half full?', a: 'So that repairs are rare. After a split both pages have room for many more numbers. If pages had to be nearly full, one new number could move entries in a long row of pages.' },
    { q: 'Could I leave out borrowing and only join?', a: 'Then a joined page may have too many entries and has to split at once. That works too and gives a correct tree, but another one than the rules here. Some databases even leave pages nearly empty and only remove those with nothing on them.' },
  ],
  related: ['insert-into-a-balanced-tree', 'rank-and-k-th-in-a-growing-set', 'room-for-one-more-booking', 'delete-from-a-search-tree'],
}
