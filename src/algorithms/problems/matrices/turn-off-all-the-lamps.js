const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const ABC = 'abcdefgh'
const around = (r, c) => [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]
// Which lamps are on after these presses, if all were off before
const after = (press) => press.map((row, r) => [...row].map((_, c) => around(r, c).reduce((x, [i, k]) => x ^ (+(press[i]?.[k] ?? 0)), 0)).join(''))
const rolledBoard = (r, rows, cols, share = 0.5) => range(0, rows).map(() => range(0, cols).map(() => (r.chance(share) ? '1' : '0')).join(''))
// A first row runs down: each lamp is put right by the one below it. The row under the last one shows what is left
const fall = (lamps, first) => {
  const press = [first]
  lamps.forEach((row, r) => press.push(first.map((_, c) => +row[c] ^ press[r][c] ^ (press[r - 1]?.[c] ?? 0) ^ (press[r][c - 1] ?? 0) ^ (press[r][c + 1] ?? 0))))
  return press
}
// A sum of letters: bit c for the letter of column c, the highest bit for the 1
const spelled = (x, cols) => `${[...ABC].slice(0, cols).filter((_, c) => (x >> c) & 1).join('')}${(x >> cols) & 1 ? '1' : ''}` || '0'
const plus = (x, cols) => [...spelled(x, cols)].join(' + ')
const RUN_DOWN = {
  python: `
def run_down(lamps, first):
    rows, cols = len(lamps), len(first)
    press = [first] + [[0] * cols for _ in range(rows)]
    for r in range(rows):
        here, above, below = press[r], press[r - 1] if r else [0] * cols, press[r + 1]
        for c in range(cols):
            x = here[c] ^ above[c] ^ (lamps[r][c] == "1")            #@ fall
            if c > 0:
                x ^= here[c - 1]                     #@ fall
            if c < cols - 1:
                x ^= here[c + 1]                     #@ fall
            below[c] = int(x)                        #@ fall
    return press
`,
  js: `
function runDown(lamps, first) {
  const rows = lamps.length, cols = first.length;
  const press = [first, ...lamps.map(() => new Uint8Array(cols))];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let x = press[r][c] ^ (lamps[r][c] === '1' ? 1 : 0);         //@ fall
      if (r > 0) x ^= press[r - 1][c];               //@ fall
      if (c > 0) x ^= press[r][c - 1];               //@ fall
      if (c < cols - 1) x ^= press[r][c + 1];        //@ fall
      press[r + 1][c] = x;                           //@ fall
    }
  }
  return press;
}
`,
  java: `
  static int[][] runDown(String[] lamps, int[] first) {
    int rows = lamps.length, cols = first.length;
    int[][] press = new int[rows + 1][cols];
    press[0] = first;
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int x = press[r][c] ^ (lamps[r].charAt(c) - '0');          //@ fall
        if (r > 0) x ^= press[r - 1][c];             //@ fall
        if (c > 0) x ^= press[r][c - 1];             //@ fall
        if (c < cols - 1) x ^= press[r][c + 1];      //@ fall
        press[r + 1][c] = x;                         //@ fall
      }
    }
    return press;
  }

  static String[] asText(int[][] press) {
    String[] out = new String[press.length - 1];
    for (int r = 0; r < out.length; r++) {
      StringBuilder row = new StringBuilder();
      for (int x : press[r]) row.append(x);
      out[r] = row.toString();
    }
    return out;
  }
`,
  cpp: `
vector<string> runDown(const vector<string>& lamps, const string& first) {
  int rows = lamps.size(), cols = first.size();
  vector<string> press(rows + 1, string(cols, '0'));
  press[0] = first;
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int x = press[r][c] ^ lamps[r][c];             //@ fall
      if (r > 0) x ^= press[r - 1][c] - '0';         //@ fall
      if (c > 0) x ^= press[r][c - 1] - '0';         //@ fall
      if (c < cols - 1) x ^= press[r][c + 1] - '0';  //@ fall
      press[r + 1][c] = '0' + x;                     //@ fall
    }
  }
  return press;
}
`,
}
// The equations for the first row in JavaScript, with the parts exchanged in which the wrong ones differ
const solved = ({ free = 'continue;', rest = 'if (table.slice(done).some((x) => x)) return [];', every = 'k !== done', final = '' }) => `
function switchOff(lamps) {
  const rows = lamps.length, cols = lamps[0].length;
  let above = Array(cols).fill(0n), here = above.map((_, c) => 1n << BigInt(c));
  const lit = 1n << BigInt(cols);
  for (const row of lamps) {
    const below = here.map((x, c) => above[c] ^ x ^ (here[c - 1] ?? 0n) ^ (here[c + 1] ?? 0n) ^ (row[c] === '1' ? lit : 0n));
    above = here;
    here = below;
  }
  const table = here, holds = [];
  let done = 0;
  for (let c = 0; c < cols; c++) {
    const bit = 1n << BigInt(c), i = table.findIndex((x, k) => k >= done && x & bit);
    if (i < 0) { ${free} }
    [table[done], table[i]] = [table[i], table[done]];
    for (let k = 0; k < cols; k++) if (${every} && table[k] & bit) table[k] ^= table[done];
    holds[done++] = c;
  }
  ${rest}
  const press = [Array(cols).fill(0)];
  holds.forEach((c, i) => { press[0][c] = table[i] & lit ? 1 : 0; });
  for (let r = 0; r < rows; r++) press.push(press[r].map((x, c) => x ^ +lamps[r][c] ^ (r ? press[r - 1][c] : 0) ^ (press[r][c - 1] ?? 0) ^ (press[r][c + 1] ?? 0)));
  ${final}
  return press.slice(0, rows).map((row) => row.join(''));
}
`

