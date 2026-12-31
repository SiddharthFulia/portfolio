const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const few = (xs, last) => (xs.length > 5 ? `${xs.slice(0, 4).join(', ')} and ${xs.length - 4} more` : spoken(xs, last))
const downOf = (n, runs) => { const down = upTo(n).map(() => []); for (const [a, b] of runs) down[a].push(b); return down }
const pairs = (way) => way.slice(1).map((to, i) => [way[i], to])
const runsInCircle = (n, runs) => {
  const down = downOf(n, runs), into = Array(n).fill(0)
  for (const [, b] of runs) into[b]++
  const free = upTo(n).filter((x) => !into[x])
  for (const x of free) for (const y of down[x]) if (--into[y] === 0) free.push(y)
  return free.length < n
}
// The first sample is drawn as a mountain: the top hut above, the two huts without a run at the foot
const SLOPE = [[1.5, 0], [1.4, 1.9], [2.4, 1.1], [0.4, 3.4], [0.5, 0.7], [2.5, 2.8], [0.4, 2.4], [2.5, 3.7]]
const spots = (n, runs) => (String(runs) === '2,5,0,2,6,5,1,6,4,6,2,1,5,7,0,4,1,5,6,3,4,2' ? { pos: SLOPE } : {})
const slope = (n, runs, more = {}) => ({ nodes: upTo(n), edges: runs, ...spots(n, runs), ...more })
const huts = (xs) => `${xs.length > 1 ? 'huts' : 'hut'} ${few(xs)}`
const colours = (wins) => ({ good: upTo(wins.length).filter((x) => wins[x]), bad: upTo(wins.length).filter((x) => wins[x] === false) })
const winnersText = (list) => (list.length ? `${list.length > 1 ? 'Huts' : 'Hut'} ${few(list)} ${list.length > 1 ? 'are' : 'is'} won` : 'No hut is won')

