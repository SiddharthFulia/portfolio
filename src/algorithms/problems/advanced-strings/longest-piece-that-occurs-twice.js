const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const letters = (n) => (n === 1 ? '1 letter' : `${n} letters`)
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const common = (text, a, b) => { let k = 0; while (Math.max(a, b) + k < text.length && text[a + k] === text[b + k]) k++; return k }
// The first two places of a piece as bands over the text
const bands = ([a, b], size) => (size ? { once: [a, a + size - 1], again: [b, b + size - 1] } : {})
const sortedEndings = (text) => range(0, text.length).sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1))

// Small fingerprints for the drawing, with a prime under which different pieces of this text never meet
function smallPrint(text) {
  const of = (piece, prime) => [...piece].reduce((v, x) => (v * 31 + x.charCodeAt(0) - 96) % prime, 0), n = text.length
  for (const prime of [997, 991, 983, 977, 971, 967, 953, 947, 941, 937, 929, 919]) {
    if (range(1, n + 1).every((size) => { const all = new Set(range(0, n - size + 1).map((i) => text.slice(i, i + size))); return new Set([...all].map((x) => of(x, prime))).size === all.size })) return (piece) => of(piece, prime)
  }
  return (piece) => of(piece, 997)
}

export default {
  rank: 589,
  title: 'Longest piece that occurs twice',
  known: ['suffix array', 'rolling hash'],
  also: ['longest repeated substring', 'longest duplicate substring', 'longest repeating substring'],
  level: 'hard',
  sections: ['binary-search'],
  tags: ['suffix array', 'rolling hash', 'binary search', 'hash set'],
  topics: ['searching', 'hash-tables'],
  about: 'Find the longest run of letters that a text contains at two places or more. The places may overlap.',

  task: [
    'A starling repeats itself. Somebody has written down its song, one letter for each sound, and wants to know the longest phrase that the bird has sung more than once.',
    'You get the song as a `text`. Return the longest piece, a run of neighbouring letters, that begins at two different places of the text or more. The two may overlap. If several pieces are equally long, return the one whose first place is furthest to the left. If no letter occurs twice, return an empty text.',
  ],
  call: {
    name: 'longestRepeat',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'string',
  },
  examples: [
    { in: { text: 'nonsense' }, out: 'nse', why: '“nse” begins at place 2 and at place 5. No piece of four letters comes twice.' },
    { in: { text: 'lulululu' }, out: 'lululu', why: '“lululu” begins at place 0 and at place 2. The two share four letters, and that is allowed.' },
    { in: { text: 'sees' }, out: 's', why: 'Both s and e come twice, and no longer piece does. The first s stands further to the left.' },
    { in: { text: 'swift' }, out: '', why: 'All letters are different.' },
  ],
  limits: [
    { is: '1 to 50,000 letters from a to z', so: 'There are over a billion pairs of places. Even a single step for each pair is too much.' },
  ],
  hints: [
    'Suppose “nse” comes twice. What do you know about “ns” without looking? How many lengths do you have to try then?',
    'Two places of a piece are two endings of the text that begin with this piece. Where would you find them if all endings stood in a dictionary?',
    'Take two lines of this dictionary that are far apart and begin alike. How do the lines between them begin?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'the song' } },
    *steps({ text }) {
      const both = [2, 3, 4, 5, 6, 7]
      yield { say: 'A song, one letter for each sound. Which phrase was sung more than once?', text: { cells: text } }
      yield { say: '“ns” begins at place 2 and at place 5, so it was sung twice. But there may be something longer.', text: { cells: text, tone: { pair: [2, 3, 5, 6] }, span: bands([2, 5], 2) } }
      yield { say: '“nse” begins at the same two places: three letters.', text: { cells: text, tone: { good: both }, span: bands([2, 5], 3) } }
      yield { say: '“nsen” is longer, but it stands at one place only. That does not count.', text: { cells: text, tone: { bad: [2, 3, 4, 5] }, span: { once: [2, 5] } } }
      yield { say: 'Nothing longer comes twice. Return the piece itself, “nse”.', text: { cells: text, tone: { good: both }, span: bands([2, 5], 3) } }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Two equal letters', in: { text: 'oo' }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Two pairs side by side', in: { text: 'ccbb' }, breaks: 'Code that returns the first in the dictionary of several equally long pieces.', catches: ['Of equally long pieces returns the first in the dictionary'] },
    { name: 'All letters equal', in: { text: 'aaaaaaaa' }, breaks: 'Code that does not let the two places overlap.', catches: ['Does not let the two places overlap', 'Returns the piece that comes most often'] },
    { name: 'Overlap of a single letter', in: { text: 'entente' }, breaks: 'Code that returns the piece that comes most often.', catches: ['Does not let the two places overlap', 'Returns the piece that comes most often'] },
    { name: 'Two equally long, last in the dictionary', in: { text: 'zooxarkarzo' }, breaks: 'Code that returns the first in the dictionary of several equally long pieces, or that returns the piece that comes most often.', catches: ['Of equally long pieces returns the first in the dictionary', 'Returns the piece that comes most often'] },
    { name: 'The longest one stands far back', in: { text: 'papapictureframepicture' }, breaks: 'Code that looks only for the beginning of the text further on.', catches: ['Looks only for the beginning of the text further on', 'Returns the piece that comes most often'] },
    { name: 'The first of three places counts', in: { text: 'hotdothotxotdots' }, breaks: 'Code that looks only for the beginning of the text further on, or that returns the piece that comes most often.', catches: ['Looks only for the beginning of the text further on', 'Returns the piece that comes most often'] },
    { name: 'A short piece comes most often', in: { text: 'abcadabcaeafag' }, breaks: 'Code that returns the piece that comes most often.', catches: ['Returns the piece that comes most often'] },
    { name: 'Two pairs that cross', in: { text: 'cbdcd' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Walk on from every pair of places” runs out of time here.', catches: ['every-pair-of-places', 'Looks only for the beginning of the text further on', 'Returns the piece that comes most often'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk on from every pair of places” runs out of time here.', catches: ['every-pair-of-places', 'Returns the piece that comes most often'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n < 20) return { text: r.word(n, r.pick(['ab', 'aabc', 'abcd', 'eilns'])) }
    const text = r.word(n, 'abcdefgh'), size = r.int(n >> 6, n >> 4), a = r.int(0, (n >> 1) - size), b = r.int(n >> 1, n - size)
    return { text: text.slice(0, b) + text.slice(a, a + size) + text.slice(b + size) }
  },
  worst: (n) => ({ text: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'every-pair-of-places',
      name: 'Walk on from every pair of places',
      time: 'O(n³)', space: 'O(1)',
      cost: 'There are about n² / 2 pairs of places, and from each pair the walk can go on for up to n letters. The answer itself is not counted as space.',
      idea: 'Lay the text over itself: one finger on place i, one on a later place j. As long as both letters are equal, move both fingers on and count. Do that for all pairs and keep the longest walk.',
      right: 'If a piece begins at two places, this pair is among those that are tried, and the walk covers the whole piece. No walk claims too much, since it stops at the first difference. A new piece replaces the old one only if it is longer. The places i come from left to right, so of equally long ones the leftmost stays.',
      use: 'For short texts, or when nearly all walks end at the first letter.',
      views: { text: { type: 'row', label: 'text' }, under: { type: 'row', label: 'the text again, from place j on', index: false } },
      *steps({ text }) {
        const n = text.length
        let best = 0, start = 0
        yield { at: 'begin', say: 'Wanted is the longest piece that begins at two places. Lay the text under itself and count equal letters.', vars: { best }, text: { cells: text }, under: { cells: [] } }
        for (let i = 0; i < n; i++) {
          const sizes = range(i + 1, n).map((j) => common(text, i, j)), most = Math.max(0, ...sizes), j = i + 1 + sizes.indexOf(most), more = most > best
          if (!most) {
            yield { at: i === n - 1 ? 'later' : 'walk', say: i === n - 1 ? `Behind place ${i} there is no later place left.` : `Place ${i}: no ${text[i]} comes later, so every walk from here ends at once.`, vars: { i, best }, text: { cells: text, at: { i }, tone: { bad: [i] } }, under: { cells: [], tone: {} } }
            continue
          }
          if (more) { best = most; start = i }
          const end = j + most < n ? `then ${text[i + most]} and ${text[j + most]} differ` : 'then the text is over'
          yield { at: more ? ['walk', 'keep'] : 'walk', say: `Place ${i}: ${n - 1 - i === 1 ? 'the only later place is' : 'the longest walk is with the later place'} ${j}. ${letters(most)} ${most === 1 ? 'agrees' : 'agree'}, ${end}. ${more ? `So ${quote(text.slice(i, i + most))} is the longest so far.` : `Not longer than ${best}.`}`, vars: { i, j, best }, text: { cells: text, at: { i, j }, tone: { [more ? 'good' : 'pair']: range(i, i + most), bad: j + most < n ? [i + most] : [] } }, under: { cells: text.slice(j), shift: i, tone: { [more ? 'good' : 'pair']: range(0, most), bad: j + most < n ? [most] : [] } } }
        }
        const piece = text.slice(start, start + best), places = best ? range(0, n).filter((i) => text.startsWith(piece, i)) : []
        yield { at: 'end', say: best ? `All pairs are tried. ${quote(piece)} begins at ${listed(places)}, and nothing longer comes twice.` : 'All pairs are tried, and no letter comes twice. The answer is an empty text.', vars: { best }, text: { cells: text, at: {}, span: bands(places, best), tone: { good: places.flatMap((i) => range(i, i + best)) } }, under: { cells: [] } }
        return piece
      },
      code: {
        python: `
def longest_repeat(text):
    n = len(text)
    best = start = 0                                      #@ begin
    for i in range(n):
        for j in range(i + 1, n):               #@ later
            size = 0
            while j + size < n and text[i + size] == text[j + size]:   #@ walk
                size += 1
            if size > best:
                best, start = size, i                     #@ keep
    return text[start:start + best]                       #@ end
`,
        js: `
function longestRepeat(text) {
  const n = text.length;
  let best = 0, start = 0;                                //@ begin
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {           //@ later
      let size = 0;
      while (j + size < n && text[i + size] === text[j + size]) {   //@ walk
        size++;
      }
      if (size > best) {
        best = size;                                      //@ keep
        start = i;
      }
    }
  }
  return text.slice(start, start + best);                 //@ end
}
`,
        java: `
class Solution {
  static String longestRepeat(String text) {
    int n = text.length();
    int best = 0, start = 0;                              //@ begin
    for (int i = 0; i < n; i++) {
      for (int j = i + 1; j < n; j++) {         //@ later
        int size = 0;
        while (j + size < n && text.charAt(i + size) == text.charAt(j + size)) {   //@ walk
          size++;
        }
        if (size > best) {
          best = size;                                    //@ keep
          start = i;
        }
      }
    }
    return text.substring(start, start + best);           //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

string longestRepeat(const string& text) {
  int n = text.size();
  int best = 0, start = 0;                                //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {           //@ later
      int size = 0;
      while (j + size < n && text[i + size] == text[j + size]) {   //@ walk
        size++;
      }
      if (size > best) {
        best = size;                                      //@ keep
        start = i;
      }
    }
  }
  return text.substr(start, best);                        //@ end
}
`,
      },
    },
    {
      id: 'halve-the-length',
      name: 'Halve the length, fingerprints in a map',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Halving needs about log n lengths. For each one a window slides over the text once, and every fingerprint takes a fixed number of steps, however long the window is.',
      idea: [
        'If a piece of 5 letters comes twice, so does one of 4: leave out its last letter. So the lengths up to the best one all work, and behind it none does. Such a border is found by halving: try a length in the middle, then keep the upper or the lower part.',
        'To try one length, slide a window of this size over the text. Comparing all windows letter by letter would be slow, so each one gets a fingerprint: its letters read as digits of a number in base 31, of which only the remainder by a large prime is kept.',
        'When the window moves on, one letter leaves and one comes in, and the fingerprint is mended in a few steps. A map from fingerprints to places says at once whether the same one was there before. The drawing uses a small prime, so that the numbers stay short.',
      ],
      right: 'The border exists because each longer repeat holds a shorter one, so halving never cuts off the best length. Equal windows always have equal fingerprints, so no repeat is missed. Different windows could get the same one by chance. With a prime of 15 digits and a billion pairs of windows the chance is about one in 80,000 for each length. If that is too much, compare the letters of the two places once more.',
      use: 'When the sorting of endings is too much to write. The trick with the length also helps for pieces that must not overlap or that several texts share.',
      views: { lengths: { type: 'row', label: 'does a piece of this length come twice?', index: false }, windows: { type: 'grid', label: 'windows of this length, their fingerprints' } },
      *steps({ text }) {
        const n = text.length, print = smallPrint(text)
        let low = 0, high = n - 1, start = 0
        const width = Math.max(1, ...(() => { const out = []; let a = 0, b = n - 1; while (a < b) { const m = Math.ceil((a + b) / 2); out.push(n - m + 1); if (range(0, n).some((i) => i + m <= n && text.indexOf(text.slice(i, i + m), i + 1) >= 0)) a = m; else b = m - 1 } return out })())
        const row = (now) => ({ cells: n > 1 ? range(1, n) : [0], tone: n > 1 ? { good: range(0, n - 1).filter((c) => c + 1 <= low && c + 1 !== now), bad: range(0, n - 1).filter((c) => c + 1 > high && c + 1 !== now), ...(now ? { now: [now - 1] } : {}) } : {} })
        const empty = () => ({ rows: [Array(width).fill(''), Array(width).fill('')] })
        yield { at: 'begin', say: `Wanted is the greatest length that comes twice. ${n > 1 ? `It lies between 0 and ${high}, since two places cannot both hold all ${n} letters.` : 'With one letter nothing can come twice.'}`, vars: { low, high }, lengths: row(), windows: empty() }
        while (low < high) {
          const middle = Math.ceil((low + high) / 2), all = range(0, n - middle + 1).map((i) => text.slice(i, i + middle)), first = all.findIndex((x, i) => all.indexOf(x, i + 1) > 0), pad = (list) => [...list, ...Array(width - list.length).fill('')]
          const rows = [pad(all), pad(all.map(print))], hits = first < 0 ? [] : range(0, all.length).filter((i) => all[i] === all[first])
          const others = range(0, all.length).filter((i) => !hits.includes(i) && all.some((x, q) => q !== i && x === all[i])), tone = { good: hits.flatMap((i) => [[0, i], [1, i]]), pair: others.flatMap((i) => [[0, i], [1, i]]) }
          yield { at: ['middle', 'slide'], say: `Try length ${middle}. ${first < 0 ? `The ${all.length} windows have ${all.length} different fingerprints, so none comes twice.` : `The windows from ${listed(hits)} have the same fingerprint ${print(all[first])}: ${quote(all[first])} comes ${hits.length === 2 ? 'twice' : `${hits.length} times`}.`}`, vars: { low, high, middle }, lengths: row(middle), windows: { rows, tone } }
          if (first >= 0) { low = middle; start = first } else high = middle - 1
          yield { at: first < 0 ? 'less' : 'more', say: first < 0 ? `Then no longer piece comes twice either, for its first ${middle === 1 ? 'letter' : `${middle} letters`} would. ${low === high ? `Only ${low} is left.` : `Go on below ${middle}.`}` : `Every shorter length works as well, just leave letters out at the end. ${low === high ? `Only ${low} is left.` : `Look for more than ${middle}.`}`, vars: { low, high }, lengths: row(), windows: { rows, tone } }
        }
        const piece = text.slice(start, start + low)
        yield { at: 'end', say: low ? `The greatest length is ${low}, and its first place was ${start}. The answer is ${quote(piece)}.` : 'Not even a single letter comes twice. The answer is an empty text.', vars: { low }, lengths: row(), windows: empty() }
        return piece
      },
      code: {
        python: `
PRIME = 100000000000031


def first_place(text, size):
    value, power = 0, 31 ** size % PRIME
    places, first = {}, len(text)
    for i, letter in enumerate(text):
        value = value * 31 + ord(letter) - 96             #@ slide
        if i >= size:
            value -= (ord(text[i - size]) - 96) * power   #@ slide
        value %= PRIME
        start = i - size + 1
        if start < 0:
            continue
        if value not in places:
            places[value] = start
        else:
            first = min(first, places[value])
    return first


def longest_repeat(text):
    low, high, start = 0, len(text) - 1, 0                #@ begin
    while low < high:
        middle = (low + high + 1) // 2                    #@ middle
        place = first_place(text, middle)
        if place < len(text):
            low, start = middle, place                    #@ more
        else:
            high = middle - 1                             #@ less
    return text[start:start + low]                        #@ end
`,
        js: `
const PRIME = 100000000000031;

function firstPlace(text, size) {
  let power = 1, value = 0, first = text.length;
  for (let k = 0; k < size; k++) power = (power * 31) % PRIME;
  const places = new Map();
  for (let i = 0; i < text.length; i++) {
    value = value * 31 + text.charCodeAt(i) - 96;         //@ slide
    if (i >= size) {
      value -= (text.charCodeAt(i - size) - 96) * power;  //@ slide
    }
    value = ((value % PRIME) + PRIME) % PRIME;
    const start = i - size + 1;
    if (start < 0) continue;
    if (!places.has(value)) places.set(value, start);
    else first = Math.min(first, places.get(value));
  }
  return first;
}

function longestRepeat(text) {
  let low = 0, high = text.length - 1, start = 0;         //@ begin
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);           //@ middle
    const place = firstPlace(text, middle);
    if (place < text.length) {
      low = middle;                                       //@ more
      start = place;
    } else {
      high = middle - 1;                                  //@ less
    }
  }
  return text.slice(start, start + low);                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long PRIME = 100000000000031L;

  static int firstPlace(String text, int size) {
    long power = 1, value = 0;
    int first = text.length();
    for (int k = 0; k < size; k++) power = power * 31 % PRIME;
    Map<Long, Integer> places = new HashMap<>();
    for (int i = 0; i < text.length(); i++) {
      value = value * 31 + text.charAt(i) - 96;           //@ slide
      if (i >= size) {
        value -= (text.charAt(i - size) - 96) * power;    //@ slide
      }
      value = (value % PRIME + PRIME) % PRIME;
      int start = i - size + 1;
      if (start < 0) continue;
      Integer before = places.putIfAbsent(value, start);
      if (before != null) first = Math.min(first, before);
    }
    return first;
  }

  static String longestRepeat(String text) {
    int low = 0, high = text.length() - 1, start = 0;     //@ begin
    while (low < high) {
      int middle = (low + high + 1) / 2;                  //@ middle
      int place = firstPlace(text, middle);
      if (place < text.length()) {
        low = middle;                                     //@ more
        start = place;
      } else {
        high = middle - 1;                                //@ less
      }
    }
    return text.substring(start, start + low);            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

const long long PRIME = 100000000000031;

int firstPlace(const string& text, int size) {
  int n = text.size(), first = n;
  long long power = 1, value = 0;
  for (int k = 0; k < size; k++) power = power * 31 % PRIME;
  unordered_map<long long, int> places;
  for (int i = 0; i < n; i++) {
    value = value * 31 + text[i] - 96;                    //@ slide
    if (i >= size) {
      value -= (text[i - size] - 96) * power;             //@ slide
    }
    value = (value % PRIME + PRIME) % PRIME;
    int start = i - size + 1;
    if (start < 0) continue;
    auto [place, fresh] = places.emplace(value, start);
    if (!fresh) first = min(first, place->second);
  }
  return first;
}

string longestRepeat(const string& text) {
  int n = text.size(), low = 0, high = n - 1, start = 0;   //@ begin
  while (low < high) {
    int middle = (low + high + 1) / 2;                    //@ middle
    int place = firstPlace(text, middle);
    if (place < n) {
      low = middle;                                       //@ more
      start = place;
    } else {
      high = middle - 1;                                  //@ less
    }
  }
  return text.substr(start, low);                         //@ end
}
`,
      },
    },
    {
      id: 'neighbours-in-the-dictionary',
      name: 'Neighbours among the sorted endings',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'Sorting the endings takes about log n rounds with n numbers to sort in each. The common beginnings and the search for the largest one take a single walk each.',
      idea: [
        'A piece that begins at two places is the beginning of two endings of the text. So the question is: which two endings share the most letters at their front?',
        'Put all endings into dictionary order. Then the two best partners stand directly one below the other, and it is enough to compare each line with the one above. That is n − 1 pairs instead of n² / 2.',
        'How to sort the endings, and how to get the common letters of all neighbours in one walk, are problems of their own here. The code holds both in short form.',
      ],
      right: 'Take two lines that are not neighbours and share h letters. In dictionary order every line between them begins with these h letters too. So the upper one and the line right below it share at least h letters, and no distant pair is better than every pair of neighbours. All lines that begin with the best piece stand together, so its leftmost place is met as well.',
      use: 'When the answer has to be certain, or when the sorted endings are there already. It also finds the longest piece that comes three or four times.',
      views: { text: { type: 'row', label: 'text' }, lines: { type: 'grid', label: 'sorted endings, on the left where they start' } },
      *steps({ text }) {
        const n = text.length, order = sortedEndings(text), same = order.map((i, k) => (k ? common(text, i, order[k - 1]) : 0)), shown = Array(n).fill('')
        const lines = (tone = {}) => ({ rows: order.map((i, k) => [...text.slice(i), ...Array(i).fill(''), shown[k]]), top: [...Array(n).fill(''), 'same'], left: order.map(String), tone })
        const front = (k, size) => range(0, size).map((c) => [k, c])
        let best = 0, start = 0
        yield { at: 'sort', say: 'A piece that comes twice is the beginning of two endings. In dictionary order, endings that begin alike stand together.', vars: { best }, text: { cells: text }, lines: lines() }
        const far = range(0, n).flatMap((a) => range(a + 2, n).map((b) => [a, b, common(text, order[a], order[b])])).reduce((x, y) => (y[2] * 100 + y[1] - y[0] > x[2] * 100 + x[1] - x[0] ? y : x), [0, 0, 0])
        if (far[2]) yield { at: 'sort', say: `Two lines far apart, ${quote(text.slice(order[far[0]]))} and ${quote(text.slice(order[far[1]]))}, share ${quote(text.slice(order[far[0]], order[far[0]] + far[2]))}. All lines between begin with it too, so neighbours share at least as much.`, vars: { best }, text: { cells: text }, lines: lines({ now: [...front(far[0], far[2]), ...front(far[1], far[2])], pair: range(far[0] + 1, far[1]).flatMap((k) => front(k, far[2])) }) }
        for (let k = 1; k < n; k++) {
          const first = Math.min(order[k - 1], order[k]), size = same[k], more = size > best || (size === best && size > 0 && first < start), equal = size === best
          shown[k] = size
          if (more) { best = size; start = first }
          const pieces = [...front(k - 1, size), ...front(k, size)], over = Math.max(order[k], order[k - 1]) + size >= n
          yield { at: more ? ['same', 'keep'] : 'same', say: `${quote(text.slice(order[k]))} below ${quote(text.slice(order[k - 1]))}: ${size ? `both begin with ${quote(text.slice(first, first + size))}, ${letters(size)}` : 'nothing in common at the front'}. ${more ? (equal ? `Just as long, but it begins further left, at ${first}.` : 'The longest so far.') : size ? `Not better than ${best}.` : ''}`.trim(), vars: { k, best, start }, text: { cells: text, span: bands([first, Math.max(order[k - 1], order[k])], size), tone: size ? { [more ? 'good' : 'pair']: [...range(order[k - 1], order[k - 1] + size), ...range(order[k], order[k] + size)] } : {} }, lines: lines({ [more ? 'good' : 'pair']: pieces, bad: over ? [] : [[k - 1, size], [k, size]] }) }
        }
        const piece = text.slice(start, start + best), places = best ? order.filter((i) => text.startsWith(piece, i)).sort((a, b) => a - b) : []
        yield { at: 'end', say: best ? `The largest number is ${best}. So ${quote(piece)} is the longest piece that comes twice. It begins at ${listed(places)}.` : 'All neighbours differ at the first letter, so nothing comes twice. The answer is an empty text.', vars: { best, start }, text: { cells: text, span: bands(places, best), tone: { good: places.flatMap((i) => range(i, i + best)) } }, lines: lines({ good: places.flatMap((i) => front(order.indexOf(i), best)) }) }
        return piece
      },
      code: {
        python: `
def sort_endings(text):
    n, size = len(text), 1
    rank = [ord(letter) for letter in text]
    while True:
        after = rank[size:] + [0] * size
        keys = [(r * (n + 200) + a) * n + i
                for i, (r, a) in enumerate(zip(rank, after))]
        keys.sort()
        groups, last = 0, -1
        for key in keys:
            groups += key // n != last
            last = key // n
            rank[key % n] = groups
        if groups == n:
            return [key % n for key in keys]
        size *= 2


def common_beginnings(text, order):
    n, same = len(text), 0
    line, shared = [0] * n, [0] * n
    for k, i in enumerate(order):
        line[i] = k
    for i in range(n):
        if line[i] > 0:
            j = order[line[i] - 1]
            while max(i, j) + same < n and text[i + same] == text[j + same]:
                same += 1
            shared[line[i]] = same
            same = max(0, same - 1)
    return shared


def longest_repeat(text):
    order = sort_endings(text)                            #@ sort
    same = common_beginnings(text, order)                 #@ same
    best = start = 0
    for k in range(1, len(text)):
        first = min(order[k - 1], order[k])
        if same[k] > best or same[k] == best and first < start:   #@ keep
            best, start = same[k], first                  #@ keep
    return text[start:start + best]                       #@ end
`,
        js: `
function sortEndings(text) {
  const n = text.length;
  const rank = Array.from(text, (letter) => letter.charCodeAt(0));
  for (let size = 1; ; size *= 2) {
    const keys = rank.map((r, i) => {
      const after = i + size < n ? rank[i + size] : 0;
      return (r * (n + 200) + after) * n + i;
    });
    keys.sort((a, b) => a - b);
    let groups = 0, last = -1;
    for (const key of keys) {
      const pair = Math.floor(key / n);
      if (pair !== last) groups++;
      last = pair;
      rank[key % n] = groups;
    }
    if (groups === n) return keys.map((key) => key % n);
  }
}

function commonBeginnings(text, order) {
  const n = text.length, line = [], shared = new Array(n).fill(0);
  order.forEach((i, k) => { line[i] = k; });
  let same = 0;
  for (let i = 0; i < n; i++) {
    if (line[i] === 0) continue;
    const j = order[line[i] - 1];
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    shared[line[i]] = same;
    same = Math.max(0, same - 1);
  }
  return shared;
}

function longestRepeat(text) {
  const order = sortEndings(text);                        //@ sort
  const same = commonBeginnings(text, order);             //@ same
  let best = 0, start = 0;
  for (let k = 1; k < order.length; k++) {
    const first = Math.min(order[k - 1], order[k]);
    if (same[k] > best || (same[k] === best && first < start)) {   //@ keep
      best = same[k];                                     //@ keep
      start = first;
    }
  }
  return text.slice(start, start + best);                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] sortEndings(String text) {
    int n = text.length();
    long[] rank = text.chars().asLongStream().toArray(), keys = new long[n];
    for (int size = 1; ; size *= 2) {
      for (int i = 0; i < n; i++) {
        long after = i + size < n ? rank[i + size] : 0;
        keys[i] = (rank[i] * (n + 200) + after) * n + i;
      }
      Arrays.sort(keys);
      long groups = 0, last = -1;
      for (long key : keys) {
        if (key / n != last) groups++;
        last = key / n;
        rank[(int) (key % n)] = groups;
      }
      if (groups == n) break;
    }
    return Arrays.stream(keys).mapToInt(key -> (int) (key % n)).toArray();
  }

  static int[] commonBeginnings(String text, int[] order) {
    int n = text.length(), same = 0;
    int[] line = new int[n], shared = new int[n];
    for (int k = 0; k < n; k++) line[order[k]] = k;
    for (int i = 0; i < n; i++) {
      if (line[i] == 0) continue;
      int j = order[line[i] - 1], most = n - Math.max(i, j);
      while (same < most && text.charAt(i + same) == text.charAt(j + same)) same++;
      shared[line[i]] = same;
      same = Math.max(0, same - 1);
    }
    return shared;
  }

  static String longestRepeat(String text) {
    int[] order = sortEndings(text);                      //@ sort
    int[] same = commonBeginnings(text, order);           //@ same
    int best = 0, start = 0;
    for (int k = 1; k < order.length; k++) {
      int first = Math.min(order[k - 1], order[k]);
      if (same[k] > best || (same[k] == best && first < start)) {   //@ keep
        best = same[k];                                   //@ keep
        start = first;
      }
    }
    return text.substring(start, start + best);           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> sortEndings(const string& text) {
  long long n = text.size();
  vector<long long> rank(text.begin(), text.end()), keys(n);
  for (int size = 1; ; size *= 2) {
    for (int i = 0; i < n; i++) {
      long long after = i + size < n ? rank[i + size] : 0;
      keys[i] = (rank[i] * (n + 200) + after) * n + i;
    }
    sort(keys.begin(), keys.end());
    long long groups = 0, last = -1;
    for (long long key : keys) {
      if (key / n != last) groups++;
      last = key / n;
      rank[key % n] = groups;
    }
    if (groups == n) break;
  }
  vector<int> order;
  for (long long key : keys) order.push_back(key % n);
  return order;
}

vector<int> commonBeginnings(const string& text, const vector<int>& order) {
  int n = text.size(), same = 0;
  vector<int> line(n), shared(n, 0);
  for (int k = 0; k < n; k++) line[order[k]] = k;
  for (int i = 0; i < n; i++) {
    if (line[i] == 0) continue;
    int j = order[line[i] - 1];
    while (max(i, j) + same < n && text[i + same] == text[j + same]) same++;
    shared[line[i]] = same;
    same = max(0, same - 1);
  }
  return shared;
}

string longestRepeat(const string& text) {
  vector<int> order = sortEndings(text);                  //@ sort
  vector<int> same = commonBeginnings(text, order);       //@ same
  int n = text.size(), best = 0, start = 0;
  for (int k = 1; k < n; k++) {
    int first = min(order[k - 1], order[k]);
    if (same[k] > best || (same[k] == best && first < start)) {   //@ keep
      best = same[k];                                     //@ keep
      start = first;
    }
  }
  return text.substr(start, best);                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not let the two places overlap',
      js: `
function longestRepeat(text) {
  for (let size = text.length - 1; size > 0; size--) {
    const seen = new Map();
    for (let i = 0; i + size <= text.length; i++) {
      const piece = text.slice(i, i + size);
      if (!seen.has(piece)) seen.set(piece, i);
    }
    for (const [piece, i] of seen) if (text.indexOf(piece, i + size) >= 0) return piece;
  }
  return '';
}
`,
    },
    {
      name: 'Of equally long pieces returns the first in the dictionary',
      js: `
function longestRepeat(text) {
  const n = text.length, order = Array.from(text, (_, i) => i);
  order.sort((a, b) => (text.slice(a) < text.slice(b) ? -1 : 1));
  let best = 0, start = 0;
  for (let k = 1; k < n; k++) {
    const i = order[k], j = order[k - 1];
    let same = 0;
    while (Math.max(i, j) + same < n && text[i + same] === text[j + same]) same++;
    if (same > best) { best = same; start = i; }
  }
  return text.slice(start, start + best);
}
`,
    },
    {
      name: 'Looks only for the beginning of the text further on',
      js: `
function longestRepeat(text) {
  let best = 0;
  for (let i = 1; i < text.length; i++) {
    let same = 0;
    while (i + same < text.length && text[same] === text[i + same]) same++;
    best = Math.max(best, same);
  }
  return text.slice(0, best);
}
`,
    },
    {
      name: 'Returns the piece that comes most often',
      js: `
function longestRepeat(text) {
  const times = new Map();
  for (const x of text) times.set(x, (times.get(x) ?? 0) + 1);
  const most = Math.max(...times.values());
  if (most < 2) return '';
  let best = '';
  for (let size = 1; size < text.length; size++) {
    const count = new Map();
    for (let i = 0; i + size <= text.length; i++) count.set(text.slice(i, i + size), (count.get(text.slice(i, i + size)) ?? 0) + 1);
    const hit = [...count].find(([, t]) => t === most);
    if (!hit) break;
    best = hit[0];
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forbidding an overlap', text: 'Two places count as soon as they begin at different letters. In “ooo” the piece “oo” begins at 0 and at 1, although both use the middle o. Looking for the second one only behind the end of the first gives just “o”.', wrong: 'Does not let the two places overlap', shows: { text: 'ooo' } },
    { title: 'Taking the first in the dictionary', text: 'The sorted endings come in the order of letters, not of places. With several pieces of the best length, compare where they begin in the text and keep the smallest place.', wrong: 'Of equally long pieces returns the first in the dictionary', shows: { text: 'sees' } },
    { title: 'Comparing only with the start of the text', text: 'One walk with the Z function finds every place that looks like the beginning of the text. The longest repeat may begin anywhere, so that is not enough.', wrong: 'Looks only for the beginning of the text further on', shows: { text: 'kiwiwi' } },
    { title: 'Going for the most frequent piece', text: 'Twice is enough. A single letter often comes more often than any longer piece, but the question is about length, not about frequency.', wrong: 'Returns the piece that comes most often', shows: { text: 'nonsense' } },
    { title: 'Fingerprints with a small prime', text: 'With 50,000 windows there are over a billion pairs. A prime near a billion then gives a false hit at about seven of ten lengths, and the search goes on with a length that does not work. Take a prime of 14 digits, or compare the letters at each hit.' },
  ],
  questions: [
    { q: 'What if the two places must not overlap?', a: 'Halve the length again. For a length L, look at each group of neighbouring lines that share at least L letters. If the smallest and the largest place in a group are L or more apart, there are two without overlap. If it works for L, it works for L − 1 too.' },
    { q: 'How do I find the longest piece that comes at least k times?', a: 'The k places are k lines that stand together. What they all share is the smallest of the k − 1 numbers between them. So slide a window of k − 1 numbers over the list, and take the largest of its smallest values.' },
    { q: 'Why may the length be halved here?', a: 'Because the answer is yes for all lengths up to the best one and no for all longer ones: a repeat of length 5 always holds one of length 4. Without such a border halving would skip the right length.' },
    { q: 'Is there a way without sorting and without chance?', a: 'Yes, a tree of all endings or the smallest automaton of all pieces. Both can be built in linear time. In the tree, the answer is the deepest fork. They are longer to write and take more memory.' },
    { q: 'What is this used for?', a: 'For packing data: the second place is replaced by a short note such as “the same 300 letters as 5,000 letters ago”. Also for finding copied passages, and in biology for repeats in a genome.' },
  ],
  related: ['common-beginnings-of-sorted-endings', 'how-many-different-pieces', 'longest-common-piece-of-two-texts', 'fingerprint-of-a-text'],
}
