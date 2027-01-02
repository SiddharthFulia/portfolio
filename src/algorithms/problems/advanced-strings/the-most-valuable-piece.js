const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const letters = (n) => `${n} letter${n === 1 ? '' : 's'}`

// The places where the endings begin, in dictionary order, and how many letters each shares with the one above.
function linesOf(text) {
  const order = range(0, text.length).sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1))
  const same = order.map((b, line) => { if (!line) return 0; const a = order[line - 1]; let k = 0; while (b + k < text.length && text[a + k] === text[b + k] && a + k < text.length) k++; return k })
  return { order, same: [...same, 0] }
}
const row = (cells, tone = {}, span = {}) => ({ cells, tone, span })
// The largest worth when a piece of length k stands at places(k) places.
const bestOf = (n, places) => { let best = n; for (let k = 1; k <= n; k++) best = Math.max(best, k * places(k)); return best }

export default {
  rank: 6017,
  title: 'The most valuable piece',
  known: ['suffix array', 'LCP array', "Kasai's algorithm"],
  also: ['maximum length times occurrences of a substring', 'substring with largest length times frequency', 'largest rectangle in the LCP array'],
  level: 'very hard',
  sections: ['stacks-and-queues', 'strings'],
  parts: { 'advanced-strings': 'lcp-array', 'stacks-and-queues': 'next-larger', strings: 'pattern-search' },
  tags: ['suffix array', 'monotonic stack', 'string matching'],
  topics: ['stacks'],
  about: 'A motif of a melody is worth its length times the number of its places. Find the largest worth in a long melody.',

  task: [
    'A composer wants to know which motif carries a melody. The `melody` is a text with one small letter for each note. Every run of neighbouring notes is a motif, and it is worth its number of notes times the number of places where it begins in the melody.',
    'Places may overlap: “oo” begins at two places of “ooo”. The whole melody is a motif as well, with one place. Return the largest worth that a motif of this melody has.',
  ],
  call: {
    name: 'bestWorth',
    takes: { melody: { type: 'string', label: 'Melody', least: 1, upTo: 100000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'long',
  },
  examples: [
    { in: { melody: 'geeeeec' }, out: 9, why: '“eee” begins at three places, 3 · 3 = 9. “eeee” has two places and is worth 8, the single e five places and is worth 5.' },
    { in: { melody: 'dadadad' }, out: 10, why: '“dadad” begins at the first and at the third note. That is 5 · 2, one more than “dad” with its three places.' },
    { in: { melody: 'solfa' }, out: 5, why: 'No note comes twice, so the whole melody is worth most: 5 · 1.' },
  ],
  limits: [
    { is: '1 to 100,000 notes', so: 'A melody like that has up to 5 billion motifs with up to 100,000 notes each. And 100,000 equal notes are worth 2,500,050,000, which does not fit into 32 bits.' },
  ],
  hints: [
    'Every motif is the beginning of an ending of the melody. What happens to all its places when you sort the endings like words in a dictionary?',
    'Write the sorted endings below each other and shade in each line what it shares with the line above. What does a motif with its places look like in this picture?',
    'Seen from the side, the shaded part is a skyline. A motif is a rectangle under it: as wide as the motif is long, and as high as it has places. How do you find the largest rectangle under a skyline in one walk?',
  ],
  asks: {
    views: { melody: { type: 'row', label: 'melody' }, motif: { type: 'row', label: 'motif', index: false } },
    *steps({ melody }) {
      const draw = (say, motif, tone = {}, span = {}) => ({ say, melody: row(melody, tone, span), motif: row(motif || [''], {}) })
      yield draw('A melody with seven notes: g, five times e, and c.', '')
      yield draw('The motif “e” begins at five places. It is worth 1 · 5 = 5.', 'e', { now: [1, 2, 3, 4, 5] })
      yield draw('“eeee” begins at the first and at the second e. The two places overlap, and both count: 4 · 2 = 8.', 'eeee', { now: [1, 2] }, { first: [1, 4], second: [2, 5] })
      yield draw('“gec” is no motif, because its notes do not stand side by side.', 'gec', { bad: [0, 1, 6] })
      yield draw('“eee” begins at three places: 3 · 3 = 9. Nothing is worth more, so return 9.', 'eee', { good: [1, 2, 3] }, { first: [1, 3], last: [3, 5] })
    },
  },
  hidden: [
    { name: 'One note', in: { melody: 'g' }, breaks: 'Looking only at motifs with two places or more. One note is the whole melody and worth 1.', catches: ['Forgets motifs with a single place'] },
    { name: 'All notes different', in: { melody: 'cdefgab' }, breaks: 'The same mistake in a longer melody. Nothing repeats, so the whole melody with its one place is worth 7.', catches: ['Forgets motifs with a single place'] },
    { name: 'Places that overlap', in: { melody: 'hahahah' }, breaks: 'Going on behind a place that was found. “hahah” begins at two places with three notes in common.', catches: ['Counts only places that do not overlap'] },
    { name: 'Four equal notes', in: { melody: 'eeee' }, breaks: 'Multiplying by the shaded lines instead of the places. Two shaded lines below each other belong to three places.', catches: ['Multiplies by the shaded lines instead of the places'] },
    { name: 'Six equal notes', in: { melody: 'eeeeee' }, breaks: 'Taking the longest motif that comes twice. It is worth 5 · 2, but four notes at three places are worth 12.', catches: ['Takes the longest motif that comes twice'] },
    { name: 'Neither long nor frequent', in: { melody: 'fagagagagagb' }, breaks: 'Opening a width at its own line when wider ones were closed. “agagag” with three places is worth 18, and its rectangle begins above them.', catches: ['Multiplies by the shaded lines instead of the places', 'Takes the longest motif that comes twice'] },
    { name: 'Two groups of equal notes', in: { melody: 'ccccxccc' }, breaks: 'Counting the places in one group only. “cc” has three of them in front of the x and two behind it, worth 10 in all.', catches: ['Takes the longest motif that comes twice'] },
    { name: '200 notes of two kinds', size: 200, make: (r, n) => { const piece = r.word(Math.max(2, n >> 4), 'ab'); return { melody: Array.from({ length: n }, (_, i) => (r.chance(0.02) ? 'b' : piece[i % piece.length])).join('') } }, breaks: 'Closing a rectangle too early or too late. A motif comes again and again here, with a wrong note now and then.', catches: ['Multiplies by the shaded lines instead of the places'] },
    { name: 'Largest size, one note all through', size: 100000, make: (r, n) => ({ melody: 'e'.repeat(n) }), want: ({ melody }) => bestOf(melody.length, (k) => melody.length - k + 1), breaks: 'Keeping the worth in 32 bits. Half of the notes at half of the places are worth 2,500,050,000.', catches: ['motif-by-motif', 'Keeps the worth in 32 bits'] },
    { name: 'Largest size, one wrong note', size: 100000, make: (r, n) => { const at = Math.min(300, n >> 1); return { melody: `${'e'.repeat(at)}f${'e'.repeat(n - 1 - at)}` } }, want: ({ melody }) => { const a = melody.indexOf('f'), b = melody.length - 1 - a; return bestOf(melody.length, (k) => Math.max(0, a - k + 1) + Math.max(0, b - k + 1)) }, breaks: 'The same in a melody that is not quite so even: the worth is a little under 2.5 billion.', catches: ['motif-by-motif', 'Keeps the worth in 32 bits'] },
    { name: 'Largest size, two notes in turns', size: 100000, make: (r, n) => ({ melody: 'do'.repeat(n).slice(0, n) }), want: ({ melody }) => bestOf(melody.length, (k) => Math.floor((melody.length - k) / 2) + 1), breaks: 'Comparing endings letter by letter. Neighbours in the sorted list agree for up to 99,998 notes.', catches: ['motif-by-motif'] },
    { name: 'Largest size, a refrain of 300 notes', size: 100000, make: (r, n) => { const p = Math.min(300, n >> 1), piece = `${r.word(p - 1, 'abc')}d`; return { melody: piece.repeat(Math.ceil(n / p)).slice(0, n) } }, want: ({ melody }) => { const p = melody.indexOf('d') + 1; return bestOf(melody.length, (k) => Math.floor((melody.length - k) / p) + 1) }, breaks: 'Cutting out every motif. Most of them are far longer than the refrain, and each comes again 300 notes later.', catches: ['motif-by-motif'] },
    { name: 'Largest size, notes by chance', size: 100000, make: 'random', breaks: 'Collecting all motifs of each length. There are 100,000 lengths, and nearly all motifs are different.', catches: ['motif-by-motif'] },
  ],
  random(r, n = r.int(1, 7)) {
    if (n <= 7) return { melody: r.word(n, r.pick(['ab', 'ab', 'aab', 'abc'])) }
    return { melody: r.word(n, 'abcde') }
  },
  worst: (n) => ({ melody: Array.from({ length: n }, (_, i) => (i % 3 ? 'a' : 'b')).join('') }),

  approaches: [
    {
      id: 'motif-by-motif',
      name: 'Count the motifs of each length in a map',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are n · (n + 1) / 2 motifs, and to look one up in the map all its notes are read. The map holds the motifs of one length at a time, up to n of them with up to n notes.',
      idea: [
        'Take one length after the other. Cut out the motif of this length at every place and count in a map how often each one comes.',
        'Whenever a count goes up, its worth is the length times this count. Keep the largest worth of all.',
      ],
      right: 'Every motif has a length, and at that length each of its places adds 1 to its own counter, overlaps included. So at the last of its places its full worth is worked out, and every smaller value before it does no harm to a maximum.',
      use: 'For melodies up to some hundred notes, and to check the quicker way.',
      views: { melody: { type: 'row', label: 'melody' }, places: { type: 'map', label: 'motifs of this length and their places' } },
      *steps({ melody }) {
        const n = melody.length
        let best = 0
        yield { at: 'begin', say: 'Motifs of different lengths are never equal, so each length gets a map of its own.', vars: { best }, melody: row(melody), places: { pairs: [] } }
        for (let size = 1; size <= n; size++) {
          const places = new Map()
          for (let i = 0; i + size <= n; i++) { const motif = melody.slice(i, i + size); places.set(motif, (places.get(motif) ?? 0) + 1) }
          const [motif, count] = [...places].reduce((a, b) => (b[1] > a[1] ? b : a)), worth = size * count, more = worth > best
          best = Math.max(best, worth)
          yield { at: 'count', say: `${letters(size).replace('letter', 'note')}: ${quote(motif)} has ${count === 1 ? 'one place' : `${count} places`}, ${size} · ${count} = ${worth}. ${more ? 'That is the most so far.' : `The best stays ${best}.`}`, vars: { size, best }, melody: row(melody, { now: range(0, n).filter((i) => melody.startsWith(motif, i)) }), places: { pairs: [...places], tone: { [more ? 'good' : 'now']: [motif] } } }
        }
        yield { at: 'end', say: `All lengths are done. The largest worth is ${best}.`, vars: { best }, melody: row(melody), places: { pairs: [], tone: {} } }
        return best
      },
      code: {
        python: `
def best_worth(melody):
    n, best = len(melody), 0                              #@ begin
    for size in range(1, n + 1):
        places = {}                                       #@ count
        for start in range(n - size + 1):                 #@ count
            motif = melody[start:start + size]            #@ count
            places[motif] = places.get(motif, 0) + 1      #@ count
            best = max(best, size * places[motif])        #@ count
    return best                                           #@ end
`,
        js: `
function bestWorth(melody) {
  const n = melody.length;
  let best = 0;                                           //@ begin
  for (let size = 1; size <= n; size++) {
    const places = new Map();                             //@ count
    for (let start = 0; start + size <= n; start++) {     //@ count
      const motif = melody.slice(start, start + size);    //@ count
      const count = (places.get(motif) || 0) + 1;         //@ count
      places.set(motif, count);                           //@ count
      best = Math.max(best, size * count);                //@ count
    }
  }
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestWorth(String melody) {
    int n = melody.length();
    long best = 0;                                        //@ begin
    for (int size = 1; size <= n; size++) {
      Map<String, Integer> places = new HashMap<>();      //@ count
      for (int start = 0; start + size <= n; start++) {   //@ count
        String motif = melody.substring(start, start + size);  //@ count
        int count = places.merge(motif, 1, Integer::sum);  //@ count
        best = Math.max(best, (long) size * count);       //@ count
      }
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

long long bestWorth(const string& melody) {
  const int n = melody.size();
  long long best = 0;                                     //@ begin
  for (int size = 1; size <= n; size++) {
    unordered_map<string, int> places;                    //@ count
    for (int start = 0; start + size <= n; start++) {     //@ count
      int count = ++places[melody.substr(start, size)];   //@ count
      best = max(best, (long long)size * count);          //@ count
    }
  }
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'skyline-of-the-endings',
      name: 'Largest rectangle under the sorted endings',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'Sorting the endings takes up to 17 rounds for 100,000 notes, each one a sort of plain numbers. The shared beginnings take about 2 · n comparisons, and on the walk every height is opened once and closed once.',
      idea: [
        'A motif is always the beginning of some endings of the melody, one for each of its places. Sort all endings like words: those with the same beginning come to stand directly below each other.',
        'Shade in every line what it shares with the line above. A motif with c places is then a shaded rectangle as wide as the motif, and c − 1 lines high. The line above it belongs to it too. So the question is no longer about texts: it is the largest rectangle under a skyline, where the height counts one more.',
        'Walk down the lines with a pile of open widths, the widest on top. A line that shares less closes all wider ones. What is closed reached from the line where it was opened to the line above this one, so its worth is known.',
        'To sort the endings, compare them by their first 1, 2, 4, 8 letters and so on. The rank for 2 · k letters comes from the ranks of two halves, as one number.',
      ],
      right: 'The places of a motif are exactly the endings that begin with it, and in dictionary order nothing else can stand between two of them. Neighbours inside the group share at least the whole motif, the line above and the one below the group share less. So each motif is a rectangle that cannot be made higher. The walk closes every width at the first line that is narrower and knows where it began, so it meets each of these rectangles at its full height. Motifs with a single place are beaten by the whole melody, and that is the first value of `best`.',
      use: 'Whenever length and number of places of a repeated piece count together. The sorted endings with their shared beginnings answer many such questions, and the pile does the rest.',
      views: { melody: { type: 'row', label: 'melody' }, lines: { type: 'grid', look: 'table', label: 'sorted endings, shared beginnings shaded' }, open: { type: 'row', label: 'open widths', index: false } },
      *steps({ melody }) {
        const n = melody.length, { order, same } = linesOf(melody)
        const rows = order.map((i) => [...melody.slice(i), ...Array(n).fill('')].slice(0, n))
        const shade = (upTo) => range(0, upTo + 1).flatMap((line) => range(0, same[line]).map((c) => [line, c]))
        const grid = (upTo, tone = {}) => ({ rows, left: order.map(String), tone: { ...tone, pair: shade(upTo) } })
        const box = (from, to, width) => range(from, to + 1).flatMap((line) => range(0, width).map((c) => [line, c]))
        const pile = [], widths = () => (pile.length ? pile.map(([, h]) => h) : [''])
        let best = n
        yield { at: 'sort', say: 'All endings of the melody in dictionary order, with the place where each begins (counted from 0).', vars: { best }, melody: row(melody), lines: { rows, left: order.map(String), tone: {} }, open: row(['']) }
        yield { at: 'share', say: `Shaded is what a line shares with the one above. Every motif with two places or more is a rectangle in here. The whole melody is worth ${n}.`, vars: { best }, lines: grid(n - 1) }
        for (let line = 1; line <= n; line++) {
          const height = same[line]
          let start = line
          while (pile.length && pile.at(-1)[1] >= height) {
            const [from, low] = pile.pop(), places = line - from + 1, worth = low * places, more = worth > best
            start = from
            best = Math.max(best, worth)
            yield { at: 'close', say: `${line < n ? `The next line shares ${height || 'nothing'}` : 'Behind the last line nothing is shared'}, so width ${low} ends: ${quote(rows[from].slice(0, low).join(''))}, ${places} lines, ${low} · ${places} = ${worth}.${more ? ' The most so far.' : ''}`, vars: { line, best }, lines: { rows, left: order.map(String), tone: { good: box(from - 1, line - 1, low), pair: shade(n - 1).filter(([l, c]) => c >= low || l < from - 1 || l > line - 1) } }, open: row(widths(), {}) }
          }
          if (height) pile.push([start, height])
          if (line < n) yield { at: ['next', ...(height ? ['open'] : [])], say: height ? `${quote(melody.slice(order[line]))} shares ${letters(height)} with the line above. Width ${height} is open now${start < line ? `, from the place where ${start + 1 === line ? 'the line before' : 'an earlier line'} began` : ''}.` : `${quote(melody.slice(order[line]))} shares nothing with the line above. No motif reaches over this border.`, vars: { line, best }, lines: { ...grid(n - 1), tone: { now: range(0, melody.length - order[line]).filter((c) => c >= height).map((c) => [line, c]), pair: shade(n - 1) } }, open: row(widths(), height ? { now: [pile.length - 1] } : {}) }
        }
        yield { at: 'end', say: `All rectangles are closed. The best motif is worth ${best}.`, vars: { best }, lines: grid(n - 1), open: row(['']) }
        return best
      },
      code: {
        python: `
def best_worth(melody):
    n, size = len(melody), 1
    rank = [ord(letter) for letter in melody]             #@ sort
    while True:                                           #@ sort
        after = rank[size // 2:] + [0] * (size // 2) if size > 1 else [0] * n
        keys = [a * (n + 200) + b for a, b in zip(rank, after)]  #@ sort
        order = sorted(range(n), key=keys.__getitem__)    #@ sort
        count, before = 0, -1
        for i in order:
            if keys[i] != before:
                count, before = count + 1, keys[i]
            rank[i] = count                               #@ sort
        if count == n:
            break
        size *= 2

    same, k = [0] * (n + 1), 0                            #@ share
    for i in range(n):                                    #@ share
        k = max(0, k - 1)
        if rank[i] == 1:
            k = 0
            continue
        above = order[rank[i] - 2]
        while max(i, above) + k < n and melody[i + k] == melody[above + k]:
            k += 1
        same[rank[i] - 1] = k

    best, pile = n, []                                    #@ share
    for line in range(1, n + 1):
        start, height = line, same[line]                  #@ next
        while pile and pile[-1][1] >= height:             #@ next
            start, low = pile.pop()                       #@ close
            best = max(best, low * (line - start + 1))    #@ close
        if height:                                        #@ next
            pile.append((start, height))                  #@ open
    return best                                           #@ end
`,
        js: `
function bestWorth(melody) {
  const n = melody.length, keys = new Float64Array(n), packed = new Float64Array(n);
  let rank = Array.from(melody, (letter) => letter.charCodeAt(0));  //@ sort
  const order = new Int32Array(n);
  for (let size = 1, count = 0; count < n; size *= 2) {   //@ sort
    const half = size >> 1;
    for (let i = 0; i < n; i++) {
      const after = half && i + half < n ? rank[i + half] : 0;
      keys[i] = rank[i] * (n + 200) + after;              //@ sort
      packed[i] = keys[i] * n + i;
    }
    packed.sort();                                        //@ sort
    count = 0;
    for (let line = 0, before = -1; line < n; line++) {
      const i = packed[line] % n;
      if (keys[i] !== before) count++;
      before = keys[i];
      order[line] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  const same = new Int32Array(n + 1);                     //@ share
  for (let i = 0, k = 0; i < n; i++) {                    //@ share
    k = Math.max(0, k - 1);
    if (rank[i] === 1) {
      k = 0;
      continue;
    }
    const above = order[rank[i] - 2];
    while (Math.max(i, above) + k < n && melody[i + k] === melody[above + k]) k++;
    same[rank[i] - 1] = k;
  }

  let best = n;                                           //@ share
  const starts = [], heights = [];                        //@ share
  for (let line = 1; line <= n; line++) {
    let start = line;                                     //@ next
    const height = same[line];                            //@ next
    while (heights.length && heights[heights.length - 1] >= height) {  //@ next
      start = starts.pop();                               //@ close
      best = Math.max(best, heights.pop() * (line - start + 1));  //@ close
    }
    if (height) {                                         //@ next
      starts.push(start);                                 //@ open
      heights.push(height);                               //@ open
    }
  }
  return best;                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long bestWorth(String melody) {
    int n = melody.length();
    int[] rank = melody.chars().toArray(), order = new int[n];  //@ sort
    long[] keys = new long[n], packed = new long[n];
    for (int size = 1, count = 0; count < n; size *= 2) {  //@ sort
      int half = size / 2;
      for (int i = 0; i < n; i++) {
        int after = half > 0 && i + half < n ? rank[i + half] : 0;
        keys[i] = (long) rank[i] * (n + 200) + after;     //@ sort
        packed[i] = keys[i] * n + i;
      }
      Arrays.sort(packed);                                //@ sort
      long before = -1;
      count = 0;
      for (int line = 0; line < n; line++) {
        int i = (int) (packed[line] % n);
        if (keys[i] != before) count++;
        before = keys[i];
        order[line] = i;
        rank[i] = count;                                  //@ sort
      }
    }

    int[] same = new int[n + 1];                          //@ share
    for (int i = 0, k = 0; i < n; i++) {                  //@ share
      k = Math.max(0, k - 1);
      if (rank[i] == 1) {
        k = 0;
        continue;
      }
      int above = order[rank[i] - 2], far = Math.max(i, above);
      while (far + k < n && melody.charAt(i + k) == melody.charAt(above + k)) k++;
      same[rank[i] - 1] = k;
    }

    long best = n;                                        //@ share
    int[] starts = new int[n + 1], heights = new int[n + 1];  //@ share
    int open = 0;                                         //@ share
    for (int line = 1; line <= n; line++) {
      int start = line, height = same[line];              //@ next
      while (open > 0 && heights[open - 1] >= height) {   //@ next
        start = starts[--open];                           //@ close
        best = Math.max(best, (long) heights[open] * (line - start + 1));  //@ close
      }
      if (height > 0) {                                   //@ next
        starts[open] = start;                             //@ open
        heights[open++] = height;                         //@ open
      }
    }
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

long long bestWorth(const string& melody) {
  const int n = melody.size();
  vector<int> rank(melody.begin(), melody.end()), order(n);  //@ sort
  vector<long long> keys(n), packed(n);
  for (int size = 1, count = 0; count < n; size *= 2) {   //@ sort
    int half = size / 2;
    for (int i = 0; i < n; i++) {
      int after = half > 0 && i + half < n ? rank[i + half] : 0;
      keys[i] = (long long)rank[i] * (n + 200) + after;   //@ sort
      packed[i] = keys[i] * n + i;
    }
    sort(packed.begin(), packed.end());                   //@ sort
    long long before = -1;
    count = 0;
    for (int line = 0; line < n; line++) {
      int i = packed[line] % n;
      if (keys[i] != before) count++;
      before = keys[i];
      order[line] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  vector<int> same(n + 1);                                //@ share
  for (int i = 0, k = 0; i < n; i++) {                    //@ share
    k = max(0, k - 1);
    if (rank[i] == 1) {
      k = 0;
      continue;
    }
    int above = order[rank[i] - 2];
    while (max(i, above) + k < n && melody[i + k] == melody[above + k]) k++;
    same[rank[i] - 1] = k;
  }

  long long best = n;                                     //@ share
  vector<pair<int, int>> pile;                            //@ share
  for (int line = 1; line <= n; line++) {
    int start = line, height = same[line];                //@ next
    while (!pile.empty() && pile.back().second >= height) {  //@ next
      start = pile.back().first;                          //@ close
      best = max(best, (long long)pile.back().second * (line - start + 1));  //@ close
      pile.pop_back();
    }
    if (height) pile.push_back({start, height});          //@ next open
  }
  return best;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the longest motif that comes twice',
      js: `
function bestWorth(melody) {
  const n = melody.length;
  for (let size = n - 1; size > 0; size--) {
    const places = new Map();
    for (let i = 0; i + size <= n; i++) {
      const motif = melody.slice(i, i + size);
      places.set(motif, (places.get(motif) || 0) + 1);
    }
    const most = Math.max(...places.values());
    if (most > 1) return Math.max(n, size * most);
  }
  return n;
}
`,
    },
    {
      name: 'Counts only places that do not overlap',
      js: `
function bestWorth(melody) {
  const n = melody.length;
  let best = n;
  for (let size = 1; size < n; size++) {
    const last = new Map(), places = new Map();
    for (let i = 0; i + size <= n; i++) {
      const motif = melody.slice(i, i + size);
      if (last.has(motif) && last.get(motif) + size > i) continue;
      last.set(motif, i);
      places.set(motif, (places.get(motif) || 0) + 1);
      best = Math.max(best, size * places.get(motif));
    }
  }
  return best;
}
`,
    },
    {
      name: 'Forgets motifs with a single place',
      js: `
function bestWorth(melody) {
  const n = melody.length;
  let best = 0;
  for (let size = 1; size < n; size++) {
    const places = new Map();
    for (let i = 0; i + size <= n; i++) {
      const motif = melody.slice(i, i + size), count = (places.get(motif) || 0) + 1;
      places.set(motif, count);
      if (count > 1) best = Math.max(best, size * count);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Multiplies by the shaded lines instead of the places',
      js: `
function bestWorth(melody) {
  const n = melody.length;
  let best = n;
  for (let size = 1; size < n; size++) {
    const places = new Map();
    for (let i = 0; i + size <= n; i++) {
      const motif = melody.slice(i, i + size), lines = places.has(motif) ? places.get(motif) + 1 : 0;
      places.set(motif, lines);
      best = Math.max(best, size * lines);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Keeps the worth in 32 bits',
      why: 'Only very long melodies with nearly equal notes are worth more than 2,147,483,647. No short input shows it.',
      js: `
function bestWorth(melody) {
  const n = melody.length, next = [new Map()], link = [-1], long = [0], places = [0];
  let last = 0;
  for (const note of melody) {
    const now = next.length;
    next.push(new Map()); link.push(0); long.push(long[last] + 1); places.push(1);
    let p = last;
    for (; p >= 0 && !next[p].has(note); p = link[p]) next[p].set(note, now);
    if (p >= 0) {
      const q = next[p].get(note);
      if (long[q] === long[p] + 1) link[now] = q;
      else {
        const twin = next.length;
        next.push(new Map(next[q])); link.push(link[q]); long.push(long[p] + 1); places.push(0);
        link[q] = link[now] = twin;
        for (; p >= 0 && next[p].get(note) === q; p = link[p]) next[p].set(note, twin);
      }
    }
    last = now;
  }
  let best = n;
  const order = long.map((_, v) => v).sort((a, b) => long[b] - long[a]);
  for (const v of order) {
    if (!v) continue;
    best = Math.max(best, Math.imul(long[v], places[v]));
    places[link[v]] += places[v];
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Only the longest or only the most frequent', text: 'The longest motif that comes twice and the note that comes most often are the two ends of a scale, and the best motif usually lies between them. In five equal notes it is three notes at three places.', wrong: 'Takes the longest motif that comes twice', shows: { melody: 'eeeeee' } },
    { title: 'One place too few', text: 'A shaded line says that two endings agree. So one shaded line stands for two places, and a rectangle over c − 1 shaded lines for c places. Width times shaded lines is always too little.', wrong: 'Multiplies by the shaded lines instead of the places', shows: { melody: 'eeee' } },
    { title: 'Going on behind the place that was found', text: 'Most search functions of a language count places that do not overlap. In “hahahah” they find “hahah” once, but it begins at two places.', wrong: 'Counts only places that do not overlap', shows: { melody: 'hahahah' } },
    { title: 'A product that is too large', text: 'Half of 100,000 equal notes at half of the places are worth about 2.5 billion. Length and places fit into 32 bits, their product does not. Turn one of them into a long before you multiply.' },
  ],
  questions: [
    { q: 'How do I find the motif itself and not only its worth?', a: 'Keep the line and the width of the best rectangle. The ending of that line tells where the motif begins in the melody, and the width says how many notes it has.' },
    { q: 'What is an LCP array?', a: 'The list of shaded widths: for each line of the sorted endings the number of letters it shares with the line above. LCP stands for longest common prefix. Together with the suffix array, the order of the lines, it answers most questions about repeated pieces.' },
    { q: 'Is there a way without sorting?', a: 'Yes. A machine of all pieces of a text, the suffix automaton, has at most 2 · n states. All pieces of one state have the same places, so only the longest of each state counts. Adding up the places along its links gives the same answer in O(n).' },
    { q: 'Why is the shared beginning found in about 2 · n steps?', a: 'Take the endings by their place in the melody. If one of them shares k letters with the line above it, the next ending, which lacks the first letter, shares at least k − 1 with its own line above. So the count falls by at most 1 for each place, and it can rise only as often.' },
  ],
  related: ['largest-rectangle-under-a-skyline', 'longest-piece-that-occurs-twice', 'common-beginnings-of-sorted-endings', 'sort-all-endings-of-a-text'],
}
