const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const bordersOf = (word) => {
  const border = [0]
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k && word[i] !== word[k]) k = border[k - 1]
    if (word[i] === word[k]) k++
    border[i] = k
  }
  return border
}

export default {
  rank: 107,
  title: 'Is one word a turn of the other',
  known: ['string rotation', 'cyclic shift'],
  also: ['rotate string', 'check if strings are rotations', 'circular word', 'necklace'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'Decide whether a word turns into another one when letters move from its front to its back.',

  task: [
    'Think of a word that is written around a ring, without a mark where it begins. Two people read the ring, but they start at different letters. Can they get the words `word` and `other`?',
    'In other words: take some letters off the front of `word` and put them at its end, in the same order. Return true if `other` can come out of this, else false. Taking none at all counts too, so a word is a turn of itself.',
  ],
  call: {
    name: 'isTurn',
    takes: {
      word: { type: 'string', label: 'Word', least: 1, upTo: 20000, most: 5 },
      other: { type: 'string', label: 'Other word', least: 1, upTo: 20000, most: 5 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { word: 'cacao', other: 'caoca' }, out: true, why: 'Move “ca” from the front of “cacao” to the back. Then “cao” comes first and “ca” follows.' },
    { in: { word: 'melon', other: 'lemon' }, out: false, why: 'Both have the same five letters. But around a ring e is followed by l in the first word and by m in the second.' },
    { in: { word: 'toto', other: 'ot' }, out: false, why: 'A turn keeps all letters, so both words must be equally long. “ot” is only a part of the ring.' },
  ],
  limits: [
    { is: '1 to 20,000 letters in each word', so: 'There are 20,000 turns. If most of the word is compared for each, that makes up to 400 million steps.' },
  ],
  hints: [
    'What can you say at once if the two words are not equally long?',
    'Read once around the ring and then go on for a second round. Which words of the right length do you meet on the way?',
    'So write the first word twice, one copy behind the other, and look for the second one in it. This is a search for a word in a text, and that can be done without stepping back.',
  ],
  asks: {
    views: { a: { type: 'row', label: 'word' }, b: { type: 'row', label: 'other' } },
    *steps({ word: a, other: b }) {
      yield { say: 'You get two words. Can the second one be made from the first by a turn?', a: { cells: a }, b: { cells: b } }
      yield { say: 'A turn takes letters off the front and puts them at the back. Move the first one, and “cacao” becomes “acaoc”.', a: { cells: 'acaoc', tone: { now: [4] } }, b: { cells: b } }
      yield { say: 'The letters keep their order. Swapping two of them, as here at the front, is not a turn.', a: { cells: 'accao', tone: { bad: [0, 1] } }, b: { cells: b } }
      yield { say: 'Move the first two letters, “ca”, to the back. Then “caoca” is there, and that is the other word.', a: { cells: 'caoca', tone: { now: [3, 4], good: [0, 1, 2] } }, b: { cells: b, tone: { good: range(0, 5) } } }
      yield { say: 'Asked for is only yes or no, not how far to turn. Here the answer is true.', a: { cells: a, tone: { good: range(0, 5) } }, b: { cells: b, tone: { good: range(0, 5) } } }
    },
  },
  cases: [
    { name: 'The same word', in: { word: 'maple', other: 'maple' } },
    { name: 'One letter each', in: { word: 'q', other: 'q' } },
    { name: 'Turned by one', in: { word: 'stale', other: 'tales' } },
    { name: 'Turned by all but one', in: { word: 'trance', other: 'etranc' } },
    { name: 'Read backwards', in: { word: 'abcd', other: 'dcba' } },
    { name: 'One letter longer', in: { word: 'abab', other: 'ababa' } },
    { name: 'Two copies of the shorter one', in: { word: 'abc', other: 'abcabc' } },
    { name: 'Falling back more than once', in: { word: 'aabab', other: 'aaaba' } },
    { name: 'A seven letter ring, nearly the same', in: { word: 'aaabaab', other: 'aaabaaa' } },
    { name: 'Nearly the same ring', in: { word: 'aabbab', other: 'aababb' } },
    { name: 'The first letter is there three times', in: { word: 'banana', other: 'anaban' } },
    { name: 'Begins with the second e', in: { word: 'level', other: 'ellev' } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 5)) {
    const a = r.chance(0.3) ? r.word(1 + (n >> 2), 'ab').repeat(4).slice(0, n) : r.word(n, r.pick(['ab', 'aab', 'abc'])), at = r.int(0, n - 1), b = [...a.slice(at) + a.slice(0, at)]
    if (r.chance(0.2)) b.pop()
    if (r.chance(0.4)) { const i = r.int(0, n - 1), j = r.int(0, n - 1); if (b[i] && b[j]) [b[i], b[j]] = [b[j], b[i]] }
    return { word: a, other: b.join('') || 'a' }
  },
  worst: (n) => ({ word: `${'a'.repeat(n - 1)}b`, other: `${'a'.repeat(n - 1)}c` }),

  approaches: [
    {
      id: 'every-turn',
      name: 'Try every turn',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n different turns, and comparing one of them with `other` takes up to n steps. It gets that bad when the turns differ from `other` only near the end.',
      idea: [
        'A word of n letters has n turns: move none, one, two, up to n − 1 letters. After n letters it is back where it was.',
        'Nothing has to be moved for that. Reading the turn by `start` letters means to begin at place `start` of `word` and to go on at the front when the end is reached. Compare it with `other` letter by letter.',
      ],
      right: 'Every possible turn is compared in full or up to the first difference. So if `other` is one of them, it is met. If the lengths differ, no turn can be equal, because a turn neither adds nor loses a letter.',
      use: 'For short words. With ordinary words most turns fail at the first or second letter, and then it is quick for long ones too.',
      views: { a: { type: 'row', label: 'word, turned by start' }, b: { type: 'row', label: 'other' } },
      *steps({ word: a, other: b }) {
        const n = a.length
        if (n !== b.length) {
          yield { at: ['length', 'unequal'], say: `The words have ${letters(n)} and ${letters(b.length)}. A turn keeps the length, so the answer is false.`, a: { cells: a }, b: { cells: b } }
          return false
        }
        yield { at: 'length', say: `Both words have ${letters(n)}. So a turn is possible, and there ${n === 1 ? 'is 1 turn' : `are ${n} turns`} to try.`, a: { cells: a }, b: { cells: b } }
        for (let start = 0; start < n; start++) {
          const turned = a.slice(start) + a.slice(0, start)
          let k = 0
          while (k < n && turned[k] === b[k]) k++
          const how = start ? `Turned by ${start} it reads “${turned}”.` : 'First without a turn.'
          const all = k === n
          yield { at: ['turn', 'same', ...(k ? ['fit'] : []), ...(all ? ['found'] : [])], say: all ? `${how} All ${n === 1 ? 'of it is' : `${letters(n)} are`} the same as in the other word. The answer is true.` : `${how} ${k ? `“${b.slice(0, k)}” fits, then ${turned[k]} and ${b[k]} differ` : `${turned[0]} and ${b[0]} differ at once`}.`, vars: { start, k }, a: { cells: turned, tone: { good: range(0, k), bad: all ? [] : [k] } }, b: { cells: b, tone: { good: range(0, k), bad: all ? [] : [k] } } }
          if (all) return true
        }
        yield { at: 'none', say: `One letter more, and it would read “${a}” again. No turn was equal to “${b}”, so the answer is false.`, a: { cells: a, tone: {} }, b: { cells: b, tone: {} } }
        return false
      },
      code: {
        python: `
def is_turn(word, other):
    n = len(word)
    if n != len(other):                                    #@ length
        return False                                       #@ unequal
    for start in range(n):                                 #@ turn
        k = 0
        while k < n and word[(start + k) % n] == other[k]: #@ same
            k += 1                                         #@ fit
        if k == n:
            return True                                    #@ found
    return False                                           #@ none
`,
        js: `
function isTurn(word, other) {
  const n = word.length;
  if (n !== other.length) return false;                    //@ length unequal
  for (let start = 0; start < n; start++) {                //@ turn
    let k = 0;
    while (k < n && word[(start + k) % n] === other[k]) {  //@ same
      k++;                                                 //@ fit
    }
    if (k === n) return true;                              //@ found
  }
  return false;                                            //@ none
}
`,
        java: `
class Solution {
  static boolean isTurn(String word, String other) {
    int n = word.length();
    if (n != other.length()) return false;                 //@ length unequal
    for (int start = 0; start < n; start++) {              //@ turn
      int k = 0;
      while (k < n && word.charAt((start + k) % n) == other.charAt(k)) {   //@ same
        k++;                                               //@ fit
      }
      if (k == n) return true;                             //@ found
    }
    return false;                                          //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool isTurn(const string& word, const string& other) {
  int n = word.size();
  if (n != (int)other.size()) return false;                //@ length unequal
  for (int start = 0; start < n; start++) {                //@ turn
    int k = 0;
    while (k < n && word[(start + k) % n] == other[k]) {   //@ same
      k++;                                                 //@ fit
    }
    if (k == n) return true;                               //@ found
  }
  return false;                                            //@ none
}
`,
      },
    },
    {
      id: 'search-the-double',
      name: 'Search the word in its double',
      time: 'O(n)', space: 'O(n)',
      cost: 'The table takes one pass over `other`, the search one pass over the 2n letters of the double. Falling back never happens more often than letters have fitted before.',
      idea: [
        'Write `word` twice, one copy behind the other. Whoever begins at any letter of the first copy and reads n letters has read one of the turns. So `other` is a turn exactly when it stands somewhere in the double.',
        'That is the search for a word in a text. To make it fast in every case, build the table of borders for `other`: for each beginning the length of the longest shorter start that is also its end.',
        'Then go through the double once. `k` says how many letters of `other` fit up to here. If the next one does not fit, fall back to the border instead of starting over.',
      ],
      right: 'The piece of n letters that begins at place s of the double is the end of `word` from s on, followed by the first s letters. This is the turn by s, and for s from 0 to n − 1 all turns are there. The search misses no place, because it always keeps the longest beginning of `other` that ends at the current letter.',
      use: 'For long words, or when somebody may choose the words so that trying takes long. The trick with the double helps with many questions about things in a circle.',
      views: { double: { type: 'row', label: 'word, written twice' }, b: { type: 'row', label: 'other' }, border: { type: 'row', label: 'border of each beginning of other', index: false } },
      *steps({ word: a, other: b }) {
        const n = a.length
        if (n !== b.length) {
          yield { at: ['length', 'unequal'], say: `The lengths are ${n} and ${b.length}. Without this test “${b}” could be found as a part of the double, so stop here with false.`, double: { cells: a }, b: { cells: b }, border: { cells: [] } }
          return false
        }
        const double = a + a, border = bordersOf(b)
        yield { at: 'length', say: `Both have ${letters(n)}. Write the word twice: “${double}”. Now look for the other word in it. It has room up to place ${n}.`, double: { cells: double }, b: { cells: b, shift: n, tone: { now: range(0, n) } }, border: { cells: [] } }
        const top = Math.max(...border), at = border.indexOf(top)
        yield { at: 'table', say: top ? `Build the table for “${b}”. ${at + 1 === n ? 'It' : `“${b.slice(0, at + 1)}”`} begins and ends with “${b.slice(0, top)}”, so there stands a ${top}.` : `Build the table for “${b}”. No beginning of it ends in the way it starts, so all numbers are 0.`, double: { cells: double }, b: { cells: b, shift: 0, tone: top ? { pair: [...range(0, top), ...range(at + 1 - top, at + 1)] } : {} }, border: { cells: border, tone: top ? { pair: [at] } : {} } }
        let k = 0
        for (let i = 0; i < 2 * n; i++) {
          const x = double[i]
          const draw = (mark, say, up, low, line, now = k) => ({ at: mark, say, vars: { i, k: now }, double: { cells: double, at: { i }, tone: { gone: range(0, i - k), ...up } }, b: { cells: b, shift: i - k, tone: low }, border: { cells: border, tone: line } })
          while (k && x !== b[k]) {
            const next = border[k - 1]
            yield draw('back', `Here ${b[k]} is needed, but this is ${x}. “${b.slice(0, k)}” fitted and has the border ${next}, ${next ? `so “${b.slice(0, next)}” still fits` : 'so nothing of it can stay'}.`, { kept: range(i - k, i), bad: [i] }, { kept: range(0, next), gone: range(next, k), bad: [k] }, { pair: [k - 1] }, next)
            k = next
          }
          if (x === b[k]) {
            const all = k + 1 === n
            yield draw(all ? ['match', 'fit', 'found'] : ['match', 'fit'], all ? `${x} fits, and “${b}” is complete. It begins at place ${i - n + 1}, so it is the turn by ${i - n + 1}. The answer is true.` : k ? `${x} fits. That makes “${b.slice(0, k + 1)}”, ${letters(k + 1)} in a row.` : `“${b}” begins with ${x}, so 1 letter fits.`, all ? { good: range(i - k, i + 1) } : { kept: range(i - k, i), now: [i] }, all ? { good: range(0, n) } : { kept: range(0, k), now: [k] }, {}, k + 1)
            k++
            if (all) return true
          } else yield draw('match', `“${b}” does not begin with ${x}. Go on to the next place.`, { bad: [i] }, { bad: [0] }, {})
        }
        yield { at: 'none', say: `The double is over, and “${b}” was never complete. So it is not a turn, the answer is false.`, double: { cells: double, at: {}, tone: { gone: range(0, 2 * n) } }, b: { cells: b, shift: 0, tone: {} }, border: { cells: border, tone: {} } }
        return false
      },
      code: {
        python: `
def is_turn(word, other):
    n = len(word)
    if n != len(other):                        #@ length
        return False                           #@ unequal
    border = [0] * n
    k = 0
    for i in range(1, n):
        while k > 0 and other[i] != other[k]:
            k = border[k - 1]
        if other[i] == other[k]:
            k += 1
        border[i] = k                          #@ table
    k = 0
    for i in range(2 * n):
        letter = word[i % n]
        while k > 0 and letter != other[k]:    #@ back
            k = border[k - 1]                  #@ back
        if letter == other[k]:                 #@ match
            k += 1                             #@ fit
        if k == n:
            return True                        #@ found
    return False                               #@ none
`,
        js: `
function isTurn(word, other) {
  const n = word.length;
  if (n !== other.length) return false;        //@ length unequal
  const border = new Array(n).fill(0);
  for (let i = 1, k = 0; i < n; i++) {
    while (k > 0 && other[i] !== other[k]) k = border[k - 1];
    if (other[i] === other[k]) k++;
    border[i] = k;                             //@ table
  }
  let k = 0;
  for (let i = 0; i < 2 * n; i++) {
    const letter = word[i % n];
    while (k > 0 && letter !== other[k]) {     //@ back
      k = border[k - 1];                       //@ back
    }
    if (letter === other[k]) k++;              //@ match fit
    if (k === n) return true;                  //@ found
  }
  return false;                                //@ none
}
`,
        java: `
class Solution {
  static boolean isTurn(String word, String other) {
    int n = word.length();
    if (n != other.length()) return false;     //@ length unequal
    int[] border = new int[n];
    for (int i = 1, k = 0; i < n; i++) {
      while (k > 0 && other.charAt(i) != other.charAt(k)) k = border[k - 1];
      if (other.charAt(i) == other.charAt(k)) k++;
      border[i] = k;                           //@ table
    }
    int k = 0;
    for (int i = 0; i < 2 * n; i++) {
      char letter = word.charAt(i % n);
      while (k > 0 && letter != other.charAt(k)) {   //@ back
        k = border[k - 1];                     //@ back
      }
      if (letter == other.charAt(k)) k++;      //@ match fit
      if (k == n) return true;                 //@ found
    }
    return false;                              //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool isTurn(const string& word, const string& other) {
  int n = word.size();
  if (n != (int)other.size()) return false;    //@ length unequal
  vector<int> border(n, 0);
  for (int i = 1, k = 0; i < n; i++) {
    while (k > 0 && other[i] != other[k]) k = border[k - 1];
    if (other[i] == other[k]) k++;
    border[i] = k;                             //@ table
  }
  int k = 0;
  for (int i = 0; i < 2 * n; i++) {
    char letter = word[i % n];
    while (k > 0 && letter != other[k]) {      //@ back
      k = border[k - 1];                       //@ back
    }
    if (letter == other[k]) k++;               //@ match fit
    if (k == n) return true;                   //@ found
  }
  return false;                                //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Tries only the first place where it could begin',
      js: `
function isTurn(word, other) {
  const start = word.indexOf(other[0]);
  return start >= 0 && word.slice(start) + word.slice(0, start) === other;
}
`,
    },
    {
      name: 'Compares only which letters there are',
      js: `
function isTurn(word, other) {
  return [...word].sort().join('') === [...other].sort().join('');
}
`,
    },
    {
      name: 'Forgets that the lengths must be equal',
      js: `
function isTurn(word, other) {
  return (word + word).includes(other);
}
`,
    },
    {
      name: 'Does not accept the word itself',
      js: `
function isTurn(word, other) {
  return word !== other && word.length === other.length && (word + word).includes(other);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first possible start', text: 'The first letter of `other` may occur in `word` several times. If the turn from one of these places does not fit, another one still can.', wrong: 'Tries only the first place where it could begin', shows: { word: 'aab', other: 'aba' } },
    { title: 'Forgetting the lengths', text: 'Every short piece of `word` stands in the double as well. Only a piece with exactly as many letters as `word` is a turn, so compare the lengths first.', wrong: 'Forgets that the lengths must be equal', shows: { word: 'tea', other: 'at' } },
    { title: 'Counting letters only', text: 'The same letters are needed, but that is not enough. A turn changes only where the reading starts, not which letter follows which.', wrong: 'Compares only which letters there are', shows: { word: 'abcd', other: 'acbd' } },
    { title: 'Running past the end', text: 'When reading `word` from the middle, the place `start + k` gets larger than the last one. The remainder by n brings it back to the front.' },
  ],
  questions: [
    { q: 'Can I use the search that my language has?', a: 'Yes: compare the lengths and ask whether `other` is in `word + word`. That is one line and right. Only the time in bad cases depends on how the library searches.' },
    { q: 'Why are two copies enough?', a: 'A turn starts at one of the n letters of the first copy and is n letters long. So it ends in the second copy at the latest, and its last letter is never needed.' },
    { q: 'How do I get the number of moved letters?', a: 'It is the place where `other` begins in the double. In the second way that is `i - n + 1` at the moment when all letters fit.' },
    { q: 'What if I have many words and want to know which are turns of each other?', a: 'Give each word a label that all its turns share, for example the turn that comes first in the alphabet. Words with the same label belong together, and a map from label to words finds them.' },
  ],
  related: ['find-a-word-in-a-text', 'is-the-text-one-piece-repeated', 'same-letters-in-another-order'],
}
