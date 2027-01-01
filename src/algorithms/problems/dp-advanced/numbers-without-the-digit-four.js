const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']
// The smallest and the largest number with so many digits. 0 is a number with one digit.
const first = (d) => (d === 1 ? 0 : 10 ** (d - 1))
const last = (d) => 10 ** d - 1
const prints = (x, broken) => !String(x).includes(String(broken))
const KEYS = { type: 'row', label: 'the ten stamps', index: false }

export default {
  rank: 21001,
  title: 'Numbers without the digit four',
  known: ['product rule of counting'],
  also: ['count numbers that do not contain a digit', 'numbers without the digit 4', 'integers without digit 9'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-advanced': 'before-the-large-tables', numbers: 'digits' },
  tags: ['counting', 'digit by digit', 'maths'],
  topics: [],
  about: 'One of ten number stamps is lost. Count the numbers with exactly d digits that can still be stamped without it.',

  task: [
    'For raffle tickets you have ten stamps, one for each digit from 0 to 9. The stamp `lost` cannot be found, often it is the 4. You can use every other stamp as often as you like.',
    'Return how many whole numbers with exactly `digits` digits can still be stamped. As always, a number does not begin with a 0. Only the number 0 itself does, and it has one digit.',
  ],
  call: {
    name: 'stampable',
    takes: {
      digits: { type: 'int', label: 'Number of digits', min: 1, max: 16, most: 4 },
      lost: { type: 'int', label: 'Lost stamp', min: 0, max: 9, most: 9 },
    },
    gives: 'long',
  },
  examples: [
    { in: { digits: 3, lost: 4 }, out: 648, why: 'The first digit can be 1, 2, 3, 5, 6, 7, 8 or 9. At the other two places the 0 is allowed as well. That makes 8 · 9 · 9.' },
    { in: { digits: 2, lost: 0 }, out: 81, why: 'No number begins with a 0 anyway. So 9 digits are left at the first place and 9 at the second.' },
    { in: { digits: 1, lost: 7 }, out: 9, why: 'The numbers 0 to 9 without the 7.' },
  ],
  limits: [
    { is: '1 to 16 digits', so: 'There are 9,000,000,000,000,000 numbers with 16 digits. Nobody can look at each of them.' },
    { is: 'The lost stamp is a digit from 0 to 9', so: 'Up to 1,853,020,188,851,841 numbers are left. That needs 64 bits.' },
  ],
  hints: [
    'Stamp a number from left to right. How many stamps can you choose from at the first place, and how many at the second?',
    'Does your choice at the second place depend on the first one? If not, what do you do with the two counts?',
    'Two cases are different. What changes at the first place if the lost stamp is the 0? And which number with one digit begins with a 0?',
  ],
  asks: {
    views: { number: { type: 'row', label: 'a number with three digits', index: false }, stamps: KEYS },
    *steps({ digits: d, lost }) {
      const show = (say, x, tone) => ({ say, number: { cells: x, tone: { [tone]: tone === 'bad' ? range(0, x.length).filter((i) => x[i] === String(lost) || (!i && x[i] === '0')) : range(0, x.length) } }, stamps: { cells: range(0, 10), tone: { gone: [lost] } } })
      yield show(`The stamp ${lost} is lost. Numbers with ${d} digits are wanted, and 275 can be stamped.`, '275', 'good')
      yield show('533 works too. You can use a stamp more than once.', '533', 'good')
      yield show('149 does not work, for it has a 4 in the middle.', '149', 'bad')
      yield show('038 is no number with three digits. Nobody writes 38 like that.', '038', 'bad')
      yield show('But 380 is one. Behind the first place a 0 is fine.', '380', 'good')
      yield show('From 100 to 999 there are 900 numbers, and 648 of them can be stamped. Return 648.', '999', 'good')
    },
  },
  hidden: [
    { name: 'One digit, the 0 is lost', in: { digits: 1, lost: 0 }, breaks: 'Counting the 0 among the numbers that are left. Its stamp is the lost one, so only 1 to 9 can be printed.' },
    { name: 'One digit, the 9 is lost', in: { digits: 1, lost: 9 }, breaks: 'Forbidding the 0 at the first place here too. The number 0 has one digit, and it can be stamped.', catches: ['Forgets that 0 is a number'] },
    { name: 'Two digits, the 1 is lost', in: { digits: 2, lost: 1 }, breaks: 'Allowing a 0 in front. 05 is not a number with two digits.', catches: ['Lets numbers begin with a 0'] },
    { name: 'Three digits, the 0 is lost', in: { digits: 3, lost: 0 }, breaks: 'Taking 8 choices at the first place for every lost stamp. The 0 is forbidden there anyway, so 9 are left.', catches: ['Takes 8 at the first place, also for the 0'] },
    { name: 'Four digits, the 4 is lost', in: { digits: 4, lost: 4 }, breaks: 'Taking away the numbers with a 4 at each place one after the other. 4,414 is taken away three times then.', catches: ['Takes 4,414 away three times', 'Counts shorter numbers too'] },
    { name: 'Six digits', size: 6, make: (r, n) => ({ digits: n, lost: 3 }), breaks: 'Adding the numbers with fewer digits. Only those with exactly six count.', catches: ['Counts shorter numbers too'] },
    { name: '11 digits', size: 11, make: (r, n) => ({ digits: n, lost: 4 }), breaks: 'A 32-bit number. 27,894,275,208 is almost thirteen times as much as fits into it.', catches: ['Multiplies with 32 bits', 'number-by-number'] },
    { name: 'Most digits, the 8 is lost', size: 16, make: 'worst', breaks: 'Looking at the numbers one by one. There are 9 million billions with 16 digits.', catches: ['Multiplies with 32 bits', 'number-by-number'] },
    { name: 'Most digits, the 0 is lost', size: 16, make: (r, n) => ({ digits: n, lost: 0 }), breaks: 'The two cases at the first place mixed up, in the largest number that can come out.', catches: ['Takes 8 at the first place, also for the 0', 'number-by-number'] },
  ],
  random: (r, n) => ({ digits: n ?? r.int(1, 4), lost: r.chance(0.3) ? 0 : r.int(1, 9) }),
  worst: (n) => ({ digits: n, lost: 8 }),

  approaches: [
    {
      id: 'number-by-number',
      name: 'Look at every number',
      time: 'O(n · 10ⁿ)', space: 'O(1)',
      cost: 'n is the number of digits. There are about 10ⁿ numbers, and each is taken apart into its digits. Six digits are done at once, 16 would take years.',
      idea: [
        'Go through all numbers with so many digits. With three digits these are 100 to 999, with one digit 0 to 9.',
        'Take each number apart, digit by digit from the right. If the lost one is not among them, count the number.',
      ],
      right: 'Every number with the right length is looked at once, and the test is the rule of the task itself. The smallest one is a 1 with zeros behind it, except for one digit, where it is the 0.',
      use: 'To check the quick way for up to six digits.',
      views: { blocks: { type: 'row', label: 'numbers left, by first digit', bars: true }, number: { type: 'row', label: 'the number that is looked at', index: false } },
      *steps({ digits: d, lost }) {
        const size = 10 ** (d - 1), blocks = Array(10).fill(null), show = (at, say, x, ok, vars) => ({ at, say, vars, number: { cells: String(x), tone: ok ? { good: range(0, d) } : { bad: range(0, d).filter((i) => String(x)[i] === String(lost)) } }, blocks: { cells: blocks.map((b) => b ?? '') } })
        let count = 0
        yield { at: 'begin', say: `The numbers with ${many(d, 'digit')} go from ${first(d)} to ${last(d)}.`, vars: { count }, number: { cells: String(first(d)) }, blocks: { cells: blocks.map(() => '') } }
        // Blocks that look the same come in one step: the first one alone, then those up to the lost digit, and those behind it
        const from = d === 1 ? 0 : 1, one = range(from, 10).find((f) => f !== lost), groups = [[one], range(one + 1, lost), [lost], range(Math.max(one, lost) + 1, 10)]
        for (const group of groups.filter((g) => g.length && g[0] >= from).sort((a, b) => a[0] - b[0])) {
          const f = group[0], all = range(f * size, (f + 1) * size), left = all.filter((x) => prints(x, lost)), odd = all.find((x) => !prints(x, lost))
          for (const g of group) blocks[g] = left.length
          count += left.length * group.length
          const end = group.at(-1), rows = group.length > 1
          yield show(left.length ? ['look', 'count'] : 'look', d === 1 ? (left.length ? `${f}${rows ? ` to ${end}` : ''} can be stamped. ${count} so far.` : `${f} is the lost one.`) : !left.length ? `${f * size} to ${(f + 1) * size - 1}: all of them begin with the lost ${f}. None is left.` : f === one ? `${f * size} to ${(f + 1) * size - 1}: ${left.length} of ${size} are left. ${odd} for example cannot be stamped.` : `${f * size} to ${(end + 1) * size - 1}: again ${left.length}${rows ? ' in each block' : ''}, for only the first digit is another one. ${count} so far.`, left.length ? left[Math.floor(left.length / 2)] : all[0], left.length > 0, { count })
        }
        yield { at: 'end', say: `Together that makes ${count}.`, vars: { count }, blocks: { cells: blocks.map((b) => b ?? ''), tone: { good: range(0, 10).filter((i) => blocks[i]) } } }
        return count
      },
      code: {
        python: `
def stampable(digits, lost):
    first = 0 if digits == 1 else 10 ** (digits - 1)
    count = 0                                      #@ begin
    for number in range(first, 10 ** digits):
        rest, fine = number // 10, number % 10 != lost   #@ look
        while rest > 0 and fine:
            fine = rest % 10 != lost
            rest //= 10
        if fine:
            count += 1                             #@ count
    return count                                   #@ end
`,
        js: `
function stampable(digits, lost) {
  const first = digits === 1 ? 0 : 10 ** (digits - 1);
  let count = 0;                                   //@ begin
  for (let number = first; number < 10 ** digits; number++) {
    let rest = Math.floor(number / 10), fine = number % 10 !== lost;   //@ look
    while (rest > 0 && fine) {
      fine = rest % 10 !== lost;
      rest = Math.floor(rest / 10);
    }
    if (fine) count++;                             //@ count
  }
  return count;                                    //@ end
}
`,
        java: `
class Solution {
  static long stampable(int digits, int lost) {
    long first = 1, count = 0;                     //@ begin
    for (int i = 1; i < digits; i++) first *= 10;
    long end = first * 10;
    if (digits == 1) first = 0;
    for (long number = first; number < end; number++) {
      long rest = number / 10;
      boolean fine = number % 10 != lost;          //@ look
      while (rest > 0 && fine) {
        fine = rest % 10 != lost;
        rest /= 10;
      }
      if (fine) count++;                           //@ count
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
long long stampable(int digits, int lost) {
  long long first = 1, count = 0;                  //@ begin
  for (int i = 1; i < digits; i++) first *= 10;
  long long end = first * 10;
  if (digits == 1) first = 0;
  for (long long number = first; number < end; number++) {
    long long rest = number / 10;
    bool fine = number % 10 != lost;               //@ look
    while (rest > 0 && fine) {
      fine = rest % 10 != lost;
      rest /= 10;
    }
    if (fine) count++;                             //@ count
  }
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'place-by-place',
      name: 'Multiply the choices of each place',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of digits, and each place is one multiplication. For 16 digits that is 15 of them.',
      idea: [
        'Stamp a number from left to right. Behind the first place any of the 9 stamps will do, whatever stands in front of it. So each number that you have so far grows into 9 numbers that are one digit longer.',
        'At the first place the 0 is not allowed. If the lost stamp is another one, two of ten are missing, and 8 are left. If the 0 itself is lost, only one is missing, and 9 are left.',
        'With a single digit the 0 is allowed in front, for it is a number of its own. Then there are 9, whichever stamp is lost.',
      ],
      right: 'A number is the same as its row of digits, and two different rows are two different numbers. Every number with n digits comes from exactly one with n - 1 digits, the one without its last digit. Each of those gets 9 new ones and none of them twice, so the count grows by the factor 9 with every place.',
      use: 'Always when the choice at a place does not depend on the places before. If it does, you need a table with one column for what has to be remembered.',
      views: { board: { type: 'grid', label: 'first digit down, second digit across' }, counts: { type: 'grid', label: 'numbers left, by number of digits' } },
      *steps({ digits: d, lost }) {
        const cells = range(0, 10).flatMap((a) => range(0, 10).map((b) => [a, b])), left = ([a, b], second) => a > 0 && a !== lost && !(second && b === lost)
        const board = (second, now) => ({ rows: range(0, 10).map((a) => range(0, 10).map((b) => `${a}${b}`)), tone: { good: cells.filter((c) => left(c, second)), bad: lost === 0 ? [] : cells.filter(([a]) => !a), gone: cells.filter(([a, b]) => a === lost || (second && b === lost && a > 0)), now: now ? [now] : [] } })
        if (d === 1) {
          yield { at: 'single', say: `With one digit the 0 is a number too. Only the ${lost} is missing.`, vars: {}, board: { rows: [range(0, 10)], tone: { good: range(0, 10).filter((x) => x !== lost).map((x) => [0, x]), gone: [[0, lost]] } }, counts: { rows: [[9]], top: ['1'], tone: { good: [[0, 0]] } } }
          yield { at: 'single', say: 'So 9 numbers are left.', vars: {} }
          return 9
        }
        let count = lost === 0 ? 9 : 8
        const list = [count], counts = (tone) => ({ rows: [[...list, ...Array(d - list.length).fill('')]], top: range(1, d + 1), tone })
        yield { at: 'begin', say: lost === 0 ? 'First place: no number begins with a 0, and the 0 is the lost one anyway. 9 rows are left.' : `First place: the ${lost} is lost, and no number begins with a 0. 8 rows are left.`, vars: { count }, board: board(false), counts: counts({ now: [[0, 0]] }) }
        for (const i of range(1, d)) {
          const before = count
          count *= 9
          list.push(count)
          const row = lost === 2 ? 3 : 2, cell = [row, lost === 5 ? 6 : 5], x = `${cell.join('')}${'1'.repeat(i - 1).slice(1)}`
          yield { at: 'grow', say: i === 1 ? `Second place: only the column of the ${lost} falls out${lost ? ', the 0 is fine here' : ''}. 9 stamps for each of the ${before} first digits make ${before} · 9 = ${count}.` : `${PLACE[i][0].toUpperCase()}${PLACE[i].slice(1)} place: each of the ${before} beginnings grows into 9 numbers, ${x} into ${x}0 to ${x}9 without ${x}${lost}. ${before} · 9 = ${count}.`, vars: { count }, board: board(true, i === 1 ? null : cell), counts: counts({ now: [[0, i]], pair: [[0, i - 1]] }) }
        }
        yield { at: 'end', say: `All ${d} places are filled. ${count} numbers can be stamped.`, vars: { count }, board: board(true), counts: counts({ good: [[0, d - 1]] }) }
        return count
      },
      code: {
        python: `
def stampable(digits, lost):
    if digits == 1:
        return 9                                   #@ single
    count = 9 if lost == 0 else 8                  #@ begin
    for _ in range(digits - 1):
        count *= 9                                 #@ grow
    return count                                   #@ end
`,
        js: `
function stampable(digits, lost) {
  if (digits === 1) return 9;                      //@ single
  let count = lost === 0 ? 9 : 8;                  //@ begin
  for (let place = 1; place < digits; place++) {
    count *= 9;                                    //@ grow
  }
  return count;                                    //@ end
}
`,
        java: `
class Solution {
  static long stampable(int digits, int lost) {
    if (digits == 1) return 9;                     //@ single
    long count = lost == 0 ? 9 : 8;                //@ begin
    for (int place = 1; place < digits; place++) {
      count *= 9;                                  //@ grow
    }
    return count;                                  //@ end
  }
}
`,
        cpp: `
long long stampable(int digits, int lost) {
  if (digits == 1) return 9;                       //@ single
  long long count = lost == 0 ? 9 : 8;             //@ begin
  for (int place = 1; place < digits; place++) {
    count *= 9;                                    //@ grow
  }
  return count;                                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets numbers begin with a 0',
      js: `
function stampable(digits, lost) {
  return 9 ** digits;
}
`,
    },
    {
      name: 'Takes 8 at the first place, also for the 0',
      js: `
function stampable(digits, lost) {
  return digits === 1 ? 9 : 8 * 9 ** (digits - 1);
}
`,
    },
    {
      name: 'Forgets that 0 is a number',
      js: `
function stampable(digits, lost) {
  return (lost === 0 ? 9 : 8) * 9 ** (digits - 1);
}
`,
    },
    {
      name: 'Counts shorter numbers too',
      js: `
function stampable(digits, lost) {
  let count = 9, all = 9;
  if (digits === 1) return 9;
  count = lost === 0 ? 9 : 8;
  for (let place = 1; place < digits; place++) {
    count *= 9;
    all += count;
  }
  return all;
}
`,
    },
    {
      name: 'Takes 4,414 away three times',
      js: `
function stampable(digits, lost) {
  if (digits === 1) return 9;
  const all = 9 * 10 ** (digits - 1);
  const inFront = lost === 0 ? 0 : 10 ** (digits - 1);
  return all - inFront - (digits - 1) * 9 * 10 ** (digits - 2);
}
`,
    },
    {
      name: 'Multiplies with 32 bits',
      js: `
function stampable(digits, lost) {
  if (digits === 1) return 9;
  let count = lost === 0 ? 9 : 8;
  for (let place = 1; place < digits; place++) count = Math.imul(count, 9);
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Nine choices at every place', text: 'Nine stamps are left, but at the first place one of them is the 0. 038 is not a number with three digits. So the first factor is 8, unless the 0 is the lost one.', wrong: 'Lets numbers begin with a 0', shows: { digits: 2, lost: 6 } },
    { title: 'The 0 taken away twice', text: 'If the 0 is lost, it is missing everywhere, also at the first place. It cannot be missing a second time. So the first place has 9 choices then, not 8.', wrong: 'Takes 8 at the first place, also for the 0', shows: { digits: 2, lost: 0 } },
    { title: 'Forgetting the number 0', text: 'With one digit the numbers go from 0 to 9. Here the 0 may stand in front, because nothing follows it. Whichever stamp is lost, 9 numbers are left.', wrong: 'Forgets that 0 is a number', shows: { digits: 1, lost: 5 } },
  ],
  questions: [
    { q: 'Why can the choices be multiplied?', a: 'Because each choice at one place can go with each choice at the next. 8 first digits with 9 second digits each are 8 · 9 pairs. If the second choice depended on the first one, this would not work any more.' },
    { q: 'How many numbers with up to n digits are left?', a: 'Add up the answers for 1, 2 and so on up to n digits. Or let the numbers begin with zeros: then each of the n places has 9 choices as long as the 0 is not the lost one, and 007 stands for 7.' },
    { q: 'How many numbers contain the digit 4 at least once?', a: 'Take the count of all numbers with n digits, which is 9 · 10ⁿ⁻¹, and take away those without a 4. For three digits that is 900 - 648 = 252. Counting them place by place would count 414 more than once.' },
    { q: 'What if the numbers only go up to some limit?', a: 'Then the last places are no longer free for every beginning. You walk along the digits of the limit and count at each place how many numbers leave it there. That method is called digit dynamic programming.' },
  ],
  related: ['numbers-with-all-digits-different', 'count-numbers-without-equal-neighbours', 'numbers-with-a-given-digit-sum', 'how-often-does-the-digit-one-occur'],
}
