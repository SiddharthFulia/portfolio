const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LEFT = ['line 1', 'line 2']
const timeOf = (way, { first, second, change }) => way.reduce((sum, line, i) => sum + (line === 1 ? first[i] : second[i]) + (i && way[i - 1] !== line ? change : 0), 0)
const cellsOf = (way) => way.map((line, i) => [line - 1, i])
const arrowsOf = (way) => way.slice(1).map((line, i) => [[way[i] - 1, i], [line - 1, i + 1]])
const changesOf = (way) => way.filter((line, i) => i && line !== way[i - 1]).length

export default {
  rank: 19010,
  title: 'Two production lines',
  also: ['assembly line scheduling', 'two assembly lines with transfer time', 'switch between two machines'],
  level: 'medium',
  parts: { 'dp-sequences': 'house-robber' },
  tags: ['dynamic programming'],
  topics: [],
  about: 'The same stations stand on two lines, each with its own speed. Find the quickest way through when changing lines takes time.',

  task: [
    'A jam factory has two lines side by side. Both have the same stations in the same order: wash, cook, fill, label and so on. Station `i` takes `first[i]` seconds on line 1 and `second[i]` seconds on line 2.',
    'Every jar passes all stations once. It may begin on either line. Between two stations it can be carried over to the other line, which takes `change` seconds each time.',
    'Return a list with a 1 or a 2 for each station: the lines a jar takes on a quickest way through. If several ways are equally quick, any of them is right.',
  ],
  call: {
    name: 'quickestWay',
    takes: {
      first: { type: 'int[]', label: 'Seconds on line 1', min: 1, max: 1000, least: 1, upTo: 200000, most: 7 },
      second: { type: 'int[]', label: 'Seconds on line 2', min: 1, max: 1000, least: 1, upTo: 200000, most: 7 },
      change: { type: 'int', label: 'Seconds for a change', min: 0, max: 1000, most: 1000 },
    },
    gives: 'int[]',
    valid: ({ first, second }) => (first.length === second.length ? undefined : 'Both lines need the same number of stations.'),
  },
  same: (got, want, input) => Array.isArray(got) && got.length === input.first.length && got.every((line) => line === 1 || line === 2) && timeOf(got, input) === timeOf(want, input),
  examples: [
    { in: { first: [4, 2, 8, 7, 7, 2], second: [3, 7, 3, 4, 9, 5], change: 3 }, out: [1, 1, 2, 2, 1, 1], why: 'The stations take 4 + 2 + 3 + 4 + 7 + 2 = 22 seconds, and two changes take 6, so 28 in all. Beginning on line 2 would save a second and cost a third change.' },
    { in: { first: [1, 4, 4, 4], second: [9, 2, 2, 2], change: 5 }, out: [1, 2, 2, 2], why: 'The change pays only over three stations: 5 seconds more once, and 2 seconds less at each of them. That makes 12 instead of 13.' },
    { in: { first: [6, 5], second: [5, 6], change: 2 }, out: [1, 1], why: 'Line 1 takes 11 seconds from start to end, and so does line 2. `[2, 2]` is right as well. Changing over to the faster machine takes 12.' },
  ],
  limits: [
    { is: '1 to 200,000 stations', so: 'Each station doubles the number of ways. From 30 stations on there are more than a billion.' },
    { is: 'Each station takes 1 to 1,000 seconds', so: 'The whole way takes 200 million seconds at most. That fits into 32 bits.' },
    { is: 'A change takes 0 to 1,000 seconds', so: 'It can be free, and it can cost more than any station saves.' },
  ],
  hints: [
    'Suppose a jar has just left station 5. What do you have to know about its way so far to plan the rest?',
    'Only its line and the time on the clock. So for each station two numbers are enough: the best time to leave it on line 1, and on line 2. How do you get the next two from them?',
    'The two numbers give the time, but not yet the lines. Write down for both where the jar came from, and read these notes from the end.',
  ],
  asks: {
    views: { times: { type: 'grid', label: 'seconds at each station' } },
    *steps({ first, second, change }) {
      const n = first.length, draw = (say, way, look) => ({ say, times: { rows: [first, second], top: range(0, n), left: LEFT, ...(way && { tone: { [look]: cellsOf(way) }, arrows: arrowsOf(way) }) } })
      yield { say: `${n} stations, one after the other. The first one takes 4 seconds on line 1 and 3 on line 2.`, times: { rows: [first, second], top: range(0, n), left: LEFT, tone: { now: [[0, 0], [1, 0]] } } }
      yield draw('A jar can stay on line 1 from start to end. That takes 4 + 2 + 8 + 7 + 7 + 2 = 30 seconds.', first.map(() => 1), 'pair')
      yield draw(`Always the faster machine: 21 seconds at the stations, but three changes of ${change} seconds. That makes 30 again.`, [2, 1, 2, 2, 1, 1], 'bad')
      yield draw('This way has two changes: 22 + 3 + 3 = 28 seconds. No other one is as quick.', [1, 1, 2, 2, 1, 1], 'good')
      yield draw('Asked for are the lines, not the time. Return 1, 1, 2, 2, 1, 1.', [1, 1, 2, 2, 1, 1], 'good')
    },
  },
  hidden: [
    { name: 'One station', in: { first: [5], second: [3], change: 4 }, breaks: 'Code that puts every jar on line 1 first and lets it pay for line 2. Here the jar can begin on line 2 for nothing.', catches: ['Always begins on line 1', 'Ends on line 1 without a look'] },
    { name: 'Changing is free', in: { first: [2, 9, 1, 8], second: [7, 3, 6, 4], change: 0 }, breaks: 'Code that never leaves its line. With a price of 0 the faster machine is best at every station.', catches: ['Stays on one line from start to end'] },
    { name: 'One fast machine on the other line', in: { first: [3, 5, 3], second: [9, 4, 9], change: 2 }, breaks: 'Going over for each faster machine. It saves 1 second here and costs 2 for the way there and 2 for the way back.', catches: ['Takes the faster machine at every station'] },
    { name: 'Small gains that add up', in: { first: [1, 4, 4, 4, 4], second: [8, 2, 2, 2, 2], change: 5 }, breaks: 'Going over only if it pays at this very station. Each one saves 2 seconds, and only all four together are worth the 5.', catches: ['Changes only when it pays at once', 'Writes down which line is ahead'] },
    { name: 'The other line wins at the end', in: { first: [2, 2, 2, 9], second: [9, 9, 9, 1], change: 3 }, breaks: 'Code that reads its notes from line 1 without comparing both times at the last station.', catches: ['Ends on line 1 without a look', 'Stays on one line from start to end'] },
    { name: 'The lead changes, the jar does not', in: { first: [2, 6, 2, 6], second: [4, 3, 4, 3], change: 4 }, breaks: 'Writing down which line is ahead at each station. Line 1 is ahead at first, but the best way was on line 2 from the beginning.', catches: ['Writes down which line is ahead'] },
    { name: 'All machines alike', in: { first: [4, 4, 4, 4], second: [4, 4, 4, 4], change: 1 }, breaks: 'Code that changes when both ways are equally quick. Nothing is gained here, and each change costs a second.' },
    { name: 'Largest and smallest numbers', in: { first: [1000, 1, 1000], second: [1, 1000, 1], change: 1000 }, breaks: 'Going over for each faster machine. The station in the middle saves 999 seconds, and the way there and back takes 2,000.', catches: ['Takes the faster machine at every station'] },
    { name: 'Largest size, one second at a time', size: 200000, make: (r, n) => ({ first: range(0, n).map((i) => (i ? 3 : 1)), second: range(0, n).map((i) => (i ? 2 : 1000)), change: 1000 }), want: ({ first }) => first.map(() => 2), breaks: 'Judging a change by the next station. Line 2 saves 1 second at each of 199,999 stations, never enough at once.', catches: ['every-way', 'Changes only when it pays at once', 'Writes down which line is ahead'] },
    { name: 'Largest size, fast and slow in turn', size: 200000, make: (r, n) => ({ first: range(0, n).map((i) => (i % 2 ? 1000 : 1)), second: range(0, n).map((i) => (i % 2 ? 1 : 1000)), change: 1000 }), want: ({ first }) => first.map(() => 1), breaks: 'Following the fast machines from line to line. Each change costs 1,000 seconds and saves 999.', catches: ['every-way', 'Takes the faster machine at every station'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying the ways one by one. Their number has more than 60,000 digits.', catches: ['every-way', 'Takes the faster machine at every station', 'Changes only when it pays at once', 'Stays on one line from start to end'] },
  ],
  random: (r, n = r.int(1, 7)) => (n > 7 ? { first: r.ints(n, 1, 1000), second: r.ints(n, 1, 1000), change: r.int(200, 500) } : { first: r.ints(n, 1, 9), second: r.ints(n, 1, 9), change: r.int(0, 6) }),
  worst: (n) => ({ first: range(0, n).map((i) => (i * 7 + 3) % 10 + 1), second: range(0, n).map((i) => (i * 3 + 5) % 11 + 1), change: 4 }),

  approaches: [
    {
      id: 'every-way',
      name: 'Try every way through',
      time: 'O(2ⁿ · n)', space: 'O(1)',
      cost: 'Two choices at each of n stations make 2ⁿ ways, and adding one up takes n steps. For 20 stations that is 20 million steps, for 30 already 32 billion.',
      idea: [
        'A way is a row of choices, one for each station. Write a 0 for line 1 and a 1 for line 2, and the row reads like a number in binary. So counting from 0 up gives every way once.',
        'For each of them add up the stations and the changes, and keep the one that takes least.',
      ],
      right: 'Each way through is one row of zeros and ones, and the counter passes all rows of this length. So the quickest way is among them, and no comparison can throw it out, because only a quicker one takes its place.',
      use: 'For up to 20 stations, and to check a faster solution.',
      views: { times: { type: 'grid', label: 'seconds at each station' } },
      *steps({ first, second, change }) {
        const n = first.length, all = 2 ** n, draw = (at, say, vars, way, look) => ({ at, say, vars, times: { rows: [first, second], top: range(0, n), left: LEFT, tone: way ? { [look]: cellsOf(way) } : {}, arrows: way ? arrowsOf(way) : [] } })
        yield draw('plan', `${n === 1 ? 'The one station' : `Each of the ${n} stations`} can be passed on line 1 or line 2. That makes ${all} ways. Try them all.`, {})
        let best = Infinity, kept = [], since = 0
        for (let plan = 0; plan < all; plan++) {
          const way = range(0, n).map((i) => ((plan >> i) & 1) + 1), time = timeOf(way, { first, second, change }), turns = changesOf(way)
          if (time < best) {
            best = time
            kept = way
            yield draw(['add', ...(turns ? ['change'] : []), 'better'], `${since ? `After ${since} ${since === 1 ? 'way that was' : 'ways that were'} no quicker: ` : ''}lines ${way.join(', ')} take ${time} s${turns ? `, ${turns === 1 ? 'one change' : `${turns} changes`} included` : ''}. ${plan ? 'The quickest so far.' : 'This is the first one.'}`.replace(/^l/, 'L'), { plan, time, best }, way, 'good')
            since = 0
          } else since++
        }
        yield draw('end', `All ${all} ways are tried${since ? `, and the last ${since === 1 ? 'one was' : `${since} were`} no quicker` : ''}. ${best} s is the best time.`, { best }, kept, 'good')
        return kept
      },
      code: {
        python: `
def quickest_way(first, second, change):
    n, best, best_plan = len(first), float('inf'), 0
    for plan in range(2 ** n):                     #@ plan
        time, before = 0, plan & 1
        for i in range(n):
            line = plan >> i & 1                   #@ add
            time += second[i] if line else first[i]  #@ add
            if line != before:
                time += change                     #@ change
            before = line
        if time < best:                            #@ better
            best, best_plan = time, plan           #@ better
    return [(best_plan >> i & 1) + 1 for i in range(n)]  #@ end
`,
        js: `
function quickestWay(first, second, change) {
  const n = first.length;
  let best = Infinity, bestPlan = 0;
  for (let plan = 0; plan < 2 ** n; plan++) {        //@ plan
    let time = 0, before = plan & 1;
    for (let i = 0; i < n; i++) {
      const line = (plan >> i) & 1;                  //@ add
      time += line ? second[i] : first[i];           //@ add
      if (line !== before) time += change;           //@ change
      before = line;
    }
    if (time < best) {                               //@ better
      best = time;                                   //@ better
      bestPlan = plan;                               //@ better
    }
  }
  return first.map((_, i) => ((bestPlan >> i) & 1) + 1);  //@ end
}
`,
        java: `
class Solution {
  static int[] quickestWay(int[] first, int[] second, int change) {
    int n = first.length, best = Integer.MAX_VALUE;
    // From 62 stations on there are more ways than could ever be tried.
    long all = n < 62 ? 1L << n : Long.MAX_VALUE, bestPlan = 0;
    for (long plan = 0; plan < all; plan++) {        //@ plan
      int time = 0;
      long before = plan & 1;
      for (int i = 0; i < n; i++) {
        long line = plan >> i & 1;                   //@ add
        time += line == 1 ? second[i] : first[i];    //@ add
        if (line != before) time += change;          //@ change
        before = line;
      }
      if (time < best) {                             //@ better
        best = time;                                 //@ better
        bestPlan = plan;                             //@ better
      }
    }
    int[] way = new int[n];
    for (int i = 0; i < n; i++) way[i] = (int) (bestPlan >> i & 1) + 1;
    return way;                                      //@ end
  }
}
`,
        cpp: `
#include <climits>
#include <vector>
using namespace std;

vector<int> quickestWay(const vector<int>& first, const vector<int>& second, int change) {
  int n = first.size(), best = INT_MAX;
  // From 62 stations on there are more ways than could ever be tried.
  long long all = n < 62 ? 1LL << n : LLONG_MAX, bestPlan = 0;
  for (long long plan = 0; plan < all; plan++) {     //@ plan
    int time = 0, before = plan & 1;
    for (int i = 0; i < n; i++) {
      int line = plan >> i & 1;                      //@ add
      time += line ? second[i] : first[i];           //@ add
      if (line != before) time += change;            //@ change
      before = line;
    }
    if (time < best) {                               //@ better
      best = time;                                   //@ better
      bestPlan = plan;                               //@ better
    }
  }
  vector<int> way(n);
  for (int i = 0; i < n; i++) way[i] = (bestPlan >> i & 1) + 1;
  return way;                                        //@ end
}
`,
      },
    },
    {
      id: 'two-best-times',
      name: 'Carry two best times along',
      time: 'O(n)', space: 'O(n)',
      cost: 'Four additions and two comparisons for each station, and the same number of steps back. The notes take two small numbers for each station.',
      idea: [
        'A jar that leaves a station is on line 1 or on line 2. For both cases keep the best time up to here.',
        'To leave the next station on line 1, the jar either stayed there, or it came over from line 2 and paid for the change. Take the smaller one and add the station. The same goes for line 2.',
        'Both times live on, also the one that is behind: later stations may turn the lead around. Write down for each of them where the jar came from. At the end take the better line and follow the notes back to the first station.',
      ],
      right: 'The stations ahead do not care how a jar got here, only when and on which line. So of all ways that leave a station on the same line, a slower one can never end up better than the quickest: whatever follows would be the same for both. Two ways survive at each station, and the best of all ways is always one that survives. The notes lead back along the very way whose time was added up.',
      use: 'Whenever a few states take turns and each move between them has a price: machines, lanes, or holding a share or not.',
      views: { times: { type: 'grid', label: 'seconds at each station' }, best: { type: 'grid', label: 'best time to leave it, and where from' } },
      *steps({ first, second, change }) {
        const n = first.length, all = [[...first.slice(0, 1)], [...second.slice(0, 1)]], from = [[0], [0]]
        const arrows = (upTo) => range(1, upTo + 1).flatMap((i) => [0, 1].map((l) => [[from[l][i] - 1, i - 1], [l, i]]))
        const table = (upTo, tone, lines = arrows(upTo)) => ({ rows: all.map((row) => range(0, n).map((i) => row[i] ?? '')), top: range(0, n), left: LEFT, tone, arrows: lines })
        const times = (tone) => ({ rows: [first, second], top: range(0, n), left: LEFT, tone })
        yield { at: 'begin', say: `The jar may begin on either line: ${first[0]} s for the first station on line 1, ${second[0]} s on line 2. Keep both.`, vars: { change }, times: times({ now: [[0, 0], [1, 0]] }), best: table(0, { now: [[0, 0], [1, 0]] }) }
        for (let i = 1; i < n; i++) {
          const one = all[0][i - 1], two = all[1][i - 1]
          from[0][i] = one <= two + change ? 1 : 2
          from[1][i] = two <= one + change ? 2 : 1
          all[0][i] = Math.min(one, two + change) + first[i]
          all[1][i] = Math.min(two, one + change) + second[i]
          const tell = (line, stay, over, came) => `Line ${line}: ${came === line ? `staying (${stay}) ${stay === over ? 'is as good as' : 'beats'} coming over (${over})` : `coming over (${over}) beats staying (${stay})`}, so ${Math.min(stay, over)} + ${line === 1 ? first[i] : second[i]} = ${all[line - 1][i]}.`
          yield { at: ['note', 'time'], say: `${tell(1, one, two + change, from[0][i])} ${tell(2, two, one + change, from[1][i])}`, vars: { change, i }, times: times({ now: [[0, i], [1, i]] }), best: table(i, { now: [[0, i], [1, i]], kept: [[0, i - 1], [1, i - 1]] }) }
        }
        const [one, two] = all.map((row) => row[n - 1]), way = []
        let line = one <= two ? 1 : 2
        const last = line
        yield { at: 'last', say: one === two ? `Both lines end at ${one} s. Take line 1.` : `The last station is left at ${one} s on line 1 and at ${two} s on line 2. So the jar ends on line ${line}.`, vars: { change, line }, times: times({}), best: table(n - 1, { good: [[line - 1, n - 1]] }) }
        for (let i = n - 1; i >= 0; i--) {
          way[i] = line
          const cells = range(i, n).map((k) => [way[k] - 1, k]), before = from[line - 1][i]
          if (i) yield { at: 'back', say: `Station ${i}, counted from 0, on line ${line}: the arrow comes from line ${before}${before === line ? '' : ', so here the jar was carried over'}.`, vars: { change, i, line }, times: times({ good: cells }), best: table(n - 1, { good: cells, now: [[before - 1, i - 1]] }) }
          line = before
        }
        yield { at: ['back', 'end'], say: `The first station was on line ${way[0]}. ${n > 1 ? `The lines are ${way.join(', ')}, and they take ${all[last - 1][n - 1]} s.` : 'That is the whole way.'}`, vars: { change }, times: times({ good: cellsOf(way) }), best: table(n - 1, { good: cellsOf(way) }, arrowsOf(way)) }
        return way
      },
      code: {
        python: `
def quickest_way(first, second, change):
    n = len(first)
    one, two = first[0], second[0]                     #@ begin
    from_one, from_two = [0] * n, [0] * n              #@ begin
    for i in range(1, n):
        over_one, over_two = two + change, one + change
        from_one[i] = 1 if one <= over_one else 2      #@ note
        from_two[i] = 2 if two <= over_two else 1      #@ note
        one = min(one, over_one) + first[i]            #@ time
        two = min(two, over_two) + second[i]           #@ time
    line = 1 if one <= two else 2                      #@ last
    way = [0] * n
    for i in range(n - 1, -1, -1):
        way[i] = line                                  #@ back
        line = from_one[i] if line == 1 else from_two[i]  #@ back
    return way                                         #@ end
`,
        js: `
function quickestWay(first, second, change) {
  const n = first.length;
  let one = first[0], two = second[0];                 //@ begin
  const fromOne = Array(n).fill(0), fromTwo = Array(n).fill(0);  //@ begin
  for (let i = 1; i < n; i++) {
    const overOne = two + change, overTwo = one + change;
    fromOne[i] = one <= overOne ? 1 : 2;               //@ note
    fromTwo[i] = two <= overTwo ? 2 : 1;               //@ note
    one = Math.min(one, overOne) + first[i];           //@ time
    two = Math.min(two, overTwo) + second[i];          //@ time
  }
  let line = one <= two ? 1 : 2;                       //@ last
  const way = Array(n);
  for (let i = n - 1; i >= 0; i--) {
    way[i] = line;                                     //@ back
    line = line === 1 ? fromOne[i] : fromTwo[i];       //@ back
  }
  return way;                                          //@ end
}
`,
        java: `
class Solution {
  static int[] quickestWay(int[] first, int[] second, int change) {
    int n = first.length;
    int one = first[0], two = second[0];               //@ begin
    int[] fromOne = new int[n], fromTwo = new int[n];  //@ begin
    for (int i = 1; i < n; i++) {
      int overOne = two + change, overTwo = one + change;
      fromOne[i] = one <= overOne ? 1 : 2;             //@ note
      fromTwo[i] = two <= overTwo ? 2 : 1;             //@ note
      one = Math.min(one, overOne) + first[i];         //@ time
      two = Math.min(two, overTwo) + second[i];        //@ time
    }
    int line = one <= two ? 1 : 2;                     //@ last
    int[] way = new int[n];
    for (int i = n - 1; i >= 0; i--) {
      way[i] = line;                                   //@ back
      line = line == 1 ? fromOne[i] : fromTwo[i];      //@ back
    }
    return way;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> quickestWay(const vector<int>& first, const vector<int>& second, int change) {
  int n = first.size();
  int one = first[0], two = second[0];                 //@ begin
  vector<int> fromOne(n), fromTwo(n);                  //@ begin
  for (int i = 1; i < n; i++) {
    int overOne = two + change, overTwo = one + change;
    fromOne[i] = one <= overOne ? 1 : 2;               //@ note
    fromTwo[i] = two <= overTwo ? 2 : 1;               //@ note
    one = min(one, overOne) + first[i];                //@ time
    two = min(two, overTwo) + second[i];               //@ time
  }
  int line = one <= two ? 1 : 2;                       //@ last
  vector<int> way(n);
  for (int i = n - 1; i >= 0; i--) {
    way[i] = line;                                     //@ back
    line = line == 1 ? fromOne[i] : fromTwo[i];        //@ back
  }
  return way;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the faster machine at every station',
      js: `
function quickestWay(first, second, change) {
  return first.map((time, i) => (time <= second[i] ? 1 : 2));
}
`,
    },
    {
      name: 'Changes only when it pays at once',
      js: `
function quickestWay(first, second, change) {
  let line = first[0] <= second[0] ? 1 : 2;
  return first.map((time, i) => {
    const stay = line === 1 ? time : second[i], go = line === 1 ? second[i] : time;
    if (i && go + change < stay) line = 3 - line;
    return line;
  });
}
`,
    },
    {
      name: 'Writes down which line is ahead',
      js: `
function quickestWay(first, second, change) {
  let one = first[0], two = second[0];
  const way = [one <= two ? 1 : 2];
  for (let i = 1; i < first.length; i++) {
    const a = Math.min(one, two + change) + first[i], b = Math.min(two, one + change) + second[i];
    one = a;
    two = b;
    way.push(one <= two ? 1 : 2);
  }
  return way;
}
`,
    },
    {
      name: 'Stays on one line from start to end',
      js: `
function quickestWay(first, second, change) {
  const sum = (list) => list.reduce((a, b) => a + b, 0);
  const line = sum(first) <= sum(second) ? 1 : 2;
  return first.map(() => line);
}
`,
    },
    {
      name: 'Always begins on line 1',
      js: `
function quickestWay(first, second, change) {
  const n = first.length, fromOne = [], fromTwo = [];
  let one = 0, two = change;
  for (let i = 0; i < n; i++) {
    const overOne = two + change, overTwo = one + change;
    fromOne[i] = one <= overOne ? 1 : 2;
    fromTwo[i] = two <= overTwo ? 2 : 1;
    one = Math.min(one, overOne) + first[i];
    two = Math.min(two, overTwo) + second[i];
  }
  let line = one <= two ? 1 : 2;
  const way = Array(n);
  for (let i = n - 1; i >= 0; i--) {
    way[i] = line;
    line = line === 1 ? fromOne[i] : fromTwo[i];
  }
  return way;
}
`,
    },
    {
      name: 'Ends on line 1 without a look',
      js: `
function quickestWay(first, second, change) {
  const n = first.length, fromOne = [], fromTwo = [];
  let one = first[0], two = second[0];
  for (let i = 1; i < n; i++) {
    const overOne = two + change, overTwo = one + change;
    fromOne[i] = one <= overOne ? 1 : 2;
    fromTwo[i] = two <= overTwo ? 2 : 1;
    one = Math.min(one, overOne) + first[i];
    two = Math.min(two, overTwo) + second[i];
  }
  let line = 1;
  const way = Array(n);
  for (let i = n - 1; i >= 0; i--) {
    way[i] = line;
    line = line === 1 ? fromOne[i] : fromTwo[i];
  }
  return way;
}
`,
    },
  ],
  mistakes: [
    { title: 'Running after the faster machine', text: 'The faster machine at each station gives the least time at the stations, but the changes count as well. In the first sample that way has three of them and takes 30 seconds instead of 28.', wrong: 'Takes the faster machine at every station', shows: { first: [4, 2, 8, 7, 7, 2], second: [3, 7, 3, 4, 9, 5], change: 3 } },
    { title: 'Looking only one station ahead', text: 'A change is paid once, but it can save time at all stations that follow. Whoever compares it with the next station alone stays on the slow line.', wrong: 'Changes only when it pays at once', shows: { first: [1, 4, 4, 4], second: [9, 2, 2, 2], change: 5 } },
    { title: 'Noting who is ahead instead of where it came from', text: 'Which line is ahead after a station does not say that the best way passes there. Only at the last station the smaller time decides. All lines before it come from the notes, read backwards.', wrong: 'Writes down which line is ahead', shows: { first: [1, 4, 4, 4, 4], second: [8, 2, 2, 2, 2], change: 5 } },
    { title: 'Using a time that is already new', text: 'If `one` is overwritten first, the line for `two` reads the time after this station instead of the one before it. Work out both ways of coming over first, then change both times.' },
  ],
  questions: [
    { q: 'Why is it not enough to keep the better of the two times?', a: 'Because the line that is behind now can be the better one for what comes. In the sample line 1 is one second behind after the first station, and still the best way begins there.' },
    { q: 'Could I go forward and do without the notes?', a: 'Not in one walk. At a station you know the best time for each line, but which of the two the jar will need is decided only at the end. You can also begin at the last station and work out the best time still to come. Then the lines can be read off from front to back, but the notes have only moved to the other direction.' },
    { q: 'Is one number enough instead of two?', a: 'For the decisions, yes. Only the gap between both times matters, and it never counts for more than the price of a change, because then everybody would come over. So cut the gap off at `change` on both sides before you add the next station.' },
    { q: 'What changes with three or more lines?', a: 'Keep one best time for each line. Coming over is then best from the line with the smallest time, so remember that one for each station. That is still a constant amount of work for each line and station.' },
    { q: 'How do I add a price for getting on and off a line?', a: 'Put the price for getting on into the two times at the first station, and the price for getting off onto both times before you compare them at the end. The steps in between stay as they are.' },
  ],
  related: ['paint-a-row-of-houses', 'largest-sum-without-neighbours', 'cheapest-way-through-a-grid', 'buy-and-sell-with-a-pause'],
}
