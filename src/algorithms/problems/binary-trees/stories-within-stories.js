const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one, more = `${one}s`) => `${n === 0 ? 'no' : n} ${n === 1 ? one : more}`

// Where each story ends, and the story around it in the first edition (-1 for none). Null when the brackets do not fit.
function readRow(row) {
  const end = [], outer = [], begun = []
  for (let i = 0; i < row.length; i++) {
    if (row[i] === '(') { outer[i] = begun.length ? begun.at(-1) : -1; begun.push(i) } else { if (!begun.length) return null; end[begun.pop()] = i }
  }
  return begun.length ? null : { end, outer, stories: range(0, row.length).filter((i) => row[i] === '(') }
}
const deepest = (row) => { let now = 0, most = 0; for (const c of row) { now += c === '(' ? 1 : -1; if (now > most) most = now } return most }
/** Calls that fit: a story that is struck out comes back, any other is struck out or asked about. `pick` chooses the story. */
function played(r, row, many, pick, strikes = 0.35, asks = ['around', 'depth', 'holds']) {
  const { stories } = readRow(row), gone = new Set()
  return range(0, many).map((i) => {
    const s = stories[pick(stories.length, i)]
    if (gone.delete(s)) return ['restore', s]
    if (r.chance(typeof strikes === 'function' ? strikes(i) : strikes)) { gone.add(s); return ['strike', s] }
    return [asks[i % asks.length], s]
  })
}
/** A row by chance with n stories. */
function told(r, n, keep = 0.5) {
  let row = '', open = 0, left = n
  const parts = []
  while (left || open) { if (left && (!open || r.chance(keep))) { parts.push('('); left--; open++ } else { parts.push(')'); open-- } }
  row = parts.join('')
  return row
}
const chain = (h) => '('.repeat(h) + ')'.repeat(h)
const asked = (n) => Math.max(1, (3 * n) >> 3)

// The stories as they stand now, for the drawings: bars over the places of the row, one line for each depth.
function shelf({ end, outer, stories }, gone) {
  const here = stories.filter((s) => !gone.has(s)), deep = (s) => { let d = 0; for (let b = outer[s]; b >= 0; b = outer[b]) if (!gone.has(b)) d++; return d }
  return { here, bars: here.map((s) => [s, end[s] + 1, String(s)]), row: here.map(deep) }
}

