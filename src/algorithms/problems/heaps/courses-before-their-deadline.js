const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const daysOf = (n) => `${n} ${n === 1 ? 'day' : 'days'}`
const coursesOf = (n) => `${n} ${n === 1 ? 'course' : 'courses'}`
const name = (i) => String.fromCharCode(65 + (i % 26)) + (i > 25 ? Math.floor(i / 26) : '')
const inOrder = (courses) => range(0, courses.length).sort((a, b) => courses[a][1] - courses[b][1])
// One column for each course, in the order of `line`. `tone` names courses by number
const table = (courses, line, tone = {}) => ({ rows: line.length ? [line.map((i) => courses[i][0]), line.map((i) => courses[i][1])] : [], top: line.map(name), left: line.length ? ['takes', 'last day'] : [], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((i) => [[0, line.indexOf(i)], [1, line.indexOf(i)]])])) })
// One line for each course: a pale bar up to its last day, and on it the days when it is taken, one course after the other
function calendar(courses, line, taken, look = {}, gone = []) {
  const bars = line.map((i) => [0, courses[i][1], '']), tone = {}, at = new Map()
  let day = 0
  for (const i of line) if (taken.includes(i)) { at.set(i, [day, day + courses[i][0]]); day += courses[i][0] }
  line.forEach((i, k) => {
    if (at.has(i)) { bars.push([...at.get(i), name(i)]); (tone[look[i] ?? 'good'] ??= []).push(line.length + k) } else bars.push([0, courses[i][1], name(i)])
    if (gone.includes(i)) (tone.gone ??= []).push(k, ...(at.has(i) ? [] : [line.length + k]))
  })
  return { bars, row: [...range(0, line.length), ...range(0, line.length)], tone }
}
const above = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1])
function put(heap, x) {
  let i = heap.push(x) - 1
  while (i && above(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (!heap.length) return top
  heap[0] = last
  for (let i = 0; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && above(heap[kid], heap[first])) first = kid
    if (first === i) return top
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
const TABLE = { type: 'grid', label: 'courses' }
const SORTED = { type: 'grid', label: 'courses, sorted by last day' }
const DAYS = { type: 'intervals', label: 'days, each line ends at the last day' }

export default {
  rank: 564,
  title: 'Courses before their deadline',
  also: ['course schedule with deadlines', 'most jobs with length and deadline'],
  level: 'hard',
  sections: ['dp-sequences', 'greedy'],
  tags: ['heap', 'greedy', 'sorting', 'dynamic programming'],
  topics: ['heaps', 'greedy-knapsack', 'sorting'],
  about: 'Every course takes some days and has a last day. Do one at a time and finish as many of them as possible.',

  task: [
    'You have time to learn, beginning today. Course i takes `courses[i][0]` full days, and it has to be finished `courses[i][1]` days from now at the latest, because then the exam is held.',
    'You do one course at a time, without a break and without interrupting it, in **any order** you like. A course that ends just on its last day is in time. You may leave out courses, and one that would end too late is worth nothing. Return the largest number of courses you can finish in time.',
  ],
  call: {
    name: 'mostCourses',
    takes: { courses: { type: 'int[][]', label: 'Days and last day of each course', min: 1, max: 1000000, least: 0, upTo: 10000, most: 7 } },
    gives: 'int',
    valid({ courses }) {
      const odd = courses.findIndex((c) => c.length !== 2), long = courses.findIndex((c) => c[0] > 10000)
      if (odd >= 0) return `Course ${odd} has to be two numbers, days and last day.`
      return long >= 0 ? `Course ${long} takes ${courses[long][0]} days. At most 10,000 are allowed.` : undefined
    },
  },
  examples: [
    { in: { courses: [[3, 9], [5, 6], [6, 12], [2, 8], [4, 10]] }, out: 3, why: 'The courses with 2, 3 and 4 days end on day 2, 5 and 9, all in time. Whoever begins with the 5 days, because their exam is first, gets only two done.' },
    { in: { courses: [[1, 6], [3, 3], [2, 5]] }, out: 3, why: 'All three fit, but only if the longest one goes first: it ends on day 3, the others on day 5 and 6.' },
    { in: { courses: [[7, 5], [2, 2], [2, 3]] }, out: 1, why: 'The first one takes longer than there is time. The other two together would end on day 4, too late for either.' },
  ],
  limits: [
    { is: '0 to 10,000 courses', so: 'With 30 courses there are already a billion ways to choose some of them.' },
    { is: 'Each takes 1 to 10,000 days', so: 'A course can be longer than the time until its last day. Then nobody can finish it.', met: ({ courses }) => courses.some((c) => c[0] === 10000) && courses.some((c) => c[0] > c[1]) },
    { is: 'Last days up to 1,000,000', so: 'A table over all days would be large. Better count courses, not days.', met: ({ courses }) => courses.some((c) => c[1] === 1000000) },
  ],
  hints: [
    'Suppose you know already which courses you want to do. In which order do you do them, so that all end in time if that is possible at all?',
    'Go through the courses in this order and take each one. At some time one ends too late. Has it to be this one that goes?',
    'Every course counts the same, whatever it takes. So which one of those taken gives you the most time when you drop it? And in what do you keep them to find it quickly?',
  ],
  asks: {
    views: { courses: TABLE, days: DAYS },
    *steps({ courses }) {
      const all = range(0, courses.length)
      const draw = (say, taken = [], look = {}, tone = {}, line = all) => ({ say, courses: table(courses, all, tone), days: calendar(courses, line, taken, look) })
      yield draw('Five courses, A to E. A takes 3 days and has to be finished on day 9 at the latest, so its line ends there.', [], {}, { now: [0] })
      yield draw('B first, as its exam is the first one: 5 days. Then D with 2 days, it ends on day 7. Both are in time.', [1, 3], {}, { good: [1, 3] }, [1, 3, 0, 4, 2])
      yield draw('Now A would end on day 10, but its last day is 9. Too late, so A counts for nothing in this plan.', [1, 3, 0], { 0: 'bad' }, { good: [1, 3], bad: [0] }, [1, 3, 0, 4, 2])
      yield draw('Without B it works out better: D, A and E end on day 2, 5 and 9. These are three courses, and four are not possible.', [3, 0, 4], {}, { good: [3, 0, 4] }, [1, 3, 0, 4, 2])
      yield draw('Only the number counts, not the days you learned. The answer is 3.', [3, 0, 4], {}, { good: [3, 0, 4] }, [1, 3, 0, 4, 2])
    },
  },
  cases: [
    { name: 'No courses', in: { courses: [] } },
    { name: 'Longer than there is time', in: { courses: [[10000, 9999]] } },
    { name: 'Just in time, each of them', in: { courses: [[4, 9], [2, 2], [3, 5]] } },
    { name: 'All exams on the same day', in: { courses: [[4, 10], [1, 10], [5, 10], [3, 10], [2, 10], [6, 10]] } },
    { name: 'A long one makes room twice', in: { courses: [[6, 6], [7, 8], [2, 9], [3, 10], [4, 11]] } },
    { name: 'The new one is the longest', in: { courses: [[2, 3], [1, 4], [3, 7], [6, 9], [4, 10], [2, 12]] } },
    { name: 'All the same', in: { courses: [[2, 7], [2, 7], [2, 7], [2, 7], [2, 7]] } },
    { name: 'The short one can wait', in: { courses: [[1, 20], [5, 5], [4, 9], [6, 15]] } },
    { name: 'Eleven courses, four go back', in: { courses: [[12, 48], [12, 48], [7, 48], [3, 48], [13, 48], [12, 48], [10, 48], [7, 48], [10, 48], [6, 48], [5, 48]] } },
    { name: 'Large numbers', in: { courses: [[10000, 1000000], [9999, 10000], [2, 10000]] } },
    { name: 'A longer one comes at the end', in: { courses: [[2, 6], [3, 9], [2, 11], [7, 14], [4, 13], [6, 10]] } },
    { name: 'The long one leaves no room for the next', in: { courses: [[2, 2], [5, 6], [3, 7], [2, 8]] } },
    { name: 'Each one is longer than the one before', in: { courses: [[1, 1], [3, 3], [5, 5], [2, 6], [2, 7]] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    if (n) return { courses: r.list(n, () => [r.int(1, 100), r.int(1, Math.min(1000000, 20 * n))]) }
    const long = r.pick([4, 7])
    return { courses: r.list(r.int(0, 7), () => [r.int(1, long), r.int(1, 15)]) }
  },
  worst: (n) => ({ courses: range(0, n).map((i) => [1 + ((i * 7) % 5), 5 + 2 * (n - i)]) }),

  approaches: [
    {
      id: 'take-or-leave-each',
      name: 'Try both for every course: take it or leave it',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'Every course that fits splits the plans in two. Leaving branches early helps only a little: with 30 courses there can still be 455 million calls.',
      idea: [
        'First the order. Take two courses that follow each other, and the one with the later exam comes first. If you swap them, that one ends when the pair ended before, and this was in time even for the earlier exam. So nothing is lost by doing the chosen courses **in the order of their last days**.',
        'Now only the choice is left. Go through the courses in this order. Take each one if it ends in time, and later come back and try what happens without it. A branch can be left when even all the courses that are still to come would not make it better than the best plan so far.',
      ],
      right: 'For each set of courses the order by last day is as good as any other, so it is enough to look at this one order. In it every set that works is built, except those that cannot beat a number already found.',
      use: 'For a handful of courses, or when some of them exclude each other and no simple rule helps.',
      views: { courses: SORTED, days: DAYS },
      *steps({ courses }) {
        const line = inOrder(courses), n = line.length, taken = [], left = []
        let best = 0, plan = []
        const sum = () => taken.reduce((s, i) => s + courses[i][0], 0)
        const draw = (at, say, look = {}, more = {}) => ({ at, say, vars: { day: sum(), count: taken.length, best }, courses: table(courses, line, { good: taken.filter((i) => !look[i]), gone: left.filter((i) => !look[i]), ...more }), days: calendar(courses, line, taken, look, left) })
        yield draw('sort', n ? `Sort the courses by their last day: ${line.map(name).join(', ')}. Then decide about one after the other.` : 'There is no course, so there is nothing to decide.')
        function* go(k) {
          if (taken.length > best) { best = taken.length; plan = [...taken]; yield draw('best', `${coursesOf(best)} in time: ${words(plan.map(name))}. No plan had so many before.`) }
          if (k === n) return
          if (taken.length + n - k <= best) { yield draw('leave', `${n - k === 1 ? 'Only one course is' : `Only ${n - k} courses are`} still to come. With the ${taken.length} taken that is not more than ${best}, so leave this branch.`); return }
          const i = line[k], [days, last] = courses[i], end = sum() + days
          if (end <= last) {
            taken.push(i)
            yield draw('take', `Take ${name(i)}: ${daysOf(days)}, it ends on day ${end}. Its last day is ${last}, so that is in time.`, { [i]: 'now' }, { now: [i] })
            yield* go(k + 1)
            taken.pop()
            left.push(i)
            yield draw('skip', `Back at ${name(i)}: now try it without this course. The next one can begin after day ${sum()}.`, { [i]: 'now' }, { now: [i] })
          } else {
            left.push(i)
            yield draw('skip', `${name(i)} would end on day ${end}, but its last day is ${last}. So here it can only be left out.`, { [i]: 'bad' }, { bad: [i] })
          }
          yield* go(k + 1)
          left.pop()
        }
        yield* go(0)
        taken.push(...plan)
        yield draw('end', `Nothing is left to try. The answer is ${best}.`)
        return best
      },
      code: {
        python: `
def most_courses(courses):
    line = sorted(courses, key=lambda c: c[1])            #@ sort
    best = 0

    def go(k, day, count):
        nonlocal best
        best = max(best, count)                           #@ best
        if count + len(line) - k <= best:                 #@ leave
            return                                        #@ leave
        days, last = line[k]
        if day + days <= last:                            #@ take
            go(k + 1, day + days, count + 1)              #@ take
        go(k + 1, day, count)                             #@ skip

    go(0, 0, 0)
    return best                                           #@ end
`,
        js: `
function mostCourses(courses) {
  const line = [...courses].sort((a, b) => a[1] - b[1]);  //@ sort
  let best = 0;

  function go(k, day, count) {
    best = Math.max(best, count);                         //@ best
    if (count + line.length - k <= best) return;          //@ leave
    const [days, last] = line[k];
    if (day + days <= last) go(k + 1, day + days, count + 1);          //@ take
    go(k + 1, day, count);                                //@ skip
  }

  go(0, 0, 0);
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] line;
  static int best;

  static int mostCourses(int[][] courses) {
    line = courses.clone();
    Arrays.sort(line, (a, b) -> Integer.compare(a[1], b[1]));          //@ sort
    best = 0;
    go(0, 0, 0);
    return best;                                          //@ end
  }

  static void go(int k, int day, int count) {
    best = Math.max(best, count);                         //@ best
    if (count + line.length - k <= best) return;          //@ leave
    int days = line[k][0], last = line[k][1];
    if (day + days <= last) go(k + 1, day + days, count + 1);          //@ take
    go(k + 1, day, count);                                //@ skip
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

void go(const vector<vector<int>>& line, int k, int day, int count, int& best) {
  best = max(best, count);                                //@ best
  if (count + (int)line.size() - k <= best) return;       //@ leave
  int days = line[k][0], last = line[k][1];
  if (day + days <= last) go(line, k + 1, day + days, count + 1, best);  //@ take
  go(line, k + 1, day, count, best);                      //@ skip
}

int mostCourses(vector<vector<int>> courses) {
  sort(courses.begin(), courses.end(),                    //@ sort
       [](const auto& a, const auto& b) { return a[1] < b[1]; });      //@ sort
  int best = 0;
  go(courses, 0, 0, 0, best);
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'fewest-days-for-each-number',
      name: 'Table: fewest days for 1, 2, 3 … courses',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each of the n courses is compared with up to n numbers in the table. For 10,000 courses that is about 50 million small steps.',
      idea: [
        'Two plans have the same number of courses, but one of them ends earlier. Then the later one is not needed any more, because whatever fits after it fits after the earlier one too. So for each number of courses only the **fewest days** have to be known.',
        'Go through the courses by last day. For each number j ask: if the new course follows after the fewest days for j courses, does it end in time? Then its end is a candidate for j + 1 courses. At the end the largest number that has a value is the answer.',
      ],
      right: 'A best plan for j + 1 courses out of those seen so far either leaves out the newest one, then its days are in the table already. Or it ends with it, as it has the latest exam, and before it stands a plan for j courses, for which fewer days are never a drawback. Going from large j to small ones makes sure that no course is taken twice.',
      use: 'When the courses are worth different points: put the points in the place of the number, and the table still works. The heap of the next way does not.',
      views: { courses: SORTED, days: { type: 'row', label: 'fewest days for 0, 1, 2 … courses' } },
      *steps({ courses }) {
        const line = inOrder(courses), n = line.length, least = [0, ...Array(n).fill(Infinity)]
        const draw = (at, say, k, tone = {}) => ({ at, say, courses: table(courses, line, { gone: line.slice(0, k), now: k < n ? [line[k]] : [] }), days: { cells: least.map((x) => (x === Infinity ? '–' : x)), tone } })
        yield draw('begin', n ? 'Sorted by last day. Doing 0 courses takes 0 days. For 1 course or more nothing is known yet.' : 'There is no course. Only the 0 for no course is in the table.', 0, { now: [0] })
        for (let k = 0; k < n; k++) {
          const [days, last] = courses[line[k]], who = name(line[k])
          const known = range(0, k + 1).filter((j) => least[j] < Infinity), can = known.filter((j) => least[j] + days <= last)
          yield draw('look', can.length ? `${who} takes ${daysOf(days)} and must end by day ${last}. So it may begin after day ${last - days} at the latest. That works ${can.length > 1 ? `behind ${words(can)} courses` : 'only at the very start'}.` : `${who} takes ${daysOf(days)} and must end by day ${last}. That is not possible, not even at the very start.`, k, { pair: can, bad: known.filter((j) => !can.includes(j)) })
          const better = []
          for (let j = k; j >= 0; j--) if (least[j] + days <= last && least[j] + days < least[j + 1]) { least[j + 1] = least[j] + days; better.unshift(j + 1) }
          if (can.length) yield draw('add', better.length ? `Put ${who} behind each of them. Fewer days than before: ${words(better.map((j) => `${least[j]} for ${coursesOf(j)}`))}.` : `Put ${who} behind each of them. But the table has fewer days everywhere already, so nothing changes.`, k, { now: better })
        }
        const most = least.findLastIndex((x) => x < Infinity)
        yield draw('end', `The largest number with a value is ${most}${most ? `, in ${daysOf(least[most])}` : ''}. That is the answer.`, n, { good: [most] })
        return most
      },
      code: {
        python: `
def most_courses(courses):
    line = sorted(courses, key=lambda c: c[1])            #@ begin
    NONE = float('inf')
    least = [0] + [NONE] * len(line)                      #@ begin
    for k, (days, last) in enumerate(line):
        for j in range(k, -1, -1):
            if least[j] + days <= last:                   #@ look
                least[j + 1] = min(least[j + 1], least[j] + days)      #@ add
    most = len(line)
    while least[most] == NONE:                            #@ end
        most -= 1                                         #@ end
    return most                                           #@ end
`,
        js: `
function mostCourses(courses) {
  const line = [...courses].sort((a, b) => a[1] - b[1]);  //@ begin
  const n = line.length;
  const least = new Array(n + 1).fill(Infinity);
  least[0] = 0;                                           //@ begin
  for (let k = 0; k < n; k++) {
    const [days, last] = line[k];
    for (let j = k; j >= 0; j--) {
      const end = least[j] + days;                        //@ look
      if (end <= last && end < least[j + 1]) least[j + 1] = end;       //@ add
    }
  }
  let most = n;
  while (least[most] === Infinity) most--;                //@ end
  return most;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final int NONE = 1_000_000_000;

  static int mostCourses(int[][] courses) {
    int[][] line = courses.clone();
    Arrays.sort(line, (a, b) -> Integer.compare(a[1], b[1]));          //@ begin
    int n = line.length;
    int[] least = new int[n + 1];
    Arrays.fill(least, NONE);
    least[0] = 0;                                         //@ begin
    for (int k = 0; k < n; k++) {
      for (int j = k; j >= 0; j--) {
        int end = least[j] + line[k][0];                  //@ look
        if (end <= line[k][1]) least[j + 1] = Math.min(least[j + 1], end);  //@ add
      }
    }
    int most = n;
    while (least[most] == NONE) most--;                   //@ end
    return most;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostCourses(vector<vector<int>> courses) {
  const int NONE = 1000000000;
  sort(courses.begin(), courses.end(),                    //@ begin
       [](const auto& a, const auto& b) { return a[1] < b[1]; });      //@ begin
  int n = courses.size();
  vector<int> least(n + 1, NONE);
  least[0] = 0;                                           //@ begin
  for (int k = 0; k < n; k++) {
    int days = courses[k][0], last = courses[k][1];
    for (int j = k; j >= 0; j--) {
      int end = least[j] + days;                          //@ look
      if (end <= last) least[j + 1] = min(least[j + 1], end);          //@ add
    }
  }
  int most = n;
  while (least[most] == NONE) most--;                     //@ end
  return most;                                            //@ end
}
`,
      },
    },
    {
      id: 'give-back-the-longest',
      name: 'Take every course, give back the longest if late',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n. Each course goes into the heap once and is given back at most once, each time for about log n steps.',
      idea: [
        'Go through the courses by last day and take each one at first. If the new one ends in time, fine. If not, there is one too many, and one has to go. Each counts the same, so give back the **longest** of all those taken: that sets free the most days.',
        'It may be the new one itself, or one that was chosen long ago. Then all the courses after it move forward, so they are in time all the more. The only question is always which one is the longest, and a **heap** with the longest on top answers it.',
      ],
      right: [
        'After each course two things are true: no plan with the courses seen so far has more of them, and none with that many takes fewer days.',
        'If the new one fits, there is one more, and it could not be done in fewer days. If it does not fit, more than before is not possible, because even the shortest plan with that many was too long for it. So the number stays, and of the old ones and the new one together the longest is dropped, which leaves the fewest days. The new one fits then: the total is not larger than it was before it came.',
      ],
      use: 'When all things count the same and only one thing is short, such as days, space or money: take first, and give back the largest when it gets too much.',
      views: { courses: SORTED, days: DAYS, heap: { type: 'heap', label: 'days of those taken, the most on top' } },
      *steps({ courses }) {
        const line = inOrder(courses), n = line.length, heap = [], back = []
        let day = 0
        const taken = () => heap.map((x) => x[1])
        const draw = (at, say, look = {}, more = {}, mark = {}) => ({ at, say, vars: { day, count: heap.length }, courses: table(courses, line, { good: taken().filter((i) => !look[i]), gone: back, ...more }), days: calendar(courses, line, taken(), look, back), heap: { cells: heap.map((x) => x[0]), tone: Object.fromEntries(Object.entries(mark).map(([t, i]) => [t, heap.flatMap((x, k) => (x[1] === i ? [k] : []))])) } })
        yield draw('sort', n ? `Sort the courses by their last day: ${line.map(name).join(', ')}. Go through them, and take each one at first.` : 'There is no course, so none can be done.')
        for (const i of line) {
          const [days, last] = courses[i]
          put(heap, [days, i])
          day += days
          if (day <= last) { yield draw('take', `Take ${name(i)} with ${daysOf(days)}. It ends on day ${day}, and its last day is ${last}: in time.`, { [i]: 'now' }, { now: [i] }, { now: i }); continue }
          yield draw('take', `Take ${name(i)} with ${daysOf(days)}. It would end on day ${day}, but its last day is ${last}. One course is too many.`, { [i]: 'bad' }, { bad: [i] }, { bad: i })
          const [long, k] = heap[0]
          yield draw('late', k === i ? `Which one takes the longest? The top of the heap says ${long}, and that is ${name(k)} itself.` : `Which one takes the longest? The top of the heap says ${long}. That is ${name(k)}, chosen earlier. Without it there are ${long} days more.`, { [i]: 'bad', [k]: 'pair' }, { bad: k === i ? [] : [i], pair: [k] }, { pair: k })
          takeTop(heap)
          back.push(k)
          day -= long
          yield draw('back', k === i ? `So ${name(k)} is given back at once. The others stay as they are, up to day ${day}.` : `Give ${name(k)} back. All after it move forward by ${daysOf(long)}, and ${name(i)} ends on day ${day}: in time.`)
        }
        yield draw('end', heap.length ? `All courses are seen. ${words(taken().sort((a, b) => line.indexOf(a) - line.indexOf(b)).map(name))} ${heap.length === 1 ? 'is' : 'are'} left in the heap, so the answer is ${heap.length}.` : 'All courses are seen, and none can be finished in time. The answer is 0.')
        return heap.length
      },
      code: {
        python: `
import heapq

def most_courses(courses):
    line = sorted(courses, key=lambda c: c[1])            #@ sort
    taken, day = [], 0    # negative days, so the longest is on top
    for days, last in line:
        heapq.heappush(taken, -days)                      #@ take
        day += days                                       #@ take
        if day > last:                                    #@ late
            day -= -heapq.heappop(taken)                  #@ back
    return len(taken)                                     #@ end
`,
        js: `
function mostCourses(courses) {
  const line = [...courses].sort((a, b) => a[1] - b[1]);  //@ sort
  const taken = [];       // days, the longest on top
  let day = 0;
  for (const [days, last] of line) {
    add(taken, days);                                     //@ take
    day += days;                                          //@ take
    if (day > last) day -= takeLargest(taken);            //@ late back
  }
  return taken.length;                                    //@ end
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] > heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeLargest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (child >= heap.length || heap[child] <= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostCourses(int[][] courses) {
    int[][] line = courses.clone();
    Arrays.sort(line, (a, b) -> Integer.compare(a[1], b[1]));          //@ sort
    PriorityQueue<Integer> taken = new PriorityQueue<>(Collections.reverseOrder());
    int day = 0;
    for (int[] course : line) {
      taken.add(course[0]);                               //@ take
      day += course[0];                                   //@ take
      if (day > course[1]) day -= taken.poll();           //@ late back
    }
    return taken.size();                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

int mostCourses(vector<vector<int>> courses) {
  sort(courses.begin(), courses.end(),                    //@ sort
       [](const auto& a, const auto& b) { return a[1] < b[1]; });      //@ sort
  priority_queue<int> taken;      // days, the longest on top
  int day = 0;
  for (const auto& course : courses) {
    taken.push(course[0]);                                //@ take
    day += course[0];                                     //@ take
    if (day > course[1]) {                                //@ late
      day -= taken.top();                                 //@ back
      taken.pop();                                        //@ back
    }
  }
  return taken.size();                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes what fits by last day and never gives anything back',
      js: `
function mostCourses(courses) {
  let day = 0, count = 0;
  for (const [days, last] of [...courses].sort((a, b) => a[1] - b[1])) if (day + days <= last) { day += days; count++; }
  return count;
}
`,
    },
    {
      name: 'Does the shortest courses first',
      js: `
function mostCourses(courses) {
  let day = 0, count = 0;
  for (const [days, last] of [...courses].sort((a, b) => a[0] - b[0] || a[1] - b[1])) if (day + days <= last) { day += days; count++; }
  return count;
}
`,
    },
    {
      name: 'Swaps for the new course even if that one is longer',
      js: `
function mostCourses(courses) {
  const taken = [];
  let day = 0;
  for (const [days, last] of [...courses].sort((a, b) => a[1] - b[1])) {
    if (day + days <= last) { taken.push(days); day += days; }
    else if (taken.length) {
      taken.sort((a, b) => a - b);
      const long = taken.pop();
      if (day - long + days <= last) { taken.push(days); day += days - long; } else taken.push(long);
    }
  }
  return taken.length;
}
`,
    },
    {
      name: 'Counts a course that ends on its last day as too late',
      js: `
function mostCourses(courses) {
  const taken = [];
  let day = 0;
  for (const [days, last] of [...courses].sort((a, b) => a[1] - b[1])) {
    taken.push(days);
    day += days;
    if (day >= last) { taken.sort((a, b) => a - b); day -= taken.pop(); }
  }
  return taken.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Holding on to every choice', text: 'The course with the first exam may be a very long one. Whoever keeps it whatever comes has no days left for two short ones behind it.', wrong: 'Takes what fits by last day and never gives anything back', shows: { courses: [[4, 4], [2, 5], [2, 5]] } },
    { title: 'Doing the short ones first', text: 'A short course with a late exam can wait, a longer one with an early exam cannot. The length decides who is given back, but the order comes from the last days.', wrong: 'Does the shortest courses first', shows: { courses: [[1, 6], [3, 3]] } },
    { title: 'Always swapping in the new one', text: 'If the new course is itself the longest, a swap costs days and brings nothing. Put it into the heap **before** you look at the top, then this case takes care of itself.', wrong: 'Swaps for the new course even if that one is longer', shows: { courses: [[1, 3], [3, 3], [2, 4]] } },
    { title: 'Being one day too strict', text: 'Ending on the last day is in time. So something has to go only when the day is larger than the last day, not when they are equal.', wrong: 'Counts a course that ends on its last day as too late', shows: { courses: [[2, 2]] } },
    { title: 'Giving back several courses at once', text: 'One is always enough. Before the new course came, everything ended in time, and what is given back is at least as long as the new one.' },
  ],
  questions: [
    { q: 'Why may a course be given back that was in time?', a: 'Because nothing has been learned yet, we are still planning. The plan only promises a number, not certain courses. As long as the number stays and the days get fewer, every change is allowed.' },
    { q: 'Do the other courses stay in time after that?', a: 'Yes. Those before the one given back do not move, and all behind it begin earlier than before. Nobody ends later, so nobody can miss an exam by it.' },
    { q: 'What if the courses bring different numbers of points?', a: 'Then the longest is not always the right one to drop, it could be worth a lot. That is like packing a bag, and you need a table over points or days.' },
    { q: 'How do I get the list of courses, not only how many?', a: 'Put the number of the course into the heap next to its days. What is in the heap at the end are the chosen ones. Do them in the order of their last days.' },
    { q: 'What if a course can only begin on a certain day?', a: 'That makes it much harder. With lengths, first days and last days together no quick way is known that is always right. For few courses you can try all choices, otherwise you take a plan that is good enough.' },
  ],
  related: ['shortest-task-first', 'fewest-stops-for-fuel', 'can-one-person-attend-everything'],
}
