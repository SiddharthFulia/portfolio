const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const SIZES = [1, 7, 30]
const called = (size) => (size === 1 ? '1 day' : `${size} days`)
// How many of the travel days lie before a ticket that ends on day `last`
const before = (days, last, size) => days.filter((d) => d <= last - size).length
// The lowest cost of the first 0, 1, 2 … travel days
const costs = (days, prices) => days.reduce((cost, last) => [...cost, Math.min(...SIZES.map((size, t) => prices[t] + cost[before(days, last, size)]))], [0])
// Travel days as blocks in the first line, tickets as bars below: [last day, size, line, name]
const strip = (days, tickets = [], tone = {}) => ({
  bars: [...days.map((d) => [d - 0.4, d + 0.4, '']), ...tickets.map(([last, size, , name = size > 1 ? called(size) : '']) => [Math.max(1, last - size + 1) - 0.4, last + 0.4, name])],
  row: [...days.map(() => 0), ...tickets.map(([, , line = 1]) => line)],
  tone,
})

export default {
  rank: 510,
  title: 'Cheapest tickets for travel days',
  also: ['minimum cost for tickets', 'cheapest train passes', 'travel passes'],
  level: 'medium',
  tags: ['dynamic programming', 'recursion', 'two pointers'],
  topics: [],
  about: 'A ferry sells tickets for one day, for 7 days and for 30 days in a row. You know when you travel. What is the lowest price?',

  task: [
    'You work on an island and know all the days on which you need the ferry. `days` lists them in rising order, day 1 being the first of the year. There are three tickets: one for a single day, one for 7 days in a row and one for 30 days in a row. `prices` holds their prices in this order.',
    'A ticket can begin on any day, and during its days you travel as often as you like. A ticket for 7 days that begins on day 3 covers the days 3 to 9. Return the lowest total price with which every travel day is covered. A longer ticket is not always dearer than a shorter one.',
  ],
  call: {
    name: 'cheapestTickets',
    takes: {
      days: { type: 'int[]', label: 'Travel days', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      prices: { type: 'int[]', label: 'Prices for 1, 7 and 30 days', min: 1, max: 1000, least: 3, upTo: 3, most: 3 },
    },
    gives: 'int',
    valid: ({ days }) => (days.some((d, i) => i && d <= days[i - 1]) ? 'Every travel day has to be later than the one before it.' : undefined),
  },
  examples: [
    { in: { days: [1, 4, 5, 6, 8, 10, 14], prices: [2, 7, 15] }, out: 11, why: 'One ticket for 7 days covers the days 4 to 10. Days 1 and 14 get a ticket each: 2 + 7 + 2 = 11.' },
    { in: { days: [3, 9, 15, 20, 26, 32], prices: [4, 9, 15] }, out: 15, why: 'A ticket for 30 days that begins on day 3 is good until day 32. Six single ones would cost 24.' },
    { in: { days: [10], prices: [6, 4, 9] }, out: 4, why: 'Here the ticket for 7 days is the cheapest one, so you buy it for a single day.' },
  ],
  limits: [
    { is: '1 to 100,000 travel days', so: 'Three choices for each travel day are too many combinations to try, even with 30 days.' },
    { is: 'Day numbers from 1 to 1,000,000', so: 'There can be ten times as many calendar days as travel days.' },
    { is: 'Three prices from 1 to 1,000', so: 'The total is at most 100,000,000.' },
  ],
  hints: [
    'Look at the last travel day. Some ticket has to cover it. On which day should that ticket end?',
    'If it ends on the last travel day itself, there are only three possibilities. For each of them, which travel days are still to be paid?',
    'What remains are always the travel days from the first one up to some day. How many such questions are there in all?',
  ],
  asks: {
    views: { plan: { type: 'intervals', label: 'travel days above, tickets below' } },
    *steps({ days }) {
      const draw = (say, tickets, tone) => ({ say, plan: strip(days, tickets, tone) })
      yield draw('Seven travel days: 1, 4, 5, 6, 8, 10 and 14. Every one of them needs a ticket. A single day costs 2, 7 days cost 7 and 30 days cost 15.')
      yield draw('A ticket for 7 days can begin on any day. From day 2 it reaches to day 8 and covers the days 4, 5, 6 and 8.', [[8, 7]], { good: [1, 2, 3, 4], pair: [7] })
      yield draw('The 7 days follow each other. You cannot leave out day 7 and use it on day 14 instead.', [[8, 7]], { bad: [6], pair: [7] })
      yield draw('Seven single tickets cost 14, and one for 30 days costs 15.', days.map((d) => [d, 1]), { pair: range(7, 14) })
      yield draw('A ticket from day 4 to day 10, and single ones for the days 1 and 14: 7 + 2 + 2 = 11. Nothing is cheaper. Return 11.', [[1, 1], [10, 7], [14, 1]], { good: range(0, 10) })
    },
  },
  cases: [
    { name: 'First and last day of a ticket', in: { days: [2, 8], prices: [5, 8, 20] } },
    { name: 'One day too late for the ticket', in: { days: [2, 9], prices: [5, 8, 20] } },
    { name: 'Day 31 is outside', in: { days: [1, 31], prices: [5, 9, 6] } },
    { name: 'Every day of a week', in: { days: [1, 2, 3, 4, 5, 6, 7], prices: [1, 7, 20] } },
    { name: 'The longest ticket is the cheapest', in: { days: [1, 40, 70], prices: [9, 8, 3] } },
    { name: 'Two crowded weeks with a gap', in: { days: [1, 2, 3, 5, 7, 60, 61, 63, 64, 66], prices: [3, 9, 40] } },
    { name: 'A crowded week that begins late', in: { days: [1, 6, 7, 8, 9, 12], prices: [2, 6, 20] } },
    { name: 'A single day with a cheap week', in: { days: [5, 6, 7, 20], prices: [4, 3, 11] } },
    { name: 'The last possible day', in: { days: [1, 1000000], prices: [1000, 1000, 1000] } },
    { name: 'A month beats two weeks', in: { days: [1, 2, 4, 6, 8, 9], prices: [5, 6, 9] } },
    { name: 'A single day before a crowded week', in: { days: [1, 6, 7, 8, 12], prices: [3, 8, 12] } },
  ],
  large: [1000, 100000],
  random(r, n = null) {
    let day = 0
    const wide = n ? 10 : r.pick([2, 5, 20]), days = range(0, n ?? r.int(1, 8)).map(() => (day += r.int(1, wide)))
    return { days, prices: n ? [r.int(1, 300), r.int(100, 1000), r.int(300, 1000)] : [r.int(1, 6), r.int(1, 20), r.int(1, 40)] }
  },
  worst: (n) => ({ days: range(0, n).map((i) => 10 * i + ((i * i) % 7) + 1), prices: [330, 640, 1000] }),

  approaches: [
    {
      id: 'which-ticket-ends-last',
      name: 'Which ticket covers the last day?',
      time: 'O(3ⁿ)', space: 'O(n)',
      cost: 'Each question can ask three new ones. For 30 travel days far apart that is about 300,000,000,000,000 questions.',
      idea: [
        'Some ticket covers the last travel day. Let it end exactly on that day: if it ran on behind it, those days would be wasted, and if you move it to the left it covers more days that you may need.',
        'So there are only three possibilities: 1, 7 or 30 days back from the last travel day. For each one, pay the price and ask the same question for the travel days that lie before the ticket. The lowest total is the answer.',
      ],
      right: 'Moving a ticket to the left until it ends on the last travel day never uncovers a travel day, because behind that day there is none. So among the cheapest plans there is one whose last ticket is one of these three. The days before it have to be covered as cheaply as possible, and that is the same question with fewer days.',
      use: 'To find the rule. With more than about 15 travel days the same questions come back too often.',
      views: { plan: { type: 'intervals', label: 'travel days above, tickets below' }, asked: { type: 'grid', label: 'how often “all days up to here” was asked' } },
      *steps({ days, prices }) {
        const n = days.length, asked = days.map(() => 0)
        let best = Infinity, plan = [], count = 0, shown = 0
        const draw = (at, say, tickets = [], tone = {}, look = {}) => { shown++; return { at, say, vars: { 'best so far': best }, plan: strip(days, tickets, tone), asked: { rows: [asked.map((x) => x || '')], top: days, left: ['asked'], tone: look } } }
        const mark = (chosen) => ({ pair: range(n, n + chosen.length) })
        yield draw('last', `Day ${days[n - 1]} is the last travel day, and some ticket covers it. Let it end there. It can be good for 1, 7 or 30 days.`, SIZES.map((size, t) => [days[n - 1], size, t + 1, called(size)]), { now: [n - 1], pair: range(n, n + 3) })
        function* ask(left, chosen, total) {
          if (!left) {
            count++
            if (total < best) {
              best = total
              plan = chosen
              yield draw(['none', 'take'], `All travel days are covered, with ${chosen.length === 1 ? 'one ticket' : `${chosen.length} tickets`} for ${total}. That is ${count === 1 ? 'the first plan' : `plan ${count}, and the cheapest so far`}.`, chosen, { good: range(0, n + chosen.length) })
            }
            return
          }
          asked[left - 1]++
          for (const [t, size] of SIZES.entries()) {
            const rest = before(days, days[left - 1], size), next = [...chosen, [days[left - 1], size]]
            if (!chosen.length && shown < 30) yield draw('cover', `Say the last ticket is good for ${called(size)} and costs ${prices[t]}. ${rest ? `Still to be covered: ${rest === 1 ? `day ${days[0]}` : `the ${rest} travel days up to day ${days[rest - 1]}`}. That is the same question again.` : 'It covers all travel days.'}`, next, { ...mark(next), now: range(0, rest), good: range(rest, n) }, rest ? { now: [[0, rest - 1]] } : {})
            yield* ask(rest, next, total + prices[t])
          }
        }
        yield* ask(n, [], 0)
        const most = Math.max(...asked)
        yield draw('end', `The lowest total of ${count} plans is ${best}.${most > 1 ? ` The question for ${asked.indexOf(most) ? `the days up to ${days[asked.indexOf(most)]}` : `day ${days[0]} alone`} was asked ${most} times, always with the same answer.` : ''}`, plan, { good: range(0, n + plan.length) }, most > 1 ? { bad: [[0, asked.indexOf(most)]] } : {})
        return best
      },
      code: {
        python: `
def cheapest_tickets(days, prices):
    def cost(count):                      # of the first \`count\` travel days
        if count == 0:
            return 0                                 #@ none
        last, best = days[count - 1], float('inf')   #@ last
        for length, price in zip((1, 7, 30), prices):   #@ last
            rest = count
            while rest > 0 and days[rest - 1] > last - length:
                rest -= 1                            #@ cover
            best = min(best, price + cost(rest))     #@ take
        return best

    return cost(len(days))                           #@ end
`,
        js: `
function cheapestTickets(days, prices) {
  function cost(count) {                  // of the first \`count\` travel days
    if (count === 0) return 0;                       //@ none
    const last = days[count - 1];                    //@ last
    let best = Infinity;
    [1, 7, 30].forEach((length, t) => {              //@ last
      let rest = count;
      while (rest > 0 && days[rest - 1] > last - length) rest--;   //@ cover
      best = Math.min(best, prices[t] + cost(rest));   //@ take
    });
    return best;
  }

  return cost(days.length);                          //@ end
}
`,
        java: `
class Solution {
  static final int[] LENGTHS = {1, 7, 30};

  static int cheapestTickets(int[] days, int[] prices) {
    return cost(days, prices, days.length);          //@ end
  }

  // The cost of the first \`count\` travel days
  static int cost(int[] days, int[] prices, int count) {
    if (count == 0) return 0;                        //@ none
    int last = days[count - 1], best = Integer.MAX_VALUE;   //@ last
    for (int t = 0; t < 3; t++) {
      int rest = count;
      while (rest > 0 && days[rest - 1] > last - LENGTHS[t]) rest--;   //@ cover
      best = Math.min(best, prices[t] + cost(days, prices, rest));   //@ take
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

const int LENGTHS[] = {1, 7, 30};

// The cost of the first \`count\` travel days
int cost(const vector<int>& days, const vector<int>& prices, int count) {
  if (count == 0) return 0;                          //@ none
  int last = days[count - 1], best = INT_MAX;        //@ last
  for (int t = 0; t < 3; t++) {
    int rest = count;
    while (rest > 0 && days[rest - 1] > last - LENGTHS[t]) rest--;   //@ cover
    best = min(best, prices[t] + cost(days, prices, rest));   //@ take
  }
  return best;
}

int cheapestTickets(const vector<int>& days, const vector<int>& prices) {
  return cost(days, prices, days.size());            //@ end
}
`,
      },
    },
    {
      id: 'a-total-for-every-calendar-day',
      name: 'A total for every calendar day',
      time: 'O(d)', space: 'O(d)', growth: false,
      cost: 'd is the number of the last travel day. Every calendar day up to it gets one entry, also the days on which you stay at home.',
      idea: [
        'The questions that came back again and again were all of one kind: what do all travel days up to this day cost? Answer it once for each day of the calendar, from the first day to the last, and write the answer down.',
        'On a day at home nothing new has to be paid, so the total of the day before stays. On a travel day one of the three tickets ends today. The days before it are paid already, and what they cost is in the table: 1, 7 or 30 days back.',
      ],
      right: 'The total of a travel day is the best of three plans, each made of a ticket that ends today and the cheapest plan for the days before that ticket. There is no other kind of plan worth looking at. All three totals belong to earlier days and are final when they are read.',
      use: 'For a calendar of a few years, and when the tickets have other lengths: each one is only another number of days to look back.',
      views: { plan: { type: 'intervals', label: 'travel days, and the tickets that end today' }, total: { type: 'grid', label: 'total up to each day, a week in each row' } },
      *steps({ days, prices }) {
        const n = days.length, cost = costs(days, prices), end = days[n - 1]
        // Only the last six weeks are drawn, the rest of the calendar is out of the picture
        const total = (day) => cost[days.filter((d) => d <= day).length]
        const draw = (at, say, day, seen, tickets = [], tone = {}, look = {}, from = null) => {
          const last = Math.floor((Math.max(1, day) - 1) / 7), first = Math.max(0, last - 5), rows = range(first, Math.min(first + 6, Math.floor((end - 1) / 7) + 1))
          const cell = (d) => [Math.floor((d - 1) / 7) - first, (d - 1) % 7], there = (d) => d >= 1 && cell(d)[0] >= 0
          return {
            at, say, vars: { day },
            plan: strip(days, tickets, tone),
            total: { rows: rows.map((w) => range(1, 8).map((i) => (w * 7 + i <= seen ? total(w * 7 + i) : ''))), top: range(1, 8), left: rows.map((w) => `from day ${w * 7 + 1}`), tone: Object.fromEntries(Object.entries(look).map(([t, ds]) => [t, ds.filter(there).map(cell)])), arrows: from !== null && there(from) ? [[cell(from), cell(day)]] : [] },
          }
        }
        yield draw('begin', 'Before the first day nothing has been paid: the total is 0. Now go through the calendar day by day.', 0, 0)
        let day = 1
        for (const [i, d] of days.entries()) {
          if (day < d) yield draw('home', `${day === d - 1 ? `Day ${day} is a day` : `Days ${day} to ${d - 1} are days`} at home. The total stays at ${total(d - 1)}.`, d - 1, d - 1, [], { kept: range(0, i) }, { now: range(Math.max(day, d - 42), d) })
          const sums = SIZES.map((size, t) => total(d - size) + prices[t]), low = Math.min(...sums), t = sums.indexOf(low)
          yield draw(['travel', 'write'], `Day ${d}, a ticket ends here. ${SIZES.map((size, k) => `${k ? 'for' : 'For'} ${called(size)} ${total(d - size)} + ${prices[k]} = ${sums[k]}`).join(', ')}. The lowest is ${low}.`, d, d, SIZES.map((size, k) => [d, size, k + 1, `${called(size)}: ${sums[k]}`]), { now: [i], kept: range(0, i), pair: SIZES.map((_, k) => n + k).filter((_, k) => k !== t), good: [n + t] }, { good: [d], pair: SIZES.map((size) => d - size) }, d - SIZES[t])
          day = d + 1
        }
        const plan = []
        for (let k = n; k > 0;) { const t = SIZES.findIndex((size, x) => prices[x] + cost[before(days, days[k - 1], size)] === cost[k]); plan.unshift([days[k - 1], SIZES[t]]); k = before(days, days[k - 1], SIZES[t]) }
        yield draw('end', `The last travel day is reached. All of them together cost ${cost[n]}, with ${plan.length === 1 ? 'one ticket' : `${plan.length} tickets`}.`, end, end, plan, { good: range(0, n + plan.length) }, { good: [end] })
        return cost[n]
      },
      code: {
        python: `
def cheapest_tickets(days, prices):
    travel = set(days)
    total = [0]                                      #@ begin
    for day in range(1, days[-1] + 1):
        if day not in travel:
            total.append(total[-1])                  #@ home
            continue
        total.append(min(
            price + total[max(0, day - length)]      #@ travel
            for length, price in zip((1, 7, 30), prices)   #@ write
        ))
    return total[-1]                                 #@ end
`,
        js: `
function cheapestTickets(days, prices) {
  const end = days[days.length - 1];
  const total = new Array(end + 1).fill(0);          //@ begin
  let next = 0;                           // the next travel day
  for (let day = 1; day <= end; day++) {
    if (day < days[next]) {
      total[day] = total[day - 1];                   //@ home
      continue;
    }
    next++;
    total[day] = Math.min(                           //@ write
      prices[0] + total[day - 1],                    //@ travel
      prices[1] + total[Math.max(0, day - 7)],
      prices[2] + total[Math.max(0, day - 30)],
    );
  }
  return total[end];                                 //@ end
}
`,
        java: `
class Solution {
  static int cheapestTickets(int[] days, int[] prices) {
    int end = days[days.length - 1], next = 0;
    int[] total = new int[end + 1];                  //@ begin
    for (int day = 1; day <= end; day++) {
      if (day < days[next]) {
        total[day] = total[day - 1];                 //@ home
        continue;
      }
      next++;
      int one = prices[0] + total[day - 1];          //@ travel
      int week = prices[1] + total[Math.max(0, day - 7)];
      int month = prices[2] + total[Math.max(0, day - 30)];
      total[day] = Math.min(one, Math.min(week, month));   //@ write
    }
    return total[end];                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestTickets(const vector<int>& days, const vector<int>& prices) {
  int end = days.back(), next = 0;
  vector<int> total(end + 1, 0);                     //@ begin
  for (int day = 1; day <= end; day++) {
    if (day < days[next]) {
      total[day] = total[day - 1];                   //@ home
      continue;
    }
    next++;
    int one = prices[0] + total[day - 1];            //@ travel
    int week = prices[1] + total[max(0, day - 7)];
    int month = prices[2] + total[max(0, day - 30)];
    total[day] = min(one, min(week, month));         //@ write
  }
  return total[end];                                 //@ end
}
`,
      },
    },
    {
      id: 'travel-days-only',
      name: 'Travel days only, with two pointers',
      time: 'O(n)', space: 'O(n)',
      cost: 'One entry for each travel day. The two pointers go only forward, so together they take at most 2n steps, however far apart the days are.',
      idea: [
        'Totals change on travel days only, so the days at home need no entry. But then “7 days back” is no longer a place in the table. You need to know which travel day is the first one that the ticket still covers.',
        'Keep a pointer for that: `week` stands on the first travel day of the 7-day ticket that ends today, `month` does the same for 30 days. When today moves on, both can only move on as well, never back.',
      ],
      right: '`cost[k]` is what the first k travel days cost, so `cost[week]` pays for everything before the ticket. A travel day that is too old for the ticket of today is too old for every later one. So a pointer never has to go back, and no day is passed over twice.',
      use: 'When the travel days are far apart or the day numbers are large. The time depends only on how often you travel.',
      views: { days: { type: 'row', label: 'days' }, cost: { type: 'row', label: 'cost: of all travel days before this place' } },
      *steps({ days, prices }) {
        const n = days.length, cost = [0]
        let week = 0, month = 0
        const draw = (at, say, i, tone = {}, look = {}) => ({ at, say, vars: { i, week, month }, days: { cells: days, at: i < n && i !== null ? { i, week, month } : {}, tone }, cost: { cells: range(0, n + 1).map((k) => cost[k] ?? ''), tone: look } })
        yield draw('begin', '`cost[0]` is 0, for no travel day at all. Both pointers stand on the first travel day.', null, {}, { good: [0] })
        for (const [i, d] of days.entries()) {
          const old = week, oldMonth = month
          while (days[week] <= d - 7) week++
          while (days[month] <= d - 30) month++
          const sums = [cost[i] + prices[0], cost[week] + prices[1], cost[month] + prices[2]], low = Math.min(...sums), used = [i, week, month][sums.indexOf(low)]
          const moved = week > old ? `7 days back from ${d}, day ${days[old]} is too old, so \`week\` moves to ${days[week]}.` : month > oldMonth ? `Day ${days[oldMonth]} is too old for 30 days, so \`month\` moves on.` : `Today is day ${d}. The first travel day of these 7 days is ${week === i ? 'today' : `day ${days[week]}`}.`
          cost.push(low)
          yield draw([...(week > old ? ['week'] : []), ...(month > oldMonth ? ['month'] : []), ...(week > old || month > oldMonth ? [] : ['pay']), 'write'], `${moved} Of ${cost[i]} + ${prices[0]}, ${cost[week]} + ${prices[1]} and ${cost[month]} + ${prices[2]} the lowest is ${low}.`, i, { now: [i], pair: range(week, i), gone: range(0, Math.min(week, i)) }, { pair: [...new Set([i, week, month])].filter((k) => k !== used), kept: [used], good: [i + 1] })
        }
        yield draw('end', `The last entry pays for all ${n > 1 ? `${n} travel days` : 'of it'}: ${cost[n]}.`, null, { good: range(0, n) }, { good: [n] })
        return cost[n]
      },
      code: {
        python: `
def cheapest_tickets(days, prices):
    cost = [0]                                       #@ begin
    week = month = 0
    for i, today in enumerate(days):
        while days[week] <= today - 7:               #@ week
            week += 1                                #@ week
        while days[month] <= today - 30:             #@ month
            month += 1                               #@ month
        cost.append(min(                             #@ write
            cost[i] + prices[0],                     #@ pay
            cost[week] + prices[1],                  #@ pay
            cost[month] + prices[2],
        ))
    return cost[-1]                                  #@ end
`,
        js: `
function cheapestTickets(days, prices) {
  const cost = [0];                                  //@ begin
  let week = 0, month = 0;
  days.forEach((today, i) => {
    while (days[week] <= today - 7) week++;          //@ week
    while (days[month] <= today - 30) month++;       //@ month
    cost.push(Math.min(                              //@ write
      cost[i] + prices[0],                           //@ pay
      cost[week] + prices[1],                        //@ pay
      cost[month] + prices[2],
    ));
  });
  return cost[days.length];                          //@ end
}
`,
        java: `
class Solution {
  static int cheapestTickets(int[] days, int[] prices) {
    int n = days.length, week = 0, month = 0;
    int[] cost = new int[n + 1];                     //@ begin
    for (int i = 0; i < n; i++) {
      while (days[week] <= days[i] - 7) week++;      //@ week
      while (days[month] <= days[i] - 30) month++;   //@ month
      int longer = Math.min(cost[week] + prices[1], cost[month] + prices[2]);   //@ pay
      cost[i + 1] = Math.min(cost[i] + prices[0], longer);   //@ write
    }
    return cost[n];                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int cheapestTickets(const vector<int>& days, const vector<int>& prices) {
  int n = days.size(), week = 0, month = 0;
  vector<int> cost(n + 1, 0);                        //@ begin
  for (int i = 0; i < n; i++) {
    while (days[week] <= days[i] - 7) week++;        //@ week
    while (days[month] <= days[i] - 30) month++;     //@ month
    int longer = min(cost[week] + prices[1], cost[month] + prices[2]);   //@ pay
    cost[i + 1] = min(cost[i] + prices[0], longer);  //@ write
  }
  return cost[n];                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins a long ticket as soon as it saves money',
      js: `
function cheapestTickets(days, prices) {
  let i = 0, total = 0;
  while (i < days.length) {
    let best = null;
    [1, 7, 30].forEach((length, t) => {
      let next = i;
      while (next < days.length && days[next] < days[i] + length) next++;
      const each = prices[t] / (next - i);
      if (!best || each < best.each) best = { each, next, price: prices[t] };
    });
    total += best.price;
    i = best.next;
  }
  return total;
}
`,
    },
    {
      name: 'Lets a ticket for 7 days cover 8',
      js: `
function cheapestTickets(days, prices) {
  const cost = [0];
  let week = 0, month = 0;
  days.forEach((today, i) => {
    while (days[week] < today - 7) week++;
    while (days[month] < today - 30) month++;
    cost.push(Math.min(cost[i] + prices[0], cost[week] + prices[1], cost[month] + prices[2]));
  });
  return cost[days.length];
}
`,
    },
    {
      name: 'Counts in calendar weeks',
      js: `
function cheapestTickets(days, prices) {
  const cost = [0];
  const start = (today, length) => days.findIndex((d) => Math.floor((d - 1) / length) === Math.floor((today - 1) / length));
  days.forEach((today, i) => {
    cost.push(Math.min(cost[i] + prices[0], cost[start(today, 7)] + prices[1], cost[start(today, 30)] + prices[2]));
  });
  return cost[days.length];
}
`,
    },
    {
      name: 'Pays the single price for a day that stands alone',
      js: `
function cheapestTickets(days, prices) {
  const cost = [0];
  let week = 0, month = 0;
  days.forEach((today, i) => {
    while (days[week] <= today - 7) week++;
    while (days[month] <= today - 30) month++;
    let best = cost[i] + prices[0];
    if (week < i) best = Math.min(best, cost[week] + prices[1]);
    if (month < i) best = Math.min(best, cost[month] + prices[2]);
    cost.push(best);
  });
  return cost[days.length];
}
`,
    },
  ],
  mistakes: [
    { title: 'Buying the first long ticket that pays off', text: 'A ticket for 7 days from day 1 covers four travel days here and saves 1. Waiting until day 4 covers five and saves 3. Which start is best only shows when you look at all days.', wrong: 'Begins a long ticket as soon as it saves money', shows: { days: [1, 4, 5, 6, 8, 10, 14], prices: [2, 7, 15] } },
    { title: 'One day too many', text: 'A ticket that ends today and is good for 7 days began 6 days ago. A travel day exactly 7 days back is no longer covered, so the comparison needs `<=` and not `<`.', wrong: 'Lets a ticket for 7 days cover 8', shows: { days: [2, 9], prices: [5, 8, 20] } },
    { title: 'Thinking of Monday to Sunday', text: 'A ticket may begin on any day, not only on the first day of a week or a month. Here one ticket covers the days 6 to 9, although a calendar week ends on day 7.', wrong: 'Counts in calendar weeks', shows: { days: [6, 7, 8, 9], prices: [2, 5, 20] } },
    { title: 'Taking longer tickets for dearer', text: 'Sometimes the ticket for 7 days costs less than the one for a day. The program must not leave it out because only one travel day falls into it.', wrong: 'Pays the single price for a day that stands alone', shows: { days: [10], prices: [6, 4, 9] } },
  ],
  questions: [
    { q: 'How do I find out which tickets to buy?', a: 'Remember for each travel day which of the three tickets gave the lowest total. Then walk back from the last travel day: note its ticket, jump in front of its first day, and go on until nothing is left.' },
    { q: 'Can I also begin at the first travel day?', a: 'Yes, it works the same in a mirror. The first travel day needs a ticket, let it begin exactly there, and ask for the days behind it. Then the table is filled from the end to the beginning.' },
    { q: 'What if there are more kinds of tickets?', a: 'Give each kind its own pointer. With k kinds the time is O(k · n), and nothing else changes.' },
    { q: 'Do I have to keep all totals?', a: 'No. No ticket reaches further back than 30 days, so older totals are never read again. A queue with the totals of the last 30 days is enough, and then the memory no longer grows with the number of travel days.' },
  ],
  related: ['best-paid-jobs-without-overlap', 'cheapest-way-up-the-stairs', 'paint-a-row-of-houses', 'can-a-text-be-cut-into-words'],
}
