const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// The calls of a log as bars: [from, to, function], how deep each one lies, and the line in which it begins
function barsOf({ calls, times }) {
  const bars = [], row = [], open = [], begins = []
  calls.forEach((c, i) => {
    if (c > 0) { row.push(open.length); open.push(bars.length); begins.push(i); bars.push([times[i], times[i], c]) } else bars[open.pop()][1] = times[i]
  })
  return { bars, row, begins, deep: Math.max(...row) + 1 }
}

// A log of n lines. `up` is the chance that the next line begins a call, where both are possible.
function log(r, n, functions, gap, up) {
  const calls = [], times = [], open = []
  let now = r.int(0, gap)
  for (let i = 0; i < n; i++) {
    if (!open.length || (open.length < n - i && r.chance(up(i)))) { calls.push(r.int(1, functions)); open.push(calls.at(-1)) } else calls.push(-open.pop())
    times.push(now)
    now += r.int(0, gap)
  }
  return { functions, calls, times }
}
const nest = (n, functions, gap) => {
  const deep = Math.floor(n / 2), down = range(0, deep).map((i) => (i % functions) + 1)
  return { functions, calls: [...down, ...down.map((_, i) => -down[deep - 1 - i])], times: range(0, 2 * deep).map((i) => i * gap) }
}

