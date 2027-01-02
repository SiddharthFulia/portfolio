const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const MOST = 1000000000
const listed = (xs) => (xs.length < 2 ? String(xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const batteries = (list) => `${list.length === 1 ? 'battery' : 'batteries'} ${listed(list)}`
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const jobsOf = (n) => Math.min(200000, 4 * n)
const shelfOf = (charge) => (charge ? 32 - Math.clz32(charge) : 0)

const TABLE = { type: 'grid', label: 'each battery', look: 'table' }
const table = (left, helped, tone = {}) => ({ top: left.map((_, i) => String(i)), left: ['charge', 'jobs'], rows: [[...left], [...helped]], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[0, i], [1, i]])])) })

// A small tree for the pictures, the same as in the solution. The ranks are fixed here, so that it looks the same each time
const RANKS = [7, 3, 6, 9, 1, 8, 4, 2, 5, 0]
const give = (node, need, count) => node && Object.assign(node, { charge: node.charge - need, helped: node.helped + count, owed: node.owed + need, jobs: node.jobs + count })
const settle = (node) => { give(node.left, node.owed, node.jobs); give(node.right, node.owed, node.jobs); node.owed = node.jobs = 0 }
function cut(node, limit) {
  if (!node) return [null, null]
  settle(node)
  if (node.charge < limit) { const [a, b] = cut(node.right, limit); node.right = a; return [node, b] }
  const [a, b] = cut(node.left, limit)
  node.left = b
  return [a, node]
}
function join(a, b) {
  if (!a || !b) return a ?? b
  if (a.rank > b.rank) { settle(a); a.right = join(a.right, b); return a }
  settle(b)
  b.left = join(a, b.left)
  return b
}
const walk = (node, owed = 0, jobs = 0) => (node ? [...walk(node.left, owed + node.owed, jobs + node.jobs), { node, charge: node.charge - owed, helped: node.helped + jobs }, ...walk(node.right, owed + node.owed, jobs + node.jobs)] : [])
function drawTree(roots, tone) {
  const list = roots.filter(Boolean).flatMap((root) => walk(root)), at = new Map(list.map(({ node }, i) => [node, i]))
  return { cells: list.map(({ node }) => node.charge), kids: list.map(({ node }) => [node.left ? at.get(node.left) : null, node.right ? at.get(node.right) : null]), root: at.get(roots.filter(Boolean)[0]) ?? null, notes: list.map(({ node }) => (node.jobs ? `-${node.owed}` : '')), tone: Object.fromEntries(Object.entries(tone).map(([name, ids]) => [name, range(0, list.length).filter((i) => ids.includes(list[i].node.id))])) }
}

// Some of the usual mistakes differ from the shelves in one line only. This is what they share, without the heaps
const shelves = ({ falls = 'list.filter((i) => charge(i) < edge)', home = 'mark[i] = now + given[k]; helped[i] = count - jobs[k];' }) => `
function afterAllJobs(charges, needs) {
  const n = charges.length, given = Array(31).fill(0), jobs = Array(31).fill(0);
  const mark = Array(n).fill(0), helped = Array(n).fill(0), shelf = Array(n).fill(0);
  const place = (i, now, count) => {
    const k = now ? 32 - Math.clz32(now) : 0;
    shelf[i] = k;
    ${home}
  };
  charges.forEach((c, i) => place(i, c, 0));
  const charge = (i) => mark[i] - given[shelf[i]];
  for (const need of needs) {
    const own = 32 - Math.clz32(need), fallen = [];
    for (let i = 0; i < n; i++) {
      if (shelf[i] === own && charge(i) >= need) fallen.push([i, charge(i) - need, helped[i] + jobs[own] + 1]);
    }
    for (let k = own + 1; k < 31; k++) {
      given[k] += need;
      jobs[k]++;
      const edge = 2 ** (k - 1), list = charges.map((_, i) => i).filter((i) => shelf[i] === k);
      for (const i of ${falls}) fallen.push([i, charge(i), helped[i] + jobs[k]]);
    }
    for (const battery of fallen) place(...battery);
  }
  return charges.map((_, i) => [helped[i] + jobs[shelf[i]], charge(i)]);
}
`

