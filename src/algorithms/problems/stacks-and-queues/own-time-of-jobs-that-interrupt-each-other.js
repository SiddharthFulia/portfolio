const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

// The jobs of a diary as bars: [from, to, job], how deep each one lies, and the line in which it begins
function barsOf({ diary, times }) {
  const bars = [], row = [], open = [], begins = []
  diary.forEach((c, i) => {
    if (c > 0) { row.push(open.length); open.push(bars.length); begins.push(i); bars.push([times[i], times[i], c]) } else bars[open.pop()][1] = times[i]
  })
  return { bars, row, begins, deep: Math.max(...row) + 1 }
}

// A diary of n lines. `up` is the chance that the next line begins a job, where both are possible.
function log(r, n, jobs, gap, up) {
  const diary = [], times = [], open = []
  let now = r.int(0, gap)
  for (let i = 0; i < n; i++) {
    if (!open.length || (open.length < n - i && r.chance(up(i)))) { diary.push(r.int(1, jobs)); open.push(diary.at(-1)) } else diary.push(-open.pop())
    times.push(now)
    now += r.int(0, gap)
  }
  return { jobs, diary, times }
}
const nest = (n, jobs, gap) => {
  const deep = Math.floor(n / 2), down = range(0, deep).map((i) => (i % jobs) + 1)
  return { jobs, diary: [...down, ...down.map((_, i) => -down[deep - 1 - i])], times: range(0, 2 * deep).map((i) => i * gap) }
}

