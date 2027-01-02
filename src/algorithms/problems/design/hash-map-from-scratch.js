const show = ([key, value]) => `${key}:${value}`

export default {
  rank: 121,
  title: 'Hash map from scratch',
  known: ['hash table', 'separate chaining'],
  also: ['design hashmap', 'dictionary'],
  level: 'easy',
  sections: ['hashing', 'linked-lists'],
  tags: ['design', 'hash map', 'remainders'],
  topics: ['hash-tables', 'linked-lists', 'arrays'],
  about: 'Build put, get and remove for whole numbers with nothing but lists, and still find each key after a look or two.',

  task: [
    'A game keeps the points of its players: the key is the number of a player, the value is the points. With thousands of players, nobody wants to look through all of them to find one.',
    'Build a class `NumberMap` that keeps pairs of key and value. `put(key, value)` puts a pair in, or changes the value if the key is already there. `get(key)` returns the value, or -1 if the key is not there. `remove(key)` takes the pair out, and does nothing if there is none.',
    'Use only lists. The maps, sets and dictionaries that your language brings along are off limits, because the question is how they work.',
  ],
  call: {
    kind: 'class',
    name: 'NumberMap',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 12 } },
    does: { put: { takes: { key: 'int', value: 'int' } }, get: { takes: { key: 'int' }, gives: 'int' }, remove: { takes: { key: 'int' } } },
  },
  examples: [
    { in: { calls: [['put', 3, 30], ['put', 7, 70], ['get', 7], ['put', 3, 31], ['put', 12, 5], ['put', 10, 1], ['put', 5, 9], ['get', 7], ['remove', 3], ['get', 3]] }, out: [null, null, 70, null, null, null, null, 70, null, -1], why: 'The 7 has the value 70, however many pairs join it. The 3 got a new value, and then it was taken out.' },
    { in: { calls: [['put', 2, 5], ['put', 6, 7], ['get', 2], ['get', 6], ['remove', 2], ['get', 6], ['get', 2]] }, out: [null, null, 5, 7, null, 7, -1], why: 'Taking out the 2 leaves the 6 where it is.' },
    { in: { calls: [['put', 8, 1], ['remove', 5], ['put', 8, 0], ['get', 8]] }, out: [null, null, null, 0], why: 'There is no 5 to take out, so nothing happens. 0 is a value like any other.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'With a search through all pairs at each call, that can be more than 900 million looks.' },
    { is: 'Keys and values between 0 and 1,000,000,000', so: 'A list with one place for each possible key would need a billion places.' },
    { is: 'The keys of the large tests are spread evenly', so: 'Nobody has picked them to get in your way. The last question below says what happens otherwise.' },
  ],
  hints: [
    'If the keys went only from 0 to 99, a list with 100 places would do: the key is the place. What could turn a large key into a small place?',
    'The remainder of a division does. Two keys can get the same place that way, so each place needs room for several pairs.',
    'The places fill up as more pairs come. When there are more pairs than places, take twice as many places and work out the place of every pair again.',
  ],
  asks: {
    views: { map: { type: 'map', label: 'what the map should know' } },
    *steps() {
      const draw = (say, pairs, tone = {}, vars = {}) => ({ say, vars, map: { pairs, tone } })
      yield draw('Player 3 has 30 points and player 7 has 70. So two pairs are put in: the key 3 with the value 30, and the key 7 with 70.', [[3, 30], [7, 70]])
      yield draw('get 7 returns the value that belongs to it, 70.', [[3, 30], [7, 70]], { good: [7] }, { answer: 70 })
      yield draw('put 3 with 31: player 3 has won a point. The key is there already, so its value changes. A key never comes twice.', [[3, 31], [7, 70]], { now: [3] })
      yield draw('12, 10 and 5 join. In which order the pairs stand does not matter to anybody.', [[3, 31], [7, 70], [12, 5], [10, 1], [5, 9]], { good: [12, 10, 5] })
      yield draw('Player 3 leaves the game: remove 3 takes the key out, and its value with it.', [[3, 31], [7, 70], [12, 5], [10, 1], [5, 9]], { bad: [3] })
      yield draw('So get 3 returns -1 now. All other keys are as before.', [[7, 70], [12, 5], [10, 1], [5, 9]], {}, { answer: -1 })
    },
  },
  hidden: [
    { name: 'Reading and removing with nothing there', in: { calls: [['get', 4], ['remove', 4], ['get', 4]] }, breaks: 'Code that looks into a place of the list before anything was ever put there.' },
    { name: 'Key 0 and value 0', in: { calls: [['get', 0], ['put', 0, 0], ['get', 0], ['remove', 0], ['get', 0]] }, breaks: 'Code that takes the value 0 for a missing key.', catches: ['Takes the value 0 for a missing key'] },
    { name: 'Out and in again', in: { calls: [['put', 9, 1], ['remove', 9], ['put', 9, 2], ['get', 9], ['remove', 9], ['get', 9]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'A new value, then removed', in: { calls: [['put', 6, 1], ['put', 6, 2], ['remove', 6], ['get', 6]] }, breaks: 'Code that adds a second pair for a key that is already there.', catches: ['Adds a second pair for a key that is already there'] },
    { name: 'All keys leave the same remainder', in: { calls: [['put', 0, 1], ['put', 64, 2], ['put', 128, 3], ['remove', 0], ['get', 0], ['get', 64], ['get', 128], ['remove', 128], ['get', 64], ['get', 128]] }, breaks: 'Code that keeps only one pair in each bucket.', catches: ['Keeps only one pair in each bucket'] },
    { name: 'The middle one of three leaves', in: { calls: [['put', 1, 10], ['put', 65, 20], ['put', 129, 30], ['remove', 65], ['get', 1], ['get', 65], ['get', 129]] }, breaks: 'Code that keeps only one pair in each bucket.', catches: ['Keeps only one pair in each bucket'] },
    { name: 'Many pairs, then the first ones again', in: { calls: [['put', 4, 1], ['put', 5, 2], ['put', 6, 3], ['put', 7, 4], ['put', 8, 5], ['put', 9, 6], ['get', 4], ['get', 5], ['get', 6], ['get', 7], ['get', 8], ['get', 9]] }, breaks: 'Code that doubles the buckets but leaves the pairs where they were.', catches: ['Doubles the buckets but leaves the pairs where they were'] },
    { name: 'A new value after many pairs', in: { calls: [['put', 4, 1], ['put', 5, 2], ['put', 6, 3], ['put', 7, 4], ['put', 12, 5], ['put', 4, 6], ['get', 4], ['remove', 4], ['get', 4], ['get', 12]] }, breaks: 'Code that adds a second pair for a key that is already there, or that doubles the buckets but leaves the pairs where they were.', catches: ['Doubles the buckets but leaves the pairs where they were', 'Adds a second pair for a key that is already there'] },
    { name: 'A missing key is removed, others stay', in: { calls: [['put', 1, 10], ['put', 65, 20], ['remove', 129], ['get', 65], ['get', 1], ['get', 129]] }, breaks: 'Code that keeps only one pair in each bucket.', catches: ['Keeps only one pair in each bucket'] },
    { name: 'The largest key and value', in: { calls: [['put', 1000000000, 1000000000], ['get', 1000000000], ['get', 999999999]] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Key 0 is not there', in: { calls: [['get', 0]] }, breaks: 'Code whose empty places hold a 0 and look like the key 0.' },
    { name: 'Value 0 for two keys', in: { calls: [['put', 3, 0], ['put', 11, 0], ['get', 11], ['get', 3], ['get', 19]] }, breaks: 'Code that takes the value 0 for a missing key.', catches: ['Takes the value 0 for a missing key'] },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Ways that are right but too slow. “One list of pairs” runs out of time here in Python.', catches: ['one-list-of-pairs: python', 'Doubles the buckets but leaves the pairs where they were', 'Keeps only one pair in each bucket'], near: ['one-list-of-pairs: js, java'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “One list of pairs” runs out of time here in Python.', catches: ['one-list-of-pairs: python'], near: ['one-list-of-pairs: js, java, cpp'] },
  ],
  random(r, n = r.int(4, 12)) {
    const keys = n > 12 ? r.list(n >> 1, () => r.int(0, 1000000000)) : r.list(5, () => r.int(0, 20))
    return { calls: r.list(n, () => { const key = r.pick(keys); return r.chance(0.5) ? ['put', key, r.int(0, 99)] : [r.chance(0.7) ? 'get' : 'remove', key] }) }
  },
  worst(n) {
    const half = Math.max(1, n >> 1)
    return { calls: Array.from({ length: n }, (_, i) => (i < half ? ['put', i, i] : ['get', half + i])) }
  },

  approaches: [
    {
      id: 'one-list-of-pairs',
      name: 'One list of pairs',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Each call walks through the pairs until it meets its key, and through all of them if the key is not there.',
      idea: 'Put all pairs into one list. Each call first looks for its key, from the front to the back. Then it changes the value, adds a pair at the end or takes one out. The order does not matter, so the last pair can fill the gap of the one that leaves. With 25,000 pairs in the list, asking for a key that is missing takes 25,000 looks.',
      right: 'Every call looks at all pairs before it says that a key is missing, and a pair is only added if its key is missing. So each key stands in the list at most once, and the pair that is found is the right one.',
      use: 'For up to about ten pairs. Nothing is quicker to write, and with so few pairs it is hardly slower than a real map.',
      views: { pairs: { type: 'map', label: 'list of pairs' } },
      *steps({ calls }) {
        const pairs = [], out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { size: pairs.length }, pairs: { pairs: pairs.map((p) => [...p]), tone } })
        yield draw('begin', 'The list is empty.')
        for (const [verb, key, value] of calls) {
          const i = pairs.findIndex(([k]) => k === key), before = pairs.map(([k]) => k)
          const looks = (k) => (k === 1 ? 'one look' : `${k} looks`)
          yield draw(['search', i >= 0 ? 'found' : 'missing'], i >= 0 ? `${verb} ${key}: found after ${looks(i + 1)}.` : pairs.length ? `${verb} ${key}: not found, and that takes ${looks(pairs.length)}.` : `${verb} ${key}: there is nothing to look at yet.`, i >= 0 ? { gone: before.slice(0, i), now: [key] } : { gone: before })
          if (verb === 'get') {
            out.push(i < 0 ? -1 : pairs[i][1])
            yield draw('answer', i < 0 ? 'So the answer is -1.' : `The answer is its value, ${pairs[i][1]}.`, i < 0 ? {} : { good: [key] })
          } else if (verb === 'put') {
            out.push(null)
            if (i < 0) pairs.push([key, value])
            else pairs[i][1] = value
            yield draw(i < 0 ? 'add' : 'change', i < 0 ? `Add the key ${key} with the value ${value} at the end.` : `The key is there, so only its value changes, to ${value}.`, { good: [key] })
          } else {
            out.push(null)
            if (i < 0) continue
            const last = pairs.pop()
            if (i < pairs.length) pairs[i] = last
            yield draw('remove', i < pairs.length ? `The last pair, ${last[0]} with ${last[1]}, takes its place, so nothing else has to move.` : 'It stands at the end and can go without leaving a gap.', i < pairs.length ? { good: [last[0]] } : {})
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class NumberMap:
    def __init__(self):
        self.pairs = []                          #@ begin

    def put(self, key, value):
        i = self.place_of(key)
        if i >= 0:
            self.pairs[i][1] = value             #@ change
        else:
            self.pairs.append([key, value])      #@ add

    def get(self, key):
        i = self.place_of(key)
        return self.pairs[i][1] if i >= 0 else -1   #@ answer

    def remove(self, key):
        i = self.place_of(key)
        if i >= 0:
            self.pairs[i] = self.pairs[-1]       #@ remove
            self.pairs.pop()                     #@ remove

    def place_of(self, key):
        for i, pair in enumerate(self.pairs):    #@ search
            if pair[0] == key:                   #@ search
                return i                         #@ found
        return -1                                #@ missing
`,
        js: `
class NumberMap {
  constructor() {
    this.pairs = [];                             //@ begin
  }
  put(key, value) {
    const i = this.placeOf(key);
    if (i >= 0) this.pairs[i][1] = value;        //@ change
    else this.pairs.push([key, value]);          //@ add
  }
  get(key) {
    const i = this.placeOf(key);
    return i >= 0 ? this.pairs[i][1] : -1;       //@ answer
  }
  remove(key) {
    const i = this.placeOf(key);
    if (i < 0) return;
    this.pairs[i] = this.pairs[this.pairs.length - 1];   //@ remove
    this.pairs.pop();                            //@ remove
  }
  placeOf(key) {
    for (let i = 0; i < this.pairs.length; i++) {   //@ search
      if (this.pairs[i][0] === key) return i;    //@ search found
    }
    return -1;                                   //@ missing
  }
}
`,
        java: `
import java.util.*;

class NumberMap {
  private final List<int[]> pairs = new ArrayList<>();   //@ begin

  void put(int key, int value) {
    int i = placeOf(key);
    if (i >= 0) pairs.get(i)[1] = value;         //@ change
    else pairs.add(new int[]{key, value});       //@ add
  }

  int get(int key) {
    int i = placeOf(key);
    return i >= 0 ? pairs.get(i)[1] : -1;        //@ answer
  }

  void remove(int key) {
    int i = placeOf(key);
    if (i < 0) return;
    pairs.set(i, pairs.get(pairs.size() - 1));   //@ remove
    pairs.remove(pairs.size() - 1);              //@ remove
  }

  private int placeOf(int key) {
    for (int i = 0; i < pairs.size(); i++) {     //@ search
      if (pairs.get(i)[0] == key) return i;      //@ search found
    }
    return -1;                                   //@ missing
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class NumberMap {
  vector<pair<int, int>> pairs;                  //@ begin

  auto placeOf(int key) {
    return find_if(pairs.begin(), pairs.end(),   //@ search found missing
                   [&](auto& pair) { return pair.first == key; });   //@ search
  }

 public:
  void put(int key, int value) {
    auto at = placeOf(key);
    if (at != pairs.end()) at->second = value;   //@ change
    else pairs.push_back({key, value});          //@ add
  }

  int get(int key) {
    auto at = placeOf(key);
    return at != pairs.end() ? at->second : -1;  //@ answer
  }

  void remove(int key) {
    auto at = placeOf(key);
    if (at == pairs.end()) return;
    *at = pairs.back();                          //@ remove
    pairs.pop_back();                            //@ remove
  }
};
`,
      },
    },
    {
      id: 'buckets-by-remainder',
      name: 'Buckets by remainder, doubled when full',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total, as long as the keys spread well. There are never more pairs than buckets, so a bucket holds about one. Doubling moves every pair, but it happens so rarely that all moves together are at most about 2n.',
      idea: [
        'Take many short lists instead of one long one. They are called buckets. Which bucket a key belongs to is worked out from the key itself: divide it by the number of buckets and take the remainder. Working out a place from the key itself is called hashing, and that is where the hash map has its name from.',
        'So a call does not have to search everywhere. It goes straight to one bucket, and only the few pairs in there are looked at.',
        'The code counts the pairs in `size`. When there are more of them than buckets, double the number of buckets. Many remainders are different then: with 8 buckets and not 4, the 7 goes from bucket 3 to bucket 7, while the 3 stays where it is. So the bucket of every pair is worked out anew.',
      ],
      right: 'The same key always gives the same remainder, so a pair is looked for exactly where it was put. The only moment when the remainders change is the doubling, and there every pair moves to the bucket that belongs to it now.',
      use: 'Always. The hash maps of all four languages here work with buckets too, or with a close relative of them. In C++ that is `unordered_map`, while `map` is a search tree.',
      views: { buckets: { type: 'grid', label: 'buckets by number, pairs as key:value' } },
      *steps({ calls }) {
        let buckets = [[], [], [], []], size = 0, first = true, told = false
        const out = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: { size, buckets: buckets.length }, buckets: { rows: buckets.map((b) => (b.length ? b.map(show) : [''])), left: buckets.map((_, i) => i), tone } })
        yield draw('begin', 'Begin with four empty buckets, numbered from 0 to 3.')
        for (const [verb, key, value] of calls) {
          const b = key % buckets.length, bucket = buckets[b], i = bucket.findIndex(([k]) => k === key)
          // The buckets that this call never touches are grey
          const others = buckets.flatMap((q, r) => (r === b ? [] : q.length ? q.map((_, j) => [r, j]) : [[r, 0]])), wrong = bucket.slice(0, i < 0 ? undefined : i)
          const inside = wrong.length === 0 ? (i < 0 ? `Bucket ${b} is empty.` : `The key is in bucket ${b}.`) : `Bucket ${b} is not empty: ${wrong.length === 1 ? `the key ${wrong[0][0]} lies there` : `${wrong.length} other keys lie there`}${i < 0 ? `, but we look for the key ${key}` : `, and behind ${wrong.length === 1 ? 'it' : 'them'} the key ${key}`}.`
          yield draw(['bucket', 'search', i >= 0 ? 'found' : 'missing'], `${verb} ${key}: ${first && key < buckets.length ? `${buckets.length} does not fit into ${key} even once, so all of it is left over: the remainder is ${b}` : `${key} divided by ${buckets.length} has the remainder ${b}`}. ${first ? `So the key itself names the only bucket to look into, number ${b}. It is empty.` : inside}`, { gone: others, bad: wrong.map((_, j) => [b, j]), now: i >= 0 || !bucket.length ? [[b, Math.max(i, 0)]] : [] })
          first = false
          if (verb === 'get') {
            out.push(i < 0 ? -1 : bucket[i][1])
            const quick = !told && i === 0 && size > 2
            told ||= quick
            yield draw('answer', i < 0 ? 'It can be nowhere else, so the answer is -1.' : `The answer is its value, ${bucket[i][1]}.${quick ? ` That took one look, and none at the other ${size - 1} pairs. With 50,000 pairs it would still be about one.` : ''}`, i < 0 ? {} : { good: [[b, i]], gone: quick ? others : [] })
          } else if (verb === 'put') {
            out.push(null)
            if (i >= 0) {
              bucket[i][1] = value
              yield draw('change', `Only the value changes, to ${value}.`, { good: [[b, i]] })
              continue
            }
            bucket.push([key, value])
            size++
            yield draw('add', bucket.length > 1 ? `${bucket.length === 2 ? 'That does no harm, because a bucket is a list. ' : ''}Add ${key} with the value ${value} at its end. ${bucket.length === 2 ? 'Two' : bucket.length} pairs share it now.` : `Put ${key} with the value ${value} in there.`, { good: [[b, bucket.length - 1]] })
            if (size > buckets.length) {
              const old = buckets
              buckets = Array.from({ length: 2 * old.length }, () => [])
              for (const pair of old.flat()) buckets[pair[0] % buckets.length].push(pair)
              yield draw('grow', `${size} pairs are more than ${old.length} buckets, and long buckets are slow to search. Take ${buckets.length} buckets and divide every key by ${buckets.length} to find its new one.`, { kept: buckets.flatMap((q, r) => q.map((_, c) => [r, c])) })
            }
          } else {
            out.push(null)
            if (i < 0) continue
            const last = bucket.pop()
            if (i < bucket.length) bucket[i] = last
            size--
            yield draw('remove', i < bucket.length ? `The last pair of the bucket, ${last[0]} with ${last[1]}, takes its place.` : 'Take the pair out of its bucket. No other bucket is touched.', i < bucket.length ? { good: [[b, i]] } : {})
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class NumberMap:
    def __init__(self):
        self.size = 0                            #@ begin
        self.buckets = [[] for _ in range(4)]    #@ begin

    def put(self, key, value):
        bucket = self.bucket_of(key)
        i = self.place_in(bucket, key)
        if i >= 0:
            bucket[i][1] = value                 #@ change
            return                               #@ change
        bucket.append([key, value])              #@ add
        self.size += 1                           #@ add
        if self.size > len(self.buckets):        #@ grow
            self.grow()                          #@ grow

    def get(self, key):
        bucket = self.bucket_of(key)
        i = self.place_in(bucket, key)
        return bucket[i][1] if i >= 0 else -1    #@ answer

    def remove(self, key):
        bucket = self.bucket_of(key)
        i = self.place_in(bucket, key)
        if i >= 0:
            bucket[i] = bucket[-1]               #@ remove
            bucket.pop()                         #@ remove
            self.size -= 1                       #@ remove

    def bucket_of(self, key):
        return self.buckets[key % len(self.buckets)]   #@ bucket

    def place_in(self, bucket, key):
        for i, pair in enumerate(bucket):        #@ search
            if pair[0] == key:                   #@ search
                return i                         #@ found
        return -1                                #@ missing

    def grow(self):
        old = self.buckets                       #@ grow
        self.buckets = [[] for _ in range(2 * len(old))]   #@ grow
        for bucket in old:                       #@ grow
            for pair in bucket:                  #@ grow
                self.bucket_of(pair[0]).append(pair)   #@ grow
`,
        js: `
class NumberMap {
  constructor() {
    this.size = 0;                               //@ begin
    this.buckets = [[], [], [], []];             //@ begin
  }
  put(key, value) {
    const bucket = this.bucketOf(key);
    const i = this.placeIn(bucket, key);
    if (i >= 0) {
      bucket[i][1] = value;                      //@ change
      return;                                    //@ change
    }
    bucket.push([key, value]);                   //@ add
    this.size++;                                 //@ add
    if (this.size > this.buckets.length) this.grow();   //@ grow
  }
  get(key) {
    const bucket = this.bucketOf(key);
    const i = this.placeIn(bucket, key);
    return i >= 0 ? bucket[i][1] : -1;           //@ answer
  }
  remove(key) {
    const bucket = this.bucketOf(key);
    const i = this.placeIn(bucket, key);
    if (i < 0) return;
    bucket[i] = bucket[bucket.length - 1];       //@ remove
    bucket.pop();                                //@ remove
    this.size--;                                 //@ remove
  }
  bucketOf(key) {
    return this.buckets[key % this.buckets.length];   //@ bucket
  }
  placeIn(bucket, key) {
    for (let i = 0; i < bucket.length; i++) {    //@ search
      if (bucket[i][0] === key) return i;        //@ search found
    }
    return -1;                                   //@ missing
  }
  grow() {
    const old = this.buckets;                    //@ grow
    this.buckets = Array.from({ length: 2 * old.length }, () => []);   //@ grow
    for (const bucket of old) {                  //@ grow
      for (const pair of bucket) this.bucketOf(pair[0]).push(pair);   //@ grow
    }
  }
}
`,
        java: `
import java.util.*;

class NumberMap {
  private int size = 0;                          //@ begin
  private List<List<int[]>> buckets = empty(4);  //@ begin

  void put(int key, int value) {
    List<int[]> bucket = bucketOf(key);
    int i = placeIn(bucket, key);
    if (i >= 0) {
      bucket.get(i)[1] = value;                  //@ change
      return;                                    //@ change
    }
    bucket.add(new int[]{key, value});           //@ add
    size++;                                      //@ add
    if (size > buckets.size()) grow();           //@ grow
  }

  int get(int key) {
    List<int[]> bucket = bucketOf(key);
    int i = placeIn(bucket, key);
    return i >= 0 ? bucket.get(i)[1] : -1;       //@ answer
  }

  void remove(int key) {
    List<int[]> bucket = bucketOf(key);
    int i = placeIn(bucket, key);
    if (i < 0) return;
    bucket.set(i, bucket.get(bucket.size() - 1));   //@ remove
    bucket.remove(bucket.size() - 1);            //@ remove
    size--;                                      //@ remove
  }

  private List<int[]> bucketOf(int key) {
    return buckets.get(key % buckets.size());    //@ bucket
  }

  private int placeIn(List<int[]> bucket, int key) {
    for (int i = 0; i < bucket.size(); i++) {    //@ search
      if (bucket.get(i)[0] == key) return i;     //@ search found
    }
    return -1;                                   //@ missing
  }

  private void grow() {
    List<List<int[]>> old = buckets;             //@ grow
    buckets = empty(2 * old.size());             //@ grow
    for (List<int[]> bucket : old) {             //@ grow
      for (int[] pair : bucket) bucketOf(pair[0]).add(pair);   //@ grow
    }
  }

  private static List<List<int[]>> empty(int count) {
    List<List<int[]>> all = new ArrayList<>();
    for (int i = 0; i < count; i++) all.add(new ArrayList<>(2));
    return all;
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class NumberMap {
  using Bucket = vector<pair<int, int>>;

  int size = 0;                                  //@ begin
  vector<Bucket> buckets = vector<Bucket>(4);    //@ begin

  Bucket& bucketOf(int key) {
    return buckets[key % buckets.size()];        //@ bucket
  }

  auto placeIn(Bucket& bucket, int key) {
    return find_if(bucket.begin(), bucket.end(),   //@ search found missing
                   [&](auto& pair) { return pair.first == key; });   //@ search
  }

  void grow() {
    vector<Bucket> old(2 * buckets.size());      //@ grow
    swap(old, buckets);                          //@ grow
    for (auto& bucket : old) {                   //@ grow
      for (auto& pair : bucket) bucketOf(pair.first).push_back(pair);   //@ grow
    }
  }

 public:
  void put(int key, int value) {
    Bucket& bucket = bucketOf(key);
    auto at = placeIn(bucket, key);
    if (at != bucket.end()) {
      at->second = value;                        //@ change
      return;                                    //@ change
    }
    bucket.push_back({key, value});              //@ add
    size++;                                      //@ add
    if (size > (int)buckets.size()) grow();      //@ grow
  }

  int get(int key) {
    Bucket& bucket = bucketOf(key);
    auto at = placeIn(bucket, key);
    return at != bucket.end() ? at->second : -1;   //@ answer
  }

  void remove(int key) {
    Bucket& bucket = bucketOf(key);
    auto at = placeIn(bucket, key);
    if (at == bucket.end()) return;
    *at = bucket.back();                         //@ remove
    bucket.pop_back();                           //@ remove
    size--;                                      //@ remove
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Doubles the buckets but leaves the pairs where they were',
      js: `
class NumberMap {
  constructor() { this.size = 0; this.buckets = [[], [], [], []]; }
  bucketOf(key) { return this.buckets[key % this.buckets.length]; }
  put(key, value) {
    const pair = this.bucketOf(key).find((p) => p[0] === key);
    if (pair) { pair[1] = value; return; }
    this.bucketOf(key).push([key, value]);
    this.size++;
    if (this.size > this.buckets.length) this.buckets.push(...this.buckets.map(() => []));
  }
  get(key) { return this.bucketOf(key).find((p) => p[0] === key)?.[1] ?? -1; }
  remove(key) {
    const bucket = this.bucketOf(key), i = bucket.findIndex((p) => p[0] === key);
    if (i >= 0) { bucket.splice(i, 1); this.size--; }
  }
}
`,
    },
    {
      name: 'Keeps only one pair in each bucket',
      js: `
class NumberMap {
  constructor() { this.buckets = []; }
  put(key, value) { this.buckets[key % 64] = [key, value]; }
  get(key) { const pair = this.buckets[key % 64]; return pair?.[0] === key ? pair[1] : -1; }
  remove(key) { if (this.buckets[key % 64]?.[0] === key) this.buckets[key % 64] = undefined; }
}
`,
    },
    {
      name: 'Adds a second pair for a key that is already there',
      js: `
class NumberMap {
  constructor() { this.pairs = []; }
  put(key, value) { this.pairs.unshift([key, value]); }
  get(key) { return this.pairs.find((p) => p[0] === key)?.[1] ?? -1; }
  remove(key) { const i = this.pairs.findIndex((p) => p[0] === key); if (i >= 0) this.pairs.splice(i, 1); }
}
`,
    },
    {
      name: 'Takes the value 0 for a missing key',
      js: `
class NumberMap {
  constructor() { this.pairs = []; }
  put(key, value) { const pair = this.pairs.find((p) => p[0] === key); if (pair) pair[1] = value; else this.pairs.push([key, value]); }
  get(key) { return this.pairs.find((p) => p[0] === key)?.[1] || -1; }
  remove(key) { this.pairs = this.pairs.filter((p) => p[0] !== key); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Doubling without moving the pairs', text: 'With 4 buckets the 7 lies in bucket 3. With 8 buckets it is looked for in bucket 7. If it did not move, it seems to be gone.', wrong: 'Doubles the buckets but leaves the pairs where they were', shows: { calls: [['put', 3, 30], ['put', 7, 70], ['put', 12, 5], ['put', 10, 1], ['put', 5, 9], ['get', 7]] } },
    { title: 'One pair for each bucket', text: 'Two different keys can leave the same remainder. If the second one overwrites the first, a pair is lost. Even with 64 buckets the keys 1 and 65 meet.', wrong: 'Keeps only one pair in each bucket', shows: { calls: [['put', 1, 10], ['put', 65, 20], ['get', 1]] } },
    { title: 'Adding without looking first', text: 'Then a key can stand there twice. Added at the end, the new pair is never found, because the old one comes first. Added at the front, reading works, but after `remove` the old value is back.', wrong: 'Adds a second pair for a key that is already there', shows: { calls: [['put', 6, 1], ['put', 6, 2], ['remove', 6], ['get', 6]] } },
    { title: 'Removing without having found anything', text: 'If the key is not there, `remove` has to stop before it touches the bucket. Otherwise the last pair in it disappears, which belongs to another key.' },
    { title: 'Mixing up 0 and nothing', text: 'In JavaScript and Python 0 counts as false. A test such as `value || -1` makes a missing key out of a pair with the value 0. Ask whether the pair was found, not what its value is.', wrong: 'Takes the value 0 for a missing key', shows: { calls: [['put', 8, 0], ['get', 8]] } },
  ],
  questions: [
    { q: 'Doubling moves all pairs. Why is that not slow?', a: 'Because it gets rarer each time. After a doubling at 1,000 pairs, 1,000 new ones have to come before the next. Added up over all doublings, that is about two moves for each pair at most. A single `put` can still take long.' },
    { q: 'Why double, and not add ten buckets each time?', a: 'With ten more each time, all pairs would move again after every ten new ones. For 100,000 pairs that adds up to 500 million moves.' },
    { q: 'What if a key can be negative?', a: 'Look up what the remainder does in your language. -3 divided by 4 leaves 1 in Python, but -3 in JavaScript, Java and C++, and there is no bucket with that number. There you add the number of buckets if the remainder is below 0.' },
    { q: 'How does a text become a key?', a: 'Its letters are turned into one number, for example like this: begin with 0, and for each letter multiply by 31, add the code of the letter and take the remainder by the number of buckets. That number is called a hash, and it only names the bucket. “Aa” and “BB” get the same one, so the pair keeps the text itself, and the search compares texts.' },
    { q: 'Do there have to be lists in the buckets?', a: 'No. The other way is one pair for each place, and if a place is taken, the next free one is used. It is called open addressing. It saves memory, but `remove` has to leave a mark, or later searches stop too early. And double before the last free place is gone, or a search may never end. A place with a mark does not count as free.' },
    { q: 'What if all keys end up in the same bucket?', a: 'Then the map is one long list again and as slow as the first way. It can happen by bad luck, or because somebody picks the keys on purpose. That is why many languages mix the bits of a key first, and some add a secret number.' },
  ],
  related: ['pair-with-given-sum', 'store-that-forgets-what-was-used-longest-ago', 'stack-that-knows-its-minimum'],
}
