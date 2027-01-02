const M = 1000000007
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const house = (h) => (h === 0 ? 'door' : h < 0 ? `−${-h}` : String(h))
const SHOWN = 16
const waysSay = (n) => (n === 1 ? '1 way' : `${n} ways`)
// The houses one walk leads to, the door first
const placesOf = (walk) => { const out = [0]; for (const s of walk) out.push(out.at(-1) + (s === 'R' ? 1 : -1)); return out }
// Ways to each house from -far to far after every step
const tableOf = (n) => {
  const far = Math.floor(n / 2), rows = [between(-far, far).map((h) => (h ? 0 : 1))]
  for (let s = 1; s <= n; s++) { const old = rows.at(-1); rows.push(old.map((_, i) => ((old[i - 1] ?? 0) + (old[i + 1] ?? 0)) % M)) }
  return { far, rows }
}
// n · (n - 1) · … over 1 · 2 · …, in whole numbers of any length
const chosen = (n) => { if (n % 2) return 0; let out = 1n; for (let i = 1n; i <= BigInt(n / 2); i++) out = (out * (BigInt(n) + 1n - i)) / i; return Number(out % BigInt(M)) }

export default {
  rank: 20008,
  title: 'Ways to be home after n steps',
  known: ['random walk', 'central binomial coefficient'],
  also: ['walks that return to the start', 'number of closed walks on a line', 'left right steps back to origin', 'drunkard walk'],
  level: 'easy',
  sections: ['dp-advanced'],
  parts: { 'dp-grids': 'grid-paths' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: [],
  about: 'You walk up and down your street while you are on the phone. In how many ways do n steps end at your own door?',

  task: [
    'You are on the phone and walk up and down in front of your house. You begin at your own door. Each step takes you exactly one house to the left or one house to the right, and you never stand still. The street is long enough on both sides.',
    'After `n` steps the call is over. Return in how many ways you can have walked so that you stand at your door again at this moment. It does not matter how often you passed it before.',
    'The number gets very long, so return only the remainder it leaves when divided by 1,000,000,007. If there are no steps at all, you are at your door already, and that is one way.',
  ],
  call: {
    name: 'waysHome',
    takes: { n: { type: 'int', label: 'Steps', min: 0, max: 1000, most: 10 } },
    gives: 'int',
  },
  examples: [
    { in: { n: 4 }, out: 6, why: 'With R for right and L for left: RRLL, RLRL, RLLR, LRRL, LRLR and LLRR. The other 10 of the 16 walks end somewhere else.' },
    { in: { n: 3 }, out: 0, why: 'After 3 steps you are 1 or 3 houses away, never at the door.' },
    { in: { n: 6 }, out: 20, why: 'Any 3 of the 6 steps can be the ones to the left, and that is possible in 20 ways.' },
  ],
  limits: [
    { is: '0 to 1,000 steps', so: 'There are 2¹⁰⁰⁰ walks, a number with 302 digits. Following each of them is out of the question.' },
    { is: 'Remainders by 1,000,000,007', so: 'The sum of two remainders still fits into 32 bits. Without remainders a JavaScript number stops being exact after about 57 steps.', met: ({ n }) => n > 32 },
  ],
  hints: [
    'Where can you have been just before the last step?',
    'Suppose you know for every house in how many ways you are there after 3 steps. How do you get the same numbers for 4 steps?',
    'Write the street as a row of numbers and make a new row for each step. What stands in the very first row, before any step?',
  ],
  asks: {
    views: { walk: { type: 'grid', label: 'the steps, and where you stand after each' } },
    *steps({ n }) {
      const draw = (say, walk, tone, seen = n) => ({ say, walk: { rows: [[...walk].map((s) => (s === 'R' ? '→' : '←')), placesOf(walk).slice(1).map((h, i) => (i < seen ? house(h) : ''))], left: ['step', 'house'], top: between(1, n), tone } })
      yield draw('You begin at the door. Every step leads one house to the right or one house to the left.', 'RRLL', { now: upTo(n).map((c) => [0, c]) }, 0)
      yield draw('Right, right, left, left: after 4 steps you are home. This walk counts.', 'RRLL', { good: [[1, 3]] })
      yield draw('Left, right, right, left. You pass the door on the way, and that is allowed.', 'LRRL', { pair: [[1, 1]], good: [[1, 3]] })
      yield draw('Right, left, right, right: here the call ends 2 houses from home. This one does not count.', 'RLRR', { bad: [[1, 3]] })
      yield draw('6 of the 16 possible walks end at the door. Return 6.', 'RRLL', { good: [[1, 3]] })
    },
  },
  hidden: [
    { name: 'No step at all', in: { n: 0 }, breaks: 'Giving back 0 because nobody walks. You are at the door already, and that is one way.', catches: ['Nothing to count without a step'] },
    { name: 'A single step', in: { n: 1 }, breaks: 'Halving the steps and rounding down. After one step you stand next door, on one side or the other.', catches: ['Halves an odd number of steps'] },
    { name: 'Out and back', in: { n: 2 }, breaks: 'A street that begins at your door. You can go out to the left just as well, so there are 2 ways.', catches: ['The street begins at the door', 'The street is one house too short'] },
    { name: 'An odd number', in: { n: 7 }, breaks: 'Halving 7 to 3 and choosing 3 steps to the left. Then 4 go to the right, and you end one house away.', catches: ['Halves an odd number of steps'] },
    { name: 'Eight steps', in: { n: 8 }, breaks: 'Writing the new numbers into the row that is still being read. The house on the left has changed by then.', catches: ['Writes into the row it reads from', 'The street is one house too short'] },
    { name: 'More than 32 bits', size: 36, make: (r, n) => ({ n }), want: ({ n }) => chosen(n), breaks: 'Adding up in 32 bits without remainders. There are 9,075,135,300 ways.', catches: ['every-walk: js, python, java', 'The street begins at the door'] },
    { name: 'More than 17 digits', size: 80, make: (r, n) => ({ n }), want: ({ n }) => chosen(n), breaks: 'Taking the remainder only at the end. JavaScript numbers are not exact any more by then.', catches: ['every-walk', 'Takes the remainder only at the end'] },
    { name: 'Largest size', size: 1000, make: (r, n) => ({ n }), want: ({ n }) => chosen(n), breaks: 'Following every walk. The number of walks has 302 digits.', catches: ['every-walk', 'Takes the remainder only at the end', 'Writes into the row it reads from'] },
    { name: 'Largest odd size', size: 999, make: (r, n) => ({ n: n - 1 + (n % 2) }), want: () => 0, breaks: 'Looking for a walk until one is found. With an odd number of steps none ever ends at the door.', catches: ['every-walk', 'Halves an odd number of steps'] },
    { name: 'A little less than the largest', size: 998, make: (r, n) => ({ n: n - (n % 2) }), want: ({ n }) => chosen(n), breaks: 'A street that ends one house too early on both sides. Two walks are missing: straight out and straight back.', catches: ['every-walk', 'The street is one house too short'] },
  ],
  random: (r, n) => ({ n: n ?? r.int(0, 10) }),
  worst: (n) => ({ n }),

  approaches: [
    {
      id: 'every-walk',
      name: 'Follow every walk',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each step doubles the number of walks. 20 steps make a million walks, 30 steps a thousand million.',
      idea: [
        'At every house you have two choices. Try both, one after the other, and go on from there with one step less.',
        'When no step is left, look where you are. At the door the walk counts 1, anywhere else 0. Add up all of these.',
      ],
      right: 'The first step goes either to the right or to the left, so every walk belongs to exactly one of the two groups, and so on with each further step. In the end every walk has been followed once, and only those that end at the door were counted.',
      use: 'For up to about 20 steps, or to check another solution with small numbers.',
      views: { walks: { type: 'grid', label: 'the house after each step, one walk in a line' } },
      *steps({ n }) {
        const free = Math.min(2, n), all = (k) => (k ? all(k - 1).flatMap((w) => [`${w}R`, `${w}L`]) : ['']), ends = all(free), draw = (at, say, walks, tone) => ({ at, say, vars: { found }, walks: { rows: walks.map((w) => placesOf(w).map(house)), left: walks.map((w) => w || 'no step'), top: between(0, n), tone } })
        let found = 0
        for (const [nr, head] of all(n - free).entries()) {
          const walks = ends.map((e) => head + e), home = upTo(walks.length).filter((i) => placesOf(walks[i]).at(-1) === 0)
          found += home.length
          if (nr < SHOWN) yield draw('look', `${head ? `First ${[...head].join(' ')}, then all ends.` : n ? 'All walks at once.' : 'There is only the walk without a step.'} ${home.length ? `Home with ${home.map((i) => walks[i] || 'no step').join(' and ')}, so ${found} up to now.` : 'None of them ends at the door.'}`, walks, { good: home.map((i) => [i, n]), gone: upTo(walks.length).filter((i) => !home.includes(i)).map((i) => [i, n]) })
        }
        yield { at: 'start', say: `All ${2 ** n === 1 ? 'of it' : `${2 ** n} walks`} looked at: ${waysSay(found)}.`, vars: { found } }
        return found
      },
      code: {
        python: `
def ways_home(n):
    def walk(house, left):
        if left == 0:
            return 1 if house == 0 else 0                  #@ look
        return (walk(house + 1, left - 1) + walk(house - 1, left - 1)) % 1000000007

    return walk(0, n)                                      #@ start
`,
        js: `
function waysHome(n) {
  function walk(house, left) {
    if (left === 0) return house === 0 ? 1 : 0;            //@ look
    return (walk(house + 1, left - 1) + walk(house - 1, left - 1)) % 1000000007;
  }
  return walk(0, n);                                       //@ start
}
`,
        java: `
class Solution {
  static int waysHome(int n) {
    return walk(0, n);                                     //@ start
  }

  static int walk(int house, int left) {
    if (left == 0) return house == 0 ? 1 : 0;              //@ look
    return (walk(house + 1, left - 1) + walk(house - 1, left - 1)) % 1000000007;
  }
}
`,
        cpp: `
int walk(int house, int left) {
  if (left == 0) return house == 0 ? 1 : 0;                //@ look
  return (walk(house + 1, left - 1) + walk(house - 1, left - 1)) % 1000000007;
}

int waysHome(int n) {
  return walk(0, n);                                       //@ start
}
`,
      },
    },
    {
      id: 'row-for-each-step',
      name: 'One row of houses for each step',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n steps makes a row of about n + 1 houses, with one addition for each. 1,000 steps are a million additions.',
      idea: [
        'Many walks are at the same house after the same number of steps, and from there on they have the same future. So do not follow them one by one. Only keep **how many** there are at each house.',
        'Before the first step there is one way to be at the door and none to be anywhere else. After each step the number of a house is the sum of its two neighbours from the row before: people come from the left or from the right.',
        'The street needs no more than half of the steps on each side. Who goes further out does not get back in time.',
      ],
      right: 'A walk that stands at a house after a step stood at one of the two houses beside it just before. Walks that come from different sides are different walks, so the two numbers can be added. Nothing is counted twice, and there is no third side to come from. The first row is right, and so each row after it is right as well.',
      use: 'The way to remember. It still works when the street has an end, a closed gate, or steps of other lengths.',
      views: { ways: { type: 'grid', label: 'ways to each house, one line for each step' } },
      *steps({ n }) {
        const { far, rows } = tableOf(n), door = far
        const draw = (at, say, vars, done, tone, arrows = []) => ({ at, say, vars, ways: { rows: rows.map((row, s) => row.map((x) => (s <= done ? x : ''))), left: upTo(n + 1), top: between(-far, far).map(house), tone, arrows } })
        yield draw('begin', `Before the first step there is 1 way to be at the door. ${far ? `More than ${far === 1 ? 'one house' : `${far} houses`} away nobody gets back in time.` : 'Other houses are not needed.'}`, { far }, 0, { good: [[0, door]] })
        for (let s = 1; s <= n; s++) {
          const c = s % 2 && s < n && far ? door + 1 : door, from = [c - 1, c + 1].filter((x) => x >= 0 && x <= 2 * far), sum = `${rows[s - 1][c - 1] ?? 0} + ${rows[s - 1][c + 1] ?? 0} = ${rows[s][c]}`
          yield draw('add', `Step ${s}: ${c === door ? `at the door you come from both sides, ${sum}.${s % 2 ? ' After an odd number of steps nobody is there.' : ''}` : `house 1 is reached from the door and from house 2, ${sum}.`}${s === 1 && n > 1 ? ' All others in the same way.' : ''}`, { step: s }, s, { [s === n && rows[s][c] ? 'good' : 'now']: [[s, c]], pair: from.map((x) => [s - 1, x]) }, from.map((x) => [[s - 1, x], [s, c]]))
        }
        yield draw('end', `After ${n === 1 ? '1 step' : `${n} steps`} the door has the number ${rows[n][door]}. That is the answer.`, {}, n, { good: [[n, door]] })
        return rows[n][door]
      },
      code: {
        python: `
def ways_home(n):
    far = n // 2
    door = far + 1
    ways = [0] * (2 * far + 3)
    ways[door] = 1                                         #@ begin
    for step in range(1, n + 1):
        after = [0] * (2 * far + 3)
        for h in range(1, 2 * far + 2):
            after[h] = (ways[h - 1] + ways[h + 1]) % 1000000007   #@ add
        ways = after
    return ways[door]                                      #@ end
`,
        js: `
function waysHome(n) {
  const far = Math.floor(n / 2), door = far + 1;
  let ways = new Array(2 * far + 3).fill(0);
  ways[door] = 1;                                          //@ begin
  for (let step = 1; step <= n; step++) {
    const after = new Array(2 * far + 3).fill(0);
    for (let h = 1; h <= 2 * far + 1; h++) {
      after[h] = (ways[h - 1] + ways[h + 1]) % 1000000007;   //@ add
    }
    ways = after;
  }
  return ways[door];                                       //@ end
}
`,
        java: `
class Solution {
  static int waysHome(int n) {
    int far = n / 2, door = far + 1;
    int[] ways = new int[2 * far + 3];
    ways[door] = 1;                                        //@ begin
    for (int step = 1; step <= n; step++) {
      int[] after = new int[2 * far + 3];
      for (int h = 1; h <= 2 * far + 1; h++) {
        after[h] = (ways[h - 1] + ways[h + 1]) % 1000000007;   //@ add
      }
      ways = after;
    }
    return ways[door];                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int waysHome(int n) {
  int far = n / 2, door = far + 1;
  vector<int> ways(2 * far + 3, 0);
  ways[door] = 1;                                          //@ begin
  for (int step = 1; step <= n; step++) {
    vector<int> after(2 * far + 3, 0);
    for (int h = 1; h <= 2 * far + 1; h++) {
      after[h] = (ways[h - 1] + ways[h + 1]) % 1000000007;   //@ add
    }
    ways = after;
  }
  return ways[door];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'The street begins at the door',
      js: `
function waysHome(n) {
  let ways = new Array(n + 2).fill(0);
  ways[0] = 1;
  for (let step = 1; step <= n; step++) {
    const after = new Array(n + 2).fill(0);
    for (let h = 0; h <= n; h++) after[h] = ((h > 0 ? ways[h - 1] : 0) + ways[h + 1]) % 1000000007;
    ways = after;
  }
  return ways[0];
}
`,
    },
    {
      name: 'Writes into the row it reads from',
      js: `
function waysHome(n) {
  const far = Math.floor(n / 2), door = far + 1;
  const ways = new Array(2 * far + 3).fill(0);
  ways[door] = 1;
  for (let step = 1; step <= n; step++) {
    for (let h = 1; h <= 2 * far + 1; h++) ways[h] = (ways[h - 1] + ways[h + 1]) % 1000000007;
  }
  return ways[door];
}
`,
    },
    {
      name: 'Halves an odd number of steps',
      js: `
function waysHome(n) {
  const half = Math.floor(n / 2), row = new Array(half + 1).fill(0);
  row[0] = 1;
  for (let i = 1; i <= n; i++) {
    for (let k = Math.min(i, half); k > 0; k--) row[k] = (row[k] + row[k - 1]) % 1000000007;
  }
  return row[half];
}
`,
    },
    {
      name: 'The street is one house too short',
      js: `
function waysHome(n) {
  const far = Math.max(0, Math.floor(n / 2) - 1), door = far + 1;
  let ways = new Array(2 * far + 3).fill(0);
  ways[door] = 1;
  for (let step = 1; step <= n; step++) {
    const after = new Array(2 * far + 3).fill(0);
    for (let h = 1; h <= 2 * far + 1; h++) after[h] = (ways[h - 1] + ways[h + 1]) % 1000000007;
    ways = after;
  }
  return ways[door];
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function waysHome(n) {
  const far = Math.floor(n / 2), door = far + 1;
  let ways = new Array(2 * far + 3).fill(0);
  ways[door] = 1;
  for (let step = 1; step <= n; step++) {
    const after = new Array(2 * far + 3).fill(0);
    for (let h = 1; h <= 2 * far + 1; h++) after[h] = ways[h - 1] + ways[h + 1];
    ways = after;
  }
  return ways[door] % 1000000007;
}
`,
    },
    {
      name: 'Nothing to count without a step',
      js: `
function waysHome(n) {
  if (n % 2 === 1 || n === 0) return 0;
  const row = new Array(n / 2 + 1).fill(0);
  row[0] = 1;
  for (let i = 1; i <= n; i++) {
    for (let k = Math.min(i, n / 2); k > 0; k--) row[k] = (row[k] + row[k - 1]) % 1000000007;
  }
  return row[n / 2];
}
`,
    },
  ],
  mistakes: [
    { title: 'A street with only one side', text: 'An array has no places below 0, so it is tempting to let the street begin at the door. Then every walk that goes out to the left is lost. Give the door a place in the middle of the array.', wrong: 'The street begins at the door', shows: { n: 2 } },
    { title: 'Reading numbers that are new already', text: 'If old and new numbers share one row, the left neighbour already shows the next step when the house is worked out. Keep two rows and exchange them after each step.', wrong: 'Writes into the row it reads from', shows: { n: 6 } },
    { title: 'Rounding half of an odd number', text: 'Home means as many steps to the left as to the right. An odd number of steps cannot be shared like that, so the answer is 0. Code that halves and rounds down gives some other number.', wrong: 'Halves an odd number of steps', shows: { n: 5 } },
    { title: 'Cutting the street too short', text: 'The furthest house you can come back from is half of the steps away. It is reached by going straight out and straight back, and it needs its own place in the row.', wrong: 'The street is one house too short', shows: { n: 6 } },
  ],
  questions: [
    { q: 'Is there a formula for this number?', a: 'Yes. You are home exactly when half of the steps go to the left. So choose n / 2 of the n steps for that. With 4 steps this gives (4 · 3) / (1 · 2) = 6, with 6 steps (6 · 5 · 4) / (1 · 2 · 3) = 20.' },
    { q: 'How likely is it to be home again?', a: 'Divide the number by 2ⁿ, the number of all walks. After 4 steps it is 6 of 16, a bit more than a third. After 100 steps it is still about 8 percent, and the chance keeps getting smaller, but slowly.' },
    { q: 'Why is every second number in a row 0?', a: 'Each step changes the distance to the door by one, so it is even after an even number of steps and odd after an odd one. Half of all houses are empty at any moment.' },
    { q: 'What if I may also stand still for a step?', a: 'Then you can have been at three places before: at the house on the left, on the right, or at the same one. Add the three numbers from the row above. The answer is no longer 0 for an odd number of steps.' },
    { q: 'How do I count walks that end at another house?', a: 'The row after the last step has the numbers for all houses that lie close enough. Only make the street long enough first: with n houses on each side no walk ever leaves it.' },
  ],
  related: ['choose-k-of-n-with-a-table', 'always-ahead-while-counting-votes'],
}
