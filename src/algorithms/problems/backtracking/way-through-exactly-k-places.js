const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const arrow = (xs) => xs.join(' → ')
const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const pairs = (route) => route.slice(1).map((h, i) => [route[i], h])
const COLOURS = ['red', 'blue', 'green', 'yellow', 'pink', 'white', 'orange', 'violet']
const sizeOf = (group) => { let size = 0; for (; group; group &= group - 1) size++; return size }
const lettersOf = (group) => COLOURS.filter((_, c) => (group >> c) & 1).map((name) => name[0].toUpperCase()).join('')
// The first sample: a circle of three, and a dead end on the right
const SAMPLE = '0,2,2,1,1,0,2,3,3,5,5,3,4,1,6,5'
const SPOTS = { [SAMPLE]: [[1.9, 0.1], [1.1, 1.5], [2.7, 1.5], [3.9, 1.1], [0, 0.5], [5, 0.4], [5.9, 1.3]] }
// Two colourings to show there: in the first one each tour has two huts of one colour
const SHOWN = { [SAMPLE]: [[1, 0, 2, 0, 5, 3, 1], [1, 4, 0, 2, 1, 3, 0]] }
const NET = (label) => ({ type: 'graph', label, directed: true })
const netOf = (huts, trails) => (tone = {}, paths = {}, notes) => ({ nodes: upTo(huts), edges: trails, pos: SPOTS[trails.join()], tone, paths, ...(notes && { notes }) })
const isTour = (route, huts, trails, nights) => {
  const there = new Set(trails.map(([a, b]) => a * huts + b))
  return Array.isArray(route) && route.length === nights && new Set(route).size === nights && route.every((h) => Number.isInteger(h) && h >= 0 && h < huts) && pairs(route).every(([a, b]) => there.has(a * huts + b))
}
function firstTour(huts, trails, nights) {
  const out = upTo(huts).map(() => [])
  for (const [a, b] of trails) out[a].push(b)
  const route = []
  const go = (h) => { route.push(h); if (route.length === nights || out[h].some((next) => !route.includes(next) && go(next))) return true; route.pop(); return false }
  return upTo(huts).some(go) ? route : []
}
// Two large huts, 0 and 1, and trails to and from all others up to `last`
const twoLarge = (last) => upTo(last - 1).flatMap((i) => [[0, i + 2], [i + 2, 0], [1, i + 2], [i + 2, 1]])
// One single tour: 990, 950, 600, 966, 786, 975, 983. Behind hut 950 all trails but one end at 958, and sixty other ways
// come to 966 on the same night. Hut 600 stands in the middle of them, by its number and by its place in the list.
const oneDoor = () => {
  const sides = upTo(570), others = upTo(61).map((i) => 570 + i).filter((h) => h !== 600), doors = [...sides.slice(0, 285), 600, ...sides.slice(285)]
  return [
    [990, 950], ...doors.map((h) => [950, h]), ...sides.flatMap((h) => [[h, 958], [958, h]]),
    ...upTo(61).map((i) => [570 + i, 966]), ...upTo(250).map((i) => [966, 661 + i]), [994, 786], ...others.map((h) => [786, h]), [786, 975], [975, 983],
  ]
}

