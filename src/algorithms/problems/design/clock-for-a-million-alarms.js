const LONG = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const listed = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const alarms = (xs) => `${xs.length > 1 ? 'alarms' : 'alarm'} ${listed(xs)}`
const Alarms = (xs) => alarms(xs).replace('a', 'A')

// The kitchen for the drawings. `off` is the second in which a stove was turned off, or -1 while it
// is on, `lag` all seconds in which it stood still, `at` what its clock shows when an alarm rings.
function kitchen(stoves) {
  const k = { now: 0, off: Array(stoves).fill(0), lag: Array(stoves).fill(0), place: [], at: [], done: [] }
  k.clock = (s) => (k.off[s] < 0 ? k.now : k.off[s]) - k.lag[s]
  k.turn = (s) => { if (k.off[s] < 0) k.off[s] = k.now; else { k.lag[s] += k.now - k.off[s]; k.off[s] = -1 } }
  k.set = (s, seconds) => { k.place.push(s); k.at.push(k.clock(s) + seconds); k.done.push(false); return k.at.length - 1 }
  k.moment = (i) => k.at[i] + k.lag[k.place[i]]
  k.live = () => range(0, k.at.length).filter((i) => !k.done[i])
  /** The board: a row for each stove, a column for each alarm. `value` says what stands in a cell. */
  k.board = (value, tone = {}, clocks = true) => {
    const first = clocks ? 2 : 1, cells = Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => [k.place[i], first + i])]))
    return {
      rows: k.off.map((off, s) => [off < 0 ? 'on' : 'off', ...(clocks ? [k.clock(s)] : []), ...k.at.map((_, i) => (k.place[i] === s ? value(i) : ''))]),
      top: ['is', ...(clocks ? ['clock'] : []), ...k.at.map((_, i) => String(i))],
      left: k.off.map((_, s) => `stove ${s}`),
      tone: { ...cells, kept: k.off.flatMap((off, s) => (off < 0 ? [[s, 0]] : [])), gone: [...(cells.gone ?? []), ...k.done.flatMap((d, i) => (d && !Object.values(tone).flat().includes(i) ? [[k.place[i], first + i]] : []))] },
    }
  }
  return k
}
const less = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])
function push(heap, entry) {
  for (let i = heap.push(entry) - 1; i > 0 && less(heap[i], heap[(i - 1) >> 1]); i = (i - 1) >> 1) [heap[i], heap[(i - 1) >> 1]] = [heap[(i - 1) >> 1], heap[i]]
}
function pop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) heap[0] = last
  for (let i = 0, c = 1; c < heap.length; c = 2 * i + 1) {
    if (c + 1 < heap.length && less(heap[c + 1], heap[c])) c++
    if (!less(heap[c], heap[i])) break
    ;[heap[c], heap[i]] = [heap[i], heap[c]]
    i = c
  }
  return top
}

// The plain way in short, with one thing that is wrong
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replace(from, to), `
class Kitchen {
  constructor(stoves) { this.on = Array(stoves).fill(false); this.alarms = []; }
  turn(stove) { this.on[stove] = !this.on[stove]; }
  set(stove, seconds) { this.alarms.push({ number: this.alarms.length, stove, left: seconds }); }
  cancel(number) { this.alarms[number].left = 0; }
  later(seconds) {
    const rings = [];
    for (const a of this.alarms) {
      if (a.left <= 0 || !this.on[a.stove]) continue;
      if (a.left <= seconds) rings.push({ ...a });
      a.left = Math.max(0, a.left - seconds);
    }
    rings.sort((a, b) => a.left - b.left || a.number - b.number);
    return rings.map((a) => a.number);
  }
}
`)
/** Mixed calls that keep the rules: one of ten turns a stove, one of ten calls an alarm off. */
function mixed(r, n, stoves, times, steps) {
  const calls = [['turn', 0]]
  let set = 0
  while (calls.length < n) {
    const roll = r.int(0, 99)
    if (roll < 12) calls.push(['turn', r.int(0, stoves - 1)])
    else if (roll < 22 && set > 0) calls.push(['cancel', r.int(0, set - 1)])
    else if (roll < 62) { calls.push(['set', r.int(0, stoves - 1), r.int(1, r.pick(times))]); set++ }
    else calls.push(['later', r.int(1, steps)])
  }
  return { stoves, calls }
}

