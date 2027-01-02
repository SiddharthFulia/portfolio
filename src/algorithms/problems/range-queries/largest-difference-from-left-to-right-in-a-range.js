const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const markers = (a, b) => (a === b ? `marker ${a}` : `markers ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const TOP = 8800
const BARS = { type: 'row', bars: true, label: 'height of each marker' }
// The best way up between first and last: [climb, from, to], all worked out with the plain walk
function wayUp(heights, first, last) {
  let low = first, best = [0, first, first]
  for (let i = first; i <= last; i++) { if (heights[i] < heights[low]) low = i; if (heights[i] - heights[low] > best[0]) best = [heights[i] - heights[low], low, i] }
  return best
}
const calls = (r, n, stretch, marker) => r.list(Math.max(1, n >> 2), (i) => (i % 10 === 4 ? ['measure', marker(i), r.int(0, TOP)] : ['climb', ...stretch(i)]))

// Known answers when only marker 0 changes and everybody asks for the whole path
function onlyFirst({ heights, calls: all }) {
  const rest = heights.slice(1), top = Math.max(...range(0, 1), rest.reduce((a, b) => Math.max(a, b), 0)), best = rest.length ? wayUp(rest, 0, rest.length - 1)[0] : 0
  let first = heights[0]
  return all.map(([verb, , height]) => { if (verb === 'measure') { first = height; return null } return Math.max(best, top - first, 0) })
}

// Wrong answers that walk along the path, and wrong answers with a tree
const slow = (look) => `
class TrailMarkers {
  constructor(heights) { this.now = [...heights]; }
  measure(i, height) { this.now[i] = height; }
  climb(first, last) {
    const way = this.now.slice(first, last + 1);
    ${look}
  }
}
`
const tree = ({ join = 'Math.max(a[2], b[2], b[1] - a[0])', mend = 'for (; i > 0; i >>= 1) this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);', right = 'right = joined(this.part[--j], right);' }) => `
const joined = (a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1]), ${join}];

