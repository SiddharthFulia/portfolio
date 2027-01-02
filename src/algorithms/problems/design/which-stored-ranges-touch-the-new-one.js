const LAST = 999999
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const span = (a, b) => (a === b ? `metre ${a}` : `${a} to ${b}`)

// The road for the drawings: a Map from the first metre of a site to its last one
const sorted = (sites) => [...sites].sort((a, b) => a[0] - b[0])
const touch = (sites, from, to) => sorted(sites).filter(([a, b]) => a <= to && b >= from).map(([a]) => a)
/** The sites as bars, each in the first row with room. The stretch that is asked for lies above them. */
function road(sites, tones = {}, ask) {
  const bars = [], row = [], ends = [], tone = {}
  if (ask) { bars.push([ask[0], ask[1] + 1, 'asked']); row.push(0); tone.now = [0] }
  for (const [a, b] of sorted(sites)) {
    let r = ends.findIndex((end) => end < a)
    if (r < 0) r = ends.length
    ends[r] = b
    for (const [name, list] of Object.entries(tones)) if (list.includes(a)) (tone[name] ??= []).push(bars.length)
    bars.push([a, b + 1, `${a}-${b}`])
    row.push(r + (ask ? 1 : 0))
  }
  return { bars, row, tone }
}
/** The metres that the drawing of a structure needs: a power of two, at least 8. */
const sizeFor = (calls) => { let size = 8; while (size <= Math.max(...calls.flatMap((c) => c.slice(1)))) size *= 2; return size }
const told = (say) => (say.length > 168 ? `${say.slice(0, 160).replace(/ [^ ]*$/, '')} …` : say)

