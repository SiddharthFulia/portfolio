const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const logsOf = (k) => (k === 1 ? '1 log' : `${k} logs`)
const placesOf = (xs) => (xs.length === 1 ? `place ${xs[0]}` : `places ${sayAll(xs)}`)
const kidsOf = (down) => down.map((_, i) => upTo(down.length).filter((j) => down[j] === i))
// How many steps each place is away from the goal, and undefined for places whose water does not pass it
const heights = (down, goal) => { const up = []; up[goal] = 0; down.forEach((d, v) => { if (v > goal && up[d] !== undefined) up[v] = up[d] + 1 }); return up }
const river = (down, now, tone = {}) => ({ cells: upTo(down.length), kids: kidsOf(down), root: 0, notes: Object.fromEntries(now.map((k, v) => [v, String(k)])), tone })
const outside = (down, up) => upTo(down.length).filter((v) => up[v] === undefined)
const RIVER = { type: 'tree', label: 'the places, and how many logs lie there' }
const joined = (xs) => xs.reduce((a, b) => a ^ b, 0)

export default {
  rank: 23044,
  title: 'Logs on a river while their numbers change',
  known: ['staircase Nim', 'Fenwick tree'],
  also: ['logs on a river while their numbers change', 'staircase Nim on subtrees with updates', 'Euler tour and xor by depth parity', 'Nim with a limit on a rooted tree', 'subtree queries with point updates'],
  level: 'very hard',
  sections: ['tree-techniques', 'range-queries'],
  parts: { games: 'positions', 'tree-techniques': 'subtrees' },
  tags: ['game theory', 'tree', 'fenwick tree', 'depth-first search', 'remainders'],
  topics: ['trees', 'fenwick-trees'],
  about: 'Logs float down a river with many arms, some in each turn. The heaps change all the time. Who wins if only the water above one place is played?',

  task: [
    'Timber floats down a river with many arms. The places along it have the numbers from 0, and place 0 is the mouth. From place v the water flows on to place `down[v]`, which has a smaller number. For the mouth it is −1. At place v lie `logs[v]` logs.',
    'Two raftsmen know a game for that. They agree on a place as the **goal**, and only the places whose water flows through the goal count. In a turn a player takes between 1 and `limit` logs from **one** place above the goal and lets them float to the next place downstream. Logs that have reached the goal stay there. Whoever cannot move loses.',
    'Go through `steps` in order. `[v, x]` with x of 0 or more means that from now on exactly x logs lie at place v. `[v, -1]` is a question: would the player who begins win with v as the goal, if both play as well as they can? No log really moves. Return the answers in a list.',
  ],
  call: {
    name: 'canWin',
    takes: {
      down: { type: 'int[]', label: 'Next place downstream', min: -1, max: 99998, least: 1, upTo: 100000, most: 9 },
      logs: { type: 'int[]', label: 'Logs at each place', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 9 },
      limit: { type: 'int', label: 'Most logs in a turn', min: 1, max: 1000000000, most: 9999 },
      steps: { type: 'int[][]', label: 'Steps (place, logs or -1)', min: -1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
    },
    gives: 'bool[]',
    valid({ down, logs, steps }) {
      if (down.length !== logs.length) return 'Each place needs a number of logs.'
      if (down[0] !== -1 || down.some((d, v) => v && (d < 0 || d >= v))) return 'Place 0 flows to -1, every other one to a place with a smaller number.'
      if (steps.some((s) => s.length !== 2 || s[0] < 0 || s[0] >= down.length)) return 'Each step needs a place and a number of logs, or -1 for a question.'
    },
  },
  examples: [
    { in: { down: [-1, 0, 0, 1, 1, 3, 2], logs: [2, 3, 1, 2, 3, 1, 1], limit: 2, steps: [[0, -1], [1, -1], [4, 2], [1, -1], [0, -1]] }, out: [false, true, false, false], why: 'With goal 1 the beginner takes both logs away from place 3, and the 3 logs at place 4 are a full round for two players. With 2 logs at place 4 the other one copies him there. For goal 0 that change makes no difference.' },
    { in: { down: [-1, 0, 1, 2], logs: [0, 9, 1, 8], limit: 3, steps: [[1, -1], [2, -1], [0, -1]] }, out: [true, false, true], why: 'Everything lies in one row. For goal 2 only the 8 logs at place 3 count. Whatever somebody takes there, the other one fills it up to 4.' },
    { in: { down: [-1], logs: [6], limit: 4, steps: [[0, -1], [0, 2], [0, -1]] }, out: [false, false], why: 'No place lies above the goal. The logs are there already, so the one who begins cannot move.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'They may form one long river, so a function that calls itself for each place goes too deep.' },
    { is: '1 to 100,000 steps', so: 'Questions and changes come in any mixture. Walking through all the water above the goal for each question takes billions of steps.' },
    { is: 'Logs and limit up to 1,000,000,000', so: 'The logs cannot be followed one by one. limit + 1 still fits into 32 bits.' },
  ],
  hints: [
    'Take a single place right above the goal first, with n logs on it and up to `limit` in each turn. For which n does the one who begins lose?',
    'Now a place two steps above the goal. Somebody lets logs float from there to the next place. Can the other one undo the effect at once? So which places matter at all, and how are they joined?',
    'Seen from another goal, other places matter: those whose distance to it is odd. Compare the distances to the mouth instead, they never change. And give the places an order in which everything above a goal stands side by side.',
  ],
  asks: {
    views: { river: RIVER },
    *steps({ down, logs, limit, steps }) {
      const draw = (now, goal, tone = {}) => river(down, now, { ...(goal === undefined ? {} : { now: [goal], gone: outside(down, heights(down, goal)) }), ...tone })
      yield { say: 'A river with seven places. Place 0 at the top of the drawing is the mouth. Below each place stands its number of logs.', river: draw(logs) }
      yield { say: `The goal is place 1. Only the water that flows through it counts: places 3, 4 and 5.`, river: draw(logs, 1) }
      yield { say: `In a turn 1 to ${limit} logs float one place on. The first player brings both logs from place 3 to the goal.`, river: draw([2, 5, 1, 0, 3, 1, 1], 1, { pair: [3] }) }
      yield { say: 'Now the second player has to begin with the 3 logs at place 4, or move the single log at 5. Both can be answered.', river: draw([2, 5, 1, 0, 3, 1, 1], 1, { pair: [4, 5] }) }
      yield { say: 'So the answer for goal 1 is true. No log has really moved.', river: draw(logs, 1) }
      const then = logs.map((k, v) => (v === steps[2][0] ? steps[2][1] : k))
      yield { say: 'The step [4, 2] is a change: from now on 2 logs lie at place 4. The next question for goal 1 gets another answer.', river: draw(then, 1, { pair: [4] }) }
    },
  },
  hidden: [
    { name: 'One question, nothing above', in: { down: [-1, 0, 1], logs: [4, 4, 4], limit: 2, steps: [[2, -1]] }, breaks: 'Counting the logs at the goal itself. They have arrived, and nothing lies above place 2, so the first player cannot move.' },
    { name: 'One arm above the mouth', in: { down: [-1, 0], logs: [7, 5], limit: 4, steps: [[0, -1], [1, -1], [1, 4], [0, -1]] }, breaks: 'Counting with limit instead of limit + 1. Five logs with up to 4 in a turn are lost, whatever the first player takes, and 4 logs are won.', catches: ['Takes the remainder by the limit', 'Leaves out the remainder'] },
    { name: 'A goal in the middle', in: { down: [-1, 0, 1, 2, 3], logs: [0, 1, 2, 3, 4], limit: 9, steps: [[1, -1], [2, 0], [1, -1], [4, 0], [1, -1], [0, -1]] }, breaks: 'Counting the distance from the mouth. For goal 1 the places 2 and 4 matter, for the mouth 1 and 3.', catches: ['Measures the distance to the mouth'] },
    { name: 'Logs two steps above', in: { down: [-1, 0, 1, 2, 2], logs: [8, 0, 5, 0, 0], limit: 5, steps: [[0, -1], [1, -1]] }, breaks: 'Taking all logs above the goal into account. Those at place 2 are an even way from the mouth, and each move with them is answered at once.', catches: ['Joins all places above the goal'] },
    { name: 'Two arms with the same rest', in: { down: [-1, 0, 0, 0], logs: [0, 10, 3, 7], limit: 6, steps: [[0, -1], [3, 8], [0, -1]] }, breaks: 'Adding up what is left at each place. 10 and 3 logs both leave 3 and cancel out, and 7 logs are a full round.', catches: ['Wins as soon as anything is left'] },
    { name: 'A change by one full round', in: { down: [-1, 0, 1, 0], logs: [1, 6, 1, 2], limit: 3, steps: [[0, -1], [1, 10], [0, -1], [3, 6], [0, -1], [3, 5], [0, -1]] }, breaks: 'Comparing the numbers themselves after a change. 6, 10 and 2 all leave 2, only 5 leaves something else.', catches: ['Leaves out the remainder'] },
    { name: 'The same place changed again and again', in: { down: [-1, 0, 1, 1], logs: [0, 0, 3, 3], limit: 2, steps: [[2, 1], [2, 2], [1, -1], [3, 5], [1, -1], [2, 0], [3, 0], [1, -1]] }, breaks: 'Adding a change to what was counted before. The new number takes the place of the old one, and a place can become empty.' },
    { name: 'Largest numbers', size: 5, make: (r, n) => ({ down: [-1, 0, 0, 2, 3, ...upTo(n - 5).map(() => 0)], logs: [1000000000, 1000000000, 999999999, 0, 1000000000, ...upTo(n - 5).map(() => 0)], limit: 1000000000, steps: [[0, -1], [0, 1000000000], [2, 0], [0, -1], [3, -1]] }), want: () => [true, false, true], breaks: 'A limit as large as the heaps, where the remainder takes nothing off. Whoever plays it through has a billion moves at the start.', catches: ['Takes the remainder by the limit', 'play-every-question'] },
    { name: 'A small river by chance', size: 60, make: 'random', breaks: 'Playing through the positions. The logs of a few dozen places can lie in more ways than any memory holds.', catches: ['play-every-question'] },
    { name: 'One long river', size: 100000, make: (r, n) => ({ down: upTo(n).map((v) => v - 1), logs: r.ints(n, 0, 1000000000), limit: 6, steps: r.list(n, (i) => (i % 2 ? [r.int(0, n - 1), r.int(0, 1000000000)] : [r.int(0, Math.max(0, (n >> 3) - 1)), -1])) }), breaks: 'Walking up the water for each question, or changing something at every place downstream for each change. Both ways are up to 100,000 places long.', catches: ['play-every-question', 'walk-up-the-water'] },
    { name: 'All arms at the mouth', size: 100000, make: (r, n) => ({ down: upTo(n).map((v) => (v ? 0 : -1)), logs: r.ints(n, 0, 1000000000), limit: 1, steps: r.list(n, (i) => (i % 2 ? [r.int(1, n - 1), r.int(0, 1000000000)] : [0, -1])) }), breaks: 'Looking at each arm for every question. Here 99,999 of them meet at the mouth, and only one has changed since the last question.', catches: ['play-every-question', 'walk-up-the-water'] },
    { name: 'Most places and steps, by chance', size: 100000, make: 'random', breaks: 'Any way that looks at all places above the goal. Half of the steps are changes, so the answers cannot be prepared either.', catches: ['play-every-question', 'walk-up-the-water'] },
  ],
  random: (r, n) => {
    const many = n ?? r.int(1, 5), limit = n ? r.pick([2, 3, 6]) : r.int(1, 3), most = n ? 1000000000 : 3
    const place = (i) => (n && i % 8 ? r.int(0, Math.min(2, many - 1)) : r.int(0, many - 1))
    return { down: upTo(many).map((v) => (v ? r.int(n ? Math.max(0, v - 50) : 0, v - 1) : -1)), logs: r.ints(many, 0, most), limit, steps: [...r.list((n ?? r.int(1, 5)) - 1, (i) => (i % 2 ? [r.int(0, many - 1), r.int(0, most)] : [place(i), -1])), [place(1), -1]] }
  },
  worst: (n) => ({ down: upTo(n).map((v) => v - 1), logs: upTo(n).map((v) => (v * 31) % 1000), limit: 6, steps: upTo(n).map((i) => (i % 2 ? [n - 1 - (i % Math.min(7, n)), i] : [0, -1])) }),

  approaches: [
    {
      id: 'play-every-question',
      name: 'Play the game for each question',
      time: 'O(q · p · m · limit)', space: 'O(p · m)', growth: false,
      cost: 'q is the number of questions, m the number of places above the goal, p the number of ways in which their logs can lie: 20 logs on 5 places already give 10,626. The calls go as deep as the game is long, so on a large river most programs break off early.',
      idea: [
        'A position says how many logs lie at each place above the goal. A move takes 1 to `limit` of them from one place and puts them on the next one. What arrives at the goal is out of the game.',
        'A position is won if one move leads to a position that is lost for the other player. Without any log above the goal there is no move, so it is lost. Each answer is kept.',
        'A change writes the new number down, and a question plays from what lies there at that moment.',
      ],
      right: 'Logs only float downstream, so no position ever comes back and every game ends. From the last positions, in which nobody can move, each answer follows from those behind it. All moves are tried, so neither player can overlook a better one.',
      use: 'For a handful of logs, and to find out which places matter.',
      views: { river: RIVER },
      *steps({ down, logs, limit, steps }) {
        const now = logs.slice()
        const answers = []
        yield { at: 'begin', say: `${logsOf(now[0])} ${now[0] === 1 ? 'lies' : 'lie'} at the mouth, and the others above it. Take the steps in order.`, vars: {}, river: river(down, now) }
        for (const [v, x] of steps) {
          if (x >= 0) { now[v] = x; yield { at: 'change', say: `From now on ${logsOf(x)} ${x === 1 ? 'lies' : 'lie'} at place ${v}.`, vars: {}, river: river(down, now, { pair: [v] }) }; continue }
          const up = heights(down, v), branch = upTo(down.length).filter((u) => up[u] > 0), known = new Map()
          const after = (lie, u, k) => { const next = lie.slice(); next[u] -= k; if (down[u] !== v) next[down[u]] += k; return next }
          const won = (lie) => {
            const key = branch.map((u) => lie[u]).join()
            if (!known.has(key)) known.set(key, branch.some((u) => upTo(Math.min(limit, lie[u])).some((k) => !won(after(lie, u, k + 1)))))
            return known.get(key)
          }
          const good = won(now)
          answers.push(good)
          const first = good ? branch.flatMap((u) => upTo(Math.min(limit, now[u])).map((k) => [u, k + 1])).find(([u, k]) => !won(after(now, u, k))) : null
          const seen = known.size === 1 ? '1 position' : `${known.size} positions`
          yield { at: 'ask', say: good ? `Goal ${v}: after ${seen} a move that wins is found. Take ${logsOf(first[1])} from place ${first[0]}. So true.` : branch.length ? `Goal ${v}: ${seen} looked at, and every first move has an answer. So false.` : `Goal ${v}: no place lies above it, so there is no move. So false.`, vars: {}, river: river(down, now, { now: [v], gone: outside(down, up), good: first ? [first[0]] : [], ...(good ? {} : { bad: branch }) }) }
        }
        yield { at: 'end', say: `All steps are done. Return ${answers.length} ${answers.length === 1 ? 'answer' : 'answers'}.`, vars: {}, river: river(down, now) }
        return answers
      },
      code: {
        python: `
def can_win(down, logs, limit, steps):
    now, answers = list(logs), []                    #@ begin

    def play(goal):
        spot = {goal: -1}                            # number of each place above the goal
        for v in range(goal + 1, len(down)):
            if down[v] in spot:
                spot[v] = len(spot) - 1
        above = list(spot)[1:]
        known = {}

        def won(lie):
            if lie not in known:
                good = False
                for i, v in enumerate(above):
                    for k in range(1, min(limit, lie[i]) + 1):
                        rest = list(lie)
                        rest[i] -= k
                        if down[v] != goal:
                            rest[spot[down[v]]] += k
                        good = good or not won(tuple(rest))
                known[lie] = good
            return known[lie]

        return won(tuple(now[v] for v in above))

    for v, x in steps:
        if x >= 0:
            now[v] = x                               #@ change
        else:
            answers.append(play(v))                  #@ ask
    return answers                                   #@ end
`,
        js: `
function canWin(down, logs, limit, steps) {
  const now = logs.slice(), answers = [];            //@ begin
  function play(goal) {
    const spot = new Map([[goal, -1]]), above = [], known = new Map();
    for (let v = goal + 1; v < down.length; v++) {
      if (!spot.has(down[v])) continue;
      spot.set(v, above.length);
      above.push(v);
    }
    function won(lie) {
      const key = lie.join();
      if (known.has(key)) return known.get(key);
      let good = false;
      above.forEach((v, i) => {
        for (let k = 1; k <= Math.min(limit, lie[i]) && !good; k++) {
          const rest = lie.slice();
          rest[i] -= k;
          if (down[v] !== goal) rest[spot.get(down[v])] += k;
          good = !won(rest);
        }
      });
      known.set(key, good);
      return good;
    }
    return won(above.map((v) => now[v]));
  }
  for (const [v, x] of steps) {
    if (x >= 0) now[v] = x;                          //@ change
    else answers.push(play(v));                      //@ ask
  }
  return answers;                                    //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int[] down;
  static int limit, goal;
  static List<Integer> above;
  static Map<Integer, Integer> spot;
  static Map<String, Boolean> known;

  static boolean won(int[] lie) {
    String key = Arrays.toString(lie);
    Boolean mark = known.get(key);
    if (mark != null) return mark;
    boolean good = false;
    for (int i = 0; i < lie.length; i++) {
      for (int k = 1; k <= Math.min(limit, lie[i]) && !good; k++) {
        int[] rest = lie.clone();
        rest[i] -= k;
        int next = down[above.get(i)];
        if (next != goal) rest[spot.get(next)] += k;
        good = !won(rest);
      }
    }
    known.put(key, good);
    return good;
  }

  static boolean play(int place, int[] now) {
    goal = place;
    above = new ArrayList<>();
    spot = new HashMap<>(Map.of(goal, -1));
    known = new HashMap<>();
    for (int v = goal + 1; v < down.length; v++) {
      if (!spot.containsKey(down[v])) continue;
      spot.put(v, above.size());
      above.add(v);
    }
    int[] lie = new int[above.size()];
    for (int i = 0; i < lie.length; i++) lie[i] = now[above.get(i)];
    return won(lie);
  }

  static boolean[] canWin(int[] next, int[] logs, int most, int[][] steps) {
    down = next;
    limit = most;
    int[] now = logs.clone();                        //@ begin
    List<Boolean> answers = new ArrayList<>();
    for (int[] s : steps) {
      if (s[1] >= 0) now[s[0]] = s[1];               //@ change
      else answers.add(play(s[0], now));             //@ ask
    }
    boolean[] out = new boolean[answers.size()];     //@ end
    for (int i = 0; i < out.length; i++) out[i] = answers.get(i);
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

struct Game {
  const vector<int>& down;
  int limit, goal;
  vector<int> above, spot;
  map<vector<int>, bool> known;

  bool won(const vector<int>& lie) {
    const auto mark = known.find(lie);
    if (mark != known.end()) return mark->second;
    bool good = false;
    for (size_t i = 0; i < lie.size(); i++) {
      for (int k = 1; k <= min(limit, lie[i]) && !good; k++) {
        vector<int> rest = lie;
        rest[i] -= k;
        const int next = down[above[i]];
        if (next != goal) rest[spot[next]] += k;
        good = !won(rest);
      }
    }
    return known[lie] = good;
  }

  bool play(const vector<int>& now) {
    spot.assign(down.size(), -1);
    vector<int> lie;
    for (size_t v = goal + 1; v < down.size(); v++) {
      if (down[v] != goal && spot[down[v]] < 0) continue;
      spot[v] = (int)above.size();
      above.push_back((int)v);
      lie.push_back(now[v]);
    }
    return won(lie);
  }
};

vector<bool> canWin(const vector<int>& down, const vector<int>& logs, int limit,
                    const vector<vector<int>>& steps) {
  vector<int> now = logs;                            //@ begin
  vector<bool> answers;
  for (const auto& s : steps) {
    if (s[1] >= 0) {
      now[s[0]] = s[1];                              //@ change
    } else {
      Game game{down, limit, s[0], {}, {}, {}};
      answers.push_back(game.play(now));             //@ ask
    }
  }
  return answers;                                    //@ end
}
`,
      },
    },
    {
      id: 'walk-up-the-water',
      name: 'Walk up the water and join every second place',
      time: 'O(n + q · m)', space: 'O(n)', growth: false,
      cost: 'n is the number of places, q the number of questions, m the number of places above the goal. Each of them is visited once for every question. With 50,000 questions at the mouth of 100,000 places that is 5 billion visits.',
      idea: [
        '**One place right above the goal** with x logs: the second player always fills up what the first one took to `limit` + 1. So only the remainder of x by `limit` + 1 counts. Several such places are joined with XOR, like piles of stones.',
        '**A place two steps above**: if somebody lets k logs float down from there, the other one lets the same k logs float on to the goal. Nothing has changed at the places that count. The same holds for all places at an even distance.',
        'So walk up from the goal, join the remainders of all places at an odd distance, and the answer is true if the result is not 0.',
      ],
      right: [
        'Say the XOR of the remainders at odd distance is 0 and a player moves. If he takes logs from an odd place, its remainder changes, and the other one can bring the XOR back to 0 as with piles: a remainder can be lowered to every smaller value with one move.',
        'If he moves k logs from an even place to an odd one, the other player moves these k logs on. They are still there, and k is at most `limit`. So 0 comes back after every pair of moves until nothing is left. From any other result the first player makes it 0 with a move from an odd place.',
      ],
      use: 'When there are only a few questions, or when the water above the goals is short.',
      views: { river: RIVER },
      *steps({ down, logs, limit, steps }) {
        const now = logs.slice(), answers = [], rest = (v) => now[v] % (limit + 1)
        yield { at: 'begin', say: `Up to ${limit} in a turn, so heaps are taken down in rounds of ${limit + 1}. Only the remainder by ${limit + 1} counts.`, vars: {}, river: river(down, now) }
        for (const [v, x] of steps) {
          if (x >= 0) { now[v] = x; yield { at: 'change', say: `Place ${v} has ${logsOf(x)} now, which leave${x === 1 ? 's' : ''} ${rest(v)}.`, vars: {}, river: river(down, now, { pair: [v] }) }; continue }
          const up = heights(down, v), odd = upTo(down.length).filter((u) => up[u] % 2 === 1), even = upTo(down.length).filter((u) => up[u] && up[u] % 2 === 0), all = joined(odd.map(rest))
          answers.push(all !== 0)
          yield { at: odd.length ? ['walk', 'join', 'ask'] : ['walk', 'ask'], say: odd.length ? `Goal ${v}: ${placesOf(odd)} ${odd.length === 1 ? 'is' : 'are'} at an odd distance. ${odd.length === 1 ? `What is left there is ${all}` : `${odd.map(rest).join(' XOR ')} = ${all}`}, so ${all !== 0}.` : `Goal ${v}: nothing lies above it. Nothing joined is 0, so false.`, vars: {}, river: river(down, now, { now: [v], good: odd, kept: even, gone: outside(down, up) }) }
        }
        yield { at: 'end', say: `Return the ${answers.length === 1 ? 'answer' : `${answers.length} answers`}.`, vars: {}, river: river(down, now) }
        return answers
      },
      code: {
        python: `
def can_win(down, logs, limit, steps):
    now, answers = list(logs), []                    #@ begin
    arms = [[] for _ in down]
    for v in range(1, len(down)):
        arms[down[v]].append(v)
    for goal, x in steps:
        if x >= 0:
            now[goal] = x                            #@ change
            continue
        total, odd, level = 0, True, arms[goal]      #@ walk
        while level:
            above = []
            for v in level:
                if odd:
                    total ^= now[v] % (limit + 1)    #@ join
                above.extend(arms[v])
            level, odd = above, not odd
        answers.append(total != 0)                   #@ ask
    return answers                                   #@ end
`,
        js: `
function canWin(down, logs, limit, steps) {
  const now = logs.slice(), answers = [];            //@ begin
  const arms = down.map(() => []);
  for (let v = 1; v < down.length; v++) arms[down[v]].push(v);
  for (const [goal, x] of steps) {
    if (x >= 0) {
      now[goal] = x;                                 //@ change
      continue;
    }
    let total = 0, odd = true, level = arms[goal];   //@ walk
    while (level.length) {
      const above = [];
      for (const v of level) {
        if (odd) total ^= now[v] % (limit + 1);      //@ join
        for (const arm of arms[v]) above.push(arm);
      }
      level = above;
      odd = !odd;
    }
    answers.push(total !== 0);                       //@ ask
  }
  return answers;                                    //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static boolean[] canWin(int[] down, int[] logs, int limit, int[][] steps) {
    int[] now = logs.clone();                        //@ begin
    List<Boolean> answers = new ArrayList<>();
    List<List<Integer>> arms = new ArrayList<>();
    for (int v = 0; v < down.length; v++) arms.add(new ArrayList<>());
    for (int v = 1; v < down.length; v++) arms.get(down[v]).add(v);
    for (int[] s : steps) {
      if (s[1] >= 0) {
        now[s[0]] = s[1];                            //@ change
        continue;
      }
      int total = 0;
      boolean odd = true;
      List<Integer> level = arms.get(s[0]);          //@ walk
      while (!level.isEmpty()) {
        List<Integer> above = new ArrayList<>();
        for (int v : level) {
          if (odd) total ^= now[v] % (limit + 1);    //@ join
          above.addAll(arms.get(v));
        }
        level = above;
        odd = !odd;
      }
      answers.add(total != 0);                       //@ ask
    }
    boolean[] out = new boolean[answers.size()];     //@ end
    for (int i = 0; i < out.length; i++) out[i] = answers.get(i);
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<bool> canWin(const vector<int>& down, const vector<int>& logs, int limit,
                    const vector<vector<int>>& steps) {
  vector<int> now = logs;                            //@ begin
  vector<bool> answers;
  vector<vector<int>> arms(down.size());
  for (size_t v = 1; v < down.size(); v++) arms[down[v]].push_back((int)v);
  for (const auto& s : steps) {
    if (s[1] >= 0) {
      now[s[0]] = s[1];                              //@ change
      continue;
    }
    int total = 0;
    bool odd = true;
    vector<int> level = arms[s[0]];                  //@ walk
    while (!level.empty()) {
      vector<int> above;
      for (int v : level) {
        if (odd) total ^= now[v] % (limit + 1);      //@ join
        above.insert(above.end(), arms[v].begin(), arms[v].end());
      }
      level.swap(above);
      odd = !odd;
    }
    answers.push_back(total != 0);                   //@ ask
  }
  return answers;                                    //@ end
}
`,
      },
    },
    {
      id: 'two-rows-of-rests',
      name: 'Two rows of remainders, and a stretch for each goal',
      time: 'O(n + (n + q) · log n)', space: 'O(n)', growth: false,
      cost: 'n is the number of places, q the number of steps. Each change touches at most 17 entries of one Fenwick tree, and each question reads at most 34.',
      idea: [
        'Which places are at an odd distance from the goal? Count all distances from the **mouth**, they stay as they are. If the goal is an even way from the mouth, the odd ones count, otherwise the even ones. So keep two separate rows, one for odd and one for even places, and a question chooses the **other** row than that of its goal.',
        'Number the places so that everything above a place comes right after it: first the place, then one arm after the other, each complete. Then all the water above a goal is one **stretch** of the row.',
        'What is needed now is the XOR of a stretch while single entries change. That is what a Fenwick tree does: joined from the beginning up to the end of the stretch, and once more up to its begin. The second result cancels out what stands before.',
      ],
      right: [
        'The distance from a place to the goal is the difference of their distances from the mouth. So it is odd exactly if one of the two is odd and the other one even, and the row that is chosen holds just the places that count.',
        'The stretch of a goal contains the goal itself and everything above it, nothing else. The goal stands in the other row, so it is never counted. And an entry that is joined twice disappears, since x XOR x is 0, which makes both the change of an entry and the difference of two beginnings right.',
      ],
      use: 'When branches of a fixed tree are asked for while values at its nodes change, also for sums instead of XOR.',
      views: { river: RIVER, tour: { type: 'grid', label: 'places in their order, and the two rows', look: 'table' } },
      *steps({ down, logs, limit, steps }) {
        const n = down.length, size = Array(n).fill(1), place = Array(n).fill(0), free = Array(n).fill(0), side = Array(n).fill(0), now = logs.slice(), answers = []
        for (let v = n - 1; v; v--) size[down[v]] += size[v]
        free[0] = 1
        for (let v = 1; v < n; v++) { place[v] = free[down[v]]; free[down[v]] += size[v]; free[v] = place[v] + 1; side[v] = 1 - side[down[v]] }
        const order = []
        place.forEach((p, v) => { order[p] = v })
        const rows = () => [0, 1].map((s) => order.map((v) => (side[v] === s ? now[v] % (limit + 1) : '·')))
        const table = (tone = {}) => ({ rows: rows(), top: order.map(String), left: ['even', 'odd'], tone })
        yield { at: n > 1 ? 'order' : [], say: 'Put the places in an order in which everything above a place follows right behind it.', vars: {}, river: river(down, now), tour: table() }
        yield { at: 'fill', say: `Write the remainders by ${limit + 1} into two rows: one for places an even way from the mouth, one for the odd ones.`, vars: {}, river: river(down, now, { pair: upTo(n).filter((v) => side[v]) }), tour: table({ pair: order.flatMap((v, p) => (side[v] ? [[1, p]] : [])) }) }
        for (const [v, x] of steps) {
          if (x >= 0) {
            const was = now[v] % (limit + 1)
            now[v] = x
            yield { at: 'change', say: `Place ${v} gets ${logsOf(x)}. In the ${side[v] ? 'odd' : 'even'} row its entry goes from ${was} to ${x % (limit + 1)}, nothing else changes.`, vars: {}, river: river(down, now, { pair: [v] }), tour: table({ now: [[side[v], place[v]]] }) }
            continue
          }
          const s = 1 - side[v], stretch = upTo(size[v]).map((i) => place[v] + i), all = joined(stretch.filter((p) => side[order[p]] === s).map((p) => now[order[p]] % (limit + 1))), odd = stretch.map((p) => order[p]).filter((u) => side[u] === s)
          answers.push(all !== 0)
          yield { at: ['stretch', 'ask'], say: `Goal ${v} is an ${side[v] ? 'odd' : 'even'} way from the mouth, so take the ${s ? 'odd' : 'even'} row, and from it ${size[v] === 1 ? 'only its own column' : `the ${size[v]} columns from ${v} on`}. Joined that is ${all}, so ${all !== 0}.`, vars: {}, river: river(down, now, { now: [v], good: odd, gone: outside(down, heights(down, v)) }), tour: table({ good: stretch.map((p) => [s, p]), kept: [[side[v], place[v]]] }) }
        }
        yield { at: 'end', say: `Return the ${answers.length === 1 ? 'answer' : `${answers.length} answers`}.`, vars: {}, river: river(down, now), tour: table() }
        return answers
      },
      code: {
        python: `
def can_win(down, logs, limit, steps):
    n = len(down)
    size, place, free = [1] * n, [0] * n, [1] * n
    for v in range(n - 1, 0, -1):
        size[down[v]] += size[v]
    side = [0] * n
    for v in range(1, n):
        place[v] = free[down[v]]                     #@ order
        free[down[v]] += size[v]
        free[v] = place[v] + 1
        side[v] = 1 - side[down[v]]
    rows, rest = [[0] * (n + 1), [0] * (n + 1)], [0] * n

    def put(v, x):
        row, i, flip = rows[side[v]], place[v] + 1, rest[v] ^ x
        rest[v] = x
        while i <= n:
            row[i] ^= flip
            i += i & -i

    def joined(row, i):
        total = 0
        while i > 0:
            total ^= row[i]
            i -= i & -i
        return total

    for v in range(n):
        put(v, logs[v] % (limit + 1))                #@ fill
    answers = []
    for v, x in steps:
        if x >= 0:
            put(v, x % (limit + 1))                  #@ change
        else:
            row, start = rows[1 - side[v]], place[v]   #@ stretch
            total = joined(row, start + size[v]) ^ joined(row, start)
            answers.append(total != 0)               #@ ask
    return answers                                   #@ end
`,
        js: `
function canWin(down, logs, limit, steps) {
  const n = down.length, size = new Int32Array(n).fill(1), place = new Int32Array(n);
  const free = new Int32Array(n).fill(1), side = new Uint8Array(n);
  for (let v = n - 1; v > 0; v--) size[down[v]] += size[v];
  for (let v = 1; v < n; v++) {
    place[v] = free[down[v]];                        //@ order
    free[down[v]] += size[v];
    free[v] = place[v] + 1;
    side[v] = 1 - side[down[v]];
  }
  const rows = [new Int32Array(n + 1), new Int32Array(n + 1)], rest = new Int32Array(n);
  function put(v, x) {
    const row = rows[side[v]], flip = rest[v] ^ x;
    rest[v] = x;
    for (let i = place[v] + 1; i <= n; i += i & -i) row[i] ^= flip;
  }
  function joined(row, i) {
    let total = 0;
    for (; i > 0; i -= i & -i) total ^= row[i];
    return total;
  }
  for (let v = 0; v < n; v++) put(v, logs[v] % (limit + 1));   //@ fill
  const answers = [];
  for (const [v, x] of steps) {
    if (x >= 0) {
      put(v, x % (limit + 1));                       //@ change
    } else {
      const row = rows[1 - side[v]], start = place[v];   //@ stretch
      const total = joined(row, start + size[v]) ^ joined(row, start);
      answers.push(total !== 0);                     //@ ask
    }
  }
  return answers;                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] place, side, rest;
  static int[][] rows;

  static void put(int v, int x) {
    int[] row = rows[side[v]];
    int flip = rest[v] ^ x;
    rest[v] = x;
    for (int i = place[v] + 1; i < row.length; i += i & -i) row[i] ^= flip;
  }

  static int joined(int[] row, int i) {
    int total = 0;
    for (; i > 0; i -= i & -i) total ^= row[i];
    return total;
  }

  static boolean[] canWin(int[] down, int[] logs, int limit, int[][] steps) {
    int n = down.length, count = 0;
    int[] size = new int[n], free = new int[n];
    place = new int[n];
    side = new int[n];
    rest = new int[n];
    rows = new int[2][n + 1];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int v = n - 1; v > 0; v--) size[down[v]] += size[v];
    for (int v = 1; v < n; v++) {
      place[v] = free[down[v]];                      //@ order
      free[down[v]] += size[v];
      free[v] = place[v] + 1;
      side[v] = 1 - side[down[v]];
    }
    for (int v = 0; v < n; v++) put(v, logs[v] % (limit + 1));   //@ fill
    boolean[] answers = new boolean[steps.length];
    for (int[] s : steps) {
      int v = s[0], x = s[1];
      if (x >= 0) {
        put(v, x % (limit + 1));                     //@ change
      } else {
        int[] row = rows[1 - side[v]];               //@ stretch
        int total = joined(row, place[v] + size[v]) ^ joined(row, place[v]);
        answers[count++] = total != 0;               //@ ask
      }
    }
    return Arrays.copyOf(answers, count);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

static int joined(const vector<int>& row, int i) {
  int total = 0;
  for (; i > 0; i -= i & -i) total ^= row[i];
  return total;
}

vector<bool> canWin(const vector<int>& down, const vector<int>& logs, int limit,
                    const vector<vector<int>>& steps) {
  const int n = (int)down.size();
  vector<int> size(n, 1), place(n, 0), free(n, 1), side(n, 0), rest(n, 0);
  for (int v = n - 1; v > 0; v--) size[down[v]] += size[v];
  for (int v = 1; v < n; v++) {
    place[v] = free[down[v]];                        //@ order
    free[down[v]] += size[v];
    free[v] = place[v] + 1;
    side[v] = 1 - side[down[v]];
  }
  vector<vector<int>> rows(2, vector<int>(n + 1, 0));
  auto put = [&](int v, int x) {
    const int flip = rest[v] ^ x;
    rest[v] = x;
    for (int i = place[v] + 1; i <= n; i += i & -i) rows[side[v]][i] ^= flip;
  };
  for (int v = 0; v < n; v++) put(v, logs[v] % (limit + 1));   //@ fill
  vector<bool> answers;
  for (const auto& s : steps) {
    const int v = s[0], x = s[1];
    if (x >= 0) {
      put(v, x % (limit + 1));                       //@ change
    } else {
      const vector<int>& row = rows[1 - side[v]];    //@ stretch
      const int total = joined(row, place[v] + size[v]) ^ joined(row, place[v]);
      answers.push_back(total != 0);                 //@ ask
    }
  }
  return answers;                                    //@ end
}
`,
      },
    },
  ],
  // All walk up from the goal. They differ in which places they count, in what counts of a heap, and in how heaps are joined
  wrong: [
    ['Joins all places above the goal', 'true', 'now[v] % (limit + 1)', 'total ^= x'],
    ['Leaves out the remainder', 'up % 2 === 1', 'now[v]', 'total ^= x'],
    ['Measures the distance to the mouth', '(up + far(goal)) % 2 === 1', 'now[v] % (limit + 1)', 'total ^= x'],
    ['Takes the remainder by the limit', 'up % 2 === 1', 'now[v] % limit', 'total ^= x'],
    ['Wins as soon as anything is left', 'up % 2 === 1', 'now[v] % (limit + 1)', 'total += x'],
  ].map(([name, counts, heap, join]) => ({
    name,
    js: `
function canWin(down, logs, limit, steps) {
  const now = logs.slice(), answers = [], arms = down.map(() => []);
  for (let v = 1; v < down.length; v++) arms[down[v]].push(v);
  const far = (v) => { let k = 0; while (v) { v = down[v]; k++; } return k; };
  for (const [goal, x] of steps) {
    if (x >= 0) { now[goal] = x; continue; }
    let total = 0;
    const way = arms[goal].map((v) => [v, 1]);
    while (way.length) {
      const [v, up] = way.pop();
      if (${counts}) { const x = ${heap}; ${join}; }
      for (const arm of arms[v]) way.push([arm, up + 1]);
    }
    answers.push(total !== 0);
  }
  return answers;
}
`,
  })),
  mistakes: [
    { title: 'Counting every heap above the goal', text: 'A move from an even distance can be repeated by the other player with the same logs, one place further down. So these heaps give nobody an advantage, however large they are.', wrong: 'Joins all places above the goal', shows: { down: [-1, 0, 1], logs: [0, 0, 7], limit: 9, steps: [[0, -1]] } },
    { title: 'Measuring from the mouth', text: 'Which places count depends on the goal. If you keep only one row for the whole river, the answers are right for goals at an even distance from the mouth and wrong for the others.', wrong: 'Measures the distance to the mouth', shows: { down: [-1, 0, 1, 2], logs: [0, 0, 0, 8], limit: 9, steps: [[1, -1], [2, -1]] } },
    { title: 'Keeping the heap instead of its remainder', text: 'Without a limit the whole heap would count. Here at most `limit` logs leave in one turn, so a heap of limit + 1 logs is as good as none. After a change the remainder has to be formed again.', wrong: 'Leaves out the remainder', shows: { down: [-1, 0, 0], logs: [0, 12, 2], limit: 9, steps: [[0, -1]] } },
    { title: 'Keeping totals at every place', text: 'With two totals for each place a question is answered at once. But a change then has to correct all places downstream, and in one long river that is 100,000 of them. The Fenwick tree shares the work between both.' },
  ],
  questions: [
    { q: 'Why can a Fenwick tree answer XOR for a stretch in the middle?', a: 'Because XOR can be undone by the same XOR. What is joined from the beginning to the end of the stretch contains the part before it once, and joining that part again takes it out. With a minimum that would not work.' },
    { q: 'How can the order of the places be found without recursion?', a: 'Every place flows to one with a smaller number. So go backwards once to count how many places lie above each, and forwards once to give each arm the next free stretch behind its place.' },
    { q: 'Does the number of logs at the goal matter?', a: 'No. They have arrived and never move again. They are in the stretch of the goal, but in the row that the question does not read.' },
    { q: 'What would a limit that is different at each place change?', a: 'Only the remainders: a place with its own limit counts as its heap modulo that limit + 1. But the answer to a move from an even place must stay possible, so the place below needs a limit that is not smaller.' },
    { q: 'How do I find a first move that wins?', a: 'Let t be the joined result. Look for a place at an odd distance whose remainder r becomes smaller when it is joined with t, and let r − (r XOR t) logs float from there. One exists whenever t is not 0, but finding it needs a walk or a search in a richer tree.' },
  ],
  related: ['coins-that-climb-a-tree', 'coins-on-a-staircase', 'take-one-to-k-stones'],
}
