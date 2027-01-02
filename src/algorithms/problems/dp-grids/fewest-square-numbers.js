const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const patch = (n) => (n === 1 ? '1 patch' : `${n} patches`)
const isSquare = (x) => Number.isInteger(Math.sqrt(x))
// Heaps of patches side by side. Each is laid as a square, as far as it goes: `lack` marks what is missing to a full one
const cloth = (heaps) => {
  const all = heaps.map(({ n, wide = Math.ceil(Math.sqrt(n)), ...h }) => ({ n, wide, high: h.lack ? wide : Math.ceil(n / wide), ...h }))
  const high = Math.max(1, ...all.map((h) => h.high)), rows = upTo(high).map(() => []), tone = {}
  const mark = (t, q) => { (tone[t] ??= []).push(q) }
  for (const h of all) for (const c of upTo(h.wide)) {
    const at = rows[0].length
    upTo(high).forEach((r) => { rows[r].push(''); const i = r * h.wide + c; mark(i < h.n ? h.tone : h.lack && r < h.high ? 'bad' : 'gone', [r, at]) })
  }
  return { rows, tone }
}
// The fewest squares for each number from 0 up, and the side of the last one
const table = (n) => {
  const fewest = [0], side = [0]
  for (let v = 1; v <= n; v++) { fewest[v] = Infinity; for (let k = 1; k * k <= v; k++) if (fewest[v - k * k] + 1 < fewest[v]) { fewest[v] = fewest[v - k * k] + 1; side[v] = k } }
  return { fewest, side }
}
const sidesOf = (n, side) => { const out = []; for (let v = n; v; v -= side[v] ** 2) out.push(side[v]); return out.sort((a, b) => b - a) }
const TONES = ['pair', 'kept', 'good', 'now']
const blankets = (sides) => cloth(sides.map((s, i) => ({ n: s * s, tone: TONES[i % 4] })))
const sum = (sides) => sides.map((s) => s * s).join(' + ')

