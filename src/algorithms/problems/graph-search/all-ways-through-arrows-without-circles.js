const places = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const runs = (n) => (n === 1 ? '1 run' : `${n} runs`)
const nextOf = (n, slopes) => { const next = places(n).map(() => []); for (const [a, b] of slopes) next[a].push(b); return next }
const pairs = (way) => way.slice(1).map((x, i) => [way[i], x])
// The first sample as a mountain: the top is above, the valley below
const spots = (n, slopes) => (String(slopes) === '0,1,0,2,1,3,2,3,2,5,3,5,1,4,3,4' ? { pos: [[1.5, 0], [0.6, 0.8], [2.4, 0.8], [1.5, 1.5], [0, 2.1], [2.4, 2.1]] } : {})
const hill = (n, slopes, more = {}) => ({ nodes: places(n), edges: slopes, ...spots(n, slopes), ...more })
// Is there a circle? Whoever has no slope leading in is taken away, as long as there is someone.
const runsInCircle = (n, slopes) => {
  const next = nextOf(n, slopes), into = Array(n).fill(0)
  for (const [, b] of slopes) into[b]++
  const free = places(n).filter((x) => !into[x])
  for (const x of free) for (const y of next[x]) if (--into[y] === 0) free.push(y)
  return free.length < n
}

