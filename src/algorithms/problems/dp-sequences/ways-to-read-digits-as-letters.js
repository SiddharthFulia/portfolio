const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const letter = (piece) => 'abcdefghijklmnopqrstuvwxyz'[piece - 1]
// The pieces a text can begin with: one digit, two digits, both or none
const pieces = (rest) => [1, 2].map((n) => rest.slice(0, n)).filter((p, i) => p.length === i + 1 && p[0] !== '0' && +p <= 26)
const readings = (rest) => (rest ? pieces(rest).flatMap((p) => readings(rest.slice(p.length)).map((w) => letter(p) + w)) : [''])
// All calls as a tree: each node is the piece that was read last, `rest` is what is left behind it
const callsFor = (digits) => {
  const cells = [], rest = [], kids = []
  const add = (piece, left) => {
    const id = cells.push(piece) - 1
    rest[id] = left
    kids[id] = []
    kids[id] = pieces(left).map((p) => add(p, left.slice(p.length)))
    return id
  }
  add('all', digits)
  return { cells, rest, kids }
}

export default {
  rank: 333,
  title: 'Ways to read digits as letters',
  also: ['decode ways', 'count decodings', 'number of ways to decode a string'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'counting', 'remainders'],
  topics: [],
  about: 'A word was sent as numbers, 1 for a up to 26 for z, without any gaps. In how many ways can the digits be read?',

  task: [
    'A radio operator sends a word by saying the number of each letter: 1 for a, 2 for b, and so on up to 26 for z. The gaps between the numbers got lost, and only a row of `digits` is left.',
    'Return in how many ways it can be cut into numbers from 1 to 26. Every digit has to be used, and a number never begins with a 0, so 05 is not a 5. The count can get huge, so return its remainder after dividing by 1,000,000,007. If there is no way at all, that is 0.',
  ],
  call: {
    name: 'waysToRead',
    takes: { digits: { type: 'string', label: 'Digits', least: 1, upTo: 100000, most: 7, letters: '0-9', lettersSay: 'only the digits 0 to 9' } },
    gives: 'int',
  },
  examples: [
    { in: { digits: '212105' }, out: 3, why: '2 1 2 10 5, 21 2 10 5 and 2 12 10 5, that is babje, ubje and blje. The 0 fits only behind the 1.' },
    { in: { digits: '27' }, out: 1, why: 'Only 2 and 7, that is bg. There is no letter with the number 27.' },
    { in: { digits: '306' }, out: 0, why: 'The 0 would have to be the end of 30, and 30 is too large.' },
    { in: { digits: '1111' }, out: 5, why: 'aaaa, kaa, aka, aak and kk.' },
  ],
  limits: [
    { is: '1 to 100,000 digits', so: 'Following every way one by one is hopeless: 100 times the digit 1 can already be read in more than 10²⁰ ways.' },
    { is: 'The count is given as a remainder', so: 'The full number can have over 20,000 digits. Take the remainder after every addition.', met: ({ digits }) => digits.length > 1000 },
  ],
  hints: [
    'What can the last letter have been? There are only two possibilities, and sometimes just one or none.',
    'If the last letter took one digit, how many ways are there for the digits before it? And if it took two?',
    'So the count for the first k digits is made of the counts for k - 1 and for k - 2 digits. When does each of the two count, and when not?',
  ],
  asks: {
    views: { digits: { type: 'row', label: 'digits', index: false } },
    *steps({ digits }) {
      const draw = (say, tone = {}) => ({ say, digits: { cells: digits, tone } })
      yield draw('Six digits. The letters were a = 1, b = 2 up to z = 26, but nobody knows where one number ends and the next begins.')
      yield draw('One way to read them: 2, 1, 2, 10, 5. That is babje. It does not have to be a real word.', { good: [0, 2, 5], pair: [1, 3, 4] })
      yield draw('Another way: 21, 2, 10, 5. That is ubje.', { good: [0, 1, 3, 4], pair: [2, 5] })
      yield draw('A 0 on its own is no letter. It can only be the end of a 10 or a 20.', { bad: [4] })
      yield draw('05 is not allowed either. No number begins with a 0.', { bad: [4, 5] })
      yield draw('With 2, 12, 10, 5 there are 3 ways. Return 3, the number of ways, and not the words.', { good: [0, 3, 4], pair: [1, 2, 5] })
    },
  },
  cases: [
    { name: 'One digit', in: { digits: '7' } },
    { name: 'Only a zero', in: { digits: '0' } },
    { name: 'A zero in front', in: { digits: '012' } },
    { name: 'Exactly 26', in: { digits: '26' } },
    { name: 'Two zeros in a row', in: { digits: '1200' } },
    { name: 'Tens and twenties', in: { digits: '102010' } },
    { name: 'A pair with a zero in the middle', in: { digits: '1012' } },
    { name: 'Nothing can be joined', in: { digits: '98765' } },
    { name: 'Larger and smaller than 26', in: { digits: '2526272' } },
    { name: 'Twenty times the same', in: { digits: '11111111111111111111' } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    if (!n) return { digits: r.word(r.int(1, 7), '1112225670') }
    let digits = ''
    while (digits.length < n) digits += r.pick(['1', '2', '1', '2', '6', '9', '10', '20'])
    return { digits: digits.slice(0, n - 1) + '1' }
  },
  worst: (n) => ({ digits: '1'.repeat(n) }),

  approaches: [
    {
      id: 'try-both-readings',
      name: 'Try one digit and two digits',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Where one and two digits are both possible, the work splits. For 40 times the digit 1 that is more than 400 million calls. The space is for the calls that wait.',
      idea: [
        'Read the first letter. It takes one digit or two, and then the same question comes again for the digits that are left.',
        'Add up both counts. If everything is read, one way has been found. If the rest begins with a 0, this way leads nowhere and counts 0.',
      ],
      right: 'Every way of reading begins either with a number of one digit or with one of two digits, never with both. So nothing is counted twice and nothing is left out. What follows can be any way of reading the rest.',
      use: 'To understand the question, and for up to about 30 digits. Look in the tree for a rest that is counted more than once.',
      views: { digits: { type: 'row', label: 'digits', index: false }, calls: { type: 'tree', label: 'number read last, with the ways for the rest' } },
      *steps({ digits }) {
        const n = digits.length, { cells, rest, kids } = callsFor(digits), shown = cells.map(() => ''), notes = {}, waiting = [], done = [], seen = new Map()
        const draw = (at, say, id, tone = {}, look = {}) => { const k = n - rest[id].length; return { at, say, vars: { k, rest: rest[id] || 'none' }, digits: { cells: digits, tone: { gone: range(0, k), ...look } }, calls: { cells: shown, kids, notes, tone: { kept: done, pair: waiting, ...tone } } } }
        function* count(id) {
          const left = rest[id], k = n - left.length, times = (seen.get(left) ?? 0) + 1, can = pieces(left)
          shown[id] = cells[id]
          seen.set(left, times)
          if (!can.length) {
            notes[id] = left ? 0 : 1
            yield draw(left ? 'zero' : 'done', left ? `What is left begins with a 0, and no number does. This way leads nowhere: 0.` : 'All digits are read. That is 1 finished way.', id, { [left ? 'bad' : 'good']: [id] }, left ? { bad: [k] } : {})
            done.push(id)
            return notes[id]
          }
          const both = can.length > 1
          yield draw(both ? ['one', 'two'] : 'one', `${id ? `${left} is left.` : `In how many ways can ${left} be read?`}${times > 1 ? ' That was counted before, but nobody wrote it down.' : ''} It can begin with ${both ? `${can[0]} (${letter(can[0])}) or with ${can[1]} (${letter(can[1])}). Try both` : `${can[0]} (${letter(can[0])}) only`}.`, id, { [times > 1 ? 'bad' : 'now']: [id] }, { now: range(k, k + can.at(-1).length) })
          waiting.push(id)
          let sum = 0
          for (const j of kids[id]) sum += yield* count(j)
          waiting.pop()
          notes[id] = sum
          if (both) yield draw('add', `${left} can be read in ${notes[kids[id][0]]} + ${notes[kids[id][1]]} = ${ways(sum)}: ${notes[kids[id][0]]} beginning with ${can[0]} and ${notes[kids[id][1]]} with ${can[1]}.`, id, { good: [id], now: kids[id] }, { now: range(k, n) })
          done.push(id)
          return sum
        }
        const total = yield* count(0), most = [...seen].filter(([left]) => pieces(left).length > 1).sort((a, b) => b[1] - a[1])[0]
        yield draw('end', `The answer is ${total}, after ${cells.length} calls.${most?.[1] > 1 ? ` The rest ${most[0]} was counted ${most[1] === 2 ? 'twice' : `${most[1]} times`}.` : ''}`, 0, { good: [0] })
        return total
      },
      code: {
        python: `
def ways_to_read(digits):
    def ways(k):
        if k == len(digits):
            return 1                                     #@ done
        if digits[k] == "0":
            return 0                                     #@ zero
        count = ways(k + 1)                              #@ one
        if k + 1 < len(digits) and int(digits[k:k + 2]) <= 26:   #@ two
            count += ways(k + 2)                         #@ two
        return count % 1_000_000_007                     #@ add

    return ways(0)                                       #@ end
`,
        js: `
function waysToRead(digits) {
  function ways(k) {
    if (k === digits.length) return 1;                   //@ done
    if (digits[k] === '0') return 0;                     //@ zero
    let count = ways(k + 1);                             //@ one
    if (k + 1 < digits.length && Number(digits.slice(k, k + 2)) <= 26) {   //@ two
      count += ways(k + 2);                              //@ two
    }
    return count % 1000000007;                           //@ add
  }
  return ways(0);                                        //@ end
}
`,
        java: `
class Solution {
  static int waysToRead(String digits) {
    return ways(digits, 0);                              //@ end
  }

  static int ways(String digits, int k) {
    if (k == digits.length()) return 1;                  //@ done
    if (digits.charAt(k) == '0') return 0;               //@ zero
    int count = ways(digits, k + 1);                     //@ one
    if (k + 1 < digits.length() && Integer.parseInt(digits.substring(k, k + 2)) <= 26) {   //@ two
      count += ways(digits, k + 2);                      //@ two
    }
    return count % 1000000007;                           //@ add
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int ways(const string& digits, size_t k) {
  if (k == digits.size()) return 1;                      //@ done
  if (digits[k] == '0') return 0;                        //@ zero
  int count = ways(digits, k + 1);                       //@ one
  if (k + 1 < digits.size() && stoi(digits.substr(k, 2)) <= 26) {   //@ two
    count += ways(digits, k + 2);                        //@ two
  }
  return count % 1000000007;                             //@ add
}

int waysToRead(const string& digits) {
  return ways(digits, 0);                                //@ end
}
`,
      },
    },
    {
      id: 'table-of-beginnings',
      name: 'A table: the first k digits',
      time: 'O(n)', space: 'O(n)',
      cost: 'At most one addition for each digit. The table has one entry more than there are digits.',
      idea: [
        'The recursion asks about the same rest again and again, although there are only as many different ones as digits. So count each beginning once: `ways[k]` is the number of ways to read the first `k` digits.',
        'What can the last letter of these k digits be? If the last digit is not a 0, it can stand alone, and `ways[k - 1]` ways lead there. If the last two digits make a number from 10 to 26, they can be one letter, and `ways[k - 2]` ways lead there. Add what is possible.',
      ],
      right: 'The ways for k digits fall into two groups, by the length of their last number. In each group the digits before it can be read in any allowed way, and these are counted in an earlier entry. The groups have nothing in common, so adding is right. `ways[0]` is 1, because there is exactly one way to read nothing: to have no letter at all.',
      use: 'When you want to see how the count comes about, or need the counts for all beginnings.',
      views: { digits: { type: 'row', label: 'digits, each above its own entry', index: false }, ways: { type: 'row', label: 'ways: how to read the first k digits' } },
      *steps({ digits }) {
        const n = digits.length, list = [1]
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, digits: { cells: digits, shift: 1, tone }, ways: { cells: list, tone: look } })
        yield draw('begin', 'One entry says in how many ways the first k digits can be read. No digits: 1 way, to read nothing. So ways[0] is 1.', { k: 0 }, {}, { good: [0] })
        for (let k = 1; k <= n; k++) {
          const one = digits[k - 1], two = k > 1 ? digits.slice(k - 2, k) : '', alone = one !== '0', pair = two[0] > '0' && +two <= 26
          list.push(((alone ? list[k - 1] : 0) + (pair ? list[k - 2] : 0)) % 1000000007)
          const first = alone ? `The last letter can be ${letter(one)} (${one}), with ${ways(list[k - 1])} before it.` : 'A 0 alone is no letter.'
          const second = !two ? '' : pair ? ` ${alone ? 'Or' : 'But'} it can be ${letter(two)} (${two}), with ${ways(list[k - 2])} before it.` : two[0] === '0' ? ` ${two} is none, it begins with a 0.` : ` ${two} is none, it is too large.`
          yield draw([alone && 'one', pair && 'two', 'write'].filter(Boolean), `${k === 1 ? 'The first digit' : `The first ${k} digits`}. ${first}${second} ${alone && pair ? `${list[k - 1]} + ${list[k - 2]} = ${list[k]}.` : `So ways[${k}] is ${list[k]}.`}`, { k, 'ways[k]': list[k] }, { gone: range(0, k - (two ? 2 : 1)), ...(pair && { pair: [k - 2] }), ...(two && !pair && { bad: [k - 2] }), [alone || pair ? 'now' : 'bad']: [k - 1] }, { pair: [...(alone ? [k - 1] : []), ...(pair ? [k - 2] : [])], [list[k] ? 'good' : 'bad']: [k] })
        }
        const all = readings(digits)
        yield draw('end', `All ${n === 1 ? 'is' : `${n} digits are`} read: ${ways(list[n])}.${all.length && all.length < 6 ? ` ${all.length > 1 ? 'They are' : 'It is'} ${spoken(all)}.` : ''}`, { k: n }, {}, { [list[n] ? 'good' : 'bad']: [n] })
        return list[n]
      },
      code: {
        python: `
def ways_to_read(digits):
    ways = [1]                                           #@ begin
    for k in range(1, len(digits) + 1):
        count = 0
        if digits[k - 1] != "0":                         #@ one
            count += ways[k - 1]                         #@ one
        if k > 1 and 10 <= int(digits[k - 2:k]) <= 26:   #@ two
            count += ways[k - 2]                         #@ two
        ways.append(count % 1_000_000_007)               #@ write
    return ways[-1]                                      #@ end
`,
        js: `
function waysToRead(digits) {
  const ways = [1];                                      //@ begin
  for (let k = 1; k <= digits.length; k++) {
    let count = 0;
    if (digits[k - 1] !== '0') count += ways[k - 1];     //@ one
    const pair = k > 1 ? Number(digits[k - 2] + digits[k - 1]) : 0;
    if (pair >= 10 && pair <= 26) count += ways[k - 2];  //@ two
    ways.push(count % 1000000007);                       //@ write
  }
  return ways[digits.length];                            //@ end
}
`,
        java: `
class Solution {
  static int waysToRead(String digits) {
    int n = digits.length();
    int[] ways = new int[n + 1];
    ways[0] = 1;                                         //@ begin
    for (int k = 1; k <= n; k++) {
      int one = digits.charAt(k - 1) - '0';
      int pair = k > 1 ? 10 * (digits.charAt(k - 2) - '0') + one : 0;
      int count = 0;
      if (one != 0) count += ways[k - 1];                //@ one
      if (pair >= 10 && pair <= 26) count += ways[k - 2];   //@ two
      ways[k] = count % 1000000007;                      //@ write
    }
    return ways[n];                                      //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int waysToRead(const string& digits) {
  int n = digits.size();
  vector<int> ways(n + 1, 0);
  ways[0] = 1;                                           //@ begin
  for (int k = 1; k <= n; k++) {
    int one = digits[k - 1] - '0';
    int pair = k > 1 ? 10 * (digits[k - 2] - '0') + one : 0;
    int count = 0;
    if (one != 0) count += ways[k - 1];                  //@ one
    if (pair >= 10 && pair <= 26) count += ways[k - 2];  //@ two
    ways[k] = count % 1000000007;                        //@ write
  }
  return ways[n];                                        //@ end
}
`,
      },
    },
    {
      id: 'only-the-last-two-counts',
      name: 'Keep only the last two counts',
      time: 'O(n)', space: 'O(1)',
      cost: 'The same additions as with the table, but only two numbers are kept.',
      idea: [
        'A new entry is made of the last two entries and never looks further back. So carry just these along: `here` is the count up to the last digit, `before` the count up to the one before it.',
        'For each digit work out the next count from the two, then move both on by one place. A 0 cuts off one of the two ways, a pair above 26 the other one.',
      ],
      right: 'It is the same calculation as in the table. An entry that lies three places back can never be asked for again, because no letter has three digits. So throwing it away loses nothing. The old value of `here` has to be saved before it is overwritten, since it is the `before` of the next round.',
      use: 'The usual answer when only the count is wanted.',
      views: { digits: { type: 'row', label: 'digits', index: false }, counts: { type: 'row', label: 'ways to read up to here, only two are kept', index: false } },
      *steps({ digits }) {
        const n = digits.length, list = [1]
        let before = 0, here = 1
        const draw = (at, say, tone = {}, look = {}, k = list.length - 1) => ({ at, say, vars: { before, here }, digits: { cells: digits, shift: 1, tone }, counts: { cells: list, at: k ? { before: k - 1, here: k } : { here: 0 }, tone: { gone: range(0, k - 1), ...look } } })
        yield draw('begin', 'Before the first digit there is one way: nothing is read yet. So `here` begins with 1, and there is nothing `before`.', {}, { good: [0] })
        for (let k = 1; k <= n; k++) {
          const one = digits[k - 1], two = k > 1 ? digits.slice(k - 2, k) : '', alone = one !== '0', pair = two[0] > '0' && +two <= 26, a = here, b = before
          before = a
          here = ((alone ? a : 0) + (pair ? b : 0)) % 1000000007
          list.push(here)
          yield draw(pair ? ['one', 'two', 'add', 'move'] : ['one', 'two', 'move'], `${alone ? `${one} can stand alone, so ${a} count${a === 1 ? 's' : ''}` : `A 0 cannot stand alone, so ${a} does not count`}. ${!two ? 'There is no digit before it' : pair ? `${two} is a letter as well, so ${b} count${b === 1 ? 's' : ''} too` : `${two} is no letter`}. \`here\` is ${here} now.`, { gone: range(0, k - (pair ? 2 : 1)), ...(pair && { pair: [k - 2] }), [alone || pair ? 'now' : 'bad']: [k - 1] }, { pair: [k - 1], [here ? 'good' : 'bad']: [k] })
        }
        yield draw('end', `That was the last digit. There ${here === 1 ? 'is' : 'are'} ${ways(here)}.`, {}, { [here ? 'good' : 'bad']: [n] })
        return here
      },
      code: {
        python: `
def ways_to_read(digits):
    before, here = 0, 1                                  #@ begin
    last = "0"
    for digit in digits:
        count = here if digit != "0" else 0              #@ one
        if last != "0" and int(last + digit) <= 26:      #@ two
            count += before                              #@ add
        before, here = here, count % 1_000_000_007       #@ move
        last = digit
    return here                                          #@ end
`,
        js: `
function waysToRead(digits) {
  let before = 0, here = 1;                              //@ begin
  for (let k = 0; k < digits.length; k++) {
    let count = digits[k] !== '0' ? here : 0;            //@ one
    const pair = k > 0 ? Number(digits[k - 1] + digits[k]) : 0;
    if (pair >= 10 && pair <= 26) count += before;       //@ two add
    before = here;                                       //@ move
    here = count % 1000000007;                           //@ move
  }
  return here;                                           //@ end
}
`,
        java: `
class Solution {
  static int waysToRead(String digits) {
    int before = 0, here = 1, last = 0;                  //@ begin
    for (int k = 0; k < digits.length(); k++) {
      int digit = digits.charAt(k) - '0', pair = 10 * last + digit;
      int count = digit != 0 ? here : 0;                 //@ one
      if (pair >= 10 && pair <= 26) count += before;     //@ two add
      before = here;                                     //@ move
      here = count % 1000000007;                         //@ move
      last = digit;
    }
    return here;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int waysToRead(const string& digits) {
  int before = 0, here = 1, last = 0;                    //@ begin
  for (char c : digits) {
    int digit = c - '0', pair = 10 * last + digit;
    int count = digit != 0 ? here : 0;                   //@ one
    if (pair >= 10 && pair <= 26) count += before;       //@ two add
    before = here;                                       //@ move
    here = count % 1000000007;                           //@ move
    last = digit;
  }
  return here;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a 0 stand alone',
      js: `
function waysToRead(digits) {
  let before = 0, here = 1;
  for (let k = 0; k < digits.length; k++) {
    const pair = k > 0 ? Number(digits[k - 1] + digits[k]) : 0;
    [before, here] = [here, (here + (pair >= 10 && pair <= 26 ? before : 0)) % 1000000007];
  }
  return here;
}
`,
    },
    {
      name: 'Reads pairs that begin with a 0',
      js: `
function waysToRead(digits) {
  let before = 0, here = 1;
  for (let k = 0; k < digits.length; k++) {
    const pair = k > 0 ? Number(digits[k - 1] + digits[k]) : 0;
    [before, here] = [here, ((digits[k] !== '0' ? here : 0) + (pair >= 1 && pair <= 26 ? before : 0)) % 1000000007];
  }
  return here;
}
`,
    },
    {
      name: 'Allows every pair that begins with 1 or 2',
      js: `
function waysToRead(digits) {
  let before = 0, here = 1;
  for (let k = 0; k < digits.length; k++) {
    const pair = k > 0 && '12'.includes(digits[k - 1]);
    [before, here] = [here, ((digits[k] !== '0' ? here : 0) + (pair ? before : 0)) % 1000000007];
  }
  return here;
}
`,
    },
    {
      name: 'Gives up as soon as there is a 0',
      js: `
function waysToRead(digits) {
  if (digits.includes('0')) return 0;
  let before = 0, here = 1;
  for (let k = 0; k < digits.length; k++) {
    const pair = k > 0 ? Number(digits[k - 1] + digits[k]) : 99;
    [before, here] = [here, (here + (pair <= 26 ? before : 0)) % 1000000007];
  }
  return here;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting a 0 as a digit like any other', text: 'No letter has the number 0. A 0 can only be the second digit of 10 or 20. If neither fits, the whole row has no reading, and everything behind it stays at 0.', wrong: 'Lets a 0 stand alone', shows: { digits: '10' } },
    { title: 'Turning 05 into a 5', text: 'As a number 05 is 5, so a test for “at most 26” lets it pass. Ask for at least 10 as well, or look whether the first digit is a 0.', wrong: 'Reads pairs that begin with a 0', shows: { digits: '105' } },
    { title: 'Forgetting that z is 26', text: '27, 28 and 29 begin with a 2 and are no letters all the same. It is not enough to look at the first digit.', wrong: 'Allows every pair that begins with 1 or 2', shows: { digits: '28' } },
    { title: 'Giving up at every 0', text: 'A 0 behind a 1 or a 2 is fine. It only takes away the choice there.', wrong: 'Gives up as soon as there is a 0', shows: { digits: '110' } },
    { title: 'Taking the remainder only at the end', text: 'After about 45 digits the count does not fit into 32 bits any more, after about 90 not even into 64. In JavaScript it gets inexact without a word. Take the remainder after each addition.' },
  ],
  questions: [
    { q: 'Why is there 1 way to read no digits, and not 0?', a: 'Because the first pair needs it. For 12 there are two ways: 1 and 2, or the pair. The pair comes on top of the count for no digits, and that has to add 1. With a 0 there, every reading that begins with a pair would be missing.' },
    { q: 'How does this differ from climbing stairs in steps of one or two?', a: 'The sum is the same: the last two counts together. But there both steps are always allowed. Here the digits decide each time whether one of them, both or none may be added.' },
    { q: 'How do I list the words themselves?', a: 'Work out the table first, then go from the back: take off the last letter, carry it along, and go on only where the count is not 0. Then no way ends in nothing. Mind that the list can get enormous.' },
    { q: 'May I take the remainder in between without changing the result?', a: 'Yes. The remainder of a sum depends only on the remainders of its parts. That holds for adding, subtracting and multiplying, but not for dividing or for asking which count is larger.' },
    { q: 'What if letters could have up to three digits?', a: 'Then a new count is made of the last three, and three numbers have to be carried along. In general you need as many old counts as the longest number has digits.' },
  ],
  related: ['ways-to-climb-the-stairs', 'can-a-text-be-cut-into-words'],
}
