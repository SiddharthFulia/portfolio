const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
const gapsOf = (yours, his) => yours.map((a, i) => Math.abs(a - his[i]) - 1)
const WIRES = { type: 'grid', label: 'wires down, places across, both from 0', look: 'table' }
const show = (length, yours, his, tone = {}) => ({ rows: yours.map((a, i) => upTo(length).map((p) => (p === a ? 'o' : p === his[i] ? 'x' : ''))), top: upTo(length).map(String), left: yours.map((_, i) => String(i)), tone })
const between = (a, b) => upTo(Math.abs(a - b) - 1).map((k) => Math.min(a, b) + 1 + k)
// The full search over all states, as in the first way
function search(length, yours, his) {
  const n = yours.length, numbers = new Map(), states = [], back = [], open = []
  const number = (beads, turn) => { const key = `${turn}:${beads}`; if (!numbers.has(key)) { numbers.set(key, states.length); states.push([beads, turn]); back.push([]) } return numbers.get(key) }
  const nexts = ([beads, turn]) => {
    const out = []
    for (let i = 0; i < n; i++) for (const step of [-1, 1]) for (let own = turn * n + i, p = beads[own] + step; p >= 0 && p < length && p !== beads[(1 - turn) * n + i]; p += step) { const after = [...beads]; after[own] = p; out.push([i, p, number(after, 1 - turn)]) }
    return out
  }
  number([...yours, ...his], 0)
  for (let s = 0; s < states.length; s++) { const all = nexts(states[s]); for (const [, , t] of all) back[t].push(s); open.push(all.length) }
  const lost = open.map((k) => (k ? null : true)), queue = states.map((_, s) => s).filter((s) => lost[s]), ends = queue.length
  for (const t of queue) for (const s of back[t]) { if (lost[s] !== null) continue; if (lost[t]) lost[s] = false; else if (--open[s] === 0) lost[s] = true; if (lost[s] !== null) queue.push(s) }
  return { all: states.length, ends, lost, first: nexts(states[0]) }
}
// Two beads on each wire with the wished gap, on a side and at a place by chance
function strung(r, length, gaps) {
  const yours = [], his = []
  for (const g of gaps) { const low = r.int(0, length - g - 2), [a, b] = r.chance(0.5) ? [low, low + g + 1] : [low + g + 1, low]; yours.push(a); his.push(b) }
  return { length, yours, his }
}