export default {
  rank: 302,
  title: 'All ways from start to goal',
  known: ['backtracking on a DAG', 'path enumeration'],
  also: ['all paths from source to target', 'list all paths in an acyclic graph'],
  level: 'medium',
  sections: ['backtracking'],
  tags: ['backtracking', 'graph', 'depth-first search', 'recursion'],
  topics: ['graph-traversal', 'stacks', 'topological-sort'],
  about: 'Ski slopes lead down from the top of a mountain and meet again and again. List every run that takes you to the valley.',

  task: [
    'A ski area has `n` places, numbered from 0 to `n - 1`. Place 0 is the top of the mountain, place `n - 1` is the valley. A slope `[a, b]` leads from `a` down to `b`. Because all slopes lead downhill, you never come back to a place where you have been.',
    'A run begins at the top and ends in the valley. Return all runs, each as the list of the places it passes, from 0 to `n - 1`. The order of the runs does not matter. From some places no slope leads on, such as a snack bar: who ends up there has made no run.',
  ],
  call: {
    name: 'allRuns',
    takes: {
      n: { type: 'int', label: 'Places', min: 2, max: 15, most: 7 },
      slopes: { type: 'int[][]', label: 'Slopes (from, to)', min: 0, max: 14, least: 0, upTo: 105, most: 11 },
    },
    gives: 'int[][]',
    valid({ n, slopes }) {
      if (slopes.some((s) => s.length !== 2)) return 'Each slope needs two places, such as [0, 3].'
      const far = slopes.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no place ${far}. With ${n} places the last one is ${n - 1}.`
      if (new Set(slopes.map(String)).size < slopes.length) return 'The same slope is in the list twice.'
      if (runsInCircle(n, slopes)) return 'These slopes lead round in a circle. Slopes only lead downhill, so that cannot be.'
    },
  },
  examples: [
    { in: { n: 6, slopes: [[0, 1], [0, 2], [1, 3], [2, 3], [2, 5], [3, 5], [1, 4], [3, 4]] }, out: [[0, 1, 3, 5], [0, 2, 3, 5], [0, 2, 5]], why: 'Three runs reach the valley. Place 4 is a snack bar: three ways lead there as well, but none of them goes on.' },
    { in: { n: 4, slopes: [[0, 2], [2, 1], [1, 3], [0, 1], [2, 3]] }, out: [[0, 1, 3], [0, 2, 1, 3], [0, 2, 3]], why: 'The numbers say nothing about the height. From 2 a slope leads down to 1.' },
    { in: { n: 4, slopes: [[0, 1], [0, 2], [2, 1]] }, out: [], why: 'No slope leads to the valley, so there is no run at all.' },
  ],
  limits: [
    { is: '2 to 15 places', so: 'Each place between top and valley is on a run or not. With 13 of them there are up to 2¹³ = 8,192 runs.' },
    { is: '0 to 105 slopes', so: 'That is a slope between every two places, always from the higher one to the lower one.' },
  ],
  hints: [
    'Do it on the paper with a finger: go down until you are in the valley. How do you find the next run without beginning anew?',
    'Step back only to the last place where another slope leads down, and take that one. The way above it stays the same.',
    'One list is enough for the way you are on: put a place at the end when you go there, take it off when you step back. What do you have to write down when you reach the valley?',
  ],
  asks: {
    views: { hill: { type: 'graph', label: 'place 0 is the top, 5 the valley', directed: true } },
    *steps({ n, slopes }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, hill: hill(n, slopes, { tone: { now: [0], kept: [n - 1], ...tone }, paths }) })
      yield draw('Six places and the slopes between them, all leading down. Wanted is every way from the top 0 to the valley 5.')
      yield draw('One run goes 0, 1, 3, 5.', { good: [1, 3] }, { good: pairs([0, 1, 3, 5]) })
      yield draw('Another one is 0, 2, 3, 5. It shares its last slope with the first, but as a whole it is a different run.', { good: [2, 3] }, { good: pairs([0, 2, 3, 5]) })
      yield draw('From 2 you can also go straight to 5. That is the third run: 0, 2, 5.', { good: [2] }, { good: pairs([0, 2, 5]) })
      yield draw('0, 1, 4 is no run. From 4 no slope leads on, and it is not the valley.', { good: [1], bad: [4] }, { bad: pairs([0, 1, 4]) })
      yield draw('Asked for is the list of all three runs, in any order. Each one is written as its places from 0 to 5.', { good: [1, 2, 3], gone: [4] }, { good: [...pairs([0, 1, 3, 5]), ...pairs([0, 2, 3]), [2, 5]] })
    },
  },
  cases: [
    { name: 'Only top and valley', in: { n: 2, slopes: [[0, 1]] } },
    { name: 'No slopes', in: { n: 3, slopes: [] } },
    { name: 'One long run', in: { n: 6, slopes: [[0, 4], [4, 2], [2, 3], [3, 1], [1, 5]] } },
    { name: 'All slopes there can be', in: { n: 6, slopes: [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 3], [2, 4], [2, 5], [3, 4], [3, 5], [4, 5]] } },
    { name: 'A large dead end', in: { n: 7, slopes: [[0, 1], [0, 6], [1, 2], [1, 3], [2, 4], [3, 4], [2, 3], [4, 5]] } },
    { name: 'A second top that nobody starts from', in: { n: 5, slopes: [[1, 2], [0, 2], [2, 4], [1, 3], [3, 4]] } },
    { name: 'Forks one after the other', in: { n: 7, slopes: [[0, 2], [0, 1], [2, 3], [1, 3], [3, 5], [3, 4], [5, 6], [4, 6]] } },
  ],
  large: [10, 15],
  random(r, n = r.int(2, 6)) {
    const order = [0, ...r.shuffle(places(n).slice(1, -1)), n - 1], slopes = [], most = n > 7 ? 105 : 10
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (r.chance(n > 7 ? 0.7 : 0.55)) slopes.push([order[i], order[j]])
    return { n, slopes: r.shuffle(slopes).slice(0, most) }
  },
  // Every slope there can be
  worst: (n) => ({ n, slopes: places(n).flatMap((a) => places(n).slice(a + 1).map((b) => [a, b])) }),
  same: 'any order',

  approaches: [
    {
      id: 'extend-copies',
      name: 'Extend all started runs at the same time',
      time: 'O(n · 2ⁿ)', space: 'O(n · 2ⁿ)',
      cost: 'Up to 2ⁿ ways are started, and each is copied with its up to n places whenever it grows. All of them lie in memory side by side.',
      idea: [
        'Keep a line of started ways. At first there is one, which consists of the top alone.',
        'Take the way at the front and look where it ends. If that is the valley, it is a finished run. If not, make a copy for each slope that leads on from there, add the next place to the copy, and put it at the end of the line.',
      ],
      right: 'Every run grows out of the way that consists of 0 alone, one place after the other, and at each place a copy is made for every slope. So each run is built exactly once. As no slope leads back up, no way gets longer than n places, and the line runs empty.',
      use: 'When you want the shortest runs first, as they come out in this order. It needs a lot of memory.',
      views: { hill: { type: 'graph', label: 'place 0 is the top, the last place is the valley', directed: true }, waiting: { type: 'queue', label: 'started ways' }, found: { type: 'set', label: 'runs' } },
      *steps({ n, slopes }) {
        const next = nextOf(n, slopes), waiting = [[0]], found = []
        const draw = (at, say, vars = {}, tone = {}, paths = {}) => ({ at, say, vars, hill: hill(n, slopes, { tone, paths }), waiting: { cells: waiting.map((w) => w.join('-')) }, found: { cells: found.map((w) => w.join('-')) } })
        yield draw('begin', `Wanted is every way from 0 to ${n - 1}. Begin with a single way, the top alone.`, {}, { now: [0] })
        while (waiting.length) {
          const way = waiting.shift(), last = way.at(-1), text = way.join('-')
          if (last === n - 1) {
            found.push(way)
            yield draw(['take', 'run'], `${text} has come to the valley. It is a finished run, so write it down.`, { last }, { good: way }, { good: pairs(way) })
            continue
          }
          for (const to of next[last]) waiting.push([...way, to])
          yield draw(next[last].length ? ['take', 'grow'] : 'take', next[last].length ? `${way.length > 1 ? `${text} ends in ${last}` : `The first way is just the top ${last}`}. From there slopes lead to ${list(next[last])}, so ${next[last].length > 1 ? `make ${next[last].length} copies and extend each by one of them` : 'extend it by this place'}.` : `${text} ends in ${last}, and no slope leads on. This way is a dead end, forget it.`, { last }, next[last].length ? { pair: way.slice(0, -1), now: [last] } : { bad: way }, next[last].length ? { pair: pairs(way), now: next[last].map((x) => [last, x]) } : { bad: pairs(way) })
        }
        yield draw('end', `No started way is left. ${found.length ? `There ${found.length === 1 ? 'is' : 'are'} ${runs(found.length)}.` : 'None has reached the valley, so the list is empty.'}`, {}, { good: [...new Set(found.flat())] }, { good: found.flatMap(pairs) })
        return found
      },
      code: {
        python: `
from collections import deque

def all_runs(n, slopes):
    below = [[] for _ in range(n)]
    for a, b in slopes:
        below[a].append(b)

    runs = []
    waiting = deque([[0]])                         #@ begin
    while waiting:
        way = waiting.popleft()                    #@ take
        last = way[-1]                             #@ take
        if last == n - 1:
            runs.append(way)                       #@ run
            continue
        for place in below[last]:                  #@ grow
            waiting.append(way + [place])          #@ grow
    return runs                                    #@ end
`,
        js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) below[a].push(b);

  const runs = [];
  const waiting = [[0]];                             //@ begin
  for (const way of waiting) {                       //@ take
    const last = way[way.length - 1];                //@ take
    if (last === n - 1) {
      runs.push(way);                                //@ run
      continue;
    }
    for (const place of below[last]) {               //@ grow
      waiting.push([...way, place]);                 //@ grow
    }
  }
  return runs;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] allRuns(int n, int[][] slopes) {
    List<List<Integer>> below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    for (int[] slope : slopes) below.get(slope[0]).add(slope[1]);

    List<int[]> runs = new ArrayList<>();
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.add(new int[] {0});                      //@ begin
    while (!waiting.isEmpty()) {
      int[] way = waiting.poll();                    //@ take
      int last = way[way.length - 1];                //@ take
      if (last == n - 1) {
        runs.add(way);                               //@ run
        continue;
      }
      for (int place : below.get(last)) {            //@ grow
        int[] longer = Arrays.copyOf(way, way.length + 1);
        longer[way.length] = place;
        waiting.add(longer);                         //@ grow
      }
    }
    return runs.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<vector<int>> allRuns(int n, const vector<vector<int>>& slopes) {
  vector<vector<int>> below(n);
  for (const auto& slope : slopes) below[slope[0]].push_back(slope[1]);

  vector<vector<int>> runs;
  queue<vector<int>> waiting;
  waiting.push({0});                                 //@ begin
  while (!waiting.empty()) {
    vector<int> way = waiting.front();               //@ take
    waiting.pop();
    int last = way.back();                           //@ take
    if (last == n - 1) {
      runs.push_back(way);                           //@ run
      continue;
    }
    for (int place : below[last]) {                  //@ grow
      vector<int> longer = way;
      longer.push_back(place);
      waiting.push(longer);                          //@ grow
    }
  }
  return runs;                                       //@ end
}
`,
      },
    },
    {
      id: 'one-way',
      name: 'Go down one way, then step back',
      time: 'O(n · 2ⁿ)', space: 'O(n + m)',
      cost: 'Up to 2ⁿ ways are walked, dead ends included, and each run is copied once when it is finished. Besides the answer the m slopes, sorted by their upper place, and one way are kept.',
      idea: [
        'You can only ski one run at a time, so one list is enough: `way`, the places from the top to where you are. Take a slope and put its end on the list. Then do the same from there.',
        'In the valley, write a copy of the list into the answer. When all slopes of a place have been tried, take it off the list again and go on in the place above, with its next slope. This going and taking back is called backtracking.',
      ],
      right: 'From every place all slopes are tried, and before each of them the list is exactly the way from the top to this place, because everything below was taken off again. So for each run there is one moment when the list equals it, and then it is written down.',
      use: 'The usual way for “list all of them”. If many ways lead into dead ends, look at the next solution.',
      views: { hill: { type: 'graph', label: 'place 0 is the top, the last place is the valley', directed: true }, way: { type: 'stack', label: 'way: from the top to where you are' }, found: { type: 'set', label: 'runs' } },
      *steps({ n, slopes }) {
        const next = nextOf(n, slopes), way = [], found = []
        const draw = (at, say, tone = {}, line = 'pair') => ({ at, say, vars: { runs: found.length }, hill: hill(n, slopes, { tone: { pair: way.slice(0, -1), now: way.slice(-1), ...tone }, paths: { [line]: pairs(way) } }), way: { cells: way }, found: { cells: found.map((w) => w.join('-')) } })
        yield draw('begin', `Wanted is every way from 0 to ${n - 1}. One list holds the way you are on. It is still empty.`)
        const down = function* (place) {
          way.push(place)
          if (place === n - 1) {
            found.push([...way])
            yield draw(['go', 'run'], `Go to ${place}, the valley. The list is a run now: write down a copy of it.`, { good: way }, 'good')
          } else {
            yield next[place].length ? draw(['go', 'down'], way.length === 1 ? `Begin at the top: put ${place} on the list.` : `Go to ${place} and put it on the list.`) : draw('go', `Go to ${place}. No slope leads on from here, a dead end.`, { bad: [place] }, 'bad')
            for (const to of next[place]) yield* down(to)
          }
          way.pop()
          const last = way.at(-1)
          if (last === undefined) return
          const left = next[last].slice(next[last].indexOf(place) + 1)
          yield draw('back', `Take ${place} off again. You are back in ${last}, ${left.length ? `where a slope to ${left[0]} is not tried yet` : 'and all its slopes are tried'}.`)
        }
        yield* down(0)
        yield draw('end', `Every slope was tried from every way. ${found.length ? `There ${found.length === 1 ? 'is' : 'are'} ${runs(found.length)}.` : 'The valley was never reached, so the list is empty.'}`, { good: [...new Set(found.flat())] })
        return found
      },
      code: {
        python: `
def all_runs(n, slopes):
    below = [[] for _ in range(n)]
    for a, b in slopes:
        below[a].append(b)

    runs = []
    way = []                                       #@ begin

    def down(place):
        way.append(place)                          #@ go
        if place == n - 1:
            runs.append(way[:])                    #@ run
        else:
            for other in below[place]:             #@ go
                down(other)                        #@ down
        way.pop()                                  #@ back

    down(0)
    return runs                                    #@ end
`,
        js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) below[a].push(b);

  const runs = [];
  const way = [];                                    //@ begin

  function down(place) {
    way.push(place);                                 //@ go
    if (place === n - 1) {
      runs.push([...way]);                           //@ run
    } else {
      for (const other of below[place]) down(other); //@ go down
    }
    way.pop();                                       //@ back
  }

  down(0);
  return runs;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> below;
  static List<int[]> runs;
  static List<Integer> way;

  static void down(int place, int valley) {
    way.add(place);                                  //@ go
    if (place == valley) {
      runs.add(way.stream().mapToInt(Integer::intValue).toArray());   //@ run
    } else {
      for (int other : below.get(place)) down(other, valley);         //@ go down
    }
    way.remove(way.size() - 1);                      //@ back
  }

  static int[][] allRuns(int n, int[][] slopes) {
    below = new ArrayList<>();
    for (int i = 0; i < n; i++) below.add(new ArrayList<>());
    for (int[] slope : slopes) below.get(slope[0]).add(slope[1]);

    runs = new ArrayList<>();
    way = new ArrayList<>();                         //@ begin
    down(0, n - 1);
    return runs.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Skier {
  vector<vector<int>> below, runs;
  vector<int> way;                                   //@ begin
  int valley;

  void down(int place) {
    way.push_back(place);                            //@ go
    if (place == valley) {
      runs.push_back(way);                           //@ run
    } else {
      for (int other : below[place]) down(other);    //@ go down
    }
    way.pop_back();                                  //@ back
  }
};

vector<vector<int>> allRuns(int n, const vector<vector<int>>& slopes) {
  Skier skier;
  skier.below.resize(n);
  skier.valley = n - 1;
  for (const auto& slope : slopes) skier.below[slope[0]].push_back(slope[1]);
  skier.down(0);
  return skier.runs;                                 //@ end
}
`,
      },
    },
    {
      id: 'no-dead-ends',
      name: 'Close the dead ends first',
      time: 'O(m + n · k)', space: 'O(n + m)',
      cost: 'k is the number of runs. Marking looks at each of the m slopes once. After that every step belongs to a run, and a run has at most n places.',
      growth: false,
      idea: [
        'Stepping back can waste nearly all its time: behind one wrong slope there may be a thousand ways that all end at a snack bar. Whether a place leads to the valley does not depend on how you got there. So find it out once, before the first run.',
        'Begin in the valley and go up the slopes, against their direction. Every place you meet can reach the valley, all others are closed. Then list the runs as before, but take only slopes to open places.',
      ],
      right: 'A closed place has no way to the valley at all, so no run passes it, and leaving it out loses nothing. From an open place there is always a slope to another open one until you are in the valley. So every step down belongs to at least one run, and nothing is walked for nothing.',
      use: 'When the network has many dead ends, or when the goal can only be reached from a small part of it.',
      views: { hill: { type: 'graph', label: 'violet: open, faint: closed', directed: true }, way: { type: 'stack', label: 'way: from the top to where you are' }, found: { type: 'set', label: 'runs' } },
      *steps({ n, slopes }) {
        const above = places(n).map(() => []), open = [n - 1], way = [], found = []
        for (const [a, b] of slopes) above[b].push(a)
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { runs: found.length }, hill: hill(n, slopes, { tone, paths }), way: { cells: way }, found: { cells: found.map((w) => w.join('-')) } })
        yield draw('begin', `Wanted is every way from 0 to ${n - 1}. First find out which places lead to the valley at all. ${n - 1} itself does.`, { now: [n - 1] })
        for (const place of open) {
          const fresh = above[place].filter((x) => !open.includes(x))
          open.push(...fresh)
          if (above[place].length) yield draw('mark', `Look up from ${place}: ${list(above[place])} ${above[place].length > 1 ? 'have' : 'has'} a slope down to it. ${fresh.length ? `So ${list(fresh)} can reach the valley and ${fresh.length > 1 ? 'are' : 'is'} open.` : 'Nothing new.'}`, { kept: open.filter((x) => x !== place), now: [place] }, { now: above[place].map((x) => [x, place]) })
        }
        const closed = places(n).filter((x) => !open.includes(x)), shut = slopes.filter(([a, b]) => closed.includes(a) || closed.includes(b)), next = nextOf(n, slopes.filter(([, b]) => open.includes(b)))
        const show = (at, say, tone = {}, line = 'pair') => draw(at, say, { gone: closed, kept: open.filter((x) => !way.includes(x)), pair: way.slice(0, -1), now: way.slice(-1), ...tone }, { gone: shut, [line]: pairs(way) })
        if (!open.includes(0)) {
          yield show('none', `The top 0 was never met on the way up. So no run leads from it to the valley, and the list is empty.`)
          return []
        }
        yield show('close', closed.length ? `${list(closed)} ${closed.length > 1 ? 'were' : 'was'} never met: from there nobody gets to the valley. Close ${closed.length > 1 ? 'them' : 'it'}, and all ways into ${closed.length > 1 ? 'them' : 'it'} are saved.` : 'Every place was met, so there is no dead end on this mountain.')
        const down = function* (place) {
          way.push(place)
          if (place === n - 1) {
            found.push([...way])
            yield show(['go', 'run'], `${place} is the valley. The list is a run: write down a copy.`, { good: way }, 'good')
          } else {
            yield show(['go', 'down'], `${way.length === 1 ? `Begin at the top ${place}` : `Go to ${place}`}. Open from here: ${list(next[place])}.`)
            for (const to of next[place]) yield* down(to)
          }
          way.pop()
          const last = way.at(-1), left = last === undefined ? [] : next[last].slice(next[last].indexOf(place) + 1)
          if (left.length) yield show('back', `Take ${place} off again. In ${last} the slope to ${left[0]} is still open.`)
        }
        yield* down(0)
        yield show('end', `All open slopes are tried. There ${found.length === 1 ? 'is' : 'are'} ${runs(found.length)}, and no step was made that did not belong to one.`, { good: [...new Set(found.flat())] })
        return found
      },
      code: {
        python: `
def all_runs(n, slopes):
    above = [[] for _ in range(n)]
    for a, b in slopes:
        above[b].append(a)
    opened = [False] * n
    opened[n - 1] = True                           #@ begin
    waiting = [n - 1]                              #@ begin
    for place in waiting:
        for higher in above[place]:                #@ mark
            if not opened[higher]:                 #@ mark
                opened[higher] = True              #@ mark
                waiting.append(higher)
    if not opened[0]:                              #@ none
        return []                                  #@ none

    below = [[] for _ in range(n)]
    for a, b in slopes:
        if opened[b]:                              #@ close
            below[a].append(b)                     #@ close

    runs = []
    way = []

    def down(place):
        way.append(place)                          #@ go
        if place == n - 1:
            runs.append(way[:])                    #@ run
        else:
            for other in below[place]:             #@ go
                down(other)                        #@ down
        way.pop()                                  #@ back

    down(0)
    return runs                                    #@ end
`,
        js: `
function allRuns(n, slopes) {
  const above = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) above[b].push(a);
  const opened = Array(n).fill(false);
  opened[n - 1] = true;                              //@ begin
  const waiting = [n - 1];                           //@ begin
  for (const place of waiting) {
    for (const higher of above[place]) {             //@ mark
      if (opened[higher]) continue;                  //@ mark
      opened[higher] = true;                         //@ mark
      waiting.push(higher);
    }
  }
  if (!opened[0]) return [];                         //@ none

  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) if (opened[b]) below[a].push(b);   //@ close

  const runs = [], way = [];
  function down(place) {
    way.push(place);                                 //@ go
    if (place === n - 1) {
      runs.push([...way]);                           //@ run
    } else {
      for (const other of below[place]) down(other); //@ go down
    }
    way.pop();                                       //@ back
  }

  down(0);
  return runs;                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> below;
  static List<int[]> runs;
  static List<Integer> way;

  static void down(int place, int valley) {
    way.add(place);                                  //@ go
    if (place == valley) {
      runs.add(way.stream().mapToInt(Integer::intValue).toArray());   //@ run
    } else {
      for (int other : below.get(place)) down(other, valley);         //@ go down
    }
    way.remove(way.size() - 1);                      //@ back
  }

  static int[][] allRuns(int n, int[][] slopes) {
    List<List<Integer>> above = new ArrayList<>();
    below = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      above.add(new ArrayList<>());
      below.add(new ArrayList<>());
    }
    for (int[] slope : slopes) above.get(slope[1]).add(slope[0]);
    boolean[] opened = new boolean[n];
    opened[n - 1] = true;                            //@ begin
    List<Integer> waiting = new ArrayList<>(List.of(n - 1));          //@ begin
    for (int i = 0; i < waiting.size(); i++) {
      for (int higher : above.get(waiting.get(i))) { //@ mark
        if (opened[higher]) continue;                //@ mark
        opened[higher] = true;                       //@ mark
        waiting.add(higher);
      }
    }
    if (!opened[0]) return new int[0][];             //@ none
    for (int[] slope : slopes) {
      if (opened[slope[1]]) below.get(slope[0]).add(slope[1]);        //@ close
    }

    runs = new ArrayList<>();
    way = new ArrayList<>();
    down(0, n - 1);
    return runs.toArray(new int[0][]);               //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

struct Skier {
  vector<vector<int>> below, runs;
  vector<int> way;
  int valley;

  void down(int place) {
    way.push_back(place);                            //@ go
    if (place == valley) {
      runs.push_back(way);                           //@ run
    } else {
      for (int other : below[place]) down(other);    //@ go down
    }
    way.pop_back();                                  //@ back
  }
};

vector<vector<int>> allRuns(int n, const vector<vector<int>>& slopes) {
  vector<vector<int>> above(n);
  for (const auto& slope : slopes) above[slope[1]].push_back(slope[0]);
  vector<bool> opened(n, false);
  opened[n - 1] = true;                              //@ begin
  vector<int> waiting{n - 1};                        //@ begin
  for (size_t i = 0; i < waiting.size(); i++) {
    for (int higher : above[waiting[i]]) {           //@ mark
      if (opened[higher]) continue;                  //@ mark
      opened[higher] = true;                         //@ mark
      waiting.push_back(higher);
    }
  }
  if (!opened[0]) return {};                         //@ none

  Skier skier;
  skier.below.resize(n);
  skier.valley = n - 1;
  for (const auto& slope : slopes) {
    if (opened[slope[1]]) skier.below[slope[0]].push_back(slope[1]);   //@ close
  }
  skier.down(0);
  return skier.runs;                                 //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Marks each place as visited for good',
      js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) below[a].push(b);
  const runs = [], way = [], visited = new Set();
  function down(place) {
    if (place !== n - 1 && visited.has(place)) return;
    visited.add(place);
    way.push(place);
    if (place === n - 1) runs.push([...way]);
    else for (const other of below[place]) down(other);
    way.pop();
  }
  down(0);
  return runs;
}
`,
    },
    {
      name: 'Writes down the list itself, not a copy',
      js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) below[a].push(b);
  const runs = [], way = [];
  function down(place) {
    way.push(place);
    if (place === n - 1) runs.push(way);
    else for (const other of below[place]) down(other);
    way.pop();
  }
  down(0);
  return runs;
}
`,
    },
    {
      name: 'Counts a dead end as a run too',
      js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) below[a].push(b);
  const runs = [];
  function down(place, way) {
    if (!below[place].length) runs.push(way);
    for (const other of below[place]) down(other, [...way, other]);
  }
  down(0, [0]);
  return runs;
}
`,
    },
    {
      name: 'Only takes slopes to a place with a larger number',
      js: `
