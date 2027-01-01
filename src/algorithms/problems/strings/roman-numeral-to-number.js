const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const VALUE = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
const FULL = [['CM', 'DCCCC'], ['CD', 'CCCC'], ['XC', 'LXXXX'], ['XL', 'XXXX'], ['IX', 'VIIII'], ['IV', 'IIII']]
const numberOf = (numeral) => [...numeral].reduce((sum, x, i) => sum + (VALUE[x] < VALUE[numeral[i + 1]] ? -VALUE[x] : VALUE[x]), 0)
const numeralOf = (number) => {
  let left = number, text = ''
  for (const [sign, value] of [['M', 1000], ['CM', 900], ['D', 500], ['CD', 400], ['C', 100], ['XC', 90], ['L', 50], ['XL', 40], ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]) while (left >= value) { text += sign; left -= value }
  return text
}

export default {
  rank: 215,
  title: 'Roman numeral to number',
  known: ['Roman numerals'],
  also: ['roman to integer', 'convert Roman numerals'],
  level: 'easy',
  tags: ['simulation', 'maths'],
  topics: ['arrays'],
  about: 'Work out the value of a number that is written in Roman numerals, such as a year on an old house.',

  task: [
    'Above the door of an old house stands the year it was built, in Roman numerals. The signs are worth: I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, M = 1000.',
    'They stand from large to small and are added up. There are six exceptions, in which a smaller sign stands directly in front of a larger one and is taken off: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, CM = 900.',
    'You get such a `numeral`, written by these rules. Return its value.',
  ],
  call: {
    name: 'romanToNumber',
    takes: { numeral: { type: 'string', label: 'Numeral', least: 1, upTo: 15, most: 10, letters: 'IVXLCDM', lettersSay: 'only the signs I, V, X, L, C, D and M, as capital letters' } },
    gives: 'int',
    valid: ({ numeral }) => (numeralOf(numberOf(numeral)) === numeral && numberOf(numeral) < 4000 ? undefined : 'Numeral: this is not written by the rules. For example, 9 is IX and not VIIII or IIX.'),
  },
  examples: [
    { in: { numeral: 'MCDXIX' }, out: 1419, why: 'M is 1000, CD is 400, X is 10 and IX is 9.' },
    { in: { numeral: 'LXXXII' }, out: 82, why: 'No smaller sign stands in front of a larger one, so all are added: 50 + 30 + 2.' },
    { in: { numeral: 'XCIV' }, out: 94, why: 'Two pairs: XC is 90 and IV is 4.' },
  ],
  limits: [
    { is: 'Numbers from 1 to 3,999', so: 'More is not possible with these signs, because there is none for 5,000.', met: ({ numeral }) => numeral === 'MMMCMXCIX' },
    { is: '1 to 15 signs', so: 'The longest one is 3,888, written MMMDCCCLXXXVIII. Speed does not matter, the exceptions do.' },
  ],
  hints: [
    'Without the exceptions it would be a plain sum. How can you see that a sign belongs to an exception?',
    'In all six pairs a smaller sign stands directly in front of a larger one. Nowhere else does this happen.',
    'So look at each sign together with the one behind it. What does the smaller one of a pair add to the sum?',
  ],
  asks: {
    views: { numeral: { type: 'row', label: 'numeral' }, value: { type: 'row', label: 'worth', index: false } },
    *steps({ numeral }) {
      const worth = [1000, 100, 500, 10, 1, 10]
      const draw = (say, tone = {}, low = tone, cells = worth) => ({ say, numeral: { cells: numeral, tone }, value: { cells, tone: low } })
      yield draw('You get a number in Roman numerals. Each sign has a value of its own.')
      yield draw('M stands in front of a smaller sign. It is added: 1000.', { good: [0] })
      yield draw('Adding C and D would give 600. But the smaller C stands directly in front of D, so that is wrong.', { bad: [1, 2] })
      yield draw('C is taken off D. The pair CD is worth 500 − 100 = 400.', { pair: [1, 2] })
      yield draw('X is 10. Behind it comes the smaller I, so X is added.', { good: [3] })
      yield draw('I stands in front of the larger X. The pair IX is worth 9.', { pair: [4, 5] })
      yield draw('Asked for is the sum: 1000 + 400 + 10 + 9 = 1419.', { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'The smallest number', in: { numeral: 'I' } },
    { name: 'A single pair', in: { numeral: 'IV' } },
    { name: 'The same sign three times', in: { numeral: 'CCC' } },
    { name: 'A pair of tens', in: { numeral: 'XL' } },
    { name: 'A pair of hundreds', in: { numeral: 'CM' } },
    { name: 'All pairs with nine', in: { numeral: 'MMMCMXCIX' } },
    { name: 'All pairs with four', in: { numeral: 'CDXLIV' } },
    { name: 'The longest numeral', in: { numeral: 'MMMDCCCLXXXVIII' } },
    { name: 'Every sign once', in: { numeral: 'MDCLXVI' } },
    { name: 'A large sign after a pair', in: { numeral: 'MCMV' } },
  ],
  random(r) {
    let numeral
    do { numeral = numeralOf(r.pick([r.int(1, 60), r.int(1, 999), r.int(1, 3999)])) } while (numeral.length > 10)
    return { numeral }
  },
  worst: (n) => ({ numeral: 'M'.repeat(n) }),

  approaches: [
    {
      id: 'write-pairs-out',
      name: 'Write the six pairs out in full, then add',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of signs, at most 15. Six times the numeral is searched for a pair, then one walk adds up. Written out in full, 3,999 has 18 signs, more than any other number.',
      idea: [
        'On many clocks the 4 is written as IIII. If all numbers were written like that, without pairs, the value would be a plain sum.',
        'So replace each pair by signs that are only added: CM by DCCCC, CD by CCCC, XC by LXXXX, XL by XXXX, IX by VIIII and IV by IIII. The value stays the same. Then add up all signs.',
      ],
      right: 'Each replacement has the same value as its pair: DCCCC is 500 + 400 = 900. Two pairs never share a sign, since behind a pair only smaller signs follow. So no replacement tears another pair apart, and none makes a new one. After it no smaller sign stands in front of a larger one, and then only adding is left.',
      use: 'When you want to see at a glance that the rules are kept. Each exception is one line in a table.',
      views: { numeral: { type: 'row', label: 'numeral' }, sum: { type: 'map', label: 'added up' } },
      *steps({ numeral: given }) {
        let numeral = given
        const sums = []
        yield { at: 'full', say: 'First get rid of the exceptions. Look for each of the six pairs, the largest one first.', vars: {}, numeral: { cells: numeral }, sum: { pairs: sums } }
        const missing = []
        for (const [pair, full] of FULL) {
          const at = numeral.indexOf(pair)
          if (at < 0) { missing.push(pair); continue }
          numeral = numeral.replace(pair, full)
          yield { at: 'full', say: `${pair} stands at place ${at}. Write it out as ${full}, that is ${numberOf(pair)} as well.`, vars: { pair }, numeral: { cells: numeral, tone: { pair: range(at, at + full.length) } } }
        }
        if (missing.length) yield { at: 'full', say: missing.length === 6 ? 'None of the six pairs is there, so nothing has to be written out.' : `The other pairs, ${missing.join(', ')}, do not occur. Now all signs stand from large to small.`, vars: {}, numeral: { cells: numeral, tone: { kept: range(0, numeral.length) } } }
        let number = 0
        for (let i = 0; i < numeral.length;) {
          const sign = numeral[i], end = numeral.lastIndexOf(sign) + 1, part = (end - i) * VALUE[sign]
          number += part
          sums.push([sign, part])
          yield { at: 'add', say: end - i === 1 ? `${sign} stands there once and adds ${VALUE[sign]}. The sum is ${number}.` : `${sign} stands there ${end - i} times and adds ${end - i} · ${VALUE[sign]} = ${part}. The sum is ${number}.`, vars: { number }, numeral: { cells: numeral, tone: { kept: range(0, i), now: range(i, end) } }, sum: { pairs: sums, tone: { now: [sign] } } }
          i = end
        }
        yield { at: 'end', say: `No sign is left. The number is ${number}.`, vars: { number }, numeral: { cells: numeral, tone: { good: range(0, numeral.length) } }, sum: { pairs: sums } }
        return number
      },
      code: {
        python: `
FULL = {"CM": "DCCCC", "CD": "CCCC", "XC": "LXXXX",
        "XL": "XXXX", "IX": "VIIII", "IV": "IIII"}
VALUE = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def roman_to_number(numeral):
    for pair, full in FULL.items():
        numeral = numeral.replace(pair, full)     #@ full
    number = 0
    for sign in numeral:
        number += VALUE[sign]                     #@ add
    return number                                 #@ end
`,
        js: `
const FULL = { CM: 'DCCCC', CD: 'CCCC', XC: 'LXXXX', XL: 'XXXX', IX: 'VIIII', IV: 'IIII' };
const VALUE = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function romanToNumber(numeral) {
  for (const pair in FULL) {
    numeral = numeral.replace(pair, FULL[pair]);   //@ full
  }
  let number = 0;
  for (const sign of numeral) {
    number += VALUE[sign];                        //@ add
  }
  return number;                                  //@ end
}
`,
        java: `
import java.util.Map;

class Solution {
  static final Map<String, String> FULL = Map.of("CM", "DCCCC", "CD", "CCCC",
      "XC", "LXXXX", "XL", "XXXX", "IX", "VIIII", "IV", "IIII");
  static final Map<Character, Integer> VALUE =
      Map.of('I', 1, 'V', 5, 'X', 10, 'L', 50, 'C', 100, 'D', 500, 'M', 1000);

  static int romanToNumber(String numeral) {
    for (String pair : FULL.keySet()) {
      numeral = numeral.replace(pair, FULL.get(pair));   //@ full
    }
    int number = 0;
    for (char sign : numeral.toCharArray()) {
      number += VALUE.get(sign);                  //@ add
    }
    return number;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

int romanToNumber(string numeral) {
  const unordered_map<string, string> full = {{"CM", "DCCCC"}, {"CD", "CCCC"},
      {"XC", "LXXXX"}, {"XL", "XXXX"}, {"IX", "VIIII"}, {"IV", "IIII"}};
  const unordered_map<char, int> value = {{'I', 1}, {'V', 5}, {'X', 10},
      {'L', 50}, {'C', 100}, {'D', 500}, {'M', 1000}};
  for (const auto& [pair, signs] : full) {
    size_t at = numeral.find(pair);
    if (at != string::npos) numeral.replace(at, 2, signs);   //@ full
  }
  int number = 0;
  for (char sign : numeral) {
    number += value.at(sign);                     //@ add
  }
  return number;                                  //@ end
}
`,
      },
    },
    {
      id: 'look-at-the-next-sign',
      name: 'Take a sign off when a larger one follows',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk, and for each sign one look at the next. Besides the table with seven values only the sum is stored.',
      idea: [
        'The six pairs have one thing in common: a smaller sign stands in front of a larger one. So they need not be known one by one.',
        'Go through the signs from left to right. If the next sign is worth more, take this one off the sum. In all other cases add it, also if both are equal or if there is no next sign.',
      ],
      right: 'The larger sign of a pair is added when its turn comes, so the pair gives large minus small, and that is its value. A sign that stands in no pair is never in front of a larger one, because the numeral goes from large to small. So it is added, as the rules say.',
      use: 'The usual answer. It is short and has no list of exceptions that could be incomplete.',
      views: { numeral: { type: 'row', label: 'numeral' }, share: { type: 'row', label: 'counts as', index: false } },
      *steps({ numeral }) {
        const n = numeral.length, share = Array(n).fill('')
        let number = 0
        yield { at: 'begin', say: 'Wanted is the sum, and it begins at 0. Compare each sign with the one behind it: in front of a larger one it is taken off, otherwise it is added.', vars: { number }, numeral: { cells: numeral }, share: { cells: share } }
        for (let i = 0; i < n; i++) {
          const value = VALUE[numeral[i]], next = VALUE[numeral[i + 1]] ?? 0, off = value < next
          number += off ? -value : value
          share[i] = off ? `-${value}` : value
          const say = off
            ? `${numeral[i]} is ${value}, but the larger ${numeral[i + 1]} follows. So take ${value} off, the sum is ${number}. The ${next} comes next.`
            : i + 1 === n ? `${numeral[i]} is the last sign, so add ${value}. The sum is ${number}.` : `${numeral[i]} is ${value}, and ${numeral[i + 1]} behind it is ${next === value ? 'worth the same' : 'smaller'}. Add ${value}, the sum is ${number}.`
          yield { at: off ? ['look', 'minus'] : ['look', 'plus'], say, vars: { i, value, next, number }, numeral: { cells: numeral, at: { i }, tone: off ? { bad: [i], pair: [i + 1] } : { good: [i], ...(i + 1 < n ? { pair: [i + 1] } : {}) } }, share: { cells: share, tone: { [off ? 'bad' : 'good']: [i] } } }
        }
        yield { at: 'end', say: `Every sign has been counted once. The number is ${number}.`, vars: { number }, numeral: { cells: numeral, at: {}, tone: {} }, share: { cells: share, tone: {} } }
        return number
      },
      code: {
        python: `
VALUE = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100, "D": 500, "M": 1000}


def roman_to_number(numeral):
    number = 0                                    #@ begin
    for i, sign in enumerate(numeral):
        value = VALUE[sign]
        next_value = VALUE[numeral[i + 1]] if i + 1 < len(numeral) else 0   #@ look
        if value < next_value:
            number -= value                       #@ minus
        else:
            number += value                       #@ plus
    return number                                 #@ end
`,
        js: `
const VALUE = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

function romanToNumber(numeral) {
  let number = 0;                                 //@ begin
  for (let i = 0; i < numeral.length; i++) {
    const value = VALUE[numeral[i]];
    const next = i + 1 < numeral.length ? VALUE[numeral[i + 1]] : 0;   //@ look
    if (value < next) number -= value;            //@ minus
    else number += value;                         //@ plus
  }
  return number;                                  //@ end
}
`,
        java: `
import java.util.Map;

class Solution {
  static final Map<Character, Integer> VALUE =
      Map.of('I', 1, 'V', 5, 'X', 10, 'L', 50, 'C', 100, 'D', 500, 'M', 1000);

  static int romanToNumber(String numeral) {
    int number = 0;                               //@ begin
    for (int i = 0; i < numeral.length(); i++) {
      int value = VALUE.get(numeral.charAt(i));
      int next = i + 1 < numeral.length() ? VALUE.get(numeral.charAt(i + 1)) : 0;   //@ look
      if (value < next) number -= value;          //@ minus
      else number += value;                       //@ plus
    }
    return number;                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

int romanToNumber(const string& numeral) {
  const unordered_map<char, int> values = {{'I', 1}, {'V', 5}, {'X', 10},
      {'L', 50}, {'C', 100}, {'D', 500}, {'M', 1000}};
  int number = 0;                                 //@ begin
  for (size_t i = 0; i < numeral.size(); i++) {
    int value = values.at(numeral[i]);
    int next = i + 1 < numeral.size() ? values.at(numeral[i + 1]) : 0;   //@ look
    if (value < next) number -= value;            //@ minus
    else number += value;                         //@ plus
  }
  return number;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds up all signs',
      js: `
function romanToNumber(numeral) {
  const value = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  return [...numeral].reduce((sum, sign) => sum + value[sign], 0);
}
`,
    },
    {
      name: 'Takes the smaller sign off once, though it was added before',
      js: `
function romanToNumber(numeral) {
  const value = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sum = 0, last = 0;
  for (const sign of numeral) {
    sum += value[sign];
    if (last < value[sign]) sum -= last;
    last = value[sign];
  }
  return sum;
}
`,
    },
    {
      name: 'Takes a sign off in front of an equal one too',
      js: `
function romanToNumber(numeral) {
  const value = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sum = 0;
  for (let i = 0; i < numeral.length; i++) {
    if (i + 1 < numeral.length && value[numeral[i]] <= value[numeral[i + 1]]) sum -= value[numeral[i]];
    else sum += value[numeral[i]];
  }
  return sum;
}
`,
    },
    {
      name: 'Knows only the pairs with I',
      js: `
function romanToNumber(numeral) {
  const value = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sum = 0;
  for (let i = 0; i < numeral.length; i++) {
    if (numeral[i] === 'I' && i + 1 < numeral.length && numeral[i + 1] !== 'I') sum -= 1;
    else sum += value[numeral[i]];
  }
  return sum;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding everything up', text: 'That works for LXXXII and for all numbers without a 4 or a 9 in them. IX becomes 11 instead of 9.', wrong: 'Adds up all signs', shows: { numeral: 'IX' } },
    { title: 'Taking off only once', text: 'Whoever looks back instead of ahead has added the smaller sign already when the larger one comes. Then it has to be taken off twice: once to undo the adding and once for the rule. Otherwise XL becomes 50 and not 40.', wrong: 'Takes the smaller sign off once, though it was added before', shows: { numeral: 'XL' } },
    { title: 'Using <= in place of <', text: 'Equal signs side by side are added. With `<=` the first two X in XXX are taken off, and minus 10 comes out.', wrong: 'Takes a sign off in front of an equal one too', shows: { numeral: 'XXX' } },
    { title: 'Forgetting the pairs for tens and hundreds', text: 'IV and IX are well known, but XL, XC, CD and CM follow the same rule. Comparing the values catches all six at once.', wrong: 'Knows only the pairs with I', shows: { numeral: 'CD' } },
    { title: 'Reading behind the last sign', text: 'The last sign has no next one. In Java and C++ asking for it is an error or gives nonsense. Treat the missing sign as 0, then the last one is added.' },
  ],
  questions: [
    { q: 'Why do some clocks show IIII and not IV?', a: 'Both ways were in use for a long time, and the strict rule with IV came to stay only later. On a clock face IIII also balances the heavy VIII on the other side. This task uses the strict form.' },
    { q: 'How do I check whether a numeral is written correctly?', a: 'Work out its value, turn the value back into a numeral and compare. If both texts are equal and the value is at most 3,999, it is correct. Without this limit MMMM would pass. This check is shorter than testing every rule.' },
    { q: 'How do I turn a number into a numeral?', a: 'Take the thirteen values from 1000 down to 1, with the pairs 900, 400, 90, 40, 9 and 4 among them. As long as the value fits into what is left, write its signs and take it off.' },
    { q: 'Why does the largest number end at 3,999?', a: 'M may stand three times at most, and 4,000 would need a sign for 5,000. In old times a line above a sign made it a thousand times larger, but that is not part of the seven signs.' },
    { q: 'Can I also walk from the right to the left?', a: 'Yes. Then remember the value of the sign you saw before. If the new one is smaller, take it off, else add it. It is the same rule, and there is no missing sign at the end to think of.' },
  ],
}
