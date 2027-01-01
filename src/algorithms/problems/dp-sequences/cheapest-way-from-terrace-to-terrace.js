const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)

export default {
  rank: 19004,
  title: 'Cheapest way from terrace to terrace',
  also: ['frog jump with k distance', 'minimum cost to reach the last stone', 'min cost to jump to the end with at most k steps'],
  level: 'easy',
  parts: { 'dp-sequences': 'climbing-stairs' },
  tags: ['dynamic programming', 'recursion'],
  topics: [],
  about: 'Terraces on a slope, and a ladder between two of them costs the difference of their heights. Get to the last one for the least.',

  task: [
    'A vineyard has a row of terraces, and `heights` holds the height of each one, in the order in which they lie beside each other. The heights may go up and down.',
    'You stand on the first terrace and want to get to the last. From a terrace you can lay a ladder to one of the next `reach` terraces, never back. A ladder costs as many coins as the two heights differ, no matter whether it leads up or down.',
    'Return the smallest number of coins with which you get to the last terrace. There are always at least two.',
  ],
  call: {
    name: 'cheapestLadders',
    takes: {
      heights: { type: 'int[]', label: 'Height of each terrace', min: 0, max: 10000, least: 2, upTo: 100000, most: 8 },
      reach: { type: 'int', label: 'How far a ladder can reach', min: 1, max: 20, most: 20 },
    },
    gives: 'int',
  },
  examples: [
    { in: { heights: [19, 20, 16, 6, 10, 29, 28], reach: 3 }, out: 17, why: 'From 19 to 16, to 29, to 28: 3 + 13 + 1. Always taking the cheapest ladder leads over 20, 16 and 10, and that costs 1 + 4 + 6 + 18 = 29.' },
    { in: { heights: [5, 9, 6, 8], reach: 1 }, out: 9, why: 'Only the next terrace can be reached, so there is a single way: 4 + 3 + 2.' },
    { in: { heights: [40, 12, 25, 40], reach: 3 }, out: 0, why: 'One ladder leads to the last terrace straight away. It lies at the same height and costs nothing.' },
  ],
  limits: [
    { is: '2 to 100,000 terraces', so: 'The number of ways doubles with nearly every terrace. Each terrace may be worked out only once.' },
    { is: 'Heights from 0 to 10,000', so: 'The whole way costs less than a billion coins, so 32 bits are enough.' },
    { is: 'A ladder reaches 1 to 20 terraces', so: 'Looking at 20 earlier terraces for each one makes 2 million steps.' },
  ],
  hints: [
    'The cheapest ladder from here can lead to a terrace from which everything is expensive. So you can’t decide step by step. What would you have to know about the terraces ahead, or behind you?',
    'Look at the last ladder. From which terraces can it come? What does each of these ways cost in all?',
    'If you know the cheapest price for each of the `reach` terraces before this one, its own price is one short loop away. What is the price of the first terrace?',
  ],
  asks: {
    views: { terraces: { type: 'row', label: 'heights of the terraces', bars: true, index: false } },
    *steps({ heights }) {
      const draw = (say, tone = {}) => ({ say, terraces: { cells: heights, tone } })
      yield draw('Seven terraces side by side. You stand on the first one and want to get to the last.', { now: [0], good: [6] })
      yield draw('With a reach of 3 a ladder leads to one of the next three. They cost 1, 3 and 13 coins.', { now: [0], pair: [1, 2, 3] })
      yield draw('Always the cheapest ladder: 19, 20, 16, 10, 28. That costs 1 + 4 + 6 + 18 = 29.', { now: [0], pair: [1, 2, 4, 6] })
      yield draw('A ladder from 20 to 29 would cost only 9, but that terrace is four places away. Too far.', { now: [1], bad: [5] })
      yield draw('19, 16, 29, 28 costs 3 + 13 + 1 = 17. No way is cheaper. Return 17.', { good: [0, 2, 5, 6] })
    },
  },
  hidden: [
    { name: 'Two terraces', in: { heights: [5, 9], reach: 4 }, breaks: 'Laying a ladder past the last terrace. The reach is larger than the whole vineyard.' },
    { name: 'One step down', in: { heights: [9, 2], reach: 1 }, breaks: 'Counting only ladders that lead up. Going down 7 costs 7 as well.', catches: ['Pays only for going up'] },
    { name: 'All at one height', in: { heights: [6, 6, 6, 6, 6], reach: 2 }, breaks: 'Taking 0 coins for “not reached yet”. Here 0 is the real price of every terrace.' },
    { name: 'A cheap ladder the wrong way', in: { heights: [10, 8, 14], reach: 2 }, breaks: 'Always taking the cheapest ladder. Going down to 8 costs 2, and then all 6 up to 14 have to be paid.', catches: ['Always takes the cheapest ladder'] },
    { name: 'One to step over', in: { heights: [10, 0, 13, 20], reach: 2 }, breaks: 'Going from each terrace to the next. The low one can be left out: 10, 13, 20 costs 10 coins and not 30.', catches: ['Never uses a long ladder'] },
    { name: 'A reach of three', in: { heights: [0, 9, 9, 0], reach: 3 }, breaks: 'Looking back at two terraces only. The third one is at the same height and costs nothing.', catches: ['Looks back two terraces only'] },
    { name: 'A long ladder is a bad one', in: { heights: [0, 10, 20, 90, 30], reach: 3 }, breaks: 'Going as far as the reach allows. That leads up to 90 and down again.', catches: ['Always takes the longest ladder'] },
    { name: 'The reach ends one short', in: { heights: [0, 50, 50, 0, 50, 0], reach: 2 }, breaks: 'Looking back one terrace too far. With a reach of 3 the first 0 would lead to the next one for nothing.' },
    { name: 'Eighteen terraces', make: (r) => ({ heights: r.ints(18, 0, 50), reach: 4 }), breaks: 'Small mistakes at the beginning of the row, where fewer terraces lie behind than the reach.', catches: ['Always takes the cheapest ladder', 'Always takes the longest ladder', 'Never uses a long ladder', 'Looks back two terraces only'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Following each way to its end. Most terraces are asked for more often than there are atoms on earth.', catches: ['ask-on'] },
    { name: 'Largest size, up all the way', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => Math.floor((i * 10000) / (n - 1))), reach: 20 }), want: ({ heights }) => heights.at(-1) - heights[0], breaks: 'Calls inside calls. Every way costs the same here, and the depth alone ends a program that asks on from terrace to terrace.', catches: ['ask-on'] },
    { name: 'Largest price of all', size: 100000, make: (r, n) => ({ heights: range(0, n).map((i) => (i % 2 ? 10000 : 0)), reach: 1 }), want: ({ heights }) => (heights.length - 1) * 10000, breaks: 'A start value that is too small. The price reaches 999,990,000 coins, more than many take for “endless”. And calls inside calls go 100,000 deep.', catches: ['ask-on: js, python'] },
  ],
  random: (r, n = null) => (n ? { heights: r.ints(n, 0, 10000), reach: 20 } : { heights: r.ints(r.int(2, 8), 0, r.pick([9, 30])), reach: r.int(1, 4) }),
  worst: (n) => ({ heights: range(0, n).map((i) => (i * 7919) % 10000), reach: 20 }),

  approaches: [
    {
      id: 'ask-on',
      name: 'Ask each terrace for the rest of the way',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'If a ladder can reach every later terrace, the number of questions doubles with each one. 30 terraces already cause about half a billion.',
      idea: [
        'The cheapest way from a terrace to the last one begins with some ladder. Try each that is possible: its price, plus the cheapest way from the terrace it leads to. That is the same question again, a bit further on.',
        'The last terrace answers 0, because nothing is left to do there.',
      ],
      right: 'Each way from a terrace is a first ladder and a rest. For every first ladder the best rest is added, so for each of them the best possible price stands there, and the smallest of these is taken. No way is left out. The questions come to an end because every ladder leads forward.',
      use: 'For up to 20 terraces, and as the way to find the table: the questions show what is worth writing down.',
      views: { terraces: { type: 'grid', label: 'cheapest rest of the way from each terrace' } },
      *steps({ heights, reach }) {
        const last = heights.length - 1, rest = Array(last + 1).fill(''), asked = Array(last + 1).fill(0), pages = []
        const draw = (at, say, vars, tone, arrows = [], counts = asked, costs = rest) => ({ at, say, vars, terraces: { rows: [heights, [...costs], counts.map((c) => c || '')], top: range(1, last + 2), left: ['height', 'rest', 'asked'], tone, arrows } })
        const ask = (i) => {
          asked[i]++
          if (i === last) { if (rest[i] === '') { rest[i] = 0; pages.push({ i, rest: [...rest], asked: [...asked] }) } return 0 }
          let best = Infinity, pick = i
          for (let to = i + 1; to <= Math.min(last, i + reach); to++) { const price = Math.abs(heights[to] - heights[i]) + ask(to); if (price < best) { best = price; pick = to } }
          if (rest[i] === '') { rest[i] = best; pages.push({ i, pick, rest: [...rest], asked: [...asked] }) }
          return best
        }
        const answer = ask(0)
        yield draw('ask', `How much is it from terrace 1 to the end? It has to ask the next ${Math.min(reach, last)}, and they ask on, up to the last one.`, { reach }, { now: [[1, 0]] }, [], heights.map(() => 0), heights.map(() => ''))
        for (const { i, pick, rest: costs, asked: counts } of pages) {
          yield pick === undefined
            ? draw('there', `Terrace ${i + 1} is the goal. From here nothing is left to pay.`, {}, { good: [[1, i]] }, [], counts, costs)
            : draw('try', `From terrace ${i + 1} the best ladder leads to terrace ${pick + 1}: ${Math.abs(heights[pick] - heights[i])} + ${costs[pick]} = ${costs[i]}.`, { best: costs[i] }, { now: [[1, i]], good: [[1, pick]] }, [[[1, i], [1, pick]]], counts, costs)
        }
        const all = asked.reduce((s, c) => s + c, 0)
        yield draw('end', `The answer is ${answer}. But ${all} questions were asked for ${last + 1} terraces, ${asked[last]} of them to the last one. Each terrace gave the same answer every time.`, {}, { good: [[1, 0]], bad: asked.map((c, i) => (c > 1 ? [2, i] : null)).filter(Boolean) })
        return answer
      },
      code: {
        python: `
def cheapest_ladders(heights, reach):
    last = len(heights) - 1

    def rest(at):
        if at == last:
            return 0                                   #@ there
        best = float('inf')                            #@ ask
        for to in range(at + 1, min(last, at + reach) + 1):
            price = abs(heights[to] - heights[at]) + rest(to)  #@ try
            best = min(best, price)                    #@ try
        return best

    return rest(0)                                     #@ end
`,
        js: `
function cheapestLadders(heights, reach) {
  const last = heights.length - 1;

  function rest(at) {
    if (at === last) return 0;                         //@ there
    let best = Infinity;                               //@ ask
    for (let to = at + 1; to <= Math.min(last, at + reach); to++) {
      const price = Math.abs(heights[to] - heights[at]) + rest(to);  //@ try
      best = Math.min(best, price);                    //@ try
    }
    return best;
  }

  return rest(0);                                      //@ end
}
`,
        java: `
class Solution {
  static int cheapestLadders(int[] heights, int reach) {
    return rest(0, heights, reach);                    //@ end
  }

  static int rest(int at, int[] heights, int reach) {
    int last = heights.length - 1;
    if (at == last) return 0;                          //@ there
    int best = Integer.MAX_VALUE;                      //@ ask
    for (int to = at + 1; to <= Math.min(last, at + reach); to++) {
      int price = Math.abs(heights[to] - heights[at]) + rest(to, heights, reach);  //@ try
      best = Math.min(best, price);                    //@ try
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int rest(int at, const vector<int>& heights, int reach) {
  int last = heights.size() - 1;
  if (at == last) return 0;                            //@ there
  int best = INT_MAX;                                  //@ ask
  for (int to = at + 1; to <= min(last, at + reach); to++) {
    int price = abs(heights[to] - heights[at]) + rest(to, heights, reach);  //@ try
    best = min(best, price);                           //@ try
  }
  return best;
}

int cheapestLadders(vector<int> heights, int reach) {
  return rest(0, heights, reach);                      //@ end
}
`,
      },
    },
    {
      id: 'from-the-front',
      name: 'Write a price on every terrace',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'Here k is the reach. Each terrace looks back at k others, so 100,000 terraces with a reach of 20 take 2 million steps.',
      idea: [
        'Go through the terraces from the front and write on each what it costs at least to get there. The first one gets a 0.',
        'The last ladder to a terrace comes from one of the `reach` terraces before it, and these already have their price. So compare a few sums, old price plus ladder, and write down the smallest. The number on the last terrace is the answer.',
      ],
      right: 'The cheapest way to a terrace ends with a ladder from one of the terraces within reach. The way up to that one has to be a cheapest one as well, otherwise you could replace it and save coins. So old price plus ladder gives the best way over each of them, and the loop compares all. Every price is final when it is written, because later terraces never lead back.',
      use: 'Always here. It is the plan for many tables: what does the last step look like, and which answers do I need for it?',
      views: { terraces: { type: 'row', label: 'heights', bars: true, index: false }, prices: { type: 'row', label: 'cheapest price to get there', index: false } },
      *steps({ heights, reach }) {
        const n = heights.length, prices = [0], from = [-1]
        const draw = (at, say, vars, heightTone, priceTone) => ({ at, say, vars, terraces: { cells: heights, tone: heightTone }, prices: { cells: range(0, n).map((i) => prices[i] ?? ''), tone: priceTone } })
        yield draw('begin', `You start on the first terrace, so it costs nothing. A ladder can reach ${reach === 1 ? 'the next one only' : `the next ${reach}`}.`, { reach }, { now: [0] }, { now: [0] })
        for (let i = 1; i < n; i++) {
          const first = Math.max(0, i - reach)
          let least = Infinity, pick = first
          const sums = []
          for (let j = first; j < i; j++) { const price = prices[j] + Math.abs(heights[i] - heights[j]); sums.push(price); if (price < least) { least = price; pick = j } }
          prices.push(least); from.push(pick)
          const others = sums.filter((_, k) => k !== pick - first)
          yield draw(['look', 'write'], `To the terrace of height ${heights[i]}: best from the ${heights[pick]}, for ${prices[pick]} + ${Math.abs(heights[i] - heights[pick])} = ${least}.${others.length ? ` ${others.length === 1 ? 'The other way costs' : 'The others cost'} ${spoken(others)}.` : ' No other terrace is within reach.'}`, { least }, { now: [i], pair: range(first, i).filter((j) => j !== pick), good: [pick] }, { now: [i], pair: range(first, i).filter((j) => j !== pick), good: [pick] })
        }
        const way = []
        for (let i = n - 1; i >= 0; i = from[i]) way.unshift(i)
        yield draw('end', `The last terrace costs ${prices[n - 1]}. Read backwards, each price shows where its ladder came from: ${way.map((i) => heights[i]).join(', ')}.`, {}, { good: way }, { good: way })
        return prices[n - 1]
      },
      code: {
        python: `
def cheapest_ladders(heights, reach):
    prices = [0]                                       #@ begin
    for to in range(1, len(heights)):
        least = float('inf')
        for at in range(max(0, to - reach), to):
            price = prices[at] + abs(heights[to] - heights[at])  #@ look
            if price < least:
                least = price                          #@ look
        prices.append(least)                           #@ write
    return prices[-1]                                  #@ end
`,
        js: `
function cheapestLadders(heights, reach) {
  const prices = [0];                                  //@ begin
  for (let to = 1; to < heights.length; to++) {
    let least = Infinity;
    for (let at = Math.max(0, to - reach); at < to; at++) {
      const price = prices[at] + Math.abs(heights[to] - heights[at]);  //@ look
      if (price < least) least = price;                //@ look
    }
    prices.push(least);                                //@ write
  }
  return prices[heights.length - 1];                   //@ end
}
`,
        java: `
class Solution {
  static int cheapestLadders(int[] heights, int reach) {
    int[] prices = new int[heights.length];            //@ begin
    for (int to = 1; to < heights.length; to++) {
      int least = Integer.MAX_VALUE;
      for (int at = Math.max(0, to - reach); at < to; at++) {
        int price = prices[at] + Math.abs(heights[to] - heights[at]);  //@ look
        if (price < least) least = price;              //@ look
      }
      prices[to] = least;                              //@ write
    }
    return prices[heights.length - 1];                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <cstdlib>
#include <vector>
using namespace std;

int cheapestLadders(vector<int> heights, int reach) {
  int n = heights.size();
  vector<int> prices(n, 0);                            //@ begin
  for (int to = 1; to < n; to++) {
    int least = INT_MAX;
    for (int at = max(0, to - reach); at < to; at++) {
      int price = prices[at] + abs(heights[to] - heights[at]);  //@ look
      if (price < least) least = price;                //@ look
    }
    prices[to] = least;                                //@ write
  }
  return prices[n - 1];                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the cheapest ladder',
      js: `
function cheapestLadders(heights, reach) {
  const last = heights.length - 1;
  let at = 0, paid = 0;
  while (at < last) {
    let pick = at + 1;
    for (let to = at + 1; to <= Math.min(last, at + reach); to++) {
      if (Math.abs(heights[to] - heights[at]) < Math.abs(heights[pick] - heights[at])) pick = to;
    }
    paid += Math.abs(heights[pick] - heights[at]);
    at = pick;
  }
  return paid;
}
`,
    },
    {
      name: 'Always takes the longest ladder',
      js: `
function cheapestLadders(heights, reach) {
  const last = heights.length - 1;
  let at = 0, paid = 0;
  while (at < last) {
    const to = Math.min(last, at + reach);
    paid += Math.abs(heights[to] - heights[at]);
    at = to;
  }
  return paid;
}
`,
    },
    {
      name: 'Never uses a long ladder',
      js: `
function cheapestLadders(heights, reach) {
  let paid = 0;
  for (let i = 1; i < heights.length; i++) paid += Math.abs(heights[i] - heights[i - 1]);
  return paid;
}
`,
    },
    {
      name: 'Looks back two terraces only',
      js: `
function cheapestLadders(heights, reach) {
  const prices = [0];
  for (let to = 1; to < heights.length; to++) {
    let least = Infinity;
    for (let at = Math.max(0, to - Math.min(2, reach)); at < to; at++) {
      least = Math.min(least, prices[at] + Math.abs(heights[to] - heights[at]));
    }
    prices.push(least);
  }
  return prices[heights.length - 1];
}
`,
    },
    {
      name: 'Pays only for going up',
      js: `
function cheapestLadders(heights, reach) {
  const prices = [0];
  for (let to = 1; to < heights.length; to++) {
    let least = Infinity;
    for (let at = Math.max(0, to - reach); at < to; at++) {
      least = Math.min(least, prices[at] + Math.max(0, heights[to] - heights[at]));
    }
    prices.push(least);
  }
  return prices[heights.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the cheapest ladder at each terrace', text: 'It saves coins now and may lead to a terrace from which every ladder is long. What counts is the price of the whole way, and that shows only when the terraces ahead are known too.', wrong: 'Always takes the cheapest ladder', shows: { heights: [10, 8, 14], reach: 2 } },
    { title: 'Taking as few ladders as possible', text: 'The number of ladders costs nothing, only the differences of height do. A long ladder that lands on a high terrace has to be paid for twice, on the way up and on the way down.', wrong: 'Always takes the longest ladder', shows: { heights: [0, 10, 20, 90, 30], reach: 3 } },
    { title: 'Forgetting that down costs as well', text: 'The price is the difference without its sign. With the plain subtraction a ladder down would even bring coins back.', wrong: 'Pays only for going up', shows: { heights: [9, 2], reach: 1 } },
    { title: 'Building in a reach of two', text: 'Many stairs allow one or two steps, and the two lines for that are quickly typed. Here the reach is given, so a loop has to go through it.', wrong: 'Looks back two terraces only', shows: { heights: [0, 9, 9, 0], reach: 3 } },
  ],
  questions: [
    { q: 'How do I get the terraces of the cheapest way, not only its price?', a: 'Write down for each terrace which earlier one gave the smallest sum. Then start at the last terrace and follow these notes back to the first one.' },
    { q: 'Do I need the whole list of prices?', a: 'Only the last `reach` of them. A small ring of that size is enough, if memory counts. For 100,000 terraces the whole list is no problem.' },
    { q: 'Can’t I just keep the recursion and remember the answers?', a: 'Yes, that turns it into the same number of steps. But the questions nest as deep as there are terraces, and with 100,000 of them Python and JavaScript give up. Going from the front needs no nesting.' },
    { q: 'What if a ladder could also lead back?', a: 'Then a price is no longer final when you write it, since a later terrace could offer a cheaper way. The task turns into a shortest path in a graph, a case for Dijkstra’s algorithm.' },
  ],
  related: ['cheapest-way-up-the-stairs', 'ways-to-climb-the-stairs', 'cheapest-jumps-with-a-squared-price', 'fewest-jumps-to-the-end', 'cheapest-way-through-a-grid'],
}
