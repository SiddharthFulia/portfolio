const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const t = (x) => `${x}`.replace('-', '−')
const coldest = (temps, a, b) => temps.slice(a, b + 1).reduce((x, y) => Math.min(x, y))
const FAR = -1000000

// For each day the stretch around it in which no day is colder: [length, first day, temperature], in the order the code finds them
function stretchesOf(temps) {
  const out = [], rising = []
  for (let day = 0; day <= temps.length; day++) {
    const cold = day < temps.length ? temps[day] : FAR
    let begin = day
    while (rising.length && rising.at(-1)[1] >= cold) { const [b, value] = rising.pop(); begin = b; out.push([day - b, b, value]) }
    rising.push([begin, cold])
  }
  return out
}
const TEMPS = { type: 'row', bars: true, label: 'temperature of each day, from day 0 on' }

export default {
  rank: 28020,
  title: 'Trip whose coldest day is warmest',
  known: ['sparse table', 'monotonic stack', 'persistent segment tree'],
  also: ['maximum of window minimums inside a range', 'best minimum over all subarrays of length w', 'max min subarray range queries'],
  level: 'very hard',
  sections: ['offline-methods', 'sorting'],
  parts: { 'range-queries': 'count-and-rank' },
  tags: ['offline queries', 'monotonic stack', 'segment tree', 'sparse table', 'sorting'],
  topics: ['segment-trees', 'stacks', 'sorting'],
  about: 'Everybody is free for some days and wants to be away for a few of them. Find the trip whose coldest day is as warm as possible.',

  task: [
    'A travel agency has a long table of temperatures. `temps[i]` is the temperature of day `i`, and the days count from 0.',
    'Each entry of `trips` is `[first, last, w]`. Somebody is free from day `first` to day `last`, both included, and wants to travel for exactly `w` days in a row within that time. A trip is only as pleasant as its coldest day.',
    'For each entry take the trip whose coldest day is as warm as possible, and return the temperature of that day.',
  ],
  call: {
    name: 'warmestTrips',
    takes: {
      temps: { type: 'int[]', label: 'Temperature of each day', min: -10000, max: 10000, least: 1, upTo: 100000, most: 8 },
      trips: { type: 'int[][]', label: 'Trips (first, last, days)', min: 0, max: 100000, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'int[]',
    valid({ temps, trips }) {
      for (const trip of trips) {
        if (trip.length !== 3) return 'A trip has three numbers: the first and the last free day, and how many days it takes.'
        const [first, last, w] = trip
        if (last >= temps.length) return `The days go from 0 to ${temps.length - 1}.`
        if (first > last) return 'The last free day comes before the first one.'
        if (w < 1 || w > last - first + 1) return `From day ${first} to day ${last} a trip can take 1 to ${last - first + 1} days.`
      }
      return undefined
    },
  },
  examples: [
    { in: { temps: [14, 3, 9, 8, 7, 2, 11, 10], trips: [[0, 7, 3], [3, 7, 2], [3, 5, 2], [1, 6, 4]] }, out: [7, 10, 7, 3], why: 'Free all the time, three days: 9, 8, 7 has no day below 7. From day 3 on, two days: 11 and 10. Up to day 5 only 8, 7 and 7, 2 are possible. Of four days, 3, 9, 8, 7 is best.' },
    { in: { temps: [-4, -1, -6, -2, -3], trips: [[0, 4, 2], [0, 4, 1], [2, 2, 1]] }, out: [-3, -1, -6], why: 'It is below zero every day. The last two days are the best pair, with −3 on the colder one.' },
  ],
  limits: [
    { is: '1 to 100,000 days and 1 to 100,000 trips', so: 'Going through all free days for every trip can take 10 billion steps.' },
    { is: 'Temperatures from -10,000 to 10,000', so: 'They are hundredths of a degree. A best value that starts at 0 is wrong in winter.' },
  ],
  hints: [
    'Turn the question round. Take one day and ask how far you can go to the left and to the right without meeting a colder one. For which trips can this day be the coldest?',
    'So there are only n stretches that matter, each with a temperature. A trip fits into a stretch if the stretch has at least w days. In which order of the trips do stretches only ever come in and never have to go out again?',
    'Long trips first. Write the temperature of each stretch down at the day where it begins, and ask for the largest entry among the days on which the trip may begin. One case is missing: a stretch that began before `first`.',
  ],
  asks: {
    views: { temps: TEMPS },
    *steps({ temps, trips }) {
      const draw = (say, tone = {}, span = {}) => ({ say, temps: { cells: temps, tone, span } })
      yield draw('Eight days and their temperatures. The first one is day 0.')
      yield draw('The first entry: free from day 0 to day 7, and the trip takes three days. Days 0 to 2 would be possible, but day 1 has only 3.', { pair: [0, 2], bad: [1] }, { trip: [0, 2] })
      yield draw('The three warmest days are 14, 11 and 10. They do not lie in a row, so they are no trip.', { bad: [0, 6, 7] })
      yield draw('Days 2 to 4 are the best choice. The coldest of them has 7, and every other trip of three days has a colder one.', { good: [2, 3, 4] }, { trip: [2, 4] })
      yield draw('The third entry: free from day 3 to day 5, two days. Day 2 is warm, but nobody is free then. Days 3 and 4 give 7.', { good: [3, 4], bad: [2] }, { free: [3, 5] })
      yield draw('Return one temperature for each entry: 7, 10, 7 and 3.')
    },
  },
  hidden: [
    { name: 'One day in winter', in: { temps: [-7], trips: [[0, 0, 1]] }, breaks: 'A best value that starts at 0. The only day has a temperature below zero, and that is the answer.' },
    { name: 'Warm and cold in turn', in: { temps: [9, 1, 9, 1, 9], trips: [[0, 4, 2], [0, 4, 3], [0, 4, 1]] }, breaks: 'Taking the warmest days of the range without asking whether they lie in a row. Between two warm days is a cold one each time.', catches: ['Takes the w warmest days, in a row or not'] },
    { name: 'A warm stretch that began earlier', in: { temps: [2, 8, 8, 8, 2], trips: [[2, 4, 2], [2, 3, 2], [3, 4, 2]] }, breaks: 'Looking only at stretches that begin on a free day. The warm one begins on day 1, and the trip enters it in the middle.', catches: ['Looks only at stretches that begin in the range'] },
    { name: 'The last possible trip', in: { temps: [5, 6, 4, 3, 7, 8], trips: [[0, 5, 2], [1, 4, 1]] }, breaks: 'Stopping one beginning too early. The best trip ends on the very last free day.', catches: ['Stops before the last possible trip'] },
    { name: 'A single hot day', in: { temps: [6, 6, 6, 1, 10, 1], trips: [[0, 5, 3], [2, 5, 2]] }, breaks: 'Beginning at the warmest day and growing from there. Both its neighbours have 1.', catches: ['Grows the trip from the warmest day'] },
    { name: 'A good average', in: { temps: [5, 5, 5, 0, 20, 20], trips: [[0, 5, 3]] }, breaks: 'Comparing trips by their sum. 0, 20, 20 has the largest one, and the coldest day of all.', catches: ['Takes the trip with the best average', 'Grows the trip from the warmest day'] },
    { name: 'Between two trips', in: { temps: [1, 7, 7, 1], trips: [[0, 3, 2], [1, 3, 2], [0, 3, 4]] }, breaks: 'Cutting the free time into pieces of w days. The warm pair lies across the border of two pieces.', catches: ['Tries only trips one behind the other'] },
    { name: 'Equally warm days', in: { temps: [4, 4, 1, 4, 4, 4], trips: [[0, 5, 3], [0, 5, 6], [3, 5, 3], [0, 2, 2]] }, breaks: 'Ending a stretch at a day that is exactly as warm. Three days with 4 would then fall into three stretches of one day.', catches: ['Ends a stretch at an equally warm day'] },
    { name: 'A thousand days, by chance', size: 1000, make: 'random', breaks: 'A mistake that needs many stretches inside each other, for instance a mark that is overwritten by a colder one.', catches: ['Looks only at stretches that begin in the range', 'Grows the trip from the warmest day'] },
    { name: 'Largest size, warmer and warmer', size: 100000, make: (r, n) => ({ temps: range(0, n).map((i) => -10000 + Math.floor(i / 5)), trips: range(0, n).map((i) => { const first = i % (n >> 2), last = n - 1 - (i % 7); return [first, last, 1 + (i * 13) % (last - first + 1)] }) }), want: ({ temps, trips }) => trips.map(([, last, w]) => temps[last - w + 1]), breaks: 'Going through the free days for each trip: 100,000 trips with nearly 100,000 days each.', catches: ['window-for-each-trip', 'Stops before the last possible trip'] },
    { name: 'Largest size, hot and icy in turn', size: 100000, make: (r, n) => ({ temps: range(0, n).map((i) => (i % 2 ? -10000 : 10000)), trips: range(0, n).map((i) => { const first = i % (n >> 2), last = n - 1 - (i % 9); return [first, last, 1 + (i % 2)] }) }), want: ({ trips }) => trips.map(([, , w]) => (w === 1 ? 10000 : -10000)), breaks: 'The w warmest days once more. There are 50,000 hot days, and no two of them lie side by side.', catches: ['window-for-each-trip'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Anything that walks through the range again for each trip, even if a day costs only one step.', catches: ['window-for-each-trip'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), top = n ? 10000 : 5
    return {
      temps: r.ints(size, -top, top),
      trips: r.list(n || r.int(1, 4), () => { const [first, last] = [r.int(0, size - 1), r.int(0, size - 1)].sort((x, y) => x - y), long = last - first + 1; return [first, last, r.int(1, n && r.chance(0.7) ? Math.min(long, 30) : long)] }),
    }
  },
  worst: (n) => ({ temps: range(0, n).map((i) => (i * 7919) % 10007), trips: range(0, n).map((i) => [0, n - 1, 1 + (i % n)]) }),

  approaches: [
    {
      id: 'window-for-each-trip',
      name: 'Slide a window for every trip',
      time: 'O(n · q)', space: 'O(n)',
      growth: false,
      cost: 'For each of the q trips every free day goes into the line once and out of it at most once. One trip over 100,000 days is quick, 100,000 such trips are 10 billion steps.',
      idea: [
        'For one trip, push a window of w days through the free time and always know its coldest day.',
        'Keep a line of days that can still become the coldest. When a new day comes in, all days before it that are not colder leave the line at the back, because the new one stays longer. The front of the line is the coldest day of the window. It leaves when the window has passed it.',
      ],
      right: 'Every possible trip is the window once. A day is only thrown out of the line when a later one is at least as cold, and from then on that later day is in every window in which the older one could be. So the front is always the coldest day of the window.',
      use: 'For one question, or for a few. It needs nothing prepared and also works while the days are still coming in.',
      views: { temps: TEMPS, line: { type: 'queue', label: 'line of days that can be the coldest' } },
      *steps({ temps, trips }) {
        const answer = []
        for (const [k, [first, last, w]] of trips.entries()) {
          let line = [], best = -10001
          const show = (s) => ({ cells: line.map((d) => t(temps[d])), tone: s })
          yield { at: 'trip', say: `Entry ${k + 1}: free from day ${first} to day ${last}, ${w === 1 ? 'one day is' : `${w} days are`} wanted. The line is empty.`, vars: { first, last, w }, temps: { cells: temps, span: { free: [first, last] } }, line: show({}) }
          for (let day = first; day <= last; day++) {
            while (line.length && temps[line.at(-1)] >= temps[day]) line.pop()
            line.push(day)
            const gone = line[0] <= day - w
            if (gone) line.shift()
            if (day < first + w - 1) continue
            const low = temps[line[0]], better = low > best, a = day - w + 1
            if (better) best = low
            yield {
              at: ['take', ...(gone ? ['drop'] : []), 'look', ...(better ? ['best'] : [])],
              say: `${a === day ? `Day ${day}` : `Days ${a} to ${day}`}: ${w === 1 ? 'it has' : 'the coldest has'} ${t(low)}${gone ? `, now that day ${day - w} is out` : ''}. ${better ? 'No trip so far was warmer.' : `${t(best)} stays the best.`}`,
              vars: { first, last, w, best }, temps: { cells: temps, span: { free: [first, last] }, tone: { [better ? 'good' : 'pair']: range(a, day + 1).filter((d) => d !== line[0]), now: [line[0]] } }, line: show({ now: [0] }),
            }
          }
          answer.push(best)
          yield { at: 'done', say: `All trips of entry ${k + 1} were tried. Its answer is ${t(best)}.`, vars: { first, last, w, best }, temps: { cells: temps, span: { free: [first, last] } } }
        }
        yield { at: 'end', say: `The answers are ${answer.map(t).join(', ')}.`, vars: {}, temps: { cells: temps }, line: { cells: [] } }
        return answer
      },
      code: {
        python: `
from collections import deque


def warmest_trips(temps, trips):
    answer = []
    for first, last, w in trips:
        line, best = deque(), -10001                            #@ trip
        for day in range(first, last + 1):
            while line and temps[line[-1]] >= temps[day]:       #@ take
                line.pop()
            line.append(day)                                    #@ take
            if line[0] <= day - w:
                line.popleft()                                  #@ drop
            if day >= first + w - 1 and temps[line[0]] > best:  #@ look
                best = temps[line[0]]                           #@ best
        answer.append(best)                                     #@ done
    return answer                                               #@ end
`,
        js: `
function warmestTrips(temps, trips) {
  const answer = [], line = new Array(temps.length);
  for (const [first, last, w] of trips) {
    let head = 0, tail = 0, best = -10001;                               //@ trip
    for (let day = first; day <= last; day++) {
      while (tail > head && temps[line[tail - 1]] >= temps[day]) tail--;  //@ take
      line[tail++] = day;                                                //@ take
      if (line[head] <= day - w) head++;                                 //@ drop
      if (day >= first + w - 1 && temps[line[head]] > best) {            //@ look
        best = temps[line[head]];                                        //@ best
      }
    }
    answer.push(best);                                                   //@ done
  }
  return answer;                                                         //@ end
}
`,
        java: `
class Solution {
  static int[] warmestTrips(int[] temps, int[][] trips) {
    int[] answer = new int[trips.length], line = new int[temps.length];
    for (int t = 0; t < trips.length; t++) {
      int first = trips[t][0], last = trips[t][1], w = trips[t][2];        //@ trip
      int head = 0, tail = 0, best = -10001;                               //@ trip
      for (int day = first; day <= last; day++) {
        while (tail > head && temps[line[tail - 1]] >= temps[day]) tail--;  //@ take
        line[tail++] = day;                                                //@ take
        if (line[head] <= day - w) head++;                                 //@ drop
        if (day >= first + w - 1 && temps[line[head]] > best) {            //@ look
          best = temps[line[head]];                                        //@ best
        }
      }
      answer[t] = best;                                                    //@ done
    }
    return answer;                                                         //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> warmestTrips(const vector<int>& temps, const vector<vector<int>>& trips) {
  vector<int> answer, line(temps.size());
  for (const vector<int>& trip : trips) {
    int first = trip[0], last = trip[1], w = trip[2];                      //@ trip
    int head = 0, tail = 0, best = -10001;                                 //@ trip
    for (int day = first; day <= last; day++) {
      while (tail > head && temps[line[tail - 1]] >= temps[day]) tail--;   //@ take
      line[tail++] = day;                                                  //@ take
      if (line[head] <= day - w) head++;                                   //@ drop
      if (day >= first + w - 1 && temps[line[head]] > best) {              //@ look
        best = temps[line[head]];                                          //@ best
      }
    }
    answer.push_back(best);                                                //@ done
  }
  return answer;                                                           //@ end
}
`,
      },
    },
    {
      id: 'long-stretches-first',
      name: 'Long trips first, mark where stretches begin',
      time: 'O((n + q) log n)', space: 'O(n log n)',
      growth: false,
      cost: 'Finding the n stretches takes one walk, sorting them and the q trips n log n and q log q. After that each stretch and each trip costs one way through a tree, about 17 steps for 100,000 days.',
      idea: [
        'Around every day lies a stretch in which no day is colder. The best trip lies in the stretch of its own coldest day, so these n stretches are all that matters. A stack finds them in one walk: a stretch ends when a colder day comes.',
        'A trip of w days fits into every stretch with at least w days. So answer the longest trips first. Then more and more stretches come in, and none ever has to go out. Each one leaves a mark with its temperature at the day on which it begins.',
        'A trip may begin on the days `first` to `last − w + 1`. The warmest mark among them is one candidate. The other one is the trip that begins on `first` itself, because a stretch that started earlier left its mark outside the free days.',
      ],
      right: 'No mark promises too much: a mark at day d means that no day from d to d + w − 1 is colder, and since d is at most last − w + 1, this trip fits into the free time. And nothing is missed. Take the best trip and the stretch around its coldest day. The whole trip lies in it. If the stretch begins at `first` or later, its mark is among those asked for. If it begins earlier, it also covers all days from `first` to the end of the trip, so the w days from `first` on are just as warm.',
      use: 'When all questions are known beforehand. If they come one at a time, keep all versions of the tree, one for each length.',
      views: { temps: TEMPS, stretches: { type: 'intervals', label: 'stretches without a colder day, longest first' }, marks: { type: 'row', label: 'warmest mark of each day' } },
      *steps({ temps, trips }) {
        const n = temps.length, found = stretchesOf(temps), sorted = [...found].sort((x, y) => y[0] - x[0] || y[1] - x[1] || y[2] - x[2]), marks = Array(n).fill(null), answer = Array(trips.length).fill(0)
        let put = 0
        const bars = (now = []) => ({ bars: sorted.map(([long, a, value]) => [a, a + long, t(value)]), row: [...sorted.keys()], tone: { now, kept: range(0, put).filter((i) => !now.includes(i)) } })
        const show = (tone = {}) => ({ cells: marks.map((x) => (x === null ? null : t(x))), tone })
        const pick = sorted.find(([long]) => long > 1 && long < n) ?? sorted[0], [long, from, value] = pick
        yield { at: ['grow', 'close'], say: `Each day has a stretch around it in which no day is colder. For the ${t(value)} ${long === 1 ? `it is day ${from} alone` : `it goes from day ${from} to day ${from + long - 1}`}.`, vars: {}, temps: { cells: temps, tone: { pair: range(from, from + long).filter((d) => temps[d] !== value), now: range(from, from + long).filter((d) => temps[d] === value) } }, stretches: bars([sorted.indexOf(pick)]), marks: show() }
        yield { at: ['sort', 'low'], say: 'The longest stretch comes first. The trips are sorted in the same way, the longest first.', vars: {}, temps: { cells: temps }, stretches: bars(), marks: show() }
        for (const k of range(0, trips.length).sort((x, y) => trips[y][2] - trips[x][2])) {
          const [first, last, w] = trips[k], fresh = [], more = put ? ' more' : ''
          while (put < n && sorted[put][0] >= w) { const [, a, x] = sorted[put]; if (marks[a] === null || marks[a] < x) marks[a] = x; fresh.push(put++) }
          yield {
            at: ['next', ...(fresh.length ? ['put'] : [])],
            say: `Entry ${k + 1} wants ${w === 1 ? 'one day' : `${w} days`}. ${fresh.length ? `${fresh.length === 1 ? `One${more} stretch is` : `${fresh.length}${more} stretches are`} long enough and ${fresh.length === 1 ? 'leaves its' : 'leave their'} mark where ${fresh.length === 1 ? 'it begins' : 'they begin'}.` : 'No other stretch is long enough.'}`,
            vars: { first, last, w }, temps: { cells: temps, span: { free: [first, last] } }, stretches: bars(fresh), marks: show({ now: [...new Set(fresh.map((i) => sorted[i][1]))] }),
          }
          const end = last - w + 1, here = coldest(temps, first, first + w - 1), days = range(first, end + 1), top = Math.max(FAR, ...days.map((d) => marks[d] ?? FAR)), best = Math.max(here, top), start = here === best ? first : days.find((d) => marks[d] === best)
          answer[k] = best
          yield {
            at: ['window', 'ask', 'write'],
            say: `It can begin ${first === end ? `only on day ${first}` : `on days ${first} to ${end}`}. ${top === FAR ? 'There is no mark' : `The warmest mark there is ${t(top)}`}, and beginning on day ${first} itself gives ${t(here)}. So ${t(best)}.`,
            vars: { first, last, w, warmest: best }, temps: { cells: temps, span: { free: [first, last] }, tone: { good: range(start, start + w) } }, stretches: bars(), marks: show({ pair: days.filter((d) => d !== start || marks[d] !== best), ...(marks[start] === best ? { good: [start] } : {}) }),
          }
        }
        yield { at: 'end', say: `In the order of the entries the answers are ${answer.map(t).join(', ')}.`, vars: {}, temps: { cells: temps }, marks: show() }
        return answer
      },
      code: {
        python: `
def warmest_trips(temps, trips):
    n, far = len(temps), -1000000
    stretches, rising = [], []
    for day in range(n + 1):                                    #@ grow
        cold, begin = temps[day] if day < n else far, day       #@ grow
        while rising and rising[-1][1] >= cold:
            begin, value = rising.pop()                         #@ close
            stretches.append((day - begin, begin, value))       #@ close
        rising.append((begin, cold))
    stretches.sort(reverse=True)                                #@ sort
    order = sorted(range(len(trips)), key=lambda t: -trips[t][2])   #@ sort
    low = [temps]                                               #@ low
    while 2 ** len(low) <= n:
        half = 2 ** (len(low) - 1)
        low.append(list(map(min, low[-1], low[-1][half:])))
    marks, answer, put = [far] * (2 * n), [0] * len(trips), 0
    for t in order:
        first, last, w = trips[t]                               #@ next
        while put < n and stretches[put][0] >= w:               #@ next
            _, begin, value = stretches[put]                    #@ put
            put, i = put + 1, begin + n                         #@ put
            while i > 0 and marks[i] < value:                   #@ put
                marks[i] = value
                i //= 2
        k = w.bit_length() - 1                                  #@ window
        warmest = min(low[k][first], low[k][first + w - 2 ** k])    #@ window
        a, b = first + n, last - w + 2 + n                      #@ ask
        while a < b:                                            #@ ask
            if a % 2 == 1:
                warmest = max(warmest, marks[a])
                a += 1
            if b % 2 == 1:
                b -= 1
                warmest = max(warmest, marks[b])
            a, b = a // 2, b // 2
        answer[t] = warmest                                     #@ write
    return answer                                               #@ end
`,
        js: `
function warmestTrips(temps, trips) {
  const n = temps.length, far = -1000000;
  const stretches = [], rising = [];
  for (let day = 0; day <= n; day++) {                                 //@ grow
    const cold = day < n ? temps[day] : far;                           //@ grow
    let begin = day;                                                   //@ grow
    while (rising.length > 0 && rising[rising.length - 1][1] >= cold) {
      const [from, value] = rising.pop();                              //@ close
      begin = from;                                                    //@ close
      stretches.push([day - begin, begin, value]);                     //@ close
    }
    rising.push([begin, cold]);
  }
  stretches.sort((x, y) => y[0] - x[0]);                               //@ sort
  const order = trips.map((_, t) => t).sort((x, y) => trips[y][2] - trips[x][2]);  //@ sort
  const low = [temps];                                                 //@ low
  for (let half = 1; 2 * half <= n; half *= 2) {
    const row = low[low.length - 1], next = [];
    for (let i = 0; i + half < row.length; i++) next.push(Math.min(row[i], row[i + half]));
    low.push(next);
  }
  const marks = new Array(2 * n).fill(far), answer = new Array(trips.length);
  let put = 0;
  for (const t of order) {
    const [first, last, w] = trips[t];                                 //@ next
    while (put < n && stretches[put][0] >= w) {                        //@ next
      const [, begin, value] = stretches[put++];                       //@ put
      for (let i = begin + n; i > 0 && marks[i] < value; i >>= 1) {    //@ put
        marks[i] = value;
      }
    }
    const k = 31 - Math.clz32(w);                                      //@ window
    let warmest = Math.min(low[k][first], low[k][first + w - 2 ** k]);  //@ window
    let a = first + n, b = last - w + 2 + n;                           //@ ask
    for (; a < b; a >>= 1, b >>= 1) {                                  //@ ask
      if (a & 1) warmest = Math.max(warmest, marks[a++]);
      if (b & 1) warmest = Math.max(warmest, marks[--b]);
    }
    answer[t] = warmest;                                               //@ write
  }
  return answer;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] warmestTrips(int[] temps, int[][] trips) {
    int n = temps.length, far = -1000000, count = 0, top = 0, put = 0;
    int[][] stretches = new int[n][];
    int[] from = new int[n + 1], rising = new int[n + 1];
    for (int day = 0; day <= n; day++) {                                 //@ grow
      int cold = day < n ? temps[day] : far, begin = day;                //@ grow
      while (top > 0 && rising[top - 1] >= cold) {
        begin = from[--top];                                             //@ close
        stretches[count++] = new int[]{day - begin, begin, rising[top]};  //@ close
      }
      from[top] = begin;
      rising[top++] = cold;
    }
    Arrays.sort(stretches, (x, y) -> y[0] - x[0]);                       //@ sort
    Integer[] order = new Integer[trips.length];
    for (int t = 0; t < order.length; t++) order[t] = t;
    Arrays.sort(order, (x, y) -> trips[y][2] - trips[x][2]);             //@ sort
    List<int[]> low = new ArrayList<>();
    low.add(temps);                                                      //@ low
    for (int half = 1; 2 * half <= n; half *= 2) {
      int[] row = low.get(low.size() - 1), next = new int[row.length - half];
      for (int i = 0; i < next.length; i++) next[i] = Math.min(row[i], row[i + half]);
      low.add(next);
    }
    int[] marks = new int[2 * n], answer = new int[trips.length];
    Arrays.fill(marks, far);
    for (int t : order) {
      int first = trips[t][0], last = trips[t][1], w = trips[t][2];      //@ next
      for (; put < n && stretches[put][0] >= w; put++) {                 //@ next
        int value = stretches[put][2];                                   //@ put
        for (int i = stretches[put][1] + n; i > 0 && marks[i] < value; i /= 2) {  //@ put
          marks[i] = value;
        }
      }
      int k = 31 - Integer.numberOfLeadingZeros(w);                      //@ window
      int[] row = low.get(k);                                            //@ window
      int warmest = Math.min(row[first], row[first + w - (1 << k)]);     //@ window
      for (int a = first + n, b = last - w + 2 + n; a < b; a /= 2, b /= 2) {  //@ ask
        if (a % 2 == 1) warmest = Math.max(warmest, marks[a++]);
        if (b % 2 == 1) warmest = Math.max(warmest, marks[--b]);
      }
      answer[t] = warmest;                                               //@ write
    }
    return answer;                                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <functional>
#include <numeric>
#include <vector>
using namespace std;

vector<int> warmestTrips(const vector<int>& temps, const vector<vector<int>>& trips) {
  const int n = temps.size(), far = -1000000;
  vector<array<int, 3>> stretches;
  vector<array<int, 2>> rising;
  for (int day = 0; day <= n; day++) {                                   //@ grow
    int cold = day < n ? temps[day] : far, begin = day;                  //@ grow
    while (!rising.empty() && rising.back()[1] >= cold) {
      begin = rising.back()[0];                                          //@ close
      stretches.push_back({day - begin, begin, rising.back()[1]});       //@ close
      rising.pop_back();
    }
    rising.push_back({begin, cold});
  }
  sort(stretches.begin(), stretches.end(), greater<array<int, 3>>());    //@ sort
  vector<int> order(trips.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int x, int y) { return trips[x][2] > trips[y][2]; });  //@ sort
  vector<vector<int>> low = {temps};                                     //@ low
  for (int half = 1; 2 * half <= n; half *= 2) {
    const vector<int>& row = low.back();
    vector<int> next(row.size() - half);
    for (size_t i = 0; i < next.size(); i++) next[i] = min(row[i], row[i + half]);
    low.push_back(next);
  }
  vector<int> marks(2 * n, far), answer(trips.size());
  int put = 0;
  for (int t : order) {
    int first = trips[t][0], last = trips[t][1], w = trips[t][2];        //@ next
    for (; put < n && stretches[put][0] >= w; put++) {                   //@ next
      int value = stretches[put][2];                                     //@ put
      for (int i = stretches[put][1] + n; i > 0 && marks[i] < value; i /= 2) {  //@ put
        marks[i] = value;
      }
    }
    int k = 31 - __builtin_clz(w);                                       //@ window
    int warmest = min(low[k][first], low[k][first + w - (1 << k)]);      //@ window
    for (int a = first + n, b = last - w + 2 + n; a < b; a /= 2, b /= 2) {  //@ ask
      if (a % 2) warmest = max(warmest, marks[a++]);
      if (b % 2) warmest = max(warmest, marks[--b]);
    }
    answer[t] = warmest;                                                 //@ write
  }
  return answer;                                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the w warmest days, in a row or not',
      js: `
function warmestTrips(temps, trips) {
  return trips.map(([first, last, w]) => temps.slice(first, last + 1).sort((a, b) => b - a)[w - 1]);
}
`,
    },
    {
      name: 'Grows the trip from the warmest day',
      js: `
function warmestTrips(temps, trips) {
  return trips.map(([first, last, w]) => {
    let a = first;
    for (let day = first; day <= last; day++) if (temps[day] > temps[a]) a = day;
    let b = a, low = temps[a];
    while (b - a + 1 < w) {
      const left = a > first ? temps[a - 1] : -Infinity, right = b < last ? temps[b + 1] : -Infinity;
      low = Math.min(low, Math.max(left, right));
      if (left > right) a--;
      else b++;
    }
    return low;
  });
}
`,
    },
    {
      name: 'Takes the trip with the best average',
      js: `
function warmestTrips(temps, trips) {
  return trips.map(([first, last, w]) => {
    let best = -Infinity, low = 0;
    for (let a = first; a + w - 1 <= last; a++) {
      const days = temps.slice(a, a + w), sum = days.reduce((x, y) => x + y, 0);
      if (sum > best) { best = sum; low = days.reduce((x, y) => Math.min(x, y)); }
    }
    return low;
  });
}
`,
    },
    {
      name: 'Stops before the last possible trip',
      js: `
function warmestTrips(temps, trips) {
  const coldest = (a, w) => { let low = temps[a]; for (let i = a; i < a + w; i++) low = Math.min(low, temps[i]); return low; };
  return trips.map(([first, last, w]) => {
    if (w > 50) return last > first ? temps[last - w] : temps[first];
    let best = coldest(first, w);
    for (let a = first + 1; a + w - 1 < last; a++) best = Math.max(best, coldest(a, w));
    return best;
  });
}
`,
    },
    {
      name: 'Tries only trips one behind the other',
      js: `
function warmestTrips(temps, trips) {
  return trips.map(([first, last, w]) => {
    let best = -Infinity;
    for (let a = first; a + w - 1 <= last; a += w) {
      let low = temps[a];
      for (let i = a; i < a + w; i++) low = Math.min(low, temps[i]);
      best = Math.max(best, low);
    }
    return best;
  });
}
`,
    },
    {
      name: 'Looks only at stretches that begin in the range',
      js: `
function warmestTrips(temps, trips) {
  const n = temps.length, stretches = [];
  for (let i = 0; i < n; i++) {
    let a = i, b = i;
    while (a > 0 && temps[a - 1] >= temps[i]) a--;
    while (b < n - 1 && temps[b + 1] >= temps[i]) b++;
    stretches.push([a, b, temps[i]]);
  }
  return trips.map(([first, last, w]) => {
    let best = temps.slice(first, last + 1).reduce((x, y) => Math.min(x, y));
    for (const [a, b, value] of stretches) if (a >= first && a + w - 1 <= last && b - a + 1 >= w && value > best) best = value;
    return best;
  });
}
`,
    },
    {
      name: 'Ends a stretch at an equally warm day',
      js: `
function warmestTrips(temps, trips) {
  const n = temps.length, stretches = [];
  for (let i = 0; i < n; i++) {
    let a = i, b = i;
    while (a > 0 && temps[a - 1] > temps[i]) a--;
    while (b < n - 1 && temps[b + 1] > temps[i]) b++;
    stretches.push([a, b, temps[i]]);
  }
  return trips.map(([first, last, w]) => {
    let best = temps.slice(first, last + 1).reduce((x, y) => Math.min(x, y));
    for (const [a, b, value] of stretches) if (Math.min(b, last) - Math.max(a, first) + 1 >= w && value > best) best = value;
    return best;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the days lie in a row', text: 'The w-th warmest day of the range is the answer only if nobody minds gaps. A trip cannot jump over a cold day, so first comes the question where the warm days lie.', wrong: 'Takes the w warmest days, in a row or not', shows: { temps: [8, 2, 9], trips: [[0, 2, 2]] } },
    { title: 'Building the trip around the warmest day', text: 'One hot day between two cold ones draws the trip to the wrong place. The warmest day says nothing about its neighbours, and the coldest one decides.', wrong: 'Grows the trip from the warmest day', shows: { temps: [5, 6, 2, 9], trips: [[0, 3, 2]] } },
    { title: 'Losing stretches that were cut by the first day', text: 'The mark of a stretch stands where it begins, and that may be long before `first`. The trip that begins on `first` needs a look of its own, and one is enough.', wrong: 'Looks only at stretches that begin in the range', shows: { temps: [6, 6, 6, 1], trips: [[1, 3, 2]] } },
    { title: 'Cutting equal temperatures apart', text: 'A day that is exactly as warm does not make the coldest day colder. A stretch goes on through it and ends only at a day that is really colder.', wrong: 'Ends a stretch at an equally warm day', shows: { temps: [3, 3, 1], trips: [[0, 2, 2]] } },
  ],
  questions: [
    { q: 'Why may the trips be answered in another order?', a: 'All of them are known before the first answer is given, and the table never changes. So each can wait for its turn, as long as its answer goes back to the right place. That is what is meant by answering offline.' },
    { q: 'What if the trips come one after the other?', a: 'Then one guesses the temperature and halves the guess. For each guess a segment tree knows the longest run of days that are warm enough, and all these trees share most of their nodes. It costs about log² n steps for each trip instead of log n.' },
    { q: 'Why is it enough to look at stretches and not at all trips?', a: 'There are about n² / 2 possible trips, but each has a coldest day, and there are only n days. All trips with the same coldest day lie in the same stretch. Whether one of them fits depends only on the length and the beginning of this stretch.' },
    { q: 'Could I mark the end of each stretch instead?', a: 'Yes, then everything is mirrored. A trip ends on one of the days `first + w − 1` to `last`, and the trip that needs its own look is the one that ends on `last`.' },
  ],
  related: ['best-stretch-inside-a-range', 'largest-rectangle-under-a-skyline', 'largest-value-in-every-window', 'search-tree-with-all-its-versions', 'smallest-value-in-a-fixed-range'],
}
