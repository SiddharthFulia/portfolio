const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const dishesOf = (n) => (n === 1 ? '1 dish' : `${n} dishes`)
const NAMES = ['pan', 'pot', 'bowl', 'knife', 'wok']
const widthOf = (dishes) => Math.max(5, Math.max(...dishes).toString(2).length)
const digits = (x, width) => [...x.toString(2).padStart(width, '0')].map(Number)
const placesOf = (x) => range(0, 31).filter((p) => Math.floor(x / 2 ** p) % 2).reverse()
// “the wok and the pot”, and only the number of them when the list would get long
const toolsOf = (x) => { const all = placesOf(x); return all.length > 3 ? `${all.length} tools` : listed(all.map((p) => (NAMES[p] ? `the ${NAMES[p]}` : `the tool ${2 ** p}`))) }
const many = (x) => placesOf(x).length > 1

// One line for each dish, the last one for all tools that are dirty. ones(r) are the places of the ones in line r
function kitchen(dishes) {
  const width = widthOf(dishes), n = dishes.length
  const top = ['sum', ...range(0, width).map((c) => (width > 5 ? `${2 ** (width - 1 - c)}` : NAMES[width - 1 - c]))]
  const line = (r) => range(0, width + 1).map((c) => [r, c])
  const cellsOf = (r, x) => digits(x, width).flatMap((d, c) => (d ? [[r, c + 1]] : []))
  return {
    line, cellsOf, ones: (r) => cellsOf(r, dishes[r]),
    draw: (used, tone) => ({ rows: [...dishes, used].map((x) => (x === null ? Array(width + 1).fill('') : [x, ...digits(x, width)])), top, left: [...range(0, n).map((i) => `dish ${i}`), 'used'], tone }),
  }
}

