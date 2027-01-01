const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs, word = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`)
const ways = (n) => `${n} ${n === 1 ? 'way' : 'ways'}`
const MOD = 1000000007
const NAMES = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']

// Frames for the numbers of one reading, given as a list of texts.
const frames = (numbers) => { let at = 0; return Object.fromEntries(numbers.map((x, i) => { const from = at; at += x.length; return [NAMES[i], [from, at - 1]] })) }
const notBelow = (x, before) => (x.length === before.length ? x >= before : x.length > before.length)

// Everything about the table that the drawings need: for the first `end` digits and a last number of `length` digits
// the place where it starts, the entry that is looked up, and the ways that it brings.
const tableOf = (digits) => {
  const n = digits.length, total = [[1]], looks = [[]]
  for (let end = 1; end <= n; end++) {
    const row = [0], look = [null]
    for (let length = 1; length <= end; length++) {
      const start = end - length, number = digits.slice(start, end)
      if (digits[start] === '0') { look.push({ start, number, found: 0, kind: 'zero' }); row.push(row[length - 1]); continue }
      const kind = length > start ? 'first' : digits.slice(start - length, start) <= number ? 'equal' : 'shorter'
      const most = kind === 'first' ? start : kind === 'equal' ? length : length - 1
      look.push({ start, number, kind, most, found: total[start][most] })
      row.push((row[length - 1] + total[start][most]) % MOD)
    }
    total.push(row); looks.push(look)
  }
  return { total, looks }
}
const gridOf = (total, n, upTo) => range(1, n + 1).map((length) => range(1, n + 1).map((end) => (end <= upTo && length <= end ? total[end][length] : '')))

// In how many ways a row of equal digits can be cut: as many as n has sums of growing parts.
const partitions = (n) => {
  const p = [1]
  for (let m = 1; m <= n; m++) {
    let sum = 0
    for (let k = 1; (k * (3 * k - 1)) / 2 <= m; k++) {
      const sign = k % 2 ? 1 : -1
      for (const gap of [(k * (3 * k - 1)) / 2, (k * (3 * k + 1)) / 2]) if (gap <= m) sum += sign * p[m - gap]
    }
    p.push(((sum % MOD) + MOD) % MOD)
  }
  return p[n]
}

export default {
  rank: 19029,
  title: 'Ways to cut digits into numbers that never fall',
  also: ['number of ways to separate numbers', 'split a digit string into non-decreasing integers', 'count non-decreasing splits'],
  level: 'very hard',
  sections: ['dp-grids', 'strings'],
  parts: { 'dp-sequences': 'split-a-string' },
  tags: ['dynamic programming', 'prefix sums', 'counting', 'string matching', 'remainders'],
  topics: [],
  about: 'Numbers were written in order from small to large, but without spaces. In how many ways can the row of digits be read?',

  task: [
    'A label printer should put the numbers of some lockers on one long strip, from small to large. It did, but it forgot the spaces. What is left is a text of `digits`.',
    'In how many ways can the strip be read? Every digit has to belong to a number, no number begins with a 0, and no number is smaller than the one before it. The same number may come several times in a row.',
    'The count can get huge, so return its remainder after dividing by 1,000,000,007. If the strip can’t be read at all, that is 0.',
  ],
  call: {
    name: 'waysToCut',
    takes: { digits: { type: 'string', label: 'Digits', least: 1, upTo: 2000, most: 8, letters: '0-9', lettersSay: 'only the digits 0 to 9' } },
    gives: 'int',
  },
  examples: [
    { in: { digits: '221057' }, out: 5, why: '2 2 10 57, then 2 2 1057, 2 21057, 22 1057 and 221057 as one number. But not 22 10 57, because 10 is smaller than 22.' },
    { in: { digits: '9100' }, out: 2, why: '9 100 and 9100. In 91 00 the second number would begin with a 0.' },
    { in: { digits: '0815' }, out: 0, why: 'Whatever the first number is, it begins with a 0.' },
  ],
  limits: [
    { is: '1 to 2,000 digits', so: 'About 2 million pairs of beginning and end make a number. There is time to look at each of them once, but not to go through all numbers before it.' },
    { is: 'The count is given as a remainder', so: 'The full count can have more than 40 digits. Take the remainder again and again while you add.', met: ({ digits }) => digits.length > 1000 },
  ],
  hints: [
    'Is it enough to know how many ways there are for the first digits? What do you have to know about the last number to put another one behind it?',
    'Count by two things: how many digits are used, and how long the last number is. A shorter number before it always fits, a longer one never. What about one of the same length?',
    'The numbers before can have 1, 2, 3, … digits, and you need the sum over all these lengths. Store sums instead of single counts, and one look is enough. Then find a way to compare two neighbours of the same length at once.',
  ],
  asks: {
    views: { digits: { type: 'row', label: 'digits, a frame for each number', index: false } },
    *steps({ digits }) {
      const draw = (say, numbers = [], tone = {}) => ({ say, digits: { cells: digits, span: frames(numbers), tone } })
      yield draw('Six digits. They were numbers once, from small to large, but the spaces are gone.')
      yield draw('2, 2, 10, 57 is one way to read them. The same number may come twice.', ['2', '2', '10', '57'], { good: range(0, 6) })
      yield draw('22, 10, 57 is none. After 22 no smaller number may come.', ['22', '10', '57'], { bad: [2, 3] })
      yield draw('2, 21, 057 is none either. No number begins with a 0.', ['2', '21', '057'], { bad: [3] })
      yield draw('Two long numbers are fine too: 22 and 1057. All in all there are five ways. Return 5.', ['22', '1057'], { good: range(0, 6) })
    },
  },
  hidden: [
    { name: 'One digit', in: { digits: '7' }, breaks: 'Code that expects a cut somewhere. One number alone is a way to read it.' },
    { name: 'Only a zero', in: { digits: '0' }, breaks: 'Letting a 0 stand alone. It would begin with a 0, so there is no way.', catches: ['Lets numbers begin with 0'] },
    { name: 'Longer is larger', in: { digits: '9103' }, breaks: 'Comparing the numbers as texts. As a text 103 comes before 9, as a number it is far larger.', catches: ['Compares them as texts'] },
    { name: 'Shorter is smaller', in: { digits: '112' }, breaks: 'Comparing them as texts. After 11 no 2 may come, although the text 2 stands behind 11.', catches: ['Compares them as texts'] },
    { name: 'The same number again', in: { digits: '3535' }, breaks: 'Asking for a larger number each time. 35 35 is allowed.', catches: ['Wants each number to be larger'] },
    { name: 'Same length, but smaller', in: { digits: '4331' }, breaks: 'Letting any two numbers of the same length follow each other. 43 31 falls.', catches: ['Takes any number of the same length'] },
    { name: 'Zeros in the middle', in: { digits: '10010' }, breaks: 'Cutting in front of a 0. The only place for a cut is in front of the second 1, and 10 is too small after 100.', catches: ['Lets numbers begin with 0'] },
    { name: 'Two numbers of 19 digits', in: { digits: '71111111111111111127111111111111111111' }, breaks: 'Turning the numbers into ordinary ones to compare them. After about 16 digits these get rounded, and then the two halves look equal.', catches: ['Compares them as rounded numbers'] },
    { name: 'Fourteen digits', make: (r) => ({ digits: '1' + range(0, 13).map(() => r.int(0, 2)).join('') }), breaks: 'Small mistakes that need several numbers behind each other, with zeros and equal digits in between.', catches: ['Lets numbers begin with 0', 'Wants each number to be larger'] },
    { name: 'Two hundred digits, one of them a 2', make: () => ({ digits: '1'.repeat(99) + '2' + '1'.repeat(100) }), breaks: 'Comparing long neighbours as rounded numbers. The two halves differ in their last digit only.', catches: ['every-cut', 'Compares them as rounded numbers'] },
    { name: 'Seven hundred digits', make: (r) => ({ digits: range(0, 700).map(() => r.int(1, 9)).join('') }), breaks: 'Numbers of 310 digits and more. As ordinary numbers with a point they are all infinite, and so all alike.', catches: ['every-cut', 'Compares them as rounded numbers'] },
    { name: 'Nothing but ones', size: 2000, make: (r, n) => ({ digits: '1'.repeat(n) }), want: ({ digits }) => partitions(digits.length), breaks: 'Trying each cut. And no remainder: the count has 46 digits here.', catches: ['every-cut', 'Forgets the remainder'] },
    { name: 'One 2 among the ones', size: 2000, make: (r, n) => ({ digits: '1'.repeat((n >> 1) - 1) + '2' + '1'.repeat(n - (n >> 1)) }), breaks: 'Comparing long neighbours by their first digits only. They differ in a single place.', catches: ['every-cut', 'Forgets the remainder'] },
    { name: 'Two digits again and again', size: 2000, make: (r, n) => ({ digits: '12'.repeat(n).slice(0, n) }), breaks: 'Mixing up the two digits by one place. 12 12 is allowed and 21 12 is not, all along the strip.', catches: ['every-cut', 'Forgets the remainder'] },
    { name: 'Largest size, by chance', size: 2000, make: (r, n) => ({ digits: '1' + range(1, n).map(() => r.int(0, 9)).join('') }), breaks: 'Trying each cut, or adding up all numbers before for each number.', catches: ['every-cut', 'Forgets the remainder'] },
  ],
  random: (r, n = null) => ({ digits: n ? '1' + range(1, n).map(() => r.int(0, 9)).join('') : (r.int(0, 9) ? `${r.int(1, 3)}` : '0') + range(0, r.int(0, 7)).map(() => r.int(0, 3)).join('') }),
  worst: (n) => ({ digits: '1'.repeat(n) }),

  approaches: [
    {
      id: 'every-cut',
      name: 'Try every cut',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Between two digits there is a cut or there is none. 30 digits have 536 million ways to be cut, and every digit more doubles that.',
      idea: [
        'Read the first number with one digit, with two, with three, and so on. Each time go on behind it with the rest of the strip. The next number must not be smaller than the one just read.',
        'Two numbers without zeros in front are easy to compare: the longer one is larger. Only if both are equally long their digits decide, from left to right, and that is the order of texts.',
      ],
      right: 'Each way to read the strip has a first number, and every length for it is tried. The same holds for the second number, and so on. What breaks a rule is left at once, and each way that reaches the end is counted exactly once.',
      use: 'For up to about 25 digits, and to check the table.',
      views: { digits: { type: 'row', label: 'digits, a frame for each number', index: false } },
      *steps({ digits }) {
        const n = digits.length, shown = []
        let count = 0, falls = 0, zeros = 0
        const go = (start, parts) => {
          if (start === n) { count++; shown.push(['whole', `${spoken(parts)}. ${parts.length === 1 ? 'The whole strip as one number. ' : ''}That is way number ${count}.`, parts, 'good']); return }
          if (digits[start] === '0') { if (!zeros++) shown.push(['zero', `After ${parts.length ? parts.at(-1) : 'the start'} the next number would begin with a 0. Go back.`, parts, 'zero']); return }
          for (let end = start + 1; end <= n; end++) {
            const number = digits.slice(start, end)
            if (notBelow(number, parts.at(-1) ?? '')) go(end, [...parts, number])
            else if (!falls++) shown.push(['compare', `${number} after ${parts.at(-1)} would fall. Try a longer number.`, [...parts, number], 'bad'])
          }
        }
        go(0, [])
        for (const [at, say, parts, kind] of shown) {
          const used = parts.join('').length, last = parts.at(-1)?.length ?? 0
          yield { at, say, vars: {}, digits: { cells: digits, span: frames(parts), tone: kind === 'good' ? { good: range(0, n) } : kind === 'zero' ? { bad: [used] } : { bad: range(used - last, used) } } }
        }
        yield { at: 'end', say: `Everything is tried. ${count === 1 ? 'There is one way' : count ? `There are ${count} ways` : 'There is no way'} to read the strip.`, vars: {}, digits: { cells: digits, span: {}, tone: {} } }
        return count
      },
      code: {
        python: `
