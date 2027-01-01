const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (xs) => xs.reduce((a, b) => a + b, 0)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const digitsOf = (text) => [...text].map(Number)
const fits = (digits) => digits.every((d, i) => !i || digits[i - 1] <= d)
// Every number from 0 to last, written with as many places as last has
const padded = (x, n) => digitsOf(String(x).padStart(n, '0'))
// waysOf(rows)[k][key]: ways to type k more keys with the arm over a key
const waysOf = (rows) => {
  const ways = [Array(10).fill(1)]
  while (ways.length < rows) { const row = Array(10).fill(1); for (let key = 8; key >= 0; key--) row[key] = row[key + 1] + ways.at(-1)[key]; ways.push(row) }
  return ways
}
const some = (keys) => (keys.length > 2 ? `${keys[0]} to ${keys.at(-1)}` : keys.join(' and '))
const KEYS = { type: 'row', label: 'the keys, and the arm over one of them', index: false }
const NUMBER = { type: 'row', label: 'the number that is typed', index: false }
const keys = (arm, tone = {}) => ({ cells: range(0, 10), at: arm === undefined ? {} : { arm }, tone })

export default {
  rank: 21016,
  title: 'Numbers whose digits never fall',
  known: ['combinations with repetition', 'digit dynamic programming'],
  also: ['monotone increasing digits', 'non-decreasing digits', 'increasing numbers', 'tidy numbers'],
  level: 'medium',
  sections: ['numbers', 'number-theory'],
  parts: { 'dp-advanced': 'digit-dp', numbers: 'digits', 'number-theory': 'combinatorics' },
  tags: ['dynamic programming', 'digit by digit', 'combinations', 'counting'],
  topics: [],
  about: 'A robot arm types numbers on a row of keys and can only move to the right. How many numbers from 1 to n can it type?',

  task: [
    'An old till has its keys in one row, from 0 on the left to 9 on the right. A robot arm types a number digit by digit. It can press the same key again or move to the right, but it never gets back to the left. So 3, 44 and 1557 can be typed, and 20 and 463 cannot.',
    'Return how many of the numbers from 1 to `last` the arm can type. `last` is a text of digits and may be very long, so return the remainder of the count after dividing by 1,000,000,007.',
  ],
  call: {
    name: 'countTypable',
    takes: { last: { type: 'string', label: 'Last number', letters: '0-9', lettersSay: 'only digits from 0 to 9', least: 1, upTo: 100000, most: 4 } },
    gives: 'int',
    valid: ({ last }) => (last[0] === '0' ? 'The last number does not begin with a 0.' : undefined),
  },
  examples: [
    { in: { last: '347' }, out: 146, why: '9 numbers have one digit and 45 have two. Then come 45 that begin with 1, 36 that begin with 2, and 11 from 333 to 347.' },
    { in: { last: '52' }, out: 39, why: '9 numbers have one digit. 9, 8, 7 and 6 numbers begin with 1, 2, 3 and 4. Those with a 5 in front begin with 55, and that is too large.' },
    { in: { last: '2' }, out: 2, why: 'One digit can always be typed.' },
  ],
  limits: [
    { is: '1 to 100,000 digits', so: 'No number type holds `last`. Read it digit by digit, and keep remainders only.' },
  ],
  hints: [
    'Write 7 as 007 when `last` has three digits. Can the arm type that? So do you have to treat shorter numbers in a special way?',
    'The arm stands over a key and has k digits left to type. Does it matter which keys it pressed before? How many keys are there, and how many values can k have?',
    'Either the arm presses the key it stands over, or it moves one key further first. That gives each cell of a table from two others. Then walk along the digits of `last`: a smaller key at some place makes all later ones free.',
  ],
  asks: {
    views: { number: NUMBER, keys: KEYS },
    *steps({ last }) {
      const show = (say, x, arm, tone, on) => ({ say, number: { cells: x, tone: { [tone]: range(0, x.length) } }, keys: keys(arm, on) })
      yield show('The arm types 158. It presses the 1, moves on to the 5 and then to the 8.', '158', 8, 'good', { good: [1, 5, 8] })
      yield show('For 33 it presses the same key twice. That works too.', '33', 3, 'good', { good: [3] })
      yield show('For 20 it would have to go back from the 2 to the 0. It cannot do that.', '20', 2, 'bad', { good: [2], bad: [0] })
      yield show('274 begins well, but behind the 7 the 4 is out of reach.', '274', 7, 'bad', { good: [2, 7], bad: [4] })
      yield show(`The last number is ${last}, and the arm can type it. In all it can type 146 of the numbers from 1 to ${last}. Return 146.`, last, 7, 'good', { good: [3, 4, 7] })
    },
  },
  hidden: [
    { name: 'Only the 1', in: { last: '1' }, breaks: 'Leaving out the last number itself. Here 1 is the only number there is.', catches: ['Leaves out the last number itself'] },
    { name: 'The first number that does not work', in: { last: '10' }, breaks: 'Adding 1 for the last number without looking at it. The arm cannot type 10.', catches: ['Goes on after the digits have fallen', 'Forgets the 0 when the walk ends early'] },
    { name: 'The same digit twice', in: { last: '88' }, breaks: 'Asking for digits that rise. 11, 22 and so on up to 88 need the same key twice.', catches: ['Wants every digit to be larger', 'Leaves out the last number itself'] },
    { name: 'Nothing but zeros behind', in: { last: '1000' }, breaks: 'Counting only numbers as long as the last one. None of them works, and still 219 shorter ones do.', catches: ['Forgets the shorter numbers', 'Goes on after the digits have fallen'] },
    { name: 'A fall, and then a 9', in: { last: '5293' }, breaks: 'Going on after the 5 and the 2. Every number that begins with 52 is lost, whatever follows.', catches: ['Goes on after the digits have fallen', 'Lets the arm go back to the 0'] },
    { name: 'The last one rises slowly', in: { last: '2335' }, breaks: 'Beginning with the key 0 at each place. Behind a 2 and a 3 only the keys from 3 on can be reached.', catches: ['Lets the arm go back to the 0', 'Wants every digit to be larger'] },
    { name: '12 digits', size: 12, make: (r, n) => ({ last: '9'.repeat(n) }), breaks: 'Testing one number after the other. Only 293,929 of these 999,999,999,999 numbers can be typed.', catches: ['test-every-number'] },
    { name: '40 digits by chance', size: 40, make: 'random', breaks: 'Writing down every number that works. With 39 digits and fewer there are more than a billion of them.', catches: ['test-every-number', 'type-them-all'] },
    { name: 'Largest size, only nines', size: 100000, make: (r, n) => ({ last: '9'.repeat(n) }), breaks: 'Any count without remainders, for this one has 40 digits. And typing the numbers one by one never ends.', catches: ['test-every-number', 'type-them-all', 'Wants every digit to be larger'] },
    { name: 'Largest size, never falls', size: 100000, make: (r, n) => ({ last: Array.from({ length: n }, (_, i) => 1 + Math.floor((i * 9) / n)).join('') }), breaks: 'Leaving the walk too early, or adding up keys from 0 on at one of 100,000 places.', catches: ['Lets the arm go back to the 0', 'Leaves out the last number itself', 'test-every-number', 'type-them-all'] },
    { name: 'Largest size, a 1 and zeros', size: 100000, make: (r, n) => ({ last: `1${'0'.repeat(n - 1)}` }), breaks: 'Forgetting the shorter numbers. All that can be typed here have at least one digit less than the last one.', catches: ['Forgets the shorter numbers', 'Goes on after the digits have fallen', 'test-every-number', 'type-them-all'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going on after the first fall. In digits by chance it comes after two or three places, and 99,990 follow.', catches: ['Goes on after the digits have fallen', 'test-every-number', 'type-them-all'] },
  ],
  random: (r, n = r.int(1, 4)) => ({ last: Array.from({ length: n }, (_, i) => r.int(i ? 0 : 1, 9)).join('') }),
  worst: (n) => ({ last: '9'.repeat(n) }),

  approaches: [
    {
      id: 'test-every-number',
      name: 'Turn a counter and test every number',
      time: 'O(n · 10ⁿ)', space: 'O(n)',
      cost: 'n is the number of digits of `last`. There are up to 10ⁿ numbers, and each test looks at up to n digits. Six digits are done at once, twelve take hours.',
      idea: [
        'Let a counter with one wheel for each digit run from 000 up to `last`. After each step compare every wheel with the one on its left. If none shows less, the arm can type this number.',
        'The counter shows 7 as 007. That does no harm: the arm stands over the 0 at the beginning anyway, so zeros in front never make it go back.',
      ],
      right: 'The counter shows every number from 1 to `last` once, and each is tested by the rule of the task itself. Zeros in front are no larger than any digit behind them, so a short number passes the test exactly when it would pass without them.',
      use: 'For numbers with up to six digits, and to check a faster way.',
      views: { number: NUMBER, keys: KEYS, counts: { type: 'row', label: 'numbers that work, by first digit', index: false } },
      *steps({ last }) {
        const n = last.length, top = Number(last), block = 10 ** (n - 1), counts = Array(10).fill('')
        const show = (at, say, x, good, vars = {}) => {
          const digits = padded(x, n), fall = digits.findIndex((d, i) => i && digits[i - 1] > d)
          return { at, say, vars, number: { cells: digits, tone: good === undefined ? {} : good ? { good: range(0, n) } : { bad: [fall - 1, fall] } }, keys: keys(good === false ? digits[fall - 1] : digits.at(-1), good === false ? { bad: [digits[fall]] } : {}), counts: { cells: [...counts] } }
        }
        let count = 0
        yield show('begin', `The counter begins at ${'0'.repeat(n)} and turns on by one each time, up to ${last}.`, 0, undefined, { count })
        const good = range(1, top + 1).find((x) => x > 9 && x % 10 > 1 && fits(padded(x, n))), bad = range(11, top + 1).find((x) => x > 19 && !fits(padded(x, n)))
        if (good) yield show(['turn', 'count'], `${padded(good, n).join('')} never falls, so the arm can type ${good}.`, good, true)
        if (bad) yield show('turn', `${padded(bad, n).join('')} falls from ${Math.floor(bad / 10)} to ${bad % 10}. The arm cannot type ${bad}.`, bad, false)
        for (let from = 0; from <= top; from += block) {
          const found = range(Math.max(1, from), Math.min(top, from + block - 1) + 1).filter((x) => fits(padded(x, n)))
          count += found.length
          counts[from / block] = found.length
          const to = Math.min(top, from + block - 1)
          yield show(found.length ? ['turn', 'count'] : 'turn', `${Math.max(1, from)}${to > from ? ` to ${to}` : ''}: ${found.length ? `${many(found.length, 'number')}${found.length > 1 ? `, the last is ${found.at(-1)}` : ''}. ${count} so far.` : 'none of them works.'}`, found.at(-1) ?? to, found.length ? true : fits(padded(to, n)))
        }
        yield { at: 'end', say: `The counter has reached ${last}. The arm can type ${many(count, 'number')}.`, vars: { count }, counts: { cells: [...counts], tone: { good: range(0, 10).filter((i) => counts[i]) } } }
        return count
      },
      code: {
        python: `
def count_typable(last):
    goal = [int(c) for c in last]
    wheels, count = [0] * len(goal), 0                       #@ begin
    while wheels != goal:
        place = len(wheels) - 1
        while wheels[place] == 9:
            wheels[place] = 0
            place -= 1
        wheels[place] += 1                                   #@ turn
        if all(a <= b for a, b in zip(wheels, wheels[1:])):  #@ turn
            count += 1                                       #@ count
    return count % 1_000_000_007                             #@ end
`,
        js: `
function countTypable(last) {
  const goal = [...last].map(Number), wheels = goal.map(() => 0);
  let count = 0;                                             //@ begin
  while (wheels.some((digit, i) => digit !== goal[i])) {
    let place = wheels.length - 1;
    while (wheels[place] === 9) wheels[place--] = 0;
    wheels[place]++;                                         //@ turn
    const fits = wheels.every((digit, i) => i === 0 || wheels[i - 1] <= digit);  //@ turn
    if (fits) count++;                                       //@ count
  }
  return count % 1000000007;                                 //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int countTypable(String last) {
    int n = last.length();
    int[] goal = new int[n], wheels = new int[n];
    for (int i = 0; i < n; i++) goal[i] = last.charAt(i) - '0';
    long count = 0;                                          //@ begin
    while (!Arrays.equals(wheels, goal)) {
      int place = n - 1;
      while (wheels[place] == 9) wheels[place--] = 0;
      wheels[place]++;                                       //@ turn
      boolean fits = true;
      for (int i = 1; i < n && fits; i++) fits = wheels[i - 1] <= wheels[i];     //@ turn
      if (fits) count++;                                     //@ count
    }
    return (int) (count % 1000000007);                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countTypable(const string& last) {
  const int n = last.size();
  vector<int> goal(n), wheels(n, 0);
  for (int i = 0; i < n; i++) goal[i] = last[i] - '0';
  long long count = 0;                                       //@ begin
  while (wheels != goal) {
    int place = n - 1;
    while (wheels[place] == 9) wheels[place--] = 0;
    wheels[place]++;                                         //@ turn
    bool fits = true;
    for (int i = 1; i < n && fits; i++) fits = wheels[i - 1] <= wheels[i];       //@ turn
    if (fits) count++;                                       //@ count
  }
  return count % 1000000007;                                 //@ end
}
`,
      },
    },
    {
      id: 'type-them-all',
      name: 'Type only the numbers that work',
      time: 'O(n · c)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of digits of `last` and c the count itself: 293,929 numbers for 12 digits, 2 billion for 40. That is far fewer than 10ⁿ and still too many.',
      idea: [
        'Do what the arm does. It stands over a key, at first over the 0, and presses this key or one further to the right. Then it does the same for the next place. So no number is made that has to be thrown away.',
        'One more rule keeps it below `last`. As long as all digits were equal to those of `last`, the next one may not be larger than the digit of `last` at this place. Once a smaller key was pressed, all keys are allowed.',
      ],
      right: 'Each way of pressing keys makes another row of digits, and every row that never falls is made by pressing exactly its digits. A number is smaller than `last` if it is smaller at the first place where the two differ, and that is the place where the limit ends. At the end 000 is taken away, which is no number of the task.',
      use: 'When you need the numbers themselves and not only how many there are.',
      views: { number: NUMBER, keys: KEYS, counts: { type: 'row', label: 'numbers typed, by first key', index: false } },
      *steps({ last }) {
        const n = last.length, goal = digitsOf(last), ways = waysOf(n), counts = Array(10).fill('')
        const show = (at, say, typed, arm, tone) => ({ at, say, vars: {}, number: { cells: [...typed, ...Array(n - typed.length).fill('')], tone: { good: range(0, typed.length) } }, keys: keys(arm, tone), counts: { cells: [...counts] } })
        yield show('press', `The arm waits over the 0. ${last} begins with ${goal[0]}, so for the first place the keys 0 to ${goal[0]} are allowed.`, [], 0, { pair: range(0, goal[0] + 1) })
        if (n > 1) yield show('press', `It presses the 1. Now only the keys from 1 on are in reach${goal[0] > 1 ? `, and 1 is smaller than the ${goal[0]} of ${last}, so all of them are allowed.` : '.'}`, [1], 1, { pair: range(1, goal[0] > 1 ? 10 : goal[1] + 1), gone: [0] })
        // rows of digits that begin with these and stay below last or equal to it
        const upTo = (place, arm) => (place === n ? 1 : add(range(arm, goal[place]).map((key) => ways[n - 1 - place][key])) + (goal[place] >= arm ? upTo(place + 1, goal[place]) : 0))
        for (const key of range(0, goal[0] + 1)) {
          const all = key < goal[0] ? ways[n - 1][key] : upTo(1, key)
          counts[key] = all
          const one = [key, ...goal.slice(1).map((d, i) => (key < goal[0] ? 9 : range(1, i + 2).every((j) => goal[j - 1] <= goal[j]) ? d : 9))]
          const example = key < goal[0] || fits(goal) ? one : [key]
          yield show(n > 1 ? ['press', 'typed'] : ['press', 'typed'], `First key ${key}: ${all ? many(all, 'number') : 'nothing fits below the limit'}${!all ? '' : key === 0 && n > 1 ? `, from ${'0'.repeat(n)} on. These are the shorter ones` : example.length === n && n > 1 ? `, the last one is ${example.join('')}` : ''}.`, example, example.at(-1), { good: [key] })
        }
        const count = add(counts.filter((c) => c !== '')) - 1
        yield { at: 'end', say: `${counts.filter((c) => c !== '').join(' + ')} = ${count + 1}. Take away the ${'0'.repeat(n)}, and ${many(count, 'number')} ${count === 1 ? 'is' : 'are'} left.`, vars: {}, counts: { cells: [...counts], tone: { good: range(0, goal[0] + 1) } } }
        return count
      },
      code: {
        python: `
def count_typable(last):
    def press(place, arm, limited):
        if place == len(last):
            return 1                                         #@ typed
        most = int(last[place]) if limited else 9
        count = 0
        for key in range(arm, most + 1):
            count += press(place + 1, key, limited and key == most)   #@ press
        return count

    return (press(0, 0, True) - 1) % 1_000_000_007           #@ end
`,
        js: `
function countTypable(last) {
  function press(place, arm, limited) {
    if (place === last.length) return 1;                     //@ typed
    const most = limited ? Number(last[place]) : 9;
    let count = 0;
    for (let key = arm; key <= most; key++) {
      count += press(place + 1, key, limited && key === most);        //@ press
    }
    return count;
  }

  return (press(0, 0, true) - 1) % 1000000007;               //@ end
}
`,
        java: `
class Solution {
  static int countTypable(String last) {
    return (int) ((press(last, 0, 0, true) - 1) % 1000000007);        //@ end
  }

  static long press(String last, int place, int arm, boolean limited) {
    if (place == last.length()) return 1;                    //@ typed
    int most = limited ? last.charAt(place) - '0' : 9;
    long count = 0;
    for (int key = arm; key <= most; key++) {
      count += press(last, place + 1, key, limited && key == most);   //@ press
    }
    return count;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long press(const string& last, size_t place, int arm, bool limited) {
  if (place == last.size()) return 1;                        //@ typed
  int most = limited ? last[place] - '0' : 9;
  long long count = 0;
  for (int key = arm; key <= most; key++) {
    count += press(last, place + 1, key, limited && key == most);     //@ press
  }
  return count;
}

int countTypable(const string& last) {
  return (press(last, 0, 0, true) - 1) % 1000000007;         //@ end
}
`,
      },
    },
    {
      id: 'ten-numbers-for-each-place',
      name: 'Keep ten counts for each place',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of digits of `last`. The table has 10 cells for each place and every cell is one addition. 100,000 digits are a million additions, and the walk along `last` is as short.',
      idea: [
        'How many ways there are to go on depends only on two things: the key under the arm, and how many digits are still to be typed. After 1 and 4 it is the same as after 3 and 4. So count each of these cases once and keep it in a table.',
        'Each cell comes from two others. With the arm over 6 and two digits to go, either it presses the 6, then one digit is left. Or it never uses the 6 and may as well stand over the 7.',
        'Then walk along `last`. At each place the arm could press a smaller key than `last` has there, and then all the rest is free: read these cells and add them. After that it follows `last` by one digit. If that means going back, the walk is over.',
      ],
      right: 'Each number below `last` leaves it at exactly one place, by a smaller digit, and it is counted there and nowhere else. Up to this place both are equal, so the arm stands over the last digit of `last` that was typed. The cells are right because pressing the key under the arm and passing it by are all there is to do, and never both. 000 is among the numbers and `last` itself is not, so if the arm gets through to the end, the two cancel out.',
      use: 'Always when the rule about digits only looks at the digit before. The table has one column for each digit, and it serves as many questions as you like.',
      views: { number: NUMBER, keys: KEYS, ways: { type: 'grid', label: 'ways to go on, top row: no digit left' } },
      *steps({ last }) {
        const n = last.length, goal = digitsOf(last), full = waysOf(n), ways = full.map(() => Array(10).fill(''))
        const show = (at, say, typed, board, tone = {}, vars = {}, looks = {}, arrows = []) => ({ at, say, vars, number: { cells: [...typed, ...Array(n - typed.length).fill('')], tone: looks }, keys: board, ways: { rows: ways.map((x) => [...x]), top: range(0, 10), tone, arrows } })
        ways[0] = full[0]
        yield show('none', 'Nothing left to type: that is 1 way, wherever the arm stands.', [], keys(0), { good: range(0, 10).map((key) => [0, key]) })
        for (const k of range(1, n)) {
          ways[k][9] = 1
          const key = k === 1 ? 7 : 6
          for (const x of range(key, 9)) ways[k][x] = full[k][x]
          yield show('cell', `${many(k, 'digit')} left, arm over ${key}. Press the ${key}: ${many(full[k - 1][key], 'way')} to go on. Or pass it by, as if over ${key + 1}: ${full[k][key + 1]}. Together ${full[k][key]}.`, [], keys(key, { now: [key], pair: range(key + 1, 10), gone: range(0, key) }), { now: [[k, key]], pair: [[k - 1, key], [k, key + 1]] }, {}, {}, [[[k - 1, key], [k, key]], [[k, key + 1], [k, key]]])
          ways[k] = full[k]
          yield show('cell', k === 1 ? 'The other cells of this row are made the same way, from right to left.' : `With ${k} digits left the other cells follow in the same way.`, [], keys(0), { good: range(0, key).map((x) => [k, x]) })
        }
        let count = 0, arm = 0
        for (const [place, limit] of goal.entries()) {
          const left = n - 1 - place, smaller = range(arm, limit), got = smaller.map((key) => full[left][key]), typed = goal.slice(0, place), sum = add(got)
          count += sum
          const so = place ? `${typed.join('')} is typed. ` : ''
          yield show(smaller.length ? 'smaller' : limit < arm ? 'smaller' : [], smaller.length ? `${so}The next digit of ${last} is ${limit}. With ${some(smaller)} the rest is free: ${got.length > 1 ? `${got.join(' + ')} = ${sum}` : many(sum, 'number')}.` : `${so}The next digit of ${last} is ${limit}, and no key from ${arm} on is smaller. Nothing to add here.`, typed, keys(arm, { good: smaller, gone: range(0, arm) }), { good: smaller.map((key) => [left, key]) }, { count }, { kept: range(0, place) })
          if (limit < arm) {
            yield show('back', `The ${limit} lies to the left of the arm, so nothing that begins like ${last} can be typed any more. Take away the ${'0'.repeat(n)}: ${count - 1}.`, typed, keys(arm, { bad: [limit], gone: range(0, arm).filter((x) => x !== limit) }), {}, {}, { kept: range(0, place) })
            return count - 1
          }
          arm = limit
        }
        yield show('last', `The arm can type ${last} too. That is one more, and the ${'0'.repeat(n)} is one less, so it stays at ${count}.`, goal, keys(arm), {}, { count }, { good: range(0, n) })
        return count
      },
      code: {
        python: `
def count_typable(last):
    mod, n = 1_000_000_007, len(last)
    ways = [[1] * 10]                                        #@ none
    for k in range(1, n):
        above, row = ways[-1], [1] * 10
        for key in range(8, -1, -1):
            row[key] = (row[key + 1] + above[key]) % mod     #@ cell
        ways.append(row)
    count = arm = 0
    for place, digit in enumerate(last):
        limit, free = int(digit), ways[n - 1 - place]
        for key in range(arm, limit):                        #@ smaller
            count += free[key]                               #@ smaller
        if limit < arm:
            return (count - 1) % mod                         #@ back
        arm = limit
    return count % mod                                       #@ last
`,
        js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];       //@ none
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) {
      row[key] = (row[key + 1] + above[key]) % MOD;          //@ cell
    }
    ways.push(row);
  }
  let count = 0, arm = 0;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = arm; key < limit; key++) {                //@ smaller
      count = (count + free[key]) % MOD;                     //@ smaller
    }
    if (limit < arm) return (count + MOD - 1) % MOD;         //@ back
    arm = limit;
  }
  return count;                                              //@ last
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int countTypable(String last) {
    final int mod = 1000000007, n = last.length();
    int[][] ways = new int[n][10];
    Arrays.fill(ways[0], 1);                                 //@ none
    for (int k = 1; k < n; k++) {
      ways[k][9] = 1;
      for (int key = 8; key >= 0; key--) {
        ways[k][key] = (ways[k][key + 1] + ways[k - 1][key]) % mod;   //@ cell
      }
    }
    long count = 0;
    int arm = 0;
    for (int place = 0; place < n; place++) {
      int limit = last.charAt(place) - '0';
      for (int key = arm; key < limit; key++) {              //@ smaller
        count += ways[n - 1 - place][key];                   //@ smaller
      }
      if (limit < arm) return (int) ((count + mod - 1) % mod);        //@ back
      arm = limit;
    }
    return (int) (count % mod);                              //@ last
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

int countTypable(const string& last) {
  const int mod = 1000000007, n = last.size();
  vector<array<int, 10>> ways(n);
  ways[0].fill(1);                                           //@ none
  for (int k = 1; k < n; k++) {
    ways[k][9] = 1;
    for (int key = 8; key >= 0; key--) {
      ways[k][key] = (ways[k][key + 1] + ways[k - 1][key]) % mod;     //@ cell
    }
  }
  long long count = 0;
  int arm = 0;
  for (int place = 0; place < n; place++) {
    int limit = last[place] - '0';
    for (int key = arm; key < limit; key++) {                //@ smaller
      count += ways[n - 1 - place][key];                     //@ smaller
    }
    if (limit < arm) return (count + mod - 1) % mod;         //@ back
    arm = limit;
  }
  return count % mod;                                        //@ last
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Wants every digit to be larger',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length;
  let any = new Array(11).fill(1), limited = new Array(11).fill(1);
  for (let place = n - 1; place >= 0; place--) {
    const limit = Number(last[place]), a = new Array(11).fill(0), b = new Array(11).fill(0);
    for (let low = 10; low >= 0; low--) {
      for (let key = low; key <= 9; key++) {
        const next = key === 0 ? 0 : key + 1;
        a[low] = (a[low] + any[next]) % MOD;
        if (key < limit) b[low] = (b[low] + any[next]) % MOD;
        if (key === limit) b[low] = (b[low] + limited[next]) % MOD;
      }
    }
    any = a;
    limited = b;
  }
  return (limited[0] + MOD - 1) % MOD;
}
`,
    },
    {
      name: 'Leaves out the last number itself',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) row[key] = (row[key + 1] + above[key]) % MOD;
    ways.push(row);
  }
  let count = 0, arm = 0;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = arm; key < limit; key++) count = (count + free[key]) % MOD;
    if (limit < arm) break;
    arm = limit;
  }
  return (count + MOD - 1) % MOD;
}
`,
    },
    {
      name: 'Goes on after the digits have fallen',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) row[key] = (row[key + 1] + above[key]) % MOD;
    ways.push(row);
  }
  let count = 0, arm = 0;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = arm; key < limit; key++) count = (count + free[key]) % MOD;
    arm = limit;
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the shorter numbers',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) row[key] = (row[key + 1] + above[key]) % MOD;
    ways.push(row);
  }
  let count = 0, arm = 1;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = arm; key < limit; key++) count = (count + free[key]) % MOD;
    if (limit < arm) return count;
    arm = limit;
  }
  return (count + 1) % MOD;
}
`,
    },
    {
      name: 'Lets the arm go back to the 0',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) row[key] = (row[key + 1] + above[key]) % MOD;
    ways.push(row);
  }
  let count = 0, arm = 0;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = 0; key < limit; key++) count = (count + free[key]) % MOD;
    if (limit < arm) return (count + MOD - 1) % MOD;
    arm = limit;
  }
  return count;
}
`,
    },
    {
      name: 'Forgets the 0 when the walk ends early',
      js: `
function countTypable(last) {
  const MOD = 1000000007, n = last.length, ways = [new Array(10).fill(1)];
  for (let k = 1; k < n; k++) {
    const above = ways[k - 1], row = new Array(10).fill(1);
    for (let key = 8; key >= 0; key--) row[key] = (row[key + 1] + above[key]) % MOD;
    ways.push(row);
  }
  let count = 0, arm = 0;
  for (let place = 0; place < n; place++) {
    const limit = Number(last[place]), free = ways[n - 1 - place];
    for (let key = arm; key < limit; key++) count = (count + free[key]) % MOD;
    if (limit < arm) return count;
    arm = limit;
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading “never fall” as “always rise”', text: 'The arm may press the same key again, so 44 and 1557 are fine. In the table that is the cell straight above: after pressing the key the arm still stands over it.', wrong: 'Wants every digit to be larger', shows: { last: '12' } },
    { title: 'Walking on after a fall', text: 'In 5293 the 2 comes after the 5. Numbers that begin with 52 cannot be typed, so nothing behind it may be added, and the last number itself does not count either.', wrong: 'Goes on after the digits have fallen', shows: { last: '31' } },
    { title: 'Forgetting that 000 was counted', text: 'The walk counts 000 as one of the numbers that can be typed. If it gets to the end, `last` itself makes up for that. If it stops at a fall, nothing does, and 1 has to be taken off.', wrong: 'Forgets the 0 when the walk ends early', shows: { last: '30' } },
    { title: 'Counting only numbers of full length', text: 'Numbers with fewer digits count as well. If you begin with the key 1 at the first place, they are all missing. Begin with 0: here zeros in front break no rule.', wrong: 'Forgets the shorter numbers', shows: { last: '21' } },
    { title: 'Losing the place of the arm', text: 'At each place the smaller keys begin at the arm and not at 0. Behind 23 the keys 0, 1 and 2 are out of reach.', wrong: 'Lets the arm go back to the 0', shows: { last: '23' } },
  ],
  questions: [
    { q: 'Is there a formula for all numbers with up to n digits?', a: 'Yes. A row of n digits that never falls is known as soon as you know how often each of the ten digits occurs. That is sharing n places among 10 digits: n + 9 over 9 ways, and one less because 000 does not count. For n = 3 that is 220 - 1 = 219.' },
    { q: 'Why are zeros in front harmless here and not in other questions?', a: 'A 0 is never larger than what follows, so it cannot break this rule. If all digits had to be different, or no two neighbours equal, 007 would fail although 7 is fine. Then the shorter numbers have to be counted on their own.' },
    { q: 'How do I count the numbers between a and b?', a: 'Count up to b, count up to a - 1, and take the difference. With remainders add 1,000,000,007 before you take the remainder again, for the difference may be below 0.' },
    { q: 'What changes if the digits must never rise?', a: 'Then zeros in front do harm, because 007 rises. Count each length on its own with a first digit from 1 to 9, and let the arm move to the left in the table.' },
  ],
  related: ['count-numbers-without-equal-neighbours', 'numbers-with-all-digits-different', 'numbers-with-a-given-digit-sum', 'share-things-among-people'],
}
