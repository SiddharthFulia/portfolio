const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const six = (x) => String(Math.round(x * 1e6) / 1e6)
// So many barrels that every share is a whole number, and how many of them pass each amount
const barrelsOf = (enough, stroke) => stroke ** enough
const passing = (enough, stroke) => { const at = [barrelsOf(enough, stroke)]; for (let t = 1; t < enough + stroke; t++) at.push(add(at.slice(Math.max(0, t - stroke), Math.min(t, enough))) / stroke); return at }
const partOf = (stroke, n) => `${{ 1: 'All of', 2: 'Half of', 3: 'A third of', 4: 'A quarter of' }[stroke] ?? `One in ${stroke} of`} ${n}`
const litre = (n) => many(n, 'litre')
const groups = (share, next) => `${share} ${share === 1 ? 'goes' : 'go'} on to ${litre(next[0])}${next.length > 1 ? `, ${spoken(next.slice(1).map((x) => `${share} to ${x}`))}` : ''}`.replace(/, ([^,]*)$/, next.length === 2 ? ' and $1' : ', $1')
const FIRST = { 1: 'Each of them gets 1 litre', 2: 'Half of them get 1 litre, half 2', 3: 'A third of them gets 1 litre, a third 2 and a third 3', 4: 'A quarter each get 1, 2, 3 and 4 litres' }

