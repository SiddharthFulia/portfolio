const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const file = (i) => 'ABCDEFGHIJKL'[i] ?? `${i}`
const blocks = (n) => `${n} ${n === 1 ? 'block' : 'blocks'}`
const turnsOf = (n) => `${n} ${n === 1 ? 'turn' : 'turns'}`
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// One column for each file, one row for each thing that is known about it
const table = (rows, tone = {}) => ({ top: rows[0][1].map((_, i) => file(i)), left: rows.map(([name]) => name), rows: rows.map(([, cells]) => cells), tone })
const cells = (row, columns) => columns.map((i) => [row, i])

export default {
  rank: 256,
  title: 'Who finishes when in a round-robin',
  known: ['round-robin scheduling'],
  also: ['process scheduling with a time quantum', 'completion times in round robin'],
  level: 'medium',
  tags: ['queue', 'simulation', 'sorting', 'fenwick tree'],
  topics: ['queues', 'sorting', 'fenwick-trees'],
  about: 'Several files are sent in turns, a few blocks of each at a time. Work out when each of them is complete.',

  task: [
    'Several people download a file from the same small server. `sizes` says how many blocks each file has. The server does not send one whole file after the other, or a short one would have to wait behind a huge one. It sends in turns: the first file in line gets up to `q` blocks. If it is not complete then, it goes to the end of the line, and the next one has its turn. This is called round-robin.',
    'At the beginning all files stand in line in the order of the list. A file that needs fewer than `q` blocks more gives the line free at once. Return for each file how many blocks the server has sent in all, counting every file, at the moment when it is complete.',
  ],
  call: {
    name: 'completeAt',
    takes: {
      sizes: { type: 'int[]', label: 'Blocks of each file', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 6 },
      q: { type: 'int', label: 'Blocks in one turn q', min: 1, max: 1000000000, most: 9999 },
    },
    gives: 'long[]',
  },
  examples: [
    { in: { sizes: [5, 2, 7, 3, 4], q: 3 }, out: [16, 5, 21, 11, 20], why: 'Call them A to E. First they get 3, 2, 3, 3 and 3 blocks. B is complete after 5, D after 11. Then A gets its last 2 at 16, C gets 3 more, E its last one at 20, and C the last one of all at 21.' },
    { in: { sizes: [4, 2, 3], q: 10 }, out: [4, 6, 9], why: 'Every file fits into a single turn. So they are sent one after the other.' },
    { in: { sizes: [3, 1, 2], q: 1 }, out: [6, 2, 5], why: 'One block each time: A, B, C, A, C, A. The first file in line is the last one to be complete.' },
  ],
  limits: [
    { is: '1 to 100,000 files', so: 'Comparing each file with every other one takes 10 billion looks.' },
    { is: 'Up to 1,000,000,000 blocks in a file', so: 'All files together can have 100,000 billion blocks. The answers need 64 bits.' },
    { is: 'q from 1 to 1,000,000,000', so: 'With q = 1 every single block is a turn of its own. Playing them all through is out of the question for large files.' },
  ],
  hints: [
    'First play it as it is described. Which data structure is a line in which the front one leaves and joins again at the end?',
    'You know how many turns a file needs. When it is complete, how many turns have the files in front of it had, and how many those behind it?',
    'Take the files in the order of how many turns they need. What is easy to say about all files that need fewer?',
  ],
  asks: {
    views: { files: { type: 'grid', look: 'table', label: 'the files' }, sent: { type: 'intervals', label: 'what the server sends, one line for each file' } },
    *steps({ sizes }) {
      const plan = [[0, 3, 0], [3, 5, 1], [5, 8, 2], [8, 11, 3], [11, 14, 4], [14, 16, 0], [16, 19, 2], [19, 20, 4], [20, 21, 2]]
      const draw = (say, k, tone = {}, done = {}, now, vars = {}) => ({ say, vars, files: table([['blocks', sizes], ['complete at', sizes.map((_, i) => done[i] ?? null)]], { good: cells(1, Object.keys(done).map(Number)), ...(now !== undefined && { now: [[0, now]] }) }), sent: { bars: plan.map(([a, b, i], n) => [a, b, n < k ? file(i) : '']).slice(0, Math.max(k, 1)), row: plan.map((p) => p[2]).slice(0, Math.max(k, 1)), tone } })
      yield draw('Five files wait in line. When is each of them complete? One turn is 3 blocks, so A sends 3 of its 5 and goes to the end.', 1, { now: [0] }, {}, 0)
      yield draw('B needs only 2 blocks. It is complete when the server has sent 3 + 2 = 5 blocks in all.', 2, { good: [1], kept: [0] }, { 1: 5 }, 1)
      yield draw('Nobody waits for the rest of a turn: C begins right at 5, not at 6.', 3, { now: [2], kept: [0, 1] }, { 1: 5 }, 2)
      yield draw('D is complete at 11. Its 3 blocks fit exactly into one turn, so it does not join the line again.', 4, { good: [3], kept: [0, 1, 2] }, { 1: 5, 3: 11 }, 3)
      yield draw('After E the line is A, C, E. Now A gets its last 2 blocks and is complete at 16.', 6, { good: [5], kept: [0, 1, 2, 3, 4] }, { 0: 16, 1: 5, 3: 11 }, 0)
      yield draw('So it goes on until 21, when all blocks are sent. Return the numbers in the order of the files: 16, 5, 21, 11, 20.', 9, { good: [1, 3, 5, 7, 8] }, { 0: 16, 1: 5, 2: 21, 3: 11, 4: 20 })
    },
  },
  cases: [
    { name: 'One file', in: { sizes: [7], q: 2 } },
    { name: 'All files equal', in: { sizes: [4, 4, 4], q: 2 } },
    { name: 'Every size is a multiple of q', in: { sizes: [6, 3, 9, 3], q: 3 } },
    { name: 'One huge file in front', in: { sizes: [40, 1, 2, 1], q: 5 } },
    { name: 'The shortest one at the end', in: { sizes: [5, 4, 3, 2, 1], q: 2 } },
    { name: 'One block in each turn', in: { sizes: [2, 5, 1, 4], q: 1 } },
    { name: 'One block more than a turn', in: { sizes: [4, 3, 4], q: 3 } },
    { name: 'A turn as long as the longest file', in: { sizes: [2, 8, 5], q: 8 } },
    { name: 'More blocks than 32 bits can count', in: { sizes: [1000000000, 999999999, 1000000000, 1], q: 400000000 } },
    { name: 'The largest files and the longest turn', in: { sizes: [1000000000, 1000000000, 1000000000], q: 1000000000 } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 6)) => (n > 10 ? { sizes: r.ints(n, 1, 1000000), q: 50000 } : { sizes: r.ints(n, 1, r.pick([6, 15])), q: r.int(1, 5) }),
  worst: (n) => ({ sizes: Array.from({ length: n }, (_, i) => 1000000000 - ((i * 7919) % 1000)), q: n > 5000 ? 100000000 : 5000 }),

  approaches: [
    {
      id: 'play-every-turn',
      name: 'Play every turn with a queue',
      time: 'O(n + R)', space: 'O(n)',
      growth: false,
      cost: 'R is the number of all turns, and each of them takes a few steps. For a file of 1,000 blocks and q = 10 that is 100 turns, for one of a billion blocks and q = 1 a billion.',
      idea: [
        'The line is a queue: taken from the front, joined at the end. Take the first file, send up to `q` blocks of it, and add them to the counter of all blocks sent.',
        'If blocks are left, the file joins again at the end. If not, the counter says when it was complete, and it is out of the line.',
      ],
      right: 'It does exactly what the server does, turn by turn. The counter moves on only by what is really sent, so it is right at the end of every turn too.',
      use: 'When there are few turns, or when something can happen in between, for example new files that join later. This is also how a computer lets many programs share one processor.',
      views: { line: { type: 'queue', label: 'the line, front on the left' }, sent: { type: 'intervals', label: 'what the server sends' }, files: { type: 'grid', look: 'table', label: 'the files' } },
      *steps({ sizes, q }) {
        const n = sizes.length, left = [...sizes], done = sizes.map(() => null), line = range(0, n), bars = [], row = []
        let sent = 0
        const draw = (at, say, tone = {}, chips = {}, marks = {}) => ({ at, say, vars: { sent }, line: { cells: line.map(file), tone: chips }, sent: { bars: bars.length ? bars : [[0, Math.min(q, sizes[0]), '']], row: row.length ? row : [0], tone }, files: table([['left', left], ['complete at', done]], marks) })
        yield draw('begin', `${n === 1 ? 'One file waits' : `${n} files wait`} in line. In each turn up to ${blocks(q)} go out.`, { gone: [0] }, { now: [0] })
        while (line.length) {
          const i = line.shift(), had = left[i], part = Math.min(q, had)
          bars.push([sent, sent + part, file(i)])
          row.push(i)
          sent += part
          left[i] -= part
          const k = bars.length - 1, before = { kept: range(0, k) }
          if (left[i]) {
            line.push(i)
            yield draw(['turn', 'back'], `${file(i)} sends ${part} of its ${blocks(had)}. ${left[i]} ${left[i] === 1 ? 'is' : 'are'} left, so it ${line.length === 1 ? 'goes on alone' : 'goes to the end of the line'}.`, { now: [k], ...before }, { now: [line.length - 1] }, { now: [[0, i]] })
          } else {
            done[i] = sent
            yield draw(['turn', 'done'], `${file(i)} sends its last ${part === 1 ? 'block' : `${part} blocks`}. The server has sent ${blocks(sent)} by now, so ${file(i)} is complete at ${sent}.`, { good: [k], ...before }, {}, { good: [[1, i]] })
          }
        }
        yield draw('end', `The line is empty after ${turnsOf(bars.length)}. Every file has its number.`, { kept: range(0, bars.length) }, {}, { good: cells(1, range(0, n)) })
        return done
      },
      code: {
        python: `
from collections import deque

def complete_at(sizes, q):
    left = list(sizes)                             #@ begin
    done = [0] * len(sizes)                        #@ begin
    line = deque(range(len(sizes)))                #@ begin
    sent = 0                                       #@ begin
    while line:
        file = line.popleft()                      #@ turn
        part = min(q, left[file])                  #@ turn
        sent += part                               #@ turn
        left[file] -= part                         #@ turn
        if left[file] > 0:
            line.append(file)                      #@ back
        else:
            done[file] = sent                      #@ done
    return done                                    #@ end
`,
        js: `
function completeAt(sizes, q) {
  const n = sizes.length;
  const left = [...sizes], done = Array(n).fill(0);   //@ begin
  const line = sizes.map((_, i) => i);   // a ring: who joins takes the place that got free
  let front = 0, waiting = n, sent = 0;            //@ begin
  while (waiting > 0) {
    const file = line[front];                      //@ turn
    const part = Math.min(q, left[file]);          //@ turn
    sent += part;                                  //@ turn
    left[file] -= part;                            //@ turn
    if (left[file] > 0) {
      line[(front + waiting) % n] = file;          //@ back
    } else {
      done[file] = sent;                           //@ done
      waiting--;                                   //@ done
    }
    front = (front + 1) % n;
  }
  return done;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] completeAt(int[] sizes, int q) {
    int[] left = sizes.clone();                    //@ begin
    long[] done = new long[sizes.length];          //@ begin
    Deque<Integer> line = new ArrayDeque<>();      //@ begin
    for (int i = 0; i < sizes.length; i++) line.addLast(i);   //@ begin
    long sent = 0;                                 //@ begin
    while (!line.isEmpty()) {
      int file = line.pollFirst();                 //@ turn
      int part = Math.min(q, left[file]);          //@ turn
      sent += part;                                //@ turn
      left[file] -= part;                          //@ turn
      if (left[file] > 0) {
        line.addLast(file);                        //@ back
      } else {
        done[file] = sent;                         //@ done
      }
    }
    return done;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <vector>
using namespace std;

vector<long long> completeAt(const vector<int>& sizes, int q) {
  vector<int> left = sizes;                        //@ begin
  vector<long long> done(sizes.size());            //@ begin
  queue<int> line;                                 //@ begin
  for (int i = 0; i < (int)sizes.size(); i++) line.push(i);   //@ begin
  long long sent = 0;                              //@ begin
  while (!line.empty()) {
    int file = line.front();                       //@ turn
    line.pop();                                    //@ turn
    int part = min(q, left[file]);                 //@ turn
    sent += part;                                  //@ turn
    left[file] -= part;                            //@ turn
    if (left[file] > 0) {
      line.push(file);                             //@ back
    } else {
      done[file] = sent;                           //@ done
    }
  }
  return done;                                     //@ end
}
`,
      },
    },
    {
      id: 'ask-what-was-sent',
      name: 'Ask what everybody has got by then',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For each of the n files all n files are looked at once. How many turns there are does not matter any more. The answer itself is not counted as space.',
      idea: [
        'You need not play the turns to know when a file is complete. Say it needs 3 turns. Stop the server in your mind right after the third one, and ask what each file has got by then.',
        'Files in front of it have had their third turn as well, so they got up to 3 · q blocks. Files behind it have had only two, so up to 2 · q. Nobody gets more than the file has blocks.',
        'Add it all up. That is the number of blocks sent, so it is the answer for this file.',
      ],
      right: 'The order in the line never changes. Files only drop out, and nobody overtakes. So in every round the files in front have their turn before this one, and those behind it after it. That fixes how many turns each file has had at that moment.',
      use: 'When there are few files with very many turns, or when only one file is asked about: that takes a single walk.',
      views: { files: { type: 'grid', look: 'table', label: 'the files' } },
      *steps({ sizes, q }) {
        const n = sizes.length, done = sizes.map(() => null)
        const draw = (at, say, got, tone, vars = {}) => ({ at, say, vars, files: table([['blocks', sizes], ['sent by then', got], ['complete at', done]], tone) })
        yield draw('begin', `For each file we look at the moment when it is complete, and count what everybody has got by then.`, sizes.map(() => null), {}, { q })
        for (let i = 0; i < n; i++) {
          const turns = Math.ceil(sizes[i] / q), got = sizes.map((s, j) => Math.min(s, (j <= i ? turns : turns - 1) * q)), time = got.reduce((a, b) => a + b, 0)
          const say = `${file(i)} needs ${turnsOf(turns)}. ${i ? `Those in front have had ${turns} too` : 'Nobody stands in front'}${i < n - 1 ? `, those behind ${turns > 1 ? `only ${turns - 1}` : 'none yet'}` : ', nobody stands behind'}.`
          yield draw(['turns', 'most'], say, got, { now: [[0, i], [1, i]], pair: cells(1, range(0, i)), kept: cells(1, range(i + 1, n)) }, { turns, q })
          done[i] = time
          yield draw(['add', 'done'], `Together ${n > 1 && n < 7 ? `${got.join(' + ')} = ` : ''}${blocks(time)} are sent when ${file(i)} is complete.`, got, { good: [[2, i]], now: cells(1, range(0, n)) }, { turns, q })
        }
        yield draw('end', `Every file was asked about once, and no turn had to be played.`, sizes.map(() => null), { good: cells(2, range(0, n)) }, { q })
        return done
      },
      code: {
        python: `
def complete_at(sizes, q):
    done = []                                      #@ begin
    for i, size in enumerate(sizes):
        turns = (size + q - 1) // q                #@ turns
        sent = 0
        for j, other in enumerate(sizes):
            most = (turns if j <= i else turns - 1) * q   #@ most
            sent += other if other < most else most       #@ add
        done.append(sent)                          #@ done
    return done                                    #@ end
`,
        js: `
function completeAt(sizes, q) {
  const n = sizes.length;
  const done = Array(n);                           //@ begin
  for (let i = 0; i < n; i++) {
    const turns = Math.ceil(sizes[i] / q);         //@ turns
    let sent = 0;
    for (let j = 0; j < n; j++) {
      const most = (j <= i ? turns : turns - 1) * q;   //@ most
      sent += sizes[j] < most ? sizes[j] : most;   //@ add
    }
    done[i] = sent;                                //@ done
  }
  return done;                                     //@ end
}
`,
        java: `
class Solution {
  static long[] completeAt(int[] sizes, int q) {
    int n = sizes.length;
    long[] done = new long[n];                     //@ begin
    for (int i = 0; i < n; i++) {
      long turns = (sizes[i] + (long) q - 1) / q;  //@ turns
      long sent = 0;
      for (int j = 0; j < n; j++) {
        long most = (j <= i ? turns : turns - 1) * q;   //@ most
        sent += Math.min(sizes[j], most);          //@ add
      }
      done[i] = sent;                              //@ done
    }
    return done;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<long long> completeAt(const vector<int>& sizes, int q) {
  int n = sizes.size();
  vector<long long> done(n);                       //@ begin
  for (int i = 0; i < n; i++) {
    long long turns = (sizes[i] + (long long)q - 1) / q;   //@ turns
    long long sent = 0;
    for (int j = 0; j < n; j++) {
      long long most = (j <= i ? turns : turns - 1) * q;   //@ most
      sent += min((long long)sizes[j], most);      //@ add
    }
    done[i] = sent;                                //@ done
  }
  return done;                                     //@ end
}
`,
      },
    },
    {
      id: 'sort-by-turns',
      name: 'Sort by turns and count who is still in line',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes n log n steps. After that, each file needs one count and one entry in a Fenwick tree, about log n steps each.',
      idea: [
        'Files drop out in the order of how many turns they need, and with equal turns in the order of the line. So take them in this order. Everybody taken earlier is complete, and their sizes are one running sum.',
        'Everybody else is still in line and has got full turns only. Those in front have had as many turns as this file, those behind it one less. So it is enough to know how many they are, not who they are.',
        'To count the complete files in front, use a **Fenwick tree**: a list in which each entry holds the count for a block of places. Counting up to a place and adding a file both touch only a few entries. The rest is subtraction.',
      ],
      right: 'A file still in line has more blocks than all the turns it has had, or it would have been taken before. So nothing has to be cut off, and turns times q is exact for it. A complete file counts with its whole size. These are the same numbers as with one look at each file, only added in groups.',
      use: 'For many files with many turns. The pattern comes up often: sort, so that one condition holds by itself, and count the other one with a tree.',
      views: { files: { type: 'grid', look: 'table', label: 'the files' } },
      *steps({ sizes, q }) {
        const n = sizes.length, turns = sizes.map((s) => Math.ceil(s / q)), done = sizes.map(() => null), full = new Set()
        const order = range(0, n).sort((a, b) => turns[a] - turns[b] || a - b)
        const draw = (at, say, tone, vars = {}, got = sizes.map(() => null)) => ({ at, say, vars, files: table([['blocks', sizes], ['turns', turns], ['sent by then', got], ['complete at', done]], tone) })
        let used = 0
        yield draw('turns', `With ${q} in a turn, ${listed(sizes.map((s, i) => `${file(i)} needs ${turns[i]}`))}. That tells in which order they drop out.`, { now: cells(1, range(0, n)) }, { used })
        yield draw('sort', `Fewest turns first, and with equal turns whoever stands further in front: ${order.map(file).join(', ')}.`, { good: cells(1, [order[0]]) }, { used })
        for (const [rank, i] of order.entries()) {
          const earlier = used, front = range(0, i).filter((j) => !full.has(j)), behind = range(i + 1, n).filter((j) => !full.has(j)), t = turns[i]
          used += sizes[i]
          const got = sizes.map((s, j) => (full.has(j) || j === i ? s : (j < i ? t : t - 1) * q))
          const groups = { kept: cells(2, [...full]), pair: cells(2, front), now: cells(2, behind) }
          yield draw(['full', 'count'], `${file(i)} is next, with ${blocks(sizes[i])}. ${rank ? `${listed(order.slice(0, rank).map(file))} ${rank === 1 ? 'is' : 'are'} complete already, with ${earlier}.` : 'Nobody is complete before it.'} Still in line: ${front.length} in front, ${behind.length} behind.`, { ...groups, good: [[2, i]] }, { used, before: front.length, behind: behind.length }, got)
          done[i] = used + front.length * t * q + behind.length * (t - 1) * q
          full.add(i)
          yield draw(['finish', 'mark'], `${used} from the complete ones, ${front.length} · ${t * q} from those in front, ${behind.length} · ${(t - 1) * q} from those behind: ${file(i)} is complete at ${done[i]}.`, { ...groups, good: [[3, i]] }, { used, before: front.length, behind: behind.length }, got)
        }
        yield draw('end', `All files are complete, the last one is ${file(order.at(-1))} at ${used}, the number of all blocks.`, { good: cells(3, range(0, n)) }, { used })
        return done
      },
      code: {
        python: `
def complete_at(sizes, q):
    n = len(sizes)
    turns = [(size + q - 1) // q for size in sizes]   #@ turns
    order = sorted(range(n), key=lambda i: turns[i])  #@ sort
    tree = [0] * (n + 1)
    done = [0] * n
    used = 0
    for rank, i in enumerate(order):
        used += sizes[i]                           #@ full
        full = 0
        at = i
        while at > 0:                              #@ count
            full += tree[at]                       #@ count
            at -= at & -at                         #@ count
        before = i - full                          #@ count
        behind = n - 1 - i - (rank - full)         #@ count
        done[i] = used + (before * turns[i] + behind * (turns[i] - 1)) * q   #@ finish
        at = i + 1
        while at <= n:                             #@ mark
            tree[at] += 1                          #@ mark
            at += at & -at                         #@ mark
    return done                                    #@ end
`,
        js: `
function completeAt(sizes, q) {
  const n = sizes.length;
  const turns = sizes.map((size) => Math.ceil(size / q));   //@ turns
  const order = sizes.map((_, i) => i);
  order.sort((a, b) => turns[a] - turns[b] || a - b);   //@ sort
  const tree = Array(n + 1).fill(0), done = Array(n);
  let used = 0;
  for (let rank = 0; rank < n; rank++) {
    const i = order[rank];
    used += sizes[i];                              //@ full
    let full = 0;
    for (let at = i; at > 0; at -= at & -at) full += tree[at];   //@ count
    const before = i - full;                       //@ count
    const behind = n - 1 - i - (rank - full);      //@ count
    done[i] = used + (before * turns[i] + behind * (turns[i] - 1)) * q;   //@ finish
    for (let at = i + 1; at <= n; at += at & -at) tree[at]++;   //@ mark
  }
  return done;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long[] completeAt(int[] sizes, int q) {
    int n = sizes.length;
    long[] turns = new long[n], done = new long[n];
    Integer[] order = new Integer[n];
    for (int i = 0; i < n; i++) {
      turns[i] = (sizes[i] + (long) q - 1) / q;    //@ turns
      order[i] = i;
    }
    Arrays.sort(order, (a, b) -> Long.compare(turns[a], turns[b]));   //@ sort
    int[] tree = new int[n + 1];
    long used = 0;
    for (int rank = 0; rank < n; rank++) {
      int i = order[rank], full = 0;
      used += sizes[i];                            //@ full
      for (int at = i; at > 0; at -= at & -at) full += tree[at];   //@ count
      int before = i - full;                       //@ count
      int behind = n - 1 - i - (rank - full);      //@ count
      done[i] = used + (before * turns[i] + behind * (turns[i] - 1)) * q;   //@ finish
      for (int at = i + 1; at <= n; at += at & -at) tree[at]++;   //@ mark
    }
    return done;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<long long> completeAt(const vector<int>& sizes, int q) {
  int n = sizes.size();
  vector<long long> turns(n), done(n);
  for (int i = 0; i < n; i++) turns[i] = (sizes[i] + (long long)q - 1) / q;   //@ turns
  vector<int> order(n), tree(n + 1);
  iota(order.begin(), order.end(), 0);
  stable_sort(order.begin(), order.end(),
              [&](int a, int b) { return turns[a] < turns[b]; });   //@ sort
  long long used = 0;
  for (int rank = 0; rank < n; rank++) {
    int i = order[rank], full = 0;
    used += sizes[i];                              //@ full
    for (int at = i; at > 0; at -= at & -at) full += tree[at];   //@ count
    int before = i - full;                         //@ count
    int behind = n - 1 - i - (rank - full);        //@ count
    done[i] = used + (before * turns[i] + behind * (turns[i] - 1)) * q;   //@ finish
    for (int at = i + 1; at <= n; at += at & -at) tree[at]++;   //@ mark
  }
  return done;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Sends one whole file after the other',
      js: `
function completeAt(sizes, q) {
  let sent = 0;
  return sizes.map((size) => (sent += size));
}
`,
    },
    {
      name: 'Counts q blocks for every turn',
      js: `
function completeAt(sizes, q) {
  const left = [...sizes], done = sizes.map(() => 0);
  let line = sizes.map((_, i) => i), sent = 0;
  while (line.length) {
    const again = [];
    for (const i of line) {
      sent += q;
      left[i] -= q;
      if (left[i] > 0) again.push(i);
      else done[i] = sent;
    }
    line = again;
  }
  return done;
}
`,
    },
    {
      name: 'Lets a file join again although nothing is left of it',
      js: `
function completeAt(sizes, q) {
  const left = [...sizes], done = sizes.map(() => 0);
  let line = sizes.map((_, i) => i), sent = 0;
  while (line.length) {
    const again = [];
    for (const i of line) {
      const part = Math.min(q, left[i]);
      sent += part;
      left[i] -= part;
      if (part === q) again.push(i);
      else done[i] = sent;
    }
    line = again;
  }
  return done;
}
`,
    },
    {
      name: 'Gives the files behind as many turns as those in front',
      js: `
function completeAt(sizes, q) {
  return sizes.map((size) => {
    const most = Math.ceil(size / q) * q;
    let sent = 0;
    for (const other of sizes) sent += Math.min(other, most);
    return sent;
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that the others go on in between', text: 'Adding up the sizes in the order of the list is right only if every file before the last one fits into one turn. As soon as one of these has to join the line again, others pass it.', wrong: 'Sends one whole file after the other', shows: { sizes: [4, 1], q: 2 } },
    { title: 'Counting a full turn for a short rest', text: 'If only one block is left, only one is sent, and the next file begins right away. Add what was really sent, not `q`.', wrong: 'Counts q blocks for every turn', shows: { sizes: [1, 2], q: 2 } },
    { title: 'Going around once more with nothing left', text: 'If the rest fits exactly into the turn, the file is complete at its end. Test whether something is left, not whether the turn was full.', wrong: 'Lets a file join again although nothing is left of it', shows: { sizes: [2, 3], q: 2 } },
    { title: 'Treating front and back alike', text: 'When a file sends its last block, those behind it in line have not had their turn of this round yet. They have had one turn less.', wrong: 'Gives the files behind as many turns as those in front', shows: { sizes: [1, 1], q: 1 } },
  ],
  questions: [
    { q: 'How should q be chosen in practice?', a: 'A small q is fair, short files are complete soon. But each change costs a little time in reality, and with a tiny q the changes take more than the work. A very large q turns it into one file after the other.' },
    { q: 'What if a change from one file to the next costs time?', a: 'With the queue, add the cost before each turn that goes to another file. With the sums, also count the turns that everybody has had by then, without those in which a file follows itself. Add that number times the cost.' },
    { q: 'What if files join later?', a: 'Then the order in line depends on when they come, and the count by front and behind does not hold any more. Play the turns, and put new files into the queue as soon as their time has come. Agree on who goes first when a new file and a returning one come together.' },
    { q: 'Why does the sort need the order of the line for equal turns?', a: 'Two files with equally many turns drop out in the same round, and there the one in front is first. When it is taken, the other one is still in line with one turn less. Python, Java and `stable_sort` in C++ keep that order by themselves.' },
    { q: 'Can it be done without a Fenwick tree?', a: 'Yes, with anything that counts complete files up to a place and takes in new ones, for example a segment tree. Merge sort can count them too, while it sorts the files by turns.' },
  ],
  related: ['queue-from-two-stacks', 'queue-in-a-ring', 'fewest-rounds-for-all-tasks'],
}
