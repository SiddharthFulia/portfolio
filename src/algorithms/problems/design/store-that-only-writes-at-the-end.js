const MOST = 1000000000
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n === 0 ? 'no' : n} ${one}${n === 1 ? '' : 's'}`
const byKey = (a, b) => a[0] - b[0]
const show = ([key, value]) => `${key}: ${value < 0 ? '×' : value}`
const merged = (older, newer) => [...new Map([...older, ...newer])].sort(byKey)
const placeOf = (notes, key) => { const i = notes.findIndex(([k]) => k >= key); return i < 0 ? notes.length : i }
/** The files as a table, the newest on top. Notes about removed keys are pale. */
const filesOf = (files, tone = {}) => {
  const order = [...files].reverse(), rows = order.length ? order.map((f) => (f.notes.length ? f.notes.map(show) : ['–'])) : [['none']], marks = { gone: [] }
  order.forEach((f, r) => f.notes.forEach((n, c) => {
    const t = Object.keys(tone).find((name) => tone[name](f, n))
    if (t) (marks[t] ??= []).push([r, c]); else if (n[1] < 0) marks.gone.push([r, c])
  }))
  return { rows, left: order.length ? order.map((f) => `level ${f.level}`) : [''], tone: marks }
}

const QUICK = `
// A note is [key, value], with the value -1 for a removed key.
const place = (notes, key) => {
  let low = 0, high = notes.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (notes[mid][0] < key) low = mid + 1;
    else high = mid;
  }
  return low;
};
function merge(older, newer) {
  const out = [];
  let i = 0;
  for (const note of newer) {
    while (i < older.length && older[i][0] < note[0]) out.push(older[i++]);
    if (i < older.length && older[i][0] === note[0]) i++;
    out.push(note);
  }
  while (i < older.length) out.push(older[i++]);
  return out;
}

