const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const NAMES = ['north', 'east', 'south']
const ROWS = Object.fromEntries(NAMES.map((name) => [name, { type: 'row', label: name, index: false }]))
const COMMON = { type: 'items', label: 'heard by all three' }
const rising = (r, n, most) => r.ints(n, 1, most).sort((a, b) => a - b)

export default {
  rank: 695,
  title: 'What three sorted lists have in common',
  also: ['common elements in three sorted arrays', 'intersection of three sorted arrays', 'intersection of three sorted lists'],
  level: 'easy',
  sections: ['binary-search'],
  tags: ['two pointers', 'binary search'],
  topics: ['arrays', 'searching'],
  about: 'Three lists are in order already. Find the values that appear in all of them, with one walk and no extra memory.',

  task: [
    'Three microphones hang in a forest, in the `north`, the `east` and the `south`. Each one wrote down the seconds of the night in which it heard an owl, in rising order. If it heard two calls in one second, that second is in its list twice.',
    'A call counts as certain if **all three** microphones heard something in the same second.',
    'Return these seconds in rising order, each of them once. If there is none, return an empty list.',
  ],
  call: {
    name: 'heardByAll',
    takes: {
      north: { type: 'int[]', label: 'Heard in the north', min: 1, max: 1000000, least: 0, upTo: 100000, most: 8 },
      east: { type: 'int[]', label: 'Heard in the east', min: 1, max: 1000000, least: 0, upTo: 100000, most: 8 },
      south: { type: 'int[]', label: 'Heard in the south', min: 1, max: 1000000, least: 0, upTo: 100000, most: 8 },
    },
    valid(lists) {
      const name = NAMES.find((key) => lists[key].some((x, i) => i && x < lists[key][i - 1]))
      return name && `Heard in the ${name}: write the seconds in rising order.`
    },
    gives: 'int[]',
  },
  examples: [
    { in: { north: [3, 8, 8, 14, 21, 30], east: [5, 8, 14, 19, 21], south: [2, 8, 8, 21, 25, 30] }, out: [8, 21], why: 'All three have 8 and 21. The 14 is missing in the south, the 30 in the east. The 8 is in two lists twice, but it is one second and comes up once.' },
    { in: { north: [4, 9, 20], east: [9, 12], south: [4, 12] }, out: [], why: 'The seconds 4, 9 and 12 were each heard by two microphones, but none of them by all three.' },
    { in: { north: [7, 7, 7], east: [1, 7, 7], south: [7, 7, 9] }, out: [7], why: 'All three have the 7 at least twice. It is still a single second.' },
  ],
  limits: [
    { is: '0 to 100,000 seconds in each list', so: 'Looking through two whole lists for each second of the first takes billions of steps. One walk through all three takes 300,000.' },
    { is: 'Seconds from 1 to 1,000,000, in rising order, equal ones possible' },
  ],
  hints: [
    'Put a finger on the first entry of each list. When do you know that the three have found a common second?',
    'Say the fingers point at 3, 5 and 2. Can the 2 still turn up in the other two lists? Remember that they are in order.',
    'The smallest of the three can never match any more, so its finger moves on. And if all three are equal, every finger may move.',
  ],
  asks: {
    views: { ...ROWS, common: COMMON },
    *steps(lists) {
      const draw = (say, tones, common) => ({ say, ...Object.fromEntries(NAMES.map((name, k) => [name, { cells: lists[name], tone: tones[k] ?? {} }])), common: { cells: common } })
      yield draw('Three microphones, and the seconds in which each of them heard an owl. All lists are in order.', [], [])
      yield draw('Second 8 is in all three lists. That call is certain.', [{ good: [1, 2] }, { good: [1] }, { good: [1, 2] }], [8])
      yield draw('Two microphones have the 8 twice. It is still one second, so it is noted once.', [{ pair: [1, 2] }, { pair: [1] }, { pair: [1, 2] }], [8])
      yield draw('Second 14 is missing in the south. Two out of three are not enough.', [{ bad: [3] }, { bad: [2] }], [8])
      yield draw('Second 21 is in all three. It stands at different places, but that does not matter.', [{ good: [4] }, { good: [4] }, { good: [3] }], [8, 21])
      yield draw('Second 30 is missing in the east. The answer is [8, 21].', [{ bad: [5] }, {}, { bad: [5] }], [8, 21])
    },
  },
  cases: [
    { name: 'One list is empty', in: { north: [2, 5], east: [], south: [2, 5] } },
    { name: 'Three times the same list', in: { north: [2, 6, 11], east: [2, 6, 11], south: [2, 6, 11] } },
    { name: 'One second each, all equal', in: { north: [9], east: [9], south: [9] } },
    { name: 'Only the last one is common', in: { north: [1, 2, 3, 40], east: [40], south: [5, 6, 40] } },
    { name: 'Only the first one is common', in: { north: [1, 8, 9], east: [1, 3, 4], south: [1, 5] } },
    { name: 'One list ends long before the others', in: { north: [1, 2], east: [2, 5, 6, 7], south: [2, 5, 6, 7] } },
    { name: 'The same second at three places', in: { north: [6, 7, 8], east: [1, 2, 8], south: [8, 9] } },
    { name: 'Repeated in one list only', in: { north: [4, 4, 4, 5], east: [4, 5], south: [4, 5] } },
    { name: 'Three entries, but only two lists', in: { north: [5, 5, 9], east: [5, 9], south: [7, 9] } },
    { name: 'First and last second allowed', in: { north: [1, 1000000], east: [1, 1000000], south: [1, 1000000] } },
    { name: 'Two of them are empty', in: { north: [], east: [5], south: [] } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n !== undefined) return { north: rising(r, n, 40 * Math.min(n, 25000)), east: rising(r, n, 40 * Math.min(n, 25000)), south: rising(r, n, 40 * Math.min(n, 25000)) }
    const most = r.pick([5, 9, 12])
    return { north: rising(r, r.int(0, 6), most), east: rising(r, r.int(1, 6), most), south: rising(r, r.int(1, 6), most) }
  },
  // Three lists that never meet before their last second
  worst: (n) => ({ north: [...range(1, n).map((i) => 3 * i), 3 * n + 5], east: [...range(1, n).map((i) => 3 * i + 1), 3 * n + 5], south: [...range(1, n).map((i) => 3 * i + 2), 3 * n + 5] }),

  approaches: [
    {
      id: 'look-through',
      name: 'Look through both other lists each time',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n is the length of the longest list. For each second of the north, both other lists may be read to the end.',
      idea: ['Take the seconds of the north one after the other. Look for each in the list of the east and then in the list of the south. If both have it, note it.', 'A second equal to the one just before it has been dealt with already, so skip it.'],
      right: 'A common second has to be in the north, so going through that list misses none. Equal entries stand side by side because the list is in order, so comparing with the entry before is enough to note each second once.',
      use: 'For short lists. If the lists are not in order, skip each second that is noted already, instead of comparing with the entry before, and sort the answer at the end.',
      views: { ...ROWS, common: COMMON },
      *steps({ north, east, south }) {
        const common = []
        const draw = (at, say, i, tones, found = {}) => ({ at, say, vars: i === undefined ? {} : { second: north[i] }, north: { cells: north, ...(i === undefined ? {} : { at: { i } }), tone: tones[0] ?? {} }, east: { cells: east, tone: tones[1] ?? {} }, south: { cells: south, tone: tones[2] ?? {} }, common: { cells: [...common], tone: found } })
        yield draw('begin', 'Take each second of the north and look for it in the two other lists.', undefined, [])
        for (let i = 0; i < north.length; i++) {
          const x = north[i], gone = range(0, i)
          if (i && north[i - 1] === x) { yield draw('repeat', `${x} came up just before. Skip it, so that it is not noted twice.`, i, [{ gone, now: [i] }]); continue }
          const e = east.indexOf(x), s = south.indexOf(x)
          if (e < 0) { yield draw('look', `${x}: the east does not have it, so the south need not be asked.`, i, [{ gone, now: [i] }, { gone: range(0, east.length) }]); continue }
          if (s < 0) { yield draw('look', `${x}: the east has it, but the south does not.`, i, [{ gone, now: [i] }, { pair: [e] }, { gone: range(0, south.length) }]); continue }
          common.push(x)
          yield draw(['look', 'note'], `${x}: both others have it. Note it.`, i, [{ gone, good: [i] }, { good: [e] }, { good: [s] }], { good: [common.length - 1] })
        }
        yield draw('end', `The north is done. ${common.length ? `The answer is [${common.join(', ')}].` : 'Nothing was heard by all three.'}`, undefined, [])
        return common
      },
      code: {
        python: `
def heard_by_all(north, east, south):
    common = []                                      #@ begin
    for i, second in enumerate(north):
        if i > 0 and north[i - 1] == second:
            continue                               #@ repeat
        if second in east and second in south:     #@ look
            common.append(second)                    #@ note
    return common                                    #@ end
`,
        js: `
function heardByAll(north, east, south) {
  const common = [];                                 //@ begin
  for (let i = 0; i < north.length; i++) {
    const second = north[i];
    if (i > 0 && north[i - 1] === second) continue;   //@ repeat
    if (east.includes(second) && south.includes(second)) {   //@ look
      common.push(second);                           //@ note
    }
  }
  return common;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] heardByAll(int[] north, int[] east, int[] south) {
    List<Integer> common = new ArrayList<>();        //@ begin
    for (int i = 0; i < north.length; i++) {
      int second = north[i];
      if (i > 0 && north[i - 1] == second) continue;   //@ repeat
      if (has(east, second) && has(south, second)) {   //@ look
        common.add(second);                          //@ note
      }
    }
    return common.stream().mapToInt(x -> x).toArray();   //@ end
  }

  static boolean has(int[] list, int second) {
    for (int x : list) {
      if (x == second) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

static bool has(const vector<int>& list, int second) {
  return find(list.begin(), list.end(), second) != list.end();
}

vector<int> heardByAll(const vector<int>& north, const vector<int>& east,
                       const vector<int>& south) {
  vector<int> common;                                //@ begin
  for (size_t i = 0; i < north.size(); i++) {
    int second = north[i];
    if (i > 0 && north[i - 1] == second) continue;   //@ repeat
    if (has(east, second) && has(south, second)) {   //@ look
      common.push_back(second);                      //@ note
    }
  }
  return common;                                     //@ end
}
`,
      },
    },
    {
      id: 'by-halving',
      name: 'Search by halving in the other two',
      time: 'O(n log n)', space: 'O(1)',
      cost: 'Up to two searches for each second of the north. In a list of 100,000 entries each of them takes about 17 looks.',
      idea: [
        'The lists are in order, so nobody has to read them from the front. Look at the middle entry: if it is too early, the first half is out, otherwise the second half is.',
        'Go through the north as before, but find each second in the east and in the south by halving.',
      ],
      right: 'Halving finds the first entry that is not earlier than the wanted second. If the list has this second at all, that entry is it. The rest is the same as before.',
      use: 'When one list is very short and the others are very long. Then going through the short one and halving in the long ones beats a walk through everything.',
      views: { ...ROWS, common: COMMON },
      *steps({ north, east, south }) {
        const common = []
        const first = (list, x) => { let k = 0; while (k < list.length && list[k] < x) k++; return k }
        const draw = (at, say, i, tones, places = [], found = {}) => ({ at, say, vars: i === undefined ? {} : { second: north[i] }, north: { cells: north, ...(i === undefined ? {} : { at: { i } }), tone: tones[0] ?? {} }, east: { cells: east, at: { place: places[0] }, tone: tones[1] ?? {} }, south: { cells: south, at: { place: places[1] }, tone: tones[2] ?? {} }, common: { cells: [...common], tone: found } })
        const told = (list, k) => (k === list.length ? 'all entries are earlier' : `the first entry that is not earlier is ${list[k]}`)
        yield draw('begin', 'Take each second of the north and find its place in the two other lists by halving.', undefined, [])
        for (let i = 0; i < north.length; i++) {
          const x = north[i], gone = range(0, i)
          if (i && north[i - 1] === x) { yield draw('repeat', `${x} came up just before. Skip it.`, i, [{ gone, now: [i] }]); continue }
          const e = first(east, x), s = first(south, x)
          if (east[e] !== x) { yield draw('look', `${x} in the east: ${told(east, e)}. So ${x} is not there.`, i, [{ gone, now: [i] }, e < east.length ? { bad: [e] } : {}], [e]); continue }
          if (south[s] !== x) { yield draw('look', `The east has ${x}. In the south ${told(south, s)}, so ${x} is missing there.`, i, [{ gone, now: [i] }, { pair: [e] }, s < south.length ? { bad: [s] } : {}], [e, s]); continue }
          common.push(x)
          yield draw(['look', 'note'], `${x}: halving finds it in both lists. Note it.`, i, [{ gone, good: [i] }, { good: [e] }, { good: [s] }], [e, s], { good: [common.length - 1] })
        }
        yield draw('end', `The north is done. ${common.length ? `The answer is [${common.join(', ')}].` : 'Nothing was heard by all three.'}`, undefined, [])
        return common
      },
      code: {
        python: `
from bisect import bisect_left

def has(seconds, second):
    place = bisect_left(seconds, second)
    return place < len(seconds) and seconds[place] == second

def heard_by_all(north, east, south):
    common = []                                      #@ begin
    for i, second in enumerate(north):
        if i > 0 and north[i - 1] == second:
            continue                               #@ repeat
        if has(east, second) and has(south, second):   #@ look
            common.append(second)                    #@ note
    return common                                    #@ end
`,
        js: `
function has(list, second) {
  let place = 0, end = list.length;
  while (place < end) {
    const mid = (place + end) >> 1;
    if (list[mid] < second) place = mid + 1;
    else end = mid;
  }
  return place < list.length && list[place] === second;
}

function heardByAll(north, east, south) {
  const common = [];                                 //@ begin
  for (let i = 0; i < north.length; i++) {
    const second = north[i];
    if (i > 0 && north[i - 1] === second) continue;   //@ repeat
    if (has(east, second) && has(south, second)) {   //@ look
      common.push(second);                           //@ note
    }
  }
  return common;                                     //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] heardByAll(int[] north, int[] east, int[] south) {
    List<Integer> common = new ArrayList<>();        //@ begin
    for (int i = 0; i < north.length; i++) {
      int second = north[i];
      if (i > 0 && north[i - 1] == second) continue;   //@ repeat
      if (has(east, second) && has(south, second)) {   //@ look
        common.add(second);                          //@ note
      }
    }
    return common.stream().mapToInt(x -> x).toArray();   //@ end
  }

  static boolean has(int[] list, int second) {
    return Arrays.binarySearch(list, second) >= 0;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

static bool has(const vector<int>& list, int second) {
  return binary_search(list.begin(), list.end(), second);
}

vector<int> heardByAll(const vector<int>& north, const vector<int>& east,
                       const vector<int>& south) {
  vector<int> common;                                //@ begin
  for (size_t i = 0; i < north.size(); i++) {
    int second = north[i];
    if (i > 0 && north[i - 1] == second) continue;   //@ repeat
    if (has(east, second) && has(south, second)) {   //@ look
      common.push_back(second);                      //@ note
    }
  }
  return common;                                     //@ end
}
`,
      },
    },
    {
      id: 'three-fingers',
      name: 'Three fingers, the earliest moves on',
      time: 'O(n)', space: 'O(1)',
      cost: 'Every step moves at least one finger to the right, and no finger ever goes back. With three lists of n entries that makes 3 · n steps at most.',
      idea: [
        'Put a finger on the first entry of each list and look at the earliest of the three seconds, `low`.',
        'If all three fingers are on `low`, it is a common second. Note it, unless it was the last one noted.',
        'In both cases every finger that is on `low` moves on. If another finger is past `low`, the entries behind it are later still, so `low` can never match again. If all three meet on `low` once more, it is the last one noted and is skipped. As soon as one list is at its end, nothing can be common any more.',
      ],
      right: 'A finger leaves a second only when this second is the earliest of the three. If another list still had it, its finger could not be past it, so it would be on it now or on something earlier. Nothing earlier than `low` is there, so either all three are on it now and it is noted, or one list does not have it.',
      use: 'The way to go for lists in order. The same walk merges sorted lists and compares sorted files that are too large for memory.',
      views: { ...ROWS, common: COMMON },
      *steps(lists) {
        const at = [0, 0, 0], common = [], all = NAMES.map((name) => lists[name])
        const finger = ['a', 'b', 'c']
        const draw = (mark, say, vars, tone, found = {}) => ({ at: mark, say, vars, ...Object.fromEntries(NAMES.map((name, k) => [name, { cells: all[k], at: { [finger[k]]: at[k] }, tone: { gone: range(0, at[k]), ...(tone?.(k) ?? {}) } }])), common: { cells: [...common], tone: found } })
        yield draw('begin', 'One finger on the first second of each list.', {})
        while (at.every((p, k) => p < all[k].length)) {
          const on = at.map((p, k) => all[k][p]), low = Math.min(...on), here = NAMES.filter((_, k) => on[k] === low), hit = here.length === 3
          const again = hit && common.at(-1) === low
          if (hit && !again) common.push(low)
          const names = here.join(' and the '), many = here.length > 1, past = NAMES.filter((name) => !here.includes(name))
          yield draw(['low', ...(hit && !again ? ['note'] : []), ...finger.filter((_, k) => on[k] === low).map((x) => `go-${x}`)], hit ? (again ? `All three are on ${low} again. It has been noted already, so only move on.` : `All three are on ${low}. Note it, and every finger moves on.`) : `The earliest is ${low}, in the ${names}. ${many ? `The ${past[0]} is past it, so these two fingers move` : 'The others are past it, so this finger moves'} on.`, { low }, (k) => (on[k] === low ? { [hit ? (again ? 'pair' : 'good') : 'now']: [at[k]] } : { pair: [at[k]] }), hit && !again ? { good: [common.length - 1] } : {})
          for (let k = 0; k < 3; k++) if (on[k] === low) at[k]++
        }
        const done = NAMES.filter((_, k) => at[k] === all[k].length)
        yield draw('end', `The ${done.join(' and the ')} ${done.length > 1 ? 'are' : 'is'} at the end, so nothing more can be common. ${common.length ? `The answer is [${common.join(', ')}].` : 'The answer is an empty list.'}`, {})
        return common
      },
      code: {
        python: `
def heard_by_all(north, east, south):
    a = b = c = 0                                  #@ begin
    common = []
    while a < len(north) and b < len(east) and c < len(south):
        low = min(north[a], east[b], south[c])     #@ low
        if north[a] == east[b] == south[c]:
            if not common or common[-1] != low:
                common.append(low)                   #@ note
        if north[a] == low:
            a += 1 #@ go-a
        if east[b] == low:
            b += 1 #@ go-b
        if south[c] == low:
            c += 1 #@ go-c
    return common                                    #@ end
`,
        js: `
function heardByAll(north, east, south) {
  let a = 0, b = 0, c = 0;                         //@ begin
  const common = [];
  while (a < north.length && b < east.length && c < south.length) {
    const low = Math.min(north[a], east[b], south[c]);   //@ low
    if (north[a] === low && east[b] === low && south[c] === low) {
      if (common[common.length - 1] !== low) common.push(low);   //@ note
    }
    if (north[a] === low) a++; //@ go-a
    if (east[b] === low) b++; //@ go-b
    if (south[c] === low) c++; //@ go-c
  }
  return common;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] heardByAll(int[] north, int[] east, int[] south) {
    int a = 0, b = 0, c = 0, found = 0;            //@ begin
    int[] common = new int[north.length];
    while (a < north.length && b < east.length && c < south.length) {
      int low = Math.min(north[a], Math.min(east[b], south[c]));   //@ low
      if (north[a] == low && east[b] == low && south[c] == low) {
        if (found == 0 || common[found - 1] != low) common[found++] = low;   //@ note
      }
      if (north[a] == low) a++; //@ go-a
      if (east[b] == low) b++; //@ go-b
      if (south[c] == low) c++; //@ go-c
    }
    return Arrays.copyOf(common, found);             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> heardByAll(const vector<int>& north, const vector<int>& east,
                       const vector<int>& south) {
  size_t a = 0, b = 0, c = 0;                      //@ begin
  vector<int> common;
  while (a < north.size() && b < east.size() && c < south.size()) {
    int low = min({north[a], east[b], south[c]});   //@ low
    if (north[a] == low && east[b] == low && south[c] == low) {
      if (common.empty() || common.back() != low) {
        common.push_back(low);                     //@ note
      }
    }
    if (north[a] == low) a++; //@ go-a
    if (east[b] == low) b++; //@ go-b
    if (south[c] == low) c++; //@ go-c
  }
  return common;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Notes a second as often as it repeats',
      js: `
function heardByAll(north, east, south) {
  let a = 0, b = 0, c = 0;
  const common = [];
  while (a < north.length && b < east.length && c < south.length) {
    const low = Math.min(north[a], east[b], south[c]);
    const all = north[a] === low && east[b] === low && south[c] === low;
    if (all) { common.push(low); a++; continue; }
    if (north[a] === low) a++;
    else if (east[b] === low) b++;
    else c++;
  }
  return common;
}
`,
    },
    {
      name: 'Moves all three fingers after a miss',
      js: `
function heardByAll(north, east, south) {
  const common = [];
  for (let i = 0; i < north.length && i < east.length && i < south.length; i++) {
    if (north[i] === east[i] && east[i] === south[i] && common[common.length - 1] !== north[i]) common.push(north[i]);
  }
  return common;
}
`,
    },
    {
      name: 'Is content with two of the three',
      js: `
function heardByAll(north, east, south) {
  const count = new Map();
  for (const list of [north, east, south]) {
    for (const x of new Set(list)) count.set(x, (count.get(x) ?? 0) + 1);
  }
  return [...count].filter(([, k]) => k >= 2).map(([x]) => x).sort((p, q) => p - q);
}
`,
    },
    {
      name: 'Counts how often a second comes up in total',
      js: `
function heardByAll(north, east, south) {
  const count = new Map();
  for (const x of [...north, ...east, ...south]) count.set(x, (count.get(x) ?? 0) + 1);
  return [...count].filter(([, k]) => k >= 3).map(([x]) => x).sort((p, q) => p - q);
}
`,
    },
  ],
  mistakes: [
    { title: 'Moving all fingers on every step', text: 'Then only entries at the same place are compared. A finger may leave its second only if that is the earliest of the three, because the others may still have to catch up.', wrong: 'Moves all three fingers after a miss', shows: { north: [2, 7], east: [7, 9], south: [3, 7] } },
    { title: 'Counting entries instead of lists', text: 'Three entries of the same second do not mean three microphones. One of them may have written it down twice, and another one not at all.', wrong: 'Counts how often a second comes up in total', shows: { north: [6, 6], east: [6], south: [8] } },
    { title: 'Noting a repeated second again', text: 'If all three lists have a second twice, the fingers meet on it twice. Compare with the last one noted. That is enough, because the answer grows in order.', wrong: 'Notes a second as often as it repeats', shows: { north: [5, 5], east: [5, 5], south: [5, 5] } },
    { title: 'Taking what two lists share', text: 'Two microphones may agree on something the third did not hear. Only a second in all three lists is certain.', wrong: 'Is content with two of the three', shows: { north: [4], east: [4], south: [6] } },
  ],
  questions: [
    { q: 'Why may the earliest finger move without looking further?', a: 'Because the lists only rise. If another finger points at something later, everything behind it is later too. So the earliest second is not in that list any more, and it cannot be common to all three.' },
    { q: 'Could I find what two lists share first, and then compare with the third?', a: 'Yes. That is just as fast, but it needs room for the result in between. With three fingers nothing has to be kept apart from the answer.' },
    { q: 'What if there are fifty lists instead of three?', a: 'Looking at all fingers for each step gets slow. Take the latest second of all fingers as a target and move each finger up to it, by halving if the lists are long. If all of them land on the target, it is common.' },
    { q: 'What if the lists are not in order?', a: 'Then put the seconds of one list into a set, keep those that are in the second list too, and check the rest against the third. That needs memory, but no order.' },
  ],
  related: ['smallest-difference-between-two-lists', 'common-time-of-two-calendars', 'pair-sum-in-a-sorted-list', 'many-sorted-lists-into-one'],
}
