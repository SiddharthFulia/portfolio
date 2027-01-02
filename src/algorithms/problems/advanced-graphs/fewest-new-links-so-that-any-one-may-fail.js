const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const some = (k, one, more = `${one}s`) => `${k === 1 ? 'one' : k} ${k === 1 ? one : more}`
const piece = ([a, b]) => `${a}–${b}`
// The town of sample 1: a ring of three stops with three arms, and two new pieces that make it safe
const TOWN = { '7;3,5;1,0;5,2;0,3;4,2;6,3;5,0;2,4': { pos: [[1.1, 0.55], [0, 0], [3.2, 0.3], [1.1, 1.45], [3.2, 1.7], [2.1, 1], [0, 2]], add: [[1, 2], [6, 4]] } }
const NET = { type: 'graph', label: 'stops and pieces of track' }
const TABLE = { type: 'grid', look: 'table', label: 'what still hangs together' }
const townOf = (stops, tracks) => TOWN[[stops, ...tracks].join(';')] ?? {}
const drawer = (stops, tracks) => { const { pos } = townOf(stops, tracks); return ({ tone = {}, paths = {}, more = [], closed = -1 } = {}) => ({ nodes: upTo(stops), edges: [...tracks, ...more].filter((_, i) => i !== closed), ...(pos ? { pos } : {}), tone, paths }) }

