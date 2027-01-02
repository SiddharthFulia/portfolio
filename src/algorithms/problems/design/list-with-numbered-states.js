const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lampsOf = (n) => (n === 1 ? 'one lamp' : `${n} lamps`)

export default {
  rank: 436,
  title: 'List that remembers its old states',
  known: ['snapshot array', 'version history'],
  also: ['design a snapshot array', 'list with versions', 'persistent array'],
  level: 'medium',
  sections: ['binary-search'],
  tags: ['design', 'binary search', 'hash map'],
  topics: ['searching', 'hash-tables', 'arrays'],
  about: 'Take a photo of a lamp board whenever you like, and ask later how bright a lamp was on any of them, without copying the board.',

  task: [
    'The light board of a small theatre has lamps numbered from 0. Build a class `LampBoard`, made with the number of lamps. All of them are off at first, that is level 0. `set(lamp, level)` changes the level of one lamp.',
    '`photo()` records the state of the whole board and returns the number of the photo: 0 for the first, then 1, 2 and so on. `look(lamp, photo)` returns the level this lamp had on that photo. Later changes never touch an old photo.',
    'You are only asked about photos that have been taken already.',
  ],
  call: {
    kind: 'class',
    name: 'LampBoard',
    takes: {
      lamps: { type: 'int', label: 'Number of lamps', min: 1, max: 1000, most: 6 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 10000, least: 1, upTo: 20000, most: 14 },
    },
    does: { set: { takes: { lamp: 'int', level: 'int' } }, photo: { gives: 'int' }, look: { takes: { lamp: 'int', photo: 'int' }, gives: 'int' } },
    valid({ lamps, calls }) {
      let photos = 0
      for (const [verb, lamp, photo] of calls) {
        if (verb === 'photo') photos++
        else if (lamp >= lamps) return `There is no lamp ${lamp}. The last one has the number ${lamps - 1}.`
        else if (verb === 'look' && photo >= photos) return photos ? `Photo ${photo} is not taken yet. The newest one is ${photos - 1}.` : 'There is a question before the first photo.'
      }
    },
  },
  examples: [
    { in: { lamps: 3, calls: [['set', 0, 5], ['set', 2, 8], ['photo'], ['set', 0, 9], ['photo'], ['photo'], ['set', 0, 4], ['look', 0, 0], ['look', 0, 2], ['look', 1, 1], ['look', 2, 2], ['photo'], ['look', 0, 3]] }, out: [null, null, 0, null, 1, 2, null, 5, 9, 0, 8, 3, 4], why: 'Lamp 0 had 5 on photo 0 and 9 on photos 1 and 2. The 4 came after photo 2 and shows up on photo 3. Lamp 1 was never on.' },
    { in: { lamps: 2, calls: [['set', 1, 3], ['set', 1, 6], ['photo'], ['set', 1, 0], ['photo'], ['look', 1, 0], ['look', 1, 1]] }, out: [null, null, 0, null, 1, 6, 0], why: 'Two changes before the same photo: only the last one is on it. A lamp can also be turned off again.' },
  ],
  limits: [
    { is: 'Up to 20,000 calls', so: 'There can be 5,000 photos and 10,000 questions. Going from photo to photo for each question makes 25 million looks.' },
    { is: 'Up to 1,000 lamps', so: 'A full copy of the board for each photo stores 1,000 levels, even if a single lamp has changed.' },
    { is: 'Levels from 0 to 10,000', so: 'A 0 is a real level, a lamp that was turned off. It does not mean that nothing is known.' },
  ],
  hints: [
    'The plainest way is a copy of the board for each photo. How many of the levels in it are different from the photo before?',
    'Write down only the changes, each with the number of the next photo. How do you find out the level of a lamp on a photo for which it was not changed?',
    'Sort these notes by lamp instead of by photo. In which order do the notes of one lamp lie, and which one of them do you need?',
  ],
  asks: {
    views: { board: { type: 'row', label: 'board now, one place for each lamp' }, photos: { type: 'grid', label: 'photos: one row each, one column for each lamp' } },
    *steps() {
      const draw = (say, now, photos, rowTone = {}, tone = {}, vars = {}) => ({ say, vars, board: { cells: now, tone: rowTone }, photos: { rows: photos, left: photos.map((_, i) => `photo ${i}`), top: [0, 1, 2], tone } })
      yield draw('Three lamps. Lamp 0 is set to 5 and lamp 2 to 8. Lamp 1 stays off.', [5, 0, 8], [], { now: [0, 2] })
      yield draw('photo records this state and returns its number, 0.', [5, 0, 8], [[5, 0, 8]], {}, { good: [[0, 0], [0, 1], [0, 2]] }, { answer: 0 })
      yield draw('Lamp 0 is set to 9. Two photos follow, 1 and 2, and both show the same.', [9, 0, 8], [[5, 0, 8], [9, 0, 8], [9, 0, 8]], { now: [0] }, { now: [[1, 0], [2, 0]] })
      yield draw('Lamp 0 is set to 4. No photo shows that yet.', [4, 0, 8], [[5, 0, 8], [9, 0, 8], [9, 0, 8]], { bad: [0] })
      yield draw('look 0 0 asks for lamp 0 on photo 0. The answer is 5, although the lamp has 4 now.', [4, 0, 8], [[5, 0, 8], [9, 0, 8], [9, 0, 8]], {}, { good: [[0, 0]] }, { answer: 5 })
      yield draw('look 0 2 returns 9. The lamp was not changed for photo 2, it kept the level from before.', [4, 0, 8], [[5, 0, 8], [9, 0, 8], [9, 0, 8]], {}, { good: [[2, 0]] }, { answer: 9 })
    },
  },
  hidden: [
    { name: 'A photo of a dark board', in: { lamps: 1, calls: [['photo'], ['look', 0, 0]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Changed only after the photo', in: { lamps: 2, calls: [['photo'], ['set', 1, 7], ['look', 1, 0], ['photo'], ['look', 1, 1]] }, breaks: 'Code that keeps the board itself instead of a copy.', catches: ['Keeps the board itself instead of a copy', 'Counts a change for the photo before it'] },
    { name: 'One change and many photos', in: { lamps: 1, calls: [['set', 0, 6], ['photo'], ['photo'], ['photo'], ['photo'], ['look', 0, 3], ['look', 0, 0]] }, breaks: 'Code that knows a level only on the photo right after the change.', catches: ['Knows a level only on the photo right after the change'] },
    { name: 'Changed three times before one photo', in: { lamps: 1, calls: [['set', 0, 1], ['set', 0, 2], ['set', 0, 3], ['photo'], ['look', 0, 0]] }, breaks: 'Code that keeps the first of several changes before one photo.', catches: ['Keeps the first of several changes before one photo'] },
    { name: 'A new level for every photo', in: { lamps: 1, calls: [['set', 0, 4], ['photo'], ['set', 0, 5], ['photo'], ['set', 0, 6], ['photo'], ['set', 0, 7], ['look', 0, 0], ['look', 0, 1], ['look', 0, 2]] }, breaks: 'Code that counts a change for the photo before it.', catches: ['Keeps the board itself instead of a copy', 'Counts a change for the photo before it'] },
    { name: 'First change late', in: { lamps: 2, calls: [['photo'], ['photo'], ['set', 0, 9], ['photo'], ['look', 0, 1], ['look', 0, 2], ['look', 1, 2]] }, breaks: 'Code that keeps the board itself instead of a copy, or that counts a change for the photo before it.', catches: ['Keeps the board itself instead of a copy', 'Counts a change for the photo before it'] },
    { name: 'Off and on again', in: { lamps: 1, calls: [['set', 0, 8], ['photo'], ['set', 0, 0], ['photo'], ['set', 0, 8], ['photo'], ['look', 0, 1], ['look', 0, 2]] }, breaks: 'Code that keeps the board itself instead of a copy, or that counts a change for the photo before it.', catches: ['Keeps the board itself instead of a copy', 'Counts a change for the photo before it'] },
    { name: 'Two lamps take turns', in: { lamps: 2, calls: [['set', 0, 1], ['photo'], ['set', 1, 2], ['photo'], ['set', 0, 3], ['photo'], ['look', 0, 1], ['look', 1, 0], ['look', 1, 2], ['look', 0, 2]] }, breaks: 'Code that knows a level only on the photo right after the change, or that keeps the board itself instead of a copy.', catches: ['Keeps the board itself instead of a copy', 'Knows a level only on the photo right after the change', 'Counts a change for the photo before it'] },
    { name: 'Largest level on the last lamp', in: { lamps: 1000, calls: [['set', 999, 10000], ['photo'], ['look', 999, 0], ['look', 0, 0]] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only a photo', in: { lamps: 1, calls: [['photo']] }, breaks: 'Code that counts the photos from 1. The first one has the number 0.' },
    { name: 'Random, size 20,000', size: 20000, make: 'random', breaks: 'Code that keeps the first of several changes before one photo, or that knows a level only on the photo right after the change.', catches: ['Keeps the board itself instead of a copy', 'Knows a level only on the photo right after the change', 'Counts a change for the photo before it', 'Keeps the first of several changes before one photo'] },
    { name: 'Hardest, size 20,000', size: 20000, make: 'worst', breaks: 'Code that counts a change for the photo before it, or that keeps the board itself instead of a copy.', catches: ['Keeps the board itself instead of a copy', 'Counts a change for the photo before it'] },
  ],
  random(r, n = r.int(5, 13)) {
    const lamps = n > 13 ? r.int(20, 60) : r.int(1, 3)
    let photos = 0
    return { lamps, calls: r.list(n, () => {
      const verb = r.pick(['set', 'set', 'set', 'photo', 'photo', 'look', 'look', 'look'])
      if (verb === 'photo' || (verb === 'look' && !photos)) { photos++; return ['photo'] }
      return verb === 'set' ? [verb, r.int(0, lamps - 1), r.int(0, n > 13 ? 10000 : 20)] : [verb, r.int(0, lamps - 1), r.int(0, photos - 1)]
    }) }
  },
  worst(n) {
    const lamps = Math.min(1000, n), photos = Math.floor(n / 4)
    return { lamps, calls: Array.from({ length: n }, (_, i) => (i < 2 * photos ? (i % 2 ? ['photo'] : ['set', 0, i % 9973]) : ['look', i % 2, i % 4 < 2 ? photos - 1 : (i * 31) % photos])) }
  },

  approaches: [
    {
      id: 'copy-the-board-each-time',
      name: 'Copy the whole board for each photo',
      time: 'O(n · k)', space: 'O(n · k)',
      cost: 'For n calls on a board with k lamps. Setting and looking are one step each. But a photo writes down all k levels, and all copies stay in memory.',
      idea: 'Keep the board as a list. For a photo make a copy of this list and put it aside. The number of the photo is its place among the copies. To look, take the copy with this number and read the lamp in it.',
      right: 'A copy has its own places in memory. Later changes write into the board only, so the copy shows the state at the moment of the photo for ever.',
      use: 'If the board is small or photos are rare. A question is answered in one step, faster than in any other way.',
      views: { board: { type: 'row', label: 'board now, one place for each lamp' }, photos: { type: 'grid', label: 'copies. Pale: the same as one photo before' } },
      *steps({ lamps, calls }) {
        const now = Array(lamps).fill(0), photos = [], out = []
        const pale = () => photos.flatMap((p, i) => (i ? range(0, lamps).filter((l) => p[l] === photos[i - 1][l]).map((l) => [i, l]) : []))
        const draw = (at, say, rowTone = {}, tone = {}, vars = {}) => { const taken = Object.values(tone).flat().map(String); return { at, say, vars, board: { cells: now, tone: rowTone }, photos: { rows: photos.map((p) => [...p]), left: photos.map((_, i) => i), top: range(0, lamps), tone: { ...tone, gone: pale().filter((x) => !taken.includes(String(x))) } } } }
        yield draw('begin', `The board with ${lampsOf(lamps)} is dark. Each photo will be a full copy of it, so that later changes cannot reach it.`)
        for (const [verb, a, b] of calls) {
          if (verb === 'set') {
            now[a] = b
            out.push(null)
            yield draw('set', `set ${a} ${b}: lamp ${a} has the level ${b} now. ${photos.length ? 'No copy changes.' : ''}`.trim(), { good: [a] })
          } else if (verb === 'photo') {
            const same = photos.length ? now.filter((x, i) => x === photos.at(-1)[i]).length : 0
            photos.push([...now])
            out.push(photos.length - 1)
            yield draw('photo', `photo: copy all ${lampsOf(lamps).replace('one ', '1 ')}. This is number ${photos.length - 1}.${same ? ` ${same === lamps ? 'Nothing in it is new' : `${same} of the levels ${same === 1 ? 'is' : 'are'} the same as before`}.` : ''}`, {}, { good: range(0, lamps).filter((l) => photos.length < 2 || photos.at(-1)[l] !== photos.at(-2)[l]).map((l) => [photos.length - 1, l]) }, { answer: photos.length - 1 })
          } else {
            out.push(photos[b][a])
            yield draw('look', `look ${a} ${b}: read place ${a} in copy ${b}. The answer is ${photos[b][a]}.`, {}, { good: [[b, a]] }, { answer: photos[b][a] })
          }
        }
        yield draw([], photos.length ? `All calls are answered. ${photos.length * lamps} levels were copied, and the pale ones were not needed.` : 'All calls are answered.')
        return out
      },
      code: {
        python: `
class LampBoard:
    def __init__(self, lamps):
        self.now = [0] * lamps                   #@ begin
        self.photos = []                         #@ begin

    def set(self, lamp, level):
        self.now[lamp] = level                   #@ set

    def photo(self):
        self.photos.append(self.now[:])          #@ photo
        return len(self.photos) - 1              #@ photo

    def look(self, lamp, photo):
        return self.photos[photo][lamp]          #@ look
`,
        js: `
class LampBoard {
  constructor(lamps) {
    this.now = Array(lamps).fill(0);             //@ begin
    this.photos = [];                            //@ begin
  }
  set(lamp, level) {
    this.now[lamp] = level;                      //@ set
  }
  photo() {
    this.photos.push(this.now.slice());          //@ photo
    return this.photos.length - 1;               //@ photo
  }
  look(lamp, photo) {
    return this.photos[photo][lamp];             //@ look
  }
}
`,
        java: `
import java.util.*;

class LampBoard {
  private final int[] now;                       //@ begin
  private final List<int[]> photos = new ArrayList<>();   //@ begin

  LampBoard(int lamps) {
    now = new int[lamps];                        //@ begin
  }

  void set(int lamp, int level) {
    now[lamp] = level;                           //@ set
  }

  int photo() {
    photos.add(now.clone());                     //@ photo
    return photos.size() - 1;                    //@ photo
  }

  int look(int lamp, int photo) {
    return photos.get(photo)[lamp];              //@ look
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

class LampBoard {
  vector<int> now;                               //@ begin
  vector<vector<int>> photos;                    //@ begin

 public:
  LampBoard(int lamps) : now(lamps) {}           //@ begin

  void set(int lamp, int level) {
    now[lamp] = level;                           //@ set
  }

  int photo() {
    photos.push_back(now);                       //@ photo
    return photos.size() - 1;                    //@ photo
  }

  int look(int lamp, int photo) {
    return photos[photo][lamp];                  //@ look
  }
};
`,
      },
    },
    {
      id: 'only-the-changes-of-each-photo',
      name: 'Keep only what changed for each photo',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For n calls in total. A photo costs one step now, and each change is stored once. But a question may walk back through all earlier photos until it meets a change of its lamp.',
      idea: [
        'Two photos in a row hardly differ. So store for each photo only the lamps that were changed since the photo before. A change always goes into the notes of the next photo.',
        'If a lamp has no note for a photo, it kept its level. Then go to the photo before, and so on, until there is a note. If there is none at all, the lamp was never changed and is off.',
      ],
      right: 'The level on a photo is the one set last before it was taken. Changes between two photos stand in the notes of the later one, and there the last change has written over the others. So the first note met on the way back is the last change in time.',
      use: 'If questions are mostly about lamps that change often, or when memory counts more than time. Many programs store versions of files like this.',
      views: { notes: { type: 'grid', label: 'changes: a row per photo, a column per lamp' } },
      *steps({ lamps, calls }) {
        const notes = [new Map()], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { photos: notes.length - 1, ...vars }, notes: { rows: notes.map((m) => range(0, lamps).map((l) => m.get(l) ?? '')), left: notes.map((_, i) => (i === notes.length - 1 ? 'next' : i)), top: range(0, lamps), tone } })
        yield draw('begin', 'Only changes are written down. An empty cell means: the lamp is as it was one photo before. The last row is for the next photo.')
        for (const [verb, a, b] of calls) {
          const last = notes.length - 1
          if (verb === 'set') {
            const old = notes[last].get(a)
            notes[last].set(a, b)
            out.push(null)
            yield draw('set', `set ${a} ${b}: ${old === undefined ? `note it for the next photo, in the column of lamp ${a}` : `write it over the ${old}, which no photo has seen`}.`, { good: [[last, a]] })
          } else if (verb === 'photo') {
            const fresh = notes[last].size
            notes.push(new Map())
            out.push(last)
            yield draw('photo', `photo: the row is closed and gets the number ${last}. ${fresh ? `It took ${fresh === 1 ? 'one level' : `${fresh} levels`} instead of ${lamps}.` : 'It is empty, because nothing has changed.'}`, { kept: range(0, lamps).map((l) => [last, l]) }, { answer: last })
          } else {
            let p = b
            for (; p >= 0 && !notes[p].has(a); p--) yield draw('back', p === b ? `look ${a} ${b}: photo ${b} has no note about lamp ${a}. So it was as on the photo before. Go up.` : `Photo ${p} has none either. Go on upwards.`, { bad: [[p, a]] })
            out.push(p < 0 ? 0 : notes[p].get(a))
            yield p < 0
              ? draw('none', `look ${a} ${b}: there is no note up to photo ${b}. Lamp ${a} was still off, so the answer is 0.`, { gone: range(0, b + 1).map((i) => [i, a]) }, { answer: 0 })
              : draw('found', `look ${a} ${b}: ${p === b ? 'the note stands right in this row' : `the last change before that is in row ${p}`}. The answer is ${notes[p].get(a)}.`, { good: [[p, a]], gone: range(p + 1, b + 1).map((i) => [i, a]) }, { answer: notes[p].get(a) })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class LampBoard:
    def __init__(self, lamps):
        # The last one is always for the next photo.
        self.notes = [{}]                        #@ begin

    def set(self, lamp, level):
        self.notes[-1][lamp] = level             #@ set

    def photo(self):
        self.notes.append({})                    #@ photo
        return len(self.notes) - 2               #@ photo

    def look(self, lamp, photo):
        for p in range(photo, -1, -1):           #@ back
            if lamp in self.notes[p]:            #@ back
                return self.notes[p][lamp]       #@ found
        return 0                                 #@ none
`,
        js: `
class LampBoard {
  constructor(lamps) {
    // The last one is always for the next photo.
    this.notes = [new Map()];                    //@ begin
  }
  set(lamp, level) {
    this.notes[this.notes.length - 1].set(lamp, level);   //@ set
  }
  photo() {
    this.notes.push(new Map());                  //@ photo
    return this.notes.length - 2;                //@ photo
  }
  look(lamp, photo) {
    for (let p = photo; p >= 0; p--) {           //@ back
      const level = this.notes[p].get(lamp);     //@ back
      if (level !== undefined) return level;     //@ found
    }
    return 0;                                    //@ none
  }
}
`,
        java: `
import java.util.*;

class LampBoard {
  // The last one is always for the next photo.
  private final List<Map<Integer, Integer>> notes = new ArrayList<>();   //@ begin

  LampBoard(int lamps) {
    notes.add(new HashMap<>());                  //@ begin
  }

  void set(int lamp, int level) {
    notes.get(notes.size() - 1).put(lamp, level);   //@ set
  }

  int photo() {
    notes.add(new HashMap<>());                  //@ photo
    return notes.size() - 2;                     //@ photo
  }

  int look(int lamp, int photo) {
    for (int p = photo; p >= 0; p--) {           //@ back
      Integer level = notes.get(p).get(lamp);    //@ back
      if (level != null) return level;           //@ found
    }
    return 0;                                    //@ none
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

class LampBoard {
  // The last one is always for the next photo.
  vector<unordered_map<int, int>> notes;         //@ begin

 public:
  LampBoard(int lamps) : notes(1) {}             //@ begin

  void set(int lamp, int level) {
    notes.back()[lamp] = level;                  //@ set
  }

  int photo() {
    notes.push_back({});                         //@ photo
    return (int)notes.size() - 2;                //@ photo
  }

  int look(int lamp, int photo) {
    for (int p = photo; p >= 0; p--) {           //@ back
      auto level = notes[p].find(lamp);          //@ back
      if (level != notes[p].end()) return level->second;   //@ found
    }
    return 0;                                    //@ none
  }
};
`,
      },
    },
    {
      id: 'a-list-of-changes-per-lamp',
      name: 'A list of changes for each lamp',
      time: 'O(n log n)', space: 'O(n + k)',
      cost: 'For n calls on a board with k lamps. A photo only counts up a number. A question looks into the list of one lamp and halves it until the right note is found, for 5,000 notes in 13 looks.',
      idea: [
        'The notes stay the same, but they are sorted by lamp and not by photo. In the drawing that means: read the table by columns, and leave out the empty cells.',
        'So each lamp has a list of notes. A note says from which photo on it holds, and the level. This is the number of the next photo at the moment of the change.',
        'A question needs the last note of the lamp that is not newer than the photo. The notes lie in rising order, so look at the middle one: if it is too new, the right one lies in front of it, otherwise it is this one or one behind.',
      ],
      right: 'The number of the next photo never falls, so the list of each lamp is sorted by itself. A note holds until the next one of the same lamp begins. For a given photo it is therefore the last note with a number up to this photo. If there is none, the lamp was not touched before and has level 0.',
      use: 'For anything with many versions of which only little changes each time, such as documents, settings or the state of a game. The same search finds a price on a given day.',
      views: { notes: { type: 'grid', label: 'changes: read the column of one lamp' } },
      *steps({ lamps, calls }) {
        const notes = [new Map()], out = []
        const draw = (at, say, tone = {}, vars = {}) => ({ at, say, vars: { photos: notes.length - 1, ...vars }, notes: { rows: notes.map((m) => range(0, lamps).map((l) => m.get(l) ?? '')), left: notes.map((_, i) => (i === notes.length - 1 ? 'next' : i)), top: range(0, lamps), tone } })
        yield draw('begin', 'Each column is the list of one lamp. Empty cells are not stored, so a search can jump from note to note.')
        for (const [verb, a, b] of calls) {
          const last = notes.length - 1
          if (verb === 'set') {
            const old = notes[last].get(a), count = notes.filter((m) => m.has(a)).length
            notes[last].set(a, b)
            out.push(null)
            yield draw(old === undefined ? 'add' : 'over', `set ${a} ${b}: ${old === undefined ? `a new note for lamp ${a}, it holds from photo ${last} on. ${count ? `It is the newest of ${count + 1}.` : 'It is the first in this list.'}` : `the last note of lamp ${a} holds from photo ${last} on too. Write over its ${old}.`}`, { good: [[last, a]] })
          } else if (verb === 'photo') {
            notes.push(new Map())
            out.push(last)
            yield draw('photo', `photo: return ${last} and count on. No level is copied, notes from now on hold from photo ${last + 1}.`, {}, { answer: last })
          } else {
            const at = notes.flatMap((m, i) => (m.has(a) ? [i] : []))
            let low = 0, high = at.length
            const cells = (from, to) => at.slice(from, to).map((i) => [i, a])
            if (at.length) yield draw('open', `look ${a} ${b}: which is the last note of lamp ${a} from photo ${b} or earlier? It has ${at.length === 1 ? 'one note' : `${at.length} notes`}.`, { now: cells(0, at.length) }, { low, high })
            while (low < high) {
              const mid = (low + high) >> 1, fits = at[mid] <= b
              yield draw(['mid', fits ? 'right' : 'left'], `${high - low === 1 ? 'One note is left to check. It' : 'The middle note'} holds from photo ${at[mid] === last ? `${last}, which is not taken yet` : at[mid]}. ${fits ? `That is early enough. ${mid + 1 < high ? 'A later one may fit as well.' : ''}` : `That is too new for photo ${b}, and so is all below it.`}`.trim(), { gone: [...cells(0, low), ...cells(high, at.length)], now: cells(low, high).filter((x) => x[0] !== at[mid]), [fits ? 'good' : 'bad']: [[at[mid], a]] }, { low, high, mid })
              if (fits) low = mid + 1
              else high = mid
            }
            const level = low ? notes[at[low - 1]].get(a) : 0
            out.push(level)
            yield draw('answer', low ? `The last one that fits holds from photo ${at[low - 1]}, with the level ${level}. That is the answer.` : at.length ? `No note is old enough. Lamp ${a} was still off on photo ${b}, so the answer is 0.` : `look ${a} ${b}: lamp ${a} has no notes at all. It was never on, so the answer is 0.`, low ? { good: [[at[low - 1], a]] } : {}, { answer: level })
          }
        }
        yield draw([], `All ${calls.length} calls are answered.`)
        return out
      },
      code: {
        python: `
class LampBoard:
    def __init__(self, lamps):
        self.notes = [[] for _ in range(lamps)]  #@ begin
        self.photos = 0                          #@ begin

    def set(self, lamp, level):
        mine = self.notes[lamp]
        if mine and mine[-1][0] == self.photos:  #@ over
            mine[-1] = (self.photos, level)      #@ over
        else:
            mine.append((self.photos, level))    #@ add

    def photo(self):
        self.photos += 1                         #@ photo
        return self.photos - 1                   #@ photo

    def look(self, lamp, photo):
        mine = self.notes[lamp]                  #@ open
        low, high = 0, len(mine)                 #@ open
        while low < high:
            mid = (low + high) // 2              #@ mid
            if mine[mid][0] <= photo:
                low = mid + 1                    #@ right
            else:
                high = mid                       #@ left
        return mine[low - 1][1] if low > 0 else 0   #@ answer
`,
        js: `
class LampBoard {
  constructor(lamps) {
    this.notes = Array.from({ length: lamps }, () => []);   //@ begin
    this.photos = 0;                             //@ begin
  }
  set(lamp, level) {
    const mine = this.notes[lamp], last = mine[mine.length - 1];
    if (last && last.from === this.photos) {     //@ over
      last.level = level;                        //@ over
    } else {
      mine.push({ from: this.photos, level });   //@ add
    }
  }
  photo() {
    this.photos++;                               //@ photo
    return this.photos - 1;                      //@ photo
  }
  look(lamp, photo) {
    const mine = this.notes[lamp];               //@ open
    let low = 0, high = mine.length;             //@ open
    while (low < high) {
      const mid = (low + high) >> 1;             //@ mid
      if (mine[mid].from <= photo) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? mine[low - 1].level : 0;    //@ answer
  }
}
`,
        java: `
import java.util.*;

class LampBoard {
  private final List<List<int[]>> notes = new ArrayList<>();   //@ begin
  private int photos = 0;                        //@ begin

  LampBoard(int lamps) {
    for (int i = 0; i < lamps; i++) notes.add(new ArrayList<>());   //@ begin
  }

  void set(int lamp, int level) {
    List<int[]> mine = notes.get(lamp);
    if (!mine.isEmpty() && mine.get(mine.size() - 1)[0] == photos) {   //@ over
      mine.get(mine.size() - 1)[1] = level;      //@ over
    } else {
      mine.add(new int[]{photos, level});        //@ add
    }
  }

  int photo() {
    photos++;                                    //@ photo
    return photos - 1;                           //@ photo
  }

  int look(int lamp, int photo) {
    List<int[]> mine = notes.get(lamp);          //@ open
    int low = 0, high = mine.size();             //@ open
    while (low < high) {
      int mid = (low + high) / 2;                //@ mid
      if (mine.get(mid)[0] <= photo) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? mine.get(low - 1)[1] : 0;   //@ answer
  }
}
`,
        cpp: `
#include <utility>
#include <vector>
using namespace std;

class LampBoard {
  vector<vector<pair<int, int>>> notes;          //@ begin
  int photos = 0;                                //@ begin

 public:
  LampBoard(int lamps) : notes(lamps) {}         //@ begin

  void set(int lamp, int level) {
    auto& mine = notes[lamp];
    if (!mine.empty() && mine.back().first == photos) {   //@ over
      mine.back().second = level;                //@ over
    } else {
      mine.push_back({photos, level});           //@ add
    }
  }

  int photo() {
    photos++;                                    //@ photo
    return photos - 1;                           //@ photo
  }

  int look(int lamp, int photo) {
    const auto& mine = notes[lamp];              //@ open
    int low = 0, high = mine.size();             //@ open
    while (low < high) {
      int mid = (low + high) / 2;                //@ mid
      if (mine[mid].first <= photo) {
        low = mid + 1;                           //@ right
      } else {
        high = mid;                              //@ left
      }
    }
    return low > 0 ? mine[low - 1].second : 0;   //@ answer
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Keeps the board itself instead of a copy',
      js: `
class LampBoard {
  constructor(lamps) { this.now = Array(lamps).fill(0); this.photos = []; }
  set(lamp, level) { this.now[lamp] = level; }
  photo() { this.photos.push(this.now); return this.photos.length - 1; }
  look(lamp, photo) { return this.photos[photo][lamp]; }
}
`,
    },
    {
      name: 'Knows a level only on the photo right after the change',
      js: `
class LampBoard {
  constructor() { this.notes = [new Map()]; }
  set(lamp, level) { this.notes[this.notes.length - 1].set(lamp, level); }
  photo() { this.notes.push(new Map()); return this.notes.length - 2; }
  look(lamp, photo) { return this.notes[photo].get(lamp) ?? 0; }
}
`,
    },
    {
      name: 'Counts a change for the photo before it',
      js: `
class LampBoard {
  constructor(lamps) { this.notes = Array.from({ length: lamps }, () => []); this.photos = 0; }
  set(lamp, level) { this.notes[lamp].push([Math.max(0, this.photos - 1), level]); }
  photo() { return this.photos++; }
  look(lamp, photo) { return this.notes[lamp].filter((x) => x[0] <= photo).pop()?.[1] ?? 0; }
}
`,
    },
    {
      name: 'Keeps the first of several changes before one photo',
      js: `
class LampBoard {
  constructor(lamps) { this.notes = Array.from({ length: lamps }, () => []); this.photos = 0; }
  set(lamp, level) {
    const mine = this.notes[lamp];
    if (mine.length && mine[mine.length - 1][0] === this.photos) return;
    mine.push([this.photos, level]);
  }
  photo() { return this.photos++; }
  look(lamp, photo) { return this.notes[lamp].filter((x) => x[0] <= photo).pop()?.[1] ?? 0; }
}
`,
    },
  ],
  mistakes: [
    { title: 'Putting the same list aside each time', text: 'In most languages `photos.push(now)` stores no copy but a reference to the one list there is. Then all photos show the same, namely the board of today. Copy it with `slice`, `clone` or `[:]`.', wrong: 'Keeps the board itself instead of a copy', shows: { lamps: 1, calls: [['set', 0, 5], ['photo'], ['set', 0, 9], ['look', 0, 0]] } },
    { title: 'Taking a missing note for level 0', text: 'No note means that the lamp was not changed, not that it is off. You have to go back to the last note before that. Only if there is none, the level is 0.', wrong: 'Knows a level only on the photo right after the change', shows: { lamps: 1, calls: [['set', 0, 5], ['photo'], ['photo'], ['look', 0, 1]] } },
    { title: 'Being off by one with the number', text: 'A change after photo 0 is first seen on photo 1. So it gets the number of the next photo, which is the count of photos taken so far, and not the number of the last one.', wrong: 'Counts a change for the photo before it', shows: { lamps: 1, calls: [['photo'], ['set', 0, 5], ['look', 0, 0]] } },
    { title: 'Several changes before one photo', text: 'Only the last of them can be seen. Either write over the note with the same number, or append and always take the last one that fits. Both work, but keeping the first is wrong.', wrong: 'Keeps the first of several changes before one photo', shows: { lamps: 1, calls: [['set', 0, 3], ['set', 0, 6], ['photo'], ['look', 0, 0]] } },
  ],
  questions: [
    { q: 'How much memory does the last way save?', a: 'With 1,000 lamps, 5,000 photos and 5,000 changes the copies hold five million levels, the notes only 5,000. In return a question takes about 13 looks instead of one.' },
    { q: 'Can I also go back to an old photo and go on from there?', a: 'Not with these lists, because they only know one line of time. If each photo may be the start of new changes, you need a tree of versions. A balanced tree in which unchanged parts are shared does that in log k steps for each change.' },
    { q: 'What if a lamp is set to the level it already has?', a: 'Nothing goes wrong, it is only a note too many. You can compare with the last note first and leave it out. The answers are the same either way.' },
    { q: 'How do programs for versions of files do it?', a: 'They mix the first two ways: a full copy from time to time and only the differences in between. A question then walks back a few steps at most, up to the last full copy.' },
    { q: 'Is there a ready-made search for this?', a: 'Yes. In Java a `TreeMap` for each lamp has `floorEntry(photo)`, which returns the last entry up to this number. In Python and C++, `bisect_right` and `upper_bound` find the place in a sorted list.' },
  ],
  related: ['value-at-a-point-in-time', 'find-a-number-in-a-sorted-list'],
}
