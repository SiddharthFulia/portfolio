const ABC = 'abcdefghijklmnopqrstuvwxyz'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const flagsOf = (n) => `${n} ${n === 1 ? 'flag' : 'flags'}`
const timesOf = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const counted = (piece) => { const many = new Map(); for (const c of piece) many.set(c, (many.get(c) ?? 0) + 1); return [...many].sort() }
// 1 for "a", 2 for "ba", and so on: each letter stands between two equal halves
const ruler = (n) => Array.from({ length: n }, (_, i) => ABC[31 - Math.clz32((i + 1) & -(i + 1))]).join('')

export default {
  rank: 4027,
  title: 'Longest piece where each letter occurs k times',
  also: ['longest substring with at least k repeating characters', 'every letter at least k times', 'fixed number of distinct letters window'],
  level: 'hard',
  sections: ['strings'],
  parts: { 'sliding-window': 'longest-window', strings: 'read-and-rewrite' },
  tags: ['sliding window', 'counting', 'divide and conquer'],
  topics: ['arrays', 'divide-conquer'],
  about: 'Find the longest piece of a text in which every letter that occurs does so at least k times. Missing letters do not matter.',

  task: [
    'A chain of flags hangs across the street, and on each flag stands a small letter. The text `flags` names them from left to right. You may cut one piece out of the chain, and the `k` children of the house will share it.',
    'They only agree if each child gets every letter of the piece at least once. So each letter that occurs in the piece has to occur at least `k` times. Letters that are not on it do not matter. Return the number of flags of the longest piece of this kind, or 0 if there is none.',
  ],
  call: {
    name: 'longestPiece',
    takes: {
      flags: { type: 'string', label: 'Flags in order', letters: 'a-z', lettersSay: 'only small letters from a to z', least: 1, upTo: 100000, most: 12 },
      k: { type: 'int', label: 'Children k', min: 1, max: 100000, most: 12 },
    },
    gives: 'int',
  },
  examples: [
    { in: { flags: 'aadcacbcb', k: 2 }, out: 4, why: 'The piece cbcb has each of its letters twice. With the a before it, the a would be there only once.' },
    { in: { flags: 'noon', k: 2 }, out: 4, why: 'Two n and two o: the whole chain will do.' },
    { in: { flags: 'kayak', k: 3 }, out: 0, why: 'No letter occurs three times.' },
  ],
  limits: [
    { is: '1 to 100,000 flags', so: 'There are 5 billion pieces. Even with one step for each of them that takes too long.' },
    { is: 'Small letters from a to z', so: 'There are only 26 of them. Something that has to be done once per letter is affordable.' },
    { is: 'k from 1 to 100,000', so: 'k may be larger than the whole chain. Then the answer is 0.' },
  ],
  hints: [
    'A letter that occurs fewer than `k` times in the whole chain can never be on a good piece. What does that mean for the places where it hangs?',
    'Cut there. But look again at each part: a letter that was frequent enough in the whole chain may be rare now.',
    'Or a window: when it is not good, you cannot tell whether it should grow or shrink. That changes as soon as you fix how many **different** letters it has to have.',
  ],
  asks: {
    views: { flags: { type: 'row', label: 'flags', index: false }, counts: { type: 'map', label: 'letters on the piece' } },
    *steps({ flags }) {
      const cells = [...flags], draw = (say, a, b, tone) => ({ say, flags: { cells, span: b === undefined ? {} : { piece: [a, b] }, tone }, counts: { pairs: b === undefined ? [] : counted(flags.slice(a, b + 1)), tone: b === undefined ? {} : { bad: counted(flags.slice(a, b + 1)).filter(([, n]) => n < 2).map(([c]) => c) } } })
      yield draw('Nine flags for two children. Each letter on the piece has to be there twice.')
      yield draw('The whole chain is no good: there is only one d.', 0, 8, { bad: [2] })
      yield draw('Two a alone are a good piece, but a short one.', 0, 1, { good: [0, 1] })
      yield draw('Behind the d the a is the problem. Six flags, but only one a.', 3, 8, { bad: [4] })
      yield draw('Without it, four flags are left: two c and two b.', 5, 8, { good: [5, 6, 7, 8] })
      yield draw('Each longer piece has a d or a single a on it, so return 4.', 5, 8, { good: [5, 6, 7, 8] })
    },
  },
  hidden: [
    { name: 'One child', in: { flags: 'sunny', k: 1 }, breaks: 'Any extra rule for letters that come twice. One child is happy with every piece, so take the whole chain.', catches: ['Wants each letter exactly k times'] },
    { name: 'One flag for two', in: { flags: 'q', k: 2 }, breaks: 'Returning 1 because there is a flag. One of the two children gets none.' },
    { name: 'More children than flags', in: { flags: 'aabb', k: 5 }, breaks: 'Returning the longest piece found so far. There is none, so the answer is 0.' },
    { name: 'More than needed', in: { flags: 'eeeefe', k: 2 }, breaks: 'Giving a letter up when it comes for the third time. At least two are needed, four are fine.', catches: ['Wants each letter exactly k times'] },
    { name: 'The shorter part is the good one', in: { flags: 'pqrspqxmm', k: 2 }, breaks: 'Going on with the longest part only. The good piece mm lies in the shortest one.', catches: ['Goes on with the longest part only', 'Forgets the part behind the last cut'] },
    { name: 'Two long parts are no good', in: { flags: 'abcdtssabucd', k: 2 }, breaks: 'Following one of the longest parts. abcd has each letter once, and the good piece ss lies in the part behind it.', catches: ['Goes on with the longest part only'] },
    { name: 'Frequent in all, rare in the part', in: { flags: 'babzcbcc', k: 2 }, breaks: 'Taking the parts as they are. a is rare at once, and b is rare behind the z, so cc is left.', catches: ['Cuts only once'] },
    { name: 'Good at the end', in: { flags: 'xyzgogogo', k: 3 }, breaks: 'A cut that closes a part only when a rare letter comes. No rare letter follows behind gogogo.', catches: ['Forgets the part behind the last cut'] },
    { name: 'Fewer kinds are better', in: { flags: 'abcabbbbb', k: 2 }, breaks: 'Looking only for pieces with all three letters. The c is there once, and bbbbb has one letter only.', catches: ['Tries the largest number of kinds only'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Beginning at every flag. About 50 rare letters hang in the chain, and the longest gap between two of them is the answer.', catches: ['from-every-flag'] },
    { name: 'Largest size, a long bad part', size: 100000, make: (r, n, k = Math.max(1, Math.floor((n - 1) / 3))) => ({ flags: `${'ab'.repeat(k - 1)}z${'a'.repeat(n - 2 * k - 1)}zb`, k }), breaks: 'Following the longest part. It has 66,664 flags with one a and one b too few, and the good one behind it only 33,333.', catches: ['from-every-flag', 'Goes on with the longest part only'] },
    { name: 'Largest size, one letter', size: 100000, make: (r, n) => ({ flags: 'w'.repeat(n), k: n }), want: ({ k }) => k, breaks: 'A count that is off by one. All 100,000 flags are needed.', catches: ['from-every-flag'] },
    { name: 'Largest size, a ruler', size: 100000, make: (r, n) => ({ flags: ruler(n), k: 2 }), want: () => 0, breaks: 'Cutting only once. In every part another letter stands alone in the middle, 17 levels deep, and nothing is left at the end.', catches: ['from-every-flag', 'Cuts only once'] },
    { name: 'Largest size, the alphabet repeated', size: 100000, make: 'worst', want: ({ flags }) => flags.length, breaks: 'A window that stops growing. All 26 letters occur often, so the whole chain is good.', catches: ['from-every-flag', 'Shrinks while a letter is rare'] },
  ],
  random: (r, n = r.int(1, 10)) => (n > 12 ? { flags: r.list(n, () => (r.chance(0.0005) ? 'q' : ABC[r.int(0, 7)])).join(''), k: Math.ceil(n / 1000) + 1 } : { flags: r.word(n, r.pick(['ab', 'abc', 'aabbc', 'aabbccde'])), k: r.int(1, r.pick([2, 3])) }),
  worst: (n) => ({ flags: Array.from({ length: n }, (_, i) => ABC[i % 26]).join(''), k: Math.max(1, Math.floor(n / 26)) }),

  approaches: [
    {
      id: 'from-every-flag',
      name: 'Begin at every flag',
      time: 'O(n²)', space: 'O(26)',
      cost: 'From each flag the walk goes to the end of the chain, since a bad piece can become good later. That is always about n² / 2 steps, 5 billion for 100,000 flags.',
      idea: [
        'Let the piece begin at each flag once and add one flag after the other. Count how often each letter occurs.',
        'To see at once whether the piece is good, keep two numbers: how many different letters there are, and how many of them occur at least `k` times. If both are the same, the piece is good.',
      ],
      right: 'Every piece has a beginning and an end, and each pair of the two is visited. A letter becomes new when its count goes from 0 to 1, and it becomes enough when its count reaches k. So both numbers are always right without looking at all letters.',
      use: 'For short texts. The two numbers are worth remembering, the last way uses them again.',
      views: { flags: { type: 'row', label: 'flags, green: longest good piece from here' }, counts: { type: 'map', label: 'letters up to the end of the chain' } },
      *steps({ flags, k }) {
        const cells = [...flags], n = cells.length
        let best = 0
        yield { at: 'begin', say: `Each of the ${flagsOf(n)} is the beginning once. Every letter has to occur ${k === 1 ? 'once' : `at least ${timesOf(k)}`}.`, vars: { k, best }, flags: { cells }, counts: { pairs: [] } }
        for (let first = 0; first < n; first++) {
          let good = 0
          for (let end = first; end < n; end++) if (counted(flags.slice(first, end + 1)).every(([, m]) => m >= k)) good = end - first + 1
          const better = good > best, all = counted(flags.slice(first))
          best = Math.max(best, good)
          yield { at: ['walk', ...(good ? ['good'] : [])], say: good ? `From here the longest good piece is ${flags.slice(first, first + good)}.${better ? ` ${flagsOf(good)}, the most so far.` : ''}` : 'No piece that begins here is good.', vars: { k, best }, flags: { cells, span: { walk: [first, n - 1] }, tone: { gone: range(0, first), now: good ? [] : [first], [better ? 'good' : 'kept']: range(first, first + good) } }, counts: { pairs: all, tone: { bad: all.filter(([, m]) => m < k).map(([c]) => c) } } }
        }
        yield { at: 'end', say: best ? `All beginnings are tried. The longest good piece has ${flagsOf(best)}.` : 'No beginning led to a good piece, so return 0.', vars: { best }, flags: { cells }, counts: { pairs: [] } }
        return best
      },
      code: {
        python: `
def longest_piece(flags, k):
    n, best = len(flags), 0                          #@ begin
    for first in range(n):
        counts, kinds, enough = {}, 0, 0             #@ walk
        for end in range(first, n):                  #@ walk
            letter = flags[end]                      #@ walk
            counts[letter] = counts.get(letter, 0) + 1   #@ walk
            if counts[letter] == 1:                  #@ walk
                kinds += 1                           #@ walk
            if counts[letter] == k:                  #@ walk
                enough += 1
            if kinds == enough:                      #@ walk
                best = max(best, end - first + 1)    #@ good
    return best                                      #@ end
`,
        js: `
function longestPiece(flags, k) {
  const n = flags.length;                            //@ begin
  let best = 0;                                      //@ begin
  for (let first = 0; first < n; first++) {
    const counts = new Array(26).fill(0);            //@ walk
    let kinds = 0, enough = 0;                       //@ walk
    for (let end = first; end < n; end++) {          //@ walk
      const many = ++counts[flags.charCodeAt(end) - 97];  //@ walk
      if (many === 1) kinds++;                       //@ walk
      if (many === k) enough++;                      //@ walk
      if (kinds === enough) best = Math.max(best, end - first + 1);  //@ walk good
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestPiece(String flags, int k) {
    int n = flags.length(), best = 0;                //@ begin
    for (int first = 0; first < n; first++) {
      int[] counts = new int[26];                    //@ walk
      int kinds = 0, enough = 0;                     //@ walk
      for (int end = first; end < n; end++) {        //@ walk
        int many = ++counts[flags.charAt(end) - 'a'];  //@ walk
        if (many == 1) kinds++;                      //@ walk
        if (many == k) enough++;                     //@ walk
        if (kinds == enough) best = Math.max(best, end - first + 1);  //@ walk good
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestPiece(const string& flags, int k) {
  int n = flags.size(), best = 0;                    //@ begin
  for (int first = 0; first < n; first++) {
    vector<int> counts(26, 0);                       //@ walk
    int kinds = 0, enough = 0;                       //@ walk
    for (int end = first; end < n; end++) {          //@ walk
      int many = ++counts[flags[end] - 'a'];         //@ walk
      if (many == 1) kinds++;                        //@ walk
      if (many == k) enough++;                       //@ walk
      if (kinds == enough) best = max(best, end - first + 1);  //@ walk good
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'cut-at-rare-letters',
      name: 'Cut at every rare letter',
      time: 'O(26 · n)', space: 'O(n)',
      cost: 'When a part is cut, at least one letter is missing in all its pieces. So each flag lies in at most 26 parts one inside the other, and each time it is read twice.',
      idea: [
        'Count the letters of a part. If each of them occurs at least `k` times, the whole part is good.',
        'Otherwise some letters are too rare. No good piece in this part can have one of them on it, so cut the part at all places where they hang. Then look at each of the smaller parts in the same way, with new counts.',
        'Parts that are still to be looked at wait on a stack.',
      ],
      right: [
        'If a letter occurs fewer than k times in a part, it does so in each piece of this part. So a good piece never goes over such a flag, and lies in one of the smaller parts as a whole. Nothing is lost by cutting.',
        'A part that is not cut is good from end to end, and no piece in it can be longer. So each good piece is either such a part or lies inside one.',
      ],
      use: 'Short and quick, and it works for every rule of the kind “a thing that is rare in the whole is rare in each part”.',
      views: { flags: { type: 'row', label: 'flags' }, counts: { type: 'map', label: 'letters in this part' }, parts: { type: 'stack', label: 'parts that wait' } },
      *steps({ flags, k }) {
        const cells = [...flags], n = cells.length, parts = [[0, n]]
        let best = 0
        const wait = () => parts.map(([a, b]) => flags.slice(a, b))
        yield { at: 'begin', say: 'The whole chain is the first part.', vars: { k, best }, flags: { cells }, counts: { pairs: [] }, parts: { cells: wait() } }
        while (parts.length) {
          const [a, b] = parts.pop(), part = flags.slice(a, b), all = counted(part), rare = all.filter(([, m]) => m < k).map(([c]) => c)
          if (!rare.length) {
            const better = b - a > best
            best = Math.max(best, b - a)
            yield { at: ['count', 'good'], say: `In ${part} each letter occurs ${k === 1 ? 'often enough' : `at least ${timesOf(k)}`}. ${flagsOf(b - a)}${better ? ', the most so far' : ', not more than before'}.`, vars: { k, best }, flags: { cells, span: { part: [a, b - 1] }, tone: { [better ? 'good' : 'kept']: range(a, b) } }, counts: { pairs: all }, parts: { cells: wait() } }
            continue
          }
          const bad = range(a, b).filter((i) => rare.includes(cells[i])), fresh = []
          let first = a
          for (let i = a; i <= b; i++) if (i === b || rare.includes(cells[i])) { if (i > first) fresh.push([first, i]); first = i + 1 }
          parts.push(...fresh)
          yield { at: ['count', 'cut', ...(fresh.length ? ['part'] : [])], say: `In ${part} ${rare.length === 1 ? `the ${rare[0]} is` : `${and(rare)} are`} too rare. ${fresh.length ? `Cut there, and ${and(fresh.map(([p, q]) => flags.slice(p, q)))} ${fresh.length === 1 ? 'is' : 'are'} left.` : 'Nothing is left of it.'}`, vars: { k, best }, flags: { cells, span: { part: [a, b - 1] }, tone: { bad, pair: fresh.flatMap(([p, q]) => range(p, q)) } }, counts: { pairs: all, tone: { bad: rare } }, parts: { cells: wait() } }
        }
        yield { at: 'end', say: best ? `No part is waiting. The longest good piece has ${flagsOf(best)}.` : 'No part is waiting, and none was good. Return 0.', vars: { best }, flags: { cells }, counts: { pairs: [] }, parts: { cells: [] } }
        return best
      },
      code: {
        python: `
def longest_piece(flags, k):
    best, parts = 0, [flags]                         #@ begin
    while parts:
        part = parts.pop()                           #@ count
        rare = [c for c in set(part) if part.count(c) < k]   #@ count
        if not rare:                                 #@ count
            best = max(best, len(part))              #@ good
            continue                                 #@ good
        for letter in rare:                          #@ cut
            part = part.replace(letter, " ")         #@ cut
        parts.extend(part.split())                   #@ cut part
    return best                                      #@ end
`,
        js: `
function longestPiece(flags, k) {
  const parts = [[0, flags.length]];                 //@ begin
  let best = 0;                                      //@ begin
  while (parts.length) {
    const [start, stop] = parts.pop();               //@ count
    const counts = new Array(26).fill(0);            //@ count
    for (let i = start; i < stop; i++) counts[flags.charCodeAt(i) - 97]++;  //@ count
    if (counts.every((many) => many === 0 || many >= k)) {  //@ count
      best = Math.max(best, stop - start);           //@ good
      continue;                                      //@ good
    }
    let first = start;                               //@ cut
    for (let i = start; i <= stop; i++) {            //@ cut
      if (i < stop && counts[flags.charCodeAt(i) - 97] >= k) continue;  //@ cut
      if (i > first) parts.push([first, i]);         //@ cut part
      first = i + 1;                                 //@ cut
    }
  }
  return best;                                       //@ end
}
`,
        java: `
import java.util.ArrayDeque;

class Solution {
  static int longestPiece(String flags, int k) {
    ArrayDeque<int[]> parts = new ArrayDeque<>();    //@ begin
    parts.push(new int[] {0, flags.length()});       //@ begin
    int best = 0;                                    //@ begin
    while (!parts.isEmpty()) {
      int[] part = parts.pop();                      //@ count
      int[] counts = new int[26];                    //@ count
      for (int i = part[0]; i < part[1]; i++) counts[flags.charAt(i) - 'a']++;  //@ count
      boolean good = true;                           //@ count
      for (int many : counts) good &= many == 0 || many >= k;  //@ count
      if (good) {                                    //@ count
        best = Math.max(best, part[1] - part[0]);    //@ good
        continue;                                    //@ good
      }
      int first = part[0];                           //@ cut
      for (int i = first; i <= part[1]; i++) {       //@ cut
        if (i < part[1] && counts[flags.charAt(i) - 'a'] >= k) continue;  //@ cut
        if (i > first) parts.push(new int[] {first, i});  //@ cut part
        first = i + 1;                               //@ cut
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int longestPiece(const string& flags, int k) {
  vector<pair<int, int>> parts = {{0, (int)flags.size()}};  //@ begin
  int best = 0;                                      //@ begin
  while (!parts.empty()) {
    auto [start, stop] = parts.back();               //@ count
    parts.pop_back();                                //@ count
    vector<int> counts(26, 0);                       //@ count
    for (int i = start; i < stop; i++) counts[flags[i] - 'a']++;  //@ count
    bool good = true;                                //@ count
    for (int many : counts) good = good && (many == 0 || many >= k);  //@ count
    if (good) {                                      //@ count
      best = max(best, stop - start);                //@ good
      continue;                                      //@ good
    }
    int first = start;                               //@ cut
    for (int i = start; i <= stop; i++) {            //@ cut
      if (i < stop && counts[flags[i] - 'a'] >= k) continue;  //@ cut
      if (i > first) parts.push_back({first, i});    //@ cut part
      first = i + 1;                                 //@ cut
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-window-for-each-number-of-kinds',
      name: 'One window for each number of kinds',
      time: 'O(26 · n)', space: 'O(26)',
      cost: 'At most 26 windows go over the chain. In each of them every flag comes in once and goes out once at most.',
      idea: [
        'A window does not know what to do with a letter that is too rare: more flags may help, or make new letters rare. So give it a clear rule. Say beforehand that the piece has exactly `wanted` different letters, and do this for 1, 2, 3 and so on up to 26.',
        'Now the window may grow as long as it has at most `wanted` kinds. One kind too many, and flags leave on the left until a kind is gone.',
        'Keep the two numbers from the first way, the kinds and how many of them occur at least `k` times. If the second one is `wanted`, the window is good.',
      ],
      right: [
        'Take the longest good piece, with w kinds and an end somewhere. In the round for w, the window with this end is the longest one with at most w kinds. So it contains the piece, has the same w letters, and each of them at least as often.',
        'So this window is good too, and it is found. As the piece was the longest, it is the piece itself.',
      ],
      use: 'When a window has nothing to go by: fix one more number so that longer is always better up to a border. A piece of w kinds has at least w · k flags, so the rounds may stop when that is more than the chain has.',
      views: { flags: { type: 'row', label: 'flags' }, counts: { type: 'map', label: 'letters in the window' } },
      *steps({ flags, k }) {
        const cells = [...flags], n = cells.length, kinds = new Set(cells).size
        let best = 0
        yield { at: 'begin', say: `The chain has ${kinds === 1 ? 'one letter only, so there is one round' : `${kinds} different letters, so there are up to ${kinds} rounds`}.`, vars: { k, best }, flags: { cells }, counts: { pairs: [] } }
        for (let wanted = 1; wanted <= kinds && wanted * k <= n; wanted++) {
          let first = 0, end = 0
          const many = () => new Set(cells.slice(first, end)).size
          while (end < n) {
            const old = first, extra = cells[end], full = many() === wanted && !cells.slice(first, end).includes(extra)
            end++
            while (many() > wanted) first++
            while (end < n && new Set(cells.slice(first, end + 1)).size <= wanted) end++
            const piece = flags.slice(first, end), all = counted(piece), rare = all.filter(([, m]) => m < k).map(([c]) => c), enough = all.length - rare.length, good = enough === wanted, better = good && piece.length > best
            if (good) best = Math.max(best, piece.length)
            const head = full ? `The ${extra} is one kind too many, and ${flags.slice(old, first)} goes out.` : `Round for ${wanted} ${wanted === 1 ? 'kind' : 'kinds'} of letters.`
            yield { at: [...(full ? ['come', 'shrink'] : ['round', 'come']), ...(good ? ['good'] : [])], say: `${head} The window grows to ${piece}. ${good ? `Good: ${flagsOf(piece.length)}${better ? ', the most so far' : ''}.` : rare.length ? `${and(rare)} ${rare.length === 1 ? 'is' : 'are'} too rare.` : 'It has too few kinds.'}`, vars: { wanted, enough, best }, flags: { cells, span: { window: [first, end - 1] }, tone: { [better ? 'good' : good ? 'kept' : 'pair']: range(first, end).filter((i) => !rare.includes(cells[i])), bad: range(first, end).filter((i) => rare.includes(cells[i])), gone: range(0, first) } }, counts: { pairs: all, tone: { bad: rare } } }
          }
        }
        yield { at: 'end', say: best ? `All rounds are over. The longest good piece has ${flagsOf(best)}.` : 'No round found a good piece, so return 0.', vars: { best }, flags: { cells }, counts: { pairs: [] } }
        return best
      },
      code: {
        python: `
def longest_piece(flags, k):
    n, best = len(flags), 0                          #@ begin
    kinds_in_all = len(set(flags))                   #@ begin
    letters = [ord(c) - 97 for c in flags]           #@ begin
    for wanted in range(1, min(kinds_in_all, n // k) + 1):
        counts = [0] * 26                            #@ round
        first = kinds = enough = 0                   #@ round
        for end, letter in enumerate(letters):       #@ come
            many = counts[letter] = counts[letter] + 1   #@ come
            if many == 1:                            #@ come
                kinds += 1
            if many == k:                            #@ come
                enough += 1
            while kinds > wanted:                    #@ come
                old = letters[first]                 #@ shrink
                if counts[old] == k:                 #@ shrink
                    enough -= 1
                counts[old] -= 1                     #@ shrink
                if counts[old] == 0:                 #@ shrink
                    kinds -= 1                       #@ shrink
                first += 1                           #@ shrink
            if enough == wanted and end - first >= best:
                best = end - first + 1               #@ good
    return best                                      #@ end
`,
        js: `
function longestPiece(flags, k) {
  const n = flags.length, all = new Set(flags).size; //@ begin
  let best = 0;                                      //@ begin
  for (let wanted = 1; wanted <= all && wanted * k <= n; wanted++) {
    const counts = new Array(26).fill(0);            //@ round
    let first = 0, kinds = 0, enough = 0;            //@ round
    for (let end = 0; end < n; end++) {              //@ come
      const many = ++counts[flags.charCodeAt(end) - 97];  //@ come
      if (many === 1) kinds++;                       //@ come
      if (many === k) enough++;                      //@ come
      while (kinds > wanted) {                       //@ come
        const left = --counts[flags.charCodeAt(first++) - 97];  //@ shrink
        if (left === k - 1) enough--;                //@ shrink
        if (left === 0) kinds--;                     //@ shrink
      }
      if (enough === wanted) best = Math.max(best, end - first + 1);  //@ come good
    }
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int longestPiece(String flags, int k) {
    int n = flags.length(), best = 0;                //@ begin
    int all = (int) flags.chars().distinct().count();  //@ begin
    for (int wanted = 1; wanted <= all && (long) wanted * k <= n; wanted++) {
      int[] counts = new int[26];                    //@ round
      int first = 0, kinds = 0, enough = 0;          //@ round
      for (int end = 0; end < n; end++) {            //@ come
        int many = ++counts[flags.charAt(end) - 'a'];  //@ come
        if (many == 1) kinds++;                      //@ come
        if (many == k) enough++;                     //@ come
        while (kinds > wanted) {                     //@ come
          int left = --counts[flags.charAt(first++) - 'a'];  //@ shrink
          if (left == k - 1) enough--;               //@ shrink
          if (left == 0) kinds--;                    //@ shrink
        }
        if (enough == wanted) best = Math.max(best, end - first + 1);  //@ come good
      }
    }
    return best;                                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <vector>
using namespace std;

int longestPiece(const string& flags, int k) {
  int n = flags.size(), best = 0;                    //@ begin
  int all = set<char>(flags.begin(), flags.end()).size();  //@ begin
  for (int wanted = 1; wanted <= all && (long long)wanted * k <= n; wanted++) {
    vector<int> counts(26, 0);                       //@ round
    int first = 0, kinds = 0, enough = 0;            //@ round
    for (int end = 0; end < n; end++) {              //@ come
      int many = ++counts[flags[end] - 'a'];         //@ come
      if (many == 1) kinds++;                        //@ come
      if (many == k) enough++;                       //@ come
      while (kinds > wanted) {                       //@ come
        int left = --counts[flags[first++] - 'a'];   //@ shrink
        if (left == k - 1) enough--;                 //@ shrink
        if (left == 0) kinds--;                      //@ shrink
      }
      if (enough == wanted) best = max(best, end - first + 1);  //@ come good
    }
  }
  return best;                                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Shrinks while a letter is rare',
      js: `
function longestPiece(flags, k) {
  const counts = new Array(26).fill(0);
  let first = 0, kinds = 0, enough = 0, best = 0;
  for (let end = 0; end < flags.length; end++) {
    const many = ++counts[flags.charCodeAt(end) - 97];
    if (many === 1) kinds++;
    if (many === k) enough++;
    while (kinds > enough) {
      const left = --counts[flags.charCodeAt(first++) - 97];
      if (left === k - 1) enough--;
      if (left === 0) kinds--;
    }
    best = Math.max(best, end - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Cuts only once',
      js: `
function longestPiece(flags, k) {
  const counts = {};
  for (const c of flags) counts[c] = (counts[c] || 0) + 1;
  let best = 0, size = 0;
  for (const c of flags) {
    size = counts[c] >= k ? size + 1 : 0;
    best = Math.max(best, size);
  }
  return best;
}
`,
    },
    {
      name: 'Goes on with the longest part only',
      js: `
function longestPiece(flags, k) {
  let part = flags;
  while (part.length) {
    const counts = {};
    for (const c of part) counts[c] = (counts[c] || 0) + 1;
    if (Object.values(counts).every((many) => many >= k)) return part.length;
    let longest = '', first = 0;
    for (let i = 0; i <= part.length; i++) {
      if (i < part.length && counts[part[i]] >= k) continue;
      if (i - first > longest.length) longest = part.slice(first, i);
      first = i + 1;
    }
    part = longest;
  }
  return 0;
}
`,
    },
    {
      name: 'Tries the largest number of kinds only',
      js: `
function longestPiece(flags, k) {
  const wanted = new Set(flags).size, counts = new Array(26).fill(0);
  let enough = 0, best = 0;
  for (let end = 0; end < flags.length; end++) {
    if (++counts[flags.charCodeAt(end) - 97] === k) enough++;
    if (enough === wanted) best = end + 1;
  }
  return best;
}
`,
    },
    {
      name: 'Wants each letter exactly k times',
      js: `
function longestPiece(flags, k) {
  let best = 0;
  for (let first = 0; first < flags.length; first++) {
    const counts = new Array(26).fill(0);
    let kinds = 0, enough = 0;
    for (let end = first; end < flags.length; end++) {
      const many = ++counts[flags.charCodeAt(end) - 97];
      if (many > k) break;
      if (many === 1) kinds++;
      if (many === k) enough++;
      if (kinds === enough) best = Math.max(best, end - first + 1);
    }
  }
  return best;
}
`,
    },
    {
      name: 'Forgets the part behind the last cut',
      js: `
function longestPiece(flags, k) {
  const counts = {};
  for (const c of flags) counts[c] = (counts[c] || 0) + 1;
  if (Object.values(counts).every((many) => many >= k)) return flags.length;
  let best = 0, first = 0;
  for (let i = 0; i < flags.length; i++) {
    if (counts[flags[i]] >= k) continue;
    if (i - first > best) best = Math.max(best, longestPiece(flags.slice(first, i), k));
    first = i + 1;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Shrinking when a letter is rare', text: 'At the beginning every letter is rare. A window that throws flags out until no letter is rare is empty again after each step. A rare letter may still come again, so it is no reason to shrink.', wrong: 'Shrinks while a letter is rare', shows: { flags: 'noon', k: 2 } },
    { title: 'Not counting again after a cut', text: 'A letter that occurs often enough in the whole chain can be rare in a part. So each part needs its own counts, and may have to be cut again.', wrong: 'Cuts only once', shows: { flags: 'babzcbcc', k: 2 } },
    { title: 'Following the longest part', text: 'The longest part can fall to pieces while a short one is good as it is. Look at all parts that are longer than the best piece so far.', wrong: 'Goes on with the longest part only', shows: { flags: 'pqrspqxmm', k: 2 } },
    { title: 'Losing the last part', text: 'If a part is closed only where a rare letter hangs, the flags behind the last rare letter are never looked at. Treat the end of the chain like a cut.', wrong: 'Forgets the part behind the last cut', shows: { flags: 'xyzgogogo', k: 3 } },
  ],
  questions: [
    { q: 'Why can the usual window not work here?', a: 'It needs a rule that goes one way: a good piece stays good when it gets shorter, or when it gets longer. Here neither holds. aa is good for two children, aab is not, and aabb is good again.' },
    { q: 'How deep can the cuts go?', a: 'Each cut takes at least one letter out of all parts below it. With 26 letters that is 26 levels at most. In a chain like abacaba for two children, each level needs its own cut.' },
    { q: 'What if there are thousands of different kinds?', a: 'Then both quick ways get slower with the number of kinds. Cutting can still be made quick: look for a rare kind from both ends of the part at once, so that only the smaller side is counted again.' },
    { q: 'May the cut be made at one rare flag at a time?', a: 'Yes, the answer is the same. But a part with many rare flags is then counted once for each of them, and that can take n² steps.' },
  ],
  related: ['longest-stretch-with-at-most-k-kinds', 'count-stretches-with-exactly-k-kinds', 'longest-stretch-with-no-letter-more-than-twice', 'longest-stretch-of-one-letter-after-k-changes'],
}
