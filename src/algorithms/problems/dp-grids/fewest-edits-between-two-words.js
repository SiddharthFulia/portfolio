const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// The finished table: entry [i][j] turns the first i letters of the word into the first j letters of the goal
const tableOf = (word, goal) => {
  const t = upTo(word.length + 1).map((i) => upTo(goal.length + 1).map((j) => i + j))
  for (let i = 1; i <= word.length; i++) for (let j = 1; j <= goal.length; j++) t[i][j] = word[i - 1] === goal[j - 1] ? t[i - 1][j - 1] : 1 + Math.min(t[i - 1][j], t[i][j - 1], t[i - 1][j - 1])
  return t
}
// The way back from the last cell: which cells it crosses and what was changed there
const wayBack = (word, goal, t) => {
  const cells = [], edits = []
  let i = word.length, j = goal.length
  while (i || j) {
    cells.unshift([i, j])
    if (i && j && word[i - 1] === goal[j - 1]) { i--; j-- } else if (i && t[i][j] === t[i - 1][j] + 1) { edits.unshift(`${word[i - 1]} goes`); i-- } else if (j && t[i][j] === t[i][j - 1] + 1) { edits.unshift(`${goal[j - 1]} is new`); j-- } else { edits.unshift(`${word[i - 1]} becomes ${goal[j - 1]}`); i--; j-- }
  }
  return { cells, edits }
}

