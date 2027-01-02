const marks = (n) => (n === 1 ? 'one mark' : `${n} marks`)
const fits = (room) => (room === 1 ? 'one note' : `${room} notes`)

export default {
  rank: 427,
  title: 'A store that forgets the rarest use',
  known: ['LFU cache', 'least frequently used'],
  also: ['design an lfu cache', 'cache that counts uses'],
  level: 'hard',
  sections: ['hashing', 'linked-lists'],
  tags: ['design', 'hash map', 'linked list', 'heap'],
  topics: ['hash-tables', 'linked-lists', 'heaps'],
  about: 'A board has room for a few notes. When a new one comes, the note that was used the fewest times has to make way.',

  task: [
    'A help desk pins the answers to frequent questions to a board with `room` for a fixed number of notes. Build a class `TallyStore` for it. `put(key, value)` pins up a note, or changes its value if the key is already there. `get(key)` returns the value, or -1 if there is no such note.',
    'Each use puts one mark on a note: pinning it up, reading it, changing it. If a new key comes and the board is full, the note with the fewest marks is taken down first. If several have equally few, it is the one among them that was not used for the longest time. When a note is taken down, its marks are gone too.',
  ],
  call: {
    kind: 'class',
    name: 'TallyStore',
    takes: {
      room: { type: 'int', label: 'Room', min: 1, max: 5000, most: 4 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 20000, most: 12 },
    },
    does: { put: { takes: { key: 'int', value: 'int' } }, get: { takes: { key: 'int' }, gives: 'int' } },
  },
  examples: [
    { in: { room: 3, calls: [['put', 4, 40], ['put', 7, 70], ['get', 4], ['put', 9, 90], ['get', 7], ['get', 7], ['put', 2, 20], ['get', 9], ['put', 5, 50], ['get', 4]] }, out: [null, null, 40, null, 70, 70, null, -1, null, 40], why: 'The 2 pushes out the 9, which has only one mark although it was used after the 4. Then the 5 pushes out the 2 for the same reason. The 4 has two marks and stays.' },
    { in: { room: 2, calls: [['put', 3, 30], ['put', 8, 80], ['get', 8], ['get', 3], ['put', 6, 60], ['get', 8], ['get', 3]] }, out: [null, null, 80, 30, null, -1, 30], why: '3 and 8 both have two marks. The 8 was not used for longer, so it has to go, although it came later than the 3.' },
    { in: { room: 2, calls: [['put', 1, 5], ['put', 1, 6], ['put', 2, 7], ['put', 9, 8], ['get', 1], ['get', 2]] }, out: [null, null, null, null, 6, -1], why: 'Changing the 1 counts as a use, so it has two marks. The 2 has one and makes way for the 9.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'Each call should need the same few steps, also when it pushes out a note.' },
    { is: 'Room for 1 to 5,000 notes', so: 'Looking at all marks whenever a note has to go can mean 60 million steps and more.' },
    { is: 'Keys and values between 0 and 1,000,000,000', so: 'A value is never below 0. So -1 always means that the note is missing.' },
  ],
  hints: [
    'What do you have to know about a note to decide whether it goes? There are two things, and the second only counts when the first is equal.',
    'With each use a note gets exactly one mark more. So it never jumps far in an order by marks. Where does it go?',
    'Put all notes with the same number of marks into one row, sorted by their last use. Which note leaves, and how do you find the row with the fewest marks without searching?',
  ],
  asks: {
    views: { board: { type: 'grid', label: 'board with room for 3 notes' } },
    *steps() {
      const draw = (say, notes, tone, col, vars = {}) => ({ say, vars, board: { rows: [notes.map((n) => n[1]), notes.map((n) => n[2])], top: notes.map((n) => n[0]), left: ['value', 'marks'], tone: col === undefined ? {} : { [tone]: [0, 1].map((r) => [r, col]) } } })
      yield draw('Two notes are pinned up, 4 and 7. Each gets one mark for it.', [[4, 40, 1], [7, 70, 1]])
      yield draw('get 4 returns 40, and the note gets a second mark.', [[4, 40, 2], [7, 70, 1]], 'good', 0, { answer: 40 })
      yield draw('9 is pinned up. Then the 7 is read twice and has three marks. The board is full.', [[4, 40, 2], [7, 70, 3], [9, 90, 1]], 'good', 1)
      yield draw('put 2: a note has to go. The 9 has the fewest marks, so it is taken down. That it is the newest does not help it.', [[4, 40, 2], [7, 70, 3], [9, 90, 1]], 'bad', 2)
      yield draw('The 4 was not used for the longest time, but that only counts between notes with equally few marks.', [[4, 40, 2], [7, 70, 3], [2, 20, 1]], 'kept', 0)
      yield draw('get 9 finds nothing and returns -1. If the 9 came back, it would begin at one mark again.', [[4, 40, 2], [7, 70, 3], [2, 20, 1]], 'now', undefined, { answer: -1 })
      yield draw('put 5 takes down the 2, which has one mark. So get 4 still returns 40.', [[4, 40, 3], [7, 70, 3], [5, 50, 1]], 'good', 0, { answer: 40 })
    },
  },
  hidden: [
    { name: 'A new value counts as a use', in: { room: 2, calls: [['put', 1, 10], ['put', 1, 11], ['put', 2, 20], ['put', 3, 30], ['get', 1], ['get', 2]] }, breaks: 'Code that gives no mark for a new value. Note 1 was written twice, so note 2 has to go, although it is the newer one.', catches: ['Gives no mark for a new value'] },
    { name: 'Gone, back, and gone again', in: { room: 2, calls: [['put', 1, 10], ['get', 1], ['put', 2, 20], ['get', 2], ['get', 2], ['put', 3, 30], ['put', 1, 11], ['put', 4, 40], ['get', 1], ['get', 2]] }, breaks: 'Code that remembers the marks of notes that were taken down. Note 1 begins at one again when it comes back, so it is the next to go.', catches: ['Remembers the marks of notes that were taken down'] },
    { name: 'Reading an empty board', in: { room: 3, calls: [['get', 5]] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'Room for one note only', in: { room: 1, calls: [['put', 2, 10], ['get', 2], ['get', 2], ['put', 3, 11], ['get', 2], ['get', 3]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All have one mark', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 3, 30], ['get', 1], ['get', 2], ['get', 3]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Came first, but was used last', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 2], ['get', 1], ['put', 3, 30], ['get', 1]] }, breaks: 'Code that takes the note that came first when marks are equal.', catches: ['Takes the note that came first when marks are equal'] },
    { name: 'Two changes beat one look', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['put', 1, 11], ['put', 1, 12], ['get', 2], ['put', 3, 30], ['get', 1], ['get', 2]] }, breaks: 'Code that gives no mark for a new value.', catches: ['Takes down the note that was not used for the longest time', 'Gives no mark for a new value'] },
    { name: 'It comes back and begins at one', in: { room: 2, calls: [['put', 1, 1], ['get', 1], ['put', 2, 2], ['get', 2], ['get', 2], ['put', 3, 3], ['put', 1, 4], ['put', 5, 5], ['get', 2], ['get', 1]] }, breaks: 'Code that remembers the marks of notes that were taken down.', catches: ['Takes down the note that was not used for the longest time', 'Remembers the marks of notes that were taken down'] },
    { name: 'The same, with a third note', in: { room: 3, calls: [['put', 1, 1], ['put', 2, 2], ['put', 3, 3], ['get', 2], ['get', 3], ['put', 4, 4], ['put', 1, 5], ['put', 6, 6], ['get', 1], ['get', 2]] }, breaks: 'Code that takes down the note that was not used for the longest time.', catches: ['Takes down the note that was not used for the longest time', 'Remembers the marks of notes that were taken down'] },
    { name: 'A search without result is no use', in: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 7], ['get', 2], ['put', 3, 30], ['get', 1]] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'The row with one mark runs empty', in: { room: 2, calls: [['put', 1, 1], ['put', 2, 2], ['get', 1], ['get', 2], ['get', 2], ['put', 3, 3], ['get', 1], ['get', 2]] }, breaks: '“And” where “or” is meant, or the other way round, in the one condition that matters here.' },
    { name: 'Smallest and largest numbers', in: { room: 1, calls: [['put', 0, 1000000000], ['get', 0], ['put', 1000000000, 0], ['get', 1000000000]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Equal marks, the first was used last', in: { room: 3, calls: [['put', 1, 10], ['put', 2, 20], ['put', 3, 30], ['get', 3], ['get', 2], ['get', 1], ['put', 4, 40], ['get', 3], ['get', 1]] }, breaks: 'Code that takes the note that came first when marks are equal.', catches: ['Takes the note that came first when marks are equal'] },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that takes down the note that was not used for the longest time.', catches: ['Takes down the note that was not used for the longest time'], near: ['look-at-all-marks: python'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that takes down the note that was not used for the longest time.', catches: ['Takes down the note that was not used for the longest time'], near: ['look-at-all-marks: python'] },
  ],
  random(r, n = r.int(5, 12)) {
    const room = n > 12 ? r.int(1, n >> 2) : r.int(1, 3), keys = n > 12 ? room * 2 : room + 1
    return { room, calls: r.list(n, () => (r.chance(0.5) ? ['put', r.int(1, keys), r.int(0, 99)] : ['get', r.int(1, keys)])) }
  },
  worst(n) {
    const room = Math.max(1, n >> 2)
    return { room, calls: Array.from({ length: n }, (_, i) => (i < room ? ['put', i, i] : i < 2 * room ? ['get', i - room] : i % 4 ? ['put', i, i] : ['get', (i * 7) % room])) }
  },

  approaches: [
    {
      id: 'look-at-all-marks',
      name: 'Look at all marks when the board is full',
      time: 'O(n · k)', space: 'O(k)',
      cost: 'For n calls in total, with room for k notes. Reading and changing take one look in the map. But each new note on a full board looks at all k notes.',
      idea: 'Keep a map from the key to the note. A note knows its value, its marks and the time of its last use, taken from a clock that moves on with every use. When a note has to go, walk through all of them and take the one with the fewest marks. Between equal marks take the smaller time.',
      right: 'Marks and time are brought up to date at every use, so they are always true. No two notes have the same time, therefore exactly one note comes first in this order, and a walk through all of them finds it.',
      use: 'If the board is small, or if notes are read often and hardly ever pushed out. It is the shortest way and a good check for the others.',
      views: { board: { type: 'grid', label: 'notes on the board' } },
      *steps({ room, calls }) {
        const notes = new Map(), out = []
        let time = 0
        const draw = (at, say, tone, keys = []) => {
          const all = [...notes], cols = all.map(([k], i) => (keys.includes(k) ? i : -1)).filter((i) => i >= 0)
          return { at, say, vars: { time, notes: notes.size }, board: { rows: ['value', 'uses', 'last'].map((f) => all.map(([, n]) => n[f])), top: all.map(([k]) => k), left: ['value', 'marks', 'last use'], tone: tone ? { [tone]: cols.flatMap((c) => [0, 1, 2].map((r) => [r, c])) } : {} } }
        }
        yield draw('begin', `Which note has to go when the board is full? For this each note gets its marks and the time of its last use. There is room for ${fits(room)}.`)
        for (const [verb, key, value] of calls) {
          const note = notes.get(key)
          if (verb === 'get' && !note) {
            out.push(-1)
            yield draw('miss', `get ${key}: there is no such note. The answer is -1, and no mark is given.`)
            continue
          }
          out.push(verb === 'get' ? note.value : null)
          if (note) {
            if (verb === 'put') note.value = value
            note.uses++
            note.last = ++time
            yield draw(verb === 'get' ? 'mark' : ['change', 'mark'], `${verb} ${key}: the note is there. ${verb === 'get' ? `The answer is ${note.value}` : `It gets the value ${value}`}, and it has ${marks(note.uses)} now.`, 'good', [key])
            continue
          }
          if (notes.size === room) {
            const few = Math.min(...[...notes.values()].map((x) => x.uses)), same = [...notes].filter(([, x]) => x.uses === few)
            const [old] = same.reduce((a, b) => (b[1].last < a[1].last ? b : a))
            yield draw('drop', `put ${key}: the board is full. ${same.length > 1 ? `${same.length} notes have only ${marks(few)}. Of these the ${old} was not used for longest, so it goes.` : `The ${old} has the fewest marks, so it goes.`}`, 'bad', [old])
            notes.delete(old)
          }
          notes.set(key, { value, uses: 1, last: ++time })
          yield draw(['add', 'mark'], `Pin up the ${key} with the value ${value} and one mark.`, 'good', [key])
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class TallyStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.notes = {}                          #@ begin
        self.time = 0                            #@ begin

    def get(self, key):
        if key not in self.notes:                #@ miss
            return -1                            #@ miss
        self.mark(key)
        return self.notes[key]["value"]

    def put(self, key, value):
        if key in self.notes:                    #@ change
            self.notes[key]["value"] = value     #@ change
        else:
            if len(self.notes) == self.room:     #@ drop
                del self.notes[self.rarest()]    #@ drop
            self.notes[key] = {"value": value, "uses": 0, "last": 0}   #@ add
        self.mark(key)

    def mark(self, key):
        self.time += 1                           #@ mark
        self.notes[key]["uses"] += 1             #@ mark
        self.notes[key]["last"] = self.time      #@ mark

    def rarest(self):
        order = lambda key: (self.notes[key]["uses"], self.notes[key]["last"])   #@ drop
        return min(self.notes, key=order)        #@ drop
`,
        js: `
class TallyStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.notes = new Map();                      //@ begin
    this.time = 0;                               //@ begin
  }
  get(key) {
    const note = this.notes.get(key);
    if (!note) return -1;                        //@ miss
    this.mark(note);
    return note.value;
  }
  put(key, value) {
    let note = this.notes.get(key);
    if (note) {                                  //@ change
      note.value = value;                        //@ change
    } else {
      if (this.notes.size === this.room) this.notes.delete(this.rarest());   //@ drop
      note = { key, value, uses: 0, last: 0 };   //@ add
      this.notes.set(key, note);                 //@ add
    }
    this.mark(note);
  }
  mark(note) {
    note.uses++;                                 //@ mark
    note.last = ++this.time;                     //@ mark
  }
  rarest() {
    let old = { uses: Infinity };
    for (const note of this.notes.values()) {    //@ drop
      const same = note.uses === old.uses;       //@ drop
      if (same ? note.last < old.last : note.uses < old.uses) old = note;   //@ drop
    }
    return old.key;
  }
}
`,
        java: `
import java.util.*;

class TallyStore {
  private static class Note { int key, value, uses, last; }

  private final int room;                        //@ begin
  private final Map<Integer, Note> notes = new HashMap<>();   //@ begin
  private int time = 0;                          //@ begin

  TallyStore(int room) {
    this.room = room;                            //@ begin
  }

  int get(int key) {
    Note note = notes.get(key);
    if (note == null) return -1;                 //@ miss
    mark(note);
    return note.value;
  }

  void put(int key, int value) {
    Note note = notes.get(key);
    if (note == null) {
      if (notes.size() == room) notes.remove(rarest());   //@ drop
      note = new Note();                         //@ add
      note.key = key;                            //@ add
      notes.put(key, note);                      //@ add
    }
    note.value = value;                          //@ change
    mark(note);
  }

  private void mark(Note note) {
    note.uses++;                                 //@ mark
    note.last = ++time;                          //@ mark
  }

  private int rarest() {
    Note old = null;
    for (Note note : notes.values()) {           //@ drop
      boolean same = old != null && note.uses == old.uses;   //@ drop
      if (old == null || (same ? note.last < old.last : note.uses < old.uses)) old = note;   //@ drop
    }
    return old.key;
  }
}
`,
        cpp: `
#include <tuple>
#include <unordered_map>
using namespace std;

class TallyStore {
  struct Note { int value = 0, uses = 0, last = 0; };

  int room;                                      //@ begin
  unordered_map<int, Note> notes;                //@ begin
  int time = 0;                                  //@ begin

  void mark(Note& note) {
    note.uses++;                                 //@ mark
    note.last = ++time;                          //@ mark
  }

  int rarest() {
    auto old = notes.begin();
    for (auto it = notes.begin(); it != notes.end(); ++it) {   //@ drop
      const Note &a = it->second, &b = old->second;            //@ drop
      if (tie(a.uses, a.last) < tie(b.uses, b.last)) old = it;   //@ drop
    }
    return old->first;
  }

 public:
  TallyStore(int room) : room(room) {}           //@ begin

  int get(int key) {
    auto found = notes.find(key);
    if (found == notes.end()) return -1;         //@ miss
    mark(found->second);
    return found->second.value;
  }

  void put(int key, int value) {
    if (!notes.count(key) && (int)notes.size() == room) {   //@ drop
      notes.erase(rarest());                     //@ drop
    }
    Note& note = notes[key];                     //@ add
    note.value = value;                          //@ change
    mark(note);
  }
};
`,
      },
    },
    {
      id: 'heap-with-old-slips',
      name: 'A heap that may hold outdated slips',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'For n calls in total. Each use puts one slip into the heap, and each slip is taken out at most once. Both cost log n. The outdated slips stay inside until they come up, so the heap can grow to n.',
      idea: [
        'A heap hands out the smallest thing it holds. So write a slip at each use, with the marks, the time and the key, and put it into the heap. Fewest marks come up first, between equal ones the oldest time.',
        'The trouble is that the marks of a note change, and a slip deep inside a heap cannot be found. So leave it there. When a slip comes up, compare its time with the last use of its note. If they differ, the slip is outdated: throw it away and take the next one.',
      ],
      right: 'For each note on the board its newest slip is in the heap and tells its true marks and time. Every other slip is recognised, because its time is not that of the last use, or its note is gone. So the first slip that is not thrown away belongs to the note that comes first among all on the board.',
      use: 'When a heap is at hand and you want little code. Leaving old entries inside and skipping them later helps wherever a heap cannot change what it holds, for example with shortest paths.',
      views: { board: { type: 'grid', label: 'notes on the board' }, slips: { type: 'grid', label: 'slips in the heap, the smallest first' } },
      *steps({ room, calls }) {
        const notes = new Map(), slips = [], out = []
        let time = 0
        const draw = (at, say, tone, key, slipTone) => {
          const all = [...notes], col = all.findIndex(([k]) => k === key), old = slips.map((s, i) => (notes.get(s[2])?.last === s[1] ? -1 : i)).filter((i) => i >= 0)
          const column = (c) => [0, 1, 2].map((r) => [r, c])
          return { at, say, vars: { time, slips: slips.length },
            board: { rows: ['value', 'uses', 'last'].map((f) => all.map(([, n]) => n[f])), top: all.map(([k]) => k), left: ['value', 'marks', 'last use'], tone: col < 0 ? {} : { [tone]: column(col) } },
            slips: { rows: [2, 0, 1].map((f) => slips.map((s) => s[f])), left: ['key', 'marks', 'time'], tone: { gone: old.flatMap(column), ...(slipTone ? { [slipTone[0]]: column(slipTone[1]) } : {}) } } }
        }
        const write = (key) => {
          const note = notes.get(key), slip = [++note.uses, note.last = ++time, key]
          slips.push(slip)
          slips.sort((a, b) => a[0] - b[0] || a[1] - b[1])
          return slips.indexOf(slip)
        }
        yield draw('begin', `A heap always hands out its smallest slip. Each use writes one, so the note that has to go comes up first. Room for ${fits(room)}.`)
        for (const [verb, key, value] of calls) {
          const note = notes.get(key)
          if (verb === 'get' && !note) {
            out.push(-1)
            yield draw('miss', `get ${key}: the map has no note for ${key}. The answer is -1, and no slip is written.`)
            continue
          }
          out.push(verb === 'get' ? note.value : null)
          if (note) {
            if (verb === 'put') note.value = value
            const at = write(key)
            yield draw(verb === 'get' ? 'mark' : ['change', 'mark'], `${verb} ${key}: ${verb === 'get' ? `the answer is ${note.value}` : `the new value is ${value}`}. Write a slip with ${marks(note.uses)}. ${note.uses > 2 ? `The older slips of the ${key} are` : `The older slip of the ${key} is`} outdated now.`, 'good', key, ['good', at])
            continue
          }
          if (notes.size === room) {
            for (;;) {
              const [uses, when, old] = slips[0], true_ = notes.get(old)?.last === when
              yield draw(true_ ? 'drop' : 'skip', true_ ? `The first slip says ${old} with ${marks(uses)}, and its time ${when} is the last use of the ${old}. So the ${old} makes way for the ${key}.` : `put ${key} on a full board. The first slip, ${old} at time ${when}, is outdated: ${notes.has(old) ? `the ${old} was used again at ${notes.get(old).last}` : `the ${old} is gone`}. Throw it away.`, 'bad', true_ ? old : undefined, ['bad', 0])
              slips.shift()
              if (true_) { notes.delete(old); break }
            }
          }
          notes.set(key, { value, uses: 0, last: 0 })
          const at = write(key)
          yield draw(['add', 'mark'], `put ${key}: pin it up with the value ${value}, and write its first slip.`, 'good', key, ['good', at])
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from heapq import heappop, heappush

class TallyStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.notes = {}                          #@ begin
        self.slips = []                          #@ begin
        self.time = 0                            #@ begin

    def get(self, key):
        if key not in self.notes:                #@ miss
            return -1                            #@ miss
        self.mark(key)
        return self.notes[key][0]

    def put(self, key, value):
        if key in self.notes:
            self.notes[key][0] = value           #@ change
        else:
            if len(self.notes) == self.room:
                self.drop()
            self.notes[key] = [value, 0, 0]      #@ add
        self.mark(key)

    def mark(self, key):
        self.time += 1                           #@ mark
        note = self.notes[key]                   #@ mark
        note[1], note[2] = note[1] + 1, self.time   #@ mark
        heappush(self.slips, (note[1], self.time, key))   #@ mark

    def drop(self):
        while True:
            uses, when, key = heappop(self.slips)   #@ skip
            if key in self.notes and self.notes[key][2] == when:   #@ skip
                del self.notes[key]              #@ drop
                return                           #@ drop
`,
        js: `
class TallyStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.notes = new Map();                      //@ begin
    this.slips = [];                             //@ begin
    this.time = 0;                               //@ begin
  }
  get(key) {
    const note = this.notes.get(key);
    if (!note) return -1;                        //@ miss
    this.mark(key, note);
    return note.value;
  }
  put(key, value) {
    let note = this.notes.get(key);
    if (note) {
      note.value = value;                        //@ change
    } else {
      if (this.notes.size === this.room) this.drop();
      note = { value, uses: 0, last: 0 };        //@ add
      this.notes.set(key, note);                 //@ add
    }
    this.mark(key, note);
  }
  mark(key, note) {
    note.uses++;                                 //@ mark
    note.last = ++this.time;                     //@ mark
    push(this.slips, [note.uses, note.last, key]);   //@ mark
  }
  drop() {
    for (;;) {
      const [, when, key] = pop(this.slips);     //@ skip
      if (this.notes.get(key)?.last === when) {  //@ skip
        this.notes.delete(key);                  //@ drop
        return;                                  //@ drop
      }
    }
  }
}

const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

function push(heap, slip) {
  let i = heap.push(slip) - 1;
  for (let up; i > 0 && before(slip, heap[(up = (i - 1) >> 1)]); i = up) heap[i] = heap[up];
  heap[i] = slip;
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  let i = 0;
  for (let kid = 1; kid < heap.length; kid = 2 * i + 1) {
    if (kid + 1 < heap.length && before(heap[kid + 1], heap[kid])) kid++;
    if (!before(heap[kid], last)) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class TallyStore {
  private static class Note { int value, uses, last; }

  private final int room;                        //@ begin
  private final Map<Integer, Note> notes = new HashMap<>();   //@ begin
  private final PriorityQueue<int[]> slips = new PriorityQueue<>(   //@ begin
      (a, b) -> a[0] != b[0] ? a[0] - b[0] : a[1] - b[1]);   //@ begin
  private int time = 0;                          //@ begin

  TallyStore(int room) {
    this.room = room;                            //@ begin
  }

  int get(int key) {
    Note note = notes.get(key);
    if (note == null) return -1;                 //@ miss
    mark(key, note);
    return note.value;
  }

  void put(int key, int value) {
    Note note = notes.get(key);
    if (note == null) {
      if (notes.size() == room) drop();
      note = new Note();                         //@ add
      notes.put(key, note);                      //@ add
    }
    note.value = value;                          //@ change
    mark(key, note);
  }

  private void mark(int key, Note note) {
    note.uses++;                                 //@ mark
    note.last = ++time;                          //@ mark
    slips.add(new int[]{note.uses, note.last, key});   //@ mark
  }

  private void drop() {
    while (true) {
      int[] slip = slips.poll();                 //@ skip
      Note note = notes.get(slip[2]);            //@ skip
      if (note != null && note.last == slip[1]) {   //@ skip
        notes.remove(slip[2]);                   //@ drop
        return;                                  //@ drop
      }
    }
  }
}
`,
        cpp: `
#include <array>
#include <functional>
#include <queue>
#include <unordered_map>
#include <vector>
using namespace std;

class TallyStore {
  struct Note { int value = 0, uses = 0, last = 0; };
  using Slip = array<int, 3>;

  int room;                                      //@ begin
  unordered_map<int, Note> notes;                //@ begin
  priority_queue<Slip, vector<Slip>, greater<Slip>> slips;   //@ begin
  int time = 0;                                  //@ begin

  void mark(int key, Note& note) {
    note.uses++;                                 //@ mark
    note.last = ++time;                          //@ mark
    slips.push({note.uses, note.last, key});     //@ mark
  }

  void drop() {
    while (true) {
      Slip slip = slips.top();                   //@ skip
      slips.pop();                               //@ skip
      auto found = notes.find(slip[2]);          //@ skip
      if (found != notes.end() && found->second.last == slip[1]) {   //@ skip
        notes.erase(found);                      //@ drop
        return;                                  //@ drop
      }
    }
  }

 public:
  TallyStore(int room) : room(room) {}           //@ begin

  int get(int key) {
    auto found = notes.find(key);
    if (found == notes.end()) return -1;         //@ miss
    mark(key, found->second);
    return found->second.value;
  }

  void put(int key, int value) {
    if (!notes.count(key) && (int)notes.size() == room) drop();
    Note& note = notes[key];                     //@ add
    note.value = value;                          //@ change
    mark(key, note);
  }
};
`,
      },
    },
    {
      id: 'one-row-per-number-of-marks',
      name: 'One row for each number of marks',
      time: 'O(n)', space: 'O(k)',
      cost: 'For n calls in total. A use takes a note out of one row and puts it at the end of the next. The first note of a row is at hand, and the number `fewest` is only raised by one or set back to 1. A row that gets empty is thrown away, so there are at most k rows.',
      idea: [
        'Put all notes with the same number of marks into one row, in the order of their last use. A used note leaves its row and goes to the end of the row with one mark more.',
        'The note that has to go is the first of the row with the fewest marks. So remember this number in `fewest`. If a use takes the last note out of that row, `fewest` rises by one, for this note stands in the next row now.',
        'A new note always has one mark. So after pinning one up, `fewest` is 1. Notes also leave a row from its middle. So each row is a linked list, a chain in which every note knows its two neighbours.',
      ],
      right: 'A note comes to the end of a row exactly at the moment of a use, so each row is sorted by the last use, the longest unused in front. Below `fewest` all rows are empty: no use puts a note there, and if a use empties the row `fewest` itself, the next one holds at least the note that was just used. A new note sets it to 1, and there is no smaller number of marks.',
      use: 'When every call has to be quick, also the one that pushes a note out. The heap takes about as much code, but it is slower and holds old slips.',
      views: { board: { type: 'map', label: 'key and value of each note' }, rows: { type: 'map', label: 'keys by marks, longest unused first' } },
      *steps({ room, calls }) {
        const notes = new Map(), rows = new Map(), out = []
        let fewest = 1
        const name = (n) => (n === 1 ? '1 mark' : `${n} marks`)
        const draw = (at, say, tone, key, row) => ({ at, say, vars: { fewest, notes: notes.size }, board: { pairs: [...notes].map(([k, n]) => [k, n.value]), tone: key === undefined ? {} : { [tone]: [key] } }, rows: { pairs: [...rows].filter(([, keys]) => keys.length).sort((a, b) => a[0] - b[0]).map(([n, keys]) => [name(n), keys.join(', ')]), tone: row ? { [tone]: [name(row)] } : {} } })
        const put = (n, key) => rows.set(n, [...(rows.get(n) ?? []), key])
        const take = (n, key) => rows.set(n, rows.get(n).filter((k) => k !== key))
        yield draw('begin', `Notes with equally many marks will stand in one row. Then the one that has to go is the first of the lowest row. Room for ${fits(room)}.`)
        for (const [verb, key, value] of calls) {
          const note = notes.get(key)
          if (verb === 'get' && !note) {
            out.push(-1)
            yield draw('miss', `get ${key}: no such note. The answer is -1, and no row changes.`)
            continue
          }
          out.push(verb === 'get' ? note.value : null)
          if (note) {
            if (verb === 'put') note.value = value
            const from = note.uses++
            take(from, key)
            put(from + 1, key)
            const up = from === fewest && !rows.get(from).length
            if (up) fewest++
            yield draw([...(verb === 'put' ? ['change'] : []), 'move', ...(up ? ['up'] : [])], `${verb} ${key}: ${verb === 'get' ? `the answer is ${note.value}` : `the value is ${value} now`}. The ${key} moves to the end of the row with ${name(from + 1)}.${up ? ` Its old row is empty, so fewest is ${fewest}.` : ''}`, 'good', key, from + 1)
            continue
          }
          if (notes.size === room) {
            const [old] = rows.get(fewest)
            yield draw('drop', `put ${key}: the board is full. The first in the row with ${name(fewest)} is the ${old}. It is taken down.`, 'bad', old, fewest)
            take(fewest, old)
            notes.delete(old)
          }
          const others = rows.get(1) ?? [], was = fewest
          notes.set(key, { value, uses: 1 })
          put(1, key)
          fewest = 1
          yield draw('add', `put ${key}: a new note has one mark. It ${others.length ? `goes behind the ${others.at(-1)} in the first row, because its use is newer` : 'stands alone in the first row'}. ${was > 1 ? 'fewest goes back to 1' : 'fewest is 1'}.`, 'good', key, 1)
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
from collections import OrderedDict, defaultdict

class TallyStore:
    def __init__(self, room):
        self.room = room                         #@ begin
        self.notes = {}                          #@ begin
        self.rows = defaultdict(OrderedDict)     #@ begin
        self.fewest = 1                          #@ begin

    def get(self, key):
        if key not in self.notes:                #@ miss
            return -1                            #@ miss
        self.use(key)
        return self.notes[key][0]

    def put(self, key, value):
        if key in self.notes:
            self.notes[key][0] = value           #@ change
            self.use(key)
            return
        if len(self.notes) == self.room:         #@ drop
            old = next(iter(self.rows[self.fewest]))   #@ drop
            self.take(old, self.fewest)          #@ drop
            del self.notes[old]                  #@ drop
        self.notes[key] = [value, 1]             #@ add
        self.rows[1][key] = True                 #@ add
        self.fewest = 1                          #@ add

    def use(self, key):
        uses = self.notes[key][1]
        empty = self.take(key, uses)             #@ move
        self.rows[uses + 1][key] = True          #@ move
        self.notes[key][1] = uses + 1            #@ move
        if empty and uses == self.fewest:        #@ up
            self.fewest += 1                     #@ up

    def take(self, key, uses):  # says whether the row is gone
        row = self.rows[uses]
        del row[key]
        if not row:
            del self.rows[uses]
        return not row
`,
        js: `
// a ring, the row itself is the guard
class Row {
  constructor() {
    this.next = this.back = this;
  }
  add(note) {
    note.back = this.back;
    note.next = this;
    note.back.next = note;
    this.back = note;
  }
}

class TallyStore {
  constructor(room) {
    this.room = room;                            //@ begin
    this.notes = new Map();                      //@ begin
    this.rows = new Map();                       //@ begin
    this.fewest = 1;                             //@ begin
  }
  row(uses) {
    if (!this.rows.has(uses)) this.rows.set(uses, new Row());
    return this.rows.get(uses);
  }
  get(key) {
    const note = this.notes.get(key);
    if (!note) return -1;                        //@ miss
    this.use(note);
    return note.value;
  }
  put(key, value) {
    let note = this.notes.get(key);
    if (note) {
      note.value = value;                        //@ change
      this.use(note);
      return;
    }
    if (this.notes.size === this.room) {         //@ drop
      const old = this.row(this.fewest).next;    //@ drop
      this.take(old);                            //@ drop
      this.notes.delete(old.key);                //@ drop
    }
    note = { key, value, uses: 1, next: null, back: null };   //@ add
    this.notes.set(key, note);                   //@ add
    this.row(1).add(note);                       //@ add
    this.fewest = 1;                             //@ add
  }
  use(note) {
    const empty = this.take(note);               //@ move
    if (empty && note.uses === this.fewest) {    //@ up
      this.fewest++;                             //@ up
    }
    note.uses++;                                 //@ move
    this.row(note.uses).add(note);               //@ move
  }
  // says whether the row is gone
  take(note) {
    note.back.next = note.next;
    note.next.back = note.back;
    const row = this.row(note.uses);
    return row.next === row && this.rows.delete(note.uses);
  }
}
`,
        java: `
import java.util.*;

class TallyStore {
  private static class Note { int value, uses = 1; }

  private final int room;                        //@ begin
  private final Map<Integer, Note> notes = new HashMap<>();   //@ begin
  private final Map<Integer, LinkedHashSet<Integer>> rows = new HashMap<>();   //@ begin
  private int fewest = 1;                        //@ begin

  TallyStore(int room) {
    this.room = room;                            //@ begin
  }

  private LinkedHashSet<Integer> row(int uses) {
    return rows.computeIfAbsent(uses, u -> new LinkedHashSet<>());
  }

  int get(int key) {
    Note note = notes.get(key);
    if (note == null) return -1;                 //@ miss
    use(key, note);
    return note.value;
  }

  void put(int key, int value) {
    Note note = notes.get(key);
    if (note != null) {
      note.value = value;                        //@ change
      use(key, note);
      return;
    }
    if (notes.size() == room) {                  //@ drop
      int old = row(fewest).iterator().next();   //@ drop
      take(old, fewest);                         //@ drop
      notes.remove(old);                         //@ drop
    }
    note = new Note();                           //@ add
    note.value = value;                          //@ add
    notes.put(key, note);                        //@ add
    row(1).add(key);                             //@ add
    fewest = 1;                                  //@ add
  }

  private void use(int key, Note note) {
    boolean empty = take(key, note.uses);        //@ move
    if (empty && note.uses == fewest) {          //@ up
      fewest++;                                  //@ up
    }
    note.uses++;                                 //@ move
    row(note.uses).add(key);                     //@ move
  }

  // says whether the row is gone
  private boolean take(int key, int uses) {
    row(uses).remove(key);
    if (!row(uses).isEmpty()) return false;
    rows.remove(uses);
    return true;
  }
}
`,
        cpp: `
#include <list>
#include <unordered_map>
using namespace std;

class TallyStore {
  struct Note { int value, uses; list<int>::iterator at; };

  int room;                                      //@ begin
  unordered_map<int, Note> notes;                //@ begin
  unordered_map<int, list<int>> rows;            //@ begin
  int fewest = 1;                                //@ begin

  bool take(const Note& note) {  // says whether the row is gone
    rows[note.uses].erase(note.at);
    if (!rows[note.uses].empty()) return false;
    rows.erase(note.uses);
    return true;
  }

  void use(int key, Note& note) {
    bool empty = take(note);                     //@ move
    if (empty && note.uses == fewest) {          //@ up
      fewest++;                                  //@ up
    }
    note.uses++;                                 //@ move
    list<int>& row = rows[note.uses];            //@ move
    note.at = row.insert(row.end(), key);        //@ move
  }

 public:
  TallyStore(int room) : room(room) {}           //@ begin

  int get(int key) {
    auto found = notes.find(key);
    if (found == notes.end()) return -1;         //@ miss
    use(key, found->second);
    return found->second.value;
  }

  void put(int key, int value) {
    auto found = notes.find(key);
    if (found != notes.end()) {
      found->second.value = value;               //@ change
      use(key, found->second);
      return;
    }
    if ((int)notes.size() == room) {             //@ drop
      int old = rows[fewest].front();            //@ drop
      take(notes[old]);                          //@ drop
      notes.erase(old);                          //@ drop
    }
    list<int>& row = rows[1];                    //@ add
    notes[key] = {value, 1, row.insert(row.end(), key)};   //@ add
    fewest = 1;                                  //@ add
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes down the note that was not used for the longest time',
      js: `
class TallyStore {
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
    this.map.delete(key);
    this.map.set(key, value);
  }
}
`,
    },
    {
      name: 'Takes the note that came first when marks are equal',
      js: `
class TallyStore {
  constructor(room) { this.room = room; this.map = new Map(); }
  get(key) {
    const note = this.map.get(key);
    if (!note) return -1;
    note.uses++;
    return note.value;
  }
  put(key, value) {
    const note = this.map.get(key);
    if (note) { note.uses++; note.value = value; return; }
    if (this.map.size === this.room) {
      let old = null;
      for (const [k, n] of this.map) if (old === null || n.uses < this.map.get(old).uses) old = k;
      this.map.delete(old);
    }
    this.map.set(key, { value, uses: 1 });
  }
}
`,
    },
    {
      name: 'Gives no mark for a new value',
      js: `
class TallyStore {
  constructor(room) { this.room = room; this.map = new Map(); this.time = 0; }
  get(key) {
    const note = this.map.get(key);
    if (!note) return -1;
    note.uses++;
    note.last = ++this.time;
    return note.value;
  }
  put(key, value) {
    const note = this.map.get(key);
    if (note) { note.value = value; note.last = ++this.time; return; }
    if (this.map.size === this.room) {
      const [[old]] = [...this.map].sort((a, b) => a[1].uses - b[1].uses || a[1].last - b[1].last);
      this.map.delete(old);
    }
    this.map.set(key, { value, uses: 1, last: ++this.time });
  }
}
`,
    },
    {
      name: 'Remembers the marks of notes that were taken down',
      js: `
class TallyStore {
  constructor(room) { this.room = room; this.map = new Map(); this.uses = new Map(); this.time = 0; }
  mark(key) {
    this.uses.set(key, (this.uses.get(key) ?? 0) + 1);
    this.map.get(key).last = ++this.time;
  }
  get(key) {
    if (!this.map.has(key)) return -1;
    this.mark(key);
    return this.map.get(key).value;
  }
  put(key, value) {
    if (this.map.has(key)) this.map.get(key).value = value;
    else {
      if (this.map.size === this.room) {
        const [[old]] = [...this.map].sort((a, b) => this.uses.get(a[0]) - this.uses.get(b[0]) || a[1].last - b[1].last);
        this.map.delete(old);
      }
      this.map.set(key, { value });
    }
    this.mark(key);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Going by the last use alone', text: 'That is the rule of another store. Here the number of marks comes first. With room for 2, the 1 is pinned up and read, and then the 2 is pinned up. The 3 has to push out the 2, although the 2 was used last.', wrong: 'Takes down the note that was not used for the longest time', shows: { room: 2, calls: [['put', 1, 10], ['get', 1], ['put', 2, 20], ['put', 3, 30], ['get', 1]] } },
    { title: 'Forgetting the second rule', text: 'Between equal marks the last use decides, not who came first. Here both notes have two marks, and the 1 was used later, so the 2 has to go.', wrong: 'Takes the note that came first when marks are equal', shows: { room: 2, calls: [['put', 1, 10], ['put', 2, 20], ['get', 2], ['get', 1], ['put', 3, 30], ['get', 1]] } },
    { title: 'Not counting a change', text: 'A `put` for a key that is there is a use like any other. It gives a mark and makes the note the last one in its new row.', wrong: 'Gives no mark for a new value', shows: { room: 2, calls: [['put', 1, 5], ['put', 1, 6], ['put', 2, 7], ['put', 9, 8], ['get', 1]] } },
    { title: 'Keeping the marks too long', text: 'A note that comes back is a new note and begins with one mark. If its old marks were still there, it would push out notes that are used more often now. So delete the count together with the note.', wrong: 'Remembers the marks of notes that were taken down', shows: { room: 2, calls: [['put', 1, 1], ['get', 1], ['put', 2, 2], ['get', 2], ['get', 2], ['put', 3, 3], ['put', 1, 4], ['put', 5, 5], ['get', 2]] } },
    { title: 'Choosing after the new note is up', text: 'The new note has one mark, mostly the fewest of all. If you pin it up first and then take one down, it takes itself down. Make room first.' },
  ],
  questions: [
    { q: 'Why can `fewest` be kept without searching?', a: 'It changes in two ways only. A new note sets it to 1. And when a use empties the row `fewest`, the used note stands in the next row, so the number rises by exactly one. There is never a gap to search through.' },
    { q: 'What is the difference to an LRU cache?', a: 'An LRU cache only asks when something was used last, this store first asks how often. It protects what is needed again and again, even if a lot of other things are read once in between.' },
    { q: 'What is the weak point of this rule?', a: 'Old fame. A note that was read a thousand times last month stays, although nobody needs it now, and new notes push out each other. In practice the marks are halved from time to time, or only the uses of the last hours count.' },
    { q: 'Why does each row have to be a linked list?', a: 'Notes leave from the middle of a row whenever they are used. A list with arrows both ways closes the gap at once. In a plain list everything behind the note would have to move up.' },
    { q: 'What happens when the room is 0?', a: 'Then nothing can ever be pinned up, and every `get` returns -1. Here the room is at least 1. If 0 is allowed, `put` has to return at once, or it looks for a note to take down on an empty board.' },
  ],
}
