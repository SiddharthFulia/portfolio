const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`
// The answers so far, with empty cells for the places that are still to come
const filled = (list, n) => range(0, n).map((i) => list[i] ?? '')
const SMALL = 'abcdefghijklmnopqrstuvwxyz'

export default {
  rank: 6007,
  title: 'Wrong letters at every place',
  known: ['Hamming distance'],
  also: ['hamming distance of a pattern to every window', 'count mismatches at each position', 'fewest letters to change so that a word stands in a text'],
  level: 'easy',
  sections: ['strings', 'sliding-window'],
  parts: { 'advanced-strings': 'fuzzy-and-compression', strings: 'compare-words', 'sliding-window': 'fixed-size' },
  tags: ['string matching', 'sliding window', 'counting'],
  topics: [],
  about: 'The letters of last week still hang on the rail above a cinema. At each place, how many must be changed to read the new word?',

  task: [
    'Above the door of a cinema the letters of last week still hang side by side on a rail. Together they form the text `rail`. Now a new `word` has to be read there, and you may begin it at any letter of the rail from which it fits in whole.',
    'Return for each of these places, from left to right, how many letters have to be changed so that the word stands there. If the word is longer than the rail, there is no such place, and the list is empty.',
  ],
  call: {
    name: 'lettersToChange',
    takes: {
      rail: { type: 'string', label: 'Letters on the rail', least: 1, upTo: 5000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'New word', least: 1, upTo: 200, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { rail: 'cabaret', word: 'tea' }, out: [3, 2, 3, 3, 2], why: 'At the second place, “aba”, the last a can stay. At the last one, “ret”, it is the e in the middle. At the others no letter agrees.' },
    { in: { rail: 'popcorn', word: 'corn' }, out: [3, 4, 4, 0], why: 'The word stands at the end of the rail already, so nothing has to be changed there. At the first place the o can stay.' },
    { in: { rail: 'gala', word: 'premiere' }, out: [], why: 'The word has 8 letters and the rail only 4. It fits nowhere.' },
  ],
  limits: [
    { is: 'A rail of 1 to 5,000 letters', so: 'With a word of 200 letters there are at most 4,801 places.' },
    { is: 'A word of 1 to 200 letters', so: 'Comparing every letter at every place is fewer than 1 million steps.' },
  ],
  hints: [
    'Hold the word under the first letters of the rail. How do you get the number for this one place?',
    'Now push the word one letter to the right. Which place is the last one where it still fits in whole, if the rail has n letters and the word m?',
    'Two loops are enough: one over the places 0 to n − m, one over the letters of the word. Do not stop at the first difference, count it and go on.',
  ],
  asks: {
    views: { rail: { type: 'row', label: 'letters on the rail', index: false }, word: { type: 'row', label: 'new word, held below it', index: false }, change: { type: 'items', label: 'to change' } },
    *steps({ rail, word }) {
      const hold = (say, place, change, good = [], bad = []) => ({ say, rail: { cells: rail, tone: { good: good.map((k) => place + k), bad: bad.map((k) => place + k) } }, word: { cells: word, shift: place, tone: { good, bad } }, change: { cells: change } })
      yield hold('The word “tea” is held below the first three letters. None of them agrees, so 3 have to be changed.', 0, [3], [], [0, 1, 2])
      yield hold('One letter further to the right a hangs above a. It can stay, and two letters are changed.', 1, [3, 2], [2], [0, 1])
      yield hold('The last place is “ret”, where the e can stay.', 4, [3, 2, 3, 3, 2], [1], [0, 2])
      yield hold('One step further the a would hang over the end of the rail. Such places do not count.', 4, [3, 2, 3, 3, 2])
    },
  },
  hidden: [
    { name: 'One letter, one letter', in: { rail: 'k', word: 'k' }, breaks: 'Running over the places with `<` where `<=` is needed. The only place is the first and the last one at once.', catches: ['Forgets the last place'] },
    { name: 'The word is longer', in: { rail: 'do', word: 'door' }, breaks: 'Trying the first place without asking whether the word fits. There is no place, so the list is empty.', catches: ['Tries the first place in any case'] },
    { name: 'As long as the rail', in: { rail: 'opera', word: 'ocean' }, breaks: 'Forgetting the one place there is. o and e agree, and three letters have to be changed.', catches: ['Forgets the last place', 'Stops at the first wrong letter'] },
    { name: 'The word hangs over', in: { rail: 'abcab', word: 'abc' }, breaks: 'Going on to the last letters of the rail. There are three places here, not five.', catches: ['Lets the word hang over the end'] },
    { name: 'Nothing agrees', in: { rail: 'lemon', word: 'up' }, breaks: 'Counting the letters that may stay. That gives 0 everywhere, but both letters have to be changed.', catches: ['Counts the letters that can stay'] },
    { name: 'The same letters in another order', in: { rail: 'teatea', word: 'eat' }, breaks: 'Asking only whether a letter is there at all. “tea” has all letters of “eat”, and none at its place.', catches: ['Looks only at which letters are there'] },
    { name: 'Equal letters all the way', in: { rail: 'aaaaaa', word: 'aaaa' }, breaks: 'Moving on by the length of the word. The places overlap, and there are three of them.', catches: ['Jumps on by the whole word'] },
    { name: 'Largest size, letters by chance', size: 5000, make: 'random', breaks: 'Stopping at the first wrong letter. Nearly every place has some letters that agree and many that do not.', catches: ['Stops at the first wrong letter', 'Counts the letters that can stay', 'Looks only at which letters are there'] },
    { name: 'Largest size, one letter all through', size: 5000, make: (r, n) => ({ rail: 'a'.repeat(n), word: 'a'.repeat(Math.min(200, n)) }), breaks: 'Letting the word hang over the end, or leaving out the last place. Every letter agrees, so only the number of zeros can be wrong.', catches: ['Lets the word hang over the end', 'Forgets the last place'] },
    { name: 'Largest size, two letters in turns', size: 5000, make: (r, n) => ({ rail: 'ab'.repeat(n).slice(0, n), word: 'ab'.repeat(n).slice(0, Math.min(200, n)) }), breaks: 'Stopping at the first wrong letter. The numbers go up and down between 0 and the whole length of the word.', catches: ['Stops at the first wrong letter'] },
    { name: 'Largest size, a word of one letter', size: 5000, make: (r, n) => ({ rail: r.word(n, 'xyz'), word: 'z' }), breaks: 'Forgetting the last place, which is the last letter of the rail here.', catches: ['Forgets the last place'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n <= 8) return { rail: r.word(n, r.pick(['ab', 'abc'])), word: r.word(r.chance(0.15) ? n + r.int(1, 2) : r.int(1, n), r.pick(['ab', 'abc'])) }
    return { rail: r.word(n, SMALL), word: r.word(Math.min(200, Math.max(1, n >> 1)), SMALL) }
  },
  worst: (n) => ({ rail: 'a'.repeat(n), word: 'a'.repeat(Math.max(1, n >> 1)) }),

  approaches: [
    {
      id: 'hold-the-word-at-every-place',
      name: 'Hold the word at every place',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'There are n − m + 1 places, and at each one all m letters are compared. With 5,000 and 200 letters that is 4,801 · 200 = 960,200 comparisons. The returned list is not counted as space.',
      idea: [
        'The word fits in whole from place 0 up to place n − m. At n − m its last letter lies on the last letter of the rail.',
        'For each of these places compare letter j of the word with letter `place + j` of the rail. Add 1 for every pair that differs, and write the sum down.',
      ],
      right: 'Each place is asked about once, and the letters that lie on each other there are exactly the pairs that are compared. A pair needs one change if it differs and none if it is equal, and no change helps a second pair. So the count is what has to be changed.',
      use: 'For a short word, or whenever the full count for every place is wanted. It needs nothing but two loops.',
      views: { rail: { type: 'row', label: 'rail' }, word: { type: 'row', label: 'word, held below it', index: false }, change: { type: 'row', label: 'letters to change, by place', index: false } },
      *steps({ rail, word }) {
        const n = rail.length, m = word.length, change = [], places = Math.max(1, n - m + 1)
        yield { at: 'begin', say: m > n ? `The word has ${letters(m)}, the rail only ${n}. There is no place to try.` : `The word fits from place 0 to place ${n - m}, counted from 0.`, vars: {}, rail: { cells: rail }, word: { cells: word }, change: { cells: filled(change, places) } }
        for (let place = 0; place + m <= n; place++) {
          const good = [], bad = []
          for (let j = 0; j < m; j++) (rail[place + j] === word[j] ? good : bad).push(j)
          change.push(bad.length)
          const on = rail.slice(place, place + m)
          yield { at: ['compare', 'write'], say: `Place ${place}: ${quote(on)} against ${quote(word)}. ${!bad.length ? 'All letters agree: 0.' : !good.length ? `Nothing agrees: ${m}.` : `${good.map((j) => word[j]).join(' and ')} can stay, ${bad.length} ${bad.length === 1 ? 'letter differs' : 'letters differ'}.`}`, vars: { place, wrong: bad.length }, rail: { cells: rail, tone: { good: good.map((j) => place + j), bad: bad.map((j) => place + j) } }, word: { cells: word, shift: place, tone: { good, bad } }, change: { cells: filled(change, places), tone: { now: [place] } } }
        }
        yield { at: 'end', say: change.length ? `One step further the word would hang over. ${change.length === 1 ? 'The one place' : `All ${change.length} places`} ${change.length === 1 ? 'is' : 'are'} done.` : 'The list stays empty.', vars: {}, rail: { cells: rail, tone: {} }, word: { cells: word, shift: Math.max(0, n - m), tone: {} }, change: { cells: filled(change, places), tone: { good: range(0, change.length) } } }
        return change
      },
      code: {
        python: `