export default {
  rank: 10010,
  title: 'Own time of jobs that interrupt each other',
  also: ['exclusive time of functions', 'time spent in each function', 'profiler self time', 'self time from a call log'],
  level: 'medium',
  parts: { 'stacks-and-queues': 'simulate' },
  tags: ['stack', 'simulation'],
  topics: ['stacks'],
  about: 'A diary says when jobs begin and end, and urgent ones interrupt others. Find how long was worked on each job itself.',

  task: [
    'One person works in a workshop and keeps a diary: each time a job begins or ends, there is a new line with the time in seconds. A more urgent job can interrupt the one that is being done. That one waits until the urgent job is over, and goes on afterwards.',
    'The jobs have the numbers from 1 to `jobs`. Line i, counted from 0, says in `diary[i]` what happened: `2` means that job 2 begins, `-2` that it ends. `times[i]` is the moment. The lines are in order, and every job that begins also ends.',
    'Return a list that says how long was worked on each job itself, job 1 first. The time in which it waits does not count. The same job can be done several times, and a new order for it can even interrupt an older one. All these times are added up. A job that was never done gets 0.',
  ],
  call: {
    name: 'workTimes',
    takes: {
      jobs: { type: 'int', label: 'How many jobs', min: 1, max: 1000, most: 4 },
      diary: { type: 'int[]', label: 'Begins (2) or ends (-2)', min: -1000, max: 1000, least: 2, upTo: 200000, most: 8 },
      times: { type: 'int[]', label: 'Time of each line', min: 0, max: 1000000000, least: 2, upTo: 200000, most: 8 },
    },
    gives: 'int[]',
    valid: ({ jobs, diary, times }) => {
      if (diary.length !== times.length) return 'Each line of the diary needs a time, so both lists have the same length.'
      const open = []
      for (const [i, c] of diary.entries()) {
        if (!c || Math.abs(c) > jobs) return `There is no job ${Math.abs(c)}.`
        if (i && times[i] < times[i - 1]) return 'The times of a diary never go back.'
        if (c > 0) open.push(c)
        else if (open.pop() !== -c) return `In line ${i}, counted from 0, job ${-c} ends, but it is not the one that began last.`
      }
      return open.length ? `Job ${open.at(-1)} never ends.` : undefined
    },
  },
  examples: [
    { in: { jobs: 3, diary: [1, 2, 3, -3, -2, 2, -2, -1], times: [1, 4, 6, 7, 10, 12, 13, 17] }, out: [9, 6, 1], why: 'Job 1 is worked on from 1 to 4, from 10 to 12 and from 13 to 17. Job 2 is worked on from 4 to 6, from 7 to 10 and from 12 to 13, and job 3 only from 6 to 7.' },
    { in: { jobs: 1, diary: [1, 1, -1, -1], times: [3, 5, 9, 10] }, out: [7], why: 'At 5 a new order for job 1 interrupts the older one. The older one takes 2 + 1 s and the new one 4 s, and both count for job 1.' },
    { in: { jobs: 3, diary: [2, -2, 1, -1], times: [0, 4, 6, 7] }, out: [1, 4, 0], why: 'Between 4 and 6 nobody works, so no job gets this time. Job 3 was never done.' },
  ],
  limits: [
    { is: '2 to 200,000 lines', so: 'Up to 100,000 jobs can be open at the same time. Following each one from its beginning to its end is then far too slow.' },
    { is: '1 to 1,000 different jobs', so: 'The same job can be open many times at once, so one start time per job is not enough.' },
    { is: 'Times between 0 and 1,000,000,000', so: 'All answers together are never more than the last time minus the first, so they fit into 32 bits.' },
  ],
  hints: [
    'Take two lines of the diary that follow each other. How many jobs were worked on in the time between them?',
    'One at most, and all others that are open were waiting. Which of the open jobs is it, seen by the order in which they began?',
    'It is always the one that began last. Keep the open jobs so that this one is at hand, and give it the time up to the next line.',
  ],
  asks: {
    views: { log: { type: 'grid', label: 'the diary' }, bars: { type: 'intervals', label: 'each job as a bar over the time' } },
    *steps(input) {
      const { diary, times } = input, { bars, row, deep } = barsOf(input), runs = (...list) => ({ bars: [...bars, ...list], row: [...row, ...list.map(() => deep)] })
      const draw = (say, cells, view, tone = {}) => ({ say, log: { rows: [diary, times], left: ['job', 'time'], tone: { now: cells.flatMap((c) => [[0, c], [1, c]]) } }, bars: { ...view, tone } })
      yield draw('Eight lines. The first says that job 1 begins at 1, the last that it ends at 17.', [0, 7], runs(), { now: [0] })
      yield draw('At 4 it is interrupted by job 2, and that one ends at 10. In between job 1 waits.', [1, 4], runs(), { pair: [0], now: [1] })
      yield draw('So these 6 s do not count for job 1, although its bar goes on.', [1, 4], runs([4, 10, 'waits']), { pair: [0], bad: [4] })
      yield draw('Job 1 is worked on in the three times where nothing lies below its bar: 3 + 2 + 4 = 9 s.', [0, 7], runs([1, 4, 1], [10, 12, 1], [13, 17, 1]), { now: [0], good: [4, 5, 6] })
      yield draw('Job 2 is done twice. Both times are added up: 2 + 3 and 1 make 6 s.', [1, 4, 5, 6], runs([4, 6, 2], [7, 10, 2], [12, 13, 2]), { now: [1, 3], good: [4, 5, 6] })
      yield draw('Job 3 has 1 s, so the answer is 9, 6, 1. Together that is the whole time from 1 to 17.', [2, 3], runs([6, 7, 3]), { now: [2], good: [4] })
    },
  },
  hidden: [
    { name: 'A single job', in: { jobs: 1, diary: [1, -1], times: [4, 9] }, breaks: 'Taking the last time for the answer. The diary begins at 4 and not at 0, so the job took 5 s.' },
    { name: 'Three jobs inside each other', in: { jobs: 3, diary: [1, 2, 3, -3, -2, -1], times: [0, 1, 3, 7, 8, 10] }, breaks: 'Taking the time of a job away from all that wait. Job 1 then loses the 4 s of job 3 twice.', catches: ['Takes a job away from all that wait', 'Counts the waiting too'] },
    { name: 'The same job interrupts itself', in: { jobs: 2, diary: [2, 2, 2, -2, -2, -2], times: [0, 2, 3, 5, 9, 10] }, breaks: 'One start time for each job. The second order writes over the start of the first one, which is still open.', catches: ['Keeps one start time for each job', 'Counts the waiting too'] },
    { name: 'The same job again, further inside', in: { jobs: 2, diary: [1, 2, 1, -1, -2, -1], times: [0, 4, 5, 7, 8, 9] }, breaks: 'The same mistake with another job in between: 2 interrupts 1, and then 1 interrupts 2.', catches: ['Keeps one start time for each job'] },
    { name: 'A long wait at the beginning', in: { jobs: 2, diary: [1, 2, -2, -1], times: [0, 20, 21, 22] }, breaks: 'Giving the time before a line to the job in that line. Before job 2 begins, it was job 1 that took 20 s.', catches: ['Gives the time to the job of the next line'] },
    { name: 'Nobody works for a while', in: { jobs: 2, diary: [1, -1, 2, -2, 1, -1], times: [0, 1, 10, 12, 30, 33] }, breaks: 'Giving the time between two jobs to the one that ended last. The stack is empty then, and nobody works.', catches: ['Gives the idle time to the one that ended last'] },
    { name: 'Jobs that are never done', in: { jobs: 4, diary: [3, -3], times: [7, 8] }, breaks: 'An answer that only lists the jobs of the diary. All four need an entry, three of them a 0.' },
    { name: 'All at the same moment', in: { jobs: 2, diary: [1, 2, -2, 2, -2, -1], times: [6, 6, 6, 6, 6, 6] }, breaks: 'Counting at least one second for each job. Nothing took any time here.' },
    { name: 'Up to the last second', in: { jobs: 2, diary: [1, 2, -2, -1], times: [0, 1, 999999999, 1000000000] }, breaks: 'Going through the time one second after the other. There are a billion of them, but only four lines.', catches: ['Counts the waiting too', 'Gives the time to the job of the next line'] },
    {
      name: 'Largest size, 100,000 jobs deep', size: 200000, make: (r, n) => nest(n, 1000, 5000),
      want: ({ diary }) => { const deep = diary.length / 2; return range(0, 1000).map((f) => 10000 * Math.max(0, Math.ceil((deep - f) / 1000)) - (f === (deep - 1) % 1000 ? 5000 : 0)) },
      breaks: 'Following each job from its beginning to its end. The outer ones go through nearly the whole diary.', catches: ['each-job-alone', 'Keeps one start time for each job'],
    },
    { name: 'Largest size, one job after the other', size: 200000, make: (r, n) => { const flat = log(r, 2 * (n >> 1) - 2, 1000, 4999, (i) => (i % 2 ? 0 : 1)), end = flat.times.at(-1); return { jobs: 1000, diary: [1000, ...flat.diary, -1000], times: [0, ...flat.times, end + 1] } }, breaks: 'Adding the waiting to the job that is interrupted. Job 1,000 waits for all the others and takes next to no time itself.', catches: ['Counts the waiting too', 'Gives the time to the job of the next line'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every mistake with jobs inside jobs. Tens of thousands are open at the same time, and many have the same number.', catches: ['each-job-alone', 'Keeps one start time for each job', 'Gives the time to the job of the next line'] },
  ],
  random: (r, n = 2 * r.int(1, 4)) => log(r, n - (n % 2), n > 8 ? 1000 : r.int(1, 3), n > 8 ? 4999 : 4, (i) => (n <= 8 ? 0.55 : i < n / 2 ? 0.7 : 0.3)),
  worst: (n) => nest(n, 3, 2),

  approaches: [
    {
      id: 'each-job-alone',
      name: 'Follow each job until it ends',
      time: 'O(n²)', space: 'O(1)',
      cost: 'A job is followed through all lines up to its end. When 100,000 jobs lie inside each other, that makes about 10 billion looks at a line. The answer is not counted as space.',
      idea: [
        'Take the jobs one by one. Walk from the line where the job begins through the diary until it ends, and count on the way how many others have begun since then and are still open.',
        'As long as there is none, the job itself is worked on, so this time is added to its answer. While there is one, the job waits, and the time is passed over.',
      ],
      right: 'Each line changes the count by one, and if the job itself is counted as well, it is over when the count gets to zero. Between two lines nothing changes, so the job is either worked on for the whole of this time or waits for the whole of it. Each such piece is looked at once for every open job, and only the one that no other has interrupted takes it.',
      use: 'To find the time of a single job, or to check another solution on a short diary.',
      views: { bars: { type: 'intervals', label: 'the jobs, and in the last line what was done' }, own: { type: 'map', label: 'own time of each job' } },
      *steps(input) {
        const { jobs, diary, times } = input, { bars, row, begins, deep } = barsOf(input), own = Array(jobs).fill(0), ran = []
        const view = () => ({ bars: [...bars, ...ran], row: [...row, ...ran.map(() => deep)] }), pairs = () => own.map((x, f) => [f + 1, x])
        yield { at: 'begin', say: 'The bars are the jobs. A bar that lies below another one has interrupted it.', vars: {}, bars: view(), own: { pairs: pairs() } }
        for (const [k, i] of begins.entries()) {
          const f = diary[i], parts = [], inside = bars.flatMap((_, q) => (q > k && begins[q] > i && bars[q][1] <= bars[k][1] && row[q] === row[k] + 1 && !bars.some((b, m) => m > k && m < q && row[m] <= row[k]) ? [q] : []))
          let depth = 1
          for (let j = i + 1; depth > 0; j++) { if (depth === 1) parts.push([times[j - 1], times[j], f]); depth += diary[j] > 0 ? 1 : -1 }
          const sum = parts.reduce((a, [x, y]) => a + y - x, 0), from = ran.push(...parts) - parts.length
          own[f - 1] += sum
          yield {
            at: 'walk', say: `Job ${f} from ${bars[k][0]} to ${bars[k][1]}: ${parts.length === 1 ? `nothing interrupts it, so it takes ${sum} s` : `without the waiting ${parts.map(([x, y]) => y - x).join(' + ')} = ${sum} s`}${own[f - 1] > sum ? `, and ${own[f - 1]} s with the times before` : ''}.`,
            vars: { i, sum }, bars: { ...view(), tone: { now: [k], bad: inside, kept: range(0, from).map((q) => bars.length + q), good: parts.map((_, q) => bars.length + from + q) } }, own: { pairs: pairs(), tone: { good: [f] } },
          }
        }
        yield { at: 'done', say: 'Every job has been followed. In the last line no time was given twice.', vars: {}, bars: { ...view(), tone: { kept: ran.map((_, q) => bars.length + q) } }, own: { pairs: pairs() } }
        return own
      },
      code: {
        python: `
def work_times(jobs, diary, times):
    own = [0] * jobs                                       #@ begin
    for i, entry in enumerate(diary):
        if entry < 0:
            continue
        depth, j = 1, i + 1
        while depth > 0:                                   #@ walk
            if depth == 1:                                 #@ walk
                own[entry - 1] += times[j] - times[j - 1]  #@ walk
            depth += 1 if diary[j] > 0 else -1             #@ walk
            j += 1                                         #@ walk
    return own                                             #@ done
`,
        js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0);                 //@ begin
  for (let i = 0; i < diary.length; i++) {
    if (diary[i] < 0) continue;
    let depth = 1;
    for (let j = i + 1; depth > 0; j++) {              //@ walk
      if (depth === 1) {                               //@ walk
        own[diary[i] - 1] += times[j] - times[j - 1];  //@ walk
      }
      depth += diary[j] > 0 ? 1 : -1;                  //@ walk
    }
  }
  return own;                                          //@ done
}
`,
        java: `
class Solution {
  static int[] workTimes(int jobs, int[] diary, int[] times) {
    int[] own = new int[jobs];                           //@ begin
    for (int i = 0; i < diary.length; i++) {
      if (diary[i] < 0) continue;
      int depth = 1;
      for (int j = i + 1; depth > 0; j++) {              //@ walk
        if (depth == 1) {                                //@ walk
          own[diary[i] - 1] += times[j] - times[j - 1];  //@ walk
        }
        depth += diary[j] > 0 ? 1 : -1;                  //@ walk
      }
    }
    return own;                                          //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> workTimes(int jobs, const vector<int>& diary, const vector<int>& times) {
  vector<int> own(jobs, 0);                            //@ begin
  for (int i = 0; i < (int)diary.size(); i++) {
    if (diary[i] < 0) continue;
    int depth = 1;
    for (int j = i + 1; depth > 0; j++) {              //@ walk
      if (depth == 1) {                                //@ walk
        own[diary[i] - 1] += times[j] - times[j - 1];  //@ walk
      }
      depth += diary[j] > 0 ? 1 : -1;                  //@ walk
    }
  }
  return own;                                          //@ done
}
`,
      },
    },
    {
      id: 'whole-minus-inner',
      name: 'Whole time, taken away from the one that waits',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each line of the diary is read once. A job is put on the stack when it begins and taken off when it ends, and at its end two numbers change.',
      idea: [
        'The time from the beginning to the end of a job is easy to get: note the start on a stack and look at it again when the job ends. Jobs end in the opposite order of their beginnings, so the right start always lies on top.',
        'This whole time has to come off the job that was interrupted, because that one was waiting. So do two things when a job ends: add the whole time to its own number, and take the same time away from the job that now lies on top of the stack.',
      ],
      right: 'In the whole time of a job every second is either its own or belongs to one of the jobs that interrupted it directly, with everything inside them. Each of these is taken away exactly once, when it ends. What remains is the own time. An answer can be below 0 for a while, because the jobs inside end before the outer one does.',
      use: 'When you need the whole time of each job as well, for example to draw it as a bar.',
      views: { bars: { type: 'intervals', label: 'the jobs over the time' }, open: { type: 'stack', label: 'open jobs with their start' }, own: { type: 'map', label: 'whole times minus the waiting' } },
      *steps(input) {
        const { jobs, diary, times } = input, { bars, row, begins } = barsOf(input), own = Array(jobs).fill(0), open = []
        const pairs = () => own.map((x, f) => [f + 1, x]), started = (i) => begins.filter((b) => b <= i).length
        yield { at: 'begin', say: 'Nothing is open yet, and each job has 0 seconds.', vars: {}, bars: { bars, row }, open: { cells: [] }, own: { pairs: pairs() } }
        for (const [i, c] of diary.entries()) {
          const view = (tone) => ({ bars, row, at: { now: times[i] }, tone: { pair: open.map((o) => o[2]), ...tone } }), cells = () => open.map(([f, t]) => `${f} at ${t}`)
          if (c > 0) {
            open.push([c, times[i], started(i) - 1])
            yield { at: 'starts', say: open.length > 1 ? `Job ${c} interrupts ${open.at(-2)[0] === c ? 'an older order of its own' : `job ${open.at(-2)[0]}`} at ${times[i]}. The new start goes on top of the stack.` : `Job ${c} begins at ${times[i]}. It interrupts no other, so its start lies alone on the stack.`, vars: { i }, bars: view({ now: [open.at(-1)[2]] }), open: { cells: cells(), tone: { now: [open.length - 1] } }, own: { pairs: pairs() } }
            continue
          }
          const [f, since, bar] = open.pop(), whole = times[i] - since, over = open.at(-1)
          own[f - 1] += whole
          if (over) own[over[0] - 1] -= whole
          yield { at: ['ends', ...(over ? ['waited'] : [])], say: `Job ${f} lasted from ${since} to ${times[i]}, which makes ${whole} s. ${over ? `Add this time to job ${f}, and take it away from job ${over[0]}, which waited.` : `Add this time to job ${f}. No other one waited.`}`, vars: { i, whole }, bars: view({ good: [bar] }), open: { cells: cells() }, own: { pairs: pairs(), tone: { ...(over ? { bad: [over[0]] } : {}), good: [f] } } }
        }
        yield { at: 'done', say: 'All jobs are over, and every wait has been taken away. These are the own times.', vars: {}, bars: { bars, row }, open: { cells: [] }, own: { pairs: pairs(), tone: { good: range(1, jobs + 1) } } }
        return own
      },
      code: {
        python: `
def work_times(jobs, diary, times):
    own, open_jobs = [0] * jobs, []             #@ begin
    for entry, now in zip(diary, times):
        if entry > 0:
            open_jobs.append((entry, now))      #@ starts
            continue
        who, since = open_jobs.pop()            #@ ends
        whole = now - since                     #@ ends
        own[who - 1] += whole                   #@ ends
        if open_jobs:
            own[open_jobs[-1][0] - 1] -= whole  #@ waited
    return own                                  #@ done
`,
        js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), open = [];       //@ begin
  for (let i = 0; i < diary.length; i++) {
    if (diary[i] > 0) {
      open.push([diary[i], times[i]]);                  //@ starts
      continue;
    }
    const [who, since] = open.pop();                    //@ ends
    const whole = times[i] - since;                     //@ ends
    own[who - 1] += whole;                              //@ ends
    if (open.length) own[open.at(-1)[0] - 1] -= whole;  //@ waited
  }
  return own;                                           //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] workTimes(int jobs, int[] diary, int[] times) {
    int[] own = new int[jobs];                                //@ begin
    Deque<int[]> open = new ArrayDeque<>();                   //@ begin
    for (int i = 0; i < diary.length; i++) {
      if (diary[i] > 0) {
        open.push(new int[] {diary[i], times[i]});            //@ starts
        continue;
      }
      int[] ended = open.pop();                               //@ ends
      int whole = times[i] - ended[1];                        //@ ends
      own[ended[0] - 1] += whole;                             //@ ends
      if (!open.isEmpty()) own[open.peek()[0] - 1] -= whole;  //@ waited
    }
    return own;                                               //@ done
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

vector<int> workTimes(int jobs, const vector<int>& diary, const vector<int>& times) {
  vector<int> own(jobs, 0);                                  //@ begin
  vector<pair<int, int>> open;                               //@ begin
  for (int i = 0; i < (int)diary.size(); i++) {
    if (diary[i] > 0) {
      open.push_back({diary[i], times[i]});                  //@ starts
      continue;
    }
    auto [who, since] = open.back();                         //@ ends
    open.pop_back();                                         //@ ends
    int whole = times[i] - since;                            //@ ends
    own[who - 1] += whole;                                   //@ ends
    if (!open.empty()) own[open.back().first - 1] -= whole;  //@ waited
  }
  return own;                                                //@ done
}
`,
      },
    },
    {
      id: 'give-each-gap-away',
      name: 'Give each gap to the one on top',
      time: 'O(n)', space: 'O(n)',
      cost: 'For each line one subtraction, one addition and one move on the stack. The stack holds only the numbers of the open jobs.',
      idea: [
        'Do not look at the jobs, look at the time between two lines of the diary. In such a gap nothing begins and nothing ends, so one and the same job is worked on from its start to its end.',
        'Which one? The one that began last and has not ended yet. All others wait, directly or through several jobs, for this one. On a stack of the open jobs it lies on top.',
        'So at each line first give the time since the line before to the top. Then change the stack: a beginning puts a job on it, an end takes the top away. If the stack is empty, nobody worked, and the gap belongs to no job.',
      ],
      right: 'The gaps cut the whole time into pieces without holes and without overlaps, and each piece goes to one job at most. Just before a line is read, the stack holds exactly the jobs that are open in the gap before it. One that is not on top was interrupted by a job that has not ended, so it waits. The one on top was interrupted by none that is still open, so it is worked on.',
      use: 'The usual way. It needs no start times, and it also works while the diary is still being written.',
      views: { bars: { type: 'intervals', label: 'the jobs, and in the last line what was done' }, open: { type: 'stack', label: 'open jobs' }, own: { type: 'map', label: 'own time of each job' } },
      *steps(input) {
        const { jobs, diary, times } = input, { bars, row, deep } = barsOf(input), own = Array(jobs).fill(0), open = [], ran = []
        const view = (now, tone) => ({ bars: [...bars, ...ran], row: [...row, ...ran.map(() => deep)], ...(now === undefined ? {} : { at: { now } }), tone }), pairs = () => own.map((x, f) => [f + 1, x])
        yield { at: 'begin', say: 'Take any moment: of all bars over it, the lowest one is the job that is worked on.', vars: {}, bars: view(), open: { cells: [] }, own: { pairs: pairs() } }
        let bar = 0
        for (const [i, c] of diary.entries()) {
          const top = open.at(-1), gap = i ? times[i] - times[i - 1] : 0
          if (top) { own[top[0] - 1] += gap; ran.push([times[i - 1], times[i], top[0]]) }
          if (c > 0) open.push([c, bar++])
          else open.pop()
          const above = open.at(-1)
          yield {
            at: [...(top ? ['book'] : []), c > 0 ? 'starts' : 'ends'],
            say: `${top ? `From ${times[i - 1]} to ${times[i]} job ${top[0]} was on top and gets ${gap} s.` : i ? `From ${times[i - 1]} to ${times[i]} nothing was open, so no job gets this time.` : 'The first line.'} ${c > 0 ? (top ? `Now ${c === top[0] ? 'a new order for it' : `job ${c}`} interrupts it.` : `Job ${c} begins.`) : above ? `Now it ends, and job ${above[0]} goes on.` : 'Now it ends, and nothing is open.'}`,
            vars: { i, ...(top ? { gap } : {}) },
            bars: view(times[i], { pair: open.slice(0, -1).map((o) => o[1]), now: above ? [above[1]] : [], kept: range(0, ran.length - (top ? 1 : 0)).map((q) => bars.length + q), good: top ? [bars.length + ran.length - 1] : [] }),
            open: { cells: open.map((o) => o[0]), tone: above ? { now: [open.length - 1] } : {} }, own: { pairs: pairs(), tone: top ? { good: [top[0]] } : {} },
          }
        }
        yield { at: 'done', say: 'The last line of the picture is full. Each piece of it was given to one job.', vars: {}, bars: view(undefined, { good: ran.map((_, q) => bars.length + q) }), open: { cells: [] }, own: { pairs: pairs(), tone: { good: range(1, jobs + 1) } } }
        return own
      },
      code: {
        python: `
def work_times(jobs, diary, times):
    own, open_jobs = [0] * jobs, []                            #@ begin
    for i, entry in enumerate(diary):
        if open_jobs:
            own[open_jobs[-1] - 1] += times[i] - times[i - 1]  #@ book
        if entry > 0:
            open_jobs.append(entry)                            #@ starts
        else:
            open_jobs.pop()                                    #@ ends
    return own                                                 #@ done
`,
        js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), open = [];                      //@ begin
  for (let i = 0; i < diary.length; i++) {
    if (open.length) own[open.at(-1) - 1] += times[i] - times[i - 1];  //@ book
    if (diary[i] > 0) {
      open.push(diary[i]);                                             //@ starts
    } else {
      open.pop();                                                      //@ ends
    }
  }
  return own;                                                          //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] workTimes(int jobs, int[] diary, int[] times) {
    int[] own = new int[jobs];                                               //@ begin
    Deque<Integer> open = new ArrayDeque<>();                                //@ begin
    for (int i = 0; i < diary.length; i++) {
      if (!open.isEmpty()) own[open.peek() - 1] += times[i] - times[i - 1];  //@ book
      if (diary[i] > 0) {
        open.push(diary[i]);                                                 //@ starts
      } else {
        open.pop();                                                          //@ ends
      }
    }
    return own;                                                              //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> workTimes(int jobs, const vector<int>& diary, const vector<int>& times) {
  vector<int> own(jobs, 0), open;                                        //@ begin
  for (int i = 0; i < (int)diary.size(); i++) {
    if (!open.empty()) own[open.back() - 1] += times[i] - times[i - 1];  //@ book
    if (diary[i] > 0) {
      open.push_back(diary[i]);                                          //@ starts
    } else {
      open.pop_back();                                                   //@ ends
    }
  }
  return own;                                                            //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts the waiting too',
      js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), open = [];
  diary.forEach((c, i) => {
    if (c > 0) open.push(times[i]);
    else own[-c - 1] += times[i] - open.pop();
  });
  return own;
}
`,
    },
    {
      name: 'Takes a job away from all that wait',
      js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), open = [];
  diary.forEach((c, i) => {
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
      name: 'Keeps one start time for each job',
      js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), since = new Array(jobs).fill(0), open = [];
  diary.forEach((c, i) => {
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
      name: 'Gives the time to the job of the next line',
      js: `
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0);
  let open = 0;
  diary.forEach((c, i) => {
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
function workTimes(jobs, diary, times) {
  const own = new Array(jobs).fill(0), open = [];
  diary.forEach((c, i) => {
    if (i) own[(open.at(-1) ?? -diary[i - 1]) - 1] += times[i] - times[i - 1];
    if (c > 0) open.push(c);
    else open.pop();
  });
  return own;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the wait as work', text: 'The end minus the start is the time until a job was done, not the time it was worked on. Whatever interrupted it lies inside and has to come off.', wrong: 'Counts the waiting too', shows: { jobs: 2, diary: [1, 2, -2, -1], times: [0, 1, 4, 5] } },
    { title: 'Taking the same wait away twice', text: 'When 2 interrupts 1 and 3 interrupts 2, the time of 3 lies inside the time of 2 already. If 1 loses both, it loses the time of 3 twice. Only the job that was interrupted directly may lose it.', wrong: 'Takes a job away from all that wait', shows: { jobs: 3, diary: [1, 2, 3, -3, -2, -1], times: [0, 1, 2, 4, 5, 6] } },
    { title: 'One start time per job', text: 'The same job can be open twice. With one place for its start, the inner one writes over the outer one. Every beginning has a start of its own, so the starts go on the stack.', wrong: 'Keeps one start time for each job', shows: { jobs: 1, diary: [1, 1, -1, -1], times: [0, 2, 3, 7] } },
    { title: 'Asking the line behind the gap', text: 'The line that ends a gap says what happens next, not what was done before. When job 2 begins, the time up to now belongs to the job it interrupts. Ask the stack first, then change it.', wrong: 'Gives the time to the job of the next line', shows: { jobs: 2, diary: [1, 2, -2, -1], times: [0, 5, 6, 7] } },
    { title: 'Forgetting that nobody may be working', text: 'When the last open job ends, the stack is empty until the next one begins. Looking at its top then either fails or finds a job that is over. Check for the empty stack first.', wrong: 'Gives the idle time to the one that ended last', shows: { jobs: 2, diary: [1, -1, 2, -2], times: [0, 2, 8, 9] } },
  ],
  questions: [
    { q: 'What is the difference between own time and total time?', a: 'The total time of a job goes from its beginning to its end, with everything that came in between. The own time leaves that out. A job with a long total and a short own time was not much work, it mostly had to wait.' },
    { q: 'Why is the job that is worked on always on top of the stack?', a: 'A job has to end before the one it interrupted can go on. So jobs end in the opposite order of their beginnings, and the newest one that is open is the only one that is not waiting.' },
    { q: 'What if the diary marks whole seconds instead of moments?', a: 'Then an end at 6 may mean that second 6 was still used for the job. Add 1 to the time of every end before you start. After that all numbers are moments again, and nothing else changes.' },
    { q: 'What happens when the diary breaks off in the middle?', a: 'The jobs that are still open stay on the stack. Giving away each gap has booked everything up to the last line correctly. The way with the whole times has a problem there, because a job is only counted when it ends.' },
    { q: 'Where is the same calculation needed in programming?', a: 'In a profiler, which shows where a program is slow. A function that calls another one waits for it like a job that was interrupted. A flame graph draws the calls as bars, and the part of a bar that no other covers is its own time.' },
  ],
  related: ['decode-nested-repeats', 'are-the-brackets-closed-properly', 'round-robin-finish-order', 'can-this-be-the-order-of-leaving'],
}
