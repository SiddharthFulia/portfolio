const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const pinsOf = (k) => (k === 1 ? '1 pin' : `${k} pins`)
const lengthsOf = (pins) => pins.split('.').map((part) => part.length)
// How many stones a row is worth, for all rows up to n
const WORTH = [0]
function worthOf(n) {
  for (let k = WORTH.length; k <= n; k++) {
    const reached = new Set(throwsAt(k).map(([a, b]) => WORTH[a] ^ WORTH[b]))
    let number = 0
    while (reached.has(number)) number++
    WORTH.push(number)
  }
  return WORTH[n]
}
// What a throw at a row of k pins can leave, without the mirror images: first with one pin, then with two
const throwsAt = (k) => [1, 2].flatMap((taken) => upTo(Math.floor((k - taken) / 2) + 1).map((a) => [a, k - taken - a, taken]))
const total = (pins) => lengthsOf(pins).reduce((x, k) => x ^ worthOf(k), 0)
const hit = (pins, places) => [...pins].map((x, i) => (places.includes(i) ? '.' : x)).join('')
const everyThrow = (pins) => upTo(pins.length).flatMap((i) => (pins[i] !== 'I' ? [] : pins[i + 1] === 'I' ? [[i], [i, i + 1]] : [[i]]))
const cellsOf = (pins) => [...pins].map((x) => (x === 'I' ? 'I' : ''))
const alike = (pins) => String(lengthsOf(pins).filter(Boolean).sort())
const places = (xs) => (xs.length > 1 ? `pins ${xs.join(' and ')}` : `pin ${xs[0]}`)
function leftIn(pins) {
  const rows = lengthsOf(pins).filter(Boolean).sort((a, b) => b - a)
  if (rows.length === 1) return rows[0] === 1 ? 'A single pin is left' : `A row of ${rows[0]} is left`
  if (rows.every((k) => k === 1)) return `${rows.length === 2 ? 'Two' : rows.length} single pins are left`
  if (rows.length === 2 && rows[0] === rows[1]) return `Two rows of ${rows[0]} are left`
  return `Rows of ${spoken(rows)} are left`
}