export default {
  rank: 18019,
  title: 'Way through exactly k places',
  known: ['colour coding'],
  also: ['k-path problem', 'simple path with k vertices', 'color coding'],
  level: 'very hard',
  sections: ['advanced-graphs', 'dp-advanced'],
  parts: { backtracking: 'subsets', 'advanced-graphs': 'colouring-and-cliques', 'dp-advanced': 'bitmask-dp' },
  tags: ['randomness', 'bitmask', 'dynamic programming', 'graph', 'backtracking'],
  topics: ['graphs'],
  about: 'A hiking tour with a new hut for every night, on trails that go one way only. Random colours find it among billions of ways.',

  task: [
    'In the mountains there are `huts` huts, numbered from 0. `trails[i] = [a, b]` is a trail from hut a to hut b. It is so steep that you can only walk it in this direction.',
    'You plan a tour of `nights` nights. You may begin in any hut. Each day you take one trail to the next hut, and you never sleep in the same hut twice.',
    'Return the huts of such a tour in their order. If there are several, any of them will do. If there is none, return an empty list.',
  ],
  call: {
    name: 'findTour',
    takes: {
      huts: { type: 'int', label: 'Number of huts', min: 1, max: 1000, most: 8 },
      trails: { type: 'int[][]', label: 'Trails (from, to)', min: 0, max: 999, least: 0, upTo: 5000, most: 16 },
      nights: { type: 'int', label: 'Nights', min: 1, max: 7 },
    },
    gives: 'int[]',
    valid({ huts, trails }) {
      if (trails.some((t) => t.length !== 2)) return 'Each trail needs two huts, such as [0, 3].'
      const far = trails.flat().find((h) => h >= huts)
      if (far !== undefined) return `There is no hut ${far}. With ${huts} ${huts === 1 ? 'hut' : 'huts'} the last one is ${huts - 1}.`
      if (trails.some(([a, b]) => a === b)) return 'A trail has to lead to another hut.'
      if (new Set(trails.map(([a, b]) => a * huts + b)).size < trails.length) return 'From one hut to another there is at most one trail.'
    },
  },
  same: (got, want, { huts, trails, nights }) => (want.length ? isTour(got, huts, trails, nights) : Array.isArray(got) && got.length === 0),
  examples: [
    { in: { huts: 7, trails: [[0, 2], [2, 1], [1, 0], [2, 3], [3, 5], [5, 3], [4, 1], [6, 5]], nights: 5 }, out: [1, 0, 2, 3, 5], why: 'The tour 4, 1, 0, 2, 3 is right as well. But 0, 2, 1, 0, 2 is none: it sleeps twice in hut 0 and in hut 2.' },
    { in: { huts: 5, trails: [[0, 1], [1, 0], [0, 2], [2, 0], [0, 3], [3, 0], [0, 4], [4, 0]], nights: 4 }, out: [], why: 'From each small hut the only trail leads back to hut 0. So a tour has three huts at most, such as 1, 0, 2.' },
    { in: { huts: 3, trails: [[2, 0]], nights: 1 }, out: [0], why: 'For a single night no trail is needed. Hut 1 or hut 2 would be right too.' },
  ],
  limits: [
    { is: '1 to 1,000 huts and 0 to 5,000 trails', so: 'Two large huts and 998 small ones around them are enough for 2 billion ways over five huts. They cannot all be walked.' },
    { is: '1 to 7 nights', so: 'This is the small number to build on. Which huts a way has seen takes up to 7 numbers out of 1,000, but 7 colours out of 8 are only 8 cases.' },
  ],
  hints: [
    'What makes it hard is “never twice”. If you were allowed to come back, you would only note for each night which huts can be reached. What would you have to note in addition?',
    'Give each hut one of 8 colours by chance, and look only for tours on which all colours are different. Such a tour never visits a hut twice. What do you have to remember about a way now?',
    'A try may miss the tour, because two of its huts got the same colour. How likely is it that this happens 1,000 times in a row? And how many tries fit into the bits of one number?',
  ],
  asks: {
    views: { net: NET('huts, and trails that go one way') },
    *steps({ huts, trails }) {
      const net = netOf(huts, trails)
      yield { say: 'Seven huts. Each arrow is a trail that can only be walked in its direction. The tour needs 5 nights.', net: net() }
      yield { say: '0 → 2 → 1 → 0 → 2 follows the arrows, but it comes back to huts 0 and 2. That is not allowed.', net: net({ bad: [0, 2], kept: [1] }, { bad: [[0, 2], [2, 1], [1, 0]] }) }
      yield { say: '0 → 2 → 3 → 5 has four different huts, and there it ends: from 5 you only get back to 3.', net: net({ kept: [0, 2, 3], bad: [5] }, { kept: [[0, 2], [2, 3], [3, 5]] }) }
      yield { say: '1 → 0 → 2 → 3 → 5 has five different huts. Return them in this order. 4, 1, 0, 2, 3 would be right too.', net: net({ good: [1, 0, 2, 3, 5] }, { good: [[1, 0], [0, 2], [2, 3], [3, 5]] }) }
    },
  },
  hidden: [
    { name: 'One hut, one night', in: { huts: 1, trails: [], nights: 1 }, breaks: 'Expecting at least one trail. The tour is hut 0 alone.', catches: ['Counts trails instead of huts'] },
    { name: 'More nights than huts', in: { huts: 3, trails: [[0, 1], [1, 2], [2, 0]], nights: 4 }, breaks: 'Going round in a circle. Three huts are not enough for four nights, so the list is empty.', catches: ['Forgets which huts it has seen'] },
    { name: 'To and fro', in: { huts: 4, trails: [[0, 1], [1, 0], [2, 3], [3, 2]], nights: 3 }, breaks: 'Forbidding only the hut of the last night, or nothing at all. Here each way comes back after one day.', catches: ['Forgets which huts it has seen'] },
    { name: 'Against the numbers', in: { huts: 6, trails: [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0]], nights: 6 }, breaks: 'Searching once and marking huts for good. Only hut 5 begins a tour of six, and a search from hut 0 has already been everywhere else.', catches: ['Marks huts as seen for good'] },
    { name: 'The wrong trail comes first', in: { huts: 6, trails: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 1]], nights: 6 }, breaks: 'Taking the first trail and never trying the second one. From hut 0 the trail to 1 ends at once.', catches: ['Takes the first free trail'] },
    { name: 'A shorter way over the same hut', in: { huts: 7, trails: [[0, 1], [1, 2], [2, 0], [0, 3], [3, 1], [2, 4], [4, 6]], nights: 6 }, breaks: 'Keeping one way for each hut. Two ways arrive at the same hut on the same night, and only one of them can go on.', catches: ['Keeps one way for each hut'] },
    { name: 'Two huts that always look alike', in: { huts: 7, trails: [[2, 1], [5, 1], [1, 6], [6, 2], [3, 4], [4, 0]], nights: 4 }, breaks: 'Taking the colour from the number of the hut. Huts 1 and 5 have the same remainder by 4, so their tour stays hidden in every try.', catches: ['Gives the colours only once', 'Keeps one way for each hut'] },
    { name: 'Two come to hut 0', in: { huts: 5, trails: [[3, 0], [2, 0], [0, 4], [4, 3], [3, 1]], nights: 5 }, breaks: 'Noting only the first way that arrives. Hut 0 is reached from 3 and from 2, but whoever comes from 3 cannot go there again later.', catches: ['Keeps one way for each hut', 'Marks huts as seen for good'] },
    { name: 'Two large huts, no tour', make: () => ({ huts: 1000, trails: twoLarge(999), nights: 7 }), want: () => [], breaks: 'Walking every way. Nobody gets further than five huts, but there are 2 billion ways over five, and all of them have to be given up one by one.', catches: ['every-way', 'Forgets which huts it has seen'] },
    { name: 'One tour behind a wall of ways', make: () => ({ huts: 1000, trails: [...twoLarge(899), ...pairs([917, 903, 945, 931, 910, 938, 924])], nights: 7 }), want: () => [917, 903, 945, 931, 910, 938, 924], breaks: 'Too few colourings. There is one single tour, and a colouring finds it in one of 52 cases.', catches: ['every-way', 'Gives the colours only once', 'Stops after three colourings'] },
    { name: 'One right door among 571', make: () => ({ huts: 1000, trails: oneDoor(), nights: 7 }), want: () => [990, 950, 600, 966, 786, 975, 983], breaks: 'Walking by chance, or giving up after some steps. All doors of hut 950 but one lead into a dead end, and 60 other ways reach hut 966 on the same night.', catches: ['Takes the first free trail', 'Gives the colours only once'] },
    { name: 'Circles of six', make: () => ({ huts: 1000, trails: upTo(166).flatMap((g) => upTo(6).flatMap((a) => upTo(6).filter((b) => b !== a).map((b) => [g * 6 + a, g * 6 + b]))), nights: 7 }), want: () => [], breaks: 'Promising a tour that is none. In groups of six huts there is always a next trail, but never a seventh hut.', catches: ['Forgets which huts it has seen'] },
    {
      name: 'Six levels, 5,000 trails',
      make: (r) => {
        const there = new Set()
        while (there.size < 5000) { const a = r.int(0, 999), b = r.int(0, 165) * 6 + (a % 6) + 1; if (a % 6 < 5 && b < 1000) there.add(a * 1000 + b) }
        return { huts: 1000, trails: [...there].map((x) => [Math.floor(x / 1000), x % 1000]), nights: 7 }
      },
      want: () => [],
      breaks: 'Work for nothing in every round. Each trail leads one level up, and there are six levels, so a tour of seven is missing by one hut.',
    },
    { name: '5,000 trails by chance', size: 1000, make: 'random', breaks: 'Coming back to a hut without noticing. There are many tours here, and nearly every long way is one.' },
  ],
  random: (r, size) => {
    const huts = size || r.int(1, 7), there = new Set(), many = Math.min(huts * (huts - 1), size ? 5 * size : r.int(0, 2 * huts))
    while (there.size < many) { const a = r.int(0, huts - 1), b = r.int(0, huts - 1); if (a !== b) there.add(a * huts + b) }
    return { huts, trails: [...there].map((x) => [Math.floor(x / huts), x % huts]), nights: size ? 7 : r.int(r.chance(0.2) ? 1 : 3, 5) }
  },

  approaches: [
    {
      id: 'every-way',
      name: 'Walk every way, and go back when stuck',
      time: 'O(nᵏ)', space: 'O(n + m)',
      cost: 'For n huts, m trails and k nights: in the worst case nearly every row of huts is a way. Two large huts among 1,000 already give 2 · 998³, which is 2 billion ways over five huts.',
      idea: [
        'Begin in hut 0 and follow a trail to a hut that is not on the way yet. From there go on in the same way.',
        'If the way is long enough, it is a tour. If no trail leads to a new hut, go back by one hut, take it off the way, and try the next trail. When nothing is left, begin in the next hut.',
      ],
      right: 'A hut is only added if it is not on the way, so no tour visits one twice. And every row of different huts that follows the trails is walked sooner or later, unless a tour has been found before. So an empty answer means that there is none.',
      use: 'When there are few trails or a tour is likely. It is also the way to be quite sure that there is none, in small networks.',
      views: { net: NET('the way so far') },
      *steps({ huts, trails, nights }) {
        const net = netOf(huts, trails), out = upTo(huts).map(() => []), route = [], events = []
        for (const [a, b] of trails) out[a].push(b)
        const go = (h) => {
          route.push(h); events.push({ route: [...route] })
          if (route.length === nights) return true
          for (const next of out[h]) if (!route.includes(next) && go(next)) return true
          events.push({ route: [...route], back: true, seen: out[h] })
          route.pop()
          return false
        }
        const found = upTo(huts).some(go), HEAD = 34
        for (const [i, e] of events.entries()) {
          if (events.length > HEAD + 6 && i >= HEAD && i < events.length - 2) continue
          const at = e.route.at(-1), skipped = events.length > HEAD + 6 && i === events.length - 2 ? `${events.length - 2 - HEAD} steps later: ` : '', line = pairs(e.route)
          if (e.back) yield { at: 'back', say: `${skipped}${skipped ? 'h' : 'H'}ut ${at}: ${e.seen.length ? `the ${e.seen.length === 1 ? 'trail' : 'trails'} to ${listed(e.seen)} ${e.seen.length === 1 ? 'does' : 'do'} not help` : 'no trail leads away'}. ${e.route.length > 1 ? `Go back to hut ${e.route.at(-2)}.` : 'No tour begins here.'}`, vars: {}, net: net({ kept: e.route.slice(0, -1), bad: [at] }, { kept: line }) }
          else yield { at: e.route.length === nights ? ['step', 'found'] : 'step', say: `${skipped}${e.route.length === 1 ? `${skipped ? 'b' : 'B'}egin in hut ${at}.` : `${skipped ? 'o' : 'O'}n to hut ${at}: ${arrow(e.route)}.`} ${e.route.length === nights ? `That makes ${nights} ${nights === 1 ? 'night' : 'nights'}.` : `${nights - e.route.length} more to go.`}`, vars: {}, net: net({ kept: e.route.slice(0, -1), now: [at] }, { kept: line }) }
        }
        yield found
          ? { at: 'end', say: `A tour is found. Return ${route.join(', ')}.`, vars: {}, net: net({ good: route }, { good: pairs(route) }) }
          : { at: 'none', say: 'Every hut was tried as the first one. There is no tour, so return an empty list.', vars: {}, net: net() }
        return route
      },
      code: {
        python: `
def find_tour(huts, trails, nights):
    out = [[] for _ in range(huts)]
    for start, goal in trails:
        out[start].append(goal)
    route = []
    seen = [False] * huts

    def go(hut):
        route.append(hut)                                 #@ step
        if len(route) == nights:
            return True                                   #@ found
        seen[hut] = True
        for after in out[hut]:
            if not seen[after] and go(after):
                return True
        seen[hut] = False                                 #@ back
        route.pop()                                       #@ back
        return False

    for hut in range(huts):
        if go(hut):
            return route                                  #@ end
    return []                                             #@ none
`,
        js: `
function findTour(huts, trails, nights) {
  const out = Array.from({ length: huts }, () => []);
  for (const [start, goal] of trails) out[start].push(goal);
  const route = [];
  const seen = new Array(huts).fill(false);

  function go(hut) {
    route.push(hut);                                      //@ step
    if (route.length === nights) return true;             //@ found
    seen[hut] = true;
    for (const after of out[hut]) {
      if (!seen[after] && go(after)) return true;
    }
    seen[hut] = false;                                    //@ back
    route.pop();                                          //@ back
    return false;
  }

  for (let hut = 0; hut < huts; hut++) {
    if (go(hut)) return route;                            //@ end
  }
  return [];                                              //@ none
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> out;
  static int[] route;
  static boolean[] seen;

  // hut is place number size on the way
  static boolean go(int hut, int size) {
    route[size] = hut;                                    //@ step
    if (size + 1 == route.length) return true;            //@ found
    seen[hut] = true;
    for (int after : out.get(hut)) {
      if (!seen[after] && go(after, size + 1)) return true;
    }
    seen[hut] = false;                                    //@ back
    return false;
  }

  static int[] findTour(int huts, int[][] trails, int nights) {
    out = new ArrayList<>();
    for (int hut = 0; hut < huts; hut++) out.add(new ArrayList<>());
    for (int[] trail : trails) out.get(trail[0]).add(trail[1]);
    route = new int[nights];
    seen = new boolean[huts];
    for (int hut = 0; hut < huts; hut++) {
      if (go(hut, 0)) return route;                       //@ end
    }
    return new int[0];                                    //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> out_of;
vector<int> route;
vector<char> seen;

bool go(int hut, int nights) {
  route.push_back(hut);                                   //@ step
  if ((int)route.size() == nights) return true;           //@ found
  seen[hut] = true;
  for (int after : out_of[hut]) {
    if (!seen[after] && go(after, nights)) return true;
  }
  seen[hut] = false;                                      //@ back
  route.pop_back();                                       //@ back
  return false;
}

vector<int> findTour(int huts, const vector<vector<int>>& trails, int nights) {
  out_of.assign(huts, {});
  for (auto& trail : trails) out_of[trail[0]].push_back(trail[1]);
  route.clear();
  seen.assign(huts, false);
  for (int hut = 0; hut < huts; hut++) {
    if (go(hut, nights)) return route;                    //@ end
  }
  return {};                                              //@ none
}
`,
      },
    },
    {
      id: 'random-colours',
      name: 'Random colours, and many tries in one number',
      time: 'O(eᵏ · 2ᵏ · (n + m))', space: 'O(2ᵏ · n + m)',
      cost: 'About eᵏ tries are needed, and each one looks at all trails for up to 2ᵏ sets of colours. Here that is 1,024 tries with 256 sets. Because 64 tries fit into one number, only 16 rounds of work are left.',
      idea: [
        'To avoid coming back, a way would have to know all its huts, and there are far too many such sets. So paint every hut by chance in one of 8 colours, and only follow ways on which no colour comes twice. Then no hut can come twice either. Now it is enough to know the colours of a way, and there are only 256 sets of 8 colours.',
        'So note for each set and each hut: does a way with just these colours end here? A way goes on over a trail if the colour of the next hut is not in its set. As soon as a set has as many colours as there are nights, a tour is found. Walk it backwards by taking out one colour after the other.',
        'A tour stays hidden if two of its huts have the same colour. So paint anew and try again, 1,024 times. To do that quickly, a note is not yes or no but a number: its bit t says yes or no for try number t. One “or” and one “and” then work for 64 tries at once.',
      ],
      right: 'What is found is always a tour: different colours mean different huts. The other way round it is a matter of chance. A tour of 7 huts gets 7 different colours in one of 52 tries. That all 1,024 tries miss it happens about once in 400 million searches. So an empty answer is not proven, but you can rely on it, and more tries make it as safe as you like.',
      use: 'When something small with different parts is hidden in something large: a way, a circle or a small tree. Also when “not twice” is the only thing that stands between you and a small table.',
      views: { net: NET('one try: a colour for each hut'), sets: { type: 'map', label: 'colours of the ways that end in this hut' } },
      *steps({ huts, trails, nights }) {
        const net = netOf(huts, trails), into = upTo(huts).map(() => []), real = firstTour(huts, trails, nights)
        for (const [a, b] of trails) into[b].push(a)
        let seed = 7
        const toss = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * 8) }
        const paintings = Array.from({ length: real.length ? 1024 : 2 }, (_, t) => SHOWN[trails.join()]?.[t] ?? upTo(huts).map(toss))
        // All sets of one try, by size, and how a tour is read from them
        const grow = (paint) => {
          const rounds = [upTo(huts).map((h) => new Set([1 << paint[h]]))]
          while (rounds.length < nights) rounds.push(upTo(huts).map((h) => new Set(into[h].flatMap((from) => [...rounds.at(-1)[from]].filter((s) => !((s >> paint[h]) & 1)).map((s) => s | (1 << paint[h]))))))
          return rounds
        }
        const hit = real.length ? paintings.findIndex((paint) => grow(paint).at(-1).some((s) => s.size)) : -1
        const shown = hit < 0 ? [0, 1] : [0, hit].filter((t, i, all) => all.indexOf(t) === i)
        const setsOf = (round, good = []) => ({ pairs: round.flatMap((s, h) => (s.size ? [[`hut ${h}`, `${[...s].slice(0, 3).map(lettersOf).join(', ')}${s.size > 3 ? ` +${s.size - 3}` : ''}`]] : [])), tone: { good: good.map((h) => `hut ${h}`) } })
        yield { at: ['begin', 'into'], say: `Wanted: a way over ${nights} different ${nights === 1 ? 'hut' : 'huts'}. For each hut note which trails lead into it.`, vars: {}, net: net(), sets: { pairs: [], tone: {} } }
        let route = []
        for (const t of shown) {
          const paint = paintings[t], rounds = grow(paint), notes = Object.fromEntries(paint.map((c, h) => [h, COLOURS[c]]))
          const left = t - 1 - (shown[0] === t ? -1 : shown[0])
          yield { at: 'paint', say: t === 0 ? 'Give every hut one of 8 colours by chance. One number holds 64 such tries. Follow the first one.' : `${left > 0 ? `${left} more ${left === 1 ? 'try finds' : 'tries find'} nothing. ` : ''}Another try: new colours for all huts.`, vars: {}, net: net({}, {}, notes), sets: setsOf(rounds[0]) }
          for (let size = 2; size <= nights; size++) {
            const round = rounds[size - 1], ends = upTo(huts).filter((h) => round[h].size)
            const used = trails.filter(([a, b]) => [...rounds[size - 2][a]].some((s) => !((s >> paint[b]) & 1)))
            if (!ends.length) {
              const twins = real.flatMap((a, i) => real.slice(i + 1).filter((b) => paint[a] === paint[b]).map((b) => [a, b]))[0]
              yield { at: ['grow'], say: `No way gets to ${size} different colours. ${twins ? `That proves nothing: ${arrow(real)} is a tour, but ${twins[0]} and ${twins[1]} are both ${COLOURS[paint[twins[0]]]}.` : 'Either there is no tour, or two of its huts have the same colour.'}`, vars: {}, net: net(twins ? { bad: twins } : {}, {}, notes), sets: setsOf(round) }
              break
            }
            yield { at: ['grow', 'spread'], say: size === 2 ? 'Follow each trail whose two huts have different colours. Now each set has 2 colours.' : `Go on where the colour of the next hut is not in the set yet. Now ways of ${size} huts end in ${ends.length === 1 ? 'hut' : 'huts'} ${listed(ends)}.`, vars: {}, net: net({ now: ends }, { pair: used }, notes), sets: setsOf(round) }
          }
          const last = rounds[nights - 1], end = last ? upTo(huts).find((h) => last[h].size) : undefined
          if (end === undefined) continue
          let group = [...last[end]][0]
          route = [end]
          yield { at: 'found', say: `Hut ${end} has a set of ${nights} ${nights === 1 ? 'colour' : 'colours'}: ${lettersOf(group)}. So a tour ends here. Now walk back.`, vars: {}, net: net({ good: [end] }, {}, notes), sets: setsOf(last, [end]) }
          while (route.length < nights) {
            group ^= 1 << paint[route[0]]
            const size = nights - route.length, from = into[route[0]].find((h) => rounds[size - 1][h].has(group))
            yield { at: 'trace', say: `Without ${COLOURS[paint[route[0]]]}, ${lettersOf(group)} is left. Of the huts before ${route[0]}, hut ${from} has this set.`, vars: {}, net: net({ good: [from, ...route] }, { good: pairs([from, ...route]) }, notes), sets: setsOf(rounds[size - 1], [from]) }
            route.unshift(from)
          }
        }
        yield route.length
          ? { at: 'end', say: `Return ${route.join(', ')}. All colours are different, so all huts are different.`, vars: {}, net: net({ good: route }, { good: pairs(route) }), sets: { pairs: [], tone: {} } }
          : { at: 'none', say: 'It goes on like this, 1,024 times with new colours. None of them finds a tour, so return an empty list.', vars: {}, net: net(), sets: { pairs: [], tone: {} } }
        return route
      },
      code: {
        python: `
import random

TRIES = 1024              # a number may be as long as you like, so one is enough for all
ALL = (1 << TRIES) - 1


def find_tour(huts, trails, nights):
    into = [[] for _ in range(huts)]                      #@ begin
    for start, goal in trails:
        into[goal].append(start)                          #@ into
    return try_many(into, nights)


def try_many(into, nights):
    huts = len(into)
    # bit t of paint[c][hut]: in try t this hut has colour c
    paint = [[ALL] * huts for _ in range(8)]
    for hut in range(huts):
        for i in range(3):
            toss = random.getrandbits(TRIES)              #@ paint
            for c in range(8):
                paint[c][hut] &= toss if c >> i & 1 else ALL ^ toss   #@ paint
    # bit t of reach[group][hut]: in try t a way with just these colours ends here
    reach = [[0] * huts for _ in range(256)]
    for c in range(8):
        reach[1 << c] = paint[c]
    for group in range(1, 256):
        size = bin(group).count('1')
        if size > nights:
            continue
        for hut in range(huts):
            if size == nights:
                if reach[group][hut]:
                    t = reach[group][hut].bit_length() - 1                #@ found
                    return walk_back(into, paint, reach, group, hut, t)   #@ found
                continue
            coming = 0
            for before in into[hut]:
                coming |= reach[group][before]            #@ grow
            if coming:
                for c in range(8):
                    if not group >> c & 1:
                        reach[group | 1 << c][hut] |= coming & paint[c][hut]   #@ spread
    return []                                             #@ none


def walk_back(into, paint, reach, group, hut, t):
    route = [hut]
    while True:
        group ^= next(1 << c for c in range(8) if paint[c][hut] >> t & 1)   #@ trace
        if group == 0:
            return route[::-1]                            #@ end
        hut = next(h for h in into[hut] if reach[group][h] >> t & 1)        #@ trace
        route.append(hut)                                 #@ trace
`,
        js: `
const TRIES = 1024;

function findTour(huts, trails, nights) {
  const into = Array.from({ length: huts }, () => []);    //@ begin
  for (const [start, goal] of trails) into[goal].push(start);   //@ into
  for (let t = 0; t < TRIES; t += 32) {
    const route = tryMany(into, nights);
    if (route.length) return route;
  }
  return [];                                              //@ none
}

// 32 tries at once, one for each bit
function tryMany(into, nights) {
  const huts = into.length;
  // bit t of paint[c][hut]: in try t this hut has colour c
  const paint = Array.from({ length: 8 }, () => new Int32Array(huts).fill(-1));
  for (let hut = 0; hut < huts; hut++) {
    for (let i = 0; i < 3; i++) {
      const toss = Math.random() * 2 ** 32 | 0;           //@ paint
      for (let c = 0; c < 8; c++) paint[c][hut] &= c >> i & 1 ? toss : ~toss;   //@ paint
    }
  }
  // bit t of reach[group][hut]: in try t a way with just these colours ends here
  const reach = Array.from({ length: 256 }, () => new Int32Array(huts));
  for (let c = 0; c < 8; c++) reach[1 << c] = paint[c];
  for (let group = 1; group < 256; group++) {
    const size = [0, 1, 2, 3, 4, 5, 6, 7].filter((c) => group >> c & 1).length;
    if (size > nights) continue;
    for (let hut = 0; hut < huts; hut++) {
      if (size === nights) {
        const t = 31 - Math.clz32(reach[group][hut]);     //@ found
        if (t >= 0) return walkBack(into, paint, reach, group, hut, t);   //@ found
        continue;
      }
      let coming = 0;
      for (const before of into[hut]) coming |= reach[group][before];   //@ grow
      if (coming === 0) continue;
      for (let c = 0; c < 8; c++) {
        if ((group >> c & 1) === 0) reach[group | 1 << c][hut] |= coming & paint[c][hut];   //@ spread
      }
    }
  }
  return [];
}

function walkBack(into, paint, reach, group, hut, t) {
  const route = [hut];
  while (true) {
    for (let c = 0; c < 8; c++) if (paint[c][hut] >> t & 1) group ^= 1 << c;   //@ trace
    if (group === 0) return route.reverse();              //@ end
    hut = into[hut].find((h) => reach[group][h] >> t & 1);   //@ trace
    route.push(hut);                                      //@ trace
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static final int TRIES = 1024;
  static final Random dice = new Random();
  static List<List<Integer>> into;

  static int[] findTour(int huts, int[][] trails, int nights) {
    into = new ArrayList<>();                             //@ begin
    for (int hut = 0; hut < huts; hut++) into.add(new ArrayList<>());
    for (int[] trail : trails) into.get(trail[1]).add(trail[0]);   //@ into
    for (int t = 0; t < TRIES; t += 64) {
      int[] route = tryMany(huts, nights);
      if (route.length > 0) return route;
    }
    return new int[0];                                    //@ none
  }

  // 64 tries at once, one for each bit
  static int[] tryMany(int huts, int nights) {
    // bit t of paint[c][hut]: in try t this hut has colour c
    long[][] paint = new long[8][huts];
    for (int c = 0; c < 8; c++) Arrays.fill(paint[c], -1L);
    for (int hut = 0; hut < huts; hut++) {
      for (int i = 0; i < 3; i++) {
        long toss = dice.nextLong();                      //@ paint
        for (int c = 0; c < 8; c++) paint[c][hut] &= (c >> i & 1) == 1 ? toss : ~toss;   //@ paint
      }
    }
    // bit t of reach[group][hut]: in try t a way with just these colours ends here
    long[][] reach = new long[256][huts];
    for (int c = 0; c < 8; c++) reach[1 << c] = paint[c];
    for (int group = 1; group < 256; group++) {
      int size = Integer.bitCount(group);
      if (size > nights) continue;
      for (int hut = 0; hut < huts; hut++) {
        if (size == nights) {
          if (reach[group][hut] == 0) continue;
          int t = Long.numberOfTrailingZeros(reach[group][hut]);   //@ found
          return walkBack(paint, reach, group, hut, t, nights);    //@ found
        }
        long coming = 0;
        for (int before : into.get(hut)) coming |= reach[group][before];   //@ grow
        if (coming == 0) continue;
        for (int c = 0; c < 8; c++) {
          if ((group >> c & 1) == 1) continue;
          reach[group | 1 << c][hut] |= coming & paint[c][hut];   //@ spread
        }
      }
    }
    return new int[0];
  }

  static int[] walkBack(long[][] paint, long[][] reach, int group, int hut, int t,
                        int nights) {
    int[] route = new int[nights];
    for (int place = nights - 1; ; place--) {
      route[place] = hut;                                 //@ trace
      for (int c = 0; c < 8; c++) if ((paint[c][hut] >> t & 1) == 1) group ^= 1 << c;   //@ trace
      if (group == 0) return route;                       //@ end
      for (int before : into.get(hut)) {
        if ((reach[group][before] >> t & 1) == 1) { hut = before; break; }   //@ trace
      }
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <random>
#include <vector>
using namespace std;

typedef unsigned long long Bits;   // 64 tries at once, one for each bit
const int TRIES = 1024;
mt19937_64 dice(random_device{}());
vector<vector<int>> into;

vector<int> walkBack(const vector<vector<Bits>>& paint, const vector<vector<Bits>>& reach,
                     int group, int hut, int t) {
  vector<int> route = {hut};
  while (true) {
    for (int c = 0; c < 8; c++) if (paint[c][hut] >> t & 1) group ^= 1 << c;   //@ trace
    if (group == 0) break;
    for (int before : into[hut]) {
      if (reach[group][before] >> t & 1) { hut = before; break; }   //@ trace
    }
    route.push_back(hut);                                 //@ trace
  }
  reverse(route.begin(), route.end());
  return route;                                           //@ end
}

vector<int> tryMany(int huts, int nights) {
  // bit t of paint[c][hut]: in try t this hut has colour c
  vector<vector<Bits>> paint(8, vector<Bits>(huts, ~0ULL));
  for (int hut = 0; hut < huts; hut++) {
    for (int i = 0; i < 3; i++) {
      Bits toss = dice();                                 //@ paint
      for (int c = 0; c < 8; c++) paint[c][hut] &= c >> i & 1 ? toss : ~toss;   //@ paint
    }
  }
  // bit t of reach[group][hut]: in try t a way with just these colours ends here
  vector<vector<Bits>> reach(256, vector<Bits>(huts));
  for (int c = 0; c < 8; c++) reach[1 << c] = paint[c];
  for (int group = 1; group < 256; group++) {
    int size = __builtin_popcount(group);
    if (size > nights) continue;
    for (int hut = 0; hut < huts; hut++) {
      if (size == nights) {
        if (reach[group][hut] == 0) continue;
        int t = __builtin_ctzll(reach[group][hut]);       //@ found
        return walkBack(paint, reach, group, hut, t);     //@ found
      }
      Bits coming = 0;
      for (int before : into[hut]) coming |= reach[group][before];   //@ grow
      if (coming == 0) continue;
      for (int c = 0; c < 8; c++) {
        if ((group >> c & 1) == 0) reach[group | 1 << c][hut] |= coming & paint[c][hut];   //@ spread
      }
    }
  }
  return {};
}

vector<int> findTour(int huts, const vector<vector<int>>& trails, int nights) {
  into.assign(huts, {});                                  //@ begin
  for (auto& trail : trails) into[trail[1]].push_back(trail[0]);   //@ into
  for (int t = 0; t < TRIES; t += 64) {
    vector<int> route = tryMany(huts, nights);
    if (!route.empty()) return route;
  }
  return {};                                              //@ none
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Forgets which huts it has seen',
      js: `
function findTour(huts, trails, nights) {
  let routes = Array.from({ length: huts }, (_, hut) => [hut]);
  for (let night = 1; night < nights; night++) {
    const next = new Array(huts).fill(null);
    for (const [a, b] of trails) if (routes[a] && !next[b]) next[b] = [...routes[a], b];
    routes = next;
  }
  return routes.find(Boolean) ?? [];
}
`,
    },
    {
      name: 'Keeps one way for each hut',
      js: `
function findTour(huts, trails, nights) {
  let routes = Array.from({ length: huts }, (_, hut) => [hut]);
  for (let night = 1; night < nights; night++) {
    const next = new Array(huts).fill(null);
    for (const [a, b] of trails) {
      if (routes[a] && !next[b] && !routes[a].includes(b)) next[b] = [...routes[a], b];
    }
    routes = next;
  }
  return routes.find(Boolean) ?? [];
}
`,
    },
    {
      name: 'Marks huts as seen for good',
      js: `
function findTour(huts, trails, nights) {
  const out = Array.from({ length: huts }, () => []);
  for (const [a, b] of trails) out[a].push(b);
  const seen = new Array(huts).fill(false), route = [];
  function go(hut) {
    seen[hut] = true;
    route.push(hut);
    if (route.length === nights) return true;
    for (const after of out[hut]) if (!seen[after] && go(after)) return true;
    route.pop();
    return false;
  }
  for (let hut = 0; hut < huts; hut++) if (!seen[hut] && go(hut)) return route;
  return [];
}
`,
    },
    {
      name: 'Takes the first free trail',
      js: `
function findTour(huts, trails, nights) {
  const out = Array.from({ length: huts }, () => []);
  for (const [a, b] of trails) out[a].push(b);
  for (let hut = 0; hut < huts; hut++) {
    const route = [hut];
    while (route.length < nights) {
      const after = out[route[route.length - 1]].find((h) => !route.includes(h));
      if (after === undefined) break;
      route.push(after);
    }
    if (route.length === nights) return route;
  }
  return [];
}
`,
    },
    {
      name: 'Counts trails instead of huts',
      js: `
function findTour(huts, trails, nights) {
  const out = Array.from({ length: huts }, () => []);
  for (const [a, b] of trails) out[a].push(b);
  const route = [];
  let calls = 0;
  function go(hut) {
    if (++calls > 1000000) return false;
    route.push(hut);
    if (route.length === nights + 1) return true;
    for (const after of out[hut]) if (!route.includes(after) && go(after)) return true;
    route.pop();
    return false;
  }
  for (let hut = 0; hut < huts; hut++) if (go(hut)) return route;
  return [];
}
`,
    },
    {
      name: 'Gives the colours only once',
      js: `
function findTour(huts, trails, nights) {
  let ways = Array.from({ length: huts }, (_, hut) => new Map([[1 << hut % nights, [hut]]]));
  for (let night = 1; night < nights; night++) {
    const next = Array.from({ length: huts }, () => new Map());
    for (const [a, b] of trails) {
      for (const [group, route] of ways[a]) {
        if ((group >> b % nights & 1) === 0) next[b].set(group | 1 << b % nights, [...route, b]);
      }
    }
    ways = next;
  }
  const found = ways.find((way) => way.size);
  return found ? [...found.values()][0] : [];
}
`,
    },
    {
      name: 'Stops after three colourings',
      js: `
function findTour(huts, trails, nights) {
  let seed = 11;
  const toss = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor(seed / 2147483648 * 8);
  };
  for (let time = 0; time < 3; time++) {
    const paint = Array.from({ length: huts }, toss);
    let ways = paint.map((c, hut) => new Map([[1 << c, [hut]]]));
    for (let night = 1; night < nights; night++) {
      const next = paint.map(() => new Map());
      for (const [a, b] of trails) {
        for (const [group, route] of ways[a]) {
          if ((group >> paint[b] & 1) === 0) next[b].set(group | 1 << paint[b], [...route, b]);
        }
      }
      ways = next;
    }
    const found = ways.find((way) => way.size);
    if (found) return [...found.values()][0];
  }
  return [];
}
`,
    },
  ],
  mistakes: [
    { title: 'Only looking at the last hut', text: 'If you note for each night which huts can be reached, you find long ways quickly. But in a circle they go round and round. A way has to know something about all its huts, not only about the last one.', wrong: 'Forgets which huts it has seen', shows: { huts: 3, trails: [[0, 1], [1, 2], [2, 1]], nights: 4 } },
    { title: 'One way for each hut is not enough', text: 'Two ways may reach the same hut on the same night over different huts. Which of them can go on is decided later. Whoever keeps only the first one may have kept the wrong one.', wrong: 'Keeps one way for each hut', shows: { huts: 5, trails: [[0, 1], [2, 1], [1, 3], [3, 0], [0, 4]], nights: 5 } },
    { title: 'Not taking the mark away', text: 'A hut is only closed for the way that has visited it. After going back it has to be free again, or later ways find it closed. The mark that stays is right when you only ask which huts can be reached.', wrong: 'Marks huts as seen for good', shows: { huts: 4, trails: [[1, 0], [0, 2], [2, 3]], nights: 4 } },
    { title: 'Using the same colours again', text: 'If the colours follow from the numbers of the huts, a second try finds just what the first one found. Two huts of a tour that share a colour then hide it for ever. Only new chance in each try helps.', wrong: 'Gives the colours only once', shows: { huts: 5, trails: [[0, 4], [4, 1], [1, 2]], nights: 4 } },
  ],
  questions: [
    { q: 'Why 8 colours, when 7 nights need only 7?', a: 'With 7 colours a tour of 7 huts is seen in one of 163 tries, with 8 in one of 52. So fewer tries are enough, and there are only twice as many sets. And 8 colours are three random bits for each hut.' },
    { q: 'How many tries are enough?', a: 'If a try succeeds with the chance p, then t tries all fail with the chance (1 − p)ᵗ. With p = 1/52 and t = 1,024 that is about 2 in a billion. Ten times as many tries would leave a chance that nobody can write down in a line.' },
    { q: 'Can it be done without chance?', a: 'Yes. There are fixed lists of colourings in which for each choice of 7 huts at least one has all different. They are longer and hard to build, so chance is used nearly everywhere.' },
    { q: 'What changes if the trails go both ways?', a: 'The search stays the same, with each trail noted twice. But it gets easier in theory: a depth-first search that gets 7 deep has found a tour, and if it never does, the network is so flat that it can be searched completely.' },
    { q: 'And if the tour had to visit all huts?', a: 'Then k is n, and sets of colours are as many as sets of huts. Nothing is gained. The method lives on k being small, however large the network is.' },
  ],
  related: ['ways-that-share-no-road', 'all-ways-through-a-maze', 'largest-group-of-friends'],
}
