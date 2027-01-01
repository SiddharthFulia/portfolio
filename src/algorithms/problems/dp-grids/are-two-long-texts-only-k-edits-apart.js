const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a).map((i) => a + i)
const edits = (n) => (n === 1 ? '1 edit' : `${n} edits`)
const FAR = -1e9
// One lane in one wave: where it begins after the best of the three edits, and how far equal letters carry it
const ride = (first, second, before, e, d) => {
  const edge = Math.min(first.length, second.length - d)
  const ways = [[(before[d] ?? FAR) + 1, 'change', d], [before[d - 1] ?? FAR, 'put in', d - 1], [(before[d + 1] ?? FAR) + 1, 'leave out', d + 1]]
  const [want, how, lane] = e ? ways.reduce((a, b) => (b[0] > a[0] ? b : a)) : [0, '', null]
  const start = Math.min(want, edge), cut = want > edge
  let end = start
  while (end < edge && first[end] === second[end + d]) end++
  const words = !e ? 'no edit yet' : cut ? 'it ends at the edge' : how === 'change' ? `change ${first[start - 1]} to ${second[start + d - 1]}` : how === 'put in' ? `put in ${second[start + d - 1]}` : `leave out ${first[start - 1]}`
  return { start, end, words, from: e && !cut ? [before[lane], before[lane] + lane] : null }
}
// The lengths the best solution asks for, and which of them agree
const pieces = (equal, room) => {
  const yes = []
  let step = 1, left = equal, free = room
  while (step <= free && step <= left) { yes.push(step); left -= step; free -= step; step *= 2 }
  while (step > 1) { step /= 2; if (step <= free && step <= left) { yes.push(step); left -= step; free -= step } }
  return yes
}
const tableOf = (a, b) => {
  const t = upTo(a.length + 1).map((i) => upTo(b.length + 1).map((j) => i + j))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) t[i][j] = Math.min(t[i - 1][j] + 1, t[i][j - 1] + 1, t[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return t
}
// A b after every gap letters of a, all the others are a
const spaced = (n, gap) => upTo(n).map((i) => (i % gap ? 'a' : 'b')).join('')

export default {
  rank: 20027,
  title: 'Are two long texts only k edits apart',
  known: ['edit distance', 'Levenshtein distance'],
  also: ['edit distance with at most k changes', 'banded edit distance', 'Landau Vishkin', 'Myers diff', 'diagonals of the edit table'],
  level: 'very hard',
  sections: ['strings', 'advanced-strings'],
  parts: { 'dp-grids': 'edit-distance', strings: 'compare-words', 'advanced-strings': 'fuzzy-and-compression' },
  tags: ['dynamic programming', 'rolling hash', 'binary search'],
  topics: [],
  about: 'Two copies of a long book differ in a few letters only. Count the fewest corrections between them, or stop at k.',

  task: [
    'Two monks have copied the same old book by hand. The abbot compares the copies, `first` and `second`. With one correction he can leave out a letter, put one in, or change one into another.',
    'Return the fewest corrections that turn `first` into `second`. If more than `k` of them are needed, a new copy is less work, so return -1.',
    'The books are very long, but `k` is small.',
  ],
  call: {
    name: 'countCorrections',
    takes: {
      first: { type: 'string', label: 'First copy', least: 0, upTo: 200000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      second: { type: 'string', label: 'Second copy', least: 0, upTo: 200000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      k: { type: 'int', label: 'Corrections allowed', min: 0, max: 500, most: 4 },
    },
    gives: 'int',
  },
  examples: [
    { in: { first: 'planter', second: 'panthers', k: 3 }, out: 3, why: 'Leave out the l, put in an h after the t, and an s at the end.' },
    { in: { first: 'abbot', second: 'robot', k: 2 }, out: 2, why: 'The a becomes an r, and the first b becomes an o.' },
    { in: { first: 'candle', second: 'can', k: 2 }, out: -1, why: 'Three letters have to go, and only two corrections are allowed.' },
    { in: { first: 'ink', second: 'ink', k: 0 }, out: 0, why: 'Both copies are the same.' },
  ],
  limits: [
    { is: '0 to 200,000 letters in each copy', so: 'The usual table for two words would have 40 billion cells. At a billion cells in a second that still takes 40 seconds.' },
    { is: 'k from 0 to 500', so: 'Who makes 500 corrections is never more than 500 places away from the diagonal of the table. Look for a cost that depends on k and not on n times n.' },
  ],
  hints: [
    'Think of the usual table, with one row per letter of `first` and one column per letter of `second`. Equal letters take you one cell down and to the right, free of charge. Where can you get without any correction?',
    'One correction brings you to a neighbouring diagonal, or one cell further on the same one. On each diagonal, which cells that one correction can reach are worth remembering?',
    'Only the furthest one. So there is one number for each diagonal and each count of corrections. What is left is to slide over long equal stretches quickly: how can you tell at once whether two stretches are equal?',
  ],
  asks: {
    views: { first: { type: 'row', label: 'first copy', index: false }, second: { type: 'row', label: 'second copy', index: false } },
    *steps() {
      const draw = (say, first, tone = {}, inSecond = {}) => ({ say, first: { cells: first, tone }, second: { cells: 'panthers', tone: inSecond } })
      yield draw('Two copies of one word. Place by place, only the p, the e and the r agree.', 'planter', { good: [0, 5, 6], bad: [1, 2, 3, 4] }, { good: [0, 5, 6], bad: [1, 2, 3, 4, 7] })
      yield draw('First correction: leave out the l. All letters behind it move up.', 'panter', { good: [0, 1, 2, 3] }, { good: [0, 1, 2, 3] })
      yield draw('Second correction: put in an h. Now the e and the r are in place again.', 'panther', { now: [4], good: [0, 1, 2, 3, 5, 6] }, { good: upTo(7) })
      yield draw('Third correction: put an s at the end. Two are not enough, so return 3.', 'panthers', { now: [7], good: upTo(7) }, { good: upTo(8) })
      yield draw('If only two corrections were allowed, the answer would be -1.', 'planter')
    },
  },
  hidden: [
    { name: 'Two empty copies', in: { first: '', second: '', k: 0 }, breaks: 'Reading a first letter that is not there. Nothing has to be corrected.' },
    { name: 'One letter, none allowed', in: { first: 'a', second: 'b', k: 0 }, breaks: 'Returning the number of corrections without a look at k.', catches: ['Returns the number although it is above k'] },
    { name: 'One wrong letter', in: { first: 'copy', second: 'cozy', k: 1 }, breaks: 'Leaving out the p and putting in a z. That makes two corrections, but changing the letter is one.', catches: ['Counts a changed letter as two', 'Stops one short of k'] },
    { name: 'The first letter at the end', in: { first: 'abcde', second: 'bcdea', k: 2 }, breaks: 'Staying on the diagonal because both are equally long. The way leaves it after one step and comes back at the end.', catches: ['Strays only as far as the lengths differ', 'Compares place by place'] },
    { name: 'A tempting match', in: { first: 'abab', second: 'bbba', k: 4 }, breaks: 'Deciding at the first difference by looking one letter ahead. What fits next is not always what fits in the end.', catches: ['Looks one letter ahead'] },
    { name: 'Nothing left of it', in: { first: 'page', second: '', k: 4 }, breaks: 'Diagonals that lie outside the table. The second copy has no letters, so only one direction is possible.' },
    { name: 'One too many', in: { first: 'aabb', second: 'bbaa', k: 3 }, breaks: 'Returning k when the corner was not reached. Four corrections are needed and three allowed.', catches: ['Returns the number although it is above k'] },
    { name: 'Largest size, no difference', size: 200000, make: (r, n) => { const text = r.word(n, 'abcdefghijklmnopqrstuvwxyz'); return { first: text, second: text, k: 0 } }, want: () => 0, breaks: 'Filling the table. It has 40 billion cells, and only its diagonal is needed here.', catches: ['whole-table'] },
    { name: 'Largest size, one copy is empty', size: 200000, make: (r, n) => ({ first: '', second: 'a'.repeat(n), k: 500 }), want: () => -1, breaks: 'Searching at all. The lengths differ by 200,000, and one correction changes the length by one at most.' },
    { name: 'Largest size, a page is missing', size: 200000, make: (r, n) => { const text = r.word(n + 250, 'etaoinshrdlu'); return { first: text.slice(0, n), second: text.slice(250), k: 500 } }, want: () => 500, breaks: 'Keeping too near to the diagonal. 250 letters are missing in front and 250 follow at the end, so the way runs 250 places beside it.', catches: ['whole-table', 'Strays only as far as the lengths differ', 'Compares place by place', 'Stops one short of k'] },
    { name: 'Largest size, nearly all letters equal', size: 200000, make: 'worst', want: () => 125, breaks: 'Beginning in the corner again for each further correction. All diagonals have long equal stretches here, and each should be passed only once.', catches: ['whole-table', 'Counts a changed letter as two'] },
    { name: 'Largest size, two too many', size: 200000, make: (r, n) => { const text = r.word(n + 251, 'etaoinshrdlu'); return { first: text.slice(0, n), second: text.slice(251), k: 500 } }, want: () => -1, breaks: 'Returning 500 or 502 when the corner was not reached. 251 letters are missing in front and 251 follow at the end, so the answer is -1.', catches: ['whole-table', 'Returns the number although it is above k'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Comparing place by place. After the first letter too many everything behind it stands in the wrong place.', catches: ['whole-table', 'Compares place by place'] },
  ],
  random: (r, n) => {
    const letters = r.pick(['ab', 'abc'])
    const first = r.word(n ?? r.int(0, 7), letters).split(''), second = [...first]
    const changes = n ? r.int(300, 450) : r.int(0, 4)
    for (let c = 0; c < changes; c++) {
      const at = r.int(0, second.length), how = second.length >= (n ?? 7) ? 0 : r.int(0, 2)
      if (how === 2) second.splice(at, 0, r.word(1, letters)); else if (at < second.length) second.splice(at, 1, ...(how && !n ? [r.word(1, letters)] : []))
    }
    return { first: first.join(''), second: second.join(''), k: n ? 500 : r.int(0, 4) }
  },
  worst: (n) => ({ first: spaced(n, 1600), second: 'a'.repeat(n), k: 500 }),

  approaches: [
    {
      id: 'whole-table',
      name: 'Fill the whole table',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'n and m are the lengths of the two copies. One cell for each pair of beginnings: 40 billion of them for the longest copies, although only two rows are kept at a time.',
      idea: [
        'The cell in row i and column j says how many corrections turn the first i letters of one copy into the first j letters of the other.',
        'If the two last letters are equal, the cell on the upper left already has the answer. Otherwise one correction is added to the smallest of three: above (leave out), on the left (put in), upper left (change).',
        'The last cell holds the answer for the whole copies. If it is larger than k, return -1.',
      ],
      right: 'The last letter of the first copy is either left out, or changed into the last letter of the second one, or it stays; or the last letter of the second copy was put in. Each case leads to a smaller pair of beginnings whose best answer is known. The smallest case is the best of all.',
      use: 'For words and short lines. It does not profit at all from a small k, and that is the weak point here.',
      views: { table: { type: 'grid', label: 'corrections: first down, second across' } },
      *steps({ first, second, k }) {
        const all = tableOf(first, second), n = first.length, m = second.length
        const rows = all.map(() => Array(m + 1).fill(''))
        const gone = () => rows.flatMap((row, i) => row.flatMap((x, j) => (x !== '' && x > k ? [[i, j]] : [])))
        const draw = (at, say, tone = {}) => ({ at, say, table: { rows, top: ['', ...second], left: ['', ...first], tone: { ...tone, gone: gone() } } })
        rows[0] = all[0]
        yield draw('begin', m ? `From nothing to each beginning of ${second}: put in as many letters as it has.` : 'The second copy is empty, so each row will have one cell.', { pair: rows[0].map((_, j) => [0, j]) })
        for (let i = 1; i <= n; i++) {
          rows[i] = all[i]
          const low = Math.min(...all[i])
          yield draw(['row', ...(m ? ['cell'] : [])], `The beginning ${first.slice(0, i)}: the best fit in this row needs ${low === 1 ? '1 correction' : `${low} corrections`}.${gone().length ? ` Pale cells are above ${k}.` : ''}`, { pair: all[i].flatMap((x, j) => (x === low ? [[i, j]] : [])) })
        }
        const last = all[n][m]
        yield draw('end', last <= k ? `The last cell says ${last}. The pale cells were filled for nothing.` : `The last cell says ${last}, and that is more than ${k}: return -1.`, last <= k ? { good: [[n, m]] } : { bad: [[n, m]] })
        return last <= k ? last : -1
      },
      code: {
        python: `
def count_corrections(first, second, k):
    above = list(range(len(second) + 1))                   #@ begin
    for i, a in enumerate(first, 1):
        row = [i]                                          #@ row
        for j, b in enumerate(second, 1):
            change = above[j - 1] + (a != b)
            row.append(min(change, above[j] + 1, row[j - 1] + 1))   #@ cell
        above = row
    return above[-1] if above[-1] <= k else -1             #@ end
`,
        js: `
function countCorrections(first, second, k) {
  const m = second.length;
  let above = Array.from({ length: m + 1 }, (_, j) => j);   //@ begin
  for (let i = 1; i <= first.length; i++) {
    const row = [i];                                       //@ row
    for (let j = 1; j <= m; j++) {
      const change = above[j - 1] + (first[i - 1] === second[j - 1] ? 0 : 1);
      row.push(Math.min(change, above[j] + 1, row[j - 1] + 1));   //@ cell
    }
    above = row;
  }
  return above[m] <= k ? above[m] : -1;                    //@ end
}
`,
        java: `
class Solution {
  static int countCorrections(String first, String second, int k) {
    int m = second.length();
    int[] above = new int[m + 1];
    for (int j = 0; j <= m; j++) above[j] = j;             //@ begin
    for (int i = 1; i <= first.length(); i++) {
      int[] row = new int[m + 1];
      row[0] = i;                                          //@ row
      for (int j = 1; j <= m; j++) {
        int change = above[j - 1] + (first.charAt(i - 1) == second.charAt(j - 1) ? 0 : 1);
        row[j] = Math.min(change, Math.min(above[j], row[j - 1]) + 1);   //@ cell
      }
      above = row;
    }
    return above[m] <= k ? above[m] : -1;                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int countCorrections(string first, string second, int k) {
  int m = second.size();
  vector<int> above(m + 1), row(m + 1);
  for (int j = 0; j <= m; j++) above[j] = j;               //@ begin
  for (int i = 1; i <= (int)first.size(); i++) {
    row[0] = i;                                            //@ row
    for (int j = 1; j <= m; j++) {
      int change = above[j - 1] + (first[i - 1] != second[j - 1]);
      row[j] = min(change, min(above[j], row[j - 1]) + 1);   //@ cell
    }
    swap(above, row);
  }
  return above[m] <= k ? above[m] : -1;                    //@ end
}
`,
      },
    },
    {
      id: 'letter-by-letter',
      name: 'Waves along the diagonals',
      time: 'O(k · n)', space: 'O(k)', growth: false,
      cost: 'There are about k² numbers, 251,001 for k = 500. Each diagonal walks over a letter only once, so at most 1,001 times 200,000 comparisons are added, and mostly far fewer.',
      idea: [
        'Call each diagonal of the table a lane. In lane d the place in `second` is d ahead of the place in `first`. Equal letters carry you along a lane for nothing.',
        'The first wave starts in the corner and slides along lane 0 until two letters differ. Each further wave has one correction more. It reaches a lane in three ways: one cell further on the same lane (change), from the lane below it (put in), or from the lane above it (leave out).',
        'Take the furthest of the three, slide on over equal letters, and note how far you got. The first wave that touches the last cell is the answer.',
      ],
      right: 'On a lane the numbers of the table never get smaller from one cell to the next. So with e corrections you can be in every cell up to the furthest one, and nothing is lost by remembering only that one. The last correction on a best way is one of the three kinds, so the next wave is complete as well. Waves come in order of their number, hence the first one in the corner is the smallest.',
      use: 'For comparing two versions of a file, where little has changed. It is quick enough even here. Only when nearly all letters are equal does each lane walk over long stretches, 100 million letters in the worst case.',
      views: { table: { type: 'grid', label: 'which wave gets there first' } },
      *steps({ first, second, k }) {
        const n = first.length, m = second.length, goal = m - n
        const rows = upTo(n + 1).map(() => Array(m + 1).fill(''))
        const draw = (at, say, vars = {}, tone = {}, arrows = []) => ({ at, say, vars, table: { rows, top: ['', ...second], left: ['', ...first], tone, arrows } })
        if (Math.abs(goal) > k) { yield draw('short', `The lengths differ by ${Math.abs(goal)}, and one correction changes the length by 1 at most. So ${k} cannot be enough: -1.`); return -1 }
        yield draw('begin', `An empty table, ${first || 'nothing'} down and ${second || 'nothing'} across. Lane 0 is the diagonal from the corner, lane 1 lies to the right of it.`, { k }, { pair: [[0, 0]] })
        let reach = {}
        for (let e = 0; e <= k; e++) {
          const next = {}
          for (let d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
            const { start, end, words, from } = ride(first, second, reach, e, d)
            next[d] = end
            for (let i = Math.max(0, -d, (reach[d] ?? -1) + 1); i <= end; i++) if (rows[i][i + d] === '') rows[i][i + d] = e
            const slid = between(start + (e ? 1 : 0), end + 1).map((i) => [i, i + d])
            yield draw(['start', ...(end > start ? ['slide'] : [])], `${e ? edits(e) : 'Wave 0'}, lane ${d}: ${words}${end > start ? `, then slide over ${first.slice(start, end)}` : ''}.`, { e, d, i: end }, { ...(e ? { now: [[start, start + d]], pair: from ? [from] : [] } : {}), good: slid }, from ? [[from, [start, start + d]]] : [])
          }
          reach = next
          if (reach[goal] === n) { yield draw('corner', `The last cell is reached with ${e === 1 ? '1 correction' : `${e} corrections`}. Return ${e}.`, {}, { good: [[n, m]] }); return e }
        }
        yield draw('end', `All ${k === 1 ? 'waves with up to 1 correction' : `waves with up to ${k} corrections`} are through, and the last cell is still empty: -1.`, {}, { bad: [[n, m]] })
        return -1
      },
      code: {
        python: `
def count_corrections(first, second, k):
    n, m = len(first), len(second)
    if abs(m - n) > k:
        return -1                                          #@ short
    reach = [-10**9] * (2 * k + 3)                         #@ begin
    for e in range(k + 1):
        wave = [-10**9] * (2 * k + 3)
        for d in range(max(-e, -n), min(e, m) + 1):
            p, edge = k + 1 + d, min(n, m - d)
            i = max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1) if e else 0   #@ start
            i = min(i, edge)
            while i < edge and first[i] == second[i + d]:
                i += 1                                     #@ slide
            wave[p] = i
        reach = wave
        if reach[k + 1 + m - n] == n:
            return e                                       #@ corner
    return -1                                              #@ end
`,
        js: `
function countCorrections(first, second, k) {
  const n = first.length, m = second.length;
  if (Math.abs(m - n) > k) return -1;                      //@ short
  let reach = new Array(2 * k + 3).fill(-1e9);             //@ begin
  for (let e = 0; e <= k; e++) {
    const wave = new Array(2 * k + 3).fill(-1e9);
    for (let d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
      const p = k + 1 + d, edge = Math.min(n, m - d);
      let i = e ? Math.max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1) : 0;   //@ start
      i = Math.min(i, edge);
      while (i < edge && first.charCodeAt(i) === second.charCodeAt(i + d)) i++;   //@ slide
      wave[p] = i;
    }
    reach = wave;
    if (reach[k + 1 + m - n] === n) return e;              //@ corner
  }
  return -1;                                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int countCorrections(String first, String second, int k) {
    int n = first.length(), m = second.length();
    if (Math.abs(m - n) > k) return -1;                    //@ short
    int[] reach = new int[2 * k + 3];
    Arrays.fill(reach, -1000000000);                       //@ begin
    for (int e = 0; e <= k; e++) {
      int[] wave = new int[2 * k + 3];
      Arrays.fill(wave, -1000000000);
      for (int d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
        int p = k + 1 + d, edge = Math.min(n, m - d);
        int i = e == 0 ? 0 : Math.max(reach[p - 1], Math.max(reach[p], reach[p + 1]) + 1);   //@ start
        i = Math.min(i, edge);
        while (i < edge && first.charAt(i) == second.charAt(i + d)) i++;   //@ slide
        wave[p] = i;
      }
      reach = wave;
      if (reach[k + 1 + m - n] == n) return e;             //@ corner
    }
    return -1;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

int countCorrections(string first, string second, int k) {
  int n = first.size(), m = second.size();
  if (abs(m - n) > k) return -1;                           //@ short
  vector<int> reach(2 * k + 3, -1000000000);               //@ begin
  for (int e = 0; e <= k; e++) {
    vector<int> wave(2 * k + 3, -1000000000);
    for (int d = max(-e, -n); d <= min(e, m); d++) {
      int p = k + 1 + d, edge = min(n, m - d);
      int i = e == 0 ? 0 : max({reach[p] + 1, reach[p - 1], reach[p + 1] + 1});   //@ start
      i = min(i, edge);
      while (i < edge && first[i] == second[i + d]) i++;   //@ slide
      wave[p] = i;
    }
    reach = wave;
    if (reach[k + 1 + m - n] == n) return e;               //@ corner
  }
  return -1;                                               //@ end
}
`,
      },
    },
    {
      id: 'jump-over-equal-letters',
      name: 'Waves that jump over equal letters',
      time: 'O(n + k² log n)', space: 'O(n + k)', growth: false,
      cost: 'The hashes are made in one pass. Then each of at most 125,501 numbers needs up to about 30 comparisons of hashes, no matter how long the equal stretches are.',
      idea: [
        'The waves stay as they are. New is how a lane slides: not letter by letter, but in jumps of 1, 2, 4, 8 … letters. When a jump would be too long, halve it until the exact end is found.',
        'Whether two stretches are equal is seen from their hashes, numbers worked out from all letters of a stretch. With the hash of every beginning prepared, the hash of any stretch takes one multiplication.',
        'Also leave out lanes from which the corner is out of reach: with r corrections left you cannot change by more than r lanes. That saves half of the work.',
      ],
      right: 'If a stretch of some length agrees, all shorter ones from the same place agree too. So doubling and halving finds the exact end. Equal stretches always have equal hashes. Different ones have the same hash only by rare chance, because the remainders are taken by very large primes. And a lane that is left out could not have reached the corner with the corrections that remain.',
      use: 'When time must not depend on the texts, or k and the texts get larger. The same jump serves everywhere where equal stretches are to be measured quickly.',
      views: {
        reach: { type: 'grid', label: 'letters used: wave down, lane across' },
        first: { type: 'row', label: 'first', index: false },
        second: { type: 'row', label: 'second', index: false },
      },
      *steps({ first, second, k }) {
        const n = first.length, m = second.length, goal = m - n
        const rows = upTo(k + 1).map(() => Array(2 * k + 1).fill('')), lanes = upTo(2 * k + 1).map((p) => p - k)
        const skipped = upTo(k + 1).flatMap((e) => lanes.flatMap((d, p) => (Math.abs(d) <= e && Math.abs(goal - d) <= k - e && d >= -n && d <= m ? [] : [[e, p]])))
        const draw = (at, say, vars = {}, tone = {}, arrows = [], mine = {}, other = {}) => ({ at, say, vars, reach: { rows, top: lanes, left: upTo(k + 1), tone: { gone: skipped, ...tone }, arrows }, first: { cells: first, tone: mine }, second: { cells: second, tone: other } })
        if (Math.abs(goal) > k) { yield draw('short', `The lengths differ by ${Math.abs(goal)}, and one correction changes the length by 1 at most. So ${k} cannot be enough: -1.`); return -1 }
        yield draw('begin', `One row for each wave, one column for each lane. Pale places cannot lie on a way to the corner, which is in lane ${goal}.`, { k }, { pair: [[k, goal + k]] })
        let reach = {}
        for (let e = 0; e <= k; e++) {
          const next = {}, left = k - e
          for (let d = Math.max(-e, -n, goal - left); d <= Math.min(e, m, goal + left); d++) {
            const { start, end, words } = ride(first, second, reach, e, d)
            const jumps = pieces(end - start, Math.min(n - start, m - d - start))
            next[d] = end
            rows[e][d + k] = end
            const above = e ? [d - 1, d, d + 1].filter((x) => reach[x] !== undefined) : []
            yield draw(['start', 'jump'], `Wave ${e}, lane ${d}: ${words}. ${jumps.length ? `Then ${jumps.join(' + ')} equal ${end - start === 1 ? 'letter' : 'letters'}: jump over ${first.slice(start, end)}.` : 'No equal letters follow.'}`, { e, d, i: end }, { good: [[e, d + k]], pair: above.map((x) => [e - 1, x + k]) }, above.map((x) => [[e - 1, x + k], [e, d + k]]), { kept: upTo(start), good: between(start, end) }, { kept: upTo(start + d), good: between(start + d, end + d) })
          }
          reach = next
          if (reach[goal] === n) { yield draw('corner', `Lane ${goal} has used all ${n} letters of the first copy, so it is in the corner. Return ${e}.`, {}, { good: [[e, goal + k]] }, [], { good: upTo(n) }, { good: upTo(m) }); return e }
        }
        yield draw('end', `The last wave is through, and lane ${goal} has used only ${reach[goal]} of ${n} letters: -1.`, {}, { bad: [[k, goal + k]] })
        return -1
      },
      code: {
        python: `
P, BASE = (1 << 61) - 1, 911382323


def sums(text):
    out = [0]
    for letter in text.encode():
        out.append((out[-1] * BASE + letter) % P)
    return out


def count_corrections(first, second, k):
    n, m = len(first), len(second)
    goal = m - n
    if abs(goal) > k:
        return -1                                          #@ short
    x, y, power = sums(first), sums(second), [1]
    for _ in range(min(n, m)):
        power.append(power[-1] * BASE % P)

    def jump(i, j):
        room, step = min(n - i, m - j), 1
        gap = x[i] - y[j]
        while step <= room and (x[i + step] - y[j + step] - gap * power[step]) % P == 0:
            i, j, room, step = i + step, j + step, room - step, step * 2
            gap = x[i] - y[j]
        while step > 1:
            step //= 2
            if step <= room and (x[i + step] - y[j + step] - gap * power[step]) % P == 0:
                i, j, room = i + step, j + step, room - step
                gap = x[i] - y[j]
        return i

    reach = [-10**9] * (2 * k + 3)                         #@ begin
    for e in range(k + 1):
        wave, left = [-10**9] * (2 * k + 3), k - e
        for d in range(max(-e, -n, goal - left), min(e, m, goal + left) + 1):
            p = k + 1 + d
            i = max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1) if e else 0   #@ start
            i = min(i, n, m - d)
            wave[p] = jump(i, i + d)                       #@ jump
        reach = wave
        if reach[k + 1 + goal] == n:
            return e                                       #@ corner
    return -1                                              #@ end
`,
        js: `
const PRIMES = [67108859, 67108837], BASE = 1000003;

function sums(text, p) {
  const out = new Float64Array(text.length + 1);
  for (let i = 0; i < text.length; i++) {
    out[i + 1] = (out[i] * BASE + text.charCodeAt(i)) % p;
  }
  return out;
}

function powers(n, p) {
  const out = new Float64Array(n + 1).fill(1);
  for (let i = 1; i <= n; i++) out[i] = (out[i - 1] * BASE) % p;
  return out;
}

function countCorrections(first, second, k) {
  const n = first.length, m = second.length, goal = m - n;
  if (Math.abs(goal) > k) return -1;                       //@ short
  const size = Math.min(n, m);
  const hashes = PRIMES.map((p) => [sums(first, p), sums(second, p), powers(size, p), p]);

  function same(i, j, length) {
    for (const [x, y, power, p] of hashes) {
      const gap = ((x[i] - y[j]) * power[length]) % p;
      if ((x[i + length] - y[j + length] - gap) % p !== 0) return false;
    }
    return true;
  }

  function jump(i, j) {
    let room = Math.min(n - i, m - j), step = 1;
    while (step <= room && same(i, j, step)) {
      i += step; j += step; room -= step; step *= 2;
    }
    while (step > 1) {
      step /= 2;
      if (step <= room && same(i, j, step)) { i += step; j += step; room -= step; }
    }
    return i;
  }

  let reach = new Array(2 * k + 3).fill(-1e9);             //@ begin
  for (let e = 0; e <= k; e++) {
    const wave = new Array(2 * k + 3).fill(-1e9), left = k - e;
    for (let d = Math.max(-e, -n, goal - left); d <= Math.min(e, m, goal + left); d++) {
      const p = k + 1 + d;
      let i = e ? Math.max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1) : 0;   //@ start
      i = Math.min(i, n, m - d);
      wave[p] = jump(i, i + d);                            //@ jump
    }
    reach = wave;
    if (reach[k + 1 + goal] === n) return e;               //@ corner
  }
  return -1;                                               //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static final long[] PRIMES = {1000000007, 998244353};
  static final long BASE = 911382;
  static long[][] x, y, power;

  static long[][] sums(String text) {
    long[][] out = new long[2][text.length() + 1];
    for (int h = 0; h < 2; h++) {
      for (int i = 0; i < text.length(); i++) {
        out[h][i + 1] = (out[h][i] * BASE + text.charAt(i)) % PRIMES[h];
      }
    }
    return out;
  }

  static long[][] powers(int n) {
    long[][] out = new long[2][n + 1];
    for (int h = 0; h < 2; h++) {
      out[h][0] = 1;
      for (int i = 1; i <= n; i++) out[h][i] = out[h][i - 1] * BASE % PRIMES[h];
    }
    return out;
  }

  static boolean same(int i, int j, int length) {
    for (int h = 0; h < 2; h++) {
      long gap = (x[h][i] - y[h][j]) * power[h][length];
      if ((x[h][i + length] - y[h][j + length] - gap) % PRIMES[h] != 0) return false;
    }
    return true;
  }

  static int jump(int i, int j, int room) {
    int step = 1;
    while (step <= room && same(i, j, step)) {
      i += step; j += step; room -= step; step *= 2;
    }
    while (step > 1) {
      step /= 2;
      if (step <= room && same(i, j, step)) { i += step; j += step; room -= step; }
    }
    return i;
  }

  static int countCorrections(String first, String second, int k) {
    int n = first.length(), m = second.length(), goal = m - n, far = -1000000000;
    if (Math.abs(goal) > k) return -1;                     //@ short
    x = sums(first); y = sums(second); power = powers(Math.min(n, m));
    int[] reach = new int[2 * k + 3];
    Arrays.fill(reach, far);                               //@ begin
    for (int e = 0; e <= k; e++) {
      int[] wave = new int[2 * k + 3];
      Arrays.fill(wave, far);
      int low = Math.max(Math.max(-e, -n), goal - (k - e));
      int high = Math.min(Math.min(e, m), goal + (k - e));
      for (int d = low; d <= high; d++) {
        int p = k + 1 + d;
        int i = e == 0 ? 0 : Math.max(reach[p - 1], Math.max(reach[p], reach[p + 1]) + 1);   //@ start
        i = Math.min(i, Math.min(n, m - d));
        wave[p] = jump(i, i + d, Math.min(n - i, m - d - i));   //@ jump
      }
      reach = wave;
      if (reach[k + 1 + goal] == n) return e;              //@ corner
    }
    return -1;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <string>
#include <vector>
using namespace std;

const long long P = (1LL << 61) - 1, BASE = 911382323;

vector<long long> sums(const string& text) {
  vector<long long> out(1, 0);
  for (char letter : text) out.push_back(((__int128)out.back() * BASE + letter) % P);
  return out;
}

int countCorrections(string first, string second, int k) {
  int n = first.size(), m = second.size(), goal = m - n, far = -1000000000;
  if (abs(goal) > k) return -1;                            //@ short
  vector<long long> x = sums(first), y = sums(second), power(min(n, m) + 1, 1);
  for (int i = 1; i <= min(n, m); i++) power[i] = (__int128)power[i - 1] * BASE % P;

  auto same = [&](int i, int j, int length) {
    __int128 gap = (__int128)(x[i] - y[j]) * power[length];
    return (x[i + length] - y[j + length] - gap) % P == 0;
  };
  auto jump = [&](int i, int j) {
    int room = min(n - i, m - j), step = 1;
    while (step <= room && same(i, j, step)) {
      i += step; j += step; room -= step; step *= 2;
    }
    while (step > 1) {
      step /= 2;
      if (step <= room && same(i, j, step)) { i += step; j += step; room -= step; }
    }
    return i;
  };

  vector<int> reach(2 * k + 3, far);                       //@ begin
  for (int e = 0; e <= k; e++) {
    vector<int> wave(2 * k + 3, far);
    int left = k - e;
    for (int d = max({-e, -n, goal - left}); d <= min({e, m, goal + left}); d++) {
      int p = k + 1 + d;
      int i = e == 0 ? 0 : max({reach[p] + 1, reach[p - 1], reach[p + 1] + 1});   //@ start
      i = min({i, n, m - d});
      wave[p] = jump(i, i + d);                            //@ jump
    }
    reach = wave;
    if (reach[k + 1 + goal] == n) return e;                //@ corner
  }
  return -1;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares place by place',
      js: `
function countCorrections(first, second, k) {
  let found = Math.abs(first.length - second.length);
  for (let i = 0; i < Math.min(first.length, second.length); i++) if (first[i] !== second[i]) found++;
  return found <= k ? found : -1;
}
`,
    },
    {
      name: 'Looks one letter ahead',
      js: `
function countCorrections(first, second, k) {
  let i = 0, j = 0, found = 0;
  while (i < first.length && j < second.length) {
    if (first[i] === second[j]) { i++; j++; continue; }
    found++;
    if (first[i + 1] === second[j]) i++;
    else if (first[i] === second[j + 1]) j++;
    else { i++; j++; }
  }
  found += first.length - i + second.length - j;
  return found <= k ? found : -1;
}
`,
    },
    {
      name: 'Counts a changed letter as two',
      js: `
function countCorrections(first, second, k) {
  const n = first.length, m = second.length;
  if (Math.abs(m - n) > k) return -1;
  let reach = new Array(2 * k + 3).fill(-1e9);
  for (let e = 0; e <= k; e++) {
    const wave = new Array(2 * k + 3).fill(-1e9);
    for (let d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
      const p = k + 1 + d, edge = Math.min(n, m - d);
      let i = e ? Math.min(edge, Math.max(reach[p], reach[p - 1], reach[p + 1] + 1)) : 0;
      while (i >= 0 && i < edge && first[i] === second[i + d]) i++;
      wave[p] = i;
    }
    reach = wave;
    if (reach[k + 1 + m - n] === n) return e;
  }
  return -1;
}
`,
    },
    {
      name: 'Strays only as far as the lengths differ',
      js: `
function countCorrections(first, second, k) {
  const n = first.length, m = second.length, far = Math.abs(m - n);
  if (far > k) return -1;
  let reach = new Array(2 * k + 3).fill(-1e9);
  for (let e = 0; e <= k; e++) {
    const wave = new Array(2 * k + 3).fill(-1e9), lanes = Math.min(e, far);
    for (let d = Math.max(-lanes, -n); d <= Math.min(lanes, m); d++) {
      const p = k + 1 + d, edge = Math.min(n, m - d);
      let i = e ? Math.min(edge, Math.max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1)) : 0;
      while (i < edge && first[i] === second[i + d]) i++;
      wave[p] = i;
    }
    reach = wave;
    if (reach[k + 1 + m - n] === n) return e;
  }
  return -1;
}
`,
    },
    {
      name: 'Returns the number although it is above k',
      js: `
function countCorrections(first, second, k) {
  const n = first.length, m = second.length, goal = m - n;
  if (!n || !m) return n + m;
  let reach = new Map();
  for (let e = 0; ; e++) {
    const wave = new Map(), get = (d) => reach.get(d) ?? -1e9;
    for (let d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
      const edge = Math.min(n, m - d);
      let i = e ? Math.min(edge, Math.max(get(d) + 1, get(d - 1), get(d + 1) + 1)) : 0;
      while (i < edge && first[i] === second[i + d]) i++;
      wave.set(d, i);
    }
    reach = wave;
    if (reach.get(goal) === n) return e;
  }
}
`,
    },
    {
      name: 'Stops one short of k',
      js: `
function countCorrections(first, second, k) {
  const n = first.length, m = second.length;
  if (Math.abs(m - n) > k) return -1;
  let reach = new Array(2 * k + 3).fill(-1e9);
  for (let e = 0; e < Math.max(k, 1); e++) {
    const wave = new Array(2 * k + 3).fill(-1e9);
    for (let d = Math.max(-e, -n); d <= Math.min(e, m); d++) {
      const p = k + 1 + d, edge = Math.min(n, m - d);
      let i = e ? Math.min(edge, Math.max(reach[p] + 1, reach[p - 1], reach[p + 1] + 1)) : 0;
      while (i < edge && first[i] === second[i + d]) i++;
      wave[p] = i;
    }
    reach = wave;
    if (reach[k + 1 + m - n] === n) return e;
  }
  return -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Comparing place by place', text: 'One letter too many at the beginning moves everything behind it by one place. Then hardly any letter agrees with the one at the same place, although a single correction would do.', wrong: 'Compares place by place', shows: { first: 'abcde', second: 'bcdea', k: 2 } },
    { title: 'Deciding at the first difference', text: 'Looking one letter ahead and then choosing between change, put in and leave out is quick, but sometimes wrong. Which of the three is right may only show much later, so all three have to be followed.', wrong: 'Looks one letter ahead', shows: { first: 'abab', second: 'bbba', k: 4 } },
    { title: 'Too narrow a strip', text: 'Two copies of the same length need not stay on the diagonal. A letter left out in front and another put in at the end bring the way back to it. Only k limits how far it may stray.', wrong: 'Strays only as far as the lengths differ', shows: { first: 'abcde', second: 'bcdea', k: 2 } },
    { title: 'Running past the end of a text', text: 'A lane that has arrived at the lower or right edge cannot go on, but the three rules would still add one to it. Cut the place off at the edge, or a letter is read that does not exist.' },
    { title: 'A change that costs two', text: 'If only leaving out and putting in are allowed, a wrong letter costs two corrections. That is a different question, the one about the longest common letters.', wrong: 'Counts a changed letter as two', shows: { first: 'copy', second: 'cozy', k: 1 } },
  ],
  questions: [
    { q: 'Is it enough to fill a strip of the table around the diagonal?', a: 'It gives the right answer, because no way with up to k corrections leaves the strip. But it has 2k + 1 cells in every row. For the largest case these are 200 million cells, while the waves need at most 251,001 numbers.' },
    { q: 'Why does each lane need only its furthest place?', a: 'If you can be in a cell with e corrections, you can be in all earlier cells of the same lane with e or fewer. And from a place further on, nothing is lost: whoever goes on from behind has to pass the same letters of both copies.' },
    { q: 'Is the version with jumps always the faster one?', a: 'No. With texts of this size the plain walk over equal letters is usually quicker, because most stretches are short and no hashes have to be prepared. The jumps make sure that the time hardly depends on the texts.' },
    { q: 'What if two different stretches have the same hash?', a: 'Then a lane would slide too far and the answer could be too small. With a prime number of 61 bits, or with two smaller ones together, this is so rare that you will not live to see it by chance. A suffix array would exclude it for good.' },
    { q: 'How do I find out which corrections were made?', a: 'Keep all the waves, not only the last one. From the corner go back: see which of the three places in the wave before led here, and note the correction. That takes about k² numbers of memory.' },
    { q: 'What can I do when k is not known?', a: 'Begin with k = 1 and double it until an answer comes. The cost grows with the square of k, so all the earlier rounds together cost less than the last one.' },
  ],
  related: ['fewest-edits-between-two-words', 'is-one-edit-enough', 'find-a-word-with-up-to-k-wrong-letters', 'longest-common-subsequence'],
}
