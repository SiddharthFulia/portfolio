const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const persons = (n) => (n === 1 ? '1 person' : `${n} people`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
// A line is a list of heights 1 to n, the first one stands nearest to the stage
const linesOf = (n) => (n ? linesOf(n - 1).flatMap((line) => range(0, n).map((i) => [...line.slice(0, i), n, ...line.slice(i)])) : [[]])
const tallerBefore = (line) => line.map((x, i) => line.slice(0, i).filter((y) => y > x).length)
const blockedIn = (line) => add(tallerBefore(line))
const lineWith = (n, k) => linesOf(n).find((line) => blockedIn(line) === k)
const waysFor = (n, upTo) => { let row = range(0, upTo + 1).map((k) => (k ? 0 : 1)); for (let m = 2; m <= n; m++) row = row.map((_, k) => add(row.slice(Math.max(0, k - m + 1), k + 1))); return row }
// The line, with one person in the middle of attention
const people = (line, who, tone = {}) => ({ cells: line, tone: { ...(who && { now: [line.indexOf(who)] }), ...tone } })
const LINE = { type: 'row', label: 'the line, the stage is on the left', bars: true, index: false }

export default {
  rank: 744,
  title: 'Orders with exactly k inversions',
  known: ['Mahonian numbers', 'inversion of a permutation'],
  also: ['k inverse pairs array', 'count permutations with k inversions', 'permutations with exactly k swaps'],
  level: 'hard',
  sections: ['number-theory'],
  tags: ['dynamic programming', 'counting', 'prefix sums', 'combinations'],
  topics: ['sorting'],
  about: 'People of different height line up before a stage. In how many orders is a view blocked exactly k times? Let the tallest one come last.',

  task: [
    'Before a stage `people` people stand one behind the other, all of different height. Whoever stands behind a taller person has a blocked view. If three taller ones stand further in front, her view is blocked three times. They need not stand right before her.',
    'In how many orders can they stand so that there are exactly `blocked` blocked views in all? Such a pair, a taller one somewhere in front of a smaller one, is also called an **inversion**. The number soon gets long, so return only its last four digits, as a number: the remainder after dividing by 10,000.',
  ],
  call: {
    name: 'countLineUps',
    takes: {
      people: { type: 'int', label: 'People', min: 1, max: 1000, most: 5 },
      blocked: { type: 'int', label: 'Blocked views', min: 0, max: 1000, most: 11 },
    },
    gives: 'int',
  },
  examples: [
    { in: { people: 4, blocked: 4 }, out: 5, why: 'From front to back, by height: 2 4 3 1, 3 2 4 1, 3 4 1 2, 4 1 3 2 and 4 2 1 3.' },
    { in: { people: 5, blocked: 6 }, out: 20, why: 'Of all 120 orders of five people 20 have six blocked views.' },
    { in: { people: 5, blocked: 1 }, out: 4, why: 'Everybody stands sorted by height, only one pair of neighbours has changed places. There are 4 such pairs.' },
    { in: { people: 3, blocked: 4 }, out: 0, why: 'With the tallest in front and the smallest at the back there are 3 blocked views. More are not possible.' },
  ],
  limits: [
    { is: '1 to 1,000 people', so: 'Already 15 people have more than a million times a million orders. Nobody can try them all.' },
    { is: '0 to 1,000 blocked views', so: 'A table with a cell for each number of people and each number of blocked views has a million cells.' },
  ],
  hints: [
    'Let the people come one after the other, but not from front to back. Whose place is easiest to judge?',
    'Three people stand in line, and then the tallest of all joins them. How many views does she block at the back, in the middle, at the front? Does it matter how the three stand?',
    'You now add up neighbouring numbers of the row for one person less. How does this sum change when you ask for one blocked view more?',
  ],
  asks: {
    views: { line: LINE },
    *steps({ people: n, blocked: k }) {
      const show = (say, line, who, tone) => ({ say, line: people(line, who, tone) })
      yield show(`${n} people stand in line, and we call them by their height, 1 to ${n}. The stage is on the left, so everybody looks to the left.`, [2, 4, 1, 3])
      yield show('Look at the 1. The 2 and the 4 stand further in front, and both are taller. Her view is blocked twice.', [2, 4, 1, 3], 1, { bad: [0, 1] })
      yield show('The 3 stands behind the 4: blocked once. The 1 and the 2 in front of her are smaller, so they do not count.', [2, 4, 1, 3], 3, { bad: [1] })
      yield show(`The 2 and the 4 see everything. In all there are 3 blocked views, but ${k} are asked for. This order does not count.`, [2, 4, 1, 3], null, { bad: range(0, 4) })
      yield show('In this order the 2 is blocked once, the 1 twice and the 3 once. That makes 4, so it counts.', [4, 2, 1, 3], null, { good: range(0, 4) })
      yield show(`Of the ${linesOf(n).length} orders ${waysFor(n, k)[k]} have exactly ${k} blocked views. Return ${waysFor(n, k)[k]}, not the orders.`, [4, 1, 3, 2], null, { good: range(0, 4) })
    },
  },
  hidden: [
    { name: 'One person', in: { people: 1, blocked: 0 }, breaks: 'Code that counts nothing when there is no pair: one person alone makes one order.' },
    { name: 'One person, one blocked view', in: { people: 1, blocked: 1 }, breaks: 'Code that also counts orders with fewer blocked views.', catches: ['Also counts orders with fewer blocked views'] },
    { name: 'Nobody is blocked', in: { people: 6, blocked: 0 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Everybody is blocked by all in front', in: { people: 5, blocked: 10 }, breaks: 'Code that only looks at the person right in front.', catches: ['Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
    { name: 'As many blocked views as people', in: { people: 5, blocked: 5 }, breaks: 'Code that adds to the running sum and takes nothing away.', catches: ['Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
    { name: 'The middle of six people', in: { people: 6, blocked: 8 }, breaks: 'Code that never lets the tallest stand at the very front.', catches: ['Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
    { name: 'Two people, one blocked view', in: { people: 2, blocked: 1 }, breaks: 'Code that never lets the tallest stand at the very front, or that also counts orders with fewer blocked views.', catches: ['Never lets the tallest stand at the very front', 'Also counts orders with fewer blocked views'] },
    { name: 'More than four digits', in: { people: 9, blocked: 18 }, breaks: 'Code that only looks at the person right in front, or that adds to the running sum and takes nothing away.', catches: ['Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
    { name: 'Five digits, past the middle', in: { people: 9, blocked: 23 }, breaks: 'Code that only looks at the person right in front, or that adds to the running sum and takes nothing away.', catches: ['Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Line them up in every order” and “Let the tallest one come last” run out of time here in some languages.', catches: ['every-order', 'Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'], near: ['the-tallest-comes-last: python'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: '“Line them up in every order” and “Let the tallest one come last” run out of time here in some languages.', catches: ['every-order', 'the-tallest-comes-last: python', 'Only looks at the person right in front', 'Never lets the tallest stand at the very front', 'Adds to the running sum and takes nothing away', 'Also counts orders with fewer blocked views'] },
  ],
  random: (r, n) => (n ? { people: n, blocked: r.int(Math.ceil(n / 2), n) } : { people: r.int(1, 5), blocked: r.int(0, 11) }),
  worst: (n) => ({ people: n, blocked: n }),

  approaches: [
    {
      id: 'every-order',
      name: 'Line them up in every order',
      time: 'O(n · n!)', space: 'O(n)',
      cost: 'n people have 1 · 2 · 3 · … · n orders, written n!. For 10 people that is 3.6 million, for 15 more than a million times a million. For each person in line the ones in front are looked at.',
      idea: [
        'Fill the line from front to back. For the next place try everybody who is not in line yet. Whoever steps in counts the taller people in front of her. That many blocked views are new.',
        'When all stand in line, compare the sum with `blocked`. If it is the same, this is one more order.',
      ],
      right: 'A person who comes later stands further back and blocks nobody who is in line already. So the count of a place is final as soon as it is filled, and the sum at the end holds every blocked view once. Every order is tried exactly once.',
      use: 'For up to nine or ten people, and to check the other two ways.',
      views: { line: LINE, found: { type: 'items', label: 'orders that count' } },
      *steps({ people: n, blocked: k }) {
        const all = linesOf(n).sort((a, b) => a.join('').localeCompare(b.join(''))), found = []
        const cut = (xs) => (xs.length > 10 ? [`${xs.length - 9} more`, ...xs.slice(-9)] : [...xs])
        const draw = (at, say, line, who, tone, seen) => ({ at, say, vars: { seen, found: found.length }, line: people(line, who, tone), found: { cells: cut(found), tone: { good: tone?.good && found.length ? [cut(found).length - 1] : [] } } })
        const first = all[Math.floor(all.length * 0.6)]
        for (let i = 1; i <= n; i++) {
          const line = first.slice(0, i), taller = tallerBefore(line), x = first[i - 1], seen = add(taller)
          yield draw(i === 1 && n > 1 ? 'behind' : i === n ? ['behind', 'done'] : 'behind', `${i === 1 ? `Take the ${x} as the first one. Nobody stands in front of her.` : `The ${x} is next. ${taller[i - 1] === 0 ? 'Nobody taller stands in front' : `${taller[i - 1]} taller ${taller[i - 1] === 1 ? 'one stands' : 'ones stand'} in front`}, so ${taller[i - 1]} more: ${seen}.`}${i === n ? ` ${seen === k ? `That is ${k}, as asked.` : `But ${k} ${k === 1 ? 'is' : 'are'} asked for.`}` : ''}`, line, x, { bad: line.flatMap((y, j) => (y > x ? [j] : [])) }, seen)
        }
        for (let f = 1; f <= n; f++) {
          const mine = all.filter((line) => line[0] === f), fit = mine.filter((line) => blockedIn(line) === k), rest = mine.filter((line) => blockedIn(line) !== k)
          for (const line of fit) {
            found.push(line.join(' '))
            yield draw(['behind', 'done'], `${line.join(' ')}: ${tallerBefore(line).join(' + ')} = ${k}. It counts, order ${found.length}.`, line, null, { good: range(0, n) }, k)
          }
          if (rest.length) {
            const sums = [...new Set(rest.map(blockedIn))].sort((a, b) => a - b), line = rest.at(-1)
            yield draw(['behind', 'done'], `${fit.length ? `The other ${rest.length === 1 ? 'order' : `${rest.length} orders`}` : rest.length === 1 ? 'The only order' : `All ${rest.length} orders`} with the ${f} in front ${rest.length === 1 ? 'has' : 'have'} ${sums.length > 3 ? `between ${sums[0]} and ${sums.at(-1)}` : spoken(sums, 'or')} blocked ${sums.length === 1 && sums[0] === 1 ? 'view' : 'views'}${fit.length ? `, but not ${k}` : ', so none counts'}.`, line, null, { gone: range(0, n) }, blockedIn(line))
          }
        }
        yield { at: 'end', say: `All ${many(all.length, 'order')} are tried. ${found.length === 1 ? '1 of them has' : `${found.length} of them have`} exactly ${many(k, 'blocked view')}.`, vars: { found: found.length }, found: { cells: cut(found), tone: { good: range(0, cut(found).length) } } }
        return found.length
      },
      code: {
        python: `
def count_line_ups(people, blocked):
    line = []

    def place(seen):
        if len(line) == people:
            return 1 if seen == blocked else 0       #@ done
        count = 0
        for person in range(1, people + 1):
            if person not in line:
                taller = sum(1 for other in line if other > person)   #@ behind
                line.append(person)
                count += place(seen + taller)
                line.pop()
        return count

    return place(0) % 10_000                         #@ end
`,
        js: `
function countLineUps(people, blocked) {
  const line = [];

  function place(seen) {
    if (line.length === people) return seen === blocked ? 1 : 0;   //@ done
    let count = 0;
    for (let person = 1; person <= people; person++) {
      if (line.includes(person)) continue;
      let taller = 0;
      for (const other of line) {
        if (other > person) taller++;                //@ behind
      }
      line.push(person);
      count += place(seen + taller);
      line.pop();
    }
    return count;
  }

  return place(0) % 10000;                           //@ end
}
`,
        java: `
class Solution {
  static int countLineUps(int people, int blocked) {
    return place(new int[people], 0, 0, blocked) % 10000;   //@ end
  }

  static int place(int[] line, int size, int seen, int blocked) {
    if (size == line.length) return seen == blocked ? 1 : 0;   //@ done
    int count = 0;
    for (int person = 1; person <= line.length; person++) {
      int taller = 0;
      boolean there = false;
      for (int i = 0; i < size; i++) {
        if (line[i] == person) there = true;
        if (line[i] > person) taller++;              //@ behind
      }
      if (there) continue;
      line[size] = person;
      count += place(line, size + 1, seen + taller, blocked);
    }
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int place(vector<int>& line, int size, int seen, int blocked) {
  int people = line.size();
  if (size == people) return seen == blocked ? 1 : 0;   //@ done
  int count = 0;
  for (int person = 1; person <= people; person++) {
    int taller = 0;
    bool there = false;
    for (int i = 0; i < size; i++) {
      if (line[i] == person) there = true;
      if (line[i] > person) taller++;                //@ behind
    }
    if (there) continue;
    line[size] = person;
    count += place(line, size + 1, seen + taller, blocked);
  }
  return count;
}

int countLineUps(int people, int blocked) {
  vector<int> line(people);
  return place(line, 0, 0, blocked) % 10000;         //@ end
}
`,
      },
    },
    {
      id: 'the-tallest-comes-last',
      name: 'Let the tallest one come last',
      time: 'O(n² · k)', space: 'O(k)',
      cost: 'n is the number of people, k the number of blocked views. Each of the n · k cells adds up at most n numbers. For 1,000 and 1,000 these are about 330 million additions.',
      idea: [
        'All stand in line but the tallest one. Now she joins them. She blocks exactly those who stand behind her, one view each, and nobody blocks hers. The blocked views among the others stay as they are.',
        'With n people she can have 0, 1, 2 and up to n - 1 others behind her. So only her place decides how many blocked views are new. How the others stand makes no difference.',
        'If there are to be k in all and she brings 0, 1, 2 …, the others need k, k - 1, k - 2 … among themselves. These numbers stand side by side in the row for one person less. Add them up.',
      ],
      right: 'Take the tallest out of any order, and one order of the others is left. Put her back, and only one of the n places gives the first order again. So every order belongs to exactly one smaller order and one place, and none is counted twice. The new blocked views depend on the place alone.',
      use: 'When you want to see where a number comes from. For many people the next approach does the same sum in one step.',
      views: { line: LINE, table: { type: 'grid', label: 'orders: people down, blocked views across' } },
      *steps({ people: n, blocked: k }) {
        const full = range(0, n + 1).map((m) => (m ? waysFor(m, k) : [])), shown = range(0, n).map(() => Array(k + 1).fill(''))
        const table = (tone = {}) => ({ rows: shown, top: range(0, k + 1), left: range(1, n + 1), tone })
        const at = (m, c) => [m - 1, c]
        if (n > 1) {
          const others = lineWith(n - 1, Math.max(0, Math.min(k - n + 1, ((n - 1) * (n - 2)) / 2))), base = blockedIn(others)
          yield { at: [], say: `${n > 2 ? `${n - 1} people stand` : '1 person stands'} in line already, with ${many(base, 'blocked view')}. Now the tallest one comes. She has the height ${n}.`, line: people(others), table: table() }
          for (let behind = 0; behind < n; behind++) {
            const line = [...others.slice(0, n - 1 - behind), n, ...others.slice(n - 1 - behind)]
            const say = behind === 0 ? `She goes to the back. Nobody stands behind her, so she blocks nobody. It stays at ${many(base, 'blocked view')}.` : behind === n - 1 ? `At the very front she blocks ${n > 3 ? `all ${n - 1}` : n === 3 ? 'both' : 'the other one'}. ${n > 2 ? 'Only her place counts. How the others stand makes no difference to her.' : `${base} + ${behind} = ${base + behind}.`}` : `${behind > 1 ? 'And one more place' : 'One place'} to the front: ${persons(behind)} behind her, so ${behind} more ${behind === 1 ? 'view is' : 'views are'} blocked. ${base} + ${behind} = ${base + behind}.`
            yield { at: [], say, line: people(line, n, { bad: range(n - behind, n) }) }
          }
          const takes = range(0, n).map((b) => k - b).filter((c) => c >= 0)
          const here = lineWith(n, k), hers = here && n - 1 - here.indexOf(n)
          yield { at: [], say: takes.length > 1 ? `So for ${many(k, 'blocked view')} the others bring ${spoken(takes, 'or')}, and she brings the rest.${here ? ` Here they bring ${k - hers}, and she brings ${hers}.` : ''}` : 'For no blocked view at all the others need 0 too, and she stands at the back.', ...(here && { line: people(here, n, { bad: range(n - hers, n) }) }), table: table() }
          yield { at: [], say: `Count the orders in a table: a row for each number of people, a column for each number of blocked views. We need the ${takes.length > 1 ? `${takes.length} blue cells` : 'blue cell'} in the row for ${persons(n - 1)}.`, table: table({ now: [at(n, k)], pair: takes.map((c) => at(n - 1, c)) }) }
        }
        shown[0] = full[1]
        yield { at: 'start', say: `${n > 1 ? 'Fill it from the top. ' : ''}One person alone: nobody is blocked. That is 1 order with 0 blocked views, and none with more.`, vars: { n: 1 }, line: people([1]), table: table({ good: [at(1, 0)] }) }
        for (let m = 2; m <= n; m++) {
          if (m < n) {
            shown[m - 1] = full[m]
            const c = Math.min(k, (m * (m - 1)) / 2), parts = range(Math.max(0, c - m + 1), c + 1).reverse()
            yield { at: ['sum', 'keep'], say: `${persons(m)}: the tallest brings ${spoken(range(0, m), 'or')}. So each cell adds up ${m} cells of the row above. For ${many(c, 'blocked view')}: ${parts.map((q) => full[m - 1][q]).join(' + ')} = ${full[m][c]}.`, vars: { n: m }, line: people(lineWith(m, c), m), table: table({ pair: parts.map((q) => at(m - 1, q)), good: [at(m, c)] }) }
            continue
          }
          for (let c = 0; c <= k; c++) {
            const parts = range(Math.max(0, c - m + 1), c + 1).reverse(), line = lineWith(m, c)
            shown[m - 1] = full[m].map((x, q) => (q <= c ? x : ''))
            yield { at: ['sum', 'keep'], say: `${persons(m)}, ${many(c, 'blocked view')}: ${parts.length > 1 ? `the tallest brings ${parts.length > 2 ? `0 to ${parts.length - 1}` : '0 or 1'}, the others the rest. ${parts.map((q) => full[m - 1][q]).join(' + ')} = ${full[m][c]}` : 'the tallest has to stand at the back. 1 order'}.${full[m][c] ? '' : ' That many are not possible.'}`, vars: { n: m }, ...(line && { line: people(line, m) }), table: table({ pair: parts.map((q) => at(m - 1, q)), good: [at(m, c)] }) }
          }
        }
        yield { at: 'end', say: `The last cell is the answer: ${many(full[n][k], 'order')} of ${persons(n)} with ${many(k, 'blocked view')}.`, vars: { n }, table: table({ good: [at(n, k)] }) }
        return full[n][k]
      },
      code: {
        python: `
def count_line_ups(people, blocked):
    before = [1] + [0] * blocked                     #@ start
    for n in range(2, people + 1):
        now = []
        for k in range(blocked + 1):
            ways = 0
            for behind in range(min(n - 1, k) + 1):
                ways += before[k - behind]           #@ sum
            now.append(ways % 10_000)                #@ keep
        before = now
    return before[blocked]                           #@ end
`,
        js: `
function countLineUps(people, blocked) {
  let before = Array(blocked + 1).fill(0);
  before[0] = 1;                                     //@ start
  for (let n = 2; n <= people; n++) {
    const now = [];
    for (let k = 0; k <= blocked; k++) {
      let ways = 0;
      for (let behind = 0; behind < n && behind <= k; behind++) {
        ways += before[k - behind];                  //@ sum
      }
      now.push(ways % 10000);                        //@ keep
    }
    before = now;
  }
  return before[blocked];                            //@ end
}
`,
        java: `
class Solution {
  static int countLineUps(int people, int blocked) {
    int[] before = new int[blocked + 1];
    before[0] = 1;                                   //@ start
    for (int n = 2; n <= people; n++) {
      int[] now = new int[blocked + 1];
      for (int k = 0; k <= blocked; k++) {
        int ways = 0;
        for (int behind = 0; behind < n && behind <= k; behind++) {
          ways += before[k - behind];                //@ sum
        }
        now[k] = ways % 10000;                       //@ keep
      }
      before = now;
    }
    return before[blocked];                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countLineUps(int people, int blocked) {
  vector<int> before(blocked + 1, 0);
  before[0] = 1;                                     //@ start
  for (int n = 2; n <= people; n++) {
    vector<int> now(blocked + 1, 0);
    for (int k = 0; k <= blocked; k++) {
      int ways = 0;
      for (int behind = 0; behind < n && behind <= k; behind++) {
        ways += before[k - behind];                  //@ sum
      }
      now[k] = ways % 10000;                         //@ keep
    }
    before = now;
  }
  return before[blocked];                            //@ end
}
`,
      },
    },
    {
      id: 'one-step-forward',
      name: 'Let the tallest take one step forward',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'n is the number of people, k the number of blocked views. Each cell takes one addition and one subtraction, however many people there are.',
      idea: [
        'Take an order with one blocked view less than wanted, and let the tallest change places with the person right in front of her. One more stands behind her now, so there is exactly one blocked view more. This turns nearly all orders with k - 1 into orders with k.',
        'Two kinds need care. Orders with k in which she stands at the very back cannot come from such a step. There the others have all k among themselves, so add their number from the row before. And orders with k - 1 in which she is in front already cannot take the step. Take them away.',
        'These last orders have k - 1 blocked views in all, and n - 1 of them are hers. That leaves k - n for the others among themselves. Their number is in the row before as well. So a cell is its left neighbour, plus the cell above, minus the cell n places to the left of that one.',
      ],
      right: 'The step can be undone: one step back leads to the old order. So two orders never become the same one, and every order with k in which the tallest is not at the back comes from exactly one with k - 1. Only the two kinds named above stand outside, and each of them is one cell of the row before.',
      use: 'The one to hand in. Read as a sum it says: when you ask for one more, one number comes in on the right, and one falls out on the left.',
      views: { line: LINE, rows: { type: 'grid', label: 'orders: one person less above, now below' } },
      *steps({ people: n, blocked: k }) {
        const full = range(0, n + 1).map((m) => (m ? waysFor(m, k) : Array(k + 1).fill(0)))
        const rows = (m, upTo, tone = {}, more = {}) => ({ rows: [m > 1 ? full[m - 1] : Array(k + 1).fill(''), full[m].map((x, c) => (c <= upTo ? x : ''))], top: range(0, k + 1), left: m > 1 ? [m - 1, m] : ['', 1], tone, ...more })
        const low = k ? linesOf(n).find((line) => blockedIn(line) === k - 1 && line[0] !== n && line.at(-1) !== n) ?? linesOf(n).find((line) => blockedIn(line) === k - 1 && line[0] !== n) : null
        if (n > 1 && low) {
          const i = low.indexOf(n), moved = low.map((x, j) => (j === i - 1 ? n : j === i ? low[i - 1] : x)), stuck = linesOf(n).find((line) => line[0] === n && blockedIn(line) === k - 1), last = linesOf(n).find((line) => line.at(-1) === n && blockedIn(line) === k)
          const blank = { rows: [Array(k + 1).fill(''), Array(k + 1).fill('')], top: range(0, k + 1), left: [n - 1, n] }, filled = { ...blank, rows: [full[n - 1], full[n].map((x, c) => (c < k ? x : ''))] }
          yield { at: [], say: `Here ${k === 2 ? '1 view is' : `${k - 1} views are`} blocked. Let the tallest one, orange, change places with the person right in front of her.`, line: people(low, n, { pair: [i - 1] }), rows: blank }
          yield { at: [], say: `That person stands behind her now: one blocked view more, ${k} in all. Nearly every order with ${k - 1} becomes one with ${k} this way.`, line: people(moved, n, { bad: [i] }), rows: blank }
          yield { at: [], say: `Say this table is filled up to here: ${persons(n - 1)} above, ${n} below. The blue ${full[n][k - 1]} means that ${full[n][k - 1] === 1 ? '1 order' : `${full[n][k - 1]} orders`} of ${n} people ${full[n][k - 1] === 1 ? 'has' : 'have'} ${many(k - 1, 'blocked view')}. We work it out in a moment.`, rows: { ...filled, tone: { pair: [[1, k - 1]] } } }
          yield { at: [], say: `But no step leads to an order with her at the very back. There the others bring ${k === 1 ? 'the 1 blocked view' : `all ${k} blocked views`} themselves: ${full[n - 1][k]} in the row for ${persons(n - 1)}. Add it.`, line: last ? people(last, n) : people([...lineWith(n - 1, Math.min(k, ((n - 1) * (n - 2)) / 2)), n], n), rows: { ...filled, tone: { good: [[0, k]] } } }
          yield { at: [], say: stuck ? `And here she is in front already and cannot take the step. She blocks ${n < k ? `${n - 1} of the ${k - 1} views` : n > 2 ? `all ${n - 1}` : 'the only one'}, so the others have ${k - n} among themselves. Take away the ${full[n - 1][k - n]} of that cell.` : `In front she would block ${many(n - 1, 'view')} at once, more than ${k - 1}. So she always has room for the step, and nothing is taken away.`, line: stuck ? people(stuck, n) : people([n, ...lineWith(n - 1, 0)], n), rows: { ...filled, tone: { good: [[0, k]], ...(stuck && { bad: [[0, k - n]] }) } } }
          yield { at: [], say: `So orders with ${k}: the ${full[n][k - 1]} with ${k - 1}, plus ${full[n - 1][k]}${stuck ? `, minus ${full[n - 1][k - n]}` : ''}. That makes ${full[n][k]}. Now fill all rows this way, from the start.`, rows: { ...filled, rows: [full[n - 1], full[n]], tone: { pair: [[1, k - 1]], good: [[0, k]], now: [[1, k]], ...(stuck && { bad: [[0, k - n]] }) } } }
        }
        yield { at: 'start', say: 'One person alone: 1 order without a blocked view, and none with more.', vars: { n: 1 }, line: people([1]), rows: rows(1, k, { good: [[1, 0]] }) }
        for (let m = 2; m <= n; m++) {
          for (let c = 0; c <= k; c++) {
            const most = (m * (m - 1)) / 2, short = m < n && k > 3
            if (short && c < k) continue
            const old = c ? full[m][c - 1] : 0, more = full[m - 1][c], less = c >= m ? full[m - 1][c - m] : null, line = lineWith(m, Math.min(c, most))
            const tone = { ...(c && { pair: [[1, c - 1]] }), good: [[0, c]], now: [[1, c]], ...(less !== null && { bad: [[0, c - m]] }) }
            const say = short ? `${persons(m)}, the whole row by the same rule. Its last cell is ${old} from the left + ${more} from above${less === null ? '' : ` - ${less}`} = ${full[m][c]}.` : `${persons(m)}, ${many(c, 'blocked view')}: ${c ? `${old} from the left + ${more} from above${less === null ? '' : ` - ${less} with the tallest in front`} = ${full[m][c]}` : `nothing on the left, so ${more} from above`}.`
            yield { at: less === null ? ['back', 'keep'] : ['back', 'front', 'keep'], say, vars: { n: m, k: c }, line: people(line, m), rows: rows(m, c, tone) }
          }
        }
        yield { at: 'end', say: `The last cell is the answer: ${many(full[n][k], 'order')}.`, vars: { n, k }, rows: rows(n, k, { good: [[1, k]] }) }
        return full[n][k]
      },
      code: {
        python: `
def count_line_ups(people, blocked):
    before = [1] + [0] * blocked                     #@ start
    for n in range(2, people + 1):
        now, ways = [], 0
        for k in range(blocked + 1):
            ways += before[k]                        #@ back
            if k >= n:
                ways -= before[k - n]                #@ front
            now.append(ways % 10_000)                #@ keep
        before = now
    return before[blocked]                           #@ end
`,
        js: `
function countLineUps(people, blocked) {
  let before = Array(blocked + 1).fill(0);
  before[0] = 1;                                     //@ start
  for (let n = 2; n <= people; n++) {
    const now = [];
    let ways = 0;
    for (let k = 0; k <= blocked; k++) {
      ways += before[k];                             //@ back
      if (k >= n) ways -= before[k - n];             //@ front
      now.push(ways % 10000);                        //@ keep
    }
    before = now;
  }
  return before[blocked];                            //@ end
}
`,
        java: `
class Solution {
  static int countLineUps(int people, int blocked) {
    int[] before = new int[blocked + 1];
    before[0] = 1;                                   //@ start
    for (int n = 2; n <= people; n++) {
      int[] now = new int[blocked + 1];
      int ways = 0;
      for (int k = 0; k <= blocked; k++) {
        ways += before[k];                           //@ back
        if (k >= n) ways -= before[k - n];           //@ front
        now[k] = ways % 10000;                       //@ keep
      }
      before = now;
    }
    return before[blocked];                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int countLineUps(int people, int blocked) {
  vector<int> before(blocked + 1, 0);
  before[0] = 1;                                     //@ start
  for (int n = 2; n <= people; n++) {
    vector<int> now(blocked + 1, 0);
    int ways = 0;
    for (int k = 0; k <= blocked; k++) {
      ways += before[k];                             //@ back
      if (k >= n) ways -= before[k - n];             //@ front
      now[k] = ways % 10000;                         //@ keep
    }
    before = now;
  }
  return before[blocked];                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only looks at the person right in front',
      js: `
function countLineUps(people, blocked) {
  let ways = Array(blocked + 1).fill(0);
  ways[0] = 1;
  for (let n = 2; n <= people; n++) {
    ways = ways.map((x, k) => ((k + 1) * x + (k && k < n ? (n - k) * ways[k - 1] : 0)) % 10000);
  }
  return ways[blocked];
}
`,
    },
    {
      name: 'Never lets the tallest stand at the very front',
      js: `
function countLineUps(people, blocked) {
  let before = Array(blocked + 1).fill(0);
  before[0] = 1;
  for (let n = 2; n <= people; n++) {
    before = before.map((_, k) => {
      let ways = 0;
      for (let behind = 0; behind < n - 1 && behind <= k; behind++) ways += before[k - behind];
      return ways % 10000;
    });
  }
  return before[blocked];
}
`,
    },
    {
      name: 'Adds to the running sum and takes nothing away',
      js: `
function countLineUps(people, blocked) {
  let before = Array(blocked + 1).fill(0);
  before[0] = 1;
  for (let n = 2; n <= people; n++) {
    let ways = 0;
    before = before.map((x) => (ways = (ways + x) % 10000));
  }
  return before[blocked];
}
`,
    },
    {
      name: 'Also counts orders with fewer blocked views',
      js: `
function countLineUps(people, blocked) {
  let before = Array(blocked + 1).fill(0);
  before[0] = 1;
  for (let n = 2; n <= people; n++) {
    let ways = 0;
    before = before.map((x, k) => (ways += x - (k >= n ? before[k - n] : 0)) % 10000);
  }
  return before.reduce((a, b) => a + b, 0) % 10000;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting neighbours only', text: 'A taller person blocks the view of everybody behind her, not only of the next one. In the order 3 1 2 there are two blocked views, though only one pair of neighbours stands the wrong way round.', wrong: 'Only looks at the person right in front', shows: { people: 3, blocked: 2 } },
    { title: 'One place too few', text: 'For n people the tallest has n places, from the very back with 0 behind her to the very front with n - 1. A loop that stops before n - 1 leaves out all orders with her in front.', wrong: 'Never lets the tallest stand at the very front', shows: { people: 2, blocked: 1 } },
    { title: 'A sum that only grows', text: 'As long as fewer views than people are blocked, nothing has to be taken away, and small tests come out right. After that the tallest would have more people behind her than there are.', wrong: 'Adds to the running sum and takes nothing away', shows: { people: 3, blocked: 3 } },
    { title: 'Reading “exactly” as “at most”', text: 'A line sorted by height has no blocked view at all. It must not be counted when one is asked for.', wrong: 'Also counts orders with fewer blocked views', shows: { people: 3, blocked: 1 } },
    { title: 'A running sum cut to four digits', text: 'If you keep only the last four digits of the running sum itself, a later subtraction can lead below zero. With nine people and 23 blocked views that happens. In JavaScript, Java and C++ add 10,000 before you take the remainder. Here the sum stays whole and only the cell is cut.' },
  ],
  questions: [
    { q: 'Why does the row read the same from both ends?', a: 'Turn the whole line round. Every pair that was blocked is not blocked any more, and the other way round. With four people there are 6 pairs, so an order with 2 blocked views becomes one with 4. That is why the row for four people is 1, 3, 5, 6, 5, 3, 1.' },
    { q: 'How many blocked views can there be at most?', a: 'One for each pair, so n · (n - 1) / 2. That needs the order from tall to small. For 1,000 people these are 499,500, and on average half of them are blocked.' },
    { q: 'Why the tallest, and not somebody else?', a: 'Because nobody can block her view, and she blocks everybody behind her. So her place alone is enough. The smallest works the same way, seen from the other end. For a person of middle height you would have to know who stands on which side of her.' },
    { q: 'What has this to do with sorting?', a: 'If only neighbours may change places, each useful change takes away exactly one inversion. So the number of inversions says how many such changes a list needs until it is sorted. This page counts the orders that need exactly k of them.' },
    { q: 'How do I count the inversions of one given order?', a: 'That is another question, and it has a page of its own. Merge sort does it on the way, in O(n log n).' },
    { q: 'Can the running sum get too large?', a: 'No. It is the sum of at most n cells of the row before, and each of them is below 10,000. For 1,000 people that stays below ten million.' },
  ],
  related: ['count-the-inversions', 'ways-to-throw-a-sum', 'order-from-counts-of-larger-ones', 'k-th-arrangement'],
}