export default {
  rank: 804,
  title: 'Longest stretch without shared bits',
  also: ['longest nice subarray', 'longest subarray with pairwise and equal to zero', 'numbers without common bits in a row'],
  level: 'medium',
  sections: ['sliding-window'],
  tags: ['bit tricks', 'bitmask', 'sliding window'],
  topics: ['arrays'],
  about: 'How many neighbours in a list get along without two of them having a 1 at the same place in base two?',

  task: [
    'A cook makes the dishes of a long menu one after the other. Every dish takes some tools, and a tool that was used is dirty. The pan is worth 1, the pot 2, the bowl 4, the knife 8, the wok 16, and each further tool twice as much as the one before. `dishes` holds one number for each dish: its tools added up. Pot and knife make 10, and a dish that takes no tool is a 0.',
    'How many dishes in a row can be made without washing up in between? The run may begin with any dish, and then all tools are clean. Return the length of the longest run. In base two every tool has a place of its own. So no two numbers of the run may have a 1 at the same place.',
  ],
  call: {
    name: 'dishesInARow',
    takes: { dishes: { type: 'int[]', label: 'Dishes', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 7 } },
    gives: 'int',
  },
  examples: [
    { in: { dishes: [5, 26, 22, 1, 4, 16, 10] }, out: 4, why: 'The last four dishes take pan, bowl, wok, and then knife and pot. No tool comes twice. The dish before them, 22, takes the bowl as well.' },
    { in: { dishes: [6, 0, 0, 6] }, out: 3, why: 'A dish without tools never gets in the way. But the first and the last dish both take pot and bowl, so they cannot be in one run.' },
    { in: { dishes: [3, 3, 3] }, out: 1, why: 'All three take pan and pot. So there is washing up after every dish.' },
  ],
  limits: [
    { is: '1 to 100,000 dishes', so: 'There are 5 billion runs. Looking at each of them takes too long.' },
    { is: 'Numbers from 0 to 1,000,000,000', so: 'That is 30 tools at most. Each dish that takes tools needs one that no other dish of the run takes. So a run holds at most 30 of them.' },
  ],
  hints: [
    'You go through the menu and the run is fine so far. What do you have to know about its dishes to say whether the next one fits?',
    'One number is enough for that: all tools that are dirty by now. With which operation does a dish add its tools to it?',
    'If the next dish does not fit, dishes at the beginning of the run have to leave. Which tools are clean again when one of them goes? Remember that no other dish of the run has used them.',
  ],
  asks: {
    views: { bits: { type: 'grid', label: 'the tools of each dish' } },
    *steps({ dishes }) {
      const { ones, draw } = kitchen(dishes), at = (rows) => rows.flatMap(ones)
      const show = (say, tone) => { const all = draw(null, tone); return { say, bits: { ...all, rows: all.rows.slice(0, -1), left: all.left.slice(0, -1) } } }
      yield show('A menu with seven dishes. A 1 means that the dish takes this tool. Dish 0 takes the bowl and the pan, 4 + 1 = 5.', { now: ones(0) })
      yield show('The dishes 3, 4 and 5 take pan, bowl and wok. Every tool is used once, so there is no washing up in between.', { pair: at([3, 4, 5]) })
      yield show('With dish 2 in front it does not work. The dishes 2 and 4 both take the bowl, and it is dirty the second time.', { pair: at([2, 3, 4, 5]).filter(([, c]) => c !== 3), bad: [[2, 3], [4, 3]] })
      yield show('With dish 6 behind them it works: knife and pot are still clean. A run of 5 dishes does not exist. Return 4.', { good: at([3, 4, 5, 6]) })
    },
  },
  hidden: [
    { name: 'One dish', in: { dishes: [9] }, breaks: 'Code that measures a run only when a dish does not fit.', catches: ['Measures a run only when a dish does not fit'] },
    { name: 'One dish without tools', in: { dishes: [0] }, breaks: 'Code that measures a run only when a dish does not fit.', catches: ['Measures a run only when a dish does not fit'] },
    { name: 'The whole menu in one run', in: { dishes: [8, 1, 4, 2] }, breaks: 'Code that measures a run only when a dish does not fit.', catches: ['Measures a run only when a dish does not fit'] },
    { name: 'First and last dish share a tool', in: { dishes: [1, 2, 4, 8, 1] }, breaks: 'Code that compares each dish only with the one before it.', catches: ['Compares each dish only with the one before it'] },
    { name: 'No dish takes a tool', in: { dishes: [0, 0, 0, 0, 0] }, breaks: 'Code that measures a run only when a dish does not fit.', catches: ['Measures a run only when a dish does not fit'] },
    { name: 'One tool again and again', in: { dishes: [4, 1, 4, 2, 4, 8, 4] }, breaks: 'Code that begins again with the dish that does not fit.', catches: ['Compares each dish only with the one before it', 'Begins again with the dish that does not fit', 'Lets only one dish go when a new one does not fit'] },
    { name: 'One dish that shares with all before it', in: { dishes: [1, 2, 4, 7, 8, 16] }, breaks: 'Code that lets only one dish go when a new one does not fit.', catches: ['Lets only one dish go when a new one does not fit'] },
    { name: 'The longest run comes first', in: { dishes: [16, 8, 3, 4, 31, 1] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The largest numbers', in: { dishes: [1000000000, 73741823, 536870912, 463129088] }, breaks: 'Code that begins again with the dish that does not fit, or that compares each dish only with the one before it.', catches: ['Compares each dish only with the one before it', 'Begins again with the dish that does not fit', 'Measures a run only when a dish does not fit'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Code that lets only one dish go when a new one does not fit, or that begins again with the dish that does not fit.', catches: ['Compares each dish only with the one before it', 'Begins again with the dish that does not fit', 'Lets only one dish go when a new one does not fit'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Begin a run at every dish” runs out of time here.', catches: ['every-start', 'Measures a run only when a dish does not fit'] },
  ],
  random: (r, n) => {
    const tools = n ? 30 : 5, dish = () => { let x = 0; for (let k = r.int(0, 2); k > 0; k--) x |= 1 << r.int(0, tools - 1); return Math.min(x, 1000000000) }
    return { dishes: r.list(n ?? r.int(1, 7), dish) }
  },
  // No dish takes a tool, so every run goes on to the end of the menu
  worst: (n) => ({ dishes: Array(n).fill(0) }),

  approaches: [
    {
      id: 'every-start',
      name: 'Begin a run at every dish',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A run ends at the first dish that does not fit. But dishes without tools always fit. If there are only such dishes, each run goes on to the end of the menu, and 100,000 of them mean 5 billion steps.',
      idea: [
        'Begin with dish 0 and clean tools, and go on as long as every tool you need is clean. Then begin again with dish 1, and so on. `start` is the first dish of the run, `end` the one that is tried just now, and `best` the length of the longest run so far.',
        'One number is enough to know what is dirty: `used`. A new dish fits if `used & dish` is 0, because `&` keeps a 1 only where both numbers have one. If it fits, its tools get dirty too. That is OR, written `|`: `used | dish` has a 1 wherever at least one of the two has one.',
      ],
      right: 'If a dish does not fit, every longer run from the same start holds this dish as well, and with it the tool that is needed twice. So the run ends there, and nothing is missed. Every dish has its turn as the first one, so the longest run is among them.',
      use: 'For short menus, and to check the faster way. It is quick on a long menu too if all dishes take tools, because then a run ends after 30 dishes at the latest.',
      views: { bits: { type: 'grid', label: 'dishes and tools, below: what is dirty' } },
      *steps({ dishes }) {
        const { ones, cellsOf, line, draw } = kitchen(dishes), n = dishes.length
        let best = 0, from = 0
        yield { at: 'begin', say: 'Look for the longest run in which no tool is needed twice. Each dish has its turn as the first one.', vars: { best }, bits: draw(0, {}) }
        for (let start = 0; start < n; start++) {
          let used = 0, end = start
          while (end < n && !(used & dishes[end])) used |= dishes[end++]
          const length = end - start, better = length > best, shared = end < n ? used & dishes[end] : 0
          if (better) { best = length; from = start }
          const run = range(start, end), clash = shared ? [...run.filter((r) => dishes[r] & shared).flatMap((r) => cellsOf(r, dishes[r] & shared)), ...cellsOf(end, shared)] : []
          const lost = new Set(clash.map(String)), most = better ? 'the most so far' : `the best stays ${best}`
          yield {
            at: [...(end < n ? ['stop'] : []), 'fits', ...(better ? ['best'] : [])],
            say: end < n
              ? `Begin with dish ${start}. Dish ${end} no longer fits: ${toolsOf(shared)} ${many(shared) ? 'are' : 'is'} dirty by then. That makes ${dishesOf(length)}, ${most}.`
              : `Begin with dish ${start}. ${length > 1 ? 'All dishes up to the end of the menu fit' : 'It is the last one of the menu'}. That makes ${dishesOf(length)}, ${most}.`,
            vars: { start, end: end < n ? end : n - 1, best },
            bits: draw(used, { gone: range(0, start).flatMap(line), [better ? 'good' : 'pair']: [...run.flatMap(ones), ...cellsOf(n, used)].filter((x) => !lost.has(String(x))), bad: clash }),
          }
        }
        yield { at: 'done', say: `Every dish was the first one once. The longest run has ${dishesOf(best)}${best > 1 ? `, from dish ${from} to dish ${from + best - 1}` : ''}.`, vars: { best }, bits: draw(range(from, from + best).reduce((a, i) => a | dishes[i], 0), { good: range(from, from + best).flatMap(ones) }) }
        return best
      },
      code: {
        python: `
def dishes_in_a_row(dishes):
    best = 0                                  #@ begin
    for start in range(len(dishes)):
        used = 0
        for end in range(start, len(dishes)):
            if used & dishes[end]:
                break                         #@ stop
            used |= dishes[end]               #@ fits
            best = max(best, end - start + 1)   #@ best
    return best                               #@ done
`,
        js: `
function dishesInARow(dishes) {
  let best = 0;                               //@ begin
  for (let start = 0; start < dishes.length; start++) {
    let used = 0;
    for (let end = start; end < dishes.length; end++) {
      if (used & dishes[end]) break;          //@ stop
      used |= dishes[end];                    //@ fits
      if (end - start + 1 > best) best = end - start + 1;   //@ best
    }
  }
  return best;                                //@ done
}
`,
        java: `
class Solution {
  static int dishesInARow(int[] dishes) {
    int best = 0;                             //@ begin
    for (int start = 0; start < dishes.length; start++) {
      int used = 0;
      for (int end = start; end < dishes.length; end++) {
        if ((used & dishes[end]) != 0) break;   //@ stop
        used |= dishes[end];                  //@ fits
        best = Math.max(best, end - start + 1);   //@ best
      }
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int dishesInARow(const vector<int>& dishes) {
  int n = dishes.size(), best = 0;            //@ begin
  for (int start = 0; start < n; start++) {
    int used = 0;
    for (int end = start; end < n; end++) {
      if (used & dishes[end]) break;          //@ stop
      used |= dishes[end];                    //@ fits
      best = max(best, end - start + 1);      //@ best
    }
  }
  return best;                                //@ done
}
`,
      },
    },
    {
      id: 'window',
      name: 'Keep one run and let the first dishes go',
      time: 'O(n)', space: 'O(1)',
      cost: 'Each dish joins the run once and leaves it at most once, with one step on a single number each time. For 100,000 dishes that is at most 200,000 steps.',
      idea: [
        'When a dish does not fit, there is no need to begin again. Keep the run and let dishes at its beginning go, one by one, until the tools for the new dish are clean. Then it joins. The run goes from `start` to `end`, and `best` is the greatest length so far.',
        '`used` holds the dirty tools of all dishes in the run. How do you get the tools of the leaving dish out of it again? A 1 made by OR does not say how many dishes it comes from. But **in this run no tool is used twice**. So each 1 in `used` comes from exactly one dish, and the ones of the leaving dish may be erased.',
        'XOR, written `^`, does just that. `used ^ dish` turns over every place at which `dish` has a 1. As long as the dish is in the run, `used` has a 1 there as well. So these places become 0, and all others stay as they are.',
      ],
      right: 'A dish leaves only when it, or one behind it in the run, shares a tool with the new dish. From this start no run can reach the new dish, so the start is finished for good. When the new dish has joined, the run is the longest one that ends there. The longest over all ends is the answer.',
      use: 'The one to write. The same walk works if every part of a good run is good too, and what came in at the end can be taken out exactly at the beginning, as with sums of numbers that are not negative.',
      views: { bits: { type: 'grid', label: 'dishes and tools, below: what is dirty' } },
      *steps({ dishes }) {
        const { ones, cellsOf, line, draw } = kitchen(dishes), n = dishes.length
        let used = 0, start = 0, best = 0, from = 0, told = false
        yield { at: 'begin', say: 'The run is empty and all tools are clean. One dish after the other wants to join.', vars: { start, used, best }, bits: draw(0, {}) }
        for (let end = 0; end < n; end++) {
          const dish = dishes[end], first = start
          while (used & dish) {
            const old = used, shared = used & dish, out = dishes[start], dirty = `${toolsOf(shared)} ${many(shared) ? 'are' : 'is'}`
            used ^= out
            const why = !out ? `Dish ${start} leaves, but it took no tool.` : told ? `Dish ${start} leaves with its tools: ${old} ^ ${out} is ${used}.` : `Dish ${start} leaves. No other dish of the run took its tools, so they are clean: ${old} ^ ${out} is ${used}.`
            if (out) told = true
            yield {
              at: ['check', 'out'], say: `${start === first ? `Dish ${end} does not fit: ${dirty} dirty.` : `${dirty[0].toUpperCase()}${dirty.slice(1)} still dirty.`} ${why}`, vars: { start: start + 1, end, used, best },
              bits: draw(used, { gone: range(0, start).flatMap(line), bad: [...ones(start), ...cellsOf(n, out)], pair: [...range(start + 1, end).flatMap(ones), ...cellsOf(n, used)], now: ones(end) }),
            }
            start++
          }
          used |= dish
          const length = end - start + 1, better = length > best
          if (better) { best = length; from = start }
          yield {
            at: 'join', say: `Dish ${end} ${dish ? `takes ${toolsOf(dish)}. ${many(dish) ? 'All of that is' : 'That is'} clean, so it joins` : 'takes no tool, so it always fits and joins'}. The run has ${dishesOf(length)}, ${better ? 'the most so far' : `the best stays ${best}`}.${dish ? ` The dirty tools add up to ${used}.` : ''}`, vars: { start, end, used, best },
            bits: draw(used, { gone: range(0, start).flatMap(line), [better ? 'good' : 'pair']: [...range(start, end).flatMap(ones), ...cellsOf(n, used ^ dish)], now: [...ones(end), ...cellsOf(n, dish)] }),
          }
        }
        const run = range(from, from + best)
        yield { at: 'done', say: `The menu is through. The longest run has ${dishesOf(best)}. ${dishes.includes(0) ? '' : `Each dish needs a tool of its own, so with ${widthOf(dishes)} tools no run can have more than ${dishesOf(widthOf(dishes))}.`}`.trim(), vars: { best }, bits: draw(run.reduce((a, i) => a | dishes[i], 0), { good: run.flatMap(ones) }) }
        return best
      },
      code: {
        python: `
def dishes_in_a_row(dishes):
    used = start = best = 0                   #@ begin
    for end in range(len(dishes)):
        while used & dishes[end]:             #@ check
            used ^= dishes[start]             #@ out
            start += 1
        used |= dishes[end]                   #@ join
        best = max(best, end - start + 1)     #@ join
    return best                               #@ done
`,
        js: `
function dishesInARow(dishes) {
  let used = 0, start = 0, best = 0;          //@ begin
  for (let end = 0; end < dishes.length; end++) {
    while (used & dishes[end]) {              //@ check
      used ^= dishes[start];                  //@ out
      start++;
    }
    used |= dishes[end];                      //@ join
    best = Math.max(best, end - start + 1);   //@ join
  }
  return best;                                //@ done
}
`,
        java: `
class Solution {
  static int dishesInARow(int[] dishes) {
    int used = 0, start = 0, best = 0;        //@ begin
    for (int end = 0; end < dishes.length; end++) {
      while ((used & dishes[end]) != 0) {     //@ check
        used ^= dishes[start];                //@ out
        start++;
      }
      used |= dishes[end];                    //@ join
      best = Math.max(best, end - start + 1);   //@ join
    }
    return best;                              //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int dishesInARow(const vector<int>& dishes) {
  int n = dishes.size();
  int used = 0, start = 0, best = 0;          //@ begin
  for (int end = 0; end < n; end++) {
    while (used & dishes[end]) {              //@ check
      used ^= dishes[start];                  //@ out
      start++;
    }
    used |= dishes[end];                      //@ join
    best = max(best, end - start + 1);        //@ join
  }
  return best;                                //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares each dish only with the one before it',
      js: `
function dishesInARow(dishes) {
  let best = 1, length = 1;
  for (let i = 1; i < dishes.length; i++) {
    length = dishes[i] & dishes[i - 1] ? 1 : length + 1;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Begins again with the dish that does not fit',
      js: `
function dishesInARow(dishes) {
  let used = 0, length = 0, best = 0;
  for (const dish of dishes) {
    if (used & dish) {
      used = 0;
      length = 0;
    }
    used |= dish;
    length++;
    best = Math.max(best, length);
  }
  return best;
}
`,
    },
    {
      name: 'Lets only one dish go when a new one does not fit',
      js: `
function dishesInARow(dishes) {
  let used = 0, start = 0, best = 0;
  for (let end = 0; end < dishes.length; end++) {
    if (used & dishes[end]) used ^= dishes[start++];
    used |= dishes[end];
    best = Math.max(best, end - start + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Measures a run only when a dish does not fit',
      js: `
function dishesInARow(dishes) {
  let used = 0, start = 0, best = 0;
  for (let end = 0; end < dishes.length; end++) {
    if (used & dishes[end]) best = Math.max(best, end - start);
    while (used & dishes[end]) used ^= dishes[start++];
    used |= dishes[end];
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only at the dish before', text: 'In 4, 1, 4 the bowl of dish 0 is still dirty when dish 2 wants it, although dish 1 did not take it. The new dish has to fit with all dishes of the run. `used` holds the tools of all of them, so one look is enough.', wrong: 'Compares each dish only with the one before it', shows: { dishes: [4, 1, 4] } },
    { title: 'Throwing the whole run away', text: 'If a dish does not fit, it is often the first dish alone that stands in its way. In 1, 2, 5 only the pan of dish 0 is in the way. The pot of dish 1 may stay, and together with it the 5 makes a run of 2. Then the 8 joins, and that makes 3. If you throw all away, you find only 2.', wrong: 'Begins again with the dish that does not fit', shows: { dishes: [1, 2, 5, 8] } },
    { title: 'Asking once instead of again and again', text: 'The first dish that leaves need not be the one that is in the way. So ask again after every dish that has left. That is why there is a `while` and not an `if`.', wrong: 'Lets only one dish go when a new one does not fit', shows: { dishes: [1, 2, 2, 4] } },
    { title: 'Forgetting the run at the end of the menu', text: 'The last run does not end because a dish does not fit, but because the menu is over. So compare with `best` after every dish that has joined.', wrong: 'Measures a run only when a dish does not fit', shows: { dishes: [1, 2, 4] } },
  ],
  questions: [
    { q: 'Would + and − do as well as | and ^?', a: 'Here they would. Where no two dishes share a tool, no place ever gets a second 1, so nothing is carried over: 5 + 26 is 31, and 5 | 26 is 31 too. As soon as a tool may come twice, + gives something else.' },
    { q: 'Why does it have to be a run, and not any dishes of the menu?', a: 'Because the menu has a fixed order. If you may choose freely, it is a different and much harder problem: then you look for the largest group of numbers that pairwise share no 1, and with many tools no way is known that is quick for every list.' },
    { q: 'What if a tool may be used twice before it is washed?', a: 'Then a 1 in `used` no longer tells how often the tool was used, and XOR would erase too much. Keep a counter for each tool: plus 1 when a dish joins, minus 1 when it leaves.' },
    { q: 'How long can the answer be if every dish takes a tool?', a: 'As long as there are different tools, so 30 here. Each dish of the run needs at least one tool that no other dish of the run takes. That is also why the simple way with every start is quick on such menus.' },
  ],
  related: ['two-words-without-common-letters', 'longest-stretch-without-repeats', 'different-ors-of-all-stretches'],
}
