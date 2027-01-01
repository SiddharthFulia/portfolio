const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const copies = (n) => (n === 1 ? '1 copy' : `${n} copies`)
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
  rank: 580,
  title: 'How many copies can be cut out',
  also: ['count non-overlapping occurrences', 'maximum number of disjoint substrings', 'str.count'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['greedy', 'string matching', 'dynamic programming'],
  topics: ['kmp', 'greedy-intervals'],
  about: 'A word is printed on a strip of cloth many times. Cut out as many whole copies as you can, no letter can be used twice.',

  task: [
    'Letters are printed on a `strip` of cloth, one after the other. You want to cut out pieces on which the `word` can be read, each in one piece and complete. A letter that has been cut out is gone, so two copies that share letters cannot both be had.',
    'Return the largest number of copies you can get out of the strip. It is 0 if the word does not stand on it, or if the word is longer than the strip.',
  ],
  call: {
    name: 'mostCopies',
    takes: {
      strip: { type: 'string', label: 'Strip', least: 1, upTo: 50000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'Word', least: 1, upTo: 25000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { strip: 'ppapapapa', word: 'papa' }, out: 2, why: 'The word stands at the places 1, 3 and 5. The middle copy shares letters with both others. Leave it, and you get two.' },
    { in: { strip: 'sunmoonsun', word: 'sun' }, out: 2, why: 'One at each end. They do not touch, so both can be cut out.' },
    { in: { strip: 'melon', word: 'lemon' }, out: 0, why: 'All five letters are there, but not in this order. Cutting out single letters does not count.' },
  ],
  limits: [
    { is: '1 to 50,000 letters on the strip', so: 'There may be thousands of copies that overlap. Trying out which ones to leave would never end.' },
    { is: '1 to 25,000 letters in the word', so: 'Comparing a long word at each place can take 600 million steps.' },
  ],
  hints: [
    'Go along the strip from the left until you meet the first copy. You can cut it out or leave it. What could be gained by leaving it?',
    'Suppose somebody leaves the first copy and takes one that overlaps with it. Which of the two ends first, and what does that mean for the rest of the strip?',
    'So take each copy as soon as you meet it, and go on behind it. How many letters of the next copy can you have read already at that moment?',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'strip' }, word: { type: 'row', label: 'word', index: false } },
    *steps({ strip, word }) {
      const draw = (say, tone = {}, shift = 0, low = {}) => ({ say, strip: { cells: strip, tone }, word: { cells: word, shift, tone: low } })
      yield draw('A strip with letters and a word. How many pieces with the word on them can be cut out?')
      yield draw('The word stands at place 1.', { pair: range(1, 5) }, 1, { pair: range(0, 4) })
      yield draw('It stands at place 3 too, and at place 5. That makes three places.', { pair: range(3, 7) }, 3, { pair: range(0, 4) })
      yield draw('But if the copy at 3 is cut out, the other two are spoilt: each of them loses two letters.', { bad: range(3, 7) }, 3, { bad: range(0, 4) })
      yield draw('The copies at 1 and at 5 share nothing. Both can be cut out.', { good: range(1, 9) }, 5, { good: range(0, 4) })
      yield draw('Return the largest number of copies: 2.', { good: range(1, 9) })
    },
  },
  cases: [
    { name: 'One letter each', in: { strip: 'k', word: 'k' } },
    { name: 'The word is longer than the strip', in: { strip: 'pan', word: 'panda' } },
    { name: 'The word is the whole strip', in: { strip: 'lamp', word: 'lamp' } },
    { name: 'All letters equal, one is left over', in: { strip: 'aaaaaaa', word: 'aaa' } },
    { name: 'Copies that touch', in: { strip: 'gogogo', word: 'go' } },
    { name: 'Neighbours share one letter', in: { strip: 'nananan', word: 'nan' } },
    { name: 'A copy begins in a false start', in: { strip: 'aaab', word: 'aab' } },
    { name: 'A false start that keeps nothing', in: { strip: 'aabaacabaacd', word: 'aabaacd' } },
    { name: 'Falling back twice at one letter', in: { strip: 'aacabaab', word: 'aab' } },
    { name: 'The copy begins late in a false start', in: { strip: 'cococoa', word: 'cocoa' } },
  ],
  large: [1000, 50000],
  random(r, n) {
    const long = n ?? r.int(1, 10), piece = r.word(n ? r.int(3, 20) : r.int(1, 4), 'aab')
    let strip = ''
    while (strip.length < long) strip += r.chance(0.7) ? piece : r.word(r.int(1, 3), 'ab')
    return { strip: strip.slice(0, long), word: r.chance(0.3) ? piece + piece.slice(0, n ? 9 : 2) : piece }
  },
  worst: (n) => ({ strip: 'a'.repeat(n), word: `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b` }),

  approaches: [
    {
      id: 'cut-it-or-leave-it',
      name: 'Try both: cut it or leave it',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'n is the number of letters on the strip, m that of the word. At each place up to m letters are compared. The table has one number for each place.',
      idea: [
        'Is it clever to take the first copy, or better to wait for another one? Whoever is not sure tries both. For this you have to know what the rest of the strip is worth. So begin at the end.',
        'Let `best[i]` be the most copies that the strip from place `i` on can give. If no copy begins at `i`, the letter is of no use, and the number is the same as for `i + 1`.',
        'If one begins there, there are two choices. Leave it: again `best[i + 1]`. Or cut it out: one copy, and then the rest behind it, `best[i + m]`. Take the larger number.',
      ],
      right: 'The letter at place i is either the first letter of a copy that is cut out or it is not. Both possibilities are looked at, and the rests are shorter strips whose numbers are known already. So nothing better can be missed.',
      use: 'When it is not clear which choice is right, or when the copies have different values. Then the first one is not always the best.',
      views: { strip: { type: 'row', label: 'strip' }, word: { type: 'row', label: 'word', index: false }, best: { type: 'row', label: 'most copies from this place on', index: false } },
      *steps({ strip, word }) {
        const n = strip.length, m = word.length, best = Array(n + 1).fill(0), known = Array(n + 1).fill('')
        const draw = (at, say, i, tone, shift, low, line) => ({ at, say, vars: i === null ? {} : { i }, strip: { cells: strip, at: { i }, tone }, word: { cells: word, shift, tone: low }, best: { cells: known, tone: line } })
        const first = Math.max(0, n - m + 1)
        for (const p of range(first, n + 1)) known[p] = 0
        yield draw('begin', m > n ? `The word has ${letters(m)}, the strip only ${n}. Nothing can be cut out.` : `Begin at the end. ${m === 1 ? 'Behind the strip there is nothing: 0.' : `From place ${first} on fewer than ${m} letters are left, so nothing can be cut out there: 0.`}`, null, { gone: range(first, n) }, 0, {}, { now: range(first, n + 1) })
        for (let i = n - m; i >= 0; i--) {
          let k = 0
          while (k < m && strip[i + k] === word[k]) k++
          best[i] = best[i + 1]
          if (k < m) {
            known[i] = best[i]
            yield draw('leave', `Place ${i}: ${k ? `after ${letters(k)} ` : ''}${strip[i + k]} and ${word[k]} differ, no copy begins here. So it is the same as from place ${i + 1} on: ${best[i]}.`, i, { bad: [i + k] }, i, { bad: [k] }, { pair: [i + 1], now: [i] })
            continue
          }
          const cut = 1 + best[i + m], leave = best[i]
          best[i] = Math.max(cut, leave)
          known[i] = best[i]
          yield draw(['leave', 'cut'], `Place ${i}: a copy. Leave it, and you get ${leave}. Cut it out, and you get 1 + ${best[i + m]} = ${cut}. ${cut > leave ? 'Cutting is better' : 'Cutting is just as good'}: ${best[i]}.`, i, { good: range(i, i + m) }, i, { good: range(0, m) }, { pair: [i + 1, i + m], now: [i] })
        }
        yield { ...draw('end', `The number at place 0 is for the whole strip: ${copies(best[0])}.${best[0] ? ' Look back: leaving a copy was never better than cutting it out.' : ''}`, null, {}, 0, {}, { good: [0] }), strip: { cells: strip, at: {}, tone: {} } }
        return best[0]
      },
      code: {
        python: `
def most_copies(strip, word):
    n, m = len(strip), len(word)
    best = [0] * (n + 1)                             #@ begin
    for i in range(n - m, -1, -1):
        best[i] = best[i + 1]                        #@ leave
        k = 0
        while k < m and strip[i + k] == word[k]:
            k += 1
        if k == m:
            best[i] = max(best[i], 1 + best[i + m])  #@ cut
    return best[0]                                   #@ end
`,
        js: `
function mostCopies(strip, word) {
  const n = strip.length, m = word.length;
  const best = new Array(n + 1).fill(0);             //@ begin
  for (let i = n - m; i >= 0; i--) {
    best[i] = best[i + 1];                           //@ leave
    let k = 0;
    while (k < m && strip[i + k] === word[k]) k++;
    if (k === m) {
      best[i] = Math.max(best[i], 1 + best[i + m]);  //@ cut
    }
  }
  return best[0];                                    //@ end
}
`,
        java: `
class Solution {
  static int mostCopies(String strip, String word) {
    int n = strip.length(), m = word.length();
    int[] best = new int[n + 1];                     //@ begin
    for (int i = n - m; i >= 0; i--) {
      best[i] = best[i + 1];                         //@ leave
      int k = 0;
      while (k < m && strip.charAt(i + k) == word.charAt(k)) k++;
      if (k == m) {
        best[i] = Math.max(best[i], 1 + best[i + m]);   //@ cut
      }
    }
    return best[0];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mostCopies(const string& strip, const string& word) {
  int n = strip.size(), m = word.size();
  vector<int> best(n + 1, 0);                        //@ begin
  for (int i = n - m; i >= 0; i--) {
    best[i] = best[i + 1];                           //@ leave
    int k = 0;
    while (k < m && strip[i + k] == word[k]) k++;
    if (k == m) {
      best[i] = max(best[i], 1 + best[i + m]);       //@ cut
    }
  }
  return best[0];                                    //@ end
}
`,
      },
    },
    {
      id: 'take-the-first-one',
      name: 'Take the first copy at once',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'n letters on the strip, m in the word. After a copy m places are left out. In the worst case there is no copy at all, and at each place nearly the whole word is compared.',
      idea: [
        'Go along the strip from the left. When a copy begins at the place where you stand, cut it out at once and go on behind it. Otherwise go on by one place.',
        'Nothing is remembered and nothing is taken back. The question is only if that can be a mistake.',
      ],
      right: 'All copies are equally long, so the one that begins first also ends first. Take any best plan. If its first copy is not the first one on the strip, put the first one in its place. It ends earlier, so it does not touch the second copy of the plan, and the number stays the same. The rest of the strip can be argued in the same way.',
      use: 'Whenever all pieces are equally long and count the same. The built-in counting of many languages works like this.',
      views: { strip: { type: 'row', label: 'strip' }, word: { type: 'row', label: 'word', index: false }, later: { type: 'row', label: 'a later copy that overlaps', index: false } },
      *steps({ strip, word }) {
        const n = strip.length, m = word.length, done = []
        let i = 0, count = 0
        const none = { cells: '', shift: 0, tone: {} }
        const draw = (at, say, tone, low, more = {}) => ({ at, say, vars: { i, count }, strip: { cells: strip, at: { i }, tone: { gone: done, ...tone } }, word: { cells: word, shift: i, tone: low }, later: none, ...more })
        yield draw('begin', m > n ? `The word has ${letters(m)}, the strip only ${n}. There is nothing to cut out.` : 'Go from left to right and cut out each copy as soon as you meet it. Can it be wrong to be so quick?', {}, {}, { strip: { cells: strip, at: {}, tone: {} }, word: { cells: word, shift: 0, tone: {} } })
        while (i + m <= n) {
          let k = 0
          while (k < m && strip[i + k] === word[k]) k++
          if (k < m) {
            yield draw('next', `Place ${i}: ${k ? `${letters(k)} ${k === 1 ? 'fits' : 'fit'}, then ${strip[i + k]} and ${word[k]} differ` : `${strip[i]} is not ${word[0]}`}. No copy begins here, go on by one.`, { bad: [i + k] }, { bad: [k] })
            i++
            continue
          }
          count++
          yield draw('cut', `Place ${i}: a copy. Cut it out, that makes ${count}.`, { good: range(i, i + m) }, { good: range(0, m) })
          const next = range(i + 1, Math.min(i + m, n - m + 1)).find((j) => strip.startsWith(word, j))
          if (next !== undefined) {
            const early = n - i - m, late = n - next - m
            yield { ...draw('cut', `The copy at ${next} shares letters with it, so it is lost. No harm: it ends later and leaves ${late ? `only ${letters(late)}` : 'nothing'} behind it. Now ${early} ${early === 1 ? 'is' : 'are'} left${late ? `, and ${late === 1 ? 'that one is' : `those ${late} are`} among them` : ''}.`, { good: range(i, i + m) }, { good: range(0, m) }), later: { cells: word, shift: next, tone: { bad: range(0, i + m - next) } }, strip: { cells: strip, at: { i }, tone: { gone: [...done], good: range(i, i + m) }, span: early ? { 'left now': [i + m, n - 1, 'good'], ...(late ? { 'left then': [next + m, n - 1, 'bad'] } : {}) } : {} } }
          }
          done.push(...range(i, i + m))
          i += m
        }
        yield { ...draw('end', m > n ? 'The answer is 0.' : `${n - i > 0 ? `Only ${letters(n - i)} ${n - i === 1 ? 'is' : 'are'} left, too few for the word.` : 'The strip is over.'} The answer is ${count}.`, {}, {}), strip: { cells: strip, at: {}, tone: { good: done } }, word: { cells: word, shift: 0, tone: {} } }
        return count
      },
      code: {
        python: `
def most_copies(strip, word):
    n, m = len(strip), len(word)
    i = count = 0                                    #@ begin
    while i + m <= n:
        k = 0
        while k < m and strip[i + k] == word[k]:
            k += 1
        if k == m:
            count += 1                               #@ cut
            i += m                                   #@ cut
        else:
            i += 1                                   #@ next
    return count                                     #@ end
`,
        js: `
function mostCopies(strip, word) {
  const n = strip.length, m = word.length;
  let i = 0, count = 0;                              //@ begin
  while (i + m <= n) {
    let k = 0;
    while (k < m && strip[i + k] === word[k]) k++;
    if (k === m) {
      count++;                                       //@ cut
      i += m;                                        //@ cut
    } else {
      i++;                                           //@ next
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int mostCopies(String strip, String word) {
    int n = strip.length(), m = word.length();
    int i = 0, count = 0;                            //@ begin
    while (i + m <= n) {
      int k = 0;
      while (k < m && strip.charAt(i + k) == word.charAt(k)) k++;
      if (k == m) {
        count++;                                     //@ cut
        i += m;                                      //@ cut
      } else {
        i++;                                         //@ next
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int mostCopies(const string& strip, const string& word) {
  int n = strip.size(), m = word.size();
  int i = 0, count = 0;                              //@ begin
  while (i + m <= n) {
    int k = 0;
    while (k < m && strip[i + k] == word[k]) k++;
    if (k == m) {
      count++;                                       //@ cut
      i += m;                                        //@ cut
    } else {
      i++;                                           //@ next
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'read-each-letter-once',
      name: 'Take the first copy, read each letter once',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'n letters on the strip, m in the word. The strip is read once from left to right. `k` grows by one per letter at most, so it cannot fall back more often than that.',
      idea: [
        'The choice is the same, only the comparing gets quicker. Keep `k`, the number of letters of the word that fit up to here. If the next letter does not fit, part of what was read may still be the beginning of another copy. The table `border` says how much.',
        'When the word is complete, cut it out and set `k` to 0. The end of this copy may well look like the beginning of the next one. But these letters are gone, so nothing of them may be kept.',
      ],
      right: 'As long as nothing is cut, `k` is the longest beginning of the word that ends at this letter, so the first copy to become complete is the first one on the strip. After a cut the rest is a new, shorter strip, and on a new strip nothing has been read yet: k = 0.',
      use: 'For a long word that nearly fits at many places. For normal text the way before is just as fast.',
      views: { strip: { type: 'row', label: 'strip' }, word: { type: 'row', label: 'word', index: false }, border: { type: 'row', label: 'letters that stay if the next one does not fit', index: false } },
      *steps({ strip, word }) {
        const n = strip.length, m = word.length, border = bordersOf(word), whole = border[m - 1], done = []
        let k = 0, count = 0
        const draw = (at, say, i, tone, line = {}, size = k) => ({ at, say, vars: { i, k: size, count }, strip: { cells: strip, at: { i }, tone: { gone: done, ...Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((j) => j + i - k)])) } }, word: { cells: word, shift: i - k, tone }, border: { cells: border, shift: i - k, tone: line } })
        yield { at: 'table', say: `Look at the word alone first. Below each letter stands how many letters can stay if the word fits up to there and the next letter does not.`, vars: { k, count }, strip: { cells: strip, at: {}, tone: {} }, word: { cells: word, shift: 0, tone: {} }, border: { cells: border, shift: 0, tone: { now: range(0, m) } } }
        for (let i = 0; i < n; i++) {
          const x = strip[i]
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield draw('back', `${x} is not ${word[k]}. ${next ? `Of “${word.slice(0, k)}” the end “${word.slice(0, next)}” can stay and is not read again.` : `Of “${word.slice(0, k)}” nothing can stay.`}`, i, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }, next)
            k = next
          }
          if (x !== word[k]) { yield draw('fit', `${x} is not ${word[0]}, the first letter of the word. Read on.`, i, { bad: [0] }); continue }
          if (k + 1 < m) { yield draw(['fit', 'grow'], `${x} fits. ${letters(k + 1)} of the word ${k ? 'lie' : 'lies'} here now.`, i, { kept: range(0, k), now: [k] }, {}, k + 1); k++; continue }
          count++
          yield draw(['fit', 'grow', 'cut'], `${x} fits, and copy number ${count} is complete. Cut it out. ${whole ? `Its end “${word.slice(0, whole)}” would begin another copy, but it is gone. So k is 0, not ${whole}.` : 'Then k is 0 again.'}`, i, { good: range(0, m) }, {}, 0)
          done.push(...range(i + 1 - m, i + 1))
          k = 0
        }
        yield { at: 'end', say: `The strip is over${k ? `, and “${word.slice(0, k)}” is only a beginning` : ''}. The answer is ${count}.`, vars: { count }, strip: { cells: strip, at: {}, tone: { good: done } }, word: { cells: word, shift: 0, tone: {} }, border: { cells: border, shift: 0, tone: {} } }
        return count
      },
      code: {
        python: `
def most_copies(strip, word):
    m = len(word)
    border = [0] * m
    k = 0
    for i in range(1, m):
        while k > 0 and word[i] != word[k]:
            k = border[k - 1]
        if word[i] == word[k]:
            k += 1
        border[i] = k                                #@ table
    k = count = 0
    for letter in strip:
        while k > 0 and letter != word[k]:           #@ back
            k = border[k - 1]                        #@ back
        if letter == word[k]:                        #@ fit
            k += 1                                   #@ grow
        if k == m:
            count += 1                               #@ cut
            k = 0                                    #@ cut
    return count                                     #@ end
`,
        js: `
function mostCopies(strip, word) {
  const m = word.length;
  const border = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;                                   //@ table
  }
  let k = 0, count = 0;
  for (const letter of strip) {
    while (k > 0 && letter !== word[k]) {            //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter === word[k]) k++;                     //@ fit grow
    if (k === m) {
      count++;                                       //@ cut
      k = 0;                                         //@ cut
    }
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int mostCopies(String strip, String word) {
    int m = word.length();
    int[] border = new int[m];
    for (int i = 1, k = 0; i < m; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = border[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      border[i] = k;                                 //@ table
    }
    int k = 0, count = 0;
    for (int i = 0; i < strip.length(); i++) {
      char letter = strip.charAt(i);
      while (k > 0 && letter != word.charAt(k)) {    //@ back
        k = border[k - 1];                           //@ back
      }
      if (letter == word.charAt(k)) k++;             //@ fit grow
      if (k == m) {
        count++;                                     //@ cut
        k = 0;                                       //@ cut
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int mostCopies(const string& strip, const string& word) {
  int m = word.size();
  vector<int> border(m, 0);
  for (int i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] != word[k]) k = border[k - 1];
    if (word[i] == word[k]) k++;
    border[i] = k;                                   //@ table
  }
  int k = 0, count = 0;
  for (char letter : strip) {
    while (k > 0 && letter != word[k]) {             //@ back
      k = border[k - 1];                             //@ back
    }
    if (letter == word[k]) k++;                      //@ fit grow
    if (k == m) {
      count++;                                       //@ cut
      k = 0;                                         //@ cut
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts copies that share letters',
      js: `
function mostCopies(strip, word) {
  let count = 0;
  for (let i = 0; i + word.length <= strip.length; i++) {
    if (strip.startsWith(word, i)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Cuts the strip into pieces of the same length first',
      js: `
function mostCopies(strip, word) {
  let count = 0;
  for (let i = 0; i < strip.length; i += word.length) {
    if (strip.slice(i, i + word.length) === word) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Only counts if there are enough letters',
      js: `
function mostCopies(strip, word) {
  const number = (text, x) => [...text].filter((y) => y === x).length;
  return Math.min(...[...word].map((x) => Math.floor(number(strip, x) / number(word, x))));
}
`,
    },
    {
      name: 'Leaves out all letters that fitted before a difference',
      js: `
function mostCopies(strip, word) {
  let i = 0, count = 0;
  while (i < strip.length) {
    let k = 0;
    while (k < word.length && strip[i + k] === word[k]) k++;
    if (k === word.length) count++;
    i += Math.max(1, k);
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting every place where the word stands', text: 'That is another question. Copies that share a letter are counted there, but only one of them can be cut out.', wrong: 'Counts copies that share letters', shows: { strip: 'ababa', word: 'aba' } },
    { title: 'Cutting in a fixed grid', text: 'A copy may begin anywhere, not only at a multiple of its length. Put one letter in front of the strip, and the grid misses everything.', wrong: 'Cuts the strip into pieces of the same length first', shows: { strip: 'agogo', word: 'go' } },
    { title: 'Jumping too far after a difference', text: 'Behind a copy you may go on after its last letter. After a difference you may not: the letters that fitted can hold the beginning of a real copy.', wrong: 'Leaves out all letters that fitted before a difference', shows: { strip: 'aaab', word: 'aab' } },
    { title: 'Letting the table stay after a cut', text: 'Whoever sets `k` to the border of the whole word after a hit goes on with letters that are gone, and counts the copies that overlap. Here `k` has to be 0.' },
  ],
  questions: [
    { q: 'Would it work from the right as well?', a: 'Yes. From the other side the copy that begins last leaves the most room. You may get other places, but the number is the same, because both ways give the largest one.' },
    { q: 'When is taking the first one wrong?', a: 'When the pieces are not all equally long or not all worth the same. With two words of different length, a short one at the front can spoil a long one, and it depends on the prices which is better. Then you have to try both, as in the first way.' },
    { q: 'What has this to do with planning appointments?', a: 'It is the same thought. Each copy is an appointment with a beginning and an end, and as many as possible should take place. There too the one that ends first is always a good choice.' },
    { q: 'What do the built-in functions count?', a: '`count` of a text in Python counts from left to right without overlaps, so it gives exactly this number. The same goes for splitting the strip at the word: it gives one piece more than there are copies. In Java write `split(word, -1)` for that, or empty pieces at the end are left out.' },
    { q: 'What if the letters behind a cut are glued together?', a: 'Then new copies may form at the seam, and it is another task. If you always cut the first copy, glue the strip and go on, a stack does it. That does not always give the largest number.' },
  ],
  related: ['how-often-does-a-word-occur', 'most-ranges-without-overlap', 'find-a-word-in-a-text'],
}
