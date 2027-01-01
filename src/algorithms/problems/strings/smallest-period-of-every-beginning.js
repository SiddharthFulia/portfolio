const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const tiles = (n) => (n === 1 ? '1 tile' : `${n} tiles`)

export default {
  rank: 583,
  title: 'Smallest period of every beginning',
  known: ['string period'],
  also: ['shortest repeating pattern of each prefix', 'smallest period of a string', 'prefix periods'],
  level: 'medium',
  sections: ['advanced-strings'],
  tags: ['string matching'],
  topics: ['kmp'],
  about: 'Coloured tiles are laid in a row. After each tile find the length of the shortest pattern that repeats from the front.',

  task: [
    'A tiler lays coloured tiles in a row, one after the other. Each letter of `row` is the colour of one tile. After each tile you ask: what is the shortest pattern that gives the row so far, when it is laid again and again from the front?',
    'The last copy of the pattern may be cut off in the middle. The length of the shortest pattern is called the smallest period. Return it for every beginning of the row, the one with 1 tile first. The whole beginning always counts as a pattern, laid once.',
  ],
  call: {
    name: 'smallestPeriods',
    takes: { row: { type: 'string', label: 'Row of tiles', least: 1, upTo: 40000, most: 10, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[]',
  },
  examples: [
    { in: { row: 'rrbrrbrrrb' }, out: [1, 1, 3, 3, 3, 3, 3, 3, 7, 7], why: 'Up to the 8th tile “rrb” is enough, the last time cut off. The 9th tile is red and not blue. From there on it takes “rrbrrbr”, with 7 tiles.' },
    { in: { row: 'rbrbgb' }, out: [1, 2, 2, 2, 5, 6], why: '“rb” holds for four tiles. After the green one the pattern has 5 tiles, and with the last tile nothing repeats any more.' },
    { in: { row: 'gggg' }, out: [1, 1, 1, 1], why: 'One green tile, laid again and again.' },
  ],
  limits: [
    { is: '1 to 40,000 tiles', so: 'Each beginning can have as many lengths to try as it has tiles. Together that is up to 800 million tries before a single tile is compared.' },
  ],
  hints: [
    'If a pattern of 3 tiles does not fit a beginning, can it fit a longer one? So in which direction can the numbers in the answer change?',
    'Lay a copy of the row below it, moved to the right by p tiles. The period p fits exactly when all tiles that lie below each other are equal.',
    'The copy has agreed for some tiles, and now one differs. It must move on. The part that agreed is itself a beginning of the row, and you know its period already.',
  ],
  asks: {
    views: { row: { type: 'row', label: 'row' }, pattern: { type: 'row', label: 'pattern, laid again and again', index: false }, period: { type: 'row', label: 'smallest period up to here', index: false } },
    *steps({ row }) {
      const out = [1, 1, 3, 3, 3, 3, 3, 3, 7, 7]
      const draw = (say, upTo, p, tone = {}, low = {}, known = upTo, line = {}) => ({ say, row: { cells: row, tone: { ...tone, gone: range(upTo, 10) } }, pattern: { cells: p ? row.slice(0, p).repeat(10).slice(0, upTo) : '', tone: low }, period: { cells: range(0, 10).map((i) => (i < known ? out[i] : '')), tone: line } })
      yield draw('Tiles are laid in a row, r for red and b for blue. After each one you look at the row so far.', 10, 0, {}, {}, 0)
      yield draw('Two red tiles. One red tile, laid twice, is enough: 1.', 2, 1, {}, { now: [0], pair: [1] }, 2, { now: [1] })
      yield draw('Now a blue one. “r” alone no longer gives this row, and “rr” does not either.', 3, 2, { bad: [2] }, { now: [0, 1], bad: [2] }, 2)
      yield draw('It takes all three tiles: 3.', 3, 3, {}, { now: [0, 1, 2] }, 3, { now: [2] })
      yield draw('Eight tiles: “rrb” twice, and then “rr” from the third copy. A copy that is cut off counts, so 3.', 8, 3, {}, { now: [0, 1, 2], pair: [3, 4, 5], good: [6, 7] }, 8, { now: [7] })
      yield draw('The 9th tile would have to be blue. The shortest pattern that fits now has 7 tiles.', 9, 7, {}, { now: range(0, 7), good: [7, 8] }, 9, { now: [8] })
      yield draw('Return one number for each beginning.', 10, 0, {}, {}, 10, { good: range(0, 10) })
    },
  },
  cases: [
    { name: 'One tile', in: { row: 'r' } },
    { name: 'Two different tiles', in: { row: 'rb' } },
    { name: 'A pattern three times', in: { row: 'rbgrbgrbg' } },
    { name: 'The last copy is cut off', in: { row: 'gbbgbbgb' } },
    { name: 'One tile breaks the pattern at the end', in: { row: 'rrrrb' } },
    { name: 'The pattern breaks twice', in: { row: 'rbrrbrbr' } },
    { name: 'The copy moves on three times', in: { row: 'rrbrrrbrrb' } },
    { name: 'A length fits only the last tile', in: { row: 'rbrbb' } },
    { name: 'The copy has to go behind the end', in: { row: 'rbrbrg' } },
  ],
  large: [1000, 40000],
  random(r, n = r.int(1, 10)) {
    if (n < 5 || r.chance(0.4)) return { row: r.word(n, r.pick(['rb', 'rrb', 'rrrbg'])) }
    const piece = r.word(r.int(1, n > 20 ? 40 : 4), 'rrb'), row = [...piece.repeat(Math.ceil(n / piece.length)).slice(0, n)]
    row[r.int(n >> 1, n - 1)] = r.pick(['r', 'b', 'g'])
    return { row: row.join('') }
  },
  worst: (n) => ({ row: n < 3 ? 'r'.repeat(n) : `${'r'.repeat(n >> 1)}b${'r'.repeat(n - (n >> 1) - 1)}` }),

  approaches: [
    {
      id: 'every-length',
      name: 'Try every length for every beginning',
      time: 'O(n³)', space: 'O(1)',
      cost: 'n is the number of tiles. There are n beginnings, for each up to n lengths are tried, and each try compares up to n pairs of tiles.',
      idea: [
        'Take a beginning and try the lengths `p` = 1, 2, 3 and so on. A pattern with p tiles fits if each tile has the same colour as the one p places before it.',
        'The first length that fits is the smallest. It is found at the latest when `p` is the whole beginning, because then there is nothing to compare.',
      ],
      right: 'If each tile is equal to the one p places before it, the first p tiles repeat to the end. If one differs, they do not. All shorter lengths have been tried before, so the first that fits is the smallest.',
      use: 'As a check, or for rows of up to a few hundred tiles.',
      views: { row: { type: 'row', label: 'row' }, copy: { type: 'row', label: 'the same row, moved on by p', index: false }, period: { type: 'row', label: 'smallest period up to here', index: false } },
      *steps({ row }) {
        const n = row.length, period = []
        const known = () => range(0, n).map((i) => period[i] ?? '')
        yield { at: 'begin', say: 'For each beginning try p = 1, then 2, then 3, until the row and its copy agree.', vars: {}, row: { cells: row }, copy: { cells: '' }, period: { cells: known() } }
        for (let size = 1; size <= n; size++) {
          let p = 1
          const fits = () => { for (let i = p; i < size; i++) if (row[i] !== row[i - p]) return false; return true }
          while (!fits()) p++
          period.push(p)
          const failed = p === 1 ? '' : p === 2 ? 'p = 1 fails' : p === 3 ? 'p = 1 and p = 2 fail' : `p = 1 to ${p - 1} fail`
          yield { at: ['try', 'add'], say: `“${row.slice(0, size)}”: ${size === 1 ? 'one tile, so p = 1.' : p === size ? `${failed}. So it takes all ${tiles(p)}.` : `${failed ? `${failed}. With` : 'with'} p = ${p} all tiles that lie below each other agree.`}`, vars: { size, p }, row: { cells: row, tone: { good: range(p, size), gone: range(size, n) } }, copy: { cells: row.slice(0, size - p), shift: p, tone: { good: range(0, size - p) } }, period: { cells: known(), tone: { now: [size - 1] } } }
        }
        yield { at: 'end', say: 'Each beginning has its number.', vars: {}, row: { cells: row, tone: {} }, copy: { cells: '', shift: 0, tone: {} }, period: { cells: known(), tone: { good: range(0, n) } } }
        return period
      },
      code: {
        python: `
def smallest_periods(row):
    period = []                                      #@ begin
    for size in range(1, len(row) + 1):
        p = 1
        i = p
        while i < size:                              #@ try
            if row[i] == row[i - p]:                 #@ try
                i += 1                               #@ try
            else:
                p += 1                               #@ try
                i = p
        period.append(p)                             #@ add
    return period                                    #@ end
`,
        js: `
function smallestPeriods(row) {
  const period = [];                                 //@ begin
  for (let size = 1; size <= row.length; size++) {
    let p = 1, i = 1;
    while (i < size) {                               //@ try
      if (row[i] === row[i - p]) {                   //@ try
        i++;                                         //@ try
      } else {
        p++;                                         //@ try
        i = p;
      }
    }
    period.push(p);                                  //@ add
  }
  return period;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] smallestPeriods(String row) {
    int[] period = new int[row.length()];            //@ begin
    for (int size = 1; size <= row.length(); size++) {
      int p = 1, i = 1;
      while (i < size) {                             //@ try
        if (row.charAt(i) == row.charAt(i - p)) {    //@ try
          i++;                                       //@ try
        } else {
          p++;                                       //@ try
          i = p;
        }
      }
      period[size - 1] = p;                          //@ add
    }
    return period;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> smallestPeriods(const string& row) {
  vector<int> period;                                //@ begin
  for (int size = 1; size <= (int)row.size(); size++) {
    int p = 1, i = 1;
    while (i < size) {                               //@ try
      if (row[i] == row[i - p]) {                    //@ try
        i++;                                         //@ try
      } else {
        p++;                                         //@ try
        i = p;
      }
    }
    period.push_back(p);                             //@ add
  }
  return period;                                     //@ end
}
`,
      },
    },
    {
      id: 'never-shorter-again',
      name: 'The pattern never gets shorter again',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n is the number of tiles. `p` grows from 1 to n at most, so there are at most n checks from the front, with up to n comparisons each. As long as the pattern holds, a new tile costs one comparison.',
      idea: [
        'A pattern that fails for 9 tiles fails for 10 as well: the two tiles that differ are still there. So a length that was given up never comes back, and `p` can only grow.',
        'Keep `p`. For a new tile compare only this one with the tile `p` places before it. If they are equal, the pattern still holds.',
        'If not, raise `p` by one at a time. Each new length has to be checked from the front, because nothing is known about it yet.',
      ],
      right: 'All lengths below p have failed for a shorter beginning, so they fail for this one too. The first length from p on that agrees everywhere is therefore the smallest.',
      use: 'When the pattern rarely breaks. It needs no memory besides the answer, and most tiles cost one comparison.',
      views: { row: { type: 'row', label: 'row' }, copy: { type: 'row', label: 'the same row, moved on by p', index: false }, period: { type: 'row', label: 'smallest period up to here', index: false } },
      *steps({ row }) {
        const n = row.length, period = [1]
        let p = 1
        const known = () => range(0, n).map((i) => period[i] ?? '')
        const draw = (at, say, i, tone, low, line = {}) => ({ at, say, vars: { i, p }, row: { cells: row, at: { i }, tone: { ...tone, gone: range(i + 1, n) } }, copy: { cells: row.slice(0, n - p), shift: p, tone: { ...low, gone: range(i + 1 - p, n - p) } }, period: { cells: known(), tone: line } })
        yield draw('begin', 'One tile is its own pattern: p = 1.', 0, {}, {}, { now: [0] })
        for (let i = 1; i < n; i++) {
          let bad = p <= i && row[i] !== row[i - p] ? i : -1
          if (bad < 0) { period.push(p); yield draw('hold', `Tile ${i} is ${row[i]}, and ${p === 1 ? 'the one before it is' : `${p} places before it lies`} ${row[i - p]} too. The pattern holds: ${p}.`, i, { now: [i], kept: range(p, i) }, { now: [i - p], kept: range(0, i - p) }, { now: [i] }); continue }
          yield draw('hold', `Tile ${i} is ${row[i]}, but ${p === 1 ? 'the one before it is' : `${p} places before it lies`} ${row[i - p]}. The pattern is broken, p has to grow.`, i, { bad: [i], kept: range(p, i) }, { bad: [i - p], kept: range(0, i - p) })
          while (bad >= 0) {
            p++
            bad = range(p, i + 1).find((j) => row[j] !== row[j - p]) ?? -1
            if (bad < 0) period.push(p)
            const read = bad < 0 ? i + 1 : bad
            yield draw(bad < 0 ? ['grow', 'add'] : 'grow', p > i ? `p = ${p}: the copy lies behind tile ${i}, nothing can differ. The pattern is all ${tiles(p)}.` : bad < 0 ? `Check p = ${p} from the front: everything agrees. The smallest period is ${p} now.` : `Check p = ${p} from the front: ${bad > p ? `${tiles(bad - p)} ${bad - p === 1 ? 'agrees' : 'agree'}, then ` : ''}${row[bad]} and ${row[bad - p]} differ.`, i, { good: range(p, read), bad: bad < 0 ? [] : [bad] }, { good: range(0, read - p), bad: bad < 0 ? [] : [bad - p] }, bad < 0 ? { now: [i] } : {})
          }
        }
        yield { at: 'end', say: 'All tiles are laid. The numbers never went down.', vars: {}, row: { cells: row, at: {}, tone: {} }, copy: { cells: '', shift: 0, tone: {} }, period: { cells: known(), tone: { good: range(0, n) } } }
        return period
      },
      code: {
        python: `
def smallest_periods(row):
    period = [1]                                     #@ begin
    p = 1                                            #@ begin
    for i in range(1, len(row)):
        if row[i] != row[i - p]:                     #@ hold
            j = i
            while j <= i and row[j] != row[j - p]:
                p += 1                               #@ grow
                j = p
                while j < i and row[j] == row[j - p]:   #@ grow
                    j += 1
        period.append(p)                             #@ add
    return period                                    #@ end
`,
        js: `
function smallestPeriods(row) {
  const period = [1];                                //@ begin
  let p = 1;                                         //@ begin
  for (let i = 1; i < row.length; i++) {
    if (row[i] !== row[i - p]) {                     //@ hold
      let j = i;
      while (j <= i && row[j] !== row[j - p]) {
        p++;                                         //@ grow
        j = p;
        while (j < i && row[j] === row[j - p]) j++;   //@ grow
      }
    }
    period.push(p);                                  //@ add
  }
  return period;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] smallestPeriods(String row) {
    int[] period = new int[row.length()];
    int p = 1;                                       //@ begin
    period[0] = 1;                                   //@ begin
    for (int i = 1; i < row.length(); i++) {
      if (row.charAt(i) != row.charAt(i - p)) {      //@ hold
        int j = i;
        while (j <= i && row.charAt(j) != row.charAt(j - p)) {
          p++;                                       //@ grow
          j = p;
          while (j < i && row.charAt(j) == row.charAt(j - p)) j++;   //@ grow
        }
      }
      period[i] = p;                                 //@ add
    }
    return period;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> smallestPeriods(const string& row) {
  vector<int> period = {1};                          //@ begin
  int p = 1;                                         //@ begin
  for (int i = 1; i < (int)row.size(); i++) {
    if (row[i] != row[i - p]) {                      //@ hold
      int j = i;
      while (j <= i && row[j] != row[j - p]) {
        p++;                                         //@ grow
        j = p;
        while (j < i && row[j] == row[j - p]) j++;   //@ grow
      }
    }
    period.push_back(p);                             //@ add
  }
  return period;                                     //@ end
}
`,
      },
    },
    {
      id: 'slide-by-a-known-period',
      name: 'Slide the copy on by a period you know',
      time: 'O(n)', space: 'O(1)',
      cost: 'n is the number of tiles. Each comparison ends in one of two ways: the next tile is laid, or the copy slides on. Both can happen at most n times, because the copy never comes back.',
      idea: [
        'Lay a copy of the row below it, moved on by `p`. For each new tile only the last pair is compared.',
        'If it differs, the copy must slide on. By how much? The tiles that agreed so far are the beginning of the copy and the end of the row at once. After sliding they have to agree with themselves. So the way is a period of this part, and the shortest one is its smallest period.',
        'This part is a shorter beginning of the row. Its smallest period stands in the answer already. Slide by it, compare the new tile again, and read nothing else.',
      ],
      right: [
        'If the copy slid by less, two tiles in the part that agreed would differ, or its smallest period would be smaller than it is. So no length is missed.',
        'After the slide the part still agrees, because it moved by one of its own periods. Only the new tile is open. If it differs too, the same is done with the part that is left, and when nothing is left, the pattern is the whole row.',
      ],
      use: 'For long rows, and when tiles come one by one: the row is never read from the front again. The way needs no other table than the answer.',
      views: { row: { type: 'row', label: 'row' }, copy: { type: 'row', label: 'the same row, moved on by p', index: false }, period: { type: 'row', label: 'smallest period up to here', index: false } },
      *steps({ row }) {
        const n = row.length, period = [1]
        let p = 1
        const known = () => range(0, n).map((i) => period[i] ?? '')
        const draw = (at, say, i, tone, low, line = {}) => ({ at, say, vars: { i, p }, row: { cells: row, at: { i }, tone: { ...tone, gone: range(i + 1, n) } }, copy: { cells: row.slice(0, n - p), shift: p, tone: { ...low, gone: range(i + 1 - p, n - p) } }, period: { cells: known(), tone: line } })
        yield draw('begin', 'One tile is its own pattern: p = 1. The copy lies one place further on.', 0, {}, {}, { now: [0] })
        for (let i = 1; i < n; i++) {
          let slid = false
          while (p <= i && row[i] !== row[i - p]) {
            const k = i - p, by = k > 0 ? period[k - 1] : 1, part = row.slice(0, k)
            yield draw('slide', `${row[i]} and ${row[k]} differ. ${k ? `${tiles(k)} ${k === 1 ? 'has' : 'have'} agreed: “${part}”. ${k === 1 ? 'Its' : 'Their'} own period is ${by}, so slide on by ${by}.` : 'Nothing is left that agrees, so slide on by 1.'}`, i, { bad: [i], kept: range(p, i) }, { bad: [k], kept: range(0, k) }, k ? { pair: [k - 1] } : {})
            p += by
            slid = true
          }
          period.push(p)
          const k = i - p
          yield draw(['compare', 'add'], k < 0 ? `Now the copy lies behind tile ${i}, nothing can differ. The pattern is the whole row: ${p}.` : slid ? `Now ${row[i]} lies above ${row[k]}, that fits. ${k ? `“${row.slice(0, k)}” still agrees and was not read again. ` : ''}The smallest period is ${p}.` : `${row[i]} lies above ${row[k]}, that fits. The pattern holds: ${p}.`, i, { now: k < 0 ? [] : [i], kept: range(p, i) }, { now: k < 0 ? [] : [k], kept: range(0, k) }, { now: [i] })
        }
        yield { at: 'end', say: 'All tiles are laid, and the copy only ever moved to the right. The numbers are the answer.', vars: {}, row: { cells: row, at: {}, tone: {} }, copy: { cells: row.slice(0, n - p), shift: p, tone: { kept: range(0, n - p) } }, period: { cells: known(), tone: { good: range(0, n) } } }
        return period
      },
      code: {
        python: `
def smallest_periods(row):
    period = [1]                                     #@ begin
    p = 1                                            #@ begin
    for i in range(1, len(row)):
        while p <= i and row[i] != row[i - p]:       #@ compare
            k = i - p                                #@ slide
            p += period[k - 1] if k > 0 else 1       #@ slide
        period.append(p)                             #@ add
    return period                                    #@ end
`,
        js: `
function smallestPeriods(row) {
  const period = [1];                                //@ begin
  let p = 1;                                         //@ begin
  for (let i = 1; i < row.length; i++) {
    while (p <= i && row[i] !== row[i - p]) {        //@ compare
      const k = i - p;                               //@ slide
      p += k > 0 ? period[k - 1] : 1;                //@ slide
    }
    period.push(p);                                  //@ add
  }
  return period;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] smallestPeriods(String row) {
    int[] period = new int[row.length()];
    int p = 1;                                       //@ begin
    period[0] = 1;                                   //@ begin
    for (int i = 1; i < row.length(); i++) {
      while (p <= i && row.charAt(i) != row.charAt(i - p)) {   //@ compare
        int k = i - p;                               //@ slide
        p += k > 0 ? period[k - 1] : 1;              //@ slide
      }
      period[i] = p;                                 //@ add
    }
    return period;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> smallestPeriods(const string& row) {
  vector<int> period = {1};                          //@ begin
  int p = 1;                                         //@ begin
  for (int i = 1; i < (int)row.size(); i++) {
    while (p <= i && row[i] != row[i - p]) {         //@ compare
      int k = i - p;                                 //@ slide
      p += k > 0 ? period[k - 1] : 1;                //@ slide
    }
    period.push_back(p);                             //@ add
  }
  return period;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes only patterns that fit in whole',
      js: `
function smallestPeriods(row) {
  return [...row].map((_, i) => {
    const part = row.slice(0, i + 1);
    let p = 1;
    while (part.length % p !== 0 || part.slice(0, p).repeat(part.length / p) !== part) p++;
    return p;
  });
}
`,
    },
    {
      name: 'Compares only the newest tile',
      js: `
function smallestPeriods(row) {
  const period = [1];
  let p = 1;
  for (let i = 1; i < row.length; i++) {
    while (p <= i && row[i] !== row[i - p]) p++;
    period.push(p);
  }
  return period;
}
`,
    },
    {
      name: 'Takes the whole row when the pattern breaks',
      js: `
function smallestPeriods(row) {
  const period = [1];
  let p = 1;
  for (let i = 1; i < row.length; i++) {
    if (row[i] !== row[i - p]) p = i + 1;
    period.push(p);
  }
  return period;
}
`,
    },
  ],
  mistakes: [
    { title: 'Asking for whole copies only', text: 'With “rbr” the third tile begins a second copy of “rb”. That it ends there does not matter, so the answer is 2 and not 3.', wrong: 'Takes only patterns that fit in whole', shows: { row: 'rbr' } },
    { title: 'Checking the new tile alone', text: 'When `p` has changed, all tiles have a new partner. In “rbrbb” the length 3 fits the last tile, but not the one before it. So either check everything, or slide by a length of which you know that the rest still agrees.', wrong: 'Compares only the newest tile', shows: { row: 'rbrbb' } },
    { title: 'Giving up the whole pattern', text: 'If the pattern breaks, a longer one can still begin inside the row. After “rrb” and “rrr” the end “rr” looks like the front, so 4 tiles are enough.', wrong: 'Takes the whole row when the pattern breaks', shows: { row: 'rrbrrr' } },
    { title: 'Sliding by the wrong period', text: 'The way to slide is the period of the part that agreed, not the one of the row before the new tile. That one is `p` itself, and moving by it again would leave lengths out.' },
  ],
  questions: [
    { q: 'What has the period to do with the longest border?', a: 'They add up to the length. If the copy is moved on by p, the part that lies below the row is the beginning and the end at once, so it is a border. The smallest shift leaves the longest border. From one table you can write down the other.' },
    { q: 'When does a beginning consist of whole copies only?', a: 'When its smallest period divides its length and is shorter than it. For “rrbrrb” that is 3 and 6, so “rrb” twice. If the smallest one does not divide the length, the beginning is not made of whole copies of anything shorter.' },
    { q: 'Can the period of the next beginning grow by a lot?', a: 'Yes. A row of 1,000 red tiles has the period 1. One blue tile behind it, and the period is 1,001. After that it can grow only a little for a long time.' },
    { q: 'What is it good for to know the period?', a: 'A row with a short period can be stored as the pattern and a length. And in a search for a word, the period says how far the word can be moved on after a hit without missing one.' },
    { q: 'Could the tiles arrive one by one?', a: 'Yes. The third way looks at a new tile once, answers, and never reads the row from the front again. Only the tiles laid so far have to be kept.' },
  ],
  related: ['longest-border-of-every-beginning', 'is-the-text-one-piece-repeated', 'how-often-does-every-beginning-occur'],
}
