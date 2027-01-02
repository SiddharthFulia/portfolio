const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 9000000000000000
const shows = (list) => list.reduce((sum, d, i) => sum + d * (-2) ** i, 0)
const clean = (list) => [...list].reverse().join('').replace(/^0+/, '') || '0'
const lightFirst = (row) => [...row].reverse().map(Number)
const grams = (x) => `${x} ${Math.abs(x) === 1 ? 'gram' : 'grams'}`
// How many columns the picture needs: as many places as the run looks at
const width = (row, extra) => { let i = 0, carry = extra; const d = lightFirst(row); while (i < d.length || carry !== 0) { const t = (d[i] ?? 0) + carry, bit = t % 2 === 0 ? 0 : 1; carry = (bit - t) / 2; i++ } return Math.max(1, i) }
const places = (cols) => ({ top: range(0, cols).map((c) => 2 ** (cols - 1 - c)) })
const sides = (cols) => range(0, cols).map((c) => ((cols - 1 - c) % 2 ? 'R' : 'L'))
const line = (cols, list) => range(0, cols).map((c) => list[cols - 1 - c] ?? '')

// The loop over the places as JavaScript, with the places open where people go wrong
const weigh = ({ order = '.reverse()', go = 'i < digits.length || carry !== 0', bit = 'total % 2 === 0 ? 0 : 1', next = '(bit - total) / 2', end = `.replace(/^0+/, '') || '0'` } = {}) => `
function addWeight(row, extra) {
  const digits = [...row]${order}.map(Number), out = [];
  let carry = extra;
  for (let i = 0; ${go}; i++) {
    const total = (digits[i] ?? 0) + carry, bit = ${bit};
    out.push(bit);
    carry = ${next};
  }
  return out.reverse().join('')${end};
}
`

