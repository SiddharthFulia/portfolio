const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const kg = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
const TONES = ['pair', 'kept', 'good', 'now']
// table[i][w]: the most the first i things can be worth with at most w kilos
const tableOf = (gear, widest) => {
  const table = [Array(widest + 1).fill(0)]
  for (const [kilos, worth] of gear) table.push(table.at(-1).map((old, w) => (w < kilos ? old : Math.max(old, table.at(-1)[w - kilos] + worth))))
  return table
}
// An input of the task: the table goes up to `widest` kilos, the case today only up to `limit`
const plan = (gear, widest, limit) => ({ gear, table: tableOf(gear, widest), limit })
const leftOf = (gear) => ['none', ...gear.map(([kilos]) => `${kilos} kg`)]
const wide = (table) => upTo(table[0].length)
// The case with a box for each kilo. Things lie in it from the left, what is empty is still free.
const caseOf = (gear, packed, limit) => {
  const boxes = packed.flatMap((i) => Array(gear[i][0]).fill(i)), tone = {}
  boxes.forEach((i, box) => (tone[TONES[i % 4]] ??= []).push(box))
  return { cells: upTo(Math.max(1, limit)).map((box) => (boxes[box] === undefined ? '' : boxes[box])), tone: limit ? tone : { gone: [0] } }
}
const CASE = { type: 'row', label: 'the case, one box for each kilo', index: false }
const GRID = { type: 'grid', label: 'the table: things down, kilos across' }

