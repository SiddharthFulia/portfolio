const show = ([key, value]) => `${key}: ${value}`

export default {
  rank: 22,
  title: 'A store that forgets the oldest use',
  known: ['LRU cache', 'least recently used'],
  also: ['design an lru cache', 'cache with limited size'],
  level: 'medium',
  sections: ['linked-lists'],
  tags: ['design', 'hash map', 'linked list'],
  topics: ['hash-tables', 'linked-lists'],
  about: 'Keep only as many pairs as there is room for. When a new one comes, the pair not used for the longest time has to go.',

  task: [
    'A drawer has `room` for a fixed number of folders. Build a class `RecentStore` for it. `put(key, value)` puts a value in under its key, or changes the value if the key is already there. `get(key)` returns the value, or -1 if the key is not in the store.',
    'If a new key comes and the store is full, the pair that was not used for the longest time leaves first. Used means: read with `get`, put in, or changed with `put`. A `get` that finds nothing is no use.',
  ],
  call: {
    kind: 'class',
    name: 'RecentStore',
    takes: {
      room: { type: 'int', label: 'Room', min: 1, max: 12500, most: 4 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 12 },
    },
    does: { put: { takes: { key: 'int', value: 'int' } }, get: { takes: { key: 'int' }, gives: 'int' } },
  },
  examples: [
    { in: { room: 3, calls: [['put', 5, 50], ['put', 8, 80], ['put', 2, 20], ['get', 5], ['put', 9, 90], ['get', 8], ['put', 2, 21], ['put', 7, 70], ['get', 5], ['get', 2]] }, out: [null, null, null, 50, null, -1, null, null, -1, 21], why: 'With room for 3, the 9 pushes out the 8, because the 5 was read just before. The 7 pushes out the 5, because the 2 got a new value.' },
    { in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 2, 25], ['get', 1], ['get', 2]] }, out: [null, null, null, 10, 25], why: 'Room for 2, and both are taken. Changing the value of 2 needs no new place, so nothing leaves.' },
    { in: { room: 1, calls: [['put', 4, 7], ['put', 6, 9], ['get', 4], ['get', 6]] }, out: [null, null, -1, 9], why: 'With room for 1 each new key pushes out the one before.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'Each call should take the same few steps, however many pairs are in the store.' },
    { is: 'Room for 1 to 12,500 pairs', so: 'Searching all pairs at each call can add up to hundreds of millions of steps.' },
    { is: 'Keys and values between 0 and 1,000,000,000', so: 'No value is negative, so -1 can only mean that the key is not there.' },
  ],
  hints: [
    'Imagine all pairs in a row, the one not used for the longest time in front. What does each call change in this row?',
    'A used pair moves from somewhere in the middle to the end. Two things are slow in a plain list: finding the pair, and closing the gap.',
    'A map finds it at once. And a gap closes at once if each pair knows its two neighbours. Combine the two.',
  ],
  asks: {
    views: { store: { type: 'map', label: 'room for 3, longest unused in front' } },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, store: { pairs, tone } })
      yield draw('Three pairs of key and value are put in: 5, then 8, then 2. Now the store is full.', [[5, 50], [8, 80], [2, 20]])
      yield draw('get 5 returns 50. That counts as a use, so the 5 is the last one that would have to go now.', [[8, 80], [2, 20], [5, 50]], { good: [5] }, { answer: 50 })
      yield draw('put 9: there is no room. The 8 was not used for the longest time, so it leaves.', [[8, 80], [2, 20], [5, 50]], { bad: [8] })
      yield draw('get 8 finds nothing and returns -1. That is no use of anything.', [[2, 20], [5, 50], [9, 90]], {}, { answer: -1 })
      yield draw('put 2 with a new value: the key is there, so nobody has to leave. But it counts as a use.', [[5, 50], [9, 90], [2, 21]], { good: [2] })
      yield draw('put 7 pushes out the 5, although it was read once. Only the last use counts, not how many there were.', [[5, 50], [9, 90], [2, 21]], { bad: [5] })
      yield draw('So get 5 returns -1, and get 2 returns 21.', [[9, 90], [7, 70], [2, 21]], { good: [2] }, { answer: 21 })
    },
  },
  hidden: [
    { name: 'Reading an empty store', in: { room: 2, calls: [['get', 3]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A new value while the store is full', in: { room: 3, calls: [['put', 1, 1], ['put', 2, 2], ['put', 3, 3], ['put', 3, 33], ['get', 1], ['get', 2], ['get', 3]] }, breaks: 'Code that pushes a pair out although the key is already there.', catches: ['Pushes a pair out although the key is already there'] },
    { name: 'Reading saves a pair', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 1], ['put', 3, 30], ['get', 1], ['get', 2]] }, breaks: 'Code that does not count reading as a use.', catches: ['Does not count reading as a use', 'Keeps one pair more than there is room for'] },
    { name: 'A new value saves a pair', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 1, 11], ['put', 3, 30], ['get', 1], ['get', 2]] }, breaks: 'Code that does not count a new value as a use.', catches: ['Does not count a new value as a use', 'Keeps one pair more than there is room for'] },
    { name: 'A search without result saves nothing', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 7], ['put', 3, 30], ['get', 1], ['get', 2]] }, breaks: 'Code that keeps one pair more than there is room for.', catches: ['Keeps one pair more than there is room for'] },
    { name: 'A pair comes back', in: { room: 1, calls: [['put', 1, 10], ['put', 2, 20], ['put', 1, 12], ['get', 1], ['get', 2]] }, breaks: 'Code that keeps one pair more than there is room for.', catches: ['Keeps one pair more than there is room for'] },
    { name: 'The middle one is read', in: { room: 3, calls: [['put', 1, 1], ['put', 2, 2], ['put', 3, 3], ['get', 2], ['put', 4, 4], ['put', 5, 5], ['get', 2], ['get', 3]] }, breaks: 'Code that does not count reading as a use, or that keeps one pair more than there is room for.', catches: ['Does not count reading as a use', 'Keeps one pair more than there is room for'] },
    { name: 'The same key again and again', in: { room: 2, calls: [['put', 3, 1], ['put', 1, 1], ['put', 1, 2], ['put', 1, 3], ['get', 3], ['get', 1]] }, breaks: 'Code that pushes a pair out although the key is already there.', catches: ['Pushes a pair out although the key is already there'] },
    { name: 'The value 0', in: { room: 1, calls: [['put', 0, 0], ['get', 0]] }, breaks: 'Code that takes the value 0 for “not there”.' },
    { name: 'The largest key and value', in: { room: 1, calls: [['put', 1000000000, 1000000000], ['get', 1000000000]] }, breaks: 'A list with a place for every possible key: for the key 1,000,000,000 that takes gigabytes.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that does not count a new value as a use, or that pushes a pair out although the key is already there.', catches: ['Does not count reading as a use', 'Does not count a new value as a use', 'Pushes a pair out although the key is already there', 'Keeps one pair more than there is room for'], near: ['list-in-order-of-use: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “A list in the order of use” runs out of time here in Python.', catches: ['list-in-order-of-use: python'], near: ['list-in-order-of-use: js'] },
  ],
  random(r, n = r.int(4, 12)) {
    const room = n > 12 ? r.int(1, n >> 2) : r.int(1, 3), keys = n > 12 ? room * 2 : room + 1
    return { room, calls: r.list(n, () => (r.chance(0.6) ? ['put', r.int(1, keys), r.int(0, 99)] : ['get', r.int(1, keys)])) }
  },
  worst(n) {
    const room = Math.max(1, n >> 2)
    return { room, calls: Array.from({ length: n }, (_, i) => (i < 2 * room ? ['put', i, i] : ['get', room + ((i * 7) % room)])) }
  },

  approaches: [
    {
      id: 'list-in-order-of-use',
      name: 'A list in the order of use',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'For n calls in total, with room for k pairs. Each call may walk through the whole list to find a key, and taking a pair out moves up everything behind it.',
      idea: 'Keep the pairs in a list: in front the one that was not used for the longest time, at the end the one used last. Each call looks for its key. A pair that is used is taken out and put at the end. If there is no room for a new one, the first pair leaves.',
      right: 'Every use puts its pair at the end and leaves the order of the others as it was. So the list is always sorted by the last use, and the first pair is the one that was not used for the longest time.',
      use: 'For a handful of pairs. Then it is even faster than the other ways, because it needs no map.',
      views: { pairs: { type: 'map', label: 'list of pairs, longest unused in front' } },
      *steps({ room, calls }) {
        const pairs = [], out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { room, size: pairs.length }, pairs: { pairs: pairs.map((p) => [...p]), tone } })
        yield draw('begin', `The store is empty and has room for ${room === 1 ? 'one pair' : `${room} pairs`}.`)
        for (const [verb, key, value] of calls) {
          const i = pairs.findIndex(([k]) => k === key), last = pairs.length - 1
          const passed = pairs.slice(0, Math.max(0, i)).map(([k]) => k)
          if (verb === 'get') {
            if (i < 0) {
              out.push(-1)
              yield draw(['find', 'miss'], `get ${key}: ${pairs.length ? `no pair has the key ${key}` : 'the store is empty'}. The answer is -1.`, { gone: pairs.map(([k]) => k) })
              continue
            }
            out.push(pairs[i][1])
            yield draw(['find', 'found'], `get ${key}: found after ${i ? `${i + 1} looks` : 'one look'}. The answer is ${pairs[i][1]}.`, { gone: passed, now: [key] })
            pairs.push(...pairs.splice(i, 1))
            yield draw('renew', i === last ? `The ${key} was the last one used already, so it stays at the end.` : `It was used just now, so it moves to the end. Now ${pairs[0][0]} stands in front.`, { good: [key] })
            continue
          }
          const full = i < 0 && pairs.length === room
          out.push(null)
          if (i >= 0) {
            yield draw(['find', 'found'], `put ${key}: the key is already there, so nobody has to leave.`, { gone: passed, now: [key] })
            pairs.splice(i, 1)
          } else if (full) {
            yield draw('drop', `put ${key}: the store is full. The ${pairs[0][0]} in front was not used for the longest time and leaves.`, { bad: [pairs[0][0]] })
            pairs.shift()
          }
          pairs.push([key, value])
          yield draw('add', i >= 0 ? `It gets the value ${value} and stands at the end, because a change is a use.` : full ? `Now there is room, and the pair ${key}: ${value} joins at the end.` : `put ${key}: there is room, so the pair ${key}: ${value} joins at the end.`, { good: [key] })
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class RecentStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.pairs = []                          #@ begin

    def get(self, key):
        i = self.place_of(key)
        if i < 0:
            return -1                            #@ miss
        self.pairs.append(self.pairs.pop(i))     #@ renew
        return self.pairs[-1][1]                 #@ renew

    def put(self, key, value):
        i = self.place_of(key)
        if i >= 0:                               #@ add
            self.pairs.pop(i)                    #@ add
        elif len(self.pairs) == self.room:
            self.pairs.pop(0)                    #@ drop
        self.pairs.append((key, value))          #@ add

    def place_of(self, key):
        for i, pair in enumerate(self.pairs):    #@ find
            if pair[0] == key:                   #@ find
                return i                         #@ found
        return -1
`,
        js: `
class RecentStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.pairs = [];                             //@ begin
  }
  get(key) {
    const i = this.placeOf(key);
    if (i < 0) return -1;                        //@ miss
    const [pair] = this.pairs.splice(i, 1);      //@ renew
    this.pairs.push(pair);                       //@ renew
    return pair[1];                              //@ renew
  }
  put(key, value) {
    const i = this.placeOf(key);
    if (i >= 0) {                                //@ add
      this.pairs.splice(i, 1);                   //@ add
    } else if (this.pairs.length === this.room) {
      this.pairs.shift();                        //@ drop
    }
    this.pairs.push([key, value]);               //@ add
  }
  placeOf(key) {
    for (let i = 0; i < this.pairs.length; i++) {   //@ find
      if (this.pairs[i][0] === key) return i;    //@ find found
    }
    return -1;
  }
}
`,
        java: `
