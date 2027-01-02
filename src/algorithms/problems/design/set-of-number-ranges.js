const name = ([a, b]) => `${a} to ${b}`
const ROAD = { type: 'intervals', label: 'above the call, below what is clear' }
const byStart = (a, b) => a[0] - b[0]
const listed = (some) => { const all = some.map(name); return all.length < 3 ? all.join(' and ') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}` }
// A short bar goes without its numbers: they would lie on the next one, and the scale tells them.
function roadOf(calls) {
  const from = Math.min(...calls.map((c) => c[1])), unit = 268 / Math.max(1, Math.max(...calls.map((c) => c[2])) - from)
  return (parts, ask = null, askTone = 'now', tones = {}) => ({
    bars: [...parts.map(([a, b]) => { const text = `${a}–${b}`; return [a, b, (b - a) * unit > text.length * 7.6 + 12 ? text : ''] }), ...(ask ? [[...ask, `${ask[0]}–${ask[1]}`]] : [])],
    row: [...parts.map(() => 1), ...(ask ? [0] : [])],
    tone: { ...tones, ...(ask ? { [askTone]: [...(tones[askTone] ?? []), parts.length] } : {}) },
  })
}

export default {
  rank: 646,
  title: 'A set of number ranges',
  known: ['interval map', 'amortized cost', 'treap'],
  also: ['range module', 'interval set', 'add remove and query ranges'],
  level: 'hard',
  sections: ['search-trees'],
  tags: ['design', 'intervals', 'binary search', 'tree'],
  topics: ['bst', 'balanced-trees', 'greedy-intervals'],
  about: 'A snow plough clears stretches of a mountain road, and new snow covers others. Say at any time whether a stretch is open.',

  task: [
    'After heavy snow a mountain road is covered from end to end. Its marks are numbered in metres. Build a class `ClearRoad`. `plough(start, end)` says that the road from mark `start` to mark `end` has been cleared, and `snow(start, end)` that this stretch is covered again. `start` is always smaller than `end`.',
    '`isClear(start, end)` returns whether the whole stretch from `start` to `end` is clear at the moment. Two cleared stretches that meet at a mark, such as 3 to 7 and 7 to 9, have no gap between them.',
  ],
  call: {
    kind: 'class',
    name: 'ClearRoad',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 10000, most: 12 } },
    does: { plough: { takes: { start: 'int', end: 'int' } }, snow: { takes: { start: 'int', end: 'int' } }, isClear: { takes: { start: 'int', end: 'int' }, gives: 'bool' } },
    valid({ calls }) {
      const odd = calls.find(([, start, end]) => start >= end)
      if (odd) return `${odd[0]} from ${odd[1]} to ${odd[2]}: the start has to be smaller than the end.`
    },
  },
  examples: [
    { in: { calls: [['plough', 2, 5], ['plough', 8, 10], ['plough', 13, 15], ['plough', 4, 9], ['isClear', 3, 9], ['isClear', 9, 14], ['snow', 6, 7], ['isClear', 5, 8], ['plough', 6, 13], ['isClear', 2, 15]] }, out: [null, null, null, null, true, false, null, false, null, true], why: 'The fourth call joins the first two stretches to one from 2 to 10. Between 10 and 13 there is still snow, so 9 to 14 is not clear. At the end everything from 2 to 15 is.' },
    { in: { calls: [['plough', 1, 4], ['plough', 4, 6], ['isClear', 1, 6], ['snow', 2, 3], ['isClear', 1, 2], ['isClear', 3, 6], ['isClear', 2, 3]] }, out: [null, null, true, null, true, true, false], why: 'The two stretches meet at mark 4, so 1 to 6 is clear. The snow leaves one piece before it and one behind it.' },
    { in: { calls: [['isClear', 0, 1], ['snow', 0, 9], ['plough', 5, 7], ['snow', 7, 9], ['isClear', 5, 7]] }, out: [false, null, null, null, true], why: 'At first nothing is clear. The last snow only begins where the cleared stretch ends.' },
  ],
  limits: [
    { is: 'Up to 10,000 calls', so: 'There can be thousands of separate stretches. If each call goes through all of them, that is slow.' },
    { is: 'Marks from 0 to 1,000,000,000', so: 'A list with one entry for each metre of road is out of the question.' },
    { is: 'A call can reach over any number of stretches', so: 'One pass of the plough can join a thousand of them. That alone is not a problem, if it does not happen again and again.', met: ({ calls }) => calls.length > 5000 },
  ],
  hints: [
    'What do you have to note so that every question can be answered? Try to get by with a list of stretches, none of which touches another one.',
    'The plough goes over five old stretches at once. How many of them do you still need afterwards? And how many new ones can a call bring?',
    'Which old stretches does a call concern? If you know the last one that begins before the end of the call, where are the others?',
  ],
  asks: {
    views: { road: ROAD },
    *steps({ calls }) {
      const road = roadOf(calls)
      yield { say: 'Three stretches are clear: 2 to 5, 8 to 10 and 13 to 15. Everything else lies under snow.', vars: {}, road: road([[2, 5], [8, 10], [13, 15]]) }
      yield { say: 'Now the plough goes from 4 to 9. It meets two of the stretches.', vars: {}, road: road([[2, 5], [8, 10], [13, 15]], [4, 9], 'now', { pair: [0, 1] }) }
      yield { say: 'The three become one stretch, from 2 to 10. So isClear 3 9 returns true.', vars: { answer: true }, road: road([[2, 10], [13, 15]], [3, 9], 'good') }
      yield { say: 'isClear 9 14 returns false. Both ends are clear, but between 10 and 13 there is snow.', vars: { answer: false }, road: road([[2, 10], [13, 15]], [9, 14], 'bad') }
      yield { say: 'New snow falls from 6 to 7. It cuts the long stretch into two.', vars: {}, road: road([[2, 6], [7, 10], [13, 15]], [6, 7], 'now', { pair: [0, 1] }) }
      yield { say: 'The plough goes from 6 to 13. It just touches 13 to 15, and that is enough: all of it is one stretch now.', vars: {}, road: road([[2, 15]], [6, 13], 'now', { good: [0] }) }
    },
  },
  hidden: [
    { name: 'Inside a clear stretch', in: { calls: [['plough', 1, 9], ['plough', 3, 5], ['isClear', 1, 9], ['isClear', 1, 10], ['isClear', 0, 2]] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'All around the others', in: { calls: [['plough', 4, 5], ['plough', 6, 7], ['plough', 8, 9], ['plough', 1, 12], ['snow', 3, 10], ['isClear', 4, 5], ['isClear', 6, 7], ['isClear', 1, 3], ['isClear', 10, 12]] }, breaks: 'Code that loses the piece behind the snow.', catches: ['Loses the piece behind the snow'] },
    { name: 'Snow over many stretches', in: { calls: [['plough', 1, 3], ['plough', 4, 6], ['plough', 7, 9], ['snow', 2, 8], ['isClear', 1, 2], ['isClear', 4, 6], ['isClear', 8, 9], ['isClear', 2, 3]] }, breaks: 'Code that cuts only one stretch for each snowfall.', catches: ['Cuts only one stretch for each snowfall'] },
    { name: 'The same with two stretches', in: { calls: [['plough', 1, 2], ['plough', 4, 5], ['snow', 0, 9], ['isClear', 1, 2], ['isClear', 4, 5]] }, breaks: 'Code that cuts only one stretch for each snowfall. The second one lies under the same snow.', catches: ['Cuts only one stretch for each snowfall'] },
    { name: 'Exactly one stretch', in: { calls: [['plough', 3, 6], ['snow', 3, 6], ['isClear', 3, 4], ['plough', 3, 6], ['isClear', 3, 6]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Touching on both sides', in: { calls: [['plough', 0, 2], ['plough', 4, 6], ['plough', 2, 4], ['isClear', 0, 6], ['isClear', 1, 5]] }, breaks: 'Code that does not join stretches that only touch.', catches: ['Does not join stretches that only touch'] },
    { name: 'Snow that only touches', in: { calls: [['plough', 3, 5], ['snow', 1, 3], ['snow', 5, 8], ['isClear', 3, 5], ['isClear', 2, 5], ['isClear', 3, 6]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A gap of one metre', in: { calls: [['plough', 0, 4], ['plough', 5, 9], ['isClear', 0, 9], ['isClear', 3, 6], ['plough', 4, 5], ['isClear', 0, 9]] }, breaks: 'Code that asks only whether both ends are clear.', catches: ['Does not join stretches that only touch', 'Asks only whether both ends are clear'] },
    { name: 'The whole road', in: { calls: [['plough', 0, 1000000000], ['snow', 500, 501], ['isClear', 0, 500], ['isClear', 501, 1000000000], ['isClear', 0, 1000000000]] }, breaks: 'Code that asks only whether both ends are clear, or that loses the piece behind the snow.', catches: ['Asks only whether both ends are clear', 'Loses the piece behind the snow'] },
    { name: 'Nothing is ploughed yet', in: { calls: [['isClear', 0, 1000000000]] }, breaks: 'Code that looks into the first stretch before there is one.' },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Code that does not join stretches that only touch, or that cuts only one stretch for each snowfall.', catches: ['Does not join stretches that only touch', 'Asks only whether both ends are clear', 'Loses the piece behind the snow', 'Cuts only one stretch for each snowfall'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.', near: ['compare-with-every-stretch: python'] },
  ],
  random(r, n = r.int(5, 10)) {
    const big = n > 10, wide = big ? n * 4 : 13
    return { calls: r.list(n, () => {
      const start = r.int(0, wide - 1), far = big ? (r.chance(0.02) ? n >> 2 : 14) : 7
      return [r.pick(['plough', 'plough', 'plough', 'snow', 'isClear', 'isClear']), start, Math.min(wide, start + r.int(1, far))]
    }) }
  },
  worst(n) {
    const half = n >> 1, at = (i) => ((i * 7) % half) * 4
    return { calls: Array.from({ length: n }, (_, i) => (i === n - 9 ? ['plough', 0, half * 2] : i < half ? ['plough', at(i), at(i) + 2] : i % 3 === 0 ? ['isClear', at(i), at(i) + 2] : i % 3 === 1 ? ['snow', at(i) + 1, at(i) + 6] : ['plough', at(i - 1) + 1, at(i - 1) + 2])) }
  },

  approaches: [
    {
      id: 'compare-with-every-stretch',
      name: 'Compare with every stretch',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. All three calls are slow: each one goes through the whole list of stretches, even `isClear`, which changes nothing. Most of them lie far away and have nothing to do with the call.',
      idea: [
        'Keep a list of the cleared stretches, and see to it that no two of them overlap or touch. For `plough` go through the list. A stretch that does not reach the new one stays. One that does goes away, and the new one grows until it covers it too. At the end the new one is added.',
        'For `snow` cut every stretch that it meets: the piece before the snow stays, and so does the piece behind it. For `isClear` look for a single stretch that covers the whole question.',
      ],
      right: 'As no two stretches touch, there is snow behind the end of each of them. So a question is clear only if one stretch covers it alone. `plough` joins all that touch the new one, so afterwards again no two touch. `snow` only makes stretches smaller.',
      use: 'If there are only a few stretches at a time. The three rules are the same in the quick way.',
      views: { road: ROAD },
      *steps({ calls }) {
        let parts = []
        const out = [], road = roadOf(calls), count = (k) => (k === 1 ? 'the only stretch' : k === 2 ? 'both stretches' : `all ${k} stretches`)
        yield { at: 'begin', say: 'The list is empty, there is snow everywhere.', vars: { stretches: 0 }, road: road([]) }
        for (const [verb, start, end] of calls) {
          const ask = [start, end], n = parts.length
          if (verb === 'plough') {
            const met = parts.map((p, i) => i).filter((i) => parts[i][1] >= start && parts[i][0] <= end)
            if (n) yield { at: 'join', say: `plough ${name(ask)}: compare with ${count(n)}. ${met.length ? `It reaches ${listed(met.map((i) => parts[i]).sort(byStart))}.` : 'It reaches none of them.'}`, vars: { stretches: n }, road: road(parts, ask, 'now', { pair: met }) }
            const whole = [Math.min(start, ...met.map((i) => parts[i][0])), Math.max(end, ...met.map((i) => parts[i][1]))]
            parts = [...parts.filter((_, i) => !met.includes(i)), whole]
            out.push(null)
            yield { at: met.length ? ['grow', 'add'] : 'add', say: met.length ? `So ${met.length === 1 ? 'it goes' : `these ${met.length} go`}, and ${name(whole)} comes in for ${met.length === 1 ? 'both' : 'all of them'}.` : `${n ? 'So add' : `plough ${name(ask)}: nothing to compare with, add`} ${name(whole)} to the list.`, vars: { stretches: parts.length }, road: road(parts, null, null, { good: [parts.length - 1] }) }
          } else if (verb === 'snow') {
            const met = parts.filter((p) => p[1] > start && p[0] < end), rest = met.flatMap(([a, b]) => [[a, start], [end, b]].filter(([x, y]) => x < y))
            const next = parts.flatMap((p) => (met.includes(p) ? [[p[0], start], [end, p[1]]].filter(([x, y]) => x < y) : [p]))
            parts = next
            out.push(null)
            yield { at: rest.length ? ['cut', 'stay'] : 'cut', say: `snow ${name(ask)}: ${n ? `compare with ${count(n)}. ` : ''}${met.length ? `It meets ${listed(met)}. ${rest.length ? `What stays of ${met.length === 1 ? 'it' : 'them'}: ${listed(rest)}.` : 'Nothing stays.'}` : 'Nothing was clear there.'}`, vars: { stretches: parts.length }, road: road(parts, ask, 'bad', { kept: parts.map((p, i) => i).filter((i) => rest.some((x) => x[0] === parts[i][0])) }) }
          } else {
            const i = parts.findIndex(([a, b]) => a <= start && end <= b)
            out.push(i >= 0)
            yield { at: 'ask', say: `isClear ${name(ask)}: ${n ? `compare with ${count(n)}. ` : ''}${i >= 0 ? `${name(parts[i])} covers it, so true.` : 'None covers all of it, so false.'}`, vars: { stretches: n, answer: i >= 0 }, road: road(parts, ask, i >= 0 ? 'good' : 'bad', i >= 0 ? { pair: [i] } : {}) }
          }
        }
        return out
      },
      code: {
        python: `
