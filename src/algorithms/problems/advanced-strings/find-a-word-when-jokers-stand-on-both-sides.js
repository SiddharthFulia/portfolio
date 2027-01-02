const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const agree = (x, y) => x === y || x === '?' || y === '?'
const code = (sign) => (sign === '?' ? 0 : sign.charCodeAt(0) - 96)
// For one place the three sums: squares of the book, products, squares of the note, each only where both have a letter
const sumsAt = (book, note, place) => range(0, note.length).reduce(([s, t, u], k) => {
  const a = code(book[place + k]), b = code(note[k])
  return a && b ? [s + a * a, t + a * b, u + b * b] : [s, t, u]
}, [0, 0, 0])
const places = (book, note) => range(0, book.length - note.length + 1)

// Tries every place. What is wrong is put in.
const PLACES = ({ same = 'a === b || a === "?" || b === "?"', turned = 'k', last = 'place + m <= n', on = 'place++', sum = '' }) => `
function whereItFits(book, note) {
  const n = book.length, m = note.length, out = [];
  const number = (sign) => (sign === '?' ? 0 : sign.charCodeAt(0) - 96);
  const fitsAt = (place) => {
    let total = 0;
    for (let k = 0; k < m; k++) {
      const a = book[place + k], b = note[${turned}];
      ${sum || `if (!(${same})) return false;`}
    }
    return total === 0;
  };
  for (let place = 0; ${last};) {
    if (fitsAt(place)) { out.push(place); ${on}; } else place++;
  }
  return out;
}
`