import java.util.*;

class RecentStore {
  private final int room;                        //@ begin
  private final List<int[]> pairs = new ArrayList<>();   //@ begin

  RecentStore(int room) {
    this.room = room;                            //@ begin
  }

  int get(int key) {
    int i = placeOf(key);
    if (i < 0) return -1;                        //@ miss
    int[] pair = pairs.remove(i);                //@ renew
    pairs.add(pair);                             //@ renew
    return pair[1];                              //@ renew
  }

  void put(int key, int value) {
    int i = placeOf(key);
    if (i >= 0) {                                //@ add
      pairs.remove(i);                           //@ add
    } else if (pairs.size() == room) {
      pairs.remove(0);                           //@ drop
    }
    pairs.add(new int[]{key, value});            //@ add
  }

  private int placeOf(int key) {
    for (int i = 0; i < pairs.size(); i++) {     //@ find
      if (pairs.get(i)[0] == key) return i;      //@ find found
    }
    return -1;
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class RecentStore {
  int room;                                      //@ begin
  vector<pair<int, int>> pairs;                  //@ begin

  int placeOf(int key) {
    for (int i = 0; i < (int)pairs.size(); i++) {   //@ find
      if (pairs[i].first == key) return i;       //@ find found
    }
    return -1;
  }

 public:
  RecentStore(int room) : room(room) {}          //@ begin

  int get(int key) {
    int i = placeOf(key);
    if (i < 0) return -1;                        //@ miss
    auto used = pairs[i];                        //@ renew
    pairs.erase(pairs.begin() + i);              //@ renew
    pairs.push_back(used);                       //@ renew
    return used.second;                          //@ renew
  }

  void put(int key, int value) {
    int i = placeOf(key);
    if (i >= 0) {                                //@ add
      pairs.erase(pairs.begin() + i);            //@ add
    } else if ((int)pairs.size() == room) {
      pairs.erase(pairs.begin());                //@ drop
    }
    pairs.push_back({key, value});               //@ add
  }
};
`,
      },
    },
    {
      id: 'map-that-keeps-the-order',
      name: 'A ready-made map that keeps an order',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n calls in total: a few steps in the map for each. JavaScript has to pass over the places of deleted keys to find the oldest one, so with much room it is slower there.',
      idea: [
        'Many languages have a map that remembers in which order its keys came in. If a used key is taken out and put in again, it becomes the newest, and the order of the map is the order of use.',
        'Then the first key of the map is the one that has to go. Java can even do the moving by itself. C++ has no such map, but a linked list and a map from each key to its place in the list do the same.',
      ],
      right: 'The map sorts by the time at which a key was put in. Since every use puts its key in anew, this time is the time of the last use. So the first key was not used for the longest time.',
      use: 'In daily work. It is short, tested, and everybody can read it. The next way shows what happens inside.',
      views: { map: { type: 'map', label: 'map, oldest key first' } },
      *steps({ room, calls }) {
        const map = new Map(), out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { room, size: map.size }, map: { pairs: [...map], tone } })
        yield draw('begin', `The map is empty. It may hold ${room === 1 ? 'one key' : `${room} keys`}.`)
        for (const [verb, key, value] of calls) {
          const before = map.get(key)
          if (verb === 'get') {
            if (before === undefined) {
              out.push(-1)
              yield draw('miss', `get ${key}: the map does not know the key ${key}. The answer is -1.`)
              continue
            }
            out.push(before)
            map.delete(key)
            map.set(key, before)
            yield draw('renew', `get ${key}: the map finds ${before} at once. Take the key out and put it in again, then it is the newest.`, { good: [key] })
            continue
          }
          out.push(null)
          const full = before === undefined && map.size === room
          if (full) {
            const oldest = map.keys().next().value
            yield draw('drop', `put ${key}: the map is full. Its first key, ${oldest}, was not used for the longest time and leaves.`, { bad: [oldest] })
            map.delete(oldest)
          }
          map.delete(key)
          map.set(key, value)
          yield draw('add', before === undefined ? `${full ? `Now ${key}` : `put ${key}: it`} comes in with the value ${value}, as the newest key.` : `put ${key}: the key is there. Take it out and put it in again with ${value}, then it is the newest.`, { good: [key] })
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import OrderedDict

class RecentStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.map = OrderedDict()                 #@ begin

    def get(self, key):
        if key not in self.map:                  #@ miss
            return -1                            #@ miss
        self.map.move_to_end(key)                #@ renew
        return self.map[key]                     #@ renew

    def put(self, key, value):
        if key not in self.map and len(self.map) == self.room:   #@ drop
            self.map.popitem(last=False)         #@ drop
        self.map[key] = value                    #@ add
        self.map.move_to_end(key)                #@ add
`,
        js: `
class RecentStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.map = new Map();                        //@ begin
  }
  get(key) {
    if (!this.map.has(key)) return -1;           //@ miss
    const value = this.map.get(key);             //@ renew
    this.map.delete(key);                        //@ renew
    this.map.set(key, value);                    //@ renew
    return value;                                //@ renew
  }
  put(key, value) {
    if (!this.map.has(key) && this.map.size === this.room) {   //@ drop
      this.map.delete(this.map.keys().next().value);   //@ drop
    }
    this.map.delete(key);                        //@ add
    this.map.set(key, value);                    //@ add
  }
}
`,
        java: `
import java.util.*;

class RecentStore {
  private final int room;                        //@ begin
  private final LinkedHashMap<Integer, Integer> map =   //@ begin
      new LinkedHashMap<>(16, 0.75f, true);      //@ begin

  RecentStore(int room) {
    this.room = room;                            //@ begin
  }

  int get(int key) {
    if (!map.containsKey(key)) return -1;        //@ miss
    return map.get(key);                         //@ renew
  }

  void put(int key, int value) {
    if (!map.containsKey(key) && map.size() == room) {   //@ drop
      map.remove(map.keySet().iterator().next());   //@ drop
    }
    map.put(key, value);                         //@ add
  }
}
`,
        cpp: `
#include <list>
#include <unordered_map>
#include <utility>
using namespace std;

class RecentStore {
  int room;                                      //@ begin
  list<pair<int, int>> pairs;                    //@ begin
  unordered_map<int, list<pair<int, int>>::iterator> map;   //@ begin

 public:
  RecentStore(int room) : room(room) {}          //@ begin

  int get(int key) {
    if (!map.count(key)) return -1;              //@ miss
    pairs.splice(pairs.end(), pairs, map[key]);  //@ renew
    return pairs.back().second;                  //@ renew
  }

  void put(int key, int value) {
    if (!map.count(key) && (int)map.size() == room) {   //@ drop
      map.erase(pairs.front().first);            //@ drop
      pairs.pop_front();                         //@ drop
    }
    if (map.count(key)) pairs.erase(map[key]);   //@ add
    pairs.push_back({key, value});               //@ add
    map[key] = prev(pairs.end());                //@ add
  }
};
`,
      },
    },
    {
      id: 'map-and-linked-list',
      name: 'A map and a list with arrows both ways',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n calls in total. The map finds a node in one step, and taking it out or putting it at the end bends at most six arrows, however long the list is.',
      idea: [
        'Two structures share the work. The map leads from a key straight to its node. The nodes form a list in the order of use, and each knows the node before and the node after it.',
        'With both neighbours at hand, a node leaves the list without any search: its neighbours are linked to each other. Then it is linked in at the end.',
        'One extra node without a pair, the guard, closes the list to a ring. Behind it stands the oldest pair, before it the newest. So there is always a neighbour on both sides, and no special case for the first or the last node.',
      ],
      right: 'The list only changes when a pair is used, and then this pair goes to the end. So it is always in the order of the last use, and the node behind the guard is the one to go. A key is in the map exactly as long as its node is in the list, because both are changed together.',
      use: 'When you have to build it yourself, or want to know why the ready-made map is fast. With the arrows in your own hands you can also add more, for example pairs that must never leave.',
      views: { list: { type: 'list', label: 'list, from the oldest use to the newest' }, map: { type: 'set', label: 'keys whose node the map finds' } },
      *steps({ room, calls }) {
        const nodes = [], out = []
        const draw = (at, say, tone = {}, chips = {}) => ({ at, say, vars: { room, size: nodes.length }, list: { cells: nodes.map(show), at: nodes.length ? { oldest: 0, newest: nodes.length - 1 } : {}, tone }, map: { cells: nodes.map(([k]) => k).sort((a, b) => a - b), tone: chips } })
        yield draw('begin', `The list holds only the guard, and the map is empty. There is room for ${room === 1 ? 'one pair' : `${room} pairs`}.`)
        for (const [verb, key, value] of calls) {
          const i = nodes.findIndex(([k]) => k === key), last = nodes.length - 1
          if (i < 0 && verb === 'get') {
            out.push(-1)
            yield draw(['find', 'miss'], `get ${key}: the map has no node for ${key}. The answer is -1, and the list stays as it is.`)
            continue
          }
          out.push(verb === 'get' ? nodes[i][1] : null)
          if (i >= 0) {
            if (verb === 'put') nodes[i] = [key, value]
            yield draw(verb === 'get' ? 'find' : 'change', verb === 'get' ? `get ${key}: the map leads straight to the node. Its value is ${nodes[i][1]}.` : `put ${key}: the map leads straight to the node. Its value becomes ${value}.`, { now: [i] }, { now: [key] })
            const [older, newer] = [nodes[i - 1]?.[0], nodes[i + 1]?.[0]]
            nodes.push(...nodes.splice(i, 1))
            yield draw(['out', 'last'], i === last ? `It is the newest already. Taking it out and putting it back leaves the list as it was.` : `${older === undefined ? `The guard and ${newer}` : `Its neighbours ${older} and ${newer}`} are linked to each other, and ${key} goes to the end.`, { good: [last] })
            continue
          }
          const full = nodes.length === room
          if (full) {
            yield draw('drop', `put ${key}: there is no room. The oldest node, ${nodes[0][0]}, leaves the list, and its key leaves the map.`, { bad: [0] }, { bad: [nodes[0][0]] })
            nodes.shift()
          }
          nodes.push([key, value])
          yield draw(['add', 'last'], `${full ? 'Now make' : `put ${key}: make`} a node ${key}: ${value}, note it in the map and link it in at the end.`, { good: [nodes.length - 1] }, { good: [key] })
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Node:
    def __init__(self, key=0, value=0):
        self.key, self.value = key, value
        self.before = self.after = self

class RecentStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.nodes = {}                          #@ begin
        self.guard = Node()                      #@ begin

    def get(self, key):
        node = self.nodes.get(key)               #@ find
        if node is None:                         #@ miss
            return -1                            #@ miss
        self.take_out(node)
        self.put_last(node)
        return node.value

    def put(self, key, value):
        node = self.nodes.get(key)
        if node:
            node.value = value                   #@ change
            self.take_out(node)
        else:
            if len(self.nodes) == self.room:     #@ drop
                oldest = self.guard.after        #@ drop
                self.take_out(oldest)            #@ drop
                del self.nodes[oldest.key]       #@ drop
            node = Node(key, value)              #@ add
            self.nodes[key] = node               #@ add
        self.put_last(node)

    def take_out(self, node):
        node.before.after = node.after           #@ out
        node.after.before = node.before          #@ out

    def put_last(self, node):
        newest = self.guard.before               #@ last
        node.before, node.after = newest, self.guard   #@ last
        newest.after = self.guard.before = node  #@ last
`,
        js: `
class RecentStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.nodes = new Map();                      //@ begin
    this.guard = {};                             //@ begin
    this.guard.before = this.guard.after = this.guard;   //@ begin
  }
  get(key) {
    const node = this.nodes.get(key);            //@ find
    if (!node) return -1;                        //@ miss
    this.takeOut(node);
    this.putLast(node);
    return node.value;
  }
  put(key, value) {
    let node = this.nodes.get(key);
    if (node) {
      node.value = value;                        //@ change
      this.takeOut(node);
    } else {
      if (this.nodes.size === this.room) {       //@ drop
        const oldest = this.guard.after;         //@ drop
        this.takeOut(oldest);                    //@ drop
        this.nodes.delete(oldest.key);           //@ drop
      }
      node = { key, value, before: null, after: null };   //@ add
      this.nodes.set(key, node);                 //@ add
    }
    this.putLast(node);
  }
  takeOut(node) {
    node.before.after = node.after;              //@ out
    node.after.before = node.before;             //@ out
  }
  putLast(node) {
    const newest = this.guard.before;            //@ last
    node.before = newest;                        //@ last
    node.after = this.guard;                     //@ last
    newest.after = this.guard.before = node;     //@ last
  }
}
`,
        java: `
import java.util.*;

class RecentStore {
  private static class Node {
    int key, value;
    Node before = this, after = this;
  }

  private final int room;                        //@ begin
  private final Map<Integer, Node> nodes = new HashMap<>();   //@ begin
  private final Node guard = new Node();         //@ begin

  RecentStore(int room) {
    this.room = room;                            //@ begin
  }

  int get(int key) {
    Node node = nodes.get(key);                  //@ find
    if (node == null) return -1;                 //@ miss
    takeOut(node);
    putLast(node);
    return node.value;
  }

  void put(int key, int value) {
    Node node = nodes.get(key);
    if (node != null) {
      takeOut(node);
    } else {
      if (nodes.size() == room) {                //@ drop
        Node oldest = guard.after;               //@ drop
        takeOut(oldest);                         //@ drop
        nodes.remove(oldest.key);                //@ drop
      }
      node = new Node();                         //@ add
      node.key = key;                            //@ add
      nodes.put(key, node);                      //@ add
    }
    node.value = value;                          //@ change
    putLast(node);
  }

  private void takeOut(Node node) {
    node.before.after = node.after;              //@ out
    node.after.before = node.before;             //@ out
  }

  private void putLast(Node node) {
    Node newest = guard.before;                  //@ last
    node.before = newest;                        //@ last
    node.after = guard;                          //@ last
    newest.after = guard.before = node;          //@ last
  }
}
`,
        cpp: `
#include <unordered_map>
using namespace std;

class RecentStore {
  struct Node {
    int key = 0, value = 0;
    Node *before = this, *after = this;
  };

  int room;                                      //@ begin
  unordered_map<int, Node> nodes;                //@ begin
  Node guard;                                    //@ begin

  void takeOut(Node& node) {
    node.before->after = node.after;             //@ out
    node.after->before = node.before;            //@ out
  }

  void putLast(Node& node) {
    Node* newest = guard.before;                 //@ last
    node.before = newest;                        //@ last
    node.after = &guard;                         //@ last
    newest->after = guard.before = &node;        //@ last
  }

 public:
  RecentStore(int room) : room(room) {}          //@ begin

  int get(int key) {
    auto found = nodes.find(key);                //@ find
    if (found == nodes.end()) return -1;         //@ miss
    takeOut(found->second);
    putLast(found->second);
    return found->second.value;
  }

  void put(int key, int value) {
    if (nodes.count(key)) {
      takeOut(nodes[key]);
    } else if ((int)nodes.size() == room) {      //@ drop
      Node* oldest = guard.after;                //@ drop
      takeOut(*oldest);                          //@ drop
      nodes.erase(oldest->key);                  //@ drop
    }
    Node& node = nodes[key];                     //@ add
    node.key = key;                              //@ add
    node.value = value;                          //@ change
    putLast(node);
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not count reading as a use',
      js: `
class RecentStore {
  constructor(room) { this.room = room; this.map = new Map(); }
  get(key) { return this.map.get(key) ?? -1; }
  put(key, value) {
    if (!this.map.has(key) && this.map.size === this.room) this.map.delete(this.map.keys().next().value);
    this.map.delete(key);
    this.map.set(key, value);
  }
}
`,
    },
    {
      name: 'Does not count a new value as a use',
      js: `
class RecentStore {
  constructor(room) { this.room = room; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  put(key, value) {
    if (!this.map.has(key) && this.map.size === this.room) this.map.delete(this.map.keys().next().value);
    this.map.set(key, value);
  }
}
`,
    },
    {
      name: 'Pushes a pair out although the key is already there',
      js: `
class RecentStore {
  constructor(room) { this.room = room; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  put(key, value) {
    if (this.map.size === this.room) this.map.delete(this.map.keys().next().value);
    this.map.delete(key);
    this.map.set(key, value);
  }
}
`,
    },
    {
      name: 'Keeps one pair more than there is room for',
      js: `
class RecentStore {
  constructor(room) { this.room = room; this.map = new Map(); }
  get(key) {
    if (!this.map.has(key)) return -1;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }
  put(key, value) {
    if (!this.map.has(key) && this.map.size > this.room) this.map.delete(this.map.keys().next().value);
    this.map.delete(key);
    this.map.set(key, value);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting that reading is a use', text: 'Then the store throws out what came in first, not what was unused for the longest time. With room for 2, the key 1 is read here and must stay.', wrong: 'Does not count reading as a use', shows: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 1], ['put', 3, 30], ['get', 1]] } },
    { title: 'Changing a value in its old place', text: 'A `put` for a key that is already there has to move the pair to the end as well. Here the room is 2, and the 2 has to leave, not the 1.', wrong: 'Does not count a new value as a use', shows: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 1, 11], ['put', 3, 30], ['get', 1]] } },
    { title: 'Making room when none is needed', text: 'Look first whether the key is there. With room for 2, changing the 2 must not push out the 1.', wrong: 'Pushes a pair out although the key is already there', shows: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 2, 25], ['get', 1]] } },
    { title: 'Checking for room too late', text: 'Make room before the new pair goes in, as soon as the store holds as many pairs as allowed. With room for 1 this shows at the second `put`.', wrong: 'Keeps one pair more than there is room for', shows: { room: 1, calls: [['put', 4, 7], ['put', 6, 9], ['get', 4]] } },
    { title: 'Removing the node but not the key', text: 'When the oldest node leaves the list, its key has to leave the map too. That is why a node has to know its own key, not only its value.' },
  ],
  questions: [
    { q: 'Why does each node need an arrow back?', a: 'To take a node out you have to link its two neighbours to each other. The map leads to the node itself, not to the one before it. Without the arrow back you would have to search for that one from the beginning.' },
    { q: 'Why is a map alone not enough?', a: 'It finds a key quickly but does not know when it was used. You could note the time with each pair, but then all pairs have to be looked at to find the oldest one.' },
    { q: 'Where are such stores used?', a: 'Wherever something fast is small: pages a browser keeps ready, pictures in memory, results of slow queries in front of a database. What was needed a moment ago is often needed again soon.' },
    { q: 'What if the pair with the fewest uses should go?', a: 'That is another rule, called least frequently used. It needs a list for each number of uses, and a pair moves on to the next list each time it is used.' },
    { q: 'What is a bad case for this rule?', a: 'When slightly more keys than there is room for are read in a circle. With room for 3 and the keys 1, 2, 3, 4 in turn, each key is pushed out just before it is needed again.' },
  ],
  related: ['stack-that-knows-its-minimum'],
}
