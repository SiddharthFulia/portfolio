const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const COSTS = { type: 'grid', label: 'paid in all after 0, 1, 2 ... months' }
// What both have cost up to month `to`. Only the last six months are drawn.
const costs = ({ repair, oldMonth, price, newMonth }, to, tone = {}) => {
  const from = Math.max(0, to - 5), months = range(from, Math.max(to, from) + 1)
  return { rows: [months.map((m) => repair + oldMonth * m), months.map((m) => price + newMonth * m)], left: ['old', 'new'], top: months, tone: Object.fromEntries(Object.entries(tone).map(([look, list]) => [look, list.map((row) => [row, to - from])])) }
}
// How far the new one is behind, as a stretch, and what the savings have made up for after each month
const LINE = { type: 'line', label: 'euros caught up, a mark per month' }
const path = (behind, saved, months, marks, tone = {}) => {
  const list = [...new Set(marks)].filter((m) => m >= 0).slice(-8)
  return { from: 0, to: Math.max(behind + 2, saved * Math.max(...list, 0) + 1), points: list.map((m) => saved * m), span: { behind: [0, behind] }, tone: Object.fromEntries(Object.entries(tone).map(([look, ms]) => [look, ms.filter((m) => list.includes(m)).map((m) => saved * m)])) }
}
const answer = ({ repair, oldMonth, price, newMonth }) => (price < repair ? 0 : newMonth >= oldMonth ? -1 : Math.floor((price - repair) / (oldMonth - newMonth)) + 1)

