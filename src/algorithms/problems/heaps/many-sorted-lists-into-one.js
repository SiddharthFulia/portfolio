const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function rise(heap, i) {
  while (i > 0 && less(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function sink(heap, i) {
  for (;;) {
    let least = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && less(heap[kid], heap[least])) least = kid
    if (least === i) return
    ;[heap[i], heap[least]] = [heap[least], heap[i]]
    i = least
  }
}

export default {
  rank: 70,
  title: 'Many sorted lists into one',
  known: ['k-way merge', 'tournament of lists'],
  also: ['merge k sorted lists', 'merge sorted arrays with a heap', 'external merge'],
  level: 'hard',
  sections: ['sorting', 'linked-lists'],
  tags: ['heap', 'divide and conquer', 'sorting'],
  topics: ['heaps', 'divide-conquer', 'sorting'],
  about: 'Turn many sorted lists into a single sorted one without sorting everything again from the start.',

  task: [
    'You get several `lists` of numbers, for example the log files of several machines. Each list is sorted from small to large by itself. Their lengths differ, and some may be empty.',
    'Return one sorted list with all values of all lists. A value that occurs several times, in one list or in different ones, occurs just as often in the result. If there is no list, or all are empty, return an empty list.',
  ],
  call: {
    name: 'mergeLists',
    takes: { lists: { type: 'int[][]', label: 'Sorted lists', min: -1000000000, max: 1000000000, least: 0, upTo: 10000, most: 6 } },
    gives: 'int[]',
    valid({ lists }) {
      const odd = lists.find((list) => list.some((x, i) => i && x < list[i - 1]))
      if (odd) return `[${odd.slice(0, 8).join(', ')}${odd.length > 8 ? ', …' : ''}] is not sorted from small to large.`
      const all = lists.reduce((n, list) => n + list.length, 0)
      if (all > 50000) return `Together the lists hold ${all.toLocaleString('en-US')} values, 50,000 are allowed.`
    },
  },
  examples: [
    { in: { lists: [[1, 4, 9], [7, 9], [2, 3, 12], [8]] }, out: [1, 2, 3, 4, 7, 8, 9, 9, 12], why: 'The smallest of all, 1, is in the first list, then come 2 and 3 from the third one. The 9 is there twice, so it comes twice.' },
    { in: { lists: [[5, 6], [], [-3, 5]] }, out: [-3, 5, 5, 6], why: 'An empty list adds nothing, and the lists after it still count.' },
    { in: { lists: [[], []] }, out: [], why: 'There are lists, but no values.' },
  ],
  limits: [
    { is: '0 to 10,000 lists', so: 'Looking at the front of every list for each value of the result is half a billion steps in the worst case.' },
    { is: 'At most 50,000 values in all lists together', met: ({ lists }) => lists.reduce((n, list) => n + list.length, 0) === 50000, so: 'With log k instead of k that is about 700,000 comparisons.' },
    { is: 'Each value between -1,000,000,000 and 1,000,000,000', so: 'Do not use a very large number as a mark for the end of a list. It could be a real value.' },
  ],
  hints: [
    'Where can the smallest value of all be? Only a few places come into question, and they are easy to name.',
    'It is at the front of one of the lists. After you have taken it, only one of the candidates is different. Is it worth looking at all others again?',
    'You need a store that gives out the smallest candidate and takes in the next one of the same list. Or think of a tournament: what do you get if you merge the lists two by two?',
  ],
  asks: {
    views: { lists: { type: 'grid', label: 'the lists', look: 'table' }, result: { type: 'row', label: 'wanted', index: false } },
    *steps({ lists }) {
      const left = lists.map((_, i) => i), draw = (say, tone, result = []) => ({ say, lists: { rows: lists, left, tone }, result: { cells: result, tone: { good: range(0, result.length) } } })
      yield draw('Four lists, numbered from 0. Each one rises from left to right, and they are not equally long.', {})
      yield draw('Wanted is one sorted list with all nine values. The smallest is 1, then 2 and 3 follow, both from list 2.', { good: [[0, 0], [2, 0], [2, 1]] }, [1, 2, 3])
      yield draw('It is not enough to take one value from each list in turn. 7 would then come before 3 and 4.', { bad: [[1, 0]] }, [1, 2, 3])
      yield draw('9 occurs in list 0 and in list 1. Both belong into the result.', { pair: [[0, 2], [1, 1]] }, [1, 2, 3, 4, 7, 8, 9, 9])
      yield draw('In the end every value has moved over, and the result is sorted.', { good: lists.flatMap((l, r) => l.map((_, c) => [r, c])) }, lists.flat().sort((a, b) => a - b))
    },
  },
  cases: [
    { name: 'No list at all', in: { lists: [] } },
    { name: 'A single list', in: { lists: [[2, 4, 4, 9]] } },
    { name: 'The first list is empty', in: { lists: [[], [1], [], [0, 2]] } },
    { name: 'One list behind the other', in: { lists: [[1, 2, 3], [4, 5], [6, 7, 8]] } },
    { name: 'Lists in the wrong order', in: { lists: [[30, 31], [20], [10, 11, 12]] } },
    { name: 'All values the same', in: { lists: [[5, 5], [5], [5, 5, 5]] } },
    { name: 'One long and many short lists', in: { lists: [[0, 2, 4, 6, 8, 10], [3], [5], [1], [7]] } },
    { name: 'Smallest and largest values', in: { lists: [[-1000000000, 1000000000], [1000000000], [-1000000000, 0]] } },
  ],
  large: [1000, 50000],
  random(r, n) {
    if (n === undefined) return { lists: r.list(r.int(0, 5), () => r.ints(r.int(0, 4), -4, 15).sort((a, b) => a - b)) }
    const lists = r.list(Math.ceil(n / 40), () => [])
    for (let i = 0; i < n; i++) r.pick(lists).push(r.int(-n, 5 * n))
    return { lists: lists.map((list) => list.sort((a, b) => a - b)) }
  },
  worst(n) {
    const k = Math.ceil(n / 5)
    return { lists: range(0, k).map((i) => range(0, 5).map((c) => c * k + ((i * 7) % k)).filter((x) => x < n)) }
  },

  approaches: [
    {
      id: 'look-at-all-fronts',
      name: 'Look at the front of every list',
      time: 'O(N · k)', space: 'O(k)',
      cost: 'With N values in k lists: for each value of the result all k fronts are compared. The result itself is not counted as extra space.',
      idea: [
        'Remember for each list how far it has been read. What stands at this place is its front.',
        'Compare the fronts of all lists, take the smallest over into the result and move on by one place in that list. Repeat until all lists are used up.',
        'For every single value all fronts are looked at again, although only one of them has changed. With 10,000 lists and 50,000 values that is up to half a billion looks.',
      ],
      right: 'The lists are sorted, so behind a front there is nothing smaller. The smallest of the fronts is therefore the smallest of all values left, and it is the next one in the result.',
      use: 'Good for a handful of lists. With two lists it is the usual merge of merge sort.',
      views: { lists: { type: 'grid', label: 'lists', look: 'table' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ lists }) {
        const at = lists.map(() => 0), result = [], left = lists.map((_, i) => i)
        let looks = 0
        const draw = (mark, say, vars, tone) => ({ at: mark, say, vars, lists: { rows: lists, left, tone: { kept: lists.flatMap((_, i) => range(0, at[i]).map((c) => [i, c])).filter(([r, c]) => !tone.good?.some(([y, x]) => y === r && x === c)), ...tone } }, result: { cells: result, tone: { good: mark.includes('take') ? [result.length - 1] : [] } } })
        yield draw('begin', lists.length ? `${lists.length} ${lists.length === 1 ? 'list' : 'lists'}, none of them read yet. Each front is at place 0.` : 'There is no list, so there is nothing to merge.', {}, {})
        for (;;) {
          const open = left.filter((i) => at[i] < lists[i].length)
          if (!open.length) break
          let best = -1
          for (const i of open) if (best < 0 || lists[i][at[i]] < lists[best][at[best]]) best = i
          const x = lists[best][at[best]], fronts = open.map((i) => lists[i][at[i]])
          const all = open.length === 1 ? `Only list ${best} has values left. Its front is ${x}` : `The fronts are ${words(fronts)}. The smallest is ${x}, in list ${best}`
          const tone = { now: open.filter((i) => i !== best).map((i) => [i, at[i]]), good: [[best, at[best]]] }, first = !looks
          looks += open.length
          if (first && open.length > 1) yield draw('compare', `${all}. Behind a front there is nothing smaller, so no other value has to be looked at.`, { best }, tone)
          result.push(x)
          at[best]++
          const next = at[best] < lists[best].length
          if (first && open.length > 1) yield draw('take', `${x} goes into the result. ${next ? `In list ${best} the front is ${lists[best][at[best]]} now.` : `List ${best} is used up.`}`, { best }, next ? { now: [[best, at[best]]] } : {})
          else yield draw(['compare', 'take'], `${all}. Take it over.${next ? '' : ` ${open.length > 1 ? `List ${best}` : 'That list'} is used up now.`}`, { best }, tone)
        }
        yield draw('end', `All lists are used up. The result has ${result.length} ${result.length === 1 ? 'value' : 'values'}${looks > result.length ? `, and it took ${looks} looks at a front` : ''}.`, {}, {})
        return result
      },
      code: {
        python: `
def merge_lists(lists):
    at = [0] * len(lists)                                     #@ begin
    result = []                                               #@ begin
    while True:
        best = -1                                             #@ compare
        for i, values in enumerate(lists):                    #@ compare
            if at[i] == len(values):                          #@ compare
                continue                                      #@ compare
            if best < 0 or values[at[i]] < lists[best][at[best]]:   #@ compare
                best = i                                      #@ compare
        if best < 0:                                          #@ end
            return result                                     #@ end
        result.append(lists[best][at[best]])                  #@ take
        at[best] += 1                                         #@ take
`,
        js: `
function mergeLists(lists) {
  const at = Array(lists.length).fill(0);                     //@ begin
  const result = [];                                          //@ begin
  while (true) {
    let best = -1;                                            //@ compare
    for (let i = 0; i < lists.length; i++) {                  //@ compare
      if (at[i] === lists[i].length) continue;                //@ compare
      if (best < 0 || lists[i][at[i]] < lists[best][at[best]]) best = i;   //@ compare
    }
    if (best < 0) return result;                              //@ end
    result.push(lists[best][at[best]]);                       //@ take
    at[best]++;                                               //@ take
  }
}
`,
        java: `
class Solution {
  static int[] mergeLists(int[][] lists) {
    int total = 0;
    for (int[] values : lists) total += values.length;
    int[] at = new int[lists.length];                         //@ begin
    int[] result = new int[total];                            //@ begin
    for (int n = 0; n < total; n++) {
      int best = -1;                                          //@ compare
      for (int i = 0; i < lists.length; i++) {                //@ compare
        if (at[i] == lists[i].length) continue;               //@ compare
        if (best < 0 || lists[i][at[i]] < lists[best][at[best]]) best = i;   //@ compare
      }
      result[n] = lists[best][at[best]];                      //@ take
      at[best]++;                                             //@ take
    }
    return result;                                            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mergeLists(const vector<vector<int>>& lists) {
  int k = lists.size();
  vector<int> at(k, 0), result;                               //@ begin
  while (true) {
    int best = -1;                                            //@ compare
    for (int i = 0; i < k; i++) {                             //@ compare
      if (at[i] == (int)lists[i].size()) continue;            //@ compare
      if (best < 0 || lists[i][at[i]] < lists[best][at[best]]) best = i;   //@ compare
    }
    if (best < 0) return result;                              //@ end
    result.push_back(lists[best][at[best]]);                  //@ take
    at[best]++;                                               //@ take
  }
}
`,
      },
    },
    {
      id: 'heap-of-fronts',
      name: 'Keep the fronts in a heap',
      time: 'O(N log k)', space: 'O(k)',
      cost: 'With N values in k lists: each value goes into the heap once and comes out once, and the heap never holds more than k entries.',
      idea: [
        'Between two values of the result only a single front changes. So do not compare them all again, keep them in a heap.',
        'A heap is a tree in which no value is smaller than the one above it, so the smallest is on top. When a value goes in or out, only one way between the top and the bottom is put in order again, and all others stay untouched.',
        'Each entry carries its value, the number of its list and its place there. Take the top off, write its value into the result and put in the next value of the **same** list, if there is one.',
      ],
      right: 'The heap always holds exactly the fronts of all lists that are not used up. That is why its top is the smallest of all values left. Taking it breaks this for one list only, and the next value of that list repairs it.',
      use: 'When the lists do not fit into memory together or arrive bit by bit: only one value of each list has to be there at a time.',
      views: { lists: { type: 'grid', label: 'lists', look: 'table' }, heap: { type: 'heap', label: 'heap of the fronts, as value: list' }, result: { type: 'row', label: 'result', index: false } },
      *steps({ lists }) {
        const at = lists.map(() => 0), heap = [], result = [], left = lists.map((_, i) => i)
        let most = 0, told = false
        const draw = (mark, say, vars, tone, heapTone) => ({ at: mark, say, vars, lists: { rows: lists, left, tone: { kept: lists.flatMap((_, i) => range(0, at[i]).map((c) => [i, c])), ...tone } }, heap: { cells: heap.map(([x, i]) => `${x}: ${i}`), tone: heapTone }, result: { cells: result, tone: { good: mark.includes('take') ? [result.length - 1] : [] } } })
        lists.forEach((list, i) => { if (list.length) { heap.push([list[0], i]); rise(heap, heap.length - 1) } })
        yield draw('begin', heap.length ? `Put the front of every list into the heap. The smallest, ${heap[0][0]} of list ${heap[0][1]}, is on top.` : 'There is no value in any list, so the heap stays empty.', {}, { now: left.filter((i) => lists[i].length).map((i) => [i, 0]) }, { now: range(0, heap.length) })
        most = heap.length
        while (heap.length) {
          const [x, i] = heap[0], last = heap.pop()
          if (heap.length) { heap[0] = last; sink(heap, 0) }
          result.push(x)
          at[i]++
          const more = at[i] < lists[i].length
          if (!more || !told) yield draw('take', `Take ${x} off the top and into the result. It came from list ${i}${more ? '.' : ', and that one is used up now.'}`, { x, i, place: at[i] - 1 }, {}, {})
          if (more) {
            const next = lists[i][at[i]], others = heap.length
            heap.push([next, i])
            rise(heap, heap.length - 1)
            yield draw(told ? ['take', 'next'] : 'next', told ? `Take ${x} off the top. It came from list ${i}, so the next value of that list goes in: ${next}. On top is ${heap[0][0]} now.` : `Only list ${i} has a new front, ${next}, and it goes in. ${others > 1 ? 'The other fronts are still the same, so nobody looks at them again.' : ''} On top is ${heap[0][0]} now.`.replace('  ', ' '), { x, i, place: at[i] - 1 }, { now: [[i, at[i]]] }, { now: [heap.findIndex((h) => h[1] === i)] })
            told = true
          }
        }
        yield draw('end', `The heap is empty, ${result.length === 1 ? 'the value is' : `all ${result.length} values are`} in the result.${most > 1 ? ` It never held more than ${most}. With 10,000 lists it has 14 levels, and no new front needs more steps than that.` : ''}`, {}, {}, {})
        return result
      },
      code: {
        python: `
import heapq

def merge_lists(lists):
    heap = [(values[0], i, 0) for i, values in enumerate(lists) if values]   #@ begin
    heapq.heapify(heap)                                          #@ begin
    result = []
    while heap:
        x, i, place = heapq.heappop(heap)                        #@ take
        result.append(x)                                         #@ take
        if place + 1 < len(lists[i]):                            #@ next
            heapq.heappush(heap, (lists[i][place + 1], i, place + 1))   #@ next
    return result                                                #@ end
`,
        js: `
function mergeLists(lists) {
  const heap = [], result = [];
  for (let i = 0; i < lists.length; i++) {                       //@ begin
    if (lists[i].length > 0) add(heap, [lists[i][0], i, 0]);     //@ begin
  }
  while (heap.length > 0) {
    const [x, i, place] = takeSmallest(heap);                    //@ take
    result.push(x);                                              //@ take
    if (place + 1 < lists[i].length) {                           //@ next
      add(heap, [lists[i][place + 1], i, place + 1]);            //@ next
    }
  }
  return result;                                                 //@ end
}

function add(heap, entry) {
  let i = heap.push(entry) - 1;
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mergeLists(int[][] lists) {
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    int total = 0;
    for (int i = 0; i < lists.length; i++) {                             //@ begin
      total += lists[i].length;
      if (lists[i].length > 0) heap.add(new int[] {lists[i][0], i, 0});  //@ begin
    }
    int[] result = new int[total];
    int n = 0;
    while (!heap.isEmpty()) {
      int[] top = heap.poll();                                           //@ take
      result[n++] = top[0];                                              //@ take
      int i = top[1], next = top[2] + 1;
      if (next < lists[i].length) {                                      //@ next
        heap.add(new int[] {lists[i][next], i, next});                   //@ next
      }
    }
    return result;                                                       //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

vector<int> mergeLists(const vector<vector<int>>& lists) {
  using Entry = tuple<int, int, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  for (int i = 0; i < (int)lists.size(); i++) {                  //@ begin
    if (!lists[i].empty()) heap.push({lists[i][0], i, 0});       //@ begin
  }
  vector<int> result;
  while (!heap.empty()) {
    auto [x, i, place] = heap.top();                             //@ take
    heap.pop();                                                  //@ take
    result.push_back(x);                                         //@ take
    if (place + 1 < (int)lists[i].size()) {                      //@ next
      heap.push({lists[i][place + 1], i, place + 1});            //@ next
    }
  }
  return result;                                                 //@ end
}
`,
      },
    },
    {
      id: 'merge-in-pairs',
      name: 'Merge two by two, like a tournament',
      time: 'O(N log k)', space: 'O(N)',
      cost: 'With N values in k lists: each round moves every value once and halves the number of lists, so there are about log k rounds.',
      idea: [
        'Two sorted lists are quickly merged: compare their fronts, take the smaller one, and when one list is used up, append the rest of the other.',
        'Do this with the lists 0 and 1, then with 2 and 3, and so on. That is one round. If a list has no partner, it goes on to the next round as it is. Repeat until one list is left.',
      ],
      right: 'A merge of two sorted lists is sorted and holds exactly their values. So after each round there are again sorted lists with all the values, only fewer of them. When one is left, it is sorted and complete.',
      use: 'When all lists are in memory. It needs no heap, reads the values in a row and is often the fastest in practice. The merges of one round can also run side by side.',
      views: { lists: { type: 'grid', label: 'lists of this round', look: 'table' }, next: { type: 'grid', label: 'lists of the next round', look: 'table' } },
      *steps({ lists }) {
        if (!lists.length) { yield { at: 'none', say: 'There is no list, so the result is empty.', vars: {}, lists: { rows: [] }, next: { rows: [] } }; return [] }
        const say1 = lists.length === 1 ? 'There is only one list, and it is sorted already.' : ''
        const many = lists.length
        let rounds = 0
        for (let round = 1; lists.length > 1; round++) {
          rounds = round
          const next = [], done = []
          const draw = (at, say, tone, vars = {}, fresh = 1) => ({ at, say, vars: { round, ...vars }, lists: { rows: lists, left: lists.map((_, i) => i), tone: { kept: done, ...tone } }, next: { rows: next, left: next.map((_, i) => i), tone: { good: at === 'smaller' || at === 'rest' ? range(Math.max(0, next.at(-1).length - fresh), next.at(-1).length).map((c) => [next.length - 1, c]) : [] } } })
          yield draw('round', `Round ${round}: ${lists.length} lists. ${lists.length === 2 ? 'Merge the two.' : `Merge them two by two${lists.length % 2 ? ', the last one has no partner' : ''}.`}`, {})
          for (let i = 0; i < lists.length; i += 2) {
            const a = lists[i], b = lists[i + 1]
            if (!b) { next.push(a); a.forEach((_, c) => done.push([i, c])); yield draw('alone', `List ${i} has no partner in this round. It moves on as it is.`, {}, { i }); continue }
            const out = []
            next.push(out)
            let p = 0, q = 0
            while (p < a.length && q < b.length) {
              // All values that one list may hand over in a row, before the other one is asked again
              const first = a[p] <= b[q], y = first ? b[q] : a[p], [mine, k, row] = first ? [a, p, i] : [b, q, i + 1]
              let end = k + 1
              while (end < mine.length && (first ? mine[end] <= y : mine[end] < y)) end++
              const run = mine.slice(k, end), cells = range(k, end).map((c) => [row, c]), even = run.at(-1) === y
              out.push(...run)
              const how = run.length === 1 ? 'is' : 'are', next = run.length === 1 ? `${run[0]} is next` : run.length === 2 ? 'both are next' : `all ${run.length} are next`
              yield draw('smaller', even && run.length === 1 ? `Lists ${i} and ${i + 1}: ${run[0]} against ${y}. They are equal, take the one of list ${i} first.` : `Lists ${i} and ${i + 1}: ${words(run)} ${how} ${even ? 'not larger' : 'smaller'} than ${y}${p + q || round > 1 ? ', so' : `, and behind ${y} there is nothing smaller either. So`} ${next}.`, { good: cells, now: [first ? [i + 1, q] : [i, p]] }, { p, q }, run.length)
              done.push(...cells)
              if (first) p = end
              else q = end
            }
            const from = p < a.length ? i : i + 1, rest = p < a.length ? range(p, a.length).map((c) => [i, c]) : range(q, b.length).map((c) => [i + 1, c])
            if (rest.length) {
              const values = rest.map(([r, c]) => lists[r][c])
              out.push(...values)
              yield draw('rest', `List ${from === i ? i + 1 : i} ${out.length === values.length ? 'is empty' : 'is used up'}. The rest of list ${from} follows: ${words(values)}.`, { good: rest }, { p, q }, rest.length)
              done.push(...rest)
            } else yield draw('rest', `Both lists are empty, so the merged one is empty too.`, {}, { p, q })
          }
          lists = next
        }
        yield { at: 'end', say: say1 || `One list is left, with ${lists[0].length} ${lists[0].length === 1 ? 'value' : 'values'}. That is the result.${rounds > 1 ? ` Each round halves the number of lists, so ${many} lists took ${rounds} rounds. 10,000 lists would take 14.` : ''}`, vars: {}, lists: { rows: lists, left: [0], tone: { good: lists[0].map((_, c) => [0, c]) } }, next: { rows: [] } }
        return lists[0]
      },
      code: {
        python: `
def merge_lists(lists):
    if not lists:                                        #@ none
        return []                                        #@ none
    while len(lists) > 1:                                #@ round
        merged = []                                      #@ round
        for i in range(0, len(lists), 2):                #@ round
            if i + 1 < len(lists):
                merged.append(merge(lists[i], lists[i + 1]))
            else:                                        #@ alone
                merged.append(lists[i])                  #@ alone
        lists = merged
    return lists[0]                                      #@ end

def merge(a, b):
    out = []
    p = q = 0
    while p < len(a) and q < len(b):                     #@ smaller
        if a[p] <= b[q]:                                 #@ smaller
            out.append(a[p])                             #@ smaller
            p += 1                                       #@ smaller
        else:
            out.append(b[q])                             #@ smaller
            q += 1                                       #@ smaller
    return out + a[p:] + b[q:]                           #@ rest
`,
        js: `
function mergeLists(lists) {
  if (lists.length === 0) return [];                     //@ none
  while (lists.length > 1) {                             //@ round
    const merged = [];                                   //@ round
    for (let i = 0; i < lists.length; i += 2) {          //@ round
      if (i + 1 < lists.length) {
        merged.push(merge(lists[i], lists[i + 1]));
      } else {                                           //@ alone
        merged.push(lists[i]);                           //@ alone
      }
    }
    lists = merged;
  }
  return lists[0];                                       //@ end
}

function merge(a, b) {
  const out = [];
  let p = 0, q = 0;
  while (p < a.length && q < b.length) {                 //@ smaller
    out.push(a[p] <= b[q] ? a[p++] : b[q++]);            //@ smaller
  }
  while (p < a.length) out.push(a[p++]);                 //@ rest
  while (q < b.length) out.push(b[q++]);                 //@ rest
  return out;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] mergeLists(int[][] lists) {
    if (lists.length == 0) return new int[0];            //@ none
    while (lists.length > 1) {                           //@ round
      int[][] merged = new int[(lists.length + 1) / 2][];   //@ round
      for (int i = 0; i < lists.length; i += 2) {        //@ round
        if (i + 1 < lists.length) {
          merged[i / 2] = merge(lists[i], lists[i + 1]);
        } else {                                         //@ alone
          merged[i / 2] = lists[i];                      //@ alone
        }
      }
      lists = merged;
    }
    return lists[0];                                     //@ end
  }

  static int[] merge(int[] a, int[] b) {
    int[] out = new int[a.length + b.length];
    int p = 0, q = 0, n = 0;
    while (p < a.length && q < b.length) {               //@ smaller
      out[n++] = a[p] <= b[q] ? a[p++] : b[q++];         //@ smaller
    }
    while (p < a.length) out[n++] = a[p++];              //@ rest
    while (q < b.length) out[n++] = b[q++];              //@ rest
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> mergeTwo(const vector<int>& a, const vector<int>& b) {
  vector<int> out;
  size_t p = 0, q = 0;
  while (p < a.size() && q < b.size()) {                 //@ smaller
    out.push_back(a[p] <= b[q] ? a[p++] : b[q++]);       //@ smaller
  }
  while (p < a.size()) out.push_back(a[p++]);            //@ rest
  while (q < b.size()) out.push_back(b[q++]);            //@ rest
  return out;
}

vector<int> mergeLists(vector<vector<int>> lists) {
  if (lists.empty()) return {};                          //@ none
  while (lists.size() > 1) {                             //@ round
    vector<vector<int>> merged;                          //@ round
    for (size_t i = 0; i < lists.size(); i += 2) {       //@ round
      if (i + 1 < lists.size()) {
        merged.push_back(mergeTwo(lists[i], lists[i + 1]));
      } else {                                           //@ alone
        merged.push_back(lists[i]);                      //@ alone
      }
    }
    lists = merged;
  }
  return lists[0];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes one value from each list in turn',
      js: `
function mergeLists(lists) {
  const result = [], longest = Math.max(0, ...lists.map((list) => list.length));
  for (let c = 0; c < longest; c++) result.push(...lists.filter((list) => c < list.length).map((list) => list[c]).sort((a, b) => a - b));
  return result;
}
`,
    },
    {
      name: 'Merges in pairs and forgets the rest of the longer list',
      js: `
function mergeLists(lists) {
  const merge = (a, b) => {
    const out = [];
    let p = 0, q = 0;
    while (p < a.length && q < b.length) out.push(a[p] <= b[q] ? a[p++] : b[q++]);
    return out;
  };
  return lists.length ? lists.reduce(merge) : [];
}
`,
    },
    {
      name: 'Keeps equal values only once',
      js: `
function mergeLists(lists) {
  return [...new Set(lists.flat())].sort((a, b) => a - b);
}
`,
    },
    {
      name: 'Leaves out the list without a partner',
      js: `
function mergeLists(lists) {
  while (lists.length > 1) {
    const next = [];
    for (let i = 0; i + 1 < lists.length; i += 2) next.push([...lists[i], ...lists[i + 1]].sort((a, b) => a - b));
    lists = next;
  }
  return lists[0] ?? [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the lists in turn', text: 'The fronts of all lists are not the k smallest values. Three small values may stand one behind the other in the same list, and then the others have to wait.', wrong: 'Takes one value from each list in turn', shows: { lists: [[1, 2], [5]] } },
    { title: 'Forgetting the rest', text: 'When one of two lists is used up, the other one usually still has values. They are sorted and all larger, so append them as they are.', wrong: 'Merges in pairs and forgets the rest of the longer list', shows: { lists: [[1, 6, 8], [3]] } },
    { title: 'Losing the list without a partner', text: 'With an odd number of lists the last one has nobody to merge with. It must still be handed on to the next round.', wrong: 'Leaves out the list without a partner', shows: { lists: [[4], [2], [3]] } },
    { title: 'Adding one list after the other to the result', text: 'Merging the first list with the second, the result with the third and so on gives the right answer, but the early values are copied again each time. With k lists of equal length that is N · k / 2 steps, not N log k.' },
    { title: 'Reading the front of an empty list', text: 'Before a value goes into the heap, ask whether there is one. This holds at the beginning, for lists that are empty from the start, and later at the end of each list.' },
  ],
  questions: [
    { q: 'Why not put all values together and sort them?', a: 'You can, and it costs N log N steps. But it throws away that the lists are sorted already. With log k in place of log N you save most when there are few long lists.' },
    { q: 'Which is better, the heap or merging in pairs?', a: 'Both make about N log k comparisons. Merging in pairs is quicker when everything is in memory. The heap gives out the first values at once and needs only one value of each list at a time, so it also works with files and streams.' },
    { q: 'What changes for linked lists?', a: 'Nothing in the idea. The front is the first node, and moving on means following its arrow. Merging needs no new nodes then, you only bend the arrows, and the extra space shrinks to the heap.' },
    { q: 'Why must the heap remember which list a value came from?', a: 'Because the next candidate has to come from the same list. A value alone does not say that, and equal values can be at the front of several lists.' },
    { q: 'Where is this used?', a: 'When a file is too large to be sorted in memory: sort pieces of it, write them to disk and merge them. Databases do the same when they join sorted parts of an index.' },
  ],
}
