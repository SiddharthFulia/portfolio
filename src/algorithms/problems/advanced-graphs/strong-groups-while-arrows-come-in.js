const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const pairsIn = (k) => (k === 1 ? '1 pair' : `${k} pairs`)
const days = (xs) => `${xs.length > 1 ? 'days' : 'day'} ${list(xs.map((i) => i + 1))}`
// The bike park of sample 1: a round of three huts, two huts side by side, and one with no way out
const PARKS = { '6;0,1;1,2;2,0;3,4;2,3;4,3;4,1;4,5': [[0, 0], [0, 2], [1.5, 0], [3, 0], [3, 2], [4.4, 2]] }
const park = (huts, trails) => {
  const pos = PARKS[[huts, ...trails].join(';')]
  return (open, tone = {}, paths = {}) => ({ nodes: upTo(huts), edges: trails.map(([a, b], i) => [a, b, i + 1]), ...(pos ? { pos } : {}), tone, paths: { gone: trails.slice(open), ...Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v.map((i) => trails[i])])) } })
}
const PARK = { type: 'graph', directed: true, label: 'trails with the day on which each opens' }
const TABLE = { type: 'grid', look: 'table', label: 'day by day' }
const tableOf = (rows, left, tone = {}) => ({ rows, top: rows[0].map((_, i) => String(i + 1)), ...(left ? { left } : {}), tone })
function reach(huts, trails, start) {
  const out = upTo(huts).map(() => []), seen = new Set([start])
  for (const [a, b] of trails) out[a].push(b)
  for (const x of seen) for (const y of out[x]) seen.add(y)
  return seen
}
/** The groups of huts that reach each other, the larger ones only. */
function groupsOf(huts, trails) {
  const from = upTo(huts).map((x) => reach(huts, trails, x)), done = new Set()
  return upTo(huts).flatMap((x) => {
    if (done.has(x)) return []
    const group = upTo(huts).filter((y) => from[x].has(y) && from[y].has(x))
    for (const y of group) done.add(y)
    return group.length > 1 ? [group] : []
  })
}
const pairsOf = (groups) => groups.reduce((s, g) => s + (g.length * (g.length - 1)) / 2, 0)
const inside = (groups, [a, b]) => a === b || groups.some((g) => g.includes(a) && g.includes(b))
const shade = (groups) => ({ good: groups[0] ?? [], pair: groups[1] ?? [], kept: groups.slice(2).flat() })

