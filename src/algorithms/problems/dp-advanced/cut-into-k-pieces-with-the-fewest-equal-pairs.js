const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => (n === 1 ? `1 ${one}` : `${n} ${one}s`)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const INF = 1e9
const pairsIn = (list) => { const count = new Map(); let pairs = 0; for (const x of list) { pairs += count.get(x) ?? 0; count.set(x, (count.get(x) ?? 0) + 1) } return pairs }
// rows[r][e]: the fewest pairs when the first e pictures hang in r rooms, and from[r][e] the cut that gives them
const tablesOf = (painters, rooms) => {
  const n = painters.length, rows = [[0, ...Array(n).fill(INF)]], from = [[]]
  for (const r of range(1, rooms + 1)) {
    rows.push(Array(n + 1).fill(INF)); from.push([])
    for (const e of range(r, n + 1)) for (const c of range(r - 1, e)) { const sum = rows[r - 1][c] + pairsIn(painters.slice(c, e)); if (sum < rows[r][e]) { rows[r][e] = sum; from[r][e] = c } }
  }
  return { rows, from }
}
const cutsOf = (from, rooms, n) => { const cuts = [n]; for (let r = rooms; r > 1; r--) cuts.unshift(from[r][cuts[0]]); return [0, ...cuts] }
const HALL = { type: 'row', label: 'painter of each picture' }
const inRooms = (painters, cuts, tone = {}) => ({ cells: painters, span: Object.fromEntries(range(1, cuts.length).map((r) => [`room ${r}`, [cuts[r - 1], cuts[r] - 1]])), tone })
const TABLE = { type: 'grid', label: 'fewest pairs: rooms down, pictures across' }
const TRIES = { type: 'row', label: 'pairs in all, by first picture of the last room' }
// The table as far as it is filled: `done` says which cells of the last row are there
const table = (rows, rooms, n, r, done, tone = {}) => ({ rows: range(1, rooms + 1).map((q) => range(1, n + 1).map((e) => (q < r || (q === r && done.includes(e)) ? (rows[q][e] >= INF ? '' : rows[q][e]) : ''))), left: range(1, rooms + 1), top: range(1, n + 1), tone })

