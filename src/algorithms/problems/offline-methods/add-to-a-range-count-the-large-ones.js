const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const plants = (a, b) => (a === b ? `plant ${a}` : `the plants ${a} to ${b}`)
const big = (text) => text[0].toUpperCase() + text.slice(1)
const inSun = (tops, x) => range(0, tops.length).filter((i) => tops[i] >= x)
const place = (k) => ['1st', '2nd', '3rd'][k] ?? `${k + 1}th`

export default {
  rank: 782,
  title: 'Add to a range, count the large ones',
  known: ['square root decomposition', 'lazy addition'],
  also: ['range add count greater than x', 'sqrt decomposition with sorted blocks', 'count values above a limit with range updates', 'lazy update'],
  level: 'hard',
  sections: ['binary-search', 'range-queries'],
  tags: ['square root blocks', 'sorting', 'binary search'],
  topics: ['sorting', 'searching', 'arrays'],
  about: 'Whole stretches of a row grow by the same number. In between, count how many values have reached x.',

  task: [
    'Plants in pots stand in a row on a bench. `tops[i]` says at what height above the bench plant `i` ends, in cm. The sun comes in over a wall, so only the upper part of the room is in the light.',
    'The list `calls` says what happens, one thing after the other. `[first, last, cm]` means: boards that are `cm` thick are put under all plants from `first` to `last`, both included. They stay there. `[x]` means: now the light begins `x` cm above the bench.',
    'For each `[x]` return how many plants reach into the light, that is, end at a height of `x` cm or more. Plants are numbered from 0.',
  ],
  call: {
    name: 'plantsInTheSun',
    takes: {
      tops: { type: 'int[]', label: 'Height of each plant in cm', min: 1, max: 1000, least: 1, upTo: 40000, most: 10 },
      calls: { type: 'int[][]', label: '[first, last, cm] or [x]', min: 0, max: 5000000, least: 1, upTo: 5000, most: 6 },
    },
    gives: 'int[]',
    valid({ tops, calls }) {
      for (const c of calls) {
        if (c.length !== 1 && c.length !== 3) return 'Calls: write [2, 8, 3] to put 3 cm under the plants 2 to 8, and [7] for light from 7 cm on.'
        if (c.length === 1) { if (c[0] < 1) return 'Calls: the light has to begin at 1 cm or higher.'; continue }
        if (c[0] > c[1]) return `Calls: [${c.join(', ')}] ends before it begins.`
        if (c[1] >= tops.length) return `Calls: there is no plant ${c[1]}. The last one is number ${tops.length - 1}.`
        if (c[2] < 1 || c[2] > 1000) return `Calls: boards have to be 1 to 1,000 cm thick, see [${c.join(', ')}].`
      }
    },
  },
  examples: [
    { in: { tops: [2, 9, 4, 7, 2, 5, 8, 6, 8, 6], calls: [[2, 8, 3], [8], [0, 7, 1], [5]] }, out: [6, 9], why: 'With 3 cm under the plants 2 to 8 the heights are 2, 9, 7, 10, 5, 8, 11, 9, 11 and 6. Six of these ten reach 8 cm. After the second boards only plant 0 stays below 5 cm.' },
    { in: { tops: [4, 6, 5, 8], calls: [[1, 1, 2], [7], [0, 3, 1], [6], [10]] }, out: [2, 3, 0], why: 'First plant 1 is lifted to 8 cm, as high as plant 3. Then all four are lifted by 1 cm, and plant 2 just reaches 6 cm. No plant ends at 10 cm or more.' },
  ],
  limits: [
    { is: '1 to 40,000 plants, 1 to 5,000 calls', so: 'Touching every plant for every call would be up to 200 million steps.' },
    { is: 'Plants and boards from 1 to 1,000 cm', so: 'After 5,000 calls a plant can end at 5 million cm. An int is large enough for that.' },
    { is: 'x from 1 to 5,000,000 cm' },
  ],
  hints: [
    'All plants of a group are lifted by the same boards. Who is the tallest of the group now, and who the second tallest? What has not changed?',
    'If the heights of a group are sorted, one search is enough to count those that reach x. Do you have to write new heights into the sorted list when the whole group is lifted?',
    'Put the plants on trays of about √n. If a tray is lifted as a whole, note only how thick the boards under it are. What must a plant measure without these boards to reach x?',
  ],
  asks: {
    views: { plants: { type: 'row', bars: true, label: 'height of each plant in cm' } },
    *steps({ tops }) {
      const draw = (say, cells, tone = {}) => ({ say, vars: {}, plants: { cells, tone } })
      const one = tops.map((h, i) => (i >= 2 && i <= 8 ? h + 3 : h)), two = one.map((h, i) => (i <= 7 ? h + 1 : h))
      yield draw('Ten plants on a bench. The number above each bar is the height at which the plant ends.', tops)
      yield draw('Boards of 3 cm are put under the plants 2 to 8. They all end 3 cm higher now, the other three stay.', one, { now: range(2, 9) })
      yield draw('The light begins at 8 cm. Plant 5 ends at exactly 8 cm, and that is enough. Plant 2 ends at 7 cm and gets no sun.', one, { good: [5], bad: [2] })
      yield draw('These six plants end at 8 cm or higher. So the first answer is 6.', one, { good: inSun(one, 8) })
      yield draw('Now 1 cm is put under the plants 0 to 7. The first boards stay where they are, so plant 4 stands on 4 cm.', two, { now: range(0, 8), pair: [4] })
      yield draw('Light from 5 cm on: all but plant 0 reach it. The second answer is 9.', two, { good: inSun(two, 5), bad: [0] })
    },
  },
  cases: [
    { name: 'A single plant', in: { tops: [5], calls: [[5], [6], [0, 0, 1], [6]] } },
    { name: 'Only the middle of one group', in: { tops: [1, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[4, 4, 5], [2], [3, 4, 1], [2], [7, 8, 3], [3]] } },
    { name: 'All plants are lifted each time', in: { tops: [3, 1, 4, 1, 5, 9, 2, 6], calls: [[0, 7, 2], [5], [0, 7, 2], [9], [0, 7, 10], [14]] } },
    { name: 'From the middle of a group to another', in: { tops: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2], calls: [[3, 9, 4], [6], [5, 10, 1], [7], [0, 4, 3], [5]] } },
    { name: 'The order within a group turns round', in: { tops: [9, 5, 1, 7], calls: [[1, 1, 9], [2, 3, 6], [8], [13], [10], [14]] } },
    { name: 'The last group is shorter', in: { tops: [4, 4, 4, 4, 4], calls: [[3, 4, 2], [6], [4, 4, 1], [7], [0, 3, 3], [7]] } },
    { name: 'Exactly at the border', in: { tops: [7, 6, 8], calls: [[7], [0, 1, 1], [7], [8]] } },
    { name: 'No question at all', in: { tops: [1, 2], calls: [[0, 1, 1]] } },
    { name: 'Thick boards and very high light', in: { tops: [1000, 1], calls: [[0, 0, 1000], [2000], [5000000], [1]] } },
  ],
  large: [1000, 40000],
  random(r, size) {
    const n = size ?? r.int(1, 10), high = size ? 1000 : 9, calls = []
    let lifted = 0 // how much an average plant has been lifted so far
    for (let k = size ? Math.max(4, size >> 3) : r.int(2, 6); k > 0; k--) {
      if (r.chance(0.5)) {
        const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)].sort((x, y) => x - y), cm = r.int(1, size ? 1000 : 5)
        lifted += (cm * (b - a + 1)) / n
        calls.push([a, b, cm])
      } else calls.push([Math.max(1, Math.round(lifted * (0.5 + r.int(0, 10) / 10)) + r.int(1, high))])
    }
    return { tops: r.list(n, () => r.int(1, high)), calls }
  },
  // Every lift covers nearly all plants and cuts the first and the last group
  worst: (n) => ({ tops: range(0, n).map((i) => 1 + ((i * 7919) % 1000)), calls: range(0, Math.max(4, n >> 3)).map((k) => (k % 2 ? [500 * ((k >> 1) + 1) + 500 - (k % 9) * 50] : [1, n - 2, 500])) }),

  approaches: [
    {
      id: 'touch-every-plant',
      name: 'Touch every plant',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'n plants and q calls. A call that lifts touches up to n plants, and a call that asks looks at all n of them. The copy at the start only leaves the input as it was.',
      idea: 'Keep the height of each plant up to date. When boards are put under a stretch, add their thickness to each plant in it. When the light is set to `x`, go along the row and count the plants that end at `x` or higher.',
      right: 'At any time the list holds the real heights, and every plant is compared with x. So exactly those in the light are counted.',
      use: 'For a few hundred plants, or when there are only a few calls.',
      views: { plants: { type: 'row', bars: true, label: 'height of each plant in cm' } },
      *steps(input) {
        const tops = [...input.tops], n = tops.length, answer = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars, plants: { cells: [...tops], tone } })
        yield draw([], 'Wanted: for each light how many plants reach it. Keep all heights up to date and count when asked.')
        for (const [first, last, cm] of input.calls) {
          if (last !== undefined) {
            for (let i = first; i <= last; i++) tops[i] += cm
            yield draw('lift', `Boards of ${cm} cm under ${plants(first, last)}. Add ${cm} to each of them, one by one: ${some(last - first + 1, 'plant')} touched.`, { now: range(first, last + 1) })
          } else {
            const good = inSun(tops, first)
            answer.push(good.length)
            yield draw(['count', 'save'], `Light from ${first} cm on. Look at ${n === 1 ? 'the only plant' : `all ${n} plants`}: ${good.length ? `${good.length} ${good.length === 1 ? 'ends' : 'end'}` : 'none ends'} at ${first} cm or higher.`, { good }, { x: first })
          }
        }
        yield draw('end', `Each light looks at all ${some(n, 'plant')}, and a lift at all plants in its stretch. With 40,000 plants and 5,000 calls that can be 200 million steps.`)
        return answer
      },
      code: {
        python: `
def plants_in_the_sun(tops, calls):
    tops = list(tops)
    answer = []
    for call in calls:
        if len(call) == 3:
            first, last, cm = call
            for i in range(first, last + 1):
                tops[i] += cm                #@ lift
        else:
            x = call[0]
            count = sum(1 for h in tops if h >= x)   #@ count
            answer.append(count)             #@ save
    return answer                            #@ end
`,
        js: `
function plantsInTheSun(tops, calls) {
  tops = [...tops];
  const answer = [];
  for (const call of calls) {
    if (call.length === 3) {
      const [first, last, cm] = call;
      for (let i = first; i <= last; i++) tops[i] += cm;   //@ lift
    } else {
      const x = call[0];
      let count = 0;
      for (const h of tops) if (h >= x) count++;   //@ count
      answer.push(count);                    //@ save
    }
  }
  return answer;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] plantsInTheSun(int[] given, int[][] calls) {
    int[] tops = given.clone();
    List<Integer> answer = new ArrayList<>();
    for (int[] call : calls) {
      if (call.length == 3) {
        for (int i = call[0]; i <= call[1]; i++) tops[i] += call[2];   //@ lift
      } else {
        int count = 0;
        for (int h : tops) if (h >= call[0]) count++;   //@ count
        answer.add(count);                   //@ save
      }
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> plantsInTheSun(vector<int> tops, const vector<vector<int>>& calls) {
  vector<int> answer;
  for (const vector<int>& call : calls) {
    if (call.size() == 3) {
      for (int i = call[0]; i <= call[1]; i++) tops[i] += call[2];   //@ lift
    } else {
      int count = 0;
      for (int h : tops) if (h >= call[0]) count++;   //@ count
      answer.push_back(count);               //@ save
    }
  }
  return answer;                             //@ end
}
`,
      },
    },
    {
      id: 'boards-under-whole-trays',
      name: 'Boards under whole trays',
      time: 'O(n log n + q√n log n)', space: 'O(n)',
      cost: 'There are about √n trays of √n plants. A lift notes one number for each whole tray and sorts at most two trays again. A question searches once in each sorted tray. q is the number of calls.',
      idea: [
        'If a whole group of plants is lifted by the same boards, the tallest stays the tallest, and the order does not change at all. So put the plants on **trays** of about √n, and keep for each tray a sorted list of its heights.',
        'If a lift covers a whole tray, no plant on it is touched. Note only how thick the boards under the tray are: the list `under`. A lift can cover a tray in part only where it begins and where it ends. There put the boards under single plants, add them to their own heights and sort this tray again.',
        'The sorted lists hold the **own heights**: what a plant measures without the boards under its whole tray. So do not add the boards to every plant, but take them off the light: with 3 cm under the tray and light from 8 cm, a plant `need`s 5 cm of its own.',
      ],
      right: 'The real height of a plant is its own height plus the boards under its tray. Single lifts go into the own height, whole ones into the note, and each lift goes into exactly one of the two. A plant reaches x when own height plus boards is at least x, which is the same as own height at least x minus boards. In the sorted list all plants from the first such one to the end reach it.',
      use: 'When stretches grow and you have to count by size in between. For sums, for the largest value or for a single place a tree over the ranges is faster.',
      views: { plants: { type: 'row', bars: true, label: 'real height of each plant in cm' }, trays: { type: 'grid', label: 'each tray: boards, own heights sorted' } },
      *steps(input) {
        const own = [...input.tops], n = own.length, size = Math.ceil(Math.sqrt(n)), count = Math.ceil(n / size), under = Array(count).fill(0), answer = []
        const from = (b) => b * size, to = (b) => Math.min(b * size + size, n) - 1, name = (b) => (from(b) === to(b) ? `${from(b)}` : `${from(b)}-${to(b)}`)
        const sortTray = (b) => own.slice(from(b), to(b) + 1).sort((x, y) => x - y), sorted = range(0, count).map(sortTray), need = Array(count).fill('')
        const draw = (at, say, tone = {}, cells = {}, vars = {}) => ({
          at, say, vars: { size, ...vars },
          plants: { cells: own.map((h, i) => h + under[Math.floor(i / size)]), tone },
          trays: { rows: range(0, count).map((b) => [under[b], need[b], ...range(0, size).map((k) => sorted[b][k] ?? '')]), top: ['under', 'need', ...range(0, size).map(place)], left: range(0, count).map(name), tone: cells },
        })
        const row = (b) => sorted[b].map((_, k) => [b, k + 2])
        yield draw('sort', `Wanted: for each light how many plants reach it. Put the ${some(n, 'plant')} on trays of ${size}, ${Number.isInteger(Math.sqrt(n)) ? '' : 'just above '}the square root of ${n}, and sort the heights of each tray.`, {}, { now: range(0, count).flatMap(row) })
        for (const [first, last, cm] of input.calls) {
          if (last !== undefined) {
            const start = Math.floor(first / size), end = Math.floor(last / size), whole = (b) => first <= from(b) && to(b) <= last
            for (let b = start; b <= end; b++) {
              const lead = b === start ? `${cm} cm under ${plants(first, last)}. ` : ''
              if (whole(b)) {
                let e = b
                while (e < end && whole(e + 1)) e++
                const group = range(b, e + 1)
                group.forEach((t) => { under[t] += cm })
                yield draw('whole', `${lead}${group.length === 1 ? `Tray ${name(b)} is covered whole: note ${cm} cm more under it. ${from(b) === to(b) ? 'Its' : 'All its plants rise alike, so its'} list keeps the heights without these boards` : `The trays ${words(group.map(name))} are covered whole: note ${cm} cm more under each. Their lists stay as they are`}.`, { now: range(from(b), to(e) + 1) }, { now: group.map((t) => [t, 0]), kept: group.flatMap(row) })
                b = e
              } else {
                const lifted = range(Math.max(first, from(b)), Math.min(last, to(b)) + 1)
                lifted.forEach((i) => { own[i] += cm })
                sorted[b] = sortTray(b)
                yield draw(['single', 'again'], `${lead}Tray ${name(b)} is covered only in part. Add the ${cm} cm to the own height of ${lifted.length === 1 ? `plant ${lifted[0]}` : `the plants ${words(lifted)}`}, and sort this tray again.`, { now: lifted }, { now: row(b) })
              }
            }
            continue
          }
          const x = first, slow = !answer.length
          let found = 0
          const parts = []
          for (let b = 0; b < count; b++) {
            need[b] = x - under[b]
            const k = sorted[b].filter((h) => h < need[b]).length, good = sorted[b].length - k
            found += good
            parts.push(good)
            if (slow) yield draw(['need', 'search', 'count'], `${b ? '' : `Light from ${x} cm on. `}Tray ${name(b)} has ${under[b]} cm under it, so a plant needs ${x} - ${under[b]} = ${need[b]} cm of its own. ${good ? `${good === 1 ? '1 plant has' : `${good} plants have`} that${k ? `, from the ${place(k)} one on` : ''}` : 'None has that'}.${b ? ` So far ${found}.` : ''}`, { good: range(from(b), to(b) + 1).filter((i) => own[i] >= need[b]) }, { now: [[b, 0], [b, 1]], good: row(b).slice(k), gone: row(b).slice(0, k) }, { x })
          }
          answer.push(found)
          if (!slow) yield draw(['need', 'count', 'save'], `Light from ${x} cm on. ${count > 1 ? `Take the boards off for each tray: ${words(need)} cm are needed. One search in each list finds ${parts.join(' + ')} = ${some(found, 'plant')}` : `A plant needs ${need[0]} cm of its own. The search finds ${some(found, 'plant')}`}.`, { good: inSun(own.map((h, i) => h + under[Math.floor(i / size)]), x) }, { now: need.map((_, b) => [b, 1]), good: range(0, count).flatMap((b) => row(b).filter((_, k) => sorted[b][k] >= need[b])) }, { x })
          need.fill('')
        }
        yield draw('end', `However long a lift is, it goes plant by plant on two trays at most. Boards under all ${n} would be ${some(count, 'note')} and not a single plant.`, {}, { now: range(0, count).map((b) => [b, 0]) })
        return answer
      },
      code: {
        python: `
from bisect import bisect_left
from math import isqrt

def plants_in_the_sun(tops, calls):
    own = list(tops)
    n = len(own)
    size = isqrt(n - 1) + 1
    trays = [sorted(own[s:s + size]) for s in range(0, n, size)]   #@ sort
    under = [0] * len(trays)
    answer = []
    for call in calls:
        if len(call) == 1:
            x, count = call[0], 0
            for b, tray in enumerate(trays):
                need = x - under[b]                   #@ need
                k = bisect_left(tray, need)           #@ search
                count += len(tray) - k                #@ count
            answer.append(count)                      #@ save
            continue
        first, last, cm = call
        for b in range(first // size, last // size + 1):
            start, end = b * size, min(b * size + size, n)
            if first <= start and end - 1 <= last:
                under[b] += cm                        #@ whole
            else:
                for i in range(max(first, start), min(last + 1, end)):
                    own[i] += cm                      #@ single
                trays[b] = sorted(own[start:end])     #@ again
    return answer                                     #@ end
`,
        js: `
function plantsInTheSun(tops, calls) {
  const own = [...tops], n = own.length;
  const size = Math.ceil(Math.sqrt(n));
  const sortTray = (start) => own.slice(start, start + size).sort((a, b) => a - b);
  const trays = [];
  for (let s = 0; s < n; s += size) trays.push(sortTray(s));   //@ sort
  const under = Array(trays.length).fill(0), answer = [];
  for (const call of calls) {
    if (call.length === 1) {
      let count = 0;
      trays.forEach((tray, b) => {
        const need = call[0] - under[b];              //@ need
        let lo = 0, hi = tray.length;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (tray[mid] < need) lo = mid + 1;         //@ search
          else hi = mid;
        }
        count += tray.length - lo;                    //@ count
      });
      answer.push(count);                             //@ save
      continue;
    }
    const [first, last, cm] = call;
    for (let b = Math.floor(first / size); b * size <= last; b++) {
      const start = b * size, end = Math.min(start + size, n);
      if (first <= start && end - 1 <= last) {
        under[b] += cm;                               //@ whole
      } else {
        const to = Math.min(last + 1, end);
        for (let i = Math.max(first, start); i < to; i++) own[i] += cm;   //@ single
        trays[b] = sortTray(start);                   //@ again
      }
    }
  }
  return answer;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] plantsInTheSun(int[] tops, int[][] calls) {
    int[] own = tops.clone(), sorted = tops.clone();
    int n = own.length, size = (int) Math.ceil(Math.sqrt(n));
    for (int s = 0; s < n; s += size) Arrays.sort(sorted, s, Math.min(s + size, n));   //@ sort
    int[] under = new int[(n + size - 1) / size];
    List<Integer> answer = new ArrayList<>();
    for (int[] call : calls) {
      if (call.length == 1) {
        int count = 0;
        for (int b = 0; b < under.length; b++) {
          int need = call[0] - under[b];              //@ need
          int end = Math.min(b * size + size, n), lo = b * size, hi = end;
          while (lo < hi) {
            int mid = (lo + hi) / 2;
            if (sorted[mid] < need) lo = mid + 1;     //@ search
            else hi = mid;
          }
          count += end - lo;                          //@ count
        }
        answer.add(count);                            //@ save
        continue;
      }
      int first = call[0], last = call[1], cm = call[2];
      for (int b = first / size; b <= last / size; b++) {
        int start = b * size, end = Math.min(start + size, n);
        if (first <= start && end - 1 <= last) {
          under[b] += cm;                             //@ whole
        } else {
          int to = Math.min(last + 1, end);
          for (int i = Math.max(first, start); i < to; i++) own[i] += cm;   //@ single
          System.arraycopy(own, start, sorted, start, end - start);
          Arrays.sort(sorted, start, end);            //@ again
        }
      }
    }
    return answer.stream().mapToInt(x -> x).toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

vector<int> plantsInTheSun(vector<int> own, const vector<vector<int>>& calls) {
  int n = own.size(), size = ceil(sqrt(n));
  vector<int> sorted = own, under((n + size - 1) / size), answer;
  auto at = [&](int i) { return sorted.begin() + i; };
  for (int s = 0; s < n; s += size) sort(at(s), at(min(s + size, n)));   //@ sort
  for (const vector<int>& call : calls) {
    if (call.size() == 1) {
      int count = 0;
      for (int b = 0; b < int(under.size()); b++) {
        int start = b * size, end = min(start + size, n);
        int need = call[0] - under[b];                //@ need
        auto k = lower_bound(at(start), at(end), need);   //@ search
        count += at(end) - k;                         //@ count
      }
      answer.push_back(count);                        //@ save
      continue;
    }
    int first = call[0], last = call[1], cm = call[2];
    for (int b = first / size; b <= last / size; b++) {
      int start = b * size, end = min(start + size, n);
      if (first <= start && end - 1 <= last) {
        under[b] += cm;                               //@ whole
      } else {
        int to = min(last + 1, end);
        for (int i = max(first, start); i < to; i++) own[i] += cm;   //@ single
        copy(own.begin() + start, own.begin() + end, at(start));
        sort(at(start), at(end));                     //@ again
      }
    }
  }
  return answer;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'notes the boards for the whole tray, even if only a part is covered',
      js: `
function plantsInTheSun(tops, calls) {
  const size = Math.ceil(Math.sqrt(tops.length)), under = tops.map(() => 0), answer = [];
  for (const [first, last, cm] of calls) {
    if (last === undefined) answer.push(tops.filter((h, i) => h + under[Math.floor(i / size)] >= first).length);
    else for (let b = Math.floor(first / size); b * size <= last; b++) under[b] += cm;
  }
  return answer;
}`,
    },
    {
      name: 'raises x by the boards instead of lowering it',
      js: `
function plantsInTheSun(tops, calls) {
  const own = [...tops], n = own.length, size = Math.ceil(Math.sqrt(n)), under = tops.map(() => 0), answer = [];
  for (const [first, last, cm] of calls) {
    if (last === undefined) { answer.push(own.filter((h, i) => h >= first + under[Math.floor(i / size)]).length); continue; }
    for (let b = Math.floor(first / size); b * size <= last; b++) {
      const start = b * size, end = Math.min(start + size, n) - 1;
      if (first <= start && end <= last) under[b] += cm;
      else for (let i = Math.max(first, start); i <= Math.min(last, end); i++) own[i] += cm;
    }
  }
  return answer;
}`,
    },
    {
      name: 'does not sort a tray again after lifting single plants',
      js: `
function plantsInTheSun(tops, calls) {
  const own = [...tops], n = own.length, size = Math.ceil(Math.sqrt(n)), trays = [], under = [], answer = [];
  for (let s = 0; s < n; s += size) { trays.push(own.slice(s, s + size).sort((a, b) => a - b)); under.push(0); }
  for (const [first, last, cm] of calls) {
    if (last === undefined) {
      answer.push(trays.reduce((sum, tray, b) => sum + tray.filter((h) => h + under[b] >= first).length, 0));
      continue;
    }
    for (let b = Math.floor(first / size); b * size <= last; b++) {
      const start = b * size, end = Math.min(start + size, n) - 1;
      if (first <= start && end <= last) under[b] += cm;
      else for (let i = Math.max(first, start); i <= Math.min(last, end); i++) own[i] += cm;
    }
  }
  return answer;
}`,
    },
    {
      name: 'treats the two ends apart, even if both lie on one tray',
      js: `
function plantsInTheSun(tops, calls) {
  const own = [...tops], n = own.length, size = Math.ceil(Math.sqrt(n)), answer = [];
  for (const [first, last, cm] of calls) {
    if (last === undefined) { answer.push(own.filter((h) => h >= first).length); continue; }
    const left = Math.floor(first / size), right = Math.floor(last / size);
    for (let i = first; i < Math.min(left * size + size, n); i++) own[i] += cm;
    for (let i = (left + 1) * size; i < right * size; i++) own[i] += cm;
    for (let i = right * size; i <= last; i++) own[i] += cm;
  }
  return answer;
}`,
    },
  ],
  mistakes: [
    { title: 'Lifting a tray that is only half covered', text: 'The note under a tray counts for all of its plants. If the boards reach only under some of them, those plants have to be lifted one by one. That happens on at most two trays per call, the first and the last one.', wrong: 'notes the boards for the whole tray, even if only a part is covered', shows: { tops: [1, 1, 1, 1], calls: [[0, 2, 5], [6]] } },
    { title: 'Raising the light instead of lowering it', text: 'If the tray stands higher, a plant needs less height of its own, not more. So the boards are taken off x. If you add them to x, a tray gets darker each time it is lifted.', wrong: 'raises x by the boards instead of lowering it', shows: { tops: [2, 3], calls: [[0, 1, 4], [6]] } },
    { title: 'Searching in a list that is out of date', text: 'After single plants have been lifted, the sorted list of this tray is wrong: the heights in it are old. Build it anew from the own heights. Only whole lifts leave it as it is.', wrong: 'does not sort a tray again after lifting single plants', shows: { tops: [1, 1, 1, 1], calls: [[0, 0, 5], [6]] } },
    { title: 'Both ends on the same tray', text: 'It is common to write one loop for the left end, one for the middle and one for the right end. If the lift begins and ends on the same tray, two of these loops run over it, and plants outside the stretch are lifted too. One loop over the trays with `max` and `min` avoids that.', wrong: 'treats the two ends apart, even if both lie on one tray', shows: { tops: [1, 1, 1, 1, 1, 1, 1, 1, 1], calls: [[4, 4, 2], [3]] } },
    { title: 'Missing the plants that just reach the light', text: 'A plant that ends at exactly x counts. So search for the first own height that is not smaller than what is needed, and not for the first one that is larger.' },
  ],
  questions: [
    { q: 'Why not a tree over the ranges, as for sums?', a: 'The sum of a range follows from the sums of its two halves. The number of plants that reach any x does not follow from a few numbers: each node would need a sorted list. A lift that covers a node in part would change its list, up to the top one with all plants.' },
    { q: 'Do I have to sort a tray again completely?', a: 'No. The lifted plants are still in order among themselves, and so are the ones that were not lifted. Merge the two lists as in merge sort. Then a lift costs only O(√n) steps.' },
    { q: 'What if boards are taken away again?', a: 'That works without a change. Taking away 3 cm is a lift by -3 cm: whole trays get a smaller note, single plants a smaller own height. The order on a whole tray stays the same.' },
    { q: 'How do I find the 10th tallest plant?', a: 'Search for the largest x that at least 10 plants reach. Each guess is one question of this kind, and halving needs about 20 of them for heights up to a million.' },
    { q: 'Why √n plants on a tray?', a: 'Small trays mean many trays: many notes for a lift and many searches for a question. Large trays mean a lot to sort again where a lift begins and ends. With about √n trays of √n plants neither of the two gets out of hand.' },
  ],
  related: ['numbers-above-x-in-a-range', 'add-to-a-range-ask-for-a-range', 'add-to-a-range-ask-for-one-place', 'most-frequent-value-in-a-range', 'jump-through-a-row-of-springs'],
}
