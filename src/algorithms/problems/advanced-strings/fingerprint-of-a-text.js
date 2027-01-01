const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const codeOf = (letter) => letter.charCodeAt(0) - 96
const codes = (text) => [...text].map(codeOf)

export default {
  rank: 221,
  title: 'Fingerprint of a text',
  known: ['polynomial rolling hash', "Horner's rule"],
  also: ['string hash', 'polynomial hash', 'hash of a string modulo m'],
  level: 'easy',
  tags: ['rolling hash', 'remainders', 'maths'],
  topics: ['hash-tables'],
  about: 'Read a text as digits of a number in a large base and give the remainder of this number by m.',

  task: [
    'A library wants to know quickly whether two long texts are different. So each text gets a short number, its fingerprint.',
    'Every letter counts as a digit: a = 1, b = 2, up to z = 26. Written one behind the other, the digits form a number in the given `base`, just as 2514 means 2 · 10³ + 5 · 10² + 1 · 10 + 4 in base 10. A digit may be larger than the base, that does not matter. Return the remainder of this number after dividing it by `m`.',
  ],
  call: {
    name: 'fingerprint',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      base: { type: 'int', label: 'Base', min: 2, max: 1000, most: 1000 },
      m: { type: 'int', label: 'Remainder by', min: 1, max: 1000000000, most: 9999 },
    },
    gives: 'int',
  },
  examples: [
    { in: { text: 'bead', base: 10, m: 97 }, out: 89, why: 'The digits are 2, 5, 1, 4, so the number is 2514. That is 25 · 97 + 89.' },
    { in: { text: 'abed', base: 10, m: 97 }, out: 90, why: 'The same letters in another order: 1254 = 12 · 97 + 90. So the order counts.' },
    { in: { text: 'zoo', base: 31, m: 1000 }, out: 466, why: '26 · 961 + 15 · 31 + 15 = 25,466. A digit such as 26 is fine in base 31.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'The number itself could have 300,000 digits. It must not be worked out in full.' },
    { is: 'Base from 2 to 1,000', so: 'Any base works. A useful one is larger than the largest digit, so that different texts give different numbers.' },
    { is: 'm from 1 to 1,000,000,000', so: 'A remainder times the base can reach 10¹², and that needs 64 bits.' },
  ],
  hints: [
    'You know the number of “bea” in base 10: 251. How do you get that of “bead” from it?',
    'Reading one more digit means: everything so far moves up by one place, and the new digit is added. What is that as a calculation?',
    'The number gets too large. But you only want the remainder. May you take it after each step instead of only at the end?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, digit: { type: 'row', label: 'letter as a digit', index: false }, worth: { type: 'row', label: 'worth', index: false } },
    *steps() {
      const cells = 'bead', digits = [2, 5, 1, 4], worth = ['2000', '500', '10', '4']
      const draw = (say, tone, low, last = Array(4).fill('')) => ({ say, text: { cells, tone }, digit: { cells: low, tone }, worth: { cells: last, tone } })
      yield draw('You get a text, a base and a number m. Here the base is 10 and m is 97.', {}, Array(4).fill(''))
      yield draw('Each letter becomes a digit: b is the second letter of the alphabet, so 2.', { pair: [0, 1, 2, 3] }, digits)
      yield draw('In base 10 the four digits are the number 2514. The b in front is worth 2 · 1000.', { now: [0] }, digits, worth)
      yield draw('Adding the digits alone, 2 + 5 + 1 + 4 = 12, would be wrong. “abed” would get 12 as well.', { bad: [0, 1, 2, 3] }, digits)
      yield draw('Divide by 97: 2514 = 25 · 97 + 89. Asked for is the remainder: 89.', { good: [0, 1, 2, 3] }, digits, worth)
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'k', base: 31, m: 100 }, breaks: 'Code that adds first and multiplies afterwards.', catches: ['Adds first and multiplies afterwards'] },
    { name: 'One letter, larger than m', in: { text: 'z', base: 31, m: 7 }, breaks: 'Code that adds first and multiplies afterwards.', catches: ['Adds first and multiplies afterwards'] },
    { name: 'm is 1', in: { text: 'fig', base: 31, m: 1 }, breaks: 'A fingerprint that begins with 1 and never takes its remainder: divided by 1, everything leaves 0.' },
    { name: 'The remainder is 0', in: { text: 'ab', base: 10, m: 12 }, breaks: 'Code that gives the first letter the smallest place.', catches: ['Adds the digits without looking at their places', 'Gives the first letter the smallest place'] },
    { name: 'The base is a multiple of m', in: { text: 'cab', base: 100, m: 10 }, breaks: 'Code that adds the digits without looking at their places.', catches: ['Adds the digits without looking at their places', 'Gives the first letter the smallest place', 'Adds first and multiplies afterwards'] },
    { name: 'All letters equal', in: { text: 'aaaaaa', base: 2, m: 1000 }, breaks: 'Code that adds the digits without looking at their places, or that adds first and multiplies afterwards.', catches: ['Adds the digits without looking at their places', 'Adds first and multiplies afterwards'] },
    { name: 'More than 32 bits on the way', in: { text: 'zzzzzzz', base: 1000, m: 1000000000 }, breaks: 'Code that takes the remainder only at the very end.', catches: ['Adds the digits without looking at their places', 'Adds first and multiplies afterwards', 'Takes the remainder only at the very end'] },
    { name: 'More than 64 bits in full', in: { text: 'nebuchadnezzarsringfingerprint', base: 257, m: 999999937 }, breaks: 'Code that gives the first letter the smallest place, or that takes the remainder only at the very end.', catches: ['Adds the digits without looking at their places', 'Gives the first letter the smallest place', 'Adds first and multiplies afterwards', 'Takes the remainder only at the very end'] },
    { name: 'A sentence without gaps', in: { text: 'thequickbrownfoxjumpsoverthelazydog', base: 31, m: 1000003 }, breaks: 'Code that gives the first letter the smallest place, or that takes the remainder only at the very end.', catches: ['Adds the digits without looking at their places', 'Gives the first letter the smallest place', 'Adds first and multiplies afterwards', 'Takes the remainder only at the very end'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Work out the power for each place” runs out of time here.', catches: ['each-power-anew', 'Adds the digits without looking at their places', 'Gives the first letter the smallest place', 'Adds first and multiplies afterwards', 'Takes the remainder only at the very end'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Work out the power for each place” runs out of time here.', catches: ['each-power-anew', 'Adds the digits without looking at their places', 'Adds first and multiplies afterwards', 'Takes the remainder only at the very end'] },
  ],
  random(r, n = r.int(1, 7)) {
    return { text: r.word(n, n > 20 ? 'abcdefghijklmnopqrstuvwxyz' : 'abcdeiz'), base: n > 20 ? r.int(200, 1000) : r.pick([2, 10, 31, 100]), m: n > 20 ? r.int(900000000, 1000000000) : r.pick([7, 10, 97, 1000, 9999]) }
  },
  worst: (n) => ({ text: 'z'.repeat(n), base: 1000, m: 999999999 }),

  approaches: [
    {
      id: 'each-power-anew',
      name: 'Work out the power for each place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'The first letter stands in front of n − 1 others, so its power takes n − 1 multiplications, the next one n − 2, and so on. Together that is about n² / 2.',
      idea: [
        'Follow the definition. The letter at place i has n − 1 − i letters behind it, so its digit is multiplied by the base that many times.',
        'Take the remainder by m after each multiplication, so that the numbers stay small. Add up what all letters are worth, and take the remainder of the sum too.',
      ],
      right: 'The number is the sum of all digits, each times the power of its place. Whether the remainder is taken in between or at the end makes no difference: taking away a multiple of m changes a sum or a product only by a multiple of m. So the last remainder is that of the full number.',
      use: 'For a short text, or to check a quicker way with a few numbers.',
      views: { text: { type: 'row', label: 'text' }, digit: { type: 'row', label: 'letter as a digit', index: false }, worth: { type: 'row', label: 'worth, remainder by m', index: false } },
      *steps({ text, base, m }) {
        const n = text.length, digits = codes(text), worth = Array(n).fill('')
        let print = 0
        yield { at: 'begin', say: `Turn the letters into digits. Each one is multiplied by ${base} once for every letter behind it.`, vars: { print }, text: { cells: text }, digit: { cells: digits }, worth: { cells: worth } }
        for (let i = 0; i < n; i++) {
          const behind = n - 1 - i
          let share = digits[i] % m
          for (let k = 0; k < behind; k++) share = (share * base) % m
          worth[i] = share
          const old = print
          print = (print + share) % m
          yield { at: ['power', 'add'], say: `${text[i]} is ${digits[i]} and has ${behind === 1 ? '1 letter' : `${behind || 'no'} letters`} behind it. ${behind ? `${digits[i]} times ${base}, done ${behind === 1 ? 'once' : `${behind} times`}, leaves ${share}` : `So it is worth ${share}`}. The sum goes from ${old} to ${print}.`, vars: { share, print }, text: { cells: text, tone: { now: [i], pair: range(i + 1, n) } }, digit: { cells: digits, tone: { now: [i] } }, worth: { cells: worth, tone: { good: [i] } } }
        }
        yield { at: 'end', say: `All letters are added up. The fingerprint is ${print}.`, vars: { print }, text: { cells: text, tone: {} }, digit: { cells: digits }, worth: { cells: worth, tone: { good: range(0, n) } } }
        return print
      },
      code: {
        python: `
def fingerprint(text, base, m):
    n = len(text)
    value = 0                                       #@ begin
    for i, letter in enumerate(text):
        share = (ord(letter) - ord("a") + 1) % m
        for _ in range(n - 1 - i):
            share = share * base % m                #@ power
        value = (value + share) % m                 #@ add
    return value                                    #@ end
`,
        js: `
function fingerprint(text, base, m) {
  const n = text.length;
  let value = 0;                                    //@ begin
  for (let i = 0; i < n; i++) {
    let share = (text.charCodeAt(i) - 96) % m;
    for (let k = i + 1; k < n; k++) {
      share = (share * base) % m;                   //@ power
    }
    value = (value + share) % m;                    //@ add
  }
  return value;                                     //@ end
}
`,
        java: `
class Solution {
  static int fingerprint(String text, int base, int m) {
    int n = text.length();
    long value = 0;                                 //@ begin
    for (int i = 0; i < n; i++) {
      long share = (text.charAt(i) - 'a' + 1) % m;
      for (int k = i + 1; k < n; k++) {
        share = share * base % m;                   //@ power
      }
      value = (value + share) % m;                  //@ add
    }
    return (int) value;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fingerprint(const string& text, int base, int m) {
  int n = text.size();
  long long value = 0;                              //@ begin
  for (int i = 0; i < n; i++) {
    long long share = (text[i] - 'a' + 1) % m;
    for (int k = i + 1; k < n; k++) {
      share = share * base % m;                     //@ power
    }
    value = (value + share) % m;                    //@ add
  }
  return value;                                     //@ end
}
`,
      },
    },
    {
      id: 'power-grows-along',
      name: 'Begin at the end and let the power grow',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications for each letter, one for its share and one for the next power.',
      idea: [
        'The power of a place is the power of the place behind it, times the base. So if you go from the last letter to the first, one multiplication is enough to get the next power.',
        'Keep `power`, beginning with 1. For each letter add its digit times `power`, then multiply `power` by the base.',
      ],
      right: 'The last letter is worth its digit times 1. Each step to the left makes the place worth `base` times as much, and `power` is multiplied by exactly that. So for every letter `power` is the right one, as a remainder by m, and the same sum comes out as before.',
      use: 'When letters are added at the front: the old fingerprint stays, only one share is added.',
      views: { text: { type: 'row', label: 'text' }, digit: { type: 'row', label: 'letter as a digit', index: false }, power: { type: 'row', label: 'power of the place, remainder by m', index: false } },
      *steps({ text, base, m }) {
        const n = text.length, digits = codes(text), powers = Array(n).fill('')
        let print = 0, power = 1 % m
        yield { at: 'begin', say: 'Begin with the last letter. Its place is the ones, so the power is 1.', vars: { power, print }, text: { cells: text }, digit: { cells: digits }, power: { cells: powers } }
        for (let i = n - 1; i >= 0; i--) {
          const old = print, now = power
          powers[i] = power
          print = (print + digits[i] * power) % m
          power = (power * base) % m
          yield { at: ['add', 'power'], say: `${old} + ${digits[i]} · ${now} = ${old + digits[i] * now}, remainder ${print}. ${i ? `One place further left the power is ${now} · ${base} = ${now * base}, remainder ${power}.` : 'That was the first letter.'}`, vars: { power, print }, text: { cells: text, at: { i }, tone: { now: [i], kept: range(i + 1, n) } }, digit: { cells: digits, tone: { now: [i] } }, power: { cells: powers, tone: { good: [i] } } }
        }
        yield { at: 'end', say: `No letter is left. The fingerprint is ${print}.`, vars: { print }, text: { cells: text, at: {}, tone: { good: range(0, n) } }, digit: { cells: digits }, power: { cells: powers } }
        return print
      },
      code: {
        python: `
def fingerprint(text, base, m):
    value, power = 0, 1                             #@ begin
    for letter in reversed(text):
        digit = ord(letter) - ord("a") + 1
        value = (value + digit * power) % m         #@ add
        power = power * base % m                    #@ power
    return value                                    #@ end
`,
        js: `
function fingerprint(text, base, m) {
  let value = 0, power = 1;                         //@ begin
  for (let i = text.length - 1; i >= 0; i--) {
    const digit = text.charCodeAt(i) - 96;
    value = (value + digit * power) % m;            //@ add
    power = (power * base) % m;                     //@ power
  }
  return value;                                     //@ end
}
`,
        java: `
class Solution {
  static int fingerprint(String text, int base, int m) {
    long value = 0, power = 1;                      //@ begin
    for (int i = text.length() - 1; i >= 0; i--) {
      int digit = text.charAt(i) - 'a' + 1;
      value = (value + digit * power) % m;          //@ add
      power = power * base % m;                     //@ power
    }
    return (int) value;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fingerprint(const string& text, int base, int m) {
  long long value = 0, power = 1;                   //@ begin
  for (int i = (int)text.size() - 1; i >= 0; i--) {
    int digit = text[i] - 'a' + 1;
    value = (value + digit * power) % m;            //@ add
    power = power * base % m;                       //@ power
  }
  return value;                                     //@ end
}
`,
      },
    },
    {
      id: 'multiply-and-add',
      name: 'Multiply and add from left to right',
      time: 'O(n)', space: 'O(1)',
      cost: 'One multiplication, one addition and one remainder for each letter. No power is needed at all.',
      idea: [
        'Think of typing a number into a calculator: after 2, 5 and 1 it shows 251. If you type 4, everything moves up one place and the 4 is added. That is 251 · 10 + 4.',
        'Do the same with the letters. For each one multiply the value so far by the base and add the new digit.',
        'After each step take the remainder by m. So the value never gets larger than m times the base, plus 26.',
      ],
      right: 'After each letter `value` is the fingerprint of the beginning read so far. It starts right with 0 for nothing. One more letter gives every digit before it one place more, and that is the multiplication by the base. Its own digit stands in the ones, so it is added as it is. Taking the remainder in between does not change the last one.',
      use: 'The usual way. It reads the text once from the front, so it also works while the text is still coming in.',
      views: { text: { type: 'row', label: 'text' }, digit: { type: 'row', label: 'letter as a digit', index: false }, value: { type: 'row', label: 'fingerprint of the text up to here', index: false } },
      *steps({ text, base, m }) {
        const n = text.length, digits = codes(text), values = Array(n).fill('')
        let value = 0
        yield { at: 'begin', say: 'Wanted is the fingerprint of the whole text. Keep the one of the letters read so far. Nothing is read yet, so it is 0.', vars: { value }, text: { cells: text }, digit: { cells: digits }, value: { cells: values } }
        for (let i = 0; i < n; i++) {
          const old = value, full = old * base + digits[i]
          value = full % m
          values[i] = value
          yield { at: 'step', say: `${text[i]}: ${i ? `move ${old} up one place and add ${digits[i]}, ${old} · ${base} + ${digits[i]} = ${full}` : `the first digit is ${digits[i]}`}. ${full < m ? `That is less than ${m}, so it stays.` : `Remainder by ${m}: ${value}.`}`, vars: { value }, text: { cells: text, at: { i }, tone: { kept: range(0, i), now: [i] } }, digit: { cells: digits, tone: { now: [i] } }, value: { cells: values, tone: { good: [i], ...(i ? { pair: [i - 1] } : {}) } } }
        }
        yield { at: 'end', say: `The last value belongs to the whole text. The fingerprint is ${value}.`, vars: { value }, text: { cells: text, at: {}, tone: { good: range(0, n) } }, digit: { cells: digits }, value: { cells: values, tone: { good: [n - 1] } } }
        return value
      },
      code: {
        python: `
def fingerprint(text, base, m):
    value = 0                                       #@ begin
    for letter in text:
        digit = ord(letter) - ord("a") + 1
        value = (value * base + digit) % m          #@ step
    return value                                    #@ end
`,
        js: `
function fingerprint(text, base, m) {
  let value = 0;                                    //@ begin
  for (let i = 0; i < text.length; i++) {
    const digit = text.charCodeAt(i) - 96;
    value = (value * base + digit) % m;             //@ step
  }
  return value;                                     //@ end
}
`,
        java: `
class Solution {
  static int fingerprint(String text, int base, int m) {
    long value = 0;                                 //@ begin
    for (int i = 0; i < text.length(); i++) {
      int digit = text.charAt(i) - 'a' + 1;
      value = (value * base + digit) % m;           //@ step
    }
    return (int) value;                             //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int fingerprint(const string& text, int base, int m) {
  long long value = 0;                              //@ begin
  for (char letter : text) {
    int digit = letter - 'a' + 1;
    value = (value * base + digit) % m;             //@ step
  }
  return value;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the digits without looking at their places',
      js: `
function fingerprint(text, base, m) {
  let sum = 0;
  for (const letter of text) sum += letter.charCodeAt(0) - 96;
  return sum % m;
}
`,
    },
    {
      name: 'Gives the first letter the smallest place',
      js: `
function fingerprint(text, base, m) {
  let value = 0, power = 1;
  for (const letter of text) {
    value = (value + (letter.charCodeAt(0) - 96) * power) % m;
    power = (power * base) % m;
  }
  return value;
}
`,
    },
    {
      name: 'Adds first and multiplies afterwards',
      js: `
function fingerprint(text, base, m) {
  let value = 0;
  for (const letter of text) value = ((value + letter.charCodeAt(0) - 96) * base) % m;
  return value;
}
`,
    },
    {
      name: 'Takes the remainder only at the very end',
      js: `
function fingerprint(text, base, m) {
  let value = 0;
  for (const letter of text) value = value * base + letter.charCodeAt(0) - 96;
  return value % m;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up the letters', text: 'A sum forgets the order. “bead” and “abed” have the same letters, so they would get the same number, and with them every other mix of these letters.', wrong: 'Adds the digits without looking at their places', shows: { text: 'bead', base: 10, m: 97 } },
    { title: 'Reading the number from the wrong end', text: 'If the power grows from the first letter on, the text is read backwards. That is a fingerprint too, but not the one that is asked for, and two programs that do it differently do not understand each other.', wrong: 'Gives the first letter the smallest place', shows: { text: 'ab', base: 10, m: 97 } },
    { title: 'Multiplying after adding', text: 'First move the old value up, then add the new digit. The other way round the new digit is moved up as well, and the result has one factor `base` too many.', wrong: 'Adds first and multiplies afterwards', shows: { text: 'ab', base: 10, m: 97 } },
    { title: 'Waiting too long with the remainder', text: 'Twelve letters in base 31 no longer fit into the exact numbers of JavaScript, and fourteen not into 64 bits. Then the last digits are wrong, and with them the remainder. Take it after each letter.', wrong: 'Takes the remainder only at the very end', shows: { text: 'zigzags', base: 1000, m: 97 } },
    { title: 'Using 32 bits for the product', text: 'The value can be nearly a billion, and it is multiplied by the base before the remainder is taken. In Java and C++ this product needs `long` or `long long`, also if the answer fits into an int.' },
  ],
  questions: [
    { q: 'Can two different texts have the same fingerprint?', a: 'Yes, because there are more texts than remainders. With a prime m near a billion it is rare: for two long texts that have nothing to do with it, the chance is about one in a billion. So a different fingerprint proves that the texts differ, an equal one is only a strong hint.' },
    { q: 'Why does a count as 1 and not as 0?', a: 'With 0 an a in front would change nothing. “a”, “aa” and “aaa” would all have the fingerprint 0, just as 007 is the same number as 7.' },
    { q: 'Which base and which m should I take?', a: 'A prime for m, as large as the products allow, and a base larger than the largest digit. If somebody could choose texts to annoy you, draw the base by chance when the program starts.' },
    { q: 'What does this have to do with searching?', a: 'When a piece of a text moves on by one letter, its fingerprint can be corrected in a few steps, without reading the piece again. That is why it is called rolling. The search of Rabin and Karp is built on it.' },
    { q: 'Is this safe for passwords?', a: 'No. Anybody can work out texts with a given fingerprint of this kind. For passwords and signatures there are cryptographic functions such as SHA-256 and slow ones made for passwords.' },
  ],
  related: ['find-a-word-in-a-text'],
}
