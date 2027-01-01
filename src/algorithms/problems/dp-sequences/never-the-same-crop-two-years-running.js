const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const CROPS = ['rye', 'beans', 'clover']
const turned = (gains) => CROPS.map((_, c) => gains.map((year) => year[c]))
const sumOf = (gains, plan) => plan.reduce((s, c, y) => s + gains[y][c], 0)
const shown = (parts) => parts.join(' + ').replaceAll('+ -', '- ')

export default {
  rank: 19012,
  title: 'Never the same crop two years running',
  also: ['best activity for each day without repeating', 'vacation planning with three activities', 'ninja training'],
  level: 'medium',
  parts: { 'dp-sequences': 'house-robber' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Rye, beans or clover: each year has its own gain for each crop, but none may follow itself. Plan for the largest total gain.',

  task: [
    'A farmer has one field and three crops: rye, beans and clover. For each of the coming years he has worked out what each of them would bring. `gains[y]` has these three numbers for one year, always in this order, and the years come one after the other. A number below zero means a loss.',
    'Every year the field carries exactly one crop, also in a year in which all three lose money. The same crop must never stand there two years in a row, because that tires the soil.',
    'Return the largest total gain over all the years.',
  ],
  call: {
    name: 'bestHarvest',
    takes: { gains: { type: 'int[][]', label: 'Gain of each crop in each year', min: -10000, max: 10000, least: 1, upTo: 100000, most: 6 } },
    gives: 'int',
    valid: ({ gains }) => (gains.every((year) => year.length === 3) ? undefined : 'Each year needs three numbers, for rye, beans and clover.'),
  },
  examples: [
    { in: { gains: [[1, 9, 6], [3, 2, 3], [4, 9, -1], [1, 4, -2], [8, 3, 4]] }, out: 28, why: 'Beans, clover, rye, beans, rye: 9 + 3 + 4 + 4 + 8. In year 3 beans would bring 9 and not 4, but then year 4 has only rye with 1 or clover with a loss.' },
    { in: { gains: [[5, 1, 2], [6, 1, 2]] }, out: 8, why: 'Rye is best in both years, but it must not follow itself. Clover first and then rye: 2 + 6.' },
    { in: { gains: [[-4, -3, -9]] }, out: -3, why: 'One year, and every crop loses money. Something has to grow, so take the smallest loss.' },
  ],
  limits: [
    { is: '1 to 100,000 years', so: 'No farmer plans that far, but the number of plans doubles with each year. One pass over the years has to do.' },
    { is: 'Gains from -10,000 to 10,000', so: 'The total lies between minus and plus one billion, so 32 bits are enough. And a best value must not start at 0.' },
  ],
  hints: [
    'Suppose the plan up to last year is made. What do you have to know about it to choose this year’s crop?',
    'Only which crop stood there last, and how much came in up to then. So three totals are enough for each year, one for each last crop.',
    'Beans this year: last year it was rye or clover. Which of these two totals do you take? And what happens if you change the three totals one after the other in the same place?',
  ],
  asks: {
    views: { gains: { type: 'grid', label: 'gain of each crop in each year' } },
    *steps({ gains }) {
      const n = gains.length, draw = (say, plan, look = 'good', more = {}) => ({ say, gains: { rows: turned(gains), top: range(1, n + 1), left: CROPS, tone: plan ? { [look]: plan.map((c, y) => [c, y]), ...more } : {} } })
      yield draw('Five years with three crops. Each year one of them grows on the field.')
      yield draw('Beans, rye, beans, rye, clover. Each year the best crop that is allowed: 9 + 3 + 9 + 1 + 4 = 26.', [1, 0, 1, 0, 2], 'pair')
      yield draw('Beans in the years 3 and 4 would bring 9 + 4, but the same crop must not follow itself.', [1, 0, 1, 1, 0], 'pair', { pair: [[1, 0], [0, 1], [0, 4]], bad: [[1, 2], [1, 3]] })
      yield draw('Take less in year 3, and year 4 and 5 get better: 9 + 3 + 4 + 4 + 8 = 28. Return 28.', [1, 2, 0, 1, 0])
    },
  },
  hidden: [
    { name: 'One year', in: { gains: [[2, 7, 5]] }, breaks: 'Code that compares with a year before. There is none, so the best single crop wins.' },
    { name: 'The best crop twice', in: { gains: [[5, 1, 1], [5, 1, 1]] }, breaks: 'Taking the best crop of each year. Rye twice would bring 10, but it must not follow itself.', catches: ['Forgets the rule'] },
    { name: 'A good year is coming', in: { gains: [[5, 6, 1], [1, 9, 1]] }, breaks: 'Choosing year by year. Beans look best now, by 1, and then they are missing next year, when they bring 9.', catches: ['Takes the best crop that is allowed'] },
    { name: 'Two crops in one year', in: { gains: [[1, 1, 1], [1, 5, 9]] }, breaks: 'Changing the totals one after the other. Clover then builds on the beans of the same year and finds 16 instead of 10.', catches: ['Writes over the totals too early'] },
    { name: 'The largest gain is in the way', in: { gains: [[8, 1, 1], [9, 7, 1], [8, 1, 1]] }, breaks: 'Filling in the largest gains first. The 9 in the middle blocks an 8 on both sides.', catches: ['Fills in the largest gains first'] },
    { name: 'There and back', in: { gains: [[5, 1, 1], [1, 5, 1], [5, 1, 1]] }, breaks: 'Going round through all three crops. Two that take turns are allowed as well.', catches: ['Goes round in a fixed order'] },
    { name: 'A loss between two good years', in: { gains: [[1, 9, 1], [-3, -2, -6], [1, 9, 1]] }, breaks: 'Leaving the field empty in the bad year. Something has to grow, and rye with a loss of 3 is the best that fits.', catches: ['Leaves the field empty in a bad year'] },
    { name: 'Losses only', in: { gains: [[-7, -4, -5], [-2, -3, -8]] }, breaks: 'A best value that starts at 0. Every plan ends below zero here, the best one at -6.', catches: ['Leaves the field empty in a bad year'] },
    { name: 'All crops alike', in: { gains: [[4, 4, 4], [4, 4, 4], [4, 4, 4], [4, 4, 4]] }, breaks: 'Code that needs a single best crop. Any change of crops brings 16.' },
    { name: 'Fourteen years', make: (r) => ({ gains: range(0, 14).map(() => r.ints(3, -10000, 10000)) }), breaks: 'Small mistakes that only show after many years, with gains and losses mixed.', catches: ['Takes the best crop that is allowed', 'Fills in the largest gains first', 'Writes over the totals too early'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Trying the plans one by one. Their number has more than 30,000 digits.', catches: ['every-plan'] },
    { name: 'Largest size, two crops take turns', size: 100000, make: (r, n) => ({ gains: range(0, n).map(() => [10000, 9999, -10000]) }), want: ({ gains }) => Math.ceil(gains.length / 2) * 10000 + (gains.length >> 1) * 9999, breaks: 'Going round through all three crops. Clover loses 10,000 each time, and rye and beans do well without it.', catches: ['every-plan', 'Goes round in a fixed order'] },
    { name: 'Largest loss of all', size: 100000, make: (r, n) => ({ gains: range(0, n).map(() => [-10000, -10000, -10000]) }), want: ({ gains }) => gains.length * -10000, breaks: 'A start value such as -999,999 for “not possible yet”. Here the true total goes down to -1,000,000,000.', catches: ['every-plan', 'Leaves the field empty in a bad year'] },
  ],
  random: (r, n = null) => ({ gains: range(0, n ?? r.int(1, 6)).map(() => (n ? r.ints(3, -10000, 10000) : r.ints(3, -3, 9))) }),
  worst: (n) => ({ gains: range(0, n).map((y) => [(y * 7919) % 10000, (y * 104729) % 10000, (y * 1299709) % 10000]) }),

  approaches: [
    {
      id: 'every-plan',
      name: 'Try every plan',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Three choices in the first year and two in every other one. That makes 1.5 million plans for 20 years and 1,600 million for 30.',
      idea: [
        'Go through the years from the front. Try each crop except last year’s, and ask how much the rest of the years can bring after it. Keep the best.',
        'What you have to hand on is only the next year and the crop that stands on the field now.',
      ],
      right: 'Each allowed plan is a row of such choices, and every choice is tried. So the best plan is among them. Crops that would follow themselves are left out before they are tried, so no forbidden plan is ever counted.',
      use: 'For up to 20 years, and to check a faster solution.',
      views: { gains: { type: 'grid', label: 'best plan so far' } },
      *steps({ gains }) {
        const n = gains.length, all = 3 * 2 ** (n - 1)
        const draw = (at, say, vars, plan) => ({ at, say, vars, gains: { rows: turned(gains), top: range(1, n + 1), left: CROPS, tone: plan ? { good: plan.map((c, y) => [c, y]) } : {} } })
        yield draw('try', `Three crops to begin with${n > 1 ? ', then two each year, because last year’s is left out' : ''}. That makes ${all} plans. Try them all.`, {})
        let best = -Infinity, kept = [], since = 0
        const plan = []
        const found = []
        const walk = (y) => {
          if (y === n) {
            const sum = sumOf(gains, plan)
            if (sum > best) { best = sum; kept = [...plan]; found.push([`${since ? `${since === 1 ? 'One plan was' : `${since} plans were`} no better. Then: ` : ''}${plan.map((c) => CROPS[c]).join(', ')}. That makes ${shown(plan.map((c, i) => gains[i][c]))}${n > 1 ? ` = ${sum}` : ''}.`, sum, kept]); since = 0 } else since++
            return
          }
          for (let c = 0; c < 3; c++) if (c !== plan[y - 1]) { plan.push(c); walk(y + 1); plan.pop() }
        }
        walk(0)
        for (const [say, sum, of] of found) yield draw(['over', 'try'], say[0].toUpperCase() + say.slice(1), { best: sum }, of)
        yield draw('end', `All ${all} plans are tried${since ? `, and the last ${since === 1 ? 'one was' : `${since} were`} no better` : ''}. The largest gain is ${best}.`, { best }, kept)
        return best
      },
      code: {
        python: `
def best_harvest(gains):
    def rest(year, last):
        if year == len(gains):
            return 0                                   #@ over
        best = float('-inf')
        for crop in range(3):
            if crop != last:
                total = gains[year][crop] + rest(year + 1, crop)  #@ try
                best = max(best, total)                #@ try
        return best

    return rest(0, -1)                                 #@ end
`,
        js: `
function bestHarvest(gains) {
  function rest(year, last) {
    if (year === gains.length) return 0;               //@ over
    let best = -Infinity;
    for (let crop = 0; crop < 3; crop++) {
      if (crop === last) continue;
      const total = gains[year][crop] + rest(year + 1, crop);  //@ try
      best = Math.max(best, total);                    //@ try
    }
    return best;
  }

  return rest(0, -1);                                  //@ end
}
`,
        java: `
class Solution {
  static int bestHarvest(int[][] gains) {
    return rest(gains, 0, -1);                         //@ end
  }

  static int rest(int[][] gains, int year, int last) {
    if (year == gains.length) return 0;                //@ over
    int best = Integer.MIN_VALUE;
    for (int crop = 0; crop < 3; crop++) {
      if (crop == last) continue;
      int total = gains[year][crop] + rest(gains, year + 1, crop);  //@ try
      best = Math.max(best, total);                    //@ try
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

int rest(const vector<vector<int>>& gains, int year, int last) {
  if (year == (int)gains.size()) return 0;             //@ over
  int best = INT_MIN;
  for (int crop = 0; crop < 3; crop++) {
    if (crop == last) continue;
    int total = gains[year][crop] + rest(gains, year + 1, crop);  //@ try
    best = max(best, total);                           //@ try
  }
  return best;
}

int bestHarvest(vector<vector<int>> gains) {
  return rest(gains, 0, -1);                           //@ end
}
`,
      },
    },
    {
      id: 'three-totals',
      name: 'One total for each last crop',
      time: 'O(n)', space: 'O(1)',
      cost: 'Three sums and three comparisons for each year. 100,000 years take 600,000 steps.',
      idea: [
        'For the years to come it does not matter how the plan began. Two things count: which crop stands on the field now, and how much came in so far. So keep three totals: the best plan that ends with rye, the best that ends with beans, the best that ends with clover.',
        'Next year each total gets a new value. Rye can follow beans or clover, so take the larger one of these two totals and add what rye brings. The same for the other two. All three are worked out **from the old totals**, before any of them is replaced.',
        'After the last year the largest of the three is the answer.',
      ],
      right: 'Two plans that end with the same crop have exactly the same choices from then on. So the smaller total of the two can never catch up, and only the larger one is worth keeping. A best plan that ends with rye has beans or clover in the year before, and up to there it has to be a best plan as well, otherwise you could exchange that part for a better one. Both cases are compared.',
      use: 'Always here. With more crops the three names become a list, and with costs instead of gains the larger one becomes the smaller one.',
      views: { gains: { type: 'grid', label: 'gain of this year' }, totals: { type: 'grid', label: 'best total that ends with this crop' } },
      *steps({ gains }) {
        const n = gains.length, totals = [[...gains[0]]], from = [[-1, -1, -1]]
        const draw = (at, say, vars, gainTone, tone, arrows = []) => ({ at, say, vars, gains: { rows: turned(gains), top: range(1, n + 1), left: CROPS, tone: gainTone }, totals: { rows: CROPS.map((_, c) => range(0, n).map((y) => totals[y]?.[c] ?? '')), top: range(1, n + 1), left: CROPS, tone, arrows } })
        const column = (y) => [0, 1, 2].map((c) => [c, y])
        yield draw('begin', 'After year 1 each total is just the gain of its crop.', {}, { now: column(0) }, { now: column(0) })
        for (let y = 1; y < n; y++) {
          const old = totals[y - 1], picks = [0, 1, 2].map((c) => { const [a, b] = [0, 1, 2].filter((d) => d !== c); return old[a] >= old[b] ? a : b })
          totals.push(picks.map((p, c) => old[p] + gains[y][c])); from.push(picks)
          yield draw('year', `Year ${y + 1}. ${picks.map((p, c) => `${CROPS[c]} after ${CROPS[p]}: ${shown([old[p], gains[y][c]])} = ${totals[y][c]}`).join('. ').replace(/^r/, 'R').replace('. beans', '. Beans').replace('. clover after', '. Clover after')}.`, {}, { now: column(y) }, { now: column(y) }, picks.map((p, c) => [[p, y - 1], [c, y]]))
        }
        const best = Math.max(...totals[n - 1]), plan = [totals[n - 1].indexOf(best)]
        for (let y = n - 1; y > 0; y--) plan.unshift(from[y][plan[0]])
        const way = plan.map((c, y) => [c, y])
        yield draw('end', `The largest total is ${best}. Followed back, it is ${plan.map((c) => CROPS[c]).join(', ')}.`, { best }, { good: way }, { good: way }, way.slice(1).map((c, i) => [way[i], c]))
        return best
      },
      code: {
        python: `
def best_harvest(gains):
    rye, beans, clover = gains[0]                      #@ begin
    for r, b, c in gains[1:]:
        rye, beans, clover = (                         #@ year
            r + max(beans, clover),                    #@ year
            b + max(rye, clover),                      #@ year
            c + max(rye, beans),                       #@ year
        )
    return max(rye, beans, clover)                     #@ end
`,
        js: `
function bestHarvest(gains) {
  let [rye, beans, clover] = gains[0];                 //@ begin
  for (let year = 1; year < gains.length; year++) {
    const [r, b, c] = gains[year];
    const nextRye = r + Math.max(beans, clover);       //@ year
    const nextBeans = b + Math.max(rye, clover);       //@ year
    const nextClover = c + Math.max(rye, beans);       //@ year
    rye = nextRye;
    beans = nextBeans;
    clover = nextClover;
  }
  return Math.max(rye, beans, clover);                 //@ end
}
`,
        java: `
class Solution {
  static int bestHarvest(int[][] gains) {
    int rye = gains[0][0], beans = gains[0][1], clover = gains[0][2];  //@ begin
    for (int year = 1; year < gains.length; year++) {
      int nextRye = gains[year][0] + Math.max(beans, clover);  //@ year
      int nextBeans = gains[year][1] + Math.max(rye, clover);  //@ year
      int nextClover = gains[year][2] + Math.max(rye, beans);  //@ year
      rye = nextRye;
      beans = nextBeans;
      clover = nextClover;
    }
    return Math.max(rye, Math.max(beans, clover));     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestHarvest(vector<vector<int>> gains) {
  int rye = gains[0][0], beans = gains[0][1], clover = gains[0][2];  //@ begin
  for (size_t year = 1; year < gains.size(); year++) {
    int nextRye = gains[year][0] + max(beans, clover);  //@ year
    int nextBeans = gains[year][1] + max(rye, clover);  //@ year
    int nextClover = gains[year][2] + max(rye, beans);  //@ year
    rye = nextRye;
    beans = nextBeans;
    clover = nextClover;
  }
  return max({rye, beans, clover});                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the best crop that is allowed',
      js: `
function bestHarvest(gains) {
  let last = -1, total = 0;
  for (const year of gains) {
    let pick = -1;
    for (let crop = 0; crop < 3; crop++) {
      if (crop !== last && (pick < 0 || year[crop] > year[pick])) pick = crop;
    }
    total += year[pick];
    last = pick;
  }
  return total;
}
`,
    },
    {
      name: 'Writes over the totals too early',
      js: `
function bestHarvest(gains) {
  const best = [...gains[0]];
  for (const year of gains.slice(1)) {
    best[0] = year[0] + Math.max(best[1], best[2]);
    best[1] = year[1] + Math.max(best[0], best[2]);
    best[2] = year[2] + Math.max(best[0], best[1]);
  }
  return Math.max(...best);
}
`,
    },
    {
      name: 'Forgets the rule',
      js: `
function bestHarvest(gains) {
  let total = 0;
  for (const year of gains) total += Math.max(...year);
  return total;
}
`,
    },
    {
      name: 'Leaves the field empty in a bad year',
      js: `
function bestHarvest(gains) {
  let best = [...gains[0], 0];
  for (const [r, b, c] of gains.slice(1)) {
    const [rye, beans, clover, none] = best;
    best = [
      r + Math.max(beans, clover, none),
      b + Math.max(rye, clover, none),
      c + Math.max(rye, beans, none),
      Math.max(rye, beans, clover, none),
    ];
  }
  return Math.max(...best);
}
`,
    },
    {
      name: 'Fills in the largest gains first',
      js: `
function bestHarvest(gains) {
  const list = [], plan = new Array(gains.length).fill(-1);
  gains.forEach((year, y) => year.forEach((gain, crop) => list.push([gain, y, crop])));
  list.sort((a, b) => b[0] - a[0] || a[1] - b[1] || a[2] - b[2]);
  let total = 0;
  for (const [gain, y, crop] of list) {
    if (plan[y] >= 0 || plan[y - 1] === crop || plan[y + 1] === crop) continue;
    plan[y] = crop;
    total += gain;
  }
  return total;
}
`,
    },
    {
      name: 'Goes round in a fixed order',
      js: `
function bestHarvest(gains) {
  let best = -Infinity;
  for (const step of [1, 2]) {
    for (let start = 0; start < 3; start++) {
      let total = 0;
      gains.forEach((year, y) => { total += year[(start + step * y) % 3]; });
      best = Math.max(best, total);
    }
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Choosing year by year', text: 'The best crop of this year may be the one you need next year. How much that costs can’t be seen today, so all three cases have to stay open.', wrong: 'Takes the best crop that is allowed', shows: { gains: [[5, 6, 1], [1, 9, 1]] } },
    { title: 'Changing the totals in place', text: 'After the first line the total for rye already belongs to this year. Beans that build on it stand on the field in the same year as the rye. Work out all three first, then replace them.', wrong: 'Writes over the totals too early', shows: { gains: [[1, 1, 1], [1, 5, 9]] } },
    { title: 'Starting with a best value of 0', text: 'With losses the total can stay below zero for good. Begin with the numbers of the first year, or with a value far below every possible total.', wrong: 'Leaves the field empty in a bad year', shows: { gains: [[-7, -4, -5], [-2, -3, -8]] } },
    { title: 'Giving the largest gain its place first', text: 'One large number can block two that are nearly as large, one in the year before and one in the year after.', wrong: 'Fills in the largest gains first', shows: { gains: [[8, 1, 1], [9, 7, 1], [8, 1, 1]] } },
  ],
  questions: [
    { q: 'How do I get the plan itself?', a: 'Write down for each year and each crop which crop came before it. Start with the largest of the last three totals and follow these notes back to the first year.' },
    { q: 'What if there are a hundred crops?', a: 'Then comparing each crop with all others costs 10,000 steps a year. Remember only the best and the second best total of last year: every crop builds on the best one, except the crop that is the best one itself, which takes the second.' },
    { q: 'What if a crop has to pause for two years?', a: 'Then the last crop alone does not tell enough. Keep a total for each pair of last two crops, which makes six pairs with three crops.' },
    { q: 'Why can’t I give each crop its best years and mend the clashes afterwards?', a: 'Mending one clash can cause the next one, and so on along the whole row. The three totals avoid that, because each of them belongs to a plan that is allowed already.' },
  ],
  related: ['paint-a-row-of-houses', 'two-production-lines', 'largest-sum-without-neighbours', 'buy-and-sell-with-a-pause', 'cheapest-way-down-a-triangle'],
}
