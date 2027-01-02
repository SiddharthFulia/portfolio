const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// table[i][j]: the most letters that the first i of one word and the first j of the other share in the same order
const tableOf = (word, lost) => {
  const table = [Array(lost.length + 1).fill(0)]
  for (let i = 1; i <= word.length; i++) { table.push([0]); for (let j = 1; j <= lost.length; j++) table[i].push(word[i - 1] === lost[j - 1] ? table[i - 1][j - 1] + 1 : Math.max(table[i - 1][j], table[i][j - 1])) }
  return table
}
// An input of the task. The second word is only used to make the table, it is not part of the input.
const torn = (word, lost) => ({ word, table: tableOf(word, lost) })
// What the table proves about the lost word: where a column first grows against the one on its left, the letters are equal.
const provenOf = (word, table) => upTo(table[0].length).slice(1).map((j) => { const i = table.findIndex((row) => row[j] > row[j - 1]); return i < 0 ? '?' : word[i - 1] })
const hides = (text, part) => { let i = 0; for (const c of text) if (c === part[i]) i++; return i === part.length }
const TABLE = { type: 'grid', label: 'the table: known word down, lost word across' }
const LOST = { type: 'row', label: 'the lost word, as far as it comes to light', index: false }

export default {
  rank: 525,
  title: 'Read the common letters from the table',
  also: ['reconstruct the longest common subsequence', 'trace back an LCS table', 'print the longest common subsequence'],
  level: 'easy',
  tags: ['dynamic programming', 'matrix'],
  topics: ['dp-lcs'],
  about: 'Two words were compared in a table of numbers, and one of the words is lost. Which letters did they share? The table still knows.',

  task: [
    'In the archive of a harbour lies an old sheet. Somebody has compared two words of a ship’s list in a table: `table[i][j]` says how many letters the first `i` letters of the one word and the first `j` letters of the other have in common at most, read in the same order, gaps allowed. The strip with the second word is torn off.',
    'You have only `word`, the first of the two, and the finished table. Return the common letters of both whole words, as many as the last cell says, in their order. If there are several possibilities, return any that the table proves.',
  ],
  call: {
    name: 'sharedLetters',
    takes: {
      word: { type: 'string', label: 'The word that is left', least: 1, upTo: 300, most: 5, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      table: { type: 'int[][]', label: 'Finished table', min: 0, max: 300, least: 2, upTo: 301, most: 6 },
    },
    gives: 'string',
    valid: ({ word, table }) => (table.length !== word.length + 1 || table.some((row) => row.length !== table[0].length || row.length > 301) ? 'Table: it needs one row more than the word has letters, and all rows of one length.' : JSON.stringify(table) !== JSON.stringify(tableOf(word, provenOf(word, table))) ? 'Table: no second word gives these numbers.' : undefined),
  },
  examples: [
    { in: torn('cable', 'cleats'), out: 'cle', why: 'The last cell says 3. The numbers grow at c, l and e, so these letters are in the lost word too, in this order. (It was “cleats”.)' },
    { in: torn('no', 'on'), out: 'o', why: 'Only one letter can be shared, for o and n stand the other way round in the lost word. “n” is right as well.' },
    { in: torn('oar', 'tide'), out: '', why: 'All numbers are 0, so the words have nothing in common.' },
  ],
  limits: [
    { is: '1 to 300 letters in the word that is left', so: 'So the table has up to 301 rows, and as many columns at most.' },
    { is: 'The numbers in the table go from 0 to 300', so: 'From one cell to its neighbour on the right or below it is the same or 1 more, never anything else.' },
  ],
  hints: [
    'Which cell tells how many letters you are looking for?',
    'A number is 3, and the ones above it and on its left are 3 as well, or only one of them is. What does that say about the letters of this row and this column?',
    'Now a number is larger than both the one above and the one on the left. How can it have come about?',
  ],
  // Several answers can be right. Only letters that the table proves count for the lost word.
  same: (got, want, { word, table }) => typeof got === 'string' && got.length === table.at(-1).at(-1) && !got.includes('?') && hides(word, got) && hides(provenOf(word, table).join(''), got),
  asks: {
    views: { table: TABLE, lost: LOST },
    *steps({ word, table }) {
      const m = table[0].length - 1, proven = provenOf(word, table)
      const draw = (say, tone = {}, known = []) => ({ say, table: { rows: table, top: ['', ...proven.map((c, j) => (known.includes(j) ? c : '?'))], left: ['', ...word], tone }, lost: { cells: proven.map((c, j) => (known.includes(j) ? c : '?')), tone: { good: known } } })
      yield draw(`The word “${word}” is left, and the table. The other word had ${letters(m)}, but nobody knows which ones.`)
      yield draw('One cell: the first 4 letters, “cabl”, and the first 2 of the lost word share 2 letters.', { now: [[4, 2]], pair: [[1, 0], [2, 0], [3, 0], [4, 0], [0, 1], [0, 2]] })
      yield draw('The last cell stands for both whole words: 3 letters in common. But which ones?', { good: [[5, 6]] })
      yield draw('The numbers know it. In this cell the number is larger than above and on the left. That happens only at equal letters.', { good: [[5, 3]], pair: [[4, 3], [5, 2]] }, [2])
      yield draw('So the lost word has an e in this place. There are two more such cells that belong to it. Return “cle”.', { good: [[1, 1], [4, 2], [5, 3]] }, [0, 1, 2])
    },
  },
  hidden: [
    { name: 'One letter, and it is shared', in: torn('a', 'a'), breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One letter, not shared', in: torn('a', 'b'), breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'The same word twice', in: torn('mast', 'mast'), breaks: 'Code that writes the letters in the order in which they are found.', catches: ['Writes the letters in the order in which they are found'] },
    { name: 'The lost word is hidden in the other', in: torn('anchor', 'acr'), breaks: 'Code that goes diagonally at every step.', catches: ['Writes the letters in the order in which they are found', 'Goes diagonally at every step'] },
    { name: 'The word is hidden in the lost one', in: torn('ape', 'maples'), breaks: 'Code that writes the letters in the order in which they are found.', catches: ['Writes the letters in the order in which they are found'] },
    { name: 'Read backwards', in: torn('abc', 'cba'), breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The same letter again and again', in: torn('aaa', 'aaaaa'), breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Shared only at the far end', in: torn('xyza', 'bcda'), breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Two letters in question for one place', in: torn('ember', 'beard'), breaks: 'Code that compares only with the number above.', catches: ['Compares only with the number above', 'Writes the letters in the order in which they are found', 'Reads only the last column and takes every row where it grows', 'Goes diagonally at every step'] },
    { name: 'Rows where nothing happens', in: torn('organ', 'ranger'), breaks: 'Code that reads only the last column and takes every row where it grows.', catches: ['Compares only with the number above', 'Writes the letters in the order in which they are found', 'Reads only the last column and takes every row where it grows', 'Goes diagonally at every step'] },
    { name: 'Random, size 300', size: 300, make: 'random', breaks: 'Code that compares only with the number above, or that reads only the last column and takes every row where it grows.', catches: ['Compares only with the number above', 'Writes the letters in the order in which they are found', 'Reads only the last column and takes every row where it grows', 'Goes diagonally at every step'] },
    { name: 'Hardest, size 300', size: 300, make: 'worst', breaks: 'Work that grows faster than it has to, on the input that makes the most of it.' },
  ],
  random: (r, n) => { const pool = n ? 'abcdef' : r.pick(['ab', 'abc', 'abcd']); return torn(r.word(n ?? r.int(1, 5), pool), r.word(n ?? r.int(1, 6), pool)) },
  worst: (n) => torn(`x${'a'.repeat(n - 1)}`, `x${'b'.repeat(Math.min(n, n > 300 ? 20 : 300) - 1)}`),

  approaches: [
    {
      id: 'search-each-number',
      name: 'Search the first place of each number',
      time: 'O(k · n · m)', space: 'O(k)', growth: false,
      cost: 'n and m are the lengths of the words and k is the number of common letters. For each number a part of the table is read, with bad luck nearly all of it.',
      idea: [
        'If 3 letters are shared, the numbers have grown from 0 to 3, one step at a time. Where does the 3 appear for the first time? Read the table row by row. Above this cell and on its left only smaller numbers can stand, so here a pair of equal letters was found.',
        'Write down the letter of this row. The other letters stand before it in both words. So look for the first 2 only above and to the left of this cell, then for the first 1 in the same way.',
      ],
      right: 'A number can only grow through a pair of equal letters: without one it is the larger of its two neighbours. The first 3 of the part has no 3 beside it, so its row and its column carry the same letter. The cell diagonally above says 2, and it belongs to the part that is searched next, so there is always a 2 to be found.',
      use: 'To get a feeling for such a table. It reads far more cells than it needs.',
      views: { table: TABLE, lost: LOST },
      *steps({ word, table }) {
        const n = word.length, m = table[0].length - 1, known = Array(m).fill('?'), found = []
        let i = n + 1, j = m + 1, text = ''
        const inside = () => upTo(i).slice(1).flatMap((r) => upTo(j).slice(1).map((c) => [r, c]))
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: table, top: ['', ...known], left: ['', ...word], tone, arrows }, lost: { cells: known, tone: { good: known.flatMap((c, k) => (c === '?' ? [] : [k])) } } })
        const total = table[n][m]
        yield draw('start', `The last cell says ${total}. ${total ? `So look for the first ${total}, reading row by row.` : 'The words have no letter in common.'}`, {}, { now: [[n, m]] })
        for (let number = total; number > 0; number--) {
          const part = inside(), [r, c] = part.find(([r, c]) => table[r][c] === number), before = part.filter(([a, b]) => a < r || (a === r && b < c)).length
          known[c - 1] = word[r - 1]
          text = word[r - 1] + text
          const last = found.at(-1)
          found.push([r, c])
          yield draw(['search', 'letter'], `The first ${number}${last ? ` in the part above and left of the ${number + 1}` : ''}${before ? `, after ${before} other ${before === 1 ? 'cell' : 'cells'}` : ', at once'}. It is in the row of ${word[r - 1]}, so the lost word has ${word[r - 1]} here too: “${text}”.`, { number }, { pair: part.filter(([a, b]) => (a < r || (a === r && b < c)) && !(a === r && b === c)), good: [[r, c]], kept: found.slice(0, -1) }, last ? [[last, [r, c]]] : [])
          i = r; j = c
        }
        yield draw('end', total ? `All ${letters(total)} are found: “${text}”.`.replace('All 1 letter are found', 'The letter is found') : 'So the answer is an empty text.', {}, { good: found })
        return text
      },
      code: {
        python: `
def shared_letters(word, table):
    def first(number, rows, columns):
        for i in range(1, rows):
            for j in range(1, columns):
                if table[i][j] == number:
                    return i, j                      #@ search

    letters = []
    i, j = len(table), len(table[0])                 #@ start
    for number in range(table[-1][-1], 0, -1):
        i, j = first(number, i, j)
        letters.append(word[i - 1])                  #@ letter
    return "".join(reversed(letters))                #@ end
`,
        js: `
function sharedLetters(word, table) {
  function first(number, rows, columns) {
    for (let i = 1; i < rows; i++) {
      for (let j = 1; j < columns; j++) {
        if (table[i][j] === number) return [i, j];   //@ search
      }
    }
  }
  const letters = [];
  let i = table.length, j = table[0].length;         //@ start
  for (let number = table[i - 1][j - 1]; number > 0; number--) {
    [i, j] = first(number, i, j);
    letters.push(word[i - 1]);                       //@ letter
  }
  return letters.reverse().join('');                 //@ end
}
`,
        java: `
class Solution {
  static int[] first(int[][] table, int number, int rows, int columns) {
    for (int i = 1; i < rows; i++) {
      for (int j = 1; j < columns; j++) {
        if (table[i][j] == number) return new int[] {i, j};   //@ search
      }
    }
    return null;
  }

  static String sharedLetters(String word, int[][] table) {
    StringBuilder letters = new StringBuilder();
    int[] at = {table.length, table[0].length};      //@ start
    for (int number = table[at[0] - 1][at[1] - 1]; number > 0; number--) {
      at = first(table, number, at[0], at[1]);
      letters.append(word.charAt(at[0] - 1));        //@ letter
    }
    return letters.reverse().toString();             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

pair<int, int> first(const vector<vector<int>>& table, int number, int rows, int columns) {
  for (int i = 1; i < rows; i++) {
    for (int j = 1; j < columns; j++) {
      if (table[i][j] == number) return {i, j};      //@ search
    }
  }
  return {0, 0};
}

string sharedLetters(const string& word, const vector<vector<int>>& table) {
  string letters;
  pair<int, int> at = {table.size(), table[0].size()};   //@ start
  for (int number = table.back().back(); number > 0; number--) {
    at = first(table, number, at.first, at.second);
    letters += word[at.first - 1];                   //@ letter
  }
  reverse(letters.begin(), letters.end());
  return letters;                                    //@ end
}
`,
      },
    },
    {
      id: 'walk-back-to-the-corners',
      name: 'Walk back from corner to corner',
      time: 'O(n + m)', space: 'O(k)',
      cost: 'n and m are the lengths of the words. Every step goes up, to the left, or both, so there are at most n + m of them. The k letters that are found are kept.',
      idea: [
        'Begin in the last cell and ask where its number came from. If the same number stands above, the letter of this row was not needed: go up. If it stands on the left, the letter of this column was not needed: go left.',
        'If both are smaller, you stand at a corner. Here two equal letters made the number grow. So the letter of the row is one of the common ones, and it is also the lost letter of this column. Go diagonally to the cell before both letters.',
      ],
      right: 'When you go up or left, the number stays the same, so nothing is lost. At a corner it gets 1 smaller and one letter is written down. So at the 0 just as many letters are written as the last cell has promised. All steps go up or left, so in both words each letter comes before the one that was found last.',
      use: 'Always, when the table is there. Usually the walk also compares the letters of both words. The numbers alone are enough, as you see here.',
      views: { table: TABLE, lost: LOST },
      *steps({ word, table }) {
        const m = table[0].length - 1, known = Array(m).fill('?'), way = [], corners = []
        let i = word.length, j = m, text = ''
        const draw = (at, say, vars, tone = {}, arrows = []) => ({ at, say, vars, table: { rows: table, top: ['', ...known], left: ['', ...word], tone: { kept: way.filter(([a, b]) => !corners.some(([r, c]) => r === a && c === b)), good: [...corners], ...tone }, arrows }, lost: { cells: known, tone: { good: known.flatMap((c, k) => (c === '?' ? [] : [k])) } } })
        yield draw('start', table[i][j] ? `The last cell says ${table[i][j]}: so many letters are shared. Walk back from there and ask where each number came from.` : 'The last cell says 0, so the words share no letter.', { i, j }, { now: [[i, j]] })
        while (table[i][j] > 0) {
          const here = table[i][j], above = table[i - 1][j], back = table[i][j - 1], at = [i, j], v = { i, j }
          way.push(at)
          if (above === here) { i--; yield draw('up', `${here} here and ${here} above. The number is the same without this ${word[i]}, so go up.`, v, { now: [at], pair: [[i, j]] }, [[at, [i, j]]]) }
          else if (back === here) { j--; yield draw('left', `${here} here, ${above} above, but ${here} on the left. The number is the same without this letter of the lost word, so go left.`, v, { now: [at], pair: [[i, j]] }, [[at, [i, j]]]) }
          else {
            corners.push(at); known[j - 1] = word[i - 1]; text = word[i - 1] + text; i--; j--
            yield draw('corner', `${here} here, but ${above} above and ${back} on the left. A corner: the lost word has ${word[i]} here too. Write it down, “${text}”, and go diagonally.`, v, { pair: [[i, j + 1], [i + 1, j]], good: [...corners] }, [[at, [i, j]]])
          }
        }
        yield draw('end', text ? `A 0 is reached, so nothing more is shared. The common letters are “${text}”.` : 'So the answer is an empty text.', { i, j }, { now: [[i, j]] })
        return text
      },
      code: {
        python: `
def shared_letters(word, table):
    letters = []
    i, j = len(word), len(table[0]) - 1              #@ start
    while table[i][j] > 0:
        if table[i - 1][j] == table[i][j]:
            i -= 1                                   #@ up
        elif table[i][j - 1] == table[i][j]:
            j -= 1                                   #@ left
        else:
            letters.append(word[i - 1])              #@ corner
            i, j = i - 1, j - 1                      #@ corner
    return "".join(reversed(letters))                #@ end
`,
        js: `
function sharedLetters(word, table) {
  const letters = [];
  let i = word.length, j = table[0].length - 1;      //@ start
  while (table[i][j] > 0) {
    if (table[i - 1][j] === table[i][j]) {
      i--;                                           //@ up
    } else if (table[i][j - 1] === table[i][j]) {
      j--;                                           //@ left
    } else {
      letters.push(word[i - 1]);                     //@ corner
      i--; j--;                                      //@ corner
    }
  }
  return letters.reverse().join('');                 //@ end
}
`,
        java: `
class Solution {
  static String sharedLetters(String word, int[][] table) {
    StringBuilder letters = new StringBuilder();
    int i = word.length(), j = table[0].length - 1;  //@ start
    while (table[i][j] > 0) {
      if (table[i - 1][j] == table[i][j]) {
        i--;                                         //@ up
      } else if (table[i][j - 1] == table[i][j]) {
        j--;                                         //@ left
      } else {
        letters.append(word.charAt(i - 1));          //@ corner
        i--; j--;                                    //@ corner
      }
    }
    return letters.reverse().toString();             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string sharedLetters(const string& word, const vector<vector<int>>& table) {
  string letters;
  int i = word.size(), j = table[0].size() - 1;      //@ start
  while (table[i][j] > 0) {
    if (table[i - 1][j] == table[i][j]) {
      i--;                                           //@ up
    } else if (table[i][j - 1] == table[i][j]) {
      j--;                                           //@ left
    } else {
      letters += word[i - 1];                        //@ corner
      i--; j--;                                      //@ corner
    }
  }
  reverse(letters.begin(), letters.end());
  return letters;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only with the number above',
      js: `
function sharedLetters(word, table) {
  let letters = '', j = table[0].length - 1;
  for (let i = word.length; i > 0 && j > 0; i--) {
    if (table[i][j] !== table[i - 1][j]) { letters = word[i - 1] + letters; j--; }
  }
  return letters;
}
`,
    },
    {
      name: 'Writes the letters in the order in which they are found',
      js: `
function sharedLetters(word, table) {
  let letters = '', i = word.length, j = table[0].length - 1;
  while (table[i][j] > 0) {
    if (table[i - 1][j] === table[i][j]) i--;
    else if (table[i][j - 1] === table[i][j]) j--;
    else { letters += word[i - 1]; i--; j--; }
  }
  return letters;
}
`,
    },
    {
      name: 'Reads only the last column and takes every row where it grows',
      js: `
function sharedLetters(word, table) {
  return [...word].filter((c, i) => table[i + 1].at(-1) > table[i].at(-1)).join('');
}
`,
    },
    {
      name: 'Goes diagonally at every step',
      js: `
function sharedLetters(word, table) {
  let letters = '';
  for (let i = word.length, j = table[0].length - 1; i > 0 && j > 0; i--, j--) {
    if (table[i][j] !== table[i - 1][j - 1]) letters = word[i - 1] + letters;
  }
  return letters;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only up', text: 'If the number above is smaller, this letter was needed. But its partner may stand further to the left. Whoever goes on diagonally at once keeps columns that lie behind the partner, and finds letters in a wrong order.', wrong: 'Compares only with the number above', shows: torn('cable', 'cleats') },
    { title: 'Forgetting to turn the letters round', text: 'The walk goes from the end of the words to their beginning, so the last common letter is found first. Turn the list round at the end, or write each letter in front.', wrong: 'Writes the letters in the order in which they are found', shows: torn('ab', 'ab') },
    { title: 'Reading only one column', text: 'The last column shows at which letters the number grows for the whole lost word. But these letters need not follow each other in it. A later one can have its partner before that of an earlier one.', wrong: 'Reads only the last column and takes every row where it grows', shows: torn('bac', 'acb') },
    { title: 'Going diagonally all the time', text: 'A diagonal step skips a letter in both words. That is right only at a corner. Otherwise you jump past cells where a pair can be.', wrong: 'Goes diagonally at every step', shows: torn('ab', 'a') },
  ],
  questions: [
    { q: 'Why is it not enough to compare with the row above, as with the table of a packed bag?', a: 'There the weight of the thing says how far you have to go to the left. Here nobody tells you in which column the partner of a letter stands. So you have to compare with the left as well, until the number changes there.' },
    { q: 'Can the whole lost word be found?', a: 'Only a part of it. In each column look for the first row where the number is larger than on the left: there is a corner, and the letter is that of the row. If a column is just like the one on its left, its letter stays unknown.' },
    { q: 'Does it matter whether I first try to go up or to the left?', a: 'Only when both are possible. Then there may be several answers of the same length, and the order decides which one you get. The number of letters is always the same.' },
    { q: 'What if I need all possible answers?', a: 'First find the letters of the lost word, as described above. Where row and column have the same letter, write it down and go diagonally. Everywhere else go up, left or both ways, wherever the number stays the same. Collect the texts in a set. There can be very many of them, even for short words.' },
    { q: 'And if there was no room to keep the table?', a: 'With two rows you know only how many letters are shared. To get the letters as well, split the first word in the middle, find out where the second one has to be split, and solve both halves in the same way. That needs about twice the time.' },
  ],
  related: ['longest-common-subsequence', 'which-items-are-in-the-bag', 'what-changed-between-two-texts'],
}
