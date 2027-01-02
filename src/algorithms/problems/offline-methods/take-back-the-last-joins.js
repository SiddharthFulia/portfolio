const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const firms = (n) => (n === 1 ? '1 firm' : `${n} firms`)
// The state after all entries of a log, for n firms that were alone before
function after(n, log) {
  const parents = range(0, n), sizes = Array(n).fill(1)
  for (const [low, high] of log) if (low !== high) { parents[low] = high; sizes[high] += sizes[low] }
  return { parents, sizes }
}
const trees = (parents, sizes, tone = {}) => ({ parent: [...parents], tone, notes: Object.fromEntries(sizes.map((s, i) => [i, s]).filter(([i, s]) => s > 1 || (tone.now ?? []).includes(i))) })
const book = (log, tone = {}) => ({ rows: [log.map((e) => e[0]), log.map((e) => e[1])], top: range(0, log.length), left: ['head', 'put below'], tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.flatMap((c) => [[0, c], [1, c]])])) })

// Taking back once more, with one slip in it
const slip = ({ order = 'log.slice(-k).reverse()', same = 'continue', size = 'count[high] -= count[low];', take = 'true' }) => `
function takeBack(parents, sizes, log, k) {
  const up = [...parents], count = [...sizes];
  let left = k;
  for (const [low, high] of ${order}) {
    if (left === 0) break;
    if (low === high) { if (${take}) left--; ${same}; }
    else left--;
    up[low] = low;
    ${size}
  }
  return [up, count];
}
`

