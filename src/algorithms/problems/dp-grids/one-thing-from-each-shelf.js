const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const kg = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
// The list as a small table, one column for each thing. `order` says which thing stands in which column.
const table = (things, order, tone = {}) => {
  const all = Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.flatMap((id) => [0, 1, 2].map((r) => [r, order.indexOf(id)]))]))
  return { rows: [0, 1, 2].map((f) => order.map((i) => things[i][f])), left: ['shelf', 'kilos', 'euros'], tone: all }
}
// The numbers of the things, shelf by shelf
const shelvesOf = (things) => {
  const shelves = new Map()
  things.forEach(([shelf], i) => shelves.set(shelf, [...(shelves.get(shelf) ?? []), i]))
  return [...shelves]
}

export default {
  rank: 20012,
  title: 'One thing from each shelf',
  known: ['multiple-choice knapsack', 'group knapsack'],
  also: ['grouped knapsack problem', 'at most one item per group'],
  level: 'medium',
  parts: { 'dp-grids': 'knapsack' },
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'You may take at most one thing from each shelf, and the bag carries only so much. Find the most it can be worth.',

  task: [
    'A farm shop has its birthday, and each guest may take home at most one thing from every shelf. A thing is a row `[shelf, kilos, euros]`: where it stands, what it weighs and what it is worth.',
    'Your bag carries up to `limit` kilos. Return the most euros you can carry home. You may pass a shelf by, and the bag need not be full.',
    'The list has no order, so things from one shelf can stand anywhere in it.',
  ],
  call: {
    name: 'bestBag',
    takes: {
      things: { type: 'int[][]', label: 'Things [shelf, kilos, euros]', min: 1, max: 10000, least: 1, upTo: 500, most: 6, width: 3 },
      limit: { type: 'int', label: 'Kilos the bag carries', min: 0, max: 10000, most: 8 },
    },
    gives: 'int',
    valid: ({ things }) => (things.every((t) => t[0] <= 50) ? undefined : 'The shelves have numbers from 1 to 50.'),
  },
  examples: [
    { in: { things: [[1, 3, 8], [2, 2, 5], [1, 4, 11], [3, 1, 2], [2, 5, 12]], limit: 7 }, out: 18, why: 'The 11 from shelf 1, the 5 from shelf 2 and the 2 from shelf 3 weigh 4 + 2 + 1 = 7 kilos. The 8 and the 11 would make 19, but both stand on shelf 1.' },
    { in: { things: [[1, 2, 9], [2, 6, 30]], limit: 5 }, out: 9, why: 'The thing on shelf 2 is too heavy. You pass that shelf by, and 3 kilos stay free.' },
    { in: { things: [[4, 3, 7], [4, 3, 9], [4, 2, 6]], limit: 8 }, out: 9, why: 'All three would fit, but they stand on the same shelf. Only the best one comes along.' },
  ],
  limits: [
    { is: '1 to 500 things', so: 'With ten things on each shelf there are 11⁵⁰ ways to choose, a number with 53 digits.' },
    { is: 'On up to 50 shelves, numbered from 1', met: ({ things }) => new Set(things.map((t) => t[0])).size === 50 },
    { is: 'A bag for 0 to 10,000 kilos', so: 'A row with one number for each weight is short. Looking at it once for each thing makes 5 million looks.' },
    { is: 'Weight and worth from 1 to 10,000', so: 'The bag is worth at most 50 times 10,000 euros, which fits into 32 bits.' },
  ],
  hints: [
    'Think shelf by shelf, not thing by thing. What can happen at one shelf, and what is left to decide after it?',
    'Write down the best worth for every weight from 0 to the limit, using the first few shelves only. How does one more shelf change these numbers?',
    'Every thing of the new shelf has to start from the numbers as they were before this shelf. Which order of the loops makes sure of that?',
  ],
  asks: {
    views: { things: { type: 'grid', label: 'one column for each thing' } },
    *steps({ things }) {
      const draw = (say, tone = {}) => ({ say, things: table(things, upTo(5), tone) })
      yield draw('Five things on three shelves. The bag carries 7 kilos.')
      yield draw('The 8 and the 11 weigh 7 kilos together, but both stand on shelf 1. Only one of them may go.', { bad: [0, 2] })
      yield draw('The 12 and the 2 are allowed: two shelves, 6 kilos, 14 euros. Shelf 1 is passed by.', { pair: [3, 4] })
      yield draw('The 11, the 5 and the 2 come from three shelves. They weigh 7 kilos and are worth 18.', { good: [1, 2, 3] })
      yield draw('No allowed choice is worth more. Return 18.', { good: [1, 2, 3] })
    },
  },
  hidden: [
    { name: 'Two good things side by side', in: { things: [[1, 2, 6], [1, 2, 5]], limit: 4 }, breaks: 'The usual table for single things. It packs both, although they stand on the same shelf.', catches: ['Forgets the shelves'] },
    { name: 'A shelf of heavy things', in: { things: [[1, 5, 20], [2, 3, 9]], limit: 6 }, breaks: 'Taking something from every shelf. The two things weigh 8 kilos together, so one shelf has to be passed by.', catches: ['Takes something from every shelf'] },
    { name: 'A modest thing leaves room', in: { things: [[1, 2, 7], [1, 4, 8], [2, 2, 6]], limit: 4 }, breaks: 'Keeping only the dearest thing of each shelf. The 8 fills the bag alone, while 7 and 6 fit together.', catches: ['Keeps only the dearest thing of each shelf'] },
    { name: 'The same shelf comes back', in: { things: [[3, 1, 4], [1, 1, 3], [3, 1, 5]], limit: 3 }, breaks: 'Beginning a new shelf whenever the number changes. Shelf 3 comes twice in the list and may still give only one thing.', catches: ['Starts a new shelf whenever the number changes'] },
    { name: 'One thing, a large bag', in: { things: [[2, 2, 5]], limit: 7 }, breaks: 'Filling the row from the light end. The same thing is found again on its own shelf and packed three times.', catches: ['Fills the row from the light end', 'Only looks at a full bag'] },
    { name: 'Good value leaves a gap', in: { things: [[1, 3, 9], [2, 2, 5], [3, 2, 5]], limit: 4 }, breaks: 'Going by euros per kilo. The 9 has the best value, but then 1 kilo stays empty. The two fives are worth 10.', catches: ['Takes the best value per kilo first'] },
    { name: 'The bag carries nothing', in: { things: [[1, 1, 7], [2, 3, 9]], limit: 0 }, breaks: 'Code that always packs at least one thing, or that makes a row without the place for 0 kilos.' },
    { name: 'Largest size, all on one shelf', size: 500, make: (r, n) => ({ things: r.list(n, (i) => [50, i ? r.int(1, 10000) : 10000, r.int(1, 10000)]), limit: 10000 }), want: ({ things }) => Math.max(...things.map((t) => t[2])), breaks: 'Packing several things from one shelf. All 500 stand on shelf 50, so the answer is the dearest one alone.', catches: ['Forgets the shelves', 'Fills the row from the light end'] },
    { name: 'Largest size, room for every shelf', size: 500, make: (r, n) => ({ things: r.list(n, (i) => [1 + (i % 50), r.int(1, 200), r.int(1, 10000)]), limit: 10000 }), want: ({ things }) => { const best = new Map(); for (const [shelf, , euros] of things) best.set(shelf, Math.max(best.get(shelf) ?? 0, euros)); return [...best.values()].reduce((a, b) => a + b) }, breaks: 'Trying every choice: 50 shelves with ten things each. And packing more than one from a shelf, as there is room for it.', catches: ['Forgets the shelves', 'every-choice'] },
    { name: 'Largest size, by chance', size: 500, make: 'random', breaks: 'Choosing by a rule of thumb. 500 things of every weight and worth are mixed in the list, and the bag is far too small for all shelves.', catches: ['Keeps only the dearest thing of each shelf', 'Takes the best value per kilo first', 'every-choice'] },
  ],
  random: (r, n) => (n
    ? { things: r.list(n, () => { const kilos = r.int(50, 1500); return [r.int(1, 50), kilos, Math.max(1, kilos * 3 + r.int(-700, 700))] }), limit: 10000 }
    : { things: r.list(r.int(1, 6), () => [r.int(1, 3), r.int(1, 6), r.int(1, 20)]), limit: r.int(0, 8) }),

  approaches: [
    {
      id: 'every-choice',
      name: 'Try every choice, shelf by shelf',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'A shelf with k things has k + 1 possibilities, and they are multiplied. 20 shelves with three things each already make 4²⁰, which is a million million choices.',
      idea: [
        'First sort the list into shelves. Then stand before the first shelf and try everything that can happen there: pass it by, or take one of the things that still fit.',
        'After each of these possibilities the same question is left for the next shelf, with as many kilos as are still free. Behind the last shelf nothing more can be earned.',
      ],
      right: 'An allowed bag is one decision for every shelf, and the function goes through all combinations of these decisions. It never has two things of one shelf in a bag, because it moves on to the next shelf right after taking one. So the best bag is among those it compares.',
      use: 'For a handful of shelves, or to check the table against.',
      views: { things: { type: 'grid', label: 'the things, shelf by shelf' } },
      *steps({ things, limit }) {
        const shelves = shelvesOf(things), order = shelves.flatMap(([, ids]) => ids)
        let top = 0, tried = 0
        const draw = (at, say, vars, tone) => ({ at, say, vars, things: table(things, order, tone) })
        yield draw('group', `Sorted by shelf: ${shelves.length === 1 ? 'there is one shelf' : `there are ${shelves.length} shelves`}. At each one take one thing or none.`, { free: limit }, {})
        function* from(i, free, taken) {
          if (i === shelves.length) {
            tried++
            const worth = taken.reduce((s, k) => s + things[k][2], 0), more = worth > top
            top = Math.max(top, worth)
            const gone = order.filter((k) => !taken.includes(k))
            yield draw(['none', ...(taken.length ? ['take'] : ['skip'])], taken.length ? `${taken.map((k) => `${things[k][2]} from shelf ${things[k][0]}`).join(', ')}: ${taken.length > 1 ? `${worth} euros` : 'nothing else'}, ${kg(free)} free. ${more ? 'The best so far.' : `The best stays ${top}.`}` : 'Pass every shelf by. The bag is worth 0.', { free, best: top }, { good: taken, gone })
            return 0
          }
          let best = yield* from(i + 1, free, taken)
          for (const k of shelves[i][1]) if (things[k][1] <= free) best = Math.max(best, things[k][2] + (yield* from(i + 1, free - things[k][1], [...taken, k])))
          return best
        }
        const answer = yield* from(0, limit, [])
        yield draw('end', `${tried === 1 ? 'One choice was' : `${tried} choices were`} possible. The best one is worth ${answer} euros.`, { best: answer }, {})
        return answer
      },
      code: {
        python: `
def best_bag(things, limit):
    shelves = {}
    for shelf, kilos, euros in things:                     #@ group
        shelves.setdefault(shelf, []).append((kilos, euros))   #@ group
    groups = list(shelves.values())

    def best_from(i, free):
        if i == len(groups):
            return 0                                       #@ none
        best = best_from(i + 1, free)                      #@ skip
        for kilos, euros in groups[i]:
            if kilos <= free:
                best = max(best, euros + best_from(i + 1, free - kilos))   #@ take
        return best

    return best_from(0, limit)                             #@ end
`,
        js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const [shelf, kilos, euros] of things) {            //@ group
    if (!shelves.has(shelf)) shelves.set(shelf, []);       //@ group
    shelves.get(shelf).push([kilos, euros]);               //@ group
  }
  const groups = [...shelves.values()];
  function bestFrom(i, free) {
    if (i === groups.length) return 0;                     //@ none
    let best = bestFrom(i + 1, free);                      //@ skip
    for (const [kilos, euros] of groups[i]) {
      if (kilos <= free) best = Math.max(best, euros + bestFrom(i + 1, free - kilos));   //@ take
    }
    return best;
  }
  return bestFrom(0, limit);                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestBag(int[][] things, int limit) {
    Map<Integer, List<int[]>> shelves = new TreeMap<>();
    for (int[] thing : things) {                           //@ group
      shelves.computeIfAbsent(thing[0], s -> new ArrayList<>()).add(thing);   //@ group
    }
    return bestFrom(new ArrayList<>(shelves.values()), 0, limit);   //@ end
  }

  static int bestFrom(List<List<int[]>> groups, int i, int free) {
    if (i == groups.size()) return 0;                      //@ none
    int best = bestFrom(groups, i + 1, free);              //@ skip
    for (int[] thing : groups.get(i)) {
      int kilos = thing[1], euros = thing[2];
      if (kilos > free) continue;
      best = Math.max(best, euros + bestFrom(groups, i + 1, free - kilos));   //@ take
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<vector<int>>>& groups, size_t i, int free) {
  if (i == groups.size()) return 0;                        //@ none
  int best = bestFrom(groups, i + 1, free);                //@ skip
  for (const auto& thing : groups[i]) {
    int kilos = thing[1], euros = thing[2];
    if (kilos <= free) best = max(best, euros + bestFrom(groups, i + 1, free - kilos));   //@ take
  }
  return best;
}

int bestBag(const vector<vector<int>>& things, int limit) {
  map<int, vector<vector<int>>> shelves;
  for (const auto& thing : things) shelves[thing[0]].push_back(thing);   //@ group
  vector<vector<vector<int>>> groups;
  for (const auto& shelf : shelves) groups.push_back(shelf.second);
  return bestFrom(groups, 0, limit);                       //@ end
}
`,
      },
    },
    {
      id: 'a-new-row-for-each-shelf',
      name: 'A new row for each shelf',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of things and W the limit. Each thing goes over one row of W + 1 numbers, so 500 things and 10,000 kilos take 5 million looks.',
      idea: [
        'After the first few shelves only one thing matters: how much a bag of each weight can be worth so far. Keep these numbers in a row, one for each weight from 0 to the limit.',
        'For the next shelf copy the row. Passing the shelf by changes nothing, so the copy is a good start. Then let each thing of the shelf improve the copy: its euros plus the number in the **old** row, as many places to the left as it weighs.',
      ],
      right: 'The old row knows only bags from the shelves before. A thing of this shelf is always added to such a bag, never to one that already holds its neighbour. So each number in the new row stands for a bag with one thing of this shelf or none, and all such bags are compared.',
      use: 'When you want to be sure. As long as the old row stays as it is, the two inner loops can stand in any order.',
      views: { things: { type: 'grid', label: 'the things, shelf by shelf' }, best: { type: 'grid', label: 'best worth for each weight, a row per shelf' } },
      *steps({ things, limit }) {
        const shelves = shelvesOf(things), order = shelves.flatMap(([, ids]) => ids), all = upTo(limit + 1)
        const rows = [all.map(() => 0)], left = ['none', ...shelves.map(([name]) => `up to ${name}`.slice(0, 8))]
        const draw = (at, say, vars, ids, tone = {}, arrows = []) => ({ at, say, vars, things: table(things, order, ids), best: { rows: [...rows, ...Array(shelves.length + 1 - rows.length).fill(all.map(() => ''))], top: all, left, tone, arrows } })
        yield draw(['group', 'begin'], 'Sort the things by shelf. Without any shelf a bag of every weight is worth 0.', {}, {}, { good: all.map((w) => [0, w]) })
        for (const [n, [name, ids]] of shelves.entries()) {
          const old = rows[n]
          rows.push([...old])
          yield draw('copy', `Shelf ${name}: begin with a copy of the row above. Whoever takes nothing here keeps ${old[limit]} euros.`, { shelf: name }, { now: ids }, { pair: all.map((w) => [n, w]), now: all.map((w) => [n + 1, w]) })
          for (const k of ids) {
            const [, kilos, euros] = things[k], row = rows[n + 1], up = []
            for (let w = kilos; w <= limit; w++) if (old[w - kilos] + euros > row[w]) { row[w] = old[w - kilos] + euros; up.push(w) }
            const last = up.at(-1)
            yield draw('look', kilos > limit ? `${kg(kilos)} for ${euros} euros: too heavy for this bag, nothing changes.` : `${kg(kilos)} for ${euros}: go ${kilos} to the left in the row above and add ${euros}. ${up.length ? `${up.length === 1 ? 'One number grows' : `${up.length} numbers grow`}${last === limit ? `, the last one to ${old[limit - kilos]} + ${euros} = ${row[limit]}` : ''}.` : 'Nothing gets better.'}`, { shelf: name, kilos, euros }, { now: [k] }, up.length ? { pair: up.map((w) => [n, w - kilos]), good: up.map((w) => [n + 1, w]) } : {}, up.length ? [[[n, last - kilos], [n + 1, last]]] : [])
          }
        }
        yield draw('end', `All shelves are done. The last number is the best bag for ${kg(limit)}: ${rows.at(-1)[limit]} euros.`, {}, {}, { good: [[shelves.length, limit]] })
        return rows.at(-1)[limit]
      },
      code: {
        python: `
def best_bag(things, limit):
    shelves = {}
    for shelf, kilos, euros in things:                     #@ group
        shelves.setdefault(shelf, []).append((kilos, euros))   #@ group
    best = [0] * (limit + 1)                               #@ begin
    for group in shelves.values():
        row = best[:]                                      #@ copy
        for kilos, euros in group:
            for w in range(kilos, limit + 1):              #@ look
                worth = best[w - kilos] + euros            #@ look
                if worth > row[w]:                         #@ look
                    row[w] = worth
        best = row
    return best[limit]                                     #@ end
`,
        js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const [shelf, kilos, euros] of things) {            //@ group
    if (!shelves.has(shelf)) shelves.set(shelf, []);       //@ group
    shelves.get(shelf).push([kilos, euros]);               //@ group
  }
  let best = new Array(limit + 1).fill(0);                 //@ begin
  for (const group of shelves.values()) {
    const row = best.slice();                              //@ copy
    for (const [kilos, euros] of group) {
      for (let w = kilos; w <= limit; w++) {               //@ look
        row[w] = Math.max(row[w], best[w - kilos] + euros);   //@ look
      }
    }
    best = row;
  }
  return best[limit];                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestBag(int[][] things, int limit) {
    Map<Integer, List<int[]>> shelves = new TreeMap<>();
    for (int[] thing : things) {                           //@ group
      shelves.computeIfAbsent(thing[0], s -> new ArrayList<>()).add(thing);   //@ group
    }
    int[] best = new int[limit + 1];                       //@ begin
    for (List<int[]> group : shelves.values()) {
      int[] row = best.clone();                            //@ copy
      for (int[] thing : group) {
        int kilos = thing[1], euros = thing[2];
        for (int w = kilos; w <= limit; w++) {             //@ look
          row[w] = Math.max(row[w], best[w - kilos] + euros);   //@ look
        }
      }
      best = row;
    }
    return best[limit];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int bestBag(const vector<vector<int>>& things, int limit) {
  map<int, vector<vector<int>>> shelves;
  for (const auto& thing : things) shelves[thing[0]].push_back(thing);   //@ group
  vector<int> best(limit + 1, 0);                          //@ begin
  for (const auto& shelf : shelves) {
    vector<int> row = best;                                //@ copy
    for (const auto& thing : shelf.second) {
      int kilos = thing[1], euros = thing[2];
      for (int w = kilos; w <= limit; w++) {               //@ look
        row[w] = max(row[w], best[w - kilos] + euros);     //@ look
      }
    }
    best = row;
  }
  return best[limit];                                      //@ end
}
`,
      },
    },
    {
      id: 'weight-first-then-thing',
      name: 'One row: first the weight, then the thing',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of things and W the limit. The same looks as with two rows, but nothing is copied and only one row is kept.',
      idea: [
        'The old row can be saved if it is clear that nobody reads a number that has already changed. A thing reads to the left, at a lighter weight. So go through the weights from the heaviest down: everything on the left is still old.',
        'But that only works if a number is finished for the whole shelf before you move on. So take a weight, let **all** things of the shelf compete for it, write the best one down, and only then go to the next lighter weight.',
      ],
      right: 'While weight w has its turn, only heavier weights have been changed for this shelf. Every thing weighs at least 1 kilo and reads further left, so it finds a bag without anything from this shelf. If each thing went through the whole row by itself, the second one would find the first one in there.',
      use: 'The usual answer. The order shelf, weight, thing is all there is to remember.',
      views: { things: { type: 'grid', label: 'the things, shelf by shelf' }, best: { type: 'row', label: 'best: most euros for each weight' } },
      *steps({ things, limit }) {
        const shelves = shelvesOf(things), order = shelves.flatMap(([, ids]) => ids), all = upTo(limit + 1), best = all.map(() => 0)
        const draw = (at, say, vars, ids, tone = {}) => ({ at, say, vars, things: table(things, order, ids), best: { cells: best, tone } })
        yield draw(['group', 'begin'], 'Sort the things by shelf. One row is enough, and at first every weight is worth 0.', {}, {}, { good: all })
        for (const [name, ids] of shelves) {
          const least = Math.min(...ids.map((k) => things[k][1]))
          if (least > limit) { yield draw('weight', `Shelf ${name}: everything is too heavy, so no number changes.`, { shelf: name }, { gone: ids }); continue }
          let same = []
          const calm = function* () {
            if (same.length) yield draw(['weight', 'thing'], `Shelf ${name}, ${same.length === 1 ? kg(same[0]) : `${same[0]} down to ${kg(same.at(-1))}`}: no thing from here makes more than the bag had before, so ${same.length === 1 ? 'the number stays' : 'these numbers stay'}.`, { shelf: name, w: same.at(-1) }, { now: ids }, { now: same, kept: all.slice(same[0] + 1) })
            same = []
          }
          for (let w = limit; w >= least; w--) {
            const old = best[w], fit = ids.filter((k) => things[k][1] <= w), list = fit.map((k) => best[w - things[k][1]] + things[k][2]), top = Math.max(old, ...list)
            if (top === old) { same.push(w); continue }
            yield* calm()
            best[w] = top
            const win = fit[list.indexOf(top)], said = fit.slice(0, 3).map((k, j) => `${things[k][1]} kg: ${best[w - things[k][1]]} + ${things[k][2]} = ${list[j]}`)
            yield draw(['weight', 'thing'], `Shelf ${name}, bag for ${w}. Nothing: ${old}. ${said.join('. ')}${fit.length > 3 ? ' and so on' : ''}. Write ${top}.`, { shelf: name, w }, { now: fit.filter((k) => k !== win), good: [win] }, { pair: [...new Set(fit.map((k) => w - things[k][1]))], good: [w], kept: all.slice(w + 1) })
          }
          yield* calm()
        }
        yield draw('end', `Every shelf had its turn. The bag for ${kg(limit)} is worth ${best[limit]} euros at most.`, {}, {}, { good: [limit] })
        return best[limit]
      },
      code: {
        python: `
def best_bag(things, limit):
    shelves = {}
    for shelf, kilos, euros in things:                     #@ group
        shelves.setdefault(shelf, []).append((kilos, euros))   #@ group
    best = [0] * (limit + 1)                               #@ begin
    for group in shelves.values():
        for w in range(limit, 0, -1):                      #@ weight
            top = best[w]
            for kilos, euros in group:                     #@ thing
                if kilos <= w and best[w - kilos] + euros > top:   #@ thing
                    top = best[w - kilos] + euros
            best[w] = top
    return best[limit]                                     #@ end
`,
        js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const [shelf, kilos, euros] of things) {            //@ group
    if (!shelves.has(shelf)) shelves.set(shelf, []);       //@ group
    shelves.get(shelf).push([kilos, euros]);               //@ group
  }
  const best = new Array(limit + 1).fill(0);               //@ begin
  for (const group of shelves.values()) {
    for (let w = limit; w > 0; w--) {                      //@ weight
      for (const [kilos, euros] of group) {                //@ thing
        if (kilos <= w && best[w - kilos] + euros > best[w]) {   //@ thing
          best[w] = best[w - kilos] + euros;
        }
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestBag(int[][] things, int limit) {
    Map<Integer, List<int[]>> shelves = new TreeMap<>();
    for (int[] thing : things) {                           //@ group
      shelves.computeIfAbsent(thing[0], s -> new ArrayList<>()).add(thing);   //@ group
    }
    int[] best = new int[limit + 1];                       //@ begin
    for (List<int[]> group : shelves.values()) {
      for (int w = limit; w > 0; w--) {                    //@ weight
        for (int[] thing : group) {                        //@ thing
          int kilos = thing[1], euros = thing[2];
          if (kilos <= w) best[w] = Math.max(best[w], best[w - kilos] + euros);   //@ thing
        }
      }
    }
    return best[limit];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int bestBag(const vector<vector<int>>& things, int limit) {
  map<int, vector<vector<int>>> shelves;
  for (const auto& thing : things) shelves[thing[0]].push_back(thing);   //@ group
  vector<int> best(limit + 1, 0);                          //@ begin
  for (const auto& shelf : shelves) {
    for (int w = limit; w > 0; w--) {                      //@ weight
      for (const auto& thing : shelf.second) {             //@ thing
        int kilos = thing[1], euros = thing[2];
        if (kilos <= w) best[w] = max(best[w], best[w - kilos] + euros);   //@ thing
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets the shelves',
      js: `
function bestBag(things, limit) {
  const best = new Array(limit + 1).fill(0);
  for (const [, kilos, euros] of things) {
    for (let w = limit; w >= kilos; w--) best[w] = Math.max(best[w], best[w - kilos] + euros);
  }
  return best[limit];
}
`,
    },
    {
      name: 'Keeps only the dearest thing of each shelf',
      js: `
function bestBag(things, limit) {
  const dearest = new Map();
  for (const thing of things) {
    if (thing[1] <= limit && thing[2] > (dearest.get(thing[0])?.[2] ?? 0)) dearest.set(thing[0], thing);
  }
  const best = new Array(limit + 1).fill(0);
  for (const [, kilos, euros] of dearest.values()) {
    for (let w = limit; w >= kilos; w--) best[w] = Math.max(best[w], best[w - kilos] + euros);
  }
  return best[limit];
}
`,
    },
    {
      name: 'Takes something from every shelf',
      js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const thing of things) shelves.set(thing[0], [...(shelves.get(thing[0]) ?? []), thing]);
  let best = new Array(limit + 1).fill(0);
  for (const group of shelves.values()) {
    const row = new Array(limit + 1).fill(-Infinity);
    for (const [, kilos, euros] of group) {
      for (let w = kilos; w <= limit; w++) row[w] = Math.max(row[w], best[w - kilos] + euros);
    }
    best = row;
  }
  return Math.max(0, best[limit]);
}
`,
    },
    {
      name: 'Fills the row from the light end',
      js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const thing of things) shelves.set(thing[0], [...(shelves.get(thing[0]) ?? []), thing]);
  const best = new Array(limit + 1).fill(0);
  for (const group of shelves.values()) {
    for (let w = 1; w <= limit; w++) {
      for (const [, kilos, euros] of group) if (kilos <= w) best[w] = Math.max(best[w], best[w - kilos] + euros);
    }
  }
  return best[limit];
}
`,
    },
    {
      name: 'Starts a new shelf whenever the number changes',
      js: `
function bestBag(things, limit) {
  let best = new Array(limit + 1).fill(0), row = best.slice();
  things.forEach(([shelf, kilos, euros], i) => {
    if (i && things[i - 1][0] !== shelf) { best = row; row = best.slice(); }
    for (let w = kilos; w <= limit; w++) row[w] = Math.max(row[w], best[w - kilos] + euros);
  });
  return row[limit];
}
`,
    },
    {
      name: 'Takes the best value per kilo first',
      js: `
function bestBag(things, limit) {
  const used = new Set();
  let worth = 0;
  for (const [shelf, kilos, euros] of [...things].sort((a, b) => b[2] / b[1] - a[2] / a[1])) {
    if (used.has(shelf) || kilos > limit) continue;
    used.add(shelf);
    limit -= kilos;
    worth += euros;
  }
  return worth;
}
`,
    },
    {
      name: 'Only looks at a full bag',
      js: `
function bestBag(things, limit) {
  const shelves = new Map();
  for (const thing of things) shelves.set(thing[0], [...(shelves.get(thing[0]) ?? []), thing]);
  const best = new Array(limit + 1).fill(-Infinity);
  best[0] = 0;
  for (const group of shelves.values()) {
    for (let w = limit; w > 0; w--) {
      for (const [, kilos, euros] of group) if (kilos <= w) best[w] = Math.max(best[w], best[w - kilos] + euros);
    }
  }
  return Math.max(0, best[limit]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Sending each thing through the row alone', text: 'With the loops in the order thing, weight, the second thing of a shelf reads numbers that may already hold the first one. Then two of them travel in one bag. The weight has to come before the thing.', wrong: 'Forgets the shelves', shows: { things: [[1, 2, 6], [1, 2, 5]], limit: 4 } },
    { title: 'Choosing the best of a shelf beforehand', text: 'Which thing of a shelf is the best one depends on the room the others need. The dearest may be so heavy that nothing else fits beside it.', wrong: 'Keeps only the dearest thing of each shelf', shows: { things: [[1, 1, 7], [1, 3, 8], [2, 2, 6]], limit: 3 } },
    { title: 'Beginning a shelf with an empty row', text: 'If the new row starts with “not possible” instead of the old numbers, each bag must hold something from every shelf. Passing a shelf by is allowed, and the copied row stands for it.', wrong: 'Takes something from every shelf', shows: { things: [[1, 2, 4], [2, 2, 5]], limit: 3 } },
    { title: 'Going from light to heavy in one row', text: 'Then the number on the left was changed a moment ago for the same shelf. Even a shelf with a single thing gives it away again and again.', wrong: 'Fills the row from the light end', shows: { things: [[2, 2, 5]], limit: 4 } },
    { title: 'Trusting the order of the list', text: 'A new shelf does not begin where the number changes. Collect the things of each shelf first, in a map or by sorting.', wrong: 'Starts a new shelf whenever the number changes', shows: { things: [[1, 1, 2], [2, 1, 3], [1, 1, 4]], limit: 3 } },
  ],
  questions: [
    { q: 'What changes when I must take exactly one thing from each shelf?', a: 'Start the new row with “not possible” instead of a copy, and the very first row with 0 for weight 0 only or for all weights, depending on whether the bag must be full. If the last number is still “not possible”, no such bag exists.' },
    { q: 'How is this related to the knapsack with single items?', a: 'Put each item on a shelf of its own, and the two tasks are the same. The other way round it does not work: a table for single items does not know which ones exclude each other.' },
    { q: 'Can things weigh nothing?', a: 'In this task they weigh at least 1 kilo. With weight 0 a thing would read the very number that is being changed, and two of them from one shelf could add up. Then keep the old number in a variable, or use two rows.' },
    { q: 'How do I find out which things are in the best bag?', a: 'Keep the row of every shelf. Begin at the last shelf with the full limit and look for the thing whose euros plus the old number give the entry. Take it, go to the left by its weight, and move on to the shelf before.' },
    { q: 'Where does this come up in real life?', a: 'Wherever there are variants and only one can be chosen: one offer for each part of a house, one speed for each machine, one hotel for each night, all within a common budget.' },
  ],
  related: ['pack-a-bag-with-single-items', 'items-you-may-take-again', 'a-few-copies-of-each-item'],
}