class FileStore {
  constructor(room) {
    this.room = room;
    this.total = 0;
    this.memory = new Map();                     //@ begin
    this.files = [];        // { level, notes }, the newest at the end  //@ begin
  }
  write(level, notes) {
    if (!this.files.length) notes = notes.filter(([, value]) => value >= 0);   //@ write
    this.files.push({ level, notes });           //@ write
    this.total += notes.length;                  //@ write
  }
  note(key, value) {
    this.memory.set(key, value);                 //@ note
    if (this.memory.size < this.room) return;
    this.write(0, [...this.memory].sort((a, b) => a[0] - b[0]));   //@ flush
    this.memory = new Map();                     //@ flush
    while (this.files.length > 1 && this.files.at(-1).level === this.files.at(-2).level) {
      const newer = this.files.pop(), older = this.files.pop();        //@ merge
      this.write(newer.level + 1, merge(older.notes, newer.notes));    //@ merge
    }
  }
  put(key, value) {
    this.note(key, value);
  }
  remove(key) {
    this.note(key, -1);
  }
  get(key) {
    if (this.memory.has(key)) return this.memory.get(key);   //@ memory
    for (let f = this.files.length - 1; f >= 0; f--) {       //@ search
      const { notes } = this.files[f], i = place(notes, key);   //@ search
      if (i < notes.length && notes[i][0] === key) return notes[i][1];   //@ search
    }
    return -1;                                   //@ nobody
  }
  keysFrom(key, count) {
    const memory = [...this.memory].sort((a, b) => a[0] - b[0]), out = [];   //@ stand
    const rows = [memory, ...this.files.map((file) => file.notes).reverse()];   //@ stand
    const at = rows.map((notes) => place(notes, key));   //@ stand
    while (out.length < count) {
      let best = null;
      rows.forEach((notes, r) => {                                            //@ smallest
        const note = notes[at[r]];                                            //@ smallest
        if (note && (!best || note[0] < best[0])) best = note;                //@ smallest
      });
      if (!best) break;
      if (best[1] >= 0) out.push(best[0]);
      rows.forEach((notes, r) => {                                            //@ step
        if (notes[at[r]]?.[0] === best[0]) at[r]++;                           //@ step
      });
    }
    return out;
  }
  written() {
    return this.total;                           //@ count
  }
}
`
/** The quick way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((all, [from, to]) => all.replace(from, to), QUICK.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31018,
  title: 'Store that only writes at the end',
  known: ['Log-structured merge tree', 'LSM tree'],
  also: ['key value store with sorted files', 'memtable and sstable', 'compaction with tombstones'],
  level: 'hard',
  sections: ['sorting', 'binary-search'],
  parts: { design: 'large-and-lasting', sorting: 'divide-and-conquer', 'binary-search': 'sorted-list' },
  tags: ['design', 'sorting', 'binary search', 'hash map', 'two pointers'],
  topics: ['hash-tables'],
  about: 'Nothing on the disk may be changed, only whole sorted files are written. How do you still change, remove and find things?',

  task: [
    'On this disk nothing can be changed. Whole files are written, and later thrown away. Build the class `FileStore(room)`. `put(key, value)` and `remove(key)` only make a note in memory, which takes the place of an earlier note there about the same key. `remove` does so even if nobody knows the key. Once there are notes about `room` keys, they are written as a file, and the memory is empty again.',
    'Such a file has level 0. Whenever two files have the same level, they are merged into one of the next level. Of two notes about a key only the newer one is kept. A note that a key was removed is written as well, unless there is no older file on the disk.',
    '`get(key)` returns the value or -1. `keysFrom(key, count)` returns the first `count` keys that exist from this key on, in rising order, or fewer. `written()` returns how many notes were written to disk in all.',
  ],
  call: {
    kind: 'class',
    name: 'FileStore',
    takes: {
      room: { type: 'int', label: 'Keys that fit in memory', min: 1, max: 100, most: 100 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 100000, most: 10 },
    },
    does: { put: { takes: { key: 'int', value: 'int' } }, remove: { takes: { key: 'int' } }, get: { takes: { key: 'int' }, gives: 'int' }, keysFrom: { takes: { key: 'int', count: 'int' }, gives: 'int[]' }, written: { takes: {}, gives: 'int' } },
    valid: ({ calls }) => (calls.some(([verb, , count]) => verb === 'keysFrom' && (count < 1 || count > 10)) ? '`keysFrom` asks for 1 to 10 keys.' : undefined),
  },
  examples: [
    { in: { room: 2, calls: [['put', 6, 41], ['put', 9, 25], ['remove', 6], ['put', 4, 73], ['get', 6], ['put', 9, 38], ['get', 9], ['keysFrom', 5, 3], ['written']] }, out: [null, null, null, null, -1, null, 38, [9], 6], why: 'The first file has notes about 6 and 9, the second one about 4 and 6. That makes 4. Both have level 0, so they are merged. Nothing older is left, so the note that 6 is gone can go too, and 2 more are written. The last note about 9 is still in memory.' },
    { in: { room: 1, calls: [['put', 7, 12], ['remove', 7], ['put', 7, 55], ['remove', 3], ['written'], ['keysFrom', 0, 10]] }, out: [null, null, null, null, 7, [7]], why: 'Each note becomes a file. The first two merge into an empty one. The next two keep the note about 3 when they merge, because there is an older file, even if it is empty. Then both files of level 1 merge, and only 7 is left. 1 + 1 + 0 + 1 + 1 + 2 + 1 = 7.' },
  ],
  limits: [
    { is: 'Up to 100,000 calls', so: 'Going through all notes for every question takes billions of steps.' },
    { is: 'Notes about 1 to 100 keys fit in memory', so: 'With a memory for one key there can be 16 files at the same time, and a note is rewritten up to 16 times.' },
    { is: 'Keys and values from 0 to 1,000,000,000', so: '-1 is free, for “not there” and for the note that a key was removed.' },
    { is: '`keysFrom` asks for 1 to 10 keys', so: 'So you should not put all keys in order for it.', met: ({ calls }) => calls.some(([verb, , count]) => verb === 'keysFrom' && count === 10) },
  ],
  hints: [
    'A removed key is the difficult part. If you only forget it, an older file still knows it. What must the newer file say, so that nobody looks further?',
    'Each file is sorted. So how fast can you find a key in it, and how fast can you merge two files? In which order do you have to ask the files?',
    'For a list of keys, stand in each file at the first key that is large enough. The smallest of these keys is next. If several files have it, which one is right about it?',
  ],
  asks: {
    views: { memory: { type: 'map', label: 'memory, room for 2 keys' }, files: { type: 'grid', look: 'table', label: 'files on the disk, newest on top' } },
    *steps() {
      const a = { level: 0, notes: [[6, 41], [9, 25]] }, b = { level: 0, notes: [[4, 73], [6, -1]] }, c = { level: 1, notes: [[4, 73], [9, 25]] }
      const draw = (say, memory, files, tone) => ({ say, memory: { pairs: memory.map(([k, v]) => [k, v < 0 ? '×' : v]) }, files: filesOf(files, tone) })
      yield draw('Two keys fill the memory. So both notes are written as a file, sorted by key.', [], [a])
      yield draw('6 is removed, but the file cannot be changed. So that becomes a note as well, shown as ×.', [[6, -1]], [a], { pair: (f, [k]) => k === 6 })
      yield draw('With the note about 4 the memory is full again, and a second file is written. That makes 4 notes.', [], [a, b])
      yield draw('Two files of level 0 are merged. About 6 there are two notes, and the newer one says that it is gone.', [], [a, b], { bad: (f, [k]) => k === 6, pair: (f, [k]) => k !== 6 })
      yield draw('No older file is left that could still know 6. So nothing has to be kept about it. 2 more notes are written, 6 in all.', [], [c])
      yield draw('A new value for 9 waits in memory. It is newer than the one in the file, so it counts.', [[9, 38]], [c], { bad: (f, [k]) => k === 9 })
    },
  },
  hidden: [
    { name: 'Nothing was ever noted', in: { room: 3, calls: [['get', 5]] }, breaks: 'Reading the first file when there is none.' },
    { name: 'A removed key stays removed', in: { room: 1, calls: [['put', 6, 10], ['put', 7, 20], ['put', 8, 30], ['put', 9, 40], ['remove', 6], ['put', 5, 50], ['get', 6], ['keysFrom', 5, 3]] }, breaks: 'Throwing the note about the removal away while an older file still knows the key. Then 6 comes back.', catches: ['Drops the notes about removed keys too early'] },
    { name: 'The newer value wins', in: { room: 1, calls: [['put', 4, 11], ['put', 4, 22], ['get', 4], ['put', 4, 33], ['get', 4], ['written']] }, breaks: 'Mixing up old and new. The merged file has 22, and the last file says 33.', catches: ['Keeps the older note when merging', 'Asks the oldest file first'] },
    { name: 'One key many times', in: { room: 2, calls: [['put', 3, 1], ['put', 3, 2], ['put', 3, 3], ['written'], ['remove', 3], ['put', 8, 4], ['written'], ['get', 3]] }, breaks: 'Counting notes instead of keys. Those about 3 replace each other, and only the 8 fills the memory. The first file is the oldest, so it keeps no note about 3.', catches: ['Writes a file after so many notes, not keys', 'Keeps the notes about removed keys for ever'] },
    { name: 'Removed without having been there', in: { room: 2, calls: [['put', 2, 9], ['put', 5, 9], ['remove', 1], ['remove', 7], ['written'], ['keysFrom', 0, 4]] }, breaks: 'Making no note because the key is unknown. Here two such notes fill a file, and that makes 4 written notes. The merged file has 2 more.', catches: ['Keeps the notes about removed keys for ever'] },
    { name: 'One merge starts the next', in: { room: 1, calls: [['put', 1, 5], ['put', 2, 5], ['put', 3, 5], ['written'], ['put', 4, 5], ['written']] }, breaks: 'Merging only once. The fourth file makes a pair, this pair makes one of level 1, and now there are two of those as well: 5 notes before, 12 after.', catches: ['Merges only the two newest files once'] },
    { name: 'A list over memory and files', in: { room: 3, calls: [['put', 30, 1], ['put', 10, 1], ['put', 50, 1], ['remove', 30], ['put', 20, 1], ['keysFrom', 10, 2], ['keysFrom', 11, 3], ['keysFrom', 51, 1]] }, breaks: 'Listing 30 from the file, although the memory knows that it is gone. And from 51 on there is nothing at all.', catches: ['Lists keys that were removed later'] },
    { name: 'The largest numbers', in: { room: 2, calls: [['put', MOST, MOST], ['put', 0, 0], ['get', MOST], ['get', 0], ['keysFrom', 0, 10], ['remove', 0], ['get', 0], ['keysFrom', MOST, 1]] }, breaks: 'Taking the value 0 for nothing. The key 0 has the value 0 until it is removed.' },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only after several merges. Keys come back after they were removed, and some are removed twice.', catches: ['Drops the notes about removed keys too early', 'Keeps the older note when merging', 'Keeps the notes about removed keys for ever', 'Merges only the two newest files once', 'Lists keys that were removed later', 'Writes a file after so many notes, not keys'] },
    { name: 'Largest size, everything written first', size: 100000, make: 'worst', breaks: 'Going through all notes for each question. 50,000 notes come first, and then 50,000 questions.', catches: ['one-long-list'] },
    { name: 'Largest size, room for 100 keys', size: 100000, make: (r, n) => ({ room: 100, calls: [...range(0, n - 1).map((i) => (i % 2 ? ['put', (i * 7919) % n, i] : i % 4 ? ['get', r.int(0, n - 1)] : ['keysFrom', r.int(0, n), 10])), ['written']] }), breaks: 'Going through all notes for each question. Every second call is one, and the store keeps growing.', catches: ['one-long-list'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going through all notes for each question. Here keys are also removed and come back.', catches: ['one-long-list'] },
  ],
  random(r, n = r.int(5, 10)) {
    const small = n <= 10, keys = small ? 6 : n >> 2, room = small ? r.int(1, 3) : r.pick([1, 2, 3])
    return { room, calls: r.list(n, (i) => {
      const verb = i === n - 1 ? 'written' : r.pick(small ? ['put', 'put', 'put', 'remove', 'remove', 'get', 'keysFrom'] : ['put', 'put', 'put', 'remove', 'remove', 'get', 'get', 'keysFrom', 'written']), key = r.int(0, keys)
      return verb === 'written' ? [verb] : verb === 'put' ? [verb, key, small ? r.int(1, 99) : r.int(0, MOST)] : verb === 'keysFrom' ? [verb, key, r.int(1, small ? 3 : 10)] : [verb, key]
    }) }
  },
  worst: (n) => ({ room: 1, calls: range(0, n).map((i) => (i < n >> 1 ? ['put', (i * 7919) % n, i] : i % 2 ? ['get', n + i] : ['keysFrom', (i * 31) % n, 5])) }),

  approaches: [
    {
      id: 'one-long-list',
      name: 'One long list of notes',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls. A question goes through all notes that were ever made, up to 100,000. For a list of keys they have to be put in order as well, each time anew.',
      idea: [
        'Keep each note for ever, in the order in which they came. The newest note about a key is right, so go through the list from the end and stop at the first one about this key.',
        'For `keysFrom`, go through all notes from the beginning and remember the last one for each key. Keep the keys that exist and are large enough, sort them and take the first ones.',
        'For `written` it is enough to know which stretch of the list a file covers. Two merged files cover both stretches together. Its size is the number of different keys in this stretch, without the removed ones if it begins at the very first note.',
      ],
      right: 'The list is the whole story, so the last note about a key is the truth about it. And a file never holds anything else than the newest notes of one stretch: that is true for a file from memory, and merging two neighbours with the newer note winning gives the newest notes of both stretches. So files and list always agree.',
      use: 'As a check of the quick way. Real stores have such a list too, next to their files: after a power cut they read it to get back what was only in memory.',
      views: { notes: { type: 'grid', look: 'table', label: 'all notes, × for removed' }, files: { type: 'map', label: 'files: the notes they cover, and their size' } },
      *steps({ room, calls }) {
        const notes = [], files = [], out = []
        let start = 0, total = 0
        const newest = (from, to) => [...new Map(notes.slice(from, to))]
        const draw = (at, say, tone = {}) => ({ at, say, vars: { total }, notes: { rows: notes.length ? [notes.map(([k]) => k), notes.map(([, v]) => (v < 0 ? '×' : v))] : [['–'], ['–']], left: ['key', 'value'], top: notes.length ? notes.map((_, i) => String(i + 1)) : [''], tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((c) => [[0, c], [1, c]])])) }, files: { pairs: files.map((f) => [f.from + 1 === f.to ? `${f.to}` : `${f.from + 1}–${f.to}`, f.size]) } })
        yield draw('begin', 'No notes yet, and no file.')
        for (const [verb, key, more] of calls) {
          if (verb === 'get') {
            const i = notes.findLastIndex(([k]) => k === key)
            out.push(i < 0 ? -1 : notes[i][1])
            yield draw('look', `\`get(${key})\`: go back from the newest note. ${i < 0 ? 'Not one is about this key, so -1.' : `Note ${i + 1} is the first one about it: ${notes[i][1] < 0 ? 'removed, so -1' : notes[i][1]}.`}`, { pair: range(i + 1, notes.length), ...(i < 0 ? {} : { [notes[i][1] < 0 ? 'bad' : 'good']: [i] }) })
          } else if (verb === 'keysFrom') {
            const got = newest(0).filter(([k, v]) => v >= 0 && k >= key).map(([k]) => k).sort((a, b) => a - b).slice(0, more)
            out.push(got)
            yield draw('list', `\`keysFrom(${key}, ${more})\`: read all notes, keep the last one for each key, and sort. ${got.length ? `That gives ${got.join(', ')}.` : 'There is no such key.'}`, { good: range(0, notes.length).filter((i) => got.includes(notes[i][0]) && notes.findLastIndex(([k]) => k === notes[i][0]) === i) })
          } else if (verb === 'written') {
            out.push(total)
            yield draw('count', `\`written()\`: ${total}. It was added up with every file.`)
          } else {
            notes.push([key, verb === 'put' ? more : -1])
            out.push(null)
            const held = newest(start).length
            yield draw('note', `\`${verb}(${verb === 'put' ? `${key}, ${more}` : key})\`: one more note at the end. ${held < room ? `Since the last file there are notes about ${some(held, 'key')}, and ${room} are needed for the next.` : `That makes ${some(held, 'key')} since the last file, so a file is due.`}`, { now: [notes.length - 1] })
            if (held < room) continue
            let level = 0, from = start
            start = notes.length
            for (;;) {
              const size = newest(from).filter(([, v]) => v >= 0 || from > 0).length
              total += size
              files.push({ level, from, to: notes.length, size })
              yield draw('file', `${level ? 'Two files of the same level: the merged one' : 'The file'} covers notes ${from + 1} to ${notes.length}. ${size === 1 ? 'One note is' : `${size || 'No'} notes are`} written${from ? '' : ', and nothing about removed keys, as no older file exists'}.`, { pair: range(from, notes.length) })
              if (files.length < 2 || files.at(-2).level !== level) break
              files.pop()
              from = files.pop().from
              level++
            }
          }
        }
        yield draw([], 'All calls are answered. Every question had to go through the long list.')
        return out
      },
      code: {
        python: `
class FileStore:
    def __init__(self, room):
        self.room = room
        self.notes = []                          #@ begin
        self.files = []          # [level, first note]
        self.start = self.total = 0

    def newest(self, start):
        return dict(self.notes[start:])

    def note(self, key, value):
        self.notes.append((key, value))          #@ note
        if len(self.newest(self.start)) < self.room:   #@ note
            return
        level, start = 0, self.start
        self.start = len(self.notes)
        while True:
            values = self.newest(start).values()           #@ file
            self.total += sum(value >= 0 or start > 0 for value in values)   #@ file
            if not self.files or self.files[-1][0] != level:
                break
            level, start = level + 1, self.files.pop()[1]   #@ file
        self.files.append([level, start])        #@ file

    def put(self, key, value):
        self.note(key, value)

    def remove(self, key):
        self.note(key, -1)

    def get(self, key):
        for known, value in reversed(self.notes):   #@ look
            if known == key:                     #@ look
                return value                     #@ look
        return -1

    def keys_from(self, key, count):
        newest = self.newest(0).items()          #@ list
        keys = [k for k, value in newest if value >= 0 and k >= key]   #@ list
        return sorted(keys)[:count]              #@ list

    def written(self):
        return self.total                        #@ count
`,
        js: `
class FileStore {
  constructor(room) {
    this.room = room;
    this.notes = [];                             //@ begin
    this.files = [];        // { level, start }, start is the first note of it
    this.start = this.total = 0;
  }
  newest(start) {
    const last = new Map();
    for (let i = start; i < this.notes.length; i++) last.set(...this.notes[i]);
    return last;
  }
  note(key, value) {
    this.notes.push([key, value]);               //@ note
    if (this.newest(this.start).size < this.room) return;   //@ note
    let level = 0, start = this.start;
    this.start = this.notes.length;
    while (true) {
      const values = [...this.newest(start).values()];                     //@ file
      this.total += values.filter((last) => last >= 0 || start > 0).length;   //@ file
      if (!this.files.length || this.files.at(-1).level !== level) break;
      start = this.files.pop().start;            //@ file
      level++;                                   //@ file
    }
    this.files.push({ level, start });           //@ file
  }
  put(key, value) {
    this.note(key, value);
  }
  remove(key) {
    this.note(key, -1);
  }
  get(key) {
    for (let i = this.notes.length - 1; i >= 0; i--)   //@ look
      if (this.notes[i][0] === key) return this.notes[i][1];   //@ look
    return -1;
  }
  keysFrom(key, count) {
    const keys = [];                             //@ list
    for (const [k, value] of this.newest(0)) if (value >= 0 && k >= key) keys.push(k);   //@ list
    return keys.sort((a, b) => a - b).slice(0, count);   //@ list
  }
  written() {
    return this.total;                           //@ count
  }
}
`,
        java: `
import java.util.*;

class FileStore {
  private final int room;
  private final List<int[]> notes = new ArrayList<>();   //@ begin
  private final Deque<int[]> files = new ArrayDeque<>();   // {level, first note}
  private int start, total;

  FileStore(int room) { this.room = room; }

  private TreeMap<Integer, Integer> newest(int start) {
    TreeMap<Integer, Integer> last = new TreeMap<>();
    for (int i = start; i < notes.size(); i++) last.put(notes.get(i)[0], notes.get(i)[1]);
    return last;
  }

  private void note(int key, int value) {
    notes.add(new int[]{key, value});            //@ note
    if (newest(start).size() < room) return;     //@ note
    int level = 0, from = start;
    start = notes.size();
    while (true) {
      for (int last : newest(from).values()) if (last >= 0 || from > 0) total++;   //@ file
      if (files.isEmpty() || files.peek()[0] != level) break;
      from = files.pop()[1];                     //@ file
      level++;                                   //@ file
    }
    files.push(new int[]{level, from});          //@ file
  }

  void put(int key, int value) { note(key, value); }

  void remove(int key) { note(key, -1); }

  int get(int key) {
    for (int i = notes.size() - 1; i >= 0; i--)  //@ look
      if (notes.get(i)[0] == key) return notes.get(i)[1];   //@ look
    return -1;
  }

  int[] keysFrom(int key, int count) {
    return newest(0).tailMap(key).entrySet().stream().filter(e -> e.getValue() >= 0)   //@ list
        .limit(count).mapToInt(Map.Entry::getKey).toArray();   //@ list
  }

  int written() { return total; }                //@ count
}
`,
        cpp: `
#include <map>
#include <utility>
#include <vector>
using namespace std;

class FileStore {
  int room, start = 0, total = 0;
  vector<pair<int, int>> notes;                  //@ begin
  vector<pair<int, int>> files;                  // level and first note

  map<int, int> newest(int from) {
    map<int, int> last;
    for (size_t i = from; i < notes.size(); i++) last[notes[i].first] = notes[i].second;
    return last;
  }

  void note(int key, int value) {
    notes.push_back({key, value});               //@ note
    if ((int)newest(start).size() < room) return;   //@ note
    int level = 0, from = start;
    start = notes.size();
    while (true) {
      for (auto& last : newest(from)) if (last.second >= 0 || from > 0) total++;   //@ file
      if (files.empty() || files.back().first != level) break;
      from = files.back().second;                //@ file
      files.pop_back();                          //@ file
      level++;                                   //@ file
    }
    files.push_back({level, from});              //@ file
  }

 public:
  FileStore(int room) : room(room) {}

  void put(int key, int value) { note(key, value); }

  void remove(int key) { note(key, -1); }

  int get(int key) {
    for (size_t i = notes.size(); i-- > 0; )     //@ look
      if (notes[i].first == key) return notes[i].second;   //@ look
    return -1;
  }

  vector<int> keysFrom(int key, int count) {
    vector<int> out;                             //@ list
    for (auto& [k, value] : newest(0))           //@ list
      if (value >= 0 && k >= key && (int)out.size() < count) out.push_back(k);   //@ list
    return out;                                  //@ list
  }

  int written() { return total; }                //@ count
};
`,
      },
    },
    {
      id: 'sorted-files',
      name: 'Sorted files, asked from the newest to the oldest',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'For n calls. A note is written once more each time its file doubles, so at most about log n times. A question looks into each of at most log n files and searches there in log n steps.',
      idea: [
        'The memory is a map. When it is full, its notes are sorted and become a file. After that, as long as the two newest files have the same level, **merge** them as two sorted lists: always take the smaller key, and at equal keys only the newer note.',
        'A removal is a note too, a **gravestone**. It tells everybody who asks: stop here, the key is gone, whatever older files say. Only when no older file exists can nobody be misled any more, and the gravestone may go.',
        '`get` asks the memory, then the files from the newest to the oldest, each one by binary search. The first note about the key is the answer, also if it is a gravestone.',
        '`keysFrom` stands in the memory and in each file at the first key that is large enough. Take the smallest of these keys again and again. The newest note about it decides, and all others with this key step on.',
      ],
      right: 'The files cover the past without gaps, the newest file the latest stretch. So the first note found on the way from new to old is the newest one there is. Merging two neighbours keeps this: for each key the newer note stays. Dropping a gravestone in the oldest file changes nothing, since “no note” and “removed” give the same answer there. And there are at most log n files, because their levels are all different, and a file of level h holds the notes of 2ʰ full memories.',
      use: 'This is how many large databases store their data, because writing one large sorted file is much faster than changing a thousand places. They pay with some extra work for reading.',
      views: { memory: { type: 'map', label: 'memory' }, files: { type: 'grid', look: 'table', label: 'files on the disk, newest on top' } },
      *steps({ room, calls }) {
        const files = [], out = []
        let memory = new Map(), total = 0
        const draw = (at, say, tone = {}, mark = {}) => ({ at, say, vars: { total }, memory: { pairs: [...memory].map(([k, v]) => [k, v < 0 ? '×' : v]), tone: mark }, files: filesOf(files, tone) })
        const write = (level, notes) => { const kept = files.length ? notes : notes.filter(([, v]) => v >= 0); files.push({ level, notes: kept }); total += kept.length; return notes.length - kept.length }
        yield draw('begin', `The memory has room for ${some(room, 'key')}. There is no file yet.`)
        for (const [verb, key, more] of calls) {
          if (verb === 'get') {
            const has = memory.has(key), file = has ? undefined : files.findLast((f) => f.notes.some(([k]) => k === key)), value = has ? memory.get(key) : file?.notes.find(([k]) => k === key)[1] ?? -1
            out.push(value)
            const say = has ? `the memory has a note about it, and nothing is newer: ${value < 0 ? 'removed, so -1' : value}.` : !file ? `${files.length ? 'neither the memory nor a file has' : 'there is no file, and the memory has no'} ${files.length ? 'a ' : ''}note about it, so -1.` : `not in memory. ${files.at(-1) === file ? 'The newest file' : 'A file further down'} has a note: ${value < 0 ? 'removed, so -1' : value}.`
            yield draw([...(has ? ['memory'] : files.length ? ['search'] : []), ...(has || file ? [] : ['nobody'])], `\`get(${key})\`: ${say}`, { [value < 0 ? 'bad' : 'good']: (f, n) => f === file && n[0] === key }, has ? { [value < 0 ? 'bad' : 'good']: [key] } : {})
          } else if (verb === 'keysFrom') {
            const rows = [[...memory].sort(byKey), ...files.map((f) => f.notes).reverse()].map((notes) => ({ notes, at: placeOf(notes, key) })), got = [], seen = []
            while (got.length < more) {
              let best = null
              for (const row of rows) if (row.at < row.notes.length && (!best || row.notes[row.at][0] < best.notes[best.at][0])) best = row
              if (!best) break
              const [k, v] = best.notes[best.at]
              seen.push(`${k}${v < 0 ? ' is gone' : ''}`)
              if (v >= 0) got.push(k)
              for (const row of rows) if (row.at < row.notes.length && row.notes[row.at][0] === k) row.at++
            }
            out.push(got)
            yield draw(['stand', ...(seen.length ? ['smallest', 'step'] : [])], `\`keysFrom(${key}, ${more})\`: ${seen.length ? `always the smallest key in all rows: ${seen.join(', ')}. ${got.length < more ? 'Then all rows are at their end.' : 'That is enough.'}` : 'no row has a key that large.'}`, { good: (f, n) => got.includes(n[0]) && n[1] >= 0 && !memory.has(n[0]) && files.findLast((g) => g.notes.some(([k]) => k === n[0])) === f }, { good: got.filter((k) => memory.has(k)) })
          } else if (verb === 'written') {
            out.push(total)
            yield draw('count', `\`written()\`: ${total}.`)
          } else {
            const known = memory.has(key)
            memory.set(key, verb === 'put' ? more : -1)
            out.push(null)
            yield draw('note', `\`${verb}(${verb === 'put' ? `${key}, ${more}` : key})\`: ${known ? 'the new note takes the place of the old one in memory' : verb === 'put' ? 'a note in memory' : 'a gravestone in memory, because older files may know the key'}.${memory.size === room ? ' Now the memory is full.' : ''}`, {}, { now: [key] })
            if (memory.size < room) continue
            const notes = [...memory].sort(byKey)
            memory = new Map()
            const lost = write(0, notes)
            yield draw(['write', 'flush'], `Its notes are written as a file of level 0, sorted by key.${lost ? ' It is the oldest file, so it needs no gravestones.' : ''}`, { now: (f) => f === files.at(-1) })
            while (files.length > 1 && files.at(-1).level === files.at(-2).level) {
              const newer = files.at(-1), older = files.at(-2), both = older.notes.filter(([k]) => newer.notes.some(([q]) => q === k)).map(([k]) => k)
              yield draw([], `Two files have level ${newer.level}.${both.length ? ` Both know ${both.join(', ')}, and the newer note wins.` : ' They have no key in common.'}`, { bad: (f, n) => f === older && both.includes(n[0]), pair: (f, n) => (f === older || f === newer) && n[1] >= 0 })
              files.length -= 2
              const gone = write(newer.level + 1, merged(older.notes, newer.notes))
              yield draw(['merge', 'write'], `Merged into one file of level ${newer.level + 1} with ${some(files.at(-1).notes.length, 'note')}.${gone ? ' No older file is left, so gravestones are not needed any more.' : files.length > 1 && files.at(-1).notes.some(([, v]) => v < 0) ? ' The gravestone stays, because there is an older file.' : ''}`, { now: (f, n) => f === files.at(-1) && n[1] >= 0 })
            }
          }
        }
        yield draw([], `All calls are answered. ${some(total, 'note')} were written to the disk, and none was ever changed there.`.replace('1 note were', '1 note was').replace('no notes', 'No notes'))
        return out
      },
      code: {
        python: `
from bisect import bisect_left

class FileStore:
    def __init__(self, room):
        self.room, self.total = room, 0
        self.memory = {}                         #@ begin
        self.files = []   # (level, notes), the newest at the end  #@ begin

    def write(self, level, notes):
        if not self.files:                       #@ write
            notes = [note for note in notes if note[1] >= 0]   #@ write
        self.files.append((level, notes))        #@ write
        self.total += len(notes)                 #@ write

    def note(self, key, value):
        self.memory[key] = value                 #@ note
        if len(self.memory) < self.room:
            return
        self.write(0, sorted(self.memory.items()))   #@ flush
        self.memory = {}                         #@ flush
        while len(self.files) > 1 and self.files[-1][0] == self.files[-2][0]:
            level, newer = self.files.pop()      #@ merge
            older = self.files.pop()[1]          #@ merge
            self.write(level + 1, sorted((dict(older) | dict(newer)).items()))   #@ merge

    def put(self, key, value):
        self.note(key, value)

    def remove(self, key):
        self.note(key, -1)

    def get(self, key):
        if key in self.memory:
            return self.memory[key]              #@ memory
        for _, notes in reversed(self.files):    #@ search
            i = bisect_left(notes, (key,))       #@ search
            if i < len(notes) and notes[i][0] == key:   #@ search
                return notes[i][1]               #@ search
        return -1                                #@ nobody

    def keys_from(self, key, count):
        rows = [sorted(self.memory.items())]     #@ stand
        rows += [notes for _, notes in reversed(self.files)]   #@ stand
        at = [bisect_left(notes, (key,)) for notes in rows]    #@ stand
        out = []
        while len(out) < count:
            best = None
            for notes, i in zip(rows, at):                     #@ smallest
                if i < len(notes) and (best is None or notes[i][0] < best[0]):   #@ smallest
                    best = notes[i]                            #@ smallest
            if best is None:
                break
            if best[1] >= 0:
                out.append(best[0])
            for r, notes in enumerate(rows):                   #@ step
                if at[r] < len(notes) and notes[at[r]][0] == best[0]:   #@ step
                    at[r] += 1                                 #@ step
        return out

    def written(self):
        return self.total                        #@ count
`,
        js: QUICK,
        java: `
import java.util.*;

class FileStore {
  private final int room;
  private int total;
  private TreeMap<Integer, Integer> memory = new TreeMap<>();   //@ begin
  private final List<List<int[]>> files = new ArrayList<>();    //@ begin
  private final List<Integer> levels = new ArrayList<>();

  FileStore(int room) { this.room = room; }

  private static int place(List<int[]> notes, int key) {
    int i = Collections.binarySearch(notes, new int[]{key}, (a, b) -> a[0] - b[0]);
    return i < 0 ? -i - 1 : i;
  }

  private static List<int[]> merge(List<int[]> older, List<int[]> newer) {
    List<int[]> out = new ArrayList<>();
    int i = 0;
    for (int[] note : newer) {
      while (i < older.size() && older.get(i)[0] < note[0]) out.add(older.get(i++));
      if (i < older.size() && older.get(i)[0] == note[0]) i++;
      out.add(note);
    }
    out.addAll(older.subList(i, older.size()));
    return out;
  }

  private List<int[]> sortedMemory() {
    List<int[]> notes = new ArrayList<>();
    memory.forEach((key, value) -> notes.add(new int[]{key, value}));
    return notes;
  }

  private void write(int level, List<int[]> notes) {
    if (files.isEmpty()) notes.removeIf(note -> note[1] < 0);   //@ write
    files.add(notes);                            //@ write
    levels.add(level);                           //@ write
    total += notes.size();                       //@ write
  }

  private void note(int key, int value) {
    memory.put(key, value);                      //@ note
    if (memory.size() < room) return;
    write(0, sortedMemory());                    //@ flush
    memory = new TreeMap<>();                    //@ flush
    for (int n = files.size(); n > 1 && levels.get(n - 1).equals(levels.get(n - 2)); n--) {
      List<int[]> newer = files.remove(n - 1), older = files.remove(n - 2);   //@ merge
      int level = levels.remove(n - 1) + 1;      //@ merge
      levels.remove(n - 2);                      //@ merge
      write(level, merge(older, newer));         //@ merge
    }
  }

  void put(int key, int value) { note(key, value); }

  void remove(int key) { note(key, -1); }

  int get(int key) {
    if (memory.containsKey(key)) return memory.get(key);   //@ memory
    for (int f = files.size() - 1; f >= 0; f--) {          //@ search
      List<int[]> notes = files.get(f);                    //@ search
      int i = place(notes, key);                           //@ search
      if (i < notes.size() && notes.get(i)[0] == key) return notes.get(i)[1];   //@ search
    }
    return -1;                                   //@ nobody
  }

  int[] keysFrom(int key, int count) {
    List<List<int[]>> rows = new ArrayList<>(files);   //@ stand
    rows.add(sortedMemory());                    //@ stand
    int[] at = rows.stream().mapToInt(notes -> place(notes, key)).toArray();   //@ stand
    int[] out = new int[count];
    int size = 0;
    while (size < count) {
      int[] best = null;
      for (int r = rows.size() - 1; r >= 0; r--) {                                  //@ smallest
        int[] note = at[r] < rows.get(r).size() ? rows.get(r).get(at[r]) : null;    //@ smallest
        if (note != null && (best == null || note[0] < best[0])) best = note;       //@ smallest
      }
      if (best == null) break;
      if (best[1] >= 0) out[size++] = best[0];
      for (int r = 0; r < at.length; r++)                                           //@ step
        if (at[r] < rows.get(r).size() && rows.get(r).get(at[r])[0] == best[0]) at[r]++;   //@ step
    }
    return Arrays.copyOf(out, size);
  }

  int written() { return total; }                //@ count
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <map>
#include <utility>
#include <vector>
using namespace std;

class FileStore {
  typedef pair<int, int> Note;                   // a key with its value
  typedef vector<Note> Notes;
  int room, total = 0;
  map<int, int> memory;                          //@ begin
  vector<pair<int, Notes>> files;                //@ begin

  static int place(const Notes& notes, int key) {
    return lower_bound(notes.begin(), notes.end(), make_pair(key, -1)) - notes.begin();
  }

  void write(int level, Notes notes) {
    auto gone = [](const Note& note) { return note.second < 0; };
    auto end = files.empty() ? remove_if(notes.begin(), notes.end(), gone) : notes.end();   //@ write
    notes.erase(end, notes.end());               //@ write
    total += notes.size();                       //@ write
    files.push_back({level, move(notes)});       //@ write
  }

  static Notes merge(const Notes& older, const Notes& newer) {
    Notes out;             // where both know a key, set_union takes the one of the first list
    auto less = [](const Note& a, const Note& b) { return a.first < b.first; };
    set_union(newer.begin(), newer.end(), older.begin(), older.end(),
              back_inserter(out), less);
    return out;
  }

  void note(int key, int value) {
    memory[key] = value;                         //@ note
    if ((int)memory.size() < room) return;
    write(0, Notes(memory.begin(), memory.end()));   //@ flush
    memory.clear();                              //@ flush
    while (files.size() > 1 && files.back().first == files[files.size() - 2].first) {
      auto newer = move(files.back());           //@ merge
      files.pop_back();                          //@ merge
      auto older = move(files.back());           //@ merge
      files.pop_back();                          //@ merge
      write(newer.first + 1, merge(older.second, newer.second));   //@ merge
    }
  }

 public:
  FileStore(int room) : room(room) {}

  void put(int key, int value) { note(key, value); }

  void remove(int key) { note(key, -1); }

  int get(int key) {
    if (memory.count(key)) return memory[key];   //@ memory
    for (size_t f = files.size(); f-- > 0; ) {   //@ search
      const Notes& notes = files[f].second;      //@ search
      int i = place(notes, key);                 //@ search
      if (i < (int)notes.size() && notes[i].first == key) return notes[i].second;   //@ search
    }
    return -1;                                   //@ nobody
  }

  vector<int> keysFrom(int key, int count) {
    Notes now(memory.begin(), memory.end());     //@ stand
    vector<const Notes*> rows = {&now};          //@ stand
    for (size_t f = files.size(); f-- > 0; ) rows.push_back(&files[f].second);   //@ stand
    vector<int> at, out;                         //@ stand
    for (auto notes : rows) at.push_back(place(*notes, key));   //@ stand
    while ((int)out.size() < count) {
      const Note* best = nullptr;
      for (size_t r = 0; r < rows.size(); r++) {                                 //@ smallest
        const Note* note = at[r] < (int)rows[r]->size() ? &(*rows[r])[at[r]] : nullptr;   //@ smallest
        if (note && (!best || note->first < best->first)) best = note;           //@ smallest
      }
      if (!best) break;
      if (best->second >= 0) out.push_back(best->first);
      for (size_t r = 0; r < rows.size(); r++)                                   //@ step
        if (at[r] < (int)rows[r]->size() && (*rows[r])[at[r]].first == best->first) at[r]++;   //@ step
    }
    return out;
  }

  int written() { return total; }                //@ count
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Drops the notes about removed keys too early', js: flaw(['if (!this.files.length) notes =', 'notes =']) },
    { name: 'Keeps the older note when merging', js: flaw(['merge(older.notes, newer.notes)', 'merge(newer.notes, older.notes)']) },
    { name: 'Asks the oldest file first', js: flaw(['let f = this.files.length - 1; f >= 0; f--', 'let f = 0; f < this.files.length; f++']) },
    { name: 'Keeps the notes about removed keys for ever', js: flaw([/ {4}if \(!this\.files\.length\) notes = .*\n/, '']) },
    { name: 'Writes a file after so many notes, not keys', js: flaw(['this.total = 0;', 'this.total = 0;\n    this.held = 0;'], ['if (this.memory.size < this.room) return;', 'if (++this.held < this.room) return;\n    this.held = 0;']) },
    { name: 'Merges only the two newest files once', js: flaw(['while (this.files.length > 1', 'if (this.files.length > 1']) },
    { name: 'Lists keys that were removed later', js: flaw(['(!best || note[0] < best[0])', '(!best || note[0] < best[0] || (note[0] === best[0] && best[1] < 0))']) },
  ],
  mistakes: [
    { title: 'Forgetting a removal too early', text: 'When two files are merged and the newer note says “removed”, it looks as if nothing had to be written. But if an older file has a value for the key, this value would count again. Keep the gravestone as long as any older file exists.', wrong: 'Drops the notes about removed keys too early', shows: { room: 1, calls: [['put', 2, 14], ['put', 5, 31], ['remove', 2], ['get', 2]] } },
    { title: 'Merging like any two sorted lists', text: 'In an ordinary merge both of two equal values are kept, and it does not matter which one comes first. Here the newer one is right and the older one has to go, so you must know which file is the newer one.', wrong: 'Keeps the older note when merging', shows: { room: 1, calls: [['put', 8, 17], ['put', 8, 64], ['get', 8]] } },
    { title: 'Counting notes instead of keys', text: 'A new note about a key in memory replaces the old one. Ten notes about one key take one place, so the memory is not full after `room` notes but after notes about `room` different keys.', wrong: 'Writes a file after so many notes, not keys', shows: { room: 2, calls: [['put', 1, 5], ['put', 1, 6], ['written']] } },
    { title: 'A list that believes each file on its own', text: 'For `keysFrom` it is not enough that some file has a value for a key. If a newer row says that it is gone, it is gone. So look at all rows with the same key together and trust the newest one.', wrong: 'Lists keys that were removed later', shows: { room: 2, calls: [['put', 3, 22], ['put', 6, 18], ['remove', 6], ['keysFrom', 1, 2]] } },
  ],
  questions: [
    { q: 'What happens if the power fails while notes are still in memory?', a: 'They would be lost. So real stores first write each note to the end of a plain file, in the order in which they come. After a restart this file is read once, and then the memory is as before.' },
    { q: 'How can a store avoid looking into every file for a key that does not exist?', a: 'With a Bloom filter for each file, a small list of bits. It answers “surely not here” or “maybe here”. Most files are then left out without reading them.' },
    { q: 'Why not merge everything into one file each time?', a: 'Then every full memory would rewrite all notes, and n notes would cost about n² in the end. With levels, a note is rewritten only when its file doubles, and that happens about log n times.' },
    { q: 'Would a heap be better for the list of keys?', a: 'It finds the smallest key of k rows in log k steps instead of k. With at most 17 rows that hardly matters. With hundreds of files, or for very long lists, it does.' },
    { q: 'How does this compare to a tree of pages?', a: 'A tree of pages changes a page where it lies, so each change is a write in some other place. Here all writes are long and in one piece. In return, one question may have to look into several files, and removed things take up room for a while.' },
  ],
  related: ['store-with-pages-on-a-slow-disk', 'value-at-a-point-in-time', 'merge-two-sorted-linked-lists'],
}
