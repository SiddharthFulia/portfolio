const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sumOf = (xs) => xs.reduce((s, x) => s + x, 0)
const kilos = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
const ROOM = 24
// The calls in the order in which they are made, until a way is found or the picture is full
const callsFor = (weights, half) => {
  const calls = []
  const fill = (i, missing) => {
    if (calls.length === ROOM) return null
    const id = calls.push({ i, missing, kids: [] }) - 1
    const go = (left) => { const next = calls.length, found = fill(i + 1, left); if (next < calls.length) calls[id].kids.push(next); return found }
    if (!missing || i === weights.length) return !missing
    if (weights[i] <= missing) { const found = go(missing - weights[i]); if (found !== false) return found }
    return go(missing)
  }
  fill(0, half)
  return calls
}
// For each sum that can be made: the place of the thing that made it first
const madeBy = (weights, half) => {
  const by = Array(half + 1).fill(-1)
  weights.forEach((w, i) => { for (let s = half; s >= w; s--) if (by[s] < 0 && (s === w || by[s - w] >= 0)) by[s] = i })
  return by
}

export default {
  rank: 346,
  title: 'Split into two halves of equal sum',
  known: ['partition problem'],
  also: ['partition equal subset sum', 'split a list into two equal halves'],
  level: 'medium',
  sections: ['bits'],
  tags: ['dynamic programming', 'recursion', 'bit tricks'],
  topics: ['dp-knapsack'],
  about: 'Can a list of numbers be divided into two groups that have the same total? Every number belongs to exactly one of them.',

  task: [
    'You pack for a bicycle tour. There is one bag on the left of the wheel and one on the right, and the bicycle only rides well if both weigh the same. `weights` says how many kilos each of your things has.',
    'Everything has to come along, and nothing can be cut in two. Return true if the things can be shared out so that both bags have exactly the same weight, and false if not.',
  ],
  call: {
    name: 'canBalance',
    takes: { weights: { type: 'int[]', label: 'Kilos of each thing', min: 1, max: 100, least: 1, upTo: 200, most: 6 } },
    gives: 'bool',
  },
  examples: [
    { in: { weights: [3, 2, 4, 2, 5] }, out: true, why: '16 kilos in all, 8 for each bag: 3 + 5 on one side, 2 + 4 + 2 on the other.' },
    { in: { weights: [2, 6, 2] }, out: false, why: 'The total is 10, but 5 cannot be made. The 6 alone is too much, and without it there are only 4.' },
    { in: { weights: [4, 1, 6] }, out: false, why: 'The total is 11. With whole kilos two equal halves are not possible.' },
  ],
  limits: [
    { is: '1 to 200 things', so: 'There are 2²⁰⁰ ways to share out 200 things, a number with 61 digits.' },
    { is: '1 to 100 kilos each', so: 'All things together weigh at most 20,000 kilos, so a bag holds one of at most 20,001 different weights.' },
  ],
  hints: [
    'What do you know about the weight of the left bag before you have put anything into it?',
    'If the left bag has exactly half of everything, what about the right one? So how many bags do you have to care about?',
    'Take the things one after the other and note which weights the left bag can have by then. Does it matter which things made a weight?',
  ],
  asks: {
    views: { left: { type: 'row', label: 'left bag', index: false }, right: { type: 'row', label: 'right bag', index: false } },
    *steps() {
      const draw = (say, left, right, tone) => ({ say, left: { cells: left, tone: tone ? { [tone]: upTo(left.length) } : {} }, right: { cells: right, tone: tone ? { [tone]: upTo(right.length) } : {} } })
      yield draw('Five things of 3, 2, 4, 2 and 5 kilos. Each of them has to go into one of the two bags.', [], [])
      yield draw('5 + 4 on the left and 3 + 2 + 2 on the right: 9 and 7 kilos. The bicycle would lean to one side.', [5, 4], [3, 2, 2], 'bad')
      yield draw('3 + 4 against 5 + 2 is 7 on both sides. But then one of the 2s stays at home, and everything has to come along.', [3, 4], [5, 2], 'bad')
      yield draw('3 + 5 and 2 + 4 + 2: both bags have 8 kilos, and nothing is left over.', [3, 5], [2, 4, 2], 'good')
      yield draw('One way is enough, so return true. How it is done is not asked for.', [3, 5], [2, 4, 2], 'good')
    },
  },
  hidden: [
    { name: 'Only one thing', in: { weights: [4] }, breaks: 'Code that only asks whether the total is even.', catches: ['Only asks whether the total is even'] },
    { name: 'Two equal things', in: { weights: [7, 7] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'One weighs as much as all others', in: { weights: [1, 9, 3, 5] }, breaks: 'Code that cuts the list at one place, without mixing.', catches: ['Cuts the list at one place, without mixing'] },
    { name: 'One is heavier than all others', in: { weights: [2, 12, 3, 1] }, breaks: 'Code that marks from left to right and uses things twice.', catches: ['Only asks whether the total is even', 'Marks from left to right and uses things twice'] },
    { name: 'Heaviest first goes wrong', in: { weights: [3, 3, 2, 2, 2] }, breaks: 'Code that puts the heaviest thing left into the lighter bag.', catches: ['Puts the heaviest thing left into the lighter bag'] },
    { name: 'Even total, no way', in: { weights: [4, 4, 4, 6] }, breaks: 'Code that only asks whether the total is even.', catches: ['Only asks whether the total is even'] },
    { name: 'The halves lie mixed in the list', in: { weights: [1, 6, 5, 2] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Six times the same', in: { weights: [3, 3, 3, 3, 3, 3] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Five times the same', in: { weights: [2, 2, 2, 2, 2] }, breaks: 'Code that only asks whether the total is even.', catches: ['Only asks whether the total is even'] },
    { name: 'Five different things', in: { weights: [2, 3, 4, 5, 6] }, breaks: 'Code that puts the heaviest thing left into the lighter bag.', catches: ['Puts the heaviest thing left into the lighter bag', 'Cuts the list at one place, without mixing'] },
    { name: 'Random, size 200', size: 200, make: 'random', breaks: 'Code that does much more than it has to. This is the largest size there is.' },
    { name: 'Hardest, size 200', size: 200, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Left or right for each thing” runs out of time here.', catches: ['left-or-right-for-each', 'Only asks whether the total is even'] },
  ],
  random: (r, n) => {
    if (n) return { weights: r.ints(n, 1, 100) }
    const weights = r.ints(r.int(2, 6), 1, r.pick([3, 6]))
    return { weights: sumOf(weights) % 2 && r.chance(0.7) ? [...weights.slice(1), weights[0] + 1] : weights }
  },
  worst: (n) => ({ weights: upTo(n).map((i) => (i ? 100 : 98)) }),

  approaches: [
    {
      id: 'left-or-right-for-each',
      name: 'Left or right for each thing',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Each thing doubles the possibilities. But the calls only differ in two numbers, the place in the list and the kilos that are missing. For 200 things these are at most about 2 million different questions.',
      idea: [
        'Add up all weights. If the total is odd, the answer is no. If not, the left bag has to get exactly half of it, and what is not in it goes to the right.',
        'So go through the things one by one. Put a thing on the left if it still fits, and see whether the rest works out. If not, take it out again and put it on the right. The way is found when nothing is missing on the left any more.',
      ],
      right: 'If the left bag has half of the total, the right one has the other half by itself, so one bag is enough to look at. The calls try both sides for each thing and leave a side out only when the bag would get too heavy, which no later thing can mend. So if there is a way to share, it is found.',
      use: 'For about 25 things at most. It needs no table and does not care how heavy the things are.',
      views: { things: { type: 'row', label: 'things, coloured: in the left bag', index: false }, calls: { type: 'tree', label: 'kilos missing on the left in each call' } },
      *steps({ weights }) {
        const total = sumOf(weights), half = total / 2, n = weights.length, tree = total % 2 ? [{ i: 0, missing: total, kids: [] }] : callsFor(weights, half)
        const cells = tree.map(() => ''), kids = tree.map((c) => c.kids), dead = [], asked = new Map(), again = []
        let next = 0, full = false
        const draw = (at, say, inside, upto, tone = {}, vars = {}) => ({ at, say, vars, things: { cells: weights, tone: { good: inside, gone: upTo(Math.min(upto, n)).filter((k) => !inside.includes(k)), now: tone.thing ?? [] } }, calls: { cells, kids, tone: { gone: [...dead], pair: tone.pair ?? [], [tone.how ?? 'now']: tone.id ?? [] } } })
        if (total % 2) {
          cells[0] = total
          yield draw(['half', 'odd'], `The total is ${total}, an odd number. Two equal halves would need half a kilo, so the answer is no.`, [], 0, { id: [0], how: 'bad' }, { total })
          return false
        }
        yield draw('half', `${kilos(total)} in all, so ${half} have to go into the left bag. The rest is ${half} as well and goes to the right.`, [], 0, {}, { total, half })
        // Shows a call that cannot work out, down to the end of the list
        const sink = (i, missing) => { const ids = []; for (let k = i; k <= n && next < tree.length; k++) { cells[next] = missing; ids.push(next); if (!asked.has(`${k},${missing}`)) asked.set(`${k},${missing}`, next); next++ } return ids }
        function* fill(i, missing, inside) {
          if (next === tree.length) { full = true; return false }
          const id = next, key = `${i},${missing}`, twin = asked.get(key), rest = weights.slice(i)
          if (!missing) {
            cells[next++] = 0
            yield draw('full', `Nothing is missing: ${inside.map((k) => weights[k]).join(' + ')} = ${half} on the left. The other things go to the right.`, inside, n, { id: [id], how: 'good' }, { missing })
            return true
          }
          if (rest.every((w) => w > missing)) {
            const ids = sink(i, missing)
            if (twin !== undefined && i < n) again.push(twin, id)
            dead.push(...ids)
            yield draw('none', `${kilos(missing)} missing, and ${rest.length ? `${rest.length > 1 ? 'the things' : 'only the'} ${spoken(rest)} ${rest.length > 1 ? 'that are left are' : 'is left,'} too heavy` : 'the list is at its end'}. ${twin !== undefined && i < n ? 'The marked call was the same question: as much missing, the same things to come.' : 'This way leads nowhere.'}`, inside, i, { id: ids, how: 'bad', pair: twin !== undefined && i < n ? [twin] : [] }, { i, missing })
            return false
          }
          if (twin === undefined) asked.set(key, id); else again.push(twin, id)
          cells[next++] = missing
          const w = weights[i], same = twin === undefined ? '' : ' This question was asked before, see the marked call.'
          if (w > missing) yield draw('right', `${kilos(missing)} missing. The ${w} is too heavy for that, so it goes to the right.${same}`, inside, i, { id: [id], thing: [i], pair: same ? [twin] : [] }, { i, missing })
          else {
            yield draw('left', `${kilos(missing)} missing. Put the ${w} on the left, that leaves ${missing - w}.${same}`, [...inside, i], i, { id: [id], thing: [i], pair: same ? [twin] : [] }, { i, missing })
            if (yield* fill(i + 1, missing - w, [...inside, i])) return true
            if (full) return false
            yield draw('right', `That led nowhere. Take the ${w} out of the left bag again. ${missing} ${missing === 1 ? 'is' : 'are'} missing as before.`, inside, i + 1, { id: [id] }, { i, missing })
          }
          const found = yield* fill(i + 1, missing, inside)
          if (!found && !full) dead.push(id)
          return found
        }
        const found = yield* fill(0, half, []), by = madeBy(weights, half), answer = by[half] >= 0
        if (full) yield draw('end', `There is no room for more calls in the drawing. Going on like this, the answer is ${answer}.`, [], 0, { pair: [...new Set(again)] })
        else yield draw('end', `${found ? 'A way was found' : 'No way was found'} after ${tree.length} calls: ${found}.${again.length ? ' The marked calls asked the same question. Which things are in the bag does not matter for it, only how much.' : ''}`, [], 0, { pair: [...new Set(again)] })
        return answer
      },
      code: {
        python: `
def can_balance(weights):
    total = sum(weights)
    if total % 2 == 1:                                                   #@ half
        return False                                                     #@ odd

    def fill(i, missing):
        if missing == 0:
            return True                                                  #@ full
        if i == len(weights):
            return False                                                 #@ none
        if weights[i] <= missing and fill(i + 1, missing - weights[i]):  #@ left
            return True
        return fill(i + 1, missing)                                      #@ right

    return fill(0, total // 2)                                           #@ end
`,
        js: `
function canBalance(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total % 2 === 1) return false;                     //@ half odd

  function fill(i, missing) {
    if (missing === 0) return true;                      //@ full
    if (i === weights.length) return false;              //@ none
    if (weights[i] <= missing && fill(i + 1, missing - weights[i])) return true;   //@ left
    return fill(i + 1, missing);                         //@ right
  }
  return fill(0, total / 2);                             //@ end
}
`,
        java: `
class Solution {
  static boolean canBalance(int[] weights) {
    int total = 0;
    for (int w : weights) total += w;
    if (total % 2 == 1) return false;                    //@ half odd
    return fill(weights, 0, total / 2);                  //@ end
  }

  static boolean fill(int[] weights, int i, int missing) {
    if (missing == 0) return true;                       //@ full
    if (i == weights.length) return false;               //@ none
    if (weights[i] <= missing && fill(weights, i + 1, missing - weights[i])) return true;   //@ left
    return fill(weights, i + 1, missing);                //@ right
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool fillBag(const vector<int>& weights, size_t i, int missing) {
  if (missing == 0) return true;                         //@ full
  if (i == weights.size()) return false;                 //@ none
  if (weights[i] <= missing && fillBag(weights, i + 1, missing - weights[i])) return true;   //@ left
  return fillBag(weights, i + 1, missing);               //@ right
}

bool canBalance(const vector<int>& weights) {
  int total = 0;
  for (int w : weights) total += w;
  if (total % 2 == 1) return false;                      //@ half odd
  return fillBag(weights, 0, total / 2);                 //@ end
}
`,
      },
    },
    {
      id: 'collect-the-weights',
      name: 'Collect all weights the left bag can have',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of things and S their total. The collection never holds more than S / 2 + 1 weights, and each thing goes through it once.',
      idea: [
        'For what comes later only the weight of the left bag counts, not what is in it. So collect all weights it can have after the first thing, after the second, and so on. A mark at 6 says: with the things so far the left bag can weigh exactly 6 kilos.',
        'A new thing either goes to the right, then every weight stays possible. Or it goes to the left, then every weight grows by its kilos. Weights above the half are not needed.',
      ],
      right: 'Every way to share out the things so far is a way for the ones before, with the new thing on the left or on the right. So a weight can be made in two ways only: it was there without the new thing, or the weight that is smaller by just this thing was there. No other mark can lead to it. Each weight is kept once, however many ways lead to it.',
      use: 'When the weights are small whole numbers, or when many ways end in the same few weights. Note for each weight which thing made it, and the bags can be read off.',
      views: { things: { type: 'row', label: 'things', index: false }, reach: { type: 'row', label: 'weights the left bag can have, in kilos' } },
      *steps({ weights }) {
        const total = sumOf(weights), half = Math.floor(total / 2), n = weights.length, can = Array(half + 1).fill('')
        const draw = (at, say, vars, i, tone = {}, things = {}) => ({ at, say, vars, things: { cells: weights, tone: { gone: upTo(i), now: i < n && i >= 0 ? [i] : [], ...things } }, reach: { cells: can, tone } })
        if (total % 2) {
          yield draw(['half', 'odd'], `The total is ${total}, an odd number. It has no half in whole kilos, so return false.`, { total }, -1)
          return false
        }
        yield draw('half', `${kilos(total)} in all, so the question is whether the left bag can weigh exactly ${half}. Then the right one does too.`, { total, half }, -1, { now: [half] })
        can[0] = '✓'
        yield draw('begin', 'A mark says that the left bag can have this weight with the things so far. Without any thing it is empty: only 0.', { half }, -1, { good: [0] })
        for (const [i, w] of weights.entries()) {
          const old = upTo(half + 1).filter((s) => can[s]), fits = old.filter((s) => s + w <= half), over = old.filter((s) => s + w > half), fresh = fits.map((s) => s + w).filter((s) => !can[s])
          yield draw('stay', i ? `Next thing: ${kilos(w)}. All marks stay, for it can go to the right. And each of them leads ${w} further, for it can go to the left.` : `First thing: ${kilos(w)}. In the right bag it changes nothing here, so the mark stays. In the left one it makes the bag ${w} heavier.`, { w }, i, { pair: old })
          for (const s of fresh) can[s] = '✓'
          const moves = fits.length < 6 ? spoken(fits.map((s) => `${s} + ${w} = ${s + w}`)) : `${fits[0]} becomes ${fits[0] + w}, and so on up to ${half}`
          yield draw('grow', `${fits.length ? `${moves}.${fresh.length === fits.length ? ` Mark ${fresh.length > 1 ? "them" : "it"}.` : ""}` : `Every weight would get above ${half}.`}${fits.length && fresh.length < fits.length ? (fresh.length ? ` New ${fresh.length === 1 ? 'is' : 'are'} ${spoken(fresh)}.` : ' All of them were there already.') : ''}${fits.length && over.length ? ` From ${over[0]} on it gets too heavy.` : ''}`, { w }, i, { kept: old, good: fresh })
        }
        const answer = can[half] === '✓'
        yield draw('end', answer ? `There is a mark at ${half}, so both bags can have the same weight: true.` : `There is no mark at ${half}. No choice of things weighs that much, so return false.`, {}, n, { [answer ? 'good' : 'bad']: [half] })
        if (answer) {
          const by = madeBy(weights, half), left = [], way = [half]
          for (let s = half; s; s = way[0]) { left.unshift(by[s]); way.unshift(s - weights[by[s]]) }
          yield draw('end', `Go back from ${half}: it was made by a ${weights[left.at(-1)]}${left.length > 1 ? `, before that ${spoken(left.slice(0, -1).reverse().map((k) => `a ${weights[k]}`))}` : ''}. On the left ${left.map((k) => weights[k]).join(' + ')}, on the right ${weights.filter((_, k) => !left.includes(k)).join(' + ')}.`, {}, -1, { pair: way.slice(0, -1), good: [half] }, { good: left })
        }
        return answer
      },
      code: {
        python: `
def can_balance(weights):
    total = sum(weights)
    if total % 2 == 1:                           #@ half
        return False                             #@ odd
    half = total // 2
    reach = {0}                                  #@ begin
    for w in weights:
        longer = set(reach)                      #@ stay
        for kilos in reach:
            if kilos + w <= half:
                longer.add(kilos + w)            #@ grow
        reach = longer
    return half in reach                         #@ end
`,
        js: `
function canBalance(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total % 2 === 1) return false;             //@ half odd
  const half = total / 2;
  let reach = new Set([0]);                      //@ begin
  for (const w of weights) {
    const longer = new Set(reach);               //@ stay
    for (const kilos of reach) {
      if (kilos + w <= half) longer.add(kilos + w);   //@ grow
    }
    reach = longer;
  }
  return reach.has(half);                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canBalance(int[] weights) {
    int total = 0;
    for (int w : weights) total += w;
    if (total % 2 == 1) return false;            //@ half odd
    int half = total / 2;
    Set<Integer> reach = new HashSet<>();
    reach.add(0);                                //@ begin
    for (int w : weights) {
      Set<Integer> longer = new HashSet<>(reach);   //@ stay
      for (int kilos : reach) {
        if (kilos + w <= half) longer.add(kilos + w);   //@ grow
      }
      reach = longer;
    }
    return reach.contains(half);                 //@ end
  }
}
`,
        cpp: `
#include <unordered_set>
#include <vector>
using namespace std;

bool canBalance(const vector<int>& weights) {
  int total = 0;
  for (int w : weights) total += w;
  if (total % 2 == 1) return false;              //@ half odd
  int half = total / 2;
  unordered_set<int> reach = {0};                //@ begin
  for (int w : weights) {
    unordered_set<int> longer = reach;           //@ stay
    for (int kilos : reach) {
      if (kilos + w <= half) longer.insert(kilos + w);   //@ grow
    }
    reach = longer;
  }
  return reach.count(half) > 0;                  //@ end
}
`,
      },
    },
    {
      id: 'one-long-binary-number',
      name: 'All marks in one long binary number',
      time: 'O(n · S)', space: 'O(S)', growth: false,
      cost: 'n is the number of things and S their total. The machine moves 64 marks at once, so there are about 64 times fewer steps than with single marks. For the largest input that is some 60,000.',
      idea: [
        'Write the marks as a row of ones and zeros: a 1 at place 6 says that the left bag can weigh 6 kilos. If a new thing of 4 kilos goes to the left, every weight grows by 4, so the whole row moves 4 places. If it goes to the right, the row stays.',
        'Both are allowed, so lay the moved row over the old one: a place gets a 1 if one of the two has a 1 there. Read as a binary number, with place 0 as its last digit, moving is `<<` and laying over is `|`. That is one line for each thing.',
      ],
      right: 'It is the same rule as with single marks: a weight can be made if it could be made before, or if the one that is `w` smaller could. Moving the row by `w` brings exactly this second mark to its place, for all weights at the same time. The moved row is built from the old one as a whole, so no thing can be used twice.',
      use: 'When there are many things and only yes or no is asked for. It needs numbers of any length, or a ready made row of bits such as `bitset` in C++.',
      views: { reach: { type: 'row', label: 'reach: 1 = the left bag can weigh so much' }, moved: { type: 'row', label: 'moved: the row before, moved to the right' } },
      *steps({ weights }) {
        const total = sumOf(weights), half = Math.floor(total / 2), all = upTo(half + 1)
        let reach = all.map((s) => (s ? 0 : 1))
        const ones = (row) => all.filter((s) => row[s])
        const draw = (at, say, vars, tone = {}, below, toneBelow = {}) => ({ at, say, vars, reach: { cells: reach, tone }, ...(below && { moved: { cells: below, tone: toneBelow } }) })
        if (total % 2) {
          yield draw(['half', 'odd'], `The total is ${total}, an odd number, so two equal halves are not possible.`, { total }, {}, all.map(() => 0))
          return false
        }
        yield draw('half', `Half of ${total} is ${half}. At the end only place ${half} counts: is there a 1?`, { total, half }, { now: [half] })
        yield draw('begin', 'Before the first thing the left bag is empty. So there is a 1 at place 0 and nowhere else.', {}, { good: [0] })
        for (const w of weights) {
          const moved = all.map((s) => (s >= w ? reach[s - w] : 0)), fresh = all.filter((s) => moved[s] && !reach[s]), old = ones(reach), lost = old.filter((s) => s + w > half).length
          yield draw('move', `A thing of ${kilos(w)} on the left: move the whole row ${w} ${w === 1 ? 'place' : 'places'}. The 1 from ${old[0]} is at ${old[0] + w} now${old.length > 1 ? `, the one from ${old[1]} at ${old[1] + w}` : ''}.${lost ? ' What passes the half is not needed.' : ''}`, { w }, { pair: old }, moved, { pair: ones(moved) })
          reach = reach.map((x, s) => (x || moved[s] ? 1 : 0))
          yield draw('lay', `Lay both rows over each other. ${fresh.length ? `New ${fresh.length === 1 ? 'is place' : 'are the places'} ${spoken(fresh)}.` : 'Every 1 of the moved row falls on one that is there.'}`, { w }, { kept: old, good: fresh }, moved, { pair: ones(moved) })
        }
        yield draw('end', reach[half] ? `Place ${half} holds a 1. The left bag can have half of everything, so the answer is true.` : `Place ${half} holds a 0. Half of everything cannot be made, so the answer is false.`, {}, { [reach[half] ? 'good' : 'bad']: [half] })
        return reach[half] === 1
      },
      code: {
        python: `
def can_balance(weights):
    total = sum(weights)
    if total % 2 == 1:               #@ half
        return False                 #@ odd
    reach = 1                        #@ begin
    for w in weights:
        moved = reach << w           #@ move
        reach = reach | moved        #@ lay
    return (reach >> (total // 2)) & 1 == 1   #@ end
`,
        js: `
function canBalance(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total % 2 === 1) return false;     //@ half odd
  let reach = 1n;                        //@ begin
  for (const w of weights) {
    const moved = reach << BigInt(w);    //@ move
    reach = reach | moved;               //@ lay
  }
  return ((reach >> BigInt(total / 2)) & 1n) === 1n;   //@ end
}
`,
        java: `
import java.math.BigInteger;

class Solution {
  static boolean canBalance(int[] weights) {
    int total = 0;
    for (int w : weights) total += w;
    if (total % 2 == 1) return false;    //@ half odd
    BigInteger reach = BigInteger.ONE;   //@ begin
    for (int w : weights) {
      BigInteger moved = reach.shiftLeft(w);   //@ move
      reach = reach.or(moved);           //@ lay
    }
    return reach.testBit(total / 2);     //@ end
  }
}
`,
        cpp: `
#include <bitset>
#include <vector>
using namespace std;

bool canBalance(const vector<int>& weights) {
  int total = 0;
  for (int w : weights) total += w;
  if (total % 2 == 1) return false;      //@ half odd
  bitset<20001> reach;
  reach[0] = 1;                          //@ begin
  for (int w : weights) {
    bitset<20001> moved = reach << w;    //@ move
    reach = reach | moved;               //@ lay
  }
  return reach[total / 2];               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the heaviest thing left into the lighter bag',
      js: `
function canBalance(weights) {
  let left = 0, right = 0;
  for (const w of [...weights].sort((a, b) => b - a)) {
    if (left <= right) left += w;
    else right += w;
  }
  return left === right;
}
`,
    },
    {
      name: 'Only asks whether the total is even',
      js: `
function canBalance(weights) {
  return weights.reduce((sum, w) => sum + w, 0) % 2 === 0;
}
`,
    },
    {
      name: 'Cuts the list at one place, without mixing',
      js: `
function canBalance(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let left = 0;
  for (const w of weights) {
    left += w;
    if (left * 2 === total) return true;
  }
  return false;
}
`,
    },
    {
      name: 'Marks from left to right and uses things twice',
      js: `
function canBalance(weights) {
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (total % 2 === 1) return false;
  const reach = new Array(total / 2 + 1).fill(false);
  reach[0] = true;
  for (const w of weights) {
    for (let kilos = w; kilos <= total / 2; kilos++) {
      if (reach[kilos - w]) reach[kilos] = true;
    }
  }
  return reach[total / 2];
}
`,
    },
  ],
  mistakes: [
    { title: 'Always filling the lighter bag', text: 'Heaviest first often comes close, but not always to zero. With 3, 3, 2, 2 and 2 the two heavy ones have to go into the same bag, and this way separates them at once.', wrong: 'Puts the heaviest thing left into the lighter bag', shows: { weights: [3, 3, 2, 2, 2] } },
    { title: 'Stopping at the even total', text: 'An odd total is a sure no. An even one is not yet a yes: somebody still has to find things that weigh exactly half.', wrong: 'Only asks whether the total is even', shows: { weights: [1, 1, 4] } },
    { title: 'Looking for a place to cut', text: 'The two groups need not stand next to each other in the list. Adding up from the left only tries selections without gaps.', wrong: 'Cuts the list at one place, without mixing', shows: { weights: [1, 2, 1] } },
    { title: 'Marking from left to right', text: 'With single marks in one row, a mark that was made by this thing can be used by it again. Go from the half down to `w`, or move a copy of the whole row at once.', wrong: 'Marks from left to right and uses things twice', shows: { weights: [2, 6] } },
  ],
  questions: [
    { q: 'Why is one bag enough to look at?', a: 'Everything has to come along, so the right bag holds what is not in the left one. Its weight is the total minus the left one. If the left one has exactly half, so has the right one.' },
    { q: 'What if the halves need not be equal, only as equal as possible?', a: 'Fill the marks in the same way and look for the mark that is nearest to the half. Its distance from the half, times two, is the smallest possible difference between the bags.' },
    { q: 'How do I find out what goes into which bag?', a: 'Note for each weight the thing that made it for the first time. Go back from the half: take this thing out, look up the smaller weight, and go on until 0. These things go to the left, all others to the right.' },
    { q: 'What if I need three equal groups?', a: 'Then one number no longer says enough. The weight of two bags has to be noted, and the third follows from them. With more and more groups the table gets too large, and one has to try with clever stops.' },
    { q: 'Is there a method that is always fast?', a: 'None is known. The table is fast because the weights are small. If they had thirty digits, it would have no end, and trying all ways grows with each thing. The question belongs to the famous hard ones, called NP-complete.' },
  ],
  related: ['can-some-numbers-reach-the-sum', 'pack-a-bag-with-single-items', 'all-selections-of-a-list'],
}
