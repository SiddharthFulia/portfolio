const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const minutes = (n) => (n === 1 ? '1 minute' : `${n} minutes`)
const way = (a, b) => `${a} to ${b}`

// The good way with one thing wrong in it
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replaceAll(from, to), `
class Parcels {
  constructor() { this.away = new Map(); this.ways = new Map(); }
  leave(parcel, town, time) { this.away.set(parcel, [town, time]); }
  arrive(parcel, town, time) {
    const [start, since] = this.away.get(parcel), name = start + ' ' + town;
    const way = this.ways.get(name) ?? { sum: 0, count: 0 };
    way.sum += time - since;
    way.count++;
    this.ways.set(name, way);
  }
  average(start, goal) {
    const way = this.ways.get(start + ' ' + goal);
    return way ? Math.floor(way.sum / way.count) : -1;
  }
}
`)
/** Calls that keep the rules. Of 100 calls `share` are questions, the others are scans of `parcels` parcels. */
function mixed(r, n, parcels, towns, longest, share) {
  const away = new Map(), calls = []
  let clock = 0
  while (calls.length < n) {
    if (r.int(0, 99) < share) { calls.push(['average', r.int(1, towns), r.int(1, towns)]); continue }
    const parcel = r.int(0, parcels - 1), town = r.int(1, towns)
    if (away.has(parcel)) { calls.push(['arrive', parcel, town, Math.min(MOST, away.get(parcel) + r.int(0, longest))]); away.delete(parcel) }
    else { clock = Math.min(MOST, clock + r.int(0, 3)); away.set(parcel, clock); calls.push(['leave', parcel, town, clock]) }
  }
  return { calls }
}

