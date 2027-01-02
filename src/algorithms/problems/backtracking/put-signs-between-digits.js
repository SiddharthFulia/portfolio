const some = (n, one) => `${n.toLocaleString('en-US')} ${one}${n === 1 ? '' : 's'}`
const show = (text) => text.replace(/\*/g, ' · ').replace(/\+/g, ' + ').replace(/-/g, ' − ')
const num = (x) => String(x).replace('-', '−')
const SIGN = { '+': '+', '-': '−', '*': '·', '': '' }

// The four choices at place i. before is finished, factor · number is the last product
const choices = (digits, i, { before, factor, number, text }) => {
  const digit = Number(digits[i]), term = factor * number
  return [['+', before + term, 1, digit], ['-', before + term, -1, digit], ['*', before, term, digit], ...(number ? [['', before, factor, number * 10 + digit]] : [])]
    .map(([sign, b, f, x]) => ({ sign, before: b, factor: f, number: x, text: text + sign + digit }))
}
const start = (digits) => ({ sign: '', before: 0, factor: 1, number: Number(digits[0]), text: digits[0] })
// How many finished rows hang below
const rowsBelow = (digits, i, state) => (i === digits.length ? 1 : choices(digits, i, state).reduce((sum, next) => sum + rowsBelow(digits, i + 1, next), 0))
const reach = (digits, i, { before, factor, number }) => {
  const term = factor * number
  if (i === digits.length) return [before + term, before + term]
  const rest = Number(digits.slice(i)), far = Math.max(Math.abs(factor), 1) * Number(number + digits.slice(i))
  return term < 0 ? [before - far, before + rest] : [before - rest, before + far]
}
const small = (list) => list.map((x) => show(x).replace(/ /g, ''))

// The choices so far as a tree that grows. A red circle is a branch nobody enters, its note says how much hangs there.
function sprout(root) {
  const cells = [root], kids = [[]], notes = {}
  const add = (under, text, note) => { const id = cells.push(text) - 1; kids.push([]); kids[under].push(id); if (note) notes[id] = `−${note}`; return id }
  // With more than nine ends only what hangs beside the way down stays open, or a phone is too narrow
  const draw = (way, tone) => {
    const shown = kids.filter((k) => !k.length).length > 9 ? kids.map((k, id) => (way.includes(id) ? k : [])) : kids, seen = new Set([0, ...shown.flat()])
    return { cells: [...cells], kids: shown.map((k) => [...k]), notes: { ...notes }, tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, ids.filter((id) => seen.has(id))])) }
  }
  return { add, draw }
}