// The plain way in short, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Road {
  constructor() { this.sites = new Map(); }
  open(from, to) { this.sites.set(from, to); }
  close(from) { this.sites.delete(from); }
  touching(from, to) {
    const found = [];
    for (const [a, b] of this.sites) if (a <= to && b >= from) found.push(a);
    return found.sort((a, b) => a - b);
  }
}
`)
/** Mixed calls that keep the rules. `long` is the greatest length of a site, `share` the part of questions. */
function mixed(r, n, last, long, share) {
  const open = [], at = new Map(), calls = []
  while (calls.length < n) {
    const roll = r.int(0, 999) / 1000
    if (roll < share) { const a = r.int(0, last); calls.push(['touching', a, Math.min(last, a + r.int(0, long))]) }
    else if (open.length && roll < share + 0.3 * (1 - share)) { const i = r.int(0, open.length - 1), a = open[i]; open[i] = open.at(-1); open.pop(); at.delete(a); calls.push(['close', a]) }
    else { const a = r.int(0, last); if (at.has(a)) { calls.push(['touching', a, a]); continue } at.set(a, true); open.push(a); calls.push(['open', a, Math.min(last, a + r.int(0, long))]) }
  }
  return { calls }
}

export default {
  rank: 31014,
  title: 'Which stored ranges touch the new one',
  known: ['Interval tree', 'Segment tree'],
  also: ['interval overlap queries', 'report all overlapping intervals', 'augmented tree', 'stabbing query'],
  level: 'hard',
  sections: ['range-queries', 'search-trees'],
  parts: { design: 'ordered-sets', 'range-queries': 'several-facts', 'search-trees': 'insert-and-delete' },
  tags: ['design', 'intervals', 'segment tree', 'recursion'],
  topics: ['segment-trees', 'balanced-trees'],
  about: 'Building sites open and close along a road. For any stretch, name all sites that share at least one metre with it.',

  task: [
    'A road has 1,000,000 metres, numbered from 0. Building sites open and close on it. A site reaches from its first metre to its last one, both included, and sites may lie over each other. But two open sites never have the same first metre.',
    'Build the class `Road`. `open(first, last)` opens a site on the metres `first` to `last`. `close(first)` closes the site that begins at metre `first`. Later a new one may begin there.',
    '`touching(first, last)` returns the first metres of all open sites that have at least one metre in common with the stretch `first` to `last`, both included, in rising order.',
  ],
  call: {
    kind: 'class',
    name: 'Road',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: LAST, least: 1, upTo: 200000, most: 9 } },
    does: { open: { takes: { first: 'int', last: 'int' } }, close: { takes: { first: 'int' } }, touching: { takes: { first: 'int', last: 'int' }, gives: 'int[]' } },
    valid({ calls }) {
      const open = new Set()
      for (const [verb, from, to] of calls) {
        if (verb !== 'close' && from > to) return '`first` is never larger than `last`.'
        if (verb === 'open') { if (open.has(from)) return 'Two open sites never have the same first metre.'; open.add(from) }
        if (verb === 'close' && !open.delete(from)) return 'Only a site that is open can be closed.'
      }
    },
  },
  examples: [
    { in: { calls: [['open', 1, 5], ['open', 3, 3], ['open', 6, 7], ['touching', 4, 6], ['touching', 3, 3], ['close', 1], ['touching', 4, 5], ['touching', 2, 3]] }, out: [null, null, null, [1, 6], [1, 3], null, [], [3]], why: 'The stretch 4 to 6 shares metre 4 with the site 1 to 5, and metre 6 with the site 6 to 7. The site at metre 3 ends just before it. Once the first site is closed, nothing lies on 4 and 5.' },
    { in: { calls: [['open', 250, 250], ['open', 40, 900], ['touching', 250, 260], ['touching', 901, 950], ['open', 700, 710], ['close', 40], ['touching', 0, 705]] }, out: [null, null, [40, 250], [], null, null, [250, 700]], why: 'The long site opened later, but it begins farther to the left, so it is named first. It ends at 900, and 901 is the metre after it.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'With 100,000 open sites, looking at each of them for every question takes 10 billion looks.' },
    { is: 'Metres from 0 to 999,999', so: 'A list with one place for each metre fits into memory. Going along it for each question takes too long.' },
    { is: 'Two open sites never have the same first metre', so: 'The first metre is a name for a site, and a place in a list can belong to one site only.' },
  ],
  hints: [
    'A site touches the stretch if it does not begin too late and does not end too early. Write both as comparisons. One of them is easy if the sites are sorted by their first metre. What about the other one?',
    'Take a whole group of sites that begin near each other. Which single number about the group tells you that none of them reaches as far as the stretch?',
    'Halve the road, halve the halves, and so on down to single metres. Keep this number for each part. Which notes change when a site opens, and which when it closes? And which parts do you skip on a question?',
  ],
  asks: {
    views: { sites: { type: 'intervals', label: 'open sites along the road' } },
    *steps({ calls }) {
      const sites = new Map(calls.slice(0, 3).map(([, a, b]) => [a, b]))
      yield { say: 'Three sites are open: on the metres 1 to 5, on metre 3 alone, and on 6 and 7.', sites: road(sites) }
      yield { say: '`touching(4, 6)` asks about the metres 4, 5 and 6.', sites: road(sites, {}, [4, 6]) }
      yield { say: 'The site 1 to 5 has the metres 4 and 5 in common with it, although it begins farther to the left.', sites: road(sites, { good: [1] }, [4, 6]) }
      yield { say: 'The site on metre 3 ends before the stretch. The one on 6 and 7 shares metre 6, and one metre is enough.', sites: road(sites, { good: [1, 6], bad: [3] }, [4, 6]) }
      yield { say: 'So the answer is [1, 6], the first metres of the two sites.', sites: road(sites, { good: [1, 6] }, [4, 6]) }
      sites.delete(1)
      yield { say: 'After `close(1)` there is nothing on the metres 4 and 5, and the answer is an empty list.', sites: road(sites, {}, [4, 5]) }
    },
  },
  hidden: [
    { name: 'An empty road', in: { calls: [['touching', 0, LAST]] }, breaks: 'Returning something else than an empty list when no site is open.' },
    { name: 'From the first metre to the last', in: { calls: [['open', 0, LAST], ['touching', 0, 0], ['touching', LAST, LAST], ['touching', 500000, 500000]] }, breaks: 'Looking for sites that begin inside the stretch. This one begins at metre 0 and lies over the whole road.', catches: ['Looks only for sites that begin in the stretch'] },
    { name: 'One metre is enough', in: { calls: [['open', 10, 20], ['open', 30, 40], ['touching', 20, 30], ['touching', 21, 29], ['touching', 0, 10], ['touching', 0, 9], ['close', 30], ['open', 30, 35], ['touching', 36, 50]] }, breaks: 'Leaving out sites that only share the first or the last metre with the stretch.', catches: ['Wants more than one common metre'] },
    { name: 'A long one behind short ones', in: { calls: [['open', 5, 90], ['open', 20, 21], ['open', 40, 42], ['open', 60, 61], ['touching', 70, 75], ['touching', 41, 80]] }, breaks: 'Going back from the stretch and stopping at the first site that ends too early. Behind it a longer one can begin.', catches: ['Stops at the first site that ends too early'] },
    { name: 'Inside the stretch', in: { calls: [['open', 300, 310], ['open', 200, 900], ['open', 450, 460], ['touching', 250, 500], ['touching', 320, 440]] }, breaks: 'Asking only whether the two ends of the stretch lie on a site. The sites 300 to 310 and 450 to 460 lie between them.', catches: ['Looks only at the two ends of the stretch'] },
    { name: 'The last one comes first', in: { calls: [['open', 77, 78], ['open', 55, 80], ['open', 66, 79], ['open', 11, 77], ['touching', 77, 77], ['touching', 78, 100], ['close', 66], ['open', 66, 66], ['touching', 79, 79]] }, breaks: 'Returning the sites in the order in which they opened. Here they opened in quite another order.', catches: ['Names them in the order of opening'] },
    { name: 'Closed beside a longer one', in: { calls: [['open', 8, 100], ['open', 9, 12], ['close', 9], ['touching', 50, 60], ['open', 9, 70], ['close', 8], ['touching', 65, 90], ['touching', 71, 90]] }, breaks: 'Clearing a whole group when one of its sites closes. The neighbour that begins one metre before is still open.', catches: ['Clears all notes above a closed site'] },
    { name: 'Opened again, but shorter', in: { calls: [['open', 64, 640], ['close', 64], ['open', 64, 70], ['touching', 100, 200], ['touching', 70, 71], ['close', 64], ['touching', 64, 64]] }, breaks: 'Keeping the old end when a site begins at the same metre again. The new one ends at 70 and not at 640.', catches: ['Keeps the old end of a site'] },
    { name: 'All over each other', in: { calls: [['open', 1, 9], ['open', 2, 8], ['open', 3, 7], ['open', 4, 6], ['open', 5, 5], ['touching', 5, 5], ['touching', 8, 8], ['close', 2], ['touching', 7, 8]] }, breaks: 'Finding only one of several sites. All five lie on metre 5.' },
    { name: 'Largest size, three long ones far back', size: 200000, make: 'worst', breaks: 'Going along the road from the start. The questions are about its end, and three sites that reach this far begin at the other end.', catches: ['metre-by-metre', 'blocks: python'], near: ['blocks: cpp, java, js'] },
    { name: 'Largest size, open and close', size: 200000, make: (r, n) => { const base = mixed(r, n, LAST, 12, 0.25); return base }, breaks: 'Going along the road from the start. 50,000 questions ask for some place, half a million metres on average.', catches: ['metre-by-metre'], near: ['blocks'] },
    { name: 'Largest size, many long ones are closed', size: 200000, make: (r, n) => { const k = Math.max(1, Math.floor(0.3 * n)); return { calls: range(0, n).map((i) => (i < k ? ['open', 16 * i, LAST - (i % 7)] : i < 2 * k - 2 ? ['close', 16 * (i - k + 1)] : ['touching', LAST - 9 + (i % 5), LAST - (i % 4)])) } }, breaks: 'Leaving the old latest end in the groups above a closed site. Each question then walks down to 60,000 long sites, and all but two closed long ago.', catches: ['metre-by-metre'], near: ['blocks'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Going along the road from the start, for some 90,000 questions. Nearly all sites there end much too early.', catches: ['metre-by-metre'], near: ['blocks'] },
  ],
  random(r, n = r.int(3, 8)) {
    if (n > 9) return mixed(r, n, LAST, 20, 0.45)
    const last = r.pick([7, 7, 15, 90])
    return mixed(r, n, last, r.pick([2, last >> 1]), 0.4)
  },
  worst: (n) => ({ calls: range(0, n).map((i) => (i < 3 ? ['open', 1000 * i + 5, LAST - i] : i < 0.4 * n ? ['open', 3000 + 12 * i, 3000 + 12 * i + (i % 30)] : ['touching', LAST - 500 + (i % 400), LAST - 500 + (i % 400) + (i % 90)])) }),

  approaches: [
    {
      id: 'metre-by-metre',
      name: 'Go along the road for each question',
      time: 'O(n · m)', space: 'O(m)', growth: false,
      cost: 'For n calls and m metres. Opening and closing change one place. But a question reads every metre up to the end of the stretch. At half a million metres on average, 100,000 questions are 50 billion looks.',
      idea: [
        'Keep a list `reach` with a place for each metre. It says how far the site reaches that begins there, or -1 if none does.',
        'A site touches the stretch if it begins at `last` or before and ends at `first` or later. So read the places 0 to `last` and name each metre whose `reach` is at least `first`.',
      ],
      right: 'Nothing is shared only in two cases: the site begins after the stretch, or it ends before it. The first is ruled out because reading stops at `last`, the second by the comparison. Reading from left to right gives the rising order.',
      use: 'For a short road, or if there are only a few questions.',
      views: { sites: { type: 'intervals', label: 'open sites along the road' }, reach: { type: 'grid', look: 'table', label: 'reach: how far the site at each metre goes' } },
      *steps({ calls }) {
        const sites = new Map(), out = [], size = sizeFor(calls), metres = size > 24 ? [] : range(0, size)
        const table = (tone = {}) => ({ rows: metres.length ? range(0, size / 8).map((i) => range(8 * i, 8 * i + 8).map((m) => sites.get(m) ?? -1)) : [], top: metres.length ? range(0, 8).map(String) : [], left: range(0, metres.length / 8).map((i) => String(8 * i)), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.filter((m) => m < metres.length).map((m) => [m >> 3, m % 8])])) })
        yield { at: 'begin', say: 'No site is open, so -1 stands at every metre.', vars: {}, sites: road(sites), reach: table() }
        for (const [verb, a, b] of calls) {
          if (verb === 'open') { sites.set(a, b); out.push(null); yield { at: 'open', say: `\`open(${a}, ${b})\`: the site that begins at metre ${a} reaches to ${b}. Note it there.`, vars: {}, sites: road(sites, { now: [a] }), reach: table({ now: [a] }) }; continue }
          if (verb === 'close') { sites.delete(a); out.push(null); yield { at: 'close', say: `\`close(${a})\`: no site begins at metre ${a} any more.`, vars: {}, sites: road(sites), reach: table({ now: [a] }) }; continue }
          const found = touch(sites, a, b), early = sorted(sites).filter(([x, y]) => x <= b && y < a).map(([x]) => x)
          out.push(found)
          yield { at: ['read', ...(found.length ? ['found'] : [])], say: told(`\`touching(${a}, ${b})\`: read metre 0 to ${b}. ${found.length ? `At ${listed(found)} a site begins that reaches ${a} or more.` : `No site there reaches ${a}.`}${early.length ? ` ${early.length === 1 ? `The one at ${early[0]} ends` : `Those at ${listed(early)} end`} too early.` : ''}`), vars: {}, sites: road(sites, { good: found, bad: early }, [a, b]), reach: table({ good: found, bad: early, gone: metres.filter((m) => m > b) }) }
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self):
        self.reach = [-1] * 1000000              #@ begin

    def open(self, first, last):
        self.reach[first] = last                 #@ open

    def close(self, first):
        self.reach[first] = -1                   #@ close

    def touching(self, first, last):
        found = []
        for metre in range(last + 1):            #@ read
            if self.reach[metre] >= first:       #@ read
                found.append(metre)              #@ found
        return found