function allRuns(n, slopes) {
  const below = Array.from({ length: n }, () => []);
  for (const [a, b] of slopes) if (a < b) below[a].push(b);
  const runs = [];
  function down(place, way) {
    if (place === n - 1) runs.push(way);
    else for (const other of below[place]) down(other, [...way, other]);
  }
  down(0, [0]);
  return runs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Marking places as visited', text: 'If you only want to know whether the valley can be reached, one visit to each place is enough. Here every run counts, and many runs share places. No mark is needed, because the slopes never lead back.', wrong: 'Marks each place as visited for good', shows: { n: 5, slopes: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]] } },
    { title: 'Storing the list instead of a copy', text: 'There is only one list, and it goes on changing. If you put the list itself into the answer, all entries are the same list, and in the end it is empty.', wrong: 'Writes down the list itself, not a copy', shows: { n: 3, slopes: [[0, 1], [1, 2]] } },
    { title: 'Ending a run at any end', text: 'A place without a slope leading on is not always the valley. Only a way that ends in `n - 1` is a run.', wrong: 'Counts a dead end as a run too', shows: { n: 3, slopes: [[0, 1], [0, 2]] } },
    { title: 'Trusting the numbers', text: 'A smaller number does not mean higher up. The direction of a slope stands in the list, and only there.', wrong: 'Only takes slopes to a place with a larger number', shows: { n: 4, slopes: [[0, 2], [2, 1], [1, 3]] } },
    { title: 'Forgetting to take the place off again', text: 'Every place that goes on the list when you enter it has to leave it when you step back, in the valley too. Otherwise it stays in all runs that follow.' },
  ],
  questions: [
    { q: 'What if I only need the number of runs?', a: 'Then do not list them. The number of runs from a place is the sum of the numbers of the places its slopes lead to. Each place is worked out once, so this takes as long as looking at every slope once, even if there are billions of runs.' },
    { q: 'Why must there be no circle?', a: 'With a circle you could go round as often as you like, and there would be endlessly many ways. If a network has circles, people usually ask for ways that pass no place twice. Then a mark is needed that is taken back when you step back.' },
    { q: 'Can it be faster than 2ⁿ?', a: 'Not in general, because the answer itself can be that long, and every run has to be written down. What can be saved is the time for ways that lead nowhere. The third solution saves all of it.' },
    { q: 'What is backtracking?', a: 'Build an answer step by step in one place, go on as far as possible, and undo the last step to try another. Everything that is needed to go on is the list of steps made so far.' },
    { q: 'How do I get the runs with few places first?', a: 'Extend all started ways at the same time. Ways with fewer places are finished earlier there. Or collect all runs and sort them by length.' },
  ],
  related: ['walk-a-graph-to-the-end-first', 'is-there-a-way-between-two-points', 'order-tasks-by-what-they-need'],
}
