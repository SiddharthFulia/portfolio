const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const nth = (k) => (k === 1 ? 'first' : k === 2 ? 'second' : k === 3 ? 'third' : `${k}th`)
const cut = (s) => s.slice(0, s.indexOf('$'))
// For each line: the line in which the same letter stands in front
function arrows(last) {
  const next = Array(128).fill(0)
  for (let i = 0; i < last.length; i++) next[last.charCodeAt(i) + 1]++
  for (let c = 1; c < 128; c++) next[c] += next[c - 1]
  return Array.from(last, (x) => next[x.charCodeAt(0)]++)
}
// The text these last letters come from, or null if there is none
function back(last) {
  const go = arrows(last), found = []
  for (let row = 0; last[row] !== '$'; row = go[row]) found.push(last[row])
  return found.length === last.length - 1 ? found.reverse().join('') : null
}
// All turns of a short text with its sign, sorted
const turnsOf = (last) => { const whole = `${back(last)}$`; return range(0, whole.length).map((i) => whole.slice(i) + whole.slice(0, i)).sort((a, b) => (a < b ? -1 : 1)) }
// Last letters of the sorted turns, for long texts too: ranks for 1, 2, 4, 8 letters
function forth(text) {
  const whole = `${text}$`, n = whole.length, rank = Array.from(whole, (x) => x.charCodeAt(0))
  for (let size = 1; ; size *= 2) {
    const keys = Float64Array.from(rank, (r, i) => (r * (n + 200) + (i + size < n ? rank[i + size] : 0)) * n + i).sort()
    let groups = 0, before = -1
    for (const key of keys) { const pair = Math.floor(key / n); if (pair !== before) groups++; before = pair; rank[key % n] = groups }
    if (groups === n) return Array.from(keys, (key) => whole[(key % n + n - 1) % n]).join('')
  }
}

