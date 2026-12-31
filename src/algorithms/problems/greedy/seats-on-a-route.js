const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const peopleOf = (trips) => trips.map(([from, to], i) => ({ from, to, name: NAMES[i] ?? `${i}` }))
const barsOf = (list) => list.map(({ from, to, name }) => [from, to, `${name}: ${from} – ${to}`])
const chairs = (n) => `${n} ${n === 1 ? 'seat' : 'seats'}`

export default {
  rank: 538,
  title: 'Turn away as few passengers as possible',
  also: ['enough seats on the whole route', 'scheduling on several machines', 'fewest intervals to remove so that at most k overlap'],
  level: 'medium',
  tags: ['greedy', 'intervals', 'sorting', 'heap'],
  topics: ['greedy-intervals', 'heaps', 'sorting'],
  about: 'A bus has too few seats for all bookings. Choose whom to turn away so that as many people as possible can ride.',

  task: [
    'A small bus crosses an island, and its stops are numbered along the road. All bookings are known the evening before: each of the `trips` is a pair `[from, to]` with `from < to`, one person who rides from stop `from` to stop `to`. The bus has `seats` seats.',
    'Whoever rides needs a seat for the whole trip. At each stop people get off first, then others get on, so a seat can be used again at the same stop. Return the smallest number of people who have to be turned away.',
  ],
  call: {
    name: 'fewestTurnedAway',
    takes: {
      trips: { type: 'int[][]', label: 'Trips', min: 0, max: 1000000, least: 0, upTo: 20000, most: 8 },
      seats: { type: 'int', label: 'Seats', min: 1, max: 1000, most: 4 },
    },
    gives: 'int',
    valid({ trips }) {
      const odd = trips.find((x) => x.length !== 2 || x[0] >= x[1])
      if (odd) return `[${odd.join(', ')}] is no trip. Write two stops, the smaller one first.`
    },
  },
  examples: [
    { in: { trips: [[3, 7], [2, 4], [8, 9], [6, 10], [5, 9], [1, 6], [7, 8]], seats: 2 }, out: 2, why: 'Without 3 to 7 and without 6 to 10 there are never more than two people on the bus. Turning away only one of the seven is not enough.' },
    { in: { trips: [[0, 5], [2, 8], [4, 9], [5, 7]], seats: 2 }, out: 1, why: 'Between 4 and 5 three people want to ride. If 2 to 8 or 4 to 9 stays at home, all others have a seat.' },
    { in: { trips: [[1, 4], [4, 6], [0, 1]], seats: 1 }, out: 0, why: 'They follow each other. At stop 4 the seat is free just in time.' },
  ],
  limits: [
    { is: '0 to 20,000 trips', so: 'With 40 people there are a trillion ways to choose. The decision has to be right at once, without trying.' },
    { is: '1 to 1,000 seats', so: 'Looking at everybody on board at each stop is up to 20 million looks. With a heap a few hundred thousand are enough.' },
    { is: 'Stops from 0 to 1,000,000', so: 'Only the stops matter at which somebody gets on or off.' },
  ],
  hints: [
    'Follow the bus from stop to stop. As long as there are enough seats, is there any reason to turn somebody away?',
    'At some stop there is one person too many. Somebody on board has to stay at home, and for this stop it does not matter who. For which of them will you be glad later on?',
    'The rest of the route is easier the sooner a seat gets free again. So compare the stops at which the people on board get off.',
  ],
  asks: {
    views: { trips: { type: 'intervals', label: 'booked trips, from stop to stop' } },
    *steps({ trips, seats }) {
      const list = peopleOf(trips), draw = (say, tone = {}, at = {}) => ({ say, vars: { seats }, trips: { bars: barsOf(list), tone, at } })
      yield draw('Seven people have booked. F, for example, rides from stop 1 to stop 6. The bus has 2 seats.', { now: [5] })
      yield draw('Between 3 and 4 three of them want to be on the bus: A, B and F. One of the three will find no seat.', { bad: [0, 1, 5] }, { 3: 3 })
      yield draw('At stop 6 F gets off and D gets on. D can take the same seat at once.', { good: [3, 5] }, { 6: 6 })
      yield draw('Whoever is turned away does not ride at all. A cannot wait and get on at 4, when B has left.', { bad: [0], gone: [2, 3, 4, 5, 6] }, { 4: 4 })
      yield draw('If only A stays at home, it gets too full later on: between 7 and 8 there are D, E and G.', { gone: [0], bad: [3, 4, 6] }, { 7: 7 })
      yield draw('Without A and D there is a seat for everybody else, all the way. One person less is not enough, so the answer is 2.', { bad: [0, 3], good: [1, 2, 4, 5, 6] })
    },
  },
  cases: [
    { name: 'No bookings', in: { trips: [], seats: 3 } },
    { name: 'One passenger', in: { trips: [[2, 9]], seats: 1 } },
    { name: 'More seats than people', in: { trips: [[0, 9], [1, 8], [2, 7]], seats: 4 } },
    { name: 'All ride together', in: { trips: [[1, 5], [1, 5], [1, 5], [1, 5]], seats: 2 } },
    { name: 'One long trip across many short ones', in: { trips: [[0, 12], [1, 3], [3, 5], [6, 8], [9, 11]], seats: 1 } },
    { name: 'Long on board, but almost there', in: { trips: [[0, 5], [4, 8], [5, 7], [7, 9]], seats: 1 } },
    { name: 'A seat gets free at the same stop', in: { trips: [[0, 3], [1, 3], [3, 6], [3, 7]], seats: 2 } },
    { name: 'Two busy stretches', in: { trips: [[0, 2], [0, 3], [1, 4], [6, 8], [6, 9], [7, 10]], seats: 2 } },
    { name: 'The next one to go is no neighbour', in: { trips: [[3, 9], [3, 4], [5, 6], [8, 10], [2, 7], [5, 9], [0, 2], [3, 5]], seats: 2 } },
    { name: 'The largest stops', in: { trips: [[0, 1000000], [999999, 1000000], [0, 1]], seats: 1000 } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (n) return { trips: r.list(n, () => { const a = r.int(0, n); return [a, a + r.int(1, 400)] }), seats: Math.min(1000, Math.max(1, r.int(n >> 8, n >> 6))) }
    return { trips: r.list(r.int(2, 8), () => { const a = r.int(0, 8); return [a, a + r.int(1, 6)] }), seats: r.int(1, 3) }
  },
  worst: (n) => ({ trips: Array.from({ length: n }, (_, i) => { const k = (i * 7919) % n; return [k, 2 * n - k] }), seats: Math.min(1000, n) }),

  approaches: [
    {
      id: 'farthest-stays-home',
      name: 'Too full? Whoever rides farthest stays at home',
      time: 'O(n · c)', space: 'O(n)', growth: false,
      cost: 'c is the number of seats. Each time somebody gets on, the list of those on board is read two or three times, and it holds at most c + 1 people. Sorting comes on top.',
      idea: [
        'Let the bus run in your head. Take the people in the order in which they get on, and keep a list of those on board. Who has arrived leaves the list first.',
        'As long as there are enough seats, everybody rides. If there is one person too many, somebody on board has to stay at home. Choose the one who rides **farthest**, whoever that is: somebody who has just got on, or somebody who has been sitting there for a while.',
      ],
      right: [
        'When it gets too full, every plan has to do without one of those on board. Say a plan turns away somebody else and keeps the one who rides farthest. Swap the two. Up to here everybody on board had a seat anyway, and from here on the seat is free again at least as early. So the swap spoils nothing and costs nobody else the seat.',
        'Nobody is turned away without need, because it only happens when there are more people than seats. Swap by swap every best plan turns into this one, with the same number.',
      ],
      use: 'When the bus is small. The list on board is short then, and the code is little more than the rule itself.',
      views: { trips: { type: 'intervals', label: 'trips, sorted by where people get on' }, board: { type: 'map', label: 'on board: who, and until which stop' } },
      *steps({ trips, seats }) {
        const list = peopleOf(trips).sort((x, y) => x.from - y.from), away = [], done = []
        let board = [], stop = null
        const draw = (at, say, tone = {}, keys = {}) => ({
          at, say, vars: { seats, ...(stop !== null && { start: stop }), away: tone.bad?.length ?? away.length },
          trips: { bars: barsOf(list), tone: { bad: [...away], kept: [...done], pair: board.filter((i) => !Object.values(tone).flat().includes(i)), ...tone }, at: { start: stop } },
          board: { pairs: board.map((i) => [list[i].name, list[i].to]), tone: keys },
        })
        yield draw('sort', `Looked for are as few people to turn away as possible, with ${chairs(seats)}. All trips are known, so let the bus run in your head first.`)
        for (let i = 0; i < list.length; i++) {
          const { from, name } = list[i], off = board.filter((k) => list[k].to <= from)
          stop = from
          board = board.filter((k) => list[k].to > from); done.push(...off); board.push(i)
          const start = `Stop ${stop}: ${off.length ? `${words(off.map((k) => list[k].name))} ${off.length > 1 ? 'have' : 'has'} got off. ` : ''}${name} gets on.`
          if (board.length <= seats) { yield draw('on', `${start} That makes ${board.length} for ${chairs(seats)}, so there is no reason to turn anybody away.`, { now: [i] }, { now: [name] }); continue }
          yield draw('on', `${start} That makes ${board.length} for ${chairs(seats)}. One of ${words(board.map((k) => list[k].name))} has to stay at home.`, { now: [i] }, { now: [name] })
          const out = board.reduce((a, k) => (list[k].to > list[a].to ? k : a)), rest = Math.max(...board.filter((k) => k !== out).map((k) => list[k].to))
          yield draw('away', rest === list[out].to ? `Nobody rides farther than ${list[out].name}, until ${rest}. Without ${list[out].name} the bus has at least as much room later as without anybody else. Turn ${list[out].name} away.` : `Whoever it is, one seat is saved here. ${list[out].name} would sit longest, until ${list[out].to}. So without ${list[out].name} there is the most room later. Turn ${list[out].name} away.`, { bad: [...away, out] }, { bad: [list[out].name] })
          away.push(out); board = board.filter((k) => k !== out)
        }
        yield draw('end', away.length ? `Everybody who is left has a seat all the way. Turned away: ${words(away.map((i) => list[i].name))}. The answer is ${away.length}.` : 'It never got too full. Nobody has to be turned away, the answer is 0.', { good: list.map((_, i) => i).filter((i) => !away.includes(i)), pair: [], kept: [] })
        return away.length
      },
      code: {
        python: `
def fewest_turned_away(trips, seats):
    away = 0
    board = []
    for start, stop in sorted(trips):                        #@ sort
        board = [end for end in board if end > start]        #@ on
        board.append(stop)                                   #@ on
        if len(board) > seats:                               #@ away
            board.remove(max(board))                         #@ away
            away += 1                                        #@ away
    return away                                              #@ end
`,
        js: `
function fewestTurnedAway(trips, seats) {
  const sorted = [...trips].sort((a, b) => a[0] - b[0]);     //@ sort
  let away = 0, board = [];
  for (const [from, to] of sorted) {
    board = board.filter((end) => end > from);               //@ on
    board.push(to);                                          //@ on
    if (board.length > seats) {                              //@ away
      let far = 0;
      for (let i = 1; i < board.length; i++) if (board[i] > board[far]) far = i;
      board.splice(far, 1);                                  //@ away
      away++;                                                //@ away
    }
  }
  return away;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTurnedAway(int[][] trips, int seats) {
    int[][] sorted = trips.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);              //@ sort
    int away = 0;
    List<Integer> board = new ArrayList<>();
    for (int[] trip : sorted) {
      board.removeIf(end -> end <= trip[0]);                 //@ on
      board.add(trip[1]);                                    //@ on
      if (board.size() > seats) {                            //@ away
        board.remove(Collections.max(board));                //@ away
        away++;                                              //@ away
      }
    }
    return away;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestTurnedAway(vector<vector<int>> trips, int seats) {
  sort(trips.begin(), trips.end());                          //@ sort
  int away = 0;
  vector<int> board;
  for (const auto& trip : trips) {
    vector<int> still;
    for (int end : board) if (end > trip[0]) still.push_back(end);   //@ on
    still.push_back(trip[1]);                                //@ on
    if ((int)still.size() > seats) {                         //@ away
      still.erase(max_element(still.begin(), still.end()));  //@ away
      away++;                                                //@ away
    }
    board = still;
  }
  return away;                                               //@ end
}
`,
      },
    },
    {
      id: 'fill-the-seats',
      name: 'Give out the seats, first to arrive first',
      time: 'O(n · c)', space: 'O(n)', growth: false,
      cost: 'c is the number of seats. For each of the n people all seats are looked at to find the best free one.',
      idea: [
        'Look at the seats instead of the stops. Sort the people by where they **get off**, and offer them seats in this order. Remember for each seat from which stop on it is empty.',
        'A seat fits if it is empty by the time the person gets on. If several fit, take the one that was used **until last**, so that it stands empty for the shortest time. If none fits, the person is turned away.',
      ],
      right: [
        'With one seat the rule is: accept whoever gets off first, because nobody else leaves more of the route to the others. With several seats the same holds for each of them.',
        'The choice of the seat matters too. Two seats are empty from stop 2 and from stop 6, and somebody gets on at 7. Give them the second one. Somebody who gets on at 3 can still have the first, but could not have used the second. So keeping the seat that is empty longer never costs anything.',
      ],
      use: 'When a plan is wanted that says who sits where. It is built on the way.',
      views: { trips: { type: 'intervals', label: 'trips, sorted by where people get off' }, plan: { type: 'intervals', label: 'one line for each seat' } },
      *steps({ trips, seats }) {
        const list = peopleOf(trips).sort((x, y) => x.to - y.to), n = list.length, free = Array(seats).fill(0), placed = [], away = []
        const low = n ? Math.min(...list.map((x) => x.from)) : 0, high = n ? list[n - 1].to : 1, line = [...free.keys()]
        const draw = (at, say, tone = {}, mark = null) => ({
          at, say, vars: { seats, away: tone.bad?.length ?? away.length },
          trips: { bars: barsOf(list), tone: { kept: placed.map(([i]) => i).filter((i) => !Object.values(tone).flat().includes(i)), bad: [...away], ...tone } },
          plan: { bars: [...line.map(() => [low, high, '']), ...placed.map(([i]) => [list[i].from, list[i].to, list[i].name])], row: [...line, ...placed.map(([, s]) => s)], tone: { gone: line, kept: placed.map((_, k) => seats + k).filter((k) => k !== mark), good: mark === null ? [] : [mark] } },
        })
        yield draw('sort', `Looked for are as few people to turn away as possible. Sort them by where they get off, and give out the ${chairs(seats)} in this order.`)
        for (let i = 0; i < n; i++) {
          const { from, to, name } = list[i], fits = line.filter((s) => free[s] <= from)
          if (!fits.length) {
            yield draw('away', `${name} gets on at ${from}, but ${seats > 1 ? 'every seat is' : 'the seat is'} taken beyond that. All those people get off no later than ${name}, so none of them should make room. Turn ${name} away.`, { bad: [...away, i] })
            away.push(i); continue
          }
          const s = fits.reduce((a, b) => (free[b] > free[a] ? b : a)), other = fits.filter((x) => x !== s && free[x] < free[s]), old = free[s]
          free[s] = to; placed.push([i, s])
          yield draw('seat', `${name} gets on at ${from}. ${other.length ? `Seat ${s + 1} is empty from ${old}, seat ${other[0] + 1} already from ${free[other[0]]}. Take seat ${s + 1}, so that seat ${other[0] + 1} stays open for somebody who gets on earlier.` : `Seat ${s + 1} is empty by then, so ${name} rides there until ${to}.`}`, { good: [i] }, seats + placed.length - 1)
        }
        yield draw('end', `${away.length ? `Only ${words(away.map((i) => list[i].name))} found no seat` : 'Everybody has found a seat'}. The answer is ${away.length}.`)
        return away.length
      },
      code: {
        python: `
def fewest_turned_away(trips, seats):
    empty_from = [0] * seats
    away = 0
    for start, stop in sorted(trips, key=lambda t: t[1]):    #@ sort
        best = -1
        for s in range(seats):
            if empty_from[s] > start:                        #@ seat
                continue
            if best < 0 or empty_from[s] > empty_from[best]: #@ seat
                best = s
        if best < 0:                                         #@ away
            away += 1                                        #@ away
        else:
            empty_from[best] = stop                          #@ seat
    return away                                              #@ end
`,
        js: `
function fewestTurnedAway(trips, seats) {
  const sorted = [...trips].sort((a, b) => a[1] - b[1]);     //@ sort
  const emptyFrom = new Array(seats).fill(0);
  let away = 0;
  for (const [from, to] of sorted) {
    let best = -1;
    for (let s = 0; s < seats; s++) {
      if (emptyFrom[s] > from) continue;                     //@ seat
      if (best < 0 || emptyFrom[s] > emptyFrom[best]) best = s;   //@ seat
    }
    if (best < 0) away++;                                    //@ away
    else emptyFrom[best] = to;                               //@ seat
  }
  return away;                                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTurnedAway(int[][] trips, int seats) {
    int[][] sorted = trips.clone();
    Arrays.sort(sorted, (a, b) -> a[1] - b[1]);              //@ sort
    int[] emptyFrom = new int[seats];
    int away = 0;
    for (int[] trip : sorted) {
      int best = -1;
      for (int s = 0; s < seats; s++) {
        if (emptyFrom[s] > trip[0]) continue;                //@ seat
        if (best < 0 || emptyFrom[s] > emptyFrom[best]) best = s;   //@ seat
      }
      if (best < 0) away++;                                  //@ away
      else emptyFrom[best] = trip[1];                        //@ seat
    }
    return away;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestTurnedAway(vector<vector<int>> trips, int seats) {
  sort(trips.begin(), trips.end(),
       [](const auto& a, const auto& b) { return a[1] < b[1]; });   //@ sort
  vector<int> emptyFrom(seats, 0);
  int away = 0;
  for (const auto& trip : trips) {
    int best = -1;
    for (int s = 0; s < seats; s++) {
      if (emptyFrom[s] > trip[0]) continue;                  //@ seat
      if (best < 0 || emptyFrom[s] > emptyFrom[best]) best = s;   //@ seat
    }
    if (best < 0) away++;                                    //@ away
    else emptyFrom[best] = trip[1];                          //@ seat
  }
  return away;                                               //@ end
}
`,
      },
    },
    {
      id: 'farthest-on-top',
      name: 'Keep whoever rides farthest on top of a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Two lists are sorted, and each person goes into the heap once and comes out at most once. The number of seats plays no part.',
      idea: [
        'The rule is the one from the first solution, only the search is faster. A heap is a store that always has its largest value on top, here the person who rides farthest. When the bus is too full, the top is the one to turn away.',
        'How many are on board is a plain count. Add 1 when somebody gets on. For getting off, go through a second list, sorted by where people get off, and take away 1 for everybody who was not turned away.',
      ],
      right: [
        'People who have got off stay in the heap, and that does no harm. Somebody is turned away only when a person has just got on, and that person still rides on. So the one on top rides at least that far and is on the bus for certain.',
        'The top is therefore just the person whom the first solution finds by reading the whole list. All decisions are the same, and so is the number.',
      ],
      use: 'For large vehicles or long lists, a train with a thousand seats for instance. Also when computers take the place of seats and tasks that of people.',
      views: { trips: { type: 'intervals', label: 'trips, sorted by where people get on' }, heap: { type: 'heap', label: 'who, and until which stop' } },
      *steps({ trips, seats }) {
        const list = peopleOf(trips).sort((x, y) => x.from - y.from), byEnd = list.map((_, i) => i).sort((a, b) => list[a].to - list[b].to), heap = [], away = [], done = []
        const swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }, more = (a, b) => list[heap[a]].to > list[heap[b]].to
        const push = (p) => { let i = heap.push(p) - 1; while (i > 0 && more(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (!heap.length) return top; heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && more(kid + 1, kid)) kid++; if (kid >= heap.length || !more(kid, i)) return top; swap(i, kid); i = kid } }
        let aboard = 0, e = 0, stop = null
        const draw = (at, say, tone = {}, mark = {}) => ({
          at, say, vars: { seats, aboard: tone.bad?.length ? aboard - 1 : aboard, away: tone.bad?.length ?? away.length },
          trips: { bars: barsOf(list), tone: { bad: [...away], kept: [...done], pair: heap.filter((i) => !done.includes(i) && !Object.values(tone).flat().includes(i)), ...tone }, at: { stop } },
          heap: { cells: heap.map((i) => `${list[i].name} ${list[i].to}`), tone: { gone: heap.map((_, k) => k).filter((k) => done.includes(heap[k])), ...mark } },
        })
        yield draw('sort', `Looked for are as few people to turn away as possible, with ${chairs(seats)}. Sort the trips twice: by where people get on, and by where they get off.`)
        for (let i = 0; i < list.length; i++) {
          const { from, name, to } = list[i], off = []
          stop = from
          while (list[byEnd[e]].to <= from) { const k = byEnd[e++]; if (!away.includes(k)) { aboard--; off.push(k) } }
          done.push(...off)
          push(i); aboard++
          const start = `Stop ${stop}: ${off.length ? `${words(off.map((k) => list[k].name))} got off, take away ${off.length}. ` : ''}${name} gets on, rides until ${to} and goes into the heap.`
          if (aboard <= seats) { yield draw(off.length ? ['on', 'off'] : 'on', `${start} On board: ${aboard}. That is not too many.`, { now: [i] }, { now: [heap.indexOf(i)] }); continue }
          yield draw(off.length ? ['on', 'off'] : 'on', `${start} On board: ${aboard}, one too many.`, { now: [i] }, { now: [heap.indexOf(i)] })
          const top = heap[0]
          yield draw('away', `${list[top].name} is on top of the heap: nobody rides farther than ${list[top].to}. So without ${list[top].name} a seat is saved for the longest time. Turn ${list[top].name} away.`, { bad: [...away, top] }, { bad: [0] })
          pop(); aboard--; away.push(top)
        }
        yield draw('end', away.length ? `The bus never gets too full any more. Turned away: ${words(away.map((i) => list[i].name))}. The answer is ${away.length}.` : 'It never got too full. The answer is 0.', { good: list.map((_, i) => i).filter((i) => !away.includes(i)), pair: [], kept: [] })
        return away.length
      },
      code: {
        python: `
from heapq import heappush, heappop

def fewest_turned_away(trips, seats):
    by_start = sorted(range(len(trips)), key=lambda p: trips[p][0])      #@ sort
    by_end = sorted(range(len(trips)), key=lambda p: trips[p][1])        #@ sort
    sent_home = [False] * len(trips)
    heap = []
    aboard = away = e = 0
    for p in by_start:
        while trips[by_end[e]][1] <= trips[p][0]:            #@ on
            aboard -= not sent_home[by_end[e]]               #@ off
            e += 1
        heappush(heap, (-trips[p][1], p))                    #@ on
        aboard += 1                                          #@ on
        if aboard > seats:                                   #@ away
            sent_home[heappop(heap)[1]] = True               #@ away
            aboard -= 1                                      #@ away
            away += 1                                        #@ away
    return away                                              #@ end
`,
        js: `
function fewestTurnedAway(trips, seats) {
  const byStart = trips.map((_, p) => p).sort((a, b) => trips[a][0] - trips[b][0]);   //@ sort
  const byEnd = trips.map((_, p) => p).sort((a, b) => trips[a][1] - trips[b][1]);     //@ sort
  const sentHome = new Array(trips.length).fill(false), heap = [];
  let aboard = 0, away = 0, e = 0;
  for (const p of byStart) {
    while (trips[byEnd[e]][1] <= trips[p][0]) {              //@ on
      if (!sentHome[byEnd[e]]) aboard--;                     //@ off
      e++;
    }
    push(heap, [trips[p][1], p]);                            //@ on
    aboard++;                                                //@ on
    if (aboard > seats) {                                    //@ away
      sentHome[pop(heap)[1]] = true;                         //@ away
      aboard--;                                              //@ away
      away++;                                                //@ away
    }
  }
  return away;                                               //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][0] > heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] > heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] <= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestTurnedAway(int[][] trips, int seats) {
    int n = trips.length;
    Integer[] byStart = new Integer[n];
    for (int p = 0; p < n; p++) byStart[p] = p;
    Integer[] byEnd = byStart.clone();
    Arrays.sort(byStart, (a, b) -> trips[a][0] - trips[b][0]);           //@ sort
    Arrays.sort(byEnd, (a, b) -> trips[a][1] - trips[b][1]);             //@ sort
    boolean[] sentHome = new boolean[n];
    PriorityQueue<Integer> heap = new PriorityQueue<>((a, b) -> trips[b][1] - trips[a][1]);
    int aboard = 0, away = 0, e = 0;
    for (int p : byStart) {
      while (trips[byEnd[e]][1] <= trips[p][0]) {            //@ on
        if (!sentHome[byEnd[e]]) aboard--;                   //@ off
        e++;
      }
      heap.add(p);                                           //@ on
      aboard++;                                              //@ on
      if (aboard > seats) {                                  //@ away
        sentHome[heap.poll()] = true;                        //@ away
        aboard--;                                            //@ away
        away++;                                              //@ away
      }
    }
    return away;                                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <queue>
#include <vector>
using namespace std;

int fewestTurnedAway(const vector<vector<int>>& trips, int seats) {
  int n = trips.size();
  vector<int> byStart(n);
  iota(byStart.begin(), byStart.end(), 0);
  vector<int> byEnd = byStart;
  sort(byStart.begin(), byStart.end(),
       [&](int a, int b) { return trips[a][0] < trips[b][0]; });    //@ sort
  sort(byEnd.begin(), byEnd.end(),
       [&](int a, int b) { return trips[a][1] < trips[b][1]; });    //@ sort
  vector<bool> sentHome(n, false);
  priority_queue<pair<int, int>> heap;
  int aboard = 0, away = 0, e = 0;
  for (int p : byStart) {
    while (trips[byEnd[e]][1] <= trips[p][0]) {              //@ on
      if (!sentHome[byEnd[e]]) aboard--;                     //@ off
      e++;
    }
    heap.push({trips[p][1], p});                             //@ on
    aboard++;                                                //@ on
    if (aboard > seats) {                                    //@ away
      sentHome[heap.top().second] = true;                    //@ away
      heap.pop();
      aboard--;                                              //@ away
      away++;                                                //@ away
    }
  }
  return away;                                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns away whoever gets on when the bus is full',
      js: `
function fewestTurnedAway(trips, seats) {
  let board = [], away = 0;
  for (const [from, to] of [...trips].sort((a, b) => a[0] - b[0])) {
    board = board.filter((end) => end > from);
    if (board.length < seats) board.push(to);
    else away++;
  }
  return away;
}
`,
    },
    {
      name: 'Turns away whoever has the longest trip',
      js: `
function fewestTurnedAway(trips, seats) {
  let board = [], away = 0;
  for (const trip of [...trips].sort((a, b) => a[0] - b[0])) {
    board = board.filter((t) => t[1] > trip[0]);
    board.push(trip);
    if (board.length <= seats) continue;
    let out = 0;
    board.forEach((t, i) => { if (t[1] - t[0] > board[out][1] - board[out][0]) out = i; });
    board.splice(out, 1);
    away++;
  }
  return away;
}
`,
    },
    {
      name: 'Counts only how many are too many at the fullest stop',
      js: `
function fewestTurnedAway(trips, seats) {
  let most = 0;
  for (const [stop] of trips) {
    let count = 0;
    for (const [from, to] of trips) if (from <= stop && to > stop) count++;
    most = Math.max(most, count);
  }
  return Math.max(0, most - seats);
}
`,
    },
    {
      name: 'Lets people get on before the others get off',
      js: `
function fewestTurnedAway(trips, seats) {
  let board = [], away = 0;
  for (const [from, to] of [...trips].sort((a, b) => a[0] - b[0])) {
    board = board.filter((end) => end >= from);
    board.push(to);
    if (board.length <= seats) continue;
    board.splice(board.indexOf(Math.max(...board)), 1);
    away++;
  }
  return away;
}
`,
    },
  ],
  mistakes: [
    { title: 'First come, first served', text: 'It feels fair to turn away whoever finds no seat. But the one who sits there may ride to the last stop and cost many others their trip. All bookings are known beforehand, so those already on board can be the ones to stay at home.', wrong: 'Turns away whoever gets on when the bus is full', shows: { trips: [[0, 9], [1, 3], [4, 6]], seats: 1 } },
    { title: 'Turning away the longest trip', text: 'Somebody may have been on board for a long time and be almost there. What lies behind does not matter any more. With 0 to 5, 4 to 8, 5 to 7 and 7 to 9 on one seat the second person has to go, not the first with the longer trip.', wrong: 'Turns away whoever has the longest trip', shows: { trips: [[0, 5], [4, 8], [5, 7], [7, 9]], seats: 1 } },
    { title: 'Looking only at the fullest stop', text: 'The number of people too many at one stop is only a lower limit. If it gets too full twice with different people, each time somebody has to stay at home.', wrong: 'Counts only how many are too many at the fullest stop', shows: { trips: [[0, 2], [1, 3], [5, 7], [6, 8]], seats: 1 } },
    { title: 'The wrong order at a stop', text: 'Here people get off before others get on. So somebody who rides until stop 3 is no longer on board for a person who gets on at 3: take off everybody with `to <= from`.', wrong: 'Lets people get on before the others get off', shows: { trips: [[0, 3], [3, 6]], seats: 1 } },
  ],
  questions: [
    { q: 'How do I find out only whether there are enough seats?', a: 'Then nobody has to be chosen. Count: add 1 where somebody gets on, take away 1 where somebody gets off, and look whether the sum ever gets larger than the number of seats.' },
    { q: 'What is left of it with a single seat?', a: 'The well-known question of how many trips without overlap fit into one day. There the usual rule accepts whoever is finished first. Turning away whoever rides farthest comes to the same number from the other side.' },
    { q: 'What if groups book several seats each?', a: 'Then the rule breaks. Turning away one large group can save two small ones, so the farthest is not always the right one. With seats and groups of any size it becomes as hard as packing a bag, and no quick method is known that always finds the best.' },
    { q: 'What if some trips bring in more money?', a: 'Then counting heads is not enough, and the swap in the proof costs money. With one seat a table over the trips solves it. With several seats it can be written as a flow through a network.' },
    { q: 'And if people only turn up at the stop?', a: 'Then you do not know who comes later, and whoever sits cannot be sent away any more. Every rule can be caught out then, because it has to decide too early.' },
  ],
  related: ['most-ranges-without-overlap', 'how-many-rooms-are-needed', 'add-to-many-ranges', 'best-paid-jobs-without-overlap'],
}
