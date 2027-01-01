const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const text = (x) => `${x}`.replace('-', '−')
const names = (water) => ({ top: upTo(water[0].length), left: upTo(water.length) })
const arrows = (path) => path.slice(1).map((q, i) => [path[i], q])
// What the fields behind (r, c) ask for at least, for every field
const needsOf = (water) => {
  const R = water.length, C = water[0].length, need = water.map((row) => row.map(() => 0))
  for (let r = R - 1; r >= 0; r--) for (let c = C - 1; c >= 0; c--) {
    const after = r === R - 1 && c === C - 1 ? 1 : Math.min(r < R - 1 ? need[r + 1][c] : Infinity, c < C - 1 ? need[r][c + 1] : Infinity)
    need[r][c] = Math.max(1, after - water[r][c])
  }
  return need
}

export default {
  rank: 20016,
  title: 'Least strength to get through',
  also: ['dungeon game', 'minimum initial health', 'minimum starting energy in a grid'],
  level: 'hard',
  sections: ['matrices'],
  parts: { 'dp-grids': 'grid-paths', matrices: 'paths-and-distances' },
  tags: ['dynamic programming', 'matrix', 'binary search', 'recursion'],
  topics: [],
  about: 'Each field of the water takes strength or gives some. Find the least strength a salmon has to begin with to reach the goal.',

  task: [
    'A salmon swims from the top left field of a grid to the bottom right one. From each field it goes on to the next one on the right or to the next one below.',
    'The number `water[r][c]` changes its strength: below 0 there is a current that takes strength, above 0 there is food that gives some. The first and the last field count as well.',
    'The strength must be at least 1 at the start and after every field, or the salmon gives up. Return the least strength it has to begin with.',
  ],
  call: {
    name: 'leastStrength',
    takes: { water: { type: 'int[][]', label: 'Strength each field gives', min: -1000, max: 1000, least: 1, upTo: 300, most: 5 } },
    gives: 'int',
    valid({ water }) {
      if (!water[0].length || water.some((row) => row.length !== water[0].length)) return 'All rows of the water need the same number of fields, at least one.'
      if (water[0].length > 300) return 'At most 300 fields in a row, please.'
    },
  },
  examples: [
    { in: { water: [[-2, -5, 4, -9], [0, -2, 2, 7], [3, -4, 0, -6]] }, out: 5, why: 'The way −2, 0, −2, 2, 7, −6 brings a strength of 5 to 3, 3, 1, 3, 10 and 4. The way −2, −5, 4, 2, 7, −6 ends with more, but after two fields 7 are gone, so it needs 8.' },
    { in: { water: [[-4, 6], [1, -5]] }, out: 5, why: 'To the right and then down: 5, 1, 7, 2. The food of 6 comes too late to help with the first field.' },
    { in: { water: [[2, 3], [0, 4]] }, out: 1, why: 'No field takes anything. But even then the salmon has to start with 1.' },
  ],
  limits: [
    { is: '1 to 300 rows and 1 to 300 columns', so: 'There are more ways than anybody can count, but only 90,000 fields.' },
    { is: 'Each field gives between -1,000 and 1,000', so: 'A way has at most 599 fields, so the answer is never above 599,001.' },
  ],
  hints: [
    'For one single way it is not the sum that counts but its lowest point. How much strength does a way need that goes down to −4 on the way?',
    'From the start you would have to keep two numbers for each field, the strength now and the lowest point so far. Find two ways to the same field where neither is better in both.',
    'Stand on the last field and ask: how strong must the salmon be when it swims in here? Then ask the same for the field before it.',
  ],
  asks: {
    views: { water: { type: 'grid', label: 'strength each field gives or takes' } },
    *steps({ water }) {
      const draw = (say, path, tone = 'pair') => ({ say, water: { rows: water, ...names(water), tone: { [tone]: path }, arrows: arrows(path) } })
      yield draw('The salmon swims from the top left to the bottom right, only to the right or down.', [])
      yield draw('With a strength of 5 this way fails: 5 − 2 = 3, and the field with −5 would leave −2.', [[0, 0], [0, 1]], 'bad')
      yield draw('This one works with 5: 3, 3, 1, 3, 10, 4. It never falls below 1.', [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3]], 'good')
      yield draw('What is left at the end does not matter. Only that the strength is never below 1, also at the start.', [[0, 0], [1, 0], [1, 1], [1, 2], [1, 3], [2, 3]], 'good')
      yield draw('With 4 every way fails somewhere. Return 5.', [])
    },
  },
  hidden: [
    { name: 'A single field that takes', in: { water: [[-7]] }, breaks: 'Returning 7. Then nothing would be left after the field, and at least 1 has to be.', catches: ['Lets the strength fall to 0'] },
    { name: 'A single field that gives', in: { water: [[9]] }, breaks: 'Code that reports −8. The food cannot be eaten before the start, so 1 is needed even here.' },
    { name: 'The last field is the hard one', in: { water: [[3, -6]] }, breaks: 'Asking for 1 on the last field without looking at what it takes itself.', catches: ['Forgets what the last field takes'] },
    { name: 'Food behind a strong current', in: { water: [[-6, 20]] }, breaks: 'Looking only at the sum. The way ends 14 stronger than it began, but the first field comes before the food.', catches: ['Looks only at the sum of a way'] },
    { name: 'More food than is needed', in: { water: [[1, -3, 8], [-4, -1, -2]] }, breaks: 'Saving up food backwards. The field with 8 gives more than the rest needs, and a need below 1 makes the fields before it look cheaper.', catches: ['Looks only at the sum of a way'] },
    { name: 'Strong but too late', in: { water: [[-1, -6, 9], [-2, -1, -1]] }, breaks: 'Going for the most strength on each field. The way over the 9 ends stronger and dips deeper.', catches: ['Keeps the strongest way to each field'] },
    { name: 'A good low point, then nothing left', in: { water: [[0, -3, 7], [-1, -1, -5]] }, breaks: 'Going for the best low point on each field. That way arrives with too little for the last field.', catches: ['Keeps the best low point for each field'] },
    { name: 'Nothing happens', in: { water: [[0, 0, 0], [0, 0, 0]] }, breaks: 'Answering 0. All fields are equal and harmless, but below 1 the salmon does not even start.' },
    { name: 'One long column', size: 300, make: (r, n) => ({ water: r.list(n, (i) => [i < n / 2 ? -1 : 1]) }), want: ({ water }) => water.length / 2 + 1, breaks: 'Code that expects a second column, and adding up only to the end. The strength is lowest half way down.', catches: ['Looks only at the sum of a way'] },
    { name: 'Largest size, the strongest current', size: 300, make: (r, n) => ({ water: r.list(n, () => Array(n).fill(-1000)) }), want: () => 599001, breaks: 'Trying every way, and a first value for “not reached yet” that is smaller than the answer of 599,001.', catches: ['every-way'] },
    { name: 'Largest size, food behind a wall', size: 300, make: (r, n) => ({ water: r.list(n, (i) => r.list(n, (j) => (i + j < 5 ? -1000 : 1000))) }), want: () => 5001, breaks: 'Counting on the food. There is more than enough of it, but the first five fields lie before it on every way.', catches: ['Looks only at the sum of a way', 'every-way'] },
    { name: 'Largest size, more current than food', size: 300, make: (r, n) => ({ water: r.list(n, () => r.ints(n, -1000, 200)) }), breaks: 'Keeping the best low point for each field. On such a long way, too little is left again and again for what comes next.', catches: ['Keeps the best low point for each field', 'every-way'] },
    { name: 'Largest size, food and current mixed', size: 300, make: 'random', breaks: 'Keeping the strongest way to each field, or only its sum. The best ways end strong, and what counts is how deep they dip early on.', catches: ['Looks only at the sum of a way', 'Keeps the strongest way to each field', 'every-way'] },
  ],
  random: (r, n) => {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 4), most = n ? 1000 : 9
    return { water: r.list(rows, () => r.ints(cols, -most, n ? 400 : most)) }
  },

  approaches: [
    {
      id: 'every-way',
      name: 'Swim every way and note its lowest point',
      time: 'O(2^(r + c))', space: 'O(r + c)',
      cost: 'r is the number of rows and c the number of columns. On most fields the way splits in two. A grid of 16 by 16 already has 155 million ways.',
      idea: [
        'Begin with a strength of 0, just to see what happens, and add up the fields along a way. Somewhere the sum is lowest, say −4. A start with 5 lifts the whole way by 5, and then the lowest point is 1.',
        'So each way needs 1 minus its lowest point. Walk all ways and keep the one whose lowest point is highest. The start with 0 counts as a point too.',
      ],
      right: 'Starting with s instead of 0 makes the strength s larger on every field of the way, so the smallest of these numbers also grows by exactly s. It has to be at least 1, which gives s = 1 − lowest. No way is left out, so the best one is among them.',
      use: 'For tiny grids, and to see what makes a way good: its lowest point, not its end.',
      views: { water: { type: 'grid', label: 'strength each field gives or takes' } },
      *steps({ water }) {
        const R = water.length, C = water[0].length, path = []
        let top = -Infinity, tried = 0
        const draw = (at, say, vars, tone = {}, way = []) => ({ at, say, vars, water: { rows: water, ...names(water), tone, arrows: arrows(way) } })
        yield draw('start', 'Begin with 0 and see how deep the sum falls on each way.', {})
        function* walk(r, c, sum, low, at) {
          path.push([r, c]); sum += water[r][c]
          if (sum < low) { low = sum; at = path.length - 1 }
          if (r === R - 1 && c === C - 1) {
            tried++
            const better = low > top
            top = Math.max(top, low)
            const way = [...path]
            yield draw(['field', 'goal'], `Way ${tried}: ${at < 0 ? 'the sum never falls below 0' : `lowest at ${text(low)}, after ${at + 1 === 1 ? 'the first field' : `${at + 1} fields`}`}. It needs ${1 - low}${better ? (tried > 1 ? ', less than all before.' : '.') : `, and ${1 - top} was enough before.`}`, { sum, low, best: 1 - top }, at < 0 ? { pair: way } : { pair: way.filter((_, i) => i !== at), bad: [way[at]] }, way)
          }
          if (c < C - 1) yield* walk(r, c + 1, sum, low, at)
          if (r < R - 1) yield* walk(r + 1, c, sum, low, at)
          path.pop()
        }
        yield* walk(0, 0, 0, 0, -1)
        yield draw('start', `${tried === 1 ? 'There is only this way' : `All ${tried} ways are tried`}. The least strength to begin with is ${1 - top}.`, { best: 1 - top })
        return 1 - top
      },
      code: {
        python: `
def least_strength(water):
    rows, cols = len(water), len(water[0])

    def walk(r, c, strength, lowest):
        strength += water[r][c]                            #@ field
        lowest = min(lowest, strength)                     #@ field
        if r == rows - 1 and c == cols - 1:
            return lowest                                  #@ goal
        best = -10 ** 9
        if c < cols - 1:
            best = walk(r, c + 1, strength, lowest)
        if r < rows - 1:
            best = max(best, walk(r + 1, c, strength, lowest))
        return best

    return 1 - walk(0, 0, 0, 0)                            #@ start
`,
        js: `
function leastStrength(water) {
  const rows = water.length, cols = water[0].length;
  function walk(r, c, strength, lowest) {
    strength += water[r][c];                               //@ field
    lowest = Math.min(lowest, strength);                   //@ field
    if (r === rows - 1 && c === cols - 1) return lowest;   //@ goal
    let best = -1e9;
    if (c < cols - 1) best = walk(r, c + 1, strength, lowest);
    if (r < rows - 1) best = Math.max(best, walk(r + 1, c, strength, lowest));
    return best;
  }
  return 1 - walk(0, 0, 0, 0);                             //@ start
}
`,
        java: `
class Solution {
  static int leastStrength(int[][] water) {
    return 1 - walk(water, 0, 0, 0, 0);                    //@ start
  }

  static int walk(int[][] water, int r, int c, int strength, int lowest) {
    int rows = water.length, cols = water[0].length;
    strength += water[r][c];                               //@ field
    lowest = Math.min(lowest, strength);                   //@ field
    if (r == rows - 1 && c == cols - 1) return lowest;     //@ goal
    int best = -1000000000;
    if (c < cols - 1) best = walk(water, r, c + 1, strength, lowest);
    if (r < rows - 1) best = Math.max(best, walk(water, r + 1, c, strength, lowest));
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int walk(const vector<vector<int>>& water, int r, int c, int strength, int lowest) {
  int rows = water.size(), cols = water[0].size();
  strength += water[r][c];                                 //@ field
  lowest = min(lowest, strength);                          //@ field
  if (r == rows - 1 && c == cols - 1) return lowest;       //@ goal
  int best = -1000000000;
  if (c < cols - 1) best = walk(water, r, c + 1, strength, lowest);
  if (r < rows - 1) best = max(best, walk(water, r + 1, c, strength, lowest));
  return best;
}

int leastStrength(const vector<vector<int>>& water) {
  return 1 - walk(water, 0, 0, 0, 0);                      //@ start
}
`,
      },
    },
    {
      id: 'guess-the-start',
      name: 'Guess the start and see who arrives',
      time: 'O(r · c · log s)', space: 'O(c)', growth: false,
      cost: 'r and c are the sides of the grid and s is the largest answer that is possible. Each guess halves the range, so about 20 walks over the 90,000 fields are enough.',
      idea: [
        'If the start is given, going forwards is no problem. On each field only the largest strength matters with which the salmon can be there, because more strength is never worse from here on. Anything below 1 counts as not reached.',
        'And if a start is enough, every larger one is enough too. So guess the middle of the range. If the salmon arrives, look for something smaller, if not, for something larger.',
      ],
      right: 'For a fixed start a way fails as soon as the strength falls below 1, and that is checked on the spot. Therefore the lowest point need not be remembered, and one number for each field tells everything. The answer is the border between the starts that fail and those that work, and halving finds it.',
      use: 'When a test for one start is clear to you but the direct rule is not. Halving the range often turns “find the least” into “is this enough”.',
      views: { water: { type: 'grid', label: 'strength each field gives or takes' }, strong: { type: 'grid', label: 'most strength on each field, × for none' } },
      *steps({ water }) {
        const R = water.length, C = water[0].length
        let low = 1, high = 1 + (R + C - 1) * Math.max(0, ...water.flat().map((x) => -x))
        const blank = water.map((row) => row.map(() => ''))
        yield { at: 'range', say: high === 1 ? 'No field takes anything, so 1 is enough.' : `A way has ${R + C - 1} fields, and the worst one takes ${Math.max(...water.flat().map((x) => -x))}. So ${high} is always enough, and the answer lies between 1 and ${high}.`, vars: { low, high }, water: { rows: water, ...names(water) }, strong: { rows: blank, ...names(water) } }
        while (low < high) {
          const start = Math.floor((low + high) / 2), strong = blank.map((row) => [...row])
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
            const come = r || c ? Math.max(r ? strong[r - 1][c] : 0, c ? strong[r][c - 1] : 0) : start
            strong[r][c] = come > 0 ? Math.max(0, come + water[r][c]) : 0
          }
          const end = strong[R - 1][C - 1], dead = strong.flatMap((row, r) => row.flatMap((x, c) => (x ? [] : [[r, c]])))
          const was = [low, high]
          if (end) high = start; else low = start + 1
          yield { at: ['guess', end ? 'enough' : 'less'], say: `Between ${was[0]} and ${was[1]}, try ${start}. ${end ? `The salmon arrives with ${end}, so ${start} is enough. ${low === high ? 'Everything below has failed already.' : 'Is less enough too?'}` : `No way reaches the goal. It has to be more than ${start}.`}`, vars: { low, high, start }, strong: { rows: strong.map((row) => row.map((x) => x || '×')), ...names(water), tone: { bad: dead, [end ? 'good' : 'now']: [[R - 1, C - 1]].filter(() => end) } } }
        }
        yield { at: 'end', say: `Only ${low} is left in the range. That is the least strength to begin with.`, vars: { low, high } }
        return low
      },
      code: {
        python: `
def least_strength(water):
    rows, cols = len(water), len(water[0])

    def arrives(start):
        strong = [0] * cols
        for r in range(rows):
            for c in range(cols):
                come = max(strong[c], strong[c - 1] if c else 0)
                if r == 0 and c == 0:
                    come = start
                strong[c] = max(0, come + water[r][c]) if come > 0 else 0
        return strong[-1] > 0

    low = 1                                                #@ range
    high = 1 - (rows + cols - 1) * min(0, min(map(min, water)))   #@ range
    while low < high:
        start = (low + high) // 2                          #@ guess
        if arrives(start):                                 #@ guess
            high = start                                   #@ enough
        else:
            low = start + 1                                #@ less
    return low                                             #@ end
`,
        js: `
function leastStrength(water) {
  const rows = water.length, cols = water[0].length;
  function arrives(start) {
    const strong = new Array(cols).fill(0);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let come = Math.max(strong[c], c ? strong[c - 1] : 0);
        if (r === 0 && c === 0) come = start;
        strong[c] = come > 0 ? Math.max(0, come + water[r][c]) : 0;
      }
    }
    return strong[cols - 1] > 0;
  }
  let worst = 0;
  for (const row of water) for (const x of row) worst = Math.min(worst, x);
  let low = 1, high = 1 - (rows + cols - 1) * worst;       //@ range
  while (low < high) {
    const start = Math.floor((low + high) / 2);            //@ guess
    if (arrives(start)) high = start;                      //@ guess enough
    else low = start + 1;                                  //@ less
  }
  return low;                                              //@ end
}
`,
        java: `
class Solution {
  static int leastStrength(int[][] water) {
    int rows = water.length, cols = water[0].length, worst = 0;
    for (int[] row : water) for (int x : row) worst = Math.min(worst, x);
    int low = 1, high = 1 - (rows + cols - 1) * worst;     //@ range
    while (low < high) {
      int start = (low + high) / 2;                        //@ guess
      if (arrives(water, start)) high = start;             //@ guess enough
      else low = start + 1;                                //@ less
    }
    return low;                                            //@ end
  }

  static boolean arrives(int[][] water, int start) {
    int rows = water.length, cols = water[0].length;
    int[] strong = new int[cols];
    for (int r = 0; r < rows; r++) {
      for (int c = 0; c < cols; c++) {
        int come = Math.max(strong[c], c > 0 ? strong[c - 1] : 0);
        if (r == 0 && c == 0) come = start;
        strong[c] = come > 0 ? Math.max(0, come + water[r][c]) : 0;
      }
    }
    return strong[cols - 1] > 0;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool arrives(const vector<vector<int>>& water, int start) {
  int rows = water.size(), cols = water[0].size();
  vector<int> strong(cols, 0);
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      int come = max(strong[c], c > 0 ? strong[c - 1] : 0);
      if (r == 0 && c == 0) come = start;
      strong[c] = come > 0 ? max(0, come + water[r][c]) : 0;
    }
  }
  return strong[cols - 1] > 0;
}

int leastStrength(const vector<vector<int>>& water) {
  int rows = water.size(), cols = water[0].size(), worst = 0;
  for (const auto& row : water) for (int x : row) worst = min(worst, x);
  int low = 1, high = 1 - (rows + cols - 1) * worst;       //@ range
  while (low < high) {
    int start = (low + high) / 2;                          //@ guess
    if (arrives(water, start)) high = start;               //@ guess enough
    else low = start + 1;                                  //@ less
  }
  return low;                                              //@ end
}
`,
      },
    },
    {
      id: 'back-from-the-goal',
      name: 'Work out what is needed, back from the goal',
      time: 'O(r · c)', space: 'O(r · c)', growth: false,
      cost: 'r is the number of rows and c the number of columns. Each field looks at two neighbours once: 90,000 fields, 90,000 short steps.',
      idea: [
        'Ask each field only one thing: how strong must the salmon be when it swims in here, so that it reaches the goal? For the goal that is easy to say: 1 has to be left afterwards, so 1 minus the number of the field.',
        'For any other field look at the two fields that can come next and take the one that needs less. The salmon must have that much when it leaves this field, so on entering it needs that much minus what the field gives.',
        'If the food is plentiful, the result can be 0 or less. Then the field asks for 1, since nobody swims in with less.',
      ],
      right: 'What happened before a field does not matter for what is needed behind it. So one number for each field is enough, while from the start two would be necessary: the strength and the lowest point. The smaller need of the two next fields is the right choice, because whoever is strong enough for the larger one is strong enough for the smaller one too.',
      use: 'The best answer, and a good habit: if a table from the start needs two numbers that fight each other, try it from the end.',
      views: { water: { type: 'grid', label: 'strength each field gives or takes' }, need: { type: 'grid', label: 'strength needed when swimming in' } },
      *steps({ water }) {
        const R = water.length, C = water[0].length, full = needsOf(water), need = water.map((row) => row.map(() => ''))
        const draw = (at, say, vars, tone = {}, look = {}, way = []) => ({ at, say, vars, water: { rows: water, ...names(water), tone: look }, need: { rows: need, ...names(water), tone, arrows: way } })
        yield draw('begin', 'Begin at the goal. Behind it a strength of 1 has to be left, nothing more.', {}, {}, { now: [[R - 1, C - 1]] })
        for (let r = R - 1; r >= 0; r--) for (let c = C - 1; c >= 0; c--) {
          const last = r === R - 1 && c === C - 1, next = last ? [] : [...(c < C - 1 ? [[r, c + 1]] : []), ...(r < R - 1 ? [[r + 1, c]] : [])]
          const after = last ? 1 : Math.min(...next.map(([a, b]) => full[a][b])), to = next.find(([a, b]) => full[a][b] === after), own = water[r][c], raw = after - own
          need[r][c] = full[r][c]
          const other = next.find((q) => q !== to)
          const first = last ? 'The goal: 1 has to be left' : `${other ? `${full[to[0]][to[1]]} ${full[to[0]][to[1]] === full[other[0]][other[1]] ? 'on both sides' : `${to[1] > c ? 'on the right' : 'below'}, not ${full[other[0]][other[1]]}`}` : `Only one way on, it needs ${after}`}`
          yield draw(['look', 'need'], `${first}. This field ${own < 0 ? `takes ${-own}, so ${after} + ${-own} = ${raw}` : own ? `gives ${own}, so ${after} − ${own} = ${text(raw)}` : `changes nothing, so ${raw}`}${raw < 1 ? '. Less than 1 is not allowed: 1.' : '.'}`, { r, c, after }, { good: [[r, c]], pair: to ? [to] : [], ...(other ? { gone: [other] } : {}) }, { now: [[r, c]] }, to ? [[to, [r, c]]] : [])
        }
        const way = [[0, 0]]
        while (way.at(-1)[0] < R - 1 || way.at(-1)[1] < C - 1) { const [r, c] = way.at(-1); way.push(c === C - 1 || (r < R - 1 && full[r + 1][c] < full[r][c + 1]) ? [r + 1, c] : [r, c + 1]) }
        yield draw('end', `The first field asks for ${full[0][0]}, and that is the answer. ${way.length > 1 ? 'Going on to the smaller need each time shows the way.' : ''}`.trimEnd(), {}, { good: way }, { good: way })
        return full[0][0]
      },
      code: {
        python: `
def least_strength(water):
    rows, cols, far = len(water), len(water[0]), 10 ** 9
    need = [[far] * (cols + 1) for _ in range(rows + 1)]   #@ begin
    need[rows][cols - 1] = 1                               #@ begin
    for r in range(rows - 1, -1, -1):
        for c in range(cols - 1, -1, -1):
            after = min(need[r + 1][c], need[r][c + 1])    #@ look
            need[r][c] = max(1, after - water[r][c])       #@ need
    return need[0][0]                                      #@ end
`,
        js: `
function leastStrength(water) {
  const rows = water.length, cols = water[0].length;
  const need = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(1e9));   //@ begin
  need[rows][cols - 1] = 1;                                //@ begin
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      const after = Math.min(need[r + 1][c], need[r][c + 1]);   //@ look
      need[r][c] = Math.max(1, after - water[r][c]);       //@ need
    }
  }
  return need[0][0];                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int leastStrength(int[][] water) {
    int rows = water.length, cols = water[0].length;
    int[][] need = new int[rows + 1][cols + 1];
    for (int[] row : need) Arrays.fill(row, 1000000000);   //@ begin
    need[rows][cols - 1] = 1;                              //@ begin
    for (int r = rows - 1; r >= 0; r--) {
      for (int c = cols - 1; c >= 0; c--) {
        int after = Math.min(need[r + 1][c], need[r][c + 1]);   //@ look
        need[r][c] = Math.max(1, after - water[r][c]);     //@ need
      }
    }
    return need[0][0];                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int leastStrength(const vector<vector<int>>& water) {
  int rows = water.size(), cols = water[0].size();
  vector<vector<int>> need(rows + 1, vector<int>(cols + 1, 1000000000));   //@ begin
  need[rows][cols - 1] = 1;                                //@ begin
  for (int r = rows - 1; r >= 0; r--) {
    for (int c = cols - 1; c >= 0; c--) {
      int after = min(need[r + 1][c], need[r][c + 1]);     //@ look
      need[r][c] = max(1, after - water[r][c]);            //@ need
    }
  }
  return need[0][0];                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at the sum of a way',
      js: `
function leastStrength(water) {
  const sum = water.map((row) => row.slice());
  water.forEach((row, r) => row.forEach((x, c) => {
    if (r || c) sum[r][c] = x + Math.max(r ? sum[r - 1][c] : -Infinity, c ? sum[r][c - 1] : -Infinity);
  }));
  return Math.max(1, 1 - sum[water.length - 1][water[0].length - 1]);
}
`,
    },
    {
      name: 'Keeps the strongest way to each field',
      js: `
function leastStrength(water) {
  const best = water.map((row) => row.map(() => null));
  water.forEach((row, r) => row.forEach((x, c) => {
    const from = [r ? best[r - 1][c] : null, c ? best[r][c - 1] : null].filter(Boolean).sort((a, b) => b.sum - a.sum)[0] ?? { sum: 0, low: 0 };
    best[r][c] = { sum: from.sum + x, low: Math.min(from.low, from.sum + x) };
  }));
  return 1 - best[water.length - 1][water[0].length - 1].low;
}
`,
    },
    {
      name: 'Keeps the best low point for each field',
      js: `
function leastStrength(water) {
  const best = water.map((row) => row.map(() => null));
  water.forEach((row, r) => row.forEach((x, c) => {
    const from = [r ? best[r - 1][c] : null, c ? best[r][c - 1] : null].filter(Boolean).sort((a, b) => b.low - a.low || b.sum - a.sum)[0] ?? { sum: 0, low: 0 };
    best[r][c] = { sum: from.sum + x, low: Math.min(from.low, from.sum + x) };
  }));
  return 1 - best[water.length - 1][water[0].length - 1].low;
}
`,
    },
    {
      name: 'Lets the strength fall to 0',
      js: `
function leastStrength(water) {
  const rows = water.length, cols = water[0].length;
  const need = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(Infinity));
  need[rows][cols - 1] = 0;
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) need[r][c] = Math.max(0, Math.min(need[r + 1][c], need[r][c + 1]) - water[r][c]);
  }
  return Math.max(1, need[0][0]);
}
`,
    },
    {
      name: 'Forgets what the last field takes',
      js: `