export default {
  rank: 23051,
  title: 'Two stones in every row',
  known: ["Northcott's game", 'Nim'],
  also: ['northcott nim', 'two tokens per row', 'nim with increasing moves', 'reversible moves', 'xor of the gaps'],
  level: 'hard',
  parts: { games: 'first-moves' },
  tags: ['game theory', 'bit tricks', 'maths'],
  topics: [],
  about: 'On every wire there is a bead of yours and one of your brother’s, and they can slide but never pass each other. Find a first move that wins.',

  task: [
    'A frame holds some wires with `length` places each, counted from 0. On wire i your bead is at place `yours[i]` and your brother’s at place `his[i]`.',
    'You take turns, and you begin. In a turn you slide **one bead of your own** along its wire, by one place or more, **in either direction**. It may not pass the other bead nor leave the wire. Whoever cannot move any bead loses. Both of you play as well as you can.',
    'Return `[wire, place]` for a move that wins: the wire and the new place of your bead. If you can win on several wires, take the one with the smallest number. If your brother wins whatever you do, return an empty list.',
  ],
  call: {
    name: 'firstMove',
    takes: {
      length: { type: 'int', label: 'Places on a wire', min: 2, max: 1000000000, most: 12 },
      yours: { type: 'int[]', label: 'Places of your beads', least: 1, upTo: 100000, min: 0, max: 999999999, most: 6 },
      his: { type: 'int[]', label: 'Places of his beads', least: 1, upTo: 100000, min: 0, max: 999999999, most: 6 },
    },
    gives: 'int[]',
    valid({ length, yours, his }) {
      if (yours.length !== his.length) return 'Each wire needs one bead of yours and one of his.'
      for (let i = 0; i < yours.length; i++) {
        if (yours[i] >= length || his[i] >= length) return `A wire has only the places 0 to ${length - 1}.`
        if (yours[i] === his[i]) return `On wire ${i} both beads are at the same place.`
      }
    },
  },
  examples: [
    { in: { length: 6, yours: [0, 3, 5], his: [2, 1, 2] }, out: [1, 5], why: 'Slide your bead on wire 1 away from his, to the end. Then 1, 3 and 2 places lie between the beads, and every move of his has an answer. On wire 2 place 3 wins as well, but 1 is the smaller number.' },
    { in: { length: 8, yours: [1, 7], his: [5, 3] }, out: [], why: 'On both wires 3 places lie between the beads. Whatever you do on one wire, your brother can make both gaps equal again.' },
    { in: { length: 9, yours: [0, 8], his: [6, 5] }, out: [0, 3], why: 'The gaps are 5 and 2. From place 0 you go up to place 3, and both gaps are 2.' },
  ],
  limits: [
    { is: 'Up to 100,000 wires', so: 'The wires can be in far more states than could ever be listed. Two walks over them have to be enough.' },
    { is: 'Up to 1,000,000,000 places on a wire', so: 'Do not try the places one by one. Work out the right place on a wire with one step.' },
  ],
  hints: [
    'Forget the places and look only at the gap between the two beads of a wire. What does a move towards the other bead do to it? That reminds of a well-known game with piles.',
    'A move away from the other bead makes a gap larger, which no pile can do. What can the other player do at once to undo it? And how often can this happen before the wire ends?',
    'So the XOR of all gaps decides. For each wire there is one gap that makes the XOR 0. It may be smaller than the gap now, or larger. When is there no room for the larger one?',
  ],
  asks: {
    views: { wires: WIRES },
    *steps({ length, yours, his }) {
      const gap = (a, b) => a.flatMap((x, i) => between(x, b[i]).map((p) => [i, p]))
      yield { say: 'Yours are o, his are x. Between them lie 1, 1 and 2 places.', wires: show(length, yours, his, { pair: gap(yours, his) }) }
      const one = [0, 5, 5]
      yield { say: 'On wire 1 you slide away from his bead, from place 3 to place 5. Now the gaps are 1, 3 and 2.', wires: show(length, one, his, { now: [[1, 5]], pair: gap(one, his) }) }
      const two = [2, 4, 2]
      yield { say: 'Say he closes the gap of 3 and slides to place 4. That leaves 1, 0 and 2.', wires: show(length, one, two, { now: [[1, 4]], pair: gap(one, two) }) }
      const three = [0, 5, 4]
      yield { say: 'You answer on wire 2 and go up to place 4. The gaps are 1, 0 and 1, so two are equal.', wires: show(length, three, two, { now: [[2, 4]], pair: gap(three, two) }) }
      const four = [3, 4, 2]
      yield { say: 'If he goes back on wire 0, to place 3, the gap grows to 2. But you follow.', wires: show(length, three, four, { now: [[0, 3]], pair: gap(three, four) }) }
      const five = [1, 5, 4]
      yield { say: 'Your bead goes to place 1, and the gap is 1 again. He can go back only as long as his wire goes on. Return [1, 5].', wires: show(length, five, four, { now: [[0, 1]], pair: gap(five, four) }) }
    },
  },
  hidden: [
    { name: 'No room at all', in: { length: 2, yours: [0, 1], his: [1, 0] }, breaks: 'Taking for granted that somebody can move. Every bead is stuck between the other one and the end, so you have lost at once.' },
    { name: 'You can only go back', in: { length: 5, yours: [2], his: [1] }, breaks: 'Believing that a move away saves you. Your brother follows, until you stand at the end of the wire.', catches: ['Goes back when nothing else helps'] },
    { name: 'A place beyond the end', in: { length: 6, yours: [4, 0], his: [2, 4] }, breaks: 'Sliding to a place that does not exist. On wire 0 a gap of 3 would win, but for that you would have to go to place 6.', catches: ['Forgets the end of the wire'] },
    { name: 'A place before the beginning', in: { length: 7, yours: [2, 6], his: [4, 0] }, breaks: 'Checking only the far end. On wire 0 you would have to go to place −2, so the move is on wire 1.', catches: ['Forgets the end of the wire'] },
    { name: 'Back to place 0', in: { length: 5, yours: [1, 0], his: [4, 4] }, breaks: 'Taking place 0 for the outside. Your bead on wire 0 just fits there, and then both gaps are 3.', catches: ['Goes only towards the other bead'] },
    { name: 'Your beads on the right', in: { length: 8, yours: [7, 6], his: [1, 4] }, breaks: 'Taking your bead for the left one on every wire. Here both of yours stand to the right of his.', catches: ['Takes your bead for the left one'] },
    { name: 'The gap, not the distance', in: { length: 7, yours: [0, 0, 0], his: [2, 3, 5] }, breaks: 'Joining the distances 2, 3 and 5 instead of the gaps 1, 2 and 4. Two beads side by side have a gap of 0, not of 1.', catches: ['Joins the distances'] },
    { name: 'Three gaps that cancel out', in: { length: 5, yours: [0, 4, 0], his: [2, 1, 4] }, breaks: 'Looking only for equal pairs. The gaps 1, 2 and 3 are all different, and you have lost all the same.', catches: ['Makes the largest gap as large as the second'] },
    { name: 'Back before forward', in: { length: 9, yours: [3, 1], his: [2, 7] }, breaks: 'Looking only for moves towards the other bead. One of them wins on wire 1, but going back to place 8 wins on wire 0.', catches: ['Goes only towards the other bead'] },
    { name: 'A hundred thousand wires, all in pairs', size: 100000, make: (r, n) => { const gaps = upTo(n >> 1).map(() => r.int(0, 999999000)); return strung(r, 1000000000, r.shuffle([...gaps, ...gaps, ...(n % 2 ? [0] : [])])) }, want: () => [], breaks: 'Listing the states of the frame. Every gap has a partner somewhere, so they cancel out and you lose.', catches: ['every-state', 'Goes back when nothing else helps'] },
    { name: 'Only the last wire wins', size: 100000, make: (r, n) => { const x = strung(r, 1000000000, []); for (let i = 0; i < n - 1; i++) { const g = r.int(0, 536870000), left = r.chance(0.5); x.yours.push(left ? 0 : 999999999); x.his.push(left ? g + 1 : 999999998 - g) } x.yours.push(0); x.his.push(999999999); return x }, want: ({ yours, his }) => { const others = gapsOf(yours, his).slice(0, -1).reduce((a, b) => a ^ b, 0); return [yours.length - 1, 999999998 - others] }, breaks: 'Sliding to a place that does not exist. All your other beads stand at an end, and only a larger gap would help there.', catches: ['every-state', 'Forgets the end of the wire'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ ...strung(r, 1000000000, [...upTo(n - 1).map(() => r.int(0, 999999998)), 0]), length: 1000000000 }), want: ({ length, yours, his }) => { const gaps = gapsOf(yours, his), x = gaps.reduce((a, b) => a ^ b, 0), fits = yours.findIndex((a, i) => { const room = a < his[i] ? his[i] : length - 1 - his[i]; return (gaps[i] ^ x) < room }); return [fits, his[fits] + Math.sign(yours[fits] - his[fits]) * ((gaps[fits] ^ x) + 1)] }, breaks: 'Trying every place on a wire. There are a thousand million of them.', catches: ['every-state'] },
  ],
  random: (r, n) => {
    if (n) return strung(r, 1000000000, upTo(n).map(() => r.int(0, 999999998)))
    const wires = r.int(1, 3), length = r.int(2, wires > 2 ? 4 : 6)
    return strung(r, length, upTo(wires).map(() => r.int(0, length - 2)))
  },

  worst: (n) => { const x = { length: 1000000000, yours: upTo(n).map(() => 0), his: upTo(n).map((i) => i + 1) }; x.his[n - 1] = 999999999; return x },

  approaches: [
    {
      id: 'every-state',
      name: 'Judge every state from the end',
      time: 'O(s · m)', space: 'O(s · m)', growth: false,
      cost: 's is the number of states, m that of the moves from one. A wire with 6 places can be in 15 states, so three wires have 3,375, and twice as many with the turn. Each further wire multiplies that by 15.',
      idea: [
        'A game could go on for ever, as beads may slide to and fro. So a function that calls itself for each move may never end. Collect all states that can be reached first, with the moves between them.',
        'Then judge them **from the end**. A state without a move is lost. Going back along the moves: whoever can move into a lost state has won, and a state is lost as soon as all its moves lead to won ones.',
        'At last look at your first moves, wire by wire. The first one that leaves a lost state to your brother is the answer.',
      ],
      right: 'A state is called won only if a move leads to a lost one, and lost only if every move leads to a won one. So along the way back each judgement rests on earlier ones, down to states without a move. A state that is left without a judgement would be a draw without end, but here none is left over.',
      use: 'For any game in which states can come back, as long as all of them can be listed.',
      views: { wires: WIRES },
      *steps({ length, yours, his }) {
        const { all, ends, lost, first } = search(length, yours, his), won = lost.filter((x) => x === false).length
        yield { at: 'collect', say: `The beads can come into ${count(all, 'state')} from here, counting whose turn it is.`, vars: {}, wires: show(length, yours, his) }
        yield { at: 'end', say: `In ${ends.toLocaleString('en-US')} of them whoever has the turn cannot move. ${ends === 1 ? 'That one is' : 'Those are'} lost.`, vars: {}, wires: show(length, yours, his) }
        if (all > 1) yield { at: 'judge', say: `Going back from there, ${won.toLocaleString('en-US')} are won and ${(all - won).toLocaleString('en-US')} are lost. None is left open.`, vars: {}, wires: show(length, yours, his) }
        for (const i of upTo(yours.length)) {
          const mine = first.filter((m) => m[0] === i), good = mine.find((m) => lost[m[2]])
          if (good) {
            yield { at: 'found', say: `On wire ${i} your move to place ${good[1]} leaves him a lost state. Return [${i}, ${good[1]}].`, vars: {}, wires: show(length, yours.map((a, k) => (k === i ? good[1] : a)), his, { good: [[i, good[1]]], bad: mine.filter((m) => m !== good).map((m) => [i, m[1]]) }) }
            return [i, good[1]]
          }
          yield { at: [], say: mine.length ? `On wire ${i} every move leaves him a state that he wins.` : `On wire ${i} you cannot move.`, vars: {}, wires: show(length, yours, his, { bad: mine.map((m) => [i, m[1]]) }) }
        }
        yield { at: 'none', say: 'No move leaves him a lost state. So you have lost, and the list stays empty.', vars: {}, wires: show(length, yours, his) }
        return []
      },
      code: {
        python: `
def first_move(length, yours, his):
    n = len(yours)
    numbers, states, back, left = {}, [], [], []

    def number(beads, turn):                          # of a state, new ones are added
        key = (beads, turn)
        if key not in numbers:
            numbers[key] = len(states)
            states.append(key)
            back.append([])
        return numbers[key]

    def nexts(beads, turn):                           # (wire, place, state) for each move
        for i in range(n):
            own, other = turn * n + i, (1 - turn) * n + i
            for step in (-1, 1):
                p = beads[own] + step
                while 0 <= p < length and p != beads[other]:
                    after = beads[:own] + (p,) + beads[own + 1:]
                    yield i, p, number(after, 1 - turn)
                    p += step

    number((*yours, *his), 0)
    for s, state in enumerate(states):                # the list grows on the way
        left.append(0)
        for _, _, t in nexts(*state):
            back[t].append(s)                         #@ collect
            left[s] += 1
    lost = [True if k == 0 else None for k in left]   # None: not known yet
    queue = [s for s, end in enumerate(lost) if end]  #@ end
    for t in queue:
        for s in back[t]:
            if lost[s] is not None:
                continue
            left[s] -= 1
            if lost[t]:
                lost[s] = False                       #@ judge
            elif left[s] == 0:
                lost[s] = True
            if lost[s] is not None:
                queue.append(s)
    for i, p, t in nexts(*states[0]):
        if lost[t]:
            return [i, p]                             #@ found
    return []                                         #@ none
`,
        js: `
function firstMove(length, yours, his) {
  const n = yours.length, numbers = new Map(), states = [], back = [], open = [];
  function number(beads, turn) {                      // of a state, new ones are added
    const key = turn + ':' + beads;
    if (!numbers.has(key)) {
      numbers.set(key, states.length);
      states.push([beads, turn]);
      back.push([]);
    }
    return numbers.get(key);
  }
  function nexts([beads, turn]) {                     // [wire, place, state] for each move
    const out = [];
    for (let i = 0; i < n; i++) {
      const own = turn * n + i, other = (1 - turn) * n + i;
      for (const step of [-1, 1]) {
        let p = beads[own] + step;
        for (; p >= 0 && p < length && p !== beads[other]; p += step) {
          const after = [...beads];
          after[own] = p;
          out.push([i, p, number(after, 1 - turn)]);
        }
      }
    }
    return out;
  }
  number([...yours, ...his], 0);
  for (let s = 0; s < states.length; s++) {
    const all = nexts(states[s]);
    for (const [, , t] of all) back[t].push(s);       //@ collect
    open.push(all.length);
  }
  const lost = open.map((k) => (k === 0 ? true : null));   // null: not known yet
  const queue = states.map((_, s) => s).filter((s) => lost[s]);   //@ end
  for (const t of queue) {
    for (const s of back[t]) {
      if (lost[s] !== null) continue;
      if (lost[t]) lost[s] = false;                   //@ judge
      else if (--open[s] === 0) lost[s] = true;
      if (lost[s] !== null) queue.push(s);
    }
  }
  for (const [i, p, t] of nexts(states[0])) {
    if (lost[t]) return [i, p];                       //@ found
  }
  return [];                                          //@ none
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int n, length;
  static Map<String, Integer> numbers;
  static List<int[]> states;                          // all beads, and whose turn it is
  static List<List<Integer>> back;

  static int number(int[] state) {                    // new ones are added
    String key = Arrays.toString(state);
    Integer old = numbers.get(key);
    if (old != null) return old;
    numbers.put(key, states.size());
    states.add(state);
    back.add(new ArrayList<>());
    return states.size() - 1;
  }
  static List<int[]> nexts(int[] state) {             // {wire, place, state} for each move
    List<int[]> out = new ArrayList<>();
    int turn = state[2 * n];
    for (int i = 0; i < n; i++) {
      int own = turn * n + i, other = (1 - turn) * n + i;
      for (int step = -1; step <= 1; step += 2) {
        int p = state[own] + step;
        for (; p >= 0 && p < length && p != state[other]; p += step) {
          int[] after = state.clone();
          after[own] = p;
          after[2 * n] = 1 - turn;
          out.add(new int[]{i, p, number(after)});
        }
      }
    }
    return out;
  }
  static int[] firstMove(int length, int[] yours, int[] his) {
    n = yours.length;
    Solution.length = length;
    numbers = new HashMap<>();
    states = new ArrayList<>();
    back = new ArrayList<>();
    int[] start = Arrays.copyOf(yours, 2 * n + 1);
    for (int i = 0; i < n; i++) start[n + i] = his[i];
    number(start);
    List<Integer> open = new ArrayList<>(), queue = new ArrayList<>();
    for (int s = 0; s < states.size(); s++) {
      List<int[]> all = nexts(states.get(s));
      for (int[] move : all) back.get(move[2]).add(s);   //@ collect
      open.add(all.size());
      if (all.isEmpty()) queue.add(s);                //@ end
    }
    Boolean[] lost = new Boolean[states.size()];      // null: not known yet
    for (int s : queue) lost[s] = true;
    for (int q = 0; q < queue.size(); q++) {
      int t = queue.get(q);
      for (int s : back.get(t)) {
        if (lost[s] != null) continue;
        open.set(s, open.get(s) - 1);
        if (lost[t]) lost[s] = false;                 //@ judge
        else if (open.get(s) == 0) lost[s] = true;
        if (lost[s] != null) queue.add(s);
      }
    }
    for (int[] move : nexts(states.get(0))) {
      if (Boolean.TRUE.equals(lost[move[2]])) return new int[]{move[0], move[1]};   //@ found
    }
    return new int[0];                                //@ none
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

struct Search {
  int n, length;
  map<vector<int>, int> numbers;
  vector<vector<int>> states, back;                   // all beads, and whose turn it is

  int number(const vector<int>& state) {              // new ones are added
    auto [it, fresh] = numbers.insert({state, (int)states.size()});
    if (fresh) {
      states.push_back(state);
      back.push_back({});
    }
    return it->second;
  }
  vector<vector<int>> nexts(vector<int> state) {      // {wire, place, state} for each move
    vector<vector<int>> out;
    int turn = state[2 * n];
    for (int i = 0; i < n; i++) {
      int own = turn * n + i, other = (1 - turn) * n + i;
      for (int step : {-1, 1}) {
        int p = state[own] + step;
        for (; p >= 0 && p < length && p != state[other]; p += step) {
          vector<int> after = state;
          after[own] = p;
          after[2 * n] = 1 - turn;
          out.push_back({i, p, number(after)});
        }
      }
    }
    return out;
  }
};

vector<int> firstMove(int length, vector<int>& yours, vector<int>& his) {
  Search all{(int)yours.size(), length, {}, {}, {}};
  vector<int> start = yours, open, queue;
  start.insert(start.end(), his.begin(), his.end());
  start.push_back(0);
  all.number(start);
  for (int s = 0; s < (int)all.states.size(); s++) {
    auto moves = all.nexts(all.states[s]);
    for (auto& move : moves) all.back[move[2]].push_back(s);   //@ collect
    open.push_back(moves.size());
    if (moves.empty()) queue.push_back(s);            //@ end
  }
  vector<int> lost(all.states.size(), -1);            // -1: not known yet
  for (int s : queue) lost[s] = 1;
  for (int q = 0; q < (int)queue.size(); q++) {
    int t = queue[q];
    for (int s : all.back[t]) {
      if (lost[s] != -1) continue;
      if (lost[t]) lost[s] = 0;                       //@ judge
      else if (--open[s] == 0) lost[s] = 1;
      if (lost[s] != -1) queue.push_back(s);
    }
  }
  for (auto& move : all.nexts(all.states[0])) {
    if (lost[move[2]] == 1) return {move[0], move[1]};   //@ found
  }
  return {};                                          //@ none
}
`,
      },
    },
    {
      id: 'gaps-as-piles',
      name: 'The gaps are piles',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk joins the n gaps, and a second one stops at the first wire with room. The length of a wire does not matter at all.',
      idea: [
        'Sliding towards the other bead makes the gap smaller, by as much as you like. That is a pile from which you take. So join all gaps with **XOR**: if the result x is 0, whoever has the turn loses, and otherwise wins.',
        'Sliding away makes a gap larger. But the other one follows by just as many places, and the gap is as before. That helps nobody, and it ends, because the wire ends.',
        'To win, make the XOR 0. On wire i that takes a gap of `gap ^ x`, no other. If it is smaller than now, go towards his bead. If it is larger, go back, **as far as the wire allows**. The first wire with such a place is the answer.',
      ],
      right: [
        'With an XOR of 0 each move changes one gap, so the XOR is not 0 afterwards. Otherwise some gap has a one in the largest digit of x, and `gap ^ x` is smaller than this gap, so there is always a move that makes it 0.',
        'The winner answers a move back by following, and any other move by making a gap smaller. Both are moves towards the other bead, and a bead can make only so many of them before its wire ends. So the game comes to an end, and then it is the loser who is stuck.',
      ],
      use: 'For every game in which a larger pile can be made small again at once. Such moves change nothing about who wins.',
      views: { wires: WIRES, gaps: { type: 'grid', label: 'gap, and the gap that would win', look: 'table' } },
      *steps({ length, yours, his }) {
        const gaps = gapsOf(yours, his), table = (wish, tone = {}) => ({ rows: gaps.map((g, i) => [g, wish[i] ?? '']), top: ['gap', 'wish'], left: gaps.map((_, i) => String(i)), tone }), wish = []
        let x = 0
        for (const g of gaps) x ^= g
        yield { at: 'join', say: `The gaps are ${gaps.join(', ')}. ${gaps.length > 1 ? `Joined with XOR they give ${x}` : `With one wire the XOR is ${x}`}.`, vars: { x }, wires: show(length, yours, his, { pair: yours.flatMap((a, i) => between(a, his[i]).map((p) => [i, p])) }), gaps: table(wish) }
        for (let i = 0; x !== 0 && i < gaps.length; i++) {
          const w = gaps[i] ^ x, place = yours[i] < his[i] ? his[i] - w - 1 : his[i] + w + 1, fits = place >= 0 && place < length
          wish.push(w)
          yield { at: 'wish', say: `Wire ${i}: ${gaps[i]} XOR ${x} is ${w}. ${fits ? `For a gap of ${w} your bead goes to place ${place}, ${w > gaps[i] ? 'further away from' : 'nearer to'} his.` : 'For such a large gap the wire is too short.'}`, vars: { x, wish: w, place }, wires: fits ? show(length, yours.map((a, k) => (k === i ? place : a)), his, { good: [[i, place]], pair: between(place, his[i]).map((p) => [i, p]) }) : show(length, yours, his, { bad: [[i, yours[i]]] }), gaps: table(wish, { [fits ? 'good' : 'bad']: [[i, 1]] }) }
          if (!fits) continue
          const after = yours.map((a, k) => (k === i ? place : a)), left = gapsOf(after, his)
          yield { at: 'move', say: `${left.length > 1 ? `Now the gaps are ${left.join(', ')}, and their XOR is 0.` : 'Now there is no gap left.'} Your brother has to change that. Return [${i}, ${place}].`, vars: { x, wish: w, place }, wires: show(length, after, his, { good: [[i, place]] }), gaps: { rows: left.map((g) => [g, '']), top: ['gap', 'wish'], left: left.map((_, k) => String(k)), tone: { good: [[i, 0]] } } }
          return [i, place]
        }
        yield { at: 'lost', say: 'The XOR is 0 already, and every move of yours would change that. You have lost, so the list stays empty.', vars: { x }, wires: show(length, yours, his), gaps: table(wish) }
        return []
      },
      code: {
        python: `
def first_move(length, yours, his):
    x = 0
    for a, b in zip(yours, his):
        x ^= abs(a - b) - 1                           #@ join
    if x:
        for i, (a, b) in enumerate(zip(yours, his)):
            wish = (abs(a - b) - 1) ^ x               #@ wish
            place = b - wish - 1 if a < b else b + wish + 1
            if 0 <= place < length:
                return [i, place]                     #@ move
    return []                                         #@ lost
`,
        js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]) - 1;             //@ join
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;   //@ wish
    const place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
    if (place >= 0 && place < length) return [i, place];  //@ move
  }
  return [];                                          //@ lost
}
`,
        java: `
