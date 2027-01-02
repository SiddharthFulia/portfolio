const M = 1000000007
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const pieces = (k) => `${k} ${k === 1 ? 'piece' : 'pieces'}`

// The sum over the last digits as JavaScript, with the places open where people go wrong
const lastDigits = ({ add = '(i + 1) * Number(digits[i])', rest = '% 1000000007', end = 'total', cut = '' } = {}) => `
function sumOfPieces(digits) {
  let ending = 0, total = 0;
  for (let i = 0; i < digits.length; i++) {
    ending = (ending * 10 + ${add}) ${rest}${cut};
    total = (total + ending) ${rest}${cut};
  }
  return ${end};
}
`

export default {
  rank: 25003,
  title: 'Add up all numbers inside a number',
  also: ['sum of all substrings of a number', 'sum of all substrings of a digit string modulo 1000000007', 'sum of substring values', 'add up every piece of a number'],
  level: 'medium',
  parts: { numbers: 'digits' },
  tags: ['maths', 'digit by digit', 'counting'],
  topics: [],
  about: 'Cut any piece out of a long strip of digits and read it as a number. What is the sum over all pieces that are possible?',

  task: [
    'On a strip of paper stands a long row of `digits`. You may cut out any piece of neighbouring digits, from a single one up to the whole strip, and read it as a number.',
    'Work out the sum of the numbers of **all pieces** that are possible. A zero in front changes nothing, so the piece `05` is worth 5. Pieces from different places all count, even if they show the same number.',
    'For a long strip the sum has thousands of digits. So give back only what is left of it after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'sumOfPieces',
    takes: { digits: { type: 'string', label: 'Digits on the strip', least: 1, upTo: 200000, most: 5, letters: '0-9', lettersSay: 'only digits from 0 to 9' } },
    gives: 'int',
  },
  examples: [
    { in: { digits: '3052' }, out: 3506, why: 'The pieces are 3, 0, 5, 2, then 30, 05, 52, then 305, 052 and 3052. That is 10 + 87 + 357 + 3,052 = 3,506.' },
    { in: { digits: '77' }, out: 91, why: 'There are two pieces with a single 7, and both count: 7 + 7 + 77 = 91.' },
    { in: { digits: '090' }, out: 198, why: '0 + 9 + 0, then 09 and 90, then 090. So 9 and 90 each come twice.' },
  ],
  limits: [
    { is: '1 to 200,000 digits', so: 'The strip has up to 20 billion pieces. Reading them one after the other takes too long, and most of them fit into no usual number.' },
    { is: 'The answer is a remainder', so: 'Take the remainder after every step. Then all products here stay below 2 · 10¹⁵, which is exact in JavaScript too and fits into 64 bits in Java and C++.' },
  ],
  hints: [
    'Put the pieces in order by the place where they end. Which pieces end at the third digit, and which at the fourth?',
    'Every piece that ends at the third digit becomes a piece that ends at the fourth when you write one more digit behind it. What does that do to its value?',
    'Ten times the old sum, plus the new digit once for each piece that ends there. One piece is new: how many are there then?',
  ],
  asks: {
    views: { digits: { type: 'row', index: false, label: 'the strip' } },
    *steps() {
      const strip = (tone = {}, span) => ({ cells: '3052', tone, ...(span ? { span: { piece: span } } : {}) })
      yield { say: 'The strip shows 3052. Any piece of neighbouring digits may be cut out and read as a number.', vars: {}, digits: strip() }
      yield { say: 'The four single digits are pieces too: 3 + 0 + 5 + 2 = 10.', vars: { sum: 10 }, digits: strip({ now: [0, 1, 2, 3] }) }
      yield { say: 'Two neighbours: 30, 05 and 52. The zero in front changes nothing, so 05 is worth 5. Together 87.', vars: { sum: 97 }, digits: strip({ now: [1, 2] }, [1, 2]) }
      yield { say: '3 and 5 are no neighbours. 35 is not a piece of the strip.', vars: { sum: 97 }, digits: strip({ bad: [0, 2] }) }
      yield { say: 'Three neighbours: 305 and 052, which is worth 52. Together 357.', vars: { sum: 454 }, digits: strip({ now: [1, 2, 3] }, [1, 3]) }
      yield { say: 'The whole strip is the last piece, 3052. The sum is 3506, and that is the answer.', vars: { sum: 3506 }, digits: strip({ good: [0, 1, 2, 3] }, [0, 3]) }
    },
  },
  hidden: [
    { name: 'A single digit', in: { digits: '8' }, breaks: 'Counting the places from 0. Then the first digit belongs to no piece at all, and 0 comes out instead of 8.', catches: ['Counts places from 0'] },
    { name: 'Zeros in front and behind', in: { digits: '0060' }, breaks: 'Leaving out pieces that begin with a zero. 06, 006, 060 and 0060 are pieces too.', catches: ['Leaves out pieces with a zero in front', 'Counts equal numbers once'] },
    { name: 'Four equal digits', in: { digits: '4444' }, breaks: 'Collecting the numbers in a set. The 4 comes four times, the 44 three times and the 444 twice.', catches: ['Counts equal numbers once'] },
    { name: 'Three different digits', in: { digits: '629' }, breaks: 'Adding the new digit only once. Three pieces end at the 9, so it counts three times there.', catches: ['Adds the new digit once'] },
    { name: 'Ten digits', in: { digits: '2500000000' }, breaks: 'Calculating in 32 bits. Up to the ninth digit the last sum is 300,000,000, and ten times that is too much for an int.', catches: ['Calculates in 32 bits'] },
    { name: 'Eighteen nines', in: { digits: '999999999999999999' }, breaks: 'Taking the remainder only at the end. The sum is 1,234,567,901,234,567,709, and JavaScript has rounded it by then.', catches: ['Takes the remainder at the end', 'Calculates in 32 bits'] },
    { name: 'Forty digits', in: { digits: '2718003645120987700000314159265358979323' }, breaks: 'Reading long pieces as usual numbers. From 20 digits on they fit into no 64 bits either.', catches: ['Takes the remainder at the end', 'Leaves out pieces with a zero in front'] },
    { name: 'Longest strip, by chance', size: 200000, make: 'random', breaks: 'Reading every piece. That makes 20 billion of them, each with one more multiplication.', catches: ['read-every-piece', 'Takes the remainder at the end'] },
    { name: 'Longest strip, only nines', size: 200000, make: 'worst', breaks: 'Products that get too large before the remainder is taken: 9 times a place, up to 1,800,000, times a remainder.', catches: ['read-every-piece', 'Takes the remainder at the end'] },
    { name: 'Longest strip, a one and zeros', size: 200000, make: (r, n) => ({ digits: `1${'0'.repeat(n - 1)}` }), breaks: 'Stopping early at zeros. Every piece that begins with the 1 gets ten times larger with each of them.', catches: ['read-every-piece'] },
    { name: 'Longest strip, a seven at the end', size: 200000, make: (r, n) => ({ digits: `${'0'.repeat(n - 1)}7` }), want: ({ digits }) => 7 * digits.length, breaks: 'Skipping the zeros at the beginning. Each of them begins a piece that ends with the 7, so it counts 200,000 times.', catches: ['read-every-piece', 'Leaves out pieces with a zero in front', 'Adds the new digit once'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ digits: r.word(n, r.chance(0.3) ? '05' : '0123456789') }),
  worst: (n) => ({ digits: '9'.repeat(n) }),

  approaches: [
    {
      id: 'read-every-piece',
      name: 'Read every piece',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A strip with n digits has n · (n + 1) / 2 pieces. With 200,000 digits these are 20 billion, which takes many seconds even in C++.',
      idea: [
        'A piece has a beginning and an end. Take each digit as the beginning, one after the other, and let the end move to the right.',
        'You don\'t have to read each piece from the front. When the end moves on by one digit, the number becomes ten times as large, and the new digit is added. `30` becomes `305`.',
        'Add the value to the total at every stop. Keep only its remainder, because a piece can have as many digits as the strip.',
      ],
      right: 'Every piece has exactly one beginning and one end, so the two loops meet it once and only once. And a remainder may be taken at any time: whether you divide first and then multiply by ten and add a digit, or the other way round, the same remainder is left.',
      use: 'For strips of up to a few thousand digits, or to check a faster way on small ones.',
      views: { digits: { type: 'row', index: false, label: 'the strip' } },
      *steps({ digits }) {
        const n = digits.length
        let total = 0
        for (let start = 0; start < n; start++) {
          let value = 0
          for (let end = start; end < n; end++) {
            const before = value
            value = value * 10 + Number(digits[end]); total += value
            yield { at: ['read', 'add'], say: `${end === start ? `Begin at the ${digits[start]}. The piece ${digits[start]}` : `Write ${digits[end]} behind it: 10 · ${before} + ${digits[end]} = ${value}. The piece ${digits.slice(start, end + 1)}`} makes the total ${total}.`, vars: { value, total }, digits: { cells: digits, span: { piece: [start, end] }, tone: { now: [end], ...(end > start ? { kept: range(start, end) } : {}) } } }
          }
        }
        yield { at: 'end', say: `${pieces(n * (n + 1) / 2)} ${n > 1 ? 'have' : 'has'} been read. The sum is ${total}.`, vars: { total }, digits: { cells: digits, tone: { good: range(0, n) } } }
        return total % M
      },
      code: {
        python: `
def sum_of_pieces(digits):
    total = 0
    for start in range(len(digits)):
        value = 0
        for end in range(start, len(digits)):
            value = (value * 10 + int(digits[end])) % 1000000007   #@ read
            total += value               #@ add
    return total % 1000000007            #@ end
`,
        js: `
function sumOfPieces(digits) {
  let total = 0;
  for (let start = 0; start < digits.length; start++) {
    let value = 0;
    for (let end = start; end < digits.length; end++) {
      value = (value * 10 + Number(digits[end])) % 1000000007;   //@ read
      total = (total + value) % 1000000007;   //@ add
    }
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int sumOfPieces(String digits) {
    long total = 0;
    for (int start = 0; start < digits.length(); start++) {
      long value = 0;
      for (int end = start; end < digits.length(); end++) {
        value = (value * 10 + digits.charAt(end) - '0') % 1000000007;   //@ read
        total = (total + value) % 1000000007;   //@ add
      }
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int sumOfPieces(string digits) {
  long long total = 0;
  for (size_t start = 0; start < digits.size(); start++) {
    long long value = 0;
    for (size_t end = start; end < digits.size(); end++) {
      value = (value * 10 + digits[end] - '0') % 1000000007;   //@ read
      total = (total + value) % 1000000007;   //@ add
    }
  }
  return total;                          //@ end
}
`,
      },
    },
    {
      id: 'ask-each-digit',
      name: 'Ask each digit what it is worth',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step for each digit, from the right to the left: 200,000 steps with a few multiplications each.',
      idea: [
        'Turn the question around. Don\'t ask what a piece is worth, ask what one **digit** adds to the total, over all pieces it lies in.',
        'How much a digit is worth in a piece depends only on the end of the piece. If the piece ends with the digit itself, it counts once. One place further it counts ten times, then a hundred times. Over all ends that makes 1, 11, 111 and so on, one more 1 for every place to its right.',
        'And the beginning? It can lie at the digit or at any place before it, and that changes nothing for the digit. So at the third place everything counts three times.',
      ],
      right: 'The value of a piece is the sum of its digits, each times a power of ten. So the total is a sum over digits, and the order of adding doesn\'t matter. For the digit at place i, counted from 1, there are i beginnings, and each goes with every end. The ends give 1 + 10 + 100 + …, a number made of ones. The product of the three is all that this digit adds.',
      use: 'Whenever a sum over all pieces is asked for. Asking how often each single thing counts also solves the question for plain sums of lists.',
      views: { table: { type: 'grid', label: 'what each digit adds' } },
      *steps({ digits }) {
        const n = digits.length, ones = Array(n).fill(''), adds = Array(n).fill('')
        const draw = (i, done) => ({ rows: [[...digits], range(1, n + 1), ones, adds].map((row) => [...row]), left: ['digit', 'starts', 'ends', 'adds'], tone: done ? { good: range(0, n).map((c) => [3, c]) } : i < n ? { now: [[3, i]], pair: [[0, i], [1, i], [2, i]] } : {} })
        let total = 0, worth = 0
        yield { at: 'begin', say: `How many pieces can start so that they hold a certain digit? At place ${n} there are ${n} starts, at place 1 only one.`, vars: { total }, table: draw(n) }
        for (let i = n - 1; i >= 0; i--) {
          worth = worth * 10 + 1
          const d = Number(digits[i]), add = d * (i + 1) * worth
          total += add; ones[i] = worth; adds[i] = add
          yield { at: ['ones', 'add'], say: `${i === n - 1 ? `The last digit can only be the end, so it is worth ${worth}` : `The ends to the right make it worth ${worth}`}. ${d} · ${i + 1} · ${worth} = ${add}, and the total is ${total}.`, vars: { ones: worth, total }, table: draw(i) }
        }
        yield { at: 'end', say: `Every digit has said what it adds. Together that is ${total}.`, vars: { total }, table: draw(n, true) }
        return total % M
      },
      code: {
        python: `
def sum_of_pieces(digits):
    total, ones = 0, 0                   #@ begin
    for i in range(len(digits) - 1, -1, -1):
        ones = (ones * 10 + 1) % 1000000007   #@ ones
        total += int(digits[i]) * (i + 1) * ones   #@ add
    return total % 1000000007            #@ end
`,
        js: `
function sumOfPieces(digits) {
  let total = 0, ones = 0;               //@ begin
  for (let i = digits.length - 1; i >= 0; i--) {
    ones = (ones * 10 + 1) % 1000000007; //@ ones
    total = (total + Number(digits[i]) * (i + 1) * ones) % 1000000007;   //@ add
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int sumOfPieces(String digits) {
    long total = 0, ones = 0;            //@ begin
    for (int i = digits.length() - 1; i >= 0; i--) {
      ones = (ones * 10 + 1) % 1000000007;   //@ ones
      long digit = digits.charAt(i) - '0';
      total = (total + digit * (i + 1) * ones) % 1000000007;   //@ add
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int sumOfPieces(string digits) {
  long long total = 0, ones = 0;         //@ begin
  for (int i = (int) digits.size() - 1; i >= 0; i--) {
    ones = (ones * 10 + 1) % 1000000007; //@ ones
    long long digit = digits[i] - '0';
    total = (total + digit * (i + 1) * ones) % 1000000007;   //@ add
  }
  return total;                          //@ end
}
`,
      },
    },
    {
      id: 'pieces-that-end-here',
      name: 'Carry along what ends here',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each digit one multiplication by ten, one by its place, and two additions. 200,000 digits take about a millisecond.',
      idea: [
        'Put the pieces into groups by the digit they **end** with. All pieces that end at the next digit are old ones with that digit written behind them, and one new piece: the digit alone.',
        'Writing a digit behind a number makes it ten times as large and adds the digit. That happens to every piece of the group at the same moment. So you don\'t need the pieces, only the sum of the group.',
        'The new sum is ten times the old one, plus the digit as often as there are pieces in the group. At the first digit this is one piece, at the second two, and so on. Add up the sums of all groups.',
      ],
      right: 'A piece that ends at a digit either begins there, or it is a piece that ended one digit earlier and got longer. So no piece of the group is missed and none comes twice. At place i, counted from 1, there are i possible beginnings, so exactly i pieces get the new digit. Since every piece ends somewhere, the groups together hold all pieces.',
      use: 'The best way here, and it reads the digits from left to right. So it also works when they arrive one at a time.',
      views: { group: { type: 'grid', label: 'pieces that end at this digit' }, digits: { type: 'row', index: false, label: 'the strip' } },
      *steps({ digits }) {
        const n = digits.length
        const group = (i, tone) => ({ rows: [range(0, n).map((s) => (s < i ? digits.slice(s, i) : '')), range(0, n).map((s) => (s <= i ? digits.slice(s, i + 1) : ''))], left: ['before', 'now'], tone })
        let ending = 0, total = 0
        for (let i = 0; i < n; i++) {
          const d = Number(digits[i]), old = ending, was = total
          ending = ending * 10 + d * (i + 1); total += ending
          yield {
            at: ['grow', 'add'],
            say: i === 0 ? `Only the piece ${d} ends at the first digit. So the total is ${total}.` : `Write ${d} behind ${i === 1 ? 'the old piece' : i === 2 ? 'both old pieces' : `all ${i} old pieces`}, and ${d} alone is new: 10 · ${old} + ${i + 1} · ${d} = ${ending}. The total is ${was} + ${ending} = ${total}.`,
            vars: { ending, total }, digits: { cells: digits, tone: { now: [i], kept: range(0, i) } }, group: group(i, { kept: range(0, i).map((s) => [0, s]), now: range(0, i + 1).map((s) => [1, s]) }),
          }
        }
        yield { at: 'end', say: `Each piece was in the group of its last digit. The sum of all is ${total}.`, vars: { total }, digits: { cells: digits, tone: { good: range(0, n) } }, group: group(n - 1, {}) }
        return total % M
      },
      code: {
        python: `
def sum_of_pieces(digits):
    ending, total = 0, 0
    for i, digit in enumerate(digits):
        ending = (ending * 10 + int(digit) * (i + 1)) % 1000000007   #@ grow
        total += ending                  #@ add
    return total % 1000000007            #@ end
`,
        js: `
function sumOfPieces(digits) {
  let ending = 0, total = 0;
  for (let i = 0; i < digits.length; i++) {
    ending = (ending * 10 + Number(digits[i]) * (i + 1)) % 1000000007;   //@ grow
    total = (total + ending) % 1000000007;   //@ add
  }
  return total;                          //@ end
}
`,
        java: `
class Solution {
  static int sumOfPieces(String digits) {
    long ending = 0, total = 0;
    for (int i = 0; i < digits.length(); i++) {
      long digit = digits.charAt(i) - '0';
      ending = (ending * 10 + digit * (i + 1)) % 1000000007;   //@ grow
      total = (total + ending) % 1000000007;   //@ add
    }
    return (int) total;                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int sumOfPieces(string digits) {
  long long ending = 0, total = 0;
  for (size_t i = 0; i < digits.size(); i++) {
    long long digit = digits[i] - '0';
    ending = (ending * 10 + digit * (i + 1)) % 1000000007;   //@ grow
    total = (total + ending) % 1000000007;   //@ add
  }
  return total;                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves out pieces with a zero in front', js: `
function sumOfPieces(digits) {
  let ending = 0, total = 0, starts = 0;
  for (const digit of digits) {
    if (digit !== '0') starts++;
    ending = (ending * 10 + starts * Number(digit)) % 1000000007;
    total = (total + ending) % 1000000007;
  }
  return total;
}
` },
    { name: 'Counts equal numbers once', js: `
function sumOfPieces(digits) {
  const numbers = new Set();
  for (let start = 0; start < digits.length; start++) {
    for (let end = start + 1; end <= digits.length; end++) numbers.add(BigInt(digits.slice(start, end)));
  }
  let total = 0n;
  for (const number of numbers) total += number;
  return Number(total % 1000000007n);
}
` },
    { name: 'Adds the new digit once', js: lastDigits({ add: 'Number(digits[i])' }) },
    { name: 'Counts places from 0', js: lastDigits({ add: 'i * Number(digits[i])' }) },
    { name: 'Calculates in 32 bits', js: lastDigits({ cut: ' | 0' }).replaceAll('ending * 10', '(ending * 10 | 0)') },
    { name: 'Takes the remainder at the end', js: lastDigits({ rest: '', end: 'total % 1000000007' }) },
  ],
  mistakes: [
    { title: 'Throwing away pieces that begin with zero', text: 'The piece 052 is worth 52, and it counts beside the piece 52. Leaving it out means that the zeros begin no pieces, but they do.', wrong: 'Leaves out pieces with a zero in front', shows: { digits: '402' } },
    { title: 'Adding the new digit only once', text: 'The digit is written behind every piece of the group, so each of them grows by it. With only one of them you add up the beginnings of the strip and nothing else.', wrong: 'Adds the new digit once', shows: { digits: '36' } },
    { title: 'A set of numbers', text: 'A set keeps each number once. But pieces count by their place on the strip, so two equal digits are two pieces.', wrong: 'Counts equal numbers once', shows: { digits: '55' } },
    { title: 'Using int for the products', text: 'Ten times a remainder can be ten billion, and that is too much for 32 bits. In Java and C++ the sums have to be 64-bit numbers, although the answer is an `int`.' },
    { title: 'The remainder only at the very end', text: 'In JavaScript nothing breaks with a message: the sum gets larger than 2⁵³, its last digits are rounded away, and the remainder is some other number. Take it in every step.' },
  ],
  questions: [
    { q: 'How many pieces does a strip with n digits have?', a: 'n · (n + 1) / 2. There are n single digits, n - 1 pairs, n - 2 pieces of three and so on down to the whole strip. With 4 digits these are 4 + 3 + 2 + 1 = 10.' },
    { q: 'Could the remainder of the sum be 0?', a: 'Yes, if the sum happens to be a multiple of 1,000,000,007. So a 0 in the answer does not always mean that the strip shows only zeros.' },
    { q: 'What if only different numbers should count?', a: 'That is a much harder question. Equal pieces then have to be found without reading all of them, for example with an automaton that stores all pieces of a text in a small graph.' },
    { q: 'Does the same way work in another base?', a: 'Yes. Put the base in place of the 10: writing a digit behind a number in base 2 doubles it. Nothing else changes.' },
  ],
  related: ['how-often-does-the-digit-one-occur', 'sum-of-digits-until-one-is-left', 'write-a-number-in-another-base'],
}
