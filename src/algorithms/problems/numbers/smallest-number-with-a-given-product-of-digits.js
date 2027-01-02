const MOST = 9000000000000000
const FITS = [2, 3, 4, 5, 6, 7, 8, 9]
const power = (base, n) => { let p = 1; while (p * base <= n) p *= base; return p }
const isShorter = (a, b) => a.length < b.length || (a.length === b.length && a < b)
const times = (digits) => [...digits].join(' · ')
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} or ${list.at(-1)}`)
const rest = (x) => { for (const p of [2, 3, 5, 7]) while (x > 0 && x % p === 0) x /= p; return x }

// The greedy way as JavaScript, with the places open where people go wrong
const gate = ({ small = `if (product < 2) return product === 0 ? '10' : '1';`, left = 'product', digits = '[9, 8, 7, 6, 5, 4, 3, 2]', loop = 'while', check = `if (left > 1) return '';`, end = `out.reverse().join('')` } = {}) => `
function houseNumber(product) {
  ${small}
  let left = ${left};
  const out = [];
  for (const digit of ${digits}) {
    ${loop} (left % digit === 0) {
      out.push(digit);
      left /= digit;
    }
  }
  ${check}
  return ${end};
}
`

export default {
  rank: 25004,
  title: 'Smallest number with a given product of digits',
  known: ['minimum factorization'],
  also: ['smallest number whose digits multiply to n', 'product of digits equals n', 'digit product inverse', 'split a number into digits'],
  level: 'medium',
  sections: ['greedy'],
  parts: { numbers: 'digits' },
  tags: ['greedy', 'maths', 'primes'],
  topics: [],
  about: 'The digits of a house number have a given product. Find the smallest house number that fits, even if it has more than 20 digits.',

  task: [
    'Somebody invites you and gives the house number as a riddle: all its digits multiplied with each other make `product`. Many numbers can fit. The house you are looking for has the **smallest** of them.',
    'House numbers are whole numbers from 1 up. Return the smallest one that fits, as a text, because it can get very long. If no number fits, return the empty text `""`.',
    'A number with a single digit has this digit as its product. And for a product of 0 the answer is `"10"`, because there is no house with the number 0.',
  ],
  call: {
    name: 'houseNumber',
    takes: { product: { type: 'long', label: 'Product of the digits', min: 0, max: MOST, most: 10000 } },
    gives: 'string',
  },
  examples: [
    { in: { product: 168 }, out: '378', why: '3 · 7 · 8 = 168. 873 and 2347 fit as well, but they are larger, and no smaller number does it.' },
    { in: { product: 286 }, out: '', why: '286 is 2 · 11 · 13. No digit has an 11 or a 13 inside, so no number fits.' },
    { in: { product: 1260 }, out: '4579', why: '4 · 5 · 7 · 9 = 1260. Three digits cannot be enough, because 9 · 9 · 9 is only 729.' },
  ],
  limits: [
    { is: 'product goes from 0 to 9,000,000,000,000,000', so: 'Too large for 32 bits. A 64 bit number holds it, and JavaScript calculates exactly up to there.' },
    { is: 'The answer can have 22 digits', so: 'No whole number type of 64 bits holds that. Put the digits together as a text.', met: ({ product }) => product >= 2384185791015625 },
  ],
  hints: [
    'Which prime numbers can be inside of a digit? What does it mean if another one is left?',
    'A number with fewer digits is always smaller. So is it better to use 2, 2 and 2, or one 8?',
    'The digits are found in some order, but you may write them in another one. Which order makes the number smallest?',
  ],
  asks: {
    views: { digits: { type: 'row', index: false, label: 'digits of the number' } },
    *steps() {
      yield { say: 'All digits multiplied shall make 168. 2, 3, 4 and 7 do it, so 2347 fits.', vars: { product: 168 }, digits: { cells: [2, 3, 4, 7] } }
      yield { say: '8 is 2 · 4, so one digit can take the place of two. 873 fits too, and it is shorter.', vars: { product: 168 }, digits: { cells: [8, 7, 3], tone: { now: [0] } } }
      yield { say: '2 · 4 · 3 · 7 in another order, or a 1 more, fits as well. But that only makes it larger.', vars: { product: 168 }, digits: { cells: [1, 8, 7, 3], tone: { bad: [0] } } }
      yield { say: 'The same digits in another order: 378 is the smallest number that fits. Return it as a text.', vars: { product: 168 }, digits: { cells: [3, 7, 8], tone: { good: [0, 1, 2] } } }
    },
  },
  hidden: [
    { name: 'The product is one', in: { product: 1 }, breaks: 'Starting with no digit at all. 1 has nothing to split, but the house still needs the number 1.', catches: ['Forgets 0 and 1'] },
    { name: 'One digit is enough', in: { product: 8 }, breaks: 'Splitting as far as it goes. 222 fits as well, but 8 is a number already.', catches: ['Splits into primes'] },
    { name: 'A two is left beside a three', in: { product: 108 }, breaks: 'Forgetting the 6. 349 fits, but 269 is smaller.', catches: ['Never thinks of the 6'] },
    { name: 'Four different digits', in: { product: 420 }, breaks: 'The same with other digits around it: 2567 is smaller than 3457.', catches: ['Never thinks of the 6'] },
    { name: 'Four times the same digit', in: { product: 2401 }, breaks: 'Taking every digit only once. 7 goes into 2401 four times.', catches: ['Takes each digit once'] },
    { name: 'The product is zero', in: { product: 0 }, breaks: 'Splitting 0, which never comes to an end, or returning 0. One digit has to be 0, and 10 is the first such house number.', catches: ['Forgets 0 and 1'] },
    { name: 'The square of eleven', in: { product: 847 }, breaks: 'Looking for 11 and 13 only up to the first hit. After the 7 there is 121 left, and nothing fits.', catches: ['Ignores what is left over'] },
    { name: 'Twos and fives', in: { product: 10000 }, breaks: 'Taking 5 · 2 as a digit, or sorting the digits in falling order.', catches: ['Writes the digits as they are found', 'Takes each digit once'] },
    { name: 'As many fives as possible', size: MOST, make: (r, n) => ({ product: power(5, n) }), want: () => '5'.repeat(22), breaks: 'Counting up, or keeping the answer in a number. 22 fives do not fit into 64 bits.', catches: ['count-up', 'Keeps the answer as a number'] },
    { name: 'As many sevens as possible', size: MOST, make: (r, n) => ({ product: power(7, n) }), want: () => '7'.repeat(18), breaks: 'A usual number in JavaScript. It rounds after about 16 digits, and the last sevens get lost.', catches: ['count-up', 'Keeps the answer as a number'] },
    { name: 'Only twos', size: MOST, make: (r, n) => ({ product: power(2, n) }), want: () => `2${'8'.repeat(17)}`, breaks: 'Leaving fours or twos that could become an eight. 52 twos are 17 eights and one 2.', catches: ['Splits into primes', 'count-up'] },
    { name: 'The largest product', size: MOST, make: (r, n) => ({ product: n < 9 ? n : 9 * power(10, Math.floor(n / 9)) }), want: () => '555555555555555888889', breaks: 'Every way whose work grows with the answer. This one has 21 digits.', catches: ['count-up', 'Keeps the answer as a number'] },
    { name: 'A product with very many divisors', size: MOST, make: 'worst', breaks: 'Trying all ways to split the product without remembering anything. There are billions of orders.', catches: ['count-up'] },
    { name: 'Large products, by chance', size: MOST, make: 'random', breaks: 'Calculating in 32 bits. Then another product is split, and it may even fit.', catches: ['count-up', 'Takes each digit once'] },
    { name: 'Large, with an eleven inside', size: MOST, make: (r, n) => ({ product: n < 11 ? n : 11 * power(3, Math.floor(n / 11)) }), want: () => '', breaks: 'Returning the digits that were found. 30 threes make 15 nines, but the 11 is left over.', catches: ['Ignores what is left over'] },
  ],
  random: (r, size) => {
    if (!size && r.chance(0.35)) return { product: r.pick([0, 1, r.int(2, 60), r.int(2, 10000)]) }
    const top = size ?? 10000, stop = size ? 9 : r.int(9, 2000)
    let product = r.int(1, 9)
    while (product * 9 <= top && product * stop <= top) product *= r.pick(FITS)
    return { product }
  },
  worst: (n) => { let p = 1; for (const q of [2, 3, 5, 7, 2, 3, 2, 5, 7, 2, 3, 2, 3, 5, 7, 2, 2, 3, 2, 5, 3, 2, 7, 2, 3, 2, 5, 3, 2, 7, 3, 2]) { if (p * q > n) break; p *= q } return { product: p } },

  approaches: [
    {
      id: 'count-up',
      name: 'Count up from 1',
      time: 'O(a · log a)', space: 'O(log a)', growth: false,
      cost: 'a is the answer. For products up to some millions that is fast. An answer with 20 digits is never reached.',
      idea: [
        'The smallest number is wanted, so try them in order: 1, 2, 3 and so on. Multiply the digits of each, and stop at the first one that fits.',
        'But if no number fits, this would never end. So look first: **only 2, 3, 5 and 7 are prime numbers that can be inside of a digit**. Divide the product by them as often as it goes. If more than 1 is left, there is no answer.',
      ],
      right: 'Every number before the one that is returned has been tried and did not fit, so it is the smallest. And it ends: if the product is made of 2, 3, 5 and 7 only, these primes written side by side are a number that fits. A product of 0 ends at 10.',
      use: 'For small products, and to check a quicker way.',
      views: { digits: { type: 'row', index: false, label: 'digits of the number' } },
      *steps({ product }) {
        const over = rest(product)
        yield { at: ['check', ...(over > 1 ? ['none'] : [])], say: over > 1 ? `Divide ${product} by 2, 3, 5 and 7 as often as it goes. ${over} is left, and no digit has that inside.` : product === 0 ? '0 is a multiple of everything, so nothing speaks against an answer. Count up from 1.' : `Divide ${product} by 2, 3, 5 and 7 as often as it goes. Nothing but 1 is left, so a number fits. Count up from 1.`, vars: { product, left: over }, digits: { cells: ['–'] } }
        if (over > 1) return ''
        let most = 0
        for (let number = 1; ; number++) {
          let value = 1
          for (const d of String(number)) value *= d
          if (value === product) {
            yield { at: ['multiply', 'found'], say: `${number}: ${String(number).length > 1 ? `${times(String(number))} = ${value}` : `one digit, and it is ${value}`}. This is the first number that fits.`, vars: { number, value }, digits: { cells: [...String(number)], tone: { good: [...String(number)].map((_, i) => i) } } }
            return String(number)
          }
          if (number === 9) most = 9
          if (number === 9) yield { at: 'multiply', say: `A single digit is its own product. 1 to 9 are all too small for ${product}.`, vars: { number, value }, digits: { cells: ['9'] } }
          if (number > 9 && value > most && product % value === 0) {
            most = value
            yield { at: 'multiply', say: `${number}: ${times(String(number))} = ${value}. ${product / value < 10 ? `One more digit ${product / value} would do it, but first come other numbers.` : `That is ${product / value} times too small.`}`, vars: { number, value }, digits: { cells: [...String(number)] } }
          }
        }
      },
      code: {
        python: `
