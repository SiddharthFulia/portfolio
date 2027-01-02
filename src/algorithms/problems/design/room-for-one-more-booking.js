const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([a, b]) => `${a} to ${b}`
// Drawn by lot in the solution. Here they are fixed, so that the drawing is the same each time.
const LOTS = [50, 72, 31, 64, 45, 18, 90, 27, 56, 9, 81, 38]
const TIMELINE = { type: 'intervals', label: 'above the request, below what is accepted' }
// A short bar goes without its hours: they would lie on the next one, and the scale tells them.
const timelineOf = (calls) => {
  const unit = 268 / Math.max(1, Math.max(...calls.map((c) => c[2])) - Math.min(...calls.map((c) => c[1])))
  return (...state) => timeline(unit, ...state)
}
const timeline = (unit, taken, ask, askTone, tones = {}) => ({
  bars: [...taken.map(([a, b]) => { const text = `${a}–${b}`; return [a, b, (b - a) * unit > text.length * 7.6 + 12 ? text : ''] }), ...(ask ? [[...ask, `${ask[0]}–${ask[1]}`]] : [])],
  row: [...taken.map(() => 1), ...(ask ? [0] : [])],
  tone: { ...tones, ...(ask ? { [askTone]: [...(tones[askTone] ?? []), taken.length] } : {}) },
})