def letters_to_change(rail, word):
    n, m = len(rail), len(word)                           #@ begin
    change = []                                           #@ begin
    for place in range(n - m + 1):
        wrong = 0                                         #@ compare
        for j in range(m):                                #@ compare
            if rail[place + j] != word[j]:                #@ compare
                wrong += 1                                #@ compare
        change.append(wrong)                              #@ write
    return change                                         #@ end
`,
        js: `
function lettersToChange(rail, word) {
  const n = rail.length, m = word.length, change = [];    //@ begin
  for (let place = 0; place + m <= n; place++) {
    let wrong = 0;                                        //@ compare
    for (let j = 0; j < m; j++) {                         //@ compare
      if (rail[place + j] !== word[j]) wrong++;           //@ compare
    }
    change.push(wrong);                                   //@ write
  }
  return change;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] lettersToChange(String rail, String word) {
    int n = rail.length(), m = word.length();             //@ begin
    int[] change = new int[Math.max(0, n - m + 1)];       //@ begin
    for (int place = 0; place + m <= n; place++) {
      int wrong = 0;                                      //@ compare
      for (int j = 0; j < m; j++) {                       //@ compare
        if (rail.charAt(place + j) != word.charAt(j)) wrong++;  //@ compare
      }
      change[place] = wrong;                              //@ write
    }
    return change;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> lettersToChange(const string& rail, const string& word) {
  const int n = rail.size(), m = word.size();             //@ begin
  vector<int> change;                                     //@ begin
  for (int place = 0; place + m <= n; place++) {
    int wrong = 0;                                        //@ compare
    for (int j = 0; j < m; j++) {                         //@ compare
      if (rail[place + j] != word[j]) wrong++;            //@ compare
    }
    change.push_back(wrong);                              //@ write
  }
  return change;                                          //@ end
}
`,
      },
    },
    {
      id: 'each-letter-of-the-rail-reports',
      name: 'Each letter of the rail reports where it can stay',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'A letter of the rail only meets the equal letters of the word. With 26 letters by chance that is about 1 in 26 of all pairs. If all letters are equal, it is every pair again.',
      idea: [
        'Turn the question round and count the letters that can stay. First write down for each letter of the alphabet at which places of the word it stands.',
        'Then go over the rail once. The letter at place i can stay if the word has the same letter at place j, and then the word begins at i − j. So add 1 to the counter of that beginning, if the word fits there in whole.',
        'At the end each place has the number of letters that stay. What is missing to m has to be changed.',
      ],
      right: 'Two equal letters at place i of the rail and place j of the word lie on each other for exactly one beginning, i − j. So every pair that agrees is counted once, and at the right place. Each place has m pairs, so m minus the pairs that agree are the ones that differ.',
      use: 'When many different letters or signs occur and the word is long. Pairs that differ then cost no time at all.',
      views: { rail: { type: 'row', label: 'rail' }, spots: { type: 'map', label: 'letter: its places in the word' }, stay: { type: 'row', label: 'letters that can stay, by beginning', index: false } },
      *steps({ rail, word }) {
        const n = rail.length, m = word.length, places = n - m + 1, spots = new Map()
        for (let j = 0; j < m; j++) spots.set(word[j], [...(spots.get(word[j]) ?? []), j])
        const pairs = [...spots].map(([letter, at]) => [letter, at.join(', ')])
        if (places < 1) {
          yield { at: 'none', say: `The word has ${letters(m)}, the rail only ${n}. It fits nowhere, so the list is empty.`, vars: {}, rail: { cells: rail }, spots: { pairs: [] }, stay: { cells: [''] } }
          return []
        }
        const stay = Array(places).fill(0)
        yield { at: 'begin', say: `Where does each letter stand in ${quote(word)}? The counters of the ${places === 1 ? 'one beginning' : `${places} beginnings`} are 0.`, vars: {}, rail: { cells: rail }, spots: { pairs }, stay: { cells: [...stay] } }
        for (let i = 0; i < n; i++) {
          const letter = rail[i], at = spots.get(letter) ?? [], hits = at.map((j) => i - j).filter((start) => start >= 0 && start < places)
          for (const start of hits) stay[start]++
          const outside = at.length && !hits.length
          const say = !at.length ? `${letter} at place ${i} is not in the word. It helps nowhere.`
            : outside ? `${letter} at place ${i} would need a beginning at ${at.map((j) => i - j).join(' or ')}. The word does not fit there.`
              : `${letter} at place ${i} can stay if the word begins at ${hits.join(' or ')}: ${at.length === 1 ? `${i} − ${at[0]}` : 'its place minus the place in the word'}.`
          yield { at: ['report', ...(hits.length ? ['add'] : [])], say, vars: { i }, rail: { cells: rail, tone: hits.length ? { good: [i] } : { gone: [i] } }, spots: { pairs, tone: at.length ? { now: [letter] } : {} }, stay: { cells: [...stay], tone: { now: hits } } }
        }
        const change = stay.map((k) => m - k)
        yield { at: 'end', say: `Each place has ${letters(m)}. What does not stay is changed: ${change.join(', ')}.`, vars: {}, rail: { cells: rail, tone: {} }, spots: { pairs, tone: {} }, stay: { cells: [...stay], tone: { good: range(0, places) } } }
        return change
      },
      code: {
        python: `
def letters_to_change(rail, word):
    places = len(rail) - len(word) + 1
    if places < 1:
        return []                                         #@ none
    spots = {}                                            #@ begin
    for j, letter in enumerate(word):                     #@ begin
        spots.setdefault(letter, []).append(j)            #@ begin
    stay = [0] * places                                   #@ begin
    for i, letter in enumerate(rail):                     #@ report
        for j in spots.get(letter, []):                   #@ report
            if 0 <= i - j < places:
                stay[i - j] += 1                          #@ add
    return [len(word) - count for count in stay]          #@ end
`,
        js: `
function lettersToChange(rail, word) {
  const places = rail.length - word.length + 1;
  if (places < 1) return [];                              //@ none
  const spots = new Map();                                //@ begin
  for (let j = 0; j < word.length; j++) {                 //@ begin
    if (!spots.has(word[j])) spots.set(word[j], []);      //@ begin
    spots.get(word[j]).push(j);                           //@ begin
  }
  const stay = Array(places).fill(0);                     //@ begin
  for (let i = 0; i < rail.length; i++) {                 //@ report
    for (const j of spots.get(rail[i]) || []) {           //@ report
      if (i - j >= 0 && i - j < places) stay[i - j]++;    //@ add
    }
  }
  return stay.map((count) => word.length - count);        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lettersToChange(String rail, String word) {
    int places = rail.length() - word.length() + 1;
    if (places < 1) return new int[0];                    //@ none
    Map<Character, List<Integer>> spots = new HashMap<>();  //@ begin
    for (int j = 0; j < word.length(); j++) {             //@ begin
      spots.computeIfAbsent(word.charAt(j), x -> new ArrayList<>()).add(j);  //@ begin
    }
    int[] stay = new int[places];                         //@ begin
    for (int i = 0; i < rail.length(); i++) {             //@ report
      for (int j : spots.getOrDefault(rail.charAt(i), List.of())) {  //@ report
        if (i - j >= 0 && i - j < places) stay[i - j]++;  //@ add
      }
    }
    for (int k = 0; k < places; k++) stay[k] = word.length() - stay[k];  //@ end
    return stay;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> lettersToChange(const string& rail, const string& word) {
  const int n = rail.size(), m = word.size(), places = n - m + 1;
  if (places < 1) return {};                              //@ none
  vector<vector<int>> spots(128);                         //@ begin
  for (int j = 0; j < m; j++) spots[word[j]].push_back(j);  //@ begin
  vector<int> stay(places);                               //@ begin
  for (int i = 0; i < n; i++) {                           //@ report
    for (int j : spots[rail[i]]) {                        //@ report
      if (i - j >= 0 && i - j < places) stay[i - j]++;    //@ add
    }
  }
  for (int& count : stay) count = m - count;              //@ end
  return stay;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets the last place',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place < rail.length - word.length; place++) {
    let wrong = 0;
    for (let j = 0; j < word.length; j++) if (rail[place + j] !== word[j]) wrong++;
    change.push(wrong);
  }
  return change;
}
`,
    },
    {
      name: 'Lets the word hang over the end',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place < rail.length; place++) {
    let wrong = 0;
    for (let j = 0; j < word.length; j++) if (rail[place + j] !== word[j]) wrong++;
    change.push(wrong);
  }
  return change;
}
`,
    },
    {
      name: 'Stops at the first wrong letter',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place + word.length <= rail.length; place++) {
    let wrong = 0;
    for (let j = 0; j < word.length; j++) {
      if (rail[place + j] !== word[j]) { wrong++; break; }
    }
    change.push(wrong);
  }
  return change;
}
`,
    },
    {
      name: 'Counts the letters that can stay',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place + word.length <= rail.length; place++) {
    let same = 0;
    for (let j = 0; j < word.length; j++) if (rail[place + j] === word[j]) same++;
    change.push(same);
  }
  return change;
}
`,
    },
    {
      name: 'Looks only at which letters are there',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place + word.length <= rail.length; place++) {
    const piece = rail.slice(place, place + word.length);
    let wrong = 0;
    for (const letter of word) if (!piece.includes(letter)) wrong++;
    change.push(wrong);
  }
  return change;
}
`,
    },
    {
      name: 'Jumps on by the whole word',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  for (let place = 0; place + word.length <= rail.length; place += word.length) {
    let wrong = 0;
    for (let j = 0; j < word.length; j++) if (rail[place + j] !== word[j]) wrong++;
    change.push(wrong);
  }
  return change;
}
`,
    },
    {
      name: 'Tries the first place in any case',
      js: `
function lettersToChange(rail, word) {
  const change = [];
  let place = 0;
  do {
    let wrong = 0;
    for (let j = 0; j < word.length; j++) if (rail[place + j] !== word[j]) wrong++;
    change.push(wrong);
    place++;
  } while (place + word.length <= rail.length);
  return change;
}
`,
    },
  ],
  mistakes: [
    { title: 'One place too few', text: 'A rail of 7 letters and a word of 3 have 5 places, not 4. The last one is n − m, and it counts as well. So the loop runs while `place + m <= n`.', wrong: 'Forgets the last place', shows: { rail: 'foyer', word: 'yes' } },
    { title: 'The word hangs over the end', text: 'Behind place n − m the word is longer than what is left of the rail. In JavaScript the missing letters count as wrong, in other languages the code reads outside the text.', wrong: 'Lets the word hang over the end', shows: { rail: 'stage', word: 'get' } },
    { title: 'Stopping too soon', text: 'Somebody who searches for a word may leave a place at the first difference. Here the number of all differences is asked for, so the inner loop has to run to its end.', wrong: 'Stops at the first wrong letter', shows: { rail: 'seat', word: 'row' } },
    { title: 'Comparing sets of letters', text: 'It does not help that a letter stands somewhere in the piece. It has to hang exactly where the word needs it.', wrong: 'Looks only at which letters are there', shows: { rail: 'stable', word: 'tables' } },
  ],
  questions: [
    { q: 'What is the number of differing places called?', a: 'The Hamming distance of two texts of equal length, after Richard Hamming. It only knows changed letters. If letters may also be added or left out, the edit distance is asked for, and that needs a table.' },
    { q: 'Can one place be worked out from the one before?', a: 'Not in general. When the word moves on by one, each of its letters meets a new letter of the rail, so all pairs are new. That is the difference to a window whose sum only changes at its two ends.' },
    { q: 'Is there a way for very long words?', a: 'Yes. For one letter of the alphabet, write 1 where it stands and 0 elsewhere, in both texts. The product of two polynomials then counts the pairs that agree for all places at once, in O(n log n) for each letter.' },
  ],
  related: ['find-a-word-in-a-text', 'find-a-word-with-up-to-k-wrong-letters', 'in-how-many-bits-do-they-differ', 'search-words-with-unknown-letters'],
}
