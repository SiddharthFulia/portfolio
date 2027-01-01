const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const ABC = 'abcdefghijklmnopqrstuvwxyz'
// Exact for every size, for the judge and the pictures
const markOf = (word, factor, size) => Number([...word].reduce((mark, c) => (mark * BigInt(factor) + BigInt(ABC.indexOf(c) + 1)) % BigInt(size), 0n))
// The words that fall out of the hat in the pictures, always the same ones
const HAT = 'hut ink rug sky jam key owl hat bee map gum mud rib cup fan pea tub elf wax log axe sun nut fog lid ice dew pie yak oak van zip'.split(' ')
const PAIRS = [...ABC].flatMap((a) => [...ABC].map((b) => a + b))
// A small word for every number up to 35, so that all pictures of the third way fit
const wordOf = (x) => 'cdlhtr'[Math.floor(x / 6)] + ['at', 'id', 'ad', 'ot', 'ut', 'ip'][x % 6]
// One cell for each mark, six in a row
const board = (size, words, tone = {}) => ({ top: range(0, 6).map((c) => `+${c}`), left: range(0, Math.ceil(size / 6)).map((r) => r * 6), rows: range(0, Math.ceil(size / 6)).map((r) => range(r * 6, r * 6 + 6).map((mark) => (mark < size ? words.get(mark) ?? '' : '·'))), tone: Object.fromEntries(Object.entries(tone).map(([key, marks]) => [key, marks.map((mark) => [Math.floor(mark / 6), mark % 6])])) })

