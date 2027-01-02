const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const answerOf = ({ screws, box }) => [String(BigInt(screws) / BigInt(box)), String(BigInt(screws) % BigInt(box))]
const number = (r, n, letters = '0123456789') => { const t = r.word(n, letters); return t[0] === '0' ? `${r.int(1, 9)}${t.slice(1)}` : t }
const blocksOf = (text, size) => { const out = []; for (let end = text.length; end > 0; end -= size) out.push(Number(text.slice(Math.max(0, end - size), end))); return out }
const tidy = (text) => text.replace(/^0+(?=.)/, '')

// Dividing by blocks as JavaScript, with the places open where people go wrong
const blocks = ({ scale = 'Math.floor(base / (blocks(box).pop() + 1))', back = 'while (take(-1) < 0) guess--;', zeros = `String(x).padStart(size, '0')`, quotient = 'quotient.push(guess)', left = 'left', start = '' } = {}) => `
function fullBoxes(screws, box) {
  ${start}
  const size = screws.length < 12 ? 1 : 7, base = 10 ** size;
  const blocks = (text) => {
    const out = [];
    for (let end = text.length; end > 0; end -= size) out.push(Number(text.slice(Math.max(0, end - size), end)));
    return out;
  };
  const scale = ${scale};
  const times = (numbers) => {
    let carry = 0;
    const out = numbers.map((x) => { const t = x * scale + carry; carry = Math.floor(t / base); return t - carry * base; });
    return [...out, carry];
  };
  const write = (numbers) => numbers.map((x) => ${zeros}).join('').replace(/^0+(?=.)/, '');
  const part = times(blocks(box)).slice(0, -1), rest = times(blocks(screws)), n = part.length, quotient = [0];
  for (let i = rest.length - n - 1; i >= 0; i--) {
    let guess = Math.min(base - 1, Math.floor((rest[i + n] * base + rest[i + n - 1]) / part[n - 1])), last = rest[i + n];
    const take = (factor) => {
      let carry = 0;
      for (let j = 0; j < n; j++) {
        const t = rest[i + j] - factor * part[j] + carry;
        carry = Math.floor(t / base);
        rest[i + j] = t - carry * base;
      }
      last += carry;
      return last;
    };
    if (take(guess) < 0) { guess--; ${back} }
    rest[i + n] = last;
    ${quotient};
  }
  let carry = 0;
  const left = [];
  for (const x of rest.reverse()) {
    const t = carry * base + x;
    left.push(Math.floor(t / scale));
    carry = t % scale;
  }
  return [write(quotient), write(${left})];
}
`

