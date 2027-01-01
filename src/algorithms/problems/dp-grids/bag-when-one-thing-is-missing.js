const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const named = (xs) => `stone${xs.length > 1 ? 's' : ''} ${spoken(xs)}`
// The bag `bag` (most points for each weight) after these stones were put in as well
const pack = (bag, stones) => stones.reduce((b, [g, p]) => b.map((x, w) => (w >= g ? Math.max(x, b[w - g] + p) : x)), bag)
// Which stones give the most points for `limit` grams
const chosen = (stones, ids, limit) => {
  const rows = [Array(limit + 1).fill(0)]
  for (const i of ids) rows.push(pack(rows.at(-1), [stones[i]]))
  const out = []
  for (let k = ids.length, w = limit; k; k--) if (rows[k][w] !== rows[k - 1][w]) { out.unshift(ids[k - 1]); w -= stones[ids[k - 1]][0] }
  return out
}
const listed = (stones, tone) => ({ rows: [stones.map((s) => s[0]), stones.map((s) => s[1])], top: stones.map((_, i) => i), left: ['grams', 'points'], tone: Object.fromEntries(Object.entries(tone).map(([k, ids]) => [k, ids.flatMap((i) => [[0, i], [1, i]])])) })
// The days with their answers, as far as they are known. `read` is the day that is answered now
const plan = (days, best, read = [], tone = 'now') => ({ rows: [days.map((d) => d[0]), days.map((d) => d[1]), best.map((b) => b ?? '')], top: days.map((_, i) => i), left: ['missing', 'limit', 'best'], tone: { [tone]: read.flatMap((i) => [[0, i], [1, i], [2, i]]) } })
// Columns of a bag's table: every weight, or only the weights that are asked for if there are too many
const columns = (days) => { const top = Math.max(...days.map((d) => d[1])); return top < 15 ? upTo(top + 1) : [...new Set(days.map((d) => d[1]))].sort((a, b) => a - b) }
const tables = (bags, cols, left, tone = {}) => ({ rows: bags.map((b) => cols.map((w) => b?.[w] ?? '')), top: cols, left, tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.flatMap(([r, w]) => (w === undefined ? cols.map((_, c) => [r, c]) : cols.includes(w) ? [[r, cols.indexOf(w)]] : []))])) })