class ClearRoad:
    def __init__(self):
        self.parts = []                             #@ begin

    def plough(self, start, end):
        apart = []
        for a, b in self.parts:
            if b < start or a > end:                #@ join
                apart.append((a, b))
            else:
                start, end = min(start, a), max(end, b)#@ grow
        self.parts = apart + [(start, end)]         #@ add

    def snow(self, start, end):
        left = []
        for a, b in self.parts:                     #@ cut
            if b <= start or a >= end:
                left.append((a, b))
                continue
            if a < start:
                left.append((a, start))             #@ stay
            if b > end:
                left.append((end, b))               #@ stay
        self.parts = left                           #@ cut

    def is_clear(self, start, end):
        return any(a <= start and end <= b for a, b in self.parts)   #@ ask
`,
        js: `
class ClearRoad {
  constructor() {
    this.parts = [];                                //@ begin
  }
  plough(start, end) {
    const apart = [];
    for (const [a, b] of this.parts) {
      if (b < start || a > end) apart.push([a, b]);   //@ join
      else {
        start = Math.min(start, a);                 //@ grow
        end = Math.max(end, b);                     //@ grow
      }
    }
    apart.push([start, end]);                       //@ add
    this.parts = apart;                             //@ add
  }
  snow(start, end) {
    const left = [];
    for (const [a, b] of this.parts) {              //@ cut
      if (b <= start || a >= end) {
        left.push([a, b]);
        continue;
      }
      if (a < start) left.push([a, start]);         //@ stay
      if (b > end) left.push([end, b]);             //@ stay
    }
    this.parts = left;                              //@ cut
  }
  isClear(start, end) {
    for (const [a, b] of this.parts) if (a <= start && end <= b) return true;   //@ ask
    return false;
  }
}
`,
        java: `
