const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const list = (names) => (names.length < 2 ? names.join() : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)
const timesOf = (letters) => { const many = new Map(); for (const c of letters) many.set(c, (many.get(c) ?? 0) + 1); return many }

// The row that is laid: pairs outside, the newest at both ends, and one place in the middle that stays where it is.
// `out` are the letters of the pairs from the middle outwards, `room` is how many pairs there will be in the end.
const laid = (out, room, middle = '', tone = {}) => {
  const n = out.length, whole = middle === null
  return {
    cells: [...[...out].reverse(), ...(whole ? [] : [middle]), ...out], shift: room - n,
    ids: [...range(0, n).reverse().map((i) => `left${i}`), ...(whole ? [] : ['middle']), ...range(0, n).map((i) => `right${i}`)], tone,
  }
}
const roomFor = (letters) => [...timesOf(letters).values()].reduce((sum, c) => sum + (c >> 1), 0)
const ends = (n) => (n ? [0, 2 * n] : [])

export default {
  rank: 681,
  title: 'Longest palindrome from given letters',
  also: ['longest palindrome', 'build the longest palindrome', 'longest palindrome by rearranging letters'],
  level: 'easy',
  sections: ['greedy'],
  tags: ['hash map', 'hash set', 'counting', 'greedy'],
  topics: ['hash-tables'],
  about: 'Lay the longest row that reads the same from both sides out of a heap of letters, and say how long it is.',

  task: [
    'A baker has letters made of dough on a tray, given as a text `letters`. She lays some of them in a row, and whoever reads this row backwards should get the same letters again, in the same order. Such a row is called a palindrome. It does not have to be a word.',
    'She may put the letters in any order and leave out as many as she likes. Return how many letters the longest row has. A capital letter and its small letter are different: `A` is no partner for `a`.',
  ],
  call: {
    name: 'longestMirrorRow',
    takes: { letters: { type: 'string', label: 'Letters', least: 1, upTo: 100000, most: 9, letters: 'a-zA-Z', lettersSay: 'only letters from a to z and A to Z' } },
    gives: 'int',
  },
  examples: [
    { in: { letters: 'bekabebe' }, out: 5, why: 'Such as ebkbe. There are three b and three e, but only two of each can stand opposite each other. One single letter fits in the middle.' },
    { in: { letters: 'otto' }, out: 4, why: 'All four letters can be used. No single one is left over, so there is none in the middle.' },
    { in: { letters: 'milk' }, out: 1, why: 'No letter comes twice. One letter alone reads the same from both sides.' },
    { in: { letters: 'Anna' }, out: 3, why: 'Such as nAn. A and a do not match, so only the two n can stand opposite each other.' },
  ],
  limits: [
    { is: '1 to 100,000 letters', so: 'The orders of so many letters cannot be tried. Already 20 different letters can be laid in more than 2 quintillion ways.' },
    { is: 'Small and capital letters, a to z and A to Z', met: ({ letters }) => /a/.test(letters) && /z/.test(letters) && /A/.test(letters) && /Z/.test(letters), so: 'There are only 52 different letters, so counting them needs hardly any memory.' },
  ],
  hints: [
    'Look at a finished row, such as ebkbe. What does each letter need on the other side? And which one is free of this?',
    'So letters are used in pairs. How many pairs do three e give, and what happens to the third?',
    'Once all pairs are laid, some letters may be left over, all different from each other. How many of them can still be used?',
  ],
  asks: {
    views: { letters: { type: 'row', label: 'letters on the tray' }, row: { type: 'row', label: 'a row', index: false } },
    *steps({ letters }) {
      const draw = (say, used, cells, tone) => ({ say, letters: { cells: letters, tone: { [tone ?? 'now']: used } }, row: { cells, tone: tone ? { [tone]: range(0, cells.length) } : {} } })
      yield draw('Eight letters lie on the tray. Some of them will be laid in a row, in any order.', [], '')
      yield draw('b e k reads k e b from the other side. That is something else, so this row does not count.', [0, 1, 2], 'bek', 'bad')
      yield draw('b e b reads the same from both sides. That is a palindrome with 3 letters.', [0, 1, 4], 'beb', 'good')
      yield draw('b b b b would be longer, but there are only three b on the tray.', [0, 4, 6], 'bbbb', 'bad')
      yield draw('e b k b e has 5 letters, and no palindrome from this tray is longer. The other letters stay on the tray.', [1, 0, 2, 4, 5], 'ebkbe', 'good')
      yield draw('Asked for is only the length: 5. The row itself need not be named, there can be several.', [1, 0, 2, 4, 5], 'ebkbe', 'good')
    },
  },
  cases: [
    { name: 'One letter', in: { letters: 'q' } },
    { name: 'Two equal letters', in: { letters: 'zz' } },
    { name: 'One letter many times, odd', in: { letters: 'aaaaaaa' } },
    { name: 'Three letters, three times each', in: { letters: 'abcabcabc' } },
    { name: 'Everything has a partner', in: { letters: 'xyzzyx' } },
    { name: 'Small and capital', in: { letters: 'aAbB' } },
    { name: 'A capital in the middle', in: { letters: 'ZaazZ' } },
    { name: 'Five and three', in: { letters: 'sssssttt' } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => ({ letters: r.word(n, n > 9 ? 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' : r.pick(['ab', 'abc', 'aAbB', 'abcdE'])) }),
  worst: (n) => ({ letters: 'x'.repeat(n) }),

  approaches: [
    {
      id: 'look-for-the-twin',
      name: 'Take a letter and look for its twin',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each letter the rest of the tray may have to be searched. Taking a letter out of a list also moves all letters behind it, up to n of them.',
      idea: [
        'In a palindrome each letter has an equal one opposite, at the same distance from the other end. Only the letter in the middle stands opposite itself.',
        'So take a letter from the tray and look for an equal one among the rest. If there is one, take it as well and lay the two at both ends. If not, put the letter aside. When the tray is empty, one of the letters put aside may go into the middle.',
      ],
      right: 'A palindrome of any kind consists of pairs and at most one letter in the middle. Here as many pairs are made as there can be: a letter is only put aside when no equal one is left, so of each kind at most one ends up there. More than all pairs and one middle is not possible.',
      use: 'By hand, with real letters. A program should count instead.',
      views: { rest: { type: 'row', label: 'rest: still on the tray', index: false }, row: { type: 'row', label: 'the row, pairs at both ends', index: false } },
      *steps({ letters }) {
        const rest = [...letters], ids = rest.map((_, i) => `t${i}`), out = [], aside = [], room = roomFor(letters)
        let pairs = 0
        const tray = (tone = {}) => ({ cells: rest, ids: [...ids], tone })
        yield { at: 'begin', say: `${count(rest.length, 'letter')} on the tray. The place in the middle of the row stays free for now.`, vars: { pairs }, rest: tray(), row: laid(out, room) }
        while (rest.length) {
          const last = rest.length - 1, letter = rest[last], twin = rest.slice(0, last).indexOf(letter)
          if (twin >= 0) yield { at: 'search', say: `Take the last letter, ${letter}. Another ${letter} is on the tray.`, vars: { pairs, letter }, rest: tray({ now: [last], good: [twin] }), row: laid(out, room) }
          else {
            yield { at: 'search', say: last ? `Take the last letter, ${letter}. No other ${letter} is left, so put it aside.` : `${letter} is the last one and has no twin. Put it aside.`, vars: { pairs, letter }, rest: tray({ bad: [last] }), row: laid(out, room) }
            aside.push(letter)
          }
          rest.pop(); ids.pop()
          if (twin < 0) continue
          rest.splice(twin, 1); ids.splice(twin, 1)
          out.push(letter)
          pairs++
          yield { at: 'pair', say: `Lay the two ${letter} at both ends of the row. The row has ${2 * pairs} letters now.`, vars: { pairs, letter }, rest: tray(), row: laid(out, room, '', { good: ends(pairs) }) }
        }
        const single = aside[0]
        if (single) yield { at: 'middle', say: aside.length > 1 ? `${list(aside)} were put aside. One of them may go into the middle, the others cannot be used.` : `Only ${single} was put aside. It goes into the middle.`, vars: { pairs }, rest: tray(), row: laid(out, room, single, { now: [pairs] }) }
        const length = 2 * pairs + (single ? 1 : 0)
        yield { at: 'end', say: `The row has ${count(length, 'letter')}.`, vars: { pairs, length }, rest: tray(), row: laid(out, room, single ?? null, { good: range(0, length) }) }
        return length
      },
      code: {
        python: `
def longest_mirror_row(letters):
    rest = list(letters)             #@ begin
    pairs = 0                        #@ begin
    while rest:
        letter = rest.pop()          #@ search
        if letter in rest:           #@ search
            rest.remove(letter)      #@ pair
            pairs += 1               #@ pair
    length = 2 * pairs
    if length < len(letters):
        length += 1                  #@ middle
    return length                    #@ end
`,
        js: `
function longestMirrorRow(letters) {
  const rest = [...letters];         //@ begin
  let pairs = 0;                     //@ begin
  while (rest.length) {
    const letter = rest.pop();       //@ search
    const twin = rest.indexOf(letter);   //@ search
    if (twin >= 0) {
      rest.splice(twin, 1);          //@ pair
      pairs++;                       //@ pair
    }
  }
  let length = 2 * pairs;
  if (length < letters.length) {
    length++;                        //@ middle
  }
  return length;                     //@ end
}
`,
        java: `
class Solution {
  static int longestMirrorRow(String letters) {
    StringBuilder rest = new StringBuilder(letters);   //@ begin
    int pairs = 0;                   //@ begin
    while (rest.length() > 0) {
      int last = rest.length() - 1;
      String letter = rest.substring(last);   //@ search
      rest.setLength(last);
      int twin = rest.indexOf(letter);   //@ search
      if (twin >= 0) {
        rest.deleteCharAt(twin);     //@ pair
        pairs++;                     //@ pair
      }
    }
    int length = 2 * pairs;
    if (length < letters.length()) {
      length++;                      //@ middle
    }
    return length;                   //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int longestMirrorRow(const string& letters) {
  string rest = letters;             //@ begin
  int pairs = 0;                     //@ begin
  while (!rest.empty()) {
    char letter = rest.back();       //@ search
    rest.pop_back();
    size_t twin = rest.find(letter); //@ search
    if (twin != string::npos) {
      rest.erase(twin, 1);           //@ pair
      pairs++;                       //@ pair
    }
  }
  int length = 2 * pairs;
  if (length < (int)letters.size()) {
    length++;                        //@ middle
  }
  return length;                     //@ end
}
`,
      },
    },
    {
      id: 'count-the-letters',
      name: 'Count each letter, use the even part',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk over the letters, then one look at each kind. There are at most 52 kinds, so the counts take the same small room for every tray.',
      idea: [
        'How the letters lie on the tray does not matter. Only the number of each kind does. Five s give two pairs, three t give one pair: always the even part of the number.',
        'Add up the even parts. If this is less than the number of all letters, something is left over, and one letter of that goes into the middle.',
      ],
      right: 'Of c equal letters, at most c / 2 pairs can be made, rounded down. All of them can be laid at once, because pairs do not get in each other’s way: each new one goes around the row that is there. A letter left over has no partner, and only the middle does without one.',
      use: 'When the counts are of use again, for example to lay the row itself.',
      views: { letters: { type: 'row', label: 'letters' }, many: { type: 'map', label: 'many: letter → how often' }, row: { type: 'row', label: 'the row, pairs at both ends', index: false } },
      *steps({ letters }) {
        const many = new Map(), out = [], room = roomFor(letters)
        yield { at: 'begin', say: 'First count how often each letter lies on the tray.', vars: {}, letters: { cells: letters }, many: { pairs: many }, row: laid(out, room) }
        for (const [i, c] of [...letters].entries()) {
          many.set(c, (many.get(c) ?? 0) + 1)
          yield { at: 'count', say: many.get(c) === 1 ? `${c} is there for the first time.` : `One more ${c}, that makes ${many.get(c)}.`, vars: {}, letters: { cells: letters, at: { i }, tone: { now: [i], kept: range(0, i) } }, many: { pairs: many, tone: { now: [c] } }, row: laid(out, room) }
        }
        let length = 0
        for (const [c, n] of many) {
          const even = n - (n % 2)
          for (let p = 0; p < even / 2; p++) out.push(c)
          length += even
          yield { at: 'pairs', say: even ? `${n} times ${c}: ${count(even / 2, 'pair')}, so ${even} letters are used${n % 2 ? ' and one is left over' : ''}. The row has ${length} letters.` : `${c} is there only once. That is no pair.`, vars: { length }, letters: { cells: letters }, many: { pairs: many, tone: { [even ? 'good' : 'bad']: [c] } }, row: laid(out, room, '', even ? { good: [...range(0, even / 2), ...range(2 * out.length + 1 - even / 2, 2 * out.length + 1)] } : {}) }
        }
        const odd = [...many].filter(([, n]) => n % 2).map(([c]) => c)
        if (length < letters.length) {
          length++
          yield { at: 'middle', say: `${length - 1} of ${letters.length} letters are used. ${odd.length === 1 ? `The ${odd[0]} that is left` : `One of those left over, such as ${odd[0]},`} goes into the middle.`, vars: { length }, letters: { cells: letters }, many: { pairs: many, tone: { now: [odd[0]] } }, row: laid(out, room, odd[0], { now: [out.length] }) }
        }
        yield { at: 'end', say: `The longest row has ${count(length, 'letter')}.`, vars: { length }, letters: { cells: letters }, many: { pairs: many }, row: laid(out, room, odd[0] ?? null, { good: range(0, length) }) }
        return length
      },
      code: {
        python: `
def longest_mirror_row(letters):
    many = {}                                    #@ begin
    for letter in letters:
        many[letter] = many.get(letter, 0) + 1   #@ count
    length = 0
    for c in many.values():
        length += c - c % 2                      #@ pairs
    if length < len(letters):
        length += 1                              #@ middle
    return length                                #@ end
`,
        js: `
function longestMirrorRow(letters) {
  const many = new Map();                        //@ begin
  for (const letter of letters) {
    many.set(letter, (many.get(letter) ?? 0) + 1);   //@ count
  }
  let length = 0;
  for (const c of many.values()) {
    length += c - c % 2;                         //@ pairs
  }
  if (length < letters.length) {
    length++;                                    //@ middle
  }
  return length;                                 //@ end
}
`,
        java: `
class Solution {
  static int longestMirrorRow(String letters) {
    int[] many = new int[128];                   //@ begin
    for (int i = 0; i < letters.length(); i++) {
      many[letters.charAt(i)]++;                 //@ count
    }
    int length = 0;
    for (int c : many) {
      length += c - c % 2;                       //@ pairs
    }
    if (length < letters.length()) {
      length++;                                  //@ middle
    }
    return length;                               //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int longestMirrorRow(const string& letters) {
  vector<int> many(128, 0);                      //@ begin
  for (char letter : letters) {
    many[letter]++;                              //@ count
  }
  int length = 0;
  for (int c : many) {
    length += c - c % 2;                         //@ pairs
  }
  if (length < (int)letters.size()) {
    length++;                                    //@ middle
  }
  return length;                                 //@ end
}
`,
      },
    },
    {
      id: 'waiting-letters',
      name: 'Keep the letters that wait for a twin',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each letter goes into the set or takes one out, a single step either way. The set never holds more than 52 letters.',
      idea: [
        'Pick up the letters one after the other. If an equal letter is waiting, the two are a pair and both are done. If not, the letter waits.',
        'In the end only letters without a twin are waiting, each kind at most once. All of them but one have to stay on the tray. So the length is the number of letters, minus those waiting, plus one if anybody waits.',
        'The surprise: you need no counts at all. The only thing that costs length is how many kinds occur an odd number of times.',
      ],
      right: 'After each step the set holds exactly the letters that have come an odd number of times so far: the first one goes in, the second takes it out, the third goes in again. So at the end it holds one letter for each odd kind, the ones that no pair can use.',
      use: 'The shortest way, in one walk. The same trick finds out whether a set of letters can be laid as a palindrome completely: at most one may be waiting.',
      views: { letters: { type: 'row', label: 'letters' }, waiting: { type: 'set', label: 'waiting: letters without a twin so far' }, row: { type: 'row', label: 'the row, pairs at both ends', index: false } },
      *steps({ letters }) {
        const waiting = new Set(), out = [], room = roomFor(letters), n = letters.length
        yield { at: 'begin', say: 'Nobody is waiting yet. The place in the middle of the row stays free until the end.', vars: { n }, letters: { cells: letters }, waiting: { cells: waiting }, row: laid(out, room) }
        for (const [i, c] of [...letters].entries()) {
          const row = (tone) => ({ cells: letters, at: { i }, tone: { gone: range(0, i), [tone]: [i] } })
          if (waiting.has(c)) {
            waiting.delete(c)
            out.push(c)
            yield { at: 'twin', say: `${c}: another ${c} is waiting. Both leave the tray and go to the two ends of the row.`, vars: { n, waiting: waiting.size }, letters: row('good'), waiting: { cells: waiting }, row: laid(out, room, '', { good: ends(out.length) }) }
          } else {
            waiting.add(c)
            yield { at: 'wait', say: `${c}: no ${c} is waiting, so this one waits for a twin.`, vars: { n, waiting: waiting.size }, letters: row('now'), waiting: { cells: waiting, tone: { now: [c] } }, row: laid(out, room) }
          }
        }
        const left = [...waiting], k = left.length
        if (!k) {
          yield { at: 'all', say: `Nobody is waiting. All ${n} letters are in the row, and the middle is not needed.`, vars: { n, waiting: 0 }, letters: { cells: letters }, waiting: { cells: waiting }, row: laid(out, room, null, { good: range(0, n) }) }
          return n
        }
        yield { at: 'middle', say: `${list(left)} ${k === 1 ? 'is' : 'are'} still waiting. One may go into the middle${k > 1 ? ', the others stay on the tray' : ''}: ${n} − ${k} + 1 = ${n - k + 1}.`, vars: { n, waiting: k, length: n - k + 1 }, letters: { cells: letters }, waiting: { cells: waiting, tone: { good: [left[0]], bad: left.slice(1) } }, row: laid(out, room, left[0], { good: range(0, 2 * out.length + 1) }) }
        return n - k + 1
      },
      code: {
        python: `
def longest_mirror_row(letters):
    waiting = set()                  #@ begin
    for letter in letters:
        if letter in waiting:
            waiting.remove(letter)   #@ twin
        else:
            waiting.add(letter)      #@ wait
    if not waiting:
        return len(letters)          #@ all
    return len(letters) - len(waiting) + 1   #@ middle
`,
        js: `
function longestMirrorRow(letters) {
  const waiting = new Set();         //@ begin
  for (const letter of letters) {
    if (waiting.has(letter)) {
      waiting.delete(letter);        //@ twin
    } else {
      waiting.add(letter);           //@ wait
    }
  }
  if (waiting.size === 0) {
    return letters.length;           //@ all
  }
  return letters.length - waiting.size + 1;   //@ middle
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestMirrorRow(String letters) {
    Set<Character> waiting = new HashSet<>();   //@ begin
    for (int i = 0; i < letters.length(); i++) {
      char letter = letters.charAt(i);
      if (waiting.contains(letter)) {
        waiting.remove(letter);      //@ twin
      } else {
        waiting.add(letter);         //@ wait
      }
    }
    if (waiting.isEmpty()) {
      return letters.length();       //@ all
    }
    return letters.length() - waiting.size() + 1;   //@ middle
  }
}
`,
        cpp: `
#include <string>
#include <unordered_set>
using namespace std;

int longestMirrorRow(const string& letters) {
  unordered_set<char> waiting;       //@ begin
  for (char letter : letters) {
    if (waiting.count(letter)) {
      waiting.erase(letter);         //@ twin
    } else {
      waiting.insert(letter);        //@ wait
    }
  }
  int n = letters.size(), left = waiting.size();
  if (left == 0) {
    return n;                        //@ all
  }
  return n - left + 1;               //@ middle
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes only the longest odd group and drops the other odd ones',
      js: `
function longestMirrorRow(letters) {
  const many = new Map();
  for (const c of letters) many.set(c, (many.get(c) ?? 0) + 1);
  let length = 0, longestOdd = 0;
  for (const c of many.values()) {
    if (c % 2 === 0) length += c;
    else longestOdd = Math.max(longestOdd, c);
  }
  return length + longestOdd;
}
`,
    },
    {
      name: 'Gives every odd group a place in the middle',
      js: `
function longestMirrorRow(letters) {
  const many = new Map();
  for (const c of letters) many.set(c, (many.get(c) ?? 0) + 1);
  let length = 0;
  for (const c of many.values()) length += Math.floor(c / 2) * 2 + (c % 2);
  return length;
}
`,
    },
    {
      name: 'Always adds one for the middle',
      js: `
function longestMirrorRow(letters) {
  const waiting = new Set();
  for (const c of letters) if (!waiting.delete(c)) waiting.add(c);
  return letters.length - waiting.size + 1;
}
`,
    },
    {
      name: 'Takes a capital and its small letter for a pair',
      js: `
function longestMirrorRow(letters) {
  const waiting = new Set();
  for (const c of letters.toLowerCase()) if (!waiting.delete(c)) waiting.add(c);
  return letters.length - waiting.size + (waiting.size ? 1 : 0);
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing out whole odd groups', text: 'Three b are not useless because three is odd. Two of them are a pair like any other, only the third is too many. Take the even part of every group.', wrong: 'Takes only the longest odd group and drops the other odd ones', shows: { letters: 'aaabbb' } },
    { title: 'More than one letter in the middle', text: 'A row has one middle. If two different letters are left over, one of them stays on the tray, however long the row is.', wrong: 'Gives every odd group a place in the middle', shows: { letters: 'xyyz' } },
    { title: 'A middle that nobody fills', text: 'If every letter has a partner, nothing is left for the middle. Then the length is just the number of letters. Add the one only if something is left over.', wrong: 'Always adds one for the middle', shows: { letters: 'abba' } },
    { title: 'Mixing small and capital letters', text: 'Here `A` and `a` are two different letters. If you turn everything into small letters first, pairs appear that do not exist.', wrong: 'Takes a capital and its small letter for a pair', shows: { letters: 'Bb' } },
  ],
  questions: [
    { q: 'How do I get the row itself, not only its length?', a: 'Write half of each group into a text, for example one e and one b. That is the left side. Then put a single letter if one is left over, and behind it the left side read backwards.' },
    { q: 'When can all letters be used?', a: 'When at most one letter occurs an odd number of times. With an even number of letters there is no odd one at all then, with an odd number exactly one.' },
    { q: 'Is this the same as the longest palindrome inside a text?', a: 'No. There the letters have to stay in their order, and you look for a stretch of the text. Here the letters lie in a heap and may be laid in any order, which makes it much easier.' },
    { q: 'Does it work for letters of any language?', a: 'Yes, with a map or a set. A list with 128 places is only enough for plain letters and signs. For all others, let the letter itself be the key. In C++ a `char` is only one byte, but é has two there, so use `u32string` and `char32_t`. In Java and JavaScript only rare letters and emoji take two places, and those can go wrong.' },
  ],
  related: ['longest-palindrome-inside-a-text', 'build-a-word-from-given-letters', 'palindrome-after-one-deletion', 'same-letters-in-another-order'],
}
