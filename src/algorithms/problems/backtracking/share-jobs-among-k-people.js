const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
const listed = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const people = (n) => (n === 1 ? '1 person' : `${n} people`)
const WORK = { type: 'intervals', label: 'one line for each person, in minutes' }
// Everybody's jobs one after the other. shares: for each person the jobs in their order
function plan(shares, { now, tone = {}, at } = {}) {
  const bars = [], row = [], marks = Object.fromEntries(Object.keys(tone).map((k) => [k, []]))
  shares.forEach((jobs, p) => {
    let from = 0
    jobs.forEach((m, i) => {
      for (const k of Object.keys(tone)) if (tone[k].includes(p) && !(now === p && i === jobs.length - 1)) marks[k].push(bars.length)
      if (now === p && i === jobs.length - 1) (marks.now ??= []).push(bars.length)
      bars.push([from, from + m, m]); row.push(p); from += m
    })
  })
  return { bars, row, tone: marks, ...(at && { at }) }
}
const loadsOf = (shares) => shares.map(sumOf)
// The table of the last approach for one limit: how early each set of jobs can end, and which job is last there
function tableFor(minutes, limit) {
  const n = minutes.length, ends = [0], last = [-1]
  const endWith = (group, i) => { const end = ends[group ^ (1 << i)], used = end % limit; return (used + minutes[i] > limit ? end + limit - used : end) + minutes[i] }
  for (let group = 1; group < 1 << n; group++) {
    ends[group] = Infinity
    for (let i = 0; i < n; i++) if ((group >> i) & 1 && endWith(group, i) < ends[group]) { ends[group] = endWith(group, i); last[group] = i }
  }
  const order = []
  for (let group = (1 << n) - 1; group; group ^= 1 << last[group]) order.unshift([ends[group] - minutes[last[group]], ends[group], minutes[last[group]]])
  return { ends, order, endWith }
}
const HARD = [9909, 9882, 9496, 9204, 9158, 9132, 9127, 9110, 9095, 9048, 9046, 9040, 9028, 9028]
const SPREAD = [9962, 9692, 9664, 9012, 8482, 3831, 1493, 1220, 483, 338, 124, 96, 1, 1]

