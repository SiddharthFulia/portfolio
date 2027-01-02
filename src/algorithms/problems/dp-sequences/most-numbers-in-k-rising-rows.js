const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const plants = (n) => `${n} ${n === 1 ? 'plant' : 'plants'}`
const beds = (n) => `${n} ${n === 1 ? 'bed' : 'beds'}`
const PLANTS = { type: 'row', label: 'heights, as they come from the lorry', index: false }
// At most nine notes are drawn: those with the most plants, and of these the ones with the lowest ends
const notes = (best, tone) => {
  const sum = (key) => key.split(' ').reduce((s, v) => s + +v, 0), pairs = [...best].sort((a, b) => b[1] - a[1] || sum(a[0]) - sum(b[0])).slice(0, 9), drawn = new Set(pairs.map(([k]) => k))
  return { pairs, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.filter((v) => drawn.has(v))])) }
}

export default {
  rank: 19034,
  title: 'Most numbers in k rising rows',
  known: ['Robinson–Schensted–Knuth', "Greene's theorem", 'Young tableau'],
  also: ['k disjoint increasing subsequences', 'longest k-increasing subsequence', 'maximum union of k non-decreasing subsequences', 'RSK'],
  level: 'very hard',
  sections: ['sorting', 'greedy'],
  parts: { 'dp-sequences': 'increasing-subsequences' },
  tags: ['dynamic programming', 'binary search', 'greedy'],
  topics: ['dp-lis'],
  about: 'Fill k beds with plants that never get smaller from left to right. Find how many of up to 50,000 plants fit.',

  task: [
    'Plants are handed down from a lorry, one after the other, and `heights` holds their heights in this order. There are `beds` beds, and each of them is filled from left to right.',
    'In no bed may a plant be lower than the one to its left. Equal heights may stand side by side. You decide for each plant at once: it goes to the end of a bed, or it goes back onto the lorry for good. You know all heights before you begin.',
    'Return the largest number of plants that can be planted.',
  ],
  call: {
    name: 'mostPlants',
    takes: {
      heights: { type: 'int[]', label: 'Heights of the plants', min: 1, max: 1000000, least: 1, upTo: 50000, most: 9 },
      beds: { type: 'int', label: 'Number of beds', min: 1, max: 20, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { heights: [9, 10, 14, 8, 3, 12, 12, 14], beds: 2 }, out: 7, why: 'One bed takes 9, 10, 14, 14 and the other one 8, 12, 12. Only the 3 goes back. All eight would need three beds, because 14, 8, 3 falls twice.' },
    { in: { heights: [5, 5, 2, 5], beds: 3 }, out: 4, why: 'Equal heights may stand side by side. Two beds are enough, and the third one stays empty.' },
    { in: { heights: [31, 26, 18, 11, 7], beds: 3 }, out: 3, why: 'Every plant is lower than all before it. So no bed gets more than one.' },
  ],
  limits: [
    { is: '1 to 50,000 plants', so: 'Any two plants could stand side by side. To look at each of the 1.25 billion pairs once is already too much.' },
    { is: '1 to 20 beds', so: 'What can still be planted depends on the last plant of every bed. With 20 beds there are far too many such states to note them all.' },
    { is: 'Heights from 1 to 1,000,000', so: 'Only comparisons count, so nothing can get too large. Equal heights are allowed and come up in the tests.' },
  ],
  hints: [
    'With one bed this is the longest row that never falls. For that there is a quick way: keep a sorted row, and let each new number take the place of the first larger one.',
    'In that way the number that loses its place is forgotten. With a second bed it is still worth something. Where could it go?',
    'Give it a second row with the same rule, and let that row push numbers into a third one. Try it on small lists and compare the lengths of the rows with the best result for 1, 2 and 3 beds.',
  ],
  asks: {
    views: { heights: PLANTS },
    *steps({ heights }) {
      yield { say: 'Eight plants come down from the lorry in this order. There are two beds.', heights: { cells: heights } }
      yield { say: 'The first bed can take 9, 10, 14 and 14. No plant is lower than the one to its left.', heights: { cells: heights, tone: { good: [0, 1, 2, 7] } } }
      yield { say: 'The second bed takes 8, 12 and 12. Equal heights are fine.', heights: { cells: heights, tone: { good: [0, 1, 2, 7], pair: [3, 5, 6] } } }
      yield { say: 'The 3 comes after the 8 and is lower. It goes back, and seven plants are in the ground.', heights: { cells: heights, tone: { good: [0, 1, 2, 7], pair: [3, 5, 6], bad: [4] } } }
      yield { say: 'The longest single row is 9, 10, 12, 12, 14. With it the other bed gets only one plant, which makes six.', heights: { cells: heights, tone: { bad: [0, 1, 5, 6, 7], pair: [2], gone: [3, 4] } } }
    },
  },
  hidden: [
    { name: 'A single plant', in: { heights: [6], beds: 1 }, breaks: 'Comparing with a plant to the left. There is none, and the answer is 1.' },
    { name: 'Four of the same height', in: { heights: [4, 4, 4, 4], beds: 1 }, breaks: 'Treating an equal height as a step down. All four may stand in one bed.', catches: ['Counts equal heights as a step down'] },
    { name: 'One tall plant too early', in: { heights: [1, 8, 2, 3, 4], beds: 1 }, breaks: 'Planting whatever fits. With the 8 in the ground nothing fits behind it any more.', catches: ['Plants whatever fits'] },
    { name: 'One long row and little else', in: { heights: [13, 8, 5, 6, 7, 2], beds: 2 }, breaks: 'Taking twice the longest row. 5, 6, 7 fills one bed, and of 13, 8, 2 the other one gets only a single plant.', catches: ['Multiplies the longest row'] },
    { name: 'The longest row takes too much', in: { heights: [6, 15, 10, 14, 3, 10, 1, 11], beds: 2 }, breaks: 'Filling the first bed as full as possible. 6, 10, 10, 11 leaves 15, 14, 3, 1, and that gives only one plant more.', catches: ['Fills one bed after the other'] },
    { name: 'The same with three beds', in: { heights: [2, 2, 4, 3, 1, 2, 3, 4], beds: 3 }, breaks: 'Again the longest row first. If it is 2, 2, 2, 3, 4, then 4, 3, 1 are left, and they need three beds of their own.', catches: ['Fills one bed after the other'] },
    { name: 'The pushed number is worth more', in: { heights: [4, 1, 3, 4, 2, 2], beds: 2 }, breaks: 'Sending the new plant on and forgetting the one that lost its place. The 3 and the 4 still count in the second row.', catches: ['Sends the new plant on to the next row'] },
    { name: 'Low plants in the middle', in: { heights: [5, 7, 12, 9, 6, 8], beds: 1 }, breaks: 'Letting only the last one of a row be replaced. The 6 belongs in the place of the 7, and then the 8 fits behind it.', catches: ['Pushes out the last one of a row'] },
    { name: 'More beds than plants', in: { heights: [9, 2, 7], beds: 20 }, breaks: 'Counting places in the beds. There are only three plants, and most beds stay empty.' },
    { name: 'A hundred and fifty plants', size: 150, make: (r, n) => ({ heights: r.ints(n, 1, 60), beds: 2 }), breaks: 'Deciding plant by plant what fits now. A tall plant that goes into the ground early shuts out many later ones.', catches: ['Plants whatever fits'] },
    { name: 'Largest size, one very long row', size: 50000, make: (r, n) => { const m = Math.max(1, n >> 3); return { heights: [7, 1, 2, 5, 0, 3, 4, 6].flatMap((v) => range(0, m).map((i) => v * m + i + 1)).slice(0, Math.max(n, 1)), beds: 2 } }, want: ({ heights }) => (heights.length / 8) * 7, breaks: 'The longest row first, in large. It takes five eighths of the plants and leaves only one more eighth for the other bed. Seven eighths are possible.', catches: ['all-ends', 'Fills one bed after the other'] },
    { name: 'Largest size, always lower', size: 50000, make: (r, n) => ({ heights: [...range(0, n - 1).map((i) => 1000000 - 20 * i), 1], beds: 20 }), want: () => 20, breaks: 'Noting every set of last plants. Each bed gets one plant, and any 20 of the 50,000 will do.', catches: ['all-ends'] },
    { name: 'Largest size, all of one height', size: 50000, make: (r, n) => ({ heights: Array(n).fill(1), beds: 20 }), want: ({ heights }) => heights.length, breaks: 'Equal heights as a step down again. Each bed would get one plant, and in truth a single bed takes them all.', catches: ['Counts equal heights as a step down'] },
    { name: 'Largest size, a single bed', size: 50000, make: (r, n) => ({ heights: r.ints(n, 1, 1000000), beds: 1 }), breaks: 'Comparing each plant with all ends noted so far. Even one bed can end at any of tens of thousands of heights.', catches: ['all-ends', 'Plants whatever fits', 'Pushes out the last one of a row'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Noting every way in which the beds can end. With 20 beds there are far more of them than any memory holds.', catches: ['all-ends', 'Plants whatever fits', 'Multiplies the longest row'] },
  ],
  random: (r, n) => (n ? { heights: r.ints(n, 1, 1000000), beds: 20 } : { heights: r.ints(r.int(1, 8), 1, r.pick([4, 12])), beds: r.int(1, 3) }),
  worst: (n) => ({ heights: range(0, n).map((i) => ((i * 7919) % 1000003) % 1000000 + 1), beds: 20 }),

  approaches: [
    {
      id: 'all-ends',
      name: 'Note every way in which the beds can end',
      time: 'O(k · nᵏ⁺¹)', space: 'O(k · nᵏ)', growth: false,
      cost: 'k is the number of beds. Up to nᵏ different rows of last plants are possible, and each new plant looks at all of them. With 200 plants and 3 beds that can already be over a million states.',
      idea: [
        'What can still be planted depends only on the last plant of each bed. So note for every possible set of last plants the largest number of plants that leads to it. An empty bed counts as a last plant of height 0.',
        'For each new plant go through all notes. Either it goes back, then the note stays as it is. Or it goes behind the highest last plant that is not higher than itself. That makes another set, with one plant more.',
      ],
      right: 'Every plan is a chain of such decisions, so the best one is among them. Only one bed has to be tried for a plant: of two beds that could take it, it is never worse to keep the one with the lower end free, because everything that fits behind a higher plant also fits behind a lower one.',
      use: 'For a handful of plants or one or two beds, and to check a faster way.',
      views: { heights: PLANTS, best: { type: 'map', label: 'best: ends of the beds, plants (nine at most)' } },
      *steps({ heights, beds: k }) {
        const best = new Map([[Array(k).fill(0).join(' '), 0]])
        yield { at: 'begin', say: `${k === 1 ? 'The bed is' : k === 2 ? 'Both beds are' : `All ${beds(k)} are`} empty. Height 0 stands for “nothing there yet”.`, vars: { notes: 1 }, heights: { cells: heights }, best: notes(best, { now: [...best.keys()] }) }
        for (const [i, h] of heights.entries()) {
          const changed = []
          for (const [key, count] of [...best]) {
            const ends = key.split(' ').map(Number), fits = ends.filter((e) => e <= h).length
            if (!fits) continue
            ends[fits - 1] = h
            const next = ends.join(' ')
            if ((best.get(next) ?? -1) < count + 1) { best.set(next, count + 1); if (!changed.includes(next)) changed.push(next) }
          }
          yield { at: ['take', ...(changed.length ? ['plant'] : [])], say: changed.length ? `Plant the ${h} behind the highest end that is not above ${h}. ${changed.length === 1 ? 'One note is' : `${changed.length} notes are`} new or better.` : `The ${h} makes no note better.`, vars: { h, notes: best.size }, heights: { cells: heights, tone: { now: [i] } }, best: notes(best, { now: changed }) }
        }
        const most = Math.max(...best.values())
        yield { at: 'done', say: `The largest number in the notes is ${most}.`, vars: {}, heights: { cells: heights }, best: notes(best, { good: [...best].filter(([, c]) => c === most).map(([s]) => s) }) }
        return most
      },
      code: {
        python: `
from bisect import bisect_right

def most_plants(heights, beds):
    best = {(0,) * beds: 0}                       #@ begin
    for h in heights:
        for ends, count in list(best.items()):    #@ take
            fits = bisect_right(ends, h)          # so many beds could take it
            if fits > 0:
                new = ends[:fits - 1] + (h,) + ends[fits:]             #@ plant
                best[new] = max(best.get(new, 0), count + 1)           #@ plant
    return max(best.values())                     #@ done
`,
        js: `
function mostPlants(heights, beds) {
  const best = new Map([[new Array(beds).fill(0).join(' '), 0]]);      //@ begin
  for (const h of heights) {
    for (const [key, count] of [...best]) {       //@ take
      const ends = key.split(' ').map(Number);
      let fits = 0;                               // so many beds could take it
      while (fits < beds && ends[fits] <= h) fits++;
      if (fits > 0) {
        ends[fits - 1] = h;                       //@ plant
        const next = ends.join(' ');              //@ plant
        best.set(next, Math.max(best.get(next) ?? 0, count + 1));      //@ plant
      }
    }
  }
  return Math.max(...best.values());              //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int mostPlants(int[] heights, int beds) {
    Map<List<Integer>, Integer> best = new HashMap<>();
    best.put(Collections.nCopies(beds, 0), 0);    //@ begin
    for (int h : heights) {
      for (var note : new ArrayList<>(Map.copyOf(best).entrySet())) {  //@ take
        List<Integer> ends = new ArrayList<>(note.getKey());
        int fits = 0;                             // so many beds could take it
        while (fits < beds && ends.get(fits) <= h) fits++;
        if (fits > 0) {
          ends.set(fits - 1, h);                  //@ plant
          best.merge(ends, note.getValue() + 1, Math::max);            //@ plant
        }
      }
    }
    return Collections.max(best.values());        //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int mostPlants(const vector<int>& heights, int beds) {
  map<vector<int>, int> best = {{vector<int>(beds, 0), 0}};            //@ begin
  for (int h : heights) {
    auto notes = best;
    for (auto& [key, count] : notes) {            //@ take
      vector<int> ends = key;
      // So many beds could take it
      int fits = upper_bound(ends.begin(), ends.end(), h) - ends.begin();
      if (fits > 0) {
        ends[fits - 1] = h;                       //@ plant
        int& most = best[ends];                   //@ plant
        most = max(most, count + 1);              //@ plant
      }
    }
  }
  int most = 0;
  for (auto& [ends, count] : best) most = max(most, count);            //@ done
  return most;                                    //@ done
}
`,
      },
    },
    {
      id: 'push-down',
      name: 'Push numbers down from row to row',
      time: 'O(n · k · log n)', space: 'O(n)', growth: false,
      cost: 'k is the number of beds. Each plant is looked up in at most k sorted rows, in log n steps each. 50,000 plants and 20 beds make one million lookups.',
      idea: [
        'For one bed there is a well-known way: keep a sorted row. A number that is at least as large as the last one goes to the end. Any other one takes the place of the first number that is larger than itself. In the end the row is as long as the best bed.',
        'The number that lost its place is not worthless. Let it go into a second row by the same rule. Whatever it pushes out there goes into a third row, and so on, with as many rows as there are beds. Only what falls out of the last row is dropped.',
        'The answer is the number of entries in all rows together. The rows are not the beds. They only count what the best beds hold.',
      ],
      right: 'Write the rows one behind the other, the last row first. Every column grows from top to bottom, so in this list a bed can use only one number of each column. So k beds hold at most what the first k rows hold, and the rows themselves reach that. Pushing does not change what k beds can hold: it is made of swaps of two neighbours, x and z, that happen only beside a number y between them. Where a bed went from x to z, it can take y for one of them. If another bed already has the y, the two beds trade what comes behind it.',
      use: 'When you need how much k rising rows can cover together, for one k or for all k at once. If every number is turned into its negative, the same rows answer it for falling ones.',
      views: { heights: PLANTS, rows: { type: 'grid', label: 'rows: what is pushed out goes one row down' } },
      *steps({ heights, beds: k }) {
        const rows = range(0, k).map(() => []), draw = (tone) => ({ rows: rows.map((r) => [...r]), left: range(0, k).map((i) => `row ${i + 1}`), tone })
        for (const [i, first] of heights.entries()) {
          const now = [], parts = []
          let h = first, at = ['take', 'look'], placed = false
          for (const [r, row] of rows.entries()) {
            const c = row.findIndex((v) => v > h), who = r ? h : `The ${h}`
            if (c < 0) { row.push(h); now.push([r, row.length - 1]); at.push('append'); placed = true; parts.push(r ? `The ${h} goes to the end of row ${r + 1}` : `The ${h} goes to the end of row 1`); break }
            const out = row[c]
            row[c] = h; now.push([r, c])
            if (!at.includes('push')) at.push('push')
            parts.push(r ? `The ${who} pushes the ${out} out of row ${r + 1}` : `${who} takes the place of the ${out}, the first larger one in row 1`)
            h = out
          }
          if (!placed) parts.push(`There is no row ${k + 1}, so the ${h} drops out`)
          yield { at, say: `${parts.length > 3 ? [parts[0], '…', parts.at(-1)].join('. ').replace('. ….', '. Then it goes on row by row.') : parts.join('. ')}.`, vars: {}, heights: { cells: heights, tone: { now: [i] } }, rows: draw({ now }) }
        }
        const sizes = rows.map((r) => r.length), sum = sizes.reduce((s, v) => s + v, 0)
        yield { at: 'done', say: `${k === 1 ? 'The row holds' : `The rows hold ${sizes.join(' + ')} =`} ${plants(sum)}. So many can be planted in ${beds(k)}.`, vars: {}, heights: { cells: heights }, rows: draw({ good: rows.flatMap((r, i) => r.map((_, c) => [i, c])) }) }
        return sum
      },
      code: {
        python: `
from bisect import bisect_right

def most_plants(heights, beds):
    rows = [[] for _ in range(beds)]
    for h in heights:                        #@ take
        for row in rows:
            k = bisect_right(row, h)         #@ look
            if k == len(row):
                row.append(h)                #@ append
                break
            row[k], h = h, row[k]            #@ push
    return sum(len(row) for row in rows)     #@ done
`,
        js: `
function mostPlants(heights, beds) {
  const rows = Array.from({ length: beds }, () => []);
  for (let h of heights) {                   //@ take
    for (const row of rows) {
      let low = 0, high = row.length;        //@ look
      while (low < high) {                   // the first one that is larger than h
        const mid = (low + high) >> 1;
        if (row[mid] > h) high = mid;
        else low = mid + 1;
      }
      if (low === row.length) {
        row.push(h);                         //@ append
        break;
      }
      const out = row[low];                  //@ push
      row[low] = h;                          //@ push
      h = out;                               //@ push
    }
  }
  return rows.reduce((sum, row) => sum + row.length, 0);               //@ done
}
`,
        java: `
class Solution {
  static int mostPlants(int[] heights, int beds) {
    int[][] rows = new int[beds][heights.length];
    int[] size = new int[beds];
    for (int h : heights) {                  //@ take
      for (int r = 0; r < beds; r++) {
        int[] row = rows[r];
        int low = 0, high = size[r];         //@ look
        while (low < high) {                 // the first one that is larger than h
          int mid = (low + high) / 2;
          if (row[mid] > h) high = mid;
          else low = mid + 1;
        }
        if (low == size[r]) {
          row[size[r]++] = h;                //@ append
          break;
        }
        int out = row[low];                  //@ push
        row[low] = h;                        //@ push
        h = out;                             //@ push
      }
    }
    int sum = 0;
    for (int s : size) sum += s;             //@ done
    return sum;                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

int mostPlants(const vector<int>& heights, int beds) {
  vector<vector<int>> rows(beds);
  for (int h : heights) {                    //@ take
    for (auto& row : rows) {
      auto place = upper_bound(row.begin(), row.end(), h);             //@ look
      if (place == row.end()) {
        row.push_back(h);                    //@ append
        break;
      }
      swap(*place, h);                       //@ push
    }
  }
  int sum = 0;
  for (auto& row : rows) sum += row.size();  //@ done
  return sum;                                //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Fills one bed after the other',
      js: `
function mostPlants(heights, beds) {
  let rest = heights, sum = 0;
  for (let b = 0; b < beds && rest.length; b++) {
    const ends = [], from = new Array(rest.length);
    rest.forEach((h, i) => {
      let low = 0, high = ends.length;
      while (low < high) { const mid = (low + high) >> 1; if (rest[ends[mid]] > h) high = mid; else low = mid + 1; }
      from[i] = low ? ends[low - 1] : -1;
      ends[low] = i;
    });
    const used = new Set();
    for (let i = ends[ends.length - 1]; i >= 0; i = from[i]) used.add(i);
    sum += used.size;
    rest = rest.filter((_, i) => !used.has(i));
  }
  return sum;
}
`,
    },
    {
      name: 'Plants whatever fits',
      js: `
function mostPlants(heights, beds) {
  const ends = new Array(beds).fill(0);
  let sum = 0;
  for (const h of heights) {
    let at = -1;
    for (let b = 0; b < beds; b++) if (ends[b] <= h && (at < 0 || ends[b] > ends[at])) at = b;
    if (at >= 0) { ends[at] = h; sum++; }
  }
  return sum;
}
`,
    },
    {
      name: 'Counts equal heights as a step down',
      js: `
function mostPlants(heights, beds) {
  const rows = Array.from({ length: beds }, () => []);
  for (let h of heights) {
    for (const row of rows) {
      let low = 0, high = row.length;
      while (low < high) { const mid = (low + high) >> 1; if (row[mid] >= h) high = mid; else low = mid + 1; }
      if (low === row.length) { row.push(h); break; }
      const out = row[low];
      row[low] = h;
      h = out;
    }
  }
  return rows.reduce((sum, row) => sum + row.length, 0);
}
`,
    },
    {
      name: 'Sends the new plant on to the next row',
      js: `
function mostPlants(heights, beds) {
  const rows = Array.from({ length: beds }, () => []);
  for (const h of heights) {
    for (const row of rows) {
      const at = row.findIndex((v) => v > h);
      if (at < 0) { row.push(h); break; }
      row[at] = h;
    }
  }
  return rows.reduce((sum, row) => sum + row.length, 0);
}
`,
    },
    {
      name: 'Pushes out the last one of a row',
      js: `
function mostPlants(heights, beds) {
  const rows = Array.from({ length: beds }, () => []);
  for (let h of heights) {
    for (const row of rows) {
      const last = row.length - 1;
      if (last < 0 || row[last] <= h) { row.push(h); break; }
      const out = row[last];
      row[last] = h;
      h = out;
    }
  }
  return rows.reduce((sum, row) => sum + row.length, 0);
}
`,
    },
    {
      name: 'Multiplies the longest row',
      js: `
function mostPlants(heights, beds) {
  const row = [];
  for (const h of heights) {
    let low = 0, high = row.length;
    while (low < high) { const mid = (low + high) >> 1; if (row[mid] > h) high = mid; else low = mid + 1; }
    row[low] = h;
  }
  return Math.min(heights.length, beds * row.length);
}
`,
    },
  ],
  mistakes: [
    { title: 'One bed after the other', text: 'The longest row can take exactly those plants that both beds need. Here it is 6, 10, 10, 11, and the rest gives one plant more. Two rows of three, such as 6, 10, 14 and 3, 10, 11, hold six.', wrong: 'Fills one bed after the other', shows: { heights: [6, 15, 10, 14, 3, 10, 1, 11], beds: 2 } },
    { title: 'Planting whatever fits', text: 'A plant that fits now can shut out several later ones. As you know all heights before you begin, you may send it back.', wrong: 'Plants whatever fits', shows: { heights: [1, 8, 2, 3, 4], beds: 1 } },
    { title: 'The wrong number goes down', text: 'When a number takes a place in a row, the one that stood there moves on, not the new one. Otherwise the new one is counted twice and the old one is lost.', wrong: 'Sends the new plant on to the next row', shows: { heights: [4, 1, 3, 4, 2, 2], beds: 2 } },
    { title: 'Looking for the first number that is not smaller', text: 'With `>=` in the search an equal height is pushed out, although both may stand side by side. Look for the first one that is really larger. In Python that is `bisect_right`, in C++ `upper_bound`.', wrong: 'Counts equal heights as a step down', shows: { heights: [5, 5, 2, 5], beds: 1 } },
    { title: 'Comparing only with the end of a row', text: 'The new number belongs in the middle of the row if the first larger one stands there. Only then can later numbers of middle size still follow.', wrong: 'Pushes out the last one of a row', shows: { heights: [5, 7, 12, 9, 6, 8], beds: 1 } },
  ],
  questions: [
    { q: 'Can I read off the rows which plants go into which bed?', a: 'No. A number that was pushed down stands beside numbers that came at another time, so a row is usually no selection of the list. Only the lengths are right. To get the beds as well, the swaps behind the pushes have to be undone one after the other, and the beds are changed along with them.' },
    { q: 'How many beds are needed for all plants?', a: 'As many as the longest selection in which every plant is lower than the one before. Of such a selection no two can share a bed. If you keep as many rows as you like, it is also the number of rows that are filled in the end.' },
    { q: 'Does it work for rows that never rise?', a: 'Yes, turn every height into its negative and do the same. And the rows already know something about falling selections: the first k columns together hold as many numbers as k selections that fall at each step can cover.' },
    { q: 'Can it be solved as a network with flow?', a: 'Yes. Every plant may be used once, and an arrow leads to each later plant that is at least as high. The best way for k units through this network gives the same number. But 50,000 plants can have 1.25 billion arrows, so that is for a few thousand plants at most.' },
    { q: 'Who found this?', a: 'Pushing numbers from row to row goes back to Gilbert Robinson and Craige Schensted, and Donald Knuth extended it to lists with equal numbers. That the first k rows count what k rising selections can cover was proved by Curtis Greene in 1974.' },
  ],
  related: ['longest-increasing-subsequence', 'cover-a-list-with-one-rising-and-one-falling-row', 'largest-sum-of-a-rising-selection'],
}
