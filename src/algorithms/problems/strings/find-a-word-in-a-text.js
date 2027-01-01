const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
// The places where a word of m letters has room in a text of n
const room = (n, m) => (m === n ? 'only at place 0' : m === n - 1 ? 'at the places 0 and 1' : `at the places 0 to ${n - m}`)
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
  rank: 89,
  title: 'Find a word in a text',
  known: ['substring search', 'Knuth-Morris-Pratt', 'Rabin-Karp'],
  also: ['implement strStr', 'indexOf', 'KMP', 'string matching', 'needle in a haystack'],
  level: 'easy',
  sections: ['advanced-strings'],
  tags: ['string matching', 'rolling hash'],
  topics: ['kmp'],
  about: 'Give the place where a word first occurs in a longer text, or -1 if it is not in it.',

  task: [
    'You get a `text` and a `word`. Find the first place at which the word stands in the text: all its letters one after the other, without a gap.',
    'Return the place of its first letter, counted from 0. If the word is not in the text, return -1. The word may also be longer than the text. Upper and lower case are different letters.',
  ],
  call: {
    name: 'findWord',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 100000, most: 10 },
      word: { type: 'string', label: 'Word', least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int',
  },
  examples: [
    { in: { text: 'papapaya', word: 'papaya' }, out: 2, why: 'From place 2 on the text reads “papaya”. At place 0 it begins with “papa” too, but then comes p and not y.' },
    { in: { text: 'postbox', word: 'stop' }, out: -1, why: 'All four letters of “stop” are in the text, even side by side, but not in this order.' },
    { in: { text: 'tartar', word: 'tar' }, out: 0, why: 'The word occurs at place 0 and at place 3. The first one counts.' },
  ],
  limits: [
    { is: '1 to 100,000 letters in the text', so: 'One walk through the text is no problem, whatever is done with each letter.' },
    { is: '1 to 50,000 letters in the word', so: 'If at each place most of the word is compared, that makes 2.5 billion steps.' },
  ],
  hints: [
    'Lay the word under the text at place 0 and compare. If it does not fit, move it by one. When does this become slow?',
    'If four letters fit and the fifth does not, you know these four letters of the text already. Do you have to read them again?',
    'Look at the part that fitted. If it ends in the same way as the word begins, the word can be moved so that this end lies under the beginning.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' } },
    *steps({ text, word }) {
      const draw = (say, shift, top = {}, low = {}) => ({ say, text: { cells: text, tone: top }, word: { cells: word, shift, tone: low } })
      yield draw('You get a text and a word. Does the word occur in the text, and where?', 0)
      yield draw('At place 0 four letters fit, but then there is a p above and a y below. That does not count.', 0, { pair: range(0, 4), bad: [4] }, { pair: range(0, 4), bad: [4] })
      yield draw('At place 1 not even the first letter fits.', 1, { bad: [1] }, { bad: [0] })
      yield draw('At place 2 all six letters fit, one after the other.', 2, { good: range(2, 8) }, { good: range(0, 6) })
      yield draw('Asked for is the place where it begins: 2. If the word were not in the text, the answer would be -1.', 2, { good: range(2, 8) }, { good: range(0, 6) })
    },
  },
  cases: [
    { name: 'One letter each', in: { text: 'k', word: 'k' } },
    { name: 'The word is the whole text', in: { text: 'lamp', word: 'lamp' } },
    { name: 'The word is longer', in: { text: 'sun', word: 'sunny' } },
    { name: 'At the very end', in: { text: 'aacabaab', word: 'aab' } },
    { name: 'Nearly there, then at last', in: { text: 'aacaabaaab', word: 'aaab' } },
    { name: 'A false start inside a false start', in: { text: 'aabaabaaab', word: 'aabaaab' } },
    { name: 'Falling back more than once', in: { text: 'aacab', word: 'aab' } },
    { name: 'The same while reading the word', in: { text: 'aaabaabb', word: 'aaabb' } },
    { name: 'The same letters in another order', in: { text: 'cabcab', word: 'acb' } },
    { name: 'Capital letters', in: { text: 'an An', word: 'An' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 10)) {
    const text = r.word(n, r.pick(n > 20 ? ['aaab', 'abcd'] : ['ab', 'aab', 'aaabc'])), long = n > 20 ? n >> 4 : r.int(1, Math.min(n, 5))
    const from = r.int(n > 20 ? n >> 1 : 0, n - long)
    return { text, word: r.chance(n > 20 ? 0.7 : 0.4) ? text.slice(from, from + long) : r.word(n > 20 ? long : r.int(1, 5), 'aab') }
  },
  worst: (n) => ({ text: 'a'.repeat(n), word: `${'a'.repeat(Math.max(0, (n >> 1) - 1))}b` }),

  approaches: [
    {
      id: 'every-place',
      name: 'Try every place',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'The word has m letters and can lie at n − m + 1 places. Mostly the first or second letter already differs. But with long runs of equal letters, almost the whole word is compared at each place.',
      idea: [
        'Lay the word under the text, first at place 0, then at place 1, and so on. At each place compare letter by letter from the left.',
        'At the first letter that differs move the word on by one and start over. If the end of the word is reached, this is the place.',
      ],
      right: 'Every place where the word has room is tried, from left to right. A place is only given up when a letter differs, and then the word cannot be there. So the first place that passes is the first one there is.',
      use: 'For everyday texts this is hard to beat, and many standard libraries begin in the same way. It gets slow only when the text keeps looking like the word.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' } },
      *steps({ text, word }) {
        const n = text.length, m = word.length
        if (m <= n) yield { at: 'place', say: `The text has ${letters(n)}, the word has ${m}. So it can begin ${room(n, m)}. Further to the right it has no room.`, vars: {}, text: { cells: text }, word: { cells: word, shift: n - m, tone: { now: range(0, m) } } }
        for (let place = 0; place + m <= n; place++) {
          let k = 0
          const draw = (at, say, tone, vars = {}) => ({ at, say, vars: { place, k, ...vars }, text: { cells: text, at: { place }, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((j) => j + place)])) }, word: { cells: word, shift: place, tone } })
          while (k < m && text[place + k] === word[k]) {
            k++
            if (k < m) yield draw(k === 1 ? ['place', 'same', 'fit'] : ['same', 'fit'], k === 1 ? `Lay the word at place ${place}. The first letter fits, both are ${word[0]}.` : `${word[k - 1]} and ${word[k - 1]} fit as well. ${letters(k)} so far.`, { pair: range(0, k - 1), now: [k - 1] })
          }
          if (k === m) {
            yield draw(['same', 'fit', 'found'], `The last letter fits too. The whole word stands at place ${place}, that is the answer.`, { good: range(0, m) })
            return place
          }
          yield draw(k ? 'same' : ['place', 'same'], k ? `${text[place + k]} above and ${word[k]} below differ. ${k === 1 ? 'The one letter that fitted is' : `The ${k} letters that fitted are`} worth nothing now, the word moves on by one.` : `Lay the word at place ${place}. ${text[place]} and ${word[0]} differ at once, so move on.`, { gone: range(0, k), bad: [k] })
        }
        yield { at: 'none', say: m > n ? 'The word is longer than the text, so it cannot be in it. The answer is -1.' : 'There is no place left where the word would have room. The answer is -1.', text: { cells: text, at: {}, tone: { gone: range(0, n) } }, word: { cells: word, shift: 0, tone: {} } }
        return -1
      },
      code: {
        python: `
def find_word(text, word):
    n, m = len(text), len(word)
    for place in range(n - m + 1):                      #@ place
        k = 0
        while k < m and text[place + k] == word[k]:     #@ same
            k += 1                                      #@ fit
        if k == m:
            return place                                #@ found
    return -1                                           #@ none
`,
        js: `
function findWord(text, word) {
  const n = text.length, m = word.length;
  for (let place = 0; place + m <= n; place++) {        //@ place
    let k = 0;
    while (k < m && text[place + k] === word[k]) {      //@ same
      k++;                                              //@ fit
    }
    if (k === m) return place;                          //@ found
  }
  return -1;                                            //@ none
}
`,
        java: `
class Solution {
  static int findWord(String text, String word) {
    int n = text.length(), m = word.length();
    for (int place = 0; place + m <= n; place++) {      //@ place
      int k = 0;
      while (k < m && text.charAt(place + k) == word.charAt(k)) {   //@ same
        k++;                                            //@ fit
      }
      if (k == m) return place;                         //@ found
    }
    return -1;                                          //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int findWord(const string& text, const string& word) {
  int n = text.size(), m = word.size();
  for (int place = 0; place + m <= n; place++) {        //@ place
    int k = 0;
    while (k < m && text[place + k] == word[k]) {       //@ same
      k++;                                              //@ fit
    }
    if (k == m) return place;                           //@ found
  }
  return -1;                                            //@ none
}
`,
      },
    },
    {
      id: 'fingerprints',
      name: 'Compare fingerprints',
      time: 'O(n + m)', space: 'O(1)',
      cost: 'One step per letter for the first two fingerprints, then a fixed number of steps for each move. The letters themselves are compared only when two fingerprints are equal, which almost never happens by accident.',
      idea: [
        'Turn each piece of text into a number, its fingerprint: read the letters as digits of a large number and keep only the remainder after dividing by a prime. If the numbers of two pieces differ, the pieces differ too, so one comparison replaces m.',
        'When the piece moves on by one, its fingerprint need not be worked out anew. Take away the share of the letter that leaves, multiply by the base and add the letter that comes in.',
        'The drawing counts a as 1, b as 2 and so on, with the base 31 and the remainder by 101, so that the numbers stay short. The code uses a prime near a billion, where equal numbers for different pieces are very rare.',
      ],
      right: 'Equal pieces always have equal fingerprints, so the word cannot be missed. Different pieces can share one by chance, because there are more pieces than remainders. That is why the letters are compared once more before the place is returned. So the answer is right in any case, chance only touches the time.',
      use: 'When many words of the same length are searched at once: put all their fingerprints into a set and make a single walk.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' } },
      *steps({ text, word }) {
        const n = text.length, m = word.length, prime = 101, base = 31, code = (x) => x.charCodeAt(0) % 32
        const print = (t) => [...t].reduce((h, x) => (h * base + code(x)) % prime, 0)
        const wanted = print(word), low = (shift, tone = {}) => ({ cells: word, shift, tone })
        if (m > n) {
          yield { at: 'long', say: 'The word is longer than the text, so it cannot be in it. The answer is -1.', text: { cells: text }, word: low(0) }
          return -1
        }
        yield { at: 'first', say: `The word can begin ${room(n, m)}. Work out its fingerprint first. In this drawing “${word}” gives ${wanted}.`, vars: { wanted }, text: { cells: text }, word: low(n - m, { now: range(0, m) }) }
        let current = print(text.slice(0, m))
        yield { at: 'first', say: `The first piece of the text with ${letters(m)} is “${text.slice(0, m)}”. Its fingerprint is ${current}.`, vars: { wanted, current }, text: { cells: text, span: { piece: [0, m - 1] }, tone: { now: range(0, m) } }, word: low(0) }
        for (let place = 0; place + m <= n; place++) {
          const piece = text.slice(place, place + m), equal = current === wanted, good = piece === word
          const top = (tone) => ({ cells: text, at: { place }, span: { piece: [place, place + m - 1] }, tone: { gone: range(0, place), ...tone } })
          yield { at: equal && good ? ['look', 'found'] : 'look', say: !equal ? `${current} is not ${wanted}, so “${piece}” cannot be the word. No letter has to be compared.` : good ? `Both are ${current}. Compare the letters to be sure: they are equal, so the answer is ${place}.` : `Both are ${current}, but the letters differ. This was chance, so go on.`, vars: { place, wanted, current }, text: top(equal && good ? { good: range(place, place + m) } : { bad: range(place, place + m) }), word: low(place, equal && good ? { good: range(0, m) } : {}) }
          if (equal && good) return place
          if (place + m < n) {
            current = print(text.slice(place + 1, place + m + 1))
            yield { at: 'roll', say: `Move on by one: ${text[place]} leaves on the left, ${text[place + m]} comes in on the right. The fingerprint turns into ${current}.`, vars: { place, wanted, current }, text: { cells: text, at: { place }, span: { piece: [place + 1, place + m] }, tone: { gone: range(0, place), bad: [place], now: [place + m] } }, word: low(place + 1) }
          }
        }
        yield { at: 'none', say: 'The piece has reached the end of the text, and no fingerprint led to the word. The answer is -1.', vars: { wanted }, text: { cells: text, at: {}, span: {}, tone: { gone: range(0, n) } }, word: low(0) }
        return -1
      },
      code: {
        python: `
def find_word(text, word):
    n, m = len(text), len(word)
    if m > n:
        return -1                                                #@ long
    prime, base = 1000000007, 256
    wanted = current = 0
    high = pow(base, m - 1, prime)
    for i in range(m):
        wanted = (wanted * base + ord(word[i])) % prime          #@ first
        current = (current * base + ord(text[i])) % prime        #@ first
    for place in range(n - m + 1):
        if current == wanted and text.startswith(word, place):   #@ look
            return place                                         #@ found
        if place + m < n:
            current -= ord(text[place]) * high                   #@ roll
            current = (current * base + ord(text[place + m])) % prime   #@ roll
    return -1                                                    #@ none
`,
        js: `
function findWord(text, word) {
  const n = text.length, m = word.length;
  if (m > n) return -1;                                          //@ long
  const prime = 1000000007, base = 256;
  let wanted = 0, current = 0, high = 1;
  for (let i = 0; i < m; i++) {
    wanted = (wanted * base + word.charCodeAt(i)) % prime;       //@ first
    current = (current * base + text.charCodeAt(i)) % prime;     //@ first
    if (i > 0) high = (high * base) % prime;
  }
  for (let place = 0; place + m <= n; place++) {
    if (current === wanted && text.startsWith(word, place)) {    //@ look
      return place;                                              //@ found
    }
    if (place + m < n) {
      const share = (text.charCodeAt(place) * high) % prime;     //@ roll
      current = (current - share + prime) % prime;               //@ roll
      current = (current * base + text.charCodeAt(place + m)) % prime;   //@ roll
    }
  }
  return -1;                                                     //@ none
}
`,
        java: `
class Solution {
  static int findWord(String text, String word) {
    int n = text.length(), m = word.length();
    if (m > n) return -1;                                        //@ long
    long prime = 1000000007, base = 256;
    long wanted = 0, current = 0, high = 1;
    for (int i = 0; i < m; i++) {
      wanted = (wanted * base + word.charAt(i)) % prime;         //@ first
      current = (current * base + text.charAt(i)) % prime;       //@ first
      if (i > 0) high = high * base % prime;
    }
    for (int place = 0; place + m <= n; place++) {
      if (current == wanted && text.startsWith(word, place)) {   //@ look
        return place;                                            //@ found
      }
      if (place + m < n) {
        long share = text.charAt(place) * high % prime;          //@ roll
        current = (current - share + prime) % prime;             //@ roll
        current = (current * base + text.charAt(place + m)) % prime;   //@ roll
      }
    }
    return -1;                                                   //@ none
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int findWord(const string& text, const string& word) {
  int n = text.size(), m = word.size();
  if (m > n) return -1;                                          //@ long
  const long long prime = 1000000007, base = 256;
  long long wanted = 0, current = 0, high = 1;
  for (int i = 0; i < m; i++) {
    wanted = (wanted * base + (unsigned char)word[i]) % prime;   //@ first
    current = (current * base + (unsigned char)text[i]) % prime; //@ first
    if (i > 0) high = high * base % prime;
  }
  for (int place = 0; place + m <= n; place++) {
    if (current == wanted && text.compare(place, m, word) == 0) {   //@ look
      return place;                                              //@ found
    }
    if (place + m < n) {
      long long share = (unsigned char)text[place] * high % prime;   //@ roll
      current = (current - share + prime) % prime;               //@ roll
      current = (current * base + (unsigned char)text[place + m]) % prime;   //@ roll
    }
  }
  return -1;                                                     //@ none
}
`,
      },
    },
    {
      id: 'never-back',
      name: 'Never step back in the text',
      time: 'O(n + m)', space: 'O(m)',
      cost: 'The walk goes through the text once. `k` grows by at most one per letter, and every step back in the table makes it smaller, so there are no more steps back than letters. The table is built in the same way from the word.',
      idea: [
        'After “papa” the next letter does not fit. The first way throws these four letters away, although you know them. They end in “pa”, and the word begins with “pa”. So move the word until this beginning lies under that end, and two letters fit already.',
        'How far to fall back depends only on the word. Work it out beforehand: `border` says for each beginning of the word how long the longest proper start is that is also its end.',
        'Then walk through the text and keep `k`, the number of letters that fit. If the next letter does not fit, set `k` to the border of the part that did, until it fits or nothing is left.',
      ],
      right: 'At each moment `k` is the length of the longest beginning of the word that ends exactly here in the text. If the next letter does not fit, only shorter beginnings that also end here are left, and these are the borders of the part that fitted. They are tried from the longest to the shortest, so no possible start is skipped.',
      use: 'When the text comes in letter by letter and cannot be read again, or when the word repeats itself a lot.',
      views: { text: { type: 'row', label: 'text' }, word: { type: 'row', label: 'word' }, border: { type: 'row', label: 'border of each beginning of the word', index: false } },
      *steps({ text, word }) {
        const n = text.length, m = word.length, border = bordersOf(word)
        const table = (tone = {}, upTo = m) => ({ cells: border.slice(0, upTo), tone })
        const repeats = border.findIndex((b) => b > 0)
        if (m <= n) yield { at: 'table', say: `The word can begin ${room(n, m)}. Before the search, look at the word alone and build its table.`, text: { cells: text }, word: { cells: word, shift: n - m, tone: { now: range(0, m) } }, border: table() }
        yield { at: 'table', say: repeats < 0 ? 'No beginning of the word ends in the way it starts, so there are only zeros in the table.' : `“${word.slice(0, repeats + 1)}” begins and ends with ${word[0]}, so there stands a 1.`, text: { cells: text }, word: { cells: word, shift: 0, tone: repeats < 0 ? {} : { pair: [0, repeats] } }, border: table({ [repeats < 0 ? 'kept' : 'pair']: repeats < 0 ? range(0, m) : [repeats] }) }
        const top = Math.max(...border), at = border.indexOf(top)
        if (top > 1) yield { at: 'table', say: `“${word.slice(0, at + 1)}” begins and ends with “${word.slice(0, top)}”, so there stands a ${top}. The table is ready.`, word: { cells: word, shift: 0, tone: { pair: [...range(0, top), ...range(at + 1 - top, at + 1)] } }, border: table({ pair: [at] }) }
        let k = 0
        for (let i = 0; i < n; i++) {
          const x = text[i]
          const draw = (mark, say, top, low, line, vars = { i, k }) => ({ at: mark, say, vars, text: { cells: text, at: { i }, tone: { gone: range(0, i - k), ...top } }, word: { cells: word, shift: i - k, tone: low }, border: table(line) })
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield draw('back', `${x} does not fit, the word wants ${word[k]}. “${word.slice(0, k)}” fitted and has the border ${next}. ${next ? `So keep ${next}, and move the word.` : 'So nothing of it can be kept.'}`, { kept: range(i - k, i), bad: [i] }, { kept: range(0, next), gone: range(next, k), bad: [k] }, { pair: [k - 1] }, { i, k: next })
            k = next
          }
          if (x === word[k]) {
            const done = k + 1 === m, before = k
            yield { ...draw(done ? ['match', 'fit', 'found'] : ['match', 'fit'], done ? `${x} fits, and with it all ${letters(m)}. The word began at ${i} − ${m} + 1 = ${i - m + 1}.` : before ? `${x} fits. Now ${letters(k + 1)} of the word are right.` : `${x} is the first letter of the word. 1 letter fits.`, done ? { good: range(i - before, i + 1) } : { kept: range(i - before, i), now: [i] }, done ? { good: range(0, m) } : { kept: range(0, before), now: [before] }), vars: { i, k: k + 1 } }
            k++
            if (done) return i - m + 1
          } else yield draw('match', `${x} is not the first letter of the word, so nothing fits here. Go on.`, { bad: [i] }, { bad: [0] })
        }
        yield { at: 'none', say: `The text is over${k ? `, although ${k === 1 ? '1 letter' : `${k} letters`} still fitted` : ''}. The word is not in it, the answer is -1.`, text: { cells: text, at: {}, tone: { gone: range(0, n) } }, word: { cells: word, shift: 0, tone: {} } }
        return -1
      },
      code: {
        python: `
def find_word(text, word):
    m = len(word)
    border = [0] * m
    k = 0
    for i in range(1, m):
        while k > 0 and word[i] != word[k]:
            k = border[k - 1]
        if word[i] == word[k]:
            k += 1
        border[i] = k                          #@ table
    k = 0
    for i, letter in enumerate(text):
        while k > 0 and letter != word[k]:     #@ back
            k = border[k - 1]                  #@ back
        if letter == word[k]:                  #@ match
            k += 1                             #@ fit
        if k == m:
            return i - m + 1                   #@ found
    return -1                                  #@ none
`,
        js: `
function findWord(text, word) {
  const m = word.length;
  const border = new Array(m).fill(0);
  for (let i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;                              //@ table
  }
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    while (k > 0 && text[i] !== word[k]) {      //@ back
      k = border[k - 1];                        //@ back
    }
    if (text[i] === word[k]) k++;               //@ match fit
    if (k === m) return i - m + 1;              //@ found
  }
  return -1;                                    //@ none
}
`,
        java: `
class Solution {
  static int findWord(String text, String word) {
    int m = word.length();
    int[] border = new int[m];
    for (int i = 1, k = 0; i < m; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = border[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      border[i] = k;                            //@ table
    }
    int k = 0;
    for (int i = 0; i < text.length(); i++) {
      while (k > 0 && text.charAt(i) != word.charAt(k)) {   //@ back
        k = border[k - 1];                      //@ back
      }
      if (text.charAt(i) == word.charAt(k)) k++;   //@ match fit
      if (k == m) return i - m + 1;             //@ found
    }
    return -1;                                  //@ none
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int findWord(const string& text, const string& word) {
  int m = word.size();
  vector<int> border(m, 0);
  for (int i = 1, k = 0; i < m; i++) {
    while (k > 0 && word[i] != word[k]) k = border[k - 1];
    if (word[i] == word[k]) k++;
    border[i] = k;                              //@ table
  }
  int k = 0;
  for (int i = 0; i < (int)text.size(); i++) {
    while (k > 0 && text[i] != word[k]) {       //@ back
      k = border[k - 1];                        //@ back
    }
    if (text[i] == word[k]) k++;                //@ match fit
    if (k == m) return i - m + 1;               //@ found
  }
  return -1;                                    //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Starts the word over, but not the text',
      js: `
function findWord(text, word) {
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === word[k]) k++;
    else k = 0;
    if (k === word.length) return i - k + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Trusts the sum of the letter codes',
      js: `
function findWord(text, word) {
  const code = (x) => x.charCodeAt(0);
  let wanted = 0, sum = 0;
  for (const x of word) wanted += code(x);
  for (let i = 0; i < text.length; i++) {
    sum += code(text[i]);
    if (i >= word.length) sum -= code(text[i - word.length]);
    if (i >= word.length - 1 && sum === wanted) return i - word.length + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Leaves out the last place',
      js: `
function findWord(text, word) {
  for (let place = 0; place < text.length - word.length; place++) {
    if (text.startsWith(word, place)) return place;
  }
  return -1;
}
`,
    },
    {
      name: 'Falls back only once',
      js: `
function findWord(text, word) {
  const border = [0];
  for (let i = 1, k = 0; i < word.length; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;
  }
  let k = 0;
  for (let i = 0; i < text.length; i++) {
    if (k > 0 && text[i] !== word[k]) k = border[k - 1];
    if (text[i] === word[k]) k++;
    if (k === word.length) return i - k + 1;
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Starting the word over in the middle of the text', text: 'Setting `k` back to 0 and going on with the next letter forgets that the word may have begun inside the part that fitted. Either go back in the text as well, or fall back to the border.', wrong: 'Starts the word over, but not the text', shows: { text: 'aaab', word: 'aab' } },
    { title: 'Stopping one place too early', text: 'A word of m letters fits at the places 0 to n − m, the last one included. With `<` instead of `<=` a word at the very end is never found.', wrong: 'Leaves out the last place', shows: { text: 'sunrise', word: 'rise' } },
    { title: 'Taking equal fingerprints for equal words', text: 'A plain sum of letter codes is the same for all orders of the same letters. A better fingerprint makes such cases rare, but only comparing the letters makes the answer certain.', wrong: 'Trusts the sum of the letter codes', shows: { text: 'net', word: 'ten' } },
    { title: 'Falling back only once', text: 'The letter after the border may not fit either. Then the border of the border is next. So a `while` is needed here. With an `if` letters are counted as fitting that do not fit.', wrong: 'Falls back only once', shows: { text: 'aacab', word: 'aab' } },
  ],
  questions: [
    { q: 'Do I need this when every language has a search built in?', a: 'For your own programs take the built-in one, it is well tested and quick. Knowing the idea pays off when the task changes a little: counting overlapping copies, searching in a stream, finding repeats inside a word.' },
    { q: 'What is the border table good for apart from searching?', a: 'It tells how a text repeats itself. From its last entry you can read off whether a word consists of equal pieces, and with it you can find the largest overlap of two words.' },
    { q: 'Which way is the fastest in practice?', a: 'For ordinary text the first one, since most places are given up after one or two letters. The other two are safe against bad cases such as long runs of the same letter. If somebody makes a text slow on purpose, only the third stays fast: whoever knows the prime and the base of the second can make every fingerprint equal to that of the word.' },
    { q: 'How do I find all places and not only the first?', a: 'Do not return at a hit, but write the place down. In the third way set `k` to the last entry of the table afterwards, so that copies that overlap are found too.' },
    { q: 'Why a prime for the fingerprint?', a: 'With a prime the remainders spread evenly over all possible values. If base and divisor had a common factor, the first letters of a long word would lose their influence on the number.' },
  ],
  related: ['longest-border-of-every-beginning', 'is-one-word-a-turn-of-the-other', 'longest-palindrome-inside-a-text'],
}
