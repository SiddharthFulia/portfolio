const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const count = (k, one, many = `${one}s`) => `${k.toLocaleString('en-US')} ${k === 1 ? one : many}`
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const inWords = (c) => sayAll(c.flatMap((x, s) => (x ? [`${x.toLocaleString('en-US')} of length ${s + 1}`] : []))) || 'no candle'
// The plain search over the counts, with every state kept
function searcher(cuts) {
  const known = new Map()
  const after = (c) => c.flatMap((x, s) => (x ? cuts[s].map((t) => ({ from: s + 1, to: t, next: c.map((y, i) => y - (i === s ? 1 : 0) + (i === t - 1 ? 1 : 0)) })) : []))
  function won(c) {
    const key = c.join()
    if (!known.has(key)) { const all = after(c); known.set(key, !all.length || all.some((m) => !won(m.next))) }
    return known.get(key)
  }
  return { won, after, known }
}
// The table for counts from 0 to keep + 2. `bad` is a place where two more make a difference
function tableOf(cuts, keep) {
  const side = keep + 3, step = cuts.map((_, s) => side ** s), won = [], counts = (i) => step.map((w) => Math.floor(i / w) % side)
  for (let i = 0; i < side ** cuts.length; i++) {
    const c = counts(i)
    let moves = 0, good = false
    c.forEach((x, s) => { if (x) for (const t of cuts[s]) { moves++; good ||= !won[i - step[s] + (t ? (c[t - 1] < keep + 2 ? step[t - 1] : -step[t - 1]) : 0)] } })
    won.push(good || !moves)
    const s = c.findIndex((x, q) => x === keep + 2 && won[i] !== won[i - 2 * step[q]])
    if (s >= 0) return { won, step, counts, side, bad: { c, s } }
  }
  return { won, step, counts, side }
}
const folded = (x, keep) => (x > keep + 1 ? keep + ((x - keep) % 2) : x)
// An answer that does not need the table: counts above 7 go down in steps of two, the rest is a full search
const bySearch = ({ cuts, starts }) => { const { won } = searcher(cuts); return starts.map((c) => won(c.map((x) => (x > 7 ? 6 + (x % 2) : x)))) }
const WILD = [[[0], [0, 1], [2], [0, 3]], [[0], [0, 1], [2], [1, 3]], [[0], [0, 1], [2], [0, 2, 3]], [[0], [0, 1], [2], [1, 2, 3]], [[0], [0, 1], [2]], [[0], [0, 1], [2], [0]], [[0], [0, 1], [1], [2]]]
const someCuts = (r, k) => upTo(k).map((s) => upTo(s + 1).filter(() => r.chance(0.55)))
const LIST = { type: 'grid', label: 'starts: candles of each length, and the answer', look: 'table' }
const list = (starts, out, tone = {}) => ({ rows: starts.map((c, i) => [...c, out[i] === undefined ? '' : out[i] ? 'won' : 'lost']), top: [...starts[0].map((_, s) => `len ${s + 1}`), 'you'], left: starts.map((_, i) => String(i)), tone })
// Lengths 1 and 2 as rows and columns, the longer ones as in the state `rest`
function slice({ won, step, side }, cuts, rest = [], tone = {}) {
  const wide = cuts.length > 1 ? side : 1, more = rest.slice(2).reduce((sum, x, i) => sum + x * step[i + 2], 0)
  const at = (r, c) => won[r * step[0] + (cuts.length > 1 ? c * step[1] : 0) + more]
  return { rows: upTo(side).map((r) => upTo(wide).map((c) => (at(r, c) === undefined ? '' : at(r, c) ? 'won' : 'lost'))), top: cuts.length > 1 ? upTo(wide).map(String) : ['alone'], left: upTo(side).map(String), tone }
}

