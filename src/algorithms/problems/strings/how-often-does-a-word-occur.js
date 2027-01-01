const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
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
  rank: 213,
  title: 'How often does a word occur',
  known: ['Knuth-Morris-Pratt'],
  also: ['count occurrences of a substring', 'KMP', 'overlapping matches', 'count pattern in text'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['string matching', 'counting'],
  topics: ['kmp'],
  about: 'Count all places in a text where a word begins, also when two copies of the word overlap.',

  task: [
    'A cuckoo calls, and somebody writes the sounds down as one long `text`. How often is a certain `word` in it?',
    'Return the number of places at which the word begins: from there on the text has all its letters, one after the other. Two copies may share letters, and then both count. If the word is nowhere, or longer than the text, return 0.',
  ],
  call: {
    name: 'countWord',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      word: { type: 'string', label: 'Word', least: 1, upTo: 50000, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { text: 'cococoa', word: 'coco' }, out: 2, why: 'It begins at place 0 and at place 2. The two copies share the letters at the places 2 and 3.' },
    { in: { text: 'sandhand', word: 'and' }, out: 2, why: 'At place 1 and at the very end, at place 5.' },
    { in: { text: 'river', word: 'rivers' }, out: 0, why: 'The word has one letter more than the text, so there is no room for it.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in the text', so: 'Looking at each letter a few times is no problem.' },
    { is: '1 to 50,000 letters in the word', so: 'If both consist of the same letter, comparing the whole word at each place makes 2.5 billion steps.' },
  ],
  hints: [
    'Begin with the plain way: lay the word under each place and compare. What happens with a copy that begins inside another one?',
    'You have found “coco”. Its last two letters are “co”, and that is how the word begins. Do you have to read them again?',
    'So after a hit, and after a letter that does not fit, keep the longest end that is also a beginning of the word. This number can be worked out for the word alone.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' } },
    *steps({ text, word }) {
      const draw = (say, shift, tone = {}) => ({ say, text: { cells: text, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((k) => k + shift)])) }, word: { cells: word, shift, tone } })
      yield draw('You get a text and a word. At how many places of the text does the word begin?', 0)
      yield draw('From place 0 on the text reads “coco”. That is the first copy.', 0, { good: range(0, 4) })
      yield draw('At place 1 stands o, but the word begins with c. So no copy begins here.', 1, { bad: [0] })
      yield draw('From place 2 on it reads “coco” again. Half of it belongs to the first copy, and still it counts.', 2, { good: range(0, 4) })
      yield draw('From place 3 on only four letters are left, and the first one does not fit.', 3, { bad: [0] })
      yield { say: 'Asked for is the number of places: 2.', text: { cells: text, tone: { good: [0, 2] } }, word: { cells: word, shift: 0, tone: {} } }
    },
  },
  cases: [
    { name: 'One letter each', in: { text: 'k', word: 'k' } },
    { name: 'The word is the whole text', in: { text: 'lamp', word: 'lamp' } },
    { name: 'The word is longer', in: { text: 'no', word: 'noon' } },
    { name: 'All letters equal', in: { text: 'aaaaaa', word: 'aaa' } },
    { name: 'One letter, many times', in: { text: 'banana', word: 'a' } },
    { name: 'The start of a copy inside a false start', in: { text: 'aaabaaab', word: 'aab' } },
    { name: 'Falling back twice at one letter', in: { text: 'aacab', word: 'aab' } },
    { name: 'Too little is left of a run', in: { text: 'aabaa', word: 'aaa' } },
    { name: 'Falling back inside the word', in: { text: 'ccccdccd', word: 'cccd' } },
    { name: 'A copy that begins in a false one', in: { text: 'tototem', word: 'totem' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 9)) {
    const text = r.word(n, r.pick(['ab', 'aab', 'aaab'])), long = Math.min(n, r.int(1, 4))
    const from = r.int(0, n - long)
    return { text, word: r.chance(0.7) ? text.slice(from, from + long) : r.word(r.int(1, 5), 'aab') }
  },
  worst: (n) => ({ text: 'a'.repeat(n), word: 'a'.repeat(Math.max(1, n >> 1)) }),

  approaches: [
    {
      id: 'every-place',
      name: 'Try every place',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'n letters in the text, m in the word. There are n − m + 1 places, and at each up to m letters are compared. If all letters are equal, it is always m.',
      idea: [
        'Lay the word under the text at place 0, then at place 1, and so on, as long as it has room. At each place compare from the left.',
        'If all letters fit, add one. In any case go on with the very next place, also after a hit, because the next copy may begin inside this one.',
      ],
      right: 'A copy of the word needs a place with room for all its letters, and each such place is tried. A place counts exactly when no letter differs. So nothing is missed, and no place counts twice.',
      use: 'For normal text and short words. Most places fail at the first letter, so it is nearly as quick as one walk.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' } },
      *steps({ text, word }) {
        const n = text.length, m = word.length
        let count = 0
        yield { at: 'begin', say: m > n ? `The word has ${m} letters, the text only ${n}. There is no place to try.` : `The word has room at ${n - m + 1 === 1 ? 'one place' : `${n - m + 1} places`}. Try ${n === m ? 'it' : 'them one after the other'}.`, vars: { count }, text: { cells: text }, word: { cells: word, shift: 0, tone: {} } }
        for (let place = 0; place + m <= n; place++) {
          let k = 0
          while (k < m && text[place + k] === word[k]) k++
          const good = k === m, tone = good ? { good: range(0, m) } : { gone: range(0, k), bad: [k] }
          if (good) count++
          yield { at: good ? ['compare', 'grow', 'hit'] : k ? ['compare', 'grow'] : ['zero', 'compare'], say: good ? `Place ${place}: all ${m === 1 ? 'is well, the one letter fits' : `${m} letters fit`}. That is copy number ${count}.` : `Place ${place}: ${k ? `${k === 1 ? '1 letter fits' : `${k} letters fit`}, then` : 'already here'} ${text[place + k]} and ${word[k]} differ. Go on with the next place.`, vars: { place, k, count }, text: { cells: text, at: { place }, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((j) => j + place)])) }, word: { cells: word, shift: place, tone } }
        }
        yield { at: 'end', say: m > n ? 'So the answer is 0.' : `Further to the right the word has no room. The answer is ${count}.`, vars: { count }, text: { cells: text, at: {}, tone: {} }, word: { cells: word, shift: 0, tone: {} } }
        return count
      },
      code: {
        python: `
def count_word(text, word):
    n, m = len(text), len(word)
    count = 0                                       #@ begin
    for place in range(n - m + 1):
        k = 0 #@ zero
        while k < m and text[place + k] == word[k]:   #@ compare
            k += 1 #@ grow
        if k == m:
            count += 1                              #@ hit
    return count                                    #@ end
`,
        js: `
function countWord(text, word) {
  const n = text.length, m = word.length;
  let count = 0;                                    //@ begin
  for (let place = 0; place + m <= n; place++) {
    let k = 0; //@ zero
    while (k < m && text[place + k] === word[k]) {  //@ compare
      k++; //@ grow
    }
    if (k === m) count++;                           //@ hit
  }
  return count;                                     //@ end
}
`,
        java: `
class Solution {
  static int countWord(String text, String word) {
    int n = text.length(), m = word.length();
    int count = 0;                                  //@ begin
    for (int place = 0; place + m <= n; place++) {
      int k = 0; //@ zero
      while (k < m && text.charAt(place + k) == word.charAt(k)) {   //@ compare
        k++; //@ grow
      }
      if (k == m) count++;                          //@ hit
    }
    return count;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int countWord(const string& text, const string& word) {
  int n = text.size(), m = word.size();
  int count = 0;                                    //@ begin
  for (int place = 0; place + m <= n; place++) {
    int k = 0; //@ zero
    while (k < m && text[place + k] == word[k]) {   //@ compare
      k++; //@ grow
    }
    if (k == m) count++;                            //@ hit
  }
  return count;                                     //@ end
}
`,
      },
    },
    {
      id: 'word-and-text-in-one-row',
      name: 'Write word and text into one row',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'The row has n + m + 1 signs. Each makes `k` grow by one at most, and each step back makes it smaller, so there cannot be more steps back than signs.',
      idea: [
        'Write the word, then a sign that occurs in no text, then the text. For each place of this row ask: how long is the longest end of the letters up to here that is also a beginning of the row? All letters up to here together do not count, so the first number is 0.',
        'This is the table of borders. If the next letter fits behind the `k` letters found so far, the number is `k + 1`. If not, take the border of these `k` letters and try again with it, until something fits or nothing is left.',
        'The row begins with the word. So wherever the number is `m`, a copy of the word ends. Count these places.',
      ],
      right: 'The number at a place is the longest beginning of the row that ends there and is shorter than everything up to there. Because of the sign `#` no beginning longer than the word can come up again, so the number is never above m. If a copy of the word ends at a place, the number there is at least m, so it is exactly m. And if it is m, a copy ends there. The places with m and the copies are the same thing.',
      use: 'When you have a function for the table of borders already. Then the search is one line more.',
      views: { row: { type: 'row', label: 'word, #, text' }, border: { type: 'row', label: 'letters that are the same as the beginning', index: false } },
      *steps({ text, word }) {
        const row = `${word}#${text}`, m = word.length, border = [0]
        let k = 0, count = 0
        yield { at: 'join', say: `Write “${word}”, then #, then the text. Wanted below each letter: how many letters that end here, but not all so far, are also the beginning of the row.`, vars: { count }, row: { cells: row, tone: { now: range(0, m) } }, border: { cells: border } }
        for (let i = 1; i < row.length; i++) {
          const x = row[i], tried = []
          while (k && x !== row[k]) { tried.push(row.slice(0, k)); k = border[k - 1] }
          const fits = x === row[k], before = k
          if (fits) k++
          border.push(k)
          const hit = k === m
          if (hit) count++
          const list = tried.map((t) => `“${t}”`).join(', nor behind ')
          const say = x === '#' ? 'The sign # fits nowhere, so the number is 0. Now the text begins.'
            : fits ? `${x} ${tried.length ? `does not fit behind ${list}. It fits ` : 'fits '}${before ? `behind “${row.slice(0, before)}”` : 'as the first letter'}, so ${k}.${hit ? ` That is the whole word: copy number ${count}.` : ''}`
              : tried.length ? `${x} does not fit behind ${list}, and it is not the first letter. So 0.` : `${x} is not the first letter of the word, so 0.`
          yield { at: [...(tried.length ? ['back'] : []), 'number', ...(fits ? ['fit'] : []), ...(hit ? ['hit'] : [])], say: say.length > 170 ? `${x} does not fit behind the ${tried.length} beginnings that end here. ${k ? `As the first letter it does, so ${k}.` : 'So 0.'}` : say, vars: { i, k, count }, row: { cells: row, at: { i }, tone: { [hit ? 'good' : 'pair']: [...range(0, k), ...range(i + 1 - k, i + 1)], ...(k ? {} : { bad: [i] }) } }, border: { cells: border, tone: { [hit ? 'good' : 'now']: [i] } } }
        }
        yield { at: 'end', say: `The number ${m} stands there ${count === 1 ? 'once' : `${count} times`}. So the answer is ${count}.`, vars: { count }, row: { cells: row, at: {}, tone: {} }, border: { cells: border, tone: { good: range(0, border.length).filter((i) => border[i] === m) } } }
        return count
      },
      code: {
        python: `
def count_word(text, word):
    row = word + "#" + text                         #@ join
    border = [0] * len(row)
    k = count = 0
    for i in range(1, len(row)):
        while k > 0 and row[i] != row[k]:           #@ back
            k = border[k - 1]                       #@ back
        if row[i] == row[k]:                        #@ number
            k += 1                                  #@ fit
        border[i] = k
        if k == len(word):
            count += 1                              #@ hit
    return count                                    #@ end
`,
        js: `
function countWord(text, word) {
  const row = word + '#' + text;                    //@ join
  const border = new Array(row.length).fill(0);
  let k = 0, count = 0;
  for (let i = 1; i < row.length; i++) {
    while (k > 0 && row[i] !== row[k]) {            //@ back
      k = border[k - 1];                            //@ back
    }
    if (row[i] === row[k]) k++;                     //@ number fit
    border[i] = k;
    if (k === word.length) count++;                 //@ hit
  }
  return count;                                     //@ end
}
`,
        java: `
class Solution {
  static int countWord(String text, String word) {
    char[] row = (word + "#" + text).toCharArray();   //@ join
    int[] border = new int[row.length];
    int k = 0, count = 0;
    for (int i = 1; i < row.length; i++) {
      while (k > 0 && row[i] != row[k]) {           //@ back
        k = border[k - 1];                          //@ back
      }
      if (row[i] == row[k]) k++;                    //@ number fit
      border[i] = k;
      if (k == word.length()) count++;              //@ hit
    }
    return count;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countWord(const string& text, const string& word) {
  string row = word + "#" + text;                   //@ join
  int m = word.size(), length = row.size();
  vector<int> border(length, 0);
  int k = 0, count = 0;
  for (int i = 1; i < length; i++) {
    while (k > 0 && row[i] != row[k]) {             //@ back
      k = border[k - 1];                            //@ back
    }
    if (row[i] == row[k]) k++;                      //@ number fit
    border[i] = k;
    if (k == m) count++;                            //@ hit
  }
  return count;                                     //@ end
}
`,
      },
    },
    {
      id: 'go-on-from-the-border',
      name: 'After a hit go on from the border',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'The text is read once from left to right. `k` rises by one per letter at most, so it can fall back only as often. The table is as long as the word, not as the text.',
      idea: [
        'Only the numbers of the word are ever looked up, so only they have to be stored. Work out `border` for the word alone, then walk through the text and keep `k`, the number of letters of the word that fit up to here.',
        'If the next letter does not fit, set `k` back to the border of the part that did. This moves the word to the next place that still can work.',
        'If all `m` letters fit, count one and set `k` back to the border of the whole word. The end of this copy may be the beginning of the next.',
      ],
      right: 'At every letter `k` is the longest beginning of the word that ends here, but shorter than the whole word after a hit. A copy that begins inside another one starts with an end of it. This end is also a beginning of the word, so it is a border, and the longest border is kept. So the next copy, if there is one, is always among those that go on.',
      use: 'For long texts that repeat themselves, and for text that comes in bit by bit, since no letter is needed a second time.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' }, border: { type: 'row', label: 'border of each beginning of the word', index: false } },
      *steps({ text, word }) {
        const m = word.length, border = bordersOf(word), whole = border[m - 1]
        let k = 0, count = 0
        const table = (tone = {}) => ({ cells: border, tone })
        yield { at: 'table', say: whole ? `After a copy, how much of the next one is already read? “${word}” ends with “${word.slice(0, whole)}” and begins with it too, so ${whole === 1 ? '1 letter' : `${whole} letters`}.` : `After a copy, how much of the next one is already read? No end of “${word}” is a beginning of it, so nothing.`, vars: { count }, text: { cells: text }, word: { cells: word, shift: 0, tone: whole ? { pair: [...range(0, whole), ...range(m - whole, m)] } : {} }, border: table({ pair: [m - 1] }) }
        for (let i = 0; i < text.length; i++) {
          const x = text[i]
          const draw = (at, say, tone, line) => ({ at, say, vars: { i, k, count }, text: { cells: text, at: { i }, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((j) => j + i - k)])) }, word: { cells: word, shift: i - k, tone }, border: table(line) })
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield { ...draw('back', `${x} does not fit, here the word has ${word[k]}. Of “${word.slice(0, k)}” ${next ? `the end “${word.slice(0, next)}” can stay, so k falls to ${next}` : 'nothing can stay, so k falls to 0'}.`, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }), vars: { i, k: next, count } }
            k = next
          }
          if (x !== word[k]) { yield draw('fit', `${x} is not the first letter of the word. Read on.`, { bad: [0] }); continue }
          if (k + 1 < m) { yield { ...draw(['fit', 'grow'], `${x} fits. ${k ? `${k + 1} letters of the word end` : '1 letter of the word ends'} here.`, { kept: range(0, k), now: [k] }), vars: { i, k: k + 1, count } }; k++; continue }
          count++
          yield { ...draw(['fit', 'grow', 'hit'], `${x} fits, and the word is complete: copy number ${count}. ${whole ? `Its end “${word.slice(0, whole)}” may begin the next one, so k is ${whole} now and not 0.` : 'Its end begins no other copy, so k is 0 now.'}`, { good: range(0, m) }, { good: [m - 1] }), vars: { i, k: whole, count } }
          k = whole
        }
        yield { at: 'end', say: `The text is over. The word was complete ${count === 1 ? 'once' : `${count} times`}, so the answer is ${count}.`, vars: { count }, text: { cells: text, at: {}, tone: {} }, word: { cells: word, shift: 0, tone: {} }, border: table() }
        return count
      },
      code: {
        python: `
def count_word(text, word):
    m = len(word)
    border = [0] * m
    k = 0
    for i in range(1, m):
        while k > 0 and word[i] != word[k]:
            k = border[k - 1]
        if word[i] == word[k]:
            k += 1
        border[i] = k                               #@ table
    k = count = 0
    for letter in text:
        while k > 0 and letter != word[k]:          #@ back
            k = border[k - 1]                       #@ back
        if letter == word[k]:                       #@ fit
            k += 1                                  #@ grow
        if k == m:
            count += 1                              #@ hit
            k = border[m - 1]                       #@ hit
    return count                                    #@ end
`,
        js: `
function countWord(text, word) {
  const m = word.length;
  const border = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;                                  //@ table
  }
  let k = 0, count = 0;
  for (const letter of text) {
    while (k > 0 && letter !== word[k]) {           //@ back
      k = border[k - 1];                            //@ back
    }
    if (letter === word[k]) k++;                    //@ fit grow
    if (k === m) {
      count++;                                      //@ hit
      k = border[m - 1];                            //@ hit
    }
  }
  return count;                                     //@ end
}
`,
        java: `
class Solution {
  static int countWord(String text, String word) {
    int m = word.length();
    int[] border = new int[m];
    for (int i = 1, k = 0; i < m; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = border[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      border[i] = k;                                //@ table
    }
    int k = 0, count = 0;
    for (int i = 0; i < text.length(); i++) {
      char letter = text.charAt(i);
      while (k > 0 && letter != word.charAt(k)) {   //@ back
        k = border[k - 1];                          //@ back
      }
      if (letter == word.charAt(k)) k++;            //@ fit grow
      if (k == m) {
        count++;                                    //@ hit
        k = border[m - 1];                          //@ hit
      }
    }
    return count;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countWord(const string& text, const string& word) {
  int m = word.size();
  vector<int> border(m, 0);
  for (int i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] != word[k]) k = border[k - 1];
    if (word[i] == word[k]) k++;
    border[i] = k;                                  //@ table
  }
  int k = 0, count = 0;
  for (char letter : text) {
    while (k > 0 && letter != word[k]) {            //@ back
      k = border[k - 1];                            //@ back
    }
    if (letter == word[k]) k++;                     //@ fit grow
    if (k == m) {
      count++;                                      //@ hit
      k = border[m - 1];                            //@ hit
    }
  }
  return count;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes on behind the whole word after a hit',
      js: `
function countWord(text, word) {
  let count = 0, place = text.indexOf(word);
  while (place >= 0) {
    count++;
    place = text.indexOf(word, place + word.length);
  }
  return count;
}
`,
    },
    {
      name: 'Leaves out the last place where the word has room',
      js: `
function countWord(text, word) {
  let count = 0;
  for (let place = 0; place < text.length - word.length; place++) {
    if (text.startsWith(word, place)) count++;
  }
  return count;
}
`,
    },
    {
      name: 'Begins the word anew when a letter does not fit',
      js: `
function countWord(text, word) {
  const m = word.length, border = [0];
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;
  }
  let k = 0, count = 0;
  for (const letter of text) {
    if (letter === word[k]) k++;
    else k = letter === word[0] ? 1 : 0;
    if (k === m) { count++; k = border[m - 1]; }
  }
  return count;
}
`,
    },
    {
      name: 'Falls back only once for each letter',
      js: `
