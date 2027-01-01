const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const hutsIn = (a, b) => (a === b ? `hut ${a}` : `huts ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const BEDS = { type: 'row', label: 'free beds in each hut' }

export default {
  rank: 614,
  title: 'First place with a large enough value',
  known: ['segment tree descent', 'range maximum query'],
  also: ['first element at least x', 'first greater or equal in a range', 'walk on a segment tree'],
  level: 'medium',
  tags: ['segment tree', 'binary search', 'design'],
  topics: ['segment-trees', 'searching'],
  about: 'Find the first number from a given place on that is at least x, again and again, while single numbers change.',

  task: [
    'Along a mountain trail stand huts, one after the other. `beds[i]` is the number of free beds in hut `i`. Again and again a hut reports a new number. Groups are on their way, and each one wants to sleep in the first hut ahead that has room for all of them. Nobody walks back.',
    'Write a class `HutTrail` that starts with the list `beds`. `set(i, free)` notes that hut `i` has `free` beds now. `find(start, need)` returns the first hut from `start` on, `start` included, with at least `need` free beds. If there is none, it returns -1. The first hut is number 0.',
  ],
  call: {
    kind: 'class',
    name: 'HutTrail',
    takes: {
      beds: { type: 'int[]', label: 'Free beds in each hut', min: 0, max: 1000, least: 1, upTo: 50000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 49999, least: 1, upTo: 50000, most: 8 },
    },
    does: { set: { takes: { i: 'int', free: 'int' } }, find: { takes: { start: 'int', need: 'int' }, gives: 'int' } },
    valid({ beds, calls }) {
      for (const [verb, a, b] of calls) {
        if (a >= beds.length) return `Calls: the huts go from 0 to ${beds.length - 1}.`
        if (b > 1000) return 'Calls: the number of beds goes up to 1000.'
        if (verb === 'find' && b < 1) return 'Calls: a group needs at least 1 bed.'
      }
      return undefined
    },
  },
  examples: [
    { in: { beds: [4, 2, 6, 3, 5, 1, 9, 7], calls: [['find', 1, 5], ['find', 1, 8], ['set', 6, 3], ['find', 1, 8], ['find', 4, 6]] }, out: [2, 6, null, -1, 7], why: 'From hut 1 on the first with 5 beds or more is hut 2. For 8 beds it is hut 6, until that one has only 3 left. From hut 4 on nobody turns back to hut 2, so 6 beds are found in hut 7.' },
    { in: { beds: [3, 3, 8], calls: [['find', 0, 3], ['find', 1, 4], ['find', 0, 9]] }, out: [0, 2, -1], why: 'Exactly 3 beds are enough for 3 people, and the hut where the group stands counts too. Nine beds are nowhere.' },
    { in: { beds: [5, 0, 1], calls: [['find', 1, 2], ['set', 2, 2], ['find', 1, 2]] }, out: [-1, null, 2], why: 'The 5 lies behind the group. Later hut 2 gets a second bed.' },
  ],
  limits: [
    { is: '1 to 50,000 huts' },
    { is: '1 to 50,000 calls', so: 'If the hut is always far away, a walk for each group can take 2.5 billion steps.' },
    { is: '0 to 1,000 free beds in a hut', met: ({ beds }) => Math.min(...beds.slice(0, 1000)) === 0 && Math.max(...beds.slice(0, 1000)) === 1000 },
  ],
  hints: [
    'You know the largest number of a whole stretch of huts, and it is too small for the group. What can you say about each single hut in it?',
    'Now the largest number of a stretch is large enough. What do you know for sure, without having seen one hut?',
    'Such a stretch has two halves. If the left one is too small, do you have to check the right one before you go there? Begin with the hut at the start and take larger and larger stretches.',
  ],
  asks: {
    views: { beds: BEDS },
    *steps({ beds }) {
      const later = beds.map((x, i) => (i === 6 ? 3 : x))
      const draw = (say, cells, tone = {}, at = {}, vars = {}) => ({ say, vars, beds: { cells, tone, at } })
      yield draw('Eight huts along a trail, with their free beds.', beds)
      yield draw('find 1 5: a group of 5 stands at hut 1. That one has only 2 beds, the next one has 6. The answer is 2.', beds, { bad: [1], good: [2] }, { start: 1 }, { answer: 2 })
      yield draw('Hut 6 has more beds, but it comes later. Asked for is the first one that is large enough, not the largest.', beds, { good: [2], bad: [6] }, { start: 1 }, { answer: 2 })
      yield draw('find 1 8: only hut 6 has at least 8 beds. The answer is the number of the hut.', beds, { good: [6] }, { start: 1 }, { answer: 6 })
      yield draw('set 6 3: now hut 6 has 3 free beds. For a group of 8 there is no hut any more, so the answer is −1.', later, { now: [6] }, { start: 1 }, { answer: -1 })
      yield draw('find 4 6: hut 2 would have room, but it lies behind the group. The first one ahead is hut 7.', later, { bad: [2], good: [7] }, { start: 4 }, { answer: 7 })
    },
  },
  cases: [
    { name: 'One hut', in: { beds: [2], calls: [['find', 0, 2], ['find', 0, 3], ['set', 0, 3], ['find', 0, 3]] } },
    { name: 'The hut where the group stands', in: { beds: [1, 9, 9, 9, 1], calls: [['find', 1, 9], ['find', 2, 9], ['find', 3, 1], ['find', 4, 1]] } },
    { name: 'Room only behind the group', in: { beds: [9, 8, 7, 1, 1, 1, 1, 1], calls: [['find', 3, 2], ['find', 2, 7], ['find', 1, 9]] } },
    { name: 'The last hut', in: { beds: [0, 0, 0, 0, 0, 0, 4], calls: [['find', 0, 4], ['find', 5, 1], ['find', 6, 4], ['find', 0, 5]] } },
    { name: 'The largest number falls', in: { beds: [2, 9, 3, 4], calls: [['set', 1, 1], ['find', 0, 5], ['find', 0, 4], ['find', 0, 2], ['set', 3, 0], ['find', 0, 4], ['find', 1, 3]] } },
    { name: 'Several large ones, all starts', in: { beds: [1, 6, 1, 7, 6], calls: range(0, 5).flatMap((s) => [5, 7].map((x) => ['find', s, x])) } },
    { name: 'Nothing free, then everything', in: { beds: [0, 0, 0], calls: [['find', 0, 1], ['set', 1, 1000], ['find', 0, 1000], ['find', 2, 1]] } },
    { name: 'No hut has a bed', in: { beds: [0], calls: [['find', 0, 1]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    const large = n > 8, top = large ? 1000 : 9
    return {
      beds: r.list(n, () => (large && r.chance(0.97) ? r.int(0, 700) : r.int(0, top))),
      calls: r.list(large ? n : r.int(2, 7), () => { const i = r.int(0, n - 1); return r.chance(0.35) ? ['set', i, r.int(0, large && r.chance(0.99) ? 700 : top)] : ['find', i, large ? r.int(600, top) : r.int(1, top)] }),
    }
  },
  worst: (n) => ({ beds: range(0, n).map((i) => (i === n - 1 ? 1000 : i % 500)), calls: range(0, n).map((i) => (i % 2 ? ['set', i % 7 < n ? i % 7 : 0, i % 400] : ['find', i % 3 < n ? i % 3 : 0, 900])) }),

  approaches: [
    {
      id: 'from-hut-to-hut',
      name: 'Walk on from hut to hut',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q calls: a report is written down in one step. A group may have to pass all n huts, and the next group walks the same way again.',
      idea: [
        'Begin at the hut `start`. If it has enough beds, that is the answer. If not, go to the next one.',
        'If the trail is at its end, there is no such hut.',
      ],
      right: 'The huts are looked at in the order of the trail, beginning at `start`. So the first one that is large enough is also the first one we see, and no hut before `start` is ever looked at.',
      use: 'If large huts are frequent. Then the walk is over after a few steps, and nothing has to be prepared.',
      views: { beds: BEDS },
      *steps({ beds: given, calls }) {
        const beds = [...given], n = beds.length, out = []
        const draw = (at, say, vars, tone = {}, marks = {}) => ({ at, say, vars, beds: { cells: beds, tone, at: marks } })
        yield draw('begin', 'Keep the number of free beds of each hut.', {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = beds[a]
            beds[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: hut ${a} had ${old} free, now it has ${b}.`, {}, { now: [a] })
            continue
          }
          let found = -1
          for (let i = a; i < n && found < 0; i++) {
            const head = i === a ? `find ${a} ${b}: ` : '', hut = `${head ? 'hut' : 'Hut'} ${i} has ${beds[i]}`
            if (beds[i] >= b) {
              found = i
              yield draw('found', `${head}${hut}, that is enough for ${b}. The answer is ${i}.`, { need: b }, { gone: range(a, i), good: [i] }, { i })
            } else yield draw('look', `${head}${hut}, that is not enough for ${b}. Walk on.`, { need: b }, { gone: range(a, i), bad: [i] }, { i })
          }
          if (found < 0) yield draw('none', `The trail ends here, and no hut had room for ${b}. The answer is −1.`, { need: b }, { gone: range(a, n) })
          out.push(found)
        }
        return out
      },
      code: {
        python: `
class HutTrail:
    def __init__(self, beds):
        self.beds = list(beds)                #@ begin

    def set(self, i, free):
        self.beds[i] = free                   #@ set

    def find(self, start, need):
        for i in range(start, len(self.beds)):
            if self.beds[i] >= need:          #@ look
                return i                      #@ found
        return -1                             #@ none
`,
        js: `
class HutTrail {
  constructor(beds) {
    this.beds = [...beds];                    //@ begin
  }
  set(i, free) {
    this.beds[i] = free;                      //@ set
  }
  find(start, need) {
    const { beds } = this;
    let i = start;
    while (i < beds.length && beds[i] < need) i++;   //@ look
    if (i === beds.length) return -1;         //@ none
    return i;                                 //@ found
  }
}
`,
        java: `
class HutTrail {
  private final int[] beds;

  HutTrail(int[] beds) {
    this.beds = beds.clone();                 //@ begin
  }

  void set(int i, int free) {
    beds[i] = free;                           //@ set
  }

  int find(int start, int need) {
    int i = start;
    while (i < beds.length && beds[i] < need) i++;   //@ look
    if (i == beds.length) return -1;          //@ none
    return i;                                 //@ found
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class HutTrail {
  vector<int> beds;

 public:
  HutTrail(const vector<int>& beds) : beds(beds) {}   //@ begin

  void set(int i, int free) {
    beds[i] = free;                           //@ set
  }

  int find(int start, int need) {
    int i = start;
    while (i < (int)beds.size() && beds[i] < need) i++;   //@ look
    if (i == (int)beds.size()) return -1;     //@ none
    return i;                                 //@ found
  }
};
`,
      },
    },
    {
      id: 'halve-and-ask-for-the-largest',
      name: 'Halve the trail and ask for the largest',
      time: 'O(n + q log² n)', space: 'O(n)',
      cost: 'For 50,000 huts about 16 halvings, and each one asks a tree for the largest number of a stretch, which takes up to 2 parts per level again.',
      idea: [
        'A stretch has a hut that is large enough exactly if its largest number is large enough. So one number decides about a whole stretch.',
        'Ask for the largest number of the huts ahead. If it is too small, there is no answer. Otherwise halve: if the left half has a large enough hut, look on there, if not, in the right half.',
        'The largest number of any stretch comes from a tree of maximums, which also takes care of the changes.',
      ],
      right: 'The first hut that is large enough always stays between `lo` and `hi`. If the left half has one, everything in the right half comes later and can go. If it has none, the first one must be on the right. When only one hut is left, it is the one.',
      use: 'If you have the tree of maximums already and do not want to change it. It works with everything that names the largest number of a stretch.',
      views: { beds: BEDS },
      *steps({ beds: given, calls }) {
        const beds = [...given], n = beds.length, out = [], largest = (a, b) => Math.max(...beds.slice(a, b + 1))
        const draw = (at, say, vars, tone = {}, span, marks = {}) => ({ at, say, vars, beds: { cells: beds, tone, span: span ? { asked: span } : {}, at: marks } })
        yield draw('build', 'Build a tree that names the largest number of any stretch. Here we only look at its answers.', {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            const old = beds[a]
            beds[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: hut ${a} had ${old} free, now it has ${b}. The tree corrects the parts that contain it.`, {}, { now: [a] })
            continue
          }
          let lo = a, hi = n - 1
          const all = largest(lo, hi)
          if (all < b) {
            out.push(-1)
            yield draw('none', `find ${a} ${b}: the largest number from hut ${a} on is ${all}. That is too small, so no hut can be large enough. The answer is −1.`, { need: b }, { bad: range(a, n) }, [a, n - 1])
            continue
          }
          yield draw('none', `find ${a} ${b}: the largest number from hut ${a} on is ${all}. That is enough, so there is a hut for sure. Only where?`, { need: b, lo, hi }, { pair: range(a, n) }, [a, n - 1])
          while (lo < hi) {
            const middle = Math.floor((lo + hi) / 2), top = largest(lo, middle), was = [lo, hi]
            if (top >= b) hi = middle
            else lo = middle + 1
            const seen = was[0] === middle ? `Hut ${middle} alone has ${top}` : `The largest of ${hutsIn(was[0], middle)} is ${top}`
            yield draw(top >= b ? 'left' : 'right', top >= b ? `${seen}, enough. So the first one is ${was[0] === middle ? 'found' : 'among them'}, what lies to the right comes later.` : `${seen}, too small. So it must be in the right half.`, { need: b, lo, hi }, { pair: range(lo, hi + 1), gone: range(a, n).filter((i) => i < lo || i > hi) }, [was[0], middle])
          }
          out.push(lo)
          yield draw('found', `Only hut ${lo} is left. It has ${beds[lo]} beds. The answer is ${lo}.`, { need: b, lo, hi }, { good: [lo], gone: range(a, n).filter((i) => i !== lo) })
        }
        return out
      },
      code: {
        python: `
class HutTrail:
    def __init__(self, beds):
        self.n = len(beds)
        self.cells = [0] * self.n + list(beds)
        for i in range(self.n - 1, 0, -1):
            self.cells[i] = max(self.cells[2 * i], self.cells[2 * i + 1])   #@ build

    def set(self, i, free):
        i += self.n
        self.cells[i] = free                  #@ set
        while i > 1:
            i //= 2
            self.cells[i] = max(self.cells[2 * i], self.cells[2 * i + 1])

    def largest(self, first, last):
        a, b, best = first + self.n, last + self.n + 1, 0
        while a < b:
            if a % 2 == 1:
                best = max(best, self.cells[a])
                a += 1
            if b % 2 == 1:
                b -= 1
                best = max(best, self.cells[b])
            a, b = a // 2, b // 2
        return best

    def find(self, start, need):
        lo, hi = start, self.n - 1
        if self.largest(lo, hi) < need:       #@ none
            return -1
        while lo < hi:
            middle = (lo + hi) // 2
            if self.largest(lo, middle) >= need:
                hi = middle                   #@ left
            else:
                lo = middle + 1               #@ right
        return lo                             #@ found
`,
        js: `
class HutTrail {
  constructor(beds) {
    this.n = beds.length;
    this.cells = [...Array(this.n).fill(0), ...beds];
    for (let i = this.n - 1; i > 0; i--) this.join(i);   //@ build
  }
  join(i) {
    this.cells[i] = Math.max(this.cells[2 * i], this.cells[2 * i + 1]);
  }
  set(i, free) {
    i += this.n;
    this.cells[i] = free;                     //@ set
    while (i > 1) {
      i >>= 1;
      this.join(i);
    }
  }
  largest(first, last) {
    let a = first + this.n, b = last + this.n + 1, best = 0;
    while (a < b) {
      if (a % 2 === 1) best = Math.max(best, this.cells[a++]);
      if (b % 2 === 1) best = Math.max(best, this.cells[--b]);
      a >>= 1;
      b >>= 1;
    }
    return best;
  }
  find(start, need) {
    let lo = start, hi = this.n - 1;
    if (this.largest(lo, hi) < need) return -1;   //@ none
    while (lo < hi) {
      const middle = (lo + hi) >> 1;
      if (this.largest(lo, middle) >= need) hi = middle;   //@ left
      else lo = middle + 1;                   //@ right
    }
    return lo;                                //@ found
  }
}
`,
        java: `
class HutTrail {
  private final int n;
  private final int[] cells;

  HutTrail(int[] beds) {
    n = beds.length;
    cells = new int[2 * n];
    System.arraycopy(beds, 0, cells, n, n);
    for (int i = n - 1; i > 0; i--) join(i);  //@ build
  }

  private void join(int i) {
    cells[i] = Math.max(cells[2 * i], cells[2 * i + 1]);
  }

  void set(int i, int free) {
    i += n;
    cells[i] = free;                          //@ set
    while (i > 1) {
      i /= 2;
      join(i);
    }
  }

  private int largest(int first, int last) {
    int a = first + n, b = last + n + 1, best = 0;
    while (a < b) {
      if (a % 2 == 1) best = Math.max(best, cells[a++]);
      if (b % 2 == 1) best = Math.max(best, cells[--b]);
      a /= 2;
      b /= 2;
    }
    return best;
  }

  int find(int start, int need) {
    int lo = start, hi = n - 1;
    if (largest(lo, hi) < need) return -1;    //@ none
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (largest(lo, middle) >= need) hi = middle;   //@ left
      else lo = middle + 1;                   //@ right
    }
    return lo;                                //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class HutTrail {
  int n;
  vector<int> cells;

  void join(int i) { cells[i] = max(cells[2 * i], cells[2 * i + 1]); }

  int largest(int first, int last) {
    int a = first + n, b = last + n + 1, best = 0;
    while (a < b) {
      if (a % 2 == 1) best = max(best, cells[a++]);
      if (b % 2 == 1) best = max(best, cells[--b]);
      a /= 2;
      b /= 2;
    }
    return best;
  }

 public:
  HutTrail(const vector<int>& beds) : n(beds.size()), cells(2 * beds.size()) {
    copy(beds.begin(), beds.end(), cells.begin() + n);
    for (int i = n - 1; i > 0; i--) join(i);  //@ build
  }

  void set(int i, int free) {
    i += n;
    cells[i] = free;                          //@ set
    while (i > 1) {
      i /= 2;
      join(i);
    }
  }

  int find(int start, int need) {
    int lo = start, hi = n - 1;
    if (largest(lo, hi) < need) return -1;    //@ none
    while (lo < hi) {
      int middle = (lo + hi) / 2;
      if (largest(lo, middle) >= need) hi = middle;   //@ left
      else lo = middle + 1;                   //@ right
    }
    return lo;                                //@ found
  }
};
`,
      },
    },
    {
      id: 'refuse-one-side-at-each-fork',
      name: 'Refuse whole parts, then go down once',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'On the way up at most two parts of each size are refused, on the way down there is one look per level. With 50,000 huts that is never more than about 50 looks.',
      idea: [
        'Halving asks the tree again for every guess, although the tree is made of halves itself. So search in the tree directly. Each part stores its largest number.',
        'Begin with the hut at the start. If a part is too small, refuse it as a whole and go to the part right behind it, the largest one that begins there.',
        'As soon as a part is large enough, there is a hut in it for sure. From now on it only goes down: if the left half is large enough, go there. If not, go to the right half. It need not be checked.',
      ],
      right: 'A part whose largest number is too small has no hut for the group, so nothing is missed by skipping it. The parts that are refused lie side by side, beginning at the start. So the first part that is not refused holds the first hut. Inside, the left half comes first, and if it has none, the hut must be in the right half, since the whole part has one. No way ever leads back.',
      use: 'For every search for the first place where something becomes true, if one number per part can tell whether it has such a place.',
      views: { parts: { type: 'intervals', label: 'largest number of free beds in each part' } },
      *steps({ beds: given, calls }) {
        const n = given.length, out = []
        let size = 1
        while (size < n) size *= 2
        const cells = Array(2 * size).fill(0), levelOf = (i) => 31 - Math.clz32(i), wide = (i) => size / 2 ** levelOf(i), start = (i) => (i - 2 ** levelOf(i)) * wide(i)
        const name = (i) => hutsIn(start(i), start(i) + wide(i) - 1), all = range(1, 2 * size), spare = all.filter((i) => start(i) >= n)
        given.forEach((x, i) => { cells[size + i] = x })
        for (let i = size - 1; i > 0; i--) cells[i] = Math.max(cells[2 * i], cells[2 * i + 1])
        const draw = (at, say, vars, tone = {}, marks = {}) => {
          const taken = new Set(Object.values(tone).flat())
          return { at, say, vars, parts: { bars: all.map((i) => [start(i), start(i) + wide(i), start(i) < n ? `${cells[i]}` : '']), row: all.map(levelOf), tone: Object.fromEntries(Object.entries({ ...tone, gone: [...spare.filter((i) => !taken.has(i)), ...(tone.gone ?? [])] }).map(([t, l]) => [t, l.map((i) => i - 1)])), at: marks } }
        }
        yield draw('build', `The huts are at the bottom. Every part above stores the larger one of the two numbers below it${size > n ? ', empty places count 0' : ''}.`, {})
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            let i = size + a
            const old = cells[i], way = [i]
            cells[i] = b
            while (i > 1) { i >>= 1; cells[i] = Math.max(cells[2 * i], cells[2 * i + 1]); way.push(i) }
            out.push(null)
            yield draw('set', `set ${a} ${b}: ${old} becomes ${b}. ${way.length > 1 ? 'The parts above that contain this hut compare their halves again.' : ''}`.trim(), {}, { now: way })
            continue
          }
          const refused = [], vars = { need: b }, marks = { start: a }
          let i = a + size, head = `find ${a} ${b}: `
          while (i > 0 && cells[i] < b) {
            yield draw('refuse', start(i) >= n ? `Behind it there are only empty places. Refuse them too.` : `${head}${head ? name(i) : big(name(i))} ${wide(i) === 1 ? `has ${cells[i]}` : `have ${cells[i]} at most`}, too small for ${b}. Refuse ${wide(i) === 1 ? 'it' : 'all of them unseen'}.`, vars, { gone: [...refused], bad: [i] }, marks)
            refused.push(i)
            head = ''
            const from = i
            while (i % 2 === 1) i >>= 1
            if (i > 0) {
              i++
              if (cells[i] < b || i < size) yield draw('next', `The next part begins at hut ${start(i)}${start(i) >= n ? ', where the trail is over' : ''}. ${wide(i) > wide(from) ? `There is one with ${wide(i)} places, take the largest.` : wide(i) === 1 ? 'It is a single hut again.' : `It has ${wide(i)} places as well.`}`, vars, { gone: [...refused], now: [i] }, marks)
            }
          }
          if (i === 0) {
            out.push(-1)
            yield draw('none', 'Nothing is left to the right, everything was refused. The answer is −1.', vars, { gone: refused }, marks)
            continue
          }
          const way = []
          if (i < size) yield draw('enough', `${head}${head ? name(i) : big(name(i))} have ${cells[i]} at most, and that is enough. The hut is in here for sure. Now go down.`, vars, { gone: [...refused], now: [i] }, marks)
          while (i < size) {
            way.push(i)
            const l = 2 * i, left = cells[l] >= b
            yield draw(left ? 'left' : 'right', left ? `The left half, ${name(l)}, has ${cells[l]}: enough. Refuse the right half, it comes later.` : `The left half, ${name(l)}, has ${cells[l]}: too small. So it must be in the right half, without checking.`, vars, { gone: left ? [...refused, l + 1] : [...refused], pair: [...way], now: [left ? l : l + 1], bad: left ? [] : [l] }, marks)
            refused.push(left ? l + 1 : l)
            i = left ? l : l + 1
          }
          out.push(i - size)
          yield draw('found', `${head}${head ? 'hut' : 'Hut'} ${i - size} has ${cells[i]} beds, enough for ${b}. The answer is ${i - size}.`, vars, { gone: refused, pair: way, good: [i] }, marks)
        }
        return out
      },
      code: {
        python: `
class HutTrail:
    def __init__(self, beds):
        self.size = 1
        while self.size < len(beds):
            self.size *= 2
        self.cells = [0] * self.size + list(beds) + [0] * (self.size - len(beds))
        for i in range(self.size - 1, 0, -1):
            self.cells[i] = max(self.cells[2 * i], self.cells[2 * i + 1])   #@ build

    def set(self, i, free):
        i += self.size
        self.cells[i] = free                  #@ set
        while i > 1:
            i //= 2
            self.cells[i] = max(self.cells[2 * i], self.cells[2 * i + 1])   #@ set

    def find(self, start, need):
        i = start + self.size
        while self.cells[i] < need:           #@ refuse enough
            while i % 2 == 1:
                i //= 2                       #@ next
            if i == 0:
                return -1                     #@ none
            i += 1                            #@ next
        while i < self.size:
            i *= 2                            #@ left
            if self.cells[i] < need:
                i += 1                        #@ right
        return i - self.size                  #@ found
`,
        js: `
class HutTrail {
  constructor(beds) {
    this.size = 1;
    while (this.size < beds.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(0);
    beds.forEach((x, i) => { this.cells[this.size + i] = x; });
    for (let i = this.size - 1; i > 0; i--) {
      this.cells[i] = Math.max(this.cells[2 * i], this.cells[2 * i + 1]);   //@ build
    }
  }
  set(i, free) {
    i += this.size;
    this.cells[i] = free;                     //@ set
    while (i > 1) {
      i >>= 1;
      this.cells[i] = Math.max(this.cells[2 * i], this.cells[2 * i + 1]);   //@ set
    }
  }
  find(start, need) {
    const { cells, size } = this;
    let i = start + size;
    while (cells[i] < need) {                 //@ refuse enough
      while (i % 2 === 1) i >>= 1;            //@ next
      if (i === 0) return -1;                 //@ none
      i++;                                    //@ next
    }
    while (i < size) {
      i *= 2;                                 //@ left
      if (cells[i] < need) i++;               //@ right
    }
    return i - size;                          //@ found
  }
}
`,
        java: `
class HutTrail {
  private final int size;
  private final int[] cells;

  HutTrail(int[] beds) {
    int width = 1;
    while (width < beds.length) width *= 2;
    size = width;
    cells = new int[2 * size];
    System.arraycopy(beds, 0, cells, size, beds.length);
    for (int i = size - 1; i > 0; i--) cells[i] = Math.max(cells[2 * i], cells[2 * i + 1]);   //@ build
  }

  void set(int i, int free) {
    i += size;
    cells[i] = free;                          //@ set
    while (i > 1) {
      i /= 2;
      cells[i] = Math.max(cells[2 * i], cells[2 * i + 1]);   //@ set
    }
  }

  int find(int start, int need) {
    int i = start + size;
    while (cells[i] < need) {                 //@ refuse enough
      while (i % 2 == 1) i /= 2;              //@ next
      if (i == 0) return -1;                  //@ none
      i++;                                    //@ next
    }
    while (i < size) {
      i *= 2;                                 //@ left
      if (cells[i] < need) i++;               //@ right
    }
    return i - size;                          //@ found
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class HutTrail {
  int size = 1;
  vector<int> cells;

 public:
  HutTrail(const vector<int>& beds) {
    while (size < (int)beds.size()) size *= 2;
    cells.assign(2 * size, 0);
    copy(beds.begin(), beds.end(), cells.begin() + size);
    for (int i = size - 1; i > 0; i--) cells[i] = max(cells[2 * i], cells[2 * i + 1]);   //@ build
  }

  void set(int i, int free) {
    i += size;
    cells[i] = free;                          //@ set
    while (i > 1) {
      i /= 2;
      cells[i] = max(cells[2 * i], cells[2 * i + 1]);   //@ set
    }
  }

  int find(int start, int need) {
    int i = start + size;
    while (cells[i] < need) {                 //@ refuse enough
      while (i % 2 == 1) i /= 2;              //@ next
      if (i == 0) return -1;                  //@ none
      i++;                                    //@ next
    }
    while (i < size) {
      i *= 2;                                 //@ left
      if (cells[i] < need) i++;               //@ right
    }
    return i - size;                          //@ found
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Searches from the front of the trail',
      js: `
class HutTrail {
  constructor(beds) { this.beds = [...beds]; }
  set(i, free) { this.beds[i] = free; }
  find(start, need) { return this.beds.findIndex((x) => x >= need); }
}
`,
    },
    {
      name: 'Takes the largest hut and not the first one',
      js: `
class HutTrail {
  constructor(beds) { this.beds = [...beds]; }
  set(i, free) { this.beds[i] = free; }
  find(start, need) {
    const most = Math.max(...this.beds.slice(start));
    return most < need ? -1 : this.beds.indexOf(most, start);
  }
}
`,
    },
    {
      name: 'Demands more beds than needed',
      js: `
class HutTrail {
  constructor(beds) { this.beds = [...beds]; }
  set(i, free) { this.beds[i] = free; }
  find(start, need) { return this.beds.findIndex((x, i) => i >= start && x > need); }
}
`,
    },
    {
      name: 'Lets the parts above only grow',
      js: `
class HutTrail {
  constructor(beds) {
    this.size = 1;
    while (this.size < beds.length) this.size *= 2;
    this.cells = Array(2 * this.size).fill(0);
    beds.forEach((x, i) => this.set(i, x));
  }
  set(i, free) {
    i += this.size;
    this.cells[i] = free;
    while (i > 1) { i >>= 1; this.cells[i] = Math.max(this.cells[i], free); }
  }
  find(start, need) {
    let i = start + this.size;
    while (this.cells[i] < need) {
      while (i % 2 === 1) i >>= 1;
      if (i === 0) return -1;
      i++;
    }
    while (i < this.size) { i *= 2; if (this.cells[i] < need) i++; }
    return i - this.size;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Going down from the top', text: 'The way down from the top finds the first hut of the whole trail. If that one lies before the start, it is of no use, and one further on may still fit. First the start has to be left upwards, part by part.', wrong: 'Searches from the front of the trail', shows: { beds: [5, 5], calls: [['find', 1, 5]] } },
    { title: 'Following the largest number', text: 'The largest number of a part only says that there is a hut large enough. The first such hut may be another one, further to the left. So always ask the left half first.', wrong: 'Takes the largest hut and not the first one', shows: { beds: [3, 4], calls: [['find', 0, 3]] } },
    { title: 'Leaving out the equal case', text: 'A hut with exactly as many beds as needed is large enough. Refuse a part only if its largest number is smaller than what is needed.', wrong: 'Demands more beds than needed', shows: { beds: [2, 3], calls: [['find', 0, 2]] } },
    { title: 'Only raising the parts after a change', text: 'If the fullest hut of a part changes to a smaller number, the largest number of the part falls too. Compare both halves again. Otherwise a part promises a hut that is no longer there.', wrong: 'Lets the parts above only grow', shows: { beds: [1, 1, 9, 1], calls: [['set', 2, 2], ['find', 0, 5]] } },
    { title: 'Checking the right half and turning back', text: 'If the left half is refused, the right one must have the hut, for the whole part was large enough. A search that tries both halves and comes back is still right, but it hides why it is quick.' },
  ],
  questions: [
    { q: 'Why does the way up end so soon?', a: 'After a refusal the next part is at least as large as the last one. Of each size at most two are refused, then a part twice as large is taken. With 50,000 huts there are 17 sizes.' },
    { q: 'What if a group can also walk back and wants the last hut before it?', a: 'Turn everything round: begin at the start, go to the part that ends right before it, and on the way down ask the right half first.' },
    { q: 'How do I find the first hut with a small number?', a: 'Store the smallest number of each part, and refuse a part if its smallest number is too large. The empty places behind the last hut must then hold a very large number instead of 0, and so must the start value of `best` in way 2.' },
    { q: 'What if the group takes its beds at once?', a: 'Then each find is followed by a set with the beds that are left. That is one more way up, so the time stays O(log n) for each group.' },
    { q: 'Could I find the first place where a running total reaches x?', a: 'Yes, with sums instead of largest numbers. When a part is refused, its sum is subtracted from what is still missing. The page about the k-th number still in the row does that with counts.' },
  ],
  related: ['smallest-value-in-a-range-with-changes', 'the-k-th-number-still-in-the-row', 'winner-after-one-change', 'parts-of-a-segment-tree-for-a-range'],
}