export default {
  rank: 31008,
  title: 'How long do parcels take between two towns',
  known: ['Average time between two places'],
  also: ['average travel time', 'check in and check out', 'running average per pair', 'sum and count in a hash map'],
  level: 'easy',
  sections: ['hashing'],
  parts: { design: 'hash-maps-and-caches', hashing: 'frequency-counting' },
  tags: ['design', 'hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Parcels are scanned when they leave a town and when they arrive. Tell how long the trip between two towns takes.',

  task: [
    'Parcels travel between towns, and all have a number. A parcel is scanned when it leaves a town and when it arrives in one. Build the class `Parcels`.',
    '`leave(parcel, town, time)` and `arrive(parcel, town, time)` tell of a scan in minute `time`. A parcel can travel many times, but it always arrives before it leaves again.',
    '`average(start, goal)` returns how many minutes a trip from town `start` to town `goal` takes on average, rounded down to a whole number. Only trips that have ended count, and the way back is another way. If there was no such trip yet, return -1.',
  ],
  call: {
    kind: 'class',
    name: 'Parcels',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 250000, most: 9 } },
    does: { leave: { takes: { parcel: 'int', town: 'int', time: 'int' } }, arrive: { takes: { parcel: 'int', town: 'int', time: 'int' } }, average: { takes: { start: 'int', goal: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const away = new Map()
      for (const [verb, parcel, , time] of calls) {
        if (verb === 'leave') { if (away.has(parcel)) return 'A parcel on the way cannot leave again.'; away.set(parcel, time) }
        if (verb === 'arrive') {
          if (!away.has(parcel)) return 'Only a parcel that has left can arrive.'
          if (away.get(parcel) > time) return 'A parcel does not arrive before it has left.'
          away.delete(parcel)
        }
      }
    },
  },
  examples: [
    { in: { calls: [['leave', 7, 3, 10], ['leave', 4, 3, 12], ['arrive', 7, 8, 31], ['average', 3, 8], ['arrive', 4, 8, 50], ['average', 3, 8], ['average', 8, 3]] }, out: [null, null, null, 21, null, 29, -1], why: 'Parcel 7 took 21 minutes, and parcel 4 was still on the way at the first question. It took 38 minutes. Together that is 59 for two trips, so 29.5, rounded down. Nothing went from 8 to 3.' },
    { in: { calls: [['leave', 2, 1, 6], ['arrive', 2, 11, 6], ['average', 1, 11], ['leave', 2, 11, 9], ['arrive', 2, 1, 13], ['average', 11, 1], ['average', 1, 11]] }, out: [null, null, 0, null, null, 4, 0], why: 'The same parcel goes there and back. The first trip begins and ends in the same minute, so the average is 0. That is not the same as no trip at all.' },
  ],
  limits: [
    { is: 'Up to 250,000 calls', so: 'With 62,500 trips and 125,000 questions, going through all trips each time takes 7.8 billion steps.' },
    { is: 'Numbers of parcels and towns from 0 to 1,000,000,000', so: 'A table with a place for each pair of towns is out of the question. Keep only the ways on which something has travelled.' },
    { is: 'Minutes from 0 to 1,000,000,000', so: 'Three long trips on the same way add up to more than 32 bits can hold.' },
  ],
  hints: [
    'When a parcel arrives, you need to know where and when it left. Under which name would you look that up?',
    'Two averages cannot be put together if you do not know how many trips are in each of them. What do you keep instead for each way?',
    'You need two hash maps. One says for each parcel on the way where and when it left. The other has the sum of the minutes and the number of trips for each pair of towns.',
  ],
  asks: {
    views: { away: { type: 'map', label: 'on the way since (town at minute)' }, trips: { type: 'map', label: 'trips that have ended, in minutes' } },
    *steps() {
      const draw = (say, away, trips, a = {}, t = {}) => ({ say, away: { pairs: away, tone: a }, trips: { pairs: trips, tone: t } })
      yield draw('Parcel 7 leaves town 3 in minute 10, and parcel 4 leaves it in minute 12.', [[7, '3 at 10'], [4, '3 at 12']], [], { now: [7, 4] })
      yield draw('In minute 31 parcel 7 arrives in town 8. The trip took 21 minutes.', [[4, '3 at 12']], [['3 to 8', '21']], {}, { now: ['3 to 8'] })
      yield draw('`average(3, 8)` is 21. Parcel 4 is still on the way and does not count.', [[4, '3 at 12']], [['3 to 8', '21']], {}, { good: ['3 to 8'] })
      yield draw('Parcel 4 arrives in minute 50. That makes 38 minutes.', [], [['3 to 8', '21, 38']], {}, { now: ['3 to 8'] })
      yield draw('Now two trips have taken 59 minutes, which is 29.5 on average. The answer is 29.', [], [['3 to 8', '21, 38']], {}, { good: ['3 to 8'] })
      yield draw('`average(8, 3)` asks for the other direction. There was no such trip, so -1.', [], [['3 to 8', '21, 38']])
    },
  },
  hidden: [
    { name: 'A question before any trip', in: { calls: [['average', 1, 2]] }, breaks: 'Dividing by the number of trips, which is 0 here.' },
    { name: 'There and back', in: { calls: [['leave', 1, 5, 0], ['arrive', 1, 6, 10], ['leave', 1, 6, 20], ['arrive', 1, 5, 70], ['average', 5, 6], ['average', 6, 5]] }, breaks: 'Counting both directions as one way. Going takes 10 minutes and coming back 50.', catches: ['Takes both directions as one way'] },
    { name: 'Still on the way', in: { calls: [['leave', 3, 1, 100], ['average', 1, 2], ['leave', 9, 1, 100], ['arrive', 9, 2, 100], ['average', 1, 2], ['arrive', 3, 2, 200], ['average', 1, 2]] }, breaks: 'Counting a parcel when it leaves. One of the two arrives in the same minute, and the other one is scanned again much later.', catches: ['Takes an average of 0 for no trip'] },
    { name: 'The same parcel again', in: { calls: [['leave', 5, 1, 0], ['arrive', 5, 2, 30], ['leave', 5, 1, 100], ['arrive', 5, 2, 110], ['average', 1, 2]] }, breaks: 'Keeping the first time at which a parcel left. The second trip took 10 minutes and not 110.', catches: ['Keeps the first scan of a parcel'] },
    { name: 'On from town to town', in: { calls: [['leave', 8, 1, 0], ['arrive', 8, 2, 10], ['leave', 8, 2, 15], ['arrive', 8, 3, 40], ['average', 1, 3], ['average', 1, 2], ['average', 2, 3]] }, breaks: 'Joining two trips of one parcel into a long one. Nothing went from 1 to 3 in a single trip.', catches: ['Keeps the first scan of a parcel'] },
    { name: 'Three trips, one of them long', in: { calls: [['leave', 1, 4, 0], ['leave', 2, 4, 0], ['leave', 3, 4, 0], ['arrive', 1, 7, 10], ['arrive', 2, 7, 20], ['arrive', 3, 7, 63], ['average', 4, 7]] }, breaks: 'Taking the average of the old average and the new trip. 15 and 63 would give 39, but the three trips have 31 on average.', catches: ['Averages the old average and the new trip'] },
    { name: 'Just below a whole number', in: { calls: [['leave', 1, 4, 0], ['arrive', 1, 7, 5], ['leave', 1, 4, 10], ['arrive', 1, 7, 16], ['leave', 1, 4, 20], ['arrive', 1, 7, 26], ['average', 4, 7]] }, breaks: 'Rounding to the nearest number. 17 minutes for three trips are 5.67 each, and the answer is 5.', catches: ['Rounds to the nearest number'] },
    { name: 'Ways that look alike', in: { calls: [['leave', 1, 1, 0], ['arrive', 1, 23, 8], ['leave', 1, 12, 10], ['arrive', 1, 3, 90], ['average', 1, 23], ['average', 12, 3], ['average', 123, 0]] }, breaks: 'Writing both numbers next to each other without a gap. 1 and 23 then give the same name as 12 and 3.', catches: ['Glues the two numbers together'] },
    { name: 'Back in the same town', in: { calls: [['leave', 6, 0, 0], ['arrive', 6, 0, 0], ['average', 0, 0], ['leave', 6, 0, 3], ['arrive', 6, 0, 10], ['average', 0, 0]] }, breaks: 'Taking an average of 0 for “no trip”. This trip took no time, and the towns have the number 0 as well.', catches: ['Takes an average of 0 for no trip'] },
    { name: 'Three very long trips', in: { calls: [['leave', MOST, MOST, 0], ['arrive', MOST, 0, MOST], ['leave', 1, MOST, 0], ['arrive', 1, 0, MOST], ['leave', 2, MOST, 1], ['arrive', 2, 0, MOST], ['average', MOST, 0], ['average', MOST, 1]] }, breaks: 'Adding up the minutes in 32 bits. The sum is almost three billion. And nothing went to town 1, although its number is so close to 0.', catches: ['Adds up in 32 bits', 'Makes one number of both towns'] },
    { name: 'Two towns next to each other', in: { calls: [['leave', 1, MOST, 0], ['arrive', 1, 20, 10], ['average', MOST, 21], ['average', MOST, 20]] }, breaks: 'Working out one number for both towns, as large as 10^18. In JavaScript numbers of that size are no longer exact, and the ways to 20 and to 21 become the same.', catches: ['Makes one number of both towns'] },
    { name: 'Largest size, one way for all', size: 250000, make: 'worst', breaks: 'Adding up all trips of a way at each question. 62,500 trips lie on a single way, and 125,000 questions ask for it.', catches: ['all-trips', 'list-for-each-way', 'Adds up in 32 bits'] },
    { name: 'Largest size, all questions at the end', size: 250000, make: (r, n) => { const far = (town) => (town > 20 ? MOST - 40 + town : town), trips = mixed(r, n >> 1, Math.max(1, n >> 3), 40, MOST >> 1, 0).calls.map(([verb, parcel, town, time]) => [verb, parcel, far(town), time]); return { calls: [...trips, ...range(trips.length, n).map(() => ['average', far(r.int(1, 40)), far(r.int(1, 40))])] } }, breaks: 'Going through all trips for each question. More than 50,000 of them have ended when the 125,000 questions begin.', catches: ['all-trips', 'Adds up in 32 bits', 'Glues the two numbers together', 'Makes one number of both towns'] },
    { name: 'Largest size, by chance', size: 250000, make: 'random', breaks: 'Going through all trips for each question. Their number grows from call to call.', catches: ['all-trips: python, java'], near: ['all-trips: js, cpp'] },
  ],
  random(r, n = r.int(4, 9)) {
    if (n > 9) return mixed(r, n, Math.max(1, n >> 4), Math.min(300, 2 + (n >> 4)), 100000, 50)
    return mixed(r, n, 2, 2, 9, 35)
  },
  worst(n) {
    const trips = Math.max(1, n >> 2)
    return { calls: [...range(0, trips).flatMap((i) => [['leave', i, 1, i], ['arrive', i, 2, MOST - 7 * i]]), ...range(2 * trips, n).map(() => ['average', 1, 2])].slice(0, Math.max(n, 2)) }
  },

  approaches: [
    {
      id: 'all-trips',
      name: 'Write down every trip',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. A scan takes one step, but each question goes through all trips that have ended. With 62,500 trips and 125,000 questions that is 7.8 billion steps.',
      idea: [
        'When a parcel leaves, note its town and its time under its number. When it arrives, look that up and write the trip into a list: start, goal and minutes.',
        'For a question go through the whole list. Add up the minutes of all trips with this start and this goal, and count them. Divide at the end, or return -1 if none was found.',
      ],
      right: 'Each trip gets into the list exactly when it ends, with the time between its own two scans. The question looks at every one of them, so the sum and the number are complete.',
      use: 'Fine if questions are rare. And the list can also answer other questions, for example which trip was the longest.',
      views: { away: { type: 'map', label: 'on the way since (town at minute)' }, trips: { type: 'grid', look: 'table', label: 'trips that have ended' } },
      *steps({ calls }) {
        const away = new Map(), trips = [], out = []
        const draw = (at, say, tone = {}, a = {}) => ({ at, say, vars: {}, away: { pairs: [...away].map(([p, [t, m]]) => [p, `${t} at ${m}`]), tone: a }, trips: { rows: trips, top: trips.length ? ['start', 'goal', 'minutes'] : [], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[i, 0], [i, 1], [i, 2]])])) } })
        yield draw('begin', 'Nothing is on the way, and the list is empty.')
        for (const [verb, a, b, time] of calls) {
          if (verb === 'leave') { away.set(a, [b, time]); out.push(null); yield draw('leave', `Parcel ${a} leaves town ${b} in minute ${time}. Note both under its number.`, {}, { now: [a] }); continue }
          if (verb === 'arrive') {
            const [start, since] = away.get(a)
            away.delete(a)
            trips.push([start, b, time - since])
            out.push(null)
            yield draw('arrive', `Parcel ${a} arrives in town ${b}. It left town ${start} in minute ${since}, so the trip took ${minutes(time - since)}.`, { now: [trips.length - 1] })
            continue
          }
          const mine = trips.flatMap(([x, y], i) => (x === a && y === b ? [i] : [])), sum = mine.reduce((s, i) => s + trips[i][2], 0)
          out.push(mine.length ? Math.floor(sum / mine.length) : -1)
          yield draw(['ask', ...(mine.length ? ['add', 'answer'] : ['none'])], `\`average(${a}, ${b})\`: ${mine.length ? `${mine.length === 1 ? '1 trip' : `${mine.length} trips`} with ${minutes(sum)} in all, so ${Math.floor(sum / mine.length)}.` : 'no trip in the list fits, so -1.'}`, { good: mine })
        }
        return out
      },
      code: {
        python: `
class Parcels:
    def __init__(self):
        self.away = {}                           #@ begin
        self.trips = []                          #@ begin

    def leave(self, parcel, town, time):
        self.away[parcel] = (town, time)         #@ leave

    def arrive(self, parcel, town, time):
        start, since = self.away.pop(parcel)     #@ arrive
        self.trips.append((start, town, time - since))   #@ arrive

    def average(self, start, goal):
        total = count = 0                        #@ ask
        for a, b, minutes in self.trips:
            if a == start and b == goal:
                total += minutes                 #@ add
                count += 1                       #@ add
        if count == 0:
            return -1                            #@ none
        return total // count                    #@ answer
`,
        js: `
class Parcels {
  constructor() {
    this.away = new Map();                       //@ begin
    this.trips = [];                             //@ begin
  }
  leave(parcel, town, time) {
    this.away.set(parcel, [town, time]);         //@ leave
  }
  arrive(parcel, town, time) {
    const [start, since] = this.away.get(parcel);   //@ arrive
    this.away.delete(parcel);                    //@ arrive
    this.trips.push({ start, goal: town, minutes: time - since });   //@ arrive
  }
  average(start, goal) {
    let total = 0, count = 0;                    //@ ask
    for (const trip of this.trips) {
      if (trip.start === start && trip.goal === goal) {
        total += trip.minutes;                   //@ add
        count++;                                 //@ add
      }
    }
    if (count === 0) return -1;                  //@ none
    return Math.floor(total / count);            //@ answer
  }
}
`,
        java: `
import java.util.*;

class Parcels {
  private final Map<Integer, int[]> away = new HashMap<>();   //@ begin
  private final List<int[]> trips = new ArrayList<>();   //@ begin

  void leave(int parcel, int town, int time) {
    away.put(parcel, new int[] {town, time});    //@ leave
  }

  void arrive(int parcel, int town, int time) {
    int[] scan = away.remove(parcel);            //@ arrive
    trips.add(new int[] {scan[0], town, time - scan[1]});   //@ arrive
  }

  int average(int start, int goal) {
    long total = 0, count = 0;                   //@ ask
    for (int[] trip : trips) {
      if (trip[0] == start && trip[1] == goal) {
        total += trip[2];                        //@ add
        count++;                                 //@ add
      }
    }
    if (count == 0) return -1;                   //@ none
    return (int) (total / count);                //@ answer
  }
}
`,
        cpp: `
#include <array>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Parcels {
  unordered_map<int, pair<int, int>> away;
  vector<array<int, 3>> trips;

 public:
  Parcels() {}                                   //@ begin

  void leave(int parcel, int town, int time) {
    away[parcel] = {town, time};                 //@ leave
  }

  void arrive(int parcel, int town, int time) {
    auto [start, since] = away[parcel];          //@ arrive
    away.erase(parcel);                          //@ arrive
    trips.push_back({start, town, time - since});   //@ arrive
  }

  int average(int start, int goal) {
    long long total = 0, count = 0;              //@ ask
    for (auto& [a, b, minutes] : trips) {
      if (a == start && b == goal) {
        total += minutes;                        //@ add
        count++;                                 //@ add
      }
    }
    if (count == 0) return -1;                   //@ none
    return total / count;                        //@ answer
  }
};
`,
      },
    },
    {
      id: 'list-for-each-way',
      name: 'A list of minutes for each way',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. A question only reads the trips of its own way. But if most parcels take the same way, these are nearly all: 62,500 trips and 125,000 questions are 7.8 billion additions again.',
      idea: [
        'Make the pair of start and goal the key of a hash map. Behind it stands a list with the minutes of all trips on this way.',
        'When a parcel arrives, put the minutes of its trip into the right list. For a question take the list out, add it up and divide by its length.',
      ],
      right: 'A list holds exactly the trips with this start and this goal, because both are in the key. Two directions have two keys, so they never mix.',
      use: 'Worth it if you also want the middle value or the slowest trip of a way. Those cannot be found from a sum.',
      views: { away: { type: 'map', label: 'on the way since (town at minute)' }, ways: { type: 'map', label: 'minutes of all trips on each way' } },
      *steps({ calls }) {
        const away = new Map(), ways = new Map(), out = []
        const draw = (at, say, tone = {}, a = {}) => ({ at, say, vars: {}, away: { pairs: [...away].map(([p, [t, m]]) => [p, `${t} at ${m}`]), tone: a }, ways: { pairs: [...ways].map(([name, list]) => [name, list.join(', ')]), tone } })
        yield draw('begin', 'Both hash maps are empty.')
        for (const [verb, a, b, time] of calls) {
          if (verb === 'leave') { away.set(a, [b, time]); out.push(null); yield draw('leave', `Parcel ${a} leaves town ${b} in minute ${time}.`, {}, { now: [a] }); continue }
          if (verb === 'arrive') {
            const [start, since] = away.get(a), name = way(start, b), fresh = !ways.has(name)
            away.delete(a)
            ways.set(name, [...(ways.get(name) ?? []), time - since])
            out.push(null)
            yield draw('arrive', `Parcel ${a} arrives after ${minutes(time - since)}. ${fresh ? `It is the first one on the way ${name}, so a new list begins.` : `Put that into the list of ${name}.`}`, { now: [name] })
            continue
          }
          const name = way(a, b), list = ways.get(name), sum = list?.reduce((x, y) => x + y, 0)
          out.push(list ? Math.floor(sum / list.length) : -1)
          yield draw(['ask', list ? 'answer' : 'none'], list ? `\`average(${a}, ${b})\`: add up ${list.join(' and ')}, divide ${sum} by ${list.length}. The answer is ${Math.floor(sum / list.length)}.` : `\`average(${a}, ${b})\`: there is no list for ${name}, so -1.`, list ? { good: [name] } : {})
        }
        return out
      },
      code: {
        python: `
class Parcels:
    def __init__(self):
        self.away = {}                           #@ begin
        self.ways = {}                           #@ begin

    def leave(self, parcel, town, time):
        self.away[parcel] = (town, time)         #@ leave

    def arrive(self, parcel, town, time):
        start, since = self.away.pop(parcel)     #@ arrive
        self.ways.setdefault((start, town), []).append(time - since)   #@ arrive

    def average(self, start, goal):
        minutes = self.ways.get((start, goal))   #@ ask
        if minutes is None:
            return -1                            #@ none
        return sum(minutes) // len(minutes)      #@ answer
`,
        js: `
class Parcels {
  constructor() {
    this.away = new Map();                       //@ begin
    this.ways = new Map();                       //@ begin
  }
  leave(parcel, town, time) {
    this.away.set(parcel, [town, time]);         //@ leave
  }
  arrive(parcel, town, time) {
    const [start, since] = this.away.get(parcel);   //@ arrive
    this.away.delete(parcel);                    //@ arrive
    const way = start + ' ' + town;              //@ arrive
    if (!this.ways.has(way)) this.ways.set(way, []);
    this.ways.get(way).push(time - since);       //@ arrive
  }
  average(start, goal) {
    const minutes = this.ways.get(start + ' ' + goal);   //@ ask
    if (!minutes) return -1;                     //@ none
    const total = minutes.reduce((sum, x) => sum + x, 0);   //@ answer
    return Math.floor(total / minutes.length);   //@ answer
  }
}
`,
        java: `
import java.util.*;

class Parcels {
  private final Map<Integer, int[]> away = new HashMap<>();   //@ begin
  private final Map<Long, List<Integer>> ways = new HashMap<>();   //@ begin

  private long way(int start, int goal) {
    return start * 1_000_000_001L + goal;
  }

  void leave(int parcel, int town, int time) {
    away.put(parcel, new int[] {town, time});    //@ leave
  }

  void arrive(int parcel, int town, int time) {
    int[] scan = away.remove(parcel);            //@ arrive
    long way = way(scan[0], town);               //@ arrive
    ways.computeIfAbsent(way, w -> new ArrayList<>()).add(time - scan[1]);   //@ arrive
  }

  int average(int start, int goal) {
    List<Integer> minutes = ways.get(way(start, goal));   //@ ask
    if (minutes == null) return -1;              //@ none
    long total = 0;                              //@ answer
    for (int x : minutes) total += x;            //@ answer
    return (int) (total / minutes.size());       //@ answer
  }
}
`,
        cpp: `
#include <numeric>
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class Parcels {
  unordered_map<int, pair<int, int>> away;
  unordered_map<long long, vector<int>> ways;

  long long way(int start, int goal) { return start * 1000000001LL + goal; }

 public:
  Parcels() {}                                   //@ begin

  void leave(int parcel, int town, int time) {
    away[parcel] = {town, time};                 //@ leave
  }

  void arrive(int parcel, int town, int time) {
    auto [start, since] = away[parcel];          //@ arrive
    away.erase(parcel);                          //@ arrive
    ways[way(start, town)].push_back(time - since);   //@ arrive
  }

  int average(int start, int goal) {
    auto found = ways.find(way(start, goal));    //@ ask
    if (found == ways.end()) return -1;          //@ none
    auto& minutes = found->second;               //@ answer
    return accumulate(minutes.begin(), minutes.end(), 0LL) / (int)minutes.size();   //@ answer
  }
};
`,
      },
    },
    {
      id: 'sum-and-count',
      name: 'Only the sum and the number of trips',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls. Every call looks up one or two entries in a hash map and changes two numbers. That is the same work whether a way has one trip or 62,500.',
      idea: [
        'An average needs only two numbers: all minutes together, and how many trips there were. Keep both for each pair of start and goal.',
        'When a parcel arrives, look up where and when it left. Add its minutes to the sum of the way and 1 to the number.',
        'For a question divide one by the other. If the way has no entry, nothing ever travelled on it, and the answer is -1.',
      ],
      right: 'After each arrival the sum and the number are those of all trips on this way that have ended, because the new trip was added to both. Dividing only when somebody asks loses nothing by rounding.',
      use: 'The normal way to keep averages, also in programs that count visits or measure times. Save both parts, never the average itself.',
      views: { away: { type: 'map', label: 'on the way since (town at minute)' }, ways: { type: 'map', label: 'each way: sum of minutes / trips' } },
      *steps({ calls }) {
        const away = new Map(), ways = new Map(), out = []
        const draw = (at, say, tone = {}, a = {}) => ({ at, say, vars: {}, away: { pairs: [...away].map(([p, [t, m]]) => [p, `${t} at ${m}`]), tone: a }, ways: { pairs: [...ways].map(([name, [sum, count]]) => [name, `${sum} / ${count}`]), tone } })
        yield draw('begin', 'Both hash maps are empty.')
        for (const [verb, a, b, time] of calls) {
          if (verb === 'leave') { away.set(a, [b, time]); out.push(null); yield draw('leave', `Parcel ${a} leaves town ${b} in minute ${time}.`, {}, { now: [a] }); continue }
          if (verb === 'arrive') {
            const [start, since] = away.get(a), name = way(start, b), [sum, count] = ways.get(name) ?? [0, 0]
            away.delete(a)
            ways.set(name, [sum + time - since, count + 1])
            out.push(null)
            yield draw('arrive', `Parcel ${a} took ${minutes(time - since)} from ${name}. The sum goes from ${sum} to ${sum + time - since}, the number from ${count} to ${count + 1}.`, { now: [name] })
            continue
          }
          const name = way(a, b), entry = ways.get(name)
          out.push(entry ? Math.floor(entry[0] / entry[1]) : -1)
          yield draw(['ask', entry ? 'answer' : 'none'], entry ? `\`average(${a}, ${b})\`: divide ${entry[0]} by ${entry[1]}. ${entry[0] % entry[1] ? 'Rounded down, that is' : 'That is'} ${Math.floor(entry[0] / entry[1])}.` : `\`average(${a}, ${b})\`: the way ${name} has no entry, so -1.`, entry ? { good: [name] } : {})
        }
        return out
      },
      code: {
        python: `
class Parcels:
    def __init__(self):
        self.away = {}                           #@ begin
        self.ways = {}                           #@ begin

    def leave(self, parcel, town, time):
        self.away[parcel] = (town, time)         #@ leave

    def arrive(self, parcel, town, time):
        start, since = self.away.pop(parcel)     #@ arrive
        total, count = self.ways.get((start, town), (0, 0))   #@ arrive
        self.ways[start, town] = (total + time - since, count + 1)   #@ arrive

    def average(self, start, goal):
        if (start, goal) not in self.ways:       #@ ask
            return -1                            #@ none
        total, count = self.ways[start, goal]    #@ answer
        return total // count                    #@ answer
`,
        js: `
class Parcels {
  constructor() {
    this.away = new Map();                       //@ begin
    this.ways = new Map();                       //@ begin
  }
  leave(parcel, town, time) {
    this.away.set(parcel, [town, time]);         //@ leave
  }
  arrive(parcel, town, time) {
    const [start, since] = this.away.get(parcel);   //@ arrive
    this.away.delete(parcel);                    //@ arrive
    const name = start + ' ' + town;             //@ arrive
    const way = this.ways.get(name) ?? { total: 0, count: 0 };   //@ arrive
    way.total += time - since;                   //@ arrive
    way.count++;                                 //@ arrive
    this.ways.set(name, way);
  }
  average(start, goal) {
    const way = this.ways.get(start + ' ' + goal);   //@ ask
    if (!way) return -1;                         //@ none
    return Math.floor(way.total / way.count);    //@ answer
  }
}
`,
        java: `
import java.util.*;

class Parcels {
  private final Map<Integer, int[]> away = new HashMap<>();   //@ begin
  private final Map<Long, long[]> ways = new HashMap<>();   //@ begin

  private long way(int start, int goal) {
    return start * 1_000_000_001L + goal;
  }

  void leave(int parcel, int town, int time) {
    away.put(parcel, new int[] {town, time});    //@ leave
  }

  void arrive(int parcel, int town, int time) {
    int[] scan = away.remove(parcel);            //@ arrive
    long[] sums = ways.computeIfAbsent(way(scan[0], town), w -> new long[2]);   //@ arrive
    sums[0] += time - scan[1];                   //@ arrive
    sums[1]++;                                   //@ arrive
  }

  int average(int start, int goal) {
    long[] sums = ways.get(way(start, goal));    //@ ask
    if (sums == null) return -1;                 //@ none
    return (int) (sums[0] / sums[1]);            //@ answer
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
using namespace std;

class Parcels {
  unordered_map<int, pair<int, int>> away;
  unordered_map<long long, pair<long long, int>> ways;

  long long way(int start, int goal) { return start * 1000000001LL + goal; }

 public:
  Parcels() {}                                   //@ begin

  void leave(int parcel, int town, int time) {
    away[parcel] = {town, time};                 //@ leave
  }

  void arrive(int parcel, int town, int time) {
    auto [start, since] = away[parcel];          //@ arrive
    away.erase(parcel);                          //@ arrive
    auto& sums = ways[way(start, town)];         //@ arrive
    sums.first += time - since;                  //@ arrive
    sums.second++;                               //@ arrive
  }

  int average(int start, int goal) {
    auto found = ways.find(way(start, goal));    //@ ask
    if (found == ways.end()) return -1;          //@ none
    return found->second.first / found->second.second;   //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Takes both directions as one way', js: flaw(["start + ' ' + town", "Math.min(start, town) + ' ' + Math.max(start, town)"], ["start + ' ' + goal", "Math.min(start, goal) + ' ' + Math.max(start, goal)"]) },
    { name: 'Averages the old average and the new trip', js: flaw(['way.sum += time - since;\n    way.count++;', 'way.sum = way.count ? (way.sum + time - since) / 2 : time - since;\n    way.count = 1;']) },
    { name: 'Rounds to the nearest number', js: flaw(['Math.floor', 'Math.round']) },
    { name: 'Keeps the first scan of a parcel', js: flaw(['this.away.set(parcel', 'if (!this.away.has(parcel)) this.away.set(parcel']) },
    { name: 'Takes an average of 0 for no trip', js: flaw(['way ? Math.floor(way.sum / way.count) : -1', 'way?.sum ? Math.floor(way.sum / way.count) : -1']) },
    { name: 'Glues the two numbers together', js: flaw(["start + ' ' + ", "start + '' + "]) },
    { name: 'Makes one number of both towns', js: flaw(["start + ' ' + town", 'start * 1000000001 + town'], ["start + ' ' + goal", 'start * 1000000001 + goal']) },
    { name: 'Adds up in 32 bits', js: flaw(['way.sum += time - since;', 'way.sum = (way.sum + time - since) | 0;'], ['Math.floor', 'Math.trunc']) },
  ],
  mistakes: [
    { title: 'Mixing up there and back', text: 'The way from 3 to 8 can take longer than the one from 8 to 3. So the order of the two towns belongs into the key. Sorting them, or adding them up, throws it away.', wrong: 'Takes both directions as one way', shows: { calls: [['leave', 9, 2, 0], ['arrive', 9, 6, 12], ['average', 6, 2]] } },
    { title: 'Putting averages together', text: 'The average of 10 and 20 is 15. With a third trip of 60 minutes the new average is 30, not the middle between 15 and 60. Keep the sum and the number, and divide only when asked.', wrong: 'Averages the old average and the new trip', shows: { calls: [['leave', 1, 5, 0], ['arrive', 1, 4, 10], ['leave', 1, 5, 20], ['arrive', 1, 4, 40], ['leave', 1, 5, 50], ['arrive', 1, 4, 110], ['average', 5, 4]] } },
    { title: 'Making one text of two numbers', text: 'Without a sign between them, 2 and 34 give the same text as 23 and 4. Put a space or a comma between them, or use a pair as the key if your language has one.', wrong: 'Glues the two numbers together', shows: { calls: [['leave', 1, 2, 0], ['arrive', 1, 34, 6], ['average', 23, 4]] } },
    { title: 'Testing the average with “if”', text: 'A trip can take less than a minute, so an average of 0 is possible. Ask whether the way has an entry, not whether its value is 0.', wrong: 'Takes an average of 0 for no trip', shows: { calls: [['leave', 3, 7, 4], ['arrive', 3, 8, 4], ['average', 7, 8]] } },
  ],
  questions: [
    { q: 'Could I make one number of the two towns, as Java and C++ do here?', a: 'Yes, start times 1,000,000,001 plus goal is different for each pair. It goes up to 10^18 and fits into 64 bits. In JavaScript whole numbers are exact only up to about 9 · 10^15, so a text with a gap is safer there.' },
    { q: 'What if I want the average of the last 100 trips only?', a: 'Then keep these 100 times in a queue for each way. Add the new one to the sum, and when the queue is too long, take the oldest one out and subtract it.' },
    { q: 'What if a parcel gets lost and never arrives?', a: 'Then its entry stays in the first hash map for ever, but it changes no average. A real program would clean up from time to time and throw out entries that are older than some weeks.' },
    { q: 'How would I find the trips of a parcel over several towns?', a: 'Keep the first scan of the whole journey as well, and add up under the pair of first and last town when it is finished. Somebody has to say when that is, because each stop could be the last one.' },
  ],
  related: ['average-of-the-last-k', 'value-at-a-point-in-time', 'calls-in-the-last-minutes', 'counters-with-smallest-and-largest', 'hash-map-from-scratch'],
}
