const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const letter = (g) => 'ABCDEF'[g]
const names = (list) => words(list.map(letter))
const stations = (list) => `${list.length === 1 ? 'station' : 'stations'} ${words(list)}`
const LABELS = { times: 'when each gondola runs, hour by hour', map: 'stations, and the gondolas between them' }
const runs = (gondolas, hour) => range(0, gondolas.length).filter((g) => gondolas[g][2] <= hour && hour < gondolas[g][3])
const marks = (answer) => ({ answers: answer.map((x) => (x === null ? '–' : x ? '✓' : '✗')).join(' ') })
// Everybody who hangs together with a station by way of these gondolas
function group(start, gondolas, list) {
  const seen = [start]
  for (const x of seen) for (const g of list) {
    const [a, b] = gondolas[g]
    if (a === x && !seen.includes(b)) seen.push(b)
    if (b === x && !seen.includes(a)) seen.push(a)
  }
  return seen.sort((a, b) => a - b)
}
// Places for up to six stations, two rows. Two gondolas between the same stations share a line.
const SPOTS = [[0, 0.1], [1, 0], [2, 0.1], [1, 0.62], [2, 0.52], [0, 0.52]]
function map(n, gondolas, there, more = {}) {
  const lines = new Map()
  gondolas.forEach(([a, b], g) => { const key = `${Math.min(a, b)},${Math.max(a, b)}`; lines.set(key, [...(lines.get(key) ?? []), g]) })
  const ends = (g) => [Math.min(...gondolas[g].slice(0, 2)), Math.max(...gondolas[g].slice(0, 2))], now = more.now ?? [], tone = (list) => [...new Map(list.map((g) => [String(ends(g)), ends(g)])).values()]
  const on = tone(now), blue = tone(there).filter((e) => !on.some((x) => String(x) === String(e))), off = [...lines.keys()].map((k) => k.split(',').map(Number)).filter((e) => ![...on, ...blue].some((x) => String(x) === String(e)))
  return { nodes: range(0, n), edges: [...lines].map(([key, list]) => [...key.split(',').map(Number), list.map(letter).join('')]), pos: SPOTS.slice(0, n), paths: { now: on, pair: blue, gone: off }, tone: more.tone ?? {} }
}
// One bar for each gondola, those that do not overlap in one line
function times(gondolas, tone = {}, hour = null) {
  const free = [], row = gondolas.map(([, , start, stop]) => { let r = free.findIndex((x) => x <= start); if (r < 0) r = free.length; free[r] = stop; return r })
  return { bars: gondolas.map(([, , start, stop], g) => [start, stop, letter(g)]), row, tone, at: { hour: hour === null ? null : hour + 0.5 } }
}

