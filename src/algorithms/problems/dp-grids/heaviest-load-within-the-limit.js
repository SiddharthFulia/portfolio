const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const tonnes = (n) => (n === 1 ? '1 tonne' : `${n} tonnes`)
// Every row of decisions as a tree. A node is the load on board, its children are the load without and with the next truck.
const decisions = (trucks, limit) => {
  const load = [], next = [], kids = []
  const add = (i, t) => {
    const id = load.push(t) - 1
    next[id] = i
    kids[id] = []
    if (i < trucks.length) {
      kids[id].push(add(i + 1, t))
      if (t + trucks[i] <= limit) kids[id].push(add(i + 1, t + trucks[i]))
    }
    return id
  }
  add(0, 0)
  kids[0].push(null) // three places: the leaves share the width, and an only child stands straight below
  return { load, next, kids }
}

export default {
  rank: 141,
  title: 'Heaviest load within the limit',
  also: ['maximum subset sum below a limit', 'fill a container as far as possible'],
  level: 'easy',
  tags: ['dynamic programming', 'recursion', 'bit tricks'],
  topics: ['dp-knapsack'],
  about: 'A few trucks wait for a small ferry that may carry only so much. Which load comes closest to the limit without passing it?',

  task: [
    'A small ferry may carry at most `limit` tonnes. On the quay a few trucks are waiting, and `trucks` says how many tonnes each of them weighs.',
    'Return how heavy the load can be at most in one crossing. Any trucks may drive on, in any order, but each of them only once. If none is light enough, return 0.',
  ],
  call: {
    name: 'heaviestLoad',
    takes: {
      trucks: { type: 'int[]', label: 'Trucks in tonnes', min: 1, max: 10000, least: 1, upTo: 100, most: 4 },
      limit: { type: 'int', label: 'Limit of the ferry', min: 0, max: 10000, most: 9 },
    },
    gives: 'int',
  },
  examples: [
    { in: { trucks: [7, 3, 5, 7], limit: 9 }, out: 8, why: '3 + 5 = 8. No selection weighs exactly 9, and with a 7 on board nothing else fits.' },
    { in: { trucks: [6, 5], limit: 9 }, out: 6, why: 'Together they weigh 11, and that is too much. So the heavier one crosses alone.' },
    { in: { trucks: [12, 10], limit: 9 }, out: 0, why: 'Both are too heavy, and the ferry crosses empty.' },
  ],
  limits: [
    { is: '1 to 100 trucks', so: 'Each further truck doubles the number of selections. With 40 trucks there are more than a million million.' },
    { is: 'A limit from 0 to 10,000 tonnes', so: 'However many selections there are, only 10,001 different loads fit on the ferry. That is the number to work with.' },
  ],
  hints: [
    'Write down all loads you get with two trucks. Now a third one comes. Which loads are new, and what are they made of?',
    'If two selections weigh the same, does it matter for the trucks still to come which of the two you have?',
    'So keep the loads that are possible, each of them once. A truck adds its weight to every load that was there before it.',
  ],
  asks: {
    views: { trucks: { type: 'row', label: 'trucks in tonnes', index: false } },
    *steps({ trucks }) {
      const draw = (say, tone = {}) => ({ say, trucks: { cells: trucks, tone } })
      yield draw('Four trucks wait. The ferry may carry 9 tonnes.')
      yield draw('7 + 3 is 10. That is only 1 tonne too much, but too much is not allowed.', { bad: [0, 1] })
      yield draw('A 7 alone is allowed. After that nothing else fits.', { pair: [0] })
      yield draw('3 + 5 = 8 is heavier. The trucks need not stand next to each other, and the ferry need not be full.', { good: [1, 2] })
      yield draw('Three times the 3 would be 9, but this truck is there only once. So return 8.', { good: [1, 2] })
    },
  },
  hidden: [
    { name: 'Nothing may drive on', in: { trucks: [4, 2], limit: 0 }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'One truck that just fits', in: { trucks: [6], limit: 6 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'One truck, one tonne too heavy', in: { trucks: [7], limit: 6 }, breaks: 'Code that takes the load closest to the limit, even if it is above.', catches: ['Takes the load closest to the limit, even if it is above'] },
    { name: 'All of them fit', in: { trucks: [1, 2, 3], limit: 9 }, breaks: 'Code that adds to the set while going through it, so a truck drives twice.', catches: ['Adds to the set while going through it, so a truck drives twice'] },
    { name: 'Two equal trucks', in: { trucks: [4, 6, 4], limit: 9 }, breaks: 'Code that lets the heaviest truck on first, then whatever still fits.', catches: ['Lets the heaviest truck on first, then whatever still fits', 'Takes the load closest to the limit, even if it is above'] },
    { name: 'The light ones are in the way', in: { trucks: [2, 3, 8], limit: 8 }, breaks: 'Code that lets the lightest trucks on first, as many as possible.', catches: ['Lets the lightest trucks on first, as many as possible'] },
    { name: 'One that would have to drive twice', in: { trucks: [2, 9], limit: 5 }, breaks: 'Code that adds to the set while going through it, so a truck drives twice.', catches: ['Adds to the set while going through it, so a truck drives twice'] },
    { name: 'One tonne over', in: { trucks: [5, 5], limit: 9 }, breaks: 'Code that takes the load closest to the limit, even if it is above.', catches: ['Takes the load closest to the limit, even if it is above'] },
    { name: 'The heaviest is not part of it', in: { trucks: [8, 6, 3, 2], limit: 9 }, breaks: 'Code that lets the heaviest truck on first, then whatever still fits.', catches: ['Lets the heaviest truck on first, then whatever still fits', 'Lets the lightest trucks on first, as many as possible'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Ways that are right but too slow. “Decide for each truck: stay or drive on” runs out of time here.', catches: ['stay-or-drive-on', 'Lets the lightest trucks on first, as many as possible'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Decide for each truck: stay or drive on” runs out of time here.', catches: ['stay-or-drive-on', 'Lets the lightest trucks on first, as many as possible'] },
  ],
  random: (r, n) => {
    if (!n) return { trucks: upTo(r.int(1, 4)).map(() => r.int(1, 10)), limit: r.int(1, 9) }
    const step = r.pick([1, 3, 7])
    return { trucks: upTo(n).map(() => step * r.int(1, 100)), limit: n * 100 }
  },
  worst: (n) => ({ trucks: upTo(n).map((i) => 3 * (20 + ((i * 11) % 37))), limit: n * 100 }),

  approaches: [
    {
      id: 'stay-or-drive-on',
      name: 'Decide for each truck: stay or drive on',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'With each of the n trucks the number of ways can double. The space is only the row of open calls, one for each truck.',
      idea: [
        'Take the trucks one after the other. Each of them stays on the quay, or it drives on, if the ferry can still carry it. Both are tried, and for each the next truck is asked about.',
        'When all trucks are decided, the load on board is one possible result. The largest of all these results is the answer.',
      ],
      right: 'Whatever trucks you choose, there is exactly one way through the decisions that leads to them. The only branches that are cut off are the ones already above the limit, and no further truck makes a load lighter. So the best load is among the results.',
      use: 'For up to about 20 trucks. If the weights have decimals, count in a smaller unit first, so that they are whole: as decimals, 0.1 + 0.2 comes out a little above 0.3.',
      views: { tree: { type: 'tree', label: 'tonnes on board, truck by truck' } },
      *steps({ trucks, limit }) {
        const { load, next, kids } = decisions(trucks, limit), cells = load.map(() => ''), way = [], done = [], n = trucks.length
        let calls = 0, best = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { calls, 'most so far': best }, tree: { cells, kids, tone: { kept: done, pair: way, ...tone } } })
        function* go(id) {
          const t = load[id], i = next[id]
          cells[id] = t
          calls++
          if (i === n) {
            const more = t > best
            best = Math.max(best, t)
            yield draw('all', `Every truck is decided, and ${t ? `${tonnes(t)} ${t === 1 ? 'is' : 'are'} on board.${more ? ' That is the most so far.' : ` The best stays ${best}.`}` : 'nobody drove on: 0 tonnes.'}`, { good: [id] })
            done.push(id)
            return t
          }
          const x = trucks[i], fits = t + x <= limit
          yield draw(fits ? ['leave', 'take'] : 'leave', `${t ? `${tonnes(t)} on board` : 'The ferry is empty'}. The ${i ? 'next' : 'first'} truck weighs ${x}. ${fits ? `If it stays, the load is still ${t}. If it drives on, it is ${t + x}.` : `That would make ${t + x}, more than ${limit}, so it has to stay.`}`, { [fits ? 'now' : 'bad']: [id] })
          way.push(id)
          let top = 0
          for (const k of kids[id]) if (k !== null) top = Math.max(top, yield* go(k))
          way.pop()
          done.push(id)
          return top
        }
        const answer = yield* go(0), ends = load.filter((_, id) => next[id] === n), twice = [...new Set(ends.filter((t, i) => ends.indexOf(t) !== i))].sort((a, b) => a - b)
        yield draw('end', `The largest number in the last line is ${answer}.${twice.length ? ` ${spoken(twice)} ${twice.length === 1 ? 'stands' : 'stand'} there more than once: other trucks, but the same load.` : ''}`, { good: upTo(load.length).filter((id) => next[id] === n && load[id] === answer) })
        return answer
      },
      code: {
        python: `
def heaviest_load(trucks, limit):
    def heaviest_from(i, load):
        if i == len(trucks):                                  #@ all
            return load                                       #@ all
        best = heaviest_from(i + 1, load)                     #@ leave
        if load + trucks[i] <= limit:
            best = max(best, heaviest_from(i + 1, load + trucks[i]))   #@ take
        return best

    return heaviest_from(0, 0)                                #@ end
`,
        js: `
function heaviestLoad(trucks, limit) {
  function heaviestFrom(i, load) {
    if (i === trucks.length) return load;                     //@ all
    let best = heaviestFrom(i + 1, load);                     //@ leave
    if (load + trucks[i] <= limit) {
      best = Math.max(best, heaviestFrom(i + 1, load + trucks[i]));   //@ take
    }
    return best;
  }
  return heaviestFrom(0, 0);                                  //@ end
}
`,
        java: `
class Solution {
  static int heaviestLoad(int[] trucks, int limit) {
    return heaviestFrom(trucks, limit, 0, 0);                 //@ end
  }

  static int heaviestFrom(int[] trucks, int limit, int i, int load) {
    if (i == trucks.length) return load;                      //@ all
    int best = heaviestFrom(trucks, limit, i + 1, load);      //@ leave
    if (load + trucks[i] <= limit) {
      best = Math.max(best, heaviestFrom(trucks, limit, i + 1, load + trucks[i]));   //@ take
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int heaviestFrom(const vector<int>& trucks, int limit, size_t i, int load) {
  if (i == trucks.size()) return load;                        //@ all
  int best = heaviestFrom(trucks, limit, i + 1, load);        //@ leave
  if (load + trucks[i] <= limit) {
    best = max(best, heaviestFrom(trucks, limit, i + 1, load + trucks[i]));   //@ take
  }
  return best;
}

int heaviestLoad(const vector<int>& trucks, int limit) {
  return heaviestFrom(trucks, limit, 0, 0);                   //@ end
}
`,
      },
    },
    {
      id: 'every-load-once',
      name: 'Write down every load only once',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of trucks and W the limit. The set never holds more than W + 1 loads, and each truck goes through it once.',
      idea: [
        'For the trucks still to come it does not matter who is on board, only how heavy they are together. So keep a set of the loads that are possible. At first it holds only 0.',
        'A new truck can join every load that is in the set. If the sum is within the limit, it goes into the set as well. The old loads stay, because the truck may also be left behind.',
      ],
      right: 'After each truck the set holds exactly the loads that can be made with the trucks so far. A load either does without the newest truck, then it was in the set before. Or it contains it, then the load without it was in the set before. At the end the largest number in the set is the largest load there is.',
      use: 'The best choice in most cases. If there are few different sums, the set stays far smaller than the limit.',
      views: { trucks: { type: 'row', label: 'trucks in tonnes', index: false }, loads: { type: 'line', label: 'loads that are possible' } },
      *steps({ trucks, limit }) {
        const loads = new Set([0])
        const draw = (at, say, i, tone = {}, more = {}) => ({ at, say, trucks: { cells: trucks, tone: i === undefined ? {} : { gone: upTo(i), now: [i] } }, loads: { from: 0, to: Math.max(1, limit), points: [...loads], tone, at: {}, span: {}, ...more } })
        yield draw('begin', `Before the first truck only one load is possible: 0 tonnes. The line ends at the limit, ${limit}.`, undefined, { good: [0] })
        for (const [i, x] of trucks.entries()) {
          if (x > limit) { yield draw('truck', `The next truck weighs ${x}. That alone is above the limit, so it cannot join any load.`, i); continue }
          const before = [...loads]
          yield draw('truck', `The next truck weighs ${x}. It can join each load that is possible so far: ${spoken(before)}.`, i, { pair: before })
          for (const t of before) {
            const sum = t + x, known = loads.has(sum)
            if (sum <= limit) loads.add(sum)
            yield sum > limit ? draw('fits', `${t} + ${x} = ${sum} is above the limit.`, i, { bad: [t] })
              : draw(['fits', 'add'], known ? `${t} + ${x} = ${sum}. This load is known already, so nothing new is written down.` : `${t} + ${x} = ${sum}. A new load is possible.`, i, { pair: [t], [known ? 'now' : 'good']: [sum] }, { span: { [`+ ${x}`]: [t, sum] } })
          }
        }
        const answer = Math.max(...loads)
        yield draw('end', `${loads.size} different loads are possible. The largest of them is ${answer}.`, undefined, { good: [answer] })
        return answer
      },
      code: {
        python: `
def heaviest_load(trucks, limit):
    loads = {0}                                  #@ begin
    for truck in trucks:                         #@ truck
        for load in list(loads):
            if load + truck <= limit:            #@ fits
                loads.add(load + truck)          #@ add
    return max(loads)                            #@ end
`,
        js: `
function heaviestLoad(trucks, limit) {
  const loads = new Set([0]);                    //@ begin
  for (const truck of trucks) {                  //@ truck
    for (const load of [...loads]) {
      if (load + truck <= limit) {               //@ fits
        loads.add(load + truck);                 //@ add
      }
    }
  }
  let best = 0;
  for (const load of loads) if (load > best) best = load;   //@ end
  return best;
}
`,
        java: `
import java.util.*;

class Solution {
  static int heaviestLoad(int[] trucks, int limit) {
    Set<Integer> loads = new HashSet<>();
    loads.add(0);                                //@ begin
    for (int truck : trucks) {                   //@ truck
      for (int load : new ArrayList<>(loads)) {
        if (load + truck <= limit) {             //@ fits
          loads.add(load + truck);               //@ add
        }
      }
    }
    return Collections.max(loads);               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_set>
#include <vector>
using namespace std;

int heaviestLoad(const vector<int>& trucks, int limit) {
  unordered_set<int> loads = {0};                //@ begin
  for (int truck : trucks) {                     //@ truck
    vector<int> before(loads.begin(), loads.end());
    for (int load : before) {
      if (load + truck <= limit) {               //@ fits
        loads.insert(load + truck);              //@ add
      }
    }
  }
  return *max_element(loads.begin(), loads.end());   //@ end
}
`,
      },
    },
    {
      id: 'loads-as-bits',
      name: 'All loads as the bits of one number',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of trucks and W the limit. A shift moves 32 or 64 loads at a time, so a limit of 10,000 takes only a few hundred steps for each truck.',
      idea: [
        'Whether a load is possible is a yes or no, so one bit is enough. Take one long number and let bit 5 say whether 5 tonnes are possible. The drawing shows bit 0 on the left.',
        'When a truck of 3 tonnes joins, every load gets 3 heavier. For the bits this means: all of them move 3 places. Put the moved bits and the old ones on top of each other, and both kinds of loads are there.',
      ],
      right: 'A bit in the moved number is set exactly if the load without this truck was possible, and the old number stands for the loads that leave the truck behind. Joining the two with “or” gives all loads, as in the set. The moved bits are made from the old number as a whole, so no truck can count twice.',
      use: 'When many trucks and a large limit come together. It needs a language with long whole numbers or a type for rows of bits.',
      views: { bits: { type: 'grid', label: 'a 1 for each load that is possible' } },
      *steps({ trucks, limit }) {
        let loads = upTo(limit + 1).map((t) => t === 0)
        const show = (xs) => xs.map((v) => (v ? 1 : ''))
        const draw = (at, say, rows, left, tone = {}, arrows = []) => ({ at, say, bits: { rows: rows.map(show), top: upTo(limit + 1), left, tone, arrows } })
        const ones = (xs) => upTo(limit + 1).filter((t) => xs[t])
        yield draw('begin', 'One bit is set, the one for 0 tonnes. An empty ferry is always possible.', [loads], ['old'], { good: [[0, 0]] })
        for (const x of trucks) {
          const moved = loads.map((_, t) => t >= x && loads[t - x]), both = loads.map((v, t) => v || moved[t]), from = ones(loads), stay = from.filter((t) => t + x <= limit), over = from.length - stay.length
          yield draw('shift', `The truck weighs ${x}, so move all bits by ${x === 1 ? '1 place' : `${x} places`}.${over ? ` ${stay.length ? (over === 1 ? 'One' : over) : 'All'} of them ${over === 1 ? 'goes' : 'go'} beyond ${limit} and ${over === 1 ? 'is' : 'are'} cut off.` : ''}`, [loads, moved], ['old', `+${x}`], { pair: stay.map((t) => [0, t]), now: stay.map((t) => [1, t + x]), bad: from.filter((t) => t + x > limit).map((t) => [0, t]) }, stay.map((t) => [[0, t], [1, t + x]]))
          const fresh = ones(both).filter((t) => !loads[t])
          yield draw('join', fresh.length ? `Join the two rows: a 1 in one of them is enough. New ${fresh.length === 1 ? 'is' : 'are'} ${spoken(fresh)}.` : 'Join the two rows. No load is new.', [loads, moved, both], ['old', `+${x}`, 'all'], { pair: ones(loads).map((t) => [0, t]), now: ones(moved).map((t) => [1, t]), good: fresh.map((t) => [2, t]) })
          loads = both
        }
        const answer = loads.lastIndexOf(true)
        yield draw('end', `The last 1 stands at place ${answer}. So ${answer ? `the heaviest load is ${tonnes(answer)}` : 'no truck can cross, and the answer is 0'}.`, [loads], ['all'], { good: [[0, answer]] })
        return answer
      },
      code: {
        python: `
def heaviest_load(trucks, limit):
    fits = (1 << (limit + 1)) - 1
    loads = 1                                    #@ begin
    for truck in trucks:
        moved = (loads << truck) & fits          #@ shift
        loads |= moved                           #@ join
    return loads.bit_length() - 1                #@ end
`,
        js: `
function heaviestLoad(trucks, limit) {
  const fits = (1n << BigInt(limit + 1)) - 1n;
  let loads = 1n;                                //@ begin
  for (const truck of trucks) {
    const moved = (loads << BigInt(truck)) & fits;   //@ shift
    loads |= moved;                              //@ join
  }
  return loads.toString(2).length - 1;           //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static int heaviestLoad(int[] trucks, int limit) {
    BigInteger fits = BigInteger.ONE.shiftLeft(limit + 1).subtract(BigInteger.ONE);
    BigInteger loads = BigInteger.ONE;           //@ begin
    for (int truck : trucks) {
      BigInteger moved = loads.shiftLeft(truck).and(fits);   //@ shift
      loads = loads.or(moved);                   //@ join
    }
    return loads.bitLength() - 1;                //@ end
  }
}
`,
        cpp: `
#include <bitset>
#include <vector>
using namespace std;

int heaviestLoad(const vector<int>& trucks, int limit) {
  bitset<10001> loads(1);                        //@ begin
  for (int truck : trucks) {
    bitset<10001> moved = loads << truck;        //@ shift
    loads |= moved;                              //@ join
  }
  int best = limit;
  while (!loads[best]) best--;                   //@ end
  return best;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the heaviest truck on first, then whatever still fits',
      js: `
function heaviestLoad(trucks, limit) {
  let load = 0;
  for (const truck of [...trucks].sort((a, b) => b - a)) if (load + truck <= limit) load += truck;
  return load;
}
`,
    },
    {
      name: 'Lets the lightest trucks on first, as many as possible',
      js: `
function heaviestLoad(trucks, limit) {
  let load = 0;
  for (const truck of [...trucks].sort((a, b) => a - b)) if (load + truck <= limit) load += truck;
  return load;
}
`,
    },
    {
      name: 'Adds to the set while going through it, so a truck drives twice',
      js: `
function heaviestLoad(trucks, limit) {
  const loads = new Set([0]);
  for (const truck of trucks) for (const load of loads) if (load + truck <= limit) loads.add(load + truck);
  return Math.max(...loads);
}
`,
    },
    {
      name: 'Takes the load closest to the limit, even if it is above',
      js: `
function heaviestLoad(trucks, limit) {
  let loads = [0], best = 0;
  for (const truck of trucks) loads = [...new Set([...loads, ...loads.map((t) => t + truck)])];
  for (const t of loads) if (Math.abs(limit - t) < Math.abs(limit - best)) best = t;
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Heaviest first', text: 'A heavy truck can take up so much of the limit that a gap is left for which nobody is light enough. Two middle ones may fill the ferry better.', wrong: 'Lets the heaviest truck on first, then whatever still fits', shows: { trucks: [6, 4, 4], limit: 8 } },
    { title: 'Lightest first', text: 'That gets the most trucks across, not the most tonnes. The light ones take the place that a heavy one would have used better.', wrong: 'Lets the lightest trucks on first, as many as possible', shows: { trucks: [1, 8], limit: 8 } },
    { title: 'Changing the set while going through it', text: 'In JavaScript a loop over a set also visits what is added on the way. Then a truck of 2 tonnes joins the load it has just made itself. Go through a copy. Python stops with an error instead. Java often does too, but not in this example.', wrong: 'Adds to the set while going through it, so a truck drives twice', shows: { trucks: [2], limit: 7 } },
    { title: 'Near is not below', text: 'A load of 10 is closer to a limit of 9 than a load of 7, but it is not allowed. Leave out sums above the limit at once, then they cannot be chosen by accident.', wrong: 'Takes the load closest to the limit, even if it is above', shows: { trucks: [7, 3], limit: 9 } },
  ],
  questions: [
    { q: 'How do I find out which trucks drive on?', a: 'Use a map instead of the set. For each load note the truck that made it for the first time. At the end go back from the best load: take the noted truck, subtract its weight, and look up what is left, until 0 is reached.' },
    { q: 'How is this related to the knapsack problem?', a: 'It is the case in which the value of a thing is its weight. A table with weights and values would solve it too, but here a load is only possible or not possible, so a set or a single bit for each load is enough.' },
    { q: 'What if the limit is huge?', a: 'Then the set can still work, because it holds only loads that really occur. With n trucks there are at most 2ⁿ of them. For up to about 40 trucks, split them into two halves, sort the loads of one half, and search the best partner for each load of the other.' },
    { q: 'Can I stop early?', a: 'Yes, as soon as the limit itself is reached, because nothing can be heavier. The worst case does not get better by this, but with many small trucks it happens soon.' },
  ],
  related: ['can-some-numbers-reach-the-sum', 'pack-a-bag-with-single-items'],
}
