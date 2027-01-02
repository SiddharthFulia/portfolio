const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const litres = (n) => (n === 1 ? '1 litre' : `${n} litres`)
const totals = (rain) => { let sum = 0; return rain.map((x) => (sum += x)) }
const firstDay = (rain, wish) => totals(rain).findIndex((x) => x >= wish)
const byWish = (wishes) => range(0, wishes.length).sort((a, b) => wishes[a] - wishes[b] || a - b)
const table = (wishes, days, tone = {}) => ({ rows: [wishes, wishes.map((_, i) => days[i] ?? '')], top: range(0, wishes.length), left: ['litres', 'day'], tone: Object.fromEntries(Object.entries(tone).map(([k, at]) => [k, at.flatMap((c) => [[0, c], [1, c]])])) })

// The search by halving once more, with one slip in it
const slip = ({ hit = '', less = 'sums[mid] < wish', none = '-1', list = 'wishes' }) => `
function firstDays(rain, wishes) {
  const sums = [];
  let total = 0;
  for (const amount of rain) sums.push(total += amount);
  return ${list}.map((wish) => {
    let low = 0, high = rain.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      ${hit}
      if (${less}) low = mid + 1;
      else high = mid;
    }
    return low < rain.length ? low : ${none};
  });
}
`

export default {
  rank: 29015,
  title: 'From which day on is it enough',
  known: ['lower bound'],
  also: ['first index where prefix sum reaches a target', 'binary search on prefix sums', 'lower bound on running totals', 'earliest day with enough in total'],
  level: 'easy',
  sections: ['binary-search', 'arrays'],
  parts: { 'offline-methods': 'many-questions-at-once' },
  tags: ['prefix sums', 'binary search', 'offline queries'],
  topics: ['searching', 'arrays', 'sorting'],
  about: 'Rain falls into a tank day by day. For many wishes at once, find the first day on which the tank holds at least so many litres.',

  task: [
    'The rain tank of an allotment garden is empty in the beginning. On day `d`, `rain[d]` litres fall into it. The days are numbered from 0. Nothing is taken out and nothing runs over.',
    'Each gardener has a wish: `wishes[i]` is the number of litres gardener `i` needs for the beds. Return for each wish the number of the **first** day in whose evening the tank holds at least so many litres, or `-1` if there is no such day.',
  ],
  call: {
    name: 'firstDays',
    takes: {
      rain: { type: 'int[]', label: 'Litres of rain on each day', min: 0, max: 10000, least: 1, upTo: 200000, most: 8 },
      wishes: { type: 'int[]', label: 'Litres each gardener needs', min: 0, max: 2000000000, least: 1, upTo: 200000, most: 6 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { rain: [3, 0, 4, 0, 0, 2, 6], wishes: [7, 10, 3, 16, 0] }, out: [2, 6, 0, -1, 0], why: 'In the evenings the tank holds 3, 3, 7, 7, 7, 9 and 15 litres. 7 litres are there on day 2 for the first time. 10 are reached on day 6, and 16 never. 0 litres are enough on day 0 already.' },
    { in: { rain: [0, 5], wishes: [1, 5, 6] }, out: [1, 1, -1], why: 'Day 0 was dry. On day 1 there are 5 litres, which is enough for 1 and for 5.' },
  ],
  limits: [
    { is: '1 to 200,000 days and 1 to 200,000 wishes', so: 'Adding up anew for each wish makes up to 40 billion steps.' },
    { is: '0 to 10,000 litres a day, wishes up to 2,000,000,000', so: 'All the rain together still fits into 32 bits.' },
  ],
  hints: [
    'The same rain is added up for every wish. What could you write down before you look at the first one?',
    'The tank never gets emptier. If it is not enough on some day, what do you know about all days before?',
    'Another way: what if you serve the smallest wish first and the largest one last?',
  ],
  asks: {
    views: { rain: { type: 'row', label: 'rain on each day' }, tank: { type: 'row', bars: true, label: 'litres in the tank, green: enough' }, answer: { type: 'grid', look: 'table', label: 'wishes of the gardeners' } },
    *steps({ rain, wishes }) {
      const tank = totals(rain), days = []
      yield { say: `Every day some rain is added. In the evening of day ${rain.length - 1} the tank holds ${litres(tank.at(-1))}.`, rain: { cells: rain }, tank: { cells: tank }, answer: table(wishes, days) }
      for (const [i, wish] of wishes.slice(0, 6).entries()) {
        const day = firstDay(rain, wish), enough = range(0, rain.length).filter((d) => tank[d] >= wish)
        days.push(day)
        yield { say: day < 0 ? `Gardener ${i} needs ${litres(wish)}. They never come together, so the answer is −1.` : `Gardener ${i} needs ${litres(wish)}. ${day ? `On day ${day - 1} there are only ${tank[day - 1]}, on day ${day} there are ${tank[day]}.` : `${tank[0] === wish ? 'Just as many' : `With ${tank[0]} there are more than enough`}${tank[0] === wish ? ' are there' : ''} on day 0.`}`, rain: { cells: rain, tone: { now: day < 0 ? [] : [day] } }, tank: { cells: tank, tone: { good: enough } }, answer: table(wishes, days, { now: [i] }) }
      }
    },
  },
  hidden: [
    { name: 'One dry day', in: { rain: [0], wishes: [1] }, breaks: 'Returning 1, the number of days, for a wish that is never filled.', catches: ['Gives the number of days for never'] },
    { name: 'A wish for nothing', in: { rain: [0, 0, 5], wishes: [0] }, breaks: 'Waiting for the first rain. An empty tank is enough for 0 litres, so it is day 0.', catches: ['Waits for more than the wish', 'Stops at any day that fits'] },
    { name: 'Dry days after the rain', in: { rain: [4, 0, 0, 0, 0], wishes: [4] }, breaks: 'Stopping at any day with exactly 4 litres. All five have them, and the first one is asked for.', catches: ['Stops at any day that fits', 'Waits for more than the wish'] },
    { name: 'Just enough on the last day', in: { rain: [2, 2, 2], wishes: [6, 7] }, breaks: 'Missing the last day, or taking it for a wish of one litre more.', catches: ['Waits for more than the wish', 'Gives the number of days for never'] },
    { name: 'From large to small', in: { rain: [1, 1, 1, 1], wishes: [4, 3, 2, 1] }, breaks: 'Returning the days in the order of the sorted wishes. The first gardener needs most and waits longest.', catches: ['Answers in the order of the sorted wishes'] },
    { name: 'A little every day', in: { rain: [2, 1, 2, 1, 2], wishes: [5, 8, 3] }, breaks: 'Looking for a single day with so much rain. It comes together over several days.', catches: ['Looks for one wet day'] },
    { name: 'Largest size, late wishes', size: 200000, make: (r, n) => ({ rain: range(0, n).map(() => 1), wishes: range(0, n).map((i) => n - (i % 10)) }), want: ({ wishes }) => wishes.map((w) => w - 1), breaks: 'Adding up anew for each wish. Each one is filled on one of the last ten days.', catches: ['add-up-for-each-wish', 'Looks for one wet day'] },
    { name: 'Largest size, as much as possible', size: 200000, make: (r, n) => ({ rain: range(0, n).map(() => 10000), wishes: range(0, n).map((i) => 2000000000 - 5000 * (i % 3)) }), want: ({ rain: { length: n }, wishes }) => wishes.map((w) => (Math.ceil(w / 10000) <= n ? Math.ceil(w / 10000) - 1 : -1)), breaks: 'Adding up anew for each wish, or a total that does not hold two billion.', catches: ['add-up-for-each-wish', 'Looks for one wet day'] },
    { name: 'Largest size, one storm', size: 200000, make: (r, n) => ({ rain: range(0, n).map((i) => (i ? 0 : 10000)), wishes: range(0, n).map(() => 10000) }), want: ({ wishes }) => wishes.map(() => 0), breaks: 'Finding some day with 10,000 litres by halving and then walking back day by day. All days have them, so each walk is about 100,000 days long.', catches: ['Stops at any day that fits', 'Waits for more than the wish'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Adding up anew for each wish. On average a large part of the days is gone through.', catches: ['add-up-for-each-wish', 'Answers in the order of the sorted wishes', 'Stops at any day that fits'] },
  ],
  random(r, size) {
    const n = size ?? r.int(1, 8), rain = r.list(n, () => (r.chance(size ? 0.9 : 0.35) ? 0 : r.int(1, size ? 10000 : 5)))
    const all = totals(rain).at(-1)
    return { rain, wishes: r.list(size ?? r.int(1, 6), () => r.int(0, size ? Math.floor(all * 1.05) : all + 2)) }
  },
  worst: (n) => ({ rain: range(0, n).map(() => 1), wishes: range(0, n).map(() => n) }),

  approaches: [
    {
      id: 'add-up-for-each-wish',
      name: 'Add up the rain for each wish',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'For each of the q wishes up to n days are added up. 200,000 · 200,000 are 40 billion additions, and most of them are the same again and again.',
      idea: [
        'Take one wish. Start with an empty tank and let it rain, day after day, until there is enough.',
        'The day on which that happens is the answer. If the days run out first, it is −1.',
      ],
      right: 'The days are tried from the first to the last, and the first one that is enough is returned. So there cannot be an earlier one.',
      use: 'For one single wish. Then nothing has to be stored.',
      views: { rain: { type: 'row', label: 'rain, blue: added up for this wish' }, answer: { type: 'grid', look: 'table', label: 'wishes of the gardeners' } },
      *steps({ rain, wishes }) {
        const days = [], n = rain.length
        let added = 0
        yield { at: 'begin', say: 'Each wish gets its own empty tank.', vars: {}, rain: { cells: rain }, answer: table(wishes, days) }
        for (const [i, wish] of wishes.entries()) {
          const day = firstDay(rain, wish), upTo = day < 0 ? n : day + 1, tank = totals(rain)[upTo - 1]
          days.push(day)
          added += upTo
          yield { at: ['next', 'add', 'enough'], say: `${litres(wish)}: ${upTo > 1 ? `${rain.slice(0, upTo).join(' + ')} = ${tank}` : `day 0 brings ${rain[0]}`}. ${day < 0 ? 'The days are over, and it is not enough.' : `That is enough on day ${day}.`}`, vars: { wish, tank }, rain: { cells: rain, tone: { pair: range(0, upTo), ...(day < 0 ? {} : { now: [day] }) } }, answer: table(wishes, days, { now: [i] }) }
        }
        yield { at: 'end', say: `${added} additions for ${n} days and ${wishes.length} wishes.`, vars: {}, rain: { cells: rain }, answer: table(wishes, days, { good: range(0, wishes.length) }) }
        return days
      },
      code: {
        python: `
def first_days(rain, wishes):
    answers = []                                      #@ begin
    for wish in wishes:                               #@ next
        tank, found = 0, -1                           #@ next
        for day, amount in enumerate(rain):
            tank += amount                            #@ add
            if tank >= wish:
                found = day                           #@ enough
                break
        answers.append(found)
    return answers                                    #@ end
`,
        js: `
function firstDays(rain, wishes) {
  const answers = [];                                 //@ begin
  for (const wish of wishes) {                        //@ next
    let tank = 0, found = -1;                         //@ next
    for (let day = 0; day < rain.length; day++) {
      tank += rain[day];                              //@ add
      if (tank >= wish) {
        found = day;                                  //@ enough
        break;
      }
    }
    answers.push(found);
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] firstDays(int[] rain, int[] wishes) {
    int[] answers = new int[wishes.length];           //@ begin
    for (int i = 0; i < wishes.length; i++) {         //@ next
      int tank = 0, found = -1;                       //@ next
      for (int day = 0; day < rain.length; day++) {
        tank += rain[day];                            //@ add
        if (tank >= wishes[i]) {
          found = day;                                //@ enough
          break;
        }
      }
      answers[i] = found;
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstDays(const vector<int>& rain, const vector<int>& wishes) {
  vector<int> answers;                                //@ begin
  for (int wish : wishes) {                           //@ next
    int tank = 0, found = -1;                         //@ next
    for (int day = 0; day < (int)rain.size(); day++) {
      tank += rain[day];                              //@ add
      if (tank >= wish) {
        found = day;                                  //@ enough
        break;
      }
    }
    answers.push_back(found);
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'halve-the-days',
      name: 'Running totals and halving',
      time: 'O((n + q) log n)', space: 'O(n)',
      cost: 'The totals take n additions. Then each of the q wishes looks at about 18 of 200,000 days, which makes less than 4 million looks.',
      idea: [
        'Write down once how much is in the tank in the evening of each day. These totals never fall.',
        'So for a wish the days split in two parts: first those on which it is not enough, then those on which it is. Look at the day in the middle. If it is not enough there, the first good day lies behind it. If it is enough, it is this day or an earlier one.',
      ],
      right: 'All days before `low` are not enough, and all days from `high` on are enough. Each look keeps this true and makes the stretch between them smaller. When they meet, `low` is the first day that is enough. If it lies behind the last day, no day is.',
      use: 'When the wishes come one after the other and each wants its answer at once.',
      views: { tank: { type: 'row', bars: true, label: 'litres in the evening, blue: looked at' }, answer: { type: 'grid', look: 'table', label: 'wishes of the gardeners' } },
      *steps({ rain, wishes }) {
        const tank = totals(rain), days = [], n = rain.length
        yield { at: 'total', say: `Add up once: ${words(tank)} litres in the evenings of the ${n} days.`, vars: {}, tank: { cells: tank }, answer: table(wishes, days) }
        for (const [i, wish] of wishes.entries()) {
          const looked = []
          let low = 0, high = n
          while (low < high) {
            const mid = (low + high) >> 1
            looked.push(mid)
            if (tank[mid] < wish) low = mid + 1
            else high = mid
          }
          const day = low < n ? low : -1
          days.push(day)
          yield { at: ['next', 'middle', 'note'], say: `${litres(wish)}: ${looked.map((d) => `day ${d} has ${tank[d]}, ${tank[d] < wish ? 'too little' : 'enough'}`).join('. Then ')}. ${day < 0 ? 'No day is left, so −1.' : `The first is day ${day}.`}`, vars: { wish, low }, tank: { cells: tank, tone: { pair: looked, good: day < 0 ? [] : [day] } }, answer: table(wishes, days, { now: [i] }) }
        }
        yield { at: 'end', say: 'The rain was added up a single time for all wishes.', vars: {}, tank: { cells: tank }, answer: table(wishes, days, { good: range(0, wishes.length) }) }
        return days
      },
      code: {
        python: `
from bisect import bisect_left
from itertools import accumulate

def first_days(rain, wishes):
    sums = list(accumulate(rain))                     #@ total
    answers = []
    for wish in wishes:                               #@ next
        low = bisect_left(sums, wish)                 #@ middle
        answers.append(low if low < len(rain) else -1)  #@ note
    return answers                                    #@ end
`,
        js: `
function firstDays(rain, wishes) {
  const sums = [];                                    //@ total
  let total = 0;                                      //@ total
  for (const amount of rain) sums.push(total += amount);  //@ total
  const answers = [];
  for (const wish of wishes) {                        //@ next
    let low = 0, high = rain.length;                  //@ next
    while (low < high) {
      const mid = (low + high) >> 1;                  //@ middle
      if (sums[mid] < wish) low = mid + 1;            //@ middle
      else high = mid;                                //@ middle
    }
    answers.push(low < rain.length ? low : -1);       //@ note
  }
  return answers;                                     //@ end
}
`,
        java: `
class Solution {
  static int[] firstDays(int[] rain, int[] wishes) {
    int n = rain.length;
    int[] sums = new int[n], answers = new int[wishes.length];  //@ total
    for (int day = 0, total = 0; day < n; day++) sums[day] = total += rain[day];  //@ total
    for (int i = 0; i < wishes.length; i++) {         //@ next
      int low = 0, high = n;                          //@ next
      while (low < high) {
        int mid = (low + high) / 2;                   //@ middle
        if (sums[mid] < wishes[i]) low = mid + 1;     //@ middle
        else high = mid;                              //@ middle
      }
      answers[i] = low < n ? low : -1;                //@ note
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> firstDays(const vector<int>& rain, const vector<int>& wishes) {
  int n = rain.size();
  vector<int> sums(n), answers;                       //@ total
  partial_sum(rain.begin(), rain.end(), sums.begin());  //@ total
  for (int wish : wishes) {                           //@ next
    int low = lower_bound(sums.begin(), sums.end(), wish) - sums.begin();  //@ middle
    answers.push_back(low < n ? low : -1);            //@ note
  }
  return answers;                                     //@ end
}
`,
      },
    },
    {
      id: 'wishes-from-small-to-large',
      name: 'Serve the wishes from small to large',
      time: 'O(n + q log q)', space: 'O(q)',
      cost: 'Sorting 200,000 wishes takes about 3.5 million comparisons. After that it rains once, and each day and each wish is passed a single time.',
      idea: [
        'A larger wish is never filled earlier than a smaller one. So put the wishes in order, the smallest one first, but remember which gardener each belongs to.',
        'Now let it rain only once. On every day serve those at the front of the line for whom it is enough. Who is still waiting after the last day gets −1.',
      ],
      right: 'A wish is served on the first day whose evening total reaches it, because those in front of it want no more and are served by then. Whoever is behind somebody still waiting wants at least as much, so nobody is passed over who could be served.',
      use: 'When all wishes are known beforehand, and above all when you cannot jump to a day, because its state can only be reached step by step.',
      views: { rain: { type: 'row', label: 'rain, blue: fallen so far' }, line: { type: 'row', label: 'wishes that wait, smallest first' }, answer: { type: 'grid', look: 'table', label: 'wishes of the gardeners' } },
      *steps({ rain, wishes }) {
        const line = byWish(wishes), days = Array(wishes.length).fill(undefined)
        let at = 0, tank = 0
        const wait = () => ({ cells: line.slice(at).map((i) => wishes[i]) })
        yield { at: 'sort', say: `Put the wishes in order: ${words(line.map((i) => wishes[i]))}.`, vars: { tank }, rain: { cells: rain }, line: wait(), answer: table(wishes, days) }
        for (const [day, amount] of rain.entries()) {
          tank += amount
          const from = at
          while (at < line.length && wishes[line[at]] <= tank) days[line[at++]] = day
          const served = line.slice(from, at)
          yield { at: ['add', ...(served.length ? ['serve'] : [])], say: `Day ${day}: ${amount ? `${amount} more, so ${tank} in the tank` : `dry, still ${tank} in the tank`}. ${served.length ? `Enough for ${words(served.map((i) => wishes[i]))}.` : at < line.length ? `The next wish is ${wishes[line[at]]}, so nobody is served.` : 'Nobody waits any more.'}`, vars: { day, tank }, rain: { cells: rain, tone: { pair: range(0, day), now: [day] } }, line: wait(), answer: table(wishes, days, { now: served }) }
        }
        const left = line.slice(at)
        for (const i of left) days[i] = -1
        yield { at: 'end', say: left.length ? `The days are over. ${words(left.map((i) => wishes[i]))} ${left.length === 1 ? 'gets' : 'get'} −1.` : 'The days are over, and everybody was served.', vars: { tank }, rain: { cells: rain }, line: wait(), answer: table(wishes, days, { good: range(0, wishes.length) }) }
        return days
      },
      code: {
        python: `
def first_days(rain, wishes):
    line = sorted(range(len(wishes)), key=lambda i: wishes[i])  #@ sort
    answers, at, tank = [-1] * len(wishes), 0, 0      #@ sort
    for day, amount in enumerate(rain):
        tank += amount                                #@ add
        while at < len(line) and wishes[line[at]] <= tank:
            answers[line[at]] = day                   #@ serve
            at += 1                                   #@ serve
    return answers                                    #@ end
`,
        js: `
function firstDays(rain, wishes) {
  const line = wishes.map((_, i) => i).sort((a, b) => wishes[a] - wishes[b]);  //@ sort
  const answers = wishes.map(() => -1);               //@ sort
  let at = 0, tank = 0;                               //@ sort
  for (let day = 0; day < rain.length; day++) {
    tank += rain[day];                                //@ add
    while (at < line.length && wishes[line[at]] <= tank) {
      answers[line[at++]] = day;                      //@ serve
    }
  }
  return answers;                                     //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] firstDays(int[] rain, int[] wishes) {
    int q = wishes.length, at = 0, tank = 0;
    long[] line = new long[q];                        //@ sort
    for (int i = 0; i < q; i++) line[i] = ((long) wishes[i] << 32) + i;  //@ sort
    Arrays.sort(line);                                //@ sort
    int[] answers = new int[q];
    Arrays.fill(answers, -1);
    for (int day = 0; day < rain.length; day++) {
      tank += rain[day];                              //@ add
      while (at < q && (line[at] >> 32) <= tank) {
        answers[(int) line[at++]] = day;              //@ serve
      }
    }
    return answers;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> firstDays(const vector<int>& rain, const vector<int>& wishes) {
  int q = wishes.size(), at = 0, tank = 0;
  vector<int> line(q), answers(q, -1);                //@ sort
  iota(line.begin(), line.end(), 0);                  //@ sort
  sort(line.begin(), line.end(), [&](int a, int b) { return wishes[a] < wishes[b]; });  //@ sort
  for (int day = 0; day < (int)rain.size(); day++) {
    tank += rain[day];                                //@ add
    while (at < q && wishes[line[at]] <= tank) {
      answers[line[at++]] = day;                      //@ serve
    }
  }
  return answers;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Waits for more than the wish', js: slip({ less: 'sums[mid] <= wish' }) },
    { name: 'Stops at any day that fits', js: slip({ hit: 'if (sums[mid] === wish) return mid;' }) },
    { name: 'Gives the number of days for never', js: slip({ none: 'low' }) },
    { name: 'Answers in the order of the sorted wishes', js: slip({ list: '[...wishes].sort((a, b) => a - b)' }) },
    {
      name: 'Looks for one wet day',
      js: `
function firstDays(rain, wishes) {
  const most = [];
  for (const amount of rain) most.push(Math.max(amount, most.at(-1) ?? 0));
  return wishes.map((wish) => {
    let low = 0, high = rain.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (most[mid] < wish) low = mid + 1;
      else high = mid;
    }
    return low < rain.length ? low : -1;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'A hit in the middle', text: 'On dry days the total stays the same, so the same number can stand there several times. If you stop at the first match you happen to look at, it may be a later day. Go on halving in the left part, and do not walk there day by day, because a dry time can be long.', wrong: 'Stops at any day that fits', shows: { rain: [6, 0, 0], wishes: [6] } },
    { title: 'Just enough is enough', text: 'If the total equals the wish, the gardener can begin. So move on only while the total is smaller, and not when it is equal.', wrong: 'Waits for more than the wish', shows: { rain: [5, 5], wishes: [5] } },
    { title: 'Behind the last day', text: 'For a wish that is too large the search ends at the number of days, a day that does not exist. Ask for this case and return −1.', wrong: 'Gives the number of days for never', shows: { rain: [1, 2], wishes: [4] } },
    { title: 'Sorted wishes lose their owner', text: 'If you sort the wishes to serve them in one go, write each day back to the place where its wish stood. Sort the numbers of the gardeners, and not the bare amounts.', wrong: 'Answers in the order of the sorted wishes', shows: { rain: [2, 2, 2], wishes: [5, 1] } },
  ],
  questions: [
    { q: 'What is this step good for?', a: 'Many questions have the form: from when on is it enough? Here one can look up the total of any day. In larger questions the state of a day is a whole table that is too large to be kept for each day. Then all wishes halve their days together: let it rain once, let each wish look at its middle day when the walk comes by, and do this about 18 times.' },
    { q: 'What if water is taken out on some days?', a: 'Then the totals can fall, and halving no longer works, because a day that is not enough says nothing about earlier ones. Take the largest total so far instead. It never falls, and it reaches the wish on the same first day as the total itself.' },
    { q: 'Why is the answer for 0 litres day 0 and not −1?', a: 'The tank holds at least 0 litres in every evening, also after a dry day. So the first day of all is the answer. The search finds it without a special case.' },
    { q: 'Which of the two fast ways is better?', a: 'For 200,000 days and wishes they differ little. Halving answers each wish at once and can wait for new ones. The sorted line needs to know all wishes first, but it looks at the days only from left to right and does not have to store them.' },
  ],
  related: ['first-place-with-a-large-enough-value', 'after-which-delivery-has-everybody-enough', 'cost-to-bring-all-to-one-height-many-questions', 'sort-the-questions-and-find-the-way-back'],
}