export default {
  rank: 746,
  title: 'Chance to stop within a range',
  known: ['New 21 game'],
  also: ['draw numbers until the total is at least k', 'probability with a sliding window'],
  level: 'medium',
  sections: ['sliding-window'],
  tags: ['dynamic programming', 'sliding window', 'maths', 'recursion'],
  topics: [],
  about: 'An old pump brings a different amount with each stroke and stops when there is enough. How likely is it that the barrel does not spill over?',

  task: [
    'An old pump fills a barrel, which is empty at first. Each stroke brings a whole number of litres, from 1 to `stroke`. All these amounts are equally likely, and nobody can tell which one comes next.',
    'As long as there are fewer than `enough` litres, the pump makes another stroke. As soon as there are at least `enough`, it stops. The barrel holds `room` litres. How likely is it that nothing spills? Return the chance as a number from 0 to 1. A deviation of a millionth is accepted.',
  ],
  call: {
    name: 'chanceOfNoSpill',
    takes: {
      enough: { type: 'int', label: 'Enough litres', min: 0, max: 100000, most: 5 },
      stroke: { type: 'int', label: 'Largest stroke', min: 1, max: 1000, most: 4 },
      room: { type: 'int', label: 'Room in litres', min: 0, max: 200000, most: 12 },
    },
    gives: 'double',
  },
  examples: [
    { in: { enough: 4, stroke: 3, room: 5 }, out: 0.802469, why: 'The pump stops at 4, 5 or 6 litres. Only 6 are too much, and that happens in 16 of 81 cases. 65 / 81 is about 0.802469.' },
    { in: { enough: 5, stroke: 2, room: 5 }, out: 0.65625, why: 'The pump stops at 5 or at 6 litres. In 21 of 32 cases it hits the 5 exactly.' },
    { in: { enough: 1, stroke: 4, room: 2 }, out: 0.5, why: 'One stroke is always enough. With 1 or 2 litres nothing spills, with 3 or 4 it does.' },
    { in: { enough: 4, stroke: 3, room: 3 }, out: 0, why: 'The pump does not stop before 4 litres, and the barrel holds only 3.' },
  ],
  limits: [
    { is: '0 to 100,000 litres are enough', so: 'With strokes of up to 3 litres there are already more than 56 billion rows of strokes for 40 litres. They cannot be followed one by one.' },
    { is: 'Strokes of up to 1,000 litres', so: 'Each amount can be reached from up to 1,000 others. Adding them all up anew each time takes about 100 million additions.' },
  ],
  hints: [
    'Imagine many barrels, each with a pump of its own. How many of them have 1 litre at some time, how many 2, how many 3?',
    'A third of all barrels with 2 litres goes on to 3, a third to 4 and a third to 5. What happens to the barrels that have enough?',
    'The number for an amount is the average of the numbers for a few amounts before it. Which of them change when you go on by one litre?',
  ],
  asks: {
    views: { runs: { type: 'grid', label: 'one barrel, each box is a litre' } },
    *steps({ enough, stroke, room }) {
      const last = enough + stroke - 1, at = passing(enough, stroke), good = add(at.slice(enough, room + 1))
      const draw = (say, strokes, tone) => {
        const cells = strokes.flatMap((x, i) => Array(x).fill(i + 1))
        return { say, runs: { rows: [range(0, last).map((i) => cells[i] ?? '')], top: range(1, last + 1), tone: tone ? { [tone]: cells.flatMap((_, i) => (tone === 'good' || i >= room ? [[0, i]] : [])) } : {} } }
      }
      yield draw(`The pump stops as soon as ${enough} litres are there. The barrel holds ${room}. So a sixth litre would spill.`, [])
      yield draw('The first stroke brings 1 litre, the second one 2. The number in a box is the stroke. 3 litres are not enough yet.', [1, 2])
      yield draw(`The third stroke brings 2 more. Now there are 5 litres. The pump stops, and nothing spills.`, [1, 2, 2], 'good')
      yield draw('2 and 2 make 4. That is enough already, so there is no third stroke. Nothing spills here either.', [2, 2], 'good')
      yield draw('3 litres are not enough, and then the next stroke brings 3 again. The sixth litre spills. This does not count.', [3, 3], 'bad')
      yield draw(`Each stroke brings 1, 2 or 3 litres, all equally likely. In ${good} of ${at[0]} cases nothing spills. Return ${good} / ${at[0]}, about ${six(good / at[0])}.`, [1, 1, 2], 'good')
    },
  },
  hidden: [
    { name: 'Nothing is needed', in: { enough: 0, stroke: 3, room: 2 }, breaks: 'Code that lets the pump go on when there is enough.', catches: ['Lets the pump go on when there is enough'] },
    { name: 'Nothing is needed, and no room', in: { enough: 0, stroke: 3, room: 0 }, breaks: 'Code that takes all amounts at the end as equally likely.', catches: ['Takes all amounts at the end as equally likely'] },
    { name: 'Always one litre', in: { enough: 5, stroke: 1, room: 5 }, breaks: 'Code that never lets an amount fall out of the sum.', catches: ['Never lets an amount fall out of the sum'] },
    { name: 'Room for the largest last stroke', in: { enough: 4, stroke: 3, room: 6 }, breaks: 'Code that lets the pump go on when there is enough, or that never lets an amount fall out of the sum.', catches: ['Lets the pump go on when there is enough', 'Never lets an amount fall out of the sum'] },
    { name: 'Hit it exactly', in: { enough: 3, stroke: 3, room: 3 }, breaks: 'Code that counts the rows of strokes instead of their chances.', catches: ['Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances'] },
    { name: 'One litre less than the most', in: { enough: 5, stroke: 4, room: 7 }, breaks: 'Code that counts the rows of strokes instead of their chances, or that takes all amounts at the end as equally likely.', catches: ['Lets the pump go on when there is enough', 'Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances', 'Never lets an amount fall out of the sum'] },
    { name: 'A barrel far too large', in: { enough: 2, stroke: 2, room: 12 }, breaks: 'Code that lets the pump go on when there is enough, or that never lets an amount fall out of the sum.', catches: ['Lets the pump go on when there is enough', 'Never lets an amount fall out of the sum'] },
    { name: 'Twenty litres, exactly', in: { enough: 20, stroke: 6, room: 20 }, breaks: 'Code that counts the rows of strokes instead of their chances, or that takes all amounts at the end as equally likely.', catches: ['Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances', 'Never lets an amount fall out of the sum'] },
    { name: 'Strokes larger than the need', in: { enough: 6, stroke: 1000, room: 500 }, breaks: 'Code that counts the rows of strokes instead of their chances, or that takes all amounts at the end as equally likely.', catches: ['Lets the pump go on when there is enough', 'Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances'] },
    { name: 'Enough from the start', in: { enough: 0, stroke: 1, room: 200000 }, breaks: 'Code that always pumps once before it looks whether there is enough.' },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Follow every row of strokes” runs out of time here.', catches: ['follow-every-row-of-strokes', 'Lets the pump go on when there is enough', 'Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances', 'Never lets an amount fall out of the sum'], near: ['share-out-each-amount: python'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Follow every row of strokes” runs out of time here.', catches: ['follow-every-row-of-strokes', 'Lets the pump go on when there is enough', 'Takes all amounts at the end as equally likely', 'Counts the rows of strokes instead of their chances', 'Never lets an amount fall out of the sum'], near: ['share-out-each-amount: python'] },
  ],
  random(r, n) {
    const enough = n ?? r.int(0, 5), stroke = n ? r.int(2, Math.max(3, Math.min(1000, Math.floor(n / 10)))) : r.int(1, 4)
    return { enough, stroke, room: Math.max(0, enough + r.int(n ? 0 : -1, stroke - 1)) }
  },
  worst(n) {
    const stroke = Math.max(3, Math.min(1000, Math.floor(n / 10)))
    return { enough: n, stroke, room: n + Math.floor(stroke / 2) }
  },

  approaches: [
    {
      id: 'follow-every-row-of-strokes',
      name: 'Follow every row of strokes',
      time: 'O(2ⁿ · w)', space: 'O(n)',
      cost: 'n is the number of litres that are enough, w the largest stroke. Each litre more nearly doubles the number of rows. For 4 litres and strokes up to 3 there are 17, for 40 litres more than 56 billion.',
      idea: [
        'A chance is easier to see with many barrels, each with a pump of its own. With strokes up to 3 litres, a third of them gets 1 litre, a third 2 and a third 3.',
        'Then follow each of these groups. It splits into three again, and each part has a third of its barrels. A group that has enough stops there. If the litres fit into the barrel, it counts.',
      ],
      right: 'Each barrel gets exactly one row of strokes, so it is counted once or not at all. All amounts are equally likely, so each group splits into equal parts. And every stroke brings at least 1 litre, so every row comes to an end.',
      use: 'For a few litres, and to check the faster ways. The code works with shares instead of barrels: it begins with 1 for all of them.',
      views: { row: { type: 'items', label: 'the strokes of this group, in litres' }, line: { type: 'grid', label: 'its barrels by litres' } },
      *steps({ enough, stroke, room }) {
        const all = barrelsOf(enough, stroke), last = enough + stroke - 1
        let good = 0
        if (!enough) {
          yield { at: 'end', say: 'Nothing is needed, so the pump makes no stroke. The barrel stays empty and cannot spill: the chance is 1.', vars: { litres: 0 }, row: { cells: [] }, line: { rows: [[1]], top: [0], tone: { good: [[0, 0]] } } }
          return 1
        }
        function* follow(strokes, litres, count) {
          const share = count / stroke, next = range(1, stroke + 1).map((x) => litres + x), fits = next.filter((x) => x >= enough && x <= room), spills = next.filter((x) => x >= enough && x > room)
          good += fits.length * share
          const cells = range(0, last + 1).map((x) => (x === litres ? count : next.includes(x) ? share : ''))
          const from = strokes.length ? `${strokes.length > 1 ? `${strokes.join(' + ')} = ` : ''}${litre(litres)}: ${many(count, 'barrel')}.` : count === 1 ? 'Think of 1 barrel, still empty.' : `Think of ${count} barrels with a pump each, all empty.`
          const on = strokes.length || stroke === 1 ? `${groups(share, next)}.` : `${FIRST[stroke]}: ${many(share, 'barrel')} each.`
          const end = !fits.length && !spills.length ? 'Nobody has enough yet.' : [fits.length ? `${spoken(fits)} ${fits.length === 1 ? 'is' : 'are'} enough and ${fits.length === 1 ? 'fits' : 'fit'}: ${good} so far.` : '', spills.length ? `${spoken(spills)} ${spills.length === 1 ? 'spills' : 'spill'}.` : ''].filter(Boolean).join(' ')
          yield {
            at: fits.length || spills.length ? ['more', 'stop'] : 'more', say: `${from} ${on} ${end}`, vars: { litres }, row: { cells: strokes },
            line: { rows: [cells], top: range(0, last + 1), tone: { now: [[0, litres]], pair: next.filter((x) => x < enough).map((x) => [0, x]), good: fits.map((x) => [0, x]), bad: spills.map((x) => [0, x]) } },
          }
          for (const x of range(1, stroke + 1)) if (litres + x < enough) yield* follow([...strokes, x], litres + x, share)
        }
        yield* follow([], 0, all)
        yield { at: 'end', say: `All rows are followed. In ${good} of ${many(all, 'barrel')} nothing spills: ${good} / ${all} = ${six(good / all)}.`, vars: { litres: 0 }, row: { cells: [] } }
        return good / all
      },
      code: {
        python: `
def chance_of_no_spill(enough, stroke, room):
    def follow(litres, share):
        if litres >= enough:
            return share if litres <= room else 0.0   #@ stop
        good = 0.0
        for more in range(1, stroke + 1):
            good += follow(litres + more, share / stroke)   #@ more
        return good

    return follow(0, 1.0)                            #@ end
`,
        js: `
function chanceOfNoSpill(enough, stroke, room) {
  function follow(litres, share) {
    if (litres >= enough) return litres <= room ? share : 0;   //@ stop
    let good = 0;
    for (let more = 1; more <= stroke; more++) {
      good += follow(litres + more, share / stroke);   //@ more
    }
    return good;
  }

  return follow(0, 1);                               //@ end
}
`,
        java: `
class Solution {
  static double chanceOfNoSpill(int enough, int stroke, int room) {
    return follow(0, 1.0, enough, stroke, room);     //@ end
  }

  static double follow(int litres, double share, int enough, int stroke, int room) {
    if (litres >= enough) return litres <= room ? share : 0;   //@ stop
    double good = 0;
    for (int more = 1; more <= stroke; more++) {
      good += follow(litres + more, share / stroke, enough, stroke, room);   //@ more
    }
    return good;
  }
}
`,
        cpp: `
double follow(int litres, double share, int enough, int stroke, int room) {
  if (litres >= enough) return litres <= room ? share : 0;   //@ stop
  double good = 0;
  for (int more = 1; more <= stroke; more++) {
    good += follow(litres + more, share / stroke, enough, stroke, room);   //@ more
  }
  return good;
}

double chanceOfNoSpill(int enough, int stroke, int room) {
  return follow(0, 1.0, enough, stroke, room);       //@ end
}
`,
      },
    },
    {
      id: 'share-out-each-amount',
      name: 'Put barrels with equal litres together',
      time: 'O(n · w)', space: 'O(n + w)',
      cost: 'n is the number of litres that are enough, w the largest stroke. Each amount below n is shared out once, in w parts. For 100,000 litres and strokes up to 1,000 these are 100 million additions.',
      idea: [
        'Think of many barrels again. Two of them with 3 litres have the same future, whether they got 1 and 2 or 3 at once. How the litres came does not matter. So put all barrels with the same amount together.',
        'Go through the amounts from small to large. If an amount is not enough, share its barrels out in equal parts to the next few amounts.',
        'From `enough` on nothing is shared out any more. There the pumps have stopped, and each barrel stays where it is. At the end add up those amounts that fit into the barrel.',
      ],
      right: 'A stroke always adds something. So when it is the turn of an amount, all smaller ones have been shared out already, and no barrel can come to it later. In the end each barrel stands at exactly one amount from `enough` on.',
      use: 'When the amounts are not equally likely. Then the parts have different sizes, but the way stays the same.',
      views: { table: { type: 'grid', label: 'each line: where one amount goes on to' } },
      *steps({ enough, stroke, room }) {
        const all = barrelsOf(enough, stroke), last = enough + stroke - 1, at = passing(enough, stroke), sums = [all, ...Array(last).fill('')], shares = range(0, enough).map(() => Array(last + 1).fill(''))
        const table = (tone = {}) => ({ rows: [...shares, sums], top: range(0, last + 1), left: [...range(0, enough), 'all'], tone })
        const fits = range(enough, Math.min(room, last) + 1), spills = range(Math.max(enough, room + 1), last + 1), good = add(fits.map((x) => at[x]))
        yield { at: 'start', say: all === 1 ? 'Think of 1 barrel, still empty. The lowest line counts the barrels for each number of litres.' : `Think of ${all} barrels, all empty. ${enough > 1 ? `That is ${Array(enough).fill(stroke).join(' · ')}, so` : 'So'} every share will be a whole number. The lowest line counts them.`, vars: {}, table: table({ good: [[enough, 0]] }) }
        for (let x = 0; x < enough; x++) {
          const from = range(Math.max(0, x - stroke), x), next = range(x + 1, x + stroke + 1), share = at[x] / stroke
          if (x) yield { at: [], say: `${litre(x)}: ${from.length > 1 ? `${from.map((q) => at[q] / stroke).join(' + ')} = ` : ''}${many(at[x], 'barrel')}. ${x === 1 ? 'Nobody can come here later, because every stroke adds something.' : `They come from ${spoken(from)} ${from.at(-1) === 1 ? 'litre' : 'litres'}.`}`, vars: { litres: x }, table: table({ pair: from.map((q) => [q, x]), good: [[enough, x]] }) }
          for (const y of next) { shares[x][y] = share; sums[y] = (sums[y] || 0) + share }
          yield { at: ['share', 'more'], say: `${x ? `${litre(x)} ${x === 1 ? 'is' : 'are'} not enough.` : 'Now the first stroke.'} ${partOf(stroke, at[x])} is ${share}. So ${groups(share, next)}.`, vars: { litres: x, share }, table: table({ now: [[enough, x]], pair: next.map((y) => [x, y]) }) }
        }
        yield { at: [], say: enough ? `From ${litre(enough)} on the pumps have stopped, and nothing is shared out. ${last > enough ? `${at.slice(enough).join(' + ')} = ${all}: every barrel` : 'Every barrel'} has come to rest.` : 'Nothing is needed, so no pump makes a stroke.', vars: {}, table: table({ kept: range(enough, last + 1).filter((x) => sums[x] !== '').map((x) => [enough, x]) }) }
        yield { at: 'end', say: fits.length ? `The barrel holds ${litre(room)}. So ${fits.length > 1 && enough ? `${fits.map((x) => at[x]).join(' + ')} = ${good}` : good} of ${all} do not spill: ${good} / ${all} = ${six(good / all)}.` : `The barrel holds only ${litre(room)}, so every one spills. The chance is 0.`, vars: {}, table: table({ good: fits.filter((x) => sums[x] !== '').map((x) => [enough, x]), bad: spills.filter((x) => sums[x] !== '').map((x) => [enough, x]) }) }
        return good / all
      },
      code: {
        python: `
def chance_of_no_spill(enough, stroke, room):
    chance = [1.0] + [0.0] * (enough + stroke)       #@ start
    for litres in range(enough):
        share = chance[litres] / stroke              #@ share
        for more in range(1, stroke + 1):
            chance[litres + more] += share           #@ more
    return sum(chance[enough:room + 1])              #@ end
`,
        js: `
function chanceOfNoSpill(enough, stroke, room) {
  const chance = Array(enough + stroke).fill(0);
  chance[0] = 1;                                     //@ start
  for (let litres = 0; litres < enough; litres++) {
    const share = chance[litres] / stroke;           //@ share
    for (let more = 1; more <= stroke; more++) {
      chance[litres + more] += share;                //@ more
    }
  }
  return chance.slice(enough, room + 1).reduce((a, b) => a + b, 0);   //@ end
}
`,
        java: `
class Solution {
  static double chanceOfNoSpill(int enough, int stroke, int room) {
    double[] chance = new double[enough + stroke];
    chance[0] = 1;                                   //@ start
    for (int litres = 0; litres < enough; litres++) {
      double share = chance[litres] / stroke;        //@ share
      for (int more = 1; more <= stroke; more++) {
        chance[litres + more] += share;              //@ more
      }
    }
    double good = 0;
    for (int i = enough; i < chance.length && i <= room; i++) good += chance[i];
    return good;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

double chanceOfNoSpill(int enough, int stroke, int room) {
  vector<double> chance(enough + stroke, 0.0);
  chance[0] = 1;                                     //@ start
  for (int litres = 0; litres < enough; litres++) {
    double share = chance[litres] / stroke;          //@ share
    for (int more = 1; more <= stroke; more++) {
      chance[litres + more] += share;                //@ more
    }
  }
  double good = 0;
  for (int i = enough; i < enough + stroke && i <= room; i++) good += chance[i];
  return good;                                       //@ end
}
`,
      },
    },
    {
      id: 'slide-a-sum-along',
      name: 'Slide a sum along the amounts',
      time: 'O(n + w)', space: 'O(n + w)',
      cost: 'n is the number of litres that are enough, w the largest stroke. Each amount takes one addition, one subtraction and one division. For 100,000 litres and strokes up to 1,000 that is about 300 times less work than sharing out.',
      idea: [
        'Look at it from the other side. From where does a barrel come to 4 litres? With strokes up to 3 litres it had 1, 2 or 3 before, and a third of each group goes to 4. So add up these three numbers and take a third of the sum.',
        'For 5 litres nearly the same numbers count. One comes in on the right, one falls out on the left because it is too far away. So keep the sum and change only these two.',
        'One thing is special here: an amount that is enough never comes in, since its pumps have stopped. From there on numbers only fall out, and the sum shrinks.',
      ],
      right: 'The sum always holds the numbers of those amounts that are not enough yet and at most one stroke away. Each of them sends an equal part here, and nobody else can get here with one stroke. So the sum, divided by the number of possible amounts, is right for each amount in turn.',
      use: 'The one to hand in. It fits whenever each value is the average or the sum of the last few values before it.',
      views: { bars: { type: 'row', label: 'barrels by litres', bars: true } },
      *steps({ enough, stroke, room }) {
        const all = barrelsOf(enough, stroke), last = enough + stroke - 1, at = passing(enough, stroke)
        const fits = range(enough, Math.min(room, last) + 1), spills = range(Math.max(enough, room + 1), last + 1), good = add(fits.map((x) => at[x]))
        if (!enough) {
          yield { at: 'start', say: 'Nothing is needed, so the pump makes no stroke. The empty barrel stays as it is.', vars: { sum: 0 }, bars: { cells: [1], tone: { good: [0] } } }
          yield { at: 'end', say: 'It cannot spill: the chance is 1.', vars: { sum: 0 }, bars: { cells: [1], tone: { good: [0] } } }
          return 1
        }
        yield { at: 'start', say: `Think of ${all === 1 ? '1 barrel, still empty' : `${all} barrels, all empty`}. Each bar will show how many barrels come by an amount.`, vars: { sum: 0 }, bars: { cells: [all], tone: { now: [0] } } }
        let sum = 0
        for (let x = 1; x <= last; x++) {
          const enters = x - 1 < enough, leaves = x > stroke, old = sum, inn = at[x - 1], out = at[x - 1 - stroke]
          sum += (enters ? inn : 0) - (leaves ? out : 0)
          const one = (n, a, b) => (n === 1 ? a : b)
          const comes = `the ${inn} with ${x - 1} ${one(inn, 'comes', 'come')} in`, falls = `the ${out} with ${x - 1 - stroke} ${one(out, 'falls', 'fall')} out`
          const how = x === 1 ? 'only the empty ones, blue, are one stroke away' : enters && leaves ? `${comes}, ${falls}, now too far away. ${old} + ${inn} - ${out} = ${sum}` : enters ? `${comes}, one stroke away like the other blue ones. ${old} + ${inn} = ${sum}` : `the ${inn} with ${x - 1} ${one(inn, 'has', 'have')} stopped and ${one(inn, 'does', 'do')} not come in. ${leaves ? `T${falls.slice(1)}. ${old} - ${out} = ${sum}` : `It stays at ${sum}`}`
          yield {
            at: [...(enters ? ['in'] : []), ...(leaves ? ['out'] : []), 'mean'], say: `${litre(x)}: ${how}. ${partOf(stroke, sum)} is ${at[x]}.`, vars: { litres: x, sum },
            bars: { cells: at.slice(0, x + 1), tone: { now: [x], pair: range(Math.max(0, x - stroke), Math.min(x, enough)), kept: range(enough, x), gone: range(0, Math.max(0, x - stroke)) } },
          }
        }
        yield { at: 'end', say: fits.length ? `From ${enough} on the pumps have stopped. The barrel holds ${room}, so ${fits.length > 1 ? `${fits.map((x) => at[x]).join(' + ')} = ${good}` : good} of ${all} do not spill: ${six(good / all)}.` : `From ${enough} on the pumps have stopped, but the barrel holds only ${room}. Every one spills: 0.`, vars: { sum }, bars: { cells: at, tone: { good: fits, bad: spills } } }
        return good / all
      },
      code: {
        python: `
def chance_of_no_spill(enough, stroke, room):
    chance, total = [1.0], 0.0                       #@ start
    for litres in range(1, enough + stroke):
        if litres - 1 < enough:
            total += chance[litres - 1]              #@ in
        if litres > stroke:
            total -= chance[litres - 1 - stroke]     #@ out
        chance.append(total / stroke)                #@ mean
    return sum(chance[enough:room + 1])              #@ end
`,
        js: `
function chanceOfNoSpill(enough, stroke, room) {
  const chance = [1];
  let sum = 0;                                       //@ start
  for (let litres = 1; litres < enough + stroke; litres++) {
    if (litres - 1 < enough) sum += chance[litres - 1];   //@ in
    if (litres > stroke) sum -= chance[litres - 1 - stroke];   //@ out
    chance.push(sum / stroke);                       //@ mean
  }
  return chance.slice(enough, room + 1).reduce((a, b) => a + b, 0);   //@ end
}
`,
        java: `
class Solution {
  static double chanceOfNoSpill(int enough, int stroke, int room) {
    double[] chance = new double[enough + stroke];
    chance[0] = 1;
    double sum = 0;                                  //@ start
    for (int litres = 1; litres < chance.length; litres++) {
      if (litres - 1 < enough) sum += chance[litres - 1];   //@ in
      if (litres > stroke) sum -= chance[litres - 1 - stroke];   //@ out
      chance[litres] = sum / stroke;                 //@ mean
    }
    double good = 0;
    for (int i = enough; i < chance.length && i <= room; i++) good += chance[i];
    return good;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

double chanceOfNoSpill(int enough, int stroke, int room) {
  vector<double> chance(enough + stroke, 0.0);
  chance[0] = 1;
  double sum = 0;                                    //@ start
  for (int litres = 1; litres < enough + stroke; litres++) {
    if (litres - 1 < enough) sum += chance[litres - 1];   //@ in
    if (litres > stroke) sum -= chance[litres - 1 - stroke];   //@ out
    chance[litres] = sum / stroke;                   //@ mean
  }
  double good = 0;
  for (int i = enough; i < enough + stroke && i <= room; i++) good += chance[i];
  return good;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the pump go on when there is enough',
      js: `
function chanceOfNoSpill(enough, stroke, room) {
  const chance = [1];
  let sum = 0;
  for (let litres = 1; litres < enough + stroke; litres++) {
    sum += chance[litres - 1];
    if (litres > stroke) sum -= chance[litres - 1 - stroke];
    chance.push(sum / stroke);
  }
  return chance.slice(enough, room + 1).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Takes all amounts at the end as equally likely',
      js: `
function chanceOfNoSpill(enough, stroke, room) {
  return room < enough ? 0 : Math.min(stroke, room - enough + 1) / stroke;
}
`,
    },
    {
      name: 'Counts the rows of strokes instead of their chances',
      js: `
function chanceOfNoSpill(enough, stroke, room) {
  const rows = Array(enough + stroke).fill(0);
  rows[0] = 1;
  for (let litres = 0; litres < enough; litres++) {
    for (let more = 1; more <= stroke; more++) rows[litres + more] += rows[litres];
  }
  const add = (list) => list.reduce((a, b) => a + b, 0);
  return add(rows.slice(enough, room + 1)) / add(rows.slice(enough));
}
`,
    },
    {
      name: 'Never lets an amount fall out of the sum',
      js: `
function chanceOfNoSpill(enough, stroke, room) {
  const chance = [1];
  let sum = 0;
  for (let litres = 1; litres < enough + stroke; litres++) {
    if (litres - 1 < enough) sum += chance[litres - 1];
    chance.push(sum / stroke);
  }
  return chance.slice(enough, room + 1).reduce((a, b) => a + b, 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Sharing out barrels that have stopped', text: 'An amount that is enough must not send anything on. Otherwise barrels are counted twice, and the chance can even grow beyond 1.', wrong: 'Lets the pump go on when there is enough', shows: { enough: 2, stroke: 2, room: 3 } },
    { title: 'Taking the last amounts as equally likely', text: 'All strokes are equally likely, but the amounts at the end are not. There are more ways to stop at 4 litres than at 6. Only the largest stroke from 3 leads to 6.', wrong: 'Takes all amounts at the end as equally likely', shows: { enough: 2, stroke: 2, room: 2 } },
    { title: 'Counting rows of strokes', text: 'The row 1, 1 and the single stroke 2 both end at 2 litres. But with strokes up to 2 litres half of all barrels get the 2 at once, and only a quarter get 1 twice. A long row is rarer than a short one, so counting rows is not enough.', wrong: 'Counts the rows of strokes instead of their chances', shows: { enough: 2, stroke: 2, room: 2 } },
    { title: 'Forgetting what is too far away', text: 'With strokes up to 3 litres nobody comes from 0 to 4 at once. The 0 has to leave the sum when it is the turn of the 4.', wrong: 'Never lets an amount fall out of the sum', shows: { enough: 2, stroke: 1, room: 2 } },
    { title: 'Nothing is needed', text: 'If 0 litres are enough, the pump makes no stroke at all, and the chance is 1. The empty barrel must not come into the sum then, or strokes are counted that never happen.' },
  ],
  questions: [
    { q: 'Why do all numbers together make more than 81?', a: 'A barrel is counted at every amount it comes to. With the strokes 1, 2 and 2 that is at 0, 1, 3 and 5. Only from `enough` on each barrel shows up once, because there it stops. So only these numbers add up to all barrels: 37 + 28 + 16 = 81.' },
    { q: 'Which amount does the pump come to most often?', a: 'After the empty barrel it is the largest stroke itself. With strokes up to 6 litres the chance to come to exactly 6 is about 0.36: one stroke can do it, and many small ones can as well. For 7 the chance is only 0.25.' },
    { q: 'What happens after many litres?', a: 'The numbers level out. A stroke of 1 to 6 litres brings 3.5 on average, so of all amounts about one in 3.5 is hit. That is 2 / 7, about 0.286. For exactly 20 litres it is 0.2856 already.' },
    { q: 'What if some strokes are more likely than others?', a: 'Then each amount before counts with a different weight, and a sum that slides along does not fit any more. Sharing out still works: give each part its own size.' },
    { q: 'Does the sum get inexact on the way?', a: 'A little. A computer keeps about 16 digits, and each step may be off in the last one. Over 100,000 steps this stays far below a millionth, which is all that is asked for.' },
    { q: 'How is that different from throwing dice?', a: 'With a fixed number of dice every row of throws has the same length, and you can count rows. Here nobody knows how many strokes there will be. A row stops as soon as there is enough.' },
  ],
  related: ['ways-to-throw-a-sum', 'a-very-long-staircase', 'largest-sum-of-k-neighbours'],
}
