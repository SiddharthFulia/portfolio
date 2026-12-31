const nodesOf = (n) => Array.from({ length: n }, (_, i) => i)
const many = (k, word) => `${k} ${word}${k === 1 ? '' : 's'}`
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ends = ([a, b]) => [a, b]
const heapBy = (less) => {
  const cells = [], swap = (i, j) => { [cells[i], cells[j]] = [cells[j], cells[i]] }
  return {
    cells,
    put(x) { let i = cells.push(x) - 1; while (i && less(cells[i], cells[(i - 1) >> 1])) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } },
    take() {
      const top = cells[0], last = cells.pop()
      if (!cells.length) return top
      cells[0] = last
      for (let i = 0; ;) {
        let k = 2 * i + 1
        if (k + 1 < cells.length && less(cells[k + 1], cells[k])) k++
        if (k >= cells.length || !less(cells[k], cells[i])) return top
        swap(i, k)
        i = k
      }
    },
  }
}

export default {
  rank: 170,
  title: 'When everybody has heard it',
  known: ["Dijkstra's algorithm"],
  also: ['network delay time', 'broadcast time', 'signal propagation', 'single source shortest path'],
  level: 'medium',
  tags: ['shortest path', 'graph', 'heap', 'greedy'],
  topics: ['dijkstra-bellman', 'heaps', 'graphs'],
  about: 'The school trip is cancelled, and the news goes from phone to phone. In which minute does the last child know it?',

  task: [
    'There are `n` children in a class, numbered from 0 to `n - 1`. An entry `[a, b, minutes]` in the list `messages` says: as soon as child `a` hears some news, it writes to child `b`, and `minutes` later `b` has read it. Child `b` only writes back if there is an entry for that as well.',
    'In minute 0 the child `first` hears that the trip is cancelled. All who know it write to everybody on their list at once. Return the minute in which the last child knows it, or -1 if some child never hears it.',
  ],
  call: {
    name: 'lastMinute',
    takes: {
      n: { type: 'int', label: 'Children', min: 1, max: 3000, most: 7 },
      messages: { type: 'int[][]', label: 'Messages (from, to, minutes)', min: 0, max: 2999, least: 0, upTo: 15000, most: 10 },
      first: { type: 'int', label: 'Who knows it first', min: 0, max: 2999 },
    },
    gives: 'int',
    valid({ n, messages, first }) {
      if (messages.some((m) => m.length !== 3)) return 'Each message needs two children and its minutes, such as [0, 3, 5].'
      const far = [first, ...messages.flatMap(ends)].find((x) => x >= n)
      if (far !== undefined) return `There is no child ${far}. With ${n} children the last one is ${n - 1}.`
      if (messages.some(([a, b]) => a === b)) return 'Nobody writes to themselves.'
      if (messages.some((m) => m[2] < 1 || m[2] > 1000)) return 'Each message takes 1 to 1,000 minutes.'
    },
  },
  examples: [
    { in: { n: 6, messages: [[4, 5, 3], [1, 3, 2], [2, 4, 10], [0, 4, 4], [2, 0, 3], [0, 1, 6], [4, 1, 5], [5, 3, 4]], first: 2 }, out: 11, why: 'Child 4 hears it from 0 in minute 7, before the message from 2 is read in minute 10. The last one is 3, who hears it from 1 in minute 9 + 2 = 11.' },
    { in: { n: 3, messages: [[0, 1, 5], [2, 1, 1]], first: 0 }, out: -1, why: 'Child 2 would write to 1, but nobody writes to 2.' },
    { in: { n: 4, messages: [[3, 0, 2], [3, 1, 2], [3, 2, 8], [0, 1, 9]], first: 3 }, out: 8, why: 'All messages go out at the same time, so the minutes are not added up. Child 1 reads another message in minute 11, but it has known the news since minute 2.' },
  ],
  limits: [
    { is: '1 to 3,000 children' },
    { is: '0 to 15,000 messages', so: 'Going over all of them for every child again would be up to 45 million steps. Each of them has to be looked at only once.' },
    { is: '1 to 1,000 minutes for each message', met: ({ messages }) => messages.some((m) => m[2] === 1000), so: 'The last child knows it after 2,999,000 minutes at the latest, if it ever does.' },
  ],
  hints: [
    'Forget the last child for a moment. When does each single child hear the news for the first time?',
    'Among all children who have a message on the way, take the one who reads it first. Can another message still reach this child sooner?',
    'When you know the minute for each child, how do you get the answer out of these numbers, and how do you notice that somebody was left out?',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'who writes to whom, and the minutes it takes', directed: true }, when: { type: 'row', label: 'minute in which each child knows it' } },
    *steps({ n, messages }) {
      const draw = (say, when, line = {}, tone = {}) => ({ say, graph: { nodes: nodesOf(n), edges: messages, tone, paths: line }, when: { cells: when, tone } })
      yield draw('Child 2 knows it in minute 0 and writes to 0 and 4 at once.', ['', '', 0, '', '', ''], { now: [[2, 0], [2, 4]] }, { now: [2] })
      yield draw('Child 0 has read it in minute 3 and writes on to 1 and 4.', [3, '', 0, '', '', ''], { good: [[2, 0]], now: [[0, 1], [0, 4]] }, { good: [2], now: [0] })
      yield draw('So 4 knows it in minute 3 + 4 = 7. The message from 2 is only read in minute 10, and by then it is old news.', [3, '', 0, '', 7, ''], { good: [[2, 0], [0, 4]], bad: [[2, 4]] }, { good: [2, 0], now: [4] })
      yield draw('Child 1 hears it in minute 9 and child 5 in minute 10.', [3, 9, 0, '', 7, 10], { good: [[2, 0], [0, 4], [0, 1], [4, 5]] }, { good: [2, 0, 4], now: [1, 5] })
      yield draw('The last one is 3 in minute 9 + 2 = 11. From then on everybody knows it, so the answer is 11.', [3, 9, 0, 11, 7, 10], { good: [[2, 0], [0, 4], [0, 1], [4, 5], [1, 3]] }, { good: [2, 0, 4, 1, 5], now: [3] })
    },
  },
  cases: [
    { name: 'One child', in: { n: 1, messages: [], first: 0 } },
    { name: 'Nobody writes', in: { n: 3, messages: [], first: 1 } },
    { name: 'Only the wrong way round', in: { n: 3, messages: [[1, 0, 1], [2, 1, 1]], first: 0 } },
    { name: 'Two who only write to each other', in: { n: 5, messages: [[0, 1, 4], [1, 2, 4], [3, 4, 1], [4, 3, 1]], first: 0 } },
    { name: 'The detour is quicker', in: { n: 4, messages: [[0, 3, 1000], [0, 1, 1], [1, 2, 1], [2, 3, 1]], first: 0 } },
    { name: 'A chain in the worst order', in: { n: 6, messages: [[4, 5, 2], [3, 4, 2], [2, 3, 2], [1, 2, 2], [0, 1, 2]], first: 0 } },
    { name: 'A slow message that nobody needs', in: { n: 4, messages: [[1, 0, 2], [1, 2, 3], [1, 3, 4], [3, 0, 500], [2, 3, 700]], first: 1 } },
    { name: 'Two messages between the same children', in: { n: 3, messages: [[0, 1, 9], [0, 1, 2], [1, 2, 6], [1, 2, 5]], first: 0 } },
  ],
  large: [3000],
  random(r, n = r.int(1, 6)) {
    if (n > 7) {
      const messages = Array.from({ length: n - 1 }, (_, i) => [r.int(Math.max(0, i - 50), i), i + 1, r.int(1, 1000)])
      while (messages.length < 5 * n) { const a = r.int(0, n - 1); messages.push([a, (a + r.int(1, n - 1)) % n, r.int(1, 1000)]) }
      return { n, messages: r.shuffle(messages), first: 0 }
    }
    const messages = [], order = r.shuffle(nodesOf(n)), first = order[0]
    if (r.chance(0.7)) for (let i = 1; i < n; i++) messages.push([order[r.int(0, i - 1)], order[i], r.int(1, 12)])
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && messages.length < 9 && r.chance(0.25) && !messages.some(([x, y]) => x === a && y === b)) messages.push([a, b, r.int(1, 12)])
    return { n, messages: r.shuffle(messages), first }
  },
  worst: (n) => ({ n, messages: Array.from({ length: 5 * n }, (_, i) => (i < n - 1 ? [n - 2 - i, n - 1 - i, 1] : [(i * 13) % n, ((i * 13) % n + 1 + (i % (n - 1))) % n, 1000])), first: 0 }),

  approaches: [
    {
      id: 'messages-again-and-again',
      name: 'Go over all messages until nothing changes',
      time: 'O(n · m)', space: 'O(n)',
      cost: 'Each round looks at all m messages. In the worst case only one more child gets its final number per round, and then n rounds are needed.',
      idea: [
        'Keep the minute for each child, 0 for the first one and ∞ for all others. Go over the messages: the minute of the sender plus the time of the message may be earlier than what the receiver has. Then write down the earlier one.',
        'A better number for one child can lead to better ones for others, so go over all messages again until a round changes nothing. The largest number is the answer. If ∞ is still there, it is -1.',
      ],
      right: 'Follow the news to some child along its quickest chain. After each round at least one more child of this chain has its right number, because the one before it had it already. So after enough rounds all numbers are right, and a round without a change shows that this point is reached.',
      use: 'For small classes, or when you want the shortest code. On long chains that are listed in the wrong order it takes very long.',
      views: { graph: { type: 'graph', label: 'blue: who told whom, as far as known', directed: true }, when: { type: 'row', label: 'minute in which each child knows it' } },
      *steps({ n, messages, first }) {
        const nodes = nodesOf(n), when = Array(n).fill(Infinity), by = Array(n).fill(null)
        when[first] = 0
        const draw = (at, say, vars, tone = {}, line = []) => ({ at, say, vars, graph: { nodes, edges: messages, tone, paths: { pair: by.filter(Boolean), good: line } }, when: { cells: when, tone } })
        yield draw('begin', `Child ${first} knows it in minute 0. For the others nothing is known yet.`, {}, { good: [first] })
        for (let round = 1, changed = true; changed; round++) {
          changed = false
          for (const [a, b, minutes] of messages) {
            const then = when[a] + minutes, old = when[b]
            if (then >= old) continue
            when[b] = then
            by[b] = [a, b]
            changed = true
            yield draw('sooner', `Round ${round}: ${a} knows it in minute ${when[a]}, so ${b} in minute ${when[a]} + ${minutes} = ${then}. ${old === Infinity ? 'That is the first message.' : `That is earlier than ${old}.`}`, { round }, { pair: [a], good: [b] }, [[a, b]])
          }
          yield draw('round', changed ? `Round ${round} has changed something, so go over all messages once more.` : `Round ${round} changes nothing. The numbers are final.`, { round })
        }
        const last = Math.max(...when), out = nodes.filter((x) => when[x] === Infinity)
        yield draw('end', out.length ? `${list(out)} never ${out.length === 1 ? 'hears' : 'hear'} it. The answer is -1.` : `The largest number is ${last}. In this minute the last child knows it.`, {}, out.length ? { bad: out } : { good: nodes.filter((x) => when[x] === last) })
        return out.length ? -1 : last
      },
      code: {
        python: `
def last_minute(n, messages, first):
    when = [float("inf")] * n                    #@ begin
    when[first] = 0                              #@ begin
    changed = True
    while changed:                               #@ round
        changed = False
        for a, b, minutes in messages:
            if when[a] + minutes < when[b]:      #@ sooner
                when[b] = when[a] + minutes      #@ sooner
                changed = True                   #@ sooner
    last = max(when)                             #@ end
    return -1 if last == float("inf") else last  #@ end
`,
        js: `
function lastMinute(n, messages, first) {
  const when = Array(n).fill(Infinity);          //@ begin
  when[first] = 0;                               //@ begin
  for (let changed = true; changed;) {           //@ round
    changed = false;
    for (const [a, b, minutes] of messages) {
      if (when[a] + minutes < when[b]) {         //@ sooner
        when[b] = when[a] + minutes;             //@ sooner
        changed = true;                          //@ sooner
      }
    }
  }
  const last = Math.max(...when);                //@ end
  return last === Infinity ? -1 : last;          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastMinute(int n, int[][] messages, int first) {
    final int NEVER = 1_000_000_000;
    int[] when = new int[n];
    Arrays.fill(when, NEVER);                    //@ begin
    when[first] = 0;                             //@ begin
    boolean changed = true;
    while (changed) {                            //@ round
      changed = false;
      for (int[] message : messages) {
        int a = message[0], b = message[1], minutes = message[2];
        if (when[a] + minutes < when[b]) {       //@ sooner
          when[b] = when[a] + minutes;           //@ sooner
          changed = true;                        //@ sooner
        }
      }
    }
    int last = 0;
    for (int minute : when) last = Math.max(last, minute);   //@ end
    return last == NEVER ? -1 : last;            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int lastMinute(int n, const vector<vector<int>>& messages, int first) {
  const int NEVER = 1000000000;
  vector<int> when(n, NEVER);                    //@ begin
  when[first] = 0;                               //@ begin
  bool changed = true;
  while (changed) {                              //@ round
    changed = false;
    for (const auto& message : messages) {
      int a = message[0], b = message[1], minutes = message[2];
      if (when[a] + minutes < when[b]) {         //@ sooner
        when[b] = when[a] + minutes;             //@ sooner
        changed = true;                          //@ sooner
      }
    }
  }
  int last = *max_element(when.begin(), when.end());   //@ end
  return last == NEVER ? -1 : last;              //@ end
}
`,
      },
    },
    {
      id: 'who-is-next',
      name: 'Ask who hears it next',
      time: 'O(n² + m)', space: 'O(n + m)',
      cost: 'For each child that hears the news, all n children are looked through to find the next one. Each message is only looked at once, when its sender hears it.',
      idea: [
        'Let the time run, but jump from one event to the next. Of all children who do not know it yet, the one with the earliest message hears it next. This minute is final.',
        'Now this child writes to everybody on its list. For each of them, check whether this message arrives earlier than those before. Then ask again who is next. The minute of the child that hears it last is the answer.',
      ],
      right: 'Every message that is still to come starts with a child that hears the news later, so it cannot arrive earlier than the earliest one that is on the way. That is why the number of the next child can never get smaller again. Each child is asked once, and its messages go out with the right minute.',
      use: 'When nearly every child writes to every other one. Then there are about n² messages anyway, and a heap would only cost extra time.',
      views: { graph: { type: 'graph', label: 'green: knows it, blue: a message is on the way', directed: true }, when: { type: 'row', label: 'earliest minute for each child so far' } },
      *steps({ n, messages, first }) {
        const nodes = nodesOf(n), out = nodes.map(() => []), when = Array(n).fill(Infinity), by = Array(n).fill(null), knows = []
        for (const [a, b, minutes] of messages) out[a].push([b, minutes])
        when[first] = 0
        const wait = () => nodes.filter((x) => !knows.includes(x) && when[x] < Infinity)
        const draw = (at, say, now, tone = {}) => ({ at, say, vars: { left: n - knows.length }, graph: { nodes, edges: messages, tone: { good: knows, pair: wait(), now: now === undefined ? [] : [now], ...tone }, paths: { good: knows.map((x) => by[x]).filter(Boolean), pair: wait().map((x) => by[x]).filter(Boolean) } }, when: { cells: when, tone: { good: knows, pair: wait(), now: now === undefined ? [] : [now], ...tone } } })
        yield draw('begin', `Child ${first} gets the minute 0. No other message is on the way yet.`)
        let last = 0
        while (knows.length < n) {
          const next = wait().reduce((a, b) => (a === null || when[b] < when[a] ? b : a), null)
          if (next === null) { const rest = nodes.filter((x) => !knows.includes(x)); yield draw(['next', 'never'], `No message is on the way any more, but ${list(rest)} ${rest.length === 1 ? 'does' : 'do'} not know it. The answer is -1.`, undefined, { bad: rest }); return -1 }
          knows.push(next)
          last = when[next]
          const told = []
          for (const [b, minutes] of out[next]) if (last + minutes < when[b]) { told.push(`${b} in minute ${last + minutes}${when[b] < Infinity ? ` instead of ${when[b]}` : ''}`); when[b] = last + minutes; by[b] = [next, b] }
          yield draw(told.length ? ['next', 'write'] : 'next', `Next is ${next} in minute ${last}. ${told.length ? `Its messages reach ${list(told)}.` : out[next].length ? 'Its messages bring nobody the news earlier.' : 'It writes to nobody.'}`, next)
        }
        yield draw('end', `All ${many(n, 'child').replace('childs', 'children')} know it. The last one heard it in minute ${last}.`)
        return last
      },
      code: {
        python: `
def last_minute(n, messages, first):
    out = [[] for _ in range(n)]
    for a, b, minutes in messages:
        out[a].append((b, minutes))

    never = float("inf")
    when = [never] * n                           #@ begin
    when[first] = 0                              #@ begin
    waiting = set(range(n))
    last = 0
    while waiting:
        child = min(waiting, key=lambda c: when[c])   #@ next
        if when[child] == never:                 #@ never
            return -1                            #@ never
        waiting.remove(child)                    #@ next
        last = when[child]                       #@ next
        for other, minutes in out[child]:        #@ write
            when[other] = min(when[other], last + minutes)   #@ write
    return last                                  #@ end
`,
        js: `
function lastMinute(n, messages, first) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of messages) out[a].push([b, minutes]);

  const when = Array(n).fill(Infinity);          //@ begin
  when[first] = 0;                               //@ begin
  const knows = Array(n).fill(false);
  let last = 0;
  for (let count = 0; count < n; count++) {
    let child = -1;
    for (let i = 0; i < n; i++) {                //@ next
      if (!knows[i] && (child < 0 || when[i] < when[child])) child = i;   //@ next
    }
    if (when[child] === Infinity) return -1;     //@ never
    knows[child] = true;                         //@ next
    last = when[child];                          //@ next
    for (const [other, minutes] of out[child]) { //@ write
      when[other] = Math.min(when[other], last + minutes);   //@ write
    }
  }
  return last;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastMinute(int n, int[][] messages, int first) {
    List<List<int[]>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] message : messages) out.get(message[0]).add(message);

    final int NEVER = Integer.MAX_VALUE;
    int[] when = new int[n];
    Arrays.fill(when, NEVER);                    //@ begin
    when[first] = 0;                             //@ begin
    boolean[] knows = new boolean[n];
    int last = 0;
    for (int count = 0; count < n; count++) {
      int child = -1;
      for (int i = 0; i < n; i++) {              //@ next
        if (!knows[i] && (child < 0 || when[i] < when[child])) child = i;   //@ next
      }
      if (when[child] == NEVER) return -1;       //@ never
      knows[child] = true;                       //@ next
      last = when[child];                        //@ next
      for (int[] message : out.get(child)) {     //@ write
        int other = message[1];
        when[other] = Math.min(when[other], last + message[2]);   //@ write
      }
    }
    return last;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <utility>
#include <vector>
using namespace std;

int lastMinute(int n, const vector<vector<int>>& messages, int first) {
  vector<vector<pair<int, int>>> out(n);
  for (const auto& m : messages) out[m[0]].push_back({m[1], m[2]});

  vector<int> when(n, INT_MAX);                  //@ begin
  when[first] = 0;                               //@ begin
  vector<bool> knows(n, false);
  int last = 0;
  for (int count = 0; count < n; count++) {
    int child = -1;
    for (int i = 0; i < n; i++) {                //@ next
      if (!knows[i] && (child < 0 || when[i] < when[child])) child = i;   //@ next
    }
    if (when[child] == INT_MAX) return -1;       //@ never
    knows[child] = true;                         //@ next
    last = when[child];                          //@ next
    for (auto [other, minutes] : out[child]) {   //@ write
      when[other] = min(when[other], last + minutes);   //@ write
    }
  }
  return last;                                   //@ end
}
`,
      },
    },
    {
      id: 'messages-in-a-heap',
      name: 'Keep the messages in a heap',
      time: 'O((n + m) · log n)', space: 'O(n + m)',
      cost: 'Each message goes into the heap once at most and comes out once. Both cost a logarithm, and nobody has to look through all children any more.',
      idea: [
        'Put every message that is on the way into a heap, with the minute in which it is read. The earliest one is always at the top, so the question who is next answers itself.',
        'If the child knows the news already, throw the message away. Otherwise it hears it now, and its own messages go into the heap. Count the children. When the last one has heard it, the minute of this message is the answer. If the heap runs empty before that, it is -1.',
      ],
      right: 'The messages come out in the order in which they are read, because every new one is read later than the one that caused it. So the first message that comes out for a child is its earliest one. The child who makes the class complete is the last one to hear it.',
      use: 'The usual choice for maps, networks and everything else with far fewer links than pairs. The same loop finds shortest ways, only the end is a different one here.',
      views: { graph: { type: 'graph', label: 'green: knows it, blue: a new message', directed: true }, when: { type: 'row', label: 'minute in which each child heard it' }, waiting: { type: 'heap', label: 'heap: minute, and the child who reads it' } },
      *steps({ n, messages, first }) {
        const nodes = nodesOf(n), out = nodes.map(() => []), when = Array(n).fill(''), knows = [], good = [], heap = heapBy((x, y) => x[0] < y[0])
        for (const [a, b, minutes] of messages) out[a].push([b, minutes])
        const draw = (at, say, now, look = 'now', fresh = []) => {
          const tone = { good: knows, pair: fresh.map((x) => x[1]), [look]: now === undefined ? [] : [now] }
          return { at, say, vars: { left: n - knows.length }, graph: { nodes, edges: messages, tone, paths: { good, pair: fresh.map((x) => [x[2], x[1]]) } }, when: { cells: when, tone: { good: knows, [look]: now === undefined ? [] : [now] } }, waiting: { cells: heap.cells.map(([m, c]) => `${m}: ${c}`), tone: { pair: nodesOf(heap.cells.length).filter((i) => fresh.includes(heap.cells[i])) } } }
        }
        heap.put([0, first, null])
        yield draw('begin', `Child ${first} hears it in minute 0. Put that into the heap.`)
        while (heap.cells.length) {
          const [minute, child, from] = heap.take()
          if (knows.includes(child)) { yield draw(['take', 'skip'], `Minute ${minute}: ${child} reads a message, but has known it since minute ${when[child]}. Nothing happens.`, child, 'bad'); continue }
          knows.push(child)
          when[child] = minute
          if (from !== null) good.push([from, child])
          const told = `Minute ${minute}: ${child} hears it${from === null ? '' : ` from ${from}`}.`
          if (knows.length === n) { yield draw(['take', 'know', 'all'], `${told} ${n === 1 ? 'There is nobody else' : 'That was the last child'}, so the answer is ${minute}.`, child); return minute }
          const fresh = out[child].filter(([b]) => !knows.includes(b)).map(([b, m]) => [minute + m, b, child])
          fresh.forEach((x) => heap.put(x))
          yield draw(fresh.length ? ['take', 'know', 'write', 'send'] : ['take', 'know', 'write'], `${told} ${fresh.length ? `On the way now: ${fresh.map(([m, b]) => `to ${b}, read in minute ${m}`).join(', ')}.` : out[child].length ? 'All it writes to know it already.' : 'It writes to nobody.'}`, child, 'now', fresh)
        }
        const rest = nodes.filter((x) => !knows.includes(x))
        yield draw('end', `No message is on the way any more. ${list(rest)} never ${rest.length === 1 ? 'hears' : 'hear'} it, so the answer is -1.`)
        return -1
      },
      code: {
        python: `
import heapq

def last_minute(n, messages, first):
    out = [[] for _ in range(n)]
    for a, b, minutes in messages:
        out[a].append((b, minutes))

    knows = [False] * n
    left = n
    waiting = [(0, first)]                       #@ begin
    while waiting:
        minute, child = heapq.heappop(waiting)   #@ take
        if knows[child]:                         #@ skip
            continue                             #@ skip
        knows[child] = True                      #@ know
        left -= 1                                #@ know
        if left == 0:                            #@ all
            return minute                        #@ all
        for other, minutes in out[child]:        #@ write
            if not knows[other]:                 #@ write
                heapq.heappush(waiting, (minute + minutes, other))   #@ send
    return -1                                    #@ end
`,
        js: `
function lastMinute(n, messages, first) {
  const out = Array.from({ length: n }, () => []);
  for (const [a, b, minutes] of messages) out[a].push([b, minutes]);

  const knows = Array(n).fill(false);
  let left = n;
  const waiting = [[0, first]];                  //@ begin
  while (waiting.length > 0) {
    const [minute, child] = takeSmallest(waiting);   //@ take
    if (knows[child]) continue;                  //@ skip
    knows[child] = true;                         //@ know
    left--;                                      //@ know
    if (left === 0) return minute;               //@ all
    for (const [other, minutes] of out[child]) { //@ write
      if (!knows[other]) add(waiting, [minute + minutes, other]);   //@ write send
    }
  }
  return -1;                                     //@ end
}

// A small heap, because JavaScript brings none along.
function add(heap, item) {
  let i = heap.push(item) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent][0] <= heap[i][0]) break;
    [heap[parent], heap[i]] = [heap[i], heap[parent]];
    i = parent;
  }
}

function takeSmallest(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  for (let i = 0; ;) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[i][0] <= heap[child][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int lastMinute(int n, int[][] messages, int first) {
    List<List<int[]>> out = new ArrayList<>();
    for (int i = 0; i < n; i++) out.add(new ArrayList<>());
    for (int[] message : messages) out.get(message[0]).add(message);

    boolean[] knows = new boolean[n];
    int left = n;
    PriorityQueue<int[]> waiting = new PriorityQueue<>((x, y) -> x[0] - y[0]);
    waiting.add(new int[] {0, first});           //@ begin
    while (!waiting.isEmpty()) {
      int[] next = waiting.poll();               //@ take
      int minute = next[0], child = next[1];     //@ take
      if (knows[child]) continue;                //@ skip
      knows[child] = true;                       //@ know
      left--;                                    //@ know
      if (left == 0) return minute;              //@ all
      for (int[] message : out.get(child)) {     //@ write
        if (knows[message[1]]) continue;         //@ write
        waiting.add(new int[] {minute + message[2], message[1]});   //@ send
      }
    }
    return -1;                                   //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

int lastMinute(int n, const vector<vector<int>>& messages, int first) {
  using Entry = pair<int, int>;
  vector<vector<Entry>> out(n);
  for (const auto& m : messages) out[m[0]].push_back({m[1], m[2]});

  vector<bool> knows(n, false);
  int left = n;
  priority_queue<Entry, vector<Entry>, greater<Entry>> waiting;
  waiting.push({0, first});                      //@ begin
  while (!waiting.empty()) {
    auto [minute, child] = waiting.top();        //@ take
    waiting.pop();                               //@ take
    if (knows[child]) continue;                  //@ skip
    knows[child] = true;                         //@ know
    left--;                                      //@ know
    if (left == 0) return minute;                //@ all
    for (auto [other, minutes] : out[child]) {   //@ write
      if (!knows[other]) waiting.push({minute + minutes, other});   //@ write send
    }
  }
  return -1;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the chain with the fewest messages',
      js: `
function lastMinute(n, messages, first) {
  const when = Array(n).fill(-1), queue = [first];
  when[first] = 0;
  for (const a of queue) for (const [x, b, minutes] of messages) {
    if (x === a && when[b] < 0) { when[b] = when[a] + minutes; queue.push(b); }
  }
  return when.includes(-1) ? -1 : Math.max(...when);
}
`,
    },
    {
      name: 'Forgets the children who never hear it',
      js: `
function lastMinute(n, messages, first) {
  const when = Array(n).fill(Infinity);
  when[first] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, m] of messages) if (when[a] + m < when[b]) { when[b] = when[a] + m; changed = true; }
  }
  return Math.max(...when.filter((x) => x < Infinity));
}
`,
    },
    {
      name: 'Waits until the last message is read',
      js: `
