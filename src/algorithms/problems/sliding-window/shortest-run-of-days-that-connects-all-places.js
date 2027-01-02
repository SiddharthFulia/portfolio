const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const daysOf = (n) => (n === 1 ? '1 day' : `${n} days`)
const FIRST = [[0, 1], [1, 4], [3, 1], [1, 4], [3, 4], [3, 2], [4, 3], [2, 0]]
const SPOTS = [[0.6, 0], [2.4, 0], [0, 1.2], [1.5, 1.2], [3, 1.2]]
const spots = (places) => (places === 5 ? { pos: SPOTS } : {})
const names = (roads) => roads.map(([a, b]) => `${a}–${b}`)
/** The clear roads of some days as numbered lines, two hamlets joined at most once: by the newest day */
const lines = (roads, days) => { const at = new Map(); for (const d of days) { const [a, b] = roads[d]; at.set(`${Math.min(a, b)}-${Math.max(a, b)}`, [a, b, d]) } return [...at.values()] }
/** Lots as the code draws them: a small generator of numbers that look like chance */
const draw = (n) => { let seed = 1; return range(0, n).map(() => (seed = (seed * 16807) % 2147483647)) }
const top = (up, x) => { while (up[x] !== x) x = up[x]; return x }
/** Hamlets with other numbers, so that a round trip does not go through them in order */
const mixed = (r, n) => r.shuffle(range(0, n))

