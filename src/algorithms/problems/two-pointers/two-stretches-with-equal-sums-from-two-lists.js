const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((s, x) => s + x, 0)
const endsOf = (parts) => parts.reduce((s, x) => (s.push(s.at(-1) + x), s), [0])
const beats = (x) => `${x} beat${x === 1 ? '' : 's'}`
const partsOf = (a, b) => (a === b ? `part ${a}` : `parts ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const parts = (k) => `${k} part${k === 1 ? '' : 's'}`
const upper = (text) => text[0].toUpperCase() + text.slice(1)
const SONGS = { type: 'intervals', label: 'both songs, beat by beat' }

// Both songs as bars above each other, each bar with its beats if there is room for them
function songs(one, two, { good = [], now = [], gap, at } = {}) {
  const all = Math.max(sum(one), sum(two)), ends = [endsOf(one), endsOf(two)], n = one.length
  const bars = [one, two].flatMap((song, s) => song.map((x, i) => [ends[s][i], ends[s][i + 1], x * 270 > all * 18 ? x : '']))
  return {
    bars: gap && gap[1] > gap[0] ? [...bars, [gap[0], gap[1], '']] : bars,
    row: [...one.map(() => 0), ...two.map(() => 1), ...(gap && gap[1] > gap[0] ? [2] : [])],
    tone: { good: good.map(([s, i]) => s * n + i), now: now.map(([s, i]) => s * n + i), kept: gap && gap[1] > gap[0] ? [2 * n] : [] },
    at: at === undefined ? {} : { end: at },
  }
}

// The walk over the ends of the shorter song. Two approaches look for the gap in different ways and share the picture
function* walk({ first, second }, { begin, compare, look, other, hit, keep, view }) {
  const swapped = sum(first) > sum(second), [a, b] = swapped ? [second, first] : [first, second], [A, B] = [endsOf(a), endsOf(b)]
  const n = a.length, seen = new Map([[0, [0, 0]]]), short = swapped ? 'second' : 'first', long = swapped ? 'first' : 'second'
  const mine = (i) => [swapped ? 1 : 0, i], theirs = (k) => [swapped ? 0 : 1, k]
  yield { at: swapped ? compare : begin, say: swapped ? 'The first song lasts longer, so the two change places in the code. Go through the ends of the second one.' : `The first song is not the longer one, so go through its ends. At the very beginning the gap is 0.`, vars: { beats: `${sum(first)} and ${sum(second)}` }, songs: songs(first, second), ...view(seen, n) }
  for (let i = 1, k = 0; ; i++) {
    const before = k
    while (k < n && B[k + 1] <= A[i]) k++
    const gap = A[i] - B[k], old = seen.get(gap)
    yield { at: [look, ...(k > before ? other : []), old ? hit : keep].flat(), say: `After ${parts(i)} the ${short} song is at beat ${A[i]}. ${k ? `The last end in the ${long} one is ${B[k]}, after ${parts(k)}: gap ${gap}.` : `In the ${long} one no part has ended by then, so the gap is ${gap}.`}${old ? ' That one is taken.' : ''}`, vars: { i, k, gap }, songs: songs(first, second, { now: [mine(i - 1), ...(k ? [theirs(k - 1)] : [])], gap: [B[k], A[i]], at: A[i] }), ...view(old ? seen : new Map([...seen, [gap, [i, k]]]), n, gap, old) }
    if (old) {
      const [p, q] = old, out = swapped ? [q, k - 1, p, i - 1] : [p, i - 1, q, k - 1]
      yield { at: hit, say: `Gap ${gap} was there after ${parts(p)} of the ${short} song and ${q} of the ${long}. Since then both went on by ${beats(A[i] - A[p])}. Return [${out.join(', ')}].`, vars: { i, k, gap }, songs: songs(first, second, { good: [...range(p, i).map(mine), ...range(q, k).map(theirs)] }), ...view(seen, n, gap, old) }
      return out
    }
    seen.set(gap, [i, k])
  }
}

// The usual mistakes differ in one line each. This is what they share
const holes = ({ total = '(song) => song.reduce((s, x) => s + x, 0)', longer = 'total(first) > total(second)', back = '[c, d, a, b]', zero = 'hole[0] = [0, 0];', enough = '>=', out = '[p, i - 1, q, k - 1]' }) => `
function equalPassages(first, second) {
  const total = ${total};
  if (${longer}) {
    const [a, b, c, d] = equalPassages(second, first);
    return ${back};
  }
  const hole = [];
  ${zero}
  for (let i = 1, k = 0, gap = 0; i <= first.length; i++) {
    gap += first[i - 1];
    while (k < second.length && gap ${enough} second[k]) gap -= second[k++];
    if (hole[gap]) {
      const [p, q] = hole[gap];
      return ${out};
    }
    hole[gap] = [i, k];
  }
  return [];
}
`

export default {
  rank: 3016,
  title: 'Two stretches with equal sums from two lists',
  also: ['subarrays with the same sum in two arrays', 'pigeonhole on prefix sums', 'equal sums of consecutive elements', 'two sequences with equal subsequence sums'],
  level: 'very hard',
  sections: ['arrays', 'hashing'],
  parts: { 'two-pointers': 'two-walkers', arrays: 'prefix-sums' },
  tags: ['two pointers', 'prefix sums', 'maths', 'binary search', 'hash map'],
  topics: ['arrays', 'searching'],
  about: 'Two songs with n parts of 1 to n beats each. Find a passage in each of them so that both last equally long.',

  task: [
    'Two songs have the same number of parts, `n`. Each part lasts 1 to `n` beats. `first` and `second` say how many beats the parts have, in the order in which they are played.',
    'For a mix, a passage of the first song should run together with a passage of the second: both begin at the same moment and both end at the same moment. A passage is one part, or several parts that follow each other.',
    'Find two passages with equally many beats. Return `[a, b, c, d]`, which means parts `a` to `b` of the first song and parts `c` to `d` of the second, counted from 0. There always is such a pair. If there are several, return any of them.',
  ],
  call: {
    name: 'equalPassages',
    takes: {
      first: { type: 'int[]', label: 'Beats of the first song', min: 1, max: 100000, least: 1, upTo: 100000, most: 7 },
      second: { type: 'int[]', label: 'Beats of the second song', min: 1, max: 100000, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'int[]',
    valid: ({ first, second }) => (first.length !== second.length ? 'Both songs need the same number of parts.' : [first, second].some((song) => song.some((x) => x > song.length)) ? `With ${first.length} parts in a song, each part lasts at most ${beats(first.length)}.` : undefined),
  },
  same: (got, want, { first, second }) => {
    if (!Array.isArray(got) || got.length !== 4 || !got.every(Number.isInteger)) return false
    const [a, b, c, d] = got, n = first.length
    return a >= 0 && a <= b && b < n && c >= 0 && c <= d && d < n && sum(first.slice(a, b + 1)) === sum(second.slice(c, d + 1))
  },
  examples: [
    { in: { first: [3, 1, 4, 3, 1], second: [5, 2, 2, 5, 2] }, out: [1, 4, 0, 2], why: 'Parts 1 to 4 of the first song last 1 + 4 + 3 + 1 = 9 beats, parts 0 to 2 of the second 5 + 2 + 2 = 9. Another right answer is [2, 2, 1, 2] with 4 beats.' },
    { in: { first: [3, 3, 3], second: [2, 2, 2] }, out: [0, 1, 0, 2], why: 'Two parts of 3 beats are as long as three parts of 2 beats. Here no shorter passages fit.' },
    { in: { first: [4, 2, 4, 1], second: [3, 3, 1, 3] }, out: [3, 3, 2, 2], why: 'A passage can be a single part: part 3 of the first song and part 2 of the second last 1 beat each.' },
  ],
  limits: [
    { is: '1 to 100,000 parts in each song, equally many in both', so: 'Each song has about 5 billion passages. Even one look at each of them is too much.' },
    { is: 'Each part lasts 1 to n beats', so: 'This is why there always is an answer. A whole song can last 10,000,000,000 beats, which does not fit into 32 bits.' },
  ],
  hints: [
    'Write down at which beat each part ends, and the 0 at the beginning as well. A passage is the time between two of these ends. When do two passages last equally long?',
    'Take the song that is not longer. From each of its ends look back to the last end in the other song. How large can this gap be, if no part has more than n beats?',
    'With the beginning there are n + 1 ends, but only n different gaps from 0 to n - 1. So one gap comes up twice. What does that say about the time in between?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first song, beats of each part' }, second: { type: 'row', label: 'second song, beats of each part' } },
    *steps({ first, second }) {
      const draw = (say, tone, one, two) => ({ say, first: { cells: first, tone: one ? { [tone]: range(one[0], one[1] + 1) } : {} }, second: { cells: second, tone: two ? { [tone]: range(two[0], two[1] + 1) } : {} } })
      yield draw('Two songs with five parts each, counted from 0. The numbers say how many beats a part lasts.')
      yield draw('Parts 0 and 1 of the first song last 3 + 1 = 4 beats, parts 0 and 1 of the second 5 + 2 = 7. That does not fit.', 'bad', [0, 1], [0, 1])
      yield draw('Parts 1 to 4 of the first song last 1 + 4 + 3 + 1 = 9 beats.', 'now', [1, 4])
      yield draw('Parts 0 to 2 of the second song last 5 + 2 + 2 = 9 beats too. These two passages can run together.', 'good', [1, 4], [0, 2])
      yield draw('Part 2 of the first and parts 1 and 2 of the second would fit as well, with 4 beats each. Any pair is right.', 'pair', [2, 2], [1, 2])
      yield draw('Return the first and the last part of both passages: [1, 4, 0, 2].', 'good', [1, 4], [0, 2])
    },
  },
  hidden: [
    { name: 'A single part in each song', in: { first: [1], second: [1] }, breaks: 'Leaving out the beginning. There is one end behind it, and its gap 0 needs the beginning as a partner.', catches: ['Forgets the gap 0 at the beginning'] },
    { name: 'The same songs twice', in: { first: [1, 2], second: [1, 2] }, breaks: 'Going on only when the gap is larger than the next part. Then the gaps are 0, 1 and 2, all different, and the walk finds nothing.', catches: ['Keeps a gap as long as the next part'] },
    { name: 'They meet only at the very end', in: { first: [3, 3, 3, 3], second: [4, 4, 4, 4] }, breaks: 'Forgetting the gap 0 at the beginning. The gaps behind it are 3, 2, 1 and then 0, so only the beginning can be its partner.', catches: ['Forgets the gap 0 at the beginning', 'Keeps a gap as long as the next part'] },
    { name: 'Nothing fits from the beginning', in: { first: [1, 3, 4, 4], second: [3, 4, 4, 3] }, breaks: 'Letting both songs begin at part 0. Their ends 1, 4, 8, 12 and 3, 7, 11, 14 never agree.', catches: ['Lets both songs begin at part 0'] },
    { name: 'The first song is much longer', in: { first: [5, 5, 5, 5, 5], second: [2, 2, 2, 1, 1] }, breaks: 'Going through the longer song. The other one is over soon, and from then on the gap grows by 5 each time.', catches: ['Does not ask which song is longer', 'Lets both songs begin at part 0'] },
    { name: 'The second song is over early', in: { first: [3, 3, 3], second: [1, 3, 1] }, breaks: 'Going through the longer song once more. The gaps would be 0, 2, 1 and 4, and no hole belongs to a gap of 4.', catches: ['Does not ask which song is longer'] },
    { name: 'Changed places and back', in: { first: [4, 4, 2, 4], second: [2, 1, 1, 4] }, breaks: 'Changing the songs so that the shorter one comes first, and then giving back the answer without changing it again.', catches: ['Gives the songs back in changed places'] },
    { name: 'Largest size, they meet only at the end', size: 100000, make: (r, n) => ({ first: Array(n).fill(n - 1), second: Array(n).fill(n) }), breaks: 'Comparing each gap with all gaps before. They are all different until the last one is 0 again, as at the beginning.', catches: ['every-passage', 'Forgets the gap 0 at the beginning', 'Keeps a gap as long as the next part'] },
    { name: 'Largest size, one short part at the end', size: 100000, make: (r, n) => ({ first: Array(n).fill(n), second: [...Array(n - 1).fill(n - 1), n >> 1] }), breaks: 'Trying passages from short to long. The shortest pair needs half of the first song and the last part of the second.', catches: ['every-passage', 'Lets both songs begin at part 0', 'Gives the songs back in changed places'] },
    { name: 'Largest size, too long for 32 bits', size: 100000, make: (r, n) => ({ first: Array(n).fill(n), second: [...Array(n - 2).fill(Math.floor(n / 5) + 1), 1, 1] }), breaks: 'Adding up a song in 32 bits. The 10,000,000,000 beats of the first then look like 1,410,065,408, fewer than in the second.', catches: ['every-passage', 'Adds up the songs in 32 bits', 'Does not ask which song is longer', 'Gives the songs back in changed places'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Noting all sums of the first song before looking at the second. There are 5 billion of them.' },
  ],
  random: (r, n = r.int(1, 6)) => ({ first: r.ints(n, 1, n), second: r.ints(n, 1, n) }),
  worst: (n) => ({ first: Array(n).fill(n), second: [...Array(n - 1).fill(n - 1), n >> 1] }),

  approaches: [
    {
      id: 'every-passage',
      name: 'Try every passage of the first song',
      time: 'O(n³)', space: 'O(1)',
      cost: 'The first song has n · (n + 1) / 2 passages. For each of them two pointers walk over the second song, up to 2 · n steps.',
      idea: [
        'Take a passage of the first song, first those with one part, then those with two, and so on.',
        'For its beats, let a window walk over the second song. Too few beats: take in the next part. Too many: let go of the first one. If the window has exactly as many, both passages are found.',
      ],
      right: 'Each part lasts at least one beat, so a window only gets longer when it takes in a part and only shorter when it lets one go. That is why it cannot miss a passage of the second song with the wanted length. And every passage of the first song has its turn.',
      use: 'For short songs, and when the shortest passage of the first song is asked for, because the short ones come first.',
      views: { songs: SONGS },
      *steps({ first, second }) {
        const n = first.length
        yield { at: 'begin', say: 'Take passages of the first song, the short ones first, and look for one with the same beats in the second.', songs: songs(first, second) }
        for (let parts = 1; parts <= n; parts++) for (let a = 0; a + parts <= n; a++) {
          const b = a + parts - 1, want = sum(first.slice(a, b + 1)), B = endsOf(second), c = B.findIndex((x) => B.includes(x + want)), d = B.indexOf(B[c] + want) - 1, mine = range(a, b + 1).map((i) => [0, i])
          yield { at: ['take', 'slide', ...(c < 0 ? [] : ['hit'])], say: `${upper(partsOf(a, b))} of the first song: ${beats(want)}. ${c < 0 ? 'The window finds no passage like that in the second song.' : `So many have ${partsOf(c, d)} of the second song too.`}`, vars: { parts, want }, songs: songs(first, second, c < 0 ? { now: mine } : { good: [...mine, ...range(c, d + 1).map((k) => [1, k])] }) }
          if (c >= 0) return [a, b, c, d]
        }
      },
      code: {
        python: `
def equal_passages(first, second):
    n = len(first)                                        #@ begin
    for parts in range(1, n + 1):
        for a in range(n - parts + 1):
            want = sum(first[a:a + parts])                #@ take
            c = beats = 0                                 #@ slide
            for d in range(n):
                beats += second[d]                        #@ slide
                while beats > want:                       #@ slide
                    beats -= second[c]
                    c += 1
                if beats == want:                         #@ slide
                    return [a, a + parts - 1, c, d]       #@ hit
`,
        js: `
function equalPassages(first, second) {
  const n = first.length;                                 //@ begin
  for (let parts = 1; parts <= n; parts++) {
    for (let a = 0; a + parts <= n; a++) {
      let want = 0;                                       //@ take
      for (let i = a; i < a + parts; i++) want += first[i];  //@ take
      let c = 0, beats = 0;                               //@ slide
      for (let d = 0; d < n; d++) {
        beats += second[d];                               //@ slide
        while (beats > want) beats -= second[c++];        //@ slide
        if (beats === want) return [a, a + parts - 1, c, d];  //@ hit
      }
    }
  }
}
`,
        java: `
class Solution {
  static int[] equalPassages(int[] first, int[] second) {
    int n = first.length;                                 //@ begin
    for (int parts = 1; parts <= n; parts++) {
      for (int a = 0; a + parts <= n; a++) {
        long want = 0;                                    //@ take
        for (int i = a; i < a + parts; i++) want += first[i];  //@ take
        long beats = 0;                                   //@ slide
        int c = 0;                                        //@ slide
        for (int d = 0; d < n; d++) {
          beats += second[d];                             //@ slide
          while (beats > want) beats -= second[c++];      //@ slide
          if (beats == want) return new int[] {a, a + parts - 1, c, d};  //@ hit
        }
      }
    }
    return new int[0];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> equalPassages(const vector<int>& first, const vector<int>& second) {
  const int n = first.size();                             //@ begin
  for (int parts = 1; parts <= n; parts++) {
    for (int a = 0; a + parts <= n; a++) {
      long long want = 0;                                 //@ take
      for (int i = a; i < a + parts; i++) want += first[i];  //@ take
      long long beats = 0;                                //@ slide
      int c = 0;                                          //@ slide
      for (int d = 0; d < n; d++) {
        beats += second[d];                               //@ slide
        while (beats > want) beats -= second[c++];        //@ slide
        if (beats == want) return {a, a + parts - 1, c, d};  //@ hit
      }
    }
  }
  return {};
}
`,
      },
    },
    {
      id: 'search-the-last-end',
      name: 'Search the last end, note each gap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For each of the n parts of the shorter song one binary search among the ends of the other, about 17 looks for 100,000 parts, and one look into the hash map.',
      idea: [
        'Write down the beats at which the parts of the longer song end, with the 0 at the beginning. Then go through the ends of the other song.',
        'For each of them binary search finds the last end that is not later. The time between the two is the gap. Note in a hash map after how many parts of each song it came up.',
        'If a gap is there already, both songs went on by the same number of beats since then. These are the two passages.',
      ],
      right: 'The longer song is still running at every end of the shorter one, and its next end is later. That one comes at most n beats after the last, so the gap is below n. The n + 1 ends of the shorter song, with the beginning, share only n gaps. Two of them must have the same. Between two ends with the same gap both songs move on by equally many beats, and as this is more than 0, no passage is empty.',
      use: 'When the ends of the longer song are known already, or when it is asked for with several other songs.',
      views: { songs: SONGS, gaps: { type: 'map', label: 'each gap, with the parts until then' } },
      *steps(input) {
        const view = (seen, n, gap, old) => ({ gaps: { pairs: [...seen].map(([g, [i, k]]) => [g, `${i} and ${k}`]), tone: gap === undefined ? {} : { [old ? 'good' : 'kept']: [gap] } } })
        return yield* walk(input, { compare: ['compare', 'swap'], begin: ['compare', 'ends'], look: ['search'], other: [], hit: ['hit'], keep: ['keep'], view })
      },
      code: {
        python: `
from bisect import bisect_right
from itertools import accumulate


def equal_passages(first, second):
    if sum(first) > sum(second):                          #@ compare
        a, b, c, d = equal_passages(second, first)        #@ swap
        return [c, d, a, b]                               #@ swap
    ends = [0, *accumulate(second)]                       #@ ends
    seen = {0: (0, 0)}                                    #@ ends
    at = 0                                                #@ ends
    for i, part in enumerate(first, 1):
        at += part                                        #@ search
        k = bisect_right(ends, at) - 1                    #@ search
        gap = at - ends[k]                                #@ search
        if gap in seen:
            p, q = seen[gap]                              #@ hit
            return [p, i - 1, q, k - 1]                   #@ hit
        seen[gap] = (i, k)                                #@ keep
`,
        js: `
function equalPassages(first, second) {
  const total = (song) => song.reduce((s, x) => s + x, 0);  //@ compare
  if (total(first) > total(second)) {                     //@ compare
    const [a, b, c, d] = equalPassages(second, first);    //@ swap
    return [c, d, a, b];                                  //@ swap
  }
  const ends = [0];                                       //@ ends
  for (const part of second) ends.push(ends[ends.length - 1] + part);  //@ ends
  const seen = new Map([[0, [0, 0]]]);                    //@ ends
  let at = 0;                                             //@ ends
  for (let i = 1; i <= first.length; i++) {
    at += first[i - 1];                                   //@ search
    const k = lastNotAfter(ends, at);                     //@ search
    const gap = at - ends[k];                             //@ search
    if (seen.has(gap)) {
      const [p, q] = seen.get(gap);                       //@ hit
      return [p, i - 1, q, k - 1];                        //@ hit
    }
    seen.set(gap, [i, k]);                                //@ keep
  }
}

function lastNotAfter(ends, at) {
  let low = 0, high = ends.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (ends[middle] <= at) low = middle;
    else high = middle - 1;
  }
  return low;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] equalPassages(int[] first, int[] second) {
    if (total(first) > total(second)) {                   //@ compare
      int[] r = equalPassages(second, first);             //@ swap
      return new int[] {r[2], r[3], r[0], r[1]};          //@ swap
    }
    int n = first.length;                                 //@ ends
    long[] ends = new long[n + 1];                        //@ ends
    for (int k = 0; k < n; k++) ends[k + 1] = ends[k] + second[k];  //@ ends
    Map<Long, int[]> seen = new HashMap<>();              //@ ends
    seen.put(0L, new int[] {0, 0});                       //@ ends
    long at = 0;                                          //@ ends
    for (int i = 1; i <= n; i++) {
      at += first[i - 1];                                 //@ search
      int k = lastNotAfter(ends, at);                     //@ search
      long gap = at - ends[k];                            //@ search
      int[] old = seen.get(gap);                          //@ search
      if (old != null) return new int[] {old[0], i - 1, old[1], k - 1};  //@ hit
      seen.put(gap, new int[] {i, k});                    //@ keep
    }
    return new int[0];
  }

  static long total(int[] song) {
    long beats = 0;
    for (int part : song) beats += part;
    return beats;
  }

  static int lastNotAfter(long[] ends, long at) {
    int low = 0, high = ends.length - 1;
    while (low < high) {
      int middle = (low + high + 1) / 2;
      if (ends[middle] <= at) low = middle;
      else high = middle - 1;
    }
    return low;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

long long total(const vector<int>& song) {
  return accumulate(song.begin(), song.end(), 0LL);
}

vector<int> equalPassages(const vector<int>& first, const vector<int>& second) {
  if (total(first) > total(second)) {                     //@ compare
    vector<int> r = equalPassages(second, first);         //@ swap
    return {r[2], r[3], r[0], r[1]};                      //@ swap
  }
  const int n = first.size();                             //@ ends
  vector<long long> ends(n + 1);                          //@ ends
  for (int k = 0; k < n; k++) ends[k + 1] = ends[k] + second[k];  //@ ends
  unordered_map<long long, pair<int, int>> seen = {{0, {0, 0}}};  //@ ends
  long long at = 0;                                       //@ ends
  for (int i = 1; i <= n; i++) {
    at += first[i - 1];                                   //@ search
    int k = upper_bound(ends.begin(), ends.end(), at) - ends.begin() - 1;  //@ search
    long long gap = at - ends[k];                         //@ search
    auto old = seen.find(gap);                            //@ search
    if (old != seen.end()) return {old->second.first, i - 1, old->second.second, k - 1};  //@ hit
    seen[gap] = {i, k};                                   //@ keep
  }
  return {};
}
`,
      },
    },
    {
      id: 'walk-and-fill-the-holes',
      name: 'Walk over both songs, a hole for each gap',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each part of both songs is added or taken away once. That is at most 2 · n steps, and the list with a place for each gap has n entries.',
      idea: [
        'The ends of both songs only move forwards. So two pointers are enough: `i` counts the parts of the shorter song, `k` those of the longer one that have ended by then.',
        'You need no sums, only the gap. A part of the shorter song makes it larger. As long as the next part of the other song fits into the gap, take it away.',
        'The gap is always one of 0 to n - 1, so a list with n holes takes the place of the hash map. n + 1 ends go into n holes, and the first hole that gets a second one gives the answer.',
      ],
      right: 'Parts are taken away until the next one no longer fits. So the gap is smaller than that part, and at most n - 1. If the longer song has no part left, the gap is 0, since the shorter one cannot be ahead of its end. With n + 1 ends and n holes, one hole is hit twice. Equal gaps mean that both songs went on by equally many beats in between, and as every part has a beat, neither passage is empty.',
      use: 'The usual choice. It reads both songs once, and only the comparison of the two totals needs 64 bits.',
      views: { songs: SONGS, holes: { type: 'row', label: 'a hole for each gap, with the parts' } },
      *steps(input) {
        const view = (seen, n, gap, old) => ({ holes: { cells: range(0, n).map((g) => (seen.has(g) ? `${seen.get(g)[0]}, ${seen.get(g)[1]}` : '')), tone: gap === undefined ? {} : { [old ? 'good' : 'kept']: [gap] } } })
        return yield* walk(input, { compare: ['compare', 'swap'], begin: ['compare', 'begin'], look: ['add'], other: ['drop'], hit: ['hit'], keep: ['keep'], view })
      },
      code: {
        python: `
def equal_passages(first, second):
    if sum(first) > sum(second):                          #@ compare
        a, b, c, d = equal_passages(second, first)        #@ swap
        return [c, d, a, b]                               #@ swap
    n = len(first)                                        #@ begin
    hole = [None] * n                                     #@ begin
    hole[0] = (0, 0)                                      #@ begin
    gap = k = 0                                           #@ begin
    for i in range(1, n + 1):
        gap += first[i - 1]                               #@ add
        while k < n and gap >= second[k]:                 #@ add
            gap -= second[k]                              #@ drop
            k += 1                                        #@ drop
        if hole[gap]:                                     #@ add
            p, q = hole[gap]                              #@ hit
            return [p, i - 1, q, k - 1]                   #@ hit
        hole[gap] = (i, k)                                #@ keep
`,
        js: `
function equalPassages(first, second) {
  const total = (song) => song.reduce((s, x) => s + x, 0);  //@ compare
  if (total(first) > total(second)) {                     //@ compare
    const [a, b, c, d] = equalPassages(second, first);    //@ swap
    return [c, d, a, b];                                  //@ swap
  }
  const n = first.length, hole = Array(n).fill(null);     //@ begin
  hole[0] = [0, 0];                                       //@ begin
  let gap = 0, k = 0;                                     //@ begin
  for (let i = 1; i <= n; i++) {
    gap += first[i - 1];                                  //@ add
    while (k < n && gap >= second[k]) {                   //@ add
      gap -= second[k];                                   //@ drop
      k++;                                                //@ drop
    }
    if (hole[gap]) {                                      //@ add
      const [p, q] = hole[gap];                           //@ hit
      return [p, i - 1, q, k - 1];                        //@ hit
    }
    hole[gap] = [i, k];                                   //@ keep
  }
}
`,
        java: `
class Solution {
  static int[] equalPassages(int[] first, int[] second) {
    if (total(first) > total(second)) {                   //@ compare
      int[] r = equalPassages(second, first);             //@ swap
      return new int[] {r[2], r[3], r[0], r[1]};          //@ swap
    }
    int n = first.length, gap = 0, k = 0;                 //@ begin
    int[][] hole = new int[n][];                          //@ begin
    hole[0] = new int[] {0, 0};                           //@ begin
    for (int i = 1; i <= n; i++) {
      gap += first[i - 1];                                //@ add
      while (k < n && gap >= second[k]) {                 //@ add
        gap -= second[k];                                 //@ drop
        k++;                                              //@ drop
      }
      if (hole[gap] != null) {                            //@ add
        int p = hole[gap][0], q = hole[gap][1];           //@ hit
        return new int[] {p, i - 1, q, k - 1};            //@ hit
      }
      hole[gap] = new int[] {i, k};                       //@ keep
    }
    return new int[0];
  }

  static long total(int[] song) {
    long beats = 0;
    for (int part : song) beats += part;
    return beats;
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

long long total(const vector<int>& song) {
  return accumulate(song.begin(), song.end(), 0LL);
}

vector<int> equalPassages(const vector<int>& first, const vector<int>& second) {
  if (total(first) > total(second)) {                     //@ compare
    vector<int> r = equalPassages(second, first);         //@ swap
    return {r[2], r[3], r[0], r[1]};                      //@ swap
  }
  const int n = first.size();                             //@ begin
  int gap = 0, k = 0;                                     //@ begin
  vector<pair<int, int>> hole(n, {-1, -1});               //@ begin
  hole[0] = {0, 0};                                       //@ begin
  for (int i = 1; i <= n; i++) {
    gap += first[i - 1];                                  //@ add
    while (k < n && gap >= second[k]) {                   //@ add
      gap -= second[k];                                   //@ drop
      k++;                                                //@ drop
    }
    if (hole[gap].first >= 0) {                           //@ add
      auto [p, q] = hole[gap];                            //@ hit
      return {p, i - 1, q, k - 1};                        //@ hit
    }
    hole[gap] = {i, k};                                   //@ keep
  }
  return {};
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Lets both songs begin at part 0',
      js: `
function equalPassages(first, second) {
  let b = 0, d = 0, one = first[0], two = second[0];
  while (b < first.length && d < second.length) {
    if (one === two) return [0, b, 0, d];
    if (one < two) one += first[++b];
    else two += second[++d];
  }
  return [0, first.length - 1, 0, second.length - 1];
}
`,
    },
    { name: 'Does not ask which song is longer', js: holes({ longer: 'false' }) },
    { name: 'Forgets the gap 0 at the beginning', js: holes({ zero: '' }) },
    { name: 'Gives the songs back in changed places', js: holes({ back: '[a, b, c, d]' }) },
    { name: 'Keeps a gap as long as the next part', js: holes({ enough: '>' }) },
    { name: 'Adds up the songs in 32 bits', why: 'Only songs with more than 2,147,483,647 beats show it, and with so few parts as in a small test there are none.', js: holes({ total: '(song) => song.reduce((s, x) => (s + x) | 0, 0)' }) },
  ],
  mistakes: [
    { title: 'Both passages from the beginning', text: 'Two pointers that always let the shorter side go on find equal ends only if both passages begin at part 0. There does not have to be such a pair. The gap is what you have to compare, not the ends.', wrong: 'Lets both songs begin at part 0', shows: { first: [2, 2], second: [1, 2] } },
    { title: 'The longer song leads', text: 'If you go through the ends of the longer song, the other one is over at some point. From then on the gap grows with each part, and there are more than n different ones. Compare the totals first.', wrong: 'Does not ask which song is longer', shows: { first: [5, 5, 5, 5, 5], second: [2, 2, 2, 1, 1] } },
    { title: 'The beginning is an end too', text: 'The moment before the first part has gap 0 and counts as well. Without it there are only n ends for n gaps, and then all of them may be different.', wrong: 'Forgets the gap 0 at the beginning', shows: { first: [3, 3, 3, 3], second: [4, 4, 4, 4] } },
    { title: 'Changed places are not changed back', text: 'If you let the shorter song go first by changing the two, the answer comes back for the changed songs. Its two halves have to change places as well.', wrong: 'Gives the songs back in changed places', shows: { first: [3, 3, 3], second: [2, 2, 2] } },
    { title: 'Too many beats for 32 bits', text: 'The gap itself stays below 2 · n. But a whole song can last 10,000,000,000 beats. In Java and C++ the totals need 64 bits, or the wrong song counts as the longer one.' },
  ],
  questions: [
    { q: 'Why is there always an answer?', a: 'Because of the limits. No part has more than n beats, so the gap to the last end in the longer song is one of 0 to n - 1. The n + 1 ends of the shorter song cannot all have a different one.' },
    { q: 'What if the songs have different numbers of parts?', a: 'Then the gaps are below the longest part of the longer song, and the shorter song needs at least as many parts as that number. If it has fewer, there may be no answer at all.' },
    { q: 'Could I sort the parts first?', a: 'No, a passage consists of parts that follow each other. Sorting changes which ones do. If any parts could be chosen, it would be a different question.' },
    { q: 'How do I find the longest pair of passages?', a: 'This walk does not help with that. It notes only one end of the longer song for each gap, and stops at the first hit. For the longest pair you need the sums of all passages, which takes about n² steps.' },
  ],
  related: ['common-values-of-three-sorted-lists', 'count-stretches-with-given-sum', 'stretch-whose-sum-comes-closest-to-a-goal', 'shortest-stretch-with-enough-sum'],
}