export default {
  rank: 24006,
  title: 'Turn off all the lamps',
  known: ['Gaussian elimination'],
  also: ['lights out puzzle', 'switch all lights off', 'chase the lights', 'linear equations modulo 2', 'toggle neighbours'],
  level: 'very hard',
  sections: ['bits', 'number-theory'],
  parts: { matrices: 'rotate-and-transform', bits: 'xor-with-more', 'number-theory': 'modular-arithmetic' },
  tags: ['matrix', 'bit tricks', 'remainders', 'maths'],
  topics: [],
  about: 'Each switch changes a lamp and its neighbours. Find the switches to press so that a whole hall goes dark, or say it cannot.',

  task: [
    'Lamps hang in rows under the roof of a hall, and under each of them is its switch. But the wires were mixed up: a switch changes its own lamp and also the lamps directly above, below, left and right of it. Lamps that were on go off, and lamps that were off go on.',
    'In `lamps` each text is one row, with `1` for a lamp that is on and `0` for one that is off. Choose switches so that all lamps are off at the end. Pressing one twice changes nothing, so each is pressed once or not at all, and the order does not matter.',
    'Return rows of the same size, with `1` for each switch that has to be pressed. If there are several ways, any of them is right. If there is none, return an empty list.',
  ],
  call: {
    name: 'switchOff',
    takes: { lamps: { type: 'string[]', label: 'Rows of lamps', least: 1, upTo: 999, most: 4 } },
    gives: 'string[]',
    valid({ lamps }) {
      const cols = lamps[0].length
      if (!cols || lamps.some((row) => row.length !== cols)) return 'Lamps: all rows need the same number of lamps, at least one.'
      if (cols > 999) return 'Lamps: at most 999 lamps in a row.'
      if (lamps.some((row) => /[^01]/.test(row))) return 'Lamps: use 1 for a lamp that is on and 0 for one that is off.'
    },
  },
  same: (got, want, { lamps }) => {
    if (!Array.isArray(got) || !want.length || !got.length) return Array.isArray(got) && got.length === want.length
    if (got.length !== lamps.length || got.some((row) => typeof row !== 'string' || row.length !== lamps[0].length || /[^01]/.test(row))) return false
    return after(got).every((row, r) => row === lamps[r])
  },
  examples: [
    { in: { lamps: ['000', '111', '110'] }, out: ['110', '001', '010'], why: 'Four switches. Look at the second lamp of the last row: it is changed once, by its own switch, and goes off. The first lamp of the first row is changed by its own switch and by the one beside it, so it stays off.' },
    { in: { lamps: ['10'] }, out: [], why: 'Both switches change both lamps. So the two are always changed together, and one of them stays on.' },
    { in: { lamps: ['11'] }, out: ['10'], why: 'One press of either switch is enough, so `01` is right as well.' },
  ],
  limits: [
    { is: '1 to 999 rows', so: 'The answer can have nearly a million switches. One equation for each of them would make a table of 125 billion bytes.' },
    { is: '1 to 999 lamps in a row', met: ({ lamps }) => lamps[0].length === 999, so: 'One row alone can be pressed in more ways than there are atoms in the world, so trying is no way out.' },
  ],
  hints: [
    'Suppose somebody has decided which switches of the first row are pressed. Look at the first lamp of that row: which switch can still change it?',
    'So the first row decides the second, the second decides the third, and so on. Only the lamps of the last row have nobody below who puts them right. What has to be true for them?',
    'Call the switches of the first row a, b, c and carry sums of these letters down. At the bottom you get one equation for each column, in which only odd and even count. Add one to another to get rid of letters, 64 of them at a time in one number.',
  ],
  asks: {
    views: { lamps: { type: 'grid', label: 'lamps: 1 is on', look: 'map' }, press: { type: 'grid', label: 'switches that are pressed', look: 'map' } },
    *steps({ lamps }) {
      const on = (list) => range(0, 9).map((i) => [Math.floor(i / 3), i % 3]).filter(([r, c]) => list[r][c] === '1')
      const draw = (say, now, pressed, tone = {}, last = []) => ({ say, lamps: { rows: now.map((row) => [...row]), top: range(0, 3), left: range(0, 3), tone }, press: { rows: pressed.map((row) => [...row]), top: range(0, 3), left: range(0, 3), tone: { now: last, good: on(pressed).filter((p) => `${p}` !== `${last[0]}`) } } })
      const minus = (list, more) => list.map((row, r) => [...row].map((x, c) => +x ^ +more[r][c]).join(''))
      const plans = [['100', '000', '000'], ['110', '000', '000'], ['110', '001', '000'], ['110', '001', '010']], places = [[0, 0], [0, 1], [1, 2], [2, 1]]
      yield draw('Nine lamps, five of them are on. Each has a switch of its own.', lamps, ['000', '000', '000'], { pair: on(lamps) })
      const says = ['Press the first switch. Its lamp and the two beside and below it change. Two go on, one goes off.', 'The next one changes four lamps. The first lamp is off again: the second change undoes the first.', 'Now the last switch of the second row. Its own lamp and the one above go off, those to the left and below go on.', 'And the middle switch of the last row. All lamps are off, so these four switches are an answer.']
      for (const [i, plan] of plans.entries()) yield draw(says[i], minus(lamps, after(plan)), plan, { now: around(...places[i]).filter(([r, c]) => r >= 0 && c >= 0 && r < 3 && c < 3), ...(i === 3 ? {} : { pair: on(minus(lamps, after(plan))) }) }, [places[i]])
    },
  },
  hidden: [
    { name: 'One lamp that is on', in: { lamps: ['1'] }, breaks: 'Asking only the lamps below for help. Here is no row below, so the switch of the lamp itself has to do it.', catches: ['Presses nothing in the first row'] },
    { name: 'One lamp that is off', in: { lamps: ['0'] }, breaks: 'Returning an empty list because nothing has to be done. That would mean it is impossible, but pressing nothing is an answer.' },
    { name: 'Five in a row, the middle one', in: { lamps: ['00100'] }, breaks: 'Calling it impossible because the equations do not fix every switch. They leave one free here, so there are two answers.', catches: ['Gives up when the equations leave a choice', 'Presses nothing in the first row'] },
    { name: 'Five in a row, the one beside it', in: { lamps: ['00010'] }, breaks: 'Returning switches although one equation says 0 = 1. Each switch changes an even number of the lamps 1, 2, 4 and 5, and one of these is on.', catches: ['Never notices that it is impossible'] },
    { name: 'A column of four', in: { lamps: ['1', '1', '0', '1'] }, breaks: 'Pressing every lamp that is on, from top to bottom. The next press lights lamps again that were put right before.', catches: ['Presses each lamp that is still on'] },
    { name: 'Two rows of three', in: { lamps: ['001', '110'] }, breaks: 'Taking a switch that is left free for an impossible case. Two of the three in the first row can be chosen at will here.', catches: ['Gives up when the equations leave a choice'] },
    { name: 'Four by four, all on', in: { lamps: ['1111', '1111', '1111', '1111'] }, breaks: 'Waiting for one equation for each switch of the first row. With four by four lamps nothing is left of them, so every first row works.', catches: ['Gives up when the equations leave a choice'] },
    { name: 'Four by four, a corner', in: { lamps: ['1000', '0000', '0000', '0000'] }, breaks: 'Returning what the run down gives without a look at the last row. No first row puts all its lamps right here.', catches: ['Never notices that it is impossible'] },
    { name: 'Ten rows of nine', size: 10, make: (r, n) => ({ lamps: rolledBoard(r, n, Math.max(1, Math.min(9, n - 1))) }), breaks: 'Reading the answer off a table that is a staircase only. The letters further right still stand in the upper equations.', catches: ['Reads the answer off too early', 'Presses nothing in the first row'] },
    { name: 'Twenty rows of eight', size: 20, make: (r, n) => ({ lamps: after(rolledBoard(r, n, Math.min(8, n))) }), breaks: 'Wanting a single answer. This board was made by pressing switches, so it can be solved, and six switches of the first row stay free.', catches: ['Gives up when the equations leave a choice'] },
    { name: 'Largest size, all on', size: 999, make: 'worst', breaks: 'Trying the first rows one after the other. Each try takes a million steps, and there are 2 to the power of 999 tries.', catches: ['try-first-rows', 'Gives up when the equations leave a choice'] },
    { name: 'Largest size, by chance', size: 999, make: 'random', breaks: 'Stopping once all equations are used. 32 of them have no letter left, and with lamps by chance one of these surely says 0 = 1.', catches: ['try-first-rows', 'Never notices that it is impossible'] },
    { name: 'Largest size, it can be done', size: 999, make: (r, n) => ({ lamps: after(rolledBoard(r, n, n)) }), breaks: 'Taking the 32 switches that stay free for a sign that nothing works. This board was made by pressing switches, so it can be done.', catches: ['try-first-rows', 'Gives up when the equations leave a choice', 'Reads the answer off too early'] },
    { name: 'A single long row', size: 998, make: (r, n) => ({ lamps: after(rolledBoard(r, 1, n)) }), breaks: 'Solving from the left and calling the last column impossible. In a row of 998 lamps one switch is free, and two answers are right.', catches: ['try-first-rows', 'Gives up when the equations leave a choice'] },
    { name: 'A single high column', size: 999, make: (r, n) => ({ lamps: rolledBoard(r, n, 1) }), breaks: 'Taking the first switch for 0. In one column the first switch decides all 998 others, and only the last lamp tells whether it was right.' },
  ],
  random(r, n) {
    if (n) return { lamps: rolledBoard(r, n, n) }
    const rows = r.int(1, 4), cols = r.int(1, 4)
    return { lamps: r.chance(0.5) ? after(rolledBoard(r, rows, cols)) : rolledBoard(r, rows, cols) }
  },
  worst: (n) => ({ lamps: Array(n).fill('1'.repeat(n)) }),

  approaches: [
    {
      id: 'try-first-rows',
      name: 'Try every first row and let it run down',
      time: 'O(2^c · r · c)', space: 'O(r · c)', growth: false,
      cost: 'With c lamps in a row there are 2^c first rows, and each is carried down over all r · c lamps. With 10 columns these are 1,024 tries, with 30 already a billion.',
      idea: [
        'Decide on the switches of the first row. Then look at a lamp of that row. Its own switch and the two beside it are settled, so only the switch below it can still put it right. It has to be pressed if the lamp is on now, and must not be if it is off.',
        'So the second row is decided, then in the same way the third, and so on to the end. Below the last row there are no switches. If a lamp of the last row is still on, this first row was wrong. Then try the next one.',
      ],
      right: 'Every answer has some first row, and all of them are tried. After that nothing is a choice: each switch further down is the only one left that can change the lamp above it. So if an answer with this first row exists, the run down finds exactly that one, and if the last row is not dark, there is none.',
      use: 'By hand on the toy with five by five lamps, where 32 first rows are enough. Up to about 15 columns on a computer.',
      views: { lamps: { type: 'grid', label: 'lamps: 1 is on', look: 'map' }, press: { type: 'grid', label: 'switches, and what would be needed below' } },
      *steps({ lamps }) {
        const rows = lamps.length, cols = lamps[0].length, board = { rows: lamps.map((row) => [...row]), top: range(0, cols), left: range(0, rows) }
        const table = (press, known) => ({ rows: press.map((row, r) => (r <= known ? row : Array(cols).fill(''))), top: range(0, cols), left: [...range(0, rows), 'none'] })
        let first = Array(cols).fill(0), tried = 0
        const ones = (press, r) => range(0, cols).filter((c) => press[r][c]).map((c) => [r, c])
        for (;;) {
          const press = fall(lamps, first), left = press[rows], open = ones(press, rows), name = first.join('')
          tried++
          if (tried === 1) {
            yield { at: 'zero', say: 'Begin with a first row in which no switch is pressed.', vars: {}, lamps: board, press: { ...table(press, 0), tone: { now: range(0, cols).map((c) => [0, c]) } } }
            for (let r = 0; r < rows; r++) {
              const need = ones(press, r + 1), at = range(0, cols).map((c) => [r, c])
              if (r < rows - 1) yield { at: 'fall', say: `The lamps of row ${r} can only be changed from row ${r + 1} now. ${need.length ? `Still on there: column ${join(need.map(([, c]) => c))}. So press below ${need.length === 1 ? 'it' : 'them'}.` : 'All are off, so nothing is pressed.'}`, vars: {}, lamps: { ...board, tone: { now: at } }, press: { ...table(press, r + 1), tone: { now: at.map(([, c]) => [r + 1, c]), good: range(0, r + 1).flatMap((i) => ones(press, i)) } } }
            }
          }
          const last = range(0, rows).flatMap((r) => ones(press, r))
          if (!open.length) {
            yield { at: ['fall', 'dark'], say: `First row ${name}: no lamp of the last row is left on. ${tried === 1 ? 'The first try was right' : `Found after ${tried} tries`}.`, vars: {}, lamps: { ...board, tone: {} }, press: { ...table(press, rows), tone: { good: last } } }
            return press.slice(0, rows).map((row) => row.join(''))
          }
          const end = first.every((x) => x)
          const shown = { lamps: { ...board, tone: { bad: open.map(([, c]) => [rows - 1, c]) } }, press: { ...table(press, rows), tone: { pair: last, bad: open } } }
          yield { at: end ? ['fall', 'next'] : ['fall', 'next'], say: `First row ${name}: ${left.filter((x) => x).length === 1 ? 'a lamp' : `${open.length} lamps`} of the last row ${open.length === 1 ? 'stays' : 'stay'} on, and there is no switch below. ${end ? 'That was the last one to try.' : 'Try the next one.'}`, vars: {}, ...shown }
          if (end) { yield { at: 'never', say: `None of the ${tried} first rows works, so it is impossible.`, vars: {}, ...shown }; return [] }
          first = [...first]
          let c = 0
          while (first[c]) first[c++] = 0
          first[c] = 1
        }
      },
      code: {
        python: `
def switch_off(lamps):
    rows, cols = len(lamps), len(lamps[0])
    first = [0] * cols                               #@ zero
    while True:
        press = run_down(lamps, first[:])
        if not any(press[rows]):
            return ["".join(map(str, row)) for row in press[:rows]]      #@ dark
        c = 0                                        #@ next
        while c < cols and first[c]:                 #@ next
            first[c] = 0
            c += 1
        if c == cols:
            return []                                #@ never
        first[c] = 1

${RUN_DOWN.python}`,
        js: `
function switchOff(lamps) {
  const rows = lamps.length, cols = lamps[0].length;
  const first = new Uint8Array(cols);                //@ zero
  for (;;) {
    const press = runDown(lamps, first.slice());
    if (!press[rows].includes(1)) {
      return press.slice(0, rows).map((row) => row.join(''));      //@ dark
    }
    let c = 0;                                       //@ next
    while (c < cols && first[c]) first[c++] = 0;     //@ next
    if (c === cols) return [];                       //@ never
    first[c] = 1;
  }
}
${RUN_DOWN.js}`,
        java: `
class Solution {
  static String[] switchOff(String[] lamps) {
    int rows = lamps.length, cols = lamps[0].length();
    int[] first = new int[cols];                     //@ zero
    while (true) {
      int[][] press = runDown(lamps, first.clone());
      boolean dark = true;
      for (int x : press[rows]) dark &= x == 0;
      if (dark) return asText(press);                //@ dark
      int c = 0;                                     //@ next
      while (c < cols && first[c] == 1) first[c++] = 0;            //@ next
      if (c == cols) return new String[0];           //@ never
      first[c] = 1;
    }
  }
${RUN_DOWN.java}}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;
${RUN_DOWN.cpp}
vector<string> switchOff(const vector<string>& lamps) {
  int rows = lamps.size(), cols = lamps[0].size();
  string first(cols, '0');                           //@ zero
  while (true) {
    vector<string> press = runDown(lamps, first);
    if (press[rows].find('1') == string::npos) {
      press.pop_back();                              //@ dark
      return press;                                  //@ dark
    }
    int c = 0;                                       //@ next
    while (c < cols && first[c] == '1') first[c++] = '0';          //@ next
    if (c == cols) return {};                        //@ never
    first[c] = '1';
  }
}
`,
      },
    },
    {
      id: 'solve-for-the-first-row',
      name: 'Let letters run down and solve for them',
      time: 'O((r + c) · c² / 64)', space: 'O(r · c + c² / 64)', growth: false,
      cost: 'Each of the r · c lamps carries c letters, and 64 of them fit into one number. The table at the end has c equations, each is added to at most c others. For 999 by 999 that is about 80 million operations on whole numbers.',
      idea: [
        'All tries go the same way down, only the first row differs. So do not put in numbers: call the switches of the first row a, b, c. Each switch further down is then a sum of some of these letters, and perhaps a 1 for a lamp that is on. It is pressed if the sum is odd.',
        'At the bottom the lamps of the last row ask for a row that is not there. What they ask for has to be 0. That gives one equation for each column, and the letters are all that is unknown, 999 instead of a million.',
        'Solve them by adding equations, where a letter that comes twice vanishes. Take one equation with the letter a and add it to all others that have an a. Go on with b. A letter that no free equation has any more can be chosen: take 0. If an equation without letters says 1 = 0, no first row works.',
        'With the first row known, let it run down once more, now with numbers.',
      ],
      right: 'The sums are exact for every first row at once, because a press counts only as odd or even. So the last equations hold for a first row exactly when its run down leaves everything dark. Adding one equation to another can be undone by adding it again, so the table keeps exactly the same solutions all the time. In the end each letter stands either in a single equation, which names its value, or it is free. Whether a solution exists can be read off the equations without letters.',
      use: 'Whenever switches, colours or signs only count as odd or even, and a few of them decide all others.',
      views: { lamps: { type: 'grid', label: 'lamps: 1 is on', look: 'map' }, press: { type: 'grid', label: 'who decides about each switch' }, table: { type: 'grid', label: 'equations: each row has to be even', look: 'table' } },
      *steps({ lamps }) {
        const rows = lamps.length, cols = lamps[0].length, lit = 1 << cols, letters = [...ABC].slice(0, cols), line = range(0, cols)
        const board = { rows: lamps.map((row) => [...row]), top: line, left: range(0, rows) }
        const sums = [line.map((c) => 1 << c)]
        lamps.forEach((row, r) => sums.push(line.map((c) => sums[r][c] ^ (sums[r - 1]?.[c] ?? 0) ^ (sums[r][c - 1] ?? 0) ^ (sums[r][c + 1] ?? 0) ^ (+row[c] ? lit : 0))))
        const grid = (full, part = 0, tone = {}) => ({ rows: range(0, rows).map((r) => line.map((c) => (r < full || (r === full && c < part) ? spelled(sums[r][c], cols) : ''))), top: line, left: range(0, rows), tone })
        let table = [...sums[rows]]
        const shown = (tone = {}, empty = false) => ({ rows: table.map((x) => [...letters.map((_, c) => (empty ? '' : (x >> c) & 1)), empty ? '' : (x >> cols) & 1]), top: [...letters, '1'], left: line, tone })
        yield { at: 'name', say: `Nobody knows yet which switches of the first row to press. Call ${cols === 1 ? 'the only one a' : `them ${join(letters)}`}.`, vars: {}, lamps: { ...board, tone: {} }, press: grid(1, 0, { now: line.map((c) => [0, c]) }), table: shown({}, true) }
        for (let r = 1; r < rows; r++) {
          if (r === 1) {
            for (const c of line) {
              const reach = around(0, c).filter(([i, k]) => i === 0 && k >= 0 && k < cols)
              yield { at: 'down', say: `Lamp ${c} of row 0 is ${+lamps[0][c] ? 'on, that counts as 1' : 'off'}. ${reach.length === 1 ? 'It is' : 'It is'} changed by ${join(reach.map(([, k]) => letters[k]).sort())}. So the switch below it is ${plus(sums[1][c], cols)}, pressed if that is odd.`, vars: {}, lamps: { ...board, tone: { now: [[0, c]] } }, press: grid(1, c + 1, { now: [[1, c]], pair: reach }), table: shown({}, true) }
            }
            continue
          }
          yield { at: 'down', say: `Row ${r} in the same way, from the two rows above it. A letter that comes twice goes out, because two presses undo each other.`, vars: {}, lamps: { ...board, tone: { now: line.map((c) => [r - 1, c]) } }, press: grid(r + 1, 0, { now: line.map((c) => [r, c]), pair: line.flatMap((c) => [[r - 1, c], [r - 2, c]]) }), table: shown({}, true) }
        }
        yield { at: 'down', say: `The lamps of the last row would need a row below. There is none, so ${cols === 1 ? 'this sum has' : `these ${cols} sums have`} to be even.`, vars: {}, lamps: { ...board, tone: { now: line.map((c) => [rows - 1, c]) } }, press: grid(rows, 0, {}), table: shown({ now: table.flatMap((_, i) => range(0, cols + 1).map((k) => [i, k])) }) }
        const holds = [], kept = () => holds.flatMap((_, i) => range(0, cols + 1).map((k) => [i, k]))
        for (const c of line) {
          const done = holds.length, i = table.findIndex((x, k) => k >= done && (x >> c) & 1)
          if (i < 0) { yield { at: 'free', say: `${letters[c]}: no equation is left that has it. It can be chosen freely, so take 0.`, vars: {}, lamps: { ...board, tone: {} }, press: grid(rows), table: shown({ kept: kept(), bad: range(done, cols).map((k) => [k, c]) }) }; continue }
          ;[table[done], table[i]] = [table[i], table[done]]
          const others = table.flatMap((x, k) => (k !== done && (x >> c) & 1 ? [k] : []))
          for (const k of others) table[k] ^= table[done]
          holds.push(c)
          yield { at: ['swap', ...(others.length ? ['clear'] : [])], say: `${letters[c]}: ${i === done ? `equation ${done} has it` : `equation ${i} has it and moves up to place ${done}`}. ${others.length ? `Add it to ${others.length === 1 ? `equation ${others[0]}` : `equations ${join(others)}`}, and ${letters[c]} is gone there.` : 'No other one has it.'}`, vars: {}, lamps: { ...board, tone: {} }, press: grid(rows), table: shown({ kept: kept().filter(([k]) => k !== done), good: range(0, cols + 1).map((k) => [done, k]), now: others.map((k) => [k, c]) }) }
        }
        const wrong = range(holds.length, cols).filter((i) => table[i])
        if (wrong.length) { yield { at: 'never', say: `Equation ${wrong[0]} has no letter left, but a 1. That can never be even, so it is impossible.`, vars: {}, lamps: { ...board, tone: {} }, press: grid(rows), table: shown({ bad: range(0, cols + 1).map((k) => [wrong[0], k]) }) }; return [] }
        const first = Array(cols).fill(0)
        holds.forEach((c, i) => { first[c] = (table[i] >> cols) & 1 })
        const press = fall(lamps, first), plan = press.slice(0, rows).map((row) => row.join('')), on = (from, to) => range(from, to).flatMap((r) => line.filter((c) => press[r][c]).map((c) => [r, c]))
        const numbers = (to) => ({ rows: range(0, rows).map((r) => line.map((c) => (r < to ? press[r][c] : spelled(sums[r][c], cols)))), top: line, left: range(0, rows) })
        yield { at: 'read', say: `The last column says it: ${join(line.map((c) => `${letters[c]} = ${first[c]}`))}. That is the first row.`, vars: {}, lamps: { ...board, tone: {} }, press: { ...numbers(1), tone: { good: on(0, 1), now: line.filter((c) => !first[c]).map((c) => [0, c]) } }, table: shown({ good: holds.map((_, i) => [i, cols]) }) }
        yield { at: ['fall', 'end'], say: `Put the numbers in and let them run down. ${on(0, rows).length === 1 ? '1 switch is' : `${on(0, rows).length} switches are`} pressed, and the hall is dark.`, vars: {}, lamps: { ...board, tone: {} }, press: { ...numbers(rows), tone: { good: on(0, rows) } }, table: shown({}) }
        return plan
      },
      code: {
        python: `
def switch_off(lamps):
    rows, cols = len(lamps), len(lamps[0])
    lit = 1 << cols                                  # bit c is the letter of column c
    above, here = [0] * cols, [1 << c for c in range(cols)]          #@ name
    for row in lamps:
        side = [0] + here + [0]
        below = [above[c] ^ side[c] ^ side[c + 1] ^ side[c + 2] for c in range(cols)]    #@ down
        for c in range(cols):
            if row[c] == "1":
                below[c] ^= lit                      #@ down
        above, here = here, below                    #@ down
    table, holds = here, []
    for c in range(cols):
        done = i = len(holds)
        while i < cols and not table[i] >> c & 1:
            i += 1
        if i == cols:
            continue                                 #@ free
        table[done], table[i] = table[i], table[done]                #@ swap
        for k in range(cols):
            if k != done and table[k] >> c & 1:
                table[k] ^= table[done]              #@ clear
        holds.append(c)
    if any(table[len(holds):]):
        return []                                    #@ never
    first = [0] * cols
    for i, c in enumerate(holds):
        first[c] = table[i] >> cols                  #@ read
    press = run_down(lamps, first)
    return ["".join(map(str, row)) for row in press[:rows]]          #@ end

${RUN_DOWN.python}`,
        js: `
// A sum of letters is a list of numbers with 32 bits. Bit c is the letter of column c.
const has = (sum, c) => (sum[c >> 5] >> (c & 31)) & 1;
const add = (sum, more) => { for (let w = 0; w < sum.length; w++) sum[w] ^= more[w]; };
const flip = (sum, c) => { sum[c >> 5] ^= 1 << (c & 31); };

function switchOff(lamps) {
  const rows = lamps.length, cols = lamps[0].length;
  const fresh = () => Array.from({ length: cols }, () => new Int32Array((cols >> 5) + 1));
  let above = fresh(), here = fresh(), below = fresh();
  for (let c = 0; c < cols; c++) flip(here[c], c);   //@ name
  for (const row of lamps) {
    for (let c = 0; c < cols; c++) {
      below[c].set(above[c]);                        //@ down
      add(below[c], here[c]);                        //@ down
      if (c > 0) add(below[c], here[c - 1]);         //@ down
      if (c < cols - 1) add(below[c], here[c + 1]);  //@ down
      if (row[c] === '1') flip(below[c], cols);      //@ down
    }
    [above, here, below] = [here, below, above];     //@ down
  }
  const table = here, holds = [];
  for (let c = 0; c < cols; c++) {
    const done = holds.length;
    let i = done;
    while (i < cols && !has(table[i], c)) i++;
    if (i === cols) continue;                        //@ free
    [table[done], table[i]] = [table[i], table[done]];             //@ swap
    for (let k = 0; k < cols; k++) {
      if (k !== done && has(table[k], c)) add(table[k], table[done]);      //@ clear
    }
    holds.push(c);
  }
  for (let i = holds.length; i < cols; i++) {
    if (has(table[i], cols)) return [];              //@ never
  }
  const first = new Uint8Array(cols);
  holds.forEach((c, i) => { first[c] = has(table[i], cols); });    //@ read
  const press = runDown(lamps, first);
  return press.slice(0, rows).map((row) => row.join(''));          //@ end
}
${RUN_DOWN.js}`,
        java: `
import java.util.*;

class Solution {
  // A sum of letters is a list of numbers with 64 bits. Bit c is the letter of column c.
  static int has(long[] sum, int c) {
    return (int) (sum[c >> 6] >> (c & 63)) & 1;
  }

  static void add(long[] sum, long[] more) {
    for (int w = 0; w < sum.length; w++) sum[w] ^= more[w];
  }

  static void flip(long[] sum, int c) {
    sum[c >> 6] ^= 1L << (c & 63);
  }

  static String[] switchOff(String[] lamps) {
    int rows = lamps.length, cols = lamps[0].length(), words = (cols >> 6) + 1;
    long[][] above = new long[cols][words], here = new long[cols][words];
    long[][] below = new long[cols][words];
    for (int c = 0; c < cols; c++) flip(here[c], c); //@ name
    for (String row : lamps) {
      for (int c = 0; c < cols; c++) {
        System.arraycopy(above[c], 0, below[c], 0, words);         //@ down
        add(below[c], here[c]);                      //@ down
        if (c > 0) add(below[c], here[c - 1]);       //@ down
        if (c < cols - 1) add(below[c], here[c + 1]);              //@ down
        if (row.charAt(c) == '1') flip(below[c], cols);            //@ down
      }
      long[][] old = above;                          //@ down
      above = here;                                  //@ down
      here = below;                                  //@ down
      below = old;                                   //@ down
    }
    long[][] table = here;
    int[] holds = new int[cols];
    int done = 0;
    for (int c = 0; c < cols; c++) {
      int i = done;
      while (i < cols && has(table[i], c) == 0) i++;
      if (i == cols) continue;                       //@ free
      long[] moved = table[i];                       //@ swap
      table[i] = table[done];                        //@ swap
      table[done] = moved;                           //@ swap
      for (int k = 0; k < cols; k++) {
        if (k != done && has(table[k], c) == 1) add(table[k], table[done]);      //@ clear
      }
      holds[done++] = c;
    }
    for (int i = done; i < cols; i++) {
      if (has(table[i], cols) == 1) return new String[0];          //@ never
    }
    int[] first = new int[cols];
    for (int i = 0; i < done; i++) first[holds[i]] = has(table[i], cols);        //@ read
    return asText(runDown(lamps, first));            //@ end
  }
${RUN_DOWN.java}}
`,
        cpp: `
#include <bitset>
#include <string>
#include <vector>
using namespace std;
${RUN_DOWN.cpp}
vector<string> switchOff(const vector<string>& lamps) {
  int cols = lamps[0].size();
  typedef bitset<1000> Sum;                          // bit c is the letter of column c
  vector<Sum> above(cols), here(cols), below(cols);
  for (int c = 0; c < cols; c++) here[c].flip(c);    //@ name
  for (const string& row : lamps) {
    for (int c = 0; c < cols; c++) {
      below[c] = above[c] ^ here[c];                 //@ down
      if (c > 0) below[c] ^= here[c - 1];            //@ down
      if (c < cols - 1) below[c] ^= here[c + 1];     //@ down
      if (row[c] == '1') below[c].flip(cols);        //@ down
    }
    swap(above, here);                               //@ down
    swap(here, below);                               //@ down
  }
  vector<Sum>& table = here;
  vector<int> holds;
  for (int c = 0; c < cols; c++) {
    int done = holds.size(), i = done;
    while (i < cols && !table[i][c]) i++;
    if (i == cols) continue;                         //@ free
    swap(table[done], table[i]);                     //@ swap
    for (int k = 0; k < cols; k++) {
      if (k != done && table[k][c]) table[k] ^= table[done];       //@ clear
    }
    holds.push_back(c);
  }
  for (int i = holds.size(); i < cols; i++) {
    if (table[i][cols]) return {};                   //@ never
  }
  string first(cols, '0');
  for (size_t i = 0; i < holds.size(); i++) {
    first[holds[i]] = table[i][cols] ? '1' : '0';    //@ read
  }
  vector<string> press = runDown(lamps, first);
  press.pop_back();                                  //@ end
  return press;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Presses nothing in the first row',
      js: `
function switchOff(lamps) {
  const rows = lamps.length, cols = lamps[0].length;
  const now = lamps.map((row) => [...row].map(Number)), press = lamps.map(() => new Array(cols).fill(0));
  const change = (r, c) => { if (now[r]?.[c] !== undefined) now[r][c] ^= 1; };
  for (let r = 1; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!now[r - 1][c]) continue;
      press[r][c] = 1;
      for (const [i, k] of [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) change(i, k);
    }
  }
  return now[rows - 1].includes(1) ? [] : press.map((row) => row.join(''));
}
`,
    },
    {
      name: 'Presses each lamp that is still on',
      js: `
function switchOff(lamps) {
  const rows = lamps.length, cols = lamps[0].length;
  const now = lamps.map((row) => [...row].map(Number)), press = lamps.map(() => new Array(cols).fill(0));
  const change = (r, c) => { if (now[r]?.[c] !== undefined) now[r][c] ^= 1; };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!now[r][c]) continue;
      press[r][c] = 1;
      for (const [i, k] of [[r, c], [r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) change(i, k);
    }
  }
  return now.some((row) => row.includes(1)) ? [] : press.map((row) => row.join(''));
}
`,
    },
    { name: 'Gives up when the equations leave a choice', js: solved({ free: 'return [];' }) },
    { name: 'Never notices that it is impossible', js: solved({ rest: '' }) },
    { name: 'Reads the answer off too early', js: solved({ every: 'k > done' }) },
  ],
  mistakes: [
    { title: 'Leaving the first row alone', text: 'Running down from a first row without a press is a good habit from the toy, but it is one try of many. Even when the whole first row is dark, some of its switches may have to be pressed.', wrong: 'Presses nothing in the first row', shows: { lamps: ['00', '01'] } },
    { title: 'Pressing what is on', text: 'A press puts one lamp right and changes up to four others. Going through the lamps once and pressing those that are on leaves new ones behind.', wrong: 'Presses each lamp that is still on', shows: { lamps: ['011'] } },
    { title: 'No single answer is not no answer', text: 'When a letter stands in no equation any more, it is free, and each choice gives an answer. Only an equation without letters that still has its 1 means that nothing works.', wrong: 'Gives up when the equations leave a choice', shows: { lamps: ['110', '100'] } },
    { title: 'Trusting the run down', text: 'The run down makes every row dark except the last. Before you return an answer, the equations without letters have to be looked at, or the last row after the run.', wrong: 'Never notices that it is impossible', shows: { lamps: ['01'] } },
    { title: 'Stopping at the staircase', text: 'If a letter is only cleared from the equations below, the upper ones still hold letters further right. Clear it from all others, or work back from the last equation to the first.', wrong: 'Reads the answer off too early', shows: { lamps: ['001', '000', '000'] } },
  ],
  questions: [
    { q: 'Why does the order of the presses not matter?', a: 'A lamp only cares whether it was changed an odd or an even number of times. That number is the same in any order.' },
    { q: 'How do I find the answer with the fewest presses?', a: 'With f free letters there are 2^f answers. For small f try them all and count. In general no fast way is known, because it is the same as finding the nearest word of a code.' },
    { q: 'Can a hall in which all lamps are on always be darkened?', a: 'Yes, for every size and even for every network of lamps, as long as each switch changes its own lamp and its neighbours. That is a theorem, proven by Klaus Sutner in 1989.' },
    { q: 'What if the hall is much wider than high?', a: 'Turn it, so that the shorter side becomes the first row. The number of letters is the number of lamps in that row, and the work grows with its square.' },
    { q: 'Does this work with lamps that have three colours?', a: 'Yes, with remainders after division by 3 instead of odd and even. Then a switch can be pressed twice, and an equation is multiplied before it is added.' },
  ],
  related: ['largest-xor-of-a-selection', 'solve-many-equations-with-remainders', 'cells-that-live-and-die', 'count-all-rectangles-of-ones'],
}