export default {
  rank: 13020,
  title: 'Every battery that still can helps with the next job',
  also: ['subtract x from all values at least x', 'treap with lazy subtraction', 'customers buy the best shirts', 'amortized halving'],
  level: 'very hard',
  sections: ['offline-methods'],
  parts: { 'search-trees': 'trees-that-split-and-join' },
  tags: ['tree', 'heap', 'randomness', 'simulation'],
  topics: ['trees', 'heaps'],
  about: 'Jobs come one after the other, and every battery that is strong enough gives to each. What is left in the end?',

  task: [
    'A workshop has many batteries, and `charges[i]` is the charge of battery `i`. Jobs come one after the other, and job `j` has the need `needs[j]`.',
    'Each battery whose charge is at least as large as the need helps with the job, and its charge falls by exactly this need. All weaker batteries are left alone. So one job can lower thousands of batteries at once, and nobody ever charges them again.',
    'Return for each battery, in the given order, two numbers: with how many jobs it has helped, and what charge is left after the last job.',
  ],
  call: {
    name: 'afterAllJobs',
    takes: {
      charges: { type: 'int[]', label: 'Charges', min: 0, max: MOST, least: 1, upTo: 50000, most: 7 },
      needs: { type: 'int[]', label: 'Needs of the jobs', min: 1, max: MOST, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'int[][]',
  },
  time: 2000,
  examples: [
    { in: { charges: [13, 5, 8, 3, 10, 6], needs: [5, 4, 6, 3] }, out: [[3, 1], [1, 0], [2, 0], [1, 0], [2, 1], [1, 1]], why: 'The first job lowers all but battery 3, and the charges are 8, 0, 3, 3, 5, 1. The second one takes 4 from batteries 0 and 4. For a need of 6 nobody is strong enough. The last one takes 3 from batteries 0, 2 and 3.' },
    { in: { charges: [7, 2, 7], needs: [7, 2] }, out: [[1, 0], [1, 0], [1, 0]], why: 'A charge of exactly 7 is enough for a need of 7, and then it is empty. The second job finds only battery 1.' },
    { in: { charges: [4], needs: [1, 1, 1, 1, 1] }, out: [[4, 0]], why: 'The battery helps four times. For the fifth job nothing is left.' },
  ],
  limits: [
    { is: '1 to 50,000 batteries and 1 to 200,000 jobs', so: 'Going through all batteries for each job takes 10 billion looks.' },
    { is: 'Charges from 0 to 1,000,000,000, needs from 1 to 1,000,000,000', so: 'A charge can be halved only 30 times before it is below 1. All needs together can be 200 trillion, more than 32 bits hold.' },
  ],
  hints: [
    'If all batteries that help are written down once, sorted by charge, they stand together at the upper end. Can you lower all of them without touching each one?',
    'A battery that helped may now be weaker than one that did not. Say the need is 5: which charges did such batteries have before, and how much of it have they lost at least?',
    'They had between 5 and 10 and now have less than 5. So each of them has lost at least half. How often can that happen to one battery?',
  ],
  asks: {
    views: { table: TABLE },
    *steps({ charges, needs }) {
      const left = [...charges], helped = charges.map(() => 0)
      const draw = (say, tone) => ({ say, table: table(left, helped, tone) })
      yield draw('Six batteries with their charges. Nobody has helped yet.')
      const says = ['The first job needs 5. All but battery 3 have that much, and each of them gives 5. Battery 1 had exactly 5.', 'The next one needs 4. Only batteries 0 and 4 are strong enough now.', 'A need of 6 is too much for all of them. Nothing changes.', 'The last one needs 3. Batteries 0, 2 and 3 help. Return the jobs and the charge of each battery.']
      for (const [j, need] of needs.entries()) {
        const who = range(0, left.length).filter((i) => left[i] >= need)
        for (const i of who) { left[i] -= need; helped[i]++ }
        yield draw(says[j], { good: who })
      }
    },
  },
  hidden: [
    { name: 'One battery and one job', in: { charges: [6], needs: [6] }, breaks: 'Asking for more than the need. A charge of 6 is enough for a need of 6, and nothing is left.', catches: ['Needs more than the job takes'] },
    { name: 'Nobody is strong enough', in: { charges: [2, 5, 0, 1], needs: [9, 6, 1000000000] }, breaks: 'Taking what is left from batteries that are too weak. They are left alone, and the charges stay as they are.', catches: ['Lets weak batteries give their rest'] },
    { name: 'All of them equal', in: { charges: [12, 12, 12, 12], needs: [5, 5, 2, 2] }, breaks: 'Letting only one battery help, or cutting between equal charges. All four go down together and end at 0.', catches: ['Takes only the strongest battery', 'Needs more than the job takes'] },
    { name: 'The strong ones become the weak ones', in: { charges: [8, 4, 1, 9], needs: [7, 3, 2] }, breaks: 'Keeping the order of the beginning. After the first job 8 has become 1, and the battery with 4 is the strongest.', catches: ['Sorts once and leaves it at that', 'Returns the batteries sorted by charge'] },
    { name: 'Three sink from one shelf at once', in: { charges: [9, 8, 15, 10], needs: [3, 7] }, breaks: 'Moving just one battery of a shelf. After the first job 5, 6 and 7 all stand on the shelf from 8 to 15, and only the 7 can help again.', catches: ['Moves only the weakest one of a shelf'] },
    { name: 'A shelf that has given before', in: { charges: [7, 14, 30], needs: [1, 2, 9, 3] }, breaks: 'Counting jobs for a battery that was not on the shelf yet. Shelf 4 to 7 has given 3 before the next battery comes.', catches: ['Forgets the note of the new shelf'] },
    { name: 'An empty one and a full one', in: { charges: [0, 1000000000, 1], needs: [1, 500000000, 499999999, 1] }, breaks: 'Asking for the size of 0, or going on below 0. The full one helps three times and is empty then.', catches: ['Needs more than the job takes'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Keeping the old order. Big needs come again and again, and each one throws the batteries into a new order.', near: ['ask-every-battery'], catches: ['Sorts once and leaves it at that'] },
    { name: 'Largest size, small needs', size: 50000, make: 'worst', breaks: 'Asking every battery. All of them help with every job, and the notes add up to 300 million.', catches: ['ask-every-battery: js, python'], near: ['ask-every-battery: java, cpp'] },
    { name: 'Largest size, down to nothing', size: 50000, make: (r, n) => ({ charges: r.ints(n, 1, MOST), needs: r.ints(jobsOf(n), 1, Math.ceil(2.2 * MOST / jobsOf(n))) }), breaks: 'Notes that do not go together with the shelf or branch. The batteries sink slowly through all sizes.', catches: ['ask-every-battery'] },
    { name: 'Half of them move with each job', size: 25000, make: (r, n) => ({ charges: r.ints(n, 1, 2 ** 29 - 1), needs: range(0, 29).map((i) => 2 ** (28 - i)) }), breaks: 'Too much work for each battery that gets a new place. Here that happens about 360,000 times, for only 29 jobs.' },
  ],
  random(r, n = 0) {
    if (n) return { charges: r.ints(n, 0, MOST), needs: r.ints(jobsOf(n), 1, MOST) }
    const most = r.pick([3, 9, 30])
    return { charges: r.ints(r.int(1, 7), 0, most), needs: r.ints(r.int(1, 6), 1, r.pick([most, Math.ceil(most / 3)])) }
  },
  worst: (n) => ({ charges: range(0, n).map((i) => MOST - i), needs: range(0, jobsOf(n)).map((i) => 1 + (i * 7919) % 3000) }),

  approaches: [
    {
      id: 'ask-every-battery',
      name: 'Ask every battery at every job',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For n batteries and q jobs. Each job looks at all batteries, also at the empty ones. With 50,000 batteries and 200,000 jobs that is 10 billion looks.',
      idea: 'Keep the charge and the number of jobs of each battery. For each job go through all of them, and lower those that are strong enough.',
      right: 'This is the task, word for word. A battery depends only on its own charge and on the needs so far, so the order within one job does not matter.',
      use: 'For a few thousand batteries or jobs, and to check the quicker ways.',
      views: { table: TABLE },
      *steps({ charges, needs }) {
        const left = [...charges], helped = charges.map(() => 0)
        yield { at: 'begin', say: `${charges.length === 1 ? 'One battery' : `${charges.length} batteries`}, and nobody has helped yet.`, vars: {}, table: table(left, helped) }
        for (const need of needs) {
          const who = range(0, left.length).filter((i) => left[i] >= need)
          for (const i of who) { left[i] -= need; helped[i]++ }
          yield { at: ['look', ...(who.length ? ['help'] : [])], say: who.length ? `A job needs ${need}. ${big(batteries(who))} ${who.length === 1 ? 'helps' : 'help'}.` : `A job needs ${need}. No battery has that much.`, vars: { need }, table: table(left, helped, { good: who }) }
        }
        yield { at: 'done', say: 'All jobs are done. Return both numbers of each battery.', vars: {}, table: table(left, helped) }
        return left.map((c, i) => [helped[i], c])
      },
      code: {
        python: `
def after_all_jobs(charges, needs):
    left, helped = list(charges), [0] * len(charges)      #@ begin
    for need in needs:
        for i in range(len(left)):                        #@ look
            if left[i] >= need:                           #@ look
                left[i] -= need                           #@ help
                helped[i] += 1                            #@ help
    return [list(pair) for pair in zip(helped, left)]     #@ done
`,
        js: `
function afterAllJobs(charges, needs) {
  const left = [...charges], helped = charges.map(() => 0);   //@ begin
  for (const need of needs) {
    for (let i = 0; i < left.length; i++) {               //@ look
      if (left[i] >= need) {                              //@ look
        left[i] -= need;                                  //@ help
        helped[i]++;                                      //@ help
      }
    }
  }
  return left.map((charge, i) => [helped[i], charge]);    //@ done
}
`,
        java: `
class Solution {
  static int[][] afterAllJobs(int[] charges, int[] needs) {
    int n = charges.length;
    int[] left = charges.clone(), helped = new int[n];    //@ begin
    for (int need : needs) {
      for (int i = 0; i < n; i++) {                       //@ look
        if (left[i] >= need) {                            //@ look
          left[i] -= need;                                //@ help
          helped[i]++;                                    //@ help
        }
      }
    }
    int[][] answer = new int[n][];
    for (int i = 0; i < n; i++) answer[i] = new int[] {helped[i], left[i]};   //@ done
    return answer;                                        //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> afterAllJobs(const vector<int>& charges, const vector<int>& needs) {
  int n = charges.size();
  vector<int> left = charges, helped(n);                  //@ begin
  for (int need : needs) {
    for (int i = 0; i < n; i++) {                         //@ look
      if (left[i] >= need) {                              //@ look
        left[i] -= need;                                  //@ help
        helped[i]++;                                      //@ help
      }
    }
  }
  vector<vector<int>> answer;
  for (int i = 0; i < n; i++) answer.push_back({helped[i], left[i]});   //@ done
  return answer;                                          //@ done
}
`,
      },
    },
    {
      id: 'shelves-by-size',
      name: 'Shelves by size, each with two heaps',
      time: 'O((q + n log n) · log V)', space: 'O(n log V)',
      growth: false,
      cost: 'For q jobs, n batteries and charges up to V. Each job passes at most 31 shelves. Each battery goes down at most 30 times, and each time it costs a few moves in a heap.',
      idea: [
        'Put the batteries on shelves by size: 1 on the first shelf, 2 to 3 on the next one, then 4 to 7, 8 to 15 and so on. Each shelf keeps a note: how much everybody on it has given so far, and in how many jobs.',
        'A job belongs to a shelf as well. Everybody on a higher shelf is strong enough, so lower them all by the note. On the shelf of the job itself some are strong enough, so take the strongest as long as they are. Nobody on the lower shelves can help.',
        'Then look at the weakest of each shelf that gave something, and take away all that have sunk below its lower edge. Whoever was taken away gets a place on a lower shelf. A heap for the weakest and one for the strongest of each shelf show whom to take.',
      ],
      right: 'Who helps on the shelf of the job had less than twice the lower edge and gives at least this edge, so he leaves the shelf for good. Who sinks below an edge leaves it too. So each battery moves only downwards, at most once for each of the 31 shelves. When it comes to a shelf, subtract the note of this shelf beforehand, for it has given to none of those jobs there.',
      use: 'When values only fall and your language has heaps but no tree that can be cut.',
      views: { shelves: { type: 'grid', label: 'the shelves, the highest on top', look: 'table' }, table: TABLE },
      *steps({ charges, needs }) {
        const n = charges.length, left = [...charges], helped = charges.map(() => 0), top = Math.max(...[...charges, ...needs].map(shelfOf))
        const edge = (k) => (k ? 2 ** (k - 1) : 0), name = (k) => (k < 2 ? String(k) : `${edge(k)}-${2 ** k - 1}`)
        const shelf = left.map(shelfOf)
        const draw = (tone = {}) => {
          const rows = range(0, top + 1).reverse().map((k) => range(0, n).filter((i) => shelf[i] === k).sort((a, b) => left[a] - left[b] || a - b)), cells = {}
          for (const [name, list] of Object.entries(tone)) cells[name] = rows.flatMap((row, r) => row.flatMap((i, c) => (list.includes(i) ? [[r, c]] : [])))
          return { shelves: { left: range(0, top + 1).reverse().map(name), rows: rows.map((row) => range(0, n).map((c) => (row[c] === undefined ? '' : left[row[c]]))), tone: cells }, table: table(left, helped, tone) }
        }
        yield { at: 'build', say: 'Each battery goes to the shelf of its size. A shelf reaches from one power of two to just before the next.', vars: {}, ...draw() }
        for (const need of needs) {
          const own = shelfOf(need), here = range(0, n).filter((i) => shelf[i] === own && left[i] >= need), above = range(0, n).filter((i) => shelf[i] > own)
          for (const i of [...here, ...above]) { left[i] -= need; helped[i]++ }
          const fallen = [...here, ...above.filter((i) => left[i] < edge(shelf[i]))].sort((a, b) => a - b)
          yield { at: ['own', ...(here.length ? ['take'] : []), ...(own < 30 ? ['higher'] : []), ...(fallen.length > here.length ? ['sink'] : [])], say: `A need of ${need} belongs to shelf ${name(own)}. ${above.length ? `The shelves above give ${need} by their notes.` : 'Nobody stands above it.'} ${here.length ? `On the shelf itself ${batteries(here)} ${here.length === 1 ? 'helps' : 'help'}.` : 'On the shelf itself nobody is strong enough.'}`, vars: { need }, ...draw({ good: above.filter((i) => !fallen.includes(i)), pair: fallen }) }
          if (!fallen.length) continue
          for (const i of fallen) shelf[i] = shelfOf(left[i])
          yield { at: 'lower', say: `${big(batteries(fallen))} ${fallen.length === 1 ? 'no longer fits on its shelf and goes' : 'no longer fit on their shelves and go'} down to ${listed([...new Set(fallen.map((i) => shelf[i]))].sort((a, b) => b - a).map(name))}.`, vars: { need }, ...draw({ pair: fallen }) }
        }
        yield { at: 'read', say: 'Add the notes of its shelf to each battery. These are the two numbers.', vars: {}, ...draw() }
        return left.map((c, i) => [helped[i], c])
      },
      code: {
        python: `
from heapq import heappop, heappush

SHELVES = 31                     # shelf k holds the charges from 2^(k - 1) to 2^k - 1


def after_all_jobs(charges, needs):
    n = len(charges)
    weakest = [[] for _ in range(SHELVES)]
    strongest = [[] for _ in range(SHELVES)]
    given, jobs = [0] * SHELVES, [0] * SHELVES            # the note of each shelf
    shelf, mark, helped = [0] * n, [0] * n, [0] * n

    def place(i, charge, count):
        k = charge.bit_length()                           #@ build lower
        shelf[i] = k                                      #@ build lower
        mark[i] = charge + given[k]                       #@ build lower
        helped[i] = count - jobs[k]                       #@ build lower
        heappush(weakest[k], (mark[i], i))                #@ build lower
        heappush(strongest[k], (-mark[i], i))             #@ build lower

    for i, charge in enumerate(charges):
        place(i, charge, 0)                               #@ build
    for need in needs:
        own, fallen = need.bit_length(), []               #@ own
        heap = strongest[own]                             #@ own
        while heap:
            i = heap[0][1]
            if shelf[i] == own:
                charge = mark[i] - given[own]
                if charge < need:
                    break
                fallen.append((i, charge - need, helped[i] + jobs[own] + 1))   #@ take
                shelf[i] = -1                             #@ take
            heappop(heap)
        for k in range(own + 1, SHELVES):
            given[k] += need                              #@ higher
            jobs[k] += 1                                  #@ higher
            heap, edge = weakest[k], 1 << (k - 1)         #@ higher
            while heap:
                i = heap[0][1]
                if shelf[i] == k:
                    charge = mark[i] - given[k]
                    if charge >= edge:
                        break
                    fallen.append((i, charge, helped[i] + jobs[k]))   #@ sink
                    shelf[i] = -1                         #@ sink
                heappop(heap)
        for i, charge, count in fallen:
            place(i, charge, count)                       #@ lower
    return [[helped[i] + jobs[k], mark[i] - given[k]] for i, k in enumerate(shelf)]   #@ read
`,
        js: `
const SHELVES = 31;              // shelf k holds the charges from 2^(k - 1) to 2^k - 1

// The smallest key is on top
class Heap {
  constructor() {
    this.keys = [];
    this.ids = [];
  }

  push(key, id) {
    const { keys, ids } = this;
    let at = keys.length;
    keys.push(key);
    ids.push(id);
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (keys[up] <= key) break;
      keys[at] = keys[up];
      ids[at] = ids[up];
      at = up;
    }
    keys[at] = key;
    ids[at] = id;
  }

  pop() {
    const { keys, ids } = this;
    const key = keys.pop(), id = ids.pop(), size = keys.length;
    let at = 0;
    while (2 * at + 1 < size) {
      let down = 2 * at + 1;
      if (down + 1 < size && keys[down + 1] < keys[down]) down++;
      if (keys[down] >= key) break;
      keys[at] = keys[down];
      ids[at] = ids[down];
      at = down;
    }
    if (size > 0) [keys[at], ids[at]] = [key, id];
  }
}

function afterAllJobs(charges, needs) {
  const n = charges.length, sizeOf = (x) => (x === 0 ? 0 : 32 - Math.clz32(x));
  const weakest = Array.from({ length: SHELVES }, () => new Heap());
  const strongest = Array.from({ length: SHELVES }, () => new Heap());
  const given = Array(SHELVES).fill(0), jobs = Array(SHELVES).fill(0);   // the notes
  const shelf = Array(n).fill(0), mark = Array(n).fill(0), helped = Array(n).fill(0);

  function place(i, charge, count) {
    const k = sizeOf(charge);                             //@ build lower
    shelf[i] = k;                                         //@ build lower
    mark[i] = charge + given[k];                          //@ build lower
    helped[i] = count - jobs[k];                          //@ build lower
    weakest[k].push(mark[i], i);                          //@ build lower
    strongest[k].push(-mark[i], i);                       //@ build lower
  }

  for (let i = 0; i < n; i++) place(i, charges[i], 0);    //@ build
  for (const need of needs) {
    const own = sizeOf(need), fallen = [];                //@ own
    const heap = strongest[own];                          //@ own
    while (heap.ids.length > 0) {
      const i = heap.ids[0];
      if (shelf[i] === own) {
        const charge = mark[i] - given[own];
        if (charge < need) break;
        fallen.push([i, charge - need, helped[i] + jobs[own] + 1]);   //@ take
        shelf[i] = -1;                                    //@ take
      }
      heap.pop();
    }
    for (let k = own + 1; k < SHELVES; k++) {
      given[k] += need;                                   //@ higher
      jobs[k]++;                                          //@ higher
      const low = weakest[k], edge = 2 ** (k - 1);        //@ higher
      while (low.ids.length > 0) {
        const i = low.ids[0];
        if (shelf[i] === k) {
          const charge = mark[i] - given[k];
          if (charge >= edge) break;
          fallen.push([i, charge, helped[i] + jobs[k]]);  //@ sink
          shelf[i] = -1;                                  //@ sink
        }
        low.pop();
      }
    }
    for (const [i, charge, count] of fallen) place(i, charge, count);   //@ lower
  }
  return shelf.map((k, i) => [helped[i] + jobs[k], mark[i] - given[k]]);   //@ read
}
`,
        java: `
import java.util.ArrayList;
import java.util.PriorityQueue;

class Solution {
  static final int SHELVES = 31;   // shelf k holds the charges from 2^(k - 1) to 2^k - 1
  static PriorityQueue<long[]>[] weakest, strongest;
  static long[] given, mark;
  static int[] jobs, shelf, helped;

  static int sizeOf(int x) {
    return 32 - Integer.numberOfLeadingZeros(x);
  }

  static void place(int i, int charge, int count) {
    int k = sizeOf(charge);                               //@ build lower
    shelf[i] = k;                                         //@ build lower
    mark[i] = charge + given[k];                          //@ build lower
    helped[i] = count - jobs[k];                          //@ build lower
    weakest[k].add(new long[] {mark[i], i});              //@ build lower
    strongest[k].add(new long[] {-mark[i], i});           //@ build lower
  }

  @SuppressWarnings("unchecked")
  static int[][] afterAllJobs(int[] charges, int[] needs) {
    int n = charges.length;
    weakest = new PriorityQueue[SHELVES];
    strongest = new PriorityQueue[SHELVES];
    for (int k = 0; k < SHELVES; k++) {
      weakest[k] = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
      strongest[k] = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    }
    given = new long[SHELVES];     // the note of each shelf: how much, and in how many jobs
    jobs = new int[SHELVES];
    mark = new long[n];
    shelf = new int[n];
    helped = new int[n];
    for (int i = 0; i < n; i++) place(i, charges[i], 0);  //@ build
    for (int need : needs) {
      int own = sizeOf(need);                             //@ own
      ArrayList<int[]> fallen = new ArrayList<>();        //@ own
      PriorityQueue<long[]> heap = strongest[own];        //@ own
      while (!heap.isEmpty()) {
        int i = (int) heap.peek()[1];
        if (shelf[i] == own) {
          int charge = (int) (mark[i] - given[own]);
          if (charge < need) break;
          fallen.add(new int[] {i, charge - need, helped[i] + jobs[own] + 1});   //@ take
          shelf[i] = -1;                                  //@ take
        }
        heap.poll();
      }
      for (int k = own + 1; k < SHELVES; k++) {
        given[k] += need;                                 //@ higher
        jobs[k]++;                                        //@ higher
        PriorityQueue<long[]> low = weakest[k];           //@ higher
        while (!low.isEmpty()) {
          int i = (int) low.peek()[1];
          if (shelf[i] == k) {
            int charge = (int) (mark[i] - given[k]);
            if (charge >= 1 << (k - 1)) break;
            fallen.add(new int[] {i, charge, helped[i] + jobs[k]});   //@ sink
            shelf[i] = -1;                                //@ sink
          }
          low.poll();
        }
      }
      for (int[] battery : fallen) place(battery[0], battery[1], battery[2]);   //@ lower
    }
    int[][] answer = new int[n][];
    for (int i = 0; i < n; i++) {
      int k = shelf[i];                                   //@ read
      answer[i] = new int[] {helped[i] + jobs[k], (int) (mark[i] - given[k])};   //@ read
    }
    return answer;
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <vector>
using namespace std;

const int SHELVES = 31;          // shelf k holds the charges from 2^(k - 1) to 2^k - 1

int sizeOf(int x) {
  int size = 0;
  for (; x > 0; x >>= 1) size++;
  return size;
}

struct Fallen {
  int i, charge, count;
};

vector<vector<int>> afterAllJobs(const vector<int>& charges, const vector<int>& needs) {
  using Entry = pair<long long, int>;
  int n = charges.size();
  vector<priority_queue<Entry, vector<Entry>, greater<Entry>>> weakest(SHELVES);
  vector<priority_queue<Entry>> strongest(SHELVES);
  vector<long long> given(SHELVES), mark(n);   // the note of each shelf: how much,
  vector<int> jobs(SHELVES), shelf(n), helped(n);   // and in how many jobs

  auto place = [&](int i, int charge, int count) {
    int k = sizeOf(charge);                               //@ build lower
    shelf[i] = k;                                         //@ build lower
    mark[i] = charge + given[k];                          //@ build lower
    helped[i] = count - jobs[k];                          //@ build lower
    weakest[k].push({mark[i], i});                        //@ build lower
    strongest[k].push({mark[i], i});                      //@ build lower
  };

  for (int i = 0; i < n; i++) place(i, charges[i], 0);    //@ build
  vector<Fallen> fallen;
  for (int need : needs) {
    int own = sizeOf(need);                               //@ own
    auto& heap = strongest[own];                          //@ own
    fallen.clear();
    while (!heap.empty()) {
      int i = heap.top().second;
      if (shelf[i] == own) {
        int charge = mark[i] - given[own];
        if (charge < need) break;
        fallen.push_back({i, charge - need, helped[i] + jobs[own] + 1});   //@ take
        shelf[i] = -1;                                    //@ take
      }
      heap.pop();
    }
    for (int k = own + 1; k < SHELVES; k++) {
      given[k] += need;                                   //@ higher
      jobs[k]++;                                          //@ higher
      auto& low = weakest[k];                             //@ higher
      while (!low.empty()) {
        int i = low.top().second;
        if (shelf[i] == k) {
          int charge = mark[i] - given[k];
          if (charge >= 1 << (k - 1)) break;
          fallen.push_back({i, charge, helped[i] + jobs[k]});   //@ sink
          shelf[i] = -1;                                  //@ sink
        }
        low.pop();
      }
    }
    for (const Fallen& b : fallen) place(b.i, b.charge, b.count);   //@ lower
  }
  vector<vector<int>> answer;
  for (int i = 0; i < n; i++) {
    int k = shelf[i], left = mark[i] - given[k];          //@ read
    answer.push_back({helped[i] + jobs[k], left});        //@ read
  }
  return answer;
}
`,
      },
    },
    {
      id: 'tree-that-is-cut-and-joined',
      name: 'A tree that is cut and joined',
      time: 'O((q + n log V) · log n)', space: 'O(n)',
      growth: false,
      cost: 'For q jobs, n batteries and charges up to V. Each job takes a few cuts of about log n moves. And each battery that is put in anew has lost half of its charge, so that happens at most 30 times to each one.',
      idea: [
        'Keep the batteries in a search tree, sorted by charge. For a job cut the tree in two: the weaker ones and those that help. The second part gets a note at its top that says how much everybody below has given and in how many jobs. It is handed down only when somebody goes there.',
        'After that, some helpers may be weaker than some that did not help. Cut off those whose charge is below the need now, and put them one by one into the tree of the weaker ones. All others are still the strongest and are joined on top.',
        'Each node has a random rank, and the higher rank is on top. That keeps the tree flat, however the cuts come.',
      ],
      right: 'All who did not help are below the need. Helpers that still have at least the need stay above them, in the same order as before, because all have lost the same. Only the rest has to move. Such a battery had less than twice the need and gave the need, so it lost more than half. A charge up to a billion can be halved 30 times.',
      use: 'Whenever a whole range of a sorted collection changes in the same way. Unlike the shelves it does not mind values that grow again.',
      views: { tree: { type: 'tree', label: 'batteries sorted by charge, with the notes' }, table: TABLE },
      *steps({ charges, needs }) {
        const n = charges.length, nodes = charges.map((charge, id) => ({ id, charge, helped: 0, rank: RANKS[id % 10] + id / 100, owed: 0, jobs: 0, left: null, right: null }))
        let root = null
        for (const node of [...nodes].sort((a, b) => a.charge - b.charge || a.id - b.id)) root = join(root, node)
        const now = (roots) => { const left = Array(n), helped = Array(n), go = (node, owed, jobs) => { if (!node) return; left[node.id] = node.charge - owed; helped[node.id] = node.helped + jobs; go(node.left, owed + node.owed, jobs + node.jobs); go(node.right, owed + node.owed, jobs + node.jobs) }; roots.forEach((top) => go(top, 0, 0)); return [left, helped] }
        const draw = (tone = {}) => ({ tree: drawTree([root], tone), table: table(...now([root]), tone) })
        yield { at: 'build', say: 'Hang all batteries into a search tree, the weaker ones on the left. The ranks decide who is on top.', vars: {}, ...draw() }
        for (const need of needs) {
          const [left] = now([root]), who = range(0, n).filter((i) => left[i] >= need)
          const before = draw({ now: who })
          let [low, high] = cut(root, need)
          if (!high) {
            root = low
            yield { at: ['cut', 'join'], say: `A need of ${need}. The cut leaves nothing on the right, so nobody helps.`, vars: { need }, ...before }
            continue
          }
          yield { at: 'cut', say: `A need of ${need}. Cut off all with at least ${need}: ${batteries(who)}.`, vars: { need }, ...before }
          give(high, need, 1)
          const all = now([low, high]), only = walk(high).length === 1
          yield { at: 'note', say: only ? `This one gives ${need}.` : `All of them give ${need}. Only the top one is lowered, and its note keeps the rest for those below.`, vars: { need }, tree: drawTree([high], { good: who }), table: table(...all, { good: who }) }
          const [mixed, rest] = cut(high, need), moved = mixed ? walk(mixed).map(({ node }) => node.id) : []
          const todo = [mixed]
          while (todo.length) {
            const node = todo.pop()
            if (!node) continue
            settle(node)
            todo.push(node.left, node.right)
            node.left = node.right = null
            const [a, b] = cut(low, node.charge)
            low = join(join(a, node), b)
          }
          root = join(low, rest)
          yield { at: ['again', ...(moved.length ? ['move'] : []), 'join'], say: `${moved.length ? `${big(batteries(moved.sort((a, b) => a - b)))} ${moved.length === 1 ? 'is' : 'are'} below ${need} now and ${moved.length === 1 ? 'gets a new place' : 'get new places'}.` : `All of them still have at least ${need}, so the order stays.`}`, vars: { need }, ...draw({ pair: moved, good: who.filter((i) => !moved.includes(i)) }) }
        }
        const [left, helped] = now([root])
        yield { at: 'read', say: 'Hand down all notes that are left and read the numbers of each battery.', vars: {}, ...draw() }
        return left.map((c, i) => [helped[i], c])
      },
      code: {
        python: `
from random import random


class Node:
    def __init__(self, place, charge):
        self.place, self.charge, self.helped = place, charge, 0
        self.left = self.right = None
        self.rank = random()
        self.owed = self.jobs = 0              # the note for everybody below


def give(node, need, count):
    if node:
        node.charge -= need
        node.helped += count
        node.owed += need
        node.jobs += count


def settle(node):
    if node.jobs:
        give(node.left, node.owed, node.jobs)
        give(node.right, node.owed, node.jobs)
        node.owed = node.jobs = 0


def cut(node, limit):
    """All below the limit, and all others."""
    if not node:
        return None, None
    settle(node)
    if node.charge < limit:
        node.right, rest = cut(node.right, limit)
        return node, rest
    low, node.left = cut(node.left, limit)
    return low, node


def join(low, high):
    if not low or not high:
        return low or high
    if low.rank > high.rank:
        settle(low)
        low.right = join(low.right, high)
        return low
    settle(high)
    high.left = join(low, high.left)
    return high


def move(node, low):
    """Put all batteries below this node into the tree of the weaker ones."""
    if not node:
        return low
    settle(node)
    left, right = node.left, node.right                   #@ move
    node.left = node.right = None                         #@ move
    a, b = cut(low, node.charge)                          #@ move
    low = join(join(a, node), b)                          #@ move
    return move(right, move(left, low))


def read(node, answer):
    if node:
        settle(node)                                      #@ read
        answer[node.place] = [node.helped, node.charge]   #@ read
        read(node.left, answer)
        read(node.right, answer)


def after_all_jobs(charges, needs):
    tree, answer = None, [None] * len(charges)
    for i in sorted(range(len(charges)), key=lambda i: charges[i]):
        tree = join(tree, Node(i, charges[i]))            #@ build
    for need in needs:
        low, high = cut(tree, need)                       #@ cut
        if high:
            give(high, need, 1)                           #@ note
            mixed, high = cut(high, need)                 #@ again
            low = move(mixed, low)                        #@ again
        tree = join(low, high)                            #@ join
    read(tree, answer)                                    #@ read
    return answer
`,
        js: `
function afterAllJobs(charges, needs) {
  // owed and jobs are the note for everybody below
  const nodeOf = (place) => ({
    place, charge: charges[place], helped: 0, owed: 0, jobs: 0,
    left: null, right: null, rank: Math.random(),
  });

  function give(node, need, count) {
    if (!node) return;
    node.charge -= need;
    node.helped += count;
    node.owed += need;
    node.jobs += count;
  }

  function settle(node) {
    if (!node.jobs) return;
    give(node.left, node.owed, node.jobs);
    give(node.right, node.owed, node.jobs);
    node.owed = node.jobs = 0;
  }

  // All below the limit, and all others
  function cut(node, limit) {
    if (!node) return [null, null];
    settle(node);
    const weak = node.charge < limit;
    const [low, high] = cut(weak ? node.right : node.left, limit);
    if (weak) node.right = low; else node.left = high;
    return weak ? [node, high] : [low, node];
  }

  function join(low, high) {
    if (!low || !high) return low || high;
    if (low.rank > high.rank) {
      settle(low);
      low.right = join(low.right, high);
      return low;
    }
    settle(high);
    high.left = join(low, high.left);
    return high;
  }

  // Put all batteries below this node into the tree of the weaker ones
  function move(node, low) {
    if (!node) return low;
    settle(node);
    const { left, right } = node;                         //@ move
    node.left = node.right = null;                        //@ move
    const [a, b] = cut(low, node.charge);                 //@ move
    return move(right, move(left, join(join(a, node), b)));   //@ move
  }

  const answer = charges.map(() => null);
  function read(node) {
    if (!node) return;
    settle(node);                                         //@ read
    answer[node.place] = [node.helped, node.charge];      //@ read
    read(node.left);
    read(node.right);
  }

  const order = charges.map((_, i) => i).sort((a, b) => charges[a] - charges[b]);
  let tree = null;
  for (const i of order) tree = join(tree, nodeOf(i));    //@ build
  for (const need of needs) {
    let [low, high] = cut(tree, need), mixed;             //@ cut
    if (high) {
      give(high, need, 1);                                //@ note
      [mixed, high] = cut(high, need);                    //@ again
      low = move(mixed, low);                             //@ again
    }
    tree = join(low, high);                               //@ join
  }
  read(tree);                                             //@ read
  return answer;
}
`,
        java: `
import java.util.Arrays;
import java.util.Random;

class Node {
  static Random random = new Random();
  int place, charge, helped = 0, rank = random.nextInt();
  int owed = 0, jobs = 0;                      // the note for everybody below
  Node left, right;

  void give(int need, int count) {
    charge -= need;
    helped += count;
    owed += need;
    jobs += count;
  }

  void settle() {
    if (left != null) left.give(owed, jobs);
    if (right != null) right.give(owed, jobs);
    owed = jobs = 0;
  }

  // All below the limit, and all others
  static Node[] cut(Node node, int limit) {
    if (node == null) return new Node[2];
    node.settle();
    boolean weak = node.charge < limit;
    Node[] parts = cut(weak ? node.right : node.left, limit);
    if (weak) node.right = parts[0];
    else node.left = parts[1];
    parts[weak ? 0 : 1] = node;
    return parts;
  }

  static Node join(Node low, Node high) {
    if (low == null || high == null) return low == null ? high : low;
    if (low.rank > high.rank) {
      low.settle();
      low.right = join(low.right, high);
      return low;
    }
    high.settle();
    high.left = join(low, high.left);
    return high;
  }

  // Put all batteries below this node into the tree of the weaker ones
  static Node move(Node node, Node low) {
    if (node == null) return low;
    node.settle();
    Node left = node.left, right = node.right;            //@ move
    node.left = node.right = null;                        //@ move
    Node[] sides = cut(low, node.charge);                 //@ move
    return move(right, move(left, join(join(sides[0], node), sides[1])));   //@ move
  }

  static void read(Node node, int[][] answer) {
    if (node == null) return;
    node.settle();                                        //@ read
    answer[node.place] = new int[] {node.helped, node.charge};   //@ read
    read(node.left, answer);
    read(node.right, answer);
  }
}

class Solution {
  static int[][] afterAllJobs(int[] charges, int[] needs) {
    Node[] order = new Node[charges.length];
    for (int i = 0; i < order.length; i++) {
      order[i] = new Node();
      order[i].place = i;
      order[i].charge = charges[i];
    }
    Arrays.sort(order, (a, b) -> Integer.compare(a.charge, b.charge));
    Node tree = null;
    for (Node node : order) tree = Node.join(tree, node); //@ build
    for (int need : needs) {
      Node[] parts = Node.cut(tree, need);                //@ cut
      if (parts[1] != null) {
        parts[1].give(need, 1);                           //@ note
        Node[] again = Node.cut(parts[1], need);          //@ again
        parts = new Node[] {Node.move(again[0], parts[0]), again[1]};   //@ again
      }
      tree = Node.join(parts[0], parts[1]);               //@ join
    }
    int[][] answer = new int[order.length][];
    Node.read(tree, answer);                              //@ read
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <random>
#include <vector>
using namespace std;

struct Node {
  int place, charge;
  unsigned rank;
  int helped = 0, owed = 0, jobs = 0;          // owed, jobs: the note for everybody below
  Node *left = nullptr, *right = nullptr;

  void give(int need, int count) {
    charge -= need;
    helped += count;
    owed += need;
    jobs += count;
  }

  void settle() {
    if (left) left->give(owed, jobs);
    if (right) right->give(owed, jobs);
    owed = jobs = 0;
  }
};

// All below the limit go into low, all others into high
void cut(Node* node, int limit, Node*& low, Node*& high) {
  if (!node) {
    low = high = nullptr;
    return;
  }
  node->settle();
  if (node->charge < limit) {
    cut(node->right, limit, node->right, high);
    low = node;
  } else {
    cut(node->left, limit, low, node->left);
    high = node;
  }
}

Node* join(Node* low, Node* high) {
  if (!low || !high) return low ? low : high;
  (low->rank > high->rank ? low : high)->settle();
  if (low->rank > high->rank) {
    low->right = join(low->right, high);
    return low;
  }
  high->left = join(low, high->left);
  return high;
}

// Put all batteries below this node into the tree of the weaker ones
Node* move(Node* node, Node* low) {
  if (!node) return low;
  node->settle();
  Node *left = node->left, *right = node->right, *a, *b;  //@ move
  node->left = node->right = nullptr;                     //@ move
  cut(low, node->charge, a, b);                           //@ move
  return move(right, move(left, join(join(a, node), b))); //@ move
}

void read(Node* node, vector<vector<int>>& answer) {
  if (!node) return;
  node->settle();                                         //@ read
  answer[node->place] = {node->helped, node->charge};     //@ read
  read(node->left, answer);
  read(node->right, answer);
}

vector<vector<int>> afterAllJobs(const vector<int>& charges, const vector<int>& needs) {
  mt19937 random(20270102);
  vector<Node> nodes;
  for (int c : charges) nodes.push_back({(int)nodes.size(), c, (unsigned)random()});
  sort(nodes.begin(), nodes.end(), [](auto& a, auto& b) { return a.charge < b.charge; });
  Node *tree = nullptr, *low, *high, *mixed;
  for (Node& node : nodes) tree = join(tree, &node);      //@ build
  for (int need : needs) {
    cut(tree, need, low, high);                           //@ cut
    if (high) {
      high->give(need, 1);                                //@ note
      cut(high, need, mixed, high);                       //@ again
      low = move(mixed, low);                             //@ again
    }
    tree = join(low, high);                               //@ join
  }
  vector<vector<int>> answer(nodes.size());
  read(tree, answer);                                     //@ read
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Needs more than the job takes',
      js: `
function afterAllJobs(charges, needs) {
  const left = [...charges], helped = charges.map(() => 0);
  for (const need of needs) {
    for (let i = 0; i < left.length; i++) if (left[i] > need) { left[i] -= need; helped[i]++; }
  }
  return left.map((charge, i) => [helped[i], charge]);
}
`,
    },
    {
      name: 'Sorts once and leaves it at that',
      js: `
function afterAllJobs(charges, needs) {
  const order = charges.map((_, i) => i).sort((a, b) => charges[a] - charges[b]);
  const left = [...charges], helped = charges.map(() => 0);
  for (const need of needs) {
    let low = 0, high = order.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (left[order[middle]] >= need) high = middle; else low = middle + 1;
    }
    for (let k = low; k < order.length; k++) if (left[order[k]] >= need) { left[order[k]] -= need; helped[order[k]]++; }
  }
  return left.map((charge, i) => [helped[i], charge]);
}
`,
    },
    {
      name: 'Takes only the strongest battery',
      js: `
function afterAllJobs(charges, needs) {
  const left = [...charges], helped = charges.map(() => 0);
  for (const need of needs) {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (left[i] > left[best]) best = i;
    if (left[best] >= need) { left[best] -= need; helped[best]++; }
  }
  return left.map((charge, i) => [helped[i], charge]);
}
`,
    },
    {
      name: 'Returns the batteries sorted by charge',
      js: `
function afterAllJobs(charges, needs) {
  const left = [...charges].sort((a, b) => a - b), helped = charges.map(() => 0);
  for (const need of needs) {
    for (let i = 0; i < left.length; i++) if (left[i] >= need) { left[i] -= need; helped[i]++; }
  }
  return left.map((charge, i) => [helped[i], charge]);
}
`,
    },
    {
      name: 'Lets weak batteries give their rest',
      js: `
function afterAllJobs(charges, needs) {
  const left = [...charges], helped = charges.map(() => 0);
  for (const need of needs) {
    for (let i = 0; i < left.length; i++) {
      if (left[i] >= need) helped[i]++;
      left[i] = Math.max(0, left[i] - need);
    }
  }
  return left.map((charge, i) => [helped[i], charge]);
}
`,
    },
    { name: 'Moves only the weakest one of a shelf', js: shelves({ falls: 'list.sort((a, b) => mark[a] - mark[b]).slice(0, 1).filter((i) => charge(i) < edge)' }) },
    { name: 'Forgets the note of the new shelf', js: shelves({ home: 'mark[i] = now + given[k]; helped[i] = count;' }) },
  ],
  mistakes: [
    { title: 'Sorting once', text: 'After a job the helpers are weaker, and some of them now belong between those that did not help. Whoever goes on searching in the old order finds a wrong border.', wrong: 'Sorts once and leaves it at that', shows: { charges: [8, 4, 1, 9], needs: [7, 3, 2] } },
    { title: 'Asking for more than the need', text: 'A battery with exactly the need helps and is empty then. So the cut has to put equal charges on the side of the helpers.', wrong: 'Needs more than the job takes', shows: { charges: [6], needs: [6, 1] } },
    { title: 'Moving one battery and no more', text: 'One job can push many batteries below the edge of their shelf. Look at the weakest one again and again until it may stay.', wrong: 'Moves only the weakest one of a shelf', shows: { charges: [9, 8, 15, 10], needs: [3, 7] } },
    { title: 'Inheriting jobs of others', text: 'The note of a shelf or branch tells what its batteries have done together. Who joins later was not there. So take the note off beforehand, and it is right again when it is added at the end.', wrong: 'Forgets the note of the new shelf', shows: { charges: [7, 14, 30], needs: [1, 2, 9, 3] } },
  ],
  questions: [
    { q: 'How often can one battery be moved?', a: 'In the tree it is moved only when it had less than twice the need and has given the need. Then it has lost more than half. A billion can be halved 30 times before it is below 1, so 50,000 batteries make at most 1.5 million moves, however many jobs there are.' },
    { q: 'Why is one heap for each shelf not enough?', a: 'On the shelf of the job the strongest ones leave, and on the shelves above the weakest ones. So each shelf gives away at both ends. A battery stands in both heaps, and when it has left, its second entry is thrown away as soon as it comes to the top.' },
    { q: 'What if some jobs charged the batteries again?', a: 'Then a battery could go up and down without end, and nothing would limit the number of moves. If a job charges all batteries above some limit, the tree still works, for they keep their order. The shelves do not.' },
  ],
  related: ['join-sets-that-overlap', 'turn-round-any-stretch-many-times', 'rank-and-k-th-in-a-growing-set', 'search-tree-with-all-its-versions'],
}
