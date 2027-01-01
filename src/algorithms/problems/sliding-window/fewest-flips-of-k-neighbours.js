const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const turnsOf = (n) => `${n} ${n === 1 ? 'turn' : 'turns'}`
const word = (x) => (x ? 'open' : 'closed')
// The row after turning, beginning with all shutters open
const turned = (n, k, starts) => {
  const begins = Array(n + 1).fill(0), row = []
  for (const s of starts) begins[s] ^= 1
  let active = 0
  for (let i = 0; i < n; i++) { active ^= begins[i] ^ (i >= k ? begins[i - k] : 0); row.push(1 - active) }
  return row
}

export default {
  rank: 706,
  title: 'Fewest flips of k neighbours',
  also: ['minimum number of k consecutive bit flips', 'flip k consecutive bits', 'turn all zeros into ones by flipping windows'],
  level: 'hard',
  sections: ['arrays', 'greedy'],
  tags: ['sliding window', 'greedy', 'queue', 'remainders'],
  topics: ['arrays', 'queues'],
  about: 'One move flips k neighbouring values of a row of 0s and 1s. Find the fewest moves that turn the whole row into 1s.',

  task: [
    'The shops in an arcade have roller shutters side by side. In the list `shutters` a 1 is an open one and a 0 a closed one. The caretaker has a switch that always moves exactly `k` neighbouring shutters at once: the closed ones go up, the open ones go down. He chooses which `k` neighbours it moves, and one use of the switch is a turn.',
    'In the end all shutters have to be open. Return the smallest number of turns that does it. If it cannot be done, return -1.',
  ],
  call: {
    name: 'fewestTurns',
    takes: {
      shutters: { type: 'int[]', label: 'Shutters', min: 0, max: 1, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Shutters moved at once', min: 1, max: 100000 },
    },
    gives: 'int',
    valid: ({ shutters, k }) => (k > shutters.length ? `Shutters moved at once: there are only ${shutters.length}.` : undefined),
  },
  examples: [
    { in: { shutters: [1, 0, 0, 1, 1, 1, 0, 1, 1], k: 3 }, out: 3, why: 'Turn 1 to 3, 3 to 5 and 4 to 6. Shutter 3 goes down and up again, and so do 4 and 5. With two turns it does not work.' },
    { in: { shutters: [1, 0, 1, 1], k: 2 }, out: -1, why: 'Each turn moves two shutters. So the number of closed ones stays odd and never gets to 0.' },
    { in: { shutters: [0, 1, 0, 0], k: 1 }, out: 3, why: 'With one shutter at a time, each closed one takes one turn.' },
  ],
  limits: [
    { is: '1 to 100,000 shutters', so: 'Trying out which turns to make is hopeless: for each place there are two choices, to begin a turn or not.' },
    { is: '`k` from 1 up to the number of shutters', so: 'With 50,000 shutters at once, really moving them costs 50,000 steps for each turn.', met: ({ shutters, k }) => shutters.length === 100000 && k >= 50000 },
  ],
  hints: [
    'Look at the shutter on the far left. Which turns can move it at all?',
    'Go from left to right and do what you have to do. How many turns does the shutter at place `i` feel, and which of them began too far to the left?',
    'Look between the shutters instead. At how many places does a single turn change whether two neighbours are alike?',
  ],
  asks: {
    views: { row: { type: 'row', label: 'shutters: 1 is open, 0 is closed' } },
    *steps({ shutters, k }) {
      const draw = (say, cells = shutters, tone = {}, span = {}) => ({ say, vars: { k }, row: { cells, tone, span } })
      const flip = (cells, at) => cells.map((x, i) => (i >= at && i < at + k ? 1 - x : x))
      const one = flip(shutters, 1)
      yield draw('Nine shutters, three of them closed. The switch always moves three neighbours at once.', shutters, { bad: [1, 2, 6] })
      yield draw('A turn on 1 to 3: the shutters 1 and 2 go up, but 3 goes down.', one, { good: [1, 2], bad: [3, 6] }, { turn: [1, 3] })
      yield draw('The switch cannot move two shutters or four. At the right end the last turn is the one on 6 to 8.', one, { pair: [6, 7, 8] }, { turn: [6, 8] })
      yield draw('In the end all of them have to be open.', shutters.map(() => 1), { good: range(0, shutters.length) })
      yield draw('Asked for is the smallest number of turns, here 3. If it cannot be done, the answer is -1.', shutters, { bad: [1, 2, 6] })
    },
  },
  cases: [
    { name: 'All open already', in: { shutters: [1, 1, 1, 1], k: 2 } },
    { name: 'One turn for all', in: { shutters: [0, 0, 0], k: 3 } },
    { name: 'All at once, but not alike', in: { shutters: [0, 1, 0], k: 3 } },
    { name: 'A single closed shutter', in: { shutters: [0], k: 1 } },
    { name: 'Only the last one is closed', in: { shutters: [1, 1, 1, 0], k: 3 } },
    { name: 'Two far apart', in: { shutters: [0, 1, 1, 1, 0], k: 2 } },
    { name: 'Closed in blocks of k', in: { shutters: [0, 0, 1, 0, 0, 0, 0], k: 2 } },
    { name: 'A turn at every place', in: { shutters: [0, 1, 0, 0, 1, 0], k: 3 } },
    { name: 'The right number, the wrong places', in: { shutters: [0, 1, 0, 1, 0, 1], k: 3 } },
  ],
  large: [1000, 20000, 100000],
  random(r, n = r.int(1, 10)) {
    const k = n > 10 ? r.int(2, 500) : r.int(1, Math.min(4, n))
    const row = turned(n, k, r.list(n > 10 ? n >> 2 : r.int(0, 6), () => r.int(0, n - k)))
    if (n <= 10 && r.chance(0.2)) { const at = r.int(0, n - 1); row[at] = 1 - row[at] }
    return { shutters: row, k }
  },
  worst(n) { const k = Math.max(1, n >> 1); return { shutters: turned(n, k, range(0, n - k + 1)), k } },

  approaches: [
    {
      id: 'move-them-all',
      name: 'Go from left to right and really move them',
      time: 'O(n · k)', space: 'O(n)',
      growth: false,
      cost: 'Up to n turns, and each of them moves k shutters. With k about half of n that is n² / 4 steps.',
      idea: [
        'Look at the first shutter. Only one turn reaches it, the one that begins there. If it is closed, you have to make this turn. If it is open, you must not.',
        'After that the first shutter is settled, and the second one is the leftmost. Again only one turn is left that moves it and nothing settled. So go on to the right and make a turn wherever a shutter is closed.',
        'Near the right end there may be no room for a turn any more. If a shutter is still closed there, it cannot be done.',
      ],
      right: 'At each place there is no choice, so there is only one set of turns that leads to the goal. Making the same turn twice would undo it. So the turns of this walk are also the fewest, and if the walk gets stuck, no other way exists.',
      use: 'For small k. It is the shortest solution and needs no thought about turns that are still at work.',
      views: { row: { type: 'row', label: 'shutters as they are now' } },
      *steps({ shutters, k }) {
        const row = [...shutters], n = row.length
        let turns = 0
        for (let i = 0; i < n; i++) {
          if (row[i] === 1) {
            yield { at: 'open', say: `Shutter ${i} is open. Everything up to here is settled, go on.`, vars: { i, turns }, row: { cells: [...row], at: { i }, span: {}, tone: { good: range(0, i + 1), bad: [] } } }
            continue
          }
          if (i + k > n) {
            yield { at: 'stuck', say: `Shutter ${i} is closed, but a turn from here on needs ${k} shutters, and there are only ${n - i}. It cannot be done: -1.`, vars: { i, turns }, row: { cells: [...row], at: { i }, span: {}, tone: { good: range(0, i), bad: [i] } } }
            return -1
          }
          for (let j = i; j < i + k; j++) row[j] = 1 - row[j]
          turns++
          const shut = range(i + 1, i + k).filter((j) => row[j] === 0)
          const side = shut.length ? `Now ${shut.length === 1 ? `shutter ${shut[0]} is` : `${shut.slice(0, 3).join(', ').replace(/, (\d+)$/, shut.length > 3 ? ', $1, …' : ' and $1')} are`} closed.` : 'No shutter in it is closed any more.'
          yield { at: 'turn', say: `Shutter ${i} is closed. The only turn that can still help begins right here: ${k === 1 ? `it moves just this one` : `${i} to ${i + k - 1}`}. ${side}`, vars: { i, turns }, row: { cells: [...row], at: { i }, span: { turn: [i, i + k - 1] }, tone: { good: range(0, i + 1), bad: shut } } }
        }
        yield { at: 'end', say: `All shutters are open, after ${turnsOf(turns)}.`, vars: { turns }, row: { cells: [...row], tone: { good: range(0, n) } } }
        return turns
      },
      code: {
        python: `
def fewest_turns(shutters, k):
    row, turns = shutters[:], 0
    for i in range(len(row)):
        if row[i] == 1:                          #@ open
            continue
        if i + k > len(row):
            return -1                            #@ stuck
        for j in range(i, i + k):
            row[j] = 1 - row[j]                  #@ turn
        turns += 1
    return turns                                 #@ end
`,
        js: `
function fewestTurns(shutters, k) {
  const row = [...shutters];
  let turns = 0;
  for (let i = 0; i < row.length; i++) {
    if (row[i] === 1) continue;                            //@ open
    if (i + k > row.length) return -1;                     //@ stuck
    for (let j = i; j < i + k; j++) row[j] = 1 - row[j];   //@ turn
    turns++;
  }
  return turns;                                            //@ end
}
`,
        java: `
class Solution {
  static int fewestTurns(int[] shutters, int k) {
    int[] row = shutters.clone();
    int turns = 0;
    for (int i = 0; i < row.length; i++) {
      if (row[i] == 1) continue;                           //@ open
      if (i + k > row.length) return -1;                   //@ stuck
      for (int j = i; j < i + k; j++) row[j] = 1 - row[j];   //@ turn
      turns++;
    }
    return turns;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestTurns(vector<int> shutters, int k) {
  vector<int>& row = shutters;
  int n = row.size(), turns = 0;
  for (int i = 0; i < n; i++) {
    if (row[i] == 1) continue;                             //@ open
    if (i + k > n) return -1;                              //@ stuck
    for (int j = i; j < i + k; j++) row[j] = 1 - row[j];   //@ turn
    turns++;
  }
  return turns;                                            //@ end
}
`,
      },
    },
    {
      id: 'window-of-turns',
      name: 'Count the turns that are still at work',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each shutter one turn may come into the count and one may leave it. How large k is plays no part.',
      idea: [
        'The turns are the same as before, but no shutter is moved. You only write down where a turn begins.',
        'A turn that begins at place 3 with `k` = 3 works on 3, 4 and 5. At 6 it has stopped. So the shutter at place `i` feels just the turns that begin at one of the last `k` places. That is a window, and it slides along with you.',
        'If the number of turns in the window is even, the shutter is as it was in the beginning. If it is odd, it is the other way round. If it is closed now, a new turn begins here.',
      ],
      right: 'Two moves of the same shutter cancel each other, so only odd or even matters. And the window holds exactly the turns that reach place `i`: a turn that began k or more places further left ends before it. So each decision is the same as if the shutters had really been moved.',
      use: 'The usual choice. Counting what is still at work instead of doing it helps with all changes that hit a whole stretch.',
      views: { row: { type: 'row', label: 'shutters at the beginning' }, begins: { type: 'row', label: 'turns that begin here', index: false } },
      *steps({ shutters, k }) {
        const n = shutters.length, begins = Array(n).fill(0)
        let active = 0, turns = 0
        for (let i = 0; i < n; i++) {
          const leaves = i >= k && begins[i - k] === 1
          if (leaves) active--
          const now = (shutters[i] + active) % 2, from = Math.max(0, i - k + 1), felt = active
          const works = range(from, i).filter((j) => begins[j])
          const stops = leaves ? `The turn from ${i - k} has stopped. ` : ''
          const state = felt === 0 ? `No turn is at work, so shutter ${i} is ${word(now)} as before` : `${felt === 1 ? 'One turn is at work' : `${turnsOf(felt)} are at work, ${felt % 2 ? 'an odd' : 'an even'} number`}, so shutter ${i}, ${word(shutters[i])} at first, is ${felt % 2 ? '' : 'still '}${word(now)}${felt % 2 ? ' now' : ''}`
          const cells = () => range(0, n).map((j) => (j < i || (j === i && begins[i]) ? begins[j] || '' : ''))
          const draw = (at, say, tone) => ({ at, say, vars: { active, turns }, row: { cells: shutters, at: { i }, tone }, begins: { cells: cells(), span: { 'at work': [from, i] }, tone: { pair: works, gone: range(0, from).filter((j) => begins[j]), now: begins[i] ? [i] : [] } } })
          if (now === 1) { yield draw(leaves ? ['stop', 'look'] : 'look', `${stops}${state}. Go on.`, { good: [i] }); continue }
          if (i + k > n) { yield draw([...(leaves ? ['stop'] : []), 'look', 'stuck'], `${stops}${state}. There is no room for a turn of ${k} any more: -1.`, { bad: [i] }); return -1 }
          begins[i] = 1
          active++
          turns++
          yield draw([...(leaves ? ['stop'] : []), 'look', 'turn'], `${stops}${state}. A new turn begins at ${i}.`, { now: [i] })
        }
        yield { at: 'end', say: `The last shutter is reached, and all of them are open. ${turns === 1 ? '1 turn was' : `${turns} turns were`} needed.`, vars: { turns }, row: { cells: shutters }, begins: { cells: begins.map((x) => x || ''), tone: { good: range(0, n).filter((j) => begins[j]) } } }
        return turns
      },
      code: {
        python: `
def fewest_turns(shutters, k):
    n = len(shutters)
    begins, active, turns = [0] * n, 0, 0
    for i in range(n):
        if i >= k:
            active -= begins[i - k]              #@ stop
        if (shutters[i] + active) % 2 == 1:      #@ look
            continue
        if i + k > n:
            return -1                            #@ stuck
        begins[i] = 1                            #@ turn
        active += 1
        turns += 1
    return turns                                 #@ end
`,
        js: `
function fewestTurns(shutters, k) {
  const n = shutters.length, begins = new Array(n).fill(0);
  let active = 0, turns = 0;
  for (let i = 0; i < n; i++) {
    if (i >= k) active -= begins[i - k];                   //@ stop
    if ((shutters[i] + active) % 2 === 1) continue;        //@ look
    if (i + k > n) return -1;                              //@ stuck
    begins[i] = 1;                                         //@ turn
    active++;
    turns++;
  }
  return turns;                                            //@ end
}
`,
        java: `
class Solution {
  static int fewestTurns(int[] shutters, int k) {
    int n = shutters.length, active = 0, turns = 0;
    int[] begins = new int[n];
    for (int i = 0; i < n; i++) {
      if (i >= k) active -= begins[i - k];                 //@ stop
      if ((shutters[i] + active) % 2 == 1) continue;       //@ look
      if (i + k > n) return -1;                            //@ stuck
      begins[i] = 1;                                       //@ turn
      active++;
      turns++;
    }
    return turns;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int fewestTurns(const vector<int>& shutters, int k) {
  int n = shutters.size(), active = 0, turns = 0;
  vector<int> begins(n);
  for (int i = 0; i < n; i++) {
    if (i >= k) active -= begins[i - k];                   //@ stop
    if ((shutters[i] + active) % 2 == 1) continue;         //@ look
    if (i + k > n) return -1;                              //@ stuck
    begins[i] = 1;                                         //@ turn
    active++;
    turns++;
  }
  return turns;                                            //@ end
}
`,
      },
    },
    {
      id: 'pair-the-seams',
      name: 'Look at the seams between the shutters',
      time: 'O(n)', space: 'O(k)',
      cost: 'One look at each of the n + 1 seams, and for each remainder of k one place to remember.',
      idea: [
        'Call the place between two neighbours a seam, and think of an open shutter at either end of the row. Seam `i` lies to the left of shutter `i`. It is marked if the shutters on its two sides differ. The goal is a row without marks.',
        'A turn on 1 to 3 changes only the seams 1 and 4. Inside the turn both neighbours are moved, so what was alike stays alike. So a turn always changes two seams that are `k` apart, no more.',
        'Two marked seams go away together if their distance is a multiple of `k`: put turns side by side from the one to the other. That takes distance / `k` turns. So sort the marks by their remainder when divided by `k` and pair them from left to right in each group.',
      ],
      right: 'A turn never changes seams of two different groups, so each group is a task of its own. In a group the leftmost mark can only move to the right, k places with each turn, until it meets the next mark. So the pairs are forced. If a group has an odd number of marks, one is always left over, and it cannot be done.',
      use: 'When the row comes in piece by piece and is much longer than k. It also tells you at a glance why a row cannot be opened.',
      views: { row: { type: 'row', label: 'shutters at the beginning' }, seams: { type: 'row', label: 'seams, × where the two sides differ', index: false }, waits: { type: 'map', label: 'marks without a partner' } },
      *steps({ shutters, k }) {
        const n = shutters.length, waiting = Array(k).fill(-1), side = (i) => (i < 0 || i >= n ? 1 : shutters[i])
        const seams = range(0, n + 1).map((i) => (side(i - 1) !== side(i) ? '×' : '')), done = []
        let turns = 0
        const waits = () => waiting.map((at, group) => [`remainder ${group}`, at]).filter(([, at]) => at >= 0)
        const draw = (at, say, tone = {}, blocks = {}) => ({ at, say, vars: { turns }, row: { cells: shutters, tone: { pair: [], kept: [], ...blocks }, span: {} }, seams: { cells: seams, tone: { good: [...done], ...tone } }, waits: { pairs: waits() } })
        const marks = range(0, n + 1).filter((i) => seams[i])
        yield draw('look', `${marks.length ? `The sides differ at ${marks.length} seams` : 'No seam is marked'}. Seam ${marks[0] ?? 0} lies to the left of shutter ${marks[0] ?? 0}. Outside we think of open shutters.`, { now: marks })
        for (const i of marks) {
          const group = i % k, partner = waiting[group]
          if (partner < 0) {
            waiting[group] = i
            yield draw('wait', `Seam ${i} is marked. ${i} divided by ${k} leaves ${group}, and nobody with this remainder is waiting. So it waits.`, { now: [i] })
          } else {
            const more = (i - partner) / k
            turns += more
            waiting[group] = -1
            done.push(partner, i)
            const blocks = { pair: [], kept: [] }
            for (let t = 0; t < more; t++) blocks[t % 2 ? 'kept' : 'pair'].push(...range(partner + t * k, partner + t * k + k))
            yield draw('pair', `Seam ${i} also leaves ${group}, like seam ${partner}. They are ${i - partner} apart, so ${more === 1 ? 'one turn removes both' : `${turnsOf(more)} side by side remove both`}.`, { now: [i, partner] }, blocks)
          }
        }
        const left = waiting.filter((at) => at >= 0)
        yield draw('end', left.length ? `Seam ${left[0]} found no partner. Its mark can be moved, but never removed: -1.` : `Every mark has found its partner. Together ${turnsOf(turns)}.`, left.length ? { bad: left } : {})
        return left.length ? -1 : turns
      },
      code: {
        python: `
def fewest_turns(shutters, k):
    waiting, turns = [-1] * k, 0
    before = 1
    for i in range(len(shutters) + 1):
        now = shutters[i] if i < len(shutters) else 1
        if now != before:                        #@ look
            group = i % k
            if waiting[group] < 0:
                waiting[group] = i               #@ wait
            else:
                turns += (i - waiting[group]) // k   #@ pair
                waiting[group] = -1
        before = now
    return turns if max(waiting) < 0 else -1     #@ end
`,
        js: `
function fewestTurns(shutters, k) {
  const waiting = new Array(k).fill(-1);
  let turns = 0, before = 1;
  for (let i = 0; i <= shutters.length; i++) {
    const now = shutters[i] ?? 1, group = i % k;
    if (now !== before) {                                  //@ look
      if (waiting[group] < 0) waiting[group] = i;          //@ wait
      else {
        turns += (i - waiting[group]) / k;                 //@ pair
        waiting[group] = -1;
      }
    }
    before = now;
  }
  return waiting.every((at) => at < 0) ? turns : -1;       //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTurns(int[] shutters, int k) {
    int n = shutters.length, turns = 0, before = 1;
    int[] waiting = new int[k];
    Arrays.fill(waiting, -1);
    for (int i = 0; i <= n; i++) {
      int now = i < n ? shutters[i] : 1, group = i % k;
      if (now != before) {                                 //@ look
        if (waiting[group] < 0) waiting[group] = i;        //@ wait
        else {
          turns += (i - waiting[group]) / k;               //@ pair
          waiting[group] = -1;
        }
      }
      before = now;
    }
    return Arrays.stream(waiting).allMatch(at -> at < 0) ? turns : -1;   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestTurns(const vector<int>& shutters, int k) {
  int n = shutters.size(), turns = 0, before = 1;
  vector<int> waiting(k, -1);
  for (int i = 0; i <= n; i++) {
    int now = i < n ? shutters[i] : 1, group = i % k;
    if (now != before) {                                   //@ look
      if (waiting[group] < 0) waiting[group] = i;          //@ wait
      else {
        turns += (i - waiting[group]) / k;                 //@ pair
        waiting[group] = -1;
      }
    }
    before = now;
  }
  bool left = *max_element(waiting.begin(), waiting.end()) >= 0;
  return left ? -1 : turns;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Jumps behind each turn without looking inside',
      js: `
function fewestTurns(shutters, k) {
  let turns = 0;
  for (let i = 0; i < shutters.length; i++) {
    if (shutters[i] === 1) continue;
    if (i + k > shutters.length) return -1;
    turns++;
    i += k - 1;
  }
  return turns;
}
`,
    },
    {
      name: 'Lets every turn work on to the end of the row',
      js: `
function fewestTurns(shutters, k) {
  let turns = 0;
  for (let i = 0; i < shutters.length; i++) {
    if ((shutters[i] + turns) % 2 === 1) continue;
    if (i + k > shutters.length) return -1;
    turns++;
  }
  return turns;
}
`,
    },
    {
      name: 'Lets a turn stick out over the right end',
      js: `
function fewestTurns(shutters, k) {
  const row = [...shutters];
  let turns = 0;
  for (let i = 0; i < row.length; i++) {
    if (row[i] === 1) continue;
    for (let j = i; j < Math.min(row.length, i + k); j++) row[j] = 1 - row[j];
    turns++;
  }
  return turns;
}
`,
    },
    {
      name: 'Divides the number of closed shutters by k',
      js: `
function fewestTurns(shutters, k) {
  const closed = shutters.filter((x) => x === 0).length;
  return closed % k === 0 ? closed / k : -1;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going on behind the turn at once', text: 'A turn also closes shutters that were open. So after a turn the next place to look at is the next shutter, not the one behind the turn.', wrong: 'Jumps behind each turn without looking inside', shows: { shutters: [0, 1, 0], k: 2 } },
    { title: 'Letting a turn work for ever', text: 'A turn moves k shutters and no more. When you come to place `i`, the turn that began at `i − k` has to leave the count.', wrong: 'Lets every turn work on to the end of the row', shows: { shutters: [0, 0, 1], k: 2 } },
    { title: 'Not checking the room at the end', text: 'The switch cannot move fewer than k shutters. A closed one among the last k − 1 that no earlier turn reaches means that it cannot be done.', wrong: 'Lets a turn stick out over the right end', shows: { shutters: [1, 1, 0], k: 2 } },
    { title: 'Only counting the closed ones', text: 'Three closed shutters and k = 3 sounds like one turn. It is only if they stand side by side.', wrong: 'Divides the number of closed shutters by k', shows: { shutters: [0, 1, 0], k: 2 } },
  ],
  questions: [
    { q: 'Does the order of the turns matter?', a: 'No. In the end each shutter has been moved a certain number of times, and only odd or even counts. So you may put the turns in order from left to right.' },
    { q: 'How can “take the first closed one” be the best, if it closes others again?', a: 'Because it is not one choice among several. If you do not turn there, nothing further right can open this shutter. When there is only one way, it is also the shortest.' },
    { q: 'When is it impossible?', a: 'Look at the seams. If for some remainder of k the number of marked seams is odd, one mark is left over. With k = 2 this means: the number of closed shutters is odd.' },
    { q: 'Can I start at the right end instead?', a: 'Yes, the task looks the same from both sides. The turns are even the same ones, only found in the other order.' },
    { q: 'Can I do without the second list?', a: 'You can mark the beginning of a turn in the list itself, for example by adding 2. A queue with the turns at work needs at most k places. And the way with the seams keeps k numbers.' },
  ],
  related: ['bring-all-ones-together-in-a-ring', 'longest-run-of-ones-with-k-flips', 'first-negative-in-every-window'],
}