class TrailMarkers {
  constructor(heights) {
    this.size = 1;
    while (this.size < heights.length) this.size *= 2;
    this.part = Array(2 * this.size).fill([1e9, -1e9, 0]);
    heights.forEach((h, i) => { this.part[this.size + i] = [h, h, 0]; });
    for (let i = this.size - 1; i > 0; i--) this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);
  }
  measure(place, height) {
    let i = (place + this.size) >> 1;
    this.part[place + this.size] = [height, height, 0];
    ${mend}
  }
  climb(first, last) {
    let left = [1e9, -1e9, 0], right = left;
    for (let i = first + this.size, j = last + this.size + 1; i < j; i >>= 1, j >>= 1) {
      if (i & 1) left = joined(left, this.part[i++]);
      if (j & 1) ${right}
    }
    return joined(left, right)[2];
  }
}
`

export default {
  rank: 28015,
  title: 'Largest difference from left to right in a range',
  known: ['best trade in a range with updates', 'segment tree with minimum, maximum and best'],
  also: ['maximum increase in a range', 'maximum later minus earlier', 'best buy and sell range query'],
  level: 'medium',
  sections: ['design', 'arrays'],
  parts: { 'range-queries': 'several-facts' },
  tags: ['segment tree', 'design', 'divide and conquer'],
  topics: ['segment-trees'],
  about: 'Markers along a mountain path have heights that are measured anew. How far up does a stretch of the path go, from an earlier marker to a later one?',

  task: [
    'Markers stand along a mountain path, counted from 0. `heights[i]` is the height of marker `i` in metres. The path goes up and down, and after a landslide a marker gets a new height.',
    'Write a class `TrailMarkers` that starts with the list `heights`. `measure(i, height)` gives marker `i` a new height, which it keeps. `climb(first, last)` looks at the markers `first` to `last`, both included. It returns the largest difference from a marker up to one that comes later on the way.',
    'The path is always walked in the direction of the numbers. If no later marker is higher than an earlier one, the answer is 0.',
  ],
  call: {
    kind: 'class',
    name: 'TrailMarkers',
    takes: {
      heights: { type: 'int[]', label: 'Height of each marker', min: 0, max: TOP, least: 1, upTo: 200000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 199999, least: 1, upTo: 50000, most: 7 },
    },
    does: { measure: { takes: { i: 'int', height: 'int' } }, climb: { takes: { first: 'int', last: 'int' }, gives: 'int' } },
    valid({ heights, calls: all }) {
      for (const [verb, a, b] of all) {
        if (a >= heights.length || (verb === 'climb' && b >= heights.length)) return `Calls: the markers go from 0 to ${heights.length - 1}.`
        if (verb === 'climb' && a > b) return `Calls: climb ${a} ${b} ends before it begins.`
        if (verb === 'measure' && b > TOP) return 'Calls: a height goes from 0 to 8,800 metres.'
      }
      return undefined
    },
  },
  examples: [
    { in: { heights: [4, 9, 2, 6, 3, 8, 1, 5], calls: [['climb', 0, 7], ['climb', 5, 6], ['measure', 2, 7], ['climb', 1, 5]] }, out: [6, 0, null, 5], why: 'From 2 up to 8 are 6 metres. The 9 stands before the 1, so these two do not count. From marker 5 to 6 it only goes down. With 7 at marker 2 the best way in 1 to 5 is from 3 up to 8.' },
    { in: { heights: [10, 50, 5, 20], calls: [['climb', 0, 3], ['climb', 2, 2], ['measure', 1, 12], ['climb', 0, 3]] }, out: [40, 0, null, 15], why: 'The lowest marker has 5 metres, but the largest way up starts at 10. A single marker gives 0. When 50 has become 12, the way from 5 up to 20 is the best.' },
  ],
  limits: [
    { is: '1 to 200,000 markers and 1 to 50,000 calls', so: 'Walking along the path for each question takes up to 10 billion steps.' },
    { is: 'Heights from 0 to 8,800 metres' },
  ],
  hints: [
    'For one question alone a single walk is enough. Which two numbers do you carry with you?',
    'Cut a stretch in two halves. The best way up lies in the left half, or in the right half, or it starts in the left one and ends in the right one. Which marker of each half do you need for the third case?',
    'So each part of a tree keeps its lowest height, its highest height and its best way up. Left and right must not be mixed up when parts are joined, also not when a question collects its parts from both ends.',
  ],
  asks: {
    views: { path: BARS },
    *steps({ heights }) {
      const now = [...heights]
      const draw = (say, tone = {}, vars = {}, span) => ({ say, vars, path: { cells: [...now], tone, span: span ? { stretch: span } : {} } })
      yield draw('Eight markers. The path is walked from left to right.')
      yield draw('climb 0 7: the highest marker has 9 and the lowest 1. But the 9 comes first, and from there the path leads down.', { bad: [1, 6] }, {}, [0, 7])
      yield draw('The largest way up is from 2 to 8, which makes 6.', { good: [2, 5] }, { answer: 6 }, [0, 7])
      yield draw('climb 5 6: here the path only goes down. The answer is 0.', { bad: [5, 6] }, { answer: 0 }, [5, 6])
      now[2] = 7
      yield draw('measure 2 7: marker 2 had 2 metres and has 7 from now on.', { now: [2] })
      yield draw('climb 1 5: from 3 up to 8 are 5 metres.', { good: [4, 5] }, { answer: 5 }, [1, 5])
    },
  },
  hidden: [
    { name: 'One marker', in: { heights: [500], calls: [['climb', 0, 0], ['measure', 0, 20], ['climb', 0, 0]] }, breaks: 'Needing two markers. A single one has no way up, so it is 0.' },
    { name: 'Only downhill', in: { heights: [9, 7, 4, 1], calls: [['climb', 0, 3], ['climb', 1, 2]] }, breaks: 'Answering with the smallest loss, or with the 8 metres from the top down to the end.', catches: ['Gives a negative number when it only goes down', 'Takes the highest minus the lowest'] },
    { name: 'The lowest marker comes late', in: { heights: [30, 90, 10, 50], calls: [['climb', 0, 3]] }, breaks: 'Starting at the lowest marker of the stretch. From 10 it goes up 40 metres, from 30 it is 60.', catches: ['Starts at the lowest marker'] },
    { name: 'The highest marker comes first', in: { heights: [8, 1, 3], calls: [['climb', 0, 2], ['climb', 1, 2]] }, breaks: 'Subtracting the lowest from the highest without looking at the order. It is 2, not 7.', catches: ['Takes the highest minus the lowest'] },
    { name: 'Up in small steps', in: { heights: [1, 3, 4, 8], calls: [['climb', 0, 3], ['climb', 0, 2]] }, breaks: 'Comparing neighbours only. The whole way from 1 to 8 counts as one.', catches: ['Compares neighbours only'] },
    { name: 'A dip on the way up', in: { heights: [2, 6, 5, 9], calls: [['climb', 0, 3]] }, breaks: 'Adding up every rise. 4 and 4 are 8 metres walked uphill, but 9 is only 7 above 2.', catches: ['Adds up every rise'] },
    { name: 'From one half into the other', in: { heights: [5, 1, 9, 6], calls: [['climb', 0, 3]] }, breaks: 'Comparing only the best ways of the two halves. Both halves go down, and the way up of 8 metres leads over the border.', catches: ['Forgets the way over the border'] },
    { name: 'A question with parts from both ends', in: { heights: [0, 5, 6, 7, 6, 5, 1, 0], calls: [['climb', 1, 6]] }, breaks: 'Joining the parts in the order in which a tree finds them. Marker 6 is found second, but it is the last one on the way.', catches: ['Joins the parts in the order it finds them'] },
    { name: 'The goal is measured anew', in: { heights: [1, 5, 2, 9], calls: [['climb', 0, 3], ['measure', 3, 0], ['climb', 0, 3], ['measure', 0, 7], ['climb', 0, 3]] }, breaks: 'Mending only the lowest parts of the tree. The old 9 would still count at the root.', catches: ['Does not mend the tree up to the root'] },
    { name: 'Equal heights', in: { heights: [4, 4, 4, 4, 4], calls: [['climb', 0, 4], ['measure', 2, 5], ['climb', 0, 4], ['climb', 2, 4]] }, breaks: 'A level path has no way up. One metre more in the middle counts once, and only from the left.' },
    { name: 'From the sea to the highest peak', in: { heights: [0, 8800], calls: [['climb', 0, 1], ['measure', 0, 8800], ['climb', 0, 1], ['measure', 1, 0], ['climb', 0, 1]] }, breaks: 'A start value for the lowest height that is too small, or one for the highest that is too large.' },
    { name: 'Three thousand markers, by chance', size: 3000, make: 'random', breaks: 'Forgetting a climb that begins in one part and ends in the next, or joining the parts in the wrong order. 750 stretches of every length ask for both.', catches: ['Does not mend the tree up to the root', 'Forgets the way over the border', 'Joins the parts in the order it finds them'] },
    { name: 'Largest size, always the whole path', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => r.int(Math.floor(((n - i) * 4000) / n), TOP - Math.floor((i * 4000) / n))), calls: calls(r, n, () => [0, n - 1], () => 0) }), want: onlyFirst, breaks: 'Walking past all 200,000 markers for each of the 45,000 questions.', catches: ['walk-along-the-path'] },
    { name: 'Largest size, nearly the whole path', size: 200000, make: (r, n) => ({ heights: r.ints(n, 0, TOP), calls: calls(r, n, () => [r.int(0, n >> 3), r.int(n - 1 - (n >> 3), n - 1)], () => r.int(0, n - 1)) }), breaks: 'Going from marker to marker. Each stretch has other ends, so old answers do not help either.', catches: ['walk-along-the-path'] },
    { name: 'Largest size, one long way up', size: 200000, make: (r, n) => ({ heights: range(0, n).map((i) => Math.min(TOP, Math.floor((i * 8700) / n) + ((i * 37) % 101))), calls: calls(r, n, (i) => [i % (n >> 3 || 1), n - 1 - ((i * 7) % (n >> 3 || 1))], () => r.int(0, n - 1)) }), breaks: 'Going from marker to marker. Here the best way starts near the first marker of the stretch and ends near the last one.', catches: ['walk-along-the-path'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), top = n ? TOP : 12, two = () => { const a = r.int(0, size - 1); return [a, r.int(a, size - 1)] }
    return { heights: r.ints(size, 0, top), calls: n ? calls(r, n, two, () => r.int(0, n - 1)) : r.list(r.int(1, 6), () => (r.int(0, 2) ? ['climb', ...two()] : ['measure', r.int(0, size - 1), r.int(0, top)])) }
  },
  worst: (n) => ({ heights: range(0, n).map((i) => (i * 7919) % 8801), calls: range(0, Math.max(1, n >> 2)).map((i) => (i % 10 === 4 ? ['measure', (i * 31) % n, (i * 17) % 8801] : ['climb', 0, n - 1])) }),

  approaches: [
    {
      id: 'walk-along-the-path',
      name: 'Walk along the path for each question',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. A question passes every marker of its stretch, and that can be all n. A new height is one step.',
      idea: 'Walk from `first` to `last` and remember the lowest height so far. Each marker is a possible goal: the best way up to it starts at the lowest marker before it. Keep the largest of these differences.',
      right: 'Every pair of an earlier and a later marker has a goal. When the walk reaches this goal, the lowest height so far is at most as high as the start of the pair. So no pair beats what has been tried.',
      use: 'For a handful of questions, or when the whole path is asked about once. It needs nothing but the list.',
      views: { path: BARS },
      *steps({ heights, calls: all }) {
        const now = [...heights], out = []
        let first = true
        const draw = (at, say, tone = {}, vars = {}, span) => ({ at, say, vars, path: { cells: [...now], tone, span: span ? { stretch: span } : {} } })
        yield draw('start', `Keep the heights of the ${now.length === 1 ? 'one marker' : `${now.length} markers`} in a list.`)
        for (const [verb, a, b] of all) {
          if (verb === 'measure') {
            const old = now[a]
            now[a] = b
            yield draw('measure', `measure ${a} ${b}: marker ${a} had ${old} and has ${b} now.`, { now: [a] })
            out.push(null)
            continue
          }
          const [best, from, to] = wayUp(now, a, b)
          if (first) {
            let low = a, most = 0
            yield draw(['walk', 'low'], `climb ${a} ${b}: marker ${a} has ${now[a]} metres, the lowest height so far.`, { pair: [a] }, { low: now[a], best: 0 }, [a, b])
            for (let i = a + 1; i <= b; i++) {
              if (now[i] < now[low]) { low = i; yield draw(['walk', 'low'], `Marker ${i} has only ${now[i]}. From now on every way up starts here.`, { pair: [low] }, { low: now[low], best: most }, [a, b]) }
              else if (now[i] - now[low] > most) { most = now[i] - now[low]; yield draw(['walk', 'best'], `Marker ${i} has ${now[i]}, and ${now[i]} - ${now[low]} = ${most} is the best so far.`, { pair: [low], now: [i] }, { low: now[low], best: most }, [a, b]) }
            }
          }
          first = false
          yield draw('end', best ? `climb ${a} ${b}: the largest way up is from ${now[from]} to ${now[to]}. The answer is ${best}.` : `climb ${a} ${b}: ${a === b ? 'a single marker has no way up' : 'no later marker is higher than an earlier one'}. The answer is 0.`, best ? { good: [from, to] } : { gone: range(a, b + 1) }, { best }, [a, b])
          out.push(best)
        }
        return out
      },
      code: {
        python: `
