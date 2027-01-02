const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`

// The longest end of one that is a beginning of the other
const overlap = (one, two) => range(1, Math.min(one.length, two.length) + 1).reverse().find((k) => one.slice(-k) === two.slice(0, k)) ?? 0
const border = (piece) => range(1, piece.length).reverse().find((k) => piece.slice(-k) === piece.slice(0, k)) ?? 0
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }
// As many banners of `size` letters as n letters allow, at least one
const many = (n, size, make) => range(0, Math.max(1, Math.floor(n / size))).map((i) => make(Math.min(size, n), i))

// The quick solution in JavaScript. Some of the mistakes are made out of it below.
const QUICK = `
function coveredLetters(banners) {
  const P = 1000000007, Q = 998244353, B = 911382323, C = 972663749;
  // (x * y) % prime without leaving the range of exact numbers
  const times = (x, y, prime) => {
    const rest = (Math.imul(x, y) - Math.imul(Math.floor((x * y) / prime), prime)) | 0;
    return rest < 0 ? rest + prime : rest >= prime ? rest - prime : rest;
  };
  let size = 2;                                           //@ begin
  for (const banner of banners) size += 2 * banner.length;  //@ begin
  while (size & (size - 1)) size += size & -size;         //@ begin
  const one = new Int32Array(size), two = new Int32Array(size);  //@ begin
  const many = new Int32Array(size);                      //@ begin
  const slot = (a, b) => {
    let at = (a ^ b) & (size - 1);
    while (many[at] > 0 && (one[at] !== a || two[at] !== b)) at = (at + 1) & (size - 1);
    return at;
  };

  for (const banner of banners) {
    for (let i = banner.length - 1, a = 0, b = 0, u = 1, v = 1; i >= 0; i--) {  //@ ends
      const x = banner.charCodeAt(i);                     //@ ends
      a = (a + times(x, u, P)) % P;                       //@ ends
      b = (b + times(x, v, Q)) % Q;                       //@ ends
      u = times(u, B, P);                                 //@ ends
      v = times(v, C, Q);                                 //@ ends
      const at = slot(a, b);                              //@ ends
      one[at] = a;                                        //@ ends
      two[at] = b;                                        //@ ends
      many[at]++;                                         //@ ends
    }
  }

  let total = 0;
  for (const banner of banners) {
    const back = [0, 0];
    for (let i = 0, k = 0, a = 0, b = 0; i < banner.length; i++) {
      const x = banner.charCodeAt(i);                     //@ border
      a = (times(a, B, P) + x) % P;                       //@ border
      b = (times(b, C, Q) + x) % Q;                       //@ border
      if (i > 0) {                                        //@ border
        while (k > 0 && banner[k] !== banner[i]) k = back[k];
        if (banner[k] === banner[i]) k++;
        back.push(k);
      }
      total += many[slot(a, b)] * (i + 1 - k);            //@ add
    }
  }
  return total;                                           //@ end
}
`
const plain = QUICK.replace(/ *\/\/@.*$/gm, '')
// Compares every pair. What is wrong is put in.
const PAIRS = ({ list = 'banners', from = '0', most = 'Math.min(one.length, two.length)', down = true }) => `
function coveredLetters(banners) {
  const list = ${list};
  const overlap = (one, two) => {
    const most = ${most};
    for (let k = ${down ? 'most; k > 0; k--' : '1; k <= most; k++'}) {
      if (one.slice(one.length - k) === two.slice(0, k)) return k;
    }
    return 0;
  };
  let total = 0;
  for (let i = 0; i < list.length; i++) {
    for (let j = ${from}; j < list.length; j++) total += overlap(list[i], list[j]);
  }
  return total;
}
`

export default {
  rank: 6025,
  title: 'Add up the overlaps of every word with every other',
  known: ['prefix function', 'rolling hash'],
  also: ['sum of longest suffix prefix overlaps over all pairs', 'all pairs suffix prefix', 'suffix equals prefix score of all pairs'],
  level: 'hard',
  sections: ['hashing', 'strings'],
  parts: { 'advanced-strings': 'rolling-hash', hashing: 'random-fingerprints', strings: 'borders-and-periods' },
  tags: ['rolling hash', 'hash map', 'string matching', 'counting'],
  topics: ['hash-tables', 'kmp'],
  about: 'Where the end of one banner reads like the beginning of the next, they may cover each other. How much is that for all pairs?',

  task: [
    'A town hangs cloth banners across its main street, each painted with one word. If the end of one banner reads like the beginning of the next one, the two may cover each other there, and the word of each can still be read. The more letters are covered, the better.',
    'You get the words of all `banners`. For two of them, one hanging before the other, as many letters are covered as the longest end of the first has that is also a beginning of the second. This may be a whole word. Return the sum over all ordered pairs, each banner with a copy of itself included. A word that is painted on two banners counts for both.',
  ],
  call: {
    name: 'coveredLetters',
    takes: { banners: { type: 'string[]', label: 'Banners', least: 1, upTo: 100000, most: 4 } },
    gives: 'long',
    valid({ banners }) {
      const odd = banners.find((word) => !/^[a-z]+$/.test(word))
      if (odd !== undefined) return `Banners: “${odd.slice(0, 20)}” must have at least one letter, and only small letters from a to z.`
      if (banners.reduce((sum, word) => sum + word.length, 0) > 500000) return 'Banners: all words together may have at most 500,000 letters.'
    },
  },
  examples: [
    { in: { banners: ['toto', 'otto', 'tot'] }, out: 23, why: 'Each one before its own copy is covered in full: 4 + 4 + 3. Then “toto” covers 1 of “otto” and 2 of “tot”, “otto” 2 and 2, “tot” 3 of “toto” and 2 of “otto”.' },
    { in: { banners: ['new', 'pan'] }, out: 7, why: 'The n of “pan” covers the n of “new”. The other way round nothing agrees. With the copies that makes 3 + 3 + 1.' },
    { in: { banners: ['ski', 'ski'] }, out: 12, why: 'There are four ordered pairs, and 3 letters are covered in each.' },
  ],
  limits: [
    { is: '1 to 100,000 banners', so: 'There are up to 10 billion ordered pairs, too many to look at each of them.' },
    { is: '500,000 letters in all', met: ({ banners }) => banners.join('').length === 500000, so: 'The sum can go over 50 billion, far more than 32 bits hold.' },
  ],
  hints: [
    'Do not go through the pairs. Take one banner as the second and one of its beginnings. How many of all banners end with this piece?',
    'If you count the endings of all banners in a table first, each beginning finds its number with one look. Fingerprints keep the keys short.',
    'But a banner that ends with “oto” ends with “o” too, and only the longer one may count. “o” is the longest border of “oto”. So let “oto” count only the 2 letters that it has more than its border.',
  ],
  asks: {
    views: { one: { type: 'row', label: 'first banner', index: false }, two: { type: 'row', label: 'second banner', index: false }, total: { type: 'items', label: 'covered so far' } },
    *steps() {
      const hang = (say, one, two, k, total) => ({ say, one: { cells: one, tone: { good: range(one.length - k, one.length) } }, two: { cells: two, shift: one.length - k, tone: { good: range(0, k) } }, total: { cells: total } })
      yield hang('“toto” ends with “to”, and “tot” begins with it. Two letters are covered.', 'toto', 'tot', 2, [2])
      yield hang('The other way round it is “tot”, so three letters. Order counts.', 'tot', 'toto', 3, [2, 3])
      yield hang('The o alone would fit here as well. Only the longest overlap counts, and no longer one fits.', 'toto', 'otto', 1, [2, 3, 1])
      yield hang('A banner before a copy of itself is covered in full.', 'otto', 'otto', 4, [2, 3, 1, 4])
      yield hang('The other five pairs give 4, 2, 2, 2 and 3. All nine together make 23.', 'tot', 'tot', 3, [2, 3, 1, 4, 4, 2, 2, 2, 3])
    },
  },
  hidden: [
    { name: 'One banner, one letter', in: { banners: ['v'] }, breaks: 'Forgetting the copy. The only pair is the banner with itself, and it covers one letter.' },
    { name: 'Short ones and equal letters', in: { banners: ['ee', 'e', 'eee'] }, breaks: 'Adding up all overlaps of a pair. “ee” before “eee” fits with one letter and with two, and only the two count.', catches: ['Adds up every overlap of a pair', 'Takes the shortest overlap'] },
    { name: 'A whole word is covered', in: { banners: ['pinot', 'not', 'no'] }, breaks: 'Demanding that something of both banners stays free. “not” disappears in full under the end of “pinot”.', catches: ['Leaves a letter free on both'] },
    { name: 'Words painted twice', in: { banners: ['duo', 'duo', 'odd'] }, breaks: 'Putting the words into a set. Each banner counts, also when another one has the same word.', catches: ['Counts equal banners once'] },
    { name: 'Only the second order fits', in: { banners: ['yes', 'easy'] }, breaks: 'Looking at each pair in one order only. “easy” ends as “yes” begins, but not the other way round.', catches: ['Looks at each pair in one order only'] },
    { name: 'Nothing agrees', in: { banners: ['blue', 'grin', 'ham'] }, breaks: 'Counting pairs that do not agree. Only the three copies cover anything.' },
    { name: 'A border of a border', in: { banners: ['eekeeo', 'ooot', 'tot'] }, breaks: 'Going back to the shorter border only once when a letter does not fit. At the t of “ooot” neither “oo” nor “o” can go on.', catches: ['Goes back to the border only once', 'Adds up every overlap of a pair'] },
    { name: '40 banners by chance', size: 40, make: (r, n) => ({ banners: r.list(n, () => r.word(r.int(1, 6), 'ab')) }), breaks: 'Every rule that leaves out some pairs, or takes another overlap than the longest.', catches: ['Goes back to the border only once', 'Adds up every overlap of a pair', 'Takes the shortest overlap', 'Leaves a letter free on both', 'Counts equal banners once', 'Looks at each pair in one order only'] },
    { name: 'Largest size, 100,000 short words', size: 500000, make: (r, n) => ({ banners: many(n, 5, (size) => r.word(size, 'ab')) }), breaks: 'Comparing every pair. There are 10 billion of them.', catches: ['every-pair', 'Adds up in 32 bits'] },
    { name: 'Largest size, 100,000 times the same', size: 500000, make: (r, n) => ({ banners: many(n, 5, (size) => 'a'.repeat(size)) }), want: ({ banners }) => banners.length * banners.length * banners[0].length, breaks: 'Adding up in 32 bits. The sum is 50 billion.', catches: ['every-pair', 'Adds up in 32 bits'] },
    { name: 'Largest size, 5,000 words of 100 letters', size: 500000, make: (r, n) => ({ banners: many(n, 100, (size) => 'a'.repeat(size)) }), want: ({ banners }) => banners.length * banners.length * banners[0].length, breaks: 'Going through the letters of both banners for each of the 25 million pairs.', catches: ['every-pair', 'Adds up in 32 bits'] },
    { name: 'Largest size, blocks that differ at last', size: 500000, make: (r, n) => ({ banners: many(n, 50, (size, i) => `${'ab'.repeat(size).slice(0, size - 1)}${i % 2 ? 'a' : 'b'}`) }), breaks: 'Comparing ends and beginnings letter by letter. Many of them agree almost to the end.', catches: ['every-pair'] },
    { name: 'Largest size, one long word', size: 500000, make: (r, n) => ({ banners: [fibonacci(n)] }), want: ({ banners }) => banners[0].length, breaks: 'Trying each length from long to short, or keeping every ending as a text. It would take 125 billion letters of memory.' },
  ],
  random(r, n = r.int(1, 4)) {
    return { banners: n > 8 ? many(n, 8, () => r.word(r.int(1, 8), 'ab')) : r.list(n, () => r.word(r.int(1, 4), r.pick(['ab', 'ab', 'abc']))) }
  },

  approaches: [
    {
      id: 'every-pair',
      name: 'Read one banner after the other, for every pair',
      time: 'O(w · L)', space: 'O(L)', growth: false,
      cost: 'With w banners and L letters in all, the letters of every banner are read once for each of the w second banners. 100,000 banners with 500,000 letters make 50 billion steps.',
      idea: [
        'Take one banner as the second one. Note for each of its beginnings the longest border: the longest piece that is shorter and stands at its beginning and at its end.',
        'Now read a first banner letter by letter and keep `k`, the number of letters at the end of what was read that agree with a beginning of the second one. If the next letter does not fit, fall back to the border and try again.',
        'When the first banner has been read, `k` is the overlap of this pair.',
      ],
      right: 'After each letter `k` is the longest end of the part that was read which is also a beginning of the second banner. A longer one with the new letter must be an old one made longer, and the old ones are the borders, from long to short. So at the end `k` is what the task asks for, and it is added for every ordered pair.',
      use: 'For a few hundred banners, or when the overlap of each single pair is needed and not only the sum.',
      views: { one: { type: 'row', label: 'first banner', index: false }, two: { type: 'row', label: 'second banner', index: false }, table: { type: 'grid', look: 'table', label: 'covered: first (row), second (column)' } },
      *steps({ banners }) {
        const w = banners.length, rows = range(0, w).map(() => Array(w).fill(''))
        const table = (tone = {}) => ({ rows: rows.map((r) => [...r]), left: banners.map(String), top: banners.map(String), tone })
        let total = 0
        yield { at: 'begin', say: `${w === 1 ? 'There is one pair: the banner and its copy.' : `${w} banners make ${w * w} ordered pairs.`}`, vars: { total }, one: { cells: [''] }, two: { cells: [''] }, table: table() }
        for (let j = 0; j < w; j++) {
          const second = banners[j], back = range(1, second.length + 1).map((n) => border(second.slice(0, n)))
          yield { at: 'back', say: `Second is ${quote(second)}. The longest borders of its beginnings are ${back.join(', ')}.`, vars: { total }, one: { cells: [''], tone: {} }, two: { cells: second, shift: 0, tone: {} }, table: table() }
          for (let i = 0; i < w; i++) {
            const first = banners[i], k = overlap(first, second)
            total += k
            rows[i][j] = k
            yield { at: ['read', 'add'], say: k ? `${quote(first)} ends with ${quote(second.slice(0, k))}: ${k} covered.` : `No end of ${quote(first)} is a beginning of ${quote(second)}.`, vars: { first, k, total }, one: { cells: first, tone: { good: range(first.length - k, first.length) } }, two: { cells: second, shift: first.length - k, tone: { good: range(0, k) } }, table: table({ now: [[i, j]] }) }
          }
        }
        yield { at: 'end', say: `All numbers of the table together: ${total}.`, vars: { total }, one: { cells: [''], tone: {} }, two: { cells: [''], shift: 0, tone: {} }, table: table({ good: range(0, w).flatMap((i) => range(0, w).map((j) => [i, j])) }) }
        return total
      },
      code: {
        python: `