export default {
  rank: 29011,
  title: 'Take back the last joins',
  known: ['union find with rollback', 'DSU rollback'],
  also: ['undo the last k unions', 'disjoint set union rollback', 'rollback of a union by size', 'restore parents and sizes'],
  level: 'easy',
  sections: ['stacks-and-queues'],
  parts: { 'offline-methods': 'offline-union-find' },
  tags: ['union-find', 'stack', 'simulation'],
  topics: ['dsu', 'stacks'],
  about: 'Firms have joined into groups, and a log says who was put below whom. Take the last few entries back and restore every group and its size.',

  task: [
    'Firms join into groups. In `parents[i]` stands the firm directly above firm `i`, or `i` itself if nobody is above it. Such a firm is the **head** of its group. `sizes[i]` says how many firms belong to firm `i`: itself and all below it. Firms are numbered from 0.',
    'When two groups join, one head is put below the other one. `log` lists all joins from the beginning as `[low, high]`: the head `low` was put below the head `high`. If both firms were in the same group already, the log has its head twice, `[x, x]`, and nothing was changed.',
    'The office for competition takes back the last `k` entries of the log, `[x, x]` included. Return `[parents, sizes]` as they were before these entries.',
  ],
  call: {
    name: 'takeBack',
    takes: {
      parents: { type: 'int[]', label: 'Firm above each firm', min: 0, max: 99999, least: 2, upTo: 100000, most: 8 },
      sizes: { type: 'int[]', label: 'Firms that belong to each', min: 1, max: 100000, least: 2, upTo: 100000, most: 8 },
      log: { type: 'int[][]', label: 'Log of the joins: [low, high]', min: 0, max: 99999, least: 1, upTo: 100000, most: 8 },
      k: { type: 'int', label: 'Entries to take back', min: 1, max: 100000 },
    },
    gives: 'int[][]',
    valid({ parents, sizes, log, k }) {
      const n = parents.length, up = range(0, n), count = Array(n).fill(1)
      if (sizes.length !== n) return 'There has to be one size for each firm.'
      if (k > log.length) return `The log has only ${log.length} entries to take back.`
      for (const [i, entry] of log.entries()) {
        const [low, high] = entry
        if (entry.length !== 2 || low >= n || high >= n) return `Log: entry ${i} has to name two of the firms 0 to ${n - 1}.`
        if (up[low] !== low || up[high] !== high) return `Log: in entry ${i} one of the two is not a head at that time.`
        if (low !== high) { up[low] = high; count[high] += count[low] }
      }
      const bad = up.findIndex((x, i) => x !== parents[i] || count[i] !== sizes[i])
      if (bad >= 0) return `After the whole log firm ${bad} has ${up[bad]} above it and the size ${count[bad]}.`
    },
  },
  examples: [
    { in: { parents: [0, 2, 0, 0, 1, 2, 6], sizes: [6, 2, 4, 1, 1, 1, 1], log: [[4, 1], [5, 2], [3, 0], [1, 2], [2, 2], [2, 0]], k: 3 }, out: [[0, 1, 2, 0, 1, 2, 6], [2, 2, 2, 1, 1, 1, 1]], why: 'The last entry put firm 2 with its 4 firms below firm 0. The one before changed nothing. The third from the end put firm 1 with 2 firms below firm 2.' },
    { in: { parents: [1, 1], sizes: [1, 2], log: [[0, 1], [1, 1]], k: 1 }, out: [[1, 1], [1, 2]], why: 'Only the entry [1, 1] is taken back. It had changed nothing, so everything stays.' },
  ],
  limits: [
    { is: '2 to 100,000 firms', so: 'Looking at all firms for each entry makes 10 billion looks.' },
    { is: '1 to 100,000 entries in the log', so: 'k may be as large as the whole log.' },
  ],
  hints: [
    'Which numbers in the two lists did a single join change? There are only two of them.',
    'The firm `low` became a part of `high`. After that no join could touch `low` again, as it was no head any more. So how large is it still?',
    'In which order do you have to take back, so that the sizes you read are the ones from that time?',
  ],
  asks: {
    views: { groups: { type: 'sets', label: 'arrows go up, with the size if above 1' }, log: { type: 'grid', look: 'table', label: 'log' } },
    *steps({ parents, sizes, log, k }) {
      const n = parents.length, from = log.length - k
      yield { say: `${n} firms. ${words(range(0, n).filter((i) => parents[i] === i))} are heads, since nobody is above them. The sizes count a firm and all below it.`, groups: trees(parents, sizes, { pair: range(0, n).filter((i) => parents[i] === i) }), log: book(log) }
      yield { say: `The last ${k} entries of the log are to be taken back. Entries 0 to ${from - 1} stay.`, groups: trees(parents, sizes), log: book(log, { bad: range(from, log.length) }) }
      const none = range(from, log.length).find((t) => log[t][0] === log[t][1])
      if (none !== undefined) yield { say: `Entry ${none} names firm ${log[none][0]} twice. Two firms of its own group wanted to join, so nothing was changed. It still counts as one of the ${k}.`, groups: trees(parents, sizes, { now: [log[none][0]] }), log: book(log, { now: [none] }) }
      const old = after(n, log.slice(0, from)), moved = range(0, n).filter((i) => old.parents[i] !== parents[i])
      yield { say: moved.length ? `This is how it was before. ${moved.length === 1 ? `Firm ${moved[0]} is a head` : `Firms ${words(moved)} are heads`} again, and ${words(range(0, n).filter((i) => old.sizes[i] !== sizes[i]))} ${range(0, n).filter((i) => old.sizes[i] !== sizes[i]).length === 1 ? 'has' : 'have'} a smaller size.` : 'These entries had changed nothing, so it looks the same without them.', groups: trees(old.parents, old.sizes, { good: moved }), log: book(log.slice(0, from)) }
    },
  },
  hidden: [
    { name: 'A single join', in: { parents: [1, 1], sizes: [1, 2], log: [[0, 1]], k: 1 }, breaks: 'Taking the firm out and leaving the size of its head at 2.', catches: ['Leaves the sizes as they are'] },
    { name: 'A chain of three', in: { parents: [0, 0, 1], sizes: [3, 2, 1], log: [[2, 1], [1, 0]], k: 2 }, breaks: 'Taking back the older entry first. Then firm 1 has only 1 firm left when it is taken from firm 0.', catches: ['Begins with the oldest of them', 'Takes off only one firm'] },
    { name: 'A whole group at once', in: { parents: [0, 0, 1, 1], sizes: [4, 3, 1, 1], log: [[2, 1], [3, 1], [1, 0]], k: 1 }, breaks: 'Making the head smaller by 1 only. Firm 1 takes all its 3 firms along.', catches: ['Takes off only one firm'] },
    { name: 'Nothing but empty entries', in: { parents: [0, 0, 0], sizes: [3, 1, 1], log: [[1, 0], [2, 0], [0, 0], [0, 0]], k: 2 }, breaks: 'Taking the size of a firm away from itself, or going on to older entries because these two changed nothing.', catches: ['Takes a firm away from itself', 'Does not count empty entries'] },
    { name: 'An empty entry in between', in: { parents: [2, 2, 2, 2], sizes: [1, 1, 4, 1], log: [[0, 2], [1, 2], [2, 2], [3, 2]], k: 2 }, breaks: 'Skipping the empty entry without counting it. Firm 1 has to stay below firm 2.', catches: ['Does not count empty entries', 'Takes a firm away from itself'] },
    { name: 'Everything back', in: { parents: [3, 0, 0, 3], sizes: [3, 1, 1, 4], log: [[1, 0], [2, 0], [0, 3]], k: 3 }, breaks: 'Any rest that stays. In the end each firm is alone and has the size 1.', catches: ['Begins with the oldest of them', 'Leaves the sizes as they are'] },
    { name: 'Largest size, all below one', size: 100000, make: (r, n) => ({ parents: range(0, n).map(() => 0), sizes: range(0, n).map((i) => (i ? 1 : n)), log: [...range(1, n).map((i) => [i, 0]), [0, 0]], k: n }), want: ({ parents: { length: n } }) => [range(0, n), Array(n).fill(1)], breaks: 'Counting the firms again after each entry. That is 100,000 times 100,000 firms.', catches: ['count-the-group-again', 'Takes a firm away from itself', 'Leaves the sizes as they are'] },
    { name: 'Largest size, a long chain', size: 100000, make: (r, n) => ({ parents: range(0, n).map((i) => Math.max(0, i - 1)), sizes: range(0, n).map((i) => n - i), log: range(1, n).map((i) => [n - i, n - i - 1]), k: Math.floor(n / 2) }), want: ({ parents: { length: n }, k }) => [range(0, n).map((i) => (i > k ? i - 1 : i)), range(0, n).map((i) => (i < k ? 1 : n - i))], breaks: 'Climbing from every firm to its head. The ways are up to 100,000 firms long here.', catches: ['count-the-group-again', 'Begins with the oldest of them', 'Takes off only one firm'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Counting the firms again after each entry.', catches: ['count-the-group-again', 'Begins with the oldest of them', 'Does not count empty entries'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 8), m = size ?? r.int(1, 8), up = range(0, n), count = Array(n).fill(1), log = []
    const head = (x) => { while (up[x] !== x) x = up[x]; return x }
    for (let t = 0; t < m; t++) {
      let low = head(r.int(0, n - 1)), high = head(r.int(0, n - 1))
      if (size && count[low] > count[high]) [low, high] = [high, low]
      log.push([low, high])
      if (low !== high) { up[low] = high; count[high] += count[low] }
    }
    return { parents: up, sizes: count, log, k: r.int(size ? Math.floor(m / 2) : 1, m) }
  },
  worst: (n) => ({ parents: range(0, n).map(() => 0), sizes: range(0, n).map((i) => (i ? 1 : n)), log: range(1, n).map((i) => [i, 0]), k: n - 1 }),

  approaches: [
    {
      id: 'count-the-group-again',
      name: 'Loosen the firm and count the group again',
      time: 'O(k · n · h)', space: 'O(n)', growth: false,
      cost: 'For each of the k entries all n firms climb to their heads, and h is the longest way up. Already with ways of length 1 that is 100,000 · 100,000 = 10 billion steps.',
      idea: [
        'Go through the last `k` entries from the end. Put the firm `low` back on top of its own group by letting it stand above itself.',
        'The size of `high` is wrong now. So let every firm climb up as far as it goes, and count how many arrive at `high`.',
      ],
      right: 'When an entry is taken back, all later ones are gone already. So `high` is a head, as it was at that time, and exactly those who arrive there belong to it. No other size changes, because nobody else has lost a firm.',
      use: 'When the sizes were not kept, or when you do not trust them.',
      views: { groups: { type: 'sets', label: 'arrows go up, with the size if above 1' }, log: { type: 'grid', look: 'table', label: 'log' } },
      *steps({ parents, sizes, log, k }) {
        const up = [...parents], count = [...sizes], n = up.length
        let climbed = 0
        yield { at: 'begin', say: `Take the last ${k} entries back, the newest one first.`, vars: {}, groups: trees(up, count), log: book(log, { bad: range(log.length - k, log.length) }) }
        for (let t = log.length - 1; t >= log.length - k; t--) {
          const [low, high] = log[t], here = book(log.slice(0, t + 1), { now: [t] })
          if (low === high) { yield { at: ['entry', 'same'], say: `Entry ${t} names firm ${low} twice. Nothing was changed, so nothing is taken back.`, vars: { t, low, high }, groups: trees(up, count), log: here }; continue }
          up[low] = low
          const arrives = range(0, n).filter((x) => { while (x !== high && up[x] !== x) x = up[x]; return x === high })
          climbed += n
          count[high] = arrives.length
          yield { at: ['entry', 'loosen', 'climb', 'size'], say: `Entry ${t}: firm ${low} is a head again. All ${n} firms climb, and ${words(arrives)} ${arrives.length === 1 ? 'arrives' : 'arrive'} at ${high}. So firm ${high} has the size ${arrives.length}.`, vars: { t, low, high }, groups: trees(up, count, { now: [low], pair: arrives }), log: here }
        }
        yield { at: 'end', say: `${climbed} climbs, although only a few numbers have changed.`, vars: {}, groups: trees(up, count, { good: range(0, n) }), log: book(log.slice(0, log.length - k)) }
        return [up, count]
      },
      code: {
        python: `
def take_back(parents, sizes, log, k):
    up, count = parents[:], sizes[:]                  #@ begin
    for t in range(len(log) - 1, len(log) - k - 1, -1):  #@ entry
        low, high = log[t]                            #@ entry
        if low == high:
            continue                                  #@ same
        up[low] = low                                 #@ loosen
        count[high] = 0
        for firm in range(len(up)):
            while firm != high and up[firm] != firm:  #@ climb
                firm = up[firm]
            if firm == high:
                count[high] += 1                      #@ size
    return [up, count]                                #@ end
`,
        js: `
function takeBack(parents, sizes, log, k) {
  const up = [...parents], count = [...sizes];        //@ begin
  for (let t = log.length - 1; t >= log.length - k; t--) {  //@ entry
    const [low, high] = log[t];                       //@ entry
    if (low === high) continue;                       //@ same
    up[low] = low;                                    //@ loosen
    count[high] = 0;
    for (let i = 0; i < up.length; i++) {
      let firm = i;
      while (firm !== high && up[firm] !== firm) {    //@ climb
        firm = up[firm];
      }
      if (firm === high) count[high]++;               //@ size
    }
  }
  return [up, count];                                 //@ end
}
`,
        java: `
class Solution {
  static int[][] takeBack(int[] parents, int[] sizes, int[][] log, int k) {
    int[] up = parents.clone(), count = sizes.clone();  //@ begin
    for (int t = log.length - 1; t >= log.length - k; t--) {  //@ entry
      int low = log[t][0], high = log[t][1];          //@ entry
      if (low == high) continue;                      //@ same
      up[low] = low;                                  //@ loosen
      count[high] = 0;
      for (int i = 0; i < up.length; i++) {
        int firm = i;
        while (firm != high && up[firm] != firm) {    //@ climb
          firm = up[firm];
        }
        if (firm == high) count[high]++;              //@ size
      }
    }
    return new int[][] {up, count};                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> takeBack(const vector<int>& parents, const vector<int>& sizes,
                             const vector<vector<int>>& log, int k) {
  vector<int> up = parents, count = sizes;            //@ begin
  int m = log.size();
  for (int t = m - 1; t >= m - k; t--) {              //@ entry
    int low = log[t][0], high = log[t][1];            //@ entry
    if (low == high) continue;                        //@ same
    up[low] = low;                                    //@ loosen
    count[high] = 0;
    for (int i = 0; i < (int)up.size(); i++) {
      int firm = i;
      while (firm != high && up[firm] != firm) {      //@ climb
        firm = up[firm];
      }
      if (firm == high) count[high]++;                //@ size
    }
  }
  return {up, count};                                 //@ end
}
`,
      },
    },
    {
      id: 'two-numbers-back',
      name: 'Put back two numbers, newest entry first',
      time: 'O(n + k)', space: 'O(n)',
      cost: 'Each of the k entries puts back two numbers. The n comes from copying the two lists for the answer.',
      idea: [
        'A join did two things: it wrote `high` above `low`, and it added the size of `low` to the size of `high`. Both can be turned round without looking at any other firm.',
        'So go through the last `k` entries from the end. Write `low` above itself again, and take its size away from `high`. An entry `[x, x]` is passed over, but it counts.',
      ],
      right: 'Joins only touch heads. From the moment `low` was put below another firm, its size stayed the same until a later entry is taken back. Going from the newest to the oldest, all later entries are gone when its turn comes, so `low` has the size it had then, and the subtraction undoes the addition.',
      use: 'In every method that tries out joins and steps back again. The log works as a stack there: what came last goes first.',
      views: { groups: { type: 'sets', label: 'arrows go up, with the size if above 1' }, log: { type: 'grid', look: 'table', label: 'log, read from the right' } },
      *steps({ parents, sizes, log, k }) {
        const up = [...parents], count = [...sizes]
        yield { at: 'begin', say: `${k} ${k === 1 ? 'entry has' : 'entries have'} to go. Read the log from the right.`, vars: {}, groups: trees(up, count), log: book(log, { bad: range(log.length - k, log.length) }) }
        for (let t = log.length - 1; t >= log.length - k; t--) {
          const [low, high] = log[t], here = book(log.slice(0, t + 1), { now: [t] })
          if (low === high) { yield { at: ['entry', 'same'], say: `Entry ${t}: firm ${low} twice, so there is nothing to put back. Go on to the next one.`, vars: { t, low, high }, groups: trees(up, count), log: here }; continue }
          const was = count[high]
          up[low] = low
          count[high] -= count[low]
          yield { at: ['entry', 'loosen', 'size'], say: `Entry ${t}: firm ${low} stands above itself again and takes ${firms(count[low])} along. Firm ${high} has ${was} − ${count[low]} = ${count[high]}.`, vars: { t, low, high }, groups: trees(up, count, { now: [low, high] }), log: here }
        }
        yield { at: 'end', say: 'Both lists are as they were before these entries, and no other firm was looked at.', vars: {}, groups: trees(up, count, { good: range(0, up.length) }), log: book(log.slice(0, log.length - k)) }
        return [up, count]
      },
      code: {
        python: `
def take_back(parents, sizes, log, k):
    up, count = parents[:], sizes[:]                  #@ begin
    for t in range(len(log) - 1, len(log) - k - 1, -1):  #@ entry
        low, high = log[t]                            #@ entry
        if low == high:
            continue                                  #@ same
        up[low] = low                                 #@ loosen
        count[high] -= count[low]                     #@ size
    return [up, count]                                #@ end
`,
        js: `
function takeBack(parents, sizes, log, k) {
  const up = [...parents], count = [...sizes];        //@ begin
  for (let t = log.length - 1; t >= log.length - k; t--) {  //@ entry
    const [low, high] = log[t];                       //@ entry
    if (low === high) continue;                       //@ same
    up[low] = low;                                    //@ loosen
    count[high] -= count[low];                        //@ size
  }
  return [up, count];                                 //@ end
}
`,
        java: `
class Solution {
  static int[][] takeBack(int[] parents, int[] sizes, int[][] log, int k) {
    int[] up = parents.clone(), count = sizes.clone();  //@ begin
    for (int t = log.length - 1; t >= log.length - k; t--) {  //@ entry
      int low = log[t][0], high = log[t][1];          //@ entry
      if (low == high) continue;                      //@ same
      up[low] = low;                                  //@ loosen
      count[high] -= count[low];                      //@ size
    }
    return new int[][] {up, count};                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> takeBack(const vector<int>& parents, const vector<int>& sizes,
                             const vector<vector<int>>& log, int k) {
  vector<int> up = parents, count = sizes;            //@ begin
  int m = log.size();
  for (int t = m - 1; t >= m - k; t--) {              //@ entry
    int low = log[t][0], high = log[t][1];            //@ entry
    if (low == high) continue;                        //@ same
    up[low] = low;                                    //@ loosen
    count[high] -= count[low];                        //@ size
  }
  return {up, count};                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Begins with the oldest of them', js: slip({ order: 'log.slice(-k)' }) },
    { name: 'Takes a firm away from itself', js: slip({ same: '' }) },
    { name: 'Does not count empty entries', js: slip({ order: '[...log].reverse()', take: 'false' }) },
    { name: 'Leaves the sizes as they are', js: slip({ size: '' }) },
    { name: 'Takes off only one firm', js: slip({ size: 'count[high]--;' }) },
  ],
  mistakes: [
    { title: 'The newest entry goes first', text: 'If you go through the last entries from old to new, a group gives away its parts before it is taken out itself. Then it takes too few firms along.', wrong: 'Begins with the oldest of them', shows: { parents: [1, 2, 2], sizes: [1, 2, 3], log: [[0, 1], [1, 2]], k: 2 } },
    { title: 'Joins that changed nothing', text: 'For `[x, x]` the two lines of the undo would take the size of `x` away from itself and leave 0. Ask first whether the two are the same.', wrong: 'Takes a firm away from itself', shows: { parents: [0, 0], sizes: [2, 1], log: [[1, 0], [0, 0]], k: 1 } },
    { title: 'Empty entries count as well', text: 'The office takes back entries, and not changes. This is why joins without an effect are in the log at all: one join, one entry, so that the count is right.', wrong: 'Does not count empty entries', shows: { parents: [0, 0, 2], sizes: [2, 1, 1], log: [[1, 0], [0, 0]], k: 1 } },
    { title: 'A firm brings its own group', text: 'With `low` all firms below it go as well. So the size of `high` falls by `sizes[low]`, which is often more than 1.', wrong: 'Takes off only one firm', shows: { parents: [0, 0, 1], sizes: [3, 2, 1], log: [[2, 1], [1, 0]], k: 1 } },
  ],
  questions: [
    { q: 'Why not play the first entries again from the beginning?', a: 'For a single time that is right and just as fast. But larger methods join a few groups, answer something, step back and go on with others, thousands of times. Playing everything again would cost the whole log each time, and taking back costs only what has to go.' },
    { q: 'What is this step good for?', a: 'For links that come and go. Cut the time into halves again and again, join what holds during a whole stretch, and take it back when you leave the stretch. So a structure that can only join answers questions about links that vanish.' },
    { q: 'Union-find usually shortens the ways. Why not here?', a: 'Shortening writes a new firm above many others, and the log knows nothing of this. After taking back they would hang below a head that is no longer theirs. To keep the ways short anyway, the smaller group is put below the larger one, and then no way is longer than 16 steps for 100,000 firms.' },
    { q: 'Do I need the sizes of firms that are no heads?', a: 'Yes, they are what makes the subtraction possible. They stay as they were at the join. If you keep sizes only for heads, the log has to note the size as well.' },
  ],
  related: ['groups-with-an-undo-key', 'play-a-list-of-changes-backwards', 'links-that-come-and-go', 'groups-while-links-are-cut'],
}