import java.util.*;

class ClearRoad {
  private List<int[]> parts = new ArrayList<>();    //@ begin

  void plough(int start, int end) {
    List<int[]> apart = new ArrayList<>();
    for (int[] p : parts) {
      if (p[1] < start || p[0] > end) apart.add(p);   //@ join
      else {
        start = Math.min(start, p[0]);              //@ grow
        end = Math.max(end, p[1]);                  //@ grow
      }
    }
    apart.add(new int[]{start, end});               //@ add
    parts = apart;                                  //@ add
  }

  void snow(int start, int end) {
    List<int[]> left = new ArrayList<>();
    for (int[] p : parts) {                         //@ cut
      if (p[1] <= start || p[0] >= end) {
        left.add(p);
        continue;
      }
      if (p[0] < start) left.add(new int[]{p[0], start});   //@ stay
      if (p[1] > end) left.add(new int[]{end, p[1]});   //@ stay
    }
    parts = left;                                   //@ cut
  }

  boolean isClear(int start, int end) {
    for (int[] p : parts) if (p[0] <= start && end <= p[1]) return true;   //@ ask
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class ClearRoad {
  vector<pair<int, int>> parts;                     //@ begin

 public:
  void plough(int start, int end) {
    vector<pair<int, int>> apart;
    for (auto [a, b] : parts) {
      if (b < start || a > end) apart.push_back({a, b});   //@ join
      else {
        start = min(start, a);                      //@ grow
        end = max(end, b);                          //@ grow
      }
    }
    apart.push_back({start, end});                  //@ add
    parts = apart;                                  //@ add
  }

  void snow(int start, int end) {
    vector<pair<int, int>> left;
    for (auto [a, b] : parts) {                     //@ cut
      if (b <= start || a >= end) {
        left.push_back({a, b});
        continue;
      }
      if (a < start) left.push_back({a, start});    //@ stay
      if (b > end) left.push_back({end, b});        //@ stay
    }
    parts = left;                                   //@ cut
  }

  bool isClear(int start, int end) {
    for (auto [a, b] : parts) if (a <= start && end <= b) return true;   //@ ask
    return false;
  }
};
`,
      },
    },
    {
      id: 'swallow-from-the-back',
      name: 'Sorted by start, and each stretch is swallowed once',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. A single `plough` can swallow a thousand stretches, but they are gone for good then. Each call puts in two at most, so all calls together can take out no more than 2n. Finding, putting in and taking out needs about log n steps each.',
      idea: [
        'Keep the stretches in a search tree by their start. As they do not touch, their ends are in the same order. One search is enough for everything: `last(mark)`, the last stretch that begins at this mark or before it.',
        '`plough` asks for the last stretch that begins at its end or before. If it reaches the new one, take it out and let the new one grow over it. Then ask again. Sooner or later there is none, or one that ends too early. Then all others end even earlier, so stop and put the new one in.',
        '`snow` does the same, but gives back what sticks out in front and behind. `isClear` asks for the last stretch that begins at `start` or before, and looks how far it reaches.',
      ],
      right: 'In the order of their starts the stretches also end one after the other. So if the last one that begins in time does not reach the call, no earlier one does. The stretches that a call concerns therefore stand side by side, and the loop takes exactly these. For `isClear` a covering stretch begins at `start` or before, and of those the last one reaches furthest.',
      use: 'For large sets of ranges that are changed all the time: free blocks of memory, parts of a file that have arrived, marked passages in a text.',
      views: { road: ROAD, map: { type: 'grid', label: 'in the tree, sorted by start' } },
      *steps({ calls }) {
        let parts = []
        const out = [], road = roadOf(calls)
        const map = (tones = {}) => ({ rows: [parts.map((p) => p[0]), parts.map((p) => p[1])], left: ['start', 'end'], tone: Object.fromEntries(Object.entries(tones).map(([t, list]) => [t, list.flatMap((i) => [[0, i], [1, i]])])) })
        const draw = (at, say, ask, askTone, tones = {}, vars = {}) => ({ at, say, vars, road: road(parts, ask, askTone, tones), map: map(tones) })
        const last = (mark) => parts.reduce((best, p, i) => (p[0] <= mark ? i : best), -1)
        const put = (...fresh) => { parts = [...parts, ...fresh].sort(byStart); return fresh.map((p) => parts.indexOf(p)) }
        yield draw('begin', 'The tree is empty, there is snow everywhere.', null, null)
        for (const [verb, start, end] of calls) {
          let i, met = 0
          if (verb === 'plough') {
            let [a, b] = [start, end]
            while ((i = last(b)) >= 0 && parts[i][1] >= a) {
              const old = parts[i], grown = [Math.min(a, old[0]), Math.max(b, old[1])]
              yield draw(['plough', 'swallow'], `${met++ ? '' : `plough ${name([start, end])}: `}${name(old)} is the last one that begins at ${b} or before, and it reaches to ${a} or further. Swallow it, the new one is ${name(grown)} then.`, [a, b], 'now', { pair: [i] })
              parts = parts.filter((p) => p !== old)
              ;[a, b] = grown
            }
            const before = i >= 0 ? parts[i] : null, [k] = put([a, b])
            out.push(null)
            yield draw(['plough', 'put'], `${met ? '' : `plough ${name([start, end])}: `}${before ? `${name(before)} is the last one that begins at ${b} or before, and it ends too early.` : `${met ? 'No other' : 'no'} stretch begins at ${b} or before.`} So put in ${name([a, b])}.`, null, null, { good: [k] })
          } else if (verb === 'snow') {
            while ((i = last(end - 1)) >= 0 && parts[i][1] > start) {
              const old = parts[i], rest = [[old[0], start], [end, old[1]]].filter(([x, y]) => x < y)
              yield draw(['snow', 'take'], `${met++ ? '' : `snow ${name([start, end])}: `}${name(old)} is the last one that begins before ${end}, and the snow meets it. Take it out.`, [start, end], 'bad', { pair: [i] })
              parts = parts.filter((p) => p !== old)
              const back = put(...rest)
              yield draw(rest.length ? ['cut', 'stay'] : 'cut', rest.length ? `Put back what sticks out: ${listed(rest)}.` : 'Nothing of it sticks out, so nothing comes back.', [start, end], 'bad', { kept: back })
            }
            out.push(null)
            if (!met) yield draw('snow', `snow ${name([start, end])}: ${i >= 0 ? `${name(parts[i])} is the last one that begins before ${end}, and it ends too early.` : `no stretch begins before ${end}.`} Nothing changes.`, [start, end], 'bad')
          } else {
            i = last(start)
            const yes = i >= 0 && parts[i][1] >= end
            out.push(yes)
            yield draw('ask', `isClear ${name([start, end])}: ${i >= 0 ? `the last one that begins at ${start} or before is ${name(parts[i])}. It ${yes ? 'reaches' : 'does not reach'} to ${end}, so ${yes}.` : `no stretch begins at ${start} or before, so false.`}`, [start, end], yes ? 'good' : 'bad', i >= 0 ? { pair: [i] } : {}, { answer: yes })
          }
        }
        return out
      },
      code: {
        python: `
from random import random

class Part:
    def __init__(self, start, end):
        self.start, self.end, self.lot = start, end, random()
        self.left = self.right = None

def split(node, start):                             # smaller starts, then the others
    if not node:
        return None, None
    if node.start < start:
        node.right, rest = split(node.right, start)
        return node, rest
    less, node.left = split(node.left, start)
    return less, node

def join(a, b):                                     # the higher lot comes on top
    if not a or not b:
        return a or b
    if a.lot > b.lot:
        a.right = join(a.right, b)
        return a
    b.left = join(a, b.left)
    return b

class ClearRoad:
    def __init__(self):
        self.root = None                            #@ begin

    def last(self, mark):
        found, node = None, self.root
        while node:
            if node.start <= mark:
                found, node = node, node.right
            else:
                node = node.left
        return found

    def put(self, start, end):
        less, more = split(self.root, start)
        self.root = join(join(less, Part(start, end)), more)

    def take_out(self, part):
        less, rest = split(self.root, part.start)
        self.root = join(less, split(rest, part.start + 1)[1])

    def plough(self, start, end):
        while (part := self.last(end)) and part.end >= start:   #@ plough
            self.take_out(part)                     #@ swallow
            start, end = min(start, part.start), max(end, part.end)   #@ swallow
        self.put(start, end)                        #@ put

    def snow(self, start, end):
        while (part := self.last(end - 1)) and part.end > start:   #@ snow
            self.take_out(part)                     #@ take
            if part.end > end:                      #@ cut
                self.put(end, part.end)             #@ stay
            if part.start < start:                  #@ cut
                self.put(part.start, start)         #@ stay

    def is_clear(self, start, end):
        part = self.last(start)                     #@ ask
        return part is not None and part.end >= end   #@ ask
`,
        js: `
class ClearRoad {
  constructor() {
    this.root = null;                               //@ begin
  }
  last(mark) {
    let found = null, node = this.root;
    while (node) {
      if (node.start <= mark) {
        found = node;
        node = node.right;
      } else node = node.left;
    }
    return found;
  }
  put(start, end) {
    const [less, more] = split(this.root, start);
    const part = { start, end, lot: Math.random(), left: null, right: null };
    this.root = join(join(less, part), more);
  }
  takeOut({ start }) {
    const [less, rest] = split(this.root, start);
    this.root = join(less, split(rest, start + 1)[1]);
  }
  plough(start, end) {
    let part;
    while ((part = this.last(end)) && part.end >= start) {   //@ plough
      this.takeOut(part);                           //@ swallow
      if (part.start < start) start = part.start;   //@ swallow
      if (part.end > end) end = part.end;           //@ swallow
    }
    this.put(start, end);                           //@ put
  }
  snow(start, end) {
    let part;
    while ((part = this.last(end - 1)) && part.end > start) {   //@ snow
      this.takeOut(part);                           //@ take
      if (part.end > end) this.put(end, part.end);           //@ cut stay
      if (part.start < start) this.put(part.start, start);   //@ cut stay
    }
  }
  isClear(start, end) {
    const part = this.last(start);                  //@ ask
    return part !== null && part.end >= end;        //@ ask
  }
}

// Smaller starts, then the others
function split(node, start) {
  if (!node) return [null, null];
  if (node.start < start) {
    const [less, more] = split(node.right, start);
    node.right = less;
    return [node, more];
  }
  const [less, more] = split(node.left, start);
  node.left = more;
  return [less, node];
}

// The higher lot comes on top, that keeps the tree low
function join(a, b) {
  if (!a || !b) return a || b;
  if (a.lot > b.lot) {
    a.right = join(a.right, b);
    return a;
  }
  b.left = join(a, b.left);
  return b;
}
`,
        java: `
import java.util.*;

class ClearRoad {
  private final TreeMap<Integer, Integer> parts = new TreeMap<>();   //@ begin

  void plough(int start, int end) {
    Map.Entry<Integer, Integer> part;
    while ((part = parts.floorEntry(end)) != null && part.getValue() >= start) {   //@ plough
      parts.remove(part.getKey());                  //@ swallow
      start = Math.min(start, part.getKey());       //@ swallow
      end = Math.max(end, part.getValue());         //@ swallow
    }
    parts.put(start, end);                          //@ put
  }

  void snow(int start, int end) {
    Map.Entry<Integer, Integer> part;
    while ((part = parts.floorEntry(end - 1)) != null && part.getValue() > start) {   //@ snow
      parts.remove(part.getKey());                  //@ take
      if (part.getValue() > end) parts.put(end, part.getValue());    //@ cut stay
      if (part.getKey() < start) parts.put(part.getKey(), start);    //@ cut stay
    }
  }

  boolean isClear(int start, int end) {
    Map.Entry<Integer, Integer> part = parts.floorEntry(start);      //@ ask
    return part != null && part.getValue() >= end;                   //@ ask
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <map>
using namespace std;

class ClearRoad {
  map<int, int> parts;                              //@ begin

  // The last one that begins at the mark or before it, else end()
  map<int, int>::iterator last(int mark) {
    auto next = parts.upper_bound(mark);
    return next == parts.begin() ? parts.end() : prev(next);
  }

 public:
  void plough(int start, int end) {
    auto part = last(end);
    while (part != parts.end() && part->second >= start) {   //@ plough
      start = min(start, part->first);              //@ swallow
      end = max(end, part->second);                 //@ swallow
      parts.erase(part);                            //@ swallow
      part = last(end);
    }
    parts[start] = end;                             //@ put
  }

  void snow(int start, int end) {
    auto part = last(end - 1);
    while (part != parts.end() && part->second > start) {   //@ snow
      auto [a, b] = *part;
      parts.erase(part);                            //@ take
      if (b > end) parts[end] = b;                  //@ cut stay
      if (a < start) parts[a] = start;              //@ cut stay
      part = last(end - 1);
    }
  }

  bool isClear(int start, int end) {
    auto part = last(start);                        //@ ask
    return part != parts.end() && part->second >= end;   //@ ask
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not join stretches that only touch',
      js: `
class ClearRoad {
  constructor() { this.parts = []; }
  plough(start, end) {
    const apart = [];
    for (const [a, b] of this.parts) if (b <= start || a >= end) apart.push([a, b]); else { start = Math.min(start, a); end = Math.max(end, b); }
    this.parts = [...apart, [start, end]];
  }
  snow(start, end) {
    this.parts = this.parts.flatMap(([a, b]) => (b <= start || a >= end ? [[a, b]] : [[a, start], [end, b]].filter(([x, y]) => x < y)));
  }
  isClear(start, end) { return this.parts.some(([a, b]) => a <= start && end <= b); }
}
`,
    },
    {
      name: 'Asks only whether both ends are clear',
      js: `
class ClearRoad {
  constructor() { this.parts = []; }
  plough(start, end) {
    const apart = [];
    for (const [a, b] of this.parts) if (b < start || a > end) apart.push([a, b]); else { start = Math.min(start, a); end = Math.max(end, b); }
    this.parts = [...apart, [start, end]];
  }
  snow(start, end) {
    this.parts = this.parts.flatMap(([a, b]) => (b <= start || a >= end ? [[a, b]] : [[a, start], [end, b]].filter(([x, y]) => x < y)));
  }
  isClear(start, end) { return this.parts.some(([a, b]) => a <= start && start < b) && this.parts.some(([a, b]) => a < end && end <= b); }
}
`,
    },
    {
      name: 'Loses the piece behind the snow',
      js: `
class ClearRoad {
  constructor() { this.parts = []; }
  plough(start, end) {
    const apart = [];
    for (const [a, b] of this.parts) if (b < start || a > end) apart.push([a, b]); else { start = Math.min(start, a); end = Math.max(end, b); }
    this.parts = [...apart, [start, end]];
  }
  snow(start, end) {
    this.parts = this.parts.flatMap(([a, b]) => (b <= start || a >= end ? [[a, b]] : a < start ? [[a, start]] : b > end ? [[end, b]] : []));
  }
  isClear(start, end) { return this.parts.some(([a, b]) => a <= start && end <= b); }
}
`,
    },
    {
      name: 'Cuts only one stretch for each snowfall',
      js: `
class ClearRoad {
  constructor() { this.parts = []; }
  plough(start, end) {
    const apart = [];
    for (const [a, b] of this.parts) if (b < start || a > end) apart.push([a, b]); else { start = Math.min(start, a); end = Math.max(end, b); }
    this.parts = [...apart, [start, end]].sort((x, y) => x[0] - y[0]);
  }
  snow(start, end) {
    const i = this.parts.findIndex(([a, b]) => b > start && a < end);
    if (i < 0) return;
    const [a, b] = this.parts[i];
    this.parts.splice(i, 1, ...[[a, start], [end, b]].filter(([x, y]) => x < y));
  }
  isClear(start, end) { return this.parts.some(([a, b]) => a <= start && end <= b); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Leaving two that touch', text: 'If 3 to 7 and 7 to 9 stay side by side, no single stretch covers 5 to 8, and `isClear` says false. Join them, so compare with `>=` when you plough.', wrong: 'Does not join stretches that only touch', shows: { calls: [['plough', 3, 7], ['plough', 7, 9], ['isClear', 5, 8]] } },
    { title: 'Looking only at the two ends', text: 'Both ends of a question can be clear while snow lies between them. What counts is whether the same stretch covers both.', wrong: 'Asks only whether both ends are clear', shows: { calls: [['plough', 1, 3], ['plough', 5, 7], ['isClear', 2, 6]] } },
    { title: 'Forgetting that snow can cut', text: 'Snow in the middle of a stretch leaves two pieces, not one. The piece behind it needs its own entry.', wrong: 'Loses the piece behind the snow', shows: { calls: [['plough', 1, 9], ['snow', 4, 5], ['isClear', 6, 8]] } },
    { title: 'Stopping after one stretch', text: 'Snow and plough can go over many stretches in a single call. Go on until the last one that begins in time no longer reaches the call.', wrong: 'Cuts only one stretch for each snowfall', shows: { calls: [['plough', 1, 2], ['plough', 4, 5], ['snow', 0, 9], ['isClear', 1, 2], ['isClear', 4, 5]] } },
  ],
  questions: [
    { q: 'One call can swallow a thousand stretches. Is that not slow?', a: 'That call is, but it cannot happen often. For a thousand stretches to be swallowed, a thousand must have been put in before, by at least five hundred other calls. Shared out over all calls, each one takes out two stretches at most.' },
    { q: 'Why does the search begin at the back?', a: 'Because then it is always the same question: which is the last one that begins in time? It stops at the first one that ends too early. From the front you would have to find the first one that reaches the call, and there may be one that began long before.' },
    { q: 'Would a sorted list do instead of the tree?', a: 'It finds the place quickly too, by halving. But when an entry goes in or out, all those behind it move. With 10,000 entries you hardly notice that, with a million you do.' },
    { q: 'What do `split` and `join` do in the code?', a: 'Python and JavaScript have no sorted map, so the tree is written out. `split` cuts it into the smaller starts and the others, `join` puts two trees together. Each part draws a lot, and the higher lot comes on top. That keeps the tree low.' },
    { q: 'How can I always know how many metres are clear?', a: 'Keep a total beside the tree. Whenever a stretch goes in, add its length, and take it off when one goes out. All changes run through these two places, so the total is always right.' },
  ],
  related: ['room-for-one-more-booking', 'insert-a-range-into-a-tidy-list', 'when-is-everybody-free', 'tree-from-keys-and-priorities'],
}
