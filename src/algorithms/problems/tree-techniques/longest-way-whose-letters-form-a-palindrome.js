const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`
const ALL = 'abcdefghijklmnopqrstuv'
const bit = (letter) => 1 << ALL.indexOf(letter)
const fits = (odd) => (odd & (odd - 1)) === 0
const named = (odd) => [...ALL].filter((c) => odd & bit(c)).join('') || 'none'
// Everything one knows about a tree house: who lies below whom, and the letters with an odd count on the way from platform 0
function house(above, letters) {
  const n = above.length, kids = above.map(() => []), depth = [0], odd = [0], size = Array(n).fill(1), heavy = Array(n).fill(-1)
  for (let i = 1; i < n; i++) { kids[above[i]].push(i); depth[i] = depth[above[i]] + 1; odd[i] = odd[above[i]] ^ bit(letters[i]) }
  for (let i = n - 1; i > 0; i--) size[above[i]] += size[i]
  for (let i = 1; i < n; i++) if (heavy[above[i]] < 0 || size[i] > size[heavy[above[i]]]) heavy[above[i]] = i
  const inside = (v) => [v, ...kids[v].flatMap(inside)]
  const walk = (a, b) => { const left = [a], right = [b]; while (left.at(-1) !== right.at(-1)) (left.at(-1) > right.at(-1) ? left : right).push(above[(left.at(-1) > right.at(-1) ? left : right).at(-1)]); return [...left, ...right.reverse().slice(1)] }
  const cards = (way) => way.slice(1).map((v, i) => letters[Math.max(v, way[i])])
  const pos = []
  let line = 0
  const lay = (v) => { kids[v].forEach(lay); pos[v] = [depth[v], kids[v].length ? (pos[kids[v][0]][1] + pos[kids[v].at(-1)][1]) / 2 : line++] }
  lay(0)
  if (Math.max(...depth) > 4) for (const q of pos) q[1] += (q[0] % 2) * 0.9
  const map = (state = {}) => ({ nodes: range(0, n), edges: range(1, n).map((i) => [above[i], i, letters[i]]), pos, ...state })
  return { kids, depth, odd, size, heavy, inside, walk, cards, map, lines: (way) => way.slice(1).map((v, i) => [way[i], v]) }
}
const MAP = { type: 'graph', label: 'platforms, bridges and their cards' }
const mixed = (r, n, kinds) => `-${range(1, n).map(() => ALL[r.int(0, kinds - 1)]).join('')}`
// The answers for a single row: from the last platform to the first, with the farthest platform for each set of odd letters
function alongTheRow({ above, letters }) {
  const n = above.length, far = new Map(), odd = [0], best = Array(n).fill(0)
  for (let i = 1; i < n; i++) odd[i] = odd[i - 1] ^ bit(letters[i])
  for (let i = n - 1; i >= 0; i--) {
    let most = best[i + 1] ?? 0
    if (!far.has(odd[i])) far.set(odd[i], i)
    for (let b = -1; b < 22; b++) most = Math.max(most, (far.get(b < 0 ? odd[i] : odd[i] ^ (1 << b)) ?? 0) - i)
    best[i] = most
  }
  return best
}

export default {
  rank: 14026,
  title: 'Longest way whose letters form a palindrome',
  also: ['longest palindromic path in every subtree', 'small to large with letter masks', 'dsu on tree with bitmasks'],
  level: 'very hard',
  sections: ['bits', 'hashing'],
  parts: { 'tree-techniques': 'subtrees' },
  tags: ['tree', 'heavy paths', 'bitmask', 'depth-first search'],
  topics: ['trees', 'hash-tables'],
  about: 'You collect a letter card on each rope bridge. How long a walk can be if the cards then form a word that reads the same from both ends?',

  task: [
    'Platforms hang in the trees and are joined by rope bridges. Platform 0 stands at the entrance. Every other platform `i` is reached by a bridge from platform `above[i]`, which has a smaller number. For platform 0 the list says -1.',
    'On the bridge to platform `i` lies a card with the letter `letters[i]`. At place 0 there is a `-`, because no bridge leads there. On a walk you cross no bridge twice and pick up all cards. In the end you may put them in any order. The walk fits if they can form a word that reads the same from both ends.',
    'For each platform `v` return the number of bridges of the longest walk that fits, if you stay on `v` and on what hangs behind it, seen from the entrance. The walk can begin and end anywhere there. Standing still also fits, with 0 bridges.',
  ],
  call: {
    name: 'longestWalks',
    takes: {
      above: { type: 'int[]', label: 'Platform before it', min: -1, max: 39998, least: 1, upTo: 40000, most: 8 },
      letters: { type: 'string', label: 'Card on the bridge to it', letters: 'a-v-', lettersSay: 'a - first, then letters from a to v', least: 1, upTo: 40000, most: 8 },
    },
    gives: 'int[]',
    valid({ above, letters }) {
      if (above.length !== letters.length) return 'The row and the word need the same length, one entry for each platform.'
      if (above[0] !== -1) return 'Platform 0 is the entrance. Write -1 there.'
      if (letters[0] !== '-') return 'No bridge leads to platform 0. Write a - as its letter.'
      if (letters.lastIndexOf('-') > 0) return 'Every platform but the first needs a letter from a to v.'
      const odd = above.findIndex((p, i) => i && (p < 0 || p >= i))
      return odd < 0 ? undefined : `Platform ${odd} needs a platform before it with a smaller number.`
    },
  },
  examples: [
    { in: { above: [-1, 0, 0, 1, 2, 4, 4, 6], letters: '-cbaabbc' }, out: [6, 1, 3, 0, 3, 0, 1, 0], why: 'From 3 to 7 you cross six bridges and get a, c, b, a, b, c. They can be laid as abccba. Behind platform 2 the longest walk goes from 5 to 7 with b, b, c, which can be laid as bcb.' },
    { in: { above: [-1, 0, 1, 2, 3], letters: '-ebeb' }, out: [4, 3, 1, 1, 0], why: 'All platforms hang in one row. The cards e, b, e, b do not fit in this order, but they can be laid as ebbe.' },
    { in: { above: [-1, 0, 0], letters: '-km' }, out: [1, 0, 0], why: 'The letters k and m together do not fit. A single card always does.' },
  ],
  limits: [
    { is: '1 to 40,000 platforms', so: 'There are 800 million pairs of ends. And if they hang in one row, all branches together have as many platforms.' },
    { is: 'Letters from a to v', so: 'These are 22 letters. Which of them occur an odd number of times fits into 22 bits of one number.' },
  ],
  hints: [
    'When can a heap of letters be laid as a word that reads the same from both ends? Only whether a letter is there an even or an odd number of times matters. How do you write that down in one number?',
    'Note for each platform which letters are odd on the way from the entrance to it. What do you get for a walk between two platforms from their two notes? The part that both ways share cancels itself out.',
    'For a platform you need a table: which is the deepest platform behind it for each note? Making it anew everywhere is too slow. Which branch has the table that is worth keeping, and what has to be put into it?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ above, letters }) {
      const { map, walk, lines } = house(above, letters), draw = (say, a, b, tone = 'now') => { const way = a === undefined ? [] : walk(a, b); return { say, map: map({ tone: { [tone]: way }, paths: { [tone]: lines(way) } }) } }
      yield draw('Eight platforms. The entrance is 0, and on each bridge lies a card with a letter.')
      yield draw('The longest walk of all goes from 3 to 7 and has the cards a, c, b, a, b, c. They can be laid as abccba. So platform 0 gets 6.', 3, 7)
      yield draw('For platform 2 only the part behind it counts. From 2 to 7 the cards are a, b, c. They do not fit.', 2, 7, 'bad')
      yield draw('From 5 to 7 they are b, b, c, and that can be laid as bcb. So platform 2 gets 3, and so does platform 4.', 5, 7)
      yield draw('Platforms 1 and 6 have one bridge behind them and get 1. Return a number for each platform.')
    },
  },
  hidden: [
    { name: 'One platform', in: { above: [-1], letters: '-' }, breaks: 'Code that expects a bridge. Standing still is all one can do here.' },
    { name: 'All from the entrance', in: { above: [-1, 0, 0, 0, 0, 0], letters: '-dbdec' }, breaks: 'Looking only at walks that go straight down. Only 1 and 3 have the same letter, and the walk between them passes the entrance.', catches: ['Takes only walks that go straight down'] },
    { name: 'The same three cards twice', in: { above: [-1, 0, 1, 2, 3, 4, 5], letters: '-abcabc' }, breaks: 'Testing the word in the order in which the cards are picked up. All six can be laid as abccba.', catches: ['Wants the cards in the order of the walk'] },
    { name: 'One letter is left over', in: { above: [-1, 0, 1, 1, 0, 3], letters: '-abaac' }, breaks: 'Allowing only letters that come in pairs. One single letter may lie in the middle.', catches: ['Wants every letter in pairs'] },
    { name: 'The best one lies far behind', in: { above: [-1, 0, 0, 2, 2, 3, 5], letters: '-beaddd' }, breaks: 'Keeping for a platform only the walks that pass it. The longest one of all lies behind platform 2.', catches: ['Forgets walks that lie further in'] },
    { name: 'Two ends in the same branch', in: { above: [-1, 0, 1, 1, 1, 1], letters: '-bbcab' }, breaks: 'Joining two platforms at the entrance that both hang behind 1. The bridge to 1 would be crossed twice.', catches: ['Joins two ends of the same branch'] },
    { name: 'Three hundred by chance', size: 300, make: 'random', breaks: 'Every shortcut for the choice of the two ends, in a tree with many branches.', catches: ['Takes only walks that go straight down', 'Wants the cards in the order of the walk', 'Wants every letter in pairs', 'Forgets walks that lie further in', 'Joins two ends of the same branch'] },
    { name: 'Largest size, one long row', size: 40000, make: (r, n) => ({ above: range(-1, n - 1), letters: mixed(r, n, 22) }), want: alongTheRow, breaks: 'A new table for every platform, or trying all pairs of ends. A recursion would go 40,000 platforms deep.', catches: ['from-every-platform'] },
    { name: 'Largest size, two bridges from each', size: 40000, make: (r, n) => ({ above: range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)), letters: mixed(r, n, 22) }), breaks: 'Filling more than one branch in again at each place. Here every branch has a twin, so that is the most work there can be.', catches: ['from-every-platform'] },
    { name: 'Largest size, by chance', size: 40000, make: (r, n) => ({ above: range(0, n).map((i) => (i ? r.int(Math.max(0, i - 40), i - 1) : -1)), letters: mixed(r, n, 9) }), breaks: 'Long ways with many side branches, and letters that come back often.', catches: ['from-every-platform'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.6)
    return { above: range(0, n).map((i) => (i ? r.int(near ? Math.max(0, i - 2) : 0, i - 1) : -1)), letters: mixed(r, n, r.pick([2, 3, 5])) }
  },
  worst: (n) => ({ above: range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)), letters: `-${range(1, n).map((i) => ALL[(i * 7) % 22]).join('')}` }),

  approaches: [
    {
      id: 'from-every-platform',
      name: 'Walk from every platform to all others',
      time: 'O(n²)', space: 'O(n)',
      cost: 'From each of the 40,000 platforms you walk over all bridges. That makes 1.6 billion steps.',
      idea: [
        'Start at every platform and walk to every other one. Carry along which letters you have an odd number of times: one bit for each letter, and every card turns its bit around.',
        'The cards can be laid in the wished way if at most one bit is set. That letter goes to the middle, all others in pairs to both sides.',
        'Each walk has one platform that is nearest to the entrance. Numbers only grow on the way in, so it is the one with the smallest number. Keep the longest walk for it. In the end every platform hands its result on to the one before it.',
      ],
      right: 'All pairs of ends are tried. A walk stays behind `v` exactly if the platform of it that is nearest to the entrance does. So the best walk behind `v` is the best one among those noted for `v` and for everything behind it.',
      use: 'For up to some thousand platforms, and to check the fast solution.',
      views: { map: MAP, best: { type: 'row', label: 'longest walk that fits' } },
      *steps({ above, letters }) {
        const { map, walk, cards, lines, odd } = house(above, letters), n = above.length, best = Array(n).fill(0)
        yield { at: 'begin', say: 'Nothing is known yet. Standing still always fits.', vars: {}, map: map(), best: { cells: [...best] } }
        for (let s = 0; s < n; s++) {
          let far = [s]
          for (let t = 0; t < n; t++) if (fits(odd[s] ^ odd[t])) { const way = walk(s, t), top = Math.min(...way); best[top] = Math.max(best[top], way.length - 1); if (way.length > far.length) far = way }
          const top = Math.min(...far)
          yield { at: 'fits', say: far.length > 1 ? `From ${s} the longest walk that fits leads to ${far.at(-1)}, with the ${far.length === 2 ? 'card' : 'cards'} ${cards(far).join(', ')}. It counts for platform ${top}.` : `From ${s} no walk fits.`, vars: { start: s }, map: map({ tone: { now: far }, paths: { now: lines(far) } }), best: { cells: [...best], tone: { now: [top] } } }
        }
        const changed = []
        for (let i = n - 1; i > 0; i--) if (best[i] > best[above[i]]) { best[above[i]] = best[i]; changed.push(above[i]) }
        if (n > 1) yield { at: 'up', say: changed.length ? 'Every platform hands its number on to the one before it, from the last to the first.' : 'Every platform hands its number on. Nothing gets larger by it.', vars: {}, map: map(), best: { cells: [...best], tone: { now: changed } } }
        yield { at: 'end', say: 'These are the longest walks behind each platform.', vars: {}, map: map(), best: { cells: [...best], tone: { good: range(0, n) } } }
        return best
      },
      code: {
        python: `
