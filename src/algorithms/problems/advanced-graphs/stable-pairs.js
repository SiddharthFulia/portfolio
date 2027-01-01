const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const A = (i) => `A${i}`
const W = (i) => `W${i}`
const TOP = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
const ranksOf = (lists) => lists.map((row) => { const rank = Array(row.length); row.forEach((x, i) => { rank[x] = i }); return rank })
// An apprentice and a workshop who would both rather have each other, or null
function coupleIn(place, apprentices, workshops) {
  const wish = ranksOf(apprentices), rank = ranksOf(workshops), owner = Array(place.length)
  place.forEach((w, a) => { owner[w] = a })
  for (const a of upTo(place.length)) for (const w of upTo(place.length)) if (wish[a][w] < wish[a][place[a]] && rank[w][a] < rank[w][owner[w]]) return [a, w]
  return null
}
// Both tables of wishes. Tones are given as pairs [apprentice, workshop] and shown in both of them
function tables(apprentices, workshops) {
  const wish = ranksOf(apprentices), rank = ranksOf(workshops), n = apprentices.length, top = upTo(n).map((i) => TOP[i] ?? `${i + 1}th`)
  const turn = (tone, f) => Object.fromEntries(Object.entries(tone).map(([k, pairs]) => [k, pairs.map(f)]))
  return (tone = {}) => ({
    wishes: { rows: apprentices.map((row) => row.map(W)), left: upTo(n).map(A), top, tone: turn(tone, ([a, w]) => [a, wish[a][w]]) },
    favours: { rows: workshops.map((row) => row.map(A)), left: upTo(n).map(W), top, tone: turn(tone, ([a, w]) => [w, rank[w][a]]) },
  })
}
const pairsOf = (place) => place.flatMap((w, a) => (w >= 0 ? [[a, w]] : []))
const WISHES = { type: 'grid', label: 'whom the apprentices want, favourite first' }
const FAVOURS = { type: 'grid', label: 'whom the workshops want, favourite first' }

