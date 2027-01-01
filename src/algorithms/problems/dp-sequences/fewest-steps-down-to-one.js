const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const presses = (n) => (n === 1 ? '1 press' : `${n} presses`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Where the keys lead from n, in the order of the keys: one less, half, a third.
const keysOf = (n) => [n - 1, ...(n % 2 ? [] : [n / 2]), ...(n % 3 ? [] : [n / 3])]

export default {
  rank: 19002,
  title: 'Fewest steps down to one',
  also: ['minimum steps to one', 'reduce a number to 1 by subtracting or dividing'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'breadth-first search'],
  topics: [],
  about: 'A calculator has only three keys: one less, half, and a third. Find the fewest presses until it shows 1.',

  task: [
    'A strange calculator shows the number `start` and has three keys. The first key makes the number one smaller. The second one halves it, and the third one divides it by three. The last two only work if the division leaves nothing over.',
    'Return the fewest presses after which the calculator shows 1. If it shows 1 at the beginning, the answer is 0.',
  ],
  call: {
    name: 'fewestPresses',
    takes: { start: { type: 'int', label: 'Number at the start', min: 1, max: 1000000, most: 30 } },
    gives: 'int',
  },
  examples: [
    { in: { start: 28 }, out: 4, why: '28, 27, 9, 3, 1. Halving first looks quicker, but 28, 14, 7, 6, 2, 1 takes five presses.' },
    { in: { start: 7 }, out: 3, why: '7, 6, 2, 1 or 7, 6, 3, 1. Nothing divides 7, so the first press has to be one less.' },
    { in: { start: 3 }, out: 1, why: 'A third of 3 is 1, so one press is enough.' },
  ],
  limits: [
    { is: 'The start is a number from 1 to 1,000,000', so: 'There is room for a table with an entry for each smaller number. Trying every row of keys takes far too long.' },
  ],
  hints: [
    'The largest division is not always best. What does one press of “one less” at 28 make possible?',
    'Suppose you know the fewest presses for every number smaller than 28. How do you get the answer for 28 with one look at each key?',
    'So begin at 1 and work your way up, one number after the other. Each answer is one more than the smallest of two or three older ones.',
  ],
  asks: {
    views: { shown: { type: 'row', label: 'what the calculator shows', index: false } },
    *steps({ start }) {
      const draw = (say, cells, tone = {}) => ({ say, shown: { cells: [...cells, ...range(cells.length, 6).map(() => '')], tone } })
      yield draw(`The calculator shows ${start}. Three keys: one less, half, a third.`, [28], { now: [0] })
      yield draw('A third of 28 leaves something over, so this key does nothing here. One less and half both work.', [28], { bad: [0] })
      yield draw('Half first: 28, 14, 7, 6, 2, 1. That takes five presses.', [28, 14, 7, 6, 2, 1], { pair: [0, 1, 2, 3, 4, 5] })
      yield draw('One less first: 28, 27, 9, 3, 1. Only four presses, and it cannot be done with three.', [28, 27, 9, 3, 1], { good: [0, 1, 2, 3, 4] })
      yield draw('Count the presses, not the numbers. Return 4.', [28, 27, 9, 3, 1], { good: [1, 2, 3, 4], kept: [0] })
    },
  },
  hidden: [
    { name: 'The goal at the start', in: { start: 1 }, breaks: 'Code that presses a key before it looks at the number. Here nothing has to be done.' },
    { name: 'A number nothing divides', in: { start: 5 }, breaks: 'Dividing although something is left over. 5 by 3 would be cut down to 1, but it takes 5, 4, 2, 1.', catches: ['Divides although something is left over'] },
    { name: 'One above a power of three', in: { start: 82 }, breaks: 'Halving 82 because it can be halved. One less leads to 81, and from there four thirds lead to 1.', catches: ['Divides whenever a key allows it'] },
    { name: 'Two small steps in between', in: { start: 46 }, breaks: 'Always dividing when it works. The best way is 46, 45, 15, 5, 4, 2, 1. Halving 46 leads to 23 and takes eight presses in all.', catches: ['Divides whenever a key allows it'] },
    { name: 'Half or a third', in: { start: 642 }, breaks: 'An `else` between the two divisions. 642 is the first number where that costs a press: a third is allowed, but half is better.', catches: ['Looks at only one of the two divisions'] },
    { name: 'One above a larger power of three', make: () => ({ start: 531442 }), want: () => 13, breaks: 'Halving at once. 531,442 is one more than 3 multiplied by itself twelve times, so one less and twelve thirds do it.', catches: ['Divides whenever a key allows it'] },
    { name: 'The one that takes longest', make: () => ({ start: 933119 }), breaks: 'Giving up after a fixed number of rounds, such as 20. This number needs 30, more than any smaller one.' },
    { name: 'Half or a third, far up', make: () => ({ start: 93192 }), want: () => 17, breaks: 'The same `else` on a large number. 93,192 needs 17 presses, and without the half at the right places it takes 19.', catches: ['Looks at only one of the two divisions'] },
    { name: 'The largest number', make: () => ({ start: 1000000 }), breaks: 'Recursion that first follows the key “one less” down to 1. It gets a million calls deep, and the stack does not hold that many.' },
  ],
  random: (r, n = r.int(1, 12)) => ({ start: n }),
  worst: (n) => ({ start: n }),

  approaches: [
    {
      id: 'table-from-one',
      name: 'Fill a table from 1 upwards',
      time: 'O(n)', space: 'O(n)',
      cost: 'One entry for each number up to the start, and at most three looks at older entries for each. For a million that is about 3 million steps.',
      idea: [
        'The first press leads to a smaller number. If the best answers of all smaller numbers stood in a table, one look per key would do: take the smallest of them and add one press.',
        'So fill the table from below. 1 needs no press. Then comes 2, then 3, and so on up to the start. All entries a number asks for lie below it and are ready.',
      ],
      right: 'Any way from `n` to 1 begins with one of the keys that work. After that press it has to go on from the smaller number in the best way, and that count stands in the table. Since every key that works is looked at, the smallest count plus one cannot be beaten.',
      use: 'When you need the answer for many numbers: the table holds them all.',
      views: { table: { type: 'grid', label: 'fewest presses for each number' } },
      *steps({ start }) {
        const fewest = [0, 0], lines = range(0, Math.ceil(start / 9))
        // Nine numbers in a row, so what can be divided by three always stands in the same three columns.
        const table = (upTo, tone = {}, arrows = []) => ({ rows: lines.map((l) => range(9 * l + 1, Math.min(start, 9 * l + 9) + 1).map((n) => (n <= upTo ? fewest[n] : ''))), top: range(1, Math.min(start, 9) + 1), left: lines.map((l) => (l ? `${9 * l} +` : '')), tone, arrows })
        const cell = (n) => [Math.floor((n - 1) / 9), (n - 1) % 9]
        yield { at: 'begin', say: 'The 1 needs no press. From here the table is filled upwards.', vars: { start }, table: table(1, { now: [cell(1)] }) }
        for (let n = 2; n <= start; n++) {
          const ways = [...new Set(keysOf(n))], best = Math.min(...ways.map((m) => fewest[m])), from = ways.find((m) => fewest[m] === best)
          fewest[n] = best + 1
          yield {
            at: ['less', ...(n % 2 ? [] : ['half']), ...(n % 3 ? [] : ['third']), 'write'],
            say: `From ${n} a key leads to ${spoken(ways)}. ${ways.length > 1 ? `The best entry there is ${best}, at ${from},` : `The entry there is ${best},`} so ${n} takes ${presses(best + 1)}.`,
            vars: { start, n }, table: table(n, { now: [cell(n)], pair: ways.filter((m) => m !== from).map(cell), good: [cell(from)] }, [[cell(n), cell(from)]]),
          }
        }
        const way = [start]
        while (way.at(-1) > 1) way.push(keysOf(way.at(-1)).find((m) => fewest[m] === fewest[way.at(-1)] - 1))
        yield { at: 'end', say: `${start} takes ${presses(fewest[start])}${start > 1 ? `, for example ${way.join(', ')}` : ''}.`, vars: { start }, table: table(start, { good: way.map(cell) }, way.slice(1).map((m, i) => [cell(way[i]), cell(m)])) }
        return fewest[start]
      },
      code: {
        python: `
def fewest_presses(start):
    fewest = [0] * (start + 1)                         #@ begin
    for n in range(2, start + 1):
        best = fewest[n - 1]                           #@ less
        if n % 2 == 0 and fewest[n // 2] < best:
            best = fewest[n // 2]                      #@ half
        if n % 3 == 0 and fewest[n // 3] < best:
            best = fewest[n // 3]                      #@ third
        fewest[n] = best + 1                           #@ write
    return fewest[start]                               #@ end
`,
        js: `
function fewestPresses(start) {
  const fewest = new Array(start + 1).fill(0);         //@ begin
  for (let n = 2; n <= start; n++) {
    let best = fewest[n - 1];                          //@ less
    if (n % 2 === 0) best = Math.min(best, fewest[n / 2]);  //@ half
    if (n % 3 === 0) best = Math.min(best, fewest[n / 3]);  //@ third
    fewest[n] = best + 1;                              //@ write
  }
  return fewest[start];                                //@ end
}
`,
        java: `
class Solution {
  static int fewestPresses(int start) {
    int[] fewest = new int[start + 1];                 //@ begin
    for (int n = 2; n <= start; n++) {
      int best = fewest[n - 1];                        //@ less
      if (n % 2 == 0) best = Math.min(best, fewest[n / 2]);  //@ half
      if (n % 3 == 0) best = Math.min(best, fewest[n / 3]);  //@ third
      fewest[n] = best + 1;                            //@ write
    }
    return fewest[start];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestPresses(int start) {
  vector<int> fewest(start + 1, 0);                    //@ begin
  for (int n = 2; n <= start; n++) {
    int best = fewest[n - 1];                          //@ less
    if (n % 2 == 0) best = min(best, fewest[n / 2]);   //@ half
    if (n % 3 == 0) best = min(best, fewest[n / 3]);   //@ third
    fewest[n] = best + 1;                              //@ write
  }
  return fewest[start];                                //@ end
}
`,
      },
    },
    {
      id: 'rings-from-the-start',
      name: 'Go outwards from the start in rings',
      time: 'O(log³ n)', space: 'O(log³ n)',
      cost: 'After a few divisions all numbers that were reached lie close together and meet again. Beginning at a million, the search sees only 792 numbers.',
      idea: [
        'The table works out every number below the start, but most of them are never shown on the way down. So begin at the other end, at the start itself.',
        'Collect all numbers that one press leads to. Then all that one more press leads to from there, and so on, ring by ring. Leave out numbers that were seen before.',
        'The first ring with the 1 in it gives the answer.',
      ],
      right: 'Ring 0 is the start, and ring `k + 1` holds what a press makes of ring `k`, as far as it is new. So a number lies in the ring of its fewest presses: if fewer were enough, an earlier ring would have it already. Leaving out known numbers loses nothing, because whatever they lead to was found at least as early.',
      use: 'For a single start. It still works for numbers far beyond a million, where no table fits into memory.',
      views: { rings: { type: 'tree', label: 'numbers reached, one ring below the other' } },
      *steps({ start }) {
        // First the whole run, to know the shape of the tree, then it is shown ring by ring.
        const cells = [start], kids = [[]], place = new Map([[start, 0]]), plan = []
        let level = [0]
        while (!place.has(1)) {
          const next = []
          for (const id of level) {
            const ways = [...new Set(keysOf(cells[id]))], fresh = ways.filter((m) => !place.has(m))
            for (const m of fresh) { const kid = cells.push(m) - 1; kids.push([]); kids[id].push(kid); place.set(m, kid); next.push(kid) }
            plan.push({ id, ways, fresh, ring: plan.length ? (plan.at(-1).last ? plan.at(-1).ring + 1 : plan.at(-1).ring) : 1, last: id === level.at(-1), until: cells.length })
          }
          level = next
        }
        const draw = (at, say, vars, until, tone) => ({ at, say, vars, rings: { cells: cells.map((n, i) => (i < until ? n : '')), kids, tone } })
        yield draw('begin', start === 1 ? 'The calculator shows 1 already. Ring 0 is enough.' : `Ring 0 is the start itself, ${start}.`, { rings: 0 }, 1, { now: [0] })
        for (const { id, ways, fresh, ring, until } of plan) {
          const known = ways.filter((m) => !fresh.includes(m)), from = cells[id]
          const good = fresh.includes(1) ? [place.get(1)] : []
          yield draw(['less', ...(from % 2 ? [] : ['half']), ...(from % 3 ? [] : ['third']), ...(fresh.length ? ['new'] : [])], `From ${from} a key leads to ${spoken(ways)}. ${known.length ? `${spoken(known)} ${known.length === 1 ? 'was' : 'were'} there before. ` : ''}${fresh.length ? `${spoken(fresh)} ${fresh.length === 1 ? 'goes' : 'go'} into ring ${ring}.` : 'So nothing is new.'}`, { rings: ring }, until, { now: [id], pair: fresh.filter((m) => m !== 1).map((m) => place.get(m)), good, kept: range(0, until).filter((i) => i !== id && !fresh.includes(cells[i])) })
        }
        const rings = plan.length ? plan.at(-1).ring : 0, way = []
        for (let at = place.get(1); at !== undefined; at = kids.findIndex((list) => list.includes(at))) { if (at < 0) break; way.unshift(at) }
        yield draw('end', `The 1 is in ring ${rings}, and in none before it. So it takes ${presses(rings)}${rings ? `: ${way.map((i) => cells[i]).join(', ')}` : ''}.`, { rings }, cells.length, { good: way, kept: range(0, cells.length).filter((i) => !way.includes(i)) })
        return rings
      },
      code: {
        python: `
def fewest_presses(start):
    seen, ring, rings = {start}, [start], 0            #@ begin
    while 1 not in seen:
        following = []
        for n in ring:
            options = [n - 1]                          #@ less
            if n % 2 == 0:
                options.append(n // 2)                 #@ half
            if n % 3 == 0:
                options.append(n // 3)                 #@ third
            for m in options:
                if m not in seen:
                    seen.add(m)                        #@ new
                    following.append(m)                #@ new
        ring = following
        rings += 1
    return rings                                       #@ end
`,
        js: `
function fewestPresses(start) {
  const seen = new Set([start]);                       //@ begin
  let ring = [start], rings = 0;                       //@ begin
  while (!seen.has(1)) {
    const next = [];
    for (const n of ring) {
      const options = [n - 1];                         //@ less
      if (n % 2 === 0) options.push(n / 2);            //@ half
      if (n % 3 === 0) options.push(n / 3);            //@ third
      for (const m of options) {
        if (seen.has(m)) continue;
        seen.add(m);                                   //@ new
        next.push(m);                                  //@ new
      }
    }
    ring = next;
    rings++;
  }
  return rings;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestPresses(int start) {
    Set<Integer> seen = new HashSet<>(List.of(start));  //@ begin
    List<Integer> ring = List.of(start);               //@ begin
    int rings = 0;                                     //@ begin
    while (!seen.contains(1)) {
      List<Integer> next = new ArrayList<>();
      for (int n : ring) {
        List<Integer> options = new ArrayList<>(List.of(n - 1));  //@ less
        if (n % 2 == 0) options.add(n / 2);            //@ half
        if (n % 3 == 0) options.add(n / 3);            //@ third
        for (int m : options) {
          if (seen.add(m)) next.add(m);                //@ new
        }
      }
      ring = next;
      rings++;
    }
    return rings;                                      //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

int fewestPresses(int start) {
  unordered_set<int> seen = {start};                   //@ begin
  vector<int> ring = {start};                          //@ begin
  int rings = 0;                                       //@ begin
  while (!seen.count(1)) {
    vector<int> next;
    for (int n : ring) {
      vector<int> options = {n - 1};                   //@ less
      if (n % 2 == 0) options.push_back(n / 2);        //@ half
      if (n % 3 == 0) options.push_back(n / 3);        //@ third
      for (int m : options) {
        if (seen.insert(m).second) next.push_back(m);  //@ new
      }
    }
    ring = next;
    rings++;
  }
  return rings;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Divides whenever a key allows it',
      js: `
function fewestPresses(start) {
  let n = start, count = 0;
  while (n > 1) {
    if (n % 3 === 0) n /= 3;
    else if (n % 2 === 0) n /= 2;
    else n--;
    count++;
  }
  return count;
}
`,
    },
    {
      name: 'Divides although something is left over',
      js: `
function fewestPresses(start) {
  const fewest = [0, 0, 1, 1];
  for (let n = 4; n <= start; n++) {
    fewest[n] = 1 + Math.min(fewest[n - 1], fewest[Math.floor(n / 2)], fewest[Math.floor(n / 3)]);
  }
  return fewest[start];
}
`,
    },
    {
      name: 'Looks at only one of the two divisions',
      why: 'Up to a million only about one start in 84 shows it, and none below 642. So small and random inputs do not find it.',
      js: `
function fewestPresses(start) {
  const fewest = [0, 0];
  for (let n = 2; n <= start; n++) {
    let best = fewest[n - 1];
    if (n % 3 === 0) best = Math.min(best, fewest[n / 3]);
    else if (n % 2 === 0) best = Math.min(best, fewest[n / 2]);
    fewest[n] = best + 1;
  }
  return fewest[start];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always dividing when it works', text: 'A division makes the number much smaller, so it seems best to take every one. But at 28, one less first opens the way to 27, and from there three thirds lead to 1.', wrong: 'Divides whenever a key allows it', shows: { start: 28 } },
    { title: 'Rounding when you divide', text: 'In Java, C++ and with `//` in Python, 5 divided by 3 is 1, and the rest disappears. The key does not work in that case. So ask for the remainder first.', wrong: 'Divides although something is left over', shows: { start: 7 } },
    { title: 'Writing else between half and a third', text: 'A multiple of 6 can be halved and divided by three. With `else if` one of the two is never looked at. All numbers up to 641 still come out right, so small tests do not show it.' },
    { title: 'Going down by recursion', text: 'A function that first asks for `n − 1` calls itself a million times before the first answer comes back. Most languages stop that with an overflow of the stack. Filling the table from below needs no recursion.' },
  ],
  questions: [
    { q: 'Why does the largest division not always win?', a: 'Because a press counts the same whether it takes away much or little. What matters is where you can go next. From 28 the half is 14, and from there it takes four more presses. The 27 is nearly twice as large, but pressing “a third” three times leads from there to 1.' },
    { q: 'How do I print the keys as well?', a: 'Walk down from the start. At each number go to one whose entry in the table is exactly one smaller. There is always one, because that is how the entry came about.' },
    { q: 'How many presses can it take at most?', a: 'Two presses always bring a number down to half or less: one less if it is odd, then half. So about twice the number of binary digits is enough. Up to a million, 933,119 takes longest with 30 presses.' },
    { q: 'Is the table or the search in rings better?', a: 'For one number the rings, because they only touch numbers that can really be shown. For many questions the table: it is filled once, and then every answer is a single look.' },
  ],
  related: ['ways-to-climb-the-stairs', 'cheapest-way-up-the-stairs', 'numbers-made-of-two-three-and-five', 'does-the-digit-square-sum-reach-one'],
}
