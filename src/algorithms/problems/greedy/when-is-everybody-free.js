const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const who = (p) => NAMES[p] ?? `${p}`
/** All appointments, each with its person: { from, to, p }. */
const pairsOf = (busy) => busy.flatMap((list, p) => list.flatMap((from, i) => (i % 2 ? [] : [{ from, to: list[i + 1], p }])))
// The day as a bar on top, with what is free in green, then one line for each person.
const DAY = { type: 'intervals', label: 'the day on top, then a line for each person' }
const drawDay = (list, day, free, tone = {}, at = {}) => {
  const all = { good: [], gone: [], ...Object.fromEntries(Object.entries(tone).map(([k, v]) => [k, v.map((i) => i + 1)])) }
  return {
    bars: [[0, day, free.length ? '' : 'the day'], ...list.map(({ from, to, p }) => [from, to, who(p)]), ...free.map(([a, b]) => [a, b, ''])],
    row: [0, ...list.map(({ p }) => p + 1), ...free.map(() => 0)],
    tone: { ...all, gone: [0, ...all.gone], good: [...all.good, ...free.map((_, i) => list.length + 1 + i)] }, at,
  }
}
const spell = ([a, b]) => `${a} – ${b}`

export default {
  rank: 535,
  title: 'When is everybody free',
  also: ['employee free time', 'common gaps of several calendars', 'find a meeting time for all'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting', 'sweep line'],
  topics: ['greedy-intervals', 'sorting'],
  about: 'Several calendars with appointments lie side by side. Find every stretch of the day in which nobody has one.',

  task: [
    'A band looks for times to rehearse. `busy` holds one list for each member with the appointments of the day: beginning, end, beginning, end and so on. So `[1, 6, 8, 9]` means busy from 1 to 6 and from 8 to 9. In each list the times rise, and the day runs from 0 to `day`.',
    'Return all stretches in which **nobody** is busy, as pairs `[from, to]` in the order of the day. Each has to be as long as possible and longer than 0. The time before the first appointment and after the last one counts as well.',
  ],
  call: {
    name: 'freeForAll',
    takes: {
      busy: { type: 'int[][]', label: 'Busy, a list for each', min: 0, max: 1000000, least: 1, upTo: 10000, most: 4 },
      day: { type: 'int', label: 'End of the day', min: 1, max: 1000000, most: 14 },
    },
    gives: 'int[][]',
    valid({ busy, day }) {
      for (const list of busy) {
        if (list.length % 2) return `[${list.join(', ')}] is no calendar. Write a beginning and an end for each appointment.`
        if (list.some((x, i) => i && (i % 2 ? x <= list[i - 1] : x < list[i - 1]))) return `[${list.join(', ')}] is no calendar. The times have to rise.`
        if (list.at(-1) > day) return `The day ends at ${day}, before the appointment that lasts until ${list.at(-1)}.`
      }
    },
  },
  examples: [
    { in: { busy: [[1, 6, 8, 9], [2, 3, 9, 10], [5, 7]], day: 12 }, out: [[0, 1], [7, 8], [10, 12]], why: 'Nobody is busy before 1, from 7 to 8, and after 10. At 4 only the second and the third are free.' },
    { in: { busy: [[0, 4], [4, 9]], day: 9 }, out: [], why: 'One of the two is always busy. At 4 one appointment ends and the other begins, and a moment is no stretch.' },
    { in: { busy: [[2, 3, 5, 6]], day: 7 }, out: [[0, 2], [3, 5], [6, 7]], why: 'With one person the answer is what the calendar leaves open.' },
  ],
  limits: [
    { is: '1 to 10,000 members', so: 'Asking all of them again whenever somebody is busy can mean 100 million questions.' },
    { is: '0 to 20,000 appointments, all lists together', met: ({ busy }) => [0, 40000].includes(busy.reduce((sum, list) => sum + list.length, 0)), so: 'Sorting them takes about 300,000 steps.' },
    { is: 'Times from 0 to 1,000,000', so: 'Whole numbers. Checking each unit of time for each member would be up to 10 billion looks.' },
  ],
  hints: [
    'A free stretch ends when somebody has to go. When can it begin, other than at 0?',
    'Forget whose appointment it is, throw all of them together and sort them by their beginnings. What do you have to know about those already seen to tell whether there is a gap before the next one?',
    'One number is enough: until when somebody is busy at the latest. It is not always the end of the appointment you saw last.',
  ],
  asks: {
    views: { calendars: DAY, free: { type: 'set', label: 'free for everybody' } },
    *steps({ busy, day }) {
      const list = pairsOf(busy), draw = (say, tone, free = [], at) => ({ say, calendars: drawDay(list, day, free, tone, at), free: { cells: free.map(spell), tone: { good: free.map(spell) } } })
      yield draw('Three people, A, B and C, and their appointments on one day. The day runs from 0 to 12.')
      yield draw('A is busy from 1 to 6 and again from 8 to 9. In between A is free, and so is everybody outside of their own bars.', { now: [0, 1] })
      yield draw('At 4 B and C are free, but A is not. One who is busy is enough, so this is no common time.', { bad: [0], gone: [1, 2, 3, 4] }, [], { 4: 4 })
      yield draw('From 7 to 8 nobody is busy. That is one of the stretches looked for.', { pair: [4, 1] }, [[7, 8]], { from: 7, to: 8 })
      yield draw('At 9 A comes back just when B has to go. Between the two is no time at all, so this does not count.', { bad: [1, 3] }, [[7, 8]], { 9: 9 })
      yield draw('The time before the first appointment and after the last one counts too. Asked for are all three stretches, in the order of the day.', {}, [[0, 1], [7, 8], [10, 12]])
    },
  },
  cases: [
    { name: 'No appointments at all', in: { busy: [[], []], day: 10 } },
    { name: 'One is busy all day', in: { busy: [[3, 5], [0, 8], [1, 2]], day: 8 } },
    { name: 'Short ones inside a long one', in: { busy: [[1, 9], [2, 3, 5, 6], [7, 8]], day: 11 } },
    { name: 'All have the same appointment', in: { busy: [[4, 6], [4, 6], [4, 6]], day: 8 } },
    { name: 'One after the other without a gap', in: { busy: [[6, 8, 12, 13], [4, 6], [8, 12]], day: 14 } },
    { name: 'Free only at the beginning', in: { busy: [[5, 7], [2, 6]], day: 7 } },
    { name: 'Free only at the end', in: { busy: [[0, 3], [2, 4]], day: 9 } },
    { name: 'The largest times', in: { busy: [[0, 999998], [999999, 1000000]], day: 1000000 } },
    { name: 'A day that is full', in: { busy: [[0, 1]], day: 1 } },
  ],
  large: [1000, 10000],
  random(r, n = null) {
    const people = n ?? r.int(1, 4), day = n ? 60 * n : r.int(6, 14)
    return {
      busy: r.list(people, () => {
        const list = []
        let t = n ? r.int(0, day - 200) : r.int(0, 5)
        for (let k = n ? 2 : r.int(1, 3); k > 0 && t < day; k--) { const to = Math.min(day, t + r.int(1, n ? 90 : 4)); list.push(t, to); t = to + r.int(0, n ? 60 : 4) }
        return list
      }),
      day,
    }
  },
  worst: (n) => ({ busy: Array.from({ length: n }, (_, i) => [3 * (n - i) - 2, 3 * (n - i)]), day: 3 * n + 1 }),

  approaches: [
    {
      id: 'ask-everybody',
      name: 'Ask everybody: can you now?',
      time: 'O(n · k)', space: 'O(k)', growth: false,
      cost: 'n is the number of appointments, k the number of people. After each round of k questions the clock has moved past an appointment or up to the next one.',
      idea: [
        'Start at time 0 and ask one after another: can you now? If somebody is busy, move the time on to the end of that appointment and go on asking.',
        'Once a whole round has gone by in which nobody was busy, everybody is free at this moment. The stretch lasts until the first of them has to go. Write it down and continue from there.',
      ],
      right: 'While somebody is busy, no common stretch can begin, so nothing is lost by jumping to the end of the appointment. After a round without a no, all are free at the same moment, and it stays like that until the earliest of the next beginnings. So each stretch is found from its first to its last moment.',
      use: 'For a handful of people, or when only the next possible time is wanted and not all of them.',
      views: { calendars: DAY, free: { type: 'set', label: 'free for everybody' } },
      *steps({ busy, day }) {
        const list = pairsOf(busy), next = busy.map(() => 0), free = [], place = (p) => list.findIndex((x) => x.p === p && x.from === busy[p][next[p]])
        const over = () => list.map((_, i) => i).filter((i) => list[i].to <= time)
        let time = 0
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, vars: { time }, calendars: drawDay(list, day, free, { gone: over(), ...tone }, { time, ...more }), free: { cells: free.map(spell), tone: { good: free.map(spell) } } })
        yield draw('start', `Looked for are all times at which nobody is busy. Begin at 0 and ask ${busy.length === 1 ? 'the only one' : 'one after another'}: can you now?`)
        while (time < day) {
          let moved = false, first = day, by = []
          for (let p = 0; p < busy.length; p++) {
            const mine = busy[p]
            while (next[p] < mine.length && mine[next[p] + 1] <= time) next[p] += 2
            if (next[p] < mine.length && mine[next[p]] <= time) {
              const old = time, i = place(p)
              time = mine[next[p] + 1]; moved = true
              yield draw('busy', `Can you at ${old}? ${who(p)} cannot, not before ${time}. So nothing can begin earlier. Move the time to ${time}.`, { bad: [i], gone: over().filter((k) => k !== i) })
            } else if (next[p] < mine.length && mine[next[p]] <= first) { by = mine[next[p]] < first ? [p] : [...by, p]; first = mine[next[p]] }
          }
          if (moved) { if (time < day) yield draw('again', `Somebody was busy, so the answers from before ${time} are out of date. Ask everybody again.`); continue }
          free.push([time, first])
          const from = time
          yield draw('free', `At ${from} nobody is busy. ${by.length ? `The next to go ${by.length > 1 ? 'are' : 'is'} ${words(by.map(who))}, at ${first}` : `No appointment comes any more, the day ends at ${day}`}. So everybody is free from ${from} to ${first}.`, { pair: by.map(place) }, { free: first })
          time = first
        }
        yield draw('end', free.length ? `The day is over. ${free.length === 1 ? 'One stretch was' : `${free.length} stretches were`} free for everybody.` : 'The day is over, and there was no time for all.')
        return free
      },
      code: {
        python: `
def free_for_all(busy, day):
    following = [0] * len(busy)                              #@ start
    free = []
    time = 0                                                 #@ start
    while time < day:                                        #@ again
        moved, first = False, day
        for p, mine in enumerate(busy):                      #@ again
            i = following[p]
            while i < len(mine) and mine[i + 1] <= time:
                i += 2
            following[p] = i
            if i < len(mine) and mine[i] <= time:            #@ busy
                time, moved = mine[i + 1], True              #@ busy
            elif i < len(mine):                              #@ free
                first = min(first, mine[i])                  #@ free
        if not moved:                                        #@ free
            free.append([time, first])                       #@ free
            time = first
    return free                                              #@ end
`,
        js: `
function freeForAll(busy, day) {
  const next = new Array(busy.length).fill(0), free = [];    //@ start
  let time = 0;                                              //@ start
  while (time < day) {                                       //@ again
    let moved = false, first = day;
    for (let p = 0; p < busy.length; p++) {                  //@ again
      const mine = busy[p];
      while (next[p] < mine.length && mine[next[p] + 1] <= time) next[p] += 2;
      if (next[p] === mine.length) continue;
      if (mine[next[p]] <= time) {                           //@ busy
        time = mine[next[p] + 1];                            //@ busy
        moved = true;
      } else if (mine[next[p]] < first) {                    //@ free
        first = mine[next[p]];                               //@ free
      }
    }
    if (!moved) {                                            //@ free
      free.push([time, first]);                              //@ free
      time = first;
    }
  }
  return free;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] freeForAll(int[][] busy, int day) {
    int[] next = new int[busy.length];                       //@ start
    List<int[]> free = new ArrayList<>();
    int time = 0;                                            //@ start
    while (time < day) {                                     //@ again
      boolean moved = false;
      int first = day;
      for (int p = 0; p < busy.length; p++) {                //@ again
        int[] mine = busy[p];
        while (next[p] < mine.length && mine[next[p] + 1] <= time) next[p] += 2;
        if (next[p] == mine.length) continue;
        if (mine[next[p]] <= time) {                         //@ busy free
          time = mine[next[p] + 1];                          //@ busy
          moved = true;
        } else {
          first = Math.min(first, mine[next[p]]);            //@ free
        }
      }
      if (!moved) {                                          //@ free
        free.add(new int[] {time, first});                   //@ free
        time = first;
      }
    }
    return free.toArray(new int[0][]);                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> freeForAll(const vector<vector<int>>& busy, int day) {
  vector<size_t> next(busy.size(), 0);                       //@ start
  vector<vector<int>> free;
  int time = 0;                                              //@ start
  while (time < day) {                                       //@ again
    bool moved = false;
    int first = day;
    for (size_t p = 0; p < busy.size(); p++) {               //@ again
      const vector<int>& mine = busy[p];
      while (next[p] < mine.size() && mine[next[p] + 1] <= time) next[p] += 2;
      if (next[p] == mine.size()) continue;
      if (mine[next[p]] <= time) {                           //@ busy free
        time = mine[next[p] + 1];                            //@ busy
        moved = true;
      } else {
        first = min(first, mine[next[p]]);                   //@ free
      }
    }
    if (!moved) {                                            //@ free
      free.push_back({time, first});                         //@ free
      time = first;
    }
  }
  return free;                                               //@ end
}
`,
      },
    },
    {
      id: 'latest-end',
      name: 'Sort all together, remember the latest end',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n counts the appointments of all people together. Putting them in order takes n log n, and then each of them is read a single time.',
      idea: [
        'Whose appointment it is does not matter: one busy person is enough. So take all appointments out of the calendars and sort them by their beginnings.',
        'While you go through them, keep one number, `until`: up to there somebody was busy, or it has been looked at already. If the next appointment begins after `until`, nobody is busy in between, and that is a free stretch.',
        'Then move `until` to the end of the appointment, but only forward. At the start it is 0, and after the last appointment the rest of the day is free.',
      ],
      right: [
        'Say the next appointment begins at `from`, later than `until`. All that come after it begin even later, and all before it have ended by `until`. So nobody is busy between the two, and the stretch cannot be made longer on either side.',
        'If it begins at `until` or earlier, there is no room before it. So each gap is seen exactly once, at the appointment that ends it.',
      ],
      use: 'The usual way. It works just the same when the lists are not sorted, or when it is not known whose appointment is whose.',
      views: { calendars: DAY, free: { type: 'set', label: 'free for everybody' } },
      *steps({ busy, day }) {
        const list = pairsOf(busy), order = list.map((_, i) => i).sort((a, b) => list[a].from - list[b].from), free = [], done = []
        let until = 0
        const draw = (at, say, tone = {}, more = {}) => ({ at, say, vars: { until }, calendars: drawDay(list, day, free, { gone: [...done], ...tone }, { until, ...more }), free: { cells: free.map(spell), tone: { good: free.map(spell) } } })
        yield draw('sort', 'Looked for are all times at which nobody is busy. Go through the appointments by their beginnings, no matter whose they are.')
        for (const i of order) {
          const { from, to, p } = list[i], old = until
          if (from > old) {
            free.push([old, from])
            yield draw('gap', old ? `The next to begin is ${who(p)} at ${from}, all others come later still. Whoever was busy before is done by ${old}. So ${old} to ${from} is free for everybody.` : `The first of all to begin is ${who(p)}, at ${from}. So 0 to ${from} is free for everybody.`, { now: [i] }, { from })
          }
          if (to > old) {
            until = to
            yield draw('move', `${from > old ? '' : from === old ? `${who(p)} begins at ${from}, at the very moment when the others are done. That leaves no gap. ` : `${who(p)} begins at ${from}, before ${old}. So there is no gap. `}Now somebody is busy until ${to}.`, { now: [i] })
          } else yield draw('move', `${who(p)} begins at ${from} and is done by ${to}. Somebody else is busy until ${old} anyway, so \`until\` stays at ${old}.`, { bad: [i] })
          done.push(i)
        }
        if (until < day) { free.push([until, day]); yield draw(['rest', 'last'], `No appointment is left. The rest of the day, from ${until} to ${day}, is free for everybody.`, {}, { day }) } else yield draw('rest', `Somebody is busy until ${day}, and there the day ends. Nothing is left at the end.`)
        yield draw('end', free.length ? `Each gap was seen just before the appointment that ends it. The answer: ${words(free.map(([a, b]) => `${a} to ${b}`)).slice(0, 80)}.` : 'No gap was found, so the answer is an empty list.')
        return free
      },
      code: {
        python: `
def free_for_all(busy, day):
    every = []
    for mine in busy:
        for i in range(0, len(mine), 2):
            every.append((mine[i], mine[i + 1]))
    every.sort()                                             #@ sort
    free = []
    until = 0
    for start, end in every:
        if start > until:                                    #@ gap
            free.append([until, start])                      #@ gap
        until = max(until, end)                              #@ move
    if until < day:                                          #@ rest
        free.append([until, day])                            #@ last
    return free                                              #@ end
`,
        js: `
function freeForAll(busy, day) {
  const every = [];
  for (const mine of busy) {
    for (let i = 0; i < mine.length; i += 2) every.push([mine[i], mine[i + 1]]);
  }
  every.sort((a, b) => a[0] - b[0]);                         //@ sort
  const free = [];
  let until = 0;
  for (const [from, to] of every) {
    if (from > until) free.push([until, from]);              //@ gap
    until = Math.max(until, to);                             //@ move
  }
  if (until < day) free.push([until, day]);                  //@ rest last
  return free;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] freeForAll(int[][] busy, int day) {
    List<int[]> every = new ArrayList<>();
    for (int[] mine : busy) {
      for (int i = 0; i < mine.length; i += 2) every.add(new int[] {mine[i], mine[i + 1]});
    }
    every.sort((a, b) -> a[0] - b[0]);                       //@ sort
    List<int[]> free = new ArrayList<>();
    int until = 0;
    for (int[] x : every) {
      if (x[0] > until) free.add(new int[] {until, x[0]});   //@ gap
      until = Math.max(until, x[1]);                         //@ move
    }
    if (until < day) free.add(new int[] {until, day});       //@ rest last
    return free.toArray(new int[0][]);                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> freeForAll(const vector<vector<int>>& busy, int day) {
  vector<pair<int, int>> every;
  for (const auto& mine : busy) {
    for (size_t i = 0; i < mine.size(); i += 2) every.push_back({mine[i], mine[i + 1]});
  }
  sort(every.begin(), every.end());                          //@ sort
  vector<vector<int>> free;
  int until = 0;
  for (const auto& [from, to] : every) {
    if (from > until) free.push_back({until, from});         //@ gap
    until = max(until, to);                                  //@ move
  }
  if (until < day) free.push_back({until, day});             //@ rest last
  return free;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only with the appointment before',
      js: `
function freeForAll(busy, day) {
  const every = [], free = [];
  for (const mine of busy) for (let i = 0; i < mine.length; i += 2) every.push([mine[i], mine[i + 1]]);
  every.sort((a, b) => a[0] - b[0]);
  let last = 0;
  for (const [from, to] of every) {
    if (from > last) free.push([last, from]);
    last = to;
  }
  if (last < day) free.push([last, day]);
  return free;
}
`,
    },
    {
      name: 'Forgets the time before the first and after the last',
      js: `
function freeForAll(busy, day) {
  const every = [], free = [];
  for (const mine of busy) for (let i = 0; i < mine.length; i += 2) every.push([mine[i], mine[i + 1]]);
  every.sort((a, b) => a[0] - b[0]);
  let until = every.length ? every[0][1] : 0;
  for (const [from, to] of every) {
    if (from > until) free.push([until, from]);
    until = Math.max(until, to);
  }
  return free;
}
`,
    },
    {
      name: 'Gives stretches without any length',
      js: `
function freeForAll(busy, day) {
  const every = [], free = [];
  for (const mine of busy) for (let i = 0; i < mine.length; i += 2) every.push([mine[i], mine[i + 1]]);
  every.sort((a, b) => a[0] - b[0]);
  let until = 0;
  for (const [from, to] of every) {
    if (from >= until) free.push([until, from]);
    until = Math.max(until, to);
  }
  if (until < day) free.push([until, day]);
  return free;
}
`,
    },
    {
      name: 'Sorts the appointments by their ends',
      js: `
function freeForAll(busy, day) {
  const every = [], free = [];
  for (const mine of busy) for (let i = 0; i < mine.length; i += 2) every.push([mine[i], mine[i + 1]]);
  every.sort((a, b) => a[1] - b[1]);
  let until = 0;
  for (const [from, to] of every) {
    if (from > until) free.push([until, from]);
    until = Math.max(until, to);
  }
  if (until < day) free.push([until, day]);
  return free;
}
`,
    },
  ],
  mistakes: [
    { title: 'Trusting the end of the last appointment', text: 'The one that began last is not always the one that ends last. If somebody is busy from 1 to 6 and another from 2 to 3, the hour after 3 is not free. So `until` may only grow: take the larger of the two ends.', wrong: 'Compares only with the appointment before', shows: { busy: [[1, 6], [2, 3], [4, 5]], day: 8 } },
    { title: 'Forgetting the edges of the day', text: 'A loop over the appointments sees only the gaps between them. The time before the first is found by starting with `until = 0`, the time after the last needs a line of its own behind the loop.', wrong: 'Forgets the time before the first and after the last', shows: { busy: [[2, 4]], day: 6 } },
    { title: 'Counting a moment as a stretch', text: 'When one appointment ends at 4 and the next begins at 4, nothing lies between them. With `from >= until` you would hand out a rehearsal from 4 to 4.', wrong: 'Gives stretches without any length', shows: { busy: [[0, 4], [4, 6]], day: 6 } },
    { title: 'Sorting by the ends', text: 'The test for a gap asks whether anybody who is still to come begins before this point. Only the order of the beginnings can answer that. In the order of the ends a long appointment comes late, although it began first.', wrong: 'Sorts the appointments by their ends', shows: { busy: [[1, 9], [3, 5]], day: 10 } },
  ],
  questions: [
    { q: 'Is this not the same as merging the appointments?', a: 'The walk is a close relative, but no merged list is needed. What nobody is busy with shows up directly, and one number replaces the whole list. If you have the merged blocks already, the answer is the space before the first, between them and after the last.' },
    { q: 'Does it help that each calendar is sorted already?', a: 'A little. Put the next appointment of each person into a heap and take the earliest again and again. That costs `n log k` instead of `n log n`, and only k entries have to be in memory at the same time.' },
    { q: 'How do I find a time of at least two hours?', a: 'Keep only the stretches with `to - from >= 2`. If the earliest one is enough, stop as soon as you meet it.' },
    { q: 'What if three of five people are enough?', a: 'Then one number is too little, you have to count how many are busy. Sort all beginnings and ends together, at the same moment the ends first. Add 1 at a beginning, take 1 away at an end. Wanted are the times with a count of 2 or less, without stretches of length 0.' },
    { q: 'What if people live in different time zones?', a: 'Turn all times into the same zone before anything else. An appointment can then run over midnight, so cut it in two or let the day run on past 24.' },
  ],
  related: ['merge-overlapping-intervals', 'can-one-person-attend-everything', 'how-many-rooms-are-needed', 'many-sorted-lists-into-one'],
}
