const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)

// The places where a piece of 2 · half letters begins that is the same thing twice
const doubled = (dance, half) => range(0, dance.length - 2 * half + 1).filter((s) => dance.slice(s, s + half) === dance.slice(s + half, s + 2 * half))
// The stretches of columns in which a letter agrees with the one `half` places further on: [first column, number of columns]
function agreeing(dance, half) {
  const out = []
  for (let i = 0; i + half < dance.length; i++) {
    if (dance[i] !== dance[i + half]) continue
    if (i && dance[i - 1] === dance[i - 1 + half]) out.at(-1)[1]++
    else out.push([i, 1])
  }
  return out
}
// The dance once more, moved `half` letters to the left, so that equal columns show a repeat
const moved = (dance, half) => range(0, dance.length).map((i) => dance[i + half] ?? '')
const counted = (n, dance, upTo) => {
  const begins = Array(n + 1).fill(0), ends = Array(n + 1).fill(0)
  for (let half = 1; half <= upTo; half++) for (const s of doubled(dance, half)) { begins[s]++; ends[s + 2 * half]++ }
  return { begins, ends }
}
const allEqual = (n) => range(0, n + 1).reduce((sum, seam) => sum + Math.floor(seam / 2) * Math.floor((n - seam) / 2), 0)
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }

// The walk of the last approach over the seams, said in the same way in both
function* seams(dance, begins, ends, views) {
  const n = dance.length
  let sum = 0
  for (let seam = 0; seam <= n; seam++) {
    if (!begins[seam] || !ends[seam]) continue
    sum += begins[seam] * ends[seam]
    yield { at: 'sum', say: `Between letter ${seam - 1} and letter ${seam}: ${ends[seam]} ${ends[seam] === 1 ? 'ends' : 'end'} in front of it and ${begins[seam]} ${begins[seam] === 1 ? 'begins' : 'begin'} behind it, ${ends[seam]} · ${begins[seam]} = ${ends[seam] * begins[seam]}.`, vars: { total: sum }, ...views(seam) }
  }
  return sum
}

const QUADRATIC = ({ begin = '', add = 'begins[i - half + 1]++; ends[i + half + 1]++;', sum = 'total += begins[seam] * ends[seam];', last = 'total' }) => `
function countForms(dance) {
  const n = dance.length, begins = Array(n + 2).fill(0), ends = Array(n + 2).fill(0);
  ${begin}
  for (let half = 1; 2 * half <= n; half++) {
    let run = 0;
    for (let i = 0; i + half < n; i++) {
      run = dance[i] === dance[i + half] ? run + 1 : 0;
      if (run >= half) { ${add} }
    }
  }
  let total = 0;
  for (let seam = 0; seam <= n; seam++) { ${sum} }
  return ${last};
}
`
const TRY_ALL = ({ before = '', test = 'true', add = 'total++;', last = 'total' }) => `
function countForms(dance) {
  const n = dance.length, twice = (at, size) => dance.slice(at, at + size) === dance.slice(at + size, at + 2 * size);
  let total = 0;
  ${before}
  for (let start = 0; start < n; start++) {
    for (let a = 1; start + 2 * a < n; a++) {
      if (!twice(start, a)) continue;
      const middle = start + 2 * a;
      for (let b = 1; middle + 2 * b <= n; b++) {
        if (twice(middle, b) && ${test}) { ${add} }
      }
    }
  }
  return ${last};
}
`