def ways_to_cut(digits):
    def rest(start, before):
        if start == len(digits):
            return 1                                   #@ whole
        if digits[start] == '0':
            return 0                                   #@ zero
        ways = 0
        for end in range(start + 1, len(digits) + 1):
            number = digits[start:end]
            if (len(number), number) >= (len(before), before):  #@ compare
                ways += rest(end, number)
        return ways

    return rest(0, '') % 1_000_000_007                 #@ end
`,
        js: `
function waysToCut(digits) {
  function rest(start, before) {
    if (start === digits.length) return 1;             //@ whole
    if (digits[start] === '0') return 0;               //@ zero
    let ways = 0;
    for (let end = start + 1; end <= digits.length; end++) {
      const number = digits.slice(start, end);
      const fits = number.length === before.length     //@ compare
        ? number >= before : number.length > before.length;  //@ compare
      if (fits) ways += rest(end, number);
    }
    return ways;
  }

  return rest(0, '') % 1000000007;                     //@ end
}
`,
        java: `
class Solution {
  static int waysToCut(String digits) {
    return (int) (rest(digits, 0, "") % 1_000_000_007);  //@ end
  }

  static long rest(String digits, int start, String before) {
    if (start == digits.length()) return 1;            //@ whole
    if (digits.charAt(start) == '0') return 0;         //@ zero
    long ways = 0;
    for (int end = start + 1; end <= digits.length(); end++) {
      String number = digits.substring(start, end);
      boolean fits = number.length() == before.length()  //@ compare
          ? number.compareTo(before) >= 0 : number.length() > before.length();  //@ compare
      if (fits) ways += rest(digits, end, number);
    }
    return ways;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long rest(const string& digits, size_t start, const string& before) {
  if (start == digits.size()) return 1;                //@ whole
  if (digits[start] == '0') return 0;                  //@ zero
  long long ways = 0;
  for (size_t length = 1; start + length <= digits.size(); length++) {
    string number = digits.substr(start, length);
    bool fits = length == before.size()                //@ compare
        ? number >= before : length > before.size();   //@ compare
    if (fits) ways += rest(digits, start + length, number);
  }
  return ways;
}

int waysToCut(string digits) {
  return rest(digits, 0, "") % 1000000007;             //@ end
}
`,
      },
    },
    {
      id: 'sums-by-length',
      name: 'Count by the length of the last number',
      time: 'O(n² + c)', space: 'O(n²)', growth: false,
      cost: 'The table has n²/2 entries, 2 million for 2,000 digits. c stands for the digits that are compared. That can be n³/24, but a comparison of texts takes many digits at once, and mostly the first ones decide.',
      idea: [
        'What counts for the next number is the last one, and its length says nearly everything. If it is shorter than the next one, it fits. If it is longer, it does not. Only for equal length you have to look.',
        'So make a table: total[end][length] is the number of ways to read the first `end` digits if the last number has **at most** `length` digits. Such running sums are the trick, because “any shorter number before” is then a single entry.',
        'To fill in a row let the last number get longer, digit by digit. If it begins with 0, it brings nothing. Otherwise look at the digits before it: take the entry for the same length if the number of that length there is not larger, else the entry for one digit less. Add what you find.',
      ],
      right: 'Every way to read the first digits has exactly one last number, and its length is one of those that are tried. What stands before it is a way to read fewer digits, ending with a number that is not larger. All shorter numbers are smaller, since none begins with 0, and the ones of the same length are let in only after the comparison. So each way is counted once, and no wrong one is.',
      use: 'This is what most people hand in, and for 2,000 digits it is enough.',
      views: { digits: { type: 'row', label: 'digits', index: false }, total: { type: 'grid', label: 'ways by digits used and last length' } },
      *steps({ digits }) {
        const n = digits.length, { total, looks } = tableOf(digits)
        const draw = (at, say, vars, upTo, tone, cells = {}) => ({ at, say, vars, digits: { cells: digits, tone: cells }, total: { rows: gridOf(total, n, upTo), top: range(1, n + 1), left: range(1, n + 1), tone } })
        yield draw('start', 'One column for 1, 2, 3, … digits used. Row 1 counts the ways in which the last number has 1 digit, row 2 those with at most 2, and so on.', {}, 0, {})
        for (let end = 1; end <= n; end++) {
          const real = looks[end].slice(1).filter((l) => l.found), sum = total[end][end]
          const falls = looks[end].slice(1).find((l) => l.kind === 'shorter')
          const marks = new Set(looks[end].slice(1).map((l) => l.kind).filter((k) => k !== 'zero'))
          const list = real.length ? `The last number can be ${spoken(real.map((l) => l.number), 'or')}. That makes ${real.length > 1 ? `${real.map((l) => l.found).join(' + ')} = ` : ''}${ways(sum)}.` : 'No number can end here.'
          const note = falls ? ` Before ${falls.number} only shorter ones fit, since ${digits.slice(falls.start - falls.number.length, falls.start)} is larger.` : ''
          const say = `${end === 1 ? 'Digit 1' : `Digits 1 to ${end}`}. ${list}`
          yield draw([...marks, 'sum'], say.length + note.length <= 168 ? say + note : say, { ways: sum }, end, { now: range(0, end).map((r) => [r, end - 1]) }, { good: range(0, end - 1), now: [end - 1] })
        }
        yield draw('end', `All ${n} digits, with a last number of any length: ${ways(total[n][n])}.`, {}, n, { good: [[n - 1, n - 1]] })
        return total[n][n]
      },
      code: {
        python: `
def ways_to_cut(digits):
    n, mod = len(digits), 1_000_000_007
    # total[end][length]: the last number has at most this length
    total = [[1]]                                      #@ start
    for end in range(1, n + 1):
        ways, row = 0, [0]
        for length in range(1, end + 1):
            start = end - length
            if digits[start] != '0':
                if length > start:                     # all before are shorter
                    ways += total[start][start]        #@ first
                elif digits[start - length:start] <= digits[start:end]:
                    ways += total[start][length]       #@ equal
                else:
                    ways += total[start][length - 1]   #@ shorter
            row.append(ways % mod)                     #@ sum
        total.append(row)
    return total[n][n]                                 #@ end
`,
        js: `
function waysToCut(digits) {
  const n = digits.length, mod = 1000000007;
  // total[end][length]: the last number has at most this length
  const total = [Int32Array.of(1)];                    //@ start
  for (let end = 1; end <= n; end++) {
    const row = new Int32Array(end + 1);
    let ways = 0;
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      if (digits[start] !== '0') {
        if (length > start) {                          // all before are shorter
          ways += total[start][start];                 //@ first
        } else if (digits.slice(start - length, start) <= digits.slice(start, end)) {
          ways += total[start][length];                //@ equal
        } else {
          ways += total[start][length - 1];            //@ shorter
        }
        ways %= mod;
      }
      row[length] = ways;                              //@ sum
    }
    total.push(row);
  }
  return total[n][n];                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int waysToCut(String digits) {
    char[] d = digits.toCharArray();
    int n = d.length, mod = 1_000_000_007;
    // total[end][length]: the last number has at most this length
    int[][] total = new int[n + 1][];
    total[0] = new int[] {1};                          //@ start
    for (int end = 1; end <= n; end++) {
      total[end] = new int[end + 1];
      int ways = 0;
      for (int length = 1; length <= end; length++) {
        int start = end - length;
        if (d[start] != '0') {
          if (length > start) {                        // all before are shorter
            ways += total[start][start];               //@ first
          } else if (Arrays.compare(d, start - length, start, d, start, end) <= 0) {
            ways += total[start][length];              //@ equal
          } else {
            ways += total[start][length - 1];          //@ shorter
          }
          ways %= mod;
        }
        total[end][length] = ways;                     //@ sum
      }
    }
    return total[n][n];                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int waysToCut(string digits) {
  const int n = digits.size(), mod = 1000000007;
  // total[end][length]: the last number has at most this length
  vector<vector<int>> total = {{1}};                   //@ start
  for (int end = 1; end <= n; end++) {
    vector<int> row(end + 1);
    int ways = 0;
    for (int length = 1; length <= end; length++) {
      int start = end - length;
      if (digits[start] != '0') {
        if (length > start) {                          // all before are shorter
          ways += total[start][start];                 //@ first
        } else if (digits.compare(start - length, length, digits, start, length) <= 0) {
          ways += total[start][length];                //@ equal
        } else {
          ways += total[start][length - 1];            //@ shorter
        }
        ways %= mod;
      }
      row[length] = ways;                              //@ sum
    }
    total.push_back(row);
  }
  return total[n][n];                                  //@ end
}
`,
      },
    },
    {
      id: 'compare-first',
      name: 'Compare all neighbours beforehand',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'One step for each pair of place and length, first for the comparisons and then for the table. That makes about 3.5 million steps for 2,000 digits, whatever the digits are.',
      idea: [
        'The table stays as it is. But if the strip has many equal digits, each comparison has to go far before it finds a difference. Neighbouring comparisons look at nearly the same digits, and that can be used.',
        'Take one length L. Go from right to left and count how many digits in a row, from here on, are equal to the digit L places further. If this digit is equal too, the count grows by 1, else it is 0 again.',
        'The number at place i and the next one of the same length are equal if the count is at least L. Otherwise the first difference lies right behind the equal digits, and one look at these two digits decides.',
      ],
      right: 'The count at place i is the length of the equal beginning of both numbers, as far as it goes. With L or more equal digits the two numbers are the same, so the second is not smaller. With fewer, the digits right behind them are the first ones that differ, and for numbers of equal length these decide. The table then asks the same questions as before and gets the same answers.',
      use: 'When the time must not depend on the digits. The same counting helps with other questions about repeated pieces of a text.',
      views: { fits: { type: 'grid', label: 'is it at most the next of this length' }, total: { type: 'grid', label: 'ways by digits used and last length' } },
      *steps({ digits }) {
        const n = digits.length, { total, looks } = tableOf(digits), half = n >> 1
        const fits = range(0, Math.max(1, half)).map(() => Array(n).fill(''))
        const draw = (at, say, vars, upTo, tone = {}, arrows = [], fitTone = {}) => ({ at, say, vars, fits: { rows: fits.map((row) => [...row]), top: [...digits], left: range(1, fits.length + 1), tone: fitTone }, total: { rows: gridOf(total, n, upTo), top: range(1, n + 1), left: range(1, n + 1), tone, arrows } })
        for (let length = 1; length <= half; length++) {
          const told = []
          for (let i = 0; i + 2 * length <= n; i++) {
            const a = digits.slice(i, i + length), b = digits.slice(i + length, i + 2 * length)
            fits[length - 1][i] = a <= b ? '≤' : '>'
            told.push(`${a} ${a <= b ? '≤' : '>'} ${b}`)
          }
          yield draw(['run', 'fits'], `Neighbours with ${length === 1 ? '1 digit' : `${length} digits`}: ${told.join(', ')}.`, { length }, 0, {}, [], { now: range(0, n - 2 * length + 1).map((i) => [length - 1, i]) })
        }
        yield draw('start', `${half ? 'All comparisons are done. ' : 'There is nothing to compare. '}Now the table, as before.`, {}, 0)
        for (let end = 1; end <= n; end++) {
          const real = looks[end].slice(1).filter((l) => l.kind !== 'zero')
          const marks = new Set(real.map((l) => l.kind))
          const asked = real.filter((l) => l.kind !== 'first')
          const arrows = real.filter((l) => l.start && l.most).map((l) => [[l.most - 1, l.start - 1], [l.number.length - 1, end - 1]])
          yield draw([...marks, 'sum'], `${end === 1 ? 'Digit 1' : `Digits 1 to ${end}`}: ${real.length ? `${real.length === 1 ? 'one entry' : `${real.length} entries`} to look up, ${real.length > 1 ? `${real.map((l) => l.found).join(' + ')} = ` : ''}${total[end][end]}` : 'nothing to look up, 0'}.${asked.length ? ` The sign above decides for ${spoken(asked.map((l) => l.number))}.` : ''}`, { ways: total[end][end] }, end, { now: range(0, end).map((r) => [r, end - 1]) }, arrows, { pair: asked.map((l) => [l.number.length - 1, l.start - l.number.length]) })
        }
        yield draw('end', `The last entry of the last column counts every way: ${total[n][n]}.`, {}, n, { good: [[n - 1, n - 1]] })
        return total[n][n]
      },
      code: {
        python: `
def ways_to_cut(digits):
    n, mod = len(digits), 1_000_000_007
    # fits[length][i]: the number at i is at most the next one of this length
    fits = [None]
    for length in range(1, n // 2 + 1):
        same, row = 0, bytearray(n)
        for i in range(n - length - 1, -1, -1):
            same = same + 1 if digits[i] == digits[i + length] else 0  #@ run
            if i + 2 * length <= n:
                row[i] = same >= length or digits[i + same] < digits[i + length + same]  #@ fits
        fits.append(row)
    total = [[1]]                                      #@ start
    for end in range(1, n + 1):
        ways, row = 0, [0]
        for length in range(1, end + 1):
            start = end - length
            if digits[start] != '0':
                if length > start:                     # all before are shorter
                    ways += total[start][start]        #@ first
                elif fits[length][start - length]:
                    ways += total[start][length]       #@ equal
                else:
                    ways += total[start][length - 1]   #@ shorter
            row.append(ways % mod)                     #@ sum
        total.append(row)
    return total[n][n]                                 #@ end
`,
        js: `
function waysToCut(digits) {
  const n = digits.length, mod = 1000000007;
  // fits[length][i]: the number at i is at most the next one of this length
  const fits = [null];
  for (let length = 1; 2 * length <= n; length++) {
    const row = new Uint8Array(n);
    let same = 0;
    for (let i = n - length - 1; i >= 0; i--) {
      same = digits[i] === digits[i + length] ? same + 1 : 0;  //@ run
      if (i + 2 * length > n) continue;
      if (same >= length || digits[i + same] < digits[i + length + same]) row[i] = 1;  //@ fits
    }
    fits.push(row);
  }
  const total = [Int32Array.of(1)];                    //@ start
  for (let end = 1; end <= n; end++) {
    const row = new Int32Array(end + 1);
    let ways = 0;
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      if (digits[start] !== '0') {
        if (length > start) ways += total[start][start];  //@ first
        else if (fits[length][start - length]) ways += total[start][length];  //@ equal
        else ways += total[start][length - 1];         //@ shorter
        ways %= mod;
      }
      row[length] = ways;                              //@ sum
    }
    total.push(row);
  }
  return total[n][n];                                  //@ end
}
`,
        java: `
class Solution {
  static int waysToCut(String digits) {
    char[] d = digits.toCharArray();
    int n = d.length, mod = 1_000_000_007;
    // fits[length][i]: the number at i is at most the next one of this length
    boolean[][] fits = new boolean[n / 2 + 1][n];
    for (int length = 1; length <= n / 2; length++) {
      int same = 0;
      for (int i = n - length - 1; i >= 0; i--) {
        same = d[i] == d[i + length] ? same + 1 : 0;   //@ run
        if (i + 2 * length > n) continue;
        fits[length][i] = same >= length || d[i + same] < d[i + length + same];  //@ fits
      }
    }
    int[][] total = new int[n + 1][];
    total[0] = new int[] {1};                          //@ start
    for (int end = 1; end <= n; end++) {
      total[end] = new int[end + 1];
      int ways = 0;
      for (int length = 1; length <= end; length++) {
        int start = end - length;
        if (d[start] != '0') {
          if (length > start) ways += total[start][start];  //@ first
          else if (fits[length][start - length]) ways += total[start][length];  //@ equal
          else ways += total[start][length - 1];       //@ shorter
          ways %= mod;
        }
        total[end][length] = ways;                     //@ sum
      }
    }
    return total[n][n];                                //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int waysToCut(string digits) {
  const int n = digits.size(), mod = 1000000007;
  // fits[length][i]: the number at i is at most the next one of this length
  vector<vector<char>> fits(n / 2 + 1, vector<char>(n, 0));
  for (int length = 1; length <= n / 2; length++) {
    int same = 0;
    for (int i = n - length - 1; i >= 0; i--) {
      same = digits[i] == digits[i + length] ? same + 1 : 0;  //@ run
      if (i + 2 * length > n) continue;
      fits[length][i] = same >= length || digits[i + same] < digits[i + length + same];  //@ fits
    }
  }
  vector<vector<int>> total = {{1}};                   //@ start
  for (int end = 1; end <= n; end++) {
    vector<int> row(end + 1);
    int ways = 0;
    for (int length = 1; length <= end; length++) {
      int start = end - length;
      if (digits[start] != '0') {
        if (length > start) ways += total[start][start];  //@ first
        else if (fits[length][start - length]) ways += total[start][length];  //@ equal
        else ways += total[start][length - 1];         //@ shorter
        ways %= mod;
      }
      row[length] = ways;                              //@ sum
    }
    total.push_back(row);
  }
  return total[n][n];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares them as texts',
      js: `
function waysToCut(digits) {
  function rest(start, before) {
    if (start === digits.length) return 1;
    if (digits[start] === '0') return 0;
    let ways = 0;
    for (let end = start + 1; end <= digits.length; end++) {
      const number = digits.slice(start, end);
      if (number >= before) ways += rest(end, number);
    }
    return ways;
  }
  return rest(0, '') % 1000000007;
}
`,
    },
    {
      name: 'Lets numbers begin with 0',
      js: `
function waysToCut(digits) {
  function rest(start, before) {
    if (start === digits.length) return 1;
    let ways = 0;
    for (let end = start + 1; end <= digits.length; end++) {
      const number = Number(digits.slice(start, end));
      if (number >= before) ways += rest(end, number);
    }
    return ways;
  }
  return rest(0, 0) % 1000000007;
}
`,
    },
    {
      name: 'Takes any number of the same length',
      js: `
function waysToCut(digits) {
  const n = digits.length, mod = 1000000007, total = [[1]];
  for (let end = 1; end <= n; end++) {
    const row = [0];
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      const ways = digits[start] === '0' ? 0 : total[start][Math.min(length, start)];
      row.push((row[length - 1] + ways) % mod);
    }
    total.push(row);
  }
  return total[n][n];
}
`,
    },
    {
      name: 'Wants each number to be larger',
      js: `
function waysToCut(digits) {
  const n = digits.length, mod = 1000000007, total = [[1]];
  for (let end = 1; end <= n; end++) {
    const row = [0];
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      let ways = 0;
      if (digits[start] !== '0') {
        const same = length <= start && digits.slice(start - length, start) < digits.slice(start, end);
        ways = total[start][Math.min(same ? length : length - 1, start)];
      }
      row.push((row[length - 1] + ways) % mod);
    }
    total.push(row);
  }
  return total[n][n];
}
`,
    },
    {
      name: 'Compares them as rounded numbers',
      js: `
function waysToCut(digits) {
  const n = digits.length, mod = 1000000007, total = [[1]];
  for (let end = 1; end <= n; end++) {
    const row = [0];
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      let ways = 0;
      if (digits[start] !== '0') {
        const same = length <= start
          && Number(digits.slice(start - length, start)) <= Number(digits.slice(start, end));
        ways = total[start][Math.min(same ? length : length - 1, start)];
      }
      row.push((row[length - 1] + ways) % mod);
    }
    total.push(row);
  }
  return total[n][n];
}
`,
    },
    {
      name: 'Forgets the remainder',
      js: `
function waysToCut(digits) {
  const n = digits.length, total = [[1]];
  for (let end = 1; end <= n; end++) {
    const row = [0];
    for (let length = 1; length <= end; length++) {
      const start = end - length;
      let ways = 0;
      if (digits[start] !== '0') {
        const same = length <= start && digits.slice(start - length, start) <= digits.slice(start, end);
        ways = total[start][Math.min(same ? length : length - 1, start)];
      }
      row.push(row[length - 1] + ways);
    }
    total.push(row);
  }
  return total[n][n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing texts of different length', text: 'As texts 9 comes after 103, because only the first letters count. Compare the lengths first. Digit by digit works only for numbers of the same length.', wrong: 'Compares them as texts', shows: { digits: '9103' } },
    { title: 'Forgetting to compare numbers of the same length', text: 'A longer number is always larger, but with equal length both can happen. This is the only case in which you have to look at the digits, and it must not be left out.', wrong: 'Takes any number of the same length', shows: { digits: '4331' } },
    { title: 'Cutting in front of a 0', text: 'A piece such as 05 would be read as 5, but nobody would print that on a label. The 0 always belongs to the number before it.', wrong: 'Lets numbers begin with 0', shows: { digits: '305' } },
    { title: 'Turning long pieces into numbers', text: 'A piece can have 1,000 digits. 64 bits hold about 19, and in JavaScript a number is exact up to about 16. Above that two different pieces look equal. Keep them as texts.' },
  ],
  questions: [
    { q: 'Why store sums instead of the count for each length?', a: 'Because the number before may have any smaller length. With single counts you would add up to 2,000 of them for each entry. The sum up to a length is made by the way, one addition each, and then one look replaces the whole loop.' },
    { q: 'Can the table get by with less memory?', a: 'A row is needed again and again up to the end, so it can’t be thrown away. But row number k has only k + 1 entries. That is half of a square, 8 megabytes for 2,000 digits.' },
    { q: 'Is there a shorter way to compare two pieces of a text?', a: 'A table with the equal digits for each pair of places does it as well, but it needs n² numbers of its own. Or you take a hash for each beginning of the strip and search the first difference by halving, which is longer to write and slower by a factor of log n.' },
    { q: 'What if each number has to be larger than the one before?', a: 'Then only equal numbers change sides: for the same length the number before has to be smaller and not just at most as large. In the last way that means to leave out the part with “at least L equal digits”.' },
    { q: 'How many ways are there for a strip of ones?', a: 'As many as the number of digits can be written as a sum of parts that never get smaller. For 2,000 ones that count has 46 digits, and it is a good check for your program.' },
  ],
  related: ['ways-to-read-digits-as-letters', 'can-a-text-be-cut-into-words', 'cut-into-the-fewest-palindromes', 'cut-a-row-into-pieces-pay-the-largest-of-each'],
}