export default {
  rank: 786,
  title: 'Links that come and go',
  known: ['offline dynamic connectivity', 'union-find with rollback', 'segment tree over time'],
  also: ['dynamic connectivity', 'edges with a lifetime', 'connectivity queries over time', 'dsu on a segment tree'],
  level: 'very hard',
  sections: ['graph-search'],
  tags: ['union-find', 'segment tree', 'divide and conquer', 'graph', 'offline queries'],
  topics: ['dsu', 'segment-trees', 'divide-conquer'],
  about: 'Every link of a network has a beginning and an end. For many moments the question is whether two points are connected right then.',

  task: [
    'In the mountains gondolas run between `stations` stations, numbered from 0. The timetable for the next `hours` hours, also counted from 0, is known in advance. `[a, b, start, stop]` is a gondola between the stations `a` and `b`. It runs both ways, from hour `start` on. In hour `stop` it does **not** run any more.',
    'A question `[a, b, hour]` means: can somebody get from station `a` to station `b` in this hour, changing as often as needed? A ride is so short that its time does not count.',
    'Give back one `true` or `false` per question, in the order in which they stand in `questions`.',
  ],
  call: {
    name: 'canRide',
    takes: {
      stations: { type: 'int', label: 'Stations', min: 2, max: 10000, most: 6 },
      hours: { type: 'int', label: 'Hours', min: 1, max: 10000, most: 8 },
      gondolas: { type: 'int[][]', label: 'Gondolas: [a, b, start, stop]', min: 0, max: 10000, least: 1, upTo: 10000, most: 6 },
      questions: { type: 'int[][]', label: 'Questions: [a, b, hour]', min: 0, max: 9999, least: 1, upTo: 10000, most: 4 },
    },
    gives: 'bool[]',
    valid({ stations: n, hours, gondolas, questions }) {
      for (const g of gondolas) {
        if (g.length !== 4) return 'Gondolas: each one needs four numbers, two stations, start and stop.'
        const [a, b, start, stop] = g
        if (Math.max(a, b) >= n) return `Gondolas: there is no station ${Math.max(a, b)}. The last one is ${n - 1}.`
        if (a === b) return `Gondolas: one goes from station ${a} to itself.`
        if (start >= stop) return `Gondolas: one starts in hour ${start} and stops in hour ${stop}. It has to run for an hour at least.`
        if (stop > hours) return `Gondolas: one runs until ${stop}, but the timetable has only ${hours} hours.`
      }
      for (const q of questions) {
        if (q.length !== 3) return 'Questions: each one needs three numbers, two stations and the hour.'
        const [a, b, hour] = q
        if (Math.max(a, b) >= n) return `Questions: there is no station ${Math.max(a, b)}. The last one is ${n - 1}.`
        if (a === b) return `Questions: one asks for the way from station ${a} to itself.`
        if (hour >= hours) return `Questions: there is no hour ${hour}. The last one is ${hours - 1}.`
      }
    },
  },
  examples: [
    { in: { stations: 5, hours: 8, gondolas: [[0, 1, 0, 8], [1, 2, 2, 6], [2, 3, 0, 3], [3, 4, 4, 8], [0, 3, 5, 7]], questions: [[0, 3, 3], [2, 4, 5], [0, 3, 2]] }, out: [false, true, true], why: 'Question 1: in hour 3 the gondola from 2 to 3 has stopped, so no way leads from 0 to 3. Question 2: in hour 5 the way from 2 to 4 leads over 1, 0 and 3. Question 3: in hour 2 the way from 0 to 3 leads over 1 and 2.' },
    { in: { stations: 3, hours: 4, gondolas: [[0, 1, 1, 2], [1, 2, 2, 4], [1, 0, 3, 4]], questions: [[0, 2, 3], [0, 1, 0], [0, 1, 1], [0, 2, 2]] }, out: [true, false, true, false], why: 'There are 3 stations and 4 hours. Two gondolas run between 0 and 1, but at different times.' },
  ],
  limits: [
    { is: '2 to 10,000 stations and 1 to 10,000 hours', so: 'Groups of stations for each single hour would be up to 100 million entries.' },
    { is: '1 to 10,000 gondolas', so: 'One that runs for the whole time would have to be entered 10,000 times, hour by hour.' },
    { is: '1 to 10,000 questions, in any order', so: 'All of them are known from the start. So you may answer them in the order that suits you.' },
  ],
  hints: [
    'If gondolas only started and never stopped, groups of stations that are joined one after the other would do. What is hard about taking a gondola out of a group?',
    'Taking back the join that was made last is easy. Can you go through the hours in such a way that always the last join has to go?',
    'Cut the time into halves, quarters and so on. A gondola that runs for the whole first half can be joined once for all hours of it.',
  ],
  asks: {
    views: { times: { type: 'intervals', label: LABELS.times }, map: { type: 'graph', label: LABELS.map } },
    *steps({ stations: n, gondolas, questions }) {
      const draw = (say, hour, there, tone = {}, bars = {}) => ({ say, vars: {}, times: times(gondolas, bars, hour), map: map(n, gondolas, there, { tone }) })
      yield draw('Five stations, 0 to 4, and five gondolas, A to E. The bars show from when until when each of them runs.', null, range(0, 5))
      yield draw('Question 3: from station 0 to station 3 in hour 2? A, B and C are running, and they make a way over stations 1 and 2. So true.', 2, runs(gondolas, 2), { good: [0, 3], pair: [1, 2] }, { pair: [0, 1, 2] })
      yield draw('Question 1 is the same, one hour later. C runs until 3, so in hour 3 it has stopped. Now the answer is false.', 3, runs(gondolas, 3), { now: [0], bad: [3] }, { pair: [0, 1], bad: [2] })
      yield draw('Question 2: from station 2 to station 4 in hour 5? There is a way by B, A, E and D. The number of changes does not matter: true.', 5, runs(gondolas, 5), { good: [2, 4], pair: [0, 1, 3] }, { pair: [0, 1, 3, 4] })
      yield draw('Return the answers in the order of the questions: false, true, true.', null, range(0, 5))
    },
  },
  cases: [
    { name: 'One gondola, one hour', in: { stations: 2, hours: 1, gondolas: [[0, 1, 0, 1]], questions: [[1, 0, 0]] } },
    { name: 'Before, at the start, at the stop', in: { stations: 2, hours: 5, gondolas: [[0, 1, 1, 3]], questions: [[0, 1, 0], [0, 1, 1], [0, 1, 2], [0, 1, 3]] } },
    { name: 'Two gondolas on the same way', in: { stations: 3, hours: 6, gondolas: [[0, 1, 0, 4], [1, 0, 2, 6], [1, 2, 0, 6]], questions: [[0, 2, 1], [0, 2, 3], [2, 0, 5]] } },
    { name: 'A ring that opens', in: { stations: 4, hours: 7, gondolas: [[0, 1, 0, 7], [1, 2, 0, 7], [2, 3, 0, 5], [3, 0, 0, 3]], questions: [[0, 3, 2], [0, 3, 4], [0, 3, 6], [1, 3, 3]] } },
    { name: 'Never at the same time', in: { stations: 3, hours: 8, gondolas: [[0, 1, 0, 4], [1, 2, 4, 8]], questions: [[0, 2, 3], [0, 2, 4], [1, 0, 3], [1, 2, 4]] } },
    { name: 'All questions for one hour', in: { stations: 5, hours: 6, gondolas: [[4, 3, 1, 5], [2, 1, 3, 4], [3, 2, 0, 6]], questions: [[1, 4, 3], [0, 4, 3], [2, 4, 3], [0, 1, 3]] } },
    { name: 'Questions from late to early', in: { stations: 4, hours: 8, gondolas: [[0, 1, 1, 7], [2, 3, 3, 5], [1, 2, 2, 8]], questions: [[0, 2, 7], [0, 3, 4], [3, 0, 2], [0, 1, 0]] } },
    { name: 'Groups grow and break up', in: { stations: 6, hours: 8, gondolas: [[0, 1, 0, 6], [2, 3, 1, 7], [4, 5, 2, 8], [1, 2, 3, 5], [3, 4, 4, 8]], questions: [[0, 5, 4], [0, 5, 5], [2, 5, 6], [2, 5, 7]] } },
    { name: 'A useless join before a useful one', in: { stations: 4, hours: 4, gondolas: [[0, 1, 0, 4], [1, 2, 0, 4], [2, 0, 0, 2], [2, 3, 0, 1]], questions: [[0, 3, 0], [0, 3, 1], [0, 2, 1], [0, 2, 3]] } },
  ],
  large: [500, 10000],
  random(r, size) {
    const n = size ? Math.max(2, Math.floor(size * 0.4)) : r.int(3, 6), hours = size ?? r.int(3, 8), pair = () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }
    return { stations: n, hours, gondolas: r.list(size ?? r.int(2, 6), () => { const x = r.int(0, hours - 1), y = r.int(0, hours - 1); return [...pair(), Math.min(x, y), Math.max(x, y) + 1] }), questions: r.list(size ?? r.int(2, 4), () => [...pair(), r.int(0, hours - 1)]) }
  },
  // One long row of stations, and each gondola just misses the first and the last hour
  worst(size) {
    const n = Math.max(3, size), step = [7919, 104729, 1299709].find((p) => (n - 1) % p) ?? 1
    return { stations: n, hours: n, gondolas: range(0, n - 1).map((i) => { const k = (i * step) % (n - 1); return [k, k + 1, 1, n - 1] }), questions: range(0, size).map((q) => [q % (n >> 1), n - 1 - (q % 2), (q * step) % n]) }
  },

  approaches: [
    {
      id: 'search-for-each-question',
      name: 'Search the network for each question',
      time: 'O(q · (n + m))', space: 'O(n + m)',
      cost: 'n is the number of stations, m the number of gondolas, q the number of questions. Each question may reach all stations and look at every gondola on the way.',
      idea: 'Each station has a list of its gondolas with their times. For a question start at the first station and go on from station to station, but only with gondolas that run in this hour. If the second station is among those reached, the answer is true.',
      right: 'The search takes every running gondola from every station it reaches, and no other. So it reaches exactly the stations that somebody can get to in this hour.',
      use: 'For a few questions, or when they come one at a time and need no preparation. It can also tell the way, and not only that there is one.',
      views: { times: { type: 'intervals', label: LABELS.times }, map: { type: 'graph', label: LABELS.map } },
      *steps({ stations: n, gondolas, questions }) {
        const answer = questions.map(() => null)
        const draw = (at, say, hour, there, tone = {}, bars = {}) => ({ at, say, vars: marks(answer), times: times(gondolas, bars, hour), map: map(n, gondolas, there, { tone }) })
        yield draw('near', 'Wanted is a yes or no for each question. Every station gets a list of its gondolas with their times.', null, range(0, gondolas.length))
        for (const [q, [a, b, hour]] of questions.entries()) {
          const on = runs(gondolas, hour), seen = group(a, gondolas, on), found = seen.includes(b), others = seen.filter((x) => x !== a)
          yield draw(['start', 'runs'], `Question ${q + 1}, hour ${hour}: ${on.length ? `${names(on)} ${on.length === 1 ? 'is' : 'are'} running` : 'no gondola is running'}. ${others.length ? `From station ${a} the search gets to ${stations(others)}.` : `${on.length > 1 ? 'None of them leaves' : on.length ? 'It does not leave' : 'So nothing leaves'} from station ${a}.`}`, hour, on, { now: [a], pair: others }, { pair: on })
          answer[q] = found
          yield draw('save', `Station ${b} is ${found ? 'among them, so the answer is true' : 'not among them, so the answer is false'}.`, hour, on, { [found ? 'good' : 'bad']: found ? [a, b] : [b], pair: others.filter((x) => x !== b), ...(found ? {} : { now: [a] }) }, { pair: on })
        }
        yield draw('end', questions.length === 1 ? 'There was only one question. With many of them this search would begin anew each time.' : 'Each question was a search of its own, also when the same gondolas were running as before.', null, range(0, gondolas.length))
        return answer
      },
      code: {
        python: `
def can_ride(stations, hours, gondolas, questions):
    near = [[] for _ in range(stations)]
    for a, b, start, stop in gondolas:
        near[a].append((b, start, stop))         #@ near
        near[b].append((a, start, stop))         #@ near
    answer = []
    for a, b, hour in questions:
        seen, waiting = {a}, [a]                 #@ start
        while waiting:
            for other, start, stop in near[waiting.pop()]:
                if start <= hour < stop and other not in seen:   #@ runs
                    seen.add(other)
                    waiting.append(other)
        answer.append(b in seen)                 #@ save
    return answer                                #@ end
`,
        js: `
function canRide(stations, hours, gondolas, questions) {
  const near = Array.from({ length: stations }, () => []);
  for (const [a, b, start, stop] of gondolas) {
    near[a].push([b, start, stop]);              //@ near
    near[b].push([a, start, stop]);              //@ near
  }
  const answer = [];
  for (const [a, b, hour] of questions) {
    const seen = new Uint8Array(stations), waiting = [a];   //@ start
    seen[a] = 1;
    while (waiting.length) {
      for (const [other, start, stop] of near[waiting.pop()]) {
        if (start <= hour && hour < stop && !seen[other]) {   //@ runs
          seen[other] = 1;
          waiting.push(other);
        }
      }
    }
    answer.push(seen[b] === 1);                  //@ save
  }
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] canRide(int stations, int hours, int[][] gondolas, int[][] questions) {
    List<List<int[]>> near = new ArrayList<>();
    for (int i = 0; i < stations; i++) near.add(new ArrayList<>());
    for (int[] g : gondolas) {
      near.get(g[0]).add(new int[] {g[1], g[2], g[3]});   //@ near
      near.get(g[1]).add(new int[] {g[0], g[2], g[3]});   //@ near
    }
    boolean[] answer = new boolean[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], hour = questions[q][2];
      boolean[] seen = new boolean[stations];    //@ start
      Deque<Integer> waiting = new ArrayDeque<>(List.of(a));   //@ start
      seen[a] = true;
      while (!waiting.isEmpty()) {
        for (int[] g : near.get(waiting.pop())) {
          if (g[1] <= hour && hour < g[2] && !seen[g[0]]) {   //@ runs
            seen[g[0]] = true;
            waiting.push(g[0]);
          }
        }
      }
      answer[q] = seen[questions[q][1]];         //@ save
    }
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <array>
#include <vector>
using namespace std;

vector<bool> canRide(int stations, int hours, const vector<vector<int>>& gondolas,
                     const vector<vector<int>>& questions) {
  vector<vector<array<int, 3>>> near(stations);
  for (const vector<int>& g : gondolas) {
    near[g[0]].push_back({g[1], g[2], g[3]});    //@ near
    near[g[1]].push_back({g[0], g[2], g[3]});    //@ near
  }
  vector<bool> answer;
  for (const vector<int>& q : questions) {
    int hour = q[2];
    vector<char> seen(stations);                 //@ start
    vector<int> waiting = {q[0]};                //@ start
    seen[q[0]] = 1;
    while (!waiting.empty()) {
      int x = waiting.back();
      waiting.pop_back();
      for (auto [other, start, stop] : near[x]) {
        if (start <= hour && hour < stop && !seen[other]) {   //@ runs
          seen[other] = 1;
          waiting.push_back(other);
        }
      }
    }
    answer.push_back(seen[q[1]]);                //@ save
  }
  return answer;                                 //@ end
}
`,
      },
    },
    {
      id: 'hang-them-on-the-day',
      name: 'Hang the gondolas on parts of the day',
      time: 'O(n + t + k · log t · log n)', space: 'O(n + t + k · log t)',
      cost: 'k is the number of gondolas and questions together, t the number of hours. A gondola hangs on at most 24 parts for 10,000 hours, and each time it is joined and undone once. Each search for a top follows at most 13 arrows.',
      idea: [
        'Call the whole timetable the day. Cut it into halves, these into halves again, down to single hours. Hang each gondola on **the largest parts that it covers completely**. Then above each of its hours there is exactly one part on which it hangs.',
        'So whatever runs in hour 5 hangs on the way from the whole day down to hour 5. Walk down there, join the stations of every gondola on the way and answer at the bottom. On the way back undo the joins, the last one first. No other join ever has to go.',
        'Part `p` is cut into `2p` and `2p + 1`, and hour `h` is part `size + h`. `size` is the number of hours, filled up to a power of two. `asked` holds the questions of each hour.',
        'In every group one station is the `top`, and `above` gives for each station the next one on its way up there. A join hangs the top with fewer `members` below the other one and notes it in `joined`. An undo takes it off again.',
      ],
      right: 'A gondola covers each of its hours with exactly one of its parts, and none of the parts reaches beyond its time. So on the way down to an hour hang all gondolas that run then, and no others. Joins are undone in the opposite order, which leaves the groups as they were before the part was entered. So at the bottom the groups are those of this hour.',
      use: 'When all times and questions are known in advance. Any note about the groups that can be undone may be kept in the same way, such as their number or the size of the largest one.',
      views: { parts: { type: 'intervals', label: 'the day in parts, with their gondolas' }, map: { type: 'graph', label: LABELS.map } },
      *steps({ stations: n, hours, gondolas, questions }) {
        let size = 1
        while (size < hours) size *= 2
        const parts = range(0, 2 * size).map(() => []), depth = (p) => Math.floor(Math.log2(p)), span = (p) => { const wide = size >> depth(p), i = p - (1 << depth(p)); return [i * wide, (i + 1) * wide] }, called = (p) => (p === 1 ? 'the whole day' : `the part ${span(p).join(' to ')}`)
        const answer = questions.map(() => null), way = (hour) => { const list = []; for (let p = size + hour; p; p >>= 1) list.unshift(p); return list }
        let open = [], there = [], lately = [], joins = 0
        const draw = (at, say, more = {}) => ({ at, say, vars: marks(answer), parts: { bars: range(1, 2 * size).map((p) => [...span(p), parts[p].map(letter).join('')]), row: range(1, 2 * size).map(depth), tone: Object.fromEntries(Object.entries(more.parts ?? {}).map(([t, list]) => [t, list.map((p) => p - 1)])) }, map: map(n, gondolas, more.there ?? there.map((x) => x.g), more) })
        yield draw('size', `Wanted is a yes or no for each question. Cut the ${size === 1 ? 'day into parts. With one hour it stays whole' : `day, all ${hours} hours${size === hours ? '' : ` filled up to ${size}`}, into halves, these again into halves, down to single hours`}.`, { there: [] })
        let one = false, more = false
        for (const [g, [a, b, start, stop]] of gondolas.entries()) {
          const own = []
          for (let lo = start + size, hi = stop + size; lo < hi; lo >>= 1, hi >>= 1) { if (lo & 1) own.push(lo++); if (hi & 1) own.push(--hi) }
          own.sort((x, y) => span(x)[0] - span(y)[0])
          own.forEach((p) => parts[p].push(g))
          const where = words(own.map((p) => span(p).join(' to '))), text = own.length === 1
            ? (one ? `It hangs on ${called(own[0])}.` : `${called(own[0]).replace('the', 'The')} is exactly that, so it hangs there and nowhere else.`)
            : (more ? `It hangs on the parts ${where}.` : `No part covers exactly that, but ${where} do so together. It hangs on ${own.length === 2 ? 'both' : 'all of them'}.`)
          if (own.length === 1) one = true; else more = true
          yield draw('hang', `${letter(g)} runs between stations ${a} and ${b} from hour ${start} until ${stop}. ${text}`, { there: [], now: [g], parts: { now: own } })
        }
        const times = [...new Set(questions.map((q) => q[2]))].sort((a, b) => a - b)
        for (const [t, hour] of times.entries()) {
          const path = way(hour)
          if (!t) {
            const up = [...path].reverse().flatMap((p) => parts[p])
            yield draw([], `The walk goes through all hours. The first one with a question is hour ${hour}. ${up.length ? `Above it ${up.length === 1 ? 'hangs' : 'hang'} ${names(up)}. ${up.length === 1 ? 'Exactly this gondola runs' : 'Exactly these gondolas run'} then` : 'Nothing hangs above it, so no gondola runs then'}.`, { there: [], now: up, parts: { pair: path.slice(0, -1), now: [path.at(-1)] } })
          } else {
            const keep = open.filter((p) => path.includes(p)), gone = there.filter((x) => !keep.includes(x.p)), last = keep.at(-1), undone = gone.filter((x) => x.made).reverse()
            there = there.filter((x) => keep.includes(x.p))
            lately = undone.map((x) => x.g)
            yield draw(undone.length ? 'undo' : [], `Next is hour ${hour}. Go back up to ${called(last)}. ${undone.length === 0 ? 'Nothing was joined below it, so there is nothing to undo.' : undone.length === 1 ? `Below it only ${names(undone.map((x) => x.g))} was joined, and that was the last join. Undo it.` : `Undo what was joined below it, the last join first: ${names(undone.map((x) => x.g))}.`}`, { parts: { pair: keep } })
            open = keep
          }
          const fresh = [], idle = []
          for (const p of path.filter((x) => !open.includes(x))) for (const g of parts[p]) {
            const [a, b] = gondolas[g], made = !group(a, gondolas, there.map((x) => x.g)).includes(b)
            there.push({ g, p, made })
            ;(made ? fresh : idle).push(g)
          }
          open = path
          const came = [...fresh, ...idle], back = fresh.filter((g) => lately.includes(g))
          const TOP = 'In each group one station is the top. To join two groups, hang one top below the other.', extra = { now: came, parts: { pair: path.slice(0, -1), now: [path.at(-1)] } }
          const say = `Walk down to hour ${hour}. ${!came.length ? 'Nothing more hangs on the way.' : `${fresh.length ? `Join the stations of ${names(fresh)}.` : ''}${back.length && !idle.length ? ` ${names(back)} ${back.length === 1 ? 'was undone a moment ago, but it hangs' : 'were undone a moment ago, but they hang'} on this way too.` : ''}${idle.length ? `${fresh.length ? ' ' : ''}${names(idle)} ${idle.length === 1 ? 'changes nothing, its stations are' : 'change nothing, their stations are'} in one group already.` : ''}`}`, tell = fresh.length > 0 && !joins, room = say.length + TOP.length < 170
          yield draw(!came.length ? [] : fresh.length ? ['down', 'join'] : 'down', tell && room ? `${say} ${TOP}` : say, extra)
          if (tell && !room) yield draw([], TOP, extra)
          joins += fresh.length
          for (const [q, [a, b, h]] of questions.entries()) {
            if (h !== hour) continue
            const seen = group(a, gondolas, there.map((x) => x.g)), found = seen.includes(b)
            answer[q] = found
            yield draw('answer', `Question ${q + 1}: stations ${a} and ${b} in hour ${hour}. ${found ? 'They have the same top, so they are in one group: true.' : 'They have different tops, so there is no way: false.'}`, { parts: { pair: path }, tone: found ? { good: [a, b], pair: seen.filter((x) => x !== a && x !== b) } : { now: [a], bad: [b], pair: seen.filter((x) => x !== a) } })
          }
        }
        yield draw('end', 'Gondolas stopped in any order, but no join was ever taken out of the middle. It was always the last one that had to go.', { there: [] })
        return answer
      },
      code: {
        python: `
def can_ride(stations, hours, gondolas, questions):
    size = 1
    while size < hours:
        size *= 2                                #@ size
    parts = [[] for _ in range(2 * size)]
    for a, b, start, stop in gondolas:
        lo, hi = start + size, stop + size
        while lo < hi:
            if lo % 2 == 1:                      #@ hang
                parts[lo].append((a, b))         #@ hang
                lo += 1
            if hi % 2 == 1:                      #@ hang
                hi -= 1
                parts[hi].append((a, b))         #@ hang
            lo, hi = lo // 2, hi // 2
    asked = [[] for _ in range(size)]
    for q, (a, b, hour) in enumerate(questions):
        asked[hour].append((q, a, b))

    above, members = list(range(stations)), [1] * stations
    answer, joined = [False] * len(questions), []

    def top(x):
        while above[x] != x:
            x = above[x]
        return x

    def walk(p):
        before = len(joined)
        for a, b in parts[p]:
            a, b = top(a), top(b)                #@ down
            if a != b:
                if members[a] > members[b]:
                    a, b = b, a
                above[a] = b                     #@ join
                members[b] += members[a]         #@ join
                joined.append(a)                 #@ join
        if p < size:
            walk(2 * p)
            walk(2 * p + 1)
        else:
            for q, a, b in asked[p - size]:
                answer[q] = top(a) == top(b)     #@ answer
        while len(joined) > before:
            a = joined.pop()                     #@ undo
            members[above[a]] -= members[a]      #@ undo
            above[a] = a                         #@ undo

    walk(1)
    return answer                                #@ end
`,
        js: `
function canRide(stations, hours, gondolas, questions) {
  let size = 1;
  while (size < hours) size *= 2;                //@ size
  const parts = Array.from({ length: 2 * size }, () => []);
  for (const [a, b, start, stop] of gondolas) {
    for (let lo = start + size, hi = stop + size; lo < hi; lo >>= 1, hi >>= 1) {
      if (lo % 2 === 1) parts[lo++].push([a, b]);   //@ hang
      if (hi % 2 === 1) parts[--hi].push([a, b]);   //@ hang
    }
  }
  const asked = Array.from({ length: size }, () => []);
  questions.forEach(([a, b, hour], q) => asked[hour].push([q, a, b]));

  const above = Array.from({ length: stations }, (_, i) => i);
  const members = new Array(stations).fill(1), joined = [];
  const answer = new Array(questions.length).fill(false);

  function top(x) {
    while (above[x] !== x) x = above[x];
    return x;
  }

  function walk(p) {
    const before = joined.length;
    for (const [x, y] of parts[p]) {
      let a = top(x), b = top(y);                //@ down
      if (a === b) continue;
      if (members[a] > members[b]) [a, b] = [b, a];
      above[a] = b;                              //@ join
      members[b] += members[a];                  //@ join
      joined.push(a);                            //@ join
    }
    if (p < size) {
      walk(2 * p);
      walk(2 * p + 1);
    } else {
      for (const [q, a, b] of asked[p - size]) answer[q] = top(a) === top(b);   //@ answer
    }
    while (joined.length > before) {
      const a = joined.pop();                    //@ undo
      members[above[a]] -= members[a];           //@ undo
      above[a] = a;                              //@ undo
    }
  }

  walk(1);
  return answer;                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<int[]>> parts, asked;
  static int[] above, members;
  static Deque<Integer> joined;
  static boolean[] answer;
  static int size;

  static int top(int x) {
    while (above[x] != x) x = above[x];
    return x;
  }

  static void walk(int p) {
    int before = joined.size();
    for (int[] g : parts.get(p)) {
      int a = top(g[0]), b = top(g[1]);          //@ down
      if (a == b) continue;
      if (members[a] > members[b]) { int c = a; a = b; b = c; }
      above[a] = b;                              //@ join
      members[b] += members[a];                  //@ join
      joined.push(a);                            //@ join
    }
    if (p < size) {
      walk(2 * p);
      walk(2 * p + 1);
    } else {
      for (int[] q : asked.get(p - size)) answer[q[0]] = top(q[1]) == top(q[2]);   //@ answer
    }
    while (joined.size() > before) {
      int a = joined.pop();                      //@ undo
      members[above[a]] -= members[a];           //@ undo
      above[a] = a;                              //@ undo
    }
  }

  static boolean[] canRide(int stations, int hours, int[][] gondolas, int[][] questions) {
    size = 1;
    while (size < hours) size *= 2;              //@ size
    parts = new ArrayList<>();
    asked = new ArrayList<>();
    for (int i = 0; i < 2 * size; i++) parts.add(new ArrayList<>());
    for (int i = 0; i < size; i++) asked.add(new ArrayList<>());
    for (int[] g : gondolas) {
      for (int lo = g[2] + size, hi = g[3] + size; lo < hi; lo /= 2, hi /= 2) {
        if (lo % 2 == 1) parts.get(lo++).add(g);   //@ hang
        if (hi % 2 == 1) parts.get(--hi).add(g);   //@ hang
      }
    }
    for (int q = 0; q < questions.length; q++) {
      asked.get(questions[q][2]).add(new int[] {q, questions[q][0], questions[q][1]});
    }
    above = new int[stations];
    members = new int[stations];
    for (int i = 0; i < stations; i++) { above[i] = i; members[i] = 1; }
    joined = new ArrayDeque<>();
    answer = new boolean[questions.length];
    walk(1);
    return answer;                               //@ end
  }
}
`,
        cpp: `
#include <array>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Day {
  int size = 1;
  vector<vector<pair<int, int>>> parts;
  vector<vector<array<int, 3>>> asked;
  vector<int> above, members, joined;
  vector<bool> answer;

  int top(int x) {
    while (above[x] != x) x = above[x];
    return x;
  }

  void walk(int p) {
    size_t before = joined.size();
    for (auto [x, y] : parts[p]) {
      int a = top(x), b = top(y);                //@ down
      if (a == b) continue;
      if (members[a] > members[b]) swap(a, b);
      above[a] = b;                              //@ join
      members[b] += members[a];                  //@ join
      joined.push_back(a);                       //@ join
    }
    if (p < size) {
      walk(2 * p);
      walk(2 * p + 1);
    } else {
      for (auto [q, a, b] : asked[p - size]) answer[q] = top(a) == top(b);   //@ answer
    }
    while (joined.size() > before) {
      int a = joined.back();                     //@ undo
      joined.pop_back();                         //@ undo
      members[above[a]] -= members[a];           //@ undo
      above[a] = a;                              //@ undo
    }
  }
};

vector<bool> canRide(int stations, int hours, const vector<vector<int>>& gondolas,
                     const vector<vector<int>>& questions) {
  Day day;
  while (day.size < hours) day.size *= 2;        //@ size
  day.parts.resize(2 * day.size);
  day.asked.resize(day.size);
  for (const vector<int>& g : gondolas) {
    for (int lo = g[2] + day.size, hi = g[3] + day.size; lo < hi; lo /= 2, hi /= 2) {
      if (lo % 2 == 1) day.parts[lo++].push_back({g[0], g[1]});   //@ hang
      if (hi % 2 == 1) day.parts[--hi].push_back({g[0], g[1]});   //@ hang
    }
  }
  for (int q = 0; q < (int)questions.size(); q++) {
    day.asked[questions[q][2]].push_back({q, questions[q][0], questions[q][1]});
  }
  day.above.resize(stations);
  iota(day.above.begin(), day.above.end(), 0);
  day.members.assign(stations, 1);
  day.answer.resize(questions.size());
  day.walk(1);
  return day.answer;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets a gondola run in the hour of its stop',
      js: `
function canRide(stations, hours, gondolas, questions) {
  return questions.map(([a, b, hour]) => {
    const seen = new Set([a]);
    for (const x of seen) for (const [u, v, start, stop] of gondolas) if (start <= hour && hour <= stop) { if (u === x) seen.add(v); if (v === x) seen.add(u); }
    return seen.has(b);
  });
}
`,
    },
    {
      name: 'Joins stations but never parts them',
      js: `
function canRide(stations, hours, gondolas, questions) {
  return questions.map(([a, b, hour]) => {
    const seen = new Set([a]);
    for (const x of seen) for (const [u, v, start] of gondolas) if (start <= hour) { if (u === x) seen.add(v); if (v === x) seen.add(u); }
    return seen.has(b);
  });
}
`,
    },
    {
      name: 'Looks only for a gondola without a change',
      js: `
function canRide(stations, hours, gondolas, questions) {
  return questions.map(([a, b, hour]) => gondolas.some(([u, v, start, stop]) => start <= hour && hour < stop && ((u === a && v === b) || (u === b && v === a))));
}
`,
    },
    {
      name: 'Returns the answers in the order of the hours',
      js: `
function canRide(stations, hours, gondolas, questions) {
  return [...questions].sort((p, q) => p[2] - q[2]).map(([a, b, hour]) => {
    const seen = new Set([a]);
    for (const x of seen) for (const [u, v, start, stop] of gondolas) if (start <= hour && hour < stop) { if (u === x) seen.add(v); if (v === x) seen.add(u); }
    return seen.has(b);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting the hour of the stop', text: 'A gondola that runs from 0 until 1 runs in hour 0 only. In the input below the answer for hour 1 is false. The part from `start` to `stop` ends right before `stop`.', wrong: 'Lets a gondola run in the hour of its stop', shows: { stations: 2, hours: 2, gondolas: [[0, 1, 0, 1]], questions: [[0, 1, 1]] } },
    { title: 'Forgetting that links end', text: 'Going through the hours and joining at each start is only half of it. What was joined has to be undone, or the network only ever grows.', wrong: 'Joins stations but never parts them', shows: { stations: 2, hours: 3, gondolas: [[0, 1, 0, 1]], questions: [[0, 1, 2]] } },
    { title: 'Mixing up the order of the answers', text: 'The walk meets the questions hour by hour. The answers belong into the order of `questions`, so each question has to remember its place there.', wrong: 'Returns the answers in the order of the hours', shows: { stations: 2, hours: 2, gondolas: [[0, 1, 0, 1]], questions: [[0, 1, 1], [0, 1, 0]] } },
    { title: 'Undoing a join that was none', text: 'If both stations are in one group already, nothing is joined and nothing is noted. So do not undo one join for each gondola. Remember how long `joined` was before the part, and go back to that length.' },
    { title: 'Shortening the arrows during the search', text: 'The usual union-find hangs every station it passes right below the top. An undo would have to put all these arrows back as well. Leave the shortening out. With the smaller group below the larger one the ways stay short.' },
  ],
  questions: [
    { q: 'Why does a way up to the top stay so short?', a: 'A top is only hung below another one if its group is not the larger. So every arrow on the way up leads into a group that is at least twice as large. With 10,000 stations that can happen 13 times at most.' },
    { q: 'Why does a gondola hang on so few parts?', a: 'On each level at most two parts are needed, one at the left end of its time and one at the right end. Whatever lies between them is covered by larger parts. For 10,000 hours the day has 14 levels below it, and no gondola needs more than 24 parts.' },
    { q: 'What if the questions come live and nothing is known in advance?', a: 'Then this way is closed, for a gondola can only be hung up when its stop is known. There are structures that keep a forest of links and look for a replacement whenever one breaks. They are much longer to write.' },
    { q: 'What if the times are seconds of a whole year?', a: 'Only the moments of the questions matter. Sort them, and give each gondola the first and the last question that falls into its time. Then the day has as many hours as there are questions.' },
    { q: 'Could I go through the hours and undo each join when its gondola stops?', a: 'Only if it is the last one. Otherwise all later joins have to be undone too and made again. If gondolas that started long ago keep stopping, that is nearly everything, hour after hour.' },
  ],
  related: ['groups-with-an-undo-key', 'connected-below-a-limit', 'parts-of-a-segment-tree-for-a-range', 'value-that-fills-more-than-half-of-a-range'],
}