def house_number(product):
    left = product
    for prime in (2, 3, 5, 7):
        while left > 0 and left % prime == 0:   #@ check
            left //= prime
    if left > 1:
        return ""                        #@ none
    number = 1
    while True:
        value = 1
        for digit in str(number):
            value *= int(digit)          #@ multiply
        if value == product:
            return str(number)           #@ found
        number += 1
`,
        js: `
function houseNumber(product) {
  let left = product;
  for (const prime of [2, 3, 5, 7]) {
    while (left > 0 && left % prime === 0) left /= prime;   //@ check
  }
  if (left > 1) return '';               //@ none
  for (let number = 1; ; number++) {
    let value = 1;
    for (let x = number; x > 0; x = Math.floor(x / 10)) value *= x % 10;   //@ multiply
    if (value === product) return String(number);   //@ found
  }
}
`,
        java: `
class Solution {
  static String houseNumber(long product) {
    long left = product;
    for (int prime : new int[] {2, 3, 5, 7}) {
      while (left > 0 && left % prime == 0) left /= prime;   //@ check
    }
    if (left > 1) return "";             //@ none
    for (long number = 1; ; number++) {
      long value = 1;
      for (long x = number; x > 0; x /= 10) value *= x % 10;   //@ multiply
      if (value == product) return Long.toString(number);   //@ found
    }
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string houseNumber(long long product) {
  long long left = product;
  for (int prime : {2, 3, 5, 7}) {
    while (left > 0 && left % prime == 0) left /= prime;   //@ check
  }
  if (left > 1) return "";               //@ none
  for (long long number = 1; ; number++) {
    long long value = 1;
    for (long long x = number; x > 0; x /= 10) value *= x % 10;   //@ multiply
    if (value == product) return to_string(number);   //@ found
  }
}
`,
      },
    },
    {
      id: 'ask-for-the-last-digit',
      name: 'Ask for the last digit, and remember',
      time: 'O(d · log n)', space: 'O(d · log n)', growth: false,
      cost: 'd is how many divisors the product has that can come up on the way. That is 5,040 at most, and each of them tries eight digits.',
      idea: [
        'Which digit stands at the end? It must divide the product. If it is an 8, then the digits before it have a product that is 8 times smaller, and they have to be the smallest number for **that** product.',
        'So ask the same question again for each digit from 2 to 9 that fits, and put the digit behind the answer. The shortest text wins, and among texts of equal length the one that comes first.',
        'The same smaller product comes up again and again. Write its answer down the first time.',
      ],
      right: 'Take the smallest number for a product and cut off its last digit. What stays is a number for the smaller product, and it has to be the smallest one: with a smaller one in front the whole number would get smaller too. Every possible last digit is tried, so the smallest number is among the results. A digit 1 is never needed, because without it the number is shorter.',
      use: 'When the rule is less friendly, for example if some digits are forbidden. Taking the largest digit first can go wrong then, but this way stays right.',
      views: { best: { type: 'map', label: 'product → smallest number for it' } },
      *steps({ product }) {
        const best = new Map([[1, '']]), draw = (left) => ({ pairs: [...best].map(([k, v]) => [k, v === null ? 'none' : v || '–']), tone: left === undefined ? {} : { now: [left] } }), out = []
        if (product < 2) {
          yield { at: 'small', say: product ? 'A product of 1 needs the digit 1. There is nothing to split.' : 'A product of 0 needs a digit 0, and 10 is the first number with one.', vars: { product }, best: draw() }
          yield { at: [], say: `So the answer is ${product ? 1 : 10}, and no digit has to be tried.`, vars: { product }, best: draw() }
          return product ? '1' : '10'
        }
        yield { at: 'begin', say: `For a product of 1 nothing has to stand there. Now ask for ${product}, and first for all smaller ones it needs.`, vars: { product }, best: draw(1) }
        const ask = (left) => {
          if (best.has(left)) return best.get(left)
          const ways = []
          for (const d of FITS) if (left % d === 0) { const r = ask(left / d); if (r !== null) ways.push(r + d) }
          const found = ways.reduce((a, b) => (a === null || isShorter(b, a) ? b : a), null)
          best.set(left, found); out.push({ left, ways, found, pairs: draw(left) })
          return found
        }
        const answer = ask(product)
        for (const { left, ways, found, pairs } of out) yield { at: [...(FITS.some((d) => left % d === 0) ? ['ask'] : []), 'keep'], say: found === null ? `${left}: no digit leads to a number. So there is none for ${left}.` : ways.length === 1 ? `${left}: the last digit can only be ${found.at(-1)}. That gives ${found}.` : `${left}: the last digit can be ${words(ways.map((w) => w.at(-1)))}. That gives ${ways.length > 5 || ways.join('').length > 30 ? `${ways.length} numbers` : words(ways)}, and the smallest is ${found}.`, vars: { left }, best: pairs }
        yield { at: 'end', say: answer === null ? `There is no number for ${product}, so return the empty text.` : `The smallest number for ${product} is ${answer}.`, vars: { product }, best: { pairs: draw().pairs, tone: answer === null ? { bad: [product] } : { good: [product] } } }
        return answer ?? ''
      },
      code: {
        python: `
def house_number(product):
    if product < 2:
        return "1" if product else "10"  #@ small
    best = {1: ""}                       #@ begin

    def smallest(left):
        if left not in best:
            ways = []
            for digit in range(2, 10):
                if left % digit == 0:
                    front = smallest(left // digit)   #@ ask
                    if front is not None:
                        ways.append(front + str(digit))
            best[left] = min(ways, key=lambda way: (len(way), way), default=None)   #@ keep
        return best[left]

    return smallest(product) or ""       #@ end
`,
        js: `
function houseNumber(product) {
  if (product < 2) return product ? '1' : '10';   //@ small
  const best = new Map([[1, '']]);       //@ begin
  const shorter = (a, b) => a.length < b.length || (a.length === b.length && a < b);
  const smallest = (left) => {
    if (best.has(left)) return best.get(left);
    let found = null;
    for (let digit = 2; digit <= 9; digit++) {
      if (left % digit !== 0) continue;
      const front = smallest(left / digit);   //@ ask
      if (front === null) continue;
      if (found === null || shorter(front + digit, found)) found = front + digit;
    }
    best.set(left, found);               //@ keep
    return found;
  };
  return smallest(product) ?? '';        //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static Map<Long, String> best;

  static boolean shorter(String a, String b) {
    if (a.length() != b.length()) return a.length() < b.length();
    return a.compareTo(b) < 0;
  }

  static String smallest(long left) {
    if (best.containsKey(left)) return best.get(left);
    String found = null;
    for (int digit = 2; digit <= 9; digit++) {
      if (left % digit != 0) continue;
      String front = smallest(left / digit);   //@ ask
      if (front == null) continue;
      if (found == null || shorter(front + digit, found)) found = front + digit;
    }
    best.put(left, found);               //@ keep
    return found;
  }

  static String houseNumber(long product) {
    if (product < 2) return product == 1 ? "1" : "10";   //@ small
    best = new HashMap<>();
    best.put(1L, "");                    //@ begin
    String answer = smallest(product);
    return answer == null ? "" : answer; //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

unordered_map<long long, string> best;

bool shorter(const string& a, const string& b) {
  return a.size() != b.size() ? a.size() < b.size() : a < b;
}

string smallest(long long left) {        // "x" means that there is none
  auto known = best.find(left);
  if (known != best.end()) return known->second;
  string found = "x";
  for (int digit = 2; digit <= 9; digit++) {
    if (left % digit != 0) continue;
    string front = smallest(left / digit);   //@ ask
    if (front == "x") continue;
    front += char('0' + digit);
    if (found == "x" || shorter(front, found)) found = front;
  }
  return best[left] = found;             //@ keep
}

string houseNumber(long long product) {
  if (product < 2) return product == 1 ? "1" : "10";   //@ small
  best = {{1, ""}};                      //@ begin
  string answer = smallest(product);
  return answer == "x" ? "" : answer;    //@ end
}
`,
      },
    },
    {
      id: 'largest-digits-first',
      name: 'Take out the largest digits first',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'Each division makes what is left at least twice as small. So there are never more than 60 divisions.',
      idea: [
        'First the number should be **short**, and then small at the front. Large digits help with both: they eat up as much of the product as possible, and only little is left for the digits in front.',
        'So divide by 9 as often as it goes, then by 8, then by 7, and so on down to 2. Write down each digit that was taken out.',
        'If more than 1 is left at the end, a prime above 7 is inside, and no number fits. Otherwise write the digits **the other way round**, so that the smallest stands in front.',
      ],
      right: [
        'Sorted upwards is best for any set of digits. And two digits may be exchanged for two others with the same product. Two of the digits 3 and 6 become a 9 and a 1, 2 or 4. Two of 2 and 4 become a 4, an 8, or a 2 and an 8. 3 and 2 become a 6, 3 and 4 become 2 and 6, 6 and 4 become 3 and 8.',
        'Each exchange makes the number shorter, or keeps its length with a smaller digit in front. So in the smallest number none of these pairs is left. It has all the nines it can have, then all the eights, and at most one digit 2, 3, 4 or 6, or a 2 with a 6. That is just what the division from 9 downwards finds. 5 and 7 have no choice.',
      ],
      use: 'The way to go if all digits are allowed. It is a few lines, and it also tells you that no number exists.',
      views: { tried: { type: 'row', index: false, label: 'digits to take out, from 9 down' }, digits: { type: 'row', index: false, label: 'digits taken out' } },
      *steps({ product }) {
        const order = [...FITS].reverse(), out = [], draw = (tone = {}) => ({ cells: out.length ? [...out] : ['–'], tone })
        if (product < 2) {
          yield { at: 'small', say: product ? 'A product of 1 is the house number 1. There is nothing to take out.' : 'For a product of 0 one digit has to be 0. The first house number with a 0 is 10.', vars: { product }, tried: { cells: order, tone: { gone: order.map((_, i) => i) } }, digits: { cells: product ? [1] : [1, 0], tone: { good: product ? [0] : [0, 1] } } }
          yield { at: [], say: `Return ${product ? '1' : '10'}. For all other products the digits from 9 down to 2 are tried.`, vars: { product }, tried: { cells: order }, digits: { cells: product ? [1] : [1, 0] } }
          return product ? '1' : '10'
        }
        let left = product
        yield { at: 'begin', say: `All of ${product} is left. Begin with the largest digit, so that few digits are needed.`, vars: { left }, tried: { cells: order }, digits: draw() }
        for (const [i, digit] of order.entries()) {
          const before = left, had = out.length
          while (left % digit === 0) { out.push(digit); left /= digit }
          const n = out.length - had
          yield { at: ['try', ...(n ? ['take'] : [])], say: n ? `${before} is a multiple of ${digit}. ${n === 1 ? `Take the ${digit} out` : `It can be taken out ${n === 2 ? 'twice' : `${n} times`}`}, and ${left} is left.` : left === 1 ? `Nothing is left to split, so there is no ${digit}.` : `${left} is no multiple of ${digit}, so there is no ${digit}.`, vars: { digit, left }, tried: { cells: order, tone: { gone: order.map((_, k) => k).filter((k) => k < i), now: [i] } }, digits: draw({ now: out.map((_, k) => k).filter((k) => k >= had) }) }
        }
        const answer = [...out].reverse().join('')
        if (left > 1) yield { at: 'none', say: `${left} is left, and no digit divides it. So no number fits, and the text is empty.`, vars: { left }, tried: { cells: order, tone: { gone: order.map((_, i) => i) } }, digits: draw({ bad: out.map((_, k) => k) }) }
        else yield { at: 'end', say: out.length > 1 ? `1 is left, so the digits are complete. The smallest one goes to the front: ${answer}.` : `1 is left. One digit is enough: ${answer}.`, vars: { left }, tried: { cells: order, tone: { gone: order.map((_, i) => i) } }, digits: { cells: [...answer], tone: { good: out.map((_, k) => k) } } }
        return left > 1 ? '' : answer
      },
      code: {
        python: `
def house_number(product):
    if product < 2:
        return "1" if product else "10"  #@ small
    left, digits = product, []           #@ begin
    for digit in range(9, 1, -1):
        while left % digit == 0:         #@ try
            digits.append(str(digit))    #@ take
            left //= digit               #@ take
    if left > 1:
        return ""                        #@ none
    return "".join(reversed(digits))     #@ end
`,
        js: `
function houseNumber(product) {
  if (product < 2) return product ? '1' : '10';   //@ small
  let left = product;                    //@ begin
  const digits = [];
  for (let digit = 9; digit > 1; digit--) {
    while (left % digit === 0) {         //@ try
      digits.push(digit);                //@ take
      left /= digit;                     //@ take
    }
  }
  if (left > 1) return '';               //@ none
  return digits.reverse().join('');      //@ end
}
`,
        java: `
class Solution {
  static String houseNumber(long product) {
    if (product < 2) return product == 1 ? "1" : "10";   //@ small
    long left = product;                 //@ begin
    StringBuilder digits = new StringBuilder();
    for (int digit = 9; digit > 1; digit--) {
      while (left % digit == 0) {        //@ try
        digits.append(digit);            //@ take
        left /= digit;                   //@ take
      }
    }
    if (left > 1) return "";             //@ none
    return digits.reverse().toString();  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string houseNumber(long long product) {
  if (product < 2) return product == 1 ? "1" : "10";   //@ small
  long long left = product;              //@ begin
  string digits;
  for (int digit = 9; digit > 1; digit--) {
    while (left % digit == 0) {          //@ try
      digits += char('0' + digit);       //@ take
      left /= digit;                     //@ take
    }
  }
  if (left > 1) return "";               //@ none
  reverse(digits.begin(), digits.end());
  return digits;                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Writes the digits as they are found', js: gate({ end: `out.join('')` }) },
    { name: 'Ignores what is left over', js: gate({ check: '' }) },
    { name: 'Never thinks of the 6', js: gate({ digits: '[9, 8, 7, 5, 4, 3, 2]' }) },
    { name: 'Splits into primes', js: gate({ digits: '[7, 5, 3, 2]' }) },
    { name: 'Takes each digit once', js: gate({ loop: 'if' }) },
    { name: 'Forgets 0 and 1', js: gate({ small: `if (product === 0) return '0';` }) },
    { name: 'Keeps the answer as a number', js: gate({ end: `String(Number(out.reverse().join('')))` }) },
  ],
  mistakes: [
    { title: 'Writing the digits in the order you find them', text: 'The largest digit is found first, but it belongs to the end. 98 has the same product as 89, and 89 is the smaller number.', wrong: 'Writes the digits as they are found', shows: { product: 72 } },
    { title: 'Forgetting to look at what is left', text: 'If 11, 13 or a larger prime is inside, it stays after all divisions. The digits found so far then belong to another product.', wrong: 'Ignores what is left over', shows: { product: 55 } },
    { title: 'Joining twos and leaving the three alone', text: 'With 8, 4 and 2 as the only partners 4 · 3 becomes 34. But 2 · 6 is the same and gives 26.', wrong: 'Never thinks of the 6', shows: { product: 96 * 9 } },
    { title: 'Treating 0 and 1 like all others', text: '0 can be divided by 9 forever, so the loop never ends. And for 1 nothing is taken out, which gives an empty text. Deal with both before the loop.' },
    { title: 'Collecting the answer in a number', text: 'The product fits into 64 bits, the answer doesn\'t always. 22 fives are far above the limit, so keep a text.' },
  ],
  questions: [
    { q: 'Why are 2, 3, 5 and 7 the only primes that matter?', a: 'They are the only prime numbers with one digit. 4, 6, 8 and 9 are made of 2 and 3, and every other prime is longer than a digit.' },
    { q: 'How do I get the largest number with this product?', a: 'There is none, because a 1 can be added again and again. Without ones take the primes themselves, as they give the most digits, and write them in falling order.' },
    { q: 'What changes if the digits have to be different?', a: 'Then the largest digits first can lead into a dead end. There are only 256 sets of the digits 2 to 9, so try them all.' },
    { q: 'Does taking the largest piece first always work?', a: 'No. With coins of 8, 5 and 1 it pays 10 as 8 + 1 + 1, though 5 + 5 is shorter. Here it works because of the exchanges: for each pair of digits that is not taken, there is a better one.' },
  ],
  related: ['split-a-number-into-primes', 'largest-product-of-the-parts-of-a-number', 'zeros-at-the-end-of-a-factorial', 'largest-number-below-a-limit-made-of-given-factors'],
}
