const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
// The part of the second strip that lies on the first one, below the letters it covers
const moved = (strip, over) => [...Array(strip.length - over).fill(''), ...strip.slice(0, over)]

export default {
  rank: 6003,
  title: 'All borders of a text',
  known: ['borders of a string'],
  also: ['every prefix that is also a suffix', 'all lengths by which a word overlaps itself'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'advanced-strings': 'first-tools', strings: 'borders-and-periods' },
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'Two equal strips of clear film are pushed over each other from the side. At which widths do all letters on top of each other agree?',

  task: [
    'Two strips of clear film carry the same word `strip`. The second one is pushed over the end of the first one from the right, so that its first letters lie on the last letters of the first one. At some widths each letter lies on an equal one, and the word can still be read.',
    'Return all these widths, counted in letters, the smallest first. A width has at least one letter and is smaller than the whole strip. If there is none, return an empty list.',
  ],
  call: {
    name: 'cleanOverlaps',
    takes: { strip: { type: 'string', label: 'Word on the strip', least: 1, upTo: 2000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { strip: 'alfalfa' }, out: [1, 4], why: 'With a width of 1 an a lies on an a. With 4 it is “alfa” on “alfa”: the word begins with it and ends with it, and the two share the a in the middle.' },
    { in: { strip: 'onion' }, out: [2], why: '“onion” begins and ends with “on”. With a width of 1 an o lies on an n.' },
    { in: { strip: 'comet' }, out: [], why: 'The word ends with t, and there is no other t in it.' },
  ],
  limits: [
    { is: '1 to 2,000 letters', so: 'There are at most 1,999 widths to try. Even if each one is compared to its last letter, that is 2 million steps.' },
  ],
  hints: [
    'At a width of k the first k letters of the word lie on its last k letters. Where do these last letters begin?',
    'Try each width from 1 to n − 1 and compare the two pieces. May they be longer than half the word?',
    'To do less work, think of the largest width first. Two pieces of this length are equal. What does a smaller width of the word say about this piece alone?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first strip', index: false }, second: { type: 'row', label: 'what lies on it of the second strip', index: false }, widths: { type: 'items', label: 'clean widths' } },
    *steps({ strip }) {
      const n = strip.length
      const draw = (say, over, good, bad, widths) => {
        const spots = (cells) => cells.map((k) => n - over + k)
        return { say, first: { cells: strip, tone: { good: spots(good), bad: spots(bad) } }, second: { cells: moved(strip, over), tone: { good: spots(good), bad: spots(bad) } }, widths: { cells: widths } }
      }
      yield draw('The second strip comes from the right. With a width of 1 its first a lies on the last a.', 1, [0], [], [1])
      yield draw('With a width of 2 an a lies on an f, and an l on an a. That cannot be read.', 2, [], [0, 1], [1])
      yield draw('With 3 letters none fits either.', 3, [], [0, 1, 2], [1])
      yield draw('With 4 letters “alfa” lies on “alfa”. All letters agree.', 4, [0, 1, 2, 3], [], [1, 4])
      yield draw('Widths of 5 and 6 do not fit, and 7 would be the whole strip, which does not count. Return 1 and 4.', 6, [], [0, 1, 2, 3, 4, 5], [1, 4])
    },
  },
  hidden: [
    { name: 'A single letter', in: { strip: 'k' }, breaks: 'Returning the whole strip. One letter has no smaller width, so the list is empty.', catches: ['Takes the whole strip when nothing else fits'] },
    { name: 'More than half the word', in: { strip: 'rorororo' }, breaks: 'Trying widths up to the middle only. The two pieces may share letters: 6 of 8 fit here.', catches: ['Tries only up to the middle'] },
    { name: 'Nothing fits', in: { strip: 'planet' }, breaks: 'Returning the full length, or a 0, when no width is clean. The list is empty then.', catches: ['Takes the whole strip when nothing else fits'] },
    { name: 'The ends agree, the middle does not', in: { strip: 'abcaxbxabxa' }, breaks: 'Looking only at the first and the last letter of the two pieces.', catches: ['Compares only the ends of the pieces'] },
    { name: 'A gap between two widths', in: { strip: 'tartar' }, breaks: 'Stopping at the first width that does not fit. Here 1 and 2 do not fit, but 3 does.', catches: ['Stops at the first width that does not fit'] },
    { name: 'The same from both sides', in: { strip: 'noon' }, breaks: 'Comparing the beginning with the ending read backwards. That always fits here, although only a width of 1 is right.', catches: ['Compares the ending backwards'] },
    { name: '300 letters, two kinds', size: 300, make: (r, n) => { const piece = r.word(Math.max(1, n >> 2), 'ab'); return { strip: piece.repeat(Math.ceil(n / piece.length) + 1).slice(0, n) } }, breaks: 'Every shortcut. One piece stands there four times, so the widths 75, 150 and 225 fit, and perhaps some small ones.', catches: ['Tries only up to the middle', 'Compares only the ends of the pieces', 'Stops at the first width that does not fit'] },
    { name: 'Largest size, one letter all through', size: 2000, make: (r, n) => ({ strip: 'e'.repeat(n) }), breaks: 'Leaving out widths above the middle. All 1,999 of them fit.', catches: ['Tries only up to the middle'] },
    { name: 'Largest size, letters by chance', size: 2000, make: (r, n) => ({ strip: r.word(n, 'abcdefghijklmnopqrstuvwxyz') }), breaks: 'Taking the whole strip when nothing else is found.' },
    { name: 'Largest size, one other letter inside', size: 2000, make: (r, n) => ({ strip: `${'e'.repeat(n >> 1)}f${'e'.repeat(n - (n >> 1) - 1)}` }), breaks: 'Looking only at the ends of the two pieces. Up to 999 letters everything fits, and from then on the f lies on an e.', catches: ['Compares only the ends of the pieces'] },
    { name: 'Largest size, one piece many times', size: 2000, make: (r, n) => ({ strip: 'abaab'.repeat(Math.ceil(n / 5)).slice(0, n) }), breaks: 'Stopping too early. Many widths fit, with gaps between them.', catches: ['Stops at the first width that does not fit', 'Tries only up to the middle', 'Compares the ending backwards'] },
  ],
  random: (r, n = r.int(1, 8)) => {
    const piece = r.word(r.int(1, Math.max(1, n)), r.pick(['ab', 'abc']))
    return { strip: r.chance(0.6) ? piece.repeat(n).slice(0, n) : r.word(n, 'ab') }
  },
  worst: (n) => ({ strip: 'e'.repeat(n) }),

  approaches: [
    {
      id: 'try-every-width',
      name: 'Try every width',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n − 1 widths, and a width of k takes up to k comparisons. With equal letters all of them are needed, about n² / 2. Most other words differ after one or two letters. The returned list is not counted as space.',
      idea: [
        'With a width of k the first k letters lie on the last k letters. These begin at place n − k, counted from 0.',
        'So try k from 1 to n − 1. Compare letter 0 with letter n − k, letter 1 with the next one, and so on. If all k pairs are equal, write down k.',
      ],
      right: 'Each width that is asked for is tried once, and it is written down exactly if all letters that lie on each other are equal. Because k grows, the list is in order.',
      use: 'For words of up to a few thousand letters. Nothing has to be explained in this code.',
      views: { first: { type: 'row', label: 'first strip', index: false }, second: { type: 'row', label: 'what lies on it of the second strip', index: false }, widths: { type: 'items', label: 'clean widths' } },
      *steps({ strip }) {
        const n = strip.length, widths = []
        yield { at: 'begin', say: n === 1 ? 'With one letter there is no width to try.' : `The widths from 1 to ${n - 1} are tried one after the other.`, vars: {}, first: { cells: strip }, second: { cells: moved(strip, 0) }, widths: { cells: [] } }
        for (let width = 1; width < n; width++) {
          let same = 0
          while (same < width && strip[same] === strip[n - width + same]) same++
          const fits = same === width, from = n - width
          const tone = fits ? { good: range(from, n) } : { good: range(from, from + same), bad: [from + same] }
          if (fits) widths.push(width)
          const say = fits
            ? `Width ${width}: ${quote(strip.slice(0, width))} lies on ${width === 1 ? 'an equal letter' : 'an equal piece'}. Write down ${width}.`
            : `Width ${width}: ${same ? `${same === 1 ? 'one letter agrees' : `${same} letters agree`}, but then` : 'at once'} ${strip[same]} lies on ${strip[from + same]}.`
          yield { at: fits ? ['compare', 'write'] : 'compare', say, vars: { width }, first: { cells: strip, tone }, second: { cells: moved(strip, width), tone }, widths: { cells: [...widths], tone: fits ? { now: [widths.length - 1] } : {} } }
        }
        yield { at: 'end', say: widths.length ? `All widths are tried. Clean ${widths.length === 1 ? 'is' : 'are'} ${list(widths)}.` : 'No width is clean. The list stays empty.', vars: {}, first: { cells: strip, tone: {} }, second: { cells: moved(strip, 0), tone: {} }, widths: { cells: [...widths], tone: { good: range(0, widths.length) } } }
        return widths
      },
      code: {
        python: `
def clean_overlaps(strip):
    n = len(strip)                                        #@ begin
    widths = []                                           #@ begin
    for width in range(1, n):
        if strip[:width] == strip[n - width:]:            #@ compare
            widths.append(width)                          #@ write
    return widths                                         #@ end
`,
        js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];                    //@ begin
  for (let width = 1; width < n; width++) {
    let same = 0;                                         //@ compare
    while (same < width && strip[same] === strip[n - width + same]) same++;  //@ compare
    if (same === width) widths.push(width);               //@ write
  }
  return widths;                                          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cleanOverlaps(String strip) {
    int n = strip.length();                               //@ begin
    List<Integer> widths = new ArrayList<>();             //@ begin
    for (int width = 1; width < n; width++) {
      if (strip.regionMatches(0, strip, n - width, width)) {  //@ compare
        widths.add(width);                                //@ write
      }
    }
    return widths.stream().mapToInt(x -> x).toArray();    //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> cleanOverlaps(const string& strip) {
  const int n = strip.size();                             //@ begin
  vector<int> widths;                                     //@ begin
  for (int width = 1; width < n; width++) {
    if (strip.compare(0, width, strip, n - width, width) == 0) {  //@ compare
      widths.push_back(width);                            //@ write
    }
  }
  return widths;                                          //@ end
}
`,
      },
    },
    {
      id: 'the-next-smaller-one',
      name: 'From the largest width to the next smaller one',
      time: 'O(n)', space: 'O(n)',
      cost: 'While the table is filled, the width grows by at most one for each letter. So it cannot shrink more than n times in all. Reading off the answer takes one step per width.',
      idea: [
        'Fill a table: for each beginning of the word, its largest clean width. The entry for the whole word is the largest number of the answer.',
        'For the next letter look at the width of the beginning before it. If the letter behind that piece is the same, the width grows by one. If not, try the next smaller width, which is in the table already.',
        'All other answers come by the same step. The next smaller width of the word is the largest width of the piece that lies on top now. Go on until 0, and turn the list round.',
      ],
      right: 'Say the word has the clean widths k and j, and j is smaller. The last j letters of the word are also the last j letters of its last k letters, and these are equal to the first k. So j is a clean width of the first k letters alone. The table names the largest one of them, so none is left out on the way down.',
      use: 'For long texts, and as the first half of a search for a word in a text by Knuth, Morris and Pratt.',
      views: { strip: { type: 'row', label: 'strip' }, table: { type: 'row', label: 'largest width of the beginning up to here', index: false }, widths: { type: 'items', label: 'clean widths, the largest first' } },
      *steps({ strip }) {
        const n = strip.length, table = [0], found = []
        const cells = () => range(0, n).map((i) => table[i] ?? '')
        yield { at: 'begin', say: 'The first letter alone has no smaller width. Its entry is 0.', vars: { width: 0 }, strip: { cells: strip, tone: { now: [0] } }, table: { cells: cells(), tone: { now: [0] } }, widths: { cells: [] } }
        let width = 0
        for (let i = 1; i < n; i++) {
          const before = width, tried = []
          while (width > 0 && strip[i] !== strip[width]) { tried.push(width); width = table[width - 1] }
          const fits = strip[i] === strip[width], against = width
          if (fits) width++
          table.push(width)
          const begin = strip.slice(0, i + 1)
          const say = tried.length
            ? `${quote(begin)}: ${strip[i]} does not fit behind width ${before}. ${fits ? `Behind width ${against} it does, so the entry is ${width}.` : 'Nothing smaller fits either: 0.'}`
            : fits ? `${quote(begin)}: ${strip[i]} is equal to letter ${against} (counted from 0). The width grows to ${width}.` : `${quote(begin)}: ${strip[i]} is not ${strip[0]}, so the entry is 0.`
          yield { at: tried.length ? ['shrink', 'grow'] : 'grow', say, vars: { width }, strip: { cells: strip, tone: fits ? { good: [...new Set([...range(0, width), ...range(i + 1 - width, i + 1)])] } : { bad: [i], pair: [against] } }, table: { cells: cells(), tone: { now: [i] } } }
        }
        while (width > 0) {
          const from = width
          found.push(width)
          width = table[width - 1]
          yield { at: 'read', say: `${from} is clean: ${quote(strip.slice(0, from))}. ${width ? `Its own entry is ${width}, which is the next smaller width.` : 'Its own entry is 0, so nothing smaller comes.'}`, vars: { width }, strip: { cells: strip, tone: { good: [...new Set([...range(0, from), ...range(n - from, n)])] } }, table: { cells: cells(), tone: { now: [from - 1] } }, widths: { cells: [...found], tone: { now: [found.length - 1] } } }
        }
        found.reverse()
        yield { at: 'end', say: found.length > 1 ? `Turned round, the smallest comes first: ${list(found)}.` : found.length ? `Only ${found[0]} is clean.` : 'The last entry is 0. The list stays empty.', vars: { width }, strip: { cells: strip, tone: {} }, table: { cells: cells(), tone: {} }, widths: { cells: [...found], tone: { good: range(0, found.length) } } }
        return found
      },
      code: {
        python: `
def clean_overlaps(strip):
    table, width = [0], 0                                 #@ begin
    for i in range(1, len(strip)):
        while width > 0 and strip[i] != strip[width]:     #@ shrink
            width = table[width - 1]                      #@ shrink
        if strip[i] == strip[width]:                      #@ grow
            width += 1                                    #@ grow
        table.append(width)                               #@ grow
    widths = []                                           #@ read
    while width > 0:                                      #@ read
        widths.append(width)                              #@ read
        width = table[width - 1]                          #@ read
    return widths[::-1]                                   #@ end
`,
        js: `
function cleanOverlaps(strip) {
  const table = [0], widths = [];                         //@ begin
  let width = 0;                                          //@ begin
  for (let i = 1; i < strip.length; i++) {
    while (width > 0 && strip[i] !== strip[width]) width = table[width - 1];  //@ shrink
    if (strip[i] === strip[width]) width++;               //@ grow
    table.push(width);                                    //@ grow
  }
  while (width > 0) {                                     //@ read
    widths.push(width);                                   //@ read
    width = table[width - 1];                             //@ read
  }
  return widths.reverse();                                //@ end
}
`,
        java: `
class Solution {
  static int[] cleanOverlaps(String strip) {
    int n = strip.length(), width = 0, count = 0;         //@ begin
    int[] table = new int[n];                             //@ begin
    for (int i = 1; i < n; i++) {
      while (width > 0 && strip.charAt(i) != strip.charAt(width)) width = table[width - 1];  //@ shrink
      if (strip.charAt(i) == strip.charAt(width)) width++;  //@ grow
      table[i] = width;                                   //@ grow
    }
    for (int w = width; w > 0; w = table[w - 1]) count++;  //@ read
    int[] widths = new int[count];                        //@ read
    for (int w = width; w > 0; w = table[w - 1]) widths[--count] = w;  //@ read
    return widths;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> cleanOverlaps(const string& strip) {
  const int n = strip.size();                             //@ begin
  int width = 0;                                          //@ begin
  vector<int> table(n), widths;                           //@ begin
  for (int i = 1; i < n; i++) {
    while (width > 0 && strip[i] != strip[width]) width = table[width - 1];  //@ shrink
    if (strip[i] == strip[width]) width++;                //@ grow
    table[i] = width;                                     //@ grow
  }
  while (width > 0) {                                     //@ read
    widths.push_back(width);                              //@ read
    width = table[width - 1];                             //@ read
  }
  reverse(widths.begin(), widths.end());                  //@ end
  return widths;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Tries only up to the middle',
      js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];
  for (let width = 1; 2 * width <= n; width++) {
    if (strip.slice(0, width) === strip.slice(n - width)) widths.push(width);
  }
  return widths;
}
`,
    },
    {
      name: 'Takes the whole strip when nothing else fits',
      js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];
  for (let width = 1; width < n; width++) {
    if (strip.slice(0, width) === strip.slice(n - width)) widths.push(width);
  }
  return widths.length ? widths : [n];
}
`,
    },
    {
      name: 'Compares the ending backwards',
      js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];
  for (let width = 1; width < n; width++) {
    let same = 0;
    while (same < width && strip[same] === strip[n - 1 - same]) same++;
    if (same === width) widths.push(width);
  }
  return widths;
}
`,
    },
    {
      name: 'Stops at the first width that does not fit',
      js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];
  for (let width = 1; width < n; width++) {
    if (strip.slice(0, width) !== strip.slice(n - width)) break;
    widths.push(width);
  }
  return widths;
}
`,
    },
    {
      name: 'Compares only the ends of the pieces',
      js: `
function cleanOverlaps(strip) {
  const n = strip.length, widths = [];
  for (let width = 1; width < n; width++) {
    if (strip[0] === strip[n - width] && strip[width - 1] === strip[n - 1]) widths.push(width);
  }
  return widths;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping in the middle', text: 'The beginning and the ending may share letters. In “alfalfa” the two “alfa” meet in the middle and use the same a. So widths above half the length count as well.', wrong: 'Tries only up to the middle', shows: { strip: 'alfalfa' } },
    { title: 'The whole strip', text: 'Each word begins and ends with itself, so the full length always fits and says nothing. Here it does not count, also not when there is no other width.', wrong: 'Takes the whole strip when nothing else fits', shows: { strip: 'comet' } },
    { title: 'Reading the ending backwards', text: 'The first letter lies on the letter at place n − k, not on the last one. Who walks from both ends to the middle looks for words that read the same backwards, which is another question.', wrong: 'Compares the ending backwards', shows: { strip: 'noon' } },
    { title: 'Giving up too early', text: 'When a width does not fit, a larger one can still fit. In “tartar” 1 and 2 are wrong and 3 is right. So all widths have to be tried.', wrong: 'Stops at the first width that does not fit', shows: { strip: 'tartar' } },
  ],
  questions: [
    { q: 'What are these widths good for?', a: 'They say by how much a word can be moved so that it lies on itself. If n − k is a clean width, the word repeats every k letters. And a search for a word uses them to know how far it may move on after a mistake.' },
    { q: 'Could fingerprints do it as well?', a: 'Yes. Let the fingerprint of the beginning and that of the ending grow by one letter each, and compare the two numbers. Each width then takes one step. Two different pieces can have the same fingerprint, though, so equal numbers have to be checked, or a small risk remains.' },
    { q: 'How many clean widths can there be?', a: 'Up to n − 1, if all letters are equal. In most words there are none or one, because the last letters would have to repeat the first ones.' },
  ],
  related: ['longest-border-of-every-beginning', 'is-the-text-one-piece-repeated', 'are-two-pieces-of-a-text-equal'],
}
