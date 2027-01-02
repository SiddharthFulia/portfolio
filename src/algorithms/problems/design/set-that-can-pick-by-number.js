const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = ['there is nothing to compare with. It goes to place 0.', 'the ticket inside is another one. So it goes to the end.', 'both tickets inside are others. So it goes to the end.']

export default {
  rank: 431,
  title: 'A set that can pick by number',
  known: ['randomized set', 'swap with the last'],
  also: ['insert delete getrandom o(1)', 'random element of a set', 'raffle drum'],
  level: 'medium',
  sections: ['hashing'],
  tags: ['design', 'hash map', 'randomness'],
  topics: ['hash-tables', 'arrays'],
  about: 'Raffle tickets go into a drum and are taken back out. At any moment you want to draw one of them, each with the same chance.',

  task: [
    'Tickets with numbers on them lie in a raffle drum, none of them twice. Build a class `Drum`. `add(x)` puts in the ticket x and returns `true`, or `false` if it is there already. `remove(x)` takes it out and returns `true`, or `false` if it is not there.',
    '`pick(r)` returns the ticket at place `r`, counted from 0. Whoever draws rolls a random `r` below the number of tickets, so all have the same chance. The ticket stays inside.',
    'To make the answers comparable, the order is fixed: a new ticket goes to the end. If one is taken out, the last ticket moves into its place.',
  ],
  call: {
    kind: 'class',
    name: 'Drum',
    takes: { calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 50000, most: 12 } },
    does: { add: { takes: { x: 'int' }, gives: 'bool' }, remove: { takes: { x: 'int' }, gives: 'bool' }, pick: { takes: { r: 'int' }, gives: 'int' } },
    valid({ calls }) {
      const inside = new Set()
      for (const [verb, x] of calls) {
        if (verb === 'add') inside.add(x)
        else if (verb === 'remove') inside.delete(x)
        else if (x >= inside.size) return inside.size ? `pick ${x} asks for a place that does not exist: ${inside.size === 1 ? 'one ticket is' : `${inside.size} tickets are`} inside, so r goes up to ${inside.size - 1}.` : `pick ${x} is called while the drum is empty.`
      }
    },
  },
  examples: [
    { in: { calls: [['add', 14], ['add', 27], ['add', 35], ['add', 27], ['add', 42], ['remove', 27], ['pick', 1], ['pick', 2], ['remove', 27], ['remove', 42], ['pick', 1]] }, out: [true, true, true, false, true, true, 42, 35, false, true, 35], why: 'The 27 is there already, so the second time brings `false`. When it is taken out of place 1, the last ticket, 42, moves there. Later the 42 leaves, and the 35 takes its place.' },
    { in: { calls: [['add', 6], ['remove', 6], ['add', 6], ['pick', 0]] }, out: [true, true, true, 6], why: 'A ticket that was taken out may come back.' },
    { in: { calls: [['remove', 3], ['add', 8], ['add', 5], ['remove', 5], ['pick', 0], ['add', 5], ['pick', 1]] }, out: [false, true, true, true, 8, true, 5], why: 'The 5 is the last ticket when it is taken out, so no other one has to move.' },
  ],
  limits: [
    { is: 'Up to 50,000 calls', so: 'Every call should need the same few steps, no matter how many tickets there are.' },
    { is: 'Ticket numbers from 0 to 1,000,000,000', so: 'They are too large to serve as places in a list. A map takes them as keys.' },
    { is: '`pick` only with a place that is taken', so: 'You need not check whether there is a ticket at place r.', met: () => true },
  ],
  hints: [
    'A map finds a ticket at once but has no places. A list has places but has to be searched for a ticket. Can you use both?',
    'A gap in the middle of a list is costly if everything behind it moves up. Does the order of the tickets matter for a draw?',
    'If the last ticket fills the gap, only one ticket moves. What does the map have to learn about that?',
  ],
  asks: {
    views: { drum: { type: 'row', label: 'tickets by place' } },
    *steps() {
      const draw = (say, tickets, tone = {}, vars = {}) => ({ say, vars, drum: { cells: tickets, tone } })
      yield draw('Four tickets were put in one after the other. A second 27 is turned away with false.', [14, 27, 35, 42], { kept: [1] }, { answer: false })
      yield draw('A draw rolls a random place, here 0 to 3. Each ticket has exactly one place, so all have the same chance.', [14, 27, 35, 42], { now: [2] }, { r: 2 })
      yield draw('remove 27: that leaves a gap at place 1. With a gap, some rolls would draw nothing.', [14, null, 35, 42], { bad: [1] })
      yield draw('So the last ticket, 42, moves into the gap. The others stay where they are.', [14, 42, 35], { good: [1] }, { answer: true })
      yield draw('pick 1 returns 42 now, and pick 2 returns 35.', [14, 42, 35], { now: [1] }, { r: 1, answer: 42 })
      yield draw('remove 27 once more: it is not there, so the answer is false and nothing moves.', [14, 42, 35], {}, { answer: false })
      yield draw('remove 42: the last ticket, 35, takes place 1.', [14, 35], { good: [1] }, { answer: true })
    },
  },
  hidden: [
    { name: 'The only ticket goes and another comes', in: { calls: [['add', 1], ['remove', 1], ['add', 2], ['pick', 0]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Taking out from an empty drum', in: { calls: [['remove', 9], ['remove', 9]] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'The first one goes, the last moves in', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['remove', 1], ['pick', 0], ['pick', 1], ['pick', 2]] }, breaks: 'Code that lets all later tickets move up by one.', catches: ['Lets all later tickets move up by one'] },
    { name: 'The moved ticket goes as well', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['remove', 1], ['remove', 4], ['pick', 0], ['pick', 1]] }, breaks: 'Code that does not note the new place of the moved ticket.', catches: ['Lets all later tickets move up by one', 'Does not note the new place of the moved ticket'] },
    { name: 'The last ticket goes and returns', in: { calls: [['add', 1], ['add', 2], ['remove', 2], ['remove', 2], ['add', 2], ['pick', 1]] }, breaks: 'Code that deletes first and then notes the place of the last one.', catches: ['Deletes first and then notes the place of the last one'] },
    { name: 'The same ticket three times', in: { calls: [['add', 5], ['add', 5], ['add', 5], ['remove', 5], ['remove', 5]] }, breaks: 'Code that puts in a ticket that is already there, or that deletes first and then notes the place of the last one.', catches: ['Puts in a ticket that is already there', 'Deletes first and then notes the place of the last one'] },
    { name: 'Two moves in a row to one place', in: { calls: [['add', 1], ['add', 2], ['add', 3], ['add', 4], ['add', 5], ['remove', 2], ['remove', 5], ['pick', 1], ['remove', 4], ['pick', 1]] }, breaks: 'Code that does not note the new place of the moved ticket, or that lets all later tickets move up by one.', catches: ['Lets all later tickets move up by one', 'Does not note the new place of the moved ticket'] },
    { name: 'Smallest and largest numbers', in: { calls: [['add', 0], ['add', 1000000000], ['add', 0], ['remove', 0], ['pick', 0]] }, breaks: 'Code that puts in a ticket that is already there.', catches: ['Puts in a ticket that is already there'] },
    { name: 'Ticket 0 is not there', in: { calls: [['remove', 0]] }, breaks: 'Code that takes the last ticket out without looking whether there is any.' },
    { name: 'Random, size 50,000', size: 50000, make: 'random', breaks: 'Code that does not note the new place of the moved ticket, or that lets all later tickets move up by one.', catches: ['Lets all later tickets move up by one', 'Does not note the new place of the moved ticket', 'Puts in a ticket that is already there'], near: ['a-list-that-is-searched: python, java'] },
    { name: 'Hardest, size 50,000', size: 50000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “One list that is searched through” runs out of time here in Python.', catches: ['a-list-that-is-searched: python', 'Puts in a ticket that is already there'], near: ['a-list-that-is-searched: js, java'] },
  ],
  random(r, n = r.int(4, 12)) {
    const top = n > 12 ? n : 6, tickets = [], place = new Map()
    return { calls: r.list(n, () => {
      const verb = r.pick(['add', 'add', 'add', 'remove', 'remove', 'pick'])
      if (verb === 'pick' && tickets.length) return ['pick', r.int(0, tickets.length - 1)]
      const x = r.int(1, top)
      if (verb === 'remove') {
        if (place.has(x)) { const at = place.get(x), last = tickets.pop(); if (last !== x) { tickets[at] = last; place.set(last, at) } place.delete(x) }
        return ['remove', x]
      }
      if (!place.has(x)) { place.set(x, tickets.length); tickets.push(x) }
      return ['add', x]
    }) }
  },
  worst(n) {
    const most = Math.floor(n * 0.9) // each new ticket is looked for in the whole list
    return { calls: Array.from({ length: n }, (_, i) => (i < most ? ['add', i] : i % 3 ? ['add', most - 1 - (i % 50)] : i % 2 ? ['remove', i] : ['pick', (i * 7) % most])) }
  },

  approaches: [
    {
      id: 'a-list-that-is-searched',
      name: 'One list that is searched through',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. Drawing is a single look. But before a ticket goes in or out, the whole list has to be searched for it.',
      idea: 'Keep the tickets in a list. Before one is added, look whether it is in there already. To take one out, search its place, write the last ticket over it and shorten the list by one. Drawing reads the place r.',
      right: 'The list never holds a ticket twice, because each one is searched for before it goes in. And it never has a gap, because the last ticket fills it. So the places 0 to size − 1 are exactly the tickets, each once.',
      use: 'For a few dozen tickets. It also shows clearly that only the search is slow, not the moving.',
      views: { drum: { type: 'row', label: 'tickets by place' } },
      *steps({ calls }) {
        const tickets = [], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { size: tickets.length, ...vars }, drum: { cells: tickets, tone } })
        yield draw('begin', 'All tickets lie in one list. To add or remove one, we first have to search whether and where it is there.')
        for (const [verb, x] of calls) {
          if (verb === 'pick') {
            out.push(tickets[x])
            yield draw('pick', `pick ${x}: at place ${x} lies ${tickets[x]}. No search is needed.`, { good: [x] }, { r: x, answer: tickets[x] })
            continue
          }
          const place = tickets.indexOf(x), seen = range(0, place < 0 ? tickets.length : place)
          if (verb === 'add') {
            if (place >= 0) {
              out.push(false)
              yield draw(['inside', 'twice'], `add ${x}: the search through the list meets a ${x} at place ${place}. Twice is not allowed, so the answer is false.`, { gone: seen, bad: [place] }, { answer: false })
              continue
            }
            tickets.push(x)
            out.push(true)
            yield draw(['inside', 'add'], `add ${x}: ${FIRST[tickets.length - 1] ?? `it is compared with all ${tickets.length - 1} tickets, and none is the same. It goes to the end.`}`, { gone: seen, good: [tickets.length - 1] }, { answer: true })
            continue
          }
          if (place < 0) {
            out.push(false)
            yield draw(['search', 'absent'], `remove ${x}: ${tickets.length ? 'the whole list is searched, and it is not there' : 'there is no ticket at all'}. The answer is false.`, { gone: seen }, { answer: false })
            continue
          }
          yield draw(['search', 'place'], `remove ${x}: the search finds it at place ${place}.`, { gone: seen, bad: [place] }, { place })
          const last = tickets.pop()
          out.push(true)
          if (last !== x) tickets[place] = last
          yield draw('fill', last === x ? `It is the last ticket anyway, so the list just becomes shorter.` : `The last ticket, ${last}, is written over it, and the list becomes one shorter.`, last === x ? {} : { good: [place] }, { place, answer: true })
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Drum:
    def __init__(self):
        self.tickets = []                        #@ begin

    def add(self, x):
        if x in self.tickets:                    #@ inside
            return False                         #@ twice
        self.tickets.append(x)                   #@ add
        return True                              #@ add

    def remove(self, x):
        if x not in self.tickets:                #@ search
            return False                         #@ absent
        place = self.tickets.index(x)            #@ place
        self.tickets[place] = self.tickets[-1]   #@ fill
        self.tickets.pop()                       #@ fill
        return True

    def pick(self, r):
        return self.tickets[r]                   #@ pick
`,
        js: `
class Drum {
  constructor() {
    this.tickets = [];                           //@ begin
  }
  add(x) {
    if (this.tickets.includes(x)) return false;  //@ inside twice
    this.tickets.push(x);                        //@ add
    return true;                                 //@ add
  }
  remove(x) {
    const place = this.tickets.indexOf(x);       //@ search place
    if (place < 0) return false;                 //@ search absent
    this.tickets[place] = this.tickets[this.tickets.length - 1];   //@ fill
    this.tickets.pop();                          //@ fill
    return true;
  }
  pick(r) {
    return this.tickets[r];                      //@ pick
  }
}
`,
        java: `
import java.util.*;

class Drum {
  private final List<Integer> tickets = new ArrayList<>();   //@ begin

  boolean add(int x) {
    if (tickets.contains(x)) return false;       //@ inside twice
    tickets.add(x);                              //@ add
    return true;                                 //@ add
  }

  boolean remove(int x) {
    int place = tickets.indexOf(x);              //@ search place
    if (place < 0) return false;                 //@ search absent
    tickets.set(place, tickets.get(tickets.size() - 1));   //@ fill
    tickets.remove(tickets.size() - 1);          //@ fill
    return true;
  }

  int pick(int r) {
    return tickets.get(r);                       //@ pick
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Drum {
  vector<int> tickets;                           //@ begin

 public:
  bool add(int x) {
    if (find(tickets.begin(), tickets.end(), x) != tickets.end()) return false;   //@ inside twice
    tickets.push_back(x);                        //@ add
    return true;                                 //@ add
  }

  bool remove(int x) {
    auto place = find(tickets.begin(), tickets.end(), x);   //@ search place
    if (place == tickets.end()) return false;    //@ search absent
    *place = tickets.back();                     //@ fill
    tickets.pop_back();                          //@ fill
    return true;
  }

  int pick(int r) {
    return tickets[r];                           //@ pick
  }
};
`,
      },
    },
    {
      id: 'list-and-map-together',
      name: 'A list for the places, a map for the tickets',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n calls in total. Every call needs one look into the map, one into the list and at most two writes in each. There is no loop in the whole class.',
      idea: [
        'The list can say which ticket lies at place r. The map can say at which place the ticket x lies. Each one answers the question that is slow for the other, so keep both.',
        'Adding writes into both. Taking out asks the map for the place, writes the last ticket of the list there and shortens the list.',
        'The moved ticket has a new place now, and the map has to be told. This one line is what most first attempts forget.',
      ],
      right: 'After each call one thing holds: for every ticket x in the list, the map holds the place at which x lies, and nothing else. Adding keeps it true. Taking out changes the place of one ticket only, the last one, and its entry is corrected. So the map never has to be searched or built anew.',
      use: 'For any random choice from a changing set, such as the next song or a server to ask. Filling a gap with the last element helps wherever the order in a list does not matter.',
      views: { drum: { type: 'row', label: 'list: tickets by place' }, place: { type: 'map', label: 'map: ticket and its place' } },
      *steps({ calls }) {
        const tickets = [], place = new Map(), out = []
        const draw = (at, say, tone = {}, mapTone = {}, vars = {}) => ({ at, say, vars: { size: tickets.length, ...vars }, drum: { cells: tickets, tone }, place: { pairs: [...place], tone: mapTone } })
        yield draw('begin', 'The list tells which ticket lies at a place, the map tells at which place a ticket lies. So nothing has to be searched.')
        for (const [verb, x] of calls) {
          if (verb === 'pick') {
            out.push(tickets[x])
            yield draw('pick', `pick ${x}: the list knows it at once. Place ${x} holds ${tickets[x]}.`, { good: [x] }, {}, { r: x, answer: tickets[x] })
          } else if (verb === 'add' && place.has(x)) {
            out.push(false)
            yield draw('double', `add ${x}: the map has it already, at place ${place.get(x)}. The answer is false.`, { kept: [place.get(x)] }, { bad: [x] }, { answer: false })
          } else if (verb === 'add') {
            place.set(x, tickets.length)
            tickets.push(x)
            out.push(true)
            yield draw('add', `add ${x}: the map does not know it. Write ${tickets.length - 1} into the map as its place, and append it to the list.`, { good: [tickets.length - 1] }, { good: [x] }, { answer: true })
          } else if (!place.has(x)) {
            out.push(false)
            yield draw('missing', `remove ${x}: the map has no entry for it. The answer is false.`, {}, {}, { answer: false })
          } else {
            const at = place.get(x), last = tickets.at(-1)
            yield draw('find', `remove ${x}: the map says place ${at}. ${last === x ? 'That is the last ticket.' : `The last ticket is ${last}.`}`, { bad: [at], ...(last === x ? {} : { now: [tickets.length - 1] }) }, { bad: [x] }, { at, last })
            tickets[at] = last
            tickets.pop()
            place.set(last, at)
            place.delete(x)
            out.push(true)
            yield draw(['fill', 'forget'], last === x ? `Nobody has to move. The ${x} leaves the list and the map.` : `The ${last} moves to place ${at}, and the map notes this. Then the entry of the ${x} is deleted.`, last === x ? {} : { good: [at] }, last === x ? {} : { good: [last] }, { at, last, answer: true })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class Drum:
    def __init__(self):
        self.tickets = []                        #@ begin
        self.place = {}                          #@ begin

    def add(self, x):
        if x in self.place:                      #@ double
            return False                         #@ double
        self.place[x] = len(self.tickets)        #@ add
        self.tickets.append(x)                   #@ add
        return True

    def remove(self, x):
        if x not in self.place:                  #@ missing
            return False                         #@ missing
        at, last = self.place[x], self.tickets[-1]   #@ find
        self.tickets[at] = last                  #@ fill
        self.place[last] = at                    #@ fill
        self.tickets.pop()                       #@ forget
        del self.place[x]                        #@ forget
        return True

    def pick(self, r):
        return self.tickets[r]                   #@ pick
`,
        js: `
class Drum {
  constructor() {
    this.tickets = [];                           //@ begin
    this.place = new Map();                      //@ begin
  }
  add(x) {
    if (this.place.has(x)) return false;         //@ double
    this.place.set(x, this.tickets.length);      //@ add
    this.tickets.push(x);                        //@ add
    return true;
  }
  remove(x) {
    if (!this.place.has(x)) return false;        //@ missing
    const at = this.place.get(x);                //@ find
    const last = this.tickets[this.tickets.length - 1];   //@ find
    this.tickets[at] = last;                     //@ fill
    this.place.set(last, at);                    //@ fill
    this.tickets.pop();                          //@ forget
    this.place.delete(x);                        //@ forget
    return true;
  }
  pick(r) {
    return this.tickets[r];                      //@ pick
  }
}
`,
        java: `
import java.util.*;

class Drum {
  private final List<Integer> tickets = new ArrayList<>();      //@ begin
  private final Map<Integer, Integer> place = new HashMap<>();   //@ begin

  boolean add(int x) {
    if (place.containsKey(x)) return false;      //@ double
    place.put(x, tickets.size());                //@ add
    tickets.add(x);                              //@ add
    return true;
  }

  boolean remove(int x) {
    if (!place.containsKey(x)) return false;     //@ missing
    int at = place.get(x);                       //@ find
    int last = tickets.get(tickets.size() - 1);  //@ find
    tickets.set(at, last);                       //@ fill
    place.put(last, at);                         //@ fill
    tickets.remove(tickets.size() - 1);          //@ forget
    place.remove(x);                             //@ forget
    return true;
  }

  int pick(int r) {
    return tickets.get(r);                       //@ pick
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class Drum {
  vector<int> tickets;                           //@ begin
  unordered_map<int, int> place;                 //@ begin

 public:
  bool add(int x) {
    if (place.count(x)) return false;            //@ double
    place[x] = tickets.size();                   //@ add
    tickets.push_back(x);                        //@ add
    return true;
  }

  bool remove(int x) {
    if (!place.count(x)) return false;           //@ missing
    int at = place[x], last = tickets.back();    //@ find
    tickets[at] = last;                          //@ fill
    place[last] = at;                            //@ fill
    tickets.pop_back();                          //@ forget
    place.erase(x);                              //@ forget
    return true;
  }

  int pick(int r) {
    return tickets[r];                           //@ pick
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets all later tickets move up by one',
      js: `
class Drum {
  constructor() { this.list = []; }
  add(x) { if (this.list.includes(x)) return false; this.list.push(x); return true; }
  remove(x) {
    const i = this.list.indexOf(x);
    if (i < 0) return false;
    this.list.splice(i, 1);
    return true;
  }
  pick(r) { return this.list[r]; }
}
`,
    },
    {
      name: 'Does not note the new place of the moved ticket',
      js: `
class Drum {
  constructor() { this.list = []; this.place = new Map(); }
  add(x) { if (this.place.has(x)) return false; this.place.set(x, this.list.length); this.list.push(x); return true; }
  remove(x) {
    if (!this.place.has(x)) return false;
    const last = this.list.pop(), at = this.place.get(x);
    if (at < this.list.length) this.list[at] = last;
    this.place.delete(x);
    return true;
  }
  pick(r) { return this.list[r] ?? -1; }
}
`,
    },
    {
      name: 'Puts in a ticket that is already there',
      js: `
class Drum {
  constructor() { this.list = []; }
  add(x) { this.list.push(x); return true; }
  remove(x) {
    const i = this.list.indexOf(x);
    if (i < 0) return false;
    this.list[i] = this.list[this.list.length - 1];
    this.list.pop();
    return true;
  }
  pick(r) { return this.list[r]; }
}
`,
    },
    {
      name: 'Deletes first and then notes the place of the last one',
      js: `
class Drum {
  constructor() { this.list = []; this.place = new Map(); }
  add(x) { if (this.place.has(x)) return false; this.place.set(x, this.list.length); this.list.push(x); return true; }
  remove(x) {
    if (!this.place.has(x)) return false;
    const at = this.place.get(x), last = this.list[this.list.length - 1];
    this.list[at] = last;
    this.list.pop();
    this.place.delete(x);
    this.place.set(last, at);
    return true;
  }
  pick(r) { return this.list[r] ?? -1; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Closing the gap by moving up', text: 'It keeps the order, but every ticket behind the gap gets a new place, and the map would have to learn all of them. Since the order does not matter for a draw, a single move is enough.', wrong: 'Lets all later tickets move up by one', shows: { calls: [['add', 1], ['add', 2], ['add', 3], ['remove', 1], ['pick', 0]] } },
    { title: 'Forgetting the map when a ticket moves', text: 'The last ticket lies somewhere else now. If the map still knows the old place, the damage only shows later, when this ticket is taken out. Such mistakes are hard to find, so write both changes side by side.', wrong: 'Does not note the new place of the moved ticket', shows: { calls: [['add', 1], ['add', 2], ['add', 3], ['remove', 1], ['remove', 3], ['pick', 0]] } },
    { title: 'Deleting in the wrong order', text: 'If the ticket that leaves is the last one, both lines in the map are about the same key. Note the new place first and delete afterwards. The other way round the ticket comes back to life in the map.', wrong: 'Deletes first and then notes the place of the last one', shows: { calls: [['add', 4], ['remove', 4], ['remove', 4]] } },
    { title: 'Not checking for doubles', text: 'A ticket that lies in the drum twice has twice the chance. And after one of them is taken out, the other is still there, although it should be gone.', wrong: 'Puts in a ticket that is already there', shows: { calls: [['add', 4], ['add', 4], ['remove', 4], ['remove', 4]] } },
  ],
  questions: [
    { q: 'Why does pick get the number and not roll it itself?', a: 'Because a random answer cannot be compared with an expected one. In a real program `pick` would roll the number itself, with `Math.floor(Math.random() * size)` or `randrange(size)`. Everything else stays as it is.' },
    { q: 'Why not draw from the set directly?', a: 'A set or a map has no places, so there is no way to jump to the r-th entry. You would have to walk through r of them, or copy all into a list first. Both take longer the more tickets there are.' },
    { q: 'What if a ticket may be in the drum several times?', a: 'Then the map holds a set of places for each number. Taking one out takes any one place out of its set. If that is not the last place, the last ticket moves there, and in its set the new place replaces the old one.' },
    { q: 'How do I draw several different tickets?', a: 'Draw one, exchange it with the last, and roll the next number among those in front of it. So no ticket comes twice. With the map this works like taking out, and the drawn ones can be put back at the end.' },
    { q: 'What if some tickets should have a better chance?', a: 'Then equal places are not enough. Keep running sums of the weights and look for the rolled number with a binary search. If the weights change often, a tree over the sums does it in log n steps.' },
  ],
}