def covered_letters(banners):
    total = 0                                             #@ begin
    for second in banners:
        back, k = [0, 0], 0                               #@ back
        for letter in second[1:]:                         #@ back
            while k > 0 and second[k] != letter:          #@ back
                k = back[k]
            if second[k] == letter:                       #@ back
                k += 1
            back.append(k)                                #@ back

        for first in banners:
            k = 0                                         #@ read
            for letter in first:                          #@ read
                while k > 0 and (k == len(second) or second[k] != letter):  #@ read
                    k = back[k]
                if second[k] == letter:                   #@ read
                    k += 1
            total += k                                    #@ add
    return total                                          #@ end
`,
        js: `
function coveredLetters(banners) {
  let total = 0;                                          //@ begin
  for (const second of banners) {
    const back = [0, 0];                                  //@ back
    for (let i = 1, k = 0; i < second.length; i++) {      //@ back
      while (k > 0 && second[k] !== second[i]) k = back[k];  //@ back
      if (second[k] === second[i]) k++;                   //@ back
      back.push(k);                                       //@ back
    }

    for (const first of banners) {
      let k = 0;                                          //@ read
      for (const letter of first) {                       //@ read
        while (k > 0 && second[k] !== letter) k = back[k];  //@ read
        if (second[k] === letter) k++;                    //@ read
      }
      total += k;                                         //@ add
    }
  }
  return total;                                           //@ end
}
`,
        java: `
