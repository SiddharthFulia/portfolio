const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const LEVELS = 17
/** The coin of the code: the same seed gives the same heights, so the picture shows what the code does. */
const coins = (seed = 2083) => () => {
  let height = 1
  const toss = () => { seed = seed * 48271 % 2147483647; return seed % 2 === 1 }
  while (height < LEVELS && toss()) height++
  return height
}
const ask = (verb, x) => (verb === 'atLeast' ? `First number from ${x} on` : verb === 'has' ? `Is ${x} there?` : verb === 'add' ? `Add ${x}` : `Remove ${x}`)

export default {
  rank: 9016,
  title: 'List in levels',
  known: ['Skip list'],
  also: ['design a skiplist', 'sorted set with linked lists', 'ordered set with coin flips'],
  level: 'hard',
  sections: ['design', 'search-trees'],
  parts: { 'linked-lists': 'lists-inside-structures', design: 'ordered-sets' },
  tags: ['linked list', 'randomness', 'design', 'binary search'],
  topics: ['linked-lists', 'searching'],
  about: 'Keep numbers sorted in linked lists that lie above each other, and find, add and remove them in few steps.',

  task: [
    'A railway line has many stations. The slow train stops everywhere, a faster one at about every second station, the next one at every fourth, and so on. Whoever travels far takes the fastest train first and changes down. Build a store for numbers that works in the same way, out of linked lists only.',
    'The class `LevelList` starts empty. `add(x)` puts a number in and returns `true`, or returns `false` if it is there already. `remove(x)` takes it out and returns `true`, or returns `false` if it is not there. `has(x)` says whether it is there. `atLeast(x)` returns the smallest number in the store that is not smaller than `x`, or -1 if there is none.',
    'Each call should need about log n steps on average, in whatever order the numbers come.',
  ],
  call: {
    kind: 'class',
    name: 'LevelList',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 1000000000, least: 1, upTo: 90000, most: 14 } },
    does: {
      add: { takes: { x: 'int' }, gives: 'bool' },
      remove: { takes: { x: 'int' }, gives: 'bool' },
      has: { takes: { x: 'int' }, gives: 'bool' },
      atLeast: { takes: { x: 'int' }, gives: 'int' },
    },
  },
  examples: [
    { in: { calls: [['add', 20], ['add', 50], ['add', 35], ['add', 8], ['add', 35], ['has', 50], ['atLeast', 36], ['remove', 35], ['atLeast', 21]] }, out: [true, true, true, true, false, true, 50, true, 50], why: 'The second 35 is not put in again. The first number from 36 on is 50. When 35 is removed it is gone at once, so the first number from 21 on is 50 as well.' },
    { in: { calls: [['atLeast', 1], ['add', 7], ['atLeast', 7], ['atLeast', 8], ['remove', 9]] }, out: [-1, true, 7, -1, false], why: 'The store is empty at first. 7 is not smaller than 7, so it counts. Nothing from 8 on is there, and a 9 cannot be removed.' },
  ],
  limits: [
    { is: 'Up to 90,000 calls', so: 'In a single sorted list a search walks past tens of thousands of numbers. That makes billions of steps.' },
    { is: 'Each number between 1 and 1,000,000,000', so: 'A list with one place for every possible number is out of the question. -1 is free as an answer for “none”.' },
  ],
  hints: [
    'In one sorted list you have to walk past everybody. What if a second list above it held only every second number?',
    'Keeping exactly every second one is hard when numbers come and go. It is enough if it is about half of them. How could a new number decide on its own how high it goes?',
    'Throw a coin: as long as it shows heads, the number goes up one level. While you search, write down for each level the last node before the gap. Only these arrows change when a number comes or goes.',
  ],
  asks: {
    views: { store: { type: 'row', label: 'what is in the store', index: false }, answers: { type: 'row', label: 'answers', index: false } },
    *steps() {
      const draw = (say, store, answers, tone = {}, mark = {}) => ({ say, store: { cells: store, ids: store.map((x) => `n${x}`), tone }, answers: { cells: answers, tone: mark } })
      const yes = 'yes', no = 'no'
      yield draw('Four numbers come: 20, 50, 35 and 8. Each add answers yes, and the store is sorted at any time.', [8, 20, 35, 50], [yes, yes, yes, yes], { good: [0, 1, 2, 3] })
      yield draw('Another 35 is to be added. It is there already, so nothing changes and the answer is no.', [8, 20, 35, 50], [yes, yes, yes, yes, no], { bad: [2] }, { bad: [4] })
      yield draw('Is 50 there? Yes.', [8, 20, 35, 50], [yes, yes, yes, yes, no, yes], { good: [3] }, { good: [5] })
      yield draw('Which is the first number from 36 on? 35 is closer, but it is smaller than 36. So it is 50.', [8, 20, 35, 50], [yes, yes, yes, yes, no, yes, 50], { bad: [2], good: [3] }, { good: [6] })
      yield draw('35 is removed.', [8, 20, 50], [yes, yes, yes, yes, no, yes, 50, yes], {}, { good: [7] })
      yield draw('From 21 on the first number is 50 now.', [8, 20, 50], [yes, yes, yes, yes, no, yes, 50, yes, 50], { good: [2] }, { good: [8] })
    },
  },
  hidden: [
    { name: 'Nothing to take out', in: { calls: [['remove', 5]] }, breaks: 'Following an arrow that leads nowhere. The store is empty, and removing a number that is not there has to answer `false`.', catches: ['Says true when nothing was there to remove'] },
    { name: 'Emptied again', in: { calls: [['add', 5], ['remove', 5], ['has', 5], ['atLeast', 5], ['remove', 5]] }, breaks: 'Reading the node behind the gap without asking whether there is one. After the only number has left, every question is a question to an empty store.', catches: ['Says true when nothing was there to remove'] },
    { name: 'Twice in, once out', in: { calls: [['add', 7], ['add', 7], ['remove', 7], ['has', 7]] }, breaks: 'Putting an equal number in once more. After one removal a second 7 would still be there.', catches: ['Puts equal numbers in twice'] },
    { name: 'Smaller every time', in: { calls: [['add', 9], ['add', 6], ['add', 3], ['atLeast', 1], ['remove', 3], ['atLeast', 1]] }, breaks: 'Code without a start node in front of the smallest number. Each new number becomes the first one here, and then the first one leaves.' },
    { name: 'The number itself counts', in: { calls: [['add', 4], ['atLeast', 4], ['atLeast', 5]] }, breaks: 'Walking on while the next number is smaller **or equal**. Then the search for 4 runs past the 4 itself.', catches: ['Looks for a larger number instead of one from x on'] },
    { name: 'Closer on the other side', in: { calls: [['add', 10], ['add', 20], ['atLeast', 11], ['atLeast', 19]] }, breaks: 'Answering with the nearest number. To 11 that is the 10, but it is too small. Only numbers from 11 on count.', catches: ['Answers with the nearest number'] },
    { name: 'A high one goes, others come', in: { calls: [['add', 20], ['add', 60], ['remove', 20], ['add', 30], ['atLeast', 10], ['has', 30]] }, breaks: 'Untying a number on the lowest level only. If the 20 was raised, an upper level still leads to it, and the 30 is tied behind a node that has left.', catches: ['Unties only the lowest level'] },
    { name: 'The last one goes, a larger one comes', in: { calls: [['add', 50], ['add', 10], ['remove', 50], ['add', 70], ['atLeast', 20], ['has', 50]] }, breaks: 'Arrows of the upper levels that stay. If the 50 was raised, the 70 is tied in behind it, and a search along the lowest level never gets there.', catches: ['Unties only the lowest level'] },
    { name: 'The smallest and the largest', in: { calls: [['add', 1000000000], ['add', 1], ['atLeast', 1], ['atLeast', 2], ['atLeast', 1000000000], ['remove', 1000000000], ['atLeast', 2]] }, breaks: 'A start node with the value 1, or an end node with the value 1,000,000,000. Both are ordinary numbers of this store.' },
    { name: 'Largest size, always to the far end', size: 90000, make: 'worst', breaks: 'Walking through one list. 67,500 numbers are in it, and the largest one is asked for 22,500 times: 1.5 billion steps.', catches: ['one-list'] },
    { name: 'Largest size, in rising order', size: 90000, make: (r, n) => ({ calls: range(0, n).map((i) => (i < n >> 1 ? ['add', 3 * i + 3] : i % 2 ? ['has', 3 * r.int(1, n >> 1)] : ['atLeast', 3 * r.int(1, n >> 1) - 1])) }), breaks: 'A search tree without balance, or one list. Sorted numbers turn both into a chain of 45,000, and every search walks along it.', catches: ['one-list'] },
    { name: 'Largest size, by chance', size: 90000, make: 'random', breaks: 'One list again, and every arrow that is forgotten when a number leaves: thousands are removed here while others come.', catches: ['one-list', 'Unties only the lowest level', 'Puts equal numbers in twice', 'Looks for a larger number instead of one from x on'] },
  ],
  random(r, n = r.int(1, 14)) {
    const small = n <= 14, top = 12, seen = []
    const calls = r.list(n, (i) => {
      const verb = r.pick(small ? ['add', 'add', 'add', 'remove', 'has', 'atLeast'] : ['add', 'add', 'add', 'add', 'remove', 'remove', 'has', 'atLeast', 'atLeast'])
      const old = seen.length && r.chance(verb === 'add' ? 0.15 : 0.7), x = old ? r.pick(seen) : small ? r.int(1, top) : Math.floor((700000000 * i) / n) + r.int(1, 300000000)
      if (verb === 'add') seen.push(x)
      return [verb, x]
    })
    return { calls }
  },
  worst: (n) => ({ calls: range(0, n).map((i) => (4 * i < 3 * n ? ['add', 2 * i + 2] : ['has', 2 * Math.ceil((3 * n) / 4)])) }),

  approaches: [
    {
      id: 'one-list',
      name: 'One sorted linked list',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Every call walks from the start to the place of `x`, past half of the numbers on average. With 45,000 numbers and 45,000 questions that can be 2 billion steps.',
      idea: 'Keep the numbers in one sorted list with a start node in front. Every call walks along until the next number is not smaller than `x`. There is the gap: a new number is tied in here, a number to be removed is skipped, and the node behind the gap is the answer to `atLeast`.',
      right: 'The list is sorted, so all numbers before the gap are smaller than `x` and all behind it are not. The first one behind it is therefore the smallest that counts, and if `x` is in the store at all, it is this one.',
      use: 'For a few hundred numbers. It also is the lowest level of the faster way.',
      views: { list: { type: 'list', label: 'the list, S is the start' } },
      *steps({ calls }) {
        let store = []
        const out = []
        const view = (tone = {}, at = {}) => ({ cells: ['S', ...store], tone, at })
        yield { at: 'begin', say: 'The list is empty. Only the start node is there.', vars: {}, list: view() }
        for (const [verb, x] of calls) {
          const k = store.filter((y) => y < x).length, there = store[k] === x
          const walk = range(0, k + 1)
          if (verb === 'atLeast' || verb === 'has') {
            out.push(verb === 'has' ? there : store[k] ?? -1)
            yield { at: ['walk', verb === 'has' ? 'has' : 'look'], say: `${ask(verb, x)}${verb === 'has' ? '' : ':'} ${k ? `Walk past ${k} ${k === 1 ? 'number' : 'numbers'}.` : 'No number is smaller.'} ${k < store.length ? `Then comes ${store[k]}.` : 'Nothing comes after that.'} The answer is ${verb === 'has' ? (there ? 'yes' : 'no') : store[k] ?? -1}.`, vars: { x }, list: view({ kept: walk, ...(k < store.length ? { [verb === 'has' && !there ? 'bad' : 'good']: [k + 1] } : {}) }, { node: k }) }
          } else if (verb === 'add') {
            out.push(!there)
            if (!there) store = [...store.slice(0, k), x, ...store.slice(k)]
            yield { at: ['walk', there ? 'twice' : 'tie'], say: there ? `${ask(verb, x)}: ${x} is there already. Change nothing and answer no.` : `${ask(verb, x)}: ${k ? `walk past ${k} ${k === 1 ? 'number' : 'numbers'} and` : 'no number is smaller, so'} tie it in behind ${k ? store[k - 1] : 'the start'}.`, vars: { x }, list: view({ kept: walk, [there ? 'bad' : 'good']: [k + 1] }, { node: k }) }
          } else {
            out.push(there)
            if (there) store = store.filter((y) => y !== x)
            yield { at: ['walk', there ? 'skip' : 'missing'], say: there ? `${ask(verb, x)}: walk to ${k ? store[k - 1] : 'the start'} and let it lead past the ${x}.` : `${ask(verb, x)}: it is not there. The answer is no.`, vars: { x }, list: view({ kept: walk }, { node: k }) }
          }
        }
        yield { at: [], say: 'All calls are answered.', vars: {}, list: view() }
        return out
      },
      code: {
        python: `
class Node:
    def __init__(self, value, after):
        self.value = value
        self.next = after

class LevelList:
    def __init__(self):
        self.start = Node(0, None)                     #@ begin

    def before(self, x):
        node = self.start                              #@ walk
        while node.next and node.next.value < x:       #@ walk
            node = node.next                           #@ walk
        return node                                    #@ walk

    def at_least(self, x):
        found = self.before(x).next                    #@ look
        return found.value if found else -1            #@ look

    def has(self, x):
        return self.at_least(x) == x                    #@ has

    def add(self, x):
        node = self.before(x)
        if node.next and node.next.value == x:         #@ twice
            return False                               #@ twice
        node.next = Node(x, node.next)                 #@ tie
        return True                                    #@ tie

    def remove(self, x):
        node = self.before(x)
        if not node.next or node.next.value != x:      #@ missing
            return False                               #@ missing
        node.next = node.next.next                     #@ skip
        return True                                    #@ skip
`,
        js: `
class LevelList {
  constructor() {
    this.start = { value: 0, next: null };             //@ begin
  }
  before(x) {
    let node = this.start;                             //@ walk
    while (node.next && node.next.value < x) node = node.next;   //@ walk
    return node;                                       //@ walk
  }
  atLeast(x) {
    const found = this.before(x).next;                 //@ look
    return found ? found.value : -1;                   //@ look
  }
  has(x) {
    return this.atLeast(x) === x;                      //@ has
  }
  add(x) {
    const node = this.before(x);
    if (node.next && node.next.value === x) return false;   //@ twice
    node.next = { value: x, next: node.next };         //@ tie
    return true;                                       //@ tie
  }
  remove(x) {
    const node = this.before(x);
    if (!node.next || node.next.value !== x) return false;   //@ missing
    node.next = node.next.next;                        //@ skip
    return true;                                       //@ skip
  }
}
`,
        java: `
class LevelList {
  private static class Node {
    int value;
    Node next;
    Node(int value, Node next) { this.value = value; this.next = next; }
  }

  private final Node start = new Node(0, null);        //@ begin

  private Node before(int x) {
    Node node = start;                                 //@ walk
    while (node.next != null && node.next.value < x) node = node.next;   //@ walk
    return node;                                       //@ walk
  }

  int atLeast(int x) {
    Node found = before(x).next;                       //@ look
    return found == null ? -1 : found.value;           //@ look
  }

  boolean has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  boolean add(int x) {
    Node node = before(x);
    if (node.next != null && node.next.value == x) return false;   //@ twice
    node.next = new Node(x, node.next);                //@ tie
    return true;                                       //@ tie
  }

  boolean remove(int x) {
    Node node = before(x);
    if (node.next == null || node.next.value != x) return false;   //@ missing
    node.next = node.next.next;                        //@ skip
    return true;                                       //@ skip
  }
}
`,
        cpp: `
class LevelList {
  struct Node {
    int value;
    Node* next;
  };
  Node* start = new Node{0, nullptr};                  //@ begin

  Node* before(int x) {
    Node* node = start;                                //@ walk
    while (node->next && node->next->value < x) node = node->next;   //@ walk
    return node;                                       //@ walk
  }

 public:
  int atLeast(int x) {
    Node* found = before(x)->next;                     //@ look
    return found ? found->value : -1;                  //@ look
  }

  bool has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  bool add(int x) {
    Node* node = before(x);
    if (node->next && node->next->value == x) return false;   //@ twice
    node->next = new Node{x, node->next};              //@ tie
    return true;                                       //@ tie
  }

  bool remove(int x) {
    Node* node = before(x);
    Node* gone = node->next;
    if (!gone || gone->value != x) return false;       //@ missing
    node->next = gone->next;                           //@ skip
    delete gone;                                       //@ skip
    return true;                                       //@ skip
  }
};
`,
      },
    },
    {
      id: 'sorted-array',
      name: 'Sorted array with binary search',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Each search takes at most 16 looks for 45,000 numbers, but adding or removing one moves all numbers behind it. Moving is done in one go by the machine, so 90,000 calls still pass.',
      idea: 'Keep the numbers in a sorted array without gaps. Halving finds the first place whose number is not smaller than `x`: look at the middle, throw away one half, and go on. `has` and `atLeast` read this place, `add` puts `x` in there and `remove` takes it out. This way needs no linked list, and that is its weak point: everything behind the place has to move.',
      right: 'The array stays sorted, because a number is always put in at the first place that is not smaller. So in every half thrown away all numbers are on the wrong side of `x`, and the place that is left is the gap where `x` belongs.',
      use: 'When numbers are added rarely and asked for often, or as a check. With millions of numbers the moving becomes too slow.',
      views: { row: { type: 'row', label: 'sorted array' } },
      *steps({ calls }) {
        let store = []
        const out = []
        const view = (tone = {}, at = {}) => ({ cells: [...store], ids: store.map((x) => `n${x}`), tone, at })
        yield { at: 'begin', say: 'The array is empty.', vars: {}, row: view() }
        for (const [verb, x] of calls) {
          const looks = []
          let low = 0, high = store.length
          while (low < high) {
            const middle = (low + high) >> 1
            looks.push(store[middle])
            if (store[middle] < x) low = middle + 1
            else high = middle
          }
          const there = store[low] === x, size = store.length
          const how = looks.length ? `look at ${looks.length > 1 ? `${looks.slice(0, -1).join(', ')} and ${looks[looks.length - 1]}` : looks[0]}` : 'nothing to look at'
          const at = low < size ? `place ${low}, counted from 0,` : 'the end'
          if (verb === 'atLeast' || verb === 'has') {
            out.push(verb === 'has' ? there : store[low] ?? -1)
            yield { at: ['find', verb === 'has' ? 'has' : 'look'], say: `${ask(verb, x)}${verb === 'has' ? ' ' : ': '}${verb === 'has' ? how[0].toUpperCase() + how.slice(1) : how}. That leads to ${at.replace(/,$/, '')}. The answer is ${verb === 'has' ? (there ? 'yes' : 'no') : store[low] ?? -1}.`, vars: { x, place: low }, row: view({ kept: looks.map((y) => store.indexOf(y)), ...(low < size ? { [verb === 'has' && !there ? 'bad' : 'good']: [low] } : {}) }, low < size ? { place: low } : {}) }
          } else if (verb === 'add') {
            out.push(!there)
            if (!there) store = [...store.slice(0, low), x, ...store.slice(low)]
            const moved = size - low
            yield { at: ['find', there ? 'twice' : 'put'], say: there ? `${ask(verb, x)}: ${how}. It is there already, so the answer is no.` : `${ask(verb, x)}: ${how}. It belongs at ${at.replace(/,$/, '')}, and ${moved === 0 ? 'nobody has to move' : `${moved} ${moved === 1 ? 'number moves' : 'numbers move'} up`}.`, vars: { x, place: low }, row: view({ [there ? 'bad' : 'good']: [low], ...(there ? {} : { now: range(low + 1, size + 1) }) }, { place: low }) }
          } else {
            out.push(there)
            if (there) store = store.filter((y) => y !== x)
            const moved = store.length - low
            yield { at: ['find', there ? 'out' : 'missing'], say: there ? `${ask(verb, x)}: ${how}. It is taken out at ${at.replace(/,$/, '')}, and ${moved === 0 ? 'nobody has to move' : `${moved} ${moved === 1 ? 'number moves' : 'numbers move'} down`}.` : `${ask(verb, x)}: ${how}. It is not there, so the answer is no.`, vars: { x, place: low }, row: view(there ? { now: range(low, store.length) } : {}) }
          }
        }
        yield { at: [], say: 'All calls are answered.', vars: {}, row: view() }
        return out
      },
      code: {
        python: `
from bisect import bisect_left

class LevelList:
    def __init__(self):
        self.row = []                                  #@ begin

    def place(self, x):
        return bisect_left(self.row, x)                #@ find

    def at_least(self, x):
        place = self.place(x)
        return self.row[place] if place < len(self.row) else -1   #@ look

    def has(self, x):
        return self.at_least(x) == x                    #@ has

    def add(self, x):
        place = self.place(x)
        if place < len(self.row) and self.row[place] == x:   #@ twice
            return False                               #@ twice
        self.row.insert(place, x)                      #@ put
        return True                                    #@ put

    def remove(self, x):
        place = self.place(x)
        if place == len(self.row) or self.row[place] != x:   #@ missing
            return False                               #@ missing
        self.row.pop(place)                            #@ out
        return True                                    #@ out
`,
        js: `
class LevelList {
  constructor() {
    this.row = [];                                     //@ begin
  }
  place(x) {
    let low = 0, high = this.row.length;               //@ find
    while (low < high) {                               //@ find
      const middle = (low + high) >> 1;                //@ find
      if (this.row[middle] < x) low = middle + 1;      //@ find
      else high = middle;                              //@ find
    }
    return low;                                        //@ find
  }
  atLeast(x) {
    return this.row[this.place(x)] ?? -1;              //@ look
  }
  has(x) {
    return this.atLeast(x) === x;                      //@ has
  }
  add(x) {
    const place = this.place(x);
    if (this.row[place] === x) return false;           //@ twice
    this.row.splice(place, 0, x);                      //@ put
    return true;                                       //@ put
  }
  remove(x) {
    const place = this.place(x);
    if (this.row[place] !== x) return false;           //@ missing
    this.row.splice(place, 1);                         //@ out
    return true;                                       //@ out
  }
}
`,
        java: `
import java.util.*;

class LevelList {
  private final List<Integer> row = new ArrayList<>(); //@ begin

  private int place(int x) {
    int low = 0, high = row.size();                    //@ find
    while (low < high) {                               //@ find
      int middle = (low + high) / 2;                   //@ find
      if (row.get(middle) < x) low = middle + 1;       //@ find
      else high = middle;                              //@ find
    }
    return low;                                        //@ find
  }

  int atLeast(int x) {
    int place = place(x);
    return place < row.size() ? row.get(place) : -1;   //@ look
  }

  boolean has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  boolean add(int x) {
    int place = place(x);
    if (place < row.size() && row.get(place) == x) return false;    //@ twice
    row.add(place, x);                                 //@ put
    return true;                                       //@ put
  }

  boolean remove(int x) {
    int place = place(x);
    if (place == row.size() || row.get(place) != x) return false;   //@ missing
    row.remove(place);                                 //@ out
    return true;                                       //@ out
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class LevelList {
  vector<int> row;                                     //@ begin

  vector<int>::iterator place(int x) {
    return lower_bound(row.begin(), row.end(), x);     //@ find
  }

 public:
  int atLeast(int x) {
    auto at = place(x);
    return at == row.end() ? -1 : *at;                 //@ look
  }

  bool has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  bool add(int x) {
    auto at = place(x);
    if (at != row.end() && *at == x) return false;     //@ twice
    row.insert(at, x);                                 //@ put
    return true;                                       //@ put
  }

  bool remove(int x) {
    auto at = place(x);
    if (at == row.end() || *at != x) return false;     //@ missing
    row.erase(at);                                     //@ out
    return true;                                       //@ out
  }
};
`,
      },
    },
    {
      id: 'coins-and-levels',
      name: 'Levels decided by a coin',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'On average over the coins, for n calls in total. On each of about log n levels a search goes only 1 or 2 steps to the right. Half of the numbers have one arrow, a quarter two, an eighth three: 2 arrows each on average.',
      idea: [
        'Lay several sorted lists above each other. All numbers are on the lowest level, about half of them on the next, about a quarter on the third. A search begins at the top, goes right as long as the next number is smaller than `x`, and then one level down. The upper levels take it across the store in long steps.',
        'To hold exactly every second number would mean rebuilding with each `add`. So let chance decide: throw a coin for each new number, and raise it by one level for each time heads comes in a row. Nobody else has to change his height.',
        'On each level the search ends at the last node before the gap. Write these nodes down. A new number is tied in behind them, on as many levels as it is high, and a number that leaves is untied from them in the same way.',
      ],
      right: 'The answers never depend on the coins. The lowest level holds all numbers in order, and a step to the right is only made onto a number smaller than `x`, so the search always ends directly before the gap. The coins decide only about the time. Look at the way backwards from the gap: at each node the coin once decided whether it goes on upwards, so about every second step back leads one level up. With 50,000 numbers there are about 16 levels, which makes some 30 steps.',
      use: 'When a sorted store changes all the time and you want the speed of a balanced tree without its turning rules. Databases keep their newest entries in such lists.',
      views: { table: { type: 'grid', label: 'levels, S is the start' } },
      *steps({ calls }) {
        const tossed = coins(), heights = new Map(), out = []
        let store = []
        // The highest level that is ever used in this run decides how many rows are drawn.
        const trial = coins(), seen = new Map()
        let top = 1
        for (const [verb, x] of calls) {
          if (verb === 'add' && !seen.has(x)) { seen.set(x, trial()); top = Math.max(top, seen.get(x)) }
          if (verb === 'remove') seen.delete(x)
        }
        const grid = ({ hops = [], tone = {} } = {}) => {
          const rows = range(0, top).map((r) => ['S', ...store.map((x) => (heights.get(x) >= top - r ? x : ''))])
          const empty = rows.flatMap((cells, r) => cells.flatMap((x, c) => (x === '' ? [[r, c]] : [])))
          return { rows, left: range(0, top).map((r) => `level ${top - r}`), tone: { gone: empty, ...tone }, ...(hops.length ? { arrows: hops } : {}) }
        }
        const column = (x) => store.indexOf(x) + 1
        // Walks like the code: for each level the last column before the gap.
        const walk = (x) => {
          let c = 0
          const last = [], hops = [], rights = []
          for (let level = top; level >= 1; level--) {
            const r = top - level
            for (;;) {
              const next = range(c + 1, store.length + 1).find((k) => heights.get(store[k - 1]) >= level)
              if (next === undefined || store[next - 1] >= x) break
              hops.push([[r, c], [r, next]])
              rights.push([store[next - 1], level])
              c = next
            }
            last.push([r, c])
            if (level > 1) hops.push([[r, c], [r + 1, c]])
          }
          return { last, hops, rights, gap: c }
        }
        const way = (rights) => (!rights.length ? 'no step to the right is possible' : rights.length > 3 ? `${rights.length} steps to the right` : rights.map(([x, level]) => `to ${x} on level ${level}`).join(', '))
        yield { at: 'begin', say: `Only the start node S is there. It stands on all levels${top < LEVELS ? `, and ${top === 1 ? 'one of them is' : `${top} of them are`} drawn here` : ''}.`, vars: {}, table: grid() }
        for (const [verb, x] of calls) {
          const { last, hops, rights, gap } = walk(x), behind = store[gap], there = behind === x
          const moved = rights.length ? ['walk', 'right'] : ['walk']
          if (verb === 'atLeast' || verb === 'has') {
            out.push(verb === 'has' ? there : behind ?? -1)
            yield { at: [...moved, verb === 'has' ? 'has' : 'look'], say: `${ask(verb, x)}${verb === 'has' ? ' From the top:' : ': from the top,'} ${way(rights)}. ${behind === undefined ? 'Nothing comes behind that' : `Behind that comes ${behind}`}, so the answer is ${verb === 'has' ? (there ? 'yes' : 'no') : behind ?? -1}.`, vars: { x }, table: grid({ hops, tone: { kept: last, ...(behind === undefined ? {} : { [verb === 'has' && !there ? 'bad' : 'good']: [[top - 1, gap + 1]] }) } }) }
          } else if (verb === 'add') {
            out.push(!there)
            if (there) {
              yield { at: [...moved, 'twice'], say: `${ask(verb, x)}: from the top, ${way(rights)}. Behind that stands ${x} already, so the answer is no.`, vars: { x }, table: grid({ hops, tone: { kept: last, bad: [[top - 1, gap + 1]] } }) }
              continue
            }
            if (store.length) yield { at: moved, say: `${ask(verb, x)}: from the top, ${way(rights)}. The marked nodes are the last ones before the gap.`, vars: { x }, table: grid({ hops, tone: { kept: last } }) }
            const height = tossed()
            heights.set(x, height)
            store = [...store.slice(0, gap), x, ...store.slice(gap)]
            const heads = height - 1
            yield { at: [...(store.length === 1 ? ['walk'] : []), 'coin', 'tie'], say: `${store.length === 1 ? `${ask(verb, x)}: the store is empty. ` : ''}The coin shows ${heads ? `heads ${heads === 1 ? 'once' : `${heads} times`}, then tails` : 'tails at once'}. So ${x} gets ${height === 1 ? 'one level' : `${height} levels`} and is tied in there.`, vars: { x, height }, table: grid({ tone: { good: range(0, height).map((k) => [top - 1 - k, column(x)]), kept: last.slice(-height).map(([r, c]) => [r, c]) } }) }
          } else {
            out.push(there)
            if (!there) {
              yield { at: [...moved, 'missing'], say: `${ask(verb, x)}: from the top, ${way(rights)}. ${x} does not stand behind that, so the answer is no.`, vars: { x }, table: grid({ hops, tone: { kept: last } }) }
              continue
            }
            const height = heights.get(x)
            yield { at: moved, say: `${ask(verb, x)}: from the top, ${way(rights)}. The marked nodes are the last ones before it.`, vars: { x }, table: grid({ hops, tone: { kept: last, bad: range(0, height).map((k) => [top - 1 - k, gap + 1]) } }) }
            store = store.filter((y) => y !== x)
            heights.delete(x)
            yield { at: 'untie', say: `${x} stood on ${height === 1 ? 'one level' : `${height} levels`}. On ${height === 1 ? 'it the marked node leads' : 'each of them the marked node leads'} past it now.`, vars: { x }, table: grid({ tone: { kept: last.slice(-height) } }) }
          }
        }
        yield { at: [], say: 'All calls are answered.', vars: {}, table: grid() }
        return out
      },
      code: {
        python: `
class Node:
    def __init__(self, value, height):
        self.value = value
        self.next = [None] * height

class LevelList:
    def __init__(self):
        self.start, self.seed = Node(0, 17), 2083      #@ begin

    def height(self):
        height = 1                                     #@ coin
        while height < 17:                             #@ coin
            self.seed = self.seed * 48271 % 2147483647 #@ coin
            if self.seed % 2 == 0:                     #@ coin
                break
            height += 1
        return height                                  #@ coin

    def path(self, x):
        path, node = [None] * 17, self.start           #@ walk
        for level in range(16, -1, -1):                #@ walk
            after = node.next[level]                   #@ walk
            while after and after.value < x:           #@ walk
                node, after = after, after.next[level] #@ right
            path[level] = node                         #@ walk
        return path                                    #@ walk

    def at_least(self, x):
        found = self.path(x)[0].next[0]                #@ look
        return found.value if found else -1            #@ look

    def has(self, x):
        return self.at_least(x) == x                    #@ has

    def add(self, x):
        path = self.path(x)
        found = path[0].next[0]
        if found and found.value == x:                 #@ twice
            return False                               #@ twice
        node = Node(x, self.height())                  #@ coin
        for level in range(len(node.next)):            #@ tie
            node.next[level] = path[level].next[level] #@ tie
            path[level].next[level] = node             #@ tie
        return True                                    #@ tie

    def remove(self, x):
        path = self.path(x)
        node = path[0].next[0]
        if not node or node.value != x:                #@ missing
            return False                               #@ missing
        for level in range(len(node.next)):            #@ untie
            path[level].next[level] = node.next[level] #@ untie
        return True                                    #@ untie
`,
        js: `
class LevelList {
  constructor() {
    this.start = { value: 0, next: Array(17).fill(null) };   //@ begin
    this.seed = 2083;                                  //@ begin
  }
  height() {
    let height = 1;                                    //@ coin
    while (height < 17) {                              //@ coin
      this.seed = this.seed * 48271 % 2147483647;      //@ coin
      if (this.seed % 2 === 0) break;                  //@ coin
      height++;
    }
    return height;                                     //@ coin
  }
  path(x) {
    const path = Array(17);                            //@ walk
    let node = this.start;                             //@ walk
    for (let level = 16; level >= 0; level--) {        //@ walk
      let after = node.next[level];                    //@ walk
      while (after && after.value < x) {               //@ walk
        node = after;                                  //@ right
        after = node.next[level];                      //@ right
      }
      path[level] = node;                              //@ walk
    }
    return path;                                       //@ walk
  }
  atLeast(x) {
    const found = this.path(x)[0].next[0];             //@ look
    return found ? found.value : -1;                   //@ look
  }
  has(x) {
    return this.atLeast(x) === x;                      //@ has
  }
  add(x) {
    const path = this.path(x), found = path[0].next[0];
    if (found && found.value === x) return false;      //@ twice
    const node = { value: x, next: Array(this.height()).fill(null) };   //@ coin
    for (let level = 0; level < node.next.length; level++) {   //@ tie
      node.next[level] = path[level].next[level];      //@ tie
      path[level].next[level] = node;                  //@ tie
    }
    return true;                                       //@ tie
  }
  remove(x) {
    const path = this.path(x), node = path[0].next[0];
    if (!node || node.value !== x) return false;       //@ missing
    for (let level = 0; level < node.next.length; level++) {   //@ untie
      path[level].next[level] = node.next[level];      //@ untie
    }
    return true;                                       //@ untie
  }
}
`,
        java: `
class LevelList {
  private static class Node {
    final int value;
    final Node[] next;
    Node(int value, int height) { this.value = value; next = new Node[height]; }
  }

  private final Node start = new Node(0, 17);          //@ begin
  private long seed = 2083;                            //@ begin

  private int height() {
    int height = 1;                                    //@ coin
    while (height < 17) {                              //@ coin
      seed = seed * 48271 % 2147483647;                //@ coin
      if (seed % 2 == 0) break;                        //@ coin
      height++;
    }
    return height;                                     //@ coin
  }

  private Node[] path(int x) {
    Node[] path = new Node[17];                        //@ walk
    Node node = start;                                 //@ walk
    for (int level = 16; level >= 0; level--) {        //@ walk
      Node after = node.next[level];                   //@ walk
      while (after != null && after.value < x) {       //@ walk
        node = after;                                  //@ right
        after = node.next[level];                      //@ right
      }
      path[level] = node;                              //@ walk
    }
    return path;                                       //@ walk
  }

  int atLeast(int x) {
    Node found = path(x)[0].next[0];                   //@ look
    return found == null ? -1 : found.value;           //@ look
  }

  boolean has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  boolean add(int x) {
    Node[] path = path(x);
    Node found = path[0].next[0];
    if (found != null && found.value == x) return false;   //@ twice
    Node node = new Node(x, height());                 //@ coin
    for (int level = 0; level < node.next.length; level++) {   //@ tie
      node.next[level] = path[level].next[level];      //@ tie
      path[level].next[level] = node;                  //@ tie
    }
    return true;                                       //@ tie
  }

  boolean remove(int x) {
    Node[] path = path(x);
    Node node = path[0].next[0];
    if (node == null || node.value != x) return false; //@ missing
    for (int level = 0; level < node.next.length; level++) {   //@ untie
      path[level].next[level] = node.next[level];      //@ untie
    }
    return true;                                       //@ untie
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LevelList {
  struct Node {
    int value;
    vector<Node*> next;
  };
  Node* start = new Node{0, vector<Node*>(17)};        //@ begin
  long long seed = 2083;                               //@ begin

  int height() {
    int height = 1;                                    //@ coin
    while (height < 17) {                              //@ coin
      seed = seed * 48271 % 2147483647;                //@ coin
      if (seed % 2 == 0) break;                        //@ coin
      height++;
    }
    return height;                                     //@ coin
  }

  vector<Node*> path(int x) {
    vector<Node*> path(17);                            //@ walk
    Node* node = start;                                //@ walk
    for (int level = 16; level >= 0; level--) {        //@ walk
      Node* after = node->next[level];                 //@ walk
      while (after && after->value < x) {              //@ walk
        node = after;                                  //@ right
        after = node->next[level];                     //@ right
      }
      path[level] = node;                              //@ walk
    }
    return path;                                       //@ walk
  }

 public:
  int atLeast(int x) {
    Node* found = path(x)[0]->next[0];                 //@ look
    return found ? found->value : -1;                  //@ look
  }

  bool has(int x) {
    return atLeast(x) == x;                            //@ has
  }

  bool add(int x) {
    vector<Node*> last = path(x);
    Node* found = last[0]->next[0];
    if (found && found->value == x) return false;      //@ twice
    Node* node = new Node{x, vector<Node*>(height())}; //@ coin
    for (size_t level = 0; level < node->next.size(); level++) {   //@ tie
      node->next[level] = last[level]->next[level];    //@ tie
      last[level]->next[level] = node;                 //@ tie
    }
    return true;                                       //@ tie
  }

  bool remove(int x) {
    vector<Node*> last = path(x);
    Node* node = last[0]->next[0];
    if (!node || node->value != x) return false;       //@ missing
    for (size_t level = 0; level < node->next.size(); level++) {   //@ untie
      last[level]->next[level] = node->next[level];    //@ untie
    }
    delete node;                                       //@ untie
    return true;                                       //@ untie
  }
};
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Puts equal numbers in twice',
      js: `
class LevelList {
  constructor() { this.row = []; }
  place(x) { let low = 0, high = this.row.length; while (low < high) { const m = (low + high) >> 1; if (this.row[m] < x) low = m + 1; else high = m; } return low; }
  atLeast(x) { return this.row[this.place(x)] ?? -1; }
  has(x) { return this.atLeast(x) === x; }
  add(x) { this.row.splice(this.place(x), 0, x); return true; }
  remove(x) { const at = this.place(x); if (this.row[at] !== x) return false; this.row.splice(at, 1); return true; }
}
`,
    },
    {
      name: 'Unties only the lowest level',
      js: `
class LevelList {
  constructor() { this.start = { value: 0, next: Array(17).fill(null) }; this.seed = 2083; }
  height() { let h = 1; while (h < 17) { this.seed = this.seed * 48271 % 2147483647; if (this.seed % 2 === 0) break; h++; } return h; }
  path(x) {
    const path = Array(17);
    let node = this.start;
    for (let level = 16; level >= 0; level--) {
      while (node.next[level] && node.next[level].value < x) node = node.next[level];
      path[level] = node;
    }
    return path;
  }
  atLeast(x) { const found = this.path(x)[0].next[0]; return found ? found.value : -1; }
  has(x) { return this.atLeast(x) === x; }
  add(x) {
    const path = this.path(x), found = path[0].next[0];
    if (found && found.value === x) return false;
    const node = { value: x, next: Array(this.height()).fill(null) };
    node.next.forEach((_, level) => { node.next[level] = path[level].next[level]; path[level].next[level] = node; });
    return true;
  }
  remove(x) {
    const path = this.path(x), node = path[0].next[0];
    if (!node || node.value !== x) return false;
    path[0].next[0] = node.next[0];
    return true;
  }
}
`,
    },
    {
      name: 'Looks for a larger number instead of one from x on',
      js: `
class LevelList {
  constructor() { this.row = []; }
  place(x) { let low = 0, high = this.row.length; while (low < high) { const m = (low + high) >> 1; if (this.row[m] < x) low = m + 1; else high = m; } return low; }
  atLeast(x) { return this.row[this.place(x + 1)] ?? -1; }
  has(x) { return this.row[this.place(x)] === x; }
  add(x) { const at = this.place(x); if (this.row[at] === x) return false; this.row.splice(at, 0, x); return true; }
  remove(x) { const at = this.place(x); if (this.row[at] !== x) return false; this.row.splice(at, 1); return true; }
}
`,
    },
    {
      name: 'Answers with the nearest number',
      js: `
class LevelList {
  constructor() { this.row = []; }
  place(x) { let low = 0, high = this.row.length; while (low < high) { const m = (low + high) >> 1; if (this.row[m] < x) low = m + 1; else high = m; } return low; }
  atLeast(x) {
    const at = this.place(x), up = this.row[at], down = this.row[at - 1];
    if (up === undefined) return -1;
    return down !== undefined && x - down < up - x ? down : up;
  }
  has(x) { return this.row[this.place(x)] === x; }
  add(x) { const at = this.place(x); if (this.row[at] === x) return false; this.row.splice(at, 0, x); return true; }
  remove(x) { const at = this.place(x); if (this.row[at] !== x) return false; this.row.splice(at, 1); return true; }
}
`,
    },
    {
      name: 'Says true when nothing was there to remove',
      js: `
class LevelList {
  constructor() { this.row = []; }
  place(x) { let low = 0, high = this.row.length; while (low < high) { const m = (low + high) >> 1; if (this.row[m] < x) low = m + 1; else high = m; } return low; }
  atLeast(x) { return this.row[this.place(x)] ?? -1; }
  has(x) { return this.atLeast(x) === x; }
  add(x) { const at = this.place(x); if (this.row[at] === x) return false; this.row.splice(at, 0, x); return true; }
  remove(x) { const at = this.place(x); if (this.row[at] === x) this.row.splice(at, 1); return true; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting an equal number in again', text: 'The store holds every number once. Look at the node behind the gap before you throw the coin. If it is `x`, nothing may change.', wrong: 'Puts equal numbers in twice', shows: { calls: [['add', 3], ['add', 3]] } },
    { title: 'Removing a number on the lowest level only', text: 'A number that is three levels high has three arrows leading to it. If one of the upper ones stays, later searches pass through a node that is not in the store any more, and new numbers are tied in behind it.', wrong: 'Unties only the lowest level', shows: { calls: [['add', 20], ['add', 60], ['remove', 20], ['add', 30], ['atLeast', 10]] } },
    { title: 'Raising every number to all levels', text: 'Then all levels are equal, and the top one is as slow as the lowest. The same happens if nobody is raised. The levels help only because each one skips about half of the one below.' },
    { title: 'Starting again at the front on each level', text: 'When the search goes down, it stays at the same node. Going back to the start on every level throws away all the steps made above.' },
    { title: 'Taking the nearest number', text: '`atLeast` asks for a number that is not smaller than `x`. The one before the gap may be closer, but it is too small.', wrong: 'Answers with the nearest number', shows: { calls: [['add', 4], ['add', 9], ['atLeast', 5]] } },
  ],
  questions: [
    { q: 'Can I be unlucky with the coin?', a: 'Yes, but hardly ever by much. For 50,000 numbers to end up on one level only, the coin would have to show tails 50,000 times in a row. Nobody can choose a bad order of numbers either, because the heights do not depend on the numbers.' },
    { q: 'How many levels do I need?', a: 'About log2 of the largest count. With 17 levels the top one holds a single number out of 65,536 on average, which is enough for 50,000 and for 100,000 numbers.' },
    { q: 'Why not a balanced tree?', a: 'It does the same in the same time and without chance. But after adding and removing it has to be turned, with many cases. Here only the noted nodes change one arrow each. That also makes it easier to let several threads work at once.' },
    { q: 'How do I list all numbers between a and b?', a: 'Search for the first number from a on, then walk along the lowest level until b is passed. That costs log n steps plus one for each number found.' },
    { q: 'Would it also find the k-th smallest number?', a: 'If every arrow also knows how many numbers it skips. Then the search adds up these widths and stops at k. Adding and removing must correct the widths on all levels.' },
  ],
  related: ['find-a-number-in-a-sorted-list', 'insert-into-a-balanced-tree', 'insert-into-a-sorted-linked-list', 'stack-that-knows-its-minimum'],
}
