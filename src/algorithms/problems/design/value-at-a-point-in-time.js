const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

export default {
  rank: 428,
  title: 'Value at a point in time',
  known: ['time stamps', 'version history'],
  also: ['time based key-value store', 'time map', 'price on a given day'],
  level: 'medium',
  sections: ['binary-search'],
  tags: ['design', 'hash map', 'binary search'],
  topics: ['hash-tables', 'searching'],
  about: 'Prices of rooms change from time to time. Keep them so that you can say what any room cost on any day.',

  task: [
    'A guesthouse changes the prices of its rooms now and then. Build a class `PriceBook` that remembers them. `change(room, day, price)` notes that a room costs this price from this day on. `ask(room, day)` returns what the room cost on that day.',
    'A price holds until the next change of the same room. If the room had no price yet on that day, return -1. The changes of one room come in the order of time, each on a later day than the one before. Different rooms do not care about each other, and questions may be about any day.',
  ],
  call: {
    kind: 'class',
    name: 'PriceBook',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 1000000, least: 1, upTo: 50000, most: 12 } },
    does: { change: { takes: { room: 'int', day: 'int', price: 'int' } }, ask: { takes: { room: 'int', day: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const last = new Map()
      for (const [verb, room, day] of calls) {
        if (verb !== 'change') continue
        if (last.get(room) >= day) return `Room ${room}: the change on day ${day} does not come after the one on day ${last.get(room)}.`
        last.set(room, day)
      }
    },
  },
  examples: [
    { in: { calls: [['change', 3, 2, 60], ['change', 3, 5, 75], ['change', 8, 4, 90], ['change', 3, 9, 70], ['change', 3, 12, 80], ['change', 3, 15, 95], ['ask', 3, 10], ['ask', 3, 5], ['ask', 8, 3], ['ask', 3, 20]] }, out: [null, null, null, null, null, null, 70, 75, -1, 95], why: 'On day 10 the price of day 9 still holds. On day 5 the new price holds already. Room 8 has no price before day 4. After day 15 nothing changed any more.' },
    { in: { calls: [['ask', 6, 1], ['change', 6, 4, 50], ['ask', 6, 3], ['ask', 6, 4], ['change', 6, 7, 55], ['ask', 6, 6], ['ask', 6, 7]] }, out: [-1, null, -1, 50, null, 50, 55], why: 'Before day 4 the room has no price. From day 4 to day 6 it costs 50, from day 7 on 55.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'Half of them can be changes of one room, the other half questions about its first days. Walking back each time makes 625 million steps.' },
    { is: 'Rooms, days and prices between 1 and 1,000,000', so: 'A table with a cell for each room and each day would have a million times a million cells.' },
  ],
  hints: [
    'Which of all the changes decides the answer to one question? Say it in one sentence, with the words “room” and “day”.',
    'It is the last change of this room that is not later than the day. In which order do the changes of one room lie when you append each one as it comes?',
    'They are sorted by day without any effort of yours. How do you find the last one that is not too late in a sorted list, without looking at each?',
  ],
  asks: {
    views: { time: { type: 'line', label: 'days with a change of room 3' }, prices: { type: 'map', label: 'price of room 3 from that day on' } },
    *steps() {
      const pairs = [['day 2', 60], ['day 5', 75], ['day 9', 70], ['day 12', 80], ['day 15', 95]], days = [2, 5, 9, 12, 15]
      const draw = (say, day, holds, tone = 'good', vars = {}) => ({ say, vars, time: { from: 0, to: 20, points: days, ...(day === undefined ? {} : { at: { day } }), tone: holds === undefined ? {} : { [tone]: [days[holds]] } }, prices: { pairs, tone: holds === undefined ? {} : { [tone]: [pairs[holds][0]] } } })
      yield draw('Room 3 has five changes. Each price holds from its day until the next change.')
      yield draw('What did it cost on day 10? There was no change on that day.', 10)
      yield draw('The price of day 9 still held, so the answer is 70.', 10, 2, 'good', { answer: 70 })
      yield draw('The price of day 12 is newer, but it came too late for day 10.', 10, 3, 'bad')
      yield draw('On the day of a change the new price holds already: 75 on day 5.', 5, 1, 'good', { answer: 75 })
      yield draw('Before day 2 the room had no price at all. Then the answer is -1.', 1, undefined, 'good', { answer: -1 })
      yield draw('Day 20 lies behind the last change, so the 95 holds.', 20, 4, 'good', { answer: 95 })
    },
  },
  hidden: [
    { name: 'A room nobody knows', in: { calls: [['change', 1, 1, 10], ['ask', 2, 1]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'On the very day of the first change', in: { calls: [['change', 1, 5, 10], ['ask', 1, 5], ['ask', 1, 4], ['ask', 1, 6]] }, breaks: 'Code that knows a price only on the day of a change.', catches: ['Knows a price only on the day of a change', 'Lets a new price hold only from the next day on', 'Gives the first price for the days before it'] },
    { name: 'Asked before and after the next change', in: { calls: [['change', 2, 3, 30], ['ask', 2, 9], ['change', 2, 8, 40], ['ask', 2, 9], ['ask', 2, 7]] }, breaks: 'Code that always gives the newest price of the room.', catches: ['Always gives the newest price of the room', 'Knows a price only on the day of a change'] },
    { name: 'Two rooms on the same day', in: { calls: [['change', 1, 4, 11], ['change', 2, 4, 22], ['ask', 1, 4], ['ask', 2, 4], ['ask', 1, 3]] }, breaks: 'Code that gives the first price for the days before it.', catches: ['Lets a new price hold only from the next day on', 'Gives the first price for the days before it'] },
    { name: 'A room changes more often than the other', in: { calls: [['change', 1, 2, 11], ['change', 2, 1, 20], ['change', 2, 3, 21], ['change', 2, 5, 22], ['ask', 1, 5], ['ask', 2, 4], ['ask', 2, 2]] }, breaks: 'Code that knows a price only on the day of a change, or that always gives the newest price of the room.', catches: ['Always gives the newest price of the room', 'Knows a price only on the day of a change'] },
    { name: 'The price goes back to an old one', in: { calls: [['change', 7, 1, 50], ['change', 7, 2, 60], ['change', 7, 3, 50], ['ask', 7, 2], ['ask', 7, 3], ['ask', 7, 1]] }, breaks: 'Code that lets a new price hold only from the next day on.', catches: ['Always gives the newest price of the room', 'Lets a new price hold only from the next day on'] },
    { name: 'All days from the first to the last', in: { calls: [['change', 1, 2, 5], ['change', 1, 4, 6], ['change', 1, 5, 7], ['ask', 1, 1], ['ask', 1, 2], ['ask', 1, 3], ['ask', 1, 4], ['ask', 1, 5]] }, breaks: 'Code that gives the first price for the days before it, or that lets a new price hold only from the next day on.', catches: ['Always gives the newest price of the room', 'Knows a price only on the day of a change', 'Lets a new price hold only from the next day on', 'Gives the first price for the days before it'] },
    { name: 'Largest numbers', in: { calls: [['change', 1000000, 1000000, 1000000], ['ask', 1000000, 999999], ['ask', 1000000, 1000000]] }, breaks: 'Code that gives the first price for the days before it, or that lets a new price hold only from the next day on.', catches: ['Lets a new price hold only from the next day on', 'Gives the first price for the days before it'] },
    { name: 'No price was ever set', in: { calls: [['ask', 1, 1]] }, breaks: 'Code that looks into the list of a room that nobody has named before.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that knows a price only on the day of a change, or that always gives the newest price of the room.', catches: ['Always gives the newest price of the room', 'Knows a price only on the day of a change', 'Lets a new price hold only from the next day on', 'Gives the first price for the days before it'], near: ['walk-back-from-the-newest: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk back from the newest change” runs out of time here in Python.', catches: ['walk-back-from-the-newest: python', 'Always gives the newest price of the room'], near: ['walk-back-from-the-newest: js, java'] },
  ],
  random(r, n = r.int(3, 12)) {
    const rooms = n > 12 ? r.int(1, 20) : r.int(1, 2), last = new Map()
    let latest = 1
    return { calls: r.list(n, () => {
      const room = r.int(1, rooms)
      if (r.chance(0.5)) return ['ask', room, r.int(1, latest + 2)]
      const day = (last.get(room) ?? 0) + r.int(1, n > 12 ? 5 : 3)
      last.set(room, day)
      latest = Math.max(latest, day)
      return ['change', room, day, r.int(1, n > 12 ? 1000 : 20) * 5]
    }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['change', 1, i + 1, (i % 90) + 10] : ['ask', 1, 1 + (i % 9)])) }),

  approaches: [
    {
      id: 'walk-back-from-the-newest',
      name: 'Walk back from the newest change',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. A change is appended in one step. A question about an early day passes over all later changes of the room.',
      idea: 'Give each room a list of its changes, day and price side by side. A new change goes to the end. For a question begin at the end and walk back, as long as the change lies after the day that is asked for. The first one that does not is the answer.',
      right: 'The list is in the order of time. So the first change that is not too late, seen from the end, is the latest of all that count, and this is the one whose price holds on that day. If all are too late, or there are none, the room had no price yet.',
      use: 'If questions are nearly always about today or yesterday. Then the walk is over after a step or two, and nothing is quicker.',
      views: { days: { type: 'row', label: 'days with a change, this room' }, prices: { type: 'row', label: 'price from that day on', index: false } },
      *steps({ calls }) {
        const book = new Map(), out = []
        const draw = (at, say, room, tone = {}, vars = {}) => { const list = book.get(room) ?? []; return { at, say, vars: { ...(room === undefined ? {} : { room }), ...vars }, days: { cells: list.map(([d]) => d), tone }, prices: { cells: list.map(([, p]) => p), tone } } }
        yield draw('begin', 'Each room gets a list of its changes. For a question we need the last change that is not later than the day.')
        for (const [verb, room, day, price] of calls) {
          const list = book.get(room) ?? []
          if (verb === 'change') {
            book.set(room, [...list, [day, price]])
            out.push(null)
            yield draw('change', list.length ? `change ${room} on day ${day}: it is later than all others of this room, so it goes to the end of the list.` : `change ${room} on day ${day}: this is the first change of the room. Its list begins with it.`, room, { good: [list.length] })
            continue
          }
          let i = list.length - 1
          for (; i >= 0 && list[i][0] > day; i--) yield draw('back', i === list.length - 1 ? `ask ${room} on day ${day}: begin at the end. The change of day ${list[i][0]} came later, so it does not count. Go one back.` : `Day ${list[i][0]} is later than day ${day} as well. Go one back.`, room, { gone: range(i + 1, list.length), bad: [i] }, { day })
          out.push(i < 0 ? -1 : list[i][1])
          yield i < 0
            ? draw('none', list.length ? `Nothing is left in front of it, so room ${room} had no price yet on day ${day}. The answer is -1.` : `ask ${room} on day ${day}: the room has no change at all. The answer is -1.`, room, { gone: range(0, list.length) }, { day, answer: -1 })
            : draw('found', `${i === list.length - 1 ? `ask ${room} on day ${day}: the` : 'The'} change of day ${list[i][0]} ${list[i][0] === day ? 'was on this very day, so its price holds already' : `is not later than day ${day}, and nothing newer counts`}. The answer is ${list[i][1]}.`, room, { gone: range(i + 1, list.length), good: [i] }, { day, answer: list[i][1] })
        }
        yield draw([], `All ${calls.length} calls are answered.`, calls.at(-1)[1])
        return out
      },
      code: {
        python: `
class PriceBook:
    def __init__(self):
        self.changes = {}                        #@ begin

    def change(self, room, day, price):
        self.changes.setdefault(room, []).append((day, price))   #@ change

    def ask(self, room, day):
        for since, price in reversed(self.changes.get(room, [])):   #@ back
            if since <= day:                     #@ found
                return price                     #@ found
        return -1                                #@ none
`,
        js: `
class PriceBook {
  constructor() {
    this.changes = new Map();                    //@ begin
  }
  change(room, day, price) {
    if (!this.changes.has(room)) this.changes.set(room, []);   //@ change
    this.changes.get(room).push({ day, price });   //@ change
  }
  ask(room, day) {
    const list = this.changes.get(room) ?? [];
    for (let i = list.length - 1; i >= 0; i--) {   //@ back
      if (list[i].day <= day) return list[i].price;   //@ found
    }
    return -1;                                   //@ none
  }
}
`,
        java: `
import java.util.*;

class PriceBook {
  private final Map<Integer, List<int[]>> changes = new HashMap<>();   //@ begin

  void change(int room, int day, int price) {
    changes.computeIfAbsent(room, r -> new ArrayList<>()).add(new int[]{day, price});   //@ change
  }

  int ask(int room, int day) {
    List<int[]> list = changes.getOrDefault(room, List.of());
    for (int i = list.size() - 1; i >= 0; i--) {   //@ back
      if (list.get(i)[0] <= day) return list.get(i)[1];   //@ found
    }
    return -1;                                   //@ none
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class PriceBook {
  unordered_map<int, vector<pair<int, int>>> changes;   //@ begin

 public:
  void change(int room, int day, int price) {
    changes[room].push_back({day, price});       //@ change
  }

  int ask(int room, int day) {
    const auto& list = changes[room];
    for (int i = (int)list.size() - 1; i >= 0; i--) {   //@ back
      if (list[i].first <= day) return list[i].second;   //@ found
    }
    return -1;                                   //@ none
  }
};
`,
      },
    },
    {
      id: 'halve-the-list-of-the-room',
      name: 'Halve the list of the room',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. A change is appended in one step, a question halves the list of its room until one place is left. With 25,000 changes that takes 15 looks.',
      idea: [
        'The lists stay the same: one for each room, sorted by day, because later changes are appended later.',
        'For a question look for the border in the list. In front of it stand the changes up to the day, behind it those that came later. Look at the middle of what is still open. If this change is not too late, the border lies behind it, otherwise at it or in front of it.',
        'When nothing is open any more, the change just before the border is the answer. If the border is at the very beginning, there is none.',
      ],
      right: 'Since the days rise, one change that is too late means that all behind it are too late as well, and one that is early enough means the same for all in front of it. So each look decides about a whole half. At any time all changes before `low` are early enough and all from `high` on are too late. When both meet, the border is found.',
      use: 'Whenever old days are asked for as often as new ones. If something is appended in the order of time, the sorted list comes for free, as in logs, version histories and measurements.',
      views: { days: { type: 'row', label: 'days with a change, this room' }, prices: { type: 'row', label: 'price from that day on', index: false } },
      *steps({ calls }) {
        const book = new Map(), out = []
        const draw = (at, say, room, tone = {}, vars = {}, pointers = {}) => { const list = book.get(room) ?? []; return { at, say, vars: { ...(room === undefined ? {} : { room }), ...vars }, days: { cells: list.map(([d]) => d), at: pointers, tone }, prices: { cells: list.map(([, p]) => p), tone } } }
        yield draw('begin', 'The changes of a room come in the order of time, so its list is sorted. That lets a question skip half of it with one look.')
        for (const [verb, room, day, price] of calls) {
          const list = book.get(room) ?? []
          if (verb === 'change') {
            book.set(room, [...list, [day, price]])
            out.push(null)
            yield draw('change', `change ${room} on day ${day}: append it. ${list.length ? `It is later than day ${list.at(-1)[0]}, so the list stays sorted.` : 'It opens the list of this room.'}`, room, { good: [list.length] })
            continue
          }
          let low = 0, high = list.length
          const aside = () => [...range(0, low), ...range(high, list.length)]
          if (list.length) yield draw('open', `ask ${room} on day ${day}: ${list.length === 1 ? 'there is one change. It counts or it came too late.' : `the border can be anywhere among the ${list.length} changes.`}`, room, {}, { day, low, high })
          while (low < high) {
            const mid = (low + high) >> 1, fits = list[mid][0] <= day
            yield draw(fits ? ['look', 'right'] : ['look', 'left'], `The middle is place ${mid}, day ${list[mid][0]}. ${fits ? `${list[mid][0] === day ? 'That is the very day' : `That is not after day ${day}`}, so the border lies behind it.` : `That is after day ${day}, so it and all behind it are too late.`}`, room, { gone: aside(), [fits ? 'good' : 'bad']: [mid] }, { day, low, high }, { mid })
            if (fits) low = mid + 1
            else high = mid
          }
          out.push(low ? list[low - 1][1] : -1)
          yield draw('answer', low ? `Nothing is open any more. Just before the border stands day ${list[low - 1][0]}, so the price was ${list[low - 1][1]}.` : list.length ? `The border is at the very beginning: no change came early enough. The answer is -1.` : `ask ${room} on day ${day}: the room has no list. The answer is -1.`, room, low ? { good: [low - 1], gone: range(low, list.length) } : { gone: range(0, list.length) }, { day, low, high, answer: out.at(-1) })
        }
        yield draw([], `All ${calls.length} calls are answered.`, calls.at(-1)[1])
        return out
      },
      code: {
        python: `
class PriceBook:
    def __init__(self):
        self.changes = {}                        #@ begin

    def change(self, room, day, price):
        self.changes.setdefault(room, []).append((day, price))   #@ change

    def ask(self, room, day):
        found = self.changes.get(room, [])       #@ open
        low, high = 0, len(found)                #@ open
        while low < high:
            mid = (low + high) // 2              #@ look
            if found[mid][0] <= day:
                low = mid + 1                    #@ right
            else:
                high = mid                       #@ left
        return found[low - 1][1] if low > 0 else -1   #@ answer
`,
        js: `
class PriceBook {
  constructor() {
    this.changes = new Map();                    //@ begin
  }
  change(room, day, price) {
    if (!this.changes.has(room)) this.changes.set(room, []);   //@ change
    this.changes.get(room).push({ day, price });   //@ change
  }
  ask(room, day) {
    const list = this.changes.get(room) ?? [];   //@ open
    let low = 0, high = list.length;             //@ open
    while (low < high) {
      const mid = (low + high) >> 1;             //@ look
      if (list[mid].day <= day) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? list[low - 1].price : -1;   //@ answer
  }
}
`,
        java: `
import java.util.*;

class PriceBook {
  private final Map<Integer, List<int[]>> changes = new HashMap<>();   //@ begin

  void change(int room, int day, int price) {
    changes.computeIfAbsent(room, r -> new ArrayList<>()).add(new int[]{day, price});   //@ change
  }

  int ask(int room, int day) {
    List<int[]> list = changes.getOrDefault(room, List.of());   //@ open
    int low = 0, high = list.size();             //@ open
    while (low < high) {
      int mid = (low + high) / 2;                //@ look
      if (list.get(mid)[0] <= day) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? list.get(low - 1)[1] : -1;   //@ answer
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

class PriceBook {
  unordered_map<int, vector<pair<int, int>>> changes;   //@ begin

 public:
  void change(int room, int day, int price) {
    changes[room].push_back({day, price});       //@ change
  }

  int ask(int room, int day) {
    const auto& list = changes[room];            //@ open
    int low = 0, high = list.size();             //@ open
    while (low < high) {
      int mid = (low + high) / 2;                //@ look
      if (list[mid].first <= day) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? list[low - 1].second : -1;   //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always gives the newest price of the room',
      js: `
class PriceBook {
  constructor() { this.now = new Map(); }
  change(room, day, price) { this.now.set(room, { day, price }); }
  ask(room, day) {
    const x = this.now.get(room);
    return x && x.day <= day ? x.price : -1;
  }
}
`,
    },
    {
      name: 'Knows a price only on the day of a change',
      js: `
class PriceBook {
  constructor() { this.book = new Map(); }
  change(room, day, price) { this.book.set(room + "/" + day, price); }
  ask(room, day) { return this.book.get(room + "/" + day) ?? -1; }
}
`,
    },
    {
      name: 'Lets a new price hold only from the next day on',
      js: `
class PriceBook {
  constructor() { this.book = new Map(); }
  change(room, day, price) { this.book.set(room, [...(this.book.get(room) ?? []), { day, price }]); }
  ask(room, day) { return (this.book.get(room) ?? []).filter((x) => x.day < day).at(-1)?.price ?? -1; }
}
`,
    },
    {
      name: 'Gives the first price for the days before it',
      js: `
class PriceBook {
  constructor() { this.book = new Map(); }
  change(room, day, price) { this.book.set(room, [...(this.book.get(room) ?? []), { day, price }]); }
  ask(room, day) {
    const list = this.book.get(room) ?? [];
    return (list.filter((x) => x.day <= day).at(-1) ?? list[0])?.price ?? -1;
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Overwriting the old price', text: 'One price for each room is not enough. As soon as somebody asks about an earlier day, the old price is needed again. So every change has to be kept.', wrong: 'Always gives the newest price of the room', shows: { calls: [['change', 1, 2, 40], ['change', 1, 6, 45], ['ask', 1, 3]] } },
    { title: 'Looking for exactly this day', text: 'A map from room and day to the price only knows the days on which something changed. Between two changes the earlier one still holds.', wrong: 'Knows a price only on the day of a change', shows: { calls: [['change', 1, 2, 40], ['ask', 1, 3]] } },
    { title: 'Comparing with < instead of <=', text: 'On the day of the change the new price holds already. In the search this is a single sign, and only a question about the very day shows the difference.', wrong: 'Lets a new price hold only from the next day on', shows: { calls: [['change', 1, 2, 40], ['ask', 1, 2]] } },
    { title: 'Forgetting that there may be no price yet', text: 'If the border lies at the very beginning, there is no change before it. In some languages place -1 is the last entry of the list or stops the program. Ask for this case before you read the price.', wrong: 'Gives the first price for the days before it', shows: { calls: [['change', 1, 5, 40], ['ask', 1, 4]] } },
  ],
  questions: [
    { q: 'What if the changes do not come in the order of time?', a: 'Then each one has to be put into its place in the list, which moves up everything behind it. If that happens often, a sorted tree is better: `TreeMap` in Java and `map` in C++ insert in log n steps and also find the last key that is not larger than a given one.' },
    { q: 'What if a price is changed twice on one day?', a: 'Then the later call should win. Compare with the last entry of the list, and if the day is the same, replace its price instead of appending.' },
    { q: 'Is there a ready-made search for this?', a: 'Yes, `bisect_right` in Python and `upper_bound` in C++. The entries are pairs, so search for the day together with a price above all others. The answer is the entry just before the place they return.' },
    { q: 'Why one list for each room and not one for all?', a: 'In one common list, changes of other rooms would stand between those of the room you ask for. The nearest earlier entry could then belong to somebody else, and you would have to walk on.' },
    { q: 'How can old changes be thrown away?', a: 'If nobody asks for days before a certain one, everything before it may go, except the last change up to that day. That one still tells the price at the beginning of the time you keep.' },
  ],
}