/** A right answer as a text. Some of the wrong ones are this text with one place changed. */
const LOTS = `
function fewestDays(places, roads) {
  if (places === 1) return 0;
  const up = Array.from({ length: places }, (_, i) => i), since = new Int32Array(places).fill(-1);
  const lot = [], needed = new Uint8Array(roads.length + 1);
  for (let x = 0, seed = 1; x < places; x++) { seed = (seed * 16807) % 2147483647; lot.push(seed); }
  let groups = places, first = 0, best = roads.length + 1;
  for (let today = 0; today < roads.length; today++) {
    let [a, b] = roads[today], day = today;
    needed[today] = 1;
    while (day >= 0) {
      while (since[a] > day) a = up[a];
      while (since[b] > day) b = up[b];
      if (a === b) break;
      if (lot[a] > lot[b]) [a, b] = [b, a];
      const boss = up[a], older = since[a];
      up[a] = b; since[a] = day; a = boss; day = older;
    }
    if (day >= 0) needed[day] = 0; else groups--;
    if (groups === 1) {
      while (!needed[first]) first++;
      best = Math.min(best, today - first + 1);
    }
  }
  return best <= roads.length ? best : -1;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), LOTS)

export default {
  rank: 4038,
  title: 'Shortest run of days that connects all places',
  known: ['spanning forest that grows day by day', 'union-find with random priorities'],
  also: ['shortest contiguous segment of edges that connects a graph', 'sliding window connectivity', 'smallest edge interval spanning tree', 'link-cut tree'],
  level: 'very hard',
  sections: ['shortest-paths', 'search-trees'],
  parts: { 'sliding-window': 'shortest-window', 'shortest-paths': 'minimum-spanning-tree', 'search-trees': 'balanced-trees' },
  tags: ['sliding window', 'union-find', 'spanning tree', 'tree', 'randomness'],
  topics: ['dsu', 'mst', 'trees'],
  about: 'A snow plough clears one road each day. Find the fewest days in a row after which every hamlet can reach every other one.',

  task: [
    'After a storm all roads of a valley lie under snow. There are `places` hamlets, numbered from 0, and a plan for the snow plough: on day `i`, counted from 0 too, it clears the road between the two hamlets in `roads[i]`. That is one road a day. A road may come up several times, and some lead back to the hamlet where they begin.',
    'You can hire the plough for **one** run of days that follow each other. Only the roads of these days get clear, all others stay closed.',
    'Return the fewest days after which one can get from every hamlet to every other one, also by way of others. If even the whole plan is not enough, return -1. A single hamlet needs 0 days.',
  ],
  call: {
    name: 'fewestDays',
    takes: {
      places: { type: 'int', label: 'Number of hamlets', min: 1, max: 50000, most: 6 },
      roads: { type: 'int[][]', label: 'Road of each day [from, to]', min: 0, max: 49999, least: 1, upTo: 100000, most: 10, width: 2 },
    },
    gives: 'int',
    valid: ({ places, roads }) => (roads.some(([a, b]) => a >= places || b >= places) ? `The hamlets are numbered from 0 to ${places - 1}.` : undefined),
  },
  examples: [
    { in: { places: 5, roads: FIRST }, out: 5, why: 'The days 3 to 7, counted from 0, clear 1–4, 3–4, 2–3, 3–4 again and 0–2. These join all five hamlets. No run of 4 days does.' },
    { in: { places: 4, roads: [[2, 0], [3, 1], [0, 2], [3, 3]] }, out: -1, why: 'No road ever leads from 0 or 2 to 1 or 3. The last one begins and ends at 3.' },
    { in: { places: 3, roads: [[0, 1], [1, 0], [1, 2]] }, out: 2, why: 'The last two days are enough. On the first day the same road is cleared as on the second.' },
  ],
  limits: [
    { is: '1 to 50,000 hamlets', so: 'A ring of roads can lead through all of them. Walking round it day after day adds up to 2.5 billion steps.' },
    { is: '1 to 100,000 days', so: 'There are 5 billion runs of days, so they cannot be looked at one by one.' },
  ],
  hints: [
    'If the days 3 to 9 are enough, so are the days 2 to 9. So for each last day there is one latest first day, and it never moves back. But when the window lets its oldest road go, which groups fall apart?',
    'Do not ask the window. Keep a network without rings all the time, made of the newest roads. When a new road closes a ring, which road of this ring will be missed the least, whatever comes later?',
    'The ring may be long, so don’t walk round it. The links of a union-find need not be real roads, if each one says since when it holds. Draw a lot for each hamlet and hang the lower one under the higher one. What becomes of the link that was there before?',
  ],
  asks: {
    views: { days: { type: 'row', label: 'road that is cleared on each day' }, valley: { type: 'graph', label: 'roads that are clear, with their day' } },
    *steps({ places, roads }) {
      const draw = (say, from, to, tone, hamlets = {}) => {
        const hired = range(from, to + 1)
        return { say, days: { cells: names(roads), span: hired.length ? { hired: [from, to] } : {}, tone: tone ? { [tone]: hired } : {} }, valley: { nodes: range(0, places), ...spots(places), edges: lines(roads, hired), tone: hamlets, paths: tone ? { [tone]: hired.map((d) => roads[d]) } : {} } }
      }
      yield draw('Five hamlets in the snow. The plan says which road is cleared on which day.', 0, -1)
      yield draw('Hired for the days 1 to 4: three hamlets are joined, but nobody gets to 0 or 2.', 1, 4, 'bad', { bad: [0, 2] })
      yield draw('Hired for the days 0 to 5: now everybody reaches everybody. That takes 6 days.', 0, 5, 'pair')
      yield draw('The days 5 to 7 join four hamlets. Only 1 is left out, and that is one too many.', 5, 7, 'bad', { bad: [1] })
      yield draw('The days 3 to 7 join all five, and no shorter run does. Return 5.', 3, 7, 'good')
    },
  },
  hidden: [
    { name: 'One hamlet', in: { places: 1, roads: [[0, 0]] }, breaks: 'Waiting for the last two groups to be joined. Here there is one group from the start, and no road has to be cleared.', catches: ['Finds no run for a single hamlet'] },
    { name: 'The same road every day', in: { places: 2, roads: [[1, 0], [0, 1], [0, 1], [1, 1]] }, breaks: 'Moving the first day behind each road that falls out. The last road leads back to where it begins and is needless at once.', catches: ['Begins right behind the day that falls out'] },
    { name: 'Two rings side by side', in: { places: 6, roads: [[4, 1], [0, 3], [1, 5], [3, 2], [2, 0], [5, 4]] }, breaks: 'Counting hamlets that have a clear road. After four days all six have one, but no road ever leads from one ring to the other.', catches: ['Takes a hamlet with a clear road as joined'] },
    { name: 'The first road comes again', in: { places: 4, roads: [[1, 3], [3, 1], [3, 0], [2, 3]] }, breaks: 'Leaving out the new road because its hamlets are joined already. Then day 0 stays in the run for ever.', catches: ['Keeps the old roads when a ring closes', 'Plans one run behind the other'] },
    { name: 'An old road far from the ring', in: { places: 5, roads: [[4, 0], [1, 2], [2, 3], [3, 1], [0, 3]] }, breaks: 'Taking the oldest road of the ring for the oldest of all. 1–2 falls out, but 0–4 is older and the only way to 4.', catches: ['Takes a hamlet with a clear road as joined', 'Begins right behind the day that falls out', 'Throws the old link away'] },
    { name: 'The next run overlaps', in: { places: 4, roads: [[0, 2], [3, 2], [2, 3], [0, 3], [1, 0], [2, 1]] }, breaks: 'Beginning the next run behind the last one. The best run shares days with the first one that is enough.', catches: ['Keeps the old roads when a ring closes', 'Plans one run behind the other', 'Throws the old link away'] },
    { name: 'A hamlet changes its boss', in: { places: 5, roads: [[1, 2], [3, 0], [4, 1], [1, 3], [3, 4]] }, breaks: 'Giving a hamlet a new link and forgetting the old one. With it, a whole group gets lost.', catches: ['Takes a hamlet with a clear road as joined', 'Throws the old link away'] },
    { name: 'Roads that lead back', in: { places: 3, roads: [[0, 0], [1, 2], [1, 1], [2, 2], [0, 2], [0, 0]] }, breaks: 'Skipping the days of roads that join nothing. They lie inside the run and have to be counted.' },
    { name: 'Every day is needed', in: { places: 6, roads: [[5, 2], [2, 0], [0, 4], [4, 1], [1, 3]] }, breaks: 'Stopping a day too early. The hamlets lie in one line, and the last one is joined on the last day.' },
    { name: 'Largest size, by chance', size: 100000, make: (r, n, places = Math.max(2, Math.floor(n / 20))) => ({ places, roads: r.list(n, () => [r.int(0, places - 1), r.int(0, places - 1)]) }), breaks: 'Beginning anew for each first day. It takes thousands of days until the last hamlet is joined, and there are 100,000 first days.', catches: ['Begins right behind the day that falls out', 'Keeps the old roads when a ring closes', 'Plans one run behind the other', 'Throws the old link away', 'each-first-day'] },
    { name: 'Largest size, round and round', size: 100000, make: (r, n, places = Math.max(2, n >> 1)) => ({ places, roads: range(0, n).map((i) => [i % places, (i + 1) % places]) }), want: ({ places }) => places - 1, breaks: 'Long ways. The plough drives in a circle from number to number. Each later road closes a ring of 50,000 hamlets, and without lots they all hang in one chain.', catches: ['Throws the old link away', 'each-first-day', 'walk-round-the-ring: python, js, cpp'], near: ['walk-round-the-ring: java'] },
    { name: 'Largest size, one hamlet stays alone', size: 100000, make: (r, n, places = Math.max(3, n >> 1), at = mixed(r, places)) => ({ places, roads: range(0, n).map((i) => [at[i % (places - 1)], at[(i + 1) % (places - 1)]]) }), want: () => -1, breaks: 'Hoping that a run ends early. No road ever leads to one of the hamlets, so each run goes on to the last day.', catches: ['each-first-day', 'walk-round-the-ring'] },
    { name: 'Largest size, first and last day needed', size: 100000, make: (r, n, places = Math.max(4, n >> 1), at = mixed(r, places)) => ({ places, roads: range(0, n).map((i) => (i === 0 ? [at[0], at[2]] : i === n - 1 ? [at[1], at[2]] : [at[2 + (i % (places - 2))], at[2 + ((i + 1) % (places - 2))]])) }), want: ({ roads }) => roads.length, breaks: 'Letting go of the first day too early. Two hamlets have only one road each, on the very first and the very last day.', catches: ['Begins right behind the day that falls out', 'Throws the old link away', 'each-first-day', 'walk-round-the-ring'] },
  ],
  random(r, n) {
    if (n) { const places = Math.max(2, n >> 3); return { places, roads: r.list(n, () => [r.int(0, places - 1), r.int(0, places - 1)]) } }
    const places = r.int(1, 6)
    return { places, roads: r.list(r.int(1, 10), () => [r.int(0, places - 1), r.int(0, places - 1)]) }
  },
  worst: (n) => { const places = Math.max(2, n >> 2); return { places, roads: range(0, n).map((i) => [(i * 7) % places, (i * 7 + 7) % places]) } },

  approaches: [
    {
      id: 'each-first-day',
      name: 'Hire the plough anew from every first day',
      time: 'O(m²)', space: 'O(n)',
      cost: 'Each of the m first days begins with n lonely hamlets and may run to the end of the plan. With 100,000 days that are up to 5 billion roads to put in.',
      idea: [
        'Fix the first day and let the plough drive. At the beginning every hamlet is a group of its own. A road between two groups makes one of them, and a road inside a group changes nothing.',
        'To see quickly whether two hamlets are in one group, let each point to another one of its group. Whoever points to itself is the top, and two hamlets belong together if they have the same top.',
        'When one group is left, note the number of days. Then begin again one day later. A run that is as long as the best one does not have to go on.',
      ],
      right: 'The groups are right after every day, because a road joins just the groups of its two ends. Roads only ever join, so the first day with a single group is the earliest last day for this first day. Every first day gets its turn, so the shortest run is among them.',
      use: 'For short plans, or when a few days are always enough. It also checks the faster ways.',
      views: { days: { type: 'row', label: 'road that is cleared on each day' }, valley: { type: 'graph', label: 'clear roads of this run, with their day' } },
      *steps({ places, roads }) {
        const m = roads.length, show = (from, to, tone, hamlets) => ({ days: { cells: names(roads), span: to >= from ? { hired: [from, to] } : {}, tone: { [tone]: range(from, to + 1), gone: range(0, from) } }, valley: { nodes: range(0, places), ...spots(places), edges: lines(roads, range(from, to + 1)), tone: hamlets, paths: { [tone]: range(from, to + 1).map((d) => roads[d]) } } })
        if (places === 1) { yield { at: 'alone', say: 'There is a single hamlet. Nobody has to go anywhere, so 0 days are enough.', vars: {}, ...show(0, -1, 'now', {}) }; return 0 }
        let best = m + 1
        yield { at: 'begin', say: `No run is known yet. ${m + 1} stands for "none", because the plan has only ${daysOf(m)}.`, vars: { best }, ...show(0, -1, 'now', {}) }
        for (let first = 0; first < m; first++) {
          const up = range(0, places)
          let groups = places, day = first, full = false
          for (; day < m && day - first + 1 < best && !full; day++) { const a = top(up, roads[day][0]), b = top(up, roads[day][1]); if (a !== b) { up[a] = b; groups--; full = groups === 1 } }
          const tried = day - first, biggest = range(0, places).map((x) => range(0, places).filter((y) => top(up, y) === top(up, x))).sort((a, b) => b.length - a.length)[0]
          if (full) best = tried
          yield { at: ['hire', ...(groups < places ? ['join'] : []), ...(full ? ['full'] : [])], say: full ? `From day ${first} on, all hamlets are joined after ${daysOf(tried)}. That is the shortest run so far.` : !tried ? `From day ${first} on nothing is tried. No run is shorter than one day.` : `From day ${first} on, ${daysOf(tried)} ${tried === 1 ? 'leaves' : 'leave'} ${groups} groups. ${day < m ? 'One day more would be no better than the best run.' : 'Here the plan ends.'}`, vars: { first, best }, ...show(first, day - 1, full ? 'good' : 'bad', full ? {} : { bad: range(0, places).filter((x) => !biggest.includes(x)) }) }
        }
        yield { at: 'end', say: best > m ? 'No first day led to a single group. Return -1.' : `Every first day had its turn. The shortest run takes ${daysOf(best)}.`, vars: { best }, ...show(0, -1, 'now', {}) }
        return best > m ? -1 : best
      },
      code: {
        python: `
