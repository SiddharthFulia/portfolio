const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)

export default {
  rank: 157,
  title: 'Is the text one piece repeated',
  known: ['smallest period of a string'],
  also: ['repeated substring pattern', 'string period', 'primitive word'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['string matching', 'maths'],
  topics: ['kmp'],
  about: 'Decide whether a text consists of several copies of a shorter piece, laid one after the other.',

  task: [
    'A row of knitting is written down as a `text`, with one letter for the colour of each stitch. If the row is one short pattern again and again, it is enough to write the pattern down once.',
    'Return true if the whole text can be made by laying two or more copies of a shorter piece one after the other. All copies have to be complete, and nothing may be left over. Otherwise return false.',
  ],
  call: {
    name: 'isRepeated',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10 } },
    gives: 'bool',
  },
  examples: [
    { in: { text: 'couscous' }, out: true, why: '“cous” stands there twice, and no letter is left over.' },
    { in: { text: 'onion' }, out: false, why: 'It starts with “on” and ends with “on”, but the i between them belongs to no copy.' },
    { in: { text: 'papapap' }, out: false, why: '“pa” fits three times, but then a single p is left. The last copy is not complete.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'No number up to 100,000 has more than 128 divisors. So only few lengths are possible for the piece, and each may be checked in full.' },
  ],
  hints: [
    'If the text is made of copies of a piece, what must be true for the length of the piece and the length of the text?',
    'You need not cut anything out. If the pieces have 4 letters, with which letter must each one agree?',
    'Lay a copy of the text under itself, moved by one piece. Everything that lies above each other is equal. What does this say about the start and the end of the text?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' } },
    *steps({ text }) {
      const draw = (say, tone = {}) => ({ say, text: { cells: text, tone } })
      yield draw('You get a text. Is it one shorter piece, laid down several times?')
      yield draw('“co” is no such piece. After it comes “us”, not another “co”.', { pair: [0, 1], bad: [2, 3] })
      yield draw('“cou” cannot be it either. Two copies have 6 letters, three have 9, and the text has 8.', { pair: [0, 1, 2], now: [3, 4, 5], bad: [6, 7] })
      yield draw('“cous” fits: after the first copy comes a second one, and nothing is left over.', { pair: range(0, 4), good: range(4, 8) })
      yield draw('Asked for is only yes or no. Here it is true. The whole text as a single copy would not count.', { good: range(0, 8) })
    },
  },
  cases: [
    { name: 'One letter', in: { text: 'x' } },
    { name: 'Three copies', in: { text: 'tamtamtam' } },
    { name: 'All letters equal', in: { text: 'zzzzz' } },
    { name: 'Only the last letter is different', in: { text: 'aaaaab' } },
    { name: 'One letter in the middle is different', in: { text: 'aaaabaaa' } },
    { name: 'The same from both sides', in: { text: 'noon' } },
    { name: 'Even counts, but cut off', in: { text: 'aabbaabbaa' } },
    { name: 'A piece with a repeat inside', in: { text: 'aabaabaab' } },
    { name: 'The third copy is cut off', in: { text: 'abcabcab' } },
    { name: 'Capital letters', in: { text: 'AaaA' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    if (r.chance(0.2)) return { text: r.word(n, 'ab') }
    const sizes = range(1, (n >> 1) + 1).filter((d) => n % d === 0 && (n < 20 || d > 5)), size = sizes.length ? r.pick(sizes) : n
    const text = [...r.word(size, r.pick(['aab', 'abc'])).repeat(n / size)]
    if (r.chance(0.3)) text[r.int(0, n - 1)] = 'b'
    else if (n > 3 && r.chance(0.5)) text.pop()
    return { text: text.join('') }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b` }),

  approaches: [
    {
      id: 'every-divisor',
      name: 'Try each length that divides',
      time: 'O(n · d)', space: 'O(1)',
      growth: false,
      cost: 'd is the number of divisors of n. For each of them the text is read once at most, and mostly the first difference comes early. All the other lengths cost a single division.',
      idea: [
        'If the text is made of whole copies, the length of the piece divides the length of the text. So go through the lengths up to n / 2 and leave out all that do not divide n.',
        'For a length that does, compare every letter with the one that stands so many places before it. If all pairs are equal, each copy is the same as the one before.',
      ],
      right: 'Letters that are one piece apart stand at the same place in neighbouring copies. If all of them are equal, the second copy equals the first, the third the second, and so on. The other way round, equal copies give equal letters. And a length that does not divide n would leave a rest.',
      use: 'When you want something short and safe. There are so few divisors that it is quick enough for almost every length.',
      views: { text: { type: 'row', label: 'text' }, moved: { type: 'row', label: 'the text, moved by length', index: false } },
      *steps({ text }) {
        const n = text.length
        for (let length = 1; length <= n / 2; length++) {
          if (n % length) {
            yield { at: 'length', say: `Pieces of ${letters(length)}: ${n} divided by ${length} leaves a rest of ${n % length}. Such copies cannot fill the text.`, vars: { length }, text: { cells: text, at: {}, tone: { bad: range(n - (n % length), n) } }, moved: { cells: '', shift: 0, tone: {} } }
            continue
          }
          let i = length
          while (i < n && text[i] === text[i - length]) i++
          const all = i === n
          yield { at: ['length', 'same', ...(i > length ? ['fit'] : []), ...(all ? ['yes'] : [])], say: all ? `Pieces of ${letters(length)}: every letter is equal to the one ${length} before it. The text is “${text.slice(0, length)}” ${n / length} times, so the answer is true.` : `Pieces of ${letters(length)}: ${text[i]} at place ${i} should be ${text[i - length]}, like the letter ${length === 1 ? 'right' : `${length} places`} before it. So “${text.slice(0, length)}” is not the piece.`, vars: all ? { length } : { length, i }, text: { cells: text, at: all ? {} : { i }, tone: all ? { good: range(0, n) } : { pair: range(length, i), bad: [i] } }, moved: { cells: text.slice(0, n - length), shift: length, tone: all ? { good: range(0, n - length) } : { pair: range(0, i - length), bad: [i - length] } } }
          if (all) return true
        }
        yield { at: 'no', say: n === 1 ? 'A text of one letter has no shorter piece. The answer is false.' : `A longer piece would not fit in twice. No length worked, so the answer is false.`, text: { cells: text, at: {}, tone: {} }, moved: { cells: '', shift: 0, tone: {} } }
        return false
      },
      code: {
        python: `
def is_repeated(text):
    n = len(text)
    for length in range(1, n // 2 + 1):                    #@ length
        if n % length != 0:                                #@ length
            continue
        i = length
        while i < n and text[i] == text[i - length]:       #@ same
            i += 1                                         #@ fit
        if i == n:
            return True                                    #@ yes
    return False                                           #@ no
`,
        js: `
function isRepeated(text) {
  const n = text.length;
  for (let length = 1; length <= n / 2; length++) {        //@ length
    if (n % length !== 0) continue;                        //@ length
    let i = length;
    while (i < n && text[i] === text[i - length]) {        //@ same
      i++;                                                 //@ fit
    }
    if (i === n) return true;                              //@ yes
  }
  return false;                                            //@ no
}
`,
        java: `
class Solution {
  static boolean isRepeated(String text) {
    int n = text.length();
    for (int length = 1; length <= n / 2; length++) {      //@ length
      if (n % length != 0) continue;                       //@ length
      int i = length;
      while (i < n && text.charAt(i) == text.charAt(i - length)) {   //@ same
        i++;                                               //@ fit
      }
      if (i == n) return true;                             //@ yes
    }
    return false;                                          //@ no
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isRepeated(const string& text) {
  int n = text.size();
  for (int length = 1; length <= n / 2; length++) {        //@ length
    if (n % length != 0) continue;                         //@ length
    int i = length;
    while (i < n && text[i] == text[i - length]) {         //@ same
      i++;                                                 //@ fit
    }
    if (i == n) return true;                               //@ yes
  }
  return false;                                            //@ no
}
`,
      },
    },
    {
      id: 'longest-border',
      name: 'Read it off the longest border',
      time: 'O(n)', space: 'O(n)',
      cost: 'The table of borders is built in one pass. After that a subtraction and a division are enough.',
      idea: [
        'Take the longest start of the text that is also its end, but is shorter than the whole text. This is its longest border. Lay the text under itself so that this start lies under this end. It has moved by n minus the border, and all letters above each other are equal.',
        'So `n - border` is the smallest step at which the text repeats itself. If it divides n, the text is made of whole copies of its first `n - border` letters. If the border is 0 or a rest remains, it is not.',
        'The border comes out of the table that is also used to search for words: for each beginning it holds the length of its longest border. Its last number belongs to the whole text.',
      ],
      right: 'If the step divides n, all copies are complete and equal, so true is right. Now suppose the text is made of pieces of length q. Then it also repeats with the step q. A text that repeats with two steps, both at most half as long as it, repeats with their greatest common divisor too. The smallest step cannot be larger than that, so it divides q and with it n.',
      use: 'When the texts are long, when you need the table anyway, or when you also want to know the shortest piece itself.',
      views: { text: { type: 'row', label: 'text' }, moved: { type: 'row', label: 'its start, laid under the end', index: false }, border: { type: 'row', label: 'border of each beginning', index: false } },
      *steps({ text }) {
        const n = text.length, border = [0]
        yield { at: 'first', say: `Build the table of borders. The first letter ${text[0]} alone has none, so the table begins with 0.`, vars: { i: 0, k: 0 }, text: { cells: text, at: { i: 0 }, tone: { now: [0] } }, moved: { cells: '', shift: 0, tone: {} }, border: { cells: [0], tone: { now: [0] } } }
        let k = 0
        for (let i = 1; i < n; i++) {
          const x = text[i]
          const draw = (up, low, line) => ({ text: { cells: text, at: { i }, tone: up }, moved: { cells: text.slice(0, k + 1), shift: i - k, tone: low }, border: { cells: [...border], tone: line } })
          while (k && x !== text[k]) {
            const next = border[k - 1]
            yield { at: 'back', say: `After “${text.slice(0, k)}” a ${text[k]} should come, but here is ${x}. ${next ? `Try the shorter “${text.slice(0, next)}” instead` : 'There is no shorter border to try'}.`, vars: { i, k }, ...draw({ kept: range(i - k, i), bad: [i] }, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }) }
            k = next
          }
          const fits = x === text[k]
          border.push(fits ? k + 1 : 0)
          yield { at: fits ? ['fit', 'write'] : 'write', say: fits ? `${x} stands at place ${k} too. So “${text.slice(0, i + 1)}” starts and ends with “${text.slice(0, k + 1)}”. Write ${k + 1}.` : `“${text.slice(0, i + 1)}” ends with ${x}, but the text starts with ${text[0]}. No border: write 0.`, vars: { i, k: fits ? k + 1 : 0 }, ...draw(fits ? { good: range(i - k, i + 1) } : { bad: [i] }, fits ? { good: range(0, k + 1) } : { bad: [0] }, { now: [i] }) }
          if (fits) k++
        }
        const piece = n - k, yes = k > 0 && n % piece === 0
        yield { at: 'piece', say: k ? `The last number is ${k}. So the text repeats itself with a step of ${n} − ${k} = ${piece}.` : `The last number is 0. The text does not end in the way it starts, so the smallest step is its whole length, ${n}.`, vars: { k, piece }, text: { cells: text, at: {}, tone: { pair: range(piece, n) } }, moved: { cells: text.slice(0, k), shift: piece, tone: { pair: range(0, k) } }, border: { cells: [...border], tone: { now: [n - 1] } } }
        yield { at: 'answer', say: yes ? `${n} can be divided by ${piece}, so nothing is left over: “${text.slice(0, piece)}” ${n / piece} times. The answer is true.` : k ? `${n} divided by ${piece} leaves a rest of ${n % piece}. The copies do not come out even, so the answer is false.` : 'A single copy does not count, so the answer is false.', vars: { k, piece }, text: { cells: text, at: {}, tone: yes ? { good: range(0, n) } : { bad: range(n - (n % piece || n), n) } }, moved: { cells: '', shift: 0, tone: {} }, border: { cells: [...border], tone: {} } }
        return yes
      },
      code: {
        python: `
def is_repeated(text):
    n = len(text)
    border = [0] * n                           #@ first
    k = 0                                      #@ first
    for i in range(1, n):
        while k > 0 and text[i] != text[k]:    #@ back
            k = border[k - 1]                  #@ back
        if text[i] == text[k]:                 #@ fit
            k += 1                             #@ fit
        border[i] = k                          #@ write
    piece = n - k                              #@ piece
    return k > 0 and n % piece == 0            #@ answer
`,
        js: `
function isRepeated(text) {
  const n = text.length;
  const border = new Array(n).fill(0);         //@ first
  let k = 0;                                   //@ first
  for (let i = 1; i < n; i++) {
    while (k > 0 && text[i] !== text[k]) {     //@ back
      k = border[k - 1];                       //@ back
    }
    if (text[i] === text[k]) k++;              //@ fit
    border[i] = k;                             //@ write
  }
  const piece = n - k;                         //@ piece
  return k > 0 && n % piece === 0;             //@ answer
}
`,
        java: `
class Solution {
  static boolean isRepeated(String text) {
    int n = text.length();
    int[] border = new int[n];                 //@ first
    int k = 0;                                 //@ first
    for (int i = 1; i < n; i++) {
      while (k > 0 && text.charAt(i) != text.charAt(k)) {   //@ back
        k = border[k - 1];                     //@ back
      }
      if (text.charAt(i) == text.charAt(k)) k++;   //@ fit
      border[i] = k;                           //@ write
    }
    int piece = n - k;                         //@ piece
    return k > 0 && n % piece == 0;            //@ answer
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool isRepeated(const string& text) {
  int n = text.size();
  vector<int> border(n, 0);                    //@ first
  int k = 0;                                   //@ first
  for (int i = 1; i < n; i++) {
    while (k > 0 && text[i] != text[k]) {      //@ back
      k = border[k - 1];                       //@ back
    }
    if (text[i] == text[k]) k++;               //@ fit
    border[i] = k;                             //@ write
  }
  int piece = n - k;                           //@ piece
  return k > 0 && n % piece == 0;              //@ answer
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes any border for a repeat',
      js: `
function isRepeated(text) {
  for (let k = 1; k < text.length; k++) {
    if (text.startsWith(text.slice(-k))) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Accepts a last copy that is cut off',
      js: `
function isRepeated(text) {
  for (let length = 1; length <= text.length / 2; length++) {
    let i = length;
    while (i < text.length && text[i] === text[i - length]) i++;
    if (i === text.length) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Tries two halves only',
      js: `
function isRepeated(text) {
  const half = text.length / 2;
  return text.slice(0, half) === text.slice(half);
}
`,
    },
    {
      name: 'Counts how often each letter occurs',
      js: `
function isRepeated(text) {
  const count = {};
  for (const x of text) count[x] = (count[x] || 0) + 1;
  const divisor = (a, b) => (b ? divisor(b, a % b) : a);
  return Object.values(count).reduce(divisor) > 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the rest', text: 'That a text goes on in the same way does not mean that it comes out even. Test whether the length of the piece divides the length of the text.', wrong: 'Accepts a last copy that is cut off', shows: { text: 'ababa' } },
    { title: 'Seeing a border and saying yes', text: 'A border says only that start and end are equal. Whether the part between them fits as well shows in the step `n - border`, and that has to divide n.', wrong: 'Takes any border for a repeat', shows: { text: 'aba' } },
    { title: 'Thinking of two copies only', text: 'The text may consist of three, five or a hundred copies. Comparing the two halves misses all odd numbers.', wrong: 'Tries two halves only', shows: { text: 'ddd' } },
    { title: 'Counting the whole text as a piece', text: 'Every text is one copy of itself. In the second way this is the border 0: the step is then n, it divides n, and without the test `k > 0` every text without a border would count as repeated.' },
  ],
  questions: [
    { q: 'Is there a one-line solution?', a: 'Yes: write the text twice, take off the first and the last letter, and ask whether the text is still in it. If it is, some turn of the text is equal to the text itself, and that happens only when it is made of copies.' },
    { q: 'How do I get the shortest piece?', a: 'It is the first `n - border` letters if that number divides n, and otherwise the whole text. In the first way it is the first length that works, because the lengths go up.' },
    { q: 'Why is it enough to try lengths up to half of the text?', a: 'A longer piece would not fit in twice, and at least two copies are asked for. The only longer divisor of n is n itself, and that would be a single copy.' },
    { q: 'Is the second way really quicker?', a: 'For most texts you will hardly notice, since the first way stops at the first difference. It pays off when nearly all letters are equal and n has many divisors.' },
  ],
  related: ['longest-border-of-every-beginning', 'is-one-word-a-turn-of-the-other', 'find-a-word-in-a-text'],
}