export default {
  rank: 25016,
  title: 'Divide very long numbers',
  known: ['long division', 'Knuth\'s Algorithm D'],
  also: ['big integer division', 'quotient and remainder of large numbers as strings', 'arbitrary precision division', 'divide numbers with thousands of digits'],
  level: 'very hard',
  sections: ['number-theory'],
  parts: { numbers: 'long-numbers' },
  tags: ['maths', 'digit by digit', 'greedy'],
  topics: [],
  about: 'Divide one number with up to 50,000 digits by another one, and say exactly what comes out and what is left over.',

  task: [
    'A factory has made a number of `screws`, and `box` of them go into each box. How many boxes get full, and how many screws are left over?',
    'Both numbers are texts, because they can have tens of thousands of digits. Return a list with two texts: first the number of full boxes, then the number of screws that are left. Both without zeros in front, and `"0"` if it is nothing.',
    'Work it out from the digits. Long numbers that your language brings along do not count as a solution here.',
  ],
  call: {
    name: 'fullBoxes',
    takes: {
      screws: { type: 'string', label: 'Screws', least: 1, upTo: 50000, most: 8, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
      box: { type: 'string', label: 'Screws in a box', least: 1, upTo: 50000, most: 6, letters: '0-9', lettersSay: 'only digits from 0 to 9' },
    },
    gives: 'string[]',
    valid: ({ screws, box }) => (/^0./.test(screws) || /^0./.test(box) ? 'Write the numbers without a 0 in front.' : box === '0' ? 'A box has to hold at least one screw.' : undefined),
  },
  examples: [
    { in: { screws: '83508', box: '118' }, out: ['707', '82'], why: '707 · 118 is 83,426, and 82 more make 83,508. The 0 in the middle of 707 belongs to the answer.' },
    { in: { screws: '64', box: '905' }, out: ['0', '64'], why: 'Not a single box gets full, so all screws are left over.' },
    { in: { screws: '6300', box: '9' }, out: ['700', '0'], why: 'Nothing is left over. Both zeros at the end of 700 have to be written.' },
  ],
  limits: [
    { is: 'Each number has 1 to 50,000 digits', so: 'No usual number holds that. Digit by digit there are up to 25,000 places, and at each of them 25,000 digits are taken away up to nine times.' },
    { is: 'Products on the way have to stay exact', so: 'Blocks of 9 digits give products below 10¹⁸, which fits into 64 bits. In JavaScript blocks of 7 digits stay below 2⁵³.', met: ({ screws }) => screws.length > 12 },
  ],
  hints: [
    'Begin as on paper: put the box under the first digits, see how often it fits, take it away, move one place on. How many steps are that if the box has 25,000 digits and the answer as well?',
    'Put nine digits together into one block and treat a block as a single digit. Now the next digit of the answer can be anything up to 999,999,999. You cannot find it by taking away again and again.',
    'Guess it from the first blocks alone. If you first multiply both numbers by the same factor, so that the first block of the box gets large, the guess is almost right. How wrong can it be, and in which direction?',
  ],
  asks: {
    views: { screws: { type: 'row', index: false, label: 'screws' }, boxes: { type: 'row', index: false, label: 'full boxes, and what is left' } },
    *steps() {
      yield { say: '83508 screws go into boxes of 118. How many boxes get full, and what is left?', vars: { box: 118 }, screws: { cells: '83508' }, boxes: { cells: ['?', '?'] } }
      yield { say: '700 boxes take 82600 screws. 908 are left, and that is enough for more boxes.', vars: { box: 118 }, screws: { cells: '83508' }, boxes: { cells: [700, 908], tone: { bad: [1] } } }
      yield { say: '8 more boxes would need 944 screws. That is too many.', vars: { box: 118 }, screws: { cells: '83508' }, boxes: { cells: [708, '-36'], tone: { bad: [1] } } }
      yield { say: '7 more boxes take 826. So 707 boxes get full and 82 screws are left. Return both as texts.', vars: { box: 118 }, screws: { cells: '83508' }, boxes: { cells: [707, 82], tone: { good: [0, 1] } } }
    },
  },
  hidden: [
    { name: 'No screws at all', in: { screws: '0', box: '36' }, breaks: 'Taking away all zeros in front. Then an empty text comes out, where a 0 has to stand twice.' },
    { name: 'One screw too few', in: { screws: '20735', box: '20736' }, breaks: 'Comparing only the lengths of the numbers, or only the first digits. The box does not get full.' },
    { name: 'Nothing but ones', in: { screws: '11111111', box: '11' }, breaks: 'Leaving out the places where the box does not fit. 1010101 has three zeros that must be written.', catches: ['Leaves out zeros in the answer'] },
    { name: 'One box less one screw is left', in: { screws: '4999', box: '100' }, breaks: 'Giving back the scaled remainder. If both numbers were multiplied by 5, then 495 is left and not 99.', catches: ['Gives back the scaled remainder'] },
    { name: 'Two steps back', in: { screws: '4540', box: '590' }, breaks: 'Going back only once. 45 divided by 5 suggests 9, 8 is still too much, and 7 is right.', catches: ['Goes back only once', 'Trusts the guess'] },
    { name: 'The first digit is small', in: { screws: '8999', box: '197' }, breaks: 'A guess without scaling. 8 divided by 1 says 8, but 197 goes into 899 only four times.', catches: ['Forgets to scale'] },
    { name: 'A few zeros inside a block', in: { screws: '350000012000000700000000', box: '7' }, breaks: 'Writing blocks without the zeros at their front. 50000001714285814285714 would lose some in the middle.', catches: ['Joins blocks without their zeros', 'Takes usual numbers'] },
    { name: 'Two steps back with seven digits', in: { screws: '499999999999970000001', box: '50000009999999' }, breaks: 'Going back only once, in blocks of seven digits. The guess is 9,999,999 and the right block is 9,999,997.', catches: ['Goes back only once', 'Trusts the guess'] },
    { name: 'Two steps back with nine digits', in: { screws: '499999999999999997000000001', box: '500000000999999999' }, breaks: 'The same with blocks of nine digits. By chance such a block comes up about once in a billion times.', catches: ['Takes usual numbers'] },
    { name: 'A thousand digits', size: 1000, make: 'random', breaks: 'A number type with a fixed size, even one with 128 bits.', catches: ['Takes usual numbers'] },
    { name: 'Longest numbers, by chance', size: 50000, make: 'random', want: answerOf, breaks: 'Going on digit by digit. These are billions of small steps.', catches: ['as-on-paper'] },
    { name: 'Longest numbers, nines come out', size: 50000, make: 'worst', want: answerOf, breaks: 'Taking away nine times at every single place. That makes more than 5 billion steps.', catches: ['as-on-paper', 'Gives back the scaled remainder'] },
    { name: 'Longest screws, a box of 1 and nines', size: 50000, make: (r, n) => ({ screws: number(r, n), box: `1${'9'.repeat(Math.max(1, 7 * Math.floor(n / 14)))}` }), want: answerOf, breaks: 'A guess without scaling. The first block of the box is 1, so the guess is almost twice as large as it should be.', catches: ['Forgets to scale', 'as-on-paper'] },
    { name: 'Longest screws, a tiny box', size: 50000, make: (r, n) => ({ screws: '8'.repeat(n), box: '3' }), want: answerOf, breaks: 'Cutting off or moving the whole rest at every place. With 50,000 places that is slow even for a box of one digit.', catches: ['Takes usual numbers'] },
    { name: 'Both numbers as long as possible', size: 50000, make: (r, n) => ({ screws: `9${'0'.repeat(n - 1)}`, box: `1${'0'.repeat(n - 2)}1` }), want: answerOf, breaks: 'Believing that nines and zeros divide evenly. 8 boxes get full, and the remainder has 49,999 digits.', catches: ['Takes usual numbers', 'Gives back the scaled remainder'] },
  ],
  random: (r, size) => {
    if (size) return { screws: number(r, size), box: number(r, Math.max(1, size >> 1)) }
    const letters = r.pick(['0123456789', '019', '0589'])
    return { screws: r.chance(0.05) ? '0' : number(r, r.int(1, 8), letters), box: number(r, r.pick([1, 2, 3, 3, 4, 6]), letters) }
  },
  worst: (n) => { const half = Math.max(1, n >> 1), box = '9182736455463728190'.repeat(Math.ceil(half / 19)).slice(0, half); return { screws: String(BigInt(box) * (10n ** BigInt(Math.max(1, n - half)) - 1n) + BigInt(box) - 1n), box } },

  approaches: [
    {
      id: 'as-on-paper',
      name: 'Divide as on paper, digit by digit',
      time: 'O(n²)', space: 'O(n)',
      cost: 'At each place the box is taken away up to nine times, digit by digit. With 50,000 and 25,000 digits these are up to 5.6 billion steps.',
      idea: [
        'Write the box under the first digits of the screws. Take it away as often as it fits. How often that was is the next digit of the answer, and it is at most 9.',
        'Move the box one place to the right and do the same with what is left. At the last place you are done: what is left now is the remainder.',
        'Everything happens in a list with one digit at each place. Taking away goes from right to left with a borrowed one, as you learned it at school.',
      ],
      right: 'Before each move less than one box is left at the current place. One place further this is less than ten boxes, so at most nine can be taken away, and one digit is enough to note it. Taking away a box at some place removes that many whole boxes from the screws, and exactly these are counted. At the last place less than one box is left, so nothing more fits.',
      use: 'For numbers with a few thousand digits, and to understand what the faster way does. It needs no multiplication.',
      views: { paper: { type: 'grid', label: 'what is left, and the box below it' }, answer: { type: 'row', index: false, label: 'digits of the answer' } },
      *steps({ screws, box }) {
        const n = box.length, rest = [...screws].reverse().map(Number).concat(0), part = [...box].reverse().map(Number).concat(0), out = [], all = rest.length
        const draw = (i, tones = {}) => { const first = rest.findLastIndex((x) => x > 0); return { rows: [range(0, all).map((c) => (all - 1 - c > Math.max(first, i ?? 0) ? '' : rest[all - 1 - c])), range(0, all).map((c) => { const j = all - 1 - c - (i ?? 0); return i === undefined || j < 0 || j >= n ? '' : part[j] })], left: ['left', 'box'], tone: Object.fromEntries(Object.entries(tones).map(([k, row]) => [k, i === undefined ? [] : range(i, Math.min(all, i + n + 1)).map((p) => [row, all - 1 - p]).filter(([r, c]) => r === 0 || all - 1 - c - i < n)])) } }
        const value = (i) => tidy(rest.slice(i).reverse().join(''))
        yield { at: 'begin', say: screws.length < n ? `${screws} has fewer digits than ${box}. There is no place to put the box.` : `All ${screws} screws are left. The box ${box} goes under the first ${n === 1 ? 'digit' : `${n} digits`}.`, vars: {}, paper: draw(screws.length < n ? undefined : screws.length - n), answer: { cells: ['–'] } }
        for (let i = screws.length - n; i >= 0; i--) {
          const before = value(i)
          let times = 0
          for (;;) {
            let less = false
            for (let j = n; j >= 0; j--) if (rest[i + j] !== part[j]) { less = rest[i + j] < part[j]; break }
            if (less) break
            let carry = 0
            for (let j = 0; j <= n; j++) { const x = rest[i + j] - part[j] - carry; carry = x < 0 ? 1 : 0; rest[i + j] = x + 10 * carry }
            times++
          }
          out.push(times)
          yield { at: ['place', ...(times ? ['take'] : []), 'write'], say: times ? `${box} fits ${times === 1 ? 'once' : `${times} times`} into ${before}. ${before} - ${times} · ${box} = ${value(i)}, and the next digit is ${times}.` : `${before} is less than ${box}. Nothing is taken away, and a 0 goes into the answer.`, vars: { times }, paper: draw(i, { now: 0, pair: 1 }), answer: { cells: [...out], tone: { now: [out.length - 1] } } }
        }
        const answer = [tidy(out.join('') || '0'), value(0)]
        yield { at: 'end', say: `That was the last place. The answer is ${answer[0]}, and ${answer[1]} ${answer[1] === '1' ? 'is' : 'are'} left.`, vars: {}, paper: draw(undefined), answer: { cells: out.length ? [...out] : [0], tone: { good: range(0, Math.max(1, out.length)) } } }
        return answer
      },
      code: {
        python: `
def full_boxes(screws, box):
    n = len(box)
    part = [int(d) for d in reversed(box)] + [0]   # the last digit comes first
    rest = [int(d) for d in reversed(screws)] + [0]   #@ begin

    def fits(i):
        for j in range(n, -1, -1):
            if rest[i + j] != part[j]:
                return rest[i + j] > part[j]
        return True

    def tidy(digits):
        return "".join(digits).lstrip("0") or "0"

    answer = []
    for i in range(len(screws) - n, -1, -1):
        times = 0                        #@ place
        while fits(i):
            carry = 0
            for j in range(n + 1):
                x = rest[i + j] - part[j] - carry   #@ take
                carry = 1 if x < 0 else 0
                rest[i + j] = x + 10 * carry   #@ take
            times += 1
        answer.append(str(times))        #@ write
    return [tidy(answer), tidy(str(d) for d in reversed(rest))]   #@ end
`,
        js: `
function fullBoxes(screws, box) {
  const n = box.length;
  const digits = (text) => Int32Array.from(\`0\${text}\`).reverse();   // the last digit first
  const part = digits(box), rest = digits(screws);   //@ begin
  const fits = (i) => {
    for (let j = n; j >= 0; j--) {
      if (rest[i + j] !== part[j]) return rest[i + j] > part[j];
    }
    return true;
  };
  const tidy = (list) => list.join('').replace(/^0+/, '') || '0';
  const answer = [];
  for (let i = screws.length - n; i >= 0; i--) {
    let times = 0;                       //@ place
    while (fits(i)) {
      let carry = 0;
      for (let j = 0; j <= n; j++) {
        const x = rest[i + j] - part[j] - carry;   //@ take
        carry = x < 0 ? 1 : 0;
        rest[i + j] = x + 10 * carry;    //@ take
      }
      times++;
    }
    answer.push(times);                  //@ write
  }
  return [tidy(answer), tidy(rest.reverse())];   //@ end
}
`,
        java: `
class Solution {
  static int[] digits(String text) {     // the last digit comes first
    int[] out = new int[text.length() + 1];
    int n = text.length();
    for (int i = 0; i < n; i++) out[i] = text.charAt(n - 1 - i) - '0';
    return out;
  }

  static boolean fits(int[] rest, int[] part, int i) {
    for (int j = part.length - 1; j >= 0; j--) {
      if (rest[i + j] != part[j]) return rest[i + j] > part[j];
    }
    return true;
  }

  static String tidy(StringBuilder text) {
    int i = 0;
    while (i < text.length() && text.charAt(i) == '0') i++;
    return i == text.length() ? "0" : text.substring(i);
  }

  static String[] fullBoxes(String screws, String box) {
    int n = box.length();
    int[] part = digits(box), rest = digits(screws);   //@ begin
    StringBuilder answer = new StringBuilder(), left = new StringBuilder();
    for (int i = screws.length() - n; i >= 0; i--) {
      int times = 0;                     //@ place
      while (fits(rest, part, i)) {
        int carry = 0;
        for (int j = 0; j <= n; j++) {
          int x = rest[i + j] - part[j] - carry;   //@ take
          carry = x < 0 ? 1 : 0;
          rest[i + j] = x + 10 * carry;  //@ take
        }
        times++;
      }
      answer.append(times);              //@ write
    }
    for (int d : rest) left.append(d);
    return new String[] {tidy(answer), tidy(left.reverse())};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> fullBoxes(string screws, string box) {
  int n = box.size();
  auto digits = [](string& text) {       // the last digit comes first
    vector<int> out(text.rbegin(), text.rend());
    for (int& d : out) d -= '0';
    out.push_back(0);
    return out;
  };
  vector<int> part = digits(box), rest = digits(screws);   //@ begin
  auto fits = [&](int i) {
    for (int j = n; j >= 0; j--) {
      if (rest[i + j] != part[j]) return rest[i + j] > part[j];
    }
    return true;
  };
  auto tidy = [](string text) {
    size_t first = text.find_first_not_of('0');
    return first == string::npos ? string("0") : text.substr(first);
  };
  string answer, left;
  for (int i = (int) screws.size() - n; i >= 0; i--) {
    int times = 0;                       //@ place
    while (fits(i)) {
      int carry = 0;
      for (int j = 0; j <= n; j++) {
        int x = rest[i + j] - part[j] - carry;   //@ take
        carry = x < 0 ? 1 : 0;
        rest[i + j] = x + 10 * carry;    //@ take
      }
      times++;
    }
    answer += to_string(times);          //@ write
  }
  for (int d : rest) left += to_string(d);
  reverse(left.begin(), left.end());
  return {tidy(answer), tidy(left)};     //@ end
}
`,
      },
    },
    {
      id: 'guess-whole-blocks',
      name: 'Guess a whole block at a time',
      time: 'O(n²)', space: 'O(n)',
      cost: 'With blocks of nine digits there are 81 times fewer steps, and the nine tries at each place are gone. 50,000 by 25,000 digits are about 8 million steps.',
      idea: [
        'Put several digits together into a **block** and calculate with blocks as if they were digits. Nine fit in Java and C++, seven in JavaScript, and Python takes any number. Only for short numbers a block is a single digit here, so that you can compare it with paper.',
        'How often the box fits is now a number of up to nine digits. So guess it: divide the first two blocks of what is left by the **first block** of the box, and forget all others.',
        'Such a guess is never too small, but it can be far too large if the box begins with a small block. So at the very beginning multiply screws and box by the same factor, so that this block gets at least half as large as a block can be. The number of full boxes stays the same.',
        'After that the guess is **too large by two at most**. Take away guess times box. If the result is below zero, put one box back, and perhaps a second one.',
      ],
      right: [
        'Call the first block of the box v. The box is less than v + 1 units of its first place, but the guess divides by v units only. So before rounding the guess is too large by less than one part in v.',
        'The number we look for is less than the base, which is 10 for single digits. One part in v of it is less than base / v, and since v is at least half the base, that is less than 2 in the worst case. So after rounding down the guess is at most two too large, and never too small. Two steps back at most always end at the right number.',
        'The factor changes neither the number of full boxes nor the order of two numbers. Only the remainder gets that many times larger, so it is divided by the factor at the end, and that leaves nothing over.',
      ],
      use: 'This is how long numbers are divided in most libraries, as long as they have up to some ten thousand digits.',
      views: { paper: { type: 'grid', label: 'scaled screws and box' }, answer: { type: 'row', index: false, label: 'blocks of the answer' } },
      *steps({ screws, box }) {
        const size = screws.length < 12 ? 1 : 7, base = 10 ** size, scale = Math.floor(base / (blocksOf(box, size).at(-1) + 1))
        const times = (numbers, f) => { let carry = 0; const out = numbers.map((x) => { const t = x * f + carry; carry = Math.floor(t / base); return t - carry * base }); return [...out, carry] }
        const write = (numbers) => tidy([...numbers].reverse().map((x) => String(x).padStart(size, '0')).join('') || '0')
        const part = times(blocksOf(box, size), scale).slice(0, -1), rest = times(blocksOf(screws, size), scale), n = part.length, all = rest.length, out = []
        const draw = (i, below, tone = {}) => ({ rows: [range(0, all).map((c) => rest[all - 1 - c]), range(0, all).map((c) => below?.[all - 1 - c - i] ?? '')], left: ['left', below ? (below === part ? 'box' : 'take') : ''], tone })
        yield { at: 'scale', say: scale > 1 ? `Multiply both numbers by ${scale}: ${write(rest)} and ${write(part)}. Now the box begins with ${part[n - 1]}, and the answer is the same.` : `The box begins with ${part[n - 1]}. That is large enough, so nothing has to be multiplied.`, vars: { scale }, paper: draw(Math.max(0, all - n - 1), part, { now: n < all ? [[1, all - 1 - (all - n - 1) - (n - 1)]] : [] }), answer: { cells: ['–'] } }
        for (let i = all - n - 1; i >= 0; i--) {
          const two = rest[i + n] * base + rest[i + n - 1], here = write(rest.slice(i, i + n + 1)), at = (p) => all - 1 - p
          const first = Math.min(base - 1, Math.floor(two / part[n - 1]))
          let guess = first
          yield { at: 'guess', say: `Look only at the first ones: ${two} / ${part[n - 1]} is ${first}${Math.floor(two / part[n - 1]) > first ? ' at most, since a block ends there' : two % part[n - 1] ? ', rounded down' : ''}. So the guess is ${first}.`, vars: { guess }, paper: draw(i, part, { now: [[0, at(i + n)], [0, at(i + n - 1)], [1, at(i + n - 1)]] }), answer: { cells: [...out, '?'], tone: { now: [out.length] } } }
          const whole = BigInt(here), one = BigInt(write(part)), tried = []
          while (BigInt(guess) * one > whole) { tried.push(guess); guess-- }
          const below = times(part, guess), left = blocksOf(String(whole - BigInt(guess) * one), size)
          for (let j = 0; j <= n; j++) rest[i + j] = left[j] ?? 0
          out.push(guess)
          yield { at: ['take', ...(tried.length ? ['back'] : []), 'write'], say: first === 0 ? `0 boxes fit into ${here}, and nothing changes.` : tried.length ? `${tried.map((g) => `${g} · ${one} = ${BigInt(g) * one}`).join(' and ')}: more than ${here}. So go back to ${guess}: ${here} - ${BigInt(guess) * one} leaves ${write(rest.slice(i, i + n + 1))}.` : `${guess} · ${one} = ${BigInt(guess) * one} is not too much. ${here} - ${BigInt(guess) * one} leaves ${write(rest.slice(i, i + n + 1))}.`, vars: { guess }, paper: draw(i, below, { kept: range(i, i + n + 1).map((p) => [0, at(p)]), pair: range(i, i + n + 1).map((p) => [1, at(p)]) }), answer: { cells: [...out], tone: { [tried.length ? 'pair' : 'kept']: [out.length - 1] } } }
        }
        const left = String(BigInt(write(rest)) / BigInt(scale)), answer = write([...out].reverse())
        yield { at: 'end', say: `The answer is ${answer}. ${scale > 1 ? `What is left was multiplied by ${scale} as well: ${write(rest)} / ${scale} = ${left}.` : `What is left is ${left}.`}`, vars: { scale }, paper: draw(0), answer: { cells: out.length ? [...out] : [0], tone: { good: range(0, Math.max(1, out.length)) } } }
        return [answer, left]
      },
      code: {
        python: `
def full_boxes(screws, box):
    size = 1 if len(screws) < 12 else 18   # digits in a block
    base = 10 ** size

    def blocks(text):                    # the last block comes first
        ends = range(len(text), 0, -size)
        return [int(text[max(0, end - size):end]) for end in ends]

    def times(numbers, factor):
        carry, out = 0, []
        for x in numbers:
            carry, x = divmod(x * factor + carry, base)
            out.append(x)
        return out + [carry]

    def write(numbers):                  # the first block comes first
        return "".join(str(x).zfill(size) for x in numbers).lstrip("0") or "0"

    scale = base // (blocks(box)[-1] + 1)   #@ scale
    part = times(blocks(box), scale)[:-1]   #@ scale
    rest = times(blocks(screws), scale)  #@ scale
    n, answer = len(part), []
    for i in range(len(rest) - n - 1, -1, -1):
        first = rest[i + n] * base + rest[i + n - 1]
        guess = min(base - 1, first // part[n - 1])   #@ guess
        carry = 0
        for j in range(n):
            carry, rest[i + j] = divmod(rest[i + j] - guess * part[j] + carry, base)   #@ take
        rest[i + n] += carry             #@ take
        while rest[i + n] < 0:
            guess -= 1                   #@ back
            carry = 0
            for j in range(n):
                carry, rest[i + j] = divmod(rest[i + j] + part[j] + carry, base)   #@ back
            rest[i + n] += carry         #@ back
        answer.append(guess)             #@ write
    carry, left = 0, []
    for x in reversed(rest):
        digit, carry = divmod(carry * base + x, scale)
        left.append(digit)
    return [write(answer), write(left)]  #@ end
`,
        js: `
function fullBoxes(screws, box) {
  const size = screws.length < 12 ? 1 : 7;   // digits in a block
  const base = 10 ** size;
  const blocks = (text) => {             // the last block comes first
    const out = [];
    for (let end = text.length; end > 0; end -= size) {
      out.push(Number(text.slice(Math.max(0, end - size), end)));
    }
    return out;
  };
  const times = (numbers, factor) => {
    const out = [];
    let carry = 0;
    for (const x of numbers) {
      const sum = x * factor + carry;
      carry = Math.floor(sum / base);
      out.push(sum - carry * base);
    }
    return Float64Array.from([...out, carry]);
  };
  const write = (numbers) => {           // the first block comes first
    const text = numbers.map((x) => String(x).padStart(size, '0')).join('');
    return text.replace(/^0+/, '') || '0';
  };

  const scale = Math.floor(base / (blocks(box).pop() + 1));   //@ scale
  const part = times(blocks(box), scale).slice(0, -1);   //@ scale
  const rest = times(blocks(screws), scale);   //@ scale
  const n = part.length, answer = [];
  for (let i = rest.length - n - 1; i >= 0; i--) {
    const first = rest[i + n] * base + rest[i + n - 1];
    let guess = Math.min(base - 1, Math.floor(first / part[n - 1]));   //@ guess
    let carry = 0;
    for (let j = 0; j < n; j++) {
      const sum = rest[i + j] - guess * part[j] + carry;   //@ take
      carry = Math.floor(sum / base);
      rest[i + j] = sum - carry * base;  //@ take
    }
    rest[i + n] += carry;                //@ take
    while (rest[i + n] < 0) {
      guess--;                           //@ back
      carry = 0;
      for (let j = 0; j < n; j++) {
        const sum = rest[i + j] + part[j] + carry;   //@ back
        carry = sum >= base ? 1 : 0;
        rest[i + j] = sum - carry * base;   //@ back
      }
      rest[i + n] += carry;              //@ back
    }
    answer.push(guess);                  //@ write
  }
  const left = [];
  let carry = 0;
  for (let i = rest.length - 1; i >= 0; i--) {
    const sum = carry * base + rest[i];
    left.push(Math.floor(sum / scale));
    carry = sum % scale;
  }
  return [write(answer), write(left)];   //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int size;                       // digits in a block
  static long base;

  static long[] blocks(String text) {    // the last block comes first
    long[] out = new long[(text.length() + size - 1) / size];
    for (int i = 0, end = text.length(); end > 0; i++, end -= size) {
      out[i] = Long.parseLong(text.substring(Math.max(0, end - size), end));
    }
    return out;
  }

  static long[] times(long[] numbers, long factor) {
    long[] out = new long[numbers.length + 1];
    long carry = 0;
    for (int i = 0; i < numbers.length; i++) {
      long sum = numbers[i] * factor + carry;
      carry = sum / base;
      out[i] = sum % base;
    }
    out[numbers.length] = carry;
    return out;
  }

  static String write(long[] numbers) {  // the first block comes first
    StringBuilder text = new StringBuilder();
    for (long x : numbers) {
      String digits = Long.toString(x);
      text.append("0".repeat(size - digits.length())).append(digits);
    }
    int i = 0;
    while (i < text.length() && text.charAt(i) == '0') i++;
    return i == text.length() ? "0" : text.substring(i);
  }

  static String[] fullBoxes(String screws, String box) {
    size = screws.length() < 12 ? 1 : 9;
    base = size == 1 ? 10 : 1000000000;
    long[] small = blocks(box);
    int n = small.length;
    long scale = base / (small[n - 1] + 1);   //@ scale
    long[] part = Arrays.copyOf(times(small, scale), n);   //@ scale
    long[] rest = times(blocks(screws), scale);   //@ scale
    long[] answer = new long[Math.max(0, rest.length - n)], left = new long[rest.length];
    for (int i = rest.length - n - 1; i >= 0; i--) {
      long first = rest[i + n] * base + rest[i + n - 1];
      long guess = Math.min(base - 1, first / part[n - 1]);   //@ guess
      long carry = 0;
      for (int j = 0; j < n; j++) {
        long sum = rest[i + j] - guess * part[j] + carry;   //@ take
        carry = Math.floorDiv(sum, base);
        rest[i + j] = sum - carry * base;   //@ take
      }
      rest[i + n] += carry;              //@ take
      while (rest[i + n] < 0) {
        guess--;                         //@ back
        carry = 0;
        for (int j = 0; j < n; j++) {
          long sum = rest[i + j] + part[j] + carry;   //@ back
          carry = sum >= base ? 1 : 0;
          rest[i + j] = sum - carry * base;   //@ back
        }
        rest[i + n] += carry;            //@ back
      }
      answer[answer.length - 1 - i] = guess;   //@ write
    }
    long carry = 0;
    for (int i = rest.length - 1; i >= 0; i--) {
      long sum = carry * base + rest[i];
      left[rest.length - 1 - i] = sum / scale;
      carry = sum % scale;
    }
    return new String[] {write(answer), write(left)};   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<string> fullBoxes(string screws, string box) {
  using Blocks = vector<long long>;
  const int size = screws.size() < 12 ? 1 : 9;   // digits in a block
  const long long base = size == 1 ? 10 : 1000000000;
  auto blocks = [&](string& text) {      // the last block comes first
    Blocks out;
    for (int end = text.size(); end > 0; end -= size) {
      int start = max(0, end - size);
      out.push_back(stoll(text.substr(start, end - start)));
    }
    return out;
  };
  auto times = [&](Blocks numbers, long long factor) {
    long long carry = 0;
    for (long long& x : numbers) {
      long long sum = x * factor + carry;
      carry = sum / base;
      x = sum % base;
    }
    numbers.push_back(carry);
    return numbers;
  };
  auto write = [&](const Blocks& numbers) {   // the first block comes first
    string text;
    for (long long x : numbers) {
      string digits = to_string(x);
      text += string(size - digits.size(), '0') + digits;
    }
    size_t first = text.find_first_not_of('0');
    return first == string::npos ? string("0") : text.substr(first);
  };

  long long scale = base / (blocks(box).back() + 1);   //@ scale
  Blocks part = times(blocks(box), scale);   //@ scale
  part.pop_back();
  Blocks rest = times(blocks(screws), scale), answer, left;   //@ scale
  int n = part.size();
  for (int i = (int) rest.size() - n - 1; i >= 0; i--) {
    long long first = rest[i + n] * base + rest[i + n - 1];
    long long guess = min(base - 1, first / part[n - 1]);   //@ guess
    long long carry = 0;
    for (int j = 0; j < n; j++) {
      long long need = guess * part[j] + carry;   //@ take
      carry = need / base;
      rest[i + j] -= need % base;        //@ take
      if (rest[i + j] < 0) {
        rest[i + j] += base;
        carry++;
      }
    }
    rest[i + n] -= carry;                //@ take
    while (rest[i + n] < 0) {
      guess--;                           //@ back
      carry = 0;
      for (int j = 0; j < n; j++) {
        long long sum = rest[i + j] + part[j] + carry;   //@ back
        carry = sum >= base;
        rest[i + j] = sum - carry * base;   //@ back
      }
      rest[i + n] += carry;              //@ back
    }
    answer.push_back(guess);             //@ write
  }
  long long carry = 0;
  for (int i = (int) rest.size() - 1; i >= 0; i--) {
    long long sum = carry * base + rest[i];
    left.push_back(sum / scale);
    carry = sum % scale;
  }
  return {write(answer), write(left)};   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Leaves out zeros in the answer', js: blocks({ quotient: 'if (guess) quotient.push(guess)' }) },
    { name: 'Trusts the guess', js: blocks({ back: 'guess++;' }) },
    { name: 'Goes back only once', js: blocks({ back: 'take(-1);' }) },
    { name: 'Forgets to scale', js: blocks({ scale: '1', back: 'if (take(-1) < 0) { guess--; take(-1); }' }) },
    { name: 'Gives back the scaled remainder', js: blocks({ left: 'rest' }) },
    { name: 'Joins blocks without their zeros', js: blocks({ zeros: 'String(x)' }) },
    { name: 'Takes usual numbers', js: `
function fullBoxes(screws, box) {
  const a = Number(screws), b = Number(box), times = Math.floor(a / b);
  return [String(times), String(a - times * b)];
}
` },
  ],
  mistakes: [
    { title: 'No zero where the box does not fit', text: 'Each place of the answer needs a digit, also if the box cannot be taken away there. Without the zero in the middle 707 becomes 77.', wrong: 'Leaves out zeros in the answer', shows: { screws: '5150', box: '17' } },
    { title: 'Taking the guess for the truth', text: 'The guess knows only the first block of the box. All the others make the box larger, so the guess can be one or two too high, and then the rest falls below zero.', wrong: 'Trusts the guess', shows: { screws: '700', box: '88' } },
    { title: 'Going back once and no further', text: 'Two steps back are rare, and in a test by chance they may never come up. But they exist, so use a loop and not an `if`.', wrong: 'Goes back only once', shows: { screws: '908', box: '118' } },
    { title: 'Guessing without a factor', text: 'If the box begins with a 1 and nines behind it, the first block says 1 where almost 2 would be right. Then the guess is twice as large as it should be, and with long blocks you would go back millions of times.', wrong: 'Forgets to scale', shows: { screws: '9999', box: '1999' } },
    { title: 'Forgetting the factor at the end', text: 'The number of full boxes does not change when both numbers are multiplied. The remainder does, so divide it by the factor again.', wrong: 'Gives back the scaled remainder', shows: { screws: '50', box: '37' } },
  ],
  questions: [
    { q: 'Why may both numbers be multiplied by the same factor?', a: 'If five times as many screws go into boxes that are five times as large, just as many boxes get full. Only what is left over is five times as much.' },
    { q: 'How do libraries divide numbers with millions of digits?', a: 'They look for the reciprocal of the divisor and multiply by it. Newton\'s method doubles the number of its correct digits in each round, and the products are worked out with the fast Fourier transform.' },
    { q: 'Does looking at two blocks of the box make the guess better?', a: 'Yes. With the second block the guess is checked before anything is taken away. Then it is almost always right, and one step back is enough in the rare other cases.' },
    { q: 'Can I find the block by halving the range instead?', a: 'Yes, and you need no proof about the guess. But for nine digits that takes 30 rounds, and each of them multiplies the whole box. So it is about 30 times as much work.' },
    { q: 'What if one of the numbers is negative?', a: 'Divide without the signs and put them back at the end. Then decide what kind of remainder you want: languages differ about its sign.' },
  ],
  related: ['divide-without-dividing', 'multiply-two-long-numbers', 'multiply-long-numbers-with-three-products', 'decimal-digits-of-a-fraction'],
}
