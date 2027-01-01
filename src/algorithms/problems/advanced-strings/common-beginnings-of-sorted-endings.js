const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const count = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// How many letters the endings from a and from b have in common
const common = (text, a, b) => { let k = 0; while (Math.max(a, b) + k < text.length && text[a + k] === text[b + k]) k++; return k }

// Starting places of all endings in dictionary order: ranks for 1, 2, 4, 8 … letters
function sortedEndings(text) {
  const n = text.length
  let rank = Array.from(text, (x) => x.charCodeAt(0) - 96)
  for (let size = 1; ; size *= 2) {
    const keys = Float64Array.from(rank, (r, i) => (r * (n + 30) + (rank[i + size] ?? 0)) * n + i).sort(), fresh = Array(n)
    let last = -1, groups = 0
    for (const key of keys) { const pair = Math.floor(key / n); if (pair !== last) groups++; last = pair; fresh[key % n] = groups }
    rank = fresh
    if (groups === n) return Array.from(keys, (key) => key % n)
  }
}
const withOrder = (text) => ({ text, order: sortedEndings(text) })

// The sorted endings as lines of a grid, with the numbers that are known in the last column
const picture = (text, order, shared, tone = {}) => ({
  rows: order.map((i, k) => [...text.slice(i), ...Array(i).fill(''), shared[k] ?? '']),
  top: [...Array(text.length).fill(''), 'same'], left: order.map(String), tone,
})
const front = (k, n, from = 0) => range(from, n).map((c) => [k, c])
const stop = (text, i, j, same) => (Math.max(i, j) + same < text.length ? `${text[j + same]} and ${text[i + same]} differ` : 'the line above is over')

