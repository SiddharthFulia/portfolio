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
// Tones of the second word, seen from the first one above it
const above = (tone, start, n) => Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((k) => k + start).filter((i) => i < n)]))

export default {
  rank: 577,
  title: 'Join two words with the largest overlap',
  known: ['suffix-prefix overlap'],
  also: ['portmanteau', 'merge two strings', 'compress words', 'shortest common superstring of two words'],
  level: 'medium',
  sections: ['advanced-strings'],
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'Write the second word after the first, so that its beginning covers as much of the end of the first word as it can.',

  task: [
    'Some made-up names are two words that share a few letters: `banana` and `anatomy` become `bananatomy`. The end of the first word is at the same time the beginning of the second, so these letters are written only once.',
    'You get `first` and `second`. Join them in this order with the largest possible overlap and return the result. The overlap may be a whole word. If no end of the first word is a beginning of the second, write one behind the other.',
    'The overlap has to reach the end of the first word. A copy of `second` somewhere in the middle of `first` does not help.',
  ],
  call: {
    name: 'joinWords',
    takes: {
      first: { type: 'string', label: 'First word', least: 1, upTo: 50000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      second: { type: 'string', label: 'Second word', least: 1, upTo: 50000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'string',
  },
  examples: [
    { in: { first: 'banana', second: 'anatomy' }, out: 'bananatomy', why: '“ana” is the end of one word and the beginning of the other. A single a would fit too, but three letters are more.' },
    { in: { first: 'postcard', second: 'card' }, out: 'postcard', why: 'The whole second word lies on the end of the first. Nothing is left to be added.' },
    { in: { first: 'scarf', second: 'car' }, out: 'scarfcar', why: '“car” is inside of “scarf”, but behind it comes an f. No end of “scarf” is a beginning of “car”.' },
  ],
  limits: [
    { is: '1 to 50,000 letters in each word', so: 'There are up to 50,000 possible overlaps. Comparing each one from its first letter on can take more than a billion steps.' },
  ],
  hints: [
    'Lay the second word under the first and push it to the right. How do you see that it lies well, and which of two good places has the larger overlap?',
    'Three letters fit, the fourth does not. You push the word on. Which of the letters in the first word do you know already?',
    'The letters that fitted are a beginning of the second word. So the second word alone tells how far it can be pushed without losing a place that works.',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first word' }, second: { type: 'row', label: 'second word' }, joined: { type: 'row', label: 'joined', index: false } },
    *steps({ first, second }) {
      const draw = (say, a = {}, b = {}, joined = '', c = {}) => ({ say, first: { cells: first, tone: a }, second: { cells: second, tone: b }, joined: { cells: joined, tone: c } })
      yield draw('Two words are to become one: “banana” in front and “anatomy” behind it.')
      yield draw('“banana” ends with a, and “anatomy” begins with a. This letter could be written once for both.', { pair: [5] }, { pair: [0] })
      yield draw('“ana” is an end of the first word and a beginning of the second as well. That saves three letters.', { good: [3, 4, 5] }, { good: [0, 1, 2] })
      yield draw('The other “ana” does not count. Behind it “banana” goes on with n, but “anatomy” with t.', { bad: [1, 2, 3] }, { bad: [0, 1, 2] })
      yield draw('Four letters do not fit: “nana” is not “anat”. So three is the largest overlap.', { bad: [2, 3, 4, 5] }, { bad: [0, 1, 2, 3] })
      yield draw('Return the joined word, with the shared letters written once: “bananatomy”.', { good: [3, 4, 5] }, { good: [0, 1, 2] }, 'bananatomy', { good: [3, 4, 5] })
    },
  },
  cases: [
    { name: 'One letter each, equal', in: { first: 'k', second: 'k' } },
    { name: 'One letter each, different', in: { first: 'k', second: 'm' } },
    { name: 'The first word begins the second', in: { first: 'rain', second: 'rainbow' } },
    { name: 'The same word twice', in: { first: 'papa', second: 'papa' } },
    { name: 'Nothing may stay after the c', in: { first: 'aabaaca', second: 'aabaacb' } },
    { name: 'Only in the middle of a longer word', in: { first: 'tomatosalad', second: 'to' } },
    { name: 'One letter is lost, the rest fits', in: { first: 'caaab', second: 'aabd' } },
    { name: 'Falling back twice at one letter', in: { first: 'xaabaac', second: 'aabaaac' } },
    { name: 'A whole copy, then a shorter end', in: { first: 'cocoaco', second: 'cocoa' } },
    { name: 'Everything fits but the last letter', in: { first: 'aaaab', second: 'aaaaa' } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const abc = r.pick(['ab', 'aab', 'abc'])
    if (n) { const shared = r.word(r.int(0, n), abc); return { first: r.word(n - shared.length, abc) + shared, second: shared + r.word(n - shared.length, abc) } }
    const shared = r.word(r.int(0, 5), abc)
    return { first: r.word(r.int(shared ? 0 : 1, 5), abc) + shared, second: shared + r.word(r.int(shared ? 0 : 1, 5), abc) }
  },
  worst: (n) => ({ first: `${'a'.repeat(n - 1)}b`, second: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'push-and-compare',
      name: 'Push the word on and compare anew',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n is the number of letters of the longer word. There are up to n places, and at each one up to n letters are compared from the beginning. Beside the answer only two numbers are kept.',
      idea: [
        'Lay the second word under the first. Compare from the left, up to the end of the first word. If all letters above each other are equal, this is the joint.',
        'If two differ, push the second word one place to the right and begin to compare anew. If it has been pushed out past the end, there is no overlap.',
        'When the first word is the longer one, begin so that both end at the same place. Further left the second word would not reach the end.',
      ],
      right: 'Each place stands for one overlap: from there to the end of the first word. The places are tried from left to right, so the overlaps go from long to short. The first one that fits is the longest.',
      use: 'For words as people write them. Most places fail at the first letter, so hardly anything is read twice.',
      views: { first: { type: 'row', label: 'first word' }, second: { type: 'row', label: 'second word, pushed to its place', index: false } },
      *steps({ first, second }) {
        const n = first.length, m = second.length
        let start = Math.max(0, n - m)
        const draw = (at, say, tone, vars = { start }) => ({ at, say, vars, first: { cells: first, at: { start }, tone: above(tone, start, n) }, second: { cells: second, shift: start, tone } })
        yield draw('begin', start ? `“${second}” has ${letters(m)}. Further left than place ${start} it would not reach the end of “${first}”, so begin there.` : `Lay “${second}” under the first letter of “${first}”. Wanted is the first place where all letters above each other are equal.`, {})
        while (start < n) {
          let k = 0
          while (start + k < n && first[start + k] === second[k]) k++
          if (start + k === n) break
          yield draw(k ? ['compare', 'fit', 'next'] : ['compare', 'next'], `Place ${start}: ${k ? `“${second.slice(0, k)}” fits, then ${first[start + k]} and ${second[k]} differ` : `the first letters ${first[start]} and ${second[0]} differ already`}. Push the word on by one${k > 1 ? ` and compare these ${k} letters anew` : ''}.`, { now: range(0, k), bad: [k] }, { start, k })
          start++
        }
        const k = n - start
        yield k ? draw(['compare', 'fit', 'joined'], `Place ${start}: “${second.slice(0, k)}” fits, and there the first word ends. This is the first place that works, so no overlap is larger.`, { good: range(0, k) }, { start, k })
          : { at: 'left', say: 'The word has been pushed out past the end. No place works, so nothing overlaps.', vars: { start }, first: { cells: first, at: { start }, tone: {} }, second: { cells: second, shift: start, tone: {} } }
        const all = first.slice(0, start) + second
        yield { at: 'done', say: `${start === n ? `Take the whole of “${first}”` : start ? `Take the first ${start === 1 ? 'letter' : `${start} letters`} of “${first}”` : 'Nothing of the first word is left in front'} and write “${second}” ${start ? 'behind it' : 'whole'}: “${all}”.`, vars: { start }, first: { cells: all, at: {}, tone: { good: range(start, n) } }, second: { cells: second, shift: start, tone: { good: range(0, k) } } }
        return all
      },
      code: {
        python: `
def join_words(first, second):
    n, m = len(first), len(second)
    start = max(0, n - m)                          #@ begin
    while start < n:                               #@ left
        k = 0
        while start + k < n and first[start + k] == second[k]:   #@ compare
            k += 1                                 #@ fit
        if start + k == n:
            break                                  #@ joined
        start += 1                                 #@ next
    return first[:start] + second                  #@ done
`,
        js: `
function joinWords(first, second) {
  const n = first.length, m = second.length;
  let start = Math.max(0, n - m);                  //@ begin
  while (start < n) {                              //@ left
    let k = 0;
    while (start + k < n && first[start + k] === second[k]) {   //@ compare
      k++;                                         //@ fit
    }
    if (start + k === n) break;                    //@ joined
    start++;                                       //@ next
  }
  return first.slice(0, start) + second;           //@ done
}
`,
        java: `
class Solution {
  static String joinWords(String first, String second) {
    int n = first.length(), m = second.length();
    int start = Math.max(0, n - m);                //@ begin
    while (start < n) {                            //@ left
      int k = 0;
      while (start + k < n && first.charAt(start + k) == second.charAt(k)) {   //@ compare
        k++;                                       //@ fit
      }
      if (start + k == n) break;                   //@ joined
      start++;                                     //@ next
    }
    return first.substring(0, start) + second;     //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

string joinWords(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  int start = max(0, n - m);                       //@ begin
  while (start < n) {                              //@ left
    int k = 0;
    while (start + k < n && first[start + k] == second[k]) {   //@ compare
      k++;                                         //@ fit
    }
    if (start + k == n) break;                     //@ joined
    start++;                                       //@ next
  }
  return first.substr(0, start) + second;          //@ done
}
`,
      },
    },
    {
      id: 'keep-what-fits',
      name: 'Push the word on and keep what still fits',
      time: 'O(n)', space: 'O(n)',
      cost: 'n is the number of letters of the longer word. Each letter of the first word is taken in once. A push makes `k` smaller, and `k` grows by one per letter at most, so there are fewer pushes than letters.',
      idea: [
        'Suppose “ana” fits and the next letter does not. The three letters above are known, they are “ana” too. Pushed on by one, the word would have an a under the n. Pushed on by two, its a lies under an a. So go there at once, and this a need not be read again.',
        'How much stays depends only on the second word. For each of its beginnings, `border` holds the length of the longest shorter piece that is both its start and its end.',
        'Read the first word letter by letter. `k` is the number of letters that fit up to here. If the next one does not fit, `k` falls to `border[k - 1]`, again and again until it fits or nothing is left. After the last letter `k` is the overlap.',
      ],
      right: 'After each letter `k` belongs to the leftmost place at which everything read so far fits. A place that is skipped would put the start of the second word under an end of the letters that fitted, and `border` says that these two differ. When the first word is over, the leftmost place that is left has the longest overlap.',
      use: 'When the words may be long and repeat themselves, as pieces of a genome do that have to be put together where they overlap.',
      views: { first: { type: 'row', label: 'first word' }, second: { type: 'row', label: 'second word, pushed to its place', index: false }, border: { type: 'row', label: 'letters that stay if the next one does not fit', index: false } },
      *steps({ first, second }) {
        const n = first.length, m = second.length, border = bordersOf(second), from = Math.max(0, n - m)
        let k = 0
        const draw = (at, i, say, tone, line = {}, size = k) => ({ at, say, vars: { i, k: size }, first: { cells: first, at: { i }, tone: above(tone, i - k, n) }, second: { cells: second, shift: i - k, tone }, border: { cells: border, shift: i - k, tone: line } })
        const most = range(0, m).reduce((a, j) => (border[j] > border[a] ? j : a), 0), piece = second.slice(0, most + 1)
        yield { at: 'table', say: border[most] ? `First look at “${second}” alone. “${piece}” begins and ends with “${second.slice(0, border[most])}”, so ${border[most] === 1 ? '1 letter' : `${border[most]} letters`} can stay after it. That is written below its last letter.` : `First look at “${second}” alone. None of its beginnings ends the way it starts, so nothing can ever stay: only zeros.`, vars: { k: 0 }, first: { cells: first, tone: {} }, second: { cells: second, shift: from, tone: border[most] ? { pair: [...range(0, border[most]), ...range(most + 1 - border[most], most + 1)] } : {} }, border: { cells: border, shift: from, tone: { now: border[most] ? [most] : range(0, m) } } }
        for (let i = from; i < n; i++) {
          const x = first[i]
          while (k && x !== second[k]) {
            const next = border[k - 1]
            yield draw('back', i, `${x} is not ${second[k]}. ${next ? `Of “${second.slice(0, k)}” the end “${second.slice(0, next)}” can stay. Push the word on by ${k - next}: ${next === 1 ? 'this letter fits' : 'these letters fit'} there without being read again.` : `Of “${second.slice(0, k)}” nothing can stay. Push the word on by ${k}, to the letter ${x}.`}`, { kept: range(0, k), bad: [k] }, { pair: [k - 1] })
            k = next
          }
          if (x === second[k]) {
            yield draw(['fit', 'grow'], i, `${x} fits. ${k ? `With the ${k === 1 ? 'one' : k} before it that makes ${k + 1} letters.` : 'One letter of the second word lies here now.'}`, { kept: range(0, k), now: [k] }, {}, k + 1)
            k++
          } else yield draw('fit', i, `${x} is not ${second[0]}, the first letter of the second word. ${i + 1 < n ? 'Push the word on by one.' : 'And it was the last letter.'}`, { bad: [0] })
        }
        const all = first + second.slice(k), start = n - k
        yield { at: 'done', say: k ? `The first word is over, and ${k === 1 ? 'the letter' : 'the letters'} “${second.slice(0, k)}” still fit${k === 1 ? 's' : ''}. ${k < m ? `Write only the rest “${second.slice(k)}” behind it: “${all}”.` : `Nothing is left to write: “${all}”.`}` : `The first word is over and nothing fits at its end. Write the whole second word behind it: “${all}”.`, vars: { k }, first: { cells: all, at: {}, tone: { good: range(start, n) } }, second: { cells: second, shift: start, tone: { good: range(0, k) } }, border: { cells: border, shift: start, tone: {} } }
        return all
      },
      code: {
        python: `
def join_words(first, second):
    n, m = len(first), len(second)
    border = [0] * m
    k = 0
    for i in range(1, m):
        while k > 0 and second[i] != second[k]:
            k = border[k - 1]
        if second[i] == second[k]:
            k += 1
        border[i] = k                              #@ table
    k = 0
    for i in range(max(0, n - m), n):
        while k > 0 and first[i] != second[k]:     #@ back
            k = border[k - 1]                      #@ back
        if first[i] == second[k]:                  #@ fit
            k += 1                                 #@ grow
    return first + second[k:]                      #@ done
`,
        js: `
function joinWords(first, second) {
  const n = first.length, m = second.length;
  const border = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && second[i] !== second[k]) k = border[k - 1];
    if (second[i] === second[k]) k++;
    border[i] = k;                                 //@ table
  }
  let k = 0;
  for (let i = Math.max(0, n - m); i < n; i++) {
    while (k > 0 && first[i] !== second[k]) {      //@ back
      k = border[k - 1];                           //@ back
    }
    if (first[i] === second[k]) k++;               //@ fit grow
  }
  return first + second.slice(k);                  //@ done
}
`,
        java: `
class Solution {
  static String joinWords(String first, String second) {
    int n = first.length(), m = second.length();
    int[] border = new int[m];
    for (int i = 1, k = 0; i < m; i++) {
      while (k > 0 && second.charAt(i) != second.charAt(k)) k = border[k - 1];
      if (second.charAt(i) == second.charAt(k)) k++;
      border[i] = k;                               //@ table
    }
    int k = 0;
    for (int i = Math.max(0, n - m); i < n; i++) {
      while (k > 0 && first.charAt(i) != second.charAt(k)) {   //@ back
        k = border[k - 1];                         //@ back
      }
      if (first.charAt(i) == second.charAt(k)) k++;   //@ fit grow
    }
    return first + second.substring(k);            //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

string joinWords(const string& first, const string& second) {
  int n = first.size(), m = second.size();
  vector<int> border(m, 0);
  for (int i = 1, k = 0; i < m; i++) {
    while (k > 0 && second[i] != second[k]) k = border[k - 1];
    if (second[i] == second[k]) k++;
    border[i] = k;                                 //@ table
  }
  int k = 0;
  for (int i = max(0, n - m); i < n; i++) {
    while (k > 0 && first[i] != second[k]) {       //@ back
      k = border[k - 1];                           //@ back
    }
    if (first[i] == second[k]) k++;                //@ fit grow
  }
  return first + second.substr(k);                 //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the shortest overlap',
      js: `
function joinWords(first, second) {
  for (let k = 1; k <= Math.min(first.length, second.length); k++) {
    if (first.endsWith(second.slice(0, k))) return first + second.slice(k);
  }
  return first + second;
}
`,
    },
    {
      name: 'Forgets that a whole word may be the overlap',
      js: `
function joinWords(first, second) {
  for (let k = Math.min(first.length, second.length) - 1; k > 0; k--) {
    if (first.endsWith(second.slice(0, k))) return first + second.slice(k);
  }
  return first + second;
}
`,
    },
    {
      name: 'Is content when the second word is inside the first',
      js: `
function joinWords(first, second) {
  if (first.includes(second)) return first;
  let k = Math.min(first.length, second.length);
  while (!first.endsWith(second.slice(0, k))) k--;
  return first + second.slice(k);
}
`,
    },
    {
      name: 'Begins with nothing after a letter that does not fit',
      js: `
function joinWords(first, second) {
  let k = 0;
  for (let i = Math.max(0, first.length - second.length); i < first.length; i++) {
    if (first[i] !== second[k]) k = 0;
    if (first[i] === second[k]) k++;
  }
  return first + second.slice(k);
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first overlap from the end', text: 'Whoever tries one letter, then two, then three and stops at the first that fits has the shortest overlap. Begin with the longest one, or remember the best.', wrong: 'Takes the shortest overlap', shows: { first: 'papa', second: 'papaya' } },
    { title: 'Leaving out the whole word', text: 'The overlap can be as long as the shorter word. Then one word is the beginning or the end of the other, and the longer one is the answer.', wrong: 'Forgets that a whole word may be the overlap', shows: { first: 'rain', second: 'rainbow' } },
    { title: 'Searching in the middle', text: 'A normal search for the second word also finds copies in the middle. But the second word has to come after the first one, so only a copy that reaches the end counts.', wrong: 'Is content when the second word is inside the first', shows: { first: 'scarf', second: 'car' } },
    { title: 'Throwing away what fits', text: 'After “ana” an n comes instead of the t. Setting `k` to 0 forgets that the last a is a beginning of the second word again. Then one letter is found in the end where three fit.', wrong: 'Begins with nothing after a letter that does not fit', shows: { first: 'banana', second: 'anatomy' } },
    { title: 'Reading the whole first word', text: 'If the first word is longer, a complete copy of the second can lie in the middle. Then `k` is as large as the word, and there is no letter `second[k]` to compare with. Beginning at place n − m avoids this, because only m letters are read.' },
  ],
  questions: [
    { q: 'What if the order of the words does not matter?', a: 'Then join them both ways and take the shorter result. The two overlaps have nothing to do with each other: “anatomy” and “banana” in this order share no letter at all.' },
    { q: 'Can I join more than two words like this?', a: 'If the order is given, yes, one after the other. If you may choose the order too, taking the largest overlap first does not always give the shortest text. Finding the best order is a much harder problem.' },
    { q: 'How is this different from searching a word in a text?', a: 'A search wants the whole word, anywhere. Here a beginning of the word is enough, but it has to lie at the very end. The walk is the same. Only the question at the end changes: not whether `k` was ever m, but what `k` is after the last letter.' },
    { q: 'Do I need the table if I have `endsWith`?', a: 'For words of a few hundred letters a loop with `endsWith` is fine. Each call compares up to k letters, so all calls together cost up to n² / 2 steps. For 50,000 letters that is more than a billion.' },
  ],
  related: ['find-a-word-in-a-text', 'longest-border-of-every-beginning', 'shortest-palindrome-by-adding-in-front'],
}