`,
        js: `
class Road {
  constructor() {
    this.reach = new Int32Array(1000000).fill(-1);   //@ begin
  }
  open(first, last) {
    this.reach[first] = last;                    //@ open
  }
  close(first) {
    this.reach[first] = -1;                      //@ close
  }
  touching(first, last) {
    const found = [];
    for (let metre = 0; metre <= last; metre++) {   //@ read
      if (this.reach[metre] >= first) found.push(metre);   //@ read found
    }
    return found;
  }
}
`,
        java: `
import java.util.*;

class Road {
  private final int[] reach = new int[1000000];

  Road() {
    Arrays.fill(reach, -1);                      //@ begin
  }

  void open(int first, int last) {
    reach[first] = last;                         //@ open
  }

  void close(int first) {
    reach[first] = -1;                           //@ close
  }

  List<Integer> touching(int first, int last) {
    List<Integer> found = new ArrayList<>();
    for (int metre = 0; metre <= last; metre++) {   //@ read
      if (reach[metre] >= first) found.add(metre);   //@ read found
    }
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class Road {
  vector<int> reach = vector<int>(1000000, -1);   //@ begin

 public:
  void open(int first, int last) {
    reach[first] = last;                         //@ open
  }

  void close(int first) {
    reach[first] = -1;                           //@ close
  }

  vector<int> touching(int first, int last) {
    vector<int> found;
    for (int metre = 0; metre <= last; metre++) {   //@ read
      if (reach[metre] >= first) found.push_back(metre);   //@ read found
    }
    return found;
  }
};
`,
      },
    },
    {
      id: 'blocks',
      name: 'Blocks of 1,000 metres with their latest end',
      time: 'O(n · √m)', space: 'O(m)', growth: false,
      cost: 'For n calls and m metres, if a question finds only a few sites. It asks each of the 1,000 blocks for its latest end and reads only blocks with a hit. Closing a site reads one block. That is a few thousand looks for a call.',
      idea: [
        'Cut the road into blocks of 1,000 metres. For each block note the latest end of all sites that begin in it.',
        'For a question go through the blocks up to the one with `last`. If the latest end of a block lies before `first`, no site from it reaches the stretch, and its 1,000 metres need not be read. Otherwise read them one by one.',
        'When a site opens, the note can only go up. When one closes, read its block again, because the latest end may have been its own.',
      ],
      right: 'The note is the largest `reach` in the block. If that is too small, every other one in the block is too small as well. All other blocks are read in full, so no site is missed.',
      use: 'Short to write, and good enough if memory matters more than time: besides the sites there is only one number for each block.',
      views: { sites: { type: 'intervals', label: 'open sites along the road' }, blocks: { type: 'grid', look: 'table', label: 'one row for each block, here only four' } },
      *steps({ calls }) {
        const sites = new Map(), out = [], size = sizeFor(calls), wide = size / 4, few = wide <= 6, latest = Array(4).fill(-1)
        const table = (tone = {}) => ({ rows: latest.map((end, i) => [...(few ? range(i * wide, i * wide + wide).map((m) => sites.get(m) ?? -1) : []), end]), top: [...(few ? range(0, wide).map((m) => `+${m}`) : []), 'latest'], left: latest.map((_, i) => String(i * wide)), tone })
        const note = (i) => [i, few ? wide : 0], cell = (m) => (few ? [[Math.floor(m / wide), m % wide]] : [])
        yield { at: 'begin', say: `No site is open. In this drawing a block has ${wide} metres instead of 1,000.`, vars: {}, sites: road(sites), blocks: table() }
        for (const [verb, a, b] of calls) {
          const block = Math.floor(a / wide)
          if (verb === 'open') {
            const was = latest[block]
            sites.set(a, b)
            latest[block] = Math.max(was, b)
            out.push(null)
            yield { at: 'open', say: `\`open(${a}, ${b})\`: metre ${a} lies in the block from ${block * wide} on. ${b > was ? `Its latest end is now ${b}.` : `Its latest end stays ${was}.`}`, vars: {}, sites: road(sites, { now: [a] }), blocks: table({ now: [...cell(a), note(block)] }) }
            continue
          }
          if (verb === 'close') {
            sites.delete(a)
            latest[block] = Math.max(-1, ...[...sites].filter(([x]) => Math.floor(x / wide) === block).map(([, y]) => y))
            out.push(null)
            yield { at: 'close', say: `\`close(${a})\`: read the block from ${block * wide} on again. ${latest[block] < 0 ? 'No site begins there any more.' : `The latest end there is now ${latest[block]}.`}`, vars: {}, sites: road(sites), blocks: table({ now: [...cell(a), note(block)] }) }
            continue
          }
          const found = touch(sites, a, b), upTo = Math.floor(b / wide), hits = range(0, upTo + 1).filter((i) => latest[i] >= a), skip = range(0, upTo + 1).filter((i) => latest[i] < a)
          out.push(found)
          yield { at: ['blocks', ...(hits.length ? ['read'] : []), ...(found.length ? ['found'] : [])], say: told(`\`touching(${a}, ${b})\`: ${skip.length ? `${skip.length === 1 ? 'block' : 'blocks'} ${listed(skip.map((i) => i * wide))} ${skip.length === 1 ? 'ends' : 'end'} before ${a}, skip ${skip.length === 1 ? 'it' : 'them'}. ` : ''}${hits.length ? `${skip.length ? 'Read' : 'read'} ${hits.length === 1 ? 'block' : 'blocks'} ${listed(hits.map((i) => i * wide))}: ${found.length ? `found ${listed(found)}` : 'nothing'}.` : 'Nothing is left.'}`), vars: {}, sites: road(sites, { good: found }, [a, b]), blocks: table({ good: found.flatMap(cell), pair: hits.map(note), gone: [...skip, ...range(upTo + 1, 4)].flatMap((i) => range(0, few ? wide + 1 : 1).map((c) => [i, c])) }) }
        }
        return out
      },
      code: {
        python: `
class Road:
    def __init__(self):
        self.reach = [-1] * 1000000              #@ begin
        self.latest = [-1] * 1000                #@ begin

    def open(self, first, last):
        self.reach[first] = last                 #@ open
        block = first // 1000
        self.latest[block] = max(self.latest[block], last)   #@ open

    def close(self, first):
        self.reach[first] = -1                   #@ close
        block = first // 1000
        self.latest[block] = max(self.reach[block * 1000:block * 1000 + 1000])   #@ close

    def touching(self, first, last):
        found = []
        for block in range(last // 1000 + 1):    #@ blocks
            if self.latest[block] < first:
                continue
            end = min(last, block * 1000 + 999)
            for metre in range(block * 1000, end + 1):   #@ read
                if self.reach[metre] >= first:   #@ read
                    found.append(metre)          #@ found
        return found
`,
        js: `
class Road {
  constructor() {
    this.reach = new Int32Array(1000000).fill(-1);   //@ begin
    this.latest = new Int32Array(1000).fill(-1);   //@ begin
  }
  open(first, last) {
    this.reach[first] = last;                    //@ open
    const block = Math.floor(first / 1000);
    this.latest[block] = Math.max(this.latest[block], last);   //@ open
  }
  close(first) {
    this.reach[first] = -1;                      //@ close
    const block = Math.floor(first / 1000);
    let latest = -1;
    for (let metre = block * 1000; metre < block * 1000 + 1000; metre++) {
      if (this.reach[metre] > latest) latest = this.reach[metre];   //@ close
    }
    this.latest[block] = latest;                 //@ close
  }
  touching(first, last) {
    const found = [];
    for (let block = 0; block * 1000 <= last; block++) {   //@ blocks
      if (this.latest[block] < first) continue;   //@ blocks
      const end = Math.min(last, block * 1000 + 999);
      for (let metre = block * 1000; metre <= end; metre++) {   //@ read
        if (this.reach[metre] >= first) found.push(metre);   //@ read found
      }
    }
    return found;
  }
}
`,
        java: `
import java.util.*;

class Road {
  private final int[] reach = new int[1000000], latest = new int[1000];

  Road() {
    Arrays.fill(reach, -1);                      //@ begin
    Arrays.fill(latest, -1);                     //@ begin
  }

  void open(int first, int last) {
    reach[first] = last;                         //@ open
    latest[first / 1000] = Math.max(latest[first / 1000], last);   //@ open
  }

  void close(int first) {
    reach[first] = -1;                           //@ close
    int block = first / 1000, end = -1;
    for (int metre = block * 1000; metre < block * 1000 + 1000; metre++) {
      end = Math.max(end, reach[metre]);         //@ close
    }
    latest[block] = end;                         //@ close
  }

  List<Integer> touching(int first, int last) {
    List<Integer> found = new ArrayList<>();
    for (int block = 0; block * 1000 <= last; block++) {   //@ blocks
      if (latest[block] < first) continue;       //@ blocks
      int end = Math.min(last, block * 1000 + 999);
      for (int metre = block * 1000; metre <= end; metre++) {   //@ read
        if (reach[metre] >= first) found.add(metre);   //@ read found
      }
    }
    return found;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Road {
  vector<int> reach = vector<int>(1000000, -1);   //@ begin
  vector<int> latest = vector<int>(1000, -1);    //@ begin

 public:
  void open(int first, int last) {
    reach[first] = last;                         //@ open
    latest[first / 1000] = max(latest[first / 1000], last);   //@ open
  }

  void close(int first) {
    reach[first] = -1;                           //@ close
    int block = first / 1000;
    auto start = reach.begin() + block * 1000;
    latest[block] = *max_element(start, start + 1000);   //@ close
  }

  vector<int> touching(int first, int last) {
    vector<int> found;
    for (int block = 0; block * 1000 <= last; block++) {   //@ blocks
      if (latest[block] < first) continue;       //@ blocks
      int end = min(last, block * 1000 + 999);
      for (int metre = block * 1000; metre <= end; metre++) {   //@ read
        if (reach[metre] >= first) found.push_back(metre);   //@ read found
      }
    }
    return found;
  }
};
`,
      },
    },
    {
      id: 'halves',
      name: 'Halve the road again and again',
      time: 'O(n · log m)', space: 'O(m)', growth: false,
      cost: 'For n calls and m metres, plus 40 looks for each site that is named. The road is halved 20 times until single metres are left. Opening and closing change one part on each of these levels.',
      idea: [
        'Make a tree of parts. The root stands for the whole road, its children for the two halves, and so on down to single metres. Each part notes the latest end of all sites that begin in it.',
        'For a question begin at the root. If a part begins after `last`, or its latest end lies before `first`, leave it with all that is below. Otherwise look at its two halves, the left one first. A single metre that gets through is a site to be named.',
        'When a site opens, its end goes into its metre and into every part above, unless a later end stands there. When one closes, work out the notes above it again, each from its two halves.',
      ],
      right: 'A part is left out only if all its sites begin too late or all end too early, so nothing is missed. A site that gets through begins no later than `last` and ends no earlier than `first`, so it is right. Going left first gives the rising order.',
      use: 'The standard tool for many ranges that come and go. The tree needs no balancing, because the places on the road are fixed from the start.',
      views: { sites: { type: 'intervals', label: 'open sites along the road' }, tree: { type: 'tree', label: 'latest end in each part of the road' } },
      *steps({ calls }) {
        const sites = new Map(), out = [], size = sizeFor(calls), latest = Array(2 * size).fill(-1), unit = size / 8
        const top = (node) => { while (node > 15) node >>= 1; return node - 1 }, tones = (groups) => { const seen = new Set(), tone = {}; for (const [name, nodes] of Object.entries(groups)) tone[name] = [...new Set(nodes.map(top))].filter((i) => !seen.has(i) && seen.add(i)); return tone }
        const draw = (groups = {}) => ({ cells: latest.slice(1, 16), tone: tones(groups) })
        const place = (node) => { let low = node, high = node; while (low < size) { low *= 2; high = 2 * high + 1 } return span(low - size, high - size) }
        yield { at: 'begin', say: `The root stands for the whole road, here with ${size} metres. ${unit === 1 ? 'The leaves are single metres' : `The lowest parts drawn have ${unit} metres`}. -1 says: no site begins here.`, vars: {}, sites: road(sites), tree: draw() }
        for (const [verb, a, b] of calls) {
          if (verb === 'open') {
            const changed = [a + size]
            latest[a + size] = b
            sites.set(a, b)
            let node = (a + size) >> 1
            for (; node > 0 && latest[node] < b; node >>= 1) { latest[node] = b; changed.push(node) }
            out.push(null)
            yield { at: ['open', ...(changed.length > 1 ? ['raise'] : [])], say: `\`open(${a}, ${b})\`: ${b} goes to metre ${a} ${node > 0 ? changed.length > 1 ? `and up. At ${place(node)} the later end ${latest[node]} stands already, so stop.` : `only. Above it the later end ${latest[node]} stands already.` : 'and into all parts above it, up to the root.'}`, vars: {}, sites: road(sites, { now: [a] }), tree: draw({ now: changed }) }
            continue
          }
          if (verb === 'close') {
            const way = [a + size]
            latest[a + size] = -1
            sites.delete(a)
            for (let node = (a + size) >> 1; node > 0; node >>= 1) { latest[node] = Math.max(latest[2 * node], latest[2 * node + 1]); way.push(node) }
            out.push(null)
            yield { at: ['close', 'again'], say: `\`close(${a})\`: metre ${a} gets -1. Each part above takes the larger note of its two halves. The root now says ${latest[1]}.`, vars: {}, sites: road(sites), tree: draw({ now: way }) }
            continue
          }
          const found = [], opened = [], early = [], late = []
          const visit = (node, low, width) => {
            if (low > b) { late.push(node); return }
            if (latest[node] < a) { early.push(node); return }
            if (width === 1) { found.push(low); return }
            opened.push(node)
            visit(2 * node, low, width / 2)
            visit(2 * node + 1, low + width / 2, width / 2)
          }
          visit(1, 0, size)
          out.push(found)
          const leaves = found.map((m) => m + size)
          yield { at: ['skip', ...(opened.length ? ['deeper'] : []), ...(found.length ? ['found'] : [])], say: told(`\`touching(${a}, ${b})\`: ${opened.length ? `${early.length ? `Nothing at ${listed(early.slice(0, 3).map(place))}${early.length > 3 ? ' and more' : ''} reaches ${a}. ` : ''}${late.length ? `${late.length === 1 ? 'One part begins' : `${late.length} parts begin`} after ${b}. ` : ''}${found.length ? `Left: ${listed(found)}.` : 'No metre gets through.'}` : `the root says that the latest end is ${latest[1]}, before ${a}. Nothing to do.`}`), vars: {}, sites: road(sites, { good: found }, [a, b]), tree: draw({ good: leaves, pair: opened, bad: early, gone: late }) }
        }
        return out
      },
      code: {
        python: `
SIZE = 1 << 20

class Road:
    def __init__(self):
        self.latest = [-1] * (2 * SIZE)          #@ begin

    def open(self, first, last):
        self.latest[first + SIZE] = last         #@ open
        part = (first + SIZE) // 2
        while part > 0 and self.latest[part] < last:
            self.latest[part] = last             #@ raise
            part //= 2

    def close(self, first):
        self.latest[first + SIZE] = -1           #@ close
        part = (first + SIZE) // 2
        while part > 0:
            self.latest[part] = max(self.latest[2 * part], self.latest[2 * part + 1])   #@ again
            part //= 2

    def touching(self, first, last):
        found = []
        self.visit(1, 0, SIZE, first, last, found)
        return found

    def visit(self, part, begin, width, first, last, found):
        if begin > last or self.latest[part] < first:   #@ skip
            return
        if width == 1:
            found.append(begin)                  #@ found
            return
        half = width // 2
        self.visit(2 * part, begin, half, first, last, found)   #@ deeper
        self.visit(2 * part + 1, begin + half, half, first, last, found)   #@ deeper
`,
        js: `
const SIZE = 1 << 20;

class Road {
  constructor() {
    this.latest = new Int32Array(2 * SIZE).fill(-1);   //@ begin
  }
  open(first, last) {
    this.latest[first + SIZE] = last;            //@ open
    for (let part = (first + SIZE) >> 1; part > 0 && this.latest[part] < last; part >>= 1) {
      this.latest[part] = last;                  //@ raise
    }
  }
  close(first) {
    this.latest[first + SIZE] = -1;              //@ close
    for (let part = (first + SIZE) >> 1; part > 0; part >>= 1) {
      this.latest[part] = Math.max(this.latest[2 * part], this.latest[2 * part + 1]);   //@ again
    }
  }
  touching(first, last) {
    const found = [];
    this.visit(1, 0, SIZE, first, last, found);
    return found;
  }
  visit(part, begin, width, first, last, found) {
    if (begin > last || this.latest[part] < first) return;   //@ skip
    if (width === 1) {
      found.push(begin);                         //@ found
      return;
    }
    const half = width >> 1;
    this.visit(2 * part, begin, half, first, last, found);   //@ deeper
    this.visit(2 * part + 1, begin + half, half, first, last, found);   //@ deeper
  }
}
`,
        java: `
import java.util.*;

class Road {
  private static final int SIZE = 1 << 20;
  private final int[] latest = new int[2 * SIZE];

  Road() {
    Arrays.fill(latest, -1);                     //@ begin
  }

  void open(int first, int last) {
    latest[first + SIZE] = last;                 //@ open
    for (int part = (first + SIZE) / 2; part > 0 && latest[part] < last; part /= 2) {
      latest[part] = last;                       //@ raise
    }
  }

  void close(int first) {
    latest[first + SIZE] = -1;                   //@ close
    for (int part = (first + SIZE) / 2; part > 0; part /= 2) {
      latest[part] = Math.max(latest[2 * part], latest[2 * part + 1]);   //@ again
    }
  }

  List<Integer> touching(int first, int last) {
    List<Integer> found = new ArrayList<>();
    visit(1, 0, SIZE, first, last, found);
    return found;
  }

  private void visit(int part, int begin, int width, int first, int last,
      List<Integer> found) {
    if (begin > last || latest[part] < first) return;   //@ skip
    if (width == 1) {
      found.add(begin);                          //@ found
      return;
    }
    int half = width / 2;
    visit(2 * part, begin, half, first, last, found);   //@ deeper
    visit(2 * part + 1, begin + half, half, first, last, found);   //@ deeper
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Road {
  static const int SIZE = 1 << 20;
  vector<int> latest = vector<int>(2 * SIZE, -1);   //@ begin

  void visit(int part, int begin, int width, int first, int last, vector<int>& found) {
    if (begin > last || latest[part] < first) return;   //@ skip
    if (width == 1) {
      found.push_back(begin);                    //@ found
      return;
    }
    int half = width / 2;
    visit(2 * part, begin, half, first, last, found);   //@ deeper
    visit(2 * part + 1, begin + half, half, first, last, found);   //@ deeper
  }

 public:
  void open(int first, int last) {
    latest[first + SIZE] = last;                 //@ open
    for (int part = (first + SIZE) / 2; part > 0 && latest[part] < last; part /= 2) {
      latest[part] = last;                       //@ raise
    }
  }

  void close(int first) {
    latest[first + SIZE] = -1;                   //@ close
    for (int part = (first + SIZE) / 2; part > 0; part /= 2) {
      latest[part] = max(latest[2 * part], latest[2 * part + 1]);   //@ again
    }
  }

  vector<int> touching(int first, int last) {
    vector<int> found;
    visit(1, 0, SIZE, first, last, found);
    return found;
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Looks only for sites that begin in the stretch', js: flaw(['a <= to && b >= from', 'a <= to && a >= from']) },
    { name: 'Stops at the first site that ends too early', js: flaw(['for (const [a, b] of this.sites) if (a <= to && b >= from) found.push(a);', 'let latest = -1;\n    for (const [a, b] of this.sites) if (a <= to && b < from && a > latest) latest = a;\n    for (const [a] of this.sites) if (a <= to && a > latest) found.push(a);']) },
    { name: 'Wants more than one common metre', js: flaw(['a <= to && b >= from', 'a < to && b > from || (a === from && b === to)']) },
    { name: 'Looks only at the two ends of the stretch', js: flaw(['a <= to && b >= from', '(a <= from && b >= from) || (a <= to && b >= to)']) },
    { name: 'Names them in the order of opening', js: flaw(['.sort((a, b) => a - b)', '']) },
    {
      name: 'Clears all notes above a closed site',
      js: `
class Road {
  constructor() { this.latest = new Map(); }
  at(node) { return this.latest.get(node) ?? -1; }
  open(from, to) { for (let node = from + 2 ** 20; node > 0; node >>= 1) this.latest.set(node, Math.max(this.at(node), to)); }
  close(from) { for (let node = from + 2 ** 20; node > 0; node >>= 1) this.latest.set(node, -1); }
  touching(from, to) { const found = []; this.visit(1, 0, 2 ** 20, from, to, found); return found; }
  visit(node, low, width, from, to, found) {
    if (low > to || this.at(node) < from) return;
    if (width === 1) { found.push(low); return; }
    this.visit(2 * node, low, width / 2, from, to, found);
    this.visit(2 * node + 1, low + width / 2, width / 2, from, to, found);
  }
}
`,
    },
    { name: 'Keeps the old end of a site', js: flaw(['constructor() {', 'constructor() { this.old = new Map();'], ['this.sites.set(from, to);', 'this.old.set(from, Math.max(to, this.old.get(from) ?? 0)); this.sites.set(from, this.old.get(from));']) },
  ],
  mistakes: [
    { title: 'Looking only inside the stretch', text: 'Sorted by their first metre, the sites that begin inside the stretch are quickly found. But one that began long before can still reach into it. That is why the ends count as well.', wrong: 'Looks only for sites that begin in the stretch', shows: { calls: [['open', 0, 6], ['touching', 4, 5]] } },
    { title: 'Going back until one ends too early', text: 'The sites are sorted by where they begin, not by where they end. Behind a short one there may be a long one. Only the latest end of all sites before it tells you that you can stop.', wrong: 'Stops at the first site that ends too early', shows: { calls: [['open', 0, 7], ['open', 2, 3], ['touching', 5, 6]] } },
    { title: 'Clearing notes when a site closes', text: 'The note of a group is the latest end of several sites. If one closes, the others are still there. Work the note out again from its two halves, one level after the other.', wrong: 'Clears all notes above a closed site', shows: { calls: [['open', 2, 7], ['open', 3, 4], ['close', 3], ['touching', 6, 6]] } },
    { title: 'Leaving the notes as they are', text: 'If only the metre of a closed site is cleared, all answers are still right, because the search ends at an empty metre. But it is led down to every site that ever reached so far. After many of them have closed, each question takes as long as reading the whole road.' },
    { title: 'Testing only the two ends', text: 'A stretch can contain a whole site, and then neither of its ends lies on it. It is easier the other way round: nothing is shared only if the site begins after the stretch or ends before it.', wrong: 'Looks only at the two ends of the stretch', shows: { calls: [['open', 3, 4], ['touching', 1, 6]] } },
  ],
  questions: [
    { q: 'How many parts does a question look at?', a: 'For each site it finds, it goes down 20 levels and looks at the other half on each of them. Besides that there is one way along the end of the stretch, where sites begin too late. So it is about 40 looks for each site and 40 more, no matter how many sites are open.' },
    { q: 'What if several sites may begin at the same metre?', a: 'Keep a list for each metre, sorted by the last metre, the longest first. The latest end of the metre is then the first entry. On a question, take entries until one ends too early.' },
    { q: 'And if the road had a billion metres?', a: 'Then make the parts only when a site falls into them, or use a search tree by first metres that keeps itself balanced and notes the latest end below each node. When two nodes change places, their notes have to be worked out again.' },
    { q: 'Could the sites be sorted by their last metre instead?', a: 'Yes, everything works the other way round, with the earliest beginning as the note. But one order is enough. A second one does not help, because neither of them answers both comparisons at once.' },
    { q: 'Is there a shorter way when nobody asks for the names, only for their number?', a: 'Yes. All open sites, minus those that end before the stretch, minus those that begin after it. No site can be in both groups. Two counts by place, one for first and one for last metres, give the answer without naming anybody.' },
  ],
  related: ['set-of-number-ranges', 'at-most-k-bookings-at-the-same-time', 'insert-a-range-into-a-tidy-list', 'ordered-set-of-numbers-below-a-billion', 'most-ranges-without-overlap'],
}
