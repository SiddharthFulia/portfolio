const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const shortestOf = (chosen) => { const s = [...chosen].sort((a, b) => a - b); return Math.min(...s.slice(1).map((x, k) => x - s[k])) }
/** All times in order, each with its talk, and for each place the place of the other time of this talk. */
function placesOf(times) {
  const places = times.flatMap(([a, b], i) => [[a, i], [b, i]]).sort((p, q) => p[0] - q[0]), mate = places.map(([, i], p) => places.findIndex(([, k], q) => k === i && q !== p))
  return { places, at: places.map((p) => p[0]), mate }
}
const near = (at, x, d) => upTo(at.length).filter((y) => y !== x && Math.abs(at[y] - at[x]) < d)
/** The strong groups of a small network, each place with the number of its group. */
function strong(out) {
  const from = out.map((_, x) => { const s = new Set([x]); for (const y of s) for (const z of out[y]) s.add(z); return s })
  return out.map((_, x) => out.findIndex((_, y) => from[x].has(y) && from[y].has(x)))
}
// A choice that keeps the breaks, for the picture only
function choiceFor(times, d) {
  const go = (i, c) => (i === times.length ? c : times[i].reduce((found, t) => found ?? (c.every((x) => Math.abs(x - t) >= d) ? go(i + 1, [...c, t]) : null), null))
  return go(0, [])
}
/** One row for each talk, and at both of its times a bar as long as the break: what is chosen must not overlap. */
const evening = (times) => (d, chosen = null, tone = {}) => {
  const bars = times.flatMap((both, i) => both.map((t) => ({ t, i }))), on = ({ t, i }) => chosen && chosen[i] === t
  return { bars: bars.map(({ t }) => [t, t + d, `${t}`]), row: bars.map((b) => b.i), tone: chosen ? { good: bars.flatMap((b, k) => (on(b) ? [k] : [])), gone: bars.flatMap((b, k) => (on(b) ? [] : [k])), ...tone } : tone }
}
const BARS = { type: 'intervals', label: 'a row for each talk, bars as long as the break' }
const range = (times) => { const all = times.flat(), low = Math.min(...all), high = Math.max(...all); return { low: 0, high: Math.floor((high - low) / (times.length - 1)), span: high - low } }

