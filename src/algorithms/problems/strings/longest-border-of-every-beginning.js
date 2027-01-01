const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)

export default {
  rank: 90,
  title: 'Longest border of every beginning',
  known: ['prefix function', 'failure table'],
  also: ['longest proper prefix which is also suffix', 'LPS array', 'pi table', 'KMP table'],
  level: 'medium',
  sections: ['advanced-strings'],
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'For every beginning of a word, find how long the longest start of it is that is also its end.',

  task: [
    'Some words end in the way they start. “coco” starts with “co” and ends with “co”. Such a piece is called a border. It has to be shorter than the word itself, but the two copies may overlap.',
    'You get a `word`. Look at all its beginnings: the first letter, the first two letters, and so on up to the whole word. For each one, find the length of its longest border, or 0 if it has none. Return these numbers in a list.',
  ],
  call: {
    name: 'longestBorders',
    takes: { word: { type: 'string', label: 'Word', least: 1, upTo: 20000, most: 10 } },
    gives: 'int[]',
  },
  examples: [
    { in: { word: 'cocoacococ' }, out: [0, 0, 1, 2, 0, 1, 2, 3, 4, 3], why: 'The last number belongs to the whole word, which starts and ends with “coc”. The 4 before it belongs to “cocoacoco”, with “coco” on both sides.' },
    { in: { word: 'planet' }, out: [0, 0, 0, 0, 0, 0], why: 'The letter p does not come a second time. So no end can look like a start.' },
    { in: { word: 'aaaa' }, out: [0, 1, 2, 3], why: '“aaaa” starts with “aaa” and ends with “aaa”. The copies share two letters, and that is allowed.' },
  ],
  limits: [
    { is: '1 to 20,000 letters', so: 'Trying every length for every beginning can take hundreds of billions of steps. Each number must come out of the numbers before it.' },
  ],
  hints: [
    'Suppose “cocoacoco” has a border of 4 letters. Take the last letter off both copies. What do you know about “cocoacoc” now?',
    'So with one more letter the border grows by one at most. It grows if the new letter is the same as the one that follows the first copy.',
    'If it is not the same, a shorter border has to do. It is a start and an end of the longest border as well. Where have you written down its length?',
  ],
  asks: {
    views: { word: { type: 'row', label: 'word' }, border: { type: 'row', label: 'border of each beginning', index: false } },
    *steps({ word }) {
      const out = [0, 0, 1, 2, 0, 1, 2, 3, 4, 3]
      const draw = (say, upTo, tone = {}, known = upTo) => ({ say, word: { cells: word, tone: { ...tone, gone: range(upTo, word.length) } }, border: { cells: out.slice(0, known), tone: known ? { now: [known - 1] } : {} } })
      yield draw('You get a word and look at its beginnings: “c”, “co”, “coc” and so on, up to the whole word.', word.length, {}, 0)
      yield draw('Take “coc”. It starts with c and ends with c, so its border has 1 letter.', 3, { good: [0, 2] })
      yield draw('“coco” starts with “co” and ends with “co”. That makes 2.', 4, { good: [0, 1, 2, 3] })
      yield draw('“cocoa” ends with a. No shorter start of it has an a, so there is no border. Write 0.', 5, { bad: [4] })
      yield draw('“cocoacoco” starts and ends with “coco”. That makes 4.', 9, { good: [0, 1, 2, 3, 5, 6, 7, 8] })
      yield draw('For the whole word it is “coc”, so 3. The word itself does not count as its own border.', 10, { good: [0, 1, 2, 7, 8, 9] })
      yield { say: 'Asked for is the whole list, with one number for each beginning.', word: { cells: word, tone: {} }, border: { cells: out, tone: { good: range(0, 10) } } }
    },
  },
  cases: [
    { name: 'One letter', in: { word: 'm' } },
    { name: 'Two equal letters', in: { word: 'oo' } },
    { name: 'Two different letters', in: { word: 'ox' } },
    { name: 'Falling back twice', in: { word: 'aabaaacaabaa' } },
    { name: 'Falling back to nothing', in: { word: 'aabaac' } },
    { name: 'Falling back, then a fit', in: { word: 'abacabab' } },
    { name: 'The same piece three times', in: { word: 'tartartar' } },
    { name: 'Only the ends are equal', in: { word: 'window' } },
    { name: 'Capital letters', in: { word: 'AnanAn' } },
  ],
  large: [1000, 20000],
  random(r, n = r.int(1, 10)) {
    if (n < 5 || r.chance(0.4)) return { word: r.word(n, r.pick(['ab', 'aab', 'aaabc'])) }
    // one piece again and again, with a few letters changed
    const piece = r.word(r.int(1, n > 20 ? 40 : 4), 'aab'), word = [...piece.repeat(Math.ceil(n / piece.length)).slice(0, n)]
    word[r.int(n >> 1, n - 1)] = r.pick(['a', 'b', 'c'])
    return { word: word.join('') }
  },
  worst: (n) => ({ word: n < 3 ? 'a'.repeat(n) : `${'a'.repeat(n >> 1)}b${'a'.repeat(n - (n >> 1) - 1)}` }),

  approaches: [
    {
      id: 'every-length',
      name: 'Try every length',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n beginnings, each with up to n − 1 lengths, and comparing two pieces takes up to n steps. The list of answers is all that is kept.',
      idea: [
        'Take one beginning after the other. For each one try the lengths from the longest down: compare its first letters with its last letters, one by one.',
        'The first length at which both pieces are equal is the longest border. If no length works, the number is 0.',
      ],
      right: 'It follows the definition word by word. All lengths that are allowed are tried, and since the longest comes first, the first hit is the longest border.',
      use: 'As a check for a faster way on short words. For a long word it is hopeless.',
      views: { word: { type: 'row', label: 'word' }, front: { type: 'row', label: 'its first letters, laid under the end', index: false }, border: { type: 'row', label: 'border of each beginning', index: false } },
      *steps({ word }) {
        const n = word.length, border = [0]
        const draw = (i, size, tone, low, now) => ({ vars: { i, length: size }, word: { cells: word, tone: { ...tone, gone: range(i + 1, n) } }, front: { cells: word.slice(0, size), shift: i + 1 - size, tone: low }, border: { cells: [...border], tone: now ? { [now]: [border.length - 1] } : {} } })
        yield { at: 'start', say: `“${word[0]}” has only one letter, so there is nothing shorter to be its start and its end. Write 0.`, ...draw(0, 0, { now: [0] }, {}, 'now') }
        for (let i = 1; i < n; i++) {
          const all = word.slice(0, i + 1)
          let size = i
          while (size && !all.endsWith(word.slice(0, size))) size--
          if (size < i) {
            const more = range(size + 1, i).reverse()
            const which = more.length > 2 ? `the lengths ${more[0]} to ${more.at(-1)}` : more.length ? `the length${more.length > 1 ? 's' : ''} ${more.join(' and ')}` : ''
            const k = range(0, i).find((j) => word[j] !== word[1 + j])
            if (!size) border.push(0)
            yield { at: size ? 'try' : ['try', 'next'], say: `“${all}”: the first ${i === 1 ? 'letter' : `${i} letters`} and the last ${i === 1 ? 'one' : i} differ.${which ? ` So do ${which}.` : ''}${size ? '' : ' Write 0.'}`, ...draw(i, i, { pair: range(1, 1 + k), bad: [1 + k] }, { pair: range(0, k), bad: [k] }, size ? null : 'now') }
          }
          if (size) {
            border.push(size)
            const at = i + 1 - size
            yield { at: ['try', 'found'], say: size === 1 ? `“${all}” starts with ${word[0]} and ends with ${word[0]}. The border has 1 letter.` : `“${all}” starts and ends with “${word.slice(0, size)}”. The border has ${letters(size)}.`, ...draw(i, size, { good: range(at, i + 1) }, { good: range(0, size) }, 'good') }
          }
        }
        yield { at: 'done', say: `Every beginning has its number, from “${word[0]}” to the whole word.`, word: { cells: word, tone: {} }, front: { cells: '', shift: 0, tone: {} }, border: { cells: [...border], tone: { good: range(0, n) } } }
        return border
      },
      code: {
        python: `
def longest_borders(word):
    n = len(word)
    border = [0] * n                             #@ start
    for i in range(1, n):                        #@ next
        for length in range(i, 0, -1):           #@ try
            at, k = i + 1 - length, 0            #@ try
            while k < length and word[k] == word[at + k]:   #@ try
                k += 1
            if k == length:
                border[i] = length               #@ found
                break
    return border                                #@ done
`,
        js: `
function longestBorders(word) {
  const n = word.length;
  const border = new Array(n).fill(0);           //@ start
  for (let i = 1; i < n; i++) {                  //@ next
    for (let length = i; length > 0; length--) { //@ try
      const at = i + 1 - length;                 //@ try
      let k = 0;
      while (k < length && word[k] === word[at + k]) k++;   //@ try
      if (k === length) {
        border[i] = length;                      //@ found
        break;
      }
    }
  }
  return border;                                 //@ done
}
`,
        java: `
class Solution {
  static int[] longestBorders(String word) {
    int n = word.length();
    int[] border = new int[n];                   //@ start
    for (int i = 1; i < n; i++) {                //@ next
      for (int length = i; length > 0; length--) {   //@ try
        int at = i + 1 - length, k = 0;          //@ try
        while (k < length && word.charAt(k) == word.charAt(at + k)) k++;   //@ try
        if (k == length) {
          border[i] = length;                    //@ found
          break;
        }
      }
    }
    return border;                               //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& word) {
  int n = word.size();
  vector<int> border(n, 0);                      //@ start
  for (int i = 1; i < n; i++) {                  //@ next
    for (int length = i; length > 0; length--) { //@ try
      int at = i + 1 - length, k = 0;            //@ try
      while (k < length && word[k] == word[at + k]) k++;   //@ try
      if (k == length) {
        border[i] = length;                      //@ found
        break;
      }
    }
  }
  return border;                                 //@ done
}
`,
      },
    },
    {
      id: 'slide-a-copy',
      name: 'Slide a copy along',
      time: 'O(n²)', space: 'O(n)',
      cost: 'The copy lies at n − 1 different places. At each one it is compared until the first difference, and with many equal letters that is up to n steps.',
      idea: [
        'Lay a copy of the word under the word, moved to the right by one letter, then by two, and so on. Compare from the left end of the copy until two letters differ.',
        'All letters that fit tell something at once. If the first three letters of the copy fit, then three beginnings end there, and their borders have at least 1, 2 and 3 letters.',
        'A copy that has moved less far covers more of the same beginning. So the first copy that reaches a letter gives the longest border there, and a number once written stays.',
      ],
      right: 'A border of a beginning is the same as a copy that fits from its left end up to the last letter of this beginning. Every shift is tried, so no border is missed. The shifts go from small to large, so the first border found for a letter is the longest.',
      use: 'When you want to see the idea on paper, or for words of a few thousand letters. It also shows how a word lines up with itself, which is what the fastest way makes use of.',
      views: { word: { type: 'row', label: 'word' }, copy: { type: 'row', label: 'copy of the word, moved to the right', index: false }, border: { type: 'row', label: 'border of each beginning', index: false } },
      *steps({ word }) {
        const n = word.length, border = new Array(n).fill(0)
        yield { at: 'start', say: 'Write 0 for every beginning. A number will replace it when a copy fits.', word: { cells: word }, copy: { cells: word, shift: 0 }, border: { cells: [...border], tone: { now: range(0, n) } } }
        for (let shift = 1; shift < n; shift++) {
          let k = 0
          const fresh = []
          while (shift + k < n && word[shift + k] === word[k]) {
            if (!border[shift + k]) { border[shift + k] = k + 1; fresh.push(shift + k) }
            k++
          }
          const end = shift + k === n, news = fresh.map((p) => border[p])
          const written = news.length > 2 ? `Write ${news[0]} to ${news.at(-1)} below it` : `Write ${news.join(' and ')} below it`
          const say = !k ? `Moved by ${shift}: ${word[shift]} above and ${word[0]} below differ at once.`
            : `Moved by ${shift}: “${word.slice(0, k)}” fits${end ? ', and there the word ends' : `, then ${word[shift + k]} and ${word[k]} differ`}. ${!fresh.length ? `${k === 1 ? 'This place has' : 'These places have'} a longer border already.` : fresh.length < k ? `${written}. The places before have a longer border already.` : `${written}.`}`
          yield { at: k ? ['shift', 'fit'] : 'shift', say, vars: { shift, k }, word: { cells: word, tone: { good: range(shift, shift + k), bad: end ? [] : [shift + k] } }, copy: { cells: word.slice(0, n - shift), shift, tone: { good: range(0, k), bad: end ? [] : [k] } }, border: { cells: [...border], tone: { now: fresh } } }
        }
        yield { at: 'done', say: 'The copy has moved past the last letter. The list is complete.', word: { cells: word, tone: {} }, copy: { cells: '', shift: 0, tone: {} }, border: { cells: [...border], tone: { good: range(0, n) } } }
        return border
      },
      code: {
        python: `
def longest_borders(word):
    n = len(word)
    border = [0] * n                             #@ start
    for shift in range(1, n):                    #@ shift
        k = 0
        while shift + k < n and word[shift + k] == word[k]:   #@ shift
            if border[shift + k] == 0:           #@ fit
                border[shift + k] = k + 1        #@ fit
            k += 1
    return border                                #@ done
`,
        js: `
function longestBorders(word) {
  const n = word.length;
  const border = new Array(n).fill(0);           //@ start
  for (let shift = 1; shift < n; shift++) {      //@ shift
    let k = 0;
    while (shift + k < n && word[shift + k] === word[k]) {   //@ shift
      if (border[shift + k] === 0) {             //@ fit
        border[shift + k] = k + 1;               //@ fit
      }
      k++;
    }
  }
  return border;                                 //@ done
}
`,
        java: `
class Solution {
  static int[] longestBorders(String word) {
    int n = word.length();
    int[] border = new int[n];                   //@ start
    for (int shift = 1; shift < n; shift++) {    //@ shift
      int k = 0;
      while (shift + k < n && word.charAt(shift + k) == word.charAt(k)) {   //@ shift
        if (border[shift + k] == 0) {            //@ fit
          border[shift + k] = k + 1;             //@ fit
        }
        k++;
      }
    }
    return border;                               //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& word) {
  int n = word.size();
  vector<int> border(n, 0);                      //@ start
  for (int shift = 1; shift < n; shift++) {      //@ shift
    int k = 0;
    while (shift + k < n && word[shift + k] == word[k]) {   //@ shift
      if (border[shift + k] == 0) {              //@ fit
        border[shift + k] = k + 1;               //@ fit
      }
      k++;
    }
  }
  return border;                                 //@ done
}
`,
      },
    },
    {
      id: 'border-of-the-border',
      name: 'Try the border of the border',
      time: 'O(n)', space: 'O(n)',
      cost: 'With each letter `k` grows by one at most. Every step back makes it smaller, and it never falls below 0. So in the whole run there are fewer steps back than letters.',
      idea: [
        'Go through the word letter by letter and keep `k`, the length of the border so far. If the new letter is the same as the letter at place `k`, which follows the first copy, the border grows by one.',
        'If it is not, look for the next shorter border. It is a start of the old border and an end of it, so it is the longest border of the old border. That number is in the list already: `border[k - 1]`.',
        'Go on falling back until the new letter fits or nothing is left. Then write `k` down and take the next letter.',
      ],
      right: 'Take the last letter off a border, and a border of the word without its last letter remains. So only the borders of the part before can grow. Falling back visits exactly these, from the longest to the shortest. The first one that the new letter continues gives the longest new border.',
      use: 'Always, once you know it: it is short and fast. It is the first half of the search for a word in a text, and it shows whether a word repeats itself.',
      views: { word: { type: 'row', label: 'word' }, front: { type: 'row', label: 'start of the word, laid under the end', index: false }, border: { type: 'row', label: 'border of each beginning', index: false } },
      *steps({ word }) {
        const n = word.length, border = [0]
        const draw = (i, k, top, low, line = {}) => ({ word: { cells: word, at: { i }, tone: top }, front: { cells: word.slice(0, k + 1), shift: i - k, tone: low }, border: { cells: [...border], tone: line } })
        yield { at: 'start', say: 'The first letter alone has no border. Write 0. So far k, the length of the border, is 0.', vars: { i: 0, k: 0 }, word: { cells: word, at: { i: 0 }, tone: { now: [0] } }, front: { cells: '', shift: 0, tone: {} }, border: { cells: [0], tone: { now: [0] } } }
        let k = 0
        for (let i = 1; i < n; i++) {
          const x = word[i]
          let fell = false
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield { at: 'back', say: `${x} is not ${word[k]}, so “${word.slice(0, k)}” cannot grow. Its own border has ${letters(next)}, ${next ? `so try with “${word.slice(0, next)}”` : 'so nothing of it is left'}.`, vars: { i, k: next }, ...draw(i, k, { kept: range(i - k, i), bad: [i] }, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }) }
            k = next
            fell = true
          }
          const before = k, fits = x === word[k]
          if (fits) k++
          border.push(k)
          yield { at: fits ? ['fit', 'write'] : 'write', say: fits ? (before ? `${x} is the same as ${word[before]} at place ${before}. The border “${word.slice(0, before)}” grows to “${word.slice(0, k)}”: write ${k}.` : `${x} is the first letter of the word, so ${fell ? 'a new border begins' : 'a border begins'} here. Write 1.`) : `${x} is not the first letter ${word[0]}${fell ? ' either' : ''}, so no border ends here. Write 0.`, vars: { i, k }, ...draw(i, before, fits ? { good: range(i - before, i + 1) } : { bad: [i] }, fits ? { good: range(0, before + 1) } : { bad: [0] }, { now: [i] }) }
        }
        yield { at: 'done', say: `That was the last letter. The whole word has a border of ${letters(k)}.`, word: { cells: word, at: {}, tone: {} }, front: { cells: '', shift: 0, tone: {} }, border: { cells: [...border], tone: { good: range(0, n) } } }
        return border
      },
      code: {
        python: `
def longest_borders(word):
    n = len(word)
    border = [0] * n                             #@ start
    k = 0                                        #@ start
    for i in range(1, n):
        while k > 0 and word[i] != word[k]:      #@ back
            k = border[k - 1]                    #@ back
        if word[i] == word[k]:                   #@ fit
            k += 1                               #@ fit
        border[i] = k                            #@ write
    return border                                #@ done
`,
        js: `
function longestBorders(word) {
  const n = word.length;
  const border = new Array(n).fill(0);           //@ start
  let k = 0;                                     //@ start
  for (let i = 1; i < n; i++) {
    while (k > 0 && word[i] !== word[k]) {       //@ back
      k = border[k - 1];                         //@ back
    }
    if (word[i] === word[k]) k++;                //@ fit
    border[i] = k;                               //@ write
  }
  return border;                                 //@ done
}
`,
        java: `
class Solution {
  static int[] longestBorders(String word) {
    int n = word.length();
    int[] border = new int[n];                   //@ start
    int k = 0;                                   //@ start
    for (int i = 1; i < n; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) {   //@ back
        k = border[k - 1];                       //@ back
      }
      if (word.charAt(i) == word.charAt(k)) k++; //@ fit
      border[i] = k;                             //@ write
    }
    return border;                               //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& word) {
  int n = word.size();
  vector<int> border(n, 0);                      //@ start
  int k = 0;                                     //@ start
  for (int i = 1; i < n; i++) {
    while (k > 0 && word[i] != word[k]) {        //@ back
      k = border[k - 1];                         //@ back
    }
    if (word[i] == word[k]) k++;                 //@ fit
    border[i] = k;                               //@ write
  }
  return border;                                 //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Throws the whole border away',
      js: `
function longestBorders(word) {
  const border = [0];
  let k = 0;
  for (let i = 1; i < word.length; i++) {
    if (word[i] !== word[k]) k = 0;
    if (word[i] === word[k]) k++;
    border.push(k);
  }
  return border;
}
`,
    },
    {
      name: 'Falls back only once',
      js: `
function longestBorders(word) {
  const border = [0];
  let k = 0;
  for (let i = 1; i < word.length; i++) {
    if (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border.push(k);
  }
  return border;
}
`,
    },
    {
      name: 'Does not let the copies overlap',
      js: `
function longestBorders(word) {
  const border = [];
  for (let i = 0; i < word.length; i++) {
    let length = (i + 1) >> 1;
    while (word.slice(0, length) !== word.slice(i + 1 - length, i + 1)) length--;
    border.push(length);
  }
  return border;
}
`,
    },
    {
      name: 'Takes the shortest border',
      js: `
function longestBorders(word) {
  const border = [];
  for (let i = 0; i < word.length; i++) {
    let length = 1;
    while (length <= i && word.slice(0, length) !== word.slice(i + 1 - length, i + 1)) length++;
    border.push(length <= i ? length : 0);
  }
  return border;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting again from nothing', text: 'When the new letter does not fit, a shorter border may still go on. Setting `k` to 0 skips it. The next length to try is the border of the part that fitted.', wrong: 'Throws the whole border away', shows: { word: 'aabaaa' } },
    { title: 'An if where a while is needed', text: 'After one step back the new letter may still not fit. Then the next step back follows, until it fits or `k` is 0. With an `if` a letter is counted that does not belong there.', wrong: 'Falls back only once', shows: { word: 'aabaac' } },
    { title: 'Forbidding an overlap', text: 'A border only has to be shorter than the whole piece. In “ababa” the start “aba” and the end “aba” share the middle letter, and the border is 3.', wrong: 'Does not let the copies overlap', shows: { word: 'ababa' } },
    { title: 'Mixing up length and place', text: '`k` is a length. The letter that comes after a border of `k` letters stands at place `k`, and the number for the first `k` letters stands at `border[k - 1]`.' },
  ],
  questions: [
    { q: 'Why is the border of the border the next one to try?', a: 'The next shorter border is a start of the word and an end of the part read so far. Both lie inside the two copies of the longest border. So it is a start and an end of that copy, and the longest such piece is its border.' },
    { q: 'There is a loop inside a loop. How can this be linear?', a: 'Count the steps back over the whole run, not per letter. `k` goes up by one at most for each letter, so it goes up fewer than n times. It can only go down as often as it went up before.' },
    { q: 'What can I do with this list?', a: 'Search a word in a text without ever reading a letter of the text twice, find the shortest piece a word is made of, or count how often each beginning occurs in the word.' },
    { q: 'How do I get all borders of the word, not only the longest?', a: 'Follow the list: take the last number, then the number for the beginning of that length, and so on until 0. For “cocoacococ” that gives 3 and then 1.' },
  ],
  related: ['find-a-word-in-a-text', 'is-the-text-one-piece-repeated'],
}