function leastStrength(water) {
  const rows = water.length, cols = water[0].length;
  const need = Array.from({ length: rows + 1 }, () => new Array(cols + 1).fill(Infinity));
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      const last = r === rows - 1 && c === cols - 1;
      need[r][c] = last ? 1 : Math.max(1, Math.min(need[r + 1][c], need[r][c + 1]) - water[r][c]);
    }
  }
  return need[0][0];
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up the way', text: 'The sum says how much is left at the end. But the salmon can be too weak in the middle, even on a way that ends with a surplus. Only the lowest point says what is needed.', wrong: 'Looks only at the sum of a way', shows: { water: [[-3, 5]] } },
    { title: 'A table from the start with one number', text: 'Of two ways to the same field, one may be stronger now and the other may have had the better low point. Which of them is better depends on what comes behind, and the table does not know that yet.', wrong: 'Keeps the strongest way to each field', shows: { water: [[-1, -6, 9], [-2, -2, 0]] } },
    { title: 'Keeping the low point instead', text: 'This fails for the same reason the other way round: a way without any dip may arrive so weak that the next current is too much.', wrong: 'Keeps the best low point for each field', shows: { water: [[0, -2, 6], [-1, 0, -5]] } },
    { title: 'Forgetting the 1 in each step', text: 'A field with much food gives a need of −3, say. Carried on to the field before, it looks as if food could be eaten in advance. What comes out then is 1 minus the largest sum, the first mistake by another road. Raise the need to 1 on every field.', wrong: 'Looks only at the sum of a way', shows: { water: [[-4, 2, 9]] } },
    { title: 'Ending with nothing', text: 'The strength has to be 1 after every field, not 0. Who lets the need go down to 0 is one short in the end.', wrong: 'Lets the strength fall to 0', shows: { water: [[2, -5]] } },
    { title: 'Leaving out the last field', text: 'The goal is a field like the others. If it takes 6, the salmon must come in with 7.', wrong: 'Forgets what the last field takes', shows: { water: [[1, -6]] } },
  ],
  questions: [
    { q: 'Why does the table work backwards but not forwards?', a: 'From the goal, one number tells everything about the fields behind. From the start there are two, the strength now and the lowest point so far, and there is no way to say which pair is better without knowing the rest of the way.' },
    { q: 'Could I keep all good pairs of strength and low point?', a: 'Yes, all pairs where no other one is better in both numbers. That is right, but a field can have very many of them, so it gets slow. The table from the goal needs no such lists.' },
    { q: 'Is one row enough here as well?', a: 'Yes. Each field only looks to the right and down. Go through the rows from the bottom and in each row from right to left, and write over the old numbers. Then the memory is O(c).' },
    { q: 'What if the salmon may also swim up and to the left?', a: 'Then there is no order any more in which every field is finished before it is needed. Start at the goal and always settle the field with the smallest need next, as in the search for a shortest way with a heap.' },
    { q: 'How do I get the way itself?', a: 'Walk from the start and always go on to the neighbour that needs less. With equal needs both are fine. The strength along this way never falls below 1.' },
  ],
  related: ['cheapest-way-through-a-grid', 'longest-rising-way-in-a-grid'],
}
