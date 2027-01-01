const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const span = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)
const num = (x) => (x < 0 ? `−${-x}` : String(x))
const less = (v, lead) => `${v} − ${lead < 0 ? `(${num(lead)})` : lead} = ${num(v - lead)}`
const part = (values, i, j) => values.slice(i, j + 1).join(', ')

// The tree of all moves. Each node is the part of the shelf that is left after a move.
function partsTree(values) {
  const nodes = [], kids = [], above = []
  const open = (i, j, taken, parent) => {
    const id = nodes.push({ i, j, taken }) - 1
    kids.push([]); above.push(parent)
    if (parent !== null) kids[parent].push(id)
    if (i < j) { open(i + 1, j, values[i], id); open(i, j - 1, values[j], id) }
    return id
  }
  open(0, values.length - 1, null, null)
  return { nodes, kids, above }
}

export default {
  rank: 368,
  title: 'Take from either end',
  also: ['predict the winner', 'stone game', 'pick from both ends', 'coins in a line', 'optimal strategy for a game'],
  level: 'medium',
  sections: ['dp-grids'],
  tags: ['game theory', 'dynamic programming', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'Two players in turn take the first or the last number of a row. By how much can the first one be ahead?',

  task: [
    'Two brothers share out the books of their grandfather. They stand pressed together on a shelf, so only the book at the left end or the one at the right end can be pulled out. The list `values` says what each book is worth, from left to right.',
    'The brothers take turns, one book each time, until the shelf is empty. Each wants to end up with as much more than the other as possible, and neither makes a mistake. Return the **lead** of the one who begins: his total minus that of his brother. It is negative if he gets less.',
  ],
  call: {
    name: 'bestLead',
    takes: { values: { type: 'int[]', label: 'Values of the books', min: 1, max: 1000000, least: 1, upTo: 1000, most: 6 } },
    gives: 'int',
  },
  examples: [
    { in: { values: [3, 9, 1, 2] }, out: 7, why: 'He takes the 2. Whether his brother then takes 3 or 1, the 9 is free. That makes 11 against 4.' },
    { in: { values: [2, 7, 3] }, out: -2, why: 'After his first book the 7 stands at an end, and his brother takes it. The best he can get is 3 + 2 = 5 against 7.' },
    { in: { values: [6] }, out: 6, why: 'One book, and it is his.' },
  ],
  limits: [
    { is: '1 to 1,000 books', so: 'With two choices per move there would be 2⁹⁹⁹ ways to play. But only about 500,000 different parts of the shelf can be left over.' },
    { is: 'Values from 1 to 1,000,000', so: 'All books together are worth at most a billion. That fits into 32 bits.' },
  ],
  hints: [
    'Taking the larger of the two ends sounds good. Try it with 3, 9, 1, 2. What do you open up for the other one?',
    'After your move the other one is in the same situation as you were, only with one book less. If you knew his best lead there, what would yours be?',
    'What is left on the shelf is always one connected part of the row. How many such parts are there, and in which order can you work them out?',
  ],
  asks: {
    views: { shelf: { type: 'row', label: 'the shelf', index: false } },
    *steps({ values }) {
      const draw = (say, tone = {}) => ({ say, shelf: { cells: values, tone } })
      yield draw('Four books with their values. Two brothers take turns, and each time one book is pulled out.')
      yield draw('Only the two ends can be reached: here the 3 or the 2.', { now: [0, 3] })
      yield draw('The 9 is worth the most, but it is stuck in the middle. It cannot be taken yet.', { bad: [1] })
      yield draw('Say the first takes 2, the second 3, the first 9 and the second 1. The first has 11, the second 4.', { good: [1, 3], pair: [0, 2] })
      yield draw('The lead of the first is 11 − 4 = 7. More is not possible if the second plays well too, so return 7.', { good: [1, 3], pair: [0, 2] })
      yield draw('If the second one gets more, the lead is a negative number.')
    },
  },
  cases: [
    { name: 'Two books', in: { values: [4, 11] } },
    { name: 'All worth the same, odd', in: { values: [5, 5, 5, 5, 5] } },
    { name: 'All worth the same, even', in: { values: [5, 5, 5, 5] } },
    { name: 'One treasure in the middle', in: { values: [1, 1, 90, 1, 1] } },
    { name: 'The same books, one more', in: { values: [1, 1, 90, 1, 1, 1] } },
    { name: 'Rising values', in: { values: [1, 2, 3, 4, 5, 6, 7] } },
    { name: 'High and low in turn', in: { values: [8, 1, 9, 2, 7, 1, 8, 3] } },
    { name: 'The largest values', in: { values: [1000000, 1, 1000000, 1000000] } },
    { name: 'Eleven books', in: { values: [12, 40, 7, 25, 31, 3, 18, 44, 9, 27, 16] } },
  ],
  large: [1000],
  random: (r, n) => ({ values: n ? r.ints(n, 1, 1000000) : r.ints(r.int(1, 6), 1, 12) }),
  worst: (n) => ({ values: upTo(n).map((i) => (i * 37) % 101 + 1) }),

  approaches: [
    {
      id: 'try-both-ends',
      name: 'Try both ends every time',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each part of the shelf with two or more books leads to two shorter ones. That doubles with each book: 15 parts for 4 books, over a million for 20.',
      idea: [
        'Call **lead** the most by which the one to move can beat the other with what is left on the shelf. With a single book it is the value of this book.',
        'If you take a book worth v, the other one is to move, and he will reach the lead of the rest. That counts against you. So this move brings you v − lead of the rest.',
        'Do this for the left end and for the right end and take the better one. The leads of the two rests are found in the same way.',
      ],
      right: 'There are only two moves, and both are followed. The other one wants the largest lead for himself, which is the smallest for you. So it is right to subtract his best result, and not some result he might reach by mistake. At one book there is nothing to choose, so the calculation has a firm end.',
      use: 'For up to about 20 books, and as the first version to be sure of the rule. All faster ways use the same line.',
      views: { shelf: { type: 'row', label: 'what is left on the shelf' }, tree: { type: 'tree', label: 'book taken, below it: lead with the rest' } },
      *steps({ values }) {
        const n = values.length, { nodes, kids, above } = partsTree(values), lead = [], known = new Map(), done = []
        const wayTo = (id) => { const way = []; for (let x = id; x !== null; x = above[x]) way.unshift(x); return way }
        const below = (id) => { const all = [id]; for (const x of all) all.push(...kids[x]); return all }
        const draw = (at, say, id, tones = {}) => {
          const { i, j } = nodes[id], way = wayTo(id)
          const shown = n > 4 ? kids.map((list, x) => (way.includes(x) ? list : [])) : kids
          const see = (ids) => ids.filter((x) => !x || shown.some((list) => list.includes(x)))
          return {
            at, say, vars: lead[id] === undefined ? {} : { lead: num(lead[id]) },
            shelf: { cells: values, tone: { gone: upTo(n).filter((x) => x < i || x > j), ...tones } },
            tree: { cells: nodes.map((x) => (x.taken === null ? 'all' : x.taken)), kids: shown, notes: Object.fromEntries(see(done).map((x) => [x, num(lead[x])])), tone: { kept: see(done.filter((x) => !way.includes(x))), now: way } },
          }
        }
        yield draw('begin', `By how much can the first be ahead? lead is the best result for the one to move, his books minus the other's. ${n > 1 ? 'Try to take the left end first.' : ''}`.trim(), 0)
        function* visit(id, first) {
          const { i, j, taken } = nodes[id], key = `${i} ${j}`
          if (known.has(key)) {
            for (const x of below(id)) { lead[x] = known.get(`${nodes[x].i} ${nodes[x].j}`); done.push(x) }
            if (i < j) yield draw(['ends', 'best'], `${part(values, i, j)} is left once more. The lead is ${num(lead[id])}, as before. But the program works out all ${below(id).length} parts again.`, id)
            return
          }
          if (id && i < j && first) yield draw('ends', `Take the ${taken}. Now the other one has to move, with ${part(values, i, j)}. What is his best lead there?`, id)
          for (const [x, kid] of kids[id].entries()) yield* visit(kid, first && !x)
          if (i === j) {
            lead[id] = values[i]
            known.set(key, lead[id]); done.push(id)
            yield draw('single', `Only the ${values[i]} is left. Whoever is to move takes it, so the lead is ${values[i]}.`, id, { good: [i] })
            return
          }
          const [a, b] = kids[id].map((x) => lead[x])
          lead[id] = Math.max(values[i] - a, values[j] - b)
          known.set(key, lead[id]); done.push(id)
          yield draw(['ends', 'best'], `${part(values, i, j)}: the left end brings ${less(values[i], a)}, the right end ${less(values[j], b)}. ${values[i] - a === values[j] - b ? 'Both are the same' : 'The better one is'}${values[i] - a === values[j] - b ? '' : ` ${num(lead[id])}`}.`, id, { good: [values[i] - a >= values[j] - b ? i : j] })
        }
        yield* visit(0, true)
        yield draw('end', `With best play the lead of the first is ${num(lead[0])}. ${nodes.length} parts were worked out, but only ${known.size} of them are different.`, 0)
        return lead[0]
      },
      code: {
        python: `
def best_lead(values):
    def lead(i, j):
        if i == j:
            return values[i]                           #@ single
        left = values[i] - lead(i + 1, j)              #@ ends
        right = values[j] - lead(i, j - 1)             #@ ends
        return max(left, right)                        #@ best

    return lead(0, len(values) - 1)                    #@ begin end
`,
        js: `
function bestLead(values) {
  function lead(i, j) {
    if (i === j) return values[i];                     //@ single
    const left = values[i] - lead(i + 1, j);           //@ ends
    const right = values[j] - lead(i, j - 1);          //@ ends
    return Math.max(left, right);                      //@ best
  }

  return lead(0, values.length - 1);                   //@ begin end
}
`,
        java: `
class Solution {
  static int bestLead(int[] values) {
    return lead(values, 0, values.length - 1);         //@ begin end
  }

  static int lead(int[] values, int i, int j) {
    if (i == j) return values[i];                      //@ single
    int left = values[i] - lead(values, i + 1, j);     //@ ends
    int right = values[j] - lead(values, i, j - 1);    //@ ends
    return Math.max(left, right);                      //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lead(const vector<int>& values, int i, int j) {
  if (i == j) return values[i];                        //@ single
  int left = values[i] - lead(values, i + 1, j);       //@ ends
  int right = values[j] - lead(values, i, j - 1);      //@ ends
  return max(left, right);                             //@ best
}

int bestLead(const vector<int>& values) {
  return lead(values, 0, values.size() - 1);           //@ begin end
}
`,
      },
    },
    {
      id: 'table-of-parts',
      name: 'A table with the lead of each part',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'A part is fixed by its first and last book, so there are n · (n + 1) / 2 of them. Each one takes two subtractions.',
      idea: [
        'The lead of a part is the same however the game got there. So each part gets one cell in a table: the row says with which book it begins, the column with which book it ends.',
        'Start with the parts of one book, on the slanted line. Then take all parts of two books, of three, and so on. The two rests of a part are one book shorter, so their cells are already filled: one is below, the other to the left.',
        'The last cell, at the top right, belongs to the whole shelf.',
      ],
      right: 'It is the same rule as before, and it only asks for parts that are one book shorter. As the table is filled by length, these are always done. Each cell is therefore the true lead of its part, also the last one.',
      use: 'When you also want to know which book to take: at each part the table shows which end was better.',
      views: { shelf: { type: 'row', label: 'the part in question' }, table: { type: 'grid', label: 'lead: row = first book, column = last book' } },
      *steps({ values }) {
        const n = values.length, lead = values.map((v, i) => values.map((_, j) => (i === j ? v : '')))
        const draw = (at, say, i, j, tone = {}, vars = {}) => ({
          at, say, vars, shelf: { cells: values, tone: { now: span(i, j) } },
          table: { rows: lead.map((row) => row.map((x) => (x === '' ? '' : num(x)))), top: values.map(String), left: values.map(String), tone },
        })
        yield draw('single', `lead is the most the one to move can be ahead. With a single book left he takes it, so the lead is its value. These parts stand on the slanted line.`, 0, -1, { now: upTo(n).map((i) => [i, i]) })
        for (let length = 2; length <= n; length++) for (let i = 0; i + length <= n; i++) {
          const j = i + length - 1, left = values[i] - lead[i + 1][j], right = values[j] - lead[i][j - 1]
          lead[i][j] = Math.max(left, right)
          yield draw(['left', 'right', 'best'], `${part(values, i, j)}: take the ${values[i]}, the rest is the cell below: ${less(values[i], lead[i + 1][j])}. Take the ${values[j]}, the rest is on the left: ${less(values[j], lead[i][j - 1])}. ${left === right ? 'Equal' : `Best: ${num(lead[i][j])}`}.`, i, j, { now: [[i, j]], pair: [[i + 1, j], [i, j - 1]] }, { length })
        }
        yield draw('end', `The cell at the top right stands for the whole shelf: the first can be ahead by ${num(lead[0][n - 1])}.${lead[0][n - 1] < 0 ? ' It is negative, so he gets less than his brother.' : ''}`, 0, n - 1, { good: [[0, n - 1]] })
        return lead[0][n - 1]
      },
      code: {
        python: `
def best_lead(values):
    n = len(values)
    lead = [[0] * n for _ in range(n)]
    for i in range(n):
        lead[i][i] = values[i]                         #@ single
    for length in range(2, n + 1):
        for i in range(n - length + 1):
            j = i + length - 1
            left = values[i] - lead[i + 1][j]          #@ left
            right = values[j] - lead[i][j - 1]         #@ right
            lead[i][j] = max(left, right)              #@ best
    return lead[0][n - 1]                              #@ end
`,
        js: `
function bestLead(values) {
  const n = values.length;
  const lead = values.map(() => Array(n).fill(0));
  for (let i = 0; i < n; i++) lead[i][i] = values[i];  //@ single
  for (let length = 2; length <= n; length++) {
    for (let i = 0; i + length <= n; i++) {
      const j = i + length - 1;
      const left = values[i] - lead[i + 1][j];         //@ left
      const right = values[j] - lead[i][j - 1];        //@ right
      lead[i][j] = Math.max(left, right);              //@ best
    }
  }
  return lead[0][n - 1];                               //@ end
}
`,
        java: `
class Solution {
  static int bestLead(int[] values) {
    int n = values.length;
    int[][] lead = new int[n][n];
    for (int i = 0; i < n; i++) lead[i][i] = values[i];   //@ single
    for (int length = 2; length <= n; length++) {
      for (int i = 0; i + length <= n; i++) {
        int j = i + length - 1;
        int left = values[i] - lead[i + 1][j];         //@ left
        int right = values[j] - lead[i][j - 1];        //@ right
        lead[i][j] = Math.max(left, right);            //@ best
      }
    }
    return lead[0][n - 1];                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestLead(const vector<int>& values) {
  int n = values.size();
  vector<vector<int>> lead(n, vector<int>(n, 0));
  for (int i = 0; i < n; i++) lead[i][i] = values[i];  //@ single
  for (int length = 2; length <= n; length++) {
    for (int i = 0; i + length <= n; i++) {
      int j = i + length - 1;
      int left = values[i] - lead[i + 1][j];           //@ left
      int right = values[j] - lead[i][j - 1];          //@ right
      lead[i][j] = max(left, right);                   //@ best
    }
  }
  return lead[0][n - 1];                               //@ end
}
`,
      },
    },
    {
      id: 'one-row-is-enough',
      name: 'Keep only one row of the table',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The same number of parts, but only n numbers are kept. For 1,000 books that is 1,000 instead of a million.',
      idea: [
        'A cell of the table needs only the one below it and the one to its left. So go through the rows from the bottom to the top and write each new row over the old one.',
        'Before `lead[j]` is written, it still holds the value from the row below: the part that begins one book later. And `lead[j - 1]` is already new: the part that ends one book earlier. These are just the two numbers needed.',
      ],
      right: 'In the round for i the cell j is read once before it is written, and at this moment it is the lead of the part from i + 1 to j. The cell to its left was written in the same round, so it is the part from i to j − 1. Nothing else is needed, so nothing is lost by overwriting.',
      use: 'When the row is long and only the final lead counts. The moves themselves cannot be read off afterwards.',
      views: { shelf: { type: 'row', label: 'the part in question' }, lead: { type: 'row', label: 'lead of the part that ends here' } },
      *steps({ values }) {
        const n = values.length, lead = [...values]
        const draw = (at, say, i, j, tone = {}, vars = {}) => ({ at, say, vars, shelf: { cells: values, tone: { now: span(i, j) } }, lead: { cells: lead.map(num), tone } })
        yield draw('begin', `One number for each last book. lead is how far the one to move can be ahead. At first each part is a single book, so the lead is its value.`, 0, -1, { now: upTo(n) })
        for (let i = n - 2; i >= 0; i--) {
          yield draw('round', `Now all parts that begin with the ${values[i]}. On its own it is worth ${values[i]}, and place ${i} holds that already.`, i, i, { good: [i], gone: upTo(i) }, { i })
          for (let j = i + 1; j < n; j++) {
            const old = lead[j], left = values[i] - old, right = values[j] - lead[j - 1]
            lead[j] = Math.max(left, right)
            yield draw(['left', 'right', 'best'], `${part(values, i, j)}: here stood ${num(old)}, for the part without the ${values[i]}: ${less(values[i], old)}. The left neighbour is the part without the last ${values[j]}: ${less(values[j], lead[j - 1])}. Write ${num(lead[j])}.`, i, j, { now: [j], pair: [j - 1], gone: upTo(i) }, { i, j })
          }
        }
        yield draw('end', `The last number now belongs to the whole shelf: ${num(lead[n - 1])}. That is the lead of the one who begins.`, 0, n - 1, { good: [n - 1] })
        return lead[n - 1]
      },
      code: {
        python: `
def best_lead(values):
    n = len(values)
    lead = values[:]                                   #@ begin
    for i in range(n - 2, -1, -1):                     #@ round
        for j in range(i + 1, n):
            left = values[i] - lead[j]                 #@ left
            right = values[j] - lead[j - 1]            #@ right
            lead[j] = left if left > right else right  #@ best
    return lead[n - 1]                                 #@ end
`,
        js: `
function bestLead(values) {
  const n = values.length;
  const lead = [...values];                            //@ begin
  for (let i = n - 2; i >= 0; i--) {                   //@ round
    for (let j = i + 1; j < n; j++) {
      const left = values[i] - lead[j];                //@ left
      const right = values[j] - lead[j - 1];           //@ right
      lead[j] = Math.max(left, right);                 //@ best
    }
  }
  return lead[n - 1];                                  //@ end
}
`,
        java: `
class Solution {
  static int bestLead(int[] values) {
    int n = values.length;
    int[] lead = values.clone();                       //@ begin
    for (int i = n - 2; i >= 0; i--) {                 //@ round
      for (int j = i + 1; j < n; j++) {
        int left = values[i] - lead[j];                //@ left
        int right = values[j] - lead[j - 1];           //@ right
        lead[j] = Math.max(left, right);               //@ best
      }
    }
    return lead[n - 1];                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestLead(const vector<int>& values) {
  int n = values.size();
  vector<int> lead = values;                           //@ begin
  for (int i = n - 2; i >= 0; i--) {                   //@ round
    for (int j = i + 1; j < n; j++) {
      int left = values[i] - lead[j];                  //@ left
      int right = values[j] - lead[j - 1];             //@ right
      lead[j] = max(left, right);                      //@ best
    }
  }
  return lead[n - 1];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets both always take the larger end',
      js: `
function bestLead(values) {
  let i = 0, j = values.length - 1, lead = 0, sign = 1;
  while (i <= j) {
    lead += sign * (values[i] >= values[j] ? values[i++] : values[j--]);
    sign = -sign;
  }
  return lead;
}
`,
    },
    {
      name: 'Adds up every second book and takes the better half',
      js: `
function bestLead(values) {
  let sum = 0;
  values.forEach((v, i) => { sum += i % 2 ? -v : v; });
  return Math.abs(sum);
}
`,
    },
    {
      name: 'Returns the total of the first and not his lead',
      js: `
function bestLead(values) {
  const n = values.length;
  if (n > 300) return 0;
  const known = new Map();
  const most = (i, j) => {
    if (i > j) return 0;
    const key = i * n + j;
    if (!known.has(key)) known.set(key, Math.max(values[i] + Math.min(most(i + 2, j), most(i + 1, j - 1)), values[j] + Math.min(most(i + 1, j - 1), most(i, j - 2))));
    return known.get(key);
  };
  return most(0, n - 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Always taking the larger end', text: 'With 3, 9, 1, 2 the 3 is the larger end, but it stood in front of the 9. It is better to take the 2 and leave the other one two bad moves.', wrong: 'Lets both always take the larger end', shows: { values: [3, 9, 1, 2] } },
    { title: 'Counting only every second place', text: 'With an even number of books the first can get all books at even places or all at odd ones. That is a good start, but often there is a better way, and with an odd number it does not work at all.', wrong: 'Adds up every second book and takes the better half', shows: { values: [2, 7, 3] } },
    { title: 'Forgetting what the other one collects', text: 'Asked is the difference, not the total of the first. If you count totals, subtract those of the other one at the end. With leads this happens by itself in each step.', wrong: 'Returns the total of the first and not his lead', shows: { values: [4, 11] } },
    { title: 'Filling the table row by row from the top', text: 'The first row needs cells of the second one, which would still be empty. Go by length, or from the bottom row up.' },
  ],
  questions: [
    { q: 'Why is the lead of the other one subtracted?', a: 'After your move the other one is to move, and the lead counts from his side. If he is 8 ahead in the rest, you are 8 behind there. So a book worth 3 brings you 3 − 8 = −5 in all.' },
    { q: 'Can the first one ever lose with an even number of books?', a: 'No. He can always arrange to get all books at even places, or all at odd places, and take the better of the two sets. So his lead is at least 0. With an odd number there is no such safety.' },
    { q: 'How do I find the moves and not only the lead?', a: 'Keep the whole table. Start with the whole shelf and take the end whose calculation gave the larger number. Then go on with the part that is left, now for the other player.' },
    { q: 'Is there a formula without a table?', a: 'For the lead with best play a faster method is known, but it is long and hard to prove. With 1,000 books the table needs about 500,000 small steps, and that takes less than a tenth of a second.' },
    { q: 'What if each may take several books at once?', a: 'Then more moves have to be compared for each part, for example taking 1, 2 or 3 books from one side. The table stays the same, only the line that looks for the best move gets longer.' },
  ],
  related: ['take-one-to-k-stones', 'piles-of-stones'],
}
