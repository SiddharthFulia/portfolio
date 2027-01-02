const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const posts = (xs) => (xs.length === 1 ? `post ${xs[0]}` : `posts ${sayAll(xs)}`)
const kidsOf = (up) => { const kids = up.map(() => []); up.forEach((p, v) => p >= 0 && kids[p].push(v)); return kids }
const wayOf = (up, v) => { const way = []; for (; v >= 0; v = up[v]) way.push(v); return way }
const missing = (values) => { const seen = new Set(values); let m = 0; while (seen.has(m)) m++; return m }
const hill = (up, painted, tone = {}, notes = {}) => { const used = new Set(Object.values(tone).flat()); return { cells: up.map((_, v) => String(v)), kids: kidsOf(up), root: 0, notes, tone: { ...tone, kept: [...painted].filter((v) => !used.has(v)) } } }
const HILL = { type: 'tree', label: 'posts, 0 is the summit, painted ones in colour' }

export default {
  rank: 23042,
  title: 'Paint the way to the top',
  also: ['blacken the path to the root', 'tree game with Grundy values', 'mergeable binary tries', 'small to large merging', 'mex with lazy XOR'],
  level: 'very hard',
  sections: ['tree-techniques', 'bits'],
  parts: { games: 'several-games-at-once' },
  tags: ['game theory', 'trie', 'tree', 'bit tricks'],
  topics: ['tries', 'trees'],
  about: 'Two members of a hiking club mark the paths up a mountain. Each picks a post and paints the whole way from there to the top. Which first picks win?',

  task: [
    'All paths on a mountain lead to the summit. At the forks stand signposts with the numbers from 0, and post 0 stands on the summit. From post `i` the next one on the way up is `up[i]`, which always has a smaller number. For the summit `up[0]` is -1. The posts in `painted` carry a red mark already.',
    'Two members of the hiking club refresh the marks and make a game of it. In turn each picks a post **without** a mark, and then paints a mark on this post and on every post on the way from there up to the summit. Posts that have a mark already stay as they are.',
    'Whoever finds no post without a mark loses. Both play perfectly. Return the numbers of all posts that the first one can pick in the first move so that he wins, in rising order.',
  ],
  call: {
    name: 'picks',
    takes: {
      up: { type: 'int[]', label: 'Next post on the way up', min: -1, max: 99999, least: 1, upTo: 100000, most: 7 },
      painted: { type: 'int[]', label: 'Posts with a mark', min: 0, max: 99999, least: 0, upTo: 100000, most: 7 },
    },
    gives: 'int[]',
    valid: ({ up, painted }) => (up[0] !== -1 || up.some((p, i) => i && (p < 0 || p >= i)) ? 'The first entry is -1, and each other one is a smaller post number, from 0 on.' : painted.some((v) => v >= up.length) ? 'Only posts that exist can be painted.' : new Set(painted).size < painted.length ? 'Each painted post stands in the list only once.' : undefined),
  },
  examples: [
    { in: { up: [-1, 0, 0, 0, 3, 3], painted: [2] }, out: [4, 5], why: 'Pick 4: then 4, 3 and 0 are painted, and only 1 and 5 are left without a mark. Two single posts mean two more moves, and the other one loses. With 5 it is the same.' },
    { in: { up: [-1, 0, 0, 1, 1, 3, 5], painted: [0, 3, 5] }, out: [4, 6], why: 'Without a mark are 1, 2, 4 and 6. Picking 4 or 6 paints 1 as well, and two single posts are left.' },
    { in: { up: [-1, 0, 0], painted: [] }, out: [0], why: 'Pick the summit itself. Then 1 and 2 are left, one for each. If you pick 1 or 2, the other one takes the last post.' },
    { in: { up: [-1, 0, 0], painted: [0] }, out: [], why: 'Two single posts are left. Whoever begins takes one of them and loses.' },
  ],
  limits: [
    { is: '1 to 100,000 posts', so: 'Every post can be the first pick. To walk the way up again for each of them takes billions of steps if the mountain is one long path.' },
    { is: 'Each post leads to one with a smaller number', so: 'Going through the numbers from behind, you meet everything below a post before the post itself. No function has to call itself.' },
  ],
  hints: [
    'After a pick the painted way cuts the mountain into branches beside it. Each of them is a game of its own. What do the worths of these branches say together about the position that is left?',
    'For a branch keep the worths of all positions that one move in it can leave. How do these numbers change for a pick in the branch of post c, when the post above c and the other branches beside c come along?',
    'All numbers of one branch are changed by the same XOR. So write this XOR only once, at the whole collection. Which question do you have to ask the collection, and how can it be answered although all its numbers are turned?',
  ],
  asks: {
    views: { hill: HILL },
    *steps({ up, painted }) {
      const show = (say, marks, tone = {}) => ({ say, hill: hill(up, marks, tone) })
      yield show('Six posts. Post 0 is the summit, and post 2 carries a mark already.', painted)
      yield show('The first one picks post 4. The way to the summit leads over 3 and 0.', painted, { now: [4, 3, 0] })
      yield show('Now 4, 3 and 0 are painted. Without a mark are only 1 and 5.', [0, 2, 3, 4], { pair: [1, 5] })
      yield show('They lie on different branches. The other one takes one of them, and the first one takes the last.', [0, 2, 3, 4], { pair: [1], now: [5] })
      yield show('If he picks 3 first instead, three single posts are left: 1, 4 and 5. Then the other one takes the last.', [0, 2, 3], { bad: [1, 4, 5] })
      yield show('Only with post 4 or 5 the first one wins. Return [4, 5].', painted, { good: [4, 5] })
    },
  },
  hidden: [
    { name: 'Only the summit', in: { up: [-1], painted: [] }, breaks: 'A mountain with a single post. Picking it wins at once.' },
    { name: 'One path', in: { up: [-1, 0, 1, 2, 3], painted: [] }, breaks: 'Picking in the middle. Only the lowest post leaves nothing for the other one.' },
    { name: 'Marks above posts without one', in: { up: [-1, 0, 1, 2, 0, 3, 2, 3], painted: [1, 3, 7] }, breaks: 'Ending a branch at a painted post. There are still posts without a mark below it.', catches: ['Ends a branch at a painted post', 'Lets painted posts be picked'] },
    { name: 'Branches of different size', in: { up: [-1, 0, 0, 1, 1, 2, 5], painted: [3] }, breaks: 'Looking only at what lies below the picked post. The other branch has to be balanced as well.', catches: ['Forgets the branches beside the way'] },
    { name: 'Two posts below a painted one', in: { up: [-1, 0, 1, 1, 0, 4, 5], painted: [1] }, breaks: 'Pouring numbers that were not turned. Posts 2 and 3 are equal, and each pick there leaves the other one.', catches: ['Forgets to turn the numbers'] },
    { name: 'Worth more than its branches', in: { up: [-1, 0, 0, 2, 1, 2, 5, 5], painted: [] }, breaks: 'Using the rule for sawing trees, where each step up adds 1. Here a pick changes the whole way.', catches: ['Adds 1 for each post'] },
    { name: 'Everything is painted', size: 100000, make: (r, n) => ({ up: upTo(n).map((i) => (i ? r.int(0, i - 1) : -1)), painted: upTo(n) }), breaks: 'Picking a post that has a mark. There is no move, so the list is empty.' },
    { name: 'Many short branches', size: 100000, make: 'random', breaks: 'Keeping all positions. Every mix of painted branches can turn up.', catches: ['try-all-positions', 'Forgets the branches beside the way', 'Forgets to turn the numbers'] },
    { name: 'One path with 100,000 posts', size: 100000, make: 'worst', breaks: 'Going over all lower posts again at each post. Here that makes five billion steps.', catches: ['try-all-positions', 'collect-all-moves-of-a-branch'] },
    { name: 'A path with a side post at each fork', size: 100000, make: (r, n) => ({ up: upTo(n).map((i) => (i ? (i % 2 ? i - 1 : i - 2) : -1)), painted: upTo(n).filter((i) => i % 6 === 3) }), breaks: 'Turning all numbers one by one at each fork. The long collection is turned 50,000 times here.', catches: ['try-all-positions', 'collect-all-moves-of-a-branch: python, js'], near: ['collect-all-moves-of-a-branch: java, cpp'] },
    { name: 'Each post with two below it', size: 100000, make: (r, n) => ({ up: upTo(n).map((i) => (i ? (i - 1) >> 1 : -1)), painted: upTo(n).filter(() => !r.int(0, 9)) }), breaks: 'Counting on one large and many small branches. At each fork two collections of about the same size meet here.', catches: ['try-all-positions', 'Adds 1 for each post'] },
  ],
  random: (r, n) => {
    const many = n || r.int(1, 6)
    return { up: upTo(many).map((i) => (i ? r.int(0, i - 1) : -1)), painted: upTo(many).filter(() => !r.int(0, 3)) }
  },
  worst: (n) => ({ up: upTo(n).map((i) => i - 1), painted: [] }),

  approaches: [
    {
      id: 'try-all-positions',
      name: 'Try all positions',
      time: 'O(2ⁿ · n²)', space: 'O(2ⁿ · n)', growth: false,
      cost: 'n is the number of posts. Nearly every choice of painted branches can come up, and for each position every pick is tried and painted.',
      idea: [
        'A position is the set of painted posts. Whoever is to move wins if there is a pick after which the other one is in a lost position. If no post is left, the position is lost.',
        'Write this as a function that calls itself, and remember the result for each set. The same set comes up in many orders of picking.',
        'At the beginning try each post without a mark and keep those after which the other one is lost.',
      ],
      right: 'With each move at least the picked post gets a mark, and no mark ever goes away. So every game ends, and the function follows all of them to the end.',
      use: 'For up to some fifteen posts, and to check the worths of the other ways.',
      views: { hill: HILL },
      *steps({ up, painted }) {
        const known = new Map(), n = up.length
        const paint = (state, v) => [...new Set([...state, ...wayOf(up, v)])].sort((a, b) => a - b)
        function* wins(state) {
          const key = state.join()
          if (known.has(key)) return known.get(key)
          let pick = -1
          for (let v = 0; v < n && pick < 0; v++) if (!state.includes(v) && !(yield* wins(paint(state, v)))) pick = v
          known.set(key, pick >= 0)
          const free = upTo(n).filter((v) => !state.includes(v))
          yield { at: 'state', say: pick >= 0 ? `Without a mark: ${sayAll(free)}. Picking ${pick} leaves a lost position, so this one is won.` : free.length ? `Without a mark: ${sayAll(free)}. Each pick leaves a won position, so this one is lost.` : 'All posts are painted. Whoever is to move has lost.', vars: {}, hill: hill(up, state, pick >= 0 ? { good: [pick] } : {}) }
          return pick >= 0
        }
        const out = [], start = [...painted].sort((a, b) => a - b)
        for (let v = 0; v < n; v++) if (!start.includes(v) && !(yield* wins(paint(start, v)))) out.push(v)
        yield { at: 'end', say: out.length ? `From the beginning ${posts(out)} ${out.length === 1 ? 'leaves' : 'leave'} a lost position. Return [${out.join(', ')}].` : 'From the beginning no pick leaves a lost position. Return an empty list.', vars: {}, hill: hill(up, painted, { good: out }) }
        return out
      },
      code: {
        python: `
def picks(up, painted):
    known = {}

    def paint(state, post):
        marks = set(state)
        while post >= 0:
            marks.add(post)
            post = up[post]
        return frozenset(marks)

    def wins(state):
        if state not in known:
            known[state] = any(post not in state and not wins(paint(state, post))
                               for post in range(len(up)))   #@ state
        return known[state]

    start = frozenset(painted)
    return [post for post in range(len(up))
            if post not in start and not wins(paint(start, post))]   #@ end
`,
        js: `
function picks(up, painted) {
  const known = new Map(), n = up.length;
  // A position is a text with # for each painted post
  function paint(state, post) {
    const marks = state.split('');
    for (let v = post; v >= 0; v = up[v]) marks[v] = '#';
    return marks.join('');
  }
  function wins(state) {
    if (known.has(state)) return known.get(state);
    let good = false;
    for (let post = 0; post < n && !good; post++) {
      good = state[post] !== '#' && !wins(paint(state, post));
    }
    known.set(state, good);                          //@ state
    return good;
  }
  const marks = new Array(n).fill('.'), out = [];
  for (const post of painted) marks[post] = '#';
  const start = marks.join('');
  for (let post = 0; post < n; post++) {
    if (start[post] !== '#' && !wins(paint(start, post))) out.push(post);
  }
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

class Solution {
  static int[] up;
  static final Map<String, Boolean> known = new HashMap<>();

  // A position is a text with # for each painted post
  static String paint(String state, int post) {
    char[] marks = state.toCharArray();
    for (int v = post; v >= 0; v = up[v]) marks[v] = '#';
    return new String(marks);
  }

  static boolean wins(String state) {
    Boolean mark = known.get(state);
    if (mark != null) return mark;
    boolean good = false;
    for (int post = 0; post < up.length && !good; post++) {
      good = state.charAt(post) != '#' && !wins(paint(state, post));
    }
    known.put(state, good);                          //@ state
    return good;
  }

  static int[] picks(int[] given, int[] painted) {
    up = given;
    known.clear();
    char[] marks = new char[up.length];
    Arrays.fill(marks, '.');
    for (int post : painted) marks[post] = '#';
    String start = new String(marks);
    List<Integer> out = new ArrayList<>();
    for (int post = 0; post < up.length; post++) {
      if (marks[post] != '#' && !wins(paint(start, post))) out.add(post);
    }
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

struct Mountain {
  const vector<int>& up;
  unordered_map<string, bool> known;

  // A position is a text with # for each painted post
  string paint(string state, int post) const {
    for (int v = post; v >= 0; v = up[v]) state[v] = '#';
    return state;
  }

  bool wins(const string& state) {
    const auto mark = known.find(state);
    if (mark != known.end()) return mark->second;
    bool good = false;
    for (size_t post = 0; post < up.size() && !good; post++) {
      good = state[post] != '#' && !wins(paint(state, (int)post));
    }
    return known[state] = good;                      //@ state
  }
};

vector<int> picks(const vector<int>& up, const vector<int>& painted) {
  Mountain mountain{up, {}};
  string start(up.size(), '.');
  for (int post : painted) start[post] = '#';
  vector<int> out;
  for (int post = 0; post < (int)up.size(); post++) {
    if (start[post] == '#') continue;
    if (!mountain.wins(mountain.paint(start, post))) out.push_back(post);
  }
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'collect-all-moves-of-a-branch',
      name: 'Collect what each pick in a branch leaves',
      time: 'O(n · h)', space: 'O(n)', growth: false,
      cost: 'n is the number of posts, h the length of the longest way up. Each post is carried along once for every post above it, so one long path makes it slow.',
      idea: [
        'Let the **branch** of post v be v with everything below it, and let its worth be the smallest number that none of its moves leaves. Branches beside each other are games of their own, so together they are worth the XOR of their worths.',
        'Go from the lowest posts up. If v itself is picked, all branches directly below it are left: together `rest`, the XOR of their worths. If a post u in the branch of c below v is picked, v is painted too. What u left inside of c stays, and all branches beside c come along: that is `rest ^ worth[c]`.',
        'So take the list of each branch below v, join this number to all entries, and put the lists together. Add `rest` if v has no mark. The smallest number that is missing in the list is the worth of v. At the summit every pick with a 0 wins.',
      ],
      right: 'The painted way separates the branches beside it: no later move in one of them changes another one. So the theory of sums of games holds, and a position is lost for the one to move exactly if the XOR of all worths is 0. A painted post above an unpainted one fits in, since it is only left out as a pick.',
      use: 'For mountains without long ways, such as chance ones, where a way has only some dozens of posts.',
      views: { hill: HILL, moves: { type: 'grid', label: 'picks in this branch, and what they leave' } },
      *steps({ up, painted }) {
        const n = up.length, kids = kidsOf(up), marks = new Set(painted), worth = Array(n).fill(0), moves = upTo(n).map(() => []), notes = {}
        const show = (v, tone, list) => ({ hill: hill(up, painted, tone, { ...notes }), moves: { rows: [list.map(([u]) => u), list.map(([, x]) => x)], left: ['pick', 'leaves'], tone: { good: list.flatMap(([, x], i) => (x === 0 && v === 0 ? [[1, i]] : [])) } } })
        for (let v = n - 1; v >= 0; v--) {
          const rest = kids[v].reduce((x, c) => x ^ worth[c], 0), at = []
          if (kids[v].length) at.push('rest')
          if (!marks.has(v)) { moves[v].push([v, rest]); at.push('own') }
          for (const c of kids[v]) { moves[v].push(...moves[c].map(([u, x]) => [u, x ^ rest ^ worth[c]])); at.push('join') }
          worth[v] = missing(moves[v].map(([, x]) => x)); notes[v] = `worth ${worth[v]}`
          yield { at: [...new Set([...at, 'worth'])], say: `Post ${v}: ${kids[v].length ? `the branches below are together worth ${rest}` : 'nothing is below it'}${marks.has(v) ? ', and it is painted' : ''}. ${moves[v].length ? `The picks leave ${sayAll([...new Set(moves[v].map(([, x]) => x))].sort((a, b) => a - b))}, so its worth is ${worth[v]}.` : 'There is no pick, so its worth is 0.'}`, vars: { v, rest }, ...show(v, { now: [v], pair: kids[v] }, moves[v].length ? moves[v] : [['', '']]) }
        }
        const out = moves[0].filter(([, x]) => x === 0).map(([u]) => u).sort((a, b) => a - b)
        yield { at: 'end', say: out.length ? `At the summit ${posts(out)} ${out.length === 1 ? 'leaves' : 'leave'} 0. Return [${out.join(', ')}].` : 'At the summit no pick leaves 0. Return an empty list.', vars: {}, ...show(0, { good: out }, moves[0].length ? moves[0] : [['', '']]) }
        return out
      },
      code: {
        python: `
def picks(up, painted):
    n, marks = len(up), set(painted)
    below, worth = [[] for _ in up], [0] * n
    moves = [[] for _ in up]             # pairs: the pick, and what it leaves
    for v in range(1, n):
        below[up[v]].append(v)
    for v in range(n - 1, -1, -1):
        rest = 0
        for c in below[v]:
            rest ^= worth[c]                         #@ rest
        if v not in marks:
            moves[v].append((v, rest))               #@ own
        for c in below[v]:
            turn = rest ^ worth[c]
            moves[v] += [(u, x ^ turn) for u, x in moves[c]]   #@ join
            moves[c] = []
        seen = {x for u, x in moves[v]}
        while worth[v] in seen:                      #@ worth
            worth[v] += 1
    return sorted(u for u, x in moves[0] if x == 0)  #@ end
`,
        js: `
function picks(up, painted) {
  const n = up.length, marks = new Set(painted), worth = new Int32Array(n);
  const below = up.map(() => []), moves = up.map(() => []);   // [pick, what it leaves]
  for (let v = 1; v < n; v++) below[up[v]].push(v);
  for (let v = n - 1; v >= 0; v--) {
    let rest = 0;
    for (const c of below[v]) rest ^= worth[c];      //@ rest
    if (!marks.has(v)) moves[v].push([v, rest]);     //@ own
    for (const c of below[v]) {
      const turn = rest ^ worth[c];
      for (const [u, x] of moves[c]) moves[v].push([u, x ^ turn]);   //@ join
      moves[c] = [];
    }
    const seen = new Uint8Array(moves[v].length + 1);
    for (const [, x] of moves[v]) if (x < seen.length) seen[x] = 1;
    while (seen[worth[v]]) worth[v]++;               //@ worth
  }
  const out = moves[0].filter(([, x]) => x === 0).map(([u]) => u);
  return out.sort((a, b) => a - b);                  //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.List;

class Solution {
  static int[] picks(int[] up, int[] painted) {
    int n = up.length;
    int[] worth = new int[n];
    boolean[] marks = new boolean[n];
    for (int post : painted) marks[post] = true;
    List<List<Integer>> below = new ArrayList<>();
    List<List<int[]>> moves = new ArrayList<>();   // the pick, and what it leaves
    for (int v = 0; v < n; v++) {
      below.add(new ArrayList<>());
      moves.add(new ArrayList<>());
      if (v > 0) below.get(up[v]).add(v);
    }
    for (int v = n - 1; v >= 0; v--) {
      int rest = 0;
      for (int c : below.get(v)) rest ^= worth[c];   //@ rest
      List<int[]> mine = moves.get(v);
      if (!marks[v]) mine.add(new int[] {v, rest});  //@ own
      for (int c : below.get(v)) {
        int turn = rest ^ worth[c];
        for (int[] move : moves.get(c)) mine.add(new int[] {move[0], move[1] ^ turn});   //@ join
        moves.set(c, null);
      }
      boolean[] seen = new boolean[mine.size() + 1];
      for (int[] move : mine) if (move[1] < seen.length) seen[move[1]] = true;
      while (seen[worth[v]]) worth[v]++;             //@ worth
    }
    return moves.get(0).stream().filter(move -> move[1] == 0)
        .mapToInt(move -> move[0]).sorted().toArray();   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<int> picks(const vector<int>& up, const vector<int>& painted) {
  const int n = (int)up.size();
  vector<int> worth(n, 0), out;
  vector<bool> marks(n, false);
  for (int post : painted) marks[post] = true;
  vector<vector<int>> below(n);
  vector<vector<pair<int, int>>> moves(n);   // the pick, and what it leaves
  for (int v = 1; v < n; v++) below[up[v]].push_back(v);
  for (int v = n - 1; v >= 0; v--) {
    int rest = 0;
    for (int c : below[v]) rest ^= worth[c];         //@ rest
    if (!marks[v]) moves[v].push_back({v, rest});    //@ own
    for (int c : below[v]) {
      const int turn = rest ^ worth[c];
      for (const auto& [u, x] : moves[c]) moves[v].push_back({u, x ^ turn});   //@ join
      vector<pair<int, int>>().swap(moves[c]);
    }
    vector<char> seen(moves[v].size() + 1, 0);
    for (const auto& move : moves[v]) {
      if (move.second < (int)seen.size()) seen[move.second] = 1;
    }
    while (seen[worth[v]]) worth[v]++;               //@ worth
  }
  for (const auto& [u, x] : moves[0]) if (x == 0) out.push_back(u);
  sort(out.begin(), out.end());
  return out;                                        //@ end
}
`,
      },
    },
    {
      id: 'collections-with-a-turn',
      name: 'Collections with a turn and full blocks',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n is the number of posts. A number changes its collection only if the new one is at least as large, so at most log n times. Each worth is found in 17 steps, one for each bit.',
      idea: [
        'All numbers of a collection are joined with the same XOR, collections are put together, and the smallest missing number is asked for. For the first of these write a single number `turn` at the collection: the real numbers are the stored ones XOR `turn`.',
        'To put two together, pour the **smaller** one into the larger one.',
        'For the gap think of all numbers as the leaves of a tree of bits. A block, such as 4 to 7, is **full** if all its numbers are there. After adding a number go up as long as the other half is full too. Then go down from the top: take the half with the smaller real numbers unless it is full. A 1 in `turn` makes the two halves change places.',
        'At the end go down from the summit once: `left[v]` is what stays beside the way to v. The pick v wins if `left[v]` and the branches below v are equal.',
      ],
      right: [
        'The XOR with one number exchanges the halves of blocks but tears no block apart. So whether a block is full does not depend on `turn`, and the marks stay right when it changes.',
        'On the way down the chosen half is never full: either the first half is not full, or the first one is full and then the second one is not, for else the whole block would have been full. So it ends at a number that is missing, and everything smaller lies in full blocks that were passed.',
      ],
      use: 'For trees of any shape. A collection with a turn also helps with the largest XOR on the ways of a tree.',
      views: { hill: HILL, blocks: { type: 'tree', label: 'blocks of numbers 0 to 7, full ones in colour' } },
      *steps({ up, painted }) {
        const n = up.length, kids = kidsOf(up), marks = new Set(painted), worth = Array(n).fill(0), rest = Array(n).fill(0), bags = [], notes = {}
        const blocks = (bag, now = []) => { const full = new Set(bag.stored.map((x) => x | 8)); for (let i = 7; i > 0; i--) if (full.has(2 * i) && full.has(2 * i + 1)) full.add(i); return { cells: upTo(15).map((i) => (i < 7 ? '' : String((i - 7) ^ (bag.turn & 7)))), tone: { good: [...full].map((i) => i - 1).filter((i) => !now.includes(i)), now } } }
        for (let v = n - 1; v >= 0; v--) {
          const at = []
          for (const c of kids[v]) { rest[v] ^= worth[c]; at.push('rest') }
          let bag = { turn: 0, stored: [] }, poured = 0
          const put = (x) => { if (!bag.stored.includes(x ^ bag.turn)) bag.stored.push(x ^ bag.turn) }
          for (const c of kids[v]) { let other = bags[c]; other.turn ^= rest[v] ^ worth[c]; if (other.stored.length > bag.stored.length) [bag, other] = [other, bag]; other.stored.forEach((x) => put(x ^ other.turn)); poured += other.stored.length; at.push('turn', 'pour') }
          if (!marks.has(v)) { put(rest[v]); at.push('own') }
          bags[v] = bag; worth[v] = missing(bag.stored.map((x) => x ^ bag.turn)); notes[v] = `worth ${worth[v]}`
          const real = bag.stored.map((x) => x ^ bag.turn).sort((a, b) => a - b)
          yield { at: [...new Set([...at, 'worth'])], say: `Post ${v}: ${kids[v].length ? `below it ${rest[v]}, ${poured === 0 ? 'nothing to pour' : poured === 1 ? '1 number is poured' : `${poured} numbers are poured`}` : 'nothing is below it'}. ${real.length ? `In the collection: ${sayAll(real)}, turn ${bag.turn}. The first gap is ${worth[v]}.` : 'The collection is empty, so its worth is 0.'}`, vars: { v }, hill: hill(up, painted, { now: [v], pair: kids[v] }, { ...notes }), blocks: blocks(bag, [7 + ((worth[v] ^ bag.turn) & 7)]) }
        }
        const left = Array(n).fill(0)
        for (let v = 1; v < n; v++) left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v]
        const out = upTo(n).filter((v) => !marks.has(v) && left[v] === rest[v])
        if (n > 1) yield { at: 'left', say: `Now go down once. Each post shows what stays beside its way, and after the stroke what is below it.`, vars: {}, hill: hill(up, painted, {}, Object.fromEntries(left.map((x, v) => [v, `${x} / ${rest[v]}`]))), blocks: blocks(bags[0]) }
        yield { at: 'end', say: out.length ? `For ${posts(out)} what stays beside the way equals what is below. Return [${out.join(', ')}].` : 'For no post without a mark both are equal. Return an empty list.', vars: {}, hill: hill(up, painted, { good: out }, Object.fromEntries(left.map((x, v) => [v, `${x} / ${rest[v]}`]))), blocks: blocks(bags[0]) }
        return out
      },
      code: {
        python: `
BITS = 17


def put(bag, x):
    turn, stored, full = bag
    block = (x ^ turn) | 1 << BITS
    if block not in full:
        stored.append(x ^ turn)
        full.add(block)
        while block ^ 1 in full:                     # the other half is full too
            block >>= 1
            full.add(block)


def picks(up, painted):
    n, marks = len(up), set(painted)
    below, bags = [[] for _ in up], [None] * n
    worth, rest, left = [0] * n, [0] * n, [0] * n
    for v in range(1, n):
        below[up[v]].append(v)
    for v in range(n - 1, -1, -1):
        for c in below[v]:
            rest[v] ^= worth[c]                      #@ rest
        bag = [0, [], set()]
        for c in below[v]:
            other, bags[c] = bags[c], None
            other[0] ^= rest[v] ^ worth[c]           #@ turn
            if len(other[1]) > len(bag[1]):
                bag, other = other, bag
            for x in other[1]:                       #@ pour
                put(bag, x ^ other[0])
        if v not in marks:
            put(bag, rest[v])                        #@ own
        block, turn, full = 1, bag[0], bag[2]
        for bit in range(BITS - 1, -1, -1):
            block = 2 * block + (turn >> bit & 1)
            if block in full:
                block ^= 1
                worth[v] += 1 << bit
        bags[v] = bag                                #@ worth
    for v in range(1, n):
        left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v]   #@ left
    return [v for v in range(n) if v not in marks and left[v] == rest[v]]   #@ end
`,
        js: `
const BITS = 17;

function put(bag, x) {
  let block = (x ^ bag.turn) | (1 << BITS);
  if (bag.full.has(block)) return;
  bag.stored.push(x ^ bag.turn);
  bag.full.add(block);
  while (bag.full.has(block ^ 1)) {   // the other half is full too
    block >>= 1;
    bag.full.add(block);
  }
}

function picks(up, painted) {
  const n = up.length, marks = new Set(painted), below = up.map(() => []), bags = [];
  const worth = new Int32Array(n), rest = new Int32Array(n), left = new Int32Array(n);
  for (let v = 1; v < n; v++) below[up[v]].push(v);
  for (let v = n - 1; v >= 0; v--) {
    for (const c of below[v]) rest[v] ^= worth[c];   //@ rest
    let bag = { turn: 0, stored: [], full: new Set() };
    for (const c of below[v]) {
      let other = bags[c];
      bags[c] = null;
      other.turn ^= rest[v] ^ worth[c];              //@ turn
      if (other.stored.length > bag.stored.length) [bag, other] = [other, bag];
      for (const x of other.stored) put(bag, x ^ other.turn);   //@ pour
    }
    if (!marks.has(v)) put(bag, rest[v]);            //@ own
    let block = 1;
    for (let bit = BITS - 1; bit >= 0; bit--) {
      block = 2 * block + ((bag.turn >> bit) & 1);
      if (!bag.full.has(block)) continue;
      block ^= 1;
      worth[v] += 1 << bit;
    }
    bags[v] = bag;                                   //@ worth
  }
  for (let v = 1; v < n; v++) left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v];   //@ left
  const out = [];
  for (let v = 0; v < n; v++) if (!marks.has(v) && left[v] === rest[v]) out.push(v);
  return out;                                        //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

class Solution {
  static final int BITS = 17;

  static class Bag {
    int turn = 0;
    List<Integer> stored = new ArrayList<>();
    Set<Integer> full = new HashSet<>();

    void put(int x) {
      int block = (x ^ turn) | 1 << BITS;
      if (!full.add(block)) return;
      stored.add(x ^ turn);
      while (full.contains(block ^ 1)) {   // the other half is full too
        block >>= 1;
        full.add(block);
      }
    }
  }

  static int[] picks(int[] up, int[] painted) {
    int n = up.length;
    boolean[] marks = new boolean[n];
    for (int post : painted) marks[post] = true;
    List<List<Integer>> below = new ArrayList<>();
    for (int v = 0; v < n; v++) below.add(new ArrayList<>());
    for (int v = 1; v < n; v++) below.get(up[v]).add(v);
    Bag[] bags = new Bag[n];
    int[] worth = new int[n], rest = new int[n], left = new int[n];
    for (int v = n - 1; v >= 0; v--) {
      for (int c : below.get(v)) rest[v] ^= worth[c];   //@ rest
      Bag bag = new Bag();
      for (int c : below.get(v)) {
        Bag other = bags[c];
        bags[c] = null;
        other.turn ^= rest[v] ^ worth[c];            //@ turn
        if (other.stored.size() > bag.stored.size()) {
          Bag swap = bag;
          bag = other;
          other = swap;
        }
        for (int x : other.stored) bag.put(x ^ other.turn);   //@ pour
      }
      if (!marks[v]) bag.put(rest[v]);               //@ own
      for (int bit = BITS - 1, block = 1; bit >= 0; bit--) {
        block = 2 * block + (bag.turn >> bit & 1);
        if (!bag.full.contains(block)) continue;
        block ^= 1;
        worth[v] += 1 << bit;
      }
      bags[v] = bag;                                 //@ worth
    }
    for (int v = 1; v < n; v++) left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v];   //@ left
    List<Integer> out = new ArrayList<>();
    for (int v = 0; v < n; v++) if (!marks[v] && left[v] == rest[v]) out.add(v);
    return out.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <utility>
#include <vector>
using namespace std;

const int BITS = 17;

struct Bag {
  int turn = 0;
  vector<int> stored;
  unordered_set<int> full;

  void put(int x) {
    int block = (x ^ turn) | 1 << BITS;
    if (!full.insert(block).second) return;
    stored.push_back(x ^ turn);
    while (full.count(block ^ 1)) {   // the other half is full too
      block >>= 1;
      full.insert(block);
    }
  }
};

vector<int> picks(const vector<int>& up, const vector<int>& painted) {
  const int n = (int)up.size();
  vector<bool> marks(n, false);
  for (int post : painted) marks[post] = true;
  vector<vector<int>> below(n);
  for (int v = 1; v < n; v++) below[up[v]].push_back(v);
  vector<Bag> bags(n);
  vector<int> worth(n, 0), rest(n, 0), left(n, 0), out;
  for (int v = n - 1; v >= 0; v--) {
    for (int c : below[v]) rest[v] ^= worth[c];      //@ rest
    Bag bag;
    for (int c : below[v]) {
      Bag other = move(bags[c]);
      other.turn ^= rest[v] ^ worth[c];              //@ turn
      if (other.stored.size() > bag.stored.size()) swap(bag, other);
      for (int x : other.stored) bag.put(x ^ other.turn);   //@ pour
    }
    if (!marks[v]) bag.put(rest[v]);                 //@ own
    for (int bit = BITS - 1, block = 1; bit >= 0; bit--) {
      block = 2 * block + (bag.turn >> bit & 1);
      if (!bag.full.count(block)) continue;
      block ^= 1;
      worth[v] += 1 << bit;
    }
    bags[v] = move(bag);                             //@ worth
  }
  for (int v = 1; v < n; v++) left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v];   //@ left
  for (int v = 0; v < n; v++) if (!marks[v] && left[v] == rest[v]) out.push_back(v);
  return out;                                        //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Forgets the branches beside the way', { last: 'rest[v] === 0' }],
    ['Lets painted posts be picked', { own: 'true' }],
    ['Ends a branch at a painted post', { end: 'if (marks.has(v)) { bags[v] = { turn: 0, stored: [], full: new Set() }; continue; }' }],
    ['Adds 1 for each post', { end: 'if (!marks.has(v)) worth[v] = rest[v] + 1; else worth[v] = rest[v]; bags[v] = bag; continue;' }],
    ['Forgets to turn the numbers', { turn: 'other.turn ^= 0;' }],
  ].map(([name, { last = 'left[v] === rest[v]', own = '!marks.has(v)', end = '', turn = 'other.turn ^= rest[v] ^ worth[c];' }]) => ({
    name,
    js: `
function put(bag, x) {
  let block = (x ^ bag.turn) | (1 << 18);
  if (bag.full.has(block)) return;
  bag.stored.push(x ^ bag.turn);
  bag.full.add(block);
  while (bag.full.has(block ^ 1)) { block >>= 1; bag.full.add(block); }
}

function picks(up, painted) {
  const n = up.length, marks = new Set(painted), below = up.map(() => []), bags = [];
  const worth = new Int32Array(n), rest = new Int32Array(n), left = new Int32Array(n), out = [];
  for (let v = 1; v < n; v++) below[up[v]].push(v);
  for (let v = n - 1; v >= 0; v--) {
    for (const c of below[v]) rest[v] ^= worth[c];
    let bag = { turn: 0, stored: [], full: new Set() };
    for (const c of below[v]) {
      let other = bags[c];
      bags[c] = null;
      ${turn}
      if (other.stored.length > bag.stored.length) [bag, other] = [other, bag];
      for (const x of other.stored) put(bag, x ^ other.turn);
    }
    if (${own}) put(bag, rest[v]);
    ${end}
    let block = 1;
    for (let bit = 17; bit >= 0; bit--) {
      block = 2 * block + ((bag.turn >> bit) & 1);
      if (bag.full.has(block)) { block ^= 1; worth[v] += 1 << bit; }
    }
    bags[v] = bag;
  }
  for (let v = 1; v < n; v++) left[v] = left[up[v]] ^ rest[up[v]] ^ worth[v];
  for (let v = 0; v < n; v++) if (!marks.has(v) && ${last}) out.push(v);
  return out;
}
`,
  })),
  mistakes: [
    { title: 'Looking only below the picked post', text: 'After a pick not only the branches below the post are left, but also those beside the whole way to the summit. All of them together have to be worth 0.', wrong: 'Forgets the branches beside the way', shows: { up: [-1, 0, 0, 1], painted: [] } },
    { title: 'Stopping at a painted post', text: 'A mark above a post does not take it out of the game. A painted post cannot be picked itself, but what its branches leave has to be handed up as always.', wrong: 'Ends a branch at a painted post', shows: { up: [-1, 0, 0, 1], painted: [0, 1] } },
    { title: 'Letting painted posts be picked', text: 'A painted post is no move, so it adds no number to the collection. Otherwise the worth of its branch gets too large, and everything above it is wrong.', wrong: 'Lets painted posts be picked', shows: { up: [-1, 0, 0, 1], painted: [3] } },
    { title: 'Using the rule for sawing', text: 'If a tree is sawn, the lower part stays and the upper one falls, and each step adds 1. Here the whole way to the summit disappears with one pick, so the worth has to be found from all moves.', wrong: 'Adds 1 for each post', shows: { up: [-1, 0, 1, 2, 0, 2], painted: [0] } },
    { title: 'Pouring numbers without their turn', text: 'The stored numbers of two collections have different turns. Before a number goes into another collection, it has to be turned back with its own one and then turned with the new one.', wrong: 'Forgets to turn the numbers', shows: { up: [-1, 0, 0, 1, 1], painted: [] } },
  ],
  questions: [
    { q: 'Does a winning first pick always exist?', a: 'No. If the whole mountain is worth 0, every pick leaves another number, and the list is empty. But as long as the summit has no mark there is always one: if picking the summit does not win, the answer to it is a pick that paints the summit anyway, so the first one could have taken it himself.' },
    { q: 'Why are 17 bits enough?', a: 'The worth of a branch is at most its number of posts, since it is the smallest number missing among that many. With 100,000 posts all worths are below 131,072, and XOR never makes a number longer than the longest of its parts.' },
    { q: 'Can I use a real tree of bits instead of the full blocks?', a: 'Yes. Give each node two children, the count of different numbers below it and a note for the turn. Two such trees are poured into each other node by node. You need not ask which one is larger, and the time stays about the same. But the program gets longer, and the notes have to be handed down in time.' },
    { q: 'How do I play on after the first pick?', a: 'The mountain is now a set of branches, each with a known worth. After the other one has moved, join all worths, find a branch in which a pick makes the whole 0, and look for that number among its moves. The same way down finds the post.' },
  ],
  related: ['split-a-pile-into-two-unequal-ones', 'piles-with-allowed-moves', 'coins-that-climb-a-tree'],
}