export default {
  rank: 2021,
  title: 'Two different texts with one fingerprint',
  also: ['find a hash collision', 'birthday attack on a polynomial hash', 'anti hash test', 'break a rolling hash', 'two strings with the same hash'],
  level: 'very hard',
  sections: ['advanced-strings', 'number-theory'],
  parts: { hashing: 'random-fingerprints', 'advanced-strings': 'rolling-hash', 'number-theory': 'modular-arithmetic' },
  tags: ['rolling hash', 'randomness', 'hash map', 'remainders', 'probability'],
  topics: ['hash-tables'],
  about: 'A gate keeps only a number for each password. Show that this is not safe: find two different words with the same number.',

  task: [
    'A gate does not store passwords, only a mark for each. The mark begins at 0. For every letter of the word it is multiplied by `factor`, then the number of the letter is added (a is 1, b is 2, up to z with 26), and only the remainder after dividing by `size` is kept.',
    'So any other word with the same mark opens the gate too. Show that such words can be found.',
    'Return two different words with the same mark. Each has 1 to 20 small letters. There are many such pairs, and any of them is right.',
  ],
  call: {
    name: 'twoWords',
    takes: {
      factor: { type: 'long', label: 'Factor', min: 1, max: 10000000000, most: 99 },
      size: { type: 'long', label: 'Size', min: 1, max: 10000000000, most: 30 },
    },
    gives: 'string[]',
  },
  examples: [
    { in: { factor: 7, size: 30 }, out: ['key', 'hat'], why: 'key: 11, then 11 · 7 + 5 = 82 leaves 22, then 22 · 7 + 25 = 179 leaves 29. hat: 8, then 57 leaves 27, then 209 leaves 29 as well.' },
    { in: { factor: 1, size: 29 }, out: ['pan', 'nap'], why: 'With the factor 1 the letters are only added up, so their order does not count. Both have the mark 31 − 29 = 2.' },
    { in: { factor: 4, size: 1 }, out: ['tea', 'milk'], why: 'Dividing by 1 never leaves anything. All words have the mark 0, and the two may have different lengths.' },
  ],
  limits: [
    { is: 'Size up to 10,000,000,000', so: 'There are 10 billion marks. Waiting for one certain mark takes about as many tries, far too many for one second.' },
    { is: 'Factor up to 10,000,000,000', so: 'A mark times the factor can have 20 digits. That is too long for 64 bits, and much too long for exact numbers in JavaScript.' },
    { is: '1 to 20 small letters', met: ({ size }) => size >= 9000000000, so: 'With only 10 letters there are already 141 trillion words, so there is no lack of pairs.' },
  ],
  hints: [
    'Take some word and look for a second one with its mark: each try has the chance 1 to `size`. But who says which mark the two should share?',
    'In a room with 23 people two of them probably share a birthday, although nobody looks for a certain day. How many pairs are there among 100,000 random words?',
    'Keep every word that you have tried, in a map under its mark. After about √size words the next one meets an old one. Could you do without the map, if the mark itself told you which word to try next?',
  ],
  asks: {
    views: { words: { type: 'grid', label: 'mark after each letter' } },
    *steps({ factor, size }) {
      const row = (word) => range(1, 4).map((k) => markOf(word.slice(0, k), factor, size)), draw = (say, words, tone = {}) => ({ say, words: { left: words, rows: words.map(row), top: ['1st', '2nd', '3rd'], tone } })
      yield draw('The mark of key: k is the 11th letter of the alphabet, so the mark is 11 after the first letter.', ['key'], { now: [[0, 0]] })
      yield draw('Then 11 · 7 + 5 = 82. Dividing by 30 leaves 22.', ['key'], { now: [[0, 1]] })
      yield draw('And 22 · 7 + 25 = 179 leaves 29. That is all the gate keeps of key.', ['key'], { now: [[0, 2]] })
      yield draw('The same letters in another order don’t help: yek has the mark 11.', ['key', 'yek'], { bad: [[1, 2]] })
      yield draw('But hat has the mark 29 too, by a way of its own. The gate opens for both, so this pair is an answer.', ['key', 'hat'], { good: [[0, 2], [1, 2]] })
    },
  },
  hidden: [
    { name: 'A single mark', in: { factor: 5, size: 1 }, breaks: 'Waiting for a second mark. All words have the mark 0, so any two different ones are right, but not one word twice.' },
    { name: 'The last letter decides', in: { factor: 12, size: 12 }, breaks: 'Changing the order of the letters. Here only the last one counts, so ab and ba differ.', catches: ['Swaps two letters'] },
    { name: 'The size comes back late', in: { factor: 2, size: 29 }, breaks: 'Trying only a, aa, aaa and so on. The first mark comes back after 28 more letters, and 20 is the most.', catches: ['Makes the words too long'] },
    { name: 'A factor larger than the size', in: { factor: 1000, size: 7 }, breaks: 'Counting a as 0. Then b and ab would have the same mark, but here they have 2 and 1.', catches: ['Counts the letter a as 0', 'Swaps two letters'] },
    { name: 'A size of four digits', in: { factor: 31, size: 9973 }, breaks: 'Hoping for short words of one letter. They would have to grow far beyond 20 letters here.', catches: ['Makes the words too long', 'Counts the letter a as 0'] },
    { name: 'Largest size, the factor 1', size: 10000000000, make: (r, n) => ({ factor: 1, size: n }), breaks: 'Taking longer and longer words of one letter. The marks 1, 2, 3 … never come back.', catches: ['Makes the words too long', 'Counts the letter a as 0'] },
    { name: 'Largest size, the factor 26', size: 10000000000, make: (r, n) => ({ factor: 26, size: n }), breaks: 'Going through the words in order. a, b, c … z, aa, ab … have the marks 1, 2, 3 and so on, and the first 10 billion are all different.', catches: ['one-fixed-word', 'Takes the same word twice'] },
    { name: 'Largest size, a small factor', size: 10000000000, make: (r, n) => ({ factor: 30, size: n }), breaks: 'Taking words with three letters. All of them have different marks here, so the only double is the same word once more.', catches: ['one-fixed-word', 'Takes the same word twice'] },
    { name: 'Largest factor', size: 10000000000, make: (r, n) => ({ factor: n, size: Math.max(1, n - 33) }), breaks: 'Multiplying the mark by the factor in 64 bits or in rounded numbers. The product has 20 digits.', catches: ['one-fixed-word', 'Multiplies with rounded numbers', 'Takes the same word twice'] },
    { name: 'One less than the size', size: 10000000000, make: (r, n) => ({ factor: n - 1, size: n }), breaks: 'Calculating with rounded numbers. In truth this factor only takes the letters by turns as plus and minus.', catches: ['Multiplies with rounded numbers'] },
    { name: 'Largest size, by chance', size: 10000000000, make: (r, n) => ({ factor: r.int(Math.floor(n / 2), n), size: n }), breaks: 'Looking for a partner of one certain word. That takes 10 billion tries on average.', catches: ['one-fixed-word', 'Multiplies with rounded numbers'] },
  ],
  same: (got, want, { factor, size }) => Array.isArray(got) && got.length === 2 && got.every((word) => typeof word === 'string' && /^[a-z]{1,20}$/.test(word)) && got[0] !== got[1] && markOf(got[0], factor, size) === markOf(got[1], factor, size),
  random: (r, n = 0) => ({ factor: r.int(1, 99), size: n || r.int(1, 30) }),

  approaches: [
    {
      id: 'one-fixed-word',
      name: 'Find a partner for one word',
      time: 'O(m)', space: 'O(1)',
      growth: false,
      cost: 'm is the size. If the marks are spread evenly, one word in m has the mark you want. So it takes m tries on average: a moment for 1,000 marks, half an hour and more for 10 billion.',
      idea: [
        'Take a random word of 10 letters and work out its mark. Then roll new words until one has the same mark.',
        'The remainder is taken after every letter, so the numbers stay below the size. Only the product in between is longer: where 64 bits are not enough, split the factor into two parts and multiply by each of them.',
      ],
      right: 'Both marks are worked out exactly and compared, and the two words are checked to be different. With 10 letters there are 141 trillion words, far more than marks, so a partner is there and will be rolled some day.',
      use: 'When the first word is given and cannot be chosen, as with a real password. Then there is no quicker way than this, unless the formula itself is taken apart.',
      views: { cells: { type: 'grid', label: 'a cell for each mark: left + top' }, goal: { type: 'map', label: 'the word and its mark' } },
      *steps({ factor, size }) {
        const mark = (word) => markOf(word, factor, size), first = HAT[0], goal = mark(first), words = new Map([[goal, first]]), rest = [...HAT.slice(1), ...PAIRS]
        const at = rest.findIndex((word) => mark(word) === goal)
        yield { at: 'fixed', say: `Take the word ${first}. Its mark is ${goal}. Now a second word has to fall into exactly this cell.`, vars: { goal }, cells: board(size, words, { now: [goal] }), goal: { pairs: [[first, goal]] } }
        for (let i = 0; i < at; i += 5) {
          const some = rest.slice(i, Math.min(at, i + 5)), marks = [...new Set(some.map(mark))]
          for (const word of some) words.set(mark(word), word)
          yield { at: 'try', say: `${join(some)} ${some.length > 1 ? 'have the marks' : 'has the mark'} ${join(some.map(mark))}. ${some.length > 1 ? `None is ${goal}` : `That is not ${goal}`}.`, vars: { goal }, cells: board(size, words, { now: [goal], bad: marks }), goal: { pairs: [[first, goal]] } }
        }
        const word = rest[at]
        yield { at: ['try', 'hit'], say: `${word} has the mark ${goal}, after ${at + 1} ${at ? 'tries' : 'try'}. ${words.size > 2 ? 'On the way other cells were hit twice, and nobody cared.' : 'That was lucky.'}`, vars: { goal }, cells: board(size, words.set(goal, word), { good: [goal] }), goal: { pairs: [[first, goal], [word, goal]], tone: { good: [first, word] } } }
        yield { at: 'hit', say: `${first} and ${word} open the same gate. Return them.`, vars: { goal }, cells: board(size, words, { good: [goal] }), goal: { pairs: [[first, goal], [word, goal]], tone: { good: [first, word] } } }
        return [first, word]
      },
      code: {
        python: `
import random

def two_words(factor, size):
    def mark(word):
        total = 0
        for c in word:
            total = (total * factor + ord(c) - 96) % size
        return total

    def roll():
        return "".join(random.choices("abcdefghijklmnopqrstuvwxyz", k=10))

    first = roll()                                 #@ fixed
    goal = mark(first)                             #@ fixed
    while True:
        word = roll()                              #@ try
        if mark(word) == goal and word != first:   #@ try
            return [first, word]                   #@ hit
`,
        js: `
function twoWords(factor, size) {
  const high = Math.floor(factor / 100000), low = factor % 100000;
  const mark = (word) => {
    let total = 0;
    for (let i = 0; i < word.length; i++) {
      const product = ((total * high) % size) * 100000 + total * low;      // below 2^53
      total = (product + word.charCodeAt(i) - 96) % size;
    }
    return total;
  };
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const roll = () => {
    let word = "";
    while (word.length < 10) word += letters[Math.floor(Math.random() * 26)];
    return word;
  };
  const first = roll(), goal = mark(first);        //@ fixed
  while (true) {
    const word = roll();                           //@ try
    if (mark(word) === goal && word !== first) return [first, word];       //@ try hit
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static SplittableRandom random = new SplittableRandom();

  static long mark(String word, long factor, long size) {
    long high = factor / 100000, low = factor % 100000, total = 0;
    for (int i = 0; i < word.length(); i++) {
      long product = total * high % size * 100000 + total * low;   // below 2^63
      total = (product + word.charAt(i) - 96) % size;
    }
    return total;
  }

  static String roll() {
    char[] word = new char[10];
    for (int i = 0; i < 10; i++) word[i] = (char) ('a' + random.nextInt(26));
    return new String(word);
  }

  static String[] twoWords(long factor, long size) {
    String first = roll();                         //@ fixed
    long goal = mark(first, factor, size);         //@ fixed
    while (true) {
      String word = roll();                        //@ try
      if (mark(word, factor, size) == goal && !word.equals(first)) {       //@ try
        return new String[] {first, word};         //@ hit
      }
    }
  }
}
`,
        cpp: `
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 dice(random_device{}());

long long mark(const string& word, long long factor, long long size) {
  long long total = 0;
  for (char c : word) total = ((__int128)total * factor + c - 96) % size;
  return total;
}

string roll() {
  string word(10, 'a');
  for (char& c : word) c += dice() % 26;
  return word;
}

vector<string> twoWords(long long factor, long long size) {
  string first = roll();                           //@ fixed
  long long goal = mark(first, factor, size);      //@ fixed
  while (true) {
    string word = roll();                          //@ try
    if (mark(word, factor, size) == goal && word != first) {       //@ try
      return {first, word};                        //@ hit
    }
  }
}
`,
      },
    },
    {
      id: 'map-of-marks',
      name: 'Keep all words until two meet',
      time: 'O(√m)', space: 'O(√m)',
      growth: false,
      cost: 'm is the size. For 10 billion marks two words meet after about 125,000 on average, and more than 430,000 are needed only once in 10,000 runs. Each word is one look into a map.',
      idea: [
        'Nobody asks for a certain mark. So keep every word that was rolled, and let the new one meet any of them.',
        'The more words are there, the larger the chance: 125,000 words make 8 billion pairs, and each pair agrees with the chance 1 to m. That is the riddle of the shared birthday.',
        'A map from mark to word answers at once whether the new word meets an old one. Only check that it is not the very same word.',
      ],
      right: 'The two words are different and their marks are exactly equal, so the pair is right whenever it is returned. With more than m different words two have to share a mark, so an end is certain, and after a few times √m words it is very likely.',
      use: 'The usual way when both words may be chosen. For marks with 64 bits it would need 5 billion words, and then the memory becomes the trouble.',
      views: { cells: { type: 'grid', label: 'a cell for each mark: left + top' }, chance: { type: 'row', label: 'chance in % that two have met, after 1, 2 …', bars: true, index: false } },
      *steps({ factor, size }) {
        const mark = (word) => markOf(word, factor, size), words = new Map(), chances = []
        let apart = 1, count = 0
        yield { at: 'begin', say: `One empty cell for each of the ${size === 1 ? 'marks, and there is only 1' : `${size} marks`}. Each word falls into the cell of its mark.`, vars: { count }, cells: board(size, words), chance: { cells: [] } }
        for (const word of HAT) {
          const h = mark(word), old = words.get(h)
          apart *= Math.max(0, 1 - count / size)
          chances.push(Math.round(100 * (1 - apart)))
          count++
          if (old) {
            yield { at: ['roll', 'hit'], say: `${word} has the mark ${h}, and ${old} is there already. Two words met after ${count}, not after ${size}.`, vars: { count }, cells: board(size, words.set(h, `${word}`), { good: [h] }), chance: { cells: [...chances], tone: { good: [count - 1] } } }
            yield { at: 'hit', say: `They are different words with one mark: return ${old} and ${word}.`, vars: { count }, cells: board(size, words, { good: [h] }), chance: { cells: [...chances], tone: { good: [count - 1] } } }
            return [old, word]
          }
          words.set(h, word)
          yield { at: ['roll', 'keep'], say: `${word} falls into the empty cell ${h} and stays there. ${count === 1 ? 'Alone it cannot meet anybody' : `For ${count} words in ${count} different cells the chance is ${100 - chances.at(-1)} %`}.`, vars: { count }, cells: board(size, words, { now: [h] }), chance: { cells: [...chances], tone: { now: [count - 1] } } }
        }
        return []
      },
      code: {
        python: `
import random

def two_words(factor, size):
    def mark(word):
        total = 0
        for c in word:
            total = (total * factor + ord(c) - 96) % size
        return total

    seen = {}                                      #@ begin
    while True:
        word = "".join(random.choices("abcdefghijklmnopqrstuvwxyz", k=10))         #@ roll
        h = mark(word)                             #@ roll
        if h in seen and seen[h] != word:          #@ roll
            return [seen[h], word]                 #@ hit
        seen[h] = word                             #@ keep
`,
        js: `
function twoWords(factor, size) {
  const high = Math.floor(factor / 100000), low = factor % 100000;
  const mark = (word) => {
    let total = 0;
    for (let i = 0; i < word.length; i++) {
      const product = ((total * high) % size) * 100000 + total * low;      // below 2^53
      total = (product + word.charCodeAt(i) - 96) % size;
    }
    return total;
  };
  const letters = "abcdefghijklmnopqrstuvwxyz";
  const roll = () => {
    let word = "";
    while (word.length < 10) word += letters[Math.floor(Math.random() * 26)];
    return word;
  };
  const seen = new Map();                          //@ begin
  while (true) {
    const word = roll(), h = mark(word), old = seen.get(h);        //@ roll
    if (old !== undefined && old !== word) return [old, word];     //@ roll hit
    seen.set(h, word);                             //@ keep
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static SplittableRandom random = new SplittableRandom();

  static long mark(String word, long factor, long size) {
    long high = factor / 100000, low = factor % 100000, total = 0;
    for (int i = 0; i < word.length(); i++) {
      long product = total * high % size * 100000 + total * low;   // below 2^63
      total = (product + word.charAt(i) - 96) % size;
    }
    return total;
  }

  static String roll() {
    char[] word = new char[10];
    for (int i = 0; i < 10; i++) word[i] = (char) ('a' + random.nextInt(26));
    return new String(word);
  }

  static String[] twoWords(long factor, long size) {
    Map<Long, String> seen = new HashMap<>();      //@ begin
    while (true) {
      String word = roll();                        //@ roll
      long h = mark(word, factor, size);           //@ roll
      String old = seen.get(h);                    //@ roll
      if (old != null && !old.equals(word)) return new String[] {old, word};       //@ roll hit
      seen.put(h, word);                           //@ keep
    }
  }
}
`,
        cpp: `
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

mt19937_64 dice(random_device{}());

long long mark(const string& word, long long factor, long long size) {
  long long total = 0;
  for (char c : word) total = ((__int128)total * factor + c - 96) % size;
  return total;
}

string roll() {
  string word(10, 'a');
  for (char& c : word) c += dice() % 26;
  return word;
}

vector<string> twoWords(long long factor, long long size) {
  unordered_map<long long, string> seen;           //@ begin
  seen.reserve(400000);                            //@ begin
  while (true) {
    string word = roll();                          //@ roll
    long long h = mark(word, factor, size);        //@ roll
    auto old = seen.find(h);                       //@ roll
    if (old != seen.end() && old->second != word) return {old->second, word};      //@ roll hit
    seen[h] = word;                                //@ keep
  }
}
`,
      },
    },
    {
      id: 'chain-with-a-loop',
      name: 'Follow a chain until it bites itself',
      time: 'O(√m)', space: 'O(1)',
      growth: false,
      cost: 'For 10 billion marks about 430,000 hops on average, each with 9 additions. That is more work than with the map, but the memory holds nothing except a table with 144 entries.',
      idea: [
        'Give every number a word of its own: nine places with 16 possible letters each, rolled once. The word has a mark, and a mark is a number again. So each number leads to the next, and a chain begins.',
        'There are only m marks, so the chain must come back to a place where it was before. The place where the tail runs into the loop is reached from two sides, by two different numbers with the same mark. Their words are the answer.',
        'To find it, let one runner take single hops and another one double hops, until both stand on the same number. Then put one back to the beginning and let both take single hops. They meet at the entrance of the loop, so stop right before that.',
      ],
      right: 'When they meet, the slow runner has made t hops and the fast one 2t, so t is a multiple of the loop. That is why t hops on from any place of the loop lead back to it, and the two reach the entrance together. The chain begins with the number m, which is never a remainder. So the beginning is outside the loop, and the two last numbers before the entrance differ.',
      use: 'When the map would not fit into memory. The same idea finds a repeated number in a list and the factors of large numbers.',
      views: { chain: { type: 'list', label: 'number → mark of its word → …' }, words: { type: 'map', label: 'number → its word' } },
      *steps({ factor, size }) {
        const hop = (x) => markOf(wordOf(x), factor, size), chain = [size]
        let x = hop(size)
        while (!chain.includes(x)) { chain.push(x); x = hop(x) }
        const entry = chain.indexOf(x), loop = chain.length - entry, place = (k) => (k < chain.length ? k : entry + ((k - entry) % loop))
        let known = 1
        const draw = (at, say, slow, fast, tone = {}) => {
          known = Math.max(known, slow + 1, fast + 1)
          const closed = known === chain.length
          return { at, say, vars: { slow: chain[slow], fast: chain[fast] }, chain: { cells: chain.slice(0, known), next: range(0, known).map((k) => (k + 1 < known ? k + 1 : closed ? entry : null)), at: { slow, fast }, tone }, words: { pairs: chain.slice(0, known).map((v) => [v, wordOf(v)]), tone: tone.good ? { good: tone.good.map((k) => chain[k]) } : {} } }
        }
        yield { ...draw('table', `Each number has its own word. ${size} stands for ${wordOf(size)}, and the mark of ${wordOf(size)} is ${hop(size)}: that is the next number.`, 0, 0), vars: {} }
        let k = 1
        yield draw('start', `The slow runner makes one hop to ${chain[place(1)]}, the fast one two hops to ${chain[place(2)]}.`, place(1), place(2))
        while (place(k) !== place(2 * k)) {
          k++
          yield draw('chase', `One hop and two hops: the slow one is at ${chain[place(k)]}, the fast one at ${chain[place(2 * k)]}.${place(k) === place(2 * k) ? ' They have met, so there is a loop.' : ''}`, place(k), place(2 * k))
        }
        let slow = 0, fast = place(k)
        yield draw(['back', 'look'], `The slow one goes back to the beginning, ${size}. From now on both make single hops.`, slow, fast)
        while (place(slow + 1) !== place(fast + 1)) {
          slow++; fast = place(fast + 1)
          yield draw(['look', 'follow'], `Their next numbers are different, so let both hop: to ${chain[slow]} and ${chain[fast]}.`, slow, fast)
        }
        const two = [wordOf(chain[slow]), wordOf(chain[fast])]
        yield draw(['look', 'end'], `The next hop leads both to ${x}. So ${two[0]} and ${two[1]} are different words with the mark ${x}.`, slow, fast, { good: [slow, fast], now: [entry] })
        return two
      },
      code: {
        python: `
import random

def two_words(factor, size):
    letters = [random.sample("abcdefghijklmnopqrstuvwxyz", 16) for _ in range(9)]          #@ table
    worth = [[(ord(c) - 96) * pow(factor, 8 - i, size) % size for c in row]
             for i, row in enumerate(letters)]     #@ table

    def hop(x):
        total = 0
        for row in worth:
            total += row[x % 16]
            x //= 16
        return total % size

    def word(x):
        return "".join(row[x // 16 ** i % 16] for i, row in enumerate(letters))

    slow = hop(size)                               #@ start
    fast = hop(slow)                               #@ start
    while slow != fast:                            #@ chase
        slow = hop(slow)                           #@ chase
        fast = hop(hop(fast))                      #@ chase
    slow = size                                    #@ back
    a, b = hop(slow), hop(fast)                    #@ look
    while a != b:                                  #@ look
        slow, fast = a, b                          #@ follow
        a, b = hop(a), hop(b)                      #@ follow
    return [word(slow), word(fast)]                #@ end
`,
        js: `
function twoWords(factor, size) {
  const high = Math.floor(factor / 100000), low = factor % 100000;
  const letters = [], worth = [];                  //@ table
  let power = 1 % size;                            //@ table
  for (let i = 8; i >= 0; i--) {                   //@ table
    const abc = Array.from({ length: 26 }, (_, c) => c + 1);       //@ table
    letters[i] = [];                               //@ table
    while (letters[i].length < 16) {               //@ table
      const pick = Math.floor(Math.random() * abc.length); //@ table
      letters[i].push(...abc.splice(pick, 1));     //@ table
    }
    worth[i] = letters[i].map((letter) => (letter * power) % size);        //@ table
    power = (((power * high) % size) * 100000 + power * low) % size;       //@ table
  }
  const hop = (x) => {
    let total = 0;
    for (let i = 0; i < 9; i++) {
      const rest = Math.floor(x / 16);
      total += worth[i][x - 16 * rest];
      x = rest;
    }
    return total % size;
  };
  const word = (x) => {
    const codes = letters.map((row, i) => 96 + row[Math.floor(x / 16 ** i) % 16]);
    return String.fromCharCode(...codes);
  };

  let slow = hop(size), fast = hop(slow);          //@ start
  while (slow !== fast) {                          //@ chase
    slow = hop(slow);                              //@ chase
    fast = hop(hop(fast));                         //@ chase
  }
  slow = size;                                     //@ back
  let a = hop(slow), b = hop(fast);                //@ look
  while (a !== b) {                                //@ look
    slow = a;                                      //@ follow
    fast = b;                                      //@ follow
    a = hop(a);                                    //@ follow
    b = hop(b);                                    //@ follow
  }
  return [word(slow), word(fast)];                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long hop(long[][] worth, long x, long size) {
    long total = 0;
    for (long[] row : worth) {
      total += row[(int) (x % 16)];
      x /= 16;
    }
    return total % size;
  }

  static String word(int[][] letters, long x) {
    StringBuilder word = new StringBuilder();
    for (int[] row : letters) {
      word.append((char) (96 + row[(int) (x % 16)]));
      x /= 16;
    }
    return word.toString();
  }

  static String[] twoWords(long factor, long size) {
    long high = factor / 100000, low = factor % 100000, power = 1 % size;  //@ table
    int[][] letters = new int[9][16];              //@ table
    long[][] worth = new long[9][16];              //@ table
    List<Integer> abc = new ArrayList<>();         //@ table
    for (int c = 1; c <= 26; c++) abc.add(c);      //@ table
    for (int i = 8; i >= 0; i--) {                 //@ table
      Collections.shuffle(abc);                    //@ table
      for (int k = 0; k < 16; k++) {               //@ table
        letters[i][k] = abc.get(k);                //@ table
        worth[i][k] = letters[i][k] * power % size;        //@ table
      }
      power = (power * high % size * 100000 + power * low) % size; //@ table
    }
    long slow = hop(worth, size, size), fast = hop(worth, slow, size);     //@ start
    while (slow != fast) {                         //@ chase
      slow = hop(worth, slow, size);               //@ chase
      fast = hop(worth, hop(worth, fast, size), size);     //@ chase
    }
    slow = size;                                   //@ back
    long a = hop(worth, slow, size), b = hop(worth, fast, size);   //@ look
    while (a != b) {                               //@ look
      slow = a;                                    //@ follow
      fast = b;                                    //@ follow
      a = hop(worth, a, size);                     //@ follow
      b = hop(worth, b, size);                     //@ follow
    }
    return new String[] {word(letters, slow), word(letters, fast)};        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <random>
#include <string>
#include <vector>
using namespace std;

vector<string> twoWords(long long factor, long long size) {
  mt19937_64 dice(random_device{}());              //@ table
  string abc = "abcdefghijklmnopqrstuvwxyz";       //@ table
  vector<string> letters(9);                       //@ table
  long long worth[9][16], power = 1 % size;        //@ table
  for (int i = 8; i >= 0; i--) {                   //@ table
    shuffle(abc.begin(), abc.end(), dice);         //@ table
    letters[i] = abc.substr(0, 16);                //@ table
    for (int k = 0; k < 16; k++) worth[i][k] = (abc[k] - 96) * power % size;       //@ table
    power = (__int128)power * factor % size;       //@ table
  }
  auto hop = [&](long long x) {
    long long total = 0;
    for (int i = 0; i < 9; i++, x /= 16) total += worth[i][x % 16];
    return total % size;
  };
  auto word = [&](long long x) {
    string out;
    for (int i = 0; i < 9; i++, x /= 16) out += letters[i][x % 16];
    return out;
  };
  long long slow = hop(size), fast = hop(slow);    //@ start
  while (slow != fast) {                           //@ chase
    slow = hop(slow);                              //@ chase
    fast = hop(hop(fast));                         //@ chase
  }
  slow = size;                                     //@ back
  long long a = hop(slow), b = hop(fast);          //@ look
  while (a != b) {                                 //@ look
    slow = a;                                      //@ follow
    fast = b;                                      //@ follow
    a = hop(a);                                    //@ follow
    b = hop(b);                                    //@ follow
  }
  return {word(slow), word(fast)};                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Swaps two letters',
      js: `
function twoWords(factor, size) {
  return ["ab", "ba"];
}
`,
    },
    {
      name: 'Counts the letter a as 0',
      js: `
function twoWords(factor, size) {
  return ["b", "ab"];
}
`,
    },
    {
      name: 'Takes the same word twice',
      js: `
function twoWords(factor, size) {
  const seen = new Map();
  let seed = 7;
  while (true) {
    let word = "", mark = 0;
    for (let i = 0; i < 3; i++) {
      seed = (seed * 48271) % 2147483647;
      const letter = 1 + (seed % 26);
      word += String.fromCharCode(96 + letter);
      mark = Number((BigInt(mark) * BigInt(factor) + BigInt(letter)) % BigInt(size));
    }
    if (seen.has(mark)) return [seen.get(mark), word];
    seen.set(mark, word);
  }
}
`,
    },
    {
      name: 'Multiplies with rounded numbers',
      js: `
function twoWords(factor, size) {
  const seen = new Map();
  while (true) {
    let word = "", mark = 0;
    for (let i = 0; i < 10; i++) {
      const letter = 1 + Math.floor(Math.random() * 26);
      word += String.fromCharCode(96 + letter);
      mark = (mark * factor + letter) % size;
    }
    if (seen.has(mark) && seen.get(mark) !== word) return [seen.get(mark), word];
    seen.set(mark, word);
  }
}
`,
    },
    {
      name: 'Makes the words too long',
      js: `
function twoWords(factor, size) {
  const seen = new Map();
  let word = "", mark = 0n;
  while (true) {
    word += "a";
    mark = (mark * BigInt(factor) + 1n) % BigInt(size);
    if (seen.has(mark)) return [seen.get(mark), word];
    if (word.length === 3000) return ["a", word];
    seen.set(mark, word);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting for one certain mark', text: 'Whoever fixes the first word needs 10 billion tries on average. Whoever lets any two of them meet needs about 125,000. The difference is not luck but the number of pairs.' },
    { title: 'Hoping that the order does not matter', text: 'The factor is there so that ab and ba get different marks. Only when it is 1, or leaves the remainder 1, can letters change places for free.', wrong: 'Swaps two letters', shows: { factor: 7, size: 30 } },
    { title: 'Counting a as 0', text: 'If a were 0, an a in front would change nothing: b, ab and aab would share a mark. Here a is 1, and that gap is closed. Check what number the first letter has before you build on it.', wrong: 'Counts the letter a as 0', shows: { factor: 7, size: 30 } },
    { title: 'Letting the words grow', text: 'a, aa, aaa … lead to an equal pair some day, without any chance in it. But the marks come back late, and only 20 letters are allowed.', wrong: 'Makes the words too long', shows: { factor: 2, size: 29 } },
    { title: 'Returning one word twice', text: 'When a mark is in the map, it can be there because of the very same word. With words of three letters that happens all the time, as there are only 17,576 of them. Compare the words too, and take longer ones.' },
    { title: 'Losing digits in the product', text: 'Mark and factor have up to 10 digits each, their product 20. In 64 bits it overflows, and a double rounds it. Then two words seem to agree that do not. Multiply by the factor in two parts, or use longer numbers.' },
  ],
  questions: [
    { q: 'Why are about √m words enough?', a: 'Among k words there are about k² / 2 pairs, and each pair agrees with the chance 1 to m. When k² / 2 comes near m, a hit becomes likely. For 365 birthdays that is at 23 people, for 10 billion marks at about 118,000 words.' },
    { q: 'How do I protect a program against this?', a: 'Roll the factor when the program starts and tell nobody. All the words here were found for a known factor. Two different words of up to 20 letters agree for at most 19 factors if the size is a prime, so nobody can prepare a pair.' },
    { q: 'Do two marks instead of one help?', a: 'Yes. With two sizes of 10 billion a pair has to agree in both, so there are 10²⁰ combined marks, and meeting takes about 10 billion words instead of 100,000.' },
    { q: 'Why not go through the words in order?', a: 'Because order can avoid every meeting. With the factor 26 the words a, b, … z, aa, ab … have the marks 1, 2, 3 and so on, all different until the size is reached. Random words don’t know the factor.' },
    { q: 'Could the program run for ever?', a: 'In theory only. The chance to need five times as many words as usual is smaller than one in 100 million. And no wrong pair is ever returned, because the marks are compared exactly.' },
  ],
  related: ['fingerprint-of-a-text', 'are-two-pieces-of-a-text-equal', 'longest-piece-that-occurs-twice', 'find-a-small-picture-in-a-large-one'],
}
