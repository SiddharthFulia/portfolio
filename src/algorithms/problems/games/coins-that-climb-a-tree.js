const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const coinsSaid = (n) => (n === 1 ? '1 coin' : `${n} coins`)
const lines = (n) => (n === 1 ? '1 line' : `${n} lines`)
const kidsOf = (parent) => { const kids = parent.map(() => []); parent.forEach((p, v) => p >= 0 && kids[p].push(v)); return kids }
const depthsOf = (parent) => { const depth = []; parent.forEach((p, v) => { depth[v] = p < 0 ? 0 : depth[p] + 1 }); return depth }
// The points a coin can reach from v, the nearest first
const above = (parent, v, d) => { const out = []; for (let u = parent[v]; u >= 0 && out.length < d; u = parent[u]) out.push(u); return out }
const TREE = { type: 'tree', label: 'coins on each point, the root on top' }
const draw = (parent, coins, tone = {}, notes) => ({ cells: coins, kids: kidsOf(parent), tone, ...(notes ? { notes: Object.fromEntries(notes.map((t, v) => [v, t]).filter(([, t]) => t !== undefined)) } : {}) })

export default {
  rank: 23027,
  title: 'Coins that climb a tree',
  known: ['Sprague-Grundy theorem'],
  also: ['tokens moving towards the root', 'move a coin to an ancestor', 'game on a rooted tree with grundy numbers', 'depth modulo k plus one'],
  level: 'hard',
  sections: ['tree-techniques'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'tree', 'remainders', 'bit tricks'],
  topics: ['trees'],
  about: 'In each turn one coin climbs a few lines towards the root of a tree, and whoever cannot move loses. Count the first turns that win.',

  task: [
    'A tree is drawn on a large sheet of paper, with its root, point 0, at the top. `parent[v]` is the point directly above point v, and it always has a smaller number than v. For the root it is −1. On point v lie `coins[v]` coins.',
    'Two players take turns. In a turn a player takes **one** coin and moves it up along the lines, at least one line and at most `d`. Any number of coins may lie on a point. A coin on the root has arrived and never moves again. Whoever cannot move a coin loses.',
    'Return the number of first turns with which the one who begins can win for certain. Coins on the same point are all alike, so two turns count as one if they go from the same point to the same point.',
  ],
  call: {
    name: 'winningMoves',
    takes: {
      parent: { type: 'int[]', label: 'Point above each point', min: -1, max: 99998, least: 1, upTo: 100000, most: 7 },
      coins: { type: 'int[]', label: 'Coins on each point', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 7 },
      d: { type: 'int', label: 'Most lines in one turn', min: 1, max: 100000, most: 100000 },
    },
    gives: 'int',
    valid({ parent, coins }) {
      if (parent.length !== coins.length) return 'Each point needs a parent and a number of coins.'
      if (parent[0] !== -1 || parent.some((p, v) => v && (p < 0 || p >= v))) return 'Point 0 has the parent -1, and each other point one with a smaller number.'
    },
  },
  examples: [
    { in: { parent: [-1, 0, 0, 1, 1, 3], coins: [1, 0, 2, 1, 0, 1], d: 2 }, out: 2, why: 'Good are the coin from point 3 to the root, and the coin from point 5 to point 3. After the second one two pairs of coins are left, and each turn in a pair can be copied.' },
    { in: { parent: [-1, 0, 1, 2, 3], coins: [0, 0, 0, 1, 1], d: 3 }, out: 2, why: 'The coin on point 4 can join the other one on point 3. Or the coin on point 3 goes to the root, and then the last coin is 4 lines away from it, one more than a turn allows.' },
    { in: { parent: [-1, 0, 1, 2, 2], coins: [0, 3, 0, 1, 1], d: 1 }, out: 3, why: 'With `d` = 1 each coin has just as many turns as it has lines above it. 3 · 1 + 3 + 3 = 9 is odd, so every turn wins. The three coins on point 1 are alike and count once.' },
  ],
  limits: [
    { is: '1 to 100,000 points', so: 'A tree can be one single way with 99,999 lines. A walk upwards from each point is then too long.' },
    { is: '0 to 1,000,000,000 coins on a point', so: 'The coins cannot be played one by one. What matters is something about their number that is quickly seen.' },
    { is: '`d` from 1 to 100,000', so: 'With a large `d` a coin can choose between thousands of points, so they cannot all be looked at for each coin.' },
  ],
  hints: [
    'Take a single coin. From which depths does the one who moves lose? Try `d` = 2 and the depths 0 to 6.',
    'Each coin is a game of its own. Give it a number: the smallest one that none of the points within reach has. Write these numbers down by depth and look for the pattern.',
    'Two coins on one point cancel out. Join the numbers of the rest with XOR. For a good turn a coin has to get a certain number. How far above is the nearest point that has it, and is the coin allowed to go there?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ parent, coins }) {
      const names = parent.map((_, v) => `point ${v}`), show = (say, now, tone) => ({ say, tree: draw(parent, now, tone, names) })
      yield show('Six points. In each circle stands how many coins lie there. d = 2, so a coin climbs one line or two.', coins)
      yield show('The coin on point 5 may go to point 3 or to point 1.', coins, { now: [5], pair: [3, 1] })
      yield show('To the root it would be 3 lines. That is too far for one turn.', coins, { now: [5], bad: [0] })
      yield show('When all coins have reached the root, nobody can move. Whose turn it is then has lost.', [5, 0, 0, 0, 0, 0], { gone: [1, 2, 3, 4, 5] })
      yield show('This first turn wins: point 5 to point 3. Two coins each lie on the points 2 and 3.', [1, 0, 2, 2, 0, 0], { good: [3], now: [5] })
      yield show('The turn from point 3 to the root wins too, and no other one does. Return 2.', [2, 0, 2, 0, 0, 1], { good: [0], now: [3] })
    },
  },
  hidden: [
    { name: 'Only a root', in: { parent: [-1], coins: [5], d: 1 }, breaks: 'Moving a coin that has arrived. There is nothing above the root, so there is no first turn.' },
    { name: 'One coin, deeper than d', in: { parent: [-1, 0, 1, 2, 3, 4], coins: [0, 0, 0, 0, 0, 1], d: 2 }, breaks: 'Taking the depth 5 for the worth. Only the remainder by 3 counts, and it asks for a climb of 2 lines.', catches: ['Takes the depth as it is'] },
    { name: 'One turn from the root', in: { parent: [-1, 0, 1], coins: [0, 0, 1], d: 2 }, breaks: 'Dividing by d. Depth 2 would be worth 0 then, although one turn brings this coin home and wins.', catches: ['Divides by d instead of d + 1'] },
    { name: 'A good turn to a higher worth', in: { parent: [-1, 0, 1, 2, 0], coins: [0, 0, 0, 1, 1], d: 2 }, breaks: 'Looking only for turns that make a worth smaller. The coin at depth 3 is worth 0 and can go up to depth 1, worth 1.', catches: ['Only turns to a smaller worth'] },
    { name: 'Too close to the root', in: { parent: [-1, 0, 0, 2, 2], coins: [0, 1, 0, 0, 1], d: 3 }, breaks: 'Forgetting to compare with the depth. The coin on point 1 would need a point that lies above the root.', catches: ['Climbs beyond the root'] },
    { name: 'An even number on one point', in: { parent: [-1, 0, 1, 1], coins: [0, 1, 4, 1], d: 2 }, breaks: 'Taking the worth of a point without asking how many coins lie there. Four coins on one point cancel out.', catches: ['Counts each point once'] },
    { name: 'The sum is divisible', in: { parent: [-1, 0, 1], coins: [0, 1, 1], d: 2 }, breaks: 'Adding up all depths as if the coins were one pile. 1 + 2 = 3 looks lost, but the coin on point 2 can go to point 1.', catches: ['Adds the depths up'] },
    { name: 'Different points at one depth', in: { parent: [-1, 0, 0, 1, 2], coins: [0, 0, 0, 1, 1], d: 2 }, breaks: 'Cancelling only coins on the same point. Two points at the same depth are worth the same, whatever branch they are on.' },
    { name: 'Most points, a full tree', size: 100000, make: (r, n) => ({ parent: [-1, ...Array.from({ length: n - 1 }, (_, i) => i >> 1)], coins: Array(n).fill(1000000000), d: 100000 }), want: () => 0, breaks: 'Playing with each coin. There are 100 trillion, and as their number on each point is even, they all cancel out.', catches: ['play-every-state', 'Counts each point once'] },
    { name: 'Most points, by chance', size: 100000, make: 'random', breaks: 'Mixing up the branches. Coins at thousands of points have a good turn here, and some would have to climb beyond the root.', catches: ['play-every-state', 'Climbs beyond the root', 'Only turns to a smaller worth'] },
    { name: 'One long way, far climbs', size: 100000, make: 'worst', breaks: 'Looking at every point within reach of each coin. That makes more than 3 billion looks.', catches: ['play-every-state', 'worth-from-the-points-above'] },
    { name: 'One long way, short climbs', size: 100000, make: (r, n) => ({ parent: Array.from({ length: n }, (_, v) => v - 1), coins: r.ints(n, 0, 3), d: 4 }), breaks: 'A function that calls itself for the point above. 99,999 open calls are too many in most languages.', catches: ['play-every-state', 'Takes the depth as it is'] },
  ],
  random: (r, n) => {
    const m = n ?? r.int(1, 7), narrow = r.chance(0.5), parent = Array.from({ length: m }, (_, v) => (v ? r.int(!n && narrow ? Math.max(0, v - 2) : 0, v - 1) : -1))
    if (n) return { parent, coins: r.ints(n, 0, 1000000000), d: 6 }
    const coins = Array(m).fill(0)
    for (let left = r.int(1, 4); left; left--) coins[r.int(m > 1 ? 1 : 0, m - 1)]++
    return { parent, coins, d: r.int(1, 4) }
  },
  worst: (n) => ({ parent: Array.from({ length: n }, (_, v) => v - 1), coins: Array.from({ length: n }, (_, v) => (v % 7) + 1), d: n >> 1 }),

  approaches: [
    {
      id: 'play-every-state',
      name: 'Play every state of the tree to the end',
      time: 'O(nᶜ · c · d)', space: 'O(nᶜ)', growth: false,
      cost: 'c coins on n points can lie in up to nᶜ ways, and each state has up to c · d turns. For 10 coins on 20 points that are already some 20 million states.',
      idea: [
        'Write down how many coins lie on each point. If no coin can move, this state is lost. It is won if some turn leads to a lost state, and lost if none does.',
        'A function tries all turns from a state and asks itself about the result. Each state is marked only once.',
        'For the answer try the first turns and count those that lead to a lost state. Each pair of points is tried only once, so equal coins are not counted again.',
      ],
      right: 'With each turn the coins have fewer lines above them in all, so no state comes back and the game ends. All turns are tried for both players, hence the marks are right by the rules themselves.',
      use: 'For a handful of coins. Its answers are good for testing an idea about the worth of a coin.',
      views: { tree: TREE, lost: { type: 'set', label: 'lost states, the latest ones' } },
      *steps({ parent, coins, d }) {
        const known = new Map(), lost = []
        const turns = (state) => state.flatMap((c, v) => (c ? above(parent, v, d).map((u) => [v, u, state.map((x, i) => x - (i === v) + (i === u))]) : []))
        const seen = (look) => { const cells = lost.slice(-16); return { cells, tone: { now: cells.filter((x) => x === look) } } }
        function* wins(state) {
          const key = state.join(' ')
          if (known.has(key)) return known.get(key)
          for (const [, , next] of turns(state)) if (!(yield* wins(next))) { known.set(key, true); return true }
          known.set(key, false); lost.push(key)
          const n = turns(state).length, own = upTo(state.length).filter((v) => state[v]), each = state.flatMap((c, v) => Array(c).fill(v))
          yield { at: 'lost', say: n ? `${each.length === 1 ? 'A coin on point' : 'Coins on the points'} ${spoken(each)}: ${n === 1 ? 'the only turn leads' : n === 2 ? 'both turns lead' : `all ${n} turns lead`} to a won state, so this one is lost.` : 'All coins are on the root. Nobody can move, so this state is lost.', tree: draw(parent, state, { bad: own }), lost: seen(key) }
          return false
        }
        let count = 0
        const all = turns(coins)
        yield { at: 'begin', say: `There ${all.length === 1 ? 'is 1 first turn' : `are ${all.length || 'no'} first turns`}. Try each one and play on.`, vars: { count }, tree: draw(parent, coins), lost: seen() }
        for (const [v, u, next] of all) {
          const won = yield* wins(next)
          if (!won) count++
          yield { at: won ? 'first' : ['first', 'count'], vars: { count }, say: won ? `From ${v} to ${u}: the other one can win after that.` : `From ${v} to ${u}: this state is lost for the other one. Count this turn.`, tree: draw(parent, next, { [won ? 'bad' : 'good']: [u], now: [v] }), lost: seen(next.join(' ')) }
        }
        yield { at: 'end', say: `All first turns are tried. Return ${count}.`, vars: { count }, tree: draw(parent, coins), lost: seen() }
        return count
      },
      code: {
        python: `
def winning_moves(parent, coins, d):
    known = {}

    def turns(state):
        for v, lying in enumerate(state):
            u = parent[v]
            climbed = 1
            while lying and u >= 0 and climbed <= d:
                after = list(state)
                after[v] -= 1
                after[u] += 1
                yield tuple(after)
                u = parent[u]
                climbed += 1

    def wins(state):
        if state not in known:
            known[state] = any(not wins(after) for after in turns(state))   #@ lost
        return known[state]

    count = 0                                        #@ begin
    for after in turns(tuple(coins)):
        if not wins(after):                          #@ first
            count += 1                               #@ count
    return count                                     #@ end
`,
        js: `
function winningMoves(parent, coins, d) {
  const known = new Map();
  function* turns(state) {
    for (let v = 0; v < state.length; v++) {
      for (let u = parent[v], climbed = 1; state[v] && u >= 0 && climbed <= d; climbed++) {
        const after = [...state];
        after[v]--;
        after[u]++;
        yield after;
        u = parent[u];
      }
    }
  }
  function wins(state) {
    const key = state.join(' ');
    if (known.has(key)) return known.get(key);
    let won = false;
    for (const after of turns(state)) {
      if (!wins(after)) { won = true; break; }
    }
    known.set(key, won);                             //@ lost
    return won;
  }
  let count = 0;                                     //@ begin
  for (const after of turns(coins)) {
    if (!wins(after)) count++;                       //@ first count
  }
  return count;                                      //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.HashMap;
import java.util.Map;

class Solution {
  static final Map<String, Boolean> known = new HashMap<>();

  // How many turns lead to a lost state. With first = true it stops at one
  static int good(int[] parent, int[] state, int d, boolean first) {
    int count = 0;
    for (int v = 0; v < state.length; v++) {
      int u = parent[v];
      for (int climbed = 1; state[v] > 0 && u >= 0 && climbed <= d; climbed++) {
        int[] after = state.clone();
        after[v]--;
        after[u]++;
        if (!wins(parent, after, d)) {               //@ first
          count++;                                   //@ count
          if (first) return count;
        }
        u = parent[u];
      }
    }
    return count;
  }

  static boolean wins(int[] parent, int[] state, int d) {
    String key = Arrays.toString(state);
    Boolean mark = known.get(key);
    if (mark == null) {
      mark = good(parent, state, d, true) > 0;
      known.put(key, mark);                          //@ lost
    }
    return mark;
  }

  static int winningMoves(int[] parent, int[] coins, int d) {
    known.clear();                                   //@ begin
    return good(parent, coins, d, false);            //@ end
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

struct Game {
  const vector<int>& parent;
  int d;
  map<vector<int>, bool> known;

  // How many turns lead to a lost state. With first = true it stops at one
  int good(vector<int> state, bool first) {
    int count = 0;
    for (int v = 0; v < (int)state.size(); v++) {
      int u = parent[v];
      for (int climbed = 1; state[v] > 0 && u >= 0 && climbed <= d; climbed++) {
        state[v]--;
        state[u]++;
        bool won = wins(state);                      //@ first
        state[v]++;
        state[u]--;
        if (!won) {
          count++;                                   //@ count
          if (first) return count;
        }
        u = parent[u];
      }
    }
    return count;
  }

  bool wins(const vector<int>& state) {
    auto mark = known.find(state);
    if (mark != known.end()) return mark->second;
    bool won = good(state, true) > 0;
    return known[state] = won;                       //@ lost
  }
};

int winningMoves(const vector<int>& parent, const vector<int>& coins, int d) {
  Game game{parent, d, {}};                          //@ begin
  return game.good(coins, false);                    //@ end
}
`,
      },
    },
    {
      id: 'worth-from-the-points-above',
      name: 'Work out the worth of each point',
      time: 'O(n · d)', space: 'O(n)', growth: false,
      cost: 'For each of the n points up to d points above it are looked at, twice. On a way of 100,000 points with d = 50,000 that is over 7 billion looks.',
      idea: [
        'The coins do not get in each other’s way, so each one is a game of its own. Then it is enough to know one number for each point, its **worth**: the smallest number that no point within reach has. A coin with the worth 2 behaves like a pile of 2 stones.',
        'The points above have smaller numbers, so going through 0, 1, 2 and so on finds their worths ready.',
        'Several coins together are worth the XOR of their worths, and two equal ones cancel out. So a point counts only if an odd number of coins lies there. If this `total` is 0, the one to move has lost. So for each coin look for a point above whose worth is `total ^ worth[v]`.',
      ],
      right: 'If a point has the worth w, some point within reach has each smaller worth, and none has w itself. So a coin can go down to any smaller worth, and every turn changes its worth. That is all the rule with the XOR needs. A turn up to a higher worth may exist too, and if it brings the total to 0, it is as good as any other.',
      use: 'When the allowed climbs are any list, such as 1, 3 or 4 lines. The worths then follow no pattern that you know beforehand.',
      views: { tree: TREE },
      *steps({ parent, coins, d }) {
        const worth = [], n = parent.length, note = () => worth.map((w) => `worth ${w}`)
        let total = 0, count = 0
        yield { at: 'begin', say: 'Give each point a worth, from the root down.', vars: { total }, tree: draw(parent, coins, {}, []) }
        for (let v = 0; v < n; v++) {
          const reach = above(parent, v, d), seen = [...new Set(reach.map((u) => worth[u]))].sort((a, b) => a - b)
          worth[v] = 0
          while (seen.includes(worth[v])) worth[v]++
          const odd = coins[v] % 2
          if (odd) total ^= worth[v]
          yield { at: ['worth', ...(odd ? ['total'] : [])], vars: { total }, say: `Point ${v}: ${reach.length ? `within reach ${seen.length === 1 && reach.length === 1 ? 'is' : 'are'} ${spoken(seen)}, so its worth is ${worth[v]}` : 'nothing is above it, so its worth is 0'}. ${odd ? `${coinsSaid(coins[v])} there, so the total is now ${total}.` : coins[v] ? `${coinsSaid(coins[v])} cancel out.` : 'No coin lies there.'}`, tree: draw(parent, coins, { now: [v], pair: reach }, note()) }
        }
        for (let v = 0; v < n; v++) {
          if (!coins[v]) continue
          const goal = total ^ worth[v], u = above(parent, v, d).find((x) => worth[x] === goal)
          if (u !== undefined) count++
          yield { at: u === undefined ? 'look' : ['look', 'count'], vars: { total, count }, say: !v ? 'Coins on point 0 have arrived. There is nothing above them.' : `A coin on point ${v} should get the worth ${total} ^ ${worth[v]} = ${goal}. ${u === undefined ? 'No point within reach has it.' : `Point ${u} has it, so count this turn.`}`, tree: draw(parent, coins, { now: [v], ...(u === undefined ? { bad: above(parent, v, d) } : { good: [u] }) }, note()) }
        }
        yield { at: 'end', say: `All points with coins are done. Return ${count}.`, vars: { total, count }, tree: draw(parent, coins, {}, note()) }
        return count
      },
      code: {
        python: `
def winning_moves(parent, coins, d):
    def within_reach(v):
        u, climbed = parent[v], 0
        while u >= 0 and climbed < d:
            yield worth[u]
            u = parent[u]
            climbed += 1

    worth, total = [0] * len(parent), 0              #@ begin
    for v in range(len(parent)):
        seen = set(within_reach(v))                  #@ worth
        while worth[v] in seen:                      #@ worth
            worth[v] += 1
        if coins[v] % 2:
            total ^= worth[v]                        #@ total
    count = 0
    for v in range(len(parent)):
        if coins[v]:
            if total ^ worth[v] in within_reach(v):  #@ look
                count += 1                           #@ count
    return count                                     #@ end
`,
        js: `
function winningMoves(parent, coins, d) {
  const n = parent.length, worth = Array(n).fill(0), seen = Array(n + 1).fill(-1);   //@ begin
  let total = 0, count = 0;                          //@ begin
  for (let v = 0; v < n; v++) {
    for (let u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
      seen[worth[u]] = v;                            //@ worth
    }
    while (seen[worth[v]] === v) worth[v]++;         //@ worth
    if (coins[v] % 2) total ^= worth[v];             //@ total
  }
  for (let v = 0; v < n; v++) {
    if (!coins[v]) continue;
    const goal = total ^ worth[v];                   //@ look
    for (let u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
      if (worth[u] === goal) count++;                //@ count
    }
  }
  return count;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int winningMoves(int[] parent, int[] coins, int d) {
    int n = parent.length, total = 0, count = 0;     //@ begin
    int[] worth = new int[n], seen = new int[n + 1]; //@ begin
    Arrays.fill(seen, -1);
    for (int v = 0; v < n; v++) {
      for (int u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
        seen[worth[u]] = v;                          //@ worth
      }
      while (seen[worth[v]] == v) worth[v]++;        //@ worth
      if (coins[v] % 2 == 1) total ^= worth[v];      //@ total
    }
    for (int v = 0; v < n; v++) {
      if (coins[v] == 0) continue;
      int goal = total ^ worth[v];                   //@ look
      for (int u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
        if (worth[u] == goal) count++;               //@ count
      }
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int winningMoves(const vector<int>& parent, const vector<int>& coins, int d) {
  const int n = parent.size();
  vector<int> worth(n, 0), seen(n + 1, -1);          //@ begin
  int total = 0, count = 0;                          //@ begin
  for (int v = 0; v < n; v++) {
    for (int u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
      seen[worth[u]] = v;                            //@ worth
    }
    while (seen[worth[v]] == v) worth[v]++;          //@ worth
    if (coins[v] % 2) total ^= worth[v];             //@ total
  }
  for (int v = 0; v < n; v++) {
    if (coins[v] == 0) continue;
    const int goal = total ^ worth[v];               //@ look
    for (int u = parent[v], left = d; u >= 0 && left > 0; u = parent[u], left--) {
      if (worth[u] == goal) count++;                 //@ count
    }
  }
  return count;                                      //@ end
}
`,
      },
    },
    {
      id: 'remainder-of-the-depth',
      name: 'Take the remainder of the depth',
      time: 'O(n)', space: 'O(n)',
      cost: 'Two walks over the points with a few operations each. How large d is and how many coins there are makes no difference.',
      idea: [
        'Work out a few worths by hand for d = 2. By depth they are 0, 1, 2, 0, 1, 2, 0 and so on. A coin sees the d depths above it, which have d different worths out of 0 to d, and the one that is missing is its own. So the worth is the remainder of the depth when divided by d + 1.',
        'Coins that cancel out are left aside: only points with an odd number of coins go into the `total`, the XOR of the worths.',
        'A coin needs the worth `goal = total ^ own`. Going up, the worth falls by 1 with each line and starts again at d after 0. So the goal is `(own - goal) mod (d + 1)` lines above, which can be calculated. The turn exists if the goal is at most d and the climb does not go beyond the root.',
      ],
      right: 'From depth 0 on, the worths 0 to d come in order, because a point at depth t up to d sees just the worths 0 to t − 1. Further down the last d depths always have all worths but one, and the missing one is what stood there d + 1 lines higher. So the pattern repeats forever. Within d lines each worth occurs once at most, so a coin has one good turn at most, and it is found or proven to be missing by comparing two numbers.',
      use: 'For one question about a large tree, and as the base for the harder game in which whole piles move and change.',
      views: { tree: TREE, odd: { type: 'row', label: 'worths of the points that count', index: false } },
      *steps({ parent, coins, d }) {
        const depth = depthsOf(parent), n = parent.length, worth = depth.map((t) => t % (d + 1)), notes = worth.map((w) => `worth ${w}`)
        const odd = upTo(n).filter((v) => coins[v] % 2), total = odd.reduce((x, v) => x ^ worth[v], 0), cells = { cells: odd.map((v) => worth[v]) }
        let count = 0
        yield { at: ['begin', 'depth'], say: 'First work out how deep each point lies. The root has the depth 0.', vars: { d }, tree: draw(parent, coins, {}, depth.map((t) => `depth ${t}`)), odd: { cells: [] } }
        yield { at: 'depth', say: `Divide each depth by d + 1 = ${d + 1} and keep the remainder. That is what a coin on this point is worth.`, vars: { d }, tree: draw(parent, coins, {}, notes), odd: { cells: [] } }
        yield { at: odd.length ? 'total' : [], say: odd.length ? `An odd number of coins lies on ${odd.length === 1 ? 'point' : 'points'} ${spoken(odd)}. ${odd.length === 1 ? 'The total is' : `${odd.map((v) => worth[v]).join(' ^ ')} =`} ${total}${total ? '.' : ', so this state is lost.'}` : 'No point has an odd number of coins, so everything cancels out and the total is 0.', vars: { d, total }, tree: draw(parent, coins, { now: odd }, notes), odd: cells }
        for (let v = 0; v < n; v++) {
          if (!coins[v]) continue
          const own = worth[v], goal = total ^ own, up = (own - goal + d + 1) % (d + 1), good = goal <= d && up > 0 && up <= depth[v]
          if (good) count++
          const to = good ? above(parent, v, d)[up - 1] : undefined
          yield { at: good ? ['goal', 'count'] : 'goal', vars: { d, total, count }, say: !v ? 'Coins on point 0 have arrived. They cannot make a turn.' : `Point ${v}: the coin has to come from ${own} to ${total} ^ ${own} = ${goal}. ${good ? `That is ${lines(up)} up, at point ${to}. Count it.` : goal === own ? 'It would have to stay where it is.' : goal > d ? `No point is worth more than ${d}.` : `That would be ${lines(up)} up, and there ${depth[v] === 1 ? 'is only 1' : `are only ${depth[v]}`}.`}`, tree: draw(parent, coins, { now: [v], good: good ? [to] : [] }, notes), odd: cells }
        }
        yield { at: 'end', say: `Return ${count}.`, vars: { d, total, count }, tree: draw(parent, coins, {}, notes), odd: cells }
        return count
      },
      code: {
        python: `
def winning_moves(parent, coins, d):
    depth, total = [0] * len(parent), 0              #@ begin
    for v in range(len(parent)):
        depth[v] = depth[parent[v]] + 1 if v else 0  #@ depth
        if coins[v] % 2:
            total ^= depth[v] % (d + 1)              #@ total
    count = 0
    for v in range(len(parent)):
        if coins[v]:
            own = depth[v] % (d + 1)
            goal = total ^ own                       #@ goal
            up = (own - goal) % (d + 1)              #@ goal
            if goal <= d and 0 < up <= depth[v]:
                count += 1                           #@ count
    return count                                     #@ end
`,
        js: `
function winningMoves(parent, coins, d) {
  const depth = Array(parent.length).fill(0);        //@ begin
  let total = 0, count = 0;                          //@ begin
  for (let v = 0; v < parent.length; v++) {
    depth[v] = v ? depth[parent[v]] + 1 : 0;         //@ depth
    if (coins[v] % 2) total ^= depth[v] % (d + 1);   //@ total
  }
  for (let v = 0; v < parent.length; v++) {
    if (!coins[v]) continue;
    const own = depth[v] % (d + 1), goal = total ^ own;   //@ goal
    const up = (own - goal + d + 1) % (d + 1);       //@ goal
    if (goal <= d && up > 0 && up <= depth[v]) count++;   //@ count
  }
  return count;                                      //@ end
}
`,
        java: `
class Solution {
  static int winningMoves(int[] parent, int[] coins, int d) {
    int[] depth = new int[parent.length];            //@ begin
    int total = 0, count = 0;                        //@ begin
    for (int v = 0; v < parent.length; v++) {
      depth[v] = v > 0 ? depth[parent[v]] + 1 : 0;   //@ depth
      if (coins[v] % 2 == 1) total ^= depth[v] % (d + 1);   //@ total
    }
    for (int v = 0; v < parent.length; v++) {
      if (coins[v] == 0) continue;
      int own = depth[v] % (d + 1), goal = total ^ own;   //@ goal
      int up = (own - goal + d + 1) % (d + 1);       //@ goal
      if (goal <= d && up > 0 && up <= depth[v]) count++;   //@ count
    }
    return count;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int winningMoves(const vector<int>& parent, const vector<int>& coins, int d) {
  const int n = parent.size();
  vector<int> depth(n, 0);                           //@ begin
  int total = 0, count = 0;                          //@ begin
  for (int v = 0; v < n; v++) {
    depth[v] = v ? depth[parent[v]] + 1 : 0;         //@ depth
    if (coins[v] % 2) total ^= depth[v] % (d + 1);   //@ total
  }
  for (int v = 0; v < n; v++) {
    if (coins[v] == 0) continue;
    const int own = depth[v] % (d + 1), goal = total ^ own;   //@ goal
    const int up = (own - goal + d + 1) % (d + 1);   //@ goal
    if (goal <= d && up > 0 && up <= depth[v]) count++;   //@ count
  }
  return count;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Only turns to a smaller worth', 'depth[v] % (d + 1)', 'coins[v] % 2', 'total ^= own', 'goal < own && own - goal <= depth[v]'],
    ['Takes the depth as it is', 'depth[v]', 'coins[v] % 2', 'total ^= own', 'goal < own && own - goal <= d'],
    ['Counts each point once', 'depth[v] % (d + 1)', 'coins[v] > 0', 'total ^= own', 'goal <= d && up > 0 && up <= depth[v]'],
    ['Climbs beyond the root', 'depth[v] % (d + 1)', 'coins[v] % 2', 'total ^= own', 'goal <= d && up > 0'],
    ['Divides by d instead of d + 1', 'depth[v] % d', 'coins[v] % 2', 'total ^= own', 'goal < d && up > 0 && up <= depth[v]'],
  ].map(([name, own, counts, join, good]) => ({
    name,
    js: `
function winningMoves(parent, coins, d) {
  const depth = [];
  let total = 0, count = 0;
  for (let v = 0; v < parent.length; v++) {
    depth[v] = v ? depth[parent[v]] + 1 : 0;
    const own = ${own};
    if (${counts}) ${join};
  }
  for (let v = 0; v < parent.length; v++) {
    const own = ${own}, goal = total ^ own, up = (own - goal + d + 1) % (d + 1);
    if (coins[v] && ${good}) count++;
  }
  return count;
}
`,
  })).concat([{
    name: 'Adds the depths up',
    js: `
function winningMoves(parent, coins, d) {
  const depth = [];
  let sum = 0, count = 0;
  for (let v = 0; v < parent.length; v++) {
    depth[v] = v ? depth[parent[v]] + 1 : 0;
    sum += depth[v] * coins[v];
  }
  const up = sum % (d + 1);
  for (let v = 0; v < parent.length; v++) if (coins[v] && up > 0 && up <= depth[v]) count++;
  return count;
}
`,
  }]),
  mistakes: [
    { title: 'Leaving out turns that raise the worth', text: 'With piles of stones a turn can only make a pile smaller. Here a coin worth 0 may sit at depth 3 and climb to depth 2, where it is worth 2. If this brings the total to 0, it wins like any other turn.', wrong: 'Only turns to a smaller worth', shows: { parent: [-1, 0, 1, 2], coins: [0, 0, 1, 1], d: 2 } },
    { title: 'Letting a coin climb beyond the root', text: 'The remainders tell how many lines up the right worth lies. Near the root there may be fewer lines than that. Compare the climb with the depth, not only with d.', wrong: 'Climbs beyond the root', shows: { parent: [-1, 0, 1, 2], coins: [0, 1, 0, 1], d: 3 } },
    { title: 'Forgetting that equal coins cancel out', text: 'Two coins on one point are worth nothing together, because one player can copy with the second coin what the other does with the first. So ask whether the number of coins is odd, not whether there are any.', wrong: 'Counts each point once', shows: { parent: [-1, 0], coins: [0, 2], d: 1 } },
    { title: 'Treating all coins as one pile', text: 'With a single coin the sum of the depths is right, and with d = 1 as well. With more coins a turn may not be shared between two of them, so each coin has to be reduced to its remainder before they are joined.', wrong: 'Adds the depths up', shows: { parent: [-1, 0, 1, 2], coins: [0, 1, 1, 0], d: 2 } },
  ],
  questions: [
    { q: 'Why does the shape of the tree not matter?', a: 'A coin only goes up, and there is one way up from each point. So for a coin the tree is a single way, and only its length counts. The branches come in again when whole groups of coins move together or when coins may also go down.' },
    { q: 'What if all coins of a point move together?', a: 'Then the coins are no longer independent, and with one line for each turn the game is the one with coins on a staircase: only the points at odd depth count, and the number of coins is the height of a pile.' },
    { q: 'How do I get the good turns themselves?', a: 'For each coin with a good turn you know the climb `up`. Following `parent` that many times gives the point, or you jump there in a few steps with a table of the points 1, 2, 4, 8 and so on lines above.' },
    { q: 'Can the same worth lie twice within reach?', a: 'No. Within d lines the worths are all different, because the same remainder comes back only after d + 1 lines. That is why each point with coins adds 0 or 1 to the answer, never more.' },
  ],
  related: ['coins-on-a-staircase', 'take-one-to-k-stones', 'smallest-number-that-cannot-be-reached', 'turn-the-coins', 'depth-of-a-binary-tree'],
}
