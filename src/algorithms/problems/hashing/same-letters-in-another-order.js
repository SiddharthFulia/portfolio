const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LETTERS = { letters: 'a-z', lettersSay: 'only small letters from a to z' }
const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)

export default {
  rank: 20,
  title: 'Same letters in another order',
  known: ['anagram'],
  also: ['valid anagram', 'anagram check', 'permutation of a string'],
  level: 'easy',
  sections: ['strings'],
  tags: ['counting', 'sorting'],
  topics: ['hash-tables', 'sorting'],
  about: 'Decide whether two words are made of the same letters, each of them used equally often.',

  task: [
    'You get two words `a` and `b`. Find out whether `b` can be laid with exactly the letter tiles of `a`: every tile is used, none is left over and none is missing.',
    'Return `true` or `false`. The order of the letters does not matter, but how often each one occurs does. Two equal words count as well.',
  ],
  call: {
    name: 'sameLetters',
    takes: {
      a: { type: 'string', label: 'First word', ...LETTERS, least: 1, upTo: 100000, most: 10 },
      b: { type: 'string', label: 'Second word', ...LETTERS, least: 1, upTo: 100000, most: 10 },
    },
    gives: 'bool',
  },
  examples: [
    { in: { a: 'steel', b: 'sleet' }, out: true, why: 'Both words have one s, one t, one l and two e.' },
    { in: { a: 'deeds', b: 'seeds' }, out: false, why: 'Both use only d, e and s, but “deeds” has two d and one s, “seeds” has one d and two s.' },
    { in: { a: 'post', b: 'spots' }, out: false, why: 'The tiles of “post” are all needed, but one s is missing for “spots”.' },
    { in: { a: 'bee', b: 'add' }, out: false, why: 'One letter single and one double in each word, but they are different letters.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in each word', so: 'Searching the second word again for each letter of the first can take billions of steps.' },
    { is: 'Only the small letters a to z', so: '26 counters are enough, however long the words are.' },
  ],
  hints: [
    'With real tiles you would take a letter of the first word and cross it out in the second. When does that fail?',
    'The order is what makes the two words hard to compare. What could you do with both of them so that it no longer differs?',
    'You do not need the order at all. Which few numbers describe the tiles of a word completely?',
  ],
  asks: {
    views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' } },
    *steps({ a, b }) {
      yield { say: 'You get two words. Think of the letters as tiles.', a: { cells: a }, b: { cells: b } }
      yield { say: 'Can the second word be laid with the tiles of the first? The tiles may be moved around freely.', a: { cells: a }, b: { cells: b } }
      yield { say: 'The first word has two e, so the second must have two as well. One e would not do.', a: { cells: a, tone: { pair: [2, 3] } }, b: { cells: b, tone: { pair: [2, 3] } } }
      yield { say: 'At place 1 there is a t above and an l below. That is no harm, places do not count.', a: { cells: a, tone: { now: [1] } }, b: { cells: b, tone: { now: [1] } } }
      yield { say: 'Every tile finds its use: s, t, l and twice e. The answer is true.', a: { cells: a, tone: { good: range(0, 5) } }, b: { cells: b, tone: { good: range(0, 5) } } }
    },
  },
  cases: [
    { name: 'One equal letter', in: { a: 'q', b: 'q' } },
    { name: 'Two different letters', in: { a: 'q', b: 'p' } },
    { name: 'The same word twice', in: { a: 'level', b: 'level' } },
    { name: 'Second word is longer', in: { a: 'zoo', b: 'zooz' } },
    { name: 'First word is longer', in: { a: 'moon', b: 'moo' } },
    { name: 'Letter codes with the same sum', in: { a: 'bb', b: 'ac' } },
    { name: 'The same sum, all letters different', in: { a: 'ahop', b: 'bgnq' } },
    { name: 'All 26 letters', in: { a: 'abcdefghijklmnopqrstuvwxyz', b: 'thequickbrownfxjmpsvlazydg' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    const a = r.word(n, n > 20 ? 'abcdefghijklmnopqrstuvwxyz' : r.pick(['abc', 'abcde', 'aeilnst'])), b = r.shuffle([...a])
    if (r.chance(0.3)) b[r.int(0, n - 1)] = r.pick([...a])
    else if (r.chance(0.3)) b.push(r.pick(b))
    // two letters move by one, so that the sum of the letter codes stays the same
    else if (r.chance(0.4)) {
      const down = b.findIndex((x) => x > 'a'), up = b.findIndex((x, i) => x < 'z' && i !== down)
      if (Math.min(down, up) >= 0) for (const [i, by] of [[down, -1], [up, 1]]) b[i] = String.fromCharCode(b[i].charCodeAt(0) + by)
    }
    return { a, b: b.slice(0, 100000).join('') }
  },
  worst: (n) => ({ a: 'a'.repeat(n >> 1) + 'b'.repeat(n - (n >> 1)), b: 'b'.repeat(n - (n >> 1)) + 'a'.repeat(n >> 1) }),

  approaches: [
    {
      id: 'cross-out',
      name: 'Cross out letter by letter',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n letters is searched for in what is left of the second word, and closing the gap moves the letters behind it. Both can take n steps.',
      idea: [
        'Do what you would do with tiles on a table. Take the letters of `a` one after the other, look for the same letter in `b` and take it away there.',
        'If a letter cannot be found, the words do not match. Words of different length never do, so that is checked first.',
      ],
      right: 'Each letter of `a` uses up one letter of `b`, so a double letter needs two of them. As both words are equally long, `b` is empty exactly when every letter of `a` has found a partner. Which of several equal letters is taken makes no difference.',
      use: 'Fine for single words. It shows best why the number of equal letters matters.',
      views: { a: { type: 'row', label: 'a' }, rest: { type: 'row', label: 'what is left of b' } },
      *steps({ a, b }) {
        const rest = [...b]
        yield { at: a.length === b.length ? 'length' : ['length', 'unequal'], say: a.length === b.length ? `Both words have ${a.length} ${a.length === 1 ? 'letter' : 'letters'}, so they may match.` : `${a.length} letters and ${b.length} letters: some tile is missing or left over. The answer is false.`, a: { cells: a }, rest: { cells: rest } }
        if (a.length !== b.length) return false
        for (let i = 0; i < a.length; i++) {
          const letter = a[i], place = rest.indexOf(letter)
          if (place < 0) {
            yield { at: ['search', 'missing'], say: `There is no ${letter} left in the second word. The answer is false.`, vars: { letter }, a: { cells: a, at: { letter: i }, tone: { gone: range(0, i), bad: [i] } }, rest: { cells: rest } }
            return false
          }
          yield { at: 'search', say: `Look for ${letter}. There is one at place ${place} of what is left.`, vars: { letter, place }, a: { cells: a, at: { letter: i }, tone: { gone: range(0, i), now: [i] } }, rest: { cells: rest, at: { place }, tone: { pair: [place] } } }
          rest.splice(place, 1)
          yield { at: 'take', say: i ? `Take that ${letter} away. ${rest.length === 1 ? 'One letter is' : `${rest.length || 'No'} letters are`} left.` : `Take that ${letter} away, so that no other ${letter} can use it again.`, vars: { letter }, a: { cells: a, at: { letter: i }, tone: { gone: range(0, i + 1) } }, rest: { cells: rest, at: {} } }
        }
        yield { at: 'end', say: 'Every letter found a partner and nothing is left. The answer is true.', a: { cells: a, tone: { good: range(0, a.length) } }, rest: { cells: rest, at: {} } }
        return true
      },
      code: {
        python: `
def same_letters(a, b):
    if len(a) != len(b):         #@ length
        return False             #@ unequal
    rest = list(b)
    for letter in a:
        if letter not in rest:   #@ search
            return False         #@ missing
        rest.remove(letter)      #@ take
    return True                  #@ end
`,
        js: `
function sameLetters(a, b) {
  if (a.length !== b.length) return false;    //@ length unequal
  const rest = [...b];
  for (const letter of a) {
    const place = rest.indexOf(letter);       //@ search
    if (place < 0) return false;              //@ missing
    rest.splice(place, 1);                    //@ take
  }
  return true;                                //@ end
}
`,
        java: `
class Solution {
  static boolean sameLetters(String a, String b) {
    if (a.length() != b.length()) return false;    //@ length unequal
    StringBuilder rest = new StringBuilder(b);
    for (char letter : a.toCharArray()) {
      int place = rest.indexOf(String.valueOf(letter));    //@ search
      if (place < 0) return false;                 //@ missing
      rest.deleteCharAt(place);                    //@ take
    }
    return true;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool sameLetters(const string& a, const string& b) {
  if (a.size() != b.size()) return false;     //@ length unequal
  string rest = b;
  for (char letter : a) {
    size_t place = rest.find(letter);         //@ search
    if (place == string::npos) return false;  //@ missing
    rest.erase(place, 1);                     //@ take
  }
  return true;                                //@ end
}
`,
      },
    },
    {
      id: 'sort-both',
      name: 'Sort both words and compare',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two times sorting, then one walk over both words. The sorted letters need room of their own, because a word cannot be changed in most languages.',
      idea: [
        'The words differ in the order of their letters, so take that difference away: put the letters of both words into alphabetical order.',
        'If the tiles are the same, both sorted words must now be the same, letter for letter.',
      ],
      right: 'There is only one way to write a given pile of letters in alphabetical order. Equal piles therefore give equal sorted words. And two equal sorted words hold the same letters equally often, because sorting neither adds nor removes any.',
      use: 'The shortest code, and quick enough nearly always. The sorted word can also serve as a common name for all words with these letters.',
      views: { a: { type: 'row', label: 'letters of a' }, b: { type: 'row', label: 'letters of b' } },
      *steps({ a, b }) {
        const x = [...a], y = [...b]
        yield { at: 'sort', say: 'Each word has its letters in an order of its own, so comparing them now says little.', a: { cells: x }, b: { cells: y } }
        x.sort()
        yield { at: 'sort', say: `Put the letters of “${a}” into alphabetical order.`, a: { cells: x, tone: { now: range(0, x.length) } }, b: { cells: y } }
        y.sort()
        yield { at: 'sort', say: `Do the same with “${b}”.`, a: { cells: x }, b: { cells: y, tone: { now: range(0, y.length) } } }
        if (x.length !== y.length) {
          yield { at: 'compare', say: `The one has ${x.length}, the other ${y.length} letters. They cannot be equal, the answer is false.`, a: { cells: x }, b: { cells: y, tone: {} } }
          return false
        }
        for (let i = 0; i < x.length; i++) {
          const equal = x[i] === y[i]
          yield { at: 'compare', say: equal ? `Place ${i}: ${x[i]} above and ${y[i]} below. The same.` : `Place ${i}: ${x[i]} above but ${y[i]} below. So the piles of letters differ, the answer is false.`, a: { cells: x, at: { i }, tone: { good: range(0, i), [equal ? 'now' : 'bad']: [i] } }, b: { cells: y, at: { i }, tone: { good: range(0, i), [equal ? 'now' : 'bad']: [i] } } }
          if (!equal) return false
        }
        yield { at: 'compare', say: 'Both sorted words are the same from start to end. The answer is true.', a: { cells: x, tone: { good: range(0, x.length) } }, b: { cells: y, tone: { good: range(0, y.length) } } }
        return true
      },
      code: {
        python: `
def same_letters(a, b):
    first = sorted(a)         #@ sort
    second = sorted(b)        #@ sort
    return first == second    #@ compare
`,
        js: `
function sameLetters(a, b) {
  const first = [...a].sort().join('');     //@ sort
  const second = [...b].sort().join('');    //@ sort
  return first === second;                  //@ compare
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean sameLetters(String a, String b) {
    char[] first = a.toCharArray();
    char[] second = b.toCharArray();
    Arrays.sort(first);                     //@ sort
    Arrays.sort(second);                    //@ sort
    return Arrays.equals(first, second);    //@ compare
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

bool sameLetters(const string& a, const string& b) {
  string first = a, second = b;
  sort(first.begin(), first.end());         //@ sort
  sort(second.begin(), second.end());       //@ sort
  return first == second;                   //@ compare
}
`,
      },
    },
    {
      id: 'count',
      name: 'Count up for one, down for the other',
      time: 'O(n)', space: 'O(1)',
      cost: 'One step per letter of each word. There are always 26 counters, whether the words have five letters or 100,000.',
      idea: [
        'A pile of tiles is described completely by how many of each letter it has. So keep a counter for each letter of the alphabet.',
        'Walk through `a` and count up. Then walk through `b` and count down, as if each letter took its tile from the pile. If a counter would fall below zero, that tile is missing.',
      ],
      right: 'After the first walk each counter says how many tiles of that letter lie there. The second walk takes away exactly n tiles, as many as there were. If it never asks for a missing one, all n are gone at the end, so `b` used the same tiles as `a`.',
      use: 'The fastest way for long words and a small alphabet. For any letters of any language use a map instead of 26 counters.',
      views: { a: { type: 'row', label: 'a' }, b: { type: 'row', label: 'b' }, count: { type: 'map', label: 'count: tiles in the pile' } },
      *steps({ a, b }) {
        const count = new Map()
        yield { at: ['length', a.length === b.length ? 'begin' : 'unequal'], say: a.length === b.length ? 'The words are equally long, so counting is worth it. The pile is empty.' : `${a.length} letters against ${b.length}: they cannot use the same tiles. The answer is false.`, a: { cells: a }, b: { cells: b }, count: { pairs: count } }
        if (a.length !== b.length) return false
        for (let i = 0; i < a.length; i++) {
          const x = a[i], n = (count.get(x) ?? 0) + 1
          count.set(x, n)
          yield { at: 'up', say: n === 1 ? `Lay the ${x} of “${a}” on the pile.` : `Another ${x}. Now the pile has it ${times(n)}.`, vars: { letter: x }, a: { cells: a, at: { letter: i }, tone: { kept: range(0, i), now: [i] } }, count: { pairs: count, tone: { now: [x] } } }
        }
        for (let i = 0; i < b.length; i++) {
          const y = b[i], n = count.get(y) ?? 0, look = { a: { cells: a, tone: { kept: range(0, a.length) } } }
          if (!n) {
            yield { at: 'missing', say: `“${b}” needs ${i && b.slice(0, i).includes(y) ? 'one more' : 'a'} ${y}, but there is none in the pile. The answer is false.`, vars: { letter: y }, ...look, b: { cells: b, at: { letter: i }, tone: { gone: range(0, i), bad: [i] } }, count: { pairs: count, tone: { bad: count.has(y) ? [y] : [] } } }
            return false
          }
          count.set(y, n - 1)
          yield { at: 'down', say: `“${b}” takes ${n === 1 ? 'the last' : 'one'} ${y}. ${n - 1 ? `The pile still has it ${times(n - 1)}.` : 'Its counter is 0.'}`, vars: { letter: y }, ...look, b: { cells: b, at: { letter: i }, tone: { gone: range(0, i), now: [i] } }, count: { pairs: count, tone: { gone: [...count].filter(([, m]) => !m).map(([l]) => l), now: [y] } } }
        }
        yield { at: 'end', say: 'Every letter found its tile, so all counters are 0 again. The answer is true.', b: { cells: b, tone: { good: range(0, b.length) } }, count: { pairs: count, tone: { good: [...count.keys()] } } }
        return true
      },
      code: {
        python: `
def same_letters(a, b):
    if len(a) != len(b):                #@ length
        return False                    #@ unequal
    count = [0] * 26                    #@ begin
    for letter in a:
        count[ord(letter) - 97] += 1    #@ up
    for letter in b:
        if count[ord(letter) - 97] == 0:    #@ missing
            return False                #@ missing
        count[ord(letter) - 97] -= 1    #@ down
    return True                         #@ end
`,
        js: `
function sameLetters(a, b) {
  if (a.length !== b.length) return false;    //@ length unequal
  const count = new Array(26).fill(0);        //@ begin
  for (let i = 0; i < a.length; i++) {
    count[a.charCodeAt(i) - 97]++;            //@ up
  }
  for (let i = 0; i < b.length; i++) {
    const letter = b.charCodeAt(i) - 97;
    if (count[letter] === 0) return false;    //@ missing
    count[letter]--;                          //@ down
  }
  return true;                                //@ end
}
`,
        java: `
class Solution {
  static boolean sameLetters(String a, String b) {
    if (a.length() != b.length()) return false;   //@ length unequal
    int[] count = new int[26];                    //@ begin
    for (int i = 0; i < a.length(); i++) {
      count[a.charAt(i) - 'a']++;                 //@ up
    }
    for (int i = 0; i < b.length(); i++) {
      int letter = b.charAt(i) - 'a';
      if (count[letter] == 0) return false;       //@ missing
      count[letter]--;                            //@ down
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool sameLetters(const string& a, const string& b) {
  if (a.size() != b.size()) return false;     //@ length unequal
  int count[26] = {};                         //@ begin
  for (char letter : a) {
    count[letter - 'a']++;                    //@ up
  }
  for (char letter : b) {
    if (count[letter - 'a'] == 0) return false;    //@ missing
    count[letter - 'a']--;                    //@ down
  }
  return true;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only at which letters occur, not how often',
      js: `
function sameLetters(a, b) {
  const first = new Set(a), second = new Set(b);
  if (first.size !== second.size) return false;
  for (const letter of first) if (!second.has(letter)) return false;
  return true;
}
`,
    },
    {
      name: 'Never notices letters left over in the second word',
      js: `
function sameLetters(a, b) {
  const count = {};
  for (const letter of b) count[letter] = (count[letter] || 0) + 1;
  for (const letter of a) {
    if (!count[letter]) return false;
    count[letter]--;
  }
  return true;
}
`,
    },
    {
      name: 'Adds up the letter codes',
      js: `
function sameLetters(a, b) {
  const sum = (word) => [...word].reduce((s, c) => s + c.charCodeAt(0), 0);
  return a.length === b.length && sum(a) === sum(b);
}
`,
    },
    {
      name: 'Compares two sorted lists with ===',
      js: `
function sameLetters(a, b) {
  return [...a].sort() === [...b].sort();
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting how often a letter occurs', text: 'A set of the letters is the same for “deeds” and “seeds”, but the words are not made of the same tiles. Count the letters, or sort all of them.', wrong: 'Looks only at which letters occur, not how often', shows: { a: 'odd', b: 'doo' } },
    { title: 'Checking only one direction', text: 'All letters of “post” are found in “spots”, and yet one s is left over there. Compare the lengths first, then one direction is enough.', wrong: 'Never notices letters left over in the second word', shows: { a: 'art', b: 'cart' } },
    { title: 'Adding up letter codes', text: 'Different letters can have the same sum: b and b give as much as a and c. The same goes for multiplying the codes. A sum can prove that two words differ, never that they match.', wrong: 'Adds up the letter codes', shows: { a: 'bb', b: 'ac' } },
    { title: 'Comparing two lists by address', text: 'In JavaScript and Java `===` or `==` between two lists asks whether they are the same object, not whether they hold the same values. In JavaScript join the letters to a word first. In Java use `Arrays.equals`, because `==` compares two words by address as well.', wrong: 'Compares two sorted lists with ===', shows: { a: 'on', b: 'no' } },
  ],
  questions: [
    { q: 'What is such a pair of words called?', a: 'Each word is an anagram of the other. The name is also used for whole sentences, where spaces and capital letters are then left out.' },
    { q: 'What about capital letters, spaces and signs?', a: 'Decide first whether they count. If not, turn everything into small letters and drop the rest before you compare. Counting then works as before.' },
    { q: 'What if any letter of any language may occur?', a: 'Use a map from letter to counter instead of 26 fixed places. In C++ a `char` can be only a part of a letter, so split both words into whole letters before you count. In some languages a letter with an accent can be stored as one sign or as two, so bring both words into the same form first.' },
    { q: 'Is sorting or counting better?', a: 'Counting takes O(n), sorting O(n log n). For words of everyday length you will not notice any difference, and sorting is shorter to write.' },
    { q: 'How do I find all such pairs in a list of many words?', a: 'Do not compare the words with each other. Give each word a key that depends only on its letters, such as the sorted word, and put words with the same key together in a map.' },
  ],
  related: ['does-a-value-occur-twice', 'pair-with-given-sum'],
}
