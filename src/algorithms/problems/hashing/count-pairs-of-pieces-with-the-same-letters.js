const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const pairsOf = (k) => (k === 1 ? '1 pair' : `${k} pairs`)
const sorted = (piece) => [...piece].sort().join('')
const kindsOf = (garland) => [...new Set(garland)].sort()
// Small numbers for the picture, rolled again as long as two different handfuls of letters would meet in one total
const POOL = [512, 37, 145, 268, 391, 76, 623, 184, 437, 859, 93, 706]
function rolled(garland) {
  for (let shift = 0; ; shift++) {
    const number = new Map(kindsOf(garland).map((c, i) => [c, POOL[(i * 5 + shift + 1) % 12] + 11 * Math.floor(shift / 12) * (i + 1)])), seen = new Map()
    const meets = range(1, garland.length).some((size) => range(0, garland.length - size + 1).some((left) => {
      const piece = garland.slice(left, left + size), key = `${size} ${[...piece].reduce((sum, c) => sum + number.get(c), 0)}`, same = seen.get(key)
      seen.set(key, sorted(piece))
      return same !== undefined && same !== sorted(piece)
    }))
    if (!meets) return number
  }
}

export default {
  rank: 2006,
  title: 'Count pairs of pieces with the same letters',
  also: ['pairs of substrings that are anagrams', 'anagrammatic pairs of substrings', 'unordered anagram pairs in a string'],
  level: 'medium',
  sections: ['strings'],
  parts: { hashing: 'anagrams', strings: 'rearrange-letters' },
  tags: ['hash map', 'counting', 'rolling hash', 'randomness'],
  topics: ['hash-tables'],
  about: 'A frame shows a piece of a garland of letters. Count the pairs of frames in which the same letters hang, in any order.',

  task: [
    'A garland of paper letters hangs in a shop window, given as the text `garland`. A frame shows some neighbouring letters of it: a single one, several, or all of them.',
    'Two frames at different places **match** if the same letters hang in both, each of them equally often. The order of the letters does not matter. The two frames may overlap, and they may also read exactly the same.',
    'Return how many pairs of frames match. A pair counts once, no matter which of the two you name first.',
  ],
  call: {
    name: 'matchingFrames',
    takes: { garland: { type: 'string', label: 'Letters of the garland', least: 1, upTo: 1000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int',
  },
  examples: [
    { in: { garland: 'papaya' }, out: 9, why: 'One letter: 1 pair of p and 3 pairs of a. Two letters: pa, ap and pa make 3 pairs, ay and ya make 1. Four letters: apay and paya make 1. With three and with five letters nothing matches.' },
    { in: { garland: 'kiwi' }, out: 2, why: 'The two i, and the frames iw and wi, which share the w.' },
    { in: { garland: 'melon' }, out: 0, why: 'All letters are different, so no two frames hold the same ones.' },
  ],
  limits: [
    { is: '1 to 1,000 letters', so: 'There are half a million frames. Looking at every letter of every frame would be 167 million looks, and sorting costs more still.' },
    { is: 'Only small letters from a to z', so: 'Letters can be counted with 26 counters, or stand for 26 numbers.' },
  ],
  hints: [
    'Only frames of the same size can match. So take one size after the other, and push a frame of this size along the garland.',
    'Comparing each frame with each other is not needed. Give every frame a signature that is the same for the same letters, and count in a map how often each signature came before.',
    'When the frame moves by one place, one letter leaves and one comes in. So the signature should be something you can mend in one step: a sum, in which every letter has a number of its own.',
  ],
  asks: {
    views: { garland: { type: 'row', label: 'garland' } },
    *steps({ garland }) {
      const cells = [...garland], draw = (say, tone = {}, span = {}) => ({ say, garland: { cells, tone, span } })
      yield draw('Six letters hang in a row.')
      yield draw('These two frames match: both hold one p and one a.', { good: [0, 1, 2, 3] }, { first: [0, 1], second: [2, 3] })
      yield draw('Frames may share a letter. pa and ap match as well.', { good: [0, 1, 2] }, { first: [0, 1], second: [1, 2] })
      yield draw('pap and apa hold the same kinds, but not equally often. They do not match.', { bad: [0, 1, 2, 3] }, { first: [0, 2], second: [1, 3] })
      yield draw('apay and paya match: two a, one p and one y.', { good: [1, 2, 3, 4, 5] }, { first: [1, 4], second: [2, 5] })
      yield draw('Counted over all sizes, 9 pairs of frames match.')
    },
  },
  hidden: [
    { name: 'One letter', in: { garland: 'q' }, breaks: 'Code that takes it for granted that there are two frames. Here there is one, and no partner for it.' },
    { name: 'The same letter all along', in: { garland: 'ggggg' }, breaks: 'Adding 1 for each frame that was there before, instead of one for each earlier partner. Five equal letters make 10 pairs.', catches: ['Counts a repeated signature only once', 'Leaves out frames that read the same'] },
    { name: 'Two pairs that match', in: { garland: 'lily' }, breaks: 'Counting every pair from both sides. Only l with l and li with il match here, so it is 2 and not 4.', catches: ['Counts each pair in both orders'] },
    { name: 'The same kinds, not equally often', in: { garland: 'mamxama' }, breaks: 'Comparing which letters there are. mam and ama have the same two kinds, in other amounts.', catches: ['Only looks at which letters there are'] },
    { name: 'Letters that add up', in: { garland: 'adkbc' }, breaks: 'Adding up the places in the alphabet. a and d make 5, and so do b and c.', catches: ['Adds up the places in the alphabet'] },
    { name: 'Two and two', in: { garland: 'eett' }, breaks: 'Joining numbers with XOR. Two equal letters cancel out, so ee looks like tt.', catches: ['Joins the random numbers with XOR'] },
    { name: 'Frames that share letters', in: { garland: 'rosr' }, breaks: 'Allowing only frames that lie apart. ros and osr share two letters and match.', catches: ['Only takes frames that lie apart'] },
    { name: 'A letter that comes back at the end', in: { garland: 'zebraz' }, breaks: 'Leaving out the largest size, one less than the whole garland. zebra and ebraz match.' },
    { name: 'Two hundred equal letters', size: 200, make: (r, n) => ({ garland: 'z'.repeat(n) }), want: ({ garland }) => { const n = garland.length; return ((n - 1) * n * (n + 1)) / 6 }, breaks: 'Anything that is off by one in the number of partners. Here all frames of a size match, 1,333,300 pairs in all.', catches: ['Counts a repeated signature only once', 'Counts each pair in both orders'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Sorting the letters of every frame. That is 167 million letters to sort.', catches: ['sort-each'] },
    { name: 'Largest size, with a long run', size: 1000, make: (r, n) => ({ garland: r.word(n - (n >> 2), 'abcdefghijklmnopqrstuvwxyz') + 'z'.repeat(n >> 2) }), breaks: 'Walking through all earlier frames with the same signature. In the run of 250 z there are millions of pairs.', catches: ['sort-each'] },
    { name: 'Largest size, two halves', size: 1000, make: (r, n) => { const half = r.word(n >> 1, 'abcdefghijklmnopqrstuvwxyz'); return { garland: half + [...half].reverse().join('') + 'k'.repeat(n & 1) } }, breaks: 'Sorting every frame, or a signature that depends on the order. The second half reads backwards.', catches: ['sort-each'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ garland: r.word(n, n > 8 ? 'abcdefghijklmnopqrstuvwxyz' : r.pick(['ab', 'abc', 'abcd', 'abcde'])) }),
  worst: (n) => ({ garland: range(0, n).map((i) => 'abcdefghijklmnopqrstuvwxyz'[(i * i + 3 * i) % 26]).join('') }),

  approaches: [
    {
      id: 'sort-each',
      name: 'Sort the letters of every frame',
      time: 'O(n³ log n)', space: 'O(n²)',
      cost: 'There are about n² / 2 frames with n / 3 letters on average, and each is sorted. For 100 letters that is quick, for 1,000 there are 167 million letters to sort.',
      idea: [
        'Lay the letters of a frame in the order of the alphabet. Then two frames match exactly when they read the same: pa and ap both become ap.',
        'Take one size after the other. For each frame look up in a map how often its sorted text came before. So many pairs are new.',
      ],
      right: 'The sorted text says which letters hang in the frame and how often each, and nothing about their order. A match is found at its later frame, which meets every earlier partner once, so no pair is counted twice and none is missing.',
      use: 'For short texts, or when the pieces are given one by one and do not overlap.',
      views: { garland: { type: 'row', label: 'garland' }, frames: { type: 'grid', label: 'frames of this size, and below them sorted' }, seen: { type: 'map', label: 'sorted letters → frames' } },
      *steps({ garland }) {
        const n = garland.length, cells = [...garland]
        let pairs = 0
        yield { at: 'begin', say: 'Look at the frames size by size. Frames of different size never match.', vars: { n, pairs }, garland: { cells }, frames: { rows: [cells] }, seen: { pairs: [] } }
        for (const size of range(1, n)) {
          const pieces = range(0, n - size + 1).map((left) => garland.slice(left, left + size)), seen = new Map()
          for (const piece of pieces) seen.set(sorted(piece), (seen.get(sorted(piece)) ?? 0) + 1)
          const several = [...seen].filter(([, many]) => many > 1), more = several.reduce((sum, [, many]) => sum + (many * (many - 1)) / 2, 0), best = several[0]?.[0]
          pairs += more
          const say = several.length ? `${several.slice(0, 2).map(([key, many]) => `${key} comes ${many} times: ${pairsOf((many * (many - 1)) / 2)}`).join('. ')}${several.length > 2 ? ', and so on' : ''}` : 'no two are the same'
          yield {
            at: ['size', 'sort', 'count'], say: `Size ${size}, each frame sorted: ${say}.`, vars: { size, pairs }, garland: { cells, span: { frame: [0, size - 1] } },
            frames: { rows: [pieces, pieces.map(sorted)], tone: { good: pieces.flatMap((piece, i) => (sorted(piece) === best ? [[1, i]] : [])), pair: pieces.flatMap((piece, i) => (sorted(piece) !== best && seen.get(sorted(piece)) > 1 ? [[1, i]] : [])) } },
            seen: { pairs: [...seen], tone: { good: best ? [best] : [], pair: several.slice(1).map(([key]) => key) } },
          }
        }
        yield { at: 'end', say: `The whole garland is one frame without a partner. So there are ${pairsOf(pairs)}.`, vars: { pairs }, garland: { cells }, frames: { rows: [cells] }, seen: { pairs: [] } }
        return pairs
      },
      code: {
        python: `
def matching_frames(garland):
    n, pairs = len(garland), 0                     #@ begin
    for size in range(1, n):
        seen = {}                                  #@ size
        for left in range(n - size + 1):
            key = "".join(sorted(garland[left:left + size]))       #@ sort
            pairs += seen.get(key, 0)              #@ count
            seen[key] = seen.get(key, 0) + 1       #@ count
    return pairs                                   #@ end
`,
        js: `
function matchingFrames(garland) {
  const n = garland.length;                        //@ begin
  let pairs = 0;                                   //@ begin
  for (let size = 1; size < n; size++) {
    const seen = new Map();                        //@ size
    for (let left = 0; left + size <= n; left++) {
      const key = [...garland.slice(left, left + size)].sort().join("");   //@ sort
      const before = seen.get(key) ?? 0;           //@ count
      pairs += before;                             //@ count
      seen.set(key, before + 1);                   //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int matchingFrames(String garland) {
    int n = garland.length(), pairs = 0;           //@ begin
    for (int size = 1; size < n; size++) {
      Map<String, Integer> seen = new HashMap<>(); //@ size
      for (int left = 0; left + size <= n; left++) {
        char[] piece = garland.substring(left, left + size).toCharArray();     //@ sort
        Arrays.sort(piece);                        //@ sort
        String key = new String(piece);            //@ sort
        int before = seen.getOrDefault(key, 0);    //@ count
        pairs += before;                           //@ count
        seen.put(key, before + 1);                 //@ count
      }
    }
    return pairs;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <unordered_map>
using namespace std;

int matchingFrames(const string& garland) {
  int n = garland.size(), pairs = 0;               //@ begin
  for (int size = 1; size < n; size++) {
    unordered_map<string, int> seen;               //@ size
    for (int left = 0; left + size <= n; left++) {
      string key = garland.substr(left, size);     //@ sort
      sort(key.begin(), key.end());                //@ sort
      pairs += seen[key]++;                        //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
    {
      id: 'carry-counts',
      name: 'Push the frame along with 26 counters',
      time: 'O(n²)', space: 'O(n)',
      cost: 'A step of the frame changes two counters. Only writing the 26 counters down as a key costs more, so there are about 26 · n² / 2 small steps, 13 million for 1,000 letters.',
      idea: [
        'The sorted text holds nothing but how often each letter is there. So keep these numbers instead, one counter for each letter of the alphabet.',
        'Push the frame along by one place: the letter that leaves takes 1 off its counter, the one that comes in adds 1. All others stay as they are, however long the frame is.',
      ],
      right: 'The counters always say how often each letter hangs in the frame, because each step takes back exactly what left and adds what came. Equal counters mean the same letters equally often, and that is what a match is.',
      use: 'When you want no chance in it at all. The key grows with the number of different letters, so it suits a small alphabet.',
      views: { garland: { type: 'row', label: 'garland' }, counts: { type: 'map', label: 'letter → how often in the frame' }, seen: { type: 'map', label: 'counters → frames' } },
      *steps({ garland }) {
        const n = garland.length, cells = [...garland], kinds = kindsOf(garland)
        const countsOf = (left, size) => kinds.map((c) => [c, [...garland.slice(left, left + size)].filter((x) => x === c).length]), keyOf = (counts) => counts.map(([, many]) => many).join(' ')
        let pairs = 0
        yield { at: 'begin', say: `One counter for each letter. The picture shows only those for ${join(kinds)}.`, vars: { n, pairs }, garland: { cells }, counts: { pairs: kinds.map((c) => [c, 0]) }, seen: { pairs: [] } }
        for (const size of range(1, n)) {
          const seen = new Map()
          for (const left of range(0, n - size + 1)) {
            const counts = countsOf(left, size), key = keyOf(counts), before = seen.get(key) ?? 0, out = garland[left - 1], come = garland[left + size - 1]
            pairs += before
            seen.set(key, before + 1)
            const move = !left ? `Size ${size}. The first frame holds ${garland.slice(0, size)}, so the counters are ${key}` : out === come ? `${out} leaves and ${come} comes in, the counters stay ${key}` : `${out} leaves, ${come} comes in: ${key}`
            yield {
              at: [left ? 'slide' : 'first', 'count'], say: `${move}. ${before ? `That came ${before === 1 ? 'once' : `${before} times`} before, ${pairsOf(before)} more` : left ? 'New' : 'Write that down'}.`, vars: { size, left, pairs },
              garland: { cells, span: { frame: [left, left + size - 1] }, tone: left ? { gone: [left - 1], now: [left + size - 1] } : { now: range(0, size) } },
              counts: { pairs: counts, tone: { now: left ? (out === come ? [] : [out, come]) : [...new Set(garland.slice(0, size))] } }, seen: { pairs: [...seen], tone: { [before ? 'good' : 'now']: [key] } },
            }
          }
        }
        yield { at: 'end', say: `All sizes are done, with ${pairsOf(pairs)} in total.`, vars: { pairs }, garland: { cells }, counts: { pairs: kinds.map((c) => [c, 0]) }, seen: { pairs: [] } }
        return pairs
      },
      code: {
        python: `
def matching_frames(garland):
    letters = [ord(c) - 97 for c in garland]       #@ begin
    n, pairs = len(letters), 0                     #@ begin
    for size in range(1, n):
        seen, count = {}, [0] * 26                 #@ first
        for c in letters[:size]:
            count[c] += 1                          #@ first
        for left in range(n - size + 1):
            if left:
                count[letters[left - 1]] -= 1      #@ slide
                count[letters[left + size - 1]] += 1               #@ slide
            key = tuple(count)                     #@ count
            pairs += seen.get(key, 0)              #@ count
            seen[key] = seen.get(key, 0) + 1       #@ count
    return pairs                                   #@ end
`,
        js: `
function matchingFrames(garland) {
  const letters = [...garland].map((c) => c.charCodeAt(0) - 97);           //@ begin
  const n = letters.length;                        //@ begin
  let pairs = 0;                                   //@ begin
  for (let size = 1; size < n; size++) {
    const seen = new Map();                        //@ first
    const count = Array(26).fill(0);               //@ first
    for (let i = 0; i < size; i++) count[letters[i]]++;    //@ first
    for (let left = 0; left + size <= n; left++) {
      if (left) {
        count[letters[left - 1]]--;                //@ slide
        count[letters[left + size - 1]]++;         //@ slide
      }
      const key = String.fromCharCode(...count);   //@ count
      const before = seen.get(key) ?? 0;           //@ count
      pairs += before;                             //@ count
      seen.set(key, before + 1);                   //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int matchingFrames(String garland) {
    char[] letters = garland.toCharArray();        //@ begin
    int n = letters.length, pairs = 0;             //@ begin
    for (int size = 1; size < n; size++) {
      Map<String, Integer> seen = new HashMap<>(); //@ first
      char[] count = new char[26];                 //@ first
      for (int i = 0; i < size; i++) count[letters[i] - 'a']++;    //@ first
      for (int left = 0; left + size <= n; left++) {
        if (left > 0) {
          count[letters[left - 1] - 'a']--;        //@ slide
          count[letters[left + size - 1] - 'a']++; //@ slide
        }
        String key = new String(count);            //@ count
        int before = seen.getOrDefault(key, 0);    //@ count
        pairs += before;                           //@ count
        seen.put(key, before + 1);                 //@ count
      }
    }
    return pairs;                                  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

int matchingFrames(const string& garland) {
  int n = garland.size(), pairs = 0;               //@ begin
  for (int size = 1; size < n; size++) {
    unordered_map<u16string, int> seen;            //@ first
    u16string count(26, 0);                        //@ first
    for (int i = 0; i < size; i++) count[garland[i] - 'a']++;      //@ first
    for (int left = 0; left + size <= n; left++) {
      if (left) {
        count[garland[left - 1] - 'a']--;          //@ slide
        count[garland[left + size - 1] - 'a']++;   //@ slide
      }
      pairs += seen[count]++;                      //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
    {
      id: 'one-total',
      name: 'Give each letter a random number and add up',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n² / 2 frames takes one subtraction, one addition and one look into the map. For 1,000 letters that is half a million times three steps.',
      idea: [
        'The 26 counters can be pressed into one number. Roll a large random number for each letter and add up those in the frame. The order plays no part in a sum, and every letter goes into it as often as it hangs there.',
        'The sum is mended in one step: take off the number of the letter that leaves, add the one that comes in. A map from sums to frames says how many partners came before.',
      ],
      right: 'The same letters always give the same sum. Two different handfuls of letters agree only if the random numbers happen to fit together. With 64 bits that is one chance in 18 quintillion for each pair of frames, and there are at most 167 million pairs.',
      use: 'The best way here, and wherever pieces of a list have to be compared without regard to the order.',
      views: { garland: { type: 'row', label: 'garland' }, number: { type: 'map', label: 'letter → its random number' }, seen: { type: 'map', label: 'total → frames of this size' } },
      *steps({ garland }) {
        const n = garland.length, cells = [...garland], number = rolled(garland), totalOf = (left, size) => [...garland.slice(left, left + size)].reduce((sum, c) => sum + number.get(c), 0)
        let pairs = 0
        yield { at: 'roll', say: 'Each letter gets a random number. Here they are small, in the code they have up to 64 bits.', vars: { pairs }, garland: { cells }, number: { pairs: [...number] }, seen: { pairs: [] } }
        for (const size of range(1, n)) {
          const seen = new Map()
          for (const left of range(0, n - size + 1)) {
            const total = totalOf(left, size), before = seen.get(total) ?? 0, out = garland[left - 1], come = garland[left + size - 1], start = [...garland.slice(0, size)]
            pairs += before
            seen.set(total, before + 1)
            const move = !left ? `Size ${size}, first frame: ${size > 4 ? `all its numbers make ${total}` : size > 1 ? `${start.map((c) => number.get(c)).join(' + ')} = ${total}` : `${come} is ${total}`}` : out === come ? `${out} out, ${come} in, the total stays ${total}` : `${out} out, ${come} in: ${totalOf(left - 1, size)} − ${number.get(out)} + ${number.get(come)} = ${total}`
            yield {
              at: [left ? 'slide' : 'first', left ? 'count' : 'first'], say: `${move}. ${before ? `It was there ${before === 1 ? 'once' : `${before} times`}: ${pairsOf(before)} more` : left ? 'Not there yet' : 'It goes into the map'}.`, vars: { size, total, pairs },
              garland: { cells, span: { frame: [left, left + size - 1] }, tone: left ? { gone: [left - 1], now: [left + size - 1] } : { now: range(0, size) } },
              number: { pairs: [...number], tone: { now: left ? (out === come ? [] : [out, come]) : [...new Set(start)] } }, seen: { pairs: [...seen], tone: { [before ? 'good' : 'now']: [total] } },
            }
          }
        }
        yield { at: 'end', say: `Every size had its turn: ${pairsOf(pairs)}.`, vars: { pairs }, garland: { cells }, number: { pairs: [...number] }, seen: { pairs: [] } }
        return pairs
      },
      code: {
        python: `
import random

def matching_frames(garland):
    number = {c: random.getrandbits(64) for c in set(garland)}     #@ roll
    values = [number[c] for c in garland]          #@ roll
    n, pairs = len(garland), 0                     #@ roll
    for size in range(1, n):
        total = sum(values[:size])                 #@ first
        seen = {total: 1}                          #@ first
        for left in range(1, n - size + 1):
            total += values[left + size - 1] - values[left - 1]    #@ slide
            before = seen.get(total, 0)            #@ count
            pairs += before                        #@ count
            seen[total] = before + 1               #@ count
    return pairs                                   #@ end
`,
        js: `
function matchingFrames(garland) {
  const { random, floor } = Math, number = new Map();      //@ roll
  for (const c of garland) number.set(c, floor(random() * 2 ** 43));       //@ roll
  const values = [...garland].map((c) => number.get(c));   //@ roll
  const n = values.length;                         //@ roll
  let pairs = 0;                                   //@ roll
  for (let size = 1; size < n; size++) {
    let total = 0;                                 //@ first
    for (let i = 0; i < size; i++) total += values[i];     //@ first
    const seen = new Map([[total, 1]]);            //@ first
    for (let left = 1; left + size <= n; left++) {
      total += values[left + size - 1] - values[left - 1]; //@ slide
      const before = seen.get(total) ?? 0;         //@ count
      pairs += before;                             //@ count
      seen.set(total, before + 1);                 //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int matchingFrames(String garland) {
    SplittableRandom random = new SplittableRandom();      //@ roll
    long[] number = new long[26];                  //@ roll
    for (int c = 0; c < 26; c++) number[c] = random.nextLong();    //@ roll
    int n = garland.length(), pairs = 0;           //@ roll
    long[] values = new long[n];                   //@ roll
    for (int i = 0; i < n; i++) values[i] = number[garland.charAt(i) - 'a'];   //@ roll
    for (int size = 1; size < n; size++) {
      long total = 0;                              //@ first
      for (int i = 0; i < size; i++) total += values[i];   //@ first
      Map<Long, Integer> seen = new HashMap<>();   //@ first
      seen.put(total, 1);                          //@ first
      for (int left = 1; left + size <= n; left++) {
        total += values[left + size - 1] - values[left - 1];       //@ slide
        int before = seen.getOrDefault(total, 0);  //@ count
        pairs += before;                           //@ count
        seen.put(total, before + 1);               //@ count
      }
    }
    return pairs;                                  //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

int matchingFrames(const string& garland) {
  mt19937_64 random(random_device{}());            //@ roll
  vector<uint64_t> number(26), values;             //@ roll
  for (auto& x : number) x = random();             //@ roll
  for (char c : garland) values.push_back(number[c - 'a']);        //@ roll
  int n = values.size(), pairs = 0;                //@ roll
  for (int size = 1; size < n; size++) {
    uint64_t total = 0;                            //@ first
    for (int i = 0; i < size; i++) total += values[i];     //@ first
    unordered_map<uint64_t, int> seen = {{total, 1}};      //@ first
    for (int left = 1; left + size <= n; left++) {
      total += values[left + size - 1] - values[left - 1]; //@ slide
      pairs += seen[total]++;                      //@ count
    }
  }
  return pairs;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a repeated signature only once',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const seen = new Set();
    for (let left = 0; left + size <= garland.length; left++) {
      const key = [...garland.slice(left, left + size)].sort().join("");
      if (seen.has(key)) pairs++;
      seen.add(key);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Counts each pair in both orders',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const keys = [];
    for (let left = 0; left + size <= garland.length; left++) keys.push([...garland.slice(left, left + size)].sort().join(""));
    for (let a = 0; a < keys.length; a++) for (let b = 0; b < keys.length; b++) if (a !== b && keys[a] === keys[b]) pairs++;
  }
  return pairs;
}
`,
    },
    {
      name: 'Leaves out frames that read the same',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const pieces = [];
    for (let left = 0; left + size <= garland.length; left++) pieces.push(garland.slice(left, left + size));
    const keys = pieces.map((piece) => [...piece].sort().join(""));
    for (let b = 0; b < keys.length; b++) for (let a = 0; a < b; a++) if (keys[a] === keys[b] && pieces[a] !== pieces[b]) pairs++;
  }
  return pairs;
}
`,
    },
    {
      name: 'Only looks at which letters there are',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const seen = new Map();
    for (let left = 0; left + size <= garland.length; left++) {
      let mask = 0;
      for (let i = left; i < left + size; i++) mask |= 1 << (garland.charCodeAt(i) - 97);
      pairs += seen.get(mask) ?? 0;
      seen.set(mask, (seen.get(mask) ?? 0) + 1);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Adds up the places in the alphabet',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const seen = new Map();
    let total = 0;
    for (let right = 0; right < garland.length; right++) {
      total += garland.charCodeAt(right) - 96;
      if (right >= size) total -= garland.charCodeAt(right - size) - 96;
      if (right < size - 1) continue;
      pairs += seen.get(total) ?? 0;
      seen.set(total, (seen.get(total) ?? 0) + 1);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Joins the random numbers with XOR',
      js: `
function matchingFrames(garland) {
  const number = new Map();
  for (const c of garland) number.set(c, Math.floor(Math.random() * 2 ** 31));
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const seen = new Map();
    let total = 0;
    for (let right = 0; right < garland.length; right++) {
      total ^= number.get(garland[right]);
      if (right >= size) total ^= number.get(garland[right - size]);
      if (right < size - 1) continue;
      pairs += seen.get(total) ?? 0;
      seen.set(total, (seen.get(total) ?? 0) + 1);
    }
  }
  return pairs;
}
`,
    },
    {
      name: 'Only takes frames that lie apart',
      js: `
function matchingFrames(garland) {
  let pairs = 0;
  for (let size = 1; size < garland.length; size++) {
    const keys = [];
    for (let left = 0; left + size <= garland.length; left++) keys.push([...garland.slice(left, left + size)].sort().join(""));
    for (let b = size; b < keys.length; b++) for (let a = 0; a + size <= b; a++) if (keys[a] === keys[b]) pairs++;
  }
  return pairs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding 1 for each frame that was there before', text: 'The third frame with the same letters has two partners, the fourth has three. So add the number of earlier ones, not 1. Looking only for a repeat gives 2 instead of 3 for three equal letters.', wrong: 'Counts a repeated signature only once', shows: { garland: 'ooo' } },
    { title: 'Leaving out frames that read the same', text: 'The same letters in the same order are the same letters too. Frames are told apart by their place, not by their text.', wrong: 'Leaves out frames that read the same', shows: { garland: 'radar' } },
    { title: 'Taking the alphabet for the numbers', text: 'With a = 1, b = 2, c = 3 many sums meet by accident: ad and bc both make 5. Only numbers that have nothing to do with each other keep the handfuls apart, and random ones are the easiest to get.', wrong: 'Adds up the places in the alphabet', shows: { garland: 'adkbc' } },
    { title: 'Using XOR in place of the sum', text: 'Under XOR two equal letters vanish, so the frame ee has the same value as tt. Here it matters how often a letter hangs there, and a sum remembers that.', wrong: 'Joins the random numbers with XOR', shows: { garland: 'eett' } },
  ],
  questions: [
    { q: 'Could each letter get a prime, and the product be the signature?', a: 'In theory yes, since a product of primes can be taken apart in only one way. But 1,000 letters can give a number with more than a thousand digits. Cut to 64 bits it is no longer unique, and with the prime 2 for a every frame with 64 or more a becomes 0.' },
    { q: 'Why is one map for each size enough?', a: 'Frames with different numbers of letters can never match. A single map for all sizes would give the same result, but hold half a million entries at once instead of at most 1,000.' },
    { q: 'Can the random totals give a wrong answer?', a: 'Only if two different handfuls of letters happen to have the same total. With 64 bits and 167 million pairs of frames that happens in about one run out of 110 billion. In JavaScript the numbers have 43 bits, so that the sums stay exact, and it is one run out of 50,000 at the very worst.' },
    { q: 'How is this different from looking for a repeated piece?', a: 'There the order counts, so the signature has to depend on the places of the letters as well. Here it must not: every order of the same letters has to give the same number.' },
  ],
  related: ['group-words-with-the-same-letters', 'same-letters-in-another-order', 'pieces-of-text-that-occur-twice', 'pairs-of-towns-with-the-same-direct-trains', 'do-two-ranges-hold-the-same-things'],
}
