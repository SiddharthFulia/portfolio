const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const rising = (list) => [...list].sort((a, b) => a - b)
const scaleOf = (tones) => ({ from: Math.min(...tones), to: Math.max(...tones), points: tones })
const pairsAsWords = (n) => (n === 1 ? 'one pair' : `${n} pairs`)
const named = (pairs) => pairs.map((pair) => pair.join(', '))

export default {
  rank: 710,
  title: 'Pairs with the smallest difference',
  also: ['minimum absolute difference', 'closest pair of numbers', 'closest numbers in a list'],
  level: 'easy',
  tags: ['sorting'],
  topics: ['sorting'],
  about: 'Among all pairs of numbers in a list, find those that lie closest together, and return every one of them.',

  task: [
    'A piano tuner has a box of old tuning forks. The tone of each one is written down as a number in `tones`, and no two are the same. The closer two numbers are, the more alike the forks sound. He wants to know which two are the hardest to tell apart.',
    'Return all pairs whose difference is as small as any in the box. Write the lower tone of a pair first, and sort the pairs by their lower tone.',
  ],
  call: {
    name: 'closestPairs',
    takes: { tones: { type: 'int[]', label: 'Tones', min: 1, max: 1000000, least: 2, upTo: 20000, most: 8 } },
    gives: 'int[][]',
    valid: ({ tones }) => (new Set(tones).size < tones.length ? 'Tones: all numbers are different.' : undefined),
  },
  examples: [
    { in: { tones: [31, 12, 24, 40, 15, 27, 52] }, out: [[12, 15], [24, 27]], why: '12 and 15 are 3 apart, 24 and 27 as well. No two others are that close, 27 and 31 come nearest with 4.' },
    { in: { tones: [70, 10, 40] }, out: [[10, 40], [40, 70]], why: 'Both pairs are 30 apart. One tone may belong to two pairs.' },
    { in: { tones: [90, 88, 50, 51] }, out: [[50, 51]], why: '90 and 88 look close, but 50 and 51 are only 1 apart. So the first pair does not count any more.' },
  ],
  limits: [
    { is: '2 to 20,000 tones', so: 'They form up to 199,990,000 pairs. Most of them need not be looked at.' },
    { is: 'All tones are different, from 1 to 1,000,000', so: 'So the smallest difference is at least 1.', met: ({ tones }) => tones.includes(1) && tones.includes(1000000) },
  ],
  hints: [
    'Draw the tones as points on a line. Which two points can be the closest ones?',
    'Take two points with a third one between them. Can they be the closest pair of all?',
    'Bring the points into the order in which they stand on the line. Then look only at each one and the next.',
  ],
  asks: {
    views: { tones: { type: 'row', label: 'tones', index: false }, line: { type: 'line', label: 'the same tones on a line' } },
    *steps({ tones }) {
      const draw = (say, tone = {}, gap) => ({ say, vars: {}, tones: { cells: tones, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((x) => tones.indexOf(x))])) }, line: { ...scaleOf(tones), tone, ...(gap && { span: { gap } }) } })
      yield draw('Seven tuning forks lie in a box, each with a number for its tone.')
      yield draw('12 and 24 are 12 apart. On the line that is the length between the two points.', { pair: [12, 24] }, [12, 24])
      yield draw('12 and 15 are only 3 apart. No two forks are closer.', { good: [12, 15] }, [12, 15])
      yield draw('24 and 27 are 3 apart too. All such pairs are wanted, not just one.', { good: [12, 15, 24, 27] }, [24, 27])
      yield draw('27 and 31 come very near with 4. That is not the smallest, so this pair does not count.', { good: [12, 15, 24], bad: [27, 31] }, [27, 31])
    },
  },
  cases: [
    { name: 'Two forks', in: { tones: [44, 20] } },
    { name: 'All steps are equal', in: { tones: [10, 20, 30, 40, 50] } },
    { name: 'A falling list', in: { tones: [90, 70, 60, 40, 30, 10] } },
    { name: 'A closer pair comes last', in: { tones: [10, 14, 30, 34, 60, 61] } },
    { name: 'First and last belong together', in: { tones: [33, 80, 60, 10, 32] } },
    { name: 'Numbers of different length', in: { tones: [1000, 10, 100, 11] } },
    { name: 'Lowest and highest tone', in: { tones: [1000000, 1, 500000] } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(2, 8)) {
    const top = n > 8 ? 99999 : r.pick([12, 40, 99]), all = new Set()
    while (all.size < n) all.add(r.int(1, top))
    return { tones: [...all] }
  },
  worst: (n) => ({ tones: range(0, n).map((i) => 3 * ((i * 7919) % n) + 1) }),

  approaches: [
    {
      id: 'every-pair',
      name: 'Compare every pair',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n · (n − 1) / 2 differences, for 20,000 tones 200 million. At most n − 1 pairs are kept.',
      idea: [
        'Take each tone and work out how far it is from all that follow in the list. Remember the smallest difference so far and the pairs that have it.',
        'When a pair is closer than all before, the old pairs are worthless: empty the list and start it anew with this one. When it is just as close, add it. At the end sort the pairs.',
      ],
      right: 'Each pair of tones is looked at once. The list always holds exactly the pairs with the smallest difference seen up to now, since a smaller one throws out all others. After the last pair this is the smallest difference of all.',
      use: 'For small lists, or when the things have no order on a line, such as points in a plane.',
      views: { line: { type: 'line', label: 'tones on a line' }, pairs: { type: 'set', label: 'closest pairs so far' } },
      *steps({ tones }) {
        const n = tones.length
        let best = Infinity, pairs = []
        yield { at: 'begin', say: `No pair is known yet, so any difference will be the smallest. ${n} tones make ${pairsAsWords((n * (n - 1)) / 2)}.`, vars: { best }, line: scaleOf(tones), pairs: { cells: [] } }
        for (let i = 0; i < n - 1; i++) {
          const a = tones[i], before = best, had = pairs.length
          for (let j = i + 1; j < n; j++) {
            const b = tones[j], gap = Math.abs(a - b)
            if (gap < best) { best = gap; pairs = [] }
            if (gap === best) pairs.push([Math.min(a, b), Math.max(a, b)])
          }
          const rest = tones.slice(i + 1), near = Math.min(...rest.map((b) => Math.abs(a - b))), who = rest.filter((b) => Math.abs(a - b) === near)
          const say = best < before && had ? `${a} is only ${best} away from ${words(who)}. That is closer than ${before}, so the old pairs go out.` : best < before ? `${a} against the ${rest.length === 1 ? 'only other one' : `${rest.length} others`}: ${words(who)} ${who.length === 1 ? 'is' : 'are'} closest, ${near} away. Keep that.` : near === best ? `${a} is ${near} away from ${words(who)}. That is as close as the best, so it is added.` : `${a} against the ${rest.length === 1 ? 'last one' : `${rest.length} behind it in the list`}: at best ${near} away. ${best} is closer.`
          yield { at: best < before ? ['gap', 'fresh', 'add'] : near === best ? ['gap', 'add'] : 'gap', say, vars: { best, a }, line: { ...scaleOf(tones), tone: { gone: tones.slice(0, i), [near === best ? 'good' : 'pair']: who, now: [a] }, span: { gap: [Math.min(a, who[0]), Math.max(a, who[0])] } }, pairs: { cells: named(pairs), tone: { good: named(pairs).slice(best < before ? 0 : had) } } }
        }
        pairs.sort((p, q) => p[0] - q[0])
        yield { at: 'end', say: `All pairs were compared. ${best} is the smallest difference, and ${pairsAsWords(pairs.length)} ${pairs.length === 1 ? 'has' : 'have'} it.`, vars: { best }, line: { ...scaleOf(tones), tone: { good: [...new Set(pairs.flat())] } }, pairs: { cells: named(pairs), tone: { good: named(pairs) } } }
        return pairs
      },
      code: {
        python: `
def closest_pairs(tones):
    best, pairs = float("inf"), []               #@ begin
    for i, a in enumerate(tones):
        for b in tones[i + 1:]:
            gap = abs(a - b)                     #@ gap
            if gap < best:
                best, pairs = gap, []            #@ fresh
            if gap == best:
                pairs.append([min(a, b), max(a, b)])   #@ add
    return sorted(pairs)                         #@ end
`,
        js: `
function closestPairs(tones) {
  let best = Infinity, pairs = [];               //@ begin
  for (let i = 0; i < tones.length; i++) {
    for (let j = i + 1; j < tones.length; j++) {
      const low = Math.min(tones[i], tones[j]), high = Math.max(tones[i], tones[j]);
      const gap = high - low;                    //@ gap
      if (gap < best) {
        best = gap;                              //@ fresh
        pairs = [];
      }
      if (gap === best) pairs.push([low, high]); //@ add
    }
  }
  return pairs.sort((p, q) => p[0] - q[0]);      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[][] closestPairs(int[] tones) {
    int best = Integer.MAX_VALUE;                //@ begin
    List<int[]> pairs = new ArrayList<>();       //@ begin
    for (int i = 0; i < tones.length; i++) {
      for (int j = i + 1; j < tones.length; j++) {
        int low = Math.min(tones[i], tones[j]), high = Math.max(tones[i], tones[j]);
        int gap = high - low;                    //@ gap
        if (gap < best) {
          best = gap;                            //@ fresh
          pairs.clear();                         //@ fresh
        }
        if (gap == best) pairs.add(new int[] {low, high});   //@ add
      }
    }
    pairs.sort((p, q) -> p[0] - q[0]);           //@ end
    return pairs.toArray(new int[0][]);
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> closestPairs(const vector<int>& tones) {
  int best = INT_MAX, n = tones.size();          //@ begin
  vector<vector<int>> pairs;
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      int low = min(tones[i], tones[j]), high = max(tones[i], tones[j]);
      int gap = high - low;                      //@ gap
      if (gap < best) {
        best = gap;                              //@ fresh
        pairs.clear();
      }
      if (gap == best) pairs.push_back({low, high});   //@ add
    }
  }
  sort(pairs.begin(), pairs.end());              //@ end
  return pairs;
}
`,
      },
    },
    {
      id: 'sort-and-look-next',
      name: 'Sort, then look only at the next one',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 20,000 tones takes about 300,000 comparisons. After that 19,999 differences are left instead of 200 million.',
      idea: [
        'Sorting puts the tones as they stand on the line. Now look at two that are not neighbours: another tone lies between them. It is closer to both than they are to each other. So such a pair can never be a closest one.',
        'Only neighbours are left. Walk along them once and keep the pairs with the smallest difference, as before. They come in the right order by themselves.',
      ],
      right: 'Suppose a and c were a closest pair and b stood between them. Then b − a is smaller than c − a, because the tones are all different. That is a contradiction. So every closest pair consists of two neighbours in the sorted list, and each pair of neighbours is looked at.',
      use: 'Always, when the values stand on a line. The same idea finds the closest dates, prices or heights.',
      views: { sorted: { type: 'row', label: 'tones, sorted', index: false }, line: { type: 'line', label: 'tones on a line' }, pairs: { type: 'set', label: 'closest pairs so far' } },
      *steps({ tones }) {
        const sorted = rising(tones), n = sorted.length
        let best = Infinity, pairs = []
        const draw = (at, say, tone = {}, gap, fresh = 0) => ({ at, say, vars: { best }, sorted: { cells: sorted, tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((x) => sorted.indexOf(x))])) }, line: { ...scaleOf(sorted), tone, ...(gap && { span: { gap } }) }, pairs: { cells: named(pairs), tone: { good: named(pairs).slice(pairs.length - fresh) } } })
        yield draw('sort', 'Sort the tones. Now they stand in the list as they do on the line.')
        if (n > 2) yield draw([], `${sorted[0]} and ${sorted[2]} cannot be a closest pair: ${sorted[1]} lies between them and is closer to both. So only neighbours count.`, { bad: [sorted[0], sorted[2]], now: [sorted[1]] }, [sorted[0], sorted[2]])
        for (let i = 1; i < n; i++) {
          const a = sorted[i - 1], b = sorted[i], gap = b - a, had = pairs.length, before = best
          if (gap < best) { best = gap; pairs = [] }
          if (gap === best) pairs.push([a, b])
          yield draw(gap < before ? ['gap', 'fresh', 'add'] : gap === best ? ['gap', 'add'] : 'gap', gap < before ? (had ? `${a} and ${b}: ${gap} apart, closer than ${before}. The old pairs go out, this one stays.` : `${a} and ${b}: ${gap} apart. It is the first pair, so keep it.`) : gap === best ? `${a} and ${b}: ${gap} apart, as close as the best. Add the pair.` : `${a} and ${b}: ${gap} apart. ${best} is closer, so go on.`, { gone: sorted.slice(0, i - 1), [gap === best ? 'good' : 'pair']: [a, b] }, [a, b], gap === best ? 1 : 0)
        }
        yield draw('end', `${n - 1} ${n === 2 ? 'difference was' : 'differences were'} enough. The smallest is ${best}, and ${pairsAsWords(pairs.length)} ${pairs.length === 1 ? 'has' : 'have'} it.`, { good: [...new Set(pairs.flat())] }, undefined, pairs.length)
        return pairs
      },
      code: {
        python: `
def closest_pairs(tones):
    tones = sorted(tones)                        #@ sort
    best, pairs = float("inf"), []
    for a, b in zip(tones, tones[1:]):
        if b - a < best:                         #@ gap
            best, pairs = b - a, []              #@ fresh
        if b - a == best:
            pairs.append([a, b])                 #@ add
    return pairs                                 #@ end
`,
        js: `
function closestPairs(tones) {
  const sorted = [...tones].sort((a, b) => a - b);   //@ sort
  let best = Infinity, pairs = [];
  for (let i = 1; i < sorted.length; i++) {
    const low = sorted[i - 1], high = sorted[i];
    const gap = high - low;                      //@ gap
    if (gap < best) {
      best = gap;                                //@ fresh
      pairs = [];
    }
    if (gap === best) pairs.push([low, high]);   //@ add
  }
  return pairs;                                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[][] closestPairs(int[] tones) {
    int[] sorted = tones.clone();
    Arrays.sort(sorted);                         //@ sort
    int best = Integer.MAX_VALUE;
    List<int[]> pairs = new ArrayList<>();
    for (int i = 1; i < sorted.length; i++) {
      int low = sorted[i - 1], high = sorted[i];
      int gap = high - low;                      //@ gap
      if (gap < best) {
        best = gap;                              //@ fresh
        pairs.clear();
      }
      if (gap == best) pairs.add(new int[] {low, high});   //@ add
    }
    return pairs.toArray(new int[0][]);          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

vector<vector<int>> closestPairs(vector<int> tones) {
  sort(tones.begin(), tones.end());              //@ sort
  int best = INT_MAX;
  vector<vector<int>> pairs;
  for (size_t i = 1; i < tones.size(); i++) {
    int low = tones[i - 1], high = tones[i];
    int gap = high - low;                        //@ gap
    if (gap < best) {
      best = gap;                                //@ fresh
      pairs.clear();
    }
    if (gap == best) pairs.push_back({low, high});   //@ add
  }
  return pairs;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only tones that stand side by side in the given list',
      js: `
function closestPairs(tones) {
  let best = Infinity, pairs = [];
  for (let i = 1; i < tones.length; i++) {
    const a = Math.min(tones[i - 1], tones[i]), b = Math.max(tones[i - 1], tones[i]);
    if (b - a < best) { best = b - a; pairs = []; }
    if (b - a === best) pairs.push([a, b]);
  }
  return pairs.sort((p, q) => p[0] - q[0]);
}
`,
    },
    {
      name: 'Returns only the first closest pair',
      js: `
function closestPairs(tones) {
  const t = [...tones].sort((a, b) => a - b);
  let at = 1;
  for (let i = 2; i < t.length; i++) if (t[i] - t[i - 1] < t[at] - t[at - 1]) at = i;
  return [[t[at - 1], t[at]]];
}
`,
    },
    {
      name: 'Keeps the old pairs when a closer one is found',
      js: `
function closestPairs(tones) {
  const t = [...tones].sort((a, b) => a - b), pairs = [];
  let best = Infinity;
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] <= best) { best = t[i] - t[i - 1]; pairs.push([t[i - 1], t[i]]); }
  return pairs;
}
`,
    },
    {
      name: 'Sorts the tones as text',
      js: `