function countWord(text, word) {
  const m = word.length, border = [0];
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;
  }
  let k = 0, count = 0;
  for (const letter of text) {
    if (k > 0 && letter !== word[k]) k = border[k - 1];
    if (letter === word[k]) k++;
    if (k === m) { count++; k = border[m - 1]; }
  }
  return count;
}
`,
    },
  ],
  mistakes: [
    { title: 'Jumping over the copy that was found', text: 'The next copy may begin inside this one. Many built-in functions for counting jump over the whole word, so `count` in Python says 1 for “coco” in “cococoa”.', wrong: 'Goes on behind the whole word after a hit', shows: { text: 'aaaa', word: 'aa' } },
    { title: 'Stopping one place too early', text: 'With 8 letters in the text and 3 in the word the last place is 5, because 8 − 3 = 5. So the loop has to go up to and including n − m.', wrong: 'Leaves out the last place where the word has room', shows: { text: 'sandhand', word: 'and' } },
    { title: 'Forgetting what already fits', text: 'After “aa” comes a third a, but the word “aab” wants b. Whoever starts from the beginning now has only one a. In truth the last two letters are “aa”, and the b that follows completes the word.', wrong: 'Begins the word anew when a letter does not fit', shows: { text: 'aaab', word: 'aab' } },
    { title: 'Falling back with if and not with while', text: 'After one step back the letter may still not fit. Then the next shorter border has its turn. Without the loop `k` stays too large, and copies are counted that are not there.', wrong: 'Falls back only once for each letter', shows: { text: 'aacab', word: 'aab' } },
  ],
  questions: [
    { q: 'How do I count only copies that do not overlap?', a: 'After a hit go on behind the word, or set `k` to 0 and not to the border. Taking each copy as early as possible gives the largest number of separate copies.' },
    { q: 'Why does the sign between word and text matter?', a: 'Without it a number could get larger than the word, because beginning and end grow into each other. In “aaa” and “aaa” side by side the last number would be 5. With # it is never above m, so a hit is easy to see.' },
    { q: 'Can I use a regular expression?', a: 'A normal search does not find overlapping copies. With a lookahead such as `(?=coco)` it does, because nothing is used up. The time is then the same as trying every place.' },
    { q: 'What if I have many words to count?', a: 'Then the walk should be done once for all of them. The words go into a trie with ways back, which is the same idea as the border for more than one word. This is called Aho-Corasick.' },
    { q: 'How large can the answer be?', a: 'At most n − m + 1, one for each place with room. If there is more than one such place, that happens only when text and word consist of one and the same letter.' },
  ],
  related: ['find-a-word-in-a-text', 'longest-border-of-every-beginning', 'is-the-text-one-piece-repeated'],
}
