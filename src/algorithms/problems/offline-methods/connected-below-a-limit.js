const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (q) => 'ABCDEFGH'[q]
const minutes = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const FIRST = [[1, 2, 7], [0, 3, 2], [4, 5, 9], [0, 1, 4], [3, 4, 6], [2, 5, 5], [1, 4, 3]]
// The first cave: two rows of three chambers
const spotsOf = (n, passages) => (n === 6 && JSON.stringify(passages) === JSON.stringify(FIRST) ? [[0, 0], [1, 0], [2, 0], [0, 0.8], [1, 0.8], [2, 0.8]] : undefined)
const ends = (list) => list.map(([a, b]) => [a, b])
// Everything that can be reached from one chamber through passages shorter than the torch
function reach(start, passages, torch) {
  const seen = [start]
  for (const x of seen) for (const [a, b, long] of passages) {
    if (long >= torch) continue
    if (a === x && !seen.includes(b)) seen.push(b)
    if (b === x && !seen.includes(a)) seen.push(a)
  }
  return seen
}
const cave = (n, passages, torch, tone = {}, now = []) => {
  const wide = passages.filter((p) => p[2] >= torch), open = passages.filter((p) => p[2] < torch)
  return { nodes: range(0, n), edges: passages, pos: spotsOf(n, passages), tone, paths: { gone: ends(wide), good: ends(open), now: ends(now) } }
}
// The visitors as a table, one column each, in the order asked. `turns` says when a visitor is served
function table(visitors, answer, tone = {}, turns) {
  const rows = [visitors.map(([a, b]) => `${a}-${b}`), visitors.map((v) => v[2]), ...(turns ? [turns] : []), answer.map((x) => (x === null ? null : x ? 'yes' : 'no'))]
  return { rows, top: visitors.map((_, q) => name(q)), left: ['way', 'torch', ...(turns ? ['turn'] : []), 'answer'], tone: { now: (tone.now ?? []).flatMap((q) => rows.map((_, r) => [r, q])), good: (tone.good ?? []).filter((q) => answer[q]).map((q) => [rows.length - 1, q]), bad: (tone.good ?? []).filter((q) => answer[q] === false).map((q) => [rows.length - 1, q]) } }
}