export default {
  rank: 20032,
  title: 'Bag when one thing is missing',
  known: ['knapsack with one item excluded'],
  also: ['all-but-one knapsack', 'knapsack queries without item i', 'divide and conquer over excluded item', 'prefix and suffix knapsack'],
  level: 'very hard',
  sections: ['offline-methods'],
  parts: { 'dp-grids': 'knapsack', 'offline-methods': 'offline-queries' },
  tags: ['dynamic programming', 'divide and conquer', 'offline queries'],
  topics: ['dp-knapsack'],
  about: 'Every day another stone of the collection is away, and the bag carries another weight. Find the best bag for each of these days.',

  task: [
    'A museum sends its finest stones to schools, always in one padded bag. `stones` lists pairs `[grams, points]`: what a stone weighs and how much visitors like it. Each stone exists once.',
    'On each day one stone is away for cleaning. A day is a pair `[missing, limit]`: the number of this stone, counted from 0, and the grams the bag may hold. In the evening all stones are back in their places.',
    'Return a list with one number for each day, in the order of `days`: the most points a bag for that day can have. It need not be full.',
  ],
  call: {
    name: 'bestBags',
    takes: {
      stones: { type: 'int[][]', label: 'Stones [grams, points]', min: 1, max: 1000000, least: 1, upTo: 1000, most: 6, width: 2 },
      days: { type: 'int[][]', label: 'Days [missing, limit]', min: 0, max: 1000, least: 1, upTo: 200000, most: 5, width: 2 },
    },
    gives: 'int[]',
    valid: ({ stones, days }) => (stones.some((s) => s[0] > 1000) ? 'A stone weighs 1 to 1,000 grams.' : days.some((d) => d[0] >= stones.length) ? 'The missing stone must be one of the list, counted from 0.' : undefined),
  },
  examples: [
    { in: { stones: [[5, 6], [5, 9], [2, 7], [1, 5], [4, 13]], days: [[1, 7], [2, 7], [4, 5], [3, 6]] }, out: [25, 18, 12, 20], why: 'Without stone 1 the stones 2, 3 and 4 fill the bag: 7 + 5 + 13. Without stone 2 the stones 3 and 4 are best. Without stone 4 it is 7 + 5, more than stone 1 alone. On the last day the stones 2 and 4 give 7 + 13.' },
    { in: { stones: [[3, 7], [3, 7], [4, 8]], days: [[0, 6], [2, 6]] }, out: [8, 14], why: 'If one of the two equal stones is away, the other one alone gives 7, and stone 2 is better. On day 1 both are there.' },
    { in: { stones: [[2, 30]], days: [[0, 5], [0, 0]] }, out: [0, 0], why: 'The only stone is away, so the bag stays empty.' },
  ],
  limits: [
    { is: '1 to 1,000 stones of 1 to 1,000 grams, bags for 0 to 1,000 grams', so: 'One table for all stones takes a million steps. That is cheap once, but not once for each day.' },
    { is: '1 to 200,000 days', so: 'All days are known beforehand, so they may be answered in any order. Days that miss the same stone can share a table.' },
    { is: 'Each stone has 1 to 1,000,000 points', so: 'All stones together have at most 1,000 million points, which fits in 32 bits.' },
  ],
  hints: [
    'Put all stones into one table. Can you get a single stone back out of it? For numbers of ways that works, but for best values nobody knows what would stand there without the stone. So stones may only ever go in.',
    'Two days with different missing stones still share nearly all the others. Which stones can go into the bag while you do not know yet whether stone 0 or stone 1 is the missing one?',
    'Cut the list in the middle. If the missing stone is in the front half, the whole back half can go in. What is left is the same question with half as many stones.',
  ],
  asks: {
    views: { stones: { type: 'grid', label: 'the stones, one column each' }, days: { type: 'grid', label: 'the days' } },
    *steps({ stones, days }) {
      const best = days.map(() => undefined), all = upTo(stones.length)
      yield { say: `The museum has ${stones.length} stones, each only once. Below are ${days.length} days with the missing stone and the grams the bag may hold.`, stones: listed(stones, {}), days: plan(days, best) }
      for (let d = 0; d < days.length; d++) {
        const [missing, limit] = days[d], ids = chosen(stones, all.filter((i) => i !== missing), limit)
        best[d] = ids.reduce((s, i) => s + stones[i][1], 0)
        yield { say: `Day ${d}: stone ${missing} is away. ${ids.length ? `For ${limit} g the best bag holds ${named(ids)}: ${ids.length > 1 ? `${ids.map((i) => stones[i][1]).join(' + ')} = ` : ''}${best[d]} points` : `Nothing else fits into ${limit} g, so 0 points`}.`, stones: listed(stones, { gone: [missing], good: ids }), days: plan(days, best, [d]) }
      }
      yield { say: `Return the last line: ${best.join(', ')}.`, stones: listed(stones, {}), days: plan(days, best, upTo(days.length), 'good') }
    },
  },
  hidden: [
    { name: 'A bag for nothing', in: { stones: [[1, 5], [2, 3]], days: [[0, 0], [1, 0]] }, breaks: 'A table that begins at 1 gram. With a limit of 0 the bag stays empty.' },
    { name: 'A twin takes its place', in: { stones: [[4, 9], [4, 9], [3, 5]], days: [[0, 4], [1, 4], [2, 8]] }, breaks: 'Taking a stone back out of the full table. The number 9 at 4 grams holds stone 0 or stone 1, and without one of them it is still 9.', catches: ['Takes the stone back out of the full table'] },
    { name: 'Two small ones instead', in: { stones: [[6, 20], [3, 9], [3, 10]], days: [[0, 6], [1, 6]] }, breaks: 'Leaving a hole where the missing stone was. Two other stones fill these 6 grams.', catches: ['Takes the stone back out of the full table'] },
    { name: 'Back at the fork', in: { stones: [[2, 3], [2, 4]], days: [[0, 4], [1, 4]] }, breaks: 'Going on with the same bag after the first half. Stone 1 was put in for day 0 and must not be in there for day 1.', catches: ['Goes down both halves with the same bag'] },
    { name: 'One from the front, one from the back', in: { stones: [[3, 8], [2, 5], [4, 9]], days: [[1, 7]] }, breaks: 'Looking only at the stones before the missing one, or only at those behind it. The best bag has one of each.', catches: ['Takes the better side instead of both'] },
    { name: 'Five grams and one gram', in: { stones: [[5, 9], [1, 2], [1, 3]], days: [[1, 6]] }, breaks: 'Giving each side half of the limit. Here the front needs 5 of the 6 grams.', catches: ['Shares only in the middle of the limit'] },
    { name: 'Only one of each', in: { stones: [[2, 7], [5, 1]], days: [[1, 6]] }, breaks: 'Going up through the weights. Then stone 0 is packed three times and gives 21.', catches: ['Walks up through the weights and packs stones twice'] },
    { name: 'The first and the last one', in: { stones: [[2, 5], [2, 9], [2, 4]], days: [[0, 2], [2, 2]] }, breaks: 'Counting the stones from 1. The last one has the number 2 here.', catches: ['Counts the missing stone from 1'] },
    { name: 'The same stone for weeks', in: { stones: [[1, 2], [3, 9], [2, 5]], days: [[1, 3], [0, 5], [1, 2], [1, 3], [0, 4]] }, breaks: 'Keeping only one day for each stone, or returning the answers in the order in which they were found.' },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Packing a new bag for each day. 200,000 tables with a million steps each do not get done.', catches: ['each-day-anew', 'from-both-ends: python'] },
    { name: 'Largest size, light stones', size: 200000, make: (r, n) => { const k = Math.max(1, Math.min(1000, Math.ceil(n / 50))); return { stones: r.list(k, () => [r.int(1, 3), r.int(1, 1000000)]), days: r.list(n, () => [r.int(0, k - 1), 1000]) } }, breaks: 'A fast way that counts on heavy stones. Here every stone goes through the whole table.', catches: ['each-day-anew', 'from-both-ends: python'] },
    { name: 'Largest size, one stone is always away', size: 200000, make: (r, n) => { const k = Math.max(1, Math.min(1000, Math.ceil(n / 50))); return { stones: r.list(k, () => [r.int(1, 1000), 1000000]), days: r.list(n, () => [k - 1, r.int(900, 1000)]) } }, breaks: 'Packing anew although the same stone is away. One table answers all 200,000 days here.', catches: ['each-day-anew', 'from-both-ends: python'] },
  ],
  random(r, n) {
    const k = n ? Math.max(1, Math.min(1000, Math.ceil(n / 50))) : r.int(1, 6), top = n ? 1000 : r.int(4, 12)
    return { stones: r.list(k, () => [r.int(1, n ? 1000 : 6), r.int(1, n ? 1000000 : 20)]), days: r.list(n || r.int(1, 5), () => [r.int(0, k - 1), r.int(n ? 900 : 0, top)]) }
  },

  approaches: [
    {
      id: 'each-day-anew',
      name: 'Pack a new bag for each day',
      time: 'O(days · n · w)', space: 'O(w)', growth: false,
      cost: 'n is the number of stones and w the largest limit. One bag takes up to n · w steps, a million at the largest size. For 200,000 days that is 200 billion.',
      idea: [
        'For one day this is the usual bag with single things. Keep the most points for each weight from 0 to the limit, and put in the stones one after the other. The missing one is left out.',
        'For each stone go through the weights from the heaviest down. Then the number for the smaller weight does not hold this stone yet, and nothing is packed twice.',
      ],
      right: 'Each stone is either in the best bag or it is not. Without it the old number stays. With it the best bag for the remaining grams from the stones before is needed, and that number stands in the table. All stones but the missing one are treated like this.',
      use: 'For a few days only, or as a check for the faster ways.',
      views: { stones: { type: 'grid', label: 'the stones, one column each' }, bag: { type: 'grid', label: 'most points for each weight' }, days: { type: 'grid', label: 'the days' } },
      *steps({ stones, days }) {
        const best = days.map(() => undefined), all = upTo(stones.length)
        for (let d = 0; d < days.length; d++) {
          const [missing, limit] = days[d], cols = limit < 15 ? upTo(limit + 1) : [limit]
          let bag = Array(limit + 1).fill(0)
          const draw = (at, say, vars, tone, cells, read) => ({ at, say, vars, stones: listed(stones, { gone: [missing], ...tone }), bag: tables([bag], cols, undefined, cells), days: plan(days, best, read) })
          if (!d) {
            yield draw('empty', `Day 0: stone ${missing} is away, the bag may hold ${limit} g. An empty bag has 0 points for every weight.`, { missing, limit }, {}, { good: [[0]] }, [0])
            for (const i of all) {
              if (i === missing) continue
              const old = bag
              bag = pack(bag, [stones[i]])
              const more = cols.filter((w) => bag[w] !== old[w])
              yield draw('pack', `Stone ${i} with ${stones[i][0]} g and ${stones[i][1]} points: ${more.length ? `better for ${more.length > 1 ? `${more.length} weights` : `${more[0]} g`}, now ${bag[limit]} for ${limit} g` : 'no weight gets better'}.`, { i }, { now: [i], kept: all.filter((x) => x < i && x !== missing) }, { now: more.map((w) => [0, w]) }, [0])
            }
          } else bag = pack(bag, stones.filter((_, i) => i !== missing))
          best[d] = bag[limit]
          yield draw(d ? ['empty', 'pack', 'day'] : 'day', d ? `Day ${d}: begin again with an empty bag and put in all but stone ${missing}. For ${limit} g that gives ${best[d]} points.` : `All others are in. The last number is the answer for day 0: ${best[d]}.`, { missing, limit }, { kept: all.filter((i) => i !== missing) }, { good: [[0, limit]] }, [d])
        }
        yield { at: 'end', say: `Every day cost a whole table. The answers are ${best.join(', ')}.`, vars: {}, stones: listed(stones, {}), bag: tables([[]], [0]), days: plan(days, best, upTo(days.length), 'good') }
        return best
      },
      code: {
        python: `
def best_bags(stones, days):
    best = []
    for missing, limit in days:
        bag = [0] * (limit + 1)                              #@ empty
        for i, (g, points) in enumerate(stones):             #@ pack
            if i == missing:
                continue
            for w in range(limit, g - 1, -1):
                bag[w] = max(bag[w], bag[w - g] + points)
        best.append(bag[limit])                              #@ day
    return best                                              #@ end
`,
        js: `
function bestBags(stones, days) {
  const best = [];
  for (const [missing, limit] of days) {
    const bag = new Array(limit + 1).fill(0);                //@ empty
    for (let i = 0; i < stones.length; i++) {                //@ pack
      if (i === missing) continue;
      const [g, points] = stones[i];
      for (let w = limit; w >= g; w--) {
        bag[w] = Math.max(bag[w], bag[w - g] + points);
      }
    }
    best.push(bag[limit]);                                   //@ day
  }
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int[] bestBags(int[][] stones, int[][] days) {
    int[] best = new int[days.length];
    for (int day = 0; day < days.length; day++) {
      int missing = days[day][0], limit = days[day][1];
      int[] bag = new int[limit + 1];                        //@ empty
      for (int i = 0; i < stones.length; i++) {              //@ pack
        if (i == missing) continue;
        int g = stones[i][0], points = stones[i][1];
        for (int w = limit; w >= g; w--) {
          bag[w] = Math.max(bag[w], bag[w - g] + points);
        }
      }
      best[day] = bag[limit];                                //@ day
    }
    return best;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> bestBags(const vector<vector<int>>& stones, const vector<vector<int>>& days) {
  vector<int> best;
  for (const auto& day : days) {
    int missing = day[0], limit = day[1];
    vector<int> bag(limit + 1, 0);                           //@ empty
    for (int i = 0; i < (int)stones.size(); i++) {           //@ pack
      if (i == missing) continue;
      int g = stones[i][0], points = stones[i][1];
      for (int w = limit; w >= g; w--) {
        bag[w] = max(bag[w], bag[w - g] + points);
      }
    }
    best.push_back(bag[limit]);                              //@ day
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'from-both-ends',
      name: 'Tables from the left and from the right',
      time: 'O(n · w + days · w)', space: 'O(n · w)', growth: false,
      cost: 'Two times n tables with w numbers, 2 million at the largest size. Then each day looks at up to w ways to share the limit: together 200 million sums. In Python that is too slow, the other languages get through.',
      idea: [
        'Whatever stone is missing, the others are a piece at the beginning of the list and a piece at the end. So keep one table for the first stone, for the first two, for the first three and so on, and the same from the other end.',
        'For a day take the table of the stones before the missing one and that of the stones behind it. A bag holds some grams of the front stones, and the rest may be filled with stones from the back. Try all ways to share the limit between the two.',
      ],
      right: 'No stone belongs to both pieces, and only the missing one belongs to none. Let the front stones in a best bag weigh `k` grams. Then they have at most the points of the front table at `k`, and the others at most those of the back table at `limit - k`. This `k` is tried, and every sum that is tried belongs to a bag that is allowed.',
      use: 'When there are only a few days or the limits are small. It also works when the days arrive one by one.',
      views: { stones: { type: 'grid', label: 'the stones, one column each' }, left: { type: 'grid', label: 'most points, first stones in' }, right: { type: 'grid', label: 'most points, last stones in' }, days: { type: 'grid', label: 'the days' } },
      *steps({ stones, days }) {
        const n = stones.length, all = upTo(n), best = days.map(() => undefined), cols = columns(days), zero = Array(Math.max(...days.map((d) => d[1])) + 1).fill(0), left = [zero], right = [zero]
        for (const s of stones) left.push(pack(left.at(-1), [s]))
        for (const s of stones.slice().reverse()) right.push(pack(right.at(-1), [s]))
        const names = upTo(n)
        const draw = (at, say, vars, l, r, tone = {}, lt = {}, rt = {}, read = [], readTone) => ({ at, say, vars, stones: listed(stones, tone), left: tables(upTo(n).map((k) => (k <= l ? left[k] : undefined)), cols, names, lt), right: tables(upTo(n).map((k) => (k <= r ? right[k] : undefined)), cols, names, rt), days: plan(days, best, read, readTone) })
        yield draw('begin', 'Both begin with an empty bag, which has 0 points for every weight.', {}, 0, 0, {}, { good: [[0]] }, { good: [[0]] })
        for (let k = 1; k < n; k++) yield draw('left', `From the left: the first ${k === 1 ? 'stone is' : `${k} stones are`} in.${k === 1 ? ' The row above stays as it is, because some day may need it.' : ''}`, {}, k, 0, { now: [k - 1], kept: upTo(k - 1) }, { now: [[k]], pair: [[k - 1]] })
        for (let k = 1; k < n; k++) yield draw('right', `From the right: the last ${k === 1 ? 'stone is' : `${k} stones are`} in.`, {}, n - 1, k, { now: [n - k], kept: between(n - k + 1, n - 1) }, {}, { now: [[k]], pair: [[k - 1]] })
        for (let d = 0; d < days.length; d++) {
          const [missing, limit] = days[d], a = left[missing], b = right[n - 1 - missing]
          const k = upTo(limit + 1).reduce((x, y) => (a[y] + b[limit - y] > a[x] + b[limit - x] ? y : x), 0)
          best[d] = a[k] + b[limit - k]
          yield draw('meet', `Day ${d}, without stone ${missing}: ${missing} from the left, ${n - 1 - missing} from the right. Best share of ${limit} g: ${k} and ${limit - k}, ${a[k]} + ${b[limit - k]} = ${best[d]}.`, { missing, limit }, n - 1, n - 1, { gone: [missing], kept: all.filter((i) => i !== missing) }, { pair: [[missing]], now: [[missing, k]] }, { pair: [[n - 1 - missing]], now: [[n - 1 - missing, limit - k]] }, [d])
        }
        yield draw('end', `The answers are ${best.join(', ')}.`, {}, n - 1, n - 1, {}, {}, {}, upTo(days.length), 'good')
        return best
      },
      code: {
        python: `
def best_bags(stones, days):
    width = max(limit for missing, limit in days) + 1

    def tables(some):
        rows = [[0] * width]                                 #@ begin
        for g, points in some:
            old = rows[-1]
            rows.append(old[:g] + [max(a, b + points) for a, b in zip(old[g:], old)])
        return rows

    left = tables(stones)                                    #@ left
    right = tables(stones[::-1])                             #@ right
    best = []
    for missing, limit in days:
        a, b = left[missing], right[len(stones) - 1 - missing]
        best.append(max(a[k] + b[limit - k] for k in range(limit + 1)))   #@ meet
    return best                                              #@ end
`,
        js: `
function bestBags(stones, days) {
  let width = 1;
  for (const [, limit] of days) width = Math.max(width, limit + 1);

  function tables(some) {
    const rows = [new Array(width).fill(0)];                 //@ begin
    for (const [g, points] of some) {
      const old = rows[rows.length - 1], bag = old.slice();
      for (let w = g; w < width; w++) bag[w] = Math.max(old[w], old[w - g] + points);
      rows.push(bag);
    }
    return rows;
  }

  const left = tables(stones);                               //@ left
  const right = tables([...stones].reverse());               //@ right
  return days.map(([missing, limit]) => {                    //@ end
    const a = left[missing], b = right[stones.length - 1 - missing];
    let best = 0;
    for (let k = 0; k <= limit; k++) {
      const sum = a[k] + b[limit - k];                       //@ meet
      if (sum > best) best = sum;
    }
    return best;
  });
}
`,
        java: `
class Solution {
  static int[] bestBags(int[][] stones, int[][] days) {
    int n = stones.length, width = 1;
    for (int[] day : days) width = Math.max(width, day[1] + 1);
    int[][] left = new int[n + 1][width], right = new int[n + 1][width];   //@ begin
    for (int i = 0; i < n; i++) {
      put(left[i], left[i + 1], stones[i]);                  //@ left
      put(right[i], right[i + 1], stones[n - 1 - i]);        //@ right
    }
    int[] best = new int[days.length];
    for (int day = 0; day < days.length; day++) {
      int missing = days[day][0], limit = days[day][1];
      int[] a = left[missing], b = right[n - 1 - missing];
      int most = 0;
      for (int k = 0; k <= limit; k++) most = Math.max(most, a[k] + b[limit - k]);   //@ meet
      best[day] = most;
    }
    return best;                                             //@ end
  }

  static void put(int[] old, int[] bag, int[] stone) {
    int g = stone[0], points = stone[1];
    for (int w = 0; w < bag.length; w++) {
      bag[w] = w < g ? old[w] : Math.max(old[w], old[w - g] + points);
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> tables(const vector<vector<int>>& stones, int width) {
  vector<vector<int>> rows(1, vector<int>(width, 0));        //@ begin
  for (const auto& stone : stones) {
    int g = stone[0], points = stone[1];
    vector<int> bag = rows.back();
    for (int w = width - 1; w >= g; w--) bag[w] = max(bag[w], bag[w - g] + points);
    rows.push_back(bag);
  }
  return rows;
}

vector<int> bestBags(const vector<vector<int>>& stones, const vector<vector<int>>& days) {
  int width = 1;
  for (const auto& day : days) width = max(width, day[1] + 1);
  auto left = tables(stones, width);                         //@ left
  auto right = tables({stones.rbegin(), stones.rend()}, width);   //@ right
  vector<int> best;
  for (const auto& day : days) {
    int missing = day[0], limit = day[1], most = 0;
    const int* a = left[missing].data();
    const int* b = right[stones.size() - 1 - missing].data();
    for (int k = 0; k <= limit; k++) most = max(most, a[k] + b[limit - k]);   //@ meet
    best.push_back(most);
  }
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'halve-the-stones',
      name: 'Halve the stones, pack the other half',
      time: 'O(n · w · log n + days)', space: 'O(w · log n)', growth: false,
      cost: 'For 1,000 stones there are 10 levels. On each level every stone goes into a bag once, and that takes up to 1,000 steps: about 10 million in all. Each day only reads one number. One copy of the bag for each level is in memory.',
      idea: [
        'A stone that is in the table cannot be taken out again. So put in only what is certainly there. If the missing stone is in the front half of the list, all stones of the back half are there, and the other way round.',
        'This gives a tree of bags. At the top all stones are open and the bag is empty. Each step down keeps one half open and packs the other half into a copy of the bag. At the bottom a single stone is open, and the bag holds all others.',
        'There all days are answered that miss this stone. The days are sorted to their stones before, so the tree is walked through only once.',
      ],
      right: 'In every bag of the tree lie exactly the stones that are not open. That holds at the top, and a step down keeps it: the stones that stop being open are the ones that go in. At the bottom one stone is open, so the table is the one of all stones but this one. Each stone has its place at the bottom, and no bag is changed after it was copied.',
      use: 'Whenever something can be put in but not taken out, and a question leaves out one part. It works the same way for greatest divisors, products with zeros or links in a network.',
      views: { stones: { type: 'grid', label: 'the stones, one column each' }, bags: { type: 'grid', label: 'what lies in each bag' }, most: { type: 'grid', label: 'most points in each bag' }, days: { type: 'grid', label: 'the days' } },
      *steps({ stones, days }) {
        const n = stones.length, all = upTo(n), best = days.map(() => undefined), cols = columns(days), levels = Math.ceil(Math.log2(n)) + 1, path = [], out = []
        const names = upTo(levels)
        const draw = (at, say, vars, put, read = [], tone) => {
          const d = path.length - 1, { lo, hi } = path[d] ?? {}, open = d < 0 ? [] : between(lo, hi - 1), cells = (list) => list.flatMap(([r, i]) => [[r, i]])
          const inBag = path.flatMap((p, r) => all.filter((i) => i < p.lo || i >= p.hi).map((i) => [r, i]))
          return { at, say, vars, stones: listed(stones, { now: put, [open.length === 1 ? 'bad' : 'pair']: open }), bags: { rows: upTo(levels).map((r) => all.map((i) => (path[r] && (i < path[r].lo || i >= path[r].hi) ? 'in' : ''))), top: all, left: names, tone: { now: cells(put.map((i) => [d, i])), [open.length === 1 ? 'bad' : 'pair']: cells(open.map((i) => [d, i])), kept: cells(inBag.filter(([r, i]) => r !== d || !put.includes(i))) } }, most: tables(upTo(levels).map((r) => path[r]?.bag), cols, names, { now: d < 0 ? [] : read.length ? read.map((x) => [d, days[x][1]]) : [[d]] }), days: plan(days, best, read, tone) }
        }
        const leaf = (i, bag) => { const mine = upTo(days.length).filter((d) => days[d][0] === i); for (const d of mine) best[d] = bag[days[d][1]]; return mine }
        const told = (mine) => (mine.length ? mine.map((d, k) => `${k ? 'day' : 'Day'} ${d} reads ${best[d]} at ${days[d][1]} g`).join(', ') : 'No day asks for it')
        const go = (lo, hi, bag, side, put) => {
          path.push({ lo, hi, bag })
          const d = path.length - 1, mine = hi - lo === 1 ? leaf(lo, bag) : []
          if (!side) out.push(draw(['begin', ...(mine.length ? ['leaf'] : [])], n === 1 ? `There is only stone 0, and it is away. The bag stays empty. ${told(mine)}.` : 'Bag 0 is empty, and every stone is open: each of them could be the missing one.', { lo, hi }, [], mine))
          else out.push(draw([side, 'pack', ...(mine.length ? ['leaf'] : [])], hi - lo === 1 ? `Bag ${d}: ${named(put)} ${put.length > 1 ? 'go' : 'goes'} in, so only stone ${lo} is missing. ${told(mine)}.` : `The missing one is among ${named(between(lo, hi - 1))}? Then ${named(put)} can go into a copy of bag ${d - 1}.`, { lo, hi }, put, mine))
          if (hi - lo > 1) { const mid = (lo + hi) >> 1; go(lo, mid, pack(bag, stones.slice(mid, hi)), 'left', between(mid, hi - 1)); go(mid, hi, pack(bag, stones.slice(lo, mid)), 'right', between(lo, mid - 1)) }
          path.pop()
        }
        go(0, n, Array(Math.max(...days.map((d) => d[1])) + 1).fill(0), '', [])
        yield* out
        yield draw('end', `Every stone was the missing one once. The answers are ${best.join(', ')}.`, {}, [], upTo(days.length), 'good')
        return best
      },
      code: {
        python: `
def best_bags(stones, days):
    width = max(limit for missing, limit in days) + 1
    asked = [[] for stone in stones]
    for day, (missing, limit) in enumerate(days):
        asked[missing].append((day, limit))
    best = [0] * len(days)

    def pack(bag, lo, hi):
        for g, points in stones[lo:hi]:                      #@ pack
            bag = bag[:g] + [max(a, b + points) for a, b in zip(bag[g:], bag)]
        return bag

    def go(lo, hi, bag):
        if hi - lo == 1:
            for day, limit in asked[lo]:
                best[day] = bag[limit]                       #@ leaf
            return
        mid = (lo + hi) // 2
        go(lo, mid, pack(bag, mid, hi))                      #@ left
        go(mid, hi, pack(bag, lo, mid))                      #@ right

    go(0, len(stones), [0] * width)                          #@ begin
    return best                                              #@ end
`,
        js: `
function bestBags(stones, days) {
  let width = 1;
  const asked = stones.map(() => []);
  days.forEach(([missing, limit], day) => {
    asked[missing].push(day);
    width = Math.max(width, limit + 1);
  });
  const best = new Array(days.length).fill(0);

  function pack(bag, lo, hi) {
    const more = bag.slice();
    for (let i = lo; i < hi; i++) {                          //@ pack
      const [g, points] = stones[i];
      for (let w = width - 1; w >= g; w--) {
        more[w] = Math.max(more[w], more[w - g] + points);
      }
    }
    return more;
  }

  function go(lo, hi, bag) {
    if (hi - lo === 1) {
      for (const day of asked[lo]) best[day] = bag[days[day][1]];   //@ leaf
      return;
    }
    const mid = (lo + hi) >> 1;
    go(lo, mid, pack(bag, mid, hi));                         //@ left
    go(mid, hi, pack(bag, lo, mid));                         //@ right
  }

  go(0, stones.length, new Array(width).fill(0));            //@ begin
  return best;                                               //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] bestBags(int[][] stones, int[][] days) {
    int width = 1;
    List<List<Integer>> asked = new ArrayList<>();
    for (int[] stone : stones) asked.add(new ArrayList<>());
    for (int day = 0; day < days.length; day++) {
      asked.get(days[day][0]).add(day);
      width = Math.max(width, days[day][1] + 1);
    }
    int[] best = new int[days.length];
    go(0, stones.length, new int[width], stones, days, asked, best);   //@ begin
    return best;                                             //@ end
  }

  static void go(int lo, int hi, int[] bag, int[][] stones, int[][] days,
                 List<List<Integer>> asked, int[] best) {
    if (hi - lo == 1) {
      for (int day : asked.get(lo)) best[day] = bag[days[day][1]];   //@ leaf
      return;
    }
    int mid = (lo + hi) / 2;
    go(lo, mid, pack(bag, stones, mid, hi), stones, days, asked, best);   //@ left
    go(mid, hi, pack(bag, stones, lo, mid), stones, days, asked, best);   //@ right
  }

  static int[] pack(int[] bag, int[][] stones, int lo, int hi) {
    int[] more = bag.clone();
    for (int i = lo; i < hi; i++) {                          //@ pack
      int g = stones[i][0], points = stones[i][1];
      for (int w = more.length - 1; w >= g; w--) {
        more[w] = Math.max(more[w], more[w - g] + points);
      }
    }
    return more;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Halving {
  const vector<vector<int>>& stones;
  const vector<vector<int>>& days;
  vector<vector<int>> asked;
  vector<int> best;

  vector<int> pack(vector<int> bag, int lo, int hi) {
    for (int i = lo; i < hi; i++) {                          //@ pack
      int g = stones[i][0], points = stones[i][1];
      for (int w = (int)bag.size() - 1; w >= g; w--) {
        bag[w] = max(bag[w], bag[w - g] + points);
      }
    }
    return bag;
  }

  void go(int lo, int hi, const vector<int>& bag) {
    if (hi - lo == 1) {
      for (int day : asked[lo]) best[day] = bag[days[day][1]];   //@ leaf
      return;
    }
    int mid = (lo + hi) / 2;
    go(lo, mid, pack(bag, mid, hi));                         //@ left
    go(mid, hi, pack(bag, lo, mid));                         //@ right
  }
};

vector<int> bestBags(const vector<vector<int>>& stones, const vector<vector<int>>& days) {
  int width = 1;
  Halving all{stones, days, vector<vector<int>>(stones.size()), vector<int>(days.size())};
  for (int day = 0; day < (int)days.size(); day++) {
    all.asked[days[day][0]].push_back(day);
    width = max(width, days[day][1] + 1);
  }
  all.go(0, stones.size(), vector<int>(width, 0));           //@ begin
  return all.best;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the stone back out of the full table',
      js: `
function bestBags(stones, days) {
  const bag = new Array(1001).fill(0);
  for (const [g, points] of stones) for (let w = 1000; w >= g; w--) bag[w] = Math.max(bag[w], bag[w - g] + points);
  return days.map(([missing, limit]) => {
    const [g, points] = stones[missing];
    return g <= limit && bag[limit] === bag[limit - g] + points ? bag[limit - g] : bag[limit];
  });
}
`,
    },
    {
      name: 'Goes down both halves with the same bag',
      js: `
function bestBags(stones, days) {
  const best = new Array(days.length).fill(0), bag = new Array(1001).fill(0);
  function pack(lo, hi) {
    for (let i = lo; i < hi; i++) for (let w = 1000; w >= stones[i][0]; w--) bag[w] = Math.max(bag[w], bag[w - stones[i][0]] + stones[i][1]);
  }
  function go(lo, hi) {
    if (hi - lo === 1) {
      days.forEach(([missing, limit], day) => { if (missing === lo) best[day] = bag[limit]; });
      return;
    }
    const mid = (lo + hi) >> 1;
    pack(mid, hi);
    go(lo, mid);
    pack(lo, mid);
    go(mid, hi);
  }
  go(0, stones.length);
  return best;
}
`,
    },
    {
      name: 'Takes the better side instead of both',
      js: `
function bestBags(stones, days) {
  const add = (bag, [g, points]) => bag.map((x, w) => (w >= g ? Math.max(x, bag[w - g] + points) : x));
  const left = [new Array(1001).fill(0)], right = [new Array(1001).fill(0)];
  for (const s of stones) left.push(add(left[left.length - 1], s));
  for (const s of stones.slice().reverse()) right.push(add(right[right.length - 1], s));
  return days.map(([missing, limit]) => Math.max(left[missing][limit], right[stones.length - 1 - missing][limit]));
}
`,
    },
    {
      name: 'Shares only in the middle of the limit',
      js: `
function bestBags(stones, days) {
  const add = (bag, [g, points]) => bag.map((x, w) => (w >= g ? Math.max(x, bag[w - g] + points) : x));
  const left = [new Array(1001).fill(0)], right = [new Array(1001).fill(0)];
  for (const s of stones) left.push(add(left[left.length - 1], s));
  for (const s of stones.slice().reverse()) right.push(add(right[right.length - 1], s));
  return days.map(([missing, limit]) => {
    const a = left[missing], b = right[stones.length - 1 - missing], half = limit >> 1;
    return Math.max(a[limit], b[limit], a[half] + b[limit - half]);
  });
}
`,
    },
    {
      name: 'Walks up through the weights and packs stones twice',
      js: `
function bestBags(stones, days) {
  const known = new Map();
  return days.map(([missing, limit]) => {
    if (!known.has(missing)) {
      const bag = new Array(1001).fill(0);
      stones.forEach(([g, points], i) => {
        if (i !== missing) for (let w = g; w <= 1000; w++) bag[w] = Math.max(bag[w], bag[w - g] + points);
      });
      known.set(missing, bag);
    }
    return known.get(missing)[limit];
  });
}
`,
    },
    {
      name: 'Counts the missing stone from 1',
      js: `
function bestBags(stones, days) {
  const known = new Map();
  return days.map(([missing, limit]) => {
    if (!known.has(missing)) {
      const bag = new Array(1001).fill(0);
      stones.forEach(([g, points], i) => {
        if (i !== missing - 1) for (let w = 1000; w >= g; w--) bag[w] = Math.max(bag[w], bag[w - g] + points);
      });
      known.set(missing, bag);
    }
    return known.get(missing)[limit];
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a stone back out', text: 'For numbers of ways a stone can be taken out of a table by subtracting. A best value keeps no trace of the second best one, so what would be there without the stone is lost.', wrong: 'Takes the stone back out of the full table', shows: { stones: [[2, 8], [2, 5]], days: [[0, 2]] } },
    { title: 'One bag for both ways down', text: 'After the front half the bag is full of stones that do not belong into the other half. Work on a copy, and go on from the old bag on the way back.', wrong: 'Goes down both halves with the same bag', shows: { stones: [[1, 4], [1, 6]], days: [[1, 2]] } },
    { title: 'Looking at one side only', text: 'The best bag may hold stones from before and from behind the missing one. All ways to share the limit between the two sides must be tried.', wrong: 'Takes the better side instead of both', shows: { stones: [[2, 5], [1, 1], [3, 6]], days: [[1, 5]] } },
    { title: 'Packing the same stone twice', text: 'If the weights are walked from light to heavy, the smaller weight already holds the new stone, and it goes in again. From heavy to light it goes in once.', wrong: 'Walks up through the weights and packs stones twice', shows: { stones: [[2, 9], [3, 4]], days: [[1, 4]] } },
  ],
  questions: [
    { q: 'Why can a number of ways be taken back, but not a best value?', a: 'Adding has an opposite, subtracting. For `max(a, b)` there is none: if you know the result and `b`, and both are equal, `a` can be any smaller number.' },
    { q: 'How often is a stone put into a bag?', a: 'Once on each level, so at most 10 times for 1,000 stones. A new table for each missing stone would put it in 999 times.' },
    { q: 'What if the days arrive one by one and each needs its answer at once?', a: 'Walk through the whole tree beforehand and keep the table at the bottom for every stone. That needs n · w numbers, a million here. Then each day reads one of them.' },
    { q: 'What if two stones are away on a day?', a: 'Halving still works for pairs, but there are about half a million of them. The tables from both ends and one for each piece in the middle do not help any more either. For few days a new bag for each is the honest way.' },
    { q: 'Can branches be left out?', a: 'Yes. If no day asks for a stone of a half, this half need not be visited. With few different missing stones that saves most of the work.' },
  ],
  related: ['how-many-selections-with-this-sum', 'pack-a-bag-with-single-items', 'links-that-come-and-go'],
}