export default {
  rank: 639,
  title: 'Room for one more booking',
  known: ['interval calendar', 'treap'],
  also: ['my calendar i', 'calendar booking', 'accept bookings that do not overlap'],
  level: 'medium',
  sections: ['search-trees'],
  tags: ['design', 'intervals', 'binary search', 'tree'],
  topics: ['bst', 'balanced-trees', 'greedy-intervals'],
  about: 'A hall is lent out by the hour. Say yes to each request that disturbs nobody, without going through the whole diary.',

  task: [
    'A village lends out its hall. The requests come one after another, and each one needs its answer at once. Build a class `HallPlan` with one call: `book(start, end)` asks for the hall from hour `start` to hour `end`, and `start` is always smaller than `end`.',
    'If nobody who was accepted before has the hall during that time, enter the booking and return `true`. If not, return `false` and enter nothing. Where one group leaves at 12, the next may come at 12.',
  ],
  call: {
    kind: 'class',
    name: 'HallPlan',
    takes: { calls: { type: 'calls', label: 'Requests, one after the other', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 9 } },
    does: { book: { takes: { start: 'int', end: 'int' }, gives: 'bool' } },
    valid({ calls }) {
      const odd = calls.find(([, a, b]) => a >= b)
      if (odd) return `The booking from ${odd[1]} to ${odd[2]} has no length. The end has to come after the start.`
    },
  },
  examples: [
    { in: { calls: [['book', 9, 12], ['book', 14, 16], ['book', 11, 13], ['book', 12, 14], ['book', 19, 20], ['book', 18, 21], ['book', 16, 18], ['book', 6, 9]] }, out: [true, true, false, true, true, false, true, true], why: '11 to 13 would meet 9 to 12. As it was refused, 12 to 14 fits exactly into the gap. 18 to 21 lies all around 19 to 20.' },
    { in: { calls: [['book', 5, 8], ['book', 5, 8], ['book', 6, 7], ['book', 2, 6], ['book', 2, 5]] }, out: [true, false, false, false, true], why: 'The same time again, a part of it, and a time that reaches into it are refused. 2 to 5 ends just when the other one begins.' },
    { in: { calls: [['book', 10, 20], ['book', 30, 40], ['book', 15, 35], ['book', 20, 30], ['book', 0, 10]] }, out: [true, true, false, true, true], why: '15 to 35 meets both bookings. 20 to 30 fills the gap and touches both ends.' },
  ],
  limits: [
    { is: 'Up to 20,000 requests', so: 'Compared with every booking before it, the last request alone takes 20,000 steps, all together 200 million.' },
    { is: 'Hours from 0 to 1,000,000,000', so: 'A list with one place for each hour is out of the question.' },
  ],
  hints: [
    'When exactly do two bookings disturb each other? Say it with two comparisons of starts and ends.',
    'None of the accepted bookings meets another one. If the last one before you has ended in time, what about all those before that one?',
    'So you need two bookings only: the last that begins no later than yours, and the first that begins after it. In which order would you keep the bookings to find these two quickly?',
  ],
  asks: {
    views: { hall: TIMELINE },
    *steps({ calls }) {
      const timeline = timelineOf(calls), draw = (say, taken, ask, tone, tones, vars = {}) => ({ say, vars, hall: timeline(taken, ask, tone, tones) })
      const two = [[9, 12], [14, 16]], more = [[9, 12], [12, 14], [14, 16], [19, 20]]
      yield draw('Two groups have the hall, from 9 to 12 and from 14 to 16.', two)
      yield draw('Somebody asks for 11 to 13. From 11 to 12 the hall is taken, so the answer is false.', two, [11, 13], 'bad', { now: [0] }, { answer: false })
      yield draw('12 to 14 is free: one group leaves at 12, and the next comes at 14. The answer is true.', two, [12, 14], 'good', {}, { answer: true })
      yield draw('What was refused is not entered. What was accepted stays and is never moved.', more, null, null, { good: [1] })
      yield draw('18 to 21 is refused. At 18 and at 21 the hall is free, but somebody has it in between.', more, [18, 21], 'bad', { now: [3] }, { answer: false })
      yield draw('Each request gets its answer before the next one comes. So they cannot be sorted first.', more)
    },
  },
  hidden: [
    { name: 'One request', in: { calls: [['book', 3, 4]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Hour after hour', in: { calls: [['book', 1, 2], ['book', 2, 3], ['book', 3, 4], ['book', 4, 5], ['book', 5, 6]] }, breaks: 'Code that takes touching for a clash.', catches: ['Takes touching for a clash'] },
    { name: 'From late to early', in: { calls: [['book', 50, 60], ['book', 40, 50], ['book', 30, 41], ['book', 30, 40], ['book', 20, 30]] }, breaks: 'Code that asks only the neighbour before.', catches: ['Takes touching for a clash', 'Writes down refused requests too', 'Asks only the neighbour before'] },
    { name: 'All around everything', in: { calls: [['book', 10, 12], ['book', 20, 22], ['book', 30, 32], ['book', 5, 40], ['book', 12, 20]] }, breaks: 'Code that asks only whether start or end lies inside a booking.', catches: ['Takes touching for a clash', 'Asks only whether start or end lies inside a booking', 'Writes down refused requests too', 'Asks only the neighbour before'] },
    { name: 'Meets only the one before', in: { calls: [['book', 10, 20], ['book', 30, 40], ['book', 19, 25], ['book', 20, 25]] }, breaks: 'Code that writes down refused requests too.', catches: ['Takes touching for a clash', 'Writes down refused requests too'] },
    { name: 'Meets only the one after', in: { calls: [['book', 10, 20], ['book', 30, 40], ['book', 25, 31], ['book', 25, 30]] }, breaks: 'Code that asks only the neighbour before, or that writes down refused requests too.', catches: ['Takes touching for a clash', 'Writes down refused requests too', 'Asks only the neighbour before'] },
    { name: 'Same start, other end', in: { calls: [['book', 7, 9], ['book', 7, 8], ['book', 7, 15], ['book', 9, 10], ['book', 6, 7]] }, breaks: 'Code that takes touching for a clash, or that writes down refused requests too.', catches: ['Takes touching for a clash', 'Writes down refused requests too'] },
    { name: 'A refused one blocks nobody', in: { calls: [['book', 5, 10], ['book', 8, 30], ['book', 12, 14], ['book', 20, 25]] }, breaks: 'Code that writes down refused requests too.', catches: ['Writes down refused requests too'] },
    { name: 'Everybody asks a second time', in: { calls: [...[40, 10, 60, 25, 50, 5, 70, 30, 45, 20, 65, 15].map((x) => ['book', x, x + 3]), ...[5, 10, 15, 20, 25, 30, 40, 45, 50, 60, 65, 70].map((x) => ['book', x + 1, x + 2]), ['book', 33, 40]] }, breaks: 'Code that takes touching for a clash.', catches: ['Takes touching for a clash'] },
    { name: 'The whole time at once', in: { calls: [['book', 0, 1000000000], ['book', 5, 6], ['book', 999999999, 1000000000]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that asks only whether start or end lies inside a booking, or that asks only the neighbour before.', catches: ['Takes touching for a clash', 'Asks only whether start or end lies inside a booking', 'Asks only the neighbour before'], near: ['compare-with-every-booking'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.', near: ['compare-with-every-booking: python'] },
  ],
  random(r, n = r.int(4, 9)) {
    if (n > 9) return { calls: r.list(n, () => { const a = r.int(0, 990000000); return ['book', a, a + r.int(1, Math.ceil(400000000 / n))] }) }
    return { calls: r.list(n, () => { const a = r.int(0, 20); return ['book', a, a + r.int(1, 5)] }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => ['book', 3 * (n - i), 3 * (n - i) + 2]) }),

  approaches: [
    {
      id: 'compare-with-every-booking',
      name: 'Compare with every accepted booking',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n requests in total. Entering is quick, but looking takes one comparison for each booking in the diary. The slow call is the one that is accepted, because it had to be compared with all.',
      idea: 'Keep the accepted bookings in a list. Two bookings meet if each of them begins before the other one ends. Compare the request with one booking after the other. If it meets one, return `false`. If it meets none, append it and return `true`.',
      right: 'If one booking begins only after the other has ended, there is no hour in common. If neither does, the later start lies inside both of them. So the two comparisons are exactly the rule, and every accepted booking is asked.',
      use: 'For a handful of bookings, or for a check of the quicker ways.',
      views: { hall: TIMELINE },
      *steps({ calls }) {
        const taken = [], out = [], timeline = timelineOf(calls)
        yield { at: 'begin', say: 'The diary is empty. Accepted bookings are written down in the order in which they come.', vars: { bookings: 0 }, hall: timeline([]) }
        for (const [, start, end] of calls) {
          const ask = [start, end], i = taken.findIndex(([a, b]) => start < b && a < end), seen = i < 0 ? taken.length : i + 1
          out.push(i < 0)
          if (i >= 0) {
            yield { at: ['look', 'refuse'], say: `${name(ask)}: comparison ${seen} meets ${name(taken[i])}. ${start} comes before ${taken[i][1]}, and ${taken[i][0]} before ${end}. The answer is false.`, vars: { bookings: taken.length, compared: seen, answer: false }, hall: timeline(taken, ask, 'now', { kept: range(0, i), bad: [i] }) }
            continue
          }
          yield { at: seen ? ['look', 'enter'] : 'enter', say: seen ? `${name(ask)}: compared with ${seen === 1 ? 'the only booking' : seen === 2 ? 'both bookings' : `all ${seen} bookings`}, it meets none. Write it down and answer true.` : `${name(ask)}: nobody has the hall yet. Write it down and answer true.`, vars: { bookings: seen + 1, compared: seen, answer: true }, hall: timeline(taken, ask, 'good', { kept: range(0, seen) }) }
          taken.push(ask)
        }
        yield { at: [], say: `${taken.length === 1 ? 'One booking is' : `${taken.length} bookings are`} in the diary. The next request would be compared with ${taken.length === 1 ? 'it' : 'all of them'} again, also with those far away.`, vars: { bookings: taken.length }, hall: timeline(taken) }
        return out
      },
      code: {
        python: `
class HallPlan:
    def __init__(self):
        self.bookings = []                          #@ begin

    def book(self, start, end):
        for a, b in self.bookings:
            if start < b and a < end:               #@ look
                return False                        #@ refuse
        self.bookings.append((start, end))          #@ enter
        return True                                 #@ enter
`,
        js: `
class HallPlan {
  constructor() {
    this.bookings = [];                             //@ begin
  }
  book(start, end) {
    for (const [a, b] of this.bookings) {
      if (start < b && a < end) {                   //@ look
        return false;                               //@ refuse
      }
    }
    this.bookings.push([start, end]);               //@ enter
    return true;                                    //@ enter
  }
}
`,
        java: `
import java.util.*;

class HallPlan {
  private final List<int[]> bookings = new ArrayList<>();   //@ begin

  boolean book(int start, int end) {
    for (int[] b : bookings) {
      if (start < b[1] && b[0] < end) {             //@ look
        return false;                               //@ refuse
      }
    }
    bookings.add(new int[]{start, end});            //@ enter
    return true;                                    //@ enter
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class HallPlan {
  vector<pair<int, int>> bookings;                  //@ begin

 public:
  bool book(int start, int end) {
    for (auto& [a, b] : bookings) {
      if (start < b && a < end) {                   //@ look
        return false;                               //@ refuse
      }
    }
    bookings.push_back({start, end});               //@ enter
    return true;                                    //@ enter
  }
};
`,
      },
    },
    {
      id: 'only-the-two-neighbours',
      name: 'A sorted list and only the two neighbours',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n requests in total. Looking takes log n steps now. What is left is the entering: in a list all later bookings have to move up by one place, up to n of them. Such a move is quick, but it grows with the list.',
      idea: [
        'Keep the bookings sorted by their start. The request then has a place in this order: some bookings begin before it, the others after it. Halving the list finds this place.',
        'Only two bookings have to be asked. The one just before must have ended when the request begins. The one just after must not begin before the request ends. If both agree, put the request between them.',
      ],
      right: 'The accepted bookings do not meet each other, so in the order of their starts their ends are sorted too. If the one just before has ended in time, all earlier ones have ended even sooner. If the one just after begins late enough, all others begin later still. Nobody else can be in the way.',
      use: 'In practice for up to some ten thousand bookings, because moving up is a very fast copy. Also if the list is needed in the order of time anyway.',
      views: { hall: TIMELINE, list: { type: 'grid', label: 'the diary, sorted by start' } },
      *steps({ calls }) {
        const taken = [], out = [], timeline = timelineOf(calls)
        const list = (tones = {}) => ({ rows: [taken.map((b) => b[0]), taken.map((b) => b[1])], left: ['from', 'to'], tone: Object.fromEntries(Object.entries(tones).map(([t, cols]) => [t, cols.flatMap((c) => [[0, c], [1, c]])])) })
        yield { at: 'begin', say: 'The diary is empty. This time it will always be sorted by the start of the bookings.', vars: {}, hall: timeline([]), list: list() }
        for (const [, start, end] of calls) {
          const ask = [start, end], i = taken.filter(([a]) => a < start).length, before = taken[i - 1], after = taken[i], near = [i - 1, i].filter((j) => taken[j])
          const places = `${before ? `after ${name(before)}` : ''}${before && after ? ' and ' : ''}${after ? `before ${name(after)}` : ''}`
          yield { at: 'place', say: `${name(ask)}: by its start it belongs ${places || 'into an empty list'}. ${near.length ? `Only ${near.length === 1 ? 'this one' : 'these two'} can be in the way${taken.length > near.length ? ', all others end sooner or begin later' : ''}.` : ''}`.trim(), vars: { i }, hall: timeline(taken, ask, 'now', { pair: near, gone: range(0, taken.length).filter((j) => !near.includes(j)) }), list: list({ pair: near }) }
          const early = before && before[1] > start, late = !early && after && after[0] < end
          out.push(!early && !late)
          if (early || late) {
            const j = early ? i - 1 : i
            yield { at: early ? 'before' : ['before', 'after'], say: early ? `The one before ends at ${before[1]}, but the request begins at ${start} already. The answer is false.` : `The one after begins at ${after[0]}, but the request ends only at ${end}. The answer is false.`, vars: { i, answer: false }, hall: timeline(taken, ask, 'now', { bad: [j] }), list: list({ bad: [j] }) }
            continue
          }
          const moved = taken.length - i
          taken.splice(i, 0, ask)
          const reasons = [before ? `${before[1]} is not after ${start}` : '', after ? `${after[0]} is not before ${end}` : ''].filter(Boolean).join(', and ')
          yield { at: ['before', 'after', 'enter'], say: `${reasons || 'Nobody has the hall yet'}. The answer is true. ${moved ? `It gets place ${i}, and ${moved === 1 ? 'one booking moves' : `${moved} bookings move`} up for it.` : 'It goes to the end, and nothing has to move.'}`, vars: { i, moved, answer: true }, hall: timeline(taken, null, null, { good: [i] }), list: list({ good: [i], now: range(i + 1, taken.length) }) }
        }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

class HallPlan:
    def __init__(self):
        self.starts, self.ends = [], []             #@ begin

    def book(self, start, end):
        i = bisect_left(self.starts, start)         #@ place
        if i > 0 and self.ends[i - 1] > start:      #@ before
            return False
        if i < len(self.starts) and self.starts[i] < end:   #@ after
            return False
        self.starts.insert(i, start)                #@ enter
        self.ends.insert(i, end)                    #@ enter
        return True                                 #@ enter
`,
        js: `
class HallPlan {
  constructor() {
    this.list = [];                                 //@ begin
  }
  book(start, end) {
    const { list } = this;
    let i = 0, stop = list.length;                  //@ place
    while (i < stop) {                              //@ place
      const middle = (i + stop) >> 1;
      if (list[middle][0] < start) i = middle + 1;
      else stop = middle;
    }
    if (i > 0 && list[i - 1][1] > start) return false;          //@ before
    if (i < list.length && list[i][0] < end) return false;      //@ after
    list.splice(i, 0, [start, end]);                //@ enter
    return true;                                    //@ enter
  }
}
`,
        java: `
import java.util.*;

class HallPlan {
  private final List<int[]> list = new ArrayList<>();   //@ begin

  boolean book(int start, int end) {
    int i = 0, stop = list.size();                  //@ place
    while (i < stop) {                              //@ place
      int middle = (i + stop) / 2;
      if (list.get(middle)[0] < start) i = middle + 1;
      else stop = middle;
    }
    if (i > 0 && list.get(i - 1)[1] > start) return false;             //@ before
    if (i < list.size() && list.get(i)[0] < end) return false;         //@ after
    list.add(i, new int[]{start, end});             //@ enter
    return true;                                    //@ enter
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class HallPlan {
  vector<pair<int, int>> list;                      //@ begin

 public:
  bool book(int start, int end) {
    auto after = lower_bound(list.begin(), list.end(), make_pair(start, 0));   //@ place
    if (after != list.begin() && prev(after)->second > start) return false;    //@ before
    if (after != list.end() && after->first < end) return false;               //@ after
    list.insert(after, {start, end});               //@ enter
    return true;                                    //@ enter
  }
};
`,
      },
    },
    {
      id: 'search-tree-by-start',
      name: 'A search tree that finds both neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n requests in total. Each one walks down one path, twice at most, and the path has about log n bookings as long as the tree stays low. Nothing moves up any more, a new booking only gets an arrow.',
      idea: [
        'Order without moving: hang the bookings into a search tree. Left of a booking are those that begin earlier, right of it those that begin later. A new one is hung in where the walk down ends.',
        'The same walk finds the neighbours. Whenever you turn right, the booking you leave behind begins before the request, and the last such one is the neighbour before. The last one at which you turned left is the neighbour after.',
        'If the requests came in the order of time, the tree would become a long chain. So each booking draws a lot, and whoever has the higher lot is turned up. That keeps it low with near certainty. Java and C++ bring a tree that takes care of this itself.',
      ],
      right: 'Each turn to the right finds a later start than the one before, still not after the request, and each turn to the left an earlier start that is still after it. When the tree ends there is no booking left between the two. And only the two neighbours can be in the way, because accepted bookings do not meet each other.',
      use: 'When requests keep coming and the order has to be there at any time. In Java this is a `TreeMap`, in C++ a `map`. In Python the sorted list of the second way is usually quick enough.',
      views: { hall: TIMELINE, tree: { type: 'tree', label: 'search tree by start' } },
      *steps({ calls }) {
        const nodes = [], out = [], timeline = timelineOf(calls)
        let root = null
        const label = (i) => `${nodes[i].start}–${nodes[i].end}`
        const tree = (tone = {}, at = {}) => ({ cells: nodes.map((_, i) => label(i)), kids: nodes.map((n) => [n.left, n.right]), root, tone, at })
        const taken = () => nodes.map((n) => [n.start, n.end])
        yield { at: 'begin', say: 'The tree is empty. Earlier starts will hang on the left, later ones on the right.', vars: {}, hall: timeline([]), tree: tree() }
        for (const [, start, end] of calls) {
          let node = root, before = null, after = null
          const path = [], turns = [], ask = [start, end]
          while (node !== null) {
            path.push(node)
            const left = start < nodes[node].start
            turns.push(`${left ? 'left' : 'right'} at ${nodes[node].start}`)
            if (left) { after = node; node = nodes[node].left } else { before = node; node = nodes[node].right }
          }
          const near = [before, after].filter((x) => x !== null), marks = { ...(before !== null && { before }), ...(after !== null && { after }) }
          if (path.length) yield { at: 'walk', say: `${name(ask)}: turn ${turns.length < 5 ? turns.join(', ') : `at ${turns.length} bookings`}, then the tree ends. ${near.length === 2 ? `The neighbours are ${label(before)} and ${label(after)}` : before !== null ? `${label(before)} is just before, and nobody comes after` : `${label(after)} is just after, and nobody comes before`}.`, vars: {}, hall: timeline(taken(), ask, 'now', { pair: near }), tree: tree({ now: path.filter((x) => !near.includes(x)), pair: near }, marks) }
          const early = before !== null && nodes[before].end > start, late = !early && after !== null && nodes[after].start < end
          out.push(!early && !late)
          if (early || late) {
            const j = early ? before : after
            yield { at: early ? 'before' : ['before', 'after'], say: early ? `${label(before)} is still in the hall when the request begins. The answer is false, and the tree stays as it is.` : `${label(after)} begins before the request ends. The answer is false, and the tree stays as it is.`, vars: { answer: false }, hall: timeline(taken(), ask, 'now', { bad: [j] }), tree: tree({ bad: [j] }) }
            continue
          }
          const fresh = nodes.length, lot = LOTS[fresh % LOTS.length] + Math.floor(fresh / LOTS.length) / 100
          nodes.push({ start, end, lot, left: null, right: null })
          const up = path.at(-1)
          if (up === undefined) root = fresh; else nodes[up][start < nodes[up].start ? 'left' : 'right'] = fresh
          yield { at: path.length ? ['before', 'after', 'enter'] : 'enter', say: up === undefined ? `${name(ask)}: the tree is empty, so it becomes the top. The answer is true.` : `${near.length === 2 ? 'Neither of the two is' : 'It is not'} in the way, so the answer is true. Hang ${label(fresh)} below ${label(up)}. No other booking is touched.`, vars: { answer: true }, hall: timeline(taken(), null, null, { good: [fresh] }), tree: tree({ good: [fresh] }) }
          const passed = []
          for (let k = path.length - 1; k >= 0 && nodes[path[k]].lot < lot; k--) {
            const p = path[k], over = path[k - 1], me = nodes[fresh]
            if (nodes[p].left === fresh) { nodes[p].left = me.right; me.right = p } else { nodes[p].right = me.left; me.left = p }
            if (over === undefined) root = fresh; else nodes[over][nodes[over].left === p ? 'left' : 'right'] = fresh
            passed.push(label(p))
          }
          if (passed.length) yield { at: 'enter', say: `${label(fresh)} has drawn a higher lot than ${passed.length === 1 ? passed[0] : `${passed.length} bookings above it`}, so it is turned up. Left and right stay in order, and the tree stays low.`, vars: {}, tree: tree({ good: [fresh] }) }
        }
        return out
      },
      code: {
        python: `
from random import random

class Booking:
    def __init__(self, start, end):
        self.start, self.end, self.lot = start, end, random()
        self.left = self.right = None

class HallPlan:
    def __init__(self):
        self.root = None                            #@ begin

    def book(self, start, end):
        before, after, node = None, None, self.root
        while node:                                 #@ walk
            if start < node.start:                  #@ walk
                after, node = node, node.left
            else:
                before, node = node, node.right
        if before and before.end > start:           #@ before
            return False
        if after and after.start < end:             #@ after
            return False
        self.root = hang_in(self.root, Booking(start, end))   #@ enter
        return True                                 #@ enter

def hang_in(node, new):
    if not node:
        return new
    if new.start < node.start:
        node.left = up = hang_in(node.left, new)
        if up.lot <= node.lot:
            return node
        node.left, up.right = up.right, node
    else:
        node.right = up = hang_in(node.right, new)
        if up.lot <= node.lot:
            return node
        node.right, up.left = up.left, node
    return up
`,
        js: `
class HallPlan {
  constructor() {
    this.root = null;                               //@ begin
  }
  book(start, end) {
    let before = null, after = null, node = this.root;
    while (node) {                                  //@ walk
      if (start < node.start) {                     //@ walk
        after = node;
        node = node.left;
      } else {
        before = node;
        node = node.right;
      }
    }
    if (before && before.end > start) return false;   //@ before
    if (after && after.start < end) return false;     //@ after
    const booking = { start, end, lot: Math.random(), left: null, right: null };   //@ enter
    this.root = hangIn(this.root, booking);         //@ enter
    return true;                                    //@ enter
  }
}

function hangIn(node, booking) {
  if (!node) return booking;
  if (booking.start < node.start) {
    const up = node.left = hangIn(node.left, booking);
    if (up.lot <= node.lot) return node;
    node.left = up.right;
    up.right = node;
    return up;
  }
  const up = node.right = hangIn(node.right, booking);
  if (up.lot <= node.lot) return node;
  node.right = up.left;
  up.left = node;
  return up;
}
`,
        java: `
import java.util.*;

class HallPlan {
  private final TreeMap<Integer, Integer> ends = new TreeMap<>();   //@ begin

  boolean book(int start, int end) {
    Map.Entry<Integer, Integer> before = ends.floorEntry(start);    //@ walk
    Integer after = ends.higherKey(start);                          //@ walk
    if (before != null && before.getValue() > start) return false;  //@ before
    if (after != null && after < end) return false;                 //@ after
    ends.put(start, end);                           //@ enter
    return true;                                    //@ enter
  }
}
`,
        cpp: `
#include <iterator>
#include <map>
using namespace std;

class HallPlan {
  map<int, int> ends;                               //@ begin

 public:
  bool book(int start, int end) {
    auto after = ends.upper_bound(start);           //@ walk
    if (after != ends.begin() && prev(after)->second > start) return false;   //@ before
    if (after != ends.end() && after->first < end) return false;              //@ after
    ends.emplace_hint(after, start, end);           //@ enter
    return true;                                    //@ enter
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes touching for a clash',
      js: `
class HallPlan {
  constructor() { this.list = []; }
  book(start, end) {
    for (const [a, b] of this.list) if (start <= b && a <= end) return false;
    this.list.push([start, end]);
    return true;
  }
}
`,
    },
    {
      name: 'Asks only whether start or end lies inside a booking',
      js: `
class HallPlan {
  constructor() { this.list = []; }
  book(start, end) {
    for (const [a, b] of this.list) if ((start >= a && start < b) || (end > a && end <= b)) return false;
    this.list.push([start, end]);
    return true;
  }
}
`,
    },
    {
      name: 'Writes down refused requests too',
      js: `
class HallPlan {
  constructor() { this.list = []; }
  book(start, end) {
    const free = !this.list.some(([a, b]) => start < b && a < end);
    this.list.push([start, end]);
    return free;
  }
}
`,
    },
    {
      name: 'Asks only the neighbour before',
      js: `
class HallPlan {
  constructor() { this.list = []; }
  book(start, end) {
    let before = null;
    for (const b of this.list) if (b[0] <= start && (!before || b[0] > before[0])) before = b;
    if (before && before[1] > start) return false;
    this.list.push([start, end]);
    return true;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Refusing what only touches', text: 'If one group leaves at 12, the next may begin at 12. Compare with `<` and not with `<=`, or no gap can ever be filled completely.', wrong: 'Takes touching for a clash', shows: { calls: [['book', 1, 3], ['book', 3, 5]] } },
    { title: 'Asking only for the two ends', text: 'A request can lie all around a booking. Then the hall is free when it begins and free when it ends, but not in between. Compare both starts with both ends instead.', wrong: 'Asks only whether start or end lies inside a booking', shows: { calls: [['book', 4, 5], ['book', 3, 6]] } },
    { title: 'Entering before asking', text: 'A request that was refused must leave no trace. If it is in the diary, it drives away others for whom there would be room.', wrong: 'Writes down refused requests too', shows: { calls: [['book', 1, 4], ['book', 3, 7], ['book', 5, 6]] } },
    { title: 'Forgetting the neighbour after', text: 'The booking before may have ended long ago, and yet the request can run into the next one. Both neighbours have a say.', wrong: 'Asks only the neighbour before', shows: { calls: [['book', 6, 8], ['book', 4, 7]] } },
    { title: 'A tree that is never kept low', text: 'If the requests come in the order of time, each new booking hangs to the right of the last one. The tree is then a chain, and each walk is as long as the whole diary. The lots prevent that.' },
  ],
  questions: [
    { q: 'Why is it enough to look at two bookings?', a: 'Because the accepted ones never meet each other. In the order of time each one ends before the next begins. So the nearest one on each side shields you from all those behind it.' },
    { q: 'What if two groups may be in the hall at the same time?', a: 'Then the neighbours are no longer enough, because bookings overlap. Count for each hour at which somebody comes or goes how many are inside, or keep a second list with the stretches that are taken twice.' },
    { q: 'Could the requests be sorted first?', a: 'Not here, each one needs its answer before the next is known. If all are known in advance, it is another question: which of them to accept so that as many as possible get the hall.' },
    { q: 'What is a tree with lots called?', a: 'A treap, a word made of tree and heap. By their starts the bookings form a search tree, by their lots a heap with the highest on top. As the lots are random, the tree looks as if the bookings had come in a random order, and such trees are low.' },
    { q: 'How can a booking be cancelled?', a: 'Search for its start and take it out of the tree or the list. The rule with the two neighbours still holds, because taking one away cannot make two others meet.' },
  ],
  related: ['when-is-everybody-free', 'insert-a-range-into-a-tidy-list', 'tree-from-keys-and-priorities', 'closest-value-in-a-search-tree', 'most-ranges-without-overlap'],
}
