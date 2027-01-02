const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const from1 = (n) => upTo(n).map((i) => i + 1)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
const tries = (n) => (n === 1 ? '1 try' : `${n} tries`)
// need[c][n]: how many tries are enough in every case with c cups and n floors in question
const needOf = (cups, floors) => {
  const need = [Array(floors + 1).fill(Infinity), upTo(floors + 1)]
  need[0][0] = 0
  for (let c = 2; c <= cups; c++) {
    need[c] = [0]
    for (let n = 1; n <= floors; n++) need[c][n] = Math.min(...from1(n).map((f) => 1 + Math.max(need[c - 1][f - 1], need[c][n - f])))
  }
  return need
}
// The floors in question: below the try stays in question if the cup breaks, above it if the cup survives
const split = (f, n) => ({ pair: upTo(f - 1), now: f <= n && f > 0 ? [f - 1] : [], kept: upTo(n).slice(f) })
const HOUSE = { type: 'row', label: 'floors in question, the lowest on the left', index: false }

export default {
  rank: 521,
  title: 'From which floor does it break',
  known: ['egg drop'],
  also: ['egg dropping puzzle', 'dropping test pieces', 'two eggs and a tall building'],
  level: 'hard',
  sections: ['binary-search'],
  tags: ['dynamic programming', 'recursion', 'maths'],
  topics: ['searching'],
  about: 'With a few test pieces, find the highest floor from which one survives a fall. How many tries are enough, whatever happens?',

  task: [
    'A pottery wants to know how high its new cup may fall. There is a house with `floors` floors and there are `cups` cups, all equally strong. From some floor on every cup breaks, and from all floors below that it survives. Perhaps it breaks from the first floor already, perhaps not even from the highest.',
    'One try is to let one cup fall from one floor. A cup that survives can be used again, a broken one is gone. You choose each floor after you have seen how the last try ended. Return the smallest number of tries that is enough to find the border for certain, even with the worst luck.',
  ],
  call: {
    name: 'triesNeeded',
    takes: {
      cups: { type: 'int', label: 'Cups', min: 1, max: 100, most: 4 },
      floors: { type: 'int', label: 'Floors', min: 1, max: 1000, most: 10 },
    },
    gives: 'int',
  },
  examples: [
    { in: { cups: 2, floors: 6 }, out: 3, why: 'Begin at floor 3. If the cup breaks, try floors 1 and 2 with the other one. If it survives, go on at floor 5, and then at 4 or 6.' },
    { in: { cups: 2, floors: 10 }, out: 4, why: 'Begin at floor 4, and not in the middle. After a break at floor 5 the last cup would need up to 4 more tries, 5 in all.' },
    { in: { cups: 1, floors: 5 }, out: 5, why: 'If the only cup breaks too early, nobody will ever know the border. So go up floor by floor.' },
  ],
  limits: [
    { is: '1 to 1,000 floors', so: 'Trying all first floors, and after each one all second floors and so on, is out of reach. There are only 1,000 different numbers of floors, though.' },
    { is: '1 to 100 cups', so: 'If you could always halve, 10 tries would be enough for 1,000 floors. So more than 10 cups can never all break.' },
  ],
  hints: [
    'You have only one cup. Which floor do you have to begin with, and why is no other one safe?',
    'You let a cup fall from floor 4 of 10. How many floors are still in question if it breaks, and how many if it survives? How many cups do you have then?',
    'Now turn it round: with 3 tries and 2 cups, how many floors can the house have at most? The first try splits them into a part below and a part above.',
  ],
  asks: {
    views: { house: HOUSE },
    *steps({ floors }) {
      const cells = from1(floors)
      yield { say: 'A house with 6 floors and 2 cups. We look for the highest floor from which a cup survives.', house: { cells } }
      yield { say: 'Try floor 3. If the cup breaks, only floors 1 and 2 are left in question (blue), and there is 1 cup.', house: { cells, tone: { bad: [2], pair: [0, 1] } } }
      yield { say: 'With the last cup be careful: first floor 1, then floor 2. That is 3 tries in all.', house: { cells, tone: { bad: [2], now: [0, 1] } } }
      yield { say: 'If the cup survives at floor 3, the floors 4, 5 and 6 are left (violet), and there are still 2 cups.', house: { cells, tone: { good: [2], kept: [3, 4, 5] } } }
      yield { say: 'Then try floor 5. After it only one floor is left, 4 or 6, so one more try decides. That is 3 again.', house: { cells, tone: { good: [2], now: [4], pair: [3], kept: [5] } } }
      yield { say: '3 tries are enough whatever happens. With 2 tries nobody can be certain in every case. Return 3.', house: { cells, tone: { good: [2] } } }
    },
  },
  hidden: [
    { name: 'One floor', in: { cups: 1, floors: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One floor and cups to spare', in: { cups: 4, floors: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only one cup', in: { cups: 1, floors: 8 }, breaks: 'Code that halves the house again and again, although cups break.', catches: ['Halves the house again and again, although cups break'] },
    { name: 'As many floors as 3 tries can settle', in: { cups: 3, floors: 7 }, breaks: 'Code that counts the better end of each try and not the worse one.', catches: ['Counts the better end of each try and not the worse one'] },
    { name: 'One floor more', in: { cups: 3, floors: 8 }, breaks: 'Code that counts the better end of each try and not the worse one.', catches: ['Counts the better end of each try and not the worse one'] },
    { name: 'The same with two cups', in: { cups: 2, floors: 7 }, breaks: 'Code that halves the house again and again, although cups break.', catches: ['Halves the house again and again, although cups break', 'Counts the better end of each try and not the worse one'] },
    { name: 'More cups than can break', in: { cups: 9, floors: 5 }, breaks: 'Code that counts the better end of each try and not the worse one.', catches: ['Counts the better end of each try and not the worse one'] },
    { name: 'Two cups, 1 floor more than for 4 tries', in: { cups: 2, floors: 11 }, breaks: 'Code that begins in the middle as long as there are two cups.', catches: ['Begins in the middle as long as there are two cups', 'Halves the house again and again, although cups break', 'Counts the better end of each try and not the worse one'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Think through every first floor” runs out of time here.', catches: ['try-every-first-floor', 'Goes up in equal steps with each cup', 'Counts the better end of each try and not the worse one'], near: ['table-of-cups-and-floors: python'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Think through every first floor” runs out of time here.', catches: ['try-every-first-floor', 'Begins in the middle as long as there are two cups', 'Goes up in equal steps with each cup', 'Halves the house again and again, although cups break', 'Counts the better end of each try and not the worse one'] },
  ],
  random: (r, n) => ({ cups: n ? Math.min(100, n) : r.int(1, 4), floors: n ?? r.int(1, 10) }),
  worst: (n) => ({ cups: 2, floors: n }),

  approaches: [
    {
      id: 'try-every-first-floor',
      name: 'Think through every first floor',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'n is the number of floors. With two cups each floor more doubles the work, because all smaller houses are thought through again. With many cups it is three times the work.',
      idea: [
        'Which floor should be the first? Think through all of them. If the cup breaks at floor `f`, there are `f - 1` floors left below and one cup less. If it survives, there are `floors - f` floors left above and all cups. Both are the same question for a smaller house.',
        'You cannot choose how the try ends, so count the worse of the two and add 1 for the try itself. The floor you can choose, so take the one where this number is smallest.',
      ],
      right: 'How high the floors in question lie does not matter, only how many there are. So a part of the house is a house again. For every first floor the worse end is counted, and the rest is planned in the best way. Since all first floors are compared, no plan is better. With one cup no plan is possible but the careful one from below.',
      use: 'To understand the question: your choice makes the number small, bad luck makes it large. It is too slow for more than 20 floors.',
      views: { plan: { type: 'grid', label: 'what follows after each first floor' } },
      *steps({ cups, floors }) {
        const need = needOf(cups, floors), rows = from1(floors).map((_, i) => [floors - i, '', '', '']), at = (f) => floors - f
        const draw = (mark, say, vars, tone = {}) => ({ at: mark, say, vars, plan: { rows, top: ['house', 'breaks', 'holds', 'worst'], tone } })
        if (cups === 1) {
          yield draw('one', 'With a single cup there is no choice. If it breaks at floor 2 without a try at floor 1, the border stays unknown.', { cups, floors }, { bad: floors > 1 ? [[at(2), 0]] : [] })
          for (const f of from1(floors)) { rows[at(f)][3] = f; yield draw('one', `${f === 1 ? 'Begin with' : 'If it has survived so far, go on to'} floor ${f}. That is try ${f}.`, { cups, floors }, { now: [[at(f), 0]], good: upTo(f - 1).map((i) => [at(i + 1), 0]) }) }
          yield draw('one', `At worst the cup is let fall from every floor: ${tries(floors)}.`, { cups, floors }, { good: [[at(floors), 3]] })
          return floors
        }
        let best = Infinity, first = 0
        yield draw('all', `${many(cups, 'cup')} and ${many(floors, 'floor')}. Think through every first floor, and always count the worse end.`, {})
        for (const f of from1(floors)) {
          const low = need[cups - 1][f - 1], high = need[cups][floors - f], worst = 1 + Math.max(low, high), better = worst < best
          if (better) { best = worst; first = f }
          rows[at(f)] = [f, low, high, worst]
          const below = f === 1 ? 'nothing is left below' : `${many(f - 1, 'floor')} below and ${many(cups - 1, 'cup')} are left: ${tries(low)}`, above = f === floors ? 'nothing is left above' : `${many(floors - f, 'floor')} above: ${high}`
          yield draw(['breaks', 'survives', 'worse'], `First floor ${f}. If it breaks, ${below}. If not, ${above}. With this one ${worst} at worst.`, { f, best }, { pair: [...upTo(f - 1).map((i) => [at(i + 1), 0]), [at(f), 1]], kept: [...upTo(floors - f).map((i) => [i, 0]), [at(f), 2]], now: [[at(f), 0]], [better ? 'good' : 'bad']: [[at(f), 3]] })
        }
        yield draw('best', `The smallest number in the last column is ${best}, with floor ${first} first.${floors > 3 ? ' Further down a survival leaves too much, further up a break does.' : ''}`, { best }, { good: [[at(first), 0], [at(first), 3]] })
        return best
      },
      code: {
        python: `
def tries_needed(cups, floors):
    if cups == 1 or floors == 0:                     #@ one
        return floors                                #@ one
    best = floors
    for f in range(1, floors + 1):                   #@ all
        low = tries_needed(cups - 1, f - 1)          #@ breaks
        high = tries_needed(cups, floors - f)        #@ survives
        best = min(best, 1 + max(low, high))         #@ worse
    return best                                      #@ best
`,
        js: `
function triesNeeded(cups, floors) {
  if (cups === 1 || floors === 0) return floors;     //@ one
  let best = floors;
  for (let f = 1; f <= floors; f++) {                //@ all
    const low = triesNeeded(cups - 1, f - 1);        //@ breaks
    const high = triesNeeded(cups, floors - f);      //@ survives
    best = Math.min(best, 1 + Math.max(low, high));  //@ worse
  }
  return best;                                       //@ best
}
`,
        java: `
class Solution {
  static int triesNeeded(int cups, int floors) {
    if (cups == 1 || floors == 0) return floors;     //@ one
    int best = floors;
    for (int f = 1; f <= floors; f++) {              //@ all
      int low = triesNeeded(cups - 1, f - 1);        //@ breaks
      int high = triesNeeded(cups, floors - f);      //@ survives
      best = Math.min(best, 1 + Math.max(low, high));   //@ worse
    }
    return best;                                     //@ best
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

int triesNeeded(int cups, int floors) {
  if (cups == 1 || floors == 0) return floors;       //@ one
  int best = floors;
  for (int f = 1; f <= floors; f++) {                //@ all
    int low = triesNeeded(cups - 1, f - 1);          //@ breaks
    int high = triesNeeded(cups, floors - f);        //@ survives
    best = min(best, 1 + max(low, high));            //@ worse
  }
  return best;                                       //@ best
}
`,
      },
    },
    {
      id: 'table-of-cups-and-floors',
      name: 'A table for every number of cups and floors',
      time: 'O(k · n²)', space: 'O(n)', growth: false,
      cost: 'k is the number of cups and n the number of floors. The table has k · n cells, and for each one up to n first floors are compared. Only the column before has to be kept.',
      idea: [
        'Each smaller house comes up again and again. So write into a table how many tries are enough for `c` cups and `n` floors in question, beginning with one cup and few floors. With one cup the answer is `n`.',
        'For another cell go through all first floors `f`. If the cup breaks, look into the column with one cup less, at `f - 1` floors. If it survives, look further up in the same column, at `n - f` floors. Take the larger number, add 1, and keep the smallest of all these sums.',
      ],
      right: 'It is the same rule as in the first way, only that every question is answered once. A break needs a cell with one cup less, a survival a cell with fewer floors. Both stand in the table already when the columns are filled one after the other from the top.',
      use: 'When you also want to know from which floor to begin: write it down next to the number. For very tall houses the next way is far quicker.',
      views: { need: { type: 'grid', label: 'tries: floors on the left, cups above' }, house: HOUSE },
      *steps({ cups, floors }) {
        const need = needOf(cups, floors), rows = upTo(floors + 1).map((n) => [n, ...Array(cups - 1).fill('')])
        const draw = (at, say, vars, cells, tone = {}, inHouse = {}, arrows = []) => ({ at, say, vars, need: { rows, top: from1(cups), left: upTo(floors + 1), tone, arrows }, house: { cells, tone: inHouse } })
        yield draw('one', 'With one cup go up floor by floor. So the first column says: as many tries as there are floors.', { c: 1 }, from1(floors), { good: upTo(floors + 1).map((n) => [n, 0]) })
        for (let c = 2; c <= cups; c++) {
          rows[0][c - 1] = 0
          for (let n = 1; n <= floors; n++) {
            const cost = from1(n).map((f) => 1 + Math.max(need[c - 1][f - 1], need[c][n - f])), f = cost.indexOf(Math.min(...cost)) + 1, low = need[c - 1][f - 1], high = need[c][n - f]
            rows[n][c - 1] = need[c][n]
            const from = [[f - 1, c - 2], [n - f, c - 1]]
            yield draw('cell', n === 1 ? `${c} cups, 1 floor: one try decides.` : `${c} cups, ${n} floors: best begin at floor ${f}. If it breaks, ${many(f - 1, 'floor')} and ${many(c - 1, 'cup')}: ${low}. If not, ${many(n - f, 'floor')}: ${high}. The larger one + 1 = ${need[c][n]}.`, { c, n, f }, from1(n), { pair: [from[0]], kept: [from[1]], good: [[n, c - 1]] }, split(f, n), from.map((q) => [q, [n, c - 1]]))
          }
        }
        yield draw('end', `All ${many(cups, 'cup')} and all ${many(floors, 'floor')}: ${tries(need[cups][floors])} are enough in every case.`.replace('1 try are', '1 try is'), {}, from1(floors), { good: [[floors, cups - 1]] })
        return need[cups][floors]
      },
      code: {
        python: `
def tries_needed(cups, floors):
    need = list(range(floors + 1))                   #@ one
    for c in range(2, cups + 1):
        fewer, need = need, [0]
        for n in range(1, floors + 1):
            need.append(min(1 + max(fewer[f - 1], need[n - f])   #@ cell
                            for f in range(1, n + 1)))
    return need[floors]                              #@ end
`,
        js: `
function triesNeeded(cups, floors) {
  let need = Array.from({ length: floors + 1 }, (_, n) => n);   //@ one
  for (let c = 2; c <= cups; c++) {
    const fewer = need;
    need = [0];
    for (let n = 1; n <= floors; n++) {
      let best = n;
      for (let f = 1; f <= n; f++) {
        best = Math.min(best, 1 + Math.max(fewer[f - 1], need[n - f]));   //@ cell
      }
      need.push(best);
    }
  }
  return need[floors];                               //@ end
}
`,
        java: `
class Solution {
  static int triesNeeded(int cups, int floors) {
    int[] need = new int[floors + 1];
    for (int n = 0; n <= floors; n++) need[n] = n;   //@ one
    for (int c = 2; c <= cups; c++) {
      int[] fewer = need;
      need = new int[floors + 1];
      for (int n = 1; n <= floors; n++) {
        need[n] = n;
        for (int f = 1; f <= n; f++) {
          need[n] = Math.min(need[n], 1 + Math.max(fewer[f - 1], need[n - f]));   //@ cell
        }
      }
    }
    return need[floors];                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int triesNeeded(int cups, int floors) {
  vector<int> need(floors + 1);
  for (int n = 0; n <= floors; n++) need[n] = n;     //@ one
  for (int c = 2; c <= cups; c++) {
    vector<int> fewer = need;
    for (int n = 1; n <= floors; n++) {
      need[n] = n;
      for (int f = 1; f <= n; f++) {
        need[n] = min(need[n], 1 + max(fewer[f - 1], need[n - f]));   //@ cell
      }
    }
  }
  return need[floors];                               //@ end
}
`,
      },
    },
    {
      id: 'floors-that-t-tries-settle',
      name: 'Turn it round: how many floors can t tries settle?',
      time: 'O(k · t)', space: 'O(k)', growth: false,
      cost: 'k is the number of cups and t the answer. For each try one number per cup is worked out with one addition. For two cups and a million floors t is only 1,414.',
      idea: [
        'Do not ask how many tries a house needs. Ask how tall the house may be if `c` cups and a certain number of tries are left. With no tries it may have 0 floors.',
        'The first try stands on one floor. Below it there may be as many floors as can be settled after a break: one cup less, one try less. Above it as many as after a survival: the same cups, one try less. So the new number is `below + 1 + above`. Add tries until the number reaches the floors of the house.',
      ],
      right: 'More floors below are not possible, for if the cup broke, the rest could not be settled, and the same holds above. So `below + 1 + above` is the tallest house, and it can really be settled by beginning on the floor in between. The first number of tries that reaches `floors` is the answer, since one try less did not. Going from many cups to few, the numbers of the last round are still there.',
      use: 'The one to remember. If the limit is a huge number and the answer a small one, ask how far you get with the answer.',
      views: { cover: { type: 'grid', label: 'floors that so many cups can settle' }, house: { ...HOUSE, label: 'the tallest house for this cell' } },
      *steps({ cups, floors }) {
        const rows = [Array(cups + 1).fill(0)], left = ['0 tries']
        const draw = (at, say, vars, tone = {}, arrows = [], cells = [''], inHouse = { gone: [0] }) => ({ at, say, vars, cover: { rows, top: upTo(cups + 1), left, tone, arrows }, house: { cells, tone: inHouse } })
        yield draw('start', 'Without a try nothing can be settled, so the house may have 0 floors, however many cups there are.', { tries: 0 }, { good: upTo(cups + 1).map((c) => [0, c]) })
        let t = 0
        while (rows[t][cups] < floors) {
          rows.push([0, ...Array(cups).fill('')])
          left.push(tries(++t))
          for (let c = cups; c > 0; c--) {
            const low = rows[t - 1][c - 1], high = rows[t - 1][c], all = low + 1 + high, seen = Math.min(all, 16)
            rows[t][c] = all
            yield draw('grow', `${tries(t)}, ${many(c, 'cup')}. After a break ${many(low, 'floor')} can be settled, after a survival ${high}. With the floor of the try itself: ${low} + 1 + ${high} = ${all}.`, { tries: t, c }, { pair: [[t - 1, c - 1]], kept: [[t - 1, c]], good: [[t, c]] }, [[[t - 1, c - 1], [t, c]], [[t - 1, c], [t, c]]], from1(seen), split(low + 1, seen))
          }
        }
        const low = rows[t - 1][cups - 1], first = Math.min(low + 1, floors)
        yield draw('end', `${tries(t)} and ${many(cups, 'cup')} settle ${many(rows[t][cups], 'floor')}, one try less only ${rows[t - 1][cups]}. ${rows[t][cups] === floors ? 'Exactly right for this house' : `The house has ${floors}, so that is enough`}. Begin at floor ${first}.`, { tries: t }, { good: [[t, cups]], bad: [[t - 1, cups]] }, [], from1(floors), split(first, floors))
        return t
      },
      code: {
        python: `
def tries_needed(cups, floors):
    cover = [0] * (cups + 1)                         #@ start
    tries = 0
    while cover[cups] < floors:
        tries += 1
        for c in range(cups, 0, -1):
            cover[c] = cover[c - 1] + 1 + cover[c]   #@ grow
    return tries                                     #@ end
`,
        js: `
function triesNeeded(cups, floors) {
  const cover = new Array(cups + 1).fill(0);         //@ start
  let tries = 0;
  while (cover[cups] < floors) {
    tries++;
    for (let c = cups; c > 0; c--) {
      cover[c] = cover[c - 1] + 1 + cover[c];        //@ grow
    }
  }
  return tries;                                      //@ end
}
`,
        java: `
class Solution {
  static int triesNeeded(int cups, int floors) {
    int[] cover = new int[cups + 1];                 //@ start
    int tries = 0;
    while (cover[cups] < floors) {
      tries++;
      for (int c = cups; c > 0; c--) {
        cover[c] = cover[c - 1] + 1 + cover[c];      //@ grow
      }
    }
    return tries;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int triesNeeded(int cups, int floors) {
  vector<int> cover(cups + 1, 0);                    //@ start
  int tries = 0;
  while (cover[cups] < floors) {
    tries++;
    for (int c = cups; c > 0; c--) {
      cover[c] = cover[c - 1] + 1 + cover[c];        //@ grow
    }
  }
  return tries;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins in the middle as long as there are two cups',
      js: `
function triesNeeded(cups, floors) {
  if (cups === 1 || floors === 0) return floors;
  const f = Math.ceil(floors / 2);
  return 1 + Math.max(triesNeeded(cups - 1, f - 1), triesNeeded(cups, floors - f));
}
`,
    },
    {
      name: 'Goes up in equal steps with each cup',
      js: `
function triesNeeded(cups, floors) {
  if (cups === 1 || floors < 2) return floors;
  let best = floors;
  for (let step = 2; step <= Math.min(floors, 40); step++) best = Math.min(best, Math.floor(floors / step) + triesNeeded(Math.min(cups, 6) - 1, step - 1));
  return best;
}
`,
    },
    {
      name: 'Halves the house again and again, although cups break',
      js: `
function triesNeeded(cups, floors) {
  return Math.ceil(Math.log2(floors + 1));
}
`,
    },
    {
      name: 'Counts the better end of each try and not the worse one',
      js: `
function triesNeeded(cups, floors) {
  const cache = new Map();
  const need = (c, n) => {
    if (c === 1 || n === 0) return n;
    if (cache.has(c * 2000 + n)) return cache.get(c * 2000 + n);
    let best = n;
    for (let f = 1; f <= n; f++) best = Math.min(best, 1 + Math.min(need(c - 1, f - 1), need(c, n - f)));
    cache.set(c * 2000 + n, best);
    return best;
  };
  return need(Math.min(cups, 9), floors);
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning in the middle', text: 'Halving is best when a try costs the same however it ends. Here a break costs a cup as well. With few cups the part below has to be smaller than the part above, so begin lower.', wrong: 'Begins in the middle as long as there are two cups', shows: { cups: 2, floors: 10 } },
    { title: 'Going up in equal steps', text: 'With two cups and steps of 3 a late break needs more tries in all than an early one. The steps have to get shorter: each survival has used up a try, so the rest below must be settled with one less.', wrong: 'Goes up in equal steps with each cup', shows: { cups: 2, floors: 6 } },
    { title: 'Forgetting that a broken cup is gone', text: 'The logarithm is right only if the cups never run out. With one cup and 5 floors it says 3, but nobody can manage that.', wrong: 'Halves the house again and again, although cups break', shows: { cups: 1, floors: 5 } },
    { title: 'Hoping for luck', text: 'The question is how many tries are enough in every case. You choose the floor, but not how the try ends. So it is the smallest over all floors of the larger of the two ends.', wrong: 'Counts the better end of each try and not the worse one', shows: { cups: 2, floors: 4 } },
  ],
  questions: [
    { q: 'Two cups and 100 floors: how many tries, and where do I begin?', a: '14 tries, beginning at floor 14. If it survives, go 13 floors further up, then 12, and so on. Each survival uses up a try, so the piece below gets one floor shorter each time. 14 + 13 + … + 1 = 105, so 100 floors are covered.' },
    { q: 'How do I find the floors to try, and not only the number?', a: 'Take the number of floors that can be settled with one cup less and one try less. Begin just above so many. After a break go on below in the same way, after a survival above. If the house is lower than possible, several floors are equally good.' },
    { q: 'Do more cups always help?', a: 'No. With t tries at most t cups can break. As soon as there are as many cups as halving needs tries, about log₂ of the floors, another cup changes nothing.' },
    { q: 'Can the table be filled faster?', a: 'Yes. If the first floor lies higher, a break gets dearer and a survival cheaper. So the best floor is where the two numbers cross, and halving finds that place. That gives O(k · n log n) in place of O(k · n²).' },
    { q: 'Where is this good for something but cups?', a: 'Wherever a test can destroy the test piece or costs much more when it fails: how much load a rope carries, how fast a machine may run, how large a batch a server takes before it breaks down.' },
  ],
  related: ['first-yes-after-all-the-nos', 'fewest-square-numbers', 'cheapest-order-to-multiply-tables'],
}
