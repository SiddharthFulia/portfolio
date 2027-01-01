const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n) => (n === 1 ? '1 piece' : `${n} pieces`)
const mirrored = (text) => text === [...text].reverse().join('')
// The places of every second piece in one tone, those of the others in another
const striped = (pieces, one = 'pair', two = 'kept') => {
  const tone = { [one]: [], [two]: [] }
  let at = 0
  for (const [k, piece] of pieces.entries()) { tone[k % 2 ? two : one].push(...range(at, at + piece.length)); at += piece.length }
  return tone
}
// The fewest pieces for the first 0, 1, 2 … flags
const fewest = (garland) => range(0, garland.length).reduce((best, end) => [...best, Math.min(...range(0, end + 1).filter((s) => mirrored(garland.slice(s, end + 1))).map((s) => best[s] + 1))], [0])
// A best way to cut, read back from the finished numbers
const cutBack = (garland, best) => {
  const out = []
  for (let e = garland.length; e > 0;) {
    const b = range(0, e).find((s) => best[s] + 1 === best[e] && mirrored(garland.slice(s, e)))
    out.unshift(garland.slice(b, e))
    e = b
  }
  return out
}

export default {
  rank: 511,
  title: 'Cut into the fewest palindromes',
  also: ['palindrome partitioning minimum cuts', 'fewest palindromic pieces', 'minimum cuts for palindromes'],
  level: 'hard',
  sections: ['dp-grids'],
  tags: ['dynamic programming', 'recursion', 'two pointers'],
  topics: [],
  about: 'Cut a text into as few pieces as possible so that each piece reads the same from both ends.',

  task: [
    'A garland is made of coloured flags. `garland` names them from left to right, one letter for each colour. You cut it into shorter garlands, and each of them has to look the same from the left and from the right. In other words: each piece is a palindrome.',
    'No flag may be left over, and the order stays as it is. Return the smallest number of pieces. A single flag is always a proper piece, and if the whole garland is a palindrome, the answer is 1.',
  ],
  call: {
    name: 'fewestPieces',
    takes: { garland: { type: 'string', label: 'Garland', least: 1, upTo: 1500, most: 9, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { garland: 'aabbbcb' }, out: 3, why: 'aa, bb and bcb. Whoever cuts off bbb, the longest piece behind the aa, needs four: aa, bbb, c, b.' },
    { in: { garland: 'abccba' }, out: 1, why: 'The whole garland looks the same from both sides, so nothing is cut.' },
    { in: { garland: 'abca' }, out: 4, why: 'It begins and ends with a, but b and c in between are different. No piece has more than one flag.' },
  ],
  limits: [
    { is: '1 to 1,500 flags', so: 'There are 1,499 gaps to cut or not to cut, far too many ways. But only about a million pieces are possible at all.' },
    { is: 'Small letters from a to z', met: ({ garland }) => /a/.test(garland) && /z/.test(garland) },
  ],
  hints: [
    'Look at the last piece only. Where could it begin?',
    'Suppose you knew the smallest number for every shorter beginning of the garland. What does each possible last piece then lead to?',
    'To find the possible pieces quickly: a palindrome stays one when you take off its first and its last flag. So where does each of them start to grow?',
  ],
  asks: {
    views: { garland: { type: 'row', label: 'garland' } },
    *steps({ garland }) {
      const draw = (say, tone = {}) => ({ say, garland: { cells: garland, tone } })
      yield draw('Seven flags hang in a row. The letters are their colours.')
      yield draw('bcb is a proper piece: from the left and from the right it is b, c, b.', { good: [4, 5, 6] })
      yield draw('abb is none. From the right it is bba.', { bad: [1, 2, 3] })
      yield draw('Single flags are always fine, but that makes seven pieces. We want as few as possible.', striped([...garland]))
      yield draw('aa, bb, bcb: three pieces, and nothing is left over. Two are not possible, so return 3.', striped(['aa', 'bb', 'bcb'], 'good', 'kept'))
    },
  },
  cases: [
    { name: 'One flag', in: { garland: 'z' } },
    { name: 'Two different flags', in: { garland: 'az' } },
    { name: 'All alike', in: { garland: 'aaaaaaaa' } },
    { name: 'A long piece in the middle is a trap', in: { garland: 'aabaca' } },
    { name: 'A long piece at the front is a trap', in: { garland: 'abbacab' } },
    { name: 'Only pairs', in: { garland: 'aabbccdd' } },
    { name: 'The same three flags twice', in: { garland: 'abcabc' } },
    { name: 'Three words that mirror', in: { garland: 'racecarannakayak' } },
    { name: 'Trap at the end', in: { garland: 'bcbbbaa' } },
  ],
  large: [200, 1500],
  random(r, n = null) {
    if (!n) return { garland: r.word(r.int(1, 9), r.pick(['ab', 'abc', 'aabc', 'abcd'])) }
    let garland = ''
    while (garland.length < n) {
      const half = r.word(r.int(1, 30), 'abc')
      garland += half + [...half].reverse().join('').slice(r.int(0, 1))
    }
    return { garland: garland.slice(0, n) }
  },
  worst: (n) => ({ garland: 'a'.repeat(n) }),

  approaches: [
    {
      id: 'try-every-first-piece',
      name: 'Try every first piece',
      time: 'O(2ⁿ)', space: 'O(n²)',
      cost: 'If all flags are alike, each of the n - 1 gaps can be cut or not. For 30 flags that is more than 500 million ways. Every question that is still open keeps its own copy of the rest.',
      idea: [
        'The first piece has 1, 2, 3 … flags. Take each length for which it is a palindrome, cut the piece off, and ask the same question for the rest of the garland.',
        'If the rest needs k pieces, this way needs k + 1. The lowest of these numbers is the answer. For an empty rest it is 0.',
      ],
      right: 'Every way to cut has some first piece, and all of them are tried. What comes behind it is independent of how the first piece looks, so the rest should be cut into as few pieces as possible on its own.',
      use: 'To understand the question. The drawing shows how often the same rest comes back.',
      views: { garland: { type: 'row', label: 'garland' }, rest: { type: 'row', label: 'fewest pieces from this place on, once known' } },
      *steps({ garland }) {
        const n = garland.length, known = range(0, n + 1).map((i) => (i === n ? 0 : '')), seen = range(0, n).map(() => 0)
        let calls = 0
        const draw = (at, say, from, tone = {}, look = {}) => ({ at, say, vars: { from }, garland: { cells: garland, tone }, rest: { cells: known.map((x) => x), tone: look } })
        const count = (from) => { calls++; if (from === n) return; seen[from]++; for (let to = from + 1; to <= n; to++) if (mirrored(garland.slice(from, to))) count(to) }
        count(0)
        function* cut(from, done) {
          if (from === n) return 0
          let best = Infinity
          for (let to = from + 1; to <= n; to++) {
            const piece = garland.slice(from, to), place = { kept: range(0, from), pair: range(from, to) }
            if (!mirrored(piece)) continue
            const old = to < n && known[to] !== ''
            if (to < n) yield draw(['piece', 'ask'], `${done.length ? `Behind ${done.join(', ')} the` : 'The'} next piece can be ${piece}. The rest is ${garland.slice(to)}. ${old ? `That was asked before, and it is worked out once more: ${known[to]}.` : 'How many pieces does it need?'}`, from, { ...place, now: range(to, n) }, old ? { bad: [to] } : {})
            const rest = old ? known[to] : yield* cut(to, [...done, piece])
            best = Math.min(best, rest + 1)
          }
          known[from] = best
          yield draw('done', `${garland.slice(from)} is done: every first piece has been tried, and ${many(best)} ${best === 1 ? 'is' : 'are'} enough.`, from, { kept: range(0, from), good: range(from, n) }, { good: [from] })
          return best
        }
        const best = yield* cut(0, [])
        yield draw('end', `The whole garland needs ${many(best)}. Without the notes in the second row that takes ${calls} questions${Math.max(...seen) > 1 ? `, and ${garland.slice(seen.indexOf(Math.max(...seen)))} is asked ${Math.max(...seen)} times` : ''}.`, 0, striped(cutBack(garland, fewest(garland)), 'good', 'kept'), { good: [0] })
        return best
      },
      code: {
        python: `
def fewest_pieces(garland):
    if garland == '':                                #@ end
        return 0                                     #@ end
    best = len(garland)
    for length in range(1, len(garland) + 1):
        piece = garland[:length]
        if piece == piece[::-1]:                     #@ piece
            best = min(best, 1 + fewest_pieces(garland[length:]))   #@ ask
    return best                                      #@ end done
`,
        js: `
function fewestPieces(garland) {
  if (garland === '') return 0;                      //@ end
  let best = garland.length;
  for (let length = 1; length <= garland.length; length++) {
    const piece = garland.slice(0, length);
    if (piece === [...piece].reverse().join('')) {   //@ piece
      best = Math.min(best, 1 + fewestPieces(garland.slice(length)));   //@ ask
    }
  }
  return best;                                       //@ end done
}
`,
        java: `
class Solution {
  static int fewestPieces(String garland) {
    if (garland.isEmpty()) return 0;                 //@ end
    int best = garland.length();
    for (int length = 1; length <= garland.length(); length++) {
      String piece = garland.substring(0, length);
      if (piece.contentEquals(new StringBuilder(piece).reverse())) {   //@ piece
        best = Math.min(best, 1 + fewestPieces(garland.substring(length)));   //@ ask
      }
    }
    return best;                                     //@ end done
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int fewestPieces(const string& garland) {
  if (garland.empty()) return 0;                     //@ end
  int best = garland.size();
  for (size_t length = 1; length <= garland.size(); length++) {
    string piece = garland.substr(0, length);
    if (piece == string(piece.rbegin(), piece.rend())) {   //@ piece
      best = min(best, 1 + fewestPieces(garland.substr(length)));   //@ ask
    }
  }
  return best;                                       //@ end done
}
`,
      },
    },
    {
      id: 'check-every-last-piece',
      name: 'Check every last piece',
      time: 'O(n³)', space: 'O(n)',
      cost: 'For 1,500 flags there are about 1.1 million pieces. If all flags are alike, each one is compared flag by flag, several hundred million comparisons in all.',
      idea: [
        'Ask for the beginnings of the garland instead, from short to long: how many pieces do the first 1, 2, 3 … flags need? Each answer goes into the list `pieces`.',
        'For one beginning look at its last piece. It can start at any place, as long as it is a palindrome. Whatever stands before it is a shorter beginning, and its number is in the list. So take the lowest of those numbers and add 1.',
      ],
      right: 'Every way to cut a beginning has a last piece, and all starting places are checked. The part before the last piece is itself a beginning, and any way to cut it goes together with this last piece. So the fewest pieces for it are the best choice, and that number is final already.',
      use: 'For texts of a few hundred letters. Nearly all the time goes into comparing the same letters again.',
      views: { garland: { type: 'row', label: 'garland' }, pieces: { type: 'row', label: 'pieces: fewest for all flags before this place' } },
      *steps({ garland }) {
        const n = garland.length, pieces = [0]
        const draw = (at, say, vars = {}, tone = {}, look = {}, span = {}) => ({ at, say, vars, garland: { cells: garland, tone, span }, pieces: { cells: range(0, n + 1).map((k) => pieces[k] ?? ''), tone: look } })
        yield draw('begin', '`pieces[0]` is 0: before the first flag there is nothing to cut.', {}, {}, { good: [0] })
        for (let end = 0; end < n; end++) {
          const starts = range(0, end + 1).filter((s) => mirrored(garland.slice(s, end + 1))), refused = end + 1 - starts.length
          pieces[end + 1] = Infinity
          for (const [k, start] of starts.entries()) {
            const own = pieces[start] + 1, old = pieces[end + 1], piece = garland.slice(start, end + 1)
            pieces[end + 1] = Math.min(old, own)
            const told = k ? (own < old ? `Better than ${old}.` : `Not better than ${old}.`) : refused && starts.length === 1 ? 'No longer last piece is a palindrome.' : ''
            yield draw(['check', 'better'], `Up to place ${end}: the last piece can be ${piece}. ${start ? `The flags before it need ${pieces[start]}` : 'Nothing stands before it'}, so ${pieces[start]} + 1 = ${own}. ${told}`.trim(), { start, end }, { kept: range(0, start), gone: range(end + 1, n) }, { pair: [start], ...(own < old ? { good: [end + 1] } : { now: [end + 1] }) }, { last: [start, end, own < old ? 'good' : 'now'] })
          }
        }
        const best = cutBack(garland, pieces)
        yield draw('end', `The last entry is for the whole garland: ${many(pieces[n])}${n > 1 ? `, for example ${spoken(best)}` : ''}.`, {}, striped(best, 'good', 'kept'), { good: [n] })
        return pieces[n]
      },
      code: {
        python: `
def fewest_pieces(garland):
    pieces = [0]                                     #@ begin
    for end in range(len(garland)):
        best = end + 1
        for start in range(end + 1):
            last = garland[start:end + 1]
            if last == last[::-1]:                   #@ check
                best = min(best, pieces[start] + 1)  #@ better
        pieces.append(best)
    return pieces[-1]                                #@ end
`,
        js: `
function fewestPieces(garland) {
  const pieces = [0];                                //@ begin
  for (let end = 0; end < garland.length; end++) {
    let best = end + 1;
    for (let start = 0; start <= end; start++) {
      let same = true;
      for (let k = start; k <= end && same; k++) {
        same = garland[k] === garland[start + end - k];   //@ check
      }
      if (same) best = Math.min(best, pieces[start] + 1);   //@ better
    }
    pieces.push(best);
  }
  return pieces[garland.length];                     //@ end
}
`,
        java: `
class Solution {
  static int fewestPieces(String garland) {
    int n = garland.length();
    int[] pieces = new int[n + 1];                   //@ begin
    for (int end = 0; end < n; end++) {
      int best = end + 1;
      for (int start = 0; start <= end; start++) {
        if (mirrored(garland, start, end)) {         //@ check
          best = Math.min(best, pieces[start] + 1);  //@ better
        }
      }
      pieces[end + 1] = best;
    }
    return pieces[n];                                //@ end
  }

  static boolean mirrored(String text, int left, int right) {
    while (left < right) {
      if (text.charAt(left++) != text.charAt(right--)) return false;
    }
    return true;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool mirrored(const string& text, int left, int right) {
  while (left < right) if (text[left++] != text[right--]) return false;
  return true;
}

int fewestPieces(const string& garland) {
  int n = garland.size();
  vector<int> pieces(n + 1, 0);                      //@ begin
  for (int end = 0; end < n; end++) {
    int best = end + 1;
    for (int start = 0; start <= end; start++) {
      if (mirrored(garland, start, end)) {           //@ check
        best = min(best, pieces[start] + 1);         //@ better
      }
    }
    pieces[end + 1] = best;
  }
  return pieces[n];                                  //@ end
}
`,
      },
    },
    {
      id: 'grow-from-every-middle',
      name: 'Let every piece grow from its middle',
      time: 'O(n²)', space: 'O(n)',
      cost: 'There are 2n - 1 middles, and from each one a piece can grow by at most n / 2 steps. For 1,500 flags that is about 1.1 million steps.',
      idea: [
        'Take a palindrome and remove its first and its last flag, again and again. What is left at the end is its middle: one flag, or the gap between two. So go the other way round. Begin at each middle and grow outwards as long as the two new flags are alike. Each step finds one more palindrome with a single comparison.',
        'Each palindrome is a possible last piece. If it reaches from `left` to `right`, the flags up to `right` need no more than `pieces[left] + 1`. Write that down if it is lower than what is there.',
      ],
      right: 'Go through the middles from left to right. The number `pieces[left]` depends only on palindromes that end before `left`, and their middles lie before `left` as well, so before the middle of today. They have all had their turn. So `pieces[left]` is final whenever it is read, although the entries further right may still get lower.',
      use: 'The usual way for this question. It needs no table of all pieces, only one list.',
      views: { garland: { type: 'row', label: 'garland' }, pieces: { type: 'row', label: 'pieces: fewest for all flags before this place' } },
      *steps({ garland }) {
        const n = garland.length, pieces = range(0, n + 1)
        const draw = (at, say, vars = {}, tone = {}, look = {}, span = {}) => ({ at, say, vars, garland: { cells: garland, tone, span }, pieces: { cells: [...pieces], tone: look } })
        yield draw('begin', `At first count single flags only: ${range(1, Math.min(n, 3) + 1).join(', ')}${n > 3 ? ' … up to ' + n : ''}. Longer pieces will make these numbers lower.`)
        for (let middle = 0; middle < n; middle++) for (const first of [middle - 1, middle]) {
          if (first < 0) continue
          let left = first, right = middle
          const gap = first < middle, place = gap ? `the gap between ${first} and ${middle}` : `place ${middle}`
          if (garland[left] !== garland[right]) { yield draw('grow', `Middle in ${place}: ${garland[left]} and ${garland[right]} are different, so nothing grows here.`, { left, right }, { bad: [left, right] }); continue }
          while (left >= 0 && right < n && garland[left] === garland[right]) {
            const own = pieces[left] + 1, old = pieces[right + 1], better = own < old
            pieces[right + 1] = Math.min(own, old)
            const stop = left === 0 || right === n - 1 ? 'The end of the garland is reached.' : garland[left - 1] !== garland[right + 1] ? `${garland[left - 1]} and ${garland[right + 1]} outside stop it.` : 'It can grow on.'
            yield draw(better ? ['grow', 'better'] : 'grow', `Middle in ${place}: ${garland.slice(left, right + 1)} is a piece. ${pieces[left]} + 1 = ${own}, ${better ? `lower than ${old}` : `not lower than ${old}`}. ${stop}`, { left, right }, { now: gap ? [first, middle] : [middle] }, { pair: [left], ...(better ? { good: [right + 1] } : { now: [right + 1] }) }, { piece: [left, right, better ? 'good' : 'now'] })
            left--
            right++
          }
        }
        const best = cutBack(garland, pieces)
        yield draw('end', `All middles have had their turn. The whole garland needs ${many(pieces[n])}${n > 1 ? `: ${spoken(best)}` : ''}.`, {}, striped(best, 'good', 'kept'), { good: [n] })
        return pieces[n]
      },
      code: {
        python: `
def fewest_pieces(garland):
    n = len(garland)
    pieces = list(range(n + 1))                      #@ begin
    for middle in range(n):
        for left in (middle - 1, middle):
            right = middle
            while left >= 0 and right < n and garland[left] == garland[right]:   #@ grow
                if pieces[left] + 1 < pieces[right + 1]:
                    pieces[right + 1] = pieces[left] + 1   #@ better
                left -= 1
                right += 1
    return pieces[n]                                 #@ end
`,
        js: `
function fewestPieces(garland) {
  const n = garland.length;
  const pieces = Array.from({ length: n + 1 }, (_, i) => i);   //@ begin
  for (let middle = 0; middle < n; middle++) {
    for (const first of [middle - 1, middle]) {
      let left = first, right = middle;
      while (left >= 0 && right < n && garland[left] === garland[right]) {   //@ grow
        pieces[right + 1] = Math.min(pieces[right + 1], pieces[left] + 1);   //@ grow better
        left--;
        right++;
      }
    }
  }
  return pieces[n];                                  //@ end
}
`,
        java: `
class Solution {
  static int fewestPieces(String garland) {
    int n = garland.length();
    int[] pieces = new int[n + 1];
    for (int i = 0; i <= n; i++) pieces[i] = i;      //@ begin
    for (int middle = 0; middle < n; middle++) {
      for (int first = middle - 1; first <= middle; first++) {
        int left = first, right = middle;
        while (left >= 0 && right < n && garland.charAt(left) == garland.charAt(right)) {   //@ grow
          pieces[right + 1] = Math.min(pieces[right + 1], pieces[left] + 1);   //@ grow better
          left--;
          right++;
        }
      }
    }
    return pieces[n];                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

int fewestPieces(const string& garland) {
  int n = garland.size();
  vector<int> pieces(n + 1);
  iota(pieces.begin(), pieces.end(), 0);             //@ begin
  for (int middle = 0; middle < n; middle++) {
    for (int first = middle - 1; first <= middle; first++) {
      int left = first, right = middle;
      while (left >= 0 && right < n && garland[left] == garland[right]) {   //@ grow
        pieces[right + 1] = min(pieces[right + 1], pieces[left] + 1);   //@ grow better
        left--;
        right++;
      }
    }
  }
  return pieces[n];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always cuts off the longest piece at the front',
      js: `
function fewestPieces(garland) {
  let count = 0;
  while (garland) {
    let length = garland.length;
    while (garland.slice(0, length) !== [...garland.slice(0, length)].reverse().join('')) length--;
    garland = garland.slice(length);
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Takes the longest palindrome out of the middle first',
      js: `
function fewestPieces(garland) {
  if (!garland) return 0;
  let best = [0, 0];
  for (let middle = 0; middle < garland.length; middle++) for (const first of [middle - 1, middle]) {
    let left = first, right = middle;
    while (left >= 0 && right < garland.length && garland[left] === garland[right]) { left--; right++; }
    if (right - left - 1 > best[1] - best[0]) best = [left + 1, right];
  }
  return fewestPieces(garland.slice(0, best[0])) + 1 + fewestPieces(garland.slice(best[1]));
}
`,
    },
    {
      name: 'Forgets pieces with an even number of flags',
      js: `
function fewestPieces(garland) {
  const n = garland.length, pieces = Array.from({ length: n + 1 }, (_, i) => i);
  for (let middle = 0; middle < n; middle++) {
    for (let k = 0; middle - k >= 0 && middle + k < n && garland[middle - k] === garland[middle + k]; k++) {
      pieces[middle + k + 1] = Math.min(pieces[middle + k + 1], pieces[middle - k] + 1);
    }
  }
  return pieces[n];
}
`,
    },
    {
      name: 'Compares only the first and the last flag',
      js: `
function fewestPieces(garland) {
  const pieces = [0];
  for (let end = 0; end < garland.length; end++) {
    let best = end + 1;
    for (let start = 0; start <= end; start++) if (garland[start] === garland[end]) best = Math.min(best, pieces[start] + 1);
    pieces.push(best);
  }
  return pieces[garland.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Making the first piece as long as possible', text: 'abba is the longest piece at the front, but then c, a and b stay behind as single flags. With a, b and bacab three pieces are enough, although the first two are short.', wrong: 'Always cuts off the longest piece at the front', shows: { garland: 'abbacab' } },
    { title: 'Beginning with the longest palindrome', text: 'aabaa in the middle is the longest, but it leaves a in front of it and b behind it. With aaa and baab it is one piece less. A long piece is only good if both sides of it are easy to cut.', wrong: 'Takes the longest palindrome out of the middle first', shows: { garland: 'aaabaab' } },
    { title: 'Forgetting the gaps as middles', text: 'aa and abba have no flag in the middle, their middle is a gap. If you grow only from single flags, no piece with 2, 4 or 6 flags is ever found.', wrong: 'Forgets pieces with an even number of flags', shows: { garland: 'aabbccdd' } },
    { title: 'Looking at the two ends only', text: 'Equal ends are not enough, everything in between has to match as well. When a piece grows from its middle, that is clear by itself.', wrong: 'Compares only the first and the last flag', shows: { garland: 'abca' } },
    { title: 'Mixing up pieces and cuts', text: 'Three pieces need two cuts. Some versions of this question ask for the cuts, so take off 1 at the end there, and only there.' },
  ],
  questions: [
    { q: 'How do I get the pieces themselves?', a: 'Remember for each entry of `pieces` the start of the last piece that gave the lowest number. Then walk back from the end: cut there, jump to the start, and go on until you are at 0.' },
    { q: 'Is there always an answer?', a: 'Yes. Single flags are palindromes, so n pieces always work. That is why the list can begin with 0, 1, 2, 3 and so on.' },
    { q: 'Can the palindromes be looked up in a table?', a: 'Yes. A piece is a palindrome if its two ends are equal and the part in between is one. Filled from short to long, a table of n times n answers each check at once. Growing from the middles does the same work and needs no table.' },
    { q: 'Does the order of the middles matter?', a: 'Yes. Going from left to right, every number is final before it is read. From right to left you would build on numbers that still get lower later, and the answer could be too high.' },
  ],
  related: ['cut-a-word-into-palindromes', 'palindromes-around-every-middle', 'can-a-text-be-cut-into-words', 'cheapest-tickets-for-travel-days'],
}
