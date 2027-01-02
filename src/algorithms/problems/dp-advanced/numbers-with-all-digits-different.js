const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const digitsOf = (n) => [...String(n)].map(Number)
const works = (x) => new Set(String(x)).size === String(x).length
const counted = (from, to) => range(Math.max(1, from), to + 1).filter(works).length
const BOX = { type: 'row', label: 'the box with the ten digits', index: false }
const box = (tone) => ({ cells: range(0, 10), tone })
// Which digits a number needs: once, and more than once
const needs = (x) => { const list = digitsOf(x), twice = [...new Set(list.filter((d, i) => list.indexOf(d) !== i))]; return { good: [...new Set(list)].filter((d) => !twice.includes(d)), bad: twice } }
const some = (xs) => (xs.length > 4 ? `${xs[0]} to ${xs.at(-1)}` : spoken(xs, 'or'))
// free · (free − 1) · … with one factor for each place
const falling = (free, places) => range(0, places).map((i) => free - i)
const times = (xs) => xs.reduce((a, b) => a * b, 1)
const LONG = ['', 'one digit', 'two digits', 'three digits', 'four digits']

export default {
  rank: 528,
  title: 'Numbers with all digits different',
  known: ['falling factorial', 'variations without repetition'],
  also: ['count numbers with unique digits', 'numbers with repeated digits', 'numbers without a digit that occurs twice'],
  level: 'medium',
  sections: ['numbers'],
  tags: ['counting', 'combinations', 'digit by digit', 'backtracking', 'maths'],
  topics: [],
  about: 'A box holds one metal digit of each kind, 0 to 9. Which house numbers from 1 to n can be laid with them, and how many are there?',

  task: [
    'A shop lends out metal digits for house numbers. In the box there is each digit from 0 to 9 exactly once. For the house number 405 you take out the 4, the 0 and the 5. The numbers 88 and 383 cannot be laid. They need the 8 or the 3 twice, and the box has only one of each.',
    'Return how many of the numbers from 1 to `n` can be laid with this box. House numbers do not begin with a 0.',
  ],
  call: {
    name: 'countPlates',
    takes: { n: { type: 'long', label: 'Last number n', min: 1, max: 1000000000000000, most: 9999 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 524 }, out: 398, why: '9 numbers have one digit, 81 have two. 288 go from 100 to 499, and 20 from 500 to 524.' },
    { in: { n: 30 }, out: 28, why: 'Only 11 and 22 need a digit twice.' },
    { in: { n: 6 }, out: 6, why: 'A single digit is always in the box.' },
    { in: { n: 4417 }, out: 2474, why: 'From 4,400 on every number has two fours, so nothing is added after 4,398.' },
  ],
  limits: [
    { is: 'n from 1 to 1,000,000,000,000,000', so: 'With eleven digits one has to come twice. So nothing above 9,876,543,210 counts, however large n is.' },
  ],
  hints: [
    'You have laid a 4 as the first digit. How many digits may come next? And after that? Does it matter that it was a 4 and not a 7?',
    'How many numbers with exactly three digits can be laid? Multiply the choices, place by place.',
    'For the numbers with as many digits as `n`: how many begin with a smaller digit than `n`? And how many begin like `n` and are smaller at the second digit?',
  ],
  asks: {
    views: { plate: { type: 'row', label: 'the house number', index: false }, box: BOX },
    *steps({ n }) {
      const draw = (say, x, tone = 'good') => { const { good, bad } = needs(x); return { say, plate: { cells: String(x), tone: { [tone]: digitsOf(x).flatMap((d, i) => (tone === 'good' || bad.includes(d) ? [i] : [])) } }, box: box({ [tone === 'good' ? 'good' : 'kept']: good, bad }) } }
      yield draw(`House numbers go from 1 to ${n}. For 405 you take the 4, the 0 and the 5 out of the box. All three are there, so it works.`, 405)
      yield draw('88 does not work. There is only one 8 in the box.', 88, 'bad')
      yield draw('383 does not work either. The two threes do not stand side by side, but there is only one of them.', 383, 'bad')
      yield draw('A house number with one digit always works.', 7)
      yield draw(`${n} is the last one, and it works too. In all ${counted(1, n)} numbers can be laid. Return ${counted(1, n)}.`, n)
    },
  },
  hidden: [
    { name: 'The first number', in: { n: 1 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The zero is used for the first time', in: { n: 10 }, breaks: 'Code that forgets that the 0 may stand at the second place.', catches: ['Forgets that the 0 may stand at the second place'] },
    { name: 'All numbers with two digits', in: { n: 99 }, breaks: 'Code that goes on along n behind a digit that is gone.', catches: ['Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Two digits equal, not side by side', in: { n: 363 }, breaks: 'Code that counts used digits among the smaller ones.', catches: ['Compares only digits that stand side by side', 'Counts used digits among the smaller ones', 'Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
    { name: 'A used digit is smaller than the next', in: { n: 1905 }, breaks: 'Code that compares only digits that stand side by side.', catches: ['Compares only digits that stand side by side', 'Counts used digits among the smaller ones', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Falling digits', in: { n: 9876 }, breaks: 'Code that compares only digits that stand side by side, or that forgets that the 0 may stand at the second place.', catches: ['Compares only digits that stand side by side', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Zeros at the end', in: { n: 7000 }, breaks: 'Code that goes on along n behind a digit that is gone, or that compares only digits that stand side by side.', catches: ['Compares only digits that stand side by side', 'Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Six digits, all different', in: { n: 583014 }, breaks: 'Code that counts used digits among the smaller ones, or that forgets that the 0 may stand at the second place.', catches: ['Compares only digits that stand side by side', 'Counts used digits among the smaller ones', 'Forgets that the 0 may stand at the second place'] },
    { name: 'The third digit comes back', in: { n: 48484 }, breaks: 'Code that counts used digits among the smaller ones, or that goes on along n behind a digit that is gone.', catches: ['Compares only digits that stand side by side', 'Counts used digits among the smaller ones', 'Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Random, size 1,000,000,000,000,000', size: 1000000000000000, make: 'random', breaks: 'Ways that are right but too slow. “Test every number” and “Grow only the numbers that work” run out of time here in some languages.', catches: ['test-every-number', 'grow-only-what-works: python', 'Compares only digits that stand side by side', 'Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
    { name: 'Hardest, size 1,000,000,000,000,000', size: 1000000000000000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Test every number” and “Grow only the numbers that work” run out of time here in some languages.', catches: ['test-every-number', 'grow-only-what-works: python', 'Compares only digits that stand side by side', 'Goes on along n behind a digit that is gone', 'Forgets that the 0 may stand at the second place'] },
  ],
  random: (r, n) => ({ n: n ? r.int(Math.ceil(n * 0.7), n) : r.int(1, r.pick([60, 999, 9999])) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'test-every-number',
      name: 'Test every number',
      time: 'O(n · d)', space: 'O(1)',
      cost: 'd is the number of digits of n. For each of the n numbers up to d digits are taken out of the box. For a million numbers that is quick, for 10¹⁵ it takes months.',
      growth: false,
      idea: [
        'Go through the numbers from 1 to `n`. For each one, begin with a full box and take out its digits one after the other. If one is gone already, the number does not work.',
        'The box can be a single number with ten bits, one for each digit. A bit is 1 if the digit has been taken out.',
      ],
      right: 'Each number is tested by laying it, exactly as the task says. The box is full again before every number, because the plates are laid one at a time.',
      use: 'For n up to some million. Look at the full hundreds from 100 to 499 in the picture: each of them gives 72. There must be a way to know it without testing.',
      views: { box: BOX, hundreds: { type: 'grid', label: 'count per hundred, a row per thousand' } },
      *steps({ n }) {
        const rows = []
        let count = 0
        const draw = (at, say, x, marks = {}, soFar = count) => { const { good, bad } = needs(x); return { at, say, vars: { number: x, count: soFar }, box: box({ [bad.length ? 'kept' : 'good']: good, bad }), hundreds: { rows: rows.length ? rows.slice(-5) : [Array(10).fill('')], top: range(0, 10).map((h) => `_${h}`), tone: marks } } }
        yield draw('each', `Lay every number from 1 to ${n}, each time with a full box. The 1 is there.`, 1)
        const odd = [44, 22, 11].find((x) => x <= n)
        if (odd) yield draw('twice', `For ${odd} the box has only one ${odd % 10}. It does not work.`, odd, {}, counted(1, odd))
        let before = 0
        for (let h = 0; h * 100 <= n; h++) {
          const from = h * 100, to = Math.min(n, from + 99), sum = counted(from, to)
          if (h % 10 === 0) rows.push(Array(10).fill(''))
          rows.at(-1)[h % 10] = sum
          count += sum
          const shown = range(Math.max(1, from), to + 1).filter(works).at(-1) ?? to
          yield draw('count', `${Math.max(1, from)} to ${to}: ${sum ? `${sum} of them work${sum === before ? ', as in the hundred before' : h ? '' : ', all but those with two equal digits'}` : `none works, all have two ${h % 10}s in front`}. ${h ? `So far ${count}.` : ''}`.trim(), shown, { [sum ? 'good' : 'bad']: [[Math.min(rows.length, 5) - 1, h % 10]] })
          before = sum
        }
        yield draw('end', `All numbers are tested. ${count} of them can be laid.`, n)
        return count
      },
      code: {
        python: `
def count_plates(n):
    count = 0
    for number in range(1, n + 1):               #@ each
        used, rest = 0, number
        while rest > 0 and not used >> rest % 10 & 1:   #@ twice
            used |= 1 << rest % 10
            rest //= 10
        if rest == 0:
            count += 1                           #@ count
    return count                                 #@ end
`,
        js: `
function countPlates(n) {
  let count = 0;
  for (let number = 1; number <= n; number++) {  //@ each
    let used = 0, rest = number;
    while (rest > 0) {
      const digit = rest % 10;
      if (used >> digit & 1) break;              //@ twice
      used |= 1 << digit;
      rest = (rest - digit) / 10;
    }
    if (rest === 0) count++;                     //@ count
  }
  return count;                                  //@ end
}
`,
        java: `
class Solution {
  static int countPlates(long n) {
    int count = 0;
    for (long number = 1; number <= n; number++) {   //@ each
      int used = 0;
      long rest = number;
      while (rest > 0) {
        int digit = (int) (rest % 10);
        if ((used >> digit & 1) == 1) break;     //@ twice
        used |= 1 << digit;
        rest /= 10;
      }
      if (rest == 0) count++;                    //@ count
    }
    return count;                                //@ end
  }
}
`,
        cpp: `
int countPlates(long long n) {
  int count = 0;
  for (long long number = 1; number <= n; number++) {   //@ each
    int used = 0;
    long long rest = number;
    while (rest > 0) {
      int digit = rest % 10;
      if (used >> digit & 1) break;              //@ twice
      used |= 1 << digit;
      rest /= 10;
    }
    if (rest == 0) count++;                      //@ count
  }
  return count;                                  //@ end
}
`,
      },
    },
    {
      id: 'grow-only-what-works',
      name: 'Grow only the numbers that work',
      time: 'O(m)', space: 'O(1)',
      cost: 'm is the answer. Each number found tries ten digits behind it. At most ten digits are in use at a time, so little has to be kept. And m is never more than 8,877,690, for any n.',
      growth: false,
      idea: [
        'If 405 works, then 40 works, and 4 as well. So every plate comes from a shorter one with one more digit behind it. Begin with 1 to 9 and put behind each number every digit that is still in the box.',
        'Numbers such as 44 are never made, and nothing grows out of them. As soon as a number is larger than `n`, stop: the next digits would only make it larger.',
      ],
      right: 'Taking the last digit off a plate that works leaves a plate that works. So every number that counts is reached, from its first digit on, along exactly one way. And nothing else is reached, because only digits from the box are put behind.',
      use: 'When the numbers themselves are wanted, and for small limits on the digits. It also shows what the next way uses: numbers of the same length grow in equally many ways.',
      views: { box: { ...BOX, label: 'digits that are still in the box' }, grown: { type: 'grid', label: 'one more digit behind each: how many work' } },
      *steps({ n }) {
        const size = String(n).length, rows = []
        let count = Math.min(9, n)
        const draw = (at, say, used, marks = {}) => ({ at, say, vars: { count }, box: box({ gone: used, good: range(0, 10).filter((d) => !used.includes(d)) }), grown: { rows: rows.length ? rows.slice(-5) : [Array(10).fill('')], top: range(0, 10).map((d) => `_${d}`), tone: marks } })
        yield draw('first', `Begin with one digit. 0 is no house number, so ${count > 1 ? `1 to ${count} work: ${count} numbers` : 'only 1 is there'}.${size > 1 ? ' The program finishes each beginning before the next one, here we count by length.' : ''}`, [0])
        if (n >= 45) yield draw('take', 'Take the 4 out of the box. Nine digits are left, so 4 grows to 40, 41, 42, 43, then 45 and so on. 44 is never made.', [4])
        for (let long = 2; long <= size; long++) for (let front = long === 2 ? 0 : 10 ** (long - 3); front < 10 ** (long - 2) && front * 100 <= n; front++) {
          if (front && !works(front)) continue
          const shorter = range(0, 10).map((d) => front * 10 + d), cells = shorter.map((x) => (!x || !works(x) || x * 10 > n ? '' : counted(x * 10, Math.min(n, x * 10 + 9)))), sum = cells.reduce((a, b) => a + (b || 0), 0), whole = shorter[9] * 10 + 9 <= n
          rows.push(cells); count += sum
          const line = Math.min(rows.length, 5) - 1, used = front ? digitsOf(front) : []
          const say = front ? `Beginnings with ${front} and one more digit: ` : 'The same for all numbers with one digit: '
          const what = whole ? (front ? `each has used ${long - 1} digits, so ${11 - long} are left for the end. That is ${sum}` : `each of the nine grows to nine others. That is ${sum}`) : `behind ${n} it stops. ${sum} ${sum === 1 ? 'works' : 'work'}`
          const again = whole && line && JSON.stringify(cells.filter((c) => c)) === JSON.stringify(rows.at(-2).filter((c) => c))
          yield draw(whole ? 'take' : ['take', 'stop'], again ? `Beginnings with ${front}: ${sum} again. It does not matter which digits are gone, only how many. So far ${count}.` : `${say}${what}, so far ${count}.`, used, { good: cells.flatMap((c, d) => (c ? [[line, d]] : [])), bad: used.filter((d) => shorter[d] * 10 <= n).map((d) => [line, d]) })
        }
        yield draw('end', `Nothing more can grow. ${count} ${count === 1 ? 'number was' : 'numbers were'} made, and all of them work.`, [])
        return count
      },
      code: {
        python: `
def count_plates(n):
    def grow(number, used):
        found = 0
        for digit in range(10):
            longer = number * 10 + digit
            if longer > n:
                break                            #@ stop
            if longer > 0 and not used >> digit & 1:
                found += 1 + grow(longer, used | 1 << digit)   #@ take
        return found                             #@ end

    return grow(0, 0)                            #@ first
`,
        js: `
function countPlates(n) {
  function grow(number, used) {
    let found = 0;
    for (let digit = 0; digit < 10; digit++) {
      const longer = number * 10 + digit;
      if (longer > n) break;                     //@ stop
      if (longer > 0 && !(used >> digit & 1)) {
        found += 1 + grow(longer, used | 1 << digit);   //@ take
      }
    }
    return found;                                //@ end
  }
  return grow(0, 0);                             //@ first
}
`,
        java: `
class Solution {
  static int countPlates(long n) {
    return grow(n, 0, 0);                        //@ first
  }

  static int grow(long n, long number, int used) {
    int found = 0;
    for (int digit = 0; digit < 10; digit++) {
      long longer = number * 10 + digit;
      if (longer > n) break;                     //@ stop
      if (longer > 0 && (used >> digit & 1) == 0) {
        found += 1 + grow(n, longer, used | 1 << digit);   //@ take
      }
    }
    return found;                                //@ end
  }
}
`,
        cpp: `
int grow(long long n, long long number, int used) {
  int found = 0;
  for (int digit = 0; digit < 10; digit++) {
    long long longer = number * 10 + digit;
    if (longer > n) break;                       //@ stop
    if (longer > 0 && !(used >> digit & 1)) {
      found += 1 + grow(n, longer, used | 1 << digit);   //@ take
    }
  }
  return found;                                  //@ end
}

int countPlates(long long n) {
  return grow(n, 0, 0);                          //@ first
}
`,
      },
    },
    {
      id: 'multiply-the-choices',
      name: 'Multiply how many digits are left',
      time: 'O(d²)', space: 'O(d)',
      cost: 'd is the number of digits of n. For each place the smaller digits are counted and at most d factors are multiplied. Nothing is done more than about 16 · 16 times.',
      growth: false,
      idea: [
        'Whether you took a 4 or a 7 first, nine digits are left in the box. After the second digit there are eight, whichever two you took. So you need not know what is in the box, only how many are. Three digits can be laid in 9 · 9 · 8 ways: the first place cannot take the 0, the second can.',
        'All lengths below the one of `n` are such products. For the length of `n` itself go along its digits. Count how many digits in the box are smaller than the one of `n`. Each of them leaves the other places to the box, so multiply by the choices that follow.',
        'Then take the digit of `n` itself out of the box and go on. If it is gone already, stop.',
      ],
      right: [
        'The digits in the box are all alike for this question: any of them may stand at any further place. So two boxes with the same number of digits can be used in equally many ways. That is why one factor for each place is enough, however different the numbers look.',
        'A number of the same length that is smaller than `n` begins like `n` for a while and then has a smaller digit. This place is only one, so every number is in exactly one of the products.',
      ],
      use: 'Whenever things are taken without putting them back and the rule is the same for all of them: seats, medals, orders of a list. If some digits had rules of their own, you would have to remember which ones are gone.',
      views: { places: { type: 'grid', label: 'choices for each place' }, box: { ...BOX, label: 'the box, green: smaller than in n' } },
      *steps({ n }) {
        const digits = digitsOf(n), size = digits.length, used = []
        let count = 0
        // The choices stand under the digits of n, a shorter number at the right end
        const draw = (at, say, choices, tone, inBox) => ({ at, say, vars: { count }, places: { rows: [digits, [...Array(size - choices.length).fill(''), ...choices]], left: ['n', 'choices'], tone }, box: box({ gone: [...used], ...inBox }) })
        const inN = (from, to) => range(from, to).map((i) => [0, i]), below = (from, to) => range(from, to).map((i) => [1, i])
        for (let long = 1; long < size; long++) {
          const factors = [9, ...falling(9, long - 1)], sum = times(factors)
          count += sum
          yield draw('shorter', long === 1 ? 'Numbers with one digit: nine choices, as 0 alone is no house number. That is 9.' : long === 2 ? `Two digits: nine choices for the first. Whichever it is, nine are left for the second, now with the 0: 9 · 9 = 81. So far ${count}.` : `${LONG[long][0].toUpperCase()}${LONG[long].slice(1)}: one digit fewer is left each time, ${factors.join(' · ')} = ${sum}. So far ${count}.`, factors, { good: below(size - long, size) }, long === 1 ? { kept: [0] } : {})
        }
        let twice = false
        for (const [place, limit] of digits.entries()) {
          const smaller = range(place ? 0 : 1, limit).filter((d) => !used.includes(d)), after = falling(9 - place, size - 1 - place), sum = smaller.length * times(after), front = digits.slice(0, place).join(''), without = range(place ? 0 : 1, limit).filter((d) => used.includes(d))
          count += sum
          const kept = inN(0, place)
          const lead = place ? `Begin with ${front}. ` : size > 1 ? `Now ${LONG[size]} like n. ` : ''
          const what = !smaller.length ? `No digit in the box is smaller than ${limit}, so nothing is added.` : `Below the ${limit} there ${smaller.length > 1 ? 'are' : 'is'} ${some(smaller).replace(' or ', ' and ')}${without.length ? `, without the ${spoken(without)} that ${without.length > 1 ? 'are' : 'is'} gone` : ''}. ${after.length ? `${smaller.length > 1 ? 'Whichever it is,' : 'Then'} ${after.length > 1 ? `${after.join(' and then ')} are` : `${after[0]} ${after[0] === 1 ? 'is' : 'are'}`} left: ${[smaller.length, ...after].join(' · ')} = ${sum}` : `That is ${smaller.length}`}, so far ${count}.`
          yield draw(['smaller', 'behind'], lead + what, [smaller.length, ...after], { kept, now: [[0, place]], good: [[1, place]], pair: below(place + 1, size) }, { good: smaller, pair: used.includes(limit) ? [] : [limit] })
          if (used.includes(limit)) {
            twice = true
            yield draw('twice', `Now ${n} needs the ${limit} a second time, but it is gone. No other number that begins with ${front}${limit} works. Stop here.`, [], { kept, bad: [[0, place]] }, {})
            break
          }
          used.push(limit)
          if (place < size - 1) yield draw('use', `Take the ${limit} itself out of the box and go on like n. ${10 - used.length} digits are left.`, [], { kept: inN(0, place + 1) }, {})
        }
        if (!twice) count++
        yield draw(twice ? 'twice' : 'last', twice ? `In all ${count} numbers can be laid.` : `All digits of ${n} were in the box, so n itself works too. That makes ${count}.`, [], twice ? {} : { good: inN(0, size) }, {})
        return count
      },
      code: {
        python: `
def count_plates(n):
    def ways(free, places):
        product = 1
        for i in range(places):
            product *= free - i
        return product

    digits = [int(c) for c in str(n)]
    size, used = len(digits), set()
    count = sum(9 * ways(9, long - 1) for long in range(1, size))   #@ shorter
    for place, limit in enumerate(digits):
        lowest = 1 if place == 0 else 0
        smaller = sum(d not in used for d in range(lowest, limit))   #@ smaller
        count += smaller * ways(9 - place, size - 1 - place)   #@ behind
        if limit in used:
            return count                         #@ twice
        used.add(limit)                          #@ use
    return count + 1                             #@ last
`,
        js: `
function ways(free, places) {
  let product = 1;
  for (let i = 0; i < places; i++) product *= free - i;
  return product;
}

function countPlates(n) {
  const digits = [...String(n)].map(Number), size = digits.length;
  let count = 0;
  for (let long = 1; long < size; long++) {
    count += 9 * ways(9, long - 1);              //@ shorter
  }
  const used = new Set();
  for (let place = 0; place < size; place++) {
    let smaller = 0;
    for (let digit = place ? 0 : 1; digit < digits[place]; digit++) {
      if (!used.has(digit)) smaller++;           //@ smaller
    }
    count += smaller * ways(9 - place, size - 1 - place);   //@ behind
    if (used.has(digits[place])) return count;   //@ twice
    used.add(digits[place]);                     //@ use
  }
  return count + 1;                              //@ last
}
`,
        java: `
class Solution {
  static int ways(int free, int places) {
    int product = 1;
    for (int i = 0; i < places; i++) product *= free - i;
    return product;
  }

  static int countPlates(long n) {
    String digits = Long.toString(n);
    int size = digits.length(), count = 0;
    for (int length = 1; length < size; length++) {
      count += 9 * ways(9, length - 1);          //@ shorter
    }
    boolean[] used = new boolean[10];
    for (int place = 0; place < size; place++) {
      int limit = digits.charAt(place) - '0', smaller = 0;
      for (int digit = place > 0 ? 0 : 1; digit < limit; digit++) {
        if (!used[digit]) smaller++;             //@ smaller
      }
      count += smaller * ways(9 - place, size - 1 - place);   //@ behind
      if (used[limit]) return count;             //@ twice
      used[limit] = true;                        //@ use
    }
    return count + 1;                            //@ last
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int ways(int free, int places) {
  int product = 1;
  for (int i = 0; i < places; i++) product *= free - i;
  return product;
}

int countPlates(long long n) {
  string digits = to_string(n);
  int size = digits.size(), count = 0;
  for (int length = 1; length < size; length++) {
    count += 9 * ways(9, length - 1);            //@ shorter
  }
  vector<bool> used(10, false);
  for (int place = 0; place < size; place++) {
    int limit = digits[place] - '0', smaller = 0;
    for (int digit = place > 0 ? 0 : 1; digit < limit; digit++) {
      if (!used[digit]) smaller++;               //@ smaller
    }
    count += smaller * ways(9 - place, size - 1 - place);   //@ behind
    if (used[limit]) return count;               //@ twice
    used[limit] = true;                          //@ use
  }
  return count + 1;                              //@ last
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only digits that stand side by side',
      js: `
function countPlates(n) {
  let count = 0;
  for (let number = 1; number <= Math.min(n, 1000000); number++) {
    if (!/(.)\\1/.test(String(number))) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Counts used digits among the smaller ones',
      js: `
function countPlates(n) {
  const digits = [...String(n)].map(Number), size = digits.length;
  const ways = (free, places) => { let p = 1; for (let i = 0; i < places; i++) p *= free - i; return p; };
  let count = 0;
  for (let long = 1; long < size; long++) count += 9 * ways(9, long - 1);
  const used = new Set();
  for (let place = 0; place < size; place++) {
    count += (digits[place] - (place ? 0 : 1)) * ways(9 - place, size - 1 - place);
    if (used.has(digits[place])) return count;
    used.add(digits[place]);
  }
  return count + 1;
}
`,
    },
    {
      name: 'Goes on along n behind a digit that is gone',
      js: `
function countPlates(n) {
  const digits = [...String(n)].map(Number), size = digits.length;
  const ways = (free, places) => { let p = 1; for (let i = 0; i < places; i++) p *= free - i; return p; };
  let count = 0;
  for (let long = 1; long < size; long++) count += 9 * ways(9, long - 1);
  const used = new Set();
  for (let place = 0; place < size; place++) {
    let smaller = 0;
    for (let digit = place ? 0 : 1; digit < digits[place]; digit++) if (!used.has(digit)) smaller++;
    count += smaller * ways(9 - place, size - 1 - place);
    used.add(digits[place]);
  }
  return count + 1;
}
`,
    },
    {
      name: 'Forgets that the 0 may stand at the second place',
      js: `
function countPlates(n) {
  let count = 0;
  for (let number = 1; number <= Math.min(n, 1000000); number++) {
    const text = String(number);
    if (new Set(text).size === text.length && !text.includes('0')) count++;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at neighbours', text: '383 has no equal neighbours, but it needs the 3 twice. You have to know all digits used so far, not only the last one.', wrong: 'Compares only digits that stand side by side', shows: { n: 150 } },
    { title: 'Counting digits that are gone', text: 'In 524 the last digit may be 0, 1 or 3. The 2 is smaller than 4 as well, but it lies on the wall already. Count only what is still in the box.', wrong: 'Counts used digits among the smaller ones', shows: { n: 214 } },
    { title: 'Following n when it cannot be laid itself', text: 'If `n` is 4,417, nothing that begins with 44 works. The way along `n` ends there. Numbers such as 4,412 must not be added, and `n` itself neither.', wrong: 'Goes on along n behind a digit that is gone', shows: { n: 114 } },
    { title: 'Taking the 0 out for good', text: 'The 0 may not be the first digit, so there are nine choices and not ten. From the second place on it is a digit like all others. That is why the product begins with 9 · 9 and not with 9 · 8.', wrong: 'Forgets that the 0 may stand at the second place', shows: { n: 20 } },
  ],
  questions: [
    { q: 'How many such numbers are there in all?', a: '8,877,690, and the largest is 9,876,543,210. With ten digits there are 9 · 9 · 8 · 7 · 6 · 5 · 4 · 3 · 2 · 1 = 3,265,920 of them. A number with eleven digits would need one digit twice.' },
    { q: 'Can I remember which digits are used instead?', a: 'Yes. The set of used digits is one of 1,024, and a table over place and set answers the question too. But all sets of the same size have the same answer in this table. Eleven sizes, 0 to 10, say as much as 1,024 sets.' },
    { q: 'How many numbers have a digit twice?', a: 'Take all numbers from 1 to n and subtract the ones counted here. Counting what is not wanted is often shorter, because “at least one digit twice” has many forms and “all different” has only one.' },
    { q: 'Why multiply and not add?', a: 'Each choice for one place can be combined with each choice for the next. Four first digits with nine second digits each make 4 · 9 beginnings. You add only things that exclude each other, such as different lengths.' },
    { q: 'Does it work in base two?', a: 'With two digits there are only 1 and 10 in base two. In base sixteen the box has 16 digits, and the products begin with 15 · 15 · 14.' },
  ],
  related: ['numbers-with-a-given-digit-sum', 'count-numbers-without-equal-neighbours', 'all-arrangements-of-a-list'],
}
