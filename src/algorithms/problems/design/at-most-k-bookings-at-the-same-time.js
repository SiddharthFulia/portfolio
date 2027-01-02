const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const span = ([a, b]) => `${a} to ${b}`
const bikesOf = (n) => (n === 1 ? '1 bike' : `${n} bikes`)

// The rules in the plainest form, for the drawings. A booking is [start, end], and the end does not belong to it.
const mostOf = (taken, start, end) => Math.max(0, ...[start, ...taken.map((b) => b[0])].filter((t) => t >= start && t < end).map((t) => taken.filter(([a, b]) => a <= t && t < b).length))
/** One row for each bike: sorted by their beginning, every booking gets the first bike that is back. */
const rowsOf = (taken) => {
  const back = [], rows = []
  for (const i of range(0, taken.length).sort((a, b) => taken[a][0] - taken[b][0])) {
    let bike = back.findIndex((t) => t <= taken[i][0])
    if (bike < 0) bike = back.length
    back[bike] = taken[i][1]
    rows[i] = bike
  }
  return rows
}
const planOf = (taken, wish, tone, fresh = []) => ({
  bars: [...(wish ? [wish] : []), ...taken],
  row: [...(wish ? [0] : []), ...rowsOf(taken).map((r) => r + 1)],
  tone: { ...(wish ? { [tone]: [0] } : {}), ...(fresh.length ? { good: fresh.map((i) => i + (wish ? 1 : 0)) } : {}) },
})
const PLAN = { type: 'intervals', label: 'the request, then a row for each bike' }

// The tree, drawn from 0 to the first power of two that holds all times, and no more than four levels of it.
const spanFor = (calls) => { let s = 8; while (s < Math.max(...calls.map((c) => c[2]))) s *= 2; return s }
/** The parts that make up the time from start to end. */
const partsOf = (start, end, low, high) => {
  if (start >= high || end <= low) return []
  if (start <= low && high <= end) return [[low, high]]
  const mid = (low + high) / 2
  return [...partsOf(start, end, low, mid), ...partsOf(start, end, mid, high)]
}
const growTree = (taken, size) => {
  const cells = [], kids = [], notes = {}, counted = [], at = new Map()
  const grow = (inside, low, high, depth) => {
    const id = cells.length, whole = inside.filter(([a, b]) => a <= low && high <= b).length, rest = inside.filter(([a, b]) => !(a <= low && high <= b) && a < high && low < b)
    cells.push(whole + mostOf(rest, low, high))
    kids.push([])
    notes[id] = `${low}–${high}`
    if (whole) counted.push(id)
    at.set(`${low},${high}`, id)
    if (depth === 3) return id
    const mid = (low + high) / 2
    for (const [a, b] of [[low, mid], [mid, high]]) if (rest.some(([s, e]) => s < b && a < e)) kids[id].push(grow(rest, a, b, depth + 1))
    return id
  }
  grow(taken, 0, size, 0)
  return { cells, kids, notes, counted, at }
}
const treeOf = (taken, size, tone = {}) => {
  const { cells, kids, notes, counted, at } = growTree(taken, size)
  const marked = Object.entries(tone).map(([t, parts]) => [t, parts.map((p) => at.get(p.join(','))).filter((id) => id !== undefined)])
  return { cells, kids, root: 0, notes, tone: { kept: counted.filter((id) => !marked.some(([, ids]) => ids.includes(id))), ...Object.fromEntries(marked) } }
}