export default {
  rank: 17036,
  title: 'New tram tracks before the repairs',
  known: ['bridge tree', 'bridge-connectivity augmentation'],
  also: ['fewest new links so that any one may fail', 'make a graph 2-edge-connected', 'two-edge-connected augmentation', 'redundant paths', 'add edges until there is no bridge'],
  level: 'hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'advanced-graphs': 'bridges', 'tree-techniques': 'changing-trees', 'graph-search': 'union-find' },
  tags: ['graph', 'union-find', 'breadth-first search', 'tree'],
  topics: ['graphs', 'dsu', 'trees'],
  about: 'Every piece of tram track is closed for a repair once. How few new pieces are needed so that trams still get from every stop to every other one?',

  task: [
    'A town has `stops` tram stops, numbered from 0 to `stops - 1`. An entry `[a, b]` of `tracks` is a piece of track between two different stops, and trams use it in both directions. Two stops can be joined by more than one piece.',
    'Next year every piece is repaired, one after the other, and it is closed for that time. Even then trams must get **from every stop to every other one**, perhaps with a detour. So new pieces are laid first. A new piece may join any two stops, also two that have one already, and later it is repaired like all the others.',
    'Return the fewest new pieces that are needed. So far the town may consist of several parts without any track between them.',
  ],
  call: {
    name: 'fewestNewTracks',
    takes: {
      stops: { type: 'int', label: 'Stops', min: 1, max: 100000, most: 8 },
      tracks: { type: 'int[][]', label: 'Pieces of track', min: 0, max: 99999, least: 0, upTo: 200000, most: 10 },
    },
    gives: 'int',
    valid({ stops, tracks }) {
      if (tracks.some((t) => t.length !== 2)) return 'Each piece of track needs two stops, such as [0, 3].'
      for (const [a, b] of tracks) {
        if (a >= stops || b >= stops) return `There is no stop ${Math.max(a, b)}. With ${stops} ${stops === 1 ? 'stop' : 'stops'} the last one is ${stops - 1}.`
        if (a === b) return 'A piece of track has to join two different stops.'
      }
    },
  },
  examples: [
    { in: { stops: 7, tracks: [[3, 5], [1, 0], [5, 2], [0, 3], [4, 2], [6, 3], [5, 0], [2, 4]] }, out: 2, why: 'Without 1–0, without 6–3 and without 5–2 somebody is cut off. Two new pieces are enough for all three, for example 1–2 and 6–4. One is not.' },
    { in: { stops: 6, tracks: [[3, 0], [1, 4], [5, 1]] }, out: 3, why: 'There are three parts, and stop 2 is one of them. New pieces 0–2, 2–4 and 5–3 make one large ring.' },
    { in: { stops: 4, tracks: [[2, 0], [1, 2], [3, 1], [0, 3]] }, out: 0, why: 'The town is a ring already. Whichever piece is closed, trams go round the other way.' },
  ],
  limits: [
    { is: '1 to 100,000 stops', so: 'There are 5 billion pairs of stops, too many to look at each possible new piece. And a walk can go 100,000 stops deep.' },
    { is: '0 to 200,000 pieces of track', so: 'To close each one and search the town once would take up to 50 billion steps. A few walks over all pieces are fine.' },
  ],
  hints: [
    'Closing a piece that lies on a ring does no harm. So what does a ring of stops count as, if you only care about the pieces that hurt?',
    'Let every ring melt into a single point. What is left has no ring any more. Look at its ends, where only one piece leads in: what does each of them need?',
    'A new piece has two ends and so it can help two loose ends at once. Now think of a part that stands alone: how many pieces have to arrive there so that one of them may be closed?',
  ],
  asks: {
    views: { town: NET },
    *steps({ stops, tracks }) {
      const draw = drawer(stops, tracks), { add = [] } = townOf(stops, tracks), at = (a, b) => tracks.findIndex((t) => t[0] === a && t[1] === b)
      yield { say: 'Seven stops and eight pieces of track. Between 2 and 4 there are two.', town: draw() }
      yield { say: 'While 0–3 is repaired, trams go over 5 instead. Nobody is cut off.', town: draw({ closed: at(0, 3), tone: { now: [0, 3] }, paths: { good: [[0, 5], [5, 3]] } }) }
      yield { say: 'While 5–2 is repaired, nobody gets to 2 and 4 any more. That must not happen.', town: draw({ closed: at(5, 2), tone: { bad: [2, 4] } }) }
      yield { say: 'Lay a new piece from 1 to 2. Now there is a detour for 5–2 and also for 1–0. But 6 still has only one piece.', town: draw({ more: add.slice(0, 1), paths: { good: add.slice(0, 1) }, tone: { bad: [6] } }) }
      yield { say: 'With a second one, from 6 to 4, any piece may be closed, also a new one. The answer is 2.', town: draw({ more: add, paths: { good: add } }) }
    },
  },
  hidden: [
    { name: 'A single stop', in: { stops: 1, tracks: [] }, breaks: 'Code that always lays at least one piece. There is no second stop to be cut off from.', catches: ['Forgets that it may be safe already'] },
    { name: 'Two stops, no track', in: { stops: 2, tracks: [] }, breaks: 'Joining the two stops once. That single piece will be closed as well, so it takes two.', catches: ['Lets a part that stands alone need one piece'] },
    { name: 'Two stops, one piece', in: { stops: 2, tracks: [[1, 0]] }, breaks: 'Saying that it is impossible or already done. A second piece right beside the first one is allowed.' },
    { name: 'Two stops, two pieces', in: { stops: 2, tracks: [[1, 0], [0, 1]] }, breaks: 'Taking two pieces between the same stops for one. Here the second one is the detour.', catches: ['Takes two pieces side by side for one', 'Forgets that it may be safe already'] },
    { name: 'Three arms, two of them double', in: { stops: 4, tracks: [[2, 1], [1, 0], [1, 2], [3, 1], [0, 1]] }, breaks: 'Skipping the stop you came from instead of the piece. Then all three arms look weak, but only the one to 3 is.', catches: ['Takes two pieces side by side for one'] },
    { name: 'Five arms from one stop', in: { stops: 6, tracks: [[2, 0], [2, 1], [3, 2], [2, 4], [5, 2]] }, breaks: 'Rounding down. Five loose ends need three new pieces, and one of these helps only a single end.', catches: ['Rounds down', 'One new piece for each weak one'] },
    { name: 'Two rings with a line between', in: { stops: 8, tracks: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 5], [5, 6], [4, 6], [7, 3]] }, breaks: 'Looking only at stops with a single piece. The two rings are loose ends as well, though each stop in them has two.', catches: ['Looks only at stops with a single piece', 'Rounds down'] },
    { name: 'Two rings that share a stop', in: { stops: 5, tracks: [[3, 0], [0, 1], [1, 3], [1, 4], [4, 2], [2, 1]] }, breaks: 'Worrying about stop 1, through which all ways lead. Only pieces of track are closed, never a stop.', catches: ['Forgets that it may be safe already'] },
    { name: 'Three pairs of stops', in: { stops: 6, tracks: [[0, 4], [1, 3], [5, 2]] }, breaks: 'First joining the parts somehow and then counting the ends. If the new pieces begin at loose ends, three make one ring.', catches: ['Joins the parts first, then counts the ends', 'One new piece for each weak one'] },
    { name: 'A ring and a lonely stop', in: { stops: 4, tracks: [[1, 3], [3, 0], [0, 1]] }, breaks: 'Counting loose ends only. Both parts have none, and yet two pieces have to be laid between them.', catches: ['Lets a part that stands alone need one piece', 'Joins the parts first, then counts the ends'] },
    { name: 'Middle size, by chance', size: 400, make: (r, n) => town(r, n, n >> 3, Math.floor(1.2 * n)), breaks: 'Trying sets of new pieces. There are 79,800 pairs of stops, and dozens of pieces are needed.', catches: ['try-all-sets', 'Looks only at stops with a single piece', 'Joins the parts first, then counts the ends'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A search for each piece of track. There are 200,000 of them, and most searches go through thousands of stops.', catches: ['try-all-sets', 'close-each-piece', 'One new piece for each weak one'] },
    { name: 'Largest size, one ring', size: 100000, make: (r, n) => mixed(r, n, upTo(n).map((i) => [i, (i + 1) % n])), want: () => 0, breaks: 'A search for each piece. The detour always leads round the whole ring, over 99,999 pieces.', catches: ['try-all-sets', 'close-each-piece', 'Forgets that it may be safe already'] },
    { name: 'Largest size, one line', size: 100000, make: (r, n) => mixed(r, n, upTo(n - 1).map((i) => [i, i + 1])), want: () => 1, breaks: 'A walk that calls itself: it gets up to 100,000 calls deep. And a search for each piece goes through half the line.', catches: ['try-all-sets', 'close-each-piece', 'One new piece for each weak one'] },
    { name: 'Largest size, no track at all', size: 100000, make: (r, n) => ({ stops: n, tracks: [] }), want: ({ stops }) => stops, breaks: 'Starting a whole search with new lists for every part. There are 100,000 parts, each of one stop.', catches: ['try-all-sets', 'Lets a part that stands alone need one piece', 'Joins the parts first, then counts the ends'] },
  ],
  random(r, n) {
    if (n) return town(r, n, n >> 6, 2 * n)
    const stops = r.int(1, 7), tracks = []
    for (let i = 1; i < stops; i++) if (!r.chance(0.2)) tracks.push([i, r.int(Math.max(0, i - 3), i - 1)])
    if (stops > 1) for (let k = r.int(0, 3); k > 0; k--) { const a = r.int(0, stops - 1), b = r.int(0, stops - 2); tracks.push([a, b < a ? b : b + 1]) }
    return { stops, tracks: r.shuffle(tracks) }
  },
  worst: (n) => ({ stops: n, tracks: upTo(n).map((i) => [i, (i + 1) % n]) }),

  approaches: [
    {
      id: 'try-all-sets',
      name: 'Try all sets of new pieces',
      time: 'O(n²ᵏ · (n + m) · m)', space: 'O(n² + m)',
      growth: false,
      cost: 'k is the answer. There are about n² / 2 pairs of stops, and every set of k pairs may have to be tested, each with one search for every piece. With 20 stops and k = 4 that is more than 50 million sets.',
      idea: [
        'First test the town as it is, then with one new piece, then with two, and so on. The first number that works is the answer.',
        'The test does what the question says: close one piece after the other, and look each time whether a walk from stop 0 still gets to all stops.',
      ],
      right: 'All sets with fewer pieces have been tested before and did not work. And the test is exact: if stop 0 gets to all stops, then any two stops get to each other over 0, as tracks lead both ways.',
      use: 'For towns with up to 8 stops or so, and to check a faster program.',
      views: { town: { type: 'graph', label: 'the town with new pieces' } },
      *steps({ stops, tracks }) {
        const draw = drawer(stops, tracks), pairs = pairsOf(stops)
        const weak = (more) => { const all = [...tracks, ...more]; for (let closed = -1; closed < all.length; closed++) { const seen = reach(stops, all.filter((_, i) => i !== closed), 0); if (seen.size < stops) return { closed, away: upTo(stops).filter((x) => !seen.has(x)) } } }
        for (let count = 0; ; count++) {
          let tried = 0, found = null, told = 0
          const sets = function* (left, from, more) { if (!left) yield more; else for (let i = from; i < pairs.length; i++) yield* sets(left - 1, i, [...more, pairs[i]]) }
          for (const more of sets(count, 0, [])) {
            tried++
            const w = weak(more)
            if (!w) { found = more; break }
            if (told++ < 2) yield { at: w.closed < 0 ? 'test' : ['test', 'close'], say: `${count ? `New: ${list(more.map(piece))}.` : 'Nothing new yet.'} ${w.closed < 0 ? `From 0 no tram gets to ${list(w.away)}.` : `Close ${piece([...tracks, ...more][w.closed])}, and from 0 no tram gets to ${list(w.away)}.`}`, vars: { count }, town: draw({ more, closed: w.closed, tone: { bad: w.away }, paths: { now: more.filter((_, i) => tracks.length + i !== w.closed) } }) }
          }
          if (found) {
            yield { at: ['test', 'end'], say: count ? `${told > 2 ? `After ${told} sets that fail` : 'Next'}: ${list(found.map(piece))}. Now any piece may be closed, so ${count} is enough.` : 'Any piece may be closed already, so nothing new is needed.', vars: { count }, town: draw({ more: found, tone: { good: upTo(stops) }, paths: { good: found } }) }
            return count
          }
          yield { at: 'more', say: `${count ? `All ${tried} sets with ${some(count, 'new piece')} fail.` : 'The town is not safe as it is.'} So try ${count + 1}.`, vars: { count: count + 1 }, town: draw() }
        }
      },
      code: {
        python: `
def fewest_new_tracks(stops, tracks):
    pairs = [(a, b) for a in range(stops) for b in range(a + 1, stops)]
    plan = [tuple(t) for t in tracks]

    def all_reached(closed):
        near = [[] for _ in range(stops)]
        for i, (a, b) in enumerate(plan):
            if i != closed:
                near[a].append(b)
                near[b].append(a)
        seen, todo = {0}, [0]
        for x in todo:
            for y in near[x]:
                if y not in seen:
                    seen.add(y)
                    todo.append(y)
        return len(seen) == stops

    def works(left, first):
        if left == 0:
            if not all_reached(-1):                #@ test
                return False
            return all(all_reached(i) for i in range(len(plan)))   #@ close
        for i in range(first, len(pairs)):
            plan.append(pairs[i])
            if works(left - 1, i):
                return True
            plan.pop()
        return False

    count = 0
    while not works(count, 0):
        count += 1                                 #@ more
    return count                                   #@ end
`,
        js: `
function fewestNewTracks(stops, tracks) {
  const pairs = [], plan = tracks.slice();
  for (let a = 0; a < stops; a++) for (let b = a + 1; b < stops; b++) pairs.push([a, b]);

  function allReached(closed) {
    const near = Array.from({ length: stops }, () => []);
    plan.forEach(([a, b], i) => {
      if (i === closed) return;
      near[a].push(b);
      near[b].push(a);
    });
    const seen = Array(stops).fill(false), todo = [0];
    seen[0] = true;
    for (const x of todo) {
      for (const y of near[x]) {
        if (seen[y]) continue;
        seen[y] = true;
        todo.push(y);
      }
    }
    return todo.length === stops;
  }

  function works(left, first) {
    if (left === 0) {
      if (!allReached(-1)) return false;           //@ test
      return plan.every((_, i) => allReached(i));  //@ close
    }
    for (let i = first; i < pairs.length; i++) {
      plan.push(pairs[i]);
      if (works(left - 1, i)) return true;
      plan.pop();
    }
    return false;
  }

  let count = 0;
  while (!works(count, 0)) count++;                //@ more
  return count;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int stops;
  static List<int[]> pairs, plan;

  static int fewestNewTracks(int count, int[][] tracks) {
    stops = count;
    pairs = new ArrayList<>();
    plan = new ArrayList<>(Arrays.asList(tracks));
    for (int a = 0; a < stops; a++) {
      for (int b = a + 1; b < stops; b++) pairs.add(new int[] {a, b});
    }
    int fresh = 0;
    while (!works(fresh, 0)) fresh++;              //@ more
    return fresh;                                  //@ end
  }

  static boolean works(int left, int first) {
    if (left == 0) {
      if (!allReached(-1)) return false;           //@ test
      for (int i = 0; i < plan.size(); i++) if (!allReached(i)) return false;   //@ close
      return true;
    }
    for (int i = first; i < pairs.size(); i++) {
      plan.add(pairs.get(i));
      if (works(left - 1, i)) return true;
      plan.remove(plan.size() - 1);
    }
    return false;
  }

  static boolean allReached(int closed) {
    List<List<Integer>> near = new ArrayList<>();
    for (int x = 0; x < stops; x++) near.add(new ArrayList<>());
    for (int i = 0; i < plan.size(); i++) {
      if (i == closed) continue;
      near.get(plan.get(i)[0]).add(plan.get(i)[1]);
      near.get(plan.get(i)[1]).add(plan.get(i)[0]);
    }
    boolean[] seen = new boolean[stops];
    int[] todo = new int[stops];
    int size = 1;
    seen[0] = true;
    for (int k = 0; k < size; k++) {
      for (int y : near.get(todo[k])) {
        if (seen[y]) continue;
        seen[y] = true;
        todo[size++] = y;
      }
    }
    return size == stops;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool allReached(int stops, const vector<vector<int>>& plan, int closed) {
  vector<vector<int>> near(stops);
  for (int i = 0; i < (int)plan.size(); i++) {
    if (i == closed) continue;
    near[plan[i][0]].push_back(plan[i][1]);
    near[plan[i][1]].push_back(plan[i][0]);
  }
  vector<char> seen(stops, 0);
  vector<int> todo = {0};
  seen[0] = 1;
  for (int k = 0; k < (int)todo.size(); k++) {
    for (int y : near[todo[k]]) {
      if (seen[y]) continue;
      seen[y] = 1;
      todo.push_back(y);
    }
  }
  return (int)todo.size() == stops;
}

bool works(int stops, vector<vector<int>>& plan, const vector<vector<int>>& pairs,
           int left, int first) {
  if (left == 0) {
    if (!allReached(stops, plan, -1)) return false;   //@ test
    for (int i = 0; i < (int)plan.size(); i++) {
      if (!allReached(stops, plan, i)) return false;   //@ close
    }
    return true;
  }
  for (int i = first; i < (int)pairs.size(); i++) {
    plan.push_back(pairs[i]);
    if (works(stops, plan, pairs, left - 1, i)) return true;
    plan.pop_back();
  }
  return false;
}

int fewestNewTracks(int stops, const vector<vector<int>>& tracks) {
  vector<vector<int>> pairs, plan = tracks;
  for (int a = 0; a < stops; a++) {
    for (int b = a + 1; b < stops; b++) pairs.push_back({a, b});
  }
  int count = 0;
  while (!works(stops, plan, pairs, count, 0)) count++;   //@ more
  return count;                                    //@ end
}
`,
      },
    },
    {
      id: 'close-each-piece',
      name: 'Close each piece, then count the loose groups',
      time: 'O(m · (n + m))', space: 'O(n + m)',
      cost: 'One search for each of the m pieces, and each can go through the whole town. In a ring of 100,000 stops every detour is 99,999 pieces long, which makes 10 billion steps.',
      idea: [
        'Find out which pieces hurt: close one, start at one of its stops, and see whether you get to the other one. If not, the piece is **weak**.',
        'Now leave out all weak pieces at once. What still hangs together is a group, and inside a group any one piece may be closed. Count for each group how many weak pieces end there.',
        'A group needs two ways out. With no weak piece it lacks two, with one it lacks one, with two or more nothing. Add that up. Each new piece has two ends, so halve the sum and round up. If there is only one group, nothing is needed at all.',
      ],
      right: 'If fewer than two pieces lead out of a group, closing one of them can cut it off, so it really lacks that many. A new piece has two ends and covers two lacks at most. So half of the sum is never too many. Why it is always enough stands with the next way.',
      use: 'When the town is small, or when you want to know the weak pieces anyway.',
      views: { town: NET, groups: TABLE },
      *steps({ stops, tracks }) {
        const draw = drawer(stops, tracks), weak = [], empty = { left: ['later'], rows: [['', '']], top: ['weak', 'lacks'] }
        yield { at: 'begin', say: 'Look for the pieces that hurt. Close one after the other and look for a detour.', vars: { weak: 0 }, town: draw(), groups: empty }
        for (let i = 0; i < tracks.length; i++) {
          const [a, b] = tracks[i], way = wayTo(stops, tracks.filter((_, j) => j !== i), a, b)
          if (!way) weak.push(tracks[i])
          yield { at: way ? 'close' : ['close', 'weak'], say: way ? `Close ${piece([a, b])}. ${way.length > 1 ? `There is a detour over ${list(way.slice(0, -1).map((t) => t[1]))}.` : 'There is a second piece right beside it.'}` : `Close ${piece([a, b])}. From ${a} nobody gets to ${b} any more. This piece is weak.`, vars: { weak: weak.length }, town: draw({ closed: i, tone: { [way ? 'now' : 'bad']: [a, b] }, paths: { good: way ?? [] } }) }
        }
        const groups = groupsWithout(stops, tracks, weak)
        yield* finish({ stops, tracks, draw, groups, weak, marks: { melt: 'group', count: 'count', safe: 'safe', lacks: 'lacks', end: 'end' }, lead: weak.length ? `Leave out the ${weak.length > 1 ? `${weak.length} weak pieces` : 'weak piece'}.` : 'No piece is weak.' })
        return answerOf(groups, weak)
      },
      code: {
        python: `
def fewest_new_tracks(stops, tracks):
    near = [[] for _ in range(stops)]
    for i, (a, b) in enumerate(tracks):
        near[a].append((b, i))
        near[b].append((a, i))
    closed = [False] * len(tracks)                 #@ begin

    def walk(start, group, sign):
        group[start] = sign
        todo = [start]
        for x in todo:
            for y, i in near[x]:
                if not closed[i] and group[y] != sign:
                    group[y] = sign
                    todo.append(y)

    weak, seen = [], [-1] * stops
    for i, (a, b) in enumerate(tracks):
        closed[i] = True                           #@ close
        walk(a, seen, i)                           #@ close
        closed[i] = False
        if seen[b] != i:
            weak.append(i)                         #@ weak

    for i in weak:
        closed[i] = True
    group, groups = [-1] * stops, 0
    for x in range(stops):
        if group[x] < 0:
            walk(x, group, groups)                 #@ group
            groups += 1                            #@ group
    if groups == 1:
        return 0                                   #@ safe
    ways = [0] * groups
    for i in weak:
        for x in tracks[i]:
            ways[group[x]] += 1                    #@ count
    lacks = sum(max(0, 2 - w) for w in ways)       #@ lacks
    return (lacks + 1) // 2                        #@ end
`,
        js: `
function fewestNewTracks(stops, tracks) {
  const near = Array.from({ length: stops }, () => []);
  tracks.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const closed = Array(tracks.length).fill(false);   //@ begin

  function walk(start, group, sign) {
    const todo = [start];
    group[start] = sign;
    for (const x of todo) {
      for (const [y, i] of near[x]) {
        if (closed[i] || group[y] === sign) continue;
        group[y] = sign;
        todo.push(y);
      }
    }
  }

  const weak = [], seen = Array(stops).fill(-1);
  tracks.forEach(([a, b], i) => {
    closed[i] = true;                              //@ close
    walk(a, seen, i);                              //@ close
    closed[i] = false;
    if (seen[b] !== i) weak.push(i);               //@ weak
  });

  for (const i of weak) closed[i] = true;
  const group = Array(stops).fill(-1);
  let groups = 0;
  for (let x = 0; x < stops; x++) {
    if (group[x] < 0) walk(x, group, groups++);    //@ group
  }
  if (groups === 1) return 0;                      //@ safe
  const ways = Array(groups).fill(0);
  for (const i of weak) for (const x of tracks[i]) ways[group[x]]++;   //@ count
  let lacks = 0;
  for (const w of ways) lacks += Math.max(0, 2 - w);   //@ lacks
  return Math.ceil(lacks / 2);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> near;
  static boolean[] closed;
  static int[] todo;

  static void walk(int start, int[] group, int sign) {
    int size = 1;
    todo[0] = start;
    group[start] = sign;
    for (int k = 0; k < size; k++) {
      for (int[] t : near.get(todo[k])) {
        if (closed[t[1]] || group[t[0]] == sign) continue;
        group[t[0]] = sign;
        todo[size++] = t[0];
      }
    }
  }

  static int fewestNewTracks(int stops, int[][] tracks) {
    near = new ArrayList<>();
    for (int x = 0; x < stops; x++) near.add(new ArrayList<>());
    for (int i = 0; i < tracks.length; i++) {
      near.get(tracks[i][0]).add(new int[] {tracks[i][1], i});
      near.get(tracks[i][1]).add(new int[] {tracks[i][0], i});
    }
    closed = new boolean[tracks.length];           //@ begin
    todo = new int[stops];

    boolean[] weak = new boolean[tracks.length];
    int[] seen = new int[stops], group = new int[stops];
    Arrays.fill(seen, -1);
    for (int i = 0; i < tracks.length; i++) {
      closed[i] = true;                            //@ close
      walk(tracks[i][0], seen, i);                 //@ close
      closed[i] = false;
      if (seen[tracks[i][1]] != i) weak[i] = true;   //@ weak
    }

    closed = weak;
    int groups = 0;
    Arrays.fill(group, -1);
    for (int x = 0; x < stops; x++) {
      if (group[x] < 0) walk(x, group, groups++);   //@ group
    }
    if (groups == 1) return 0;                     //@ safe
    int[] ways = new int[groups];
    for (int i = 0; i < tracks.length; i++) {
      if (weak[i]) for (int x : tracks[i]) ways[group[x]]++;   //@ count
    }
    int lacks = 0;
    for (int w : ways) lacks += Math.max(0, 2 - w);   //@ lacks
    return (lacks + 1) / 2;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

vector<vector<pair<int, int>>> near;
vector<char> closed;
vector<int> todo;

void walk(int start, vector<int>& group, int sign) {
  todo.assign(1, start);
  group[start] = sign;
  for (size_t k = 0; k < todo.size(); k++) {
    for (auto [y, i] : near[todo[k]]) {
      if (closed[i] || group[y] == sign) continue;
      group[y] = sign;
      todo.push_back(y);
    }
  }
}

int fewestNewTracks(int stops, const vector<vector<int>>& tracks) {
  int m = tracks.size(), groups = 0, lacks = 0;
  near.assign(stops, {});
  for (int i = 0; i < m; i++) {
    near[tracks[i][0]].push_back({tracks[i][1], i});
    near[tracks[i][1]].push_back({tracks[i][0], i});
  }
  closed.assign(m, 0);                             //@ begin

  vector<char> weak(m, 0);
  vector<int> seen(stops, -1), group(stops, -1);
  for (int i = 0; i < m; i++) {
    closed[i] = 1;                                 //@ close
    walk(tracks[i][0], seen, i);                   //@ close
    closed[i] = 0;
    if (seen[tracks[i][1]] != i) weak[i] = 1;      //@ weak
  }

  closed = weak;
  for (int x = 0; x < stops; x++) {
    if (group[x] < 0) walk(x, group, groups++);    //@ group
  }
  if (groups == 1) return 0;                       //@ safe
  vector<int> ways(groups, 0);
  for (int i = 0; i < m; i++) {
    if (weak[i]) for (int x : tracks[i]) ways[group[x]]++;   //@ count
  }
  for (int w : ways) lacks += max(0, 2 - w);       //@ lacks
  return (lacks + 1) / 2;                          //@ end
}
`,
      },
    },
    {
      id: 'melt-the-rings',
      name: 'Melt every ring into one point',
      time: 'O((n + m) · log n)', space: 'O(n + m)',
      cost: 'One walk in rings over all pieces. Then each stop melts into the one above it at most once, 99,999 times in all, and the shortcuts make the climbs short: in practice only a few steps each.',
      idea: [
        'Walk from stop to stop and keep only the pieces over which you came to a new stop. They have no ring. Every other piece closes one: from its two ends up to the place where the ways meet.',
        'On a ring any piece may be closed, so let all its stops melt into one point. Climb from both ends, always with the lower one, and join each point to the one above it. What has melted once is skipped next time.',
        'In the end only weak pieces are left, and they form a tree, or several. Count what each point lacks: two ways out are needed. Halve the sum and round up. A single point needs nothing.',
      ],
      right: [
        'Each new piece has two ends, so it cannot cover more than two lacks. And it is enough: first join the trees, always from one point that lacks something to another. Every such piece covers two lacks.',
        'Then walk once round the single tree that is left and note its ends in this order. Join each end to the one half a round further. A weak piece cuts off a stretch of neighbours in this row. Either this stretch or the rest is at most half a round long, so the partner of its ends lies outside. So there is a detour for every piece.',
      ],
      use: 'The usual way for large networks. It also works while pieces are added one by one, as rings only ever melt further.',
      views: { town: NET, groups: TABLE },
      *steps({ stops, tracks }) {
        const draw = drawer(stops, tracks), up = Array(stops).fill(-1), depth = Array(stops).fill(0), top = upTo(stops), tree = new Set(), seen = new Set()
        const find = (x) => { while (top[x] !== x) x = top[x]; return x }
        const near = nearOf(stops, tracks), pick = (ids) => [...ids].map((i) => tracks[i])
        for (let start = 0; start < stops; start++) {
          if (seen.has(start)) continue
          const todo = [start]
          seen.add(start)
          for (const x of todo) for (const [y, i] of near[x]) if (!seen.has(y)) { seen.add(y); up[y] = x; depth[y] = depth[x] + 1; tree.add(i); todo.push(y) }
        }
        const groups = () => upTo(stops).filter((x) => top[x] === x).map((t) => upTo(stops).filter((x) => find(x) === t))
        const look = () => ({ left: groups().map((g) => g.join(' ')), rows: groups().map(() => ['', '']), top: ['weak', 'lacks'] })
        const extra = upTo(tracks.length).filter((i) => !tree.has(i))
        yield { at: 'walk', say: 'Walk through the town from stop 0. At first every stop is a point of its own.', vars: {}, town: draw({ tone: { now: [0] } }), groups: look() }
        yield { at: ['walk', 'new'], say: `${tree.size ? `${tree.size > 1 ? `${tree.size} pieces led to a new stop each. Together they have` : 'One piece led to a new stop. It has'} no ring.` : 'No piece leads anywhere.'} ${extra.length ? `${extra.length === 1 ? 'One piece is' : `${extra.length} pieces are`} left over.` : 'Nothing is left over.'}`, vars: {}, town: draw({ paths: { now: pick(tree) } }) }
        const inside = new Set()
        for (const i of extra) {
          const joined = []
          let [a, b] = tracks[i].map(find)
          while (a !== b) { if (depth[a] < depth[b]) [a, b] = [b, a]; joined.push(a); inside.add(tracks.findIndex((t, j) => tree.has(j) && ((t[0] === a && t[1] === up[a]) || (t[1] === a && t[0] === up[a])))); top[a] = up[a]; a = find(a) }
          inside.add(i)
          const ring = upTo(stops).filter((x) => find(x) === a)
          yield { at: joined.length ? ['extra', 'melt'] : 'extra', say: joined.length ? `${piece(tracks[i])} is left over and closes a ring. Climb from both ends until the ways meet. ${list(ring)} melt into one point.` : `${piece(tracks[i])} is left over, but both ends are in the same point already.`, vars: {}, town: draw({ tone: { kept: ring }, paths: { kept: pick(inside), now: [tracks[i]] } }), groups: look() }
        }
        const weak = tracks.filter((_, i) => !inside.has(i))
        yield* finish({ stops, tracks, draw, groups: groups(), weak, marks: { melt: null, count: 'count', safe: 'safe', lacks: 'lacks', end: 'end' }, lead: '' })
        return answerOf(groups(), weak)
      },
      code: {
        python: `
def fewest_new_tracks(stops, tracks):
    near = [[] for _ in range(stops)]
    for i, (a, b) in enumerate(tracks):
        near[a].append((b, i))
        near[b].append((a, i))
    up, depth = [-1] * stops, [-1] * stops
    extra = [True] * len(tracks)
    for start in range(stops):
        if depth[start] >= 0:
            continue
        depth[start] = 0                           #@ walk
        todo = [start]                             #@ walk
        for x in todo:
            for y, i in near[x]:
                if depth[y] < 0:
                    up[y], depth[y], extra[i] = x, depth[x] + 1, False   #@ new
                    todo.append(y)                 #@ new

    top = list(range(stops))

    def find(x):
        while top[x] != x:
            top[x] = x = top[top[x]]
        return x

    for i, (a, b) in enumerate(tracks):
        if extra[i]:
            a, b = find(a), find(b)                #@ extra
            while a != b:
                if depth[a] < depth[b]:
                    a, b = b, a
                top[a] = up[a]                     #@ melt
                a = find(a)                        #@ melt

    points = [x for x in range(stops) if top[x] == x]
    if len(points) == 1:
        return 0                                   #@ safe
    ways = [0] * stops
    for x in points:
        if up[x] >= 0:
            ways[x] += 1                           #@ count
            ways[find(up[x])] += 1                 #@ count
    lacks = sum(max(0, 2 - ways[x]) for x in points)   #@ lacks
    return (lacks + 1) // 2                        #@ end
`,
        js: `
function fewestNewTracks(stops, tracks) {
  const near = Array.from({ length: stops }, () => []);
  tracks.forEach(([a, b], i) => {
    near[a].push([b, i]);
    near[b].push([a, i]);
  });
  const up = Array(stops).fill(-1), depth = Array(stops).fill(-1);
  const extra = Array(tracks.length).fill(true);
  for (let start = 0; start < stops; start++) {
    if (depth[start] >= 0) continue;
    const todo = [start];                          //@ walk
    depth[start] = 0;                              //@ walk
    for (const x of todo) {
      for (const [y, i] of near[x]) {
        if (depth[y] >= 0) continue;
        up[y] = x;                                 //@ new
        depth[y] = depth[x] + 1;                   //@ new
        extra[i] = false;                          //@ new
        todo.push(y);                              //@ new
      }
    }
  }

  const top = Array.from({ length: stops }, (_, x) => x);
  function find(x) {
    while (top[x] !== x) x = top[x] = top[top[x]];
    return x;
  }

  for (let i = 0; i < tracks.length; i++) {
    if (!extra[i]) continue;
    let a = find(tracks[i][0]), b = find(tracks[i][1]);   //@ extra
    while (a !== b) {
      if (depth[a] < depth[b]) [a, b] = [b, a];
      top[a] = up[a];                              //@ melt
      a = find(a);                                 //@ melt
    }
  }

  const ways = Array(stops).fill(0);
  let points = 0, lacks = 0;
  for (let x = 0; x < stops; x++) {
    if (top[x] !== x) continue;
    points++;
    if (up[x] < 0) continue;
    ways[x]++;                                     //@ count
    ways[find(up[x])]++;                           //@ count
  }
  if (points === 1) return 0;                      //@ safe
  for (let x = 0; x < stops; x++) {
    if (top[x] === x) lacks += Math.max(0, 2 - ways[x]);   //@ lacks
  }
  return Math.ceil(lacks / 2);                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] top;

  static int find(int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  }

  static int fewestNewTracks(int stops, int[][] tracks) {
    List<List<int[]>> near = new ArrayList<>();
    for (int x = 0; x < stops; x++) near.add(new ArrayList<>());
    for (int i = 0; i < tracks.length; i++) {
      near.get(tracks[i][0]).add(new int[] {tracks[i][1], i});
      near.get(tracks[i][1]).add(new int[] {tracks[i][0], i});
    }
    int[] up = new int[stops], depth = new int[stops], todo = new int[stops];
    boolean[] led = new boolean[tracks.length];
    Arrays.fill(up, -1);
    Arrays.fill(depth, -1);
    for (int start = 0; start < stops; start++) {
      if (depth[start] >= 0) continue;
      int size = 1;
      todo[0] = start;                             //@ walk
      depth[start] = 0;                            //@ walk
      for (int k = 0; k < size; k++) {
        for (int[] t : near.get(todo[k])) {
          if (depth[t[0]] >= 0) continue;
          up[t[0]] = todo[k];                      //@ new
          depth[t[0]] = depth[todo[k]] + 1;        //@ new
          led[t[1]] = true;                        //@ new
          todo[size++] = t[0];                     //@ new
        }
      }
    }

    top = new int[stops];
    for (int x = 0; x < stops; x++) top[x] = x;
    for (int i = 0; i < tracks.length; i++) {
      if (led[i]) continue;
      int a = find(tracks[i][0]), b = find(tracks[i][1]);   //@ extra
      while (a != b) {
        if (depth[a] < depth[b]) { int c = a; a = b; b = c; }
        top[a] = up[a];                            //@ melt
        a = find(a);                               //@ melt
      }
    }

    int[] ways = new int[stops];
    int points = 0, lacks = 0;
    for (int x = 0; x < stops; x++) {
      if (top[x] != x) continue;
      points++;
      if (up[x] < 0) continue;
      ways[x]++;                                   //@ count
      ways[find(up[x])]++;                         //@ count
    }
    if (points == 1) return 0;                     //@ safe
    for (int x = 0; x < stops; x++) {
      if (top[x] == x) lacks += Math.max(0, 2 - ways[x]);   //@ lacks
    }
    return (lacks + 1) / 2;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int fewestNewTracks(int stops, const vector<vector<int>>& tracks) {
  vector<vector<pair<int, int>>> near(stops);
  for (int i = 0; i < (int)tracks.size(); i++) {
    near[tracks[i][0]].push_back({tracks[i][1], i});
    near[tracks[i][1]].push_back({tracks[i][0], i});
  }
  vector<int> up(stops, -1), depth(stops, -1), todo;
  vector<char> extra(tracks.size(), 1);
  for (int start = 0; start < stops; start++) {
    if (depth[start] >= 0) continue;
    todo.assign(1, start);                         //@ walk
    depth[start] = 0;                              //@ walk
    for (int k = 0; k < (int)todo.size(); k++) {
      int x = todo[k];
      for (auto [y, i] : near[x]) {
        if (depth[y] >= 0) continue;
        up[y] = x;                                 //@ new
        depth[y] = depth[x] + 1;                   //@ new
        extra[i] = 0;                              //@ new
        todo.push_back(y);                         //@ new
      }
    }
  }

  vector<int> top(stops);
  iota(top.begin(), top.end(), 0);
  auto find = [&](int x) {
    while (top[x] != x) x = top[x] = top[top[x]];
    return x;
  };
  for (int i = 0; i < (int)tracks.size(); i++) {
    if (!extra[i]) continue;
    int a = find(tracks[i][0]), b = find(tracks[i][1]);   //@ extra
    while (a != b) {
      if (depth[a] < depth[b]) swap(a, b);
      top[a] = up[a];                              //@ melt
      a = find(a);                                 //@ melt
    }
  }

  vector<int> ways(stops, 0);
  int points = 0, lacks = 0;
  for (int x = 0; x < stops; x++) {
    if (top[x] != x) continue;
    points++;
    if (up[x] < 0) continue;
    ways[x]++;                                     //@ count
    ways[find(up[x])]++;                           //@ count
  }
  if (points == 1) return 0;                       //@ safe
  for (int x = 0; x < stops; x++) {
    if (top[x] == x) lacks += max(0, 2 - ways[x]);   //@ lacks
  }
  return (lacks + 1) / 2;                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'One new piece for each weak one', js: countWith({ end: 'weak + parts - 1' }) },
    { name: 'Looks only at stops with a single piece', js: `
function fewestNewTracks(stops, tracks) {
  const count = Array(stops).fill(0);
  for (const [a, b] of tracks) { count[a]++; count[b]++; }
  if (stops === 1) return 0;
  return Math.ceil(count.reduce((sum, c) => sum + Math.max(0, 2 - c), 0) / 2);
}
` },
    { name: 'Rounds down', js: countWith({ end: 'points === 1 ? 0 : lacks >> 1' }) },
    { name: 'Joins the parts first, then counts the ends', js: countWith({ end: 'points === 1 ? 0 : parts - 1 + Math.ceil(ends / 2)' }) },
    { name: 'Lets a part that stands alone need one piece', js: countWith({ lack: 'Math.max(0, Math.min(1, 2 - w))' }) },
    { name: 'Takes two pieces side by side for one', js: countWith({ skip: 'y === up[x]' }) },
    { name: 'Forgets that it may be safe already', js: countWith({ end: 'Math.ceil(lacks / 2)' }) },
  ],
  mistakes: [
    { title: 'One new piece for each weak one', text: 'A new piece closes a whole ring, and every weak piece on this ring becomes safe at once. In a long line all pieces are weak, and still one new one from end to end is enough. Count the ends, not the weak pieces.', wrong: 'One new piece for each weak one', shows: { stops: 4, tracks: [[1, 3], [3, 0], [0, 2]] } },
    { title: 'Looking for stops with one piece', text: 'A loose end need not be a dead end. It can be a whole ring that hangs on the rest by one weak piece. Every stop in it has two pieces or more, so you only see it after the rings have melted.', wrong: 'Looks only at stops with a single piece', shows: { stops: 4, tracks: [[2, 0], [0, 2], [2, 3], [3, 1], [1, 3]] } },
    { title: 'Joining the parts before counting', text: 'If the town has several parts, a new piece between them should begin and end at points that lack something. Then it does two jobs in one. Somebody who joins the parts anywhere and counts the ends afterwards pays twice.', wrong: 'Joins the parts first, then counts the ends', shows: { stops: 4, tracks: [[0, 2], [3, 1]] } },
    { title: 'One piece to a part that stands alone', text: 'A part without any link to the rest lacks two ways, not one. The first new piece is weak itself, as it will be closed for its own repair one day.', wrong: 'Lets a part that stands alone need one piece', shows: { stops: 3, tracks: [] } },
    { title: 'Skipping the stop you came from', text: 'In a walk you must not go back over the same piece. But the same stop may be reached by a second piece beside it, and then the two form a ring. So remember the number of the piece, not the stop.', wrong: 'Takes two pieces side by side for one', shows: { stops: 3, tracks: [[1, 2], [0, 1], [2, 1], [1, 0]] } },
  ],
  questions: [
    { q: 'How do I find out which new pieces to lay?', a: 'Take one stop out of each point that lacks something. Join the trees to each other at such points first. Then walk round the tree, write its ends in a row, and join the first to the one in the middle, the second to the one after that, and so on.' },
    { q: 'Can it be done without union-find?', a: 'Yes. Walk in depth and number the stops as you find them. For each stop keep the smallest number that its branch gets back to. That shows the weak pieces in one walk, and the time is exactly O(n + m). Mind that the walk can be 100,000 stops deep.' },
    { q: 'What if a second piece beside an old one is not allowed?', a: 'With at least three stops the number stays the same. Two ends of a tree are only neighbours when nothing else is left, and then one of them is a ring with another stop to choose. Two stops alone, though, cannot be helped.' },
    { q: 'What if not a piece but a whole stop is closed?', a: 'That is another question. Then it matters which stops all ways of somebody lead through. Two rings that share a single stop do not melt there. For this the fewest new pieces can be counted too, but one stop with many arms can need more than half of the ends.' },
    { q: 'And if every new piece has its own price?', a: 'Then no quick exact way is known. Here all pieces cost the same, so only the number of loose ends matters, not which one you join to which. With prices that freedom is gone.' },
  ],
  related: ['links-that-hold-the-network-together', 'best-new-link-for-safety', 'one-way-streets-that-cut-nobody-off', 'fewest-arrows-until-all-are-connected', 'points-that-hold-the-network-together'],
}

function pairsOf(stops) { return upTo(stops).flatMap((a) => upTo(stops).slice(a + 1).map((b) => [a, b])) }
function nearOf(stops, tracks) {
  const near = upTo(stops).map(() => [])
  tracks.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]) })
  return near
}
/** All stops you get to from a start, each with the stop you came from. */
function reach(stops, tracks, start) {
  const near = nearOf(stops, tracks), by = new Map([[start, -1]])
  for (const [x] of by) for (const [y] of near[x]) if (!by.has(y)) by.set(y, x)
  return by
}
function wayTo(stops, tracks, a, b) {
  const by = reach(stops, tracks, a), way = []
  if (!by.has(b)) return null
  for (let x = b; by.get(x) >= 0; x = by.get(x)) way.unshift([by.get(x), x])
  return way
}
function groupsWithout(stops, tracks, weak) {
  const rest = tracks.filter((t) => !weak.includes(t)), out = [], seen = new Set()
  for (const x of upTo(stops)) if (!seen.has(x)) { const g = [...reach(stops, rest, x).keys()].sort((a, b) => a - b); g.forEach((y) => seen.add(y)); out.push(g) }
  return out
}
const waysOf = (groups, weak) => groups.map((g) => weak.flat().filter((x) => g.includes(x)).length)
const answerOf = (groups, weak) => (groups.length === 1 ? 0 : Math.ceil(waysOf(groups, weak).reduce((s, w) => s + Math.max(0, 2 - w), 0) / 2))
/** From the weak pieces to the answer. Two ways share these last pictures. */
function* finish({ stops, tracks, draw, groups, weak, marks, lead }) {
  const names = groups.map((g) => g.join(' ')), ways = waysOf(groups, weak), lacks = ways.map((w) => Math.max(0, 2 - w)), sum = lacks.reduce((a, b) => a + b, 0), all = answerOf(groups, weak)
  const table = (rows, tone = {}) => ({ left: names, rows, top: ['weak', 'lacks'], tone })
  const loose = groups.flatMap((g, i) => (lacks[i] ? g : [])), bad = { bad: weak }
  if (marks.melt) yield { at: marks.melt, say: `${lead} ${groups.length === 1 ? 'All stops hang together' : `The stops fall into ${groups.length} groups: ${list(names.map((n) => n.replaceAll(' ', '-')))}`}. Inside a group any one piece may be closed.`, vars: {}, town: draw({ paths: bad }), groups: table(groups.map(() => ['', ''])) }
  if (groups.length === 1) { yield { at: marks.safe, say: 'There is only one group, so the town is safe already. The answer is 0.', vars: {}, town: draw({ tone: { good: upTo(stops) } }), groups: table([['', 0]]) }; return }
  yield { at: marks.count, say: weak.length ? `Only the red pieces still hurt when they are closed. Count for each ${marks.melt ? 'group' : 'point'} how many of them end there.` : `No weak piece is left, and nothing joins the ${groups.length} ${marks.melt ? 'groups' : 'points'}.`, vars: {}, town: draw({ paths: bad }), groups: table(ways.map((w) => [w, '']), { now: ways.map((_, i) => [i, 0]) }) }
  yield { at: marks.lacks, say: `Everybody needs two ways out. So ${list(names.map((n, i) => [n.replaceAll(' ', '-'), lacks[i]]).filter((x) => x[1]).map(([n, l]) => `${n} lacks ${l > 1 ? 'two' : 'one'}`))}, together ${sum}.`, vars: { lacks: sum }, town: draw({ tone: { bad: loose }, paths: bad }), groups: table(ways.map((w, i) => [w, lacks[i]]), { bad: lacks.flatMap((l, i) => (l ? [[i, 1]] : [])) }) }
  const { add = [] } = townOf(stops, tracks)
  yield { at: marks.end, say: `A new piece has two ends and covers two lacks. ${sum} ${sum % 2 ? 'halved and rounded up' : 'halved'} is ${all}${add.length ? `, for example ${list(add.map(piece))}` : ''}.`, vars: { lacks: sum }, town: draw({ more: add, tone: { good: loose }, paths: { good: add } }) }
}
// Any order, any direction, any numbers
function mixed(r, n, pairs) {
  const at = r.shuffle(upTo(n))
  return { stops: n, tracks: r.shuffle(pairs.map(([a, b]) => (r.chance(0.5) ? [at[a], at[b]] : [at[b], at[a]]))) }
}
// Some parts, each grown stop by stop, with many dead ends, and more pieces between stops that are close to each other
function town(r, n, parts, count) {
  const cuts = new Set([0]), pairs = [], part = Array(n).fill(0)
  for (let i = 0; i < parts; i++) cuts.add(r.int(0, n - 1))
  for (let i = 1, from = 0; i < n; i++) { if (cuts.has(i)) from = i; else pairs.push([i, r.int(Math.max(from, i - 40), i - 1)]); part[i] = from }
  const wild = Math.max(1, n >> 1)
  while (pairs.length < count) { const a = r.int(0, wild), b = Math.min(n - 1, a + r.int(1, 9)); if (a < b && part[a] === part[b]) pairs.push([a, b]); else pairs.push([0, Math.min(1, n - 1)]) }
  return mixed(r, n, pairs)
}
// A line with half of the stops, and one more stop hanging on each of them
function comb(r, n) {
  const half = n >> 1, pairs = upTo(half - 1).map((i) => [i, i + 1])
  for (let i = half; i < n; i++) pairs.push([i, Math.min(half - 1, i - half)])
  return mixed(r, n, pairs)
}
// The best way with one thing changed, for the answers that are wrong
function countWith({ lack = 'Math.max(0, 2 - w)', end = 'points === 1 ? 0 : Math.ceil(lacks / 2)', skip = 'i === by[x]' }) {
  return `
function fewestNewTracks(stops, tracks) {
  const near = Array.from({ length: stops }, () => []);
  tracks.forEach(([a, b], i) => { near[a].push([b, i]); near[b].push([a, i]); });
  const num = Array(stops).fill(-1), place = Array(stops).fill(0), up = Array(stops).fill(-1), by = Array(stops).fill(-1), order = [];
  let parts = 0;
  for (let start = 0; start < stops; start++) {
    if (num[start] >= 0) continue;
    parts++;
    num[start] = order.length;
    order.push(start);
    for (let x = start; x >= 0;) {
      if (place[x] === near[x].length) { x = up[x]; continue; }
      const [y, i] = near[x][place[x]++];
      if (num[y] >= 0) continue;
      num[y] = order.length;
      order.push(y);
      up[y] = x; by[y] = i; x = y;
    }
  }
  const low = num.slice(), group = Array(stops).fill(0), ways = [];
  for (let k = stops - 1; k >= 0; k--) {
    const x = order[k];
    for (const [y, i] of near[x]) if (!(${skip}) && num[y] < low[x]) low[x] = num[y];
    if (up[x] >= 0 && low[x] < low[up[x]]) low[up[x]] = low[x];
  }
  let weak = 0;
  for (const x of order) {
    if (low[x] < num[x]) { group[x] = group[up[x]]; continue; }
    group[x] = ways.length;
    ways.push(0);
    if (up[x] >= 0) { weak++; ways[group[x]]++; ways[group[up[x]]]++; }
  }
  const points = ways.length, ends = ways.filter((w) => w === 1).length;
  let lacks = 0;
  for (const w of ways) lacks += ${lack};
  return ${end};
}
`
}