export default {
  rank: 552,
  title: 'Put signs between digits',
  also: ['expression add operators', 'insert operators', 'make a hundred', 'lucky ticket'],
  level: 'hard',
  tags: ['backtracking', 'recursion', 'digit by digit', 'maths'],
  topics: ['stacks'],
  about: 'Put plus, minus, times or nothing between the digits on a ticket so that the result is a given number.',

  task: [
    'On the way to school, children play with the number on their bus ticket. Between two digits they may write a plus, a minus or a times sign, or nothing. Without a sign the digits stay together and form a longer number. The digits keep their order.',
    'The result has to be the `target` they have agreed on. As usual, times is worked out before plus and minus. A number of several digits may not begin with a 0.',
    'Return all rows that work, written with `+`, `-` and `*` and without spaces, in any order.',
  ],
  call: {
    name: 'ticketRows',
    takes: {
      digits: { type: 'string', label: 'Digits on the ticket', least: 1, upTo: 9, most: 4, letters: '0-9', lettersSay: 'only digits' },
      target: { type: 'int', label: 'Result to reach', min: -1000, max: 1000 },
    },
    gives: 'string[]',
  },
  examples: [
    { in: { digits: '358', target: 43 }, out: ['3+5*8', '35+8'], why: '5 · 8 is worked out first, so 3 + 5 · 8 is 3 + 40. And 3 and 5 without a sign between them are 35.' },
    { in: { digits: '207', target: 14 }, out: [], why: '2 · 07 would be 14, but no number may begin with a 0. The other rows give 13, 27, 140, 207 or something below 10.' },
    { in: { digits: '4163', target: -14 }, out: ['4*1-6*3', '4-1*6*3'], why: 'The minus belongs to the whole product behind it. Both rows are 4 − 18.' },

  ],
  limits: [
    { is: '1 to 9 digits', so: 'Nine digits have eight gaps with four choices each, 65,536 rows. All numbers stay below a billion, so an ordinary int is enough.' },
    { is: 'A target from −1,000 to 1,000', so: 'Most rows with long numbers lie far outside of it.', met: ({ target }) => Math.abs(target) === 1000 },
  ],
  hints: [
    'How many choices are there in each gap, and how many rows for three digits?',
    'You walk from left to right and keep the result so far. For 3 + 5 that is 8, and now comes · 8. What would you have to remember to get 43 and not 64?',
    'The first digits already make 9,000 and only a 2 and a 1 are left. Can the result still be 43? How far can the last digits move it at most?',
  ],
  asks: {
    views: { ticket: { type: 'row', label: 'ticket with signs', index: false }, found: { type: 'set', label: 'rows that work' } },
    *steps() {
      const draw = (say, cells, tone, found = []) => ({ say, ticket: { cells, tone }, found: { cells: found, tone: { good: found.slice(-1) } } })
      yield draw('The ticket says 358, and the children want to reach 43.', ['3', '', '5', '', '8'], {})
      yield draw('With two plus signs the result is 16. That is too small.', ['3', '+', '5', '+', '8'], { now: [1, 3] })
      yield draw('Without a sign 3 and 5 are one number: 35 + 8 = 43. This row works.', ['35', '+', '8'], { good: [0, 1, 2] }, ['35+8'])
      yield draw('Times comes before plus: 3 + 40 = 43. This works as well.', ['3', '+', '5', '·', '8'], { good: [0, 1, 2, 3, 4] }, ['35+8', '3+5·8'])
      yield draw('8 · 5 + 3 would be 43, too. But the digits have to stay in the order of the ticket.', ['8', '·', '5', '+', '3'], { bad: [0, 1, 2, 3, 4] }, ['35+8', '3+5·8'])
    },
  },
  hidden: [
    { name: 'One digit that is the target', in: { digits: '7', target: 7 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Everything joined', in: { digits: '512', target: 512 }, breaks: 'Code that never joins two digits.', catches: ['Never joins two digits'] },
    { name: 'Only zeros', in: { digits: '000', target: 0 }, breaks: 'Code that allows numbers that begin with 0.', catches: ['Allows numbers that begin with 0'] },
    { name: 'A product behind a minus', in: { digits: '926', target: -3 }, breaks: 'Code that works from left to right, whatever the sign.', catches: ['Works from left to right, whatever the sign', 'Loses the minus when a times follows'] },
    { name: 'A minus, a product and then a plus', in: { digits: '1239', target: 4 }, breaks: 'Code that loses the minus when a times follows.', catches: ['Works from left to right, whatever the sign', 'Loses the minus when a times follows'] },
    { name: 'A factor 0 wipes out a product', in: { digits: '2053', target: 3 }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'A zero in front of a digit', in: { digits: '3051', target: 8 }, breaks: 'Code that allows numbers that begin with 0.', catches: ['Allows numbers that begin with 0'] },
    { name: 'The largest target', in: { digits: '1000', target: 1000 }, breaks: 'Code that never joins two digits.', catches: ['Never joins two digits'] },
    { name: 'The smallest target', in: { digits: '11001', target: -1000 }, breaks: 'Code that never joins two digits.', catches: ['Never joins two digits'] },
    { name: 'All digits, target 100', in: { digits: '123456789', target: 100 }, breaks: 'Code that works from left to right, whatever the sign.', catches: ['Works from left to right, whatever the sign', 'Never joins two digits', 'Loses the minus when a times follows'] },
  ],
  same: 'any order',
  random: (r) => {
    const digits = r.word(r.int(1, 4), '1234567890123456789')
    let state = start(digits)
    for (let i = 1; i < digits.length; i++) state = r.pick(choices(digits, i, state))
    const value = state.before + state.factor * state.number
    return { digits, target: r.chance(0.8) && Math.abs(value) <= 1000 ? value : r.int(-20, 60) }
  },
  worst: (n) => ({ digits: '987654321'.repeat(Math.ceil(n / 9)).slice(0, n), target: 100 }),

  approaches: [
    {
      id: 'all-rows',
      name: 'Write every row, then work it out',
      time: 'O(n · 4ⁿ)', space: 'O(n)',
      cost: 'n digits have n − 1 gaps with four choices each. Three digits give 16 rows, nine give 65,536. Each row is written and worked out from the beginning, about 2n characters.',
      idea: [
        'Fill the gaps in every possible way. As there are four choices, number the rows and write each number in base four: digit 0 means nothing, 1 plus, 2 minus and 3 times.',
        'Work out each finished row. Go from left to right and keep the sum of all finished products apart from the last product. It may still go on, and only a plus, a minus or the end closes it.',
      ],
      right: 'Each number below 4 · 4 · … · 4 stands for another way to fill the gaps, and every way has its number. So no row is missed. Rows with a number like 07 are thrown out, all others are compared with the target.',
      use: 'As a first solution, or to check a cleverer one. Up to nine digits it is even quick enough.',
      views: { ticket: { type: 'row', label: 'this row', index: false }, found: { type: 'set', label: 'rows that work' } },
      *steps({ digits, target }) {
        const gaps = digits.length - 1, all = 4 ** gaps, found = []
        for (let row = 0; row < all; row++) {
          let state = start(digits), zero = false
          const cells = [digits[0]]
          for (let g = 0; g < gaps; g++) {
            const pick = Math.floor(row / 4 ** g) % 4, sign = ['', '+', '-', '*'][pick], next = choices(digits, g + 1, state).find((x) => x.sign === sign)
            if (!next) zero = true
            else state = next
            if (sign) cells.push(SIGN[sign], digits[g + 1]); else cells[cells.length - 1] += digits[g + 1]
          }
          const value = state.before + state.factor * state.number, hit = !zero && value === target
          if (hit) found.push(state.text)
          const say = zero ? `${cells.join(' ')} has a number that begins with 0. That is not allowed.` : `${cells.join(' ')}${gaps && cells.length > 1 ? ` = ${num(value)}` : ''}${hit ? `. That is the target, note the row down.` : `, not ${num(target)}.`}`
          yield { at: hit ? ['row', 'work', 'found'] : ['row', 'work'], say: `Row ${row + 1} of ${all}: ${say}`, vars: { row, target: num(target) }, ticket: { cells, tone: { [hit ? 'good' : zero ? 'bad' : 'now']: cells.map((_, i) => i) } }, found: { cells: small(found), tone: { good: hit ? small(found).slice(-1) : [] } } }
        }
        yield { at: 'end', say: `${some(all, 'row')} worked out, ${some(found.length, 'row')} with the result ${num(target)}.`, vars: { target: num(target) }, ticket: { cells: [...digits] }, found: { cells: small(found), tone: { good: small(found) } } }
        return found
      },
      code: {
        python: `
def ticket_rows(digits, target):
    found = []
    for row in range(4 ** (len(digits) - 1)):
        text, picks = digits[0], row
        for digit in digits[1:]:
            text += ["", "+", "-", "*"][picks % 4] + digit   #@ row
            picks //= 4
        if work_out(text) == target:                #@ work
            found.append(text)                      #@ found
    return found                                    #@ end

def work_out(text):
    total, factor, number = 0, 1, int(text[0])
    for i in range(1, len(text)):
        c = text[i]
        if c == "*":
            factor, number = factor * number, None
        elif c in "+-":
            total += factor * number
            factor, number = (-1 if c == "-" else 1), None
        elif number == 0:
            return None                 # a number like 07
        else:
            number = (number or 0) * 10 + int(c)
    return total + factor * number
`,
        js: `
function ticketRows(digits, target) {
  const found = [], rows = 4 ** (digits.length - 1);
  for (let row = 0; row < rows; row++) {
    let text = digits[0], picks = row;
    for (const digit of digits.slice(1)) {
      text += ['', '+', '-', '*'][picks % 4] + digit;   //@ row
      picks = Math.floor(picks / 4);
    }
    if (workOut(text) === target) {                 //@ work
      found.push(text);                             //@ found
    }
  }
  return found;                                     //@ end
}

function workOut(text) {
  let total = 0, factor = 1, number = null;
  for (const c of text) {
    if (c === '*') {
      factor *= number;
      number = null;
    } else if (c === '+' || c === '-') {
      total += factor * number;
      factor = c === '-' ? -1 : 1;
      number = null;
    } else if (number === 0) {
      return null;                      // a number like 07
    } else {
      number = number * 10 + Number(c);
    }
  }
  return total + factor * number;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> ticketRows(String digits, int target) {
    List<String> found = new ArrayList<>();
    for (int row = 0; row < 1 << 2 * (digits.length() - 1); row++) {
      StringBuilder text = new StringBuilder(digits.substring(0, 1));
      for (int i = 1, picks = row; i < digits.length(); i++, picks /= 4) {
        if (picks % 4 > 0) text.append(" +-*".charAt(picks % 4));
        text.append(digits.charAt(i));              //@ row
      }
      Integer value = workOut(text.toString());     //@ work
      if (value != null && value == target) {
        found.add(text.toString());                 //@ found
      }
    }
    return found;                                   //@ end
  }

  static Integer workOut(String text) {
    int total = 0, factor = 1, number = text.charAt(0) - '0';
    for (int i = 1; i < text.length(); i++) {
      char c = text.charAt(i);
      if (Character.isDigit(c)) {
        if (number == 0) return null;   // a number like 07
        number = number * 10 + c - '0';
        continue;
      }
      if (c == '*') {
        factor *= number;
      } else {
        total += factor * number;
        factor = c == '-' ? -1 : 1;
      }
      number = text.charAt(++i) - '0';
    }
    return total + factor * number;
  }
}
`,
        cpp: `
#include <cctype>
#include <string>
#include <vector>
using namespace std;

bool workOut(const string& text, int& value) {
  int total = 0, factor = 1, number = text[0] - '0';
  for (size_t i = 1; i < text.size(); i++) {
    char c = text[i];
    if (isdigit(c)) {
      if (number == 0) return false;    // a number like 07
      number = number * 10 + c - '0';
      continue;
    }
    if (c == '*') {
      factor *= number;
    } else {
      total += factor * number;
      factor = c == '-' ? -1 : 1;
    }
    number = text[++i] - '0';
  }
  value = total + factor * number;
  return true;
}

vector<string> ticketRows(const string& digits, int target) {
  vector<string> found;
  for (int row = 0; row < 1 << 2 * (digits.size() - 1); row++) {
    string text(1, digits[0]);
    for (int i = 1, picks = row; i < (int)digits.size(); i++, picks /= 4) {
      if (picks % 4) text += " +-*"[picks % 4];
      text += digits[i];                            //@ row
    }
    int value;
    if (workOut(text, value) && value == target) {  //@ work
      found.push_back(text);                        //@ found
    }
  }
  return found;                                     //@ end
}
`,
      },
    },
    {
      id: 'carry-the-product',
      name: 'Carry the sum and the last product',
      time: 'O(4ⁿ)', space: 'O(n²)',
      cost: 'The tree of choices has 1 + 4 + 16 + … circles, at most a third more than there are rows, and each costs a few operations. With nine digits these are 87,381 circles, and nothing is ever worked out twice.',
      idea: [
        'Rows that begin alike share the work for that beginning. So walk down a tree: at each gap put a plus, a minus, a times or nothing, go on to the next digit, and take the sign away again afterwards.',
        'The trouble is times, because it reaches back: in 3 + 5 · 8 the 5 must not be added before the 8 is known. So keep three numbers: `before`, the sum of all that is finished, and the last product as `factor` · `number`.',
        'Plus and minus finish the last product and add it to `before`. Times makes it the new factor. Without a sign, `number` takes one more digit: 3 becomes 3 · 10 + 5.',
      ],
      right: 'At each circle the row so far is worth `before` + `factor` · `number`: check it for each of the four choices. Everything in `before` stands to the left of a plus or a minus, so nothing that follows can change it. At the end the value is compared with the target.',
      use: 'Wherever an expression is built step by step and times comes before plus. The step back costs nothing here, because every call has its own three numbers.',
      views: { tree: { type: 'tree', label: 'one level for each digit' }, found: { type: 'set', label: 'rows that work' } },
      *steps({ digits, target }) {
        const n = digits.length, tree = sprout(digits[0]), way = [0], done = [], good = [], found = []
        let entered = 1
        const draw = (at, say, s, look = 'now', fresh = false) => ({ at, say, vars: { before: num(s.before), factor: num(s.factor), number: s.number }, tree: tree.draw(way, { gone: done, kept: good, [look]: [...way] }), found: { cells: small(found), tone: { good: fresh ? small(found).slice(-1) : [] } } })
        const first = start(digits)
        yield draw('begin', `The first digit is ${digits[0]}. Nothing is finished yet, so before = 0, and the last product is 1 · ${digits[0]}.`, first)
        function* go(i, state) {
          if (i === n) return
          for (const next of choices(digits, i, state)) {
            const { sign, number, before, factor, text } = next, id = tree.add(way.at(-1), sign ? `${SIGN[sign]}${digits[i]}` : String(number)), value = before + factor * number, had = found.length
            way.push(id); entered++
            const end = i === n - 1, hit = end && value === target
            if (hit) found.push(text)
            const put = { '+': `Put a + before the ${digits[i]}.`, '-': `Change the sign before the ${digits[i]} to −.`, '*': `Change the sign before the ${digits[i]} to ·.`, '': `Take the sign before the ${digits[i]} away: ${state.number} and ${digits[i]} join to ${number}.` }[sign]
            const why = { '+': `${state.factor === 1 ? num(state.number) : `${num(state.factor)} · ${state.number}`} is finished and goes into before.`, '-': 'The next product counts as negative.', '*': `The last product stays open: ${num(factor)} times something.`, '': 'It is still the same product.' }[sign]
            yield draw([{ '+': 'plus', '-': 'minus', '*': 'times', '': 'join' }[sign], ...(hit ? ['found'] : [])], end ? `${put} The end${/\D/.test(text) ? `: ${show(text)} = ${num(value)}` : ''}${hit ? ', the target. Note it down.' : `, not ${num(target)}.`}` : `${put} ${why}`, next, hit ? 'good' : 'now', hit)
            yield* go(i + 1, next)
            way.pop(); (found.length > had ? good : done).push(id)
          }
        }
        if (n === 1 && first.number === target) { found.push(digits); yield draw('found', `There is only one digit, and it is the target. Note it down.`, first, 'good', true) }
        yield* go(1, first)
        yield { ...draw('end', `All signs have been tried in all gaps. ${some(entered, 'circle')} for ${some(rowsBelow(digits, 1, first), 'row')}, ${found.length || 'none'} of them ${found.length === 1 ? 'works' : 'work'}.`, first), found: { cells: small(found), tone: { good: small(found) } } }
        return found
      },
      code: {
        python: `
def ticket_rows(digits, target):
    found, row = [], [digits[0]]

    def go(i, before, factor, number):
        if i == len(digits):
            if before + factor * number == target:
                found.append("".join(row))              #@ found
            return
        digit, done = int(digits[i]), before + factor * number
        put("+", i, done, 1, digit)                     #@ plus
        put("-", i, done, -1, digit)                    #@ minus
        put("*", i, before, factor * number, digit)     #@ times
        if number:
            put("", i, before, factor, number * 10 + digit)   #@ join

    def put(sign, i, before, factor, number):
        row.append(sign + digits[i])
        go(i + 1, before, factor, number)
        row.pop()

    go(1, 0, 1, int(digits[0]))                         #@ begin
    return found                                        #@ end
`,
        js: `
function ticketRows(digits, target) {
  const found = [], row = [digits[0]];

  function go(i, before, factor, number) {
    if (i === digits.length) {
      if (before + factor * number === target) {
        found.push(row.join(''));                       //@ found
      }
      return;
    }
    const digit = Number(digits[i]), done = before + factor * number;
    put('+', i, done, 1, digit);                        //@ plus
    put('-', i, done, -1, digit);                       //@ minus
    put('*', i, before, factor * number, digit);        //@ times
    if (number) put('', i, before, factor, number * 10 + digit);   //@ join
  }

  function put(sign, i, before, factor, number) {
    row.push(sign + digits[i]);
    go(i + 1, before, factor, number);
    row.pop();
  }

  go(1, 0, 1, Number(digits[0]));                       //@ begin
  return found;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String digits;
  static int target;
  static List<String> found;

  static List<String> ticketRows(String ticket, int wanted) {
    digits = ticket;
    target = wanted;
    found = new ArrayList<>();
    go(1, 0, 1, digits.charAt(0) - '0', digits.substring(0, 1));   //@ begin
    return found;                                       //@ end
  }

  static void go(int i, int before, int factor, int number, String row) {
    if (i == digits.length()) {
      if (before + factor * number == target) {
        found.add(row);                                 //@ found
      }
      return;
    }
    char c = digits.charAt(i);
    int digit = c - '0', done = before + factor * number;
    go(i + 1, done, 1, digit, row + "+" + c);           //@ plus
    go(i + 1, done, -1, digit, row + "-" + c);          //@ minus
    go(i + 1, before, factor * number, digit, row + "*" + c);   //@ times
    if (number > 0) go(i + 1, before, factor, number * 10 + digit, row + c);   //@ join
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Ticket {
  string digits;
  int target;
  vector<string> found = {};

  void go(size_t i, int before, int factor, int number, const string& row) {
    if (i == digits.size()) {
      if (before + factor * number == target) {
        found.push_back(row);                           //@ found
      }
      return;
    }
    char c = digits[i];
    int digit = c - '0', done = before + factor * number;
    go(i + 1, done, 1, digit, row + "+" + c);           //@ plus
    go(i + 1, done, -1, digit, row + "-" + c);          //@ minus
    go(i + 1, before, factor * number, digit, row + "*" + c);   //@ times
    if (number) go(i + 1, before, factor, number * 10 + digit, row + c);   //@ join
  }
};

vector<string> ticketRows(const string& digits, int target) {
  Ticket ticket{digits, target};
  ticket.go(1, 0, 1, digits[0] - '0', digits.substr(0, 1));   //@ begin
  return ticket.found;                                  //@ end
}
`,
      },
    },
    {
      id: 'still-in-reach',
      name: 'Turn round when the target is out of reach',
      time: 'O(4ⁿ)', space: 'O(n²)',
      cost: 'In the worst case the same bound, but most branches end early. For the ticket 123456789 and the target 100 it enters 9,159 circles instead of 87,381. The check itself costs a few operations.',
      idea: [
        'Before you go on, ask how far the digits that are left can still move the result. All of them joined to one number are the most they can add or take away: 5 and 8 make 58, more than 5 + 8 or 5 · 8.',
        'Upwards they do most when they are joined on to the last number: 3 with 5 and 8 behind it can become 358. If there is a factor, multiply by it. Downwards they can at most take their joined number away. With a negative product it is the other way round.',
        'So the result lies between a lowest and a highest value. If the target is not between them, take the sign away at once and try the next one. Nothing below has to be written.',
      ],
      right: 'Joining is the largest thing digits can do: 10 · a + b is at least a + b and at least a · b, because b is less than 10. So the two values are true limits, and a branch whose limits do not contain the target holds no row that works. At the last digit both limits are the result itself, so whoever gets there has found a row.',
      use: 'In every search for a target. Look for a cheap estimate of the best and the worst that can still come, even a rough one.',
      views: { tree: { type: 'tree', label: 'red: out of reach' }, line: { type: 'line', label: 'results that can still come' }, found: { type: 'set', label: 'rows that work' } },
      *steps({ digits, target }) {
        const n = digits.length, tree = sprout(digits[0]), way = [0], cut = [], done = [], found = [], first = start(digits), spans = [[Math.min(0, target), Math.max(0, target)]]
        let entered = 1
        const collect = (i, s) => { spans.push(reach(digits, i, s)); if (i < n) for (const next of choices(digits, i, s)) { const [lo, hi] = reach(digits, i + 1, next); if (lo <= target && target <= hi) collect(i + 1, next); else spans.push([lo, hi]) } }
        collect(1, first)
        const from = Math.min(...spans.map((x) => x[0])), to = Math.max(...spans.map((x) => x[1]))
        const draw = (at, say, span, look = 'now', fresh = false) => ({
          at, say, vars: { target: num(target), entered }, tree: tree.draw(way, { kept: done, bad: cut, [look]: [...way] }),
          line: { from, to: Math.max(to, from + 1), points: [target], at: { target }, span: { reach: span }, tone: { [target >= span[0] && target <= span[1] ? 'good' : 'bad']: [target] } },
          found: { cells: small(found), tone: { good: fresh ? small(found).slice(-1) : [] } },
        })
        const whole = reach(digits, 1, first), can = target >= whole[0] && target <= whole[1]
        if (n === 1) {
          if (can) found.push(digits)
          yield draw(can ? ['begin', 'found'] : ['begin', 'cut'], can ? 'There is only one digit, and it is the target.' : `There is only one digit, and ${digits} is not ${num(target)}.`, whole, can ? 'good' : 'bad', can)
        } else yield draw(can ? 'begin' : ['begin', 'cut'], `Begin with ${digits[0]}. With ${[...digits.slice(1)].join(' and ')} to come, the result can be between ${num(whole[0])} and ${num(whole[1])}. ${can ? `${num(target)} is in there.` : `${num(target)} is not, so nothing has to be tried.`}`, whole)
        function* go(i, state) {
          if (i === n) return
          for (const next of choices(digits, i, state)) {
            const { sign, number, text } = next, [lo, hi] = reach(digits, i + 1, next), end = i === n - 1, name = sign ? `${SIGN[sign]}${digits[i]}` : String(number)
            const lost = rowsBelow(digits, i + 1, next)
            if (target < lo || target > hi) {
              cut.push(tree.add(way.at(-1), name, end ? 0 : lost))
              yield draw('cut', end ? `${/\D/.test(text) ? `${show(text)} would be ${num(lo)}. Not` : `${text} without any sign is not`} ${num(target)}, so do not go there.` : `With ${show(text)} the result can only be between ${num(lo)} and ${num(hi)}. ${num(target)} is out of reach. Do not go there, that saves ${some(lost, 'row')}.`, [lo, hi])
              continue
            }
            const id = tree.add(way.at(-1), name)
            way.push(id); entered++
            if (end) found.push(text)
            yield draw(end ? ['enter', 'found'] : 'enter', end ? `${show(text)} = ${num(lo)}. The target, note the row down.` : `${show(text)}: with ${[...digits.slice(i + 1)].join(' and ')} to come, all between ${num(lo)} and ${num(hi)} seems possible. ${num(target)} is in there, go on.`, [lo, hi], end ? 'good' : 'now', end)
            yield* go(i + 1, next)
            way.pop(); done.push(id)
          }
        }
        if (can) yield* go(1, first)
        const all = (i, s) => (i === n ? 1 : 1 + choices(digits, i, s).reduce((sum, next) => sum + all(i + 1, next), 0))
        yield { ...draw('end', `Finished. ${some(entered, 'circle')} entered, without the check it would have been ${all(1, first)}. ${found.length ? `${some(found.length, 'row')} ${found.length === 1 ? 'works' : 'work'}` : 'No row works'}.`, whole), found: { cells: small(found), tone: { good: small(found) } } }
        return found
      },
      code: {
        python: `
def ticket_rows(digits, target):
    n, found, row = len(digits), [], []
    rest = [int(digits[i:] or 0) for i in range(n + 1)]

    def in_reach(i, before, factor, number):
        term = factor * number
        if i == n:
            return before + term == target
        far = max(abs(factor), 1) * (number * 10 ** (n - i) + rest[i])
        if term < 0:
            return before - far <= target <= before + rest[i]
        return before - rest[i] <= target <= before + far

    def go(sign, i, before, factor, number):
        if not in_reach(i, before, factor, number):
            return                                      #@ cut
        row.append(sign + digits[i - 1])                #@ enter
        if i == n:
            found.append("".join(row))                  #@ found
        else:
            digit, done = int(digits[i]), before + factor * number
            go("+", i + 1, done, 1, digit)
            go("-", i + 1, done, -1, digit)
            go("*", i + 1, before, factor * number, digit)
            if number:
                go("", i + 1, before, factor, number * 10 + digit)
        row.pop()

    go("", 1, 0, 1, int(digits[0]))                     #@ begin
    return found                                        #@ end
`,
        js: `
function ticketRows(digits, target) {
  const n = digits.length, found = [], row = [];
  const rest = Array.from({ length: n + 1 }, (_, i) => Number(digits.slice(i)));

  function inReach(i, before, factor, number) {
    const term = factor * number;
    if (i === n) return before + term === target;
    const far = Math.max(Math.abs(factor), 1) * (number * 10 ** (n - i) + rest[i]);
    if (term < 0) return before - far <= target && target <= before + rest[i];
    return before - rest[i] <= target && target <= before + far;
  }

  function go(sign, i, before, factor, number) {
    if (!inReach(i, before, factor, number)) return;    //@ cut
    row.push(sign + digits[i - 1]);                     //@ enter
    if (i === n) {
      found.push(row.join(''));                         //@ found
    } else {
      const digit = Number(digits[i]), done = before + factor * number;
      go('+', i + 1, done, 1, digit);
      go('-', i + 1, done, -1, digit);
      go('*', i + 1, before, factor * number, digit);
      if (number) go('', i + 1, before, factor, number * 10 + digit);
    }
    row.pop();
  }

  go('', 1, 0, 1, Number(digits[0]));                   //@ begin
  return found;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String digits;
  static int n, target;
  static List<String> found;

  static List<String> ticketRows(String ticket, int wanted) {
    digits = ticket;
    n = digits.length();
    target = wanted;
    found = new ArrayList<>();
    go(digits.substring(0, 1), 1, 0, 1, digits.charAt(0) - '0');   //@ begin
    return found;                                       //@ end
  }

  static boolean inReach(int i, int before, int factor, int number) {
    int term = factor * number;
    if (i == n) return before + term == target;
    int rest = Integer.parseInt(digits.substring(i)), ten = 1;
    for (int k = i; k < n; k++) ten *= 10;
    int far = Math.max(Math.abs(factor), 1) * (number * ten + rest);
    if (term < 0) return before - far <= target && target <= before + rest;
    return before - rest <= target && target <= before + far;
  }

  static void go(String row, int i, int before, int factor, int number) {
    if (!inReach(i, before, factor, number)) return;    //@ cut
    if (i == n) {                                       //@ enter
      found.add(row);                                   //@ found
      return;
    }
    char c = digits.charAt(i);
    int digit = c - '0', done = before + factor * number;
    go(row + "+" + c, i + 1, done, 1, digit);
    go(row + "-" + c, i + 1, done, -1, digit);
    go(row + "*" + c, i + 1, before, factor * number, digit);
    if (number > 0) go(row + c, i + 1, before, factor, number * 10 + digit);
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

struct Ticket {
  string digits;
  int n, target;
  vector<string> found = {};

  bool inReach(int i, int before, int factor, int number) {
    int term = factor * number;
    if (i == n) return before + term == target;
    int rest = stoi(digits.substr(i)), ten = 1;
    for (int k = i; k < n; k++) ten *= 10;
    int far = max(abs(factor), 1) * (number * ten + rest);
    if (term < 0) return before - far <= target && target <= before + rest;
    return before - rest <= target && target <= before + far;
  }

  void go(const string& row, int i, int before, int factor, int number) {
    if (!inReach(i, before, factor, number)) return;    //@ cut
    if (i == n) {                                       //@ enter
      found.push_back(row);                             //@ found
      return;
    }
    char c = digits[i];
    int digit = c - '0', done = before + factor * number;
    go(row + "+" + c, i + 1, done, 1, digit);
    go(row + "-" + c, i + 1, done, -1, digit);
    go(row + "*" + c, i + 1, before, factor * number, digit);
    if (number) go(row + c, i + 1, before, factor, number * 10 + digit);
  }
};

vector<string> ticketRows(const string& digits, int target) {
  Ticket ticket{digits, (int)digits.size(), target};
  ticket.go(digits.substr(0, 1), 1, 0, 1, digits[0] - '0');   //@ begin
  return ticket.found;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Works from left to right, whatever the sign',
      js: `
function ticketRows(digits, target) {
  const found = [];
  const go = (i, value, number, sign, text) => {
    const now = sign === '*' ? value * number : sign === '-' ? value - number : value + number;
    if (i === digits.length) { if (now === target) found.push(text); return; }
    const d = Number(digits[i]);
    for (const s of ['+', '-', '*']) go(i + 1, now, d, s, text + s + d);
    if (number) go(i + 1, value, number * 10 + d, sign, text + d);
  };
  go(1, 0, Number(digits[0]), '+', digits[0]);
  return found;
}
`,
    },
    {
      name: 'Allows numbers that begin with 0',
      js: `
function ticketRows(digits, target) {
  const found = [];
  const go = (i, before, factor, number, text) => {
    if (i === digits.length) { if (before + factor * number === target) found.push(text); return; }
    const d = Number(digits[i]);
    go(i + 1, before + factor * number, 1, d, text + '+' + d);
    go(i + 1, before + factor * number, -1, d, text + '-' + d);
    go(i + 1, before, factor * number, d, text + '*' + d);
    go(i + 1, before, factor, number * 10 + d, text + d);
  };
  go(1, 0, 1, Number(digits[0]), digits[0]);
  return found;
}
`,
    },
    {
      name: 'Never joins two digits',
      js: `
function ticketRows(digits, target) {
  const found = [];
  const go = (i, before, term, text) => {
    if (i === digits.length) { if (before + term === target) found.push(text); return; }
    const d = Number(digits[i]);
    go(i + 1, before + term, d, text + '+' + d);
    go(i + 1, before + term, -d, text + '-' + d);
    go(i + 1, before, term * d, text + '*' + d);
  };
  go(1, 0, Number(digits[0]), digits[0]);
  return found;
}
`,
    },
    {
      name: 'Loses the minus when a times follows',
      js: `
function ticketRows(digits, target) {
  const found = [];
  const go = (i, value, last, number, text) => {
    if (i === digits.length) { if (value === target) found.push(text); return; }
    for (let j = i + 1; j <= digits.length; j++) {
      if (digits[i] === '0' && j > i + 1) break;
      const part = digits.slice(i, j), x = Number(part);
      if (i === 0) { go(j, x, x, x, part); continue; }
      go(j, value + x, x, x, text + '+' + part);
      go(j, value - x, x, x, text + '-' + part);
      go(j, value - last + last * x, last * x, x, text + '*' + part);
    }
  };
  go(0, 0, 0, 0, '');
  return found;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding too early', text: 'Whoever keeps only the result so far has 8 after 3 + 5, and then · 8 gives 64. The 5 has to wait until it is clear that no times follows.', wrong: 'Works from left to right, whatever the sign', shows: { digits: '358', target: 43 } },
    { title: 'Letting 07 pass', text: 'Joining on to a 0 gives a number that begins with 0. The value is right, the way of writing is not allowed. A single 0 is fine.', wrong: 'Allows numbers that begin with 0', shows: { digits: '207', target: 14 } },
    { title: 'Forgetting to join', text: 'Nothing between two digits is a choice as well. Without it no number is ever larger than 9.', wrong: 'Never joins two digits', shows: { digits: '99', target: 99 } },
    { title: 'Losing the minus', text: 'In 9 − 2 · 6 the whole product is taken away. If the factor is kept as 1 and not as −1, the product is added, and 21 comes out instead of −3.', wrong: 'Loses the minus when a times follows', shows: { digits: '926', target: -3 } },
  ],
  questions: [
    { q: 'Why not hand the finished row to the language and let it work it out?', a: 'JavaScript and Python can do that with `eval`. It runs whatever text it gets, so it is a habit to avoid, and it is slow. And it needs finished rows, so no branch could be cut off.' },
    { q: 'How would division fit in?', a: 'As one more choice that divides the last product. You have to agree on what happens with remainders and with 0, and the estimate changes, because dividing makes numbers smaller.' },
    { q: 'What if brackets were allowed?', a: 'Then a row is no longer a walk from left to right but a tree of operations. One splits the digits at each sign, finds all values of the left and of the right part, and combines them.' },
    { q: 'Is a rough estimate worth the trouble?', a: 'Mostly yes. It only has to be true, not exact: a branch that is entered in vain costs a little time, a branch that is cut off by mistake costs an answer.' },
  ],
  related: ['calculator-with-brackets', 'plus-or-minus-for-each-number', 'cut-digits-into-an-address', 'numbers-that-add-up-to-a-target'],
}