export default {
  rank: 777,
  title: 'Knock down one or two pins',
  known: ['Kayles', 'Sprague-Grundy theorem'],
  also: ['grundy numbers', 'nimbers', 'bowling game', 'game that splits into two parts', 'octal game'],
  level: 'hard',
  tags: ['game theory', 'dynamic programming', 'recursion', 'bit tricks'],
  topics: ['arrays'],
  about: 'A throw knocks down one pin or two neighbours, and a row can fall into two. Whoever gets the last pin wins. Who is it?',
  task: [
    'Behind an inn stands a row of wooden pins. The ball is just wide enough for two of them. A throw knocks down **one** pin, or **two** that stand right next to each other. If there is a gap between two pins, the ball cannot get both.',
    'Two friends throw in turn, and they always hit what they aim at. Whoever knocks down the last pin wins, and the other one has to set them all up again.',
    'Some pins may be down already. You get the row as a text `pins`: `I` is a pin that stands, `.` is a gap as wide as one pin. Return true if the one who throws next can force the win, otherwise false. If no pin stands, the game is over, and the one who would throw next has lost.',
  ],
  call: {
    name: 'nextOneWins',
    takes: { pins: { type: 'string', label: 'Pins', least: 0, upTo: 10000, most: 10, letters: 'I.', lettersSay: 'only a capital I for a pin and a dot for a gap' } },
    gives: 'bool',
  },
  examples: [
    { in: { pins: 'IIII.I' }, out: false, why: 'Whatever falls first, the other one can answer so that two single pins are left. You knock down one of them, and the other one gets the last.' },
    { in: { pins: 'IIIII' }, out: true, why: 'Knock down the pin in the middle. Two rows of two are left. From now on copy each throw of the other one in the other row.' },
    { in: { pins: 'III.II.I' }, out: false, why: 'Three rows, all of them different, and still every throw has a good answer. If the three at the left go down to two, for example, the single pin falls next.' },
    { in: { pins: 'II.I' }, out: true, why: 'Knock down one of the two that stand together. Two single pins are left, and the other one has to throw.' },
  ],
  limits: [
    { is: '0 to 10,000 letters', so: 'Every throw makes one or two pins fall anywhere in the row. There are far too many rows that can be left to look at each one.' },
  ],
  hints: [
    'Two rows of the same length are easy: who wins, and how? What can you do with a single long row to get there?',
    'Can a row of four stand in for a single pin? Try it: put one of each side by side and look for a throw that wins.',
    'Give every length a number, so that rows cancel each other when their numbers do. For 0, 1, 2 and 3 pins it is 0, 1, 2 and 3. Which numbers can a throw at four pins leave, and which one is missing?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'the pins, and a gap where none stands' } },
    *steps({ pins }) {
      const draw = (say, cells = pins, tone = {}) => ({ say, row: { cells: cellsOf(cells), tone } })
      yield draw('Four pins, a gap, and one more pin. Two friends throw in turn. A throw knocks down one pin or two neighbours.')
      yield draw('Here one pin falls, and the row of four is now a row of one and a row of two.', hit(pins, [1]), { now: [1] })
      yield draw('Here two neighbours fall.', hit(pins, [1, 2]), { now: [1, 2] })
      yield draw('These two cannot fall together, because there is a gap between them.', pins, { bad: [3, 5] })
      yield draw('Whoever knocks down the last pin wins. With these pins it is not the one who throws first, however well they play. So return false.')
    },
  },
  cases: [
    { name: 'No letter at all', in: { pins: '' } },
    { name: 'Only gaps', in: { pins: '...' } },
    { name: 'A single pin', in: { pins: 'I' } },
    { name: 'Two equal rows, gaps at both ends', in: { pins: '.III.III.' } },
    { name: 'Eight pins and one', in: { pins: 'IIIIIIII.I' } },
    { name: 'Three pins and six', in: { pins: 'III..IIIIII' } },
    { name: 'Four rows', in: { pins: 'II.IIII.III.I' } },
    { name: 'Twelve pins in one row', in: { pins: 'IIIIIIIIIIII' } },
    { name: 'Eleven pins in two rows', in: { pins: '..IIIIIII.IIII.' } },
    { name: 'Single pins with gaps', in: { pins: 'I.I.I..I' } },
  ],
  large: [11, 1000, 10000],
  random(r, n = r.int(1, 10)) {
    const write = (rows) => { const text = r.shuffle(rows).map((k) => 'I'.repeat(k)).join('.'); return { pins: text + '.'.repeat(Math.max(0, n - text.length)) } }
    if (n <= 40) {
      const lost = [[1, 1], [2, 2], [4, 1], [3, 3], [3, 2, 1], [4, 4], [8, 1], [7, 2], [6, 3], [1, 1, 2, 2]].filter((rows) => rows.reduce((a, k) => a + k + 1, -1) <= n)
      return lost.length && r.chance(0.45) ? write(r.pick(lost)) : { pins: r.word(n, 'IIII.') }
    }
    // Long rows, one of them of a length that is worth 6 for 70 pins but 2 from there on, and often short ones that cancel them
    const rows = [82 + 12 * r.int(0, Math.floor((n * 0.3) / 12))]
    let room = n - rows[0] - 40, x = worthOf(rows[0] > 82 ? 82 : rows[0])
    while (room > 30) {
      const k = Math.min(room, r.int(1, Math.max(3, Math.floor(n / 6))))
      rows.push(k)
      room -= k + 1
      x ^= worthOf(k < 83 ? k : 71 + ((k - 71) % 12))
    }
    if (r.chance(0.6)) for (const [bit, k] of [[1, 1], [2, 2], [4, 5], [8, 27]]) if (x & bit) rows.push(k)
    return write(rows)
  },
  worst: (n) => ({ pins: 'I'.repeat(n) }),

  approaches: [
    {
      id: 'every-throw-to-the-end',
      name: 'Try every throw to the end',
      time: 'O(2ⁿ · n!)', space: 'O(n²)',
      cost: 'n is the number of pins. Each turn has up to 2n throws, and there are up to n turns. For a row of 10 pins the program looks at about 79,000 rows, for 12 pins at one and a half million.',
      idea: [
        'Knock down each pin in turn, and each pair of neighbours. Every time ask the same question about the row that is left: does the one who throws next win there?',
        'If the answer is no for one of them, that is the throw to take: the other one stands before a lost row. If the answer is always yes, every throw helps the other one, and you have lost.',
        'If no pin is left, there is nothing to throw at. The one whose turn it is has lost, because the other one has just knocked down the last pin.',
      ],
      right: 'Each throw takes at least one pin away, so every game ends at a row without pins, and there the answer is certain. All throws are tried on both sides. So a row is called lost only if there is an answer to each of them.',
      use: 'For up to about ten pins, and to check a faster way.',
      views: { row: { type: 'row', label: 'your throw, then the answer to it' } },
      *steps({ pins }) {
        let rows = 0
        const known = new Map()
        // Counts the rows the program looks at, and says who wins
        const look = (text) => {
          if (!known.has(text)) {
            let count = 1, win = false
            for (const t of everyThrow(text)) { const [w, c] = look(hit(text, t)); count += c; if (!w) { win = true; break } }
            known.set(text, [win, count])
          }
          return known.get(text)
        }
        const draw = (at, say, cells = pins, tone = {}, vars = {}) => ({ at, say, vars: 'rows' in vars ? { 'rows looked at': vars.rows } : {}, row: { cells: cellsOf(cells), tone } })
        yield draw([], 'Try each throw. After it, look for a good answer of the other one. Only a throw without a good answer wins.')
        const two = pins.indexOf('I.I')
        if (two >= 0) yield draw([], 'First a small row: say only two single pins are left. You get one, the other one gets the last. So two single pins are lost for the one who throws.', [...pins].map((x, i) => (i === two || i === two + 2 ? 'I' : '.')).join(''), { bad: [two, two + 2] })
        const seen = new Set()
        let again = 0
        for (const t of everyThrow(pins)) {
          const rest = hit(pins, t), [wins, count] = look(rest)
          rows += count
          if (!wins) {
            yield draw([t.length > 1 ? 'two' : 'one', 'win'], `Knock down ${places(t)}. ${rest.includes('I') ? `${leftIn(rest)}, and there every throw of the other one has a good answer.` : 'That was the last one.'} So this throw wins: return true.`, pins, { good: t }, { rows })
            return true
          }
          if (seen.has(alike(rest))) { again++; continue }
          seen.add(alike(rest))
          const answers = everyThrow(rest).filter((u) => !look(hit(rest, u))[0]).sort((a, b) => hit(rest, a).replaceAll('.', '').length - hit(rest, b).replaceAll('.', '').length), end = hit(rest, answers[0])
          yield draw(t.length > 1 ? 'two' : 'one', `You knock down ${places(t)}. The other one answers with ${places(answers[0])}. ${end.includes('I') ? `${leftIn(end)}, and you have lost.` : 'No pin is left, and you have lost.'}`, pins, { now: t, pair: answers[0] }, { rows })
        }
        yield draw('lose', pins.includes('I')
          ? `${again ? 'The other throws leave the same rows, only in another order. ' : ''}So every throw has a good answer, and the one who throws first loses: return false.`
          : 'No pin stands. There is nothing to throw at, so return false.', pins, {}, { rows: rows + 1 })
        return false
      },
      code: {
        python: `
def next_one_wins(pins):
    for i in range(len(pins)):
        if pins[i] != "I":
            continue
        one_down = pins[:i] + "." + pins[i + 1:]        #@ one
        if not next_one_wins(one_down):
            return True                                 #@ win
        if pins[i + 1:i + 2] == "I":
            two_down = pins[:i] + ".." + pins[i + 2:]   #@ two
            if not next_one_wins(two_down):
                return True                             #@ win
    return False                                        #@ lose
`,
        js: `
function nextOneWins(pins) {
  for (let i = 0; i < pins.length; i++) {
    if (pins[i] !== "I") continue;
    const oneDown = pins.slice(0, i) + "." + pins.slice(i + 1);     //@ one
    if (!nextOneWins(oneDown)) return true;                         //@ win
    if (pins[i + 1] === "I") {
      const twoDown = pins.slice(0, i) + ".." + pins.slice(i + 2);  //@ two
      if (!nextOneWins(twoDown)) return true;                       //@ win
    }
  }
  return false;                                                     //@ lose
}
`,
        java: `
class Solution {
  static boolean nextOneWins(String pins) {
    for (int i = 0; i < pins.length(); i++) {
      if (pins.charAt(i) != 'I') continue;
      String oneDown = pins.substring(0, i) + "." + pins.substring(i + 1);     //@ one
      if (!nextOneWins(oneDown)) return true;                                  //@ win
      if (i + 1 < pins.length() && pins.charAt(i + 1) == 'I') {
        String twoDown = pins.substring(0, i) + ".." + pins.substring(i + 2);  //@ two
        if (!nextOneWins(twoDown)) return true;                                //@ win
      }
    }
    return false;                                                              //@ lose
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool nextOneWins(const string& pins) {
  for (int i = 0; i < (int)pins.size(); i++) {
    if (pins[i] != 'I') continue;
    string oneDown = pins;
    oneDown[i] = '.';                                   //@ one
    if (!nextOneWins(oneDown)) return true;             //@ win
    if (i + 1 < (int)pins.size() && pins[i + 1] == 'I') {
      string twoDown = oneDown;
      twoDown[i + 1] = '.';                             //@ two
      if (!nextOneWins(twoDown)) return true;           //@ win
    }
  }
  return false;                                         //@ lose
}
`,
      },
    },
    {
      id: 'a-number-for-each-length',
      name: 'Give each length a number',
      time: 'O(n²)', space: 'O(n)',
      cost: 'n is the length of the longest row. For each length up to n every throw is tried once, about twice as many as there are pins. For 10,000 pins that adds up to 100 million throws.',
      idea: [
        'How strong is a row? Put a pile of stones beside it. In a turn you throw at the row or take any number of stones, and the last thing taken wins. With exactly one number of stones the one who begins loses: with more, you would take away the surplus. This number is what the row is **worth**. One pin is worth 1: each of you takes one thing.',
        'A throw at 3 pins leaves rows worth 0, 1 or 2, and so does a turn at a pile of 3 stones. So 3 pins are worth 3. In general it is the **smallest number that no throw leaves**.',
        'A throw into the middle leaves two rows. Equal ones cancel, because you can copy each throw. Others behave like piles as large as their numbers, and for piles XOR, written `^`, gives the worth of all together. Write both numbers as sums of 1, 2, 4, 8 and so on, and strike out what stands in both: `1 ^ 2 = 3`, `3 ^ 1 = 2`, `4 ^ 4 = 0`.',
        'At the end put all rows together like this. If the result is 0, the one who throws next loses.',
      ],
      right: [
        'Why is the smallest missing number the right one? Take 4 pins with 1 stone beside them. Your throw makes the pins worth 0, 2 or 3, but never 1. At 0 the other one takes the stone. At 2 or 3 the other one throws again, down to 1. If you take the stone, the other one knocks down the middle two. So both sides are equal each time it is your turn, and at the end nothing is left for you.',
        'So every row can be swapped for its pile. For piles the XOR decides: at 0 every move spoils the balance, and the next one can always repair it, because from the right pile you may take any number.',
      ],
      use: 'Whenever a move splits a game into parts that do not touch each other. Only the line that lists the throws changes.',
      views: { tries: { type: 'grid', label: 'rows of pins and what they are worth' }, worth: { type: 'grid', label: 'what a row of this length is worth' } },
      *steps({ pins }) {
        const rows = lengthsOf(pins), longest = Math.max(...rows), known = [0], wide = Math.max(longest, 2)
        const table = (tone = {}) => ({ left: ['pins', 'worth'], rows: [upTo(longest + 1), upTo(longest + 1).map((k) => known[k] ?? '')], tone })
        const line = (cells, value) => [...upTo(wide).map((i) => cells[i] ?? ''), value]
        const heads = [...Array(wide).fill(''), 'worth']
        const draw = (at, say, tries, tone = {}, vars = {}) => ({ at, say, vars, tries, worth: table(tone) })
        const side = (a, b, marks = {}) => ({ top: heads.map(() => ''), left: ['pins', 'stones'], rows: [line(Array(a).fill('I'), ''), line(Array(b).fill('●'), '')], tone: marks })
        // All throws at k pins, one in each line. \`told\`: how many of them have their value already
        const lines = (k, marks = {}, told = Infinity) => {
          const all = throwsAt(k)
          return {
            top: heads, left: all.map(([a, b]) => (a && b ? `${a}, ${b}` : String(a + b))),
            rows: all.map(([a, b, taken], i) => line([...Array(a).fill('I'), ...Array(taken).fill(''), ...Array(b).fill('I')], i < told ? known[a] ^ known[b] : '')),
            tone: { now: all.flatMap(([a, , taken], i) => upTo(taken).map((j) => [i, a + j])), ...marks },
          }
        }
        if (longest) yield draw([], 'Put a pile of stones beside a row. In a turn throw at the pins or take any number of stones. The last thing taken wins. What is a row worth in stones?', side(1, 1))
        yield draw('start', longest ? 'One pin and one stone: you take one, the other one takes the other, and you have lost. They balance. So 1 pin will be worth 1. A row without pins is worth 0.' : 'No pin stands. A row without pins is worth 0.', side(longest ? 1 : 0, longest ? 1 : 0), { now: [[1, 0]] }, { length: 0 })
        for (let k = 1; k <= longest; k++) {
          const all = throwsAt(k), values = all.map(([a, b]) => known[a] ^ known[b]), last = all.length
          let missing = 0
          while (values.includes(missing)) missing++
          if (k === 3) yield draw('throw', '3 pins, mirror images left out. If the middle one falls, two single pins are left. They are equal, so every throw can be copied: together they are worth 0.', lines(k, { pair: [[1, 0], [1, 2], [1, wide]] }, 2), { pair: [[1, 1]] }, { length: k })
          if (k === 4) yield draw('throw', '4 pins. If the second one falls, rows of 1 and 2 are left, worth 1 and 2. The two numbers have nothing in common, so nothing is struck out: 1 ^ 2 = 3.', lines(k, { pair: [[1, 0], [1, 2], [1, 3], [1, wide]] }, 2), { pair: [[1, 1], [1, 2]] }, { length: k })
          known.push(missing)
          const what = spoken(values), small = k < 3 ? [1, 2].includes(k) : false
          yield draw(['throw', 'missing'], k === 1
            ? 'As a rule: a throw at 1 pin leaves nothing, worth 0. The smallest number that no throw leaves is 1. So 1 pin is worth 1.'
            : k === 2 ? '2 pins: a throw leaves 1 pin or none, worth 1 or 0. A pile of 2 stones can become 1 or 0 as well. The smallest missing number is 2.'
            : `${k} pins: the throws leave rows worth ${what}. The smallest missing number is ${missing}, so ${k} pins are worth ${missing}${rows.includes(k) || missing === k ? '' : ''}.`,
          lines(k, { good: upTo(last).map((i) => [i, wide]) }), { now: [[1, k]] }, { length: k })
          if (k === 4) {
            yield draw([], 'Test it: 4 pins beside 1 stone. You throw, and the pins are worth 3, 2 or 0. The other one throws them back to 1, or takes the stone at 0. So you lose.', side(4, 1), { good: [[1, 4]] }, { length: k })
            yield draw([], 'And if you take the stone first? Then the other one knocks down the middle two of the 4 pins. Two single pins are left, and you lose again.', side(4, 0, { bad: [[0, 1], [0, 2]] }), { good: [[1, 4]] }, { length: k })
          }
        }
        const real = rows.filter(Boolean), x = real.reduce((a, k) => a ^ known[k], 0)
        const board = (end) => ({ top: heads, left: [...real.map((k) => `${k}`), 'XOR'], rows: [...real.map((k) => line(Array(k).fill('I'), known[k])), line([], x)], tone: end })
        if (real.length) yield draw('join', `Now our own pins: ${real.length > 1 ? `rows of ${spoken(real)}, worth ${spoken(real.map((k) => known[k]))}` : `one row of ${real[0]}, worth ${known[real[0]]}`}. ${real.length > 1 ? `${real.map((k) => known[k]).join(' ^ ')} = ${x}.` : 'There is no other row to put to it.'}`, board({ pair: real.map((_, i) => [i, wide]), now: [[real.length, wide]] }), { pair: [...new Set(real)].map((k) => [1, k]) })
        yield draw('end', x ? `${x} is not 0, so the one who throws next can bring it to 0 and win: return true.` : real.length ? 'The result is 0: everything cancels. Whatever you do, the other one can make it 0 again. So return false.' : 'There is nothing to throw at, so return false.', board({ [x ? 'good' : 'bad']: [[real.length, wide]] }))
        return x !== 0
      },
      code: {
        python: `
def next_one_wins(pins):
    rows = [len(part) for part in pins.split(".")]
    worth = [0]                                       #@ start
    for length in range(1, max(rows) + 1):
        reached = set()
        for down in (1, 2):
            for a in range(length - down + 1):
                b = length - down - a
                reached.add(worth[a] ^ worth[b])      #@ throw
        number = 0
        while number in reached:                      #@ missing
            number += 1
        worth.append(number)                          #@ missing
    total = 0
    for length in rows:
        total ^= worth[length]                        #@ join
    return total != 0                                 #@ end
`,
        js: `
function nextOneWins(pins) {
  const rows = pins.split(".").map((part) => part.length);
  const longest = rows.reduce((a, b) => Math.max(a, b), 0);
  const worth = [0];                                  //@ start
  for (let length = 1; length <= longest; length++) {
    const reached = new Set();
    for (const down of [1, 2]) {
      for (let a = 0; a + down <= length; a++) {
        const b = length - down - a;
        reached.add(worth[a] ^ worth[b]);             //@ throw
      }
    }
    let number = 0;
    while (reached.has(number)) number++;             //@ missing
    worth.push(number);                               //@ missing
  }
  let total = 0;
  for (const length of rows) total ^= worth[length];  //@ join
  return total !== 0;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean nextOneWins(String pins) {
    String[] rows = pins.split("\\\\.", -1);
    int longest = 0;
    for (String row : rows) longest = Math.max(longest, row.length());
    int[] worth = new int[longest + 1];               //@ start
    for (int length = 1; length <= longest; length++) {
      Set<Integer> reached = new HashSet<>();
      for (int down = 1; down <= 2; down++) {
        for (int a = 0; a + down <= length; a++) {
          int b = length - down - a;
          reached.add(worth[a] ^ worth[b]);           //@ throw
        }
      }
      int number = 0;
      while (reached.contains(number)) number++;      //@ missing
      worth[length] = number;                         //@ missing
    }
    int total = 0;
    for (String row : rows) total ^= worth[row.length()];   //@ join
    return total != 0;                                //@ end
  }
}
`,
        cpp: `
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

bool nextOneWins(const string& pins) {
  vector<int> rows;
  stringstream text(pins);
  size_t longest = 0;
  for (string part; getline(text, part, '.');) {
    rows.push_back(part.size());
    if (part.size() > longest) longest = part.size();
  }
  vector<int> worth = {0};                            //@ start
  for (int length = 1; length <= (int)longest; length++) {
    set<int> reached;
    for (int down = 1; down <= 2; down++) {
      for (int a = 0; a + down <= length; a++) {
        int b = length - down - a;
        reached.insert(worth[a] ^ worth[b]);          //@ throw
      }
    }
    int number = 0;
    while (reached.count(number)) number++;           //@ missing
    worth.push_back(number);                          //@ missing
  }
  int total = 0;
  for (int length : rows) total ^= worth[length];     //@ join
  return total != 0;                                  //@ end
}
`,
      },
    },
    {
      id: 'the-numbers-repeat',
      name: 'Use that the numbers repeat',
      // t is always 82, so nearly all the work stays the same: it cannot be counted as growing with n
      time: 'O(n + t²)', space: 'O(n)', growth: false,
      cost: 'n is the number of letters, t the longest row in the table. t is never more than 82, so the table takes a few thousand steps however long the text is. After that each row is looked at once.',
      idea: [
        'Write down the numbers one after the other: 0, 1, 2, 3, 1, 4, 3, 2, 1, 4, 2, 6 and so on. They look like chance. But work out more of them, and from 71 pins on they repeat: **the same twelve numbers, over and over**, without an exception.',
        'So the numbers up to 82 are enough. From a longer row take off 12 pins, and again 12, until at most 82 are left. It is worth the same as before. The code does this in one go: `71 + (length - 71) % 12`.',
        'The rest is as it was: read off the number of each row and put them together with XOR.',
      ],
      right: [
        'How can we know that this never stops? For the lengths up to 167 a computer has compared all numbers one by one. Now take 168 pins. A throw leaves two parts, and the longer one has at least 83 pins. This part is worth the same with 12 pins less.',
        'So each throw at 168 pins has a partner among the throws at 156 pins, with the same result, and the other way round. The same results have the same smallest missing number. So 168 pins are worth as much as 156. With that, 169 follows in the same way, then 170, and so on for ever.',
      ],
      use: 'For very long rows. It also shows a way of working: compute a few hundred values, look for a pattern, and then prove it.',
      views: { late: { type: 'grid', label: 'what 66 to 95 pins are worth' }, own: { type: 'grid', label: 'rows, the length to look up, the number' } },
      *steps({ pins }) {
        worthOf(95)
        const real = lengthsOf(pins).filter(Boolean), short = (k) => (k < 83 ? k : 71 + ((k - 71) % 12)), at0 = (k) => [Math.floor((k - 66) / 6), (k - 66) % 6]
        const list = (tone = {}) => ({ top: upTo(6).map((i) => `+${i}`), left: upTo(5).map((i) => String(66 + 6 * i)), rows: upTo(5).map((i) => upTo(6).map((j) => WORTH[66 + 6 * i + j])), tone })
        const wide = Math.max(real.length + 1, 3)
        const draw = (at, say, tone = {}, rows = [], marks = {}, vars = {}) => ({ at, say, vars, late: list(tone), own: { left: ['pins', 'look up', 'worth'], rows: [0, 1, 2].map((r) => upTo(wide).map((i) => rows[i]?.[r] ?? '')), tone: marks } })
        yield draw('table', 'The numbers for short rows are worked out as before, up to 82 pins at most. This list shows how they go on, from 66 pins on.')
        yield draw([], 'Compare each number with the one for 12 pins more, two lines further down. 70 pins are worth 6, but 82 are worth 2. That is the last time they differ.', { bad: [at0(70), at0(82)] })
        yield draw([], 'From 71 on it always fits: 71 and 83, 72 and 84, up to 83 and 95. The same twelve numbers come again and again.', { pair: upTo(12).map((i) => at0(71 + i)), good: upTo(13).slice(1).map((i) => at0(82 + i)) })
        yield draw([], 'It goes on like this. After a throw at a very long row one part is still long. There 12 pins more or less make no difference, so they make none for the whole row.', { pair: upTo(12).map((i) => at0(71 + i)) })
        yield draw([], `An example: 1,000 pins. Take off 12 pins 77 times, and 76 are left. So 1,000 pins are worth as much as 76, and that is ${WORTH[76]}.`, { now: [at0(76)] }, [['1000', 76, WORTH[76]]], { now: [[2, 0]] })
        const done = []
        let x = 0
        for (const [i, k] of real.entries()) {
          const before = x
          x ^= WORTH[short(k)]
          done.push([k, short(k), WORTH[short(k)]])
          yield draw(['shorten', 'join'], `${i ? 'Next' : 'Now our own pins:'} a row of ${k}. That is less than 83, so read off its number: ${WORTH[short(k)]}.${i ? ` Together with the rows before: ${before} ^ ${WORTH[short(k)]} = ${x}.` : ''}`, {}, [...done, ...(i ? [['', 'XOR', x]] : [])], { now: [[2, i]] }, { total: x })
        }
        yield draw('end', x ? `The total is ${x}, not 0. So the one who throws next wins: return true.` : real.length ? 'The total is 0, so everything cancels, and the one who throws next loses: return false.' : 'No pin stands, so the total is 0: return false.', {}, [...done, ...(real.length > 1 ? [['', 'XOR', x]] : [])], real.length > 1 ? { [x ? 'good' : 'bad']: [[2, real.length]] } : {}, { total: x })
        return x !== 0
      },
      code: {
        python: `
def next_one_wins(pins):
    rows = [len(part) for part in pins.split(".")]
    worth = [0]
    for length in range(1, min(max(rows), 82) + 1):    #@ table
        reached = set()
        for down in (1, 2):
            for a in range(length - down + 1):
                reached.add(worth[a] ^ worth[length - down - a])
        number = 0
        while number in reached:
            number += 1
        worth.append(number)

    total = 0
    for length in rows:
        like = length if length < 83 else 71 + (length - 71) % 12    #@ shorten
        total ^= worth[like]                           #@ join
    return total != 0                                  #@ end
`,
        js: `
function nextOneWins(pins) {
  const rows = pins.split(".").map((part) => part.length);
  const longest = rows.reduce((a, b) => Math.max(a, b), 0);
  const worth = [0];
  for (let length = 1; length <= Math.min(longest, 82); length++) {    //@ table
    const reached = new Set();
    for (const down of [1, 2]) {
      for (let a = 0; a + down <= length; a++) {
        reached.add(worth[a] ^ worth[length - down - a]);
      }
    }
    let number = 0;
    while (reached.has(number)) number++;
    worth.push(number);
  }

  let total = 0;
  for (const length of rows) {
    const like = length < 83 ? length : 71 + ((length - 71) % 12);     //@ shorten
    total ^= worth[like];                                              //@ join
  }
  return total !== 0;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean nextOneWins(String pins) {
    int[] worth = new int[83];
    for (int length = 1; length <= 82; length++) {                    //@ table
      Set<Integer> reached = new HashSet<>();
      for (int down = 1; down <= 2; down++) {
        for (int a = 0; a + down <= length; a++) {
          reached.add(worth[a] ^ worth[length - down - a]);
        }
      }
      int number = 0;
      while (reached.contains(number)) number++;
      worth[length] = number;
    }

    int total = 0;
    for (String row : pins.split("\\\\.", -1)) {
      int length = row.length();
      int like = length < 83 ? length : 71 + (length - 71) % 12;      //@ shorten
      total ^= worth[like];                                           //@ join
    }
    return total != 0;                                                //@ end
  }
}
`,
        cpp: `
#include <set>
#include <sstream>
#include <string>
#include <vector>
using namespace std;

bool nextOneWins(const string& pins) {
  vector<int> worth = {0};
  for (int length = 1; length <= 82; length++) {                      //@ table
    set<int> reached;
    for (int down = 1; down <= 2; down++) {
      for (int a = 0; a + down <= length; a++) {
        reached.insert(worth[a] ^ worth[length - down - a]);
      }
    }
    int number = 0;
    while (reached.count(number)) number++;
    worth.push_back(number);
  }

  int total = 0;
  stringstream text(pins);
  for (string row; getline(text, row, '.');) {
    int length = row.size();
    int like = length < 83 ? length : 71 + (length - 71) % 12;        //@ shorten
    total ^= worth[like];                                             //@ join
  }
  return total != 0;                                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes each row for a pile from which any number may be taken',
      js: `
function nextOneWins(pins) {
  return pins.split('.').reduce((x, part) => x ^ part.length, 0) !== 0;
}
`,
    },
    {
      name: 'Knocks down pins only at the ends of a row',
      js: `
function nextOneWins(pins) {
  return pins.split('.').reduce((x, part) => x ^ (part.length % 3), 0) !== 0;
}
`,
    },
    {
      name: 'Adds the numbers of all rows',
      js: `
function nextOneWins(pins) {
  const rows = pins.split('.').map((part) => part.length), worth = [0];
  for (let k = 1; k <= Math.max(...rows); k++) {
    const reached = new Set();
    for (const down of [1, 2]) for (let a = 0; a + down <= k; a++) reached.add(worth[a] ^ worth[k - down - a]);
    let number = 0;
    while (reached.has(number)) number++;
    worth.push(number);
  }
  return rows.reduce((sum, k) => sum + worth[k], 0) !== 0;
}
`,
    },
    {
      name: 'Counts a row only when a gap comes after it',
      js: `
function nextOneWins(pins) {
  const worth = [0];
  for (let k = 1; k <= pins.length; k++) {
    const reached = new Set();
    for (const down of [1, 2]) for (let a = 0; a + down <= k; a++) reached.add(worth[a] ^ worth[k - down - a]);
    let number = 0;
    while (reached.has(number)) number++;
    worth.push(number);
  }
  let x = 0, k = 0;
  for (const p of pins) if (p === 'I') k++; else { x ^= worth[k]; k = 0; }
  return x !== 0;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a row for a pile of stones', text: 'From a pile of 8 you could take any number, from 8 pins you get one or two at a time. So a row is not worth its length. 8 pins are worth 1, and with a single pin beside them everything cancels.', wrong: 'Takes each row for a pile from which any number may be taken', shows: { pins: 'IIIIIIII.I' } },
    { title: 'Aiming at the ends only', text: 'If pins could only fall at the ends, 6 pins would be a loss: whatever falls, the other one fills it up to three. But a throw at the two in the middle leaves two rows of 2, and then you can copy.', wrong: 'Knocks down pins only at the ends of a row', shows: { pins: 'IIIIII' } },
    { title: 'Adding the numbers of two rows', text: 'Two rows of 2 are worth 2 each, but together 0 and not 4, because every throw at one can be copied at the other. A sum is 0 only if no pin stands, so it would call every row a win.', wrong: 'Adds the numbers of all rows', shows: { pins: 'II.II' } },
    { title: 'Losing the row at the end of the text', text: 'If a row is put to the total when a gap comes, the last one is missing whenever the text ends with a pin. Add it once more after the loop, or cut the text at the gaps.', wrong: 'Counts a row only when a gap comes after it', shows: { pins: 'I.I' } },
    { title: 'Letting the numbers repeat too early', text: 'They repeat every 12 only from 71 pins on. 12 pins are worth 4 and not 0, and 70 pins are worth 6, but 82 only 2. Whoever shortens a row of 82 to 70 gets a wrong number.' },
  ],
  questions: [
    { q: 'Who wins if there is only one row?', a: 'Always the one who throws first. Knock down the pin in the middle, or the two in the middle if the number is even. Two equal rows are left. From then on do in one row what the other one does in the other, and the last pin is yours.' },
    { q: 'How do I find a throw that wins?', a: 'Try each throw and work out the XOR of all rows after it. If it is 0, the throw is good. When the XOR is not 0 before, there is always at least one such throw.' },
    { q: 'What do the numbers mean when there are no stones in the game?', a: 'They only compare. Two groups of rows with the same number cancel each other, whatever they look like: 4 pins and 1 pin, 8 pins and 1 pin, or 3 pins on one side and rows of 1 and 2 on the other.' },
    { q: 'Do I need to know the game with piles of stones for this?', a: 'Only its result: there the one to move loses exactly when the XOR of all piles is 0. The page “Win a game with piles of stones” shows why, and it begins with two equal baskets.' },
    { q: 'What if whoever knocks down the last pin loses?', a: 'Then the numbers do not help any more. Two single pins are now a win for the one who throws first: one falls, and the other one has to take the last. But two rows of 2 are still a loss, although both pairs have the number 0.' },
  ],
  related: ['piles-with-allowed-moves', 'piles-of-stones', 'take-a-square-number', 'which-first-move-wins'],
}
