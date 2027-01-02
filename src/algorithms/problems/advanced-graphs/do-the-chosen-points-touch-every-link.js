const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const name = ([a, b]) => `${a}–${b}`
const count = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const ends = ([a, b]) => [...new Set([a, b])]
// Sample 1: seven corners of a small town
const SPOTS = { '0,1;1,4;4,3;3,0;2,1;5,4;4,3;2,5;6,3': [[1.5, 0], [3, 0], [4.5, 0], [1.5, 1.3], [3, 1.3], [4.5, 1.3], [0, 1.3]] }
const mapOf = (corners, streets, bins) => {
  const pos = SPOTS[streets.join(';')]
  return (tone = {}, paths = {}) => ({ nodes: upTo(corners), edges: streets, ...(pos?.length === corners ? { pos } : {}), tone: { ...tone, kept: bins.filter((c) => !Object.values(tone).flat().includes(c)) }, paths })
}
const TOWN = { type: 'graph', label: 'violet corners have a bin' }

export default {
  rank: 17004,
  title: 'Streets without a litter bin',
  known: ['checking a vertex cover'],
  also: ['is this a vertex cover', 'verify a vertex cover', 'links that no chosen point touches'],
  level: 'easy',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'is-it-right', 'graph-search': 'neighbours' },
  tags: ['graph', 'hash set'],
  topics: ['graphs', 'arrays'],
  about: 'The new litter bins stand at street corners. Which streets have none, neither at one end nor at the other?',

  task: [
    'A town has set up litter bins at some street corners. There are `corners` corners, numbered from 0. Each entry `[a, b]` of `streets` is a street between the corners `a` and `b`, and `bins` lists the corners with a bin.',
    'A street is served if there is a bin **at one of its two ends** or at both. Some streets go round a block and come back to the same corner, such as `[2, 2]`. They have only this one corner.',
    'Return all streets that are not served, in the same order and written in the same way as in `streets`. Two corners can be joined by more than one street. Then each of these streets stands in the list for itself.',
  ],
  call: {
    name: 'streetsWithoutBin',
    takes: {
      corners: { type: 'int', label: 'Corners', min: 1, max: 100000, most: 8 },
      streets: { type: 'int[][]', label: 'Streets', min: 0, max: 99999, least: 0, upTo: 200000, most: 11 },
      bins: { type: 'int[]', label: 'Corners with a bin', min: 0, max: 99999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int[][]',
    valid({ corners, streets, bins }) {
      if (streets.some((s) => s.length !== 2)) return 'Each street needs two corners, such as [0, 3].'
      const far = streets.flat().find((c) => c >= corners) ?? bins.find((c) => c >= corners)
      if (far !== undefined) return `There is no corner ${far}. With ${count(corners, 'corner')} the last one is ${corners - 1}.`
      if (new Set(bins).size < bins.length) return 'Name each corner with a bin only once.'
    },
  },
  examples: [
    { in: { corners: 7, streets: [[0, 1], [1, 4], [4, 3], [3, 0], [2, 1], [5, 4], [4, 3], [2, 5], [6, 3]], bins: [2, 0, 5] }, out: [[1, 4], [4, 3], [4, 3], [6, 3]], why: 'None of the corners 1, 3, 4 and 6 has a bin. There are two streets between 4 and 3, so this pair is in the answer twice.' },
    { in: { corners: 5, streets: [[3, 1], [1, 0], [4, 3]], bins: [1, 3] }, out: [], why: 'Every street has a bin at one end at least. Corner 2 has no street, so it does not matter that there is no bin.' },
    { in: { corners: 4, streets: [[2, 2], [0, 3], [1, 2], [0, 0]], bins: [0, 1] }, out: [[2, 2]], why: 'The street [2, 2] begins and ends at corner 2, and there is no bin. The street [0, 0] has one.' },
  ],
  limits: [
    { is: '1 to 100,000 corners', so: 'Corner 0 is a corner like any other. Take care that it does not count as "nothing found".' },
    { is: '0 to 200,000 streets', so: 'You have to look at each street. So a look must not take long.' },
    { is: '0 to 100,000 bins', so: 'If you search this list for each end of each street, that is up to 40 billion comparisons.' },
  ],
  hints: [
    'For one street you need to know two things only: is there a bin at the first corner, and is there one at the second?',
    'Searching the list of bins each time takes long. How could you prepare this list so that one look answers the question for a corner?',
    'The corners are numbered from 0 on without gaps. So a row with one yes or no for each corner is enough.',
  ],
  asks: {
    views: { town: TOWN },
    *steps({ corners, streets, bins }) {
      const draw = mapOf(corners, streets, bins), open = streets.filter(([a, b]) => !bins.includes(a) && !bins.includes(b))
      yield { say: 'Seven corners and nine streets. There are bins at the corners 0, 2 and 5.', town: draw() }
      yield { say: 'The street 0–1 has a bin at one end. That is enough.', town: draw({}, { good: [[0, 1]] }) }
      yield { say: 'The street 1–4 has none, neither at 1 nor at 4. It belongs to the answer.', town: draw({ bad: [1, 4] }, { bad: [[1, 4]] }) }
      yield { say: 'The red streets have no bin. There are two between 4 and 3, so the answer has four entries.', town: draw({}, { bad: open }) }
    },
  },
  hidden: [
    { name: 'No street at all', in: { corners: 1, streets: [], bins: [] }, breaks: 'Code that takes a first street or a first bin for granted.' },
    { name: 'The town has no bins yet', in: { corners: 4, streets: [[1, 3], [3, 0], [0, 2]], bins: [] }, breaks: 'Code that expects a bin somewhere. All three streets are in the answer.', catches: ['Stops at the first street without a bin'] },
    { name: 'Only corner 0 has a bin', in: { corners: 5, streets: [[0, 4], [2, 0], [3, 1], [0, 1]], bins: [0] }, breaks: 'Treating corner 0 as "nothing found". The bin there serves three streets.', catches: ['Takes corner 0 for nothing found', 'Demands a bin at both ends'] },
    { name: 'The bin is always at the second corner', in: { corners: 6, streets: [[0, 3], [1, 4], [2, 3], [5, 4]], bins: [4, 3] }, breaks: 'Looking at the first corner only. Every street is served from its other end.', catches: ['Looks only at the first corner', 'Demands a bin at both ends'] },
    { name: 'Bins far away from the streets', in: { corners: 8, streets: [[0, 1], [2, 7], [1, 2]], bins: [7, 6, 5] }, breaks: 'Mixing up the place in the list with the corner. The list has the places 0, 1 and 2, but it names other corners.', catches: ['Marks the places in the list'] },
    { name: 'Three streets side by side', in: { corners: 4, streets: [[3, 2], [2, 3], [3, 2], [1, 0]], bins: [1] }, breaks: 'Putting the answer into a set. Three streets join 2 and 3, and all three have no bin.', catches: ['Leaves out streets that are not new'] },
    { name: 'Round the block', in: { corners: 5, streets: [[4, 4], [0, 0], [3, 3], [1, 0], [4, 4]], bins: [3] }, breaks: 'Leaving out streets that come back to their corner. They can be without a bin like any other street.', catches: ['Leaves out streets round a block', 'Leaves out streets that are not new'] },
    { name: 'Largest size, many bins', size: 100000, make: (r, n) => manyBins(r, n), want: ({ streets }) => streets.filter(([a, b]) => a % 10 === 0 && b % 10 === 0), breaks: 'Searching the list for each end of a street. There are 90,000 bins and 200,000 streets.', catches: ['search-the-bins', 'Looks only at the first corner'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => town(r, n, 2 * n, Math.floor(0.85 * n)), breaks: 'Mixing up numbers somewhere between 0 and 99,999.', catches: ['search-the-bins: js, python, cpp', 'Marks the places in the list', 'Demands a bin at both ends'], near: ['search-the-bins: java'] },
    { name: 'Largest size, a bin at every corner', size: 100000, make: (r, n) => ({ ...town(r, n, 2 * n, 0), bins: r.shuffle(upTo(n)) }), want: () => [], breaks: 'Searching the list for each end of a street. Each corner is somewhere in it, on average in the middle.', catches: ['search-the-bins: js, python, cpp'], near: ['search-the-bins: java'] },
  ],
  random(r, n) {
    const corners = n ?? r.int(1, 8)
    return town(r, corners, n ? 2 * n : r.int(0, 10), n ? n >> 1 : r.int(0, Math.ceil(corners / 2)))
  },
  worst: (n) => ({ corners: n, streets: upTo(2 * n).map((i) => [i % 2, (i >> 1) % 2]), bins: upTo(Math.max(0, n - 2)).map((c) => c + 2) }),

  approaches: [
    {
      id: 'search-the-bins',
      name: 'Search the list of bins for each street',
      time: 'O(n · m)', space: 'O(1)',
      cost: 'For each of the m streets you go through up to n bins, once for each end. With 200,000 streets and 100,000 bins that can be 40 billion comparisons.',
      idea: [
        'Take street after street. Go through the list of bins and look whether it names the first corner. If not, go through it again for the second corner.',
        'If neither is there, write the street down.',
      ],
      right: 'This is the sentence of the task, word for word: a street is not served if no bin is at its first corner and none at its second. Every street is looked at once and in the given order.',
      use: 'When there are only a few bins. Ten comparisons are faster than any preparation.',
      views: { town: TOWN, open: { type: 'row', index: false, label: 'streets without a bin' } },
      *steps({ corners, streets, bins }) {
        const draw = mapOf(corners, streets, bins), open = []
        if (!streets.length) yield { at: [], say: 'There is no street.', vars: {}, town: draw(), open: { cells: [] } }
        for (const [a, b] of streets) {
          const one = bins.indexOf(a), two = bins.indexOf(b), none = one < 0 && two < 0, street = [a, b]
          const say = one >= 0 ? `Street ${name(street)}: corner ${a} is in the list, after ${count(one + 1, 'look')}.` : a === b ? `Street ${name(street)}: it has only corner ${a}, and that is not in the list.` : two >= 0 ? `Street ${name(street)}: ${a} is not in the list, but ${b} is.` : `Street ${name(street)}: neither ${a} nor ${b} is in the list.`
          if (none) open.push(street)
          yield { at: none ? ['look', 'none'] : 'look', say, vars: { a, b }, town: draw({ [none ? 'bad' : 'now']: ends(street).filter((c) => !bins.includes(c)) }, { bad: none ? [street] : [], good: none ? [] : [street] }), open: { cells: open.map(name), tone: none ? { now: [open.length - 1] } : {} } }
        }
        yield { at: 'end', say: open.length ? `${count(open.length, 'street')} without a bin.` : 'No street is without a bin, so the list stays empty.', vars: {}, town: draw({}, { bad: open }), open: { cells: open.map(name) } }
        return open
      },
      code: {
        python: `
def streets_without_bin(corners, streets, bins):
    open_streets = []
    for a, b in streets:
        if a not in bins and b not in bins:       #@ look
            open_streets.append([a, b])           #@ none
    return open_streets                           #@ end
`,
        js: `
function streetsWithoutBin(corners, streets, bins) {
  const open = [];
  for (const [a, b] of streets) {
    if (!bins.includes(a) && !bins.includes(b)) {   //@ look
      open.push([a, b]);                          //@ none
    }
  }
  return open;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean has(int[] bins, int corner) {
    for (int bin : bins) if (bin == corner) return true;
    return false;
  }

  static int[][] streetsWithoutBin(int corners, int[][] streets, int[] bins) {
    List<int[]> open = new ArrayList<>();
    for (int[] street : streets) {
      if (!has(bins, street[0]) && !has(bins, street[1])) {   //@ look
        open.add(street);                         //@ none
      }
    }
    return open.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool has(const vector<int>& bins, int corner) {
  return find(bins.begin(), bins.end(), corner) != bins.end();
}

vector<vector<int>> streetsWithoutBin(int corners, const vector<vector<int>>& streets,
                                      const vector<int>& bins) {
  vector<vector<int>> open;
  for (const auto& street : streets) {
    if (!has(bins, street[0]) && !has(bins, street[1])) {   //@ look
      open.push_back(street);                     //@ none
    }
  }
  return open;                                    //@ end
}
`,
      },
    },
    {
      id: 'mark-the-corners',
      name: 'Mark the corners with a bin first',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'The n corners get a mark each, and for the m streets there are two looks each. For the largest input that is about half a million small steps.',
      idea: [
        'Make a row with one place for each corner, and write "no" everywhere. Then go through the list of bins **once** and write "yes" at each corner it names.',
        'Now each street needs two looks into this row. If both say "no", it belongs to the answer.',
      ],
      right: 'After the first loop the row says "yes" at exactly the corners that the list names. So the two looks give the same answer as two searches in the list. The streets are read in their order and written down as they are, so the order is right too, and doubles stay.',
      use: 'Always when things are numbered from 0 without gaps. If they have names or large numbers, a set does the same.',
      views: { town: TOWN, open: { type: 'row', index: false, label: 'streets without a bin' } },
      *steps({ corners, streets, bins }) {
        const draw = mapOf(corners, streets, bins), open = []
        yield { at: 'mark', say: bins.length ? `The list of bins is read once. ${bins.length > 1 ? `The ${bins.length} corners` : 'The corner'} with a bin ${bins.length > 1 ? 'get' : 'gets'} a mark.` : 'The list of bins is empty, so no corner gets a mark.', vars: {}, town: draw(), open: { cells: [] } }
        for (const [a, b] of streets) {
          const has = [a, b].filter((c) => bins.includes(c)), none = !has.length, street = [a, b]
          if (none) open.push(street)
          const say = none ? `Street ${name(street)}: ${a === b ? `its only corner ${a} has no mark` : `no mark at ${a}, no mark at ${b}`}. It goes into the answer.` : `Street ${name(street)}: there is a mark at ${[...new Set(has)].join(' and at ')}.`
          yield { at: none ? ['look', 'none'] : 'look', say, vars: { a, b }, town: draw({ [none ? 'bad' : 'now']: ends(street).filter((c) => !bins.includes(c)) }, { bad: none ? [street] : [], good: none ? [] : [street] }), open: { cells: open.map(name), tone: none ? { now: [open.length - 1] } : {} } }
        }
        yield { at: 'end', say: open.length ? `All streets are read. ${count(open.length, 'street')} without a bin.` : 'All streets are read, and none is without a bin.', vars: {}, town: draw({}, { bad: open }), open: { cells: open.map(name) } }
        return open
      },
      code: {
        python: `
def streets_without_bin(corners, streets, bins):
    has_bin = [False] * corners
    for corner in bins:
        has_bin[corner] = True                    #@ mark
    open_streets = []
    for a, b in streets:
        if not has_bin[a] and not has_bin[b]:     #@ look
            open_streets.append([a, b])           #@ none
    return open_streets                           #@ end
`,
        js: `
function streetsWithoutBin(corners, streets, bins) {
  const hasBin = Array(corners).fill(false);
  for (const corner of bins) hasBin[corner] = true;   //@ mark
  const open = [];
  for (const [a, b] of streets) {
    if (!hasBin[a] && !hasBin[b]) {               //@ look
      open.push([a, b]);                          //@ none
    }
  }
  return open;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] streetsWithoutBin(int corners, int[][] streets, int[] bins) {
    boolean[] hasBin = new boolean[corners];
    for (int corner : bins) hasBin[corner] = true;   //@ mark
    List<int[]> open = new ArrayList<>();
    for (int[] street : streets) {
      if (!hasBin[street[0]] && !hasBin[street[1]]) {   //@ look
        open.add(street);                         //@ none
      }
    }
    return open.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> streetsWithoutBin(int corners, const vector<vector<int>>& streets,
                                      const vector<int>& bins) {
  vector<bool> hasBin(corners, false);
  for (int corner : bins) hasBin[corner] = true;   //@ mark
  vector<vector<int>> open;
  for (const auto& street : streets) {
    if (!hasBin[street[0]] && !hasBin[street[1]]) {   //@ look
      open.push_back(street);                     //@ none
    }
  }
  return open;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes corner 0 for nothing found', js: townWith({ has: 'Boolean(found.get(c))' }) },
    { name: 'Demands a bin at both ends', js: townWith({ open: '!has(a) || !has(b)' }) },
    { name: 'Looks only at the first corner', js: townWith({ open: '!has(a)' }) },
    { name: 'Leaves out streets that are not new', js: townWith({ end: 'open.filter((s) => !seen.has(s.join()) && seen.add(s.join()))' }) },
    { name: 'Leaves out streets round a block', js: townWith({ open: 'a !== b && !has(a) && !has(b)' }) },
    { name: 'Marks the places in the list', js: townWith({ has: 'c < bins.length' }) },
    { name: 'Stops at the first street without a bin', js: townWith({ end: 'open.slice(0, 1)' }) },
  ],
  mistakes: [
    { title: 'Corner 0 counts as nothing', text: 'A search that returns the corner it found returns 0 for corner 0, and in many languages 0 also means "no". Ask whether something is there, and do not use the number itself as a yes or no.', wrong: 'Takes corner 0 for nothing found', shows: { corners: 3, streets: [[0, 2], [1, 2]], bins: [0] } },
    { title: 'Mixing up "and" with "or"', text: 'A street is served if there is a bin at one end **or** at the other. Turned round that becomes: it is not served if there is none at the first **and** none at the second. Whoever writes "or" here asks for two bins.', wrong: 'Demands a bin at both ends', shows: { corners: 2, streets: [[1, 0]], bins: [1] } },
    { title: 'Putting the answer into a set', text: 'A set seems tidy, but it drops the second street between the same two corners. The task wants every street that is not served, and in the order of the input. A list keeps both.', wrong: 'Leaves out streets that are not new', shows: { corners: 3, streets: [[1, 2], [1, 2], [0, 1]], bins: [0] } },
  ],
  questions: [
    { q: 'How many bins does the town need at least?', a: 'That is a very hard question for a large town. Every street needs a bin at one end, and no quick way is known to find the smallest number. Only in special cases, such as a town whose corners split into two camps, can it be found quickly.' },
    { q: 'Why is checking easy when finding is hard?', a: 'To check, you look at each street once. To find the best places you would have to compare very many choices of corners. Many problems are like this, and those where a given answer can be checked quickly have a name of their own, NP.' },
    { q: 'Is a row of yes and no better than a set?', a: 'Here it is, as the corners are numbered from 0 on. A look into a row is faster than one into a set, and it needs less memory. With street names instead of numbers, take the set.' },
    { q: 'What if bins are added one after the other?', a: 'Keep a list of its streets for each corner and a mark for each street that is served. A new bin then touches only the streets of its own corner, and each street becomes served once.' },
  ],
  related: ['fewest-points-that-touch-all-links', 'does-everybody-know-everybody', 'is-there-a-way-between-two-points'],
}

function town(r, corners, streets, bins) {
  return { corners, streets: r.list(streets, () => [r.int(0, corners - 1), r.int(0, corners - 1)]), bins: r.shuffle(upTo(corners)).slice(0, bins) }
}
/** A bin at every corner but each tenth. The streets lead from those without to others that stand at the end of the list. */
function manyBins(r, n) {
  const bins = upTo(n).filter((c) => c % 10), free = Math.ceil(n / 10), last = Math.max(1, Math.floor(n / 100))
  return { corners: n, streets: r.list(2 * n, () => [10 * r.int(0, free - 1), n - r.int(1, last)]), bins }
}
// The quick way with one thing changed, for the answers that are wrong
function townWith({ has = 'found.has(c)', open = '!has(a) && !has(b)', end = 'open' }) {
  return `
function streetsWithoutBin(corners, streets, bins) {
  const found = new Map(bins.map((c) => [c, c])), seen = new Set(), open = [];
  const has = (c) => ${has};
  for (const [a, b] of streets) if (${open}) open.push([a, b]);
  return ${end};
}
`
}
