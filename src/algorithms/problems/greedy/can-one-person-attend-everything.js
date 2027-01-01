const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const span = ([a, b]) => `${a} to ${b}`

export default {
  rank: 148,
  title: 'Can one person attend everything',
  also: ['meeting rooms', 'do any two intervals overlap', 'calendar conflict'],
  level: 'easy',
  sections: ['sorting'],
  tags: ['intervals', 'sorting', 'greedy'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'A calendar holds appointments in any order. Find out whether two of them get in the way of each other.',

  task: [
    'Someone has said yes to all `appointments` of a day. Each is a pair `[from, to]` with `from < to`, and they stand in the order in which they were made, not by time.',
    'Return `true` if this person can be at every one of them from beginning to end, and `false` if two of them overlap. An appointment may begin at the very moment another one ends. An empty calendar is no trouble.',
  ],
  call: {
    name: 'canAttendAll',
    takes: { appointments: { type: 'int[][]', label: 'Appointments', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 } },
    gives: 'bool',
    valid({ appointments }) {
      const odd = appointments.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no appointment. Write two numbers, the beginning before the end.`
    },
  },
  examples: [
    { in: { appointments: [[14, 16], [9, 11], [17, 18], [10, 12], [7, 9]] }, out: false, why: '9 to 11 and 10 to 12 overlap between 10 and 11. They do not stand side by side in the list.' },
    { in: { appointments: [[5, 8], [2, 5], [8, 9]] }, out: true, why: 'One begins exactly when the other ends, twice. That is allowed.' },
    { in: { appointments: [[6, 9], [4, 7]] }, out: false, why: 'The one that was made later begins first and lasts into the other.' },
  ],
  limits: [
    { is: '0 to 20,000 appointments', so: 'That makes 200 million pairs. Sorting takes about 300,000 steps.' },
    { is: 'Each time between 0 and 1,000,000', so: 'Whole numbers in any unit. Sorting does not care how large they are.' },
  ],
  hints: [
    'When exactly do two appointments overlap? Say it with their four times, and check it with one that lies inside another.',
    'You can compare each with each. But if you had a paper calendar in front of you, which pairs would you look at?',
    'Only those that follow each other. How do you get the list into this order, and why are the other pairs settled then?',
  ],
  asks: {
    views: { appointments: { type: 'intervals', label: 'appointments' } },
    *steps({ appointments }) {
      const draw = (say, tone = {}, at = {}) => ({ say, appointments: { bars: appointments, tone, at } })
      yield draw('Five appointments, in the order in which they were made. The earliest one is the last in the list.', { now: [4] })
      yield draw('7 to 9 and 9 to 11 are no trouble. One ends when the other begins.', { good: [4, 1] }, { at: 9 })
      yield draw('Free time in between is no trouble either, such as the hour before 17 to 18.', { good: [0, 2] })
      yield draw('9 to 11 and 10 to 12 overlap. From 10 to 11 this person would have to be in two places.', { bad: [1, 3] })
      yield draw('One such pair is enough. The answer is false, however well the others fit.', { bad: [1, 3], gone: [0, 2, 4] })
    },
  },
  cases: [
    { name: 'An empty calendar', in: { appointments: [] } },
    { name: 'Only one', in: { appointments: [[3, 4]] } },
    { name: 'One lies inside another', in: { appointments: [[1, 9], [4, 5]] } },
    { name: 'The same one twice', in: { appointments: [[2, 6], [2, 6]] } },
    { name: 'The same beginning', in: { appointments: [[8, 9], [3, 5], [3, 4]] } },
    { name: 'The long one meets the last', in: { appointments: [[0, 20], [30, 31], [19, 25]] } },
    { name: 'Backwards, without gaps', in: { appointments: [[9, 12], [6, 9], [3, 6], [0, 3]] } },
    { name: 'One, two and three digits', in: { appointments: [[9, 10], [100, 101], [10, 100]] } },
    { name: 'First and last possible time', in: { appointments: [[999999, 1000000], [0, 999999]] } },
  ],
  large: [1000, 20000],
  // Appointments without overlap, and in half of the cases one of them lasts too long
  random(r, n = r.int(0, 7)) {
    const list = []
    let at = r.int(0, 3)
    for (let i = 0; i < n; i++) {
      const to = at + r.int(1, 6)
      list.push([at, to])
      at = to + r.int(0, 3)
    }
    if (n > 1 && r.chance(0.5)) { const i = r.int(0, n - 2); list[i][1] = list[i + 1][0] + r.int(1, 9) }
    return { appointments: r.shuffle(list) }
  },
  worst: (n) => ({ appointments: range(0, n).map((i) => (i * 7919) % n).map((k) => [3 * k, 3 * k + 2]) }),

  approaches: [
    {
      id: 'compare-every-pair',
      name: 'Compare every pair',
      time: 'O(n²)', space: 'O(1)',
      cost: 'If nothing overlaps, all n · (n − 1) / 2 pairs are looked at. A pair that overlaps ends the search early.',
      idea: [
        'Two appointments overlap if each of them begins before the other one ends. This one test covers all cases: one reaching into the other, one inside the other, and two that are the same.',
        'Take each appointment and compare it with all that follow in the list. One pair that overlaps is enough to answer `false`.',
      ],
      right: 'Being able to attend everything means that no two overlap, and every pair is tested. The test misses nothing: if two do not overlap, one of them is over before or just when the other begins, and then one of the two comparisons fails.',
      use: 'For a few dozen appointments, or when you need a list of all pairs that clash.',
      views: { appointments: { type: 'intervals', label: 'appointments' } },
      *steps({ appointments }) {
        const n = appointments.length
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const a = appointments[i], b = appointments[j], clash = a[0] < b[1] && b[0] < a[1], [first, second] = a[0] <= b[0] ? [a, b] : [b, a]
            yield { at: 'pair', say: clash ? `${span(first)} is still running when ${span(second)} begins. These two overlap.` : `${span(first)} is over at ${first[1]}, and ${span(second)} begins ${second[0] === first[1] ? 'just then' : `at ${second[0]}`}. No overlap.`, vars: { i, j }, appointments: { bars: appointments, tone: { [clash ? 'bad' : 'pair']: [i, j], gone: range(0, i) } } }
            if (clash) {
              yield { at: 'clash', say: 'One pair is enough: the answer is false.', vars: { i, j }, appointments: { bars: appointments, tone: { bad: [i, j] } } }
              return false
            }
          }
        }
        yield { at: 'end', say: n > 1 ? 'No pair overlaps. The answer is true.' : 'There is no pair that could overlap. The answer is true.', vars: {}, appointments: { bars: appointments, tone: { good: range(0, n) } } }
        return true
      },
      code: {
        python: `
def can_attend_all(appointments):
    n = len(appointments)
    for i in range(n):
        start, end = appointments[i]
        for j in range(i + 1, n):
            if start < appointments[j][1] and appointments[j][0] < end:     #@ pair
                return False                      #@ clash
    return True                                   #@ end
`,
        js: `
function canAttendAll(appointments) {
  const n = appointments.length;
  for (let i = 0; i < n; i++) {
    const [from, to] = appointments[i];
    for (let j = i + 1; j < n; j++) {
      if (from < appointments[j][1] && appointments[j][0] < to) {     //@ pair
        return false;                             //@ clash
      }
    }
  }
  return true;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean canAttendAll(int[][] appointments) {
    int n = appointments.length;
    for (int i = 0; i < n; i++) {
      int from = appointments[i][0], to = appointments[i][1];
      for (int j = i + 1; j < n; j++) {
        if (from < appointments[j][1] && appointments[j][0] < to) {   //@ pair
          return false;                           //@ clash
        }
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canAttendAll(const vector<vector<int>>& appointments) {
  int n = appointments.size();
  for (int i = 0; i < n; i++) {
    int from = appointments[i][0], to = appointments[i][1];
    for (int j = i + 1; j < n; j++) {
      if (from < appointments[j][1] && appointments[j][0] < to) {     //@ pair
        return false;                             //@ clash
      }
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
    {
      id: 'sort-and-compare-neighbours',
      name: 'Sort by time, compare neighbours',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting costs n log n. After that there are only n − 1 comparisons. The space is for the sorted copy.',
      idea: [
        'Bring the appointments into the order in which they begin, as in a paper calendar.',
        'Now compare each one only with the one before it. If it begins before that one has ended, the two overlap. If this never happens, the whole day works out.',
      ],
      right: 'Suppose two appointments overlap that are not neighbours. Everything sorted between them begins no later than the second of the two, so it begins while the first is still running. Then the first already overlaps its direct neighbour, and that pair is tested. So no overlap can hide.',
      use: 'As a rule. If the calendar is kept in order anyway, only the quick walk is left.',
      views: { appointments: { type: 'intervals', label: 'appointments, by beginning' } },
      *steps({ appointments }) {
        const list = [...appointments].sort((x, y) => x[0] - y[0]), n = list.length
        yield { at: 'sort', say: n > 1 ? `Sort by the beginnings. ${span(list[0])} is the first of the day.` : 'With fewer than two appointments there is nothing to compare.', vars: {}, appointments: { bars: list } }
        for (let i = 1; i < n; i++) {
          const end = list[i - 1][1], clash = list[i][0] < end
          yield { at: 'look', say: clash ? `${span(list[i])} begins at ${list[i][0]}, but the one before lasts until ${end}. They overlap.` : `${span(list[i])} begins ${list[i][0] === end ? `exactly at ${end}, when the one before ends` : `at ${list[i][0]}, after the one before has ended at ${end}`}. That fits.`, vars: { i, end }, appointments: { bars: list, tone: { kept: range(0, i - 1), [clash ? 'bad' : 'good']: [i - 1, i] }, at: { end } } }
          if (clash) {
            yield { at: 'clash', say: 'Nobody can be in two places. The answer is false.', vars: { i, end }, appointments: { bars: list, tone: { bad: [i - 1, i] } } }
            return false
          }
        }
        yield { at: 'end', say: n > 1 ? 'Each one begins when the one before is over. The answer is true.' : 'So the answer is true.', vars: {}, appointments: { bars: list, tone: { good: range(0, n) } } }
        return true
      },
      code: {
        python: `
def can_attend_all(appointments):
    by_time = sorted(appointments)                #@ sort
    for i in range(1, len(by_time)):
        if by_time[i][0] < by_time[i - 1][1]:     #@ look
            return False                          #@ clash
    return True                                   #@ end
`,
        js: `
function canAttendAll(appointments) {
  const byTime = [...appointments].sort((x, y) => x[0] - y[0]);   //@ sort
  for (let i = 1; i < byTime.length; i++) {
    if (byTime[i][0] < byTime[i - 1][1]) {        //@ look
      return false;                               //@ clash
    }
  }
  return true;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canAttendAll(int[][] appointments) {
    int[][] byTime = appointments.clone();
    Arrays.sort(byTime, (x, y) -> Integer.compare(x[0], y[0]));   //@ sort
    for (int i = 1; i < byTime.length; i++) {
      if (byTime[i][0] < byTime[i - 1][1]) {      //@ look
        return false;                             //@ clash
      }
    }
    return true;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canAttendAll(vector<vector<int>> appointments) {
  sort(appointments.begin(), appointments.end());                 //@ sort
  for (size_t i = 1; i < appointments.size(); i++) {
    if (appointments[i][0] < appointments[i - 1][1]) {            //@ look
      return false;                               //@ clash
    }
  }
  return true;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares neighbours without sorting first',
      js: `
function canAttendAll(appointments) {
  return appointments.every(([a, b], i) => i === 0 || b <= appointments[i - 1][0] || appointments[i - 1][1] <= a);
}
`,
    },
    {
      name: 'Takes touching for overlapping',
      js: `
function canAttendAll(appointments) {
  const sorted = [...appointments].sort((x, y) => x[0] - y[0]);
  return sorted.every(([from], i) => i === 0 || from > sorted[i - 1][1]);
}
`,
    },
    {
      name: 'Expects the one named first to begin first',
      js: `
function canAttendAll(appointments) {
  return appointments.every(([a, b], i) => appointments.slice(i + 1).every(([c]) => c < a || c >= b));
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the order of the list', text: 'The appointments stand in the order in which they were made. Two that overlap can be far apart in the list, so comparing neighbours is only right after sorting.', wrong: 'Compares neighbours without sorting first', shows: { appointments: [[1, 4], [8, 9], [3, 5]] } },
    { title: 'Testing only one direction', text: 'Asking whether the second begins during the first is not enough. The first may also begin during the second. You need both comparisons, or the sorted order, which settles one of them.', wrong: 'Expects the one named first to begin first', shows: { appointments: [[6, 9], [4, 7]] } },
    { title: 'Using `<=` where `<` belongs', text: 'If an appointment ends at 5 and the next one begins at 5, this person makes it to both. Only a beginning strictly before the end is a clash.', wrong: 'Takes touching for overlapping', shows: { appointments: [[2, 5], [5, 8]] } },
  ],
  questions: [
    { q: 'Would sorting by the ends work too?', a: 'Yes. If two overlap, then in that order there are also two neighbours that do. The comparison stays the same: does the next one begin before this one has ended?' },
    { q: 'How do I find the pair that clashes?', a: 'Return the two neighbours instead of `false`. That gives you one pair. For all pairs, go on from each appointment as long as the next ones begin before it ends.' },
    { q: 'What if new appointments keep coming in?', a: 'Keep them in a sorted structure such as `TreeMap` or `std::map`. A new one only has to be compared with the one before and the one after its place, which takes about log n steps.' },
    { q: 'What if I cannot attend everything?', a: 'Then two other questions come up: how many of them can you attend at most, or how many people are needed for all. Both also begin with sorting.' },
  ],
}