class TrailMarkers:
    def __init__(self, heights):
        self.now = list(heights)                            #@ start

    def measure(self, i, height):
        self.now[i] = height                                #@ measure

    def climb(self, first, last):
        low, best = self.now[first], 0
        for i in range(first, last + 1):                    #@ walk
            low = min(low, self.now[i])                     #@ low
            best = max(best, self.now[i] - low)             #@ best
        return best                                         #@ end
`,
        js: `
class TrailMarkers {
  constructor(heights) {
    this.now = [...heights];                                //@ start
  }
  measure(i, height) {
    this.now[i] = height;                                   //@ measure
  }
  climb(first, last) {
    let low = this.now[first], best = 0;
    for (let i = first; i <= last; i++) {                   //@ walk
      low = Math.min(low, this.now[i]);                     //@ low
      best = Math.max(best, this.now[i] - low);             //@ best
    }
    return best;                                            //@ end
  }
}
`,
        java: `
class TrailMarkers {
  private final int[] now;

  TrailMarkers(int[] heights) {
    now = heights.clone();                                  //@ start
  }

  void measure(int i, int height) {
    now[i] = height;                                        //@ measure
  }

  int climb(int first, int last) {
    int low = now[first], best = 0;
    for (int i = first; i <= last; i++) {                   //@ walk
      low = Math.min(low, now[i]);                          //@ low
      best = Math.max(best, now[i] - low);                  //@ best
    }
    return best;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class TrailMarkers {
  vector<int> now;

 public:
  TrailMarkers(const vector<int>& heights) : now(heights) {}  //@ start

  void measure(int i, int height) {
    now[i] = height;                                        //@ measure
  }

  int climb(int first, int last) {
    int low = now[first], best = 0;
    for (int i = first; i <= last; i++) {                   //@ walk
      low = min(low, now[i]);                               //@ low
      best = max(best, now[i] - low);                       //@ best
    }
    return best;                                            //@ end
  }
};
`,
      },
    },
    {
      id: 'three-numbers-per-part',
      name: 'A tree with lowest, highest and best',
      time: 'O(n + q log n)', space: 'O(n)',
      growth: false,
      cost: 'For q calls. A new height joins one part on each of the 18 levels again. A question takes at most two parts from each level.',
      idea: [
        'Each part of the tree keeps three numbers about its markers: the lowest height, the highest height and the best way up inside.',
        'To join a left and a right part, compare three ways up: the best one of the left part, the best one of the right part, and the one that leads over the border. That one starts at the lowest marker on the left and ends at the highest on the right.',
        'A question finds its parts from both ends towards the middle. Those from the left end are added behind what was collected, those from the right end in front of it. At last the two collections are joined.',
      ],
      right: 'The best pair of two neighbouring parts has both markers in the left one, both in the right one, or one in each. In the last case any marker on the left may be paired with any on the right, so the lowest and the highest are the best choice. The order of the parts is kept, so an earlier marker always stays on the left.',
      use: 'When the answer depends on the direction: best trade in a span of days, longest way down, the first thing that follows another one.',
      views: { path: BARS, parts: { type: 'intervals', label: 'lowest, highest and best way up of each part' } },
      *steps({ heights, calls: all }) {
        const now = [...heights], n = now.length, out = []
        let size = 1
        while (size < n) size *= 2
        const wide = (i) => size >> (31 - Math.clz32(i)), from = (i) => i * wide(i) - size, to = (i) => Math.min(n, from(i) + wide(i)) - 1, there = range(1, 2 * size).filter((i) => from(i) < n)
        const three = (i) => { const s = now.slice(from(i), to(i) + 1); return [Math.min(...s), Math.max(...s), wayUp(now, from(i), to(i))[0]] }
        const text = (i) => (from(i) === to(i) ? `${now[from(i)]}` : `${three(i)[0]} ${three(i)[1]} +${three(i)[2]}`)
        const shown = there.map(text)
        const draw = (at, say, tone = {}, cells = {}, vars = {}, span) => ({
          at, say, vars,
          path: { cells: [...now], tone: cells, span: span ? { stretch: span } : {} },
          parts: { bars: there.map((i, k) => [from(i), to(i) + 1, shown[k]]), row: there.map((i) => 31 - Math.clz32(i)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((i) => there.indexOf(i)).filter((i) => i >= 0)])) },
        })
        const root = three(1)
        yield draw('build', `Each part knows its lowest height, its highest and its best way up. The whole path: ${root[0]}, ${root[1]} and ${root[2]}.`, { now: [1] })
        for (const [verb, a, b] of all) {
          if (verb === 'measure') {
            now[a] = b
            const way = []
            for (let i = (size + a) >> 1; i > 0; i >>= 1) way.push(i)
            shown[there.indexOf(size + a)] = `${b}`
            yield draw('leaf', `measure ${a} ${b}: marker ${a} is lowest and highest of its own part.`, { now: [size + a] }, { now: [a] })
            there.forEach((i, k) => { shown[k] = text(i) })
            if (way.length) yield draw('mend', `Join the ${way.length === 1 ? 'part' : `${way.length} parts`} above it again, from below. The whole path has ${three(1)[0]}, ${three(1)[1]} and ${three(1)[2]} now.`, { now: way }, { now: [a] })
            out.push(null)
            continue
          }
          const left = [], right = []
          for (let i = size + a, j = size + b + 1; i < j; i >>= 1, j >>= 1) { if (i & 1) left.push(i++); if (j & 1) right.unshift(--j) }
          const taken = [...left, ...right], [best, start, goal] = wayUp(now, a, b)
          yield draw(['ends', ...(left.length ? ['left'] : []), ...(right.length ? ['right'] : [])], `climb ${a} ${b}: ${taken.length === 1 ? `one part is the whole stretch` : `${taken.length} parts make up the stretch. From left to right: ${taken.map((i) => markers(from(i), to(i))).join(', ')}`}.`, { pair: taken }, {}, {}, [a, b])
          const home = taken.find((i) => from(i) <= start && start <= to(i)), same = home && goal <= to(home)
          yield draw('best', best ? `The best way up goes from ${now[start]} to ${now[goal]}${same ? `, inside ${taken.length === 1 ? 'this part' : `the part of ${markers(from(home), to(home))}`}` : ', from one part into a later one'}. The answer is ${best}.` : `No part has a way up${taken.length > 1 ? ', and none leads from one part into a later one' : ''}. The answer is 0.`, best ? { good: taken.filter((i) => to(i) >= start && from(i) <= goal) } : { gone: taken }, best ? { good: [start, goal] } : {}, { best }, [a, b])
          out.push(best)
        }
        return out
      },
      code: {
        python: `
NONE = 10 ** 9                      # higher than any marker

def joined(a, b):
    low, high, best = a
    low2, high2, best2 = b
    over = high2 - low              # the way up over the border
    if best2 > over:
        over = best2
    if over > best:
        best = over
    return low if low < low2 else low2, high if high > high2 else high2, best

class TrailMarkers:
    def __init__(self, heights):
        self.size = 1
        while self.size < len(heights):
            self.size *= 2
        self.part = [(NONE, -NONE, 0)] * (2 * self.size)
        for i, h in enumerate(heights):                             #@ build
            self.part[self.size + i] = (h, h, 0)                    #@ build
        for i in range(self.size - 1, 0, -1):                       #@ build
            self.part[i] = joined(self.part[2 * i], self.part[2 * i + 1])  #@ build

    def measure(self, i, height):
        i += self.size                                              #@ leaf
        self.part[i] = (height, height, 0)                          #@ leaf
        while i > 1:
            i //= 2                                                 #@ mend
            self.part[i] = joined(self.part[2 * i], self.part[2 * i + 1])  #@ mend

    def climb(self, first, last):
        left = right = (NONE, -NONE, 0)                             #@ ends
        i, j = first + self.size, last + self.size + 1              #@ ends
        while i < j:
            if i % 2:
                left = joined(left, self.part[i])   # behind        #@ left
                i += 1                                              #@ left
            if j % 2:
                j -= 1                                              #@ right
                right = joined(self.part[j], right)  # in front     #@ right
            i //= 2
            j //= 2
        return joined(left, right)[2]                               #@ best
`,
        js: `
const NONE = 1e9;                   // higher than any marker

// Lowest, highest and best way up of two neighbouring parts
const joined = (a, b) => [
  Math.min(a[0], b[0]),
  Math.max(a[1], b[1]),
  Math.max(a[2], b[2], b[1] - a[0]),
];

class TrailMarkers {
  constructor(heights) {
    this.size = 1;
    while (this.size < heights.length) this.size *= 2;
    this.part = new Array(2 * this.size).fill([NONE, -NONE, 0]);
    heights.forEach((h, i) => { this.part[this.size + i] = [h, h, 0]; });  //@ build
    for (let i = this.size - 1; i > 0; i--) this.join(i);           //@ build
  }
  join(i) {
    this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);  //@ mend build
  }
  measure(i, height) {
    let place = i + this.size;                                      //@ leaf
    this.part[place] = [height, height, 0];                         //@ leaf
    while (place > 1) {
      place >>= 1;                                                  //@ mend
      this.join(place);                                             //@ mend
    }
  }
  climb(first, last) {
    let left = [NONE, -NONE, 0], right = [NONE, -NONE, 0];          //@ ends
    let i = first + this.size, j = last + this.size + 1;            //@ ends
    for (; i < j; i >>= 1, j >>= 1) {
      if (i & 1) left = joined(left, this.part[i++]);     // behind    //@ left
      if (j & 1) right = joined(this.part[--j], right);   // in front  //@ right
    }
    return joined(left, right)[2];                                  //@ best
  }
}
`,
        java: `
import java.util.Arrays;

class TrailMarkers {
  private static final int NONE = 1000000000;   // higher than any marker
  private final int[][] part;
  private int size = 1;

