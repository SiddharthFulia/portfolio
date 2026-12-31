const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const squares = (n) => (n === 1 ? '1 square' : `${n} squares`)
const name = (a, b) => (b ? `${a} × ${b}` : 'nothing')
const other = (who) => (who === 'Rosa' ? 'Emil' : 'Rosa')
const he = (who) => (who === 'Rosa' ? 'she' : 'he')
const blank = (length, width) => Array.from({ length: width }, () => Array(length).fill(''))
const GOLD = (1 + Math.sqrt(5)) / 2

export default {
  rank: 773,
  title: 'Subtract the smaller from the larger',
  known: ['Euclid’s game'],
  also: ['euclid game', 'game of euclid', 'euclids game subtract multiples', 'cut squares off a rectangle game'],
  level: 'medium',
  tags: ['game theory', 'maths', 'memoization', 'recursion'],
  topics: [],
  about: 'Two numbers, and in each turn the smaller one is taken away from the larger one, once or several times. Whoever makes a 0 wins. Who is it?',

  task: [
    'Rosa and Emil have rolled out a sheet of dough, `length` centimetres long and `width` centimetres wide. Now they cut squares from it in turn. The squares are always as wide as the **short side** of the sheet. In a turn one cuts off one of them, or several side by side, as many as one likes, if they fit.',
    'What is left is a smaller sheet, and its short side sets the size of the next squares. Whoever cuts so that nothing is left wins. Rosa begins, and both play as well as possible. Return true if Rosa can make sure that she wins, otherwise false.',
  ],
  call: {
    name: 'canRosaWin',
    takes: {
      length: { type: 'int', label: 'Length of the sheet', min: 1, max: 1000000000, most: 12 },
      width: { type: 'int', label: 'Width of the sheet', min: 1, max: 1000000000, most: 12 },
    },
    gives: 'bool',
    valid: ({ length, width }) => (length >= width ? undefined : 'The length is the long side, so it cannot be smaller than the width.'),
  },
  examples: [
    { in: { length: 7, width: 5 }, out: false, why: 'Rosa can only cut one square of 5. A sheet of 5 × 2 is left. Emil cuts one square of 2, Rosa has to cut the next one, and 2 × 1 is left for him. He cuts both squares and wins.' },
    { in: { length: 12, width: 7 }, out: true, why: 'Rosa cuts one square, and 7 × 5 is left for Emil. We know from the first example that this is lost for the one whose turn it is.' },
    { in: { length: 6, width: 3 }, out: true, why: 'Two squares of 3 fit exactly. Rosa cuts both at once, and nothing is left.' },
    { in: { length: 4, width: 4 }, out: true, why: 'The sheet is a square itself, so Rosa takes all of it.' },
  ],
  limits: [
    { is: 'Sides from 1 to 1,000,000,000', so: 'A sheet of 1,000,000,000 × 1 allows a billion different first cuts. They cannot be tried one by one.' },
    { is: 'length is at least width', so: 'So you need not ask at the start which side is the long one. After a cut the two sides may change places.' },
  ],
  hints: [
    'With 7 × 5 Rosa has only one possible cut. For which sheets does somebody have a choice?',
    'Take 5 × 2. Emil can leave 2 × 1 or 3 × 2 to Rosa. What does she have to do with 3 × 2, and what does he get then?',
    'Somebody has a choice. One cut leaves a certain small sheet to the other one, and another cut brings this same sheet back to oneself. What does that mean for the one who may choose?',
  ],
  asks: {
    views: { dough: { type: 'grid', look: 'map', label: 'the dough, R cut by Rosa, E by Emil' } },
    *steps({ length, width }) {
      const rows = blank(length, width), tone = { now: [], pair: [] }
      const draw = (say) => ({ say, dough: { rows: rows.map((r) => [...r]), tone: { now: [...tone.now], pair: [...tone.pair] } } })
      const cut = (who, r0, c0, size) => { for (let r = r0; r < r0 + size; r++) for (let c = c0; c < c0 + size; c++) { rows[r][c] = who; tone[who === 'R' ? 'now' : 'pair'].push([r, c]) } }
      yield draw('A sheet of dough, 7 long and 5 wide. Rosa and Emil cut squares from it in turn, each time as wide as the short side.')
      cut('R', 0, 0, 5)
      yield draw('The short side is 5, so Rosa cuts a square of 5 × 5. A second one does not fit. On the right 2 × 5 is left.')
      cut('E', 0, 5, 2)
      yield draw('Now the short side is 2. Emil may cut one square of 2 × 2 or two of them. Say he cuts one.')
      cut('R', 2, 5, 2)
      yield draw('Rosa cuts the next square of 2 × 2, as she must. Now 2 × 1 is left.')
      cut('E', 4, 5, 1); cut('E', 4, 6, 1)
      yield draw('Two squares of 1 × 1 fit, and Emil may cut both at once. Nothing is left, so he wins.')
      yield draw('Could Rosa have made sure that she wins? With 7 × 5 she could not. Return false.')
    },
  },
  cases: [
    { name: 'One tiny square', in: { length: 1, width: 1 } },
    { name: 'A narrow strip', in: { length: 11, width: 1 } },
    { name: 'One forced cut, then a choice', in: { length: 9, width: 7 } },
    { name: 'Forced cuts up to the end', in: { length: 8, width: 5 } },
    { name: 'One more forced cut', in: { length: 13, width: 8 } },
    { name: 'Both sides can be divided by 6', in: { length: 72, width: 42 } },
    { name: 'Just below the border', in: { length: 377, width: 233 } },
    { name: 'Just above the border', in: { length: 610, width: 377 } },
    { name: 'A long way of forced cuts', in: { length: 2584, width: 1597 } },
    { name: 'Too close below for decimals', in: { length: 433494437, width: 267914296 } },
    { name: 'Too close above for decimals', in: { length: 701408733, width: 433494437 } },
  ],
  large: [1000000, 1000000000],
  random(r, size) {
    const length = size ? r.int(Math.floor(size / 2), size) : r.int(1, 12)
    if (!size || r.chance(0.3)) return { length, width: r.int(1, length) }
    return { length, width: Math.max(1, Math.round(length / GOLD) + r.int(-3, 3)) }
  },
  worst: (n) => ({ length: n, width: Math.max(1, Math.round(n / GOLD)) }),

  approaches: [
    {
      id: 'try-every-number-of-squares',
      name: 'Try every number of squares',
      time: 'O(a²)', space: 'O(a)', growth: false,
      cost: 'a is the length. The worst sheets are narrow strips. From 100,000 × 1 every shorter strip comes up, each with as many cuts as it is long. That makes 5 billion cuts.',
      idea: [
        'Ask for each sheet: does the one whose turn it is win? Call the sheet **won** if so, and **lost** if not.',
        'If nothing is left, the other one has just cut the last square. So “nothing” counts as lost.',
        'For any other sheet try 1 square, 2 squares and so on. If one of these cuts leaves a lost sheet to the other one, this sheet is won. If all of them leave a won sheet, it is lost. Write each result down, because the same small sheets come up again and again.',
      ],
      right: 'Each cut makes the sheet smaller, so every game comes to an end. All cuts that are allowed are tried, and the one at turn takes a good one if there is any. That is what it means to play well.',
      use: 'For small sheets, and to test a faster way.',
      views: { sheet: { type: 'grid', look: 'map', label: 'one sheet, green or red: the first cut' }, known: { type: 'map', label: 'for the one at turn this sheet is' } },
      *steps({ length, width }) {
        const known = new Map()
        const draw = (at, say, a, b, tone = {}, now = [], pair = []) => ({ at, say, vars: { length: a, width: b }, sheet: { rows: blank(a, b), tone }, known: { pairs: [...known].map(([k, v]) => [k, v ? 'won' : 'lost']), tone: { now, pair } } })
        const left = (a, b, c) => [Math.max(a - c * b, b), Math.min(a - c * b, b)]
        const part = (a, b, c) => Array.from({ length: b }, (_, r) => Array.from({ length: c * b }, (_, col) => [r, col])).flat()
        yield draw('begin', `Rosa has the sheet ${name(length, width)}. Is it won or lost for her? That depends on the sheets which she can leave to Emil. So follow the cuts down to the end first.`, length, width)
        function* visit(a, b) {
          const key = name(a, b)
          if (known.has(key)) return known.get(key)
          if (!b) {
            known.set(key, false)
            yield draw('nothing', 'Nothing is left: the other one has just cut the last square and wins. So for the one at turn “nothing” is lost.', a, 0, {}, [key])
            return false
          }
          const fit = Math.floor(a / b), tried = []
          for (let c = 1; c <= fit; c++) {
            const next = left(a, b, c), to = name(...next)
            if (yield* visit(...next)) { tried.push(to); continue }
            known.set(key, true)
            const before = tried.length === 0 ? '' : tried.length === 1 ? `1 square would leave ${tried[0]}, and that is won for the other one. But ` : `up to ${tried.length} squares would leave a sheet that is won for the other one. But `
            yield draw(['cut', 'won'], `${key}: ${before}${before ? squares(c) : `cut ${squares(c)}. That`} leave${c > 1 && before ? '' : 's'} ${to}, which is lost for the other one. So ${key} is won.`, a, b, { good: part(a, b, c) }, [key], [to])
            return true
          }
          known.set(key, false)
          yield draw(['cut', 'lost'], fit === 1 ? `${key}: only 1 square fits, and it leaves ${tried[0]}. That is won for the other one. So ${key} is lost.` : `${key}: ${squares(fit)} fit, and every cut leaves a sheet that is won for the other one. So ${key} is lost.`, a, b, { bad: part(a, b, 1) }, [key], tried)
          return false
        }
        const answer = yield* visit(length, width)
        yield draw('begin', `${name(length, width)} is ${answer ? 'won' : 'lost'} for the one who begins, and that is Rosa. Return ${answer}.`, length, width, {}, [name(length, width)])
        return answer
      },
      code: {
        python: `
def can_rosa_win(length, width):
    known = {}

    def wins(a, b):
        if b == 0:
            return False                               #@ nothing
        if (a, b) not in known:
            known[(a, b)] = False                      #@ lost
            for squares in range(1, a // b + 1):
                rest = a - squares * b
                if not wins(max(rest, b), min(rest, b)):   #@ cut
                    known[(a, b)] = True               #@ won
                    break
        return known[(a, b)]

    return wins(length, width)                         #@ begin
`,
        js: `
function canRosaWin(length, width) {
  const known = new Map();

  function wins(a, b) {
    if (b === 0) return false;                         //@ nothing
    const key = a + ' ' + b;
    if (known.has(key)) return known.get(key);
    for (let squares = 1; squares * b <= a; squares++) {
      const rest = a - squares * b;
      if (!wins(Math.max(rest, b), Math.min(rest, b))) {   //@ cut
        known.set(key, true);                          //@ won
        return true;
      }
    }
    known.set(key, false);                             //@ lost
    return false;
  }

  return wins(length, width);                          //@ begin
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canRosaWin(int length, int width) {
    return wins(length, width, new HashMap<>());       //@ begin
  }

  static boolean wins(int a, int b, Map<String, Boolean> known) {
    if (b == 0) return false;                          //@ nothing
    String key = a + " " + b;
    if (known.containsKey(key)) return known.get(key);
    for (int squares = 1; squares <= a / b; squares++) {
      int rest = a - squares * b;
      if (!wins(Math.max(rest, b), Math.min(rest, b), known)) {   //@ cut
        known.put(key, true);                          //@ won
        return true;
      }
    }
    known.put(key, false);                             //@ lost
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <utility>
using namespace std;

bool wins(int a, int b, map<pair<int, int>, bool>& known) {
  if (b == 0) return false;                            //@ nothing
  auto found = known.find({a, b});
  if (found != known.end()) return found->second;
  for (int squares = 1; squares <= a / b; squares++) {
    int rest = a - squares * b;
    if (!wins(max(rest, b), min(rest, b), known)) {    //@ cut
      known[{a, b}] = true;                            //@ won
      return true;
    }
  }
  known[{a, b}] = false;                               //@ lost
  return false;
}

bool canRosaWin(int length, int width) {
  map<pair<int, int>, bool> known;
  return wins(length, width, known);                   //@ begin
}
`,
      },
    },
    {
      id: 'who-has-the-first-choice',
      name: 'Find out who has a choice first',
      time: 'O(log a)', space: 'O(1)',
      cost: 'After two forced cuts the long side is less than half of what it was. So even for a length of 1,000,000,000 there are at most 41 forced cuts.',
      idea: [
        'As long as only one square fits, nobody can choose anything: the cut is **forced**. A choice begins when at least 2 squares fit. Whoever has the first choice wins. Why?',
        'Take 5 × 2 with Emil at turn. If he cuts both squares, 2 × 1 is left for Rosa. If he cuts only one, 3 × 2 is left. Then her cut is forced, and it leaves 2 × 1 for him.',
        'So Emil decides **who gets 2 × 1**. If this sheet is lost for the one at turn, he leaves it to Rosa. If it is won, he takes care that he gets it himself. He need not even know which of the two is true to be sure that he can win.',
        'So walk through the forced cuts and count whose turn it is. Stop at the first choice. Only a sheet that is a square from the start needs a word of its own: Rosa takes all of it at once.',
      ],
      right: 'With any sheet on which at least 2 squares fit it is the same: cut as many as possible, or one less. If one less is cut, the rest of the long side is between one and two widths, so the next cut is forced and leads to the same small sheet. And if the squares fit exactly, one cuts all of them and has won at once.',
      use: 'The usual way. It is the calculation of the greatest common divisor, stopped as soon as a quotient is 2 or more.',
      views: { dough: { type: 'grid', look: 'map', label: 'the dough, R cut by Rosa, E by Emil' } },
      *steps({ length, width }) {
        const rows = blank(length, width), tone = { now: [], pair: [] }
        let a = length, b = width, turn = 'Rosa', at = [0, 0], flat = true
        const draw = (mark, say, plan = {}) => {
          const now = rows.map((r) => [...r]), look = { now: [...tone.now], pair: [...tone.pair] }
          for (const [who, list] of Object.entries(plan)) for (const [r, c] of list) { now[r][c] = who[0]; look[who === 'Rosa' ? 'now' : 'pair'].push([r, c]) }
          return { at: mark, say, vars: { length: a, width: b, turn }, dough: { rows: now, tone: look } }
        }
        const cells = (from, sheetFlat, size, many) => { const out = []; for (let s = 0; s < many; s++) for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) out.push(sheetFlat ? [from[0] + r, from[1] + s * size + c] : [from[0] + s * size + r, from[1] + c]); return out }
        const cut = (many) => {
          for (const [r, c] of cells(at, flat, b, many)) { rows[r][c] = turn[0]; tone[turn === 'Rosa' ? 'now' : 'pair'].push([r, c]) }
          at = flat ? [at[0], at[1] + many * b] : [at[0] + many * b, at[1]]
          const rest = a - many * b
          if (rest < b) { flat = !flat; [a, b] = [b, rest] } else a = rest
          turn = other(turn)
        }
        yield draw('begin', `Rosa begins with ${name(a, b)}. Follow the cuts as long as nobody can choose anything.`)
        let first = true
        while (a !== b && a < 2 * b) {
          const who = turn, before = name(a, b), size = b
          cut(1)
          yield draw(['forced', 'cut'], first ? `${before}: a second square of ${size} does not fit, because ${2 * size} is more than ${before.split(' ')[0]}. So ${who} has to cut one. ${name(a, b)} is left for ${turn}.` : `${before}: again only one square fits. ${who} has to cut it, and ${name(a, b)} is left for ${turn}.`)
          first = false
        }
        const winner = turn, answer = winner === 'Rosa', fit = Math.floor(a / b), rest = a % b
        if (!rest) {
          const say = fit === 1 ? `${name(a, b)} is a square. ${winner} cuts it, and nothing is left. So ${he(winner)} wins. Return ${answer}.` : `${name(a, b)}: ${squares(fit)} fit exactly. ${winner} cuts all of them, nothing is left, and ${he(winner)} wins. Return ${answer}.`
          const mark = cells(at, flat, b, fit)
          yield draw('choice', say, { [winner]: mark })
          return answer
        }
        const small = name(b, rest), most = cells(at, flat, b, fit)
        const every = fit === 2 ? 'both squares' : `all ${fit} squares`
        yield draw('choice', `${name(a, b)}: ${squares(fit)} fit, so ${winner} is the first who can choose. That is enough to win. What counts is the sheet that is left after ${every}: ${small}.`)
        // Who wins the small sheet?
        const wins = (x, y) => { let mine = true; while (x !== y && x < 2 * y) { [x, y] = [y, x - y]; mine = !mine } return mine }
        const good = wins(b, rest)
        yield draw([], `Is ${small} lost for the one at turn? Then ${winner} cuts ${every} and leaves it to ${other(winner)}.`, { [winner]: most })
        yield draw([], `Or is it won? Then ${winner} cuts only ${fit - 1}. ${name(b + rest, b)} is left, ${other(winner)} has to cut the last square of ${b}, and ${winner} gets ${small}.`, { [winner]: cells(at, flat, b, fit - 1), [other(winner)]: most.slice((fit - 1) * b * b) })
        yield draw('choice', `One of the two is true, so ${winner} wins in either case. Here ${small} is ${good ? 'won' : 'lost'}, so ${he(winner)} cuts ${good ? `only ${fit - 1}` : every}. Return ${answer}.`, { [winner]: cells(at, flat, b, good ? fit - 1 : fit) })
        return answer
      },
      code: {
        python: `
def can_rosa_win(length, width):
    rosas_turn = True                                  #@ begin
    while length != width and length < 2 * width:      #@ forced
        length, width = width, length - width          #@ cut
        rosas_turn = not rosas_turn
    return rosas_turn                                  #@ choice
`,
        js: `
function canRosaWin(length, width) {
  let rosasTurn = true;                                //@ begin
  while (length !== width && length < 2 * width) {     //@ forced
    [length, width] = [width, length - width];         //@ cut
    rosasTurn = !rosasTurn;
  }
  return rosasTurn;                                    //@ choice
}
`,
        java: `
class Solution {
  static boolean canRosaWin(int length, int width) {
    boolean rosasTurn = true;                          //@ begin
    while (length != width && length < 2 * width) {    //@ forced
      int rest = length - width;                       //@ cut
      length = width;
      width = rest;
      rosasTurn = !rosasTurn;
    }
    return rosasTurn;                                  //@ choice
  }
}
`,
        cpp: `
bool canRosaWin(int length, int width) {
  bool rosasTurn = true;                               //@ begin
  while (length != width && length < 2 * width) {      //@ forced
    int rest = length - width;                         //@ cut
    length = width;
    width = rest;
    rosasTurn = !rosasTurn;
  }
  return rosasTurn;                                    //@ choice
}
`,
      },
    },
    {
      id: 'golden-ratio',
      name: 'Compare with the golden ratio',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two multiplications and one comparison, however large the sheet is.',
      idea: [
        'Only the shape counts: how many times as long as wide is the sheet? Call this number the **ratio**. A sheet of 14 × 10 is played like 7 × 5, and both have the ratio 1.4.',
        'From ratio 2 on there is a choice, and the way before shows that the sheet is won then. Below 2 the cut is forced and gives another ratio: 1.4 becomes 2.5. The smaller the ratio was, the larger it gets, and the other way round.',
        'Exactly one ratio stays as it is after a forced cut: 1.618…, the **golden ratio**. From below it a cut always leads above it, and from above below it. So one of the two always gets the sheets above this border, and the other one those below. The first choice, from 2 on, comes above. So everything above the golden ratio is won, and everything below it is lost. Only the square, ratio 1, is an exception: it is won at once.',
        'To compare without decimals: the ratio is above the border exactly if `length · (length - width)` is more than `width · width`.',
      ],
      right: [
        'Where does this comparison come from? A forced cut turns length : width into width : (length - width). Below the border the ratio grows by this, above it gets smaller. So the ratio is above the border exactly if length : width is more than width : (length - width). Multiply both sides by width and by (length - width).',
        'Both sides are whole numbers, and they are never equal, since the golden ratio is not a fraction. The sheets get smaller, so the forced cuts come to an end, and they can only end with a choice.',
      ],
      use: 'The shortest way. In Java and C++ the products need 64 bits, and in JavaScript BigInt, because they can be as large as a 1 with 18 zeros.',
      views: { ratio: { type: 'line', label: 'length for each 100 of width, up to 300' }, turns: { type: 'grid', label: 'the sheets, one forced cut after another' } },
      *steps({ length, width }) {
        const chain = [[length, width]]
        for (let [a, b] = chain[0]; a !== b && a < 2 * b;) { [a, b] = [b, a - b]; chain.push([a, b]) }
        const per = ([a, b]) => Math.min(300, Math.round((100 * a) / b)), to = 300, short = (a, b) => String(Number((a / b).toFixed(2))), answer = chain.length % 2 === 1
        const cells = (n) => chain.map(([a, b], i) => (i < n ? [a, b, short(a, b)] : ['', '', '']))
        const won = ([a, b]) => a === b || a * (a - b) > b * b
        const draw = (at, say, n, zones = true, vars = {}) => ({
          at, say, vars: { length, width, ...vars },
          ratio: { from: 100, to, points: [per(chain[n - 1])], at: { [n % 2 ? 'Rosa' : 'Emil']: per(chain[n - 1]) }, tone: { now: [per(chain[n - 1])] }, span: zones ? { lost: [105, 156, 'bad'], won: [167, 295, 'good'] } : { choice: [205, 295, 'good'] } },
          turns: { rows: cells(n), top: ['long', 'wide', 'ratio'], left: chain.map((_, i) => (i % 2 ? 'Emil' : 'Rosa')), tone: { now: [[n - 1, 2]] } },
        })
        const [a, b] = chain[0]
        yield draw([], `${name(a, b)}: the sheet is ${short(a, b)} times as long as wide. ${a === b ? 'It is a square, so Rosa takes all of it.' : a >= 2 * b ? 'From 2 on more than one square fits. So Rosa has a choice.' : 'From 2 on somebody has a choice, and there the one at turn wins. Below 2 the cut is forced.'}`, 1, false)
        if (a !== b && a < 2 * b) {
          yield draw([], 'A forced cut leaves one ratio as it is: 1.618, here 162. From below it a cut leads above it, and back. So one of the two always gets the sheets above, up to the choice.', 1)
          for (let i = 1; i < chain.length; i++) {
            const [x, y] = chain[i], up = per(chain[i]) > per(chain[i - 1])
            yield draw([], `${i % 2 ? 'Rosa' : 'Emil'} cuts a square, and ${name(x, y)} is left for ${i % 2 ? 'Emil' : 'Rosa'}. The ratio jumps ${up ? 'up' : 'down'} to ${short(x, y)}${x === y ? '. A square is the exception: it is won at once' : x >= 2 * y ? ', and here is the first choice' : `, to the ${up ? 'won' : 'lost'} side`}.`, i + 1)
          }
        }
        if (a === b) yield draw('square', `length and width are equal. Return true.`, 1)
        else yield draw('compare', `None of these cuts is needed. ${a} · (${a} - ${b}) = ${a * (a - b)}, and ${b} · ${b} = ${b * b}. The first is ${won(chain[0]) ? 'larger, so the ratio is above the border' : 'smaller, so the ratio is below the border'}. Return ${won(chain[0])}.`, 1)
        return answer
      },
      code: {
        python: `
def can_rosa_win(length, width):
    if length == width:
        return True                                    #@ square
    return length * (length - width) > width * width   #@ compare
`,
        js: `
function canRosaWin(length, width) {
  if (length === width) return true;                   //@ square
  const a = BigInt(length), b = BigInt(width);
  return a * (a - b) > b * b;                          //@ compare
}
`,
        java: `
class Solution {
  static boolean canRosaWin(int length, int width) {
    if (length == width) return true;                  //@ square
    long a = length, b = width;
    return a * (a - b) > b * b;                        //@ compare
  }
}
`,
        cpp: `
bool canRosaWin(int length, int width) {
  if (length == width) return true;                    //@ square
  long long a = length, b = width;
  return a * (a - b) > b * b;                          //@ compare
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always cuts as many squares as fit',
      js: `
function canRosaWin(length, width) {
  let turns = 0;
  while (width > 0) { [length, width] = [width, length % width]; turns++; }
  return turns % 2 === 1;
}
`,
    },
    {
      name: 'Always cuts a single square',
      js: `
function canRosaWin(length, width) {
  let turns = 0;
  while (width > 0) { turns += Math.floor(length / width); [length, width] = [width, length % width]; }
  return turns % 2 === 1;
}
`,
    },
    {
      name: 'Looks only for a choice in the first turn',
      js: `
function canRosaWin(length, width) {
  return length === width || length >= 2 * width;
}
`,
    },
    {
      name: 'Forgets the square',
      js: `
function canRosaWin(length, width) {
  let turn = true;
  while (length < 2 * width && width > 0) { [length, width] = [width, length - width]; turn = !turn; }
  return turn;
}
`,
    },
  ],
  mistakes: [
    { title: 'Always cutting as much as possible', text: 'With 5 × 2 that leaves 2 × 1, and the other one cuts both squares and wins. If only one square is cut, the other one has to cut the next one, and 2 × 1 comes back.', wrong: 'Always cuts as many squares as fit', shows: { length: 7, width: 5 } },
    { title: 'Counting single squares', text: 'If everybody cut one square each time, only odd or even would count. But whoever may cut several can change that. With 8 × 2 Rosa cuts all four squares at once.', wrong: 'Always cuts a single square', shows: { length: 8, width: 2 } },
    { title: 'Stopping after the first turn', text: 'If Rosa has no choice at once, she has not lost yet. With 5 × 3 she must leave 3 × 2, Emil must leave 2 × 1, and there she is the first who can choose.', wrong: 'Looks only for a choice in the first turn', shows: { length: 5, width: 3 } },
    { title: 'Comparing with 1.618 in decimals', text: 'The ratio 987 : 610 is 1.61803279, and the golden ratio is 1.61803399. For larger sheets the two agree in more digits than a double can hold. Compare the products in whole numbers instead, in 64 bits.' },
  ],
  questions: [
    { q: 'What does this have to do with the greatest common divisor?', a: 'Taking the smaller number away from the larger one until one is 0 is the oldest way to find the greatest common divisor of two numbers. The last squares that are cut have exactly this side: 6 with a sheet of 72 × 42. For the question who wins it does not matter how large it is.' },
    { q: 'How do I find a good cut when I have a choice?', a: 'Look at the small sheet that is left if you cut as many squares as fit. Use the comparison with the golden ratio on it. If it is lost, leave it to the other one. If it is won, cut one square less.' },
    { q: 'Which sheets have the longest way of forced cuts?', a: 'Those whose sides are neighbours in the row 1, 2, 3, 5, 8, 13, 21, in which each number is the sum of the two before. From 13 × 8 every cut is forced: 8 × 5, 5 × 3, 3 × 2 and 2 × 1. Their ratios come close to the golden ratio from both sides.' },
    { q: 'What if whoever cuts the last square loses?', a: 'Then only the square changes. With 4 × 4 Rosa has to cut all of it and loses. If 2 or more squares fit exactly, one cuts all but one and leaves a square to the other one. So whoever has the first choice still wins.' },
    { q: 'Who has the better chances?', a: 'If the ratio is drawn at random between 1 and 2, Rosa loses for all below 1.618, so in 62 of 100 cases. But if more than one square fits at the start, she always wins.' },
  ],
  related: ['greatest-common-divisor', 'take-one-to-k-stones', 'token-on-a-network-of-arrows', 'last-stone-loses'],
}
