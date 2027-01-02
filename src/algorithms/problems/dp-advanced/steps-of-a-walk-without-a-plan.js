const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const dec = (x) => String(Math.round(x * 100) / 100).replace('-', '−')
// Rooms from which one of `starts` can be reached
const behind = (doors, starts) => { const seen = doors.map((_, r) => starts.includes(r)), next = [...starts], back = doors.map(() => []); doors.forEach((list, r) => list.forEach((to) => back[to].push(r))); while (next.length) for (const r of back[next.pop()]) if (!seen[r]) { seen[r] = true; next.push(r) } return seen }
const lostOf = (doors) => { const out = behind(doors, [doors.length - 1]); return behind(doors, range(0, doors.length).filter((r) => !out[r])) }
const solved = (doors) => {
  const n = doors.length, lost = lostOf(doors), open = range(0, n).filter((r) => !lost[r]), chance = doors.map(() => Array(n).fill(0)), passed = doors.map((_, r) => (r < n - 1 ? 1 : 0)), average = Array(n).fill(-1)
  for (const r of open) for (const to of doors[r]) chance[r][to] += 1 / doors[r].length
  open.slice(0, -1).forEach((r, at) => {
    const later = open.slice(at + 1), leave = later.reduce((t, j) => t + chance[r][j], 0)
    passed[r] /= leave
    for (const j of later) chance[r][j] /= leave
    for (const i of later) { const into = chance[i][r]; if (into) { passed[i] += into * passed[r]; for (const j of later) chance[i][j] += into * chance[r][j] } }
  })
  for (const at of range(0, open.length).reverse()) average[open[at]] = open.slice(at + 1).reduce((t, j) => t + chance[open[at]][j] * average[j], passed[open[at]])
  return average
}
const drawn = (doors, tone = {}, more = {}) => ({ nodes: doors.map((_, r) => r), edges: doors.flatMap((list, r) => [...new Set(list)].map((to) => [r, to])), tone, ...more })
const lollipop = (n) => { const m = Math.max(2, Math.floor((2 * n) / 3)); return range(0, n).map((r) => (r === n - 1 ? [] : r < m ? [...range(0, m).filter((x) => x !== r), ...(r === m - 1 ? [m] : [])] : [r - 1, r + 1])) }
const MAZE = { type: 'graph', label: 'rooms and doors', directed: true }

