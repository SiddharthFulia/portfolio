const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FACE = { L: '\\', R: '/', '.': '|' }
const faces = (letters) => [...letters].map((c) => FACE[c])
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const places = (xs) => `${xs.length > 1 ? 'places' : 'place'} ${list(xs)}`
const PUSHES = { type: 'row', label: 'pushes' }, DOMINOES = { type: 'row', label: 'dominoes' }

export default {
  rank: 697,
  title: 'How a row of dominoes ends up',
  also: ['push dominoes', 'falling dominoes', 'dominoes left and right'],
  level: 'medium',
  tags: ['two pointers', 'simulation'],
  topics: ['arrays'],
  about: 'Some dominoes in a row are pushed to the left or right at the same moment. Work out which ones fall, and which stay up.',

  task: [
    'Dominoes stand upright in a row. At the same moment some of them get a push. In the text `row` each domino is one letter: `L` for a push to the left, `R` for a push to the right and `.` for no push.',
    'A pushed domino falls. One second later it knocks over its neighbour on that side, if that one still stands, and so it goes on. If a standing domino is hit **from both sides in the same second**, the two blows cancel each other and it stays up. Against a domino that has already fallen nothing happens.',
    'Return the row as it looks in the end: `L` for fallen to the left, `R` for fallen to the right, `.` for still standing.',
  ],
  call: {
    name: 'rowInTheEnd',
    takes: { row: { type: 'string', label: 'The pushes', least: 1, upTo: 100000, most: 8, letters: 'LR.', lettersSay: 'only L, R and the dot' } },
    gives: 'string',
  },
  examples: [
    { in: { row: '.L.R...L' }, out: 'LL.RR.LL', why: 'The first L knocks over the domino at place 0. Place 2 stands between two that fall away from it. Between the R and the last L the middle one is hit from both sides at once and stays up.' },
    { in: { row: '..R....L' }, out: '..RRRLLL', why: 'Four dominoes stand between the R and the L. Two fall to each side, and the middle two lean against each other. Nobody touches the first two.' },
    { in: { row: 'L..R..' }, out: 'L..RRR', why: 'The two between the L and the R stay up, because both fall away from them. Behind the R all go down to the end of the row.' },
  ],
  limits: [
    { is: '1 to 100,000 dominoes', so: 'A single push can run through the whole row. If you go through all dominoes for every second, that is up to 10 billion steps.' },
    { is: 'Only the letters L, R and the dot' },
  ],
  hints: [
    'Look at two pushed dominoes with only unpushed ones between them. Can anything outside of these two change what happens between them?',
    'There are only four ways in which two pushed ones can stand next to each other: L and L, R and R, L and R, R and L. What happens in each case?',
    'The two ends of the row have a pushed domino on one side only. Which unseen domino could you put in front of the row and behind it, so that nothing changes?',
  ],
  asks: {
    views: { pushes: PUSHES, dominoes: DOMINOES },
    *steps({ row }) {
      const draw = (say, state, tone = {}) => ({ say, pushes: { cells: row }, dominoes: { cells: faces(state), tone } })
      yield draw('Eight dominoes stand in a row. Three of them get a push at the same moment.', '........')
      yield draw('L falls to the left, R to the right.', row, { now: [1, 3, 7] })
      yield draw('A second later each of them knocks over its neighbour on that side.', 'LL.RR.LL', { good: [0, 4, 6] })
      yield draw('Place 2 stands between two that fall away from it. Nobody touches it.', 'LL.RR.LL', { pair: [2] })
      yield draw('Place 5 is hit from both sides in the same second. The blows cancel out, so it stays up.', 'LL.RR.LL', { pair: [5] })
      yield draw('Nothing moves any more. Return "LL.RR.LL".', 'LL.RR.LL')
    },
  },
  cases: [
    { name: 'Nobody pushes', in: { row: '....' } },
    { name: 'A single domino', in: { row: 'R' } },
    { name: 'One push runs to the right end', in: { row: '.R....' } },
    { name: 'One push runs to the left end', in: { row: '....L.' } },
    { name: 'All pushed', in: { row: 'LRRLLR' } },
    { name: 'Two pushed the same way', in: { row: 'R...R.' } },
    { name: 'Towards each other, two between', in: { row: 'R..L' } },
    { name: 'Towards each other, five between', in: { row: 'R.....L' } },
    { name: 'Away from each other', in: { row: 'L...R' } },
    { name: 'A single one in the middle', in: { row: 'R.L.R.L' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const quiet = n > 8 ? 0.9 : r.pick([0.4, 0.6, 0.8])
    return { row: range(0, n).map(() => (r.chance(quiet) ? '.' : r.pick(['L', 'R']))).join('') }
  },
  worst: (n) => ({ row: `R${'.'.repeat(n - 1)}` }),

  approaches: [
    {
      id: 'second-by-second',
      name: 'Play it second by second',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Every second looks at all n dominoes. If one push runs through the whole row, that takes n seconds.',
      idea: [
        'Do what nature does. In every second go through all dominoes that still stand and look at both neighbours: does the left one fall to the right, does the right one fall to the left?',
        'Hit from one side only, it falls. Hit from both or from none, it stays. Write the new state into a second row, because all of this happens at the same time.',
        'If nothing fell in a second, nothing will ever fall again.',
      ],
      right: 'It follows the rules word by word. Because of the second row no domino sees what another one does in the same second. One that is hit from both sides once is held by both for good, so looking at it again changes nothing.',
      use: 'To understand the rules, and as a test for quicker ways.',
      views: { pushes: PUSHES, dominoes: DOMINOES },
      *steps({ row }) {
        let now = [...row], seconds = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, pushes: { cells: row }, dominoes: { cells: faces(now), tone } })
        const pushed = now.flatMap((c, i) => (c !== '.' ? [i] : []))
        yield draw('begin', pushed.length ? 'The pushed dominoes tip over. All others still stand.' : 'Nobody was pushed, so all of them stand.', { now: pushed })
        for (;;) {
          const next = [...now], fell = [], held = []
          for (let i = 0; i < now.length; i++) {
            if (now[i] !== '.') continue
            const left = now[i - 1] === 'R', right = now[i + 1] === 'L'
            if (left !== right) { next[i] = left ? 'R' : 'L'; fell.push(i) } else if (left) held.push(i)
          }
          seconds++
          now = next
          const stays = held.length ? ` Hit from both sides, ${places(held)} ${held.length > 1 ? 'stay' : 'stays'} up.` : ''
          if (!fell.length) { yield draw('look', `Second ${seconds}: no other domino falls.${stays}`, { pair: held }); break }
          yield draw(['look', 'fall'], `Second ${seconds}: hit from one side, ${places(fell)} ${fell.length > 1 ? 'fall' : 'falls'}.${stays}`, { good: fell, pair: held })
        }
        yield draw('end', `Everything is at rest. The answer is "${now.join('')}".`)
        return now.join('')
      },
      code: {
        python: `
def row_in_the_end(row):
    now, moving = list(row), True              #@ begin
    n = len(now)
    while moving:
        after, moving = now[:], False
        for i in range(n):
            if now[i] != ".":
                continue
            left = i > 0 and now[i - 1] == "R"
            right = i + 1 < n and now[i + 1] == "L"
            if left != right:                  #@ look
                after[i] = "R" if left else "L"         #@ fall
                moving = True
        now = after
    return "".join(now)                        #@ end
`,
        js: `
function rowInTheEnd(row) {
  let now = [...row], moving = true;           //@ begin
  while (moving) {
    const next = now.slice();
    moving = false;
    for (let i = 0; i < now.length; i++) {
      if (now[i] !== '.') continue;
      const left = now[i - 1] === 'R';
      const right = now[i + 1] === 'L';
      if (left !== right) {                  //@ look
        next[i] = left ? 'R' : 'L';            //@ fall
        moving = true;
      }
    }
    now = next;
  }
  return now.join('');                         //@ end
}
`,
        java: `
class Solution {
  static String rowInTheEnd(String row) {
    char[] now = row.toCharArray();            //@ begin
    int n = now.length;
    boolean moving = true;
    while (moving) {
      char[] next = now.clone();
      moving = false;
      for (int i = 0; i < n; i++) {
        if (now[i] != '.') continue;
        boolean left = i > 0 && now[i - 1] == 'R';
        boolean right = i + 1 < n && now[i + 1] == 'L';
        if (left != right) {                  //@ look
          next[i] = left ? 'R' : 'L';          //@ fall
          moving = true;
        }
      }
      now = next;
    }
    return new String(now);                    //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string rowInTheEnd(const string& row) {
  string now = row;                            //@ begin
  int n = now.size();
  bool moving = true;
  while (moving) {
    string next = now;
    moving = false;
    for (int i = 0; i < n; i++) {
      if (now[i] != '.') continue;
      bool left = i > 0 && now[i - 1] == 'R';
      bool right = i + 1 < n && now[i + 1] == 'L';
      if (left != right) {                  //@ look
        next[i] = left ? 'R' : 'L';            //@ fall
        moving = true;
      }
    }
    now = next;
  }
  return now;                                  //@ end
}
`,
      },
    },
    {
      id: 'which-push-first',
      name: 'Which push arrives first?',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to the right, one to the left and one to compare. The two rows of distances take 2 · n places.',
      idea: [
        'For each domino only two pushes matter: the nearest R on its left, unless an L stands in between, and the nearest L on its right, unless an R stands in between.',
        'Each second a push gets one domino further. So count the steps from the R in a walk to the right, and the steps from the L in a walk to the left. If no push comes from that side, write ∞.',
        'The smaller number arrives first and decides. If both are equal, the domino stays up: either both pushes arrive together, or none ever does.',
      ],
      right: 'A push from the left stops at the first L and at nothing else on its way, except where the wave from the other side has been earlier. In that case the other number is the smaller one there. So comparing the two numbers says who really arrives.',
      use: 'When you also want to know when each domino falls: the smaller number is the second in which it happens.',
      views: { pushes: PUSHES, left: { type: 'row', label: 'steps from an R on the left', index: false }, right: { type: 'row', label: 'steps from an L on the right', index: false }, dominoes: DOMINOES },
      *steps({ row }) {
        const n = row.length, left = Array(n).fill(''), right = Array(n).fill(''), end = Array(n).fill('')
        const text = (x) => (x === Infinity ? '∞' : x)
        const draw = (at, say, i, tones = {}) => ({ at, say, vars: {}, pushes: { cells: row, ...(i === undefined ? {} : { at: { i } }) }, left: { cells: [...left], tone: tones.left ?? {} }, right: { cells: [...right], tone: tones.right ?? {} }, dominoes: { cells: end.map((c) => FACE[c] ?? ''), tone: tones.end ?? {} } })
        yield draw('begin', 'For every domino, count how far away the push is that comes from the left, and the one from the right.')
        const L = [], R = []
        let steps = Infinity
        for (let i = 0; i < n; i++) {
          const before = steps
          steps = row[i] === 'R' ? 0 : row[i] === 'L' ? Infinity : steps + 1
          L.push(steps)
          left[i] = text(steps)
          yield draw('left', row[i] === 'R' ? `An R at place ${i}. Begin to count from here: 0.` : row[i] === 'L' ? `The L at place ${i} falls to the left. No push from the left gets past it: ∞.` : before === Infinity ? `No push comes from the left at place ${i}: ∞.` : `Place ${i} is one further away from the R: ${steps}.`, i, { left: { now: [i] } })
        }
        steps = Infinity
        for (let i = n - 1; i >= 0; i--) {
          const before = steps
          steps = row[i] === 'L' ? 0 : row[i] === 'R' ? Infinity : steps + 1
          R[i] = steps
          right[i] = text(steps)
          yield draw('right', row[i] === 'L' ? `${i === n - 1 ? 'Now from the right. ' : ''}An L at place ${i}. Begin to count from here: 0.` : row[i] === 'R' ? `The R at place ${i} falls to the right. No push from the right gets past it: ∞.` : before === Infinity ? `${i === n - 1 ? 'Now from the right. ' : ''}No push comes from there at place ${i}: ∞.` : `Place ${i} is one further away from the L: ${steps}.`, i, { right: { now: [i] } })
        }
        for (let i = 0; i < n; i++) {
          const a = L[i], b = R[i]
          end[i] = a === b ? '.' : a < b ? 'R' : 'L'
          yield draw('decide', a === b ? (a === Infinity ? `Place ${i}: no push ever arrives, so it stays up.` : `Place ${i}: both pushes need ${a}. They arrive together, so it stays up.`) : Math.min(a, b) === 0 ? `Place ${i} was pushed itself, so it falls to the ${a < b ? 'right' : 'left'}.` : `Place ${i}: ${text(a)} from the left, ${text(b)} from the right. The ${a < b ? 'left' : 'right'} push is first, so it falls to the ${a < b ? 'right' : 'left'}.`, i, { left: { [a < b ? 'good' : 'pair']: [i] }, right: { [b < a ? 'good' : 'pair']: [i] }, end: { [a === b ? 'pair' : 'good']: [i] } })
        }
        yield draw('end', `Every domino is decided. The answer is "${end.join('')}".`)
        return end.join('')
      },
      code: {
        python: `
def row_in_the_end(row):
    far = float("inf")
    left, right = [], []                       #@ begin
    steps = far
    for push in row:
        steps = 0 if push == "R" else far if push == "L" else steps + 1   #@ left
        left.append(steps)
    steps = far
    for push in reversed(row):
        steps = 0 if push == "L" else far if push == "R" else steps + 1   #@ right
        right.append(steps)
    right.reverse()
    end = []
    for a, b in zip(left, right):
        end.append("." if a == b else "R" if a < b else "L")   #@ decide
    return "".join(end)                        #@ end
`,
        js: `
function rowInTheEnd(row) {
  const n = row.length, left = [], right = [];   //@ begin
  let steps = Infinity;
  for (let i = 0; i < n; i++) {
    steps = row[i] === 'R' ? 0 : row[i] === 'L' ? Infinity : steps + 1;   //@ left
    left[i] = steps;
  }
  steps = Infinity;
  for (let i = n - 1; i >= 0; i--) {
    steps = row[i] === 'L' ? 0 : row[i] === 'R' ? Infinity : steps + 1;   //@ right
    right[i] = steps;
  }
  const end = [];
  for (let i = 0; i < n; i++) {
    end.push(left[i] === right[i] ? '.' : left[i] < right[i] ? 'R' : 'L');   //@ decide
  }
  return end.join('');                         //@ end
}
`,
        java: `
class Solution {
  static String rowInTheEnd(String row) {
    int n = row.length(), far = n;             // every real distance is smaller than n
    int[] left = new int[n], right = new int[n];   //@ begin
    int steps = far;
    for (int i = 0; i < n; i++) {
      char push = row.charAt(i);
      steps = push == 'R' ? 0 : push == 'L' ? far : Math.min(far, steps + 1);   //@ left
      left[i] = steps;
    }
    steps = far;
    for (int i = n - 1; i >= 0; i--) {
      char push = row.charAt(i);
      steps = push == 'L' ? 0 : push == 'R' ? far : Math.min(far, steps + 1);   //@ right
      right[i] = steps;
    }
    StringBuilder end = new StringBuilder();
    for (int i = 0; i < n; i++) {
      end.append(left[i] == right[i] ? '.' : left[i] < right[i] ? 'R' : 'L');   //@ decide
    }
    return end.toString();                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string rowInTheEnd(const string& row) {
  int n = row.size(), far = n;                 // every real distance is smaller than n
  vector<int> left(n), right(n);               //@ begin
  int steps = far;
  for (int i = 0; i < n; i++) {
    steps = row[i] == 'R' ? 0 : row[i] == 'L' ? far : min(far, steps + 1);   //@ left
    left[i] = steps;
  }
  steps = far;
  for (int i = n - 1; i >= 0; i--) {
    steps = row[i] == 'L' ? 0 : row[i] == 'R' ? far : min(far, steps + 1);   //@ right
    right[i] = steps;
  }
  string end;
  for (int i = 0; i < n; i++) {
    end += left[i] == right[i] ? '.' : left[i] < right[i] ? 'R' : 'L';   //@ decide
  }
  return end;                                  //@ end
}
`,
      },
    },
    {
      id: 'gap-by-gap',
      name: 'Gap by gap, with four kinds of gaps',
      time: 'O(n)', space: 'O(n)',
      cost: 'Finding the next pushed domino takes one walk over the row, and each gap is filled at most once. The row itself is the only copy.',
      idea: [
        'Go from one pushed domino, `a`, to the next one, `b`. What happens between them depends on these two alone.',
        'Do both fall the same way? Then all between them fall that way too. Do they fall away from each other, L and R? Then nothing between them moves. Do they fall towards each other, R and L? Then two pointers close in from both sides, and if one domino is left in the middle, it stays up.',
        'For the ends of the row put an unseen L in front and an unseen R behind. They fall away from the row and change nothing, but now every domino stands in a gap between two pushed ones.',
      ],
      right: 'A pushed domino falls in the first moment and never moves again, so no wave can get past it. That makes the gaps independent. Between R and L both waves move one domino a second, so they meet exactly in the middle.',
      use: 'The way to go: every stretch is settled at once, and the four cases are easy to check one by one.',
      views: { pushes: { type: 'row', label: 'pushes, and an unseen one at each end' }, dominoes: DOMINOES },
      *steps({ row }) {
        const given = [...`L${row}R`], s = [...given], n = s.length
        const draw = (at, say, spots, tone = {}) => ({ at, say, vars: {}, pushes: { cells: given, at: spots, tone: { kept: [0, n - 1], ...(tone.top ?? {}) } }, dominoes: { cells: faces(s), at: tone.at ?? {}, tone: tone.end ?? {} } })
        yield draw('begin', 'Put an unseen L in front and an unseen R behind. They fall away from the row, so they change nothing.', {})
        let a = 0
        for (let b = 1; b < n; b++) {
          if (s[b] === '.') continue
          const between = range(a + 1, b), ends = { a, b }, top = { now: [a, b], kept: [0, n - 1].filter((k) => k !== a && k !== b) }, some = between.length
          const it = some === 1 ? 'the one' : `all ${some}`
          if (!some) yield draw('kind', `${s[a]} at ${a} and ${s[b]} at ${b} stand side by side. There is nothing between them.`, ends, { top })
          else if (s[a] === s[b]) {
            for (const i of between) s[i] = s[a]
            yield draw(['kind', 'same'], `${s[a]} at ${a} and ${s[b]} at ${b}: both fall to the ${s[a] === 'L' ? 'left' : 'right'}, and so ${some === 1 ? 'does' : 'do'} ${it} between them.`, ends, { top, end: { good: between } })
          } else if (s[a] === 'L') yield draw(['kind', 'ask'], `L at ${a} and R at ${b} fall away from each other. Nobody touches ${it} between them.`, ends, { top, end: { pair: between } })
          else {
            yield draw(['kind', 'ask', 'in'], `R at ${a} and L at ${b} fall towards each other. Go in from both sides.`, ends, { top })
            let lo = a + 1, hi = b - 1
            for (; lo < hi; lo++, hi--) {
              s[lo] = 'R'
              s[hi] = 'L'
              yield draw('meet', `Place ${lo} falls to the right, place ${hi} to the left.${hi === lo + 1 ? ' They lean against each other.' : ''}`, ends, { top, at: { lo, hi }, end: { good: [lo, hi] } })
            }
            if (lo === hi) yield draw('close', `Place ${lo} is in the middle. It is hit from both sides at once, so it stays up.`, ends, { top, at: { lo, hi }, end: { pair: [lo] } })
          }
          a = b
        }
        const out = s.slice(1, -1).join('')
        yield draw('end', `Take the two unseen ones away again. The answer is "${out}".`, {}, { top: { kept: [], gone: [0, n - 1] }, end: { gone: [0, n - 1] } })
        return out
      },
      code: {
        python: `
def row_in_the_end(row):
    s = list("L" + row + "R")                  #@ begin
    a = 0
    for b in range(1, len(s)):
        if s[b] == ".":
            continue
        if s[a] == s[b]:                       #@ kind
            for i in range(a + 1, b):
                s[i] = s[a]                    #@ same
        elif s[a] == "R":                      #@ ask
            lo, hi = a + 1, b - 1              #@ in
            while lo < hi:                     #@ close
                s[lo], s[hi] = "R", "L"        #@ meet
                lo, hi = lo + 1, hi - 1
        a = b
    return "".join(s[1:-1])                    #@ end
`,
        js: `
function rowInTheEnd(row) {
  const s = ['L', ...row, 'R'];                //@ begin
  let a = 0;
  for (let b = 1; b < s.length; b++) {
    if (s[b] === '.') continue;
    if (s[a] === s[b]) {                       //@ kind
      for (let i = a + 1; i < b; i++) s[i] = s[a];   //@ same
    } else if (s[a] === 'R') {                 //@ ask
      let lo = a + 1, hi = b - 1;              //@ in
      while (lo < hi) {                        //@ close
        s[lo++] = 'R';                         //@ meet
        s[hi--] = 'L';                         //@ meet
      }
    }
    a = b;
  }
  return s.slice(1, -1).join('');              //@ end
}
`,
        java: `
class Solution {
  static String rowInTheEnd(String row) {
    char[] s = ("L" + row + "R").toCharArray();   //@ begin
    int a = 0;
    for (int b = 1; b < s.length; b++) {
      if (s[b] == '.') continue;
      if (s[a] == s[b]) {                      //@ kind
        for (int i = a + 1; i < b; i++) s[i] = s[a];   //@ same
      } else if (s[a] == 'R') {                //@ ask
        int lo = a + 1, hi = b - 1;            //@ in
        while (lo < hi) {                      //@ close
          s[lo++] = 'R';                       //@ meet
          s[hi--] = 'L';                       //@ meet
        }
      }
      a = b;
    }
    return new String(s, 1, s.length - 2);     //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string rowInTheEnd(const string& row) {
  string s = "L" + row + "R";                  //@ begin
  int a = 0;
  for (int b = 1; b < (int)s.size(); b++) {
    if (s[b] == '.') continue;
    if (s[a] == s[b]) {                        //@ kind
      for (int i = a + 1; i < b; i++) s[i] = s[a];   //@ same
    } else if (s[a] == 'R') {                  //@ ask
      int lo = a + 1, hi = b - 1;              //@ in
      while (lo < hi) {                        //@ close
        s[lo++] = 'R';                         //@ meet
        s[hi--] = 'L';                         //@ meet
      }
    }
    a = b;
  }
  return s.substr(1, s.size() - 2);            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets one push run through before the next',
      js: `
function rowInTheEnd(row) {
  const s = [...row];
  for (let i = 1; i < s.length; i++) if (s[i] === '.' && s[i - 1] === 'R') s[i] = 'R';
  for (let i = s.length - 2; i >= 0; i--) if (s[i] === '.' && s[i + 1] === 'L') s[i] = 'L';
  return s.join('');
}
`,
    },
    {
      name: 'Lets the middle one fall as well',
      js: `
function rowInTheEnd(row) {
  const s = ['L', ...row, 'R'];
  let a = 0;
  for (let b = 1; b < s.length; b++) {
    if (s[b] === '.') continue;
    if (s[a] === s[b]) { for (let i = a + 1; i < b; i++) s[i] = s[a]; }
    else if (s[a] === 'R') { for (let lo = a + 1, hi = b - 1; lo <= hi; lo++, hi--) { s[hi] = 'L'; s[lo] = 'R'; } }
    a = b;
  }
  return s.slice(1, -1).join('');
}
`,
    },
    {
      name: 'Forgets the two ends of the row',
      js: `
function rowInTheEnd(row) {
  const s = [...row];
  let a = -1;
  for (let b = 0; b < s.length; b++) {
    if (s[b] === '.') continue;
    if (a >= 0 && s[a] === s[b]) { for (let i = a + 1; i < b; i++) s[i] = s[a]; }
    else if (a >= 0 && s[a] === 'R') { for (let lo = a + 1, hi = b - 1; lo < hi; lo++, hi--) { s[lo] = 'R'; s[hi] = 'L'; } }
    a = b;
  }
  return s.join('');
}
`,
    },
    {
      name: 'Follows the nearest push, whatever its direction',
      js: `
function rowInTheEnd(row) {
  const n = row.length;
  return [...row].map((c, i) => {
    if (c !== '.') return c;
    let p = i, q = i;
    while (p >= 0 && row[p] === '.') p--;
    while (q < n && row[q] === '.') q++;
    const a = p >= 0 ? i - p : Infinity, b = q < n ? q - i : Infinity;
    if (a === b) return a === Infinity || row[p] !== row[q] ? '.' : row[p];
    return a < b ? row[p] : row[q];
  }).join('');
}
`,
    },
  ],
  mistakes: [
    { title: 'Playing one push after the other', text: 'All pushes happen at the same moment. If the R runs first, it knocks over dominoes that the L from the other side would have reached earlier.', wrong: 'Lets one push run through before the next', shows: { row: 'R....L' } },
    { title: 'Knocking over the one in the middle', text: 'With an odd number between R and L one domino is hit from both sides in the same second. It stays up, so the pointers have to stop before they meet: `lo < hi`, not `lo <= hi`.', wrong: 'Lets the middle one fall as well', shows: { row: 'R.L' } },
    { title: 'Leaving out the ends', text: 'The dominoes before the first push and behind the last one stand in no gap between two pushed ones. Without the two unseen dominoes they need code of their own, and that is often forgotten.', wrong: 'Forgets the two ends of the row', shows: { row: '.L..R.' } },
    { title: 'Asking only which push is nearest', text: 'A push only reaches the dominoes on the side to which it falls. An L does nothing for the ones on its right, however close they stand.', wrong: 'Follows the nearest push, whatever its direction', shows: { row: 'L..R' } },
  ],
  questions: [
    { q: 'Why does an unseen L in front of the row change nothing?', a: 'It falls to the left, away from the row, so it touches nobody. But if the first push in the row is an L too, the two form a gap of the kind “same way”, and everything in it falls to the left, which is right.' },
    { q: 'Can a wave from one gap run into the next?', a: 'No. Between two gaps stands a domino that was pushed itself. It has fallen in the very first moment, and against a fallen domino nothing happens any more.' },
    { q: 'How many seconds does it all take?', a: 'Until the last domino falls. In the second way each one that falls does so after the smaller of its two numbers. In a gap of k dominoes between R and L the last two fall after k / 2 seconds, rounded down. In a gap that falls one way it takes k seconds.' },
    { q: 'Could the row be changed in place, without a copy?', a: 'In C++ yes, because a text can be changed there. In Python, JavaScript and Java a text is fixed, so a list of letters is needed anyway.' },
  ],
  related: ['rain-that-stays-between-the-bars', 'longest-mountain', 'distance-to-the-nearest-zero', 'next-larger-value-to-the-right'],
}
