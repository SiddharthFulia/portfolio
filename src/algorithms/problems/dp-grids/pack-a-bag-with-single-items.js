const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const kg = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
const are = (n) => (n === 1 ? 'is' : 'are')
// Each parcel is a column: its kilos above, its euros below
const views = { kilos: { type: 'row', label: 'kilos of each parcel', index: false }, pay: { type: 'row', label: 'euros it brings', index: false } }
const show = (parcels, tone) => ({ kilos: { cells: parcels.map((p) => p[0]), tone }, pay: { cells: parcels.map((p) => p[1]), tone } })
// The best pay for each limit from 0 up, after each parcel: row 0 is the table without any parcel
const rowsOf = (parcels, limit) => {
  const rows = [Array(limit + 1).fill(0)]
  for (const [kilos, pay] of parcels) { const old = rows.at(-1); rows.push(old.map((v, w) => (kilos <= w ? Math.max(v, old[w - kilos] + pay) : v))) }
  return rows
}
// Which parcels the best way through the table takes
const packed = (parcels, rows, limit) => {
  const out = []
  for (let i = parcels.length, w = limit; i; i--) if (rows[i][w] !== rows[i - 1][w]) { out.unshift(i - 1); w -= parcels[i - 1][0] }
  return out
}

export default {
  rank: 34,
  title: 'Pack a bag with single items',
  known: ['0/1 knapsack problem', 'knapsack problem'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Each item has a weight and a value and exists only once. Which of them go into the bag, so that it holds the most value?',

  task: [
    'A bicycle courier can choose from a few parcels. Each one is a pair `[kilos, pay]`: what it weighs, and how many euros it brings. The bag must not weigh more than `limit` kilos.',
    'Return the most euros one ride can bring. Every parcel is there only once and is taken whole or not at all. The bag need not be full.',
  ],
  call: {
    name: 'bestRide',
    takes: {
      parcels: { type: 'int[][]', label: 'Parcels [kilos, pay]', min: 1, max: 10000, least: 1, upTo: 100, most: 5, width: 2 },
      limit: { type: 'int', label: 'Limit of the bag', min: 0, max: 10000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { parcels: [[3, 11], [5, 20], [6, 21], [4, 14]], limit: 7 }, out: 25, why: 'The parcels of 3 and 4 kilos weigh 7 together and bring 11 + 14 = 25.' },
    { in: { parcels: [[2, 9]], limit: 5 }, out: 9, why: 'There is only one such parcel, so 3 kilos stay free.' },
    { in: { parcels: [[4, 30], [6, 50]], limit: 3 }, out: 0, why: 'Both are too heavy, so the ride brings nothing.' },
  ],
  limits: [
    { is: '1 to 100 parcels', so: 'There are 2¹⁰⁰ selections of 100 parcels, a number with 31 digits. Nobody can try them all.' },
    { is: 'A limit from 0 to 10,000 kilos', so: 'A table with one entry for each parcel and each limit has a million entries, which is quickly filled.' },
    { is: 'Weights and pay from 1 to 10,000', so: 'All parcels together bring at most a million euros.' },
  ],
  hints: [
    'Take the last parcel. Either it stays here, or it comes along. What is left to decide in each case?',
    'The remaining question is always: the best pay with the first few parcels and a certain limit. How many different questions of this kind are there?',
    'Fill a table with one row for each parcel. If you want to manage with one row, think about the direction in which you fill it.',
  ],
  asks: {
    views,
    *steps({ parcels }) {
      const draw = (say, tone = {}) => ({ say, ...show(parcels, tone) })
      yield draw('Four parcels, each with its weight and its pay. The bag holds 7 kilos.')
      yield draw('The one with the highest pay brings 21, but then only 1 kilo is free.', { pair: [2] })
      yield draw('The 5 kilos for 20 euros pay best per kilo. After that 2 kilos are free, and nothing fits.', { pair: [1] })
      yield draw('3 and 4 kilos fill the bag, and 11 + 14 = 25 is more than either.', { good: [0, 3] })
      yield draw('So neither the pay nor the pay per kilo tells you what to take. Return 25.', { good: [0, 3] })
    },
  },
  hidden: [
    { name: 'The bag holds nothing', in: { parcels: [[1, 5], [2, 8]], limit: 0 }, breaks: 'Code that takes a parcel before it looks whether it still fits.' },
    { name: 'All of them fit', in: { parcels: [[1, 4], [2, 6], [3, 5]], limit: 8 }, breaks: 'Code that fills the one row from left to right.', catches: ['Fills the one row from left to right', 'Only counts loads that fill the bag to the kilo'] },
    { name: 'It fits to the kilo', in: { parcels: [[4, 7], [5, 9]], limit: 5 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One heavy parcel beats two light ones', in: { parcels: [[2, 3], [3, 4], [6, 20]], limit: 7 }, breaks: 'Code that only counts loads that fill the bag to the kilo.', catches: ['Only counts loads that fill the bag to the kilo'] },
    { name: 'Two light parcels beat a heavy one', in: { parcels: [[5, 9], [3, 6], [3, 6]], limit: 6 }, breaks: 'Code that takes the highest pay first.', catches: ['Takes the highest pay first'] },
    { name: 'Two equal parcels', in: { parcels: [[3, 5], [3, 5], [2, 1]], limit: 6 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A light one that would be taken again', in: { parcels: [[1, 3], [4, 7], [5, 8]], limit: 8 }, breaks: 'Code that takes the best pay per kilo first.', catches: ['Takes the best pay per kilo first', 'Fills the one row from left to right', 'Only counts loads that fill the bag to the kilo'] },
    { name: 'The bag stays partly empty', in: { parcels: [[5, 30], [2, 4], [2, 5]], limit: 6 }, breaks: 'Code that only counts loads that fill the bag to the kilo.', catches: ['Only counts loads that fill the bag to the kilo'] },
    { name: 'The best three of five', in: { parcels: [[2, 6], [3, 8], [4, 9], [1, 1], [5, 12]], limit: 8 }, breaks: 'Code that takes the best pay per kilo first, or that fills the one row from left to right.', catches: ['Takes the best pay per kilo first', 'Fills the one row from left to right'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Ways that are right but too slow. “Take or leave each parcel” runs out of time here.', catches: ['take-or-leave-each', 'Takes the best pay per kilo first', 'Takes the highest pay first', 'Fills the one row from left to right'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Take or leave each parcel” runs out of time here.', catches: ['take-or-leave-each', 'Fills the one row from left to right', 'Only counts loads that fill the bag to the kilo'] },
  ],
  random: (r, n) => (n
    ? { parcels: upTo(n).map(() => { const kilos = r.int(1, n * 4); return [kilos, Math.max(1, kilos * 3 + r.int(-20, 20))] }), limit: n * 100 }
    : { parcels: upTo(r.int(1, 5)).map(() => [r.int(1, 6), r.int(1, 20)]), limit: r.int(1, 8) }),
  worst: (n) => ({ parcels: upTo(n).map((i) => [1 + (i % 7), 10 + ((i * 13) % 29)]), limit: n * 100 }),

  approaches: [
    {
      id: 'take-or-leave-each',
      name: 'Take or leave each parcel',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Two possibilities for each of n parcels double the work with each parcel. For 30 of them that is a billion selections.',
      idea: [
        'Go through the parcels one by one and decide: leave it, or take it if it still fits. After that the same question is left for the other parcels, with the same limit or with a smaller one.',
        'The function gets the number of the parcel and the kilos that are still free. It returns the most that can be earned from here on.',
      ],
      right: 'Every load is one row of decisions, one for each parcel. The function tries both decisions each time, so it goes through every load that is not too heavy, and keeps the larger result. Nothing is counted twice, because after a decision this parcel is never looked at again.',
      use: 'For up to 20 parcels. It needs no table, so it also works when the weights are huge or no whole numbers.',
      views,
      *steps({ parcels, limit }) {
        let top = 0, loads = 0
        const n = parcels.length
        const draw = (at, say, taken, i, vars, tone = {}) => ({ at, say, vars: { ...vars, 'best so far': top }, ...show(parcels, { gone: upTo(i).filter((k) => !taken.includes(k)), good: taken, ...tone }) })
        yield draw('ride', `Go through the parcels from left to right. Up to ${kg(limit)} may come along.`, [], 0, { free: limit })
        function* from(i, free, taken) {
          if (i === n) {
            loads++
            const pay = sumOf(taken.map((k) => parcels[k][1])), more = pay > top
            top = Math.max(top, pay)
            yield draw('none', taken.length ? `All decided: ${taken.map((k) => parcels[k][1]).join(' + ')}${taken.length > 1 ? ` = ${pay}` : ''} euros with ${kg(free)} free.${more ? ' The most so far.' : ` The best stays ${top}.`}` : `All decided, and the bag is empty: 0 euros.`, taken, n, { free })
            return 0
          }
          const [kilos, pay] = parcels[i], leave = yield* from(i + 1, free, taken)
          if (kilos > free) {
            yield draw(['leave', 'fits'], `Could the parcel with ${kg(kilos)} have come along? Only ${free} ${are(free)} free, so no.`, taken, i, { free }, { bad: [i] })
            return leave
          }
          yield draw('take', `Now take the parcel with ${kg(kilos)} instead. ${kg(free - kilos)} ${free - kilos === 1 ? 'stays' : 'stay'} free for those after it.`, [...taken, i], i, { free: free - kilos })
          return Math.max(leave, pay + (yield* from(i + 1, free - kilos, [...taken, i])))
        }
        const answer = yield* from(0, limit, [])
        yield draw('ride', `${loads} loads were tried. The best one brings ${answer} euros.`, packed(parcels, rowsOf(parcels, limit), limit), 0, { free: limit })
        return answer
      },
      code: {
        python: `
def best_ride(parcels, limit):
    def best_from(i, free):
        if i == len(parcels):
            return 0                                             #@ none
        kilos, pay = parcels[i]
        best = best_from(i + 1, free)                            #@ leave
        if kilos <= free:                                        #@ fits
            best = max(best, pay + best_from(i + 1, free - kilos))   #@ take
        return best

    return best_from(0, limit)                                   #@ ride
`,
        js: `
function bestRide(parcels, limit) {
  function bestFrom(i, free) {
    if (i === parcels.length) return 0;                          //@ none
    const [kilos, pay] = parcels[i];
    let best = bestFrom(i + 1, free);                            //@ leave
    if (kilos <= free) best = Math.max(best, pay + bestFrom(i + 1, free - kilos));   //@ take fits
    return best;
  }
  return bestFrom(0, limit);                                     //@ ride
}
`,
        java: `
class Solution {
  static int bestRide(int[][] parcels, int limit) {
    return bestFrom(parcels, 0, limit);                          //@ ride
  }

  static int bestFrom(int[][] parcels, int i, int free) {
    if (i == parcels.length) return 0;                           //@ none
    int kilos = parcels[i][0], pay = parcels[i][1];
    int best = bestFrom(parcels, i + 1, free);                   //@ leave
    if (kilos <= free) best = Math.max(best, pay + bestFrom(parcels, i + 1, free - kilos));   //@ take fits
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<int>>& parcels, size_t i, int free) {
  if (i == parcels.size()) return 0;                             //@ none
  int kilos = parcels[i][0], pay = parcels[i][1];
  int best = bestFrom(parcels, i + 1, free);                     //@ leave
  if (kilos <= free) best = max(best, pay + bestFrom(parcels, i + 1, free - kilos));   //@ take fits
  return best;
}

int bestRide(const vector<vector<int>>& parcels, int limit) {
  return bestFrom(parcels, 0, limit);                            //@ ride
}
`,
      },
    },
    {
      id: 'table-of-parcels-and-limits',
      name: 'A table: parcels down, limits across',
      time: 'O(n · W)', space: 'O(n · W)', growth: false,
      cost: 'n is the number of parcels and W the limit in kilos. Each cell looks at two others. The time grows with the size of the limit, not only with the number of parcels.',
      idea: [
        'The recursion only ever asks: how much do these parcels bring at most in a bag that holds `w` kilos? So make a table. A row stands for the parcels so far, a column for a limit from 0 to W.',
        'For a new parcel each cell compares two numbers. Leaving it: the cell above. Taking it: go up one row and as many columns to the left as it weighs, and add its pay. The larger one is written down.',
      ],
      right: 'The best load for a row and a limit either contains the newest parcel or not. If not, it is the best load from the row above. If it does, the rest of the load weighs at most `w` minus this parcel, and must itself be the best one for that. Both numbers are ready in the row above.',
      use: 'When you want to know which parcels to take: go up from the last cell. Where the number differs from the one above, the parcel was taken.',
      views: { table: { type: 'grid', label: 'most euros for each limit in kilos' } },
      *steps({ parcels, limit }) {
        const full = rowsOf(parcels, limit), n = parcels.length, top = upTo(limit + 1), left = ['none', ...parcels.map(([kilos]) => `${kilos} kg`)]
        const rows = full.map((r, i) => (i ? r.map(() => '') : r))
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows, top, left, tone, arrows } })
        yield draw('begin', 'Without any parcel every bag brings 0. That is the first row.', {}, { good: top.map((w) => [0, w]) })
        for (let i = 1; i <= n; i++) {
          const [kilos, pay] = parcels[i - 1], old = full[i - 1]
          const light = Math.min(kilos, limit + 1)
          for (let w = 0; w < light; w++) rows[i][w] = old[w]
          yield draw(['parcel', 'leave'], `Next parcel: ${kg(kilos)}, ${pay} euros. ${kilos > limit ? 'It is heavier than every limit here, so the row is copied.' : `Below ${kg(kilos)} it does not fit, so these numbers come from above.`}`, { kilos, pay }, { pair: upTo(light).map((w) => [i - 1, w]), now: upTo(light).map((w) => [i, w]) })
          for (let w = kilos; w <= limit; w++) {
            const take = old[w - kilos] + pay, better = take > old[w]
            rows[i][w] = full[i][w]
            yield draw('take', `Limit ${w}. Leave it: ${old[w]}. Take it: ${kg(w - kilos)} left, worth ${old[w - kilos]} at most, so ${pay} + ${old[w - kilos]} = ${take}. Write ${full[i][w]}.`, { w, leave: old[w], take }, { pair: [better ? [i - 1, w - kilos] : [i - 1, w]], [better ? 'good' : 'now']: [[i, w]] }, [better ? [[i - 1, w - kilos], [i, w]] : [[i - 1, w], [i, w]]])
          }
        }
        const chosen = packed(parcels, full, limit)
        yield draw('end', `The last cell knows all parcels and the whole limit: ${full[n][limit]} euros${chosen.length ? `, with the parcels of ${chosen.map((k) => parcels[k][0]).join(' and ')} kilos` : ''}.`, {}, { good: [[n, limit]] })
        return full[n][limit]
      },
      code: {
        python: `
def best_ride(parcels, limit):
    table = [[0] * (limit + 1)]                              #@ begin
    for kilos, pay in parcels:                               #@ parcel
        above = table[-1]
        row = above[:kilos]                                  #@ leave
        for w in range(kilos, limit + 1):
            row.append(max(above[w], above[w - kilos] + pay))   #@ take
        table.append(row)
    return table[-1][limit]                                  #@ end
`,
        js: `
function bestRide(parcels, limit) {
  const table = [new Array(limit + 1).fill(0)];              //@ begin
  for (const [kilos, pay] of parcels) {                      //@ parcel
    const above = table[table.length - 1];
    const row = above.slice(0, kilos);                       //@ leave
    for (let w = kilos; w <= limit; w++) {
      row.push(Math.max(above[w], above[w - kilos] + pay));  //@ take
    }
    table.push(row);
  }
  return table[parcels.length][limit];                       //@ end
}
`,
        java: `
class Solution {
  static int bestRide(int[][] parcels, int limit) {
    int n = parcels.length;
    int[][] table = new int[n + 1][limit + 1];               //@ begin
    for (int i = 1; i <= n; i++) {
      int kilos = parcels[i - 1][0], pay = parcels[i - 1][1];   //@ parcel
      for (int w = 0; w <= limit; w++) {
        table[i][w] = table[i - 1][w];                       //@ leave
        if (kilos <= w) {
          table[i][w] = Math.max(table[i][w], table[i - 1][w - kilos] + pay);   //@ take
        }
      }
    }
    return table[n][limit];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestRide(const vector<vector<int>>& parcels, int limit) {
  int n = parcels.size();
  vector<vector<int>> table(n + 1, vector<int>(limit + 1, 0));   //@ begin
  for (int i = 1; i <= n; i++) {
    int kilos = parcels[i - 1][0], pay = parcels[i - 1][1];  //@ parcel
    for (int w = 0; w <= limit; w++) {
      table[i][w] = table[i - 1][w];                         //@ leave
      if (kilos <= w) table[i][w] = max(table[i][w], table[i - 1][w - kilos] + pay);   //@ take
    }
  }
  return table[n][limit];                                    //@ end
}
`,
      },
    },
    {
      id: 'one-row-from-the-right',
      name: 'One row, filled from the right',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of parcels and W the limit in kilos. The same comparisons as in the table, but only W + 1 numbers are kept.',
      idea: [
        'Each row only looks at the one above, so one single row can be written over again and again. The question is in which order. Taking a parcel looks to the left, at a lighter limit, and there the number from before this parcel must still stand.',
        'So go from the largest limit down to the weight of the parcel. Everything further left is untouched at that moment.',
      ],
      right: 'When the entry for `w` is worked out, only entries for larger limits have been changed for this parcel. The entry for `w - kilos` is therefore still the one of the row above. From left to right it would be the new one, which may already contain the parcel, and the parcel would be packed twice.',
      use: 'The usual answer when only the amount is asked for. If each item may be taken as often as you like, the same loop from left to right is the right one.',
      views: { best: { type: 'row', label: 'best: most euros for each limit' } },
      *steps({ parcels, limit }) {
        const best = Array(limit + 1).fill(0)
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, best: { cells: best, tone } })
        yield draw('begin', 'Without any parcel each limit from 0 up brings 0 euros.', {}, { good: upTo(limit + 1) })
        for (const [kilos, pay] of parcels) {
          yield draw('parcel', kilos > limit ? `Next parcel: ${kg(kilos)} for ${pay} euros. It is too heavy, and nothing changes.` : `Next parcel: ${kg(kilos)} for ${pay} euros. Begin at the right end and stop at ${kilos}, below that it does not fit.`, { kilos, pay }, { now: upTo(limit + 1).slice(kilos), gone: upTo(Math.min(kilos, limit + 1)) })
          for (let w = limit; w >= kilos; w--) {
            const old = best[w], take = best[w - kilos] + pay
            best[w] = Math.max(old, take)
            yield draw(take > old ? ['take', 'better'] : 'take', `Limit ${w}: without it ${old}, with it ${best[w - kilos]} + ${pay} = ${take}. ${take > old ? `Write ${take}.` : `It stays at ${old}.`}`, { w }, { pair: [w - kilos], [take > old ? 'good' : 'now']: [w], kept: upTo(limit + 1).slice(w + 1) })
          }
        }
        yield draw('end', `All parcels had their turn. The last entry says ${best[limit]} euros.`, {}, { good: [limit] })
        return best[limit]
      },
      code: {
        python: `
def best_ride(parcels, limit):
    best = [0] * (limit + 1)                         #@ begin
    for kilos, pay in parcels:                       #@ parcel
        for w in range(limit, kilos - 1, -1):        #@ take
            with_it = best[w - kilos] + pay          #@ take
            if with_it > best[w]:
                best[w] = with_it                    #@ better
    return best[limit]                               #@ end
`,
        js: `
function bestRide(parcels, limit) {
  const best = new Array(limit + 1).fill(0);         //@ begin
  for (const [kilos, pay] of parcels) {              //@ parcel
    for (let w = limit; w >= kilos; w--) {           //@ take
      best[w] = Math.max(best[w], best[w - kilos] + pay);   //@ take better
    }
  }
  return best[limit];                                //@ end
}
`,
        java: `
class Solution {
  static int bestRide(int[][] parcels, int limit) {
    int[] best = new int[limit + 1];                 //@ begin
    for (int[] parcel : parcels) {
      int kilos = parcel[0], pay = parcel[1];        //@ parcel
      for (int w = limit; w >= kilos; w--) {         //@ take
        best[w] = Math.max(best[w], best[w - kilos] + pay);   //@ take better
      }
    }
    return best[limit];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestRide(const vector<vector<int>>& parcels, int limit) {
  vector<int> best(limit + 1, 0);                    //@ begin
  for (const auto& parcel : parcels) {
    int kilos = parcel[0], pay = parcel[1];          //@ parcel
    for (int w = limit; w >= kilos; w--) {           //@ take
      best[w] = max(best[w], best[w - kilos] + pay);   //@ take better
    }
  }
  return best[limit];                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the best pay per kilo first',
      js: `
function bestRide(parcels, limit) {
  let total = 0;
  for (const [kilos, pay] of [...parcels].sort((a, b) => b[1] / b[0] - a[1] / a[0])) {
    if (kilos <= limit) { limit -= kilos; total += pay; }
  }
  return total;
}
`,
    },
    {
      name: 'Takes the highest pay first',
      js: `
function bestRide(parcels, limit) {
  let total = 0;
  for (const [kilos, pay] of [...parcels].sort((a, b) => b[1] - a[1])) {
    if (kilos <= limit) { limit -= kilos; total += pay; }
  }
  return total;
}
`,
    },
    {
      name: 'Fills the one row from left to right',
      js: `
function bestRide(parcels, limit) {
  const best = new Array(limit + 1).fill(0);
  for (const [kilos, pay] of parcels) {
    for (let w = kilos; w <= limit; w++) best[w] = Math.max(best[w], best[w - kilos] + pay);
  }
  return best[limit];
}
`,
    },
    {
      name: 'Only counts loads that fill the bag to the kilo',
      js: `
function bestRide(parcels, limit) {
  const best = new Array(limit + 1).fill(-Infinity);
  best[0] = 0;
  for (const [kilos, pay] of parcels) {
    for (let w = limit; w >= kilos; w--) best[w] = Math.max(best[w], best[w - kilos] + pay);
  }
  return Math.max(0, best[limit]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Sorting by pay per kilo', text: 'That is right if parcels may be cut. Whole parcels can leave a gap that nothing fills, and then two worse ones together bring more.', wrong: 'Takes the best pay per kilo first', shows: { parcels: [[3, 10], [2, 6], [2, 6]], limit: 4 } },
    { title: 'Taking the dearest parcel first', text: 'The highest pay often comes with a high weight, and it may push out several smaller parcels.', wrong: 'Takes the highest pay first', shows: { parcels: [[4, 9], [2, 7], [2, 7]], limit: 4 } },
    { title: 'Filling the row from the left', text: 'Then the entry on the left has already been changed for this parcel, and the parcel is taken again and again. One parcel of 2 kilos would be packed twice into a bag for 5.', wrong: 'Fills the one row from left to right', shows: { parcels: [[2, 9]], limit: 5 } },
    { title: 'Starting with “not possible” everywhere', text: 'If only the limit 0 begins with 0, an entry means a load of exactly this weight. Then the answer is the largest entry of the row and not the last one.', wrong: 'Only counts loads that fill the bag to the kilo', shows: { parcels: [[2, 9]], limit: 3 } },
  ],
  questions: [
    { q: 'Where does the name 0/1 knapsack come from?', a: 'Each item is taken 0 times or once. There are two relatives: in the unlimited one each item may be taken as often as you like, and in the one with parts you may cut items, which can be solved by sorting.' },
    { q: 'Is n · W a polynomial time?', a: 'Not in the strict sense. W is a number, and writing it down takes only a few digits. One digit more makes the table ten times as wide. That is why the time is called pseudo-polynomial, and no method is known that is fast for all inputs.' },
    { q: 'What if the limit is huge but the pay is small?', a: 'Then turn the table round: one column for each possible total pay, and in the cell the least weight that reaches it. The answer is the largest pay whose weight is within the limit.' },
    { q: 'How do I find the chosen parcels with only one row?', a: 'Not from the row alone, since the earlier numbers are gone. Keep the whole table, or one bit for each parcel and limit that says whether it was taken there. Then walk back from the last parcel.' },
    { q: 'Why does the bag need not be full in the table?', a: 'Because each row begins with 0 for every limit, not only for limit 0. An entry therefore means “at most w kilos”. With this start the last entry is the answer.' },
  ],
  related: ['pay-with-the-fewest-coins'],
}
