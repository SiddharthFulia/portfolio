const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const MOD = 1000000007
const dies = (n) => (n === 1 ? '1 die' : `${n} dice`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const span = (a, b) => (a === b ? a : Math.abs(a - b) === 1 ? `${a} or ${b}` : a < b ? `${a} to ${b}` : `${a} down to ${b}`)
const COLOURS = ['red', 'green', 'blue', 'white', 'black', 'gold']
// Row d holds the ways for d dice and each total from 0 to sum
const table = (dice, sides, sum) => {
  const rows = [upTo(sum + 1).map((s) => (s ? 0 : 1))]
  for (let d = 1; d <= dice; d++) rows.push(upTo(sum + 1).map((s) => upTo(sides).reduce((all, f) => all + (rows[d - 1][s - f - 1] ?? 0), 0) % MOD))
  return rows
}

export default {
  rank: 517,
  title: 'Ways to throw a sum with dice',
  also: ['number of dice rolls with target sum', 'dice throw problem', 'ways to get a total with n dice'],
  level: 'medium',
  tags: ['dynamic programming', 'counting', 'recursion', 'prefix sums'],
  topics: ['dp-knapsack'],
  about: 'Throw a few dice at once. In how many different throws do the faces add up to exactly the total you need?',

  task: [
    'You throw `dice` dice at the same time. Each of them has the faces 1 to `sides`. The dice have different colours, so a red 1 with a green 4 is another throw than a red 4 with a green 1.',
    'Return in how many throws the faces add up to exactly `sum`. The number can have more than a hundred digits, so return only the remainder that is left when it is divided by 1,000,000,007.',
  ],
  call: {
    name: 'waysToThrow',
    takes: {
      dice: { type: 'int', label: 'Number of dice', min: 1, max: 60, most: 4 },
      sides: { type: 'int', label: 'Faces of each die', min: 1, max: 60, most: 6 },
      sum: { type: 'int', label: 'Total to throw', min: 1, max: 3600, most: 14 },
    },
    gives: 'int',
  },
  examples: [
    { in: { dice: 3, sides: 4, sum: 6 }, out: 10, why: '1, 1 and 4 can lie in 3 orders, 1, 2 and 3 in 6 orders, and 2, 2 and 2 in one. That makes 3 + 6 + 1 = 10 throws.' },
    { in: { dice: 2, sides: 6, sum: 9 }, out: 4, why: '3 + 6, 4 + 5, 5 + 4 and 6 + 3. There is no throw with a 7 or an 8.' },
    { in: { dice: 2, sides: 6, sum: 13 }, out: 0, why: 'Two dice with six faces show 12 at most.' },
    { in: { dice: 1, sides: 6, sum: 4 }, out: 1, why: 'A single die has to show the 4 itself.' },
  ],
  limits: [
    { is: '1 to 60 dice with 1 to 60 faces each', so: 'There are up to 60⁶⁰ throws, a number with 107 digits. Nobody can go through them.' },
    { is: 'A total from 1 to 3,600', so: 'Together with 60 dice that is a table of about 216,000 numbers. With 60 additions for each of them it takes 13 million.' },
  ],
  hints: [
    'Put one die aside. If it shows a 2, which total do the others have to make?',
    'The question for the others is the same one with one die less. How many different questions of this kind are there, for all numbers of dice and all totals?',
    'Two totals next to each other add up nearly the same entries. Which entry is new, and which one is gone?',
  ],
  asks: {
    views: { throws: { type: 'grid', label: 'one throw' } },
    *steps() {
      const draw = (say, faces, tone) => ({ say, throws: { rows: [faces], top: COLOURS.slice(0, 3), tone: { [tone]: upTo(3).map((i) => [0, i]) } } })
      yield draw('Three dice, a red, a green and a blue one. Each has the faces 1 to 4. The total should be 6.', ['', '', ''], 'now')
      yield draw('1 + 1 + 4 = 6. This throw counts.', [1, 1, 4], 'good')
      yield draw('4 + 1 + 1 = 6. The same faces, but now the red die shows the 4. That is another throw, and it counts too.', [4, 1, 1], 'good')
      yield draw('2 + 2 + 3 = 7. That is too much, so it does not count.', [2, 2, 3], 'bad')
      yield draw('Every die has to show something. A red 2 and a green 4 make 6 without the blue one, but that is no throw.', [2, 4, ''], 'bad')
      yield draw('10 throws make 6. Divided by 1,000,000,007 that leaves 10, so return 10.', [2, 2, 2], 'good')
    },
  },
  hidden: [
    { name: 'A die with a single face', in: { dice: 1, sides: 1, sum: 1 }, breaks: 'Code that gives each die one face too few.', catches: ['Gives each die one face too few'] },
    { name: 'The smallest total', in: { dice: 4, sides: 6, sum: 4 }, breaks: 'Code that also counts throws in which some dice are left out.', catches: ['Also counts throws in which some dice are left out'] },
    { name: 'The largest total', in: { dice: 2, sides: 5, sum: 10 }, breaks: 'Code that never lets anything fall out of the window.', catches: ['Never lets anything fall out of the window', 'Gives each die one face too few'] },
    { name: 'Too few for all dice', in: { dice: 4, sides: 3, sum: 3 }, breaks: 'Code that also counts throws in which some dice are left out.', catches: ['Also counts throws in which some dice are left out'] },
    { name: 'One more than the largest', in: { dice: 3, sides: 2, sum: 7 }, breaks: 'Code that never lets anything fall out of the window.', catches: ['Never lets anything fall out of the window'] },
    { name: 'In the middle', in: { dice: 4, sides: 3, sum: 8 }, breaks: 'Code that counts the same faces in another order only once.', catches: ['Counts the same faces in another order only once', 'Also counts throws in which some dice are left out', 'Never lets anything fall out of the window', 'Gives each die one face too few'] },
    { name: 'Two dice, total 7', in: { dice: 2, sides: 6, sum: 7 }, breaks: 'Code that counts the same faces in another order only once, or that gives each die one face too few.', catches: ['Counts the same faces in another order only once', 'Gives each die one face too few'] },
    { name: 'One above the number of faces', in: { dice: 2, sides: 6, sum: 8 }, breaks: 'Code that counts the same faces in another order only once, or that never lets anything fall out of the window.', catches: ['Counts the same faces in another order only once', 'Never lets anything fall out of the window', 'Gives each die one face too few'] },
    { name: 'Coins with 1 and 2', in: { dice: 8, sides: 2, sum: 12 }, breaks: 'Code that also counts throws in which some dice are left out, or that gives each die one face too few.', catches: ['Counts the same faces in another order only once', 'Also counts throws in which some dice are left out', 'Never lets anything fall out of the window', 'Gives each die one face too few'] },
    { name: 'Random, size 60', size: 60, make: 'random', breaks: 'Ways that are right but too slow. “Go through every throw” runs out of time here.', catches: ['every-throw', 'Counts the same faces in another order only once', 'Also counts throws in which some dice are left out', 'Never lets anything fall out of the window', 'Gives each die one face too few'] },
    { name: 'Hardest, size 60', size: 60, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Go through every throw” runs out of time here.', catches: ['every-throw', 'Counts the same faces in another order only once', 'Never lets anything fall out of the window', 'Gives each die one face too few'] },
  ],
  random: (r, n) => {
    const dice = n ?? r.int(1, 4), sides = n ?? r.int(1, 6)
    return { dice, sides, sum: Math.max(1, Math.min(n ? 3600 : 14, Math.round((dice * (sides + 1)) / 2) + r.int(-dice, dice))) }
  },
  worst: (n) => ({ dice: n, sides: n, sum: n * n }),

  approaches: [
    {
      id: 'every-throw',
      name: 'Go through every throw',
      time: 'O(kⁿ)', space: 'O(n)',
      cost: 'n is the number of dice and k the number of faces. Each die multiplies the throws by k. Ten ordinary dice already have 60 million.',
      idea: [
        'Lay the dice down one after the other. The first one shows 1, 2, 3 and so on. For each of these faces ask in how many ways the other dice make what is still missing, and add up the answers.',
        'When no die is left, there is one way if nothing is missing any more, and none otherwise.',
      ],
      right: 'Two throws that differ in the first die are different, so nothing is counted twice when the answers for its faces are added. And every throw has some face on the first die, so none is forgotten. The same goes for the next die, down to the last one.',
      use: 'For a few dice, or to see the rule. The same question comes up again and again: how many ways do the remaining dice have to make this rest?',
      views: { dice: { type: 'grid', label: 'dice on the table, the last one decides' }, found: { type: 'set', label: 'throws that count' } },
      *steps({ dice, sides, sum }) {
        const found = [], cut = (all) => (all.length > 12 ? [...all.slice(0, 11), `${all.length - 11} more`] : all)
        const draw = (at, say, faces, vars, tone = {}) => ({ at, say, vars: { ...vars, count: found.length }, dice: { rows: [upTo(dice).map((i) => faces[i] ?? '')], top: COLOURS.slice(0, dice), tone }, found: { cells: cut(found), tone: { good: found.length ? [cut(found).at(-1)] : [] } } })
        yield draw(['face', 'add'], `Lay down one die after the other. Whatever ${dice === 1 ? 'it shows' : 'the first ones show'} is taken off the total of ${sum}.`, [], { left: sum })
        function* from(faces, left) {
          if (faces.length < dice - 1) { for (let f = 1; f <= sides; f++) yield* from([...faces, f], left - f); return }
          const fits = left >= 1 && left <= sides, before = faces.length ? `${faces.join(' and ')} ${faces.length > 1 ? 'lie' : 'lies'} there. ` : ''
          if (fits) found.push([...faces, left].join(' '))
          yield draw('last', `${before}The last die has to show ${left}. ${fits ? 'It can: one more throw.' : left < 1 ? 'No face is that small.' : `It only goes up to ${sides}.`}`, [...faces, fits ? left : ''], { left }, { pair: upTo(faces.length).map((i) => [0, i]), [fits ? 'good' : 'bad']: [[0, dice - 1]] })
        }
        yield* from([], sum)
        yield draw('end', `Every beginning was tried. ${found.length === 1 ? '1 throw makes' : `${found.length} throws make`} ${sum}.`, [], {})
        return found.length % MOD
      },
      code: {
        python: `
def ways_to_throw(dice, sides, sum):
    def count(dice, left):
        if dice == 0:
            return 1 if left == 0 else 0             #@ last
        total = 0
        for face in range(1, sides + 1):             #@ face
            total += count(dice - 1, left - face)    #@ add
        return total

    return count(dice, sum) % 1_000_000_007          #@ end
`,
        js: `
function waysToThrow(dice, sides, sum) {
  function count(dice, left) {
    if (dice === 0) return left === 0 ? 1 : 0;       //@ last
    let total = 0;
    for (let face = 1; face <= sides; face++) {      //@ face
      total += count(dice - 1, left - face);         //@ add
    }
    return total;
  }
  return count(dice, sum) % 1000000007;              //@ end
}
`,
        java: `
class Solution {
  static int waysToThrow(int dice, int sides, int sum) {
    return (int) (count(dice, sides, sum) % 1000000007);   //@ end
  }

  static long count(int dice, int sides, int left) {
    if (dice == 0) return left == 0 ? 1 : 0;         //@ last
    long total = 0;
    for (int face = 1; face <= sides; face++) {      //@ face
      total += count(dice - 1, sides, left - face);  //@ add
    }
    return total;
  }
}
`,
        cpp: `
long long ways(int dice, int sides, int left) {
  if (dice == 0) return left == 0 ? 1 : 0;           //@ last
  long long total = 0;
  for (int face = 1; face <= sides; face++) {        //@ face
    total += ways(dice - 1, sides, left - face);     //@ add
  }
  return total;
}

int waysToThrow(int dice, int sides, int sum) {
  return ways(dice, sides, sum) % 1000000007;        //@ end
}
`,
      },
    },
    {
      id: 'table-of-dice-and-totals',
      name: 'A table: dice down, totals across',
      time: 'O(n · S · k)', space: 'O(S)', growth: false,
      cost: 'n is the number of dice, S the total and k the number of faces. Each of the n · S cells adds up to k others.',
      idea: [
        'A cell says in how many ways `d` dice make the total `s`. Look at the last of these dice. If it shows 1, the others have to make `s - 1`. If it shows 2, they have to make `s - 2`, and so on up to `s - sides`.',
        'All these numbers stand next to each other in the row above, the one for one die less. Add them up. The first row is for no dice at all: they make the total 0, in one way.',
      ],
      right: 'The last die shows exactly one face, so each throw belongs to exactly one of the numbers that are added. For a fixed face the throws of the other dice are counted by the row above, which is finished. No throw is left out, and none is counted twice.',
      use: 'When the dice are not alike: each row can have its own faces, also with gaps between them. Two rows are enough, the drawing keeps the older ones.',
      views: { table: { type: 'grid', label: 'ways: dice down, total across' }, last: { type: 'grid', label: 'faces of the last die' } },
      *steps({ dice, sides, sum }) {
        const full = table(dice, sides, sum), rows = full.map((r, d) => (d ? r.map(() => '') : r)), all = upTo(sum + 1), faces = upTo(sides).map((f) => f + 1)
        const draw = (at, say, vars, tone = {}, d = 0, s = 0) => {
          const need = faces.map((f) => (d && s - f >= 0 ? s - f : ''))
          return { at, say, vars, table: { rows, top: all, left: upTo(dice + 1), tone }, last: { rows: [need, need.map((q) => (q === '' ? '' : full[d - 1][q]))], top: faces, left: ['others make', 'ways'], tone: { pair: need.flatMap((q, i) => (q === '' ? [] : [[1, i]])) } } }
        }
        yield draw('begin', 'No die at all makes the total 0. That is one way, and it is the first row. Every other total has none.', {}, { good: [[0, 0]] })
        for (let d = 1; d <= dice; d++) {
          if (d === 1) {
            rows[1] = full[1]
            yield draw(['row', 'add'], `One die: each face from 1 to ${sides} is one way to its own number. ${sum > sides ? `More than ${sides} it cannot make.` : ''}`.trim(), { d }, { good: all.filter((s) => full[1][s]).map((s) => [1, s]) })
            continue
          }
          rows[d] = all.map((s) => (s < d ? 0 : ''))
          yield draw('row', `Now ${d} dice. They show at least ${d} together, so the first ${Math.min(d, sum + 1)} cells stay 0.`, { d }, { now: all.filter((s) => s < d).map((s) => [d, s]) })
          for (let s = d; s <= sum; s++) {
            const from = faces.filter((f) => s - f >= 0).map((f) => s - f), parts = from.map((q) => full[d - 1][q])
            rows[d][s] = full[d][s]
            yield draw('add', `${d} dice, total ${s}. The last die shows ${span(1, from.length)}, so ${d === 2 ? 'the other one makes' : 'the others make'} ${span(from[0], from.at(-1))}: ${parts.join(' + ')} = ${full[d][s]}.`, { d, s }, { pair: from.map((q) => [d - 1, q]), good: [[d, s]] }, d, s)
          }
        }
        yield draw('end', `The last cell stands for all ${dies(dice)} and the total ${sum}: ${ways(full[dice][sum])}.`, {}, { good: [[dice, sum]] }, dice, sum)
        return full[dice][sum]
      },
      code: {
        python: `
def ways_to_throw(dice, sides, sum):
    ways = [1] + [0] * sum                           #@ begin
    for d in range(1, dice + 1):                     #@ row
        above, ways = ways, [0] * (sum + 1)
        for s in range(1, sum + 1):
            for face in range(1, min(sides, s) + 1):
                ways[s] += above[s - face]           #@ add
            ways[s] %= 1_000_000_007
    return ways[sum]                                 #@ end
`,
        js: `
function waysToThrow(dice, sides, sum) {
  let ways = new Array(sum + 1).fill(0);
  ways[0] = 1;                                       //@ begin
  for (let d = 1; d <= dice; d++) {                  //@ row
    const above = ways;
    ways = new Array(sum + 1).fill(0);
    for (let s = 1; s <= sum; s++) {
      for (let face = 1; face <= sides && face <= s; face++) {
        ways[s] += above[s - face];                  //@ add
      }
      ways[s] %= 1000000007;
    }
  }
  return ways[sum];                                  //@ end
}
`,
        java: `
class Solution {
  static int waysToThrow(int dice, int sides, int sum) {
    long[] ways = new long[sum + 1];
    ways[0] = 1;                                     //@ begin
    for (int d = 1; d <= dice; d++) {                //@ row
      long[] above = ways;
      ways = new long[sum + 1];
      for (int s = 1; s <= sum; s++) {
        for (int face = 1; face <= sides && face <= s; face++) {
          ways[s] += above[s - face];                //@ add
        }
        ways[s] %= 1000000007;
      }
    }
    return (int) ways[sum];                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToThrow(int dice, int sides, int sum) {
  vector<long long> ways(sum + 1, 0);
  ways[0] = 1;                                       //@ begin
  for (int d = 1; d <= dice; d++) {                  //@ row
    vector<long long> above = ways;
    ways.assign(sum + 1, 0);
    for (int s = 1; s <= sum; s++) {
      for (int face = 1; face <= sides && face <= s; face++) {
        ways[s] += above[s - face];                  //@ add
      }
      ways[s] %= 1000000007;
    }
  }
  return ways[sum];                                  //@ end
}
`,
      },
    },
    {
      id: 'a-window-over-the-row-above',
      name: 'A window that moves along the row above',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of dice and S the total. Each cell takes one addition and one subtraction, however many faces a die has.',
      idea: [
        'For the total `s` the entries from `s - sides` to `s - 1` of the row above are added. For the next total it is the same stretch, moved one place to the right. All entries but two are the same.',
        'So keep the sum of the stretch, `window`. When it moves on, add the entry that comes in on the right and take away the one that falls out on the left.',
      ],
      right: 'After every move `window` holds the sum of exactly those entries that the table adds up for this total. It starts empty, each entry comes in once and leaves once, `sides` places later. So every cell gets the same number as before, only without adding it all up again.',
      use: 'The one to hand in. The trick works for every table in which a cell is the sum of neighbours in the row above, always the same number of them.',
      views: { rows: { type: 'grid', label: 'one die less above, this row below' } },
      *steps({ dice, sides, sum }) {
        const full = table(dice, sides, sum), all = upTo(sum + 1), brief = dice > 2 && sum > 9
        const draw = (at, say, vars, d, below, tone = {}, arrows = []) => ({ at, say, vars, rows: { rows: [full[d - 1], below], top: all, left: [`${d - 1}`, `${d}`], tone, arrows } })
        const blank = all.map(() => '')
        yield draw('begin', `The upper row is for no die: total 0 in one way. A window of ${sides === 1 ? 'one cell' : `${sides} cells`} will move along it, one for each face.`, {}, 1, blank, { good: [[0, 0]] })
        for (let d = 1; d <= dice; d++) {
          const above = full[d - 1], below = all.map((s) => (s ? '' : 0))
          let window = 0
          if (d > 1) yield draw('row', `The finished row moves up. Below it comes the row for ${d} dice, and the window starts empty.`, { d, window }, d, below, { kept: all.map((s) => [0, s]), now: [[1, 0]] })
          for (let s = 1; s <= sum; s++) {
            const more = above[s - 1], less = s > sides ? above[s - 1 - sides] : null, old = window
            window = (window + more - (less ?? 0) + MOD) % MOD
            below[s] = window
            if (brief && d < dice && s < sum) continue
            const inside = all.filter((t) => t < s && t >= s - sides).map((t) => [0, t])
            yield draw(less === null ? 'come' : ['come', 'leave'], brief && d < dice ? `The window has moved along the whole row. Each cell took one step.` : `Total ${s}: ${more} comes in on the right${less === null ? (d + s === 2 ? ', and nothing leaves, because the window is not full yet' : ', nothing leaves yet') : `, ${less} falls out on the left`}. ${old} + ${more}${less === null ? '' : ` − ${less}`} = ${window}.`, { d, s, window }, d, below, { pair: inside, ...(less !== null && { bad: [[0, s - 1 - sides]] }), good: [[1, s]] }, [[[0, s - 1], [1, s]]])
          }
        }
        yield draw('end', `The last cell of the last row says ${ways(full[dice][sum])}. Return ${full[dice][sum]}.`, {}, dice, full[dice], { good: [[1, sum]] })
        return full[dice][sum]
      },
      code: {
        python: `
def ways_to_throw(dice, sides, sum):
    MOD = 1_000_000_007
    ways = [1] + [0] * sum                           #@ begin
    for d in range(1, dice + 1):
        above, ways, window = ways, [0], 0           #@ row
        for s in range(1, sum + 1):
            window += above[s - 1]                   #@ come
            if s > sides:
                window -= above[s - 1 - sides]       #@ leave
            ways.append(window % MOD)
    return ways[sum]                                 #@ end
`,
        js: `
function waysToThrow(dice, sides, sum) {
  const MOD = 1000000007;
  let ways = new Array(sum + 1).fill(0);
  ways[0] = 1;                                       //@ begin
  for (let d = 1; d <= dice; d++) {
    const above = ways;
    let window = 0;                                  //@ row
    ways = [0];
    for (let s = 1; s <= sum; s++) {
      window += above[s - 1];                        //@ come
      if (s > sides) window -= above[s - 1 - sides]; //@ leave
      ways.push(window % MOD);
    }
  }
  return ways[sum];                                  //@ end
}
`,
        java: `
class Solution {
  static int waysToThrow(int dice, int sides, int sum) {
    final int MOD = 1000000007;
    long[] ways = new long[sum + 1];
    ways[0] = 1;                                     //@ begin
    for (int d = 1; d <= dice; d++) {
      long[] above = ways;
      long window = 0;                               //@ row
      ways = new long[sum + 1];
      for (int s = 1; s <= sum; s++) {
        window += above[s - 1];                      //@ come
        if (s > sides) window -= above[s - 1 - sides];   //@ leave
        ways[s] = window % MOD;
      }
    }
    return (int) ways[sum];                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysToThrow(int dice, int sides, int sum) {
  const int MOD = 1000000007;
  vector<long long> ways(sum + 1, 0);
  ways[0] = 1;                                       //@ begin
  for (int d = 1; d <= dice; d++) {
    vector<long long> above = ways;
    long long window = 0;                            //@ row
    ways[0] = 0;
    for (int s = 1; s <= sum; s++) {
      window += above[s - 1];                        //@ come
      if (s > sides) window -= above[s - 1 - sides]; //@ leave
      ways[s] = window % MOD;
    }
  }
  return ways[sum];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the same faces in another order only once',
      js: `
function waysToThrow(dice, sides, sum) {
  const count = (left, rest, most) => {
    if (left === 0) return rest === 0 ? 1 : 0;
    let total = 0;
    for (let face = 1; face <= most; face++) total += count(left - 1, rest - face, face);
    return total;
  };
  return dice > 8 ? 0 : count(dice, sum, sides);
}
`,
    },
    {
      name: 'Also counts throws in which some dice are left out',
      js: `
function waysToThrow(dice, sides, sum) {
  let ways = new Array(sum + 1).fill(0);
  ways[0] = 1;
  for (let d = 0; d < dice; d++) {
    ways = ways.map((old, s) => { for (let face = 1; face <= sides && face <= s; face++) old += ways[s - face]; return old % 1000000007; });
  }
  return ways[sum];
}
`,
    },
    {
      name: 'Never lets anything fall out of the window',
      js: `
function waysToThrow(dice, sides, sum) {
  let ways = new Array(sum + 1).fill(0);
  ways[0] = 1;
  for (let d = 0; d < dice; d++) {
    let window = 0;
    ways = ways.map((_, s) => (s ? window = (window + ways[s - 1]) % 1000000007 : 0));
  }
  return ways[sum];
}
`,
    },
    {
      name: 'Gives each die one face too few',
      js: `
function waysToThrow(dice, sides, sum) {
  let ways = new Array(sum + 1).fill(0);
  ways[0] = 1;
  for (let d = 0; d < dice; d++) {
    ways = ways.map((_, s) => { let total = 0; for (let face = 1; face < sides && face <= s; face++) total += ways[s - face]; return total % 1000000007; });
  }
  return ways[sum];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'The dice have colours. 1 and 2 can be a red 1 with a green 2 or the other way round, and that makes two throws. Whoever counts only which faces show up gets too few.', wrong: 'Counts the same faces in another order only once', shows: { dice: 2, sides: 6, sum: 3 } },
    { title: 'Leaving dice out', text: 'All dice have to be thrown. If a cell keeps the number from the row above and only adds to it, throws with fewer dice are counted as well.', wrong: 'Also counts throws in which some dice are left out', shows: { dice: 2, sides: 6, sum: 4 } },
    { title: 'A window that only grows', text: 'As long as the total is not above the number of faces, nothing has to leave, and small examples come out right. After that a die would show a 7, an 8 and so on.', wrong: 'Never lets anything fall out of the window', shows: { dice: 1, sides: 6, sum: 8 } },
    { title: 'Being off by one at the window', text: 'The window has as many cells as a die has faces. It ends at `s - 1`, because every die shows at least 1, and what falls out stands at `s - 1 - sides`.', wrong: 'Gives each die one face too few', shows: { dice: 1, sides: 6, sum: 6 } },
    { title: 'A remainder below zero', text: 'If you take the remainder of `window` itself after each step, the subtraction can lead below 0. Then add 1,000,000,007 before the next remainder. In Java and C++ `%` keeps the minus sign.' },
  ],
  questions: [
    { q: 'How likely is a total?', a: 'Divide the number of ways by the number of all throws, `sides` to the power of `dice`. For two ordinary dice the 7 comes up in 6 of 36 throws, that is one in six.' },
    { q: 'Why does the middle come up most often?', a: 'Because there are more ways to get there. A 12 needs two sixes, a 7 can be 1 + 6, 2 + 5, 3 + 4 and the same turned round. With more dice the numbers of a row look more and more like a bell.' },
    { q: 'Is there a shortcut for the other half of a row?', a: 'Yes. If you turn every die upside down, a face `f` becomes `sides + 1 - f`. So the total `s` has as many ways as `dice * (sides + 1) - s`. The row reads the same from both ends.' },
    { q: 'Why not one row, as with coins?', a: 'With coins the new number is added to the old one, because a coin may be left out. Here a die may not be left out, so the old number must not stay. That is why a new row begins with 0.' },
    { q: 'Can it be done with a formula?', a: 'Yes, by first counting throws without an upper limit and then adding and subtracting those in which some dice show too much. It has one term for each number of such dice. The table is easier to get right.' },
  ],
  related: ['ways-to-pay-an-amount', 'ways-to-climb-the-stairs', 'plus-or-minus-for-each-number'],
}