const PLAIN = `
class BikeRental {
  constructor(bikes) {
    this.bikes = bikes;
    this.changes = [];     // [time, 1 or -1], sorted      //@ begin
  }
  most(start, end) {
    let count = 0, best = 0;
    for (const [time, by] of this.changes) {               //@ sweep
      if (time >= end) break;                              //@ sweep
      count += by;                                         //@ sweep
      if (time <= start || count > best) best = count;     //@ sweep
    }
    return best;                                           //@ best
  }
  enter(time, by) {
    let i = this.changes.length;
    while (i > 0 && (this.changes[i - 1][0] - time || this.changes[i - 1][1] - by) > 0) i--;
    this.changes.splice(i, 0, [time, by]);                 //@ enter
  }
  book(start, end) {
    if (this.most(start, end) === this.bikes) return false;   //@ refuse
    this.enter(start, 1);                                  //@ enter
    this.enter(end, -1);                                   //@ enter
    return true;
  }
}
`
/** The plain way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), PLAIN.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31012,
  title: 'At most k bookings at the same time',
  known: ['Segment tree'],
  also: ['calendar with at most k overlaps', 'largest number of overlapping bookings', 'segment tree that grows'],
  level: 'hard',
  sections: ['range-queries', 'search-trees'],
  parts: { design: 'ordered-sets', 'range-queries': 'range-updates', 'search-trees': 'sorted-order' },
  tags: ['design', 'segment tree', 'difference array', 'intervals'],
  topics: ['segment-trees', 'trees'],
  about: 'Lend out a few bikes by the hour: accept a booking only if enough are left all the time, and say how many are out at once.',

  task: [
    'A shop lends out `bikes` cargo bikes, all of the same kind. Each request is for one bike from hour `start` to hour `end`, and it needs its answer at once. A bike that comes back at 12 can go out again at 12.',
    'Build the class `BikeRental(bikes)`. `book(start, end)` accepts a request if at no moment more bikes would be out than the shop has, and returns `true`. Otherwise it returns `false` and enters nothing.',
    '`most(start, end)` returns how many bikes are out at the busiest moment from `start` to just before `end`, by all bookings accepted so far. In both methods `start` is smaller than `end`.',
  ],
  call: {
    kind: 'class',
    name: 'BikeRental',
    takes: {
      bikes: { type: 'int', label: 'Bikes in the shop', min: 1, max: 10000, most: 5 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 40000, most: 10 },
    },
    does: { book: { takes: { start: 'int', end: 'int' }, gives: 'bool' }, most: { takes: { start: 'int', end: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const odd = calls.find(([, a, b]) => a >= b)
      if (odd) return `The time from ${odd[1]} to ${odd[2]} has no length. The end has to come after the start.`
    },
  },
  examples: [
    { in: { bikes: 2, calls: [['book', 1, 3], ['book', 4, 7], ['book', 2, 5], ['book', 2, 4], ['most', 0, 8], ['book', 3, 4], ['most', 3, 5], ['book', 5, 8], ['book', 6, 8], ['most', 7, 8]] }, out: [true, true, true, false, 2, true, 2, true, false, 1], why: '2 to 5 meets both bookings before it, but one after the other, so two bikes will do. From 2 to 3 both are out, and 2 to 4 is refused. At 3 one comes back, so 3 to 4 is fine.' },
    { in: { bikes: 3, calls: [['book', 0, 5], ['book', 0, 5], ['book', 0, 5], ['book', 4, 6], ['book', 5, 6], ['most', 5, 6], ['most', 4, 6]] }, out: [true, true, true, false, true, 1, 3], why: 'All three bikes are out until 5. 4 to 6 is refused, and it does not count from 5 to 6 either. So only one bike is out then.' },
  ],
  limits: [
    { is: 'Up to 40,000 calls', so: 'Adding up all beginnings and ends in each call takes hundreds of millions of steps.' },
    { is: 'Hours from 0 to 1,000,000,000', so: 'You cannot keep a number for each hour. But only the hours around some booking differ from 0.' },
    { is: '1 to 10,000 bikes', so: 'Comparing a request with each bike is no way out either.' },
  ],
  hints: [
    'What counts is not how many bookings a request meets, but how many of them run at the same moment.',
    'The number of bikes that are out changes only when a booking begins or ends. Write +1 and -1 at these times, sorted. How do you get the number at any moment from that?',
    'Now imagine the numbers of all hours in a list. `book` adds 1 to a whole range and `most` wants the largest number in a range. Which tree does both, and which of its nodes do you need if hardly any hour is booked?',
  ],
  asks: {
    views: { plan: PLAN },
    *steps() {
      const draw = (say, taken, wish, tone, fresh) => ({ say, plan: planOf(taken, wish, tone, fresh) })
      const two = [[1, 3], [4, 7]], three = [...two, [2, 5]], four = [...three, [3, 4]]
      yield draw('The shop has two bikes. One booking goes from 1 to 3, another from 4 to 7. A single bike could do both.', two)
      yield draw('2 to 5 meets both of them. But at no moment all three run together, so it is accepted.', two, [2, 5], 'now')
      yield draw('Now somebody wants a bike from 2 to 4. From 2 to 3 both are out, so the answer is false.', three, [2, 4], 'bad')
      yield draw('3 to 4 is fine. At 3 a bike comes back, and it can go out again at once.', three, [3, 4], 'now')
      yield draw('From 3 to 5 two bikes are out at the busiest moment. From 5 to 7 it is only one.', four, null, null, [1, 2, 3])
    },
  },
  hidden: [
    { name: 'A single booking', in: { bikes: 1, calls: [['book', 0, MOST]] }, breaks: 'A list with a place for each hour. This one booking covers a billion of them.' },
    { name: 'Nothing is booked yet', in: { bikes: 10000, calls: [['most', 0, 9], ['book', 4, 5], ['most', 5, 9], ['most', 0, 9]] }, breaks: 'Searching for the largest number where there is none. Nobody is out then, and that is 0.' },
    { name: 'The end does not count', in: { bikes: 1, calls: [['book', 5, 9], ['book', 2, 5], ['book', 9, 12], ['book', 4, 6], ['most', 9, 10]] }, breaks: 'Comparing with <= where it has to be <. 2 to 5 and 9 to 12 only touch the booking in between.', catches: ['Takes the end for a part of the booking'] },
    { name: 'A refused booking leaves no trace', in: { bikes: 1, calls: [['book', 10, 20], ['book', 15, 30], ['most', 20, 30], ['book', 20, 25]] }, breaks: 'Entering the booking first and never taking it out again. From 20 on the bike is free.', catches: ['Keeps refused bookings'] },
    { name: 'Meets three, one after the other', in: { bikes: 2, calls: [['book', 0, 2], ['book', 3, 5], ['book', 6, 8], ['book', 1, 7], ['most', 0, 8], ['book', 4, 5]] }, breaks: 'Counting the bookings that a request meets. 1 to 7 meets three, but never two at the same moment.', catches: ['Counts all bookings that meet the new one'] },
    { name: 'The busy time lies in the middle', in: { bikes: 2, calls: [['book', 40, 50], ['book', 44, 60], ['book', 10, 90], ['book', 10, 44], ['most', 0, 99], ['most', 50, 70]] }, breaks: 'Looking only at the first hour of a request. At 10 both bikes are there, but from 44 to 50 both are out.', catches: ['Looks only at the beginning', 'Forgets what began earlier'] },
    { name: 'The latest hours', in: { bikes: 2, calls: [['book', MOST - 2, MOST], ['book', 0, MOST], ['most', MOST - 1, MOST], ['book', 500000000, MOST - 1], ['most', 0, 1]] }, breaks: 'A tree that ends before 1,000,000,000, or a middle worked out as half of a sum beyond 32 bits.' },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only with many bookings that begin and end inside of each other.', catches: ['Counts all bookings that meet the new one', 'Takes the end for a part of the booking', 'Keeps refused bookings', 'Looks only at the beginning', 'Forgets what began earlier'] },
    { name: 'Largest size, many questions', size: 40000, make: 'worst', breaks: 'Going through all beginnings and ends for each call. 27,000 times 26,000 of them is 700 million steps.', catches: ['sorted-changes'] },
    { name: 'Largest size, by chance', size: 40000, make: (r, n) => ({ bikes: 40, calls: r.list(n, (i) => { const a = r.int(0, 900000000); return i % 10 < 3 ? ['book', a, a + r.int(1, 5000000)] : ['most', r.int(0, 300000000), MOST - r.int(0, 100000000)] }) }), breaks: 'Going through all beginnings and ends for each call. Here some requests are refused in between.', catches: ['sorted-changes: python, java, cpp'], near: ['sorted-changes: js'] },
  ],
  random(r, n = r.int(6, 9)) {
    const small = n <= 10, last = small ? 8 : 3000
    return { bikes: small ? r.int(1, 3) : 8, calls: r.list(n, () => { const a = r.int(0, last - 1); return [r.chance(small ? 0.7 : 0.5) ? 'book' : 'most', a, r.int(a + 1, small ? last : Math.min(last, a + 120))] }) }
  },
  worst(n) {
    const books = Math.ceil(n / 3)
    return { bikes: 10000, calls: range(0, n).map((i) => { const a = (i * 387420489) % 990000000; return i < books ? ['book', a, a + 1 + ((i * 7919) % 9000000)] : ['most', i, MOST - i] }) }
  },

  approaches: [
    {
      id: 'sorted-changes',
      name: 'Sorted beginnings and ends',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Every accepted booking adds two entries, and each call goes through all of them up to its end. With 13,000 bookings that is up to 26,000 entries for one answer.',
      idea: [
        'The number of bikes that are out changes only at a beginning or an end. Keep these times sorted, with +1 for a beginning and -1 for an end. At the same time the -1 comes first.',
        'To answer `most`, go through the entries from the front and add up. The sum after the last entry up to `start` says how many are out at `start`. From there on keep the largest sum, and stop at `end`.',
        'For `book`, ask for the largest number in the same way. If it is smaller than the number of bikes, enter the two changes.',
      ],
      right: 'After all entries up to a time t, the sum is the number of bookings that have begun minus those that have ended, and that is exactly how many run at t. Between two entries nothing changes. So the largest sum among `start` and the entries behind it is the largest number at any moment.',
      use: 'For a few thousand bookings, or if you need the largest number only once at the end: then one sweep does it.',
      views: { plan: PLAN, changes: { type: 'map', label: 'changes, sorted by time' } },
      *steps({ bikes, calls }) {
        const taken = [], out = []
        const changes = () => { const all = new Map(); taken.forEach(([a, b]) => { all.set(a, [...(all.get(a) ?? []), '+1']); all.set(b, ['-1', ...(all.get(b) ?? [])]) }); return [...all].sort((x, y) => x[0] - y[0]) }
        const draw = (at, say, wish, tone, mark = {}, fresh) => ({ at, say, vars: {}, plan: planOf(taken, wish, tone, fresh), changes: { pairs: changes().map(([t, by]) => [t, by.join(' ')]), tone: mark } })
        yield draw('begin', `The shop has ${bikesOf(bikes)}. Nothing is booked, so there are no changes.`)
        for (const [verb, a, b] of calls) {
          const most = mostOf(taken, a, b), seen = changes().map((c) => c[0]).filter((t) => t < b), before = seen.filter((t) => t <= a), inside = seen.filter((t) => t > a)
          const now = mostOf(taken, a, a + 1), sums = inside.map((t) => mostOf(taken, t, t + 1))
          const swept = !seen.length ? `no entry lies before ${b}, so nobody is out yet.` : `at ${a} the sum is ${now}${inside.length ? `, then ${sums.length > 8 ? `up to ${Math.max(...sums)}` : sums.join(', ')}` : ', and no entry follows before the end'}.`
          const tone = { ...(before.length ? { kept: before } : {}), ...(inside.length ? { pair: inside } : {}) }
          if (verb === 'most') {
            out.push(most)
            yield draw([...(seen.length ? ['sweep'] : []), 'best'], `\`most(${a}, ${b})\`: ${swept} ${seen.length ? `The largest is ${most}.` : 'The answer is 0.'}`, [a, b], 'pair', tone)
            continue
          }
          const full = most === bikes
          out.push(!full)
          yield draw([...(seen.length ? ['sweep'] : []), ...(full ? ['refuse'] : [])], `\`book(${a}, ${b})\`: ${swept} ${full ? `${bikes === 1 ? 'The only bike is' : `All ${bikes} are`} out at some moment, so false.` : 'A bike is left all the time.'}`, [a, b], full ? 'bad' : 'now', tone)
          if (full) continue
          taken.push([a, b])
          yield draw('enter', `The booking is entered: +1 at ${a} and -1 at ${b}.`, null, null, { now: [a, b] }, [taken.length - 1])
        }
        yield draw([], 'All calls are answered. Each one added up from the first entry on.')
        return out
      },
      code: {
        python: `
from bisect import insort

class BikeRental:
    def __init__(self, bikes):
        self.bikes = bikes
        self.changes = []      # (time, 1 or -1), sorted      #@ begin

    def most(self, start, end):
        count = best = 0
        for time, by in self.changes:            #@ sweep
            if time >= end:                      #@ sweep
                break                            #@ sweep
            count += by                          #@ sweep
            if time <= start or count > best:    #@ sweep
                best = count                     #@ sweep
        return best                              #@ best

    def book(self, start, end):
        if self.most(start, end) == self.bikes:
            return False                         #@ refuse
        insort(self.changes, (start, 1))         #@ enter
        insort(self.changes, (end, -1))          #@ enter
        return True
`,
        js: PLAIN,
        java: `
import java.util.*;

class BikeRental {
  private final int bikes;
  private final TreeMap<Integer, Integer> changes = new TreeMap<>();   //@ begin

  BikeRental(int bikes) { this.bikes = bikes; }

  int most(int start, int end) {
    int count = 0, best = 0;
    for (Map.Entry<Integer, Integer> change : changes.entrySet()) {   //@ sweep
      if (change.getKey() >= end) break;         //@ sweep
      count += change.getValue();                //@ sweep
      if (change.getKey() <= start || count > best) best = count;   //@ sweep
    }
    return best;                                 //@ best
  }

  boolean book(int start, int end) {
    if (most(start, end) == bikes) return false;   //@ refuse
    changes.merge(start, 1, Integer::sum);       //@ enter
    changes.put(end, changes.getOrDefault(end, 0) - 1);   //@ enter
    return true;
  }
}
`,
        cpp: `
#include <map>
using namespace std;

class BikeRental {
  int bikes;
  map<int, int> changes;                         //@ begin

 public:
  BikeRental(int bikes) : bikes(bikes) {}

  int most(int start, int end) {
    int count = 0, best = 0;
    for (const auto& [time, by] : changes) {     //@ sweep
      if (time >= end) break;                    //@ sweep
      count += by;                               //@ sweep
      if (time <= start || count > best) best = count;   //@ sweep
    }
    return best;                                 //@ best
  }

  bool book(int start, int end) {
    if (most(start, end) == bikes) return false;   //@ refuse
    changes[start]++;                            //@ enter
    changes[end]--;                              //@ enter
    return true;
  }
};
`,
      },
    },
    {
      id: 'tree-that-grows',
      name: 'A tree that grows where somebody books',
      time: 'O(n log t)', space: 'O(n log t)',
      growth: false,
      cost: 'For n calls and t possible hours. The tree is 30 levels deep, and a call passes at most four nodes on each of them. An accepted booking makes about 60 new nodes at first, and fewer later on.',
      idea: [
        'Think of a segment tree over all hours: the root stands for 0 to 2^30, and each node has two children for its two halves. It would be far too large, so **a node is made only when a booking needs it**. A missing one means that nobody has booked anything there.',
        'Each node keeps two numbers: how many bookings cover it as a whole (`more`), and the largest number of bikes out inside of it (`top`).',
        'To enter a booking, go down from the root. A node that lies fully inside gets 1 more on both numbers, and nothing below it is touched. Above, `top` is `more` plus the larger `top` of both children.',
        '`most` goes the same way: a node fully inside answers with its `top`, a missing one with 0. On the way back each node adds its `more`.',
      ],
      right: 'A booking is split into parts, each counted at one node. An hour is covered by exactly the bookings counted at the nodes from the root down to it. So the number at this hour is the sum of `more` on that way, and `top` of a node is the largest such sum from this node on down. The nodes above a part add what covers it as a whole.',
      use: 'Whenever ranges over a huge line get values and questions come in between. If all times are known before, number them from 0 on and take a tree of fixed size.',
      views: { plan: PLAN, tree: { type: 'tree', label: 'most bikes out, violet: counted here' } },
      *steps({ bikes, calls }) {
        const taken = [], out = [], size = spanFor(calls)
        const draw = (at, say, wish, tone, mark = {}, fresh) => ({ at, say, vars: {}, plan: planOf(taken, wish, tone, fresh), tree: treeOf(taken, size, mark) })
        yield draw('begin', `The root alone, for all hours up to 2^30. Only its part from 0 to ${size} is drawn${size > 8 ? ', the lowest levels are left out' : ''}.`)
        for (const [verb, a, b] of calls) {
          const most = mostOf(taken, a, b), parts = partsOf(a, b, 0, size), known = growTree(taken, size).at
          const there = parts.filter((p) => known.has(p.join(',')))
          const made = parts.length > 4 ? `${parts.length} parts make up this time` : parts.length === 1 ? `${span(parts[0])} is a node of its own` : `${list(parts.map(span))} make up this time`
          const at = [...(there.length ? ['whole'] : []), ...(there.length < parts.length ? ['nobody'] : []), 'back']
          if (verb === 'most') {
            out.push(most)
            yield draw(at, `\`most(${a}, ${b})\`: ${made}. ${most ? `With what is counted above, the largest number is ${most}` : 'Nobody has booked anything there, so 0'}.`, [a, b], 'pair', { pair: there })
            continue
          }
          const full = most === bikes
          out.push(!full)
          yield draw([...at, ...(full ? ['refuse'] : [])], `\`book(${a}, ${b})\`: ${made}. ${full ? `There ${bikes === 1 ? 'the only bike is' : `all ${bikes} are`} out at some moment, so false.` : most ? `At most ${most} ${most === 1 ? 'is' : 'are'} out there, so a bike is left.` : 'Nobody is out there.'}`, [a, b], full ? 'bad' : 'now', { [full ? 'bad' : 'pair']: there })
          if (full) continue
          taken.push([a, b])
          const fresh = growTree(taken, size).at.size - known.size
          yield draw(['cover', ...(fresh ? ['grow'] : []), 'above'], `${parts.length > 4 ? 'All these parts count' : `${list(parts.map(span))} ${parts.length === 1 ? 'counts' : 'count'}`} one more. ${fresh ? `${fresh === 1 ? 'One node was' : `${fresh} nodes were`} missing and ${fresh === 1 ? 'is' : 'are'} made on the way.` : 'All nodes were there already.'} The largest numbers above follow.`, null, null, { now: parts }, [taken.length - 1])
        }
        yield draw([], 'All calls are answered. Hours without bookings never got a node.')
        return out
      },
      code: {
        python: `
SPAN = 1 << 30          # more than any hour

class BikeRental:
    def __init__(self, bikes):
        self.bikes = bikes
        self.left, self.right = [0, 0], [0, 0]   # node 0 stands for a missing one
        self.more, self.top = [0, 0], [0, 0]     #@ begin

    def ask(self, node, low, high, start, end):
        if node == 0:
            return 0                             #@ nobody
        if start <= low and high <= end:
            return self.top[node]                #@ whole
        mid, best = (low + high) // 2, 0
        if start < mid:
            best = self.ask(self.left[node], low, mid, start, end)
        if end > mid:
            best = max(best, self.ask(self.right[node], mid, high, start, end))
        return self.more[node] + best            #@ back

    def child(self, side, node):
        if side[node] == 0:
            side[node] = len(side)               #@ grow
            for numbers in (self.left, self.right, self.more, self.top):   #@ grow
                numbers.append(0)                #@ grow
        return side[node]

    def add(self, node, low, high, start, end):
        if start <= low and high <= end:
            self.more[node] += 1                 #@ cover
            self.top[node] += 1                  #@ cover
            return
        mid = (low + high) // 2
        if start < mid:
            self.add(self.child(self.left, node), low, mid, start, end)
        if end > mid:
            self.add(self.child(self.right, node), mid, high, start, end)
        below = max(self.top[self.left[node]], self.top[self.right[node]])   #@ above
        self.top[node] = self.more[node] + below   #@ above

    def most(self, start, end):
        return self.ask(1, 0, SPAN, start, end)

    def book(self, start, end):
        if self.most(start, end) == self.bikes:
            return False                         #@ refuse
        self.add(1, 0, SPAN, start, end)
        return True
`,
        js: `
const SPAN = 2 ** 30;   // more than any hour
const fresh = () => ({ left: null, right: null, more: 0, top: 0 });

class BikeRental {
  constructor(bikes) {
    this.bikes = bikes;
    this.root = fresh();                         //@ begin
  }
  ask(node, low, high, start, end) {
    if (!node) return 0;                         //@ nobody
    if (start <= low && high <= end) return node.top;   //@ whole
    const mid = (low + high) / 2;
    let best = 0;
    if (start < mid) best = this.ask(node.left, low, mid, start, end);
    if (end > mid) best = Math.max(best, this.ask(node.right, mid, high, start, end));
    return node.more + best;                     //@ back
  }
  add(node, low, high, start, end) {
    if (start <= low && high <= end) {
      node.more++;                               //@ cover
      node.top++;                                //@ cover
      return;
    }
    const mid = (low + high) / 2;
    if (start < mid) {
      node.left ??= fresh();                     //@ grow
      this.add(node.left, low, mid, start, end);
    }
    if (end > mid) {
      node.right ??= fresh();                    //@ grow
      this.add(node.right, mid, high, start, end);
    }
    const left = node.left?.top ?? 0, right = node.right?.top ?? 0;   //@ above
    node.top = node.more + Math.max(left, right);   //@ above
  }
  most(start, end) {
    return this.ask(this.root, 0, SPAN, start, end);
  }
  book(start, end) {
    if (this.most(start, end) === this.bikes) return false;   //@ refuse
    this.add(this.root, 0, SPAN, start, end);
    return true;
  }
}
`,
        java: `
class BikeRental {
  private static final int SPAN = 1 << 30;       // more than any hour

  private static class Node {
    Node left, right;
    int more, top;
  }

  private final int bikes;
  private final Node root = new Node();          //@ begin

  BikeRental(int bikes) { this.bikes = bikes; }

  private int ask(Node node, int low, int high, int start, int end) {
    if (node == null) return 0;                  //@ nobody
    if (start <= low && high <= end) return node.top;   //@ whole
    int mid = low + (high - low) / 2, best = 0;
    if (start < mid) best = ask(node.left, low, mid, start, end);
    if (end > mid) best = Math.max(best, ask(node.right, mid, high, start, end));
    return node.more + best;                     //@ back
  }

  private void add(Node node, int low, int high, int start, int end) {
    if (start <= low && high <= end) {
      node.more++;                               //@ cover
      node.top++;                                //@ cover
      return;
    }
    int mid = low + (high - low) / 2;
    if (start < mid) {
      if (node.left == null) node.left = new Node();     //@ grow
      add(node.left, low, mid, start, end);
    }
    if (end > mid) {
      if (node.right == null) node.right = new Node();   //@ grow
      add(node.right, mid, high, start, end);
    }
    int left = node.left == null ? 0 : node.left.top;      //@ above
    int right = node.right == null ? 0 : node.right.top;   //@ above
    node.top = node.more + Math.max(left, right);          //@ above
  }

  int most(int start, int end) { return ask(root, 0, SPAN, start, end); }

  boolean book(int start, int end) {
    if (most(start, end) == bikes) return false;   //@ refuse
    add(root, 0, SPAN, start, end);
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class BikeRental {
  static constexpr int SPAN = 1 << 30;           // more than any hour
  struct Node { int left = 0, right = 0, more = 0, top = 0; };
  int bikes;
  vector<Node> nodes;                            // node 0 stands for a missing one

  int fresh() {
    int number = nodes.size();
    nodes.emplace_back();
    return number;
  }

  int ask(int node, int low, int high, int start, int end) {
    if (node == 0) return 0;                     //@ nobody
    if (start <= low && high <= end) return nodes[node].top;   //@ whole
    int mid = low + (high - low) / 2, best = 0;
    if (start < mid) best = ask(nodes[node].left, low, mid, start, end);
    if (end > mid) best = max(best, ask(nodes[node].right, mid, high, start, end));
    return nodes[node].more + best;              //@ back
  }

  void add(int node, int low, int high, int start, int end) {
    if (start <= low && high <= end) {
      nodes[node].more++;                        //@ cover
      nodes[node].top++;                         //@ cover
      return;
    }
    int mid = low + (high - low) / 2;
    if (start < mid) {
      if (!nodes[node].left) nodes[node].left = fresh();     //@ grow
      add(nodes[node].left, low, mid, start, end);
    }
    if (end > mid) {
      if (!nodes[node].right) nodes[node].right = fresh();   //@ grow
      add(nodes[node].right, mid, high, start, end);
    }
    Node& here = nodes[node];
    here.top = here.more + max(nodes[here.left].top, nodes[here.right].top);   //@ above
  }

 public:
  BikeRental(int bikes) : bikes(bikes), nodes(2) {}   //@ begin

  int most(int start, int end) { return ask(1, 0, SPAN, start, end); }

  bool book(int start, int end) {
    if (most(start, end) == bikes) return false;   //@ refuse
    add(1, 0, SPAN, start, end);
    return true;
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts all bookings that meet the new one', js: flaw(['this.changes = [];', 'this.changes = [];\n    this.all = [];'], ['this.most(start, end) === this.bikes', 'this.all.filter(([a, b]) => a < end && start < b).length >= this.bikes'], ['this.enter(start, 1);', 'this.all.push([start, end]);\n    this.enter(start, 1);']) },
    { name: 'Takes the end for a part of the booking', js: flaw(['if (time >= end) break;', 'if (time > end) break;']) },
    { name: 'Keeps refused bookings', js: flaw(['if (this.most(start, end) === this.bikes) return false;', 'const full = this.most(start, end) >= this.bikes;'], ['return true;', 'return !full;']) },
    { name: 'Looks only at the beginning', js: flaw(['if (time >= end) break;', 'if (time > start) break;']) },
    { name: 'Forgets what began earlier', js: flaw(['count += by;', 'if (time < start) continue;\n      count += by;']) },
  ],
  mistakes: [
    { title: 'Meeting is not enough', text: 'A long request can meet ten bookings that follow one another, and still one bike does them all. What counts is how many run at the same moment, and that can only change where one of them begins.', wrong: 'Counts all bookings that meet the new one', shows: { bikes: 2, calls: [['book', 0, 2], ['book', 3, 5], ['book', 1, 4]] } },
    { title: 'The last hour', text: 'A booking from 3 to 6 is out at 3, 4 and 5, but not at 6. So stop at the first entry at `end`, not behind it, and at the same time let the -1 come before the +1.', wrong: 'Takes the end for a part of the booking', shows: { bikes: 1, calls: [['book', 6, 8], ['book', 3, 6]] } },
    { title: 'Only the first hour', text: 'That a bike is there at `start` does not mean it is there until `end`. Other bookings may begin in between, so you need the largest number over the whole time.', wrong: 'Looks only at the beginning', shows: { bikes: 1, calls: [['book', 4, 5], ['book', 2, 7]] } },
    { title: 'Passing everything down', text: 'The tree could also hand each `more` down to the children whenever it goes there. Here this only costs time and makes nodes for nothing. It is enough to add `more` on the way back up.' },
  ],
  questions: [
    { q: 'Who gets which bike?', a: 'If at no moment more bookings run than there are bikes, the bikes can always be handed out: go through the bookings by their beginning and give each one a bike that is back. But do that only on the day itself, because a later booking can change who gets which.' },
    { q: 'How would you take a booking back?', a: 'Add -1 to the same range. The booking is split into the same parts as before, so the same nodes count one less. You only have to know that this booking was accepted.' },
    { q: 'How large does the tree get?', a: 'Each booking goes down two ways of 30 levels and counts at nodes beside them. The upper levels are soon there for all, so 40,000 bookings at random times make between one and two million nodes. A tree over all hours would have two billion.' },
    { q: 'Is there a way without the huge range of hours?', a: 'Yes, a balanced search tree over the beginnings and ends. Each node keeps the sum of the changes below it and the largest sum from the left. Then its size depends on the bookings only, but it has to be balanced when entries come.' },
  ],
  related: ['room-for-one-more-booking', 'room-on-the-shelves-for-a-whole-set', 'add-to-a-range-ask-for-a-range', 'merge-overlapping-intervals', 'set-of-number-ranges'],
}
