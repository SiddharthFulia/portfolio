const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const names = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))

// An order in which the numbers can really leave a stack
function play(r, enter, share) {
  const stack = [], leave = []
  for (const x of enter) {
    stack.push(x)
    while (stack.length && r.chance(share)) leave.push(stack.pop())
  }
  return [...leave, ...stack.reverse()]
}

export default {
  rank: 255,
  title: 'Can this be the order of leaving a stack',
  known: ['stack permutation'],
  also: ['validate stack sequences', 'push and pop sequence', 'railway switching'],
  level: 'medium',
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'Wagons roll into a siding that is closed at one end. Can they come out again in the order that the station wants?',

  task: [
    'A siding is a piece of track with only one open end. Wagons roll in one after the other in the order `enter`. At any moment, also before all have arrived, the wagon nearest to the open end may roll out and leave for good.',
    'The station wishes for an order `leave`. Return `true` if the wagons can roll out in exactly this order, otherwise `false`. Both lists hold the same numbers, each once.',
  ],
  call: {
    name: 'canLeave',
    takes: {
      enter: { type: 'int[]', label: 'Order of arriving', min: 1, max: 100000, least: 1, upTo: 50000, most: 8 },
      leave: { type: 'int[]', label: 'Order of leaving', min: 1, max: 100000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'bool',
    valid({ enter, leave }) {
      const all = new Set(enter)
      if (all.size !== enter.length) return 'Order of arriving: every number may stand there only once.'
      if (leave.length !== enter.length || new Set(leave).size !== leave.length || leave.some((x) => !all.has(x))) return 'Both orders need the same numbers, each once.'
    },
  },
  examples: [
    { in: { enter: [4, 7, 1, 9, 3], leave: [7, 9, 1, 3, 4] }, out: true, why: '4 and 7 roll in, 7 out. 1 and 9 roll in, 9 out, 1 out. 3 rolls in and out. At last 4 leaves, which was at the closed end all the time.' },
    { in: { enter: [2, 5, 8, 6], leave: [8, 2, 5, 6] }, out: false, why: 'When the 8 leaves, 2 and 5 are both inside, and the 5 stands nearer to the open end. So the 2 cannot leave before it.' },
    { in: { enter: [5, 1, 8], leave: [5, 1, 8] }, out: true, why: 'Each wagon rolls out again before the next one comes.' },
  ],
  limits: [
    { is: '1 to 50,000 wagons', so: 'Looking over the whole siding for each wagon that leaves can add up to more than a billion steps.' },
    { is: 'Numbers from 1 to 100,000, all different', so: 'A number names exactly one wagon. Its size says nothing about the order.' },
  ],
  hints: [
    'Take the first wagon that has to leave. Which wagons must have arrived by then, and what do you know about their order inside?',
    'Suppose the wagon at the open end is just the one that has to leave next. Is there any reason to let it wait?',
    'There is none: whatever arrives now would stand in its way. So play the arrivals one by one, and let wagons roll out as long as the right one is at the open end.',
  ],
  asks: {
    views: { enter: { type: 'row', label: 'order of arriving', index: false }, siding: { type: 'stack', label: 'siding, open on the right' }, out: { type: 'row', label: 'rolled out so far', index: false } },
    *steps({ enter, leave }) {
      const draw = (say, siding, out, tone = {}, other = {}, vars = {}) => ({ say, vars, enter: { cells: enter, tone: { gone: range(0, siding.length + out.length) } }, siding: { cells: siding, tone }, out: { cells: out, tone: other } })
      yield draw('Five wagons arrive in the order 4, 7, 1, 9, 3. They are to leave in the order 7, 9, 1, 3, 4.', [], [])
      yield draw('4 and 7 roll in. The 7 is nearest to the open end and may leave at once.', [4, 7], [], { good: [1] })
      yield draw('1 and 9 follow. Now 9 can leave, and after it the 1.', [4, 1, 9], [7], { good: [2] })
      yield draw('The 4 could not leave now. It stands behind the other two.', [4, 1, 9], [7], { bad: [0] })
      yield draw('A wagon that is out does not come back. At last the 3 rolls in and out, then the 4.', [4, 3], [7, 9, 1], { good: [1] })
      yield draw('This is just the order that was wished for, so the answer is true. One possible way is enough.', [], leave, {}, { good: range(0, 5) }, { answer: true })
    },
  },
  cases: [
    { name: 'A single wagon', in: { enter: [100000], leave: [100000] } },
    { name: 'All in, then all out', in: { enter: [3, 8, 2, 7], leave: [7, 2, 8, 3] } },
    { name: 'The last one first, then 1 and 2', in: { enter: [1, 2, 3], leave: [3, 1, 2] } },
    { name: 'The first arrival leaves last', in: { enter: [9, 2, 4, 6, 1], leave: [2, 4, 6, 1, 9] } },
    { name: 'A jump over wagons that are out', in: { enter: [1, 2, 3, 4], leave: [2, 3, 4, 1] } },
    { name: 'Only the last two are swapped', in: { enter: [1, 2, 3, 4, 5], leave: [2, 5, 4, 1, 3] } },
    { name: 'Two trains one after the other', in: { enter: [1, 2, 3, 4, 5, 6], leave: [3, 2, 1, 6, 5, 4] } },
    { name: 'The blocked one is far down', in: { enter: [6, 5, 4, 3, 2, 1], leave: [3, 2, 1, 5, 6, 4] } },
    { name: 'Two that have to change places', in: { enter: [7, 3], leave: [3, 7] } },
  ],
  large: [1000, 50000],
  random(r, n = r.int(1, 7)) {
    const enter = r.shuffle(range(1, n + 1)), leave = play(r, enter, n > 7 ? 0.49 : 0.4)
    if (n > 2 && r.chance(0.6)) { const i = r.int(0, n - 1), j = n > 7 ? Math.min(n - 1, i + 2) : r.int(0, n - 1); [leave[i], leave[j]] = [leave[j], leave[i]] }
    return { enter, leave }
  },
  worst: (n) => ({ enter: range(1, n + 1), leave: range(1, n + 1).reverse() }),

  approaches: [
    {
      id: 'look-who-is-in-the-way',
      name: 'Look who stands in the way',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each wagon that leaves, all that arrived after it are looked at, although most of them may be gone for a long time.',
      idea: [
        'Go through the wished order. For each wagon, let as many roll in as needed until it is inside. Then look at all wagons that rolled in after it. Each of them must be gone already, because they stand between it and the open end.',
        'If one of them is still there, the order is impossible. If this never happens, it is possible.',
      ],
      right: 'A wagon can leave exactly when everything between it and the open end is gone. Letting in no more wagons than needed is best: one more would only be one more in the way. So if somebody is in the way even then, no other timing helps.',
      use: 'To understand the question. It follows the story word by word and needs nothing but a list of marks.',
      views: { enter: { type: 'row', label: 'in the order of arriving' }, leave: { type: 'row', label: 'wished order' } },
      *steps({ enter, leave }) {
        const n = enter.length, gone = Array(n).fill(false), out = () => range(0, n).filter((i) => gone[i])
        let inside = 0
        const draw = (at, say, i, tone = {}, other = {}) => ({ at, say, vars: { inside }, enter: { cells: enter, tone: { gone: out(), ...tone } }, leave: { cells: leave, tone: { gone: range(0, i), now: i < n ? [i] : [], ...other } } })
        yield draw('begin', 'Each wagon that should leave must be the last one inside. So look at each in turn: does anybody stand in its way?', 0, {}, { now: [] })
        for (let i = 0; i < n; i++) {
          const wagon = leave[i], place = enter.indexOf(wagon), before = inside
          inside = Math.max(inside, place + 1)
          yield draw('enter', inside > before + 1 ? `${wagon} should leave. For that ${names(enter.slice(before, inside))} have to roll in first.` : inside > before ? `${wagon} should leave. It is the next to arrive, so let it roll in.` : `${wagon} should leave. It rolled in earlier, as number ${place + 1}.`, i, { good: range(before, inside).filter((q) => q !== place), now: [place] })
          const block = range(place + 1, inside).find((q) => !gone[q])
          if (block !== undefined) {
            yield draw('blocked', `${enter[block]} came after ${wagon} and is still inside, so it stands in the way. The answer is false.`, i, { now: [place], bad: [block] }, { now: [], bad: [i] })
            return false
          }
          gone[place] = true
          yield draw('out', place + 1 === inside ? `Nobody rolled in after ${wagon}, so it is at the open end and leaves.` : `All that rolled in after ${wagon} are gone. The way is free, and it leaves.`, i, { good: [place] }, { now: [], good: [i] })
        }
        yield draw('end', 'Every wagon could leave when it was its turn. The answer is true.', n, {}, { good: range(0, n) })
        return true
      },
      code: {
        python: `
def can_leave(enter, leave):
    place = {wagon: i for i, wagon in enumerate(enter)}   #@ begin
    gone = [False] * len(enter)                  #@ begin
    inside = 0                                   #@ begin
    for wagon in leave:
        at = place[wagon]                        #@ enter
        inside = max(inside, at + 1)             #@ enter
        for other in range(at + 1, inside):      #@ blocked
            if not gone[other]:                  #@ blocked
                return False                     #@ blocked
        gone[at] = True                          #@ out
    return True                                  #@ end
`,
        js: `
function canLeave(enter, leave) {
  const place = new Map(enter.map((wagon, i) => [wagon, i]));   //@ begin
  const gone = Array(enter.length).fill(false);  //@ begin
  let inside = 0;                                //@ begin
  for (const wagon of leave) {
    const at = place.get(wagon);                 //@ enter
    inside = Math.max(inside, at + 1);           //@ enter
    for (let other = at + 1; other < inside; other++) {   //@ blocked
      if (!gone[other]) return false;            //@ blocked
    }
    gone[at] = true;                             //@ out
  }
  return true;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canLeave(int[] enter, int[] leave) {
    Map<Integer, Integer> place = new HashMap<>();   //@ begin
    for (int i = 0; i < enter.length; i++) place.put(enter[i], i);   //@ begin
    boolean[] gone = new boolean[enter.length];  //@ begin
    int inside = 0;                              //@ begin
    for (int wagon : leave) {
      int at = place.get(wagon);                 //@ enter
      inside = Math.max(inside, at + 1);         //@ enter
      for (int other = at + 1; other < inside; other++) {   //@ blocked
        if (!gone[other]) return false;          //@ blocked
      }
      gone[at] = true;                           //@ out
    }
    return true;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

bool canLeave(vector<int> enter, vector<int> leave) {
  unordered_map<int, int> place;                 //@ begin
  for (int i = 0; i < (int)enter.size(); i++) place[enter[i]] = i;   //@ begin
  vector<bool> gone(enter.size());               //@ begin
  int inside = 0;                                //@ begin
  for (int wagon : leave) {
    int at = place[wagon];                       //@ enter
    inside = max(inside, at + 1);                //@ enter
    for (int other = at + 1; other < inside; other++) {   //@ blocked
      if (!gone[other]) return false;            //@ blocked
    }
    gone[at] = true;                             //@ out
  }
  return true;                                   //@ end
}
`,
      },
    },
    {
      id: 'three-in-a-forbidden-order',
      name: 'Look for three in a forbidden order',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each wagon in the middle, all that leave later are looked at. Of those that left earlier only the latest arrival counts, and that is one number to carry along.',
      idea: [
        'Give each wagon its number of arrival and write these numbers down in the order of leaving. Now look only at this row of numbers.',
        'Suppose a high number left first, and later come two lower ones, a small one and after it a larger one. When the first one left, both others were inside, the larger one nearer to the open end. So the small one cannot leave before it.',
        'For each place take the highest number before it as the first of the three, and search behind it for a number between the two.',
      ],
      right: 'Such three make the order impossible, as shown. The other way round: if an order is impossible, some wagon b is blocked by a wagon c that arrived later and is still inside. c is only inside because somebody who arrived even later has already left, call it a. Then a leaves first, b second, c third, and their numbers are high, low, middle. So the order is possible exactly when there are no such three.',
      use: 'When you want to know why an order is impossible: the three wagons are the proof. The same pattern tells which lists a single stack can sort: there the sorted list is the order of leaving.',
      views: { leave: { type: 'row', label: 'wished order' }, came: { type: 'row', label: 'their numbers of arrival', index: false } },
      *steps({ enter, leave }) {
        const n = enter.length, came = leave.map((x) => enter.indexOf(x) + 1)
        let high = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { high }, leave: { cells: leave, tone }, came: { cells: came, tone } })
        yield draw('begin', `Below each wagon stands its number of arrival, ${came[0]} for the ${leave[0]}. We look for three of them: high, then low, then one in between.`)
        for (let i = 0; i < n; i++) {
          const first = came.indexOf(high)
          if (high > came[i] + 1) {
            const third = range(i + 1, n).find((j) => came[j] > came[i] && came[j] < high)
            if (third !== undefined) {
              yield draw('found', `${high}, ${came[i]}, ${came[third]}: when ${leave[first]} left, ${leave[i]} and ${leave[third]} were inside, ${leave[third]} nearer to the open end. The answer is false.`, { pair: [first], now: [i], bad: [third] })
              return false
            }
            yield draw('search', `Number ${came[i]} leaves after number ${high}. ${i + 1 < n ? 'Behind it there is nothing in between' : 'Nothing comes behind it'}, so all between them left earlier.`, { pair: [first], now: [i], gone: range(i + 1, n) })
          } else if (high > came[i]) {
            yield draw('search', `Number ${came[i]} leaves after number ${high}. No number fits between these two.`, { pair: [first], now: [i] })
          } else {
            yield draw('high', `Number ${came[i]} is higher than all before it, so it can only be the first of three.`, { good: [i] })
          }
          high = Math.max(high, came[i])
        }
        yield draw('end', 'There are no three in the order high, low, middle. The answer is true.', { good: range(0, n) })
        return true
      },
      code: {
        python: `
def can_leave(enter, leave):
    place = {wagon: i for i, wagon in enumerate(enter, 1)}   #@ begin
    came = [place[wagon] for wagon in leave]     #@ begin
    high = 0                                     #@ begin
    for i, low in enumerate(came):
        if low < high:                           #@ search
            for middle in came[i + 1:]:          #@ search
                if low < middle < high:          #@ found
                    return False                 #@ found
        high = max(high, low)                    #@ high
    return True                                  #@ end
`,
        js: `
function canLeave(enter, leave) {
  const place = new Map(enter.map((wagon, i) => [wagon, i + 1]));   //@ begin
  const came = leave.map((wagon) => place.get(wagon));   //@ begin
  let high = 0;                                  //@ begin
  for (let i = 0; i < came.length; i++) {
    const low = came[i];
    for (let j = i + 1; low < high && j < came.length; j++) {   //@ search
      const middle = came[j];                    //@ search
      if (low < middle && middle < high) return false;   //@ found
    }
    high = Math.max(high, low);                  //@ high
  }
  return true;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canLeave(int[] enter, int[] leave) {
    Map<Integer, Integer> place = new HashMap<>();   //@ begin
    for (int wagon : enter) place.put(wagon, place.size() + 1);   //@ begin
    int[] came = new int[leave.length];          //@ begin
    for (int i = 0; i < leave.length; i++) came[i] = place.get(leave[i]);   //@ begin
    int high = 0;                                //@ begin
    for (int i = 0; i < came.length; i++) {
      int low = came[i];
      for (int j = i + 1; low < high && j < came.length; j++) {   //@ search
        int middle = came[j];                    //@ search
        if (low < middle && middle < high) return false;   //@ found
      }
      high = Math.max(high, low);                //@ high
    }
    return true;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

bool canLeave(vector<int> enter, vector<int> leave) {
  unordered_map<int, int> place;                 //@ begin
  for (int i = 0; i < (int)enter.size(); i++) place[enter[i]] = i + 1;   //@ begin
  vector<int> came;                              //@ begin
  for (int wagon : leave) came.push_back(place[wagon]);   //@ begin
  int high = 0;                                  //@ begin
  for (size_t i = 0; i < came.size(); i++) {
    int low = came[i];
    for (size_t j = i + 1; low < high && j < came.size(); j++) {   //@ search
      int middle = came[j];                      //@ search
      if (low < middle && middle < high) return false;   //@ found
    }
    high = max(high, low);                       //@ high
  }
  return true;                                   //@ end
}
`,
      },
    },
    {
      id: 'play-it-with-a-stack',
      name: 'Play it with a stack',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each wagon rolls in once and out at most once. The inner loop only runs when a wagon leaves, so all its rounds together are at most n.',
      idea: [
        'The siding is a stack. Let the wagons roll in one by one, and keep a finger on the next one that should leave.',
        'After each arrival look at the open end. If the wagon there is the one under the finger, let it out and move the finger on. Repeat this as long as it fits.',
        'When all have arrived, nobody else can come. If the siding is empty, the order was possible, otherwise not.',
      ],
      right: 'If the wagon at the open end is the next one in the wished order, it has to leave now. Any wagon that rolled in before would stand in its way and would have to leave earlier, against the wish. And if another wagon stands there, waiting is the only thing left to do. So at no moment is there a real choice, and playing it once decides the question.',
      use: 'Always. The two other ways explain the answer, this one finds it in a single walk.',
      views: { enter: { type: 'row', label: 'order of arriving', index: false }, siding: { type: 'stack', label: 'siding' }, leave: { type: 'row', label: 'wished order', index: false } },
      *steps({ enter, leave }) {
        const siding = [], n = enter.length
        let next = 0
        const draw = (at, say, i, tone = {}, other) => ({ at, say, vars: { next: leave[next] ?? 'none' }, enter: { cells: enter, tone: { gone: range(0, i), now: i < n ? [i] : [] } }, siding: { cells: siding, tone }, leave: { cells: leave, at: next < n ? { next } : {}, tone: { kept: range(0, next), ...other } } })
        const top = () => [siding.length - 1]
        yield { ...draw('begin', `Play it through: let wagons roll in until the one that should leave stands at the open end. First that is ${leave[0]}.`, 0), enter: { cells: enter } }
        for (const [i, wagon] of enter.entries()) {
          siding.push(wagon)
          yield draw('enter', wagon === leave[next] ? `${wagon} rolls in. It is just the one that should leave next.` : `${wagon} rolls in. But ${leave[next]} should leave next, so it has to stay for now.`, i, { [wagon === leave[next] ? 'good' : 'now']: top() })
          for (let first = true; siding.length && siding.at(-1) === leave[next]; first = false) {
            yield draw('out', first ? `The top is ${wagon}. Let it out and move the finger on.${next ? '' : ' Waiting could only put something in its way.'}` : `Now ${siding.at(-1)} is at the open end, and it is its turn. Out as well.`, i, { good: top() }, { good: [next] })
            siding.pop()
            next++
          }
        }
        yield draw('end', siding.length ? `All have arrived, but ${siding.at(-1)} stands at the open end while ${leave[next]} should leave. The answer is false.` : 'All have arrived and the siding is empty. The answer is true.', n, siding.length ? { bad: top() } : {})
        return !siding.length
      },
      code: {
        python: `
def can_leave(enter, leave):
    siding = []                                  #@ begin
    next_out = 0                                 #@ begin
    for wagon in enter:
        siding.append(wagon)                     #@ enter
        while siding and siding[-1] == leave[next_out]:   #@ out
            siding.pop()                         #@ out
            next_out += 1                        #@ out
    return not siding                            #@ end
`,
        js: `
function canLeave(enter, leave) {
  const siding = [];                             //@ begin
  let next = 0;                                  //@ begin
  for (const wagon of enter) {
    siding.push(wagon);                          //@ enter
    while (siding.length && siding.at(-1) === leave[next]) {   //@ out
      siding.pop();                              //@ out
      next++;                                    //@ out
    }
  }
  return siding.length === 0;                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canLeave(int[] enter, int[] leave) {
    Deque<Integer> siding = new ArrayDeque<>();   //@ begin
    int next = 0;                                //@ begin
    for (int wagon : enter) {
      siding.push(wagon);                        //@ enter
      while (!siding.isEmpty() && siding.peek() == leave[next]) {   //@ out
        siding.pop();                            //@ out
        next++;                                  //@ out
      }
    }
    return siding.isEmpty();                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool canLeave(vector<int> enter, vector<int> leave) {
  vector<int> siding;                            //@ begin
  size_t next = 0;                               //@ begin
  for (int wagon : enter) {
    siding.push_back(wagon);                     //@ enter
    while (!siding.empty() && siding.back() == leave[next]) {   //@ out
      siding.pop_back();                         //@ out
      next++;                                    //@ out
    }
  }
  return siding.empty();                         //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets at most one wagon out after each arrival',
      js: `
function canLeave(enter, leave) {
  const siding = [];
  let next = 0;
  for (const wagon of enter) {
    siding.push(wagon);
    if (siding.at(-1) === leave[next]) { siding.pop(); next++; }
  }
  while (siding.length && siding.at(-1) === leave[next]) { siding.pop(); next++; }
  return siding.length === 0;
}
`,
    },
    {
      name: 'Knows only the same order and the reversed one',
      js: `
function canLeave(enter, leave) {
  const back = [...enter].reverse();
  return leave.every((x, i) => x === enter[i]) || leave.every((x, i) => x === back[i]);
}
`,
    },
    {
      name: 'Forgets that wagons in between may have left before',
      js: `
function canLeave(enter, leave) {
  const place = new Map(enter.map((x, i) => [x, i]));
  return leave.every((x, i) => !i || place.get(x) >= place.get(leave[i - 1]) - 1);
}
`,
    },
    {
      name: 'Takes wagons out from behind others',
      js: `
function canLeave(enter, leave) {
  const inside = new Set();
  let i = 0;
  for (const wagon of leave) {
    while (i < enter.length && !inside.has(wagon)) inside.add(enter[i++]);
    if (!inside.delete(wagon)) return false;
  }
  return true;
}
`,
    },
  ],
  mistakes: [
    { title: 'Letting out only one at a time', text: 'After one wagon has left, the next one at the open end may be due as well. An `if` misses it, and a new arrival then stands in its way. It has to be a `while`.', wrong: 'Lets at most one wagon out after each arrival', shows: { enter: [1, 2, 3], leave: [2, 1, 3] } },
    { title: 'Thinking that a stack always reverses', text: 'That is only true if all roll in before the first one leaves. Here wagons may leave in between, so many more orders are possible: 5 of the 6 orders of three wagons.', wrong: 'Knows only the same order and the reversed one', shows: { enter: [1, 2, 3], leave: [2, 1, 3] } },
    { title: 'Looking only at two that leave one after the other', text: 'A jump back over several wagons is fine when those in between are gone already. Here the 1 leaves right after the 4, because 2 and 3 left before.', wrong: 'Forgets that wagons in between may have left before', shows: { enter: [1, 2, 3, 4], leave: [2, 3, 4, 1] } },
    { title: 'Only checking whether a wagon is inside', text: 'Being inside is not enough. It has to stand at the open end, otherwise it cannot pass the others. A set of all that are inside forgets their order.', wrong: 'Takes wagons out from behind others', shows: { enter: [1, 2, 3], leave: [3, 1, 2] } },
  ],
  questions: [
    { q: 'How many orders of n wagons are possible?', a: 'The Catalan numbers: 1, 2, 5, 14, 42 for one to five wagons. They also count the valid rows of n pairs of brackets, because each way to play is such a row: a bracket opens when a wagon rolls in and closes when it leaves.' },
    { q: 'What if a number may occur twice?', a: 'Then the way with the stack can fail too. Enter 4, 1, 4, 2 and leave 4, 2, 1, 4: it lets the first 4 out at once and gets stuck, but the second 4 could have left first. The other two ways need one place for each number anyway.' },
    { q: 'Can the stack be saved?', a: 'Yes, if you may write into the list `enter`. Its front part holds the wagons that are inside, and a second place says how many there are. Arrivals are read further back, so nothing is written over too early.' },
    { q: 'How do I list the moves that lead to the order?', a: 'Write down “in” at each arrival and “out” at each round of the inner loop. This list is the only possible one, because the stack never leaves you a choice.' },
    { q: 'What would a siding with two open ends change?', a: 'Then wagons could leave at the other end too, and the first arrival could go first. If they may roll in at one end only, that is a deque with one closed way in, and more orders become possible, but still not all.' },
  ],
}