function closestPairs(tones) {
  const t = [...tones].sort();
  let best = Infinity, pairs = [];
  for (let i = 1; i < t.length; i++) {
    const gap = Math.abs(t[i] - t[i - 1]), pair = [Math.min(t[i], t[i - 1]), Math.max(t[i], t[i - 1])];
    if (gap < best) { best = gap; pairs = []; }
    if (gap === best) pairs.push(pair);
  }
  return pairs.sort((p, q) => p[0] - q[0]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking at neighbours without sorting', text: 'In the given list the closest two may stand anywhere, even first and last. Only after sorting are close tones also close in the list.', wrong: 'Compares only tones that stand side by side in the given list', shows: { tones: [20, 50, 21] } },
    { title: 'Stopping at one pair', text: 'All pairs with the smallest difference are asked for. With evenly spaced tones every pair of neighbours belongs to the answer.', wrong: 'Returns only the first closest pair', shows: { tones: [5, 10, 15] } },
    { title: 'Not emptying the list', text: 'The pairs found so far had the smallest difference then. When a smaller one turns up, none of them has it any more. Throw them out before the new pair goes in.', wrong: 'Keeps the old pairs when a closer one is found', shows: { tones: [10, 15, 30, 31] } },
    { title: 'Sorting numbers as text', text: 'As text, 100 stands between 10 and 11. Then tones that are neighbours on the line are no neighbours in the list. In JavaScript `sort` needs a function that subtracts.', wrong: 'Sorts the tones as text', shows: { tones: [10, 100, 11] } },
  ],
  questions: [
    { q: 'Why is it enough to look at neighbours?', a: 'Whoever stands between two tones is closer to each of them than they are to one another. So two tones with somebody between them are never a closest pair, and in a sorted list only neighbours have nobody between them.' },
    { q: 'How many closest pairs can there be?', a: 'At most n − 1, one for each pair of neighbours, although n tones form n · (n − 1) / 2 pairs. It happens when all steps between neighbours are equal.' },
    { q: 'What changes if some tones are equal?', a: 'Then the smallest difference is 0, and equal tones stand side by side after sorting. If one tone occurs three times you have to decide whether that makes two pairs or three.' },
    { q: 'Can it be done without sorting?', a: 'If the tones lie in a small range, mark them in a table and walk through it. In general a method that only compares tones needs about n · log n steps, just to notice whether two of them are equal.' },
    { q: 'Does this work for points in a plane?', a: 'No. There a point can have near neighbours in every direction, and no single order shows them all. That needs a method of its own, which divides the plane into halves.' },
  ],
  related: ['widest-gap-between-sorted-neighbours', 'cheapest-meeting-point-on-a-line', 'sort-digit-by-digit'],
}