export default {
  rank: 516,
  title: 'Fewest square numbers that add up to n',
  known: ["Lagrange's four-square theorem"],
  also: ['perfect squares', 'write a number as a sum of squares'],
  level: 'medium',
  sections: ['numbers'],
  tags: ['dynamic programming', 'maths', 'remainders'],
  topics: ['dp-knapsack'],
  about: 'Write a number as a sum of 1, 4, 9, 16 and so on, with as few of them as possible. The answer is never above four.',

  task: [
    'A sewing group has cut `patches` pieces of cloth, all of the same size. It sews them into square blankets: one with a side of 1 takes 1 patch, one with a side of 2 takes 4, one with a side of 3 takes 9, and so on.',
    'Every patch has to be used, and there may be several blankets of the same size. Return the smallest number of blankets.',
  ],
  call: {
    name: 'fewestBlankets',
    takes: { patches: { type: 'int', label: 'Patches', min: 1, max: 10000000, most: 30 } },
    gives: 'int',
  },
  examples: [
    { in: { patches: 12 }, out: 3, why: '4 + 4 + 4 = 12. Beginning with the largest blanket gives 9 + 1 + 1 + 1, and that is one more.' },
    { in: { patches: 28 }, out: 4, why: '9 + 9 + 9 + 1 = 28, and 25 + 1 + 1 + 1 as well. Three blankets are not possible.' },
    { in: { patches: 18 }, out: 2, why: 'Two blankets with a side of 3: 9 + 9 = 18.' },
    { in: { patches: 25 }, out: 1, why: 'All patches together make one blanket with a side of 5.' },
  ],
  limits: [
    { is: '1 to 10,000,000 patches', so: 'A table with an entry for each smaller number would need more than ten billion steps. The largest blanket has a side of 3,162.' },
  ],
  hints: [
    'Suppose you knew the answer for every smaller number. Which blanket could be the last one, and how many patches are left without it?',
    'Work out the answers for 1 to 30 by hand or by program. What is the largest one that ever comes up?',
    'Every number is a sum of four squares. So only three questions are left: does one do, do two do, do three do? What remainders can three squares have when you divide by 8?',
  ],
  asks: {
    views: { cloth: { type: 'grid', label: 'patches, a colour for each blanket', look: 'map' } },
    *steps() {
      yield { say: 'The group has 12 patches. All of them are to be sewn into square blankets.', cloth: cloth([{ n: 12, wide: 6, tone: 'now' }]) }
      yield { say: 'One blanket of 3 by 4 patches would use them all, but it is no square.', cloth: cloth([{ n: 12, wide: 4, tone: 'bad' }]) }
      yield { say: 'A square of 9 patches alone does not do either: 3 patches are left over.', cloth: cloth([{ n: 9, tone: 'pair' }, { n: 3, wide: 1, tone: 'bad' }]) }
      yield { say: 'If these 3 become blankets of one patch each, everything is used. That makes 4 blankets.', cloth: blankets([3, 1, 1, 1]) }
      yield { say: 'Three blankets of 4 patches use up all 12 as well. Two are never enough here, so return 3.', cloth: blankets([2, 2, 2]) }
    },
  },
  hidden: [
    { name: 'One patch', in: { patches: 1 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Two equal blankets', in: { patches: 2 }, breaks: 'Code that uses each size of blanket only once.', catches: ['Uses each size of blanket only once'] },
    { name: 'The first number that needs four', in: { patches: 7 }, breaks: 'Code that believes that three are always enough.', catches: ['Believes that three are always enough', 'Uses each size of blanket only once'] },
    { name: 'Four times 15', in: { patches: 60 }, breaks: 'Code that looks at the rest by 8 without dividing by 4 first.', catches: ['Looks at the rest by 8 without dividing by 4 first', 'Believes that three are always enough', 'Uses each size of blanket only once'] },
    { name: 'Sixteen times 7', in: { patches: 112 }, breaks: 'Code that always sews the largest blanket that still fits, or that looks at the rest by 8 without dividing by 4 first.', catches: ['Always sews the largest blanket that still fits', 'Looks at the rest by 8 without dividing by 4 first', 'Believes that three are always enough', 'Uses each size of blanket only once'] },
    { name: 'Two large equal blankets', in: { patches: 200 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'One less than a square', in: { patches: 8 }, breaks: 'Code that uses each size of blanket only once.', catches: ['Uses each size of blanket only once'] },
    { name: 'A square that leaves rest 1', in: { patches: 169 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Two very different blankets', in: { patches: 901 }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Random, size 10,000,000', size: 10000000, make: 'random', breaks: 'Ways that are right but too slow. “The answer for every smaller number first” runs out of time here.', catches: ['every-smaller-number-first', 'Always sews the largest blanket that still fits'] },
    { name: 'Hardest, size 10,000,000', size: 10000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “The answer for every smaller number first” runs out of time here.', catches: ['every-smaller-number-first', 'Always sews the largest blanket that still fits', 'Believes that three are always enough'] },
  ],
  random: (r, n) => ({ patches: n ?? r.int(1, 30) }),
  worst: (n) => ({ patches: n - (n % 8) - 1 }),

  approaches: [
    {
      id: 'every-smaller-number-first',
      name: 'The answer for every smaller number first',
      time: 'O(n√n)', space: 'O(n)',
      cost: 'n is the number of patches. For each number up to n every blanket that fits is tried as the last one, and there are at most √n sizes.',
      idea: [
        'Take away one blanket. What is left is a smaller number of patches, and it should be sewn into as few blankets as possible too. So the answer for a number is one more than the best answer among the numbers you can get to by taking a square away.',
        'Work upwards from 0, which needs no blanket. Then all the smaller answers are written down when they are needed.',
      ],
      right: 'In any best solution there is some blanket. Without it the rest is a solution for `v - k * k` patches, and it cannot be improved, otherwise the whole could be. Every size `k` that fits is tried, so the right one is among them.',
      use: 'When the answers for many numbers are wanted, or when the allowed sizes are not all squares. For a single large number it does far too much.',
      views: { fewest: { type: 'grid', label: 'fewest blankets for 0, 1, 2 …, six in a row' }, cloth: { type: 'grid', label: 'the patches of this number', look: 'map' } },
      *steps({ patches: n }) {
        const { fewest, side } = table(n), cell = (v) => [Math.floor(v / 6), v % 6], known = upTo(n + 1).map(() => '')
        const draw = (at, say, vars, v, tone = {}, from = []) => ({ at, say, vars, fewest: { rows: upTo(Math.ceil((n + 1) / 6)).map((r) => known.slice(6 * r, 6 * r + 6)), left: upTo(Math.ceil((n + 1) / 6)).map((r) => 6 * r), tone, arrows: from.map((f) => [cell(f), cell(v)]) }, ...(v && { cloth: blankets(sidesOf(v, side)) }) })
        known[0] = 0
        yield { ...draw('begin', 'A cell says how many blankets that many patches need at least. The first one is for 0 patches, and they need 0 blankets.', {}, 0, { good: [[0, 0]] }), cloth: { rows: [['']], tone: { gone: [[0, 0]] } } }
        for (let v = 1; v <= n; v++) {
          const sides = upTo(Math.floor(Math.sqrt(v))).map((k) => k + 1), rests = sides.map((k) => v - k * k), k = side[v]
          known[v] = fewest[v]
          const say = sides.length === 1 ? `${patch(v)}: only a blanket of 1 patch fits. It leaves ${v - 1}, which ${fewest[v - 1] === 1 ? 'takes 1 blanket' : `take ${fewest[v - 1]}`}. So ${fewest[v]}.`
            : `${v} patches: a last blanket of ${spoken(sides.map((s) => s * s), 'or')} leaves ${spoken(rests, 'or')}. They need ${spoken(rests.map((r) => fewest[r]))}. Take ${k * k}: ${fewest[v - k * k]} + 1 = ${fewest[v]}.`
          yield draw('last', say, { v, k }, v, { pair: rests.map(cell), good: [cell(v)] }, [v - k * k])
        }
        yield draw('end', `The last cell is the one for ${patch(n)}: ${sum(sidesOf(n, side))}${fewest[n] > 1 ? ` = ${n}` : ''}. Return ${fewest[n]}.`, {}, n, { good: [cell(n)] })
        return fewest[n]
      },
      code: {
        python: `
def fewest_blankets(patches):
    fewest = [0]                                     #@ begin
    for v in range(1, patches + 1):
        best = v
        k = 1
        while k * k <= v:
            best = min(best, fewest[v - k * k] + 1)   #@ last
            k += 1
        fewest.append(best)
    return fewest[patches]                           #@ end
`,
        js: `
function fewestBlankets(patches) {
  const fewest = [0];                                //@ begin
  for (let v = 1; v <= patches; v++) {
    let best = v;
    for (let k = 1; k * k <= v; k++) {
      best = Math.min(best, fewest[v - k * k] + 1);  //@ last
    }
    fewest.push(best);
  }
  return fewest[patches];                            //@ end
}
`,
        java: `
class Solution {
  static int fewestBlankets(int patches) {
    int[] fewest = new int[patches + 1];             //@ begin
    for (int v = 1; v <= patches; v++) {
      int best = v;
      for (int k = 1; k * k <= v; k++) {
        best = Math.min(best, fewest[v - k * k] + 1);   //@ last
      }
      fewest[v] = best;
    }
    return fewest[patches];                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestBlankets(int patches) {
  vector<int> fewest(patches + 1, 0);                //@ begin
  for (int v = 1; v <= patches; v++) {
    int best = v;
    for (int k = 1; k * k <= v; k++) {
      best = min(best, fewest[v - k * k] + 1);       //@ last
    }
    fewest[v] = best;
  }
  return fewest[patches];                            //@ end
}
`,
      },
    },
    {
      id: 'test-for-one-two-three',
      name: 'Four always do, so test for one, two and three',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of patches. For three blankets there are √n sizes for the first one and √n for the second. The third one is not searched for, it is checked. √n · √n = n.',
      idea: [
        'Joseph-Louis Lagrange proved in 1770 that every number is a sum of at most four squares. So the answer is 1, 2, 3 or 4, and nothing has to be known about smaller numbers.',
        'One: is n a square itself? Two: take away one square and ask whether the rest is one. Three: take away two and ask the same of the rest. If all that fails, the answer is 4. For three, let the second blanket be at least as large as the first, so that no pair is tried twice.',
      ],
      right: 'One comes before two and two before three, and each time every possible choice is tried: the last blanket is fixed by the others. So the first yes is the smallest number. If there is no yes, only four is left, by the theorem.',
      use: 'For a single number up to some millions. It keeps no table, and it finds the blankets themselves on the way.',
      views: { cloth: { type: 'grid', label: 'chosen blankets, and the rest laid as a square', look: 'map' } },
      *steps({ patches: n }) {
        const lay = (sides, rest) => cloth([...sides.map((s, i) => ({ n: s * s, tone: TONES[i] })), { n: rest, tone: isSquare(rest) ? 'good' : 'now', lack: true }])
        const draw = (at, say, vars, sides, rest) => ({ at, say, vars, cloth: lay(sides, rest) })
        const lacks = (rest) => { const s = Math.ceil(Math.sqrt(rest)); return `${patch(s * s - rest)} short of ${s * s}` }
        yield draw(isSquare(n) ? ['one', 'yes-one'] : 'one', isSquare(n) ? `One blanket? ${n} patches make a full square with a side of ${Math.sqrt(n)}. Return 1.` : `One blanket? Laid as a square, ${patch(n)} leave a gap: ${lacks(n)}. So one is not enough.`, { rest: n }, [], n)
        if (isSquare(n)) return 1
        for (let a = 1; a * a < n; a++) {
          const rest = n - a * a
          yield draw(isSquare(rest) ? ['two', 'yes-two'] : 'two', isSquare(rest) ? `Two? ${a * a} and ${rest} patches: both are full squares. Return 2.` : `Two? Take ${a * a} away, ${rest} ${rest === 1 ? 'is' : 'are'} left. That is ${lacks(rest)}, no square.`, { a, rest }, [a], rest)
          if (isSquare(rest)) return 2
        }
        for (let a = 1; a * a < n; a++) for (let b = a; a * a + b * b < n; b++) {
          const rest = n - a * a - b * b
          yield draw(isSquare(rest) ? ['first', 'three', 'yes-three'] : ['first', 'three'], isSquare(rest) ? `Three? ${a * a}, ${b * b} and ${rest} patches: all three are full squares. Return 3.` : `Three? Without ${a * a} and ${b * b} there ${rest === 1 ? 'is' : 'are'} ${rest} left, ${lacks(rest)}.`, { a, b, rest }, [a, b], rest)
          if (isSquare(rest)) return 3
        }
        yield { ...draw('four', `No choice of one, two or three was right. Four always are enough, here ${sum(sidesOf(n, table(n).side))}. Return 4.`, {}, [], n), cloth: blankets(sidesOf(n, table(n).side)) }
        return 4
      },
      code: {
        python: `
from math import isqrt

def fewest_blankets(patches):
    def square(x):
        return isqrt(x) ** 2 == x

    if square(patches):                                #@ one
        return 1                                       #@ yes-one
    top = isqrt(patches)
    for a in range(1, top + 1):
        if square(patches - a * a):                    #@ two
            return 2                                   #@ yes-two
    for a in range(1, top + 1):                        #@ first
        rest = patches - a * a
        for b in range(a, isqrt(rest) + 1):
            if b * b < rest and square(rest - b * b):  #@ three
                return 3                               #@ yes-three
    return 4                                           #@ four
`,
        js: `
function fewestBlankets(patches) {
  const square = (x) => Number.isInteger(Math.sqrt(x));
  if (square(patches)) return 1;                     //@ one yes-one
  for (let a = 1; a * a < patches; a++) {
    if (square(patches - a * a)) return 2;           //@ two yes-two
  }
  for (let a = 1; a * a < patches; a++) {            //@ first
    const rest = patches - a * a;
    for (let b = a; b * b < rest; b++) {
      if (square(rest - b * b)) return 3;            //@ three yes-three
    }
  }
  return 4;                                          //@ four
}
`,
        java: `
class Solution {
  static boolean square(int x) {
    int side = (int) Math.sqrt(x);
    return side * side == x;
  }

  static int fewestBlankets(int patches) {
    if (square(patches)) return 1;                   //@ one yes-one
    for (int a = 1; a * a < patches; a++) {
      if (square(patches - a * a)) return 2;         //@ two yes-two
    }
    for (int a = 1; a * a < patches; a++) {          //@ first
      int rest = patches - a * a;
      for (int b = a; b * b < rest; b++) {
        if (square(rest - b * b)) return 3;          //@ three yes-three
      }
    }
    return 4;                                        //@ four
  }
}
`,
        cpp: `
#include <cmath>
using namespace std;

bool square(int x) {
  int side = sqrt(x);
  return side * side == x;
}

int fewestBlankets(int patches) {
  if (square(patches)) return 1;                     //@ one yes-one
  for (int a = 1; a * a < patches; a++) {
    if (square(patches - a * a)) return 2;           //@ two yes-two
  }
  for (int a = 1; a * a < patches; a++) {            //@ first
    int rest = patches - a * a;
    for (int b = a; b * b < rest; b++) {
      if (square(rest - b * b)) return 3;            //@ three yes-three
    }
  }
  return 4;                                          //@ four
}
`,
      },
    },
    {
      id: 'a-rule-for-three',
      name: 'A rule tells which numbers need four',
      time: 'O(√n)', space: 'O(1)',
      cost: 'n is the number of patches. Dividing by 4 takes few steps, and the remainder tells at once whether three are enough. Only the test for two squares needs a loop, with at most √n sizes.',
      idea: [
        'One and two are tested as before, that is quick. What remains is the question: three or four? Divide a square by 8, and the rest is 0, 1 or 4, never anything else. Try all sums of three such rests: 0 to 6 come up, 7 does not. So a number that leaves the rest 7 cannot be a sum of three squares and needs four.',
        'If the number can be divided by 4, a sum of three squares only works when all three sides are even. Then you may halve all sides, which divides the number by 4. So divide by 4 as long as it goes, and look at the rest by 8 after that. All other numbers do with three.',
      ],
      right: 'That the rest 7 needs four is seen from the table of rests. The other direction is much harder: Adrien-Marie Legendre proved around 1798 that every number which does not become one with the rest 7 is a sum of three squares. So the rest decides between three and four, and nothing has to be tried for it.',
      use: 'For one single number, also a very large one. For 10 million patches it takes a few thousand steps. The idea with rests often tells what is impossible before any search begins.',
      views: { rests: { type: 'grid', label: 'which rests by 8 can a sum of squares have?' }, cloth: { type: 'grid', label: 'one square and the rest', look: 'map' } },
      *steps({ patches: n }) {
        const own = [0, 1, 4], sums = [own]
        while (sums.length < 3) sums.push([...new Set(sums.at(-1).flatMap((x) => own.map((y) => (x + y) % 8)))])
        const rests = (many, tone = {}) => ({ rows: upTo(3).map((k) => upTo(8).map((r) => (k < many ? (sums[k].includes(r) ? r : '') : ''))), top: upTo(8), left: ['one', 'two', 'three'], tone })
        const marked = (k) => sums[k].map((r) => [k, r])
        const draw = (at, say, vars, tone) => ({ at, say, vars, ...(tone && { rests: rests(3, tone) }) })
        const lay = (sides, rest) => cloth([...sides.map((s) => ({ n: s * s, tone: 'pair' })), { n: rest, tone: isSquare(rest) ? 'good' : 'now', lack: true }])
        yield { ...draw(isSquare(n) ? ['one', 'yes-one'] : 'one', isSquare(n) ? `One: ${n} patches make a full square. Return 1.` : `One: laid as a square, ${patch(n)} leave a gap. So one is not enough.`, { rest: n }), rests: rests(0), cloth: lay([], n) }
        if (isSquare(n)) return 1
        for (let a = 1; a * a < n; a++) {
          const rest = n - a * a
          yield { ...draw(isSquare(rest) ? ['two', 'yes-two'] : 'two', `Two: take ${a * a} away, ${rest} ${rest === 1 ? 'is' : 'are'} left. ${isSquare(rest) ? 'That is a square too. Return 2.' : 'That is no square.'}`, { a, rest }), cloth: lay([a], rest) }
          if (isSquare(rest)) return 2
        }
        yield { ...draw('seven', 'Three or four? Do not try, look at rests. Divide 1, 4, 9, 16, 25 or any other square by 8: the rest is always 0, 1 or 4.', {}), rests: rests(1, { pair: marked(0) }), cloth: lay([], n) }
        yield { ...draw('seven', 'Add two such rests: 1 + 4 leaves 5, 4 + 4 leaves 0. With two squares the rests 3, 6 and 7 never come up.', {}), rests: rests(2, { pair: marked(1) }) }
        yield draw('seven', 'Three squares reach every rest except 7. So a number with the rest 7 needs four blankets.', {}, { pair: marked(2), bad: [[2, 7]] })
        let m = n
        while (m % 4 === 0) {
          m /= 4
          yield draw('halve', `${4 * m} can be divided by 4. Then three squares only work with even sides. Halve all sides: the question is the same for ${m}.`, { m }, { pair: marked(2), bad: [[2, 7]] })
        }
        const r = m % 8, all = sidesOf(n, table(n).side), four = r === 7
        yield { ...draw(four ? ['seven', 'four'] : 'end', four ? `${m} leaves the rest 7 by 8, and three squares never do that. So four: ${sum(all)} = ${n}. Return 4.` : `${m} leaves the rest ${r} by 8, not 7. So three are enough, and one or two were not: ${sum(all)} = ${n}. Return 3.`, { m, rest: r }, { [four ? 'bad' : 'good']: [[2, r]] }), cloth: blankets(all) }
        if (four) return 4
        return 3
      },
      code: {
        python: `
from math import isqrt

def fewest_blankets(patches):
    def square(x):
        return isqrt(x) ** 2 == x

    if square(patches):                              #@ one
        return 1                                     #@ yes-one
    for a in range(1, isqrt(patches) + 1):
        if square(patches - a * a):                  #@ two
            return 2                                 #@ yes-two
    m = patches
    while m % 4 == 0:
        m //= 4                                      #@ halve
    if m % 8 == 7:                                   #@ seven
        return 4                                     #@ four
    return 3                                         #@ end
`,
        js: `
function fewestBlankets(patches) {
  const square = (x) => Number.isInteger(Math.sqrt(x));
  if (square(patches)) return 1;                     //@ one yes-one
  for (let a = 1; a * a < patches; a++) {
    if (square(patches - a * a)) return 2;           //@ two yes-two
  }
  let m = patches;
  while (m % 4 === 0) m /= 4;                        //@ halve
  if (m % 8 === 7) return 4;                         //@ seven four
  return 3;                                          //@ end
}
`,
        java: `
class Solution {
  static boolean square(int x) {
    int side = (int) Math.sqrt(x);
    return side * side == x;
  }

  static int fewestBlankets(int patches) {
    if (square(patches)) return 1;                   //@ one yes-one
    for (int a = 1; a * a < patches; a++) {
      if (square(patches - a * a)) return 2;         //@ two yes-two
    }
    int m = patches;
    while (m % 4 == 0) m /= 4;                       //@ halve
    if (m % 8 == 7) return 4;                        //@ seven four
    return 3;                                        //@ end
  }
}
`,
        cpp: `
#include <cmath>
using namespace std;

bool square(int x) {
  int side = sqrt(x);
  return side * side == x;
}

int fewestBlankets(int patches) {
  if (square(patches)) return 1;                     //@ one yes-one
  for (int a = 1; a * a < patches; a++) {
    if (square(patches - a * a)) return 2;           //@ two yes-two
  }
  int m = patches;
  while (m % 4 == 0) m /= 4;                         //@ halve
  if (m % 8 == 7) return 4;                          //@ seven four
  return 3;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always sews the largest blanket that still fits',
      js: `
function fewestBlankets(patches) {
  let count = 0;
  while (patches > 0) { patches -= Math.floor(Math.sqrt(patches)) ** 2; count++; }
  return count;
}
`,
    },
    {
      name: 'Looks at the rest by 8 without dividing by 4 first',
      js: `
function fewestBlankets(patches) {
  const square = (x) => Number.isInteger(Math.sqrt(x));
  if (patches % 8 === 7) return 4;
  if (square(patches)) return 1;
  for (let a = 1; a * a < patches; a++) if (square(patches - a * a)) return 2;
  return 3;
}
`,
    },
    {
      name: 'Believes that three are always enough',
      js: `
function fewestBlankets(patches) {
  const square = (x) => Number.isInteger(Math.sqrt(x));
  if (square(patches)) return 1;
  for (let a = 1; a * a < patches; a++) if (square(patches - a * a)) return 2;
  return 3;
}
`,
    },
    {
      name: 'Uses each size of blanket only once',
      js: `
function fewestBlankets(patches) {
  const fewest = new Array(patches + 1).fill(Infinity);
  fewest[0] = 0;
  for (let k = 1; k * k <= patches; k++) for (let v = patches; v >= k * k; v--) fewest[v] = Math.min(fewest[v], fewest[v - k * k] + 1);
  return fewest[patches];
}
`,
    },
  ],
  mistakes: [
    { title: 'Beginning with the largest square', text: 'The largest square can leave a rest that is hard to fill. For 18 it takes 16 and then needs two blankets of one patch, while 9 + 9 does with two.', wrong: 'Always sews the largest blanket that still fits', shows: { patches: 18 } },
    { title: 'Forgetting the factor 4', text: '28 leaves the rest 4 by 8 and looks harmless. But 28 is 4 · 7, and what holds for 7 holds for 28 too: with halved sides it is the same question.', wrong: 'Looks at the rest by 8 without dividing by 4 first', shows: { patches: 28 } },
    { title: 'Hoping that three always do', text: 'Most numbers need at most three, about one in six needs four. Trying a few examples such as 3, 6 or 11 does not show it.', wrong: 'Believes that three are always enough', shows: { patches: 15 } },
    { title: 'Taking each square only once', text: 'Several blankets may have the same size. Whoever goes through the sizes and through the table from right to left uses each one at most once.', wrong: 'Uses each size of blanket only once', shows: { patches: 8 } },
  ],
  questions: [
    { q: 'Which numbers need four squares?', a: 'Those that leave the rest 7 by 8 after you have divided by 4 as often as possible: 7, 15, 23, 28, 31, 39, 47, 55, 60 and so on. Mathematicians write them as 4 to the power of a, times 8 · b + 7.' },
    { q: 'Is this the same as paying with the fewest coins?', a: 'The table is: the coins would be 1, 4, 9, 16 and so on. The difference is what is known about squares. For any set of coins there is no bound such as four, and no rule that replaces the search.' },
    { q: 'How do I get the squares and not only their number?', a: 'In the table, remember for each number the square that was taken last, and follow it down to 0. In the test for one, two and three you hold them in your hands when the answer is yes.' },
    { q: 'When does a number do with two squares?', a: 'Split it into prime numbers. It is a sum of two squares, 0 allowed, if every prime that leaves the rest 3 by 4 occurs an even number of times. 18 is 2 · 3 · 3, so it works. 12 is 2 · 2 · 3, and the single 3 rules it out.' },
    { q: 'What about cubes instead of squares?', a: 'For 1, 8, 27 and so on nine are always enough, and 23 really needs nine: 8 + 8 and seven times 1. There is no short rule as for squares, so the table is the usual way.' },
  ],
  related: ['pay-with-the-fewest-coins', 'whole-square-root'],
}