export default {
  rank: 17035,
  title: 'Pairs with a way there and back',
  known: ['offline incremental strongly connected components', 'Tarjan’s algorithm'],
  also: ['strongly connected components while edges are added', 'incremental SCC offline', 'strong components with divide and conquer over time'],
  level: 'very hard',
  sections: ['offline-methods', 'graph-search'],
  parts: { 'advanced-graphs': 'strong-components', 'offline-methods': 'grid-compression-cdq' },
  tags: ['strong components', 'divide and conquer', 'offline queries', 'union-find'],
  topics: ['graphs', 'dsu', 'divide-conquer'],
  about: 'A bike park opens one trail a day, and each may be ridden in one direction only. Between how many pairs of huts can you ride there and back by now?',

  task: [
    'A bike park in the mountains has `huts` huts, numbered from 0 to `huts - 1`. Every day one new trail is opened, in the order of the list `trails`. An entry `[a, b]` is a trail that may be ridden **only from `a` to `b`**. It can also lead back to the hut it began at, and the same trail can come twice.',
    'Two different huts are a good pair if you can ride from the first one to the second and from the second one back to the first. Both ways may lead over other huts.',
    'Return a list with one number for each day: how many good pairs there are once the trail of this day is open.',
  ],
  call: {
    name: 'pairsThereAndBack',
    takes: {
      huts: { type: 'int', label: 'Huts', min: 1, max: 50000, most: 7 },
      trails: { type: 'int[][]', label: 'Trails in the order of opening', min: 0, max: 49999, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int[]',
    valid({ huts, trails }) {
      if (trails.some((t) => t.length !== 2)) return 'Each trail needs two huts, such as [0, 3].'
      const far = trails.flat().find((x) => x >= huts)
      if (far !== undefined) return `There is no hut ${far}. The last one is ${huts - 1}.`
    },
  },
  examples: [
    { in: { huts: 6, trails: [[0, 1], [1, 2], [2, 0], [3, 4], [2, 3], [4, 3], [4, 1], [4, 5]] }, out: [0, 0, 3, 3, 3, 4, 10, 10], why: 'On day 3 a round over 0, 1 and 2 is closed, on day 6 one over 3 and 4. The trail of day 7 leads from the second round back to the first. From hut 5 nobody ever gets away.' },
    { in: { huts: 4, trails: [[1, 3], [1, 3], [2, 2], [3, 1]] }, out: [0, 0, 0, 1], why: 'A second trail from 1 to 3 does not lead back, and the one from 2 to itself joins nobody. Only the last trail closes a round.' },
    { in: { huts: 4, trails: [[0, 1], [1, 0], [2, 3], [3, 2], [1, 2], [3, 0]] }, out: [0, 1, 1, 2, 2, 6], why: 'Two pairs for some days. The last trail makes one large round out of both, and among four huts there are six pairs.' },
  ],
  limits: [
    { is: '1 to 50,000 huts', so: 'If all of them lie on one round, that is 1,249,975,000 pairs. It fits into 32 bits, but 50,000 · 49,999 before halving does not.' },
    { is: '1 to 50,000 trails', so: 'Searching the whole park again after each trail takes billions of steps. All trails are known from the start, and that helps.' },
  ],
  time: 2000,
  hints: [
    'Good pairs never get lost, groups of huts only grow. So for each trail there is one day from which on its two ends lie in the same group. What could you do if you knew this day for every trail?',
    'Then it would be a matter of joining groups with union-find, day after day. So look for these days. Find the groups once, with the trails of the first half of the time only. What does that tell you about each trail?',
    'A trail inside a group has its day in the first half, every other one in the second half. Go on in both halves with their own trails only. What has to be true before the second half begins?',
  ],
  asks: {
    views: { park: PARK, table: TABLE },
    *steps({ huts, trails }) {
      const draw = park(huts, trails), want = trails.map((_, i) => pairsOf(groupsOf(huts, trails.slice(0, i + 1)))), table = (k) => tableOf([want.map((w, i) => (i < k ? w : ' '))], ['pairs'], k ? { now: [[0, k - 1]] } : {})
      yield { say: 'Six huts and eight trails. Each trail has the number of the day on which it opens, and its arrow cannot be ridden backwards.', park: draw(8), table: table(0) }
      yield { say: 'On day 2 you can ride from 0 to 2, but not back. There is no good pair yet.', park: draw(2, { bad: [0, 2] }, { now: [0, 1] }), table: table(2) }
      yield { say: 'The trail of day 3 closes a round. Among 0, 1 and 2 you get from each to each: 3 pairs.', park: draw(3, { good: [0, 1, 2] }, { good: [0, 1, 2] }), table: table(3) }
      yield { say: 'On day 6 there is a second round, 3 and 4. From 2 you get there, but nobody comes back. So it is 3 + 1 = 4.', park: draw(6, { good: [0, 1, 2], pair: [3, 4] }, { good: [0, 1, 2], pair: [3, 5], bad: [4] }), table: table(6) }
      yield { say: 'The trail of day 7 leads back. Both rounds become one group of five huts, and that makes 10 pairs at once.', park: draw(7, { good: [0, 1, 2, 3, 4] }, { good: [0, 1, 2, 3, 4, 5, 6] }), table: table(7) }
    },
  },
  hidden: [
    { name: 'A trail to its own hut', in: { huts: 1, trails: [[0, 0]] }, breaks: 'Counting a hut as a pair with itself. There is only one hut here, so there is no pair at all.' },
    { name: 'The same trail again', in: { huts: 4, trails: [[0, 2], [0, 2], [2, 0], [2, 0]] }, breaks: 'Taking two trails between the same huts for a way there and back. The first two lead in the same direction.', catches: ['Ignores the direction', 'Counts every pair twice'] },
    { name: 'A round of four', in: { huts: 4, trails: [[2, 0], [0, 3], [3, 1], [1, 2]] }, breaks: 'Looking only for a trail that leads straight back. Here the way back passes two other huts.', catches: ['Looks only for a trail straight back', 'Joins only the two ends of the new trail', 'Counts a way in one direction'] },
    { name: 'Many on one way back', in: { huts: 6, trails: [[0, 5], [5, 2], [2, 4], [4, 1], [3, 0], [1, 3]] }, breaks: 'Joining only the ends of the new trail. Four more huts lie on the way back, and all of them belong to the group.', catches: ['Joins only the two ends of the new trail'] },
    { name: 'Two rounds, one way across', in: { huts: 5, trails: [[0, 1], [1, 0], [2, 3], [3, 4], [4, 2], [1, 3]] }, breaks: 'Joining two groups because a trail leads from one to the other. Without one that leads back they stay apart.', catches: ['Ignores the direction', 'Counts a way in one direction'] },
    { name: 'A round of rounds', in: { huts: 6, trails: [[0, 1], [1, 0], [2, 3], [3, 2], [4, 5], [5, 4], [1, 2], [3, 4], [5, 0]] }, breaks: 'Forgetting earlier joins when later trails are looked at. The last round closes only because each pair counts as one point.', catches: ['Treats later days as if nothing was joined'] },
    { name: 'Backwards in time', in: { huts: 5, trails: [[3, 4], [2, 3], [1, 2], [0, 1], [4, 2], [3, 0]] }, breaks: 'Counting a pair from the day of its first trail on. All trails of the first round are there long before it closes.', catches: ['Counts a way in one direction', 'Joins only the two ends of the new trail'] },
    { name: 'Joined, then joined again', in: { huts: 5, trails: [[0, 1], [1, 0], [1, 2], [2, 3], [3, 0], [3, 4], [4, 2]] }, breaks: 'Using the old hut numbers after huts were joined. The round on day 5 goes in at one hut of the first pair and out at the other.', catches: ['Treats later days as if nothing was joined'] },
    { name: 'Largest size, one round', size: 50000, make: (r, n) => { const at = r.shuffle(upTo(n)); return { huts: n, trails: r.shuffle(at.map((x, i) => [x, at[(i + 1) % n]])) } }, want: ({ huts }) => [...Array(huts - 1).fill(0), (huts * (huts - 1)) / 2], breaks: 'Multiplying 50,000 by 49,999 in 32 bits. And searching the whole park again on each of the 50,000 days.', catches: ['all-groups-every-day'] },
    { name: 'Largest size, long rides', size: 50000, make: (r, n) => longRides(r, n), want: ({ trails }) => trails.map(() => 0), breaks: 'Searching a way back for each trail. Nobody ever comes back here, but a ride goes on over thousands of huts.', catches: ['all-groups-every-day', 'search-the-way-back'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Finding all groups anew every day, or searching a way back for each trail. Once many huts hang together, each search goes through thousands of them.', catches: ['all-groups-every-day', 'search-the-way-back'] },
    { name: 'Largest size, there and then back', size: 50000, make: (r, n) => { const m = n >> 1; return { huts: m + 1, trails: [...upTo(m).map((i) => [i, i + 1]), ...r.shuffle(upTo(m)).map((i) => [i + 1, i])] } }, breaks: 'Searching a way back for each trail. First a long line is opened in one direction, then each of its trails backwards, in any order.', catches: ['all-groups-every-day', 'search-the-way-back', 'Ignores the direction'] },
  ],
  random(r, n) {
    const huts = n ? Math.max(2, Math.floor(n * 0.6)) : r.int(1, 6), count = n ?? (huts === 1 ? 1 : r.int(1, 8))
    const trails = r.list(count, () => { const a = r.int(0, huts - 1); return [a, huts > 1 ? (a + r.int(1, huts - 1)) % huts : a] })
    if (r.chance(0.2)) { const x = r.int(0, huts - 1); trails[r.int(0, count - 1)] = [x, x] }
    // Three trails between two huts do not fit into a small picture
    const met = (k) => trails.slice(0, k).filter(([a, b]) => Math.min(a, b) === Math.min(...trails[k]) && Math.max(a, b) === Math.max(...trails[k])).length
    return { huts, trails: n ? trails : trails.filter((_, k) => met(k) < 2) }
  },
  worst: (n) => { const r = dice(n); return longRides(r, n) },

  approaches: [
    {
      id: 'all-groups-every-day',
      name: 'Find all groups anew every day',
      time: 'O(m · n · (n + m))', space: 'O(n + m)',
      growth: false,
      cost: 'For each of m days there are up to n huts to begin at, and from each you ride once along the trails and once against them. Even a single search through the park each day makes billions of steps.',
      idea: [
        'Stand at a hut and look for its group. Ride along the trails and note everything you reach. Then go back to the hut and do the same **against** the arrows: that finds all huts from which you can get here.',
        'The huts on both notes are the group. Count its pairs, and go on with the next hut that has no group yet. Do all of this again after every new trail.',
      ],
      right: 'A hut on both notes can be reached, and there is a way back from it. Two such huts also reach each other, over the hut in the middle. So they are one group, and no other hut belongs to it. Each pair lies in exactly one group and is counted once.',
      use: 'For small parks, or when you need the groups of one single day.',
      views: { park: PARK, table: TABLE },
      *steps({ huts, trails }) {
        const draw = park(huts, trails), answer = trails.map(() => ' ')
        for (const [i, [a, b]] of trails.entries()) {
          const groups = groupsOf(huts, trails.slice(0, i + 1)), pairs = pairsOf(groups)
          answer[i] = pairs
          yield { at: ['open', 'count', 'write'], say: `Day ${i + 1}: the trail from ${a} to ${b} opens. Searching from every hut ${groups.length ? `finds ${list(groups.map((g) => `{${g.join(', ')}}`))}: ${pairsIn(pairs)}.` : 'finds no two huts with a way there and back.'}`, vars: { pairs }, park: draw(i + 1, shade(groups), { now: [i], good: upTo(i).filter((k) => inside(groups, trails[k])) }), table: tableOf([[...answer]], ['pairs'], { now: [[0, i]] }) }
        }
        yield { at: 'end', say: `All ${trails.length} days are done. Every one of them needed a search through the whole park.`, vars: {}, park: draw(trails.length), table: tableOf([[...answer]], ['pairs'], { good: answer.map((_, i) => [0, i]) }) }
        return answer
      },
      code: {
        python: `
def pairs_there_and_back(huts, trails):
    out = [[] for _ in range(huts)]
    into = [[] for _ in range(huts)]

    def ride(ways, start):
        seen = [False] * huts
        seen[start] = True
        todo = [start]
        for x in todo:
            for y in ways[x]:
                if not seen[y]:
                    seen[y] = True
                    todo.append(y)
        return seen

    answer = []
    for a, b in trails:
        out[a].append(b)                          #@ open
        into[b].append(a)
        done = [False] * huts
        pairs = 0
        for x in range(huts):
            if done[x]:
                continue
            there, back = ride(out, x), ride(into, x)
            group = 0
            for y in range(huts):
                if there[y] and back[y]:
                    done[y] = True
                    group += 1
            pairs += group * (group - 1) // 2     #@ count
        answer.append(pairs)                      #@ write
    return answer                                 #@ end
`,
        js: `
function pairsThereAndBack(huts, trails) {
  const out = Array.from({ length: huts }, () => []);
  const into = Array.from({ length: huts }, () => []);

  function ride(ways, start) {
    const seen = Array(huts).fill(false), todo = [start];
    seen[start] = true;
    for (const x of todo) {
      for (const y of ways[x]) {
        if (!seen[y]) {
          seen[y] = true;
          todo.push(y);
        }
      }
    }
    return seen;
  }

  const answer = [];
  for (const [a, b] of trails) {
    out[a].push(b);                               //@ open
    into[b].push(a);
    const done = Array(huts).fill(false);
    let pairs = 0;
    for (let x = 0; x < huts; x++) {
      if (done[x]) continue;
      const there = ride(out, x), back = ride(into, x);
      let group = 0;
      for (let y = 0; y < huts; y++) {
        if (there[y] && back[y]) {
          done[y] = true;
          group++;
        }
      }
      pairs += (group * (group - 1)) / 2;         //@ count
    }
    answer.push(pairs);                           //@ write
  }
  return answer;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] ride(List<List<Integer>> ways, int start) {
    boolean[] seen = new boolean[ways.size()];
    seen[start] = true;
    Deque<Integer> todo = new ArrayDeque<>();
    todo.add(start);
    while (!todo.isEmpty()) {
      for (int y : ways.get(todo.poll())) {
        if (!seen[y]) {
          seen[y] = true;
          todo.add(y);
        }
      }
    }
    return seen;
  }

  static int[] pairsThereAndBack(int huts, int[][] trails) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    for (int x = 0; x < huts; x++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
    }
    int[] answer = new int[trails.length];
    for (int i = 0; i < trails.length; i++) {
      out.get(trails[i][0]).add(trails[i][1]);    //@ open
      into.get(trails[i][1]).add(trails[i][0]);
      boolean[] done = new boolean[huts];
      long pairs = 0;
      for (int x = 0; x < huts; x++) {
        if (done[x]) continue;
        boolean[] there = ride(out, x), back = ride(into, x);
        long group = 0;
        for (int y = 0; y < huts; y++) {
          if (there[y] && back[y]) {
            done[y] = true;
            group++;
          }
        }
        pairs += group * (group - 1) / 2;         //@ count
      }
      answer[i] = (int) pairs;                    //@ write
    }
    return answer;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> ride(const vector<vector<int>>& ways, int start) {
  vector<bool> seen(ways.size(), false);
  seen[start] = true;
  vector<int> todo = {start};
  for (int i = 0; i < (int)todo.size(); i++) {
    for (int y : ways[todo[i]]) {
      if (!seen[y]) {
        seen[y] = true;
        todo.push_back(y);
      }
    }
  }
  return seen;
}

vector<int> pairsThereAndBack(int huts, const vector<vector<int>>& trails) {
  vector<vector<int>> out(huts), into(huts);
  vector<int> answer;
  for (const auto& trail : trails) {
    out[trail[0]].push_back(trail[1]);            //@ open
    into[trail[1]].push_back(trail[0]);
    vector<bool> done(huts, false);
    long long pairs = 0;
    for (int x = 0; x < huts; x++) {
      if (done[x]) continue;
      vector<bool> there = ride(out, x), back = ride(into, x);
      long long group = 0;
      for (int y = 0; y < huts; y++) {
        if (there[y] && back[y]) {
          done[y] = true;
          group++;
        }
      }
      pairs += group * (group - 1) / 2;           //@ count
    }
    answer.push_back(pairs);                      //@ write
  }
  return answer;                                  //@ end
}
`,
      },
    },
    {
      id: 'search-the-way-back',
      name: 'Search a way back for each new trail',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'A new trail needs one or two searches, and each can lead through the whole park. Where rides are long but never come back, that is 25,000 huts for nearly every one of the 50,000 trails.',
      idea: [
        'What can change on a day? Only what uses the new trail from `a` to `b`. If you can ride from `b` back to `a`, a round closes. If not, all groups stay as they are.',
        'Everything that lies on a way from `b` to `a` is on such a round. These huts are the ones that can be reached from `b` and from which `a` can be reached. Join them all with union-find. A group of s huts that joins one of t huts adds s · t pairs.',
      ],
      right: 'Two huts become a good pair today only if the round trip between them uses the new trail. Then every hut on this trip can be reached from `b` and can get to `a`, so both huts are in the set that is joined. And any two huts of this set do reach each other: from the one on to `a`, over the new trail to `b`, and from there to the other one.',
      use: 'When each answer is needed on the same day, before the next trail is known.',
      views: { park: PARK, table: TABLE },
      *steps({ huts, trails }) {
        const draw = park(huts, trails), answer = trails.map(() => ' ')
        let groups = [], pairs = 0
        for (const [i, [a, b]] of trails.entries()) {
          const open = trails.slice(0, i + 1), together = inside(groups, [a, b]), there = reach(huts, open, b), closes = !together && there.has(a), old = pairs
          const joined = closes ? [...there].filter((y) => reach(huts, open, y).has(a)).sort((x, y) => x - y) : []
          groups = groupsOf(huts, open)
          pairs = pairsOf(groups)
          answer[i] = pairs
          const say = together ? `${a === b ? `${a} is one hut` : `${a} and ${b} are in one group already`}, so the trail changes nothing.`
            : closes ? `${a === joined[0] && joined.length === 2 ? `${b} leads straight back to ${a}.` : `From ${b} there is a way back to ${a}.`} On it lie ${list(joined)}. Join them: ${old} + ${pairs - old} = ${pairs}.`
              : there.size > 1 ? `From ${b} you get to ${list([...there].filter((x) => x !== b))}, but not back to ${a}. Nothing is joined.` : `From ${b} no trail leads on, so there is no way back to ${a}.`
          yield { at: ['open', ...(together ? [] : ['look']), ...(closes ? ['join'] : []), 'write'], say: `Day ${i + 1}, ${a} to ${b}. ${say}`, vars: { pairs }, park: draw(i + 1, closes ? { good: joined } : { now: [b], bad: a === b ? [] : [a], pair: [...there].filter((x) => x !== b && x !== a) }, { now: [i], good: closes ? upTo(i).filter((k) => joined.includes(trails[k][0]) && joined.includes(trails[k][1])) : [], pair: closes ? [] : upTo(i).filter((k) => there.has(trails[k][0])) }), table: tableOf([[...answer]], ['pairs'], { now: [[0, i]] }) }
        }
        return answer
      },
      code: {
        python: `
def pairs_there_and_back(huts, trails):
    out = [[] for _ in range(huts)]
    into = [[] for _ in range(huts)]
    boss, size = list(range(huts)), [1] * huts
    there, back = [False] * huts, [False] * huts

    def find(x):
        while boss[x] != x:
            boss[x] = boss[boss[x]]
            x = boss[x]
        return x

    def ride(ways, start, seen):
        seen[start] = True
        found = [start]
        for x in found:
            for y in ways[x]:
                if not seen[y]:
                    seen[y] = True
                    found.append(y)
        return found

    answer = []
    pairs = 0
    for a, b in trails:
        out[a].append(b)                          #@ open
        into[b].append(a)
        if find(a) != find(b):
            first = ride(out, b, there)           #@ look
            if there[a]:
                second = ride(into, a, back)
                for y in second:
                    p, q = find(y), find(a)
                    if there[y] and p != q:
                        pairs += size[p] * size[q]   #@ join
                        boss[p] = q               #@ join
                        size[q] += size[p]
                for y in second:
                    back[y] = False
            for y in first:
                there[y] = False
        answer.append(pairs)                      #@ write
    return answer
`,
        js: `
function pairsThereAndBack(huts, trails) {
  const out = Array.from({ length: huts }, () => []);
  const into = Array.from({ length: huts }, () => []);
  const boss = Array.from({ length: huts }, (_, x) => x), size = Array(huts).fill(1);
  const there = Array(huts).fill(false), back = Array(huts).fill(false);

  function find(x) {
    while (boss[x] !== x) x = boss[x] = boss[boss[x]];
    return x;
  }

  function ride(ways, start, seen) {
    const found = [start];
    seen[start] = true;
    for (const x of found) {
      for (const y of ways[x]) {
        if (!seen[y]) {
          seen[y] = true;
          found.push(y);
        }
      }
    }
    return found;
  }

  const answer = [];
  let pairs = 0;
  for (const [a, b] of trails) {
    out[a].push(b);                               //@ open
    into[b].push(a);
    if (find(a) !== find(b)) {
      const first = ride(out, b, there);          //@ look
      if (there[a]) {
        const second = ride(into, a, back);
        for (const y of second) {
          const p = find(y), q = find(a);
          if (there[y] && p !== q) {
            pairs += size[p] * size[q];           //@ join
            boss[p] = q;                          //@ join
            size[q] += size[p];
          }
        }
        for (const y of second) back[y] = false;
      }
      for (const y of first) there[y] = false;
    }
    answer.push(pairs);                           //@ write
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] boss;

  static int find(int x) {
    while (boss[x] != x) x = boss[x] = boss[boss[x]];
    return x;
  }

  static List<Integer> ride(List<List<Integer>> ways, int start, boolean[] seen) {
    List<Integer> found = new ArrayList<>();
    found.add(start);
    seen[start] = true;
    for (int i = 0; i < found.size(); i++) {
      for (int y : ways.get(found.get(i))) {
        if (!seen[y]) {
          seen[y] = true;
          found.add(y);
        }
      }
    }
    return found;
  }

  static int[] pairsThereAndBack(int huts, int[][] trails) {
    List<List<Integer>> out = new ArrayList<>(), into = new ArrayList<>();
    boss = new int[huts];
    int[] size = new int[huts], answer = new int[trails.length];
    for (int x = 0; x < huts; x++) {
      out.add(new ArrayList<>());
      into.add(new ArrayList<>());
      boss[x] = x;
      size[x] = 1;
    }
    boolean[] there = new boolean[huts], back = new boolean[huts];
    int pairs = 0;
    for (int i = 0; i < trails.length; i++) {
      int a = trails[i][0], b = trails[i][1];
      out.get(a).add(b);                          //@ open
      into.get(b).add(a);
      if (find(a) != find(b)) {
        List<Integer> first = ride(out, b, there);   //@ look
        if (there[a]) {
          List<Integer> second = ride(into, a, back);
          for (int y : second) {
            int p = find(y), q = find(a);
            if (there[y] && p != q) {
              pairs += size[p] * size[q];         //@ join
              boss[p] = q;                        //@ join
              size[q] += size[p];
            }
          }
          for (int y : second) back[y] = false;
        }
        for (int y : first) there[y] = false;
      }
      answer[i] = pairs;                          //@ write
    }
    return answer;
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int find(vector<int>& boss, int x) {
  while (boss[x] != x) x = boss[x] = boss[boss[x]];
  return x;
}

vector<int> ride(const vector<vector<int>>& ways, int start, vector<char>& seen) {
  vector<int> found = {start};
  seen[start] = true;
  for (int i = 0; i < (int)found.size(); i++) {
    for (int y : ways[found[i]]) {
      if (!seen[y]) {
        seen[y] = true;
        found.push_back(y);
      }
    }
  }
  return found;
}

vector<int> pairsThereAndBack(int huts, const vector<vector<int>>& trails) {
  vector<vector<int>> out(huts), into(huts);
  vector<int> boss(huts), size(huts, 1), answer;
  iota(boss.begin(), boss.end(), 0);
  vector<char> there(huts, false), back(huts, false);
  int pairs = 0;
  for (const auto& trail : trails) {
    int a = trail[0], b = trail[1];
    out[a].push_back(b);                          //@ open
    into[b].push_back(a);
    if (find(boss, a) != find(boss, b)) {
      vector<int> first = ride(out, b, there);    //@ look
      if (there[a]) {
        vector<int> second = ride(into, a, back);
        for (int y : second) {
          int p = find(boss, y), q = find(boss, a);
          if (there[y] && p != q) {
            pairs += size[p] * size[q];           //@ join
            boss[p] = q;                          //@ join
            size[q] += size[p];
          }
        }
        for (int y : second) back[y] = false;
      }
      for (int y : first) there[y] = false;
    }
    answer.push_back(pairs);                      //@ write
  }
  return answer;
}
`,
      },
    },
    {
      id: 'halve-the-time',
      name: 'Halve the time to find the day of each trail',
      time: 'O(n + m log m)', space: 'O(n + m)',
      cost: 'The time is halved at most 17 times, and on each level every trail belongs to one part only. So each trail is looked at about 17 times, which makes less than a million looks for 50,000 trails, and a little more for the union-find.',
      idea: [
        'For each trail there is **one day** from which on its two ends lie in the same group. Before it they do not, and after it they always do. If you know this day for each trail, union-find does the rest: every day it joins the ends of the trails that have their day.',
        'To find all these days at once, take the middle of the time and find the groups with the trails opened up to then, by a single walk in depth. A trail **inside** a group has its day in the first half. Every other one has it later.',
        'So the trails are split into two heaps. Do the first half with the first heap. When it is done, its groups are joined, and each of them is a single point for the second half. Trails that never have their day end up behind the last day.',
      ],
      right: [
        'Why are the joins enough? Take two huts that are a good pair on some day. They lie on a round trip, and the two ends of each trail on it lie on it too. So all of these trails have had their day, and joining them one by one joins the whole round.',
        'Why may the first half forget the other heap? A trail that lies in no group at the middle is part of no round before it either. And the second half may forget the first heap: each of those trails has both ends in one point by then, so it leads nowhere.',
      ],
      use: 'When all trails are known before the first answer is needed. If not, the way back has to be searched for each one.',
      views: { park: PARK, table: { ...TABLE, label: 'day on which its ends meet, below it the pairs' } },
      *steps({ huts, trails }) {
        const m = trails.length, draw = park(huts, trails), range = trails.map(() => [0, m]), answer = trails.map(() => ' '), lumps = upTo(huts).map((x) => [x])
        const said = ([lo, hi]) => (lo === hi ? (lo === m ? '–' : `${lo + 1}`) : `${lo + 1}–${hi === m ? '' : hi + 1}`)
        const table = (now, tone = 'now') => tableOf([range.map(said), [...answer]], undefined, { [tone]: now })
        const large = () => lumps.filter((l) => l.length > 1), lumpOf = (x) => lumps.find((l) => l.includes(x))
        let pairs = 0
        yield { at: 'begin', say: `On which day do the two ends of a trail come into one group? For each trail that can be day 1 to ${m}, or never.`, vars: { pairs }, park: draw(m), table: table([]) }
        function* halve(lo, hi, part) {
          if (!part.length || lo === hi) {
            const real = lo < m, before = pairs, met = []
            if (real) for (const i of part) {
              const p = lumpOf(trails[i][0]), q = lumpOf(trails[i][1])
              if (p === q) continue
              pairs += p.length * q.length
              met.push(i)
              p.push(...q)
              lumps.splice(lumps.indexOf(q), 1)
            }
            const filled = upTo(Math.min(hi, m - 1) + 1).filter((d) => d >= lo)
            for (const d of filled) answer[d] = pairs
            if (!part.length && !real) return
            if (!real) { yield { at: 'write', say: `The ends of ${part.length > 1 ? `the trails of ${days(part)} never meet` : `trail ${part[0] + 1} never come into one group`}. After the last day there is nothing to write down.`, vars: { pairs }, park: draw(m, shade(large()), { bad: part }), table: table(part.map((i) => [0, i]), 'bad') }; return }
            if (!filled.length) return
            const when = filled.length > 1 ? `Days ${filled[0] + 1} ${filled.length > 2 ? 'to' : 'and'} ${filled.at(-1) + 1}` : `Day ${filled[0] + 1}`
            yield { at: [...(part.length ? ['join'] : []), 'write'], say: part.length ? `${when}: join the ends of ${part.length > 1 ? 'trails' : 'trail'} ${list(part.map((i) => i + 1))}. That makes ${before} + ${pairs - before} = ${pairsIn(pairs)}.` : `${when}: no trail has its day here, so it stays at ${pairsIn(pairs)}.`, vars: { pairs }, park: draw(filled.at(-1) + 1, shade(large()), { good: part }), table: table(filled.map((d) => [1, d])) }
            return
          }
          const mid = (lo + hi) >> 1, early = part.filter((i) => i <= mid), one = (x) => Math.min(...lumpOf(x)), groups = groupsOf(huts, early.map((i) => trails[i].map(one)))
          const left = early.filter((i) => inside(groups, trails[i].map(one))), right = part.filter((i) => !left.includes(i)), whole = groups.map((g) => g.flatMap((x) => [...lumpOf(x)]).sort((a, b) => a - b))
          for (const i of left) range[i] = [lo, mid]
          for (const i of right) range[i] = [mid + 1, hi]
          const lie = (xs, s) => `${xs.length > 1 ? 'Trails' : 'Trail'} ${list(xs.map((i) => i + 1))} ${s}`
          yield { at: ['middle', 'split'], say: `Groups on day ${mid + 1}: ${left.length ? `${whole.length ? list(whole.map((g) => `{${g.join(', ')}}`)) : 'nothing new'}. ${lie(left, `${left.length > 1 ? 'lie' : 'lies'} inside: day ${mid + 1} or before.`)}${right.length ? ' The rest comes later.' : ''}` : `${large().length ? 'no new ones' : 'none yet'}. ${lie(right, `${right.length > 1 ? 'have their' : 'has its'} day later.`)}`}`, vars: { pairs }, park: draw(mid + 1, { ...shade(large()), now: whole.flat() }, { now: left, bad: early.filter((i) => !left.includes(i)) }), table: table([...left.map((i) => [0, i])]) }
          yield* halve(lo, mid, left)
          yield* halve(mid + 1, hi, right)
        }
        yield* halve(0, m, upTo(m))
        yield { at: 'end', say: `Every trail has its day, and every day its number. On the last one there ${pairs === 1 ? 'is' : 'are'} ${pairsIn(pairs)}.`, vars: { pairs }, park: draw(m, shade(large())), table: table(answer.map((_, d) => [1, d]), 'good') }
        return answer
      },
      code: {
        python: `
def pairs_there_and_back(huts, trails):
    m = len(trails)
    start, goal, after = [a for a, b in trails], [b for a, b in trails], [0] * m
    boss, size = list(range(huts)), [1] * huts
    first, num, low = [-1] * huts, [0] * huts, [0] * huts
    answer = [0] * m
    pairs = 0

    def find(x):
        while boss[x] != x:
            boss[x] = boss[boss[x]]
            x = boss[x]
        return x

    def find_groups(early):
        for i in early:
            a, b = start[i], goal[i]
            if boss[a] != a:
                a = start[i] = find(a)
            if boss[b] != b:
                b = goal[i] = find(b)
            num[a] = num[b] = 0
            after[i], first[a] = first[a], i
        count = 0
        for i in early:
            x = start[i]
            if num[x] != 0:
                continue
            count += 1
            num[x] = low[x] = count
            way, still = [x], [x]
            while way:
                x = way[-1]
                k = first[x]
                if k >= 0:
                    first[x] = after[k]
                    y = goal[k]
                    if num[y] == 0:
                        count += 1
                        num[y] = low[y] = count
                        way.append(y)
                        still.append(y)
                    elif 0 < num[y] < low[x]:
                        low[x] = num[y]
                    continue
                way.pop()
                if low[x] == num[x]:
                    y = -1
                    while y != x:
                        y = still.pop()
                        num[y] = -1 - x           # one negative mark for the whole group
                elif low[x] < low[way[-1]]:
                    low[way[-1]] = low[x]

    def halve(lo, hi, part):
        nonlocal pairs
        if not part or lo == hi:
            if lo < m:
                for i in part:
                    p, q = find(start[i]), find(goal[i])
                    if p == q:
                        continue
                    pairs += size[p] * size[q]    #@ join
                    boss[q] = p                   #@ join
                    size[p] += size[q]
            for day in range(lo, min(hi + 1, m)):   #@ write
                answer[day] = pairs
            return
        mid = (lo + hi) // 2
        early = [i for i in part if i <= mid]
        find_groups(early)                        #@ middle
        left, right = [], []
        for i in early:
            inside = num[start[i]] == num[goal[i]]
            (left if inside else right).append(i)   #@ split
        halve(lo, mid, left)
        halve(mid + 1, hi, right + part[len(early):])

    halve(0, m, list(range(m)))                   #@ begin
    return answer                                 #@ end
`,
        js: `
function pairsThereAndBack(huts, trails) {
  const m = trails.length;
  const start = trails.map((t) => t[0]), goal = trails.map((t) => t[1]);
  const boss = Array.from({ length: huts }, (_, x) => x), size = Array(huts).fill(1);
  const first = Array(huts).fill(-1), num = Array(huts).fill(0), low = Array(huts).fill(0);
  const after = Array(m).fill(0), answer = Array(m).fill(0);
  let pairs = 0;

  function find(x) {
    while (boss[x] !== x) x = boss[x] = boss[boss[x]];
    return x;
  }

  function findGroups(early) {
    for (const i of early) {
      const a = start[i] = find(start[i]), b = goal[i] = find(goal[i]);
      num[a] = num[b] = 0;
      after[i] = first[a];
      first[a] = i;
    }
    let count = 0;
    for (const i of early) {
      if (num[start[i]] !== 0) continue;
      const way = [start[i]], still = [start[i]];
      num[start[i]] = low[start[i]] = ++count;
      while (way.length > 0) {
        const x = way[way.length - 1], k = first[x];
        if (k >= 0) {
          first[x] = after[k];
          const y = goal[k];
          if (num[y] === 0) {
            num[y] = low[y] = ++count;
            way.push(y);
            still.push(y);
          } else if (num[y] > 0 && num[y] < low[x]) {
            low[x] = num[y];
          }
          continue;
        }
        way.pop();
        if (low[x] === num[x]) {
          let y = -1;
          while (y !== x) {
            y = still.pop();
            num[y] = -1 - x;                      // one negative mark for the whole group
          }
        } else {
          const up = way[way.length - 1];
          if (low[x] < low[up]) low[up] = low[x];
        }
      }
    }
  }

  function halve(lo, hi, part) {
    if (part.length === 0 || lo === hi) {
      for (const i of lo < m ? part : []) {
        const p = find(start[i]), q = find(goal[i]);
        if (p === q) continue;
        pairs += size[p] * size[q];               //@ join
        boss[q] = p;                              //@ join
        size[p] += size[q];
      }
      for (let day = lo; day <= hi && day < m; day++) answer[day] = pairs;   //@ write
      return;
    }
    const mid = (lo + hi) >> 1, early = part.filter((i) => i <= mid);
    findGroups(early);                            //@ middle
    const left = [], right = [];
    for (const i of part) {
      const inside = i <= mid && num[start[i]] === num[goal[i]];
      (inside ? left : right).push(i);            //@ split
    }
    halve(lo, mid, left);
    halve(mid + 1, hi, right);
  }

  halve(0, m, trails.map((_, i) => i));           //@ begin
  return answer;                                  //@ end
}
`,
        java: `
import java.util.*;
import java.util.stream.*;

class Solution {
  static int m, pairs;
  static int[] start, goal, after, boss, size, first, num, low, answer;

  static int find(int x) {
    while (boss[x] != x) x = boss[x] = boss[boss[x]];
    return x;
  }

  static void findGroups(int[] part, int early) {
    for (int e = 0; e < early; e++) {
      int i = part[e], a = start[i] = find(start[i]), b = goal[i] = find(goal[i]);
      num[a] = num[b] = 0;
      after[i] = first[a];
      first[a] = i;
    }
    int count = 0;
    int[] way = new int[2 * early], still = new int[2 * early];
    for (int e = 0; e < early; e++) {
      int from = start[part[e]];
      if (num[from] != 0) continue;
      int deep = 1, kept = 1;
      way[0] = still[0] = from;
      num[from] = low[from] = ++count;
      while (deep > 0) {
        int x = way[deep - 1], k = first[x];
        if (k >= 0) {
          first[x] = after[k];
          int y = goal[k];
          if (num[y] == 0) {
            num[y] = low[y] = ++count;
            way[deep++] = y;
            still[kept++] = y;
          } else if (num[y] > 0 && num[y] < low[x]) {
            low[x] = num[y];
          }
          continue;
        }
        deep--;
        if (low[x] == num[x]) {
          int y = -1;                             // one negative mark for the whole group
          while (y != x) num[y = still[--kept]] = -1 - x;
        } else {
          low[way[deep - 1]] = Math.min(low[way[deep - 1]], low[x]);
        }
      }
    }
  }

  static void halve(int lo, int hi, int[] part) {
    if (part.length == 0 || lo == hi) {
      for (int i : lo < m ? part : new int[0]) {
        int p = find(start[i]), q = find(goal[i]);
        if (p == q) continue;
        pairs += size[p] * size[q];               //@ join
        boss[q] = p;                              //@ join
        size[p] += size[q];
      }
      for (int day = lo; day <= hi && day < m; day++) answer[day] = pairs;   //@ write
      return;
    }
    int mid = (lo + hi) / 2, early = 0, l = 0, r = 0;
    while (early < part.length && part[early] <= mid) early++;
    findGroups(part, early);                      //@ middle
    int[] left = new int[early], right = new int[part.length];
    for (int i : part) {
      if (i <= mid && num[start[i]] == num[goal[i]]) left[l++] = i;   //@ split
      else right[r++] = i;                        //@ split
    }
    halve(lo, mid, Arrays.copyOf(left, l));
    halve(mid + 1, hi, Arrays.copyOf(right, r));
  }

  static int[] pairsThereAndBack(int huts, int[][] trails) {
    m = trails.length;
    pairs = 0;
    start = Arrays.stream(trails).mapToInt(t -> t[0]).toArray();
    goal = Arrays.stream(trails).mapToInt(t -> t[1]).toArray();
    boss = IntStream.range(0, huts).toArray();
    size = new int[huts]; first = new int[huts]; num = new int[huts]; low = new int[huts];
    after = new int[m]; answer = new int[m];
    Arrays.fill(size, 1);
    Arrays.fill(first, -1);
    halve(0, m, IntStream.range(0, m).toArray());   //@ begin
    return answer;                                //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

struct Halving {
  int m, pairs = 0;
  vector<int> start, goal, after, boss, size, first, num, low, answer;

  Halving(int huts, int m) : m(m), start(m), goal(m), after(m), boss(huts), size(huts, 1),
                             first(huts, -1), num(huts), low(huts), answer(m) {}

  int find(int x) {
    while (boss[x] != x) x = boss[x] = boss[boss[x]];
    return x;
  }

  void findGroups(const vector<int>& early) {
    for (int i : early) {
      int a = start[i] = find(start[i]), b = goal[i] = find(goal[i]);
      num[a] = num[b] = 0;
      after[i] = first[a];
      first[a] = i;
    }
    int count = 0;
    for (int i : early) {
      if (num[start[i]] != 0) continue;
      vector<int> way = {start[i]}, still = {start[i]};
      num[start[i]] = low[start[i]] = ++count;
      while (!way.empty()) {
        int x = way.back(), k = first[x];
        if (k >= 0) {
          first[x] = after[k];
          int y = goal[k];
          if (num[y] == 0) {
            num[y] = low[y] = ++count;
            way.push_back(y);
            still.push_back(y);
          } else if (num[y] > 0 && num[y] < low[x]) {
            low[x] = num[y];
          }
          continue;
        }
        way.pop_back();
        if (low[x] == num[x]) {                   // one negative mark for the whole group
          for (int y = -1; y != x; still.pop_back()) num[y = still.back()] = -1 - x;
        } else if (low[x] < low[way.back()]) {
          low[way.back()] = low[x];
        }
      }
    }
  }

  void halve(int lo, int hi, const vector<int>& part) {
    if (part.empty() || lo == hi) {
      for (int i : lo < m ? part : vector<int>()) {
        int p = find(start[i]), q = find(goal[i]);
        if (p == q) continue;
        pairs += size[p] * size[q];               //@ join
        boss[q] = p;                              //@ join
        size[p] += size[q];
      }
      for (int day = lo; day <= hi && day < m; day++) answer[day] = pairs;   //@ write
      return;
    }
    int mid = (lo + hi) / 2;
    vector<int> early, left, right;
    for (int i : part) if (i <= mid) early.push_back(i);
    findGroups(early);                            //@ middle
    for (int i : part) {
      bool inside = i <= mid && num[start[i]] == num[goal[i]];
      (inside ? left : right).push_back(i);       //@ split
    }
    halve(lo, mid, left);
    halve(mid + 1, hi, right);
  }
};

vector<int> pairsThereAndBack(int huts, const vector<vector<int>>& trails) {
  int m = trails.size();
  Halving work(huts, m);
  vector<int> all(m);
  for (int i = 0; i < m; i++) {
    work.start[i] = trails[i][0];
    work.goal[i] = trails[i][1];
    all[i] = i;
  }
  iota(work.boss.begin(), work.boss.end(), 0);
  work.halve(0, m, all);                          //@ begin
  return work.answer;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Ignores the direction', js: dayByDay('if (a !== b) join(a, b);') },
    { name: 'Looks only for a trail straight back', js: dayByDay('if (out[b].includes(a)) join(a, b);') },
    { name: 'Joins only the two ends of the new trail', js: dayByDay('if (ride(out, b).has(a)) join(a, b);') },
    { name: 'Counts a way in one direction', js: `
function pairsThereAndBack(huts, trails) {
  const out = Array.from({ length: huts }, () => []), answer = [];
  for (const [a, b] of trails) {
    out[a].push(b);
    const met = new Set();
    for (let x = 0; x < huts; x++) {
      const seen = new Set([x]);
      for (const y of seen) for (const z of out[y]) seen.add(z);
      for (const y of seen) if (y !== x) met.add(Math.min(x, y) * huts + Math.max(x, y));
    }
    answer.push(met.size);
  }
  return answer;
}
` },
    { name: 'Counts every pair twice', js: dayByDay('const there = ride(out, b), back = ride(into, a); if (there.has(a)) for (const y of back) if (there.has(y)) join(a, y);', '2 * pairs') },
    { name: 'Treats later days as if nothing was joined', js: `
function pairsThereAndBack(huts, trails) {
  const m = trails.length, boss = Array.from({ length: huts }, (_, x) => x), size = Array(huts).fill(1), answer = Array(m).fill(0);
  let pairs = 0;
  const find = (x) => { while (boss[x] !== x) x = boss[x]; return x; };
  const reach = (early, x) => { const seen = new Set([x]); for (const y of seen) for (const i of early) if (trails[i][0] === y) seen.add(trails[i][1]); return seen; };
  const halve = (lo, hi, part) => {
    if (part.length === 0 || lo === hi) {
      for (const i of lo < m ? part : []) {
        const p = find(trails[i][0]), q = find(trails[i][1]);
        if (p === q) continue;
        pairs += size[p] * size[q];
        boss[q] = p;
        size[p] += size[q];
      }
      for (let day = lo; day <= hi && day < m; day++) answer[day] = pairs;
      return;
    }
    const mid = (lo + hi) >> 1, early = part.filter((i) => i <= mid);
    const left = early.filter((i) => reach(early, trails[i][1]).has(trails[i][0]));
    halve(lo, mid, left);
    halve(mid + 1, hi, part.filter((i) => !left.includes(i)));
  };
  halve(0, m, trails.map((_, i) => i));
  return answer;
}
` },
  ],
  mistakes: [
    { title: 'Union-find on its own', text: 'For roads that can be used both ways, union-find answers this question at once. Here a trail from one group to another one is not enough, somebody has to come back as well. Union-find may only join what you know to lie on a round.', wrong: 'Ignores the direction', shows: { huts: 3, trails: [[0, 1], [1, 2], [1, 0]] } },
    { title: 'Joining two huts when a whole round closes', text: 'The new trail from a to b closes a round. Then not only a and b become a good pair, but every hut on any way from b to a joins in. There can be several such ways at the same time.', wrong: 'Joins only the two ends of the new trail', shows: { huts: 3, trails: [[0, 1], [1, 2], [2, 0]] } },
    { title: 'Going on with the old hut numbers', text: 'The second half works without the trails of the first half. That is right only if each group found there has become a single point. So look up the group of both ends again before every walk, and do the first half before the second one.', wrong: 'Treats later days as if nothing was joined', shows: { huts: 3, trails: [[0, 1], [1, 0], [1, 2], [2, 0]] } },
    { title: 'Clearing all marks on every level', text: 'The time is halved into 50,000 small parts in the end. If each of them clears a list with an entry for every hut, that is 50,000 times 50,000 again. Clear only the marks of huts that the trails of this part touch.' },
  ],
  questions: [
    { q: 'Why does the plain search for strong groups not do it?', a: 'It finds all groups of one day in a single walk, and that is as fast as it can be. But with 50,000 days it is 50,000 walks. Halving the time makes the walks of one level together no longer than one walk through all trails.' },
    { q: 'What if trails are closed again as well?', a: 'Then a pair can become good, bad and good again, and no trail has one single day any more. If trails are only closed, read the time backwards: from the end, each closing is an opening.' },
    { q: 'Does it work if the trails come in one by one?', a: 'Not this way, as the middle of the time has to be known. Searching the way back for each trail answers at once. There are faster methods that keep the huts sorted in the direction of the trails, but they are much longer.' },
    { q: 'Where else is the time halved like this?', a: 'Wherever something happens once and then stays, for many things at once. For example: after which delivery does each shop have enough? One guess at the middle sorts all shops into early and late.' },
  ],
  related: ['strongly-connected-groups', 'largest-group-after-each-link', 'since-when-are-two-people-connected', 'links-that-come-and-go', 'can-everybody-reach-everybody', 'fewest-arrows-until-all-are-connected'],
}

/** A line of huts, opened from its end, and then trails that skip ahead near its beginning. A ride is long, and none comes back. */
function longRides(r, n) {
  const huts = Math.max(3, n >> 1), line = upTo(Math.min(n - 1, huts - 1)).map((k) => [huts - 2 - k, huts - 1 - k])
  return { huts, trails: [...line, ...r.list(n - line.length, () => { const b = r.int(1, Math.max(1, huts >> 3)); return [r.int(0, b - 1), b] })] }
}
// Numbers that look like chance but are the same each time, for the input that measures the growth
function dice(seed) {
  let s = seed
  return { int: (a, b) => { s = (s * 48271 + 11) % 2147483647; return a + (s % (b - a + 1)) }, list: (k, make) => upTo(k).map(make) }
}
// One day after the other, with one line that joins too much or too little
function dayByDay(what, said = 'pairs') {
  return `
function pairsThereAndBack(huts, trails) {
  const out = Array.from({ length: huts }, () => []), into = Array.from({ length: huts }, () => []);
  const boss = Array.from({ length: huts }, (_, x) => x), size = Array(huts).fill(1), answer = [];
  let pairs = 0;
  const find = (x) => { while (boss[x] !== x) x = boss[x] = boss[boss[x]]; return x; };
  const ride = (ways, x) => { const seen = new Set([x]); for (const y of seen) for (const z of ways[y]) seen.add(z); return seen; };
  const join = (x, y) => {
    const p = find(x), q = find(y);
    if (p === q) return;
    pairs += size[p] * size[q];
    if (size[p] > size[q]) { boss[q] = p; size[p] += size[q]; } else { boss[p] = q; size[q] += size[p]; }
  };
  for (const [a, b] of trails) {
    out[a].push(b);
    into[b].push(a);
    ${what}
    answer.push(${said});
  }
  return answer;
}
`
}
