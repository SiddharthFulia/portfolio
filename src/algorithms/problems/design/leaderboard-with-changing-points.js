const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const climbers = (n) => (n === 1 ? '1 climber' : `${n} climbers`)
const pts = (n) => (n === 1 ? '1 point' : `${n} points`)
const signed = (x) => (x < 0 ? `${-x} fewer` : `${x} more`)
const totalsOf = (calls) => { const points = new Map(); for (const [verb, who, by] of calls) if (verb === 'change') points.set(who, (points.get(who) ?? 0) + by); else if (verb === 'reset') points.set(who, 0); return points }
const BOARD = { type: 'map', label: 'climbers and their points' }

export default {
  rank: 638,
  title: 'Leaderboard with changing points',
  known: ['Fenwick tree descent', 'bucket counts'],
  also: ['design a leaderboard', 'sum of the top k scores', 'live ranking'],
  level: 'medium',
  sections: ['search-trees', 'range-queries'],
  tags: ['design', 'fenwick tree', 'counting', 'hash map', 'sorting'],
  topics: ['fenwick-trees'],
  about: 'Climbers win and lose points all day long. Say at any moment how many points the best k of them have together.',

  task: [
    'A climbing hall keeps a board. Everybody starts at 0 points and has at most `top`. Build a class `ClimbBoard` for it. `change(climber, by)` adds points to a climber, a negative number takes some away. `reset(climber)` sets somebody back to 0.',
    '`best(k)` returns how many points the k best climbers have together. If fewer than k have points, all points count. A total never falls below 0 and never rises above `top`.',
  ],
  call: {
    kind: 'class',
    name: 'ClimbBoard',
    takes: {
      top: { type: 'int', label: 'Most points', min: 1, max: 10000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: -10000, max: 50000, least: 1, upTo: 50000, most: 14 },
    },
    does: { change: { takes: { climber: 'int', by: 'int' } }, reset: { takes: { climber: 'int' } }, best: { takes: { k: 'int' }, gives: 'int' } },
    valid({ top, calls }) {
      const points = new Map()
      for (const [verb, who, by] of calls) {
        if (who < 1) return `${verb} needs a number from 1 on.`
        if (verb === 'best') continue
        const now = verb === 'reset' ? 0 : (points.get(who) ?? 0) + by
        if (now < 0 || now > top) return `Climber ${who} would have ${now} points. A total stays between 0 and ${top}.`
        points.set(who, now)
      }
    },
  },
  examples: [
    { in: { top: 6, calls: [['change', 1, 4], ['change', 2, 3], ['change', 3, 4], ['change', 4, 1], ['best', 2], ['change', 2, 2], ['best', 2], ['reset', 3], ['best', 3]] }, out: [null, null, null, null, 8, null, 9, null, 10], why: 'First the two with 4 points are best. Then climber 2 has 5, and one of the two with 4 comes next. After the reset 5, 4 and 1 are left.' },
    { in: { top: 5, calls: [['change', 7, 5], ['change', 7, -3], ['change', 8, 3], ['best', 1], ['best', 4]] }, out: [null, null, null, 3, 5], why: 'Climber 7 had 5 points but has only 2 now, so 8 is ahead. Only two climbers have points, and all of theirs count for k = 4.' },
    { in: { top: 3, calls: [['change', 1, 2], ['change', 2, 2], ['change', 3, 2], ['best', 2], ['reset', 1], ['reset', 2], ['best', 2]] }, out: [null, null, null, 4, null, null, 2], why: 'Three climbers share the first place. Only two of them are asked for, so the answer is 4 and not 6.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'Sorting 25,000 climbers for each of 25,000 questions takes several billion steps.' },
    { is: 'Up to 10,000 points for each climber', so: 'There are never more than 10,000 different totals, however many climbers there are.' },
    { is: 'k from 1 to 50,000', so: 'k may be larger than the number of climbers.' },
  ],
  hints: [
    'Two climbers with 4 points each: does it matter for the answer which of them is taken first?',
    'Forget who has how many points, and count how many climbers have 1, 2, 3 points and so on. One change moves one climber. How do you read the best k out of these counts?',
    'Walking from the highest number of points down can still be long. How could you jump over many numbers at once, if you knew how many climbers they hold together and with how many points?',
  ],
  asks: {
    views: { board: BOARD },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, board: { pairs, tone } })
      yield draw('Four climbers have won points: 1 and 3 have 4 each, 2 has 3, and 4 has 1.', [[1, 4], [2, 3], [3, 4], [4, 1]])
      yield draw('best 2 asks how many points the two best have together. That is 4 + 4 = 8.', [[1, 4], [2, 3], [3, 4], [4, 1]], { good: [1, 3] }, { answer: 8 })
      yield draw('change 2 by 2: climber 2 wins two points more and has 5 now.', [[1, 4], [2, 5], [3, 4], [4, 1]], { now: [2] })
      yield draw('best 2 is 5 + 4 = 9. A second climber has 4 as well, but only two are asked for.', [[1, 4], [2, 5], [3, 4], [4, 1]], { good: [2, 1], bad: [3] }, { answer: 9 })
      yield draw('reset 3 sets climber 3 back to 0. What was won before no longer counts.', [[1, 4], [2, 5], [3, 0], [4, 1]], { bad: [3] })
      yield draw('best 3 is 5 + 4 + 1 = 10. Points change all the time, and the question may come at any moment.', [[1, 4], [2, 5], [3, 0], [4, 1]], { good: [2, 1, 4] }, { answer: 10 })
    },
  },
  hidden: [
    { name: 'Nobody has points', in: { top: 5, calls: [['best', 3], ['reset', 1], ['best', 1]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One climber', in: { top: 4, calls: [['change', 9, 4], ['best', 1], ['reset', 9], ['best', 1]] }, breaks: 'Code that leaves the old total on the board.', catches: ['Leaves the old total on the board'] },
    { name: 'All have the same points', in: { top: 3, calls: [['change', 1, 3], ['change', 2, 3], ['change', 3, 3], ['best', 1], ['best', 2], ['best', 3]] }, breaks: 'Code that counts equal totals only once.', catches: ['Takes everybody who is level with the k-th', 'Counts equal totals only once'] },
    { name: 'Step by step to the top', in: { top: 4, calls: [['change', 1, 1], ['change', 1, 1], ['change', 1, 1], ['change', 1, 1], ['best', 1]] }, breaks: 'Code that takes the change for the new total.', catches: ['Takes the change for the new total'] },
    { name: 'The best one falls back', in: { top: 8, calls: [['change', 1, 8], ['change', 2, 6], ['change', 3, 2], ['change', 1, -7], ['best', 1], ['best', 2], ['best', 3]] }, breaks: 'Code that takes the change for the new total, or that leaves the old total on the board.', catches: ['Leaves the old total on the board', 'Takes the change for the new total'] },
    { name: 'Back to 0 without a reset', in: { top: 5, calls: [['change', 1, 5], ['change', 1, -5], ['change', 2, 1], ['best', 1], ['best', 2]] }, breaks: 'Code that takes the change for the new total, or that leaves the old total on the board.', catches: ['Leaves the old total on the board', 'Takes the change for the new total'] },
    { name: 'Only one point possible', in: { top: 1, calls: [['change', 1, 1], ['change', 2, 1], ['best', 1], ['best', 5]] }, breaks: 'Code that takes everybody who is level with the k-th.', catches: ['Takes everybody who is level with the k-th', 'Counts equal totals only once'] },
    { name: 'k ends inside a crowd', in: { top: 7, calls: [['change', 1, 7], ['change', 2, 4], ['change', 3, 4], ['change', 4, 4], ['change', 5, 2], ['best', 3], ['best', 4], ['best', 5]] }, breaks: 'Code that counts equal totals only once, or that takes everybody who is level with the k-th.', catches: ['Takes everybody who is level with the k-th', 'Counts equal totals only once'] },
    { name: 'Every number of points once', in: { top: 7, calls: [['change', 1, 1], ['change', 2, 2], ['change', 3, 3], ['change', 4, 4], ['change', 5, 5], ['change', 6, 6], ['change', 7, 7], ['best', 1], ['best', 2], ['best', 3], ['best', 4], ['best', 6], ['best', 7]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Largest numbers', in: { top: 10000, calls: [['change', 50000, 10000], ['change', 1, 9999], ['best', 50000], ['change', 50000, -10000], ['best', 1]] }, breaks: 'Code that leaves the old total on the board.', catches: ['Leaves the old total on the board'] },
    { name: 'Nobody has climbed yet', in: { top: 1, calls: [['best', 1]] }, breaks: 'Code that adds up the best ones and does not ask whether there are any.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “Sort all totals when asked” and “Count the climbers with each number of points” run out of time here in some languages.', catches: ['sort-everybody', 'count-by-points: python', 'Takes everybody who is level with the k-th', 'Leaves the old total on the board'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: '“Sort all totals when asked” and “Count the climbers with each number of points” run out of time here in some languages.', catches: ['sort-everybody', 'count-by-points: python', 'Leaves the old total on the board'] },
  ],
  random(r, n = r.int(5, 13)) {
    const top = n > 13 ? 10000 : r.int(2, 8), people = n > 13 ? n >> 2 : 4, points = Array(people + 1).fill(0)
    return { top, calls: r.list(n, (i) => {
      const who = r.int(1, people), kind = i < n / 3 ? 'change' : r.pick(['change', 'change', 'best', 'best', 'best', 'reset'])
      if (kind === 'best') return ['best', r.int(1, n > 13 ? people : 5)]
      if (kind === 'reset') { points[who] = 0; return ['reset', who] }
      const now = r.int(0, top), by = now - points[who]
      points[who] = now
      return ['change', who, by]
    }) }
  },
  worst(n) {
    const half = Math.ceil(n / 2)
    return { top: 10000, calls: Array.from({ length: n }, (_, i) => (i < half ? ['change', i + 1, ((i * 7919) % 10000) + 1] : i % 8 ? ['best', n - (i % 7)] : ['reset', i - half + 1])) }
  },

  approaches: [
    {
      id: 'sort-everybody',
      name: 'Sort all totals when asked',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For n calls in total. A change is one step in the map. The slow call is `best`: it sorts all climbers, although hardly anything has changed since the last question.',
      idea: 'Keep a map from the climber to the points. `change` adds to the entry and `reset` writes a 0. For `best(k)` copy all totals into a list, sort it with the largest in front, and add up the first k.',
      right: 'The map always holds the true total of everybody. In the sorted list nobody behind place k has more points than somebody before it, so no other choice of k climbers has a larger sum.',
      use: 'If the question comes rarely, for example once in the evening. For a board on the wall that is read after every change it is too slow.',
      views: { board: BOARD, sorted: { type: 'row', label: 'all totals, sorted for this question', index: false } },
      *steps({ calls }) {
        const points = new Map(), out = [], some = [...totalsOf(calls).keys()]
        const draw = (at, say, tone = {}, sorted = [], k = 0, vars = {}) => ({ at, say, vars, board: { pairs: points, tone }, sorted: { cells: sorted, tone: { good: range(0, k), gone: range(k, sorted.length) } } })
        yield draw('begin', `The map knows how many points each climber has. ${some.length ? 'It is empty at first' : 'It stays empty here'}, everybody has 0.`)
        for (const [verb, who, by] of calls) {
          if (verb === 'best') {
            const sorted = [...points.values()].sort((a, b) => b - a), k = Math.min(who, sorted.length), sum = sorted.slice(0, k).reduce((a, b) => a + b, 0)
            yield draw('sort', `best ${who}: which are the largest totals? Copy ${sorted.length === 1 ? 'the only one' : sorted.length === 2 ? 'both' : `all ${sorted.length}`} and sort them. Every climber is touched for that.`, { now: [...points.keys()] }, sorted, 0, { k: who })
            yield draw('add', `${k > 1 ? `${sorted.slice(0, k).join(' + ')} = ${sum}` : `The sum is ${sum}`}. After that the sorted list is thrown away.`, {}, sorted, k, { k: who, answer: sum })
            out.push(sum)
            continue
          }
          if (verb === 'reset') { points.set(who, 0); yield draw('reset', `reset ${who}: write a 0. That is one step.`, { now: [who] }) } else { points.set(who, (points.get(who) ?? 0) + by); yield draw('change', `change ${who} by ${by}: the total is ${points.get(who)} now. That is one step.`, { now: [who] }) }
          out.push(null)
        }
        return out
      },
      code: {
        python: `
class ClimbBoard:
    def __init__(self, top):
        self.points = {}                                  #@ begin

    def change(self, climber, by):
        self.points[climber] = self.points.get(climber, 0) + by   #@ change

    def reset(self, climber):
        self.points[climber] = 0                          #@ reset

    def best(self, k):
        totals = sorted(self.points.values(), reverse=True)   #@ sort
        return sum(totals[:k])                            #@ add
`,
        js: `
class ClimbBoard {
  constructor(top) {
    this.points = new Map();                              //@ begin
  }
  change(climber, by) {
    this.points.set(climber, (this.points.get(climber) ?? 0) + by);   //@ change
  }
  reset(climber) {
    this.points.set(climber, 0);                          //@ reset
  }
  best(k) {
    const totals = [...this.points.values()].sort((a, b) => b - a);   //@ sort
    let sum = 0;                                          //@ add
    for (const p of totals.slice(0, k)) sum += p;         //@ add
    return sum;                                           //@ add
  }
}
`,
        java: `
import java.util.*;

class ClimbBoard {
  private final Map<Integer, Integer> points = new HashMap<>();   //@ begin

  ClimbBoard(int top) {}

  void change(int climber, int by) {
    points.merge(climber, by, Integer::sum);              //@ change
  }

  void reset(int climber) {
    points.put(climber, 0);                               //@ reset
  }

  int best(int k) {
    List<Integer> totals = new ArrayList<>(points.values());   //@ sort
    totals.sort(Collections.reverseOrder());              //@ sort
    int sum = 0;                                          //@ add
    for (int i = 0; i < k && i < totals.size(); i++) sum += totals.get(i);   //@ add
    return sum;                                           //@ add
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <unordered_map>
#include <vector>
using namespace std;

class ClimbBoard {
  unordered_map<int, int> points;                         //@ begin

 public:
  ClimbBoard(int top) {}

  void change(int climber, int by) {
    points[climber] += by;                                //@ change
  }

  void reset(int climber) {
    points[climber] = 0;                                  //@ reset
  }

  int best(int k) {
    vector<int> totals;                                   //@ sort
    for (auto& entry : points) totals.push_back(entry.second);   //@ sort
    sort(totals.begin(), totals.end(), greater<int>());   //@ sort
    int sum = 0;                                          //@ add
    for (int i = 0; i < k && i < (int)totals.size(); i++) sum += totals[i];   //@ add
    return sum;                                           //@ add
  }
};
`,
      },
    },
    {
      id: 'count-by-points',
      name: 'Count the climbers with each number of points',
      time: 'O(n · V)', space: 'O(n + V)', growth: false,
      cost: 'V is the largest number of points. A change touches two counters. `best` walks from the highest number of points down, in the worst case past all V counters.',
      idea: [
        'For the sum it does not matter who has 4 points, only how many have 4. So keep one counter for each number of points. When somebody goes from 3 to 5, the counter of 3 falls by one and that of 5 rises by one. Nobody else moves.',
        'The counters stand in the order of the points, so nothing has to be sorted. `best(k)` begins at the highest number and takes climbers until it has k. From the last counter it may need only some of them.',
        'Climbers with 0 points add nothing, so they are not counted.',
      ],
      right: 'Each climber with points is counted in exactly one counter, that of the present total. Whoever stands at a higher counter has more points, and at the same counter all are equal. So taking from the top down gives a largest sum, and it makes no difference which climbers of the last counter are taken.',
      use: 'If the number of points is small, say up to 100. Then this is short and quick, however many climbers there are.',
      views: { board: BOARD, people: { type: 'grid', label: 'how many climbers have 1, 2, 3 … points' } },
      *steps({ top, calls }) {
        const points = new Map(), people = Array(top + 1).fill(0), out = []
        const draw = (at, say, tone = {}, cells = {}, vars = {}) => ({ at, say, vars, board: { pairs: points, tone }, people: { rows: [people.slice(1)], top: range(1, top + 1), tone: Object.fromEntries(Object.entries(cells).map(([t, list]) => [t, list.filter((p) => p).map((p) => [0, p - 1])])) } })
        yield draw('begin', `One counter for each number of points from 1 to ${top}. They stand in order already, so there will be nothing to sort.`)
        for (const [verb, who, by] of calls) {
          if (verb === 'best') {
            let left = who, sum = 0
            const done = []
            for (let p = top; p > 0 && left; p--) {
              const take = Math.min(people[p], left), many = people[p]
              left -= take
              sum += take * p
              if (many) done.push(p)
              if (many || p === 1) yield draw('take', many ? `best ${who}: ${climbers(many)} with ${p}. ${take < many ? `Only ${take} more ${take === 1 ? 'is' : 'are'} needed, so add ${take} · ${p}` : `Take ${many === 1 ? 'this one' : 'all of them'} and add ${take} · ${p}`}. The sum is ${sum}.` : `best ${who}: the counters down to 1 are empty. Nobody else has points.`, {}, { good: done, now: many ? [] : [p] }, { k: left, sum })
            }
            out.push(sum)
            yield draw('answer', `The answer is ${sum}. Counters were read here, climbers were not touched.`, {}, { good: done }, { sum })
            continue
          }
          const old = points.get(who) ?? 0, now = verb === 'reset' ? 0 : old + by
          if (old) people[old]--
          if (now) people[now]++
          points.set(who, now)
          out.push(null)
          const said = old && now ? `Counter ${old} falls by one, counter ${now} rises by one` : old ? `Counter ${old} falls by one, and 0 is not counted` : now ? `Counter ${now} rises by one` : 'Nothing is counted at 0'
          yield draw(['move', ...(verb === 'reset' ? ['reset'] : [])], `${verb} ${who}: from ${old} to ${pts(now)}. ${old === now ? 'No counter changes' : said}.`, { now: [who] }, { bad: old === now ? [] : [old], now: old === now ? [] : [now] })
        }
        return out
      },
      code: {
        python: `
class ClimbBoard:
    def __init__(self, top):
        self.people = [0] * (top + 1)                     #@ begin
        self.points = {}                                  #@ begin

    def change(self, climber, by):
        old = self.points.get(climber, 0)
        self.people[old] -= 1                             #@ move
        self.people[old + by] += 1                        #@ move
        self.points[climber] = old + by                   #@ move

    def reset(self, climber):
        self.change(climber, -self.points.get(climber, 0))   #@ reset

    def best(self, k):
        total = 0
        for p in range(len(self.people) - 1, 0, -1):
            take = min(self.people[p], k)                 #@ take
            total += take * p                             #@ take
            k -= take                                     #@ take
            if k == 0:
                break
        return total                                      #@ answer
`,
        js: `
class ClimbBoard {
  constructor(top) {
    this.people = new Int32Array(top + 1);                //@ begin
    this.points = new Map();                              //@ begin
  }
  change(climber, by) {
    const old = this.points.get(climber) ?? 0;
    this.people[old]--;                                   //@ move
    this.people[old + by]++;                              //@ move
    this.points.set(climber, old + by);                   //@ move
  }
  reset(climber) {
    this.change(climber, -(this.points.get(climber) ?? 0));   //@ reset
  }
  best(k) {
    const { people } = this;
    let sum = 0;
    for (let p = people.length - 1; p > 0 && k > 0; p--) {
      const take = people[p] < k ? people[p] : k;         //@ take
      sum += take * p;                                    //@ take
      k -= take;                                          //@ take
    }
    return sum;                                           //@ answer
  }
}
`,
        java: `
import java.util.*;

class ClimbBoard {
  private final int[] people;                             //@ begin
  private final Map<Integer, Integer> points = new HashMap<>();   //@ begin

  ClimbBoard(int top) {
    people = new int[top + 1];                            //@ begin
  }

  void change(int climber, int by) {
    int old = points.getOrDefault(climber, 0);
    people[old]--;                                        //@ move
    people[old + by]++;                                   //@ move
    points.put(climber, old + by);                        //@ move
  }

  void reset(int climber) {
    change(climber, -points.getOrDefault(climber, 0));    //@ reset
  }

  int best(int k) {
    int sum = 0;
    for (int p = people.length - 1; p > 0 && k > 0; p--) {
      int take = Math.min(people[p], k);                  //@ take
      sum += take * p;                                    //@ take
      k -= take;                                          //@ take
    }
    return sum;                                           //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

class ClimbBoard {
  vector<int> people;                                     //@ begin
  unordered_map<int, int> points;                         //@ begin

 public:
  ClimbBoard(int top) : people(top + 1) {}                //@ begin

  void change(int climber, int by) {
    int& now = points[climber];
    people[now]--;                                        //@ move
    now += by;                                            //@ move
    people[now]++;                                        //@ move
  }

  void reset(int climber) {
    change(climber, -points[climber]);                    //@ reset
  }

  int best(int k) {
    int sum = 0;
    for (int p = (int)people.size() - 1; p > 0 && k > 0; p--) {
      int take = min(people[p], k);                       //@ take
      sum += take * p;                                    //@ take
      k -= take;                                          //@ take
    }
    return sum;                                           //@ answer
  }
};
`,
      },
    },
    {
      id: 'jump-with-a-fenwick-tree',
      name: 'Jump over many points with a Fenwick tree',
      time: 'O(V + n log V)', space: 'O(n + V)',
      cost: 'V is the largest number of points, up to 10,000. Then a change touches at most 28 bars and `best` looks at 14, where the walk before could take 10,000 steps.',
      idea: [
        'The slow call is `best`, because it goes down point by point. So sum up counters in advance: a bar stands for a stretch of points and knows how many climbers are in it and how many points they have together. Long bars let you jump.',
        'A Fenwick tree cuts the points into such bars. Here it counts from the top, so bar 1 stands for the highest number alone, bar 2 for the highest two, bar 4 for the highest four.',
        '`best(k)` tries the longest bar first. If it holds at most as many climbers as are still wanted, take it whole and go on behind it. If it holds more, leave it and try one half as long in the same place. In the end the climbers still missing all have the same points.',
      ],
      right: 'The bars taken lie side by side from the highest points down, without gap or overlap. A bar is left out only if it holds more climbers than are wanted, so the search ends inside its stretch, and the next bar covers the upper half of it. When the length 1 has been tried, one number of points is left, and it has enough climbers for the rest.',
      use: 'When points change and the question comes just as often. If the points can be a billion, use a balanced search tree by points that keeps both sums in every node.',
      views: { board: BOARD, bars: { type: 'intervals', label: 'each bar: climbers, and their points together' } },
      *steps({ top, calls }) {
        const points = new Map(), people = Array(top + 1).fill(0), sums = Array(top + 1).fill(0), out = [], high = Math.floor(Math.log2(top)), small = top <= 16
        const draw = (at, say, tone = {}, marks = {}, vars = {}) => {
          const used = small ? range(1, top + 1) : [top]
          return { at, say, vars, board: { pairs: points, tone }, bars: { bars: used.map((i) => [top - i, top - i + lowest(i), `${people[i]}, ${sums[i]}`]), row: used.map((i) => (small ? high - Math.log2(lowest(i)) : 0)), tone: Object.fromEntries(Object.entries(marks).map(([t, list]) => [t, list.map((i) => used.indexOf(i)).filter((i) => i >= 0)])) } }
        }
        const spanOf = (i) => (lowest(i) === 1 ? `${top + 1 - i}` : `${top + 1 - i} to ${top - i + lowest(i)}`)
        const upFrom = (p) => { const list = []; if (p) for (let i = top + 1 - p; i <= top; i += lowest(i)) list.push(i); return list }
        yield draw('begin', 'Each bar stands for the points below it on the scale, without the number at its left end. “2, 8” means: 2 climbers with 8 points together. All are empty at first.', {}, {}, { top })
        for (const [verb, who, by] of calls) {
          if (verb === 'best') {
            let at = 0, left = who, sum = 0, step = 1
            const taken = []
            while (step * 2 <= top) step *= 2
            for (; step; step >>= 1) {
              const next = at + step
              if (next > top) continue
              if (people[next] <= left) {
                left -= people[next]; sum += sums[next]; at = next; taken.push(next)
                yield draw(['look', 'take'], `best ${who}: the bar of ${spanOf(next)} holds ${climbers(people[next])}${people[next] ? `, not more than we want. Take it whole: ${pts(sums[next])}` : '. Nothing to take there, go on behind it'}.`, {}, { good: taken }, { k: left, sum })
              } else yield draw('look', `best ${who}: the bar of ${spanOf(next)} holds ${climbers(people[next])}, but only ${left} ${left === 1 ? 'is' : 'are'} ${taken.length ? 'still ' : ''}wanted. Leave it${step > 1 ? ' and try a shorter one' : ''}.`, {}, { good: taken, bad: [next] }, { k: left, sum })
            }
            const rest = at < top && left ? left * (top - at) : 0
            sum += rest
            out.push(sum)
            yield draw('rest', rest ? `The ${left === 1 ? 'climber' : `${left} climbers`} still missing ${left === 1 ? 'has' : 'have'} ${pts(top - at)}${left > 1 ? ' each' : ''}. So add ${left > 1 ? `${left} · ${top - at}` : rest}, and the answer is ${sum}.` : `${left ? 'Nobody else has points' : who === 1 ? 'The one that was wanted is found' : who === 2 ? 'Both are found' : `All ${who} are found`}. The answer is ${sum}.`, {}, { good: taken }, { sum })
            continue
          }
          const old = points.get(who) ?? 0, now = verb === 'reset' ? 0 : old + by, less = upFrom(old), more = upFrom(now), both = less.filter((i) => more.includes(i))
          for (const i of less) { people[i]--; sums[i] -= old }
          for (const i of more) { people[i]++; sums[i] += now }
          points.set(who, now)
          out.push(null)
          const parts = [less.length ? `leaves the ${less.length === 1 ? 'bar' : `${less.length} bars`} above ${old}` : '', more.length ? `joins the ${more.length === 1 ? 'bar' : `${more.length} bars`} above ${now}` : ''].filter(Boolean)
          yield draw(['move', ...(verb === 'reset' ? ['reset'] : [])], `${verb} ${who}: ${old && verb === 'change' ? `${signed(by)}, so ${now}` : pts(now)} now. ${parts.length ? `The climber ${parts.join(' and ')}. No other bar changes` : 'No bar has to change'}.`, { now: [who] }, { bad: less.filter((i) => !both.includes(i)), now: more })
        }
        return out
      },
      code: {
        python: `
class ClimbBoard:
    def __init__(self, top):
        self.top = top
        self.people = [0] * (top + 1)                     #@ begin
        self.sums = [0] * (top + 1)                       #@ begin
        self.points = {}

    def change(self, climber, by):
        old = self.points.get(climber, 0)
        self.enter(old, -1)                               #@ move
        self.enter(old + by, 1)                           #@ move
        self.points[climber] = old + by                   #@ move

    def reset(self, climber):
        self.change(climber, -self.points.get(climber, 0))   #@ reset

    def enter(self, points, people):
        i = self.top + 1 - points
        while i <= self.top:
            self.people[i] += people
            self.sums[i] += people * points
            i += i & -i

    def best(self, k):
        at, total = 0, 0
        step = 1 << self.top.bit_length()
        while step > 1:
            step //= 2
            bar = at + step
            if bar <= self.top and self.people[bar] <= k:   #@ look
                k -= self.people[bar]                     #@ take
                total += self.sums[bar]                   #@ take
                at = bar                                  #@ take
        return total + k * (self.top - at)                #@ rest
`,
        js: `
class ClimbBoard {
  constructor(top) {
    this.top = top;
    this.people = new Int32Array(top + 1);                //@ begin
    this.sums = new Int32Array(top + 1);                  //@ begin
    this.points = new Map();
  }
  change(climber, by) {
    const old = this.points.get(climber) ?? 0;
    this.enter(old, -1);                                  //@ move
    this.enter(old + by, 1);                              //@ move
    this.points.set(climber, old + by);                   //@ move
  }
  reset(climber) {
    this.change(climber, -(this.points.get(climber) ?? 0));   //@ reset
  }
  enter(points, people) {
    for (let i = this.top + 1 - points; i <= this.top; i += i & -i) {
      this.people[i] += people;
      this.sums[i] += people * points;
    }
  }
  best(k) {
    let at = 0, sum = 0, step = 1;
    while (step * 2 <= this.top) step *= 2;
    for (; step > 0; step >>= 1) {
      const bar = at + step;
      if (bar <= this.top && this.people[bar] <= k) {     //@ look
        k -= this.people[bar];                            //@ take
        sum += this.sums[bar];                            //@ take
        at = bar;                                         //@ take
      }
    }
    return sum + k * (this.top - at);                     //@ rest
  }
}
`,
        java: `
import java.util.*;

class ClimbBoard {
  private final int top;
  private final int[] people, sums;                       //@ begin
  private final Map<Integer, Integer> points = new HashMap<>();

  ClimbBoard(int top) {
    this.top = top;
    people = new int[top + 1];                            //@ begin
    sums = new int[top + 1];                              //@ begin
  }

  void change(int climber, int by) {
    int old = points.getOrDefault(climber, 0);
    enter(old, -1);                                       //@ move
    enter(old + by, 1);                                   //@ move
    points.put(climber, old + by);                        //@ move
  }

  void reset(int climber) {
    change(climber, -points.getOrDefault(climber, 0));    //@ reset
  }

  private void enter(int total, int climbers) {
    for (int i = top + 1 - total; i <= top; i += i & -i) {
      people[i] += climbers;
      sums[i] += climbers * total;
    }
  }

  int best(int k) {
    int at = 0, sum = 0;
    for (int step = Integer.highestOneBit(top); step > 0; step /= 2) {
      int bar = at + step;
      if (bar <= top && people[bar] <= k) {               //@ look
        k -= people[bar];                                 //@ take
        sum += sums[bar];                                 //@ take
        at = bar;                                         //@ take
      }
    }
    return sum + k * (top - at);                          //@ rest
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class ClimbBoard {
  int top;
  vector<int> people, sums;                               //@ begin
  unordered_map<int, int> points;

  void enter(int total, int climbers) {
    for (int i = top + 1 - total; i <= top; i += i & -i) {
      people[i] += climbers;
      sums[i] += climbers * total;
    }
  }

 public:
  ClimbBoard(int top) : top(top), people(top + 1), sums(top + 1) {}   //@ begin

  void change(int climber, int by) {
    int old = points[climber];
    enter(old, -1);                                       //@ move
    enter(old + by, 1);                                   //@ move
    points[climber] = old + by;                           //@ move
  }

  void reset(int climber) {
    change(climber, -points[climber]);                    //@ reset
  }

  int best(int k) {
    int at = 0, sum = 0, step = 1;
    while (step * 2 <= top) step *= 2;
    for (; step > 0; step /= 2) {
      int bar = at + step;
      if (bar <= top && people[bar] <= k) {               //@ look
        k -= people[bar];                                 //@ take
        sum += sums[bar];                                 //@ take
        at = bar;                                         //@ take
      }
    }
    return sum + k * (top - at);                          //@ rest
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes everybody who is level with the k-th',
      js: `
class ClimbBoard {
  constructor(top) { this.people = Array(top + 1).fill(0); this.points = new Map(); }
  change(climber, by) {
    const old = this.points.get(climber) ?? 0;
    this.people[old]--;
    this.people[old + by]++;
    this.points.set(climber, old + by);
  }
  reset(climber) { this.change(climber, -(this.points.get(climber) ?? 0)); }
  best(k) {
    let sum = 0;
    for (let p = this.people.length - 1; p > 0 && k > 0; p--) { sum += this.people[p] * p; k -= this.people[p]; }
    return sum;
  }
}
`,
    },
    {
      name: 'Counts equal totals only once',
      js: `
class ClimbBoard {
  constructor(top) { this.points = new Map(); }
  change(climber, by) { this.points.set(climber, (this.points.get(climber) ?? 0) + by); }
  reset(climber) { this.points.set(climber, 0); }
  best(k) {
    const totals = [...new Set(this.points.values())].sort((a, b) => b - a);
    return totals.slice(0, k).reduce((a, b) => a + b, 0);
  }
}
`,
    },
    {
      name: 'Leaves the old total on the board',
      js: `
class ClimbBoard {
  constructor(top) { this.people = Array(top + 1).fill(0); this.points = new Map(); }
  change(climber, by) {
    const now = (this.points.get(climber) ?? 0) + by;
    this.people[now]++;
    this.points.set(climber, now);
  }
  reset(climber) { this.points.set(climber, 0); }
  best(k) {
    let sum = 0;
    for (let p = this.people.length - 1; p > 0 && k > 0; p--) { const take = Math.min(this.people[p], k); sum += take * p; k -= take; }
    return sum;
  }
}
`,
    },
    {
      name: 'Takes the change for the new total',
      js: `
class ClimbBoard {
  constructor(top) { this.points = new Map(); }
  change(climber, by) { this.points.set(climber, by); }
  reset(climber) { this.points.set(climber, 0); }
  best(k) {
    return [...this.points.values()].sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking a whole crowd at the end', text: 'Three climbers have 2 points each and two are asked for. The last counter may hold more climbers than are still missing, so take only as many as you need.', wrong: 'Takes everybody who is level with the k-th', shows: { top: 3, calls: [['change', 1, 2], ['change', 2, 2], ['change', 3, 2], ['best', 2]] } },
    { title: 'Counting numbers instead of climbers', text: 'Two climbers with 4 points give 8 together. If you gather the totals in a set, the second 4 gets lost.', wrong: 'Counts equal totals only once', shows: { top: 5, calls: [['change', 1, 4], ['change', 2, 4], ['best', 2]] } },
    { title: 'Forgetting to take the old total off', text: 'A climber who goes from 3 to 5 has to leave the counter of 3. Otherwise the same person stands on the board twice.', wrong: 'Leaves the old total on the board', shows: { top: 5, calls: [['change', 1, 3], ['change', 1, 2], ['best', 2]] } },
    { title: 'Reading `by` as the new total', text: 'The call says how much is added or taken away. The new total has to be worked out from the old one, so the board needs to remember it for everybody.', wrong: 'Takes the change for the new total', shows: { top: 6, calls: [['change', 1, 2], ['change', 1, 3], ['best', 1]] } },
  ],
  questions: [
    { q: 'Why is there no need to sort?', a: 'The points are whole numbers in a small range, and the counters stand in the order of the points from the beginning. Whoever wins points only changes the counter. The same idea sorts a list of small numbers by counting.' },
    { q: 'Why does the tree count from the highest points down?', a: 'A Fenwick tree is good at sums that begin at its first place. The best climbers have the most points, so the highest number of points gets place 1. For `top` = 6 the points p stand at place 7 − p.' },
    { q: 'Can the same board tell the place of one climber?', a: 'Yes. Add up the climbers in all bars above the points of this one, and add 1. That is again a sum from the first place on, so it takes about log V steps.' },
    { q: 'What if there is no upper limit for the points?', a: 'Then counters for every number would take too much room. Use a balanced search tree sorted by points, in which every node also knows how many climbers are below it and how many points they have together. `best` walks down one path.' },
    { q: 'Would a heap not be enough?', a: 'A heap gives the best climber at once, but for the best k you have to take out k of them and put them back. That costs k · log n, and k may be as large as the number of climbers.' },
  ],
  related: ['how-many-scored-better', 'the-k-th-number-still-in-the-row', 'sort-small-numbers-by-counting', 'k-most-frequent-values'],
}