export default {
  rank: 23048,
  title: 'Any pile game where the last move loses',
  known: ['Misère play', 'Sprague-Grundy theorem'],
  also: ['misere quotient', 'misere nim', 'wild games', 'indistinguishability quotient', 'last player to move loses', 'Plambeck'],
  level: 'very hard',
  sections: ['graph-search', 'bits'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'memoization', 'dynamic programming', 'maths', 'remainders'],
  topics: [],
  about: 'Candles are cut down by rules from a card, and whoever makes the last cut loses. Say for many starts, with up to a billion candles, who wins.',

  task: [
    'Candles of the lengths 1 to 4 stand on a table. A card says how they may be cut: `cuts[0]` lists the lengths to which a candle of length 1 may be cut, `cuts[1]` those for length 2, and so on. Each of them is shorter than before, and 0 means that the candle is gone. A list may be empty, then such a candle stays as it is.',
    'Two players cut in turns, always one candle once. **Whoever makes the last cut loses.** So a player who finds nothing to cut has won.',
    'Each row of `starts` says how many candles of length 1, 2 and so on there are. Both play as well as they can. Return for each start whether the player who begins wins.',
  ],
  call: {
    name: 'winners',
    takes: {
      cuts: { type: 'int[][]', label: 'Cuts for each length', min: 0, max: 3, least: 1, upTo: 4, most: 4 },
      starts: { type: 'int[][]', label: 'Candles of each length', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 6 },
    },
    gives: 'bool[]',
    valid({ cuts, starts }) {
      if (cuts.some((to, s) => to.some((t, i) => t > s || (i && t <= to[i - 1])))) return 'A candle is only cut to shorter lengths, listed from small to large.'
      if (starts.some((c) => c.length !== cuts.length)) return 'Every start needs one number for each length.'
    },
  },
  examples: [
    { in: { cuts: [[0], [0, 1]], starts: [[5, 0], [3, 2], [6, 40]] }, out: [false, true, false], why: 'Five candles of length 1 are five cuts, and the fifth is yours. With [3, 2] you take one of length 1 away, and every cut that follows can be answered. In [6, 40] the numbers of both lengths are even, and then it is you who gets answered.' },
    { in: { cuts: [[0], [0, 1], [2]], starts: [[0, 0, 1], [1, 0, 1], [0, 0, 7]] }, out: [false, true, false], why: 'A single candle of length 3 has to be cut to 2. The other one cuts it to 1, and the last cut is yours. With a candle of length 1 beside it you take that one away first.' },
    { in: { cuts: [[], [1]], starts: [[9, 0], [9, 1], [0, 2]] }, out: [true, false, true], why: 'Candles of length 1 can never be cut here. In the first start there is nothing to do, so you have won at once. In the others each candle of length 2 is good for exactly one cut.' },
  ],
  limits: [
    { is: 'Up to 4 lengths', so: 'The cards are few: there are 1,098 of them. The numbers of candles are what makes it large.' },
    { is: 'Up to 50,000 starts', so: 'All of them use the same card. So work out something for the card once, and only look it up for each start.' },
    { is: 'Up to 1,000,000,000 candles of each length', so: 'No table over all counts is possible, and not even one step for each candle.' },
  ],
  hints: [
    'If the last cut won, each length would get a number, and the XOR would decide. Here that goes wrong, and not only if all candles are short. Try the card [[0], [0, 1], [2]] by hand.',
    'Work out small counts by a full search and look at the table. What happens if you add two candles of the same length to a start that already has a few of them?',
    'Suppose two more make no difference from a certain count on. Then a small table is enough, and every larger count is taken down in steps of two. But how can the small table itself show that this is true for all counts?',
  ],
  asks: {
    views: { candles: { type: 'row', label: 'candles by length', bars: true } },
    *steps() {
      yield { say: 'The second start: three candles of length 1 and two of length 2.', candles: { cells: [1, 1, 1, 2, 2] } }
      yield { say: 'One cut is one candle. A candle of length 2 may go down to 1, or to 0, which takes it away.', candles: { cells: [1, 1, 1, 1, 2], tone: { now: [3] } } }
      yield { say: 'From a candle of length 1 nothing is left after a cut, so it goes as a whole.', candles: { cells: [1, 1, 1, 2, 2], tone: { gone: [0] } } }
      yield { say: 'The first start has only five short candles. You cut the first, the third and the fifth.', candles: { cells: [1, 1, 1, 1, 1], tone: { now: [0, 2, 4], pair: [1, 3] } } }
      yield { say: 'The fifth cut is the last one, and whoever makes it loses. So the answer for [5, 0] is false.', candles: { cells: [1, 1, 1, 1, 1], tone: { bad: [4], gone: [0, 1, 2, 3] } } }
    },
  },
  hidden: [
    { name: 'No candles at all', in: { cuts: [[0]], starts: [[0]] }, breaks: 'Calling a player without a cut the loser. The last cut was made by the other one, so you have won.', catches: ['Plays as if the last cut won'] },
    { name: 'A card with an empty list', in: { cuts: [[], [], [1, 2]], starts: [[4, 1, 0], [1, 1, 1], [0, 3, 2], [0, 0, 5]] }, breaks: 'Waiting for all candles to be gone. Those of length 1 and 2 stay for ever, and only the others count.', catches: ['Plays as if the last cut won'] },
    { name: 'Lengths that act like length 1', in: { cuts: [[0], [1], [0, 2]], starts: [[0, 0, 1], [0, 1, 1], [1, 1, 1], [0, 0, 2]] }, breaks: 'Reversing only when every candle has length 1. Here length 3 has the number 1 and length 2 the number 0, so the exception holds for them as well.', catches: ['Reverses only for candles of length 1'] },
    { name: 'One long candle', in: { cuts: [[0], [0, 1], [2]], starts: [[0, 0, 1], [0, 0, 2], [1, 0, 3], [2, 0, 1]] }, breaks: 'The rule that only the numbers 0 and 1 are turned round. Length 3 has the number 0, and behind it stands a candle with the number 2.', catches: ['Reverses when all numbers are at most 1'] },
    { name: 'A way past length 3', in: { cuts: [[0], [0, 1], [2], [0]], starts: [[0, 0, 1, 1], [0, 0, 1, 2], [0, 0, 3, 1], [0, 1, 1, 1]] }, breaks: 'The rule that only the numbers 0 and 1 are turned round. All numbers here are 0 or 1, and still it does not hold.', catches: ['Reverses when all numbers are at most 1'] },
    { name: 'Three are not like one', in: { cuts: [[0], [0, 1], [2], [0, 3]], starts: [[1, 0, 0, 1], [1, 0, 0, 3], [0, 0, 1, 3], [0, 0, 0, 3]] }, breaks: 'Believing after a few cards that two more make no difference from the first one on. For length 4 that begins later here.', catches: ['Takes for granted that three are like one'] },
    { name: 'Three are not like one, second card', in: { cuts: [[0], [0, 1], [2], [1, 3]], starts: [[0, 1, 0, 1], [0, 3, 0, 1], [2, 3, 0, 3], [0, 0, 1, 2]] }, breaks: 'Checking only the longest candles. Here it is length 2 of which three are not like one, and only if a candle of length 4 stands beside them.', catches: ['Takes for granted that three are like one'] },
    { name: 'Every cut allowed', in: { cuts: [[0], [0, 1], [0, 1, 2], [0, 1, 2, 3]], starts: [[1, 1, 1, 0], [3, 0, 0, 0], [0, 2, 0, 1], [0, 0, 1, 1], [2, 2, 0, 0], [1, 2, 0, 0]] }, breaks: 'Turning every answer round. With a long candle on the table the same starts win as in the game where the last cut wins.', catches: ['Turns every answer round'] },
    { name: 'Zero, two and four', in: { cuts: [[0], [0, 1]], starts: [[1, 0], [1, 2], [1, 4], [0, 2], [2, 0], [0, 1]] }, breaks: 'Looking only at odd and even. Two candles of length 2 are not the same as none, because their cuts can change who gets the last one.', catches: ['Looks only at odd and even'] },
    { name: 'Up to eight of each length', size: 8, make: (r, n) => ({ cuts: [[0], [0, 1], [2], [0, 2, 3]], starts: r.list(40, () => r.ints(4, 0, Math.max(1, Math.min(8, n)))) }), breaks: 'Folding too early. Counts up to 8 are small enough to compare each answer with a full search.', catches: ['Takes for granted that three are like one'] },
    { name: 'Two hundred of each length', size: 200, make: (r, n) => ({ cuts: [[0], [0, 1], [2], [0, 1, 2, 3]], starts: [[n, n, n, n], [n, n - 1, n, n - 1], [n - 1, 0, n, 1]] }), want: bySearch, breaks: 'Keeping an answer for every state of the counts. With 800 candles of four lengths there are billions of them.', catches: ['every-state'] },
    { name: 'Largest numbers, two at a time', size: 50000, make: (r, n) => ({ cuts: WILD[0], starts: r.list(n, () => r.list(4, () => (r.chance(0.3) ? r.int(0, 3) : r.int(999999990, 1000000000)))) }), want: bySearch, breaks: 'A step for each candle, or for each pair of them. A billion of a length has to be folded with one remainder.', catches: ['every-state', 'Takes for granted that three are like one'] },
    { name: 'Most starts, by chance', size: 50000, make: 'random', want: bySearch, breaks: 'Working the card out anew for each start. All 50,000 starts belong to the same card.', catches: ['every-state'] },
  ],
  random: (r, n) => {
    if (n) return { cuts: WILD[3], starts: r.list(n, () => r.list(4, () => r.pick([r.int(0, 5), r.int(0, 1000), r.int(0, 1000000000)]))) }
    const cuts = r.chance(0.4) ? r.pick(WILD) : someCuts(r, r.int(1, 4))
    return { cuts, starts: r.list(r.int(1, 6), () => cuts.map(() => r.int(0, 3))) }
  },
  worst: (n) => ({ cuts: WILD[3], starts: upTo(n).map((i) => [1000000000 - (i % 7), i, 999999999, i >> 1]) }),

  approaches: [
    {
      id: 'every-state',
      name: 'Judge every state of the counts',
      time: 'O(nᵏ · k²)', space: 'O(nᵏ)', growth: false,
      cost: 'n is the number of candles, k the number of lengths. Four lengths with 200 candles each leave billions of states, and with a billion candles not even one way through the game fits into the memory.',
      idea: [
        'Which candle is which does not matter, only how many there are of each length. So a state is a short list of counts.',
        'A state without any cut is **won**, because the other one has made the last cut. Any other state is won if one cut leads to a state that is lost for the other one.',
        'The same counts come up in many orders. So keep the answer for each state and look it up the next time.',
      ],
      right: 'Each cut makes the candles shorter in sum, so the game ends, and the function never comes back to the same state. Every answer rests on those of states that are closer to the end, where the rule of the game itself gives the answer.',
      use: 'For small numbers of candles, and as a check for every rule that somebody claims for such games.',
      views: { starts: LIST, candles: { type: 'map', label: 'cut (from → to) and what it leaves' } },
      *steps({ cuts, starts }) {
        const { won, after, known } = searcher(cuts), out = []
        yield { at: [], say: `The card: ${cuts.map((to, s) => `${s + 1} → ${to.join(' or ') || 'nothing'}`).join(', ')}. Judge the starts one by one.`, vars: {}, starts: list(starts, out), candles: { pairs: new Map() } }
        for (const c of starts) {
          const i = out.length, all = after(c), before = known.size
          out.push(won(c))
          const here = { starts: list(starts, out, { now: [[i, c.length]] }), candles: { pairs: new Map(all.map((m) => [`${m.from} → ${m.to}`, won(m.next) ? 'won' : 'lost'])), tone: { good: all.filter((m) => !won(m.next)).map((m) => `${m.from} → ${m.to}`) } } }
          const states = known.size - before
          if (!all.length) yield { at: ['empty', 'done'], say: `Start ${i} has ${inWords(c)}. Nothing can be cut, so whoever begins has won.`, vars: {}, ...here }
          else if (out[i]) { const m = all.find((x) => !won(x.next)); yield { at: ['cut', 'done'], say: `Start ${i} has ${inWords(c)}. Cutting ${m.from} to ${m.to} leaves a state that is lost for the other one: won. ${count(states, 'new state')}.`, vars: {}, ...here } } else yield { at: ['cut', 'done'], say: `Start ${i} has ${inWords(c)}. Every cut leaves a state that the other one wins: lost. ${count(states, 'new state')}.`, vars: {}, ...here }
        }
        return out
      },
      code: {
        python: `
def winners(cuts, starts):
    known = {}

    def won(state):
        if state not in known:
            after = []
            for s, to in enumerate(cuts):
                if state[s]:
                    for t in to:
                        count = list(state)
                        count[s] -= 1
                        if t:
                            count[t - 1] += 1
                        after.append(tuple(count))
            if not after:
                known[state] = True                      #@ empty
            else:
                known[state] = any(not won(state) for state in after)   #@ cut
        return known[state]

    return [won(tuple(start)) for start in starts]       #@ done
`,
        js: `
function winners(cuts, starts) {
  const known = new Map();

  function won(state) {
    const key = state.join();
    if (known.has(key)) return known.get(key);
    const after = [];
    cuts.forEach((to, s) => {
      if (!state[s]) return;
      for (const t of to) {
        const count = [...state];
        count[s]--;
        if (t) count[t - 1]++;
        after.push(count);
      }
    });
    let good = true;                                 //@ empty
    if (after.length) {
      good = after.some((next) => !won(next));       //@ cut
    }
    known.set(key, good);
    return good;
  }

  return starts.map(won);                            //@ done
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int[][] cuts;
  static Map<List<Integer>, Boolean> known;

  static boolean won(List<Integer> state) {
    Boolean mark = known.get(state);
    if (mark != null) return mark;
    boolean good = true;                             //@ empty
    for (int s = 0; s < cuts.length; s++) {
      if (state.get(s) > 0 && cuts[s].length > 0) good = false;
    }
    for (int s = 0; s < cuts.length && !good; s++) {
      if (state.get(s) == 0) continue;
      for (int t : cuts[s]) {
        List<Integer> count = new ArrayList<>(state);
        count.set(s, count.get(s) - 1);
        if (t > 0) count.set(t - 1, count.get(t - 1) + 1);
        if (!won(count)) good = true;                //@ cut
      }
    }
    known.put(state, good);
    return good;
  }

  static boolean[] winners(int[][] cuts, int[][] starts) {
    Solution.cuts = cuts;
    known = new HashMap<>();
    boolean[] out = new boolean[starts.length];
    for (int i = 0; i < starts.length; i++) {
      List<Integer> state = new ArrayList<>();
      for (int x : starts[i]) state.add(x);
      out[i] = won(state);                           //@ done
    }
    return out;
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

struct Search {
  const vector<vector<int>>& cuts;
  map<vector<int>, bool> known;

  bool won(const vector<int>& state) {
    const auto mark = known.find(state);
    if (mark != known.end()) return mark->second;
    bool good = true;                                //@ empty
    for (size_t s = 0; s < cuts.size(); s++) {
      if (state[s] > 0 && !cuts[s].empty()) good = false;
    }
    for (size_t s = 0; s < cuts.size() && !good; s++) {
      if (state[s] == 0) continue;
      for (int t : cuts[s]) {
        vector<int> count = state;
        count[s]--;
        if (t > 0) count[t - 1]++;
        if (!won(count)) good = true;                //@ cut
      }
    }
    return known[state] = good;
  }
};

vector<bool> winners(const vector<vector<int>>& cuts, const vector<vector<int>>& starts) {
  Search search{cuts, {}};
  vector<bool> out;
  for (const auto& start : starts) out.push_back(search.won(start));   //@ done
  return out;
}
`,
      },
    },
    {
      id: 'small-table-that-proves-itself',
      name: 'A small table that proves itself',
      time: 'O(s · k + (m + 3)ᵏ · k²)', space: 'O((m + 3)ᵏ)', growth: false,
      cost: 's is the number of starts, k the number of lengths, and m the count from which two more make no difference. For every card with up to four lengths m is 0, 1 or 2, so the table has 625 places at most.',
      idea: [
        'Guess that from `keep` candles of a length on, **two more make no difference**. Then a count above keep + 2 can be taken down by 2 again and again, and every state has a place in a table with the counts 0 to keep + 2.',
        'Fill this table like in the full search. A cut can only raise the count of a shorter length. If that goes beyond the table, step back by 2.',
        'Then let the table **check the guess**: wherever a count is keep + 2, the answer has to be the same as with keep. If one place differs, the guess was wrong, and the next larger `keep` is tried. If none does, take down the counts of each start and look up the answer.',
      ],
      right: [
        'Say the check went well, and take any state, however large. Bring each count down by twos until it is at most keep + 2. Both states have the same cuts, since a count is 0 in both or in none. After the same cut the counts still agree, or both are at least `keep` and differ by an even number.',
        'For such states the table gives one and the same answer, and that is just what was checked. So the rule “won if a cut leads to lost” holds for the large state if it holds for the small one. Going up from short games to long ones, the table is right for all. That some `keep` passes was tried out for all 1,098 cards with up to four lengths.',
      ],
      use: 'For games in which the last move loses and the numbers of the other game fail. The check is done anew for each game, so nothing has to be believed.',
      views: { table: { type: 'grid', label: 'how many of length 1 (down) and 2 (across)', look: 'table' }, starts: LIST },
      *steps({ cuts, starts }) {
        const out = []
        let keep = 0, t = tableOf(cuts, keep)
        const more = cuts.length > 2 ? ', without longer ones' : ''
        yield { at: 'begin', say: `First guess: from 0 candles on, two more make no difference. Then counts from 0 to 2 are enough${more}. Without a cut you have won.`, vars: { keep }, table: slice({ ...t, won: [true] }, cuts, [], { now: [[0, 0]] }), starts: list(starts, out) }
        while (t.bad) {
          const { c, s } = t.bad, col = cuts.length > 1 ? c[1] : 0, low = c.map((x, i) => x - (i === s ? 2 : 0))
          const two = s < 2 ? [[low[0], cuts.length > 1 ? low[1] : 0]] : []
          yield { at: ['fill', 'differ'], say: `With ${inWords(c)} you have ${t.won.at(-1) ? 'won' : 'lost'}, but not with ${inWords(low)}. So the guess ${keep} is wrong.`, vars: { keep }, table: slice(t, cuts, c, { bad: [[c[0], col], ...two] }) }
          keep++
          t = tableOf(cuts, keep)
        }
        const last = keep + 2, edge = upTo(t.side).flatMap((i) => (cuts.length > 1 ? [[last, i], [i, last]] : [[last, 0]])), base = upTo(t.side).flatMap((i) => (cuts.length > 1 ? [[keep, i], [i, keep]] : [[keep, 0]]))
        yield { at: ['fill', 'same'], say: `Guess ${keep}, counts 0 to ${last}. Each place with a ${last} agrees with the one that has ${keep} instead${more ? ', also with longer candles' : ''}. So the guess is right.`, vars: { keep }, table: slice(t, cuts, [], { pair: base.filter(([r, c]) => r !== last && (cuts.length < 2 || c !== last)), good: edge }) }
        for (const c of starts) {
          const small = c.map((x) => folded(x, keep)), i = out.length
          out.push(t.won[small.reduce((sum, x, s) => sum + x * t.step[s], 0)])
          yield { at: ['fold', 'done'], say: `Start ${i}: [${c.join(', ')}] ${small.join() === c.join() ? 'is in the table as it is' : `becomes [${small.join(', ')}], in steps of two`}. You have ${out[i] ? 'won' : 'lost'}.`, vars: { keep }, table: slice(t, cuts, small, { now: [[small[0], cuts.length > 1 ? small[1] : 0]] }), starts: list(starts, out, { now: [[i, c.length]] }) }
        }
        return out
      },
      code: {
        python: `
def winners(cuts, starts):
    k = len(cuts)

    def table(keep):
        side = keep + 3                                  # counts from 0 to keep + 2
        step = [side ** s for s in range(k)]
        won = []
        for i in range(side ** k):
            have = [i // step[s] % side for s in range(k)]
            after = []
            for s in range(k):
                for t in cuts[s] if have[s] else []:
                    j = i - step[s]
                    if t:
                        j += step[t - 1] if have[t - 1] < keep + 2 else -step[t - 1]
                    after.append(won[j])
            won.append(not after or False in after)      #@ fill
            for s in range(k):
                if have[s] == keep + 2 and won[i] != won[i - 2 * step[s]]:
                    return None                          #@ differ
        return won                                       #@ same

    keep = 0                                             #@ begin
    won = table(keep)
    while won is None:
        keep += 1
        won = table(keep)
    out = []
    for start in starts:
        place = 0
        for x in reversed(start):
            if x > keep + 1:
                x = keep + (x - keep) % 2                #@ fold
            place = place * (keep + 3) + x
        out.append(won[place])                           #@ done
    return out
`,
        js: `
function winners(cuts, starts) {
  const k = cuts.length;

  function table(keep) {
    const side = keep + 3, step = cuts.map((_, s) => side ** s), won = [];
    for (let i = 0; i < side ** k; i++) {   // counts from 0 to keep + 2
      const have = step.map((w) => Math.floor(i / w) % side);
      const after = [];
      for (let s = 0; s < k; s++) {
        for (const t of have[s] ? cuts[s] : []) {
          let j = i - step[s];
          if (t) j += have[t - 1] < keep + 2 ? step[t - 1] : -step[t - 1];
          after.push(won[j]);
        }
      }
      won.push(!after.length || after.includes(false));   //@ fill
      for (let s = 0; s < k; s++) {
        if (have[s] === keep + 2 && won[i] !== won[i - 2 * step[s]]) {
          return null;                               //@ differ
        }
      }
    }
    return won;                                      //@ same
  }

  let keep = 0;                                      //@ begin
  let won = table(keep);
  while (!won) won = table(++keep);
  return starts.map((start) => {
    let place = 0;
    for (let s = k - 1; s >= 0; s--) {
      let x = start[s];
      if (x > keep + 1) x = keep + (x - keep) % 2;   //@ fold
      place = place * (keep + 3) + x;
    }
    return won[place];                               //@ done
  });
}
`,
        java: `
class Solution {
  static boolean[] table(int[][] cuts, int keep) {
    int k = cuts.length, side = keep + 3;   // counts from 0 to keep + 2
    int[] step = new int[k + 1], have = new int[k];
    step[0] = 1;
    for (int s = 0; s < k; s++) step[s + 1] = step[s] * side;
    boolean[] won = new boolean[step[k]];
    for (int i = 0; i < step[k]; i++) {
      boolean any = false, good = false;
      for (int s = 0; s < k; s++) have[s] = i / step[s] % side;
      for (int s = 0; s < k; s++) {
        if (have[s] == 0) continue;
        for (int t : cuts[s]) {
          int j = i - step[s];
          if (t > 0) j += have[t - 1] < keep + 2 ? step[t - 1] : -step[t - 1];
          any = true;
          good |= !won[j];
        }
      }
      won[i] = good || !any;                         //@ fill
      for (int s = 0; s < k; s++) {
        if (have[s] == keep + 2 && won[i] != won[i - 2 * step[s]]) {
          return null;                               //@ differ
        }
      }
    }
    return won;                                      //@ same
  }

  static boolean[] winners(int[][] cuts, int[][] starts) {
    int keep = 0;                                    //@ begin
    boolean[] won = table(cuts, keep);
    while (won == null) won = table(cuts, ++keep);
    boolean[] out = new boolean[starts.length];
    for (int i = 0; i < starts.length; i++) {
      int place = 0;
      for (int s = cuts.length - 1; s >= 0; s--) {
        int x = starts[i][s];
        if (x > keep + 1) x = keep + (x - keep) % 2;   //@ fold
        place = place * (keep + 3) + x;
      }
      out[i] = won[place];                           //@ done
    }
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

// Empty if two more candles make a difference somewhere
vector<bool> table(const vector<vector<int>>& cuts, int keep) {
  const int k = cuts.size(), side = keep + 3;   // counts from 0 to keep + 2
  vector<int> step(k + 1, 1), have(k);
  for (int s = 0; s < k; s++) step[s + 1] = step[s] * side;
  vector<bool> won(step[k]);
  for (int i = 0; i < step[k]; i++) {
    bool any = false, good = false;
    for (int s = 0; s < k; s++) have[s] = i / step[s] % side;
    for (int s = 0; s < k; s++) {
      if (have[s] == 0) continue;
      for (int t : cuts[s]) {
        int j = i - step[s];
        if (t > 0) j += have[t - 1] < keep + 2 ? step[t - 1] : -step[t - 1];
        any = true;
        if (!won[j]) good = true;
      }
    }
    won[i] = good || !any;                           //@ fill
    for (int s = 0; s < k; s++) {
      if (have[s] == keep + 2 && won[i] != won[i - 2 * step[s]]) {
        return {};                                   //@ differ
      }
    }
  }
  return won;                                        //@ same
}

vector<bool> winners(const vector<vector<int>>& cuts, const vector<vector<int>>& starts) {
  int keep = 0;                                      //@ begin
  vector<bool> won = table(cuts, keep), out;
  while (won.empty()) won = table(cuts, ++keep);
  for (const auto& start : starts) {
    int place = 0;
    for (int s = (int)cuts.size() - 1; s >= 0; s--) {
      int x = start[s];
      if (x > keep + 1) x = keep + (x - keep) % 2;   //@ fold
      place = place * (keep + 3) + x;
    }
    out.push_back(won[place]);                       //@ done
  }
  return out;
}
`,
      },
    },
  ],
  // Four rules with the numbers of the other game, and two small tables that were never checked
  wrong: [
    ...[
      ['Plays as if the last cut won', 'all !== 0'],
      ['Turns every answer round', 'all === 0'],
      ['Reverses only for candles of length 1', 'c.slice(1).some((x) => x > 0) ? all !== 0 : all === 0'],
      ['Reverses when all numbers are at most 1', 'c.some((x, s) => x > 0 && g[s + 1] > 1) ? all !== 0 : all === 0'],
    ].map(([name, rule]) => ({
      name,
      js: `
function winners(cuts, starts) {
  const g = [0];
  for (const to of cuts) { const near = new Set(to.map((t) => g[t])); let w = 0; while (near.has(w)) w++; g.push(w); }
  return starts.map((c) => {
    const all = c.reduce((sum, x, s) => (x % 2 ? sum ^ g[s + 1] : sum), 0);
    return ${rule};
  });
}
`,
    })),
    ...[['Looks only at odd and even', 'x % 2'], ['Takes for granted that three are like one', 'x > 2 ? 2 - x % 2 : x']].map(([name, fold]) => ({
      name,
      js: `
function winners(cuts, starts) {
  const known = new Map();
  function won(c) {
    const key = c.join();
    if (known.has(key)) return known.get(key);
    const after = [];
    c.forEach((x, s) => { if (x) for (const t of cuts[s]) { const d = [...c]; d[s]--; if (t) d[t - 1]++; after.push(d); } });
    const good = !after.length || after.some((d) => !won(d));
    known.set(key, good);
    return good;
  }
  return starts.map((c) => won(c.map((x) => ${fold})));
}
`,
    })),
  ],
  mistakes: [
    { title: 'Turning the known rule round', text: 'It looks as if a game where the last move loses were the opposite. But while long candles are there, the good player decides who gets the last one, and wins the same starts in both games.', wrong: 'Turns every answer round', shows: { cuts: [[0], [0, 1]], starts: [[2, 1]] } },
    { title: 'Trusting the rule with the numbers 0 and 1', text: 'For piles of stones it is right: play as usual until every pile has the number 0 or 1, and then turn round. It needs games in which a number 0 never hides a 2 behind it. A candle of length 3 that can only go to 2 does just that.', wrong: 'Reverses when all numbers are at most 1', shows: { cuts: [[0], [0, 1], [2]], starts: [[2, 0, 1]] } },
    { title: 'Guessing the pattern without a check', text: 'On most cards two more candles make no difference from the first one on. On four cards out of 1,024 it takes until the second one, and a table that stops too early gives wrong answers there.', wrong: 'Takes for granted that three are like one', shows: { cuts: [[0], [0, 1], [2], [0, 2, 3]], starts: [[1, 0, 0, 3]] } },
    { title: 'A player without a cut has not lost', text: 'The one who cannot cut is the winner here, because the other one has just made the last cut. So the empty table counts as won.', wrong: 'Plays as if the last cut won', shows: { cuts: [[0], [0]], starts: [[0, 0]] } },
  ],
  questions: [
    { q: 'Why does one number for each pile not work any more?', a: 'If the last move wins, two equal piles cancel out, because every move can be copied. If the last move loses, the copier is the one who takes the last one. So a pair is worth nothing only as long as something else is there, and that “something else” is not seen in a number.' },
    { q: 'What is a misère quotient?', a: 'Call two positions equal if they give the same result beside every third one. The classes of this are the quotient, and they can be added like in a small multiplication table. The table here is a simple form of it: positions that are folded to the same counts are surely equal.' },
    { q: 'Does it always come to an end?', a: 'No. With a fifth length there are cards for which even the guess 39 fails, for example with 1 → 0, 2 → 0 or 1, 3 → 2, 4 → 1, 2 or 3, 5 → 0 or 3. For such games other tools are needed, and for some no end is known.' },
    { q: 'Why does the table need the count keep + 2?', a: 'With keep and keep + 1 alone nothing could be compared. The next count has the same remainder as `keep` but different neighbours: a cut leads from it to keep + 1 and not to keep − 1. That is exactly the case the check is about.' },
    { q: 'Could I search up to ten candles of each length and go on from there?', a: 'That gives right answers here, but it is a belief and not a proof, and the table is larger than needed. The check costs nothing and turns the same idea into a reason.' },
  ],
  related: ['last-stone-loses', 'piles-with-allowed-moves', 'many-tokens-on-a-network', 'piles-of-stones'],
}