export default {
  rank: 17033,
  title: 'Talks with the longest breaks',
  known: ['2-satisfiability', 'Kosaraju’s algorithm'],
  also: ['2-SAT with binary search', 'maximize the minimum distance, two choices each', 'implicit graph with union-find', '2-SAT with ranges'],
  level: 'very hard',
  sections: ['binary-search'],
  parts: { 'advanced-graphs': 'strong-components', 'binary-search': 'on-the-answer' },
  tags: ['strong components', 'binary search', 'union-find', 'graph'],
  topics: ['graphs', 'searching', 'dsu'],
  about: 'Every speaker has named two times that would suit. Which one does each of them get, so that even the shortest break is as long as possible?',

  task: [
    'For a long festival many short talks are planned. Every speaker has named two times at which the talk could begin: `times[i]` holds the two possible times of talk `i`, in seconds since the opening and in no special order. The two can also be equal.',
    'Each talk is given once, at **one of its two times**. The break between two talks is the distance between their beginnings. If two talks begin at the same time, it is 0.',
    'Choose a time for every talk so that the shortest break between any two talks becomes as long as possible. Return this break in seconds.',
  ],
  call: {
    name: 'longestBreak',
    takes: { times: { type: 'int[][]', label: 'Two times for each talk', min: 0, max: 1000000000, least: 2, upTo: 10000, most: 5 } },
    gives: 'int',
    valid: ({ times }) => (times.some((t) => t.length !== 2) ? 'Each talk needs exactly two times, such as [3, 14].' : undefined),
  },
  examples: [
    { in: { times: [[2, 15], [24, 19], [1, 8], [9, 13]] }, out: 6, why: 'The talks begin at 15, 24, 1 and 9. In order that is 1, 9, 15 and 24, and the shortest break is the one from 9 to 15.' },
    { in: { times: [[7, 7], [30, 4], [11, 5]] }, out: 4, why: 'The first talk has to begin at 7. The third one is best at 11, four seconds later, and the second one goes to 30.' },
    { in: { times: [[6, 9], [9, 6], [6, 9]] }, out: 0, why: 'Three talks, but only two different times. Two of them begin together, whatever you choose.' },
  ],
  limits: [
    { is: '2 to 10,000 talks', so: 'There are 2 to the power of 10,000 choices. And two times that are too close can come in up to 200 million pairs, too many to write them all down.' },
    { is: 'Times from 0 to 1,000,000,000', so: 'The answer can be anything up to a billion, so trying one break after the other is out of the question.' },
  ],
  hints: [
    'If a break of 50 seconds is possible, one of 40 is possible too. So you can guess a break and ask only whether it works.',
    'For a guessed break, think in consequences: if this talk begins at 15, no other one may begin close to it. What does that mean for a talk that has one of its two times there? Draw an arrow for each such consequence. When do the arrows say that it cannot work?',
    'Near one time there can be thousands of others, and each of them gives an arrow. But a walk along the arrows needs each place only once. Keep the places in order of time and strike off those that are used up. How do you get to the next one that is left?',
  ],
  asks: {
    views: { evening: { type: 'intervals', label: 'a row for each talk, its two times' } },
    *steps({ times }) {
      const draw = evening(times), d = 6, best = choiceFor(times, d)
      yield { say: 'Four talks, and each has two possible times. Talk 0 can begin at 2 or at 15.', evening: draw(0.5) }
      yield { say: 'One choice: 2, 19, 8 and 13. In order that is 2, 8, 13 and 19. The shortest break is 5, from 8 to 13.', evening: draw(0.5, [2, 19, 8, 13], { bad: [5, 7], good: [0, 3] }) }
      yield { say: 'Another one: 15, 24, 1 and 9. Now the shortest break is 6, from 9 to 15.', evening: draw(0.5, best) }
      yield { say: 'Here each bar is as long as a break of 6. The chosen ones do not overlap. With 7 no choice manages that, so the answer is 6.', evening: draw(d, best) }
    },
  },
  hidden: [
    { name: 'As far apart as possible', in: { times: [[1000000000, 0], [0, 1000000000]] }, breaks: 'Stopping the search for the break too early. One talk goes to the very beginning and the other one to the very end.', catches: ['Asks for more than the break'] },
    { name: 'Two that cannot move', in: { times: [[4, 4], [4, 4], [9, 1]] }, breaks: 'Taking for granted that a break of 1 is possible. Two talks stand at 4 whatever you choose, and the third one cannot help.', catches: ['Forgets talks at the very same time', 'Looks only at later places'] },
    { name: 'One has no choice', in: { times: [[5, 5], [5, 12], [20, 20]] }, breaks: 'Overlooking that two different talks can share a time. Talk 0 stands fast at 5, so talk 1 has to go to 12.', catches: ['Forgets talks at the very same time', 'Gives up when one time leads to the other'] },
    { name: 'Not the earliest one', in: { times: [[1, 9], [2, 20], [5, 14]] }, breaks: 'Giving every talk its earlier time if that fits. 1, 20 and 9 or 14 leave more room than 1, 2 and 5.', catches: ['Takes the earliest time that fits'] },
    { name: 'A third one in between', in: { times: [[3, 12], [4, 30], [5, 21], [6, 40]] }, breaks: 'Comparing each place only with the next one. Between 3 and 6 stand two others, and still these two are too close.', catches: ['Compares only with the next place'] },
    { name: 'Forced, but not impossible', in: { times: [[0, 9], [1, 1], [18, 10], [19, 28]] }, breaks: 'Giving up as soon as one time of a talk cannot be used. Talk 0 cannot begin at 0, so it begins at 9 and pushes the others on.', catches: ['Gives up when one time leads to the other'] },
    { name: 'Exactly as far as asked', in: { times: [[2, 2], [7, 7], [12, 12]] }, breaks: 'Calling two talks too close when the distance is just the guessed break. Here every distance is exactly 5.', catches: ['Asks for more than the break'] },
    { name: 'Somebody stands before it', in: { times: [[3, 3], [3, 20], [4, 9]] }, breaks: 'Arrows to later places only. Talk 0 stands fast at 3, and the talk that could begin at 4 has to notice what lies before it.', catches: ['Looks only at later places', 'Compares only with the next place'] },
    { name: 'Two crowds, middle size', size: 200, make: (r, n) => ({ times: r.list(n, () => [r.int(0, 2 * n), 1000000000 - r.int(0, 2 * n)]) }), breaks: 'Trying the choices one by one. 200 talks have more of them than there are atoms in the world.', catches: ['try-all-choices', 'Takes the earliest time that fits'] },
    { name: 'Largest size, one crowd', size: 10000, make: (r, n) => crowd(r, n), want: ({ times }) => Math.floor(1000000000 / times.length), breaks: 'Writing down an arrow for every two times that are too close. 10,000 of them lie close together, and that makes 100 million arrows for each guess.', catches: ['try-all-choices', 'write-all-arrows', 'Takes the earliest time that fits'] },
    { name: 'Largest size, two crowds', size: 10000, make: (r, n) => ({ times: upTo(n).map((i) => r.shuffle([3 * (i >> 1), 999000000 + 3 * (i >> 1)])) }), want: () => 3, breaks: 'Writing all arrows down, again. Two talks each share both of their times, and everybody is close to everybody.', catches: ['try-all-choices', 'write-all-arrows', 'Takes the earliest time that fits'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Trying the choices one by one. And a search that guesses every break from 1 on needs tens of thousands of guesses.', catches: ['try-all-choices', 'Takes the earliest time that fits'] },
    { name: 'Largest size, a long chain', size: 10000, make: (r, n) => chain(r, n), want: ({ times }) => Math.floor(1000000000 / (times.length + 1)), breaks: 'A walk along the arrows that calls itself. Each talk pushes the next one on, 10,000 times in a row.', catches: ['try-all-choices'] },
  ],
  random(r, n) {
    if (n) return { times: r.list(n, () => [r.int(0, 1000000000), r.int(0, 1000000000)]) }
    const end = r.pick([6, 15, 30])
    return { times: r.list(r.int(2, 5), () => [r.int(0, end), r.int(0, end)]) }
  },
  worst: (n) => ({ times: upTo(n).map((i) => [500000000 + ((i * 7) % n), i * Math.floor(1000000000 / n)]) }),

  approaches: [
    {
      id: 'try-all-choices',
      name: 'Try every choice',
      time: 'O(2ⁿ · n log n)', space: 'O(n)',
      growth: false,
      cost: 'Every talk doubles the number of choices, and each choice has to be sorted to find its shortest break. 30 talks already have more than a billion choices.',
      idea: [
        'Give the first talk one of its times, then the second one, and so on. When every talk has a time, sort the times and take the smallest distance between two neighbours.',
        'Then go back and try the other time, until all choices have been seen. The best one of all smallest distances is the answer.',
      ],
      right: 'Every possible choice is looked at once. In a sorted row the smallest distance always lies between two neighbours, as everything further away is at least as far. So each choice gets its true shortest break, and the largest of them is taken.',
      use: 'Up to about 20 talks, and to check a faster program.',
      views: { evening: BARS },
      *steps({ times }) {
        const draw = evening(times), all = [[]]
        for (const both of times) all.splice(0, all.length, ...all.flatMap((c) => both.map((t) => [...c, t])))
        let best = 0, seen = 0, old = 0
        for (const chosen of all) {
          const d = shortestOf(chosen)
          seen++
          if (d <= best && seen > 1) continue
          const skipped = seen - old - 1, better = d > best
          old = seen
          best = d
          yield { at: better ? ['sort', 'best'] : 'sort', say: `${skipped > 1 ? `${skipped} choices were no better. ` : skipped ? 'One choice was no better. ' : ''}Choice ${seen}: ${list(chosen)}. In order ${[...chosen].sort((a, b) => a - b).join(', ')}, and the shortest break is ${d}.`, vars: { best }, evening: draw(Math.max(d, 0.5), chosen) }
        }
        yield { at: 'end', say: `All ${all.length} choices have been seen. The best shortest break is ${best}.`, vars: { best }, evening: draw(Math.max(best, 0.5)) }
        return best
      },
      code: {
        python: `
def longest_break(times):
    chosen = []
    best = 0

    def choose(i):
        nonlocal best
        if i == len(times):
            order = sorted(chosen)                #@ sort
            shortest = min(b - a for a, b in zip(order, order[1:]))
            if shortest > best:                   #@ sort
                best = shortest                   #@ best
            return
        for t in times[i]:
            chosen.append(t)
            choose(i + 1)
            chosen.pop()

    choose(0)
    return best                                   #@ end
`,
        js: `
function longestBreak(times) {
  const chosen = [];
  let best = 0;

  function choose(i) {
    if (i === times.length) {
      const order = [...chosen].sort((a, b) => a - b);   //@ sort
      let shortest = Infinity;
      for (let k = 1; k < order.length; k++) {
        shortest = Math.min(shortest, order[k] - order[k - 1]);
      }
      if (shortest > best) best = shortest;       //@ sort best
      return;
    }
    for (const t of times[i]) {
      chosen.push(t);
      choose(i + 1);
      chosen.pop();
    }
  }

  choose(0);
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int best;

  static void choose(int[][] times, int[] chosen, int i) {
    if (i == times.length) {
      int[] order = chosen.clone();               //@ sort
      Arrays.sort(order);                         //@ sort
      int shortest = Integer.MAX_VALUE;
      for (int k = 1; k < order.length; k++) {
        shortest = Math.min(shortest, order[k] - order[k - 1]);
      }
      if (shortest > best) best = shortest;       //@ sort best
      return;
    }
    for (int t : times[i]) {
      chosen[i] = t;
      choose(times, chosen, i + 1);
    }
  }

  static int longestBreak(int[][] times) {
    best = 0;
    choose(times, new int[times.length], 0);
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

void choose(const vector<vector<int>>& times, vector<int>& chosen, int i, int& best) {
  if (i == (int)times.size()) {
    vector<int> order = chosen;                   //@ sort
    sort(order.begin(), order.end());             //@ sort
    int shortest = INT_MAX;
    for (int k = 1; k < (int)order.size(); k++) {
      shortest = min(shortest, order[k] - order[k - 1]);
    }
    if (shortest > best) best = shortest;         //@ sort best
    return;
  }
  for (int t : times[i]) {
    chosen[i] = t;
    choose(times, chosen, i + 1, best);
  }
}

int longestBreak(const vector<vector<int>>& times) {
  vector<int> chosen(times.size());
  int best = 0;
  choose(times, chosen, 0, best);
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'write-all-arrows',
      name: 'Guess a break and write down what follows',
      time: 'O(n² · log T)', space: 'O(n²)',
      growth: false,
      cost: 'T is the largest time, and it takes at most 30 guesses. For each of them every two times that are too close give two arrows. If 10,000 times crowd together, that is 100 million arrows.',
      idea: [
        'Guess a break `d` and ask only whether it can be kept. If yes, try a longer one, if no, a shorter one.',
        'If a talk begins at time x, no other talk may begin closer than `d` to it. So a talk with one of its times there has to take its **other** time. That is an arrow: from x to the other time of each talk near x.',
        'Follow the arrows. If you get from one time of a talk to its other one and also back again, neither can be chosen, and `d` is too long. If that happens to no talk, `d` can be kept. Who reaches whom there and back is told by the strong groups of this network.',
      ],
      right: 'If both times of a talk lie in one group, each of them forces the other one, and nothing is left for it. If not, take for each talk the time that comes later in the direction of the arrows. Suppose a chosen x leads to y. Being too close is mutual, so the other time of y leads to the other time of x. That puts y behind its own other time as well, so y is chosen too, and no rule is broken.',
      use: 'When few times are close to each other. Every set of rules of the form “this one or that one” can be solved like this.',
      views: { evening: BARS, forced: { type: 'graph', directed: true, label: 'arrow: if this, then that' } },
      *steps({ times }) {
        const draw = evening(times), { at, mate, places } = placesOf(times), size = at.length
        let { low, high } = range(times)
        const net = (d, tone = {}) => {
          const edges = upTo(size).flatMap((x) => near(at, x, d).map((y) => [x, mate[y]])).filter(([a, b], i, all) => a !== b && all.findIndex(([c, e]) => c === a && e === b) === i)
          return { nodes: at, edges, tone, pos: times.length === 4 ? places.map(([t, i]) => [1.35 * i + (t === times[i][0] ? 0 : 0.35), t === times[i][0] ? 0 : 1.7]) : undefined }
        }
        yield { at: 'sort', say: `All ${size} times in order: ${at.join(', ')}. ${times.length} talks leave ${times.length - 1} ${times.length > 2 ? 'breaks' : 'break'} within ${range(times).span} seconds, so the answer is at most ${high}.`, vars: { low, high }, evening: draw(0.5), forced: net(0) }
        while (low < high) {
          const d = Math.floor((low + high + 1) / 2), out = upTo(size).map((x) => near(at, x, d).map((y) => mate[y])), group = strong(out), clash = upTo(size).filter((x) => group[x] === group[mate[x]]), works = !clash.length, count = out.flat().length
          const close = upTo(size - 1).find((x) => at[x + 1] - at[x] < d && places[x][1] !== places[x + 1][1])
          yield { at: 'arrows', say: `Guess ${d}. ${close === undefined ? 'No two talks can come too close.' : `For example ${at[close]} and ${at[close + 1]} are too close: whoever takes ${at[close]} sends the other talk to ${at[mate[close + 1]]}.`} ${count} ${count === 1 ? 'arrow' : 'arrows'} in all.`, vars: { low, high, d }, evening: draw(d), forced: net(d, close === undefined ? {} : { now: [close], pair: [mate[close + 1]] }) }
          const x = clash.find((c) => at[c] !== at[mate[c]]) ?? clash[0]
          if (works) low = d; else high = d - 1
          yield { at: ['groups', works ? 'yes' : 'no'], say: works ? `No time leads to its own other one and back. A break of ${d} can be kept, for example with ${list(choiceFor(times, d))}.` : `${at[x]} leads to ${at[mate[x]]} and back. Both belong to talk ${places[x][1]}, and it can have neither. ${d} is too long.`, vars: { low, high, d }, evening: works ? draw(d, choiceFor(times, d)) : draw(d, null, { bad: [2 * places[x][1], 2 * places[x][1] + 1] }), forced: net(d, works ? {} : { bad: clash }) }
        }
        yield { at: 'end', say: `Only ${low} is left.${low ? '' : ' Two talks have to begin at the same time.'}`, vars: { low, high }, evening: draw(Math.max(low, 0.5), choiceFor(times, low)), forced: net(low) }
        return low
      },
      code: {
        python: `
def longest_break(times):
    places = sorted((t, i) for i, both in enumerate(times) for t in both)   #@ sort
    size = len(places)
    mate, seen = [0] * size, {}
    for p, (_, i) in enumerate(places):
        if i in seen:
            mate[p], mate[seen[i]] = seen[i], p
        else:
            seen[i] = p

    def walk(ways, order):
        group, done, at = [-1] * size, [], [0] * size
        for start in order:
            if group[start] >= 0:
                continue
            group[start] = start
            way = [start]
            while way:
                x = way[-1]
                if at[x] == len(ways[x]):
                    done.append(way.pop())
                    continue
                y = ways[x][at[x]]
                at[x] += 1
                if group[y] < 0:
                    group[y] = start
                    way.append(y)
        return done, group

    def fits(d):
        out, into = [[] for _ in range(size)], [[] for _ in range(size)]
        for x in range(size):
            for step in (-1, 1):
                y = x + step
                while 0 <= y < size and abs(places[y][0] - places[x][0]) < d:
                    out[x].append(mate[y])        #@ arrows
                    into[mate[y]].append(x)       #@ arrows
                    y += step
        done, _ = walk(out, range(size))          #@ groups
        _, group = walk(into, reversed(done))     #@ groups
        return all(group[p] != group[mate[p]] for p in range(size))

    low, high = 0, (places[-1][0] - places[0][0]) // (len(times) - 1)   #@ sort
    while low < high:
        d = (low + high + 1) // 2
        if fits(d):
            low = d                               #@ yes
        else:
            high = d - 1                          #@ no
    return low                                    #@ end
`,
        js: `
function longestBreak(times) {
  const places = times.flatMap(([a, b], i) => [[a, i], [b, i]]);
  places.sort((p, q) => p[0] - q[0]);             //@ sort
  const size = places.length, mate = Array(size).fill(0), seen = new Map();
  places.forEach(([, i], p) => {
    if (seen.has(i)) {
      mate[p] = seen.get(i);
      mate[mate[p]] = p;
    } else {
      seen.set(i, p);
    }
  });

  function walk(ways, order) {
    const group = Array(size).fill(-1), at = Array(size).fill(0), done = [];
    for (const start of order) {
      if (group[start] >= 0) continue;
      group[start] = start;
      const way = [start];
      while (way.length > 0) {
        const x = way[way.length - 1];
        if (at[x] === ways[x].length) {
          done.push(way.pop());
          continue;
        }
        const y = ways[x][at[x]++];
        if (group[y] < 0) {
          group[y] = start;
          way.push(y);
        }
      }
    }
    return { done, group };
  }

  function fits(d) {
    const out = places.map(() => []), into = places.map(() => []);
    for (let x = 0; x < size; x++) {
      for (const step of [-1, 1]) {
        let y = x + step;
        while (y >= 0 && y < size && Math.abs(places[y][0] - places[x][0]) < d) {
          out[x].push(mate[y]);                   //@ arrows
          into[mate[y]].push(x);                  //@ arrows
          y += step;
        }
      }
    }
    const { done } = walk(out, mate.keys());      //@ groups
    const { group } = walk(into, done.reverse());   //@ groups
    return mate.every((other, p) => group[p] !== group[other]);
  }

  let low = 0, high = places[size - 1][0] - places[0][0];
  high = Math.floor(high / (times.length - 1));   //@ sort
  while (low < high) {
    const d = Math.floor((low + high + 1) / 2);
    if (fits(d)) low = d;                         //@ yes
    else high = d - 1;                            //@ no
  }
  return low;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int size;
  static int[] mate, group, done;
  static int[][] places;

  static void walk(List<List<Integer>> ways, int[] order) {
    int[] at = new int[size], way = new int[size], ended = new int[size];
    int count = 0;
    Arrays.fill(group, -1);
    for (int t = size - 1; t >= 0; t--) {
      int start = order[t], deep = 1;
      if (group[start] >= 0) continue;
      group[start] = start;
      way[0] = start;
      while (deep > 0) {
        int x = way[deep - 1];
        if (at[x] == ways.get(x).size()) {
          ended[count++] = way[--deep];
          continue;
        }
        int y = ways.get(x).get(at[x]++);
        if (group[y] < 0) {
          group[y] = start;
          way[deep++] = y;
        }
      }
    }
    done = ended;
  }

  static boolean fits(int d) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int x = 0; x < size; x++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    for (int x = 0; x < size; x++) {
      for (int step = -1; step <= 1; step += 2) {
        int y = x + step;
        while (y >= 0 && y < size && Math.abs(places[y][0] - places[x][0]) < d) {
          out.get(x).add(mate[y]);                //@ arrows
          into.get(mate[y]).add(x);               //@ arrows
          y += step;
        }
      }
    }
    walk(out, mate);                              //@ groups
    walk(into, done);                             //@ groups
    for (int p = 0; p < size; p++) if (group[p] == group[mate[p]]) return false;
    return true;
  }

  static int longestBreak(int[][] times) {
    size = 2 * times.length;
    places = new int[size][];
    for (int p = 0; p < size; p++) places[p] = new int[] {times[p / 2][p % 2], p / 2};
    Arrays.sort(places, (p, q) -> Integer.compare(p[0], q[0]));   //@ sort
    mate = new int[size];
    group = new int[size];
    int[] seen = new int[times.length];
    Arrays.fill(seen, -1);
    for (int p = 0; p < size; p++) {
      int i = places[p][1];
      if (seen[i] >= 0) {
        mate[p] = seen[i];
        mate[seen[i]] = p;
      }
      seen[i] = p;
    }
    int low = 0, high = (places[size - 1][0] - places[0][0]) / (times.length - 1);   //@ sort
    while (low < high) {
      int d = (low + high + 1) / 2;
      if (fits(d)) low = d;                       //@ yes
      else high = d - 1;                          //@ no
    }
    return low;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <cstdlib>
#include <utility>
#include <vector>
using namespace std;

using Lists = vector<vector<int>>;

vector<int> walk(const Lists& ways, const vector<int>& order, vector<int>& group) {
  vector<int> at(ways.size(), 0), done;
  group.assign(ways.size(), -1);
  for (int t = (int)order.size() - 1; t >= 0; t--) {
    int start = order[t];
    if (group[start] >= 0) continue;
    group[start] = start;
    vector<int> way = {start};
    while (!way.empty()) {
      int x = way.back();
      if (at[x] == (int)ways[x].size()) {
        done.push_back(x);
        way.pop_back();
        continue;
      }
      int y = ways[x][at[x]++];
      if (group[y] < 0) {
        group[y] = start;
        way.push_back(y);
      }
    }
  }
  return done;
}

bool fits(const vector<pair<int, int>>& places, const vector<int>& mate, int d) {
  int size = places.size();
  Lists out(size), into(size);
  for (int x = 0; x < size; x++) {
    for (int step : {-1, 1}) {
      int y = x + step;
      while (y >= 0 && y < size && abs(places[y].first - places[x].first) < d) {
        out[x].push_back(mate[y]);                //@ arrows
        into[mate[y]].push_back(x);               //@ arrows
        y += step;
      }
    }
  }
  vector<int> group;
  vector<int> done = walk(out, mate, group);      //@ groups
  walk(into, done, group);                        //@ groups
  for (int p = 0; p < size; p++) if (group[p] == group[mate[p]]) return false;
  return true;
}

int longestBreak(const vector<vector<int>>& times) {
  int n = times.size();
  vector<pair<int, int>> places;
  for (int i = 0; i < n; i++) for (int t : times[i]) places.push_back({t, i});
  sort(places.begin(), places.end());             //@ sort
  vector<int> mate(2 * n), seen(n, -1);
  for (int p = 0; p < 2 * n; p++) {
    int i = places[p].second;
    if (seen[i] >= 0) {
      mate[p] = seen[i];
      mate[seen[i]] = p;
    }
    seen[i] = p;
  }
  int low = 0, high = (places.back().first - places[0].first) / (n - 1);   //@ sort
  while (low < high) {
    int d = (low + high + 1) / 2;
    if (fits(places, mate, d)) low = d;           //@ yes
    else high = d - 1;                            //@ no
  }
  return low;                                     //@ end
}
`,
      },
    },
    {
      id: 'strike-off-places',
      name: 'Walk without writing arrows, strike off places',
      time: 'O(n log n · log T)', space: 'O(n)',
      growth: false,
      cost: 'T is the largest time, and at most 30 guesses are needed, 17 for 10,000 talks. In each guess two walks enter each of the 20,000 times once. The next one that is left is found in a few steps, so it is a few million steps in all.',
      idea: [
        'The guess, the arrows and the strong groups stay as they are. But look at the arrows that leave one time x: they belong to **all places near x**, and in the sorted row that is one stretch without a gap. Two numbers describe it.',
        'A walk enters every time only once. So as soon as the arrow for a place has been used, strike the place off. From x you only ask for the next place in the stretch that is not struck off. A union-find that points to the right jumps over all the others.',
        'To find the strong groups, walk once along the arrows and remember the order in which the times are finished. Then walk **against** the arrows in the opposite order. Against the arrows it is a stretch again: all places near the other time of the same talk.',
      ],
      right: [
        'Why may arrows be left out? A place is struck off when the time it leads to has been entered. Every later arrow over this place would lead to the same time, and a walk does not enter it a second time. So both walks run exactly as if all arrows were there.',
        'The two walks give the strong groups: the time that is finished last can reach its group and more, but against the arrows only the group is still open to it. And a break can be kept exactly if no talk has both of its times in one group.',
      ],
      use: 'Whenever the arrows of a point lead to a whole stretch of a sorted row. It saves building a tree of ranges above the row, and it needs very little memory.',
      views: { evening: BARS, places: { type: 'row', index: false, label: 'times in order, grey: struck off' } },
      *steps({ times }) {
        const draw = evening(times), { at, mate, places } = placesOf(times), size = at.length, bar = (x) => 2 * places[x][1] + (times[places[x][1]][0] === at[x] ? 0 : 1)
        let { low, high } = range(times), detailed = false
        const row = (struck, tone = {}, span) => ({ cells: at, tone: { ...tone, gone: [...struck].filter((p) => !Object.values(tone).flat().includes(p)) }, ...(span ? { span: { near: span } } : {}), at: {} })
        yield { at: 'sort', say: `All ${size} times in order. ${times.length} talks leave ${times.length - 1} ${times.length > 2 ? 'breaks' : 'break'} within ${range(times).span} seconds, so the answer is at most ${high}.`, vars: { low, high }, evening: draw(0.5), places: row([]) }
        while (low < high) {
          const d = Math.floor((low + high + 1) / 2), first = upTo(size).map((x) => at.findIndex((t) => t > at[x] - d)), last = upTo(size).map((x) => at.findLastIndex((t) => t < at[x] + d))
          yield { at: 'zones', say: `Guess ${d}. For each time note the first and the last place nearer than ${d}. For ${at[0]} that is ${last[0] ? `everything up to ${at[last[0]]}` : 'nobody but itself'}.`, vars: { low, high, d }, evening: draw(d, null, { now: [bar(0)] }), places: row([], { now: [0] }, [first[0], last[0]]) }
          const entered = new Set(), struck = new Set(), done = [], group = Array(size).fill(-1), show = !detailed
          let shown = 0
          for (let start = 0; start < size; start++) {
            if (entered.has(start)) continue
            entered.add(start)
            struck.add(mate[start])
            const way = [start]
            while (way.length) {
              const x = way.at(-1), p = upTo(size).find((q) => q >= first[x] && q <= last[x] && q !== x && !struck.has(q))
              if (p === undefined) { done.push(way.pop()); continue }
              struck.add(p)
              entered.add(mate[p])
              way.push(mate[p])
              if (show && shown++ < 6) yield { at: 'go', say: `If ${at[x]} is taken, ${at[p]} is too close. So talk ${places[p][1]} goes to ${at[mate[p]]}. Strike ${at[p]} off, nobody has to look at it again.`, vars: { low, high, d }, evening: draw(d, null, { now: [bar(x)], bad: [bar(p)], pair: [bar(mate[p])] }), places: row([...struck].filter((q) => q !== p), { now: [x], bad: [p], pair: [mate[p]] }, [first[x], last[x]]) }
            }
          }
          if (shown) detailed = true
          yield { at: 'there', say: `The first walk is over. Its times were finished in the order ${done.map((x) => at[x]).join(', ')}.`, vars: { low, high, d }, evening: draw(d), places: row(upTo(size)) }
          const names = strong(upTo(size).map((x) => near(at, x, d).map((y) => mate[y])))
          names.forEach((g, x) => { group[x] = g })
          const groups = [...new Set(group)].map((g) => upTo(size).filter((x) => group[x] === g)).filter((g) => g.length > 1), clash = upTo(size).filter((x) => group[x] === group[mate[x]]), works = !clash.length
          if (works) low = d; else high = d - 1
          yield { at: ['again', 'test', works ? 'yes' : 'no'], say: `The second walk begins with ${at[done.at(-1)]} and goes against the arrows. ${works ? `${groups.length ? 'No group holds both times of a talk' : 'It finds no groups at all'}, so ${d} can be kept.` : `${list(clash.map((x) => at[x]))} are in one group with their partners. ${d} is too long.`}`, vars: { low, high, d }, evening: works ? draw(d, choiceFor(times, d)) : draw(d, null, { bad: clash.map(bar) }), places: row([], works ? { good: choiceFor(times, d).map((t, i) => places.findIndex((p) => p[0] === t && p[1] === i)) } : { bad: clash }) }
        }
        const best = choiceFor(times, low)
        yield { at: 'end', say: `Only ${low} is left.${low ? ` It works with ${list(best)}.` : ' Two talks have to begin at the same time.'}`, vars: { low, high }, evening: draw(Math.max(low, 0.5), best), places: row([], { good: best.map((t, i) => places.findIndex((p) => p[0] === t && p[1] === i)) }) }
        return low
      },
      code: {
        python: `
def longest_break(times):
    places = sorted((t, i) for i, both in enumerate(times) for t in both)   #@ sort
    size = len(places)
    at, mate, seen = [t for t, _ in places], [0] * size, {}
    for p, (_, i) in enumerate(places):
        if i in seen:
            mate[p], mate[seen[i]] = seen[i], p
        else:
            seen[i] = p
    first, last = [0] * size, [0] * size

    def walk(order, back):
        free = list(range(size + 1))
        group, done = [-1] * size, []
        for start in order:
            if group[start] >= 0:
                continue
            group[start] = start
            p = start if back else mate[start]
            free[p] = p + 1
            way = [start]
            while way:
                centre = mate[way[-1]] if back else way[-1]
                p = first[centre]
                while free[p] != p or p == centre:
                    if p == centre:
                        p += 1
                    else:
                        free[p] = free[free[p]]
                        p = free[p]
                if p > last[centre]:
                    done.append(way.pop())
                    continue
                free[p] = p + 1                   #@ go
                y = p if back else mate[p]        #@ go
                group[y] = start
                way.append(y)                     #@ go
        return done, group

    def fits(d):
        left = right = 0
        for p in range(size):
            while at[p] - at[left] >= d:
                left += 1
            while right < size and at[right] - at[p] < d:
                right += 1
            first[p], last[p] = left, right - 1   #@ zones
        done, _ = walk(range(size), False)        #@ there
        _, group = walk(reversed(done), True)     #@ again
        return all(group[p] != group[mate[p]] for p in range(size))   #@ test

    low, high = 0, (at[-1] - at[0]) // (len(times) - 1)   #@ sort
    while low < high:
        d = (low + high + 1) // 2
        if fits(d):
            low = d                               #@ yes
        else:
            high = d - 1                          #@ no
    return low                                    #@ end
`,
        js: `
function longestBreak(times) {
  const places = times.flatMap(([a, b], i) => [[a, i], [b, i]]);
  places.sort((p, q) => p[0] - q[0]);             //@ sort
  const size = places.length, at = places.map(([t]) => t);
  const mate = Array(size).fill(0), seen = new Map();
  places.forEach(([, i], p) => {
    if (seen.has(i)) {
      mate[p] = seen.get(i);
      mate[mate[p]] = p;
    } else {
      seen.set(i, p);
    }
  });
  const first = Array(size).fill(0), last = Array(size).fill(0);

  function walk(order, back) {
    const free = Array.from({ length: size + 1 }, (_, p) => p);
    const group = Array(size).fill(-1), done = [];
    for (const start of order) {
      if (group[start] >= 0) continue;
      group[start] = start;
      free[back ? start : mate[start]]++;
      const way = [start];
      while (way.length > 0) {
        const x = way[way.length - 1], centre = back ? mate[x] : x;
        let p = first[centre];
        while (free[p] !== p || p === centre) {
          if (p === centre) p++;
          else p = free[p] = free[free[p]];
        }
        if (p > last[centre]) {
          done.push(way.pop());
          continue;
        }
        free[p] = p + 1;                          //@ go
        const y = back ? p : mate[p];             //@ go
        group[y] = start;
        way.push(y);                              //@ go
      }
    }
    return { done, group };
  }

  function fits(d) {
    let left = 0, right = 0;
    for (let p = 0; p < size; p++) {
      while (at[p] - at[left] >= d) left++;
      while (right < size && at[right] - at[p] < d) right++;
      first[p] = left;                            //@ zones
      last[p] = right - 1;                        //@ zones
    }
    const { done } = walk(mate.keys(), false);    //@ there
    const { group } = walk(done.reverse(), true);   //@ again
    return mate.every((other, p) => group[p] !== group[other]);   //@ test
  }

  let low = 0, high = Math.floor((at[size - 1] - at[0]) / (times.length - 1));   //@ sort
  while (low < high) {
    const d = Math.floor((low + high + 1) / 2);
    if (fits(d)) low = d;                         //@ yes
    else high = d - 1;                            //@ no
  }
  return low;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int size;
  static int[] at, mate, first, last, group, done;

  static void walk(int[] order, boolean back) {
    int[] free = new int[size + 1], way = new int[size], ended = new int[size];
    for (int p = 0; p <= size; p++) free[p] = p;
    Arrays.fill(group, -1);
    int count = 0;
    for (int t = size - 1; t >= 0; t--) {
      int start = order[t], deep = 1;
      if (group[start] >= 0) continue;
      group[start] = start;
      free[back ? start : mate[start]]++;
      way[0] = start;
      while (deep > 0) {
        int x = way[deep - 1], centre = back ? mate[x] : x, p = first[centre];
        while (free[p] != p || p == centre) {
          if (p == centre) p++;
          else p = free[p] = free[free[p]];
        }
        if (p > last[centre]) {
          ended[count++] = way[--deep];
          continue;
        }
        free[p] = p + 1;                          //@ go
        int y = back ? p : mate[p];               //@ go
        group[y] = start;
        way[deep++] = y;                          //@ go
      }
    }
    done = ended;
  }

  static boolean fits(int d) {
    int left = 0, right = 0;
    for (int p = 0; p < size; p++) {
      while (at[p] - at[left] >= d) left++;
      while (right < size && at[right] - at[p] < d) right++;
      first[p] = left;                            //@ zones
      last[p] = right - 1;                        //@ zones
    }
    walk(mate, false);                            //@ there
    walk(done, true);                             //@ again
    for (int p = 0; p < size; p++) if (group[p] == group[mate[p]]) return false;   //@ test
    return true;
  }

  static int longestBreak(int[][] times) {
    size = 2 * times.length;
    Integer[] order = new Integer[size];
    for (int k = 0; k < size; k++) order[k] = k;
    Arrays.sort(order, Comparator.comparingInt(k -> times[k / 2][k % 2]));   //@ sort
    at = new int[size]; mate = new int[size]; group = new int[size];
    first = new int[size]; last = new int[size];
    int[] place = new int[size];
    for (int p = 0; p < size; p++) {
      at[p] = times[order[p] / 2][order[p] % 2];
      place[order[p]] = p;
    }
    for (int k = 0; k < size; k++) mate[place[k]] = place[k ^ 1];
    int low = 0, high = (at[size - 1] - at[0]) / (times.length - 1);   //@ sort
    while (low < high) {
      int d = (low + high + 1) / 2;
      if (fits(d)) low = d;                       //@ yes
      else high = d - 1;                          //@ no
    }
    return low;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Talks {
  int size;
  vector<int> at, mate, first, last, group;

  vector<int> walk(const vector<int>& order, bool back) {
    vector<int> free(size + 1), done;
    iota(free.begin(), free.end(), 0);
    group.assign(size, -1);
    for (int t = size - 1; t >= 0; t--) {
      int start = order[t];
      if (group[start] >= 0) continue;
      group[start] = start;
      free[back ? start : mate[start]]++;
      vector<int> way = {start};
      while (!way.empty()) {
        int x = way.back(), centre = back ? mate[x] : x, p = first[centre];
        while (free[p] != p || p == centre) {
          if (p == centre) p++;
          else p = free[p] = free[free[p]];
        }
        if (p > last[centre]) {
          done.push_back(x);
          way.pop_back();
          continue;
        }
        free[p] = p + 1;                          //@ go
        int y = back ? p : mate[p];               //@ go
        group[y] = start;
        way.push_back(y);                         //@ go
      }
    }
    return done;
  }

  bool fits(int d) {
    int left = 0, right = 0;
    for (int p = 0; p < size; p++) {
      while (at[p] - at[left] >= d) left++;
      while (right < size && at[right] - at[p] < d) right++;
      first[p] = left;                            //@ zones
      last[p] = right - 1;                        //@ zones
    }
    vector<int> done = walk(mate, false);         //@ there
    walk(done, true);                             //@ again
    for (int p = 0; p < size; p++) if (group[p] == group[mate[p]]) return false;   //@ test
    return true;
  }
};

int longestBreak(const vector<vector<int>>& times) {
  int n = times.size();
  vector<pair<int, int>> places;
  for (int i = 0; i < n; i++) for (int t : times[i]) places.push_back({t, i});
  sort(places.begin(), places.end());             //@ sort
  Talks talks{2 * n};
  talks.at = talks.mate = talks.first = talks.last = vector<int>(2 * n);
  vector<int> seen(n, -1);
  for (int p = 0; p < 2 * n; p++) {
    auto [t, i] = places[p];
    talks.at[p] = t;
    if (seen[i] >= 0) {
      talks.mate[p] = seen[i];
      talks.mate[seen[i]] = p;
    }
    seen[i] = p;
  }
  int low = 0, high = (places.back().first - places[0].first) / (n - 1);   //@ sort
  while (low < high) {
    int d = (low + high + 1) / 2;
    if (talks.fits(d)) low = d;                   //@ yes
    else high = d - 1;                            //@ no
  }
  return low;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes the earliest time that fits', js: `
function longestBreak(times) {
  const talks = times.map(([a, b]) => [Math.min(a, b), Math.max(a, b)]).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  let low = 0, high = 1000000000;
  while (low < high) {
    const d = Math.floor((low + high + 1) / 2);
    let last = -Infinity, fine = true;
    for (const [a, b] of talks) {
      if (a >= last + d) last = a;
      else if (b >= last + d) last = b;
      else { fine = false; break; }
    }
    if (fine) low = d; else high = d - 1;
  }
  return low;
}
` },
    { name: 'Looks only at later places', js: arrowsWith({ first: 'x + 1' }) },
    { name: 'Compares only with the next place', js: arrowsWith({ first: 'Math.max(0, x - 1)', end: 'Math.min(size, x + 2)' }) },
    { name: 'Gives up when one time leads to the other', js: arrowsWith({ clash: '(p) => reach(out, p).has(mate[p])' }) },
    { name: 'Asks for more than the break', js: arrowsWith({ close: '<= d' }) },
    { name: 'Forgets talks at the very same time', js: arrowsWith({ also: ' && at[y] !== at[x]' }) },
  ],
  mistakes: [
    { title: 'Giving each talk its earliest time', text: 'For jobs with a single window the earliest place is never wrong. Here a talk can jump over many others to its second time. Whoever takes the early one pushes talks away that have nowhere else to go.', wrong: 'Takes the earliest time that fits', shows: { times: [[1, 6], [3, 3], [5, 9]] } },
    { title: 'Arrows in one direction only', text: 'If two times are too close, each of them rules the other one out. That makes two arrows, one from each side. With only one of them contradictions stay hidden, and the break seems to fit.', wrong: 'Looks only at later places', shows: { times: [[1, 9], [2, 2], [8, 8]] } },
    { title: 'Forced is not impossible', text: 'If 15 leads to 2 and both belong to one talk, that only says: not at 15. Then it is given at 2. It becomes impossible when 2 leads back to 15 as well.', wrong: 'Gives up when one time leads to the other', shows: { times: [[1, 8], [2, 2]] } },
    { title: 'Comparing only neighbours in the row', text: 'Between two times that are too close there can be others. They belong to talks that may end up somewhere else, and then these two are neighbours after all. Every pair within the break counts.', wrong: 'Compares only with the next place', shows: { times: [[3, 3], [4, 20], [5, 5]] } },
    { title: 'A time that forbids itself', text: 'In the sorted row x is near to itself. If you do not leave it out, every time sends its own talk to the other time, both lead to each other, and no break seems possible.' },
  ],
  questions: [
    { q: 'What is a question of this kind called?', a: '2-satisfiability, or 2-SAT. There are things with two states and rules of the form “this or that”. “Not both of these two times” is such a rule. With rules about three things at once no quick way is known.' },
    { q: 'Would a tree above the sorted times do it too?', a: 'Yes. Build a segment tree over the row and let each time point to the few nodes that cover its stretch. That makes about n log n arrows, which are then walked as usual. It needs more memory and more time than striking off.' },
    { q: 'How do I get the choice and not only the break?', a: 'The second walk finds the groups in the direction of the arrows, one after the other. Take for each talk the time whose group is found later.' },
    { q: 'What if each talk has three possible times?', a: 'Then the rule “one of the three” no longer fits the arrows, and no method is known that is fast for every input. For small numbers try the choices, with the most crowded talk first.' },
  ],
  related: ['statements-with-either-or', 'largest-distance-between-k-places', 'strongly-connected-groups', 'arrows-to-whole-ranges', 'which-single-link-spoils-the-two-camps'],
}

// All first or second times lie close together, the other ones far apart and evenly
function crowd(r, n) {
  const step = Math.floor(1000000000 / n), far = r.shuffle(upTo(n).map((i) => i * step)), middle = step * (n >> 1)
  return { times: far.map((t) => r.shuffle([Math.min((n - 1) * step, middle + r.int(0, n - 1)), t])) }
}
// Each talk shares a time with the next one, and the first one cannot move
function chain(r, n) {
  const step = Math.floor(1000000000 / (n + 1))
  return { times: r.shuffle(upTo(n).map((i) => (i ? r.shuffle([i * step, (i + 1) * step]) : [step, step]))) }
}
// The second way for small inputs with one thing changed, for the answers that are wrong
function arrowsWith({ first = '0', end = 'size', close = '< d', also = '', clash = '(p) => reach(out, p).has(mate[p]) && reach(out, mate[p]).has(p)' }) {
  return `
function longestBreak(times) {
  const places = times.flatMap(([a, b], i) => [[a, i], [b, i]]).sort((p, q) => p[0] - q[0]);
  const size = places.length, at = places.map(([t]) => t), mate = Array(size).fill(0), seen = new Map();
  places.forEach(([, i], p) => { if (seen.has(i)) { mate[p] = seen.get(i); mate[mate[p]] = p; } seen.set(i, p); });
  const reach = (out, x) => { const found = new Set([x]); for (const y of found) for (const z of out[y]) found.add(z); return found; };
  const fits = (d) => {
    const out = at.map(() => []);
    for (let x = 0; x < size; x++) {
      for (let y = ${first}; y < ${end}; y++) if (y !== x && Math.abs(at[y] - at[x]) ${close}${also}) out[x].push(mate[y]);
    }
    return !at.some((_, p) => (${clash})(p));
  };
  let low = 0, high = at[size - 1] - at[0];
  while (low < high) {
    const d = Math.floor((low + high + 1) / 2);
    if (fits(d)) low = d; else high = d - 1;
  }
  return low;
}
`
}