export default {
  rank: 599,
  title: 'Move a token along arrows',
  known: ['retrograde analysis', 'kernel of a directed graph'],
  also: ['game on a directed acyclic graph', 'winning positions in a graph', 'token game', 'win and lose states on a graph'],
  level: 'medium',
  tags: ['game theory', 'graph', 'memoization', 'queue'],
  topics: ['graph-traversal', 'topological-sort'],
  about: 'Two players move one token along arrows, and whoever is stuck loses. From which points can the first one force the win?',

  task: [
    'On a mountain stand `n` huts, numbered from 0 to `n - 1`. A run `[a, b]` leads from hut `a` down to hut `b`. All runs go downhill, so nobody ever comes back to a hut.',
    'Two friends ride down on one sledge and decide in turn: at each hut the one whose turn it is chooses the next run. Whoever has to choose at a hut without a run has lost, and pulls the sledge up again.',
    'Both choose as well as possible. Return all huts from which the one who chooses first can force the win, in rising order.',
  ],
  call: {
    name: 'winningHuts',
    takes: {
      n: { type: 'int', label: 'Huts', min: 1, max: 50000, most: 8 },
      runs: { type: 'int[][]', label: 'Runs (from, down to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 12 },
    },
    gives: 'int[]',
    valid({ n, runs }) {
      if (runs.some((run) => run.length !== 2)) return 'Each run needs two huts, such as [0, 3].'
      const far = runs.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no hut ${far}. With ${n} huts the last one is ${n - 1}.`
      if (runsInCircle(n, runs)) return 'These runs lead round in a circle. All runs go downhill, so that cannot be.'
    },
  },
  examples: [
    { in: { n: 8, runs: [[2, 5], [0, 2], [6, 5], [1, 6], [4, 6], [2, 1], [5, 7], [0, 4], [1, 5], [6, 3], [4, 2]] }, out: [0, 2, 5, 6], why: 'From 5 and 6 one run leads to a hut without a run. From 1 both runs lead to them, so 1 is lost. That is why 2 is won: it can send the other one to 1.' },
    { in: { n: 5, runs: [[3, 0], [0, 4], [4, 1], [1, 2]] }, out: [0, 1], why: 'Here nobody has a choice. From 3 the sledge comes to 0, 4, 1 and 2 after four runs, and then the first is stuck. From 0 and from 1 it is the second.' },
    { in: { n: 3, runs: [] }, out: [], why: 'There is no run at all, so whoever has to choose has lost at once.' },
  ],
  limits: [
    { is: '1 to 50,000 huts', so: 'Playing all ways from each hut takes far too long. Each hut should get its answer once.' },
    { is: '0 to 100,000 runs', so: 'Every run may be looked at a few times, but not once for each way that leads over it.' },
  ],
  hints: [
    'Begin at the foot of the mountain. Which huts are lost without any thinking?',
    'A hut is won if one run leads to a lost hut. What must be true of all its runs if it is lost?',
    'Can you say of a hut that it is lost before you know about all the huts below it? And that it is won?',
  ],
  asks: {
    views: { slope: { type: 'graph', label: 'huts and the runs between them', directed: true } },
    *steps({ n, runs }) {
      const draw = (say, vars = {}, tone = {}, paths = {}) => ({ say, vars, slope: slope(n, runs, { tone, paths }) })
      yield draw('Eight huts on a mountain. An arrow is a run, and all of them go down. At each hut the one whose turn it is chooses the next run.')
      yield draw('No run leads on from 3 and 7. Whoever has to choose there has lost.', {}, { bad: [3, 7] })
      yield draw('Say they begin at 0. The first chooses the run to 2, the second the one to 1. Now it is the turn of the first again.', {}, { now: [1], pair: [0, 2] }, { good: [[0, 2]], pair: [[2, 1]] })
      yield draw('The first is stuck between two bad runs: from 6 the second rides to 3, from 5 to 7. Each time the first has lost.', {}, { now: [1], bad: [3, 7] }, { good: [[1, 6], [1, 5]], pair: [[6, 3], [5, 7]] })
      yield draw('With another first run the first wins from 0. So 0 belongs to the answer, together with 2, 5 and 6.', {}, { good: [0, 2, 5, 6], bad: [1, 3, 4, 7] })
    },
  },
  cases: [
    { name: 'One hut', in: { n: 1, runs: [] } },
    { name: 'One run', in: { n: 2, runs: [[1, 0]] } },
    { name: 'A short and a long way down', in: { n: 4, runs: [[0, 1], [1, 2], [2, 3], [0, 3]] } },
    { name: 'All runs lead to won huts', in: { n: 6, runs: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 5]] } },
    { name: 'One good run among bad ones', in: { n: 7, runs: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [6, 0]] } },
    { name: 'The longer way is the better one', in: { n: 6, runs: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]] } },
    { name: 'The same run twice', in: { n: 4, runs: [[3, 2], [3, 2], [2, 1], [3, 0], [0, 1]] } },
    { name: 'A run past every hut', in: { n: 6, runs: [[0, 5], [0, 4], [0, 3], [0, 2], [0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] } },
    { name: 'The good run is known late', in: { n: 7, runs: [[0, 1], [1, 2], [2, 4], [1, 3], [3, 5], [5, 6]] } },
    { name: 'Two good runs and one more fork', in: { n: 8, runs: [[7, 0], [0, 1], [1, 2], [1, 3], [0, 4], [4, 5], [5, 6]] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 8)) {
    // Runs lead from the right to the left in a hidden order
    const order = r.shuffle(upTo(n)), m = n < 2 ? 0 : n > 8 ? 2 * n : r.int(0, 12), near = n > 8 ? 60 : 8
    return { n, runs: r.list(m, () => { const i = r.int(1, n - 1); return [order[i], order[r.int(Math.max(0, i - near), i - 1)]] }) }
  },
  // A slope of up to 4,000 huts one below the other, and all others stand above its foot
  worst(n) {
    const long = Math.min(n, 4000), runs = []
    for (let i = long - 1; i > 0; i--) runs.push([i - 1, i])
    for (let i = long; i < n; i++) runs.push([i, long - 1 - (i % 9 === 0 ? 1 : 0)])
    for (let k = 0; n > 3 && runs.length < 2 * n; k++) {
      const from = k % n
      if (from < long - 1) runs.push([from, Math.min(long - 1, from + 2)])
      else if (from >= long) runs.push([from, long - 1 - (k % 40)])
    }
    return { n, runs }
  },

  approaches: [
    {
      id: 'ride-every-way',
      name: 'Ride down every way',
      time: 'O(2ⁿ)', space: 'O(n + m)',
      cost: 'n is the number of huts, m the number of runs. Below each fork everything is looked at once for each branch, so forks one below the other double the work each time.',
      idea: [
        'A hut is **won** if the one who has to choose there can force the win, otherwise it is **lost**.',
        'Stand at a hut and try its runs one after the other. Does the run lead to a hut that is lost for the other one? Then take it, and this hut is won. If no run does, this hut is lost. That is the case in particular where there is no run at all.',
        'Whether the next hut is won or lost is the same question, a little further down. So the function calls itself. It is asked for each hut in turn.',
      ],
      right: 'All runs go down, so every ride ends at a hut without a run, and there the answer is certain. A step further up all runs are tried: one that leads to a lost hut is enough for the win, and only if there is none the hut is lost. So the answers are right from the foot to the top.',
      use: 'For small mountains, and to see where work is done twice: a hut below several others is worked out anew for each way to it.',
      views: { slope: { type: 'graph', label: 'number at a hut: how often it was looked at', directed: true } },
      *steps({ n, runs }) {
        const down = downOf(n, runs), wins = [], looks = Array(n).fill(0), inside = [], way = []
        const total = (xs) => xs.reduce((a, b) => a + b, 0)
        const draw = (at, say, now = way, paths = { now: pairs(way) }) => ({ at, say, vars: { looks: total(looks) }, slope: slope(n, runs, { notes: Object.fromEntries(upTo(n).filter((x) => looks[x]).map((x) => [x, looks[x]])), tone: { ...colours(wins), now }, paths }) })
        yield draw('begin', 'Ask for each hut in turn: can the one who chooses here force the win? looks counts how many huts the program looks at for that.')
        function* visit(hut) {
          way.push(hut)
          if (wins[hut] !== undefined) {
            inside[hut].forEach((k, x) => { looks[x] += k })
            const again = total(inside[hut]), text = `${hut} is ${wins[hut] ? 'won' : 'lost'}, we know that.`
            yield draw(way.length > 1 ? 'try' : 'begin', way.length > 1
              ? `From ${way.at(-2)} to ${hut}. ${text} But the program has kept nothing in mind, and looks at ${again === 1 ? 'the hut' : `${again} huts`} once more.`
              : `Now ${hut} is asked itself. ${text} The program looks at ${again === 1 ? 'one hut' : `${again} huts`} once more.`)
            way.pop()
            return wins[hut]
          }
          const before = [...looks]
          looks[hut]++
          let good = null
          for (const to of down[hut]) if (!(yield* visit(to))) { good = to; break }
          wins[hut] = good !== null
          yield draw(good !== null ? ['try', 'won'] : 'lost', good !== null
            ? `${hut}: the run to ${good} sends the other one to a lost hut. So ${hut} is won, and no other run has to be tried.`
            : down[hut].length ? `${hut}: ${down[hut].length > 1 ? `all runs lead to won huts, ${few([...new Set(down[hut])])}` : `the only run leads to ${down[hut][0]}, a won hut`}. Whatever you choose, the other one wins. So ${hut} is lost.` : `${way.length > 1 ? `The ride goes ${few(way)}. ` : ''}No run leads on from ${hut}. Whoever has to choose here has lost.`, way, { now: pairs(way), ...(good !== null ? { good: [[hut, good]] } : {}) })
          way.pop()
          inside[hut] = looks.map((k, x) => k - before[x])
          return wins[hut]
        }
        for (let hut = 0; hut < n; hut++) yield* visit(hut)
        const answer = upTo(n).filter((x) => wins[x])
        yield draw('begin', `${winnersText(answer)}. The program looked ${total(looks)} times at a hut, and there are only ${n}.`, [])
        return answer
      },
      code: {
        python: `
def winning_huts(n, runs):
    down = [[] for _ in range(n)]
    for a, b in runs:
        down[a].append(b)

    def wins(hut):
        for to in down[hut]:                           #@ try
            if not wins(to):
                return True                            #@ won
        return False                                   #@ lost

    return [hut for hut in range(n) if wins(hut)]      #@ begin
`,
        js: `
function winningHuts(n, runs) {
  const down = Array.from({ length: n }, () => []);
  for (const [a, b] of runs) down[a].push(b);

  function wins(hut) {
    for (const to of down[hut]) {                      //@ try
      if (!wins(to)) return true;                      //@ won
    }
    return false;                                      //@ lost
  }

  const answer = [];
  for (let hut = 0; hut < n; hut++) {
    if (wins(hut)) answer.push(hut);                   //@ begin
  }
  return answer;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> down;

  static boolean wins(int hut) {
    for (int to : down.get(hut)) {                     //@ try
      if (!wins(to)) return true;                      //@ won
    }
    return false;                                      //@ lost
  }

  static int[] winningHuts(int n, int[][] runs) {
    down = new ArrayList<>();
    for (int i = 0; i < n; i++) down.add(new ArrayList<>());
    for (int[] run : runs) down.get(run[0]).add(run[1]);

    List<Integer> answer = new ArrayList<>();
    for (int hut = 0; hut < n; hut++) {
      if (wins(hut)) answer.add(hut);                  //@ begin
    }
    return answer.stream().mapToInt(Integer::intValue).toArray();
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool wins(const vector<vector<int>>& down, int hut) {
  for (int to : down[hut]) {                           //@ try
    if (!wins(down, to)) return true;                  //@ won
  }
  return false;                                        //@ lost
}

vector<int> winningHuts(int n, const vector<vector<int>>& runs) {
  vector<vector<int>> down(n);
  for (const auto& run : runs) down[run[0]].push_back(run[1]);

  vector<int> answer;
  for (int hut = 0; hut < n; hut++) {
    if (wins(down, hut)) answer.push_back(hut);        //@ begin
  }
  return answer;
}
`,
      },
    },
    {
      id: 'a-sign-at-each-hut',
      name: 'Put up a sign at each hut',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each hut gets its sign once. For that each of its runs is looked at once at most, so together there are no more than n + m steps.',
      idea: [
        'Whether a hut is won depends only on what lies below it. It does not matter how the sledge got there, or which of the two sits in front. So one answer for each hut is enough.',
        'Before a hut is left, put up a sign: won or lost. Whoever comes by later reads it and does not ride down again.',
        'Everything else stays as it was: ask below first, then decide.',
      ],
      right: 'The rules are the same for both, and the runs from a hut are always the same. So two visits at the same hut must have the same result, and the sign tells it. It is put up only after enough huts below have signs themselves.',
      use: 'The usual way, with the least to write. On long slopes the function calls itself very deep, in Python that ends after about 1,000 huts. Then work from the foot upwards.',
      views: { slope: { type: 'graph', label: 'the sign at each hut', directed: true }, asked: { type: 'stack', label: 'huts that wait for a sign' } },
      *steps({ n, runs }) {
        const down = downOf(n, runs), wins = [], asked = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, slope: slope(n, runs, { notes: Object.fromEntries(upTo(n).filter((x) => wins[x] !== undefined).map((x) => [x, wins[x] ? 'won' : 'lost'])), tone: { ...colours(wins), kept: asked, ...tone }, paths }), asked: { cells: asked } })
        yield draw('begin', 'No hut has a sign yet. Go through the huts in turn, and put up a sign at each one: won or lost.')
        function* visit(hut) {
          asked.push(hut)
          let good = null, before = null
          for (const to of down[hut]) {
            if (wins[to] === undefined) {
              yield draw('try', before === null ? `Is ${hut} won? That depends on ${to}, and there is no sign yet. So ask there first.` : `The run from ${hut} to ${before} is no good. Next comes ${to}, and there is no sign yet. So ask there first.`, { hut }, { now: [hut] }, { now: [[hut, to]] })
              yield* visit(to)
            } else yield draw('try', `From ${hut} look down to ${to}: the sign says ${wins[to] ? 'won, so this run is no good' : 'lost. That is what we need'}. Nobody has to ride there.`, { hut }, { now: [hut] }, { now: [[hut, to]] })
            if (!wins[to]) { good = to; break }
            before = to
          }
          wins[hut] = good !== null
          asked.pop()
          yield draw(good !== null ? ['try', 'sign'] : 'sign', good !== null
            ? `The run from ${hut} to ${good} leads to a lost hut. Put up the sign at ${hut}: won.`
            : down[hut].length ? `Every run from ${hut} leads to a won hut. Put up the sign at ${hut}: lost.` : `No run leads on from ${hut}. Put up the sign: lost.`, { hut }, { now: [hut] }, good !== null ? { good: [[hut, good]] } : { bad: down[hut].map((to) => [hut, to]) })
        }
        for (let hut = 0; hut < n; hut++) if (wins[hut] === undefined) yield* visit(hut)
        const answer = upTo(n).filter((x) => wins[x])
        yield draw('end', `Every hut has a sign. ${winnersText(answer)}. That is the answer.`)
        return answer
      },
      code: {
        python: `
def winning_huts(n, runs):
    down = [[] for _ in range(n)]
    for a, b in runs:
        down[a].append(b)
    sign = [None] * n                                  #@ begin

    def wins(hut):
        if sign[hut] is None:
            good = False
            for to in down[hut]:                       #@ try
                if not wins(to):                       #@ try
                    good = True
                    break
            sign[hut] = good                           #@ sign
        return sign[hut]

    return [hut for hut in range(n) if wins(hut)]      #@ end
`,
        js: `
function winningHuts(n, runs) {
  const down = Array.from({ length: n }, () => []);
  for (const [a, b] of runs) down[a].push(b);
  const sign = Array(n).fill(null);                    //@ begin

  function wins(hut) {
    if (sign[hut] !== null) return sign[hut];
    let good = false;
    for (const to of down[hut]) {                      //@ try
      if (!wins(to)) {                                 //@ try
        good = true;
        break;
      }
    }
    sign[hut] = good;                                  //@ sign
    return good;
  }

  const answer = [];
  for (let hut = 0; hut < n; hut++) if (wins(hut)) answer.push(hut);
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> down;
  static Boolean[] sign;

  static boolean wins(int hut) {
    if (sign[hut] != null) return sign[hut];
    boolean good = false;
    for (int to : down.get(hut)) {                     //@ try
      if (!wins(to)) {                                 //@ try
        good = true;
        break;
      }
    }
    sign[hut] = good;                                  //@ sign
    return good;
  }

  static int[] winningHuts(int n, int[][] runs) {
    down = new ArrayList<>();
    for (int i = 0; i < n; i++) down.add(new ArrayList<>());
    for (int[] run : runs) down.get(run[0]).add(run[1]);
    sign = new Boolean[n];                             //@ begin

    List<Integer> answer = new ArrayList<>();
    for (int hut = 0; hut < n; hut++) if (wins(hut)) answer.add(hut);
    return answer.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

// sign: -1 not known yet, 0 lost, 1 won
bool wins(const vector<vector<int>>& down, vector<int>& sign, int hut) {
  if (sign[hut] >= 0) return sign[hut] == 1;
  bool good = false;
  for (int to : down[hut]) {                           //@ try
    if (!wins(down, sign, to)) {                       //@ try
      good = true;
      break;
    }
  }
  sign[hut] = good ? 1 : 0;                            //@ sign
  return good;
}

vector<int> winningHuts(int n, const vector<vector<int>>& runs) {
  vector<vector<int>> down(n);
  for (const auto& run : runs) down[run[0]].push_back(run[1]);
  vector<int> sign(n, -1);                             //@ begin

  vector<int> answer;
  for (int hut = 0; hut < n; hut++) {
    if (wins(down, sign, hut)) answer.push_back(hut);
  }
  return answer;                                       //@ end
}
`,
      },
    },
    {
      id: 'from-the-foot-upwards',
      name: 'Send the news up from the foot',
      time: 'O(n + m)', space: 'O(n + m)',
      cost: 'Each hut stands in the queue once at most, and then each run that leads to it is looked at once.',
      idea: [
        'The huts without a run are lost, that is certain. From there the news goes **up** the runs, to the huts that lie directly above.',
        'News that a hut is **lost** settles the hut above it at once: it is won, because one good run is enough.',
        'News that a hut is **won** only spoils one run for the hut above. So each hut counts how many of its runs are still open. When the last one is spoiled, the hut is lost, and it sends that news up in turn.',
      ],
      right: 'A hut is called won only if a run to a lost hut is known, and lost only if all its runs lead to won huts. So no wrong news arises. And as no way leads in a circle, each hut gets its news some time: at the latest when all huts below it have theirs.',
      use: 'For long slopes, because nothing calls itself. The method also works if there are circles: huts that never get news are neither won nor lost, and the ride goes on for ever. Tables for the endgame in chess are made this way.',
      views: { slope: { type: 'graph', label: 'number at a hut: runs that are still open', directed: true }, news: { type: 'queue', label: 'huts whose news goes up next' } },
      *steps({ n, runs }) {
        const down = downOf(n, runs), up = downOf(n, runs.map(([a, b]) => [b, a])), open = down.map((list) => list.length), wins = [], news = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, slope: slope(n, runs, { notes: Object.fromEntries(upTo(n).map((x) => [x, wins[x] === undefined ? open[x] : wins[x] ? 'won' : 'lost'])), tone: { ...colours(wins), ...tone }, paths }), news: { cells: news } })
        for (let x = 0; x < n; x++) if (!open[x]) { wins[x] = false; news.push(x) }
        yield draw('begin', `No run leads on from ${huts(news)}, so ${news.length > 1 ? 'they are' : 'it is'} lost. ${n === news.length ? 'That is all there is.' : 'The others show how many of their runs are still open.'}`, {}, { now: news })
        while (news.length) {
          const hut = news.shift(), above = [...new Set(up[hut])], waiting = above.filter((x) => wins[x] === undefined), fresh = []
          for (const x of up[hut]) {
            if (wins[x]) continue
            if (!wins[hut]) { wins[x] = true; fresh.push(x) } else if (--open[x] === 0) { wins[x] = false; fresh.push(x) }
          }
          news.push(...fresh)
          const still = waiting.filter((x) => !fresh.includes(x))
          const paths = { now: waiting.map((x) => [x, hut]) }
          if (!waiting.length) yield draw('take', `${hut} is ${wins[hut] ? 'won' : 'lost'}. ${above.length ? `Above it ${above.length > 1 ? 'all huts have' : `${above[0]} has`} an answer already` : 'No run leads to it from above'}, so there is nobody to tell.`, { hut }, { now: [hut] })
          else if (!wins[hut]) yield draw(['take', 'won'], `${hut} is lost. From ${huts(waiting)} a run leads there, and one good run is enough. So ${few(waiting)} ${waiting.length > 1 ? 'are' : 'is'} won.`, { hut }, { now: [hut] }, paths)
          else yield draw(fresh.length ? ['take', 'count', 'lost'] : ['take', 'count'], `${hut} is won, so the run there from ${huts(waiting)} is spoiled. ${still.length ? `${few(still)} still ${still.length > 1 ? 'have' : 'has'} an open run. ` : ''}${fresh.length ? `${few(fresh)} ${fresh.length > 1 ? 'have none left and are' : 'has none left and is'} lost.` : ''}`.trim(), { hut }, { now: [hut] }, paths)
        }
        const answer = upTo(n).filter((x) => wins[x])
        yield draw('end', `There is no more news. ${winnersText(answer)}. That is the answer.`)
        return answer
      },
      code: {
        python: `
from collections import deque

def winning_huts(n, runs):
    up = [[] for _ in range(n)]
    still_open = [0] * n
    for a, b in runs:
        up[b].append(a)
        still_open[a] += 1

    won = [False] * n
    news = deque(hut for hut in range(n) if still_open[hut] == 0)   #@ begin
    while news:
        hut = news.popleft()                           #@ take
        for above in up[hut]:
            if won[above]:
                continue
            if not won[hut]:
                won[above] = True                      #@ won
                news.append(above)
            else:
                still_open[above] -= 1                 #@ count
                if still_open[above] == 0:
                    news.append(above)                 #@ lost
    return [hut for hut in range(n) if won[hut]]       #@ end
`,
        js: `
function winningHuts(n, runs) {
  const up = Array.from({ length: n }, () => []);
  const stillOpen = Array(n).fill(0);
  for (const [a, b] of runs) {
    up[b].push(a);
    stillOpen[a]++;
  }

  const won = Array(n).fill(false), news = [], answer = [];
  for (let hut = 0; hut < n; hut++) if (stillOpen[hut] === 0) news.push(hut);   //@ begin
  for (let i = 0; i < news.length; i++) {
    const hut = news[i];                               //@ take
    for (const above of up[hut]) {
      if (won[above]) continue;
      if (!won[hut]) {
        won[above] = true;                             //@ won
        news.push(above);
      } else if (--stillOpen[above] === 0) {           //@ count
        news.push(above);                              //@ lost
      }
    }
  }
  for (let hut = 0; hut < n; hut++) if (won[hut]) answer.push(hut);
  return answer;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] winningHuts(int n, int[][] runs) {
    List<List<Integer>> up = new ArrayList<>();
    for (int i = 0; i < n; i++) up.add(new ArrayList<>());
    int[] stillOpen = new int[n];
    for (int[] run : runs) {
      up.get(run[1]).add(run[0]);
      stillOpen[run[0]]++;
    }

    boolean[] won = new boolean[n];
    Queue<Integer> news = new ArrayDeque<>();
    for (int hut = 0; hut < n; hut++) if (stillOpen[hut] == 0) news.add(hut);   //@ begin
    while (!news.isEmpty()) {
      int hut = news.poll();                           //@ take
      for (int above : up.get(hut)) {
        if (won[above]) continue;
        if (!won[hut]) {
          won[above] = true;                           //@ won
          news.add(above);
        } else if (--stillOpen[above] == 0) {          //@ count
          news.add(above);                             //@ lost
        }
      }
    }
    List<Integer> answer = new ArrayList<>();
    for (int hut = 0; hut < n; hut++) if (won[hut]) answer.add(hut);
    return answer.stream().mapToInt(Integer::intValue).toArray();   //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> winningHuts(int n, const vector<vector<int>>& runs) {
  vector<vector<int>> up(n);
  vector<int> stillOpen(n, 0);
  for (const auto& run : runs) {
    up[run[1]].push_back(run[0]);
    stillOpen[run[0]]++;
  }

  vector<bool> won(n, false);
  queue<int> news;
  for (int hut = 0; hut < n; hut++) if (stillOpen[hut] == 0) news.push(hut);   //@ begin
  while (!news.empty()) {
    int hut = news.front();                            //@ take
    news.pop();
    for (int above : up[hut]) {
      if (won[above]) continue;
      if (!won[hut]) {
        won[above] = true;                             //@ won
        news.push(above);
      } else if (--stillOpen[above] == 0) {            //@ count
        news.push(above);                              //@ lost
      }
    }
  }
  vector<int> answer;
  for (int hut = 0; hut < n; hut++) if (won[hut]) answer.push_back(hut);
  return answer;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Looks only one run ahead',
      js: `
function winningHuts(n, runs) {
  const hasRun = Array(n).fill(false), won = Array(n).fill(false);
  for (const [a] of runs) hasRun[a] = true;
  for (const [a, b] of runs) if (!hasRun[b]) won[a] = true;
  return won.flatMap((x, hut) => (x ? [hut] : []));
}
`,
    },
    {
      name: 'Counts the runs on the longest way down',
      js: `
function winningHuts(n, runs) {
  const down = Array.from({ length: n }, () => []), known = Array(n).fill(null);
  for (const [a, b] of runs) down[a].push(b);
  const far = (hut) => {
    if (known[hut] === null) known[hut] = down[hut].reduce((most, to) => Math.max(most, 1 + far(to)), 0);
    return known[hut];
  };
  return known.map((_, hut) => hut).filter((hut) => far(hut) % 2 === 1);
}
`,
    },
    {
      name: 'Counts the runs on the shortest way down',
      js: `
function winningHuts(n, runs) {
  const down = Array.from({ length: n }, () => []), known = Array(n).fill(null);
  for (const [a, b] of runs) down[a].push(b);
  const near = (hut) => {
    if (known[hut] === null) known[hut] = down[hut].length ? 1 + down[hut].reduce((least, to) => Math.min(least, near(to)), Infinity) : 0;
    return known[hut];
  };
  return known.map((_, hut) => hut).filter((hut) => near(hut) % 2 === 1);
}
`,
    },
    {
      name: 'Calls a hut won only if all its runs are good',
      js: `
function winningHuts(n, runs) {
  const down = Array.from({ length: n }, () => []), known = Array(n).fill(null);
  for (const [a, b] of runs) down[a].push(b);
  const wins = (hut) => {
    if (known[hut] === null) known[hut] = down[hut].length > 0 && down[hut].every((to) => !wins(to));
    return known[hut];
  };
  return known.map((_, hut) => hut).filter((hut) => wins(hut));
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only one run ahead', text: 'A run to a hut without a run wins at once. But there are other wins too: a hut from which all runs lead to won huts is just as lost, and whoever can send the other one there wins as well, only a little later.', wrong: 'Looks only one run ahead', shows: { n: 5, runs: [[3, 0], [0, 4], [4, 1], [1, 2]] } },
    { title: 'Counting along one way', text: 'Whether the longest way has an odd number of runs would decide if both had to ride along it. But they choose, and the one who would lose on the long way takes another one.', wrong: 'Counts the runs on the longest way down', shows: { n: 4, runs: [[0, 1], [1, 2], [0, 3]] } },
    { title: 'Trusting the shortest way', text: 'The shortest way down is no better. If it has an even number of runs, the first one is not forced to take it, and may have a longer one that suits better.', wrong: 'Counts the runs on the shortest way down', shows: { n: 6, runs: [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]] } },
    { title: 'Mixing up one and all', text: 'For a win **one** run to a lost hut is enough, the bad ones are left alone. For a loss **every** run has to lead to a won hut. If both rules ask for all, or both for one, the result is wrong.', wrong: 'Calls a hut won only if all its runs are good', shows: { n: 4, runs: [[0, 1], [0, 2], [1, 3]] } },
  ],
  questions: [
    { q: 'What changes if the runs could lead in a circle?', a: 'Then there is a third result: nobody can force a win, and the ride goes on for ever. The solution that sends news up from the foot still works. The huts that never get news are these. The one that calls itself would never come to an end.' },
    { q: 'What if the one who is stuck wins?', a: 'Turn round what is certain at the foot: the huts without a run are won then. All other rules stay the same.' },
    { q: 'How do I know which run to choose?', a: 'Look at the signs of the huts below and take a run to a lost one. From a won hut there is always at least one. From a lost hut all runs are equally bad, so choose one where the other one may go wrong.' },
    { q: 'What do games with piles have to do with this?', a: 'Draw a hut for each pile that can come up and an arrow for each allowed move. Then a game with one pile is a ride down this mountain. The rule about won and lost is the same, only the arrows are not written in a list but follow from the rules.' },
    { q: 'Can I number the huts from the foot to the top instead?', a: 'Yes. Put them in an order in which every run leads to a hut that came earlier, then one pass is enough. With such an order you need neither a function that calls itself nor a count of open runs.' },
  ],
  related: ['longest-way-through-arrows', 'value-of-a-game-tree', 'take-a-square-number'],
}