  TrailMarkers(int[] heights) {
    while (size < heights.length) size *= 2;
    part = new int[2 * size][];
    Arrays.fill(part, new int[] {NONE, -NONE, 0});
    for (int i = 0; i < heights.length; i++) {                      //@ build
      part[size + i] = new int[] {heights[i], heights[i], 0};       //@ build
    }
    for (int i = size - 1; i > 0; i--) part[i] = joined(part[2 * i], part[2 * i + 1]);  //@ build
  }

  // Lowest, highest and best way up of two neighbouring parts
  private static int[] joined(int[] a, int[] b) {
    int over = b[1] - a[0];
    return new int[] {
      Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.max(over, Math.max(a[2], b[2]))
    };
  }

  void measure(int i, int height) {
    i += size;                                                      //@ leaf
    part[i] = new int[] {height, height, 0};                        //@ leaf
    while (i > 1) {
      i /= 2;                                                       //@ mend
      part[i] = joined(part[2 * i], part[2 * i + 1]);               //@ mend
    }
  }

  int climb(int first, int last) {
    int[] left = {NONE, -NONE, 0}, right = {NONE, -NONE, 0};        //@ ends
    int i = first + size, j = last + size + 1;                      //@ ends
    for (; i < j; i /= 2, j /= 2) {
      if (i % 2 == 1) left = joined(left, part[i++]);     // behind    //@ left
      if (j % 2 == 1) right = joined(part[--j], right);   // in front  //@ right
    }
    return joined(left, right)[2];                                  //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class TrailMarkers {
  static const int NONE = 1000000000;   // higher than any marker
  struct Part { int low = NONE, high = -NONE, best = 0; };
  vector<Part> part;
  int size = 1;

  static Part joined(const Part& a, const Part& b) {
    return {min(a.low, b.low), max(a.high, b.high), max({a.best, b.best, b.high - a.low})};
  }

 public:
  TrailMarkers(const vector<int>& heights) {
    int n = heights.size();
    while (size < n) size *= 2;
    part.resize(2 * size);
    for (int i = 0; i < n; i++) part[size + i] = {heights[i], heights[i], 0};  //@ build
    for (int i = size - 1; i > 0; i--) part[i] = joined(part[2 * i], part[2 * i + 1]);  //@ build
  }

  void measure(int i, int height) {
    i += size;                                                      //@ leaf
    part[i] = {height, height, 0};                                  //@ leaf
    while (i > 1) {
      i /= 2;                                                       //@ mend
      part[i] = joined(part[2 * i], part[2 * i + 1]);               //@ mend
    }
  }

  int climb(int first, int last) {
    Part left, right;                                               //@ ends
    int i = first + size, j = last + size + 1;                      //@ ends
    for (; i < j; i /= 2, j /= 2) {
      if (i % 2) left = joined(left, part[i++]);     // behind      //@ left
      if (j % 2) right = joined(part[--j], right);   // in front    //@ right
    }
    return joined(left, right).best;                                //@ best
  }
};
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes the highest minus the lowest', js: slow('return Math.max(...way) - Math.min(...way);') },
    { name: 'Starts at the lowest marker', js: slow('const low = way.lastIndexOf(Math.min(...way));\n    return Math.max(...way.slice(low)) - way[low];') },
    { name: 'Compares neighbours only', js: slow('let best = 0;\n    for (let i = 1; i < way.length; i++) best = Math.max(best, way[i] - way[i - 1]);\n    return best;') },
    { name: 'Adds up every rise', js: slow('let sum = 0;\n    for (let i = 1; i < way.length; i++) sum += Math.max(0, way[i] - way[i - 1]);\n    return sum;') },
    { name: 'Gives a negative number when it only goes down', js: slow('let low = way[0], best = way.length === 1 ? 0 : -Infinity;\n    for (let i = 1; i < way.length; i++) { best = Math.max(best, way[i] - low); low = Math.min(low, way[i]); }\n    return best;') },
    { name: 'Forgets the way over the border', js: tree({ join: 'Math.max(a[2], b[2], a[0] === a[1] && b[0] === b[1] ? b[1] - a[0] : 0)' }) },
    { name: 'Joins the parts in the order it finds them', js: tree({ right: 'left = joined(left, this.part[--j]);' }) },
    { name: 'Does not mend the tree up to the root', js: tree({ mend: 'if (i > 0) this.part[i] = joined(this.part[2 * i], this.part[2 * i + 1]);' }) },
  ],
  mistakes: [
    { title: 'Highest minus lowest', text: 'The highest marker may come before the lowest one. Then this difference is a way down, and nobody climbs it.', wrong: 'Takes the highest minus the lowest', shows: { heights: [7, 2, 4], calls: [['climb', 0, 2]] } },
    { title: 'Starting at the lowest marker of all', text: 'If it stands near the end, little can follow. The start has to be the lowest marker before each goal.', wrong: 'Starts at the lowest marker', shows: { heights: [3, 9, 1, 4], calls: [['climb', 0, 3]] } },
    { title: 'Parts joined in any order', text: 'A question takes its parts from both ends in turn. For a sum that is harmless. Here left and right mean earlier and later, so the parts from the right end need a collection of their own.', wrong: 'Joins the parts in the order it finds them', shows: { heights: [0, 6, 7, 8, 7, 6, 2, 0], calls: [['climb', 1, 6]] } },
    { title: 'The way over the border', text: 'The best way of a part is not only the better one of its two halves. It may start in the left half and end in the right one.', wrong: 'Forgets the way over the border', shows: { heights: [4, 2, 9, 5], calls: [['climb', 0, 3]] } },
    { title: 'Over the border in the wrong direction', text: 'It is the highest of the right part minus the lowest of the left part. The other way round measures how far the path leads down.' },
  ],
  questions: [
    { q: 'How do you find out which two markers it is?', a: 'Store places next to the heights: where the lowest and the highest marker of a part stand, and the two ends of its best way. Joining two parts copies them together with the numbers.' },
    { q: 'What changes for the longest way down?', a: 'Only the join. The way over the border then is the highest of the left part minus the lowest of the right one. A part can keep both answers at the same time.' },
    { q: 'If the heights never change, does a table of stretches that double work?', a: 'Not as it does for the smallest value. Two stretches overlap there, and the lowest marker of the first could stand behind the highest of the second. The tree has no overlap. It stays right, and it needs no changes either.' },
    { q: 'Would blocks of about 450 markers be enough?', a: 'They would: three numbers for each block, and a question walks through two cut blocks and along up to 450 whole ones. That is about 70 times as much work as in the tree, but the code is shorter.' },
  ],
  related: ['best-stretch-inside-a-range', 'best-day-to-buy-and-sell', 'best-two-of-a-range', 'smallest-value-in-a-range-with-changes'],
}