export default {
  rank: 323,
  title: 'Stable pairs',
  known: ['stable marriage problem', 'Gale–Shapley algorithm', 'deferred acceptance'],
  also: ['stable matching', 'pairs by preference lists'],
  level: 'medium',
  tags: ['matching', 'greedy', 'simulation'],
  topics: [],
  about: 'Apprentices and workshops rank each other. Form pairs so that no two of them would both rather leave their partners for each other.',

  task: [
    'As many apprentices as workshops look for each other, both numbered from 0, and every workshop takes one apprentice. `apprentices[a]` lists all workshops in the order in which apprentice `a` would like them, the favourite first. `workshops[w]` lists all apprentices in the same way.',
    'An arrangement is **stable** if there is no apprentice and no workshop who would both rather have each other than the partner they got. Such a couple would soon break up two pairs.',
    'Return a stable arrangement as a list: at place `a` stands the workshop of apprentice `a`. There is always at least one. If there are several, any of them is right.',
  ],
  call: {
    name: 'stablePairs',
    takes: {
      apprentices: { type: 'int[][]', label: 'Wishes of the apprentices', min: 0, max: 199, least: 1, upTo: 200, most: 5 },
      workshops: { type: 'int[][]', label: 'Wishes of the workshops', min: 0, max: 199, least: 1, upTo: 200, most: 5 },
    },
    gives: 'int[]',
    valid({ apprentices, workshops }) {
      const n = apprentices.length, full = (row) => row.length === n && new Set(row).size === n && row.every((x) => x < n)
      if (workshops.length !== n) return `There have to be as many workshops as apprentices, not ${workshops.length} and ${n}.`
      const a = apprentices.findIndex((row) => !full(row)), w = workshops.findIndex((row) => !full(row))
      if (a >= 0) return `Apprentice ${a} has to list each workshop from 0 to ${n - 1} once.`
      if (w >= 0) return `Workshop ${w} has to list each apprentice from 0 to ${n - 1} once.`
    },
  },
  same: (got, want, { apprentices, workshops }) => Array.isArray(got) && got.length === want.length && new Set(got).size === want.length && got.every((w) => Number.isInteger(w) && w >= 0 && w < want.length) && !coupleIn(got, apprentices, workshops),
  examples: [
    { in: { apprentices: [[3, 1, 2, 0], [1, 3, 2, 0], [1, 0, 3, 2], [3, 2, 0, 1]], workshops: [[2, 0, 1, 3], [2, 1, 3, 0], [3, 1, 0, 2], [2, 1, 0, 3]] }, out: [0, 3, 1, 2], why: 'Apprentice 0 only gets the last choice. But workshops 3, 1 and 2 all have somebody they like better, so nobody breaks up a pair.' },
    { in: { apprentices: [[0, 1], [1, 0]], workshops: [[1, 0], [0, 1]] }, out: [0, 1], why: 'Both apprentices have their favourite, so they want no change. [1, 0] is right as well: there both workshops have theirs.' },
    { in: { apprentices: [[2, 0, 1], [2, 0, 1], [2, 0, 1]], workshops: [[1, 2, 0], [1, 2, 0], [1, 2, 0]] }, out: [1, 2, 0], why: 'All agree. The most wanted apprentice 1 gets the most wanted workshop 2, apprentice 2 the next one, and apprentice 0 what is left.' },
  ],
  limits: [
    { is: '1 to 200 apprentices and as many workshops', so: 'With 20 on each side there are already more than two quintillion arrangements. Trying them all is out of the question.' },
    { is: 'Every list names everybody once, without ties', so: 'Of any two, everybody knows who is preferred. So each question between two partners has a clear answer.' },
  ],
  hints: [
    'Let every apprentice ask the favourite workshop. Where only one asks, all is well for now. What should a workshop do when two ask?',
    'A workshop has said yes, and later somebody better asks. If it may not change its mind, what does that lead to? And if it may?',
    'Watch one workshop from the beginning to the end. Can its partner ever become worse for it?',
  ],
  asks: {
    views: { wishes: WISHES, favours: FAVOURS },
    *steps({ apprentices, workshops }) {
      const show = tables(apprentices, workshops), bad = [3, 1, 0, 2], good = [0, 3, 1, 2]
      yield { say: 'Four apprentices, A0 to A3, rank four workshops, W0 to W3, and the other way round. A0 would like W3 best and W0 least.', ...show() }
      yield { say: 'Wanted is one workshop for each apprentice so that no two have a reason to leave their partners for each other.', ...show() }
      yield { say: 'Say A0 gets W3, A1 gets W1, A2 gets W0 and A3 gets W2. Every pair is marked in both tables.', ...show({ pair: pairsOf(bad) }) }
      yield { say: 'A2 would rather have W1 than W0, and W1 would rather have A2 than A1. In both rows they stand further left than the partner.', ...show({ pair: pairsOf(bad), bad: [[2, 1]] }) }
      yield { say: 'The two would soon call each other, and two pairs break up. So this arrangement is not stable.', ...show({ pair: pairsOf(bad), bad: [[2, 1]] }) }
      yield { say: 'This one is stable. A0 would like W3 better, but W3 has A1 and likes A1 better than A0. A wish of only one side changes nothing.', ...show({ good: pairsOf(good), now: [[0, 3]] }) }
      yield { say: 'The answer lists the workshops of A0, A1, A2 and A3 in this order: 0, 3, 1, 2.', ...show({ good: pairsOf(good) }) }
    },
  },
  hidden: [
    { name: 'One of each', in: { apprentices: [[0]], workshops: [[0]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Everybody gets the favourite', in: { apprentices: [[2, 0, 1], [0, 1, 2], [1, 2, 0]], workshops: [[1, 0, 2], [2, 1, 0], [0, 2, 1]] }, breaks: 'Code that only works when somebody is turned down. Here every first wish comes true at once.' },
    { name: 'Wishes that go round in a circle', in: { apprentices: [[0, 1, 2], [1, 2, 0], [2, 0, 1]], workshops: [[1, 2, 0], [2, 0, 1], [0, 1, 2]] }, breaks: 'Code in which the workshops ask instead of the apprentices. They would get their own favourites, and the answer is another one.' },
    { name: 'All apprentices want the same', in: { apprentices: [[1, 3, 0, 2], [1, 3, 0, 2], [1, 3, 0, 2], [1, 3, 0, 2]], workshops: [[0, 1, 2, 3], [3, 2, 1, 0], [1, 0, 3, 2], [2, 3, 0, 1]] }, breaks: 'Code that always gives the place to the last one who asks.', catches: ['First come, first served', 'The last one who asks always gets the place'] },
    { name: 'All workshops want the same', in: { apprentices: [[0, 1, 2, 3], [0, 2, 1, 3], [3, 0, 1, 2], [0, 3, 2, 1]], workshops: [[3, 1, 0, 2], [3, 1, 0, 2], [3, 1, 0, 2], [3, 1, 0, 2]] }, breaks: 'Code that reads the list of a workshop as if it were a table of ranks.', catches: ['First come, first served', 'Reads the list of a workshop as if it were a table of ranks'] },
    { name: 'The last one pushes out all others', in: { apprentices: [[0, 1, 2, 3, 4], [1, 2, 3, 4, 0], [2, 3, 4, 0, 1], [3, 4, 0, 1, 2], [0, 1, 2, 3, 4]], workshops: [[4, 0, 1, 2, 3], [0, 1, 2, 3, 4], [1, 2, 3, 4, 0], [2, 3, 4, 0, 1], [3, 4, 0, 1, 2]] }, breaks: 'Code that gives the place to whoever comes first.', catches: ['First come, first served', 'Reads the list of a workshop as if it were a table of ranks'] },
    { name: 'The smallest sum is the wrong pair', in: { apprentices: [[1, 0, 2], [2, 1, 0], [0, 1, 2]], workshops: [[0, 2, 1], [1, 2, 0], [0, 1, 2]] }, breaks: 'Code that joins those first whose two places in the lists have the smallest sum.', catches: ['Joins those first whose two places in the lists have the smallest sum'] },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Ways that are right but too slow. “Try every arrangement and look for a couple” runs out of time here.', catches: ['try-every-arrangement', 'First come, first served', 'Reads the list of a workshop as if it were a table of ranks', 'The last one who asks always gets the place', 'Joins those first whose two places in the lists have the smallest sum'] },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try every arrangement and look for a couple” runs out of time here.', catches: ['try-every-arrangement', 'First come, first served'] },
  ],
  random(r, n) {
    // Now and then most of them have a similar taste, so that many ask the same
    const size = n || r.int(2, 5), row = (alike) => (alike ? upTo(size).map((x) => [x + r.int(0, 2), r.int(0, 99), x]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((x) => x[2]) : r.shuffle(upTo(size)))
    const one = r.chance(0.5), two = r.chance(0.3)
    return { apprentices: upTo(size).map(() => row(one)), workshops: upTo(size).map(() => row(two)) }
  },
  // All apprentices have the same wishes, and every later one is liked better, so nearly every question pushes somebody out
  worst: (n) => ({ apprentices: upTo(n).map(() => upTo(n)), workshops: upTo(n).map(() => upTo(n).reverse()) }),

  approaches: [
    {
      id: 'try-every-arrangement',
      name: 'Try every arrangement and look for a couple',
      time: 'O(n² · n!)', space: 'O(n²)',
      growth: false,
      cost: 'There are n · (n - 1) · … · 2 · 1 arrangements. In each of them, n² couples of an apprentice and a workshop are looked at in the worst case.',
      idea: [
        'Give the first apprentice each workshop in turn, the second each of the others, and so on. So all arrangements come up one after the other.',
        'For each, look for an apprentice and a workshop who would both rather have each other. If there is no such couple, the arrangement is stable.',
        'To compare quickly, first turn the lists into tables: `wish[a][w]` is the place of workshop `w` in the list of apprentice `a`, and `rank[w][a]` the other way round. Smaller means better liked.',
      ],
      right: 'No arrangement is left out, and each is tested exactly by the rule of the task. That a stable one exists at all cannot be seen from here. The next approach proves it by always building one.',
      use: 'For four or five on each side, or to find all stable arrangements of a small example.',
      views: { wishes: WISHES, favours: FAVOURS },
      *steps({ apprentices, workshops }) {
        const n = apprentices.length, show = tables(apprentices, workshops), place = [], used = Array(n).fill(false)
        let tried = 0
        yield { at: 'try', say: 'Wanted is an arrangement without a couple that would rather have each other. Try all, beginning with the workshops in the order of their numbers.', vars: { tried }, ...show() }
        const fill = function* (a) {
          if (a === n) {
            const couple = coupleIn(place, apprentices, workshops), pairs = pairsOf(place)
            tried++
            if (couple) yield { at: ['try', 'check', 'unstable'], say: `Try ${place.map(W).join(', ')} for ${n > 1 ? `A0 to A${n - 1}` : 'A0'}. ${A(couple[0])} and ${W(couple[1])} would both rather have each other than ${W(place[couple[0]])} and ${A(place.indexOf(couple[1]))}. Not stable.`, vars: { tried }, ...show({ pair: pairs, bad: [couple] }) }
            else yield { at: ['check', 'done'], say: `Try ${place.map(W).join(', ')}. Whoever would like something better is not wanted there. So this arrangement is stable, and it is the answer.`, vars: { tried }, ...show({ good: pairs }) }
            return !couple
          }
          for (const w of upTo(n)) {
            if (used[w]) continue
            place[a] = w
            used[w] = true
            if (yield* fill(a + 1)) return true
            used[w] = false
          }
          return false
        }
        yield* fill(0)
        return place
      },
      code: {
        python: `
def ranks(lists):
    table = [[0] * len(lists) for _ in lists]
    for row, names in zip(table, lists):
        for i, name in enumerate(names):
            row[name] = i
    return table


def stable_pairs(apprentices, workshops):
    n = len(apprentices)
    wish, rank = ranks(apprentices), ranks(workshops)
    place, owner = [-1] * n, [-1] * n

    def stable():
        for a in range(n):
            for w in range(n):
                if wish[a][w] < wish[a][place[a]] and rank[w][a] < rank[w][owner[w]]:   #@ check
                    return False               #@ unstable
        return True

    def fill(a):
        if a == n:
            return stable()                    #@ check
        for w in range(n):
            if owner[w] < 0:                   #@ try
                place[a] = w                   #@ try
                owner[w] = a                   #@ try
                if fill(a + 1):
                    return True
                owner[w] = -1                  #@ try
        return False

    fill(0)
    return place                               #@ done
`,
        js: `
function ranks(lists) {
  return lists.map((names) => {
    const row = Array(names.length);
    names.forEach((name, i) => { row[name] = i; });
    return row;
  });
}

function stablePairs(apprentices, workshops) {
  const n = apprentices.length;
  const wish = ranks(apprentices), rank = ranks(workshops);
  const place = Array(n).fill(-1), owner = Array(n).fill(-1);

  function stable() {
    for (let a = 0; a < n; a++) {
      for (let w = 0; w < n; w++) {
        const better = wish[a][w] < wish[a][place[a]];   //@ check
        if (better && rank[w][a] < rank[w][owner[w]]) return false;   //@ check unstable
      }
    }
    return true;
  }

  function fill(a) {
    if (a === n) return stable();              //@ check
    for (let w = 0; w < n; w++) {
      if (owner[w] >= 0) continue;
      place[a] = w;                            //@ try
      owner[w] = a;                            //@ try
      if (fill(a + 1)) return true;
      owner[w] = -1;                           //@ try
    }
    return false;
  }

  fill(0);
  return place;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int n;
  static int[][] wish, rank;
  static int[] place, owner;

  static int[][] ranks(int[][] lists) {
    int[][] table = new int[lists.length][lists.length];
    for (int who = 0; who < lists.length; who++) {
      for (int i = 0; i < lists.length; i++) table[who][lists[who][i]] = i;
    }
    return table;
  }

  static boolean stable() {
    for (int a = 0; a < n; a++) {
      for (int w = 0; w < n; w++) {
        boolean better = wish[a][w] < wish[a][place[a]];   //@ check
        if (better && rank[w][a] < rank[w][owner[w]]) return false;   //@ check unstable
      }
    }
    return true;
  }

  static boolean fill(int a) {
    if (a == n) return stable();               //@ check
    for (int w = 0; w < n; w++) {
      if (owner[w] >= 0) continue;
      place[a] = w;                            //@ try
      owner[w] = a;                            //@ try
      if (fill(a + 1)) return true;
      owner[w] = -1;                           //@ try
    }
    return false;
  }

  static int[] stablePairs(int[][] apprentices, int[][] workshops) {
    n = apprentices.length;
    wish = ranks(apprentices);
    rank = ranks(workshops);
    place = new int[n];
    owner = new int[n];
    Arrays.fill(owner, -1);
    fill(0);
    return place;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Search {
  int n;
  vector<vector<int>> wish, rank;
  vector<int> place, owner;

  static vector<vector<int>> ranks(const vector<vector<int>>& lists) {
    vector<vector<int>> table(lists.size(), vector<int>(lists.size()));
    for (size_t who = 0; who < lists.size(); who++) {
      for (size_t i = 0; i < lists.size(); i++) table[who][lists[who][i]] = i;
    }
    return table;
  }

  bool stable() {
    for (int a = 0; a < n; a++) {
      for (int w = 0; w < n; w++) {
        bool better = wish[a][w] < wish[a][place[a]];   //@ check
        if (better && rank[w][a] < rank[w][owner[w]]) return false;   //@ check unstable
      }
    }
    return true;
  }

  bool assign(int a) {
    if (a == n) return stable();               //@ check
    for (int w = 0; w < n; w++) {
      if (owner[w] >= 0) continue;
      place[a] = w;                            //@ try
      owner[w] = a;                            //@ try
      if (assign(a + 1)) return true;
      owner[w] = -1;                           //@ try
    }
    return false;
  }
};

vector<int> stablePairs(const vector<vector<int>>& apprentices,
                        const vector<vector<int>>& workshops) {
  int n = apprentices.size();
  Search s{n, Search::ranks(apprentices), Search::ranks(workshops),
           vector<int>(n, -1), vector<int>(n, -1)};
  s.assign(0);
  return s.place;                              //@ done
}
`,
      },
    },
    {
      id: 'ask-in-rounds',
      name: 'Ask in rounds, and say yes only for now',
      time: 'O(n³)', space: 'O(n)',
      cost: 'Nobody asks the same workshop twice, so there are n² questions at most. For each answer a workshop looks for two names in its list of n.',
      idea: [
        'Do it as people would, with one special rule: a yes counts only **for now**. In each round, every apprentice without a workshop asks the next one in the list, beginning with the favourite.',
        'A workshop keeps the best of all who have asked so far and sends the others away, also the one it had before. Whoever was sent away asks the next workshop in the following round.',
        '`next[a]` is the place in the list where apprentice `a` goes on asking, and `taken[w]` the apprentice whom workshop `w` has at the moment. When everybody has a place, the rounds are over.',
      ],
      right: 'Suppose A would rather have W than the partner at the end. Then A asked W before and was sent away for somebody better. Since then W has only changed for the better, so W does not want A. Therefore no such couple exists. And everybody finds a place: once asked, a workshop is never empty again, and the other n - 1 apprentices cannot fill all n.',
      use: 'To see how it works, and when both sides really act in rounds, for example by letter.',
      views: { wishes: WISHES, favours: FAVOURS },
      *steps({ apprentices, workshops }) {
        const n = apprentices.length, show = tables(apprentices, workshops), rank = ranksOf(workshops)
        const next = Array(n).fill(0), place = Array(n).fill(-1), taken = Array(n).fill(-1), gone = []
        let round = 0
        yield { at: 'begin', say: 'Wanted is an arrangement that nobody wants to break up. All apprentices are free. Those who are free ask, and a workshop says yes only for now.', vars: { round }, ...show() }
        while (place.includes(-1)) {
          round++
          const free = upTo(n).filter((a) => place[a] < 0), asked = free.map((a) => [a, apprentices[a][next[a]]]), before = pairsOf(place)
          yield { at: 'ask', say: `Round ${round}. ${list(asked.map(([a, w]) => `${A(a)} asks ${W(w)}`))}. ${round === 1 ? 'That is the favourite of each.' : 'That is the next one in the list.'}`, vars: { round }, ...show({ pair: before, gone: [...gone], now: asked }) }
          const told = new Map(), did = new Set(['answer'])
          for (const [a, w] of asked) {
            next[a]++
            const old = taken[w]
            if (!told.has(w)) told.set(w, { all: old >= 0 ? [old] : [] })
            told.get(w).all.push(a)
            if (old >= 0 && rank[w][old] < rank[w][a]) { gone.push([a, w]); did.add('stays'); continue }
            if (old >= 0) { place[old] = -1; gone.push([old, w]); did.add('swap') }
            taken[w] = a
            place[a] = w
            did.add('takes')
          }
          const words = [...told].map(([w, { all }]) => { const out = all.filter((a) => a !== taken[w]); return out.length ? `${W(w)} keeps ${A(taken[w])} and sends ${list(out.map(A))} away` : `${W(w)} was free and takes ${A(taken[w])}` })
          yield { at: [...did], say: `${words.some((x) => x.includes('sends')) ? 'Whoever stands further left is kept. ' : ''}${words.join('; ')}.`, vars: { round }, ...show({ pair: pairsOf(place), gone: [...gone] }) }
        }
        yield { at: 'done', say: `Everybody has a place. Whoever said no to an apprentice has somebody better, so no couple breaks up a pair. The answer is ${place.join(', ')}.`, vars: { round }, ...show({ good: pairsOf(place), gone }) }
        return place
      },
      code: {
        python: `
def stable_pairs(apprentices, workshops):
    n = len(apprentices)
    next_one = [0] * n
    place, taken = [-1] * n, [-1] * n
    free = list(range(n))                      #@ begin
    while free:
        for a in free:
            w = apprentices[a][next_one[a]]    #@ ask
            next_one[a] += 1                   #@ ask
            old = taken[w]
            if old >= 0 and workshops[w].index(old) < workshops[w].index(a):   #@ answer
                continue                       #@ stays
            if old >= 0:                       #@ swap
                place[old] = -1                #@ swap
            taken[w] = a                       #@ takes
            place[a] = w                       #@ takes
        free = [a for a in range(n) if place[a] < 0]
    return place                               #@ done
`,
        js: `
function stablePairs(apprentices, workshops) {
  const n = apprentices.length;
  const next = Array(n).fill(0);
  const place = Array(n).fill(-1), taken = Array(n).fill(-1);
  let free = [...place.keys()];                //@ begin
  while (free.length > 0) {
    for (const a of free) {
      const w = apprentices[a][next[a]];       //@ ask
      next[a]++;                               //@ ask
      const old = taken[w], names = workshops[w];
      if (old >= 0 && names.indexOf(old) < names.indexOf(a)) continue;   //@ answer stays
      if (old >= 0) place[old] = -1;           //@ swap
      taken[w] = a;                            //@ takes
      place[a] = w;                            //@ takes
    }
    free = [...place.keys()].filter((a) => place[a] < 0);
  }
  return place;                                //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int indexOf(int[] names, int name) {
    int i = 0;
    while (names[i] != name) i++;
    return i;
  }

  static int[] stablePairs(int[][] apprentices, int[][] workshops) {
    int n = apprentices.length;
    int[] next = new int[n], place = new int[n], taken = new int[n];
    Arrays.fill(place, -1);
    Arrays.fill(taken, -1);
    List<Integer> free = new ArrayList<>();
    for (int a = 0; a < n; a++) free.add(a);   //@ begin
    while (!free.isEmpty()) {
      for (int a : free) {
        int w = apprentices[a][next[a]];       //@ ask
        next[a]++;                             //@ ask
        int old = taken[w];
        int[] names = workshops[w];
        if (old >= 0 && indexOf(names, old) < indexOf(names, a)) continue;   //@ answer stays
        if (old >= 0) place[old] = -1;         //@ swap
        taken[w] = a;                          //@ takes
        place[a] = w;                          //@ takes
      }
      free.clear();
      for (int a = 0; a < n; a++) if (place[a] < 0) free.add(a);
    }
    return place;                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int indexOf(const vector<int>& names, int name) {
  int i = 0;
  while (names[i] != name) i++;
  return i;
}

vector<int> stablePairs(const vector<vector<int>>& apprentices,
                        const vector<vector<int>>& workshops) {
  int n = apprentices.size();
  vector<int> nextOne(n, 0), place(n, -1), taken(n, -1), waiting;
  for (int a = 0; a < n; a++) waiting.push_back(a);   //@ begin
  while (!waiting.empty()) {
    for (int a : waiting) {
      int w = apprentices[a][nextOne[a]];      //@ ask
      nextOne[a]++;                            //@ ask
      int old = taken[w];
      const auto& names = workshops[w];
      if (old >= 0 && indexOf(names, old) < indexOf(names, a)) continue;   //@ answer stays
      if (old >= 0) place[old] = -1;           //@ swap
      taken[w] = a;                            //@ takes
      place[a] = w;                            //@ takes
    }
    waiting.clear();
    for (int a = 0; a < n; a++) if (place[a] < 0) waiting.push_back(a);
  }
  return place;                                //@ done
}
`,
      },
    },
    {
      id: 'one-after-the-other',
      name: 'One after the other, with a table of ranks',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'The table has n² cells and is filled once. After that each of the n² possible questions takes one comparison of two cells.',
      idea: [
        'Two things can be saved. First, the search in the lists of the workshops: write down once for all at which place each name stands. `rank[w][a]` is the place of apprentice `a` in the list of workshop `w`, and the smaller number wins.',
        'Second, the rounds. It does not matter who asks first. So let one apprentice ask until a workshop says yes. If somebody else is sent away for that, this one goes on asking at once.',
        'When a free workshop says yes, nobody is left without a place, and the next apprentice begins.',
      ],
      right: 'The proof of the rounds never used who asks when: whoever wants W more has asked there before, and W has only changed for the better. One can even show that every order leads to the same arrangement: each apprentice gets the best workshop that is possible in any stable arrangement.',
      use: 'The standard answer. The size of the input is n² already, so nothing can be faster in general.',
      views: { wishes: WISHES, rank: { type: 'grid', label: 'rank: place of A in the list of W, from 0' } },
      *steps({ apprentices, workshops }) {
        const n = apprentices.length, rank = ranksOf(workshops), table = tables(apprentices, workshops), taken = Array(n).fill(-1), next = Array(n).fill(0), gone = []
        const show = (tone = {}, cells = []) => ({ wishes: table(tone).wishes, rank: { rows: rank, left: upTo(n).map(W), top: upTo(n).map(A), tone: { ...Object.fromEntries(Object.entries(tone).filter(([k]) => k !== 'now').map(([k, pairs]) => [k, pairs.map(([a, w]) => [w, a])])), now: cells } } })
        const pairs = () => taken.flatMap((a, w) => (a >= 0 ? [[a, w]] : []))
        let asked = 0
        yield { at: 'table', say: `Wanted is an arrangement that nobody wants to break up. First write down the ranks: ${W(0)} likes ${A(workshops[0][0])} best, so ${A(workshops[0][0])} gets a 0 there.`, vars: { asked }, ...show({}, [[0, workshops[0][0]]]) }
        for (let start = 0; start < n; start++) {
          let a = start
          while (a >= 0) {
            const w = apprentices[a][next[a]++], old = taken[w], from = asked++ && a === start && next[a] === 1 ? `${A(a)} is next and` : A(a)
            if (old < 0) {
              taken[w] = a
              yield { at: ['ask', 'take'], say: `${from} asks ${W(w)}. ${W(w)} is free and takes ${A(a)} for now. Nobody was sent away.`, vars: { asked }, ...show({ pair: pairs(), gone: [...gone], now: [[a, w]] }, [[w, a]]) }
              a = -1
            } else if (rank[w][a] < rank[w][old]) {
              gone.push([old, w])
              taken[w] = a
              yield { at: ['ask', 'take'], say: `${from} asks ${W(w)}. There ${A(a)} has rank ${rank[w][a]}, better than ${A(old)} with ${rank[w][old]}. So ${W(w)} changes, and ${A(old)} has to go on asking.`, vars: { asked }, ...show({ pair: pairs(), gone: [...gone], now: [[a, w]] }, [[w, a], [w, old]]) }
              a = old
            } else {
              gone.push([a, w])
              yield { at: 'ask', say: `${from} asks ${W(w)}. ${W(w)} has ${A(old)} with rank ${rank[w][old]}, and ${A(a)} has only ${rank[w][a]}. That is a no for good, because ${W(w)} never gets worse.`, vars: { asked }, ...show({ pair: pairs(), gone: [...gone], now: [[a, w]] }, [[w, a], [w, old]]) }
            }
          }
        }
        const place = Array(n)
        taken.forEach((a, w) => { place[a] = w })
        yield { at: 'done', say: `All have a place after ${asked} ${asked === 1 ? 'question' : 'questions'}. Now turn the list round, from the workshops to the apprentices. The answer is ${place.join(', ')}.`, vars: { asked }, ...show({ good: pairs(), gone }) }
        return place
      },
      code: {
        python: `
def stable_pairs(apprentices, workshops):
    n = len(apprentices)
    rank = [[0] * n for _ in range(n)]
    for w in range(n):
        for i, a in enumerate(workshops[w]):
            rank[w][a] = i                     #@ table

    next_one = [0] * n
    taken = [-1] * n
    for start in range(n):
        a = start
        while a >= 0:
            w = apprentices[a][next_one[a]]    #@ ask
            next_one[a] += 1
            old = taken[w]
            if old < 0 or rank[w][a] < rank[w][old]:   #@ ask
                taken[w] = a                   #@ take
                a = old                        #@ take

    place = [0] * n
    for w in range(n):
        place[taken[w]] = w                    #@ done
    return place
`,
        js: `
function stablePairs(apprentices, workshops) {
  const n = apprentices.length;
  const rank = Array.from({ length: n }, () => Array(n).fill(0));
  for (let w = 0; w < n; w++) {
    workshops[w].forEach((a, i) => { rank[w][a] = i; });   //@ table
  }

  const next = Array(n).fill(0);
  const taken = Array(n).fill(-1);
  for (let start = 0; start < n; start++) {
    let a = start;
    while (a >= 0) {
      const w = apprentices[a][next[a]];       //@ ask
      next[a]++;
      const old = taken[w];
      if (old < 0 || rank[w][a] < rank[w][old]) {   //@ ask
        taken[w] = a;                          //@ take
        a = old;                               //@ take
      }
    }
  }

  const place = Array(n);
  for (let w = 0; w < n; w++) place[taken[w]] = w;   //@ done
  return place;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] stablePairs(int[][] apprentices, int[][] workshops) {
    int n = apprentices.length;
    int[][] rank = new int[n][n];
    for (int w = 0; w < n; w++) {
      for (int i = 0; i < n; i++) rank[w][workshops[w][i]] = i;   //@ table
    }

    int[] next = new int[n], taken = new int[n];
    Arrays.fill(taken, -1);
    for (int start = 0; start < n; start++) {
      int a = start;
      while (a >= 0) {
        int w = apprentices[a][next[a]];       //@ ask
        next[a]++;
        int old = taken[w];
        if (old < 0 || rank[w][a] < rank[w][old]) {   //@ ask
          taken[w] = a;                        //@ take
          a = old;                             //@ take
        }
      }
    }

    int[] place = new int[n];
    for (int w = 0; w < n; w++) place[taken[w]] = w;   //@ done
    return place;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> stablePairs(const vector<vector<int>>& apprentices,
                        const vector<vector<int>>& workshops) {
  int n = apprentices.size();
  vector<vector<int>> rankOf(n, vector<int>(n));
  for (int w = 0; w < n; w++) {
    for (int i = 0; i < n; i++) rankOf[w][workshops[w][i]] = i;   //@ table
  }

  vector<int> nextOne(n, 0), taken(n, -1);
  for (int start = 0; start < n; start++) {
    int a = start;
    while (a >= 0) {
      int w = apprentices[a][nextOne[a]];      //@ ask
      nextOne[a]++;
      int old = taken[w];
      if (old < 0 || rankOf[w][a] < rankOf[w][old]) {   //@ ask
        taken[w] = a;                          //@ take
        a = old;                               //@ take
      }
    }
  }

  vector<int> place(n);
  for (int w = 0; w < n; w++) place[taken[w]] = w;   //@ done
  return place;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'First come, first served',
      js: `
function stablePairs(apprentices, workshops) {
  const given = new Set();
  return apprentices.map((names) => { const w = names.find((x) => !given.has(x)); given.add(w); return w; });
}
`,
    },
    {
      name: 'Reads the list of a workshop as if it were a table of ranks',
      js: `
function stablePairs(apprentices, workshops) {
  const n = apprentices.length, next = Array(n).fill(0), taken = Array(n).fill(-1), place = Array(n);
  for (let start = 0; start < n; start++) {
    let a = start;
    while (a >= 0) {
      const w = apprentices[a][next[a]++], old = taken[w];
      if (old < 0 || workshops[w][a] < workshops[w][old]) { taken[w] = a; a = old; }
    }
  }
  taken.forEach((a, w) => { place[a] = w; });
  return place;
}
`,
    },
    {
      name: 'The last one who asks always gets the place',
      js: `
function stablePairs(apprentices, workshops) {
  const n = apprentices.length, next = Array(n).fill(0), taken = Array(n).fill(-1), place = Array(n);
  for (let start = 0; start < n; start++) {
    let a = start;
    while (a >= 0) { const w = apprentices[a][next[a]++], old = taken[w]; taken[w] = a; a = old; }
  }
  taken.forEach((a, w) => { place[a] = w; });
  return place;
}
`,
    },
    {
      name: 'Joins those first whose two places in the lists have the smallest sum',
      js: `
function stablePairs(apprentices, workshops) {
  const all = [], place = Array(apprentices.length).fill(-1), given = new Set();
  apprentices.forEach((names, a) => names.forEach((w, i) => all.push([i + workshops[w].indexOf(a), a, w])));
  all.sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]);
  for (const [, a, w] of all) if (place[a] < 0 && !given.has(w)) { place[a] = w; given.add(w); }
  return place;
}
`,
    },
  ],
  mistakes: [
    { title: 'Making the first yes final', text: 'If a workshop may not change its mind, a better apprentice who asks later is turned away, although both would like to have each other. The yes has to stay open until the end.', wrong: 'First come, first served', shows: { apprentices: [[0, 1], [0, 1]], workshops: [[1, 0], [1, 0]] } },
    { title: 'Mixing up list and rank', text: 'The list of a workshop says who stands at place i. The comparison needs the opposite: at which place somebody stands. Turn the list round first, or search in it.', wrong: 'Reads the list of a workshop as if it were a table of ranks', shows: { apprentices: [[0, 1, 2], [2, 1, 0], [0, 2, 1]], workshops: [[0, 1, 2], [1, 2, 0], [1, 2, 0]] } },
    { title: 'Changing without comparing', text: 'A workshop only gives up its apprentice for a better one. If it takes everybody who comes, it can lose its favourite, and exactly this couple breaks up the arrangement later.', wrong: 'The last one who asks always gets the place', shows: { apprentices: [[0, 1], [0, 1]], workshops: [[0, 1], [1, 0]] } },
    { title: 'Aiming for the greatest happiness of all', text: 'Joining those who like each other best on average sounds fair. But stable means something else: there must not be a single couple that would both gain by leaving.', wrong: 'Joins those first whose two places in the lists have the smallest sum', shows: { apprentices: [[2, 1, 0], [1, 2, 0], [1, 0, 2]], workshops: [[2, 1, 0], [0, 2, 1], [2, 0, 1]] } },
  ],
  questions: [
    { q: 'Is the result fair to both sides?', a: 'No. The side that asks gets the best it can have in any stable arrangement, and the side that is asked gets the worst it can have in one. If the workshops ask instead, it is the other way round.' },
    { q: 'How many stable arrangements are there?', a: 'At least one, sometimes a great many. If you let each side ask once and both results are the same, there is only this one.' },
    { q: 'What if a workshop has several places?', a: 'Then it keeps the best ones up to this number and sends away the last of them when somebody better asks. In this form the method shares out places at schools and hospitals in several countries.' },
    { q: 'Can somebody gain by giving a false list?', a: 'An apprentice cannot: for the side that asks, the true list is always the best. A workshop sometimes can, by putting somebody further back than it really thinks.' },
    { q: 'What if all belong to one group, such as people who share rooms in twos?', a: 'Then there may be no stable arrangement at all. Three people can each prefer the next in a circle, and whoever is left with the fourth always finds somebody who would like to change.' },
  ],
  related: ['most-pairs-between-two-sides'],
}