def longest_walks(above, letters):
    n = len(above)
    links = [[] for _ in range(n)]
    for i in range(1, n):
        links[i].append(above[i])
        links[above[i]].append(i)
    best = [0] * n                                       #@ begin
    for start in range(n):
        walks = [(start, -1, 0, 0, start)]
        for v, before, odd, length, top in walks:
            if odd & (odd - 1) == 0:
                best[top] = max(best[top], length)       #@ fits
            for w in links[v]:
                if w != before:
                    card = 1 << (ord(letters[max(v, w)]) - ord('a'))
                    walks.append((w, v, odd ^ card, length + 1, min(top, w)))
    for i in range(n - 1, 0, -1):
        best[above[i]] = max(best[above[i]], best[i])    #@ up
    return best                                          #@ end
`,
        js: `
function longestWalks(above, letters) {
  const n = above.length, links = above.map(() => []);
  for (let i = 1; i < n; i++) { links[i].push(above[i]); links[above[i]].push(i); }
  const best = Array(n).fill(0);                         //@ begin
  for (let start = 0; start < n; start++) {
    const walks = [[start, -1, 0, 0, start]];
    for (const [v, before, odd, length, top] of walks) {
      if ((odd & (odd - 1)) === 0) {
        best[top] = Math.max(best[top], length);         //@ fits
      }
      for (const w of links[v]) {
        if (w === before) continue;
        const card = 1 << (letters.charCodeAt(Math.max(v, w)) - 97);
        walks.push([w, v, odd ^ card, length + 1, Math.min(top, w)]);
      }
    }
  }
  for (let i = n - 1; i > 0; i--) {
    best[above[i]] = Math.max(best[above[i]], best[i]);  //@ up
  }
  return best;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestWalks(int[] above, String letters) {
    int n = above.length;
    List<List<Integer>> links = new ArrayList<>();
    for (int i = 0; i < n; i++) links.add(new ArrayList<>());
    for (int i = 1; i < n; i++) {
      links.get(i).add(above[i]);
      links.get(above[i]).add(i);
    }
    int[] best = new int[n];                             //@ begin
    for (int start = 0; start < n; start++) {
      Deque<int[]> walks = new ArrayDeque<>();
      walks.add(new int[] {start, -1, 0, 0, start});
      while (!walks.isEmpty()) {
        int[] walk = walks.pop();
        int v = walk[0], odd = walk[2], length = walk[3], top = walk[4];
        if ((odd & (odd - 1)) == 0) {
          best[top] = Math.max(best[top], length);       //@ fits
        }
        for (int w : links.get(v)) {
          if (w == walk[1]) continue;
          int card = 1 << (letters.charAt(Math.max(v, w)) - 'a');
          walks.push(new int[] {w, v, odd ^ card, length + 1, Math.min(top, w)});
        }
      }
    }
    for (int i = n - 1; i > 0; i--) {
      best[above[i]] = Math.max(best[above[i]], best[i]);    //@ up
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

struct Walk { int v, before, odd, length, top; };

vector<int> longestWalks(const vector<int>& above, const string& letters) {
  int n = above.size();
  vector<vector<int>> links(n);
  for (int i = 1; i < n; i++) {
    links[i].push_back(above[i]);
    links[above[i]].push_back(i);
  }
  vector<int> best(n);                                   //@ begin
  for (int start = 0; start < n; start++) {
    vector<Walk> walks = {{start, -1, 0, 0, start}};
    while (!walks.empty()) {
      auto [v, before, odd, length, top] = walks.back();
      walks.pop_back();
      if ((odd & (odd - 1)) == 0) {
        best[top] = max(best[top], length);              //@ fits
      }
      for (int w : links[v]) {
        if (w == before) continue;
        int card = 1 << (letters[max(v, w)] - 'a');
        walks.push_back({w, v, odd ^ card, length + 1, min(top, w)});
      }
    }
  }
  for (int i = n - 1; i > 0; i--) {
    best[above[i]] = max(best[above[i]], best[i]);       //@ up
  }
  return best;                                           //@ end
}
`,
      },
    },
    {
      id: 'keep-the-table-of-the-largest-branch',
      name: 'Keep the table of the largest branch',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each platform is filled in again only where its branch is not the largest one. That happens at most 16 times for 40,000 platforms, in the worst test 7 times on average. Each time 23 entries are looked up.',
      idea: [
        'Note for each platform which letters are odd on the way from the entrance. For two platforms the XOR of their notes tells which letters are odd on the walk between them. It fits if the notes are equal or differ in one bit. So for one end there are only 23 notes the other end can have.',
        'For a platform `u` keep a table: the deepest platform behind `u` for each note. Let the largest branch of `u` leave its table as it is. Then take `u` itself and the smaller branches one by one. First look up the partners for all platforms of a branch, and only then put them in.',
        'In this way a table travels from the end of a row of largest branches up to its beginning. There it is emptied, entry by entry, and the next row begins.',
      ],
      right: 'A walk whose place nearest to the entrance is `u` has its ends in two different branches of `u`, or one end is `u` itself. One of the two comes into the table first, and the other one looks it up. Since a branch looks before it puts itself in, two ends of the same branch are never joined. Walks that lie deeper are in the results of the branches already. And a platform moves only from a smaller branch into one at least twice as large, so it moves at most log n times.',
      use: 'When each node of a tree asks about everything below it, and the answer needs a table that is too large to copy.',
      views: { map: MAP, table: { type: 'map', label: 'odd letters: deepest platform' }, best: { type: 'row', label: 'longest walk that fits' } },
      *steps({ above, letters }) {
        const { map, walk, cards, lines, odd, depth, heavy, kids, inside } = house(above, letters), n = above.length, best = Array(n).fill(0)
        let table = new Map()
        const shown = (tone = {}) => ({ pairs: [...table].map(([o, v]) => [named(o), v]), tone }), row = (tone = {}) => ({ cells: [...best], tone })
        yield { at: 'begin', say: 'Each platform has its note: the letters that are odd on the way from the entrance. The table is empty.', vars: {}, map: map(), table: shown(), best: row() }
        for (let head = n - 1; head >= 0; head--) {
          if (head && heavy[above[head]] === head) continue
          const chain = [head]
          while (heavy[chain.at(-1)] >= 0) chain.push(heavy[chain.at(-1)])
          for (const u of chain.reverse()) {
            if (heavy[u] >= 0) best[u] = best[heavy[u]]
            for (const w of [u, ...kids[u].filter((k) => k !== heavy[u])]) {
              const group = w === u ? [u] : inside(w), old = Math.max(best[u], best[w])
              let found
              for (const v of group) for (const [o, t] of table) if (fits(o ^ odd[v]) && depth[v] + depth[t] - 2 * depth[u] > (found?.length ?? old + 1) - 1) found = walk(v, t)
              best[u] = found ? found.length - 1 : old
              const first = w === u && heavy[u] < 0
              for (const v of group) if (!table.has(odd[v]) || depth[table.get(odd[v])] < depth[v]) table.set(odd[v], v)
              const put = [...new Set(group.map((v) => named(odd[v])))]
              yield { at: ['look', 'put'], say: first ? `Platform ${u} is an end. Its note is ${named(odd[u])}, and it is the first one in the table.` : `${w === u ? `Platform ${u}` : `Branch of ${w} at platform ${u}`}: ${found ? `a walk with the ${found.length === 2 ? 'card' : 'cards'} ${cards(found).join(', ')} fits.` : 'no longer walk is found.'} Then put ${w === u ? 'it' : 'the branch'} in.`, vars: { u, best: best[u] }, map: map(found ? { tone: { now: found, ...(found.includes(u) ? {} : { pair: [u] }) }, paths: { now: lines(found) } } : { tone: { now: group, ...(w === u ? {} : { pair: [u] }) } }), table: shown({ now: put }), best: row({ now: [u] }) }
            }
          }
          table = new Map()
          yield { at: 'clear', say: head ? `${head} is not in the largest branch of ${above[head]}. So the table is emptied, and its platforms are put in again there.` : 'The entrance is reached. Empty the table.', vars: {}, map: map({ tone: { gone: head ? inside(head) : [], now: [head] } }), table: shown(), best: row() }
        }
        yield { at: 'end', say: 'All platforms have their answer.', vars: {}, map: map(), table: shown(), best: row({ good: range(0, n) }) }
        return best
      },
      code: {
        python: `
def longest_walks(above, letters):
    n = len(above)
    size, heavy = [1] * n, [-1] * n
    for i in range(n - 1, 0, -1):
        size[above[i]] += size[i]
    place, free, at = [0] * n, [1] * n, [0] * n
    depth, odd = [0] * n, [0] * n
    for i in range(1, n):
        p = above[i]
        if heavy[p] < 0 or size[i] > size[heavy[p]]:
            heavy[p] = i
        place[i] = free[p]
        free[p] += size[i]
        free[i] = place[i] + 1
        at[place[i]] = i
        depth[i] = depth[p] + 1
        odd[i] = odd[p] ^ 1 << (ord(letters[i]) - ord('a'))

    none = -10**9
    flips = [0] + [1 << b for b in range(22)]
    best, deepest = [0] * n, [none] * (1 << 22)          #@ begin
    for head in range(n - 1, -1, -1):
        if head and heavy[above[head]] == head:
            continue
        chain = [head]
        while heavy[chain[-1]] >= 0:
            chain.append(heavy[chain[-1]])
        for u in reversed(chain):
            most = best[heavy[u]] if heavy[u] >= 0 else 0
            p, end = place[u], place[u] + size[u]
            while p < end:
                w = at[p]
                first = p
                p += 1 if w == u else size[w]
                if w == heavy[u]:
                    continue
                branch = at[first:p]
                most = max(most, best[w])
                for v in branch:
                    m, reach = odd[v], none
                    for f in flips:
                        other = deepest[m ^ f]
                        if other > reach:
                            reach = other
                    most = max(most, depth[v] + reach - 2 * depth[u])    #@ look
                for v in branch:
                    deepest[odd[v]] = max(deepest[odd[v]], depth[v])     #@ put
            best[u] = most
        for v in at[place[head]:place[head] + size[head]]:
            deepest[odd[v]] = none                       #@ clear
    return best                                          #@ end
`,
        js: `
function longestWalks(above, letters) {
  const n = above.length, list = (x) => new Int32Array(n).fill(x);
  const size = list(1), heavy = list(-1), place = list(0), free = list(1);
  const at = list(0), depth = list(0), odd = list(0), best = list(0);
  for (let i = n - 1; i > 0; i--) size[above[i]] += size[i];
  for (let i = 1; i < n; i++) {
    const p = above[i];
    if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
    place[i] = free[p];
    free[p] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
    depth[i] = depth[p] + 1;
    odd[i] = odd[p] ^ (1 << (letters.charCodeAt(i) - 97));
  }

  const none = -1e9, deepest = new Int32Array(1 << 22).fill(none);    //@ begin
  for (let head = n - 1; head >= 0; head--) {
    if (head > 0 && heavy[above[head]] === head) continue;
    const chain = [head];
    while (heavy[chain.at(-1)] >= 0) chain.push(heavy[chain.at(-1)]);
    for (const u of chain.reverse()) {
      if (heavy[u] >= 0) best[u] = best[heavy[u]];
      let p = place[u];
      const end = p + size[u];
      while (p < end) {
        const w = at[p], first = p;
        p += w === u ? 1 : size[w];
        if (w === heavy[u]) continue;
        let most = Math.max(best[u], best[w]);
        for (let q = first; q < p; q++) {
          const v = at[q];
          let reach = deepest[odd[v]];
          for (let b = 0; b < 22; b++) {
            const other = deepest[odd[v] ^ (1 << b)];
            if (other > reach) reach = other;
          }
          most = Math.max(most, depth[v] + reach - 2 * depth[u]);    //@ look
        }
        for (let q = first; q < p; q++) {
          const v = at[q];
          deepest[odd[v]] = Math.max(deepest[odd[v]], depth[v]);     //@ put
        }
        best[u] = most;
      }
    }
    for (let q = place[head]; q < place[head] + size[head]; q++) {
      deepest[odd[at[q]]] = none;                        //@ clear
    }
  }
  return [...best];                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] longestWalks(int[] above, String letters) {
    int n = above.length, none = -1000000000;
    int[] size = new int[n], heavy = new int[n], place = new int[n], free = new int[n];
    int[] at = new int[n], depth = new int[n], odd = new int[n], best = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      size[i]++;
      if (i > 0) size[above[i]] += size[i];
      heavy[i] = -1;
    }
    free[0] = 1;
    for (int i = 1; i < n; i++) {
      int p = above[i];
      if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
      place[i] = free[p];
      free[p] += size[i];
      free[i] = place[i] + 1;
      at[place[i]] = i;
      depth[i] = depth[p] + 1;
      odd[i] = odd[p] ^ (1 << (letters.charAt(i) - 'a'));
    }

    int[] deepest = new int[1 << 22];
    Arrays.fill(deepest, none);                          //@ begin
    for (int head = n - 1; head >= 0; head--) {
      if (head > 0 && heavy[above[head]] == head) continue;
      Deque<Integer> chain = new ArrayDeque<>();
      for (int u = head; u >= 0; u = heavy[u]) chain.push(u);
      for (int u : chain) {
        if (heavy[u] >= 0) best[u] = best[heavy[u]];
        int p = place[u], end = p + size[u];
        while (p < end) {
          int w = at[p], first = p, most = Math.max(best[u], best[w]);
          p += w == u ? 1 : size[w];
          if (w == heavy[u]) continue;
          for (int q = first; q < p; q++) {
            int v = at[q], reach = deepest[odd[v]];
            for (int b = 0; b < 22; b++) {
              reach = Math.max(reach, deepest[odd[v] ^ (1 << b)]);
            }
            most = Math.max(most, depth[v] + reach - 2 * depth[u]);    //@ look
          }
          for (int q = first; q < p; q++) {
            int v = at[q];
            deepest[odd[v]] = Math.max(deepest[odd[v]], depth[v]);     //@ put
          }
          best[u] = most;
        }
      }
      for (int q = place[head]; q < place[head] + size[head]; q++) {
        deepest[odd[at[q]]] = none;                      //@ clear
      }
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

vector<int> longestWalks(const vector<int>& above, const string& letters) {
  int n = above.size(), none = -1000000000;
  vector<int> size(n, 1), heavy(n, -1), place(n), free(n, 1), at(n), depth(n), odd(n);
  for (int i = n - 1; i > 0; i--) size[above[i]] += size[i];
  for (int i = 1; i < n; i++) {
    int p = above[i];
    if (heavy[p] < 0 || size[i] > size[heavy[p]]) heavy[p] = i;
    place[i] = free[p];
    free[p] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
    depth[i] = depth[p] + 1;
    odd[i] = odd[p] ^ (1 << (letters[i] - 'a'));
  }

  vector<int> best(n), deepest(1 << 22, none);           //@ begin
  for (int head = n - 1; head >= 0; head--) {
    if (head > 0 && heavy[above[head]] == head) continue;
    vector<int> chain;
    for (int u = head; u >= 0; u = heavy[u]) chain.push_back(u);
    reverse(chain.begin(), chain.end());
    for (int u : chain) {
      if (heavy[u] >= 0) best[u] = best[heavy[u]];
      int p = place[u], end = p + size[u];
      while (p < end) {
        int w = at[p], first = p, most = max(best[u], best[w]);
        p += w == u ? 1 : size[w];
        if (w == heavy[u]) continue;
        for (int q = first; q < p; q++) {
          int v = at[q], reach = deepest[odd[v]];
          for (int b = 0; b < 22; b++) reach = max(reach, deepest[odd[v] ^ (1 << b)]);
          most = max(most, depth[v] + reach - 2 * depth[u]);         //@ look
        }
        for (int q = first; q < p; q++) {
          int v = at[q];
          deepest[odd[v]] = max(deepest[odd[v]], depth[v]);          //@ put
        }
        best[u] = most;
      }
    }
    for (int q = place[head]; q < place[head] + size[head]; q++) {
      deepest[odd[at[q]]] = none;                        //@ clear
    }
  }
  return best;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    ...[
      ['Takes only walks that go straight down', 'odd.size <= 1 && (top === a || top === b)'],
      ['Wants the cards in the order of the walk', "row === [...row].reverse().join('')"],
      ['Wants every letter in pairs', 'odd.size === 0'],
      ['Forgets walks that lie further in', 'odd.size <= 1', ''],
      ['Joins two ends of the same branch', 'odd.size <= 1', 'x'],
    ].map(([name, rule, after = 'up']) => ({
      name,
      js: `
function longestWalks(above, letters) {
  const n = above.length, best = Array(n).fill(0), depth = [0];
  for (let i = 1; i < n; i++) depth[i] = depth[above[i]] + 1;
  for (let a = 0; a < n; a++) {
    for (let b = a; b < n; b++) {
      let x = a, y = b, left = '', right = '';
      while (x !== y) {
        if (x > y) { left += letters[x]; x = above[x]; } else { right = letters[y] + right; y = above[y]; }
      }
      const row = left + right, top = x, odd = new Set();
      for (const c of row) if (!odd.delete(c)) odd.add(c);
      if (!(${rule})) continue;
      ${after === 'x' ? 'for (let u = top; u >= 0; u = above[u]) best[u] = Math.max(best[u], depth[a] + depth[b] - 2 * depth[u]);' : 'best[top] = Math.max(best[top], row.length);'}
    }
  }
${after === 'up' ? '  for (let i = n - 1; i > 0; i--) best[above[i]] = Math.max(best[above[i]], best[i]);\n' : ''}  return best;
}
`,
    })),
  ],
  mistakes: [
    { title: 'Putting a branch in before looking', text: 'If a platform of the branch is in the table already, the next one of the same branch finds it. Their walk does not go through `u` at all, and the part up to `u` would count twice. So first look up the whole branch, then put it in.', wrong: 'Joins two ends of the same branch', shows: { above: [-1, 0, 1, 1, 1, 1], letters: '-bbcab' } },
    { title: 'Testing the word as it comes', text: 'You may lay the cards in any order. So it is not about the order of the walk but only about how often each letter is there. This makes the question easier, not harder: one bit for each letter is enough.', wrong: 'Wants the cards in the order of the walk', shows: { above: [-1, 0, 1, 2, 3], letters: '-ebeb' } },
    { title: 'Looking for equal notes only', text: 'Equal notes mean that all letters come in pairs. But one single letter may be left over and lie in the middle. So also look up the 22 notes that differ in one bit.', wrong: 'Wants every letter in pairs', shows: { above: [-1, 0, 1, 1, 0, 3], letters: '-abaac' } },
    { title: 'Emptying the whole table', text: 'The table has more than four million places, and it is emptied once for each row of largest branches. There can be thousands of them. Whoever wipes it completely each time needs longer for that than for everything else. Take out only what was put in.' },
  ],
  questions: [
    { q: 'Why is every platform put in so rarely?', a: 'A platform is put in again only when its branch is not the largest one at `u`. Then another branch is at least as large, and the part behind `u` has more than twice as many platforms. From 1 to 40,000 you can double only 15 times.' },
    { q: 'Could each platform have a table of its own, and the smaller one is poured into the larger one?', a: 'Yes, that is the same idea with hash maps, and it needs no order of the rows. The number of steps is the same. But looking something up in a hash map takes several times as long as in a list, and here it is done millions of times.' },
    { q: 'What if all 26 letters can occur?', a: 'Then the list would have 67 million places, which is 256 MB. In that case use a hash map, or number only those letters that really occur.' },
    { q: 'Why is it enough to know the deepest platform for each note?', a: 'For a fixed platform `u` and one end, the walk gets longer the deeper the other end lies. All platforms with the same note fit equally well. So the deepest one is always at least as good as the others.' },
  ],
  related: ['ways-whose-xor-is-x', 'different-colours-below-every-node', 'smallest-missing-number-below-every-node', 'longest-way-in-a-tree-with-lengths'],
}
