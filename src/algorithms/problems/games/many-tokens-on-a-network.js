const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const outOf = (ponds, streams) => { const out = upTo(ponds).map(() => []); for (const [a, b] of streams) out[a].push(b); return out }
// Every pond stands behind those that lead into it. Shorter than the list of ponds if water runs in a circle
const inOrder = (out) => { const into = out.map(() => 0); out.flat().forEach((b) => into[b]++); const order = upTo(out.length).filter((p) => !into[p]); for (const p of order) for (const to of out[p]) if (--into[to] === 0) order.push(to); return order }
// The first sample as a park: the water comes in above and leaves below
const PARK = [[0, 1.1], [1, 0], [0, 2.2], [1, 3.3], [2.1, 2.2], [3.2, 0.2], [2.1, 3.9]]
const park = (ponds, streams, more = {}) => ({ nodes: upTo(ponds).map(String), edges: streams, ...(String(streams) === '1,2,1,4,2,3,3,6,3,4,4,6,5,4,0,2' ? { pos: PARK } : {}), ...more })
const VIEW = { type: 'graph', label: 'ponds and streams', directed: true }
const boatsAt = (boats) => { const on = {}; boats.forEach((p, i) => { on[p] = on[p] ? `${on[p].replace('boat ', 'boats ')}, ${i}` : `boat ${i}` }); return on }

