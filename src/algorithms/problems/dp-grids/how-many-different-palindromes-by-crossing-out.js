const M = 1000000007
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const melodies = (n) => (n === 1 ? '1 melody' : `${n} melodies`)
const mirror = (w) => [...w].reverse().join('')
const mod = (x) => ((x % M) + M) % M
// The number of melodies for every stretch from i to j
const tableOf = (bells) => {
  const n = bells.length, count = upTo(n + 1).map(() => Array(n).fill(0))
  for (let i = n - 1; i >= 0; i--) {
    const share = {}
    let total = 0
    for (let j = i; j < n; j++) {
      const x = bells[j], a = bells.indexOf(x, i), now = a < j ? count[a + 1][j - 1] + 2 : 1
      total = mod(total - (share[x] ?? 0) + now)
      share[x] = now
      count[i][j] = total
    }
  }
  return count
}
const triangle = (count, n, done, tone = {}) => ({ rows: upTo(n).map((i) => upTo(n).map((j) => (j >= i && done(i, j) ? count[i][j] : ''))), top: upTo(n), left: upTo(n), tone: { gone: upTo(n).flatMap((i) => upTo(i).map((j) => [i, j])), ...tone } })

export default {
  rank: 20037,
  title: 'How many different palindromes by crossing out',
  known: ['distinct palindromic subsequences'],
  also: ['count different palindromic subsequences', 'unique palindromic subsequences', 'number of distinct palindromes as subsequence'],
  level: 'very hard',
  sections: ['strings'],
  parts: { 'dp-grids': 'edit-distance', strings: 'palindromes' },
  tags: ['dynamic programming', 'counting', 'remainders'],
  topics: [],
  about: 'Strike notes out of a tune for five bells until it sounds the same forwards and backwards. Count the different melodies this can leave.',

  task: [
    'A church has five bells, called a, b, c, d and e. `bells` is a tune: one letter for each stroke, in the order in which they are rung.',
    'You may leave out any strokes, and the others keep their order. What is left shall be a melody that sounds the same forwards and backwards, and it has at least one stroke.',
    'Return how many **different** melodies can come out. The same row of letters counts once, no matter from which strokes it is made. The number gets very long, so return only the remainder it leaves when divided by 1,000,000,007.',
  ],
  call: {
    name: 'countMelodies',
    takes: { bells: { type: 'string', label: 'Strokes of the tune', least: 1, upTo: 1000, most: 7, letters: 'a-e', lettersSay: 'only the letters a to e' } },
    gives: 'int',
  },
  examples: [
    { in: { bells: 'babbcb' }, out: 8, why: 'The melodies are a, b, c, bb, bbb, bbbb, bab and bcb. Most of them can be made in several ways, bb for example from six pairs of strokes, and still count once.' },
    { in: { bells: 'ebea' }, out: 5, why: 'The three single bells, then ee and ebe.' },
    { in: { bells: 'ccc' }, out: 3, why: 'One, two or three strokes of the same bell.' },
  ],
  limits: [
    { is: 'A tune of 1 to 1,000 strokes', so: 'There are 2¹⁰⁰⁰ ways to leave strokes out. But only half a million stretches from one stroke to a later one.' },
    { is: 'Five bells, a to e', so: 'A stretch of six strokes or more always has some bell twice.', met: ({ bells }) => new Set(bells).size === 5 },
    { is: 'The answer is a remainder by 1,000,000,007', met: ({ bells }) => bells.length > 100, so: 'The sum of two remainders still fits into 32 bits, the sum of three does not.' },
  ],
  hints: [
    'Put the melodies into groups by the bell with which they begin. With which bell do they end?',
    'Take all melodies that begin and end with b. Which two strokes of b leave the most room for what stands between them? Does any other pair of strokes give something new?',
    'The part between these two strokes is a question of the same kind for a shorter stretch. So fill a table for all stretches. Two melodies of the group have nothing in between that the table would count. Which ones?',
  ],
  asks: {
    views: { bells: { type: 'row', label: 'the tune' }, melody: { type: 'row', index: false, label: 'what is left' } },
    *steps({ bells }) {
      const draw = (say, kept, tone) => ({ say, bells: { cells: bells, tone: { [tone]: kept, gone: upTo(bells.length).filter((i) => kept.length && !kept.includes(i)) } }, melody: { cells: kept.map((i) => bells[i]), tone: { [tone]: upTo(kept.length) } } })
      yield draw('Six strokes on the bells b, a and c. Any of them may be left out.', [], 'now')
      yield draw('Keep the first three strokes: b a b sounds the same from both ends. This melody counts.', [0, 1, 2], 'good')
      yield draw('Another stroke at the end, but again b a b. The same melody is not counted twice.', [0, 1, 5], 'pair')
      yield draw('b a c is c a b backwards, so it does not count.', [0, 1, 4], 'bad')
      yield draw('The different melodies are a, b, c, bb, bbb, bbbb, bab and bcb. Return 8.', [0, 2, 3, 5], 'good')
    },
  },
  hidden: [
    { name: 'A single stroke', in: { bells: 'd' }, breaks: 'Counting the silence when all strokes are left out. A melody has at least one stroke, so there is 1.' },
    { name: 'The same bell twice', in: { bells: 'ee' }, breaks: 'Putting a stroke on both sides of what stands between, and forgetting that nothing may stand there. Both e and ee count.', catches: ['Forgets the double stroke'] },
    { name: 'One more in the middle', in: { bells: 'cdcc' }, breaks: 'Adding the single stroke anew for the outer pair. The c in between has brought it into the count already.', catches: ['Counts the single stroke again'] },
    { name: 'Two more in the middle', in: { bells: 'dadcdbd' }, breaks: 'Doubling what stands between the outer strokes and keeping all of it. Some of these melodies have been built around the same middle before.', catches: ['Keeps what was there before'] },
    { name: 'Far apart', in: { bells: 'aecba' }, breaks: 'Looking only at strokes that follow each other directly. The two a stand at the ends, and each bell in between fits into them.', catches: ['Only strokes side by side'] },
    { name: 'Nothing twice', in: { bells: 'bdeca' }, breaks: 'Any rule that needs a pair. Five bells, each rung once, give five melodies of a single stroke.' },
    { name: 'The same from both ends', in: { bells: 'cadeadac' }, breaks: 'Counting the places a melody can be taken from. The whole tune is a palindrome here, and its parts come twice.', catches: ['Counts places and not melodies'] },
    { name: 'Four times round', in: { bells: 'abcdabcdabcdabcd' }, breaks: 'Taking the nearest stroke of the same bell for the outer pair. The one furthest away leaves the most room.', catches: ['Encloses with the nearest stroke', 'Keeps what was there before'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'Trying every way to leave strokes out. There are more of them than atoms in the universe.', catches: ['every-selection', 'Encloses with the nearest stroke'] },
    { name: 'Largest size, always the same bell', size: 1000, make: (r, n) => ({ bells: 'e'.repeat(n) }), want: ({ bells }) => bells.length, breaks: 'Counting selections. Each length from 1 to 1,000 is one melody, in however many ways it can be made.', catches: ['every-selection', 'Counts places and not melodies'] },
    { name: 'Largest size, one bell after the other', size: 1000, make: (r, n) => ({ bells: upTo(n).map((i) => 'abcde'[Math.floor((5 * i) / n)]).join('') }), want: ({ bells }) => bells.length, breaks: 'Adding up two stretches without taking away what both contain. All strokes of a bell stand together, so no melody has two bells.', catches: ['every-selection', 'Forgets the double stroke'] },
    { name: 'Two bells in turn, 999 strokes', size: 999, make: (r, n) => ({ bells: 'ad'.repeat(n).slice(0, n) }), breaks: 'Keeping melodies that the next pair further in has made already. There are almost 500 pairs inside each other here.', catches: ['every-selection', 'Keeps what was there before', 'Can go below 0'] },
    { name: 'Largest size, five bells in turn', size: 1000, make: (r, n) => ({ bells: 'abcde'.repeat(n).slice(0, n) }), breaks: 'A difference without a correction. In many places the larger number has the smaller remainder.', catches: ['every-selection', 'Can go below 0'] },
    { name: 'Up and down, 999 strokes', size: 999, make: (r, n) => ({ bells: 'abcdeedcba'.repeat(n).slice(0, n) }), breaks: 'Mixing up the three cases. Strokes side by side, one stroke in between and many in between all happen here.', catches: ['every-selection', 'Can go below 0'] },
  ],
  random(r, n) {
    return { bells: r.word(n ?? r.int(1, 7), n ? 'abcde' : r.pick(['ab', 'abc', 'abcde', 'aab'])) }
  },
  worst: (n) => ({ bells: 'abcde'.repeat(n).slice(0, n) }),

  approaches: [
    {
      id: 'every-selection',
      name: 'Try every selection, keep a set',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'Each stroke is kept or left out, which doubles the number of selections every time. 20 strokes have a million of them, 1,000 strokes have a number with 302 digits.',
      idea: [
        'Go through the tune stroke by stroke and split at each one: once without it, once with it. At the end there is one row of letters for each selection.',
        'If this row is not empty and reads the same backwards, put it into a set. A set takes the same row only once, so its size is the answer.',
      ],
      right: 'Each melody that can come out belongs to some selection of strokes, and all selections are tried. The set does not care how often a row arrives, so what it holds in the end are exactly the different melodies.',
      use: 'For tunes of up to about 20 strokes, and to check faster solutions.',
      views: { bells: { type: 'row', label: 'the strokes, the kept ones lit' }, found: { type: 'set', label: 'melodies found' } },
      *steps({ bells }) {
        const n = bells.length, found = []
        let all = 0, both = 0
        const draw = (at, say, vars, kept) => ({ at, say, vars, bells: { cells: bells, tone: { now: kept, gone: kept.length ? upTo(n).filter((i) => !kept.includes(i)) : [] } }, found: { cells: [...found], tone: { good: kept.length ? [found.at(-1)] : [] } } })
        yield draw('begin', `${n === 1 ? 'One stroke is' : `${n} strokes are`} kept or left out: ${2 ** n} selections, the empty one among them.`, {}, [])
        const out = []
        const choose = (i, kept) => {
          if (i === n) {
            const word = kept.map((k) => bells[k]).join('')
            if (!word) return
            all++
            if (word !== mirror(word)) return
            both++
            if (found.includes(word)) return
            found.push(word)
            out.push(draw(['look', 'add'], `${kept.length === 1 ? 'Stroke' : 'Strokes'} ${spoken(kept)}: ${word} is the same backwards, and it is new. That makes ${found.length}.`, {}, kept))
            return
          }
          choose(i + 1, kept)
          choose(i + 1, [...kept, i])
        }
        choose(0, [])
        yield* out
        yield draw('end', `${both} of ${all} selections are the same backwards, but they only give ${melodies(found.length)}.`, {}, [])
        return found.length
      },
      code: {
        python: `
def count_melodies(bells):
    found = set()                                          #@ begin

    def choose(place, melody):
        if place == len(bells):
            if melody and melody == melody[::-1]:          #@ look
                found.add(melody)                          #@ add
            return
        choose(place + 1, melody)
        choose(place + 1, melody + bells[place])

    choose(0, '')                                          #@ begin
    return len(found) % 1000000007                         #@ end
`,
        js: `
function countMelodies(bells) {
  const found = new Set();                                 //@ begin
  function choose(place, melody) {
    if (place === bells.length) {
      if (melody !== '' && melody === [...melody].reverse().join('')) {   //@ look
        found.add(melody);                                 //@ add
      }
      return;
    }
    choose(place + 1, melody);
    choose(place + 1, melody + bells[place]);
  }
  choose(0, '');                                           //@ begin
  return found.size % 1000000007;                          //@ end
}
`,
        java: `
import java.util.HashSet;
import java.util.Set;

class Solution {
  static int countMelodies(String bells) {
    Set<String> found = new HashSet<>();                   //@ begin
    choose(bells, 0, "", found);                           //@ begin
    return found.size() % 1000000007;                      //@ end
  }

  static void choose(String bells, int place, String melody, Set<String> found) {
    if (place == bells.length()) {
      String back = new StringBuilder(melody).reverse().toString();
      if (!melody.isEmpty() && melody.equals(back)) {      //@ look
        found.add(melody);                                 //@ add
      }
      return;
    }
    choose(bells, place + 1, melody, found);
    choose(bells, place + 1, melody + bells.charAt(place), found);
  }
}
`,
        cpp: `
#include <set>
#include <string>
using namespace std;

void choose(const string& bells, size_t place, const string& melody, set<string>& found) {
  if (place == bells.size()) {
    string back(melody.rbegin(), melody.rend());
    if (!melody.empty() && melody == back) {               //@ look
      found.insert(melody);                                //@ add
    }
    return;
  }
  choose(bells, place + 1, melody, found);
  choose(bells, place + 1, melody + bells[place], found);
}

int countMelodies(const string& bells) {
  set<string> found;                                       //@ begin
  choose(bells, 0, "", found);                             //@ begin
  return found.size() % 1000000007;                        //@ end
}
`,
      },
    },
    {
      id: 'compare-the-ends',
      name: 'Compare the two ends of each stretch',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For 1,000 strokes there are 500,500 stretches, and each one needs at most three numbers that are known already.',
      idea: [
        'Fill a table for all stretches of the tune. If the two ends are **different** bells, no melody uses both. Add the numbers without the left end and without the right end, and take the stretch without both away, because it was counted twice.',
        'If both ends are the same bell x, every melody from the inside stays and also gets an x on both sides. That doubles the number. The melodies x and xx are new if no x stands inside. With one x inside only xx is new.',
        'With two or more x inside some of the doubled ones were there before: those that the outermost inner pair of x has built around its own middle. Their number is in the table, so take it away once.',
      ],
      right: 'With different ends a melody misses the left end or the right end, and the two groups share exactly what misses both. With equal ends a melody either lives in the inside already or needs both outer strokes, and then it is x, xx, or a melody of the inside in between. What appears in both groups begins and ends with x and fits into the inside. Its core lies between the first and the last x in there, so it is counted by the stretch between those two.',
      use: 'The usual way for palindromes: one table, and a look at both ends. It works for any number of bells, but the three cases must be right.',
      views: { bells: { type: 'row', label: 'the tune, both ends lit' }, count: { type: 'grid', label: 'melodies from stroke (down) to stroke (across)' } },
      *steps({ bells }) {
        const n = bells.length, count = tableOf(bells), seen = new Set(), known = (i, j) => i === j || seen.has(`${i} ${j}`)
        const draw = (at, say, vars, tone, cells) => ({ at, say, vars, bells: { cells: bells, tone }, count: triangle(count, n, known, cells) })
        yield draw('single', 'A stretch of one stroke has one melody. The strokes are counted from 0.', {}, {}, { good: upTo(n).map((i) => [i, i]) })
        for (let i = n - 2; i >= 0; i--) for (let j = i + 1; j < n; j++) {
          const inside = count[i + 1][j - 1], x = bells[i], inner = between(i + 1, j - 1).filter((k) => bells[k] === x), lo = inner[0], hi = inner.at(-1)
          seen.add(`${i} ${j}`)
          const core = inner.length > 1 ? count[lo + 1][hi - 1] : 0, ends = `${i} to ${j}`
          const [at, text, from] = x !== bells[j]
            ? ['differ', `${x} and ${bells[j]} differ. ${count[i + 1][j]} without ${x}, ${count[i][j - 1]} without ${bells[j]}${inside ? `, minus ${inside} in both` : ''}: ${count[i][j]}.`, [[i + 1, j], [i, j - 1]]]
            : !inner.length ? ['none', `${x} at both ends${inside ? `, none inside. 2 · ${inside} + 2 = ${count[i][j]}` : ` and nothing inside. Only ${x} and ${x}${x}, so 2`}.`, []]
              : inner.length === 1 ? ['one', `${x} at both ends and one inside. The single ${x} is there already, ${x}${x} is new: 2 · ${inside} + 1 = ${count[i][j]}.`, []]
                : ['more', `${x} at both ends and ${inner.length} inside. ${core ? `What lies between those was built around before: 2 · ${inside} − ${core} = ${count[i][j]}` : `Nothing lies between ${lo} and ${hi}, so nothing is taken away: 2 · ${inside} = ${count[i][j]}`}.`, core ? [[lo + 1, hi - 1]] : []]
          yield draw(at, `${ends}: ${text}`, { i, j }, { now: [i, j], pair: inner, kept: between(i + 1, j - 1).filter((k) => !inner.includes(k)) }, { now: [[i, j]], pair: from, ...(j - i > 1 ? { kept: [[i + 1, j - 1]] } : {}) })
        }
        yield draw('end', `The whole tune from 0 to ${n - 1} has ${melodies(count[0][n - 1])}.`, {}, {}, { good: [[0, n - 1]] })
        return count[0][n - 1]
      },
      code: {
        python: `
def count_melodies(bells):
    n = len(bells)
    after, before = [n] * n, [-1] * n
    last = {}
    for j in range(n):
        if bells[j] in last:
            before[j] = last[bells[j]]
            after[before[j]] = j
        last[bells[j]] = j
    count = [[0] * n for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        count[i][i] = 1                                    #@ single
        for j in range(i + 1, n):
            inside = count[i + 1][j - 1]
            if bells[i] != bells[j]:
                total = count[i + 1][j] + count[i][j - 1] - inside   #@ differ
            elif after[i] > before[j]:
                total = 2 * inside + 2                     #@ none
            elif after[i] == before[j]:
                total = 2 * inside + 1                     #@ one
            else:
                total = 2 * inside - count[after[i] + 1][before[j] - 1]   #@ more
            count[i][j] = total % 1000000007
    return count[0][n - 1]                                 #@ end
`,
        js: `
function countMelodies(bells) {
  const n = bells.length, M = 1000000007;
  const after = new Array(n).fill(n), before = new Array(n).fill(-1);
  for (let j = 0; j < n; j++) {
    before[j] = bells.lastIndexOf(bells[j], j - 1);
    if (j === 0) before[j] = -1;
    if (before[j] >= 0) after[before[j]] = j;
  }
  const count = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    count[i][i] = 1;                                       //@ single
    for (let j = i + 1; j < n; j++) {
      const inside = count[i + 1][j - 1];
      let total;
      if (bells[i] !== bells[j]) {
        total = count[i + 1][j] + count[i][j - 1] - inside;   //@ differ
      } else if (after[i] > before[j]) {
        total = 2 * inside + 2;                            //@ none
      } else if (after[i] === before[j]) {
        total = 2 * inside + 1;                            //@ one
      } else {
        total = 2 * inside - count[after[i] + 1][before[j] - 1];   //@ more
      }
      count[i][j] = (total + M) % M;
    }
  }
  return count[0][n - 1];                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int countMelodies(String bells) {
    int n = bells.length();
    long M = 1000000007;
    int[] after = new int[n], before = new int[n], last = new int[5];
    Arrays.fill(after, n);
    Arrays.fill(last, -1);
    for (int j = 0; j < n; j++) {
      int bell = bells.charAt(j) - 'a';
      before[j] = last[bell];
      if (before[j] >= 0) after[before[j]] = j;
      last[bell] = j;
    }
    long[][] count = new long[n + 1][n];
    for (int i = n - 1; i >= 0; i--) {
      count[i][i] = 1;                                     //@ single
      for (int j = i + 1; j < n; j++) {
        long inside = count[i + 1][j - 1], total;
        if (bells.charAt(i) != bells.charAt(j)) {
          total = count[i + 1][j] + count[i][j - 1] - inside;   //@ differ
        } else if (after[i] > before[j]) {
          total = 2 * inside + 2;                          //@ none
        } else if (after[i] == before[j]) {
          total = 2 * inside + 1;                          //@ one
        } else {
          total = 2 * inside - count[after[i] + 1][before[j] - 1];   //@ more
        }
        count[i][j] = (total + M) % M;
      }
    }
    return (int) count[0][n - 1];                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countMelodies(const string& bells) {
  int n = bells.size();
  const long long M = 1000000007;
  vector<int> after(n, n), before(n, -1), last(5, -1);
  for (int j = 0; j < n; j++) {
    int bell = bells[j] - 'a';
    before[j] = last[bell];
    if (before[j] >= 0) after[before[j]] = j;
    last[bell] = j;
  }
  vector<vector<long long>> count(n + 1, vector<long long>(n, 0));
  for (int i = n - 1; i >= 0; i--) {
    count[i][i] = 1;                                       //@ single
    for (int j = i + 1; j < n; j++) {
      long long inside = count[i + 1][j - 1], total;
      if (bells[i] != bells[j]) {
        total = count[i + 1][j] + count[i][j - 1] - inside;   //@ differ
      } else if (after[i] > before[j]) {
        total = 2 * inside + 2;                            //@ none
      } else if (after[i] == before[j]) {
        total = 2 * inside + 1;                            //@ one
      } else {
        total = 2 * inside - count[after[i] + 1][before[j] - 1];   //@ more
      }
      count[i][j] = (total + M) % M;
    }
  }
  return count[0][n - 1];                                  //@ end
}
`,
      },
    },
    {
      id: 'group-by-outer-bell',
      name: 'Group the melodies by their outer bell',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For 1,000 strokes there are 500,500 stretches. Each one changes the share of a single bell: one look into the table, one number out, one number in.',
      idea: [
        'Put all melodies of a stretch into groups by the bell x at their two ends. The groups have nothing in common, so their sizes can be added up. That alone ends the trouble with counting twice.',
        'For the group of x only the **first** and the **last** x of the stretch matter: between them lies everything that any other pair could enclose. So the group has one melody for each melody between these two, and also x and xx. With a single x it is just x.',
        'Now let the stretch grow to the right by one stroke. Only the group of the new bell changes, all other first and last strokes stay where they are. So take the old share of this bell out of the total and put the new one in.',
      ],
      right: 'A melody with three or more strokes is x, a core, and x again, and the core is a melody itself. If it can be made with some pair of x, then it can be made with the outermost pair too, because that leaves even more room for the core. Different cores give different melodies. So the group has exactly as many of them as the stretch between the outermost pair has melodies, and x and xx are the two without a core.',
      use: 'The better one to remember: no cases, and nothing is ever counted twice. The same grouping by the first and last letter counts other symmetric words as well.',
      views: { bells: { type: 'row', label: 'the tune' }, share: { type: 'grid', label: 'melodies by their outer bell, this stretch' }, count: { type: 'grid', label: 'melodies from stroke (down) to stroke (across)' } },
      *steps({ bells }) {
        const n = bells.length, count = tableOf(bells), names = [...new Set(bells)].sort(), seen = new Set(), known = (i, j) => seen.has(`${i} ${j}`)
        let share = {}
        const draw = (at, say, vars, row, lit, cells) => ({ at, say, vars, bells: { cells: bells, ...row }, share: { rows: [names.map((x) => share[x] ?? '')], top: names, tone: { now: lit ? [[0, names.indexOf(lit)]] : [] } }, count: triangle(count, n, known, cells) })
        yield draw('begin', 'The table has a place for every stretch, from a stroke to itself or to a later one. Strokes are counted from 0.', {}, { tone: {} }, undefined, {})
        for (let i = n - 1; i >= 0; i--) {
          share = {}
          for (let j = i; j < n; j++) {
            const x = bells[j], a = bells.indexOf(x, i), core = a < j ? count[a + 1][j - 1] : 0, now = a < j ? core + 2 : 1, old = share[x] ?? 0, before = j > i ? count[i][j - 1] : 0
            share = { ...share, [x]: now }
            seen.add(`${i} ${j}`)
            const sum = `${old ? `Total ${before} − ${old} + ${now}` : j > i ? `Total ${before} + 1` : 'Total'} ${j > i ? '= ' : ''}${count[i][j]}.`
            const say = a === j ? `${i} to ${j}: the first ${x} in this stretch. It can only ring alone. ${sum}` : core ? `${i} to ${j}: between the ${x} at ${a} and this one there ${core === 1 ? 'is' : 'are'} ${melodies(core)}. Each gets ${x} at both ends, plus ${x} and ${x}${x}: ${now}. ${sum}` : `${i} to ${j}: this ${x} and the one at ${a} have nothing between them. Only ${x} and ${x}${x}: 2. ${sum}`
            yield draw([...(j === i ? ['row'] : []), ...(a < j ? ['pair'] : []), 'swap'], say, { i, j }, { at: { i, j }, tone: { now: a < j ? [a, j] : [j], kept: between(a + 1, j - 1) } }, x, { now: [[i, j]], ...(core ? { kept: [[a + 1, j - 1]] } : {}) })
          }
        }
        yield draw('end', `The whole tune has ${melodies(count[0][n - 1])}: ${names.map((x) => `${share[x]} with ${x}`).join(', ')}.`, {}, { at: {}, tone: {} }, undefined, { good: [[0, n - 1]] })
        return count[0][n - 1]
      },
      code: {
        python: `
def count_melodies(bells):
    n = len(bells)
    count = [[0] * n for _ in range(n + 1)]                #@ begin
    first = {}
    for i in range(n - 1, -1, -1):
        first[bells[i]] = i                                #@ row
        share = {}
        total = 0
        for j in range(i, n):
            bell = bells[j]
            a = first[bell]
            now = 1
            if a < j:
                now = count[a + 1][j - 1] + 2              #@ pair
            total = (total - share.get(bell, 0) + now) % 1000000007   #@ swap
            share[bell] = now
            count[i][j] = total
    return count[0][n - 1]                                 #@ end
`,
        js: `
function countMelodies(bells) {
  const n = bells.length, M = 1000000007;
  const count = Array.from({ length: n + 1 }, () => new Array(n).fill(0));   //@ begin
  const first = {};
  for (let i = n - 1; i >= 0; i--) {
    first[bells[i]] = i;                                   //@ row
    const share = { a: 0, b: 0, c: 0, d: 0, e: 0 };
    let total = 0;
    for (let j = i; j < n; j++) {
      const bell = bells[j], a = first[bell];
      let now = 1;
      if (a < j) {
        now = count[a + 1][j - 1] + 2;                     //@ pair
      }
      total = (total - share[bell] + now + M) % M;         //@ swap
      share[bell] = now;
      count[i][j] = total;
    }
  }
  return count[0][n - 1];                                  //@ end
}
`,
        java: `
class Solution {
  static int countMelodies(String bells) {
    int n = bells.length();
    long M = 1000000007;
    long[][] count = new long[n + 1][n];                   //@ begin
    int[] first = new int[5];
    for (int i = n - 1; i >= 0; i--) {
      first[bells.charAt(i) - 'a'] = i;                    //@ row
      long[] share = new long[5];
      long total = 0;
      for (int j = i; j < n; j++) {
        int bell = bells.charAt(j) - 'a', a = first[bell];
        long now = 1;
        if (a < j) {
          now = count[a + 1][j - 1] + 2;                   //@ pair
        }
        total = (total - share[bell] + now + M) % M;       //@ swap
        share[bell] = now;
        count[i][j] = total;
      }
    }
    return (int) count[0][n - 1];                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

int countMelodies(const string& bells) {
  int n = bells.size();
  const long long M = 1000000007;
  vector<vector<long long>> count(n + 1, vector<long long>(n, 0));   //@ begin
  vector<int> first(5, 0);
  for (int i = n - 1; i >= 0; i--) {
    first[bells[i] - 'a'] = i;                             //@ row
    vector<long long> share(5, 0);
    long long total = 0;
    for (int j = i; j < n; j++) {
      int bell = bells[j] - 'a', a = first[bell];
      long long now = 1;
      if (a < j) {
        now = count[a + 1][j - 1] + 2;                     //@ pair
      }
      total = (total - share[bell] + now + M) % M;         //@ swap
      share[bell] = now;
      count[i][j] = total;
    }
  }
  return count[0][n - 1];                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts places and not melodies',
      js: `
function countMelodies(bells) {
  const n = bells.length, M = 1000000007;
  const count = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    count[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const both = count[i + 1][j] + count[i][j - 1];
      count[i][j] = (bells[i] === bells[j] ? both + 1 : both - count[i + 1][j - 1] + M) % M;
    }
  }
  return count[0][n - 1];
}
`,
    },
    { name: 'Keeps what was there before', js: wrongWith({ more: '2 * inside' }) },
    { name: 'Counts the single stroke again', js: wrongWith({ one: '2 * inside + 2' }) },
    { name: 'Forgets the double stroke', js: wrongWith({ none: '2 * inside + 1', one: '2 * inside' }) },
    { name: 'Can go below 0', js: wrongWith({ fix: 'total % M' }) },
    {
      name: 'Encloses with the nearest stroke',
      js: `
function countMelodies(bells) {
  const n = bells.length, M = 1000000007;
  const count = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const share = {}, near = {};
    let total = 0;
    for (let j = i; j < n; j++) {
      const bell = bells[j], a = near[bell];
      const now = a === undefined ? 1 : count[a + 1][j - 1] + 2;
      total = (total - (share[bell] ?? 0) + now + M) % M;
      share[bell] = now;
      near[bell] = j;
      count[i][j] = total;
    }
  }
  return count[0][n - 1];
}
`,
    },
    {
      name: 'Only strokes side by side',
      js: `
function countMelodies(bells) {
  const found = new Set(), n = bells.length;
  for (let middle = 0; middle < 2 * n; middle++) {
    let i = middle >> 1, j = (middle + 1) >> 1;
    while (i >= 0 && j < n && bells[i] === bells[j] && j - i < 60) {
      found.add(bells.slice(i, j + 1));
      i--;
      j++;
    }
  }
  return found.size % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the same melody at every place', text: 'The plain rule for palindromes adds one for every pair of equal ends. It counts selections of strokes, so a melody that can be made in five ways counts five times.', wrong: 'Counts places and not melodies', shows: { bells: 'dcdd' } },
    { title: 'Forgetting to take the inner pair away', text: 'If the bell of the ends also stands twice or more in between, the inner pair has made some melodies already. Doubling makes them a second time. Take away what lies between the first and the last one inside.', wrong: 'Keeps what was there before', shows: { bells: 'eebee' } },
    { title: 'Taking the nearest partner', text: 'The new stroke could go together with the last stroke of the same bell before it. But then everything further out is lost. Only the first one of the stretch leaves room for all cores.', wrong: 'Encloses with the nearest stroke', shows: { bells: 'cdcec' } },
    { title: 'Missing the two shortest ones', text: 'The ends alone make two melodies without any core, x and xx. They are easy to lose, because all others come from the table. One x in between already brings the single stroke, but not the double one.', wrong: 'Forgets the double stroke', shows: { bells: 'dad' } },
    { title: 'A number below 0', text: 'After taking remainders a difference can be negative, although the true numbers never are. In JavaScript, Java and C++ add 1,000,000,007 before the next remainder.' },
    { title: 'Filling the rows from top to bottom', text: 'The stretch from i to j needs stretches that begin further right. So the rows are filled from the last one up to the first. The other way round the table still has zeros where the numbers should be.' },
  ],
  questions: [
    { q: 'How would I count selections and not different melodies?', a: 'That is the easier question. For a stretch add the numbers without the left and without the right end. If the ends are equal, add 1, else take away the stretch without both. For ccc this gives 7 and not 3.' },
    { q: 'Does the number of bells matter?', a: 'Not for the time. In the last way each new stroke changes one group only, whether there are five bells or all letters of the alphabet. Only the small list with the shares gets longer.' },
    { q: 'How can I get the melodies themselves?', a: 'For a short tune, yes: make them group by group, with the first and last stroke of each bell outside and all melodies of the stretch between them inside. But a tune of 1,000 strokes can have more of them than there are atoms in the universe.' },
    { q: 'Can the table be made smaller?', a: 'Not as with other palindromes, where two rows are enough. Here a stretch looks at the one between two strokes far inside, and that can be in any row. But it always lies to the right of the diagonal, so half of the table is never used.' },
  ],
  related: ['longest-palindrome-by-crossing-out', 'how-often-is-a-word-hidden', 'count-palindromes-inside-a-text'],
}

// A whole solution that compares the two ends, with one mistake in it
function wrongWith({ none = '2 * inside + 2', one = '2 * inside + 1', more = '2 * inside - count[lo + 1][hi - 1]', fix = '(total + M) % M' }) {
  return `
function countMelodies(bells) {
  const n = bells.length, M = 1000000007, after = new Array(n).fill(n), before = new Array(n).fill(-1), last = {};
  for (let j = 0; j < n; j++) {
    if (last[bells[j]] !== undefined) {
      before[j] = last[bells[j]];
      after[before[j]] = j;
    }
    last[bells[j]] = j;
  }
  const count = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    count[i][i] = 1;
    for (let j = i + 1; j < n; j++) {
      const inside = count[i + 1][j - 1], lo = after[i], hi = before[j];
      let total;
      if (bells[i] !== bells[j]) total = count[i + 1][j] + count[i][j - 1] - inside;
      else if (lo > hi) total = ${none};
      else if (lo === hi) total = ${one};
      else total = ${more};
      count[i][j] = ${fix};
    }
  }
  return count[0][n - 1];
}
`
}