export default {
  rank: 31015,
  title: 'Clock for a million alarms',
  known: ['Timer with pause'],
  also: ['timer wheel', 'hierarchical timing wheels', 'timer queue', 'schedule and cancel timers', 'countdown timers that can be paused'],
  level: 'hard',
  sections: ['heaps', 'stacks-and-queues'],
  parts: { design: 'small-machines', heaps: 'scheduling-and-sweep-line' },
  tags: ['design', 'heap', 'simulation'],
  topics: ['heaps'],
  about: 'Alarms belong to stoves and only count while their stove is on. Name all that ring when some time has passed.',

  task: [
    'A kitchen has `stoves` stoves, numbered from 0. At the beginning all are off. Alarms are set on a stove, and they only count the seconds in which it is on. Build the class `Kitchen`.',
    '`turn(stove)` turns a stove on, or off if it is on. `set(stove, seconds)` sets an alarm that rings when the stove has been on for `seconds` more seconds. The stove may be off at that moment. The alarms get the numbers 0, 1, 2 and so on. `cancel(number)` calls one off. If it has rung or was called off before, nothing happens.',
    '`later(seconds)` lets this time pass and returns the numbers of all alarms that rang in it, the last second included, in the order in which they rang. In the same second the smaller number comes first.',
  ],
  call: {
    kind: 'class',
    name: 'Kitchen',
    takes: {
      stoves: { type: 'int', label: 'Number of stoves', min: 1, max: 100000, most: 3 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: LONG, least: 1, upTo: 200000, most: 10 },
    },
    does: { turn: { takes: { stove: 'int' } }, set: { takes: { stove: 'int', seconds: 'int' } }, cancel: { takes: { number: 'int' } }, later: { takes: { seconds: 'int' }, gives: 'int[]' } },
    valid({ stoves, calls }) {
      let set = 0
      for (const [verb, a, b] of calls) {
        if ((verb === 'turn' || verb === 'set') && a >= stoves) return 'The stoves have the numbers from 0 to `stoves` - 1.'
        if (verb === 'set') { set++; if (b < 1) return 'An alarm is set for at least one second.' }
        if (verb === 'cancel' && a >= set) return 'Only an alarm that was set can be called off.'
        if (verb === 'later' && a < 1) return 'At least one second passes.'
      }
    },
  },
  examples: [
    { in: { stoves: 2, calls: [['set', 0, 5], ['turn', 0], ['later', 3], ['set', 1, 4], ['turn', 0], ['turn', 1], ['later', 6], ['turn', 0], ['later', 2]] }, out: [null, null, [], null, null, null, [1], null, [0]], why: 'Alarm 0 has 2 of its 5 seconds left when stove 0 is turned off. So it does not ring in the next 6 seconds, but alarm 1 on the other stove does. After stove 0 has been on for 2 more seconds, alarm 0 rings too.' },
    { in: { stoves: 3, calls: [['turn', 2], ['turn', 0], ['set', 2, 30], ['set', 0, 10], ['set', 0, 30], ['set', 2, 25], ['cancel', 3], ['later', 30], ['cancel', 0], ['later', 5]] }, out: [null, null, null, null, null, null, null, [1, 0, 2], null, []], why: 'Alarm 1 rings first, after 10 seconds. Alarms 0 and 2 ring in the same second, and the smaller number is named first. Alarm 3 was called off. Alarm 0 has rung already, so the second `cancel` changes nothing.' },
  ],
  limits: [
    { is: 'Up to 200,000 calls', so: 'With 100,000 alarms and 50,000 calls of `later`, counting down each alarm takes 5 billion steps.' },
    { is: '1 to 100,000 stoves', so: 'They can all be on. So asking each stove for its next alarm at every `later` is too slow as well.' },
    { is: '`seconds` from 1 to 1,000,000,000', so: 'You cannot go second by second. And all calls together can let 200 trillion seconds pass, so the sum needs 64 bits.' },
  ],
  hints: [
    'Give each stove a clock of its own that only runs while the stove is on. What does that clock show when an alarm rings? Does this number ever change?',
    'On one stove the alarm with the smallest number of this kind rings first, no matter how often the stove is turned off. Which structure hands out the smallest one?',
    'So only one alarm of each running stove can be the next to ring in the kitchen. Keep these in a second structure by the second in which they ring. What happens to an entry there when its stove is turned off?',
  ],
  asks: {
    views: { board: { type: 'grid', look: 'table', label: 'seconds left for each alarm' } },
    *steps({ stoves }) {
      const k = kitchen(stoves), left = (i) => (k.done[i] ? 0 : k.at[i] - k.clock(k.place[i]))
      k.set(0, 5)
      yield { say: 'Alarm 0 is set on stove 0 for 5 seconds. But the stove is off, so nothing counts yet.', board: k.board(left, { now: [0] }, false) }
      k.turn(0); k.now += 3
      yield { say: 'Stove 0 is turned on, and 3 seconds pass. Alarm 0 has 2 seconds left.', board: k.board(left, { now: [0] }, false) }
      k.set(1, 4); k.turn(0); k.turn(1)
      yield { say: 'Alarm 1 is set on stove 1 for 4 seconds. Then stove 0 goes off and stove 1 goes on.', board: k.board(left, { now: [1] }, false) }
      k.now += 6; k.done[1] = true
      yield { say: '`later(6)`: alarm 1 rings after 4 seconds. Alarm 0 stands still and keeps its 2 seconds.', board: k.board(left, { good: [1] }, false) }
      k.turn(0); k.now += 2; k.done[0] = true
      yield { say: 'Stove 0 is on again. After `later(2)` alarm 0 rings, 11 seconds after it was set.', board: k.board(left, { good: [0] }, false) }
    },
  },
  hidden: [
    { name: 'No alarm at all', in: { stoves: 1, calls: [['later', 1]] }, breaks: 'Returning something else than an empty list when nothing was set.' },
    { name: 'Set while the stove is off', in: { stoves: 1, calls: [['later', 30], ['set', 0, 7], ['later', 20], ['turn', 0], ['later', 6], ['later', 1]] }, breaks: 'Counting from the moment of `set`. The stove is still off for 20 seconds, and the alarm rings 7 seconds after that.', catches: ['Counts while the stove is off'] },
    { name: 'Off and on in the same second', in: { stoves: 1, calls: [['turn', 0], ['set', 0, 5], ['later', 2], ['turn', 0], ['turn', 0], ['later', 3]] }, breaks: 'Counting from the start again after a pause. Two of the five seconds have passed already, and the alarm rings in the last second of the call.', catches: ['Begins again after each pause', 'Leaves out the last second'] },
    { name: 'Two pauses', in: { stoves: 1, calls: [['turn', 0], ['set', 0, 10], ['later', 4], ['turn', 0], ['later', 100], ['turn', 0], ['later', 3], ['turn', 0], ['later', 50], ['turn', 0], ['later', 2], ['later', 1]] }, breaks: 'Taking away only the last pause. The alarm stood still for 150 seconds in all.', catches: ['Counts while the stove is off'] },
    { name: 'Set during a second pause', in: { stoves: 2, calls: [['turn', 1], ['later', 8], ['turn', 1], ['later', 12], ['set', 1, 6], ['later', 5], ['turn', 1], ['later', 5], ['later', 1], ['later', 12]] }, breaks: 'Reading the clock on the wall when the alarm is set. The stove has stood still for 12 seconds by then, and its alarm would ring 12 seconds too late.', catches: ['Reads the clock on the wall'] },
    { name: 'Same second on three stoves', in: { stoves: 3, calls: [['turn', 0], ['turn', 1], ['turn', 2], ['set', 2, 8], ['set', 0, 8], ['set', 1, 8], ['later', 3], ['set', 0, 5], ['later', 5]] }, breaks: 'Going through the stoves one after the other. All four ring in the same second, and only their numbers count then.', catches: ['Names them stove by stove'] },
    { name: 'Four alarms on two stoves', in: { stoves: 2, calls: [['turn', 0], ['turn', 1], ['set', 1, 6], ['set', 0, 9], ['set', 0, 6], ['set', 1, 3], ['later', 9]] }, breaks: 'Collecting the alarms of one stove before those of the other, or all of them by number. The order is 3, 0, 2, 1.', catches: ['Names them by number', 'Names them stove by stove', 'Rings only one alarm of each stove'] },
    { name: 'The next one is called off', in: { stoves: 1, calls: [['turn', 0], ['set', 0, 3], ['set', 0, 4], ['cancel', 0], ['later', 4], ['cancel', 0], ['set', 0, 2], ['later', 2]] }, breaks: 'Losing the alarm behind the one that was called off, or giving its number a second time.', catches: ['Gives a free number again'] },
    { name: 'Called off while it stands still', in: { stoves: 1, calls: [['set', 0, 5], ['set', 0, 9], ['turn', 0], ['later', 1], ['turn', 0], ['cancel', 0], ['later', 9], ['turn', 0], ['later', 4], ['later', 4]] }, breaks: 'Putting an alarm back after the pause although it was called off in between.' },
    { name: 'Called off after it rang', in: { stoves: 1, calls: [['turn', 0], ['set', 0, 2], ['later', 2], ['cancel', 0], ['set', 0, 2], ['cancel', 0], ['later', 2]] }, breaks: 'Calling off the alarm that stands at the place of an old one. Alarm 0 has rung long ago, and alarm 1 still counts.', catches: ['Gives a free number again'] },
    { name: 'A new one before the others', in: { stoves: 1, calls: [['turn', 0], ['set', 0, 100], ['later', 10], ['set', 0, 5], ['set', 0, 90], ['later', 90]] }, breaks: 'Keeping the alarm that was the next one so far. The new one rings long before it, although its number is larger.', catches: ['Names them by number'] },
    { name: 'More than three billion seconds', in: { stoves: 1, calls: [['turn', 0], ['later', LONG], ['later', LONG], ['later', LONG], ['set', 0, LONG], ['set', 0, 1], ['later', 1], ['later', 999999999]] }, breaks: 'Adding up the seconds in 32 bits. They do not fit after the third billion.' },
    { name: 'Largest size, a stove for each alarm', size: 200000, make: (r, n) => ({ stoves: Math.max(1, n >> 1), calls: [...range(0, n >> 2).flatMap((i) => [['turn', i], ['set', i, r.int(1, LONG)]]), ...range(2 * (n >> 2), n).map(() => ['later', r.int(1, Math.min(LONG, Math.floor(4 * LONG / n)))])] }), breaks: 'Looking at every stove or every alarm at each `later`. There are 50,000 of both, and 100,000 calls.', catches: ['each-alarm'] },
    { name: 'Largest size, one stove, many pauses', size: 200000, make: 'worst', breaks: 'Touching every alarm of a stove when it is turned on. Here 75,000 alarms wait on it, and it is turned on 25,000 times.', catches: ['each-alarm', 'one-heap'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Counting down every alarm at each `later`. Most of them are set for a time that never comes.', catches: ['each-alarm'] },
  ],
  random(r, n = r.int(4, 9)) {
    if (n > 9) return mixed(r, n, Math.max(1, Math.min(1000, n >> 2)), [50, 100000, LONG, LONG], 100)
    return mixed(r, n, r.int(1, 3), [9], 9)
  },
  worst(n) {
    const many = n >> 1, rounds = Math.max(1, (n - many - 1) >> 2)
    return { stoves: 1, calls: [['turn', 0], ...range(0, many).map((i) => ['set', 0, i % 4 === 0 ? 1 + (i / 4) % rounds : LONG - 1000000 - i]), ...range(0, rounds).flatMap(() => [['turn', 0], ['later', LONG], ['turn', 0], ['later', 1]])].slice(0, n) }
  },

  approaches: [
    {
      id: 'each-alarm',
      name: 'Count down every alarm',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. `later` looks at every alarm that was ever set. With 100,000 alarms and 50,000 calls of `later` that is 5 billion looks. All other calls change a single number.',
      idea: [
        'For each alarm note its stove and the seconds that are left. Alarms that have rung or were called off get a 0.',
        'When time passes, go through all alarms. Skip those with 0 and those whose stove is off. If no more is left than the time that passes, the alarm rings. Otherwise take the time away.',
        'Sort those that ring by what was left, and by number if that is equal.',
      ],
      right: 'The seconds left go down exactly while the stove is on, as the task says. What was left before the call is also how far into the call the alarm rings, so sorting by it gives the order.',
      use: 'Good for a real kitchen with a handful of alarms, and for checking the quicker ways.',
      views: { board: { type: 'grid', look: 'table', label: 'seconds left for each alarm' } },
      *steps({ stoves, calls }) {
        const k = kitchen(stoves), out = [], left = (i) => (k.done[i] ? 0 : k.at[i] - k.clock(k.place[i])), draw = (tone) => k.board(left, tone, false)
        yield { at: 'begin', say: 'All stoves are off, and no alarm is set.', vars: {}, board: draw() }
        for (const [verb, a, b] of calls) {
          if (verb !== 'later') out.push(null)
          if (verb === 'turn') {
            k.turn(a)
            const mine = k.live().filter((i) => k.place[i] === a)
            yield { at: 'turn', say: `\`turn(${a})\`: stove ${a} is ${k.off[a] < 0 ? 'on' : 'off'} now. ${mine.length ? `${Alarms(mine)} ${k.off[a] < 0 ? 'will count' : mine.length > 1 ? 'stand still' : 'stands still'}.` : 'No alarm is set on it.'}`, vars: {}, board: draw({ pair: mine }) }
          } else if (verb === 'set') {
            const i = k.set(a, b)
            yield { at: 'set', say: `\`set(${a}, ${b})\`: alarm ${i} belongs to stove ${a} and has ${b} ${b === 1 ? 'second' : 'seconds'} left.`, vars: {}, board: draw({ now: [i] }) }
          } else if (verb === 'cancel') {
            const was = k.done[a]
            k.done[a] = true
            yield { at: 'cancel', say: was ? `\`cancel(${a})\`: alarm ${a} has 0 already, so nothing changes.` : `\`cancel(${a})\`: alarm ${a} gets a 0, so nobody looks at it again.`, vars: {}, board: draw({ bad: [a] }) }
          } else {
            const live = k.live(), runs = live.filter((i) => k.off[k.place[i]] < 0), still = live.filter((i) => !runs.includes(i)), before = k.at.map((_, i) => left(i))
            const rings = runs.filter((i) => before[i] <= a).sort((x, y) => before[x] - before[y] || x - y)
            k.now += a
            for (const i of rings) k.done[i] = true
            out.push(rings)
            const rest = runs.filter((i) => !rings.includes(i))
            yield { at: ['count', ...(runs.length ? ['less'] : []), ...(rings.length ? ['ring'] : []), ...(rings.length > 1 ? ['sort'] : [])], say: `\`later(${a})\`: ${[rings.length ? `${alarms(rings)} ${rings.length > 1 ? 'ring, in this order' : 'rings'}` : 'nothing rings', rest.length ? `${alarms(rest)} ${rest.length > 1 ? 'lose' : 'loses'} ${a}` : '', still.length ? `${alarms(still)} ${still.length > 1 ? 'stand' : 'stands'} still` : ''].filter(Boolean).join('. ').replace(/\. a/g, '. A')}.`, vars: {}, board: draw({ good: rings, now: rest }) }
          }
        }
        return out
      },
      code: {
        python: `
class Kitchen:
    def __init__(self, stoves):
        self.on = [False] * stoves               #@ begin
        self.place = []                          #@ begin
        self.left = []                           #@ begin

    def turn(self, stove):
        self.on[stove] = not self.on[stove]      #@ turn

    def set(self, stove, seconds):
        self.place.append(stove)                 #@ set
        self.left.append(seconds)                #@ set

    def cancel(self, number):
        self.left[number] = 0                    #@ cancel

    def later(self, seconds):
        rings = []
        for number, left in enumerate(self.left):   #@ count
            if left > 0 and self.on[self.place[number]]:
                if left <= seconds:
                    rings.append((left, number))   #@ ring
                self.left[number] = max(0, left - seconds)   #@ less
        rings.sort()                             #@ sort
        return [number for _, number in rings]
`,
        js: `
class Kitchen {
  constructor(stoves) {
    this.on = Array(stoves).fill(false);         //@ begin
    this.place = [];                             //@ begin
    this.left = [];                              //@ begin
  }
  turn(stove) {
    this.on[stove] = !this.on[stove];            //@ turn
  }
  set(stove, seconds) {
    this.place.push(stove);                      //@ set
    this.left.push(seconds);                     //@ set
  }
  cancel(number) {
    this.left[number] = 0;                       //@ cancel
  }
  later(seconds) {
    const rings = [];
    for (let number = 0; number < this.left.length; number++) {   //@ count
      const left = this.left[number];
      if (left === 0 || !this.on[this.place[number]]) continue;
      if (left <= seconds) rings.push([left, number]);   //@ ring
      this.left[number] = Math.max(0, left - seconds);   //@ less
    }
    rings.sort((a, b) => a[0] - b[0] || a[1] - b[1]);   //@ sort
    return rings.map(([, number]) => number);
  }
}
`,
        java: `
import java.util.*;

class Kitchen {
  private final boolean[] on;
  private final List<Integer> place = new ArrayList<>(), left = new ArrayList<>();   //@ begin

  Kitchen(int stoves) {
    on = new boolean[stoves];                    //@ begin
  }

  void turn(int stove) {
    on[stove] = !on[stove];                      //@ turn
  }

  void set(int stove, int seconds) {
    place.add(stove);                            //@ set
    left.add(seconds);                           //@ set
  }

  void cancel(int number) {
    left.set(number, 0);                         //@ cancel
  }

  List<Integer> later(int seconds) {
    List<int[]> rings = new ArrayList<>();
    for (int number = 0; number < left.size(); number++) {   //@ count
      int rest = left.get(number);
      if (rest == 0 || !on[place.get(number)]) continue;
      if (rest <= seconds) rings.add(new int[] {rest, number});   //@ ring
      left.set(number, Math.max(0, rest - seconds));   //@ less
    }
    rings.sort((a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@ sort
    List<Integer> numbers = new ArrayList<>();
    for (int[] ring : rings) numbers.add(ring[1]);
    return numbers;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Kitchen {
  vector<char> on;
  vector<int> place, left;                       //@ begin

 public:
  Kitchen(int stoves) : on(stoves, 0) {}         //@ begin

  void turn(int stove) {
    on[stove] = !on[stove];                      //@ turn
  }

  void set(int stove, int seconds) {
    place.push_back(stove);                      //@ set
    left.push_back(seconds);                     //@ set
  }

  void cancel(int number) {
    left[number] = 0;                            //@ cancel
  }

  vector<int> later(int seconds) {
    vector<pair<int, int>> rings;
    for (int number = 0; number < (int)left.size(); number++) {   //@ count
      int rest = left[number];
      if (rest == 0 || !on[place[number]]) continue;
      if (rest <= seconds) rings.push_back({rest, number});   //@ ring
      left[number] = max(0, rest - seconds);     //@ less
    }
    sort(rings.begin(), rings.end());            //@ sort
    vector<int> numbers;
    for (auto& ring : rings) numbers.push_back(ring.second);
    return numbers;
  }
};
`,
      },
    },
    {
      id: 'one-heap',
      name: 'One heap for all alarms',
      time: 'O(n² · log n)', space: 'O(n)',
      cost: 'For n calls. Without pauses each alarm goes through the heap once. But each pause of a stove can throw all its alarms out of the heap and bring them back. With 75,000 alarms and 25,000 pauses that is 2 billion times.',
      idea: [
        'Give each stove a clock of its own. `lag` is the time in which the stove was off, so its clock shows the present second minus `lag`. An alarm rings when this clock shows a fixed number `at`, and that is in second `at + lag` on the wall.',
        'Put each alarm into a heap by that second. `later` takes out all entries that are due.',
        'A pause makes `lag` larger, and the entries in the heap are too early then. So look again at each one that comes out. If its stove is off, set it aside until the stove is turned on. If the second has moved, put it back with the new one. Otherwise it rings.',
      ],
      right: '`lag` never gets smaller, so an entry can only be too early and never too late. So no alarm is missed. One that comes out too early is put back, and a ringing one comes out in order of second and number.',
      use: 'Good if pauses are rare. Many timers in programs are made like this, often without any pause at all.',
      views: { board: { type: 'grid', look: 'table', label: 'clock of the stove when it rings' }, all: { type: 'heap', label: 'heap for all, seconds on the wall' }, aside: { type: 'row', label: 'set aside, because the stove is off', index: false } },
      *steps({ stoves, calls }) {
        const k = kitchen(stoves), out = [], heap = [], aside = range(0, stoves).map(() => [])
        const draw = (at, say, tone = {}, top) => ({ at, say, vars: { now: k.now }, board: k.board((i) => k.at[i], tone), all: { cells: heap.map(([m]) => m), tone: top ? { [top]: [0] } : {} }, aside: { cells: aside.flat().map((i) => `alarm ${i}`) } })
        const plan = (i) => { if (k.done[i]) return 'gone'; if (k.off[k.place[i]] >= 0) { aside[k.place[i]].push(i); return 'wait' } push(heap, [k.moment(i), i]); return 'push' }
        yield draw('begin', 'Second 0. All stoves are off, and their clocks show 0.')
        for (const [verb, a, b] of calls) {
          if (verb !== 'later') out.push(null)
          if (verb === 'turn') {
            k.turn(a)
            if (k.off[a] >= 0) { yield draw('stop', `\`turn(${a})\`: stove ${a} is off from second ${k.now} on. Its clock stops at ${k.clock(a)}. The heap stays as it is.`); continue }
            const back = aside[a].splice(0), marks = back.map(plan), live = back.filter((i) => !k.done[i])
            yield draw(['start', ...(back.length ? ['back'] : []), ...new Set(marks)], `\`turn(${a})\`: stove ${a} is on and was off for ${k.lag[a]} seconds in all. ${live.length ? `${Alarms(live)} ${live.length > 1 ? 'go' : 'goes'} into the heap.` : 'No alarm was set aside.'}`, { now: live })
          } else if (verb === 'set') {
            const i = k.set(a, b), mark = plan(i)
            yield draw(['set', mark], `\`set(${a}, ${b})\`: alarm ${i} rings when the clock of stove ${a} shows ${k.at[i]}. ${mark === 'push' ? `That is second ${k.moment(i)} on the wall.` : 'The stove is off, so set it aside.'}`, { now: [i] })
          } else if (verb === 'cancel') {
            const was = k.done[a]
            k.done[a] = true
            yield draw('cancel', was ? `\`cancel(${a})\`: alarm ${a} is done already, so nothing changes.` : `\`cancel(${a})\`: alarm ${a} is marked as done. Its entry may stay where it is.`, { bad: [a] })
          } else {
            const rings = []
            k.now += a
            yield draw('later', `\`later(${a})\`: it is second ${k.now} now. ${heap.length && heap[0][0] <= k.now ? `Take out what is due up to then.` : 'Nothing in the heap is due.'}`, {}, heap.length && heap[0][0] <= k.now ? 'pair' : undefined)
            while (heap.length && heap[0][0] <= k.now) {
              const [moment, i] = pop(heap), s = k.place[i]
              if (k.done[i]) { yield draw(['pop', 'again', 'gone'], `The entry for second ${moment} belongs to alarm ${i}, which was called off. Throw it away.`, { bad: [i] }); continue }
              if (k.off[s] < 0 && k.moment(i) === moment) { k.done[i] = true; rings.push(i); yield draw(['pop', 'ring'], `Alarm ${i} rings in second ${moment}.`, { good: [i] }); continue }
              const mark = plan(i)
              yield draw(['pop', 'again', mark], mark === 'wait' ? `Second ${moment} was noted for alarm ${i}, but stove ${s} is off. Set it aside.` : `Second ${moment} was noted for alarm ${i}, but its stove stood still. Put it back for second ${k.moment(i)}.`, { bad: [i] })
            }
            out.push(rings)
          }
        }
        return out
      },
      code: {
        python: `
from heapq import heappop, heappush

class Kitchen:
    def __init__(self, stoves):
        self.now = 0                             #@ begin
        self.off = [0] * stoves                  #@ begin
        self.lag = [0] * stoves                  #@ begin
        self.place, self.at = [], []             #@ begin
        self.all = []                            #@ begin
        self.aside = [[] for _ in range(stoves)]   #@ begin

    def turn(self, stove):
        if self.off[stove] < 0:
            self.off[stove] = self.now           #@ stop
            return
        self.lag[stove] += self.now - self.off[stove]   #@ start
        self.off[stove] = -1                     #@ start
        back, self.aside[stove] = self.aside[stove], []
        for number in back:
            self.plan(number)                    #@ back

    def set(self, stove, seconds):
        wall = self.now if self.off[stove] < 0 else self.off[stove]
        self.place.append(stove)                 #@ set
        self.at.append(wall - self.lag[stove] + seconds)   #@ set
        self.plan(len(self.at) - 1)

    def plan(self, number):
        at, stove = self.at[number], self.place[number]
        if at < 0:
            return                               #@ gone
        if self.off[stove] >= 0:
            self.aside[stove].append(number)     #@ wait
        else:
            heappush(self.all, (at + self.lag[stove], number))   #@ push

    def cancel(self, number):
        self.at[number] = -1                     #@ cancel

    def later(self, seconds):
        self.now += seconds                      #@ later
        rings = []
        while self.all and self.all[0][0] <= self.now:
            moment, number = heappop(self.all)   #@ pop
            at, stove = self.at[number], self.place[number]
            if at > 0 and self.off[stove] < 0 and at + self.lag[stove] == moment:
                rings.append(number)             #@ ring
                self.at[number] = -1             #@ ring
            else:
                self.plan(number)                #@ again
        return rings
`,
        js: `
class Kitchen {
  constructor(stoves) {
    this.now = 0;                                //@ begin
    this.off = Array(stoves).fill(0);            //@ begin
    this.lag = Array(stoves).fill(0);            //@ begin
    this.place = [];                             //@ begin
    this.at = [];                                //@ begin
    this.all = new Heap();                       //@ begin
    this.aside = Array.from({ length: stoves }, () => []);   //@ begin
  }
  turn(stove) {
    if (this.off[stove] < 0) {
      this.off[stove] = this.now;                //@ stop
      return;
    }
    this.lag[stove] += this.now - this.off[stove];   //@ start
    this.off[stove] = -1;                        //@ start
    const back = this.aside[stove];
    this.aside[stove] = [];
    for (const number of back) this.plan(number);   //@ back
  }
  set(stove, seconds) {
    const wall = this.off[stove] < 0 ? this.now : this.off[stove];
    this.place.push(stove);                      //@ set
    this.at.push(wall - this.lag[stove] + seconds);   //@ set
    this.plan(this.at.length - 1);
  }
  plan(number) {
    const at = this.at[number], stove = this.place[number];
    if (at < 0) return;                          //@ gone
    if (this.off[stove] >= 0) this.aside[stove].push(number);   //@ wait
    else this.all.push([at + this.lag[stove], number]);   //@ push
  }
  cancel(number) {
    this.at[number] = -1;                        //@ cancel
  }
  later(seconds) {
    this.now += seconds;                         //@ later
    const rings = [], { list } = this.all;
    while (list.length && list[0][0] <= this.now) {
      const [moment, number] = this.all.pop();   //@ pop
      const at = this.at[number], stove = this.place[number];
      if (at > 0 && this.off[stove] < 0 && at + this.lag[stove] === moment) {
        rings.push(number);                      //@ ring
        this.at[number] = -1;                    //@ ring
      } else {
        this.plan(number);                       //@ again
      }
    }
    return rings;
  }
}
class Heap {
  constructor() { this.list = []; }
  before(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
  push(entry) {
    const a = this.list;
    let i = a.push(entry) - 1;
    for (; i > 0 && this.before(entry, a[(i - 1) >> 1]); i = (i - 1) >> 1) {
      a[i] = a[(i - 1) >> 1];
    }
    a[i] = entry;
  }
  pop() {
    const a = this.list, top = a[0], last = a.pop();
    if (a.length === 0) return top;
    let i = 0;
    for (let c = 1; c < a.length; c = 2 * i + 1) {
      if (c + 1 < a.length && this.before(a[c + 1], a[c])) c++;
      if (!this.before(a[c], last)) break;
      a[i] = a[c];
      i = c;
    }
    a[i] = last;
    return top;
  }
}
`,
        java: `
import java.util.*;

class Kitchen {
  private long now = 0;                          //@ begin
  private final long[] off, lag;
  private final List<Integer> place = new ArrayList<>();   //@ begin
  private final List<Long> at = new ArrayList<>();   //@ begin
  private final List<List<Integer>> aside = new ArrayList<>();   //@ begin
  private final Queue<long[]> all = new PriorityQueue<>(
      (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(a[1], b[1]));   //@ begin

  Kitchen(int stoves) {
    off = new long[stoves];                      //@ begin
    lag = new long[stoves];                      //@ begin
    for (int i = 0; i < stoves; i++) aside.add(new ArrayList<>());
  }

  void turn(int stove) {
    if (off[stove] < 0) {
      off[stove] = now;                          //@ stop
      return;
    }
    lag[stove] += now - off[stove];              //@ start
    off[stove] = -1;                             //@ start
    List<Integer> back = aside.get(stove);
    aside.set(stove, new ArrayList<>());
    for (int number : back) plan(number);        //@ back
  }

  void set(int stove, int seconds) {
    long wall = off[stove] < 0 ? now : off[stove];
    place.add(stove);                            //@ set
    at.add(wall - lag[stove] + seconds);         //@ set
    plan(at.size() - 1);
  }

  private void plan(int number) {
    int stove = place.get(number);
    if (at.get(number) < 0) return;              //@ gone
    if (off[stove] >= 0) aside.get(stove).add(number);   //@ wait
    else all.add(new long[] {at.get(number) + lag[stove], number});   //@ push
  }

  void cancel(int number) {
    at.set(number, -1L);                         //@ cancel
  }

  List<Integer> later(int seconds) {
    now += seconds;                              //@ later
    List<Integer> rings = new ArrayList<>();
    while (!all.isEmpty() && all.peek()[0] <= now) {
      long[] entry = all.poll();                 //@ pop
      int number = (int) entry[1], stove = place.get(number);
      if (at.get(number) > 0 && off[stove] < 0 && at.get(number) + lag[stove] == entry[0]) {
        rings.add(number);                       //@ ring
        at.set(number, -1L);                     //@ ring
      } else {
        plan(number);                            //@ again
      }
    }
    return rings;
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Kitchen {
  using Entry = pair<long long, int>;
  long long now = 0;                             //@ begin
  vector<long long> off, lag, at;
  vector<int> place;
  vector<vector<int>> aside;
  priority_queue<Entry, vector<Entry>, greater<Entry>> all;   //@ begin

  void plan(int number) {
    int stove = place[number];
    if (at[number] < 0) return;                  //@ gone
    if (off[stove] >= 0) aside[stove].push_back(number);   //@ wait
    else all.push({at[number] + lag[stove], number});   //@ push
  }

 public:
  Kitchen(int stoves) : off(stoves, 0), lag(stoves, 0), aside(stoves) {}   //@ begin

  void turn(int stove) {
    if (off[stove] < 0) {
      off[stove] = now;                          //@ stop
      return;
    }
    lag[stove] += now - off[stove];              //@ start
    off[stove] = -1;                             //@ start
    vector<int> back;
    back.swap(aside[stove]);
    for (int number : back) plan(number);        //@ back
  }

  void set(int stove, int seconds) {
    long long wall = off[stove] < 0 ? now : off[stove];
    place.push_back(stove);                      //@ set
    at.push_back(wall - lag[stove] + seconds);   //@ set
    plan(at.size() - 1);
  }

  void cancel(int number) {
    at[number] = -1;                             //@ cancel
  }

  vector<int> later(int seconds) {
    now += seconds;                              //@ later
    vector<int> rings;
    while (!all.empty() && all.top().first <= now) {
      auto [moment, number] = all.top();
      all.pop();                                 //@ pop
      int stove = place[number];
      if (at[number] > 0 && off[stove] < 0 && at[number] + lag[stove] == moment) {
        rings.push_back(number);                 //@ ring
        at[number] = -1;                         //@ ring
      } else {
        plan(number);                            //@ again
      }
    }
    return rings;
  }
};
`,
      },
    },
    {
      id: 'heap-of-stoves',
      name: 'A heap on each stove, and one for the next alarms',
      time: 'O(n · log n)', space: 'O(n)',
      cost: 'For n calls. Each call puts at most one entry into each of the two kinds of heap, and each ringing alarm brings one more. An entry goes in and out once, with about 18 comparisons each time.',
      idea: [
        'Give each stove a clock of its own that stops with it. An alarm rings when this clock shows a fixed number. So a heap on each stove, ordered by these numbers, never has to change because of a pause.',
        'Only the top of each heap can be the next to ring. Put it into a second heap for the whole kitchen, by the second on the wall: its number plus `lag`, the time in which the stove was off. Do that whenever something changes on a stove that is on.',
        'Old entries stay in the second heap. When one comes out, it counts only if the alarm is still set, the stove is on and the second still fits. After an alarm has rung, the next one of its stove goes in.',
      ],
      right: 'The right entry for the top of every running stove is always in the second heap, because each change puts it there. The smallest right entry is then the next alarm in the kitchen. All others fail one of the three tests, or they come later.',
      use: 'This pattern fits whenever many groups each have an order of their own, and a group is stopped or moved as a whole.',
      views: { board: { type: 'grid', look: 'table', label: 'clock of the stove when it rings' }, next: { type: 'heap', label: 'next of each stove, on the wall' } },
      *steps({ stoves, calls }) {
        const k = kitchen(stoves), out = [], heap = [], own = range(0, stoves).map(() => [])
        const draw = (at, say, tone = {}, top) => ({ at, say, vars: { now: k.now }, board: k.board((i) => k.at[i], tone), next: { cells: heap.map(([m]) => m), tone: top ? { [top]: [0] } : {} } })
        /** Puts the next alarm of a stove into the second heap, as the code does. Gives the marks and the alarm. */
        const plan = (s) => {
          const marks = []
          while (own[s].length && k.done[own[s][0][1]]) { pop(own[s]); marks[0] = 'clean' }
          const next = own[s][0]?.[1]
          if (next === undefined || k.off[s] >= 0) return { marks, next, on: false }
          push(heap, [k.moment(next), next])
          return { marks: [...marks, 'plan'], next, on: true }
        }
        const told = ({ next, on }, s) => (next === undefined ? `Stove ${s} has no alarm left.` : on ? `Next on stove ${s} is alarm ${next}, in second ${k.moment(next)}.` : 'The stove is off, so the heap does not get it.')
        yield draw('begin', 'Second 0. All stoves are off, and their clocks show 0.')
        for (const [verb, a, b] of calls) {
          if (verb !== 'later') out.push(null)
          if (verb === 'turn') {
            k.turn(a)
            if (k.off[a] >= 0) { yield draw('stop', `\`turn(${a})\`: stove ${a} is off from second ${k.now} on. Its clock stops at ${k.clock(a)}. The heap stays as it is.`); continue }
            const p = plan(a)
            yield draw(['start', ...p.marks], `\`turn(${a})\`: stove ${a} is on and was off for ${k.lag[a]} seconds in all. ${told(p, a)}`, { now: p.on ? [p.next] : [] })
          } else if (verb === 'set') {
            const i = k.set(a, b)
            push(own[a], [k.at[i], i])
            const p = plan(a)
            yield draw(['set', ...p.marks], `\`set(${a}, ${b})\`: alarm ${i} rings when the clock of stove ${a} shows ${k.at[i]}. ${told(p, a)}`, { now: [i], pair: p.on && p.next !== i ? [p.next] : [] })
          } else if (verb === 'cancel') {
            const was = k.done[a]
            k.done[a] = true
            const p = plan(k.place[a])
            yield draw(['cancel', ...p.marks], `\`cancel(${a})\`: alarm ${a} ${was ? 'is done already' : 'is marked as done'}. ${told(p, k.place[a])}`, { bad: [a], pair: p.on ? [p.next] : [] })
          } else {
            const rings = [], due = () => heap.length > 0 && heap[0][0] <= k.now
            k.now += a
            yield draw('later', `\`later(${a})\`: it is second ${k.now} now. ${due() ? 'Take out what is due up to then.' : 'Nothing in the heap is due.'}`, {}, due() ? 'pair' : undefined)
            while (due()) {
              const [moment, i] = pop(heap), s = k.place[i]
              if (k.done[i] || k.off[s] >= 0 || k.moment(i) !== moment) {
                yield draw('pop', `Second ${moment} for alarm ${i} is an old entry: ${k.done[i] ? 'the alarm is done' : k.off[s] >= 0 ? `stove ${s} is off` : 'the stove stood still since'}. Throw it away.`, { bad: [i] })
                continue
              }
              k.done[i] = true
              rings.push(i)
              const p = plan(s)
              yield draw(['pop', 'ring', ...p.marks], `Alarm ${i} rings in second ${moment}. ${told(p, s)}`, { good: [i], pair: p.on ? [p.next] : [] })
            }
            out.push(rings)
          }
        }
        return out
      },
      code: {
        python: `
from heapq import heappop, heappush

class Kitchen:
    def __init__(self, stoves):
        self.now = 0                             #@ begin
        self.off = [0] * stoves                  #@ begin
        self.lag = [0] * stoves                  #@ begin
        self.place, self.at = [], []             #@ begin
        self.alarms = [[] for _ in range(stoves)]   #@ begin
        self.next = []                           #@ begin

    def turn(self, stove):
        if self.off[stove] < 0:
            self.off[stove] = self.now           #@ stop
            return
        self.lag[stove] += self.now - self.off[stove]   #@ start
        self.off[stove] = -1                     #@ start
        self.plan(stove)

    def set(self, stove, seconds):
        wall = self.now if self.off[stove] < 0 else self.off[stove]
        at = wall - self.lag[stove] + seconds    #@ set
        heappush(self.alarms[stove], (at, len(self.at)))   #@ set
        self.place.append(stove)                 #@ set
        self.at.append(at)                       #@ set
        self.plan(stove)

    def plan(self, stove):
        alarms = self.alarms[stove]
        while alarms and self.at[alarms[0][1]] < 0:
            heappop(alarms)                      #@ clean
        if alarms and self.off[stove] < 0:
            at, number = alarms[0]
            heappush(self.next, (at + self.lag[stove], number))   #@ plan

    def cancel(self, number):
        self.at[number] = -1                     #@ cancel
        self.plan(self.place[number])

    def later(self, seconds):
        self.now += seconds                      #@ later
        rings = []
        while self.next and self.next[0][0] <= self.now:
            moment, number = heappop(self.next)   #@ pop
            at, stove = self.at[number], self.place[number]
            if at > 0 and self.off[stove] < 0 and at + self.lag[stove] == moment:
                rings.append(number)             #@ ring
                self.at[number] = -1             #@ ring
                self.plan(stove)
        return rings
`,
        js: `
class Kitchen {
  constructor(stoves) {
    this.now = 0;                                //@ begin
    this.off = Array(stoves).fill(0);            //@ begin
    this.lag = Array(stoves).fill(0);            //@ begin
    this.place = [];                             //@ begin
    this.at = [];                                //@ begin
    this.alarms = Array.from({ length: stoves }, () => new Heap());   //@ begin
    this.next = new Heap();                      //@ begin
  }
  turn(stove) {
    if (this.off[stove] < 0) {
      this.off[stove] = this.now;                //@ stop
      return;
    }
    this.lag[stove] += this.now - this.off[stove];   //@ start
    this.off[stove] = -1;                        //@ start
    this.plan(stove);
  }
  set(stove, seconds) {
    const wall = this.off[stove] < 0 ? this.now : this.off[stove];
    const at = wall - this.lag[stove] + seconds;   //@ set
    this.alarms[stove].push([at, this.at.length]);   //@ set
    this.place.push(stove);                      //@ set
    this.at.push(at);                            //@ set
    this.plan(stove);
  }
  plan(stove) {
    const { list } = this.alarms[stove];
    while (list.length && this.at[list[0][1]] < 0) this.alarms[stove].pop();   //@ clean
    if (list.length && this.off[stove] < 0) {
      this.next.push([list[0][0] + this.lag[stove], list[0][1]]);   //@ plan
    }
  }
  cancel(number) {
    this.at[number] = -1;                        //@ cancel
    this.plan(this.place[number]);
  }
  later(seconds) {
    this.now += seconds;                         //@ later
    const rings = [], { list } = this.next;
    while (list.length && list[0][0] <= this.now) {
      const [moment, number] = this.next.pop();   //@ pop
      const at = this.at[number], stove = this.place[number];
      if (at > 0 && this.off[stove] < 0 && at + this.lag[stove] === moment) {
        rings.push(number);                      //@ ring
        this.at[number] = -1;                    //@ ring
        this.plan(stove);
      }
    }
    return rings;
  }
}
class Heap {
  constructor() { this.list = []; }
  before(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]); }
  push(entry) {
    const a = this.list;
    let i = a.push(entry) - 1;
    for (; i > 0 && this.before(entry, a[(i - 1) >> 1]); i = (i - 1) >> 1) {
      a[i] = a[(i - 1) >> 1];
    }
    a[i] = entry;
  }
  pop() {
    const a = this.list, top = a[0], last = a.pop();
    if (a.length === 0) return top;
    let i = 0;
    for (let c = 1; c < a.length; c = 2 * i + 1) {
      if (c + 1 < a.length && this.before(a[c + 1], a[c])) c++;
      if (!this.before(a[c], last)) break;
      a[i] = a[c];
      i = c;
    }
    a[i] = last;
    return top;
  }
}
`,
        java: `
import java.util.*;

class Kitchen {
  private static final Comparator<long[]> ORDER =
      (a, b) -> a[0] != b[0] ? Long.compare(a[0], b[0]) : Long.compare(a[1], b[1]);
  private long now = 0;                          //@ begin
  private final long[] off, lag;
  private final List<Integer> place = new ArrayList<>();   //@ begin
  private final List<Long> at = new ArrayList<>();   //@ begin
  private final List<Queue<long[]>> alarms = new ArrayList<>();   //@ begin
  private final Queue<long[]> next = new PriorityQueue<>(ORDER);   //@ begin

  Kitchen(int stoves) {
    off = new long[stoves];                      //@ begin
    lag = new long[stoves];                      //@ begin
    for (int i = 0; i < stoves; i++) alarms.add(new PriorityQueue<>(ORDER));
  }

  void turn(int stove) {
    if (off[stove] < 0) {
      off[stove] = now;                          //@ stop
      return;
    }
    lag[stove] += now - off[stove];              //@ start
    off[stove] = -1;                             //@ start
    plan(stove);
  }

  void set(int stove, int seconds) {
    long wall = off[stove] < 0 ? now : off[stove];
    long clock = wall - lag[stove] + seconds;    //@ set
    alarms.get(stove).add(new long[] {clock, at.size()});   //@ set
    place.add(stove);                            //@ set
    at.add(clock);                               //@ set
    plan(stove);
  }

  private void plan(int stove) {
    Queue<long[]> own = alarms.get(stove);
    while (!own.isEmpty() && at.get((int) own.peek()[1]) < 0) own.poll();   //@ clean
    if (!own.isEmpty() && off[stove] < 0) {
      next.add(new long[] {own.peek()[0] + lag[stove], own.peek()[1]});   //@ plan
    }
  }

  void cancel(int number) {
    at.set(number, -1L);                         //@ cancel
    plan(place.get(number));
  }

  List<Integer> later(int seconds) {
    now += seconds;                              //@ later
    List<Integer> rings = new ArrayList<>();
    while (!next.isEmpty() && next.peek()[0] <= now) {
      long[] entry = next.poll();                //@ pop
      int number = (int) entry[1], stove = place.get(number);
      if (at.get(number) > 0 && off[stove] < 0 && at.get(number) + lag[stove] == entry[0]) {
        rings.add(number);                       //@ ring
        at.set(number, -1L);                     //@ ring
        plan(stove);
      }
    }
    return rings;
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

class Kitchen {
  using Entry = pair<long long, int>;
  using Heap = priority_queue<Entry, vector<Entry>, greater<Entry>>;
  long long now = 0;                             //@ begin
  vector<long long> off, lag, at;
  vector<int> place;
  vector<Heap> alarms;
  Heap next;                                     //@ begin

  void plan(int stove) {
    Heap& own = alarms[stove];
    while (!own.empty() && at[own.top().second] < 0) own.pop();   //@ clean
    if (!own.empty() && off[stove] < 0) {
      next.push({own.top().first + lag[stove], own.top().second});   //@ plan
    }
  }

 public:
  Kitchen(int stoves) : off(stoves, 0), lag(stoves, 0), alarms(stoves) {}   //@ begin

  void turn(int stove) {
    if (off[stove] < 0) {
      off[stove] = now;                          //@ stop
      return;
    }
    lag[stove] += now - off[stove];              //@ start
    off[stove] = -1;                             //@ start
    plan(stove);
  }

  void set(int stove, int seconds) {
    long long wall = off[stove] < 0 ? now : off[stove];
    long long clock = wall - lag[stove] + seconds;   //@ set
    alarms[stove].push({clock, (int)at.size()});   //@ set
    place.push_back(stove);                      //@ set
    at.push_back(clock);                         //@ set
    plan(stove);
  }

  void cancel(int number) {
    at[number] = -1;                             //@ cancel
    plan(place[number]);
  }

  vector<int> later(int seconds) {
    now += seconds;                              //@ later
    vector<int> rings;
    while (!next.empty() && next.top().first <= now) {
      auto [moment, number] = next.top();
      next.pop();                                //@ pop
      int stove = place[number];
      if (at[number] > 0 && off[stove] < 0 && at[number] + lag[stove] == moment) {
        rings.push_back(number);                 //@ ring
        at[number] = -1;                         //@ ring
        plan(stove);
      }
    }
    return rings;
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts while the stove is off', js: flaw([' || !this.on[a.stove]', '']) },
    { name: 'Reads the clock on the wall', js: flaw(['this.alarms = [];', 'this.alarms = []; this.now = 0; this.off = Array(stoves).fill(0);'], ['turn(stove) {', 'turn(stove) { if (this.on[stove]) this.off[stove] = this.now;'], ['left: seconds }', 'left: seconds + (this.on[stove] ? 0 : this.now - this.off[stove]) }'], ['const rings = [];', 'const rings = [];\n    this.now += seconds;']) },
    { name: 'Begins again after each pause', js: flaw(['turn(stove) {', 'turn(stove) { if (!this.on[stove]) for (const a of this.alarms) if (a.stove === stove && a.left > 0) a.left = a.full;'], ['left: seconds }', 'left: seconds, full: seconds }']) },
    { name: 'Names them by number', js: flaw(['a.left - b.left || ', '']) },
    { name: 'Names them stove by stove', js: flaw(['a.left - b.left || a.number', 'a.left - b.left || a.stove - b.stove || a.number']) },
    { name: 'Rings only one alarm of each stove', js: flaw(['const rings = [];', 'const rings = [], rang = new Map();\n    for (const a of this.alarms) if (a.left > 0 && this.on[a.stove] && !(rang.get(a.stove)?.left <= a.left)) rang.set(a.stove, a);'], ['a.left = Math.max(0, a.left - seconds);', 'a.left = rang.get(a.stove) === a ? Math.max(0, a.left - seconds) : Math.max(1, a.left - seconds);'], ['if (a.left <= seconds)', 'if (a.left <= seconds && rang.get(a.stove) === a)']) },
    { name: 'Leaves out the last second', js: flaw(['if (a.left <= seconds) rings.push({ ...a });\n      a.left = Math.max(0, a.left - seconds);', 'if (a.left < seconds) { rings.push({ ...a }); a.left = 0; }\n      else a.left = Math.max(0.5, a.left - seconds);']) },
    { name: 'Gives a free number again', js: flaw(['this.alarms[number].left = 0;', 'this.alarms = this.alarms.filter((a) => a.number !== number);']) },
  ],
  mistakes: [
    { title: 'Letting the time of a pause count', text: 'The second in which an alarm rings is not fixed when it is set. Every pause of its stove moves it back. What stays the same is the number on the clock of the stove, so keep that one.', wrong: 'Counts while the stove is off', shows: { stoves: 1, calls: [['turn', 0], ['set', 0, 4], ['later', 1], ['turn', 0], ['later', 5], ['turn', 0], ['later', 3]] } },
    { title: 'Reading the wrong clock', text: 'If an alarm is set while its stove is off, the clock of the stove still shows the second in which it was turned off. Taking the present second instead adds the whole pause so far to the alarm.', wrong: 'Reads the clock on the wall', shows: { stoves: 1, calls: [['turn', 0], ['later', 2], ['turn', 0], ['later', 3], ['set', 0, 4], ['turn', 0], ['later', 4]] } },
    { title: 'Stopping after the first alarm of a stove', text: 'When the next alarm of a stove has rung, the one behind it may be due in the same call. So put it into the heap at once and go on until nothing in there is due any more.', wrong: 'Rings only one alarm of each stove', shows: { stoves: 1, calls: [['turn', 0], ['set', 0, 2], ['set', 0, 3], ['later', 9]] } },
    { title: 'Collecting by number', text: 'Going through the alarms from 0 on finds all that ring, but in the wrong order. They have to be sorted by the time that was left, and by number only if that is equal.', wrong: 'Names them by number', shows: { stoves: 1, calls: [['turn', 0], ['set', 0, 6], ['set', 0, 2], ['later', 8]] } },
  ],
  questions: [
    { q: 'And if there really are a million alarms?', a: 'Nothing changes but the memory. A heap with a million entries has 20 levels, so a new alarm takes at most 20 comparisons. Calling one off or turning a stove on does not depend on the number of alarms that are waiting.' },
    { q: 'Why may old entries stay in the heap for all?', a: 'Each one can be tested when it comes out: is the alarm still set, is its stove on, and does the second still fit? A call adds at most one entry, and a ringing alarm one more. So there are never more than 400,000 of them.' },
    { q: 'Could I do without a heap?', a: 'Operating systems often use wheels, like the hands of a clock. Alarms for the next minute lie in 60 lists, one for each second, later ones in lists for whole minutes. Each list is spread over the finer wheel when its time has come. That takes constant time, but every second has to be visited.' },
    { q: 'What if a stove can also run at half the speed?', a: 'Then only the way from the clock of the stove to the second on the wall changes. The order of the alarms on one stove stays the same at any speed. So you work out one new entry when the speed changes.' },
    { q: 'How do I ask how many seconds an alarm has left?', a: 'Take the number at which it rings and subtract what the clock of its stove shows now. Both are at hand, so this takes constant time, also during a pause.' },
  ],
  related: ['queue-with-changing-priorities', 'which-server-takes-the-task', 'waiting-room-with-urgent-cases', 'calls-in-the-last-minutes', 'doorbell-that-stays-quiet-for-a-while'],
}
