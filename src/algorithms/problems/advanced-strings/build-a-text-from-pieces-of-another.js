const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const SMALL = 'abcdefghijklmnopqrstuvwxyz'
const times = (n) => `${n} ${n === 1 ? 'paste' : 'pastes'}`

// The longest run of `message` from `at` on that stands in `page`, and the first place where it does
function longest(page, message, at) {
  let size = 0
  while (at + size < message.length && page.includes(message.slice(at, at + size + 1))) size++
  return [size, page.indexOf(message.slice(at, at + size))]
}
const sortedEndings = (page) => range(0, page.length).sort((a, b) => (page.slice(a) < page.slice(b) ? -1 : 1))

export default {
  rank: 6014,
  title: 'Build a text from pieces of another',
  known: ['suffix array'],
  also: ['fewest substrings of s that form t', 'concatenate substrings of one string to make another', 'greedy longest match with a suffix array'],
  level: 'hard',
  sections: ['greedy', 'strings'],
  parts: { 'advanced-strings': 'suffix-array-and-aho-corasick', greedy: 'interval-scheduling', strings: 'pattern-search' },
  tags: ['suffix array', 'greedy', 'binary search', 'string matching'],
  topics: ['searching'],
  about: 'The keyboard is broken, but the mouse still copies and pastes. How often do you have to paste until a new message stands there?',

  task: [
    'Your keyboard is broken. With the mouse you can still mark any run of neighbouring letters on an old `page`, copy it, and paste it behind what you have so far. The page itself does not change, and the same letters may be copied again and again.',
    'Return the smallest number of pastes after which the new `message` stands there, letter for letter. If that is not possible, because a letter of the message is nowhere on the page, return -1.',
  ],
  call: {
    name: 'fewestPastes',
    takes: {
      page: { type: 'string', label: 'Old page', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      message: { type: 'string', label: 'New message', least: 1, upTo: 100000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' },
    },
    gives: 'int',
  },
  examples: [
    { in: { page: 'papertape', message: 'pepper' }, out: 3, why: '“pe”, “p” and “per” stand on the page. Two pastes are not enough, because no piece with “pp” in it stands there.' },
    { in: { page: 'cocoa', message: 'coacoco' }, out: 2, why: 'First “coa” from the end of the page, then “coco” from its beginning. Pieces may be taken in any order.' },
    { in: { page: 'papertape', message: 'taped' }, out: -1, why: 'There is no d on the page.' },
  ],
  limits: [
    { is: 'Page and message: 1 to 100,000 letters each', so: 'Trying every beginning on the page for every piece can take 10 billion comparisons.' },
  ],
  hints: [
    'How long should the first piece be? Compare a short one with the longest one that is possible. What is left of the message in both cases?',
    'So each piece is as long as it can be. Now it has to be found quickly. Every piece of the page is the beginning of one of its endings.',
    'Sort all endings of the page like words. Those that begin with the piece you have so far stand side by side. What happens to this range of lines when the next letter of the message is added?',
  ],
  asks: {
    views: { page: { type: 'row', label: 'old page' }, message: { type: 'row', label: 'new message', index: false } },
    *steps({ page, message }) {
      const show = (say, from, to, at, size, tone = 'good') => ({ say, page: { cells: page, tone: size ? { [tone]: range(from, from + size) } : {} }, message: { cells: message, tone: { kept: range(0, at), [to ? 'good' : 'bad']: range(at, at + (to ?? 2)) } } })
      yield { say: 'The message “pepper” has to be put together from runs of letters on the page.', page: { cells: page }, message: { cells: message } }
      yield show('“pe” stands on the page. The first paste.', 2, 2, 0, 2)
      yield show('“pp” stands nowhere on the page, so no single paste brings both of them.', 0, null, 2, 0)
      yield show('So one p is pasted alone.', 0, 1, 2, 1)
      yield show('“per” comes in one piece. Three pastes, and fewer are not possible: return 3.', 2, 3, 3, 3)
    },
  },
  hidden: [
    { name: 'One letter each', in: { page: 'q', message: 'q' }, breaks: 'Counting only the cuts between pieces. One piece has no cut, but it has to be pasted as well.', catches: ['Forgets the last piece'] },
    { name: 'A letter is missing at the end', in: { page: 'copper', message: 'peppery' }, breaks: 'Going on with the next letter, or returning what was counted so far. There is no y on the page: -1.', catches: ['Counts a missing letter as a piece'] },
    { name: 'The same piece again', in: { page: 'ha', message: 'hahaha' }, breaks: 'Counting different pieces. “ha” is pasted three times, and each time counts.', catches: ['Counts each piece only once'] },
    { name: 'Further back it goes on longer', in: { page: 'lilac', message: 'lac' }, breaks: 'Staying at the first l of the page. From there only “l” fits, and from the second l on the whole message.', catches: ['Stays at the first place that begins right'] },
    { name: 'Gaps are not allowed', in: { page: 'melon', message: 'mln' }, breaks: 'Picking single letters in the order of the page. Each of the three has to be pasted by itself, because no two are neighbours.', catches: ['Skips letters of the page'] },
    { name: 'The longest piece is a trap', in: { page: 'ottto', message: 'totto' }, breaks: 'Beginning with the longest piece of all. “ott” leaves a t and an o alone, but “to” and “tto” are enough.', catches: ['Begins with the longest piece of all'] },
    { name: 'The same trap once more', in: { page: 'papaa', message: 'aapap' }, breaks: 'Taking “apa” first, because it is as long as any other. It leaves one a in front and one p behind: three pieces, and “aa” and “pap” are two.', catches: ['Begins with the longest piece of all'] },
    { name: 'The page is used up to its end', in: { page: 'noon', message: 'onnoon' }, breaks: 'Reading on behind the end of the page. “on” and “noon” end exactly there.', catches: ['Stays at the first place that begins right'] },
    { name: '200 letters of three kinds', size: 200, make: (r, n) => ({ page: r.word(n, 'abc'), message: r.word(n, 'abc') }), breaks: 'Every way of choosing that is not the longest piece each time. Some dozen pieces with 3 to 7 letters are needed.', catches: ['Stays at the first place that begins right', 'Begins with the longest piece of all'] },
    { name: 'A short page, a long message', size: 100000, make: (r, n) => ({ page: 'ab', message: 'ba'.repeat(n).slice(0, n) }), want: ({ message }) => (message.length >> 1) + 1, breaks: 'Taking “ba” for a piece of the page. First a b alone, then “ab” again and again, and with an even length an a at the end.', catches: ['Counts each piece only once'] },
    { name: 'Largest size, the letters in blocks', size: 100000, make: (r, n) => { const each = Math.ceil(n / 26); return { page: [...SMALL].map((c) => c.repeat(each)).join('').slice(0, n), message: [...SMALL.slice(0, Math.ceil(n / each))].reverse().join('').repeat(n).slice(0, n) } }, want: ({ message }) => message.length, breaks: 'Searching the whole page for every piece. Here each letter is a piece of its own, and 100,000 searches are needed.', catches: ['try-every-beginning'] },
    { name: 'Largest size, one long run', size: 100000, make: (r, n) => { const k = Math.min(400, n >> 1); return { page: `${'a'.repeat(n - 1)}b`, message: `${'a'.repeat(k)}b`.repeat(n).slice(0, n) } }, want: ({ message }) => Math.ceil(message.length / (message.indexOf('b') + 1)), breaks: 'Comparing 400 equal letters at each place of the page before the b shows that it was the wrong one.', catches: ['try-every-beginning'] },
    { name: 'Largest size, letters by chance', size: 100000, make: 'random', breaks: 'Searching with a scan. Most pieces have 3 or 4 letters, so about 30,000 of them are needed.', catches: ['try-every-beginning: python'], near: ['try-every-beginning: js, java, cpp'] },
    { name: 'Largest size, a few changed letters', size: 100000, make: (r, n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; const text = [...b.slice(0, n)], page = text.join(''); for (let i = 0; i < 300; i++) { const k = r.int(0, n - 1); text[k] = text[k] === 'a' ? 'b' : 'a' } return { page, message: text.join('') } }, breaks: 'Sorting or comparing endings letter by letter. This page repeats itself at many distances, and most pieces are hundreds of letters long.', near: ['try-every-beginning'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n <= 8) return { page: r.word(n, r.pick(['ab', 'abc', 'abc'])), message: r.word(r.int(1, 8), r.pick(['ab', 'ab', 'abc'])) }
    return { page: r.word(n, SMALL), message: r.word(n, SMALL) }
  },
  worst: (n) => { const k = Math.max(1, Math.min(20, n >> 2)); return { page: `${'a'.repeat(n - 1)}b`, message: `${'a'.repeat(k)}b`.repeat(n).slice(0, n) } },

  approaches: [
    {
      id: 'try-every-beginning',
      name: 'Try every beginning on the page for each piece',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each piece all n places of the page are tried, and at each one up to as many letters are compared as the piece is long. The pieces together have m letters, so 100,000 and 100,000 can mean 10 billion comparisons.',
      idea: [
        'Make each piece as long as possible. To find it, go to every place of the page and count how far the message agrees from there.',
        'The largest of these numbers is the length of the piece. Move on in the message by this length. If even the next letter agrees nowhere, the answer is -1.',
      ],
      right: 'Take any way to paste the message and compare it with this one. The first piece here reaches at least as far as theirs. Where their second piece begins earlier than ours, cut off its front: what is left still stands on the page. So after each paste this way is never behind, and it cannot need more pastes.',
      use: 'For a page and a message of a few thousand letters. Nothing has to be prepared.',
      views: { page: { type: 'row', label: 'page' }, message: { type: 'row', label: 'message', index: false }, agree: { type: 'row', label: 'letters that agree from each place on', index: false } },
      *steps({ page, message }) {
        const n = page.length, m = message.length
        let at = 0, pastes = 0
        yield { at: 'begin', say: 'Nothing is pasted yet. The next piece begins at the first letter.', vars: { pastes }, page: { cells: page }, message: { cells: message, at: { at } }, agree: { cells: Array(n).fill('') } }
        while (at < m) {
          const agree = range(0, n).map((start) => { let k = 0; while (start + k < n && at + k < m && page[start + k] === message[at + k]) k++; return k })
          const longest = Math.max(...agree), from = agree.indexOf(longest)
          if (!longest) {
            yield { at: ['search', 'none'], say: `${message[at]} stands nowhere on the page. The message cannot be made: -1.`, vars: { pastes, longest }, page: { cells: page, tone: {} }, message: { cells: message, at: { at }, tone: { kept: range(0, at), bad: [at] } }, agree: { cells: agree, tone: {} } }
            return -1
          }
          pastes++
          const piece = message.slice(at, at + longest), some = agree.filter((k) => k === longest).length
          yield { at: ['search', 'paste'], say: `From ${message[at]} on, ${longest === 1 ? '1 letter agrees' : `${longest} letters agree`} at best${some > 1 ? `, at ${some} places` : ''}. Paste ${quote(piece)}.`, vars: { pastes, longest }, page: { cells: page, tone: { good: range(from, from + longest) } }, message: { cells: message, at: { at }, tone: { kept: range(0, at), good: range(at, at + longest) } }, agree: { cells: agree, tone: { now: [from] } } }
          at += longest
        }
        yield { at: 'end', say: `The whole message stands there after ${times(pastes)}.`, vars: { pastes }, page: { cells: page, tone: {} }, message: { cells: message, at: {}, tone: { kept: range(0, m) } }, agree: { cells: Array(n).fill(''), tone: {} } }
        return pastes
      },
      code: {
        python: `
def fewest_pastes(page, message):
    n, m = len(page), len(message)
    at = pastes = 0                                       #@ begin
    while at < m:
        longest = 0                                       #@ search
        for start in range(n):                            #@ search
            k = 0                                         #@ search
            while start + k < n and at + k < m and page[start + k] == message[at + k]:
                k += 1
            longest = max(longest, k)                     #@ search
        if longest == 0:
            return -1                                     #@ none
        at += longest                                     #@ paste
        pastes += 1                                       #@ paste
    return pastes                                         #@ end
`,
        js: `
function fewestPastes(page, message) {
  const n = page.length, m = message.length;
  let at = 0, pastes = 0;                                 //@ begin
  while (at < m) {
    let longest = 0;                                      //@ search
    for (let start = 0; start < n; start++) {             //@ search
      let k = 0;                                          //@ search
      while (start + k < n && at + k < m && page[start + k] === message[at + k]) k++;
      if (k > longest) longest = k;                       //@ search
    }
    if (longest === 0) return -1;                         //@ none
    at += longest;                                        //@ paste
    pastes++;                                             //@ paste
  }
  return pastes;                                          //@ end
}
`,
        java: `
class Solution {
  static int fewestPastes(String page, String message) {
    char[] p = page.toCharArray(), t = message.toCharArray();
    int n = p.length, m = t.length, at = 0, pastes = 0;   //@ begin
    while (at < m) {
      int longest = 0;                                    //@ search
      for (int start = 0; start < n; start++) {           //@ search
        int k = 0;                                        //@ search
        while (start + k < n && at + k < m && p[start + k] == t[at + k]) k++;
        longest = Math.max(longest, k);                   //@ search
      }
      if (longest == 0) return -1;                        //@ none
      at += longest;                                      //@ paste
      pastes++;                                           //@ paste
    }
    return pastes;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int fewestPastes(const string& page, const string& message) {
  const int n = page.size(), m = message.size();
  int at = 0, pastes = 0;                                 //@ begin
  while (at < m) {
    int longest = 0;                                      //@ search
    for (int start = 0; start < n; start++) {             //@ search
      int k = 0;                                          //@ search
      while (start + k < n && at + k < m && page[start + k] == message[at + k]) k++;
      longest = max(longest, k);                          //@ search
    }
    if (longest == 0) return -1;                          //@ none
    at += longest;                                        //@ paste
    pastes++;                                             //@ paste
  }
  return pastes;                                          //@ end
}
`,
      },
    },
    {
      id: 'narrow-the-sorted-endings',
      name: 'Narrow a range of sorted endings',
      time: 'O(n log² n + m log n)', space: 'O(n)',
      cost: 'Sorting the endings takes up to 17 rounds for 100,000 letters, each one a sort of plain numbers. After that every letter of the message costs two searches by halving, at most 34 looks at the page.',
      idea: [
        'Each piece of the page is the beginning of one of its endings. Sort all endings like words: those that begin with the same piece stand directly below each other.',
        'Keep the range of lines that begin with the piece you have so far. At the start that is every line. With the next letter of the message only the lines stay that have this letter in the next column. Inside the range this column is in order, so halving finds the first and the last of them.',
        'When no line is left, the piece cannot be made longer. Count a paste, take all lines again and begin a new piece with this letter. If one single letter finds no line, it is not on the page.',
        'The sorting goes in rounds. After the first one the lines are in order by a single letter, then by 2, by 4, by 8. Each round puts two numbers it already has into one, the rank of the front half and that of the half behind it.',
      ],
      right: 'The lines in the range agree in all letters of the piece and are in order, so the column behind it is in order as well. The range therefore holds exactly the places where the piece stands, and it gets empty only when the longer piece stands nowhere. Each piece is as long as possible, and that is best: in any other way the pieces reach no further after the same number of pastes, and a piece that lost its front still stands on the page.',
      use: 'When one long text is searched for many pieces, or for pieces whose length is not known before. The sorted endings are made once.',
      views: { message: { type: 'row', label: 'message', index: false }, lines: { type: 'grid', look: 'table', label: 'sorted endings of the page' } },
      *steps({ page, message }) {
        const n = page.length, order = sortedEndings(page), wide = n
        const rows = order.map((i) => [...page.slice(i), ...Array(wide).fill('')].slice(0, wide)), left = order.map(String)
        let low = 0, high = n, size = 0, pastes = 1
        const grid = (tone) => ({ rows, left, tone })
        const box = (from, to, a, b) => range(from, to).flatMap((line) => range(a, b).map((c) => [line, c]))
        const held = () => ({ good: box(low, high, 0, size), gone: range(0, n).filter((line) => line < low || line >= high).flatMap((line) => range(0, n - order[line]).map((c) => [line, c])) })
        yield { at: 'sort', say: 'All endings of the page in dictionary order. In front stands the place where each begins, counted from 0.', vars: {}, message: { cells: message }, lines: grid({}) }
        yield { at: 'begin', say: 'The first piece is still empty, so every line is possible.', vars: { size, pastes }, message: { cells: message }, lines: grid({}) }
        for (let i = 0; i < message.length; i++) {
          const letter = message[i], narrowed = () => range(low, high).filter((line) => page[order[line] + size] === letter)
          let next = narrowed()
          const from = i - size
          if (!next.length && size) {
            const piece = message.slice(from, i)
            pastes++
            size = 0; low = 0; high = n
            yield { at: ['narrow', 'paste'], say: `No line goes on with ${letter}. Paste ${quote(piece)} and open all lines again for the next piece.`, vars: { size, pastes }, message: { cells: message, tone: { kept: range(0, i), bad: [i] } }, lines: grid({}) }
            next = narrowed()
          }
          if (!next.length) {
            yield { at: ['narrow', 'none'], say: `No line begins with ${letter}. It is not on the page, so the message cannot be made: -1.`, vars: { size, pastes }, message: { cells: message, tone: { kept: range(0, i), bad: [i] } }, lines: grid({}) }
            return -1
          }
          low = next[0]; high = next.at(-1) + 1; size++
          const piece = message.slice(i + 1 - size, i + 1)
          yield { at: ['narrow', 'keep'], say: high - low === 1 ? `Only one line begins with ${quote(piece)}.` : `${high - low} lines begin with ${quote(piece)}.`, vars: { size, pastes }, message: { cells: message, tone: { kept: range(0, i + 1 - size), good: range(i + 1 - size, i + 1) } }, lines: grid(held()) }
        }
        yield { at: 'end', say: `The message is at its end, and ${quote(message.slice(message.length - size))} is the last piece. That makes ${times(pastes)}.`, vars: { pastes }, message: { cells: message, tone: { kept: range(0, message.length) } }, lines: grid(held()) }
        return pastes
      },
      code: {
        python: `
def sorted_endings(page):
    n, half = len(page), 0
    rank = [ord(letter) for letter in page]
    while True:
        after = rank[half:] + [0] * half if half else [0] * n
        keys = [a * (n + 200) + b for a, b in zip(rank, after)]
        order = sorted(range(n), key=keys.__getitem__)
        count, before = 0, -1
        for i in order:
            if keys[i] != before:
                count, before = count + 1, keys[i]
            rank[i] = count
        if count == n:
            return order
        half = max(1, 2 * half)

def fewest_pastes(page, message):
    n, order = len(page), sorted_endings(page)            #@ sort
    codes = [ord(letter) for letter in page] + [0]

    def first(low, high, size, code):
        while low < high:
            middle = (low + high) // 2
            if codes[min(n, order[middle] + size)] < code:
                low = middle + 1
            else:
                high = middle
        return low

    low, high, size, pastes = 0, n, 0, 1                  #@ begin
    for letter in message:
        code = ord(letter)
        start = first(low, high, size, code)              #@ narrow
        end = first(start, high, size, code + 1)          #@ narrow
        if start == end and size > 0:                     #@ narrow
            size, pastes = 0, pastes + 1                  #@ paste
            start = first(0, n, 0, code)                  #@ paste
            end = first(start, n, 0, code + 1)            #@ paste
        if start == end:
            return -1                                     #@ none
        low, high, size = start, end, size + 1            #@ keep
    return pastes                                         #@ end
`,
        js: `
function sortedEndings(page) {
  const n = page.length, keys = new Float64Array(n), packed = new Float64Array(n);
  const rank = Int32Array.from(page, (letter) => letter.charCodeAt(0));
  const order = new Int32Array(n);
  for (let half = 0, count = 0; count < n; half = Math.max(1, 2 * half)) {
    for (let i = 0; i < n; i++) {
      const after = half && i + half < n ? rank[i + half] : 0;
      keys[i] = rank[i] * (n + 200) + after;
      packed[i] = keys[i] * n + i;
    }
    packed.sort();
    count = 0;
    for (let line = 0, before = -1; line < n; line++) {
      const i = packed[line] % n;
      if (keys[i] !== before) count++;
      before = keys[i];
      order[line] = i;
      rank[i] = count;
    }
  }
  return order;
}

function fewestPastes(page, message) {
  const n = page.length, order = sortedEndings(page);     //@ sort
  const codes = new Uint8Array(n + 1);
  for (let i = 0; i < n; i++) codes[i] = page.charCodeAt(i);

  const first = (low, high, size, code) => {
    while (low < high) {
      const middle = (low + high) >> 1;
      if (codes[Math.min(n, order[middle] + size)] < code) low = middle + 1;
      else high = middle;
    }
    return low;
  };

  let low = 0, high = n, size = 0, pastes = 1;            //@ begin
  for (const letter of message) {
    const code = letter.charCodeAt(0);
    let start = first(low, high, size, code);             //@ narrow
    let end = first(start, high, size, code + 1);         //@ narrow
    if (start === end && size > 0) {                      //@ narrow
      size = 0;                                           //@ paste
      pastes++;                                           //@ paste
      start = first(0, n, 0, code);                       //@ paste
      end = first(start, n, 0, code + 1);                 //@ paste
    }
    if (start === end) return -1;                         //@ none
    low = start;                                          //@ keep
    high = end;                                           //@ keep
    size++;                                               //@ keep
  }
  return pastes;                                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] sortedEndings(String page) {
    int n = page.length();
    int[] rank = page.chars().toArray(), order = new int[n];
    long[] keys = new long[n], packed = new long[n];
    for (int half = 0, count = 0; count < n; half = Math.max(1, 2 * half)) {
      for (int i = 0; i < n; i++) {
        int after = half > 0 && i + half < n ? rank[i + half] : 0;
        keys[i] = (long) rank[i] * (n + 200) + after;
        packed[i] = keys[i] * n + i;
      }
      Arrays.sort(packed);
      count = 0;
      long before = -1;
      for (int line = 0; line < n; line++) {
        int i = (int) (packed[line] % n);
        if (keys[i] != before) count++;
        before = keys[i];
        order[line] = i;
        rank[i] = count;
      }
    }
    return order;
  }

  static int first(String page, int[] order, int low, int high, int size, int code) {
    while (low < high) {
      int middle = (low + high) / 2, at = order[middle] + size;
      if ((at < page.length() ? page.charAt(at) : 0) < code) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  static int fewestPastes(String page, String message) {
    int n = page.length();
    int[] order = sortedEndings(page);                    //@ sort
    int low = 0, high = n, size = 0, pastes = 1;          //@ begin
    for (char code : message.toCharArray()) {
      int start = first(page, order, low, high, size, code);  //@ narrow
      int end = first(page, order, start, high, size, code + 1);  //@ narrow
      if (start == end && size > 0) {                     //@ narrow
        size = 0;                                         //@ paste
        pastes++;                                         //@ paste
        start = first(page, order, 0, n, 0, code);        //@ paste
        end = first(page, order, start, n, 0, code + 1);  //@ paste
      }
      if (start == end) return -1;                        //@ none
      low = start;                                        //@ keep
      high = end;                                         //@ keep
      size++;                                             //@ keep
    }
    return pastes;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> sortedEndings(const string& page) {
  const int n = page.size();
  vector<int> rank(page.begin(), page.end()), order(n);
  vector<pair<long long, int>> keys(n);
  for (int half = 0, count = 0; count < n; half = max(1, 2 * half)) {
    for (int i = 0; i < n; i++) {
      int after = half > 0 && i + half < n ? rank[i + half] : 0;
      keys[i] = {(long long)rank[i] * (n + 200) + after, i};
    }
    sort(keys.begin(), keys.end());
    count = 0;
    long long before = -1;
    for (int line = 0; line < n; line++) {
      auto [key, i] = keys[line];
      if (key != before) count++;
      before = key;
      order[line] = i;
      rank[i] = count;
    }
  }
  return order;
}

int fewestPastes(const string& page, const string& message) {
  const int n = page.size();
  const vector<int> order = sortedEndings(page);          //@ sort
  auto first = [&](int low, int high, int size, int code) {
    while (low < high) {
      int middle = (low + high) / 2, at = order[middle] + size;
      if ((at < n ? page[at] : 0) < code) low = middle + 1;
      else high = middle;
    }
    return low;
  };

  int low = 0, high = n, size = 0, pastes = 1;            //@ begin
  for (char code : message) {
    int start = first(low, high, size, code);             //@ narrow
    int end = first(start, high, size, code + 1);         //@ narrow
    if (start == end && size > 0) {                       //@ narrow
      size = 0;                                           //@ paste
      pastes++;                                           //@ paste
      start = first(0, n, 0, code);                       //@ paste
      end = first(start, n, 0, code + 1);                 //@ paste
    }
    if (start == end) return -1;                          //@ none
    low = start;                                          //@ keep
    high = end;                                           //@ keep
    size++;                                               //@ keep
  }
  return pastes;                                          //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Stays at the first place that begins right',
      js: `
function fewestPastes(page, message) {
  let at = 0, pastes = 0;
  while (at < message.length) {
    let from = page.indexOf(message[at]);
    if (from < 0) return -1;
    while (from < page.length && at < message.length && page[from] === message[at]) { from++; at++; }
    pastes++;
  }
  return pastes;
}
`,
    },
    {
      name: 'Skips letters of the page',
      js: `
function fewestPastes(page, message) {
  let at = 0, pastes = 0;
  while (at < message.length) {
    const before = at;
    for (const letter of page) if (letter === message[at]) at++;
    if (at === before) return -1;
    pastes++;
  }
  return pastes;
}
`,
    },
    {
      name: 'Counts a missing letter as a piece',
      js: `
function fewestPastes(page, message) {
  let at = 0, pastes = 0;
  while (at < message.length) {
    let size = 1;
    while (at + size < message.length && page.includes(message.slice(at, at + size + 1))) size++;
    at += size;
    pastes++;
  }
  return pastes;
}
`,
    },
    {
      name: 'Counts each piece only once',
      js: `
function fewestPastes(page, message) {
  const pieces = new Set();
  let at = 0;
  while (at < message.length) {
    let size = 0;
    while (at + size < message.length && page.includes(message.slice(at, at + size + 1))) size++;
    if (size === 0) return -1;
    pieces.add(message.slice(at, at + size));
    at += size;
  }
  return pieces.size;
}
`,
    },
    {
      name: 'Begins with the longest piece of all',
      js: `
function fewestPastes(page, message) {
  for (const letter of message) if (!page.includes(letter)) return -1;
  const cut = (text) => {
    for (let size = text.length; size > 0; size--) {
      for (let at = 0; at + size <= text.length; at++) {
        if (page.includes(text.slice(at, at + size))) return cut(text.slice(0, at)) + 1 + cut(text.slice(at + size));
      }
    }
    return 0;
  };
  return cut(message);
}
`,
    },
    {
      name: 'Forgets the last piece',
      js: `
function fewestPastes(page, message) {
  let piece = '', pastes = 0;
  for (const letter of message) {
    if (!page.includes(letter)) return -1;
    if (page.includes(piece + letter)) piece += letter;
    else { pastes++; piece = letter; }
  }
  return pastes;
}
`,
    },
  ],
  mistakes: [
    { title: 'Staying where the first letter was found', text: 'The next letter may stand at many places of the page, and only some of them go on like the message. So look at all of them, and keep the one that agrees for longest.', wrong: 'Stays at the first place that begins right', shows: { page: 'teatime', message: 'time' } },
    { title: 'Beginning with the longest piece of all', text: 'It looks tempting to take the longest run that the two texts share and to fill the gaps afterwards. Such a run can cut two good pieces in the middle, and both rests have to be pasted alone.', wrong: 'Begins with the longest piece of all', shows: { page: 'uhhhu', message: 'huhhu' } },
    { title: 'Forgetting the last piece', text: 'If a paste is counted when a piece breaks off, the last one is never counted, because the message just ends. Count it at the beginning of a piece, or add one behind the loop.', wrong: 'Forgets the last piece', shows: { page: 'rainbow', message: 'bow' } },
    { title: 'Narrowing to nothing without noticing', text: 'When no line has the next letter, the range is empty, and it stays empty for every letter after it. Ask for it after each letter. If the piece had only this one letter, the answer is -1, else a new piece begins with the same letter.' },
  ],
  questions: [
    { q: 'Why is the longest piece each time the best choice?', a: 'A longer first piece leaves a shorter rest, and the rest is an ending of the other rest. Whatever pieces somebody uses for the longer rest, the same ones, cut off in front, make the shorter one. So it never costs more.' },
    { q: 'Could I try the lengths by halving instead?', a: 'Yes. If a piece stands on the page, each beginning of it does too, so the length can be found by halving. Each test then has to say whether a run stands on the page, by a search in the sorted endings. That takes one more factor of log n.' },
    { q: 'Is there a way without the log?', a: 'Yes, the machine of all pieces of a text, called suffix automaton. It has one arrow for each letter that may follow. Walk along the arrows with the message, and when there is none, count a paste and begin at the start again. It needs more room for its arrows.' },
    { q: 'Where is this used?', a: 'In programs that pack files. They replace a run of letters that stood there before by two numbers, the place and the length. The fewer pieces, the smaller the file.' },
  ],
  related: ['find-a-word-in-the-sorted-endings', 'sort-all-endings-of-a-text', 'cover-a-line-with-few-pieces', 'shorten-a-text-with-a-growing-word-list', 'different-pieces-while-a-text-grows'],
}