def fewest_days(places, roads):
    if places == 1:
        return 0                                 #@ alone
    best = len(roads) + 1                        #@ begin
    for first in range(len(roads)):
        up, groups = list(range(places)), places  #@ hire
        for day in range(first, min(len(roads), first + best - 1)):
            a, b = roads[day]
            while up[a] != a:                    #@ join
                up[a] = a = up[up[a]]
            while up[b] != b:                    #@ join
                up[b] = b = up[up[b]]
            if a != b:
                up[a] = b                        #@ join
                groups -= 1                      #@ join
                if groups == 1:
                    best = day - first + 1       #@ full
                    break                        #@ full
    return best if best <= len(roads) else -1    #@ end
`,
        js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;                    //@ alone
  const up = new Int32Array(places);
  const top = (x) => {
    while (up[x] !== x) x = up[x] = up[up[x]];
    return x;
  };
  let best = roads.length + 1;                   //@ begin
  for (let first = 0; first < roads.length; first++) {
    for (let x = 0; x < places; x++) up[x] = x;  //@ hire
    let groups = places;                         //@ hire
    for (let day = first; day < roads.length && day - first + 1 < best; day++) {
      const a = top(roads[day][0]), b = top(roads[day][1]);   //@ join
      if (a === b) continue;
      up[a] = b;                                 //@ join
      groups--;                                  //@ join
      if (groups === 1) {
        best = day - first + 1;                  //@ full
        break;                                   //@ full
      }
    }
  }
  return best <= roads.length ? best : -1;       //@ end
}
`,
        java: `
class Solution {
  private static int top(int[] up, int x) {
    while (up[x] != x) x = up[x] = up[up[x]];
    return x;
  }

  static int fewestDays(int places, int[][] roads) {
    if (places == 1) return 0;                   //@ alone
    int[] up = new int[places];
    int best = roads.length + 1;                 //@ begin
    for (int first = 0; first < roads.length; first++) {
      for (int x = 0; x < places; x++) up[x] = x;   //@ hire
      int groups = places;                       //@ hire
      for (int day = first; day < roads.length && day - first + 1 < best; day++) {
        int a = top(up, roads[day][0]), b = top(up, roads[day][1]);   //@ join
        if (a == b) continue;
        up[a] = b;                               //@ join
        groups--;                                //@ join
        if (groups == 1) {
          best = day - first + 1;                //@ full
          break;                                 //@ full
        }
      }
    }
    return best <= roads.length ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int topOf(vector<int>& up, int x) {
  while (up[x] != x) x = up[x] = up[up[x]];
  return x;
}

int fewestDays(int places, const vector<vector<int>>& roads) {
  if (places == 1) return 0;                     //@ alone
  const int m = roads.size();
  vector<int> up(places);
  int best = m + 1;                              //@ begin
  for (int first = 0; first < m; first++) {
    iota(up.begin(), up.end(), 0);               //@ hire
    int groups = places;                         //@ hire
    for (int day = first; day < m && day - first + 1 < best; day++) {
      int a = topOf(up, roads[day][0]), b = topOf(up, roads[day][1]);   //@ join
      if (a == b) continue;
      up[a] = b;                                 //@ join
      groups--;                                  //@ join
      if (groups == 1) {
        best = day - first + 1;                  //@ full
        break;                                   //@ full
      }
    }
  }
  return best <= m ? best : -1;                  //@ end
}
`,
      },
    },
    {
      id: 'walk-round-the-ring',
      name: 'Keep the newest roads, walk round the ring',
      time: 'O(m · n)', space: 'O(m + n)', growth: false,
      cost: 'For m days and n hamlets. The way upwards and the ring can lead through all hamlets, and both are walked on every day. 50,000 days with rings of 50,000 hamlets make billions of steps.',
      idea: [
        'For each last day look for the latest first day. It never moves back: what is enough for an early first day stays enough when more roads come behind. So this is a window over the plan. But a union-find cannot let a road go.',
        'So keep only roads that matter. When the new road closes a ring, one road of the ring can go, and all hamlets stay joined. Let the **oldest** one go. The newer roads stay longer in every window to come.',
        'The network never has a ring then. Hang it up like a tree at some hamlet, and each one knows who is above it and since which day. To put in a road from `a` to `b`, turn the tree so that `a` is at the top, and walk up from `b`. If you arrive at `a`, that was the ring.',
        'When all hamlets are in one tree, each of its roads is needed. The oldest one tells where the window begins.',
      ],
      right: [
        'A road that goes has a way around it that is made of newer roads only. Any window that holds the old road and today holds these as well, so nothing is ever missed without it.',
        'And the roads that stay are all needed: take the oldest one out, and its tree falls into two parts. If a newer road joined them, the two would lie on one ring, and the old road would have left it. So no later first day is enough, and the window is as short as it can be for this last day.',
      ],
      use: 'When rings are short, as on most maps. Then it is as fast as the best way, and you get the real roads of the network with it.',
      views: { days: { type: 'row', label: 'road that is cleared on each day' }, valley: { type: 'graph', label: 'newest roads without a ring, with their day' } },
      *steps({ places, roads }) {
        const m = roads.length, up = Array(places).fill(-1), since = Array(places).fill(-1), needed = Array(m).fill(false)
        let groups = places, first = 0, best = m + 1
        const show = (today, { tone = {}, hamlets = {}, lit = {}, extra = [] } = {}) => ({ vars: { groups, first, best }, days: { cells: names(roads), span: groups === 1 && today >= first ? { window: [first, today] } : {}, tone: { kept: range(0, today).filter((d) => needed[d] && !Object.values(tone).flat().includes(d)), gone: range(0, today).filter((d) => !needed[d] && !Object.values(tone).flat().includes(d)), ...tone } }, valley: { nodes: range(0, places), ...spots(places), edges: [...range(0, places).filter((x) => up[x] >= 0).map((x) => [x, up[x], since[x]]), ...extra], tone: hamlets, paths: lit } })
        if (places === 1) { yield { at: 'alone', say: 'There is a single hamlet, so 0 days are enough.', ...show(0), vars: {} }; return 0 }
        yield { at: 'begin', say: `No road is clear. ${places} hamlets are ${places} groups, and no run is known yet.`, ...show(0) }
        for (let today = 0; today < m; today++) {
          const [a, b] = roads[today]
          if (a === b) { yield { at: 'loop', say: `Day ${today}: this road begins and ends at ${a}. It joins nothing.`, ...show(today, { tone: { gone: [today] }, hamlets: { now: [a] } }) }; continue }
          let x = a, below = -1, day = -1
          while (x >= 0) { const following = up[x], older = since[x]; up[x] = below; since[x] = day; below = x; day = older; x = following }
          const way = [b]
          let oldest = b
          for (x = b; up[x] >= 0; x = up[x]) { if (since[x] < since[oldest]) oldest = x; way.push(up[x]) }
          let say, tone = { now: [today] }, lit = { now: [[a, b]] }, extra = [], dropped = false
          if (x === a) {
            const gone = since[oldest], other = up[oldest]
            needed[gone] = false; up[oldest] = -1; dropped = true
            tone = { now: [today], bad: [gone] }
            if (way.length > 2) { extra = [[oldest, other, gone]]; lit = { now: [[a, b]], bad: [[oldest, other]], pair: way.slice(1).map((y, i) => [way[i], y]).filter(([p, q]) => !(p === oldest && q === other)) } }
            say = way.length > 2 ? `Day ${today}: ${a}–${b} closes the ring ${[...way].reverse().join(', ')}. Its oldest road, ${roads[gone][0]}–${roads[gone][1]} of day ${gone}, can go.` : `Day ${today}: ${a}–${b} is cleared again. That makes day ${gone} needless.`
          } else {
            groups--
            say = `Day ${today}: ${a}–${b} joins two groups. ${groups === 1 ? 'Now there is only one.' : `${groups} are left.`}`
          }
          up[a] = b; since[a] = today; needed[today] = true
          const was = best
          if (groups === 1) { while (!needed[first]) first++; best = Math.min(best, today - first + 1) }
          const drawn = show(today, { tone, lit, extra, hamlets: { now: [a, b] } })
          yield { at: ['turn', ...(way.length > 1 ? ['walk'] : []), dropped ? 'drop' : 'join', 'add', ...(groups === 1 ? ['trim'] : [])], say, ...drawn }
          if (groups === 1) yield { at: 'trim', say: `The oldest road left is from day ${first}. Days ${first} to ${today} are ${daysOf(today - first + 1)}, ${best < was ? 'the shortest run so far' : `no better than ${best}`}.`, ...show(today, { tone: { [best < was ? 'good' : 'pair']: range(first, today + 1).filter((d) => needed[d]) }, lit: { [best < was ? 'good' : 'pair']: range(0, places).filter((y) => up[y] >= 0).map((y) => [y, up[y]]) } }) }
        }
        yield { at: 'end', say: best > m ? 'The plan is over, and there is still more than one group. Return -1.' : `The plan is over. The shortest run takes ${daysOf(best)}.`, ...show(m - 1) }
        return best > m ? -1 : best
      },
      code: {
        python: `
def fewest_days(places, roads):
    if places == 1:
        return 0                                 #@ alone
    up, since = [-1] * places, [-1] * places     #@ begin
    needed = [False] * len(roads)                #@ begin
    groups, first, best = places, 0, len(roads) + 1   #@ begin
    for today, (a, b) in enumerate(roads):
        if a == b:
            continue                             #@ loop
        x, below, day = a, -1, -1
        while x >= 0:                            #@ turn
            following, older = up[x], since[x]
            up[x], since[x] = below, day         #@ turn
            x, below, day = following, x, older
        x = oldest = b
        while up[x] >= 0:                        #@ walk
            if since[x] < since[oldest]:
                oldest = x
            x = up[x]
        if x == a:
            needed[since[oldest]] = False        #@ drop
            up[oldest] = -1                      #@ drop
        else:
            groups -= 1                          #@ join
        up[a], since[a], needed[today] = b, today, True   #@ add
        if groups == 1:
            while not needed[first]:             #@ trim
                first += 1
            best = min(best, today - first + 1)  #@ trim
    return best if best <= len(roads) else -1    #@ end
`,
        js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;                    //@ alone
  const up = new Int32Array(places).fill(-1), since = new Int32Array(places).fill(-1);   //@ begin
  const needed = new Uint8Array(roads.length);   //@ begin
  let groups = places, first = 0, best = roads.length + 1;   //@ begin
  for (let today = 0; today < roads.length; today++) {
    const [a, b] = roads[today];
    if (a === b) continue;                       //@ loop
    let x = a, below = -1, day = -1;
    while (x >= 0) {                             //@ turn
      const following = up[x], older = since[x];
      up[x] = below;                             //@ turn
      since[x] = day;                            //@ turn
      below = x;
      day = older;
      x = following;
    }
    let oldest = b;
    x = b;
    while (up[x] >= 0) {                         //@ walk
      if (since[x] < since[oldest]) oldest = x;
      x = up[x];
    }
    if (x === a) {
      needed[since[oldest]] = 0;                 //@ drop
      up[oldest] = -1;                           //@ drop
    } else {
      groups--;                                  //@ join
    }
    up[a] = b;                                   //@ add
    since[a] = today;                            //@ add
    needed[today] = 1;                           //@ add
    if (groups === 1) {
      while (!needed[first]) first++;            //@ trim
      best = Math.min(best, today - first + 1);  //@ trim
    }
  }
  return best <= roads.length ? best : -1;       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestDays(int places, int[][] roads) {
    if (places == 1) return 0;                   //@ alone
    int[] up = new int[places], since = new int[places];   //@ begin
    Arrays.fill(up, -1);                         //@ begin
    Arrays.fill(since, -1);                      //@ begin
    boolean[] needed = new boolean[roads.length];   //@ begin
    int groups = places, first = 0, best = roads.length + 1;   //@ begin
    for (int today = 0; today < roads.length; today++) {
      int a = roads[today][0], b = roads[today][1];
      if (a == b) continue;                      //@ loop
      int x = a, below = -1, day = -1;
      while (x >= 0) {                           //@ turn
        int following = up[x], older = since[x];
        up[x] = below;                           //@ turn
        since[x] = day;                          //@ turn
        below = x;
        day = older;
        x = following;
      }
      int oldest = b;
      x = b;
      while (up[x] >= 0) {                       //@ walk
        if (since[x] < since[oldest]) oldest = x;
        x = up[x];
      }
      if (x == a) {
        needed[since[oldest]] = false;           //@ drop
        up[oldest] = -1;                         //@ drop
      } else {
        groups--;                                //@ join
      }
      up[a] = b;                                 //@ add
      since[a] = today;                          //@ add
      needed[today] = true;                      //@ add
      if (groups == 1) {
        while (!needed[first]) first++;          //@ trim
        best = Math.min(best, today - first + 1);   //@ trim
      }
    }
    return best <= roads.length ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestDays(int places, const vector<vector<int>>& roads) {
  if (places == 1) return 0;                     //@ alone
  const int m = roads.size();
  vector<int> up(places, -1), since(places, -1);   //@ begin
  vector<char> needed(m, 0);                     //@ begin
  int groups = places, first = 0, best = m + 1;  //@ begin
  for (int today = 0; today < m; today++) {
    const int a = roads[today][0], b = roads[today][1];
    if (a == b) continue;                        //@ loop
    int x = a, below = -1, day = -1;
    while (x >= 0) {                             //@ turn
      const int following = up[x], older = since[x];
      up[x] = below;                             //@ turn
      since[x] = day;                            //@ turn
      below = x;
      day = older;
      x = following;
    }
    int oldest = b;
    x = b;
    while (up[x] >= 0) {                         //@ walk
      if (since[x] < since[oldest]) oldest = x;
      x = up[x];
    }
    if (x == a) {
      needed[since[oldest]] = 0;                 //@ drop
      up[oldest] = -1;                           //@ drop
    } else {
      groups--;                                  //@ join
    }
    up[a] = b;                                   //@ add
    since[a] = today;                            //@ add
    needed[today] = 1;                           //@ add
    if (groups == 1) {
      while (!needed[first]) first++;            //@ trim
      best = min(best, today - first + 1);       //@ trim
    }
  }
  return best <= m ? best : -1;                  //@ end
}
`,
      },
    },
    {
      id: 'hang-by-lot',
      name: 'Hang the lower lot under the higher one',
      time: 'O(m · log n)', space: 'O(m + n)', growth: false,
      cost: 'For m days and n hamlets. On a way up the lots only rise. If they are drawn by chance, such a way has about ln n links on average, 11 for 50,000 hamlets. Each day changes links along two of these ways.',
      idea: [
        'Leave the real roads aside and keep a union-find in which each link says since which day it holds. **Two hamlets are joined by roads of day d or later if both climb to the same top over links from day d on.**',
        'Draw a lot for each hamlet. The one with the lower lot always hangs under the one with the higher lot. So every way up is short, like in a treap.',
        'A new road: hang its lower end under the other one, since today. If it hung somewhere before, that link is not lost. From its day on, the old boss belongs to the same group, which now holds the other end too. So the old link goes on between these two, with its **old** day, and looks for its place in the same way.',
        'In the end a top without a link gets hung, and two groups are one. Or both ends climb to the same hamlet, and this day is needed no longer. It is the oldest of the ring, and nobody walked round it.',
      ],
      right: [
        'Look at any day d and only at links from day d on. Putting in the new link joins the two groups of its ends, as the road does. The link that it pushes away is put in again with its own day, between its old boss and a hamlet that has just been joined to the lower end. So for every d not newer than that day the groups stay whole, and for a newer d the link did not count anyway.',
        'A day falls out only when its two ends are joined by newer links already. So the days that stay are the newest roads without a ring. If there is one group, the oldest of them has no way around it, and the window has to begin there.',
      ],
      use: 'When roads come day by day and you ask again and again for the newest ones that hold all together. A link-cut tree does the same job and keeps the real roads, but takes ten times the code.',
      views: { days: { type: 'row', label: 'road that is cleared on each day' }, links: { type: 'tree', label: 'who hangs under whom. Small: since which day' }, lots: { type: 'row', label: 'order of the lots, hamlets counted from 0' } },
      *steps({ places, roads }) {
        const m = roads.length, up = range(0, places), since = Array(places).fill(-1), needed = Array(m).fill(true), lot = draw(places)
        const order = [...lot].sort((a, b) => a - b), rank = lot.map((l) => order.indexOf(l) + 1)
        let groups = places, first = 0, best = m + 1
        const show = (today, { tone = {}, hamlets = {}, lots = {} } = {}) => ({
          vars: { groups, first, best },
          days: { cells: names(roads), span: groups === 1 && today >= first ? { window: [first, today] } : {}, tone: { kept: range(0, today + 1).filter((d) => needed[d] && !Object.values(tone).flat().includes(d)), gone: range(0, today).filter((d) => !needed[d] && !Object.values(tone).flat().includes(d)), ...tone } },
          links: { cells: range(0, places), kids: range(0, places).map((x) => range(0, places).filter((y) => y !== x && up[y] === x)), root: range(0, places).filter((x) => up[x] === x), notes: Object.fromEntries(range(0, places).filter((x) => up[x] !== x).map((x) => [x, `${since[x]}`])), tone: hamlets },
          lots: { cells: rank, tone: lots },
        })
        if (places === 1) { yield { at: 'alone', say: 'There is a single hamlet, so 0 days are enough.', ...show(-1), vars: {} }; return 0 }
        yield { at: 'begin', say: 'Every hamlet has its lot. Nobody hangs under anybody yet, and no run is known.', ...show(-1) }
        for (let today = 0; today < m; today++) {
          let [a, b] = roads[today], day = today, text = `Day ${today}, ${a}–${b}: `
          const was = best
          while (day >= 0) {
            const from = [a, b]
            while (since[a] > day) a = up[a]
            while (since[b] > day) b = up[b]
            const climbed = from[0] !== from[1]
            if (a === b) {
              needed[day] = false
              yield { at: ['climb', 'drop'], say: `${day === today ? `${text}this road joins nothing.` : climbed ? `The old link of day ${day} is between ${from[0]} and ${from[1]}. Over newer links both climb to ${a}, so day ${day} is not needed any more.` : `The old link of day ${day} went to ${from[0]} as well. So day ${day} is not needed any more.`}`, ...show(today, { tone: { bad: [day], ...(day === today ? {} : { now: [today] }) }, hamlets: { now: [a], ...(climbed ? { pair: [...new Set(from)].filter((x) => x !== a) } : {}) } }) }
              break
            }
            if (lot[a] > lot[b]) [a, b] = [b, a]
            const boss = up[a], older = since[a]
            up[a] = b; since[a] = day
            if (older < 0) groups--
            yield { at: [...(day === today ? ['today'] : []), 'hang', 'free', ...(older < 0 ? ['join'] : [])], say: `${day === today ? text : `The old link of day ${day} now joins ${a} and ${b}: `}${a} has the lower lot and hangs under ${b}. ${older < 0 ? (groups === 1 ? 'Now there is one group.' : `${groups} groups are left.`) : `Its link of day ${older} to ${boss} comes free.`}`, ...show(today, { tone: { now: [day] }, hamlets: { now: [a], pair: [b] }, lots: { now: [a], pair: [b] } }) }
            a = boss; day = older
          }
          if (groups > 1) continue
          while (!needed[first]) first++
          best = Math.min(best, today - first + 1)
          yield { at: 'trim', say: `All hang together, and day ${first} is the oldest one needed. Days ${first} to ${today} are ${daysOf(today - first + 1)}, ${best < was ? 'the shortest run so far' : `no better than ${best}`}.`, ...show(today, { tone: { [best < was ? 'good' : 'pair']: range(first, today + 1).filter((d) => needed[d]) } }) }
        }
        yield { at: 'end', say: best > m ? 'The plan is over, and there is still more than one group. Return -1.' : `The plan is over. The shortest run takes ${daysOf(best)}.`, ...show(m - 1) }
        return best > m ? -1 : best
      },
      code: {
        python: `
def fewest_days(places, roads):
    if places == 1:
        return 0                                 #@ alone
    up, since = list(range(places)), [-1] * places   #@ begin
    lot, seed = [], 1
    for _ in range(places):                      #@ begin
        seed = seed * 16807 % 2147483647
        lot.append(seed)                         #@ begin
    needed = [True] * len(roads)                 #@ begin
    groups, first, best = places, 0, len(roads) + 1   #@ begin
    for today, (a, b) in enumerate(roads):       #@ today
        day = today                              #@ today
        while day >= 0:
            while since[a] > day:                #@ climb
                a = up[a]
            while since[b] > day:                #@ climb
                b = up[b]
            if a == b:
                break
            if lot[a] > lot[b]:
                a, b = b, a
            boss, older = up[a], since[a]
            up[a], since[a] = b, day             #@ hang
            a, day = boss, older                 #@ free
        if day >= 0:
            needed[day] = False                  #@ drop
        else:
            groups -= 1                          #@ join
        if groups == 1:
            while not needed[first]:             #@ trim
                first += 1
            best = min(best, today - first + 1)  #@ trim
    return best if best <= len(roads) else -1    #@ end
`,
        js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;                    //@ alone
  const up = new Int32Array(places).map((_, x) => x);   //@ begin
  const since = new Int32Array(places).fill(-1);   //@ begin
  const lot = new Int32Array(places);
  for (let x = 0, seed = 1; x < places; x++) {   //@ begin
    seed = (seed * 16807) % 2147483647;
    lot[x] = seed;                               //@ begin
  }
  const needed = new Uint8Array(roads.length).fill(1);   //@ begin
  let groups = places, first = 0, best = roads.length + 1;   //@ begin
  for (let today = 0; today < roads.length; today++) {
    let [a, b] = roads[today], day = today;      //@ today
    while (day >= 0) {
      while (since[a] > day) a = up[a];          //@ climb
      while (since[b] > day) b = up[b];          //@ climb
      if (a === b) break;
      if (lot[a] > lot[b]) [a, b] = [b, a];
      const boss = up[a], older = since[a];
      up[a] = b;                                 //@ hang
      since[a] = day;                            //@ hang
      a = boss;                                  //@ free
      day = older;                               //@ free
    }
    if (day >= 0) needed[day] = 0;               //@ drop
    else groups--;                               //@ join
    if (groups === 1) {
      while (!needed[first]) first++;            //@ trim
      best = Math.min(best, today - first + 1);  //@ trim
    }
  }
  return best <= roads.length ? best : -1;       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int fewestDays(int places, int[][] roads) {
    if (places == 1) return 0;                   //@ alone
    int[] up = new int[places], since = new int[places], lot = new int[places];   //@ begin
    long seed = 1;
    for (int x = 0; x < places; x++) {
      up[x] = x;                                 //@ begin
      since[x] = -1;                             //@ begin
      seed = seed * 16807 % 2147483647;
      lot[x] = (int) seed;                       //@ begin
    }
    boolean[] needed = new boolean[roads.length];
    Arrays.fill(needed, true);                   //@ begin
    int groups = places, first = 0, best = roads.length + 1;   //@ begin
    for (int today = 0; today < roads.length; today++) {
      int a = roads[today][0], b = roads[today][1], day = today;   //@ today
      while (day >= 0) {
        while (since[a] > day) a = up[a];        //@ climb
        while (since[b] > day) b = up[b];        //@ climb
        if (a == b) break;
        if (lot[a] > lot[b]) { int other = a; a = b; b = other; }
        int boss = up[a], older = since[a];
        up[a] = b;                               //@ hang
        since[a] = day;                          //@ hang
        a = boss;                                //@ free
        day = older;                             //@ free
      }
      if (day >= 0) needed[day] = false;         //@ drop
      else groups--;                             //@ join
      if (groups == 1) {
        while (!needed[first]) first++;          //@ trim
        best = Math.min(best, today - first + 1);   //@ trim
      }
    }
    return best <= roads.length ? best : -1;     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestDays(int places, const vector<vector<int>>& roads) {
  if (places == 1) return 0;                     //@ alone
  const int m = roads.size();
  vector<int> up(places), since(places, -1), lot(places);   //@ begin
  long long seed = 1;
  for (int x = 0; x < places; x++) {
    up[x] = x;                                   //@ begin
    seed = seed * 16807 % 2147483647;
    lot[x] = seed;                               //@ begin
  }
  vector<char> needed(m, 1);                     //@ begin
  int groups = places, first = 0, best = m + 1;  //@ begin
  for (int today = 0; today < m; today++) {
    int a = roads[today][0], b = roads[today][1], day = today;   //@ today
    while (day >= 0) {
      while (since[a] > day) a = up[a];          //@ climb
      while (since[b] > day) b = up[b];          //@ climb
      if (a == b) break;
      if (lot[a] > lot[b]) swap(a, b);
      const int boss = up[a], older = since[a];
      up[a] = b;                                 //@ hang
      since[a] = day;                            //@ hang
      a = boss;                                  //@ free
      day = older;                               //@ free
    }
    if (day >= 0) needed[day] = 0;               //@ drop
    else groups--;                               //@ join
    if (groups == 1) {
      while (!needed[first]) first++;            //@ trim
      best = min(best, today - first + 1);       //@ trim
    }
  }
  return best <= m ? best : -1;                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the old roads when a ring closes',
      js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;
  const up = Array.from({ length: places }, (_, i) => i);
  const top = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  let groups = places, first = -1;
  for (let day = 0; day < roads.length; day++) {
    const a = top(roads[day][0]), b = top(roads[day][1]);
    if (a === b) continue;
    if (first < 0) first = day;
    up[a] = b;
    if (--groups === 1) return day - first + 1;
  }
  return -1;
}
`,
    },
    {
      name: 'Takes a hamlet with a clear road as joined',
      js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;
  const clear = new Array(places).fill(0);
  let reached = 0, first = 0, best = roads.length + 1;
  for (let day = 0; day < roads.length; day++) {
    for (const x of roads[day]) if (clear[x]++ === 0) reached++;
    while (reached === places) {
      best = Math.min(best, day - first + 1);
      for (const x of roads[first++]) if (--clear[x] === 0) reached--;
    }
  }
  return best <= roads.length ? best : -1;
}
`,
    },
    { name: 'Begins right behind the day that falls out', js: but(['if (day >= 0) needed[day] = 0; else groups--;', 'if (day >= 0) first = Math.max(first, day + 1); else groups--;'], ['while (!needed[first]) first++;', '']) },
    {
      name: 'Plans one run behind the other',
      js: `
function fewestDays(places, roads) {
  if (places === 1) return 0;
  let up = Array.from({ length: places }, (_, i) => i), groups = places, first = 0, best = roads.length + 1;
  const top = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x; };
  for (let day = 0; day < roads.length; day++) {
    const a = top(roads[day][0]), b = top(roads[day][1]);
    if (a === b) continue;
    up[a] = b;
    if (--groups > 1) continue;
    best = Math.min(best, day - first + 1);
    up = up.map((_, i) => i); groups = places; first = day + 1;
  }
  return best <= roads.length ? best : -1;
}
`,
    },
    { name: 'Throws the old link away', js: but(['a = boss; day = older;', 'day = older; break;']) },
    { name: 'Finds no run for a single hamlet', js: but(['if (places === 1) return 0;', 'if (places === 1) return -1;']) },
  ],
  mistakes: [
    { title: 'Counting hamlets that have a clear road', text: 'It is tempting to count for each hamlet how many clear roads it has, because such counters can go up and down. But two roads that do not touch give four hamlets a clear road and still leave two parts.', wrong: 'Takes a hamlet with a clear road as joined', shows: { places: 4, roads: [[2, 1], [3, 0], [3, 2]] } },
    { title: 'Letting the newest road go', text: 'A union-find leaves out a road whose ends are joined already. Here it is the other way round: the new road stays and the oldest one of the ring goes, or the window drags its first day along for ever.', wrong: 'Keeps the old roads when a ring closes', shows: { places: 3, roads: [[1, 2], [1, 2], [2, 0]] } },
    { title: 'Moving the first day behind the road that went', text: 'The ring tells only which road of the **ring** is the oldest. Somewhere else an older one may be the only way to a hamlet. Move the first day on only past days that are really needless.', wrong: 'Begins right behind the day that falls out', shows: { places: 3, roads: [[2, 0], [1, 2], [2, 1]] } },
    { title: 'Forgetting the link that was pushed away', text: 'When a hamlet gets a new boss, its old link has to be put in again, with its old day. It still holds the group of the old boss.', wrong: 'Throws the old link away', shows: { places: 3, roads: [[0, 1], [0, 2]] } },
  ],
  questions: [
    { q: 'Why can a union-find not take a road out again?', a: 'It only knows who belongs together, not why. If 1 and 3 are in one group and the road between them goes, they may still be joined by way of 4. Finding that out means looking at all roads of the group again.' },
    { q: 'Why does the oldest road of a ring go, and not any other?', a: 'Every road of a ring can be left out without breaking the group. But the window drops old days first. The oldest road would be the first one to be lost, so it is the only one that no later window ever misses.' },
    { q: 'Do the lots have to be drawn by chance?', a: 'The answer is right with any order. Chance only keeps the ways up short. In the order of their numbers, a long road through 0, 1, 2 and so on would hang 50,000 hamlets in one chain. The code draws them with a small generator that always begins with the same number, so that each run is alike. A real shuffle does as well.' },
    { q: 'What has this to do with a minimum spanning tree?', a: 'It is one, with the newest roads as the cheapest ones. Every day a road comes in that is cheaper than all before, and the tree is put right. In the same way you can keep a cheapest network while roads with any price are added.' },
    { q: 'Could I use the sliding window with two stacks?', a: 'It works for everything that can be joined quickly, such as divisors or sums. Two halves of a network cannot: to join them you need the groups of all hamlets, 50,000 entries for each question.' },
  ],
  related: ['cheapest-network-that-connects-all', 'since-when-are-two-people-connected', 'links-that-come-and-go', 'shortest-stretch-without-a-common-factor'],
}
