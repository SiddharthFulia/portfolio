const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const seconds = (n) => `${n} ${n === 1 ? 'second' : 'seconds'}`
const once = (list) => [...new Set(list)]
const lastOf = (flashes) => Math.max(...flashes.flat())
const names = (flashes) => flashes.map((_, i) => `light ${i}`)
// The seconds as a line, with the time in which the camera is open
const onLine = (flashes, points, open, tone = {}, look = 'pair') => ({ from: 0, to: Math.max(10, lastOf(flashes)), points: once(points), span: open ? { open: [...open, look] } : {}, tone })
function placeFrom(times, t) {
  let low = 0, high = times.length
  while (low < high) { const mid = (low + high) >> 1; if (times[mid] < t) low = mid + 1; else high = mid }
  return low
}
function sink(heap) {
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid][0] < heap[first][0]) first = kid
    if (first === i) return
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}

export default {
  rank: 558,
  title: 'Smallest range that meets every list',
  known: ['k-way merge'],
  also: ['smallest range covering elements from k lists', 'shortest interval with one number of each list'],
  level: 'hard',
  sections: ['two-pointers', 'sliding-window'],
  tags: ['heap', 'sliding window', 'binary search', 'sorting'],
  topics: ['heaps', 'searching'],
  about: 'Several sorted lists of numbers. Find the shortest range that contains at least one number of each of them.',

  task: [
    'Along a coast stand several lighthouses, and each flashes in a rhythm of its own. `flashes[i]` holds the seconds at which light `i` flashes, in rising order. You want one photo on which every light is caught at least once.',
    'The camera opens at one second and closes at another, and flashes at exactly these two seconds are caught as well. Return `[from, to]` for the **shortest** time in which every light flashes. If several are equally short, return the earliest one.',
  ],
  call: {
    name: 'shortestExposure',
    takes: { flashes: { type: 'int[][]', label: 'Flashes of each light', min: 0, max: 1000000, least: 1, upTo: 1000, most: 4 } },
    gives: 'int[]',
    valid({ flashes }) {
      const empty = flashes.findIndex((times) => !times.length), mixed = flashes.findIndex((times) => times.some((t, i) => i && t < times[i - 1]))
      if (empty >= 0) return `Light ${empty} never flashes, so no photo can catch it.`
      if (mixed >= 0) return `The flashes of light ${mixed} have to be in rising order.`
      if (flashes.reduce((n, times) => n + times.length, 0) > 50000) return 'All lights together have at most 50,000 flashes.'
      return undefined
    },
  },
  examples: [
    { in: { flashes: [[10, 25, 27], [6, 9, 28, 47], [1, 22, 48]] }, out: [22, 28], why: 'Between 22 and 28 light 2 flashes at 22, light 0 at 25 and 27, and light 1 at 28. No shorter time catches all three.' },
    { in: { flashes: [[10], [5, 17], [18]] }, out: [10, 18], why: 'The flash of light 1 at 5 is nearer to 10 than the one at 17. But 17 lies in between anyway, because light 2 only comes at 18.' },
    { in: { flashes: [[3, 8], [5, 10]] }, out: [3, 5], why: 'From 3 to 5 and from 8 to 10 it takes 2 seconds each. The earlier one counts.' },
  ],
  limits: [
    { is: '1 to 1,000 lights with 1 to 50,000 flashes together', so: 'With 50 flashes for each of 1,000 lights, the ways to choose one of each form a number with 1,699 digits.', met: ({ flashes }) => flashes.length === 1000 && flashes.flat().length === 50000 },
    { is: 'Each flash between second 0 and 1,000,000', so: 'Two lights may flash in the same second. Then one second is enough for both.' },
  ],
  hints: [
    'Where does the shortest time begin and end? If nothing flashes at its first second, you could open a little later.',
    'Take one flash of each light. The camera has to be open from the smallest to the largest of them. Which of these flashes do you have to exchange so that it can get shorter?',
    'Moving on any light but the earliest one cannot help, because the camera still has to open for the earliest. So you need the smallest of k numbers again and again, and one of them changes each time.',
  ],
  asks: {
    views: { flashes: { type: 'grid', label: 'seconds at which each light flashes' }, line: { type: 'line', label: 'the camera on the line of seconds' } },
    *steps({ flashes }) {
      const every = flashes.flat(), draw = (say, tone, open, dots, look) => ({ say, flashes: { rows: flashes, left: names(flashes), tone }, line: onLine(flashes, every, open, dots, look) })
      yield draw('Three lighthouses. Light 0 flashes at the seconds 10, 25 and 27, the others at seconds of their own.', { now: [[0, 0], [0, 1], [0, 2]] }, null, { now: [10, 25, 27] })
      yield draw('Camera open from 1 to 10: light 2 is caught at 1, light 1 at 6 and 9, light 0 at 10. This works, it takes 9 seconds.', { good: [[2, 0], [1, 0], [1, 1], [0, 0]] }, [1, 10], { good: [1, 6, 9, 10] }, 'good')
      yield draw('From 25 to 28 takes only 3 seconds, but light 2 does not flash in this time. That does not count.', { bad: [[0, 1], [0, 2], [1, 2]] }, [25, 28], { bad: [25, 27, 28] }, 'bad')
      yield draw('Opened at 22 it works: light 2, then twice light 0, then light 1 at 28. All three in 6 seconds.', { good: [[2, 1], [0, 1], [0, 2], [1, 2]] }, [22, 28], { good: [22, 25, 27, 28] }, 'good')
      yield draw('Nothing shorter catches all three, so the answer is [22, 28]. That light 0 is caught twice does no harm.', { good: [[2, 1], [0, 1], [0, 2], [1, 2]] }, [22, 28], { good: [22, 25, 27, 28] }, 'good')
    },
  },
  cases: [
    { name: 'One light, one flash', in: { flashes: [[7]] } },
    { name: 'Only one light', in: { flashes: [[4, 9, 30]] } },
    { name: 'All in the same second', in: { flashes: [[2, 15], [15, 20], [9, 15]] } },
    { name: 'One flash each', in: { flashes: [[40], [12], [33]] } },
    { name: 'The best one is the last', in: { flashes: [[1, 20, 50], [8, 35, 52], [15, 40, 53]] } },
    { name: 'One light falls silent early', in: { flashes: [[3], [9, 20, 21], [14, 22, 23]] } },
    { name: 'The last flash of a light is needed', in: { flashes: [[1, 30], [12, 31, 60], [18, 33, 61]] } },
    { name: 'The nearest flash is on the wrong side', in: { flashes: [[20, 20, 50], [16, 26], [30]] } },
    { name: 'Equally short, one after another', in: { flashes: [[1, 4, 7], [2, 5, 8], [3, 6, 9]] } },
    { name: 'First and last second', in: { flashes: [[0, 1000000], [500000]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (!n) return { flashes: r.list(r.int(1, 4), () => r.ints(r.int(1, 5), 0, 40).sort((a, b) => a - b)) }
    const k = Math.min(n, Math.max(2, Math.floor(n / 50)))
    return { flashes: r.list(k, (i) => r.ints(Math.floor(n / k) + (i < n % k ? 1 : 0), 0, 1000000).sort((a, b) => a - b)) }
  },
  worst(n) { const k = Math.min(n, Math.max(2, Math.floor(n / 50))); return { flashes: range(0, k).map((i) => range(0, Math.ceil((n - i) / k)).map((j) => j * k + i)) } },

  approaches: [
    {
      id: 'every-flash-as-the-start',
      name: 'Open at every flash, search when to close',
      time: 'O(n · k log n)', space: 'O(1)', growth: false,
      cost: 'n is the number of all flashes, k the number of lights. For each of the n flashes the next one of every light is found by halving its list.',
      idea: [
        'The shortest time begins with a flash, otherwise you could open later. So try each flash of each light as the beginning.',
        'If the camera opens at `from`, every light has to flash once from there on. Take the first flash of each light that is not before `from`. The latest of these is the moment to close. If one light has none left, this beginning is useless.',
      ],
      right: 'All possible beginnings are tried. For a fixed beginning no light can be caught before its next flash, so the latest of these next flashes is the earliest moment to close. That gives the best time for each beginning, and the shortest of them is the answer.',
      use: 'When there are only a few lights, or when you often ask for one certain beginning.',
      views: { flashes: { type: 'grid', label: 'flashes of each light' }, line: { type: 'line', label: 'camera open' } },
      *steps({ flashes }) {
        let best = null
        for (const [i, times] of flashes.entries()) for (const [j, from] of times.entries()) {
          const at = flashes.map((other) => placeFrom(other, from)), silent = at.findIndex((p, l) => p === flashes[l].length)
          if (silent >= 0) {
            yield { at: silent ? ['search', 'latest', 'none'] : ['search', 'none'], say: `Open at ${from}, a flash of light ${i}. Light ${silent} does not flash any more from there on, so this beginning is useless.`, vars: { from, best: best ?? '–' }, flashes: { rows: flashes, left: names(flashes), tone: { gone: flashes[silent].map((_, c) => [silent, c]), bad: [[i, j]] } }, line: onLine(flashes, [from], null, { bad: [from] }) }
            continue
          }
          const next = flashes.map((other, l) => other[at[l]]), to = Math.max(...next)
          const better = !best || to - from < best[1] - best[0] || (to - from === best[1] - best[0] && from < best[0])
          if (better) best = [from, to]
          const others = range(0, flashes.length).filter((l) => l !== i).map((l) => `light ${l} at ${next[l]}`)
          yield { at: better ? ['search', 'latest', 'best'] : ['search', 'latest'], say: `Open at ${from}, a flash of light ${i}. ${others.length ? `Next ${others.length > 1 ? 'come' : 'comes'} ${words(others)}. ` : ''}Close at ${to}: ${seconds(to - from)}${better ? ', the best so far.' : '.'}`, vars: { from, to, best }, flashes: { rows: flashes, left: names(flashes), tone: { [better ? 'good' : 'pair']: at.map((p, l) => [l, p]), now: [[i, j]] } }, line: onLine(flashes, next, [from, to], { [better ? 'good' : 'pair']: next, now: [from] }, better ? 'good' : 'pair') }
        }
        yield { at: 'end', say: `Every flash was the beginning once. The shortest time goes from ${best[0]} to ${best[1]}.`, vars: { best }, flashes: { rows: flashes, left: names(flashes), tone: { good: flashes.flatMap((times, l) => times.flatMap((t, c) => (t >= best[0] && t <= best[1] ? [[l, c]] : []))) } }, line: onLine(flashes, best, best, { good: best }, 'good') }
        return best
      },
      code: {
        python: `
from bisect import bisect_left

def shortest_exposure(flashes):
    best = None
    for times in flashes:
        for start in times:
            end = start
            for other in flashes:                                #@ search
                place = bisect_left(other, start)                #@ search
                if place == len(other):                          #@ none
                    end = None                                   #@ none
                    break                                        #@ none
                end = max(end, other[place])                     #@ latest
            if end is None:
                continue
            if best is None or (end - start, start) < (best[1] - best[0], best[0]):
                best = [start, end]                              #@ best
    return best                                                  #@ end
`,
        js: `
function shortestExposure(flashes) {
  let best = null;
  for (const times of flashes) {
    for (const from of times) {
      let to = from;
      for (const other of flashes) {                             //@ search
        const place = placeFrom(other, from);                    //@ search
        const next = place < other.length ? other[place] : Infinity;
        if (next > to) to = next;                                //@ latest none
      }
      if (to === Infinity) continue;                             //@ none
      const less = best ? to - from - (best[1] - best[0]) : -1;
      if (less < 0 || (less === 0 && from < best[0])) {
        best = [from, to];                                       //@ best
      }
    }
  }
  return best;                                                   //@ end
}

// The first place whose time is not before t
function placeFrom(times, t) {
  let low = 0, high = times.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (times[mid] < t) low = mid + 1;
    else high = mid;
  }
  return low;
}
`,
        java: `
class Solution {
  static int[] shortestExposure(int[][] flashes) {
    int[] best = null;
    for (int[] times : flashes) {
      for (int from : times) {
        int to = from;
        for (int[] other : flashes) {                            //@ search
          int place = placeFrom(other, from);                    //@ search
          int next = place < other.length ? other[place] : Integer.MAX_VALUE;
          to = Math.max(to, next);                               //@ latest none
        }
        if (to == Integer.MAX_VALUE) continue;                   //@ none
        int less = best == null ? -1 : to - from - (best[1] - best[0]);
        if (less < 0 || (less == 0 && from < best[0])) {
          best = new int[] {from, to};                           //@ best
        }
      }
    }
    return best;                                                 //@ end
  }

  // The first place whose time is not before t
  static int placeFrom(int[] times, int t) {
    int low = 0, high = times.length;
    while (low < high) {
      int mid = (low + high) / 2;
      if (times[mid] < t) low = mid + 1;
      else high = mid;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<int> shortestExposure(const vector<vector<int>>& flashes) {
  vector<int> best;
  for (const auto& times : flashes) {
    for (int from : times) {
      int to = from;
      for (const auto& other : flashes) {                        //@ search
        auto place = lower_bound(other.begin(), other.end(), from);    //@ search
        to = max(to, place == other.end() ? INT_MAX : *place);   //@ latest none
      }
      if (to == INT_MAX) continue;                               //@ none
      int less = best.empty() ? -1 : to - from - (best[1] - best[0]);
      if (less < 0 || (less == 0 && from < best[0])) {
        best = {from, to};                                       //@ best
      }
    }
  }
  return best;                                                   //@ end
}
`,
      },
    },
    {
      id: 'one-row-with-a-window',
      name: 'Put all flashes in one row, slide a window',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n is the number of all flashes. Sorting them is the main work. After that each flash enters the window once and leaves it once.',
      idea: [
        'Write all flashes into one row, sorted by time, and note for each which light it belongs to. A photo is then a piece of this row, and it is good if every light is in it.',
        'Let the right end run ahead, one flash at a time, and count how often each light is in the window. As soon as all are in, pull the left end after it for as long as no light gets lost. Each good window is a possible photo.',
      ],
      right: 'For each right end the window is pulled in as far as possible, so its left end is the latest beginning that still catches all lights. A later right end never needs an earlier left end, because whatever was good stays good when a flash is added. So the shortest piece is among those that were looked at.',
      use: 'When the flashes come in one row already, for example from a log file. Then the sorting falls away.',
      views: { row: { type: 'row', label: 'all flashes, sorted', index: false }, whose: { type: 'row', label: 'the light each one belongs to', index: false }, inside: { type: 'map', label: 'light and how often it is in the window' } },
      *steps({ flashes }) {
        const all = flashes.flatMap((times, light) => times.map((t) => [t, light])).sort((a, b) => a[0] - b[0])
        const row = all.map(([t]) => t), whose = all.map(([, l]) => l), k = flashes.length, count = new Array(k).fill(0)
        let left = 0, missing = k, best = null
        const draw = (at, say, right, tone = {}) => ({ at, say, vars: { missing, best: best ?? '–' }, row: { cells: row, span: right >= left ? { window: [left, right] } : {}, tone: { gone: range(0, left), ...tone } }, whose: { cells: whose, tone: { gone: range(0, left), ...tone } }, inside: { pairs: count.map((c, l) => [l, c]), tone: { bad: at === 'end' ? [] : range(0, k).filter((l) => !count[l]) } } })
        yield draw('sort', `All ${row.length === 1 ? 'is one flash' : `${row.length} flashes in one row`}. Below each stands its light. Wanted is the shortest piece with ${k === 1 ? 'the one light' : `all ${k} lights`} in it.`, -1)
        for (let right = 0; right < row.length; right++) {
          const l = whose[right]
          const first = !count[l]++
          if (first) missing--
          yield draw(first ? ['add', 'fresh'] : 'add', `${row[right]} comes in, a flash of light ${l}. ${missing ? `Still missing: ${words(range(0, k).filter((x) => !count[x]).map((x) => `light ${x}`))}.` : 'Every light is in the window.'}`, right, { now: [right] })
          while (!missing) {
            const from = row[left], to = row[right], better = !best || to - from < best[1] - best[0], g = whose[left]
            if (better) best = [from, to]
            count[g]--
            if (!count[g]) missing++
            left++
            yield draw([...(better ? ['best'] : []), 'drop', ...(missing ? ['lost'] : [])], `${from} to ${to} catches all, ${seconds(to - from)}${better ? ', the best so far' : ''}. Now let ${from} go: ${missing ? `light ${g} is lost, so the window has to grow again` : `light ${g} is still in the window, so try the shorter one`}.`, right, better ? { good: range(left - 1, right + 1) } : { bad: [left - 1] })
          }
        }
        yield draw('end', `The row is at its end. The shortest good piece goes from ${best[0]} to ${best[1]}.`, -1, { gone: [], good: range(0, row.length).filter((i) => row[i] >= best[0] && row[i] <= best[1]) })
        return best
      },
      code: {
        python: `
def shortest_exposure(flashes):
    row = sorted((t, light) for light, times in enumerate(flashes) for t in times)   #@ sort
    count = [0] * len(flashes)
    missing = len(flashes)
    best, left = None, 0
    for end, light in row:
        if count[light] == 0:                          #@ add
            missing -= 1                               #@ fresh
        count[light] += 1                              #@ add
        while missing == 0:
            start, first = row[left]
            if best is None or end - start < best[1] - best[0]:
                best = [start, end]                    #@ best
            count[first] -= 1                          #@ drop
            if count[first] == 0:                      #@ drop
                missing += 1                           #@ lost
            left += 1                                  #@ drop
    return best                                        #@ end
`,
        js: `
function shortestExposure(flashes) {
  const row = [];
  flashes.forEach((times, light) => {
    for (const t of times) row.push([t, light]);       //@ sort
  });
  row.sort((a, b) => a[0] - b[0]);                     //@ sort
  const count = new Array(flashes.length).fill(0);
  let missing = flashes.length, best = null, left = 0;
  for (const [to, light] of row) {
    if (count[light] === 0) missing--;                 //@ add fresh
    count[light]++;                                    //@ add
    while (missing === 0) {
      const [from, first] = row[left];
      if (best === null || to - from < best[1] - best[0]) {
        best = [from, to];                             //@ best
      }
      count[first]--;                                  //@ drop
      if (count[first] === 0) missing++;               //@ drop lost
      left++;                                          //@ drop
    }
  }
  return best;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortestExposure(int[][] flashes) {
    List<int[]> row = new ArrayList<>();
    for (int light = 0; light < flashes.length; light++) {
      for (int t : flashes[light]) row.add(new int[] {t, light});    //@ sort
    }
    row.sort((a, b) -> Integer.compare(a[0], b[0]));   //@ sort
    int[] count = new int[flashes.length], best = null;
    int missing = flashes.length, left = 0;
    for (int[] flash : row) {
      int to = flash[0], light = flash[1];
      if (count[light] == 0) missing--;                //@ add fresh
      count[light]++;                                  //@ add
      while (missing == 0) {
        int from = row.get(left)[0], first = row.get(left)[1];
        if (best == null || to - from < best[1] - best[0]) {
          best = new int[] {from, to};                 //@ best
        }
        count[first]--;                                //@ drop
        if (count[first] == 0) missing++;              //@ drop lost
        left++;                                        //@ drop
      }
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> shortestExposure(const vector<vector<int>>& flashes) {
  vector<pair<int, int>> row;
  for (int light = 0; light < (int)flashes.size(); light++) {
    for (int t : flashes[light]) row.push_back({t, light});    //@ sort
  }
  sort(row.begin(), row.end());                        //@ sort
  vector<int> count(flashes.size(), 0), best;
  int missing = flashes.size(), left = 0;
  for (auto [to, light] : row) {
    if (count[light] == 0) missing--;                  //@ add fresh
    count[light]++;                                    //@ add
    while (missing == 0) {
      auto [from, first] = row[left];
      if (best.empty() || to - from < best[1] - best[0]) {
        best = {from, to};                             //@ best
      }
      count[first]--;                                  //@ drop
      if (count[first] == 0) missing++;                //@ drop lost
      left++;                                          //@ drop
    }
  }
  return best;                                         //@ end
}
`,
      },
    },
    {
      id: 'heap-of-one-flash-each',
      name: 'One flash of each light in a heap',
      time: 'O(n log k)', space: 'O(k)', growth: false,
      cost: 'n is the number of all flashes, k the number of lights. Each of the at most n moves puts one new flash into a heap of k entries.',
      idea: [
        'Hold one flash of each light, at first the first one of each. The camera has to be open from the smallest to the largest of them.',
        'To get shorter, only one move makes sense: take the light with the **smallest** flash and go on to its next one. Moving any other light leaves the beginning where it is and can only push the end further away.',
        'The smallest is on top of a heap. The largest needs no heap: flashes only ever go up, so remember it and raise it when a later flash comes in. Stop when the light with the smallest flash has none left.',
      ],
      right: 'Say `s` is the smallest flash for the first time, and light x has it. Every other light holds its first flash that is not before s. So the time from s to the largest is the shortest one that begins at s, and after it s is done for good. Going through all beginnings in rising order this way misses none. When light x has no flash left, every later beginning would miss it.',
      use: 'When the flashes come in as they happen, or when there are many of them and few lights. Only one flash per light is in memory.',
      views: { flashes: { type: 'grid', label: 'flashes of each light' }, heap: { type: 'heap', label: 'one flash of each light, the smallest on top' }, line: { type: 'line', label: 'camera open' } },
      *steps({ flashes }) {
        const heap = flashes.map((times, light) => [times[0], light, 0]).sort((a, b) => a[0] - b[0]), k = flashes.length
        let largest = heap.at(-1)[0], best = null
        const draw = (at, say, look = 'pair', tone = {}) => {
          const place = []
          for (const [, light, p] of heap) place[light] = p
          const held = heap.map(([t]) => t), first = heap[0][0], [, light, p] = heap[0]
          return { at, say, vars: { largest, best: best ?? '–' }, flashes: { rows: flashes, left: names(flashes), tone: { gone: place.flatMap((q, l) => range(0, q).map((c) => [l, c])), [look]: place.map((q, l) => [l, q]), ...(look === 'good' ? {} : { now: [[light, p]] }), ...tone } }, heap: { cells: held, tone: look === 'good' ? { good: range(0, held.length) } : { now: [0] } }, line: onLine(flashes, held, [first, largest], look === 'good' ? { good: held } : { pair: held, now: [first] }, look) }
        }
        yield draw('start', `Hold the first flash of ${k === 1 ? 'the light' : 'each light'}. ${k === 1 ? 'It is' : `The smallest, ${heap[0][0]}, is on top of the heap, the largest is`} ${largest}.`)
        for (;;) {
          const [first, light, place] = heap[0], better = !best || largest - first < best[1] - best[0]
          if (better) best = [first, largest]
          yield better ? draw('better', `From ${first} to ${largest} every light is caught, ${seconds(largest - first)}. That is the best so far.`, 'good') : draw('look', `From ${first} to ${largest} takes ${seconds(largest - first)}, not less than the ${best[1] - best[0]} we have.`)
          if (place + 1 === flashes[light].length) {
            yield { ...draw('stop', `${first} was the last flash of light ${light}. Whoever opens later misses this light. So stop: the answer is [${best.join(', ')}].`, 'pair', { bad: [[light, place]] }) }
            return best
          }
          const next = flashes[light][place + 1], up = next > largest, close = largest
          heap[0] = [next, light, place + 1]
          if (up) largest = next
          sink(heap)
          yield draw(up ? ['move', 'largest'] : 'move', `Opened at ${first}, the camera cannot close before ${close}. Nothing better can come of it, so light ${light} goes on to ${next}${up ? ', the largest now' : ''}.`)
        }
      },
      code: {
        python: `
import heapq

def shortest_exposure(flashes):
    heap = [(times[0], light, 0) for light, times in enumerate(flashes)]     #@ start
    heapq.heapify(heap)                                          #@ start
    largest = max(times[0] for times in flashes)                 #@ start
    best = None
    while True:
        smallest, light, place = heap[0]                         #@ look
        if best is None or largest - smallest < best[1] - best[0]:           #@ look
            best = [smallest, largest]                           #@ better
        if place + 1 == len(flashes[light]):                     #@ stop
            return best                                          #@ stop
        after = flashes[light][place + 1]
        largest = max(largest, after)                            #@ largest
        heapq.heapreplace(heap, (after, light, place + 1))       #@ move
`,
        js: `
function shortestExposure(flashes) {
  const heap = flashes.map((times, light) => [times[0], light, 0]);    //@ start
  heap.sort((a, b) => a[0] - b[0]);   // a sorted list is a heap       //@ start
  let largest = heap[heap.length - 1][0], best = null;           //@ start
  while (true) {
    const [smallest, light, place] = heap[0];                    //@ look
    if (best === null || largest - smallest < best[1] - best[0]) {     //@ look
      best = [smallest, largest];                                //@ better
    }
    if (place + 1 === flashes[light].length) return best;        //@ stop
    const next = flashes[light][place + 1];
    if (next > largest) largest = next;                          //@ largest
    heap[0] = [next, light, place + 1];                          //@ move
    sink(heap);                                                  //@ move
  }
}

// The top has changed: let it sink to its place
function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] shortestExposure(int[][] flashes) {
    // Entries: time, light, place in the list of this light
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    int largest = 0;
    for (int light = 0; light < flashes.length; light++) {
      heap.add(new int[] {flashes[light][0], light, 0});         //@ start
      largest = Math.max(largest, flashes[light][0]);            //@ start
    }
    int[] best = null;
    while (true) {
      int[] top = heap.poll();                                   //@ look
      int smallest = top[0], light = top[1], place = top[2];
      if (best == null || largest - smallest < best[1] - best[0]) {    //@ look
        best = new int[] {smallest, largest};                    //@ better
      }
      if (place + 1 == flashes[light].length) return best;       //@ stop
      int next = flashes[light][place + 1];
      largest = Math.max(largest, next);                         //@ largest
      heap.add(new int[] {next, light, place + 1});              //@ move
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

vector<int> shortestExposure(const vector<vector<int>>& flashes) {
  using Entry = tuple<int, int, int>;   // time, light, place in the list of this light
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  int largest = 0;
  for (int light = 0; light < (int)flashes.size(); light++) {
    heap.push({flashes[light][0], light, 0});                    //@ start
    largest = max(largest, flashes[light][0]);                   //@ start
  }
  vector<int> best;
  while (true) {
    auto [smallest, light, place] = heap.top();                  //@ look
    heap.pop();
    if (best.empty() || largest - smallest < best[1] - best[0]) {      //@ look
      best = {smallest, largest};                                //@ better
    }
    if (place + 1 == (int)flashes[light].size()) return best;    //@ stop
    int next = flashes[light][place + 1];
    largest = max(largest, next);                                //@ largest
    heap.push({next, light, place + 1});                         //@ move
  }
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only the flashes that stand at the same place of each list',
      js: `
function shortestExposure(flashes) {
  let best = null;
  const least = Math.min(...flashes.map((t) => t.length));
  for (let i = 0; i < least; i++) {
    const held = flashes.map((t) => t[i]), from = Math.min(...held), to = Math.max(...held);
    if (!best || to - from < best[1] - best[0]) best = [from, to];
  }
  return best;
}
`,
    },
    {
      name: 'Takes the nearest flash of every other light to each flash of light 0',
      js: `
function shortestExposure(flashes) {
  let best = null;
  for (const t of flashes[0]) {
    const near = flashes.map((times) => times.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)));
    const from = Math.min(...near), to = Math.max(...near);
    if (!best || to - from < best[1] - best[0]) best = [from, to];
  }
  return best;
}
`,
    },
    {
      name: 'Takes the last of several equally short times',
      js: `
function shortestExposure(flashes) {
  const at = flashes.map(() => 0);
  let best = null;
  while (true) {
    let low = 0, to = 0;
    flashes.forEach((t, l) => { if (t[at[l]] < flashes[low][at[low]]) low = l; to = Math.max(to, t[at[l]]); });
    const from = flashes[low][at[low]];
    if (!best || to - from <= best[1] - best[0]) best = [from, to];
    if (++at[low] === flashes[low].length) return best;
  }
}
`,
    },
    {
      name: 'Goes on without a light that has no flash left',
      js: `
function shortestExposure(flashes) {
  const at = flashes.map(() => 0);
  let best = null;
  while (true) {
    const live = flashes.map((_, l) => l).filter((l) => at[l] < flashes[l].length);
    if (!live.length) return best;
    let low = live[0], to = 0;
    for (const l of live) { if (flashes[l][at[l]] < flashes[low][at[low]]) low = l; to = Math.max(to, flashes[l][at[l]]); }
    const from = flashes[low][at[low]];
    if (!best || to - from < best[1] - best[0]) best = [from, to];
    at[low]++;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Going through the lists in step', text: 'The second flash of one light has nothing to do with the second flash of another. The lists move on one by one, and it is always the turn of the light that is furthest behind.', wrong: 'Compares only the flashes that stand at the same place of each list', shows: { flashes: [[1, 12], [10]] } },
    { title: 'Taking the nearest flash of each light', text: 'What is near to one flash can lie on the wrong side of it. For the flash at 10 the neighbours 5 and 17 are 5 and 7 away. But if the camera has to stay open until 18 anyway, 17 costs nothing and 5 costs five seconds.', wrong: 'Takes the nearest flash of every other light to each flash of light 0', shows: { flashes: [[10], [5, 17], [18]] } },
    { title: 'Forgetting a light at its end', text: 'If a light has no flash left, the search is over. Whoever takes it out of the heap and goes on finds shorter and shorter times, in which this light is missing.', wrong: 'Goes on without a light that has no flash left', shows: { flashes: [[3], [9, 20]] } },
    { title: 'Replacing an equally short time', text: 'The beginnings are looked at in rising order. With `<=` instead of `<` a later time of the same length wins, but the earliest is wanted.', wrong: 'Takes the last of several equally short times', shows: { flashes: [[3, 8], [5, 10]] } },
    { title: 'Searching for the largest anew each time', text: 'That works, but it looks at all k lights after each move, and the heap has gained nothing. The flashes held only ever get later, so the largest never falls: comparing it with the new flash is enough.' },
  ],
  questions: [
    { q: 'Why is moving the smallest one the only useful step?', a: 'The time goes from the smallest to the largest flash that is held. If any other light moves on, the beginning stays and the end stays or gets later. Only when the smallest one goes can the beginning come closer.' },
    { q: 'How is this related to merging sorted lists?', a: 'It is the same walk. Both keep one entry of every list in a heap and always go on in the list of the smallest. Merging writes the smallest down, here you look at the distance to the largest before it goes.' },
    { q: 'Why does the largest need no second heap?', a: 'Because no light ever goes back. A new flash of a light is later than its old one, so the largest value can only stay or be replaced by the flash that has just come in.' },
    { q: 'Which way is better, the window or the heap?', a: 'The window needs all flashes in one sorted row, which costs memory and time. The heap reads the lists as they are. With few lists and many numbers it does about log k comparisons per number instead of log n.' },
    { q: 'What if each light has to be caught twice?', a: 'With the window only the counting changes: a light is missing as long as it is in fewer than two times. With the heap, hold two neighbouring flashes of each light and let the later one decide the end.' },
  ],
  related: ['many-sorted-lists-into-one', 'smallest-window-with-all-letters'],
}
