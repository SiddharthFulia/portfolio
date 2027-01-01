const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const span = ([a, b]) => `${a} to ${b}`
const rooms = (n) => `${n} ${n === 1 ? 'room' : 'rooms'}`

export default {
  rank: 96,
  title: 'How many rooms are needed',
  known: ['interval partitioning', 'interval graph colouring'],
  also: ['meeting rooms', 'minimum number of platforms', 'busiest moment'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['greedy', 'intervals', 'heap', 'sorting', 'sweep line'],
  topics: ['greedy-intervals', 'heaps', 'sorting'],
  about: 'Meetings overlap. How many rooms does a house need at least so that every meeting has one for itself?',

  task: [
    'For one day you know all `meetings`. Each is a pair `[from, to]` with `from < to`. Every meeting has to take place at its time and needs a room of its own while it lasts.',
    'Return the smallest number of rooms that is enough for all. A room is free again at the moment a meeting ends, so another one may begin there right away. Without meetings no room is needed.',
  ],
  call: {
    name: 'roomsNeeded',
    takes: { meetings: { type: 'int[][]', label: 'Meetings', min: 0, max: 1000000, least: 0, upTo: 100000, most: 8 } },
    gives: 'int',
    valid({ meetings }) {
      const odd = meetings.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no meeting. Write two numbers, the beginning before the end.`
    },
  },
  examples: [
    { in: { meetings: [[13, 15], [8, 16], [9, 11], [11, 13], [10, 12], [14, 17]] }, out: 3, why: 'Between 10 and 11 three meetings run at once: 8 to 16, 9 to 11 and 10 to 12. Never are there four at the same time.' },
    { in: { meetings: [[3, 5], [5, 8], [1, 3]] }, out: 1, why: 'Each one begins when another ends. One room is enough for all.' },
    { in: { meetings: [[0, 9], [1, 2], [4, 5], [7, 8]] }, out: 2, why: 'The long one overlaps all three short ones, but those can share the second room.' },
  ],
  limits: [
    { is: '0 to 100,000 meetings', so: 'Comparing each with each is 10 billion steps. Sorting them takes about 1.7 million.' },
    { is: 'Each time between 0 and 1,000,000', so: 'Whole numbers, such as minutes. Counting for every single minute would work too, but only as long as the times stay small.' },
  ],
  hints: [
    'If at some moment five meetings are running, how many rooms do you need at the very least? Could it be that this many are not enough?',
    'Go through the meetings in the order in which they begin. Of all rooms in use, which one is the first that could be free again?',
    'The one whose meeting ends earliest. If even that one is still busy, all are, and you have to open another room. What gives you the earliest end again and again?',
  ],
  asks: {
    views: { meetings: { type: 'intervals', label: 'meetings' } },
    *steps({ meetings }) {
      const draw = (say, tone = {}, at = {}) => ({ say, meetings: { bars: meetings, tone, at } })
      yield draw('Six meetings on one day, in no order. Each bar shows from when to when.')
      yield draw('8 to 16 and 9 to 11 overlap, so they need two different rooms.', { bad: [1, 2] })
      yield draw('9 to 11 and 11 to 13 can share a room. One ends exactly when the other begins.', { good: [2, 3] })
      yield draw('8 to 16 overlaps all the others. That does not mean six rooms: what counts is how many run at the same moment.', { now: [1], pair: [0, 2, 3, 4, 5] })
      yield draw('Between 10 and 11 there are three at once. So fewer than three rooms cannot be enough.', { good: [1, 2, 4] }, { from: 10 })
      yield draw('Three are enough: 8 to 16 alone, then 9 to 11, 11 to 13, 13 to 15 in one room, and the other two in the last one.', { now: [1], good: [0, 2, 3], pair: [4, 5] })
    },
  },
  cases: [
    { name: 'No meeting', in: { meetings: [] } },
    { name: 'One meeting', in: { meetings: [[4, 9]] } },
    { name: 'All at the same time', in: { meetings: [[2, 6], [2, 6], [2, 6], [2, 6]] } },
    { name: 'One after another', in: { meetings: [[0, 2], [2, 4], [4, 6], [6, 8]] } },
    { name: 'Inside each other', in: { meetings: [[0, 10], [1, 9], [2, 8], [3, 7]] } },
    { name: 'Many end when one begins', in: { meetings: [[0, 5], [1, 5], [2, 5], [5, 7], [5, 6]] } },
    { name: 'Two rooms are free before the next one', in: { meetings: [[0, 3], [1, 4], [5, 9], [6, 8], [7, 10]] } },
    { name: 'The latest meeting is named first', in: { meetings: [[20, 30], [10, 20], [0, 10]] } },
    { name: 'First and last possible time', in: { meetings: [[0, 1000000], [999999, 1000000], [0, 1]] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(0, 8)) => ({ meetings: r.list(n, () => { const a = r.int(0, n > 8 ? 900000 : 20); return [a, a + r.int(1, n > 8 ? 5000 : 7)] }) }),
  worst: (n) => ({ meetings: range(0, n).map((i) => (i * 7919) % n).map((k) => [k, k + Math.ceil(n / 3)]) }),

  approaches: [
    {
      id: 'count-at-each-start',
      name: 'Count at every beginning who is there',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For the beginning of each meeting all meetings are looked at once more.',
      idea: [
        'The number of rooms cannot be smaller than the number of meetings that run at the same moment. So look for the busiest moment of the day.',
        'It is enough to look at the moments when a meeting begins, because only then the number goes up. For each beginning count the meetings that have begun by then and have not ended yet.',
      ],
      right: 'Between two beginnings meetings can only end, so the largest number is reached at a beginning. That this many rooms are really enough is shown by handing them out in order: a new room is opened only when all others are busy at that moment.',
      use: 'For a few hundred meetings. It also tells you when the busiest moment is.',
      views: { meetings: { type: 'intervals', label: 'meetings' }, counts: { type: 'row', label: 'running when this one begins' } },
      *steps({ meetings }) {
        const counts = []
        let most = 0
        for (let i = 0; i < meetings.length; i++) {
          const t = meetings[i][0], there = range(0, meetings.length).filter((k) => meetings[k][0] <= t && t < meetings[k][1]), record = there.length > most
          counts.push(there.length)
          most = Math.max(most, there.length)
          yield { at: 'count', say: `At the moment ${t} ${there.length === 1 ? `only ${span(meetings[i])} is running` : `there are ${there.length}: ${words(there.map((k) => span(meetings[k])))}`}.${record ? ' That is the most so far.' : ''}`, vars: { moment: t, most }, meetings: { bars: meetings, tone: { now: [i], pair: there.filter((k) => k !== i) }, at: { moment: t } }, counts: { cells: counts, tone: { [record ? 'good' : 'now']: [i] } } }
        }
        yield { at: 'end', say: most ? `At the busiest moment ${most} ${most === 1 ? 'meeting is' : 'meetings are'} running. So ${rooms(most)} ${most === 1 ? 'is' : 'are'} needed.` : 'There is no meeting, so no room is needed.', vars: { most }, meetings: { bars: meetings }, counts: { cells: counts, tone: { good: most ? [counts.indexOf(most)] : [] } } }
        return most
      },
      code: {
        python: `
def rooms_needed(meetings):
    most = 0
    for moment, _ in meetings:                    #@ count
        running = 0                               #@ count
        for start, end in meetings:               #@ count
            if start <= moment < end:             #@ count
                running += 1                      #@ count
        if running > most:
            most = running
    return most                                   #@ end
`,
        js: `
function roomsNeeded(meetings) {
  let most = 0;
  for (const [moment] of meetings) {              //@ count
    let running = 0;                              //@ count
    for (const [from, to] of meetings) {          //@ count
      if (from <= moment && moment < to) running++;   //@ count
    }
    if (running > most) most = running;
  }
  return most;                                    //@ end
}
`,
        java: `
class Solution {
  static int roomsNeeded(int[][] meetings) {
    int most = 0;
    for (int[] one : meetings) {                  //@ count
      int moment = one[0], running = 0;           //@ count
      for (int[] other : meetings) {              //@ count
        if (other[0] <= moment && moment < other[1]) running++;   //@ count
      }
      most = Math.max(most, running);
    }
    return most;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int roomsNeeded(const vector<vector<int>>& meetings) {
  int most = 0;
  for (const auto& one : meetings) {              //@ count
    int moment = one[0], running = 0;             //@ count
    for (const auto& other : meetings) {          //@ count
      if (other[0] <= moment && moment < other[1]) running++;   //@ count
    }
    most = max(most, running);
  }
  return most;                                    //@ end
}
`,
      },
    },
    {
      id: 'room-that-is-free-first',
      name: 'Hand out the room that is free first',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting comes first. Then each meeting puts one entry into the heap and takes at most one out, each for about log n steps.',
      idea: [
        'Sort the meetings by their beginnings and hand out rooms like a receptionist. For each room in use you only have to know when it becomes free.',
        'Keep these times in a heap with the earliest on top. If the room on top is free when the next meeting begins, use it again: its time is replaced by the new end. If not, open a new room. In the end the heap has one entry for each room.',
      ],
      right: 'A new room is opened only if even the room that is free first is still busy. Then all rooms are busy at this very moment, and together with the new meeting that makes one more than there were rooms. Every plan needs that many, so no plan can do with fewer.',
      use: 'When each meeting should also be told its room: write the number of the room beside the time in the heap.',
      views: { meetings: { type: 'intervals', label: 'meetings, sorted by beginning' }, busy: { type: 'heap', label: 'rooms, by the time they are free' }, plan: { type: 'intervals', label: 'one line for each room' } },
      *steps({ meetings }) {
        const list = [...meetings].sort((x, y) => x[0] - y[0]), free = [], placed = [], lines = []
        // The rooms as a heap: [free at, number of the room]
        const draw = (at, say, i, tone = {}, last = 'good') => ({ at, say, vars: { ...(i === undefined ? {} : { from: list[i][0], to: list[i][1] }), rooms: free.length }, meetings: { bars: list, tone: { kept: range(0, i ?? 0), now: i === undefined ? [] : [i] } }, busy: { cells: free.map((f) => f[0]), tone }, plan: { bars: placed, row: lines, tone: { [last]: at === 'open' || at === 'again' ? [placed.length - 1] : [] } } })
        yield draw('sort', list.length ? 'Sort the meetings by when they begin. No room is in use yet.' : 'There is no meeting to sort, so no room is needed.')
        for (let i = 0; i < list.length; i++) {
          const [from, to] = list[i]
          let at
          if (free.length && free[0][0] <= from) {
            const [since, room] = free[0]
            yield draw('look', `${span(list[i])}: the room on top is free ${since === from ? `just at ${since}` : `since ${since}`}. Use it again.`, i, { good: [0] })
            free[0] = [to, room]
            for (at = 0; ;) {
              let least = at
              for (const kid of [2 * at + 1, 2 * at + 2]) if (kid < free.length && free[kid][0] < free[least][0]) least = kid
              if (least === at) break
              ;[free[at], free[least]] = [free[least], free[at]]
              at = least
            }
            placed.push(list[i])
            lines.push(room)
            yield draw('again', `Room ${room + 1} is taken until ${to} now. The next one to be free is on top: at ${free[0][0]}.`, i, { now: [at] })
          } else {
            if (free.length) yield draw('look', `${span(list[i])}: the first room to be free is busy until ${free[0][0]}. So all are busy at ${from}.`, i, { bad: [0] })
            free.push([to, free.length])
            placed.push(list[i])
            lines.push(free.length - 1)
            for (at = free.length - 1; at > 0 && free[at][0] < free[(at - 1) >> 1][0]; at = (at - 1) >> 1) [free[at], free[(at - 1) >> 1]] = [free[(at - 1) >> 1], free[at]]
            yield draw('open', `Open room ${free.length} for ${span(list[i])}. It is free again at ${to}.`, i, { now: [at] })
          }
        }
        yield draw('end', `All meetings have a room. ${free.length === 1 ? 'One was' : `${free.length} were`} opened, and fewer cannot be enough.`)
        return free.length
      },
      code: {
        python: `
import heapq

def rooms_needed(meetings):
    free = []
    for start, end in sorted(meetings):           #@ sort
        if free and free[0] <= start:             #@ look
            heapq.heapreplace(free, end)          #@ again
        else:                                     #@ open
            heapq.heappush(free, end)             #@ open
    return len(free)                              #@ end
`,
        js: `
function roomsNeeded(meetings) {
  const sorted = [...meetings].sort((x, y) => x[0] - y[0]);   //@ sort
  const free = [];
  for (const [from, to] of sorted) {
    if (free.length > 0 && free[0] <= from) {     //@ look
      free[0] = to;                               //@ again
      sink(free);                                 //@ again
    } else {                                      //@ open
      free.push(to);                              //@ open
      rise(free);                                 //@ open
    }
  }
  return free.length;                             //@ end
}

function rise(heap) {
  let i = heap.length - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function sink(heap) {
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int roomsNeeded(int[][] meetings) {
    int[][] sorted = meetings.clone();
    Arrays.sort(sorted, (x, y) -> Integer.compare(x[0], y[0]));   //@ sort
    PriorityQueue<Integer> free = new PriorityQueue<>();
    for (int[] next : sorted) {
      if (!free.isEmpty() && free.peek() <= next[0]) {            //@ look
        free.poll();                                              //@ again
        free.add(next[1]);                                        //@ again
      } else {                                                    //@ open
        free.add(next[1]);                                        //@ open
      }
    }
    return free.size();                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int roomsNeeded(vector<vector<int>> meetings) {
  sort(meetings.begin(), meetings.end());                         //@ sort
  priority_queue<int, vector<int>, greater<int>> free;
  for (const auto& next : meetings) {
    if (!free.empty() && free.top() <= next[0]) {                 //@ look
      free.pop();                                                 //@ again
      free.push(next[1]);                                         //@ again
    } else {                                                      //@ open
      free.push(next[1]);                                         //@ open
    }
  }
  return free.size();                                             //@ end
}
`,
      },
    },
    {
      id: 'beginnings-and-ends-apart',
      name: 'Sort beginnings and ends separately',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two lists are sorted. After that both are walked through once, side by side.',
      idea: [
        'For the number of rooms it does not matter **which** meeting ends, only that one ends. So take the pairs apart: one sorted list of all beginnings and one of all ends.',
        'Go through the beginnings. If the next end that has not been used up is not later than this beginning, a room has become free: use up this end and no new room is needed. Otherwise open one.',
      ],
      right: 'Every end up to now has left one empty room behind, whichever meeting it belongs to, and `e` counts how many of these rooms have been taken again. If there is another end that is not later than this beginning, a room stands empty. If not, all are busy, and then as many meetings run at once as there are rooms, plus the new one.',
      use: 'The shortest code, and very fast, because it only sorts plain numbers. If you have to say who goes where, take the heap.',
      views: { begins: { type: 'row', label: 'beginnings, sorted' }, ends: { type: 'row', label: 'ends, sorted' }, meetings: { type: 'intervals', label: 'meetings' } },
      *steps({ meetings }) {
        const begins = meetings.map((x) => x[0]).sort((a, b) => a - b), ends = meetings.map((x) => x[1]).sort((a, b) => a - b), n = meetings.length
        let e = 0, open = 0
        const draw = (at, say, i, tone = {}) => ({ at, say, vars: { ...(i === undefined ? {} : { from: begins[i], end: ends[e] ?? null }), rooms: open }, begins: { cells: begins, at: { i: i ?? null }, tone: { kept: range(0, i ?? n), now: i === undefined ? [] : [i] } }, ends: { cells: ends, at: { e: i === undefined ? null : e }, tone: { gone: range(0, e), ...tone } }, meetings: { bars: meetings, at: { now: i === undefined ? null : begins[i] } } })
        yield { at: 'sort', say: n ? 'Take the pairs apart. Sort all beginnings and, separately, all ends.' : 'There is no meeting, so both lists are empty.', vars: { rooms: 0 }, begins: { cells: begins }, ends: { cells: ends }, meetings: { bars: meetings } }
        for (let i = 0; i < n; i++) {
          if (ends[e] <= begins[i]) {
            const step = draw('again', `At ${begins[i]} one begins. The next end is ${ends[e]}, ${ends[e] === begins[i] ? 'just in time' : 'already over'}. So a room is free, and no new one is needed.`, i, { good: [e] })
            yield step
            e++
          } else {
            open++
            yield draw('open', `At ${begins[i]} one begins. The next end is not before ${ends[e]}, so nothing is free. Open room ${open}.`, i, { bad: [e] })
          }
        }
        yield draw('end', `All ${n} beginnings are done. ${open === 1 ? 'One room was' : `${open} rooms were`} opened.`)
        return open
      },
      code: {
        python: `
def rooms_needed(meetings):
    begins = sorted(m[0] for m in meetings)       #@ sort
    ends = sorted(m[1] for m in meetings)         #@ sort
    rooms = e = 0
    for start in begins:
        if ends[e] <= start:                      #@ again
            e += 1                                #@ again
        else:                                     #@ open
            rooms += 1                            #@ open
    return rooms                                  #@ end
`,
        js: `
function roomsNeeded(meetings) {
  const begins = meetings.map((m) => m[0]).sort((a, b) => a - b);   //@ sort
  const ends = meetings.map((m) => m[1]).sort((a, b) => a - b);     //@ sort
  let rooms = 0, e = 0;
  for (const from of begins) {
    if (ends[e] <= from) {                        //@ again
      e++;                                        //@ again
    } else {                                      //@ open
      rooms++;                                    //@ open
    }
  }
  return rooms;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int roomsNeeded(int[][] meetings) {
    int n = meetings.length;
    int[] begins = new int[n], ends = new int[n];
    for (int i = 0; i < n; i++) {
      begins[i] = meetings[i][0];
      ends[i] = meetings[i][1];
    }
    Arrays.sort(begins);                          //@ sort
    Arrays.sort(ends);                            //@ sort
    int rooms = 0, e = 0;
    for (int from : begins) {
      if (ends[e] <= from) {                      //@ again
        e++;                                      //@ again
      } else {                                    //@ open
        rooms++;                                  //@ open
      }
    }
    return rooms;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int roomsNeeded(const vector<vector<int>>& meetings) {
  vector<int> begins, ends;
  for (const auto& m : meetings) {
    begins.push_back(m[0]);
    ends.push_back(m[1]);
  }
  sort(begins.begin(), begins.end());             //@ sort
  sort(ends.begin(), ends.end());                 //@ sort
  int rooms = 0, e = 0;
  for (int from : begins) {
    if (ends[e] <= from) {                        //@ again
      e++;                                        //@ again
    } else {                                      //@ open
      rooms++;                                    //@ open
    }
  }
  return rooms;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts how many the busiest meeting overlaps',
      js: `
function roomsNeeded(meetings) {
  let most = 0;
  for (const [a, b] of meetings) most = Math.max(most, meetings.filter(([c, d]) => c < b && a < d).length);
  return most;
}
`,
    },
    {
      name: 'Opens a room whenever the one before is still running',
      js: `
function roomsNeeded(meetings) {
  const sorted = [...meetings].sort((x, y) => x[0] - y[0]);
  return sorted.filter(([from], i) => i === 0 || from < sorted[i - 1][1]).length;
}
`,
    },
    {
      name: 'Lets a room be free only after the end',
      js: `
function roomsNeeded(meetings) {
  let most = 0;
  for (const [t] of meetings) most = Math.max(most, meetings.filter(([a, b]) => a <= t && t <= b).length);
  return most;
}
`,
    },
    {
      name: 'Hands out rooms in the order of the list',
      js: `
function roomsNeeded(meetings) {
  const free = [];
  for (const [from, to] of meetings) {
    const room = free.findIndex((t) => t <= from);
    if (room < 0) free.push(to); else free[room] = to;
  }
  return free.length;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting everybody who overlaps one meeting', text: 'A meeting of a whole day overlaps all short ones, but these can follow each other in a single room. What counts is how many run at the same moment, not how many ever meet a certain one.', wrong: 'Counts how many the busiest meeting overlaps', shows: { meetings: [[0, 9], [1, 2], [4, 5], [7, 8]] } },
    { title: 'Looking only at the meeting before', text: 'The room of the last meeting may be busy while another one has been free for a while. Ask for the earliest end of all rooms, not for that of the neighbour.', wrong: 'Opens a room whenever the one before is still running', shows: { meetings: [[0, 2], [1, 6], [3, 5]] } },
    { title: 'Forgetting to sort', text: 'If a late meeting is served first, its room looks busy to all the earlier ones. The rule about the first free room only works when the meetings come in the order of their beginnings.', wrong: 'Hands out rooms in the order of the list', shows: { meetings: [[5, 8], [1, 3]] } },
    { title: 'Getting the equal case wrong', text: 'A room is free at the very end of a meeting. So the test is `end <= from`. If you mix beginnings and ends into one list, the ends have to come first when the times are equal.', wrong: 'Lets a room be free only after the end', shows: { meetings: [[1, 3], [3, 5]] } },
  ],
  questions: [
    { q: 'Why is the busiest moment always enough?', a: 'Because a new room is opened only when all others are busy at the same time. If the plan has five rooms, there was a moment with five meetings at once, and then nobody can do with four.' },
    { q: 'Does it matter which free room I take?', a: 'For the number of rooms it does not. Any free one will do. Taking the one that is free first has the advantage that a single look tells you whether there is a free one at all.' },
    { q: 'Would sorting by the ends work as well?', a: 'No. With 0 to 1, 0 to 2, 3 to 4 and 1 to 5 the same rule in the order of the ends opens three rooms, although two are enough. Only in the order of the beginnings has everything been placed that runs when the next meeting begins.' },
    { q: 'How do I find out who meets where?', a: 'Give each room a number and store it in the heap beside the time. The meeting gets the number that comes off the top, or a new one.' },
    { q: 'Can it be done without sorting?', a: 'If the times are small whole numbers, yes. Add 1 at each beginning and take 1 away at each end in an array over all minutes, then walk over it and remember the largest sum.' },
  ],
}
