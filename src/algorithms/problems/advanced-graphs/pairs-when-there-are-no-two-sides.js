const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const games = (k) => (k === 1 ? '1 game' : `${k} games`)
const pairsOf = (partner) => upTo(partner.length).filter((x) => partner[x] > x).map((x) => [x, partner[x]])
const nearOf = (n, wishes) => { const near = upTo(n).map(() => []); for (const [a, b] of wishes) { near[a].push(b); near[b].push(a) } return near }
// The club of sample 1: 0, 1 and 5 would all play each other
const CLUBS = { '8;5,0;2,0;7,5;4,0;2,1;4,3;1,5;1,0;2,6': [[3, 2], [2, 0.7], [1, 1.2], [4.2, 1], [4.2, 2], [3, 0], [0, 1.2], [4.2, 0]] }
const clubOf = (people, wishes) => (tone = {}, paths = {}) => {
  const pos = CLUBS[[people, ...wishes].join(';')]
  return { nodes: upTo(people), edges: wishes, ...(pos ? { pos } : {}), tone, paths }
}
const CLUB = { type: 'graph', label: 'who would play whom, green: the games' }

export default {
  rank: 17028,
  title: 'Pairs for a games evening',
  known: ['maximum matching in general graphs', 'Edmonds’ blossom algorithm'],
  also: ['non-bipartite matching', 'most disjoint pairs', 'blossom shrinking'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'advanced-graphs': 'matching', 'graph-search': 'bfs-and-dfs' },
  tags: ['graph', 'matching', 'breadth-first search', 'union-find'],
  topics: ['graphs', 'graph-traversal', 'dsu'],
  about: 'At a games evening all games are for two, and not everybody wants to play everybody. How do you get as many people as possible to a table?',

  task: [
    'A club plays board games tonight, and all of them are games for two. There are `people` people, numbered from 0 to `people - 1`. An entry `[a, b]` of `wishes` says that `a` and `b` would like to play each other. Other pairs do not want to.',
    'All games begin at the same time, so nobody can sit at two tables. Anybody may be paired with anybody, as long as the two are in `wishes`. There are **no two groups** such as guests and hosts.',
    'Return **as many pairs as possible**, each as `[a, b]`. If there are several ways to do it, every one of them is right, and the order does not matter.',
  ],
  call: {
    name: 'gamePairs',
    takes: {
      people: { type: 'int', label: 'People', min: 1, max: 500, most: 9 },
      wishes: { type: 'int[][]', label: 'Pairs who would play', min: 0, max: 499, least: 0, upTo: 5000, most: 12 },
    },
    gives: 'int[][]',
    valid({ people, wishes }) {
      if (wishes.some((w) => w.length !== 2)) return 'Each wish needs two people, such as [0, 3].'
      for (const [a, b] of wishes) {
        if (a >= people || b >= people) return `There is no person ${Math.max(a, b)}. With ${people} ${people === 1 ? 'person' : 'people'} the last one is ${people - 1}.`
        if (a === b) return 'Nobody can play a game for two alone.'
      }
    },
  },
  same(got, want, { people, wishes }) {
    if (!Array.isArray(got) || got.length !== want.length) return false
    const allowed = new Set(wishes.flatMap(([a, b]) => [a * people + b, b * people + a])), busy = new Set()
    for (const p of got) {
      if (!Array.isArray(p) || p.length !== 2 || !p.every((x) => Number.isInteger(x) && x >= 0 && x < people) || !allowed.has(p[0] * people + p[1])) return false
      if (busy.has(p[0]) || busy.has(p[1])) return false
      busy.add(p[0]).add(p[1])
    }
    return true
  },
  examples: [
    { in: { people: 8, wishes: [[5, 0], [2, 0], [7, 5], [4, 0], [2, 1], [4, 3], [1, 5], [1, 0], [2, 6]] }, out: [[0, 1], [2, 6], [3, 4], [5, 7]], why: 'For 3, 6 and 7 there is one person each: 4, 2 and 5. That leaves 0 and 1, and they would play each other. So everybody gets a game.' },
    { in: { people: 5, wishes: [[0, 3], [1, 4], [3, 1], [2, 0], [4, 2]] }, out: [[0, 3], [1, 4]], why: 'Five in a ring: 0, 3, 1, 4, 2 and back to 0. Two games are possible, and one of the five has to watch, whoever it is.' },
    { in: { people: 5, wishes: [[2, 0], [1, 2], [2, 3], [4, 2]] }, out: [[0, 2]], why: 'Everybody wants to play 2, and 2 can only sit at one table.' },
  ],
  limits: [
    { is: '1 to 500 people', so: 'If everybody would play everybody, 20 people can already sit down in 654,729,075 ways. Trying them all is out of the question.' },
    { is: '0 to 5,000 wishes', so: 'One search over all wishes for each person makes 2.5 million steps. That is far below the limit.' },
  ],
  hints: [
    'Begin with any pairs that fit. Now two people are left over who do not want to play each other. How could they both get a game if others change partners?',
    'Walk from somebody free in turns: to somebody he would play, then to the partner this one has now. If you come to a second free person, swap everything on the way.',
    'In a ring of odd length a person can be reached in both roles. Then everybody in the ring can be the one who looks for a new partner. So treat the ring as a single person.',
  ],
  asks: {
    views: { club: CLUB },
    *steps({ people, wishes }) {
      const draw = clubOf(people, wishes), first = [[0, 5], [1, 2], [3, 4]], right = [[0, 1], [2, 6], [3, 4], [5, 7]]
      yield { say: 'Eight people. A line joins two who would like to play each other.', club: draw() }
      yield { say: 'Three games are easy to find. 6 and 7 are left over, but these two do not want to play each other.', club: draw({ good: first.flat(), bad: [6, 7] }, { good: first }) }
      yield { say: '6 would play 2, and 7 would play 5. Both have a game already, with 1 and with 0.', club: draw({ bad: [6, 7], now: [2, 5] }, { good: first, now: [[6, 2], [7, 5]] }) }
      yield { say: 'But 0 and 1 would play each other too. So they change, and 2 and 5 are free for 6 and 7. Now there are 4 games.', club: draw({ good: upTo(8) }, { good: right }) }
    },
  },
  hidden: [
    { name: 'Only one person has come', in: { people: 1, wishes: [] }, breaks: 'Code that looks for a second person without asking whether there is one.' },
    { name: 'Nobody wants to play', in: { people: 3, wishes: [] }, breaks: 'Code that takes at least one wish for granted. The list stays empty.' },
    { name: 'The middle pair comes first', in: { people: 4, wishes: [[1, 2], [0, 1], [2, 3]] }, breaks: 'Taking pairs as they come. With 1 and 2 at one table nobody is left for 0 and 3.', catches: ['Takes each pair that still fits'] },
    { name: 'The same wish from both sides', in: { people: 3, wishes: [[0, 2], [2, 0], [1, 2]] }, breaks: 'Counting a game from both sides, or taking two equal wishes for two games.', catches: ['Gives every game twice'] },
    { name: 'A ring of three and a tail', in: { people: 5, wishes: [[1, 2], [0, 3], [1, 0], [1, 4], [4, 2]] }, breaks: 'Walking on over somebody who is on the way already. In the end one person has two games.', catches: ['Walks in turns without looking for rings'] },
    { name: 'Out of a ring of five', in: { people: 6, wishes: [[3, 5], [2, 4], [4, 5], [4, 0], [0, 1], [3, 1], [3, 2]] }, breaks: 'Searching as if there were two sides. At first 4 can only be asked. Round the ring 4 may ask as well, and 5 is free.', catches: ['Searches as if there were two sides', 'Keeps the old way inside a ring'] },
    { name: 'Once round and out', in: { people: 7, wishes: [[6, 2], [5, 0], [2, 3], [3, 0], [1, 2], [6, 0], [1, 5]] }, breaks: 'Ignoring rings of odd length. The only way to one more game goes round the whole ring and leaves it at 2.', catches: ['Searches as if there were two sides'] },
    { name: 'Few wishes are no guide', in: { people: 8, wishes: [[2, 1], [5, 0], [7, 6], [2, 0], [3, 0], [1, 4], [6, 4], [5, 3], [4, 7], [3, 2]] }, breaks: 'Beginning with those who have the fewest wishes. 1, 5, 6 and 7 all have two, and a wrong choice among them costs a game.', catches: ['Begins with those who have the fewest wishes'] },
    { name: 'A ring of seven', in: { people: 8, wishes: [[5, 0], [3, 1], [4, 6], [7, 0], [1, 5], [2, 6], [2, 0], [6, 7], [4, 3]] }, breaks: 'Beginning with those who have the fewest wishes, and walking on over somebody who is on the way already.', catches: ['Begins with those who have the fewest wishes', 'Walks in turns without looking for rings'] },
    { name: 'A ring within a ring', in: { people: 10, wishes: [[2, 3], [2, 0], [1, 2], [6, 9], [5, 1], [3, 0], [5, 0], [1, 8], [8, 3], [7, 5], [8, 4], [7, 6], [6, 4]] }, breaks: 'Folding only one half of a ring. People on the other half never get to ask.', catches: ['Searches as if there were two sides'] },
    { name: 'Middle size, few wishes', size: 300, make: (r, n) => byChance(r, n, Math.floor(n * 1.4)), breaks: 'Trying everything. And with few wishes each there are long ways that lead through many rings.', catches: ['try-everything', 'Takes each pair that still fits'] },
    { name: 'Largest size, everybody has somebody', size: 500, make: (r, n) => hiddenPairs(r, n), want: ({ people }) => upTo(people >> 1).map((i) => [2 * i, 2 * i + 1]), breaks: 'Leaving a single game out. There are 500 people, and all of them can play at the same time.', catches: ['try-everything', 'Takes each pair that still fits', 'Walks in turns without looking for rings'] },
    { name: 'Largest size, groups of three', size: 480, make: (r, n) => threes(r, n), want: ({ people }) => { const k = Math.floor(people / 16), t = Math.floor((people - k) / 3); return [...upTo(t).map((i) => [k + 3 * i + 1, k + 3 * i + 2]), ...upTo(Math.min(k, t)).map((i) => [i, k + 3 * i])] }, breaks: 'In every group of three one is left over, and only 30 people would play them. So 120 searches end without a game, after folding many rings.', catches: ['try-everything'] },
    { name: 'Largest size, by chance', size: 500, make: (r, n) => byChance(r, n, 10 * n), breaks: 'Trying everything, with 5,000 wishes.', catches: ['try-everything'] },
  ],
  random(r, n) {
    if (n) return byChance(r, n, 3 * n)
    const people = r.int(1, 7), wishes = []
    for (let a = 0; a < people; a++) for (let b = a + 1; b < people; b++) if (r.chance(people > 5 ? 0.38 : 0.55)) wishes.push(r.chance(0.5) ? [a, b] : [b, a])
    return { people, wishes: r.shuffle(wishes).slice(0, 12) }
  },
  // A row of pairs, and as many people who only want to play its first one
  worst: (n) => { const k = (n >> 2) * 2; return { people: n, wishes: [...upTo(k - 1).map((i) => [i, i + 1]), ...upTo(n - k).map((i) => [0, k + i])] } },

  approaches: [
    {
      id: 'try-everything',
      name: 'Try everything, person after person',
      time: 'O(n!)', space: 'O(n + m)',
      growth: false,
      cost: 'Each person stays without a game or gets one of the free ones he would play. With 20 people who all want to play each other there are billions of ways, and the number grows faster than any power.',
      idea: [
        'Go through the people in order. Whoever has no game yet can stay without one, or he sits down with somebody free of a larger number whom he would play.',
        'After each choice go on with the next person, and take the choice back afterwards. Keep the largest set of games you come across.',
      ],
      right: 'Take the best set of games. In it each person either has no game, a game with somebody of a smaller number, which was decided before, or one with a larger number. So one of the ways that are tried makes exactly these choices, and no set that is kept can be better than the best.',
      use: 'For up to about 15 people, and to check the other way.',
      views: { club: CLUB },
      *steps({ people, wishes }) {
        const draw = clubOf(people, wishes), near = nearOf(people, wishes), partner = Array(people).fill(-1)
        let best = [], tries = 0, last = 0
        const found = []
        const place = (x) => {
          while (x < people && partner[x] >= 0) x++
          if (x === people) { tries++; const now = pairsOf(partner); if (now.length > best.length) { best = now; found.push([now, tries]) } return }
          place(x + 1)
          for (const y of near[x]) if (y > x && partner[y] < 0) { partner[x] = y; partner[y] = x; place(x + 1); partner[x] = partner[y] = -1 }
        }
        place(0)
        yield { at: 'choose', say: 'The first way: nobody plays at all. Then always change the last choice that can still be changed.', vars: {}, club: draw() }
        for (const [now, k] of found) {
          const skipped = k - Math.max(1, last) - 1
          last = k
          yield { at: ['choose', 'best'], say: `${skipped > 0 ? `${skipped} more ${skipped === 1 ? 'way was' : 'ways were'} no better. ` : ''}Way ${k}: ${list(now.map((p) => p.join(' with ')))}. That is ${games(now.length)}, the most so far.`, vars: {}, club: draw({ good: now.flat() }, { good: now }) }
        }
        yield { at: 'end', say: `All ${tries} ways have been tried. More than ${games(best.length)} at the same time cannot be done.`, vars: {}, club: draw({ good: best.flat() }, { good: best }) }
        return best
      },
      code: {
        python: `
def game_pairs(people, wishes):
    near = [[] for _ in range(people)]
    for a, b in wishes:
        near[a].append(b)
        near[b].append(a)
    busy = [False] * people
    pairs, best = [], []

    def place(x):
        nonlocal best
        if x == people:
            if len(pairs) > len(best):
                best = pairs[:]                   #@ best
            return
        place(x + 1)                              #@ choose
        if busy[x]:
            return
        for y in near[x]:
            if y > x and not busy[y]:
                busy[x] = busy[y] = True
                pairs.append([x, y])              #@ choose
                place(x + 1)
                pairs.pop()
                busy[x] = busy[y] = False

    place(0)
    return best                                   #@ end
`,
        js: `
function gamePairs(people, wishes) {
  const near = Array.from({ length: people }, () => []);
  for (const [a, b] of wishes) {
    near[a].push(b);
    near[b].push(a);
  }
  const busy = Array(people).fill(false), pairs = [];
  let best = [];

  function place(x) {
    if (x === people) {
      if (pairs.length > best.length) best = [...pairs];   //@ best
      return;
    }
    place(x + 1);                                 //@ choose
    if (busy[x]) return;
    for (const y of near[x]) {
      if (y < x || busy[y]) continue;
      busy[x] = busy[y] = true;
      pairs.push([x, y]);                         //@ choose
      place(x + 1);
      pairs.pop();
      busy[x] = busy[y] = false;
    }
  }

  place(0);
  return best;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static boolean[] busy;
  static List<int[]> pairs, best;

  static void place(int x) {
    if (x == busy.length) {
      if (pairs.size() > best.size()) best = new ArrayList<>(pairs);   //@ best
      return;
    }
    place(x + 1);                                 //@ choose
    if (busy[x]) return;
    for (int y : near.get(x)) {
      if (y < x || busy[y]) continue;
      busy[x] = busy[y] = true;
      pairs.add(new int[] {x, y});                //@ choose
      place(x + 1);
      pairs.remove(pairs.size() - 1);
      busy[x] = busy[y] = false;
    }
  }

  static int[][] gamePairs(int people, int[][] wishes) {
    near = new ArrayList<>();
    for (int x = 0; x < people; x++) near.add(new ArrayList<>());
    for (int[] w : wishes) {
      near.get(w[0]).add(w[1]);
      near.get(w[1]).add(w[0]);
    }
    busy = new boolean[people];
    pairs = new ArrayList<>();
    best = new ArrayList<>();
    place(0);
    return best.toArray(new int[0][]);            //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> near, pairs, best;
vector<char> busy;

void place(int x) {
  if (x == (int)busy.size()) {
    if (pairs.size() > best.size()) best = pairs;   //@ best
    return;
  }
  place(x + 1);                                   //@ choose
  if (busy[x]) return;
  for (int y : near[x]) {
    if (y < x || busy[y]) continue;
    busy[x] = busy[y] = 1;
    pairs.push_back({x, y});                      //@ choose
    place(x + 1);
    pairs.pop_back();
    busy[x] = busy[y] = 0;
  }
}

vector<vector<int>> gamePairs(int people, const vector<vector<int>>& wishes) {
  near.assign(people, {});
  for (const auto& w : wishes) {
    near[w[0]].push_back(w[1]);
    near[w[1]].push_back(w[0]);
  }
  busy.assign(people, 0);
  pairs.clear();
  best.clear();
  place(0);
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'fold-the-odd-rings',
      name: 'Walk in turns and fold the odd rings',
      time: 'O(n · m)', space: 'O(n + m)',
      cost: 'From each free person there is one search, and it looks at each wish at most twice. Folded rings are joined like groups, which costs next to nothing. With 500 people and 5,000 wishes that is 5 million steps at most.',
      idea: [
        'Search from a free person. He may ask anybody he would play. If the one who is asked has a game already, his partner loses it and is the next who may ask. If he is free, turn the whole way round: everybody on it gets the one he asked, and there is one game more.',
        'Now two who may both ask want to play **each other**. Follow their ways back to where they meet, and you have a ring of odd length. The ring can be entered from both sides, so everybody in it may ask. Fold it: from now on it counts as one person who may ask.',
        'For those who get the right to ask by this, remember whom they ask first if the ring is opened again: go round the other side. That is what `before` is changed for.',
      ],
      right: [
        'If there is a better set of games, lay it over the present one. People then hang together in rows and rings of games that are taken in turns from the two sets. As one set has more games, some row begins and ends with a game of the better set. So there is a way in turns between two free people.',
        'The search finds such a way. If it goes through an odd ring, it can be led round the one or the other side, whichever keeps the turns. So nothing is lost by folding the ring, and nothing is found that is not there. If a search finds nothing, this person can stay without a game in a best set, and later swaps do not change that.',
      ],
      use: 'Whenever pairs are wanted and there are no two sides: for rooms for two, exchange partners, or the next round of a tournament.',
      views: { club: { type: 'graph', label: 'amber: may ask, blue: was asked, violet: folded' } },
      *steps({ people, wishes }) {
        const draw = clubOf(people, wishes), near = nearOf(people, wishes), partner = Array(people).fill(-1)
        for (let start = 0; start < people; start++) {
          if (partner[start] >= 0) continue
          const role = Array(people).fill(0), before = Array(people).fill(-1), base = upTo(people), queue = [start], tree = []
          const view = (paths = {}, more = {}) => { const folded = upTo(people).filter((x) => role[x] && base.filter((b) => b === base[x]).length > 1); return draw({ now: upTo(people).filter((x) => role[x] === 1 && !folded.includes(x)), pair: upTo(people).filter((x) => role[x] === 2), kept: folded, ...more }, { good: pairsOf(partner), now: tree.map((t) => [...t]), ...paths }) }
          const way = (x) => { const w = [x]; while (partner[x] >= 0) { const y = partner[x]; x = before[y]; w.push(y, x) } return w }
          const back = (x) => { const w = []; for (let b = base[x]; ; b = base[before[partner[b]]]) { w.push(b); if (partner[b] < 0) return w } }
          role[start] = 1
          const lonely = !near[start].length
          let lead = `${start} has no game yet and may ask. `, done = false
          search: for (const x of queue) for (const y of near[x]) {
            if (role[y] === 2 || base[x] === base[y]) continue
            if (role[y] === 0 && partner[y] < 0) {
              role[y] = 2
              before[y] = x
              const w = [y, ...way(x)].reverse()
              for (let u = y; u >= 0;) { const v = before[u], next = partner[v]; partner[u] = v; partner[v] = u; u = next }
              yield { at: lead ? ['start', 'reach', 'turn'] : ['reach', 'turn'], say: w.length === 2 ? `${lead}${x} asks ${y}, who is free. So they play.` : `${lead}${x} asks ${y}, who is free. Turn the way ${w.join(', ')} round: that is one game more.`, vars: {}, club: draw({ good: w }, { good: pairsOf(partner) }) }
              done = true
              break search
            }
            if (role[y] === 0) {
              const z = partner[y]
              role[y] = 2
              before[y] = x
              role[z] = 1
              queue.push(z)
              tree.push([x, y])
              yield { at: lead ? ['start', 'reach'] : 'reach', say: `${lead}${x} asks ${y}, who plays with ${z}. If ${y} says yes, ${z} is free and may ask.`, vars: {}, club: view() }
            } else {
              const rows = [back(x), back(y)], tip = rows[0].find((b) => rows[1].includes(b))
              const fold = (a, b) => { while (base[a] !== tip) { before[a] = b; b = partner[a]; if (role[b] === 2) { role[b] = 1; queue.push(b) } const old = [base[a], base[b]]; for (const q of upTo(people)) if (old.includes(base[q])) base[q] = tip; a = before[b] } }
              fold(x, y)
              fold(y, x)
              const ring = upTo(people).filter((q) => base[q] === tip)
              yield { at: 'fold', say: `${lead}${x} would also play ${y}, and both may ask. So ${list(ring)} form an odd ring. Fold it: now all of them may ask.`, vars: {}, club: view({ kept: wishes.filter(([a, b]) => ring.includes(a) && ring.includes(b) && partner[a] !== b) }) }
            }
            lead = ''
          }
          if (!done) yield { at: lead ? ['start', 'stay'] : 'stay', say: lonely ? `Nobody wants to play ${start}, so ${start} stays without a game.` : `${lead}Nobody else can be asked. So ${start} stays without a game.`, vars: {}, club: view({}, { bad: [start], now: upTo(people).filter((x) => role[x] === 1 && x !== start) }) }
        }
        const pairs = pairsOf(partner)
        yield { at: 'end', say: pairs.length ? `Everybody had a turn. ${games(pairs.length)}: ${list(pairs.map((p) => p.join(' with ')))}.` : 'Everybody had a turn, and there is no game.', vars: {}, club: draw({ good: pairs.flat() }, { good: pairs }) }
        return pairs
      },
      code: {
        python: `
def game_pairs(people, wishes):
    near = [[] for _ in range(people)]
    for a, b in wishes:
        near[a].append(b)
        near[b].append(a)
    partner, mark, sign = [-1] * people, [0] * people, 0

    def search(start):
        nonlocal sign
        role, before, base = [0] * people, [-1] * people, list(range(people))
        queue = [start]
        role[start] = 1                           #@ start

        def find(x):
            while base[x] != x:
                base[x] = base[base[x]]
                x = base[x]
            return x

        def tip_of(x, y):
            while True:
                if x >= 0:
                    x = find(x)
                    if mark[x] == sign:
                        return x
                    mark[x] = sign
                    x = -1 if partner[x] < 0 else before[partner[x]]
                x, y = y, x

        def fold(x, y, tip):
            while find(x) != tip:
                before[x] = y
                y = partner[x]
                if role[y] == 2:
                    role[y] = 1
                    queue.append(y)
                for z in (x, y):
                    if base[z] == z:
                        base[z] = tip
                x = before[y]

        for x in queue:                           #@ stay
            for y in near[x]:
                if role[y] == 2 or find(x) == find(y):
                    continue
                if role[y] == 0:
                    role[y] = 2                   #@ reach
                    before[y] = x                 #@ reach
                    if partner[y] < 0:
                        while y >= 0:             #@ turn
                            x = before[y]
                            partner[y], partner[x], y = x, y, partner[x]   #@ turn
                        return
                    role[partner[y]] = 1
                    queue.append(partner[y])
                else:
                    sign += 1
                    tip = tip_of(x, y)            #@ fold
                    fold(x, y, tip)               #@ fold
                    fold(y, x, tip)               #@ fold

    for start in range(people):
        if partner[start] < 0:
            search(start)
    return [[x, partner[x]] for x in range(people) if partner[x] > x]   #@ end
`,
        js: `
function gamePairs(people, wishes) {
  const near = Array.from({ length: people }, () => []);
  for (const [a, b] of wishes) {
    near[a].push(b);
    near[b].push(a);
  }
  const partner = Array(people).fill(-1), mark = Array(people).fill(0);
  let role, before, base, queue, sign = 0;

  function find(x) {
    while (base[x] !== x) x = base[x] = base[base[x]];
    return x;
  }

  function tipOf(x, y) {
    sign++;
    while (true) {
      if (x >= 0) {
        x = find(x);
        if (mark[x] === sign) return x;
        mark[x] = sign;
        x = partner[x] < 0 ? -1 : before[partner[x]];
      }
      [x, y] = [y, x];
    }
  }

  function fold(x, y, tip) {
    while (find(x) !== tip) {
      before[x] = y;
      y = partner[x];
      if (role[y] === 2) {
        role[y] = 1;
        queue.push(y);
      }
      if (base[x] === x) base[x] = tip;
      if (base[y] === y) base[y] = tip;
      x = before[y];
    }
  }

  function search(start) {
    role = Array(people).fill(0);
    before = Array(people).fill(-1);
    base = near.map((_, i) => i);
    queue = [start];
    role[start] = 1;                              //@ start
    for (const x of queue) {                      //@ stay
      for (const y of near[x]) {
        if (role[y] === 2 || find(x) === find(y)) continue;
        if (role[y] === 0) {
          role[y] = 2;                            //@ reach
          before[y] = x;                          //@ reach
          if (partner[y] < 0) {
            for (let u = y; u >= 0;) {            //@ turn
              const v = before[u], next = partner[v];
              partner[u] = v;                     //@ turn
              partner[v] = u;                     //@ turn
              u = next;
            }
            return;
          }
          role[partner[y]] = 1;
          queue.push(partner[y]);
        } else {
          const tip = tipOf(x, y);                //@ fold
          fold(x, y, tip);                        //@ fold
          fold(y, x, tip);                        //@ fold
        }
      }
    }
  }

  for (let x = 0; x < people; x++) if (partner[x] < 0) search(x);
  const pairs = [];
  partner.forEach((y, x) => { if (y > x) pairs.push([x, y]); });
  return pairs;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> near;
  static int[] partner, mark, role, before, base, queue;
  static int size, sign;

  static int find(int x) {
    while (base[x] != x) x = base[x] = base[base[x]];
    return x;
  }

  static int tipOf(int x, int y) {
    sign++;
    while (true) {
      if (x >= 0) {
        x = find(x);
        if (mark[x] == sign) return x;
        mark[x] = sign;
        x = partner[x] < 0 ? -1 : before[partner[x]];
      }
      int other = x; x = y; y = other;
    }
  }

  static void fold(int x, int y, int tip) {
    while (find(x) != tip) {
      before[x] = y;
      y = partner[x];
      if (role[y] == 2) { role[y] = 1; queue[size++] = y; }
      if (base[x] == x) base[x] = tip;
      if (base[y] == y) base[y] = tip;
      x = before[y];
    }
  }

  static void search(int start) {
    Arrays.fill(role, 0);
    for (int i = 0; i < base.length; i++) base[i] = i;
    queue[0] = start;
    size = 1;
    role[start] = 1;                              //@ start
    for (int k = 0; k < size; k++) {              //@ stay
      int x = queue[k];
      for (int y : near.get(x)) {
        if (role[y] == 2 || find(x) == find(y)) continue;
        if (role[y] == 0) {
          role[y] = 2;                            //@ reach
          before[y] = x;                          //@ reach
          if (partner[y] < 0) {
            for (int u = y; u >= 0;) {            //@ turn
              int v = before[u], next = partner[v];
              partner[u] = v;                     //@ turn
              partner[v] = u;                     //@ turn
              u = next;
            }
            return;
          }
          role[partner[y]] = 1;
          queue[size++] = partner[y];
        } else {
          int tip = tipOf(x, y);                  //@ fold
          fold(x, y, tip);                        //@ fold
          fold(y, x, tip);                        //@ fold
        }
      }
    }
  }

  static int[][] gamePairs(int people, int[][] wishes) {
    near = new ArrayList<>();
    for (int x = 0; x < people; x++) near.add(new ArrayList<>());
    for (int[] w : wishes) {
      near.get(w[0]).add(w[1]);
      near.get(w[1]).add(w[0]);
    }
    partner = new int[people]; mark = new int[people]; role = new int[people];
    before = new int[people]; base = new int[people]; queue = new int[people];
    Arrays.fill(partner, -1);
    for (int x = 0; x < people; x++) if (partner[x] < 0) search(x);
    List<int[]> pairs = new ArrayList<>();
    for (int x = 0; x < people; x++) {
      if (partner[x] > x) pairs.add(new int[] {x, partner[x]});
    }
    return pairs.toArray(new int[0][]);           //@ end
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> near;
vector<int> partner, mark, role, before, base, order;
int sign;

int find(int x) {
  while (base[x] != x) x = base[x] = base[base[x]];
  return x;
}

int tipOf(int x, int y) {
  sign++;
  while (true) {
    if (x >= 0) {
      x = find(x);
      if (mark[x] == sign) return x;
      mark[x] = sign;
      x = partner[x] < 0 ? -1 : before[partner[x]];
    }
    swap(x, y);
  }
}

void fold(int x, int y, int tip) {
  while (find(x) != tip) {
    before[x] = y;
    y = partner[x];
    if (role[y] == 2) { role[y] = 1; order.push_back(y); }
    if (base[x] == x) base[x] = tip;
    if (base[y] == y) base[y] = tip;
    x = before[y];
  }
}

void search(int start) {
  int people = near.size();
  role.assign(people, 0);
  for (int i = 0; i < people; i++) base[i] = i;
  order.assign(1, start);
  role[start] = 1;                                //@ start
  for (size_t k = 0; k < order.size(); k++) {     //@ stay
    int x = order[k];
    for (int y : near[x]) {
      if (role[y] == 2 || find(x) == find(y)) continue;
      if (role[y] == 0) {
        role[y] = 2;                              //@ reach
        before[y] = x;                            //@ reach
        if (partner[y] < 0) {
          for (int u = y; u >= 0;) {              //@ turn
            int v = before[u], next = partner[v];
            partner[u] = v;                       //@ turn
            partner[v] = u;                       //@ turn
            u = next;
          }
          return;
        }
        role[partner[y]] = 1;
        order.push_back(partner[y]);
      } else {
        int tip = tipOf(x, y);                    //@ fold
        fold(x, y, tip);                          //@ fold
        fold(y, x, tip);                          //@ fold
      }
    }
  }
}

vector<vector<int>> gamePairs(int people, const vector<vector<int>>& wishes) {
  near.assign(people, {});
  for (const auto& w : wishes) { near[w[0]].push_back(w[1]); near[w[1]].push_back(w[0]); }
  partner.assign(people, -1);
  mark.assign(people, 0);
  before.assign(people, -1);
  base.assign(people, 0);
  sign = 0;
  for (int x = 0; x < people; x++) if (partner[x] < 0) search(x);
  vector<vector<int>> pairs;
  for (int x = 0; x < people; x++) if (partner[x] > x) pairs.push_back({x, partner[x]});
  return pairs;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes each pair that still fits', js: `
function gamePairs(people, wishes) {
  const busy = new Set();
  return wishes.filter(([a, b]) => {
    if (busy.has(a) || busy.has(b)) return false;
    busy.add(a).add(b);
    return true;
  });
}
` },
    { name: 'Begins with those who have the fewest wishes', js: `
function gamePairs(people, wishes) {
  const near = Array.from({ length: people }, () => new Set()), pairs = [];
  for (const [a, b] of wishes) { near[a].add(b); near[b].add(a); }
  const least = (xs) => xs.reduce((p, x) => (p < 0 || near[x].size < near[p].size ? x : p), -1);
  while (true) {
    const x = least(near.map((_, i) => i).filter((i) => near[i].size > 0));
    if (x < 0) return pairs;
    const y = least([...near[x]]);
    pairs.push([x, y]);
    for (const z of [x, y]) {
      for (const k of near[z]) near[k].delete(z);
      near[z].clear();
    }
  }
}
` },
    { name: 'Searches as if there were two sides', js: walkWith({ ring: '' }) },
    { name: 'Walks in turns without looking for rings', js: `
function gamePairs(people, wishes) {
  const near = Array.from({ length: people }, () => []);
  for (const [a, b] of wishes) { near[a].push(b); near[b].push(a); }
  const partner = Array(people).fill(-1);
  const find = (x, seen) => {
    for (const y of near[x]) {
      if (seen.has(y)) continue;
      seen.add(y);
      if (partner[y] < 0 || find(partner[y], seen)) {
        partner[y] = x;
        partner[x] = y;
        return true;
      }
    }
    return false;
  };
  for (let x = 0; x < people; x++) if (partner[x] < 0) find(x, new Set());
  return partner.map((y, x) => [x, y]).filter(([x, y]) => y > x);
}
` },
    { name: 'Keeps the old way inside a ring', js: walkWith({ before: '', most: 'people' }) },
    { name: 'Gives every game twice', js: walkWith({ end: 'partner.map((y, x) => [x, y]).filter((p) => p[1] >= 0)' }) },
  ],
  mistakes: [
    { title: 'Never taking a game back', text: 'Whoever only adds games that still fit gets stuck. It is right to begin like that, as it saves time. But then you have to search for ways on which others change partners, until no such way is left.', wrong: 'Takes each pair that still fits', shows: { people: 4, wishes: [[0, 3], [3, 1], [0, 2]] } },
    { title: 'Using the method for two sides', text: 'With two sides, such as guests and hosts, everybody has a fixed role: one side asks, the other one is asked. Here a person in a ring of odd length can have both roles. If you fix the first one, you miss the ways on which he has the other.', wrong: 'Searches as if there were two sides', shows: { people: 6, wishes: [[5, 4], [3, 1], [0, 5], [0, 3], [4, 1], [1, 2], [2, 5]] } },
    { title: 'Folding, but not remembering the other side', text: 'If somebody who was asked may ask as well after folding, he was reached round the **other** side of the ring. This way has to be written down for him, in `before`. With the old entry the way turns in a circle, and somebody ends up at two tables.', wrong: 'Keeps the old way inside a ring', shows: { people: 6, wishes: [[1, 2], [1, 3], [0, 2], [0, 4], [3, 5], [4, 3]] } },
    { title: 'Trusting a rule of thumb', text: 'To begin with those who have the fewest wishes sounds clever and is often right. But among people with equally many wishes it cannot tell which choice is the good one. It gives many games, not always the most.', wrong: 'Begins with those who have the fewest wishes', shows: { people: 8, wishes: [[7, 1], [0, 5], [2, 0], [7, 6], [4, 3], [1, 2], [6, 4], [2, 7], [4, 5], [3, 0]] } },
  ],
  questions: [
    { q: 'Why are rings of even length no problem?', a: 'Round an even ring the roles fit: whoever asks comes to the same people from both sides. Only in an odd ring do two who both may ask meet. That is also why it never happens with two sides, as all rings there are even.' },
    { q: 'What if some games are more wanted than others?', a: 'Then you look for the largest sum of points instead of the largest number of pairs. Blossoms are needed there as well, and in addition a price for each person and each folded ring, as with the cheapest assignment. That is a good deal harder to write.' },
    { q: 'How can you show somebody that it cannot be done better?', a: 'Name some people without whom the rest falls into many groups with an odd number of members. In each of these groups one is left over, unless he plays one of those you named. If there are more such groups than named people, so many must stay without a game.' },
    { q: 'Is there a shorter way if only the number of games is asked?', a: 'Yes, with chance: fill a table with random numbers wherever two would play each other, with the opposite sign on the other side. How many of its rows are independent is almost surely twice the number of games. But it does not say who plays whom.' },
  ],
  related: ['most-pairs-between-two-sides', 'stable-pairs', 'dominoes-on-a-board-with-holes'],
}

// The pairs 0 and 1, 2 and 3 and so on all want to play, but their wishes are well hidden among the others
function hiddenPairs(r, n) {
  const wishes = upTo(n >> 1).map((i) => [2 * i, 2 * i + 1])
  while (n > 1 && wishes.length < 1.5 * n) { const a = r.int(0, n - 1), b = r.int(0, n - 2); wishes.push([a, b < a ? b : b + 1]) }
  return { people: n, wishes: r.shuffle(wishes) }
}
// Many groups of three, and a few people who would play the first one of each group
function threes(r, n) {
  const k = Math.floor(n / 16), t = Math.floor((n - k) / 3), wishes = []
  for (let i = 0; i < t; i++) {
    const a = k + 3 * i
    wishes.push([a, a + 1], [a + 1, a + 2], [a + 2, a], ...upTo(k).map((x) => [x, a]))
  }
  return { people: n, wishes: r.shuffle(wishes) }
}
function byChance(r, n, count) {
  const wishes = []
  while (n > 1 && wishes.length < count) { const a = r.int(0, n - 1), b = r.int(0, n - 2); wishes.push([a, b < a ? b : b + 1]) }
  return { people: n, wishes }
}
// The best way with one thing changed, for the answers that are wrong
function walkWith({ ring = 'const tip = tipOf(x, y); fold(x, y, tip); fold(y, x, tip);', before = 'before[x] = y;', most = 'Infinity', end = 'partner.map((y, x) => [x, y]).filter(([x, y]) => y > x)' }) {
  return `
function gamePairs(people, wishes) {
  const near = Array.from({ length: people }, () => []);
  for (const [a, b] of wishes) { near[a].push(b); near[b].push(a); }
  const partner = Array(people).fill(-1), mark = Array(people).fill(0);
  let role, before, base, queue, sign = 0;
  const find = (x) => { while (base[x] !== x) x = base[x] = base[base[x]]; return x; };
  const tipOf = (x, y) => {
    sign++;
    while (true) {
      if (x >= 0) {
        x = find(x);
        if (mark[x] === sign) return x;
        mark[x] = sign;
        x = partner[x] < 0 ? -1 : before[partner[x]];
      }
      [x, y] = [y, x];
    }
  };
  const fold = (x, y, tip) => {
    while (find(x) !== tip) {
      ${before}
      y = partner[x];
      if (role[y] === 2) { role[y] = 1; queue.push(y); }
      if (base[x] === x) base[x] = tip;
      if (base[y] === y) base[y] = tip;
      x = before[y];
    }
  };
  const search = (start) => {
    role = Array(people).fill(0);
    before = Array(people).fill(-1);
    base = near.map((_, i) => i);
    queue = [start];
    role[start] = 1;
    for (const x of queue) {
      for (const y of near[x]) {
        if (role[y] === 2 || find(x) === find(y)) continue;
        if (role[y] === 0) {
          role[y] = 2;
          before[y] = x;
          if (partner[y] < 0) {
            for (let u = y, k = 0; u >= 0 && k < ${most}; k++) { const v = before[u], next = partner[v]; partner[u] = v; partner[v] = u; u = next; }
            return;
          }
          role[partner[y]] = 1;
          queue.push(partner[y]);
        } else {
          ${ring}
        }
      }
    }
  };
  for (let x = 0; x < people; x++) if (partner[x] < 0) search(x);
  return ${end};
}
`
}