export default {
  rank: 6021,
  title: 'Pieces of the form A A B B',
  known: ['tandem repeats', 'harmonic sum'],
  also: ['count AABB substrings', 'count ways to split a substring into two squares', 'squares in a string', 'excellent split'],
  level: 'very hard',
  sections: ['strings', 'arrays'],
  parts: { 'advanced-strings': 'rolling-hash', strings: 'borders-and-periods', arrays: 'all-stretches' },
  tags: ['string matching', 'rolling hash', 'difference array', 'binary search'],
  topics: [],
  about: 'Many folk dances repeat a first figure and then a second one. In how many ways can such a dance be cut out of a long evening?',

  task: [
    'Many folk dances have the form A A B B: a first figure is danced twice in a row, and right after it a second figure, also twice. A whole evening was written down as the text `dance`, one small letter for each step.',
    'Count the ways to cut a run of neighbouring steps out of it and to read this run as A, A, B, B. Each figure has at least one step, and A and B may be the same. The same run at another place counts again, and so does the same run with other lengths for A and B.',
  ],
  call: {
    name: 'countForms',
    takes: { dance: { type: 'string', label: 'Steps of the evening', least: 1, upTo: 50000, most: 8, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'long',
  },
  examples: [
    { in: { dance: 'sssstctc' }, out: 3, why: 'The second figure “tc” is danced twice at the end. Before it stands “s” twice or “ss” twice. And the four s alone are “s” twice and “s” twice.' },
    { in: { dance: 'eeeeeee' }, out: 8, why: 'Four steps can be cut out at four places, with A and B of one step. Six steps can be cut out at two places, and each time in two ways: A = “e”, B = “ee”, or the other way round.' },
    { in: { dance: 'hophop' }, out: 0, why: 'There is one figure danced twice, but nothing is repeated behind it or in front of it.' },
  ],
  limits: [
    { is: '1 to 50,000 steps', so: 'A start and two lengths can be chosen in trillions of ways. And an evening of equal steps alone gives an answer of 5 trillion, far more than 32 bits hold.' },
  ],
  hints: [
    'Look at the seam between the second A and the first B. What must stand to its left, and what to its right? The two have nothing to do with each other.',
    'So it is enough to know for every seam how many doubled pieces end there and how many begin there. Write the evening below itself, moved by half a doubled piece. What does a doubled piece look like now?',
    'Equal letters below each other over at least `half` columns in a row make one doubled piece or several side by side. Such a stretch always covers a post, if posts stand every `half` letters. How many posts are there for all halves together?',
  ],
  asks: {
    views: { dance: { type: 'row', label: 'steps of the evening', index: false } },
    *steps({ dance }) {
      const cut = (say, start, a, b) => ({ say, dance: { cells: dance, span: { A: [start, start + a - 1, 'good'], 'A ': [start + a, start + 2 * a - 1, 'good'], B: [start + 2 * a, start + 2 * a + b - 1, 'pair'], 'B ': [start + 2 * a + b, start + 2 * a + 2 * b - 1, 'pair'] } } })
      yield { say: 'An evening with eight steps: s four times, then t, c, t, c.', dance: { cells: dance } }
      yield cut('One way: A is “s” and B is “tc”. Both are danced twice, one right after the other.', 2, 1, 2)
      yield cut('A can be longer as well: “ss” twice, then “tc” twice.', 0, 2, 2)
      yield cut('A and B may be the same. Four times s is “s” twice and “s” twice.', 0, 1, 1)
      yield { say: '“tctc” alone has no second figure, so it does not count. Return 3.', dance: { cells: dance, span: { A: [0, -1], 'A ': [0, -1], B: [0, -1], 'B ': [0, -1] }, tone: { bad: [4, 5, 6, 7] } } }
    },
  },
  hidden: [
    { name: 'One step', in: { dance: 'p' }, breaks: 'Code that takes at least four steps for granted. Nothing can be cut out here.' },
    { name: 'The shortest dance', in: { dance: 'ttss' }, breaks: 'Looking for B at the last letter of the second A and not behind it.', catches: ['Lets B begin on the last step of A'] },
    { name: 'The same figure six times', in: { dance: 'bobobobobobo' }, breaks: 'Counting each run only once, or asking for two different figures. All twelve steps are “bo” and “bobo” or the other way round, and “bo” with “bo” counts too.', catches: ['Counts each run only once', 'Wants A and B to be different', 'Counts a stretch again at each post'] },
    { name: 'Figures of different length', in: { dance: 'xxpqrpqr' }, breaks: 'Looking only for figures of equal length. A has one step and B has three.', catches: ['Wants A and B to be equally long'] },

    { name: 'Two lengths on each side', in: { dance: 'aaaabbbb' }, breaks: 'Stopping at the shortest repeat. On both sides of the middle one or two steps can be the figure.', catches: ['Takes only the shortest repeat on each side'] },
    { name: 'The same dance again', in: { dance: 'rrttxrrtt' }, breaks: 'Putting what was found into a set. “rrtt” stands at two places, and both count.', catches: ['Counts equal dances only once'] },

    { name: '60 steps of two kinds', size: 60, make: (r, n) => ({ dance: r.word(n, 'ab') }), breaks: 'Every rule that leaves out some of the ways. Nearly all seams have a repeat on both sides.', catches: ['Takes only the shortest repeat on each side', 'Wants A and B to be equally long', 'Counts a stretch again at each post'] },
    { name: '5,000 equal steps', size: 5000, make: (r, n) => ({ dance: 'a'.repeat(n) }), want: ({ dance }) => allEqual(dance.length), breaks: 'Adding up in 32 bits. There are more than 5 billion ways here.', catches: ['Adds up in 32 bits', 'try-every-cut'] },
    { name: '6,000 steps, two in turn', size: 6000, make: (r, n) => ({ dance: 'ts'.repeat(n).slice(0, n) }), breaks: 'Adding up in 32 bits. Only figures with an even number of steps are repeated, and still there are more than 2 billion ways.', catches: ['Adds up in 32 bits', 'try-every-cut'] },
    { name: '6,000 steps, one of them different', size: 6000, make: (r, n) => ({ dance: `${'e'.repeat(n >> 1)}o${'e'.repeat(Math.max(0, n - (n >> 1) - 1))}` }), breaks: 'Stretches that run on over the one different step. On both sides of it there are more than a billion ways.', catches: ['Adds up in 32 bits', 'try-every-cut'] },
    { name: 'Largest size, equal steps', size: 50000, make: (r, n) => ({ dance: 'a'.repeat(n) }), want: ({ dance }) => allEqual(dance.length), breaks: 'Comparing step by step. Every repeat of every length fits, and for each one all of it has to be read.', catches: ['try-every-cut', 'one-walk-for-every-half: python'], near: ['one-walk-for-every-half: js, java, cpp'] },
    { name: 'Largest size, two steps by chance', size: 50000, make: (r, n) => ({ dance: r.word(n, 'ab') }), breaks: 'Walking over the whole evening for each of the 25,000 halves: about a billion comparisons.', catches: ['try-every-cut', 'one-walk-for-every-half: python, js, cpp'], near: ['one-walk-for-every-half: java'] },
    { name: 'Largest size, longer and longer runs', size: 50000, make: (r, n) => { let dance = ''; for (let k = 1; dance.length < n; k++) dance += `${'a'.repeat(k)}b`; return { dance: dance.slice(0, n) } }, breaks: 'Spreading step by step from each post. The runs of equal steps have up to 315 letters, and each has posts of many halves.', catches: ['try-every-cut', 'one-walk-for-every-half: python'], near: ['one-walk-for-every-half: js, java, cpp'] },
    { name: 'Largest size, repeats at many distances', size: 50000, make: (r, n) => ({ dance: fibonacci(n) }), breaks: 'Trying all lengths for A and B. This evening repeats itself after 1, 2, 3, 5, 8, 13 steps and so on.', catches: ['try-every-cut', 'one-walk-for-every-half: python'], near: ['one-walk-for-every-half: js, java, cpp'] },
    { name: 'Largest size, one figure of 3,000 steps', size: 50000, make: (r, n) => { const figure = r.word(Math.min(3000, Math.max(1, n >> 2)), 'ab'); return { dance: figure.repeat(Math.ceil(n / figure.length)).slice(0, n) } }, breaks: 'Comparing whole figures step by step. Repeats of 3,000 steps begin at almost every place.', catches: ['try-every-cut', 'one-walk-for-every-half: python, js'], near: ['one-walk-for-every-half: java, cpp'] },
  ],
  random(r, n = r.int(1, 8)) {
    if (n > 8) return { dance: r.word(n, 'ab') }
    return { dance: r.chance(0.4) ? r.word(r.int(1, 3), 'abc').repeat(n).slice(0, n) : r.word(n, r.pick(['ab', 'aab', 'abc'])) }
  },
  // Twice the size: with fewer letters the small terms of n⁴ / 192 still hide the power
  worst: (n) => ({ dance: 'a'.repeat(2 * n) }),

  approaches: [
    {
      id: 'try-every-cut',
      name: 'Try every start and both lengths',
      time: 'O(n⁴)', space: 'O(1)',
      cost: 'A start and the lengths of A and B can be chosen in about n³ / 24 ways, and each repeat is compared step by step. Already 5,000 equal steps would take years.',
      idea: [
        'Choose where the dance begins and how long A is. If the next steps repeat A, choose how long B is, and look whether it is repeated as well.',
        'Every time both are repeated, count one.',
      ],
      right: 'A way to read a run is given by its start and the two lengths, and each such choice is tried exactly once. Both repeats are compared in full, so what is counted has the form A A B B.',
      use: 'For evenings of up to about a hundred steps, and to check a quicker way.',
      views: { dance: { type: 'row', label: 'dance' }, found: { type: 'items', label: 'ways found, A and B' } },
      *steps({ dance }) {
        const n = dance.length, found = []
        yield { at: 'begin', say: n < 4 ? `A dance of the form A A B B needs at least 4 steps, and there ${n === 1 ? 'is 1' : `are ${n}`}.` : 'Every start is tried, and for each start every length of A and of B.', vars: { total: 0 }, dance: { cells: dance }, found: { cells: [] } }
        for (let start = 0; start + 3 < n; start++) {
          const as = range(1, n).filter((a) => start + 2 * a < n && doubled(dance, a).includes(start)), fresh = []
          for (const a of as) for (const b of range(1, n)) if (doubled(dance, b).includes(start + 2 * a)) fresh.push([dance.slice(start, start + a), dance.slice(start + 2 * a, start + 2 * a + b)])
          const before = found.length
          found.push(...fresh.map((x) => x.join(' ')))
          const say = !as.length ? `Start ${start}: nothing is repeated from here on.`
            : !fresh.length ? `Start ${start}: ${list(as.map((a) => quote(dance.slice(start, start + a))))} ${as.length === 1 ? 'is' : 'are'} repeated, but nothing is repeated right behind.`
              : `Start ${start}: ${fresh.length > 3 ? ways(fresh.length) : list(fresh.map(([a, b]) => `${quote(a)} with ${quote(b)}`))}.`
          yield { at: ['first', ...(as.length ? ['second'] : []), ...(fresh.length ? ['count'] : [])], say, vars: { start, total: found.length }, dance: { cells: dance, tone: { now: [start], ...(fresh.length ? { good: range(start + 1, Math.max(...fresh.map(([a, b]) => start + 2 * a.length + 2 * b.length))) } : {}) } }, found: { cells: [...found], tone: { now: range(before, found.length) } } }
        }
        yield { at: 'end', say: `All starts are tried: ${ways(found.length)}.`, vars: { total: found.length }, dance: { cells: dance, tone: {} }, found: { cells: [...found], tone: { good: range(0, found.length) } } }
        return found.length
      },
      code: {
        python: `
def count_forms(dance):
    n, total = len(dance), 0                              #@ begin

    def twice(at, size):
        for k in range(at, at + size):
            if dance[k] != dance[k + size]:
                return False
        return True

    for start in range(n - 3):
        for a in range(1, (n - start) // 2):              #@ first
            if not twice(start, a):                       #@ first
                continue
            middle = start + 2 * a                        #@ second
            for b in range(1, (n - middle) // 2 + 1):     #@ second
                if twice(middle, b):                      #@ second
                    total += 1                            #@ count
    return total                                          #@ end
`,
        js: `
function countForms(dance) {
  const n = dance.length;
  let total = 0;                                          //@ begin
  const twice = (at, size) => {
    for (let k = at; k < at + size; k++) {
      if (dance[k] !== dance[k + size]) return false;
    }
    return true;
  };
  for (let start = 0; start + 3 < n; start++) {
    for (let a = 1; start + 2 * a < n; a++) {             //@ first
      if (!twice(start, a)) continue;                     //@ first
      const middle = start + 2 * a;                       //@ second
      for (let b = 1; middle + 2 * b <= n; b++) {         //@ second
        if (twice(middle, b)) total++;                    //@ second count
      }
    }
  }
  return total;                                           //@ end
}
`,
        java: `
class Solution {
  static boolean twice(String dance, int at, int size) {
    for (int k = at; k < at + size; k++) {
      if (dance.charAt(k) != dance.charAt(k + size)) return false;
    }
    return true;
  }

  static long countForms(String dance) {
    int n = dance.length();
    long total = 0;                                       //@ begin
    for (int start = 0; start + 3 < n; start++) {
      for (int a = 1; start + 2 * a < n; a++) {           //@ first
        if (!twice(dance, start, a)) continue;            //@ first
        int middle = start + 2 * a;                       //@ second
        for (int b = 1; middle + 2 * b <= n; b++) {       //@ second
          if (twice(dance, middle, b)) total++;           //@ second count
        }
      }
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
using namespace std;

long long countForms(const string& dance) {
  const int n = dance.size();
  long long total = 0;                                    //@ begin
  auto twice = [&](int at, int size) {
    for (int k = at; k < at + size; k++) {
      if (dance[k] != dance[k + size]) return false;
    }
    return true;
  };
  for (int start = 0; start + 3 < n; start++) {
    for (int a = 1; start + 2 * a < n; a++) {             //@ first
      if (!twice(start, a)) continue;                     //@ first
      const int middle = start + 2 * a;                   //@ second
      for (int b = 1; middle + 2 * b <= n; b++) {         //@ second
        if (twice(middle, b)) total++;                    //@ second count
      }
    }
  }
  return total;                                           //@ end
}
`,
      },
    },
    {
      id: 'one-walk-for-every-half',
      name: 'Count at the seams, one walk for every half',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each half from 1 to n / 2 there is one walk over at most n columns. With 50,000 steps that is a little under a billion columns. The seams at the end cost one step each.',
      idea: [
        'Cut a dance at the seam between the second A and the first B. To the left ends a doubled piece, to the right begins one, and any two of them go together. So count for every seam how many doubled pieces end there and how many begin there, and multiply.',
        'To find the doubled pieces of 2 · half steps, write the dance below itself, moved by `half` steps. The piece that begins at a column is doubled if this column and the next ones, `half` of them in all, have equal letters.',
        'So walk along and count how many equal columns stand in a row. As soon as there are `half` of them, each further equal column ends one more doubled piece.',
      ],
      right: 'Where the seam lies, A A fills the steps in front of it and B B the steps behind it, and neither limits the other. So all ways with this seam are the pairs, and every way has exactly one seam. A doubled piece with a given half is the same as `half` equal columns in a row, and the walk meets each such group once, at its last column.',
      use: 'For some thousand steps, or in a compiled language for a few ten thousand. It needs no fingerprints, so it is surely right.',
      views: { dance: { type: 'row', label: 'dance' }, below: { type: 'row', label: 'the same, moved by half', index: false }, ends: { type: 'row', label: 'doubled pieces that end in front of it', index: false }, begins: { type: 'row', label: 'doubled pieces that begin here', index: false } },
      *steps({ dance }) {
        const n = dance.length
        const table = (upTo, tone = []) => { const { begins, ends } = counted(n, dance, upTo); return { ends: { cells: ends.slice(0, n), tone: { now: tone.filter((i) => i < n && ends[i]) } }, begins: { cells: begins.slice(0, n), tone: { now: tone.filter((i) => i < n && begins[i]) } } } }
        yield { at: 'begin', say: 'Two counters for every place: how many doubled pieces end in front of it, and how many begin with it.', vars: {}, dance: { cells: dance }, below: { cells: dance }, ...table(0) }
        for (let half = 1; 2 * half <= n; half++) {
          const runs = agreeing(dance, half), good = runs.filter(([, size]) => size >= half), starts = doubled(dance, half), columns = (some) => some.flatMap(([from, size]) => range(from, from + size))
          const tone = { good: columns(good), pair: columns(runs.filter(([, size]) => size < half)) }, { begins, ends } = counted(n, dance, half)
          const say = good.length ? `Moved by ${half}: ${good.length === 1 ? (good[0][1] === 1 ? 'one column is equal' : `${good[0][1]} columns in a row are equal`) : `${good.length} groups of equal columns are long enough`}. Doubled pieces of ${2 * half} steps begin at ${starts.length > 4 ? `${starts.length} places` : list(starts)}.`
            : runs.length ? `Moved by ${half}: never ${half} equal columns in a row, so nothing is doubled.` : `Moved by ${half}: no column is equal.`
          yield { at: ['walk', ...(good.length ? ['mark'] : [])], say, vars: { half }, dance: { cells: dance, tone }, below: { cells: moved(dance, half), tone }, ends: { cells: ends.slice(0, n), tone: { now: starts.map((s) => s + 2 * half).filter((i) => i < n) } }, begins: { cells: begins.slice(0, n), tone: { now: starts } } }
        }
        const { begins, ends } = counted(n, dance, n >> 1)
        const views = (seam) => ({ dance: { cells: dance, tone: { kept: range(0, seam) } }, below: { cells: Array(n).fill(''), tone: {} }, ends: { cells: ends.slice(0, n), tone: { good: [seam] } }, begins: { cells: begins.slice(0, n), tone: { good: [seam] } } })
        const total = yield* seams(dance, begins, ends, views)
        yield { at: 'end', say: total ? `All seams together: ${total}.` : 'No seam has a doubled piece on both sides: 0.', vars: { total }, dance: { cells: dance, tone: {} }, below: { cells: Array(n).fill(''), tone: {} }, ends: { cells: ends.slice(0, n), tone: {} }, begins: { cells: begins.slice(0, n), tone: {} } }
        return total
      },
      code: {
        python: `
def count_forms(dance):
    n = len(dance)
    begins, ends = [0] * (n + 1), [0] * (n + 1)           #@ begin
    for half in range(1, n // 2 + 1):
        run = 0                                           #@ walk
        for i in range(n - half):                         #@ walk
            run = run + 1 if dance[i] == dance[i + half] else 0  #@ walk
            if run >= half:                               #@ walk
                begins[i - half + 1] += 1                 #@ mark
                ends[i + half + 1] += 1                   #@ mark
    total = 0
    for seam in range(n + 1):                             #@ sum
        total += ends[seam] * begins[seam]                #@ sum
    return total                                          #@ end
`,
        js: `
function countForms(dance) {
  const n = dance.length;
  const begins = Array(n + 1).fill(0), ends = Array(n + 1).fill(0);  //@ begin
  for (let half = 1; 2 * half <= n; half++) {
    let run = 0;                                          //@ walk
    for (let i = 0; i + half < n; i++) {                  //@ walk
      run = dance[i] === dance[i + half] ? run + 1 : 0;   //@ walk
      if (run >= half) {                                  //@ walk
        begins[i - half + 1]++;                           //@ mark
        ends[i + half + 1]++;                             //@ mark
      }
    }
  }
  let total = 0;
  for (let seam = 0; seam <= n; seam++) {                 //@ sum
    total += ends[seam] * begins[seam];                   //@ sum
  }
  return total;                                           //@ end
}
`,
        java: `
class Solution {
  static long countForms(String dance) {
    int n = dance.length();
    long[] begins = new long[n + 1], ends = new long[n + 1];  //@ begin
    for (int half = 1; 2 * half <= n; half++) {
      int run = 0;                                        //@ walk
      for (int i = 0; i + half < n; i++) {                //@ walk
        run = dance.charAt(i) == dance.charAt(i + half) ? run + 1 : 0;  //@ walk
        if (run >= half) {                                //@ walk
          begins[i - half + 1]++;                         //@ mark
          ends[i + half + 1]++;                           //@ mark
        }
      }
    }
    long total = 0;
    for (int seam = 0; seam <= n; seam++) {               //@ sum
      total += ends[seam] * begins[seam];                 //@ sum
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long countForms(const string& dance) {
  const int n = dance.size();
  vector<long long> begins(n + 1), ends(n + 1);           //@ begin
  for (int half = 1; 2 * half <= n; half++) {
    int run = 0;                                          //@ walk
    for (int i = 0; i + half < n; i++) {                  //@ walk
      run = dance[i] == dance[i + half] ? run + 1 : 0;    //@ walk
      if (run >= half) {                                  //@ walk
        begins[i - half + 1]++;                           //@ mark
        ends[i + half + 1]++;                             //@ mark
      }
    }
  }
  long long total = 0;
  for (int seam = 0; seam <= n; seam++) {                 //@ sum
    total += ends[seam] * begins[seam];                   //@ sum
  }
  return total;                                           //@ end
}
`,
      },
    },
    {
      id: 'posts-every-half',
      name: 'Posts at equal distances, and ranges between them',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'For a half there are at most n / half posts. Over all halves that is n · (1 + 1/2 + 1/3 + …), about 540,000 for 50,000 steps. Few of them need a search, and a search takes up to about 30 comparisons of two numbers.',
      idea: [
        'Count the columns from 0. A group of at least `half` equal columns always covers a column whose number is a multiple of `half`. Put posts there. Only at the posts there is something to look for, and for all halves together there are few of them.',
        'At a post, ask how far equal columns reach to the right and to the left. Two fingerprints say at once whether two pieces of any length are equal. So go on by a jump as long as it fits, double the jump, and halve it when it does not.',
        'If both reaches together have at least `half` columns, doubled pieces begin at every column from the left end on, until only `half` columns are left. That is a range of starts and a range of ends. Write only +1 at the front of a range and −1 behind it, and add up along the row at the end.',
        'Then go on with the first post behind the column where the group broke off, so that no group is counted twice.',
      ],
      right: 'Among `half` neighbouring columns one has a number that divides by `half`, so no group that is long enough lies between two posts. From the first post inside it the two reaches find the whole group, and the next post that is looked at lies behind it. So each doubled piece is counted once. The seams are right for the same reason as before. Only the fingerprints leave a doubt: two equal ones are nearly a proof that the pieces are equal, not quite. With two remainders near a billion a mistake is less likely than one in a billion here.',
      use: 'When all doubled pieces of a long text have to be counted or marked. The posts are also the heart of finding the runs of a text.',
      views: { dance: { type: 'row', label: 'dance' }, below: { type: 'row', label: 'the same, moved by half', index: false }, ends: { type: 'row', label: 'doubled pieces that end in front of it', index: false }, begins: { type: 'row', label: 'doubled pieces that begin here', index: false } },
      *steps({ dance }) {
        const n = dance.length, begins = Array(n + 1).fill(0), ends = Array(n + 1).fill(0)
        const counts = (starts = [], half = 0) => ({ ends: { cells: ends.slice(0, n), tone: { now: starts.map((s) => s + 2 * half).filter((i) => i < n) } }, begins: { cells: begins.slice(0, n), tone: { now: starts } } })
        yield { at: 'begin', say: 'With the fingerprints of all beginnings, any two pieces can be compared in one step.', vars: {}, dance: { cells: dance }, below: { cells: dance }, ...counts() }
        for (let half = 1; 2 * half <= n; half++) {
          const need = (half + 1) >> 1, same = (i) => i >= 0 && i + half < n && dance[i] === dance[i + half]
          let post = 0
          const passed = []
          while (post + half < n) {
            let right = 0, left = 0
            while (same(post + right)) right++
            while (same(post - left - 1)) left++
            const fits = right >= need || (right && left >= need)
            if (fits) {
              if (passed.length) yield { at: 'post', say: `Half ${half}: at the ${passed.length === 1 ? `post ${passed[0]}` : `posts ${list(passed)}`} no half of a figure agrees. Go on.`, vars: { half }, dance: { cells: dance, tone: { bad: passed } }, below: { cells: moved(dance, half), tone: { bad: passed } }, ...counts() }
              const from = post - left, size = left + right, enough = size >= half, starts = enough ? range(from, from + size - half + 1) : []
              for (const s of starts) { begins[s]++; ends[s + 2 * half]++ }
              const columns = range(from, from + size).filter((i) => i !== post)
              yield { at: ['post', 'spread', ...(enough ? ['mark'] : [])], say: `Half ${half}, post ${post}: ${right} equal ${right === 1 ? 'column' : 'columns'} from here on, ${left} in front. ${enough ? starts.length === 1 ? `A doubled piece begins at ${starts[0]}.` : `Doubled pieces begin at ${starts[0]} to ${starts.at(-1)}, all marked at once.` : `Together fewer than ${half}.`}`, vars: { half, post }, dance: { cells: dance, tone: { now: [post], [enough ? 'good' : 'pair']: columns } }, below: { cells: moved(dance, half), tone: { now: [post], [enough ? 'good' : 'pair']: columns } }, ...counts(starts, half) }
              passed.length = 0
              post += right
            } else passed.push(post)
            post = (Math.floor(post / half) + 1) * half
          }
          if (passed.length) yield { at: 'post', say: `Half ${half}: at ${passed.length === 1 ? `post ${passed[0]}` : `the posts ${list(passed)}`} no half of a figure agrees.`, vars: { half }, dance: { cells: dance, tone: { bad: passed } }, below: { cells: moved(dance, half), tone: { bad: passed } }, ...counts() }
        }
        const views = (seam) => ({ dance: { cells: dance, tone: { kept: range(0, seam) } }, below: { cells: Array(n).fill(''), tone: {} }, ends: { cells: ends.slice(0, n), tone: { good: [seam] } }, begins: { cells: begins.slice(0, n), tone: { good: [seam] } } })
        const total = yield* seams(dance, begins, ends, views)
        yield { at: 'end', say: total ? `Nothing is left to do: ${ways(total)}.` : 'At no seam one doubled piece ends and another begins: 0.', vars: { total }, dance: { cells: dance, tone: {} }, below: { cells: Array(n).fill(''), tone: {} }, ...counts() }
        return total
      },
      code: {
        python: `
def count_forms(dance):
    n, jump = len(dance), 1
    P, Q = 1_000_000_007, 998_244_353

    def prepare(prime, base):                             #@ begin
        prints, powers = [0], [1]                         #@ begin
        for letter in dance:                              #@ begin
            prints.append((prints[-1] * base + ord(letter)) % prime)  #@ begin
            powers.append(powers[-1] * base % prime)      #@ begin
        return prints, powers                             #@ begin

    (a, a_power), (b, b_power) = prepare(P, 911382323), prepare(Q, 972663749)  #@ begin

    def equal(i, j, size):
        return ((a[i + size] - a[j + size] - (a[i] - a[j]) * a_power[size]) % P == 0
                and (b[i + size] - b[j + size] - (b[i] - b[j]) * b_power[size]) % Q == 0)

    def reach(i, j, most, back):
        size, step, grow = 0, jump, True
        while step > 0:
            shift = -size - step if back else size
            if size + step <= most and equal(i + shift, j + shift, step):
                size += step
            else:
                grow = False
            step = step * 2 if grow else step // 2
        return size

    begins, ends = [0] * (n + 2), [0] * (n + 2)           #@ begin
    for half in range(1, n // 2 + 1):
        need, post = (half + 1) // 2, 0                   #@ post
        if 2 * jump <= need:
            jump *= 2
        while post + half < n:                            #@ post
            other = post + half                           #@ post
            if dance[post] == dance[other] and (          #@ post
                    other + need <= n and equal(post, other, need)
                    or post >= need and equal(post - need, other - need, need)):
                right = reach(post, other, n - other, False)  #@ spread
                left = reach(post, other, post, True)     #@ spread
                if left + right >= half:                  #@ spread
                    first, last = post - left, post + right - half  #@ mark
                    begins[first] += 1                    #@ mark
                    begins[last + 1] -= 1                 #@ mark
                    ends[first + 2 * half] += 1           #@ mark
                    ends[last + 2 * half + 1] -= 1        #@ mark
                post += right                             #@ spread
            post = (post // half + 1) * half              #@ post

    total = 0
    for seam in range(n + 1):                             #@ sum
        if seam > 0:
            begins[seam] += begins[seam - 1]              #@ sum
            ends[seam] += ends[seam - 1]                  #@ sum
        total += ends[seam] * begins[seam]                #@ sum
    return total                                          #@ end
`,
        js: `
function countForms(dance) {
  const n = dance.length, P = 1000000007, Q = 998244353;
  // (x * y) % prime without leaving the range of exact numbers
  const times = (x, y, prime) => {
    const rest = (Math.imul(x, y) - Math.imul(Math.floor((x * y) / prime), prime)) | 0;
    return rest < 0 ? rest + prime : rest >= prime ? rest - prime : rest;
  };
  const prepare = (prime, base) => {                      //@ begin
    const prints = new Int32Array(n + 1), powers = new Int32Array(n + 1).fill(1);  //@ begin
    for (let i = 0; i < n; i++) {                         //@ begin
      prints[i + 1] = (times(prints[i], base, prime) + dance.charCodeAt(i)) % prime;  //@ begin
      powers[i + 1] = times(powers[i], base, prime);      //@ begin
    }
    return (i, j, size) => {
      const before = prints[i] - prints[j], after = prints[i + size] - prints[j + size];
      const moved = times(before < 0 ? before + prime : before, powers[size], prime);
      return moved === (after < 0 ? after + prime : after);
    };
  };
  const one = prepare(P, 911382323), two = prepare(Q, 972663749);  //@ begin
  const equal = (i, j, size) => one(i, j, size) && two(i, j, size);

  let jump = 1;
  const reach = (i, j, most, back) => {
    let size = 0, step = jump, grow = true;
    while (step > 0) {
      const shift = back ? -size - step : size;
      if (size + step <= most && equal(i + shift, j + shift, step)) size += step;
      else grow = false;
      step = grow ? step * 2 : step >> 1;
    }
    return size;
  };

  const begins = Array(n + 2).fill(0), ends = Array(n + 2).fill(0);  //@ begin
  for (let half = 1; 2 * half <= n; half++) {
    const need = (half + 1) >> 1;                         //@ post
    if (2 * jump <= need) jump *= 2;
    for (let post = 0; post + half < n; post = (Math.floor(post / half) + 1) * half) {  //@ post
      const other = post + half;                          //@ post
      if (dance[post] !== dance[other]) continue;         //@ post
      if (!(other + need <= n && equal(post, other, need))
        && !(post >= need && equal(post - need, other - need, need))) continue;
      const right = reach(post, other, n - other, false);  //@ spread
      const left = reach(post, other, post, true);        //@ spread
      if (left + right >= half) {                         //@ spread
        const first = post - left, last = post + right - half;  //@ mark
        begins[first]++;                                  //@ mark
        begins[last + 1]--;                               //@ mark
        ends[first + 2 * half]++;                         //@ mark
        ends[last + 2 * half + 1]--;                      //@ mark
      }
      post += right;                                      //@ spread
    }
  }

  let total = 0;
  for (let seam = 0; seam <= n; seam++) {                 //@ sum
    if (seam > 0) {
      begins[seam] += begins[seam - 1];                   //@ sum
      ends[seam] += ends[seam - 1];                       //@ sum
    }
    total += ends[seam] * begins[seam];                   //@ sum
  }
  return total;                                           //@ end
}
`,
        java: `
class Solution {
  static final long P = 1000000007, Q = 998244353;
  static long[] a, aPower, b, bPower;
  static int jump;

  static void prepare(String dance, long[] prints, long[] powers, long prime, long base) {
    powers[0] = 1;                                        //@ begin
    for (int i = 0; i < dance.length(); i++) {            //@ begin
      prints[i + 1] = (prints[i] * base + dance.charAt(i)) % prime;  //@ begin
      powers[i + 1] = powers[i] * base % prime;           //@ begin
    }
  }

  static boolean equal(int i, int j, int size) {
    return (a[i + size] - a[j + size] - (a[i] - a[j]) * aPower[size]) % P == 0
        && (b[i + size] - b[j + size] - (b[i] - b[j]) * bPower[size]) % Q == 0;
  }

  static int reach(int i, int j, int most, boolean back) {
    int size = 0, step = jump;
    boolean grow = true;
    while (step > 0) {
      int shift = back ? -size - step : size;
      if (size + step <= most && equal(i + shift, j + shift, step)) size += step;
      else grow = false;
      step = grow ? step * 2 : step / 2;
    }
    return size;
  }

  static long countForms(String dance) {
    int n = dance.length();
    prepare(dance, a = new long[n + 1], aPower = new long[n + 1], P, 911382323);  //@ begin
    prepare(dance, b = new long[n + 1], bPower = new long[n + 1], Q, 972663749);  //@ begin
    jump = 1;
    long[] begins = new long[n + 2], ends = new long[n + 2];  //@ begin
    for (int half = 1; 2 * half <= n; half++) {
      int need = (half + 1) / 2;                          //@ post
      if (2 * jump <= need) jump *= 2;
      for (int post = 0; post + half < n; post = (post / half + 1) * half) {  //@ post
        int other = post + half;                          //@ post
        if (dance.charAt(post) != dance.charAt(other)) continue;  //@ post
        if (!(other + need <= n && equal(post, other, need))
            && !(post >= need && equal(post - need, other - need, need))) continue;
        int right = reach(post, other, n - other, false);  //@ spread
        int left = reach(post, other, post, true);        //@ spread
        if (left + right >= half) {                       //@ spread
          int first = post - left, last = post + right - half;  //@ mark
          begins[first]++;                                //@ mark
          begins[last + 1]--;                             //@ mark
          ends[first + 2 * half]++;                       //@ mark
          ends[last + 2 * half + 1]--;                    //@ mark
        }
        post += right;                                    //@ spread
      }
    }

    long total = 0;
    for (int seam = 0; seam <= n; seam++) {               //@ sum
      if (seam > 0) {
        begins[seam] += begins[seam - 1];                 //@ sum
        ends[seam] += ends[seam - 1];                     //@ sum
      }
      total += ends[seam] * begins[seam];                 //@ sum
    }
    return total;                                         //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

const long long P = 1000000007, Q = 998244353;

long long countForms(const string& dance) {
  const int n = dance.size();
  auto prepare = [&](auto& prints, auto& powers, long long prime, long long base) {
    for (int i = 0; i < n; i++) {                         //@ begin
      prints[i + 1] = (prints[i] * base + dance[i]) % prime;  //@ begin
      powers[i + 1] = powers[i] * base % prime;           //@ begin
    }
  };
  vector<long long> a(n + 1), aPower(n + 1, 1), b(n + 1), bPower(n + 1, 1);  //@ begin
  prepare(a, aPower, P, 911382323);                       //@ begin
  prepare(b, bPower, Q, 972663749);                       //@ begin
  auto equal = [&](int i, int j, int size) {
    return (a[i + size] - a[j + size] - (a[i] - a[j]) * aPower[size]) % P == 0
        && (b[i + size] - b[j + size] - (b[i] - b[j]) * bPower[size]) % Q == 0;
  };

  int jump = 1;
  auto reach = [&](int i, int j, int most, bool back) {
    int size = 0, step = jump;
    bool grow = true;
    while (step > 0) {
      int shift = back ? -size - step : size;
      if (size + step <= most && equal(i + shift, j + shift, step)) size += step;
      else grow = false;
      step = grow ? step * 2 : step / 2;
    }
    return size;
  };

  vector<long long> begins(n + 2), ends(n + 2);           //@ begin
  for (int half = 1; 2 * half <= n; half++) {
    const int need = (half + 1) / 2;                      //@ post
    if (2 * jump <= need) jump *= 2;
    for (int post = 0; post + half < n; post = (post / half + 1) * half) {  //@ post
      const int other = post + half;                      //@ post
      if (dance[post] != dance[other]) continue;          //@ post
      if (!(other + need <= n && equal(post, other, need))
          && !(post >= need && equal(post - need, other - need, need))) continue;
      const int right = reach(post, other, n - other, false);  //@ spread
      const int left = reach(post, other, post, true);    //@ spread
      if (left + right >= half) {                         //@ spread
        const int first = post - left, last = post + right - half;  //@ mark
        begins[first]++;                                  //@ mark
        begins[last + 1]--;                               //@ mark
        ends[first + 2 * half]++;                         //@ mark
        ends[last + 2 * half + 1]--;                      //@ mark
      }
      post += right;                                      //@ spread
    }
  }

  long long total = 0;
  for (int seam = 0; seam <= n; seam++) {                 //@ sum
    if (seam > 0) {
      begins[seam] += begins[seam - 1];                   //@ sum
      ends[seam] += ends[seam - 1];                       //@ sum
    }
    total += ends[seam] * begins[seam];                   //@ sum
  }
  return total;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Counts each run only once', js: TRY_ALL({ before: 'const runs = new Set();', add: 'runs.add(start + "-" + (middle + 2 * b));', last: 'runs.size' }) },
    { name: 'Wants A and B to be different', js: TRY_ALL({ test: 'dance.slice(start, start + a) !== dance.slice(middle, middle + b)' }) },
    { name: 'Wants A and B to be equally long', js: TRY_ALL({ test: 'a === b' }) },
    { name: 'Counts equal dances only once', js: TRY_ALL({ before: 'const seen = new Set();', add: 'seen.add(dance.slice(start, start + a) + "|" + dance.slice(middle, middle + b));', last: 'seen.size' }) },
    { name: 'Takes only the shortest repeat on each side', js: QUADRATIC({ sum: 'total += Math.min(1, begins[seam]) * Math.min(1, ends[seam]);' }) },
    { name: 'Lets B begin on the last step of A', js: QUADRATIC({ sum: 'total += begins[seam] * ends[seam + 1];' }) },
    { name: 'Adds up in 32 bits', js: QUADRATIC({ sum: 'total = (total + begins[seam] * ends[seam]) | 0;' }) },
    {
      name: 'Counts a stretch again at each post',
      js: `
function countForms(dance) {
  const n = dance.length, begins = Array(n + 2).fill(0), ends = Array(n + 2).fill(0);
  for (let half = 1; 2 * half <= n; half++) {
    for (let post = 0; post + half < n; post += half) {
      let right = 0, left = 0;
      while (post + half + right < n && dance[post + right] === dance[post + half + right]) right++;
      while (right > 0 && post - left > 0 && dance[post - left - 1] === dance[post + half - left - 1]) left++;
      for (let start = post - left; start <= post + right - half; start++) { begins[start]++; ends[start + 2 * half]++; }
    }
  }
  let total = 0;
  for (let seam = 0; seam <= n; seam++) total += begins[seam] * ends[seam];
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'One run, several ways', text: 'Six equal steps can be one and two, or two and one. Both are the same run, but A and B are different, and the question asks for the ways. So count pairs of lengths and not runs.', wrong: 'Counts each run only once', shows: { dance: 'yyyyyyyy' } },
    { title: 'Only the shortest repeat', text: 'When a repeat is found at a place, a longer one may begin there too. In front of “kiki” both “u” and “uu” can be danced twice, and that makes two ways.', wrong: 'Takes only the shortest repeat on each side', shows: { dance: 'uuuukiki' } },
    { title: 'The seam is off by one', text: 'If a doubled piece ends with step 3, the next one has to begin with step 4. Count the ends at the place behind the last step, then both counters of a seam have the same number.', wrong: 'Lets B begin on the last step of A', shows: { dance: 'ddff' } },
    { title: 'The same stretch at two posts', text: 'A long stretch of equal columns covers several posts, and each of them finds all of it. Either stop at the next post, or go on behind the end of the stretch.', wrong: 'Counts a stretch again at each post', shows: { dance: 'nnnn' } },
  ],
  questions: [
    { q: 'Why is the sum 1 + 1/2 + 1/3 + … so small?', a: 'It grows only like the logarithm: up to 1/25,000 it is a little under 11. For a half of one step there is a post at every letter, for a half of 10,000 steps there are only five posts. So nearly all halves together cost little.' },
    { q: 'What if the fingerprints are equal by accident?', a: 'Then two different pieces would be taken for equal and the answer would be wrong. With two remainders near a billion that happens about once in a billion billion comparisons. Who needs full certainty can find the reaches with sorted endings and their shared beginnings instead.' },
    { q: 'Could a dance with three figures be counted as well?', a: 'Yes. For A A B B C C go along the row once more: for every seam, add up the ways in front of it over all doubled pieces that end there. That needs the doubled pieces one by one, and there can be many more of them than letters.' },
    { q: 'Why only write +1 and −1?', a: 'A range of starts can be as long as the whole evening, and filling it in would cost as much as walking along it. With a mark at its front and one behind its end every range costs two steps, and one sum along the row at the end fills all of them in.' },
  ],
  related: ['longest-piece-written-twice-in-a-row', 'pairs-of-palindromes-that-overlap', 'are-two-pieces-of-a-text-equal', 'is-the-text-one-piece-repeated'],
}