export default {
  rank: 10010,
  title: 'Time spent in each function',
  also: ['exclusive time of functions', 'profiler self time', 'self time from a call log'],
  level: 'medium',
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'A log says when functions begin and end. Find how long each one was running itself, without those it called.',

  task: [
    'A slow program writes a log. Each time one of its functions begins or ends, it adds a line with the time in milliseconds. A function can call another one, or itself. Then it waits until that call is over and goes on afterwards.',
    'The functions have the numbers from 1 to `functions`. Line i says in `calls[i]` what happened: `2` means that function 2 begins, `-2` that it ends. `times[i]` is the moment. The lines are in order, and every call that begins also ends.',
    'Return a list with the time that each function was running itself, function 1 first. The time in which it waits for a call does not count. When a function is called several times, all of these times are added up. One that was never called gets 0.',
  ],
  call: {
    name: 'ownTimes',
    takes: {
      functions: { type: 'int', label: 'How many functions', min: 1, max: 1000, most: 4 },
      calls: { type: 'int[]', label: 'Begins (2) or ends (-2)', min: -1000, max: 1000, least: 2, upTo: 200000, most: 8 },
      times: { type: 'int[]', label: 'Time of each line', min: 0, max: 1000000000, least: 2, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ functions, calls, times }) => {
      if (calls.length !== times.length) return 'Each line of the log needs a time, so both lists have the same length.'
      const open = []
      for (const [i, c] of calls.entries()) {
        if (!c || Math.abs(c) > functions) return `There is no function ${Math.abs(c)}.`
        if (i && times[i] < times[i - 1]) return 'The times of a log never go back.'
        if (c > 0) open.push(c)
        else if (open.pop() !== -c) return `In line ${i}, counted from 0, function ${-c} ends, but it is not the one that was called last.`
      }
      return open.length ? `Function ${open.at(-1)} never ends.` : undefined
    },
  },
  examples: [
    { in: { functions: 3, calls: [1, 2, 3, -3, -2, 2, -2, -1], times: [0, 2, 5, 6, 8, 11, 12, 15] }, out: [8, 6, 1], why: 'Function 1 runs from 0 to 2, from 8 to 11 and from 12 to 15. Function 2 runs from 2 to 5, from 6 to 8 and from 11 to 12. Function 3 runs only from 5 to 6.' },
    { in: { functions: 1, calls: [1, 1, -1, -1], times: [3, 5, 9, 10] }, out: [7], why: 'The function calls itself at 5. The outer call runs for 2 + 1 ms, the inner one for 4 ms, and both belong to function 1.' },
    { in: { functions: 3, calls: [2, -2, 1, -1], times: [0, 4, 6, 7] }, out: [1, 4, 0], why: 'Between 4 and 6 nothing runs, so nobody gets this time. Function 3 was never called.' },
  ],
  limits: [
    { is: '2 to 200,000 lines', so: 'Up to 100,000 calls can be open at the same time. Following each one from its beginning to its end is then far too slow.' },
    { is: '1 to 1,000 functions', so: 'A function can be open many times at once, so one start time per function is not enough.' },
    { is: 'Times between 0 and 1,000,000,000', so: 'All answers together are never more than the last time minus the first, so they fit into 32 bits.' },
  ],
  hints: [
    'Take two lines of the log that follow each other. How many functions were running in the time between them?',
    'Only one was running, and all others that are open were waiting. Which of the open functions is it, seen by the order in which they were called?',
    'It is always the one that was called last. Keep the open functions so that this one is at hand, and give it the time up to the next line.',
  ],
  asks: {
    views: { log: { type: 'grid', label: 'the log' }, bars: { type: 'intervals', label: 'each call as a bar over the time' } },
    *steps(input) {
      const { calls, times } = input, { bars, row, deep } = barsOf(input), runs = (...list) => ({ bars: [...bars, ...list], row: [...row, ...list.map(() => deep)] })
      const draw = (say, cells, view, tone = {}) => ({ say, log: { rows: [calls, times], left: ['call', 'time'], tone: { now: cells.flatMap((c) => [[0, c], [1, c]]) } }, bars: { ...view, tone } })
      yield draw('Eight lines. The first says that function 1 begins at 0, the last that it ends at 15.', [0, 7], runs(), { now: [0] })
      yield draw('At 2 it calls function 2, and that one ends at 8. In between function 1 waits.', [1, 4], runs(), { pair: [0], now: [1] })
      yield draw('So these 6 ms do not count for function 1, although its bar goes on.', [1, 4], runs([2, 8, 'waits']), { pair: [0], bad: [4] })
      yield draw('Function 1 runs in the three times where nothing lies below its bar: 2 + 3 + 3 = 8 ms.', [0, 7], runs([0, 2, 1], [8, 11, 1], [12, 15, 1]), { now: [0], good: [4, 5, 6] })
      yield draw('Function 2 is called twice. Both calls are added up: 3 + 2 and 1 make 6 ms.', [1, 4, 5, 6], runs([2, 5, 2], [6, 8, 2], [11, 12, 2]), { now: [1, 3], good: [4, 5, 6] })
      yield draw('Function 3 has 1 ms, so the answer is 8, 6, 1. Together that is the whole time from 0 to 15.', [2, 3], runs([5, 6, 3]), { now: [2], good: [4] })
    },
  },
  hidden: [
    { name: 'One call', in: { functions: 1, calls: [1, -1], times: [4, 9] }, breaks: 'Taking the last time for the answer. The log begins at 4 and not at 0, so the function ran for 5 ms.' },
    { name: 'Three calls inside each other', in: { functions: 3, calls: [1, 2, 3, -3, -2, -1], times: [0, 1, 3, 7, 8, 10] }, breaks: 'Taking the time of a call away from everybody who waits. Function 1 then loses the 4 ms of function 3 twice.', catches: ['Takes a call away from all who wait', 'Counts the waiting too'] },
    { name: 'A function that calls itself', in: { functions: 2, calls: [2, 2, 2, -2, -2, -2], times: [0, 2, 3, 5, 9, 10] }, breaks: 'One start time for each function. The second call writes over the start of the first one, which is still open.', catches: ['Keeps one start time for each function', 'Counts the waiting too'] },
    { name: 'A function that is called back', in: { functions: 2, calls: [1, 2, 1, -1, -2, -1], times: [0, 4, 5, 7, 8, 9] }, breaks: 'The same mistake with another function in between: 1 calls 2, and 2 calls 1 again.', catches: ['Keeps one start time for each function'] },
    { name: 'A long wait at the beginning', in: { functions: 2, calls: [1, 2, -2, -1], times: [0, 20, 21, 22] }, breaks: 'Giving the time before a line to the function in that line. Before 2 begins, it was 1 that ran for 20 ms.', catches: ['Gives the time to the function of the next line'] },
    { name: 'Nothing runs for a while', in: { functions: 2, calls: [1, -1, 2, -2, 1, -1], times: [0, 1, 10, 12, 30, 33] }, breaks: 'Giving the time between two calls to the function that ended last. The stack is empty then, and nobody runs.', catches: ['Gives the idle time to the one that ended last'] },
    { name: 'Functions that are never called', in: { functions: 4, calls: [3, -3], times: [7, 8] }, breaks: 'An answer that only lists the functions of the log. All four need an entry, three of them a 0.' },
    { name: 'All at the same moment', in: { functions: 2, calls: [1, 2, -2, 2, -2, -1], times: [6, 6, 6, 6, 6, 6] }, breaks: 'Counting at least one millisecond for each call. Nothing took any time here.' },
    { name: 'Up to the last millisecond', in: { functions: 2, calls: [1, 2, -2, -1], times: [0, 1, 999999999, 1000000000] }, breaks: 'Going through the time one millisecond after the other. There are a billion of them, but only four lines.', catches: ['Counts the waiting too', 'Gives the time to the function of the next line'] },
    {
      name: 'Largest size, 100,000 calls deep', size: 200000, make: (r, n) => nest(n, 1000, 5000),
      want: ({ calls }) => { const deep = calls.length / 2; return range(0, 1000).map((f) => 10000 * Math.max(0, Math.ceil((deep - f) / 1000)) - (f === (deep - 1) % 1000 ? 5000 : 0)) },
      breaks: 'Following each call from its beginning to its end. The outer ones go through nearly the whole log.', catches: ['each-call-alone', 'Keeps one start time for each function'],
    },
    { name: 'Largest size, one call after the other', size: 200000, make: (r, n) => { const flat = log(r, 2 * (n >> 1) - 2, 1000, 4999, (i) => (i % 2 ? 0 : 1)), end = flat.times.at(-1); return { functions: 1000, calls: [1000, ...flat.calls, -1000], times: [0, ...flat.times, end + 1] } }, breaks: 'Adding the waiting to the function that calls. Function 1,000 calls all the others and does next to nothing itself.', catches: ['Counts the waiting too', 'Gives the time to the function of the next line'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every mistake with calls inside calls. Tens of thousands are open at the same time, many of the same function.', catches: ['each-call-alone', 'Keeps one start time for each function', 'Gives the time to the function of the next line'] },
  ],
  random: (r, n = 2 * r.int(1, 4)) => log(r, n - (n % 2), n > 8 ? 1000 : r.int(1, 3), n > 8 ? 4999 : 4, (i) => (n <= 8 ? 0.55 : i < n / 2 ? 0.7 : 0.3)),
  worst: (n) => nest(n, 3, 2),

  approaches: [
    {
      id: 'each-call-alone',
      name: 'Follow each call until it ends',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A call is followed through all lines up to its end. When 100,000 calls lie inside each other, that makes about 10 billion looks at a line. The answer is not counted as space.',
      idea: [
        'Take the calls one by one. Walk from the line where the call begins through the log until it ends, and count on the way how many calls are open below it.',
        'As long as none is open, the function runs itself, so this time is added to its answer. While one is open, it waits, and the time is passed over.',
      ],
      right: 'Going down by one call and coming back up changes the count by one each time, and the call itself ends when the count gets to zero. Between two lines nothing changes, so the function either runs for the whole of this time or waits for the whole of it. Each such piece is looked at once for every open call, and only the call without another one below takes it.',
      use: 'To find the time of a single call, or to check another solution on a short log.',
      views: { bars: { type: 'intervals', label: 'the calls, and in the last line who ran' }, own: { type: 'map', label: 'own time of each function' } },
      *steps(input) {
        const { functions, calls, times } = input, { bars, row, begins, deep } = barsOf(input), own = Array(functions).fill(0), ran = []
        const view = () => ({ bars: [...bars, ...ran], row: [...row, ...ran.map(() => deep)] }), pairs = () => own.map((x, f) => [f + 1, x])
        yield { at: 'begin', say: 'The bars are the calls. A bar that lies below another one was called by it.', vars: {}, bars: view(), own: { pairs: pairs() } }
        for (const [k, i] of begins.entries()) {
          const f = calls[i], parts = [], inside = bars.flatMap((_, q) => (q > k && begins[q] > i && bars[q][1] <= bars[k][1] && row[q] === row[k] + 1 && !bars.some((b, m) => m > k && m < q && row[m] <= row[k]) ? [q] : []))
          let depth = 1
          for (let j = i + 1; depth > 0; j++) { if (depth === 1) parts.push([times[j - 1], times[j], f]); depth += calls[j] > 0 ? 1 : -1 }
          const sum = parts.reduce((a, [x, y]) => a + y - x, 0), from = ran.push(...parts) - parts.length
          own[f - 1] += sum
          yield {
            at: 'walk', say: `Function ${f} from ${bars[k][0]} to ${bars[k][1]}: ${parts.length === 1 ? `it calls nobody and runs for ${sum} ms` : `without the waiting ${parts.map(([x, y]) => y - x).join(' + ')} = ${sum} ms`}${own[f - 1] > sum ? `, ${own[f - 1]} ms with the calls before` : ''}.`,
            vars: { i, sum }, bars: { ...view(), tone: { now: [k], bad: inside, kept: range(0, from).map((q) => bars.length + q), good: parts.map((_, q) => bars.length + from + q) } }, own: { pairs: pairs(), tone: { good: [f] } },
          }
        }
        yield { at: 'done', say: 'Every call has been followed. In the last line no time was given twice.', vars: {}, bars: { ...view(), tone: { kept: ran.map((_, q) => bars.length + q) } }, own: { pairs: pairs() } }
        return own
      },
      code: {
        python: `
def own_times(functions, calls, times):
    own = [0] * functions                                   #@ begin
    for i, call in enumerate(calls):
        if call < 0:
            continue
        depth, j = 1, i + 1
        while depth > 0:                                    #@ walk
            if depth == 1:                                  #@ walk
                own[call - 1] += times[j] - times[j - 1]    #@ walk
            depth += 1 if calls[j] > 0 else -1              #@ walk
            j += 1                                          #@ walk
    return own                                              #@ done
`,
        js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0);                 //@ begin
  for (let i = 0; i < calls.length; i++) {
    if (calls[i] < 0) continue;
    let depth = 1;
    for (let j = i + 1; depth > 0; j++) {                   //@ walk
      if (depth === 1) {                                    //@ walk
        own[calls[i] - 1] += times[j] - times[j - 1];       //@ walk
      }
      depth += calls[j] > 0 ? 1 : -1;                       //@ walk
    }
  }
  return own;                                               //@ done
}
`,
        java: `
class Solution {
  static int[] ownTimes(int functions, int[] calls, int[] times) {
    int[] own = new int[functions];                         //@ begin
    for (int i = 0; i < calls.length; i++) {
      if (calls[i] < 0) continue;
      int depth = 1;
      for (int j = i + 1; depth > 0; j++) {                 //@ walk
        if (depth == 1) {                                   //@ walk
          own[calls[i] - 1] += times[j] - times[j - 1];     //@ walk
        }
        depth += calls[j] > 0 ? 1 : -1;                     //@ walk
      }
    }
    return own;                                             //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> ownTimes(int functions, const vector<int>& calls, const vector<int>& times) {
  vector<int> own(functions, 0);                            //@ begin
  for (int i = 0; i < (int)calls.size(); i++) {
    if (calls[i] < 0) continue;
    int depth = 1;
    for (int j = i + 1; depth > 0; j++) {                   //@ walk
      if (depth == 1) {                                     //@ walk
        own[calls[i] - 1] += times[j] - times[j - 1];       //@ walk
      }
      depth += calls[j] > 0 ? 1 : -1;                       //@ walk
    }
  }
  return own;                                               //@ done
}
`,
      },
    },
    {
      id: 'whole-minus-inner',
      name: 'Whole time, taken away from the caller',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each line of the log is read once. A call is put on the stack when it begins and taken off when it ends, and at its end two numbers change.',
      idea: [
        'The time from the beginning to the end of a call is easy to get: note the start on a stack and look at it again when the call ends. Calls end in the opposite order of their beginnings, so the right start always lies on top.',
        'This whole time is too much for the function that called, because it was waiting. So do two things when a call ends: add its whole time to its own function, and take the same time away from the caller, which now lies on top of the stack.',
      ],
      right: 'In the whole time of a call every millisecond is either its own or belongs to one of the calls it made directly, those inside included. Each of these is taken away exactly once, when it ends. What remains is the own time. An answer can be below 0 for a while, because the calls inside end before the caller does.',
      use: 'When you need the whole time of each call as well, for example to draw it as a bar.',
      views: { bars: { type: 'intervals', label: 'the calls over the time' }, open: { type: 'stack', label: 'open calls with their start' }, own: { type: 'map', label: 'whole times minus calls' } },
      *steps(input) {
        const { functions, calls, times } = input, { bars, row, begins } = barsOf(input), own = Array(functions).fill(0), open = []
        const pairs = () => own.map((x, f) => [f + 1, x]), started = (i) => begins.filter((b) => b <= i).length
        yield { at: 'begin', say: 'Nothing is open yet, and all functions begin with 0.', vars: {}, bars: { bars, row }, open: { cells: [] }, own: { pairs: pairs() } }
        for (const [i, c] of calls.entries()) {
          const view = (tone) => ({ bars, row, at: { now: times[i] }, tone: { pair: open.map((o) => o[2]), ...tone } }), cells = () => open.map(([f, t]) => `${f} at ${t}`)
          if (c > 0) {
            open.push([c, times[i], started(i) - 1])
            yield { at: 'starts', say: open.length > 1 ? `Function ${open.at(-2)[0]} calls ${c} at ${times[i]} and waits. The new start goes on top of the stack.` : `Function ${c} begins at ${times[i]}. Nobody called it, so its start lies alone on the stack.`, vars: { i }, bars: view({ now: [open.at(-1)[2]] }), open: { cells: cells(), tone: { now: [open.length - 1] } }, own: { pairs: pairs() } }
            continue
          }
          const [f, since, bar] = open.pop(), whole = times[i] - since, over = open.at(-1)
          own[f - 1] += whole
          if (over) own[over[0] - 1] -= whole
          yield { at: ['ends', ...(over ? ['caller'] : [])], say: `Function ${f} ran from ${since} to ${times[i]}, with its calls ${whole} ms. ${over ? `Add ${whole} to ${f}, and take ${whole} away from ${over[0]}, which waited.` : `Add them to ${f}. Nobody waited for it.`}`, vars: { i, whole }, bars: view({ good: [bar] }), open: { cells: cells() }, own: { pairs: pairs(), tone: { ...(over ? { bad: [over[0]] } : {}), good: [f] } } }
        }
        yield { at: 'done', say: 'All calls are over, and every wait has been taken away. These are the own times.', vars: {}, bars: { bars, row }, open: { cells: [] }, own: { pairs: pairs(), tone: { good: range(1, functions + 1) } } }
        return own
      },
      code: {
        python: `
def own_times(functions, calls, times):
    own, open_calls = [0] * functions, []           #@ begin
    for call, now in zip(calls, times):
        if call > 0:
            open_calls.append((call, now))          #@ starts
            continue
        who, since = open_calls.pop()               #@ ends
        whole = now - since                         #@ ends
        own[who - 1] += whole                       #@ ends
        if open_calls:
            own[open_calls[-1][0] - 1] -= whole     #@ caller
    return own                                      #@ done
`,
        js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), open = [];      //@ begin
  for (let i = 0; i < calls.length; i++) {
    if (calls[i] > 0) {
      open.push([calls[i], times[i]]);                      //@ starts
      continue;
    }
    const [who, since] = open.pop();                        //@ ends
    const whole = times[i] - since;                         //@ ends
    own[who - 1] += whole;                                  //@ ends
    if (open.length) own[open.at(-1)[0] - 1] -= whole;      //@ caller
  }
  return own;                                               //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] ownTimes(int functions, int[] calls, int[] times) {
    int[] own = new int[functions];                         //@ begin
    Deque<int[]> open = new ArrayDeque<>();                 //@ begin
    for (int i = 0; i < calls.length; i++) {
      if (calls[i] > 0) {
        open.push(new int[] {calls[i], times[i]});          //@ starts
        continue;
      }
      int[] ended = open.pop();                             //@ ends
      int whole = times[i] - ended[1];                      //@ ends
      own[ended[0] - 1] += whole;                           //@ ends
      if (!open.isEmpty()) own[open.peek()[0] - 1] -= whole;    //@ caller
    }
    return own;                                             //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> ownTimes(int functions, const vector<int>& calls, const vector<int>& times) {
  vector<int> own(functions, 0);                            //@ begin
  vector<pair<int, int>> open;                              //@ begin
  for (int i = 0; i < (int)calls.size(); i++) {
    if (calls[i] > 0) {
      open.push_back({calls[i], times[i]});                 //@ starts
      continue;
    }
    auto [who, since] = open.back();                        //@ ends
    open.pop_back();                                        //@ ends
    int whole = times[i] - since;                           //@ ends
    own[who - 1] += whole;                                  //@ ends
    if (!open.empty()) own[open.back().first - 1] -= whole; //@ caller
  }
  return own;                                               //@ done
}
`,
      },
    },
    {
      id: 'give-each-gap-away',
      name: 'Give each gap to the one on top',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each line one subtraction, one addition and one move on the stack. The stack holds only the numbers of the open functions.',
      idea: [
        'Do not look at the calls, look at the time between two lines of the log. In such a gap nothing begins and nothing ends, so one and the same function runs from its start to its end.',
        'Which one? The one that was called last and has not ended yet. All others wait, directly or through several calls, for this one. On a stack of the open functions it lies on top.',
        'So at each line first give the time since the line before to the top. Then change the stack: a beginning puts a function on it, an end takes the top away. If the stack is empty, nothing ran, and the gap belongs to nobody.',
      ],
      right: 'The gaps cut the whole time into pieces without holes and without overlaps, and each piece goes to one function at most. Just before a line is read, the stack holds exactly the calls that are open in the gap before it. A function that is not on top has called somebody who has not ended, so it waits. The one on top has called nobody who is still open, so it runs.',
      use: 'The usual way. It needs no start times, and it also works while the log is still being written.',
      views: { bars: { type: 'intervals', label: 'the calls, and in the last line who ran' }, open: { type: 'stack', label: 'open functions' }, own: { type: 'map', label: 'own time of each function' } },
      *steps(input) {
        const { functions, calls, times } = input, { bars, row, deep } = barsOf(input), own = Array(functions).fill(0), open = [], ran = []
        const view = (now, tone) => ({ bars: [...bars, ...ran], row: [...row, ...ran.map(() => deep)], ...(now === undefined ? {} : { at: { now } }), tone }), pairs = () => own.map((x, f) => [f + 1, x])
        yield { at: 'begin', say: 'Look straight up at any moment: of all bars there, the lowest one is the function that runs.', vars: {}, bars: view(), open: { cells: [] }, own: { pairs: pairs() } }
        let bar = 0
        for (const [i, c] of calls.entries()) {
          const top = open.at(-1), gap = i ? times[i] - times[i - 1] : 0
          if (top) { own[top[0] - 1] += gap; ran.push([times[i - 1], times[i], top[0]]) }
          if (c > 0) open.push([c, bar++])
          else open.pop()
          const above = open.at(-1)
          yield {
            at: [...(top ? ['book'] : []), c > 0 ? 'starts' : 'ends'],
            say: `${top ? `From ${times[i - 1]} to ${times[i]} function ${top[0]} was on top and gets ${gap} ms.` : i ? `From ${times[i - 1]} to ${times[i]} nothing was open, so nobody gets this time.` : 'The first line.'} ${c > 0 ? (top ? `Now it calls ${c === top[0] ? 'itself' : c}.` : `Function ${c} begins.`) : above ? `Now it ends, and ${above[0]} goes on.` : 'Now it ends, and nothing is open.'}`,
            vars: { i, ...(top ? { gap } : {}) },
            bars: view(times[i], { pair: open.slice(0, -1).map((o) => o[1]), now: above ? [above[1]] : [], kept: range(0, ran.length - (top ? 1 : 0)).map((q) => bars.length + q), good: top ? [bars.length + ran.length - 1] : [] }),
            open: { cells: open.map((o) => o[0]), tone: above ? { now: [open.length - 1] } : {} }, own: { pairs: pairs(), tone: top ? { good: [top[0]] } : {} },
          }
        }
        yield { at: 'done', say: 'The last line of the picture is full. Each piece of it was given to one function.', vars: {}, bars: view(undefined, { good: ran.map((_, q) => bars.length + q) }), open: { cells: [] }, own: { pairs: pairs(), tone: { good: range(1, functions + 1) } } }
        return own
      },
      code: {
        python: `
def own_times(functions, calls, times):
    own, open_calls = [0] * functions, []                      #@ begin
    for i, call in enumerate(calls):
        if open_calls:
            own[open_calls[-1] - 1] += times[i] - times[i - 1] #@ book
        if call > 0:
            open_calls.append(call)                            #@ starts
        else:
            open_calls.pop()                                   #@ ends
    return own                                                 #@ done
`,
        js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), open = [];            //@ begin
  for (let i = 0; i < calls.length; i++) {
    if (open.length) own[open.at(-1) - 1] += times[i] - times[i - 1];   //@ book
    if (calls[i] > 0) {
      open.push(calls[i]);                                        //@ starts
    } else {
      open.pop();                                                 //@ ends
    }
  }
  return own;                                                     //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] ownTimes(int functions, int[] calls, int[] times) {
    int[] own = new int[functions];                               //@ begin
    Deque<Integer> open = new ArrayDeque<>();                     //@ begin
    for (int i = 0; i < calls.length; i++) {
      if (!open.isEmpty()) own[open.peek() - 1] += times[i] - times[i - 1];   //@ book
      if (calls[i] > 0) {
        open.push(calls[i]);                                      //@ starts
      } else {
        open.pop();                                               //@ ends
      }
    }
    return own;                                                   //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> ownTimes(int functions, const vector<int>& calls, const vector<int>& times) {
  vector<int> own(functions, 0), open;                            //@ begin
  for (int i = 0; i < (int)calls.size(); i++) {
    if (!open.empty()) own[open.back() - 1] += times[i] - times[i - 1];   //@ book
    if (calls[i] > 0) {
      open.push_back(calls[i]);                                   //@ starts
    } else {
      open.pop_back();                                            //@ ends
    }
  }
  return own;                                                     //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the waiting too',
      js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), open = [];
  calls.forEach((c, i) => {
    if (c > 0) open.push(times[i]);
    else own[-c - 1] += times[i] - open.pop();
  });
  return own;
}
`,
    },
    {
      name: 'Takes a call away from all who wait',
      js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), open = [];
  calls.forEach((c, i) => {
    if (c > 0) return void open.push([c, times[i]]);
    const whole = times[i] - open.pop()[1];
    own[-c - 1] += whole;
    for (const [who] of open) own[who - 1] -= whole;
  });
  return own;
}
`,
    },
    {
      name: 'Keeps one start time for each function',
      js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), since = new Array(functions).fill(0), open = [];
  calls.forEach((c, i) => {
    if (c > 0) {
      since[c - 1] = times[i];
      open.push(c);
      return;
    }
    const who = open.pop(), whole = times[i] - since[who - 1];
    own[who - 1] += whole;
    if (open.length) own[open.at(-1) - 1] -= whole;
  });
  return own;
}
`,
    },
    {
      name: 'Gives the time to the function of the next line',
      js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0);
  let open = 0;
  calls.forEach((c, i) => {
    if (open) own[Math.abs(c) - 1] += times[i] - times[i - 1];
    open += c > 0 ? 1 : -1;
  });
  return own;
}
`,
    },
    {
      name: 'Gives the idle time to the one that ended last',
      js: `
function ownTimes(functions, calls, times) {
  const own = new Array(functions).fill(0), open = [];
  calls.forEach((c, i) => {
    if (i) own[(open.at(-1) ?? -calls[i - 1]) - 1] += times[i] - times[i - 1];
    if (c > 0) open.push(c);
    else open.pop();
  });
  return own;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the wait as work', text: 'The end minus the start is the time until a function was done, not the time it was working. Whatever it called lies inside and has to come off.', wrong: 'Counts the waiting too', shows: { functions: 2, calls: [1, 2, -2, -1], times: [0, 1, 4, 5] } },
    { title: 'Taking the same wait away twice', text: 'When 1 calls 2 and 2 calls 3, the time of 3 lies inside the time of 2 already. If 1 loses both, it loses the time of 3 twice. Only the direct caller may lose it.', wrong: 'Takes a call away from all who wait', shows: { functions: 3, calls: [1, 2, 3, -3, -2, -1], times: [0, 1, 2, 4, 5, 6] } },
    { title: 'One start time per function', text: 'A function that calls itself is open twice. With one place for its start, the inner call writes over the outer one. Starts belong to calls, so they go on the stack.', wrong: 'Keeps one start time for each function', shows: { functions: 1, calls: [1, 1, -1, -1], times: [0, 2, 3, 7] } },
    { title: 'Asking the line behind the gap', text: 'The line that ends a gap says what happens next, not who ran before. When function 2 begins, it was its caller that ran up to now. Ask the stack first, then change it.', wrong: 'Gives the time to the function of the next line', shows: { functions: 2, calls: [1, 2, -2, -1], times: [0, 5, 6, 7] } },
    { title: 'Forgetting that nothing may run', text: 'Between two calls from outside the stack is empty. Looking at its top then either fails or finds a function that is over. Check for the empty stack first.', wrong: 'Gives the idle time to the one that ended last', shows: { functions: 2, calls: [1, -1, 2, -2], times: [0, 2, 8, 9] } },
  ],
  questions: [
    { q: 'What is the difference between own time and total time?', a: 'The total time of a call goes from its beginning to its end, with everything it called. The own time leaves those calls out. A function with a long total and a short own time is not slow itself, it calls something that is.' },
    { q: 'Why is the function that runs always on top of the stack?', a: 'A call has to end before its caller can go on. So calls end in the opposite order of their beginnings, and the newest one that is open is the only one that is not waiting. This is the same order in which a computer keeps its own list of calls.' },
    { q: 'What if the log marks whole milliseconds instead of moments?', a: 'Then an end at 6 may mean that the function still used millisecond 6. Add 1 to the time of every end before you start. After that all numbers are moments again, and nothing else changes.' },
    { q: 'What happens when the log breaks off in the middle?', a: 'The functions that are still open stay on the stack. Giving away each gap has booked everything up to the last line correctly. The way with the whole times has a problem there, because a call is only counted when it ends.' },
    { q: 'What does such a picture of bars have to do with a flame graph?', a: 'It is the same idea. A flame graph shows calls as bars that lie on or below each other, and the part of a bar that nothing else covers is its own time.' },
  ],
  related: ['decode-nested-repeats', 'are-the-brackets-closed-properly', 'round-robin-finish-order', 'can-this-be-the-order-of-leaving'],
}