class Solution {
  static long coveredLetters(String[] banners) {
    long total = 0;                                       //@ begin
    for (String second : banners) {
      int m = second.length();                            //@ back
      int[] back = new int[m + 1];                        //@ back
      for (int i = 1, k = 0; i < m; i++) {                //@ back
        while (k > 0 && second.charAt(k) != second.charAt(i)) k = back[k];  //@ back
        if (second.charAt(k) == second.charAt(i)) k++;    //@ back
        back[i + 1] = k;                                  //@ back
      }

      for (String first : banners) {
        int k = 0;                                        //@ read
        for (int i = 0; i < first.length(); i++) {        //@ read
          char letter = first.charAt(i);                  //@ read
          while (k > 0 && (k == m || second.charAt(k) != letter)) k = back[k];  //@ read
          if (second.charAt(k) == letter) k++;            //@ read
        }
        total += k;                                       //@ add
      }
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long coveredLetters(const vector<string>& banners) {
  long long total = 0;                                    //@ begin
  for (const string& second : banners) {
    const int m = second.size();                          //@ back
    vector<int> back(m + 1);                              //@ back
    for (int i = 1, k = 0; i < m; i++) {                  //@ back
      while (k > 0 && second[k] != second[i]) k = back[k];  //@ back
      if (second[k] == second[i]) k++;                    //@ back
      back[i + 1] = k;                                    //@ back
    }

    for (const string& first : banners) {
      int k = 0;                                          //@ read
      for (char letter : first) {                         //@ read
        while (k > 0 && (k == m || second[k] != letter)) k = back[k];  //@ read
        if (second[k] == letter) k++;                     //@ read
      }
      total += k;                                         //@ add
    }
  }
  return total;                                           //@ end
}
`,
      },
    },
    {
      id: 'count-the-endings-first',
      name: 'Count the endings, then let each beginning ask',
      time: 'O(L)', space: 'O(L)', growth: false,
      cost: 'Every letter of every banner is touched twice: once when the endings are counted, once when the beginnings ask. Falling back to borders costs at most one more step for each letter. For 500,000 letters that is a few million steps.',
      idea: [
        'Go through all endings of all banners and count in a table how often each one occurs. An ending is not kept as a text but as a fingerprint, two numbers that grow with each letter.',
        'Now take a banner as the second one and go along its beginnings. The table says at once how many banners end with such a beginning. All of them can cover at least so many letters.',
        'But a longer overlap contains shorter ones: a banner that ends with “oto” also ends with “o”, the border of “oto”. So let each beginning count only the letters it has more than its longest border. The shorter overlaps have counted the others already.',
      ],
      right: 'Take one first and one second banner. All beginnings of the second that are an end of the first form a chain: the longest one, its longest border, the border of this, and so on down to nothing. Each of them adds its length minus the next length. In this sum everything cancels except the longest length, and that is the overlap. Equal fingerprints are nearly a proof that two pieces are equal, not quite. With two remainders near a billion a mistake is very unlikely for the million pieces here.',
      use: 'When a sum over all pairs is asked for and not the pairs themselves. Ask what one side gives to all others at once, and take off what was counted before.',
      views: { banner: { type: 'row', label: 'banner' }, ends: { type: 'map', label: 'ending: banners that have it' }, back: { type: 'row', label: 'longest border of each beginning', index: false }, adds: { type: 'row', label: 'banners · letters more than the border', index: false } },
      *steps({ banners }) {
        const ends = new Map(), blank = (n) => ({ cells: Array(n).fill(''), tone: {} })
        const table = (tone = {}) => ({ pairs: [...ends], tone })
        let total = 0
        yield { at: 'begin', say: 'The table of endings is empty. The pictures show the pieces, the code keeps their fingerprints.', vars: {}, banner: { cells: [''] }, ends: table(), back: blank(1), adds: blank(1) }
        for (const banner of banners) {
          const mine = range(0, banner.length).map((i) => banner.slice(i)).reverse()
          for (const end of mine) ends.set(end, (ends.get(end) ?? 0) + 1)
          yield { at: 'ends', say: `${quote(banner)} has ${banner.length} ${banner.length === 1 ? 'ending' : 'endings'}, from the last letter to the whole word. Each counts one more.`, vars: {}, banner: { cells: banner, tone: { now: range(0, banner.length) } }, ends: table({ now: [...new Set(mine)] }), back: blank(banner.length), adds: blank(banner.length) }
        }
        for (const banner of banners) {
          const back = [], adds = [], m = banner.length, row = (list) => range(0, m).map((i) => list[i] ?? '')
          for (let i = 0; i < m; i++) {
            const piece = banner.slice(0, i + 1), k = border(piece), count = ends.get(piece) ?? 0
            back.push(k)
            adds.push(count * (i + 1 - k))
            total += adds.at(-1)
            const say = !count ? `No banner ends with ${quote(piece)}.` : `${count === 1 ? '1 banner ends' : `${count} banners end`} with ${quote(piece)}. ${k ? `Its border ${quote(piece.slice(0, k))} has counted ${k} already` : 'It has no border'}: ${count} · ${i + 1 - k} = ${adds.at(-1)}.`
            yield { at: ['border', 'add'], say, vars: { i, k, total }, banner: { cells: banner, tone: { now: [i], pair: range(0, i) } }, ends: table(count ? { good: [piece] } : {}), back: { cells: row(back), tone: { now: [i] } }, adds: { cells: row(adds), tone: { now: [i] } } }
          }
        }
        yield { at: 'end', say: `Every beginning has asked. The sum is ${total}.`, vars: { total }, banner: { cells: [''], tone: {} }, ends: table(), back: blank(1), adds: blank(1) }
        return total
      },
      code: {
        python: `
def covered_letters(banners):
    P, Q, B, C = 1_000_000_007, 998_244_353, 911382323, 972663749
    ends = {}                                             #@ begin
    for banner in banners:
        a, b, u, v = 0, 0, 1, 1                           #@ ends
        for letter in reversed(banner):                   #@ ends
            x = ord(letter)                               #@ ends
            a, b = (a + x * u) % P, (b + x * v) % Q       #@ ends
            u, v = u * B % P, v * C % Q                   #@ ends
            ends[a * Q + b] = ends.get(a * Q + b, 0) + 1  #@ ends

    total = 0
    for banner in banners:
        back, k, a, b = [0, 0], 0, 0, 0
        for i, letter in enumerate(banner):
            x = ord(letter)                               #@ border
            a, b = (a * B + x) % P, (b * C + x) % Q       #@ border
            if i > 0:                                     #@ border
                while k > 0 and banner[k] != letter:
                    k = back[k]
                if banner[k] == letter:
                    k += 1
                back.append(k)
            total += ends.get(a * Q + b, 0) * (i + 1 - k)  #@ add
    return total                                          #@ end
`,
        js: QUICK,
        java: `
import java.util.*;

class Solution {
  static final long P = 1000000007, Q = 998244353, B = 911382323, C = 972663749;

  static long coveredLetters(String[] banners) {
    Map<Long, Integer> ends = new HashMap<>();            //@ begin
    for (String banner : banners) {
      long a = 0, b = 0, u = 1, v = 1;                    //@ ends
      for (int i = banner.length() - 1; i >= 0; i--) {    //@ ends
        int x = banner.charAt(i);                         //@ ends
        a = (a + x * u) % P;                              //@ ends
        b = (b + x * v) % Q;                              //@ ends
        u = u * B % P;                                    //@ ends
        v = v * C % Q;                                    //@ ends
        ends.merge(a * Q + b, 1, Integer::sum);           //@ ends
      }
    }

    long total = 0;
    for (String banner : banners) {
      int[] back = new int[banner.length() + 1];
      long a = 0, b = 0;
      for (int i = 0, k = 0; i < banner.length(); i++) {
        char x = banner.charAt(i);                        //@ border
        a = (a * B + x) % P;                              //@ border
        b = (b * C + x) % Q;                              //@ border
        if (i > 0) {                                      //@ border
          while (k > 0 && banner.charAt(k) != x) k = back[k];
          if (banner.charAt(k) == x) k++;
          back[i + 1] = k;
        }
        total += (long) ends.getOrDefault(a * Q + b, 0) * (i + 1 - k);  //@ add
      }
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

long long coveredLetters(const vector<string>& banners) {
  const long long P = 1000000007, Q = 998244353, B = 911382323, C = 972663749;
  size_t letters = 0;                                     //@ begin
  for (const string& banner : banners) letters += banner.size();  //@ begin
  unordered_map<long long, int> ends;                     //@ begin
  ends.reserve(2 * letters);                              //@ begin
  for (const string& banner : banners) {
    long long a = 0, b = 0, u = 1, v = 1;                 //@ ends
    for (int i = (int)banner.size() - 1; i >= 0; i--) {   //@ ends
      a = (a + banner[i] * u) % P;                        //@ ends
      b = (b + banner[i] * v) % Q;                        //@ ends
      u = u * B % P;                                      //@ ends
      v = v * C % Q;                                      //@ ends
      ends[a * Q + b]++;                                  //@ ends
    }
  }

  long long total = 0;
  for (const string& banner : banners) {
    vector<int> back(banner.size() + 1);
    long long a = 0, b = 0;
    for (int i = 0, k = 0; i < (int)banner.size(); i++) {
      a = (a * B + banner[i]) % P;                        //@ border
      b = (b * C + banner[i]) % Q;                        //@ border
      if (i > 0) {                                        //@ border
        while (k > 0 && banner[k] != banner[i]) k = back[k];
        if (banner[k] == banner[i]) k++;
        back[i + 1] = k;
      }
      auto it = ends.find(a * Q + b);                     //@ add
      if (it != ends.end()) total += (long long)it->second * (i + 1 - k);  //@ add
    }
  }
  return total;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Adds up every overlap of a pair', js: plain.replace('* (i + 1 - k)', '* (i + 1)') },
    { name: 'Goes back to the border only once', js: plain.replace('while (k > 0 && banner[k] !== banner[i])', 'if (k > 0 && banner[k] !== banner[i])') },
    { name: 'Takes the shortest overlap', js: PAIRS({ down: false }) },

    { name: 'Looks at each pair in one order only', js: PAIRS({ from: 'i' }) },
    { name: 'Counts equal banners once', js: PAIRS({ list: '[...new Set(banners)]' }) },
    { name: 'Leaves a letter free on both', js: PAIRS({ most: 'Math.min(one.length - 1, two.length - 1) + (one === two ? 1 : 0)' }) },
    { name: 'Adds up in 32 bits', js: plain.replace('total += many[slot(a, b)] * (i + 1 - k);', 'total = (total + many[slot(a, b)] * (i + 1 - k)) | 0;') },
  ],
  mistakes: [
    { title: 'Every overlap instead of the longest', text: 'Two banners can fit in several ways. Whoever adds up what each beginning finds in the table counts the short ones on top of the long one. Each beginning may only add what it has more than its longest border.', wrong: 'Adds up every overlap of a pair', shows: { banners: ['papa', 'pap'] } },
    { title: 'A whole word may disappear', text: 'The overlap does not have to be shorter than both words. A short banner can be covered in full by the end of a long one, and the long one still counts.', wrong: 'Leaves a letter free on both', shows: { banners: ['town', 'own'] } },
    { title: 'The order of the pair', text: 'The end of the first must agree with the beginning of the second. Changed round, it is another pair with another overlap. So n banners make n · n pairs, and not half as many.', wrong: 'Looks at each pair in one order only', shows: { banners: ['red', 'deer'] } },
    { title: 'Equal words are several banners', text: 'If a word is painted three times, it is the first banner three times and the second one three times as well, which makes nine pairs. A set of the words loses them.', wrong: 'Counts equal banners once', shows: { banners: ['zoo', 'zoo'] } },
  ],
  questions: [
    { q: 'Why does everything cancel except the longest length?', a: 'Say a pair fits with 5, 3 and 1 letters. Then 3 is the longest border of the 5 letters, and 1 the one of the 3. The three beginnings add 5 − 3, 3 − 1 and 1 − 0. Together that is 5.' },
    { q: 'Is there a way without fingerprints?', a: 'Yes. Put all banners into one tree of letters with links to the longest known ending, and let each banner mark the point where it stops. Added up along the links, each point knows how many banners end with it. That is exact, but it takes more code and up to 26 numbers for each letter.' },
    { q: 'How would you find the sum without the copies?', a: 'Take off the length of each banner, because a word before its own copy is always covered in full. All other pairs stay as they are, also those of two banners with the same word.' },
    { q: 'Why count the endings and not the beginnings?', a: 'Both is possible. But the borders have to belong to the side that asks. For beginnings they come from reading the word once from left to right. If the endings asked, every word would have to be read backwards.' },
  ],
  related: ['join-words-with-the-largest-overlap', 'longest-border-of-every-beginning', 'common-beginnings-of-sorted-endings', 'are-two-pieces-of-a-text-equal'],
}