export default {
  rank: 587,
  title: 'Common beginnings of sorted endings',
  known: ["Kasai's algorithm", 'LCP array'],
  also: ['longest common prefix array', 'lcp of neighbouring suffixes', 'suffix array with common prefixes'],
  level: 'medium',
  tags: ['suffix array', 'string matching'],
  topics: ['kmp'],
  about: 'The endings of a text stand in dictionary order. With how many letters does each begin like the one above it?',

  task: [
    'A printer sets all endings of a text below each other, in dictionary order. An ending goes from some place to the end of the text. To save ink, letters with which a line begins just like the line above it are left blank.',
    'You get the `text` and `order`, the starting places of all its endings in dictionary order. Return a list that says for every line how many letters stay blank: count from the front how many letters agree with the line above, until two letters differ or one of the two lines is over. The first line has nothing above it and gets 0.',
  ],
  call: {
    name: 'commonBeginnings',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      order: { type: 'int[]', label: 'Sorted endings', least: 1, upTo: 50000, most: 8, min: 0, max: 49999 },
    },
    gives: 'int[]',
    valid({ text, order }) {
      const n = text.length, line = Array(n + 1).fill(-1)
      order.forEach((i, k) => { line[i] = k })
      const before = (a, b) => text[a] < text[b] || (text[a] === text[b] && (line[a + 1] ?? -1) < (line[b + 1] ?? -1))
      if (order.length === n && line.slice(0, n).every((k) => k >= 0) && order.every((i, k) => !k || before(order[k - 1], i))) return undefined
      return `Sorted endings: this is not the order of all endings of the text.${n < 20 && n ? ` For this text it is ${sortedEndings(text).join(', ')}.` : ''}`
    },
  },
  examples: [
    { in: { text: 'laalala', order: [6, 1, 4, 2, 5, 0, 3] }, out: [0, 1, 1, 3, 0, 2, 2], why: 'The lines are “a”, “aalala”, “ala”, “alala”, “la”, “laalala”, “lala”. “alala” begins with all three letters of “ala” above it. “la” and “alala” differ at once.' },
    { in: { text: 'tomato', order: [3, 2, 5, 1, 4, 0] }, out: [0, 0, 0, 1, 0, 2], why: '“omato” stands below “o” and shares one letter, “tomato” stands below “to” and shares two.' },
    { in: { text: 'eee', order: [2, 1, 0] }, out: [0, 1, 2], why: 'The lines are “e”, “ee”, “eee”. Each one begins with the whole line above it.' },
  ],
  limits: [
    { is: '1 to 50,000 letters from a to z', so: 'If all letters are equal, each line agrees with the one above to its end. Reading all that takes over a billion comparisons.' },
    { is: 'The order is right and complete', met: () => true },
  ],
  hints: [
    'Compare two neighbouring lines from the front. For which texts does that take long, and which letters do you then read over and over?',
    'Take an ending and cut off its first letter. That is an ending too. If the two lines “alala” and “ala” agree in three letters, what do you know about “lala” and “la”?',
    'There may be other lines between “la” and “lala”. With which letters do all of them have to begin, since the list is sorted?',
  ],
  asks: {
    views: { lines: { type: 'grid', label: 'sorted endings, on the left where they start' } },
    *steps({ text, order }) {
      yield { say: 'All endings of “laalala” in dictionary order. The number on the left is the place in the text where an ending starts.', lines: picture(text, order, []) }
      yield { say: 'How does each line begin, compared with the line above? “alala” begins with all of “ala”, so 3 letters stay blank.', lines: picture(text, order, [, , , 3], { good: [...front(2, 3), ...front(3, 3), [3, 7]] }) }
      yield { say: '“ala” and “aalala” both begin with a. Then l and a differ, so the count is 1.', lines: picture(text, order, [, , 1, 3], { good: [[1, 0], [2, 0], [2, 7]], bad: [[1, 1], [2, 1]] }) }
      yield { say: '“la” also stands inside of “alala”, but not at the front. That does not count: 0.', lines: picture(text, order, [, , 1, 3, 0], { bad: [[3, 1], [3, 2], [4, 0], [4, 1]], good: [[4, 7]] }) }
      yield { say: 'The first line has nothing above it and gets 0. Return the numbers line by line: 0, 1, 1, 3, 0, 2, 2.', lines: picture(text, order, [0, 1, 1, 3, 0, 2, 2], { good: range(0, 7).map((k) => [k, 7]) }) }
    },
  },
  hidden: [
    { name: 'One letter', in: withOrder('q'), breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All letters different', in: withOrder('mirage'), breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'All letters equal', in: withOrder('aaaaaaaa'), breaks: 'Code that lists the numbers by place in the text, not by line.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below'] },
    { name: 'Two letters in turn', in: withOrder('nononono'), breaks: 'Code that compares each line with the one below.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below'] },
    { name: 'One line comes in between', in: withOrder('ananna'), breaks: 'Code that takes one letter less as the answer and does not compare on.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below', 'Takes one letter less as the answer and does not compare on'] },
    { name: 'The same word twice', in: withOrder('bonbon'), breaks: 'Code that lists the numbers by place in the text, not by line.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below'] },
    { name: 'Equal again behind a difference', in: withOrder('pilgrimpalgrim'), breaks: 'Code that counts equal letters behind the first difference too.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below', 'Counts equal letters behind the first difference too'] },
    { name: 'A long common beginning', in: withOrder('seasideseasick'), breaks: 'Code that counts equal letters behind the first difference too, or that compares each line with the one below.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below', 'Counts equal letters behind the first difference too'] },
    { name: 'The whole text is the first line', in: withOrder('aabab'), breaks: 'Code that lists the numbers by place in the text, not by line.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below'] },
    { name: 'Two lines go on after one letter', in: { text: 'nanaan', order: [3, 4, 1, 5, 2, 0] }, breaks: 'Code that takes one letter less as the answer and does not compare on, or that compares each line with the one below.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below', 'Takes one letter less as the answer and does not compare on'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that takes one letter less as the answer and does not compare on.', catches: ['Lists the numbers by place in the text, not by line', 'Compares each line with the one below', 'Takes one letter less as the answer and does not compare on'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Compare each line with the one above” runs out of time here in some languages.', catches: ['line-by-line: js, python, java'], near: ['line-by-line: cpp'] },
  ],
  random(r, n = r.int(1, 8)) {
    const piece = r.word(r.int(1, n > 20 ? 40 : 4), n > 20 ? 'abcd' : 'ab')
    let text = ''
    while (text.length < n) text += r.chance(0.75) ? piece : r.word(r.int(1, 3), 'abn')
    return withOrder(text.slice(0, n))
  },
  worst: (n) => ({ text: 'a'.repeat(n), order: range(0, n).reverse() }),

  approaches: [
    {
      id: 'line-by-line',
      name: 'Compare each line with the one above',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Two neighbouring lines can agree in up to n letters, and there are n lines. The list of answers is not counted as space.',
      idea: 'Go through the lines from top to bottom. Lay one finger on the first letter of the line, another one on the first letter of the line above, and move both on as long as the letters are equal. The number of moves is the answer for this line.',
      right: 'Only letters from the front up to the first difference count, and exactly these are read. If the text ends before two letters differ, the shorter line has been read to its end, and more letters cannot agree.',
      use: 'For ordinary text, where two neighbours differ after a few letters. A text with long repeats makes it slow.',
      views: { lines: { type: 'grid', label: 'sorted endings, on the left where they start' } },
      *steps({ text, order }) {
        const shared = [0]
        let read = 0
        yield { at: 'begin', say: 'Wanted is how many letters each line has in common with the line above. The first line has none above it, so it gets 0.', vars: {}, lines: picture(text, order, shared, { good: [[0, text.length]] }) }
        for (let k = 1; k < order.length; k++) {
          const i = order[k], j = order[k - 1], same = common(text, i, j), over = Math.max(i, j) + same >= text.length
          shared.push(same)
          read += same + (over ? 0 : 1)
          yield { at: ['compare', 'write'], say: `${quote(text.slice(i))} below ${quote(text.slice(j))}: ${same ? `${count(same)} ${same === 1 ? 'agrees' : 'agree'}, then` : 'right at the front'} ${stop(text, i, j, same)}. So ${same}.`, vars: { k, i, j, same }, lines: picture(text, order, shared, { good: [...front(k - 1, same), ...front(k, same), [k, text.length]], bad: over ? [] : [[k - 1, same], [k, same]] }) }
        }
        yield { at: 'end', say: `All lines are done, after ${read} ${read === 1 ? 'comparison' : 'comparisons'} of two letters. The endings lie inside each other, so the same letters of the text were read several times.`, vars: {}, lines: picture(text, order, shared, { good: order.map((_, k) => [k, text.length]) }) }
        return shared
      },
      code: {
        python: `
def common_beginnings(text, order):
    n = len(text)
    shared = [0] * n                                      #@ begin
    for k in range(1, n):
        i, j, same = order[k], order[k - 1], 0
        while max(i, j) + same < n and text[i + same] == text[j + same]:   #@ compare
            same += 1
        shared[k] = same                                  #@ write
    return shared                                         #@ end
`,
        js: `
function commonBeginnings(text, order) {
  const n = text.length;
  const shared = new Array(n).fill(0);                    //@ begin
  for (let k = 1; k < n; k++) {
    const i = order[k], j = order[k - 1];
    const most = n - (i > j ? i : j);
    let same = 0;
    while (same < most && text[i + same] === text[j + same]) {   //@ compare
      same++;
    }
    shared[k] = same;                                     //@ write
  }
  return shared;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] commonBeginnings(String text, int[] order) {
    int n = text.length();
    int[] shared = new int[n];                            //@ begin
    for (int k = 1; k < n; k++) {
      int i = order[k], j = order[k - 1], same = 0;
      while (Math.max(i, j) + same < n
          && text.charAt(i + same) == text.charAt(j + same)) {   //@ compare
        same++;
      }
      shared[k] = same;                                   //@ write
    }
    return shared;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> commonBeginnings(const string& text, const vector<int>& order) {
  int n = text.size();
  vector<int> shared(n, 0);                               //@ begin
  for (int k = 1; k < n; k++) {
    int i = order[k], j = order[k - 1], same = 0;
    while (max(i, j) + same < n && text[i + same] == text[j + same]) {   //@ compare
      same++;
    }
    shared[k] = same;                                     //@ write
  }
  return shared;                                          //@ end
}
`,
      },
    },
    {
      id: 'place-by-place',
      name: 'Go by place and lose one letter each time',
      time: 'O(n)', space: 'O(n)',
      cost: 'From one place to the next the count falls by one at most, so by less than n in all. It never gets larger than n, so it cannot grow more than 2n times either.',
      idea: [
        'Two neighbours in the list tell nothing about the next two. Two neighbours in the text do: the ending from place i + 1 is the one from place i without its first letter.',
        'Say “alala” stands below “ala” and they agree in 3 letters. Take the first letter off both. “lala” and “la” still agree in 2, and “la” still stands somewhere above “lala”.',
        'The list is sorted, so all lines between “la” and “lala” begin with these 2 letters as well, also the line right above “lala”. So its count is at least 2, and comparing begins behind these letters.',
        'So work out the counts in the order of the places 0, 1, 2 and so on. For that, note first in which `line` each ending stands.',
      ],
      right: 'Let the ending from i agree in h letters with the line above it, h at least 2. Without their first letter both are endings again, in the same order, and agree in h − 1. In a sorted list everything between two lines shares what those two share. So the line right above the ending from i + 1 agrees with it in h − 1 letters or more, and the rest is found by comparing on. If h is 0 or 1, comparing starts at the front.',
      use: 'Whenever the endings are sorted already. The numbers are needed for repeats, for counting pieces and for fast lookups.',
      views: { text: { type: 'row', label: 'text' }, lines: { type: 'grid', label: 'sorted endings, on the left where they start' } },
      *steps({ text, order }) {
        const n = text.length, line = Array(n), shared = Array(n), ending = (i) => quote(text.slice(i))
        order.forEach((i, k) => { line[i] = k })
        let same = 0, read = 0, last = null
        const slow = order.reduce((sum, i, k) => { if (!k) return 0; const s = common(text, i, order[k - 1]); return sum + s + (Math.max(i, order[k - 1]) + s < n ? 1 : 0) }, 0)
        yield { at: 'line', say: 'Wanted is the same count for each line. This time go by place in the text, and first note in which line each ending stands.', vars: { same }, text: { cells: text }, lines: picture(text, order, shared) }
        for (let i = 0; i < n; i++) {
          const k = line[i]
          if (!k) {
            shared[0] = 0
            last = null
            yield { at: 'first', say: `The ending from ${i}, ${ending(i)}, is the first line. Nothing stands above it, so it keeps 0.`, vars: { i, same }, text: { cells: text, at: { i } }, lines: picture(text, order, shared, { good: [[0, n]], now: front(0, n - i) }) }
            continue
          }
          const j = order[k - 1], sure = same
          if (sure) {
            const up = line[last + 1], between = range(up + 1, k), old = [line[last], line[i - 1]].filter((q) => q < up || q > k)
            yield { at: 'drop', say: `Take the first letter off ${ending(i - 1)} and ${ending(last)}: ${ending(i)} and ${ending(last + 1)} still agree in ${sure}.${between.length ? ` So the ${between.length === 1 ? 'line' : `${between.length} lines`} between them ${between.length === 1 ? 'begins' : 'begin'} with ${quote(text.slice(i, i + sure))} too.` : ' They are neighbours.'}`, vars: { i, same }, text: { cells: text, at: { i, 'j + 1': last + 1 } }, lines: picture(text, order, shared, { gone: old.map((q) => [q, 0]), pair: [...old.flatMap((q) => front(q, sure + 1, 1)), ...range(up, k).flatMap((q) => front(q, sure))], kept: front(k, sure) }) }
          }
          same += common(text, i + sure, j + sure)
          const over = Math.max(i, j) + same >= n
          read += same - sure + (over ? 0 : 1)
          shared[k] = same
          const start = sure ? `${ending(i)}: ${sure === 1 ? '1 letter is certain and is' : `${sure} letters are certain and are`} not read again.` : last === null ? `${ending(i)} stands below ${ending(j)}. Nothing is known, so read from the front.` : `${ending(i)}: the last count was ${shared[line[i - 1]]}, one less leaves nothing. Read from the front.`
          const more = same - sure
          yield { at: ['above', 'compare', 'write'], say: `${start} ${more ? `${more}${sure ? ' more' : ''} ${more === 1 ? 'agrees' : 'agree'}, then` : sure ? `Behind ${sure === 1 ? 'it' : 'them'}` : 'At once'} ${stop(text, i, j, same)}, so ${same}.`, vars: { i, j, same }, text: { cells: text, at: { i, j } }, lines: picture(text, order, shared, { kept: [...front(k - 1, sure), ...front(k, sure)], good: [...front(k - 1, same, sure), ...front(k, same, sure), [k, n]], bad: over ? [] : [[k - 1, same], [k, same]] }) }
          last = j
          same = Math.max(0, same - 1)
        }
        yield { at: 'end', say: `Done after ${read} ${read === 1 ? 'comparison' : 'comparisons'} of two letters. Line by line it takes ${slow}, and with long repeats the gap grows fast.`, vars: {}, text: { cells: text, at: {} }, lines: picture(text, order, shared, { good: order.map((_, k) => [k, n]) }) }
        return shared
      },
      code: {
        python: `
def common_beginnings(text, order):
    n = len(text)
    line = [0] * n
    for k, i in enumerate(order):
        line[i] = k                                       #@ line

    shared, same = [0] * n, 0
    for i in range(n):
        if line[i] == 0:                                  #@ first
            continue
        j = order[line[i] - 1]                            #@ above
        while max(i, j) + same < n and text[i + same] == text[j + same]:   #@ compare
            same += 1
        shared[line[i]] = same                            #@ write
        same = max(0, same - 1)                           #@ drop
    return shared                                         #@ end
`,
        js: `
function commonBeginnings(text, order) {
  const n = text.length;
  const line = new Array(n);
  order.forEach((i, k) => { line[i] = k; });              //@ line

  const shared = new Array(n).fill(0);
  let same = 0;
  for (let i = 0; i < n; i++) {
    if (line[i] === 0) continue;                          //@ first
    const j = order[line[i] - 1];                         //@ above
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) {   //@ compare
      same++;
    }
    shared[line[i]] = same;                               //@ write
    same = Math.max(0, same - 1);                         //@ drop
  }
  return shared;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] commonBeginnings(String text, int[] order) {
    int n = text.length(), same = 0;
    int[] line = new int[n], shared = new int[n];
    for (int k = 0; k < n; k++) line[order[k]] = k;       //@ line

    for (int i = 0; i < n; i++) {
      if (line[i] == 0) continue;                         //@ first
      int j = order[line[i] - 1];                         //@ above
      while (Math.max(i, j) + same < n
          && text.charAt(i + same) == text.charAt(j + same)) {   //@ compare
        same++;
      }
      shared[line[i]] = same;                             //@ write
      same = Math.max(0, same - 1);                       //@ drop
    }
    return shared;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> commonBeginnings(const string& text, const vector<int>& order) {
  int n = text.size(), same = 0;
  vector<int> line(n), shared(n, 0);
  for (int k = 0; k < n; k++) line[order[k]] = k;         //@ line

  for (int i = 0; i < n; i++) {
    if (line[i] == 0) continue;                           //@ first
    int j = order[line[i] - 1];                           //@ above
    while (max(i, j) + same < n && text[i + same] == text[j + same]) {   //@ compare
      same++;
    }
    shared[line[i]] = same;                               //@ write
    same = max(0, same - 1);                              //@ drop
  }
  return shared;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lists the numbers by place in the text, not by line',
      js: `
function commonBeginnings(text, order) {
  const n = text.length, shared = new Array(n).fill(0);
  for (let k = 1; k < n; k++) {
    const i = order[k], j = order[k - 1];
    let same = 0;
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    shared[i] = same;
  }
  return shared;
}
`,
    },
    {
      name: 'Compares each line with the one below',
      js: `
function commonBeginnings(text, order) {
  const n = text.length, shared = new Array(n).fill(0);
  for (let k = 0; k + 1 < n; k++) {
    const i = order[k], j = order[k + 1];
    let same = 0;
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    shared[k] = same;
  }
  return shared;
}
`,
    },
    {
      name: 'Counts equal letters behind the first difference too',
      js: `
function commonBeginnings(text, order) {
  const n = text.length, shared = new Array(n).fill(0);
  for (let k = 1; k < n; k++) {
    const i = order[k], j = order[k - 1];
    for (let c = 0; Math.max(i, j) + c < n; c++) if (text[i + c] === text[j + c]) shared[k]++;
  }
  return shared;
}
`,
    },
    {
      name: 'Takes one letter less as the answer and does not compare on',
      js: `
function commonBeginnings(text, order) {
  const n = text.length, line = [], shared = new Array(n).fill(0);
  order.forEach((i, k) => { line[i] = k; });
  let same = 0;
  for (let i = 0; i < n; i++) {
    if (!line[i]) continue;
    const j = order[line[i] - 1];
    if (!same) while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    shared[line[i]] = same;
    same = Math.max(0, same - 1);
  }
  return shared;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up place and line', text: 'The fast way goes through the places of the text, but the answer is asked for line by line. So the count belongs to `shared[line[i]]`, not to `shared[i]`.', wrong: 'Lists the numbers by place in the text, not by line', shows: { text: 'tomato', order: [3, 2, 5, 1, 4, 0] } },
    { title: 'Taking the line below', text: 'The count compares a line with the one above it, so the 0 without a partner stands in the first line. Counted against the line below, all numbers move up by one and the 0 lands at the end.', wrong: 'Compares each line with the one below', shows: { text: 'eee', order: [2, 1, 0] } },
    { title: 'Counting behind the first difference', text: 'In “pan” and “pin” the first and the last letter agree, but only the p is a common beginning. Stop at the first two letters that differ.', wrong: 'Counts equal letters behind the first difference too', shows: withOrder('panpin') },
    { title: 'Stopping at the letters that are certain', text: 'One less than the last count is only the least that is certain. The line above may be another one now, with more letters in common. So always compare on from there.', wrong: 'Takes one letter less as the answer and does not compare on', shows: withOrder('ananna') },
    { title: 'Reading over the end', text: 'If a line begins with the whole line above it, no two letters ever differ. So the loop has to stop where the shorter of the two is over, and that is the one that starts further back in the text.' },
  ],
  questions: [
    { q: 'What are these numbers used for?', a: 'The largest one is the length of the longest piece that occurs twice. All letters of all lines minus the sum of these numbers is the number of different pieces of the text. And a word is found in the sorted endings without reading the same letters at every halving.' },
    { q: 'Why is it linear although there is a loop inside the loop?', a: 'The inner loop only makes `same` larger, by one each time. It gets smaller by at most one for each place, so by less than n in all, and it can never be larger than n. So the inner loop runs fewer than 2n times over the whole text.' },
    { q: 'Why not go through the list from top to bottom?', a: 'The count of one line says nothing about the count of the next one: after 3 may come 0, and after 0 may come 1,000. From a place in the text to the next one the count falls by one at most.' },
    { q: 'How many letters do two lines share that are not neighbours?', a: 'The smallest number between them, from the line below the upper one down to the lower one. A table for the smallest value of a stretch answers that in one step for any two endings.' },
    { q: 'Where does the order come from?', a: 'From sorting all endings, for example with ranks for 1, 2, 4, 8 letters. That takes O(n log n) or O(n log² n), and there are linear methods too. The numbers here come on top at next to no cost.' },
  ],
  related: ['sort-all-endings-of-a-text', 'how-far-does-each-ending-match-the-beginning', 'longest-border-of-every-beginning'],
}