function lastMinute(n, messages, first) {
  const when = Array(n).fill(Infinity);
  when[first] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [a, b, m] of messages) if (when[a] + m < when[b]) { when[b] = when[a] + m; changed = true; }
  }
  return when.includes(Infinity) ? -1 : Math.max(0, ...messages.map(([a, , m]) => when[a] + m));
}
`,
    },
    {
      name: 'Lets the children write in both directions',
      js: `
function lastMinute(n, messages, first) {
  const when = Array(n).fill(Infinity);
  when[first] = 0;
  for (let changed = true; changed;) {
    changed = false;
    for (const [p, q, m] of messages) for (const [a, b] of [[p, q], [q, p]]) {
      if (when[a] + m < when[b]) { when[b] = when[a] + m; changed = true; }
    }
  }
  return when.includes(Infinity) ? -1 : Math.max(...when);
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting messages instead of minutes', text: 'A breadth-first search finds the chain with the fewest messages. Two quick messages can be there before a single slow one, so the minutes have to decide.', wrong: 'Takes the chain with the fewest messages', shows: { n: 3, messages: [[0, 2, 9], [0, 1, 1], [1, 2, 1]], first: 0 } },
    { title: 'Overlooking children without the news', text: 'The largest number among those who heard it says nothing about the others. Count how many children you have reached, and return -1 if some are missing.', wrong: 'Forgets the children who never hear it', shows: { n: 3, messages: [[0, 1, 5]], first: 0 } },
    { title: 'Waiting for the last message', text: 'A child may get the news several times, and only the first time counts. A slow message to somebody who knows it already must not make the answer larger.', wrong: 'Waits until the last message is read', shows: { n: 3, messages: [[0, 1, 1], [0, 2, 1], [1, 2, 50]], first: 0 } },
    { title: 'Reading an entry in both directions', text: 'An entry only says that `a` writes to `b`. If `b` hears it first, that is of no use to `a`.', wrong: 'Lets the children write in both directions', shows: { n: 2, messages: [[1, 0, 3]], first: 0 } },
  ],
  questions: [
    { q: 'Why is the answer the largest of the shortest times?', a: 'Each child hears the news at its own earliest minute, whatever the others do. Everybody knows it as soon as the slowest of these minutes is over. Adding them up would only be right if one message waited for the other.' },
    { q: 'When can I stop?', a: 'As soon as the last child has come out of the heap for the first time. What is still in there are messages to children who know the news already.' },
    { q: 'Who should be told first so that all know it soonest?', a: 'Work out this answer for each child as the first one and take the smallest. For small classes the table of all shortest times between two children is quicker to fill, and the child you look for is its centre.' },
    { q: 'What if a message takes 0 minutes?', a: 'Nothing changes. Then several children hear it in the same minute, and the heap brings them out one after the other. Only negative times would be a problem, and those do not exist.' },
    { q: 'What is that good for outside school?', a: 'It tells how long a signal needs to get to all computers of a network, how fast a warning spreads, or when the last house in a town has water pressure again.' },
  ],
  related: ['shortest-path-in-a-weighted-graph', 'towns-within-a-distance', 'widest-spread-and-best-centre'],
}
