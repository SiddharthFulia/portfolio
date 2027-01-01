const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const notes = (n) => (n === 1 ? '1 note' : `${n} notes`)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Notes read as digits, a as 1 and g as 7
const count = (row, i, size) => Number([...row.slice(i, i + size)].map((x) => x.charCodeAt(0) - 96).join('')).toLocaleString('en-US')
// The places inside of the theme where the piece has another note
const wrongAt = (piece, theme, i) => range(0, theme.length).filter((j) => piece[i + j] !== theme[j])
const VIEWS = { piece: { type: 'row', label: 'the piece' }, theme: { type: 'row', label: 'the theme, laid below it', index: false }, places: { type: 'set', label: 'places found' } }

export default {
  rank: 764,
  title: 'Find a word with up to k wrong letters',
  known: ['kangaroo jumps', 'rolling hash'],
  also: ['string matching with k mismatches', 'approximate pattern matching', 'hamming distance search', 'fuzzy search with substitutions'],
  level: 'hard',
  sections: ['binary-search'],
  tags: ['rolling hash', 'binary search', 'string matching', 'prefix sums'],
  topics: ['searching', 'hash-tables'],
  about: 'Find every place in a long text where a word fits if at most k of its letters may be wrong.',

  task: [
    'A composer brings the same theme back again and again, but likes to change a few notes each time. Somebody who studies the piece wants to find all these places. The notes are written as the letters a to g.',
    'You get the `piece`, the `theme` and the number `k`. The theme fits at a place if you lay it there and at most `k` of its notes differ from the notes of the piece above them. No note may be added or left out, and the theme must not stick out at the end. Return all places where it fits, from left to right. They may overlap.',
  ],
  call: {
    name: 'placesOfTheme',
    takes: {
      piece: { type: 'string', label: 'Piece', least: 1, upTo: 20000, most: 10, letters: 'a-g', lettersSay: 'only the notes a to g' },
      theme: { type: 'string', label: 'Theme', least: 1, upTo: 10000, most: 10, letters: 'a-g', lettersSay: 'only the notes a to g' },
      k: { type: 'int', label: 'Wrong notes allowed', min: 0, max: 5, most: 5 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { piece: 'gagdgafaga', theme: 'gagaga', k: 1 }, out: [0, 4], why: 'At place 0 only the d is wrong, at place 4 only the f. At place 2 both of them are, and that is one too many.' },
    { in: { piece: 'cabbage', theme: 'age', k: 2 }, out: [1, 4], why: '“abb” has the a in common with the theme, “age” has everything. At place 5 only two notes are left, so the theme would stick out.' },
    { in: { piece: 'bababab', theme: 'bab', k: 0 }, out: [0, 2, 4], why: 'No note may be wrong, so this is an ordinary search. The places overlap.' },
  ],
  limits: [
    { is: '1 to 20,000 notes in the piece', so: 'Next to each of these places the theme may agree for a long time before a note is wrong.' },
    { is: '1 to 10,000 notes in the theme', so: 'Comparing all notes at 10,000 places makes 100 million comparisons.' },
    { is: '0 to 5 wrong notes', so: 'Up to 6 wrong notes decide a place. The notes that agree are what takes the time.' },
  ],
  hints: [
    'You lay the theme on some place and compare. After which note can you stop, although the theme is not over yet?',
    'Between two wrong notes lies a stretch in which everything agrees. Reading it tells you nothing new. What would you need to get over it in one go?',
    'Suppose you can say in one step whether two pieces of equal length agree. How do you find the first wrong note with few such questions?',
  ],
  asks: {
    views: { piece: VIEWS.piece, theme: VIEWS.theme },
    *steps({ piece, theme }) {
      const lay = (say, i, vars = {}) => {
        const bad = i === null ? [] : wrongAt(piece, theme, i), good = i === null ? [] : range(0, theme.length).filter((j) => !bad.includes(j))
        return { say, vars, piece: { cells: piece, tone: { good: good.map((j) => i + j), bad: bad.map((j) => i + j) } }, theme: { cells: theme, shift: i ?? 0, tone: { good, bad } } }
      }
      yield lay('A piece of music and its theme, a trill of g and a. Up to one note may be wrong: k is 1.', null)
      yield lay('At place 0 the theme fits: only the d is wrong. The theme would have an a there.', 0, { wrong: 1 })
      yield lay('At place 2 two notes are wrong, the d and the f. That is one too many, so place 2 does not count.', 2, { wrong: 2 })
      yield lay('At place 4 only the f is wrong. The theme ends with the last note of the piece, so there is just enough room.', 4, { wrong: 1 })
      yield lay('At the places 1 and 3 every g meets something else. Return the places that fit: 0 and 4.', null)
    },
  },
  hidden: [
    { name: 'It fits from the middle of a failed try', in: { piece: 'cdcdcedcdce', theme: 'cdce', k: 0 }, breaks: 'Code that goes on behind the last wrong note, not at the next place.', catches: ['Goes on behind the last wrong note, not at the next place', 'Forgets to start the count anew at each place'] },
    { name: 'One note, a wrong one', in: { piece: 'c', theme: 'd', k: 0 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'As many wrong notes as the theme has', in: { piece: 'abc', theme: 'fg', k: 2 }, breaks: 'Code that gives up at the k-th wrong note, not at the one behind it.', catches: ['Gives up at the k-th wrong note, not at the one behind it', 'Lets the theme stick out at the end', 'Forgets to start the count anew at each place'] },
    { name: 'The theme is longer than the piece', in: { piece: 'fade', theme: 'faded', k: 5 }, breaks: 'Code that lets the theme stick out at the end.', catches: ['Lets the theme stick out at the end'] },
    { name: 'Theme and piece have the same length', in: { piece: 'decade', theme: 'facade', k: 2 }, breaks: 'Code that gives up at the k-th wrong note, not at the one behind it.', catches: ['Gives up at the k-th wrong note, not at the one behind it', 'Lets the theme stick out at the end'] },
    { name: 'The first and the last note are wrong', in: { piece: 'gbcdg', theme: 'abcde', k: 2 }, breaks: 'Code that lets the theme stick out at the end.', catches: ['Gives up at the k-th wrong note, not at the one behind it', 'Lets the theme stick out at the end'] },
    { name: 'Two wrong notes side by side', in: { piece: 'aabbaaaabcaa', theme: 'aaaaaa', k: 2 }, breaks: 'Code that forgets to start the count anew at each place.', catches: ['Gives up at the k-th wrong note, not at the one behind it', 'Lets the theme stick out at the end', 'Forgets to start the count anew at each place'] },
    { name: 'One note too many at the very end', in: { piece: 'abcdefabcdab', theme: 'abcdef', k: 1 }, breaks: 'Code that lets the theme stick out at the end.', catches: ['Lets the theme stick out at the end'] },
    { name: 'All notes equal', in: { piece: 'eeeeeeeeee', theme: 'eeee', k: 3 }, breaks: 'Code that lets the theme stick out at the end.', catches: ['Lets the theme stick out at the end'] },
    { name: 'Two long stretches', in: { piece: 'cdecdecdecdefcdecdecdecde', theme: 'cdecdecdecdecdecdecdecd', k: 5 }, breaks: 'Code that lets the theme stick out at the end.', catches: ['Lets the theme stick out at the end'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that goes on behind the last wrong note, not at the next place.', catches: ['Goes on behind the last wrong note, not at the next place', 'Lets the theme stick out at the end', 'Forgets to start the count anew at each place'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that forgets to start the count anew at each place.', catches: ['Gives up at the k-th wrong note, not at the one behind it', 'Lets the theme stick out at the end', 'Forgets to start the count anew at each place'], near: ['note-by-note: python'] },
  ],
  random(r, n) {
    if (n === undefined || n < 12) {
      const size = n ?? r.int(1, 10), kinds = r.pick(['ab', 'abc', 'ga']), piece = r.word(size, kinds)
      return { piece, theme: r.word(r.int(1, Math.min(6, size + 1)), kinds), k: r.int(0, 2) }
    }
    const beat = r.word(r.int(1, 12), 'abcdefg'), row = [...beat.repeat(Math.ceil(n / beat.length))].slice(0, n), size = r.int(1, n >> 1), start = r.int(0, n - size)
    for (let c = 0; c < n / 60; c++) row[r.int(0, n - 1)] = r.pick([...'abcdefg'])
    const theme = row.slice(start, start + size)
    for (let c = 0; c < 2; c++) theme[r.int(0, size - 1)] = r.pick([...'abcdefg'])
    return { piece: row.join(''), theme: theme.join(''), k: r.int(0, 5) }
  },
  worst(n) {
    const size = Math.max(1, n >> 1), k = Math.min(5, size), theme = Array(size).fill('a')
    for (let c = 0; c < k; c++) theme[Math.floor(((c + 1) * size) / (k + 1))] = 'b'
    return { piece: 'a'.repeat(n), theme: theme.join(''), k }
  },

  approaches: [
    {
      id: 'note-by-note',
      name: 'Compare note by note at every place',
      time: 'O(n · m)', space: 'O(1)',
      growth: false,
      cost: 'For a theme of m notes: at up to n places up to m notes are read. The list of places found is not counted as space.',
      idea: 'Lay the theme on every place where it has room. Compare from left to right and count the wrong notes. As soon as there are more than k, this place is out, and the next one has its turn. If the theme comes to its end before that, the place goes on the list.',
      right: 'Every place with enough room is tried. The count can only grow, so stopping after more than k wrong notes never throws away a place that fits. If the theme was read to its end, the count is exact.',
      use: 'For ordinary texts, where the wrong letters come quickly and hardly anything is read. It gets slow when a long word nearly fits everywhere, as with trills, drum beats or DNA with many repeats.',
      views: VIEWS,
      *steps({ piece, theme, k }) {
        const n = piece.length, m = theme.length, places = []
        let read = 0
        yield { at: 'begin', say: `Wanted are the places where at most ${notes(k)} of the theme ${k === 1 ? 'is' : 'are'} wrong. ${m > n ? 'But the theme is longer than the piece.' : 'Try them all, from left to right.'}`, vars: {}, piece: { cells: piece }, theme: { cells: m > n ? '' : theme }, places: { cells: places } }
        for (let i = 0; i + m <= n; i++) {
          const bad = []
          let j = 0
          for (; j < m && bad.length <= k; j++) if (piece[i + j] !== theme[j]) bad.push(j)
          const fits = bad.length <= k, good = range(0, j).filter((x) => !bad.includes(x))
          read += j
          if (fits) places.push(i)
          yield { at: ['compare', ...(bad.length ? ['wrong'] : []), fits ? 'fits' : 'out'], say: fits ? `Place ${i}: ${bad.length ? `${bad.length === 1 ? 'one note is' : `${bad.length} notes are`} wrong` : 'every note is right'}${j > 1 ? `, after reading all ${j}` : ''}. The place fits.` : `Place ${i}: ${bad.length === 1 ? 'a wrong note' : `${bad.length} wrong notes`} after reading ${notes(j)}. That is too many, so stop here.`, vars: { i, wrong: bad.length }, piece: { cells: piece, tone: { good: good.map((x) => i + x), bad: bad.map((x) => i + x) } }, theme: { cells: theme, shift: i, tone: { good, bad } }, places: { cells: places, tone: { now: fits ? [i] : [] } } }
        }
        yield { at: 'end', say: `${places.length ? `The theme fits at ${listed(places)}.` : 'The theme fits nowhere.'}${read ? ` ${read === 1 ? '1 note was' : `${read} notes were`} read for it.` : ''}`, vars: {}, piece: { cells: piece }, theme: { cells: '', shift: 0 }, places: { cells: places, tone: { good: places } } }
        return places
      },
      code: {
        python: `
def places_of_theme(piece, theme, k):
    n, m = len(piece), len(theme)
    places = []                                           #@ begin
    for i in range(n - m + 1):
        wrong = 0
        for j in range(m):
            if piece[i + j] != theme[j]:                  #@ compare
                wrong += 1                                #@ wrong
                if wrong > k:
                    break                                 #@ out
        if wrong <= k:
            places.append(i)                              #@ fits
    return places                                         #@ end
`,
        js: `
function placesOfTheme(piece, theme, k) {
  const n = piece.length, m = theme.length;
  const places = [];                                      //@ begin
  for (let i = 0; i + m <= n; i++) {
    let wrong = 0;
    for (let j = 0; j < m; j++) {
      if (piece[i + j] !== theme[j]) {                    //@ compare
        wrong++;                                          //@ wrong
        if (wrong > k) break;                             //@ out
      }
    }
    if (wrong <= k) {
      places.push(i);                                     //@ fits
    }
  }
  return places;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] placesOfTheme(String piece, String theme, int k) {
    int n = piece.length(), m = theme.length();
    List<Integer> places = new ArrayList<>();             //@ begin
    for (int i = 0; i + m <= n; i++) {
      int wrong = 0;
      for (int j = 0; j < m; j++) {
        if (piece.charAt(i + j) != theme.charAt(j)) {     //@ compare
          wrong++;                                        //@ wrong
          if (wrong > k) break;                           //@ out
        }
      }
      if (wrong <= k) {
        places.add(i);                                    //@ fits
      }
    }
    return places.stream().mapToInt(i -> i).toArray();    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> placesOfTheme(const string& piece, const string& theme, int k) {
  int n = piece.size(), m = theme.size();
  vector<int> places;                                     //@ begin
  for (int i = 0; i + m <= n; i++) {
    int wrong = 0;
    for (int j = 0; j < m; j++) {
      if (piece[i + j] != theme[j]) {                     //@ compare
        wrong++;                                          //@ wrong
        if (wrong > k) break;                             //@ out
      }
    }
    if (wrong <= k) {
      places.push_back(i);                                //@ fits
    }
  }
  return places;                                          //@ end
}
`,
      },
    },
    {
      id: 'jump-to-the-next-wrong-note',
      name: 'Jump from one wrong note to the next',
      time: 'O(n · k · log m)', space: 'O(n)',
      growth: false,
      cost: 'For a theme of m notes. Each place takes at most k + 1 jumps, and a jump takes about log m looks. Two walks at the start prepare the fingerprints.',
      idea: [
        'The notes that agree decide nothing. Only the wrong ones count, and after k + 1 of them the place is out. So get from one wrong note to the next **without reading what lies between**.',
        'Do two stretches agree? Read the notes as digits, a as 1 and g as 7. The piece begins with “gagdgaf”, that is 7,174,716. Its first four notes are 7,174. Take away 7,174 · 1,000, and 716 is left: “gaf”, in one step. So write down the numbers of all beginnings once, and any stretch can be had from two of them.',
        'In long texts keep only the remainders of these numbers by a large prime, the fingerprints. Equal stretches have equal ones. The code counts in base 31 and not 10, with the factors in `power`.',
        'Now halve: try half of the notes, more if they agree, fewer if not. Soon you know how many agree, and the next note is wrong. Step over it and jump again. If the theme ends with at most k wrong notes, the place fits.',
      ],
      right: 'If the first 5 notes agree, the first 4 do too. So the answers run from yes to no exactly once, and halving finds this border. Behind it stands the first wrong note, and nothing in front of it was missed. Only one thing can go wrong: two different stretches with the same fingerprint. With a prime near a billion that is a chance of about one in a billion for each look, and here there are about a million looks at most.',
      use: 'When the word is long and nearly fits at many places. A theme of 10,000 notes with 5 wrong ones takes 6 jumps. Halving 10,000 notes takes 14 looks, so that makes 84 looks for a place.',
      views: VIEWS,
      *steps({ piece, theme, k }) {
        const n = piece.length, m = theme.length, places = []
        const equal = (i, j, size) => piece.slice(i, i + size) === theme.slice(j, j + size)
        const draw = (at, say, vars, i, { good = [], bad = [], now = [], ask } = {}, fresh = false) => ({
          at, say, vars,
          piece: { cells: piece, tone: { good: good.map((x) => i + x), bad: bad.map((x) => i + x), now: now.map((x) => i + x) }, span: ask ? { equal: [i + ask[0], i + ask[1]] } : {} },
          theme: { cells: i === null ? '' : theme, shift: i ?? 0, tone: { good, bad, now } }, places: { cells: places, tone: { now: fresh ? [i] : [] } },
        })
        yield draw('prints', `Wanted are the places with at most ${notes(k)} wrong. Read the notes as digits, a as 1 and g as 7, and write down the numbers of all beginnings: ${range(1, Math.min(n, 3) + 1).map((c) => count(piece, 0, c)).join(', ')}${n > 3 ? ' …' : '.'}`, {}, null)
        if (m > n) yield draw('end', 'The theme is longer than the piece, so there is no place to try.', {}, null)
        for (let i = 0; i + m <= n; i++) {
          const good = [], bad = []
          let j = 0, first = true
          for (;;) {
            let low = 0, high = m - j, looks = 0
            const from = j
            while (low < high) {
              const size = (low + high + 1) >> 1, same = equal(i + j, j, size)
              looks++
              if (!i && first) yield draw(['ask', same ? 'more' : 'less'], `${looks === 1 ? `Place ${i}: ${low} to ${high} notes can agree.` : `${low} to ${high} are possible now.`} Try ${size}: ${same ? `${count(piece, i, size)} above and below, so ${size === 1 ? 'the first one agrees' : `the first ${size} agree`}.` : `${count(piece, i, size)} above, ${count(theme, 0, size)} below. So ${size === 1 ? 'the first note is wrong' : 'a wrong note is among them'}.`}`, { i, low: same ? size : low, high: same ? high : size - 1 }, i, { good: range(0, same ? size : low), ask: [0, size - 1] })
              if (same) low = size
              else high = size - 1
            }
            good.push(...range(j, j + low))
            j += low
            const start = first ? `Place ${i}: ` : 'Step over it. ', run = low ? `${low === 1 ? '1 note agrees' : `${low} notes agree`}` : ''
            if (j === m) {
              places.push(i)
              yield draw([first ? 'jump' : 'again', 'fits'], from === m ? `Behind it the theme is over. ${bad.length === 1 ? 'One wrong note' : `${bad.length} wrong notes`}, not more than ${k}: place ${i} fits.` : `${start}${low === 1 ? `${first ? 'the' : 'The'} last note agrees` : `${first ? 'the' : 'The'} ${bad.length ? 'last ' : ''}${low} notes agree in one jump`}, and the theme is over. ${bad.length ? `${bad.length === 1 ? 'One wrong note' : `${bad.length} wrong notes`}, not more than ${k}: it fits.` : 'It fits without a wrong note.'}`, { i, wrong: bad.length }, i, { good, bad }, true)
              break
            }
            bad.push(j)
            const many = bad.length > k, what = `${piece[i + j]} instead of ${theme[j]}`
            yield draw([first ? 'jump' : 'again', ...(many ? ['out'] : [])], `${start}${run ? `${run}, then comes ${what}.` : `${first ? 'the first note is wrong' : 'The next one is wrong as well'}, ${what}.`} ${many ? `That is wrong note ${bad.length}, one too many.` : `That is wrong note ${bad.length}, and ${k} ${k === 1 ? 'is' : 'are'} allowed.`}`, { i, wrong: bad.length }, i, { good, bad })
            if (many) break
            j++
            first = false
          }
        }
        yield draw('end', places.length ? `The theme fits at ${listed(places)}. No place took more than ${k + 1} ${k ? 'jumps' : 'jump'}, and with a longer theme it would be the same.` : 'The theme fits nowhere.', {}, null)
        return places
      },
      code: {
        python: `
PRIME, BASE = 1000000007, 31


def prints_of(notes):
    prints = [0]
    for note in notes:
        prints.append((prints[-1] * BASE + ord(note)) % PRIME)   #@ prints
    return prints


def places_of_theme(piece, theme, k):
    n, m = len(piece), len(theme)
    a, b, power = prints_of(piece), prints_of(theme), [1]
    for _ in range(m):
        power.append(power[-1] * BASE % PRIME)

    def agree(i, j):
        low, high = 0, m - j
        while low < high:
            size = (low + high + 1) // 2
            one = a[i + size] - a[i] * power[size]        #@ ask
            two = b[j + size] - b[j] * power[size]        #@ ask
            if (one - two) % PRIME == 0:
                low = size                                #@ more
            else:
                high = size - 1                           #@ less
        return low

    places = []
    for i in range(n - m + 1):
        wrong, j = 0, agree(i, 0)                         #@ jump
        while j < m and wrong < k:
            wrong += 1
            j += 1
            j += agree(i + j, j)                          #@ again
        if j == m:                                        #@ out
            places.append(i)                              #@ fits
    return places                                         #@ end
`,
        js: `
const PRIME = 1000000007, BASE = 31;
// A product of two remainders has up to 60 bits. Two parts keep it exact.
const times = (a, b) => (((a * (b >>> 16)) % PRIME) * 65536 + a * (b & 65535)) % PRIME;

function printsOf(notes) {
  const prints = [0];
  for (let i = 0; i < notes.length; i++) {
    prints.push((prints[i] * BASE + notes.charCodeAt(i)) % PRIME);   //@ prints
  }
  return prints;
}

function placesOfTheme(piece, theme, k) {
  const n = piece.length, m = theme.length;
  const a = printsOf(piece), b = printsOf(theme), power = [1];
  for (let i = 0; i < m; i++) power.push((power[i] * BASE) % PRIME);

  function agree(i, j) {
    let low = 0, high = m - j;
    while (low < high) {
      const size = (low + high + 1) >> 1;
      const one = a[i + size] - times(a[i], power[size]);   //@ ask
      const two = b[j + size] - times(b[j], power[size]);   //@ ask
      if ((one - two) % PRIME === 0) {
        low = size;                                       //@ more
      } else {
        high = size - 1;                                  //@ less
      }
    }
    return low;
  }

  const places = [];
  for (let i = 0; i + m <= n; i++) {
    let wrong = 0, j = agree(i, 0);                       //@ jump
    while (j < m && wrong < k) {
      wrong++;
      j++;
      j += agree(i + j, j);                               //@ again
    }
    if (j === m) {                                        //@ out
      places.push(i);                                     //@ fits
    }
  }
  return places;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long PRIME = 1000000007, BASE = 31;

  static long[] printsOf(String notes) {
    long[] prints = new long[notes.length() + 1];
    for (int i = 0; i < notes.length(); i++) {
      prints[i + 1] = (prints[i] * BASE + notes.charAt(i)) % PRIME;   //@ prints
    }
    return prints;
  }

  static int agree(long[] a, long[] b, long[] power, int i, int j) {
    int low = 0, high = b.length - 1 - j;
    while (low < high) {
      int size = (low + high + 1) / 2;
      long one = a[i + size] - a[i] * power[size] % PRIME;   //@ ask
      long two = b[j + size] - b[j] * power[size] % PRIME;   //@ ask
      if ((one - two) % PRIME == 0) {
        low = size;                                       //@ more
      } else {
        high = size - 1;                                  //@ less
      }
    }
    return low;
  }

  static int[] placesOfTheme(String piece, String theme, int k) {
    int n = piece.length(), m = theme.length();
    long[] a = printsOf(piece), b = printsOf(theme), power = new long[m + 1];
    power[0] = 1;
    for (int i = 0; i < m; i++) power[i + 1] = power[i] * BASE % PRIME;

    List<Integer> places = new ArrayList<>();
    for (int i = 0; i + m <= n; i++) {
      int wrong = 0, j = agree(a, b, power, i, 0);        //@ jump
      while (j < m && wrong < k) {
        wrong++;
        j++;
        j += agree(a, b, power, i + j, j);                //@ again
      }
      if (j == m) {                                       //@ out
        places.add(i);                                    //@ fits
      }
    }
    return places.stream().mapToInt(i -> i).toArray();    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const long long PRIME = 1000000007, BASE = 31;

vector<long long> printsOf(const string& notes) {
  vector<long long> prints = {0};
  for (char note : notes) {
    prints.push_back((prints.back() * BASE + note) % PRIME);   //@ prints
  }
  return prints;
}

vector<int> placesOfTheme(const string& piece, const string& theme, int k) {
  int n = piece.size(), m = theme.size();
  auto a = printsOf(piece), b = printsOf(theme);
  vector<long long> power = {1};
  for (int i = 0; i < m; i++) power.push_back(power[i] * BASE % PRIME);

  auto agree = [&](int i, int j) {
    int low = 0, high = m - j;
    while (low < high) {
      int size = (low + high + 1) / 2;
      long long one = a[i + size] - a[i] * power[size] % PRIME;   //@ ask
      long long two = b[j + size] - b[j] * power[size] % PRIME;   //@ ask
      if ((one - two) % PRIME == 0) {
        low = size;                                       //@ more
      } else {
        high = size - 1;                                  //@ less
      }
    }
    return low;
  };

  vector<int> places;
  for (int i = 0; i + m <= n; i++) {
    int wrong = 0, j = agree(i, 0);                       //@ jump
    while (j < m && wrong < k) {
      wrong++;
      j++;
      j += agree(i + j, j);                               //@ again
    }
    if (j == m) {                                         //@ out
      places.push_back(i);                                //@ fits
    }
  }
  return places;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Gives up at the k-th wrong note, not at the one behind it',
      js: `
function placesOfTheme(piece, theme, k) {
  const places = [];
  for (let i = 0; i + theme.length <= piece.length; i++) {
    let wrong = 0, j = 0;
    for (; j < theme.length; j++) if (piece[i + j] !== theme[j] && ++wrong >= k) break;
    if (j === theme.length) places.push(i);
  }
  return places;
}
`,
    },
    {
      name: 'Goes on behind the last wrong note, not at the next place',
      js: `
function placesOfTheme(piece, theme, k) {
  const places = [];
  for (let i = 0; i + theme.length <= piece.length;) {
    let wrong = 0, j = 0;
    for (; j < theme.length; j++) if (piece[i + j] !== theme[j] && ++wrong > k) break;
    if (j === theme.length) { places.push(i); i++; } else i += j + 1;
  }
  return places;
}
`,
    },
    {
      name: 'Lets the theme stick out at the end',
      js: `
function placesOfTheme(piece, theme, k) {
  const places = [];
  for (let i = 0; i < piece.length; i++) {
    let wrong = 0;
    for (let j = 0; j < theme.length && i + j < piece.length; j++) if (piece[i + j] !== theme[j]) wrong++;
    if (wrong <= k) places.push(i);
  }
  return places;
}
`,
    },
    {
      name: 'Forgets to start the count anew at each place',
      js: `
function placesOfTheme(piece, theme, k) {
  const places = [];
  let wrong = 0;
  for (let i = 0; i + theme.length <= piece.length; i++) {
    for (let j = 0; j < theme.length; j++) if (piece[i + j] !== theme[j]) wrong++;
    if (wrong <= k) places.push(i);
  }
  return places;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping one note too early', text: 'k wrong notes are still allowed. Only the next one decides against the place. So with k = 1 the first wrong note is stepped over, and the search for the second one goes on.', wrong: 'Gives up at the k-th wrong note, not at the one behind it', shows: { piece: 'gagdgafaga', theme: 'gagaga', k: 1 } },
    { title: 'Leaving out places after a miss', text: 'It is tempting to go on behind the note where a place failed. But the theme may fit from a place in between, since the notes stand under other notes of the theme then. The next place is always i + 1.', wrong: 'Goes on behind the last wrong note, not at the next place', shows: { piece: 'gagdgafaga', theme: 'gagaga', k: 1 } },
    { title: 'Letting the theme stick out', text: 'With n notes in the piece and m in the theme, the last place with enough room is n − m. Behind it some notes of the theme have nothing above them, and that is no place at all, however large k is.', wrong: 'Lets the theme stick out at the end', shows: { piece: 'cabbage', theme: 'age', k: 2 } },
    { title: 'Carrying the count along', text: 'Each place has its own count of wrong notes. If it is not set back to 0, every place behind the first few is thrown out.', wrong: 'Forgets to start the count anew at each place', shows: { piece: 'gagdgafaga', theme: 'gagaga', k: 1 } },
    { title: 'Jumping to the wrong note again', text: 'After a jump the finger is on a wrong note. If the next jump begins there and not one note further, it has length 0 every time, and the same note is counted until k is used up.' },
  ],
  questions: [
    { q: 'Why is it enough to look at k + 1 wrong notes?', a: 'Because the question is only whether there are more than k. The wrong note number k + 1 settles that, and it does not matter how many follow.' },
    { q: 'What if a note may also be added or left out?', a: 'Then everything behind it moves by one, and laying the theme on a place no longer works. That is the question of the smallest number of edits. It is answered with a table, or with jumps on several diagonals of this table.' },
    { q: 'Can a jump be made without halving?', a: 'Yes. Sort the endings of the piece and the theme together and write down how many notes neighbours have in common at the front. A table for the smallest number of a range then gives the length of a jump in one step. It is more to write, but it makes no use of chance.' },
    { q: 'What if k is large?', a: 'Then there are many jumps, and reading note by note is just as good. For few kinds of letters there is another way: treat each letter by itself and count its hits at all places at once by multiplying two long numbers.' },
    { q: 'Where is this used?', a: 'In biology, to find short pieces of DNA in a long one although the machine read a few letters wrongly. And wherever texts are searched that were scanned or typed with mistakes.' },
  ],
  related: ['are-two-pieces-of-a-text-equal', 'find-a-word-in-a-text', 'how-far-does-each-ending-match-the-beginning', 'is-one-edit-enough'],
}