export default {
  rank: 6023,
  title: 'Find a word when jokers stand on both sides',
  known: ['wildcard matching by convolution', 'fast Fourier transform'],
  also: ['string matching with wildcards in text and pattern', 'pattern matching with don\'t cares', 'FFT string matching'],
  level: 'hard',
  sections: ['number-theory', 'strings'],
  parts: { 'advanced-strings': 'fuzzy-and-compression', 'number-theory': 'polynomials', strings: 'pattern-search' },
  tags: ['string matching', 'divide and conquer', 'bitmask', 'maths'],
  topics: ['divide-conquer'],
  about: 'Water has washed letters out of a logbook and out of a note copied from it. At which places can the note have been copied?',

  task: [
    'Water has got into the logbook of an old ship. Its text is given as `book`, with a `?` for each letter that is washed out. Long ago somebody copied a passage onto a `note`, letter by letter, and this note has become wet as well. A washed out letter may have been any letter, in the book as well as on the note.',
    'Return all places at which the note can have been copied from the book, counted from 0 and in rising order. At such a place the whole note lies inside the book, and wherever both still have a letter, it is the same one. If the note is longer than the book, the list is empty.',
  ],
  call: {
    name: 'whereItFits',
    takes: {
      book: { type: 'string', label: 'Book', least: 1, upTo: 150000, most: 10, letters: 'a-z?', lettersSay: 'only small letters, and ? for one that is washed out' },
      note: { type: 'string', label: 'Note', least: 1, upTo: 75000, most: 6, letters: 'a-z?', lettersSay: 'only small letters, and ? for one that is washed out' },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { book: 'be?dbad?e', note: 'b?d' }, out: [0, 4], why: 'At place 0 the b agrees, and the other two meet a washed out letter. At place 4 stands “bad”. At place 6 the d of the book is no b.' },
    { in: { book: 'sail?r', note: '?a' }, out: [0, 3], why: 'At place 0 the a agrees. At place 3 the l meets the washed out letter of the note, and the a meets the one of the book.' },
    { in: { book: 'fog', note: 'f?ggy' }, out: [], why: 'The note has five signs and the book only three.' },
  ],
  limits: [
    { is: 'A book of 1 to 150,000 signs', so: 'With a note half as long there are 75,001 places.' },
    { is: 'A note of 1 to 75,000 signs', so: 'Holding it against the book at every place can take more than 5 billion comparisons.' },
  ],
  hints: [
    'The searches that go on where a piece has agreed do not work here: “be?” agrees with “b?d”, and so does “bad”, but “be?” and “bad” do not agree. Look for a way that asks all places anew, but many at once.',
    'One way: keep one bit for each place, 64 of them in one number. Every letter of the note crosses out the places at which the book has another letter.',
    'The other way: make a number of each letter and add up the squares of the differences. The sum is 0 exactly where the note fits. Written out, a² − 2ab + b², it is made of three sums, and each of them is one multiplication of two very long numbers.',
  ],
  asks: {
    views: { book: { type: 'row', label: 'book' }, note: { type: 'row', label: 'note, held below it', index: false }, found: { type: 'items', label: 'places that fit' } },
    *steps({ book, note }) {
      const hold = (say, place, found, good = [], bad = [], free = []) => ({ say, book: { cells: book, tone: { good: good.map((k) => place + k), bad: bad.map((k) => place + k), pair: free.map((k) => place + k) } }, note: { cells: note, shift: place, tone: { good, bad, pair: free } }, found: { cells: found } })
      yield hold('At place 0 the b agrees. The e meets a ?, and the d meets one too. That fits.', 0, [0], [0], [], [1, 2])
      yield hold('At place 1 the e of the book stands over the b of the note. That does not fit.', 1, [0], [2], [0], [1])
      yield hold('At place 4 both letters agree, and the a may be what is washed out on the note.', 4, [0, 4], [0, 2], [], [1])
      yield hold('The last place is 6. Here d and b differ, so the answer is [0, 4].', 6, [0, 4], [], [0], [1, 2])
    },
  },
  hidden: [
    { name: 'One washed out sign', in: { book: '?', note: 'w' }, breaks: 'Comparing a washed out letter of the book like any other sign.', catches: ['Takes ? in the book for a letter'] },
    { name: 'The note is longer', in: { book: '??', note: '???' }, breaks: 'Reading over the end of the book. Nothing there speaks against the note, but it does not fit in.' },
    { name: 'As long as the book', in: { book: 'anch?r', note: 'an?hor' }, breaks: 'Forgetting the last place. Here it is the first one as well.', catches: ['Forgets the last place', 'Takes ? on the note for a letter'] },
    { name: 'Agreeing is not handed on', in: { book: 't?o?', note: 'tot' }, breaks: 'The search with borders. What agreed with the note need not agree with a piece of the note further in front.', catches: ['Searches with borders'] },
    { name: 'The differences cancel out', in: { book: 'mnnm', note: 'nm' }, breaks: 'Adding up differences that are not squared. At place 0 they are −1 and +1, which makes 0.', catches: ['Adds the differences without squares'] },
    { name: 'The same backwards', in: { book: 'tubebut', note: 'but' }, breaks: 'Forgetting to turn the note round, or turning it where it is not needed. “tub” at place 0 is the note read backwards.', catches: ['Reads the note backwards'] },
    { name: 'Places that overlap', in: { book: 'aaaaa', note: 'a?a' }, breaks: 'Going on behind the end of a place that fits. The next one begins one letter later.', catches: ['Jumps on by the whole note'] },
    { name: '200 signs of few kinds', size: 200, make: (r, n) => ({ book: r.word(n, 'ab??'), note: r.word(Math.min(4, n), 'ab?') }), breaks: 'Every rule that treats ? as a letter on one side, or trusts what agreed before.', catches: ['Searches with borders', 'Takes ? in the book for a letter', 'Takes ? on the note for a letter', 'Jumps on by the whole note'] },
    { name: 'Largest size, one wrong letter at last', size: 150000, make: (r, n) => ({ book: 'z'.repeat(n), note: `${'z'.repeat(Math.max(0, (n >> 1) - 1))}y` }), want: () => [], breaks: 'Comparing letter by letter: 75,000 letters agree at each place before the last one does not. And the sum of squares is 1 everywhere, while its parts are near 50 million.', catches: ['place-by-place: python, js, cpp'], near: ['place-by-place: java'] },
    { name: 'Largest size, nothing left on the note', size: 150000, make: (r, n) => ({ book: 'a'.repeat(n), note: '?'.repeat(n >> 1) }), want: ({ book, note }) => range(0, book.length - note.length + 1), breaks: 'Comparing letter by letter, because every place fits to the end. All 75,001 places are right.', catches: ['place-by-place: python, js, cpp'], near: ['place-by-place: java'] },
    { name: 'Largest size, two letters in turn', size: 150000, make: (r, n) => ({ book: 'qr'.repeat(n).slice(0, n), note: 'q?'.repeat(n).slice(0, n >> 1) }), breaks: 'Comparing letter by letter. Every second place fits, and there all 75,000 signs have to be read.', catches: ['place-by-place: python, js'], near: ['place-by-place: java, cpp'] },
    { name: 'Largest size, copied from the book', size: 150000, make(r, n) { const book = r.word(n, 'abcdefghijklmnopqrstuvwxyz'), m = n >> 1, at = r.int(0, n - m), wet = (text) => [...text].map((c) => (r.chance(0.3) ? '?' : c)).join(''); return { book: wet(book), note: wet(book.slice(at, at + m)) } }, breaks: 'Taking a washed out letter for a wrong one. There is exactly one place, and about half of all pairs meet a ? there.' },
    { name: 'Largest size, a short note', size: 150000, make: (r, n) => ({ book: r.word(n, 'ab????'), note: r.word(Math.min(5, n), 'ab?') }), breaks: 'Going on by more than one place. Many places fit, and they overlap.' },
  ],
  random(r, n = r.int(1, 8)) {
    return { book: r.word(n, r.pick(['ab?', 'ab??', 'abc?'])), note: r.word(Math.max(1, n > 8 ? n >> 1 : r.int(1, r.chance(0.1) ? 6 : Math.min(4, n))), r.pick(['ab?', 'abc?'])) }
  },
  worst: (n) => ({ book: 'z'.repeat(n), note: `${'z'.repeat(Math.max(0, (n >> 1) - 1))}y` }),

  approaches: [
    {
      id: 'place-by-place',
      name: 'Hold the note against every place',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each of the n − m + 1 places up to m letters are compared. With 150,000 and 75,000 signs that can be 5.6 billion comparisons.',
      idea: 'For every place go along the note. As long as two signs are equal or one of them is a `?`, go on. At the first pair that differs the place is out. If the end of the note is reached, the place fits.',
      right: 'It is the task word by word: a place is taken exactly when no pair of letters speaks against it, and every place at which the whole note lies inside the book is tried.',
      use: 'For short notes, or when the letters differ early nearly everywhere. Then only a few comparisons are needed for each place.',
      views: { book: { type: 'row', label: 'book' }, note: { type: 'row', label: 'note', index: false }, found: { type: 'items', label: 'places that fit' } },
      *steps({ book, note }) {
        const found = [], m = note.length
        yield { at: 'begin', say: m > book.length ? 'The note is longer than the book, so there is no place to try.' : `The note has ${m} ${m === 1 ? 'sign' : 'signs'}, so the last place is ${book.length - m}.`, vars: {}, book: { cells: book }, note: { cells: note }, found: { cells: [] } }
        for (const place of places(book, note)) {
          const k = range(0, m).find((i) => !agree(book[place + i], note[i])) ?? m, seen = range(0, k), fits = k === m
          if (fits) found.push(place)
          const tone = (shift) => ({ good: seen.filter((i) => book[place + i] === note[i]).map((i) => i + shift), pair: seen.filter((i) => book[place + i] !== note[i]).map((i) => i + shift), bad: fits ? [] : [k + shift] })
          yield { at: ['compare', ...(fits ? ['fits'] : [])], say: fits ? `Place ${place}: nothing speaks against ${quote(book.slice(place, place + m))}. It fits.` : `Place ${place}: ${book[place + k]} in the book, ${note[k]} on the note. Out.`, vars: { place, k }, book: { cells: book, tone: tone(place) }, note: { cells: note, shift: place, tone: tone(0) }, found: { cells: [...found], tone: fits ? { now: [found.length - 1] } : {} } }
        }
        yield { at: 'end', say: found.length ? `All places are tried. The note fits at ${list(found)}.` : 'The note fits nowhere.', vars: {}, book: { cells: book, tone: {} }, note: { cells: note, tone: {} }, found: { cells: [...found], tone: { good: range(0, found.length) } } }
        return found
      },
      code: {
        python: `
def where_it_fits(book, note):
    found, m = [], len(note)                              #@ begin
    for place in range(len(book) - m + 1):
        k = 0                                             #@ compare
        while k < m and (book[place + k] == note[k]       #@ compare
                         or "?" in (book[place + k], note[k])):  #@ compare
            k += 1
        if k == m:                                        #@ compare
            found.append(place)                           #@ fits
    return found                                          #@ end
`,
        js: `
function whereItFits(book, note) {
  const found = [], m = note.length;                      //@ begin
  const agree = (x, y) => x === y || x === '?' || y === '?';
  for (let place = 0; place + m <= book.length; place++) {
    let k = 0;                                            //@ compare
    while (k < m && agree(book[place + k], note[k])) k++;  //@ compare
    if (k === m) {                                        //@ compare
      found.push(place);                                  //@ fits
    }
  }
  return found;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean agree(char x, char y) {
    return x == y || x == '?' || y == '?';
  }

  static List<Integer> whereItFits(String book, String note) {
    List<Integer> found = new ArrayList<>();              //@ begin
    int m = note.length();                                //@ begin
    for (int place = 0; place + m <= book.length(); place++) {
      int k = 0;                                          //@ compare
      while (k < m && agree(book.charAt(place + k), note.charAt(k))) k++;  //@ compare
      if (k == m) {                                       //@ compare
        found.add(place);                                 //@ fits
      }
    }
    return found;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> whereItFits(const string& book, const string& note) {
  vector<int> found;                                      //@ begin
  const int n = book.size(), m = note.size();             //@ begin
  auto agree = [](char x, char y) { return x == y || x == '?' || y == '?'; };
  for (int place = 0; place + m <= n; place++) {
    int k = 0;                                            //@ compare
    while (k < m && agree(book[place + k], note[k])) k++;  //@ compare
    if (k == m) {                                         //@ compare
      found.push_back(place);                             //@ fits
    }
  }
  return found;                                           //@ end
}
`,
      },
    },
    {
      id: 'one-bit-for-every-place',
      name: 'One bit for every place, 64 at a time',
      time: 'O(n · m / 64)', space: 'O(26 · n / 64)', growth: false,
      cost: 'For each letter of the note one walk over the places, but 64 of them lie in one number and are done at once (32 in JavaScript). For the largest input that is about 90 million steps instead of 5.6 billion.',
      idea: [
        'Keep one bit for each place: 1 as long as nothing speaks against it. All begin with 1.',
        'For every letter write down a row of bits that says at which signs of the book it may stand: where the letter itself is, and where a `?` is.',
        'If letter k of the note is a d, a place only stays when a d may stand k signs further on. So move the row of d by k and keep the places that have a 1 in both rows. A `?` on the note crosses out nothing.',
      ],
      right: 'A place keeps its bit only if each letter of the note may stand where it would lie, and these are all the conditions there are. Moving the row by k makes the bit of sign place + k the bit of the place itself.',
      use: 'When a slow way has to be made a lot quicker with little code. Many yes or no answers that go through the same steps can share one number.',
      views: { book: { type: 'row', label: 'book' }, note: { type: 'row', label: 'note', index: false }, may: { type: 'row', label: 'this letter may stand k signs further on', index: false }, fits: { type: 'row', label: 'places that are still possible' } },
      *steps({ book, note }) {
        const n = book.length, m = note.length, count = Math.max(0, n - m + 1), blank = Array(n).fill('')
        if (m > n) { yield { at: 'long', say: 'The note is longer than the book. It fits nowhere.', vars: {}, book: { cells: book }, note: { cells: note }, may: { cells: blank }, fits: { cells: blank } }; return [] }
        let fits = Array(count).fill(1)
        const row = (bits) => range(0, n).map((i) => bits[i] ?? '')
        yield { at: ['rows', 'all'], say: `For each letter of the note it is noted where it may stand. All ${count} ${count === 1 ? 'place is' : 'places are'} possible at first.`, vars: {}, book: { cells: book }, note: { cells: note }, may: { cells: blank }, fits: { cells: row(fits) } }
        for (let k = 0; k < m; k++) {
          if (note[k] === '?') { yield { at: 'skip', say: `Sign ${k} of the note is washed out. It speaks against no place.`, vars: { k }, book: { cells: book, tone: {} }, note: { cells: note, tone: { now: [k] } }, may: { cells: blank, tone: {} }, fits: { cells: row(fits), tone: {} } }; continue }
          const may = range(0, count).map((i) => +agree(book[i + k], note[k])), next = fits.map((x, i) => x & may[i]), out = range(0, count).filter((i) => fits[i] && !next[i])
          fits = next
          yield { at: 'cross', say: `Sign ${k} of the note is ${note[k]}, so an ${note[k]} or a ? must stand ${k ? `${k} further on` : 'at the place itself'}. ${out.length ? `Crossed out: ${list(out)}.` : 'Nothing is crossed out.'}`.replace(/an ([^aefhilmnorsx]) or/, 'a $1 or'), vars: { k }, book: { cells: book, tone: { pair: range(k, n).filter((i) => agree(book[i], note[k])) } }, note: { cells: note, tone: { now: [k] } }, may: { cells: row(may), tone: { pair: range(0, count).filter((i) => may[i]) } }, fits: { cells: row(fits), tone: { bad: out } } }
        }
        const found = range(0, count).filter((i) => fits[i])
        yield { at: 'read', say: found.length ? `The places that still have a 1: ${list(found)}.` : 'No place has a 1 any more.', vars: {}, book: { cells: book, tone: {} }, note: { cells: note, tone: {} }, may: { cells: blank, tone: {} }, fits: { cells: row(fits), tone: { good: found } } }
        return found
      },
      code: {
        python: `
def where_it_fits(book, note):
    n, m = len(book), len(note)
    if m > n:
        return []                                         #@ long
    may = {}                                              #@ rows
    for letter in set(note) - {"?"}:                      #@ rows
        bits = {ord(x): "1" if x in (letter, "?") else "0" for x in set(book)}
        may[letter] = int(book[::-1].translate(bits), 2)

    fits = (1 << (n - m + 1)) - 1                         #@ all
    for k, letter in enumerate(note):
        if letter == "?":                                 #@ skip
            continue                                      #@ skip
        fits &= may[letter] >> k                          #@ cross
    row = reversed(bin(fits)[2:])                         #@ read
    return [place for place, bit in enumerate(row) if bit == "1"]  #@ read
`,
        js: `
function whereItFits(book, note) {
  const n = book.length, m = note.length;
  if (m > n) return [];                                   //@ long
  const may = new Map();                                  //@ rows
  for (const letter of new Set(note)) {                   //@ rows
    const bits = new Uint32Array((n >> 5) + 2);           //@ rows
    for (let i = 0; i < n; i++) {                         //@ rows
      if (book[i] === letter || book[i] === '?') bits[i >> 5] |= 1 << (i & 31);
    }
    may.set(letter, bits);                                //@ rows
  }

  const fits = new Uint32Array(((n - m) >> 5) + 1).fill(0xffffffff);  //@ all
  for (let k = 0; k < m; k++) {
    if (note[k] === '?') {                                //@ skip
      continue;                                           //@ skip
    }
    const bits = may.get(note[k]), far = k >> 5, turn = k & 31;  //@ cross
    for (let w = 0; w < fits.length; w++) {               //@ cross
      const high = turn ? bits[w + far + 1] << (32 - turn) : 0;  //@ cross
      fits[w] &= (bits[w + far] >>> turn) | high;         //@ cross
    }
  }

  const found = [];                                       //@ read
  for (let place = 0; place + m <= n; place++) {          //@ read
    if ((fits[place >> 5] >>> (place & 31)) & 1) found.push(place);  //@ read
  }
  return found;                                           //@ read
}
`,
        java: `
import java.util.*;

class Solution {
  static List<Integer> whereItFits(String book, String note) {
    int n = book.length(), m = note.length();
    List<Integer> found = new ArrayList<>();
    if (m > n) return found;                              //@ long
    long[][] may = new long[128][];                       //@ rows
    for (char letter : note.toCharArray()) {              //@ rows
      if (may[letter] != null) continue;                  //@ rows
      may[letter] = new long[(n >> 6) + 2];               //@ rows
      for (int i = 0; i < n; i++) {                       //@ rows
        char x = book.charAt(i);                          //@ rows
        if (x == letter || x == '?') may[letter][i >> 6] |= 1L << (i & 63);
      }
    }

    long[] fits = new long[((n - m) >> 6) + 1];           //@ all
    Arrays.fill(fits, -1L);                               //@ all
    for (int k = 0; k < m; k++) {
      if (note.charAt(k) == '?') {                        //@ skip
        continue;                                         //@ skip
      }
      long[] bits = may[note.charAt(k)];                  //@ cross
      int far = k >> 6, turn = k & 63;                    //@ cross
      for (int w = 0; w < fits.length; w++) {             //@ cross
        long high = turn > 0 ? bits[w + far + 1] << (64 - turn) : 0;  //@ cross
        fits[w] &= (bits[w + far] >>> turn) | high;       //@ cross
      }
    }

    for (int place = 0; place + m <= n; place++) {        //@ read
      if (((fits[place >> 6] >>> (place & 63)) & 1) == 1) found.add(place);  //@ read
    }
    return found;                                         //@ read
  }
}
`,
        cpp: `
#include <cstdint>
#include <string>
#include <vector>
using namespace std;

vector<int> whereItFits(const string& book, const string& note) {
  const int n = book.size(), m = note.size();
  if (m > n) return {};                                   //@ long
  vector<vector<uint64_t>> may(128);                      //@ rows
  for (char letter : note) {                              //@ rows
    auto& bits = may[letter];                             //@ rows
    if (!bits.empty()) continue;                          //@ rows
    bits.assign((n >> 6) + 2, 0);                         //@ rows
    for (int i = 0; i < n; i++) {                         //@ rows
      if (book[i] == letter || book[i] == '?') bits[i >> 6] |= uint64_t(1) << (i & 63);
    }
  }

  vector<uint64_t> fits(((n - m) >> 6) + 1, ~uint64_t(0));  //@ all
  for (int k = 0; k < m; k++) {
    if (note[k] == '?') {                                 //@ skip
      continue;                                           //@ skip
    }
    const uint64_t* bits = may[note[k]].data() + (k >> 6);  //@ cross
    const int turn = k & 63, size = fits.size();          //@ cross
    for (int w = 0; w < size; w++) {                      //@ cross
      const uint64_t high = turn ? bits[w + 1] << (64 - turn) : 0;  //@ cross
      fits[w] &= bits[w] >> turn | high;                  //@ cross
    }
  }

  vector<int> found;                                      //@ read
  for (int place = 0; place + m <= n; place++) {          //@ read
    if (fits[place >> 6] >> (place & 63) & 1) found.push_back(place);  //@ read
  }
  return found;                                           //@ read
}
`,
      },
    },
    {
      id: 'sums-of-squares-as-products',
      name: 'Sums of squares from three long products',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Seven times a row of 262,144 numbers is turned into waves or back, each time in 18 rounds over the row. Python hands this to the long numbers of `decimal`, which are multiplied in the same way inside.',
      idea: [
        'Give each letter its number in the alphabet, a for the book and b for the note. Add up (a − b)² at one place over all pairs in which both have a letter. Squares cannot cancel each other out, so the sum is 0 exactly when the note fits.',
        'Since (a − b)² = a² − 2ab + b², the sum has three parts. The first one adds a² wherever the note has a letter: that is a² times 1 or 0. The last one is the same with b², and the middle one adds a times b.',
        'Such a sum of products for every place at once is what comes out when two long numbers are multiplied on paper: if the note is written backwards, the digit m − 1 places behind a place collects exactly the pairs of this place.',
        'Long numbers are multiplied quickly by waves: turn both rows into the strengths of waves by halving again and again, multiply wave by wave, and turn the result back.',
      ],
      right: 'The digit number s of a product adds a[i] · b[j] over all i + j = s. With the note turned round, j = m − 1 − k, and for s = place + m − 1 this means i = place + k: letter k of the note meets its partner. Waves are numbers with decimals, so the sums are not exact to the last digit. But all of them are whole numbers below 50 million, and the error is far under one millionth. So everything below a half is a 0.',
      use: 'When something has to be added up over all shifts of two rows against each other: fitting with jokers, sums of two dice with many faces, blurring a picture.',
      views: { book: { type: 'row', label: 'book' }, a: { type: 'row', label: 'its numbers, 0 for washed out', index: false }, b: { type: 'row', label: 'numbers of the note, turned round', index: false }, sums: { type: 'grid', look: 'table', label: 'sums for every place' } },
      *steps({ book, note }) {
        const n = book.length, m = note.length, all = places(book, note), a = [...book].map(code), b = [...note].map(code), turned = [...b].reverse()
        if (m > n) { yield { at: 'long', say: 'The note is longer than the book. It fits nowhere.', vars: {}, book: { cells: book }, a: { cells: a }, b: { cells: b }, sums: { rows: [['']] } }; return [] }
        const sums = all.map((place) => sumsAt(book, note, place)), left = ['a²', '-2ab', 'b²', 'sum'], top = all.map(String)
        const rows = [sums.map((x) => x[0]), sums.map((x) => -2 * x[1]), sums.map((x) => x[2]), sums.map(([s, t, u]) => s - 2 * t + u)]
        const table = (upTo, tone = {}) => ({ rows: rows.map((r, i) => (i < upTo ? r : r.map(() => ''))), left, top, tone })
        yield { at: 'numbers', say: `a is 1, b is 2 and so on, washed out is 0. The note is ${list(b)}, turned round ${list(turned)}.`, vars: {}, book: { cells: book }, a: { cells: a }, b: { cells: turned }, sums: table(0) }
        const told = [
          'First product: the squares of the book, wherever the note has a letter. It gives this sum for all places at once.',
          'Second product: number of the book times number of the note, taken twice and away.',
          'Third product: the squares of the note, wherever the book has a letter.',
        ], powers = [[2, 0, 1], [1, 1, -2], [0, 2, 1]]
        for (let i = 0; i < 3; i++) yield { at: 'product', say: told[i], vars: { p: powers[i][0], q: powers[i][1], times: powers[i][2] }, book: { cells: book }, a: { cells: a, tone: { pair: range(0, n).filter((k) => a[k]) } }, b: { cells: turned, tone: { pair: range(0, m).filter((k) => turned[k]) } }, sums: table(i + 1, { now: all.map((_, c) => [i, c]) }) }
        const found = all.filter((p) => rows[3][p] === 0), other = all.find((p) => rows[3][p])
        yield { at: 'read', say: `The three together are the squares of the differences.${other === undefined ? '' : ` At place ${other} they make ${rows[3][other]}, so a letter differs there.`}`, vars: {}, book: { cells: book }, a: { cells: a, tone: {} }, b: { cells: turned, tone: {} }, sums: table(4, { good: found.map((p) => [3, p]), bad: all.filter((p) => rows[3][p]).map((p) => [3, p]) }) }
        yield { at: 'end', say: found.length ? `The sum is 0 at ${list(found)}. There the note fits.` : 'The sum is 0 nowhere. The note does not fit.', vars: {}, book: { cells: book, tone: { good: found } }, sums: table(4, { good: found.map((p) => [3, p]) }) }
        return found
      },
      code: {
        python: `
from decimal import Context, Decimal, MAX_EMAX, MAX_PREC, MIN_EMIN, setcontext

def where_it_fits(book, note):
    n, m = len(book), len(note)
    if m > n:
        return []                                         #@ long
    setcontext(Context(prec=MAX_PREC, Emax=MAX_EMAX, Emin=MIN_EMIN))
    a = [0 if x == "?" else ord(x) - 96 for x in book]    #@ numbers
    b = [0 if x == "?" else ord(x) - 96 for x in reversed(note)]  #@ numbers

    def long_number(codes, power):  # eight digits for each sign
        digits = ["00000000"] + [str(c ** power).zfill(8) for c in range(1, 27)]
        return Decimal("".join([digits[c] for c in codes]))

    total = Decimal(0)
    for p, q, times in (2, 0, 1), (1, 1, -2), (0, 2, 1):  #@ product
        total += times * (long_number(a, p) * long_number(b, q))  #@ product

    row = format(total, "f").zfill(8 * (n + m - 1))       #@ read
    found = []                                            #@ read
    for place in range(n - m + 1):                        #@ read
        end = 8 * (place + m)                             #@ read
        if row[end - 8:end] == "00000000":                #@ read
            found.append(place)
    return found                                          #@ end
`,
        js: `
function whereItFits(book, note) {
  const n = book.length, m = note.length;
  if (m > n) return [];                                   //@ long
  const number = (x) => (x === '?' ? 0 : x.charCodeAt(0) - 96);
  const a = Array.from(book, number), b = Array.from(note, number).reverse();  //@ numbers
  let size = 1;
  while (size < n) size *= 2;
  const half = size >> 1, cos = new Float64Array(half), sin = new Float64Array(half);
  for (let t = 0; t < half; t++) {
    cos[t] = Math.cos((2 * Math.PI * t) / size);
    sin[t] = Math.sin((2 * Math.PI * t) / size);
  }
  const waves = (row, power) => {
    const re = new Float64Array(size), im = new Float64Array(size);
    row.forEach((x, i) => { re[i] = x ? x ** power : 0; });
    for (let gap = half, step = 1; gap > 0; gap >>= 1, step *= 2) {
      for (let i = 0; i < size; i++) {
        if (i & gap) continue;
        const j = i + gap, t = (i & (gap - 1)) * step, x = re[i] - re[j], y = im[i] - im[j];
        re[i] += re[j];
        im[i] += im[j];
        re[j] = x * cos[t] + y * sin[t];
        im[j] = y * cos[t] - x * sin[t];
      }
    }
    return [re, im];
  };

  const re = new Float64Array(size), im = new Float64Array(size);
  for (const [p, q, times] of [[2, 0, 1], [1, 1, -2], [0, 2, 1]]) {  //@ product
    const [u, v] = waves(a, p), [x, y] = waves(b, q);     //@ product
    for (let i = 0; i < size; i++) {                      //@ product
      re[i] += times * (u[i] * x[i] - v[i] * y[i]);       //@ product
      im[i] += times * (u[i] * y[i] + v[i] * x[i]);       //@ product
    }
  }
  for (let gap = 1, step = half; gap < size; gap *= 2, step >>= 1) {  //@ read
    for (let i = 0; i < size; i++) {                      //@ read
      if (i & gap) continue;
      const j = i + gap, t = (i & (gap - 1)) * step;
      const x = re[j] * cos[t] - im[j] * sin[t], y = re[j] * sin[t] + im[j] * cos[t];
      re[j] = re[i] - x;
      im[j] = im[i] - y;
      re[i] += x;
      im[i] += y;
    }
  }
  const found = [];                                       //@ read
  for (let place = 0; place + m <= n; place++) {          //@ read
    if (re[place + m - 1] / size < 0.5) found.push(place);  //@ read
  }
  return found;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] cos, sin;

  static double[][] waves(int[] row, int power, int size) {
    double[] re = new double[size], im = new double[size];
    for (int i = 0; i < row.length; i++) re[i] = row[i] > 0 ? Math.pow(row[i], power) : 0;
    for (int gap = size / 2, step = 1; gap > 0; gap /= 2, step *= 2) {
      for (int i = 0; i < size; i++) {
        if ((i & gap) != 0) continue;
        int j = i + gap, t = (i & (gap - 1)) * step;
        double x = re[i] - re[j], y = im[i] - im[j];
        re[i] += re[j];
        im[i] += im[j];
        re[j] = x * cos[t] + y * sin[t];
        im[j] = y * cos[t] - x * sin[t];
      }
    }
    return new double[][] {re, im};
  }

  static List<Integer> whereItFits(String book, String note) {
    int n = book.length(), m = note.length(), size = 1;
    List<Integer> found = new ArrayList<>();
    if (m > n) return found;                              //@ long
    int[] a = new int[n], b = new int[m];                 //@ numbers
    for (int i = 0; i < n; i++) a[i] = Math.max(0, book.charAt(i) - 96);  //@ numbers
    for (int k = 0; k < m; k++) b[m - 1 - k] = Math.max(0, note.charAt(k) - 96);  //@ numbers
    while (size < n) size *= 2;
    cos = new double[size / 2];
    sin = new double[size / 2];
    for (int t = 0; t < size / 2; t++) {
      cos[t] = Math.cos(2 * Math.PI * t / size);
      sin[t] = Math.sin(2 * Math.PI * t / size);
    }

    double[] re = new double[size], im = new double[size];
    for (int p = 2; p >= 0; p--) {                        //@ product
      int q = 2 - p, times = p == 1 ? -2 : 1;             //@ product
      double[][] u = waves(a, p, size), x = waves(b, q, size);  //@ product
      for (int i = 0; i < size; i++) {                    //@ product
        re[i] += times * (u[0][i] * x[0][i] - u[1][i] * x[1][i]);  //@ product
        im[i] += times * (u[0][i] * x[1][i] + u[1][i] * x[0][i]);  //@ product
      }
    }
    for (int gap = 1, step = size / 2; gap < size; gap *= 2, step /= 2) {  //@ read
      for (int i = 0; i < size; i++) {                    //@ read
        if ((i & gap) != 0) continue;
        int j = i + gap, t = (i & (gap - 1)) * step;
        double x = re[j] * cos[t] - im[j] * sin[t], y = re[j] * sin[t] + im[j] * cos[t];
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
    for (int place = 0; place + m <= n; place++) {        //@ read
      if (re[place + m - 1] / size < 0.5) found.add(place);  //@ read
    }
    return found;                                         //@ end
  }
}
`,
        cpp: `
#include <cmath>
#include <string>
#include <vector>
using namespace std;
using Row = vector<double>;

vector<int> whereItFits(const string& book, const string& note) {
  const int n = book.size(), m = note.size();
  if (m > n) return {};                                   //@ long
  Row a(n), b(m);                                         //@ numbers
  for (int i = 0; i < n; i++) a[i] = book[i] == '?' ? 0 : book[i] - 96;  //@ numbers
  for (int k = 0; k < m; k++) b[m - 1 - k] = note[k] == '?' ? 0 : note[k] - 96;  //@ numbers
  int size = 1;
  while (size < n) size *= 2;
  const int half = size / 2;
  Row cosine(half), sine(half);
  for (int t = 0; t < half; t++) {
    cosine[t] = cos(2 * acos(-1.0) * t / size);
    sine[t] = sin(2 * acos(-1.0) * t / size);
  }
  auto waves = [&](const Row& row, int power, Row& re, Row& im) {
    re.assign(size, 0);
    im.assign(size, 0);
    for (size_t i = 0; i < row.size(); i++) re[i] = row[i] ? pow(row[i], power) : 0;
    for (int gap = half, step = 1; gap > 0; gap /= 2, step *= 2) {
      for (int i = 0; i < size; i++) {
        if (i & gap) continue;
        const int j = i + gap, t = (i & (gap - 1)) * step;
        const double x = re[i] - re[j], y = im[i] - im[j];
        re[i] += re[j];
        im[i] += im[j];
        re[j] = x * cosine[t] + y * sine[t];
        im[j] = y * cosine[t] - x * sine[t];
      }
    }
  };

  Row re(size), im(size), u, v, x, y;
  for (int p = 2; p >= 0; p--) {                          //@ product
    const int q = 2 - p, times = p == 1 ? -2 : 1;         //@ product
    waves(a, p, u, v);                                    //@ product
    waves(b, q, x, y);                                    //@ product
    for (int i = 0; i < size; i++) {                      //@ product
      re[i] += times * (u[i] * x[i] - v[i] * y[i]);       //@ product
      im[i] += times * (u[i] * y[i] + v[i] * x[i]);       //@ product
    }
  }
  for (int gap = 1, step = half; gap < size; gap *= 2, step /= 2) {  //@ read
    for (int i = 0; i < size; i++) {                      //@ read
      if (i & gap) continue;
      const int j = i + gap, t = (i & (gap - 1)) * step;
      const double s = re[j] * cosine[t] - im[j] * sine[t];
      const double r = re[j] * sine[t] + im[j] * cosine[t];
      re[j] = re[i] - s;
      im[j] = im[i] - r;
      re[i] += s;
      im[i] += r;
    }
  }
  vector<int> found;                                      //@ read
  for (int place = 0; place + m <= n; place++) {          //@ read
    if (re[place + m - 1] / size < 0.5) found.push_back(place);  //@ read
  }
  return found;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Searches with borders',
      js: `
function whereItFits(book, note) {
  const agree = (x, y) => x === y || x === '?' || y === '?', border = [0], out = [];
  for (let k = 1, j = 0; k < note.length; k++) {
    while (j && !agree(note[k], note[j])) j = border[j - 1];
    if (agree(note[k], note[j])) j++;
    border[k] = j;
  }
  for (let i = 0, j = 0; i < book.length; i++) {
    while (j && !agree(book[i], note[j])) j = border[j - 1];
    if (agree(book[i], note[j])) j++;
    if (j === note.length) { out.push(i - j + 1); j = border[j - 1]; }
  }
  return out;
}
`,
    },
    { name: 'Takes ? in the book for a letter', js: PLACES({ same: 'a === b || b === "?"' }) },
    { name: 'Takes ? on the note for a letter', js: PLACES({ same: 'a === b || a === "?"' }) },
    { name: 'Adds the differences without squares', js: PLACES({ sum: 'if (a !== "?" && b !== "?") total += number(a) - number(b);' }) },
    { name: 'Reads the note backwards', js: PLACES({ turned: 'm - 1 - k' }) },
    { name: 'Forgets the last place', js: PLACES({ last: 'place + m < n' }) },
    { name: 'Jumps on by the whole note', js: PLACES({ on: 'place += m' }) },
  ],
  mistakes: [
    { title: 'Trusting what agreed before', text: 'The quick searches use that two pieces which agree with a third one agree with each other. With washed out letters that is wrong: “p?” agrees with “pa” and with “pi”, but these two differ. So nothing that was compared may be handed on.', wrong: 'Searches with borders', shows: { book: 'p?i?', note: 'pip' } },
    { title: 'A difference without a square', text: 'If the plain differences are added up, one letter that is too high makes up for another one that is too low. Squares are never negative, so a sum of 0 means that each of them is 0.', wrong: 'Adds the differences without squares', shows: { book: 'stays', note: 'ts' } },
    { title: 'The note the right way round', text: 'In a product the numbers of the places are added, not subtracted. So the note has to be turned round before. Without this, the sum belongs to the note read backwards.', wrong: 'Reads the note backwards', shows: { book: 'netten', note: 'ten' } },
    { title: 'Washed out in the book too', text: 'In the patterns of most programs a joker only stands in what is searched for. Here it stands in the book as well, and then it agrees with every letter of the note.', wrong: 'Takes ? in the book for a letter', shows: { book: 'de?k', note: 'ck' } },
  ],
  questions: [
    { q: 'Why not turn each letter into a 1 for “same” directly?', a: 'That works too, with one product for each letter of the alphabet: count the pairs in which both are an a, both a b and so on. With 26 letters that is 26 products instead of three. The squares do it for any number of letters.' },
    { q: 'How sure is it that the decimals are good enough?', a: 'The sums are whole numbers below 50 million. A number with 64 bits keeps about 16 digits, and the 18 rounds lose only a few of the last ones. So the error stays far below a half. With sums near 10^14 it would become tight, and one would calculate with remainders by a prime number instead.' },
    { q: 'Which way is better in practice?', a: 'For these sizes the bits are as quick as the products and much shorter to write. Their work grows with the length of the note, though. For a text of ten million signs and a note of five million the products need some seconds and the bits about ten minutes.' },
    { q: 'What if a joker may stand for no letter at all, or for several?', a: 'Then the places of all letters behind it move, and holding the note below the book makes no sense any more. That is another question, answered with a table over the beginnings of both texts.' },
  ],
  related: ['match-with-star-and-question-mark', 'find-a-word-with-up-to-k-wrong-letters', 'wrong-letters-at-every-place', 'search-with-stars-in-the-pattern'],
}