export default {
  rank: 21006,
  title: 'From when on is the second one better',
  known: ['break-even point'],
  also: ['when do two lines cross', 'break even calculation', 'intersection of two linear functions in integers'],
  level: 'easy',
  sections: ['geometry', 'binary-search'],
  parts: { 'dp-advanced': 'dp-optimisation', geometry: 'points-and-lines', 'binary-search': 'on-the-answer' },
  tags: ['maths', 'geometry', 'hull trick', 'binary search'],
  topics: [],
  about: 'A new heating costs more at first and less each month. After how many months has it paid off for the first time?',

  task: [
    'The old heating of a school can be repaired for `repair` euros and then costs `oldMonth` euros every month. A new one can be bought for `price` euros and then costs `newMonth` euros every month.',
    'Return after how many whole months the new one has cost less in all, for the first time. Equally much is not less. If it is cheaper from the very beginning, return 0. If it never gets cheaper, return -1.',
  ],
  call: {
    name: 'monthsUntilCheaper',
    takes: {
      repair: { type: 'long', label: 'Repair', min: 0, max: 1000000000000, most: 60 },
      oldMonth: { type: 'long', label: 'Old one, each month', min: 0, max: 1000000000, most: 20 },
      price: { type: 'long', label: 'Price of the new one', min: 0, max: 1000000000000, most: 60 },
      newMonth: { type: 'long', label: 'New one, each month', min: 0, max: 1000000000, most: 20 },
    },
    gives: 'long',
  },
  examples: [
    { in: { repair: 3, oldMonth: 9, price: 21, newMonth: 5 }, out: 5, why: 'After 4 months the old one has cost 3 + 36 = 39 and the new one 21 + 20 = 41. After 5 months it is 48 and 46.' },
    { in: { repair: 0, oldMonth: 7, price: 12, newMonth: 4 }, out: 5, why: 'After 4 months both have cost 28. Only one month later the new one is cheaper.' },
    { in: { repair: 5, oldMonth: 4, price: 8, newMonth: 4 }, out: -1, why: 'The new one is always 3 euros behind.' },
  ],
  limits: [
    { is: '`repair` and `price` from 0 to 1,000,000,000,000', so: 'It can take 1,000,000,000,001 months. Counting them one by one is far too slow, and 32 bits are too few.' },
    { is: '`oldMonth` and `newMonth` from 0 to 1,000,000,000', so: 'Months times costs can even go beyond 64 bits. Work with the difference of the two heatings.' },
  ],
  hints: [
    'How much is the new one behind on the first day? And how much does it catch up every month?',
    'If it is 18 behind and catches up 4 a month, where does it stand after 4 months, and where after 5? Which kind of rounding is that?',
    'Look at the special cases before you divide. What if it catches up nothing at all? What if it is not behind in the first place?',
  ],
  asks: {
    views: { costs: COSTS },
    *steps(input) {
      const { repair, oldMonth, price, newMonth } = input, m = answer(input)
      yield { say: `The repair costs ${repair}, the new heating ${price}. At first the new one is much dearer.`, costs: costs(input, 0) }
      yield { say: `Each month the old one costs ${oldMonth} and the new one ${newMonth}.`, costs: costs(input, 1) }
      yield { say: `After ${m - 1} months the new one is still dearer in all: ${price + newMonth * (m - 1)} against ${repair + oldMonth * (m - 1)}.`, costs: costs(input, m - 1, { bad: [1] }) }
      yield { say: `After ${m} months it has cost ${price + newMonth * m}, less than the ${repair + oldMonth * m} of the old one. Return ${m}.`, costs: costs(input, m, { good: [1] }) }
    },
  },
  hidden: [
    { name: 'Equal at first', in: { repair: 6, oldMonth: 9, price: 6, newMonth: 2 }, breaks: 'Returning 0 when both cost the same on the first day. The new one is cheaper only after a month.', catches: ['Is content with a tie'] },
    { name: 'The same twice', in: { repair: 4, oldMonth: 3, price: 4, newMonth: 3 }, breaks: 'Dividing by the savings although there are none. Nothing ever changes here.' },
    { name: 'A tie after seven months', in: { repair: 2, oldMonth: 10, price: 37, newMonth: 5 }, breaks: 'Rounding up. 35 euros at 5 a month are exactly 7 months, and then both have cost 72.', catches: ['Is content with a tie'] },
    { name: 'Cheap to buy, dear to run', in: { repair: 30, oldMonth: 2, price: 10, newMonth: 8 }, breaks: 'Returning -1 as soon as the new one costs more each month. On the first day it is the cheaper one.', catches: ['Looks at the monthly costs first'] },
    { name: 'The old one runs for nothing', in: { repair: 9, oldMonth: 0, price: 2, newMonth: 7 }, breaks: 'Forgetting the first day. Later the old one wins, but at the beginning the new one is 7 euros cheaper.', catches: ['Looks at the monthly costs first'] },
    { name: 'Cheaper in every way', in: { repair: 30, oldMonth: 8, price: 11, newMonth: 2 }, breaks: 'Dividing a negative gap. The answer is 0 and no month before the beginning.', catches: ['Divides a negative gap as well'] },
    { name: 'Dearer in every way', in: { repair: 1, oldMonth: 3, price: 9, newMonth: 5 }, breaks: 'Dividing by a negative number. The gap grows from month to month.', catches: ['Divides although the gap grows'] },
    { name: 'Nothing costs anything', in: { repair: 0, oldMonth: 1, price: 0, newMonth: 0 }, breaks: 'Zeros taken for missing values. After one month the old one has cost 1 and the new one still 0.', catches: ['Is content with a tie'] },
    { name: 'Some thousand months', size: 20000, make: (r, n) => ({ repair: 100, oldMonth: 53, price: 3 * n + 101, newMonth: 50 }), breaks: 'A slip by one that small numbers hide. This gap is no multiple of the savings.' },
    { name: 'A tie far away', size: 1000000, make: (r, n) => ({ repair: 0, oldMonth: 11, price: 7 * Math.floor(n / 7) * 1000000, newMonth: 4 }), breaks: 'Counting month by month, or a 32-bit number. The tie comes after more than 142 billion months.', catches: ['month-by-month', 'Cuts to 32 bits', 'Is content with a tie'] },
    { name: 'The longest wait', size: 1000000, make: 'worst', breaks: 'Multiplying the months by the monthly costs. That goes beyond 64 bits.', catches: ['month-by-month', 'Cuts to 32 bits'] },
    { name: 'Far cheaper from the start', size: 1000000, make: (r, n) => ({ repair: n * 1000000, oldMonth: 1000, price: 5, newMonth: 1 }), breaks: 'A gap below zero that is divided, or cut to 32 bits, where it even changes its sign.', catches: ['Divides a negative gap as well', 'Cuts to 32 bits'] },
    { name: 'The longest road to never', size: 1000000, make: (r, n) => ({ repair: n * 1000000, oldMonth: 999999999, price: n * 1000000, newMonth: 1000000000 }), breaks: 'Looking month by month without an end, because the new one never catches up.' },
  ],
  random: (r) => {
    const [low, high] = [r.int(0, 20), r.int(0, 30)].sort((a, b) => a - b), [less, more] = [r.int(0, 10), r.int(0, 10)].sort((a, b) => a - b)
    const dearer = r.chance(0.7), saves = r.chance(0.7)
    return { repair: dearer ? low : high, oldMonth: saves ? more : less, price: dearer ? high : low, newMonth: saves ? less : more }
  },
  worst: (n) => ({ repair: 0, oldMonth: 1000000000, price: n * 1000000, newMonth: 999999999 }),

  approaches: [
    {
      id: 'month-by-month',
      name: 'Add up month by month',
      time: 'O(m)', space: 'O(1)',
      growth: false,
      cost: 'm is the number of months until the answer. With the largest numbers that is a million millions, far too many to go through one by one.',
      idea: [
        'Begin with the repair on one side and the price on the other. Add one month to both and compare, until the new heating has cost less.',
        'One case has to be sorted out before: if the new one is not cheaper on the first day and not cheaper each month either, it never catches up, and the loop would not end.',
      ],
      right: 'The months are tried in order from 0 on, so the first one with a smaller sum is the answer. If the new one saves at least a euro each month, the gap shrinks all the time, so this month comes.',
      use: 'When the answer is known to be small, or to check the other ways.',
      views: { costs: COSTS },
      *steps(input) {
        const { repair, oldMonth, price, newMonth } = input
        if (price >= repair && newMonth >= oldMonth) {
          yield { at: 'never', say: `The new one is not cheaper at first, ${price} against ${repair}, and not cheaper each month either. It never pays off.`, vars: {}, costs: costs(input, 1, { bad: [1] }) }
          yield { at: 'never', say: 'So the answer is -1, and the loop must not even begin.', vars: {} }
          return -1
        }
        let months = 0, before = repair, now = price
        yield { at: 'begin', say: `On the first day it is ${repair} for the repair against ${price} for the new one.`, vars: { months }, costs: costs(input, 0, { [now < before ? 'good' : 'now']: [1] }) }
        while (now >= before) {
          months++
          before += oldMonth
          now += newMonth
          yield { at: 'month', say: `After ${many(months, 'month')}: ${before} for the old one, ${now} for the new one. ${now < before ? 'Now the new one is cheaper.' : now === before ? 'Equal, but that is not less.' : `Still ${now - before} behind.`}`, vars: { months, old: before, new: now }, costs: costs(input, months, { [now < before ? 'good' : 'now']: [1] }) }
        }
        yield { at: 'end', say: `So the answer is ${months}.`, vars: { months }, costs: costs(input, months, { good: [1] }) }
        return months
      },
      code: {
        python: `
def months_until_cheaper(repair, old_month, price, new_month):
    if price >= repair and new_month >= old_month:
        return -1                                  #@ never
    old, new, months = repair, price, 0            #@ begin
    while new >= old:
        old += old_month
        new += new_month
        months += 1                                #@ month
    return months                                  #@ end
`,
        js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  if (price >= repair && newMonth >= oldMonth) return -1;   //@ never
  let oldCost = repair, newCost = price, months = 0;   //@ begin
  while (newCost >= oldCost) {
    oldCost += oldMonth;
    newCost += newMonth;
    months++;                                      //@ month
  }
  return months;                                   //@ end
}
`,
        java: `
class Solution {
  static long monthsUntilCheaper(long repair, long oldMonth, long price, long newMonth) {
    if (price >= repair && newMonth >= oldMonth) return -1;   //@ never
    long oldCost = repair, newCost = price, months = 0;   //@ begin
    while (newCost >= oldCost) {
      oldCost += oldMonth;
      newCost += newMonth;
      months++;                                    //@ month
    }
    return months;                                 //@ end
  }
}
`,
        cpp: `
long long monthsUntilCheaper(long long repair, long long oldMonth,
                             long long price, long long newMonth) {
  if (price >= repair && newMonth >= oldMonth) return -1;   //@ never
  long long oldCost = repair, newCost = price, months = 0;   //@ begin
  while (newCost >= oldCost) {
    oldCost += oldMonth;
    newCost += newMonth;
    months++;                                      //@ month
  }
  return months;                                   //@ end
}
`,
      },
    },
    {
      id: 'double-then-halve',
      name: 'Double the months, then halve',
      time: 'O(log m)', space: 'O(1)',
      growth: false,
      cost: 'm is the answer. Doubling gets past it in at most 41 tries, and halving the stretch between the last two takes about as many again.',
      idea: [
        'Only two numbers matter: how far the new one is `behind` on the first day, and how much is `saved` every month. After some months it is cheaper if months · saved is more than what it was behind.',
        'Once it is cheaper, it stays so. So try 1, 2, 4, 8 ... months until it is enough. The answer lies between the last two tries. Look in the middle again and again and keep the half in which too few turns into enough.',
      ],
      right: 'The savings grow with every month, so all months before the answer are too few and all from there on are enough. `low` is always too few and `high` always enough. When they stand side by side, `high` is the first one that is enough.',
      use: 'When a try is cheap to check, but there is no formula for the answer. With costs that change over the year, for example.',
      views: { line: LINE },
      *steps(input) {
        const { repair, oldMonth, price, newMonth } = input, behind = price - repair, saved = oldMonth - newMonth
        if (behind < 0 || saved <= 0) {
          const first = behind < 0
          yield { at: 'begin', say: `On the first day the new one is ${behind < 0 ? `${-behind} euros cheaper` : behind ? `${behind} behind` : 'neither dearer nor cheaper'}. Each month it ${saved > 0 ? `saves ${saved}` : saved ? `costs ${-saved} more` : 'saves nothing'}.`, vars: { behind, saved }, line: { from: 0, to: Math.abs(behind) + 2, points: [], span: behind > 0 ? { behind: [0, behind] } : {} } }
          yield { at: first ? 'start' : 'never', say: first ? 'It is cheaper from the beginning, so the answer is 0.' : 'It never catches up, so the answer is -1.', vars: {} }
          return first ? 0 : -1
        }
        const tried = []
        let low = 0, high = 1
        const draw = (now) => path(behind, saved, 0, [...tried].sort((a, b) => a - b), { [now * saved > behind ? 'good' : 'now']: [now] })
        yield { at: 'begin', say: `The new one is ${behind} behind, and each month saves ${saved}. How many months are more than ${behind}?`, vars: { behind, saved }, line: path(behind, saved, 0, [0]) }
        for (; ;) {
          tried.push(high)
          const enough = high * saved > behind
          yield { at: enough ? [] : 'double', say: `Try ${many(high, 'month')}: ${high} · ${saved} = ${high * saved}. ${enough ? `More than ${behind}, so this is enough.` : `Not more than ${behind}. Double it.`}`, vars: {}, line: draw(high) }
          if (enough) break
          low = high
          high *= 2
        }
        while (high - low > 1) {
          const mid = Math.floor((low + high) / 2), enough = mid * saved > behind
          tried.push(mid)
          yield { at: ['middle', enough ? 'enough' : 'few'], say: `Between ${low} and ${high}: ${mid} · ${saved} = ${mid * saved}. ${enough ? 'Enough, so the answer is not later.' : 'Too few, so the answer is later.'}`, vars: { low: enough ? low : mid, high: enough ? mid : high }, line: draw(mid) }
          if (enough) high = mid
          else low = mid
        }
        yield { at: 'end', say: `${low ? `${many(low, 'month')} ${low === 1 ? 'is' : 'are'}` : 'No month at all is'} too few and ${high} enough. Return ${high}.`, vars: { low, high }, line: draw(high) }
        return high
      },
      code: {
        python: `
def months_until_cheaper(repair, old_month, price, new_month):
    behind, saved = price - repair, old_month - new_month   #@ begin
    if behind < 0:
        return 0                                   #@ start
    if saved <= 0:
        return -1                                  #@ never
    low, high = 0, 1
    while high * saved <= behind:
        low, high = high, high * 2                 #@ double
    while high - low > 1:
        mid = (low + high) // 2                    #@ middle
        if mid * saved > behind:
            high = mid                             #@ enough
        else:
            low = mid                              #@ few
    return high                                    #@ end
`,
        js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  const behind = price - repair, saved = oldMonth - newMonth;   //@ begin
  if (behind < 0) return 0;                        //@ start
  if (saved <= 0) return -1;                       //@ never
  let low = 0, high = 1;
  while (high * saved <= behind) {
    low = high;
    high *= 2;                                     //@ double
  }
  while (high - low > 1) {
    const mid = Math.floor((low + high) / 2);      //@ middle
    if (mid * saved > behind) {
      high = mid;                                  //@ enough
    } else {
      low = mid;                                   //@ few
    }
  }
  return high;                                     //@ end
}
`,
        java: `
class Solution {
  static long monthsUntilCheaper(long repair, long oldMonth, long price, long newMonth) {
    long behind = price - repair, saved = oldMonth - newMonth;   //@ begin
    if (behind < 0) return 0;                      //@ start
    if (saved <= 0) return -1;                     //@ never
    long low = 0, high = 1;
    while (high * saved <= behind) {
      low = high;
      high *= 2;                                   //@ double
    }
    while (high - low > 1) {
      long mid = (low + high) / 2;                 //@ middle
      if (mid * saved > behind) {
        high = mid;                                //@ enough
      } else {
        low = mid;                                 //@ few
      }
    }
    return high;                                   //@ end
  }
}
`,
        cpp: `
long long monthsUntilCheaper(long long repair, long long oldMonth,
                             long long price, long long newMonth) {
  long long behind = price - repair, saved = oldMonth - newMonth;   //@ begin
  if (behind < 0) return 0;                        //@ start
  if (saved <= 0) return -1;                       //@ never
  long long low = 0, high = 1;
  while (high * saved <= behind) {
    low = high;
    high *= 2;                                     //@ double
  }
  while (high - low > 1) {
    long long mid = (low + high) / 2;              //@ middle
    if (mid * saved > behind) {
      high = mid;                                  //@ enough
    } else {
      low = mid;                                   //@ few
    }
  }
  return high;                                     //@ end
}
`,
      },
    },
    {
      id: 'one-division',
      name: 'Divide the gap by the savings',
      time: 'O(1)', space: 'O(1)',
      cost: 'Two subtractions, two comparisons and one division, however long the wait is.',
      idea: [
        'On the first day the new one is `behind` by price minus repair. Every month it catches up what is `saved`, the old monthly costs minus the new ones.',
        'behind divided by saved, rounded down, is the number of whole months in which it catches up no more than the gap. After these it is still dearer, or both are equal. One more month puts it ahead.',
        'Two cases come first. If it is not behind at all, the answer is 0. If it is behind or level and saves nothing, the answer is -1.',
      ],
      right: 'Let q be the quotient rounded down. Then q · saved is at most behind, so after q months the new one is not cheaper yet. And (q + 1) · saved is more than behind, so after one more month it is. That holds with a rest and without one, and so the tie needs no case of its own.',
      use: 'Always when two things change evenly. The same division tells the hull trick from which place on one line beats another.',
      views: { line: LINE },
      *steps(input) {
        const { repair, oldMonth, price, newMonth } = input, behind = price - repair, saved = oldMonth - newMonth
        yield { at: 'gap', say: `On the first day the new one is ${behind < 0 ? `${-behind} euros cheaper` : behind ? `${price} − ${repair} = ${behind} euros behind` : 'level with the old one'}.`, vars: { behind }, line: path(Math.max(behind, 0), 1, 0, [0]) }
        if (behind < 0) {
          yield { at: 'start', say: 'It is cheaper from the beginning. Whatever happens later, the answer is 0.', vars: { behind } }
          return 0
        }
        yield { at: 'saved', say: `Each month it ${saved > 0 ? `saves ${oldMonth} − ${newMonth} = ${saved}` : saved ? `costs ${-saved} more than the old one` : 'costs exactly as much as the old one'}.`, vars: { saved }, line: path(behind, Math.max(saved, 0), 0, saved > 0 ? [0, 1] : [0], { now: [1] }) }
        if (saved <= 0) {
          yield { at: 'never', say: 'So the gap never shrinks. The answer is -1.', vars: { saved } }
          return -1
        }
        const q = Math.floor(behind / saved), rest = behind - q * saved
        yield { at: [], say: `${behind} / ${saved} is ${q}, ${rest ? `with a rest of ${rest}` : 'without a rest'}. After ${many(q, 'month')} the new one is ${rest ? `still ${rest} behind` : 'level, and that is not less'}.`, vars: {}, line: path(behind, saved, 0, range(0, q + 1), { now: [q] }) }
        yield { at: 'end', say: `One month more makes ${(q + 1) * saved}, past the ${behind}. The answer is ${q} + 1 = ${q + 1}.`, vars: {}, line: path(behind, saved, 0, range(0, q + 2), { good: [q + 1] }) }
        return q + 1
      },
      code: {
        python: `
def months_until_cheaper(repair, old_month, price, new_month):
    behind = price - repair                        #@ gap
    if behind < 0:
        return 0                                   #@ start
    saved = old_month - new_month                  #@ saved
    if saved <= 0:
        return -1                                  #@ never
    return behind // saved + 1                     #@ end
`,
        js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  const behind = price - repair;                   //@ gap
  if (behind < 0) return 0;                        //@ start
  const saved = oldMonth - newMonth;               //@ saved
  if (saved <= 0) return -1;                       //@ never
  return Math.floor(behind / saved) + 1;           //@ end
}
`,
        java: `
class Solution {
  static long monthsUntilCheaper(long repair, long oldMonth, long price, long newMonth) {
    long behind = price - repair;                  //@ gap
    if (behind < 0) return 0;                      //@ start
    long saved = oldMonth - newMonth;              //@ saved
    if (saved <= 0) return -1;                     //@ never
    return behind / saved + 1;                     //@ end
  }
}
`,
        cpp: `
long long monthsUntilCheaper(long long repair, long long oldMonth,
                             long long price, long long newMonth) {
  long long behind = price - repair;               //@ gap
  if (behind < 0) return 0;                        //@ start
  long long saved = oldMonth - newMonth;           //@ saved
  if (saved <= 0) return -1;                       //@ never
  return behind / saved + 1;                       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Is content with a tie',
      js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  if (price <= repair) return 0;
  if (newMonth >= oldMonth) return -1;
  return Math.ceil((price - repair) / (oldMonth - newMonth));
}
`,
    },
    {
      name: 'Looks at the monthly costs first',
      js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  if (newMonth >= oldMonth) return -1;
  if (price < repair) return 0;
  return Math.floor((price - repair) / (oldMonth - newMonth)) + 1;
}
`,
    },
    {
      name: 'Divides a negative gap as well',
      js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  if (newMonth >= oldMonth) return price < repair ? 0 : -1;
  return Math.floor((price - repair) / (oldMonth - newMonth)) + 1;
}
`,
    },
    {
      name: 'Divides although the gap grows',
      js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  if (price < repair) return 0;
  if (newMonth === oldMonth) return -1;
  return Math.floor((price - repair) / Math.abs(oldMonth - newMonth)) + 1;
}
`,
    },
    {
      name: 'Cuts to 32 bits',
      js: `
function monthsUntilCheaper(repair, oldMonth, price, newMonth) {
  const behind = (price - repair) | 0, saved = (oldMonth - newMonth) | 0;
  if (behind < 0) return 0;
  if (saved <= 0) return -1;
  return Math.floor(behind / saved) + 1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Rounding up instead of adding one', text: 'With a rest both give the same number. Without one, rounding up stops at the month in which both have cost equally much. Round down and add 1, then the tie is right as well.', wrong: 'Is content with a tie', shows: { repair: 1, oldMonth: 6, price: 9, newMonth: 2 } },
    { title: 'Checking the monthly costs first', text: 'A new one that costs more each month can still be cheaper on the first day. Then the answer is 0. So look at the first day before you look at the months.', wrong: 'Looks at the monthly costs first', shows: { repair: 9, oldMonth: 1, price: 4, newMonth: 3 } },
    { title: 'Dividing in every case', text: 'If nothing is saved, the division ends with an error or with infinity. If the gap grows, it gives a number that means nothing. Only divide when there is a gap and when it shrinks.', wrong: 'Divides although the gap grows', shows: { repair: 2, oldMonth: 1, price: 7, newMonth: 3 } },
  ],
  questions: [
    { q: 'Where does this little sum turn up in dynamic programming?', a: 'In the hull trick every earlier place is a line, and the lines are kept in the order in which they become the best. From which place on does the new line beat the last one? That is exactly this question, and the same slips with ties happen there.' },
    { q: 'What if the division has negative numbers?', a: 'Then languages differ. Python rounds down, C++, Java and JavaScript with `| 0` cut towards zero. Here the cases before the division keep both numbers from being negative, so that all agree.' },
    { q: 'What if there are three heatings to choose from?', a: 'Then each pair has its own month. Draw the costs as lines: the cheapest one at each month is the bottom edge of the picture, and it changes at most twice.' },
    { q: 'And if the costs go up every year?', a: 'Then the lines turn into curves, and one division is not enough. As long as the new one stays ahead once it is ahead, doubling and halving still works. Otherwise every month has to be looked at.' },
  ],
  related: ['best-of-a-few-lines-at-x', 'highest-line-at-a-place', 'cheapest-jumps-with-a-squared-price'],
}
