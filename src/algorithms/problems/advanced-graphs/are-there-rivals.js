const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const L = (i) => `L${i}`
const H = (i) => `H${i}`
const TOP = ['1st', '2nd', '3rd', '4th', '5th', '6th']
const placesOf = (lists) => lists.map((row) => { const place = Array(row.length); row.forEach((x, i) => { place[x] = i }); return place })
/** Both lists of wishes. Tones are pairs [lake, hill], and each pair is coloured in both of them. The pen friends are always marked. */
function wishes(lake, hill, got) {
  const n = lake.length, a = placesOf(lake), b = placesOf(hill), top = upTo(n).map((i) => TOP[i])
  return (tone = {}) => {
    const all = { kept: got.map((h, l) => [l, h]), ...tone }, turn = (f) => Object.fromEntries(Object.entries(all).map(([k, pairs]) => [k, pairs.map(f)]))
    return {
      lake: { rows: lake.map((row) => row.map(H)), left: upTo(n).map(L), top, tone: turn(([l, h]) => [l, a[l][h]]) },
      hill: { rows: hill.map((row) => row.map(L)), left: upTo(n).map(H), top, tone: turn(([l, h]) => [h, b[h][l]]) },
    }
  }
}
const LAKE = { type: 'grid', look: 'table', label: 'lake: favourite first, violet: friend' }
const HILL = { type: 'grid', look: 'table', label: 'hill: favourite first, violet: friend' }

