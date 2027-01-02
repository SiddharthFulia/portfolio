const MOST = 9000000000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const wholeRoot = (area) => { let x = Math.floor(Math.sqrt(area)); while (x * x > area) x--; while ((x + 1) * (x + 1) <= area) x++; return x }
const withPoint = (number, digits) => { const t = String(number).padStart(digits + 1, '0'); return digits ? `${t.slice(0, -digits)}.${t.slice(-digits)}` : t }
// The answer for the large tests: begins far above and comes down, all digits at once
const answerOf = ({ area, digits }) => {
  const goal = BigInt(area) * 10n ** BigInt(2 * digits)
  let x = BigInt(wholeRoot(area) + 1) * 10n ** BigInt(digits)
  for (;;) { const y = (x + goal / x) / 2n; if (y >= x) return withPoint(x, digits); x = y }
}

// Doubling the digits as JavaScript, with the places open where people go wrong
const double = ({ fill = '(guess + 1n) * 10n ** BigInt(want - have) - 1n', loop = 'if (better >= guess) break; guess = better;', digits = 'digits', text = 'String(guess)', whole = 'text.slice(0, cut)', behind = 'text.slice(cut)' } = {}) => `
function side(area, digits) {
  if (area === 0) return digits ? '0.' + '0'.repeat(digits) : '0';
  let whole = Math.floor(Math.sqrt(area));
  while (whole * whole > area) whole--;
  while ((whole + 1) * (whole + 1) <= area) whole++;
  const wants = [${digits}];
  while (wants[0] > 1) wants.unshift((wants[0] + 1) >> 1);
  let guess = BigInt(whole), have = 0;
  for (const want of wants) {
    guess = ${fill};
    const goal = BigInt(area) * 10n ** BigInt(2 * want);
    for (let round = 0; round < 60; round++) {
      const better = (guess + goal / guess) / 2n;
      ${loop}
    }
    have = want;
  }
  const text = ${text}, cut = text.length - digits;
  return digits ? ${whole} + '.' + (${behind}) : text;
}
`

