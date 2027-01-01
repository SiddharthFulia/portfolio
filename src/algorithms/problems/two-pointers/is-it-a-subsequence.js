const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`

export default {
  rank: 199,
  title: 'Is one word hidden in the other',
  known: ['subsequence test'],
  also: ['is subsequence', 'word by crossing out letters'],
  level: 'easy',
  sections: ['strings'],
  tags: ['two pointers', 'binary search', 'recursion'],
  topics: ['arrays', 'searching', 'dp-lcs'],
  about: 'Can a word be got from another one by crossing out letters only, so that the rest keeps its order?',

  task: [
    'Above a shop hangs an old `sign` with letters screwed to the wall. The new owner wants it to show another `word`. Letters may be taken off, but none can be added or moved.',
    'Return `true` if the letters that stay can spell the word from left to right, otherwise `false`. All letters are small. It is fine if no letter has to go, and an empty word can always be made.',
  ],
  call: {
    name: 'canSpell',
    takes: {
      word: { type: 'string', label: 'Word', least: 0, upTo: 100000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      sign: { type: 'string', label: 'Sign', least: 0, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'bool',
  },
  examples: [
    { in: { word: 'noon', sign: 'onion' }, out: false, why: 'All letters are there, two n and two o. But the word needs both o between the two n, and on the sign one o stands in front.' },
    { in: { word: 'lane', sign: 'lantern' }, out: true, why: 'Take off the t, the r and the last n. What stays is l, a, n, e, and it need not be in one piece.' },
    { in: { word: 'book', sign: 'broke' }, out: false, why: 'There is only one o on the sign, and the word needs two.' },
    { in: { word: 'abba', sign: 'babcba' }, out: true, why: 'Without the first b and the c the sign reads abba.' },
  ],
  limits: [
    { is: '0 to 100,000 letters on the sign', so: 'Each letter can stay or go. Trying all ways is hopeless from about 40 letters on, one walk is quick.' },
    { is: '0 to 100,000 letters in the word', so: 'If the word is longer than the sign, the answer is `false` without any search.' },
  ],
  hints: [
    'Look at the first letter of the word only. If it is on the sign several times, which one do you take?',
    'The leftmost one. It leaves the most letters for the rest of the word, so no other choice can be better.',
    'Then go on behind it with the second letter. That is one walk along the sign, with a finger on the word that moves on at each match.',
  ],
  asks: {
    views: { word: { type: 'row', label: 'word' }, sign: { type: 'row', label: 'sign' } },
    *steps({ word, sign }) {
      const draw = (say, tone = {}, marks = {}, cells = word) => ({ say, word: { cells, tone: marks }, sign: { cells: sign, tone } })
      yield draw('The sign reads onion. The owner wants noon.')
      yield draw('Letters may only be taken off. Without the first o and the last n it would read nio, so “nio” is possible.', { gone: [0, 4], good: [1, 2, 3] }, { good: [0, 1, 2] }, 'nio')
      yield draw('Moving is not allowed. The sign has the right letters for noon, but they stand in another order.', { bad: [0, 1, 3, 4] })
      yield draw('Say the word begins with this n. Behind it there is a single o, and the word needs two before the next n.', { now: [1], good: [3], gone: [0] }, { now: [0], good: [1], bad: [2] })
      yield draw('Beginning with the other n is even worse, nothing comes after it. So noon is not hidden here, and the answer is false.', { now: [4], gone: range(0, 4) }, { now: [0], bad: [1, 2, 3] })
    },
  },
  cases: [
    { name: 'Empty word', in: { word: '', sign: 'door' } },
    { name: 'Empty sign', in: { word: 'a', sign: '' } },
    { name: 'Both empty', in: { word: '', sign: '' } },
    { name: 'The same word', in: { word: 'plum', sign: 'plum' } },
    { name: 'Word longer than the sign', in: { word: 'plums', sign: 'plum' } },
    { name: 'Letters in the wrong order', in: { word: 'ab', sign: 'ba' } },
    { name: 'One letter used twice', in: { word: 'see', sign: 'sled' } },
    { name: 'Its a comes too early', in: { word: 'rat', sign: 'cabaret' } },
    { name: 'First copy of a letter comes too early', in: { word: 'cab', sign: 'abcab' } },
    { name: 'A double letter behind each other', in: { word: 'too', sign: 'tomato' } },
  ],
  large: [1000, 100000],
  random(r, n) {
    if (n === undefined) {
      const sign = r.word(r.int(1, 9), 'abc')
      const word = r.chance(0.55) ? [...sign].filter(() => r.chance(0.6)).join('') : r.word(r.int(1, 5), 'abc')
      return { word: word.slice(0, 7), sign }
    }
    const sign = r.word(n, 'abcdefghijklmnopqrstuvwxyz')
    return { word: [...sign].filter(() => r.chance(0.4)).join(''), sign }
  },
  worst(n) {
    const sign = range(0, n).map((i) => 'abcde'[i % 5]).join('')
    return { word: `${sign.slice(0, n - 1)}z`, sign }
  },

  approaches: [
    {
      id: 'take-or-leave',
      name: 'Try both ways at every letter that fits',
      time: 'O(2ᵐ)', space: 'O(m)',
      cost: 'm is the length of the sign. At each letter that fits there are two ways to go on, so in the worst case the work doubles with every letter. The calls wait for each other, up to m deep.',
      idea: ['Hold the next letter of the word against the current letter of the sign. If they differ, the letter on the sign has to go.', 'If they are the same, there are two ways: keep it and look for the next letter of the word, or take it off as well and hope for a later copy. Try the first, and if it leads nowhere, the second.', 'When the word is used up, it is found. When the sign ends before, this way has failed.'],
      right: 'Each way of crossing out letters is a row of such decisions, and all of them that can matter are tried: a letter that does not fit can never stay. If the word can be made at all, one of these rows makes it.',
      use: 'Only to see where the task comes from. For more than about 30 letters it takes too long, and the second way at a match turns out to be needless.',
      views: { word: { type: 'row', label: 'word' }, sign: { type: 'row', label: 'sign' } },
      *steps({ word, sign }) {
        const n = word.length, m = sign.length, kept = []
        const draw = (at, say, i, j, tone = {}) => ({ at, say, vars: { i, j }, word: { cells: word, at: { i }, tone: { good: range(0, i) } }, sign: { cells: sign, at: { j }, tone: { gone: range(0, j).filter((x) => !kept.includes(x)), good: [...kept], ...tone } } })
        function* fits(i, j) {
          if (i === n) { yield draw('found', n ? `All ${letters(n)} of the word are found. The answer is true.` : 'The word is empty, so it can always be made. The answer is true.', i, j); return true }
          if (j === m) { yield draw('over', `The sign ends, but the word still needs ${i === n - 1 ? 'its last letter' : letters(n - i)}. This way has failed${kept.length ? ', go back' : ''}.`, i, j); return false }
          if (word[i] === sign[j]) {
            kept.push(j)
            yield draw('keep', `The word needs ${word[i]}, and here is one. Keep it and look for the rest.`, i, j)
            if (yield* fits(i + 1, j + 1)) return true
            kept.pop()
            yield draw('leave', `Keeping the ${sign[j]} at place ${j} led nowhere. Take it off too and look for a later one.`, i, j, { bad: [j] })
          } else yield draw('leave', `The word needs ${word[i]}, here is ${sign[j]}. It has to go.`, i, j, { bad: [j] })
          return yield* fits(i, j + 1)
        }
        yield { at: 'begin', say: word ? `Wanted are the letters of ${word} on the sign, in this order. Everything else on the sign has to go.` : 'The word has no letters, so nothing has to be found on the sign.', vars: { i: 0, j: 0 }, word: { cells: word, at: { i: 0 } }, sign: { cells: sign, at: { j: 0 } } }
        const answer = yield* fits(0, 0)
        if (!answer) yield { at: 'begin', say: 'Every way has been tried, and none spells the word. The answer is false.', vars: {}, word: { cells: word }, sign: { cells: sign, tone: { gone: range(0, m) } } }
        return answer
      },
      code: {
        python: `
