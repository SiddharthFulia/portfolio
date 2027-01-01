const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const powerBelow = (n) => 2 ** Math.floor(Math.log2(n))
const hours = (a, size) => (size === 1 ? `hour ${a}` : `hours ${a} ${size === 2 ? 'and' : 'to'} ${a + size - 1}`)
// Which hours the sum at a place of the notebook stands for, and on which level it lies
function part(place, n) {
  const level = Math.floor(Math.log2(place)), size = n / 2 ** level
  return { level, size, start: (place - 2 ** level) * size }
}
// One bar for each stored sum, as long as the hours it stands for
function bars(n, tree, tone = {}) {
  const all = range(1, 2 * n).map((p) => part(p, n))
  return { bars: all.map((q, i) => [q.start, q.start + q.size, tree[i + 1] === null ? '' : `${tree[i + 1]}`]), row: all.map((q) => q.level), tone: Object.fromEntries(Object.entries(tone).map(([k, places]) => [k, places.map((p) => p - 1)])) }
}
// The notebook in lines of eight places
function notebook(tree, tone = {}) {
  const wide = Math.min(8, tree.length), lines = range(0, tree.length / wide), cell = (p) => [2 * Math.floor(p / wide) + 1, p % wide]
  return { rows: lines.flatMap((k) => [range(k * wide, (k + 1) * wide), tree.slice(k * wide, (k + 1) * wide)]), left: lines.flatMap(() => ['place', 'sum']), tone: { gone: lines.flatMap((k) => range(0, wide).map((c) => [2 * k, c])), ...Object.fromEntries(Object.entries(tone).map(([k, places]) => [k, places.map(cell)])) } }
}
const VIEWS = { parts: { type: 'intervals', label: 'which hours each sum stands for' }, book: { type: 'grid', label: 'the notebook' } }