export default {
  rank: 35,
  title: 'Fewest edits between two words',
  known: ['edit distance', 'Levenshtein distance'],
  level: 'hard',
  sections: ['strings'],
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Turn one word into another by deleting, inserting and replacing single letters. What is the smallest number of changes?',

  task: [
    'Magnetic letters on a fridge door spell `word`. You would like to read `goal` there instead. With one move you take a letter away, put a new one in at any place, or exchange one letter for another. The other letters move closer together or make room by themselves.',
    'Return the smallest number of moves that turns `word` into `goal`. There are enough letters of every kind in the box.',
  ],
  call: {
    name: 'fewestEdits',
    takes: {
      word: { type: 'string', label: 'Word', least: 0, upTo: 1000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      goal: { type: 'string', label: 'Goal', least: 0, upTo: 1000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { word: 'cloth', goal: 'lotus' }, out: 3, why: 'Take the c away, exchange the h for a u, and put an s at the end.' },
    { in: { word: 'bread', goal: 'beard' }, out: 2, why: 'Take the r away and put it in again before the d. Moving a letter is not one move.' },
    { in: { word: '', goal: 'sun' }, out: 3, why: 'The door is empty, so three letters have to be put in.' },
  ],
  limits: [
    { is: '0 to 1,000 letters in each word', so: 'A table with one cell for each pair of beginnings has a million cells. Trying all rows of moves is out of the question.' },
  ],
  hints: [
    'Look at the last letter of each word. If they are equal, what is left to do?',
    'If they differ, the last letter of the goal gets there in one of three ways. Which smaller pair of words is left in each of them?',
    'All these smaller pairs are a beginning of `word` and a beginning of `goal`. Begin with the pairs in which one of them is empty.',
  ],
  asks: {
    views: { word: { type: 'row', label: 'on the door', index: false }, goal: { type: 'row', label: 'goal', index: false } },
    *steps({ word, goal }) {
      const draw = (say, now, tone = {}, inGoal = {}) => ({ say, word: { cells: now, tone }, goal: { cells: goal, tone: inGoal } })
      yield draw('The door says cloth and should say lotus. Compared place by place, no letter is right.', word, { bad: upTo(5) }, { bad: upTo(5) })
      yield draw('But l, o and t are in both, in the same order. They only stand one place too far to the right.', word, { good: [1, 2, 3] }, { good: [0, 1, 2] })
      yield draw('First move: take the c away. The rest moves up.', 'loth', { good: [0, 1, 2] }, { good: [0, 1, 2] })
      yield draw('Second move: exchange the h for a u.', 'lotu', { good: [0, 1, 2, 3] }, { good: [0, 1, 2, 3] })
      yield draw('Third move: put an s at the end. Two moves are not enough, so return 3.', 'lotus', { good: upTo(5) }, { good: upTo(5) })
    },
  },
  hidden: [
    { name: 'Both empty', in: { word: '', goal: '' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'The goal is empty', in: { word: 'moon', goal: '' }, breaks: 'Code that begins the first row and the first column with 0.', catches: ['Begins the first row and the first column with 0'] },
    { name: 'Nothing to do', in: { word: 'lamp', goal: 'lamp' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'No letter in common', in: { word: 'big', goal: 'lamp' }, breaks: 'Code that only deletes and inserts.', catches: ['Only deletes and inserts', 'Begins the first row and the first column with 0'] },
    { name: 'One letter in front', in: { word: 'late', goal: 'plate' }, breaks: 'Code that compares place by place and adds the difference in length.', catches: ['Compares place by place and adds the difference in length', 'Begins the first row and the first column with 0'] },
    { name: 'Two neighbours swapped', in: { word: 'form', goal: 'from' }, breaks: 'Code that subtracts the longest common subsequence from the longer length.', catches: ['Subtracts the longest common subsequence from the longer length'] },
    { name: 'One of two equal letters is missing', in: { word: 'baloon', goal: 'balloon' }, breaks: 'Code that compares place by place and adds the difference in length.', catches: ['Compares place by place and adds the difference in length'] },
    { name: 'Only letters to take away', in: { word: 'stream', goal: 'tea' }, breaks: 'Code that begins the first row and the first column with 0, or that compares place by place and adds the difference in length.', catches: ['Compares place by place and adds the difference in length', 'Begins the first row and the first column with 0'] },
    { name: 'Exchange two, keep the rest', in: { word: 'carpet', goal: 'corner' }, breaks: 'Code that only deletes and inserts.', catches: ['Only deletes and inserts'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Try all three moves at the end” runs out of time here.', catches: ['try-all-three-moves', 'Compares place by place and adds the difference in length', 'Only deletes and inserts', 'Subtracts the longest common subsequence from the longer length'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try all three moves at the end” runs out of time here.', catches: ['try-all-three-moves', 'Compares place by place and adds the difference in length', 'Only deletes and inserts', 'Subtracts the longest common subsequence from the longer length', 'Begins the first row and the first column with 0'] },
  ],
  random: (r, n) => {
    if (!n) { const pool = r.pick(['ab', 'abc', 'abcde']); return { word: r.word(r.int(0, 7), pool), goal: r.word(r.int(0, 7), pool) } }
    const word = r.word(n, 'abcdefgh'), goal = [...word].map((x) => { const k = r.int(0, 9); return k < 1 ? '' : k < 3 ? r.word(1, 'abcdefgh') : k < 4 ? x + r.word(1, 'abcdefgh') : x }).join('')
    return { word, goal: goal.slice(0, 1000) }
  },
  worst: (n) => ({ word: upTo(n).map((i) => 'abcd'[i % 4]).join(''), goal: upTo(n).map((i) => 'dcbae'[i % 5]).join('') }),

  approaches: [
    {
      id: 'try-all-three-moves',
      name: 'Try all three moves at the end',
      time: 'O(3^(n + m))', space: 'O(n + m)',
      cost: 'n and m are the lengths of the two words. Each call with different last letters makes three more. Two words of 12 letters can already take over 300 million calls.',
      idea: [
        'Look at the two last letters. If they are equal, both can stay, and the same question is left for the words without them.',
        'If they differ, one move settles the end. Delete the last letter of `word`: compare the shorter word with the same goal. Insert the last letter of `goal`: that letter is done, compare with the shorter goal. Replace: both last letters are done. Try all three, take the best and add 1.',
      ],
      right: 'The last letter of the goal was either put in, or it was made out of the last letter of the word, or the last letter of the word is gone. No row of moves can do anything else at the end. Equal letters may always stay: if some row of moves put a new letter there instead, leaving the old one costs no more.',
      use: 'To understand the three cases. It asks the same few pairs again and again, so it is of use only for very short words.',
      views: { asked: { type: 'grid', label: 'how often each pair of beginnings was asked' } },
      *steps({ word, goal }) {
        const n = word.length, m = goal.length, t = tableOf(word, goal), count = upTo(n + 1).map(() => Array(m + 1).fill(0)), path = []
        let calls = 0
        const quoted = (i, j) => `“${word.slice(0, i)}” to “${goal.slice(0, j)}”`, same = (i, j) => word[i - 1] === goal[j - 1]
        const draw = (at, say, tone = {}) => ({ at, say, vars: { calls }, asked: { rows: count.map((r) => r.map((v) => (v > 999 ? `${Math.floor(v / 1000)}k` : v || ''))), top: ['', ...goal], left: ['', ...word], tone: { pair: path, ...tone } } })
        // All calls below the pair i, j at once: each pair passes its number on to those it asks
        const silent = (i, j) => {
          const here = count.map((r) => r.map(() => 0))
          here[i][j] = 1
          for (let p = i; p >= 0; p--) for (let q = j; q >= 0; q--) {
            const k = here[p][q]
            count[p][q] += k
            calls += k
            if (!k || !p || !q) continue
            here[p - 1][q - 1] += k
            if (!same(p, q)) { here[p - 1][q] += k; here[p][q - 1] += k }
          }
        }
        function* ask(i, j) {
          count[i][j]++
          calls++
          if (!i || !j) {
            yield draw('empty', i + j ? `${quoted(i, j)}: one of them is empty. ${i ? `Take ${letters(i)} away` : `Put ${letters(j)} in`}, that is ${i + j}.` : 'Both are empty, so nothing is left to do: 0.', { good: [[i, j]] })
            return
          }
          if (same(i, j)) {
            yield draw('same', `${quoted(i, j)}: both end with ${word[i - 1]}, so it stays. Ask for the words without it.`, { now: [[i, j]] })
            path.push([i, j])
            yield* ask(i - 1, j - 1)
            path.pop()
            return
          }
          yield draw('delete', `${quoted(i, j)}: ${word[i - 1]} and ${goal[j - 1]} differ. First try to take the ${word[i - 1]} away and ask for the rest.`, { now: [[i, j]] })
          path.push([i, j])
          yield* ask(i - 1, j)
          silent(i, j - 1)
          silent(i - 1, j - 1)
          path.pop()
          yield draw(['insert', 'replace', 'best'], `${quoted(i, j)}: deleting leaves ${t[i - 1][j]} moves to do, inserting ${t[i][j - 1]}, replacing ${t[i - 1][j - 1]}. The least and this move make ${t[i][j]}.`, { good: [[i, j]], now: [[i, j - 1], [i - 1, j - 1]] })
        }
        yield* ask(n, m)
        yield draw('end', `The answer is ${t[n][m]}, after ${calls} ${calls === 1 ? 'call' : 'calls'}. But there are only ${(n + 1) * (m + 1)} different pairs.${calls > 40 ? ' Some were asked many times.' : ''}`, { good: [[n, m]] })
        return t[n][m]
      },
      code: {
        python: `
def fewest_edits(word, goal):
    def edits(i, j):
        if i == 0 or j == 0:
            return i + j                          #@ empty
        if word[i - 1] == goal[j - 1]:
            return edits(i - 1, j - 1)            #@ same
        delete = edits(i - 1, j)                  #@ delete
        insert = edits(i, j - 1)                  #@ insert
        replace = edits(i - 1, j - 1)             #@ replace
        return 1 + min(delete, insert, replace)   #@ best

    return edits(len(word), len(goal))            #@ end
`,
        js: `
function fewestEdits(word, goal) {
  function edits(i, j) {
    if (i === 0 || j === 0) return i + j;         //@ empty
    if (word[i - 1] === goal[j - 1]) return edits(i - 1, j - 1);   //@ same
    const remove = edits(i - 1, j);               //@ delete
    const insert = edits(i, j - 1);               //@ insert
    const replace = edits(i - 1, j - 1);          //@ replace
    return 1 + Math.min(remove, insert, replace);   //@ best
  }
  return edits(word.length, goal.length);         //@ end
}
`,
        java: `
class Solution {
  static int fewestEdits(String word, String goal) {
    return edits(word, goal, word.length(), goal.length());   //@ end
  }

  static int edits(String word, String goal, int i, int j) {
    if (i == 0 || j == 0) return i + j;           //@ empty
    if (word.charAt(i - 1) == goal.charAt(j - 1)) return edits(word, goal, i - 1, j - 1);   //@ same
    int remove = edits(word, goal, i - 1, j);     //@ delete
    int insert = edits(word, goal, i, j - 1);     //@ insert
    int replace = edits(word, goal, i - 1, j - 1);   //@ replace
    return 1 + Math.min(remove, Math.min(insert, replace));   //@ best
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int edits(const string& word, const string& goal, int i, int j) {
  if (i == 0 || j == 0) return i + j;             //@ empty
  if (word[i - 1] == goal[j - 1]) return edits(word, goal, i - 1, j - 1);   //@ same
  int remove = edits(word, goal, i - 1, j);       //@ delete
  int insert = edits(word, goal, i, j - 1);       //@ insert
  int replace = edits(word, goal, i - 1, j - 1);  //@ replace
  return 1 + min(remove, min(insert, replace));   //@ best
}

int fewestEdits(const string& word, const string& goal) {
  return edits(word, goal, word.size(), goal.size());   //@ end
}
`,
      },
    },
    {
      id: 'table-of-beginnings',
      name: 'Work out each pair of beginnings once',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the two words. There are (n + 1) · (m + 1) cells, and each one looks at three neighbours.',
      idea: [
        'There are only a few different pairs, so work out each one once and write it into a table. The row says how many letters of `word` are used, the column how many of `goal`. The first row and the first column are clear: from an empty word every letter has to be put in, to an empty goal every letter has to go.',
        'Every other cell needs three neighbours. From above comes deleting, from the left inserting, from diagonally above replacing. The smallest of them plus 1 is written down. If the two letters are equal, the diagonal number is taken as it is.',
      ],
      right: 'These are the same three cases as in the recursion, and it was shown there that no other end is possible. The three neighbours are always filled before the cell itself, because the table is filled row by row from left to right. So each cell holds the smallest number for its pair, and the last cell the one for both whole words.',
      use: 'When you want to see the moves: walk back from the last cell to the neighbour its number came from. That is how spelling checkers and tools for comparing texts mark the differences.',
      views: { table: { type: 'grid', label: 'fewest moves for each pair of beginnings' } },
      *steps({ word, goal }) {
        const n = word.length, m = goal.length, full = tableOf(word, goal), rows = full.map((r, i) => r.map((v, j) => (i && j ? '' : v)))
        const draw = (at, say, vars, tone, arrows = []) => ({ at, say, vars, table: { rows, top: ['', ...goal], left: ['', ...word], tone, arrows } })
        yield draw('begin', 'From an empty word all letters are put in: 0, 1, 2 and so on. To an empty goal all letters are taken away.', {}, { good: [...upTo(m + 1).map((j) => [0, j]), ...upTo(n + 1).map((i) => [i, 0])] })
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= m; j++) {
            const x = word[i - 1], y = goal[j - 1], up = full[i - 1][j], back = full[i][j - 1], cross = full[i - 1][j - 1], low = Math.min(up, back, cross)
            const pairs = [[i - 1, j], [i, j - 1], [i - 1, j - 1]], from = x === y ? pairs[2] : pairs[[up, back, cross].indexOf(low)]
            rows[i][j] = full[i][j]
            yield draw(x === y ? 'same' : 'best', `“${word.slice(0, i)}” to “${goal.slice(0, j)}”: ${x === y ? `both end with ${x}, it stays. Take over the ${cross} from diagonally above.` : `delete ${x}: ${up} + 1, insert ${y}: ${back} + 1, replace ${x} by ${y}: ${cross} + 1. Write ${full[i][j]}.`}`, { i, j }, { pair: x === y ? [from] : pairs, [x === y ? 'good' : 'now']: [[i, j]] }, [[from, [i, j]]])
          }
        }
        const { cells, edits } = wayBack(word, goal, full)
        yield draw('end', `The last cell says ${full[n][m]}.${edits.length && edits.length < 5 ? ` The way back to the first cell tells the moves: ${edits.join(', ')}.` : ''}`, {}, { good: [[0, 0], ...cells] })
        return full[n][m]
      },
      code: {
        python: `
def fewest_edits(word, goal):
    n, m = len(word), len(goal)
    table = [[i + j for j in range(m + 1)] for i in range(n + 1)]   #@ begin
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if word[i - 1] == goal[j - 1]:
                table[i][j] = table[i - 1][j - 1]                   #@ same
            else:
                delete, insert = table[i - 1][j], table[i][j - 1]
                replace = table[i - 1][j - 1]
                table[i][j] = 1 + min(delete, insert, replace)      #@ best
    return table[n][m]                                              #@ end
`,
        js: `
function fewestEdits(word, goal) {
  const n = word.length, m = goal.length;
  const table = [];
  for (let i = 0; i <= n; i++) table.push(Array.from({ length: m + 1 }, (_, j) => i + j));   //@ begin
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (word[i - 1] === goal[j - 1]) {
        table[i][j] = table[i - 1][j - 1];                          //@ same
      } else {
        table[i][j] = 1 + Math.min(table[i - 1][j], table[i][j - 1], table[i - 1][j - 1]);   //@ best
      }
    }
  }
  return table[n][m];                                               //@ end
}
`,
        java: `
class Solution {
  static int fewestEdits(String word, String goal) {
    int n = word.length(), m = goal.length();
    int[][] table = new int[n + 1][m + 1];
    for (int i = 0; i <= n; i++) table[i][0] = i;                   //@ begin
    for (int j = 0; j <= m; j++) table[0][j] = j;                   //@ begin
    for (int i = 1; i <= n; i++) {
      for (int j = 1; j <= m; j++) {
        if (word.charAt(i - 1) == goal.charAt(j - 1)) {
          table[i][j] = table[i - 1][j - 1];                        //@ same
        } else {
          int one = Math.min(table[i - 1][j], table[i][j - 1]);     //@ best
          table[i][j] = 1 + Math.min(one, table[i - 1][j - 1]);     //@ best
        }
      }
    }
    return table[n][m];                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestEdits(const string& word, const string& goal) {
  int n = word.size(), m = goal.size();
  vector<vector<int>> table(n + 1, vector<int>(m + 1, 0));
  for (int i = 0; i <= n; i++) table[i][0] = i;                     //@ begin
  for (int j = 0; j <= m; j++) table[0][j] = j;                     //@ begin
  for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= m; j++) {
      if (word[i - 1] == goal[j - 1]) {
        table[i][j] = table[i - 1][j - 1];                          //@ same
      } else {
        table[i][j] = 1 + min({table[i - 1][j], table[i][j - 1], table[i - 1][j - 1]});   //@ best
      }
    }
  }
  return table[n][m];                                               //@ end
}
`,
      },
    },
    {
      id: 'one-row-and-one-number',
      name: 'One row and one number set aside',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'n and m are the lengths of the two words. Each number is worked out as before, but only one row with m + 1 of them is kept.',
      idea: [
        'A cell needs its neighbours above, to the left and diagonally above. If one row is written over from left to right, the old number in the cell itself is the one from above, and the cell to its left already holds the new one.',
        'Only the number from diagonally above is lost, since the cell to the left was just written over. So set it aside before that happens, in one variable called `diagonal`.',
      ],
      right: 'Before cell `j` is changed, `row[j]` still belongs to the row above, `row[j - 1]` to the current one, and `diagonal` holds what stood in `row[j - 1]` before it was changed. These are exactly the three neighbours from the table, so the same numbers come out.',
      use: 'When only the number is asked for. For long words choose the shorter one as the row, the distance is the same in both directions.',
      views: { row: { type: 'grid', label: 'row: moves to each beginning of the goal' } },
      *steps({ word, goal }) {
        const m = goal.length, row = upTo(m + 1), top = ['', ...goal]
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, row: { rows: [row], top, tone: Object.fromEntries(Object.entries(tone).map(([k, js]) => [k, js.map((j) => [0, j])])) } })
        yield draw('begin', 'Before any letter of the word is used, each beginning of the goal has to be put in letter by letter.', {}, { good: upTo(m + 1) })
        for (let i = 1; i <= word.length; i++) {
          const x = word[i - 1]
          let diagonal = row[0]
          row[0] = i
          yield draw('letter', `Next letter: ${x}. To the empty goal ${letters(i)} must go, so ${i} stands in front. The old ${diagonal} is set aside.`, { letter: x, diagonal }, { good: [0] })
          for (let j = 1; j <= m; j++) {
            const y = goal[j - 1], above = row[j], back = row[j - 1], cross = diagonal
            row[j] = x === y ? cross : 1 + Math.min(cross, above, back)
            diagonal = above
            yield draw([x === y ? 'same' : 'best', 'aside'], x === y ? `${x} and ${y} are equal, so take the number set aside: ${cross}. Now ${above}, which stood here, is set aside.` : `${x} and ${y} differ. Set aside ${cross}, here ${above}, on the left ${back}: the smallest plus 1 is ${row[j]}. Now ${above} is set aside.`, { letter: x, diagonal }, { pair: [j - 1], [x === y ? 'good' : 'now']: [j], kept: upTo(j - 1) })
          }
        }
        yield draw('end', `All letters of the word are used. The last number is the answer: ${row[m]}.`, {}, { good: [m] })
        return row[m]
      },
      code: {
        python: `
def fewest_edits(word, goal):
    row = list(range(len(goal) + 1))                     #@ begin
    for i, x in enumerate(word, 1):
        diagonal, row[0] = row[0], i                     #@ letter
        for j, y in enumerate(goal, 1):
            above = row[j]
            if x == y:
                row[j] = diagonal                        #@ same
            else:
                row[j] = 1 + min(diagonal, above, row[j - 1])   #@ best
            diagonal = above                             #@ aside
    return row[-1]                                       #@ end
`,
        js: `
function fewestEdits(word, goal) {
  const row = Array.from({ length: goal.length + 1 }, (_, j) => j);   //@ begin
  for (let i = 1; i <= word.length; i++) {
    let diagonal = row[0];                               //@ letter
    row[0] = i;                                          //@ letter
    for (let j = 1; j <= goal.length; j++) {
      const above = row[j];
      if (word[i - 1] === goal[j - 1]) {
        row[j] = diagonal;                               //@ same
      } else {
        row[j] = 1 + Math.min(diagonal, above, row[j - 1]);   //@ best
      }
      diagonal = above;                                  //@ aside
    }
  }
  return row[goal.length];                               //@ end
}
`,
        java: `
class Solution {
  static int fewestEdits(String word, String goal) {
    int m = goal.length();
    int[] row = new int[m + 1];
    for (int j = 0; j <= m; j++) row[j] = j;             //@ begin
    for (int i = 1; i <= word.length(); i++) {
      int diagonal = row[0];                             //@ letter
      row[0] = i;                                        //@ letter
      for (int j = 1; j <= m; j++) {
        int above = row[j];
        if (word.charAt(i - 1) == goal.charAt(j - 1)) {
          row[j] = diagonal;                             //@ same
        } else {
          row[j] = 1 + Math.min(diagonal, Math.min(above, row[j - 1]));   //@ best
        }
        diagonal = above;                                //@ aside
      }
    }
    return row[m];                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int fewestEdits(const string& word, const string& goal) {
  int n = word.size(), m = goal.size();
  vector<int> row(m + 1);
  for (int j = 0; j <= m; j++) row[j] = j;               //@ begin
  for (int i = 1; i <= n; i++) {
    int diagonal = row[0];                               //@ letter
    row[0] = i;                                          //@ letter
    for (int j = 1; j <= m; j++) {
      int above = row[j];
      if (word[i - 1] == goal[j - 1]) {
        row[j] = diagonal;                               //@ same
      } else {
        row[j] = 1 + min(diagonal, min(above, row[j - 1]));   //@ best
      }
      diagonal = above;                                  //@ aside
    }
  }
  return row[m];                                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares place by place and adds the difference in length',
      js: `
function fewestEdits(word, goal) {
  let count = Math.abs(word.length - goal.length);
  for (let i = 0; i < Math.min(word.length, goal.length); i++) if (word[i] !== goal[i]) count++;
  return count;
}
`,
    },
    {
      name: 'Only deletes and inserts',
      js: `
function fewestEdits(word, goal) {
  const row = Array.from({ length: goal.length + 1 }, (_, j) => j);
  for (let i = 1; i <= word.length; i++) {
    let diagonal = row[0];
    row[0] = i;
    for (let j = 1; j <= goal.length; j++) {
      const above = row[j];
      row[j] = word[i - 1] === goal[j - 1] ? diagonal : 1 + Math.min(above, row[j - 1]);
      diagonal = above;
    }
  }
  return row[goal.length];
}
`,
    },
    {
      name: 'Subtracts the longest common subsequence from the longer length',
      js: `
function fewestEdits(word, goal) {
  let above = new Array(goal.length + 1).fill(0);
  for (const x of word) {
    const row = [0];
    for (let j = 1; j <= goal.length; j++) row.push(x === goal[j - 1] ? above[j - 1] + 1 : Math.max(above[j], row[j - 1]));
    above = row;
  }
  return Math.max(word.length, goal.length) - above[goal.length];
}
`,
    },
    {
      name: 'Begins the first row and the first column with 0',
      js: `
function fewestEdits(word, goal) {
  const t = Array.from({ length: word.length + 1 }, () => new Array(goal.length + 1).fill(0));
  for (let i = 1; i <= word.length; i++) {
    for (let j = 1; j <= goal.length; j++) {
      t[i][j] = word[i - 1] === goal[j - 1] ? t[i - 1][j - 1] : 1 + Math.min(t[i - 1][j], t[i][j - 1], t[i - 1][j - 1]);
    }
  }
  return t[word.length][goal.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing place by place', text: 'One letter in front shifts all the others, and then every place looks wrong although one move is enough.', wrong: 'Compares place by place and adds the difference in length', shows: { word: 'late', goal: 'plate' } },
    { title: 'Forgetting to replace', text: 'Taking a letter away and putting another one in are two moves. Exchanging it is one. Without the diagonal neighbour the number gets too large.', wrong: 'Only deletes and inserts', shows: { word: 'cat', goal: 'cut' } },
    { title: 'A shortcut over the common letters', text: 'It sounds right to take the longer length and subtract the letters both words have in the same order. Here that gives 1. But deleting in one place and inserting in another cannot be joined to one replacing.', wrong: 'Subtracts the longest common subsequence from the longer length', shows: { word: 'ab', goal: 'ba' } },
    { title: 'Starting the table with zeros', text: 'That is right for common letters, not here. An empty word becomes a word of three letters only with three moves, so the edges count up.', wrong: 'Begins the first row and the first column with 0', shows: { word: '', goal: 'sun' } },
  ],
  questions: [
    { q: 'Is the distance the same in both directions?', a: 'Yes. Read every row of moves backwards: deleting becomes inserting, inserting becomes deleting, and replacing stays replacing. So the shorter word can always be the one for the row.' },
    { q: 'What if swapping two neighbours should count as one move?', a: 'Then a cell gets a fourth case. If the last two letters of one beginning are the last two of the other the wrong way round, look two rows up and two columns to the left and add 1. This is helpful for typing errors.' },
    { q: 'What if the moves cost different amounts?', a: 'Add the cost of the move instead of 1: the cost of deleting to the number from above, of inserting to the one on the left, of replacing to the diagonal one. The first row and column count up by these costs as well.' },
    { q: 'Can it be faster if the words are nearly equal?', a: 'Yes. If you only care for distances up to k, cells more than k places away from the diagonal cannot matter, since every place away costs at least one move. Then a strip of the table is enough, and the time is about n · k.' },
    { q: 'Why may equal letters stay without trying the other moves?', a: 'The neighbours differ by 1 at most. The numbers above and to the left are therefore never smaller than the diagonal one minus 1, and with the move they are never better than taking over the diagonal number.' },
  ],
  related: ['longest-common-subsequence', 'can-a-text-be-cut-into-words'],
}