def can_spell(word, sign):
    def fits(i, j):
        if i == len(word):
            return True                                    #@ found
        if j == len(sign):
            return False                                   #@ over
        if word[i] == sign[j] and fits(i + 1, j + 1):      #@ keep
            return True
        return fits(i, j + 1)                              #@ leave
    return fits(0, 0)                                      #@ begin
`,
        js: `
function canSpell(word, sign) {
  function fits(i, j) {
    if (i === word.length) return true;                          //@ found
    if (j === sign.length) return false;                         //@ over
    if (word[i] === sign[j] && fits(i + 1, j + 1)) return true;  //@ keep
    return fits(i, j + 1);                                       //@ leave
  }
  return fits(0, 0);                                             //@ begin
}
`,
        java: `
class Solution {
  static boolean canSpell(String word, String sign) {
    return fits(word, sign, 0, 0);                         //@ begin
  }

  static boolean fits(String word, String sign, int i, int j) {
    if (i == word.length()) return true;                   //@ found
    if (j == sign.length()) return false;                  //@ over
    if (word.charAt(i) == sign.charAt(j)                   //@ keep
        && fits(word, sign, i + 1, j + 1)) return true;    //@ keep
    return fits(word, sign, i, j + 1);                     //@ leave
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool fits(const string& word, const string& sign, size_t i, size_t j) {
  if (i == word.size()) return true;                       //@ found
  if (j == sign.size()) return false;                      //@ over
  if (word[i] == sign[j]                                   //@ keep
      && fits(word, sign, i + 1, j + 1)) return true;      //@ keep
  return fits(word, sign, i, j + 1);                       //@ leave
}

bool canSpell(const string& word, const string& sign) {
  return fits(word, sign, 0, 0);                           //@ begin
}
`,
      },
    },
    {
      id: 'jump-by-lists',
      name: 'List the places, jump to the next one',
      time: 'O(m + n log m)', space: 'O(m)',
      cost: 'm is the length of the sign, n that of the word. Writing down the places takes m steps. Each letter of the word then costs one binary search in its list.',
      idea: ['If a letter is on the sign several times, take the first copy that lies behind the letter before. A later copy would only leave less of the sign for the rest.', 'To jump there at once, write down for each letter of the alphabet all places where it stands on the sign. The lists are in rising order by themselves, so the next place after a given one is found by halving.'],
      right: 'Suppose the word can be spelled somehow. Move its first letter to the first copy on the sign: that is as far left or further, so all other letters still fit behind it. The same goes for the second letter, and so on. So taking the earliest place each time finds the word whenever it can be found.',
      use: 'When many words are asked for on the same sign. The lists are made once, and then a word of ten letters costs ten short searches, however long the sign is.',
      views: { word: { type: 'row', label: 'word' }, sign: { type: 'row', label: 'sign' }, places: { type: 'map', label: 'places: letter → where it stands' } },
      *steps({ word, sign }) {
        const places = new Map(), taken = []
        for (const [j, c] of [...sign].entries()) places.set(c, [...(places.get(c) ?? []), j])
        const pairs = () => [...places].map(([c, list]) => [c, list.join(', ')])
        yield { at: 'list', say: sign ? 'Wanted are the letters of the word, in this order. To find them quickly, write down for each letter where it stands on the sign.' : 'The sign is empty, so there is no place to write down.', vars: {}, word: { cells: word }, sign: { cells: sign }, places: { pairs: pairs() } }
        let next = 0
        for (let i = 0; i < word.length; i++) {
          const c = word[i], j = (places.get(c) ?? []).find((x) => x >= next), from = next, key = places.has(c) ? [c] : []
          if (j === undefined) {
            yield { at: ['search', 'missing'], say: `${places.has(c) ? `The next ${c} has to stand at place ${from} or later, and the list has none` : `The word needs ${c}, but the sign has none`}. The answer is false.`, vars: { i, next }, word: { cells: word, at: { i }, tone: { good: range(0, i), bad: [i] } }, sign: { cells: sign, tone: { good: [...taken], gone: range(0, from).filter((x) => !taken.includes(x)) } }, places: { pairs: pairs(), tone: { bad: key } } }
            return false
          }
          taken.push(j)
          next = j + 1
          yield { at: ['search', 'jump'], say: `The first ${c} from place ${from} on stands at ${j}. A later one would only leave less of the sign. Go on at place ${next}.`, vars: { i, next }, word: { cells: word, at: { i }, tone: { good: range(0, i + 1) } }, sign: { cells: sign, at: { next }, tone: { good: [...taken], gone: range(0, j).filter((x) => !taken.includes(x)) } }, places: { pairs: pairs(), tone: { now: key } } }
        }
        yield { at: 'end', say: word ? 'Every letter of the word has its place. The answer is true.' : 'The word has no letters, so nothing can be missing. The answer is true.', vars: { next }, word: { cells: word, tone: { good: range(0, word.length) } }, sign: { cells: sign, tone: { good: [...taken] } }, places: { pairs: pairs() } }
        return true
      },
      code: {
        python: `
from bisect import bisect_left

def can_spell(word, sign):
    places = {}
    for j, letter in enumerate(sign):
        places.setdefault(letter, []).append(j)          #@ list
    next_place = 0
    for letter in word:
        spots = places.get(letter, [])
        at = bisect_left(spots, next_place)              #@ search
        if at == len(spots):
            return False                                 #@ missing
        next_place = spots[at] + 1                       #@ jump
    return True                                          #@ end
`,
        js: `
function canSpell(word, sign) {
  const places = new Map();
  for (let j = 0; j < sign.length; j++) {
    if (!places.has(sign[j])) places.set(sign[j], []);
    places.get(sign[j]).push(j);                         //@ list
  }
  let next = 0;
  for (const letter of word) {
    const spots = places.get(letter) || [];
    let lo = 0, hi = spots.length;
    while (lo < hi) {                                    //@ search
      const mid = (lo + hi) >> 1;                        //@ search
      if (spots[mid] < next) lo = mid + 1;
      else hi = mid;
    }
    if (lo === spots.length) return false;               //@ missing
    next = spots[lo] + 1;                                //@ jump
  }
  return true;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canSpell(String word, String sign) {
    Map<Character, List<Integer>> places = new HashMap<>();
    for (int j = 0; j < sign.length(); j++) {
      places.computeIfAbsent(sign.charAt(j), c -> new ArrayList<>()).add(j);  //@ list
    }
    int next = 0;
    for (char letter : word.toCharArray()) {
      List<Integer> spots = places.getOrDefault(letter, List.of());
      int at = Collections.binarySearch(spots, next);    //@ search
      if (at < 0) at = -at - 1;                          //@ search
      if (at == spots.size()) return false;              //@ missing
      next = spots.get(at) + 1;                          //@ jump
    }
    return true;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

bool canSpell(const string& word, const string& sign) {
  unordered_map<char, vector<int>> places;
  for (int j = 0; j < (int)sign.size(); j++) {
    places[sign[j]].push_back(j);                        //@ list
  }
  int next = 0;
  for (char letter : word) {
    const vector<int>& spots = places[letter];
    auto at = lower_bound(spots.begin(), spots.end(), next);  //@ search
    if (at == spots.end()) return false;                 //@ missing
    next = *at + 1;                                      //@ jump
  }
  return true;                                           //@ end
}
`,
      },
    },
    {
      id: 'one-walk',
      name: 'Walk along both words once',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'The finger on the sign moves at every step, so there are at most m steps. The one on the word moves at most n times. Two numbers are all that is stored.',
      idea: ['For a single word no lists are needed. Put a finger on the first letter of the word and walk along the sign.', 'Each time the sign shows the letter that is wanted, keep it and move the finger to the next letter of the word. All other letters are taken off.', 'If the finger gets past the end of the word, all letters were found. If the sign ends before, one is missing.'],
      right: 'The walk keeps the first copy of each letter that comes behind the letter before. No other choice reaches further: whoever takes a later copy has less of the sign left and can find nothing there that this walk does not find. So if the finger stops short, no choice would have worked.',
      use: 'The way to go for one word, also when the sign is a stream that can be read only once.',
      views: { word: { type: 'row', label: 'word' }, sign: { type: 'row', label: 'sign' } },
      *steps({ word, sign }) {
        const n = word.length, m = sign.length, taken = []
        let i = 0
        const draw = (at, say, j, tone = {}) => ({ at, say, vars: { i, j }, word: { cells: word, at: { i }, tone: { good: range(0, i), ...(i < n ? { now: [i] } : {}) } }, sign: { cells: sign, at: { j }, tone: { good: [...taken], gone: range(0, j).filter((x) => !taken.includes(x)), ...tone } } })
        yield draw('begin', n ? `Wanted are the letters of ${word}, in this order. The finger i stands on the ${word[0]}, the first one to look for.` : 'The word is empty, nothing is wanted.', 0)
        for (let j = 0; j < m && i < n; j++) {
          if (sign[j] === word[i]) {
            taken.push(j)
            i++
            yield draw('match', `Place ${j} shows ${sign[j]}, just what is wanted. Keep it${sign.indexOf(sign[j], j + 1) > 0 ? ', waiting for a later one would only leave less' : ''}. ${i < n ? `Next we need ${word[i]}.` : 'That was the last letter.'}`, j)
          } else yield draw('look', `Place ${j} shows ${sign[j]}, but ${word[i]} is wanted. Take it off.`, j, { bad: [j] })
        }
        yield i === n
          ? { at: 'end', say: 'The finger has passed the end of the word, so all letters are found. The answer is true.', vars: { i }, word: { cells: word, at: { i }, tone: { good: range(0, n) } }, sign: { cells: sign, tone: { good: [...taken], gone: range(0, m).filter((x) => !taken.includes(x)) } } }
          : { at: 'end', say: `The sign has ended, and ${word[i]} is still wanted. The answer is false.`, vars: { i }, word: { cells: word, at: { i }, tone: { good: range(0, i), bad: range(i, n) } }, sign: { cells: sign, tone: { good: [...taken], gone: range(0, m).filter((x) => !taken.includes(x)) } } }
        return i === n
      },
      code: {
        python: `
def can_spell(word, sign):
    i = 0                                            #@ begin
    for letter in sign:
        if i < len(word) and letter == word[i]:      #@ look
            i += 1                                   #@ match
    return i == len(word)                            #@ end
`,
        js: `
function canSpell(word, sign) {
  let i = 0;                                         //@ begin
  for (let j = 0; j < sign.length && i < word.length; j++) {
    if (sign[j] === word[i]) {                       //@ look
      i++;                                           //@ match
    }
  }
  return i === word.length;                          //@ end
}
`,
        java: `
class Solution {
  static boolean canSpell(String word, String sign) {
    int i = 0;                                       //@ begin
    for (int j = 0; j < sign.length() && i < word.length(); j++) {
      if (sign.charAt(j) == word.charAt(i)) {        //@ look
        i++;                                         //@ match
      }
    }
    return i == word.length();                       //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

bool canSpell(const string& word, const string& sign) {
  size_t i = 0;                                      //@ begin
  for (size_t j = 0; j < sign.size() && i < word.size(); j++) {
    if (sign[j] == word[i]) {                        //@ look
      i++;                                           //@ match
    }
  }
  return i == word.size();                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Only counts whether enough of each letter is there',
      js: `
function canSpell(word, sign) {
  const left = {};
  for (const c of sign) left[c] = (left[c] || 0) + 1;
  for (const c of word) {
    if (!left[c]) return false;
    left[c]--;
  }
  return true;
}
`,
    },
    {
      name: 'Looks for the word in one piece',
      js: `
function canSpell(word, sign) {
  return sign.includes(word);
}
`,
    },
    {
      name: 'Lets one letter of the sign serve twice',
      js: `
function canSpell(word, sign) {
  let from = 0;
  for (const c of word) {
    from = sign.indexOf(c, from);
    if (from < 0) return false;
  }
  return true;
}
`,
    },
    {
      name: 'Always takes the very first copy of a letter',
      js: `
function canSpell(word, sign) {
  let last = -1;
  for (const c of word) {
    const at = sign.indexOf(c);
    if (at <= last) return false;
    last = at;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the order', text: 'Counting letters tells you whether the word can be laid with them, as with loose tiles. Here they are screwed to the wall, and one that stands too far left is of no use.', wrong: 'Only counts whether enough of each letter is there', shows: { word: 'ten', sign: 'net' } },
    { title: 'Asking for one piece', text: 'Functions such as `includes` or `find` want the letters side by side. Here there may be gaps between them.', wrong: 'Looks for the word in one piece', shows: { word: 'cat', sign: 'coast' } },
    { title: 'Standing still after a match', text: 'After a letter was used, the search has to begin one place further. Otherwise a double letter in the word finds the same letter on the sign again.', wrong: 'Lets one letter of the sign serve twice', shows: { word: 'off', sign: 'of' } },
    { title: 'Searching from the start each time', text: 'A second a is not at the same place as the first. Search for each letter behind the one before, not from the beginning of the sign.', wrong: 'Always takes the very first copy of a letter', shows: { word: 'aba', sign: 'aba' } },
    { title: 'Stepping past the end of the word', text: 'Once all letters are found, there is no next one to compare with. Ask for `i < word.length` first, or stop there.' },
  ],
  questions: [
    { q: 'What is the difference between a subsequence and a substring?', a: 'A substring is one piece without gaps. A subsequence keeps the order but may leave letters out. Each substring is a subsequence, but not the other way round.' },
    { q: 'Why is it right to always take the first match?', a: 'Because it keeps the most open. Everything that comes behind a later copy also comes behind the first one, so nobody who waited could do better.' },
    { q: 'What if thousands of words are to be tested against one text?', a: 'Walking through the text for each of them adds up. Write down the places of each letter once, and find the next place by binary search. A word of n letters then costs n searches.' },
    { q: 'How do I find the longest word that is hidden in two texts?', a: 'That is another task, the longest common subsequence. There it is not clear which letters to take, and a table over both texts decides it.' },
    { q: 'Does it work with lists of numbers?', a: 'Yes. Nothing in the walk depends on letters, only on whether two things are equal.' },
  ],
  related: ['longest-common-subsequence', 'find-a-word-in-a-text', 'values-in-both-lists', 'first-and-last-place-of-a-value'],
}
