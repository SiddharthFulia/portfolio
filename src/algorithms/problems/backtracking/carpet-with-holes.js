const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const rounds_ = (n) => (n === 1 ? '1 round' : `${n} rounds`)
const rows_ = (n) => (n === 1 ? '1 row' : `${n} rows`)
function grown(pattern, rounds) {
  let carpet = ['#']
  for (let i = 0; i < rounds; i++) carpet = pattern.flatMap((row) => carpet.map((line) => [...row].map((x) => (x === '#' ? line : '.'.repeat(line.length))).join('')))
  return carpet
}
const PATTERN = { type: 'grid', look: 'map', label: 'pattern' }
const CARPET = { type: 'grid', look: 'map', label: 'carpet' }
const show = (rows, tone = {}) => ({ rows: rows.map((row) => [...row]), tone })
const cells = (rows, cols) => rows.flatMap((r) => cols.map((c) => [r, c]))
// Of these rows, the fields with wool
const wool = (carpet, rows) => rows.flatMap((r) => [...(carpet[r] ?? '')].flatMap((x, c) => (x === '#' ? [[r, c]] : [])))
// What is not woven yet is drawn pale
const pale = (from, side) => cells(upTo(side - from).map((i) => from + i), upTo(side))
// A pattern by chance, with at least one field of wool
function drawn(r, k, wool) {
  const rows = upTo(k).map(() => upTo(k).map(() => (r.chance(wool) ? '#' : '.')))
  rows[r.int(0, k - 1)][r.int(0, k - 1)] = '#'
  return rows.map((row) => row.join(''))
}