class Solution {
  static int[] firstMove(int length, int[] yours, int[] his) {
    int n = yours.length, x = 0;
    for (int i = 0; i < n; i++) {
      x ^= Math.abs(yours[i] - his[i]) - 1;           //@ join
    }
    for (int i = 0; x != 0 && i < n; i++) {
      int wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;   //@ wish
      int place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
      if (place >= 0 && place < length) return new int[]{i, place};   //@ move
    }
    return new int[0];                                //@ lost
  }
}
`,
        cpp: `
#include <cstdlib>
#include <vector>
using namespace std;

vector<int> firstMove(int length, vector<int>& yours, vector<int>& his) {
  int n = yours.size(), x = 0;
  for (int i = 0; i < n; i++) {
    x ^= abs(yours[i] - his[i]) - 1;                  //@ join
  }
  for (int i = 0; x != 0 && i < n; i++) {
    int wish = (abs(yours[i] - his[i]) - 1) ^ x;      //@ wish
    int place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
    if (place >= 0 && place < length) return {i, place};   //@ move
  }
  return {};                                          //@ lost
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Goes only towards the other bead', js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]) - 1;
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;
    const place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
    if (wish < Math.abs(yours[i] - his[i]) - 1) return [i, place];
  }
  return [];
}
` },
    { name: 'Forgets the end of the wire', js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]) - 1;
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;
    const place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
    return [i, place];
  }
  return [];
}
` },
    { name: 'Joins the distances', js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]);
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = Math.abs(yours[i] - his[i]) ^ x;
    const place = yours[i] < his[i] ? his[i] - wish : his[i] + wish;
    if (place >= 0 && place < length) return [i, place];
  }
  return [];
}
` },
    { name: 'Goes back when nothing else helps', js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]) - 1;
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;
    const place = yours[i] < his[i] ? his[i] - wish - 1 : his[i] + wish + 1;
    if (place >= 0 && place < length) return [i, place];
  }
  for (let i = 0; i < n; i++) {
    const back = yours[i] < his[i] ? yours[i] - 1 : yours[i] + 1;
    if (back >= 0 && back < length) return [i, back];
  }
  return [];
}
` },
    { name: 'Takes your bead for the left one', js: `
function firstMove(length, yours, his) {
  const n = yours.length;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x ^= Math.abs(yours[i] - his[i]) - 1;
  }
  for (let i = 0; x !== 0 && i < n; i++) {
    const wish = (Math.abs(yours[i] - his[i]) - 1) ^ x;
    const place = his[i] - wish - 1;
    if (place >= 0 && place < length) return [i, place];
  }
  return [];
}
` },
    { name: 'Makes the largest gap as large as the second', js: `
function firstMove(length, yours, his) {
  const gaps = yours.map((a, i) => Math.abs(a - his[i]) - 1);
  let top = 0, second = 0;
  for (let i = 1; i < gaps.length; i++) if (gaps[i] > gaps[top]) top = i;
  gaps.forEach((g, i) => { if (i !== top) second = Math.max(second, g); });
  if (gaps[top] === second) return [];
  return [top, yours[top] < his[top] ? his[top] - second - 1 : his[top] + second + 1];
}
` },
  ],
  mistakes: [
    { title: 'Trusting a way back', text: 'If you are about to lose, going back feels like winning time. But your brother follows by the same number of places, and nothing has changed except that you have less room.', wrong: 'Goes back when nothing else helps', shows: { length: 7, yours: [3], his: [4] } },
    { title: 'Counting the distance', text: 'Places 1 and 4 are 3 apart, but only 2 places lie between them, and only those can be used. With one added to every pile the XOR is another one.', wrong: 'Joins the distances', shows: { length: 6, yours: [1], his: [4] } },
    { title: 'Leaving the wire', text: 'A larger gap may need a place beyond the end. Then this wire has no winning move, and you go on to the next. A smaller gap always has room, so some wire is found.', wrong: 'Forgets the end of the wire', shows: { length: 7, yours: [1, 6], his: [3, 1] } },
    { title: 'Looking only forward', text: 'A move that makes a gap larger can win too. If you look only for smaller gaps, you find a winning move, but perhaps not the one on the first wire.', wrong: 'Goes only towards the other bead', shows: { length: 8, yours: [2, 0], his: [1, 5] } },
  ],
  questions: [
    { q: 'Why does it not matter that a gap can grow?', a: 'Because the other player can take the growth away in the very next turn. Whoever wins with plain piles plays just like that, and answers each growth by following. So the same starts are won.' },
    { q: 'Could the game go on for ever?', a: 'Only if the winner wants it to. The loser may slide to and fro, but a winner who always follows or joins the gaps to 0 pushes those beads back until they are stuck.' },
    { q: 'Is there always at most one winning place on a wire?', a: 'Yes. On this wire exactly one gap makes the XOR 0, and your bead stays on its side of the other one. So one gap means one place.' },
    { q: 'What if each bead could slide only towards the other one?', a: 'Then the gaps are plain piles. The same starts are won, but moves that make a gap larger are no longer allowed, so sometimes another wire is the first.' },
    { q: 'What if a move were at most k places long?', a: 'Then each gap counts only with its remainder when divided by k + 1. Going back is answered by following as before, by the same number of places.' },
  ],
  related: ['piles-of-stones', 'which-first-move-wins', 'coins-on-a-staircase', 'copy-your-opponent'],
}
