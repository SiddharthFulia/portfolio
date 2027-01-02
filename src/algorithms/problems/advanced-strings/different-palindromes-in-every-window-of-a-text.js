const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const mirror = (piece) => range(0, piece.length >> 1).every((i) => piece[i] === piece[piece.length - 1 - i])
// The longest palindrome at the end of a piece
const atTheEnd = (piece) => range(0, piece.length).map((i) => piece.slice(i)).find(mirror)
// The next shorter palindrome at the end of a palindrome, empty if there is none
const inner = (word) => range(1, word.length).map((i) => word.slice(i)).find(mirror) ?? ''
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }

// The quick solution in JavaScript. Some of the mistakes are made out of it below.
const QUICK = `
function mirrorsInView(text, k) {
  const n = text.length;
  const size = new Int32Array(n + 2), link = new Int32Array(n + 2);  //@ begin
  const last = new Int32Array(n + 2), way = new Int32Array(n + 2);  //@ begin
  const go = new Int32Array(26 * (n + 2));                //@ begin
  const noted = new Int32Array(n).fill(1);                //@ begin
  size[0] = -1;                                           //@ begin
  const answer = [];
  let cards = 2, found = 0, left = 0, best = 1;

  for (let i = 0; i < n; i++) {
    if (i >= k) {
      const out = noted[left], inner = link[out];         //@ leave
      const p = left + size[out] - size[inner];           //@ hand
      if (size[inner] > 0) {                              //@ hand
        last[inner] = Math.max(last[inner], p);           //@ hand
        if (size[noted[p]] < size[inner]) noted[p] = inner;  //@ hand
      }
      if (last[out] === left) {                           //@ out
        go[way[out]] = 0;
        found--;
      }
      left++;
    }

    const x = text.charCodeAt(i) - 97;
    while (i - size[best] - 1 < left || text[i - size[best] - 1] !== text[i]) {  //@ search
      best = link[best];                                  //@ search
    }
    if (go[26 * best + x] === 0) {
      const card = cards++;                               //@ new
      let inner = 1;                                      //@ new
      if (best > 0) {                                     //@ new
        inner = link[best];
        while (text[i - size[inner] - 1] !== text[i]) inner = link[inner];
        inner = go[26 * inner + x];
      }
      size[card] = size[best] + 2;                        //@ new
      link[card] = inner;                                 //@ new
      way[card] = 26 * best + x;                          //@ new
      go[way[card]] = card;                               //@ new
      found++;                                            //@ new
    }
    best = go[26 * best + x];                             //@ note
    last[best] = i - size[best] + 1;                      //@ note
    noted[last[best]] = best;                             //@ note
    if (i >= k - 1) answer.push(found);                   //@ count
  }
  return answer;                                          //@ end
}
`
const plain = QUICK.replace(/ *\/\/@.*$/gm, '')
// Reads each view from all middles. What is wrong is put in.
const MIDDLES = ({ first = '0', step = '1', box = 'new Set()', add = 'seen.add(text.slice(a, b + 1))', count = 'seen.size' }) => `
function mirrorsInView(text, k) {
  const answer = [];
  for (let left = 0; left + k <= text.length; left++) {
    const seen = ${box};
    for (let middle = ${first}; middle < 2 * k - 1; middle += ${step}) {
      let a = left + (middle >> 1), b = left + ((middle + 1) >> 1);
      while (a >= left && b < left + k && text[a] === text[b]) { ${add}; a--; b++; }
    }
    answer.push(${count});
  }
  return answer;
}
`