export default {
  rank: 523,
  title: 'Read the packed items from the table',
  also: ['knapsack with the chosen items', 'reconstruct a knapsack solution', 'trace back a knapsack table'],
  level: 'easy',
  tags: ['dynamic programming', 'recursion', 'matrix'],
  topics: ['dp-knapsack'],
  about: 'The finished table of a packed bag shows only how much it is worth. Find out from it which items are in, also for a smaller bag.',

  task: [
    'A film team flies to its next job and takes a case along. `gear` lists the things that could go into it, each as `[kilos, worth]`. Yesterday somebody worked out the table for it: `table[i][w]` is the most that things of the first `i` in the list can be worth together if they weigh at most `w` kilos.',
    'Today the airline allows only `limit` kilos, which may be less than the table goes up to. Return the positions in `gear`, counted from 0, of things that weigh at most `limit` kilos and are worth as much as possible. Any order is fine. If there are several best selections, return any of them.',
  ],
  call: {
    name: 'packedGear',
    takes: {
      gear: { type: 'int[][]', label: 'Things [kilos, worth]', min: 1, max: 1000, least: 1, upTo: 100, most: 4, width: 2 },
      table: { type: 'int[][]', label: 'Finished table', min: 0, max: 100000, least: 2, upTo: 101, most: 5 },
      limit: { type: 'int', label: 'Limit of the case', min: 0, max: 1000, most: 7 },
    },
    gives: 'int[]',
    valid: ({ gear, table, limit }) => (JSON.stringify(table) !== JSON.stringify(tableOf(gear, (table[0]?.length ?? 1) - 1)) ? 'Table: this is not the finished table for these things.' : limit >= table[0].length ? `Limit: the table goes up to ${table[0].length - 1} kilos.` : undefined),
  },
  examples: [
    { in: plan([[4, 11], [3, 9], [2, 5], [1, 2]], 7, 5), out: [1, 2], why: 'Things 1 and 2 weigh 3 + 2 = 5 kilos and are worth 9 + 5 = 14, just what the table says for all four things and 5 kilos.' },
    { in: plan([[5, 6], [3, 4], [3, 5]], 6, 6), out: [1, 2], why: 'Both together are worth 9. Thing 0 would leave only 1 kilo free, and nothing is that light.' },
    { in: plan([[4, 7], [2, 3]], 5, 1), out: [], why: 'The table goes up to 5 kilos, but today only 1 is allowed. For that it says 0, so the case stays empty.' },
  ],
  limits: [
    { is: '1 to 100 things', so: 'Trying all selections is out of the question. But each thing has just one row in the table.' },
    { is: 'The table goes up to at most 1,000 kilos', so: 'It has up to 101,101 numbers. You need to look at about 200 of them.' },
  ],
  hints: [
    'Which cell of the table says how much today’s case is worth? It is not always the last one.',
    'Look at the cell right above it. It says what is possible without the last thing. What do you know if both numbers are the same, and what if they differ?',
    'If a thing is in the case, how many kilos are left for the things before it? Where in the table is the answer for them?',
  ],
  // Several selections can be equally good. Today's worth stands in the table.
  same: (got, want, { gear, table, limit }) => Array.isArray(got) && new Set(got).size === got.length && got.every((i) => Number.isInteger(i) && i >= 0 && i < gear.length)
    && got.reduce((sum, i) => sum + gear[i][0], 0) <= limit && got.reduce((sum, i) => sum + gear[i][1], 0) === table.at(-1)[limit],
  asks: {
    views: { gear: { type: 'grid', label: 'things that could go into the case' }, table: GRID, box: CASE },
    *steps({ gear, table, limit }) {
      const things = { rows: gear, top: ['kilos', 'worth'], left: upTo(gear.length) }, draw = (say, packed = [], tone = {}, inList = {}) => ({ say, gear: { ...things, tone: inList }, table: { rows: table, top: wide(table), left: leftOf(gear), tone }, box: caseOf(gear, packed, limit) })
      yield draw('Four things, and a table that somebody has worked out for up to 7 kilos.')
      yield draw('One cell: the first two things, at most 6 kilos. Both together weigh 7, so only the better one fits: 11.', [], { now: [[2, 6]] }, { pair: [[0, 0], [0, 1], [1, 0], [1, 1]] })
      yield draw('The case may weigh 5 kilos today. All four things, 5 kilos: the best selection is worth 14.', [], { good: [[4, 5]] })
      yield draw('But which things are that? Thing 0 is worth most. With it only 1 kilo is free, and 11 + 2 is just 13.', [0, 3], { good: [[4, 5]] })
      yield draw('Things 1 and 2 weigh 5 kilos and are worth 9 + 5 = 14. That is the number in the table.', [1, 2], { good: [[4, 5]] }, { kept: [[1, 0], [1, 1]], good: [[2, 0], [2, 1]] })
      yield draw('So return the positions 1 and 2.', [1, 2], { good: [[4, 5]] }, { kept: [[1, 0], [1, 1]], good: [[2, 0], [2, 1]] })
    },
  },
  hidden: [
    { name: 'No kilo allowed', in: plan([[1, 5], [2, 8]], 4, 0), breaks: 'Code that begins in the last column, whatever the limit is.', catches: ['Begins in the last column, whatever the limit is'] },
    { name: 'Everything fits', in: plan([[1, 3], [2, 6], [3, 4]], 7, 6), breaks: 'Code that takes the number of the row for the position of the thing.', catches: ['Takes the number of the row for the position of the thing'] },
    { name: 'One thing that just fits', in: plan([[4, 9]], 6, 4), breaks: 'Code that takes the number of the row for the position of the thing.', catches: ['Takes the number of the row for the position of the thing'] },
    { name: 'Heavier than the table is wide', in: plan([[9, 90], [2, 3]], 5, 5), breaks: 'Code that takes the number of the row for the position of the thing.', catches: ['Takes the number of the row for the position of the thing'] },
    { name: 'Only the first thing', in: plan([[5, 20], [3, 7], [2, 6]], 7, 5), breaks: 'Code that begins in the last column, whatever the limit is.', catches: ['Begins in the last column, whatever the limit is', 'Takes the number of the row for the position of the thing'] },
    { name: 'Only the last thing', in: plan([[3, 2], [2, 4], [4, 5]], 7, 4), breaks: 'Code that stays in the same column after a thing was found.', catches: ['Begins in the last column, whatever the limit is', 'Stays in the same column after a thing was found', 'Takes the number of the row for the position of the thing', 'Goes through the list and packs whatever still fits'] },
    { name: 'The right worth, but too heavy', in: plan([[5, 9], [2, 5], [1, 4]], 6, 3), breaks: 'Code that begins in the last column, whatever the limit is.', catches: ['Begins in the last column, whatever the limit is', 'Takes the number of the row for the position of the thing'] },
    { name: 'Two equal things, room for one', in: plan([[2, 5], [2, 5]], 4, 3), breaks: 'Code that begins in the last column, whatever the limit is.', catches: ['Begins in the last column, whatever the limit is'] },
    { name: 'A small case from a large table', in: plan([[6, 30], [1, 2], [2, 3], [3, 8]], 7, 3), breaks: 'Code that goes through the list and packs whatever still fits.', catches: ['Begins in the last column, whatever the limit is', 'Stays in the same column after a thing was found', 'Takes the number of the row for the position of the thing', 'Goes through the list and packs whatever still fits'] },
    { name: 'A kilo stays free', in: plan([[3, 10], [3, 8], [5, 12]], 7, 7), breaks: 'Code that takes the number of the row for the position of the thing.', catches: ['Takes the number of the row for the position of the thing'] },
    { name: 'A hundred things, all in the bag', in: { gear: Array(100).fill([1, 1000]), table: tableOf(Array(100).fill([1, 1000]), 100), limit: 100 }, breaks: 'Code that stops one row too early and leaves out the first thing. Here every single one is in the bag.', catches: ['Takes the number of the row for the position of the thing'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Ways that are right but too slow. “Try selections until the worth is right” runs out of time here.', catches: ['search-for-the-worth', 'Begins in the last column, whatever the limit is', 'Stays in the same column after a thing was found', 'Takes the number of the row for the position of the thing', 'Goes through the list and packs whatever still fits'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Code that stays in the same column after a thing was found, or that goes through the list and packs whatever still fits.', catches: ['Stays in the same column after a thing was found', 'Takes the number of the row for the position of the thing', 'Goes through the list and packs whatever still fits'] },
  ],
  random: (r, n) => {
    const gear = r.list(n ?? r.int(1, 4), () => (n ? [r.int(1, 40), r.int(1, 1000)] : [r.int(1, 5), r.int(1, 9)])), widest = n ? n * 10 : r.int(4, 7)
    return plan(gear, widest, r.int(n ? Math.ceil(widest * 0.8) : 1, widest))
  },
  worst: (n) => plan(upTo(n).map((i) => [2 * (9 + (i % 7)), 18 + 2 * (i % 7) + (i === n - 1 ? 1 : 0)]), n > 100 ? 20 : n * 10, n > 100 ? 20 : n * 10),

  approaches: [
    {
      id: 'search-for-the-worth',
      name: 'Try selections until the worth is right',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'n is the number of things. For each one there are two possibilities, so there are 2ⁿ selections, and with bad luck nearly all of them are tried.',
      idea: [
        'Take only one number from the table: how much today’s case is worth. Now look for things that give this worth and are not too heavy.',
        'Go through the list. Put a thing in, if it fits and is not worth more than what is still missing, and go on with the next. If the end of the list is reached and something is missing, take the last thing out again and go on without it.',
      ],
      right: 'The number in the table belongs to a real selection, so at least one exists. Each thing is tried in the case and outside of it, so this selection is found at some time, unless another one with the same worth is found before. That one is just as good.',
      use: 'For a handful of things. It leaves nearly all of the table unused, and there lies the help.',
      views: { gear: { type: 'grid', label: 'things that could go into the case' }, box: CASE },
      *steps({ gear, table, limit }) {
        const wanted = table.at(-1)[limit], n = gear.length
        const draw = (at, say, vars, packed, i, tone = {}) => ({ at, say, vars, gear: { rows: gear, top: ['kilos', 'worth'], left: upTo(n), tone: { good: packed.flatMap((p) => [[p, 0], [p, 1]]), ...(i < n && { now: [[i, 0], [i, 1]] }), ...tone } }, box: caseOf(gear, packed, limit) })
        yield draw('start', `The table says ${wanted} for ${kg(limit)}. Look for things that are worth just so much.`, { free: limit, missing: wanted }, [], n)
        function* search(i, free, missing, packed) {
          const v = { free, missing }
          if (!missing) { yield draw('found', packed.length ? `Nothing is missing: ${packed.map((p) => gear[p][1]).join(' + ')}${packed.length > 1 ? ` = ${wanted}` : ''}. The things are ${spoken(packed)}.` : 'Nothing is missing, so the case stays empty.', v, packed, n); return packed }
          if (i === n) { yield draw('none', `The end of the list, but ${missing} of the worth is missing. So go back to the last thing in the case and leave it out.`, v, packed, n, { bad: packed.length ? [[packed.at(-1), 0], [packed.at(-1), 1]] : [] }); return null }
          const [kilos, worth] = gear[i]
          if (kilos <= free && worth <= missing) {
            yield draw('take', `Thing ${i}: ${kg(kilos)}, worth ${worth}. It fits, so put it in. Then ${kg(free - kilos)} are free and ${missing - worth} is missing.`.replace('1 kilo are', '1 kilo is'), v, [...packed, i], i)
            const found = yield* search(i + 1, free - kilos, missing - worth, [...packed, i])
            if (found) return found
          } else yield draw('leave', `Thing ${i}: ${kg(kilos)}, worth ${worth}. ${kilos > free ? `Only ${kg(free)} ${free === 1 ? 'is' : 'are'} free.` : `Only ${missing} is missing.`} Leave it out.`, v, packed, i)
          return yield* search(i + 1, free, missing, packed)
        }
        return yield* search(0, limit, wanted, [])
      },
      code: {
        python: `
def packed_gear(gear, table, limit):
    def search(i, free, missing):
        if missing == 0:
            return []                                #@ found
        if i == len(gear):
            return None                              #@ none
        kilos, worth = gear[i]
        if kilos <= free and worth <= missing:
            rest = search(i + 1, free - kilos, missing - worth)   #@ take
            if rest is not None:
                return [i] + rest
        return search(i + 1, free, missing)          #@ leave

    return search(0, limit, table[-1][limit])        #@ start
`,
        js: `
function packedGear(gear, table, limit) {
  function search(i, free, missing) {
    if (missing === 0) return [];                    //@ found
    if (i === gear.length) return null;              //@ none
    const [kilos, worth] = gear[i];
    if (kilos <= free && worth <= missing) {
      const rest = search(i + 1, free - kilos, missing - worth);   //@ take
      if (rest) return [i, ...rest];
    }
    return search(i + 1, free, missing);             //@ leave
  }
  return search(0, limit, table.at(-1)[limit]);      //@ start
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] packedGear(int[][] gear, int[][] table, int limit) {
    List<Integer> packed = new ArrayList<>();
    search(gear, 0, limit, table[gear.length][limit], packed);   //@ start
    return packed.stream().mapToInt(i -> i).toArray();
  }

  static boolean search(int[][] gear, int i, int free, int missing, List<Integer> packed) {
    if (missing == 0) return true;                   //@ found
    if (i == gear.length) return false;              //@ none
    int kilos = gear[i][0], worth = gear[i][1];
    if (kilos <= free && worth <= missing) {
      packed.add(i);
      if (search(gear, i + 1, free - kilos, missing - worth, packed)) return true;   //@ take
      packed.remove(packed.size() - 1);
    }
    return search(gear, i + 1, free, missing, packed);   //@ leave
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Grid = vector<vector<int>>;

bool search(const Grid& gear, size_t i, int free, int missing, vector<int>& packed) {
  if (missing == 0) return true;                     //@ found
  if (i == gear.size()) return false;                //@ none
  int kilos = gear[i][0], worth = gear[i][1];
  if (kilos <= free && worth <= missing) {
    packed.push_back(i);
    if (search(gear, i + 1, free - kilos, missing - worth, packed)) return true;   //@ take
    packed.pop_back();
  }
  return search(gear, i + 1, free, missing, packed);   //@ leave
}

vector<int> packedGear(const Grid& gear, const Grid& table, int limit) {
  vector<int> packed;
  search(gear, 0, limit, table.back()[limit], packed);   //@ start
  return packed;
}
`,
      },
    },
    {
      id: 'again-with-notes',
      name: 'Work it out again and take notes',
      time: 'O(n · W)', space: 'O(n · W)', growth: false,
      cost: 'n is the number of things and W the limit. Every cell is worked out once more, and for each one a yes or no is kept.',
      idea: [
        'Pack the case again, thing by thing and for every limit. This time also write down for each cell whether the thing of this row was put in.',
        'Then read the notes from the last row up. If there is a yes at the limit, the thing is in, and the things before it have to share the rest of the kilos. So go on in the row above, that many kilos further to the left.',
      ],
      right: 'A yes in row `i` at `w` kilos means: the best selection from the first things up to this one, with at most `w` kilos, holds this thing. The rest of that selection is a best one for the kilos that are left, and there the row above has its own note.',
      use: 'When you pack the bag yourself and have to name the things. If you have all rows of the table already, the notes are not needed.',
      views: { notes: { type: 'grid', label: 'notes: is this thing in, for so many kilos?' }, box: CASE },
      *steps({ gear, limit }) {
        const n = gear.length, full = tableOf(gear, limit), taken = gear.map((_, i) => full[i + 1].map((v, w) => v > full[i][w])), rows = gear.map(() => Array(limit + 1).fill(''))
        const draw = (at, say, vars, tone = {}, packed = [], arrows = []) => ({ at, say, vars, notes: { rows, top: upTo(limit + 1), left: leftOf(gear).slice(1), tone, arrows }, box: caseOf(gear, packed, limit) })
        for (const [i, [kilos, worth]] of gear.entries()) {
          rows[i] = taken[i].map((yes) => (yes ? 'yes' : ''))
          const count = taken[i].filter(Boolean).length
          yield draw(count ? ['pack', 'note'] : 'pack', `Thing ${i}: ${kg(kilos)}, worth ${worth}. ${count ? `For each limit where it makes the case worth more, note a yes: ${count === 1 ? 'only one' : count} here.` : 'It makes the case worth more for no limit, so there is no yes.'}`, { i, kilos, worth }, { good: upTo(limit + 1).filter((w) => taken[i][w]).map((w) => [i, w]) })
        }
        let w = limit
        const packed = [], way = []
        for (let i = n - 1; i >= 0; i--) {
          const yes = taken[i][w], cell = [i, w], kilos = gear[i][0]
          if (yes) packed.push(i)
          yield draw(yes ? 'in' : 'read', yes ? `Row of thing ${i}, ${kg(w)}: yes, so it is in. For the things before it ${w - kilos === 1 ? '1 kilo is' : `${w - kilos} kilos are`} left.` : `Row of thing ${i}, ${kg(w)}: no note. So it stays here, and the column stays the same.`, { i, w }, { kept: [...way], [yes ? 'good' : 'now']: [cell] }, packed, yes && i ? [[cell, [i - 1, w - kilos]]] : [])
          way.push(cell)
          if (yes) w -= kilos
        }
        yield draw('end', packed.length ? `All rows are read. The case holds ${spoken([...packed].sort((a, b) => a - b))}, worth ${full[n][limit]} together.` : 'All rows are read, and the case stays empty.', { w }, { kept: way }, packed)
        return packed
      },
      code: {
        python: `
def packed_gear(gear, table, limit):
    best, notes = [0] * (limit + 1), []
    for kilos, worth in gear:
        note = [False] * (limit + 1)
        for w in range(limit, kilos - 1, -1):        #@ pack
            if best[w - kilos] + worth > best[w]:    #@ pack
                best[w] = best[w - kilos] + worth
                note[w] = True                       #@ note
        notes.append(note)
    packed, w = [], limit
    for i in range(len(gear) - 1, -1, -1):           #@ read
        if notes[i][w]: #@ read in
            packed.append(i)                         #@ in
            w -= gear[i][0] #@ in
    return packed                                    #@ end
`,
        js: `
function packedGear(gear, table, limit) {
  const best = new Array(limit + 1).fill(0), notes = [];
  for (const [kilos, worth] of gear) {
    const note = new Array(limit + 1).fill(false);
    for (let w = limit; w >= kilos; w--) {           //@ pack
      if (best[w - kilos] + worth > best[w]) {       //@ pack
        best[w] = best[w - kilos] + worth;
        note[w] = true;                              //@ note
      }
    }
    notes.push(note);
  }
  const packed = [];
  let w = limit;
  for (let i = gear.length - 1; i >= 0; i--) {       //@ read
    if (notes[i][w]) { //@ read in
      packed.push(i);                                //@ in
      w -= gear[i][0]; //@ in
    }
  }
  return packed;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] packedGear(int[][] gear, int[][] table, int limit) {
    int n = gear.length;
    int[] best = new int[limit + 1];
    boolean[][] notes = new boolean[n][limit + 1];
    for (int i = 0; i < n; i++) {
      int kilos = gear[i][0], worth = gear[i][1];
      for (int w = limit; w >= kilos; w--) {         //@ pack
        if (best[w - kilos] + worth > best[w]) {     //@ pack
          best[w] = best[w - kilos] + worth;
          notes[i][w] = true;                        //@ note
        }
      }
    }
    List<Integer> packed = new ArrayList<>();
    for (int i = n - 1, w = limit; i >= 0; i--) {    //@ read
      if (notes[i][w]) { //@ read in
        packed.add(i);                               //@ in
        w -= gear[i][0]; //@ in
      }
    }
    return packed.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Grid = vector<vector<int>>;

vector<int> packedGear(const Grid& gear, const Grid& table, int limit) {
  int n = gear.size();
  vector<int> best(limit + 1, 0);
  vector<vector<bool>> notes(n, vector<bool>(limit + 1, false));
  for (int i = 0; i < n; i++) {
    int kilos = gear[i][0], worth = gear[i][1];
    for (int w = limit; w >= kilos; w--) {           //@ pack
      if (best[w - kilos] + worth > best[w]) {       //@ pack
        best[w] = best[w - kilos] + worth;
        notes[i][w] = true;                          //@ note
      }
    }
  }
  vector<int> packed;
  for (int i = n - 1, w = limit; i >= 0; i--) {      //@ read
    if (notes[i][w]) { //@ read in
      packed.push_back(i);                           //@ in
      w -= gear[i][0]; //@ in
    }
  }
  return packed;                                     //@ end
}
`,
      },
    },
    {
      id: 'compare-with-the-row-above',
      name: 'Compare each number with the one above it',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of things. For each thing two numbers are compared, no matter how wide the table is.',
      idea: [
        'The table is a table for every smaller case too: the column of the limit holds the answers for today. Begin there in the last row, where all things are allowed.',
        'The cell above says what is possible without the last thing. Is it the same number, then the thing is not needed. Is it smaller, then only this thing can have made the difference, so it is in the case. Go one row up, and if the thing was in, as many kilos to the left as it weighs. There the same question waits for the thing before.',
      ],
      right: 'Each number was once the larger of two: the one above, or the worth of the thing plus the cell that lies one row up and its kilos to the left. If it is larger than the one above, it came from the second, so that cell tells the rest of the selection. In column `w` there are always just `w` kilos left, so the case never gets too heavy.',
      use: 'Always, if the rows of the table were kept. The table then needs no notes, since it can be read like a set of directions.',
      views: { table: GRID, box: CASE },
      *steps({ gear, table, limit }) {
        const n = gear.length, packed = [], way = []
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: table, top: wide(table), left: leftOf(gear), tone: { kept: [...way], ...tone }, arrows }, box: caseOf(gear, packed, limit) })
        let w = limit
        yield draw('start', `Last row, column ${limit}: all things are allowed, and ${kg(limit)}. The case is worth ${table[n][w]}.${limit < table[0].length - 1 ? ' The columns further right are for larger cases.' : ''}`, { w }, { now: [[n, w]] })
        for (let i = n; i > 0; i--) {
          const here = table[i][w], above = table[i - 1][w], kilos = gear[i - 1][0], from = w
          if (here === above) yield draw('compare', `${here} here and ${above} above, the same without thing ${i - 1}. So it is not needed. Go straight up.`, { i, w }, { now: [[i, w]], pair: [[i - 1, w]] }, [[[i, w], [i - 1, w]]])
          else {
            packed.push(i - 1)
            w -= kilos
            yield draw('take', `${here} here, but only ${above} above. So thing ${i - 1} is in. It weighs ${kg(kilos)}: go up and ${kilos} to the left. ${w === 1 ? '1 kilo is' : `${w} kilos are`} free.`, { i, w }, { now: [[i, from]], pair: [[i - 1, from]], good: [[i - 1, w]] }, [[[i, from], [i - 1, w]]])
          }
          way.push([i, from])
        }
        yield draw('end', `No thing is left to ask about. ${packed.length ? `In the case: ${spoken([...packed].sort((a, b) => a - b))}, worth ${table[n][limit]} together.` : 'The case stays empty.'}`, { w }, { good: [[0, w]] })
        return packed
      },
      code: {
        python: `
def packed_gear(gear, table, limit):
    packed, w = [], limit                            #@ start
    for i in range(len(gear), 0, -1):
        if table[i][w] != table[i - 1][w]:           #@ compare
            packed.append(i - 1)                     #@ take
            w -= gear[i - 1][0]                      #@ take
    return packed                                    #@ end
`,
        js: `
function packedGear(gear, table, limit) {
  const packed = [];
  let w = limit;                                     //@ start
  for (let i = gear.length; i > 0; i--) {
    if (table[i][w] !== table[i - 1][w]) {           //@ compare
      packed.push(i - 1);                            //@ take
      w -= gear[i - 1][0];                           //@ take
    }
  }
  return packed;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] packedGear(int[][] gear, int[][] table, int limit) {
    List<Integer> packed = new ArrayList<>();
    int w = limit;                                   //@ start
    for (int i = gear.length; i > 0; i--) {
      if (table[i][w] != table[i - 1][w]) {          //@ compare
        packed.add(i - 1);                           //@ take
        w -= gear[i - 1][0];                         //@ take
      }
    }
    return packed.stream().mapToInt(i -> i).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Grid = vector<vector<int>>;

vector<int> packedGear(const Grid& gear, const Grid& table, int limit) {
  vector<int> packed;
  int w = limit;                                     //@ start
  for (int i = gear.size(); i > 0; i--) {
    if (table[i][w] != table[i - 1][w]) {            //@ compare
      packed.push_back(i - 1);                       //@ take
      w -= gear[i - 1][0];                           //@ take
    }
  }
  return packed;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins in the last column, whatever the limit is',
      js: `
function packedGear(gear, table, limit) {
  const packed = [];
  let w = table[0].length - 1;
  for (let i = gear.length; i > 0; i--) if (table[i][w] !== table[i - 1][w]) { packed.push(i - 1); w -= gear[i - 1][0]; }
  return packed;
}
`,
    },
    {
      name: 'Stays in the same column after a thing was found',
      js: `
function packedGear(gear, table, limit) {
  const packed = [];
  for (let i = gear.length; i > 0; i--) if (table[i][limit] !== table[i - 1][limit]) packed.push(i - 1);
  return packed;
}
`,
    },
    {
      name: 'Takes the number of the row for the position of the thing',
      js: `
function packedGear(gear, table, limit) {
  const packed = [];
  let w = limit;
  for (let i = gear.length; i > 0; i--) if (table[i][w] !== table[i - 1][w]) { packed.push(i); w -= gear[i - 1][0]; }
  return packed;
}
`,
    },
    {
      name: 'Goes through the list and packs whatever still fits',
      js: `
function packedGear(gear, table, limit) {
  const packed = [];
  gear.forEach(([kilos], i) => { if (kilos <= limit) { packed.push(i); limit -= kilos; } });
  return packed;
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning in the last corner', text: 'The last cell belongs to the largest case the table was made for. Today’s case may be smaller, and then its best selection can be a very different one. Begin in the column of the limit.', wrong: 'Begins in the last column, whatever the limit is', shows: plan([[3, 5], [2, 4]], 5, 3) },
    { title: 'Not going to the left', text: 'A thing in the case takes up its kilos. The things before it have to do with the rest, and their answer stands that many columns further to the left. Straight up you read the answer for an empty case.', wrong: 'Stays in the same column after a thing was found', shows: plan([[2, 3], [2, 4]], 3, 3) },
    { title: 'Mixing up rows and things', text: 'Row 0 stands for no thing at all, so row `i` belongs to the thing at position `i - 1`. This holds for the answer and for the kilos.', wrong: 'Takes the number of the row for the position of the thing', shows: plan([[1, 5]], 2, 1) },
    { title: 'Packing without the table', text: 'What stands first in the list need not be in the best selection. A heavy thing at the front can take the place of two that are worth more.', wrong: 'Goes through the list and packs whatever still fits', shows: plan([[3, 4], [2, 3], [2, 3]], 4, 4) },
  ],
  questions: [
    { q: 'Why begin at the bottom and not at the top?', a: 'Because only the last row knows all things. A thing that looks good in the first row may be pushed out by later ones. From below, each row tells whether its thing is part of the final selection.' },
    { q: 'What if a thing could be in, but the number above is the same?', a: 'Then there are two best selections, one with it and one without. Going straight up finds the one without. Both are worth the same, so both are right.' },
    { q: 'For how many cases is one table good?', a: 'For all limits up to its width, and also for every beginning of the list: whoever wants to do without the last two things begins two rows higher.' },
    { q: 'Can I read the things from a table with one row only?', a: 'No. If each row is written over the one before, the comparison with the row above is lost. Then you need notes, one yes or no for each cell. That is still less than whole numbers.' },
    { q: 'Does this work for other tables too?', a: 'Yes. Any table where a cell is chosen from a few earlier ones can be read backwards: ask in each cell which of them it came from. The question is only which comparison gives that away.' },
  ],
  related: ['pack-a-bag-with-single-items', 'a-few-copies-of-each-item', 'read-the-common-letters-from-the-table'],
}