export default {
  rank: 403,
  title: 'Build a segment tree',
  known: ['segment tree construction'],
  also: ['bottom-up segment tree', 'tree in an array', 'iterative segment tree build'],
  level: 'easy',
  tags: ['segment tree', 'divide and conquer', 'recursion'],
  topics: ['segment-trees', 'divide-conquer'],
  about: 'Store the sum of a whole list, of its halves, quarters and so on, all in one list in which every part finds its two halves.',

  task: [
    'A market is open for n hours, and n is a power of two. `takings[i]` is the money taken in hour `i`. Later many questions will come for the takings between two hours. To answer them quickly, sums of whole parts are written into a notebook beforehand.',
    'The notebook has 2 · n places. Place 1 has the sum of the whole day. Places 2 and 3 have the first and the second half, places 4 to 7 the quarters from left to right, and so on. The last n places have the single hours. Place 0 is not used and stays 0. Return the notebook.',
  ],
  call: {
    name: 'fillNotebook',
    takes: { takings: { type: 'int[]', label: 'Takings of each hour', min: 0, max: 1000, least: 1, upTo: 65536, most: 8 } },
    gives: 'int[]',
    valid({ takings }) {
      if (powerBelow(takings.length) !== takings.length) return 'The number of hours has to be a power of two: 1, 2, 4, 8 and so on.'
      return undefined
    },
  },
  examples: [
    { in: { takings: [5, 3, 8, 2, 0, 6, 1, 9] }, out: [0, 34, 18, 16, 8, 10, 6, 10, 5, 3, 8, 2, 0, 6, 1, 9], why: 'The whole day has 34. The halves have 18 and 16, the quarters 8, 10, 6 and 10. Then come the eight hours themselves.' },
    { in: { takings: [40, 7, 12, 30] }, out: [0, 89, 47, 42, 40, 7, 12, 30], why: 'Place 2 has hours 0 and 1, place 3 has hours 2 and 3. Together that is place 1.' },
    { in: { takings: [15, 25] }, out: [0, 40, 15, 25], why: 'The halves are single hours already.' },
  ],
  limits: [
    { is: '1 to 65,536 hours, always a power of two', so: 'So every part can be halved until single hours are left. The notebook has 131,072 places at most.', met: ({ takings }) => takings.length === 65536 },
    { is: '0 to 1,000 in each hour', so: 'The largest sum is about 65 million and fits into 32 bits.' },
  ],
  hints: [
    'Write the parts for 4 hours on paper: whole, two halves, four hours. Number them from 1. Which two numbers stand below 1, below 2, below 3?',
    'If you know the sums of both halves of a part, do you still have to look at its hours?',
    'The part at place `i` has its halves at 2 · `i` and 2 · `i` + 1, so both stand further back. In which direction do you have to fill the notebook?',
  ],
  asks: {
    views: VIEWS,
    *steps({ takings }) {
      const n = takings.length, tree = [0, 34, 18, 16, 8, 10, 6, 10, ...takings], known = (from) => tree.map((x, p) => (p === 0 ? 0 : p >= from ? x : null)), only = (places) => tree.map((x, p) => (p === 0 || places.includes(p) ? x : null))
      const draw = (say, t, tone) => ({ say, parts: bars(n, t, Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.filter((p) => p)]))), book: notebook(t, tone) })
      yield draw('Eight hours, each with its takings. They stand in the last eight places of the notebook, 8 to 15.', known(8), { now: range(8, 16) })
      yield draw('Each longer bar stands for the sum of the hours below it. The one at the top is the whole day, 34. It belongs to place 1.', only([1, ...range(8, 16)]), { good: [1] })
      yield draw('Places 2 and 3 are the halves: hours 0 to 3 have 18, hours 4 to 7 have 16.', only([1, 2, 3, ...range(8, 16)]), { now: [2, 3] })
      yield draw('Places 4 to 7 are the quarters, two hours each. So the notebook goes level by level, from left to right.', tree, { now: [4, 5, 6, 7] })
      yield draw('What for? Hours 2 to 7 are asked, and two sums are enough: 10 at place 5 and 16 at place 3.', tree, { good: [5, 3] })
      yield draw('Place 0 stays 0. It is left free so that the halves of place i are always at 2 · i and 2 · i + 1. Return the whole notebook.', tree, { now: [0], good: range(1, 16) })
    },
  },
  cases: [
    { name: 'A single hour', in: { takings: [7] } },
    { name: 'Nothing was sold', in: { takings: [0, 0, 0, 0] } },
    { name: 'All hours equal', in: { takings: [1, 1, 1, 1, 1, 1, 1, 1] } },
    { name: 'Only the first hour', in: { takings: [9, 0, 0, 0, 0, 0, 0, 0] } },
    { name: 'Only the last hour', in: { takings: [0, 0, 0, 0, 0, 0, 0, 9] } },
    { name: 'Growing takings', in: { takings: range(1, 17) } },
    { name: 'Largest takings', in: { takings: range(0, 64).map(() => 1000) } },
  ],
  large: [1024, 65536],
  random(r, size) {
    const n = size === undefined ? r.pick([1, 2, 4, 4, 8, 8]) : powerBelow(size)
    return { takings: r.list(n, () => r.int(0, size === undefined ? 20 : 1000)) }
  },
  worst: (size) => ({ takings: range(0, powerBelow(size)).map((i) => (i * 37) % 1001) }),

  approaches: [
    {
      id: 'add-up-every-part',
      name: 'Add up every part anew',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'On every level the parts together have all n hours, so n numbers are added. There are log₂ n + 1 levels, 17 of them for 65,536 hours.',
      idea: [
        'Go through the notebook from place 1 on. First comes one part with all hours, then two parts with half of them, then four with a quarter.',
        'For each part go to the takings and add up its hours. On each new level the parts are half as long.',
      ],
      right: 'This does word for word what the notebook is meant to be: every place gets the sum of exactly its hours. Within a level the parts follow each other from left to right, the next one begins where the last one ended.',
      use: 'To check another solution. It is not even slow, but it adds the same hours again on each level.',
      views: { ...VIEWS, takings: { type: 'row', label: 'takings of each hour' } },
      *steps({ takings }) {
        const n = takings.length, tree = [0, ...range(1, 2 * n).map(() => null)]
        const draw = (at, say, tone = {}, vars = {}, marked = {}) => ({ at, say, vars, takings: { cells: takings, tone: marked }, parts: bars(n, tree, tone), book: notebook(tree, tone) })
        yield draw('begin', `Each bar is one part of the day and gets the sum of its hours. ${n === 1 ? 'Here there is only one.' : 'Begin with the longest, the whole day, at place 1.'}`)
        for (let place = 1; place < 2 * n; place++) {
          const { start, size, level } = part(place, n), own = takings.slice(start, start + size)
          tree[place] = sum(own)
          yield draw(['part', 'add'], `Place ${place}: ${size === n && n > 1 ? 'the whole day' : hours(start, size)}. ${size > 1 ? `${own.join(' + ')} = ${tree[place]}.` : `A single hour, so copy the ${tree[place]}.`}${place === 2 ** level && place > 1 && size > 1 ? ` From here on the parts have ${size} hours.` : ''}`, { now: [place] }, { place, start, size }, { pair: range(start, start + size) })
        }
        yield draw('end', `The notebook is full. ${n > 1 ? `Every hour was added ${Math.log2(n) + 1} times, once on each level.` : ''}`.trim(), { good: range(1, 2 * n) })
        return tree
      },
      code: {
        python: `
def fill_notebook(takings):
    n = len(takings)
    book, place, size = [0] * (2 * n), 1, n       #@ begin
    while size >= 1:
        for start in range(0, n, size):           #@ part
            book[place] = sum(takings[i] for i in range(start, start + size))   #@ add
            place += 1
        size //= 2
    return book                                   #@ end
`,
        js: `
function fillNotebook(takings) {
  const n = takings.length, book = Array(2 * n).fill(0);   //@ begin
  let place = 1;
  for (let size = n; size >= 1; size /= 2) {
    for (let start = 0; start < n; start += size) {   //@ part
      for (let i = start; i < start + size; i++) {
        book[place] += takings[i];                //@ add
      }
      place++;
    }
  }
  return book;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] fillNotebook(int[] takings) {
    int n = takings.length, place = 1;
    int[] book = new int[2 * n];                  //@ begin
    for (int size = n; size >= 1; size /= 2) {
      for (int start = 0; start < n; start += size) {   //@ part
        for (int i = start; i < start + size; i++) {
          book[place] += takings[i];              //@ add
        }
        place++;
      }
    }
    return book;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> fillNotebook(const vector<int>& takings) {
  int n = takings.size(), place = 1;
  vector<int> book(2 * n);                        //@ begin
  for (int size = n; size >= 1; size /= 2) {
    for (int start = 0; start < n; start += size) {   //@ part
      for (int i = start; i < start + size; i++) {
        book[place] += takings[i];                //@ add
      }
      place++;
    }
  }
  return book;                                    //@ end
}
`,
      },
    },
    {
      id: 'ask-both-halves-first',
      name: 'Ask both halves first',
      time: 'O(n)', space: 'O(log n)',
      cost: 'Each of the 2n − 1 parts is asked once and does at most one addition. At any time only one question per level is open, 17 at most.',
      idea: [
        'The sum of a part is the sum of its left half plus that of its right half. So a part does not look at the hours, it asks its two halves.',
        'A half does the same, and so on, until a part is a single hour. That one knows its answer at once.',
        'On the way back every part adds two numbers and writes the result at its place.',
      ],
      right: 'Each hour of a part lies in exactly one of its halves, so nothing is missing and nothing counts twice. The parts get shorter with each question, and single hours are copied. So all sums further down are right before a part adds its two.',
      use: 'When the parts are not all halved evenly. Then hand on the first and the last hour of each part as well, stop when they are equal, and give the notebook 4 · n places. It also helps when more than a sum has to be prepared.',
      views: VIEWS,
      *steps({ takings }) {
        const n = takings.length, tree = [0, ...range(1, 2 * n).map(() => null)], open = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, parts: bars(n, tree, { kept: [...open], ...tone }), book: notebook(tree, tone) })
        function* fill(place) {
          const { start, size } = part(place, n), name = size === n && n > 1 ? 'the whole day' : hours(start, size)
          if (place >= n) {
            tree[place] = takings[start]
            yield draw('hour', `Place ${place} is a single hour, ${start}. Its sum is the ${tree[place]} taken there.`, { now: [place] }, { place })
            return
          }
          yield draw('ask', `Place ${place} stands for ${name}. Its sum is that of its two halves, ${2 * place} and ${2 * place + 1}. Ask ${2 * place} first.`, { now: [place], pair: [2 * place, 2 * place + 1] }, { place })
          open.push(place)
          yield* fill(2 * place)
          yield* fill(2 * place + 1)
          open.pop()
          tree[place] = tree[2 * place] + tree[2 * place + 1]
          yield draw('join', `Both halves have answered: ${tree[2 * place]} + ${tree[2 * place + 1]} = ${tree[place]}. Write it at place ${place}.${size === 2 ? '' : ' No hour has to be looked at again.'}`, { good: [place], pair: [2 * place, 2 * place + 1] }, { place })
        }
        yield* fill(1)
        yield draw('end', `The question to place 1 is answered, and on the way every other place got its sum.`, { good: range(1, 2 * n) })
        return tree
      },
      code: {
        python: `
def fill_notebook(takings):
    n = len(takings)
    book = [0] * (2 * n)

    def fill(place):
        if place >= n:
            book[place] = takings[place - n]      #@ hour
            return
        fill(2 * place)                           #@ ask
        fill(2 * place + 1)                       #@ ask
        book[place] = book[2 * place] + book[2 * place + 1]   #@ join

    fill(1)
    return book                                   #@ end
`,
        js: `
function fillNotebook(takings) {
  const n = takings.length, book = Array(2 * n).fill(0);

  function fill(place) {
    if (place >= n) {
      book[place] = takings[place - n];           //@ hour
      return;
    }
    fill(2 * place);                              //@ ask
    fill(2 * place + 1);                          //@ ask
    book[place] = book[2 * place] + book[2 * place + 1];   //@ join
  }

  fill(1);
  return book;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] fillNotebook(int[] takings) {
    int[] book = new int[2 * takings.length];
    fill(1, takings, book);
    return book;                                  //@ end
  }

  static void fill(int place, int[] takings, int[] book) {
    if (place >= takings.length) {
      book[place] = takings[place - takings.length];   //@ hour
      return;
    }
    fill(2 * place, takings, book);               //@ ask
    fill(2 * place + 1, takings, book);           //@ ask
    book[place] = book[2 * place] + book[2 * place + 1];   //@ join
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void fillPart(int place, const vector<int>& takings, vector<int>& book) {
  int n = takings.size();
  if (place >= n) {
    book[place] = takings[place - n];             //@ hour
    return;
  }
  fillPart(2 * place, takings, book);             //@ ask
  fillPart(2 * place + 1, takings, book);         //@ ask
  book[place] = book[2 * place] + book[2 * place + 1];   //@ join
}

vector<int> fillNotebook(const vector<int>& takings) {
  vector<int> book(2 * takings.size());
  fillPart(1, takings, book);
  return book;                                    //@ end
}
`,
      },
    },
    {
      id: 'fill-it-from-the-back',
      name: 'Fill the notebook from the back',
      time: 'O(n)', space: 'O(1)',
      cost: 'n hours are copied, then n − 1 additions follow. Apart from the notebook itself nothing is stored.',
      idea: [
        'Copy the takings into the last n places. These are the single hours.',
        'Now go backwards from place n − 1 to place 1. The halves of place `i` are at 2 · `i` and 2 · `i` + 1, so they stand further back and are finished already. Add these two.',
      ],
      right: 'On each level there are twice as many parts as on the one above. If a part has i − 1 parts before it, counted from place 1, then 2 · (i − 1) halves stand before its own ones, so these are at 2 · i and 2 · i + 1. Both are larger than i. Going backwards, they always have their final sums when place i needs them.',
      use: 'The usual way to begin with a segment tree. Instead of adding you can also take the smaller or the larger of two numbers, then the notebook answers other questions.',
      views: VIEWS,
      *steps({ takings }) {
        const n = takings.length, tree = [0, ...range(1, 2 * n).map(() => null)]
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, parts: bars(n, tree, tone), book: notebook(tree, tone) })
        yield draw('begin', 'Each bar is the sum of the hours below it. A bar can be filled as soon as its two halves are known. So begin with the shortest.')
        takings.forEach((x, i) => { tree[n + i] = x })
        yield draw('copy', `The shortest are the single hours. They belong into the last ${n === 1 ? 'place' : `${n} places`}, so copy the takings to ${n === 1 ? 'place 1' : `${n} to ${2 * n - 1}`}.`, { now: range(n, 2 * n) })
        for (let i = n - 1; i > 0; i--) {
          const { start, size } = part(i, n)
          tree[i] = tree[2 * i] + tree[2 * i + 1]
          yield draw('join', `Place ${i} stands for ${size === n ? 'the whole day' : hours(start, size)}. Its halves are at ${2 * i} and ${2 * i + 1}: ${tree[2 * i]} + ${tree[2 * i + 1]} = ${tree[i]}.`, { now: [i], pair: [2 * i, 2 * i + 1] }, { i })
        }
        yield draw('end', n === 1 ? 'The single hour is the whole day already.' : `Place 1 is reached, everything is filled. It took ${n - 1} additions, one for each part that has halves.`, { good: range(1, 2 * n) })
        return tree
      },
      code: {
        python: `
def fill_notebook(takings):
    n = len(takings)
    book = [0] * (2 * n)                          #@ begin
    book[n:] = takings                            #@ copy
    for i in range(n - 1, 0, -1):
        book[i] = book[2 * i] + book[2 * i + 1]   #@ join
    return book                                   #@ end
`,
        js: `
function fillNotebook(takings) {
  const n = takings.length, book = Array(2 * n).fill(0);   //@ begin
  for (let i = 0; i < n; i++) book[n + i] = takings[i];    //@ copy
  for (let i = n - 1; i > 0; i--) {
    book[i] = book[2 * i] + book[2 * i + 1];      //@ join
  }
  return book;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] fillNotebook(int[] takings) {
    int n = takings.length;
    int[] book = new int[2 * n];                  //@ begin
    for (int i = 0; i < n; i++) book[n + i] = takings[i];   //@ copy
    for (int i = n - 1; i > 0; i--) {
      book[i] = book[2 * i] + book[2 * i + 1];    //@ join
    }
    return book;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> fillNotebook(const vector<int>& takings) {
  int n = takings.size();
  vector<int> book(2 * n);                        //@ begin
  for (int i = 0; i < n; i++) book[n + i] = takings[i];   //@ copy
  for (int i = n - 1; i > 0; i--) {
    book[i] = book[2 * i] + book[2 * i + 1];      //@ join
  }
  return book;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills the notebook from the front',
      js: `
function fillNotebook(takings) {
  const n = takings.length, book = Array(2 * n).fill(0);
  for (let i = 0; i < n; i++) book[n + i] = takings[i];
  for (let i = 1; i < n; i++) book[i] = book[2 * i] + book[2 * i + 1];
  return book;
}
`,
    },
    {
      name: 'Puts the whole day at place 0',
      js: `
function fillNotebook(takings) {
  const n = takings.length, book = Array(2 * n).fill(0);
  for (let i = 0; i < n; i++) book[n - 1 + i] = takings[i];
  for (let i = n - 2; i >= 0; i--) book[i] = book[2 * i + 1] + book[2 * i + 2];
  return book;
}
`,
    },
    {
      name: 'Writes the short parts first',
      js: `
function fillNotebook(takings) {
  const book = [0];
  let level = [...takings];
  while (level.length > 1) {
    book.push(...level);
    level = level.filter((x, i) => i % 2 === 0).map((x, i) => x + level[2 * i + 1]);
  }
  book.push(...level);
  return book;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going through it from the front', text: 'Place 1 needs places 2 and 3, and these need places further back. From the front you add numbers that are not there yet. Go backwards.', wrong: 'Fills the notebook from the front', shows: { takings: [1, 2, 3, 4] } },
    { title: 'Beginning at place 0', text: 'That works too, but then the halves are at 2 · i + 1 and 2 · i + 2. Both kinds are in use, so check which one is asked for. Here place 0 stays free.', wrong: 'Puts the whole day at place 0', shows: { takings: [3, 4] } },
    { title: 'Turning the levels around', text: 'The sums are all right but at the wrong places: single hours belong to the end and the whole day to place 1. Otherwise no part finds its halves.', wrong: 'Writes the short parts first', shows: { takings: [3, 4] } },
    { title: 'A length that is no power of two', text: 'With 6 hours the halves have 3, and those cannot be halved evenly. Fill the list up with zeros to the next power of two, here to 8. This at most doubles the length.' },
  ],
  questions: [
    { q: 'What does one node of a segment tree stand for?', a: 'For a stretch of the list, together with something that was worked out for it, such as its sum. The node below on the left stands for the first half of this stretch, the one on the right for the second half.' },
    { q: 'Why not store all possible sums?', a: 'For 65,536 hours there are about two billion pairs of first and last hour. The segment tree stores only 131,071 sums, and every question can be put together from at most two of them on each level.' },
    { q: 'How do I get from a part to the one above it?', a: 'Halve its place and leave out the rest: from 13 to 6, from 6 to 3, from 3 to 1. If an hour changes, only the sums on this way have to be corrected.' },
    { q: 'Why does the second way add up to only O(n)?', a: 'There are n single hours, n / 2 pairs, n / 4 quarters and so on. Together that is less than 2 · n parts, and each does at most one addition. Adding up every part anew looks at all n hours on each level instead.' },
    { q: 'Would sums from the beginning do as well?', a: 'If the takings never change, yes: then two sums from the beginning and one subtraction answer each question. A segment tree is worth it when numbers change in between, or for the smallest value, where nothing can be subtracted.' },
  ],
  related: ['parts-of-a-segment-tree-for-a-range', 'range-sums-while-values-change', 'smallest-value-in-a-range-with-changes'],
}
