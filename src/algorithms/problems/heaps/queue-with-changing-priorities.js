const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
// More urgent first, then by the alphabet
const before = (a, b) => a[0] > b[0] || (a[0] === b[0] && a[1] < b[1])
const more = (a, b) => (before(a, b) ? a : b)
const cell = ([urgency, name]) => `${name}${urgency}`
function put(heap, x) {
  let i = heap.push(x) - 1
  while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
}
function sink(heap, i) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && before(heap[kid], heap[first])) first = kid
    if (first === i) return i
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
function takeTop(heap) {
  const top = heap[0], last = heap.pop()
  if (heap.length) { heap[0] = last; sink(heap, 0) }
  return top
}

export default {
  rank: 566,
  title: 'Priority queue with changing priorities',
  known: ['indexed heap', 'lazy deletion'],
  also: ['decrease key', 'updatable priority queue'],
  level: 'medium',
  tags: ['heap', 'hash map', 'design'],
  topics: ['heaps', 'dijkstra-bellman'],
  about: 'Build a store that always gives you the most urgent thing first, and in which you can change how urgent something is.',

  task: [
    'In the waiting room of an animal clinic it is not the first who is next, but the most urgent. Build the class `WaitingRoom`. `set(name, urgency)` says how urgent the animal `name` is from now on. If it is not in the room yet, it comes in with this call.',
    '`take()` calls the animal with the **largest** urgency: it leaves the room, and its name is returned. If several are equally urgent, the name that comes first in the alphabet is called. If nobody is there, the answer is an empty text. An animal that has left may come again later.',
  ],
  call: {
    kind: 'class',
    name: 'WaitingRoom',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 1000000000, least: 1, upTo: 20000, most: 12 } },
    does: { set: { takes: { name: 'string', urgency: 'int' } }, take: { gives: 'string' } },
    valid: ({ calls }) => (calls.some(([verb, name]) => verb === 'set' && !/^[a-z]{1,8}$/.test(name)) ? 'A name needs 1 to 8 small letters from a to z.' : undefined),
  },
  examples: [
    {
      in: { calls: [['set', 'a', 4], ['set', 'b', 7], ['set', 'c', 2], ['set', 'd', 5], ['take'], ['set', 'd', 1], ['set', 'c', 9], ['take'], ['take'], ['take'], ['take']] },
      out: [null, null, null, null, 'b', null, null, 'c', 'a', 'd', ''],
      why: 'First b is called with 7. Then d would be next, but it gets better and falls from 5 to 1. And c gets worse, from 2 to 9, so it is called before a. At the end nobody is left.',
    },
    { in: { calls: [['set', 'rex', 3], ['set', 'mia', 3], ['set', 'rex', 3], ['take'], ['take'], ['take']] }, out: [null, null, null, 'mia', 'rex', ''], why: 'Both are equally urgent, so the alphabet decides. The second call for rex changes nothing, he is still only once in the room.' },
    { in: { calls: [['set', 'tom', 5], ['take'], ['set', 'tom', 2], ['set', 'kit', 1], ['take']] }, out: [null, 'tom', null, null, 'tom'], why: 'tom leaves and comes back with another problem. Now his urgency is 2, the 5 no longer counts.' },
  ],
  limits: [
    { is: '1 to 20,000 calls', so: 'If 10,000 animals wait and each take looks at all of them, that is about 50 million looks.' },
    { is: 'Urgency from 1 to 1,000,000,000', so: 'Too many values for one list per urgency.' },
    { is: 'Names of 1 to 8 small letters', so: 'Comparing or finding a name is a small fixed amount of work.', met: ({ calls }) => calls.some(([, name]) => name?.length === 8) && calls.some(([, name]) => name?.length === 1) },
  ],
  hints: [
    'A heap gives the most urgent quickly. But where in the heap is the animal whose urgency changes? You do not want to search for it.',
    'One way: do not search. Put a second entry with the new urgency into the heap and leave the old one. How do you notice later that an entry is out of date?',
    'Another way: write down for each name at which place of the heap it stands. Which calls change such a place, and in which directions can an animal move when its urgency changes?',
  ],
  asks: {
    views: { room: { type: 'map', label: 'in the room, with their urgency' } },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, room: { pairs, tone } })
      yield draw('Four calls of set, four animals come in. a has the urgency 4, b has 7, c has 2 and d has 5.', [['a', 4], ['b', 7], ['c', 2], ['d', 5]], { now: ['a', 'b', 'c', 'd'] })
      yield draw('take calls b, as 7 is the largest number. It leaves the room.', [['a', 4], ['b', 7], ['c', 2], ['d', 5]], { good: ['b'] }, { answer: 'b' })
      yield draw('Now d feels better: set changes it from 5 to 1. And c gets worse, it rises from 2 to 9.', [['a', 4], ['c', 9], ['d', 1]], { now: ['c', 'd'] })
      yield draw('Calling d now because it once had 5 would be wrong. Each animal is in the room once, and only its last number counts.', [['a', 4], ['c', 9], ['d', 1]], { bad: ['d'] })
      yield draw('So the next three takes give c, a and d. After that nobody is there, and take gives an empty text.', [['a', 4], ['c', 9], ['d', 1]], { good: ['c', 'a', 'd'] })
      yield draw('Wanted is a store in which both calls stay quick, even with thousands of animals in the room.', [])
    },
  },
  cases: [
    { name: 'Nobody is there', in: { calls: [['take'], ['set', 'a', 1], ['take'], ['take']] } },
    { name: 'The first one falls behind', in: { calls: [['set', 'a', 9], ['set', 'b', 6], ['set', 'c', 7], ['set', 'a', 3], ['take'], ['take'], ['take']] } },
    { name: 'The last one rises to the top', in: { calls: [['set', 'a', 9], ['set', 'b', 8], ['set', 'c', 7], ['set', 'd', 1], ['set', 'd', 10], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'Up and down again', in: { calls: [['set', 'k', 5], ['set', 'm', 6], ['set', 'k', 8], ['set', 'k', 5], ['take'], ['take'], ['take']] } },
    { name: 'Comes back with the same urgency', in: { calls: [['set', 'a', 4], ['set', 'a', 4], ['take'], ['set', 'a', 4], ['set', 'b', 3], ['take'], ['take'], ['take']] } },
    { name: 'All equally urgent', in: { calls: [['set', 'd', 2], ['set', 'b', 2], ['set', 'e', 2], ['set', 'a', 2], ['set', 'c', 2], ['take'], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'Long names, large numbers', in: { calls: [['set', 'pancakes', 1000000000], ['set', 'pan', 1000000000], ['take'], ['set', 'pancakes', 1], ['set', 'p', 1], ['take'], ['take']] } },
    { name: 'Two leave from the middle of the order', in: { calls: [['set', 'a', 20], ['set', 'b', 11], ['set', 'c', 18], ['set', 'd', 5], ['set', 'e', 9], ['set', 'f', 16], ['set', 'g', 14], ['set', 'e', 25], ['set', 'c', 3], ['take'], ['take'], ['take'], ['take'], ['take'], ['take'], ['take']] } },
    { name: 'All in, then all out', in: { calls: [['set', 'a', 3], ['set', 'b', 8], ['set', 'c', 1], ['set', 'd', 12], ['set', 'e', 6], ['set', 'f', 10], ['set', 'g', 4], ['take'], ['take'], ['take'], ['take'], ['take'], ['take'], ['take']] } },
  ],
  large: [1000, 20000],
  random(r, n) {
    const names = n ? Array.from({ length: Math.ceil(n / 5) }, (_, i) => String.fromCharCode(97 + (i % 26), 97 + (Math.floor(i / 26) % 26), 97 + Math.floor(i / 676))) : ['a', 'b', 'c', 'd', 'e'].slice(0, r.int(2, 5))
    return { calls: r.list(n ?? r.int(3, 12), () => (r.chance(n ? 0.2 : 0.35) ? ['take'] : ['set', r.pick(names), r.int(1, n ? 1000000 : 9)])) }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => (i < n / 2 ? ['set', String.fromCharCode(97 + (i % 26), 97 + (Math.floor(i / 26) % 26), 97 + Math.floor(i / 676)), 1 + i] : ['take'])) }),

  approaches: [
    {
      id: 'look-through-the-room',
      name: 'A map, and a look at everybody for each take',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls together. A set is one step in the map, but each take goes through all animals in the room.',
      idea: 'Keep a **map** from the name to the urgency. `set` writes the number into it, no matter whether the name is new or not. For `take` go through all pairs and remember the one with the largest urgency, among equals the name that is first in the alphabet. Then remove it.',
      right: 'A map holds each name once, and always with the number written last. So there are no old values that could disturb, and a walk over all pairs cannot miss the most urgent one.',
      use: 'When urgencies change all the time and take is called rarely, or when there are never more than a few dozen.',
      views: { room: { type: 'map', label: 'in the room, with their urgency' } },
      *steps({ calls }) {
        const room = new Map(), out = []
        for (const [verb, name, urgency] of calls) {
          if (verb === 'set') {
            const old = room.get(name)
            room.set(name, urgency)
            out.push(null)
            yield { at: 'set', say: old === undefined ? `set ${name} ${urgency}: ${name} is new. Write the ${urgency} into the map.` : old === urgency ? `set ${name} ${urgency}: that is what the map says already.` : `set ${name} ${urgency}: ${name} is in the room. Its ${old} is overwritten with ${urgency}.`, vars: { name, urgency }, room: { pairs: room, tone: { now: [name] } } }
            continue
          }
          if (!room.size) { out.push(''); yield { at: 'take', say: 'take: nobody is in the room, so the answer is an empty text.', vars: { answer: '' }, room: { pairs: room } }; continue }
          const best = [...room].map(([who, u]) => [u, who]).reduce(more), same = [...room].filter(([who, u]) => u === best[0] && who !== best[1])
          yield { at: 'search', say: `take: look at ${room.size === 1 ? 'the only one' : `all ${room.size}`}. The largest urgency is ${best[0]}, ${same.length ? `more than one has it. By the alphabet ${best[1]} is first` : `it belongs to ${best[1]}`}.`, vars: { best: best[1] }, room: { pairs: room, tone: { pair: [...room.keys()].filter((who) => who !== best[1]), good: [best[1]] } } }
          room.delete(best[1])
          out.push(best[1])
          yield { at: 'take', say: `${best[1]} is called and leaves the map.`, vars: { answer: best[1] }, room: { pairs: room } }
        }
        yield { at: 'begin', say: `All ${calls.length} calls are answered. ${room.size ? `Still in the room: ${words([...room.keys()])}.` : 'The room is empty.'}`, vars: {}, room: { pairs: room } }
        return out
      },
      code: {
        python: `
class WaitingRoom:
    def __init__(self):
        self.room = {}                                    #@ begin

    def set(self, name, urgency):
        self.room[name] = urgency                         #@ set

    def take(self):
        best = ''
        for name, urgency in self.room.items():           #@ search
            if best == '' or urgency > self.room[best] or (       #@ search
                    urgency == self.room[best] and name < best):
                best = name                               #@ search
        self.room.pop(best, None)                         #@ take
        return best                                       #@ take
`,
        js: `
class WaitingRoom {
  constructor() {
    this.room = new Map();                                //@ begin
  }
  set(name, urgency) {
    this.room.set(name, urgency);                         //@ set
  }
  take() {
    let best = '', most = 0;
    for (const [name, urgency] of this.room) {            //@ search
      if (urgency > most || (urgency === most && name < best)) {       //@ search
        best = name;                                      //@ search
        most = urgency;
      }
    }
    this.room.delete(best);                               //@ take
    return best;                                          //@ take
  }
}
`,
        java: `
import java.util.*;

class WaitingRoom {
  private final Map<String, Integer> room = new HashMap<>();           //@ begin

  void set(String name, int urgency) {
    room.put(name, urgency);                              //@ set
  }

  String take() {
    String best = "";
    int most = 0;
    for (String name : room.keySet()) {                   //@ search
      int urgency = room.get(name);                       //@ search
      if (urgency > most || (urgency == most && name.compareTo(best) < 0)) {   //@ search
        best = name;
        most = urgency;
      }
    }
    room.remove(best);                                    //@ take
    return best;                                          //@ take
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
using namespace std;

class WaitingRoom {
  unordered_map<string, int> room;                        //@ begin

 public:
  void set(const string& name, int urgency) {
    room[name] = urgency;                                 //@ set
  }

  string take() {
    string best = "";
    int most = 0;
    for (const auto& [name, urgency] : room) {            //@ search
      if (urgency > most || (urgency == most && name < best)) {        //@ search
        best = name;                                      //@ search
        most = urgency;
      }
    }
    room.erase(best);                                     //@ take
    return best;                                          //@ take
  }
};
`,
      },
    },
    {
      id: 'skip-what-is-out-of-date',
      name: 'Heap with new entries, skip the old ones',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls together. Every set puts one entry into the heap, and each entry is taken out at most once, each time for about log n steps. The heap can be larger than the room.',
      idea: [
        'Finding an entry in the middle of a heap is slow, so do not even try. When the urgency changes, put a **second entry** with the new number into the heap and leave the old one where it is. A map keeps the number that counts for each name.',
        'For `take` look at the top. If its number is the one in the map, the entry is up to date and the animal is called. If not, the entry is out of date: throw it away and look at the next top. An animal that has left is not in the map any more, so its old entries are recognised as well.',
      ],
      right: [
        'For each animal in the room there is an entry with its current number in the heap, because every set puts one in, and only entries that do not count are thrown away. So the first top that agrees with the map is the most urgent of all.',
        'If the same number was set twice, there are two equal entries. The first one calls the animal and removes it from the map. The second one is then out of date, like any other old entry.',
      ],
      use: 'With the ready-made heap of any language. Shortest ways in a graph are mostly searched like that: a better distance is a new entry, the old one is skipped.',
      views: { room: { type: 'map', label: 'the urgency that counts' }, heap: { type: 'heap', label: 'entries, pale ones are out of date' } },
      *steps({ calls }) {
        const room = new Map(), heap = [], out = []
        const old = () => range(0, heap.length).filter((k) => room.get(heap[k][1]) !== heap[k][0])
        const draw = (at, say, vars, tone = {}, mark = {}) => ({ at, say, vars, room: { pairs: room, tone }, heap: { cells: heap.map(cell), tone: { gone: old().filter((k) => !Object.values(mark).flat().includes(k)), ...mark } } })
        for (const [verb, name, urgency] of calls) {
          if (verb === 'set') {
            const was = room.get(name)
            room.set(name, urgency)
            const x = [urgency, name]
            put(heap, x)
            out.push(null)
            yield draw('set', `set ${name} ${urgency}: ${was === undefined ? `write it into the map and put the entry ${cell(x)} into the heap.` : was === urgency ? `the number stays, but ${cell(x)} goes into the heap once more. That does no harm.` : `the map says ${urgency} now, and ${cell(x)} goes into the heap. The old ${name}${was} stays inside, but is out of date.`}`, { name, urgency }, { now: [name] }, { now: [heap.indexOf(x)] })
            continue
          }
          while (heap.length && room.get(heap[0][1]) !== heap[0][0]) {
            const [u, who] = heap[0]
            yield draw('skip', `take: the top is ${cell(heap[0])}. ${room.has(who) ? `But the map says ${room.get(who)} for ${who}, not ${u}.` : `But ${who} is not in the room any more.`} Out of date, throw it away.`, { top: cell(heap[0]) }, room.has(who) ? { bad: [who] } : {}, { bad: [0] })
            takeTop(heap)
          }
          if (!heap.length) { out.push(''); yield draw('none', 'take: the heap is empty, so nobody is in the room. The answer is an empty text.', { answer: '' }); continue }
          const [u, who] = heap[0]
          yield draw('look', `take: the top is ${cell(heap[0])}, and the map says ${u} for ${who} too. This entry counts.`, { top: cell(heap[0]) }, { good: [who] }, { good: [0] })
          takeTop(heap)
          room.delete(who)
          out.push(who)
          yield draw('take', `${who} is called. It leaves the heap and the map.`, { answer: who })
        }
        yield draw('begin', `All ${calls.length} calls are answered. ${heap.length ? `${heap.length === 1 ? 'One entry is' : `${heap.length} entries are`} still in the heap${room.size ? '' : ', but nobody is in the room'}.` : 'Heap and map are empty.'}`, {})
        return out
      },
      code: {
        python: `
import heapq

class WaitingRoom:
    def __init__(self):
        self.room = {}                                    #@ begin
        self.heap = []                                    #@ begin

    def set(self, name, urgency):
        self.room[name] = urgency                         #@ set
        heapq.heappush(self.heap, (-urgency, name))       #@ set

    def take(self):
        while self.heap:                                  #@ none
            urgency, name = heapq.heappop(self.heap)      #@ skip look
            if self.room.get(name) == -urgency:           #@ skip look
                del self.room[name]                       #@ take
                return name                               #@ take
        return ''                                         #@ none
`,
        js: `
class WaitingRoom {
  constructor() {
    this.room = new Map();                                //@ begin
    this.heap = [];                                       //@ begin
  }
  set(name, urgency) {
    this.room.set(name, urgency);                         //@ set
    add(this.heap, [urgency, name]);                      //@ set
  }
  take() {
    while (this.heap.length > 0) {                        //@ none
      const [urgency, name] = takeTop(this.heap);         //@ skip look
      if (this.room.get(name) === urgency) {              //@ skip look
        this.room.delete(name);                           //@ take
        return name;                                      //@ take
      }
    }
    return '';                                            //@ none
  }
}

// more urgent first, then by the alphabet
const before = (a, b) => (a[0] === b[0] ? a[1] < b[1] : a[0] > b[0]);

function add(heap, entry) {
  let i = heap.push(entry) - 1;
  while (i > 0 && before(heap[i], heap[(i - 1) >> 1])) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function takeTop(heap) {
  const top = heap[0], last = heap.pop();
  if (heap.length === 0) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && before(heap[child + 1], heap[child])) child++;
    if (child >= heap.length || !before(heap[child], heap[i])) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class WaitingRoom {
  private static class Entry {
    final String name;
    final int urgency;

    Entry(String name, int urgency) {
      this.name = name;
      this.urgency = urgency;
    }
  }

  private final Map<String, Integer> room = new HashMap<>();           //@ begin
  private final PriorityQueue<Entry> heap = new PriorityQueue<>(       //@ begin
      (a, b) -> a.urgency == b.urgency ? a.name.compareTo(b.name)
          : Integer.compare(b.urgency, a.urgency));

  void set(String name, int urgency) {
    room.put(name, urgency);                              //@ set
    heap.add(new Entry(name, urgency));                   //@ set
  }

  String take() {
    while (!heap.isEmpty()) {                             //@ none
      Entry top = heap.poll();                            //@ skip look
      if (room.getOrDefault(top.name, 0) == top.urgency) {             //@ skip look
        room.remove(top.name);                            //@ take
        return top.name;                                  //@ take
      }
    }
    return "";                                            //@ none
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class WaitingRoom {
  using Entry = pair<int, string>;    // negative urgency, name: the smallest is next
  unordered_map<string, int> room;                        //@ begin
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;           //@ begin

 public:
  void set(const string& name, int urgency) {
    room[name] = urgency;                                 //@ set
    heap.push({-urgency, name});                          //@ set
  }

  string take() {
    while (!heap.empty()) {                               //@ none
      auto [urgency, name] = heap.top();                  //@ skip look
      heap.pop();
      auto now = room.find(name);                         //@ skip look
      if (now != room.end() && now->second == -urgency) { //@ skip look
        room.erase(now);                                  //@ take
        return name;                                      //@ take
      }
    }
    return "";                                            //@ none
  }
};
`,
      },
    },
    {
      id: 'heap-that-knows-the-places',
      name: 'Heap that knows the place of everybody',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls together. The place is found in one step, and the way up or down has about log n levels. The heap is never larger than the room.',
      idea: [
        'Keep a second map from the name to its **place in the heap**. When the urgency changes, you find the animal at once and change the number right there. Then only this one can stand wrong: if it became more urgent, it goes up, and if it became less urgent, it goes down.',
        'Each time two animals change places in the heap, the map of the places is changed too. For `take` the top leaves, the last one of the list takes its place and goes down.',
      ],
      right: 'Before the change nobody stood above someone more urgent. Afterwards at most the changed one does, or somebody stands wrong above it. Going up or down repairs that, and one of the two always does nothing. As all moves in the heap pass through one small function that also writes the place, map and heap always say the same.',
      use: 'When the same things change very often, so that old entries would fill the heap, or when something has to be removed from the middle.',
      views: { heap: { type: 'heap', label: 'the heap, each animal once' }, place: { type: 'map', label: 'place of each in the heap' } },
      *steps({ calls }) {
        const heap = [], out = []
        const draw = (at, say, vars, mark = {}, tone = {}) => ({ at, say, vars, heap: { cells: heap.map(cell), tone: mark }, place: { pairs: heap.map((x, k) => [x[1], k]).sort((a, b) => (a[0] < b[0] ? -1 : 1)), tone } })
        for (const [verb, name, urgency] of calls) {
          if (verb === 'set') {
            out.push(null)
            let i = heap.findIndex((x) => x[1] === name)
            const fresh = i < 0, was = fresh ? 0 : heap[i][0]
            if (fresh) i = heap.push([urgency, name]) - 1; else heap[i][0] = urgency
            yield draw('set', fresh ? `set ${name} ${urgency}: ${name} is new and goes to the end, place ${i}.` : `set ${name} ${urgency}: the map says that ${name} is at place ${i}. Change the ${was} there to ${urgency}.`, { name, i }, { now: [i] }, { now: [name] })
            const from = i, passed = []
            while (i && before(heap[i], heap[(i - 1) >> 1])) { const up = (i - 1) >> 1; passed.push(heap[up][1]); [heap[i], heap[up]] = [heap[up], heap[i]]; i = up }
            if (i !== from) { yield draw('up', `${name} has to be called before ${words(passed)}, who ${passed.length === 1 ? 'stands' : 'stand'} above it. So it goes up to place ${i}, and ${passed.length === 1 ? 'the other one moves' : 'the others move'} down.`, { name, i }, { now: [i] }, { now: [name], pair: passed }); continue }
            i = sink(heap, i)
            if (i !== from) yield draw('down', `Below ${name} there is somebody who has to be called earlier now. So ${name} goes down to place ${i}, and the more urgent ${i > 2 * from + 2 ? 'ones move' : 'one moves'} up.`, { name, i }, { now: [i] }, { now: [name] })
            continue
          }
          if (!heap.length) { out.push(''); yield draw('none', 'take: the heap is empty, so the answer is an empty text.', { answer: '' }); continue }
          const [u, who] = heap[0]
          yield draw('take', `take: the top is always up to date. It is ${who} with ${u}, so ${who} is called.`, { answer: who }, { good: [0] }, { good: [who] })
          out.push(who)
          const last = heap.pop()
          if (!heap.length) { yield draw('take', `${who} was the only one. Now the heap is empty.`, { answer: who }); continue }
          heap[0] = last
          const i = sink(heap, 0)
          yield draw('down', `The last one, ${last[1]}, fills the hole at the top${i ? ` and goes down to place ${i}, as others have to be called earlier` : ' and may stay there, nobody below has to be called earlier'}.`, { name: last[1], i }, { now: [i] }, { now: [last[1]] })
        }
        yield draw('begin', `All ${calls.length} calls are answered. ${heap.length ? `Still in the heap: ${words(heap.map((x) => x[1]))}.` : 'Heap and places are empty.'}`, {})
        return out
      },
      code: {
        python: `
class WaitingRoom:
    def __init__(self):
        self.heap = []        # names, the most urgent first           #@ begin
        self.urgency = {}                                 #@ begin
        self.place = {}                                   #@ begin

    def set(self, name, urgency):
        if name not in self.place:
            self.heap.append(name)                        #@ set
            self.put(name, len(self.heap) - 1)            #@ set
        self.urgency[name] = urgency                      #@ set
        self.up(self.place[name])
        self.down(self.place[name])

    def take(self):
        if not self.heap:                                 #@ none
            return ''                                     #@ none
        top, last = self.heap[0], self.heap.pop()         #@ take
        if last != top:
            self.put(last, 0)                             #@ take
            self.down(0)
        del self.place[top]                               #@ take
        return top                                        #@ take

    def up(self, i):
        name = self.heap[i]
        while i > 0 and self.before(name, self.heap[(i - 1) // 2]):    #@ up
            self.put(self.heap[(i - 1) // 2], i)          #@ up
            i = (i - 1) // 2
        self.put(name, i)                                 #@ up

    def down(self, i):
        name, heap = self.heap[i], self.heap
        while 2 * i + 1 < len(heap):
            child = 2 * i + 1
            if child + 1 < len(heap) and self.before(heap[child + 1], heap[child]):
                child += 1
            if not self.before(heap[child], name):        #@ down
                break
            self.put(heap[child], i)                      #@ down
            i = child
        self.put(name, i)                                 #@ down

    def put(self, name, i):
        self.heap[i] = name
        self.place[name] = i

    def before(self, a, b):
        return (-self.urgency[a], a) < (-self.urgency[b], b)
`,
        js: `
class WaitingRoom {
  constructor() {
    this.heap = [];           // names, the most urgent first          //@ begin
    this.urgency = new Map();                             //@ begin
    this.place = new Map();                               //@ begin
  }
  set(name, urgency) {
    if (!this.place.has(name)) this.put(name, this.heap.length);       //@ set
    this.urgency.set(name, urgency);                      //@ set
    this.up(this.place.get(name));
    this.down(this.place.get(name));
  }
  take() {
    if (this.heap.length === 0) return '';                //@ none
    const top = this.heap[0], last = this.heap.pop();     //@ take
    if (last !== top) {
      this.put(last, 0);                                  //@ take
      this.down(0);
    }
    this.place.delete(top);                               //@ take
    return top;                                           //@ take
  }
  up(i) {
    const name = this.heap[i];
    while (i > 0 && this.before(name, this.heap[(i - 1) >> 1])) {      //@ up
      this.put(this.heap[(i - 1) >> 1], i);               //@ up
      i = (i - 1) >> 1;
    }
    this.put(name, i);                                    //@ up
  }
  down(i) {
    const heap = this.heap, name = heap[i];
    while (2 * i + 1 < heap.length) {
      let child = 2 * i + 1;
      if (child + 1 < heap.length && this.before(heap[child + 1], heap[child])) child++;
      if (!this.before(heap[child], name)) break;         //@ down
      this.put(heap[child], i);                           //@ down
      i = child;
    }
    this.put(name, i);                                    //@ down
  }
  put(name, i) {
    this.heap[i] = name;
    this.place.set(name, i);
  }
  before(a, b) {
    const x = this.urgency.get(a), y = this.urgency.get(b);
    return x > y || (x === y && a < b);
  }
}
`,
        java: `
import java.util.*;

class WaitingRoom {
  private final List<String> heap = new ArrayList<>();                 //@ begin
  private final Map<String, Integer> urgency = new HashMap<>();        //@ begin
  private final Map<String, Integer> place = new HashMap<>();          //@ begin

  void set(String name, int level) {
    if (!place.containsKey(name)) {
      heap.add(name);                                     //@ set
      put(name, heap.size() - 1);                         //@ set
    }
    urgency.put(name, level);                             //@ set
    up(place.get(name));
    down(place.get(name));
  }

  String take() {
    if (heap.isEmpty()) return "";                        //@ none
    String top = heap.get(0), last = heap.remove(heap.size() - 1);     //@ take
    if (!last.equals(top)) {
      put(last, 0);                                       //@ take
      down(0);
    }
    place.remove(top);                                    //@ take
    return top;                                           //@ take
  }

  private void up(int i) {
    String name = heap.get(i);
    while (i > 0 && before(name, heap.get((i - 1) / 2))) {             //@ up
      put(heap.get((i - 1) / 2), i);                      //@ up
      i = (i - 1) / 2;
    }
    put(name, i);                                         //@ up
  }

  private void down(int i) {
    String name = heap.get(i);
    int size = heap.size();
    while (2 * i + 1 < size) {
      int child = 2 * i + 1;
      if (child + 1 < size && before(heap.get(child + 1), heap.get(child))) child++;
      if (!before(heap.get(child), name)) break;          //@ down
      put(heap.get(child), i);                            //@ down
      i = child;
    }
    put(name, i);                                         //@ down
  }

  private void put(String name, int i) {
    heap.set(i, name);
    place.put(name, i);
  }

  private boolean before(String a, String b) {
    int x = urgency.get(a), y = urgency.get(b);
    return x > y || (x == y && a.compareTo(b) < 0);
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

class WaitingRoom {
  vector<string> heap;        // names, the most urgent first          //@ begin
  unordered_map<string, int> urgency, place;              //@ begin

 public:
  void set(const string& name, int level) {
    if (!place.count(name)) {
      heap.push_back(name);                               //@ set
      put(name, heap.size() - 1);                         //@ set
    }
    urgency[name] = level;                                //@ set
    up(place[name]);
    down(place[name]);
  }

  string take() {
    if (heap.empty()) return "";                          //@ none
    string top = heap[0], last = heap.back();             //@ take
    heap.pop_back();                                      //@ take
    if (last != top) {
      put(last, 0);                                       //@ take
      down(0);
    }
    place.erase(top);                                     //@ take
    return top;                                           //@ take
  }

 private:
  void up(int i) {
    string name = heap[i];
    while (i > 0 && before(name, heap[(i - 1) / 2])) {    //@ up
      put(heap[(i - 1) / 2], i);                          //@ up
      i = (i - 1) / 2;
    }
    put(name, i);                                         //@ up
  }

  void down(int i) {
    string name = heap[i];
    int size = heap.size();
    while (2 * i + 1 < size) {
      int child = 2 * i + 1;
      if (child + 1 < size && before(heap[child + 1], heap[child])) child++;
      if (!before(heap[child], name)) break;              //@ down
      put(heap[child], i);                                //@ down
      i = child;
    }
    put(name, i);                                         //@ down
  }

  void put(const string& name, int i) {
    heap[i] = name;
    place[name] = i;
  }

  bool before(const string& a, const string& b) {
    int x = urgency[a], y = urgency[b];
    return x > y || (x == y && a < b);
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Calls an animal again for each of its old entries',
      js: `
class WaitingRoom {
  constructor() { this.entries = []; }
  set(name, urgency) { this.entries.push([urgency, name]); }
  take() {
    this.entries.sort((a, b) => b[0] - a[0] || (a[1] < b[1] ? -1 : 1));
    return this.entries.length ? this.entries.shift()[1] : '';
  }
}
`,
    },
    {
      name: 'Keeps the first urgency of each animal',
      js: `
class WaitingRoom {
  constructor() { this.room = new Map(); }
  set(name, urgency) { if (!this.room.has(name)) this.room.set(name, urgency); }
  take() {
    const best = [...this.room].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (!best) return '';
    this.room.delete(best[0]);
    return best[0];
  }
}
`,
    },
    {
      name: 'Lets a changed animal only rise, never fall',
      js: `
class WaitingRoom {
  constructor() { this.room = new Map(); }
  set(name, urgency) { this.room.set(name, Math.max(urgency, this.room.get(name) ?? 0)); }
  take() {
    const best = [...this.room].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (!best) return '';
    this.room.delete(best[0]);
    return best[0];
  }
}
`,
    },
    {
      name: 'Calls the one who came first when two are equally urgent',
      js: `
class WaitingRoom {
  constructor() { this.room = new Map(); }
  set(name, urgency) { this.room.set(name, urgency); }
  take() {
    const best = [...this.room].sort((a, b) => b[1] - a[1])[0];
    if (!best) return '';
    this.room.delete(best[0]);
    return best[0];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Not looking whether an entry still counts', text: 'With a second entry for each change, the same animal is in the heap several times. Without a look into the map it is called twice, and the second time it has long gone home.', wrong: 'Calls an animal again for each of its old entries', shows: { calls: [['set', 'a', 1], ['set', 'a', 2], ['take'], ['take']] } },
    { title: 'Thinking only of getting worse', text: 'An urgency can also fall. With the places known, the changed animal then has to go **down**. Whoever only lets it rise leaves it on top, before others who need help more.', wrong: 'Lets a changed animal only rise, never fall', shows: { calls: [['set', 'a', 5], ['set', 'b', 3], ['set', 'a', 1], ['take']] } },
    { title: 'Throwing away only one old entry', text: 'After one entry that is out of date there may be another one, and one more. So look again after each, in a loop, until an entry counts or the heap is empty.' },
    { title: 'Forgetting the place after a swap', text: 'If two animals change places in the heap, both of their places change in the map. If one is forgotten, a later set changes the number of somebody else. It is safest when only one function moves anything.' },
    { title: 'Leaving the order of equals open', text: 'If only the urgency is compared, the heap gives any of the equal ones. Compare the names as well when the numbers are the same.', wrong: 'Calls the one who came first when two are equally urgent', shows: { calls: [['set', 'b', 1], ['set', 'a', 1], ['take']] } },
  ],
  questions: [
    { q: 'Which of the two heap ways should I take?', a: 'Mostly the one with the old entries. It is short and works with any ready-made heap. The other one pays off when each thing changes very often, or when the memory is tight.' },
    { q: 'How large can the heap get with old entries?', a: 'As large as the number of calls of `set`, even if only one animal is in the room. If that is a problem, count the old entries and build the heap anew when they are more than half. Spread over all calls that costs little.' },
    { q: 'Why not change the number in the heap and leave the rest?', a: 'Then the order of the heap is broken, and nobody notices at first. The top may still be right for a while, until a wrong one comes up. A changed number always has to find its new place.' },
    { q: 'What has this to do with shortest ways?', a: 'A search for the shortest ways always goes on from the place with the smallest distance so far. When a shorter way to a place is found, its distance changes. That is just this store, with the smallest number on top.' },
    { q: 'Could I use a sorted tree instead of a heap?', a: 'Yes. Java has `TreeSet` and C++ has `set`. Remove the old pair, put in the new one, and the first is always the most urgent. The steps are as many as with the heap, but each one takes a little longer.' },
  ],
  related: ['build-a-min-heap', 'put-a-value-into-a-heap', 'middle-of-every-window'],
}
