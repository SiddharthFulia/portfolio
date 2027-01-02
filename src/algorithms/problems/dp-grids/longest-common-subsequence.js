const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const quoted = (w) => (w ? `“${w}”` : 'nothing')
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// The cells at which the best way through the table takes a letter
const takenIn = (a, b, table) => {
  const out = []
  for (let i = a.length, j = b.length; i && j;) if (a[i - 1] === b[j - 1]) { out.unshift([i, j]); i--; j-- } else if (table[i - 1][j] >= table[i][j - 1]) i--; else j--
  return out
}

export default {
  rank: 33,
  title: 'Longest common subsequence',
  known: ['LCS'],
  also: ['common letters of two words in the same order'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Cross out letters in two words until the same is left of both. How long can this rest be at most?',

  task: [
    'You get two words `a` and `b`. Cross out letters in both of them, as many as you like, until the same row of letters is left of each. The letters that stay keep their order.',
    'Return the largest number of letters that can be left. If the two words have no letter in common, nothing is left, and the answer is 0.',
  ],
  call: {
    name: 'longestCommon',
    takes: {
      a: { type: 'string', label: 'First word', least: 0, upTo: 1000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      b: { type: 'string', label: 'Second word', least: 0, upTo: 1000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { a: 'meats', b: 'teams' }, out: 3, why: '“eas” is left if you cross out m and t in “meats”, and t and m in “teams”. Four letters are not possible.' },
    { in: { a: 'pepper', b: 'paper' }, out: 4, why: '“pper” is hidden in both. The second p of “paper” can be used only once.' },
    { in: { a: 'cup', b: 'milk' }, out: 0, why: 'They have no letter in common.' },
  ],
  limits: [
    { is: '0 to 1,000 letters in each word', so: 'A table with one entry for each pair of beginnings has a million entries. The selections of a word of 1,000 letters cannot be counted out.' },
  ],
  hints: [
    'Look only at the last letters of the two words. What can you say if they are equal, and what if they are not?',
    'If they differ, at least one of them is crossed out. That leaves two smaller questions of the same kind.',
    'The smaller questions are always about a beginning of `a` and a beginning of `b`. How many such pairs are there, and in which order can you answer them?',
  ],
  asks: {
    views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
    *steps({ a, b }) {
      const draw = (say, inA = {}, inB = {}) => ({ say, a: { cells: a, tone: inA }, b: { cells: b, tone: inB } })
      yield draw('Two words with the same five letters, in a different order.')
      yield draw('Cross out letters in both until the same is left. The order may not change, so “team” is not hidden in “meats”.', { bad: [3, 1, 2, 0] }, { bad: [0, 1, 2, 3] })
      yield draw('“ea” is left here and there. That works, but it is not the longest.', { pair: [1, 2], gone: [0, 3, 4] }, { pair: [1, 2], gone: [0, 3, 4] })
      yield draw('“eas” is longer. It does not matter that different letters are crossed out in between.', { good: [1, 2, 4], gone: [0, 3] }, { good: [1, 2, 4], gone: [0, 3] })
      yield draw('Four letters cannot be kept. Return the number 3.', { good: [1, 2, 4], gone: [0, 3] }, { good: [1, 2, 4], gone: [0, 3] })
    },
  },
  hidden: [
    { name: 'Both empty', in: { a: '', b: '' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'One word is empty', in: { a: '', b: 'moon' }, breaks: 'Code that takes it for granted that there is something at all. Here there is nothing.' },
    { name: 'The same word twice', in: { a: 'garden', b: 'garden' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One word inside the other', in: { a: 'sea', b: 'oversea' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The other way round', in: { a: 'abcd', b: 'dcba' }, breaks: 'Code that counts the letters both words have, in any order.', catches: ['Counts the letters both words have, in any order'] },
    { name: 'One letter many times', in: { a: 'aaaaa', b: 'aa' }, breaks: 'Code that adds 1 to the larger neighbour and not to the diagonal one.', catches: ['Adds 1 to the larger neighbour and not to the diagonal one'] },
    { name: 'A double letter in only one word', in: { a: 'lab', b: 'llama' }, breaks: 'Code that adds 1 to the larger neighbour and not to the diagonal one.', catches: ['Adds 1 to the larger neighbour and not to the diagonal one'] },
    { name: 'The first equal letter is a trap', in: { a: 'zabc', b: 'abcz' }, breaks: 'Code that takes each letter at its next place, whenever there is one.', catches: ['Counts the letters both words have, in any order', 'Takes each letter at its next place, whenever there is one'] },
    { name: 'Only the last letter fits', in: { a: 'road', b: 'mild' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Long gaps in between', in: { a: 'axbxxcxd', b: 'yaybycyd' }, breaks: 'Code that looks for a common piece without gaps.', catches: ['Looks for a common piece without gaps'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Keep or cross out each letter” runs out of time here.', catches: ['keep-or-cross-out', 'Counts the letters both words have, in any order', 'Takes each letter at its next place, whenever there is one', 'Looks for a common piece without gaps', 'Adds 1 to the larger neighbour and not to the diagonal one'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Keep or cross out each letter” runs out of time here.', catches: ['keep-or-cross-out', 'Counts the letters both words have, in any order', 'Takes each letter at its next place, whenever there is one', 'Looks for a common piece without gaps'] },
  ],
  random: (r, n) => {
    const size = () => (n ? n - r.int(0, 5) : r.int(0, 8)), pool = n ? 'abcdefgh' : r.pick(['ab', 'abc', 'abcde'])
    return { a: r.word(size(), pool), b: r.word(size(), pool) }
  },
  worst: (n) => ({ a: upTo(n).map((i) => 'abc'[i % 3]).join(''), b: upTo(n).map((i) => 'cba'[i % 3]).join('') }),

  approaches: [
    {
      id: 'keep-or-cross-out',
      name: 'Keep or cross out each letter',
      time: 'O(m · 2ⁿ)', space: 'O(n)',
      cost: 'n is the length of `a`, m that of `b`. Each letter of `a` is kept or crossed out, that makes 2ⁿ selections, and looking for the letters in `b` takes up to m steps.',
      idea: [
        'Go through `a` from left to right. If you keep a letter, it must also stand in `b`, behind the place of the last one that was kept. Take the first such place, so that as much as possible of `b` is left.',
        'If you cross the letter out, go on with the next one. Try both, and take the larger number.',
      ],
      right: 'Everything that can be left of `a` is one of its selections, and all of them are tried. A selection counts only if its letters are found in `b` in the same order. Always taking the first possible place is safe: whatever could follow a later place can follow the earlier one too.',
      use: 'For very short words, and as a check for the table.',
      views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
      *steps({ a, b }) {
        let top = 0, tried = 0
        const draw = (at, say, i, kept, places, odd) => ({ at, say, vars: { best: top }, a: { cells: a, tone: { gone: upTo(i).filter((k) => !kept.includes(k)), good: kept, [odd ? 'bad' : 'good']: odd ? [i] : kept } }, b: { cells: b, tone: { gone: upTo((places.at(-1) ?? -1) + 1).filter((k) => !places.includes(k)), good: places } } })
        yield draw('end', 'Begin with nothing. For each letter of the first word, first try to keep it, later cross it out.', 0, [], [])
        function* from(i, kept, places) {
          if (i === a.length) return 0
          const word = kept.map((k) => a[k]).join(''), start = (places.at(-1) ?? -1) + 1, place = b.indexOf(a[i], start)
          tried++
          let keep = 0
          if (place < 0) yield draw(['look', 'cross'], `Keep ${a[i]}${word ? ` after ${quoted(word)}` : ''}? ${start ? `Behind place ${start - 1} there is no ${a[i]} in b` : `There is no ${a[i]} in b`}. So it has to go.`, i, kept, places, true)
          else {
            const more = kept.length + 1 > top
            top = Math.max(top, kept.length + 1)
            yield draw(['look', 'keep'], `Keep ${a[i]}, it stands at place ${place} in b. Now ${quoted(word + a[i])} is hidden in both.${more ? ` That is the most so far: ${letters(top)}.` : ''}`, i, [...kept, i], [...places, place])
            keep = 1 + (yield* from(i + 1, [...kept, i], [...places, place]))
          }
          return Math.max(keep, yield* from(i + 1, kept, places))
        }
        const answer = yield* from(0, [], [])
        yield { ...draw('end', `Everything was tried, in ${tried} ${tried === 1 ? 'question' : 'questions'}. At most ${letters(answer)} can stay.`, 0, [], []), vars: { best: answer } }
        return answer
      },
      code: {
        python: `
def longest_common(a, b):
    def best_from(i, start):
        if i == len(a):
            return 0
        place = b.find(a[i], start)                  #@ look
        keep = 0
        if place >= 0:
            keep = 1 + best_from(i + 1, place + 1)   #@ keep
        return max(keep, best_from(i + 1, start))    #@ cross

    return best_from(0, 0)                           #@ end
`,
        js: `
function longestCommon(a, b) {
  function bestFrom(i, start) {
    if (i === a.length) return 0;
    const place = b.indexOf(a[i], start);            //@ look
    let keep = 0;
    if (place >= 0) keep = 1 + bestFrom(i + 1, place + 1);   //@ keep
    return Math.max(keep, bestFrom(i + 1, start));   //@ cross
  }
  return bestFrom(0, 0);                             //@ end
}
`,
        java: `
class Solution {
  static int longestCommon(String a, String b) {
    return bestFrom(a, b, 0, 0);                     //@ end
  }

  static int bestFrom(String a, String b, int i, int start) {
    if (i == a.length()) return 0;
    int place = b.indexOf(a.charAt(i), start);       //@ look
    int keep = 0;
    if (place >= 0) keep = 1 + bestFrom(a, b, i + 1, place + 1);   //@ keep
    return Math.max(keep, bestFrom(a, b, i + 1, start));   //@ cross
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int bestFrom(const string& a, const string& b, size_t i, size_t start) {
  if (i == a.size()) return 0;
  size_t place = b.find(a[i], start);                //@ look
  int keep = 0;
  if (place != string::npos) keep = 1 + bestFrom(a, b, i + 1, place + 1);   //@ keep
  return max(keep, bestFrom(a, b, i + 1, start));    //@ cross
}

int longestCommon(const string& a, const string& b) {
  return bestFrom(a, b, 0, 0);                       //@ end
}
`,
      },
    },
    {
      id: 'table-of-beginnings',
      name: 'A table for all pairs of beginnings',
      time: 'O(n · m)', space: 'O(n · m)',
      cost: 'n and m are the lengths of the two words. Each cell looks at no more than two others. For two words of 1,000 letters that is a million cells.',
      idea: [
        'Ask the question for shorter words: how much do the first `i` letters of `a` and the first `j` letters of `b` have in common? Each pair `i`, `j` is one cell of a table. If one of the two is empty, the answer is 0.',
        'If the two beginnings end with the same letter, both keep it. The answer is one more than for the beginnings without it, that is the cell diagonally above. If the last letters differ, one of them has to go, so take the larger of the cells above and to the left.',
      ],
      right: 'If the last letters are equal, keeping both can never do harm: a common rest that uses only one of them could use this pair instead and be just as long. If they differ, they cannot both be the last letter of the rest, so leaving out one of them changes nothing. Every case leads to a cell that is filled already, because the table is filled row by row.',
      use: 'When you want the common letters themselves: walk back from the last corner and note each diagonal step at equal letters.',
      views: { table: { type: 'grid', label: 'longest rest for each pair of beginnings' } },
      *steps({ a, b }) {
        const n = a.length, m = b.length, rows = [Array(m + 1).fill(0)], top = ['', ...b], left = ['', ...a]
        const draw = (at, say, vars, more = {}) => ({ at, say, vars, table: { rows, top, left: left.slice(0, rows.length), arrows: [], ...more } })
        for (let i = 1; i <= n; i++) rows.push([0, ...Array(m).fill('')])
        yield draw('begin', 'If nothing is taken from one of the two words, nothing can be common. The first row and the first column are 0.', {}, { tone: { good: [...upTo(m + 1).map((j) => [0, j]), ...upTo(n + 1).map((i) => [i, 0])] } })
        for (let i = 1; i <= n; i++) {
          for (let j = 1; j <= m; j++) {
            const x = a.slice(0, i), y = b.slice(0, j), same = a[i - 1] === b[j - 1], up = rows[i - 1][j], back = rows[i][j - 1]
            rows[i][j] = same ? rows[i - 1][j - 1] + 1 : Math.max(up, back)
            const from = same ? [[i - 1, j - 1]] : up > back ? [[i - 1, j]] : up < back ? [[i, j - 1]] : [[i - 1, j], [i, j - 1]]
            yield draw(same ? 'equal' : 'differ', same ? `“${x}” and “${y}” both end with ${a[i - 1]}. Keep it: one more than ${rows[i - 1][j - 1]}, the cell diagonally above. That is ${rows[i][j]}.` : `“${x}” and “${y}” end with ${a[i - 1]} and ${b[j - 1]}. Without the ${a[i - 1]} it is ${up}, without the ${b[j - 1]} it is ${back}. Write ${rows[i][j]}.`, { i, j }, { tone: { pair: from, [same ? 'good' : 'now']: [[i, j]] }, arrows: from.map((q) => [q, [i, j]]) })
          }
        }
        const taken = takenIn(a, b, rows)
        yield draw('end', `The last cell stands for both whole words: ${rows[n][m]}.${taken.length ? ` Walking back from it, the letters kept are ${spoken(taken.map(([i]) => a[i - 1]))}.` : ''}`, {}, { tone: { good: [...taken, [n, m]] } })
        return rows[n][m]
      },
      code: {
        python: `
def longest_common(a, b):
    n, m = len(a), len(b)
    table = [[0] * (m + 1) for _ in range(n + 1)]              #@ begin
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            if a[i - 1] == b[j - 1]:
                table[i][j] = table[i - 1][j - 1] + 1          #@ equal
            else:
                table[i][j] = max(table[i - 1][j], table[i][j - 1])   #@ differ
    return table[n][m]                                         #@ end
`,
        js: `
function longestCommon(a, b) {
  const n = a.length, m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));   //@ begin
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      if (a[i - 1] === b[j - 1]) {
        table[i][j] = table[i - 1][j - 1] + 1;                 //@ equal
      } else {
        table[i][j] = Math.max(table[i - 1][j], table[i][j - 1]);   //@ differ
      }
    }
  }
  return table[n][m];                                          //@ end
}
`,
        java: `
class Solution {
  static int longestCommon(String a, String b) {
    int n = a.length(), m = b.length();
    int[][] table = new int[n + 1][m + 1];                     //@ begin
    for (int i = 1; i <= n; i++) {
      for (int j = 1; j <= m; j++) {
        if (a.charAt(i - 1) == b.charAt(j - 1)) {
          table[i][j] = table[i - 1][j - 1] + 1;               //@ equal
        } else {
          table[i][j] = Math.max(table[i - 1][j], table[i][j - 1]);   //@ differ
        }
      }
    }
    return table[n][m];                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestCommon(const string& a, const string& b) {
  int n = a.size(), m = b.size();
  vector<vector<int>> table(n + 1, vector<int>(m + 1, 0));     //@ begin
  for (int i = 1; i <= n; i++) {
    for (int j = 1; j <= m; j++) {
      if (a[i - 1] == b[j - 1]) {
        table[i][j] = table[i - 1][j - 1] + 1;                 //@ equal
      } else {
        table[i][j] = max(table[i - 1][j], table[i][j - 1]);   //@ differ
      }
    }
  }
  return table[n][m];                                          //@ end
}
`,
      },
    },
    {
      id: 'two-rows',
      name: 'Keep only two rows of the table',
      time: 'O(n · m)', space: 'O(m)',
      cost: 'n and m are the lengths of the two words. The same cells are worked out, but only the row above and the current one are kept.',
      idea: [
        'A cell looks only at its own row and at the row above. All rows further up have done their work. So two rows are enough: the finished one, `above`, and the one that is being filled, `row`.',
        'At the end of a row it becomes the new `above`. After the last letter of `a` its last entry is the answer.',
      ],
      right: 'Each cell is worked out from the same three neighbours as in the full table: above and diagonally above from the old row, left from the new one. So every number is the same, only the place where it is stored changes.',
      use: 'When only the length is asked for and the words are long. If you make `b` the shorter word, the rows get as short as possible.',
      views: { b: { type: 'row', label: 'b', index: false }, rows: { type: 'grid', label: 'two rows, a column for each beginning of b' } },
      *steps({ a, b }) {
        const m = b.length, top = ['', ...b]
        let above = Array(m + 1).fill(0)
        const draw = (at, say, vars, rows, tone = {}, inB = {}) => ({ at, say, vars, b: { cells: b, tone: inB }, rows: { rows, top, left: rows.length > 1 ? ['old', 'new'] : ['old'], tone } })
        yield draw('begin', 'Before the first letter of a nothing is common: the old row holds only zeros.', {}, [above], { good: upTo(m + 1).map((j) => [0, j]) })
        for (const x of a) {
          const row = [0], hits = upTo(m).filter((j) => b[j] === x)
          for (let j = 1; j <= m; j++) row.push(b[j - 1] === x ? above[j - 1] + 1 : Math.max(above[j], row[j - 1]))
          const grew = upTo(m + 1).filter((j) => row[j] > above[j])
          yield draw(hits.length ? ['row', 'equal', 'differ'] : ['row', 'differ'], hits.length ? `Next letter ${x}: it stands in b at ${hits.length > 1 ? 'the places' : 'place'} ${spoken(hits)}. There the new entry is one more than diagonally above. All others take the larger neighbour.` : `Next letter ${x}: it is not in b. So nothing is added, and the new row is the same as the old one.`, { x }, [above, row], { pair: hits.map((j) => [0, j]), good: grew.map((j) => [1, j]) }, { pair: hits })
          above = row
        }
        yield draw('end', `All letters of a are used. The last entry is the answer: ${above[m]}.`, {}, [above], { good: [[0, m]] })
        return above[m]
      },
      code: {
        python: `
def longest_common(a, b):
    above = [0] * (len(b) + 1)                       #@ begin
    for x in a:
        row = [0]                                    #@ row
        for j, y in enumerate(b, 1):
            if x == y:
                row.append(above[j - 1] + 1)         #@ equal
            else:
                row.append(max(above[j], row[j - 1]))   #@ differ
        above = row
    return above[-1]                                 #@ end
`,
        js: `
function longestCommon(a, b) {
  let above = new Array(b.length + 1).fill(0);       //@ begin
  for (const x of a) {
    const row = [0];                                 //@ row
    for (let j = 1; j <= b.length; j++) {
      if (x === b[j - 1]) {
        row.push(above[j - 1] + 1);                  //@ equal
      } else {
        row.push(Math.max(above[j], row[j - 1]));    //@ differ
      }
    }
    above = row;
  }
  return above[b.length];                            //@ end
}
`,
        java: `
class Solution {
  static int longestCommon(String a, String b) {
    int m = b.length();
    int[] above = new int[m + 1];                    //@ begin
    for (int i = 0; i < a.length(); i++) {
      char x = a.charAt(i);
      int[] row = new int[m + 1];                    //@ row
      for (int j = 1; j <= m; j++) {
        if (x == b.charAt(j - 1)) {
          row[j] = above[j - 1] + 1;                 //@ equal
        } else {
          row[j] = Math.max(above[j], row[j - 1]);   //@ differ
        }
      }
      above = row;
    }
    return above[m];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestCommon(const string& a, const string& b) {
  int m = b.size();
  vector<int> above(m + 1, 0);                       //@ begin
  for (char x : a) {
    vector<int> row(m + 1, 0);                       //@ row
    for (int j = 1; j <= m; j++) {
      if (x == b[j - 1]) {
        row[j] = above[j - 1] + 1;                   //@ equal
      } else {
        row[j] = max(above[j], row[j - 1]);          //@ differ
      }
    }
    above = row;
  }
  return above[m];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the letters both words have, in any order',
      js: `
function longestCommon(a, b) {
  const left = [...b];
  let count = 0;
  for (const x of a) { const i = left.indexOf(x); if (i >= 0) { left.splice(i, 1); count++; } }
  return count;
}
`,
    },
    {
      name: 'Takes each letter at its next place, whenever there is one',
      js: `
function longestCommon(a, b) {
  let start = 0, count = 0;
  for (const x of a) { const i = b.indexOf(x, start); if (i >= 0) { count++; start = i + 1; } }
  return count;
}
`,
    },
    {
      name: 'Looks for a common piece without gaps',
      js: `
function longestCommon(a, b) {
  for (let length = Math.min(a.length, b.length); length > 0; length--) {
    for (let i = 0; i + length <= a.length; i++) if (b.includes(a.slice(i, i + length))) return length;
  }
  return 0;
}
`,
    },
    {
      name: 'Adds 1 to the larger neighbour and not to the diagonal one',
      js: `
function longestCommon(a, b) {
  const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) t[i][j] = Math.max(t[i - 1][j], t[i][j - 1]) + (a[i - 1] === b[j - 1] ? 1 : 0);
  }
  return t[a.length][b.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'Two words can have all their letters in common and still share only a few in the same order. Counting letters is not enough.', wrong: 'Counts the letters both words have, in any order', shows: { a: 'on', b: 'no' } },
    { title: 'Keeping the first letter that fits', text: 'An early letter of one word may stand at the end of the other. Whoever keeps it loses all letters before it.', wrong: 'Takes each letter at its next place, whenever there is one', shows: { a: 'zabc', b: 'abcz' } },
    { title: 'Using one letter twice', text: 'With equal letters the 1 is added to the cell diagonally above, where neither of the two letters is used yet. The cells above and to the left may have used one of them already.', wrong: 'Adds 1 to the larger neighbour and not to the diagonal one', shows: { a: 'oo', b: 'o' } },
    { title: 'Mixing it up with the longest common piece', text: 'There may be gaps in both words, and they need not lie in the same places. If no gap is allowed, a cell goes back to 0 as soon as the letters differ.', wrong: 'Looks for a common piece without gaps', shows: { a: 'cat', b: 'cut' } },
  ],
  questions: [
    { q: 'How do I get the letters and not only their number?', a: 'Walk back from the last cell. Where the two letters are equal, note the letter and go diagonally up. Otherwise go to the larger of the two neighbours above and on the left. The noted letters come out in reverse order.' },
    { q: 'Is the longest common subsequence always the same?', a: 'Its length is, the letters need not be. “ab” and “ba” have the two answers “a” and “b”. Which one the walk back finds depends on where it goes when both neighbours are equal.' },
    { q: 'What is this used for?', a: 'For comparing two versions of a file: the lines both have in the same order are the ones that stayed, the rest was added or removed. In biology the same table compares two strands of DNA.' },
    { q: 'How is it related to the edit distance?', a: 'If only inserting and deleting count as edits, the distance is n + m − 2 · LCS. All letters outside the common rest are deleted from one word or inserted from the other. If replacing is allowed too, the table needs a third case.' },
    { q: 'Is there something faster than n · m?', a: 'For words that differ only in a few places, yes: then only cells near the diagonal matter. If the letters of a word are all different, the question becomes a longest increasing subsequence. For any two words no really faster way is known.' },
  ],
  related: ['longest-increasing-subsequence', 'pay-with-the-fewest-coins'],
}