export default {
  rank: 18008,
  title: 'Carpet with holes',
  known: ['fractal'],
  also: ['fractal pattern', 'self-similar pattern', 'replace each cell by the pattern', 'pattern within a pattern'],
  level: 'easy',
  sections: ['matrices', 'strings'],
  parts: { backtracking: 'recursion' },
  tags: ['recursion', 'divide and conquer', 'matrix'],
  topics: ['arrays'],
  about: 'A weaver puts a small pattern into each field of itself, again and again. Draw the carpet that comes out after a few rounds.',

  task: [
    'A weaver has drawn a small square `pattern`. A `#` is a field with wool, a `.` is a hole.',
    'Her carpet begins as one single field with wool. In each round all fields are replaced at the same time: a field with wool becomes the whole pattern, and a hole becomes a hole of the same size as the pattern. So with a pattern of 3 rows the carpet has 1 row at first, then 3, then 9, then 27.',
    'Return the carpet after `rounds` rounds, as a list of its rows from top to bottom.',
  ],
  call: {
    name: 'weave',
    takes: {
      pattern: { type: 'string[]', label: 'Rows of the pattern', least: 2, upTo: 5, most: 3 },
      rounds: { type: 'int', label: 'Rounds', min: 0, max: 9, most: 3 },
    },
    gives: 'string[]',
    valid({ pattern, rounds }) {
      const k = pattern.length
      if (pattern.some((row) => row.length !== k)) return `Rows of the pattern: it has to be a square, so each row needs ${k} letters.`
      if (pattern.some((row) => /[^#.]/.test(row))) return 'Rows of the pattern: only # for wool and . for a hole.'
      if (k ** rounds > 729) return `After ${rounds_(rounds)} this carpet would have ${(k ** rounds).toLocaleString('en-US')} rows. 729 are allowed.`
    },
  },
  examples: [
    {
      in: { pattern: ['##.', '#.#', '###'], rounds: 2 },
      out: ['##.##....', '#.##.#...', '######...', '##....##.', '#.#...#.#', '###...###', '##.##.##.', '#.##.##.#', '#########'],
      why: 'After one round the carpet is the pattern itself. In the second round its 7 fields with wool become 7 small patterns, and its 2 holes become holes of 3 by 3.',
    },
    { in: { pattern: ['#.', '##'], rounds: 3 }, out: ['#.......', '##......', '#.#.....', '####....', '#...#...', '##..##..', '#.#.#.#.', '########'], why: 'The side doubles three times, from 1 to 8. The quarter at the top right is one large hole.' },
    { in: { pattern: ['.#', '.#'], rounds: 0 }, out: ['#'], why: 'No round was woven, so the carpet is still the single field from the beginning. The pattern has not been used yet.' },
  ],
  limits: [
    { is: 'A pattern of 2 to 5 rows', so: 'The side is not always 3, so take it from the pattern.' },
    { is: '0 to 9 rounds', so: 'With 0 rounds the answer is one field with wool, whatever the pattern looks like.' },
    { is: 'At most 729 rows in the carpet', met: ({ pattern, rounds }) => pattern.length ** rounds === 729, so: 'That makes up to 531,441 fields. Each of them has to be written once, so nobody can be much quicker than that.' },
  ],
  hints: [
    'How does the carpet after 2 rounds look if you stand far away and see only its large squares? Where have you seen this picture before?',
    'Suppose somebody gives you the carpet after one round fewer. How do you get the whole one from copies of it?',
    'Or take one single field in row r and column c. Which field of the pattern was it in the last round, and in which field did this small pattern stand one round earlier? Dividing by the side of the pattern tells you both.',
  ],
  asks: {
    views: { pattern: PATTERN, carpet: CARPET },
    *steps({ pattern }) {
      const one = grown(pattern, 1), two = grown(pattern, 2)
      yield { say: 'The pattern has wool in 7 fields and a hole in 2. The carpet begins as one field with wool.', pattern: show(pattern), carpet: show(['#']) }
      yield { say: 'Round 1: the single field becomes the whole pattern.', pattern: show(pattern), carpet: show(one, { now: wool(one, upTo(3)) }) }
      yield { say: 'Round 2: this field with wool at the top left becomes a small pattern of its own.', pattern: show(pattern, { now: [[0, 0]] }), carpet: show(two, { now: wool(two, upTo(3)).filter(([, c]) => c < 3) }) }
      yield { say: 'The hole in the middle becomes a hole of 3 by 3 fields. No wool ever comes back into it.', pattern: show(pattern, { bad: [[1, 1]] }), carpet: show(two, { bad: cells([3, 4, 5], [3, 4, 5]) }) }
      yield { say: 'All 9 fields are replaced in the same round. Return the 9 rows of this carpet.', pattern: show(pattern), carpet: show(two) }
    },
  },
  hidden: [
    { name: 'One round', in: { pattern: ['#..', '.#.', '##.'], rounds: 1 }, breaks: 'Weaving one round too many. After the first one the carpet is the pattern and nothing else.', catches: ['Mixes up rows and columns'] },
    { name: 'No round, a large pattern', in: { pattern: ['#..#', '....', '....', '#..#'], rounds: 0 }, breaks: 'Returning the pattern, or four holes. Before the first round there is one field with wool.', catches: ['Takes the pattern for no round'] },
    { name: 'No round, no wool in the pattern', in: { pattern: ['..', '..'], rounds: 0 }, breaks: 'Expecting holes only, because the pattern has nothing else. It was not used in any round, so the field with wool is still there.', catches: ['Takes the pattern for no round'] },
    { name: 'A hole at the top left', in: { pattern: ['.#', '##'], rounds: 2 }, breaks: 'Dividing row and column until both are 0, and then stopping. The large square at the top left is a hole too, and nobody has looked at it.', catches: ['Stops when row and column are 0'] },
    { name: 'Wool on one side', in: { pattern: ['..', '##'], rounds: 3 }, breaks: 'Mixing up rows and columns. Turned over, the wool would be a column on the right.', catches: ['Mixes up rows and columns', 'Looks at the last round only'] },
    { name: 'Nothing but holes', in: { pattern: ['..', '..'], rounds: 2 }, breaks: 'Skipping rows without wool. The carpet still has 4 rows of 4 holes.' },
    { name: 'No hole at all', in: { pattern: ['###', '###', '###'], rounds: 2 }, breaks: 'Expecting a hole in the middle because carpets like this often have one. Here all 81 fields have wool.' },
    { name: 'Four fields wide', in: { pattern: ['#..#', '.##.', '.#..', '####'], rounds: 2 }, breaks: 'A fixed side of 3. With four rows in the pattern the carpet has 16.', catches: ['Looks at the first round only', 'Mixes up rows and columns'] },
    { name: 'Six rounds of three', make: (r) => ({ pattern: drawn(r, 3, 0.75), rounds: 6 }), breaks: 'Looking at the large squares only, or at the small ones only. Here there are holes of six sizes, from 1 to 243 fields wide.', catches: ['Looks at the first round only', 'Looks at the last round only'] },
    { name: 'Nine rounds of two', make: () => ({ pattern: ['.#', '#.'], rounds: 9 }), breaks: 'Giving up after a fixed number of rounds. Nine are allowed, and the carpet has 512 rows.', catches: ['Stops when row and column are 0'] },
    { name: 'Four rounds of five', make: (r) => ({ pattern: drawn(r, 5, 0.7), rounds: 4 }), breaks: 'Mixing up rows and columns in a pattern that is not the same on both sides of its slanting line.', catches: ['Mixes up rows and columns'] },
    { name: 'Six rounds, wool everywhere', make: () => ({ pattern: ['###', '###', '###'], rounds: 6 }), breaks: 'Going over the whole carpet again for each field that is replaced. There are 531,441 fields.' },
  ],
  random: (r) => { const k = r.int(2, 3); return { pattern: drawn(r, k, r.pick([0.4, 0.7, 0.85])), rounds: k === 2 ? r.int(0, 3) : r.int(0, 2) } },

  approaches: [
    {
      id: 'ask-each-field',
      name: 'Ask each field about all its sizes',
      time: 'O(s² · r)', space: 'O(1)', growth: false,
      cost: 's is the side of the finished carpet and r the number of rounds. For 729 rows and 6 rounds that is at most 3.2 million looks at the pattern. The space is without the answer.',
      idea: [
        'Look at one field in row y and column x. In the last round it was part of a small pattern, and the remainders of y and x by the side k tell which part. If this part is a hole, the field is a hole.',
        'If not, look at the round before. There the whole small pattern was one field, in row y // k and column x // k, rounded down. Ask the same again, until all rounds have been asked.',
        'Ask exactly as many times as there are rounds, also when y and x are 0 already. The field at the top left of the pattern may be a hole.',
      ],
      right: 'A field has wool if it never was part of a hole, in no round. Each round is asked once, from the last back to the first. One hole among them is enough, because nothing is ever woven into a hole again.',
      use: 'When you want to know only some fields of a huge carpet. After 30 rounds it could never be drawn, but each field is still known after 30 looks.',
      views: { pattern: PATTERN, carpet: CARPET },
      *steps({ pattern, rounds }) {
        const k = pattern.length, side = k ** rounds, carpet = grown(pattern, rounds), told = new Set()
        const blank = (upToRow) => carpet.map((row, r) => (r < upToRow ? row : ' '.repeat(side)))
        yield { at: 'begin', say: `A pattern with ${k} rows and ${rounds_(rounds)}: the carpet has ${rounds ? `${upTo(rounds).map(() => k).join(' · ')}${rounds > 1 ? ` = ${side}` : ''}` : '1'} ${side === 1 ? 'row' : 'rows'}. Ask each field.`, vars: { k, side }, pattern: show(pattern), carpet: show(blank(0), { gone: pale(0, side) }) }
        for (let r = 0; r < side; r++) {
          // One hole of each size is explained, the first that comes
          for (let c = 0; c < side; c++) {
            let y = r, x = c, size = 1, turn = 1
            while (turn <= rounds && pattern[y % k][x % k] === '#') { y = Math.floor(y / k); x = Math.floor(x / k); size *= k; turn++ }
            if (turn > rounds || told.has(size)) continue
            told.add(size)
            const top = y * size, left = x * size, square = cells(upTo(size).map((i) => top + i), upTo(size).map((i) => left + i))
            yield { at: ['look', 'hole'], say: `Row ${r}, column ${c}: ${turn === 1 ? 'in' : `${turn === 2 ? 'wool in the last round' : `wool in the last ${turn - 1} rounds`}, but ${turn === rounds ? 'in the first one' : 'in the one before'}`}${turn === 1 ? ' the last round' : ''} it was row ${y % k}, column ${x % k} of the pattern, and that is a hole${size > 1 ? ` of ${size} by ${size}` : ''}.`, vars: { r, c }, pattern: show(pattern, { bad: [[y % k, x % k]] }), carpet: show(blank(r), { bad: square, now: [[r, c]], gone: pale(r, side).filter((q) => !square.some((z) => z.join() === q.join())) }) }
          }
          const holes = [...carpet[r]].filter((x) => x === '.').length
          yield { at: 'line', say: `Row ${r} is done: ${holes === side ? 'holes only' : holes ? `${side - holes} with wool, ${holes === 1 ? '1 hole' : `${holes} holes`}` : 'wool everywhere'}.`, vars: { r }, pattern: show(pattern), carpet: show(blank(r + 1), { now: wool(carpet, [r]), gone: pale(r + 1, side) }) }
        }
        yield { at: 'end', say: `All ${side === 1 ? 'of it, one field,' : `${side * side} fields`} ${side === 1 ? 'was' : 'were'} asked. Return the ${rows_(side)}.`, vars: {}, pattern: show(pattern), carpet: show(carpet) }
        return carpet
      },
      code: {
        python: `
def weave(pattern, rounds):
    k = len(pattern)
    side = k ** rounds
    carpet = []                                           #@ begin
    for r in range(side):
        line = []
        for c in range(side):
            y, x, field = r, c, '#'
            for _ in range(rounds):
                if pattern[y % k][x % k] == '.':          #@ look
                    field = '.'                           #@ hole
                    break
                y, x = y // k, x // k
            line.append(field)
        carpet.append(''.join(line))                      #@ line
    return carpet                                         #@ end
`,
        js: `
function weave(pattern, rounds) {
  const k = pattern.length, side = k ** rounds;
  const carpet = [];                                      //@ begin
  for (let r = 0; r < side; r++) {
    let line = '';
    for (let c = 0; c < side; c++) {
      let y = r, x = c, field = '#';
      for (let i = 0; i < rounds; i++) {
        if (pattern[y % k][x % k] === '.') {              //@ look
          field = '.';                                    //@ hole
          break;
        }
        y = Math.floor(y / k);
        x = Math.floor(x / k);
      }
      line += field;
    }
    carpet.push(line);                                    //@ line
  }
  return carpet;                                          //@ end
}
`,
        java: `
class Solution {
  static String[] weave(String[] pattern, int rounds) {
    int k = pattern.length, side = 1;
    for (int i = 0; i < rounds; i++) side *= k;
    String[] carpet = new String[side];                   //@ begin
    for (int r = 0; r < side; r++) {
      StringBuilder line = new StringBuilder();
      for (int c = 0; c < side; c++) {
        int y = r, x = c;
        char field = '#';
        for (int i = 0; i < rounds; i++) {
          if (pattern[y % k].charAt(x % k) == '.') {      //@ look
            field = '.';                                  //@ hole
            break;
          }
          y /= k;
          x /= k;
        }
        line.append(field);
      }
      carpet[r] = line.toString();                        //@ line
    }
    return carpet;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> weave(const vector<string>& pattern, int rounds) {
  int k = pattern.size(), side = 1;
  for (int i = 0; i < rounds; i++) side *= k;
  vector<string> carpet;                                  //@ begin
  for (int r = 0; r < side; r++) {
    string line;
    for (int c = 0; c < side; c++) {
      int y = r, x = c;
      char field = '#';
      for (int i = 0; i < rounds; i++) {
        if (pattern[y % k][x % k] == '.') {               //@ look
          field = '.';                                    //@ hole
          break;
        }
        y /= k;
        x /= k;
      }
      line += field;
    }
    carpet.push_back(line);                               //@ line
  }
  return carpet;                                          //@ end
}
`,
      },
    },
    {
      id: 'smaller-carpet',
      name: 'Put the smaller carpet into the pattern',
      time: 'O(s²)', space: 'O(s²)', growth: false,
      cost: 's is the side of the finished carpet. Its fields are copied row by row, and all smaller carpets together have at most a third as many fields as the last one.',
      idea: [
        'From far away the carpet looks like the pattern: where the pattern has wool, there is a complete carpet with one round fewer, and where it has a hole, there is a hole of that size.',
        'So the function asks itself for the carpet with one round fewer. Then it goes through the rows of the pattern, and for each of them through the rows of the smaller carpet. For each `#` it takes this row, for each `.` a row of dots of the same length.',
        'With 0 rounds there is nothing to ask for: the answer is one field with wool. That is where the calls end.',
      ],
      right: 'The first round puts the pattern in place of the single field, and from then on each of its fields grows on its own. A field with wool has the remaining rounds before it and becomes exactly the smaller carpet, a hole stays one. So the whole is the pattern, filled with smaller carpets.',
      use: 'Whenever a whole consists of smaller copies of itself: solve the smaller one once, and use the result as often as it is needed.',
      views: { pattern: PATTERN, carpet: CARPET },
      *steps({ pattern, rounds }) {
        const k = pattern.length, final = k ** rounds
        // While it is built, a carpet stands in a frame of its own full size
        const framed = (rows, side) => upTo(side).map((r) => rows[r] ?? ' '.repeat(side))
        for (let left = rounds; left > 0; left--) yield { at: 'ask', say: `${left === 1 ? '1 round is' : `${left} rounds are`} asked for. First get the carpet with ${left - 1}.`, vars: { rounds: left }, pattern: show(pattern), carpet: show(framed([], k ** left), { gone: pale(0, k ** left) }) }
        let carpet = ['#']
        yield { at: 'one', say: `With 0 rounds the carpet is one field with wool.${rounds ? ' Now the waiting calls go on.' : ' Return it.'}`, vars: { rounds: 0 }, pattern: show(pattern), carpet: show(carpet, { good: [[0, 0]] }) }
        for (let now = 1; now <= rounds; now++) {
          const small = carpet, size = small.length, out = []
          for (const [i, row] of pattern.entries()) {
            out.push(...small.map((line) => [...row].map((x) => (x === '#' ? line : '.'.repeat(size))).join('')))
            const copies = [...row].filter((x) => x === '#').length, holes = k - copies
            yield { at: 'join', say: `Round ${now}, row ${i} of the pattern: ${[copies && `${copies === 1 ? 'one copy' : `${copies} copies`} of the smaller carpet`, holes && `${holes === 1 ? 'one hole' : `${holes} holes`}${size > 1 ? ` of ${size} by ${size}` : ''}`].filter(Boolean).join(' and ')}.`, vars: { rounds: now }, pattern: show(pattern, { now: cells([i], upTo(k)) }), carpet: show(framed(out, size * k), { now: wool(out, upTo(size).map((j) => i * size + j)), gone: pale(out.length, size * k) }) }
          }
          carpet = out
        }
        if (rounds) yield { at: 'end', say: `The carpet with ${rounds_(rounds)} has ${final} rows. Return them.`, vars: { rounds }, pattern: show(pattern), carpet: show(carpet) }
        return carpet
      },
      code: {
        python: `
def weave(pattern, rounds):
    if rounds == 0:
        return ['#']                                      #@ one
    small = weave(pattern, rounds - 1)                    #@ ask
    hole = '.' * len(small)
    carpet = []
    for row in pattern:
        for line in small:
            parts = [line if field == '#' else hole for field in row]   #@ join
            carpet.append(''.join(parts))                 #@ join
    return carpet                                         #@ end
`,
        js: `
function weave(pattern, rounds) {
  if (rounds === 0) return ['#'];                         //@ one
  const small = weave(pattern, rounds - 1);               //@ ask
  const hole = '.'.repeat(small.length);
  const carpet = [];
  for (const row of pattern) {
    for (const line of small) {
      const parts = [...row].map((field) => (field === '#' ? line : hole));   //@ join
      carpet.push(parts.join(''));                        //@ join
    }
  }
  return carpet;                                          //@ end
}
`,
        java: `
class Solution {
  static String[] weave(String[] pattern, int rounds) {
    if (rounds == 0) return new String[] {"#"};           //@ one
    String[] small = weave(pattern, rounds - 1);          //@ ask
    String hole = ".".repeat(small.length);
    String[] carpet = new String[pattern.length * small.length];
    int filled = 0;
    for (String row : pattern) {
      for (String line : small) {
        StringBuilder parts = new StringBuilder();
        for (char field : row.toCharArray()) parts.append(field == '#' ? line : hole);   //@ join
        carpet[filled++] = parts.toString();              //@ join
      }
    }
    return carpet;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<string> weave(const vector<string>& pattern, int rounds) {
  if (rounds == 0) return {"#"};                          //@ one
  vector<string> small = weave(pattern, rounds - 1);      //@ ask
  string hole(small.size(), '.');
  vector<string> carpet;
  for (const string& row : pattern) {
    for (const string& line : small) {
      string parts;
      for (char field : row) parts += field == '#' ? line : hole;   //@ join
      carpet.push_back(parts);                            //@ join
    }
  }
  return carpet;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the pattern for no round',
      js: `
function weave(pattern, rounds) {
  if (rounds < 2) return pattern;
  const small = weave(pattern, rounds - 1), hole = '.'.repeat(small.length);
  return pattern.flatMap((row) => small.map((line) => [...row].map((x) => (x === '#' ? line : hole)).join('')));
}
`,
    },
    ...[
      ['Mixes up rows and columns', { look: 'pattern[x % k][y % k]' }],
      ['Stops when row and column are 0', { loop: 'while (y > 0 || x > 0)' }],
      ['Looks at the last round only', { loop: 'for (let i = 0; i < Math.min(rounds, 1); i++)' }],
      ['Looks at the first round only', { start: 'let y = Math.floor(r * k / side), x = Math.floor(c * k / side);', loop: 'for (let i = 0; i < Math.min(rounds, 1); i++)' }],
    ].map(([name, { look = 'pattern[y % k][x % k]', loop = 'for (let i = 0; i < rounds; i++)', start = 'let y = r, x = c;' }]) => ({
      name,
      js: `
function weave(pattern, rounds) {
  const k = pattern.length, side = k ** rounds, carpet = [];
  for (let r = 0; r < side; r++) {
    let line = '';
    for (let c = 0; c < side; c++) {
      let field = '#';
      ${start}
      ${loop} {
        if (${look} === '.') field = '.';
        y = Math.floor(y / k);
        x = Math.floor(x / k);
      }
      line += field;
    }
    carpet.push(line);
  }
  return carpet;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Ending the calls one round too early', text: 'It is tempting to stop at the pattern itself, because it is given. But the pattern is the carpet after one round, not after none. With 0 rounds the answer is one field, and that is also the better place for the calls to end.', wrong: 'Takes the pattern for no round', shows: { pattern: ['##', '.#'], rounds: 0 } },
    { title: 'Stopping when nothing is left to divide', text: 'Row 0 and column 0 stay 0 when they are divided, so it looks as if all was said. But each round still has to be asked: the field at the top left of the pattern may be a hole, and then a whole corner is missing.', wrong: 'Stops when row and column are 0', shows: { pattern: ['.#', '##'], rounds: 1 } },
    { title: 'Holes of one size only', text: 'The remainder tells where a field lies in its small pattern, and nothing about the larger squares. With that alone the same small pattern stands everywhere, also where there should be a large hole.', wrong: 'Looks at the last round only', shows: { pattern: ['##', '#.'], rounds: 2 } },
    { title: 'Row and column in the wrong order', text: '`pattern[y][x]` is row first, then column. In a pattern that is equal on both sides of its slanting line nobody notices when they are exchanged, in any other one the carpet is turned over.', wrong: 'Mixes up rows and columns', shows: { pattern: ['#.', '#.'], rounds: 1 } },
  ],
  questions: [
    { q: 'How many fields of the carpet have wool?', a: 'If the pattern has w fields with wool, each round makes w times as many. So there are w to the power of the rounds: 7 · 7 = 49 in the first example. You can say that without drawing anything.' },
    { q: 'Does the carpet get thinner and thinner?', a: 'Yes, as soon as the pattern has a single hole. With 7 of 9 fields, 78 of 100 have wool after one round, 22 of 100 after six, and nearly nothing after thirty.' },
    { q: 'Is the order of the rounds important?', a: 'No. You can put the pattern into each field of the smaller carpet, or the smaller carpet into each field of the pattern. Both give the same picture, and the second needs only whole rows that are copied.' },
    { q: 'Would a loop do instead of calls?', a: 'Yes. Begin with one field and repeat the joining as many times as there are rounds. The function goes down to 0 first and does the same joining on the way back.' },
  ],
  related: ['move-a-tower-of-disks', 'sign-in-a-row-that-grows-by-its-opposite', 'swap-rows-and-columns'],
}
