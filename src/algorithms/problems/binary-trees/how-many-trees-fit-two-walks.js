const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const plansOf = (n) => `${n} ${n === 1 ? 'plan' : 'plans'}`
const MOD = 1000000007
// Both notes for a tomb with n chambers. pick(k) says how many doors chamber k has, counted one level after the other.
function notes(r, n, pick) {
  const names = r.shuffle(range(1, n + 1)), doors = Array.from({ length: n }, () => [])
  for (let k = 0, made = 1; made < n; k++) for (let c = Math.max(pick(k), made === k + 1 ? 1 : 0); c > 0 && made < n; c--) doors[k].push(made++)
  const enter = [], leave = [], open = [[0, 0]]
  while (open.length) {
    const top = open.at(-1), [k, done] = top
    if (!done) enter.push(names[k])
    if (done < doors[k].length) { top[1]++; open.push([doors[k][done], 0]) } else { leave.push(names[k]); open.pop() }
  }
  return { enter, leave }
}
// Changes the last two places of the second note. The first chamber is then left too early, so no plan fits.
const spoil = ({ enter, leave }) => ({ enter, leave: [...leave.slice(0, -2), leave.at(-1), leave.at(-2)] })
// For notes that fit: a chamber with one door and the chamber behind it are neighbours in both notes, the other way round.
function single({ enter, leave }) {
  const place = []
  leave.forEach((x, i) => { place[x] = i })
  let plans = 1
  for (let i = 1; i < enter.length; i++) if (place[enter[i]] === place[enter[i - 1]] - 1) plans = (plans * 2) % MOD
  return plans
}
// The part of the plan that is known after the first note was read up to `upTo`.
function sketch(enter, above, upTo) {
  const cells = enter.slice(0, upTo), kids = cells.map(() => [])
  cells.forEach((_, i) => { if (above[i] >= 0) kids[above[i]].push(i) })
  return { cells, kids, root: cells.length ? 0 : null }
}

