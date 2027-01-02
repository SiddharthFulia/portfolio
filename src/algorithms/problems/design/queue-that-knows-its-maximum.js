const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const parcels = (n) => (n === 1 ? 'one parcel' : `${n} parcels`)

export default {
  rank: 432,
  title: 'A queue that knows its maximum',
  known: ['monotonic queue', 'max queue'],
  also: ['queue with maximum', 'queue with getmax', 'min queue'],
  level: 'medium',
  sections: ['stacks-and-queues'],
  tags: ['design', 'queue', 'monotonic stack', 'stack'],
  topics: ['queues', 'stacks'],
  about: 'Parcels enter a belt at one end and leave it at the other. The motor wants to know at any time how heavy the heaviest one is.',

  task: [
    'Parcels lie on a conveyor belt. New ones are laid on at the back, and the one that has been there longest leaves in front. The motor is set by the heaviest parcel on the belt.',
    'Build a class `Belt`. `load(kg)` lays a parcel on, `unload()` takes the first one off and returns its weight, and `heaviest()` returns the largest weight on the belt without moving anything. The last two are only called while something lies on the belt.',
  ],
  call: {
    kind: 'class',
    name: 'Belt',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 1, max: 1000000000, least: 1, upTo: 50000, most: 14 } },
    does: { load: { takes: { kg: 'int' } }, unload: { gives: 'int' }, heaviest: { gives: 'int' } },
    valid({ calls }) {
      let size = 0
      for (const [verb] of calls) {
        if (verb !== 'load' && !size) return `There is a call of ${verb} while the belt is empty.`
        size += verb === 'load' ? 1 : verb === 'unload' ? -1 : 0
      }
    },
  },
  examples: [
    { in: { calls: [['load', 5], ['load', 9], ['load', 4], ['heaviest'], ['load', 7], ['unload'], ['heaviest'], ['unload'], ['heaviest'], ['load', 7], ['unload'], ['unload'], ['heaviest']] }, out: [null, null, null, 9, null, 5, 9, 9, 7, null, 4, 7, 7], why: 'When the 5 leaves, 9 stays the largest. When the 9 itself leaves, it is 7. At the end one 7 leaves, but the second one still lies there.' },
    { in: { calls: [['load', 2], ['load', 3], ['heaviest'], ['load', 8], ['heaviest'], ['unload'], ['unload'], ['heaviest']] }, out: [null, null, 3, null, 8, 2, 3, 8], why: 'The weights rise, so the newest parcel is always the heaviest and stays to the end.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'If 25,000 parcels lie on the belt and somebody asks 25,000 times, a search comes to 625 million looks.' },
    { is: 'Weights from 1 to 1,000,000,000', so: 'Counting how often each weight occurs in a list with one cell for each would take far too much memory.' },
    { is: '`unload` and `heaviest` only while a parcel is there', so: 'You never have to answer for an empty belt.', met: () => true },
  ],
  hints: [
    'With one variable for the maximum, laying on is quick. What do you do when exactly this parcel leaves?',
    'A light parcel lies in front of a heavier one. Can the light one ever be the heaviest on the belt again?',
    'Keep only the parcels that can still become the heaviest, in the order of the belt. How are their weights sorted, and at which end do new ones push others away?',
  ],
  asks: {
    views: { belt: { type: 'queue', label: 'belt' } },
    *steps() {
      const draw = (say, belt, tone = {}, vars = {}) => ({ say, vars, belt: { cells: belt, tone } })
      yield draw('Three parcels with 5, 9 and 4 kg are laid on. The first one lies in front.', [5, 9, 4])
      yield draw('heaviest returns 9. Nothing moves.', [5, 9, 4], { good: [1] }, { answer: 9 })
      yield draw('A parcel with 7 kg comes. Then unload takes the 5 off, because it was there first.', [5, 9, 4, 7], { bad: [0], now: [3] }, { answer: 5 })
      yield draw('The largest weight did not leave, so heaviest still returns 9.', [9, 4, 7], { good: [0] }, { answer: 9 })
      yield draw('Now the 9 itself leaves. The next largest is 7, and it does not lie in front.', [4, 7], { good: [1] }, { answer: 7 })
      yield draw('A second parcel with 7 kg comes, and the 4 and one 7 leave.', [4, 7, 7], { bad: [0, 1] })
      yield draw('One 7 is still there, so the answer stays 7. Equal weights are different parcels.', [7], { good: [0] }, { answer: 7 })
    },
  },
  hidden: [
    { name: 'A single parcel', in: { calls: [['load', 6], ['heaviest'], ['unload']] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Weights fall', in: { calls: [['load', 9], ['load', 6], ['load', 2], ['heaviest'], ['unload'], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that remembers the maximum in one variable.', catches: ['Remembers the maximum in one variable', 'Takes off the parcel that came last'] },
    { name: 'Weights rise', in: { calls: [['load', 1], ['load', 2], ['load', 3], ['unload'], ['heaviest'], ['unload'], ['heaviest'], ['unload']] }, breaks: 'Code that takes one off both queues each time.', catches: ['Takes one off both queues each time', 'Takes off the parcel that came last'] },
    { name: 'All equally heavy', in: { calls: [['load', 4], ['load', 4], ['load', 4], ['unload'], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that drives away equally heavy parcels too.', catches: ['Drives away equally heavy parcels too'] },
    { name: 'The belt runs empty in between', in: { calls: [['load', 8], ['unload'], ['load', 3], ['heaviest'], ['unload'], ['load', 5], ['heaviest']] }, breaks: 'Code that remembers the maximum in one variable.', catches: ['Remembers the maximum in one variable'] },
    { name: 'The heaviest in the middle', in: { calls: [['load', 2], ['load', 7], ['load', 3], ['load', 5], ['unload'], ['unload'], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that takes off the parcel that came last.', catches: ['Remembers the maximum in one variable', 'Takes one off both queues each time', 'Takes off the parcel that came last'] },
    { name: 'Two equal ones around a lighter one', in: { calls: [['load', 9], ['load', 1], ['load', 9], ['unload'], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that drives away equally heavy parcels too, or that takes one off both queues each time.', catches: ['Drives away equally heavy parcels too', 'Takes one off both queues each time'] },
    { name: 'New ones while old ones leave', in: { calls: [['load', 6], ['load', 2], ['unload'], ['load', 4], ['heaviest'], ['load', 1], ['unload'], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that takes off the parcel that came last, or that takes one off both queues each time.', catches: ['Remembers the maximum in one variable', 'Takes one off both queues each time', 'Takes off the parcel that came last'] },
    { name: 'Largest weights', in: { calls: [['load', 1000000000], ['load', 1], ['heaviest'], ['unload'], ['heaviest']] }, breaks: 'Code that remembers the maximum in one variable, or that takes off the parcel that came last.', catches: ['Remembers the maximum in one variable', 'Takes off the parcel that came last'] },
    { name: 'A single parcel, the lightest', in: { calls: [['load', 1]] }, breaks: 'Code that compares a new parcel with the one before it, although there is none.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that drives away equally heavy parcels too, or that takes one off both queues each time.', catches: ['Remembers the maximum in one variable', 'Drives away equally heavy parcels too', 'Takes one off both queues each time', 'Takes off the parcel that came last'], near: ['look-over-the-belt: python'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Look over the whole belt when asked” runs out of time here in Python.', catches: ['look-over-the-belt: python', 'Remembers the maximum in one variable', 'Takes off the parcel that came last'], near: ['look-over-the-belt: java, cpp'] },
  ],
  random(r, n = r.int(4, 13)) {
    let size = 0
    return { calls: r.list(n, () => {
      const verb = size ? r.pick(['load', 'load', 'unload', 'heaviest', 'heaviest']) : 'load'
      size += verb === 'load' ? 1 : verb === 'unload' ? -1 : 0
      return verb === 'load' ? ['load', r.int(1, n > 13 ? 1000 : 9)] : [verb]
    }) }
  },
  worst: (n) => ({ calls: Array.from({ length: n }, (_, i) => (i < n / 2 ? ['load', n - i] : i % 64 ? ['heaviest'] : ['unload'])) }),

  approaches: [
    {
      id: 'look-over-the-belt',
      name: 'Look over the whole belt when asked',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Laying on and taking off are quick. Each question looks at every parcel on the belt, and that can be half of all n.',
      idea: 'Use an ordinary queue: what goes in first comes out first. When somebody asks for the heaviest parcel, walk along the belt from front to back and remember the largest weight you have seen.',
      right: 'Every parcel on the belt is looked at, so the largest weight cannot be missed. Nothing is remembered between two questions, therefore nothing can be out of date.',
      use: 'If the belt is short or the question comes rarely. It is also the best way to check a cleverer class.',
      views: { belt: { type: 'queue', label: 'belt' } },
      *steps({ calls }) {
        const belt = [], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { parcels: belt.length, ...vars }, belt: { cells: belt, tone } })
        yield draw('begin', 'Parcels come in at the back and leave in front. When somebody asks for the heaviest, we look at all of them.')
        for (const [verb, kg] of calls) {
          if (verb === 'load') {
            belt.push(kg)
            out.push(null)
            yield draw('load', `load ${kg}: the parcel goes to the back.`, { now: [belt.length - 1] })
          } else if (verb === 'unload') {
            yield draw('unload', `unload: the ${belt[0]} in front leaves.`, { bad: [0] }, { answer: belt[0] })
            out.push(belt.shift())
          } else {
            let most = 0
            for (const [i, x] of belt.entries()) {
              const more = x > most
              if (more) most = x
              yield draw([...(i ? [] : ['zero']), 'look', ...(more ? ['more'] : [])], `${i ? '' : 'heaviest: begin in front. '}${more ? `${x} is the largest so far.` : `${x} is not larger than ${most}.`}${i === belt.length - 1 ? ` That was the last one, so the answer is ${most}.` : ''}`, { gone: range(0, i), [more ? 'good' : 'now']: [i] }, { most, ...(i === belt.length - 1 ? { answer: most } : {}) })
            }
            out.push(most)
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import deque

class Belt:
    def __init__(self):
        self.belt = deque()                      #@ begin

    def load(self, kg):
        self.belt.append(kg)                     #@ load

    def unload(self):
        return self.belt.popleft()               #@ unload

    def heaviest(self):
        most = 0                                 #@ zero
        for kg in self.belt:                     #@ look
            if kg > most:                        #@ look
                most = kg                        #@ more
        return most
`,
        js: `
class Belt {
  constructor() {
    this.belt = [];                              //@ begin
    this.front = 0;                              //@ begin
  }
  load(kg) {
    this.belt.push(kg);                          //@ load
  }
  unload() {
    return this.belt[this.front++];              //@ unload
  }
  heaviest() {
    let most = 0;                                //@ zero
    for (let i = this.front; i < this.belt.length; i++) {   //@ look
      if (this.belt[i] > most) most = this.belt[i];   //@ look more
    }
    return most;
  }
}
`,
        java: `
import java.util.*;

class Belt {
  private final Deque<Integer> belt = new ArrayDeque<>();   //@ begin

  void load(int kg) {
    belt.addLast(kg);                            //@ load
  }

  int unload() {
    return belt.removeFirst();                   //@ unload
  }

  int heaviest() {
    int most = 0;                                //@ zero
    for (int kg : belt) most = Math.max(most, kg);   //@ look more
    return most;
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
using namespace std;

class Belt {
  deque<int> belt;                               //@ begin

 public:
  void load(int kg) {
    belt.push_back(kg);                          //@ load
  }

  int unload() {
    int first = belt.front();                    //@ unload
    belt.pop_front();                            //@ unload
    return first;
  }

  int heaviest() {
    int most = 0;                                //@ zero
    for (int kg : belt) most = max(most, kg);    //@ look more
    return most;
  }
};
`,
      },
    },
    {
      id: 'two-stacks-with-notes',
      name: 'Two stacks that know their heaviest',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. A parcel is laid on the first stack once, turned over to the second once and taken off once. A single `unload` can take long, but only after many quick calls.',
      idea: [
        'A stack can know its maximum, because what lies below a parcel never changes while the parcel is there. So write next to each one the largest weight from the bottom up to it.',
        'A queue can be made of two stacks. New parcels go onto the first. Parcels leave from the second. When the second is empty, turn the whole first one over onto it, and the oldest parcel lies on top.',
        'For the first stack one variable is enough, because it is only ever emptied as a whole. The answer is the larger one of the two maxima.',
      ],
      right: 'Each parcel on the belt lies in exactly one of the two stacks. The note on top of the second stack is the largest of all in it, and `newest` is the largest of all in the first. The larger of both is the largest on the belt. The first stack has the newest parcel on top. Turning it over puts the oldest there, so the parcels leave in the order in which they came.',
      use: 'If you can combine two halves but not take anything back out. It works for the greatest common divisor or for products of matrices too, where the next way fails.',
      views: { first: { type: 'stack', label: 'first stack, new ones' }, second: { type: 'stack', label: 'second, leaving' }, notes: { type: 'stack', label: 'largest up to here' } },
      *steps({ calls }) {
        const first = [], second = [], notes = [], out = []
        let newest = 0
        const top = (s) => (s.length ? [s.length - 1] : [])
        const draw = (at, say, a = {}, b = {}, vars = {}) => ({ at, say, vars: { newest, ...vars }, first: { cells: first, tone: a }, second: { cells: second, tone: b }, notes: { cells: notes, tone: b } })
        yield draw('begin', 'New parcels go onto the first stack and leave from the second. newest is the largest weight in the first one, 0 for now.')
        for (const [verb, kg] of calls) {
          if (verb === 'load') {
            const more = kg > newest
            first.push(kg)
            newest = Math.max(newest, kg)
            out.push(null)
            yield draw('load', `load ${kg}: lay it on the first stack. ${more ? `newest becomes ${kg}.` : `newest stays ${newest}.`}`, { good: top(first) })
          } else if (verb === 'unload') {
            if (!second.length) {
              yield draw('turn', `unload: the second stack is empty. Turn over the ${parcels(first.length)} of the first one, the top one first.`, { bad: range(0, first.length) })
              while (first.length) {
                const x = first.pop(), below = notes.at(-1) ?? 0
                second.push(x)
                notes.push(Math.max(below, x))
                if (!first.length) newest = 0
                yield draw(first.length ? 'turn' : ['turn', 'clear'], `${x} moves over. ${below ? `Below it the largest was ${below}, so its note says ${Math.max(below, x)}.` : `It lies at the bottom, so its note is ${x}.`}${first.length ? '' : ' The first stack is empty, and newest is 0 again.'}`, { now: top(first) }, { good: top(second) })
              }
            }
            yield draw('unload', `${second.at(-1)} lies on top of the second stack. It leaves together with its note.`, {}, { bad: top(second) }, { answer: second.at(-1) })
            notes.pop()
            out.push(second.pop())
          } else {
            const old = notes.at(-1) ?? 0, most = Math.max(old, newest)
            out.push(most)
            yield draw('ask', `heaviest: ${old ? `the top note says ${old}` : 'the second stack is empty'}, and newest is ${newest}. The answer is ${most}.`, {}, { kept: top(second) }, { answer: most })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Belt:
    def __init__(self):
        self.first = []                          #@ begin
        # pairs: weight, largest up to here
        self.second = []
        self.newest = 0                          #@ begin

    def load(self, kg):
        self.first.append(kg)                    #@ load
        self.newest = max(self.newest, kg)       #@ load

    def unload(self):
        if not self.second:                      #@ turn
            while self.first:                    #@ turn
                kg = self.first.pop()            #@ turn
                self.second.append((kg, max(kg, self.noted())))   #@ turn
            self.newest = 0                      #@ clear
        return self.second.pop()[0]              #@ unload

    def noted(self):
        return self.second[-1][1] if self.second else 0

    def heaviest(self):
        return max(self.noted(), self.newest)    #@ ask
`,
        js: `
class Belt {
  constructor() {
    this.first = [];                             //@ begin
    // each with the largest up to here
    this.second = [];
    this.newest = 0;                             //@ begin
  }
  load(kg) {
    this.first.push(kg);                         //@ load
    this.newest = Math.max(this.newest, kg);     //@ load
  }
  unload() {
    if (!this.second.length) {                   //@ turn
      while (this.first.length) {                //@ turn
        const kg = this.first.pop();             //@ turn
        this.second.push({ kg, most: Math.max(kg, this.noted()) });   //@ turn
      }
      this.newest = 0;                           //@ clear
    }
    return this.second.pop().kg;                 //@ unload
  }
  noted() {
    const n = this.second.length;
    return n ? this.second[n - 1].most : 0;
  }
  heaviest() {
    return Math.max(this.noted(), this.newest);  //@ ask
  }
}
`,
        java: `
import java.util.*;

class Belt {
  private final Deque<Integer> first = new ArrayDeque<>();   //@ begin
  // weight, largest up to here
  private final Deque<int[]> second = new ArrayDeque<>();
  private int newest = 0;                        //@ begin

  void load(int kg) {
    first.push(kg);                              //@ load
    newest = Math.max(newest, kg);               //@ load
  }

  int unload() {
    if (second.isEmpty()) {                      //@ turn
      while (!first.isEmpty()) {                 //@ turn
        int kg = first.pop();                    //@ turn
        second.push(new int[]{kg, Math.max(kg, noted())});   //@ turn
      }
      newest = 0;                                //@ clear
    }
    return second.pop()[0];                      //@ unload
  }

  private int noted() {
    return second.isEmpty() ? 0 : second.peek()[1];
  }

  int heaviest() {
    return Math.max(noted(), newest);            //@ ask
  }
}
`,
        cpp: `
#include <algorithm>
#include <utility>
#include <vector>
using namespace std;

class Belt {
  vector<int> first;                             //@ begin
  // weight, largest up to here
  vector<pair<int, int>> second;
  int newest = 0;                                //@ begin

  int noted() {
    return second.empty() ? 0 : second.back().second;
  }

 public:
  void load(int kg) {
    first.push_back(kg);                         //@ load
    newest = max(newest, kg);                    //@ load
  }

  int unload() {
    if (second.empty()) {                        //@ turn
      while (!first.empty()) {                   //@ turn
        int kg = first.back();                   //@ turn
        first.pop_back();                        //@ turn
        second.push_back({kg, max(kg, noted())});   //@ turn
      }
      newest = 0;                                //@ clear
    }
    int kg = second.back().first;                //@ unload
    second.pop_back();                           //@ unload
    return kg;
  }

  int heaviest() {
    return max(noted(), newest);                 //@ ask
  }
};
`,
      },
    },
    {
      id: 'a-second-queue-of-hopes',
      name: 'A second queue that only falls',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Each parcel enters the second queue once and leaves it once, at one end or the other. A question reads its front and nothing else.',
      idea: [
        'As soon as a heavier parcel lies behind a lighter one, the lighter one can never be the heaviest again. It leaves earlier, and until then the other one is there as well.',
        'So keep a second queue with only those weights that still have a chance. A new parcel first drives away all lighter ones at its back and then joins. What remains falls from front to back, and the heaviest stands in front.',
        'When a parcel leaves the belt, look whether it is the one in front of the second queue. Only then it leaves there too.',
      ],
      right: 'The front of the second queue is never smaller than anything on the belt: whoever is missing there was driven away by a heavier parcel that came later and is therefore still on the belt. Equal weights do not drive each other away. So for each parcel with the largest weight there is one entry, and it disappears exactly when this parcel leaves.',
      use: 'For the largest or smallest value of a window that moves over a list. The window is a queue, and this is the usual way to know its maximum.',
      views: { belt: { type: 'queue', label: 'belt, pale: no chance any more' }, hopes: { type: 'queue', label: 'can still be the heaviest' } },
      *steps({ calls }) {
        const belt = [], hopes = [], places = [], out = []
        let left = 0
        // On the belt, parcels without a chance are pale. places holds the arrival numbers of those in the second queue.
        const draw = (at, say, a = {}, b = {}, vars = {}) => {
          const taken = Object.values(a).flat(), pale = range(0, belt.length).filter((i) => !places.includes(left + i) && !taken.includes(i))
          return { at, say, vars: { parcels: belt.length, ...vars }, belt: { cells: belt, tone: { ...a, gone: pale } }, hopes: { cells: hopes, tone: b } }
        }
        yield draw('begin', 'Next to the belt we keep a second queue: only the parcels that can still become the heaviest one day.')
        for (const [verb, kg] of calls) {
          if (verb === 'load') {
            belt.push(kg)
            out.push(null)
            while (hopes.length && hopes.at(-1) < kg) {
              yield draw('drive', `load ${kg}: the ${hopes.at(-1)} at the back is lighter and leaves the belt earlier. It has no chance any more.`, { now: [belt.length - 1] }, { bad: [hopes.length - 1] })
              hopes.pop()
              places.pop()
            }
            const last = hopes.at(-1)
            hopes.push(kg)
            places.push(left + belt.length - 1)
            yield draw('join', last === undefined ? `${kg} joins the second queue and stands in front there. It is the heaviest now.` : last === kg ? `load ${kg}: the ${last} at the back is equally heavy and stays. The new one joins behind it.` : `load ${kg}: the ${last} at the back is heavier, but it leaves earlier. So the ${kg} still has a chance and joins.`, { now: [belt.length - 1] }, { good: [hopes.length - 1] })
          } else if (verb === 'unload') {
            const x = belt[0], both = hopes[0] === x
            yield draw(both ? ['unload', 'both'] : 'unload', both ? `unload: the ${x} leaves the belt. It stands in front of the second queue as well, so it leaves there too.` : `unload: the ${x} leaves the belt. In front of the second queue stands ${hopes[0]}, so nothing changes there.`, { bad: [0] }, both ? { bad: [0] } : { kept: [0] }, { answer: x })
            out.push(belt.shift())
            left++
            if (both) { hopes.shift(); places.shift() }
          } else {
            out.push(hopes[0])
            yield draw('ask', `heaviest: read the front of the second queue. The answer is ${hopes[0]}.`, {}, { good: [0] }, { answer: hopes[0] })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import deque

class Belt:
    def __init__(self):
        self.belt = deque()                      #@ begin
        self.hopes = deque()                     #@ begin

    def load(self, kg):
        self.belt.append(kg)
        while self.hopes and self.hopes[-1] < kg:   #@ drive
            self.hopes.pop()                     #@ drive
        self.hopes.append(kg)                    #@ join

    def unload(self):
        kg = self.belt.popleft()                 #@ unload
        if self.hopes[0] == kg:                  #@ both
            self.hopes.popleft()                 #@ both
        return kg

    def heaviest(self):
        return self.hopes[0]                     #@ ask
`,
        js: `
// a list that remembers its front
class Queue {
  constructor() {
    this.items = [];
    this.front = 0;
  }
  get empty() { return this.front === this.items.length; }
  get first() { return this.items[this.front]; }
  get last() { return this.items[this.items.length - 1]; }
}

class Belt {
  constructor() {
    this.belt = new Queue();                     //@ begin
    this.hopes = new Queue();                    //@ begin
  }
  load(kg) {
    this.belt.items.push(kg);
    while (!this.hopes.empty && this.hopes.last < kg) {   //@ drive
      this.hopes.items.pop();                    //@ drive
    }
    this.hopes.items.push(kg);                   //@ join
  }
  unload() {
    const kg = this.belt.first;                  //@ unload
    this.belt.front++;                           //@ unload
    if (this.hopes.first === kg) {               //@ both
      this.hopes.front++;                        //@ both
    }
    return kg;
  }
  heaviest() {
    return this.hopes.first;                     //@ ask
  }
}
`,
        java: `
import java.util.*;

class Belt {
  private final Deque<Integer> belt = new ArrayDeque<>();    //@ begin
  private final Deque<Integer> hopes = new ArrayDeque<>();   //@ begin

  void load(int kg) {
    belt.addLast(kg);
    while (!hopes.isEmpty() && hopes.peekLast() < kg) {   //@ drive
      hopes.removeLast();                        //@ drive
    }
    hopes.addLast(kg);                           //@ join
  }

  int unload() {
    int kg = belt.removeFirst();                 //@ unload
    if (hopes.peekFirst() == kg) {               //@ both
      hopes.removeFirst();                       //@ both
    }
    return kg;
  }

  int heaviest() {
    return hopes.peekFirst();                    //@ ask
  }
}
`,
        cpp: `
#include <deque>
using namespace std;

class Belt {
  deque<int> belt, hopes;                        //@ begin

 public:
  void load(int kg) {
    belt.push_back(kg);
    while (!hopes.empty() && hopes.back() < kg) {   //@ drive
      hopes.pop_back();                          //@ drive
    }
    hopes.push_back(kg);                         //@ join
  }

  int unload() {
    int kg = belt.front();                       //@ unload
    belt.pop_front();                            //@ unload
    if (hopes.front() == kg) {                   //@ both
      hopes.pop_front();                         //@ both
    }
    return kg;
  }

  int heaviest() {
    return hopes.front();                        //@ ask
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Remembers the maximum in one variable',
      js: `
class Belt {
  constructor() { this.belt = []; this.most = 0; }
  load(kg) { this.belt.push(kg); this.most = Math.max(this.most, kg); }
  unload() { return this.belt.shift(); }
  heaviest() { return this.most; }
}
`,
    },
    {
      name: 'Drives away equally heavy parcels too',
      js: `
class Belt {
  constructor() { this.belt = []; this.hopes = []; }
  load(kg) {
    this.belt.push(kg);
    while (this.hopes.length && this.hopes[this.hopes.length - 1] <= kg) this.hopes.pop();
    this.hopes.push(kg);
  }
  unload() {
    const kg = this.belt.shift();
    if (this.hopes[0] === kg) this.hopes.shift();
    return kg;
  }
  heaviest() { return this.hopes[0] ?? 0; }
}
`,
    },
    {
      name: 'Takes one off both queues each time',
      js: `
class Belt {
  constructor() { this.belt = []; this.hopes = []; }
  load(kg) {
    this.belt.push(kg);
    while (this.hopes.length && this.hopes[this.hopes.length - 1] < kg) this.hopes.pop();
    this.hopes.push(kg);
  }
  unload() { this.hopes.shift(); return this.belt.shift(); }
  heaviest() { return this.hopes[0] ?? 0; }
}
`,
    },
    {
      name: 'Takes off the parcel that came last',
      js: `
class Belt {
  constructor() { this.belt = []; this.most = []; }
  load(kg) { this.belt.push(kg); this.most.push(Math.max(kg, this.most[this.most.length - 1] ?? 0)); }
  unload() { this.most.pop(); return this.belt.pop(); }
  heaviest() { return this.most[this.most.length - 1]; }
}
`,
    },
  ],
  mistakes: [
    { title: 'One variable for the maximum', text: 'It can only rise. When the heaviest parcel leaves, nobody knows the second heaviest. You would have to search the belt, and with falling weights that happens at every `unload`.', wrong: 'Remembers the maximum in one variable', shows: { calls: [['load', 8], ['load', 3], ['unload'], ['heaviest']] } },
    { title: 'Driving away equal weights', text: 'Two parcels with 7 kg need two entries. If the first entry was driven away, the second one disappears when the first parcel leaves, although a 7 is still on the belt.', wrong: 'Drives away equally heavy parcels too', shows: { calls: [['load', 7], ['load', 7], ['unload'], ['heaviest']] } },
    { title: 'Taking away the entry without looking', text: 'Light parcels often have no entry any more. If each `unload` also takes one from the second queue, the entry of a parcel that is still there gets lost.', wrong: 'Takes one off both queues each time', shows: { calls: [['load', 2], ['load', 6], ['unload'], ['heaviest']] } },
    { title: 'Using the stack that knows its maximum as it is', text: 'With a stack the newest parcel leaves first, and then one note for each is enough. On a belt the oldest leaves, and this is what makes the question harder.', wrong: 'Takes off the parcel that came last', shows: { calls: [['load', 5], ['load', 9], ['unload']] } },
  ],
  questions: [
    { q: 'How can load be quick if it has a loop?', a: 'One call can drive away many entries. But each parcel joins the second queue only once, so it can be driven away only once. Over all n calls the loop runs at most n times. This is called amortised constant time.' },
    { q: 'What does this have to do with sliding windows?', a: 'A window that moves over a list is a queue: one number comes in at the back, one leaves in front. With this class the largest value of every window is found by a call of `load`, `unload` and `heaviest` for each step.' },
    { q: 'Could a heap do it?', a: 'Yes, if each entry knows its place on the belt. When the top of the heap has left the belt already, throw it away and look at the next. That takes log n for each call and is longer than the second queue.' },
    { q: 'Which of the two quick ways should I learn?', a: 'The second queue is shorter and is asked for more often. The two stacks help in more cases: they only need a rule to combine two results, not an order in which something can be driven away.' },
    { q: 'How do I get the smallest weight as well?', a: 'Keep a third queue that only rises: a new parcel drives away all heavier ones at its back. The parcels on the belt stay the same, and each question reads the front of its own queue.' },
  ],
}