export default {
  rank: 18014,
  title: 'Share jobs among k people',
  known: ['makespan scheduling'],
  also: ['minimum time to finish all jobs', 'minimize the maximum working time', 'identical parallel machines'],
  level: 'hard',
  sections: ['binary-search', 'bits'],
  parts: { backtracking: 'combination-sum', 'binary-search': 'on-the-answer', bits: 'bitmasks' },
  tags: ['backtracking', 'binary search', 'bitmask', 'dynamic programming'],
  topics: [],
  about: 'The costumes for a play are spread over the tailors, and all begin at the same time. How early can the last one be finished?',

  task: [
    'A theatre needs new costumes. `minutes[i]` says how long the sewing of costume i takes, and there are `people` tailors. Each costume is made by one of them from beginning to end.',
    'All tailors begin at the same moment and work without a break. Everybody can make any costume, and somebody may also get none at all.',
    'Return the earliest minute at which all costumes can be done.',
  ],
  call: {
    name: 'earliestEnd',
    takes: {
      minutes: { type: 'int[]', label: 'Minutes for each costume', min: 1, max: 10000, least: 1, upTo: 14, most: 7 },
      people: { type: 'int', label: 'Number of tailors', min: 1, max: 10, most: 5 },
    },
    gives: 'int',
  },
  examples: [
    { in: { minutes: [15, 30, 40, 35, 25], people: 2 }, out: 75, why: 'One gets 40 and 35, the other 15, 30 and 25, which is done after 70 minutes. All of it takes 145 minutes, so with two people it cannot be less than 73, and with these numbers 73 and 74 cannot be made.' },
    { in: { minutes: [50, 20, 10], people: 2 }, out: 50, why: 'The costume of 50 minutes cannot be shared. Meanwhile the other one makes the two small ones.' },
    { in: { minutes: [45, 20, 30], people: 4 }, out: 45, why: 'Everybody gets one costume at most, and one tailor has none. The longest one decides.' },
  ],
  limits: [
    { is: '1 to 14 costumes', so: 'With five tailors that makes 6 billion ways to share them, with ten 100 trillion. But there are only 16,384 sets of costumes.' },
    { is: '1 to 10 tailors' },
    { is: 'Each costume takes 1 to 10,000 minutes', so: 'All together that is at most 140,000 minutes. This number is too large for a table of sums by people.' },
  ],
  hints: [
    'Two tailors who have the same amount of work so far are the same choice. And does it make a difference whether you place the large costumes first or last?',
    'Turn the question round: can everything be done within 80 minutes? If you can answer that, a few well chosen questions lead to the smallest such number.',
    'For a fixed limit, let the tailors work one after the other instead of at the same time. What do you have to know about a set of costumes that is already sewn?',
  ],
  asks: {
    views: { work: WORK },
    *steps({ minutes }) {
      const [a, b, c, d, e] = minutes
      yield { say: 'Five costumes, and the number of minutes for each. They are spread over two tailors.', work: plan([[a, b, c, d, e]]) }
      yield { say: 'Both begin at 0. Here one of them needs 85 minutes and the other 60. All is done after 85.', work: plan([[a, b, c], [d, e]], { at: { end: 85 }, tone: { bad: [0] } }) }
      yield { say: 'A costume cannot be cut in two. So 73 minutes, half of all work rounded up, is out of reach here.', work: plan([[a, b, c, d, e]], { at: { half: 73 } }) }
      yield { say: 'With 40 and 35 on one side and 15, 30 and 25 on the other all is done after 75 minutes. It does not get better. Return 75.', work: plan([[c, d], [a, b, e]], { at: { end: 75 }, tone: { good: [0, 1] } }) }
    },
  },
  hidden: [
    { name: 'One costume, one tailor', in: { minutes: [1], people: 1 }, breaks: 'Beginning with a best time of 0. The smallest input still takes one minute.' },
    { name: 'One tailor for everything', in: { minutes: [7, 12, 3, 9], people: 1 }, breaks: 'Looking for a way to share. There is one tailor, so the answer is the sum of all minutes.' },
    { name: 'Hardly any work', in: { minutes: [8, 5], people: 6 }, breaks: 'Asking for work for everybody. Four tailors stay idle, and all is done after 8 minutes.', catches: ['Says 0 when there are more tailors than costumes'] },
    { name: 'The long one comes last', in: { minutes: [4, 4, 4, 12], people: 2 }, breaks: 'Giving the next costume to whoever is free. The one of 12 minutes then begins after 4, and it should begin at once.', catches: ['Gives the next costume to whoever is free'] },
    { name: 'Two long, three short', in: { minutes: [21, 21, 14, 14, 14], people: 2 }, breaks: 'Placing the longest first. One gets 21 + 14 + 14 = 49, and with 21 + 21 and 14 + 14 + 14 it takes 42.', catches: ['Longest first, to whoever is free', 'Gives the next costume to whoever is free'] },
    { name: 'Does not divide', in: { minutes: [10, 10, 10], people: 2 }, breaks: 'Dividing the sum by the number of tailors. That gives 15, but two of the costumes have to go to one of them.', catches: ['Divides the sum by the tailors'] },
    { name: 'Neighbours do not fit', in: { minutes: [6, 1, 7, 2, 6, 2], people: 3 }, breaks: 'Cutting the list into three stretches. The order of the costumes means nothing, so 6 and 2 may go together.', catches: ['Keeps the costumes in their order'] },
    { name: 'Fourteen of the largest', make: (r, n = 14) => ({ minutes: Array(n).fill(10000), people: 5 }), want: () => 30000, breaks: 'Trying equal costumes and equal tailors in every order. There is one way worth looking at, and 6 billion that look different.', catches: ['every-sharing', 'Divides the sum by the tailors'] },
    { name: 'Fourteen nearly equal', make: () => ({ minutes: [...HARD], people: 5 }), breaks: 'Stopping at the first good result, or not stopping at all. Here the best is far above the fair share, so a search finds no early end.', catches: ['every-sharing', 'Divides the sum by the tailors', 'Longest first, to whoever is free'] },
    { name: 'Fourteen by chance', make: (r) => ({ minutes: r.ints(14, 1, 10000), people: 6 }), breaks: 'Giving each costume to each tailor in turn: 6 to the power of 14 ways are 78 billion.', catches: ['every-sharing', 'Gives the next costume to whoever is free'] },
    { name: 'Nobody has an idle minute', make: () => ({ minutes: [7405, 1624, 1160, 9810, 6538, 5582, 4622, 5993, 8017, 3676, 1410, 790, 5022, 3079], people: 4 }), want: () => 16182, breaks: 'Guessing. The work can be cut into four exactly equal parts, but in one single way. Of 200,000 shuffled orders about one hits it, and the longest first misses it too.', catches: ['every-sharing: python, js', 'Longest first, to whoever is free'], near: ['every-sharing: java, cpp'] },
    { name: 'Ten tailors, large and tiny', make: (r) => ({ minutes: r.shuffle([...SPREAD]), people: 10 }), want: () => 9962, breaks: 'Filling the first tailor as long as possible. A search that always begins with the same one makes 47 million calls here.', catches: ['every-sharing'] },
  ],
  random: (r) => { const n = r.int(1, 7), high = r.pick([6, 12, 40]); return { minutes: r.ints(n, 1, high), people: r.chance(0.15) ? r.int(1, 5) : r.int(2, 3) } },

  approaches: [
    {
      id: 'every-sharing',
      name: 'Every costume to every tailor',
      time: 'O(kⁿ)', space: 'O(n + k)',
      cost: 'For n costumes and k tailors: each costume can go to each of them, which gives kⁿ ways. With 5 costumes and 2 tailors that is 32, with 14 and 10 it is 100 trillion.',
      idea: [
        'Take the costumes one after the other. Give the first to the first tailor and go on with the next costume. Afterwards take it back and give it to the second tailor, and so on.',
        'When all are given away, the tailor with the most work says when this way is done. Keep the smallest of these times.',
      ],
      right: 'Each way to share is one row of decisions, a tailor for every costume, and the search goes through all such rows. For each of them the time is that of the busiest tailor, because all begin together. The smallest of all is the answer.',
      use: 'For up to about 8 costumes, and to check a quicker way.',
      views: { work: WORK },
      *steps({ minutes, people: k }) {
        const shares = Array.from({ length: k }, () => []), ways = []
        let best = sumOf(minutes)
        const give = (i) => {
          if (i === minutes.length) { const end = Math.max(...loadsOf(shares)), before = best; best = Math.min(best, end); ways.push({ shares: shares.map((s) => [...s]), end, before, best }); return }
          for (const mine of shares) { mine.push(minutes[i]); give(i + 1); mine.pop() }
        }
        give(0)
        const show = new Set([...ways.keys()].filter((i) => i < 4 || ways[i].end < ways[i].before).slice(0, 14)), all = ways.length.toLocaleString('en-US')
        yield { at: 'begin', say: `If one tailor makes everything, it takes ${best = sumOf(minutes)} minutes. That is the time to beat.`, vars: { best }, work: plan([minutes]) }
        let passed = 0
        for (const [i, way] of ways.entries()) {
          if (!show.has(i)) { passed++; continue }
          const loads = loadsOf(way.shares), less = way.end < way.before, skipped = passed ? `${passed.toLocaleString('en-US')} ${passed === 1 ? 'way was' : 'ways were'} not better. ` : ''
          passed = 0
          yield { at: ['give', 'all'], say: `${skipped}Way ${(i + 1).toLocaleString('en-US')}: ${k === 1 ? `done after ${way.end}` : k < 5 ? `${listed(loads)} minutes of work, done after ${way.end}` : `done after ${way.end}`}. ${less ? 'That is the best so far.' : `The best stays ${way.best}.`}`, vars: { best: way.best }, work: plan(way.shares, { at: { end: way.end }, tone: less ? { good: way.shares.map((_, p) => p) } : {} }) }
        }
        const end = ways.at(-1).best, which = ways.find((w) => w.end === end)
        yield { at: 'end', say: `${ways.length === 1 ? 'There is only this way' : `All ${all} ways are tried`}. Return ${end}.`, vars: { best: end }, work: plan(which.shares, { at: { end }, tone: { good: which.shares.map((_, p) => p) } }) }
        return end
      },
      code: {
        python: `
def earliest_end(minutes, people):
    load = [0] * people
    best = sum(minutes)                                   #@ begin

    def give(i):
        nonlocal best
        if i == len(minutes):
            best = min(best, max(load))                   #@ all
            return
        for p in range(people):
            load[p] += minutes[i]                         #@ give
            give(i + 1)
            load[p] -= minutes[i]

    give(0)
    return best                                           #@ end
`,
        js: `
function earliestEnd(minutes, people) {
  const load = new Array(people).fill(0);
  let best = minutes.reduce((a, b) => a + b, 0);          //@ begin

  function give(i) {
    if (i === minutes.length) {
      best = Math.min(best, Math.max(...load));           //@ all
      return;
    }
    for (let p = 0; p < people; p++) {
      load[p] += minutes[i];                              //@ give
      give(i + 1);
      load[p] -= minutes[i];
    }
  }

  give(0);
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] minutes, load;
  static int best;

  static void give(int i) {
    if (i == minutes.length) {
      best = Math.min(best, Arrays.stream(load).max().getAsInt());   //@ all
      return;
    }
    for (int p = 0; p < load.length; p++) {
      load[p] += minutes[i];                              //@ give
      give(i + 1);
      load[p] -= minutes[i];
    }
  }

  static int earliestEnd(int[] costumes, int people) {
    minutes = costumes;
    load = new int[people];
    best = Arrays.stream(minutes).sum();                  //@ begin
    give(0);
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> minutes, load_of;
int best;

void give(int i) {
  if (i == (int)minutes.size()) {
    best = min(best, *max_element(load_of.begin(), load_of.end()));   //@ all
    return;
  }
  for (int& load : load_of) {
    load += minutes[i];                                   //@ give
    give(i + 1);
    load -= minutes[i];
  }
}

int earliestEnd(const vector<int>& costumes, int people) {
  minutes = costumes;
  load_of.assign(people, 0);
  best = accumulate(minutes.begin(), minutes.end(), 0);   //@ begin
  give(0);
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'long-ones-first',
      name: 'Long ones first, and never the same twice',
      time: 'O(kⁿ)', space: 'O(n · k)',
      cost: 'In the worst case the bound stays, but nearly all of it is cut off. The worst list that a long search for bad ones has found, 14 costumes for 5 tailors, makes 99,978 calls instead of 6 billion ways.',
      idea: [
        'Place the long costumes first, while there is still a choice. Each time begin with the tailor who has the least work. The very first way is then a good one, and it gives a time to beat.',
        'Three rules cut the search. If two tailors have the same work so far, try only one of them. If a costume would bring a tailor to the best time or beyond, leave it. And if the best time equals the fair share, stop: nothing can be better.',
        'The fair share is the sum of all minutes divided by the tailors, rounded up, or the longest costume if that takes longer.',
      ],
      right: 'Two tailors with equal work can change places without changing any end, so one of them stands for both. A way in which somebody reaches the best time cannot beat it. And no way ends before the fair share, because then less than all the work would be done. So everything that is skipped is no better than what is kept.',
      use: 'When a good result is needed quickly, or when there are more costumes than a table of sets can hold. There is no promise about the time.',
      views: { work: WORK },
      *steps({ minutes, people: k }) {
        const jobs = [...minutes].sort((a, b) => b - a), shares = Array.from({ length: k }, () => []), sum = sumOf(jobs), fair = Math.max(jobs[0], Math.ceil(sum / k)), events = []
        let best = sum
        const draw = (at, say, vars, now, tone = {}, end = best, lie = shares) => ({ at, say, vars, work: plan(lie, { now, tone, at: { fair, ...(end !== fair && { best: end }) } }) })
        yield { at: 'begin', say: `The longest first: ${listed(jobs)}. Nothing can end before ${fair}, ${fair === jobs[0] && fair !== Math.ceil(sum / k) ? 'the longest one' : 'the fair share'}. The time to beat is the sum, ${sum}.`, vars: { fair, best }, work: plan([jobs], { at: { fair } }) }
        const give = (i) => {
          if (i === jobs.length) { best = Math.max(...loadsOf(shares)); events.push({ done: true, shares: shares.map((s) => [...s]), best }); return }
          const order = [...shares.keys()].sort((a, b) => sumOf(shares[a]) - sumOf(shares[b]) || a - b)
          let before = -1, tried = 0
          for (const p of order) {
            const load = sumOf(shares[p])
            if (best === fair) return
            if (load + jobs[i] >= best) { if (!tried) events.push({ stop: true, job: jobs[i], load, shares: shares.map((s) => [...s]), best }); return }
            if (load === before) continue
            before = load
            tried++
            shares[p].push(jobs[i])
            events.push({ job: jobs[i], p, load, again: tried > 1, twin: shares.some((s, q) => q !== p && sumOf(s) === load), shares: shares.map((s) => [...s]), best })
            give(i + 1)
            shares[p].pop()
          }
        }
        give(0)
        const HEAD = 30, cutAt = events.length > HEAD + 3 ? HEAD : events.length
        for (const [n, e] of events.entries()) {
          const lastDone = events.findLastIndex((x) => x.done)
          if (n >= cutAt && n !== lastDone) continue
          const more = n > cutAt ? `${n - cutAt} steps later: ` : ''
          if (e.done) yield draw('done', `${more}${more ? 'a' : 'A'}ll are given away, and the last one is done after ${e.best}. ${e.best === fair ? 'That is the fair share, so nothing can be better.' : 'From now on everybody has to stay below that.'}`, { best: e.best }, undefined, { good: e.shares.map((_, p) => p) }, e.best, e.shares)
          else if (e.stop) yield draw('full', `${e.job} more would bring even the one with the least work, ${e.load}, to ${e.load + e.job}. That is not below ${e.best}: take one back.`, { best: e.best }, undefined, { bad: e.shares.flatMap((s, p) => (sumOf(s) === e.load ? [p] : [])) }, e.best, e.shares)
          else yield draw('give', e.again ? `Now ${e.job} goes to somebody with more work, ${e.load} + ${e.job} = ${e.load + e.job}.` : e.load ? `${e.job} goes to the one with the least work: ${e.load} + ${e.job} = ${e.load + e.job}.` : `${e.job} goes to somebody who has nothing yet.${e.twin ? ' The others with nothing would be the same choice.' : ''}`, { best: e.best }, e.p, {}, e.best, e.shares)
        }
        const last = events.findLast((e) => e.done)
        yield draw('end', last ? `${best === fair ? 'The search is over' : 'No other way stays below that'}. Return ${best}.` : `There is no other way than one after the other. Return ${best}.`, { best }, undefined, { good: [...shares.keys()] }, best, last ? last.shares : [jobs])
        return best
      },
      code: {
        python: `
def earliest_end(minutes, people):
    jobs = sorted(minutes, reverse=True)                  #@ begin
    load = [0] * people
    best = sum(jobs)                                      #@ begin
    fair = max(jobs[0], (best + people - 1) // people)    #@ begin

    def give(i):
        nonlocal best
        if i == len(jobs):
            best = max(load)                              #@ done
            return
        before = -1
        for p in sorted(range(people), key=lambda p: load[p]):
            if best == fair or load[p] + jobs[i] >= best:
                return                                    #@ full
            if load[p] == before:
                continue
            before = load[p]
            load[p] += jobs[i]                            #@ give
            give(i + 1)
            load[p] -= jobs[i]

    give(0)
    return best                                           #@ end
`,
        js: `
function earliestEnd(minutes, people) {
  const jobs = [...minutes].sort((a, b) => b - a);        //@ begin
  const load = new Array(people).fill(0);
  let best = jobs.reduce((a, b) => a + b, 0);             //@ begin
  const fair = Math.max(jobs[0], Math.ceil(best / people));   //@ begin

  function give(i) {
    if (i === jobs.length) {
      best = Math.max(...load);                           //@ done
      return;
    }
    let before = -1;
    const order = [...load.keys()].sort((a, b) => load[a] - load[b]);
    for (const p of order) {
      if (best === fair || load[p] + jobs[i] >= best) return;   //@ full
      if (load[p] === before) continue;
      before = load[p];
      load[p] += jobs[i];                                 //@ give
      give(i + 1);
      load[p] -= jobs[i];
    }
  }

  give(0);
  return best;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] jobs, load;
  static int best, fair;

  // jobs are in rising order, so the longest one is the last
  static void give(int i) {
    if (i < 0) {
      best = Arrays.stream(load).max().getAsInt();        //@ done
      return;
    }
    Integer[] order = new Integer[load.length];
    for (int p = 0; p < load.length; p++) order[p] = p;
    Arrays.sort(order, (a, b) -> load[a] - load[b]);
    int before = -1;
    for (int p : order) {
      if (best == fair || load[p] + jobs[i] >= best) return;   //@ full
      if (load[p] == before) continue;
      before = load[p];
      load[p] += jobs[i];                                 //@ give
      give(i - 1);
      load[p] -= jobs[i];
    }
  }

  static int earliestEnd(int[] minutes, int people) {
    jobs = minutes.clone();                               //@ begin
    Arrays.sort(jobs);                                    //@ begin
    load = new int[people];
    best = Arrays.stream(jobs).sum();                     //@ begin
    fair = Math.max(jobs[jobs.length - 1], (best + people - 1) / people);   //@ begin
    give(jobs.length - 1);
    return best;                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> jobs, load_of;
int best, fair;

void give(int i) {
  if (i == (int)jobs.size()) {
    best = *max_element(load_of.begin(), load_of.end());  //@ done
    return;
  }
  vector<int> order(load_of.size());
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [](int a, int b) { return load_of[a] < load_of[b]; });
  int before = -1;
  for (int p : order) {
    if (best == fair || load_of[p] + jobs[i] >= best) return;   //@ full
    if (load_of[p] == before) continue;
    before = load_of[p];
    load_of[p] += jobs[i];                                //@ give
    give(i + 1);
    load_of[p] -= jobs[i];
  }
}

int earliestEnd(const vector<int>& minutes, int people) {
  jobs = minutes;                                         //@ begin
  sort(jobs.rbegin(), jobs.rend());                       //@ begin
  load_of.assign(people, 0);
  best = accumulate(jobs.begin(), jobs.end(), 0);         //@ begin
  fair = max(jobs[0], (best + people - 1) / people);      //@ begin
  give(0);
  return best;                                            //@ end
}
`,
      },
    },
    {
      id: 'one-after-the-other',
      name: 'Guess the time, and let them work in a row',
      time: 'O(2ⁿ · n · log S)', space: 'O(2ⁿ)',
      cost: 'S is the sum of all minutes. For 14 costumes the table has 16,384 sets, and each looks at the costumes in it. At most 18 guesses are needed, so it takes about 2 million small steps, whatever the numbers are.',
      idea: [
        'Ask an easier question: can all be done within a limit, say 80 minutes? If yes, every larger limit works too. So the smallest one is found by halving the range again and again.',
        'For a fixed limit let the tailors work one after the other: the first from minute 0 to 80, the second from 80 to 160, and so on. That changes nothing, only that now all costumes lie on a single line.',
        'For each set of costumes note how early it can end on this line. One of them is the last. Without it the set is smaller and already known. If it does not fit before the next multiple of the limit, it begins there, with the next tailor. All is done in time if the set of all ends within the last tailor\'s turn.',
      ],
      right: 'An earlier end is never worse: whatever follows a later end can follow the earlier one too, and it will not be done later. So one number for each set is enough. Every order has a last costume, and all of them are tried, so the number is the earliest one. Since a limit that works keeps working when it grows, halving the range cannot miss the smallest.',
      use: 'When there are up to about 15 or 20 things, and the time has to be safe for every input.',
      views: { days: { type: 'intervals', label: 'above the turns, below the costumes on one line' }, lasts: { type: 'map', label: 'end of all, if this one is last' } },
      *steps({ minutes, people: k }) {
        const n = minutes.length, sum = sumOf(minutes), full = (1 << n) - 1
        let low = Math.max(...minutes, Math.ceil(sum / k)), high = sum
        const turns = (limit, order, tone, lasts, good) => {
          const bars = [...Array.from({ length: k }, (_, p) => [p * limit, (p + 1) * limit, k < 4 ? `tailor ${p + 1}` : `${p + 1}`]), ...order]
          return { days: { bars, row: bars.map((_, i) => (i < k ? 0 : 1)), tone: { gone: Array.from({ length: k }, (_, p) => p), [tone]: order.map((_, i) => k + i) } }, lasts: { pairs: lasts, tone: { [tone]: good } } }
        }
        const named = (i) => (minutes.indexOf(minutes[i]) === i ? `${minutes[i]}` : `${minutes[i]} (${minutes.slice(0, i + 1).filter((m) => m === minutes[i]).length})`)
        yield { at: 'begin', say: `All work is ${sum} minutes. So the answer lies between ${low}, ${low === Math.ceil(sum / k) ? 'the fair share' : 'the longest costume'}, and ${high}.`, vars: { low, high }, ...turns(low, [], 'now', [], []) }
        for (let first = true; low < high; first = false) {
          const middle = (low + high) >> 1, { ends, order, endWith } = tableFor(minutes, middle)
          const lasts = minutes.map((_, i) => [named(i), endWith(full, i)]), winner = lasts.findIndex(([, end]) => end === ends[full])
          if (first) {
            yield { at: ['middle', 'table'], say: `Guess ${middle}. Each tailor gets ${middle} minutes of one long line${k > 1 ? ', one after the other' : ''}.`, vars: { low, high, middle }, ...turns(middle, [], 'now', [], []) }
            if (n > 1) yield { at: ['last'], say: `For every set the table knows the earliest end. For all ${n} together, try each costume as the last one. ${ends[full]} is the best.`, vars: { middle }, ...turns(middle, order, 'now', lasts, [lasts[winner][0]]) }
          }
          const fits = ends[full] <= k * middle, over = order.findIndex(([, end]) => end > k * middle)
          const move = order.some(([from], i) => from > (i ? order[i - 1][1] : 0))
          const say = `${first ? '' : `Guess ${middle}. `}The best order ends at ${ends[full]}, and ${k === 1 ? 'the turn is' : `the ${k} turns are`} over at ${k * middle}. ${fits ? `${move ? 'With a gap it still fits' : 'It fits'}, so look at ${middle} and below.` : `${order[over][2]} is too late, so it takes ${middle + 1} or more.`}`
          yield { at: [...(first ? [] : ['middle']), 'last', fits ? 'less' : 'more'], say, vars: fits ? { low, high: middle, middle } : { low: middle + 1, high, middle }, ...turns(middle, order, fits ? 'good' : 'bad', lasts, [lasts[winner][0]]) }
          if (fits) high = middle
          else low = middle + 1
        }
        const { ends, order, endWith } = tableFor(minutes, low), lasts = minutes.map((_, i) => [named(i), endWith(full, i)])
        yield { at: 'end', say: `Nothing is left between low and high. Return ${low}.`, vars: { low, high }, ...turns(low, order, 'good', lasts, lasts.filter(([, end]) => end === ends[full]).slice(0, 1).map(([name]) => name)) }
        return low
      },
      code: {
        python: `
def earliest_end(minutes, people):
    n = len(minutes)

    def enough(limit):
        ends = [0] * (1 << n)                             #@ table
        for group in range(1, 1 << n):
            ends[group] = n * limit
            for i in range(n):
                if group >> i & 1:
                    end = ends[group ^ 1 << i]            #@ last
                    used = end % limit                    #@ last
                    if used + minutes[i] > limit:         #@ last
                        end += limit - used
                    ends[group] = min(ends[group], end + minutes[i])   #@ last
        return ends[-1] <= people * limit

    high = sum(minutes)                                   #@ begin
    low = max(max(minutes), (high + people - 1) // people)   #@ begin
    while low < high:
        middle = (low + high) // 2                        #@ middle
        if enough(middle):
            high = middle                                 #@ less
        else:
            low = middle + 1                              #@ more
    return low                                            #@ end
`,
        js: `
function earliestEnd(minutes, people) {
  const n = minutes.length;

  function enough(limit) {
    const ends = new Array(1 << n).fill(n * limit);       //@ table
    ends[0] = 0;
    for (let group = 1; group < 1 << n; group++) {
      for (let i = 0; i < n; i++) {
        if ((group >> i & 1) === 0) continue;
        let end = ends[group ^ 1 << i];                   //@ last
        const used = end % limit;                         //@ last
        if (used + minutes[i] > limit) end += limit - used;   //@ last
        ends[group] = Math.min(ends[group], end + minutes[i]);   //@ last
      }
    }
    return ends[ends.length - 1] <= people * limit;
  }

  let high = minutes.reduce((a, b) => a + b, 0);          //@ begin
  let low = Math.max(...minutes, Math.ceil(high / people));   //@ begin
  while (low < high) {
    const middle = low + high >> 1;                       //@ middle
    if (enough(middle)) high = middle;                    //@ less
    else low = middle + 1;                                //@ more
  }
  return low;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean enough(int[] minutes, int people, int limit) {
    int n = minutes.length;
    int[] ends = new int[1 << n];                         //@ table
    for (int group = 1; group < 1 << n; group++) {
      ends[group] = n * limit;
      for (int i = 0; i < n; i++) {
        if ((group >> i & 1) == 0) continue;
        int end = ends[group ^ 1 << i];                   //@ last
        int used = end % limit;                           //@ last
        if (used + minutes[i] > limit) end += limit - used;   //@ last
        ends[group] = Math.min(ends[group], end + minutes[i]);   //@ last
      }
    }
    return ends[(1 << n) - 1] <= people * limit;
  }

  static int earliestEnd(int[] minutes, int people) {
    int high = Arrays.stream(minutes).sum();              //@ begin
    int longest = Arrays.stream(minutes).max().getAsInt();   //@ begin
    int low = Math.max(longest, (high + people - 1) / people);   //@ begin
    while (low < high) {
      int middle = (low + high) / 2;                      //@ middle
      if (enough(minutes, people, middle)) high = middle;   //@ less
      else low = middle + 1;                              //@ more
    }
    return low;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

bool enough(const vector<int>& minutes, int people, int limit) {
  int n = minutes.size();
  vector<int> ends(1 << n);                               //@ table
  for (int group = 1; group < 1 << n; group++) {
    ends[group] = n * limit;
    for (int i = 0; i < n; i++) {
      if ((group >> i & 1) == 0) continue;
      int end = ends[group ^ 1 << i];                     //@ last
      int used = end % limit;                             //@ last
      if (used + minutes[i] > limit) end += limit - used;   //@ last
      ends[group] = min(ends[group], end + minutes[i]);   //@ last
    }
  }
  return ends.back() <= people * limit;
}

int earliestEnd(const vector<int>& minutes, int people) {
  int high = accumulate(minutes.begin(), minutes.end(), 0);   //@ begin
  int longest = *max_element(minutes.begin(), minutes.end());   //@ begin
  int low = max(longest, (high + people - 1) / people);   //@ begin
  while (low < high) {
    int middle = (low + high) / 2;                        //@ middle
    if (enough(minutes, people, middle)) high = middle;   //@ less
    else low = middle + 1;                                //@ more
  }
  return low;                                             //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Gives the next costume to whoever is free',
      js: `
function earliestEnd(minutes, people) {
  const load = new Array(people).fill(0);
  for (const m of minutes) load[load.indexOf(Math.min(...load))] += m;
  return Math.max(...load);
}
`,
    },
    {
      name: 'Longest first, to whoever is free',
      js: `
function earliestEnd(minutes, people) {
  const load = new Array(people).fill(0);
  for (const m of [...minutes].sort((a, b) => b - a)) load[load.indexOf(Math.min(...load))] += m;
  return Math.max(...load);
}
`,
    },
    {
      name: 'Divides the sum by the tailors',
      js: `
function earliestEnd(minutes, people) {
  const sum = minutes.reduce((a, b) => a + b, 0);
  return Math.max(...minutes, Math.ceil(sum / people));
}
`,
    },
    {
      name: 'Keeps the costumes in their order',
      js: `
function earliestEnd(minutes, people) {
  const enough = (limit) => {
    let used = 1, load = 0;
    for (const m of minutes) {
      if (load + m > limit) { used++; load = 0; }
      load += m;
    }
    return used <= people;
  };
  let low = Math.max(...minutes), high = minutes.reduce((a, b) => a + b, 0);
  while (low < high) {
    const middle = low + high >> 1;
    if (enough(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}
`,
    },
    {
      name: 'Says 0 when there are more tailors than costumes',
      js: `
function earliestEnd(minutes, people) {
  let best = minutes.length < people ? 0 : Infinity;
  const load = new Array(people).fill(0);
  function give(i) {
    if (i === minutes.length) {
      if (!load.includes(0)) best = Math.min(best, Math.max(...load));
      return;
    }
    if (Math.max(...load) >= best) return;
    for (let p = 0; p < people; p++) {
      load[p] += minutes[i];
      give(i + 1);
      load[p] -= minutes[i];
      if (load[p] === 0) break;
    }
  }
  give(0);
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Whoever is free takes the next one', text: 'That is what happens in a real workshop, and it is not bad. But a long costume that comes late begins late, and then everybody waits for one person.', wrong: 'Gives the next costume to whoever is free', shows: { minutes: [5, 10, 15], people: 2 } },
    { title: 'Sorting is not enough either', text: 'With the longest first the result is at most a third above the best, and it often is the best. To be sure, you have to take back decisions. Use this way for a first time to beat.', wrong: 'Longest first, to whoever is free', shows: { minutes: [9, 9, 6, 6, 6], people: 2 } },
    { title: 'The fair share is only a bound', text: 'Nobody can be quicker than the sum divided by the people. But costumes cannot be cut, and then there may be no way to reach it.', wrong: 'Divides the sum by the tailors', shows: { minutes: [8, 8, 8], people: 2 } },
    { title: 'Mixing it up with the list that is cut', text: 'There is a question that looks the same, in which the order has to stay and each person gets a stretch of the list. There a simple walk decides whether a limit is enough. Here any costumes may go together.', wrong: 'Keeps the costumes in their order', shows: { minutes: [4, 10, 6], people: 2 } },
  ],
  questions: [
    { q: 'Why try the tailor with the least work first?', a: 'Because the first complete way is good then, and it cuts the rest. For one of the hidden lists, a search that always begins with the first tailor makes 47 million calls. With the least work first it is done after 15.' },
    { q: 'Why can the tailors stand one after the other on a line?', a: 'Because they do not influence each other. What counts is only which costumes lie together within one limit. On the line, one number says both how many tailors are used up and how far the current one has got.' },
    { q: 'Is there a quick way for hundreds of costumes?', a: 'None is known that always finds the best, already with two people. With small numbers a table of reachable sums helps for two. Otherwise longest first gives a result that is good enough for most purposes.' },
    { q: 'What about a table over sets for each number of tailors?', a: 'It works: the best for a set and k people comes from every part of the set that the last one takes. That looks at 3ⁿ pairs for each tailor, 4,782,969 for 14 costumes, and is slower than the line.' },
    { q: 'Would it be quicker if somebody could help with a costume?', a: 'If work may be handed over at any minute, the fair share can always be reached: the sum divided by the people, or the longest costume. Only because each costume stays with one person is the question hard.' },
  ],
  related: ['split-into-k-equal-groups', 'split-a-list-so-the-largest-part-is-small', 'two-groups-of-equal-size-with-the-closest-sums'],
}