// Going outwards from story to story, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Book {
  constructor(row) {
    this.outer = []; this.end = []; this.there = []; this.row = row;
    const begun = [];
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '(') { this.outer[i] = begun.length ? begun[begun.length - 1] : -1; this.there[i] = 1; begun.push(i); }
      else { this.end[begun.pop()] = i; this.there[i] = 0; }
    }
  }
  strike(s) { this.there[s] = 0; }
  restore(s) { this.there[s] = 1; }
  around(s) {
    let b = this.outer[s];
    while (b >= 0 && !this.there[b]) b = this.outer[b];
    return b;
  }
  depth(s) {
    let sum = 0;
    for (let b = this.outer[s]; b >= 0; b = this.outer[b]) sum += this.there[b];
    return sum;
  }
  holds(s) {
    let sum = 0;
    for (let i = s + 1; i < this.end[s]; i++) sum += this.there[i];
    return sum;
  }
}
`)

export default {
  rank: 12030,
  title: 'Stories within stories',
  known: ['Balanced parentheses tree', 'Range min-max tree'],
  also: ['tree in two bits for each node', 'succinct tree', 'nearest active ancestor', 'enclosing bracket with updates', 'parent in a tree whose nodes come and go'],
  level: 'very hard',
  sections: ['design', 'range-queries'],
  parts: { 'binary-trees': 'flatten-and-rebuild', design: 'undo-and-versions', 'range-queries': 'several-facts' },
  tags: ['tree', 'segment tree', 'stack', 'design'],
  topics: ['trees', 'segment-trees'],
  about: 'People in stories tell stories, and an editor strikes some of them out and lets them back in. In which story is each one told now?',

  task: [
    'In an old book the people in a story tell stories themselves, and so on. `row` is its plan, with two signs for each story: `(` where it begins and `)` where it ends. What stands between the two is told in it. A story is called by the place of its `(` in the row, counted from 0.',
    'Build the class `Book(row)`. `strike(story)` strikes a story out. Only its own two signs vanish: the stories told in it stay and now belong to whatever is around it. `restore(story)` puts the two signs back where they were.',
    '`around(story)` returns the story in which this one is told directly, as the book is now, or `-1` if there is none around it. `depth(story)` returns how many stories are around it, and `holds(story)` how many are told in it, at any depth. These three are only asked about stories that are in the book.',
  ],
  call: {
    kind: 'class',
    name: 'Book',
    takes: {
      row: { type: 'string', label: 'Plan of the book', letters: '()', lettersSay: 'only round brackets', least: 2, upTo: 400000, most: 14 },
      calls: { type: 'calls', label: 'Changes and questions', min: 0, max: 399998, least: 1, upTo: 150000, most: 12 },
    },
    does: { strike: { takes: { story: 'int' } }, restore: { takes: { story: 'int' } }, around: { takes: { story: 'int' }, gives: 'int' }, depth: { takes: { story: 'int' }, gives: 'int' }, holds: { takes: { story: 'int' }, gives: 'int' } },
    valid({ row, calls }) {
      if (!readRow(row)) return 'Every story needs its `(` and behind it its `)`.'
      const gone = new Set()
      for (const [verb, s] of calls) {
        if (row[s] !== '(') return `No story begins at place ${s}.`
        if (verb === 'restore' ? !gone.delete(s) : gone.has(s)) return verb === 'restore' ? `Story ${s} is in the book already.` : `Story ${s} is struck out at that moment.`
        if (verb === 'strike') gone.add(s)
      }
    },
  },
  examples: [
    { in: { row: '((()())(()))', calls: [['around', 8], ['strike', 7], ['around', 8], ['holds', 0], ['strike', 0], ['around', 8], ['depth', 4], ['restore', 7], ['around', 8], ['around', 7]] }, out: [7, null, 0, 4, null, -1, 1, null, 7, -1], why: 'At first 8 is told in 7, and 7 in 0. Without 7 it is told in 0, which then holds 1, 2, 4 and 8. Story 1 ended before 8 began, so it is never around it. Without 0 as well nothing is around 8. When 7 comes back, 8 is told in it again.' },
    { in: { row: '(())(())', calls: [['strike', 4], ['around', 5], ['depth', 5], ['holds', 0], ['around', 0]] }, out: [null, -1, 0, 1, -1], why: 'Story 5 was told in 4. Now nothing is around it, like around story 0. Story 0 still holds story 1.' },
  ],
  limits: [
    { is: '2 to 400,000 signs, so up to 200,000 stories', so: 'A single strike can give 199,999 stories another one around them. Writing that down each time takes too long.', met: ({ row }) => row.length === 400000 },
    { is: '1 to 150,000 calls', so: 'Each call may only look at a small part of the row, a change as well as a question.' },
    { is: 'Up to 200,000 stories, each told in the one before', so: 'Going outwards one story at a time makes 200,000 steps for one call, and recursion that deep breaks in some languages.', met: ({ row }) => deepest(row) === 200000 },
  ],
  hints: [
    'Forget the tree for a moment and look at the row. Story s is there, and you go left from its `(`. Which bracket do you look for, and which ones may you pass?',
    'Cancel every pair that stands within a stretch of the row. What is left over always has the same shape, and two numbers describe it. What is left over of two stretches side by side?',
    'Keep these two numbers for every block of a segment tree. A strike changes two leaves. To find the story around s, go left block by block, and open only the one in which an open bracket is left for you.',
  ],
  asks: {
    views: { stories: { type: 'intervals', label: 'the stories, and below them the row' } },
    *steps({ row }) {
      const plan = readRow(row), gone = new Set(), foot = deepest(row)
      // The bars of the stories, and as the lowest line one bar for each sign.
      const draw = (say, tone = {}) => {
        const { here, bars, row: lines } = shelf(plan, gone), away = [...gone].flatMap((s) => [s, plan.end[s]])
        const at = (list) => list.flatMap((s) => [here.indexOf(s), here.length + s, here.length + plan.end[s]])
        return { say, stories: { bars: [...bars, ...[...row].map((c, i) => [i, i + 1, away.includes(i) ? '-' : c])], row: [...lines, ...[...row].map(() => foot)], tone: { ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, at(list)])), gone: away.map((i) => here.length + i) } } }
      }
      yield draw('Each story reaches from its `(` to its `)`. Six stories, called by the places where they begin.')
      yield draw('Story 8 is told in 7, and 7 in 0. Story 1 ended before, so it is not around 8.', { now: [8], good: [7], bad: [1] })
      gone.add(7)
      yield draw('Story 7 is struck out. Only its two signs vanish. Story 8 stays and is now told in 0.', { now: [8], good: [0] })
      gone.add(0)
      yield draw('Without 0 as well nothing is around 8 any more. The answer is then -1.', { now: [8] })
      gone.delete(7)
      yield draw('Story 7 comes back to its old places. It is around 8 again, and nothing is around 7.', { now: [8], good: [7] })
    },
  },
  hidden: [
    { name: 'A single story', in: { row: '()', calls: [['holds', 0]] }, breaks: 'Counting the story itself. It is the only one in the book, so it holds none.', catches: ['Counts the story itself'] },
    { name: 'Three in a row are gone', in: { row: '((((()))))', calls: [['strike', 3], ['strike', 1], ['strike', 2], ['around', 4], ['depth', 4], ['holds', 0]] }, breaks: 'Skipping just one story that is struck out. Here 3, 2 and 1 are all gone, and 0 is the one around 4.', catches: ['Skips only one story that is gone', 'Looks it up in the first edition', 'Counts those that are gone as well'] },
    { name: 'A finished story before it', in: { row: '(()(()()))', calls: [['around', 3], ['strike', 3], ['around', 6], ['around', 4], ['depth', 6]] }, breaks: 'Taking the nearest `(` on the left. Story 1 stands right before 3, and 4 right before 6, but both had ended.', catches: ['Takes the nearest bracket that opens'] },
    { name: 'The outer one leaves first', in: { row: '((()))()', calls: [['strike', 0], ['strike', 1], ['restore', 0], ['around', 2], ['restore', 1], ['around', 2], ['around', 1]] }, breaks: 'Handing stories over by arrows. When 0 comes back, 1 is away, so the arrow from 2 to 0 was never kept.', catches: ['Gives back only what it held when it left'] },
    { name: 'Everything around it is gone', in: { row: '(((()())()))', calls: [['strike', 1], ['strike', 2], ['strike', 0], ['around', 5], ['depth', 8], ['restore', 2], ['around', 3], ['around', 2], ['around', 8]] }, breaks: 'Answering with a story that is struck out. With 2, 1 and 0 gone, nothing is around 5 any more.', catches: ['Skips only one story that is gone', 'Looks it up in the first edition', 'Gives back only what it held when it left'] },
    { name: 'Told one after the other', in: { row: '()()()()', calls: [['strike', 2], ['around', 4], ['around', 6], ['holds', 4], ['depth', 6]] }, breaks: 'Looking left for any open bracket. All stories before have ended, so nothing is around the later ones.', catches: ['Takes the nearest bracket that opens', 'Counts the story itself'] },
    { name: 'Largest size, by chance', size: 400000, make: 'random', breaks: 'Small mistakes with blocks. Stories of every length are struck out and come back.', catches: ['Skips only one story that is gone', 'Counts those that are gone as well', 'Takes the nearest bracket that opens'] },
    { name: 'Largest size, all in one story', size: 400000, make: (r, n) => { const k = n >> 1, row = `(${'()'.repeat(Math.max(0, k - 2))})()`, last = k - 1; return { row, calls: played(r, row, Math.max(1, n >> 3), (_, i) => (i % 5000 === 0 ? 0 : i % 1000 === 7 ? last : r.int(1, last)), (i) => (i % 5000 ? 0.5 : 0)) } }, breaks: 'Mixing up the stories before and around. Almost 200,000 have ended, and only story 0 is around the next one.', catches: ['Takes the nearest bracket that opens', 'Counts those that are gone as well'] },
    { name: 'Largest size, each in the one before', size: 400000, make: (r, n) => { const h = n >> 1, row = chain(h); return { row, calls: played(r, row, asked(n), () => h - 1 - r.int(0, Math.min(h - 1, 300)), 0.04, ['depth', 'depth', 'around', 'depth']) } }, breaks: 'Going outwards story by story. About 200,000 of them are around the ones that are asked for.', catches: ['outwards'] },
    { name: 'Largest size, the outer ones hold most', size: 400000, make: (r, n) => { const h = n >> 1, row = chain(h); return { row, calls: played(r, row, asked(n), () => r.int(0, Math.min(h - 1, 300)), 0.04, ['holds']) } }, breaks: 'Counting for `holds` story by story. Each of the stories asked about holds almost 200,000 others.', catches: ['outwards'] },
    { name: 'Largest size, a long gap', size: 400000, make: (r, n) => { const h = n >> 1, row = chain(h), many = asked(n), gap = Math.min(h - 1, many >> 1); return { row, calls: range(0, many).map((i) => (i < gap ? ['strike', h - 2 - i] : ['around', i % 50 || gap > h - 2 ? h - 1 : h - 2 - gap])) } }, breaks: 'Skipping one struck story after the other. 75,000 in a row are gone between story 199,999 and the next one.', catches: ['outwards'] },
  ],
  random(r, n) {
    if (n !== undefined) { const row = told(r, Math.max(1, n >> 1)); return { row, calls: played(r, row, asked(n), (many) => r.int(0, many - 1)) } }
    const row = told(r, r.int(1, 7), r.pick([0.5, 0.65, 0.8]))
    return { row, calls: played(r, row, r.int(1, 8), (many) => r.int(0, many - 1), 0.45) }
  },

  approaches: [
    {
      id: 'outwards',
      name: 'Go outwards, past what is struck out',
      time: 'O(n + q · n)', space: 'O(n)', growth: false,
      cost: 'For n signs and q calls. Reading the row takes one step for each sign. But with 200,000 stories around one another a single question goes through all of them, and 150,000 questions can take 30 billion steps.',
      idea: [
        'Read the row once with a stack. When a story begins, the last one on the stack is the one around it in the first edition. When a `)` comes, it ends the last one.',
        'Keep these notes as they are, and only mark which stories are struck out. To answer, go outwards from story to story: the first one that is still in the book is around it now, and the number of those still there is its depth. For `holds`, count the marks between its two signs.',
      ],
      right: 'Striking out and putting back never changes the order of the signs. So the stories that can ever be around s are always the same ones, in the same order. Those that are there now are found by leaving out the others, and the first of them from the inside is the one that directly holds s.',
      use: 'When stories are only a few levels deep. It is short, and a change costs a single step.',
      views: { stories: { type: 'tree', label: 'what is told in what, in the first edition' } },
      *steps({ row, calls }) {
        const { end, outer, stories } = readRow(row), gone = new Set(), kids = stories.map((s) => stories.flatMap((x, i) => (outer[x] === s ? [i] : []))), roots = stories.flatMap((s, i) => (outer[s] < 0 ? [i] : [])), out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, stories: { cells: stories, kids, root: roots, tone: { gone: [...gone].map((s) => stories.indexOf(s)), ...Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((s) => stories.indexOf(s))])) } } })
        yield draw(['begins', 'ends'], `Read the row with a stack. That gives ${some(stories.length, 'story', 'stories')}, each below the one in which it is told.`)
        for (const [verb, s] of calls) {
          if (verb === 'strike') { gone.add(s); out.push(null); yield draw('strike', `\`strike(${s})\`: mark story ${s}. The notes about the others stay as they are.`, { now: [s] }); continue }
          if (verb === 'restore') { gone.delete(s); out.push(null); yield draw('restore', `\`restore(${s})\`: take the mark away again.`, { now: [s] }); continue }
          if (verb === 'holds') {
            const held = stories.filter((x) => x > s && x < end[s] && !gone.has(x))
            out.push(held.length)
            yield draw(['count', 'sum'], `\`holds(${s})\`: between its two signs ${held.length === 1 ? 'begins' : 'begin'} ${some(held.length, 'story', 'stories')}${held.length ? ` still there: ${held.join(', ')}` : ''}.`, { now: [s], good: held })
            continue
          }
          const way = []
          for (let b = outer[s]; b >= 0; b = outer[b]) { way.push(b); if (verb === 'around' && !gone.has(b)) break }
          const left = way.filter((b) => gone.has(b)), there = way.filter((b) => !gone.has(b)), told = left.length ? `, past ${left.join(' and ')}` : ''
          if (verb === 'depth') { out.push(there.length); yield draw(way.length ? ['climb', 'deep'] : 'deep', `\`depth(${s})\`: on the way to the outside ${there.length === 1 ? 'stands' : 'stand'} ${some(there.length, 'story', 'stories')}${there.length ? `: ${there.join(', ')}` : ''}.`, { now: [s], good: there }) } else {
            out.push(there[0] ?? -1)
            yield draw(['first', ...(left.length ? ['skip'] : []), 'answer'], there.length ? `\`around(${s})\`: go outwards${told}. The first one still there is ${there[0]}.` : `\`around(${s})\`: go outwards${told}. Nothing is left, so the answer is -1.`, { now: [s], good: there })
          }
        }
        return out
      },
      code: {
        python: `
class Book:
    def __init__(self, row):
        self.outer, self.end = [-1] * len(row), [0] * len(row)
        self.there = [0] * len(row)
        begun = []
        for place, sign in enumerate(row):
            if sign == "(":
                self.outer[place] = begun[-1] if begun else -1   #@ begins
                self.there[place] = 1                            #@ begins
                begun.append(place)
            else:
                self.end[begun.pop()] = place                    #@ ends

    def strike(self, story):
        self.there[story] = 0                                    #@ strike

    def restore(self, story):
        self.there[story] = 1                                    #@ restore

    def around(self, story):
        story = self.outer[story]                                #@ first
        while story >= 0 and not self.there[story]:
            story = self.outer[story]                            #@ skip
        return story                                             #@ answer

    def depth(self, story):
        deep, story = 0, self.outer[story]
        while story >= 0:
            deep += self.there[story]                            #@ climb
            story = self.outer[story]                            #@ climb
        return deep                                              #@ deep

    def holds(self, story):
        inner = self.there[story + 1:self.end[story]]            #@ count
        return sum(inner)                                        #@ sum
`,
        js: `
class Book {
  constructor(row) {
    this.outer = new Int32Array(row.length).fill(-1);
    this.end = new Int32Array(row.length);
    this.there = new Int32Array(row.length);
    const begun = [];
    for (let place = 0; place < row.length; place++) {
      if (row[place] === '(') {
        this.outer[place] = begun.length ? begun[begun.length - 1] : -1;   //@ begins
        this.there[place] = 1;                                   //@ begins
        begun.push(place);
      } else this.end[begun.pop()] = place;                      //@ ends
    }
  }
  strike(story) {
    this.there[story] = 0;                                       //@ strike
  }
  restore(story) {
    this.there[story] = 1;                                       //@ restore
  }
  around(story) {
    story = this.outer[story];                                   //@ first
    while (story >= 0 && !this.there[story]) {
      story = this.outer[story];                                 //@ skip
    }
    return story;                                                //@ answer
  }
  depth(story) {
    let deep = 0;
    for (story = this.outer[story]; story >= 0; story = this.outer[story]) {
      deep += this.there[story];                                 //@ climb
    }
    return deep;                                                 //@ deep
  }
  holds(story) {
    let sum = 0;
    for (let i = story + 1; i < this.end[story]; i++) sum += this.there[i];   //@ count
    return sum;                                                  //@ sum
  }
}
`,
        java: `
import java.util.*;

class Book {
  private final int[] outer, end, there;

  Book(String row) {
    int n = row.length(), size = 0;
    outer = new int[n];
    end = new int[n];
    there = new int[n];
    int[] begun = new int[n];
    for (int place = 0; place < n; place++) {
      if (row.charAt(place) == '(') {
        outer[place] = size > 0 ? begun[size - 1] : -1;          //@ begins
        there[place] = 1;                                        //@ begins
        begun[size++] = place;
      } else {
        end[begun[--size]] = place;                              //@ ends
      }
    }
  }

  void strike(int story) {
    there[story] = 0;                                            //@ strike
  }

  void restore(int story) {
    there[story] = 1;                                            //@ restore
  }

  int around(int story) {
    story = outer[story];                                        //@ first
    while (story >= 0 && there[story] == 0) {
      story = outer[story];                                      //@ skip
    }
    return story;                                                //@ answer
  }

  int depth(int story) {
    int deep = 0;
    for (story = outer[story]; story >= 0; story = outer[story]) {
      deep += there[story];                                      //@ climb
    }
    return deep;                                                 //@ deep
  }

  int holds(int story) {
    int sum = 0;
    for (int i = story + 1; i < end[story]; i++) sum += there[i];   //@ count
    return sum;                                                  //@ sum
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Book {
  vector<int> outer, end, there;

 public:
  Book(const string& row) : outer(row.size(), -1), end(row.size()), there(row.size()) {
    vector<int> begun;
    for (int place = 0; place < (int)row.size(); place++) {
      if (row[place] == '(') {
        outer[place] = begun.empty() ? -1 : begun.back();        //@ begins
        there[place] = 1;                                        //@ begins
        begun.push_back(place);
      } else {
        end[begun.back()] = place;                               //@ ends
        begun.pop_back();
      }
    }
  }

  void strike(int story) {
    there[story] = 0;                                            //@ strike
  }

  void restore(int story) {
    there[story] = 1;                                            //@ restore
  }

  int around(int story) {
    story = outer[story];                                        //@ first
    while (story >= 0 && !there[story]) {
      story = outer[story];                                      //@ skip
    }
    return story;                                                //@ answer
  }

  int depth(int story) {
    int deep = 0;
    for (story = outer[story]; story >= 0; story = outer[story]) {
      deep += there[story];                                      //@ climb
    }
    return deep;                                                 //@ deep
  }

  int holds(int story) {
    int sum = 0;
    for (int i = story + 1; i < end[story]; i++) sum += there[i];   //@ count
    return sum;                                                  //@ sum
  }
};
`,
      },
    },
    {
      id: 'blocks-without-pairs',
      name: 'Blocks of the row, with all pairs cancelled',
      time: 'O(n + q · log n)', space: 'O(n)', growth: false,
      cost: 'For n signs and q calls. The segment tree over 400,000 signs has 19 levels above its leaves. A change mends 38 blocks, and a question looks at one block per level on the way up and one on the way down.',
      idea: [
        'The story around s is the nearest `(` on its left whose `)` has not come yet. So go left and count the `)` that still wait for a partner. An open bracket met while none waits is the answer.',
        'That works with whole blocks too. Cancel all pairs inside a block: what is left is some `)` and behind them some `(`, for instance `))(`. Two numbers say it all. When two blocks are put side by side, the `(` left over on the left cancel with the `)` left over on the right, and what remains has the same shape again.',
        'A segment tree keeps these numbers for its blocks. Going left from s, pass every block whose open brackets are all used up by the waiting `)`. The first block with one more holds the answer, and the way down to it asks the right half first. Depth and number of stories are plain sums over the same blocks.',
      ],
      right: 'A pair inside a block can neither be around s nor change what waits, because both its signs are passed together. So nothing is lost by cancelling it. Of the remaining signs the `(` stand on the right and are met first: as many of them as there are waiting `)` find their partner, and one more would be a story that begins before s and ends after it. The last such one on the way is the innermost, since everything between it and s is closed. A change touches only the two signs of a story, hence only the blocks above these two leaves.',
      use: 'When nodes of a deep tree come and go and somebody asks for the nearest one above. Lists of parents go out of date with each change, the order of the brackets never does.',
      views: { blocks: { type: 'intervals', label: 'what is left of each block' } },
      *steps({ row, calls }) {
        const n = row.length, { end } = readRow(row), out = []
        let width = 1
        while (width < n) width *= 2
        const open = Array(2 * width).fill(0), shut = Array(2 * width).fill(0), signs = Array(2 * width).fill(0)
        const join = (x) => { const pairs = Math.min(open[2 * x], shut[2 * x + 1]); open[x] = open[2 * x] - pairs + open[2 * x + 1]; shut[x] = shut[2 * x] + shut[2 * x + 1] - pairs; signs[x] = signs[2 * x] + signs[2 * x + 1] }
        for (let i = 0; i < n; i++) { const x = width + i; signs[x] = 1; if (row[i] === '(') open[x] = 1; else shut[x] = 1 }
        for (let x = width - 1; x > 0; x--) join(x)
        const first = (x) => { while (x < width) x *= 2; return x - width }, lengthOf = (x) => { let k = 1; while (x < width) { x *= 2; k *= 2 } return k }, level = (x) => Math.floor(Math.log2(x))
        const shown = range(1, 2 * width).filter((x) => first(x) < n), left = (x) => ')'.repeat(shut[x]) + '('.repeat(open[x]) || '-'
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, blocks: { bars: shown.map((x) => [first(x), Math.min(n, first(x) + lengthOf(x)), left(x)]), row: shown.map(level), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((x) => shown.indexOf(x)).filter((i) => i >= 0)])) } })
        const above = (x) => { const way = []; while (x > 1) { x >>= 1; way.push(x) } return way }
        const besides = (x) => { const list = []; while (x > 1) { if (x % 2) list.push(x - 1); x >>= 1 } return list }
        const sum = (list, x) => besides(x).reduce((t, y) => t + list[y], 0)
        yield draw('leaves', `The signs are the leaves, at the bottom. Each of the ${n} starts as a block of its own.`, { now: range(0, n).map((i) => width + i) })
        yield draw('pairs', `Two blocks side by side make one above them. Pairs cancel, and only what has no partner is left. All pairs are gone at the top.`, { now: [1], pair: [2, 3] })
        for (const [verb, s] of calls) {
          const x = width + s, y = width + end[s]
          if (verb === 'strike' || verb === 'restore') {
            const there = verb === 'strike' ? 0 : 1
            open[x] = signs[x] = shut[y] = signs[y] = there
            for (const z of [...above(x), ...above(y)].sort((a, b) => b - a)) join(z)
            out.push(null)
            yield draw(['begin', 'end', 'mend'], `\`${verb}(${s})\`: ${there ? 'the signs come back' : 'the signs go'} at the places ${s} and ${end[s]}. Only the blocks above these two are joined again.`, { now: [x, y], pair: [...above(x), ...above(y)] })
            continue
          }
          if (verb === 'depth') {
            const list = besides(x), deep = sum(open, x) - sum(shut, x)
            out.push(deep)
            yield draw('deep', list.length ? `\`depth(${s})\`: in the blocks left of it, ${sum(open, x)} open minus ${sum(shut, x)} closed leaves ${deep}. So many stories are around ${s}.` : `\`depth(${s})\`: no block stands left of it, so nothing is around it.`, { now: [x], pair: list })
            continue
          }
          if (verb === 'holds') {
            const inner = sum(signs, y) - sum(signs, x) - 1
            out.push(inner / 2)
            yield draw('half', `\`holds(${s})\`: between its two signs there are ${inner} others. Two belong to each story, so it holds ${inner / 2}.`, { now: [x, y], good: range(x + 1, y).filter((z) => signs[z]) })
            continue
          }
          let wait = 0, z = x, found = 0
          const passed = []
          while (z > 1 && !found) {
            if (z % 2) { if (open[z - 1] > wait) found = z - 1; else { wait += shut[z - 1] - open[z - 1]; passed.push(z - 1) } }
            z >>= 1
          }
          const waits = wait ? `${wait} \`)\` ${wait === 1 ? 'waits' : 'wait'}` : 'no `)` waits', names = passed.map((p) => `\`${left(p)}\``).filter((t, i, list) => list.indexOf(t) === i)
          if (passed.length) yield draw('pass', `\`around(${s})\`: go left past ${names.join(', ')}. No \`(\` there is still open. Now ${waits} for a partner.`, { now: [x], kept: passed })
          if (!found) { out.push(-1); yield draw('none', `${passed.length ? '' : `\`around(${s})\`: nothing stands left of it. `}The row ends here and no bracket was left open. The answer is -1.`, { now: [x], kept: passed }); continue }
          const block = found, over = open[found], marks = []
          while (found < width) { if (open[2 * found + 1] > wait) { found = 2 * found + 1; marks.push('right') } else { wait += shut[2 * found + 1] - open[2 * found + 1]; found *= 2; marks.push('left') } }
          out.push(found - width)
          yield draw(['look', ...new Set(marks), 'found'], `${passed.length ? '' : `\`around(${s})\`: go left. `}The next block has ${over} \`(\` left over, and ${waits}. So one is still open. ${block < width ? 'Going down, the right half first, leads to' : 'It is at'} place ${found - width}.`, { now: [x], kept: passed, pair: [block], good: [found] })
        }
        return out
      },
      code: {
        python: `
class Book:
    def __init__(self, row):
        width = 1
        while width < len(row):
            width *= 2
        self.width, self.end = width, [0] * len(row)
        self.open, self.shut = [0] * (2 * width), [0] * (2 * width)
        self.signs = [0] * width + [1] * len(row) + [0] * (width - len(row))
        begun = []
        for place, sign in enumerate(row):
            if sign == "(":
                self.open[width + place] = 1                     #@ leaves
                begun.append(place)
            else:
                self.shut[width + place] = 1                     #@ leaves
                self.end[begun.pop()] = place
        for x in range(width - 1, 0, -1):
            self.join(x)

    def join(self, x):
        opened, closed, left, right = self.open, self.shut, 2 * x, 2 * x + 1
        pairs = min(opened[left], closed[right])                 #@ pairs
        opened[x] = opened[left] - pairs + opened[right]         #@ pairs
        closed[x] = closed[left] + closed[right] - pairs         #@ pairs
        self.signs[x] = self.signs[left] + self.signs[right]

    def put(self, leaf, signs, there):
        signs[leaf] = self.signs[leaf] = there
        while leaf > 1:
            leaf //= 2
            self.join(leaf)                                      #@ mend

    def strike(self, story, there=0):
        self.put(self.width + story, self.open, there)           #@ begin
        self.put(self.width + self.end[story], self.shut, there)  #@ end

    def restore(self, story):
        self.strike(story, 1)

    def before(self, numbers, place):
        x, total = self.width + place, 0
        while x > 1:
            if x % 2:
                total += numbers[x - 1]
            x //= 2
        return total

    def depth(self, story):
        return self.before(self.open, story) - self.before(self.shut, story)  #@ deep

    def holds(self, story):
        end = self.before(self.signs, self.end[story])
        return (end - self.before(self.signs, story)) // 2       #@ half

    def around(self, story):
        x, wait = self.width + story, 0
        while x > 1:
            if x % 2:
                if self.open[x - 1] > wait:                      #@ look
                    return self.down(x - 1, wait)
                wait += self.shut[x - 1] - self.open[x - 1]      #@ pass
            x //= 2
        return -1                                                #@ none

    def down(self, x, wait):
        while x < self.width:
            x = 2 * x + 1
            if self.open[x] <= wait:                             #@ right
                wait += self.shut[x] - self.open[x]              #@ left
                x -= 1                                           #@ left
        return x - self.width                                    #@ found
`,
        js: `
class Book {
  constructor(row) {
    let width = 1;
    while (width < row.length) width *= 2;
    this.width = width;
    this.end = [];
    this.open = new Int32Array(2 * width);
    this.shut = new Int32Array(2 * width);
    this.signs = new Int32Array(2 * width);
    const begun = [];
    for (let place = 0; place < row.length; place++) {
      const begins = row[place] === '(';
      (begins ? this.open : this.shut)[width + place] = 1;       //@ leaves
      this.signs[width + place] = 1;
      if (begins) begun.push(place);
      else this.end[begun.pop()] = place;
    }
    for (let x = width - 1; x > 0; x--) this.join(x);
  }
  join(x) {
    const { open, shut, signs } = this, left = 2 * x, right = left + 1;
    const pairs = Math.min(open[left], shut[right]);             //@ pairs
    open[x] = open[left] - pairs + open[right];                  //@ pairs
    shut[x] = shut[left] + shut[right] - pairs;                  //@ pairs
    signs[x] = signs[left] + signs[right];
  }
  put(leaf, list, there) {
    list[leaf] = this.signs[leaf] = there;
    for (let x = leaf >> 1; x > 0; x >>= 1) this.join(x);        //@ mend
  }
  strike(story, there = 0) {
    this.put(this.width + story, this.open, there);              //@ begin
    this.put(this.width + this.end[story], this.shut, there);    //@ end
  }
  restore(story) {
    this.strike(story, 1);
  }
  before(list, place) {
    let total = 0;
    for (let x = this.width + place; x > 1; x >>= 1) if (x & 1) total += list[x - 1];
    return total;
  }
  depth(story) {
    return this.before(this.open, story) - this.before(this.shut, story);   //@ deep
  }
  holds(story) {
    const end = this.before(this.signs, this.end[story]);
    return (end - this.before(this.signs, story)) >> 1;          //@ half
  }
  around(story) {
    const { open, shut, width } = this;
    let wait = 0;
    for (let x = width + story; x > 1; x >>= 1) {
      if (!(x & 1)) continue;
      if (open[x - 1] > wait) return this.down(x - 1, wait);     //@ look
      wait += shut[x - 1] - open[x - 1];                         //@ pass
    }
    return -1;                                                   //@ none
  }
  down(x, wait) {
    while (x < this.width) {
      x = 2 * x + 1;
      if (this.open[x] > wait) continue;                         //@ right
      wait += this.shut[x] - this.open[x];                       //@ left
      x--;                                                       //@ left
    }
    return x - this.width;                                       //@ found
  }
}
`,
        java: `
class Book {
  private final int[] end, open, shut, signs;
  private int width = 1;

  Book(String row) {
    int n = row.length(), size = 0;
    while (width < n) width *= 2;
    end = new int[n];
    open = new int[2 * width];
    shut = new int[2 * width];
    signs = new int[2 * width];
    int[] begun = new int[n];
    for (int place = 0; place < n; place++) {
      boolean begins = row.charAt(place) == '(';
      (begins ? open : shut)[width + place] = 1;                 //@ leaves
      signs[width + place] = 1;
      if (begins) begun[size++] = place;
      else end[begun[--size]] = place;
    }
    for (int x = width - 1; x > 0; x--) join(x);
  }

  private void join(int x) {
    int left = 2 * x, right = left + 1;
    int pairs = Math.min(open[left], shut[right]);               //@ pairs
    open[x] = open[left] - pairs + open[right];                  //@ pairs
    shut[x] = shut[left] + shut[right] - pairs;                  //@ pairs
    signs[x] = signs[left] + signs[right];
  }

  private void put(int leaf, int[] list, int there) {
    list[leaf] = signs[leaf] = there;
    for (int x = leaf / 2; x > 0; x /= 2) join(x);               //@ mend
  }

  private void change(int story, int there) {
    put(width + story, open, there);                             //@ begin
    put(width + end[story], shut, there);                        //@ end
  }

  void strike(int story) {
    change(story, 0);
  }

  void restore(int story) {
    change(story, 1);
  }

  private int before(int[] list, int place) {
    int total = 0;
    for (int x = width + place; x > 1; x /= 2) if (x % 2 == 1) total += list[x - 1];
    return total;
  }

  int depth(int story) {
    return before(open, story) - before(shut, story);            //@ deep
  }

  int holds(int story) {
    return (before(signs, end[story]) - before(signs, story)) / 2;   //@ half
  }

  int around(int story) {
    int wait = 0;
    for (int x = width + story; x > 1; x /= 2) {
      if (x % 2 == 0) continue;
      if (open[x - 1] > wait) return down(x - 1, wait);          //@ look
      wait += shut[x - 1] - open[x - 1];                         //@ pass
    }
    return -1;                                                   //@ none
  }

  private int down(int x, int wait) {
    while (x < width) {
      x = 2 * x + 1;
      if (open[x] > wait) continue;                              //@ right
      wait += shut[x] - open[x];                                 //@ left
      x--;                                                       //@ left
    }
    return x - width;                                            //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

class Book {
  int width = 1;
  vector<int> end, open, shut, signs;

  void join(int x) {
    int left = 2 * x, right = left + 1;
    int pairs = min(open[left], shut[right]);                    //@ pairs
    open[x] = open[left] - pairs + open[right];                  //@ pairs
    shut[x] = shut[left] + shut[right] - pairs;                  //@ pairs
    signs[x] = signs[left] + signs[right];
  }

  void put(int leaf, vector<int>& list, int there) {
    list[leaf] = signs[leaf] = there;
    for (int x = leaf / 2; x > 0; x /= 2) join(x);               //@ mend
  }

  int before(const vector<int>& list, int place) {
    int total = 0;
    for (int x = width + place; x > 1; x /= 2) if (x % 2) total += list[x - 1];
    return total;
  }

  int down(int x, int wait) {
    while (x < width) {
      x = 2 * x + 1;
      if (open[x] > wait) continue;                              //@ right
      wait += shut[x] - open[x];                                 //@ left
      x--;                                                       //@ left
    }
    return x - width;                                            //@ found
  }

 public:
  Book(const string& row) : end(row.size()) {
    while (width < (int)row.size()) width *= 2;
    for (auto list : {&open, &shut, &signs}) list->resize(2 * width);
    vector<int> begun;
    for (int place = 0; place < (int)row.size(); place++) {
      bool begins = row[place] == '(';
      (begins ? open : shut)[width + place] = 1;                 //@ leaves
      signs[width + place] = 1;
      if (begins) begun.push_back(place);
      else { end[begun.back()] = place; begun.pop_back(); }
    }
    for (int x = width - 1; x > 0; x--) join(x);
  }

  void strike(int story, int there = 0) {
    put(width + story, open, there);                             //@ begin
    put(width + end[story], shut, there);                        //@ end
  }

  void restore(int story) { strike(story, 1); }

  int depth(int story) {
    return before(open, story) - before(shut, story);            //@ deep
  }

  int holds(int story) {
    return (before(signs, end[story]) - before(signs, story)) / 2;   //@ half
  }

  int around(int story) {
    int wait = 0;
    for (int x = width + story; x > 1; x /= 2) {
      if (x % 2 == 0) continue;
      if (open[x - 1] > wait) return down(x - 1, wait);          //@ look
      wait += shut[x - 1] - open[x - 1];                         //@ pass
    }
    return -1;                                                   //@ none
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks it up in the first edition', js: flaw(['while (b >= 0 && !this.there[b]) b = this.outer[b];', '']) },
    { name: 'Skips only one story that is gone', js: flaw(['while (b >= 0', 'if (b >= 0']) },
    { name: 'Counts those that are gone as well', js: flaw(['sum += this.there[b]', 'sum++'], ['sum += this.there[i]', "sum += this.row[i] === '(' ? 1 : 0"]) },
    { name: 'Counts the story itself', js: flaw(['let i = s + 1', 'let i = s']) },
    { name: 'Takes the nearest bracket that opens', js: flaw([/let b = this\.outer\[s\];\n.*\n/, "let b = s - 1;\n    while (b >= 0 && !this.there[b]) b--;\n"]) },
    {
      name: 'Gives back only what it held when it left',
      js: `
class Book {
  constructor(row) {
    this.now = new Map(); this.held = new Map();
    const begun = [];
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '(') { this.now.set(i, begun.length ? begun[begun.length - 1] : -1); begun.push(i); } else begun.pop();
    }
    this.there = new Set(this.now.keys());
  }
  strike(s) {
    const held = [...this.there].filter((x) => this.now.get(x) === s);
    for (const x of held) this.now.set(x, this.now.get(s));
    this.held.set(s, held);
    this.there.delete(s);
  }
  restore(s) {
    for (const x of this.held.get(s)) this.now.set(x, s);
    this.there.add(s);
  }
  around(s) { return this.now.get(s); }
  depth(s) {
    let sum = 0;
    for (let b = this.now.get(s); b >= 0; b = this.now.get(b)) if (++sum > 1000) break;
    return sum;
  }
  holds(s) {
    let sum = 0;
    for (const x of this.there) for (let b = this.now.get(x), k = 0; b >= 0 && k < 1000; b = this.now.get(b), k++) if (b === s) { sum++; break; }
    return sum;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing an arrow for every story inside', text: 'With an arrow from each story to the one around it, one strike may have to bend 199,999 of them. And if two stories are away at once and come back in the same order, the kept lists no longer fit. Keep the order of the signs instead: it never changes.', wrong: 'Gives back only what it held when it left', shows: { row: '((()))()', calls: [['strike', 0], ['strike', 1], ['restore', 0], ['around', 2], ['restore', 1], ['around', 2], ['around', 1]] } },
    { title: 'Stopping at the first open bracket', text: 'The nearest `(` on the left may belong to a story that has ended long ago. Count the `)` on the way: each of them uses up the next `(` that comes.', wrong: 'Takes the nearest bracket that opens', shows: { row: '(()(()()))', calls: [['around', 3], ['strike', 3], ['around', 6], ['around', 4], ['depth', 6]] } },
    { title: 'Joining blocks by adding only', text: 'Of `((` and `))(` side by side only `(` is left, not two of one kind and three of the other. Take the smaller one of the two inner numbers off both sides, otherwise a block promises open brackets that are long closed.' },
    { title: 'Asking the left half first on the way down', text: 'The innermost story around s is the last open bracket before it. So look into the right half first, and go to the left only after the brackets of the right half have been taken into account.' },
  ],
  questions: [
    { q: 'Why are two signs enough to describe a whole tree?', a: 'Walk around the tree and write `(` when you enter a node and `)` when you leave it for good. Every tree gives another row, and the row gives the tree back. As each sign is one bit, a tree without values fits into two bits for each node, where three lists of numbers take 96.' },
    { q: 'Can the row also name the smallest story around two others?', a: 'Yes. Cancel all pairs between the two stories a and b, a first. If nothing closes there without having begun there, and a has not ended yet, a itself is around b. Otherwise go left from a, and let all the `)` left over between the two wait.' },
    { q: 'Is this the same as keeping the lowest height of a block?', a: 'It is. Let a `(` go one up and a `)` one down. The number of `)` left over says how deep the line falls below its start, and the number of `(` left over how far it ends above that lowest point. The two forms can be worked out from each other.' },
    { q: 'Would a sparse table do instead of a segment tree?', a: 'Only if nothing is ever struck out. It answers quicker, but a single change touches almost half of its entries, because they overlap so much.' },
    { q: 'What if new stories can be written in between?', a: 'Then the places of the signs move, and the leaves cannot be a fixed list. The same two numbers work in a search tree that is kept balanced and ordered by place, such as a treap. Each insertion puts two new signs into it.' },
  ],
  related: ['write-a-tree-as-text-and-back', 'height-after-a-branch-is-cut-off', 'formula-tree-whose-numbers-change', 'longest-stretch-of-valid-brackets', 'list-with-numbered-states'],
}