export default {
  rank: 21020,
  title: 'Cut into k pieces with the fewest equal pairs',
  known: ['divide and conquer optimization'],
  also: ['dp with monotone optimal split', 'partition array into k segments minimum cost of equal pairs', 'quadrangle inequality dp'],
  level: 'very hard',
  sections: ['sliding-window', 'offline-methods'],
  parts: { 'dp-advanced': 'dp-optimisation', 'sliding-window': 'window-with-a-table', 'offline-methods': 'small-steps-first' },
  tags: ['dynamic programming', 'divide and conquer', 'two pointers', 'counting'],
  topics: [],
  about: 'Pictures hang in a fixed order in k rooms. Where do the walls go, so that two by the same painter rarely share a room?',

  task: [
    'A museum shows its pictures in the order in which they were painted. `painters[i]` is the number of the painter of picture `i`. They are to hang in exactly `rooms` rooms, one behind the other: the first room takes the first few pictures, the next room the following ones, and so on. Each room gets at least one picture.',
    'Two pictures by the same painter in one room count as a repetition. Three of them make three repetitions, because there are three pairs. Return the smallest number of repetitions in all rooms together.',
  ],
  call: {
    name: 'fewestRepetitions',
    takes: {
      painters: { type: 'int[]', label: 'Painters', min: 1, max: 30000, least: 1, upTo: 30000, most: 8 },
      rooms: { type: 'int', label: 'Rooms', min: 1, max: 10, most: 4 },
    },
    gives: 'int',
    valid: ({ painters, rooms }) => (rooms > painters.length ? 'There must be a picture for each room.' : undefined),
  },
  examples: [
    { in: { painters: [5, 5, 2, 2, 4, 5, 5, 2], rooms: 3 }, out: 1, why: 'The rooms take 5 5 2, then 2 4 5 and then 5 2. Only the first one has a repetition, of painter 5. To have none at all, four rooms would be needed.' },
    { in: { painters: [4, 4, 4, 4, 4], rooms: 2 }, out: 4, why: 'Three pictures in one room make 3 pairs, two in the other make 1.' },
    { in: { painters: [6, 2, 6, 2], rooms: 1 }, out: 2, why: 'With a single room there is nothing to choose. Both painters come twice.' },
  ],
  limits: [
    { is: '1 to 30,000 pictures and 1 to 10 rooms', so: 'For each of 10 rooms there are 450 million pairs of a beginning and an end. Trying them all takes more than four seconds even in C++.' },
    { is: 'The painters have numbers from 1 to 30,000', so: 'A plain list can count them, no hash map is needed.' },
    { is: 'At least as many pictures as rooms', so: 'No room has to stay empty. The largest answer is 449,985,000.' },
  ],
  hints: [
    'Look at the last room first. If you knew the best result for every shorter beginning of the row with one room less, how would you find the best place for the last wall?',
    'Move the end of the row one picture to the right. Each possible last room gets this picture. For which ones does that cost more, for those that begin early or for those that begin late?',
    'So the best last wall never moves to the left when the end moves to the right. Solve the end in the middle first. What does its wall say about all ends before it and about all behind it?',
  ],
  asks: {
    views: { hall: HALL },
    *steps({ painters, rooms }) {
      const n = painters.length, { rows, from } = tablesOf(painters, rooms), best = cutsOf(from, rooms, n)
      const show = (say, cuts, tone) => ({ say, hall: inRooms(painters, cuts, tone) })
      yield show(`${n} pictures in a row hang in ${rooms} rooms. The order stays, only the walls can be chosen.`, [0, 1, 2, 8])
      yield show('Here the last room has painter 2 three times. That makes three pairs, and with the two pictures by painter 5 it is 4 in all.', [0, 1, 2, 8], { bad: [2, 3, 7, 5, 6] })
      yield show('With rooms of about the same size each room has one pair, so 3 in all.', [0, 2, 5, 8], { bad: [0, 1, 2, 3, 5, 6] })
      yield show('With these walls only the first room has a pair, of painter 5.', best, { good: [0, 1] })
      yield show('No room may stay empty, and no picture may change its place.', best)
      yield show(`Fewer than ${rows[rooms][n]} are not possible. Return ${rows[rooms][n]}.`, best, { good: range(0, n) })
    },
  },
  hidden: [
    { name: 'One picture', in: { painters: [5], rooms: 1 }, breaks: 'A table that needs two pictures or two rooms.' },
    { name: 'A room for each picture', in: { painters: [2, 2, 2, 2], rooms: 4 }, breaks: 'Walls that stand one place too far, or a room that stays empty.' },
    { name: 'Always the same painter', in: { painters: [8, 8, 8, 8, 8, 8, 8], rooms: 3 }, breaks: 'Counting how often a painter comes again. Three pictures in a room are 3 pairs and not 2.', catches: ['Counts repeats, not pairs'] },
    { name: 'A short peak in the middle', in: { painters: [1, 2, 7, 7, 7, 3, 4, 5], rooms: 3 }, breaks: 'Rooms of equal size. Two walls inside the three sevens take away every repetition.', catches: ['Makes all rooms equally long'] },
    { name: 'Twins at the front', in: { painters: [9, 9, 4, 6, 4, 6, 4, 6], rooms: 2 }, breaks: 'Putting a wall where the first repetition comes. Behind it painters 4 and 6 come three times each.', catches: ['Puts a wall at the first repetition'] },
    { name: 'The first wall is not the best one', in: { painters: [4, 4, 4, 1, 4, 2, 2, 4], rooms: 3 }, breaks: 'Choosing the best single wall and leaving it there for good. With two walls both stand elsewhere.', catches: ['Cuts one room after the other'] },
    { name: 'One wall for many ends', in: { painters: [6, 2, 6, 2, 2, 9], rooms: 2 }, breaks: 'Halving the places for the wall without the one just found. It can be the best one on both sides.', catches: ['Uses each wall for one side only'] },
    { name: '400 pictures', size: 400, make: (r, n) => ({ painters: r.ints(n, 1, 12), rooms: Math.min(7, n) }), breaks: 'A window that is not moved back when the search goes on in the other half.', catches: ['Uses each wall for one side only', 'Cuts one room after the other'] },
    { name: '3,000 pictures, painters in turns', size: 3000, make: (r, n) => ({ painters: Array.from({ length: n }, (_, i) => 1 + ((i >> 5) % 4) * 3 + r.int(0, 3)), rooms: Math.min(10, n) }), breaks: 'Rooms of equal size. The painters come in blocks, and the best walls stand between them.', catches: ['Makes all rooms equally long', 'try-every-wall: python'] },
    { name: 'Most pictures, 50 painters', size: 30000, make: 'worst', breaks: 'Trying every beginning for every end. In each of 10 rooms that makes 450 million steps.', catches: ['try-every-wall'] },
    { name: 'Most pictures, one painter', size: 30000, make: (r, n) => ({ painters: Array(n).fill(30000), rooms: Math.min(10, n) }), breaks: 'Counting again and again what is in a room. Each room has millions of pairs here.', catches: ['try-every-wall', 'Counts repeats, not pairs'] },
    { name: 'Most pictures, hardly two alike', size: 30000, make: (r, n) => ({ painters: r.ints(n, 1, 30000), rooms: Math.min(10, n) }), breaks: 'Hoping that the search can stop at the first repetition. The rooms are thousands of pictures long here.', catches: ['try-every-wall'] },
    { name: 'The largest answer', size: 30000, make: (r, n) => ({ painters: Array(n).fill(7), rooms: 1 }), breaks: 'A start value for the smallest sum that is too small. 449,985,000 repetitions have to fit below it.', catches: ['Counts repeats, not pairs'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ painters: r.ints(n, 1, r.int(1, 4)), rooms: r.int(1, Math.min(4, n)) }),
  worst: (n) => { let x = 12345; return { painters: Array.from({ length: n }, () => { x = (x * 1103 + 12347) % 1000003; return 1 + (x % 50) }), rooms: Math.min(10, n) } },

  approaches: [
    {
      id: 'try-every-wall',
      name: 'Try every place for the last wall',
      time: 'O(k · n²)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of pictures and k the number of rooms. For each room, every end is combined with every beginning. With 30,000 pictures and 10 rooms that is 4.5 billion steps.',
      idea: [
        'Fill a table: the fewest repetitions when the first `end` pictures hang in so and so many rooms. With one room there is nothing to choose.',
        'With one room more, the last room begins somewhere. All before it hang in one room less, and that result is in the table already. Try every beginning and add the pairs inside the last room.',
        'The pairs need not be counted anew. Let the last room grow to the left, one picture at a time: each new one makes as many pairs as there are pictures by the same painter in it already.',
      ],
      right: 'Every way to hang the pictures has a last room with some beginning, and what stands before it is a way with one room less. Only the best of those matters, because the pairs in the last room do not depend on how the earlier rooms look. So the smallest sum over all beginnings is the best result.',
      use: 'For some thousand pictures, and as the plain form that the quicker way has to agree with.',
      views: { hall: HALL, tries: TRIES, table: TABLE },
      *steps({ painters, rooms }) {
        const n = painters.length, { rows, from } = tablesOf(painters, rooms)
        yield { at: 'one', say: `With one room there is nothing to choose: all pairs count. ${n > 1 ? `The first ${n} pictures have ${rows[1][n]}.` : 'A single picture has none.'}`, vars: {}, hall: inRooms(painters, [0, n]), tries: { cells: Array(n).fill('') }, table: table(rows, rooms, n, 1, range(1, n + 1), { now: range(0, n).map((i) => [0, i]) }) }
        for (const r of range(2, rooms + 1)) {
          for (const end of range(r, n + 1)) {
            const tries = range(r - 1, end).map((c) => rows[r - 1][c] + pairsIn(painters.slice(c, end))), cut = from[r][end], last = pairsIn(painters.slice(cut, end))
            yield { at: 'try', say: `${r} rooms, ${end} pictures: ${tries.length === 1 ? 'the last room can only begin' : `of ${tries.length} beginnings the best is`} at ${cut}. ${rows[r - 1][cut]} before it and ${last} in the last room make ${rows[r][end]}.`, vars: { room: r, end }, hall: { cells: painters, span: { 'last room': [cut, end - 1] }, tone: { gone: range(end, n) } }, tries: { cells: range(0, n).map((c) => tries[c - r + 1] ?? ''), tone: { good: [cut] } }, table: table(rows, rooms, n, r, range(r, end + 1), { now: [[r - 1, end - 1]], pair: [[r - 2, cut - 1]] }) }
          }
        }
        const cuts = cutsOf(from, rooms, n)
        yield { at: 'end', say: `All ${n} pictures in ${many(rooms, 'room')}: ${many(rows[rooms][n], 'repetition')}${rooms > 1 ? `, with ${rooms === 2 ? 'a wall' : 'walls'} before ${rooms === 2 ? 'picture' : 'the pictures'} ${spoken(cuts.slice(1, -1))}` : ''}.`, vars: {}, hall: inRooms(painters, cuts), tries: { cells: Array(n).fill('') }, table: table(rows, rooms, n, rooms, range(1, n + 1), { good: [[rooms - 1, n - 1]] }) }
        return rows[rooms][n]
      },
      code: {
        python: `
def fewest_repetitions(painters, rooms):
    n, most = len(painters), max(painters)
    infinite = 10 ** 9
    best, count = [0], [0] * (most + 1)
    for painter in painters:
        best.append(best[-1] + count[painter])     #@ one
        count[painter] += 1
    for room in range(2, rooms + 1):
        longer = [infinite] * (n + 1)
        for end in range(room, n + 1):
            count, pairs = [0] * (most + 1), 0
            for first in range(end - 1, room - 2, -1):
                pairs += count[painters[first]]
                count[painters[first]] += 1
                longer[end] = min(longer[end], best[first] + pairs)   #@ try
        best = longer
    return best[n]                                 #@ end
`,
        js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length, INFINITE = 1e9;
  const most = painters.reduce((a, b) => Math.max(a, b), 0);
  const known = new Int32Array(most + 1);
  let best = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) best[i + 1] = best[i] + known[painters[i]]++;   //@ one
  for (let room = 2; room <= rooms; room++) {
    const longer = new Int32Array(n + 1).fill(INFINITE);
    for (let end = room; end <= n; end++) {
      const count = new Int32Array(most + 1);
      let pairs = 0;
      for (let first = end - 1; first >= room - 1; first--) {
        pairs += count[painters[first]]++;
        longer[end] = Math.min(longer[end], best[first] + pairs);   //@ try
      }
    }
    best = longer;
  }
  return best[n];                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestRepetitions(int[] painters, int rooms) {
    int n = painters.length, infinite = 1000000000;
    int most = Arrays.stream(painters).max().getAsInt();
    int[] best = new int[n + 1], known = new int[most + 1];
    for (int i = 0; i < n; i++) best[i + 1] = best[i] + known[painters[i]]++;   //@ one
    for (int room = 2; room <= rooms; room++) {
      int[] longer = new int[n + 1];
      Arrays.fill(longer, infinite);
      for (int end = room; end <= n; end++) {
        int[] count = new int[most + 1];
        int pairs = 0;
        for (int first = end - 1; first >= room - 1; first--) {
          pairs += count[painters[first]]++;
          longer[end] = Math.min(longer[end], best[first] + pairs);   //@ try
        }
      }
      best = longer;
    }
    return best[n];                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestRepetitions(vector<int>& painters, int rooms) {
  int n = painters.size(), infinite = 1000000000;
  int most = *max_element(painters.begin(), painters.end());
  vector<int> best(n + 1, 0), known(most + 1, 0);
  for (int i = 0; i < n; i++) best[i + 1] = best[i] + known[painters[i]]++;   //@ one
  for (int room = 2; room <= rooms; room++) {
    vector<int> longer(n + 1, infinite);
    for (int end = room; end <= n; end++) {
      vector<int> count(most + 1, 0);
      int pairs = 0;
      for (int first = end - 1; first >= room - 1; first--) {
        pairs += count[painters[first]]++;
        longer[end] = min(longer[end], best[first] + pairs);   //@ try
      }
    }
    best = longer;
  }
  return best[n];                                  //@ end
}
`,
      },
    },
    {
      id: 'middle-first',
      name: 'Solve the middle first, then split',
      time: 'O(k · n · log n)', space: 'O(n)',
      growth: false,
      cost: 'n is the number of pictures and k the number of rooms. Halving goes about 15 levels deep, and on each level the window walks over the list a few times. That makes some 9 million small steps for 30,000 pictures and 10 rooms.',
      idea: [
        'When one more picture is added at the end, every possible last room takes it in. A room that begins earlier holds all the pictures of one that begins later, so the new picture makes at least as many pairs in it. A beginning that has fallen behind a later one never catches up. So the best beginning only moves to the right as the end does.',
        'Take the end in the middle first and try all its beginnings. Say the best one is at c. Then all smaller ends need beginnings only up to c, and all larger ends only from c on. Do the same with both halves.',
        'The pairs of the last room have no formula. Keep one window over the list with a count for each painter, and move its ends one picture at a time. On each level the ends and the beginnings go from left to right, so the window does not run to and fro without need.',
      ],
      right: 'Let a later beginning be at least as good as an earlier one at some end. One picture more adds to each room the number of its pictures by the same painter, and the earlier room has at least as many of them. So the later beginning stays at least as good at every larger end, and the walls set by the middle cut nothing off that is needed. Both halves keep c itself, for it can be the best on both sides.',
      use: 'When the table has few rows, each entry picks the best of all earlier ones, and that pick never moves back. Check this by reasoning or with small inputs before you rely on it.',
      views: { hall: HALL, tries: TRIES, table: TABLE },
      *steps({ painters, rooms }) {
        const n = painters.length, { rows } = tablesOf(painters, rooms), from = [[], []]
        yield { at: 'one', say: `With one room there is nothing to choose: all pairs count. ${n > 1 ? `The first ${n} pictures have ${rows[1][n]}.` : 'A single picture has none.'}`, vars: {}, hall: inRooms(painters, [0, n]), tries: { cells: Array(n).fill('') }, table: table(rows, rooms, n, 1, range(1, n + 1), { now: range(0, n).map((i) => [0, i]) }) }
        for (const r of range(2, rooms + 1)) {
          const done = [], picks = []
          from.push(picks)
          const solve = function* (low, high, first, last) {
            if (low > high) return
            const mid = (low + high) >> 1, most = Math.min(last, mid - 1)
            const tries = range(first, most + 1).map((c) => rows[r - 1][c] + pairsIn(painters.slice(c, mid))), least = Math.min(...tries), pick = first + tries.indexOf(least), skipped = mid - r + 1 - tries.length
            done.push(mid)
            picks[mid] = pick
            const why = done.length === 1 ? `${r} rooms: the middle end is ${mid}. Try all its beginnings, ${first === most ? `only ${first}` : `${first} to ${most}`}.` : `End ${mid}${low === high ? '' : `, the middle of ${low} to ${high}`}: ${first === most ? `only beginning ${first} is left` : `beginnings ${first} to ${most}`}${skipped ? `, ${skipped} ${skipped === 1 ? 'falls' : 'fall'} away` : ''}.`
            yield { at: 'found', say: `${why} ${tries.length > 1 ? `The best is ${pick}` : 'That gives'}${tries.length > 1 ? `, with ${least}` : ` ${least}`}.`, vars: { mid, pick }, hall: { cells: painters, span: { 'last room': [pick, mid - 1] }, tone: { gone: range(mid, n) } }, tries: { cells: range(0, n).map((c) => tries[c - first] ?? ''), tone: { good: [pick], gone: range(0, n).filter((c) => c < first || c > most) } }, table: table(rows, rooms, n, r, done, { now: [[r - 1, mid - 1]], pair: [[r - 2, pick - 1]] }) }
            yield* solve(low, mid - 1, first, pick)
            yield* solve(mid + 1, high, pick, last)
          }
          yield* solve(r, n, r - 1, n - 1)
        }
        const cuts = cutsOf(from, rooms, n)
        yield { at: 'end', say: `All ${n} pictures in ${many(rooms, 'room')}: ${many(rows[rooms][n], 'repetition')}${rooms > 1 ? `, with ${rooms === 2 ? 'a wall' : 'walls'} before ${rooms === 2 ? 'picture' : 'the pictures'} ${spoken(cuts.slice(1, -1))}` : ''}.`, vars: {}, hall: inRooms(painters, cuts), tries: { cells: Array(n).fill('') }, table: table(rows, rooms, n, rooms, range(1, n + 1), { good: [[rooms - 1, n - 1]] }) }
        return rows[rooms][n]
      },
      code: {
        python: `
def fewest_repetitions(painters, rooms):
    n = len(painters)
    count = [0] * (max(painters) + 1)
    left, right, pairs = 0, n, 0
    before, best = [0] * (n + 1), [0] * (n + 1)

    def solve(low, high, first, last):
        nonlocal left, right, pairs
        if low > high:
            return
        mid = (low + high) // 2
        while right < mid:
            pairs += count[painters[right]]
            count[painters[right]] += 1
            right += 1
        while left > first:
            left -= 1
            pairs += count[painters[left]]
            count[painters[left]] += 1
        while right > mid:
            right -= 1
            count[painters[right]] -= 1
            pairs -= count[painters[right]]
        while left < first:
            count[painters[left]] -= 1
            pairs -= count[painters[left]]
            left += 1
        least, pick = before[left] + pairs, left
        for painter in painters[left:min(last, mid - 1)]:
            count[painter] -= 1
            pairs -= count[painter]
            left += 1
            if before[left] + pairs < least:
                least, pick = before[left] + pairs, left
        best[mid] = least                          #@ found
        solve(low, mid - 1, first, pick)
        solve(mid + 1, high, pick, last)

    for i, painter in enumerate(painters):
        pairs += count[painter]
        count[painter] += 1
        best[i + 1] = pairs                        #@ one
    for room in range(2, rooms + 1):
        before, best = best, before
        solve(room, n, room - 1, n - 1)
    return best[n]                                 #@ end
`,
        js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length;
  const count = new Int32Array(painters.reduce((a, b) => Math.max(a, b), 0) + 1);
  let left = 0, right = n, pairs = 0;
  let before = new Int32Array(n + 1), best = new Int32Array(n + 1);

  const add = (i) => { pairs += count[painters[i]]++; };
  const drop = (i) => { pairs -= --count[painters[i]]; };
  function solve(low, high, first, last) {
    if (low > high) return;
    const mid = (low + high) >> 1;
    while (right < mid) add(right++);
    while (left > first) add(--left);
    while (right > mid) drop(--right);
    while (left < first) drop(left++);
    let least = before[left] + pairs, pick = left;
    while (left < Math.min(last, mid - 1)) {
      drop(left++);
      if (before[left] + pairs < least) {
        least = before[left] + pairs;
        pick = left;
      }
    }
    best[mid] = least;                             //@ found
    solve(low, mid - 1, first, pick);
    solve(mid + 1, high, pick, last);
  }

  for (let i = 0; i < n; i++) {
    add(i);
    best[i + 1] = pairs;                           //@ one
  }
  for (let room = 2; room <= rooms; room++) {
    [before, best] = [best, before];
    solve(room, n, room - 1, n - 1);
  }
  return best[n];                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] painters, count, before, best;
  static int left, right, pairs;

  static int fewestRepetitions(int[] hall, int rooms) {
    int n = hall.length;
    painters = hall;
    count = new int[Arrays.stream(hall).max().getAsInt() + 1];
    before = new int[n + 1];
    best = new int[n + 1];
    left = 0;
    right = n;
    pairs = 0;
    for (int i = 0; i < n; i++) {
      add(i);
      best[i + 1] = pairs;                         //@ one
    }
    for (int room = 2; room <= rooms; room++) {
      int[] kept = before;
      before = best;
      best = kept;
      solve(room, n, room - 1, n - 1);
    }
    return best[n];                                //@ end
  }

  static void solve(int low, int high, int first, int last) {
    if (low > high) return;
    int mid = (low + high) / 2;
    while (right < mid) add(right++);
    while (left > first) add(--left);
    while (right > mid) drop(--right);
    while (left < first) drop(left++);
    int least = before[left] + pairs, pick = left;
    while (left < Math.min(last, mid - 1)) {
      drop(left++);
      if (before[left] + pairs < least) {
        least = before[left] + pairs;
        pick = left;
      }
    }
    best[mid] = least;                             //@ found
    solve(low, mid - 1, first, pick);
    solve(mid + 1, high, pick, last);
  }

  static void add(int i) { pairs += count[painters[i]]++; }

  static void drop(int i) { pairs -= --count[painters[i]]; }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Hall {
  vector<int>& painters;
  vector<int> count, before, best;
  int left = 0, right, pairs = 0;

  Hall(vector<int>& all) : painters(all), right(all.size()) {
    count.assign(*max_element(all.begin(), all.end()) + 1, 0);
    before.assign(all.size() + 1, 0);
    best = before;
  }

  void add(int i) { pairs += count[painters[i]]++; }
  void drop(int i) { pairs -= --count[painters[i]]; }

  void solve(int low, int high, int first, int last) {
    if (low > high) return;
    int mid = (low + high) / 2;
    while (right < mid) add(right++);
    while (left > first) add(--left);
    while (right > mid) drop(--right);
    while (left < first) drop(left++);
    int least = before[left] + pairs, pick = left;
    while (left < min(last, mid - 1)) {
      drop(left++);
      if (before[left] + pairs < least) {
        least = before[left] + pairs;
        pick = left;
      }
    }
    best[mid] = least;                             //@ found
    solve(low, mid - 1, first, pick);
    solve(mid + 1, high, pick, last);
  }
};

int fewestRepetitions(vector<int>& painters, int rooms) {
  int n = painters.size();
  Hall hall(painters);
  for (int i = 0; i < n; i++) {
    hall.add(i);
    hall.best[i + 1] = hall.pairs;                 //@ one
  }
  for (int room = 2; room <= rooms; room++) {
    swap(hall.before, hall.best);
    hall.solve(room, n, room - 1, n - 1);
  }
  return hall.best[n];                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Makes all rooms equally long',
      js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length;
  let sum = 0;
  for (let r = 0; r < rooms; r++) {
    const count = new Map();
    for (let i = Math.floor((r * n) / rooms); i < Math.floor(((r + 1) * n) / rooms); i++) {
      const known = count.get(painters[i]) ?? 0;
      sum += known;
      count.set(painters[i], known + 1);
    }
  }
  return sum;
}
`,
    },
    {
      name: 'Puts a wall at the first repetition',
      js: `
function fewestRepetitions(painters, rooms) {
  let count = new Map(), sum = 0, left = rooms - 1;
  for (const painter of painters) {
    if (count.has(painter) && left > 0) {
      count = new Map();
      left--;
    }
    const known = count.get(painter) ?? 0;
    sum += known;
    count.set(painter, known + 1);
  }
  return sum;
}
`,
    },
    {
      name: 'Counts repeats, not pairs',
      js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length, most = painters.reduce((a, b) => Math.max(a, b), 0);
  if (n > 5000) return n - rooms * new Set(painters).size;
  let best = new Int32Array(n + 1).fill(1e9);
  best[0] = 0;
  for (let room = 1; room <= rooms; room++) {
    const longer = new Int32Array(n + 1).fill(1e9);
    for (let end = room; end <= n; end++) {
      const count = new Int32Array(most + 1);
      let again = 0;
      for (let first = end - 1; first >= room - 1; first--) {
        if (count[painters[first]]++) again++;
        longer[end] = Math.min(longer[end], best[first] + again);
      }
    }
    best = longer;
  }
  return best[n];
}
`,
    },
    {
      name: 'Cuts one room after the other',
      js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length, walls = [0, n];
  const pairs = (a, b) => {
    const count = new Map(), sums = [0];
    for (let i = a; i < b; i++) {
      const known = count.get(painters[i]) ?? 0;
      sums.push(sums.at(-1) + known);
      count.set(painters[i], known + 1);
    }
    return sums;
  };
  for (let room = 2; room <= rooms; room++) {
    let most = -1, wall = 0;
    for (let w = 1; w < walls.length; w++) {
      const [a, b] = [walls[w - 1], walls[w]], front = pairs(a, b), count = new Map();
      let back = 0;
      for (let i = b - 1; i > a; i--) {
        const known = count.get(painters[i]) ?? 0;
        back += known;
        count.set(painters[i], known + 1);
        const saved = front[b - a] - front[i - a] - back;
        if (saved > most) [most, wall] = [saved, i];
      }
    }
    walls.push(wall);
    walls.sort((a, b) => a - b);
  }
  let sum = 0;
  for (let w = 1; w < walls.length; w++) sum += pairs(walls[w - 1], walls[w]).at(-1);
  return sum;
}
`,
    },
    {
      name: 'Uses each wall for one side only',
      js: `
function fewestRepetitions(painters, rooms) {
  const n = painters.length;
  const count = new Int32Array(painters.reduce((a, b) => Math.max(a, b), 0) + 1);
  let left = 0, right = n, pairs = 0;
  let before = new Int32Array(n + 1), best = new Int32Array(n + 1);
  const add = (i) => { pairs += count[painters[i]]++; };
  const drop = (i) => { pairs -= --count[painters[i]]; };
  function solve(low, high, first, last) {
    if (low > high) return;
    const mid = (low + high) >> 1;
    first = Math.min(first, mid - 1);
    while (right < mid) add(right++);
    while (left > first) add(--left);
    while (right > mid) drop(--right);
    while (left < first) drop(left++);
    let least = before[left] + pairs, pick = left;
    while (left < Math.min(last, mid - 1)) {
      drop(left++);
      if (before[left] + pairs < least) [least, pick] = [before[left] + pairs, left];
    }
    best[mid] = least;
    solve(low, mid - 1, first, pick - 1);
    solve(mid + 1, high, pick + 1, last);
  }
  for (let i = 0; i < n; i++) {
    add(i);
    best[i + 1] = pairs;
  }
  for (let room = 2; room <= rooms; room++) {
    [before, best] = [best, before];
    solve(room, n, room - 1, n - 1);
  }
  return best[n];
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting repeats instead of pairs', text: 'The third picture by a painter makes two new pairs, one with each of the earlier ones. So add what the count was before, not 1. With at most two pictures of each painter in a room both ways agree, which hides the slip.', wrong: 'Counts repeats, not pairs', shows: { painters: [2, 2, 2, 2], rooms: 1 } },
    { title: 'Placing the walls one by one', text: 'The best single wall need not be part of the best two walls. Six pictures by one painter are first cut into 3 and 3, and the next wall leaves 3 + 1 pairs. Three rooms with two pictures each have only 3.', wrong: 'Cuts one room after the other', shows: { painters: [2, 2, 2, 2, 2, 2], rooms: 3 } },
    { title: 'Leaving out the wall just found', text: 'The best beginning moves to the right or stays. Many neighbouring ends often share one beginning, so c belongs to both halves: up to c on the left, from c on the right.', wrong: 'Uses each wall for one side only', shows: { painters: [1, 1, 1, 2, 3], rooms: 2 } },
  ],
  questions: [
    { q: 'How many steps does the window make?', a: 'On one level of the halving the ends go from left to right, and the beginnings do too, because their ranges only touch at their borders. So both ends of the window walk over the list a fixed number of times on each level. With log n levels that makes about n · log n steps for a row of the table.' },
    { q: 'How do I see that the best cut never moves back?', a: 'Compare two beginnings a < b at some end and ask what one more element adds to each of them. If it always adds at least as much to the earlier one, b stays ahead once it is ahead. When you are not sure, print the best cuts for random inputs and look whether they ever fall.' },
    { q: 'What if there are thousands of rooms?', a: 'Then a table with a row for each room is too large. The costs drop less and less with each new room, and so a fee for every room can take the place of counting them. Halving over the fee finds the right number of rooms.' },
    { q: 'Could I ask for the pairs of any stretch directly?', a: 'Not with little work. There is no formula, and a table for all stretches would need 450 million entries. That the window only has to walk a little is what makes this way possible.' },
  ],
  related: ['exactly-k-pieces-that-pay-their-square', 'merge-neighbouring-piles', 'cheapest-jumps-with-a-squared-price', 'most-frequent-value-in-a-range'],
}