export default {
  rank: 17012,
  title: 'Who would rather write to each other',
  known: ['blocking pairs', 'checking a stable matching'],
  also: ['are there rivals', 'blocking pair', 'is this matching stable', 'stable marriage check'],
  level: 'easy',
  parts: { 'advanced-graphs': 'matching' },
  tags: ['matching', 'sorting'],
  topics: ['graphs', 'arrays'],
  about: 'The pen friends of two schools have been drawn. Find all pairs who would both rather write to each other than to the friend they got.',

  task: [
    'A school by the lake and a school on the hill have `n` children each, and every child gets one pen friend from the other school. Before that, all have written a list with the whole other school, favourite first: `lake[l]` is the list of child `l` by the lake, `hill[h]` that of child `h` on the hill. Then child `l` got the pen friend `got[l]` from the hill.',
    'A child by the lake and one on the hill are **rivals** of the plan if they are not pen friends and **both** like each other better than the friend they have. Sooner or later these two will write to each other, and two others get no more letters.',
    'Return all such pairs as `[l, h]`, sorted by `l`, and for the same `l` by `h`. If there are none, return an empty list.',
  ],
  call: {
    name: 'rivals',
    takes: {
      lake: { type: 'int[][]', label: 'Lists by the lake', min: 0, max: 399, least: 1, upTo: 400, most: 4 },
      hill: { type: 'int[][]', label: 'Lists on the hill', min: 0, max: 399, least: 1, upTo: 400, most: 4 },
      got: { type: 'int[]', label: 'Friend of each at the lake', min: 0, max: 399, least: 1, upTo: 400, most: 4 },
    },
    gives: 'int[][]',
    valid({ lake, hill, got }) {
      const n = lake.length, whole = (row) => row.length === n && new Set(row).size === n && row.every((x) => x < n)
      if (hill.length !== n || got.length !== n) return 'Both schools need the same number of children, and each child by the lake one friend.'
      if (!lake.every(whole) || !hill.every(whole)) return `Each list has to name all ${n} children of the other school once.`
      if (!whole(got)) return 'Each child on the hill is the friend of exactly one by the lake.'
    },
  },
  examples: [
    { in: { lake: [[2, 1, 0, 3], [0, 2, 1, 3], [2, 0, 3, 1], [3, 2, 1, 0]], hill: [[1, 0, 2, 3], [1, 2, 3, 0], [0, 2, 3, 1], [2, 0, 1, 3]], got: [3, 0, 1, 2] }, out: [[0, 2], [2, 2], [2, 3]], why: 'Lake 0 got its last choice, 3, and would rather have 2, 1 or 0. Of these only hill 2 prefers lake 0 to its own friend, lake 3. Lake 2 has two such pairs.' },
    { in: { lake: [[1, 0, 2], [1, 2, 0], [0, 1, 2]], hill: [[2, 0, 1], [0, 2, 1], [1, 0, 2]], got: [1, 2, 0] }, out: [], why: 'Lake 1 would rather have hill 1, but hill 1 already has its favourite. All the others have theirs as well, so nobody finds somebody to change with.' },
    { in: { lake: [[1, 0], [0, 1]], hill: [[1, 0], [0, 1]], got: [0, 1] }, out: [[0, 1], [1, 0]], why: 'Everybody has the wrong friend. If the two at the lake swap, all four are content.' },
  ],
  limits: [
    { is: '1 to 400 children in each school', so: 'That makes up to 160,000 pairs, and you can look at each of them. But a search through a list for every comparison costs up to 400 looks more.' },
    { is: 'Each list names the whole other school', so: 'Any two can be compared, and there are no ties.' },
  ],
  hints: [
    'For one pair there are two questions: would the one by the lake change, and would the one on the hill? What exactly do you compare in each?',
    '`lake[l]` tells you who stands at which place. What you need is the other direction: at which place somebody stands. What could you write down once, so that you never have to search?',
    'And `got` tells you whom a child by the lake writes to. For a child on the hill you need the other direction here as well.',
  ],
  asks: {
    views: { lake: LAKE, hill: HILL },
    *steps({ lake, hill, got }) {
      const draw = wishes(lake, hill, got)
      yield { say: 'Each row is the list of one child, favourite on the left. The pen friends are marked: L0 got H3, its last choice.', ...draw() }
      yield { say: 'L0 would rather have H2, and H2 would rather have L0 than its friend L3. Both want to, so they are rivals of the plan.', ...draw({ bad: [[0, 2]] }) }
      yield { say: 'L0 also likes H1 better than H3. But for H1 it is the last choice, and H1 stays with L2. Not a pair.', ...draw({ now: [[0, 1]] }) }
      yield { say: 'Looking at all pairs like that, three are found: L0 with H2, L2 with H2, and L2 with H3.', ...draw({ bad: [[0, 2], [2, 2], [2, 3]] }) }
    },
  },
  hidden: [
    { name: 'One child in each school', in: { lake: [[0]], hill: [[0]], got: [0] }, breaks: 'Listing the pen friends themselves, for example with “smaller or equal”. The two have each other, so they are no rivals.' },
    { name: 'Only the lake wants to change', in: { lake: [[2, 0, 1], [0, 1, 2], [1, 2, 0]], hill: [[0, 2, 1], [1, 0, 2], [2, 1, 0]], got: [0, 1, 2] }, breaks: 'Being content if one of the two wants to change. All by the lake would, but everybody on the hill has the favourite.', catches: ['Asks only the lake'] },
    { name: 'Only the hill wants to change', in: { lake: [[1, 2, 0], [2, 0, 1], [0, 1, 2]], hill: [[1, 0, 2], [2, 1, 0], [0, 2, 1]], got: [1, 2, 0] }, breaks: 'The same the other way round. Here only the hill is unhappy.', catches: ['Asks only the hill'] },
    { name: 'One who could choose among three', in: { lake: [[1, 3, 0, 2], [3, 1, 0, 2], [0, 1, 2, 3], [1, 0, 3, 2]], hill: [[0, 3, 1, 2], [0, 2, 3, 1], [3, 1, 0, 2], [0, 1, 2, 3]], got: [2, 3, 0, 1] }, breaks: 'Going on to the next child after the first hit. Lake 0 has three pairs.', catches: ['Stops at the first one for each child'] },
    { name: 'Everybody has the last choice', in: { lake: [[1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2], [0, 1, 2, 3]], hill: [[2, 1, 3, 0], [0, 3, 2, 1], [1, 0, 3, 2], [0, 2, 1, 3]], got: [0, 1, 2, 3] }, breaks: 'Anything that leaves out pairs. Except for the pen friends, every pair counts here, and there are twelve.', catches: ['Stops at the first one for each child', 'Sorts by the hill'] },
    { name: 'Friends with other numbers', in: { lake: [[2, 0, 1], [2, 1, 0], [0, 1, 2]], hill: [[0, 2, 1], [1, 0, 2], [2, 0, 1]], got: [2, 0, 1] }, breaks: 'Taking `got[h]` for the friend of a child on the hill. The list is about those by the lake.', catches: ['Reads friend in the wrong direction'] },
    { name: 'A list is not a table of places', in: { lake: [[2, 0, 1], [1, 2, 0], [0, 2, 1]], hill: [[1, 2, 0], [1, 0, 2], [1, 2, 0]], got: [1, 2, 0] }, breaks: 'Reading `lake[l][h]` as the place of `h`. It is the child who stands at place `h`.', catches: ['Takes the lists for tables of places'] },
    { name: 'Two for the same on the hill', in: { lake: [[0, 1, 2], [0, 2, 1], [2, 1, 0]], hill: [[1, 0, 2], [0, 1, 2], [2, 0, 1]], got: [1, 2, 0] }, breaks: 'Sorting by the hill. Both pairs have the same child there, so the order of the lake is the one that counts.' },
    { name: 'Random, size 60', size: 60, make: 'random', breaks: 'Sorting the pairs by the child on the hill, because that loop came first.', catches: ['Sorts by the hill', 'Reads friend in the wrong direction'] },
    { name: 'Largest size, by chance', size: 400, make: 'random', breaks: 'Asking only one of the two. About a quarter of all pairs are right, and half of them if only one is asked.', catches: ['Asks only the lake', 'Asks only the hill', 'Adds up the places of both'] },
    { name: 'Largest size, all alike', size: 400, make: (r, n) => { const a = r.shuffle(upTo(n)), b = r.shuffle(upTo(n)), got = Array(n); a.forEach((h, i) => { got[b[i]] = h }); return { lake: upTo(n).map(() => a), hill: upTo(n).map(() => b), got } }, want: () => [], breaks: 'Asking only one of the two. All have the same wishes, and the best got the best. So nobody can offer anybody something better.', catches: ['Asks only the lake', 'Asks only the hill'] },
    { name: 'Largest size, nobody is content', size: 400, make: (r, n) => grumpy(r, n), want: ({ got }) => upTo(got.length).flatMap((l) => upTo(got.length).filter((h) => h !== got[l]).map((h) => [l, h])), breaks: 'Looking up the place of the friend again and again. It is always the last in the list, so each search reads all of it.', catches: ['Stops at the first one for each child'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 4), row = () => r.shuffle(upTo(size))
    return { lake: r.list(size, row), hill: r.list(size, row), got: row() }
  },
  worst: (n) => { const turned = (i) => upTo(n).map((k) => (i + 1 + k) % n); return { lake: upTo(n).map(turned), hill: upTo(n).map(turned), got: upTo(n) } },

  approaches: [
    {
      id: 'search-the-lists',
      name: 'Ask everybody and search the lists',
      time: 'O(n³)', space: 'O(n)',
      cost: 'There are n · n pairs, and for many of them two children are looked for in a list of n. With 400 children that is up to 100 million looks, which just about works. With 5,000 it would take minutes.',
      idea: [
        'Go to each child by the lake and read its list from the top, until its own pen friend comes. Everybody before is somebody it would rather write to.',
        'Ask each of them on the hill: who comes first in your list, this child or your own friend? If it is this child, both want to change, and the pair is written down.',
        'The children were found in the order of the wishes, so sort those of each child by number.',
      ],
      right: 'Whoever stands before the pen friend is liked better, and nobody else is. So the first step finds exactly those for whom the child by the lake would change. The question on the hill then tests the other half of the rule. The pen friends themselves are never asked, because the reading stops there.',
      use: 'For small classes, or when the lists are so long that you do not want to keep a second copy of them.',
      views: { lake: LAKE, hill: HILL },
      *steps({ lake, hill, got }) {
        const draw = wishes(lake, hill, got), n = lake.length, writer = Array(n), pairs = []
        got.forEach((h, l) => { writer[h] = l })
        for (let l = 0; l < n; l++) {
          const better = lake[l].slice(0, lake[l].indexOf(got[l])), found = []
          yield { at: better.length ? ['ask', 'better'] : 'ask', say: better.length ? `L${l} has H${got[l]}. It would rather write to ${list(better.map(H))}.` : `L${l} has H${got[l]}, its favourite. It would not change.`, vars: { l }, ...draw({ now: better.map((h) => [l, h]), bad: [...pairs] }) }
          for (const h of better) {
            const both = hill[h].indexOf(l) < hill[h].indexOf(writer[h])
            if (both) found.push([l, h])
            yield { at: both ? ['search', 'pair'] : 'search', say: both ? `In the list of H${h}, L${l} comes before its friend L${writer[h]}. Both want to change: a pair.` : `In the list of H${h}, its friend L${writer[h]} comes before L${l}. So H${h} says no.`, vars: { l, h }, ...draw({ bad: [...pairs, ...found], now: both ? [] : [[l, h]] }) }
          }
          pairs.push(...found.sort((a, b) => a[1] - b[1]))
        }
        yield { at: 'end', say: pairs.length ? `Everybody by the lake was asked. Return the ${pairs.length === 1 ? 'pair' : `${pairs.length} pairs`}.` : 'Everybody by the lake was asked, and there is no such pair. The plan will last.', vars: {}, ...draw({ bad: pairs }) }
        return pairs
      },
      code: {
        python: `
def rivals(lake, hill, got):
    writer = [0] * len(got)
    for l, h in enumerate(got):
        writer[h] = l
    pairs = []
    for l in range(len(lake)):
        found = []
        for h in lake[l]:
            if h == got[l]:                 #@ ask
                break
            row = hill[h]                      #@ better
            if row.index(l) < row.index(writer[h]):   #@ search
                found.append([l, h])           #@ pair
        found.sort()
        pairs += found
    return pairs                               #@ end
`,
        js: `
function rivals(lake, hill, got) {
  const writer = Array(got.length).fill(0);
  got.forEach((h, l) => { writer[h] = l; });
  const pairs = [];
  for (let l = 0; l < lake.length; l++) {
    const found = [];
    for (const h of lake[l]) {
      if (h === got[l]) break;              //@ ask
      const row = hill[h];                     //@ better
      if (row.indexOf(l) < row.indexOf(writer[h])) {   //@ search
        found.push(h);                         //@ pair
      }
    }
    found.sort((a, b) => a - b);
    for (const h of found) pairs.push([l, h]);
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int place(int[] row, int x) {
    int i = 0;
    while (row[i] != x) i++;
    return i;
  }

  static int[][] rivals(int[][] lake, int[][] hill, int[] got) {
    int[] writer = new int[got.length];
    for (int l = 0; l < got.length; l++) writer[got[l]] = l;
    List<int[]> pairs = new ArrayList<>();
    for (int l = 0; l < lake.length; l++) {
      List<Integer> found = new ArrayList<>();
      for (int h : lake[l]) {
        if (h == got[l]) break;             //@ ask
        int[] row = hill[h];                   //@ better
        if (place(row, l) < place(row, writer[h])) {   //@ search
          found.add(h);                        //@ pair
        }
      }
      Collections.sort(found);
      for (int h : found) pairs.add(new int[] {l, h});
    }
    return pairs.toArray(new int[0][]);        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int place(const vector<int>& row, int x) {
  return find(row.begin(), row.end(), x) - row.begin();
}

vector<vector<int>> rivals(const vector<vector<int>>& lake, const vector<vector<int>>& hill,
                           const vector<int>& got) {
  int n = got.size();
  vector<int> writer(n);
  for (int l = 0; l < n; l++) writer[got[l]] = l;
  vector<vector<int>> pairs;
  for (int l = 0; l < n; l++) {
    vector<int> found;
    for (int h : lake[l]) {
      if (h == got[l]) break;             //@ ask
      const auto& row = hill[h];               //@ better
      if (place(row, l) < place(row, writer[h])) {   //@ search
        found.push_back(h);                    //@ pair
      }
    }
    sort(found.begin(), found.end());
    for (int h : found) pairs.push_back({l, h});
  }
  return pairs;                                //@ end
}
`,
      },
    },
    {
      id: 'tables-of-places',
      name: 'Turn the lists into tables of places',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Turning all lists round takes one look at each of the 2 · n² entries. Then each of the n² pairs needs at most two comparisons, and each is a look into a table. With 400 children that is well under a million looks.',
      idea: [
        'A list says who stands at place 0, 1, 2 and so on. Turn it round once: the table `atLake[l][h]` holds the place at which `h` stands in the list of `l`. The same for the hill. And from `got` comes `writer`, which tells each child on the hill who writes to it.',
        'Now “likes better” is one comparison of two numbers, and the smaller place wins. Go through all pairs in the order the answer wants. A pair counts if it is better than the pen friend in **both** tables.',
      ],
      right: 'The place in the table is the place in the list, so a smaller number means just that a child is liked better. Every pair is looked at once, and for it both halves of the rule are checked. For the pen friends both comparisons are between equal numbers, so they never count. And the loops already run in the order of the answer.',
      use: 'Whenever you have lists in an order and ask often who comes first. With this check you can test any plan: if the answer is empty, nobody will break it up, and it is called stable.',
      views: {
        atLake: { type: 'grid', look: 'table', label: 'atLake: place in list, violet: friend' },
        atHill: { type: 'grid', look: 'table', label: 'atHill: place in list, violet: friend' },
      },
      *steps({ lake, hill, got }) {
        const n = lake.length, atLake = placesOf(lake), atHill = placesOf(hill), writer = Array(n), pairs = []
        got.forEach((h, l) => { writer[h] = l })
        const draw = (tone = {}) => {
          const all = { kept: got.map((h, l) => [l, h]), ...tone }
          return {
            atLake: { rows: atLake, left: upTo(n).map(L), top: upTo(n).map(H), tone: all },
            atHill: { rows: atHill, left: upTo(n).map(H), top: upTo(n).map(L), tone: Object.fromEntries(Object.entries(all).map(([k, ps]) => [k, ps.map(([l, h]) => [h, l])])) },
          }
        }
        yield { at: 'turn', say: `Turn all lists round. The favourite of L0 is H${lake[0][0]}, so in row L0 the 0 stands below H${lake[0][0]}.`, vars: {}, ...draw({ now: [[0, lake[0][0]]] }) }
        for (let l = 0; l < n; l++) {
          const better = upTo(n).filter((h) => atLake[l][h] < atLake[l][got[l]]), found = better.filter((h) => atHill[h][l] < atHill[h][writer[h]])
          if (!better.length) { yield { at: 'compare', say: `L${l} has H${got[l]} at place 0. Nothing in its row is smaller, so it would not change.`, vars: { l }, ...draw({ bad: [...pairs] }) }; continue }
          yield { at: 'compare', say: `L${l} has H${got[l]} at place ${atLake[l][got[l]]}. Smaller in its row ${better.length > 1 ? 'are' : 'is'} ${list(better.map(H))}. Look for L${l} in the other table.`, vars: { l }, ...draw({ now: better.map((h) => [l, h]), bad: [...pairs] }) }
          for (const h of found) pairs.push([l, h])
          const first = found[0] ?? better[0]
          yield { at: found.length ? ['compare', 'pair'] : 'compare', say: found.length ? `In the column of L${l}, ${list(found.map((h) => `H${h} has ${atHill[h][l]}, less than the ${atHill[h][writer[h]]} of its friend`))}. ${found.length > 1 ? 'Write them down.' : 'Write it down.'}` : `But H${first} has ${atHill[first][l]} for L${l} and ${atHill[first][writer[first]]} for its own friend.${better.length > 1 ? ' The others say no as well.' : ' It says no.'}`, vars: { l }, ...draw({ bad: [...pairs], now: better.filter((h) => !found.includes(h)).map((h) => [l, h]) }) }
        }
        yield { at: 'end', say: pairs.length ? `All rows are done, and the ${pairs.length === 1 ? 'pair is' : `${pairs.length} pairs are`} in the right order already.` : 'All rows are done, and no pair was found. The plan will last.', vars: {}, ...draw({ bad: pairs }) }
        return pairs
      },
      code: {
        python: `
def rivals(lake, hill, got):
    n = len(got)

    def places(lists):
        table = [[0] * n for _ in range(n)]
        for child, row in enumerate(lists):
            for place, other in enumerate(row):
                table[child][other] = place    #@ turn
        return table

    at_lake, at_hill = places(lake), places(hill)
    writer = [0] * n
    for l, h in enumerate(got):
        writer[h] = l
    pairs = []
    for l in range(n):
        for h in range(n):
            if (at_lake[l][h] < at_lake[l][got[l]]   #@ compare
                    and at_hill[h][l] < at_hill[h][writer[h]]):   #@ compare
                pairs.append([l, h])           #@ pair
    return pairs                               #@ end
`,
        js: `
function rivals(lake, hill, got) {
  const n = got.length;
  const places = (lists) => lists.map((row) => {
    const table = Array(n).fill(0);
    row.forEach((other, place) => { table[other] = place; });   //@ turn
    return table;
  });

  const atLake = places(lake), atHill = places(hill), writer = Array(n).fill(0);
  got.forEach((h, l) => { writer[h] = l; });
  const pairs = [];
  for (let l = 0; l < n; l++) {
    for (let h = 0; h < n; h++) {
      const lakeWants = atLake[l][h] < atLake[l][got[l]];   //@ compare
      if (lakeWants && atHill[h][l] < atHill[h][writer[h]]) {   //@ compare
        pairs.push([l, h]);                    //@ pair
      }
    }
  }
  return pairs;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] places(int[][] lists) {
    int n = lists.length;
    int[][] table = new int[n][n];
    for (int child = 0; child < n; child++) {
      for (int place = 0; place < n; place++) {
        table[child][lists[child][place]] = place;   //@ turn
      }
    }
    return table;
  }

  static int[][] rivals(int[][] lake, int[][] hill, int[] got) {
    int n = got.length;
    int[][] atLake = places(lake), atHill = places(hill);
    int[] writer = new int[n];
    for (int l = 0; l < n; l++) writer[got[l]] = l;
    List<int[]> pairs = new ArrayList<>();
    for (int l = 0; l < n; l++) {
      for (int h = 0; h < n; h++) {
        boolean lakeWants = atLake[l][h] < atLake[l][got[l]];   //@ compare
        if (lakeWants && atHill[h][l] < atHill[h][writer[h]]) {   //@ compare
          pairs.add(new int[] {l, h});         //@ pair
        }
      }
    }
    return pairs.toArray(new int[0][]);        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> places(const vector<vector<int>>& lists) {
  int n = lists.size();
  vector<vector<int>> table(n, vector<int>(n));
  for (int child = 0; child < n; child++) {
    for (int place = 0; place < n; place++) {
      table[child][lists[child][place]] = place;   //@ turn
    }
  }
  return table;
}

vector<vector<int>> rivals(const vector<vector<int>>& lake, const vector<vector<int>>& hill,
                           const vector<int>& got) {
  int n = got.size();
  auto atLake = places(lake), atHill = places(hill);
  vector<int> writer(n);
  for (int l = 0; l < n; l++) writer[got[l]] = l;
  vector<vector<int>> pairs;
  for (int l = 0; l < n; l++) {
    for (int h = 0; h < n; h++) {
      bool lakeWants = atLake[l][h] < atLake[l][got[l]];   //@ compare
      if (lakeWants && atHill[h][l] < atHill[h][writer[h]]) {   //@ compare
        pairs.push_back({l, h});               //@ pair
      }
    }
  }
  return pairs;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Asks only the lake', js: pairsWith({ rule: 'a[l][h] < a[l][got[l]]' }) },
    { name: 'Asks only the hill', js: pairsWith({ rule: 'b[h][l] < b[h][writer[h]]' }) },
    { name: 'Adds up the places of both', js: pairsWith({ rule: 'a[l][h] + b[h][l] < a[l][got[l]] + b[h][writer[h]]' }) },
    { name: 'Takes the lists for tables of places', js: pairsWith({ places: 'lists' }) },
    { name: 'Reads friend in the wrong direction', js: pairsWith({ rule: 'a[l][h] < a[l][got[l]] && b[h][l] < b[h][got[h]]' }) },
    { name: 'Stops at the first one for each child', js: pairsWith({ then: 'pairs.push([l, h]); break;' }) },
    { name: 'Sorts by the hill', js: pairsWith({ end: 'return pairs.sort((x, y) => x[1] - y[1] || x[0] - y[0]);' }) },
  ],
  mistakes: [
    { title: 'One of the two is not enough', text: 'Most children would rather have somebody else. That does no harm as long as the other one does not want to. Both comparisons have to be true.', wrong: 'Asks only the lake', shows: { lake: [[1, 0], [1, 0]], hill: [[0, 1], [1, 0]], got: [0, 1] } },
    { title: 'Reading the list as a table', text: '`lake[l][h]` is not the place of `h`. It is the child at place `h`. The two look alike, both are numbers below n, and so nothing crashes. Turn the list round first.', wrong: 'Takes the lists for tables of places', shows: { lake: [[1, 2, 0], [0, 1, 2], [0, 1, 2]], hill: [[1, 0, 2], [0, 1, 2], [2, 1, 0]], got: [0, 1, 2] } },
    { title: 'The friend of a child on the hill', text: '`got` is asked with a number from the lake and answers with one from the hill. For the way back you need a second list. `got[h]` gives a number too, but that of somebody else.', wrong: 'Reads friend in the wrong direction', shows: { lake: [[0, 1, 2], [0, 1, 2], [1, 2, 0]], hill: [[1, 0, 2], [2, 0, 1], [0, 1, 2]], got: [1, 2, 0] } },
    { title: 'Adding up the places', text: 'One of them wins three places, the other one loses a place: together that is a gain, but the second one will not write. Nobody gives up something for the sum. Compare for each of the two alone.', wrong: 'Adds up the places of both', shows: { lake: [[1, 2, 0], [1, 0, 2], [2, 0, 1]], hill: [[0, 1, 2], [1, 0, 2], [2, 1, 0]], got: [0, 1, 2] } },
  ],
  questions: [
    { q: 'Is there always a plan without such pairs?', a: 'Yes, for two schools of the same size there always is. Let the children by the lake ask in the order of their wishes, and let those on the hill say yes only for now, until somebody better asks.' },
    { q: 'What happens if two rivals change?', a: 'Then their two old friends are left over and get each other. That can make new pairs who want to change. By swapping alone you can go round in circles for ever.' },
    { q: 'Do I need both tables?', a: 'One can be saved. Read the list of a child by the lake from the top and stop at its friend, then only the place on the hill has to be looked up. After that the pairs of each child have to be sorted.' },
    { q: 'What if somebody is missing in a list?', a: 'Then it means: better nobody than this one. Give those who are missing a place behind all others, and let a child without a friend prefer everybody in its list.' },
  ],
  related: ['stable-pairs', 'is-nobody-in-two-pairs', 'one-more-pair', 'most-pairs-between-two-sides'],
}

/** Everybody has the last choice, on both sides. */
function grumpy(r, n) {
  const got = r.shuffle(upTo(n)), writer = Array(n)
  got.forEach((h, l) => { writer[h] = l })
  const last = (x) => [...r.shuffle(upTo(n)).filter((y) => y !== x), x]
  return { lake: got.map(last), hill: writer.map(last), got }
}
// The quick way with one thing changed, for the answers that are wrong
function pairsWith({ places = 'lists.map((row) => { const table = Array(n).fill(0); row.forEach((other, place) => { table[other] = place; }); return table; })', rule = 'a[l][h] < a[l][got[l]] && b[h][l] < b[h][writer[h]]', then = 'pairs.push([l, h]);', end = 'return pairs;' }) {
  return `
function rivals(lake, hill, got) {
  const n = got.length, writer = Array(n).fill(0), pairs = [];
  const places = (lists) => ${places};
  const a = places(lake), b = places(hill);
  got.forEach((h, l) => { writer[h] = l; });
  for (let l = 0; l < n; l++) {
    for (let h = 0; h < n; h++) {
      if (${rule}) { ${then} }
    }
  }
  ${end}
}
`
}