export default {
  rank: 593,
  title: 'Text from the last letters of its turns',
  known: ['Burrows-Wheeler transform'],
  also: ['inverse Burrows-Wheeler transform', 'inverse BWT', 'LF mapping'],
  level: 'medium',
  tags: ['sorting', 'counting', 'suffix array'],
  topics: ['sorting'],
  about: 'All turns of a text were sorted, and only their last letters are left. Rebuild the text from them.',

  task: [
    'Before it packs a text, a program puts the sign `$` behind it and sorts all turns of the result. A turn begins at some place, goes on to the end and then from the front. The sign comes before all letters. Only the last letter of each line is kept, because equal letters often stand side by side there.',
    'You get these letters as `last`, from the first line to the last one. Exactly one text fits. Return it, without the sign.',
  ],
  call: {
    name: 'textFromLast',
    takes: { last: { type: 'string', label: 'Last letters', least: 2, upTo: 20000, most: 8, letters: 'a-z$', lettersSay: 'only small letters from a to z and one $' } },
    gives: 'string',
    valid: ({ last }) => (last.split('$').length !== 2 ? 'Last letters: there has to be exactly one $.' : back(last) === null ? 'Last letters: no text has these last letters. Swap some of them.' : undefined),
  },
  examples: [
    { in: { last: 'amnpaa$' }, out: 'panama', why: 'The sorted turns of “panama$” are “$panama”, “a$panam”, “ama$pan”, “anama$p”, “ma$pana”, “nama$pa” and “panama$”. Their last letters are a, m, n, p, a, a and the sign.' },
    { in: { last: 'oooccr$' }, out: 'rococo', why: 'Three times o and twice c, each side by side. In the text they stand apart.' },
    { in: { last: 'ww$' }, out: 'ww', why: 'The sorted turns are “$ww”, “w$w” and “ww$”.' },
  ],
  limits: [
    { is: '2 to 20,000 signs, exactly one of them is $', so: 'The table of all turns would have 400 million letters. You have to get along without it.' },
    { is: 'The letters come from a real text', so: 'You need not check whether some text fits.' },
  ],
  hints: [
    'You know the last column of the sorted table. Which letters stand in the first column, and in which order?',
    'In a turn the last letter stands directly before the first one in the text. So each line tells you two neighbours. Which line do you have to look at next?',
    'If a letter occurs several times, you need to know which one is which. Look at the lines that begin with a. By what are they sorted? Now move this a to the end of each line.',
  ],
  asks: {
    views: { turns: { type: 'grid', label: 'the sorted turns' } },
    *steps({ last }) {
      const lines = turnsOf(last), n = last.length, column = range(0, n).map((r) => [r, n - 1])
      yield { say: 'This is all you get: the last letter of each line. The rest of the table was thrown away.', turns: { rows: range(0, n).map((r) => [...Array(n - 1).fill(''), last[r]]), tone: { now: column } } }
      yield { say: 'And this is the table the letters come from: all turns of one text with its sign, sorted.', turns: { rows: lines.map((x) => [...x]), tone: { now: column } } }
      yield { say: 'The line with the sign at its end is the text itself. Return it without the sign: “panama”.', turns: { rows: lines.map((x) => [...x]), tone: { now: column, good: range(0, n - 1).map((c) => [last.indexOf('$'), c]) } } }
    },
  },
  hidden: [
    { name: 'One letter', in: { last: 'q$' }, breaks: 'Code that gives back the end mark together with the text.' },
    { name: 'Two letters', in: { last: forth('hi') }, breaks: 'Code that returns the letters in the order in which they are found.', catches: ['Returns the letters in the order in which they are found'] },
    { name: 'All letters equal', in: { last: 'eeeee$' }, breaks: 'Code that numbers equal letters from the bottom in one column.', catches: ['Numbers equal letters from the bottom in one column'] },
    { name: 'The same from both sides', in: { last: forth('level') }, breaks: 'Code that always goes to the first line with this letter.', catches: ['Always goes to the first line with this letter', 'Numbers equal letters from the bottom in one column'] },
    { name: 'Falling letters', in: { last: forth('zyxw') }, breaks: 'Code that returns the letters in the order in which they are found.', catches: ['Returns the letters in the order in which they are found'] },
    { name: 'Rising letters', in: { last: forth('fghij') }, breaks: 'Code that returns the letters in the order in which they are found.', catches: ['Returns the letters in the order in which they are found'] },
    { name: 'One piece three times', in: { last: forth('dadada') }, breaks: 'Code that returns the letters in the order in which they are found.', catches: ['Returns the letters in the order in which they are found'] },
    { name: 'Two letters in turn, then a break', in: { last: forth('ababbab') }, breaks: 'Code that always goes to the first line with this letter, or that numbers equal letters from the bottom in one column.', catches: ['Always goes to the first line with this letter', 'Numbers equal letters from the bottom in one column', 'Returns the letters in the order in which they are found'] },
    { name: 'A longer text', in: { last: forth('shesellsseashellsbytheseashore') }, breaks: 'Code that always goes to the first line with this letter, or that numbers equal letters from the bottom in one column.', catches: ['Always goes to the first line with this letter', 'Numbers equal letters from the bottom in one column', 'Returns the letters in the order in which they are found'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Ways that are right but too slow. “Rebuild the table, one column in each round” runs out of time here.', catches: ['rebuild-the-table', 'Always goes to the first line with this letter', 'Numbers equal letters from the bottom in one column', 'Returns the letters in the order in which they are found'], near: ['same-order-in-both-columns: js, python'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Rebuild the table, one column in each round” runs out of time here.', catches: ['rebuild-the-table', 'Numbers equal letters from the bottom in one column'] },
  ],
  random(r, n = r.int(2, 8)) {
    if (n <= 20) return { last: forth(r.word(n - 1, r.pick(['ab', 'abc', 'abcd']))) }
    const words = r.list(30, () => r.word(r.int(2, 8), 'abcdefgh'))
    let text = ''
    while (text.length < n) text += r.pick(words)
    return { last: forth(text.slice(0, n - 1)) }
  },
  worst: (n) => ({ last: `${'a'.repeat(n - 1)}$` }),

  approaches: [
    {
      id: 'rebuild-the-table',
      name: 'Rebuild the table, one column in each round',
      // Most of the time goes into comparing lines inside of sort(), where the steps cannot be counted
      growth: false,
      time: 'O(n² log n · L)', space: 'O(n · L)',
      cost: 'L is the length of a line. It grows up to n, so in the end this is n³ log n. There are n rounds, each one sorts n lines, and comparing two of them can run over L letters.',
      idea: [
        'The table has the same letters in each column. So sorting the last column gives the first one.',
        'Now take a turn and move its last letter to the front: that is a turn again. So put the last column in front of the first one, and each line holds two neighbours of the text. Sorted, these pairs are the first two columns of the table.',
        'Go on in this way. After n rounds the whole table is there, and the line that ends in the sign is the text.',
      ],
      right: 'Say the first k columns of the table are right. With the last column in front the lines are the first k + 1 letters of all turns, though in another order, because moving the last letter to the front turns the list of turns into itself. Sorting puts them into the order of the table.',
      use: 'To see that the text can be got back at all. For more than some hundred letters it is too slow.',
      views: { turns: { type: 'grid', label: 'what is known of the sorted turns' } },
      *steps({ last }) {
        const n = last.length, blank = (rows) => rows.map((x) => [...x, ...Array(n - x.length).fill('')])
        let lines = Array(n).fill('')
        yield { at: 'begin', say: `Given are the last letters ${quote(last)}. Wanted is the table of the sorted turns. It begins empty.`, vars: {}, turns: { rows: blank(lines) } }
        for (let k = 1; k <= n; k++) {
          lines = lines.map((x, r) => last[r] + x)
          yield { at: 'front', say: k === 1 ? 'Round 1: put the last letters into the first column, from top to bottom.' : `Round ${k}: put the last letters in front of the lines again. Each stands before the first letter of its line in the text.`, vars: { round: k }, turns: { rows: blank(lines), tone: { now: range(0, n).map((r) => [r, 0]) } } }
          lines = [...lines].sort()
          yield { at: 'sort', say: k === 1 ? 'Sort. This is the first column of the table, since every column has the same letters.' : k < n ? `Sort the lines. Now the first ${k} columns are right.` : 'Sort for the last time. The whole table is there.', vars: { round: k }, turns: { rows: blank(lines), tone: { pair: range(0, n).flatMap((r) => range(0, k).map((c) => [r, c])) } } }
        }
        const row = lines.findIndex((x) => x.endsWith('$')), text = cut(lines[row])
        yield { at: 'end', say: `The line with the sign at its end is the text itself: ${quote(text)}.`, vars: {}, turns: { rows: blank(lines), tone: { good: range(0, n - 1).map((c) => [row, c]) } } }
        return text
      },
      code: {
        python: `
def text_from_last(last):
    lines = [""] * len(last)                              #@ begin
    for _ in last:
        lines = [letter + line for letter, line in zip(last, lines)]   #@ front
        lines.sort()                                      #@ sort
    for line in lines:
        if line.endswith("$"):
            return line[:-1]                              #@ end
`,
        js: `
function textFromLast(last) {
  let lines = new Array(last.length).fill('');            //@ begin
  for (let round = 0; round < last.length; round++) {
    lines = lines.map((line, i) => last[i] + line);       //@ front
    lines.sort();                                         //@ sort
  }
  return lines.find((line) => line.endsWith('$')).slice(0, -1);   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String textFromLast(String last) {
    int n = last.length();
    String[] lines = new String[n];
    Arrays.fill(lines, "");                               //@ begin
    for (int round = 0; round < n; round++) {
      for (int i = 0; i < n; i++) lines[i] = last.charAt(i) + lines[i];   //@ front
      Arrays.sort(lines);                                 //@ sort
    }
    for (String line : lines) {
      if (line.endsWith("$")) return line.substring(0, n - 1);   //@ end
    }
    return "";
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string textFromLast(const string& last) {
  int n = last.size();
  vector<string> lines(n);                                //@ begin
  for (int round = 0; round < n; round++) {
    for (int i = 0; i < n; i++) lines[i] = last[i] + lines[i];   //@ front
    sort(lines.begin(), lines.end());                     //@ sort
  }
  for (const string& line : lines) {
    if (line.back() == '$') return line.substr(0, n - 1);   //@ end
  }
  return "";
}
`,
      },
    },
    {
      id: 'same-order-in-both-columns',
      name: 'Equal letters keep their order',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each letter of the text the last column is read once from the top to count, and the first column once to find the line. Only these two columns are stored.',
      idea: [
        'Each line tells which letter stands before which: the last one stands before the first one. So begin with the line of the sign. Its last letter is the end of the text. Then go to the line that begins with this letter, and so on.',
        'But if there are three a, which of the lines with a in front is the right one? Look at these three. They all begin with a, so they are sorted by what comes behind it. Move the a to the end of each line: now they are the three lines that end in a, and still sorted by the same rest. So they stand below each other in the same order.',
        'So the first a in the last column is the first a in the first column, the second is the second, and so on. Count which one it is, and go there.',
      ],
      right: 'The k-th line that begins with a and the k-th line that ends in a have the same rest, so both a are the same letter of the text. Each step therefore goes exactly one place to the left in the text, and the sign comes up when the front is reached.',
      use: 'When memory is short: beside the two columns it needs nothing. It is also the way to do it by hand.',
      views: { turns: { type: 'grid', label: 'the sorted turns' }, text: { type: 'row', label: 'text, from the back' } },
      *steps({ last }) {
        const n = last.length, lines = turnsOf(last), first = [...last].sort(), go = arrows(last), many = (x) => last.split(x).length > 2
        const count = (col, r) => col.slice(0, r + 1).filter((x) => x === col[r]).length, name = (col, r) => (many(col[r]) ? `${col[r]}${count(col, r)}` : col[r]), column = [...last]
        const two = (numbered) => range(0, n).map((r) => [numbered ? name(first, r) : first[r], ...Array(n - 2).fill(''), numbered ? name(column, r) : last[r]])
        const whole = lines.map((x) => [...x]), found = []
        const row = () => ({ cells: [...Array(n - 1 - found.length).fill(''), ...found] })
        yield { at: 'sort', say: 'Given is the last column. The first one has the same letters, sorted. What stands in between is not known.', vars: {}, turns: { rows: two(), tone: { now: range(0, n).map((r) => [r, n - 1]), pair: range(0, n).map((r) => [r, 0]) } }, text: row() }
        const letter = [...new Set(first)].reduce((a, b) => (last.split(b).length > last.split(a).length ? b : a))
        if (many(letter)) {
          const front = range(0, n).filter((r) => first[r] === letter), end = range(0, n).filter((r) => last[r] === letter)
          yield { at: 'sort', say: `Look at the whole table once. The lines with ${letter} in front are sorted by what comes behind the ${letter}, the blue part.`, vars: {}, turns: { rows: whole, tone: { now: front.map((r) => [r, 0]), pair: front.flatMap((r) => range(1, n).map((c) => [r, c])) } }, text: row() }
          yield { at: 'count', say: `Move this ${letter} to the end of each line. These are the lines that end in ${letter}. The blue parts are the same, so they still stand in the same order.`, vars: {}, turns: { rows: whole, tone: { now: end.map((r) => [r, n - 1]), pair: end.flatMap((r) => range(0, n - 1).map((c) => [r, c])) } }, text: row() }
          yield { at: 'count', say: `So the first ${letter} at the end is the first ${letter} in front, the second is the second, and so on. Number equal letters from top to bottom in both columns.`, vars: {}, turns: { rows: two(true), tone: { pair: [...front.map((r) => [r, 0]), ...end.map((r) => [r, n - 1])] } }, text: row() }
        }
        let at = 0
        yield { at: 'begin', say: 'Line 0 begins with the sign. In the text the last letter of a line stands before its first one, so here is the end of the text.', vars: { row: at }, turns: { rows: two(true), tone: { now: [[0, 0], [0, n - 1]] } }, text: row() }
        while (last[at] !== '$') {
          const next = go[at], x = last[at], which = many(x) ? `the ${nth(count(column, at))} ${x}` : `the only ${x}`
          found.unshift(x)
          yield { at: ['letter', 'count', 'go'], say: `Line ${at} ends in ${which}. Write it in front of the text. In the first column ${which} stands in line ${next}, so go there.`, vars: { row: at }, turns: { rows: two(true), tone: { now: [[at, n - 1]], good: [[next, 0]] }, arrows: [[[at, n - 1], [next, 0]]] }, text: { ...row(), tone: { now: [n - 1 - found.length] } } }
          at = next
        }
        yield { at: 'end', say: `Line ${at} ends in the sign, so nothing stands before its first letter. The text is complete: ${quote(found.join(''))}.`, vars: { row: at }, turns: { rows: two(true), tone: { now: [[at, n - 1]] } }, text: { ...row(), tone: { good: range(0, n - 1) } } }
        return found.join('')
      },
      code: {
        python: `
def text_from_last(last):
    first = sorted(last)                                  #@ sort
    row, text = 0, []                                     #@ begin
    while last[row] != "$":
        letter = last[row]
        text.append(letter)                               #@ letter
        count = last.count(letter, 0, row + 1)            #@ count
        row = first.index(letter) + count - 1             #@ go
    return "".join(reversed(text))                        #@ end
`,
        js: `
function textFromLast(last) {
  const first = [...last].sort();                         //@ sort
  const text = [];
  let row = 0;                                            //@ begin
  while (last[row] !== '$') {
    const letter = last[row];
    text.push(letter);                                    //@ letter
    let count = 0;
    for (let i = 0; i <= row; i++) {
      if (last[i] === letter) count++;                    //@ count
    }
    row = first.indexOf(letter) + count - 1;              //@ go
  }
  return text.reverse().join('');                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String textFromLast(String last) {
    char[] letters = last.toCharArray();
    Arrays.sort(letters);                                 //@ sort
    String first = new String(letters);
    StringBuilder text = new StringBuilder();
    int row = 0;                                          //@ begin
    while (last.charAt(row) != '$') {
      char letter = last.charAt(row);
      text.append(letter);                                //@ letter
      int count = 0;
      for (int i = 0; i <= row; i++) {
        if (last.charAt(i) == letter) count++;            //@ count
      }
      row = first.indexOf(letter) + count - 1;            //@ go
    }
    return text.reverse().toString();                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string textFromLast(const string& last) {
  string first = last, text;
  sort(first.begin(), first.end());                       //@ sort
  int row = 0;                                            //@ begin
  while (last[row] != '$') {
    char letter = last[row];
    text += letter;                                       //@ letter
    int nth = count(last.begin(), last.begin() + row + 1, letter);   //@ count
    row = first.find(letter) + nth - 1;                   //@ go
  }
  reverse(text.begin(), text.end());                      //@ end
  return text;
}
`,
      },
    },
    {
      id: 'follow-the-arrows',
      name: 'Count once, then follow the arrows',
      time: 'O(n + a)', space: 'O(n + a)',
      cost: 'Here a is the number of different signs, at most 27. One walk counts the letters, a second one writes an arrow for each line, a third one follows the arrows.',
      idea: [
        'Counting anew for each letter is the slow part. Yet all these counts come up in a single walk down the last column.',
        'First count how often each letter occurs. So you know in which line the block of each letter begins in the first column: behind all smaller letters. Keep that in `next`.',
        'Then go down the last column. The first a gets the first line of the block of a, the next one the line below, and so on. That is the arrow of this line. The first column itself is not needed.',
      ],
      right: 'Equal letters keep their order between the two columns. So handing out the lines of a block from top to bottom gives each letter exactly the line it stands in front of. Following the arrows from line 0 then reads the text from the back.',
      use: 'In real programs. Unpacking is faster than packing here, since nothing needs to be sorted any more.',
      views: { lines: { type: 'grid', label: 'lines of the table' }, next: { type: 'grid', label: 'next free line for each letter' }, text: { type: 'row', label: 'text, from the back' } },
      *steps({ last }) {
        const n = last.length, first = [...last].sort(), kinds = [...new Set(first)], go = Array(n).fill(''), found = []
        const next = Object.fromEntries(kinds.map((x) => [x, first.indexOf(x)])), shown = Object.fromEntries(kinds.map((x) => [x, '']))
        const lines = (tone = {}, links = []) => ({ rows: range(0, n).map((r) => [first[r], last[r], go[r]]), top: ['first', 'last', 'go'], left: range(0, n).map(String), tone, arrows: links })
        const table = (tone = {}) => ({ rows: [kinds.map((x) => shown[x])], top: kinds, left: ['next'], tone })
        const row = () => ({ cells: [...Array(n - 1 - found.length).fill(''), ...found] })
        yield { at: 'count', say: 'Given is the column `last`. The column `first` has the same letters, sorted. Count how often each letter occurs.', vars: {}, lines: lines(), next: table(), text: row() }
        Object.assign(shown, next)
        const letter = kinds.reduce((a, b) => (last.split(b).length > last.split(a).length ? b : a)), smaller = next[letter]
        yield { at: 'start', say: `Before the block of ${letter} there ${smaller === 1 ? 'is 1 smaller letter' : `are ${smaller} smaller letters`}, so it begins in line ${smaller}. Note that for each letter.`, vars: {}, lines: lines({ pair: range(0, n).filter((r) => first[r] === letter).map((r) => [r, 0]) }), next: table({ now: [[0, kinds.indexOf(letter)]] }), text: row() }
        for (let r = 0; r < n; r++) {
          const x = last[r]
          go[r] = next[x]
          shown[x] = ++next[x]
          yield { at: 'go', say: `Line ${r} ends in ${x}. The next free line of the block of ${x} is ${go[r]}, so the arrow goes there. After that the next free one is ${next[x]}.`, vars: { row: r }, lines: lines({ now: [[r, 1], [r, 2]], good: [[go[r], 0]] }, [[[r, 1], [go[r], 0]]]), next: table({ now: [[0, kinds.indexOf(x)]] }), text: row() }
        }
        let at = 0
        while (last[at] !== '$') {
          const to = go[at]
          found.unshift(last[at])
          yield { at: 'walk', say: `${at ? `Line ${at}` : 'Begin in line 0, the one with the sign in front. It'} ends in ${last[at]}. Write it in front of the text and follow the arrow to line ${to}.`, vars: { row: at }, lines: lines({ now: [[at, 1], [at, 2]], good: [[to, 0]] }, [[[at, 1], [to, 0]]]), next: table(), text: { ...row(), tone: { now: [n - 1 - found.length] } } }
          at = to
        }
        yield { at: 'end', say: `Line ${at} ends in the sign: the front of the text is reached. It reads ${quote(found.join(''))}.`, vars: { row: at }, lines: lines({ now: [[at, 1]] }), next: table(), text: { ...row(), tone: { good: range(0, n - 1) } } }
        return found.join('')
      },
      code: {
        python: `
from collections import Counter

def text_from_last(last):
    counts = Counter(last)                                #@ count
    next_line, smaller = {}, 0
    for letter in sorted(counts):
        next_line[letter] = smaller                       #@ start
        smaller += counts[letter]

    go = []
    for letter in last:
        go.append(next_line[letter])                      #@ go
        next_line[letter] += 1                            #@ go

    row, text = 0, []
    while last[row] != "$":
        text.append(last[row])                            #@ walk
        row = go[row]                                     #@ walk
    return "".join(reversed(text))                        #@ end
`,
        js: `
function textFromLast(last) {
  const next = new Array(128).fill(0);
  for (const letter of last) next[letter.charCodeAt(0) + 1]++;   //@ count
  for (let c = 1; c < 128; c++) next[c] += next[c - 1];   //@ start

  const go = Array.from(last, (letter) => next[letter.charCodeAt(0)]++);   //@ go

  const text = [];
  let row = 0;
  while (last[row] !== '$') {
    text.push(last[row]);                                 //@ walk
    row = go[row];                                        //@ walk
  }
  return text.reverse().join('');                         //@ end
}
`,
        java: `
class Solution {
  static String textFromLast(String last) {
    int n = last.length();
    int[] next = new int[129], go = new int[n];
    for (int i = 0; i < n; i++) next[last.charAt(i) + 1]++;   //@ count
    for (int c = 1; c < 128; c++) next[c] += next[c - 1];   //@ start

    for (int i = 0; i < n; i++) go[i] = next[last.charAt(i)]++;   //@ go

    StringBuilder text = new StringBuilder();
    int row = 0;
    while (last.charAt(row) != '$') {
      text.append(last.charAt(row));                      //@ walk
      row = go[row];                                      //@ walk
    }
    return text.reverse().toString();                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string textFromLast(const string& last) {
  vector<int> next(129, 0), go;
  for (char letter : last) next[letter + 1]++;            //@ count
  for (int c = 1; c < 128; c++) next[c] += next[c - 1];   //@ start

  for (char letter : last) go.push_back(next[letter]++);   //@ go

  string text;
  int row = 0;
  while (last[row] != '$') {
    text += last[row];                                    //@ walk
    row = go[row];                                        //@ walk
  }
  reverse(text.begin(), text.end());                      //@ end
  return text;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always goes to the first line with this letter',
      js: `
function textFromLast(last) {
  const first = [...last].sort();
  let row = 0, text = '';
  while (last[row] !== '$' && text.length < last.length - 1) {
    text = last[row] + text;
    row = first.indexOf(last[row]);
  }
  return text;
}
`,
    },
    {
      name: 'Numbers equal letters from the bottom in one column',
      js: `
function textFromLast(last) {
  const first = [...last].sort();
  let row = 0, text = '';
  while (last[row] !== '$' && text.length < last.length - 1) {
    const letter = last[row], count = last.slice(0, row + 1).split(letter).length - 1;
    text = letter + text;
    row = first.lastIndexOf(letter) - count + 1;
  }
  return text;
}
`,
    },
    {
      name: 'Returns the letters in the order in which they are found',
      js: `
function textFromLast(last) {
  const first = [...last].sort();
  let row = 0, text = '';
  while (last[row] !== '$') {
    const letter = last[row], count = last.slice(0, row + 1).split(letter).length - 1;
    text += letter;
    row = first.indexOf(letter) + count - 1;
  }
  return text;
}
`,
    },
  ],
  mistakes: [
    { title: 'Not telling equal letters apart', text: 'The line that begins with a is not just any line with a. If you always take the first one, you go round in a circle and never see the rest of the text.', wrong: 'Always goes to the first line with this letter', shows: { last: 'amnpaa$' } },
    { title: 'Counting in opposite directions', text: 'The k-th a from the top in one column is the k-th a from the top in the other. If one column is filled from the bottom, as many programs for counting sort do, the other has to be read from the bottom too.', wrong: 'Numbers equal letters from the bottom in one column', shows: { last: 'oooccr$' } },
    { title: 'Forgetting to turn the result round', text: 'The walk goes from the end of the text to its front. So write each letter in front of the ones before, or turn the text round at the end. Joining a letter in front of a long text copies it each time, so the second way is faster.', wrong: 'Returns the letters in the order in which they are found', shows: { last: 'amnpaa$' } },
    { title: 'Not counting the sign', text: 'The sign is smaller than all letters and takes line 0 in the first column. So the block of the smallest letter begins in line 1. If you count the letters only, all arrows are one line off.' },
  ],
  questions: [
    { q: 'Why do equal letters keep their order?', a: 'Take all lines that begin with a. Their first letters are equal, so the rest decides their order. If the a goes to the end, the rest stands in front and decides again. Nothing has changed for these lines among themselves, only other lines may stand between them now.' },
    { q: 'Can the text be read from the front?', a: 'Yes, with the arrows the other way round. Note for each line of the first column in which line the same letter stands in the last column. Then begin at the line that ends in the sign, and the letters come out in the right order.' },
    { q: 'Does every row of letters belong to a text?', a: 'No. For “a$b” the walk writes one a and is back at the sign, and b is left over. Of all rows of n signs with one $ among them, one in n belongs to a text.' },
    { q: 'How do I search a word in the packed text?', a: 'From its last letter to its first. All lines that begin with “ma” are found like this: take the lines that begin with a, look which of them end in m, and follow their arrows. They lead to a block of lines, and its size says how often “ma” occurs.' },
    { q: 'How much memory does unpacking take?', a: 'One number for each letter, so four bytes instead of one. That is one reason why packing programs cut long texts into blocks.' },
  ],
  related: ['last-letters-of-the-sorted-turns', 'sort-all-endings-of-a-text'],
}
