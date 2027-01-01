const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turned = (text) => [...text].reverse().join('')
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
const fromTheRight = (piece) => (piece ? `“${turned(piece)}”, which is “${piece}” from the right,` : 'nothing')

export default {
  rank: 214,
  title: 'Shortest palindrome by adding in front',
  known: ['longest palindromic prefix'],
  also: ['shortest palindrome', 'make a palindrome by prepending letters'],
  level: 'hard',
  sections: ['advanced-strings'],
  tags: ['string matching', 'rolling hash', 'two pointers'],
  topics: ['kmp'],
  about: 'Put as few letters as possible in front of a word so that it reads the same in both directions.',

  task: [
    'A sign across the street can be read from both sides. The `word` is painted already, and there is room for more letters only in front of it.',
    'Add as few letters as possible there, so that the whole sign reads the same from the left and from the right. Return the text of the finished sign. If the word reads the same already, return it as it is. There is always exactly one shortest answer.',
  ],
  call: {
    name: 'mirrorInFront',
    takes: { word: { type: 'string', label: 'Word', least: 1, upTo: 100000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { word: 'pepper' }, out: 'reppepper', why: '“pep” at the beginning mirrors itself. Only “per” still needs its mirror image, so “rep” comes in front.' },
    { in: { word: 'ananas' }, out: 'sananas', why: '“anana” reads the same from both sides, so one letter is enough.' },
    { in: { word: 'level' }, out: 'level', why: 'The word is a palindrome already. Nothing is added.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'Testing each beginning letter by letter can take more than a billion steps.' },
  ],
  hints: [
    'Lay the finished sign over the word. The new letters in front are the mirror image of the end of the word. What must be true of the letters that are not mirrored?',
    'They are a beginning of the word that is a palindrome by itself. The longer it is, the fewer letters are added.',
    'A beginning is a palindrome if it is also an end of the word written backwards. So look for the longest beginning of one text that is an end of another. Which table finds that?',
  ],
  asks: {
    views: { sign: { type: 'row', label: 'the sign' } },
    *steps({ word }) {
      const draw = (say, cells, tone = {}, span = {}) => ({ say, sign: { cells, tone, span } })
      yield draw('You get a word. Letters may be added in front of it, and nowhere else.', word, { kept: range(0, 6) })
      yield draw('Mirroring the whole word works always: here five letters are new. But it can be shorter.', `reppe${word}`, { now: range(0, 5), kept: range(5, 11) })
      yield draw('With “rep” in front the sign reads the same from both sides. Three letters are enough.', `rep${word}`, { now: range(0, 3), kept: range(3, 9) })
      yield draw('With “er” in front it does not: from the right the sign begins with r, from the left with e.', `er${word}`, { now: [0, 1], kept: range(2, 8), bad: [0, 7] })
      yield draw('Putting an r behind the word or taking letters away is not allowed.', `${word}r`, { kept: range(0, 6), bad: [6] })
      yield draw('Asked for is the whole sign with the fewest new letters: “reppepper”.', `rep${word}`, { good: range(0, 9) })
    },
  },
  cases: [
    { name: 'One letter', in: { word: 'k' } },
    { name: 'Two different letters', in: { word: 'no' } },
    { name: 'All letters equal', in: { word: 'aaaaa' } },
    { name: 'Only the last letter is in the way', in: { word: 'aaaab' } },
    { name: 'No letter comes twice', in: { word: 'cable' } },
    { name: 'The long palindrome is further back', in: { word: 'xabcdcba' } },
    { name: 'A short and a long beginning', in: { word: 'abacabad' } },
    { name: 'An even beginning', in: { word: 'abbaz' } },
    { name: 'Falling back twice at one letter', in: { word: 'abbabbababba' } },
    { name: 'The same in the table and in the walk', in: { word: 'aaabaabaabaa' } },
  ],
  large: [1000, 100000],
  random(r, n = r.int(1, 8)) {
    const half = r.word(Math.max(1, Math.floor(n * (0.2 + 0.05 * r.int(0, 6)))), r.pick(['ab', 'aab', 'abc']))
    if (r.chance(0.3)) return { word: r.word(n, 'ab') }
    return { word: (half + (r.chance(0.5) ? 'c' : '') + turned(half) + r.word(n, 'abc')).slice(0, n) }
  },
  worst: (n) => ({ word: `${'a'.repeat(n >> 1)}${'b'.repeat(n > 1 ? 1 : 0)}${'a'.repeat(Math.max(1, n - (n >> 1) - 1))}`.slice(0, n) }),

  approaches: [
    {
      id: 'longest-beginning-first',
      name: 'Try every beginning, the longest first',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n beginnings, and comparing the ends of one can take n / 2 steps. The worst words have long runs of one letter. Apart from the answer nothing is stored.',
      idea: [
        'The word stays at the end of the sign. So the sign is as short as possible when as much of the word as possible is its own mirror image, counted from the front.',
        'Try the whole word first, then the word without its last letter, and so on. To test a beginning, compare its outer letters and move inwards.',
        'What is left behind the first beginning that works is written backwards and put in front.',
      ],
      right: 'In the finished sign the new letters in front mirror the last letters of the word, one for one. What is not mirrored lies between them and mirrors itself, so it is a beginning of the word and a palindrome. The other way round, each such beginning gives a sign that works. So the longest one gives the shortest sign. One letter is a palindrome, so the search always ends.',
      use: 'For words of normal length. In everyday words the outer letters mostly differ at once.',
      views: { word: { type: 'row', label: 'word' } },
      *steps({ word }) {
        const n = word.length
        yield { at: 'begin', say: `Which beginning of “${word}” is its own mirror image? ${n > 1 ? 'Try the longest one first, the whole word.' : 'There is only one, the letter itself.'}`, vars: { length: n }, word: { cells: word } }
        for (let length = n; length > 0; length--) {
          let left = 0, right = length - 1
          while (left < right && word[left] === word[right]) { left++; right-- }
          const good = left >= right, piece = word.slice(0, length), pairs = range(0, left).flatMap((k) => [k, length - 1 - k])
          yield { at: pairs.length ? ['test', 'fit'] : 'test', say: good ? `“${piece}” ${length === 1 ? 'is a single letter, so it is its own mirror image' : 'reads the same from both sides'}. ${length === n ? 'It is the whole word already.' : 'All longer beginnings have failed, so this is the longest.'}` : `“${piece}”: ${left ? `${left === 1 ? 'the outer pair fits' : `${left} pairs fit`}, but then ` : ''}${word[left]} and ${word[right]} differ. Take one letter less.`, vars: { length }, word: { cells: word, span: { beginning: [0, length - 1] }, tone: good ? { good: range(0, length) } : { pair: pairs, bad: [left, right] } } }
          if (good) {
            const rest = word.slice(length), answer = turned(rest) + word
            yield { at: 'end', say: rest ? `“${rest}” is left over. Write it backwards in front: “${answer}”.` : `Nothing is left over, so nothing is added: “${answer}”.`, vars: { length }, word: { cells: word, span: {}, tone: { good: range(0, length), now: range(length, n) } } }
            return answer
          }
        }
        return word
      },
      code: {
        python: `
def mirror_in_front(word):
    length = len(word)                                  #@ begin
    while True:
        left, right = 0, length - 1                     #@ test
        while left < right and word[left] == word[right]:   #@ test
            left += 1                                   #@ fit
            right -= 1
        if left >= right:
            break
        length -= 1
    return word[length:][::-1] + word                   #@ end
`,
        js: `
function mirrorInFront(word) {
  let length = word.length;                             //@ begin
  while (true) {
    let left = 0, right = length - 1;                   //@ test
    while (left < right && word[left] === word[right]) {   //@ test
      left++;                                           //@ fit
      right--;
    }
    if (left >= right) break;
    length--;
  }
  const rest = [...word.slice(length)].reverse().join('');
  return rest + word;                                   //@ end
}
`,
        java: `
class Solution {
  static String mirrorInFront(String word) {
    int length = word.length();                         //@ begin
    while (true) {
      int left = 0, right = length - 1;                 //@ test
      while (left < right && word.charAt(left) == word.charAt(right)) {   //@ test
        left++;                                         //@ fit
        right--;
      }
      if (left >= right) break;
      length--;
    }
    String rest = new StringBuilder(word.substring(length)).reverse().toString();
    return rest + word;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string mirrorInFront(const string& word) {
  int length = word.size();                             //@ begin
  while (true) {
    int left = 0, right = length - 1;                   //@ test
    while (left < right && word[left] == word[right]) {   //@ test
      left++;                                           //@ fit
      right--;
    }
    if (left >= right) break;
    length--;
  }
  string rest(word.rbegin(), word.rend() - length);
  return rest + word;                                   //@ end
}
`,
      },
    },
    {
      id: 'two-numbers',
      name: 'Read each beginning from both sides as a number',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two short calculations for each letter. The check at the end reads one beginning letter by letter. Only if two numbers were equal by chance does it have to read a second one.',
      idea: [
        'Read a beginning as a large number whose digits are its letters, once from the left and once from the right. If it is a palindrome, both are the same number.',
        'One more letter is quickly worked in. From the left the old number is multiplied by the base and the letter is added. From the right the letter is the new first digit, so it is added with the power of its place.',
        'The numbers get huge, so only their remainder by a prime is kept. The code takes one near a billion. The drawing takes 97 and counts a as 1, b as 2 and so on, with base 10.',
        'Write down all lengths with two equal numbers. At the end test the longest of them with its letters, to be sure.',
      ],
      right: 'If a beginning is a palindrome, both readings have the same digits, so their remainders are equal and its length is written down. None is missed. Different readings can have the same remainder by chance. So the lengths are tested from the longest down, and the first one that passes is the longest palindrome at the beginning.',
      use: 'When letters are added at the end one by one and you want to know after each whether the text is a palindrome.',
      views: { word: { type: 'row', label: 'word' }, forward: { type: 'row', label: 'read from the left, remainder by 97', index: false }, backward: { type: 'row', label: 'read from the right, remainder by 97', index: false } },
      *steps({ word }) {
        const prime = 97, base = 10, one = [], two = [], equal = []
        let forward = 0, backward = 0, power = 1
        for (let i = 0; i < word.length; i++) {
          const code = word.charCodeAt(i) - 96, old = forward
          forward = (forward * base + code) % prime
          backward = (backward + code * power) % prime
          one.push(forward)
          two.push(backward)
          const same = forward === backward, piece = word.slice(0, i + 1)
          if (same) equal.push(i + 1)
          yield { at: same ? ['print', 'same'] : 'print', say: i ? `${word[i]} is ${code}. From the left: ${old} · 10 + ${code} = ${old * base + code}, remainder ${forward}. From the right the remainder is ${backward}. ${same ? `Equal, so note down ${i + 1}.` : `So “${piece}” is no palindrome.`}` : `Wanted: the longest beginning that is its own mirror image. Read as numbers, ${word[0]} is ${code}. One letter is the same from both sides, so note down 1.`, vars: { forward, backward }, word: { cells: word, tone: { [same ? 'pair' : 'now']: range(0, i + 1) } }, forward: { cells: one, tone: { [same ? 'pair' : 'bad']: [i] } }, backward: { cells: two, tone: { [same ? 'pair' : 'bad']: [i] } } }
          power = (power * base) % prime
        }
        let length = equal.pop()
        while (word.slice(0, length) !== turned(word.slice(0, length))) {
          yield { at: 'check', say: `The longest noted length is ${length}, but “${word.slice(0, length)}” is no palindrome. The numbers were equal by chance. Take the next one.`, vars: { length }, word: { cells: word, tone: { bad: range(0, length) } }, forward: { cells: one }, backward: { cells: two } }
          length = equal.pop()
        }
        yield { at: 'check', say: `The longest noted length is ${length}. Compare the letters to be sure: “${word.slice(0, length)}” is a palindrome.`, vars: { length }, word: { cells: word, tone: { good: range(0, length) } }, forward: { cells: one, tone: { good: [length - 1] } }, backward: { cells: two, tone: { good: [length - 1] } } }
        const rest = word.slice(length)
        yield { at: 'end', say: `Put ${fromTheRight(rest)} in front. The sign reads “${turned(rest)}${word}”.`, vars: { length }, word: { cells: word, tone: { good: range(0, length), now: range(length, word.length) } } }
        return turned(rest) + word
      },
      code: {
        python: `
def mirror_in_front(word):
    prime, base = 1000000007, 256
    forward = backward = 0
    power = 1
    equal = []
    for length, letter in enumerate(word, 1):
        forward = (forward * base + ord(letter)) % prime       #@ print
        backward = (backward + ord(letter) * power) % prime    #@ print
        power = power * base % prime
        if forward == backward:
            equal.append(length)                               #@ same
    length = equal.pop()
    while word[:length] != word[:length][::-1]:                #@ check
        length = equal.pop()                                   #@ check
    return word[length:][::-1] + word                          #@ end
`,
        js: `
const turned = (text) => [...text].reverse().join('');

function mirrorInFront(word) {
  const prime = 1000000007, base = 256;
  let forward = 0, backward = 0, power = 1;
  const equal = [];
  for (let i = 0; i < word.length; i++) {
    const code = word.charCodeAt(i);
    forward = (forward * base + code) % prime;                 //@ print
    backward = (backward + code * power) % prime;              //@ print
    power = (power * base) % prime;
    if (forward === backward) equal.push(i + 1);               //@ same
  }
  let length = equal.pop();
  while (word.slice(0, length) !== turned(word.slice(0, length))) {   //@ check
    length = equal.pop();                                      //@ check
  }
  return turned(word.slice(length)) + word;                    //@ end
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static String mirrorInFront(String word) {
    long prime = 1000000007, base = 256;
    long forward = 0, backward = 0, power = 1;
    ArrayDeque<Integer> equal = new ArrayDeque<>();
    for (int i = 0; i < word.length(); i++) {
      char code = word.charAt(i);
      forward = (forward * base + code) % prime;               //@ print
      backward = (backward + code * power) % prime;            //@ print
      power = power * base % prime;
      if (forward == backward) equal.push(i + 1);              //@ same
    }
    int length = equal.pop();
    while (!word.substring(0, length).equals(turned(word.substring(0, length)))) {   //@ check
      length = equal.pop();                                    //@ check
    }
    return turned(word.substring(length)) + word;              //@ end
  }

  static String turned(String text) {
    return new StringBuilder(text).reverse().toString();
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string turned(const string& text) {
  return string(text.rbegin(), text.rend());
}

string mirrorInFront(const string& word) {
  const long long prime = 1000000007, base = 256;
  long long forward = 0, backward = 0, power = 1;
  vector<int> equal;
  for (int i = 0; i < (int)word.size(); i++) {
    forward = (forward * base + word[i]) % prime;              //@ print
    backward = (backward + word[i] * power) % prime;           //@ print
    power = power * base % prime;
    if (forward == backward) equal.push_back(i + 1);           //@ same
  }
  while (word.substr(0, equal.back()) != turned(word.substr(0, equal.back()))) {   //@ check
    equal.pop_back();                                          //@ check
  }
  return turned(word.substr(equal.back())) + word;             //@ end
}
`,
      },
    },
    {
      id: 'word-in-its-reverse',
      name: 'Search the word in its own reverse',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over the word for the table and one from its end to its beginning. In both `k` rises by one per letter at most, so neither walk can take more steps back than the word has letters.',
      idea: [
        'Read the word from the right and lay the word itself under it. How much of it fits at the very end? The letters that fit there are a beginning of the word, and read from the right they are the same.',
        'That is the search for a word in a text, with the reversed word as the text. Keep `k`, the number of letters that fit up to here. If the next letter does not fit, set `k` to the border of the part that did: the longest beginning that is also its end and shorter than the part itself.',
        'Only the last `k` matters. So many letters at the front mirror themselves, and the rest is put in front backwards.',
      ],
      right: 'After the last letter `k` is the length of the longest beginning of the word with which the reversed word ends. The last `k` letters of the reversed word are the first `k` letters of the word, read backwards. So this beginning is equal to its own reverse. Each palindrome at the front would fit there in the same way, so there is no longer one.',
      use: 'When the answer has to be certain and quick for every word, without prime numbers and without luck.',
      views: { reversed: { type: 'row', label: 'the word from the right' }, word: { type: 'row', label: 'word' }, border: { type: 'row', label: 'border of each beginning of the word', index: false } },
      *steps({ word }) {
        const n = word.length, reversed = turned(word), border = bordersOf(word)
        let k = 0
        const table = (tone = {}) => ({ cells: border, tone })
        const top = Math.max(...border), at = border.indexOf(top)
        yield { at: 'table', say: top ? `Wanted: the longest beginning of the word with which its mirror image ends. First its table: “${word.slice(0, at + 1)}” begins and ends with “${word.slice(0, top)}”, so ${top}.` : 'Wanted: the longest beginning of the word with which its mirror image ends. First its table: nothing repeats, so only zeros.', vars: { k }, reversed: { cells: reversed }, word: { cells: word, shift: 0, tone: top ? { pair: [...range(0, top), ...range(at + 1 - top, at + 1)] } : {} }, border: table(top ? { pair: [at] } : {}) }
        for (let i = 0; i < n; i++) {
          const x = reversed[i]
          const draw = (mark, say, tone, line) => ({ at: mark, say, vars: { k }, reversed: { cells: reversed, at: { next: i }, tone: Object.fromEntries(Object.entries(tone).map(([t, ks]) => [t, ks.map((j) => j + i - k)])) }, word: { cells: word, shift: i - k, tone }, border: table(line) })
          while (k && x !== word[k]) {
            const next = border[k - 1]
            yield { ...draw('back', `${x} does not fit, the word has ${word[k]} here. “${word.slice(0, k)}” fitted and has the border ${next}, so ${next ? `${letters(next)} can stay` : 'nothing of it stays'}.`, { kept: range(0, k), bad: [k] }, { pair: [k - 1] }), vars: { k: next } }
            k = next
          }
          if (x === word[k]) {
            yield { ...draw(['fit', 'grow'], `${x} fits. The word from the right ends here with “${word.slice(0, k + 1)}”, the first ${k ? `${k + 1} letters` : 'letter'} of the word.`, { kept: range(0, k), now: [k] }), vars: { k: k + 1 } }
            k++
          } else yield draw('fit', `${x} is not the first letter of the word. Nothing fits here.`, { bad: [0] })
        }
        const rest = word.slice(k)
        yield { at: 'end', say: `All is read and ${letters(k)} ${k === 1 ? 'fits' : 'fit'}, so “${word.slice(0, k)}” mirrors itself. ${rest ? `Put “${turned(rest)}” in front: “${turned(rest)}${word}”.` : 'That is the whole word, nothing is added.'}`, vars: { k }, reversed: { cells: reversed, at: {}, tone: { now: range(0, n - k), good: range(n - k, n) } }, word: { cells: word, shift: n - k, tone: { good: range(0, k) } }, border: table() }
        return turned(rest) + word
      },
      code: {
        python: `
def mirror_in_front(word):
    n = len(word)
    border = [0] * n
    k = 0
    for i in range(1, n):
        while k > 0 and word[i] != word[k]:
            k = border[k - 1]
        if word[i] == word[k]:
            k += 1
        border[i] = k                                   #@ table
    k = 0
    for letter in reversed(word):
        while k > 0 and letter != word[k]:              #@ back
            k = border[k - 1]                           #@ back
        if letter == word[k]:                           #@ fit
            k += 1                                      #@ grow
    return word[k:][::-1] + word                        #@ end
`,
        js: `
function mirrorInFront(word) {
  const n = word.length;
  const border = new Array(n).fill(0);
  for (let i = 1, k = 0; i < n; i++) {
    while (k > 0 && word[i] !== word[k]) k = border[k - 1];
    if (word[i] === word[k]) k++;
    border[i] = k;                                      //@ table
  }
  let k = 0;
  for (let i = n - 1; i >= 0; i--) {
    while (k > 0 && word[i] !== word[k]) {              //@ back
      k = border[k - 1];                                //@ back
    }
    if (word[i] === word[k]) k++;                       //@ fit grow
  }
  const rest = [...word.slice(k)].reverse().join('');
  return rest + word;                                   //@ end
}
`,
        java: `
class Solution {
  static String mirrorInFront(String word) {
    int n = word.length();
    int[] border = new int[n];
    for (int i = 1, k = 0; i < n; i++) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) k = border[k - 1];
      if (word.charAt(i) == word.charAt(k)) k++;
      border[i] = k;                                    //@ table
    }
    int k = 0;
    for (int i = n - 1; i >= 0; i--) {
      while (k > 0 && word.charAt(i) != word.charAt(k)) {   //@ back
        k = border[k - 1];                              //@ back
      }
      if (word.charAt(i) == word.charAt(k)) k++;        //@ fit grow
    }
    String rest = new StringBuilder(word.substring(k)).reverse().toString();
    return rest + word;                                 //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

string mirrorInFront(const string& word) {
  int n = word.size();
  vector<int> border(n, 0);
  for (int i = 1, k = 0; i < n; i++) {
    while (k > 0 && word[i] != word[k]) k = border[k - 1];
    if (word[i] == word[k]) k++;
    border[i] = k;                                      //@ table
  }
  int k = 0;
  for (int i = n - 1; i >= 0; i--) {
    while (k > 0 && word[i] != word[k]) {               //@ back
      k = border[k - 1];                                //@ back
    }
    if (word[i] == word[k]) k++;                        //@ fit grow
  }
  string rest(word.rbegin(), word.rend() - k);
  return rest + word;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Mirrors everything behind the first letter',
      js: `
function mirrorInFront(word) {
  if (word === [...word].reverse().join('')) return word;
  return [...word.slice(1)].reverse().join('') + word;
}
`,
    },
    {
      name: 'Takes the longest palindrome anywhere in the word',
      js: `
function mirrorInFront(word) {
  let from = 0, best = 0;
  for (let i = 0; i < word.length; i++) {
    for (const j of [i, i + 1]) {
      let left = i, right = j;
      while (left >= 0 && right < word.length && word[left] === word[right]) { left--; right++; }
      if (right - left - 1 > best) { best = right - left - 1; from = left + 1; }
    }
  }
  return [...word.slice(from + best)].reverse().join('') + word;
}
`,
    },
    {
      name: 'Stops at the shortest beginning that is a palindrome',
      js: `
function mirrorInFront(word) {
  const turned = (text) => [...text].reverse().join('');
  let length = 2;
  while (length <= word.length && word.slice(0, length) !== turned(word.slice(0, length))) length++;
  if (length > word.length) length = 1;
  return turned(word.slice(length)) + word;
}
`,
    },
    {
      name: 'Adds the letters behind the word',
      js: `
function mirrorInFront(word) {
  const turned = (text) => [...text].reverse().join('');
  let start = 0;
  while (word.slice(start) !== turned(word.slice(start))) start++;
  return word + turned(word.slice(0, start));
}
`,
    },
  ],
  mistakes: [
    { title: 'Mirroring more than needed', text: 'Turning everything behind the first letter around always gives a palindrome, but seldom the shortest. In “ananas” five letters mirror themselves already, so one new letter is enough.', wrong: 'Mirrors everything behind the first letter', shows: { word: 'ananas' } },
    { title: 'Taking a palindrome from the middle of the word', text: '“pepper” holds “eppe”, which is longer than “pep”. But in front of it stands a p that would need a partner at the end, and there nothing can be added.', wrong: 'Takes the longest palindrome anywhere in the word', shows: { word: 'pepper' } },
    { title: 'Being content with the first beginning', text: 'Going from short to long and stopping at the first palindrome of two or more letters finds “aba” in “abacaba”, although the whole word is one. Go from long to short, or keep the last one that works.', wrong: 'Stops at the shortest beginning that is a palindrome', shows: { word: 'abacaba' } },
    { title: 'Trusting two equal numbers', text: 'If the two readings give the same remainder, the beginning is a palindrome almost certainly, but not surely. With a small prime such as 97 it goes wrong about once in a hundred. One look at the letters settles it.' },
  ],
  questions: [
    { q: 'Why is a palindrome at the beginning wanted, and not at the end?', a: 'New letters come in front, and they mirror the end of the word. What stays without a partner is the beginning, so it has to mirror itself. If letters were added at the end, the longest palindrome at the end would count.' },
    { q: 'Do I need the sign # between the word and its reverse?', a: 'If you write both into one row and build the table for that, yes. Otherwise a border may reach over the seam and get longer than the word. Walking over the reversed word with the table of the word alone avoids it.' },
    { q: 'Can Manacher\'s algorithm solve this too?', a: 'Yes. It gives the longest palindrome around every middle. Among those that begin at place 0 take the longest. That is linear as well, with more code than the table of borders.' },
    { q: 'What if letters may be put in anywhere?', a: 'Then it is another task. The number of new letters is n minus the longest subsequence that is a palindrome, and a table over start and end finds it in n² steps.' },
    { q: 'How many letters are added at most?', a: 'n − 1. That happens when no beginning with two letters or more is a palindrome, for example if the first letter does not come a second time.' },
  ],
  related: ['longest-palindrome-inside-a-text', 'longest-border-of-every-beginning', 'how-often-does-a-word-occur'],
}