export default {
  rank: 21025,
  title: 'Steps of a walk without a plan',
  known: ['hitting time', 'absorbing Markov chain'],
  also: ['expected number of steps to the exit', 'random walk on a directed graph', 'state elimination without subtraction'],
  level: 'very hard',
  sections: ['graph-search', 'number-theory'],
  parts: { 'dp-advanced': 'chance', 'graph-search': 'states-as-points', 'number-theory': 'combinatorics' },
  tags: ['probability', 'graph', 'maths', 'matrix', 'depth-first search'],
  topics: ['graphs', 'graph-traversal'],
  about: 'In a hall of mirrors a visitor takes any door, again and again. How many doors does he need on average, and when is there no answer?',

  task: [
    'In a hall of mirrors all doors open in one direction only. `doors[i]` tells to which rooms the doors of room `i` lead, with the rooms counted from 0. Two doors may lead to the same room, and a door may lead back into its own room. The last room has no doors, because there is the exit. Another room can have no doors as well, and whoever gets in there is stuck.',
    'A visitor has no plan. In each room he takes one of its doors, all with the same chance, until he stands in the last room. Return for every room through how many doors he goes on average when he starts there. If he can get into a room from which no way leads to the exit, there is no average, so the answer for such a start is -1. A deviation of a millionth is accepted.',
  ],
  call: {
    name: 'averageDoors',
    takes: { doors: { type: 'int[][]', label: 'Where the doors lead, per room', min: 0, max: 199, least: 1, upTo: 200, most: 6 } },
    gives: 'double[]',
    valid({ doors }) {
      const n = doors.length, far = doors.flat().find((to) => to >= n)
      if (far !== undefined) return `There is no room ${far}. With ${n} ${n === 1 ? 'room' : 'rooms'} the last one is ${n - 1}.`
      if (doors[n - 1].length) return 'The last room is the exit, so its list has to be empty.'
      if (doors.some((list) => list.length > 200)) return 'A room has 200 doors at most.'
      if (solved(doors).some((x) => x > 1e7)) return 'From some room he would go through more than 10,000,000 doors on average.'
    },
  },
  examples: [
    { in: { doors: [[1, 2], [0, 3], [1], []] }, out: [5, 3.5, 4.5, 0], why: 'From room 2 he always goes to room 1, so it takes one door more: 4.5 and 3.5. From room 0 it is 1 door plus the middle of 3.5 and 4.5, which makes 5.' },
    { in: { doors: [[1, 2], [3], [2], []] }, out: [-1, 1, -1, 0], why: 'The only door of room 2 leads back into it. From room 0 he can have luck and take the other door, but he can also end up in room 2 for ever. So there is no average for either of them.' },
    { in: { doors: [[0, 0, 1], []] }, out: [3, 0], why: 'Two of three doors lead back. He gets out with a third of his tries, and that takes 3 tries on average.' },
    { in: { doors: [[2], [0, 2], []] }, out: [1, 1.5, 0], why: 'From room 1 he needs 1 door or 2, each in half of the cases.' },
  ],
  limits: [
    { is: '1 to 200 rooms', so: 'One equation for each room. 200 equations with 200 unknowns are solved in fewer than 200³ = 8 million small steps.' },
    { is: 'Up to 200 doors in a room', so: 'There can be a door to every room, 40,000 in all. Several doors to the same room count one by one.', met: ({ doors }) => doors.some((list) => list.length === 200) },
    { is: 'No average is above 10,000,000', so: 'But it can come close to that, and 22 rooms are enough. So do not follow the visitor door by door.', met: ({ doors }) => solved(doors).some((x) => x > 4e6) },
  ],
  hints: [
    'If you knew the averages of all rooms behind the doors of a room, its own one would be 1 plus their middle value. The trouble is that rooms lead back to each other, so there is no order in which everything needed is known already.',
    'First find the rooms with no answer. Go backwards through the doors twice: once from the exit, to see who can get out at all, and once from all those who cannot.',
    'Close the rooms one after the other. Whoever would have gone into a closed room is sent on to where he would have come out, and is charged for the doors he would have gone through inside. When only the exit is left, go back the same way.',
  ],
  asks: {
    views: { maze: { ...MAZE, label: 'rooms and doors, below: the average' } },
    *steps({ doors }) {
      yield { say: 'Four rooms, and the arrows are the doors. Room 3 has the exit. He starts in room 0.', maze: drawn(doors, { now: [0], good: [3] }, { notes: {} }) }
      yield { say: 'Perhaps he goes 0, 1, 3. That is 2 doors. This happens in a quarter of all cases.', maze: drawn(doors, { now: [0, 1], good: [3] }, { paths: { now: [[0, 1], [1, 3]] } }) }
      yield { say: 'Or 0, 2, 1, 3, that is 3 doors, in another quarter. Otherwise he comes back to room 0 and begins anew.', maze: drawn(doors, { now: [0, 2, 1], good: [3] }, { paths: { now: [[0, 2], [2, 1], [1, 3]] } }) }
      const all = solved(doors)
      yield { say: `So some walks are long. If very many visitors start in room 0, they need ${dec(all[0])} doors on average.`, maze: drawn(doors, { now: [0], good: [3] }, { notes: { 0: dec(all[0]) } }) }
      yield { say: `The same for the other starts. At the exit it is 0. Return ${all.map(dec).join(', ')}.`, maze: drawn(doors, { good: [0, 1, 2, 3] }, { notes: Object.fromEntries(all.map((x, r) => [r, dec(x)])) }) }
    },
  },
  hidden: [
    { name: 'Nothing but the exit', in: { doors: [[]] }, breaks: 'Dividing by the number of doors. The only room has none, and he is there already.' },
    { name: 'Nobody gets out', in: { doors: [[1], [0, 1], []] }, breaks: 'Going round for ever between two rooms. The numbers would grow without end, so this has to be seen beforehand.' },
    { name: 'A room without doors on the way', in: { doors: [[1, 4], [2, 0], [], [0], []] }, breaks: 'Taking every room without doors for the exit. Here he is stuck in room 2.', catches: ['Believes that one way out is enough', 'Counts the doors of the shortest way'] },
    { name: 'The same room behind three doors', in: { doors: [[1, 1, 1, 3], [0, 0, 2], [3], []] }, breaks: 'Keeping the rooms behind the doors as a set. Three doors to room 1 make it three times as likely.', catches: ['Counts two doors to the same room as one'] },
    { name: 'A trap far from the start', in: { doors: [[1], [2], [0, 3, 6], [4, 6], [5], [4], []] }, breaks: 'Looking only one door ahead. From room 0 the trap is four doors away, and he can still fall into it.', catches: ['Believes that one way out is enough'] },
    { name: 'Back to the start, ten rooms', in: { doors: [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], []] }, breaks: 'Ending the count too early. With only ten rooms he already needs 1,022 doors on average.', catches: ['Follows the visitor for 1,000 doors only', 'Asks again while a room is still open'] },
    { name: 'A corridor of fourteen rooms', in: { doors: [[1], ...range(1, 13).map((r) => [r - 1, r + 1]), []] }, breaks: 'Believing that he gets forward. He goes back as often as on, and needs 169 doors for 13 rooms.', catches: ['Counts the doors of the shortest way', 'Follows the visitor for 1,000 doors only', 'Asks again while a room is still open'] },
    { name: 'Back to the start, twenty-two rooms', size: 22, make: (r, n) => { const k = Math.min(22, n); return { doors: range(0, k).map((i) => (i === k - 1 ? [] : [i + 1, 0])) } }, want: ({ doors }) => doors.map((_, i) => 2 ** doors.length - 2 ** (i + 1)), breaks: 'Following the visitor door by door. With only 22 rooms he needs more than 4 million doors on average.', catches: ['let-the-numbers-settle', 'Follows the visitor for 1,000 doors only'] },
    { name: 'A large hall and a long corridor', size: 200, make: (r, n) => ({ doors: lollipop(n) }), breaks: 'Repeating a rule until nothing moves any more. 133 rooms are all joined, and the corridor to the exit begins in one of them.', catches: ['let-the-numbers-settle', 'Follows the visitor for 1,000 doors only', 'Counts the doors of the shortest way'] },
    { name: 'The longest corridor', size: 200, make: (r, n) => ({ doors: range(0, n).map((i) => (i === n - 1 ? [] : i ? [i - 1, i + 1] : [1])) }), want: ({ doors }) => doors.map((_, i) => (doors.length - 1) ** 2 - i * i), breaks: 'The same in a narrow place. A million rounds over 200 rooms are too many for a slow language.', catches: ['let-the-numbers-settle: python', 'Follows the visitor for 1,000 doors only'], near: ['let-the-numbers-settle: js, java, cpp'] },
    { name: 'A door to every room, everywhere', size: 200, make: (r, n) => ({ doors: range(0, n).map((i) => (i === n - 1 ? [] : range(0, n))) }), want: ({ doors }) => doors.map((_, i) => (i < doors.length - 1 ? doors.length : 0)), breaks: 'A table that is full from the start. Every closed room has to be passed on to all others.', catches: ['Counts the doors of the shortest way'], near: ['let-the-numbers-settle'] },
    { name: 'Most rooms, by chance', size: 200, make: 'random', breaks: 'Rooms that are closed in any order, with many doors that lead back to them.', catches: ['Counts the doors of the shortest way', 'Asks again while a room is still open'] },
    { name: 'Most rooms, and one dead end', size: 200, make: (r, n) => { const stuck = n - 2, half = n >> 1; return { doors: range(0, n).map((i) => (i >= stuck ? [] : i < half ? [r.int(0, half - 1), r.int(0, half - 1), (i + 1) % half, ...(i % 7 ? [] : [n - 1])] : [r.int(0, n - 1), i + 1, r.int(0, half - 1)])) } }, breaks: 'A single room without doors. Half of the others lead there in the end, one way or another, and the other half never does.', catches: ['Believes that one way out is enough'] },
  ],
  random: (r, n) => {
    const k = n || r.int(1, 6), free = range(0, k).map((i) => (i === k - 1 ? [] : r.list(r.int(n || r.chance(0.9) ? 1 : 0, n ? 4 : 3), () => r.int(0, k - 1))))
    if (k > 1 && (n || r.chance(0.8))) free[r.int(0, k - 2)].push(k - 1)
    return { doors: free }
  },
  worst: (n) => { const k = Math.min(200, n); return { doors: range(0, k).map((i) => (i === k - 1 ? [] : range(0, k))) } },

  approaches: [
    {
      id: 'let-the-numbers-settle',
      name: 'Repeat the rule until the numbers settle',
      time: 'O(D · A · log A)', space: 'O(n + D)',
      growth: false,
      cost: 'D is the number of doors and A the largest average. Each round looks through every door once, and about A rounds are needed for each digit that is to be right. An average of a million makes some 30 million rounds.',
      idea: [
        'The average of a room is 1 plus the middle value of the averages behind its doors. Begin with 0 everywhere and work this out for all rooms at once, then again with the new numbers, and so on.',
        'After 5 rounds the numbers say how many of the next 5 doors he goes through on average before he is out. With each round one more door is looked at, so the numbers only rise, and slower and slower.',
        'Before that, find the rooms that have no average: go backwards from the exit to see who can get out, and then backwards from all who cannot.',
      ],
      right: 'The growth in a round is the chance that he is still inside after that many doors. If this is at most c for all starts, then those who are still inside need at most the largest average more. So what is missing in the end is less than c times the largest average, and the rounds stop when this is below a ten-millionth.',
      use: 'When the exit is found soon from everywhere, also with very many rooms and few doors, where a full table would not fit.',
      views: { maze: { ...MAZE, label: 'red: no average' }, numbers: { type: 'grid', label: 'averages after so many rounds' } },
      *steps({ doors }) {
        const n = doors.length, lost = lostOf(doors), rooms = range(0, n - 1).filter((r) => !lost[r]), stuck = range(0, n).filter((r) => lost[r]), names = range(0, n).map((r) => `room ${r}`), rows = []
        let average = Array(n).fill(0)
        const table = (tone) => ({ rows: rows.map(([, row]) => row.map((x, r) => (lost[r] ? '−1' : dec(x)))), left: rows.map(([name]) => name), top: names.map((_, r) => r), tone })
        rows.push(['start', average])
        yield { at: 'lost', say: stuck.length ? `From ${stuck.length > 1 ? 'rooms' : 'room'} ${spoken(stuck)} he can get to where no way leads out. No average there, so −1. All others start with 0.` : 'From every room there is a way to the exit, and no trap on the way, so every start has an average. All numbers begin with 0.', vars: {}, maze: drawn(doors, { bad: stuck, good: [n - 1] }), numbers: table({}) }
        for (let round = 1; ; round++) {
          const was = average
          average = was.map((x, r) => (rooms.includes(r) ? 1 + doors[r].reduce((t, to) => t + was[to], 0) / doors[r].length : x))
          const change = Math.max(0, ...rooms.map((r) => average[r] - was[r])), done = change * Math.max(...average) < 1e-7
          if (round > 4 && !done && ![10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10240].includes(round)) continue
          if (rows.length > 6) rows.splice(1, 1)
          rows.push([`${round}`, average])
          const r = rooms[0], inside = r === undefined ? '' : doors[r].map((to) => dec(was[to])).join(' + ')
          if (r === undefined) { yield { at: ['round', 'stop'], say: 'There is no room whose number could change.', vars: { change: 0 }, numbers: table({ now: [] }) } } else {
            yield {
              at: ['round', ...(done ? ['stop'] : [])],
              say: done ? `After ${round} rounds even the largest change is so small that nothing worth mentioning is missing. Stop.` : round > 4 ? `After ${round} rounds. The numbers still rise, but the largest change is down to ${change < 0.1 ? 'less than a tenth' : dec(change)}.` : `Round ${round}, all rooms at once. Room ${r}: 1 + ${doors[r].length > 1 ? `(${inside}) / ${doors[r].length}` : inside} = ${dec(average[r])}.`,
              vars: { change: Number(change.toPrecision(2)) }, numbers: table({ now: rooms.map((x) => [rows.length - 1, x]) }),
            }
          }
          if (done) break
        }
        const answer = average.map((x, r) => (lost[r] ? -1 : x))
        yield { at: 'end', say: `Return ${answer.map(dec).join(', ')}.`, vars: {}, numbers: table({ good: range(0, n).map((r) => [rows.length - 1, r]) }) }
        return answer
      },
      code: {
        python: `
def average_doors(doors):
    n = len(doors)
    back = [[] for _ in range(n)]
    for r, leads in enumerate(doors):
        for to in leads:
            back[to].append(r)

    def behind(starts):
        seen = [False] * n
        for r in starts:
            seen[r] = True
        waiting = list(starts)
        while waiting:
            for r in back[waiting.pop()]:
                if not seen[r]:
                    seen[r] = True
                    waiting.append(r)
        return seen

    gets_out = behind([n - 1])
    lost = behind([r for r in range(n) if not gets_out[r]])   #@ lost
    rooms = [r for r in range(n - 1) if not lost[r]]
    average = [0.0] * n
    while True:
        later = average[:]
        for r in rooms:
            later[r] = 1 + sum([average[to] for to in doors[r]]) / len(doors[r])
        change = max([later[r] - average[r] for r in rooms], default=0)   #@ round
        average = later
        if change * max(average) < 1e-7:
            break                              #@ stop
    return [-1.0 if lost[r] else average[r] for r in range(n)]   #@ end
`,
        js: `
function averageDoors(doors) {
  const n = doors.length, back = doors.map(() => []);
  doors.forEach((list, r) => list.forEach((to) => back[to].push(r)));
  function behind(starts) {
    const seen = new Array(n).fill(false), waiting = starts.slice();
    for (const r of starts) seen[r] = true;
    while (waiting.length) {
      for (const r of back[waiting.pop()]) {
        if (!seen[r]) {
          seen[r] = true;
          waiting.push(r);
        }
      }
    }
    return seen;
  }
  const getsOut = behind([n - 1]), all = [...doors.keys()];
  const lost = behind(all.filter((r) => !getsOut[r]));   //@ lost
  let average = new Array(n).fill(0), later = new Array(n).fill(0);
  while (true) {
    let change = 0, largest = 0;               //@ round
    for (let r = 0; r < n - 1; r++) {
      if (lost[r]) continue;
      let sum = 0;
      for (const to of doors[r]) sum += average[to];
      later[r] = 1 + sum / doors[r].length;
      change = Math.max(change, later[r] - average[r]);
      largest = Math.max(largest, later[r]);
    }
    [average, later] = [later, average];
    if (change * largest < 1e-7) break;        //@ stop
  }
  return average.map((x, r) => (lost[r] ? -1 : x));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] averageDoors(int[][] doors) {
    int n = doors.length;
    boolean[] atExit = new boolean[n], stuck = new boolean[n];
    atExit[n - 1] = true;
    boolean[] getsOut = behind(doors, atExit);
    for (int r = 0; r < n; r++) stuck[r] = !getsOut[r];
    boolean[] lost = behind(doors, stuck);     //@ lost
    double[] average = new double[n], later = new double[n];
    while (true) {
      double change = 0, largest = 0;          //@ round
      for (int r = 0; r < n - 1; r++) {
        if (lost[r]) continue;
        double sum = 0;
        for (int to : doors[r]) sum += average[to];
        later[r] = 1 + sum / doors[r].length;
        change = Math.max(change, later[r] - average[r]);
        largest = Math.max(largest, later[r]);
      }
      double[] old = average;
      average = later;
      later = old;
      if (change * largest < 1e-7) break;      //@ stop
    }
    for (int r = 0; r < n; r++) if (lost[r]) average[r] = -1;
    return average;                            //@ end
  }

  static boolean[] behind(int[][] doors, boolean[] starts) {
    int n = doors.length;
    List<List<Integer>> back = new ArrayList<>();
    for (int r = 0; r < n; r++) back.add(new ArrayList<>());
    for (int r = 0; r < n; r++) for (int to : doors[r]) back.get(to).add(r);
    boolean[] seen = starts.clone();
    Deque<Integer> waiting = new ArrayDeque<>();
    for (int r = 0; r < n; r++) if (seen[r]) waiting.push(r);
    while (!waiting.isEmpty()) {
      for (int r : back.get(waiting.pop())) {
        if (!seen[r]) {
          seen[r] = true;
          waiting.push(r);
        }
      }
    }
    return seen;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<char> behind(vector<vector<int>>& doors, vector<char> seen) {
  int n = doors.size();
  vector<vector<int>> back(n);
  for (int r = 0; r < n; r++) for (int to : doors[r]) back[to].push_back(r);
  vector<int> waiting;
  for (int r = 0; r < n; r++) if (seen[r]) waiting.push_back(r);
  while (!waiting.empty()) {
    int room = waiting.back();
    waiting.pop_back();
    for (int r : back[room]) {
      if (!seen[r]) {
        seen[r] = 1;
        waiting.push_back(r);
      }
    }
  }
  return seen;
}

vector<double> averageDoors(vector<vector<int>>& doors) {
  int n = doors.size();
  vector<char> atExit(n, 0), stuck(n, 0);
  atExit[n - 1] = 1;
  vector<char> getsOut = behind(doors, atExit);
  for (int r = 0; r < n; r++) stuck[r] = !getsOut[r];
  vector<char> lost = behind(doors, stuck);    //@ lost
  vector<double> average(n, 0), later(n, 0);
  while (true) {
    double change = 0, largest = 0;            //@ round
    for (int r = 0; r < n - 1; r++) {
      if (lost[r]) continue;
      double sum = 0;
      for (int to : doors[r]) sum += average[to];
      later[r] = 1 + sum / doors[r].size();
      change = max(change, later[r] - average[r]);
      largest = max(largest, later[r]);
    }
    swap(average, later);
    if (change * largest < 1e-7) break;        //@ stop
  }
  for (int r = 0; r < n; r++) if (lost[r]) average[r] = -1;
  return average;                              //@ end
}
`,
      },
    },
    {
      id: 'close-one-room-after-the-other',
      name: 'Close one room after the other',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'n is the number of rooms. To close one, its row is added to the row of each open room that led there. That is at most n rows with n numbers, for n rooms. How long the walks are does not matter.',
      idea: [
        'For each room keep the chance of every next room, and how many doors he goes through until he is there. In the beginning that is 1 door.',
        'Now close a room. If some of its doors lead back into itself, he goes round there for a while. Only the chances that lead on count, so divide the row and its doors by what they add up to.',
        'Every other open room that led there takes over this row, as much of it as it used to go there, and the doors as well. For the visitor nothing changes, he only does not see the closed room any more.',
        'When only the exit is left, go back in the opposite order. The room closed last leads only to the exit, so its average is known. Each earlier one leads only to rooms whose average is known by then.',
      ],
      right: 'Closing a room leaves the average of every other room as it was: the walk through it is replaced by its outcome, with the right chances and the right number of doors. Every room that is treated here has a way to the exit, so something always leads on and the division is allowed. And only positive numbers are added, so no digits get lost even when an average goes into the millions.',
      use: 'Whenever averages depend on each other in circles: games that go back to an earlier state, queues, and how important a page is among linked pages.',
      views: { maze: { ...MAZE, label: 'below: doors until another room' }, table: { type: 'grid', label: 'chance to go from row to column' } },
      *steps({ doors }) {
        const n = doors.length, lost = lostOf(doors), stuck = range(0, n).filter((r) => lost[r]), open = range(0, n).filter((r) => !lost[r]), rooms = open.slice(0, -1)
        const chance = doors.map(() => Array(n).fill(0)), passed = doors.map((_, r) => (r < n - 1 ? 1 : 0)), average = Array(n).fill(-1), closed = new Set()
        for (const r of rooms) for (const to of doors[r]) chance[r][to] += 1 / doors[r].length
        const maze = (now, pair = []) => ({ nodes: range(0, n), edges: open.filter((r) => !closed.has(r)).flatMap((r) => open.filter((to) => chance[r][to] && !closed.has(to)).map((to) => [r, to, dec(chance[r][to])])), notes: Object.fromEntries(rooms.filter((r) => !closed.has(r)).map((r) => [r, dec(passed[r])])), tone: { now, pair, gone: [...closed].filter((r) => !now.includes(r)), bad: stuck } })
        const table = (tone = {}) => (rooms.length ? { rows: rooms.map((r) => [...open.map((to) => (chance[r][to] && !(closed.has(to) && !closed.has(r)) ? dec(chance[r][to]) : '')), dec(passed[r])]), left: rooms.map(String), top: [...open.map(String), 'doors'], tone } : { rows: [['']], left: [''], top: ['doors'] })
        const row = (r) => range(0, open.length + 1).map((c) => [rooms.indexOf(r), c])
        yield { at: ['lost', ...(rooms.length ? ['table'] : [])], say: `${stuck.length ? `From ${stuck.length > 1 ? 'rooms' : 'room'} ${spoken(stuck)} he may never get out: −1. ` : ''}${rooms.length ? 'The table says with which chance he goes to which room next. Each time he goes through 1 door.' : 'No other room has a way to the exit.'}`, vars: {}, maze: maze([]), table: table() }
        for (const r of rooms) {
          const later = open.filter((x) => x > r), leave = later.reduce((t, j) => t + chance[r][j], 0), self = chance[r][r], was = passed[r]
          passed[r] /= leave
          for (const j of later) chance[r][j] /= leave
          chance[r][r] = 0
          yield { at: 'leave', say: self ? `Room ${r} leads back into itself with ${dec(self)}. Only ${dec(leave)} leads on, so divide by that: ${dec(was)} / ${dec(leave)} = ${dec(passed[r])} doors until he is in another room.` : `Room ${r} does not lead back into itself. Its row stays as it is, with ${dec(passed[r])} ${passed[r] === 1 ? 'door' : 'doors'}.`, vars: { leave: Number(dec(leave)) }, maze: maze([r]), table: table({ now: row(r) }) }
          const from = later.filter((i) => chance[i][r])
          const share = from.length ? chance[from[0]][r] : 0
          for (const i of from) { const into = chance[i][r]; passed[i] += into * passed[r]; for (const j of later) chance[i][j] += into * chance[r][j]; chance[i][r] = 0 }
          closed.add(r)
          yield { at: from.length ? ['pass'] : [], say: from.length ? `Close room ${r}. ${from.length > 1 ? `Rooms ${spoken(from)} led there, and take over their share of its row and its doors.` : share === 1 ? `Room ${from[0]} always went there. It takes over the whole row, and all its doors.` : `Room ${from[0]} went there with ${dec(share)}. It takes over that much of the row, and of its doors.`}` : `Close room ${r}. No open room leads there, so nobody has to take anything over.`, vars: {}, maze: maze([r], from), table: table({ kept: row(r), pair: from.flatMap(row) }) }
        }
        average[n - 1] = 0
        for (const r of [...rooms].reverse()) {
          const later = open.filter((x) => x > r && chance[r][x])
          average[r] = later.reduce((t, j) => t + chance[r][j] * average[j], passed[r])
          yield { at: 'back', say: `Room ${r}: ${dec(passed[r])} ${passed[r] === 1 ? 'door' : 'doors'}, and then ${later.map((j) => `${dec(chance[r][j])} · ${dec(average[j])}`).join(' + ')} from the next ${later.length > 1 ? 'ones' : 'one'}. Together ${dec(average[r])}.`, vars: {}, maze: { nodes: range(0, n), edges: [...rooms].flatMap((x) => open.filter((to) => chance[x][to]).map((to) => [x, to])), notes: Object.fromEntries(open.filter((x) => average[x] >= 0).map((x) => [x, dec(average[x])])), tone: { now: [r], pair: later, bad: stuck } }, table: table({ now: row(r) }) }
        }
        yield { at: 'end', say: `Return ${average.map(dec).join(', ')}.`, vars: {}, maze: drawn(doors, { good: open, bad: stuck }, { notes: Object.fromEntries(average.map((x, r) => [r, dec(x)])) }) }
        return average
      },
      code: {
        python: `
def average_doors(doors):
    n = len(doors)
    back = [[] for _ in range(n)]
    for r, leads in enumerate(doors):
        for to in leads:
            back[to].append(r)

    def behind(starts):
        seen = [False] * n
        for r in starts:
            seen[r] = True
        waiting = list(starts)
        while waiting:
            for r in back[waiting.pop()]:
                if not seen[r]:
                    seen[r] = True
                    waiting.append(r)
        return seen

    gets_out = behind([n - 1])
    lost = behind([r for r in range(n) if not gets_out[r]])   #@ lost
    rooms = [r for r in range(n - 1) if not lost[r]]
    chance = [[0.0] * n for _ in range(n)]
    for r in rooms:
        for to in doors[r]:
            chance[r][to] += 1 / len(doors[r])   #@ table
    passed = [1.0] * n
    for at, r in enumerate(rooms):
        leave = sum(chance[r][r + 1:])
        row = chance[r] = [x / leave for x in chance[r]]
        passed[r] /= leave                     #@ leave
        row[:r + 1] = [0.0] * (r + 1)
        for i in rooms[at + 1:]:
            into = chance[i][r]
            if into:
                chance[i] = [x + into * y for x, y in zip(chance[i], row)]   #@ pass
                passed[i] += into * passed[r]
    average = [-1.0] * n
    average[n - 1] = 0.0
    for r in reversed(rooms):
        rest = sum(chance[r][j] * average[j] for j in range(r + 1, n) if chance[r][j])
        average[r] = passed[r] + rest          #@ back
    return average                             #@ end
`,
        js: `
function averageDoors(doors) {
  const n = doors.length, back = doors.map(() => []);
  doors.forEach((list, r) => list.forEach((to) => back[to].push(r)));
  function behind(starts) {
    const seen = new Array(n).fill(false), waiting = starts.slice();
    for (const r of starts) seen[r] = true;
    while (waiting.length) {
      for (const r of back[waiting.pop()]) {
        if (!seen[r]) {
          seen[r] = true;
          waiting.push(r);
        }
      }
    }
    return seen;
  }
  const getsOut = behind([n - 1]), all = [...doors.keys()];
  const lost = behind(all.filter((r) => !getsOut[r]));   //@ lost
  const rooms = all.filter((r) => r < n - 1 && !lost[r]);
  const chance = doors.map(() => new Array(n).fill(0)), passed = new Array(n).fill(1);
  for (const r of rooms) {
    for (const to of doors[r]) chance[r][to] += 1 / doors[r].length;   //@ table
  }
  for (const r of rooms) {
    let leave = 0;
    for (let j = r + 1; j < n; j++) leave += chance[r][j];
    for (let j = r + 1; j < n; j++) chance[r][j] /= leave;
    passed[r] /= leave;                        //@ leave
    for (const i of rooms) {
      const into = chance[i][r];
      if (i <= r || into === 0) continue;
      for (let j = r + 1; j < n; j++) chance[i][j] += into * chance[r][j];   //@ pass
      passed[i] += into * passed[r];
    }
  }
  const average = new Array(n).fill(-1);
  average[n - 1] = 0;
  for (const r of rooms.reverse()) {
    average[r] = passed[r];                    //@ back
    for (let j = r + 1; j < n; j++) average[r] += chance[r][j] * average[j];
  }
  return average;                              //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static double[] averageDoors(int[][] doors) {
    int n = doors.length;
    boolean[] atExit = new boolean[n], stuck = new boolean[n];
    atExit[n - 1] = true;
    boolean[] getsOut = behind(doors, atExit);
    for (int r = 0; r < n; r++) stuck[r] = !getsOut[r];
    boolean[] lost = behind(doors, stuck);     //@ lost
    double[][] chance = new double[n][n];
    double[] passed = new double[n], average = new double[n];
    for (int r = 0; r < n - 1; r++) {
      if (lost[r]) continue;
      for (int to : doors[r]) chance[r][to] += 1.0 / doors[r].length;   //@ table
      passed[r] = 1;
    }
    for (int r = 0; r < n - 1; r++) {
      if (lost[r]) continue;
      double leave = 0;
      for (int j = r + 1; j < n; j++) leave += chance[r][j];
      for (int j = r + 1; j < n; j++) chance[r][j] /= leave;
      passed[r] /= leave;                      //@ leave
      for (int i = r + 1; i < n - 1; i++) {
        double into = chance[i][r];
        if (into == 0) continue;
        for (int j = r + 1; j < n; j++) chance[i][j] += into * chance[r][j];   //@ pass
        passed[i] += into * passed[r];
      }
    }
    for (int r = n - 2; r >= 0; r--) {
      if (lost[r]) {
        average[r] = -1;
        continue;
      }
      average[r] = passed[r];                  //@ back
      for (int j = r + 1; j < n; j++) average[r] += chance[r][j] * average[j];
    }
    return average;                            //@ end
  }

  static boolean[] behind(int[][] doors, boolean[] starts) {
    int n = doors.length;
    List<List<Integer>> back = new ArrayList<>();
    for (int r = 0; r < n; r++) back.add(new ArrayList<>());
    for (int r = 0; r < n; r++) for (int to : doors[r]) back.get(to).add(r);
    boolean[] seen = starts.clone();
    Deque<Integer> waiting = new ArrayDeque<>();
    for (int r = 0; r < n; r++) if (seen[r]) waiting.push(r);
    while (!waiting.isEmpty()) {
      for (int r : back.get(waiting.pop())) {
        if (!seen[r]) {
          seen[r] = true;
          waiting.push(r);
        }
      }
    }
    return seen;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<char> behind(vector<vector<int>>& doors, vector<char> seen) {
  int n = doors.size();
  vector<vector<int>> back(n);
  for (int r = 0; r < n; r++) for (int to : doors[r]) back[to].push_back(r);
  vector<int> waiting;
  for (int r = 0; r < n; r++) if (seen[r]) waiting.push_back(r);
  while (!waiting.empty()) {
    int room = waiting.back();
    waiting.pop_back();
    for (int r : back[room]) {
      if (!seen[r]) {
        seen[r] = 1;
        waiting.push_back(r);
      }
    }
  }
  return seen;
}

vector<double> averageDoors(vector<vector<int>>& doors) {
  int n = doors.size();
  vector<char> atExit(n, 0), stuck(n, 0);
  atExit[n - 1] = 1;
  vector<char> getsOut = behind(doors, atExit);
  for (int r = 0; r < n; r++) stuck[r] = !getsOut[r];
  vector<char> lost = behind(doors, stuck);    //@ lost
  vector<vector<double>> chance(n, vector<double>(n, 0));
  vector<double> passed(n, 0), average(n, 0);
  for (int r = 0; r < n - 1; r++) {
    if (lost[r]) continue;
    for (int to : doors[r]) chance[r][to] += 1.0 / doors[r].size();   //@ table
    passed[r] = 1;
  }
  for (int r = 0; r < n - 1; r++) {
    if (lost[r]) continue;
    double leave = 0;
    for (int j = r + 1; j < n; j++) leave += chance[r][j];
    for (int j = r + 1; j < n; j++) chance[r][j] /= leave;
    passed[r] /= leave;                        //@ leave
    for (int i = r + 1; i < n - 1; i++) {
      double into = chance[i][r];
      if (into == 0) continue;
      for (int j = r + 1; j < n; j++) chance[i][j] += into * chance[r][j];   //@ pass
      passed[i] += into * passed[r];
    }
  }
  for (int r = n - 2; r >= 0; r--) {
    if (lost[r]) {
      average[r] = -1;
      continue;
    }
    average[r] = passed[r];                    //@ back
    for (int j = r + 1; j < n; j++) average[r] += chance[r][j] * average[j];
  }
  return average;                              //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the doors of the shortest way',
      js: `
function averageDoors(doors) {
  const n = doors.length, far = new Array(n).fill(-1), next = [n - 1];
  far[n - 1] = 0;
  for (const room of next) {
    doors.forEach((list, r) => {
      if (far[r] < 0 && list.includes(room)) { far[r] = far[room] + 1; next.push(r); }
    });
  }
  return far;
}
`,
    },
    {
      name: 'Believes that one way out is enough',
      js: `
function averageDoors(doors) {
  const n = doors.length, out = new Set([n - 1]), next = [n - 1];
  for (const room of next) doors.forEach((list, r) => { if (!out.has(r) && list.includes(room)) { out.add(r); next.push(r); } });
  const chance = doors.map(() => new Array(n).fill(0)), passed = new Array(n).fill(1), average = new Array(n).fill(-1);
  const rooms = [...doors.keys()].filter((r) => r < n - 1 && out.has(r));
  for (const r of rooms) { const good = doors[r].filter((to) => out.has(to)); for (const to of good) chance[r][to] += 1 / good.length; }
  for (const r of rooms) {
    let leave = 0;
    for (let j = r + 1; j < n; j++) leave += chance[r][j];
    for (let j = r + 1; j < n; j++) chance[r][j] /= leave;
    passed[r] /= leave;
    for (const i of rooms) if (i > r && chance[i][r]) {
      for (let j = r + 1; j < n; j++) chance[i][j] += chance[i][r] * chance[r][j];
      passed[i] += chance[i][r] * passed[r];
    }
  }
  average[n - 1] = 0;
  for (const r of rooms.reverse()) { average[r] = passed[r]; for (let j = r + 1; j < n; j++) average[r] += chance[r][j] * average[j]; }
  return average;
}
`,
    },
    {
      name: 'Counts two doors to the same room as one',
      js: `
function averageDoors(all) {
  const doors = all.map((list) => [...new Set(list)]), n = doors.length;
  const reach = (starts) => { const seen = new Set(starts); for (const room of seen) doors.forEach((list, r) => { if (list.includes(room)) seen.add(r); }); return seen; };
  const out = reach([n - 1]), lost = reach([...doors.keys()].filter((r) => !out.has(r)));
  const chance = doors.map(() => new Array(n).fill(0)), passed = new Array(n).fill(1), average = new Array(n).fill(-1);
  const rooms = [...doors.keys()].filter((r) => r < n - 1 && !lost.has(r));
  for (const r of rooms) for (const to of doors[r]) chance[r][to] += 1 / doors[r].length;
  for (const r of rooms) {
    let leave = 0;
    for (let j = r + 1; j < n; j++) leave += chance[r][j];
    for (let j = r + 1; j < n; j++) chance[r][j] /= leave;
    passed[r] /= leave;
    for (const i of rooms) if (i > r && chance[i][r]) {
      for (let j = r + 1; j < n; j++) chance[i][j] += chance[i][r] * chance[r][j];
      passed[i] += chance[i][r] * passed[r];
    }
  }
  average[n - 1] = 0;
  for (const r of rooms.reverse()) { average[r] = passed[r]; for (let j = r + 1; j < n; j++) average[r] += chance[r][j] * average[j]; }
  return average;
}
`,
    },
    {
      name: 'Follows the visitor for 1,000 doors only',
      js: `
function averageDoors(doors) {
  const n = doors.length;
  const reach = (starts) => { const seen = new Set(starts); for (const room of seen) doors.forEach((list, r) => { if (list.includes(room)) seen.add(r); }); return seen; };
  const out = reach([n - 1]), lost = reach([...doors.keys()].filter((r) => !out.has(r)));
  let average = new Array(n).fill(0);
  for (let round = 0; round < 1000; round++) {
    average = doors.map((list, r) => (r === n - 1 || lost.has(r) ? 0 : 1 + list.reduce((sum, to) => sum + average[to], 0) / list.length));
  }
  return average.map((x, r) => (lost.has(r) ? -1 : x));
}
`,
    },
    {
      name: 'Asks again while a room is still open',
      js: `
function averageDoors(doors) {
  const n = doors.length;
  const reach = (starts) => { const seen = new Set(starts); for (const room of seen) doors.forEach((list, r) => { if (list.includes(room)) seen.add(r); }); return seen; };
  const out = reach([n - 1]), lost = reach([...doors.keys()].filter((r) => !out.has(r)));
  const known = new Map([[n - 1, 0]]);
  function ask(r) {
    if (known.has(r)) return known.get(r);
    known.set(r, 0);
    let sum = 0;
    for (const to of doors[r]) sum += ask(to);
    known.set(r, 1 + sum / doors[r].length);
    return known.get(r);
  }
  return doors.map((_, r) => (lost.has(r) ? -1 : ask(r)));
}
`,
    },
  ],
  mistakes: [
    { title: 'One way out is not enough', text: 'A visitor who may fall into a trap with a small chance has no average, because in those cases he walks for ever. So look for the rooms that can lead to a trap, not only for the trap itself.', wrong: 'Believes that one way out is enough', shows: { doors: [[1, 3], [2, 4], [0, 4], [], []] } },
    { title: 'Remembering with circles', text: 'A function that asks the rooms behind the doors and remembers the answers needs an order without circles. Here room 0 asks room 1, which asks room 0, and that one has no answer yet.', wrong: 'Asks again while a room is still open', shows: { doors: [[1], [0, 2], []] } },
    { title: 'Stopping when it looks calm', text: 'If the numbers rise by only 0.001 in a round, they can still rise for thousands of rounds. What is missing is as much as the last change times the largest average, not the last change itself.', wrong: 'Follows the visitor for 1,000 doors only', shows: { doors: [[0, 0, 0, 1], [0, 0, 0, 2], [0, 0, 0, 3], [0, 0, 0, 4], [0, 0, 0, 5], []] } },
    { title: 'A set of rooms instead of a list of doors', text: 'He chooses a door, not a room. Three doors to room 1 and one to room 3 send him to room 1 in three of four cases.', wrong: 'Counts two doors to the same room as one', shows: { doors: [[1, 1, 2], [0], []] } },
  ],
  questions: [
    { q: 'Is closing a room the same as solving equations?', a: 'Yes. Each room gives one equation, and closing it puts its equation into all others. This is the elimination you know from school. The only difference is that the number to divide by is added up from the chances that lead on, and not worked out as 1 minus something.' },
    { q: 'Why is that better than 1 minus the chance to stay?', a: 'If he stays with 0.9999999, a computer that takes this from 1 has only the last few digits left. Adding up the small chances that lead on keeps all of them.' },
    { q: 'Does the order of closing matter?', a: 'Not for the answer. With few doors it matters for the time, because closing a room with many arrows in and out makes many new ones. Programs for large networks close the rooms with few arrows first.' },
    { q: 'What if the doors of a room are not equally likely?', a: 'Put the chances into the table as they are. Nothing else changes, as long as they add up to 1.' },
    { q: 'Could I look two doors ahead at once, then four, then eight?', a: 'Yes. The table times itself tells where he is after twice as many doors, so about 30 such steps are enough here. Each costs n³ though, and that makes 30 times as much work as closing all rooms.' },
    { q: 'Is a walk that goes round for ever possible without a trap?', a: 'In theory yes, but its chance is 0. From every room he gets out within n doors with some chance, so the chance that he is still inside shrinks towards 0, and the average stays finite.' },
  ],
  related: ['chance-to-stop-within-a-range', 'points-that-never-run-in-a-circle', 'a-rule-with-many-terms-a-billion-steps-on', 'is-there-a-circle-of-arrows'],
}