export default {
  rank: 25018,
  title: 'A thousand digits of a root',
  known: ['Newton\'s method for square roots', 'Heron\'s method'],
  also: ['square root to many decimal places', 'high precision square root', 'big integer square root', 'digit by digit square root', 'Babylonian method'],
  level: 'very hard',
  sections: ['binary-search', 'number-theory'],
  parts: { numbers: 'long-numbers' },
  tags: ['maths', 'binary search', 'digit by digit', 'divide and conquer'],
  topics: [],
  about: 'A square garden has a given area. How long is its side, with up to 35,000 digits behind the point, and every one of them right?',

  task: [
    'A garden is a square with `area` square metres. How long is one side? Return the length in metres as a text with exactly `digits` digits behind the point.',
    'The number is **cut off and not rounded**: every digit you write has to be a digit of the real length. Zeros at the end are written as well. With 0 digits there is no point.',
    'Use the long whole numbers of your language. C++ has none, so there you have to build the few operations that you need. A ready function for the root of a long number would take all the fun out of it.',
  ],
  call: {
    name: 'side',
    takes: {
      area: { type: 'long', label: 'Area', min: 0, max: MOST, most: 9999 },
      digits: { type: 'int', label: 'Digits behind the point', min: 0, max: 35000, most: 4 },
    },
    gives: 'string',
  },
  examples: [
    { in: { area: 30, digits: 2 }, out: '5.47', why: '5.47 · 5.47 = 29.9209 is not too much, 5.48 · 5.48 = 30.0304 is. The root goes on with 5.477, but it is not rounded up.' },
    { in: { area: 361, digits: 3 }, out: '19.000', why: '19 · 19 is exactly 361. The three zeros have to be written.' },
    { in: { area: 103, digits: 2 }, out: '10.14', why: '10.14 · 10.14 = 102.8196, and 10.15 · 10.15 = 103.0225 is already too much.' },
  ],
  limits: [
    { is: 'area goes from 0 to 9,000,000,000,000,000', so: 'It fits into 64 bits and into a number of JavaScript. Its root has at most 8 digits in front of the point.' },
    { is: 'digits goes from 0 to 35,000', so: 'A `double` knows about 16 digits. On the way there are whole numbers with 70,000 digits. There is time for a few dozen products of such numbers, not more.' },
  ],
  hints: [
    'Get rid of the point: for 2 digits look for the largest whole number whose square is at most area · 100 · 100. Halving the range finds it. How many products does that take for 35,000 digits?',
    'Take a guess and divide the area by it. That gives a rectangle with the right area. If the guess is too long, the other side is too short. So where does the root lie, and what would be a better guess?',
    'In this way the number of right digits doubles each time. So why calculate with all 35,000 digits from the beginning?',
  ],
  asks: {
    views: { line: { type: 'line', label: 'length of the side, in centimetres' }, text: { type: 'row', index: false, label: 'answer' } },
    *steps() {
      yield { say: 'The area is 30 square metres, and 2 digits are wanted. 5 m are too short, 6 m are too long.', vars: { area: 30, digits: 2 }, line: { from: 500, to: 600, points: [500, 600] }, text: { cells: ['5', '.', '?', '?'] } }
      yield { say: '5.48 · 5.48 = 30.0304. That is more than 30, so 5.48 is too long, even if only by a little.', vars: { area: 30, digits: 2 }, line: { from: 500, to: 600, points: [500, 600, 548], tone: { bad: [548] } }, text: { cells: [...'5.48'], tone: { bad: [3] } } }
      yield { say: '5.47 · 5.47 = 29.9209 is not too much. The real length goes on with 5.477.', vars: { area: 30, digits: 2 }, line: { from: 500, to: 600, points: [500, 600, 547], tone: { good: [547] } }, text: { cells: [...'5.47'], tone: { now: [3] } } }
      yield { say: 'The third digit would round it up to 5.48. But it is only cut off, so return 5.47.', vars: { area: 30, digits: 2 }, line: { from: 500, to: 600, points: [547], tone: { good: [547] } }, text: { cells: [...'5.47'], tone: { good: [0, 1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'No garden at all', in: { area: 0, digits: 3 }, breaks: 'Dividing by a guess that has become 0, or leaving out the zeros.', catches: ['Leaves out zeros at the end'] },
    { name: 'One below a square', in: { area: 35, digits: 0 }, breaks: 'Waiting until the guess stays the same. It jumps between 5 and 6 for ever, and 5 is right.', catches: ['Takes the guess that has risen again', 'Rounds the last digit'] },
    { name: 'One below a square, with a digit', in: { area: 24, digits: 1 }, breaks: 'The same one digit later. 2400 is one less than 49 · 49, so 48 and 49 take turns.', catches: ['Takes the guess that has risen again', 'Rounds the last digit'] },
    { name: 'One above half a hundred', in: { area: 26, digits: 1 }, breaks: '2600 is one less than 51 · 51. And the answer is 5.0, with the zero.', catches: ['Takes the guess that has risen again', 'Takes one step for each doubling', 'Leaves out zeros at the end'] },
    { name: 'A zero right behind the point', in: { area: 101, digits: 2 }, breaks: 'Writing the part behind the point as a number of its own. 10.04 would become 10.4.', catches: ['Loses zeros behind the point'] },
    { name: 'Many zeros behind the point', in: { area: 1000001, digits: 6 }, breaks: 'The same with three zeros. 1000.000499 begins like a whole number.', catches: ['Loses zeros behind the point'] },
    { name: 'Just below a very large square', in: { area: 94868329 ** 2 - 1, digits: 0 }, breaks: 'Trusting the root of the machine. It gives 94868329 exactly, but the real one lies 5 billionths below.', catches: ['Takes the root of the machine', 'Takes the guess that has risen again'] },
    { name: 'Thirty digits', in: { area: 46, digits: 30 }, breaks: 'A usual number. Its digits are right only up to the 15th place.', catches: ['Takes the root of the machine', 'Takes one step for each doubling'] },
    { name: 'Stopped one step too early', in: { area: 5, digits: 8 }, breaks: 'Only one step for each doubling. Here the last digit is too large by 1 then, 8 and not 7.', catches: ['Takes one step for each doubling'] },
    { name: 'A thousand digits', size: 1000, make: (r, n) => ({ area: 132, digits: n }), breaks: 'Every whole number with a fixed size, and again only one step for each doubling.', catches: ['Takes the root of the machine', 'Takes one step for each doubling'] },
    { name: 'Most digits, by chance', size: 35000, make: 'random', want: answerOf, breaks: 'Halving the range. That takes 116,000 products of numbers with 35,000 digits.', catches: ['halve-the-range', 'with-odd-numbers'] },
    { name: 'Most digits, largest area', size: 35000, make: 'worst', want: answerOf, breaks: 'Finding one digit after the other, with a subtraction of long numbers for each try.', catches: ['halve-the-range', 'with-odd-numbers'] },
    { name: 'Most digits, a perfect square', size: 35000, make: (r, n) => ({ area: 94868329 ** 2, digits: n }), want: ({ digits }) => `94868329.${'0'.repeat(digits)}`, breaks: 'Leaving out the zeros because the root is a whole number. 35,000 of them are wanted.', catches: ['Leaves out zeros at the end', 'halve-the-range'], near: ['with-odd-numbers'] },
    { name: 'Most digits, almost a square', size: 35000, make: (r, n) => ({ area: 1000000000001, digits: n }), want: answerOf, breaks: 'Believing that the root is whole as soon as some digits behind the point are 0.', catches: ['Loses zeros behind the point', 'halve-the-range', 'with-odd-numbers'] },
  ],
  random: (r, size) => (size ? { area: r.int(2, MOST), digits: size } : { area: r.pick([r.int(1, 99), r.int(100, 9999), r.int(1, 40) ** 2]), digits: r.int(0, 4) }),
  worst: (n) => ({ area: MOST, digits: n }),

  approaches: [
    {
      id: 'halve-the-range',
      name: 'Halve the range until one number is left',
      time: 'O(d · M(d))', space: 'O(d)', growth: false,
      cost: 'd is the number of digits and M(d) the work for a product of two numbers with d digits. Each round gives one binary digit, and 35,000 decimal ones are 116,000 binary ones.',
      idea: [
        'Get rid of the point first. With 2 digits behind it the side is a number of hundredths, and its square is a number of ten thousandths. So look for the largest whole number whose square is at most **area · 100 · 100**.',
        'The root without digits behind the point is quickly found. So the number lies between this root and the next larger one, both with zeros appended.',
        'Take the middle and square it. If that is too much, the upper half is out, otherwise the lower one. When both ends are neighbours, the lower one is the answer.',
      ],
      right: 'The square of the lower end is never too much, that of the upper end always is. Both stay true in every round, because the middle replaces the end that is like it. Since squares grow with their numbers, the largest one that fits always lies between them. At the end there is nothing between, so it is the lower end. A number that is cut off is just this largest one.',
      use: 'For up to some hundred digits, and always when you can test a number but have no formula to improve it.',
      views: { line: { type: 'line', label: 'the range, without the point' }, text: { type: 'row', index: false, label: 'digits on which both ends agree' } },
      *steps({ area, digits }) {
        const whole = wholeRoot(area), unit = 10 ** digits, goal = area * unit * unit
        let low = whole * unit, high = low + unit
        const from = low, to = high, same = () => { const a = withPoint(low, digits), b = withPoint(high, digits); let k = 0; while (k < a.length && a.length === b.length && a[k] === b[k]) k++; return { cells: [...a].map((c, i) => (i < k || c === '.' ? c : '?')), tone: { kept: range(0, k) } } }
        const draw = (middle, look) => ({ from, to, points: middle === undefined ? [low, high] : [low, high, middle], span: { range: [low, high] }, at: middle === undefined ? {} : { middle }, tone: look ? { [look]: [middle] } : {} })
        yield { at: 'begin', say: `Without the point: the largest number whose square is at most ${goal}. It is at least ${low} and less than ${high}.`, vars: { low, high }, line: draw(), text: same() }
        while (high - low > 1) {
          const middle = Math.floor((low + high) / 2), fits = middle * middle <= goal
          const shown = draw(middle, fits ? 'good' : 'bad')
          if (fits) low = middle; else high = middle
          yield { at: ['middle', fits ? 'up' : 'down'], say: `${middle} · ${middle} = ${middle * middle}, ${fits ? 'which is not too much. So it becomes the lower end.' : 'which is too much. So it becomes the upper end.'}`, vars: { low, high, middle }, line: { ...shown, span: { range: [low, high] } }, text: same() }
        }
        const answer = withPoint(low, digits)
        yield { at: 'end', say: `${low} and ${high} are neighbours. So ${low} is the largest one that fits${digits ? `, and with the point that is ${answer}` : ''}.`, vars: { low, high }, line: { from, to, points: [low], tone: { good: [low] } }, text: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
import sys

def side(area, digits):
    sys.set_int_max_str_digits(0)        # Python writes only 4,300 digits without it
    whole = int(area ** 0.5)
    while whole * whole > area:
        whole -= 1
    while (whole + 1) ** 2 <= area:
        whole += 1
    unit = 10 ** digits
    goal = area * unit * unit            #@ begin
    low, high = whole * unit, (whole + 1) * unit   #@ begin
    while high - low > 1:
        middle = (low + high) // 2       #@ middle
        if middle * middle <= goal:
            low = middle                 #@ up
        else:
            high = middle                #@ down
    text = str(low).rjust(digits + 1, "0")
    cut = len(text) - digits
    return text[:cut] + "." + text[cut:] if digits else text   #@ end
`,
        js: `
function side(area, digits) {
  let whole = Math.floor(Math.sqrt(area));
  while (whole * whole > area) whole--;
  while ((whole + 1) * (whole + 1) <= area) whole++;
  const unit = 10n ** BigInt(digits);
  const goal = BigInt(area) * unit * unit;   //@ begin
  let low = BigInt(whole) * unit, high = low + unit;   //@ begin
  while (high - low > 1n) {
    const middle = (low + high) / 2n;    //@ middle
    if (middle * middle <= goal) low = middle;   //@ up
    else high = middle;                  //@ down
  }
  const text = String(low).padStart(digits + 1, '0');
  const cut = text.length - digits;
  return digits ? text.slice(0, cut) + '.' + text.slice(cut) : text;   //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static String side(long area, int digits) {
    long whole = (long) Math.sqrt(area);
    while (whole * whole > area) whole--;
    while ((whole + 1) * (whole + 1) <= area) whole++;
    BigInteger unit = BigInteger.TEN.pow(digits);
    BigInteger goal = BigInteger.valueOf(area).multiply(unit).multiply(unit);   //@ begin
    BigInteger low = BigInteger.valueOf(whole).multiply(unit), high = low.add(unit);   //@ begin
    while (high.subtract(low).compareTo(BigInteger.ONE) > 0) {
      BigInteger middle = low.add(high).shiftRight(1);   //@ middle
      if (middle.multiply(middle).compareTo(goal) <= 0) low = middle;   //@ up
      else high = middle;                //@ down
    }
    String text = low.toString();
    text = "0".repeat(Math.max(0, digits + 1 - text.length())) + text;
    int cut = text.length() - digits;
    return digits == 0 ? text : text.substring(0, cut) + "." + text.substring(cut);   //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <string>
#include <vector>
using namespace std;

using Blocks = vector<long long>;        // 9 digits each, the highest block comes first
const long long BASE = 1000000000;

Blocks mean(Blocks a, const Blocks& b) {
  long long carry = 0;
  for (int i = a.size() - 1; i >= 0; i--) {
    a[i] += b[i] + carry;
    carry = a[i] >= BASE;
    a[i] -= carry * BASE;
  }
  for (long long& x : a) {
    x += carry * BASE;
    carry = x % 2;
    x /= 2;
  }
  return a;
}

Blocks square(const Blocks& a) {
  int n = a.size();
  Blocks out(2 * n);
  for (int i = n - 1; i >= 0; i--) {
    long long carry = 0;
    for (int j = n - 1; j >= 0; j--) {
      long long sum = a[i] * a[j] + out[i + j + 1] + carry;
      carry = sum / BASE;
      out[i + j + 1] = sum - carry * BASE;
    }
    out[i] = carry;
  }
  return out;
}

string side(long long area, int digits) {
  int blocks = (digits + 8) / 9;
  long long whole = sqrt((double) area);
  while (whole * whole > area) whole--;
  while ((whole + 1) * (whole + 1) <= area) whole++;
  Blocks goal = {area / BASE, area % BASE};   //@ begin
  goal.resize(2 + 2 * blocks);           // zeros behind it
  Blocks low = {whole}, high = {whole + 1};   //@ begin
  low.resize(1 + blocks);
  high.resize(1 + blocks);
  while (true) {
    Blocks middle = mean(low, high);     //@ middle
    if (middle == low) break;
    if (square(middle) <= goal) low = middle;   //@ up
    else high = middle;                  //@ down
  }
  string text;
  for (int i = 1; i <= blocks; i++) text += to_string(BASE + low[i]).substr(1);
  return to_string(low[0]) + (digits ? "." + text.substr(0, digits) : "");   //@ end
}
`,
      },
    },
    {
      id: 'with-odd-numbers',
      name: 'Digit by digit on paper, with odd numbers',
      time: 'O(d²)', space: 'O(d)', growth: false,
      cost: 'For each digit up to nine subtractions of numbers that get longer and longer. With 35,000 digits these are about 3 billion small steps.',
      idea: [
        'The first odd numbers add up to squares: 1 + 3 = 4, 1 + 3 + 5 = 9, 1 + 3 + 5 + 7 = 16. So take 1, 3, 5 and so on away from the area. **How often that works** is the first digit of the root.',
        'For the next digit everything gets ten times finer. Lengths have 10 times as many units then and areas 100 times as many, so bring down the next **two** digits, as in a written division.',
        'Go on with the odd numbers, but in the finer unit. If p was found so far, the next one is 20 · p + 1, then come 20 · p + 3, 20 · p + 5 and so on. You get the first of them without a product: take 1 from the last odd number that did not fit, and write a 1 behind it.',
        'So there are only subtractions of long numbers, and that can be done with a list of digits.',
      ],
      right: 'If p units are taken, one unit more needs (p + 1)² - p² = 2 · p + 1 of the area, and that is the next odd number. So after every subtraction exactly the square of the units counted so far has been taken away. One unit more does not fit when a digit is finished, and that is ten finer units. So each digit is at most 9, and all digits together are the largest number whose square fits.',
      use: 'For some thousand digits, without long numbers of the language. And it is the way that works with pencil and paper.',
      views: { taken: { type: 'row', index: false, label: 'odd numbers taken away' }, rest: { type: 'row', index: false, label: 'what is left of the area' }, text: { type: 'row', index: false, label: 'digits of the root' } },
      *steps({ area, digits }) {
        const first = String(area).length % 2 ? `0${area}` : String(area), whole = first.length / 2, todo = first + '00'.repeat(digits)
        let rest = 0, odd = 1, text = ''
        yield { at: 'begin', say: `Write the area in pairs of digits: ${(first.match(/../g)).map((p) => p).join(' ')}${digits ? `, and ${digits} more pair${digits === 1 ? '' : 's'} of zeros` : ''}. Each pair gives one digit of the root.`, vars: {}, taken: { cells: ['–'] }, rest: { cells: [...first] }, text: { cells: ['?'] } }
        for (let i = 0; i < todo.length; i += 2) {
          if (i === 2 * whole) text += '.'
          rest = rest * 100 + Number(todo.slice(i, i + 2))
          const before = rest, taken = []
          while (rest >= odd) { rest -= odd; taken.push(odd); odd += 2 }
          text += taken.length
          yield { at: ['bring', ...(taken.length ? ['take'] : []), 'write'], say: `${i ? `Bring down ${todo.slice(i, i + 2)}` : `Begin with ${todo.slice(0, 2)}`}, so ${before} is there. ${taken.length ? `${taken.length === 1 ? `Only ${taken[0]} fits` : `${taken.length} odd numbers fit, from ${taken[0]} on`}, and ${rest} is left. The digit is ${taken.length}.` : `Not even ${odd} fits. The digit is 0.`}`, vars: { count: taken.length }, taken: { cells: taken.length ? taken : ['–'], tone: { now: range(0, taken.length) } }, rest: { cells: [...String(rest)] }, text: { cells: [...text], tone: { now: [text.length - 1] } } }
          odd = (odd - 1) * 10 + 1
        }
        yield { at: 'end', say: rest ? `All pairs are used. ${rest} is left, but it is too little for one more. The side is ${text}.` : `All pairs are used and nothing is left, so the root is exact. The side is ${text}.`, vars: {}, taken: { cells: ['–'] }, rest: { cells: [...String(rest)] }, text: { cells: [...text], tone: { good: range(0, text.length) } } }
        return text
      },
      code: {
        python: `
def side(area, digits):
    todo = str(area)
    todo = "0" * (len(todo) % 2) + todo  #@ begin
    whole = len(todo)
    todo += "00" * digits
    rest, odd, text = [], [0, 1], []     #@ begin

    def fits():
        head = len(rest) - len(odd)
        if head > 0 and rest[head - 1]:
            return True
        for x, y in zip(rest[head:], odd):
            if x != y:
                return x > y
        return True

    for i in range(0, len(todo), 2):
        if i == whole:
            text.append(".")
        rest += [int(todo[i]), int(todo[i + 1])]   #@ bring
        count, head = 0, len(rest) - len(odd)
        while fits():
            borrow = 0
            for j in range(len(odd) - 1, -1, -1):
                x = rest[head + j] - odd[j] - borrow   #@ take
                borrow = 1 if x < 0 else 0
                rest[head + j] = x + 10 * borrow
            if borrow:
                rest[head - 1] -= 1
            count += 1
            odd[-1] += 2
            if odd[-1] > 9:
                odd[-1] -= 10
                odd[-2] += 1
        text.append(str(count))          #@ write
        odd[-1] -= 1
        odd.append(1)
    return "".join(text)                 #@ end
`,
        js: `
function side(area, digits) {
  let todo = String(area);
  if (todo.length % 2) todo = '0' + todo;   //@ begin
  const whole = todo.length;
  todo += '00'.repeat(digits);
  const rest = [], odd = [0, 1];         //@ begin
  let text = '';
  const fits = () => {
    const head = rest.length - odd.length;
    if (head > 0 && rest[head - 1]) return true;
    for (let j = 0; j < odd.length; j++) {
      if (rest[head + j] !== odd[j]) return rest[head + j] > odd[j];
    }
    return true;
  };
  for (let i = 0; i < todo.length; i += 2) {
    if (i === whole) text += '.';
    rest.push(Number(todo[i]), Number(todo[i + 1]));   //@ bring
    const head = rest.length - odd.length;
    let count = 0;
    while (fits()) {
      let borrow = 0;
      for (let j = odd.length - 1; j >= 0; j--) {
        const x = rest[head + j] - odd[j] - borrow;   //@ take
        borrow = x < 0 ? 1 : 0;
        rest[head + j] = x + 10 * borrow;
      }
      if (borrow) rest[head - 1]--;
      count++;
      odd[odd.length - 1] += 2;
      if (odd[odd.length - 1] > 9) {
        odd[odd.length - 1] -= 10;
        odd[odd.length - 2]++;
      }
    }
    text += count;                       //@ write
    odd[odd.length - 1]--;
    odd.push(1);
  }
  return text;                           //@ end
}
`,
        java: `
class Solution {
  static int[] rest, odd;
  static int size, n;                    // digits in use in rest and in odd

  static boolean fits() {
    int head = size - n;
    if (head > 0 && rest[head - 1] != 0) return true;
    for (int j = 0; j < n; j++) {
      if (rest[head + j] != odd[j]) return rest[head + j] > odd[j];
    }
    return true;
  }

  static String side(long area, int digits) {
    String todo = Long.toString(area);
    if (todo.length() % 2 == 1) todo = "0" + todo;   //@ begin
    int whole = todo.length();
    todo += "00".repeat(digits);
    rest = new int[todo.length()];       //@ begin
    odd = new int[todo.length() / 2 + 2];   //@ begin
    odd[1] = 1;
    size = 0;
    n = 2;
    StringBuilder text = new StringBuilder();
    for (int i = 0; i < todo.length(); i += 2) {
      if (i == whole) text.append('.');
      rest[size++] = todo.charAt(i) - '0';   //@ bring
      rest[size++] = todo.charAt(i + 1) - '0';   //@ bring
      int count = 0, head = size - n;
      while (fits()) {
        int borrow = 0;
        for (int j = n - 1; j >= 0; j--) {
          int x = rest[head + j] - odd[j] - borrow;   //@ take
          borrow = x < 0 ? 1 : 0;
          rest[head + j] = x + 10 * borrow;
        }
        if (borrow > 0) rest[head - 1]--;
        count++;
        odd[n - 1] += 2;
        if (odd[n - 1] > 9) {
          odd[n - 1] -= 10;
          odd[n - 2]++;
        }
      }
      text.append(count);                //@ write
      odd[n - 1]--;
      odd[n++] = 1;
    }
    return text.toString();              //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string side(long long area, int digits) {
  string todo = to_string(area), text;
  if (todo.size() % 2) todo = "0" + todo;   //@ begin
  size_t whole = todo.size();
  todo += string(2 * digits, '0');
  vector<int> rest, odd = {0, 1};        //@ begin
  auto fits = [&]() {
    int head = rest.size() - odd.size();
    if (head > 0 && rest[head - 1]) return true;
    for (size_t j = 0; j < odd.size(); j++) {
      if (rest[head + j] != odd[j]) return rest[head + j] > odd[j];
    }
    return true;
  };
  for (size_t i = 0; i < todo.size(); i += 2) {
    if (i == whole) text += '.';
    rest.push_back(todo[i] - '0');       //@ bring
    rest.push_back(todo[i + 1] - '0');   //@ bring
    int count = 0, n = odd.size(), head = rest.size() - n;
    while (fits()) {
      int borrow = 0;
      for (int j = n - 1; j >= 0; j--) {
        int x = rest[head + j] - odd[j] - borrow;   //@ take
        borrow = x < 0;
        rest[head + j] = x + 10 * borrow;
      }
      if (borrow) rest[head - 1]--;
      count++;
      odd[n - 1] += 2;
      if (odd[n - 1] > 9) {
        odd[n - 1] -= 10;
        odd[n - 2]++;
      }
    }
    text += to_string(count);            //@ write
    odd[n - 1]--;
    odd.push_back(1);
  }
  return text;                           //@ end
}
`,
      },
    },
    {
      id: 'double-the-digits',
      name: 'Make the rectangle a square, and double the digits',
      time: 'O(M(d))', space: 'O(d)', growth: false,
      cost: 'M(d) is the work for a product or a division of numbers with d digits. Only the last two or three divisions have all digits, those before have half as many, a quarter and so on.',
      idea: [
        'Take a guess for the side and divide the area by it. Both together are the sides of a **rectangle with the right area**. If the guess is too long, the other side is too short, so the root lies between them. Their middle is a much better guess.',
        'How much better? If the guess was right to 5 digits, the next one is right to about 10. **The number of right digits doubles.**',
        'Then it is a waste to calculate with 35,000 digits from the beginning. Begin with the whole root. Then look for 1 digit behind the point, 2, 4, 8 and so on. Each size begins with the result of the size before, which is right already in its first half.',
        'To start from above, fill up the missing digits with nines. Then the guesses only fall, and as soon as one does not fall any more, the one before is the answer.',
      ],
      right: [
        'The middle of a guess x and goal / x is never below the root, because (x - root)² is never negative. So after rounding down it is never below the whole root we look for. As long as x is larger than that, goal / x is smaller than x, and the middle falls. So the first guess that does not fall is the right one, and it cannot be missed.',
        'If x is too large by e, the next guess is too large by e² / (2x) only. After filling up 10,000 digits with 10,000 nines, e has at most 10,000 digits and x has more than 20,000. So e² / (2x) is less than 1 after a single step. Then at most one step more is needed, and another one shows that nothing falls any more. Only the very first digit can take a little longer.',
      ],
      use: 'This is how the libraries do it. The same idea gives a division from products only, and roots of any kind. Python has it as `math.isqrt` and Java in `BigInteger.sqrt`.',
      views: { sides: { type: 'row', bars: true, index: false, label: 'guess, and the area divided by it' }, text: { type: 'row', index: false, label: 'digits of the guess' } },
      *steps({ area, digits }) {
        if (area === 0) {
          const text = withPoint(0, digits)
          yield { at: 'zero', say: 'A garden without area has sides of length 0. Nothing can be divided by a guess of 0, so that is done at once.', vars: { area }, sides: { cells: [0, 0] }, text: { cells: [...text] } }
          yield { at: [], say: `Return ${text}.`, vars: { area }, sides: { cells: [0, 0] }, text: { cells: [...text], tone: { good: range(0, text.length) } } }
          return text
        }
        const whole = wholeRoot(area), wants = [digits], right = withPoint(wholeRoot(area * 100 ** digits), digits).replace('.', '')
        while (wants[0] > 1) wants.unshift((wants[0] + 1) >> 1)
        let guess = whole, have = 0
        const show = (x, want) => { const t = withPoint(x, want); let k = 0, n = 0; while (k < t.length && (t[k] === '.' || t[k] === right[n])) { if (t[k] !== '.') n++; k++ } return { cells: [...t], tone: { good: range(0, k) } } }
        yield { at: 'begin', say: `The whole root of ${area} is ${whole}, because ${whole} · ${whole} = ${whole * whole} and ${whole + 1} · ${whole + 1} = ${(whole + 1) ** 2}.`, vars: { whole }, sides: { cells: [whole, Math.floor(area / whole)] }, text: show(whole, 0) }
        for (const want of wants) {
          const goal = area * 100 ** want
          if (want > have) {
            guess = (guess + 1) * 10 ** (want - have) - 1
            yield { at: 'fill', say: `Now ${want} digit${want === 1 ? '' : 's'} behind the point, so the area is ${goal}. Fill up with nines: ${guess} is not too small.`, vars: { want, guess }, sides: { cells: [guess, Math.floor(goal / guess)], tone: { now: [0] } }, text: show(guess, want) }
          }
          for (;;) {
            const other = Math.floor(goal / guess), better = Math.floor((guess + other) / 2)
            const falls = better < guess
            yield { at: ['divide', ...(falls ? ['better'] : [])], say: falls ? `${goal} / ${guess} = ${other}. The middle of ${guess} and ${other} is ${better}.` : `${goal} / ${guess} = ${other}. The middle does not fall any more, so ${guess} is right for ${want === 0 ? 'no digit' : want === 1 ? '1 digit' : `${want} digits`}.`, vars: falls ? { guess: better, better } : { guess, better }, sides: { cells: [guess, other], tone: { [falls ? 'pair' : 'good']: [0, 1] } }, text: show(falls ? better : guess, want) }
            if (!falls) break
            guess = better
          }
          have = want
        }
        const answer = withPoint(guess, digits)
        yield { at: 'end', say: `All digits are there. ${digits ? `With the point the side is ${answer}.` : `The side is ${answer}.`}`, vars: { guess }, sides: { cells: [guess, Math.floor(area * 100 ** digits / guess)], tone: { good: [0, 1] } }, text: { cells: [...answer], tone: { good: range(0, answer.length) } } }
        return answer
      },
      code: {
        python: `
import sys

def side(area, digits):
    sys.set_int_max_str_digits(0)        # Python writes only 4,300 digits without it
    if area == 0:
        return "0." + "0" * digits if digits else "0"   #@ zero
    whole = int(area ** 0.5)
    while whole * whole > area:
        whole -= 1
    while (whole + 1) ** 2 <= area:
        whole += 1
    wants = [digits]
    while wants[-1] > 1:
        wants.append((wants[-1] + 1) // 2)
    guess, have = whole, 0               #@ begin
    for want in reversed(wants):
        guess = (guess + 1) * 10 ** (want - have) - 1   #@ fill
        goal = area * 10 ** (2 * want)
        while True:
            better = (guess + goal // guess) // 2   #@ divide
            if better >= guess:
                break
            guess = better               #@ better
        have = want
    text = str(guess)
    cut = len(text) - digits
    return text[:cut] + "." + text[cut:] if digits else text   #@ end
`,
        js: `
function side(area, digits) {
  if (area === 0) return digits ? '0.' + '0'.repeat(digits) : '0';   //@ zero
  let whole = Math.floor(Math.sqrt(area));
  while (whole * whole > area) whole--;
  while ((whole + 1) * (whole + 1) <= area) whole++;
  const wants = [digits];
  while (wants[0] > 1) wants.unshift((wants[0] + 1) >> 1);
  let guess = BigInt(whole), have = 0;   //@ begin
  for (const want of wants) {
    guess = (guess + 1n) * 10n ** BigInt(want - have) - 1n;   //@ fill
    const goal = BigInt(area) * 10n ** BigInt(2 * want);
    for (;;) {
      const better = (guess + goal / guess) / 2n;   //@ divide
      if (better >= guess) break;
      guess = better;                    //@ better
    }
    have = want;
  }
  const text = String(guess), cut = text.length - digits;
  return digits ? text.slice(0, cut) + '.' + text.slice(cut) : text;   //@ end
}
`,
        java: `
import java.math.BigInteger;
import java.util.ArrayDeque;
import java.util.Deque;

class Solution {
  static String side(long area, int digits) {
    if (area == 0) return digits == 0 ? "0" : "0." + "0".repeat(digits);   //@ zero
    long whole = (long) Math.sqrt(area);
    while (whole * whole > area) whole--;
    while ((whole + 1) * (whole + 1) <= area) whole++;
    Deque<Integer> wants = new ArrayDeque<>();
    wants.push(digits);
    while (wants.peek() > 1) wants.push((wants.peek() + 1) / 2);
    BigInteger guess = BigInteger.valueOf(whole), one = BigInteger.ONE;   //@ begin
    int have = 0;
    for (int want : wants) {
      guess = guess.add(one).multiply(BigInteger.TEN.pow(want - have)).subtract(one);   //@ fill
      BigInteger goal = BigInteger.valueOf(area).multiply(BigInteger.TEN.pow(2 * want));
      while (true) {
        BigInteger better = guess.add(goal.divide(guess)).shiftRight(1);   //@ divide
        if (better.compareTo(guess) >= 0) break;
        guess = better;                  //@ better
      }
      have = want;
    }
    String text = guess.toString();
    int cut = text.length() - digits;
    return digits == 0 ? text : text.substring(0, cut) + "." + text.substring(cut);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <string>
#include <vector>
using namespace std;

using Blocks = vector<long long>;        // 9 digits each, the highest block comes first
const long long BASE = 1000000000;

Blocks mean(Blocks a, const Blocks& b) {
  long long carry = 0;
  for (int i = a.size() - 1; i >= 0; i--) {
    a[i] += b[i] + carry;
    carry = a[i] >= BASE;
    a[i] -= carry * BASE;
  }
  for (long long& x : a) {
    x += carry * BASE;
    carry = x % 2;
    x /= 2;
  }
  return a;
}

Blocks divide(Blocks a, const Blocks& b) {   // finds a whole block at a time
  int n = b.size(), m = a.size() - n;
  Blocks out(m);
  for (int i = 0; i < m; i++) {
    __int128 head = (__int128) (a[i] * BASE + a[i + 1]) * BASE + a[i + 2];
    long long count = head / (b[0] * BASE + b[1]), carry = 0;
    for (int j = n - 1; j >= 0; j--) {
      long long need = count * b[j] + carry;
      carry = need / BASE;
      a[i + 1 + j] -= need - carry * BASE;
      if (a[i + 1 + j] < 0) {
        a[i + 1 + j] += BASE;
        carry++;
      }
    }
    a[i] -= carry;
    while (a[i] < 0) {                   // the count was a little too large
      count--;
      carry = 0;
      for (int j = n - 1; j >= 0; j--) {
        a[i + 1 + j] += b[j] + carry;
        carry = a[i + 1 + j] >= BASE;
        a[i + 1 + j] -= carry * BASE;
      }
      a[i] += carry;
    }
    out[i] = count;
  }
  return out;
}

string side(long long area, int digits) {
  if (area == 0) return digits ? "0." + string(digits, '0') : "0";   //@ zero
  long long whole = sqrt((double) area);
  while (whole * whole > area) whole--;
  while ((whole + 1) * (whole + 1) <= area) whole++;
  vector<int> wants = {max(1, (digits + 8) / 9)};   // counted in blocks here
  while (wants.back() > 1) wants.push_back((wants.back() + 1) / 2);
  Blocks guess = {whole};                //@ begin
  for (; !wants.empty(); wants.pop_back()) {
    int want = wants.back();
    guess.resize(1 + want, BASE - 1);    //@ fill
    Blocks goal = {area / BASE, area % BASE};
    goal.resize(2 + 2 * want);
    while (true) {
      Blocks better = mean(guess, divide(goal, guess));   //@ divide
      if (better >= guess) break;
      guess = better;                    //@ better
    }
  }
  string text;
  for (size_t i = 1; i < guess.size(); i++) text += to_string(BASE + guess[i]).substr(1);
  return to_string(guess[0]) + (digits ? "." + text.substr(0, digits) : "");   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Rounds the last digit', js: double({ digits: 'digits + 1', text: 'String((guess + 5n) / 10n)' }) },
    { name: 'Takes the root of the machine', js: `
function side(area, digits) {
  const root = Math.sqrt(area), whole = Math.floor(root);
  let behind = '', left = root - whole;
  for (let i = 0; i < digits; i++) {
    left *= 10;
    behind += Math.floor(left);
    left -= Math.floor(left);
  }
  return digits ? whole + '.' + behind : String(whole);
}
` },
    { name: 'Takes one step for each doubling', js: double({ loop: 'if (better < guess) guess = better; break;' }) },
    { name: 'Takes the guess that has risen again', js: double({ loop: 'const old = guess; guess = better; if (better >= old) break;' }) },
    { name: 'Leaves out zeros at the end', js: `${double().replace('function side(', 'function sideWithZeros(')}
function side(area, digits) {
  const text = sideWithZeros(area, digits);
  return text.includes('.') ? text.replace(/0+$/, '').replace(/\\.$/, '') : text;
}
` },
    { name: 'Loses zeros behind the point', js: double({ behind: 'String(BigInt(text.slice(cut)))' }) },
  ],
  mistakes: [
    { title: 'Rounding at the end', text: 'The task wants the digits cut off. Rounded up, the square of the answer would be larger than the area, and with nines at the end the change can reach far to the front.', wrong: 'Rounds the last digit', shows: { area: 14, digits: 3 } },
    { title: 'Waiting until the guess stays the same', text: 'With whole numbers it does not always do that. If the area is one less than a square, the guess jumps between two values for ever. Stop as soon as it does not fall any more, and keep the smaller one.', wrong: 'Takes the guess that has risen again', shows: { area: 63, digits: 0 } },
    { title: 'Writing the part behind the point as a number', text: 'The zeros right behind the point are lost then. Keep the whole number as one text and put the point into it, counted from the end.', wrong: 'Loses zeros behind the point', shows: { area: 226, digits: 2 } },
    { title: 'Starting with the root of a double', text: 'It is a fine first guess, but its last digits are not right. And for a large area even the whole part can be wrong by 1, so test it with a square before you use it.' },
    { title: 'All digits from the first step on', text: 'It gives the right answer, but up to 17 steps with 35,000 digits each. With growing sizes it is the work of three or four.' },
  ],
  questions: [
    { q: 'How do I get a cube root in the same way?', a: 'Divide the volume by the square of the guess. The better guess is a third of (2 · guess + that). The number of right digits doubles here too.' },
    { q: 'Can it be done without a division?', a: 'Yes. Look for 1 / root instead: the step x · (3 - area · x²) / 2 needs only products. Multiply by the area at the end. Libraries do that for very long numbers, because products are faster.' },
    { q: 'Why does halving gain one binary digit only?', a: 'It asks whether the middle is too large and throws away by how much. The division uses this amount, and it tells about half of all the digits that are still missing.' },
    { q: 'How can I check 35,000 digits?', a: 'Square the answer and the next larger number. The area has to lie between them, and that proves every digit with two products.' },
  ],
  related: ['whole-square-root', 'cube-root-with-six-decimals', 'divide-very-long-numbers', 'multiply-long-numbers-with-three-products'],
}