export default {
  rank: 23032,
  title: 'Many tokens on a network',
  known: ['Sprague-Grundy theorem'],
  also: ['many boats on a network of ponds', 'tokens on a directed acyclic graph', 'sum of games on a DAG', 'Grundy numbers on a graph', 'first winning move with several tokens'],
  level: 'hard',
  sections: ['graph-search'],
  parts: { games: 'several-games-at-once', 'graph-search': 'topological-order' },
  tags: ['game theory', 'graph', 'topological order', 'hash map'],
  topics: ['graph-traversal', 'graphs'],
  about: 'Paper boats lie on ponds that are joined by streams. In each turn one boat is pushed on, and whoever is stuck loses. Find the first push that wins.',

  task: [
    'In a park there are `ponds` ponds with the numbers from 0. Each entry `[a, b]` in `streams` is a stream that flows from pond a to pond b. No way along the streams ever leads back to the same pond.',
    'Some paper boats are in the water: boat `i`, counted from 0, lies on pond `boats[i]`. Several boats may lie on one pond. You and a friend take turns. In a turn a player chooses **one** boat and pushes it through one stream to the next pond. Whoever finds no boat that can go on loses.',
    'You begin, and both play as well as they can. Return your first push as `[boat, pond]`, the number of the boat and the pond it goes to. If several pushes win, take the boat with the smallest number, and for it the pond with the smallest number. If no push wins, return an empty list.',
  ],
  call: {
    name: 'firstPush',
    takes: {
      ponds: { type: 'int', label: 'Ponds', min: 1, max: 100000, most: 8 },
      streams: { type: 'int[][]', label: 'Streams (from, to)', min: 0, max: 99999, least: 0, upTo: 100000, most: 12 },
      boats: { type: 'int[]', label: 'Pond of each boat', min: 0, max: 99999, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ ponds, streams, boats }) {
      if (streams.some((s) => s.length !== 2 || s[0] >= ponds || s[1] >= ponds)) return 'Each stream needs two ponds from 0 to ponds - 1.'
      if (boats.some((p) => p >= ponds)) return 'Each boat lies on a pond from 0 to ponds - 1.'
      if (inOrder(outOf(ponds, streams)).length < ponds) return 'These streams lead round in a circle. Water does not do that.'
    },
  },
  examples: [
    { in: { ponds: 7, streams: [[1, 2], [1, 4], [2, 3], [3, 6], [3, 4], [4, 6], [5, 4], [0, 2]], boats: [4, 1, 5] }, out: [1, 4], why: 'Then two boats lie on pond 4, and you can copy each push of one with the other. The third one goes from 5 to 4 and then to 6, which are two more pushes.' },
    { in: { ponds: 4, streams: [[0, 1], [0, 2], [2, 3]], boats: [0, 0] }, out: [], why: 'Both boats lie on the same pond. Your friend copies with one boat whatever you do with the other.' },
    { in: { ponds: 5, streams: [[4, 0], [4, 3], [3, 2], [3, 1], [2, 1]], boats: [2, 3] }, out: [1, 2], why: 'Boat 1 goes to pond 2, where boat 0 lies already. Each of them has exactly one push left. Going to pond 1 would leave your friend a single push.' },
  ],
  limits: [
    { is: '1 to 100,000 ponds, 0 to 100,000 streams', so: 'Each stream may be looked at a few times. The longest way can lead through all ponds, too deep for a function that calls itself.' },
    { is: '1 to 100,000 boats', so: 'Nobody can try the positions of all boats together. And if all of them lie on one pond, its streams must not be looked through again for every boat.' },
  ],
  hints: [
    'With one boat it is enough to know of each pond whether it is won or lost. Take two boats on ponds from which each boat alone would win. Can you say who wins with both? Two boats on the same pond show that it depends on more.',
    'Give each pond a number: the smallest one from 0 upwards that none of the ponds behind its streams has. A pond without a stream gets 0. Then a boat on a pond with the number 5 can go on to 0, 1, 2, 3 and 4, just like a pile of five stones.',
    'Join the numbers of all boats with XOR. After your push the result has to be 0. Which number does a boat need to go to for that? Mind that a stream may also lead to a pond with a larger number.',
  ],
  asks: {
    views: { park: VIEW },
    *steps({ ponds, streams, boats }) {
      const draw = (at, tone = {}, paths = {}) => park(ponds, streams, { notes: boatsAt(at), tone, paths })
      yield { say: 'Seven ponds, and each arrow is a stream. Three paper boats lie on the ponds 4, 1 and 5.', park: draw(boats) }
      yield { say: 'In a turn you push one boat through one stream. Boat 1 may go to pond 2 or to pond 4.', park: draw(boats, { now: [1] }, { now: [[1, 2], [1, 4]] }) }
      yield { say: 'You push it to 4. Two boats on one pond are allowed.', park: draw([4, 4, 5], { now: [4] }, { now: [[1, 4]] }) }
      yield { say: 'Your friend pushes boat 2 to pond 4 as well. Now each boat has one push left.', park: draw([4, 4, 4], { now: [4] }, { pair: [[5, 4]] }) }
      yield { say: 'You, your friend, you: after three pushes all boats lie on pond 6, and nothing flows on from there.', park: draw([6, 6, 6], { bad: [6] }, { now: [[4, 6]] }) }
      yield { say: 'Your friend cannot move and loses. Boat 1 to pond 4 is the push to return: [1, 4].', park: draw([4, 4, 5], { good: [4] }, { good: [[1, 4]] }) }
    },
  },
  hidden: [
    { name: 'One boat, no stream', in: { ponds: 1, streams: [], boats: [0] }, breaks: 'Taking for granted that there is a push. The boat cannot move, so you have lost at once.' },
    { name: 'Three boats, each of them won', in: { ponds: 4, streams: [[3, 2], [3, 1], [2, 1], [2, 0]], boats: [2, 3, 2] }, breaks: 'Counting how many boats win alone. Three do, but the two on pond 2 cancel out, and only boat 1 on pond 3 decides.', catches: ['Asks each boat only whether it is won'] },
    { name: 'Two pushes that cancel out', in: { ponds: 5, streams: [[4, 3], [3, 2], [1, 0]], boats: [1, 4] }, breaks: 'Counting the pushes that are left. Boat 1 has two of them and is still worth 0, so boat 0 only has to take its single stream.', catches: ['Takes the longest way as the number'] },
    { name: 'From nothing to something', in: { ponds: 5, streams: [[4, 3], [3, 2], [1, 0]], boats: [4, 2, 1] }, breaks: 'Leaving out boats that are worth 0. Boat 0 is one, and it can go to a pond worth 1, as much as boat 2 has.', catches: ['Pushes only to a smaller number'] },
    { name: 'Join the other boat', in: { ponds: 4, streams: [[0, 1], [1, 2], [1, 3], [3, 2]], boats: [0, 1] }, breaks: 'Sending a boat to a pond where it is stuck. Boat 1 can do that, but boat 0 is still there then. Both boats have to lie on pond 1.', catches: ['Pushes only to a smaller number', 'Pushes the first boat that can reach a lost pond'] },
    { name: 'Three boats in one place', in: { ponds: 3, streams: [[2, 1], [2, 0]], boats: [2, 1, 2, 2] }, breaks: 'Adding the numbers of the boats. 1 + 1 + 1 is 3, and no single push takes 3 away. Two of these boats cancel out.', catches: ['Adds up the numbers', 'Takes the first stream that fits'] },
    { name: 'A way up', in: { ponds: 6, streams: [[5, 4], [5, 3], [4, 2], [4, 1], [2, 1], [3, 1], [0, 1], [5, 0]], boats: [5, 2, 4, 3] }, breaks: 'Looking only for ponds with a smaller number. A boat on a pond with 0 can go on to a pond with 2 here, and it is the first one that wins.', catches: ['Pushes only to a smaller number'] },
    { name: 'Four boats on one pond', in: { ponds: 3, streams: [[2, 1], [2, 0], [1, 0]], boats: [2, 2, 2, 2] }, breaks: 'Treating boats on one pond as one boat. Four equal boats cancel out in pairs, and your friend copies you.', catches: ['Counts boats on one pond once'] },
    { name: 'Two streams that win', in: { ponds: 6, streams: [[5, 4], [5, 2], [5, 3], [3, 0]], boats: [1, 5] }, breaks: 'Taking the first stream that fits in the order of the list. Ponds 2 and 4 both win here, and the one with the smallest number is asked for.', catches: ['Takes the first stream that fits'] },
    { name: 'Two ponds worth the same', in: { ponds: 6, streams: [[3, 5], [3, 2], [5, 4], [2, 1], [3, 0]], boats: [3, 4, 2] }, breaks: 'Taking the last or the first stream that fits. Ponds 5 and 2 are both worth 1, as much as the other boats together.', catches: ['Takes the first stream that fits'] },
    { name: 'A few ponds by chance', size: 40, make: 'random', breaks: 'Trying all positions of the boats. Forty boats on forty ponds can lie in more ways than any memory can hold.', catches: ['try-all-positions'] },
    { name: 'One long stream', size: 100000, make: (r, n) => { const way = r.shuffle(upTo(n)); return { ponds: n, streams: [...upTo(n - 1).map((i) => [way[i], way[i + 1]]), [way[0], way[1]]], boats: [...upTo(n - 1).map((i) => way[(i >> 1) * 2]), way[n - 2]] } }, breaks: 'Going over all ponds again and again until no number changes, upwards or downwards. The stream visits the ponds in a mixed order, and each number depends on the next.', catches: ['try-all-positions', 'pass-after-pass'] },
    { name: 'All boats on one wide pond', size: 100000, make: (r, n) => { const half = Math.max(2, n >> 1); return { ponds: half + 4, streams: [...upTo(half).map((i) => [half, i]), [half + 1, 0], [half + 2, 0], [half + 2, half + 1], ...upTo(Math.max(0, n - half - 3)).map((i) => [half + 3, i % half])], boats: [...Array(Math.max(2, (n >> 1) * 2 - 2)).fill(half), half + 2] } }, want: ({ boats }) => [boats.length - 1, 0], breaks: 'Looking through the streams of a pond anew for each boat on it. With 99,998 boats and 50,000 streams that would be 5 billion looks, and none of them wins.', catches: ['try-all-positions'] },
    { name: 'Largest size by chance', size: 100000, make: 'random', breaks: 'Remembering positions of all boats, or comparing each boat with each other one. The numbers of the ponds have to be worked out once and then used for all boats.', catches: ['try-all-positions'] },
    { name: 'Every pond flows into all below', size: 100000, make: (r, n) => { const k = Math.max(2, Math.floor((1 + Math.sqrt(1 + 8 * n)) / 2)); return { ponds: k, streams: upTo(k).flatMap((a) => upTo(a).map((b) => [a, b])), boats: r.list(n, () => r.int(0, k - 1)) } }, breaks: 'Numbers that are kept in a list with room for a few values only. With 447 ponds that all flow into each lower one the numbers go up to 446.', catches: ['try-all-positions'] },
  ],
  random: (r, n) => {
    const ponds = n ?? r.int(1, 7), order = r.shuffle(upTo(ponds)), many = ponds < 2 ? 0 : n ?? r.int(0, 11)
    const streams = r.list(many, () => { const i = r.int(1, ponds - 1); return [order[i], order[r.int(0, i - 1)]] })
    return { ponds, streams, boats: r.list(n ?? r.int(1, 4), () => r.int(0, ponds - 1)) }
  },
  worst: (n) => ({ ponds: n, streams: [...upTo(n - 1).map((i) => [i, i + 1])], boats: upTo(n).map((i) => (i >> 1) * 2).map((p) => Math.min(p, n - 1)) }),

  approaches: [
    {
      id: 'try-all-positions',
      name: 'Try all positions of the boats',
      time: 'O(nᵏ · k · m)', space: 'O(nᵏ · k)', growth: false,
      cost: 'n is the number of ponds, m the number of streams, k the number of boats. Each boat can be on any pond, so four boats on a hundred ponds already have up to a hundred million positions.',
      idea: [
        'A position is the list of ponds on which the boats lie. Which boat is which does not matter for the question who wins, so the list is sorted.',
        'A position is **won** if one push leads to a position that is lost for the other player. If no push does, or if there is none, it is lost. Each answer is kept, because the same position comes up in many orders.',
        'At the start go through the boats and their streams in order, and return the first push that leads to a lost position.',
      ],
      right: 'The water never comes back, so every game ends, and the last position is lost for whoever is to move. From there each position is judged by all its pushes: one lost position behind it is enough for a win. So the first push found leaves the other player without a way out.',
      use: 'For two or three boats on a small map, and to check the quick way.',
      views: { park: VIEW },
      *steps({ ponds, streams, boats }) {
        const out = outOf(ponds, streams).map((list) => list.sort((a, b) => a - b)), known = new Map()
        const pushes = (at) => at.flatMap((p, i) => out[p].map((to) => [i, to]))
        const draw = (at, tone = {}, paths = {}) => { const on = {}; at.forEach((p) => { on[p] = (on[p] ?? 0) + 1 }); return park(ponds, streams, { notes: Object.fromEntries(Object.entries(on).map(([p, k]) => [p, k > 1 ? `${k} boats` : '1 boat'])), tone, paths }) }
        function won(at) {
          const key = at.join()
          if (!known.has(key)) known.set(key, pushes(at).some(([i, to]) => !won(at.map((p, j) => (j === i ? to : p)).sort((a, b) => a - b))))
          return known.get(key)
        }
        yield { at: 'begin', say: `The boats lie on ${sayAll(boats)}. Try each push and ask whether your friend can still win after it.`, vars: {}, park: draw(boats) }
        for (const [i, to] of pushes(boats)) {
          const next = boats.map((p, j) => (j === i ? to : p)).sort((a, b) => a - b), bad = won(next)
          const reply = pushes(next).map(([j, goal]) => [next[j], goal, next.map((p, x) => (x === j ? goal : p)).sort((a, b) => a - b)]).find((x) => !won(x[2]))
          yield { at: bad ? 'try' : ['try', 'found'], say: bad ? `Boat ${i} to ${to}? Your friend answers from ${reply[0]} to ${reply[1]}, and you are lost.` : `Boat ${i} to ${to}? No answer helps your friend: each position behind it is won for you.`, vars: {}, park: draw(next, { [bad ? 'bad' : 'good']: [to] }, { now: [[boats[i], to]], ...(bad ? { bad: [[reply[0], reply[1]]] } : {}) }) }
          if (bad) continue
          const answers = new Map(pushes(next).map(([j, goal]) => [`${next[j]} ${goal}`, [next[j], goal, next.map((p, x) => (x === j ? goal : p)).sort((a, b) => a - b)]]))
          for (const [a, b, then] of answers.values()) {
            const [j, goal] = pushes(then).find(([x, y]) => !won(then.map((p, z) => (z === x ? y : p)).sort((p, q) => p - q)))
            yield { at: 'found', say: `If your friend goes from ${a} to ${b}, you go from ${then[j]} to ${goal}.`, vars: {}, park: draw(then, { now: [b] }, { pair: [[a, b]], good: [[then[j], goal]] }) }
          }
          yield { at: 'found', say: `Boat ${i} to pond ${to} is the first push that wins. ${known.size} positions were looked at. Return [${i}, ${to}].`, vars: {}, park: draw(next, { good: [to] }, { good: [[boats[i], to]] }) }
          return [i, to]
        }
        yield { at: 'none', say: `No push wins against a friend who plays well. Return an empty list.`, vars: {}, park: draw(boats, { bad: boats }) }
        return []
      },
      code: {
        python: `
def first_push(ponds, streams, boats):
    out = [[] for _ in range(ponds)]
    for a, b in streams:
        out[a].append(b)
    for goals in out:
        goals.sort()
    known = {}

    def after(at, i, to):
        return tuple(sorted(at[:i] + (to,) + at[i + 1:]))

    def won(at):
        if at not in known:
            known[at] = any(not won(after(at, i, to))
                            for i, p in enumerate(at) for to in out[p])
        return known[at]

    start = tuple(boats)                             #@ begin
    for i, p in enumerate(start):
        for to in out[p]:
            if not won(after(start, i, to)):         #@ try
                return [i, to]                       #@ found
    return []                                        #@ none
`,
        js: `
function firstPush(ponds, streams, boats) {
  const out = Array.from({ length: ponds }, () => []), known = new Map();
  for (const [a, b] of streams) out[a].push(b);
  for (const goals of out) goals.sort((a, b) => a - b);
  function after(at, i, to) {
    const next = at.slice();
    next[i] = to;
    return next.sort((a, b) => a - b);
  }
  function won(at) {
    const key = at.join();
    if (known.has(key)) return known.get(key);
    const good = at.some((p, i) => out[p].some((to) => !won(after(at, i, to))));
    known.set(key, good);
    return good;
  }
  const start = boats.slice();                       //@ begin
  for (let i = 0; i < start.length; i++) {
    for (const to of out[start[i]]) {
      if (!won(after(start, i, to))) {               //@ try
        return [i, to];                              //@ found
      }
    }
  }
  return [];                                         //@ none
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static List<List<Integer>> out;
  static Map<String, Boolean> known;

  static int[] after(int[] at, int i, int to) {
    int[] next = at.clone();
    next[i] = to;
    Arrays.sort(next);
    return next;
  }

  static boolean won(int[] at) {
    String key = Arrays.toString(at);
    Boolean mark = known.get(key);
    if (mark != null) return mark;
    boolean good = false;
    for (int i = 0; i < at.length && !good; i++) {
      for (int to : out.get(at[i])) good = good || !won(after(at, i, to));
    }
    known.put(key, good);
    return good;
  }

  static int[] firstPush(int ponds, int[][] streams, int[] boats) {
    out = new ArrayList<>();
    known = new HashMap<>();
    for (int p = 0; p < ponds; p++) out.add(new ArrayList<>());
    for (int[] s : streams) out.get(s[0]).add(s[1]);
    for (List<Integer> goals : out) Collections.sort(goals);
    int[] start = boats.clone();                     //@ begin
    for (int i = 0; i < start.length; i++) {
      for (int to : out.get(start[i])) {
        if (!won(after(start, i, to))) {             //@ try
          return new int[] {i, to};                  //@ found
        }
      }
    }
    return new int[0];                               //@ none
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

struct Park {
  vector<vector<int>> out;
  map<vector<int>, bool> known;

  static vector<int> after(vector<int> at, size_t i, int to) {
    at[i] = to;
    sort(at.begin(), at.end());
    return at;
  }

  bool won(const vector<int>& at) {
    const auto mark = known.find(at);
    if (mark != known.end()) return mark->second;
    bool good = false;
    for (size_t i = 0; i < at.size() && !good; i++) {
      for (int to : out[at[i]]) good = good || !won(after(at, i, to));
    }
    return known[at] = good;
  }
};

vector<int> firstPush(int ponds, const vector<vector<int>>& streams,
                      const vector<int>& boats) {
  Park park;
  park.out.resize(ponds);
  for (const auto& s : streams) park.out[s[0]].push_back(s[1]);
  for (auto& goals : park.out) sort(goals.begin(), goals.end());
  const vector<int> start = boats;                   //@ begin
  for (size_t i = 0; i < start.size(); i++) {
    for (int to : park.out[start[i]]) {
      if (!park.won(Park::after(start, i, to))) {    //@ try
        return {(int)i, to};                         //@ found
      }
    }
  }
  return {};                                         //@ none
}
`,
      },
    },
    {
      id: 'pass-after-pass',
      name: 'Correct the numbers until none changes',
      time: 'O(n · (n + m) + k)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of ponds, m the number of streams, k the number of boats. Each pass looks at every stream. In a single long stream each pass may settle only one more pond, so up to n passes are needed.',
      idea: [
        'Every pond gets a number, its **worth**: the smallest number from 0 upwards that none of the ponds behind its streams has. From a pond worth 3 a boat can go on to ponds worth 0, 1 and 2, but to none worth 3. That is how a pile of three stones behaves.',
        'Begin with 0 everywhere. Go over all ponds, work out each worth from those behind it, and repeat that until a whole pass changes nothing.',
        'Join the worths of all boats with XOR. If the result is 0, no push wins. Otherwise a push wins exactly if it makes it 0. So a boat on a pond with worth w has to go to a pond with the worth w XOR this result.',
      ],
      right: [
        'If the XOR is 0, a push changes the worth of one boat, since no stream leads to an equal worth. So the XOR is not 0 any more. If it is not 0, take a boat that has its highest switch on. The worth it needs is smaller than its own, so there is a stream to it.',
        'The last position has only ponds without streams, so its XOR is 0. Whoever leaves 0 behind can do it again each time, and the other one is stuck in the end. A stream to a larger worth does not help him either: from there one leads back to the old worth.',
      ],
      use: 'When the map is not deep, and when nobody wants to think about the right order of the ponds.',
      views: { park: VIEW, lie: { type: 'row', label: 'worth of the pond of each boat' } },
      *steps({ ponds, streams, boats }) {
        const out = outOf(ponds, streams), worth = Array(ponds).fill(0)
        const draw = (tone = {}, paths = {}) => park(ponds, streams, { notes: Object.fromEntries(worth.map((w, p) => [p, `worth ${w}`])), tone, paths })
        yield { at: 'begin', say: 'Every pond begins with the worth 0. That is right only for those without a stream.', vars: {}, park: draw(), lie: { cells: boats.map((p) => worth[p]) } }
        for (let change = true, pass = 1; change; pass++) {
          change = false
          const moved = []
          for (let p = 0; p < ponds; p++) {
            const near = new Set(out[p].map((to) => worth[to]))
            let w = 0
            while (near.has(w)) w++
            if (w !== worth[p]) { worth[p] = w; change = true; moved.push(p) }
          }
          yield { at: change ? ['missing', 'change'] : 'missing', say: moved.length ? `Pass ${pass}, from pond 0 upwards: ${moved.length === 1 ? `pond ${moved[0]} gets` : `ponds ${sayAll(moved)} get`} another worth, because something behind ${moved.length === 1 ? 'it' : 'them'} has changed.` : `Pass ${pass} changes nothing. Now each worth fits those behind it.`, vars: {}, park: draw({ now: moved }), lie: { cells: boats.map((p) => worth[p]) } }
        }
        const all = boats.reduce((x, p) => x ^ worth[p], 0)
        yield { at: 'join', say: `The boats lie on worths ${sayAll(boats.map((p) => worth[p]))}. Joined with XOR that is ${all}.`, vars: { all }, park: draw({ pair: boats }), lie: { cells: boats.map((p) => worth[p]), tone: { pair: upTo(boats.length) } } }
        if (!all) { yield { at: 'none', say: 'It is 0 already, and every push makes it something else. Return an empty list.', vars: { all }, park: draw({ bad: boats }) }; return [] }
        const tried = new Set()
        for (let i = 0; i < boats.length; i++) {
          const p = boats[i], need = worth[p] ^ all
          if (tried.has(p)) continue
          tried.add(p)
          const fits = out[p].filter((to) => worth[to] === need)
          yield { at: fits.length ? ['need', 'found'] : 'need', say: fits.length ? `Boat ${i} needs a pond worth ${worth[p]} XOR ${all} = ${need}. Pond ${Math.min(...fits)} has it. Return [${i}, ${Math.min(...fits)}].` : `Boat ${i} on pond ${p} needs a pond worth ${worth[p]} XOR ${all} = ${need}. No stream leads to one.`, vars: { all, need }, park: draw({ [fits.length ? 'good' : 'bad']: fits.length ? [Math.min(...fits)] : [p] }, { now: fits.length ? [[p, Math.min(...fits)]] : out[p].map((to) => [p, to]) }), lie: { cells: boats.map((x) => worth[x]), tone: { now: [i] } } }
          if (fits.length) return [i, Math.min(...fits)]
        }
        return []
      },
      code: {
        python: `
def first_push(ponds, streams, boats):
    out = [[] for _ in range(ponds)]
    for a, b in streams:
        out[a].append(b)
    worth = [0] * ponds                              #@ begin
    change = True
    while change:
        change = False
        for p in range(ponds):
            near = {worth[to] for to in out[p]}
            w = 0
            while w in near:
                w += 1                               #@ missing
            if w != worth[p]:
                worth[p] = w                         #@ change
                change = True
    all = 0
    for p in boats:
        all ^= worth[p]                              #@ join
    if all == 0:
        return []                                    #@ none
    tried = [False] * ponds
    for i, p in enumerate(boats):
        if tried[p]:
            continue
        tried[p] = True
        need = worth[p] ^ all                        #@ need
        fits = [to for to in out[p] if worth[to] == need]
        if fits:
            return [i, min(fits)]                    #@ found
    return []
`,
        js: `
function firstPush(ponds, streams, boats) {
  const out = Array.from({ length: ponds }, () => []);
  for (const [a, b] of streams) out[a].push(b);
  const worth = new Int32Array(ponds), near = new Int32Array(ponds + 1);   //@ begin
  let stamp = 0;
  for (let change = true; change;) {
    change = false;
    for (let p = 0; p < ponds; p++) {
      stamp++;
      for (const to of out[p]) near[worth[to]] = stamp;
      let w = 0;
      while (near[w] === stamp) w++;                 //@ missing
      if (w !== worth[p]) {
        worth[p] = w;                                //@ change
        change = true;
      }
    }
  }
  let all = 0;
  for (const p of boats) all ^= worth[p];            //@ join
  if (all === 0) return [];                          //@ none
  const tried = new Uint8Array(ponds);
  for (let i = 0; i < boats.length; i++) {
    const p = boats[i];
    if (tried[p]) continue;
    tried[p] = 1;
    const need = worth[p] ^ all;                     //@ need
    let best = ponds;
    for (const to of out[p]) if (worth[to] === need && to < best) best = to;
    if (best < ponds) return [i, best];              //@ found
  }
  return [];
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] firstPush(int ponds, int[][] streams, int[] boats) {
    List<List<Integer>> out = new ArrayList<>();
    for (int p = 0; p < ponds; p++) out.add(new ArrayList<>());
    for (int[] s : streams) out.get(s[0]).add(s[1]);
    int[] worth = new int[ponds], near = new int[ponds + 1];   //@ begin
    int stamp = 0;
    for (boolean change = true; change;) {
      change = false;
      for (int p = 0; p < ponds; p++) {
        stamp++;
        for (int to : out.get(p)) near[worth[to]] = stamp;
        int w = 0;
        while (near[w] == stamp) w++;                //@ missing
        if (w != worth[p]) {
          worth[p] = w;                              //@ change
          change = true;
        }
      }
    }
    int all = 0;
    for (int p : boats) all ^= worth[p];             //@ join
    if (all == 0) return new int[0];                 //@ none
    boolean[] tried = new boolean[ponds];
    for (int i = 0; i < boats.length; i++) {
      int p = boats[i];
      if (tried[p]) continue;
      tried[p] = true;
      int need = worth[p] ^ all, best = ponds;       //@ need
      for (int to : out.get(p)) if (worth[to] == need && to < best) best = to;
      if (best < ponds) return new int[] {i, best};  //@ found
    }
    return new int[0];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstPush(int ponds, const vector<vector<int>>& streams,
                      const vector<int>& boats) {
  vector<vector<int>> out(ponds);
  for (const auto& s : streams) out[s[0]].push_back(s[1]);
  vector<int> worth(ponds, 0);                       //@ begin
  vector<unsigned> near(ponds + 1, 0);
  unsigned stamp = 0;
  for (bool change = true; change;) {
    change = false;
    for (int p = 0; p < ponds; p++) {
      stamp++;
      for (int to : out[p]) near[worth[to]] = stamp;
      int w = 0;
      while (near[w] == stamp) w++;                  //@ missing
      if (w != worth[p]) {
        worth[p] = w;                                //@ change
        change = true;
      }
    }
  }
  int all = 0;
  for (int p : boats) all ^= worth[p];               //@ join
  if (all == 0) return {};                           //@ none
  vector<char> tried(ponds, 0);
  for (size_t i = 0; i < boats.size(); i++) {
    const int p = boats[i];
    if (tried[p]) continue;
    tried[p] = 1;
    const int need = worth[p] ^ all;                 //@ need
    int best = ponds;
    for (int to : out[p]) if (worth[to] == need && to < best) best = to;
    if (best < ponds) return {(int)i, best};         //@ found
  }
  return {};
}
`,
      },
    },
    {
      id: 'from-the-last-pond',
      name: 'Number the ponds from the last one back',
      time: 'O(n + m + k)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of ponds, m the number of streams, k the number of boats. Each stream is read once for the order, once for the worth, and at most once more for the push.',
      idea: [
        'The worth of a pond depends only on the ponds behind its streams. So if those are finished first, one look at each pond is enough.',
        'Such an order is found by counting: take a pond that no stream leads into, strike out its streams, and go on with the ponds that now have none left. Every pond comes before all those behind it. Read the order **backwards** and give out the worths.',
        'Then join the worths of the boats, as before, and look for the first boat with a stream to the worth it needs. Boats on the same pond all need the same one, so each pond is looked through only once.',
      ],
      right: [
        'In the order backwards every pond behind a stream is finished before the pond where the stream begins. So its worth is worked out from values that never change again, and that is the same as the result of all passes.',
        'A push to the worth `need` makes the XOR of all boats 0, and no other push does. From 0 every push of your friend leads away from it, and you can always answer with one that leads back to 0. So the pushes that win are exactly those to `need`, whether it is smaller or larger than the worth of the pond now.',
      ],
      use: 'Whenever several independent games without circles are played at once and the map is known.',
      views: { park: VIEW, order: { type: 'row', label: 'order of the ponds' } },
      *steps({ ponds, streams, boats }) {
        const out = outOf(ponds, streams), order = inOrder(out), worth = Array(ponds)
        const draw = (tone = {}, paths = {}) => park(ponds, streams, { notes: Object.fromEntries(upTo(ponds).filter((p) => worth[p] !== undefined).map((p) => [p, `worth ${worth[p]}`])), tone, paths })
        yield { at: 'order', say: 'Put the ponds in a row so that every stream leads to the right.', vars: {}, park: draw(), order: { cells: order } }
        for (let j = ponds - 1; j >= 0; j--) {
          const p = order[j], near = [...new Set(out[p].map((to) => worth[to]))].sort((a, b) => a - b)
          let w = 0
          while (near.includes(w)) w++
          worth[p] = w
          yield { at: 'missing', say: near.length ? `From pond ${p} the streams lead to ${near.length === 1 ? 'the worth' : 'the worths'} ${sayAll(near)}. The smallest number that is missing is ${w}.` : `No stream leaves pond ${p}. A boat there is stuck, so it is worth 0.`, vars: {}, park: draw({ now: [p] }, { now: out[p].map((to) => [p, to]) }), order: { cells: order, tone: { now: [j], kept: upTo(ponds).filter((x) => x > j) } } }
        }
        const all = boats.reduce((x, p) => x ^ worth[p], 0)
        yield { at: 'join', say: `The ${boats.length === 1 ? 'boat lies' : 'boats lie'} on ${boats.length === 1 ? 'pond' : 'ponds'} ${sayAll(boats)}: ${boats.map((p) => worth[p]).join(' XOR ')} = ${all}.${all ? ' You have to make that 0.' : ''}`, vars: { all }, park: draw({ pair: boats }), order: { cells: order, tone: { pair: upTo(ponds).filter((j) => boats.includes(order[j])) } } }
        if (!all) { yield { at: 'none', say: 'It is 0 before you have begun. Every push spoils that, and your friend mends it. Return an empty list.', vars: { all }, park: draw({ bad: boats }) }; return [] }
        const tried = new Set()
        for (let i = 0; i < boats.length; i++) {
          const p = boats[i], need = worth[p] ^ all
          if (tried.has(p)) continue
          tried.add(p)
          const fits = out[p].filter((to) => worth[to] === need)
          if (!fits.length) { yield { at: 'need', say: `Boat ${i} on pond ${p} would have to go to a worth of ${worth[p]} XOR ${all} = ${need}. There is no such stream.`, vars: { all, need }, park: draw({ bad: [p] }, { bad: out[p].map((to) => [p, to]) }) }; continue }
          const to = Math.min(...fits)
          yield { at: ['need', 'found'], say: `Boat ${i} on pond ${p} needs the worth ${worth[p]} XOR ${all} = ${need}, and pond ${to} has it. Return [${i}, ${to}].`, vars: { all, need }, park: draw({ good: [to], now: [p] }, { good: [[p, to]] }) }
          return [i, to]
        }
        return []
      },
      code: {
        python: `
def first_push(ponds, streams, boats):
    out, into = [[] for _ in range(ponds)], [0] * ponds
    for a, b in streams:
        out[a].append(b)
        into[b] += 1
    order = [p for p in range(ponds) if into[p] == 0]
    for p in order:                                  # the list grows while it is read
        for to in out[p]:
            into[to] -= 1
            if into[to] == 0:
                order.append(to)                     #@ order
    worth = [0] * ponds
    for p in reversed(order):
        near = {worth[to] for to in out[p]}
        w = 0
        while w in near:
            w += 1
        worth[p] = w                                 #@ missing
    all = 0
    for p in boats:
        all ^= worth[p]                              #@ join
    if all == 0:
        return []                                    #@ none
    tried = [False] * ponds
    for i, p in enumerate(boats):
        if tried[p]:
            continue
        tried[p] = True
        need = worth[p] ^ all                        #@ need
        fits = [to for to in out[p] if worth[to] == need]
        if fits:
            return [i, min(fits)]                    #@ found
    return []
`,
        js: `
function firstPush(ponds, streams, boats) {
  const out = Array.from({ length: ponds }, () => []), into = new Int32Array(ponds);
  for (const [a, b] of streams) {
    out[a].push(b);
    into[b]++;
  }
  const order = [];
  for (let p = 0; p < ponds; p++) if (into[p] === 0) order.push(p);
  for (const p of order) {   // the list grows while it is read
    for (const to of out[p]) if (--into[to] === 0) order.push(to);   //@ order
  }
  const worth = new Int32Array(ponds), near = new Int32Array(ponds + 1).fill(-1);
  for (let j = ponds - 1; j >= 0; j--) {
    const p = order[j];
    for (const to of out[p]) near[worth[to]] = p;
    let w = 0;
    while (near[w] === p) w++;
    worth[p] = w;                                    //@ missing
  }
  let all = 0;
  for (const p of boats) all ^= worth[p];            //@ join
  if (all === 0) return [];                          //@ none
  const tried = new Uint8Array(ponds);
  for (let i = 0; i < boats.length; i++) {
    const p = boats[i];
    if (tried[p]) continue;
    tried[p] = 1;
    const need = worth[p] ^ all;                     //@ need
    let best = ponds;
    for (const to of out[p]) if (worth[to] === need && to < best) best = to;
    if (best < ponds) return [i, best];              //@ found
  }
  return [];
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int[] firstPush(int ponds, int[][] streams, int[] boats) {
    List<List<Integer>> out = new ArrayList<>();
    int[] into = new int[ponds], order = new int[ponds];
    for (int p = 0; p < ponds; p++) out.add(new ArrayList<>());
    for (int[] s : streams) {
      out.get(s[0]).add(s[1]);
      into[s[1]]++;
    }
    int size = 0;
    for (int p = 0; p < ponds; p++) if (into[p] == 0) order[size++] = p;
    for (int j = 0; j < size; j++) {   // size grows on the way
      for (int to : out.get(order[j])) if (--into[to] == 0) order[size++] = to;   //@ order
    }
    int[] worth = new int[ponds], near = new int[ponds + 1];
    Arrays.fill(near, -1);
    for (int j = ponds - 1; j >= 0; j--) {
      int p = order[j], w = 0;
      for (int to : out.get(p)) near[worth[to]] = p;
      while (near[w] == p) w++;
      worth[p] = w;                                  //@ missing
    }
    int all = 0;
    for (int p : boats) all ^= worth[p];             //@ join
    if (all == 0) return new int[0];                 //@ none
    boolean[] tried = new boolean[ponds];
    for (int i = 0; i < boats.length; i++) {
      int p = boats[i];
      if (tried[p]) continue;
      tried[p] = true;
      int need = worth[p] ^ all, best = ponds;       //@ need
      for (int to : out.get(p)) if (worth[to] == need && to < best) best = to;
      if (best < ponds) return new int[] {i, best};  //@ found
    }
    return new int[0];
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstPush(int ponds, const vector<vector<int>>& streams,
                      const vector<int>& boats) {
  vector<vector<int>> out(ponds);
  vector<int> into(ponds, 0), order;
  for (const auto& s : streams) {
    out[s[0]].push_back(s[1]);
    into[s[1]]++;
  }
  for (int p = 0; p < ponds; p++) if (into[p] == 0) order.push_back(p);
  for (size_t j = 0; j < order.size(); j++) {   // the list grows while it is read
    const int p = order[j];
    for (int to : out[p]) if (--into[to] == 0) order.push_back(to);   //@ order
  }
  vector<int> worth(ponds, 0), near(ponds + 1, -1);
  for (int j = ponds - 1; j >= 0; j--) {
    const int p = order[j];
    for (int to : out[p]) near[worth[to]] = p;
    int w = 0;
    while (near[w] == p) w++;
    worth[p] = w;                                    //@ missing
  }
  int all = 0;
  for (int p : boats) all ^= worth[p];               //@ join
  if (all == 0) return {};                           //@ none
  vector<char> tried(ponds, 0);
  for (size_t i = 0; i < boats.size(); i++) {
    const int p = boats[i];
    if (tried[p]) continue;
    tried[p] = 1;
    const int need = worth[p] ^ all;                 //@ need
    int best = ponds;
    for (int to : out[p]) if (worth[to] == need && to < best) best = to;
    if (best < ponds) return {(int)i, best};         //@ found
  }
  return {};
}
`,
      },
    },
  ],
  // Each wrong answer is the best way with one thing changed: the number of a pond, how numbers are joined, or which push is taken
  wrong: [
    ['Asks each boat only whether it is won', 'near.has(0) ? 1 : 0', 'all ^= worth[p]', 'worth[p] ^ all'],
    ['Takes the longest way as the number', 'Math.max(-1, ...near) + 1', 'all ^= worth[p]', 'worth[p] ^ all'],
    ['Adds up the numbers', 'missing(near)', 'all += worth[p]', 'worth[p] - all'],
    ['Pushes only to a smaller number', 'missing(near)', 'all ^= worth[p]', '(worth[p] ^ all) < worth[p] ? worth[p] ^ all : -1'],
    ['Counts boats on one pond once', 'missing(near)', 'all ^= worth[p]', 'worth[p] ^ all', 'new Set(boats)'],
    ['Pushes the first boat that can reach a lost pond', 'missing(near)', 'all ^= worth[p]', '0'],
    ['Takes the first stream that fits', 'missing(near)', 'all ^= worth[p]', 'worth[p] ^ all', 'boats', ''],
  ].map(([name, number, join, need, list = 'boats', order = '.sort((a, b) => a - b)']) => ({
    name,
    js: `
function firstPush(ponds, streams, boats) {
  const out = Array.from({ length: ponds }, () => []), into = Array(ponds).fill(0), worth = Array(ponds).fill(0);
  for (const [a, b] of streams) { out[a].push(b); into[b]++; }
  const order = into.map((_, p) => p).filter((p) => into[p] === 0);
  for (const p of order) for (const to of out[p]) if (--into[to] === 0) order.push(to);
  const missing = (near) => { let w = 0; while (near.has(w)) w++; return w; };
  for (const p of order.reverse()) { const near = new Set(out[p].map((to) => worth[to])); worth[p] = ${number}; }
  let all = 0;
  for (const p of ${list}) ${join};
  if (all === 0) return [];
  const tried = new Set();
  for (let i = 0; i < boats.length; i++) {
    const p = boats[i], need = ${need};
    if (tried.has(p)) continue;
    tried.add(p);
    const fits = out[p].filter((to) => worth[to] === need)${order};
    if (fits.length) return [i, fits[0]];
  }
  return [];
}
`,
  })),
  mistakes: [
    { title: 'Won and lost are not enough', text: 'Two boats that would each win alone may be won or lost together. What counts is how many different ways of going on a boat has, and that is a number, not a yes or no.', wrong: 'Asks each boat only whether it is won', shows: { ponds: 4, streams: [[3, 2], [3, 1], [2, 1]], boats: [3, 2] } },
    { title: 'Counting the pushes that are left', text: 'A pond from which the boat goes on exactly twice is worth 0, not 2. Whoever has to begin there makes one push and is answered by the other. The worth is the smallest number that is missing behind the pond.', wrong: 'Takes the longest way as the number', shows: { ponds: 6, streams: [[5, 4], [4, 3], [2, 0], [2, 1]], boats: [2, 5] } },
    { title: 'Overlooking a push to a larger number', text: 'In the game with piles nothing ever grows. Here a pond worth 1 may have a stream to a pond worth 2. Such a push can win too, and if its boat has the smallest number, it is the answer.', wrong: 'Pushes only to a smaller number', shows: { ponds: 5, streams: [[4, 3], [3, 2], [3, 1], [2, 1]], boats: [4, 3] } },
    { title: 'Looking through the same streams for each boat', text: 'If 50,000 boats lie on a pond with 50,000 streams, a search for each boat takes billions of steps. They all need the same worth, so one look for each pond is enough.' },
  ],
  questions: [
    { q: 'Why is it XOR and not a sum?', a: 'Two equal numbers have to cancel out, because one player can copy each move of the other. With a sum 2 and 2 would make 4, as if somebody were ahead. XOR gives 0 exactly if each switch is on an even number of times, and then every move can be balanced.' },
    { q: 'May a boat go to a pond with a larger number?', a: 'Yes, if a stream leads there. For the player who is losing it is no way out: from the larger number another stream leads back to the old one, and the opponent takes it. The ways of the water are finite, so this cannot go on for ever.' },
    { q: 'How large can the worth of a pond be?', a: 'A pond with the worth w needs at least w streams, and behind them ponds with the worths 0 to w − 1, which need streams too. That makes at least w · (w + 1) / 2 streams in all. With 100,000 streams no worth can be above 446.' },
    { q: 'What changes if water could flow in a circle?', a: 'Then a game may never end, and some ponds have no number at all. They need a mark of their own, worked out backwards from the ends with a queue, and the theory for sums of such games is more involved.' },
    { q: 'Is a game with piles of stones the same thing?', a: 'It is one example. Each size of a pile is a pond, and from size s streams lead to all smaller ones. The smallest missing number behind s is s itself, so the numbers of the piles are joined directly.' },
  ],
  related: ['token-on-a-network-of-arrows', 'smallest-number-that-cannot-be-reached', 'piles-of-stones', 'coins-that-climb-a-tree', 'piles-with-allowed-moves'],
}
