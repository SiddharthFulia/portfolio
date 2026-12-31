const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const next = (lamps) => lamps.map((_, i) => (lamps[i - 1] ?? 0) ^ (lamps[i + 1] ?? 0))
const lit = (lamps) => lamps.map((x) => (x ? '●' : '·'))
const onAt = (lamps) => lamps.flatMap((x, i) => (x ? [i] : []))
const said = (lamps) => { const on = onAt(lamps); return on.length ? `${on.length === 1 ? 'lamp' : 'lamps'} ${words(on)} ${on.length === 1 ? 'is' : 'are'} on` : 'all lamps are off' }
const seconds = (n) => (n === 1 ? '1 second' : `${n} seconds`)
// All different states from the start on, and the place to which the last one leads back
function roundOf(lamps) {
  const when = new Map(), states = []
  let state = lamps
  while (!when.has(state.join())) { when.set(state.join(), states.length); states.push(state); state = next(state) }
  return { states, first: when.get(state.join()) }
}

export default {
  rank: 417,
  title: 'State after a billion steps',
  known: ['cycle detection', "Brent's algorithm", 'Rule 90'],
  also: ['prison cells after n days', 'cellular automaton', 'simulate with cycle skipping'],
  level: 'medium',
  tags: ['cycle finding', 'simulation', 'hash map', 'bitmask'],
  topics: ['hash-tables', 'arrays'],
  about: 'A short row of lamps follows a fixed rule, second by second. Find its state after more steps than anybody wants to wait for.',

  task: [
    'A row of lamps switches once a second, all lamps at the same moment. A lamp is on in the next second if exactly one of its neighbours is on now, and off if both or none of them are. Beyond the two ends there is nothing, which counts as off.',
    'You get `lamps`, with 1 for on and 0 for off, and a number of `seconds`. Return the row as it looks after this time. After 0 seconds it is unchanged.',
  ],
  call: {
    name: 'lampsAfter',
    takes: {
      lamps: { type: 'int[]', label: 'Lamps, 1 is on', min: 0, max: 1, least: 1, upTo: 12, most: 5 },
      seconds: { type: 'long', label: 'Seconds', min: 0, max: 1000000000000000, most: 60 },
    },
    gives: 'int[]',
  },
  examples: [
    { in: { lamps: [1, 0, 0, 0, 0], seconds: 20 }, out: [0, 0, 1, 0, 1], why: 'After one second only lamp 1 is on, after two seconds lamps 0 and 2. From second 1 on the row looks the same every 4 seconds, so second 20 looks like second 4.' },
    { in: { lamps: [0, 1, 1, 0], seconds: 10 }, out: [1, 1, 1, 1], why: 'All four on, then only the two at the ends, then the start again: a round of 3 seconds. After 9 of them it stands at the start, and one more second follows.' },
    { in: { lamps: [1, 1, 1], seconds: 50 }, out: [0, 0, 0], why: 'After one second the middle lamp is off, because both neighbours were on. Another second, and all are off. That never changes again.' },
  ],
  limits: [
    { is: '1 to 12 lamps', so: 'A row of 12 lamps can look only 2¹² = 4,096 different ways. That is very few.' },
    { is: '0 to 1,000,000,000,000,000 seconds', so: 'At a billion steps a second, going through all of them would take more than eleven days. The number needs 64 bits.' },
  ],
  hints: [
    'Take a row of three lamps and write down the rows second by second. Do you ever get a new one after the eighth?',
    'The next row depends only on the row now. So what happens after a row has come up for the second time?',
    'The row then goes round in a circle. You need to know when the circle begins and how long it is. What remains after all whole rounds is short.',
  ],
  asks: {
    views: { now: { type: 'row', label: 'now' }, then: { type: 'row', label: 'one second later' } },
    *steps({ lamps }) {
      const a = lamps, b = next(a), c = next(b)
      const draw = (say, x, y, now = {}, then = {}) => ({ say, vars: {}, now: { cells: lit(x), tone: now }, then: { cells: y ? lit(y) : lit(x).map(() => ''), tone: then } })
      yield draw('Five lamps, and only lamp 0 is on.', a, null, { now: [0] })
      yield draw('Lamp 1 has exactly one neighbour that is on. So it goes on in the next second.', a, b, { pair: [0] }, { good: [1] })
      yield draw('Lamp 0 itself goes off. Whether a lamp is on now does not count for it, only its neighbours do, and lamp 1 is off.', a, b, { bad: [0] }, { bad: [0] })
      yield draw('One second later lamp 1 has two neighbours, 0 and 2, that go on. All lamps switch at the same moment.', b, c, { pair: [1] }, { good: [0, 2] })
      yield draw('If both neighbours are on, the lamp between them is off one second later. Here that is lamp 1, so it stays off.', c, next(c), { pair: [0, 2] }, { bad: [1] })
      yield draw('Asked for is the row after 20 seconds, as a list of 0 and 1: 0, 0, 1, 0, 1.', [0, 0, 1, 0, 1], null, { good: range(0, 5) })
    },
  },
  cases: [
    { name: 'No second has passed', in: { lamps: [1, 0, 1, 1], seconds: 0 } },
    { name: 'One lamp goes off', in: { lamps: [1], seconds: 1 } },
    { name: 'Two lamps in turn', in: { lamps: [1, 0], seconds: 7 } },
    { name: 'A row that never changes', in: { lamps: [1, 1, 0, 1, 1], seconds: 33 } },
    { name: 'Just before the circle begins', in: { lamps: [1, 0, 0, 0, 0, 0, 0], seconds: 6 } },
    { name: 'Four seconds, one round after the start', in: { lamps: [1, 1, 0, 0, 0], seconds: 4 } },
    { name: 'Eleven lamps, a way in of three', in: { lamps: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], seconds: 1000 } },
    { name: 'Twelve lamps, the longest round', in: { lamps: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], seconds: 5000 } },
  ],
  large: [1000, 1000000000000000],
  random(r, size) { return { lamps: r.ints(size ? r.int(9, 12) : r.int(1, 5), 0, 1), seconds: size ?? r.int(0, 60) } },
  worst: (n) => ({ lamps: range(0, 12).map((i) => (i ? 0 : 1)), seconds: n }),

  approaches: [
    {
      id: 'second-by-second',
      name: 'Go through every second',
      time: 'O(n · k)', space: 'O(n)', growth: false,
      cost: 'k is the number of seconds and n the number of lamps. A million seconds are no trouble, a thousand million million are out of reach.',
      idea: ['Do what the rule says, as often as it is asked for. Build the next row from the row now, look at both neighbours of every lamp, and put the new row in the place of the old one.'],
      right: 'It follows the rule word by word. The next row is a list of its own, so while it is built, all lamps still see the old state of their neighbours, as if they switched at the same moment.',
      use: 'As long as the number of steps is small. It is also the part that every faster way needs: one correct step.',
      views: { before: { type: 'row', label: 'the row before' }, now: { type: 'row', label: 'the row now' } },
      *steps({ lamps, seconds: k }) {
        let state = lamps, again = null
        const first = new Map([[lamps.join(), 0]])
        yield { at: 'begin', say: `Looked for: the row after ${seconds(k)}. Now ${said(state)}.`, vars: { second: 0 }, before: { cells: lamps.map(() => '') }, now: { cells: lit(state), tone: { now: onAt(state) } } }
        for (let t = 1; t <= k; t++) {
          const old = state
          state = next(old)
          const off = onAt(old).length && !onAt(state).length, known = first.get(state.join())
          if (known === undefined) first.set(state.join(), t)
          else again ??= t
          yield { at: ['step', 'rule'], say: known !== undefined ? `Second ${t}: ${said(state)}. That is the row of second ${known} again.` : `Second ${t}: ${onAt(state).length ? `${onAt(state).length === 1 ? 'lamp' : 'lamps'} ${words(onAt(state))} had exactly one lit neighbour and ${onAt(state).length === 1 ? 'is' : 'are'} on.` : off ? 'no lamp had exactly one lit neighbour. All go off.' : 'all lamps stay off.'}`, vars: { second: t }, before: { cells: lit(old), tone: { pair: onAt(old) } }, now: { cells: lit(state), tone: { good: onAt(state) } } }
        }
        yield { at: 'end', say: `${seconds(k)} ${k === 1 ? 'has' : 'have'} passed: ${said(state)}.${again && k > again ? ` Since second ${again} no new row has come.` : ''}`, vars: { second: k }, before: { cells: lamps.map(() => '') }, now: { cells: lit(state), tone: { good: range(0, state.length) } } }
        return state
      },
      code: {
        python: `
def lamps_after(lamps, seconds):
    state = lamps                                #@ begin
    for _ in range(seconds):
        state = step(state)                      #@ step
    return state                                 #@ end

def step(lamps):
    row = [0] + lamps + [0]
    return [row[i - 1] ^ row[i + 1] for i in range(1, len(row) - 1)]   #@ rule
`,
        js: `
function lampsAfter(lamps, seconds) {
  let state = lamps;                             //@ begin
  for (let t = 0; t < seconds; t++) {
    state = step(state);                         //@ step
  }
  return state;                                  //@ end
}

function step(lamps) {
  return lamps.map((_, i) => (lamps[i - 1] ?? 0) ^ (lamps[i + 1] ?? 0));   //@ rule
}
`,
        java: `
class Solution {
  static int[] lampsAfter(int[] lamps, long seconds) {
    int[] state = lamps;                         //@ begin
    for (long t = 0; t < seconds; t++) {
      state = step(state);                       //@ step
    }
    return state;                                //@ end
  }

  static int[] step(int[] lamps) {
    int n = lamps.length;
    int[] row = new int[n];
    for (int i = 0; i < n; i++) {
      int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
      row[i] = left ^ right;                     //@ rule
    }
    return row;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> step(const vector<int>& lamps) {
  int n = lamps.size();
  vector<int> row(n);
  for (int i = 0; i < n; i++) {
    int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
    row[i] = left ^ right;                       //@ rule
  }
  return row;
}

vector<int> lampsAfter(const vector<int>& lamps, long long seconds) {
  vector<int> state = lamps;                     //@ begin
  for (long long t = 0; t < seconds; t++) {
    state = step(state);                         //@ step
  }
  return state;                                  //@ end
}
`,
      },
    },
    {
      id: 'write-down-every-row',
      name: 'Write down every row until one comes back',
      time: 'O(n · T)', space: 'O(n · T)', growth: false,
      cost: 'T is the number of steps until a row comes up for the second time. With 12 lamps that is never more than 4,096, however many seconds are asked for.',
      idea: [
        'The next row depends on nothing but the row now. So if a row comes up a second time, everything after it comes a second time too, and a third time: the lamps go round in a circle.',
        'Write down each row with its second. As soon as a row is in the list already, you know where the circle begins and how long a **round** is. Take away the seconds before the circle, divide by the length of a round, and the remainder says which written row is the answer.',
      ],
      right: 'There are only 2ⁿ different rows, so after at most 2ⁿ steps one must come back. From then on second `t` and second `t + round` look the same, and whole rounds can be left out. The seconds before the circle belong to no round, which is why they are taken away first.',
      use: 'Whenever a fixed rule runs on a few possible states: games, puzzles, simple random numbers, the digits of a fraction. The list of all states also tells you what happens in between.',
      views: { table: { type: 'grid', label: 'the row at each second' }, way: { type: 'list', label: 'which second leads to which' } },
      *steps({ lamps, seconds: k }) {
        const { states, first } = roundOf(lamps), T = states.length, round = T - first
        const draw = (t, tone = {}, back = false, nodes = {}) => ({ table: { rows: states.slice(0, t + 1).map(lit), top: range(0, lamps.length), left: range(0, t + 1).map(String), tone: Object.fromEntries(Object.entries(tone).map(([name, rows]) => [name, rows.flatMap((r) => lamps.map((_, c) => [r, c]))])) }, way: { cells: range(0, t + 1), next: range(0, t + 1).map((i) => (i < t ? i + 1 : back ? first : null)), tone: nodes } })
        yield { at: 'note', say: 'Looked for: a row that comes up a second time. From there on everything repeats. Write down the start as second 0.', vars: { second: 0 }, ...draw(0, { now: [0] }, false, { now: [0] }) }
        for (let t = 1; t < T; t++) {
          if (t > k) { yield { at: 'early', say: `${seconds(k)} ${k === 1 ? 'is' : 'are'} over before any row came back. The last row written down is the answer.`, vars: { second: k }, ...draw(t - 1, { good: [t - 1] }, false, { good: [t - 1] }) }; return states[k] }
          yield { at: ['step', 'note'], say: `Second ${t}: ${said(states[t])}. This row is new, so write it down.`, vars: { second: t }, ...draw(t, { now: [t] }, false, { now: [t] }) }
        }
        if (T > k) { yield { at: 'early', say: `${seconds(k)} ${k === 1 ? 'is' : 'are'} over before any row came back. The last row written down is the answer.`, vars: { second: k }, ...draw(T - 1, { good: [T - 1] }, false, { good: [T - 1] }) }; return states[k] }
        const rest = (k - first) % round, at = first + rest
        yield { at: 'back', say: `Second ${T} looks like second ${first}. ${round === 1 ? 'So this row never changes again.' : `So seconds ${first} to ${T - 1} are a circle, and a round takes ${seconds(round)}.`}`, vars: { first, round }, ...draw(T - 1, { pair: [first], kept: range(first + 1, T) }, true, { pair: [first], kept: range(first + 1, T) }) }
        yield { at: 'jump', say: `${first ? `${k} − ${first} = ${k - first} seconds lie inside the circle` : `All ${k} seconds lie inside the circle`}. Divided by ${round} that leaves ${rest}, so go ${rest === 1 ? '1 step' : `${rest} steps`} on from second ${first}. The answer is the row of second ${at}.`, vars: { first, round, rest }, ...draw(T - 1, { good: [at] }, true, { good: [at] }) }
        return states[at]
      },
      code: {
        python: `
def lamps_after(lamps, seconds):
    when, states = {}, []
    state = lamps
    while tuple(state) not in when:
        when[tuple(state)] = len(states)         #@ note
        states.append(state)                     #@ note
        if len(states) > seconds:
            return state                         #@ early
        state = step(state)                      #@ step
    first = when[tuple(state)]                   #@ back
    length = len(states) - first                 #@ back
    return states[first + (seconds - first) % length]   #@ jump

def step(lamps):
    row = [0] + lamps + [0]
    return [row[i - 1] ^ row[i + 1] for i in range(1, len(row) - 1)]
`,
        js: `
function lampsAfter(lamps, seconds) {
  const when = new Map(), states = [];
  let state = lamps;
  while (!when.has(state.join())) {
    when.set(state.join(), states.length);       //@ note
    states.push(state);                          //@ note
    if (states.length > seconds) return state;   //@ early
    state = step(state);                         //@ step
  }
  const first = when.get(state.join());          //@ back
  const round = states.length - first;           //@ back
  return states[first + (seconds - first) % round];   //@ jump
}

function step(lamps) {
  return lamps.map((_, i) => (lamps[i - 1] ?? 0) ^ (lamps[i + 1] ?? 0));
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lampsAfter(int[] lamps, long seconds) {
    Map<String, Integer> when = new HashMap<>();
    List<int[]> states = new ArrayList<>();
    int[] state = lamps;
    while (!when.containsKey(Arrays.toString(state))) {
      when.put(Arrays.toString(state), states.size());   //@ note
      states.add(state);                         //@ note
      if (states.size() > seconds) return state;   //@ early
      state = step(state);                       //@ step
    }
    int first = when.get(Arrays.toString(state));   //@ back
    int round = states.size() - first;           //@ back
    return states.get(first + (int) ((seconds - first) % round));   //@ jump
  }

  static int[] step(int[] lamps) {
    int n = lamps.length;
    int[] row = new int[n];
    for (int i = 0; i < n; i++) {
      int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
      row[i] = left ^ right;
    }
    return row;
  }
}
`,
        cpp: `
#include <map>
#include <vector>
using namespace std;

vector<int> step(const vector<int>& lamps) {
  int n = lamps.size();
  vector<int> row(n);
  for (int i = 0; i < n; i++) {
    int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
    row[i] = left ^ right;
  }
  return row;
}

vector<int> lampsAfter(const vector<int>& lamps, long long seconds) {
  map<vector<int>, int> when;
  vector<vector<int>> states;
  vector<int> state = lamps;
  while (!when.count(state)) {
    when[state] = states.size();                 //@ note
    states.push_back(state);                     //@ note
    if ((long long)states.size() > seconds) return state;   //@ early
    state = step(state);                         //@ step
  }
  int first = when[state];                       //@ back
  int round = states.size() - first;             //@ back
  return states[first + (seconds - first) % round];   //@ jump
}
`,
      },
    },
    {
      id: 'one-mark-on-the-way',
      name: 'Keep a single mark on the way',
      time: 'O(n · T)', space: 'O(n)', growth: false,
      cost: 'A few times as many steps as there are different rows on the way, and only two rows are ever kept.',
      idea: [
        'You need not remember every row to notice a circle. Remember one, the **mark**, and go on. If the lamps look like the mark again, you have gone round exactly once.',
        'But the mark may lie before the circle, where the lamps never come back to. So do not wait for ever: after 1 step move the mark to where you are, then after 2 more, after 4, after 8. Once a round is found, throw out all whole rounds from the seconds that are left and walk the short rest.',
      ],
      right: 'The waiting time doubles, so at some point the mark lies in the circle and the wait is at least as long as a round. Then the lamps meet the mark again before it moves. The steps since the mark are a round, or the row would not look the same, and leaving out whole rounds changes nothing.',
      use: 'When a state is large, or when there are so many that a list of them does not fit into memory. This is how long random number sequences are checked.',
      views: { rows: { type: 'grid', label: 'the two rows that are kept' }, way: { type: 'list', label: 'where they stand on the way' } },
      *steps({ lamps, seconds: k }) {
        const { states, first } = roundOf(lamps), T = states.length, node = (t) => (t < T ? t : first + ((t - first) % (T - first)))
        let state = lamps, mark = lamps, left = k, since = 0, wait = 1, t = 0, markAt = 0
        const draw = (tone = {}) => ({ rows: { rows: [lit(mark), lit(state)], top: range(0, lamps.length), left: ['mark', 'now'], tone: Object.fromEntries(Object.entries(tone).map(([name, rows]) => [name, rows.flatMap((r) => lamps.map((_, c) => [r, c]))])) }, way: { cells: range(0, T), next: range(0, T).map((i) => (i < T - 1 ? i + 1 : first)), at: { mark: node(markAt), now: node(t) }, tone: Object.fromEntries(Object.entries(tone).map(([name, rows]) => [name, [...new Set(rows.map((r) => node(r ? t : markAt)))]])) } })
        yield { at: 'begin', say: 'Looked for: how long a round is, with only one row remembered. Set the mark on the start and wait 1 step.', vars: { left, since, wait }, ...draw() }
        let skipped = false
        while (left > 0) {
          state = next(state)
          left--; since++; t++
          const same = state.join() === mark.join()
          if (same) {
            const rest = left % since
            yield { at: ['walk', 'same'], say: `${said(state).replace(/^./, (c) => c.toUpperCase())}, as at the mark. So a round takes ${seconds(since)}. ${left === rest ? `${left === 0 ? 'No time is' : `${seconds(left)} ${left === 1 ? 'is' : 'are'}`} left, less than a round.` : `Of the ${left} left, ${left - rest} are whole rounds. Drop them, ${rest} ${rest === 1 ? 'remains' : 'remain'}.`}`, vars: { left: rest, since, wait }, ...draw({ good: [0, 1] }) }
            left = rest
            skipped = true
          } else if (since === wait) {
            yield { at: ['walk', 'move'], say: `${said(state).replace(/^./, (c) => c.toUpperCase())}, not as at the mark. ${wait === 1 ? 'The wait is' : `${wait} steps are`} over: move the mark here and wait ${2 * wait} steps.`, vars: { left, since, wait }, ...draw({ now: [1], bad: [0] }) }
            mark = state; markAt = t; since = 0; wait *= 2
          } else {
            yield { at: 'walk', say: `${said(state).replace(/^./, (c) => c.toUpperCase())}.${skipped ? '' : ` Not as at the mark, ${since} of ${wait} steps waited.`}`, vars: { left, since, wait }, ...draw({ now: [1] }) }
          }
        }
        yield { at: 'end', say: `No time is left. The row now is the answer, after ${t === 1 ? '1 step' : `${t} steps`}${t < k ? ` in place of ${k}` : ''}.`, vars: { left }, ...draw({ good: [1] }) }
        return state
      },
      code: {
        python: `
def lamps_after(lamps, seconds):
    state, mark = lamps, lamps                   #@ begin
    since, wait = 0, 1                           #@ begin
    while seconds > 0:
        state = step(state)                      #@ walk
        seconds -= 1
        since += 1
        if state == mark:
            seconds %= since                     #@ same
        elif since == wait:
            mark = state                         #@ move
            since, wait = 0, 2 * wait            #@ move
    return state                                 #@ end

def step(lamps):
    row = [0] + lamps + [0]
    return [row[i - 1] ^ row[i + 1] for i in range(1, len(row) - 1)]
`,
        js: `
function lampsAfter(lamps, seconds) {
  let state = lamps, mark = lamps;               //@ begin
  let left = seconds, since = 0, wait = 1;       //@ begin
  while (left > 0) {
    state = step(state);                         //@ walk
    left--;
    since++;
    if (state.every((x, i) => x === mark[i])) {
      left %= since;                             //@ same
    } else if (since === wait) {
      mark = state;                              //@ move
      since = 0;                                 //@ move
      wait *= 2;                                 //@ move
    }
  }
  return state;                                  //@ end
}

function step(lamps) {
  return lamps.map((_, i) => (lamps[i - 1] ?? 0) ^ (lamps[i + 1] ?? 0));
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] lampsAfter(int[] lamps, long seconds) {
    int[] state = lamps, mark = lamps;           //@ begin
    long left = seconds, since = 0, wait = 1;    //@ begin
    while (left > 0) {
      state = step(state);                       //@ walk
      left--;
      since++;
      if (Arrays.equals(state, mark)) {
        left %= since;                           //@ same
      } else if (since == wait) {
        mark = state;                            //@ move
        since = 0;                               //@ move
        wait *= 2;                               //@ move
      }
    }
    return state;                                //@ end
  }

  static int[] step(int[] lamps) {
    int n = lamps.length;
    int[] row = new int[n];
    for (int i = 0; i < n; i++) {
      int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
      row[i] = left ^ right;
    }
    return row;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> step(const vector<int>& lamps) {
  int n = lamps.size();
  vector<int> row(n);
  for (int i = 0; i < n; i++) {
    int left = i > 0 ? lamps[i - 1] : 0, right = i < n - 1 ? lamps[i + 1] : 0;
    row[i] = left ^ right;
  }
  return row;
}

vector<int> lampsAfter(const vector<int>& lamps, long long seconds) {
  vector<int> state = lamps, mark = lamps;       //@ begin
  long long left = seconds, since = 0, wait = 1;   //@ begin
  while (left > 0) {
    state = step(state);                         //@ walk
    left--;
    since++;
    if (state == mark) {
      left %= since;                             //@ same
    } else if (since == wait) {
      mark = state;                              //@ move
      since = 0;                                 //@ move
      wait *= 2;                                 //@ move
    }
  }
  return state;                                  //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Switches the lamps one after the other',
      js: `
function lampsAfter(lamps, seconds) {
  const step = (row) => { const out = [...row]; for (let i = 0; i < out.length; i++) out[i] = (out[i - 1] ?? 0) ^ (out[i + 1] ?? 0); return out; };
  const when = new Map(), states = [];
  let state = lamps;
  while (!when.has(state.join())) {
    when.set(state.join(), states.length);
    states.push(state);
    if (states.length > seconds) return state;
    state = step(state);
  }
  const first = when.get(state.join());
  return states[first + (seconds - first) % (states.length - first)];
}
`,
    },
    {
      name: 'Takes it for granted that the circle begins at the start',
      js: `
function lampsAfter(lamps, seconds) {
  const step = (row) => row.map((_, i) => (row[i - 1] ?? 0) ^ (row[i + 1] ?? 0));
  const when = new Map(), states = [];
  let state = lamps;
  while (!when.has(state.join())) {
    when.set(state.join(), states.length);
    states.push(state);
    state = step(state);
  }
  return states[seconds % (states.length - when.get(state.join()))];
}
`,
    },
    {
      name: 'Joins the two ends of the row',
      js: `
function lampsAfter(lamps, seconds) {
  const n = lamps.length, step = (row) => row.map((_, i) => row[(i + n - 1) % n] ^ row[(i + 1) % n]);
  const when = new Map(), states = [];
  let state = lamps;
  while (!when.has(state.join())) {
    when.set(state.join(), states.length);
    states.push(state);
    if (states.length > seconds) return state;
    state = step(state);
  }
  const first = when.get(state.join());
  return states[first + (seconds - first) % (states.length - first)];
}
`,
    },
    {
      name: 'Switches a lamp on when both neighbours are on, too',
      js: `
function lampsAfter(lamps, seconds) {
  const step = (row) => row.map((_, i) => (row[i - 1] ?? 0) | (row[i + 1] ?? 0));
  const when = new Map(), states = [];
  let state = lamps;
  while (!when.has(state.join())) {
    when.set(state.join(), states.length);
    states.push(state);
    if (states.length > seconds) return state;
    state = step(state);
  }
  const first = when.get(state.join());
  return states[first + (seconds - first) % (states.length - first)];
}
`,
    },
  ],
  mistakes: [
    { title: 'Changing the row while reading it', text: 'If the new state is written into the same list, lamp 1 already sees what lamp 0 will be, not what it was. All lamps switch at once, so the next row needs a list of its own.', wrong: 'Switches the lamps one after the other', shows: { lamps: [1, 0, 0], seconds: 1 } },
    { title: 'Dividing all seconds by the round', text: 'The start itself may never come back. With five lamps and only the first one on, the circle begins at second 1. The seconds before it have to be taken away before the remainder is formed, and added again after it.', wrong: 'Takes it for granted that the circle begins at the start', shows: { lamps: [1, 0, 0, 0, 0], seconds: 4 } },
    { title: 'Closing the row to a ring', text: 'The first lamp has no left neighbour, and the last one has no right neighbour. A remainder in the index, or `lamps[-1]` in Python, brings in the lamp at the other end without a word.', wrong: 'Joins the two ends of the row', shows: { lamps: [1, 0, 0], seconds: 1 } },
    { title: 'Reading “one neighbour” as “at least one”', text: 'Exactly one means that two lit neighbours switch the lamp off. That is an exclusive or, `^`, and not `|`.', wrong: 'Switches a lamp on when both neighbours are on, too', shows: { lamps: [1, 0, 1], seconds: 1 } },
    { title: 'Counting seconds in an int', text: 'An `int` ends at 2,147,483,647. In Java and C++ the number of seconds, and what is left of it, need 64 bits. The length of a round is small, so the remainder fits into an `int` again.' },
  ],
  questions: [
    { q: 'Why must a row come back at all?', a: 'With n lamps there are only 2ⁿ rows. After more steps than that, at least two of them must have been the same. And since the rule never looks at anything but the row, the same row is always followed by the same rows.' },
    { q: 'How long does it take until a row comes back?', a: 'It can be far less than 2ⁿ. With this rule and up to 12 lamps no round is longer than 126 seconds, and at most 7 seconds pass before the circle begins. Another rule may use many more of the 4,096 rows.' },
    { q: 'Why does the start sometimes never come back?', a: 'Because two different rows can turn into the same next row. At most one of them lies in the circle, any other only leads into it. If every row had exactly one row before it, each start would lie in its circle.' },
    { q: 'Can a step be done for all lamps at once?', a: 'Yes. Write the row as the bits of one number `s`. Then `(s << 1) ^ (s >> 1)`, cut to n bits, is the next row, because each lamp takes in its left and its right neighbour with an exclusive or. The number is also a short name for the row in the list.' },
    { q: 'What if there are a hundred lamps?', a: 'Then the circle can be too long to walk. This rule has another way out: it is a matrix of zeros and ones, and a high power of a matrix is found by squaring it again and again. 50 squarings are enough for a thousand million million seconds.' },
    { q: 'Which of the two fast ways should I take?', a: 'The list is easier to get right and needs the fewest steps. The mark walks up to a few times further but keeps only two rows, however long the way is.' },
  ],
}