export default {
  rank: 624,
  title: 'Connected below a limit',
  known: ['union-find', 'offline queries'],
  also: ['checking existence of edge length limited paths', 'threshold connectivity queries', 'kruskal with queries'],
  level: 'medium',
  tags: ['offline queries', 'union-find', 'sorting', 'graph', 'spanning tree'],
  topics: ['dsu', 'sorting', 'mst'],
  about: 'For many pairs of points, each with a limit of its own: is there a way between the two that uses only links shorter than the limit?',

  task: [
    'A cave has `n` chambers, numbered from 0 to `n - 1`. The chambers are lit, but the passages between them are dark. `[a, b, minutes]` is a passage between the chambers `a` and `b` that takes so many minutes to walk, in either direction.',
    'Each visitor has torches of one kind and lights a new one in every chamber. `[start, goal, torch]` is a visitor who wants to get from `start` to `goal`, with torches that burn `torch` minutes. A passage can be used only if it takes **less** time than that. If both are equal, the torch goes out at the very end, and nobody wants that.',
    'Return for each visitor whether there is a way, in the order of the list `visitors`. Who is already at the goal needs no passage.',
  ],
  call: {
    name: 'canGetThere',
    takes: {
      n: { type: 'int', label: 'Chambers', min: 1, max: 8000, most: 7 },
      passages: { type: 'int[][]', label: 'Passages: [a, b, minutes]', min: 0, max: 1000000, least: 0, upTo: 16000, most: 9 },
      visitors: { type: 'int[][]', label: 'Visitors: [start, goal, torch]', min: 0, max: 1000000, least: 1, upTo: 8000, most: 5 },
    },
    gives: 'bool[]',
    valid({ n, passages, visitors }) {
      for (const [list, one] of [[passages, 'Passages'], [visitors, 'Visitors']]) for (const x of list) {
        if (x.length !== 3) return `${one}: each one needs three numbers, such as [0, 2, 5].`
        if (x[0] >= n || x[1] >= n) return `${one}: there is no chamber ${Math.max(x[0], x[1])}. The last one is ${n - 1}.`
        if (x[2] < 1) return `${one}: the time has to be at least 1 minute.`
      }
      if (passages.some(([a, b]) => a === b)) return 'Passages: each one has to join two different chambers.'
    },
  },
  examples: [
    { in: { n: 6, passages: FIRST, visitors: [[0, 5, 8], [3, 4, 4], [3, 4, 5], [2, 0, 7]] }, out: [true, false, true, false], why: 'The third visitor cannot take the passage of 6 minutes from 3 to 4, but the detour over 0 and 1 has only 2, 4 and 3. For the second one the 4 minutes between 0 and 1 are too long.' },
    { in: { n: 3, passages: [[0, 1, 10], [0, 1, 3]], visitors: [[1, 0, 4], [1, 2, 50], [2, 2, 1]] }, out: [true, false, true], why: 'Of two passages between the same chambers one is short enough. To chamber 2 there is none at all, but the last visitor is there already.' },
  ],
  limits: [
    { is: '1 to 8,000 chambers, 0 to 16,000 passages', so: 'One search through the whole cave looks at each passage from both ends.' },
    { is: '1 to 8,000 visitors', so: 'A search for each of them can add up to more than 300 million steps.' },
    { is: 'Passages and torches of 1 to 1,000,000 minutes', so: 'Too many different limits to prepare the cave for each one.' },
    { is: 'Several passages between the same two chambers are possible', met: ({ passages }) => new Set(passages.map(([a, b]) => `${Math.min(a, b)} ${Math.max(a, b)}`)).size < passages.length },
  ],
  hints: [
    'Two visitors come with torches of 5 and of 8 minutes. What can you say about the passages the one can use and those the other can use?',
    'Think of a cave in which all passages are closed. You serve the visitors in an order in which passages are only opened and never closed again. Which order is that?',
    'While passages are only opened, the groups of chambers that hang together can only grow and join. There is a structure for exactly that, and it answers “same group?” in a few steps.',
  ],
  asks: {
    views: { cave: { type: 'graph', label: 'chambers, and how long each passage takes' }, visitors: { type: 'grid', label: 'visitors, in the order of the list' } },
    *steps({ n, passages, visitors }) {
      const out = [true, false, true, false]
      const draw = (say, q, tone, known, torch = q === null ? 0 : visitors[q][2]) => ({ say, vars: {}, cave: torch ? cave(n, passages, torch, tone) : { nodes: range(0, n), edges: passages, pos: spotsOf(n, passages) }, visitors: table(visitors, out.map((x, i) => (known.includes(i) ? x : null)), q === null ? { good: known } : { now: [q], good: known.includes(q) ? [q] : [] }) })
      yield draw('Six lit chambers and seven dark passages, with the minutes each one takes. Four visitors, A to D, want to get from one chamber to another.', null, {}, [])
      yield draw('C wants to go from 3 to 4 and has torches that burn 5 minutes. All passages of 5 minutes or more are out of the question.', 2, { now: [3, 4] }, [])
      yield draw('The passage from 3 to 4 takes 6 minutes. But there is a detour over 0 and 1, with 2, 4 and 3 minutes. So the answer is yes.', 2, { good: [3, 0, 1, 4] }, [2])
      yield draw('That the detour takes 9 minutes in all does not count. In each chamber C lights a new torch.', 2, { good: [3, 0, 1, 4] }, [2])
      yield draw('B wants the same with torches of 4 minutes. The passage from 0 to 1 takes 4 as well, so the torch goes out at its end. No way.', 1, { now: [3], bad: [4] }, [1, 2])
      yield draw('Asked for is true or false for each visitor, in the order of the list.', null, {}, [0, 1, 2, 3])
    },
  },
  cases: [
    { name: 'One chamber', in: { n: 1, passages: [], visitors: [[0, 0, 1]] } },
    { name: 'No passages', in: { n: 3, passages: [], visitors: [[0, 2, 1000000], [1, 1, 5]] } },
    { name: 'One passage, three torches', in: { n: 2, passages: [[0, 1, 5]], visitors: [[0, 1, 5], [1, 0, 6], [0, 1, 4]] } },
    { name: 'A chain that opens link by link', in: { n: 5, passages: [[3, 4, 8], [0, 1, 2], [2, 3, 6], [1, 2, 4]], visitors: [[0, 4, 9], [0, 4, 8], [0, 3, 7], [0, 2, 5], [0, 2, 4]] } },
    { name: 'The strongest torch first', in: { n: 4, passages: [[0, 1, 1], [1, 2, 3], [2, 3, 5]], visitors: [[0, 3, 6], [0, 3, 5], [0, 2, 3], [0, 1, 2]] } },
    { name: 'Two short passages in a row', in: { n: 3, passages: [[0, 1, 1], [1, 2, 1]], visitors: [[0, 2, 3], [0, 2, 2], [2, 0, 1]] } },
    { name: 'All passages equally long', in: { n: 4, passages: [[0, 1, 7], [1, 2, 7], [2, 0, 7]], visitors: [[0, 2, 7], [0, 2, 8], [0, 3, 8]] } },
    { name: 'Several passages between two chambers', in: { n: 3, passages: [[0, 1, 9], [1, 0, 2], [1, 2, 4], [2, 1, 4]], visitors: [[0, 2, 5], [0, 1, 3], [0, 2, 4]] } },
    { name: 'A ring and a long way round', in: { n: 6, passages: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1], [5, 0, 9]], visitors: [[0, 5, 2], [5, 0, 1], [0, 5, 10]] } },
    { name: 'The longest time', in: { n: 3, passages: [[0, 1, 1000000], [1, 2, 999999]], visitors: [[0, 2, 1000000], [1, 2, 1000000]] } },
  ],
  large: [1000, 8000],
  random(r, size) {
    const n = size ?? r.int(2, 7), top = size === undefined ? 9 : 1000000, passages = [], pairs = new Map()
    const count = size === undefined ? r.int(1, 9) : 2 * size
    for (let i = 0; i < count; i++) {
      const a = r.int(0, n - 1), b = (a + r.int(1, n - 1)) % n, key = `${Math.min(a, b)} ${Math.max(a, b)}`
      if ((pairs.get(key) ?? 0) >= 2) continue
      pairs.set(key, (pairs.get(key) ?? 0) + 1)
      passages.push([a, b, r.int(1, top)])
    }
    while (size && passages.length < count) passages.push([0, r.int(1, n - 1), r.int(1, top)])
    return { n, passages, visitors: r.list(size ?? r.int(1, 5), () => [r.int(0, n - 1), r.int(0, n - 1), r.int(1, size === undefined ? 10 : r.pick([500000, 1000000]))]) }
  },
  // One large net and a chamber nobody gets to: every search walks through all of it in vain
  worst(n) {
    const passages = range(0, 2 * n).map((i) => { const a = i % (n - 1), b = i < n ? (a + 1) % (n - 1) : (a * 17 + 5) % (n - 1); return [a, a === b ? (b + 2) % (n - 1) : b, 1 + ((i * 7919) % 5000)] })
    return { n, passages, visitors: range(0, n).map((q) => [q % (n - 1), n - 1, 6000 + ((q * 101) % 997)]) }
  },

  approaches: [
    {
      id: 'search-for-each-visitor',
      name: 'Search the cave for each visitor',
      time: 'O(q · (n + m))', space: 'O(n + m)',
      cost: 'n chambers, m passages, q visitors. A search looks at each chamber once and at each passage from both ends, and every visitor starts a new one.',
      idea: [
        'Write down for every chamber which passages begin there. For a visitor start in the first chamber and go through all passages that are shorter than the torch burns, from there again through all of those, and so on.',
        'No chamber is visited twice. If the goal turns up, there is a way. If nothing new is left, there is none.',
      ],
      right: 'The search follows exactly the passages this visitor may use, and it follows all of them. So it comes to every chamber that can be reached and to no other. The goal is either among them or out of reach.',
      use: 'For a few visitors, or when passages fall in or get cleared from one visitor to the next.',
      views: { cave: { type: 'graph', label: 'chambers, and the minutes of each passage' }, visitors: { type: 'grid', label: 'visitors, in the order of the list' } },
      *steps({ n, passages, visitors }) {
        const answer = visitors.map(() => null)
        const draw = (at, say, torch, tone, look, vars = {}) => ({ at, say, vars, cave: torch ? cave(n, passages, torch, tone) : { nodes: range(0, n), edges: passages, pos: spotsOf(n, passages) }, visitors: table(visitors, answer, look) })
        yield draw('near', 'Looked for: a way through short passages only. Note the passages at each chamber, then take one visitor after the other.', 0)
        for (const [q, [start, goal, torch]] of visitors.entries()) {
          const seen = reach(start, passages, torch), found = seen.includes(goal), usable = passages.filter((p) => p[2] < torch).length
          answer[q] = found
          yield draw(['walk', 'save'], `${name(q)}, ${start} to ${goal}, torch ${torch}: ${usable === 1 ? 'one passage is' : `${usable} passages are`} short enough. From ${start} they lead ${seen.length === 1 ? 'nowhere' : `to ${words(seen.slice(1).sort((a, b) => a - b))}`}. ${start === goal ? 'But the visitor is there already.' : found ? `So ${goal} can be reached.` : `${goal} is not among them.`}`, torch, { pair: seen.filter((x) => x !== start && x !== goal), now: [start], [found ? 'good' : 'bad']: [goal] }, { now: [q], good: [q] }, { start, goal, torch })
        }
        yield draw('end', `${visitors.length === 1 ? 'One search' : `${visitors.length} searches`} through the same cave. None of them used what another one had found out.`, 0, {}, { good: range(0, visitors.length) })
        return answer
      },
      code: {
        python: `
def can_get_there(n, passages, visitors):
    near = [[] for _ in range(n)]
    for a, b, minutes in passages:
        near[a].append((b, minutes))             #@ near
        near[b].append((a, minutes))             #@ near
    answer = []
    for start, goal, torch in visitors:
        seen, waiting = [False] * n, [start]
        seen[start] = True
        while waiting:                           #@ walk
            for other, minutes in near[waiting.pop()]:
                if minutes < torch and not seen[other]:   #@ walk
                    seen[other] = True
                    waiting.append(other)
        answer.append(seen[goal])                #@ save
    return answer                                #@ end
`,
        js: `
function canGetThere(n, passages, visitors) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of passages) {
    near[a].push([b, minutes]);                  //@ near
    near[b].push([a, minutes]);                  //@ near
  }
  return visitors.map(([start, goal, torch]) => {   //@ end
    const seen = Array(n).fill(false), waiting = [start];
    seen[start] = true;
    while (waiting.length) {                     //@ walk
      for (const [other, minutes] of near[waiting.pop()]) {
        if (minutes < torch && !seen[other]) {   //@ walk
          seen[other] = true;
          waiting.push(other);
        }
      }
    }
    return seen[goal];                           //@ save
  });
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] canGetThere(int n, int[][] passages, int[][] visitors) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] p : passages) {
      near.get(p[0]).add(new int[] {p[1], p[2]});   //@ near
      near.get(p[1]).add(new int[] {p[0], p[2]});   //@ near
    }
    boolean[] answer = new boolean[visitors.length];
    for (int q = 0; q < visitors.length; q++) {
      boolean[] seen = new boolean[n];
      Deque<Integer> waiting = new ArrayDeque<>();
      waiting.push(visitors[q][0]);
      seen[visitors[q][0]] = true;
      while (!waiting.isEmpty()) {               //@ walk
        for (int[] p : near.get(waiting.pop())) {
          if (p[1] < visitors[q][2] && !seen[p[0]]) {   //@ walk
            seen[p[0]] = true;
            waiting.push(p[0]);
          }
        }
      }
      answer[q] = seen[visitors[q][1]];          //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<bool> canGetThere(int n, const vector<vector<int>>& passages,
                         const vector<vector<int>>& visitors) {
  vector<vector<pair<int, int>>> near(n);
  for (const vector<int>& p : passages) {
    near[p[0]].push_back({p[1], p[2]});          //@ near
    near[p[1]].push_back({p[0], p[2]});          //@ near
  }
  vector<bool> answer;
  for (const vector<int>& v : visitors) {
    vector<bool> seen(n);
    vector<int> waiting = {v[0]};
    seen[v[0]] = true;
    while (!waiting.empty()) {                   //@ walk
      int chamber = waiting.back();
      waiting.pop_back();
      for (auto [other, minutes] : near[chamber]) {
        if (minutes < v[2] && !seen[other]) {    //@ walk
          seen[other] = true;
          waiting.push_back(other);
        }
      }
    }
    answer.push_back(seen[v[1]]);                //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'weakest-torch-first',
      name: 'Serve the weakest torch first',
      time: 'O(n + m log m + q log q)', space: 'O(n + m + q)',
      cost: 'Passages and visitors are sorted once. Then each passage is opened once and each visitor is served once, with a few steps in the union-find for either.',
      idea: [
        'Whatever a weak torch can do, a stronger one can do as well, and a few passages more. So let the visitor with the weakest torch go first, whatever place he has in the list. Then **the limit only grows, passages are only opened, and none is ever closed again**.',
        'For this there is a union-find. Every chamber points at another one of its group, up to one that speaks for all. Opening a passage joins two groups with one new arrow. Before each visitor open all passages that are shorter than the torch burns. Then there is a way exactly if start and goal have the same speaker.',
      ],
      right: 'When a visitor is served, precisely the passages below this limit are open: the shorter ones for earlier visitors, the rest now, and the next in the sorted list is too long. Two chambers are in one group exactly if open passages connect them, so the comparison gives the right answer. It is written to the place of this visitor in the list.',
      use: 'Whenever questions differ only in a limit and all of them are known. Sort by the limit and let a structure grow that can take things in but cannot give them back.',
      views: { cave: { type: 'graph', label: 'passages, the closed ones are faint' }, groups: { type: 'row', label: 'who speaks for each chamber' }, visitors: { type: 'grid', label: 'visitors as asked, and whose turn it is' } },
      *steps({ n, passages, visitors }) {
        const sorted = [...passages].sort((a, b) => a[2] - b[2]), order = range(0, visitors.length).sort((a, b) => visitors[a][2] - visitors[b][2]), turns = []
        order.forEach((q, i) => { turns[q] = i + 1 })
        const speaker = range(0, n), answer = visitors.map(() => null)
        const find = (x) => { while (speaker[x] !== x) { speaker[x] = speaker[speaker[x]]; x = speaker[x] } return x }
        let next = 0
        const draw = (at, say, more = {}) => ({ at, say, vars: more.vars ?? {}, cave: { nodes: range(0, n), edges: passages, pos: spotsOf(n, passages), tone: more.tone ?? {}, paths: { gone: ends(sorted.slice(next)), good: ends(sorted.slice(0, next)), now: ends(more.now ?? []) } }, groups: { cells: range(0, n).map(find), tone: more.groups ?? more.tone ?? {} }, visitors: table(visitors, answer, more.look, turns) })
        yield draw('sort', `Looked for: a way through short passages only. All passages are closed at first. The visitors are served by their torches, the weakest first: ${words(order.map(name))}.`)
        yield draw(['alone', 'sort'], `While no passage is open, each chamber is a group of its own and speaks for itself. Two chambers hang together when they have the same speaker.`, { groups: { pair: range(0, n) } })
        for (const q of order) {
          const [start, goal, torch] = visitors[q]
          let opened = 0
          const together = (y) => range(0, n).filter((c) => find(c) === y)
          while (next < sorted.length && sorted[next][2] < torch) {
            const passage = sorted[next++], [a, b, long] = passage, x = find(a), y = find(b)
            speaker[x] = y
            opened++
            const group = together(y)
            yield draw('open', `${opened === 1 ? `${name(q)} has torches of ${minutes(torch)}. ` : ''}The passage ${a} to ${b} takes ${long}, so open it. ${x === y ? 'Both chambers are in one group already, nothing is joined.' : `Now ${words(group)} hang together, and ${y} speaks for them.`}`, { vars: { torch }, now: [passage], tone: { now: [a, b] }, groups: { pair: x === y ? [] : group, now: x === y ? [a, b] : [] }, look: { now: [q] } })
          }
          const same = find(start) === find(goal), wait = sorted[next]
          answer[q] = same
          yield draw('ask', `${opened ? '' : `${name(q)}, torch ${torch}: no further passage opens. `}${wait ? `The next passage takes ${wait[2]}, ${wait[2] === torch ? 'as long as the torch burns' : 'too long'}. ` : ''}${start === goal ? `${name(q)} is at the goal already: yes.` : same ? `${find(start)} speaks for both ${start} and ${goal}: ${name(q)} gets there.` : `${start} and ${goal} have different speakers: no way for ${name(q)}.`}`, { vars: { torch }, tone: { [same ? 'good' : 'bad']: [start, goal] }, look: { now: [q], good: [q] } })
        }
        yield draw('end', `${next === 1 ? 'One passage was' : `${next} passages were`} opened, none twice, and none had to be closed. The answers stand in the order of the list.`, { look: { good: range(0, visitors.length) } })
        return answer
      },
      code: {
        python: `
def can_get_there(n, passages, visitors):
    speaker = list(range(n))                     #@ alone

    def find(x):
        while speaker[x] != x:
            speaker[x] = speaker[speaker[x]]
            x = speaker[x]
        return x

    by_time = sorted(passages, key=lambda p: p[2])   #@ sort
    order = sorted(range(len(visitors)), key=lambda q: visitors[q][2])   #@ sort
    answer = [False] * len(visitors)
    i = 0
    for q in order:
        start, goal, torch = visitors[q]
        while i < len(by_time) and by_time[i][2] < torch:
            a, b, _ = by_time[i]
            speaker[find(a)] = find(b)           #@ open
            i += 1
        answer[q] = find(start) == find(goal)    #@ ask
    return answer                                #@ end
`,
        js: `
function canGetThere(n, passages, visitors) {
  const speaker = Array.from({ length: n }, (_, i) => i);   //@ alone
  function find(x) {
    while (speaker[x] !== x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  }

  const sorted = [...passages].sort((a, b) => a[2] - b[2]);   //@ sort
  const order = visitors.map((_, q) => q);
  order.sort((a, b) => visitors[a][2] - visitors[b][2]);   //@ sort
  const answer = Array(visitors.length).fill(false);
  let next = 0;
  for (const q of order) {
    const [start, goal, torch] = visitors[q];
    while (next < sorted.length && sorted[next][2] < torch) {
      const [a, b] = sorted[next++];
      speaker[find(a)] = find(b);                //@ open
    }
    answer[q] = find(start) === find(goal);      //@ ask
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] speaker;

  static boolean[] canGetThere(int n, int[][] passages, int[][] visitors) {
    speaker = new int[n];                                         //@ alone
    for (int i = 0; i < n; i++) speaker[i] = i;                   //@ alone
    int[][] sorted = passages.clone();
    Arrays.sort(sorted, Comparator.comparingInt(p -> p[2]));   //@ sort
    Integer[] order = new Integer[visitors.length];
    for (int q = 0; q < order.length; q++) order[q] = q;
    Arrays.sort(order, Comparator.comparingInt(q -> visitors[q][2]));   //@ sort
    boolean[] answer = new boolean[visitors.length];
    int next = 0;
    for (int q : order) {
      int torch = visitors[q][2];
      while (next < sorted.length && sorted[next][2] < torch) {
        speaker[find(sorted[next][0])] = find(sorted[next][1]);   //@ open
        next++;
      }
      answer[q] = find(visitors[q][0]) == find(visitors[q][1]);   //@ ask
    }
    return answer;                               //@ end
  }

  static int find(int x) {
    while (speaker[x] != x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<bool> canGetThere(int n, vector<vector<int>> passages,
                         const vector<vector<int>>& visitors) {
  vector<int> speaker(n), order(visitors.size());
  iota(speaker.begin(), speaker.end(), 0);       //@ alone
  iota(order.begin(), order.end(), 0);
  auto find = [&](int x) {
    while (speaker[x] != x) {
      speaker[x] = speaker[speaker[x]];
      x = speaker[x];
    }
    return x;
  };

  auto shorter = [](const vector<int>& a, const vector<int>& b) { return a[2] < b[2]; };
  sort(passages.begin(), passages.end(), shorter);   //@ sort
  sort(order.begin(), order.end(), [&](int a, int b) {
    return shorter(visitors[a], visitors[b]);    //@ sort
  });
  vector<bool> answer(visitors.size());
  size_t next = 0;
  for (int q : order) {
    int torch = visitors[q][2];
    while (next < passages.size() && passages[next][2] < torch) {
      speaker[find(passages[next][0])] = find(passages[next][1]);   //@ open
      next++;
    }
    answer[q] = find(visitors[q][0]) == find(visitors[q][1]);   //@ ask
  }
  return answer;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets one torch last for the whole way',
      js: `
function canGetThere(n, passages, visitors) {
  return visitors.map(([start, goal, torch]) => {
    const time = Array(n).fill(Infinity);
    time[start] = 0;
    for (let again = true; again;) {
      again = false;
      for (const [a, b, long] of passages) for (const [x, y] of [[a, b], [b, a]]) if (time[x] + long < time[y]) { time[y] = time[x] + long; again = true; }
    }
    return time[goal] < torch;
  });
}
`,
    },
    {
      name: 'Serves the visitors as they stand in the list and closes nothing again',
      js: `
function canGetThere(n, passages, visitors) {
  const speaker = Array.from({ length: n }, (_, i) => i), find = (x) => (speaker[x] === x ? x : (speaker[x] = find(speaker[x])));
  return visitors.map(([start, goal, torch]) => {
    for (const [a, b, long] of passages) if (long < torch) speaker[find(a)] = find(b);
    return find(start) === find(goal);
  });
}
`,
    },
    {
      name: 'Takes passages that last exactly as long as the torch',
      js: `
function canGetThere(n, passages, visitors) {
  return visitors.map(([start, goal, torch]) => {
    const seen = new Set([start]);
    for (const x of seen) for (const [a, b, long] of passages) if (long <= torch) { if (a === x) seen.add(b); if (b === x) seen.add(a); }
    return seen.has(goal);
  });
}
`,
    },
    {
      name: 'Looks only at passages that lead straight to the goal',
      js: `
function canGetThere(n, passages, visitors) {
  return visitors.map(([start, goal, torch]) => start === goal || passages.some(([a, b, long]) => long < torch && ((a === start && b === goal) || (a === goal && b === start))));
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up the minutes of a way', text: 'The limit holds for each passage on its own, not for their sum. A way with ten passages of 3 minutes is fine for a torch of 4. So this is no question for a shortest path.', wrong: 'Lets one torch last for the whole way', shows: { n: 3, passages: [[0, 1, 3], [1, 2, 3]], visitors: [[0, 2, 4]] } },
    { title: 'Keeping the order of the list', text: 'A union-find can join groups, but it cannot take them apart. If a strong torch comes before a weak one, passages are open that the weak one must not use. Sort by the torch first.', wrong: 'Serves the visitors as they stand in the list and closes nothing again', shows: { n: 2, passages: [[0, 1, 5]], visitors: [[0, 1, 9], [0, 1, 2]] } },
    { title: 'Opening a passage at the limit itself', text: 'Shorter than the torch means `<`. A passage of 5 minutes is dark at the end for a torch of 5. With `<=` in the loop it would open one visitor too early.', wrong: 'Takes passages that last exactly as long as the torch', shows: { n: 2, passages: [[0, 1, 5]], visitors: [[0, 1, 5]] } },
    { title: 'Forgetting the detours', text: 'That the straight passage is too long says nothing yet. A way over other chambers can have shorter ones only.', wrong: 'Looks only at passages that lead straight to the goal', shows: { n: 3, passages: [[0, 1, 3], [1, 2, 3], [0, 2, 9]], visitors: [[0, 2, 4]] } },
    { title: 'Joining the chambers instead of their speakers', text: 'A new arrow has to go from one speaker to the other: `speaker[find(a)] = find(b)`. Writing `speaker[a] = b` tears `a` out of its old group, and the rest of that group stays behind.' },
  ],
  questions: [
    { q: 'Why does the order of the visitors matter so much?', a: 'Because opening is cheap and closing is not. A union-find forgets by which passage two groups were joined, so it cannot undo a join. Sorted by the torch, nothing ever has to be undone.' },
    { q: 'How can I answer visitors one at a time?', a: 'Open all passages once, shortest first, always hang the smaller group below the larger one and write the minutes on the new arrow. Do not shorten any ways. Then follow the arrows up from start and goal as long as they are below the limit, and compare where you end.' },
    { q: 'What if the question is for the smallest torch that is enough?', a: 'One that burns a minute longer than the largest single passage on the best way. Join the passages from short to long: the one that first brings start and goal into one group is that passage. For many pairs, note the minutes at each join as above.' },
    { q: 'Do I need all the passages?', a: 'No. A passage that joins nothing when its turn comes never matters, for no visitor. The others form a spanning tree, at most `n - 1` of them, and all answers can be read from this tree.' },
    { q: 'What if passages must be longer than a limit?', a: 'Turn everything around: sort passages and visitors from large to small. Then the limit falls from visitor to visitor, and again passages only come in.' },
  ],
  related: ['when-is-everybody-connected', 'widest-way', 'largest-line-between-two-nodes'],
}
