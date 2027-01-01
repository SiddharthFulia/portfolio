const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// For the letters a to b, counted from 1
const letters = (a, b) => (a === b ? `letter ${a}` : `letters ${a} to ${b}`)
// border[i] is the longest border of the first i letters
const bordersOf = (text) => { const border = [0, 0]; let k = 0; for (let i = 2; i <= text.length; i++) { while (k && text[i - 1] !== text[k]) k = border[k]; if (text[i - 1] === text[k]) k++; border[i] = k } return border }
// The stamp is pressed again and again, each time touching or overlapping the print before, up to n letters
const printed = (r, stamp, n) => {
  const overlaps = [0], border = bordersOf(stamp)
  for (let k = border[stamp.length]; k > 0; k = border[k]) overlaps.push(k)
  let text = stamp
  while (text.length + stamp.length <= n) text += stamp.slice(r.pick(overlaps))
  return text
}

export default {
  rank: 5016,
  title: 'Shortest stamp that prints a text',
  also: ['shortest quasiperiod', 'shortest cover of a string', 'quasiperiodicity', 'superprimitive string'],
  level: 'very hard',
  sections: ['dp-sequences'],
  parts: { strings: 'borders-and-periods', 'dp-sequences': 'first-tables' },
  tags: ['string matching', 'dynamic programming'],
  topics: [],
  about: 'A strip of paper was printed with one rubber stamp, pressed again and again with overlaps. Find the shortest stamp that can do it.',

  task: [
    'On a strip of paper stands `text`. All of it was printed with a single rubber stamp that has a word on it. The stamp was pressed onto the strip once or several times.',
    'Two prints may overlap, but only where their letters agree. No print stands over the left or the right end of the strip, and no letter is left empty.',
    'You do not know the stamp. Return how many letters the shortest stamp has that can print the whole `text`. A stamp with all of `text` on it always works.',
  ],
  call: {
    name: 'shortestStamp',
    takes: { text: { type: 'string', label: 'Text on the strip', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 500000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'tattatat' }, out: 3, why: 'The stamp is “tat”. Its prints begin at the letters 1, 4 and 6, counted from 1. The last two overlap in one t.' },
    { in: { text: 'onion' }, out: 5, why: 'A stamp “on” fits at both ends, but it can never print the i. So the stamp has the whole word on it.' },
    { in: { text: 'lalalal' }, out: 3, why: 'A stamp “la” leaves the last l empty, or it would stand over the end. “lal” does it with three prints.' },
  ],
  limits: [
    { is: '1 to 500,000 letters', so: 'So there can be 500,000 stamps to try. Even one walk along the strip for each of them is far too slow.' },
    { is: 'Small letters from a to z', so: 'With the same few letters over and over, a stamp fits at very many places.' },
  ],
  hints: [
    'The first print begins at the left end, and the last one stops at the right end. What does that say about the letters on the stamp?',
    'Suppose a short stamp and a longer one can both stand at the left end and at the right end. Can the short one print the word on the longer one’s rubber, or at least its two ends?',
    'Ask the question for every beginning of the text. How does the shortest stamp for the longest border of a beginning help with that beginning itself?',
  ],
  asks: {
    views: { strip: { type: 'row', label: 'strip', index: false }, stamp: { type: 'row', label: 'stamp', index: false } },
    *steps({ text }) {
      const draw = (say, strip, word, shift, tone = {}) => ({ say, strip: { cells: text, tone: strip }, stamp: { cells: word, shift, tone } })
      yield draw('This strip was printed with one stamp, pressed several times.', {}, [], 0)
      yield draw('Say the stamp is “tat”. The first print fills the first three letters.', { now: range(0, 3) }, 'tat', 0)
      yield draw('The second print may begin directly behind it.', { kept: range(0, 3), now: range(3, 6) }, 'tat', 3)
      yield draw('The third one overlaps the second in a t. Both prints have the same letter there, so that is allowed.', { kept: range(0, 5), pair: [5], now: [6, 7] }, 'tat', 5)
      yield draw('One step earlier is not allowed: t and a would fall on other letters.', { kept: range(0, 6), bad: range(4, 7) }, 'tat', 4, { bad: range(0, 3) })
      yield draw('Every letter is printed, and nothing stands over the ends. No shorter stamp can do that, so the answer is 3.', { good: range(0, 8) }, 'tat', 5)
    },
  },
  hidden: [
    { name: 'A single letter', in: { text: 'q' }, breaks: 'Looking only at pieces that are shorter than the text. Here there is none, and the stamp is the letter itself.' },
    { name: 'The ends have nothing in common', in: { text: 'melon' }, breaks: 'Returning 0 when no piece stands at both ends. Then the whole text is on the stamp.' },
    { name: 'Prints that only touch', in: { text: 'murmur' }, breaks: 'Asking for an overlap each time. The second print may begin directly behind the first.', catches: ['Asks for an overlap each time'] },
    { name: 'The last print would stand over the end', in: { text: 'abcabcab' }, breaks: 'Taking “abc”, whose third print has only room for two letters. “abcab” fits, with an overlap.', catches: ['Lets the last print run over the end', 'Takes the shortest piece at both ends', 'Never lets prints overlap'] },
    { name: 'A hole between two good ends', in: { text: 'ingesting' }, breaks: 'Being content with “ing” at the beginning and at the end. Nobody has printed the letters between.', catches: ['Takes the shortest piece at both ends', 'Lets the last print run over the end'] },
    { name: 'A hole, and then it goes on', in: { text: 'papapxpap' }, breaks: 'Forgetting a hole once the stamp fits again behind it. The x is never printed by “pap”.', catches: ['Takes the shortest piece at both ends'] },
    { name: 'Short fails, longer works', in: { text: 'aabaaabaa' }, breaks: 'Stopping at the first failure. “a” and “aa” cannot print the b, but “aabaa” can print it all.', catches: ['Takes the shortest piece at both ends'] },
    { name: 'The longest piece is not the shortest', in: { text: 'papapapap' }, breaks: 'Trying only the longest piece that stands at both ends. “papapap” works, and so does “pap”.', catches: ['Tries only the longest piece at both ends', 'Remembers only the first print', 'Lets the last print run over the end'] },
    { name: 'A stamp of 601 letters', size: 500000, make: (r, n) => { const x = r.word(Math.min(300, (n >> 3) + 1), 'ab'); return { text: printed(r, `${x}c${x}`, n) } }, breaks: 'Giving up after a few lengths. 600 shorter ones fail before the right one comes.', catches: ['Takes the shortest piece at both ends', 'Remembers only the first print'] },
    { name: 'Largest size, one letter only', size: 500000, make: (r, n) => ({ text: 'o'.repeat(n) }), want: () => 1, breaks: 'Walking through all pieces that stand at both ends, for every letter again. Here each length is such a piece.', catches: ['Tries only the longest piece at both ends'] },
    { name: 'Largest size, another letter at the end', size: 500000, make: 'worst', want: ({ text }) => text.length, breaks: 'Trying one length after the other. Each stamp prints nearly all of the strip, and only the last letter says no.', catches: ['try-every-length'] },
    { name: 'Largest size, two long prints', size: 500000, make: (r, n) => { const x = r.word(Math.max(1, n >> 3), 'abc'), y = r.word(Math.max(1, n >> 2), 'abc'); return { text: x + y + x + y + x } }, breaks: 'Trying one length after the other. The first stamp that works has 250,000 letters.', catches: ['try-every-length'] },
    { name: 'Largest size, one hole in the middle', size: 500000, make: (r, n) => ({ text: `${'a'.repeat(n >> 1)}b${'a'.repeat(n - (n >> 1) - 1)}` }), want: ({ text }) => text.length, breaks: 'One walk along the strip for every piece that stands at both ends. That is nearly 250,000 walks.', catches: ['try-every-length', 'Takes the shortest piece at both ends'] },
    { name: 'Largest size, by chance', size: 500000, make: (r, n) => ({ text: r.word(n, 'ab') }), breaks: 'Trying one length after the other. Hardly any piece stands at both ends, and for these few lengths alone it pays to look.', catches: ['try-every-length'] },
  ],
  // Mostly texts that were printed with a stamp, some of them with one letter changed
  random(r, n = r.int(1, 12)) {
    const abc = r.pick(['a', 'ab', 'ab', 'abc'])
    if (r.chance(0.2)) return { text: r.word(n, abc) }
    const x = r.word(r.int(1, Math.max(1, n >> 2)), abc), stamp = r.pick([x, x + r.pick(['a', 'b']) + x, x + x]).slice(0, n), text = [...printed(r, stamp, n)]
    if (r.chance(0.25)) text[r.int(0, text.length - 1)] = r.pick(['a', 'b'])
    return { text: text.join('') }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b` }),

  approaches: [
    {
      id: 'try-every-length',
      name: 'Try every length',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n lengths. For each one the stamp is held against up to n places, and comparing it with the strip takes up to n letters.',
      idea: [
        'The first print has to begin at the left end, otherwise the first letter stays empty. So the stamp is a beginning of the text, and only its length is open.',
        'Try the lengths 1, 2, 3 and so on. Move the stamp along the strip and press it wherever all its letters agree. Keep in mind how far the strip is printed without a hole.',
        'If the next place already lies behind a letter that is empty, this length is out. The first length that prints everything is the answer.',
      ],
      right: 'Pressing at every place that fits can only help, so a length that fails this way fails in every way. All lengths are tried from short to long, and the last one, the whole text, always works.',
      use: 'For texts of up to a few hundred letters, and to check a quicker way.',
      views: { strip: { type: 'row', label: 'strip', index: false }, stamp: { type: 'row', label: 'stamp', index: false } },
      *steps({ text }) {
        const n = text.length
        for (let size = 1; size <= n; size++) {
          const stamp = text.slice(0, size), prints = []
          let end = 0, hole = false
          for (let start = 0; start + size <= n; start++) {
            if (start > end) { hole = true; break }
            if (text.startsWith(stamp, start)) { prints.push([start, end]); end = start + size }
          }
          if (end < n) {
            yield { at: ['size', 'press', 'print', ...(hole ? ['hole'] : [])], say: `“${stamp}” prints ${letters(1, end)}. ${hole ? `Letter ${end + 1} stays empty` : `For the rest, ${letters(end + 1, n)}, it does not fit`}, so ${size === 1 ? 'one letter is' : `${size} letters are`} not enough.`, vars: { size }, strip: { cells: text, tone: { kept: range(0, end), bad: hole ? [end] : range(end, n) } }, stamp: { cells: stamp, shift: prints.at(-1)[0] } }
            continue
          }
          for (const [i, [start, before]] of prints.entries()) yield { at: [...(i ? [] : ['size']), 'press', 'print'], say: `${i ? 'Next' : size === n ? 'The whole text' : `“${stamp}”`}: a print on ${letters(start + 1, start + size)}.${i ? (before > start ? ` It overlaps the one before in ${letters(start + 1, before)}.` : ' It begins directly behind the one before.') : ''}`, vars: { size }, strip: { cells: text, tone: { kept: range(0, start), pair: range(start, before), now: range(Math.max(start, before), start + size) } }, stamp: { cells: stamp, shift: start } }
          yield { at: 'done', say: `All ${n === 1 ? 'is' : `${n} letters are`} printed. The shortest stamp has ${size === 1 ? '1 letter' : `${size} letters`}.`, vars: { size }, strip: { cells: text, tone: { good: range(0, n) } } }
          return size
        }
      },
      code: {
        python: `
def shortest_stamp(text):
    n = len(text)
    for size in range(1, n + 1):                         #@ size
        stamp, end = text[:size], 0                      #@ size
        for start in range(n - size + 1):                #@ press
            if start > end:                              #@ press
                break                                    #@ hole
            if text.startswith(stamp, start):            #@ press
                end = start + size                       #@ print
        if end == n:
            return size                                  #@ done
    return n
`,
        js: `
function shortestStamp(text) {
  const n = text.length;
  for (let size = 1; size <= n; size++) {                //@ size
    const stamp = text.slice(0, size);                   //@ size
    let end = 0;                                         //@ size
    for (let start = 0; start + size <= n; start++) {    //@ press
      if (start > end) break;                            //@ press hole
      if (text.startsWith(stamp, start)) {               //@ press
        end = start + size;                              //@ print
      }
    }
    if (end === n) return size;                          //@ done
  }
  return n;
}
`,
        java: `
class Solution {
  static int shortestStamp(String text) {
    int n = text.length();
    for (int size = 1; size <= n; size++) {              //@ size
      String stamp = text.substring(0, size);            //@ size
      int end = 0;                                       //@ size
      for (int start = 0; start + size <= n; start++) {  //@ press
        if (start > end) break;                          //@ press hole
        if (text.startsWith(stamp, start)) {             //@ press
          end = start + size;                            //@ print
        }
      }
      if (end == n) return size;                         //@ done
    }
    return n;
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int shortestStamp(const string& text) {
  int n = text.size();
  for (int size = 1; size <= n; size++) {                //@ size
    string stamp = text.substr(0, size);                 //@ size
    int end = 0;                                         //@ size
    for (int start = 0; start + size <= n; start++) {    //@ press
      if (start > end) break;                            //@ press hole
      if (text.compare(start, size, stamp) == 0) {       //@ press
        end = start + size;                              //@ print
      }
    }
    if (end == n) return size;                           //@ done
  }
  return n;
}
`,
      },
    },
    {
      id: 'strike-out-places',
      name: 'Strike out places and watch the widest gap',
      time: 'O(n)', space: 'O(n)',
      cost: 'The borders take about 2n steps. After that each place is put into one list and struck out at most once. All lists together hold n numbers.',
      idea: [
        'The stamp stands at the left end and at the right end, so it is a border of the text or the whole text. Following the table of longest borders from the end gives all these lengths. No others need a look.',
        'Mark the letters at which a print can end. A short stamp can end at every letter where a longer one can, because the short one is the end of the longer one. So from one length to the next, places only go away.',
        'The stamp prints everything if no two neighbouring ends are further apart than it is long. Keep the ends in a chain in which each knows its neighbours. Striking one out joins two gaps, and the widest gap is a number that only grows.',
      ],
      right: 'Between two ends that lie d letters apart, the second print has to cover d letters. It can do so exactly if the stamp has at least d of them. The left end of the strip counts as an end as well, and the last letter is always one. So a length works if and only if the widest gap is not larger. The lengths are tried from short to long, so the first that works is the shortest.',
      use: 'When you need the places of the prints too, or want to ask the same for every border of the text.',
      views: { strip: { type: 'row', label: 'strip, green where a print can end', index: false }, longest: { type: 'row', label: 'longest length that can end there', index: false }, sizes: { type: 'row', label: 'lengths to try', index: false } },
      *steps({ text }) {
        const n = text.length, border = bordersOf(text), sizes = []
        for (let k = n; k > 0; k = border[k]) sizes.unshift(k)
        const fits = Array(n + 1).fill(0)
        for (const k of sizes) fits[k] = k
        yield { at: 'borders', say: sizes.length === 1 ? `No shorter piece stands at both ends. Only the length ${n} is left to try.` : `A stamp stands at both ends of the strip. That leaves the lengths ${listed(sizes)}.`, vars: {}, strip: { cells: text }, longest: { cells: [] }, sizes: { cells: sizes, tone: { now: range(0, sizes.length) } } }
        for (let i = 1; i <= n; i++) if (!fits[i]) fits[i] = fits[border[i]]
        yield { at: 'fits', say: 'Write under each letter the longest of these lengths that can end there, and 0 if none can.', vars: {}, strip: { cells: text }, longest: { cells: fits.slice(1) }, sizes: { cells: sizes } }
        for (const [c, size] of sizes.entries()) {
          const on = range(1, n + 1).filter((i) => fits[i] >= size), all = [0, ...on], gone = c ? range(1, n + 1).filter((i) => fits[i] < size && fits[i] >= sizes[c - 1]) : range(1, n + 1).filter((i) => !fits[i])
          let gap = 0, from = 0
          for (let q = 1; q < all.length; q++) if (all[q] - all[q - 1] > gap) { gap = all[q] - all[q - 1]; from = all[q - 1] }
          const ok = gap <= size, off = range(1, n + 1).filter((i) => fits[i] < size).map((i) => i - 1)
          yield { at: [...(gone.length ? ['strike'] : []), 'try', ...(ok ? ['done'] : [])], say: `Length ${size}: ${gone.length ? `strike out ${gone.length === 1 ? `letter ${gone[0]}` : `${gone.length} places`}. ` : ''}The widest gap is ${gap}, ${letters(from + 1, from + gap)}. ${ok ? `${gap === size ? 'That is just enough' : 'The stamp is longer'}, so it prints everything.` : 'The stamp is too short for it.'}`, vars: { size, gap }, strip: { cells: text, tone: { good: on.map((i) => i - 1), ...(ok ? {} : { bad: range(from, from + gap - 1) }) }, span: { gap: [from, from + gap - 1] } }, longest: { cells: fits.slice(1), tone: { gone: off } }, sizes: { cells: sizes, tone: { gone: range(0, c), [ok ? 'good' : 'now']: [c] } } }
          if (ok) return size
        }
      },
      code: {
        python: `
def longest_borders(text):
    border, k = [0] * (len(text) + 1), 0
    for i in range(2, len(text) + 1):
        while k > 0 and text[i - 1] != text[k]:
            k = border[k]
        if text[i - 1] == text[k]:
            k += 1
        border[i] = k
    return border

def shortest_stamp(text):
    n, border, sizes = len(text), longest_borders(text), []   #@ borders
    k = n                                                #@ borders
    while k > 0:                                         #@ borders
        sizes.append(k)                                  #@ borders
        k = border[k]                                    #@ borders
    fits, places = [0] * (n + 1), [[] for _ in range(n + 1)]  #@ fits
    for size in sizes:                                   #@ fits
        fits[size] = size                                #@ fits
    for i in range(1, n + 1):                            #@ fits
        if fits[i] == 0:                                 #@ fits
            fits[i] = fits[border[i]]                    #@ fits
        places[fits[i]].append(i)                        #@ fits
    before, after = list(range(-1, n)), list(range(1, n + 2))
    gap, struck = 1, 0
    for size in reversed(sizes):                         #@ try
        for i in places[struck]:                         #@ strike
            a, b = before[i], after[i]                   #@ strike
            after[a], before[b] = b, a                   #@ strike
            gap = max(gap, b - a)                        #@ strike
        if gap <= size:                                  #@ try
            return size                                  #@ done
        struck = size
    return n
`,
        js: `
function longestBorders(text) {
  const border = new Array(text.length + 1).fill(0);
  let k = 0;
  for (let i = 2; i <= text.length; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (text[i - 1] === text[k]) k++;
    border[i] = k;
  }
  return border;
}

function shortestStamp(text) {
  const n = text.length, border = longestBorders(text), sizes = [];        //@ borders
  for (let k = n; k > 0; k = border[k]) sizes.push(k);   //@ borders
  const fits = new Array(n + 1).fill(0), places = fits.map(() => []);      //@ fits
  for (const size of sizes) fits[size] = size;           //@ fits
  for (let i = 1; i <= n; i++) {                         //@ fits
    if (fits[i] === 0) fits[i] = fits[border[i]];        //@ fits
    places[fits[i]].push(i);                             //@ fits
  }
  const before = fits.map((_, i) => i - 1), after = fits.map((_, i) => i + 1);
  let gap = 1, struck = 0;
  for (const size of sizes.reverse()) {                  //@ try
    for (const i of places[struck]) {                    //@ strike
      const a = before[i], b = after[i];                 //@ strike
      after[a] = b;                                      //@ strike
      before[b] = a;                                     //@ strike
      gap = Math.max(gap, b - a);                        //@ strike
    }
    if (gap <= size) return size;                        //@ try done
    struck = size;
  }
  return n;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestBorders(String text) {
    int[] border = new int[text.length() + 1];
    int k = 0;
    for (int i = 2; i <= text.length(); i++) {
      while (k > 0 && text.charAt(i - 1) != text.charAt(k)) k = border[k];
      if (text.charAt(i - 1) == text.charAt(k)) k++;
      border[i] = k;
    }
    return border;
  }

  static int shortestStamp(String text) {
    int n = text.length();                               //@ borders
    int[] border = longestBorders(text);                 //@ borders
    List<Integer> sizes = new ArrayList<>();             //@ borders
    for (int k = n; k > 0; k = border[k]) sizes.add(k);  //@ borders
    int[] fits = new int[n + 1], before = new int[n + 2], after = new int[n + 2];
    List<List<Integer>> places = new ArrayList<>();      //@ fits
    for (int size : sizes) fits[size] = size;            //@ fits
    for (int i = 0; i <= n; i++) {                       //@ fits
      places.add(new ArrayList<>(0));                    //@ fits
      if (fits[i] == 0) fits[i] = fits[border[i]];       //@ fits
      if (i > 0) places.get(fits[i]).add(i);             //@ fits
      before[i] = i - 1;
      after[i] = i + 1;
    }
    Collections.reverse(sizes);
    int gap = 1, struck = 0;
    for (int size : sizes) {                             //@ try
      for (int i : places.get(struck)) {                 //@ strike
        int a = before[i], b = after[i];                 //@ strike
        after[a] = b;                                    //@ strike
        before[b] = a;                                   //@ strike
        gap = Math.max(gap, b - a);                      //@ strike
      }
      if (gap <= size) return size;                      //@ try done
      struck = size;
    }
    return n;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> longestBorders(const string& text) {
  vector<int> border(text.size() + 1, 0);
  int k = 0;
  for (size_t i = 2; i <= text.size(); i++) {
    while (k > 0 && text[i - 1] != text[k]) k = border[k];
    if (text[i - 1] == text[k]) k++;
    border[i] = k;
  }
  return border;
}

int shortestStamp(const string& text) {
  int n = text.size();                                   //@ borders
  vector<int> border = longestBorders(text), sizes;      //@ borders
  for (int k = n; k > 0; k = border[k]) sizes.push_back(k);   //@ borders
  vector<int> fits(n + 1, 0), before(n + 2), after(n + 2);
  vector<vector<int>> places(n + 1);                     //@ fits
  for (int size : sizes) fits[size] = size;              //@ fits
  for (int i = 1; i <= n; i++) {                         //@ fits
    if (fits[i] == 0) fits[i] = fits[border[i]];         //@ fits
    places[fits[i]].push_back(i);                        //@ fits
  }
  for (int i = 0; i <= n; i++) {
    before[i] = i - 1;
    after[i] = i + 1;
  }
  reverse(sizes.begin(), sizes.end());
  int gap = 1, struck = 0;
  for (int size : sizes) {                               //@ try
    for (int i : places[struck]) {                       //@ strike
      int a = before[i], b = after[i];                   //@ strike
      after[a] = b;                                      //@ strike
      before[b] = a;                                     //@ strike
      gap = max(gap, b - a);                             //@ strike
    }
    if (gap <= size) return size;                        //@ try done
    struck = size;
  }
  return n;
}
`,
      },
    },
    {
      id: 'ask-the-longest-border',
      name: 'Ask the longest border',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk along the text. The border grows by at most one per letter, so it can be made shorter at most n times in total. Three tables of n numbers are kept.',
      idea: [
        'Ask for the shortest stamp of every beginning of the text, from short to long. A beginning can always be printed with itself. Is there anything shorter?',
        'A shorter stamp stands at both ends, so it also stands at both ends of the longest border and prints that border as well. Of all stamps, then, only one has a chance: the shortest stamp of the longest border, and that is known already.',
        'It stands at the right end. Does it meet what it has printed before? Remember for every stamp up to where it has printed the strip so far. If this lies close enough to the last print, the stamp goes on, otherwise the beginning needs itself.',
      ],
      right: 'Let B be the longest border of a beginning. Any stamp shorter than the beginning is a border of it, so it is B or a border of B. Its prints that end inside B, and the one at the end of B, cover B without a hole. So it prints B, and the shortest stamp for B is not longer. For the same reason that one prints the longer stamp, and with it the whole beginning. Hence it is the only one to check. It works exactly if the strip can be printed with it, without a hole, up to the letter before the new print or further.',
      use: 'For one text, and always when the answer is wanted for every beginning, because the table holds them all.',
      views: { strip: { type: 'row', label: 'strip', index: false }, stamp: { type: 'row', label: 'stamp of the longest border', index: false }, shortest: { type: 'row', label: 'shortest stamp for each beginning', index: false } },
      *steps({ text }) {
        const n = text.length, border = bordersOf(text), shortest = [0], printedTo = Array(n + 1).fill(0)
        for (let i = 1; i <= n; i++) {
          const k = border[i], size = shortest[k], start = i - size, to = printedTo[size], ok = k > 0 && to >= start, rest = range(i, n)
          shortest[i] = ok ? size : i
          printedTo[shortest[i]] = i
          const table = { cells: shortest.slice(1), tone: { now: [i - 1], ...(k ? { pair: [k - 1] } : {}) } }
          if (!k) {
            yield { at: ['border', 'ask', 'new', 'keep'], say: i === 1 ? `The first letter alone: only a stamp “${text[0]}” prints it.` : `“${text.slice(0, i)}” has no border. Only a stamp with all ${i} letters prints it.`, vars: { i, k }, strip: { cells: text, tone: { now: range(0, i), gone: rest } }, stamp: { cells: [] }, shortest: table }
            continue
          }
          const word = text.slice(0, size), same = k === size ? `The longest border is “${word}”. As a stamp` : `The longest border is “${text.slice(0, k)}”, its stamp “${word}”. So far`
          const then = ok ? (to > start ? `The new print overlaps ${letters(start + 1, to)}. It goes on.` : 'The new print begins right behind. It goes on.') : `${letters(to + 1, start)[0].toUpperCase()}${letters(to + 1, start).slice(1)} would stay empty. So all ${i} letters.`
          yield { at: ['border', 'ask', ...(ok ? [] : ['new']), 'keep'], say: `${same} it has printed up to letter ${to}. ${then}`, vars: { i, k }, strip: { cells: text, tone: { kept: range(0, Math.min(to, start)), ...(ok ? { pair: range(start, to), good: range(to, i) } : { bad: range(to, start), now: range(start, i) }), gone: rest } }, stamp: { cells: word, shift: start, tone: { [ok ? 'good' : 'bad']: range(0, size) } }, shortest: table }
        }
        yield { at: 'end', say: `The last number belongs to the whole text: ${shortest[n] === 1 ? '1 letter' : `${shortest[n]} letters`}.`, vars: {}, strip: { cells: text, tone: { good: range(0, n) } }, shortest: { cells: shortest.slice(1), tone: { good: [n - 1] } } }
        return shortest[n]
      },
      code: {
        python: `
def shortest_stamp(text):
    n, k = len(text), 0
    border, shortest, printed_to = [0] * (n + 1), [0] * (n + 1), [0] * (n + 1)
    for i in range(1, n + 1):                            #@ border
        while k > 0 and text[i - 1] != text[k]:          #@ border
            k = border[k]
        if i > 1 and text[i - 1] == text[k]:             #@ border
            k += 1
        border[i] = k                                    #@ border
        size = shortest[k]                               #@ ask
        if k == 0 or printed_to[size] < i - size:        #@ ask
            size = i                                     #@ new
        shortest[i] = size                               #@ keep
        printed_to[size] = i                             #@ keep
    return shortest[n]                                   #@ end
`,
        js: `
function shortestStamp(text) {
  const n = text.length;
  const border = new Array(n + 1).fill(0), shortest = [...border], printedTo = [...border];
  let k = 0;
  for (let i = 1; i <= n; i++) {                         //@ border
    while (k > 0 && text[i - 1] !== text[k]) {           //@ border
      k = border[k];
    }
    if (i > 1 && text[i - 1] === text[k]) k++;           //@ border
    border[i] = k;                                       //@ border
    let size = shortest[k];                              //@ ask
    if (k === 0 || printedTo[size] < i - size) {         //@ ask
      size = i;                                          //@ new
    }
    shortest[i] = size;                                  //@ keep
    printedTo[size] = i;                                 //@ keep
  }
  return shortest[n];                                    //@ end
}
`,
        java: `
class Solution {
  static int shortestStamp(String text) {
    int n = text.length(), k = 0;
    int[] border = new int[n + 1], shortest = new int[n + 1], printedTo = new int[n + 1];
    for (int i = 1; i <= n; i++) {                       //@ border
      while (k > 0 && text.charAt(i - 1) != text.charAt(k)) {   //@ border
        k = border[k];
      }
      if (i > 1 && text.charAt(i - 1) == text.charAt(k)) k++;   //@ border
      border[i] = k;                                     //@ border
      int size = shortest[k];                            //@ ask
      if (k == 0 || printedTo[size] < i - size) {        //@ ask
        size = i;                                        //@ new
      }
      shortest[i] = size;                                //@ keep
      printedTo[size] = i;                               //@ keep
    }
    return shortest[n];                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int shortestStamp(const string& text) {
  int n = text.size(), k = 0;
  vector<int> border(n + 1, 0), shortest(n + 1, 0), printedTo(n + 1, 0);
  for (int i = 1; i <= n; i++) {                         //@ border
    while (k > 0 && text[i - 1] != text[k]) {            //@ border
      k = border[k];
    }
    if (i > 1 && text[i - 1] == text[k]) k++;            //@ border
    border[i] = k;                                       //@ border
    int size = shortest[k];                              //@ ask
    if (k == 0 || printedTo[size] < i - size) {          //@ ask
      size = i;                                          //@ new
    }
    shortest[i] = size;                                  //@ keep
    printedTo[size] = i;                                 //@ keep
  }
  return shortest[n];                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the shortest piece at both ends',
      js: `
function shortestStamp(text) {
  const border = [0, 0];
  let k = 0;
  for (let i = 2; i <= text.length; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (text[i - 1] === text[k]) k++;
    border[i] = k;
  }
  let size = text.length;
  while (border[size] > 0) size = border[size];
  return size;
}
`,
    },
    {
      name: 'Lets the last print run over the end',
      js: `
function shortestStamp(text) {
  const border = [0, 0];
  let k = 0;
  for (let i = 2; i <= text.length; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (text[i - 1] === text[k]) k++;
    border[i] = k;
  }
  return text.length - border[text.length];
}
`,
    },
    {
      name: 'Never lets prints overlap',
      js: `
function shortestStamp(text) {
  const border = [0, 0];
  let k = 0;
  for (let i = 2; i <= text.length; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (text[i - 1] === text[k]) k++;
    border[i] = k;
  }
  const size = text.length - border[text.length];
  return text.length % size === 0 ? size : text.length;
}
`,
    },
    {
      name: 'Asks for an overlap each time',
      js: `
function shortestStamp(text) {
  const n = text.length, border = [0], shortest = [0], printedTo = new Array(n + 1).fill(0);
  let k = 0;
  for (let i = 1; i <= n; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (i > 1 && text[i - 1] === text[k]) k++;
    border[i] = k;
    let size = shortest[k];
    if (k === 0 || printedTo[size] <= i - size) size = i;
    shortest[i] = size;
    printedTo[size] = i;
  }
  return shortest[n];
}
`,
    },
    {
      name: 'Tries only the longest piece at both ends',
      js: `
function shortestStamp(text) {
  const n = text.length, border = [0, 0];
  let k = 0;
  for (let i = 2; i <= n; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (text[i - 1] === text[k]) k++;
    border[i] = k;
  }
  const size = border[n], stamp = text.slice(0, size);
  let end = 0;
  for (let start = 0; start <= end && start + size <= n; start++) {
    if (text.startsWith(stamp, start)) end = start + size;
  }
  return size > 0 && end === n ? size : n;
}
`,
    },
    {
      name: 'Remembers only the first print',
      js: `
function shortestStamp(text) {
  const n = text.length, border = [0], shortest = [0];
  let k = 0;
  for (let i = 1; i <= n; i++) {
    while (k > 0 && text[i - 1] !== text[k]) k = border[k];
    if (i > 1 && text[i - 1] === text[k]) k++;
    border[i] = k;
    const size = shortest[k];
    shortest[i] = k > 0 && size >= i - size ? size : i;
  }
  return shortest[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Both ends fit, and nobody looks between', text: 'That the stamp stands at the beginning and at the end is needed, but it is not enough. In “onion” a stamp “on” does both and leaves the i empty.', wrong: 'Takes the shortest piece at both ends', shows: { text: 'onion' } },
    { title: 'Mixing it up with the period', text: 'The text “lalalal” repeats every 2 letters, but the last print of “la” would stand over the end. Prints have to lie on the strip with all their letters.', wrong: 'Lets the last print run over the end', shows: { text: 'lalalal' } },
    { title: 'One letter off in the comparison', text: 'A print may begin directly behind the one before it. With `<=` in place of `<` the stamp has to overlap each time, and “murmur” needs all 6 letters.', wrong: 'Asks for an overlap each time', shows: { text: 'murmur' } },
    { title: 'Not writing down the last place', text: 'The new print must reach the last one, not the first one. So the place up to which a stamp has printed has to be written again after every print.', wrong: 'Remembers only the first print', shows: { text: 'tattatat' } },
    { title: 'Being content with the longest border', text: 'If the longest border prints the text, a shorter one may do it as well. In “lalalal” that is “lalal” with 5 letters against “lal” with 3.', wrong: 'Tries only the longest piece at both ends', shows: { text: 'lalalal' } },
  ],
  questions: [
    { q: 'Can two different words of the same shortest length print the text?', a: 'No. The first print begins at the left end, so the word on the stamp is the beginning of the text. Once the length is known, the word is known too.' },
    { q: 'Why may a stamp be replaced by one that prints the stamp?', a: 'Press the small one so that it prints the large one, and do that at each place where the large one stood. All letters are printed again, and nothing stands over the ends.' },
    { q: 'How do I find the places of the prints?', a: 'Walk along the text with a search for the stamp and press it at each place where it fits. Or go backwards through the table: every beginning whose shortest stamp is the wanted one ends with a print.' },
    { q: 'What if prints were allowed to stand over both ends?', a: 'Then the stamp no longer has to be a beginning of the text, and this table is of no use. That question is harder, and it needs all places of each piece inside the text.' },
  ],
  related: ['is-the-text-one-piece-repeated', 'longest-border-of-every-beginning', 'smallest-period-of-every-beginning', 'how-often-does-every-beginning-occur', 'join-words-with-the-largest-overlap'],
}
