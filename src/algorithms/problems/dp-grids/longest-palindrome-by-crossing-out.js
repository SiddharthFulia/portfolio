const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const beads = (n) => (n === 1 ? '1 bead' : `${n} beads`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// longest[i][j]: how many beads can stay of the piece from place i to place j
const tableOf = (string) => {
  const n = string.length, longest = upTo(n).map(() => Array(n).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    longest[i][i] = 1
    for (let j = i + 1; j < n; j++) longest[i][j] = string[i] === string[j] ? 2 + (i + 1 < j ? longest[i + 1][j - 1] : 0) : Math.max(longest[i + 1][j], longest[i][j - 1])
  }
  return longest
}
// The places that stay, found on the way back from the whole string
const staying = (string, longest) => {
  const out = []
  let i = 0, j = string.length - 1
  while (i < j) if (string[i] === string[j]) out.push(i++, j--); else if (longest[i + 1][j] >= longest[i][j - 1]) i++; else j--
  if (i === j) out.push(i)
  return out.sort((a, b) => a - b)
}

export default {
  rank: 142,
  title: 'Longest palindrome by crossing out',
  known: ['palindromic subsequence'],
  also: ['longest palindromic subsequence', 'longest mirrored selection of letters'],
  level: 'medium',
  sections: ['strings'],
  tags: ['dynamic programming', 'recursion'],
  topics: ['dp-lcs'],
  about: 'Take letters out of a word until the rest reads the same from both ends. How many of them can stay at most?',

  task: [
    'Beads with letters are threaded on a string. `string` tells you the letters from left to right. You want a pattern that reads the same from both ends, and for that you may take off any beads. The others move together and keep their order.',
    'Return the largest number of beads that can stay. A single bead always reads the same from both ends, so the answer is at least 1.',
  ],
  call: {
    name: 'longestMirror',
    takes: { string: { type: 'string', label: 'Beads on the string', least: 1, upTo: 1000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { string: 'kettle' }, out: 4, why: 'Take off the k and the l. “ette” is left, and it reads the same from both ends.' },
    { in: { string: 'garage' }, out: 5, why: 'Only the last bead goes. “garag” has the r in the middle.' },
    { in: { string: 'plum' }, out: 1, why: 'All letters are different, so no two of them can face each other. One bead stays.' },
  ],
  limits: [
    { is: '1 to 1,000 beads', so: 'A piece is known by its first and its last bead. That makes 500,500 pieces, few enough to look at each once. Of selections there are 2¹⁰⁰⁰.' },
  ],
  hints: [
    'Look at the first and at the last bead. What can you do if they are equal? And what must happen if they are not?',
    'In each case a shorter piece of the string is left, and the question is the same. A piece is known by its first and its last place.',
    'Answer the short pieces first. A long one then needs only pieces that begin one place later or end one place earlier.',
  ],
  asks: {
    views: { string: { type: 'row', label: 'beads on the string', index: false } },
    *steps({ string }) {
      const draw = (say, tone = {}) => ({ say, string: { cells: string, tone } })
      yield draw('Six beads. Read from the right they spell “elttek”, so something has to go.')
      yield draw('The two t next to each other read the same from both ends. But more than 2 beads can stay.', { pair: [2, 3], gone: [0, 1, 4, 5] })
      yield draw('Two e, two t and one more in the middle would be 5. But nothing stands between the two t, so that does not work.', { bad: [0, 4], pair: [1, 2, 3, 5] })
      yield draw('Take off only k and l. e, t, t, e is the same from the left and from the right.', { good: [1, 2, 3, 5], gone: [0, 4] })
      yield draw('Return how many beads stay: 4.', { good: [1, 2, 3, 5], gone: [0, 4] })
    },
  },
  hidden: [
    { name: 'One bead', in: { string: 'a' }, breaks: 'Code that counts the bead in the middle twice.', catches: ['Counts the bead in the middle twice'] },
    { name: 'Two equal beads', in: { string: 'oo' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two different beads', in: { string: 'up' }, breaks: 'Code that counts the bead in the middle twice.', catches: ['Counts the bead in the middle twice'] },
    { name: 'It reads the same already', in: { string: 'stats' }, breaks: 'Code that counts the bead in the middle twice.', catches: ['Counts the bead in the middle twice'] },
    { name: 'One letter many times', in: { string: 'aaaaaa' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The pattern stands at the front', in: { string: 'abbaxy' }, breaks: 'Code that counts pairs of equal letters, wherever they stand.', catches: ['Counts pairs of equal letters, wherever they stand'] },
    { name: 'The pattern stands at the end', in: { string: 'xyabba' }, breaks: 'Code that always takes off the bead on the right when the ends differ.', catches: ['Counts pairs of equal letters, wherever they stand', 'If the ends differ, always takes off the bead on the right'] },
    { name: 'The outer pair is a trap', in: { string: 'abccbdba' }, breaks: 'Code that looks for the longest piece without gaps.', catches: ['Looks for the longest piece without gaps', 'Counts pairs of equal letters, wherever they stand'] },
    { name: 'Long gaps between the pairs', in: { string: 'axxbyycyzbzwa' }, breaks: 'Code that always takes off the bead on the right when the ends differ.', catches: ['Looks for the longest piece without gaps', 'Counts pairs of equal letters, wherever they stand', 'If the ends differ, always takes off the bead on the right', 'Counts the bead in the middle twice'] },
    { name: 'The same row twice', in: { string: 'abcabcabc' }, breaks: 'Code that looks for the longest piece without gaps.', catches: ['Looks for the longest piece without gaps', 'Counts pairs of equal letters, wherever they stand', 'Counts the bead in the middle twice'] },
    { name: 'Random, size 1,000', size: 1000, make: 'random', breaks: 'Ways that are right but too slow. “Compare the two ends and try both sides” runs out of time here.', catches: ['take-off-at-the-ends', 'Looks for the longest piece without gaps', 'Counts pairs of equal letters, wherever they stand', 'If the ends differ, always takes off the bead on the right', 'Counts the bead in the middle twice'] },
    { name: 'Hardest, size 1,000', size: 1000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare the two ends and try both sides” runs out of time here.', catches: ['take-off-at-the-ends', 'Looks for the longest piece without gaps', 'Counts pairs of equal letters, wherever they stand', 'Counts the bead in the middle twice'] },
  ],
  random: (r, n) => ({ string: n ? r.word(n - r.int(0, 3), 'abcdefgh') : r.word(r.int(1, 7), r.pick(['ab', 'abc', 'abcde'])) }),
  worst: (n) => ({ string: upTo(n).map((i) => 'abcdefghijklmnopqrstuvwxyz'[i % 26]).join('') }),

  approaches: [
    {
      id: 'take-off-at-the-ends',
      name: 'Compare the two ends and try both sides',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If the ends differ, two questions follow, each about a piece with one bead less. With n different letters that doubles at every bead.',
      idea: [
        'Compare the first and the last bead. If they are equal, both stay and face each other. What is left to do lies between them.',
        'If they differ, they cannot both be at the ends of the pattern, so one of them has to go. It is not clear which one. So ask for the piece without the left bead and for the piece without the right one, and take the larger answer.',
      ],
      right: 'Equal ends may always stay. In any pattern for this piece the outermost pair can be exchanged for these two beads, and it does not get shorter by that. If the ends differ, at least one of them is not in the pattern, and both possibilities are tried. So nothing is left out, and the pieces get shorter until one bead or none is left.',
      use: 'To find the rule. The table uses the same one, only without asking twice.',
      views: { string: { type: 'row', label: 'beads on the string' }, asked: { type: 'grid', label: 'calls: first bead down, last bead across' } },
      *steps({ string }) {
        const n = string.length, longest = tableOf(string), count = upTo(n).map((i) => upTo(n).map((j) => (j < i ? '' : 0)))
        let calls = 0
        const piece = (i, j) => `“${string.slice(i, j + 1)}”`, value = (i, j) => (i > j ? 0 : longest[i][j])
        const draw = (at, say, i, j, inTable = {}, inRow = {}) => ({
          at, say, vars: { calls },
          string: { cells: string, at: i > j ? {} : { left: i, right: j }, tone: { gone: upTo(n).filter((k) => k < i || k > j), ...inRow } },
          asked: { rows: count.map((r) => r.map((v) => v || '')), top: [...string], left: [...string], tone: inTable },
        })
        const silent = (i, j) => {
          calls++
          if (i > j) return 1
          count[i][j]++
          if (i === j) return 1
          return 1 + (string[i] === string[j] ? silent(i + 1, j - 1) : silent(i + 1, j) + silent(i, j - 1))
        }
        function* ask(i, j) {
          if (i <= j && count[i][j] && i < j) {
            const more = silent(i, j)
            yield draw('ends', `${piece(i, j)} again. It was worked out before, but nobody wrote it down. So ${more} calls are made once more.`, i, j, { bad: [[i, j]] })
            return
          }
          calls++
          if (i > j) { yield draw('short', 'Nothing lies between the two. That adds no bead: 0.', i, j); return }
          count[i][j]++
          if (i === j) { yield draw('short', `Only ${string[i]} is left. One bead can always stay: 1.`, i, j, { good: [[i, j]] }, { good: [i] }); return }
          if (string[i] === string[j]) {
            yield draw('equal', `${piece(i, j)} has ${string[i]} at both ends. Both stay, that is 2. Now ask for what lies between them.`, i, j, { now: [[i, j]] }, { good: [i, j] })
            yield* ask(i + 1, j - 1)
            return
          }
          yield draw('ends', `${piece(i, j)}: ${string[i]} and ${string[j]} differ, so one of them goes. Ask for ${piece(i + 1, j)} first, then for ${piece(i, j - 1)}.`, i, j, { now: [[i, j]] }, { bad: [i, j] })
          yield* ask(i + 1, j)
          yield* ask(i, j - 1)
          yield draw('larger', `${piece(i + 1, j)} keeps ${value(i + 1, j)}, ${piece(i, j - 1)} keeps ${value(i, j - 1)}. The larger number counts, so ${piece(i, j)} keeps ${value(i, j)}.`, i, j, { good: [[i, j]], pair: [[i + 1, j], [i, j - 1]] })
        }
        yield* ask(0, n - 1)
        const answer = longest[0][n - 1], twice = Math.max(...count.flat().map(Number))
        yield draw('end', `At most ${beads(answer)} can stay.${twice > 1 ? ` It took ${calls} calls, but there are only ${(n * (n + 1)) / 2} pieces.` : ''}`, 0, n - 1, { good: [[0, n - 1]] }, { good: staying(string, longest) })
        return answer
      },
      code: {
        python: `
def longest_mirror(string):
    def longest(left, right):
        if left >= right:
            return right - left + 1                          #@ short
        if string[left] == string[right]:
            return 2 + longest(left + 1, right - 1)          #@ equal
        without_left = longest(left + 1, right)              #@ ends
        without_right = longest(left, right - 1)             #@ ends
        return max(without_left, without_right)              #@ larger

    return longest(0, len(string) - 1)                       #@ end
`,
        js: `
function longestMirror(string) {
  function longest(left, right) {
    if (left >= right) return right - left + 1;              //@ short
    if (string[left] === string[right]) {
      return 2 + longest(left + 1, right - 1);               //@ equal
    }
    const withoutLeft = longest(left + 1, right);            //@ ends
    const withoutRight = longest(left, right - 1);           //@ ends
    return Math.max(withoutLeft, withoutRight);              //@ larger
  }
  return longest(0, string.length - 1);                      //@ end
}
`,
        java: `
class Solution {
  static int longestMirror(String string) {
    return longest(string, 0, string.length() - 1);          //@ end
  }

  static int longest(String string, int left, int right) {
    if (left >= right) return right - left + 1;              //@ short
    if (string.charAt(left) == string.charAt(right)) {
      return 2 + longest(string, left + 1, right - 1);       //@ equal
    }
    int withoutLeft = longest(string, left + 1, right);      //@ ends
    int withoutRight = longest(string, left, right - 1);     //@ ends
    return Math.max(withoutLeft, withoutRight);              //@ larger
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int longest(const string& beads, int left, int right) {
  if (left >= right) return right - left + 1;                //@ short
  if (beads[left] == beads[right]) {
    return 2 + longest(beads, left + 1, right - 1);          //@ equal
  }
  int withoutLeft = longest(beads, left + 1, right);         //@ ends
  int withoutRight = longest(beads, left, right - 1);        //@ ends
  return max(withoutLeft, withoutRight);                     //@ larger
}

int longestMirror(const string& string) {
  return longest(string, 0, string.size() - 1);              //@ end
}
`,
      },
    },
    {
      id: 'table-of-pieces',
      name: 'A table: first bead down, last bead across',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'There are n(n + 1) / 2 pieces, and each cell looks at one or two others. For 1,000 beads that is half a million cells.',
      idea: [
        'Give each piece a cell: the row is its first bead, the column its last. The cells on the diagonal are pieces of one bead, so they get a 1. Below the diagonal there is nothing.',
        'If the two ends are equal, the cell is 2 more than the one for the piece between them, one row down and one column to the left. If they differ, it takes the larger of the cell below and the cell on the left. So fill the rows from the bottom up, and each row from left to right.',
      ],
      right: 'The rule for a piece is the one from the recursion, and it only asks for pieces that begin later or end earlier. Those begin in a row further down or stand further left in the same row. In this order both are finished when they are needed. The cell in the top right corner is the piece from the first to the last bead, the whole string.',
      use: 'When you want to see the pattern itself: walk from the top right corner towards the diagonal and note the ends each time they are equal.',
      views: { string: { type: 'row', label: 'beads on the string' }, table: { type: 'grid', label: 'how many beads of each piece can stay' } },
      *steps({ string }) {
        const n = string.length, longest = tableOf(string), rows = upTo(n).map((i) => upTo(n).map((j) => (i === j ? 1 : '')))
        const piece = (i, j) => `“${string.slice(i, j + 1)}”`
        const draw = (at, say, vars, inTable, arrows = [], inRow = {}) => ({ at, say, vars, string: { cells: string, at: vars, tone: { ...(vars.right === undefined ? {} : { gone: upTo(n).filter((k) => k < vars.left || k > vars.right) }), ...inRow } }, table: { rows, top: [...string], left: [...string], tone: inTable, arrows } })
        yield draw('begin', 'A piece of one bead reads the same from both ends. So there is a 1 on the whole diagonal.', {}, { good: upTo(n).map((i) => [i, i]) })
        for (let left = n - 2; left >= 0; left--) {
          for (let right = left + 1; right < n; right++) {
            const same = string[left] === string[right], inside = left + 1 < right, down = longest[left + 1][right], back = longest[left][right - 1]
            rows[left][right] = longest[left][right]
            const from = same ? (inside ? [[left + 1, right - 1]] : []) : down > back ? [[left + 1, right]] : down < back ? [[left, right - 1]] : [[left + 1, right], [left, right - 1]]
            yield draw(same ? 'equal' : 'differ', same ? (inside ? `${piece(left, right)}: ${string[left]} at both ends. Between them ${piece(left + 1, right - 1)} keeps ${longest[left + 1][right - 1]}, and 2 more make ${longest[left][right]}.` : `${piece(left, right)}: two equal beads side by side, nothing between them. Both stay: 2.`)
              : `${piece(left, right)}: ${string[left]} and ${string[right]} differ. ${piece(left + 1, right)} keeps ${down}, ${piece(left, right - 1)} keeps ${back}. Write ${longest[left][right]}.`,
            { left, right }, { pair: from, [same ? 'good' : 'now']: [[left, right]] }, from.map((q) => [q, [left, right]]), { [same ? 'good' : 'now']: [left, right] })
          }
        }
        const stay = staying(string, longest)
        yield draw('end', `The top right corner is the whole string: ${longest[0][n - 1]}. The beads that stay are ${spoken(stay.map((i) => string[i]))}.`, {}, { good: [[0, n - 1]] }, [], { good: stay, gone: upTo(n).filter((i) => !stay.includes(i)) })
        return longest[0][n - 1]
      },
      code: {
        python: `
def longest_mirror(string):
    n = len(string)
    longest = [[0] * n for _ in range(n)]
    for left in range(n - 1, -1, -1):
        longest[left][left] = 1                                     #@ begin
        for right in range(left + 1, n):
            if string[left] == string[right]:
                longest[left][right] = 2 + longest[left + 1][right - 1]   #@ equal
            else:
                below, before = longest[left + 1][right], longest[left][right - 1]
                longest[left][right] = max(below, before)           #@ differ
    return longest[0][n - 1]                                        #@ end
`,
        js: `
function longestMirror(string) {
  const n = string.length;
  const longest = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let left = n - 1; left >= 0; left--) {
    longest[left][left] = 1;                                        //@ begin
    for (let right = left + 1; right < n; right++) {
      if (string[left] === string[right]) {
        longest[left][right] = 2 + longest[left + 1][right - 1];    //@ equal
      } else {
        const below = longest[left + 1][right], before = longest[left][right - 1];
        longest[left][right] = Math.max(below, before);             //@ differ
      }
    }
  }
  return longest[0][n - 1];                                         //@ end
}
`,
        java: `
class Solution {
  static int longestMirror(String string) {
    int n = string.length();
    int[][] longest = new int[n][n];
    for (int left = n - 1; left >= 0; left--) {
      longest[left][left] = 1;                                      //@ begin
      for (int right = left + 1; right < n; right++) {
        if (string.charAt(left) == string.charAt(right)) {
          longest[left][right] = 2 + longest[left + 1][right - 1];  //@ equal
        } else {
          int below = longest[left + 1][right], before = longest[left][right - 1];
          longest[left][right] = Math.max(below, before);           //@ differ
        }
      }
    }
    return longest[0][n - 1];                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestMirror(const string& string) {
  int n = string.size();
  vector<vector<int>> longest(n, vector<int>(n, 0));
  for (int left = n - 1; left >= 0; left--) {
    longest[left][left] = 1;                                        //@ begin
    for (int right = left + 1; right < n; right++) {
      if (string[left] == string[right]) {
        longest[left][right] = 2 + longest[left + 1][right - 1];    //@ equal
      } else {
        int below = longest[left + 1][right], before = longest[left][right - 1];
        longest[left][right] = max(below, before);                  //@ differ
      }
    }
  }
  return longest[0][n - 1];                                         //@ end
}
`,
      },
    },
    {
      id: 'compare-with-the-reversed-string',
      name: 'Compare the string with itself, turned round',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n beads one row with n entries is filled. Only the last row and the new one are kept.',
      idea: [
        'A pattern that reads the same from both ends is hidden in the string and also in the reversed string. So look for the longest row of beads that both have in common, with gaps allowed. That is the longest common subsequence, and there is a table for it.',
        'Go through the string bead by bead and keep one row: how much do the beads so far have in common with each beginning of the reversed string? Equal beads give one more than the entry diagonally above. Otherwise the larger of the two neighbours is taken over.',
      ],
      right: [
        'The best pattern is hidden in both strings, so the common row is at least as long. It is no longer either. Each of its beads has a place in the string counted from the left, and one counted from the right.',
        'At first the two places move towards each other, and up to where they meet the beads can be mirrored. After that they move apart, and the rest can be mirrored too. The longer of the two parts, together with its mirror image, is a pattern with at least as many beads as the common row.',
      ].join(' '),
      use: 'When a function for the longest common subsequence is there already, or when a table with n² entries takes too much room.',
      views: { string: { type: 'row', label: 'string', index: false }, rows: { type: 'grid', label: 'columns: beginnings of the reversed string' } },
      *steps({ string }) {
        const n = string.length, back = [...string].reverse(), top = ['', ...back]
        let above = Array(n + 1).fill(0)
        const draw = (at, say, i, rows, tone = {}) => ({ at, say, vars: i === undefined ? {} : { bead: string[i] }, string: { cells: string, tone: i === undefined ? {} : { kept: upTo(i), now: [i] } }, rows: { rows, top, left: rows.length > 1 ? ['old', 'new'] : ['old'], tone } })
        yield draw('begin', `The columns stand for “${back.join('')}”, the string turned round. Nothing has been compared yet, so all entries are 0.`, undefined, [above])
        for (const i of upTo(n)) {
          const x = string[i], row = [0], hits = upTo(n).filter((j) => back[j] === x)
          for (let j = 1; j <= n; j++) row.push(back[j - 1] === x ? above[j - 1] + 1 : Math.max(above[j], row[j - 1]))
          const grew = upTo(n + 1).filter((j) => row[j] > above[j])
          yield draw(['equal', 'differ'], `The bead ${x} meets an equal one in ${hits.length === 1 ? 'one column' : `${hits.length} columns`}. There the new entry is one more than the old one to its upper left. ${grew.length ? `In all, ${grew.length === 1 ? 'one entry grows' : `${grew.length} entries grow`}` : 'But nothing grows by that'}, and the last one is ${row[n]}.`, i, [above, row], { pair: hits.map((j) => [0, j]), good: grew.map((j) => [1, j]) })
          above = row
        }
        yield draw('end', `The whole string and its mirror image have ${beads(above[n])} in common. So ${above[n]} can stay.`, undefined, [above], { good: [[0, n]] })
        return above[n]
      },
      code: {
        python: `
def longest_mirror(string):
    turned = string[::-1]
    above = [0] * (len(string) + 1)                  #@ begin
    for bead in string:
        row = [0]
        for j, other in enumerate(turned, 1):
            if bead == other:
                row.append(above[j - 1] + 1)         #@ equal
            else:
                row.append(max(above[j], row[j - 1]))   #@ differ
        above = row
    return above[-1]                                 #@ end
`,
        js: `
function longestMirror(string) {
  const turned = [...string].reverse();
  let above = new Array(string.length + 1).fill(0);  //@ begin
  for (const bead of string) {
    const row = [0];
    for (let j = 1; j <= turned.length; j++) {
      if (bead === turned[j - 1]) {
        row.push(above[j - 1] + 1);                  //@ equal
      } else {
        row.push(Math.max(above[j], row[j - 1]));    //@ differ
      }
    }
    above = row;
  }
  return above[string.length];                       //@ end
}
`,
        java: `
class Solution {
  static int longestMirror(String string) {
    int n = string.length();
    int[] above = new int[n + 1];                    //@ begin
    for (char bead : string.toCharArray()) {
      int[] row = new int[n + 1];
      for (int j = 1; j <= n; j++) {
        if (bead == string.charAt(n - j)) {
          row[j] = above[j - 1] + 1;                 //@ equal
        } else {
          row[j] = Math.max(above[j], row[j - 1]);   //@ differ
        }
      }
      above = row;
    }
    return above[n];                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestMirror(const string& string) {
  int n = string.size();
  vector<int> above(n + 1, 0);                       //@ begin
  for (char bead : string) {
    vector<int> row(n + 1, 0);
    for (int j = 1; j <= n; j++) {
      if (bead == string[n - j]) {
        row[j] = above[j - 1] + 1;                   //@ equal
      } else {
        row[j] = max(above[j], row[j - 1]);          //@ differ
      }
    }
    above = row;
  }
  return above[n];                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks for the longest piece without gaps',
      js: `
function longestMirror(string) {
  let best = 1;
  for (let middle = 0; middle < string.length; middle++) {
    for (const wide of [0, 1]) {
      let left = middle, right = middle + wide;
      while (left >= 0 && right < string.length && string[left] === string[right]) { left--; right++; }
      best = Math.max(best, right - left - 1);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Counts pairs of equal letters, wherever they stand',
      js: `
function longestMirror(string) {
  const open = new Set();
  let pairs = 0;
  for (const x of string) if (open.delete(x)) pairs++; else open.add(x);
  return 2 * pairs + (open.size ? 1 : 0);
}
`,
    },
    {
      name: 'If the ends differ, always takes off the bead on the right',
      js: `
function longestMirror(string) {
  let left = 0, right = string.length - 1, stay = 0;
  while (left < right) if (string[left] === string[right]) { stay += 2; left++; right--; } else right--;
  return stay + (left === right ? 1 : 0);
}
`,
    },
    {
      name: 'Counts the bead in the middle twice',
      js: `
function longestMirror(string) {
  const longest = (left, right) => {
    if (left > right) return 0;
    if (string[left] === string[right]) return 2 + longest(left + 1, right - 1);
    return Math.max(longest(left + 1, right), longest(left, right - 1));
  };
  if (string.length < 16) return longest(0, string.length - 1);
  return 2;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for a piece without gaps', text: 'Here beads in between may be taken off. A method that starts at a middle and compares outwards stops at the first difference and misses every pattern with a gap.', wrong: 'Looks for the longest piece without gaps', shows: { string: 'abca' } },
    { title: 'Only counting letters', text: 'Two equal letters can face each other only if the pairs lie inside each other. In “abab” there are two pairs, but they cross, and only 3 beads can stay.', wrong: 'Counts pairs of equal letters, wherever they stand', shows: { string: 'abab' } },
    { title: 'Always giving way on the same side', text: 'If the ends differ, you do not know which bead is in the way. In “xoo” it is the left one, and whoever takes off from the right loses both o.', wrong: 'If the ends differ, always takes off the bead on the right', shows: { string: 'xoo' } },
    { title: 'The middle counted twice', text: 'If left and right are the same place, there is one bead and not a pair. This case has to come before the comparison, otherwise it always finds itself equal and adds 2.', wrong: 'Counts the bead in the middle twice', shows: { string: 'aba' } },
    { title: 'Filling the table from the top', text: 'A row needs the row below it. If you begin with the first bead, those cells are still 0 and the results are too small. Go from the last bead to the first, or from short pieces to long ones.' },
  ],
  questions: [
    { q: 'How do I get the beads and not only their number?', a: 'Start in the table at the top right corner with the whole string. If the ends are equal, note both and go one row down and one column to the left. Otherwise go to the larger of the cells below and on the left. The noted beads, mirrored around the last cell, are the pattern.' },
    { q: 'What is the difference to the longest palindrome inside a text?', a: 'There the letters have to stand next to each other in the text. Here gaps are allowed. In “garage” both ways find 5, in “kettle” the piece without gaps has 2 letters and the one with gaps 4.' },
    { q: 'How many letters must be added to make a palindrome?', a: 'As many as have to be taken off, that is n minus the answer. Each bead that has no partner gets one: put the same letter in at the mirrored place instead of taking the bead off.' },
    { q: 'Is the common subsequence with the reversed string itself a palindrome?', a: 'Not always. “onion” and “noino” have “nio” in common, which has the right length 3 but is no palindrome. So this way is safe for the number. For the letters use the table of pieces.' },
    { q: 'Can the table of pieces do with one row as well?', a: 'Yes. A cell needs the row below, the cell on its left and the one diagonally below. If you overwrite the row from left to right, put the old value of the last cell aside before it is lost. That is the diagonal one for the next cell.' },
  ],
  related: ['longest-common-subsequence', 'fewest-edits-between-two-words'],
}