export default {
  rank: 25009,
  title: 'Digits of a number in base minus two',
  known: ['negabinary'],
  also: ['base -2', 'convert to negabinary', 'add two negabinary numbers', 'negative base representation', 'carry with the other sign'],
  level: 'medium',
  sections: ['bits'],
  parts: { numbers: 'digits' },
  tags: ['maths', 'digit by digit', 'remainders', 'bit tricks'],
  topics: [],
  about: 'The weights 1, 4, 16 may stand on the left side of the scales only, 2, 8, 32 on the right only. Which ones show n grams more?',

  task: [
    'For old scales there is one weight each of 1, 2, 4, 8, 16 … grams. The weights 1, 4, 16 and so on may stand **on the left side only**, the weights 2, 8, 32 and so on **on the right side only**. The pointer shows how much heavier the left side is, and it is below 0 if the right side is heavier.',
    '`row` says which weights stand on the scales, the heaviest first: a 1 for each that stands, a 0 for each that is missing. So `"1101"` means 8 on the right and 4 and 1 on the left, and the pointer shows -3.',
    'The pointer shall show `extra` grams more than now, or less if `extra` is negative. Return the row of the weights that have to stand there then, without zeros in front, and `"0"` for empty scales. There is always exactly one such row.',
  ],
  call: {
    name: 'addWeight',
    takes: {
      row: { type: 'string', label: 'Weights on the scales', least: 1, upTo: 200000, most: 6, letters: '01', lettersSay: 'only the digits 0 and 1' },
      extra: { type: 'long', label: 'Grams to add', min: -MOST, max: MOST, most: 20 },
    },
    gives: 'string',
    valid: ({ row }) => (/^0./.test(row) ? 'Write the row without a 0 in front. Empty scales are "0".' : undefined),
  },
  examples: [
    { in: { row: '11010', extra: 7 }, out: '11101', why: '16 - 8 - 2 = 6 grams are shown now. For 13 grams 16, 4 and 1 stand on the left and 8 on the right.' },
    { in: { row: '10', extra: -9 }, out: '110101', why: 'From -2 to -11: 16 + 4 + 1 on the left and 32 on the right.' },
    { in: { row: '1110', extra: 6 }, out: '0', why: '4 - 8 - 2 is -6. With 6 more the pointer shows 0, and the scales are empty.' },
  ],
  limits: [
    { is: 'row has 1 to 200,000 places', so: 'The heaviest weight then has 60,000 digits. So stay with the places and never work out what the pointer shows.' },
    { is: 'extra goes from -9,000,000,000,000,000 to 9,000,000,000,000,000', so: 'That is too much for 32 bits and too much for single steps. What is carried along only gets smaller, so 64 bits are enough and JavaScript is exact.' },
  ],
  hints: [
    'Count the value of each place: 1, -2, 4, -8, 16. Each one is the place before times -2. So the row is a number written in base minus two.',
    'At the last place put the old weight and the new grams together. Only the weight of 1 gram is odd. So what does an odd sum tell you about it?',
    'The rest is even, and it has to be made of the places further left. How often does the next place go into it, if that place counts -2? This number moves on, and it can be negative.',
  ],
  asks: {
    views: { scales: { type: 'grid', label: 'weights, their side, and the row' } },
    *steps() {
      const draw = (row, tone = {}) => ({ rows: [sides(5), [...row].map(Number)], ...places(5), left: ['side', 'row'], tone })
      yield { say: 'The row 11010: on the left stands 16, on the right stand 8 and 2. The pointer shows 16 - 8 - 2 = 6.', vars: { shows: 6 }, scales: draw('11010', { now: [[1, 0], [1, 1], [1, 3]] }) }
      yield { say: 'It shall show 7 grams more, so 13.', vars: { shows: 6, wanted: 13 }, scales: draw('11010') }
      yield { say: 'The ordinary way to write 13 is 8 + 4 + 1. But 8 must not stand on the left side.', vars: { shows: 6, wanted: 13 }, scales: draw('01101', { bad: [[1, 1]] }) }
      yield { say: 'With 16, 4 and 1 on the left and 8 on the right it shows 21 - 8 = 13. Return 11101.', vars: { shows: 13, wanted: 13 }, scales: draw('11101', { good: [[1, 0], [1, 1], [1, 2], [1, 4]] }) }
    },
  },
  hidden: [
    { name: 'Nothing on nothing', in: { row: '0', extra: 0 }, breaks: 'Giving back an empty text. Empty scales are written as a single 0.' },
    { name: 'One gram to the right', in: { row: '0', extra: -1 }, breaks: 'Looking at one place only. -1 needs two weights, 1 on the left and 2 on the right.', catches: ['Stops at the end of the row', 'Takes the remainder with its sign'] },
    { name: 'A carry that runs away', in: { row: '11', extra: 1 }, breaks: 'Replacing two equal weights by the next two. Here this makes new pairs again and again, though the scales get empty.', catches: ['Keeps zeros in front'] },
    { name: 'A carry through the whole row', in: { row: '1010101010101', extra: 1 }, breaks: 'A carry that does not change its sign, or one that is lost at the end. All 13 places change, and two new ones come.', catches: ['Stops at the end of the row', 'Carries as in base two'] },
    { name: 'The heaviest weight goes', in: { row: '100100', extra: 32 }, breaks: 'Leaving zeros in front or reading the row from the wrong side. The 32 goes, and only the 4 stays.', catches: ['Reads the heaviest first', 'Keeps zeros in front'] },
    { name: 'Nothing to add', in: { row: '10011', extra: 0 }, breaks: 'Turning the row around. Nothing is added, so the same row comes back.', catches: ['Reads the heaviest first'] },
    { name: 'Sixty places', in: { row: '101100111000111100001111100000111111000000111111100000001101', extra: -77 }, breaks: 'Reading the row as a usual number. Its value has 18 digits, and JavaScript keeps only about 16 of them.', catches: ['Reads the row as a usual number'] },
    { name: 'Largest amount, empty scales', size: 54, make: (r, n) => ({ row: '0', extra: n < 54 ? 2 ** (n - 1) : MOST }), breaks: 'Shifting a number in 32 bits, or putting it on gram by gram. 55 places are needed.', catches: ['Carries as in base two', 'gram-by-gram'] },
    { name: 'Smallest amount, empty scales', size: 54, make: (r, n) => ({ row: '0', extra: n < 54 ? 1 - 2 ** (n - 1) : -MOST }), breaks: 'Rounding half of a negative number towards 0. Then a gram gets lost at every odd place.', catches: ['Takes the remainder with its sign', 'gram-by-gram'] },
    { name: 'Longest row, by chance', size: 200000, make: 'random', breaks: 'Every way that needs the value of the row or as many steps as there are grams.', catches: ['gram-by-gram', 'Reads the row as a usual number'] },
    { name: 'Longest row, one long carry', size: 200000, make: 'worst', breaks: 'Following a carry with a recursion. It goes through 199,999 places and two new ones.', catches: ['Stops at the end of the row', 'Reads the row as a usual number'] },
    { name: 'Longest row, full of weights', size: 200000, make: (r, n) => ({ row: '1'.repeat(n), extra: -MOST }), breaks: 'Believing that a full row must get longer. And nobody takes away nine quadrillion grams one by one.', catches: ['gram-by-gram', 'Reads the row as a usual number', 'Takes the remainder with its sign'] },
  ],
  random: (r, size) => {
    if (size) return { row: `1${r.word(size - 1, '01')}`, extra: r.pick([1, -1]) * r.int(Math.floor(MOST / 2), MOST) }
    const row = r.word(r.int(1, 6), r.pick(['01', '01', '011'])).replace(/^0+(?=.)/, '')
    return { row, extra: r.chance(0.3) ? r.int(-3, 3) : r.int(-20, 20) }
  },
  worst: (n) => ({ row: `10${'10'.repeat(Math.max(0, (n - 3) >> 1))}1`, extra: 1 }),

  approaches: [
    {
      id: 'gram-by-gram',
      name: 'Gram by gram',
      time: 'O(g)', space: 'O(n)', growth: false,
      cost: 'g is the number of grams in extra. One gram changes two or three weights on average, but quadrillions of grams would take months.',
      idea: [
        'Put a single gram on the left side, and do that as often as needed. If the weight of 1 gram is missing, put it there and you are done.',
        'If it stands there already, two grams would be on the left. That is the same as **one weight of 2 less on the right**. So the 1 goes, and a 2 has to leave the right side. If there is none, put one there after all and ask for a weight of 4 more on the left.',
        'So a wish walks along the weights. It always wants one more or one less, and with every weight it passes the side and the sign change.',
        'For fewer grams begin with the wish for one less.',
      ],
      right: 'Each place counts -2 times as much as the one before. So two of a weight are worth the same as one less of the next one, and one less of a weight is the same as having it and one more of the next. The pointer shows the right value after every exchange. The wish ends at the first weight where it fits: a missing one for one more, a standing one for one less.',
      use: 'For small amounts, and to watch what a carry means on the scales. Counting up by one is done like this.',
      views: { scales: { type: 'grid', label: 'weights, their side, and the row' } },
      *steps({ row, extra }) {
        const stands = lightFirst(row), step = extra > 0 ? 1 : -1, before = shows(stands)
        let cols = stands.length
        { const trial = [...stands]; for (let g = 0; g < Math.abs(extra); g++) { let change = step; for (let i = 0; change; i++) { if (i === trial.length) trial.push(0); const t = trial[i] + change; trial[i] = t & 1; change = -(t >> 1) } } cols = trial.length }
        const draw = (touched = []) => ({ rows: [sides(cols), line(cols, range(0, cols).map((i) => stands[i] ?? 0))], ...places(cols), left: ['side', 'row'], tone: { now: touched.map((i) => [1, cols - 1 - i]) } })
        yield { at: 'begin', say: `The pointer shows ${before}. ${extra ? `It shall show ${before + extra}, so ${Math.abs(extra) === 1 ? 'one gram' : `${Math.abs(extra)} grams one by one`} ${extra > 0 ? 'to the left' : 'less on the left'}.` : 'Nothing has to change.'}`, vars: { extra }, scales: draw() }
        for (let g = 0; g < Math.abs(extra); g++) {
          const on = [], off = []
          let change = step
          for (let i = 0; change; i++) { if (i === stands.length) stands.push(0); const t = stands[i] + change; stands[i] = t & 1; (stands[i] ? on : off).push(i); change = -(t >> 1) }
          const list = (xs) => xs.map((i) => 2 ** i).join(', ')
          yield { at: ['gram', 'weight'], say: `${off.length ? `${list(off)} ${off.length > 1 ? 'go' : 'goes'} away` : 'Nothing goes away'}${on.length ? `, and ${list(on)} ${on.length > 1 ? 'come' : 'comes'}` : ''}. Now the pointer shows ${shows(stands)}.`, vars: {}, scales: draw([...on, ...off]) }
        }
        const answer = clean(stands)
        yield { at: 'end', say: answer === '0' ? 'No weight is left on the scales. The row is 0.' : `The row without zeros in front is ${answer}.`, vars: { shows: shows(stands) }, scales: { ...draw(), tone: { good: range(0, cols).filter((i) => stands[i]).map((i) => [1, cols - 1 - i]) } } }
        return answer
      },
      code: {
        python: `
def add_weight(row, extra):
    stands = [int(digit) for digit in reversed(row)]   #@ begin
    for _ in range(abs(extra)):
        change, i = (1 if extra > 0 else -1), 0   #@ gram
        while change != 0:
            if i == len(stands):
                stands.append(0)
            total = stands[i] + change
            stands[i] = total & 1        #@ weight
            change = -(total >> 1)       #@ weight
            i += 1
    return "".join(map(str, reversed(stands))).lstrip("0") or "0"   #@ end
`,
        js: `
function addWeight(row, extra) {
  const stands = [...row].reverse().map(Number);   //@ begin
  for (let gram = 0; gram < Math.abs(extra); gram++) {
    let change = extra > 0 ? 1 : -1;     //@ gram
    for (let i = 0; change !== 0; i++) {
      if (i === stands.length) stands.push(0);
      const total = stands[i] + change;
      stands[i] = total & 1;             //@ weight
      change = -(total >> 1);            //@ weight
    }
  }
  return stands.reverse().join('').replace(/^0+/, '') || '0';   //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static String addWeight(String row, long extra) {
    List<Integer> stands = new ArrayList<>();
    for (int i = row.length() - 1; i >= 0; i--) stands.add(row.charAt(i) - '0');   //@ begin
    for (long gram = 0; gram < Math.abs(extra); gram++) {
      int change = extra > 0 ? 1 : -1;   //@ gram
      for (int i = 0; change != 0; i++) {
        if (i == stands.size()) stands.add(0);
        int total = stands.get(i) + change;
        stands.set(i, total & 1);        //@ weight
        change = -(total >> 1);          //@ weight
      }
    }
    StringBuilder text = new StringBuilder();
    int i = stands.size() - 1;
    while (i > 0 && stands.get(i) == 0) i--;
    for (; i >= 0; i--) text.append(stands.get(i));
    return text.toString();              //@ end
  }
}
`,
        cpp: `
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

string addWeight(string row, long long extra) {
  vector<int> stands;
  for (int i = (int) row.size() - 1; i >= 0; i--) stands.push_back(row[i] - '0');   //@ begin
  for (long long gram = 0; gram < llabs(extra); gram++) {
    int change = extra > 0 ? 1 : -1;     //@ gram
    for (size_t i = 0; change != 0; i++) {
      if (i == stands.size()) stands.push_back(0);
      int total = stands[i] + change;
      stands[i] = total & 1;             //@ weight
      change = -(total >> 1);            //@ weight
    }
  }
  string text;
  while (stands.size() > 1 && stands.back() == 0) stands.pop_back();
  for (int i = (int) stands.size() - 1; i >= 0; i--) text += char('0' + stands[i]);
  return text;                           //@ end
}
`,
      },
    },
    {
      id: 'carry-with-the-other-sign',
      name: 'Carry with the other sign',
      time: 'O(n)', space: 'O(n)',
      cost: 'One step for each place of the row, plus up to 55 for the places that extra needs. 200,000 places take some milliseconds.',
      idea: [
        'Don\'t put the grams on one by one. Take all of them to the first place at once. There they meet the old weight of 1 gram: together that is a sum, and it can be negative.',
        'If the sum is **odd**, the weight of 1 has to stand, because all others are even. If it is even, this weight must be missing. So the last digit is the remainder by 2, and it has to be 0 or 1 even for a negative sum.',
        'What is left is even and has to come from the other places. The next one counts **-2**, so divide by -2. The result is carried on to the next place and is added to the weight there.',
        'Go on until the row has ended and nothing is carried any more. Adding to empty scales writes a number in base minus two, so both tasks are one loop.',
      ],
      right: [
        'At every place the sum is the new digit plus -2 times the carry. And -2 of this weight is exactly one of the next. So nothing gets lost on the way, and the value of all digits together with the carry stays the same.',
        'The digit has no choice: only one of 0 and 1 leaves an even rest. So there is just one row for each value. And the carry gets about half as large with each place. At 1 or -1 it is gone after two more empty places at most, so the loop ends.',
      ],
      use: 'The usual way, for rows of any length. In the same way you write a number in any negative base: the remainder must not be negative.',
      views: { scales: { type: 'grid', label: 'from the lightest weight to the heaviest' } },
      *steps({ row, extra }) {
        const digits = lightFirst(row), cols = width(row, extra), out = [], carries = [extra]
        const draw = (i, tone) => ({ rows: [sides(cols), line(cols, digits), line(cols, carries), line(cols, out)], ...places(cols), left: ['side', 'row', 'carry', 'new'], tone: tone ?? (i === undefined ? {} : { pair: [[1, cols - 1 - i], [2, cols - 1 - i]], now: [[3, cols - 1 - i], ...(i + 1 < cols ? [[2, cols - 2 - i]] : [])] }) })
        let carry = extra
        yield { at: 'begin', say: `Bring all ${grams(extra)} to the place of the lightest weight.`, vars: { carry }, scales: draw(undefined, { now: [[2, cols - 1]] }) }
        for (let i = 0; i < digits.length || carry !== 0; i++) {
          const d = digits[i] ?? 0, was = carry, total = d + carry, bit = total % 2 === 0 ? 0 : 1
          out.push(bit); carry = (bit - total) / 2
          if (i + 1 < cols) carries.push(carry)
          yield { at: ['sum', 'digit', 'carry'], say: `Weight ${2 ** i}: ${d} ${was < 0 ? '-' : '+'} ${Math.abs(was)} = ${total} is ${bit ? 'odd, so it stands' : 'even, so it is missing'}. ${total - bit === 0 ? 'Nothing is left to carry.' : `The rest, ${total - bit}, is ${carry} times the next place.`}`, vars: { total, carry }, scales: draw(i) }
        }
        const answer = clean(out)
        yield { at: 'end', say: `The row has ended, and nothing is carried any more. The new row is ${answer}.`, vars: { carry: 0 }, scales: draw(undefined, { good: range(0, cols).map((c) => [3, c]) }) }
        return answer
      },
      code: {
        python: `
def add_weight(row, extra):
    carry, out, i = extra, [], 0         #@ begin
    while i < len(row) or carry != 0:
        digit = int(row[-1 - i]) if i < len(row) else 0
        total = digit + carry            #@ sum
        bit = total % 2                  #@ digit
        out.append(str(bit))             #@ digit
        carry = (bit - total) // 2       #@ carry
        i += 1
    return "".join(reversed(out)).lstrip("0") or "0"   #@ end
`,
        js: `
function addWeight(row, extra) {
  const n = row.length, out = [];
  let carry = extra;                     //@ begin
  for (let i = 0; i < n || carry !== 0; i++) {
    const digit = i < n ? Number(row[n - 1 - i]) : 0;
    const total = digit + carry;         //@ sum
    const bit = total % 2 === 0 ? 0 : 1; //@ digit
    out.push(bit);                       //@ digit
    carry = (bit - total) / 2;           //@ carry
  }
  return out.reverse().join('').replace(/^0+/, '') || '0';   //@ end
}
`,
        java: `
class Solution {
  static String addWeight(String row, long extra) {
    int n = row.length();
    StringBuilder out = new StringBuilder();
    long carry = extra;                  //@ begin
    for (int i = 0; i < n || carry != 0; i++) {
      int digit = i < n ? row.charAt(n - 1 - i) - '0' : 0;
      long total = digit + carry;        //@ sum
      long bit = Math.floorMod(total, 2);   //@ digit
      out.append(bit);                   //@ digit
      carry = (bit - total) / 2;         //@ carry
    }
    int size = out.length();
    while (size > 1 && out.charAt(size - 1) == '0') size--;
    out.setLength(size);
    return size == 0 ? "0" : out.reverse().toString();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string addWeight(string row, long long extra) {
  int n = row.size();
  string out;
  long long carry = extra;               //@ begin
  for (int i = 0; i < n || carry != 0; i++) {
    int digit = i < n ? row[n - 1 - i] - '0' : 0;
    long long total = digit + carry;     //@ sum
    int bit = total % 2 == 0 ? 0 : 1;    //@ digit
    out += char('0' + bit);              //@ digit
    carry = (bit - total) / 2;           //@ carry
  }
  while (out.size() > 1 && out.back() == '0') out.pop_back();
  reverse(out.begin(), out.end());
  return out;                            //@ end
}
`,
      },
    },
    {
      id: 'flip-the-right-side',
      name: 'Flip the right side and add as usual',
      time: 'O(n)', space: 'O(n)',
      cost: 'The same number of steps, but now it is the addition every computer has. For numbers up to 64 places it is one line with two XORs and a plus.',
      idea: [
        'Imagine that **all** weights of the right side stand there all the time. This is a fixed load. Then a weight that is missing on the right counts like the same weight on the left.',
        'So read the right side the other way round: write a 1 where a weight is missing and a 0 where it stands. With that all places count plus, and the row has become an **ordinary number in base two**, larger than the pointer by the fixed load.',
        'The load stays the same whatever you add. So add `extra` as usual, with an ordinary carry, and turn the places of the right side around again.',
      ],
      right: [
        'Take a weight w on the right side. If its digit is d, it counts -w · d, and that is w · (1 - d) - w. So the flipped digit counts plus w, and the -w belongs to the fixed load, no matter what d is. Places on the left are not changed. So the flipped row, read in base two, is the pointer plus the load.',
        'Adding extra to the flipped number adds it to the pointer. Further left than the row all weights are missing, so there the flipped places of the right side are ones. A carry of -1 is taken up by the first of them, a carry of 1 by the first zero, so at most two new places are needed in the end.',
      ],
      use: 'When you work with bits anyway. With a fixed mask for the right side, 32 or 64 places are added in one go.',
      views: { scales: { type: 'grid', label: 'right side flipped, added, flipped back' } },
      *steps({ row, extra }) {
        const digits = lightFirst(row), cols = width(row, extra), full = range(0, cols).map((i) => digits[i] ?? 0), flipped = full.map((d, i) => d ^ (i & 1)), sum = [], out = []
        const odd = range(0, cols).filter((i) => i % 2), value = (list) => list.reduce((s, d, i) => s + d * 2 ** i, 0), load = odd.reduce((s, i) => s + 2 ** i, 0)
        const draw = (tone, upTo = 2) => ({ rows: [sides(cols), line(cols, digits), line(cols, upTo > 1 ? flipped : []), line(cols, sum), line(cols, out)], ...places(cols), left: ['side', 'row', 'flip', 'sum', 'new'], tone })
        const at = (r, i) => [r, cols - 1 - i]
        let carry = extra
        yield { at: 'begin', say: `${load ? `With ${odd.map((i) => 2 ** i).join(' and ')} always on the right, the load is ${load}.` : 'No weight of the right side is needed.'} The pointer shows ${value(flipped) - load}.`, vars: { carry }, scales: draw({ pair: odd.map((i) => at(0, i)) }, 1) }
        yield { at: [], say: `Flip the places on the right. In base two this reads ${value(flipped)}, and ${value(flipped)} - ${load} is ${value(flipped) - load}. Now add ${extra} as usual.`, vars: { carry }, scales: draw({ now: odd.map((i) => at(2, i)) }) }
        for (let i = 0; i < digits.length || carry !== 0; i++) {
          const was = carry, total = flipped[i] + carry, bit = total % 2 === 0 ? 0 : 1, right = i % 2 === 1
          carry = (total - bit) / 2; sum.push(bit); out.push(bit ^ (i & 1))
          yield { at: ['flip', 'sum', 'back'], say: `${flipped[i]} ${was < 0 ? '-' : '+'} ${Math.abs(was)} = ${total}: write ${bit} and carry ${carry}. ${right ? `On the right flip it back, so ${2 ** i} ${bit ? 'is missing' : 'stands'}.` : `On the left it stays, so ${2 ** i} ${bit ? 'stands' : 'is missing'}.`}`, vars: { total, bit, carry }, scales: draw({ pair: [at(2, i)], now: [at(3, i), at(4, i)] }) }
        }
        const answer = clean(out)
        yield { at: 'end', say: `The sum reads ${value(sum)}${sum.length < cols ? '' : `, and ${value(sum)} - ${load} is ${value(sum) - load}`}. The new row is ${answer}.`, vars: { carry: 0 }, scales: draw({ good: range(0, cols).map((i) => at(4, i)) }) }
        return answer
      },
      code: {
        python: `
def add_weight(row, extra):
    carry, out, i = extra, [], 0         #@ begin
    while i < len(row) or carry != 0:
        digit = int(row[-1 - i]) if i < len(row) else 0
        right = i % 2                    # 1 on the right side
        flipped = digit ^ right          #@ flip
        total = flipped + carry          #@ sum
        bit, carry = total % 2, total // 2   #@ sum
        out.append(str(bit ^ right))     #@ back
        i += 1
    return "".join(reversed(out)).lstrip("0") or "0"   #@ end
`,
        js: `
function addWeight(row, extra) {
  const n = row.length, out = [];
  let carry = extra;                     //@ begin
  for (let i = 0; i < n || carry !== 0; i++) {
    const digit = i < n ? Number(row[n - 1 - i]) : 0;
    const right = i % 2;                 // 1 on the right side
    const flipped = digit ^ right;       //@ flip
    const total = flipped + carry;       //@ sum
    const bit = total % 2 === 0 ? 0 : 1; //@ sum
    carry = (total - bit) / 2;           //@ sum
    out.push(bit ^ right);               //@ back
  }
  return out.reverse().join('').replace(/^0+/, '') || '0';   //@ end
}
`,
        java: `
class Solution {
  static String addWeight(String row, long extra) {
    int n = row.length();
    StringBuilder out = new StringBuilder();
    long carry = extra;                  //@ begin
    for (int i = 0; i < n || carry != 0; i++) {
      int digit = i < n ? row.charAt(n - 1 - i) - '0' : 0;
      int right = i % 2;                 // 1 on the right side
      int flipped = digit ^ right;       //@ flip
      long total = flipped + carry;      //@ sum
      int bit = (int) (total & 1);       //@ sum
      carry = total >> 1;                //@ sum
      out.append(bit ^ right);           //@ back
    }
    int size = out.length();
    while (size > 1 && out.charAt(size - 1) == '0') size--;
    out.setLength(size);
    return size == 0 ? "0" : out.reverse().toString();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string addWeight(string row, long long extra) {
  int n = row.size();
  string out;
  long long carry = extra;               //@ begin
  for (int i = 0; i < n || carry != 0; i++) {
    int digit = i < n ? row[n - 1 - i] - '0' : 0;
    int right = i % 2;                   // 1 on the right side
    int flipped = digit ^ right;         //@ flip
    long long total = flipped + carry;   //@ sum
    int bit = total & 1;                 //@ sum
    carry = total >> 1;                  //@ sum
    out += char('0' + (bit ^ right));    //@ back
  }
  while (out.size() > 1 && out.back() == '0') out.pop_back();
  reverse(out.begin(), out.end());
  return out;                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Carries as in base two', js: weigh({ next: '(total - bit) / 2', go: 'i < digits.length || (carry !== 0 && i < digits.length + 60)' }) },
    { name: 'Takes the remainder with its sign', js: weigh({ bit: 'Math.abs(total % 2)', next: 'Math.trunc(total / -2)' }) },
    { name: 'Stops at the end of the row', js: weigh({ go: 'i < digits.length' }) },
    { name: 'Keeps zeros in front', js: weigh({ end: '' }) },
    { name: 'Reads the heaviest first', js: weigh({ order: '' }) },
    { name: 'Reads the row as a usual number', js: `
function addWeight(row, extra) {
  let value = extra, out = '';
  for (let i = 0; i < row.length; i++) value += Number(row[row.length - 1 - i]) * (-2) ** i;
  while (value !== 0 && Number.isFinite(value)) {
    const bit = value % 2 === 0 ? 0 : 1;
    out = bit + out;
    value = (bit - value) / 2;
  }
  return out || '0';
}
` },
  ],
  mistakes: [
    { title: 'Carrying a plus one', text: 'In base two a pair becomes one more of the next place. Here the next place counts with the other sign, so a pair becomes one **less**. The carry changes its sign at every place.', wrong: 'Carries as in base two', shows: { row: '1', extra: 2 } },
    { title: 'A remainder of minus one', text: 'In JavaScript, Java and C++ `-3 % 2` is -1. But a weight stands or it does not, so the digit must be 0 or 1, and the rest has to be worked out with that digit and not by cutting off.', wrong: 'Takes the remainder with its sign', shows: { row: '0', extra: -3 } },
    { title: 'Two ones in place of one pair', text: 'It is true that a pair is worth the same as one of each of the next two weights. But these can make new pairs, and the row never ends. Put 1 gram on `"11"` and you will see it, although the scales should be empty then.' },
    { title: 'Forgetting what is still carried', text: 'After the last weight of the row something can be left. Go on with empty places until the carry is 0.', wrong: 'Stops at the end of the row', shows: { row: '1', extra: 1 } },
    { title: 'Zeros at the front', text: 'The heaviest weights can disappear, for example when 8 on the right is taken away. Cut the zeros off, but leave one if nothing else is there.', wrong: 'Keeps zeros in front', shows: { row: '100', extra: -3 } },
  ],
  questions: [
    { q: 'Why does base minus two need no sign?', a: 'Because some places count plus and the others minus. Rows with an odd number of places are positive, those with an even number negative, except for the 0.' },
    { q: 'How do I add two rows?', a: 'With the same loop: at each place add both digits and the carry. The sum is between -1 and 3 then, and the carry is always -1, 0 or 1.' },
    { q: 'What is the line with XOR for 32 places?', a: 'With the mask `m = 0xAAAAAAAA`, which has a 1 at each place of the right side, `((x ^ m) + extra) ^ m` is the new row. In C++ take unsigned numbers for it.' },
    { q: 'Can every whole number be written like that?', a: 'Yes, and in only one way. With up to three places you reach -2 to 5, with four -10 to 5, with five -10 to 21. Each new place makes the range larger on one side, without a gap.' },
  ],
  related: ['write-a-number-in-another-base', 'add-without-a-plus-sign', 'divide-without-dividing', 'column-names-of-a-table'],
}
