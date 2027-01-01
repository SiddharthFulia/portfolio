const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const shiftsOf = (shifts) => shifts.map(([from, to], i) => ({ from, to, name: NAMES[i] ?? `${i}` }))
const barsOf = (list) => list.map(({ from, to, name }) => [from, to, `${name}: ${from} – ${to}`])
const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

export default {
  rank: 534,
  title: 'Cover a line with few pieces',
  known: ['interval covering'],
  also: ['minimum number of taps to water a garden', 'video stitching', 'minimum segments to cover a range'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting', 'dynamic programming'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Each piece covers a fixed part of a line. Find out how few of them leave no gap from the beginning to the end.',

  task: [
    'A campfire has to be watched from hour 0 to hour `until`. Helpers have offered `shifts`, each a pair `[from, to]` with `from < to`. A helper stays for the whole shift or does not come at all, and the times are fixed.',
    'Return the smallest number of helpers with whom somebody is at the fire at every moment. One may leave at the very moment when the next one comes. Two at the same time are allowed, and so is staying longer than `until`. If a gap is left even with all helpers, return `-1`.',
  ],
  call: {
    name: 'fewestShifts',
    takes: {
      shifts: { type: 'int[][]', label: 'Shifts', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 },
      until: { type: 'int', label: 'Until', min: 1, max: 1000000, most: 60 },
    },
    gives: 'int',
    valid({ shifts }) {
      const odd = shifts.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no shift. Write two numbers, the smaller one first.`
    },
  },
  examples: [
    { in: { shifts: [[2, 8], [0, 3], [4, 5], [0, 1], [3, 10], [10, 11], [8, 13]], until: 12 }, out: 3, why: '0 to 3, 3 to 10 and 8 to 13 leave no gap. No two of the shifts reach from 0 to 12.' },
    { in: { shifts: [[0, 4], [5, 9], [1, 3]], until: 8 }, out: -1, why: 'Between 4 and 5 nobody is there, even if all three come.' },
    { in: { shifts: [[0, 5], [3, 6], [5, 9]], until: 9 }, out: 2, why: 'The first one leaves at 5 and the last one comes at 5. That is no gap.' },
  ],
  limits: [
    { is: '0 to 20,000 shifts', so: 'With 40 of them there are a trillion selections. Comparing each two is 200 million looks, sorting about 300,000.' },
    { is: 'Hours from 0 to 1,000,000, `until` is never 0', so: 'A long night. Going through it hour by hour is not needed, only the ends of the shifts matter.' },
  ],
  hints: [
    'Somebody has to be there at hour 0. Which shifts come into question for that, and what else do you want from the one you take?',
    'Say the fire is watched up to hour 3. Every shift that begins by then can take over. Is there one among them that is at least as good as each of the others, whatever comes later?',
    'Take the one that lasts longest, and ask the same question again at its end. In the order of their beginnings you have to look at each shift only once.',
  ],
  asks: {
    views: { shifts: { type: 'intervals', label: 'offered shifts' } },
    *steps({ shifts, until }) {
      const draw = (say, tone = {}) => ({ say, vars: { until }, shifts: { bars: barsOf(shiftsOf(shifts)), tone } })
      yield draw('Seven helpers have offered a shift. Somebody has to be at the fire from hour 0 to hour 12.')
      yield draw('B, C and F do not work: between 3 and 4 nobody is there, and again between 5 and 10.', { bad: [1, 2, 5] })
      yield draw('B, A and G work. Two at the same time are fine, and G may stay until 13. What counts is that there is no gap.', { good: [0, 1, 6] })
      yield draw('B and E fit together without a gap too, because E comes at 3, just when B leaves.', { good: [1, 4] })
      yield draw('With all seven there is no gap either, but that is not asked for. As few helpers as possible should come.', { bad: [0, 1, 2, 3, 4, 5, 6] })
      yield draw('Three are enough here and two are not. So the answer is 3. If a gap were left even with all of them, it would be -1.', { good: [1, 4, 6], gone: [0, 2, 3, 5] })
    },
  },
  cases: [
    { name: 'Nobody has offered anything', in: { shifts: [], until: 5 } },
    { name: 'One helper for the whole night', in: { shifts: [[2, 4], [0, 7], [4, 7]], until: 7 } },
    { name: 'Nobody at the beginning', in: { shifts: [[1, 6], [3, 9]], until: 9 } },
    { name: 'Nobody at the end', in: { shifts: [[0, 3], [2, 6], [1, 5]], until: 7 } },
    { name: 'The longest one is of no use', in: { shifts: [[1, 6], [0, 4], [4, 8]], until: 8 } },
    { name: 'Each one goes on a little further', in: { shifts: [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6]], until: 6 } },
    { name: 'Everybody offers the same', in: { shifts: [[0, 6], [0, 6], [0, 6]], until: 6 } },
    { name: 'More shifts after the end', in: { shifts: [[0, 5], [4, 7], [7, 9], [9, 12]], until: 6 } },
    { name: 'The largest hours', in: { shifts: [[999999, 1000000], [0, 500000], [400000, 999999], [500001, 1000000]], until: 1000000 } },
    { name: 'The shortest line', in: { shifts: [[0, 1]], until: 1 } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (n) return { shifts: r.list(n, () => { const a = r.int(0, n); return [a, a + r.int(1, 40)] }), until: Math.max(1, Math.floor(n * 0.9)) }
    const until = r.int(4, 12)
    return { shifts: [[0, r.int(1, 4)], ...r.list(r.int(2, 6), () => { const a = r.int(0, until - 1); return [a, a + r.int(1, 6)] })], until }
  },
  worst: (n) => ({ shifts: Array.from({ length: n }, (_, i) => { const a = (i * 7919) % n; return [a, a + 2] }), until: n + 1 }),

  approaches: [
    {
      id: 'fewest-up-to-each-end',
      name: 'Fewest helpers up to each end',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n shifts all shifts that end before it are looked at. Sorting is small compared with that.',
      idea: [
        'Ask a smaller question for each shift: if this one is the **last** to come, how many helpers are needed so that there is no gap up to its end?',
        'A shift that begins at 0 needs nobody before it, so the number is 1. Any other needs a shift that is still running when it begins. Take the best number among those and add one.',
        'Go through the shifts by their ends, then the numbers of all that can come before are known already. The answer is the smallest number among the shifts that last until the end.',
      ],
      right: 'In a plan with as few helpers as possible each one stays longer than the one before, otherwise somebody would be of no use. So the helper before the last ends earlier, and the part of the plan up to there is itself the best one for that shift. Every shift that could stand there is tried.',
      use: 'When the shifts also cost different amounts of money. Then add the price instead of 1, make `none` larger than all prices together, and the same loop finds the cheapest plan.',
      views: { shifts: { type: 'intervals', label: 'shifts, sorted by their ends' }, fewest: { type: 'map', label: 'fewest helpers when this one is the last' } },
      *steps({ shifts, until }) {
        const list = shiftsOf(shifts).sort((x, y) => x.to - y.to), n = list.length, fewest = []
        const draw = (at, say, tone = {}, keys = {}) => ({ at, say, vars: { until }, shifts: { bars: barsOf(list), tone, at: { until } }, fewest: { pairs: fewest.map((f, i) => [list[i].name, f === Infinity ? '–' : f]), tone: keys } })
        yield draw('sort', `Looked for are as few shifts as possible without a gap from 0 to ${until}. Sort them by their ends.`)
        for (let i = 0; i < n; i++) {
          const { name, from } = list[i]
          if (from === 0) {
            fewest.push(1)
            yield draw('first', `${name} begins at 0 and needs nobody before it. So 1 helper covers everything up to ${list[i].to}.`, { now: [i] }, { good: [name] })
            continue
          }
          const before = list.map((_, j) => j).filter((j) => j < i && list[j].to >= from && fewest[j] < Infinity)
          const best = before.reduce((a, j) => (a === null || fewest[j] < fewest[a] ? j : a), null)
          fewest.push(best === null ? Infinity : fewest[best] + 1)
          if (best === null) yield draw('look', `${name} begins at ${from}. No shift before it in this list has a plan that lasts until then, so ${name} cannot be the last one.`, { now: [i] }, { bad: [name] })
          else yield draw(['look', 'better'], `${name} begins at ${from}. ${words(before.map((j) => list[j].name))} ${before.length > 1 ? `last until then. The best of them, ${list[best].name}, needs` : 'lasts until then and needs'} ${fewest[best]}, so ${name} needs ${fewest[i]}.`, { now: [i], pair: before }, { good: [name], pair: before.map((j) => list[j].name) })
        }
        const last = list.map((_, i) => i).filter((i) => list[i].to >= until && fewest[i] < Infinity), best = Math.min(...last.map((i) => fewest[i]))
        if (!last.length) { yield draw('end', `No plan without a gap lasts until ${until}. The answer is -1.`, { gone: list.map((_, i) => i) }); return -1 }
        yield draw(['end', 'least'], `${words(last.map((i) => list[i].name))} ${last.length > 1 ? 'last' : 'lasts'} until ${until}. The smallest number there is ${best}, and that is the answer.`, { good: last }, { good: last.map((i) => list[i].name) })
        return best
      },
      code: {
        python: `
def fewest_shifts(shifts, until):
    shifts = sorted(shifts, key=lambda s: s[1])              #@ sort
    none = len(shifts) + 1
    fewest, best = [], none
    for i, (start, end) in enumerate(shifts):
        count = 1 if start == 0 else none                    #@ first
        for j in range(i):                                   #@ look
            if shifts[j][1] >= start and fewest[j] + 1 < count:  #@ look
                count = fewest[j] + 1                        #@ better
        fewest.append(count)
        if end >= until and count < best:                    #@ end
            best = count                                     #@ least
    return best if best < none else -1                       #@ end
`,
        js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => a[1] - b[1]);    //@ sort
  const none = sorted.length + 1, fewest = [];
  let best = none;
  for (let i = 0; i < sorted.length; i++) {
    const [from, to] = sorted[i];
    let count = from === 0 ? 1 : none;                       //@ first
    for (let j = 0; j < i; j++) {                            //@ look
      if (sorted[j][1] >= from && fewest[j] + 1 < count) {   //@ look
        count = fewest[j] + 1;                               //@ better
      }
    }
    fewest.push(count);
    if (to >= until && count < best) best = count;           //@ end least
  }
  return best < none ? best : -1;                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestShifts(int[][] shifts, int until) {
    int[][] sorted = shifts.clone();
    Arrays.sort(sorted, (a, b) -> a[1] - b[1]);              //@ sort
    int none = sorted.length + 1, best = none;
    int[] fewest = new int[sorted.length];
    for (int i = 0; i < sorted.length; i++) {
      int from = sorted[i][0], to = sorted[i][1];
      int count = from == 0 ? 1 : none;                      //@ first
      for (int j = 0; j < i; j++) {                          //@ look
        if (sorted[j][1] >= from && fewest[j] + 1 < count) { //@ look
          count = fewest[j] + 1;                             //@ better
        }
      }
      fewest[i] = count;
      if (to >= until && count < best) best = count;         //@ end least
    }
    return best < none ? best : -1;                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestShifts(vector<vector<int>> shifts, int until) {
  sort(shifts.begin(), shifts.end(),
       [](const auto& a, const auto& b) { return a[1] < b[1]; });   //@ sort
  int n = shifts.size(), none = n + 1, best = none;
  vector<int> fewest(n);
  for (int i = 0; i < n; i++) {
    int from = shifts[i][0], to = shifts[i][1];
    int count = from == 0 ? 1 : none;                        //@ first
    for (int j = 0; j < i; j++) {                            //@ look
      if (shifts[j][1] >= from && fewest[j] + 1 < count) {   //@ look
        count = fewest[j] + 1;                               //@ better
      }
    }
    fewest[i] = count;
    if (to >= until && count < best) best = count;           //@ end least
  }
  return best < none ? best : -1;                            //@ end
}
`,
      },
    },
    {
      id: 'farthest-reach',
      name: 'Always take the one that lasts longest',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting costs n log n. After that `i` only moves forward, so each shift is looked at once.',
      idea: [
        'Say the fire is watched up to hour `covered`. Whoever comes next has to begin by then. Of all these shifts take the one with the **latest end**. How long it is does not matter, nor when it began.',
        'Its end is the new `covered`, and the same question comes again. If nobody who begins by then stays any longer, there is a gap, and no plan can close it.',
        'Sorted by their beginnings, the shifts that come into question next stand right behind those already looked at.',
      ],
      right: [
        'Take any plan and the helper in it who watches at the hour `covered`. This shift begins by then, so it ends no later than the one we take. Swap the two. The fire is still watched without a gap, because ours lasts at least as long, and the number of helpers has not changed. So taking the latest end can never be regretted.',
        'The same holds at the next hour and at every one after it. Step by step any best plan turns into ours without getting longer.',
      ],
      use: 'The usual way when every piece counts the same: shifts, sprinklers along a lawn, clips that together show a whole match.',
      views: { shifts: { type: 'intervals', label: 'shifts, sorted by their beginnings' } },
      *steps({ shifts, until }) {
        const list = shiftsOf(shifts).sort((x, y) => x.from - y.from), n = list.length, taken = []
        let covered = 0, i = 0
        const left = () => list.map((_, k) => k).filter((k) => k < i && !taken.includes(k))
        const draw = (at, say, tone = {}, reach = null) => ({
          at, say, vars: { covered, taken: taken.length },
          shifts: { bars: barsOf(list), tone: { kept: [...taken], gone: left().filter((k) => !Object.values(tone).flat().includes(k)), ...tone }, at: { covered, ...(reach && { reach }) } },
        })
        yield draw('sort', `Looked for are as few shifts as possible without a gap from 0 to ${until}. Sort them by their beginnings. Nothing is watched yet.`)
        while (covered < until) {
          const first = i
          let best = null
          while (i < n && list[i].from <= covered) { if (list[i].to > covered && (best === null || list[i].to > list[best].to)) best = i; i++ }
          const fresh = list.map((_, k) => k).filter((k) => k >= first && k < i), can = fresh.filter((k) => list[k].to > covered)
          const over = fresh.filter((k) => !can.includes(k))
          if (best === null) {
            yield draw('gap', `The fire is watched up to ${covered}. Nobody who comes by then stays any longer, so there is a gap after ${covered} in every plan. The answer is -1.`, { bad: list.map((_, k) => k).filter((k) => k >= i) })
            return -1
          }
          yield draw('look', `${words(can.map((k) => list[k].name))} ${can.length > 1 ? 'begin' : 'begins'} by ${covered} and ${can.length > 1 ? 'stay' : 'stays'} longer. ${over.length ? `${words(over.map((k) => list[k].name))} ${over.length > 1 ? 'are' : 'is'} over by then. ` : ''}Who should take over?`, { pair: can })
          const reach = list[best].to, second = Math.max(...can.filter((k) => k !== best).map((k) => list[k].to))
          yield draw('look', can.length > 1 && second < reach ? `${list[best].name} lasts until ${reach}, the ${can.length > 2 ? 'others' : 'other'} only until ${second}. Whoever can follow the ${can.length > 2 ? 'others' : 'other'} can follow ${list[best].name} as well. So taking ${list[best].name} is never worse.` : can.length > 1 ? `They end at ${reach} at the latest. ${list[best].name} is as good as any other of them.` : `There is no choice: only ${list[best].name} can take over, until ${reach}.`, { good: [best], gone: [...left(), ...can].filter((k) => k !== best) }, reach)
          covered = reach; taken.push(best)
          yield draw('take', `Take ${list[best].name}. The fire is watched up to ${covered}${covered >= until ? `, and that is enough` : ''}. ${some(taken.length, 'helper')} so far.`)
        }
        yield draw('end', `No gap is left up to ${until}. ${words(taken.map((k) => list[k].name))} ${taken.length > 1 ? 'are' : 'is'} enough, so the answer is ${taken.length}.`, { good: [...taken], kept: [], gone: list.map((_, k) => k).filter((k) => !taken.includes(k)) })
        return taken.length
      },
      code: {
        python: `
def fewest_shifts(shifts, until):
    shifts = sorted(shifts)                              #@ sort
    covered = taken = i = 0
    while covered < until:                               #@ end
        reach = covered
        while i < len(shifts) and shifts[i][0] <= covered:   #@ look
            reach = max(reach, shifts[i][1])             #@ look
            i += 1
        if reach == covered:                             #@ gap
            return -1                                    #@ gap
        covered = reach                                  #@ take
        taken += 1                                       #@ take
    return taken                                         #@ end
`,
        js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);    //@ sort
  let covered = 0, taken = 0, i = 0;
  while (covered < until) {                                  //@ end
    let reach = covered;
    while (i < sorted.length && sorted[i][0] <= covered) {   //@ look
      reach = Math.max(reach, sorted[i][1]);                 //@ look
      i++;
    }
    if (reach === covered) return -1;                        //@ gap
    covered = reach;                                         //@ take
    taken++;                                                 //@ take
  }
  return taken;                                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestShifts(int[][] shifts, int until) {
    int[][] sorted = shifts.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);              //@ sort
    int covered = 0, taken = 0, i = 0;
    while (covered < until) {                                //@ end
      int reach = covered;
      while (i < sorted.length && sorted[i][0] <= covered) { //@ look
        reach = Math.max(reach, sorted[i][1]);               //@ look
        i++;
      }
      if (reach == covered) return -1;                       //@ gap
      covered = reach;                                       //@ take
      taken++;                                               //@ take
    }
    return taken;                                            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestShifts(vector<vector<int>> shifts, int until) {
  sort(shifts.begin(), shifts.end());                        //@ sort
  int covered = 0, taken = 0;
  size_t i = 0;
  while (covered < until) {                                  //@ end
    int reach = covered;
    while (i < shifts.size() && shifts[i][0] <= covered) {   //@ look
      reach = max(reach, shifts[i][1]);                      //@ look
      i++;
    }
    if (reach == covered) return -1;                         //@ gap
    covered = reach;                                         //@ take
    taken++;                                                 //@ take
  }
  return taken;                                              //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the longest shifts first',
      js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => b[1] - b[0] - (a[1] - a[0]));
  let parts = [[0, until]], taken = 0;
  for (const [from, to] of sorted) {
    if (!parts.length) break;
    const rest = [];
    let used = false;
    for (const [a, b] of parts) {
      if (to <= a || from >= b) { rest.push([a, b]); continue; }
      used = true;
      if (a < from) rest.push([a, from]);
      if (to < b) rest.push([to, b]);
    }
    if (used) taken++;
    parts = rest;
  }
  return parts.length ? -1 : taken;
}
`,
    },
    {
      name: 'Takes everybody who stays a little longer',
      js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let covered = 0, taken = 0;
  for (const [from, to] of sorted) {
    if (covered >= until) break;
    if (from > covered) return -1;
    if (to > covered) { covered = to; taken++; }
  }
  return covered >= until ? taken : -1;
}
`,
    },
    {
      name: 'Does not look whether a gap is left',
      js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let covered = 0, taken = 0, i = 0;
  while (covered < until && i < sorted.length) {
    let reach = Math.max(covered, sorted[i][1]);
    while (i < sorted.length && sorted[i][0] <= covered) reach = Math.max(reach, sorted[i++][1]);
    if (reach === covered) continue;
    covered = reach;
    taken++;
  }
  return covered < until ? -1 : taken;
}
`,
    },
    {
      name: 'Wants the next one to come before the last one leaves',
      js: `
function fewestShifts(shifts, until) {
  const sorted = [...shifts].sort((a, b) => a[0] - b[0]);
  let covered = 0, taken = 0, i = 0;
  while (covered < until) {
    let reach = covered;
    while (i < sorted.length && (sorted[i][0] < covered || sorted[i][0] === 0)) reach = Math.max(reach, sorted[i++][1]);
    if (reach === covered) return -1;
    covered = reach;
    taken++;
  }
  return taken;
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the longest shift first', text: 'A long shift can lie so badly that both sides still have to be filled. With 1 to 6, 0 to 4 and 4 to 8 the longest is of no use at all: the other two cover everything. What counts is how far a shift goes on from here, not how long it is.', wrong: 'Takes the longest shifts first', shows: { shifts: [[1, 6], [0, 4], [4, 8]], until: 8 } },
    { title: 'Taking everybody who stays a little longer', text: 'Going through the sorted list and taking whoever adds something gives a plan without gaps, but not a small one. Look at **all** who begin in time, and take only the last to leave.', wrong: 'Takes everybody who stays a little longer', shows: { shifts: [[0, 2], [0, 3], [1, 6]], until: 6 } },
    { title: 'Not looking for gaps', text: 'After each round ask whether `reach` has grown. If it has not, nobody can take over. Code that then goes on with the next shift in the list jumps across the gap and gives a number where -1 is right.', wrong: 'Does not look whether a gap is left', shows: { shifts: [[0, 4], [5, 9]], until: 9 } },
    { title: 'Asking for an overlap', text: 'Here one helper may come just when the other leaves, so the test is `from <= covered`. If the pieces were whole days, from day 3 to day 5, a piece that begins on day 6 would do as well, and the test would be `from <= covered + 1`.', wrong: 'Wants the next one to come before the last one leaves', shows: { shifts: [[0, 5], [5, 9]], until: 9 } },
  ],
  questions: [
    { q: 'Why does the latest end win, and not the latest beginning?', a: 'When a shift began no longer matters once the fire is watched up to that point. All that is left of a shift is how far it goes on from there. So among those who come in time only the ends have to be compared.' },
    { q: 'How do I get the helpers themselves?', a: 'Remember not only the farthest end but also whose it is, and put that name into a list each time you take one. Other plans may have the same number, so there can be more than one right list.' },
    { q: 'What does it have to do with jumping along a list?', a: 'It is the same thing. Note for each hour the latest end of the shifts that begin there. From each hour you can then jump that far, and the fewest helpers are the fewest jumps. Where the hours are few, this also saves the sorting.' },
    { q: 'What if the shifts cost different amounts?', a: 'Then the last to leave may be too expensive, and the swap in the proof does not hold any more. Work out the cheapest plan up to each end instead, as in the first solution.' },
    { q: 'What if two people should be there at every moment?', a: 'Keep the two latest ends of the chosen helpers. Whenever the earlier one runs out, somebody new has to come, and again the one who lasts longest among those who have begun is the best choice.' },
  ],
  related: ['fewest-jumps-to-the-end', 'most-ranges-without-overlap', 'fewest-points-that-hit-all-ranges', 'merge-overlapping-intervals'],
}