export default {
  rank: 12010,
  title: 'How many trees fit two walks',
  also: ['number of binary trees from preorder and postorder', 'count trees with given preorder and postorder', 'preorder postorder ambiguity'],
  level: 'hard',
  sections: ['numbers'],
  parts: { 'binary-trees': 'shapes-of-trees' },
  tags: ['tree', 'counting', 'hash map', 'stack', 'combinations'],
  topics: ['trees', 'hash-tables'],
  about: 'One walk names each node before its branches, one after them. Count the binary trees that fit both.',

  task: [
    'Two explorers went through the same old tomb. It has one entrance, and behind every chamber there are at most two doors to further chambers, one on the left and one on the right. Both went through the left door first, looked at everything behind it, came back and then took the right one.',
    'The first explorer wrote down the number of each chamber when she **entered** it, the second one when he **left** it for good. Their lists are `enter` and `leave`, and each holds the numbers 1 to n once.',
    'The plan of the tomb is lost. Return how many different plans fit both lists, and 0 if none does. Two plans are also different if only one door is on the other side. The number can be huge, so return its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'countPlans',
    takes: {
      enter: { type: 'int[]', label: 'Chambers when entered', min: 1, max: 50000, least: 1, upTo: 50000, most: 8 },
      leave: { type: 'int[]', label: 'Chambers when left', min: 1, max: 50000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int',
    valid({ enter, leave }) {
      if (enter.length !== leave.length) return 'Both lists need the same number of chambers.'
      for (const list of [enter, leave]) if (new Set(list).size < list.length || list.some((x) => x > list.length)) return `Both lists need the numbers 1 to ${enter.length}, each of them once.`
      return undefined
    },
  },
  examples: [
    { in: { enter: [5, 2, 4, 1, 6, 7, 3], leave: [4, 6, 1, 2, 3, 7, 5] }, out: 4, why: 'Behind 5 are 2 and 7, behind 2 are 4 and 1. Behind 1 there is only 6 and behind 7 only 3, each on the left or on the right. That makes 2 · 2 plans.' },
    { in: { enter: [2, 1], leave: [1, 2] }, out: 2, why: '1 is behind 2, either through the left door or through the right one.' },
    { in: { enter: [1, 2, 3, 4], leave: [2, 3, 4, 1] }, out: 0, why: '2, 3 and 4 would all be right behind 1, but a chamber has no third door.' },
  ],
  limits: [
    { is: '1 to 50,000 chambers', so: 'They can lie behind each other in one line. Then there are 2 to the power of 49,999 plans, far too many to build them one by one.' },
    { is: 'The lists may contradict each other', so: 'Explorers make mistakes. Check the whole lists before you count, not only the chambers with one door.', met: ({ enter, leave }) => enter.length > 1 && enter[0] !== leave.at(-1) },
  ],
  hints: [
    'Which chamber is at the entrance? Look at the beginning of the one list and at the end of the other. Which chamber do you know next?',
    'If you know where the chambers behind the first door end, the rest lies behind the second one. In which cases does this leave you a choice?',
    'Play the walk with both lists at the same time. When you have just entered a chamber, how do you see whether the next thing is to leave it?',
  ],
  asks: {
    views: { one: { type: 'tree', label: 'one plan' }, other: { type: 'tree', label: 'another plan' }, lists: { type: 'grid', label: 'the two lists' } },
    *steps({ enter, leave }) {
      const grid = (a = [], b = []) => ({ rows: [enter, leave], left: ['enter', 'leave'], tone: { now: [...a.map((i) => [0, i]), ...b.map((i) => [1, i])] } })
      const one = [5, 2, 7, 4, 1, 3, null, null, null, 6], other = [5, 2, 7, 4, 1, null, 3, null, null, null, 6], at = (cells, ...xs) => xs.map((x) => cells.indexOf(x))
      const draw = (say, xs, g, tone = 'now') => ({ say, one: { cells: one, tone: { [tone]: at(one, ...xs) } }, other: { cells: other, tone: { [tone]: at(other, ...xs) } }, lists: g })
      yield draw('5 is entered first and left last. So it is the chamber at the entrance.', [5], grid([0], [6]))
      yield draw('Behind 5 comes 2. By the time it is left, 4, 6 and 1 were left too: they lie behind 2.', [2, 4, 1, 6], grid([1, 2, 3, 4], [0, 1, 2, 3]))
      yield draw('Behind 1 there is only 6. Nobody wrote down whether the door was on the left or on the right.', [1, 6], grid([3, 4], [1, 2]))
      yield draw('The same with 7 and 3. Both lists look the same either way.', [7, 3], grid([5, 6], [4, 5]))
      yield draw('Two choices with two sides each: 4 plans fit. Two of them are drawn here.', [6, 3], grid(), 'good')
    },
  },
  hidden: [
    { name: 'One chamber', in: { enter: [1], leave: [1] }, breaks: 'Code that looks for a second chamber. There is one plan, the one without any door.' },
    { name: 'Two doors everywhere', in: { enter: [1, 2, 4, 5, 3, 6, 7], leave: [4, 5, 2, 6, 7, 3, 1] }, breaks: 'Counting two ways for each chamber without a door behind it. Here nothing is open, one plan fits.', catches: ['Doubles at every dead end'] },
    { name: 'One line of chambers', in: { enter: [3, 6, 1, 5, 2, 4], leave: [4, 2, 5, 1, 6, 3] }, breaks: 'Returning 1 because the lists fit. Five doors can be on either side, so there are 32 plans.', catches: ['Returns one plan'] },
    { name: 'Left before the next one is entered', in: { enter: [2, 1, 3], leave: [2, 3, 1] }, breaks: 'A second chamber at the entrance. 2 is left at once, so 1 cannot be behind it, and there is nothing else it could be behind.', catches: ['Allows a second chamber at the entrance'] },
    { name: 'Crossed ways', in: { enter: [1, 2, 3, 4], leave: [3, 1, 4, 2] }, breaks: 'Counting without checking. 1 is left before 2, although 2 was entered after it and not yet left.', catches: ['Does not check whether the lists fit'] },
    { name: 'A third door further back', in: { enter: [5, 3, 1, 2, 4], leave: [1, 2, 4, 3, 5] }, breaks: 'Checking the number of doors only at the entrance. Behind 3 lie 1, 2 and 4 side by side.', catches: ['Accepts a third door'] },
    { name: 'The two last ones exchanged', in: { enter: [4, 2, 1, 3], leave: [1, 3, 4, 2] }, breaks: 'Stopping when all chambers were entered. 4 is left before 2 and would have to wait for it.', catches: ['Does not check whether the lists fit'] },
    { name: 'Two tombs', in: { enter: [1, 2, 3, 4], leave: [2, 1, 4, 3] }, breaks: 'Going in again after everybody has come out. 1 and 2 fit together, and so do 3 and 4, but nothing joins the two halves.', catches: ['Allows a second chamber at the entrance'] },
    { name: 'Just more than the remainder', size: 31, make: (r, n) => notes(r, n, () => 1), want: single, breaks: 'Forgetting the remainder. 30 single doors make 1,073,741,824 plans, a little more than the divisor.', catches: ['try-every-split', 'Returns the number without the remainder'] },
    { name: 'Largest size, one line', size: 50000, make: (r, n) => notes(r, n, () => 1), want: single, breaks: 'Trying both sides of every door. And a recursion of 50,000 calls, one inside the other.', catches: ['try-every-split', 'Returns the number without the remainder'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', want: single, breaks: 'Trying both sides of every single door, with more than 2,000 of them behind each other. And numbers that lose their last digits above 9,007,199,254,740,991.', catches: ['try-every-split', 'Returns the number without the remainder', 'Doubles at every dead end'] },
    { name: 'Largest size, fits nearly', size: 50000, make: (r, n) => spoil(notes(r, n, (k) => r.pick([1, 2, 2]))), want: () => 0, breaks: 'Counting first and never looking at the end of the second list. Only its last two entries are exchanged.', catches: ['Does not check whether the lists fit'] },
    { name: 'Largest size, two halves', size: 50000, make: (r, n) => { const a = notes(r, n >> 1, () => r.pick([1, 2])), b = notes(r, n - (n >> 1), () => r.pick([1, 2])), on = (list) => list.map((x) => x + (n >> 1)); return { enter: [...a.enter, ...on(b.enter)], leave: [...a.leave, ...on(b.leave)] } }, want: () => 0, breaks: 'Two tombs of 25,000 chambers, one list behind the other. Everything fits until you stand outside in the middle of the lists.', catches: ['Allows a second chamber at the entrance'] },
    { name: 'Largest size, one door too many', size: 50000, make: (r, n) => notes(r, n, (k) => (k === (n >> 2) ? 3 : 2)), want: () => 0, breaks: 'Believing that lists which can be played through always fit. One chamber in the middle has three doors.', catches: ['Accepts a third door'] },
  ],
  random(r, n = r.int(1, 8)) {
    // Hundreds of levels: every chamber with one door doubles the work of whoever tries both sides.
    if (n > 8) return notes(r, n, () => r.pick([0, 1, 1, 1, 2]))
    const kind = r.int(0, 99), lists = notes(r, n, () => r.pick(kind < 12 ? [0, 1, 2, 3, 3] : [0, 1, 1, 2, 2]))
    if (kind < 85 || n < 2) return lists
    const leave = [...lists.leave], i = r.int(0, n - 2)
    ;[leave[i], leave[i + 1]] = [leave[i + 1], leave[i]]
    return { enter: lists.enter, leave }
  },
  worst: (n) => ({ enter: range(1, n + 1), leave: range(1, n + 1).reverse() }),

  approaches: [
    {
      id: 'try-every-split',
      name: 'Try how many chambers lie behind the left door',
      time: 'O(2ⁿ)', space: 'O(n)', growth: false,
      cost: 'Behind a single door both sides fit, so everything further back is counted twice. 40 such doors in a row mean more than a trillion calls.',
      idea: [
        'Take a part of the tomb: a piece of the first list and a piece of the second, equally long. The first chamber entered must be the last one left. If not, no plan fits this part.',
        'The chambers that remain are divided between the left and the right door. In both lists those behind the left door come first. Try every number for them, from none to all, and let the function count the plans for both parts.',
        'Every plan for the left fits every plan for the right, so multiply. Add up the results of all divisions.',
      ],
      right: 'Each plan has a certain number of chambers behind the left door, so it is counted for exactly one division. Both explorers finish the left part before they touch the right one. That is why each of the two parts is one piece in both lists, and why the lists of the parts tell everything about them.',
      use: 'For lists of about 20 chambers, or to check a faster way.',
      views: { enter: { type: 'row', label: 'enter, the part looked at is framed' }, leave: { type: 'row', label: 'leave' } },
      *steps({ enter, leave }) {
        const draw = (at, say, a, b, size, tone = {}, vars = {}) => ({ at, say, vars, enter: { cells: enter, tone: tone.enter ?? {}, span: size ? { part: [a, a + size - 1, 'now'] } : {} }, leave: { cells: leave, tone: tone.leave ?? {}, span: size ? { part: [b, b + size - 1, 'now'] } : {} } })
        function* count(a, b, size, right = false) {
          if (!size) return 1
          const x = enter[a], last = leave[b + size - 1]
          if (x !== last) {
            if (right || size === enter.length) yield draw('misfit', `${right ? 'Behind the right door' : 'Here'} ${x} would be entered first, but ${last} is left last. No plan fits${right ? ' this division' : ''}.`, a, b, size, { enter: { bad: [a] }, leave: { bad: [b + size - 1] } })
            return 0
          }
          const marks = { enter: { good: [a] }, leave: { good: [b + size - 1] } }
          yield draw('front', size === 1 ? `${x} is alone in this part. One plan.` : `${x} is entered first and left last, so it is in front. ${size === 2 ? 'One chamber remains' : `${size - 1} chambers remain`} for its two doors.`, a, b, size, marks, { first: x })
          if (size === 1) return 1
          const fits = []
          let plans = 0
          for (let left = 0; left < size; left++) {
            const one = yield* count(a + 1, b, left)
            if (!one) continue
            const two = yield* count(a + 1 + left, b + left, size - 1 - left, left > 0)
            if (!two) continue
            plans += one * two
            fits.push(`${left} + ${size - 1 - left}`)
          }
          yield draw('sum', fits.length ? `Back at ${x}: ${fits.length === 1 ? `only the division ${fits[0]} fits` : `${fits.join(' and ')} both fit`}. That makes ${plansOf(plans)}.` : `Back at ${x}: no division fits, so 0 plans.`, a, b, size, marks, { first: x, plans })
          return plans
        }
        return yield* count(0, 0, enter.length)
      },
      code: {
        python: `
def count_plans(enter, leave):
    def count(a, b, size):
        if size == 0:
            return 1
        if enter[a] != leave[b + size - 1]:
            return 0                                                  #@ misfit
        if size == 1:                                                 #@ front
            return 1
        plans = 0
        for left in range(size):
            one = count(a + 1, b, left)
            if one > 0:
                plans += one * count(a + 1 + left, b + left, size - 1 - left)
        return plans % 1_000_000_007                                  #@ sum

    return count(0, 0, len(enter))
`,
        js: `
function countPlans(enter, leave) {
  function count(a, b, size) {
    if (size === 0) return 1;
    if (enter[a] !== leave[b + size - 1]) return 0;                   //@ misfit
    if (size === 1) return 1;                                         //@ front
    let plans = 0n;
    for (let left = 0; left < size; left++) {
      const one = count(a + 1, b, left);
      if (one === 0) continue;
      plans += BigInt(one) * BigInt(count(a + 1 + left, b + left, size - 1 - left));
    }
    return Number(plans % 1000000007n);                               //@ sum
  }
  return count(0, 0, enter.length);
}
`,
        java: `
class Solution {
  static int countPlans(int[] enter, int[] leave) {
    return (int) count(enter, leave, 0, 0, enter.length);
  }

  static long count(int[] enter, int[] leave, int a, int b, int size) {
    if (size == 0) return 1;
    if (enter[a] != leave[b + size - 1]) return 0;                    //@ misfit
    if (size == 1) return 1;                                          //@ front
    long plans = 0;
    for (int left = 0; left < size; left++) {
      long one = count(enter, leave, a + 1, b, left);
      if (one == 0) continue;
      plans += one * count(enter, leave, a + 1 + left, b + left, size - 1 - left);
      plans %= 1_000_000_007;
    }
    return plans;                                                     //@ sum
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

using Notes = vector<int>;

long long countPart(const Notes& enter, const Notes& leave, int a, int b, int size) {
  if (size == 0) return 1;
  if (enter[a] != leave[b + size - 1]) return 0;                      //@ misfit
  if (size == 1) return 1;                                            //@ front
  long long plans = 0;
  for (int left = 0; left < size; left++) {
    long long one = countPart(enter, leave, a + 1, b, left);
    if (one == 0) continue;
    plans += one * countPart(enter, leave, a + 1 + left, b + left, size - 1 - left);
    plans %= 1000000007;
  }
  return plans;                                                       //@ sum
}

int countPlans(const vector<int>& enter, const vector<int>& leave) {
  return countPart(enter, leave, 0, 0, enter.size());
}
`,
      },
    },
    {
      id: 'look-up-the-next-chamber',
      name: 'Look up where the next chamber is left',
      time: 'O(n)', space: 'O(n)',
      cost: 'Every chamber is at the front of one part, and a part needs one look into a table. The table of places is filled once.',
      idea: [
        'You do not have to try how many chambers lie behind the first door. The chamber entered second is the first one behind it, and it is the last one left there. So its place in `leave` tells where this part ends.',
        'If chambers remain after that, they lie behind the right door, and the part before them behind the left one. There is no choice. If none remain, there is only one door, and that one can be on either side: twice as many plans.',
        'Write the place of each chamber in `leave` into a table, so that each look takes one step. Keep the parts that are not done yet on a stack.',
      ],
      right: 'The place of the second chamber gives the only possible size of the part behind the first door, so nothing is left out. Each part is checked in front: the chamber entered first must be left last. If all parts pass, every place of both lists has been compared, and the plan found has exactly these lists. The choices at single doors do not influence each other, so they multiply.',
      use: 'When you want the plan itself as well. The parts tell which chamber lies behind which.',
      views: { enter: { type: 'row', label: 'enter' }, leave: { type: 'row', label: 'leave' }, plan: { type: 'tree', label: 'the plan, one below: side unknown' } },
      *steps({ enter, leave }) {
        const n = enter.length, place = {}, kids = enter.map(() => []), seen = [], alone = []
        leave.forEach((x, i) => { place[x] = i })
        const draw = (at, say, span = {}, tone = {}, vars = {}, look = {}) => ({ at, say, vars, enter: { cells: enter, span: span.enter ?? {}, tone: tone.enter ?? {} }, leave: { cells: leave, span: span.leave ?? {}, tone: tone.leave ?? {} }, plan: { cells: enter, kids: kids.map((k) => [...k]), root: 0, tone: look } })
        let plans = 1
        yield draw('begin', 'Write down for each chamber at which place of the second list it stands, counted from 0. One part waits: everything.', {}, {}, { plans })
        const parts = [[0, 0, n]]
        while (parts.length) {
          const [a, b, size] = parts.pop(), x = enter[a], last = leave[b + size - 1]
          seen.push(a)
          const whole = { enter: { part: [a, a + size - 1, 'now'] }, leave: { part: [b, b + size - 1, 'now'] } }
          if (x !== last) { yield draw('misfit', `In this part ${x} is entered first, but ${last} is left last. No plan fits: 0.`, whole, { enter: { bad: [a] }, leave: { bad: [b + size - 1] } }, { plans }, { bad: [a] }); return 0 }
          if (size === 1) { yield draw('front', `${x} is alone in its part, no doors.`, whole, { enter: { good: [a] }, leave: { good: [b] } }, { plans }, { now: [a] }); continue }
          const next = enter[a + 1], first = place[next] - b + 1
          if (first < 1 || first >= size) { yield draw('outside', `Right behind ${x} comes ${next}, but it is left at place ${place[next]}, counted from 0, and that is outside of this part. No plan fits: 0.`, whole, { enter: { bad: [a + 1] }, leave: { bad: [place[next]] } }, { plans }, { bad: [a] }); return 0 }
          const two = first < size - 1
          kids[a] = two ? [a + 1, a + 1 + first] : [a + 1]
          if (!two) { plans = (plans * 2) % MOD; alone.push(a) }
          const span = { enter: { left: [a + 1, a + first, two ? 'pair' : 'good'], ...(two ? { right: [a + 1 + first, a + size - 1, 'kept'] } : {}) }, leave: { left: [b, b + first - 1, two ? 'pair' : 'good'], ...(two ? { right: [b + first, b + size - 2, 'kept'] } : {}) } }
          if (!two) for (const k of ['enter', 'leave']) { span[k] = { 'either side': span[k].left } }
          yield draw(two ? ['front', 'next', 'two'] : ['front', 'next', 'one'], `In front is ${x}. The next one, ${next}, is left at place ${place[next]}, counted from 0${two ? `, so ${first === 1 ? 'only it lies' : `${first} chambers lie`} behind the first door and ${size - 1 - first} behind the second.` : '. Nothing remains after it: one door, on either side. Twice as many plans.'}`, span, { enter: { now: [a] }, leave: { now: [b + size - 1] } }, { plans }, { now: [a], kept: seen.slice(0, -1) })
          if (two) parts.push([a + 1 + first, b + first, size - 1 - first])
          parts.push([a + 1, b, first])
        }
        yield draw('end', `All parts fit. ${alone.length === 1 ? 'One chamber has' : `${alone.length} chambers have`} a single door, so there are ${plansOf(plans)}.`, {}, {}, { plans }, { good: alone })
        return plans
      },
      code: {
        python: `
def count_plans(enter, leave):
    place = {chamber: i for i, chamber in enumerate(leave)}           #@ begin
    plans = 1
    parts = [(0, 0, len(enter))]                                      #@ begin
    while parts:
        a, b, size = parts.pop()
        if enter[a] != leave[b + size - 1]:                           #@ front
            return 0                                                  #@ misfit
        if size == 1:
            continue
        first = place[enter[a + 1]] - b + 1                           #@ next
        if first < 1 or first >= size:
            return 0                                                  #@ outside
        if first == size - 1:
            plans = plans * 2 % 1_000_000_007                         #@ one
        else:
            parts.append((a + 1 + first, b + first, size - 1 - first))    #@ two
        parts.append((a + 1, b, first))
    return plans                                                      #@ end
`,
        js: `
function countPlans(enter, leave) {
  const place = new Map(leave.map((chamber, i) => [chamber, i]));     //@ begin
  let plans = 1;
  const parts = [[0, 0, enter.length]];                               //@ begin
  while (parts.length > 0) {
    const [a, b, size] = parts.pop();
    if (enter[a] !== leave[b + size - 1]) {                           //@ front
      return 0;                                                       //@ misfit
    }
    if (size === 1) continue;
    const first = place.get(enter[a + 1]) - b + 1;                    //@ next
    if (first < 1 || first >= size) {
      return 0;                                                       //@ outside
    }
    if (first === size - 1) {
      plans = (plans * 2) % 1000000007;                               //@ one
    } else {
      parts.push([a + 1 + first, b + first, size - 1 - first]);       //@ two
    }
    parts.push([a + 1, b, first]);
  }
  return plans;                                                       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countPlans(int[] enter, int[] leave) {
    int n = enter.length;
    int[] place = new int[n + 1];
    for (int i = 0; i < n; i++) place[leave[i]] = i;                  //@ begin
    int plans = 1;
    Deque<int[]> parts = new ArrayDeque<>();
    parts.push(new int[] {0, 0, n});                                  //@ begin
    while (!parts.isEmpty()) {
      int[] part = parts.pop();
      int a = part[0], b = part[1], size = part[2];
      if (enter[a] != leave[b + size - 1]) {                          //@ front
        return 0;                                                     //@ misfit
      }
      if (size == 1) continue;
      int first = place[enter[a + 1]] - b + 1;                        //@ next
      if (first < 1 || first >= size) {
        return 0;                                                     //@ outside
      }
      if (first == size - 1) {
        plans = (int) (plans * 2L % 1_000_000_007);                   //@ one
      } else {
        parts.push(new int[] {a + 1 + first, b + first, size - 1 - first});   //@ two
      }
      parts.push(new int[] {a + 1, b, first});
    }
    return plans;                                                     //@ end
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

int countPlans(const vector<int>& enter, const vector<int>& leave) {
  const int n = enter.size();
  vector<int> place(n + 1);
  for (int i = 0; i < n; i++) place[leave[i]] = i;                    //@ begin
  long long plans = 1;
  vector<array<int, 3>> parts = {{0, 0, n}};                          //@ begin
  while (!parts.empty()) {
    auto [a, b, size] = parts.back();
    parts.pop_back();
    if (enter[a] != leave[b + size - 1]) {                            //@ front
      return 0;                                                       //@ misfit
    }
    if (size == 1) continue;
    int first = place[enter[a + 1]] - b + 1;                          //@ next
    if (first < 1 || first >= size) {
      return 0;                                                       //@ outside
    }
    if (first == size - 1) {
      plans = plans * 2 % 1000000007;                                 //@ one
    } else {
      parts.push_back({a + 1 + first, b + first, size - 1 - first});  //@ two
    }
    parts.push_back({a + 1, b, first});
  }
  return plans;                                                       //@ end
}
`,
      },
    },
    {
      id: 'walk-along-both-lists',
      name: 'Walk through the tomb with both lists',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each chamber is entered once and left once, and both take one step. Besides the list of chambers you are in, only a counter per chamber is needed.',
      idea: [
        'Play the visit. Enter the chambers in the order of the first list and keep a stack of those you are in at the moment. A new chamber lies behind the one on top of the stack, so count one door there.',
        'After each entry look at the second list. If the chamber on top is the next one to be left, leave it, and look again. You have no choice: if you went further in first, the next chamber to be left would be stuck below others.',
        'In the end you must be outside again, and nobody may have counted three doors. Then the plan is known except for the sides: for each chamber with exactly one door there are two.',
      ],
      right: 'The walk finds for every chamber the one in front of it, and there is no other way to play both lists. So all plans that fit have the same chambers behind each other, in the same order. With two doors the order says which one is on the left. With a single door nothing says it, and both explorers would have written the same. Each such chamber doubles the number.',
      use: 'The shortest way, and it needs no table of places. It also works when the chambers can have any number of doors and you only want to know whether the lists fit.',
      views: { enter: { type: 'row', label: 'enter' }, leave: { type: 'row', label: 'leave' }, inside: { type: 'row', label: 'stack: chambers you are in', index: false }, plan: { type: 'tree', label: 'the plan, below: number of doors' } },
      *steps({ enter, leave }) {
        const n = enter.length, above = [], doors = enter.map(() => 0), inside = []
        let gone = 0
        const draw = (at, say, i, more = {}) => {
          const p = sketch(enter, above, i), notesBelow = Object.fromEntries(p.cells.map((_, k) => [k, doors[k]]))
          return { at, say, vars: more.vars ?? {}, enter: { cells: enter, at: i && i <= n && !more.end ? { in: i - 1 } : {}, tone: { kept: range(0, i) } }, leave: { cells: leave, at: gone < n && !more.end ? { out: gone } : {}, tone: { kept: range(0, gone), ...(more.fresh ? { now: more.fresh, kept: range(0, more.fresh[0]) } : {}) } }, inside: { cells: inside.map((k) => enter[k]), tone: more.top ? { now: [inside.length - 1] } : {} }, plan: { ...p, notes: notesBelow, tone: more.look ?? { now: inside } } }
        }
        for (let i = 0; i < n; i++) {
          if (!inside.length && i) { yield draw('second', `${enter[i]} is entered next, but everybody is outside again. There is only one entrance: no plan fits, 0.`, i, { look: {} }); return 0 }
          const front = inside.at(-1)
          above[i] = front ?? -1
          if (front !== undefined) doors[front]++
          inside.push(i)
          const goes = enter[i] === leave[gone]
          yield draw(i ? ['door', 'enter'] : 'enter', `Enter ${enter[i]}${i ? `, through a door of ${enter[front]}` : ', the chamber at the entrance'}. ${goes ? 'It is also the next one to be left.' : `The next one to be left is ${leave[gone]}, so go further in.`}`, i + 1, { top: true, look: { kept: range(0, i + 1).filter((k) => !inside.includes(k)), now: inside } })
          const from = gone
          while (inside.length && enter[inside.at(-1)] === leave[gone]) { inside.pop(); gone++ }
          if (gone > from) yield draw('leave', `Leave ${and(leave.slice(from, gone))}. ${inside.length ? `You are back in ${enter[inside.at(-1)]}, and the next one to be left is ${leave[gone]}.` : 'You are outside.'}`, i + 1, { fresh: range(from, gone), look: { kept: range(0, i + 1).filter((k) => !inside.includes(k)), now: inside } })
        }
        if (inside.length) { yield draw('misfit', `All were entered, but you are stuck: ${leave[gone]} should be left, and you are in ${enter[inside.at(-1)]}. No plan fits: 0.`, n, { look: { bad: inside } }); return 0 }
        const many = range(0, n).filter((k) => doors[k] > 2)
        if (many.length) { yield draw('misfit', `${enter[many[0]]} would need ${doors[many[0]]} doors. No plan fits: 0.`, n, { look: { bad: many }, end: true }); return 0 }
        const one = range(0, n).filter((k) => doors[k] === 1), plans = one.reduce((p) => (p * 2) % MOD, 1)
        yield draw(one.length ? ['double', 'end'] : 'end', one.length ? `${and(one.map((k) => enter[k]))} ${one.length === 1 ? 'has' : 'have'} one door${one.length === 1 ? '' : ' each'}, on the left or on the right. ${one.length > 1 ? `${one.map(() => 2).join(' · ')} = ${plans} plans.` : '2 plans.'}` : 'No chamber has a single door, so nothing is open. One plan.', n, { look: { good: one }, end: true, vars: { plans } })
        return plans
      },
      code: {
        python: `
def count_plans(enter, leave):
    doors = [0] * (len(enter) + 1)
    inside, gone = [], 0
    for chamber in enter:
        if inside:
            doors[inside[-1]] += 1                     #@ door
        elif gone > 0:
            return 0                                   #@ second
        inside.append(chamber)                         #@ enter
        while inside and inside[-1] == leave[gone]:
            inside.pop()                               #@ leave
            gone += 1                                  #@ leave
    if inside or max(doors) > 2:
        return 0                                       #@ misfit
    plans = 1
    for count in doors:
        if count == 1:
            plans = plans * 2 % 1_000_000_007          #@ double
    return plans                                       #@ end
`,
        js: `
function countPlans(enter, leave) {
  const doors = new Array(enter.length + 1).fill(0), inside = [];
  let gone = 0;
  for (const chamber of enter) {
    if (inside.length > 0) {
      doors[inside[inside.length - 1]]++;              //@ door
    } else if (gone > 0) {
      return 0;                                        //@ second
    }
    inside.push(chamber);                              //@ enter
    while (inside.length > 0 && inside[inside.length - 1] === leave[gone]) {
      inside.pop();                                    //@ leave
      gone++;                                          //@ leave
    }
  }
  if (inside.length > 0 || doors.some((count) => count > 2)) {
    return 0;                                          //@ misfit
  }
  let plans = 1;
  for (const count of doors) {
    if (count === 1) plans = (plans * 2) % 1000000007; //@ double
  }
  return plans;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countPlans(int[] enter, int[] leave) {
    int[] doors = new int[enter.length + 1];
    Deque<Integer> inside = new ArrayDeque<>();
    int gone = 0;
    for (int chamber : enter) {
      if (!inside.isEmpty()) {
        doors[inside.peek()]++;                        //@ door
      } else if (gone > 0) {
        return 0;                                      //@ second
      }
      inside.push(chamber);                            //@ enter
      while (!inside.isEmpty() && inside.peek() == leave[gone]) {
        inside.pop();                                  //@ leave
        gone++;                                        //@ leave
      }
    }
    if (!inside.isEmpty() || Arrays.stream(doors).max().getAsInt() > 2) {
      return 0;                                        //@ misfit
    }
    long plans = 1;
    for (int count : doors) {
      if (count == 1) plans = plans * 2 % 1_000_000_007;   //@ double
    }
    return (int) plans;                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int countPlans(const vector<int>& enter, const vector<int>& leave) {
  vector<int> doors(enter.size() + 1), inside;
  size_t gone = 0;
  for (int chamber : enter) {
    if (!inside.empty()) {
      doors[inside.back()]++;                          //@ door
    } else if (gone > 0) {
      return 0;                                        //@ second
    }
    inside.push_back(chamber);                         //@ enter
    while (!inside.empty() && inside.back() == leave[gone]) {
      inside.pop_back();                               //@ leave
      gone++;                                          //@ leave
    }
  }
  if (!inside.empty() || *max_element(doors.begin(), doors.end()) > 2) {
    return 0;                                          //@ misfit
  }
  long long plans = 1;
  for (int count : doors) {
    if (count == 1) plans = plans * 2 % 1000000007;    //@ double
  }
  return plans;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Returns one plan',
      js: `
function countPlans(enter, leave) {
  const doors = {}, inside = [];
  let gone = 0;
  for (const x of enter) {
    if (inside.length) doors[inside.at(-1)] = (doors[inside.at(-1)] ?? 0) + 1;
    else if (gone) return 0;
    inside.push(x);
    while (inside.length && inside.at(-1) === leave[gone]) { inside.pop(); gone++; }
  }
  return inside.length || Object.values(doors).some((d) => d > 2) ? 0 : 1;
}
`,
    },
    {
      name: 'Does not check whether the lists fit',
      js: `
function countPlans(enter, leave) {
  const place = new Map(leave.map((x, i) => [x, i]));
  let plans = 1;
  for (let i = 1; i < enter.length; i++) if (place.get(enter[i]) === place.get(enter[i - 1]) - 1) plans = (plans * 2) % 1000000007;
  return plans;
}
`,
    },
    {
      name: 'Accepts a third door',
      js: `
function countPlans(enter, leave) {
  const doors = {}, inside = [];
  let gone = 0, plans = 1;
  for (const x of enter) {
    if (inside.length) doors[inside.at(-1)] = (doors[inside.at(-1)] ?? 0) + 1;
    else if (gone) return 0;
    inside.push(x);
    while (inside.length && inside.at(-1) === leave[gone]) { inside.pop(); gone++; }
  }
  if (inside.length) return 0;
  for (const d of Object.values(doors)) if (d === 1) plans = (plans * 2) % 1000000007;
  return plans;
}
`,
    },
    {
      name: 'Allows a second chamber at the entrance',
      js: `
function countPlans(enter, leave) {
  const doors = {}, inside = [];
  let gone = 0, plans = 1;
  for (const x of enter) {
    if (inside.length) doors[inside.at(-1)] = (doors[inside.at(-1)] ?? 0) + 1;
    inside.push(x);
    while (inside.length && inside.at(-1) === leave[gone]) { inside.pop(); gone++; }
  }
  if (inside.length || Object.values(doors).some((d) => d > 2)) return 0;
  for (const d of Object.values(doors)) if (d === 1) plans = (plans * 2) % 1000000007;
  return plans;
}
`,
    },
    {
      name: 'Doubles at every dead end',
      js: `
function countPlans(enter, leave) {
  const doors = {}, inside = [];
  let gone = 0, plans = 1;
  for (const x of enter) {
    if (inside.length) doors[inside.at(-1)] = (doors[inside.at(-1)] ?? 0) + 1;
    else if (gone) return 0;
    inside.push(x);
    while (inside.length && inside.at(-1) === leave[gone]) { inside.pop(); gone++; }
  }
  if (inside.length || Object.values(doors).some((d) => d > 2)) return 0;
  for (const x of enter) if (!doors[x]) plans = (plans * 2) % 1000000007;
  return plans;
}
`,
    },
    {
      name: 'Returns the number without the remainder',
      js: `
function countPlans(enter, leave) {
  const doors = {}, inside = [];
  let gone = 0;
  for (const x of enter) {
    if (inside.length) doors[inside.at(-1)] = (doors[inside.at(-1)] ?? 0) + 1;
    else if (gone) return 0;
    inside.push(x);
    while (inside.length && inside.at(-1) === leave[gone]) { inside.pop(); gone++; }
  }
  if (inside.length || Object.values(doors).some((d) => d > 2)) return 0;
  return 2 ** Object.values(doors).filter((d) => d === 1).length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Believing that two walks give one tree', text: 'That is true if one of the walks reads a node between its branches. Here one list has the node before them and the other one after them, and with a single door both look the same for left and right.', wrong: 'Returns one plan', shows: { enter: [3, 6, 1, 5, 2, 4], leave: [4, 2, 5, 1, 6, 3] } },
    { title: 'Counting neighbours without a check', text: 'Chambers with one door can be seen directly: the two stand next to each other in both lists, the other way round. That only holds if the lists fit at all. Otherwise you count something that does not exist.', wrong: 'Does not check whether the lists fit', shows: { enter: [1, 2, 3, 4], leave: [3, 1, 4, 2] } },
    { title: 'Forgetting that there are only two doors', text: 'Both lists can be played through without getting stuck, and still no plan fits, because three chambers lie side by side behind one. Count the doors and compare with two.', wrong: 'Accepts a third door', shows: { enter: [5, 3, 1, 2, 4], leave: [1, 2, 4, 3, 5] } },
    { title: 'Leaving the tomb and going in again', text: 'If the stack is empty before all chambers were entered, the next one has nothing in front of it. Then there would be two tombs.', wrong: 'Allows a second chamber at the entrance', shows: { enter: [2, 1, 3], leave: [2, 3, 1] } },
  ],
  questions: [
    { q: 'What are these two walks called?', a: 'The first one is the preorder of the tree, the second one the postorder. A third one, the inorder, reads a node between its left and its right branch. Together with either of the others it fixes the tree, if no value occurs twice.' },
    { q: 'Why can the answer never be 0 by accident, because of the remainder?', a: '1,000,000,007 is a prime number, and a power of two has no other prime factor than 2. So it is never a multiple of it, and 0 always means that no plan fits.' },
    { q: 'How do I build one of the plans?', a: 'In the walk with the stack you know the chamber in front of each new one. Put the first one you find there behind the left door and the second one behind the right door. Single ones then always stand on the left, which is one of the plans.' },
    { q: 'What if a number may occur twice?', a: 'Then the walk has choices: a chamber on top that equals the next one to be left could also be another one with the same number. You would have to count over all divisions, with a table for pieces of both lists.' },
  ],
  related: ['rebuild-a-tree-from-two-walks', 'preorder-walk-of-a-tree', 'postorder-walk-without-recursion'],
}