export default {
  rank: 6026,
  title: 'Different palindromes in every window of a text',
  known: ['palindromic tree', 'eertree'],
  also: ['distinct palindromic substrings in every sliding window', 'sliding window eertree', 'palindromic tree with deletion at the front'],
  level: 'very hard',
  sections: ['sliding-window', 'strings'],
  parts: { 'advanced-strings': 'string-automata', 'sliding-window': 'fixed-size', strings: 'palindromes' },
  tags: ['string matching', 'sliding window', 'tree'],
  topics: ['trees', 'tries'],
  about: 'A text runs through a board that shows k letters at once. How many different palindromes can be read at every moment?',

  task: [
    'Over the platform of a small station hangs a board of lights. A long `text` runs through it from right to left, and `k` letters can be seen at once. Two children look for palindromes, words that read the same from both sides, such as `oto` or `rotor`.',
    'The first view shows the first `k` letters. Then the text moves on by one letter at a time, until its last letter is in view. Return for every view how many different palindromes can be read in it. The letters of a palindrome stand side by side, and a single letter counts as well. A palindrome that stands in the view several times counts once.',
  ],
  call: {
    name: 'mirrorsInView',
    takes: {
      text: { type: 'string', label: 'Text', least: 1, upTo: 200000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Letters in view', min: 1, max: 200000 },
    },
    gives: 'int[]',
    valid({ text, k }) {
      if (k > text.length) return `Letters in view: the text has only ${text.length}, so k can be ${text.length} at most.`
    },
  },
  examples: [
    { in: { text: 'rotortot', k: 5 }, out: [5, 4, 3, 4], why: 'In “rotor” there are r, o, t, oto and rotor itself. In “otort” rotor is gone, in “torto” oto too. In “ortot” there are o, r, t and tot.' },
    { in: { text: 'eeee', k: 3 }, out: [3, 3], why: 'Both views show “eee”, with e, ee and eee.' },
    { in: { text: 'sugar', k: 2 }, out: [2, 2, 2, 2], why: 'No two neighbours are equal, so only the two single letters count in each view.' },
  ],
  limits: [
    { is: '1 to 200,000 letters', so: 'With half of them in view there are 100,001 views of 100,000 letters each. You cannot read every view from the beginning.' },
    { is: 'k from 1 up to the whole text', met: ({ text, k }) => k === text.length && k > 1, so: 'There may be as many views as letters, or only one.' },
  ],
  hints: [
    'Two neighbouring views differ in one letter at each end. How many palindromes can be new when a letter comes in at the right? How many can be lost when one goes at the left?',
    'Only the longest palindrome at the left edge can be lost. Each shorter one there can be seen in a mirror, at the right end of the longest. But the longest one may still stand further right.',
    'Keep the palindromes in a tree, each below the next shorter one at its end. Note only the longest one that ends at each letter. When a palindrome goes, hand its place on to the one above it.',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text, the board shows 5 letters' }, set: { type: 'set', label: 'palindromes in view' }, seen: { type: 'items', label: 'how many, view by view' } },
    *steps({ text, k }) {
      const all = (left) => [...new Set(range(0, k).flatMap((a) => range(a + 1, k + 1).map((b) => text.slice(left + a, left + b))).filter(mirror))]
      const draw = (say, left, tone, low, seen) => ({ say, text: { cells: text, span: { view: [left, left + k - 1] }, tone: { gone: [...range(0, left), ...range(left + k, text.length)], ...tone } }, set: { cells: all(left), tone: low }, seen: { cells: seen } })
      yield draw('The first view is “rotor”. Three letters, “oto” and the whole word read the same from both sides: 5.', 0, { good: range(0, 5) }, { good: ['rotor', 'oto'] }, [5])
      yield draw('One step on. The r at the left is gone, and “rotor” with it. There is another r, so r still counts: 4.', 1, { pair: [4] }, { pair: ['r'] }, [5, 4])
      yield draw('Now the first o is gone, and with it “oto”. Only three letters are left: 3.', 2, {}, {}, [5, 4, 3])
      yield draw('The last letter brings “tot”. So the answer is [5, 4, 3, 4].', 3, { good: [5, 6, 7] }, { good: ['tot'] }, [5, 4, 3, 4])
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q', k: 1 }, breaks: 'Code that takes it for granted that the board moves at least once.' },
    { name: 'One letter in view', in: { text: 'otto', k: 1 }, breaks: 'Letting a new letter in before the old one is gone. For a moment nothing at all is in view.', catches: ['Never takes a palindrome out'] },
    { name: 'The whole text in view', in: { text: 'noonoon', k: 7 }, breaks: 'Moving the board on although it shows everything. There is one view and one number.', catches: ['Looks only for palindromes with a letter in the middle'] },
    { name: 'Six equal letters', in: { text: 'ssssss', k: 4 }, breaks: 'Counting places. Each view has ten places with a palindrome, but only four different ones.', catches: ['Counts a palindrome again at each place where it stands', 'Looks only for palindromes with a letter in the middle'] },
    { name: 'It still stands further right', in: { text: 'otoxyotoz', k: 8 }, breaks: 'Taking “oto” out with the first o. It can still be read at the right.', catches: ['Takes the longest one at the left out in any case'] },
    { name: 'Out and in again', in: { text: 'noonoonoo', k: 5 }, breaks: 'Keeping what has left. “noon” goes out, comes in again and goes out once more.', catches: ['Never takes a palindrome out', 'Leaves the way to a card that is gone'] },
    { name: 'Only single letters', in: { text: 'abcabcabcabc', k: 4 }, breaks: 'Taking a letter out as soon as its first place is gone. The same letter came in again at the right.' },
    { name: '40 letters by chance, 15 in view', size: 40, make: (r, n) => ({ text: r.word(n, 'ab'), k: Math.max(1, Math.round(n * 0.375)) }), breaks: 'Forgetting a place that only the next shorter palindrome still has, after the longer one has left.', catches: ['Does not hand the place on', 'Takes the longest one at the left out in any case', 'Leaves the way to a card that is gone'] },
    { name: '60 letters in runs, 25 in view', size: 60, make: (r, n) => { let text = ''; while (text.length < n) text += r.pick(['a', 'b', 'c']).repeat(r.int(1, 5)); return { text: text.slice(0, n), k: Math.max(1, Math.round(n * 0.4)) } }, breaks: 'Losing sight of the shorter palindromes. In a run of equal letters many end at the same place.', catches: ['Does not hand the place on', 'Leaves the way to a card that is gone', 'Takes the longest one at the left out in any case'] },
    { name: 'Largest size, one letter in view', size: 200000, make: (r, n) => ({ text: r.word(n, 'abc'), k: 1 }), want: ({ text }) => Array(text.length).fill(1), breaks: 'Shortening the text with every step. Cutting off one letter 200,000 times copies the rest each time.' },
    { name: 'Largest size, one letter over and over', size: 200000, make: (r, n) => ({ text: 'a'.repeat(n), k: Math.max(1, n >> 1) }), want: ({ text, k }) => Array(text.length - k + 1).fill(k), breaks: 'Going through all palindromes that end at a letter. Here up to 100,000 end at each one.', catches: ['every-view-anew'] },
    { name: 'Largest size, words of Fibonacci', size: 200000, make: (r, n) => ({ text: fibonacci(n), k: Math.max(1, n >> 2) }), breaks: 'Reading each view again. Here every letter of a view brings a new palindrome.', catches: ['every-view-anew'] },
    { name: 'Largest size, runs with one other letter', size: 200000, make: (r, n) => ({ text: `${'a'.repeat(499)}b`.repeat(Math.ceil(n / 500)).slice(0, n), k: Math.max(1, n >> 1) }), breaks: 'Long chains of shorter palindromes. At each b the search goes down almost 500 of them.', catches: ['every-view-anew'] },
    { name: 'Largest size, two letters by chance', size: 200000, make: (r, n) => ({ text: r.word(n, 'ab'), k: Math.max(1, n >> 2) }), breaks: 'Giving up after long palindromes only. Here they are short, and many of them go and come back.', catches: ['every-view-anew', 'Does not hand the place on'] },
    { name: 'Largest size, everything in view', size: 200000, make: (r, n) => ({ text: fibonacci(n), k: n }), breaks: 'Comparing palindromes letter by letter. Almost all of the 200,000 are longer than a thousand letters.' },
  ],
  random(r, n = r.int(1, 9)) {
    return { text: r.word(n, r.pick(['ab', 'ab', 'abc'])), k: r.int(1, n) }
  },
  worst: (n) => ({ text: 'a'.repeat(n), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'every-view-anew',
      name: 'A new tree of palindromes for every view',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'One view costs a few steps for each of its k letters. With 200,000 letters and half of them in view that is done 100,001 times, for 100,000 letters each: ten billion steps.',
      idea: [
        'Read a view letter by letter and keep the longest palindrome that ends at the last letter. Only this one can be new. Every shorter palindrome at the end can be seen in a mirror at the beginning of the longest, so it was there before.',
        'Each palindrome gets a card with its length and a `link` to the next shorter palindrome at its end. If the new letter x also stands before the longest one, then x on both sides makes the new longest. If not, follow the link and look before the shorter one.',
        'Two cards are there from the start: an empty one, and one of length −1, so that a single letter is “x on both sides” as well. They do not count. When the view has been read, count the other cards and begin again with the next view.',
      ],
      right: 'Every palindrome in the view ends somewhere. Where it ends for the first time, no mirror can show it earlier, so it is the longest one that ends there. So each one gets a card, and only one. The search for the longest is right because all palindromes that end at a letter hang on one chain of links, from long to short.',
      use: 'If only a few views are asked for, or if the views do not overlap.',
      views: { text: { type: 'row', label: 'text, the line shows the view' }, cards: { type: 'set', label: 'palindromes with a card' }, seen: { type: 'items', label: 'how many, view by view' } },
      *steps({ text, k }) {
        const n = text.length, seen = []
        const row = (left, tone) => ({ cells: text, span: { view: [left, left + k - 1] }, tone: { gone: [...range(0, left), ...range(left + k, n)], ...tone } })
        for (let left = 0; left + k <= n; left++) {
          const cards = new Set()
          yield { at: 'begin', say: `View ${left + 1} shows ${quote(text.slice(left, left + k))}. ${left ? 'All cards are thrown away.' : 'There is no card yet.'}`, vars: { left }, text: row(left, {}), cards: { cells: [], tone: {} }, seen: { cells: [...seen], tone: {} } }
          for (let i = left; i < left + k; i++) {
            const word = atTheEnd(text.slice(left, i + 1)), fresh = !cards.has(word)
            cards.add(word)
            yield { at: fresh ? ['search', 'new'] : ['search', 'go'], say: `Up to this ${text[i]} the longest palindrome at the end is ${quote(word)}. ${fresh ? 'It gets a card.' : 'It has a card already.'}`, vars: { left, i, x: text[i] }, text: row(left, { [fresh ? 'good' : 'kept']: range(i + 1 - word.length, i + 1) }), cards: { cells: [...cards], tone: { [fresh ? 'good' : 'kept']: [word] } }, seen: { cells: [...seen], tone: {} } }
          }
          seen.push(cards.size)
          yield { at: 'count', say: `The view has been read. There ${cards.size === 1 ? 'is 1 card' : `are ${cards.size} cards`}.`, vars: { left }, text: row(left, {}), cards: { cells: [...cards], tone: {} }, seen: { cells: [...seen], tone: { now: [seen.length - 1] } } }
        }
        yield { at: 'end', say: `All views have been read: [${seen.join(', ')}].`, vars: {}, text: { cells: text, span: {}, tone: {} }, cards: { cells: [], tone: {} }, seen: { cells: [...seen], tone: { good: range(0, seen.length) } } }
        return seen
      },
      code: {
        python: `
def mirrors_in_view(text, k):
    answer = []
    for left in range(len(text) - k + 1):
        size, link, go = [-1, 0], [0, 0], {}              #@ begin
        best = 1                                          #@ begin
        for i in range(left, left + k):
            x = text[i]
            while i - size[best] - 1 < left or text[i - size[best] - 1] != x:  #@ search
                best = link[best]                         #@ search
            if (best, x) not in go:
                inner = 1                                 #@ new
                if best > 0:                              #@ new
                    inner = link[best]
                    while text[i - size[inner] - 1] != x:
                        inner = link[inner]
                    inner = go[inner, x]
                go[best, x] = len(size)                   #@ new
                size.append(size[best] + 2)               #@ new
                link.append(inner)                        #@ new
            best = go[best, x]                            #@ new go
        answer.append(len(size) - 2)                      #@ count
    return answer                                         #@ end
`,
        js: `
function mirrorsInView(text, k) {
  const answer = [];
  for (let left = 0; left + k <= text.length; left++) {
    const size = [-1, 0], link = [0, 0], go = [{}, {}];   //@ begin
    let best = 1;                                         //@ begin
    for (let i = left; i < left + k; i++) {
      const x = text[i];
      while (i - size[best] - 1 < left || text[i - size[best] - 1] !== x) {  //@ search
        best = link[best];                                //@ search
      }
      if (go[best][x] === undefined) {
        let inner = 1;                                    //@ new
        if (best > 0) {                                   //@ new
          inner = link[best];
          while (text[i - size[inner] - 1] !== x) inner = link[inner];
          inner = go[inner][x];
        }
        go[best][x] = size.length;                        //@ new
        size.push(size[best] + 2);                        //@ new
        link.push(inner);                                 //@ new
        go.push({});                                      //@ new
      }
      best = go[best][x];                                 //@ new go
    }
    answer.push(size.length - 2);                         //@ count
  }
  return answer;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] mirrorsInView(String text, int k) {
    int[] answer = new int[text.length() - k + 1];
    for (int left = 0; left + k <= text.length(); left++) {
      int[] size = new int[k + 2], link = new int[k + 2];  //@ begin
      int[][] go = new int[k + 2][26];                    //@ begin
      int cards = 2, best = 1;                            //@ begin
      size[0] = -1;                                       //@ begin
      for (int i = left; i < left + k; i++) {
        char c = text.charAt(i);
        int x = c - 'a';
        while (i - size[best] - 1 < left || text.charAt(i - size[best] - 1) != c) {  //@ search
          best = link[best];                              //@ search
        }
        if (go[best][x] == 0) {
          int inner = 1;                                  //@ new
          if (best > 0) {                                 //@ new
            inner = link[best];
            while (text.charAt(i - size[inner] - 1) != c) inner = link[inner];
            inner = go[inner][x];
          }
          size[cards] = size[best] + 2;                   //@ new
          link[cards] = inner;                            //@ new
          go[best][x] = cards++;                          //@ new
        }
        best = go[best][x];                               //@ new go
      }
      answer[left] = cards - 2;                           //@ count
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <array>
#include <string>
#include <vector>
using namespace std;

vector<int> mirrorsInView(const string& text, int k) {
  vector<int> answer;
  for (int left = 0; left + k <= (int)text.size(); left++) {
    vector<int> size = {-1, 0}, link = {0, 0};            //@ begin
    vector<array<int, 26>> go(2, array<int, 26>{});       //@ begin
    int best = 1;                                         //@ begin
    for (int i = left; i < left + k; i++) {
      const int x = text[i] - 'a';
      while (i - size[best] - 1 < left || text[i - size[best] - 1] != text[i]) {  //@ search
        best = link[best];                                //@ search
      }
      if (go[best][x] == 0) {
        int inner = 1;                                    //@ new
        if (best > 0) {                                   //@ new
          inner = link[best];
          while (text[i - size[inner] - 1] != text[i]) inner = link[inner];
          inner = go[inner][x];
        }
        go[best][x] = size.size();                        //@ new
        size.push_back(size[best] + 2);                   //@ new
        link.push_back(inner);                            //@ new
        go.push_back(array<int, 26>{});                   //@ new
      }
      best = go[best][x];                                 //@ new go
    }
    answer.push_back((int)size.size() - 2);               //@ count
  }
  return answer;                                          //@ end
}
`,
      },
    },
    {
      id: 'a-tree-that-loses-leaves',
      name: 'One tree that grows at the right and loses leaves',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter makes the longest palindrome at the end at most two letters longer, and a step along a link makes it shorter. So there are about as many steps as letters. A letter that leaves costs one look at one card. That is a few million steps in all.',
      idea: [
        'Keep the cards from view to view. Draw each palindrome below the one its `link` leads to, the next shorter palindrome at its end. At the right the tree grows as before, by at most one leaf for each letter.',
        'At the left at most one palindrome is lost: the longest that begins there. A shorter one there stands at the right end of the longest as well. So for each place `noted` keeps the longest palindrome known to begin there, and each card keeps in `last` the furthest place where it is known to begin.',
        'To keep this true for all palindromes at once would take too long. So only the longest at each end is noted. The others hang above it in the tree and get their place later: when a palindrome leaves the left edge, it hands its place at its right end on to the one above.',
        'After that one look at `last` is enough. If the palindrome is not known to begin further right, its card is taken out of the tree.',
      ],
      right: [
        'Say v is the longest palindrome at the left edge and stands once more further right. Look at the first such place. No longer palindrome in view ends there: it would also begin with v, at a place before the first one, or at the edge, where v is the longest. So v is the longest one in view that ends there.',
        'The longest palindrome that ends at a letter is noted when the letter comes in. When its beginning leaves, the next shorter one takes the place. So `last` knows the place of v, unless a longer palindrome began at the same edge and handed on only its own place.',
        'But then this longer one has the shorter one at both ends. It repeats itself in equal steps and has a mirror in every half step. So wherever v could be asked for inside it, a still longer palindrome begins, and v is not asked for.',
      ],
      use: 'When a window moves over a text and palindromes are asked for. The trick to note only the longest and to hand the rest on later also helps elsewhere, wherever one step would have to change a whole chain.',
      views: { text: { type: 'row', label: 'text, the line shows the view' }, tree: { type: 'tree', label: 'below each palindrome: those that link to it' }, seen: { type: 'items', label: 'how many, view by view' } },
      *steps({ text, k }) {
        const n = text.length, seen = [], last = new Map(), noted = Array(n).fill('')
        let left = 0
        const row = (i, tone) => ({ cells: text, span: i < left ? {} : { view: [left, i] }, tone: { gone: [...range(0, left), ...range(i + 1, n)], ...tone } })
        const below = (word) => [...last.keys()].filter((other) => inner(other) === word)
        const tree = (tone = {}) => {
          const words = [...last.keys()], number = (list) => list.filter((w) => last.has(w)).map((w) => words.indexOf(w))
          return { cells: words, kids: words.map((w) => number(below(w))), root: number(below('')), notes: Object.fromEntries(words.map((w, j) => [j, `at ${last.get(w)}`])), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, number(list)])) }
        }
        const all = (tone = {}) => ({ cells: [...seen], tone })
        yield { at: 'begin', say: 'The tree is empty. The two cards of length 0 and −1 are not drawn.', vars: { found: 0 }, text: row(-1, {}), tree: tree(), seen: all() }
        for (let i = 0; i < n; i++) {
          if (i >= k) {
            const out = noted[left], short = inner(out), p = left + out.length - short.length
            yield { at: 'leave', say: `The ${text[left]} at place ${left} leaves. The longest palindrome that begins there is ${quote(out)}.`, vars: { left, found: last.size }, text: row(i - 1, { now: [left], pair: range(left + 1, left + out.length) }), tree: tree({ pair: [out] }), seen: all() }
            if (short) {
              if (noted[p].length < short.length) noted[p] = short
              last.set(short, Math.max(last.get(short), p))
              yield { at: 'hand', say: `It hands its place on: ${quote(short)}, the one above it, also begins at ${p}.`, vars: { left, p, found: last.size }, text: row(i - 1, { now: [left], kept: range(p, p + short.length) }), tree: tree({ pair: [out], kept: [short] }), seen: all() }
            }
            const stays = last.get(out) > left
            const why = stays ? `${quote(out)} also begins at ${last.get(out)}, so it stays.` : `${quote(out)} is not known to begin further right. Its card goes.`
            yield { at: 'out', say: why, vars: { left, found: last.size - (stays ? 0 : 1) }, text: row(i - 1, { bad: [left], ...(stays ? { kept: range(last.get(out), last.get(out) + out.length) } : {}) }), tree: tree({ [stays ? 'kept' : 'bad']: [out] }), seen: all() }
            if (!stays) last.delete(out)
            left++
          }
          const word = atTheEnd(text.slice(left, i + 1)), fresh = !last.has(word), p = i + 1 - word.length
          last.set(word, p)
          noted[p] = word
          if (i >= k - 1) seen.push(last.size)
          yield { at: ['search', ...(fresh ? ['new'] : []), 'note', ...(i >= k - 1 ? ['count'] : [])], say: `${text[i]} comes in. The longest palindrome at the end is ${quote(word)}${fresh ? ', a new one' : '. It has a card'}${i >= k - 1 ? `. In view: ${last.size}.` : '.'}`, vars: { i, left, found: last.size }, text: row(i, { [fresh ? 'good' : 'kept']: range(p, i + 1) }), tree: tree({ [fresh ? 'good' : 'kept']: [word] }), seen: all(i >= k - 1 ? { now: [seen.length - 1] } : {}) }
        }
        yield { at: 'end', say: `The last letter is in view. The answer is [${seen.join(', ')}].`, vars: { found: last.size }, text: row(n - 1, {}), tree: tree(), seen: all({ good: range(0, seen.length) }) }
        return seen
      },
      code: {
        python: `
def mirrors_in_view(text, k):
    size, link, last, way = [-1, 0], [0, 0], [0, 0], [None, None]  #@ begin
    go, noted = {}, [1] * len(text)                       #@ begin
    answer, found, left, best = [], 0, 0, 1

    for i, x in enumerate(text):
        if i >= k:
            out = noted[left]                             #@ leave
            inner = link[out]                             #@ leave
            p = left + size[out] - size[inner]            #@ hand
            if size[inner] > 0:                           #@ hand
                last[inner] = max(last[inner], p)         #@ hand
                if size[noted[p]] < size[inner]:          #@ hand
                    noted[p] = inner                      #@ hand
            if last[out] == left:                         #@ out
                del go[way[out]]
                found -= 1
            left += 1

        while i - size[best] - 1 < left or text[i - size[best] - 1] != x:  #@ search
            best = link[best]                             #@ search
        if (best, x) not in go:
            inner = 1                                     #@ new
            if best > 0:                                  #@ new
                inner = link[best]
                while text[i - size[inner] - 1] != x:
                    inner = link[inner]
                inner = go[inner, x]
            go[best, x] = len(size)                       #@ new
            size.append(size[best] + 2)                   #@ new
            link.append(inner)                            #@ new
            last.append(0)                                #@ new
            way.append((best, x))                         #@ new
            found += 1                                    #@ new
        best = go[best, x]                                #@ note
        last[best] = i - size[best] + 1                   #@ note
        noted[last[best]] = best                          #@ note
        if i >= k - 1:                                    #@ count
            answer.append(found)                          #@ count
    return answer                                         #@ end
`,
        js: QUICK,
        java: `
import java.util.Arrays;

class Solution {
  static int[] mirrorsInView(String text, int k) {
    int n = text.length();
    int[] size = new int[n + 2], link = new int[n + 2];   //@ begin
    int[] last = new int[n + 2], way = new int[n + 2];    //@ begin
    int[] go = new int[26 * (n + 2)];                     //@ begin
    int[] noted = new int[n], answer = new int[n - k + 1];  //@ begin
    Arrays.fill(noted, 1);                                //@ begin
    size[0] = -1;                                         //@ begin
    int cards = 2, found = 0, left = 0, best = 1;

    for (int i = 0; i < n; i++) {
      if (i >= k) {
        int out = noted[left], inner = link[out];         //@ leave
        int p = left + size[out] - size[inner];           //@ hand
        if (size[inner] > 0) {                            //@ hand
          last[inner] = Math.max(last[inner], p);         //@ hand
          if (size[noted[p]] < size[inner]) noted[p] = inner;  //@ hand
        }
        if (last[out] == left) {                          //@ out
          go[way[out]] = 0;
          found--;
        }
        left++;
      }

      char c = text.charAt(i);
      while (i - size[best] - 1 < left || text.charAt(i - size[best] - 1) != c) {  //@ search
        best = link[best];                                //@ search
      }
      int step = 26 * best + c - 'a';
      if (go[step] == 0) {
        int inner = 1;                                    //@ new
        if (best > 0) {                                   //@ new
          inner = link[best];
          while (text.charAt(i - size[inner] - 1) != c) inner = link[inner];
          inner = go[26 * inner + c - 'a'];
        }
        size[cards] = size[best] + 2;                     //@ new
        link[cards] = inner;                              //@ new
        way[cards] = step;                                //@ new
        go[step] = cards++;                               //@ new
        found++;                                          //@ new
      }
      best = go[step];                                    //@ note
      last[best] = i - size[best] + 1;                    //@ note
      noted[last[best]] = best;                           //@ note
      if (i >= k - 1) answer[i - k + 1] = found;          //@ count
    }
    return answer;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> mirrorsInView(const string& text, int k) {
  const int n = text.size();
  vector<int> size(n + 2), link(n + 2), last(n + 2), way(n + 2);  //@ begin
  vector<int> go(26 * (n + 2)), noted(n, 1), answer;      //@ begin
  size[0] = -1;                                           //@ begin
  int cards = 2, found = 0, left = 0, best = 1;

  for (int i = 0; i < n; i++) {
    if (i >= k) {
      const int out = noted[left], inner = link[out];     //@ leave
      const int p = left + size[out] - size[inner];       //@ hand
      if (size[inner] > 0) {                              //@ hand
        last[inner] = max(last[inner], p);                //@ hand
        if (size[noted[p]] < size[inner]) noted[p] = inner;  //@ hand
      }
      if (last[out] == left) {                            //@ out
        go[way[out]] = 0;
        found--;
      }
      left++;
    }

    while (i - size[best] - 1 < left || text[i - size[best] - 1] != text[i]) {  //@ search
      best = link[best];                                  //@ search
    }
    const int step = 26 * best + text[i] - 'a';
    if (go[step] == 0) {
      int inner = 1;                                      //@ new
      if (best > 0) {                                     //@ new
        inner = link[best];
        while (text[i - size[inner] - 1] != text[i]) inner = link[inner];
        inner = go[26 * inner + text[i] - 'a'];
      }
      size[cards] = size[best] + 2;                       //@ new
      link[cards] = inner;                                //@ new
      way[cards] = step;                                  //@ new
      go[step] = cards++;                                 //@ new
      found++;                                            //@ new
    }
    best = go[step];                                      //@ note
    last[best] = i - size[best] + 1;                      //@ note
    noted[last[best]] = best;                             //@ note
    if (i >= k - 1) answer.push_back(found);              //@ count
  }
  return answer;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts a palindrome again at each place where it stands', js: MIDDLES({ box: '[]', add: 'seen.push(1)', count: 'seen.length' }) },
    { name: 'Never takes a palindrome out', js: plain.replace('last[out] === left', 'false') },
    { name: 'Takes the longest one at the left out in any case', js: plain.replace('last[out] === left', 'true') },
    { name: 'Leaves the way to a card that is gone', js: plain.replace('go[way[out]] = 0;', '') },
    { name: 'Does not hand the place on', js: plain.replace('if (size[inner] > 0) {', 'if (false) {') },
    { name: 'Looks only for palindromes with a letter in the middle', js: MIDDLES({ step: '2' }) },
  ],
  mistakes: [
    { title: 'Taking the longest one out without a look', text: 'The longest palindrome at the left edge is the only one that can be lost, but it does not have to be. If it stands once more further right, it still counts.', wrong: 'Takes the longest one at the left out in any case', shows: { text: 'onion', k: 4 } },
    { title: 'Places instead of palindromes', text: 'Each palindrome counts once for a view, however often it stands there. So it is not enough to add and take away the places at the two edges.', wrong: 'Counts a palindrome again at each place where it stands', shows: { text: 'anana', k: 4 } },
    { title: 'Nobody takes over the place', text: 'Only the longest palindrome at an end is noted. When it leaves, the next shorter one may still stand at its right end, and nobody has written that down. Hand the place on first, then ask whether the card can go.', wrong: 'Does not hand the place on', shows: { text: 'eels', k: 2 } },
    { title: 'The way to an old card', text: 'When a card goes, the entry that led to it has to be cleared. If it stays, the palindrome finds its old card when it comes in again, and nobody counts it as new.', wrong: 'Leaves the way to a card that is gone', shows: { text: 'pop', k: 2 } },
  ],
  questions: [
    { q: 'Why can a letter at the right bring only one new palindrome?', a: 'All palindromes that end at this letter lie at the right end of the longest one. A mirror in its middle shows each shorter one at its left end, where it stood one or more letters ago. So only the longest can be new. At the left edge the same mirror works the other way round.' },
    { q: 'Why does each card keep the way that led to it?', a: 'When a card goes, the card it grew from must forget it, or a later letter would find a palindrome that is no longer in view. The pair of card and letter names the entry to clear.' },
    { q: 'Can a card go while another one grew from it?', a: 'No. The other one is the same palindrome with one more letter on both sides. If it is in view, ours stands inside it, at least one place further right than the left edge, so it does not leave.' },
    { q: 'What if the window changes its width as it moves?', a: 'The same code works as long as both edges only move to the right. Letting a letter in and letting one out are two separate steps, and neither of them needs to know k.' },
  ],
  related: ['how-many-different-palindromes', 'different-pieces-while-a-text-grows', 'palindromes-around-every-middle', 'different-values-in-every-window'],
}
