const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (s) => `“${s}”`
const both = (left, right, size) => ({ left: range(left, left + size), right: range(right - size, right) })
// All sizes of equal pieces at both ends of the part from left to right
const pairs = (text, left, right) => range(1, Math.floor((right - left) / 2) + 1).filter((size) => text.slice(left, left + size) === text.slice(right - size, right))

export default {
  rank: 594,
  title: 'Same pieces from both ends',
  known: ['chunked palindrome'],
  also: ['longest chunked palindrome decomposition', 'greedy with rolling hash'],
  level: 'medium',
  tags: ['greedy', 'rolling hash', 'two pointers', 'dynamic programming'],
  topics: ['hash-tables'],
  about: 'Cut a text into as many pieces as possible so that first and last agree, second and second last, and so on.',

  task: [
    'Two people paint a line of letters on a long wall with stencils. One begins at the front, the other at the end. Both use the same stencil at the same time, then both take the next one, until they meet in the middle. A piece that is left over there is painted by one of them alone.',
    'You get the line as a `text`. Return the largest number of pieces into which it can be cut in this way. The first piece has to be equal to the last one, the second to the second last, and so on. A text that cannot be cut is one piece.',
  ],
  call: {
    name: 'mostPieces',
    takes: { text: { type: 'string', label: 'Text', least: 1, upTo: 50000, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { text: 'cocoacoco' }, out: 5, why: 'Cut it into co, co, a, co and co. With “coco” as the first piece there would be only three.' },
    { in: { text: 'entente' }, out: 5, why: 'The pieces are e, nt, e, nt and e. The one in the middle has no partner.' },
    { in: { text: 'hotshot' }, out: 3, why: 'The pieces are hot, s and hot. No shorter piece stands at both ends.' },
    { in: { text: 'tomtom' }, out: 2, why: '“tom” twice, and nothing is left in the middle.' },
  ],
  limits: [
    { is: '1 to 50,000 letters from a to z', so: 'There can be 25,000 pairs of pieces, and the first pair can be 25,000 letters long. Comparing every length letter by letter takes some hundred million steps.' },
  ],
  hints: [
    'Which lengths are possible for the first piece? For each of them the rest in the middle is the same question again.',
    'Say “on” fits at both ends of a text, and “onion” fits too. Look at how “onion” begins and how it ends. Can it be better to take the longer one?',
    'So take the shortest pair each time. When you try the next length, one letter joins each of the two pieces. Can you keep a number for each piece that tells at once whether they are equal?',
  ],
  asks: {
    views: { text: { type: 'row', label: 'text' }, piece: { type: 'row', label: 'number of the piece, from outside', index: false } },
    *steps({ text }) {
      const n = text.length, numbers = (ends) => range(0, n).map((i) => { const k = Math.min(i, n - 1 - i); return ends.findIndex((e) => k < e) + 1 || ends.length + 1 })
      yield { say: 'Cut the text into pieces. The first has to be like the last, the second like the second last.', text: { cells: text }, piece: { cells: Array(n).fill('') } }
      yield { say: 'This works: “coco” at both ends and an a in the middle. It makes three pieces.', text: { cells: text, tone: { pair: [...range(0, 4), ...range(5, 9)], now: [4] } }, piece: { cells: numbers([4]) } }
      yield { say: 'The pieces are not mirrored, “co” stays “co” at the other end. So one letter is too short: c in front, but o at the end.', text: { cells: text, tone: { bad: [0, 8] } }, piece: { cells: Array(n).fill('') } }
      yield { say: 'It can be cut finer: co, co, a, co, co. Equal numbers belong to the two pieces of a pair.', text: { cells: text, tone: { pair: [0, 1, 7, 8], good: [2, 3, 5, 6], now: [4] } }, piece: { cells: numbers([2, 4]) } }
      yield { say: 'More than five pieces are not possible. Return 5.', text: { cells: text, tone: { good: range(0, n) } }, piece: { cells: numbers([2, 4]) } }
    },
  },
  hidden: [
    { name: 'One letter', in: { text: 'q' }, breaks: 'Code that counts the piece in the middle as a pair.', catches: ['Counts the piece in the middle as a pair'] },
    { name: 'Nothing fits', in: { text: 'garden' }, breaks: 'Code that counts the piece in the middle as a pair.', catches: ['Counts the piece in the middle as a pair'] },
    { name: 'All letters equal, odd', in: { text: 'eeeee' }, breaks: 'Code that takes the longest pair first.', catches: ['Takes the longest pair first', 'Forgets the piece in the middle', 'Counts the piece in the middle as a pair'] },
    { name: 'All letters equal, even', in: { text: 'zzzzzz' }, breaks: 'Code that takes the longest pair first.', catches: ['Takes the longest pair first'] },
    { name: 'The same backwards', in: { text: 'level' }, breaks: 'Code that forgets the piece in the middle.', catches: ['Forgets the piece in the middle', 'Counts the piece in the middle as a pair'] },
    { name: 'A longer pair can be cut into three', in: { text: 'onionsonion' }, breaks: 'Code that reads the piece at the end backwards.', catches: ['Takes the longest pair first', 'Forgets the piece in the middle', 'Reads the piece at the end backwards', 'Counts the piece in the middle as a pair'] },
    { name: 'The two pieces would overlap', in: { text: 'ababa' }, breaks: 'Code that forgets the piece in the middle, or that counts the piece in the middle as a pair.', catches: ['Forgets the piece in the middle', 'Counts the piece in the middle as a pair'] },
    { name: 'Only the first and last letter agree', in: { text: 'stress' }, breaks: 'Code that forgets the piece in the middle, or that counts the piece in the middle as a pair.', catches: ['Forgets the piece in the middle', 'Counts the piece in the middle as a pair'] },
    { name: 'Pieces of several lengths', in: { text: 'thedogandacatadogandthe' }, breaks: 'Code that reads the piece at the end backwards, or that takes the longest pair first.', catches: ['Takes the longest pair first', 'Forgets the piece in the middle', 'Reads the piece at the end backwards', 'Counts the piece in the middle as a pair'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Try every pair, from the middle outwards” runs out of time here.', catches: ['try-every-pair', 'Takes the longest pair first', 'Forgets the piece in the middle', 'Reads the piece at the end backwards', 'Counts the piece in the middle as a pair'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every pair, from the middle outwards” runs out of time here.', catches: ['try-every-pair', 'Counts the piece in the middle as a pair'] },
  ],
  random(r, n = r.int(1, 9)) {
    const small = n <= 20, letters = small ? 'ab' : r.pick(['ab', 'abc', 'abcdefgh']), pieces = []
    let used = 0
    for (let size = r.int(1, small ? 3 : 40); 2 * (used + size) <= n; size = r.int(1, small ? 3 : 40)) { pieces.push(r.word(size, letters)); used += size }
    return { text: pieces.join('') + r.word(n - 2 * used, letters) + pieces.reverse().join('') }
  },
  worst: (n) => ({ text: `${'a'.repeat(n - 1)}b` }),

  approaches: [
    {
      id: 'try-every-pair',
      name: 'Try every pair, from the middle outwards',
      // The time holds the length of the pieces. Counted on short texts, the parts of lower order still rule
      growth: false,
      time: 'O(n² · L)', space: 'O(n)',
      cost: 'There are n / 2 places to begin at, and up to n / 2 lengths for each. L is the length of the longest pieces that are compared. It can be n / 2 as well, so this is n³ at worst.',
      idea: [
        'After some pairs are cut off, a part in the middle is left. It begins at place i and ends i letters before the end. So one number describes it. Let `best[i]` be the most pieces for this part.',
        'The part itself is always one piece. Or a piece of some length stands at both of its ends: then it is two pieces more than the best of what remains between them. Try all lengths and take the largest number.',
        'Begin with the smallest part in the middle and go outwards. Then all numbers that are needed are known already.',
      ],
      right: 'Every way of cutting begins with some outer pair, or it does not cut at all. All these beginnings are tried, and each is completed in the best way. So none is forgotten.',
      use: 'For short texts, and to check a faster way against it.',
      views: { text: { type: 'row', label: 'text' }, best: { type: 'row', label: 'best' } },
      *steps({ text }) {
        const n = text.length, half = Math.floor(n / 2), best = Array(half + 1).fill('')
        yield { at: 'begin', say: 'Wanted is the largest number of pieces. Begin with the part in the middle, then take in one more letter on each side.', vars: {}, text: { cells: text }, best: { cells: [...best] } }
        for (let i = half; i >= 0; i--) {
          const j = n - i, sizes = pairs(text, i, j), gone = [...range(0, i), ...range(j, n)]
          best[i] = i < j ? 1 : 0
          if (!sizes.length) {
            yield { at: j - i > 1 ? ['whole', 'try'] : 'whole', say: i < j ? `${quote(text.slice(i, j))}: ${j - i > 1 ? 'no piece stands at both ends, so' : 'one letter is'} 1 piece.` : 'The text has an even length, so in the very middle nothing is left. That is 0 pieces.', vars: { i }, text: { cells: text, tone: { now: range(i, j), gone } }, best: { cells: [...best], tone: { now: [i] } } }
            continue
          }
          const with2 = sizes.map((size) => 2 + best[i + size]), top = Math.max(...with2), size = sizes[with2.indexOf(top)], ends = both(i, j, size)
          best[i] = top
          const told = sizes.slice(0, 3).map((s, k) => `with ${quote(text.slice(i, i + s))} it is 2 + ${best[i + s]} = ${with2[k]}`).join(', ')
          yield { at: ['whole', 'try', 'take'], say: `${quote(text.slice(i, j))}: ${told}${sizes.length > 3 ? ', and longer ones bring no more' : ''}.`, vars: { i, size }, text: { cells: text, tone: { pair: [...ends.left, ...ends.right], now: range(i + size, j - size), gone } }, best: { cells: [...best], tone: { now: [i], pair: [i + size] } } }
        }
        yield { at: 'end', say: `The whole text begins at 0, so the answer is ${best[0]}.`, vars: { i: 0 }, text: { cells: text }, best: { cells: [...best], tone: { good: [0] } } }
        return best[0]
      },
      code: {
        python: `
def most_pieces(text):
    n = len(text)
    best = [0] * (n // 2 + 1)                             #@ begin
    for i in range(n // 2, -1, -1):
        j = n - i
        best[i] = 1 if i < j else 0                       #@ whole
        for size in range(1, (j - i) // 2 + 1):
            if text[i:i + size] == text[j - size:j]:      #@ try
                best[i] = max(best[i], 2 + best[i + size])   #@ take
    return best[0]                                        #@ end
`,
        js: `
function mostPieces(text) {
  const n = text.length, half = Math.floor(n / 2);
  const best = new Array(half + 1).fill(0);               //@ begin
  for (let i = half; i >= 0; i--) {
    const j = n - i;
    best[i] = i < j ? 1 : 0;                              //@ whole
    for (let size = 1; i + size <= half; size++) {
      if (text.slice(i, i + size) === text.slice(j - size, j)) {   //@ try
        best[i] = Math.max(best[i], 2 + best[i + size]);   //@ take
      }
    }
  }
  return best[0];                                         //@ end
}
`,
        java: `
class Solution {
  static int mostPieces(String text) {
    int n = text.length();
    int[] best = new int[n / 2 + 1];                      //@ begin
    for (int i = n / 2; i >= 0; i--) {
      int j = n - i;
      best[i] = i < j ? 1 : 0;                            //@ whole
      for (int size = 1; i + size <= n / 2; size++) {
        if (text.regionMatches(i, text, j - size, size)) {   //@ try
          best[i] = Math.max(best[i], 2 + best[i + size]);   //@ take
        }
      }
    }
    return best[0];                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mostPieces(const string& text) {
  int n = text.size();
  vector<int> best(n / 2 + 1, 0);                         //@ begin
  for (int i = n / 2; i >= 0; i--) {
    int j = n - i;
    best[i] = i < j ? 1 : 0;                              //@ whole
    for (int size = 1; i + size <= n / 2; size++) {
      if (text.compare(i, size, text, j - size, size) == 0) {   //@ try
        best[i] = max(best[i], 2 + best[i + size]);       //@ take
      }
    }
  }
  return best[0];                                         //@ end
}
`,
      },
    },
    {
      id: 'shortest-pair-first',
      name: 'Always cut off the shortest pair',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For a pair of length k the lengths 1 to k are tried, and each try compares up to k letters. The pieces found have at most n letters together, so it is n² / 8 steps at worst.',
      idea: [
        'Is it ever better to take a longer pair? Say “on” fits at both ends, and “onion” fits as well. The front “onion” begins with “on”, since the text does. And the back “onion” ends with “on”. But they are the same word, so each of them begins and ends with “on”.',
        'So the longer pair can be cut into on, i, on at both ends, and that gives more pieces. The shortest pair is never worse.',
        'This makes the search simple: try the lengths 1, 2, 3 and so on. Cut off the first pair that fits, and begin again with length 1 on what is left.',
      ],
      right: 'Let s be the shortest pair and P a longer one. P begins and ends with s. These two s cannot overlap inside P, because the common part would itself stand at both ends of the text and be shorter than s. So P is s, a middle part that may be empty, and s. Cutting it like this at both ends keeps all pairs equal and gives more pieces.',
      use: 'For most texts. If the first letters mostly decide, a comparison is over at once.',
      views: { text: { type: 'row', label: 'text' }, piece: { type: 'row', label: 'number of the piece, from outside', index: false } },
      *steps({ text }) {
        const n = text.length, piece = Array(n).fill('')
        let left = 0, right = n, size = 1, pieces = 0, told = false
        const gone = () => [...range(0, left), ...range(right, n)]
        yield { at: 'begin', say: 'Wanted are as many pieces as possible. Try the shortest pair first: one letter at each end.', vars: { pieces }, text: { cells: text, at: { left, right: right - 1 } }, piece: { cells: [...piece] } }
        while (left + 2 * size <= right) {
          const a = text.slice(left, left + size), b = text.slice(right - size, right), ends = both(left, right, size), cells = [...ends.left, ...ends.right]
          if (a !== b) {
            yield { at: ['compare', 'longer'], say: `Length ${size}: ${quote(a)} and ${quote(b)} are different. Try one letter more.`, vars: { size, pieces }, text: { cells: text, tone: { bad: cells, gone: gone() }, at: { left, right: right - 1 } }, piece: { cells: [...piece] } }
            size++
            continue
          }
          const more = pairs(text, left, right).find((x) => x > size), before = gone()
          pieces += 2
          for (const i of cells) piece[i] = pieces / 2
          yield { at: ['compare', 'cut'], say: `Length ${size}: ${quote(a)} stands at both ends. Cut it off on both sides, that makes ${pieces} pieces.`, vars: { size, pieces }, text: { cells: text, tone: { good: cells, gone: before }, at: { left, right: right - 1 } }, piece: { cells: [...piece], tone: { good: cells } } }
          if (more && !told) {
            told = true
            const long = text.slice(left, left + more), inner = long.slice(size, more - size), far = both(left, right, more)
            yield { at: 'cut', say: `${quote(long)} would fit too. But it begins and ends with ${quote(a)}, so it can be cut into ${inner ? `${a}, ${inner}, ${a}` : `${a}, ${a}`}. The shorter pair gives more pieces.`, vars: { size, pieces }, text: { cells: text, tone: { pair: [far.left, far.right].flatMap((x) => [...x.slice(0, size), ...x.slice(-size)]), now: [far.left, far.right].flatMap((x) => x.slice(size, more - size)), gone: before }, at: { left, right: right - 1 } }, piece: { cells: [...piece] } }
          }
          left += size
          right -= size
          size = 1
        }
        const rest = text.slice(left, right)
        for (const i of range(left, right)) piece[i] = pieces / 2 + 1
        yield { at: 'middle', say: rest ? `${quote(rest)} is left in the middle, and ${rest.length === 1 ? 'one letter cannot be cut' : 'no pair is in it'}. That is 1 piece more, ${pieces + 1} in all.` : `Nothing is left in the middle. The answer is ${pieces}.`, vars: { pieces: pieces + (rest ? 1 : 0) }, text: { cells: text, tone: { now: range(left, right), good: gone() } }, piece: { cells: [...piece], tone: { now: range(left, right) } } }
        return pieces + (rest ? 1 : 0)
      },
      code: {
        python: `
def most_pieces(text):
    left, right = 0, len(text)
    size, pieces = 1, 0                                   #@ begin
    while left + 2 * size <= right:
        if text[left:left + size] == text[right - size:right]:   #@ compare
            pieces += 2                                   #@ cut
            left += size                                  #@ cut
            right -= size                                 #@ cut
            size = 1                                      #@ cut
        else:
            size += 1                                     #@ longer
    return pieces + (left < right)                        #@ middle
`,
        js: `
function mostPieces(text) {
  let left = 0, right = text.length;
  let size = 1, pieces = 0;                               //@ begin
  while (left + 2 * size <= right) {
    if (text.slice(left, left + size) === text.slice(right - size, right)) {   //@ compare
      pieces += 2;                                        //@ cut
      left += size;                                       //@ cut
      right -= size;                                      //@ cut
      size = 1;                                           //@ cut
    } else {
      size++;                                             //@ longer
    }
  }
  return left < right ? pieces + 1 : pieces;              //@ middle
}
`,
        java: `
class Solution {
  static int mostPieces(String text) {
    int left = 0, right = text.length();
    int size = 1, pieces = 0;                             //@ begin
    while (left + 2 * size <= right) {
      if (text.regionMatches(left, text, right - size, size)) {   //@ compare
        pieces += 2;                                      //@ cut
        left += size;                                     //@ cut
        right -= size;                                    //@ cut
        size = 1;                                         //@ cut
      } else {
        size++;                                           //@ longer
      }
    }
    return left < right ? pieces + 1 : pieces;            //@ middle
  }
}
`,
        cpp: `
#include <string>
using namespace std;

int mostPieces(const string& text) {
  int left = 0, right = text.size();
  int size = 1, pieces = 0;                               //@ begin
  while (left + 2 * size <= right) {
    if (text.compare(left, size, text, right - size, size) == 0) {   //@ compare
      pieces += 2;                                        //@ cut
      left += size;                                       //@ cut
      right -= size;                                      //@ cut
      size = 1;                                           //@ cut
    } else {
      size++;                                             //@ longer
    }
  }
  return left < right ? pieces + 1 : pieces;              //@ middle
}
`,
      },
    },
    {
      id: 'fingerprints-from-both-ends',
      name: 'Grow a fingerprint at each end',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each letter joins a fingerprint once, with a few operations. The letters are compared only when the fingerprints agree, and then the pieces are cut off, so all comparisons together read n letters.',
      idea: [
        'Trying the next length adds one letter to each piece. The slow way still compares both pieces from the start. So keep a number for each piece, a fingerprint, that can take in one letter in one step.',
        'Read a piece as a number with 31 as its base and keep only the remainder by a large prime. The left piece grows at its end: times 31, plus the new letter. The right piece grows at its front: the new letter times 31 to the power of its length, plus the old number.',
        'Different fingerprints mean different pieces, so go on. Equal ones are almost surely equal pieces. One comparison letter by letter makes it certain.',
      ],
      right: 'Equal pieces always have equal fingerprints, so the shortest pair is never missed. If two different pieces have the same fingerprint by chance, the comparison finds out and the search goes on. So the answer is always right, only the time depends on chance.',
      use: 'For long texts in which the ends look alike for a long stretch.',
      views: { text: { type: 'row', label: 'text' }, prints: { type: 'grid', label: 'fingerprints of the two pieces' } },
      *steps({ text }) {
        const P = 100000000000031, n = text.length, code = (i) => text.charCodeAt(i) - 96
        let left = 0, right = n, size = 1, pieces = 0, a = 0, b = 0, power = 1
        const gone = () => [...range(0, left), ...range(right, n)]
        const prints = (tone = {}, empty = false) => ({ rows: [[empty ? '' : text.slice(left, left + size), empty ? '' : a], [empty ? '' : text.slice(right - size, right), empty ? '' : b]], top: ['piece', 'value'], left: ['left', 'right'], tone })
        yield { at: 'begin', say: 'Wanted is the shortest pair, again and again. Each end gets a number that takes in one letter at a time: a is 1, b is 2, z is 26.', vars: { pieces }, text: { cells: text, at: { left, right: right - 1 } }, prints: prints({}, true) }
        while (left + 2 * size <= right) {
          const x = code(left + size - 1), y = code(right - size), oldA = a, oldB = b, ends = both(left, right, size)
          a = (a * 31 + x) % P
          b = (y * power + b) % P
          const sums = size === 1 ? `Take ${text[left]} and ${text[right - 1]}, that is ${a} and ${b}.` : size < 5 ? `Add a letter to each. Left ${oldA} · 31 + ${x} = ${a}, right ${y} · ${power} + ${oldB} = ${b}.` : `Add a letter to each piece. The numbers are ${a} and ${b}.`
          const equal = a === b && text.slice(left, left + size) === text.slice(right - size, right), cells = [...ends.left, ...ends.right]
          yield { at: equal ? ['grow', 'alike', 'cut'] : ['grow', 'alike', 'longer'], say: `${sums} ${equal ? `Equal, and the letters agree too. Cut off ${quote(text.slice(left, left + size))}, that makes ${pieces + 2} pieces.` : 'Not equal, so take one letter more.'}`, vars: { size, pieces: equal ? pieces + 2 : pieces }, text: { cells: text, tone: { [equal ? 'good' : 'pair']: cells, gone: gone() }, at: { left, right: right - 1 } }, prints: prints({ [equal ? 'good' : 'bad']: [[0, 1], [1, 1]] }) }
          power = power * 31 % P
          size++
          if (!equal) continue
          left += size - 1
          right -= size - 1
          pieces += 2
          size = 1
          a = b = 0
          power = 1
        }
        const rest = text.slice(left, right)
        yield { at: 'middle', say: rest ? `${quote(rest)} is left in the middle. That is 1 piece more, ${pieces + 1} in all.` : `Nothing is left in the middle. The answer is ${pieces}.`, vars: { pieces: pieces + (rest ? 1 : 0) }, text: { cells: text, tone: { now: range(left, right), good: gone() } }, prints: prints({}, true) }
        return pieces + (rest ? 1 : 0)
      },
      code: {
        python: `
P = 100000000000031

def most_pieces(text):
    left, right, pieces = 0, len(text), 0
    size, a, b, power = 1, 0, 0, 1                        #@ begin
    while left + 2 * size <= right:
        a = (a * 31 + ord(text[left + size - 1]) - 96) % P   #@ grow
        b = ((ord(text[right - size]) - 96) * power + b) % P   #@ grow
        if a == b and text[left:left + size] == text[right - size:right]:   #@ alike
            pieces += 2                                   #@ cut
            left += size                                  #@ cut
            right -= size                                 #@ cut
            size, a, b, power = 1, 0, 0, 1                #@ cut
        else:
            size += 1                                     #@ longer
            power = power * 31 % P                        #@ longer
    return pieces + (left < right)                        #@ middle
`,
        js: `
const P = 100000000000031;

function mostPieces(text) {
  const code = (i) => text.charCodeAt(i) - 96;
  let left = 0, right = text.length, pieces = 0;
  let size = 1, a = 0, b = 0, power = 1;                  //@ begin
  while (left + 2 * size <= right) {
    a = (a * 31 + code(left + size - 1)) % P;             //@ grow
    b = (code(right - size) * power + b) % P;             //@ grow
    if (a === b && text.slice(left, left + size) === text.slice(right - size, right)) {   //@ alike
      pieces += 2;                                        //@ cut
      left += size;                                       //@ cut
      right -= size;                                      //@ cut
      size = 1; a = 0; b = 0; power = 1;                  //@ cut
    } else {
      size++;                                             //@ longer
      power = (power * 31) % P;                           //@ longer
    }
  }
  return left < right ? pieces + 1 : pieces;              //@ middle
}
`,
        java: `
class Solution {
  static final long P = 100000000000031L;

  static int mostPieces(String text) {
    int left = 0, right = text.length(), pieces = 0, size = 1;
    long a = 0, b = 0, power = 1;                         //@ begin
    while (left + 2 * size <= right) {
      a = (a * 31 + text.charAt(left + size - 1) - 96) % P;   //@ grow
      b = ((text.charAt(right - size) - 96) * power + b) % P;   //@ grow
      if (a == b && text.regionMatches(left, text, right - size, size)) {   //@ alike
        pieces += 2;                                      //@ cut
        left += size;                                     //@ cut
        right -= size;                                    //@ cut
        size = 1; a = 0; b = 0; power = 1;                //@ cut
      } else {
        size++;                                           //@ longer
        power = power * 31 % P;                           //@ longer
      }
    }
    return left < right ? pieces + 1 : pieces;            //@ middle
  }
}
`,
        cpp: `
#include <string>
using namespace std;

const long long P = 100000000000031;

int mostPieces(const string& text) {
  int left = 0, right = text.size(), pieces = 0, size = 1;
  long long a = 0, b = 0, power = 1;                      //@ begin
  while (left + 2 * size <= right) {
    a = (a * 31 + text[left + size - 1] - 96) % P;        //@ grow
    b = ((text[right - size] - 96) * power + b) % P;      //@ grow
    if (a == b && text.compare(left, size, text, right - size, size) == 0) {   //@ alike
      pieces += 2;                                        //@ cut
      left += size;                                       //@ cut
      right -= size;                                      //@ cut
      size = 1; a = 0; b = 0; power = 1;                  //@ cut
    } else {
      size++;                                             //@ longer
      power = power * 31 % P;                             //@ longer
    }
  }
  return left < right ? pieces + 1 : pieces;              //@ middle
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the longest pair first',
      js: `
function mostPieces(text) {
  let left = 0, right = text.length, pieces = 0;
  while (left < right) {
    let size = Math.floor((right - left) / 2);
    while (size && text.slice(left, left + size) !== text.slice(right - size, right)) size--;
    if (!size) return pieces + 1;
    pieces += 2;
    left += size;
    right -= size;
  }
  return pieces;
}
`,
    },
    {
      name: 'Forgets the piece in the middle',
      js: `
function mostPieces(text) {
  let left = 0, right = text.length, size = 1, pieces = 0;
  while (left + 2 * size <= right) {
    if (text.slice(left, left + size) === text.slice(right - size, right)) { pieces += 2; left += size; right -= size; size = 1; }
    else size++;
  }
  return pieces || 1;
}
`,
    },
    {
      name: 'Reads the piece at the end backwards',
      js: `
function mostPieces(text) {
  let left = 0, right = text.length - 1, pieces = 0;
  while (left < right && text[left] === text[right]) { left++; right--; pieces += 2; }
  return left <= right ? pieces + 1 : pieces;
}
`,
    },
    {
      name: 'Counts the piece in the middle as a pair',
      js: `
function mostPieces(text) {
  let left = 0, right = text.length, size = 1, pieces = 0;
  while (left + size <= right) {
    if (text.slice(left, left + size) === text.slice(right - size, right)) { pieces += 2; left += size; right -= size; size = 1; }
    else size++;
  }
  return left < right ? pieces + 1 : pieces;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the longest pair', text: 'The number of pieces counts, not their length. “coco” at both ends hides co and co, and “onion” hides on, i and on.', wrong: 'Takes the longest pair first', shows: { text: 'cocoacoco' } },
    { title: 'Forgetting the middle', text: 'If letters are left when the two sides meet, they are a piece too. If nothing is left, there is none.', wrong: 'Forgets the piece in the middle', shows: { text: 'entente' } },
    { title: 'Confusing it with a palindrome', text: 'The pieces come in the opposite order, but each one is read forwards at both ends. “hotshot” is not the same backwards, and still it can be cut into hot, s and hot.', wrong: 'Reads the piece at the end backwards', shows: { text: 'hotshot' } },
    { title: 'Counting the middle as a pair', text: 'If a piece may be as long as all that is left, the middle is equal to itself and counts as two. A pair needs two times its length of free letters, so the loop ends when fewer are left.', wrong: 'Counts the piece in the middle as a pair', shows: { text: 'entente' } },
    { title: 'Not starting anew after a cut', text: 'After a cut the length goes back to 1. The two fingerprints and the power belong to the old pieces, so they have to be set back as well.' },
  ],
  questions: [
    { q: 'Why can two copies of the shortest pair not overlap?', a: 'Say s begins and ends a longer piece and the two copies share some letters. Then these letters are the end of the first s and the beginning of the second one. So they stand at the front of the text and at its end, and they are fewer than s has. But s was the shortest such piece.' },
    { q: 'Does the check of the letters not cost too much?', a: 'No. It runs only if the fingerprints agree, and then the pieces are cut off and never read again. All these checks together read each letter once. A false alarm is so rare that it does not matter.' },
    { q: 'Would the table of Knuth, Morris and Pratt help?', a: 'It gives all pieces that stand at the front and at the end of one text, so it finds the first pair in linear time. But after the cut the text begins and ends elsewhere, and the table has to be built again. With many cuts that is slow.' },
    { q: 'How do I return the pieces themselves?', a: 'Keep the left pieces in one list and write the right ones into a second one. In the end join the left list, the middle and the second list turned round.' },
    { q: 'What if I want as few pieces as possible, but more than one?', a: 'Then take the longest pair that does not overlap, and leave the rest as the middle. That gives three pieces, or two if nothing is left.' },
  ],
  related: ['fingerprint-of-a-text', 'longest-border-of-every-beginning', 'are-two-pieces-of-a-text-equal', 'longest-piece-that-occurs-twice'],
}
