const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SAY = { '(': 'a\u00a0(', ')': 'a\u00a0)', '': 'nothing' }
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const highest = (row) => [...row].reduce(([open, top], c) => { const now = Math.max(0, open + (c === ')' ? -1 : 1)); return [now, Math.max(top, now)] }, [0, 0])[1]

// A row of n round brackets in which everything is closed (n even)
function inOrder(r, n) {
  let open = 0
  const row = []
  while (row.length < n) {
    if (open && (open >= n - row.length || r.chance(0.5))) { row.push(')'); open-- } else { row.push('('); open++ }
  }
  return row
}

export default {
  rank: 738,
  title: 'Brackets with a joker',
  also: ['valid parenthesis string', 'balanced brackets with stars', 'wildcard brackets'],
  level: 'medium',
  tags: ['stack', 'greedy', 'dynamic programming'],
  topics: ['stacks'],
  about: 'A blot of ink may hide an opening bracket, a closing one or nothing at all. Can the whole row be in order?',

  task: [
    'Somebody has typed a row of round brackets on an old typewriter, and here and there the ink has run. Where you cannot read the sign there is a blot, written as `*` in `row`. Under a blot there can be a `(`, a `)` or nothing.',
    'A row is in order when each `(` is closed by a `)` further right and no `)` comes without a `(` before it. Return `true` if the blots can be read in such a way that the row is in order, and `false` if no way of reading them does it. The empty row is in order.',
  ],
  call: {
    name: 'canBeInOrder',
    takes: { row: { type: 'string', label: 'Row with blots', least: 0, upTo: 20000, most: 8, letters: '()*', lettersSay: 'only the signs ( ) and *' } },
    gives: 'bool',
  },
  examples: [
    { in: { row: '(*)(*))' }, out: true, why: 'Read the first blot as nothing and the second one as\u00a0(. Then it says ()(()), and that is in order.' },
    { in: { row: '(*)(' }, out: false, why: 'The blot could close a bracket, but it stands before the last\u00a0(. Nothing can close that one.' },
    { in: { row: '((*' }, out: false, why: 'Two brackets are open and there is only one blot to close them.' },
    { in: { row: '*)*' }, out: true, why: 'The first blot has to be a\u00a0(. The second one can be nothing.' },
  ],
  limits: [
    { is: '0 to 20,000 signs', so: 'With 30 blots there are already more than 200,000 billion ways to read the row.' },
    { is: 'A blot is (, ) or nothing', so: 'Three meanings for each, and all blots are free to differ.', met: ({ row }) => row.includes('*') },
  ],
  hints: [
    'Without blots one number is enough: how many brackets are open. What happens to this number at a blot?',
    'At a blot it can go up by one, down by one or stay. So after some signs there are several numbers that are possible. Which ones?',
    'Write the possible numbers down for a few short rows. Is there ever a gap between the lowest and the highest one?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'on the paper' }, read: { type: 'row', label: 'one way to read it', index: false } },
    *steps({ row }) {
      const read = (a, b) => ['(', a, ')', '(', b, ')', ')'], draw = (say, cells, tone = {}, marks = {}) => ({ say, row: { cells: row, tone: marks }, read: { cells, tone } })
      yield draw('Seven signs were typed. At places 1 and 4 there is only a blot.', read('*', '*'), {}, { now: [1, 4] })
      yield draw('Each blot can hide an opening bracket, a closing one or nothing. You may choose for each of them.', read('*', '*'), { now: [1, 4] }, { now: [1, 4] })
      yield draw('If both hide nothing, the last\u00a0) has no partner. This way of reading does not help.', read('', ''), { bad: [6], pair: [0, 2, 3, 5] }, { now: [1, 4] })
      yield draw('If the second one hides a\u00a0(, every bracket finds its partner: ()(()).', read('', '('), { good: [0, 2, 3, 4, 5, 6] }, { now: [1, 4] })
      yield draw('One way that works is enough, so the answer is true. It would be false only if every way failed.', read('', '('), { good: [0, 2, 3, 4, 5, 6] }, {})
    },
  },
  cases: [
    { name: 'Empty row', in: { row: '' } },
    { name: 'Only a blot', in: { row: '*' } },
    { name: 'The blot comes too early to close', in: { row: '*(' } },
    { name: 'The blot comes too late to open', in: { row: ')*' } },
    { name: 'Blots only', in: { row: '*****' } },
    { name: 'All blots have to open', in: { row: '**))' } },
    { name: 'All blots have to close', in: { row: '((**' } },
    { name: 'Enough blots, but in the wrong place', in: { row: '**((' } },
    { name: 'One\u00a0) too many', in: { row: '(*)))' } },
    { name: 'No blot, everything in order', in: { row: '(()())' } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(0, 8)) {
    if (n <= 8 && r.chance(0.4)) return { row: r.list(n, () => r.pick('()*')).join('') }
    const row = inOrder(r, n - (n % 2)).map((c) => (r.chance(0.3) ? '*' : c))
    if (n % 2) row.push(r.pick('(*)'))
    if (row.length > 1 && r.chance(0.5)) row[r.int(0, row.length - 1)] = r.pick('()')
    return { row: row.join('') }
  },
  worst: (n) => ({ row: '*'.repeat(n) }),

  approaches: [
    {
      id: 'try-every-meaning',
      name: 'Try every meaning of every blot',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Each blot multiplies the ways by three. With ten blots that is 59,049 ways, with twenty 3.5 billion.',
      idea: [
        'Read from left to right and count how many brackets are open. At a blot, first take it for a `(` and read on. If that ends badly, go back to the blot and take it for a `)`. If that fails too, take it for nothing.',
        'A way of reading is given up as soon as the count falls below 0. It is good if the count is 0 at the end.',
      ],
      right: 'Every blot gets each of its three meanings, together with all meanings of the later blots. So if any way of reading is in order, it is tried at some point. A way is only given up when a\u00a0) has no partner, and nothing further right could mend that.',
      use: 'For rows with a handful of blots. It also gives you the way of reading, not only a yes or no.',
      views: { row: { type: 'row', label: 'on the paper' }, read: { type: 'row', label: 'this way of reading', index: false }, open: { type: 'row', label: 'open after each sign', index: false } },
      *steps({ row }) {
        const n = row.length, blots = range(0, n).filter((i) => row[i] === '*')
        let tried = 0
        const draw = (at, say, cells, counts, tone = {}, chips = {}) => ({ at, say, vars: { tried }, row: { cells: row, tone: { now: blots } }, read: { cells, tone }, open: { cells: counts, tone: chips } })
        yield draw('begin', n ? `${blots.length === 0 ? 'There is no blot, so there is only one way to read it' : blots.length === 1 ? 'One blot, so there are three ways to read the row' : `${blots.length} blots, so there are ${3 ** blots.length} ways to read the row`}. Count the open brackets in each.` : 'The row is empty, and that is in order.', [...row], [])
        const cells = Array(n).fill('')
        function* read(i, open, counts) {
          if (open < 0 || i === n) {
            tried++
            const fine = open === 0, what = blots.filter((b) => b < i).map((b) => SAY[cells[b]])
            const how = what.length ? `The ${what.length > 1 ? `blots are ${listed(what)}` : `blot is ${what[0]}`}` : 'Read as it is'
            if (tried < 30 || fine) yield draw(open < 0 ? 'below' : 'end', open < 0 ? `${how}. At place ${i - 1} a\u00a0) finds nothing open. Go back and try the next meaning.` : fine ? `${how}. All brackets are closed at the end. The answer is true.` : `${how}. At the end ${open === 1 ? 'one is' : `${open} are`} still open. Go back and try the next meaning.`, cells.map((c, j) => (j < i ? c : '')), counts.map(String), fine ? { good: range(0, n).filter((j) => cells[j]) } : open < 0 ? { bad: [i - 1], pair: blots.filter((b) => b < i - 1) } : { pair: blots }, fine ? { good: [n - 1] } : { bad: [i - 1] })
            return fine
          }
          for (const c of row[i] === '*' ? ['(', ')', ''] : [row[i]]) {
            cells[i] = c
            const now = open + (c === '(' ? 1 : c === ')' ? -1 : 0)
            if (yield* read(i + 1, now, [...counts, now])) return true
          }
          return false
        }
        if (!n) return true
        const fine = yield* read(0, 0, [])
        if (!fine) yield draw('blot', `All ${blots.length ? 'ways' : 'signs'} were read and nothing is in order. The answer is false.`, [...row], [])
        return fine
      },
      code: {
        python: `
def can_be_in_order(row):
    def read(i, count):                            #@ begin
        if count < 0:
            return False                           #@ below
        if i == len(row):
            return count == 0                      #@ end
        if row[i] == "(":
            return read(i + 1, count + 1)
        if row[i] == ")":
            return read(i + 1, count - 1)
        return any(read(i + 1, count + d) for d in (1, -1, 0))   #@ blot

    return read(0, 0)
`,
        js: `
function canBeInOrder(row) {
  function read(i, open) {                         //@ begin
    if (open < 0) return false;                    //@ below
    if (i === row.length) return open === 0;       //@ end
    if (row[i] === "(") return read(i + 1, open + 1);
    if (row[i] === ")") return read(i + 1, open - 1);
    return [1, -1, 0].some((d) => read(i + 1, open + d));   //@ blot
  }
  return read(0, 0);
}
`,
        java: `
class Solution {
  static boolean canBeInOrder(String row) {
    return read(row, 0, 0);
  }

  static boolean read(String row, int i, int open) {   //@ begin
    if (open < 0) return false;                    //@ below
    if (i == row.length()) return open == 0;       //@ end
    if (row.charAt(i) == '(') return read(row, i + 1, open + 1);
    if (row.charAt(i) == ')') return read(row, i + 1, open - 1);
    return read(row, i + 1, open + 1)              //@ blot
        || read(row, i + 1, open - 1)
        || read(row, i + 1, open);
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool readFrom(const string& row, size_t i, int open) {   //@ begin
  if (open < 0) return false;                      //@ below
  if (i == row.size()) return open == 0;           //@ end
  if (row[i] == '(') return readFrom(row, i + 1, open + 1);
  if (row[i] == ')') return readFrom(row, i + 1, open - 1);
  return readFrom(row, i + 1, open + 1)            //@ blot
      || readFrom(row, i + 1, open - 1)
      || readFrom(row, i + 1, open);
}

bool canBeInOrder(const string& row) {
  return readFrom(row, 0, 0);
}
`,
      },
    },
    {
      id: 'all-numbers-that-are-possible',
      name: 'Keep all numbers of open brackets',
      time: 'O(n²)', space: 'O(n)',
      cost: 'After i signs up to i + 1 different numbers are possible, and each is looked at once for the next sign.',
      idea: [
        'Two ways of reading that have the same number of brackets open are in the same position. What comes next treats them alike. So remember the numbers that are possible, not the ways that lead to them.',
        'A `(` moves every number up by one, a `)` moves every number down by one. At a blot each number goes on to three: one more, one less and the same. Numbers below 0 are dropped. At the end 0 must be among them.',
      ],
      right: 'A number is in the list exactly if some way of reading leads to it without falling below 0 on the way. That is so for 0 at the beginning, and each sign keeps it so, because every meaning of the sign is followed from every number. At the end 0 open brackets means that the row is in order.',
      use: 'When the rule is less regular, for example if some blots can only be one of two things. Remembering positions and not ways is the step from 3ⁿ to n².',
      views: { table: { type: 'grid', label: 'possible numbers of open brackets' } },
      *steps({ row }) {
        const n = row.length, top = highest(row), columns = [[0]]
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, table: { rows: range(0, top + 1).map((r) => range(0, n + 1).map((c) => (columns[c]?.includes(top - r) ? top - r : ''))), left: range(0, top + 1).map((r) => String(top - r)), top: ['', ...row], tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map(([open, c]) => [top - open, c])])) } })
        const column = (c) => (columns[c] ?? []).map((open) => [open, c]), old = (c) => range(0, c).flatMap(column)
        yield draw('begin', 'Before the first sign nothing is open. So 0 is the only possible number.', { now: column(0) })
        for (let i = 0; i < n; i++) {
          const c = row[i], last = columns[i], next = new Set()
          for (const open of last) for (const d of c === '(' ? [1] : c === ')' ? [-1] : [-1, 0, 1]) if (open + d >= 0) next.add(open + d)
          columns.push([...next].sort((a, b) => a - b))
          const now = columns[i + 1], cut = last.includes(0) && c === ')'
          if (!now.length) {
            yield draw(c === ')' ? 'close' : 'open', 'Only 0 was possible, and a\u00a0) needs something open. Now no number is possible any more.', { bad: [[0, i]], kept: old(i) })
            yield draw('end', 'No way of reading gets further than this. The answer is false.', { kept: old(i + 1) })
            return false
          }
          const list = now.length > 5 ? `${now[0]} to ${now.at(-1)}` : listed(now)
          yield draw(c === '(' ? 'open' : c === ')' ? 'close' : 'blot', c === '(' ? `A\u00a0( makes every number one larger. Possible ${now.length === 1 ? 'is' : 'are'} ${list}.` : c === ')' ? `A\u00a0) makes every number one smaller.${cut ? ' From 0 that is not allowed, so this one ends here.' : ''} Possible ${now.length === 1 ? 'is' : 'are'} ${list}.` : `A blot: from each number go one up, one down or stay.${last.includes(0) ? ' Below 0 is not allowed.' : ''} Possible are ${list}.`, { now: column(i + 1), kept: old(i + 1).filter(([open, k]) => !(cut && k === i && open === 0)), bad: cut ? [[0, i]] : [] })
        }
        const fine = columns[n].includes(0)
        yield draw('end', fine ? 'At the end 0 is possible: some way of reading closes everything. The answer is true.' : `At the end 0 is not possible. At least ${columns[n][0]} ${columns[n][0] === 1 ? 'stays' : 'stay'} open, so the answer is false.`, { kept: old(n + 1).filter(([open, c]) => c < n || !fine || open), [fine ? 'good' : 'bad']: fine ? [[0, n]] : column(n) })
        return fine
      },
      code: {
        python: `
def can_be_in_order(row):
    possible = {0}                                 #@ begin
    for sign in row:
        if sign == "(":
            possible = {count + 1 for count in possible}   #@ open
        elif sign == ")":
            possible = {count - 1 for count in possible if count > 0}   #@ close
        else:
            possible = {count + d for count in possible    #@ blot
                        for d in (-1, 0, 1) if count + d >= 0}
    return 0 in possible                           #@ end
`,
        js: `
function canBeInOrder(row) {
  const n = row.length;
  let possible = new Uint8Array(n + 2);
  possible[0] = 1;                                 //@ begin
  for (let i = 0; i < n; i++) {
    const up = row[i] !== ")", down = row[i] !== "(", stay = row[i] === "*";
    const next = new Uint8Array(n + 2);
    for (let open = 0; open <= i; open++) {
      if (!possible[open]) continue;
      if (up) next[open + 1] = 1;                  //@ open blot
      if (down && open > 0) next[open - 1] = 1;    //@ close blot
      if (stay) next[open] = 1;                    //@ blot
    }
    possible = next;
  }
  return possible[0] === 1;                        //@ end
}
`,
        java: `
class Solution {
  static boolean canBeInOrder(String row) {
    int n = row.length();
    byte[] possible = new byte[n + 2];
    possible[0] = 1;                               //@ begin
    for (int i = 0; i < n; i++) {
      char sign = row.charAt(i);
      boolean up = sign != ')', down = sign != '(', stay = sign == '*';
      byte[] next = new byte[n + 2];
      for (int open = 0; open <= i; open++) {
        if (possible[open] == 0) continue;
        if (up) next[open + 1] = 1;                //@ open blot
        if (down && open > 0) next[open - 1] = 1;  //@ close blot
        if (stay) next[open] = 1;                  //@ blot
      }
      possible = next;
    }
    return possible[0] == 1;                       //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool canBeInOrder(const string& row) {
  int n = row.size();
  vector<char> possible(n + 2, 0);
  possible[0] = 1;                                 //@ begin
  for (int i = 0; i < n; i++) {
    bool up = row[i] != ')', down = row[i] != '(', stay = row[i] == '*';
    vector<char> next(n + 2, 0);
    for (int open = 0; open <= i; open++) {
      if (!possible[open]) continue;
      if (up) next[open + 1] = 1;                  //@ open blot
      if (down && open > 0) next[open - 1] = 1;    //@ close blot
      if (stay) next[open] = 1;                    //@ blot
    }
    possible = next;
  }
  return possible[0] == 1;                         //@ end
}
`,
      },
    },
    {
      id: 'lowest-and-highest',
      name: 'Keep only the lowest and the highest number',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two numbers change with each sign. How many ways of reading there are does not matter any more.',
      idea: [
        'Look at the possible numbers after any sign: 0, 1, 2 or 1, 2, 3, 4, but never 1 and 4 without 2 and 3. There is no gap. So the lowest and the highest say it all.',
        'A `(` raises both by one, a `)` lowers both. At a blot the lowest goes down, because the blot may close, and the highest goes up, because it may open.',
        'If the lowest falls to -1, set it back to 0: that way of reading is not allowed, but the next higher number is. If the highest falls to -1, no way is left and the answer is false. At the end the lowest has to be 0.',
      ],
      right: 'There is no gap because a bracket moves the whole band by one, and a blot adds the numbers right above and right below it. What is cut off below 0 lies at the lower end, so no hole appears there either. If the highest is still 0 or more, some number is possible. And if the lowest is 0 at the end, some way of reading closes everything.',
      use: 'The usual way for a single kind of bracket. The thought helps elsewhere too: when a set has no gaps, its two ends are enough.',
      views: { table: { type: 'grid', label: 'lowest and highest, a dot in between' } },
      *steps({ row }) {
        const n = row.length, top = highest(row), columns = [[0, 0]]
        const draw = (at, say, tone = {}) => ({ at, say, vars: { low: columns.at(-1)[0], high: columns.at(-1)[1] }, table: { rows: range(0, top + 1).map((r) => range(0, n + 1).map((c) => { const [low, high] = columns[c] ?? [1, 0], open = top - r; return open < low || open > high ? '' : open === low || open === high ? open : '·' })), left: range(0, top + 1).map((r) => String(top - r)), top: ['', ...row], tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map(([open, c]) => [top - open, c])])) } })
        const ends = (c) => { const [low, high] = columns[c]; return high < low ? [] : low === high ? [[low, c]] : [[low, c], [high, c]] }, old = (c) => range(0, c).flatMap(ends)
        yield draw('begin', 'Before the first sign nothing is open. The lowest and the highest number are both 0.', { now: ends(0) })
        for (let i = 0; i < n; i++) {
          const c = row[i]
          let [low, high] = columns[i]
          low += c === '(' ? 1 : -1
          high += c === ')' ? -1 : 1
          if (high < 0) {
            yield draw(['close', 'none'], 'The highest number was 0, and this\u00a0) needs something open. No way of reading is left, so the answer is false.', { bad: [[0, i]], kept: old(i) })
            return false
          }
          const cut = low < 0
          low = Math.max(low, 0)
          columns.push([low, high])
          const what = c === '(' ? `A\u00a0( opens for certain. Both go up, to ${low} and ${high}.` : c === ')' ? `A\u00a0) closes for certain. The highest goes down to ${high}, ${cut ? 'the lowest cannot fall below 0 and stays there.' : `the lowest to ${low}.`}` : `The blot may open, so the highest goes up to ${high}. It may close, ${cut ? 'but the lowest is 0 already and stays there.' : `so the lowest goes down to ${low}.`}`
          yield draw([c === '(' ? 'open' : c === ')' ? 'close' : 'blot', ...(cut ? ['cut'] : [])], what, { now: ends(i + 1), kept: old(i + 1) })
        }
        const [low, high] = columns[n], fine = low === 0
        yield draw('end', fine ? `At the end every number from 0 to ${high} is possible, so 0 is too. The answer is true.` : `At the end at least ${low} ${low === 1 ? 'is' : 'are'} open, whatever the blots mean. The answer is false.`, { kept: old(n), ...(fine ? { good: [[0, n]] } : { bad: ends(n) }) })
        return fine
      },
      code: {
        python: `
def can_be_in_order(row):
    low = high = 0                                 #@ begin
    for sign in row:
        if sign == "(":
            low, high = low + 1, high + 1          #@ open
        elif sign == ")":
            low, high = low - 1, high - 1          #@ close
        else:
            low, high = low - 1, high + 1          #@ blot
        if high < 0:
            return False                           #@ none
        if low < 0:
            low = 0                                #@ cut
    return low == 0                                #@ end
`,
        js: `
function canBeInOrder(row) {
  let low = 0, high = 0;                           //@ begin
  for (const sign of row) {
    if (sign === "(") { low++; high++; }           //@ open
    else if (sign === ")") { low--; high--; }      //@ close
    else { low--; high++; }                        //@ blot
    if (high < 0) return false;                    //@ none
    if (low < 0) low = 0;                          //@ cut
  }
  return low === 0;                                //@ end
}
`,
        java: `
class Solution {
  static boolean canBeInOrder(String row) {
    int low = 0, high = 0;                         //@ begin
    for (int i = 0; i < row.length(); i++) {
      char sign = row.charAt(i);
      if (sign == '(') { low++; high++; }          //@ open
      else if (sign == ')') { low--; high--; }     //@ close
      else { low--; high++; }                      //@ blot
      if (high < 0) return false;                  //@ none
      if (low < 0) low = 0;                        //@ cut
    }
    return low == 0;                               //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool canBeInOrder(const string& row) {
  int low = 0, high = 0;                           //@ begin
  for (char sign : row) {
    if (sign == '(') { low++; high++; }            //@ open
    else if (sign == ')') { low--; high--; }       //@ close
    else { low--; high++; }                        //@ blot
    if (high < 0) return false;                    //@ none
    if (low < 0) low = 0;                          //@ cut
  }
  return low == 0;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only asks whether there are enough blots',
      js: `
function canBeInOrder(row) {
  const count = (c) => row.split(c).length - 1;
  return Math.abs(count("(") - count(")")) <= count("*");
}
`,
    },
    {
      name: 'Lets a blot close whenever something is open',
      js: `
function canBeInOrder(row) {
  let open = 0;
  for (const sign of row) {
    if (sign === "(") open++;
    else if (sign === ")") open--;
    else if (open > 0) open--;
    if (open < 0) return false;
  }
  return open === 0;
}
`,
    },
    {
      name: 'Leaves the lowest number below zero',
      js: `
function canBeInOrder(row) {
  let low = 0, high = 0;
  for (const sign of row) {
    low += sign === "(" ? 1 : -1;
    high += sign === ")" ? -1 : 1;
    if (high < 0) return false;
  }
  return low <= 0;
}
`,
    },
    {
      name: 'Does not look at what is still open at the end',
      js: `
function canBeInOrder(row) {
  let high = 0;
  for (const sign of row) {
    high += sign === ")" ? -1 : 1;
    if (high < 0) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the blots', text: 'It is not enough that there are as many blots as missing partners. A blot can close only what stands before it and open only for what comes after it.', wrong: 'Only asks whether there are enough blots', shows: { row: '*(' } },
    { title: 'Deciding at the blot at once', text: 'When you come to a blot, you do not know yet what will be needed. If it closes a bracket now, a\u00a0) further right may find nothing. Keep all possibilities open.', wrong: 'Lets a blot close whenever something is open', shows: { row: '(*)' } },
    { title: 'Leaving the lowest number at -1', text: 'A lowest number of -1 stands for a way of reading that has failed already. If it stays, the next\u00a0( brings it to 0, and a\u00a0( without a partner looks closed.', wrong: 'Leaves the lowest number below zero', shows: { row: '(**(' } },
    { title: 'Forgetting the end', text: 'That no\u00a0) comes too early is only half of the rule. Every\u00a0( must be closed as well, so the lowest number has to be 0 when the row is over.', wrong: 'Does not look at what is still open at the end', shows: { row: '((*' } },
  ],
  questions: [
    { q: 'Why is there never a gap between the lowest and the highest number?', a: 'It begins with 0 alone. A bracket moves all numbers by the same step, so no gap appears. A blot lets every number also go one up and one down, which only makes the band wider. And what is cut off lies below 0, at its lower end.' },
    { q: 'How do I find out what each blot has to be?', a: 'Keep two stacks, one with the places of the\u00a0(, one with the places of the blots. A\u00a0) takes a\u00a0( if there is one, otherwise a blot, which then is a\u00a0(. At the end each\u00a0( that is left needs a blot further right, which then is a\u00a0). All other blots are nothing.' },
    { q: 'Can it be done with two walks?', a: 'Yes. Read from the left and take every blot for a\u00a0(: no\u00a0) may be without a partner. Then read from the right and take every blot for a\u00a0): no\u00a0( may be without one. If both walks go through, there is a way that works for both sides at once.' },
    { q: 'What if a blot has to be a bracket and cannot be nothing?', a: 'Then the number changes by one at every sign, so the possible numbers are all even or all odd. Between two of them there is a gap of 2, but the two ends still say it all. Only the cut changes: from 0 a blot can only open, so the lowest goes to 1 there.' },
  ],
  related: ['are-the-brackets-closed-properly', 'fewest-brackets-to-add', 'match-with-star-and-question-mark'],
}
