const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const kindsOf = (text) => [...new Set(text)]
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const oddOf = (piece) => kindsOf(piece).filter((c) => [...piece].filter((x) => x === c).length % 2)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const yes = (answer) => (answer ? 'yes' : 'no')

export default {
  rank: 5005,
  title: 'Can a piece become a palindrome with k changes',
  also: ['can make palindrome from substring', 'palindrome permutation queries', 'parity prefix mask'],
  level: 'medium',
  sections: ['bits'],
  parts: { strings: 'palindromes', bits: 'xor' },
  tags: ['prefix sums', 'bitmask', 'bit tricks'],
  topics: ['arrays'],
  about: 'Shuffle a piece of a text, replace a few letters, and say for many pieces whether a palindrome can come out.',

  task: [
    'Beads hang on a long string. Each small letter of `text` is the colour of one bead. Customers point at a piece of the string and ask whether it can become a bracelet that reads the same from both ends.',
    'The beads of the piece may be put into any order, and some of them may be replaced by beads of any other colour. One question is `[start, end, changes]`: the piece from place `start` to place `end`, both included and counted from 0, and how many beads may be replaced at most.',
    'Return a list with `true` or `false` for each question. Nothing is really taken off: every question looks at the same text.',
  ],
  call: {
    name: 'canMirror',
    takes: {
      text: { type: 'string', label: 'Colours of the beads', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 100000, most: 10 },
      questions: { type: 'int[][]', label: 'Start, end, replacements', min: 0, max: 100000, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'bool[]',
    valid: ({ text, questions }) => {
      if (questions.some((q) => q.length !== 3)) return 'Each question needs three numbers: start, end and replacements.'
      return questions.some(([start, end]) => start > end || end >= text.length) ? 'Each piece has to lie inside the text, and its start not behind its end.' : undefined
    },
  },
  examples: [
    { in: { text: 'coconuts', questions: [[0, 6, 1], [0, 7, 1], [1, 4, 1]] }, out: [true, false, true], why: 'In “coconut” only n, u and t have no partner. With a second n for the t, “conunoc” comes out. “coconuts” would need two replacements. “ocon” becomes “occo” with a c for the n.' },
    { in: { text: 'pizza', questions: [[2, 3, 0], [0, 4, 0], [0, 4, 1]] }, out: [true, false, true], why: '“zz” is fine as it is. In “pizza” the letters p, i and a stand alone: one may go to the middle, and one replacement makes the other two equal.' },
    { in: { text: 'moss', questions: [[0, 3, 0], [0, 3, 1], [1, 1, 0]] }, out: [false, true, true], why: 'With m and o left over, one replacement is needed. A piece of one bead always reads the same from both ends.' },
  ],
  limits: [
    { is: '1 to 100,000 beads and 1 to 100,000 questions', so: 'Counting the letters of each piece again can take 10 billion steps.' },
    { is: 'Up to 100,000 replacements in one question', so: 'More than 13 never help, because only 26 different letters can be left over.' },
  ],
  hints: [
    'The order is free, so a piece is nothing but a number for each letter: how often it occurs. Which of these numbers are no trouble at all?',
    'A letter that occurs an even number of times can face itself. Of every other letter one bead is left over. How many of those does a single replacement get rid of?',
    'Even or odd is one bit, so all 26 letters fit into one number. Compare that number in front of the piece with the one behind it.',
  ],
  asks: {
    views: { beads: { type: 'row', label: 'the piece, in the order you choose' } },
    *steps({ text }) {
      const draw = (say, cells, tone = {}, span = {}) => ({ say, beads: { cells, tone, span } })
      yield draw('Each letter is the colour of a bead. The first question asks for places 0 to 6 with one replacement.', text, { now: range(0, 7), gone: [7] }, { piece: [0, 6] })
      yield draw('As they hang there, the first bead is a c and the last one a t. But the order is free.', text.slice(0, 7), { bad: [0, 6] })
      yield draw('In this order only n and t face each other and differ.', 'conutoc', { pair: [0, 1, 5, 6], bad: [2, 4] })
      yield draw('One replacement is allowed: n instead of t. Now it reads the same from both ends: true.', 'conunoc', { good: range(0, 7) })
      yield draw('Places 0 to 7 with one replacement: here two pairs differ, and no other order does better: false.', 'conustoc', { pair: [0, 1, 6, 7], bad: [2, 3, 4, 5] })
      yield draw('Places 1 to 4 with a c for the n: true. Asked for is true or false for each question.', 'occo', { good: range(0, 4) })
    },
  },
  hidden: [
    { name: 'One bead', in: { text: 'q', questions: [[0, 0, 0]] }, breaks: 'Rounding half a replacement up. A single bead has no partner and needs none, because it is the middle itself.', catches: ['Forgets that one letter may stay in the middle', 'Needs a replacement for each letter left over'] },
    { name: 'Two beads', in: { text: 'xy', questions: [[0, 1, 0], [0, 1, 1]] }, breaks: 'A count that stops before the last bead. Then only the x is seen, and one bead alone needs nothing.', catches: ['Leaves out the last bead of the piece'] },
    { name: 'Partners side by side', in: { text: 'aabb', questions: [[0, 3, 0]] }, breaks: 'Comparing the beads in the order they hang in. As abba this piece needs no replacement.', catches: ['Leaves the beads in their order', 'Counts the different colours'] },
    { name: 'Beads in front of the piece', in: { text: 'abcabc', questions: [[3, 5, 0], [0, 5, 0]] }, breaks: 'Counting from the first bead of the string. Up to place 5 each colour comes twice, but the first piece holds each only once.', catches: ['Counts from the first bead of the string'] },
    { name: 'The same piece asked twice', in: { text: 'abca', questions: [[0, 1, 0], [0, 1, 0]] }, breaks: 'Counts that are not set back to 0. The second time a and b seem to occur twice, and the answer turns into true.', catches: ['Keeps the counts of the question before'] },
    { name: 'More replacements than beads', in: { text: 'abcdef', questions: [[0, 5, 100000], [0, 5, 3], [0, 5, 2]] }, breaks: 'Asking for exactly as many replacements as are needed. Three are enough here, and 100,000 are allowed.', catches: ['Wants exactly the number that is needed'] },
    { name: 'All 26 colours', in: { text: 'abcdefghijklmnopqrstuvwxyz', questions: [[0, 25, 12], [0, 25, 13], [0, 24, 12]] }, breaks: 'Room for 25 letters only. Without the z, 12 replacements would look like enough for the whole alphabet.', catches: ['Needs a replacement for each letter left over'] },
    { name: 'Largest size, one colour', size: 100000, make: (r, n) => ({ text: 'z'.repeat(n), questions: Array.from({ length: n }, (_, i) => [Math.min(i % 7, n - 1 - (i % 5)), n - 1 - (i % 5), 0]) }), want: ({ questions }) => questions.map(() => true), breaks: 'Counting nearly the whole text 100,000 times. And an odd number of z needs no replacement either.', catches: ['count-each-time', 'Needs a replacement for each letter left over', 'Forgets that one letter may stay in the middle'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Walking through each piece: 100,000 pieces of every length, a third of the text on average.', catches: ['count-each-time', 'Counts from the first bead of the string'] },
    { name: 'Largest size, just enough or not', size: 100000, make: 'worst', breaks: 'An error by one anywhere. These pieces have 24 to 26 letters left over, and 11, 12 or 13 replacements are just enough or just too few.', catches: ['count-each-time', 'Leaves out the last bead of the piece'] },
  ],
  random: (r, n = r.int(1, 8)) => ({
    text: r.word(n, r.pick(n > 8 ? ['abcdefghijklmnopqrstuvwxyz'] : ['ab', 'abc', 'abcdef', 'abcdefghij'])),
    questions: r.list(n > 8 ? n : r.int(1, 4), () => { const [a, b] = [r.int(0, n - 1), r.int(0, n - 1)]; return [Math.min(a, b), Math.max(a, b), r.int(0, n > 8 ? 13 : 3)] }),
  }),
  // The text mirrors itself, so what is cut off more at one end than at the other is left over: 24 to 26 letters.
  worst: (n) => ({
    text: Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i < n / 2 ? i % 26 : (n - 1 - i) % 26))).join(''),
    questions: Array.from({ length: n }, (_, i) => { const here = Math.min((i * 3) % 29, n >> 3), cut = Math.min(here + 24 + (i % 5), n >> 1); return [cut, n - 1 - here, 11 + ((i >> 2) % 3)] }),
  }),

  approaches: [
    {
      id: 'count-each-time',
      name: 'Count the letters of every piece',
      time: 'O(n · q)', space: 'O(1)',
      cost: 'Each of the q questions walks over its piece, which can be the whole text of n beads. Besides the answers only 26 counters are kept.',
      idea: [
        'The order is free, so it is enough to know how often each letter occurs. Put equal beads opposite each other, from the outside inwards.',
        'If a letter occurs an odd number of times, one bead of it is left over. One of these beads can stand in the middle. The others are paired up, and in each pair one bead is replaced by the colour of the other.',
      ],
      right: 'In a text that reads the same from both ends at most one letter occurs an odd number of times, the one in the middle. A replacement takes one away from one letter and adds one to another, so it changes even and odd for two letters only. The number of letters left over can therefore fall by 2 at most, and pairing them up makes it fall by exactly 2 each time. So half of them, rounded down, is enough, and fewer replacements never are.',
      use: 'For a few questions, or for short pieces. It needs no preparation.',
      views: { text: { type: 'row', label: 'text' }, counts: { type: 'map', label: 'how often each letter occurs' } },
      *steps({ text, questions }) {
        const answers = []
        yield { at: 'begin', say: `${many(questions.length, 'question')}. For each one, count the letters of its piece.`, vars: { answers }, text: { cells: text }, counts: { pairs: [] } }
        for (const [start, end, changes] of questions) {
          const piece = text.slice(start, end + 1), odd = oddOf(piece), need = odd.length >> 1, counts = kindsOf(piece).map((c) => [c, [...piece].filter((x) => x === c).length])
          yield { at: 'count', say: `“${piece}”: ${odd.length ? `${odd.join(', ')} ${odd.length === 1 ? 'occurs an odd number of times, so one bead of it has' : 'occur an odd number of times, so one bead of each has'} no partner.` : 'every letter occurs an even number of times, so every bead has a partner.'}`, vars: { start, end, changes }, text: { cells: text, span: { piece: [start, end] }, tone: { now: range(start, end + 1) } }, counts: { pairs: counts, tone: { bad: odd } } }
          answers.push(need <= changes)
          yield { at: 'answer', say: `${odd.length % 2 ? `${odd.length === 1 ? 'It' : 'One of them'} goes to the middle. ` : ''}${need ? `${odd.length % 2 ? 'The others' : 'They'} make ${many(need, 'pair')}, and each pair costs one replacement.` : 'Nothing has to be replaced.'} Allowed: ${changes}. So ${yes(need <= changes)}.`, vars: { odd: odd.length, changes, answers }, text: { cells: text, span: { piece: [start, end] }, tone: { [need <= changes ? 'good' : 'bad']: range(start, end + 1) } } }
        }
        yield { at: 'end', say: `All questions are answered: ${answers.map(yes).join(', ')}.`, vars: { answers }, text: { cells: text }, counts: { pairs: [] } }
        return answers
      },
      code: {
        python: `
def can_mirror(text, questions):
    answers = []                                     #@ begin
    for start, end, changes in questions:
        counts = [0] * 26                            #@ count
        for i in range(start, end + 1):              #@ count
            counts[ord(text[i]) - 97] += 1           #@ count
        odd = sum(count % 2 for count in counts)     #@ answer
        answers.append(odd // 2 <= changes)          #@ answer
    return answers                                   #@ end
`,
        js: `
function canMirror(text, questions) {
  const answers = [];                                           //@ begin
  for (const [start, end, changes] of questions) {
    const counts = new Array(26).fill(0);                       //@ count
    for (let i = start; i <= end; i++) {                        //@ count
      counts[text.charCodeAt(i) - 97]++;                        //@ count
    }
    let odd = 0;                                                //@ answer
    for (const count of counts) odd += count % 2;               //@ answer
    answers.push(Math.floor(odd / 2) <= changes);               //@ answer
  }
  return answers;                                               //@ end
}
`,
        java: `
class Solution {
  static boolean[] canMirror(String text, int[][] questions) {
    boolean[] answers = new boolean[questions.length];          //@ begin
    for (int q = 0; q < questions.length; q++) {
      int start = questions[q][0], end = questions[q][1], changes = questions[q][2];
      int[] counts = new int[26];                               //@ count
      for (int i = start; i <= end; i++) {                      //@ count
        counts[text.charAt(i) - 'a']++;                         //@ count
      }
      int odd = 0;                                              //@ answer
      for (int count : counts) odd += count % 2;                //@ answer
      answers[q] = odd / 2 <= changes;                          //@ answer
    }
    return answers;                                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<bool> canMirror(const string& text, const vector<vector<int>>& questions) {
  vector<bool> answers;                                         //@ begin
  for (const auto& question : questions) {
    int start = question[0], end = question[1], changes = question[2];
    vector<int> counts(26, 0);                                  //@ count
    for (int i = start; i <= end; i++) {                        //@ count
      counts[text[i] - 'a']++;                                  //@ count
    }
    int odd = 0;                                                //@ answer
    for (int count : counts) odd += count % 2;                  //@ answer
    answers.push_back(odd / 2 <= changes);                      //@ answer
  }
  return answers;                                               //@ end
}
`,
      },
    },
    {
      id: 'rows-of-counts',
      name: 'Subtract two rows of counts',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'Each bead copies a row of 26 counters and each question subtracts two rows, so there are 26 · (n + q) steps, about 5 million at the largest size. The table holds 26 numbers for each bead.',
      idea: [
        'Two questions that overlap count the same beads twice. So count once, before the first question: in row i stands how often each letter occurs in front of place i.',
        'For a piece, take the row behind its last bead and subtract the row in front of its first bead. What remains are the counts of the piece itself, however long it is.',
      ],
      right: 'Row `end + 1` counts all beads from place 0 to `end`, and row `start` counts those from 0 to `start - 1`. Every bead in front of the piece is in both rows and cancels out, every bead of the piece is in the first one only. So the difference is the same as counting the piece by hand, and the rule about the letters left over does the rest.',
      use: 'When the numbers themselves are needed as well, for example to say which letters to replace.',
      views: { text: { type: 'row', label: 'text' }, before: { type: 'grid', look: 'table', label: 'how often each letter occurs before a place' } },
      *steps({ text, questions }) {
        const kinds = kindsOf(text), answers = [], before = [kinds.map(() => 0)], names = () => range(0, before.length)
        const table = (tone = {}) => ({ rows: before, top: kinds, left: names(), tone })
        yield { at: 'begin', say: 'Nothing stands before place 0, so its row holds only zeros. Of the 26 letters, those of the text are drawn.', text: { cells: text }, before: table() }
        for (const letter of text) {
          before.push(before.at(-1).map((n, j) => n + (kinds[j] === letter ? 1 : 0)))
          if (before.length === 2) yield { at: 'row', say: `Before place 1 stands one ${letter}: copy the row above and add 1 for ${letter}.`, text: { cells: text, tone: { now: [0] } }, before: table({ now: [[1, kinds.indexOf(letter)]] }) }
        }
        if (text.length > 1) yield { at: 'row', say: `Each bead gives one more row. The last row, ${text.length}, counts the whole text.`, text: { cells: text, tone: { kept: range(0, text.length) } }, before: table({ kept: kinds.map((_, j) => [text.length, j]) }) }
        for (const [start, end, changes] of questions) {
          const counts = kinds.map((_, j) => before[end + 1][j] - before[start][j]), odd = counts.filter((n) => n % 2).length, need = odd >> 1, held = kinds.flatMap((c, j) => (counts[j] ? [`${c} ${counts[j]}`] : []))
          yield { at: 'piece', say: `Places ${start} to ${end}: row ${end + 1} minus row ${start} gives ${held.join(', ')}.`, vars: { start, end, changes }, text: { cells: text, span: { piece: [start, end] }, tone: { now: range(start, end + 1) } }, before: table({ pair: kinds.flatMap((_, j) => [[start, j], [end + 1, j]]) }) }
          answers.push(need <= changes)
          yield { at: 'answer', say: `${odd === 1 ? '1 count is' : `${odd} counts are`} odd. Half of that, rounded down, is ${need}, and ${changes} ${changes === 1 ? 'replacement is' : 'replacements are'} allowed: ${yes(need <= changes)}.`, vars: { odd, changes, answers }, before: table({ bad: kinds.flatMap((_, j) => (counts[j] % 2 ? [[start, j], [end + 1, j]] : [])), pair: kinds.flatMap((_, j) => (counts[j] % 2 ? [] : [[start, j], [end + 1, j]])) }) }
        }
        yield { at: 'end', say: `No piece was read a second time. The answers are ${answers.map(yes).join(', ')}.`, vars: { answers }, text: { cells: text }, before: table() }
        return answers
      },
      code: {
        python: `
def can_mirror(text, questions):
    before = [[0] * 26]                              #@ begin
    for letter in text:
        row = before[-1][:]                          #@ row
        row[ord(letter) - 97] += 1                   #@ row
        before.append(row)                           #@ row
    answers = []
    for start, end, changes in questions:
        behind, front = before[end + 1], before[start]   #@ piece
        odd = 0                                      #@ piece
        for j in range(26):                          #@ piece
            odd += (behind[j] - front[j]) % 2        #@ piece
        answers.append(odd // 2 <= changes)          #@ answer
    return answers                                   #@ end
`,
        js: `
function canMirror(text, questions) {
  const before = [new Array(26).fill(0)];                       //@ begin
  for (let i = 0; i < text.length; i++) {
    const row = before[i].slice();                              //@ row
    row[text.charCodeAt(i) - 97]++;                             //@ row
    before.push(row);                                           //@ row
  }
  const answers = [];
  for (const [start, end, changes] of questions) {
    const behind = before[end + 1], front = before[start];      //@ piece
    let odd = 0;                                                //@ piece
    for (let j = 0; j < 26; j++) {                              //@ piece
      odd += (behind[j] - front[j]) % 2;                        //@ piece
    }
    answers.push(Math.floor(odd / 2) <= changes);               //@ answer
  }
  return answers;                                               //@ end
}
`,
        java: `
class Solution {
  static boolean[] canMirror(String text, int[][] questions) {
    int[][] before = new int[text.length() + 1][];
    before[0] = new int[26];                                    //@ begin
    for (int i = 0; i < text.length(); i++) {
      int[] row = before[i].clone();                            //@ row
      row[text.charAt(i) - 'a']++;                              //@ row
      before[i + 1] = row;                                      //@ row
    }
    boolean[] answers = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int start = questions[q][0], end = questions[q][1], changes = questions[q][2];
      int[] behind = before[end + 1], front = before[start];    //@ piece
      int odd = 0;                                              //@ piece
      for (int j = 0; j < 26; j++) {                            //@ piece
        odd += (behind[j] - front[j]) % 2;                      //@ piece
      }
      answers[q] = odd / 2 <= changes;                          //@ answer
    }
    return answers;                                             //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<bool> canMirror(const string& text, const vector<vector<int>>& questions) {
  vector<array<int, 26>> before(1);
  before[0].fill(0);                                            //@ begin
  for (char letter : text) {
    array<int, 26> row = before.back();                         //@ row
    row[letter - 'a']++;                                        //@ row
    before.push_back(row);                                      //@ row
  }
  vector<bool> answers;
  for (const auto& question : questions) {
    int start = question[0], end = question[1], changes = question[2];
    const auto& behind = before[end + 1];                       //@ piece
    const auto& front = before[start];                          //@ piece
    int odd = 0;                                                //@ piece
    for (int j = 0; j < 26; j++) {                              //@ piece
      odd += (behind[j] - front[j]) % 2;                        //@ piece
    }
    answers.push_back(odd / 2 <= changes);                      //@ answer
  }
  return answers;                                               //@ end
}
`,
      },
    },
    {
      id: 'lamps',
      name: 'One lamp for each letter',
      time: 'O(n + q)', space: 'O(n)',
      cost: 'One flip for each bead and one comparison of two numbers for each question. Counting the lamps that are on takes at most 26 more steps. One number is kept for each bead.',
      idea: [
        'How often a letter occurs does not matter, only whether that number is even or odd. So give each letter a lamp, and let every bead press the switch of its letter. A lamp is on when its letter has come an odd number of times.',
        'Write down the lamps before the first bead and after each one. 26 lamps fit into one whole number, one bit for each.',
        'For a piece, hold the lamps in front of it against the lamps behind it. Where they differ, the switch was pressed an odd number of times inside the piece. That is what XOR of the two numbers shows.',
      ],
      right: 'Pressing a switch twice changes nothing. So between the two rows a lamp is different exactly when its letter occurs an odd number of times in the piece, no matter how the lamps stood before. The lamps that differ are the beads without a partner. One of them may stay in the middle, each replacement removes two more, and so half of their number, rounded down, decides the answer.',
      use: 'Whenever only even or odd counts, and the questions come in large numbers.',
      views: { text: { type: 'row', label: 'text' }, lamps: { type: 'grid', look: 'table', label: 'lamps after so many beads, 1 is on' }, alone: { type: 'set', label: 'letters whose lamps differ' } },
      *steps({ text, questions }) {
        const kinds = kindsOf(text), answers = [], lamps = [kinds.map(() => 0)]
        const lit = () => lamps.flatMap((row, i) => row.flatMap((x, j) => (x ? [[i, j]] : [])))
        const table = (tone) => ({ rows: lamps, top: kinds, left: range(0, lamps.length), tone })
        yield { at: 'begin', say: 'One lamp for each letter, all are off. Only letters of this text are drawn.', text: { cells: text }, lamps: table({}), alone: { cells: [] } }
        // Beads in a row with which the same happens make one step.
        const kindOf = (i) => (!text.slice(0, i).includes(text[i]) ? 'first' : text.slice(0, i).split(text[i]).length % 2 ? 'again' : 'off')
        for (let i = 0, from = 0; i < text.length; i++) {
          lamps.push(lamps[i].map((x, k) => (kinds[k] === text[i] ? 1 - x : x)))
          if (i + 1 < text.length && kindOf(i + 1) === kindOf(from)) continue
          const some = [...text.slice(from, i + 1)], one = some.length === 1, flipped = some.map((c, k) => [from + k + 1, kinds.indexOf(c)])
          const say = { first: `${listed(some)} ${one ? 'comes' : 'come'} for the first time. ${one ? 'Its lamp goes' : 'Their lamps go'} on.`, off: `${listed(some)} ${one ? 'has a partner now, so its lamp goes' : 'have partners now, so their lamps go'} off.`, again: `${listed(some)} once more, and the ${one ? 'lamp goes' : 'lamps go'} back on: ${one ? "this bead has" : "these beads have"} no partner yet.` }[kindOf(from)]
          yield { at: 'flip', say, text: { cells: text, tone: { now: range(from, i + 1), kept: range(0, from) } }, lamps: table({ now: flipped, good: lit().filter(([r, c]) => !flipped.some(([a, b]) => a === r && b === c)) }) }
          from = i + 1
        }
        for (const [start, end, changes] of questions) {
          const differ = kinds.map((_, j) => lamps[start][j] !== lamps[end + 1][j]), odd = differ.filter(Boolean).length, need = odd >> 1, both = (want) => kinds.flatMap((_, j) => (differ[j] === want ? [[start, j], [end + 1, j]] : []))
          yield { at: 'differ', say: `Places ${start} to ${end}: hold line ${start} against line ${end + 1}. ${odd ? `${many(odd, 'lamp')} ${odd === 1 ? 'differs' : 'differ'}.` : 'All lamps are the same.'}`, vars: { start, end, changes }, text: { cells: text, span: { piece: [start, end] }, tone: { now: range(start, end + 1) } }, lamps: table({ bad: both(true), pair: both(false) }), alone: { cells: kinds.filter((_, j) => differ[j]), tone: { bad: kinds.filter((_, j) => differ[j]) } } }
          answers.push(need <= changes)
          yield { at: 'answer', say: `${odd === 0 ? 'No bead is' : `${many(odd, 'bead')} ${odd === 1 ? 'is' : 'are'}`} left over${odd % 2 ? `, ${odd === 1 ? 'it' : 'one'} may stay in the middle` : ''}. ${need ? `${need} of ${odd % 2 ? 'the others' : 'them'} ${need === 1 ? 'has' : 'have'} to be replaced` : 'Nothing has to be replaced'}, allowed are ${changes}: ${yes(need <= changes)}.`, vars: { odd, changes, answers }, text: { cells: text, span: { piece: [start, end] }, tone: { [need <= changes ? 'good' : 'bad']: range(start, end + 1) } } }
        }
        yield { at: 'end', say: `Two lines were enough for every piece. The answers are ${answers.map(yes).join(', ')}.`, vars: { answers }, text: { cells: text }, lamps: table({ good: lit() }), alone: { cells: [] } }
        return answers
      },
      code: {
        python: `
def can_mirror(text, questions):
    lamps = [0]                                                 #@ begin
    for letter in text:
        lamps.append(lamps[-1] ^ (1 << (ord(letter) - 97)))     #@ flip
    answers = []
    for start, end, changes in questions:
        odd = bin(lamps[start] ^ lamps[end + 1]).count('1')     #@ differ
        answers.append(odd // 2 <= changes)                     #@ answer
    return answers                                              #@ end
`,
        js: `
function canMirror(text, questions) {
  const lamps = [0];                                            //@ begin
  for (let i = 0; i < text.length; i++) {
    lamps.push(lamps[i] ^ (1 << (text.charCodeAt(i) - 97)));    //@ flip
  }
  const answers = [];
  for (const [start, end, changes] of questions) {
    let odd = 0;                                                //@ differ
    for (let rest = lamps[start] ^ lamps[end + 1]; rest; rest &= rest - 1) odd++;   //@ differ
    answers.push(Math.floor(odd / 2) <= changes);               //@ answer
  }
  return answers;                                               //@ end
}
`,
        java: `
class Solution {
  static boolean[] canMirror(String text, int[][] questions) {
    int[] lamps = new int[text.length() + 1];                   //@ begin
    for (int i = 0; i < text.length(); i++) {
      lamps[i + 1] = lamps[i] ^ (1 << (text.charAt(i) - 'a'));  //@ flip
    }
    boolean[] answers = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int start = questions[q][0], end = questions[q][1], changes = questions[q][2];
      int odd = Integer.bitCount(lamps[start] ^ lamps[end + 1]);   //@ differ
      answers[q] = odd / 2 <= changes;                          //@ answer
    }
    return answers;                                             //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<bool> canMirror(const string& text, const vector<vector<int>>& questions) {
  vector<int> lamps = {0};                                      //@ begin
  for (char letter : text) {
    lamps.push_back(lamps.back() ^ (1 << (letter - 'a')));      //@ flip
  }
  vector<bool> answers;
  for (const auto& question : questions) {
    int start = question[0], end = question[1], changes = question[2];
    int odd = __builtin_popcount(lamps[start] ^ lamps[end + 1]);   //@ differ
    answers.push_back(odd / 2 <= changes);                      //@ answer
  }
  return answers;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Needs a replacement for each letter left over',
      js: `
function canMirror(text, questions) {
  const lamps = [0];
  for (let i = 0; i < text.length; i++) lamps.push(lamps[i] ^ (1 << (text.charCodeAt(i) - 97)));
  return questions.map(([start, end, changes]) => {
    let odd = 0;
    for (let rest = lamps[start] ^ lamps[end + 1]; rest; rest &= rest - 1) odd++;
    return odd <= changes;
  });
}
`,
    },
    {
      name: 'Forgets that one letter may stay in the middle',
      js: `
function canMirror(text, questions) {
  const lamps = [0];
  for (let i = 0; i < text.length; i++) lamps.push(lamps[i] ^ (1 << (text.charCodeAt(i) - 97)));
  return questions.map(([start, end, changes]) => {
    let odd = 0;
    for (let rest = lamps[start] ^ lamps[end + 1]; rest; rest &= rest - 1) odd++;
    return Math.ceil(odd / 2) <= changes;
  });
}
`,
    },
    {
      name: 'Leaves the beads in their order',
      js: `
function canMirror(text, questions) {
  return questions.map(([start, end, changes]) => {
    let differ = 0;
    for (let i = start, j = end; i < j; i++, j--) if (text[i] !== text[j]) differ++;
    return differ <= changes;
  });
}
`,
    },
    {
      name: 'Leaves out the last bead of the piece',
      js: `
function canMirror(text, questions) {
  const lamps = [0];
  for (let i = 0; i < text.length; i++) lamps.push(lamps[i] ^ (1 << (text.charCodeAt(i) - 97)));
  return questions.map(([start, end, changes]) => {
    let odd = 0;
    for (let rest = lamps[start] ^ lamps[end]; rest; rest &= rest - 1) odd++;
    return Math.floor(odd / 2) <= changes;
  });
}
`,
    },
    {
      name: 'Counts from the first bead of the string',
      js: `
function canMirror(text, questions) {
  const lamps = [0];
  for (let i = 0; i < text.length; i++) lamps.push(lamps[i] ^ (1 << (text.charCodeAt(i) - 97)));
  return questions.map(([, end, changes]) => {
    let odd = 0;
    for (let rest = lamps[end + 1]; rest; rest &= rest - 1) odd++;
    return Math.floor(odd / 2) <= changes;
  });
}
`,
    },
    {
      name: 'Counts the different colours',
      js: `
function canMirror(text, questions) {
  return questions.map(([start, end, changes]) => {
    const colours = new Set(text.slice(start, end + 1));
    return Math.floor(colours.size / 2) <= changes;
  });
}
`,
    },
    {
      name: 'Wants exactly the number that is needed',
      js: `
function canMirror(text, questions) {
  return questions.map(([start, end, changes]) => {
    const counts = new Array(26).fill(0);
    for (let i = start; i <= end; i++) counts[text.charCodeAt(i) - 97]++;
    return Math.floor(counts.filter((count) => count % 2).length / 2) === changes;
  });
}
`,
    },
    {
      name: 'Keeps the counts of the question before',
      js: `
function canMirror(text, questions) {
  const counts = new Array(26).fill(0);
  return questions.map(([start, end, changes]) => {
    for (let i = start; i <= end; i++) counts[text.charCodeAt(i) - 97]++;
    return Math.floor(counts.filter((count) => count % 2).length / 2) <= changes;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'One replacement for every lonely letter', text: 'In “coconut” n, u and t are left over, but they do not need three replacements. If the t becomes an n, two lonely letters are gone at once, and the u stays in the middle.', wrong: 'Needs a replacement for each letter left over', shows: { text: 'coconut', questions: [[0, 6, 1]] } },
    { title: 'Forgetting the middle', text: 'A piece with an odd number of beads has a middle, and the bead there needs no partner. Half of the letters left over has to be rounded down, not up.', wrong: 'Forgets that one letter may stay in the middle', shows: { text: 'abc', questions: [[0, 2, 1]] } },
    { title: 'One line too early in the table', text: 'The lamps behind the last bead stand in line `end + 1`, because line 0 belongs to the time before the first bead. With line `end` the last bead is missing.', wrong: 'Leaves out the last bead of the piece', shows: { text: 'xy', questions: [[0, 1, 0]] } },
    { title: 'Comparing the ends as they are', text: 'Two pointers from both ends count the pairs that differ in the given order. Here the order may be changed first, and “aabb” turns into “abba” for free.', wrong: 'Leaves the beads in their order', shows: { text: 'aabb', questions: [[0, 3, 0]] } },
  ],
  questions: [
    { q: 'Why does the length of the piece not appear in the rule?', a: 'It is hidden in it. The number of letters that occur an odd number of times is odd exactly when the length is odd. Rounding half of it down leaves one letter for the middle then, and none when the length is even.' },
    { q: 'Why is XOR enough, and no subtraction needed?', a: 'Subtracting counts and looking whether the result is odd gives the same as comparing even or odd of both counts. XOR compares 26 such bits at once.' },
    { q: 'How do I build the palindrome itself?', a: 'Count the letters of the piece. Replace one bead in each pair of lonely letters by the colour of the other. Then put half of each letter in front, the lonely one in the middle, and the front half backwards behind it.' },
    { q: 'What if beads are exchanged between the questions?', a: 'Then every line behind the exchanged bead would change. A Fenwick tree that joins its values with XOR instead of adding them does both, an exchange and a question, in O(log n).' },
  ],
  related: ['count-palindromes-inside-a-text', 'longest-palindrome-from-given-letters', 'same-letters-in-another-order', 'sum-of-a-range-many-questions', 'two-words-without-common-letters'],
}
