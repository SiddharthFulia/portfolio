const count = (n, one, many) => (n === 1 ? `one ${one}` : `${n} ${many}`)

export default {
  rank: 122,
  title: 'Queue in a ring',
  known: ['circular buffer', 'ring buffer'],
  also: ['design circular queue', 'bounded queue'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['design', 'queue', 'remainders'],
  topics: ['queues', 'arrays'],
  about: 'Build a queue in a list of fixed length, so that places which have become free are used again and nothing has to move.',

  task: [
    'A bakery has `room` for a fixed number of orders on its rail. Build a class `RingQueue` for it. `put(x)` puts an order at the back and returns `true`, or returns `false` and changes nothing if the rail is full.',
    '`take()` takes the order at the front away and returns it. `front()` and `back()` only name the order at each end. All three return -1 if there is none. Inside, use a list that keeps its length from beginning to end.',
  ],
  call: {
    kind: 'class',
    name: 'RingQueue',
    takes: {
      room: { type: 'int', label: 'Room', min: 1, max: 20000, most: 5 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 12 },
    },
    does: { put: { takes: { x: 'int' }, gives: 'bool' }, take: { takes: {}, gives: 'int' }, front: { takes: {}, gives: 'int' }, back: { takes: {}, gives: 'int' } },
  },
  examples: [
    { in: { room: 4, calls: [['put', 6], ['put', 2], ['put', 9], ['take'], ['front'], ['put', 8], ['put', 7], ['put', 5], ['back'], ['take']] }, out: [true, true, true, 6, 2, true, true, false, 7, 2], why: 'With room for 4, the 7 still fits because the 6 has left. The 5 does not, so the 7 stays the last one.' },
    { in: { room: 1, calls: [['put', 3], ['put', 1], ['front'], ['back'], ['take'], ['take']] }, out: [true, false, 3, 3, 3, -1], why: 'With room for 1, the same number is at the front and at the back. The second take finds nothing.' },
    { in: { room: 2, calls: [['back'], ['put', 0], ['put', 5], ['take'], ['put', 4], ['take'], ['back']] }, out: [-1, true, true, 0, true, 5, 4], why: 'Room for 2. At first there is no back, so the answer is -1. 0 is a number like any other.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'Each call should take a few steps, no matter how full the queue is.' },
    { is: 'Room for 1 to 20,000 numbers', so: 'If all of them move at each take, about 300 million moves can come together.' },
    { is: 'Numbers between 0 and 1,000,000,000', so: 'So -1 is free to say that the queue is empty.' },
  ],
  hints: [
    'After a take, the first place of the list is free. Does everybody have to move up, or can the front be somewhere else from now on?',
    'If the front wanders, the back reaches the end of the list at some point, while there are free places at the beginning. Go on there.',
    'Remember two numbers: the place of the front, and how many are waiting. The remainder of a division by the length brings you from the end back to the beginning.',
  ],
  asks: {
    views: { queue: { type: 'queue', label: 'queue with room for 4' } },
    *steps() {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, queue: { cells, tone } })
      yield draw('There is room for 4. The numbers 6, 2 and 9 are put in, and each put returns true.', [6, 2, 9], {}, { answer: true })
      yield draw('take returns the 6, which came first, and takes it away.', [6, 2, 9], { good: [0] }, { answer: 6 })
      yield draw('front names the 2, which is the first one now. It stays.', [2, 9], { now: [0] }, { answer: 2 })
      yield draw('8 and 7 join. Now the queue is full.', [2, 9, 8, 7], { good: [2, 3] }, { answer: true })
      yield draw('put 5 returns false. The 5 stays out, and nobody is pushed away for it.', [2, 9, 8, 7], { bad: [0, 1, 2, 3] }, { answer: false })
      yield draw('So back still names the 7.', [2, 9, 8, 7], { now: [3] }, { answer: 7 })
      yield draw('take returns the 2. Now there is room for one more again.', [9, 8, 7], {}, { answer: 2 })
    },
  },
  hidden: [
    { name: 'Nothing in it yet', in: { room: 3, calls: [['take'], ['front'], ['back']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'Full to the last place', in: { room: 3, calls: [['put', 1], ['put', 2], ['put', 3], ['put', 4], ['front'], ['back']] }, breaks: 'Code that pushes out the front when there is no room.', catches: ['Takes a full queue for an empty one', 'Pushes out the front when there is no room', 'Goes one place back from place 0 and lands outside'] },
    { name: 'Filled, emptied, filled again', in: { room: 2, calls: [['put', 1], ['put', 2], ['take'], ['take'], ['take'], ['put', 3], ['put', 4], ['front'], ['back'], ['put', 5]] }, breaks: 'Code that goes one place back from place 0 and lands outside.', catches: ['Never comes back to the places that became free', 'Takes a full queue for an empty one', 'Goes one place back from place 0 and lands outside'] },
    { name: 'Three times round the ring', in: { room: 2, calls: [['put', 1], ['put', 2], ['take'], ['put', 3], ['take'], ['put', 4], ['take'], ['put', 5], ['take'], ['put', 6], ['front'], ['back']] }, breaks: 'Code that never comes back to the places that became free.', catches: ['Never comes back to the places that became free', 'Takes a full queue for an empty one', 'Goes one place back from place 0 and lands outside'] },
    { name: 'The back on the last place', in: { room: 3, calls: [['put', 1], ['put', 2], ['take'], ['put', 3], ['back'], ['front'], ['put', 4], ['back']] }, breaks: 'Code that takes a full queue for an empty one.', catches: ['Never comes back to the places that became free', 'Takes a full queue for an empty one', 'Goes one place back from place 0 and lands outside'] },
    { name: 'One place, used over and over', in: { room: 1, calls: [['put', 1], ['take'], ['put', 2], ['back'], ['take'], ['put', 3], ['put', 4], ['front']] }, breaks: 'Code that pushes out the front when there is no room, or that never comes back to the places that became free.', catches: ['Never comes back to the places that became free', 'Takes a full queue for an empty one', 'Pushes out the front when there is no room'] },
    { name: 'A take on empty, then a put', in: { room: 3, calls: [['take'], ['put', 7], ['front'], ['back'], ['take'], ['front']] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The number 0', in: { room: 2, calls: [['put', 0], ['front'], ['back'], ['take'], ['take']] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'The largest number', in: { room: 2, calls: [['put', 1000000000], ['back'], ['take']] }, breaks: 'A start value that is not quite right, such as 1 where nothing has been counted yet.' },
    { name: 'Nothing to take', in: { room: 1, calls: [['take']] }, breaks: 'Code that hands out what an empty place happens to hold.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that goes one place back from place 0 and lands outside, or that takes a full queue for an empty one.', catches: ['Never comes back to the places that became free', 'Takes a full queue for an empty one', 'Pushes out the front when there is no room', 'Goes one place back from place 0 and lands outside'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Everybody moves up” runs out of time here in Python.', catches: ['everybody-moves-up: python', 'Never comes back to the places that became free', 'Takes a full queue for an empty one'] },
  ],
  random(r, n = r.int(5, 12)) {
    const room = n > 12 ? r.int(1, n >> 2) : r.int(1, 4)
    return { room, calls: r.list(n, () => (r.chance(0.55) ? ['put', r.int(0, 99)] : [r.pick(['take', 'take', 'front', 'back'])])) }
  },
  worst(n) {
    const room = Math.max(1, Math.floor(n * 0.4))
    return { room, calls: Array.from({ length: n }, (_, i) => (i < room || (i - room) % 2 ? ['put', i] : ['take'])) }
  },

  approaches: [
    {
      id: 'everybody-moves-up',
      name: 'Everybody moves up',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'For n calls in total, with room for k numbers. After each take, up to k - 1 numbers move by one place.',
      idea: 'The front is always place 0, as in a line at a counter. A new number goes to the first free place behind the others. When the front leaves, everybody else moves up by one place.',
      right: 'After each call the waiting numbers stand on the places from 0 on, without a gap and in the order in which they came. So place 0 has the oldest number, and the last taken place has the newest.',
      use: 'When there is room for a few numbers only. For a small rail the moving costs next to nothing, and there is less to think about.',
      views: { places: { type: 'row', label: 'places' } },
      *steps({ room, calls }) {
        const line = [], out = []
        let moves = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: { size: line.length, moves }, places: { cells: Array.from({ length: room }, (_, i) => line[i] ?? ''), at: line.length ? { front: 0, back: line.length - 1 } : {}, tone } })
        yield draw('begin', `A list with ${count(room, 'place', 'places')}, and nothing in it.`)
        for (const [verb, x] of calls) {
          if (verb === 'put') {
            out.push(line.length < room)
            if (line.length === room) { yield draw('full', `put ${x}: ${room === 1 ? 'the only place is' : `all ${room} places are`} taken. The answer is false.`, { bad: line.map((_, i) => i) }); continue }
            line.push(x)
            yield draw('put', `put ${x}: place ${line.length - 1} is the first free one. The answer is true.`, { good: [line.length - 1] })
            continue
          }
          if (!line.length) { out.push(-1); yield draw(`no-${verb}`, `${verb}: nobody is waiting. The answer is -1.`); continue }
          out.push(verb === 'back' ? line.at(-1) : line[0])
          if (verb !== 'take') { yield draw(verb, `${verb}: place ${verb === 'back' ? line.length - 1 : 0} has the ${out.at(-1)}. It stays there.`, { now: [verb === 'back' ? line.length - 1 : 0] }); continue }
          yield draw('take', `take: the ${line[0]} on place 0 leaves.`, { good: [0] })
          line.shift()
          moves += line.length
          yield draw(line.length ? ['move', 'up'] : 'move', line.length ? `${line.length === 1 ? `The ${line[0]} moves` : `The other ${line.length} move`} up by one place, so that place 0 is taken again.` : 'It was the only one, so nobody has to move up.', { now: line.map((_, i) => i) })
        }
        yield draw([], `All ${calls.length} calls are answered. ${moves === 1 ? 'Once a number' : `${moves} times a number`} had to move.`)
        return out
      },
      code: {
        python: `
class RingQueue:
    def __init__(self, room):
        self.places = [0] * room                 #@ begin
        self.size = 0                            #@ begin

    def put(self, x):
        if self.size == len(self.places):        #@ full
            return False                         #@ full
        self.places[self.size] = x               #@ put
        self.size += 1                           #@ put
        return True                              #@ put

    def take(self):
        if self.size == 0:                       #@ no-take
            return -1                            #@ no-take
        x = self.places[0]                       #@ take
        for i in range(1, self.size):            #@ move
            self.places[i - 1] = self.places[i]  #@ up
        self.size -= 1                           #@ move
        return x

    def front(self):
        if self.size == 0:                       #@ no-front
            return -1                            #@ no-front
        return self.places[0]                    #@ front

    def back(self):
        if self.size == 0:                       #@ no-back
            return -1                            #@ no-back
        return self.places[self.size - 1]        #@ back
`,
        js: `
class RingQueue {
  constructor(room) {
    this.places = new Array(room).fill(0);       //@ begin
    this.size = 0;                               //@ begin
  }
  put(x) {
    if (this.size === this.places.length) return false;   //@ full
    this.places[this.size] = x;                  //@ put
    this.size++;                                 //@ put
    return true;                                 //@ put
  }
  take() {
    if (this.size === 0) return -1;              //@ no-take
    const x = this.places[0];                    //@ take
    for (let i = 1; i < this.size; i++) {        //@ move
      this.places[i - 1] = this.places[i];       //@ up
    }
    this.size--;                                 //@ move
    return x;
  }
  front() {
    if (this.size === 0) return -1;              //@ no-front
    return this.places[0];                       //@ front
  }
  back() {
    if (this.size === 0) return -1;              //@ no-back
    return this.places[this.size - 1];           //@ back
  }
}
`,
        java: `
class RingQueue {
  private final int[] places;                    //@ begin
  private int size = 0;                          //@ begin

  RingQueue(int room) {
    places = new int[room];                      //@ begin
  }

  boolean put(int x) {
    if (size == places.length) return false;     //@ full
    places[size] = x;                            //@ put
    size++;                                      //@ put
    return true;                                 //@ put
  }

  int take() {
    if (size == 0) return -1;                    //@ no-take
    int x = places[0];                           //@ take
    for (int i = 1; i < size; i++) {             //@ move
      places[i - 1] = places[i];                 //@ up
    }
    size--;                                      //@ move
    return x;
  }

  int front() {
    if (size == 0) return -1;                    //@ no-front
    return places[0];                            //@ front
  }

  int back() {
    if (size == 0) return -1;                    //@ no-back
    return places[size - 1];                     //@ back
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RingQueue {
  vector<int> places;                            //@ begin
  int size = 0;                                  //@ begin

 public:
  RingQueue(int room) : places(room) {}          //@ begin

  bool put(int x) {
    if (size == (int)places.size()) return false;   //@ full
    places[size] = x;                            //@ put
    size++;                                      //@ put
    return true;                                 //@ put
  }

  int take() {
    if (size == 0) return -1;                    //@ no-take
    int x = places[0];                           //@ take
    for (int i = 1; i < size; i++) {             //@ move
      places[i - 1] = places[i];                 //@ up
    }
    size--;                                      //@ move
    return x;
  }

  int front() {
    if (size == 0) return -1;                    //@ no-front
    return places[0];                            //@ front
  }

  int back() {
    if (size == 0) return -1;                    //@ no-back
    return places[size - 1];                     //@ back
  }
};
`,
      },
    },
    {
      id: 'front-and-size-run-round',
      name: 'The front runs round the ring',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n calls in total. Each call works out one place and reads or writes it. Nothing moves, however many numbers are waiting.',
      idea: [
        'Leave the numbers where they are and let the front wander. After a take it stands one place further on, and the place behind it is free.',
        'Think of the list as bent into a ring: after the last place comes place 0 again. Then the free places at the beginning are used once more.',
        'Two numbers are enough to know everything: where the front is, and how many are waiting. The next free place is front plus size. If that runs past the end, the remainder after dividing by the length gives the right place.',
      ],
      right: 'The waiting numbers always stand on the places from the front on, one after the other round the ring. A put adds a place at one end of this stretch, and a take removes one at the other. Since the size never gets larger than the length, the two ends cannot run into each other.',
      use: 'Whenever the largest number of waiting things is known. Keyboards, sound cards and network cards hand over their data this way, because the memory is taken once and never again.',
      views: { places: { type: 'row', label: 'places' }, ring: { type: 'graph', label: 'the same places as a ring', directed: true } },
      *steps({ room, calls }) {
        const places = new Array(room).fill(''), out = []
        let first = 0, size = 0
        const pos = places.map((_, i) => { const a = (2 * Math.PI * i) / room - Math.PI * 0.75; return [Math.cos(a) * 1.5, Math.sin(a)] })
        const edges = room > 1 ? places.map((_, i) => [i, (i + 1) % room]) : []
        const draw = (at, say, tone = {}) => {
          const marks = { front: first, back: size ? (first + size - 1) % room : null }
          return { at, say, vars: { front: first, size }, places: { cells: [...places], at: marks, tone }, ring: { nodes: [...places], edges, pos, at: marks, tone } }
        }
        const sum = (a, b, minus = '') => `front ${a} plus size ${b}${minus} is ${a + b - (minus ? 1 : 0)}`
        yield draw('begin', `A list with ${count(room, 'place', 'places')}, all free. The front begins at place 0.`)
        for (const [verb, x] of calls) {
          const taken = Array.from({ length: size }, (_, i) => (first + i) % room)
          if (verb === 'put') {
            out.push(size < room)
            if (size === room) { yield draw('full', `put ${x}: the size is ${size}, so ${room === 1 ? 'the only place is' : 'all places are'} taken. The answer is false.`, { bad: taken }); continue }
            const to = (first + size) % room
            const say = `put ${x}: ${sum(first, size)}.${first + size >= room ? ` The list ends before that. ${first + size} divided by ${room} has the remainder ${to}, so go on at place ${to}.` : ` So ${x} goes to place ${to}.`}`
            places[to] = x
            size++
            yield draw('put', say, { good: [to] })
            continue
          }
          if (!size) { out.push(-1); yield draw(`no-${verb}`, `${verb}: the size is 0, so nobody is waiting. The answer is -1.`); continue }
          const last = (first + size - 1) % room
          if (verb === 'front') { out.push(places[first]); yield draw('front', `front: place ${first} has the ${places[first]}. It stays there.`, { now: [first] }); continue }
          if (verb === 'back') {
            out.push(places[last])
            yield draw('back', `back: ${sum(first, size, ' minus 1')}.${first + size - 1 >= room ? ` Divided by ${room}, that has the remainder ${last}.` : ''} Place ${last} has the ${places[last]}.`, { now: [last] })
            continue
          }
          const old = first
          out.push(places[old])
          yield draw('take', `take: the ${places[old]} on place ${old} leaves.`, { good: [old] })
          places[old] = ''
          first = (first + 1) % room
          size--
          yield draw('go-on', `Nobody moves. ${room === 1 ? 'With one place, the front stays at place 0.' : `Only the front goes on to place ${first}${first < old ? ', round the end of the list' : ''}, and place ${old} is free again.`}`)
        }
        yield draw([], `All ${calls.length} calls are answered, and no number was ever moved.`)
        return out
      },
      code: {
        python: `
class RingQueue:
    def __init__(self, room):
        self.places = [0] * room                 #@ begin
        self.first = 0                           #@ begin
        self.size = 0                            #@ begin

    def put(self, x):
        if self.size == len(self.places):        #@ full
            return False                         #@ full
        free = (self.first + self.size) % len(self.places)   #@ put
        self.places[free] = x                    #@ put
        self.size += 1                           #@ put
        return True

    def take(self):
        if self.size == 0:                       #@ no-take
            return -1                            #@ no-take
        x = self.places[self.first]              #@ take
        self.first = (self.first + 1) % len(self.places)   #@ go-on
        self.size -= 1                           #@ go-on
        return x

    def front(self):
        if self.size == 0:                       #@ no-front
            return -1                            #@ no-front
        return self.places[self.first]           #@ front

    def back(self):
        if self.size == 0:                       #@ no-back
            return -1                            #@ no-back
        last = (self.first + self.size - 1) % len(self.places)   #@ back
        return self.places[last]                 #@ back
`,
        js: `
class RingQueue {
  constructor(room) {
    this.places = new Array(room).fill(0);       //@ begin
    this.first = 0;                              //@ begin
    this.size = 0;                               //@ begin
  }
  put(x) {
    if (this.size === this.places.length) return false;   //@ full
    const free = (this.first + this.size) % this.places.length;   //@ put
    this.places[free] = x;                       //@ put
    this.size++;                                 //@ put
    return true;
  }
  take() {
    if (this.size === 0) return -1;              //@ no-take
    const x = this.places[this.first];           //@ take
    this.first = (this.first + 1) % this.places.length;   //@ go-on
    this.size--;                                 //@ go-on
    return x;
  }
  front() {
    if (this.size === 0) return -1;              //@ no-front
    return this.places[this.first];              //@ front
  }
  back() {
    if (this.size === 0) return -1;              //@ no-back
    const last = (this.first + this.size - 1) % this.places.length;   //@ back
    return this.places[last];                    //@ back
  }
}
`,
        java: `
class RingQueue {
  private final int[] places;                    //@ begin
  private int first = 0, size = 0;               //@ begin

  RingQueue(int room) {
    places = new int[room];                      //@ begin
  }

  boolean put(int x) {
    if (size == places.length) return false;     //@ full
    int free = (first + size) % places.length;   //@ put
    places[free] = x;                            //@ put
    size++;                                      //@ put
    return true;
  }

  int take() {
    if (size == 0) return -1;                    //@ no-take
    int x = places[first];                       //@ take
    first = (first + 1) % places.length;         //@ go-on
    size--;                                      //@ go-on
    return x;
  }

  int front() {
    if (size == 0) return -1;                    //@ no-front
    return places[first];                        //@ front
  }

  int back() {
    if (size == 0) return -1;                    //@ no-back
    int last = (first + size - 1) % places.length;   //@ back
    return places[last];                         //@ back
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class RingQueue {
  vector<int> places;                            //@ begin
  int first = 0, size = 0;                       //@ begin

 public:
  RingQueue(int room) : places(room) {}          //@ begin

  bool put(int x) {
    int room = places.size();
    if (size == room) return false;              //@ full
    int free = (first + size) % room;            //@ put
    places[free] = x;                            //@ put
    size++;                                      //@ put
    return true;
  }

  int take() {
    int room = places.size();
    if (size == 0) return -1;                    //@ no-take
    int x = places[first];                       //@ take
    first = (first + 1) % room;                  //@ go-on
    size--;                                      //@ go-on
    return x;
  }

  int front() {
    if (size == 0) return -1;                    //@ no-front
    return places[first];                        //@ front
  }

  int back() {
    int room = places.size();
    if (size == 0) return -1;                    //@ no-back
    int last = (first + size - 1) % room;        //@ back
    return places[last];                         //@ back
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Never comes back to the places that became free',
      js: `
class RingQueue {
  constructor(room) { this.room = room; this.places = []; this.first = 0; }
  put(x) { if (this.places.length === this.room) return false; this.places.push(x); return true; }
  take() { return this.first < this.places.length ? this.places[this.first++] : -1; }
  front() { return this.places[this.first] ?? -1; }
  back() { return this.first < this.places.length ? this.places.at(-1) : -1; }
}
`,
    },
    {
      name: 'Takes a full queue for an empty one',
      js: `
class RingQueue {
  constructor(room) { this.places = new Array(room).fill(0); this.first = 0; this.next = 0; this.used = 0; }
  put(x) {
    if (this.used === this.places.length) return false;
    this.places[this.next] = x;
    this.next = (this.next + 1) % this.places.length;
    this.used++;
    return true;
  }
  take() {
    if (this.first === this.next) return -1;
    const x = this.places[this.first];
    this.first = (this.first + 1) % this.places.length;
    this.used--;
    return x;
  }
  front() { return this.first === this.next ? -1 : this.places[this.first]; }
  back() { const k = this.places.length; return this.first === this.next ? -1 : this.places[(this.next + k - 1) % k]; }
}
`,
    },
    {
      name: 'Pushes out the front when there is no room',
      js: `
class RingQueue {
  constructor(room) { this.room = room; this.line = []; }
  put(x) { const free = this.line.length < this.room; if (!free) this.line.shift(); this.line.push(x); return free; }
  take() { return this.line.length ? this.line.shift() : -1; }
  front() { return this.line[0] ?? -1; }
  back() { return this.line.at(-1) ?? -1; }
}
`,
    },
    {
      name: 'Goes one place back from place 0 and lands outside',
      js: `
class RingQueue {
  constructor(room) { this.places = new Array(room).fill(0); this.first = 0; this.next = 0; this.size = 0; }
  put(x) {
    if (this.size === this.places.length) return false;
    this.places[this.next] = x;
    this.next = (this.next + 1) % this.places.length;
    this.size++;
    return true;
  }
  take() {
    if (!this.size) return -1;
    const x = this.places[this.first];
    this.first = (this.first + 1) % this.places.length;
    this.size--;
    return x;
  }
  front() { return this.size ? this.places[this.first] : -1; }
  back() { return this.size ? this.places[(this.next - 1) % this.places.length] ?? 0 : -1; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the end of the list', text: 'When the back has reached the last place, the queue is not full yet if something has been taken out at the front. With room for 2, the 3 fits here.', wrong: 'Never comes back to the places that became free', shows: { room: 2, calls: [['put', 1], ['put', 2], ['take'], ['put', 3]] } },
    { title: 'Keeping only the front and the next free place', text: 'In an empty queue both are the same place, and in a full one as well. So you cannot tell the two apart. Keep the size, or make the list one place longer and always leave one place free. Here the room is 2.', wrong: 'Takes a full queue for an empty one', shows: { room: 2, calls: [['put', 1], ['put', 2], ['front']] } },
    { title: 'Making room by throwing something away', text: 'There are rings that work like this, for example for the last minutes of a recording. Here a full queue has to refuse the new number. With room for 1, the 3 stays.', wrong: 'Pushes out the front when there is no room', shows: { room: 1, calls: [['put', 3], ['put', 1], ['front']] } },
    { title: 'Going back from place 0', text: 'One place before place 0 is the last place, not -1. In JavaScript, Java and C++ the remainder of -1 is -1. Add the length before you divide. Here the room is 2, and the back is on place 1.', wrong: 'Goes one place back from place 0 and lands outside', shows: { room: 2, calls: [['put', 1], ['put', 2], ['back']] } },
  ],
  questions: [
    { q: 'Why is there no need to clear a place after a take?', a: 'Because front and size say which places count. What stands on the others is never read, and the next number overwrites it. Only if the places hold large objects is it worth clearing them, so that their memory becomes free.' },
    { q: 'What if the queue should grow?', a: 'When it is full, take a list twice as long and write the numbers into it from the front on, beginning at place 0. Many ready-made queues do exactly this. Copying the list as it is would leave a gap in the middle of the ring.' },
    { q: 'Can I do without the division?', a: 'Yes. If the place has reached the length or gone past it, subtract the length once. That is always enough, because front plus size is less than twice the length. If the length is a power of two, a bitwise and with the length minus 1 does the same as the remainder.' },
    { q: 'How do I take from the back as well?', a: 'Taking there only makes the size one smaller. To put something in at the front, let the front go one place back round the ring. Then you have a queue with two open ends, a deque.' },
    { q: 'Why do machines like this kind of queue?', a: 'It asks for memory once, at the beginning. After that nothing can fail for lack of memory, and each call takes the same time. A sound card that has to be fed every few milliseconds depends on that.' },
  ],
  related: ['queue-from-two-stacks', 'store-that-forgets-what-was-used-longest-ago', 'hash-map-from-scratch'],
}
