const MOST = 1000000000
const NOTES = 'abcdefg'
const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`

// The tree of the last approach, for its drawings. A leaf is a piece of the first song, no node ever changes.
const leaf = (start, size) => ({ size, height: 0, start, left: null, right: null })
const make = (left, right) => ({ size: left.size + right.size, height: 1 + Math.max(left.height, right.height), left, right })
function balance(a, b) {
  if (a.height > b.height + 1) return a.left.height >= a.right.height ? make(a.left, make(a.right, b)) : make(make(a.left, a.right.left), make(a.right.right, b))
  if (b.height > a.height + 1) return b.right.height >= b.left.height ? make(make(a, b.left), b.right) : make(make(a, b.left.left), make(b.left.right, b.right))
  return make(a, b)
}
function join(a, b) {
  if (!a || !b) return a || b
  if (a.height > b.height + 1) return balance(a.left, join(a.right, b))
  if (b.height > a.height + 1) return balance(join(a, b.left), b.right)
  return make(a, b)
}
function split(tree, k) {
  if (!tree || k === 0) return [null, tree]
  if (k === tree.size) return [tree, null]
  if (!tree.left) return [leaf(tree.start, k), leaf(tree.start + k, tree.size - k)]
  if (k <= tree.left.size) { const [a, b] = split(tree.left, k); return [a, join(b, tree.right)] }
  const [a, b] = split(tree.right, k - tree.left.size)
  return [join(tree.left, a), b]
}
/** The notes of a tree, at most `most` of them. */
const notesOf = (tree, notes, most = 14) => {
  let out = ''
  const walk = (t) => { if (!t || out.length > most) return; if (!t.left) out += notes.slice(t.start, t.start + Math.min(t.size, most + 1)); else { walk(t.left); walk(t.right) } }
  walk(tree)
  return out
}
const everyNode = (tree, all = new Set()) => { if (tree && !all.has(tree)) { all.add(tree); everyNode(tree.left, all); everyNode(tree.right, all) } return all }
/** A row with the song. A long one ends with three points. */
const songRow = (song, size, tone = {}) => {
  const cells = size > 13 ? [...song.slice(0, 12), '…'] : [...song]
  return { cells, tone: Object.fromEntries(Object.entries(tone).map(([t, [a, b]]) => [t, range(a, Math.min(b, cells.length))])) }
}
/** The tree as the drawing takes it, four levels at most. Nodes that an older version has too are `kept`, the others `now`. */
const treeOf = (tree, notes, old) => {
  if (!tree) return { cells: ['–'], kids: [[]], root: 0, tone: {} }
  const nodes = [[tree, 0]], kids = []
  for (let i = 0; i < nodes.length; i++) {
    const [t, depth] = nodes[i]
    kids.push(t.left && depth < 3 ? [nodes.push([t.left, depth + 1]) - 1, nodes.push([t.right, depth + 1]) - 1] : [])
  }
  const text = (t) => (t.left ? t.size : t.size > 4 ? `${notes.slice(t.start, t.start + 2)}…` : notes.slice(t.start, t.start + t.size))
  const of = (yes) => nodes.flatMap(([t], i) => (yes === old.has(t) ? [i] : []))
  return { cells: nodes.map(([t]) => text(t)), kids, root: 0, tone: { kept: of(true), now: of(false) } }
}

export default {
  rank: 31016,
  title: 'Cut, copy and paste with every version',
  known: ['Rope', 'Persistent tree'],
  also: ['persistent rope', 'persistent implicit treap', 'text editor with version history'],
  level: 'very hard',
  sections: ['search-trees', 'linked-lists'],
  parts: { design: 'undo-and-versions', 'search-trees': 'trees-that-split-and-join', 'linked-lists': 'lists-inside-structures' },
  tags: ['design', 'tree', 'recursion', 'divide and conquer'],
  topics: ['trees', 'balanced-trees'],
  about: 'A band cuts and copies pieces of a song until it has a billion notes, and wants to go back to any version and hear it.',

  task: [
    'A band makes songs by cutting and copying. A song is a row of notes, the letters `a` to `g`, and places are counted from 0. Build the class `Song(notes)`. The notes at the beginning are version 0.',
    '`cut(start, count)` takes out `count` notes, beginning at place `start`. `copy(start, count, to)` puts a copy of these notes in between, so that the copy begins at place `to`. The old notes stay. Both make a new version with the next free number 1, 2, 3 and so on, and return how many notes it has.',
    '`back(version)` makes an earlier version the present one. It makes no new version, and none is ever lost: the next change goes on from there. `play(start, count)` returns up to `count` notes of the present version from place `start` on, fewer if the song ends before.',
  ],
  call: {
    kind: 'class',
    name: 'Song',
    takes: {
      notes: { type: 'string', label: 'Notes of version 0', letters: 'a-g', lettersSay: 'only the notes a to g', least: 1, upTo: 100000, most: 7 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: MOST, least: 1, upTo: 10000, most: 10 },
    },
    does: {
      cut: { takes: { start: 'int', count: 'int' }, gives: 'int' },
      copy: { takes: { start: 'int', count: 'int', to: 'int' }, gives: 'int' },
      back: { takes: { version: 'int' } },
      play: { takes: { start: 'int', count: 'int' }, gives: 'string' },
    },
    valid({ notes, calls }) {
      const sizes = [notes.length]
      let now = notes.length
      for (const [verb, start, count, to] of calls) {
        if (verb === 'back') { if (start >= sizes.length) return `There is no version ${start} yet.`; now = sizes[start]; continue }
        if (count < 1) return 'A piece has at least one note.'
        if (verb === 'play') { if (start > now || count > 20) return '`play` begins inside the song and takes up to 20 notes.'; continue }
        if (start + count > now || to > now) return 'A piece has to lie inside the present version, and so does the place where it goes.'
        now += verb === 'cut' ? -count : count
        if (now > MOST) return 'No version has more than 1,000,000,000 notes.'
        sizes.push(now)
      }
    },
  },
  examples: [
    { in: { notes: 'cage', calls: [['cut', 1, 2], ['copy', 0, 2, 1], ['play', 0, 9], ['back', 0], ['copy', 1, 3, 0], ['play', 0, 9], ['back', 2], ['play', 1, 3]] }, out: [2, 4, 'ccee', null, 7, 'agecage', null, 'cee'], why: 'Without `ag` the song is `ce`, version 1. Copying `ce` between its two notes gives `ccee`, version 2. Back at version 0, a copy of `age` goes to the front: version 3. Version 2 is still there afterwards.' },
    { in: { notes: 'fa', calls: [['copy', 0, 2, 2], ['copy', 0, 4, 4], ['back', 1], ['cut', 0, 3], ['back', 2], ['play', 6, 5], ['back', 3], ['play', 0, 4]] }, out: [4, 8, null, 1, null, 'fa', null, 'a'], why: 'Version 1 is `fafa` and version 2 is `fafafafa`. The cut begins at version 1 and makes version 3, which is `a`. From place 6 of version 2 only two notes are left.' },
  ],
  limits: [
    { is: 'Up to 10,000 calls', so: 'If each new version of 100,000 notes is written out, that is a billion notes to keep.' },
    { is: '1 to 100,000 notes at the beginning', so: 'These are the only notes there will ever be. All others are copies of them.' },
    { is: 'Up to 1,000,000,000 notes in a version', so: 'Fourteen copies are enough to get there. No list can hold such a song here, and even less so all its versions.' },
    { is: '`play` asks for 1 to 20 notes', so: 'So answers are short, but you have to find place 900,000,000 quickly.', met: ({ calls }) => calls.some(([verb, , count]) => verb === 'play' && count === 20) },
  ],
  hints: [
    'After many changes the song still holds nothing but notes of the first version. So write a version down as a row of pieces: “from place 3 on, 5 notes”. What does a copy cost then?',
    'The rows of pieces get long as well. Hang them into a tree in which each node knows how many notes are below it. How do you cut such a tree at a place, and how do you join two of them?',
    'What if no node is ever changed, and only new ones are made where the tree was cut? Then an old version, a new one and a pasted piece can share whole branches.',
  ],
  asks: {
    views: { song: { type: 'row', label: 'present version' }, versions: { type: 'map', label: 'all versions' } },
    *steps() {
      const all = ['cage', 'ce', 'ccee', 'agecage']
      const draw = (say, v, made, tone = {}) => ({ say, song: { cells: all[v], tone }, versions: { pairs: all.slice(0, made).map((s, i) => [i, s]), tone: { now: [v] } } })
      yield draw('The song begins as cage. That is version 0.', 0, 1)
      yield draw('Two notes are cut out from place 1 on, counted from 0: a and g.', 0, 1, { bad: [1, 2] })
      yield draw('What is left is version 1. Version 0 stays as it was.', 1, 2)
      yield draw('Both notes of ce are copied to place 1, that is between the two. The copy is marked.', 2, 3, { good: [1, 2] })
      yield draw('Back at version 0: age is copied to place 0. This is version 3, because 1 and 2 are not lost.', 3, 4, { good: [0, 1, 2] })
      yield draw('Back at version 2, three notes from place 1 on are played: cee.', 2, 4, { good: [1, 2, 3] })
    },
  },
  hidden: [
    { name: 'A song with one note', in: { notes: 'd', calls: [['play', 0, 1]] }, breaks: 'Code that expects at least one change. The only version is the first one.' },
    { name: 'Nothing is left', in: { notes: 'deb', calls: [['cut', 0, 3], ['play', 0, 5], ['back', 0], ['copy', 2, 1, 3], ['play', 0, 9]] }, breaks: 'Reading a tree without any node. After the cut the song is empty, and that is a version like all others.' },
    { name: 'Copied in front of itself', in: { notes: 'abcdef', calls: [['copy', 3, 3, 0], ['play', 0, 12]] }, breaks: 'Copying note by note out of the song that is changing. Each note put in front pushes the piece one place further.', catches: ['Copies note by note while the song changes'] },
    { name: 'Copied into its own middle', in: { notes: 'bacde', calls: [['copy', 0, 5, 2], ['play', 0, 12]] }, breaks: 'The same mistake inside the piece. From the third note on, the notes that were just put in are copied once more.', catches: ['Copies note by note while the song changes'] },
    { name: 'The old version is still whole', in: { notes: 'gfed', calls: [['cut', 0, 2], ['back', 0], ['play', 0, 6], ['back', 1], ['play', 0, 6]] }, breaks: 'Changing the song itself. Version 0 has to be gfed after the cut as well.', catches: ['Keeps the same list for all versions'] },
    { name: 'To a version made before going back', in: { notes: 'abc', calls: [['cut', 0, 1], ['back', 0], ['cut', 2, 1], ['back', 1], ['play', 0, 3], ['back', 2], ['play', 0, 3]] }, breaks: 'Throwing away what came after the version one goes back to. Version 1 is still bc, and the second cut is version 2.', catches: ['Forgets later versions when going back'] },
    { name: 'Going back is no version', in: { notes: 'face', calls: [['copy', 0, 1, 0], ['back', 0], ['back', 1], ['cut', 0, 2], ['back', 2], ['play', 0, 9]] }, breaks: 'Giving a number to each step back. Only the copy and the cut made versions, so the cut is version 2.', catches: ['Counts going back as a version'] },
    { name: 'The piece stays where it was', in: { notes: 'bad', calls: [['copy', 0, 2, 3], ['play', 0, 9], ['copy', 1, 2, 0], ['play', 0, 9]] }, breaks: 'Moving the piece. A copy makes the song longer: 5 notes and then 7.', catches: ['Moves the piece and does not copy it'] },
    { name: 'A cut across a pasted piece', in: { notes: 'abcdefg', calls: [['copy', 1, 3, 5], ['cut', 4, 3], ['play', 0, 9], ['copy', 2, 5, 4], ['cut', 1, 9], ['play', 0, 9]] }, breaks: 'Losing notes where pieces meet. Both cuts begin in one piece and end in another.', catches: ['Moves the piece and does not copy it'] },
    { name: 'Played over the end', in: { notes: 'cdefab', calls: [['cut', 3, 3], ['play', 1, 9], ['copy', 0, 2, 3], ['play', 2, 20], ['play', 5, 1]] }, breaks: 'Reading on in the first song. Behind the last note of version 1 comes nothing, although version 0 goes on there.' },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip in a long life of a song: hundreds of versions, and each step back goes to some other one.', catches: ['Forgets later versions when going back', 'Counts going back as a version', 'Keeps the same list for all versions'] },
    { name: 'Largest size, cut and copied in turn', size: 10000, make: 'worst', breaks: 'Writing out each version. 7,500 versions with about 1,600,000 notes do not fit into the memory.', catches: ['whole-songs'] },
    { name: 'Largest size, a billion notes', size: 10000, make(r, n) {
      const calls = [], sizes = [10 * n]
      let size = 10 * n
      while (calls.length < n >> 1 && size < MOST) { const count = Math.min(size, MOST - size); calls.push(['copy', 0, count, size]); sizes.push(size += count) }
      calls.push(['play', size, 20])
      while (calls.length < n) { if (calls.length % 2) { const v = r.int(0, sizes.length - 1); size = sizes[v]; calls.push(['back', v]) } else calls.push(['play', r.int(0, size), r.int(1, 20)]) }
      return { notes: r.word(10 * n, NOTES), calls }
    }, want({ notes, calls }) {
      const sizes = [notes.length]
      let now = notes.length
      return calls.map(([verb, a, b]) => { if (verb === 'copy') { sizes.push(now += b); return now } if (verb === 'back') { now = sizes[a]; return null } return range(a, Math.min(now, a + b)).map((i) => notes[i % notes.length]).join('') })
    }, breaks: 'Keeping the song as a text. The whole song is copied behind itself 14 times, and then it has a billion notes.', catches: ['whole-songs'] },
    { name: 'Largest size, one note after the other', size: 10000, make(r, n) {
      const size = 10 * n, twice = Math.min(4, n >> 2), full = (size << twice) - twice
      return { notes: r.word(size, NOTES), calls: range(0, n).map((i) => (i === n - 1 ? ['play', full + twice - 5, 20] : i < twice ? ['copy', 0, size << i, size << i] : ['copy', r.int(0, full + i - 1), 1, full + i])) }
    }, breaks: 'A tree that is not kept low. Each call hangs one more note on the right, and without turning nodes round that is a branch of almost 10,000 nodes.', catches: ['whole-songs'] },
    { name: 'Largest size, by chance', size: 10000, make: 'random', breaks: 'Writing out each version, or sharing one list between them. Cuts and copies of all lengths, and steps back to one of the last 50 versions.', catches: ['whole-songs'] },
  ],
  random(r, n = r.int(4, 10)) {
    const small = n <= 10, most = small ? 14 : n <= 1000 ? 4000 : MOST, notes = r.word(small ? r.int(1, 5) : Math.min(100000, 2 * n), NOTES), sizes = [notes.length], calls = []
    let now = notes.length
    while (calls.length < n) {
      const verb = calls.length === n - 1 ? 'play' : r.pick(small ? ['cut', 'copy', 'copy', 'back', 'play'] : ['cut', 'copy', 'copy', 'back', 'play', 'play'])
      if (verb === 'back') { const v = r.int(small ? 0 : Math.max(0, sizes.length - 50), sizes.length - 1); now = sizes[v]; calls.push([verb, v]); continue }
      if (verb === 'play') { calls.push([verb, r.int(0, now), r.int(1, small ? 6 : 20)]); continue }
      if (!now) { now = sizes[0]; calls.push(['back', 0]); continue }
      const start = r.int(0, now - 1), count = r.int(1, verb === 'cut' ? Math.max(1, (now - start) >> (small ? 0 : 2)) : now - start)
      if (verb === 'copy' && now + count > most) continue
      calls.push(verb === 'cut' ? [verb, start, count] : [verb, start, count, r.int(0, now)])
      sizes.push(now += verb === 'cut' ? -count : count)
    }
    return { notes, calls }
  },
  worst(n) {
    const size = Math.max(4, 10 * n), twice = Math.min(4, n >> 2), full = size << twice, piece = Math.max(1, full >> 3)
    return { notes: range(0, size).map((i) => NOTES[(i * i) % 7]).join(''), calls: range(0, n).map((i) => (i < twice ? ['copy', 0, size << i, size << i] : i % 4 === 3 ? ['play', (i * 977) % (full >> 1), 20] : i % 4 === 1 ? ['cut', (i * 7919) % (full >> 1), piece] : ['copy', ...(i % 4 ? [(i * 104729) % (full >> 1), 1, 0] : [(i * 31) % (full >> 1), piece, (i * 613) % (full >> 1)])])) }
  },

  approaches: [
    {
      id: 'whole-songs',
      name: 'Write out every version',
      time: 'O(n · m)', space: 'O(n · m)',
      growth: false,
      cost: 'For n calls and songs of m notes. Each change writes the whole song anew, and all versions are kept. 10,000 versions of 100,000 notes are a billion letters, and a single song can be just as long.',
      idea: [
        'Keep a list of all versions, each one as a complete text. Version 7 stands at place 7 of the list.',
        'A cut puts together what stands before the piece and what stands behind it. A copy puts together the part before `to`, the piece, and the rest. The result goes to the end of the list.',
        'To go back, take the old text from the list again. Nothing was changed in it, because every change made a new text.',
      ],
      right: 'Each version is a text of its own that nobody touches after it was written. So going back gives just what was there. And because the piece is read from the old text before the new one is put together, a copy may even go into the middle of its own piece.',
      use: 'For short texts with few versions. Many programs do just that, because it is hard to get wrong.',
      views: { song: { type: 'row', label: 'present version' }, versions: { type: 'map', label: 'all versions, written out' } },
      *steps({ notes, calls }) {
        const all = [notes], out = [], brief = (s) => (s.length > 9 ? `${s.slice(0, 7)}…` : s || '–')
        let now = 0
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, song: songRow(all[now], all[now].length, tone), versions: { pairs: all.map((s, i) => [i, brief(s)]), tone: { now: [now] } } })
        yield draw('begin', `Version 0 is the first song with ${some(notes.length, 'note')}.`)
        for (const [verb, start, count, to] of calls) {
          const song = all[now]
          if (verb === 'back') { now = start; out.push(null); yield draw('back', `Back to version ${start}. It is still there as it was written.`); continue }
          if (verb === 'play') { out.push(song.slice(start, start + count)); yield draw('play', `\`play(${start}, ${count})\`: ${out.at(-1) ? `read ${some(out.at(-1).length, 'note')} from place ${start} on.` : 'the song has no more notes there.'}`, { good: [start, start + count] }); continue }
          const piece = song.slice(start, start + count)
          yield draw([], verb === 'cut' ? `\`cut(${start}, ${count})\`: these notes have to go.` : `\`copy(${start}, ${count}, ${to})\`: this piece will stand once more, at place ${to}.`, { [verb === 'cut' ? 'bad' : 'pair']: [start, start + count] })
          all.push(verb === 'cut' ? song.slice(0, start) + song.slice(start + count) : song.slice(0, to) + piece + song.slice(to))
          now = all.length - 1
          out.push(all[now].length)
          yield draw([verb, 'save'], `Write all ${some(all[now].length, 'note')} into a new text. It is version ${now}.`, verb === 'cut' ? {} : { good: [to, to + count] })
        }
        yield draw([], `All calls are answered. In all ${all.reduce((s, v) => s + v.length, 0)} notes were written for ${some(all.length, 'version')}.`)
        return out
      },
      code: {
        python: `
class Song:
    def __init__(self, notes):
        self.versions = [notes]                  #@ begin
        self.now = notes                         #@ begin

    def save(self, notes):
        self.versions.append(notes)              #@ save
        self.now = notes                         #@ save
        return len(notes)                        #@ save

    def cut(self, start, count):
        return self.save(self.now[:start] + self.now[start + count:])   #@ cut

    def copy(self, start, count, to):
        piece = self.now[start:start + count]    #@ copy
        return self.save(self.now[:to] + piece + self.now[to:])   #@ copy

    def back(self, version):
        self.now = self.versions[version]        #@ back

    def play(self, start, count):
        return self.now[start:start + count]     #@ play
`,
        js: `
class Song {
  constructor(notes) {
    this.versions = [notes];                     //@ begin
    this.now = notes;                            //@ begin
  }
  save(notes) {
    this.versions.push(notes);                   //@ save
    this.now = notes;                            //@ save
    return notes.length;                         //@ save
  }
  cut(start, count) {
    return this.save(this.now.slice(0, start) + this.now.slice(start + count));   //@ cut
  }
  copy(start, count, to) {
    const piece = this.now.slice(start, start + count);   //@ copy
    return this.save(this.now.slice(0, to) + piece + this.now.slice(to));   //@ copy
  }
  back(version) {
    this.now = this.versions[version];           //@ back
  }
  play(start, count) {
    return this.now.slice(start, start + count);   //@ play
  }
}
`,
        java: `
import java.util.*;

class Song {
  private final List<String> versions = new ArrayList<>();
  private String now;

  Song(String notes) {
    versions.add(notes);                         //@ begin
    now = notes;                                 //@ begin
  }

  private int save(String notes) {
    versions.add(notes);                         //@ save
    now = notes;                                 //@ save
    return notes.length();                       //@ save
  }

  int cut(int start, int count) {
    return save(now.substring(0, start) + now.substring(start + count));   //@ cut
  }

  int copy(int start, int count, int to) {
    String piece = now.substring(start, start + count);   //@ copy
    return save(now.substring(0, to) + piece + now.substring(to));   //@ copy
  }

  void back(int version) {
    now = versions.get(version);                 //@ back
  }

  String play(int start, int count) {
    return now.substring(start, Math.min(now.length(), start + count));   //@ play
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

class Song {
  vector<string> versions;
  string now;

  int save(const string& notes) {
    versions.push_back(notes);                   //@ save
    now = notes;                                 //@ save
    return notes.size();                         //@ save
  }

 public:
  Song(const string& notes) : versions{notes}, now(notes) {}   //@ begin

  int cut(int start, int count) {
    return save(now.substr(0, start) + now.substr(start + count));   //@ cut
  }

  int copy(int start, int count, int to) {
    string piece = now.substr(start, count);     //@ copy
    return save(now.substr(0, to) + piece + now.substr(to));   //@ copy
  }

  void back(int version) {
    now = versions[version];                     //@ back
  }

  string play(int start, int count) {
    return now.substr(start, count);             //@ play
  }
};
`,
      },
    },
    {
      id: 'shared-branches',
      name: 'Trees of pieces that share their branches',
      time: 'O(n log m)', space: 'O(n log m)',
      growth: false,
      cost: 'For n calls and songs of m notes. Cutting and joining walk down one branch and make a few new nodes for each level. Even for a billion notes the tree stays below 45 levels, mostly far below.',
      idea: [
        'No new note is ever played, all are copies from version 0. So a piece of any length is two numbers: where it begins in version 0, and how long it is.',
        'A version is a tree with pieces as leaves, and each node knows how many notes lie below it. To **split** it at a place, walk down to this place, split the one piece there, and join what hangs on both sides on the way back.',
        'To **join** two trees, go down the edge of the higher one until the heights fit, and turn nodes on the way back where one side got too high. The tree stays low.',
        'The point is: none of this changes a node. New nodes are made, and they point at old branches. So every old version stays whole, and a pasted piece is only one more arrow to a branch that exists already.',
      ],
      right: 'A node never changes after it was made, and so neither does the song that is read below it. Hence old versions stay right for ever, and it does no harm when a branch hangs in several trees, or twice in the same one. Joining keeps the heights of both sides of every node within 1 of each other. Such a tree with h levels has at least as many leaves as the h-th Fibonacci number, so the height grows with the logarithm only.',
      use: 'For editors with a full history, for long texts that are put together from parts, and wherever old states have to stay and new ones differ only a little.',
      views: { song: { type: 'row', label: 'present version' }, tree: { type: 'tree', label: 'its tree: lengths, and pieces of version 0' } },
      *steps({ notes, calls }) {
        const versions = [leaf(0, notes.length)], out = [], known = everyNode(versions[0])
        let now = versions[0], number = 0, shared = false
        const size = () => now?.size ?? 0
        const draw = (at, say, tone = {}, old = known) => ({ at, say, vars: {}, song: songRow(notesOf(now, notes), size(), tone), tree: treeOf(now, notes, old) })
        yield draw('begin', `Version 0 is a single leaf: from place 0 on, ${some(notes.length, 'note')}.`, {}, new Set())
        for (const [verb, start, count, to] of calls) {
          if (verb === 'back') { now = versions[start]; number = start; out.push(null); yield draw('back', `Back to version ${start}: take its root again. Nobody has changed anything below it.`); continue }
          if (verb === 'play') {
            const text = range(start, Math.min(size(), start + count)).length ? notesOf(split(split(now, Math.min(size(), start + count))[0], start)[1], notes, 20) : ''
            out.push(text)
            yield draw('play', `\`play(${start}, ${count})\`: ${text ? `cut this stretch out in thought and read its pieces: ${text.length > 12 ? `${text.slice(0, 11)}…` : text}.` : 'there is nothing behind this place.'}`, { good: [start, start + count] })
            continue
          }
          const before = new Set(known), from = number
          yield draw('apart', verb === 'cut' ? `\`cut(${start}, ${count})\`: split at ${start} and at ${start + count}. The middle falls out.` : `\`copy(${start}, ${count}, ${to})\`: split the piece out, and split the song at place ${to}.`, { [verb === 'cut' ? 'bad' : 'pair']: [start, start + count] })
          if (verb === 'cut') now = join(split(now, start)[0], split(now, start + count)[1])
          else { const piece = split(split(now, start + count)[0], start)[1], [a, b] = split(now, to); now = join(join(a, piece), b) }
          versions.push(now)
          number = versions.length - 1
          everyNode(now, known)
          out.push(size())
          const fresh = known.size - before.size, held = [...everyNode(now)].filter((t) => before.has(t)).length
          yield draw(['join', 'save'], `Version ${number} has ${some(size(), 'note')} and needs ${some(fresh, 'new node')}.${held ? ` ${held === 1 ? 'One node is' : `${held} nodes are`} shared with older versions.` : ''}${shared ? '' : ` The tree of version ${from} is still there, unchanged.`}`, verb === 'cut' ? {} : { good: [to, to + count] }, before)
          shared = true
        }
        yield draw([], `All calls are answered. ${some(known.size, 'node')} hold all ${some(versions.length, 'version')}, and no note was ever written again.`)
        return out
      },
      code: {
        python: `
class Node:
    __slots__ = ("size", "height", "start", "left", "right")

    def __init__(self, size, height, start, left=None, right=None):
        self.size, self.height, self.start = size, height, start
        self.left, self.right = left, right

def make(a, b):
    return Node(a.size + b.size, 1 + max(a.height, b.height), 0, a, b)

def balance(a, b):
    if a.height > b.height + 1:
        x, y = a.left, a.right
        if x.height >= y.height:
            return make(x, make(y, b))
        return make(make(x, y.left), make(y.right, b))
    if b.height > a.height + 1:
        x, y = b.left, b.right
        if y.height >= x.height:
            return make(make(a, x), y)
        return make(make(a, x.left), make(x.right, y))
    return make(a, b)

def join(a, b):
    if not a or not b:
        return a or b
    if a.height > b.height + 1:
        return balance(a.left, join(a.right, b))
    if b.height > a.height + 1:
        return balance(join(a, b.left), b.right)
    return make(a, b)

def split(tree, k):
    if not tree or k <= 0:
        return None, tree
    if k >= tree.size:
        return tree, None
    if not tree.left:
        return Node(k, 0, tree.start), Node(tree.size - k, 0, tree.start + k)
    if k <= tree.left.size:
        a, b = split(tree.left, k)
        return a, join(b, tree.right)
    a, b = split(tree.right, k - tree.left.size)
    return join(tree.left, a), b

class Song:
    def __init__(self, notes):
        self.notes = notes
        self.now = Node(len(notes), 0, 0)        #@ begin
        self.versions = [self.now]               #@ begin

    def save(self, tree):
        self.versions.append(tree)               #@ save
        self.now = tree                          #@ save
        return tree.size if tree else 0          #@ save

    def piece(self, start, count):
        return split(split(self.now, start + count)[0], start)[1]

    def cut(self, start, count):
        a = split(self.now, start)[0]            #@ apart
        b = split(self.now, start + count)[1]    #@ apart
        return self.save(join(a, b))             #@ join

    def copy(self, start, count, to):
        piece = self.piece(start, count)         #@ apart
        a, b = split(self.now, to)               #@ apart
        return self.save(join(join(a, piece), b))   #@ join

    def back(self, version):
        self.now = self.versions[version]        #@ back

    def play(self, start, count):
        out, todo = [], [self.piece(start, count)]   #@ play
        while todo:
            node = todo.pop()
            if node and node.left:
                todo += [node.right, node.left]
            elif node:
                out.append(self.notes[node.start:node.start + node.size])
        return "".join(out)                      #@ play
`,
        js: `
const leaf = (start, size) => ({ size, height: 0, start, left: null, right: null });
const make = (left, right) => {
  const height = 1 + Math.max(left.height, right.height);
  return { size: left.size + right.size, height, start: 0, left, right };
};
function balance(a, b) {
  if (a.height > b.height + 1) {
    const { left: x, right: y } = a;
    if (x.height >= y.height) return make(x, make(y, b));
    return make(make(x, y.left), make(y.right, b));
  }
  if (b.height > a.height + 1) {
    const { left: x, right: y } = b;
    if (y.height >= x.height) return make(make(a, x), y);
    return make(make(a, x.left), make(x.right, y));
  }
  return make(a, b);
}
function join(a, b) {
  if (!a || !b) return a || b;
  if (a.height > b.height + 1) return balance(a.left, join(a.right, b));
  if (b.height > a.height + 1) return balance(join(a, b.left), b.right);
  return make(a, b);
}
function split(tree, k) {
  if (!tree || k <= 0) return [null, tree];
  if (k >= tree.size) return [tree, null];
  if (!tree.left) return [leaf(tree.start, k), leaf(tree.start + k, tree.size - k)];
  if (k <= tree.left.size) {
    const [a, b] = split(tree.left, k);
    return [a, join(b, tree.right)];
  }
  const [a, b] = split(tree.right, k - tree.left.size);
  return [join(tree.left, a), b];
}

class Song {
  constructor(notes) {
    this.notes = notes;
    this.now = leaf(0, notes.length);            //@ begin
    this.versions = [this.now];                  //@ begin
  }
  save(tree) {
    this.versions.push(tree);                    //@ save
    this.now = tree;                             //@ save
    return tree ? tree.size : 0;                 //@ save
  }
  piece(start, count) {
    return split(split(this.now, start + count)[0], start)[1];
  }
  cut(start, count) {
    const a = split(this.now, start)[0];         //@ apart
    const b = split(this.now, start + count)[1];   //@ apart
    return this.save(join(a, b));                //@ join
  }
  copy(start, count, to) {
    const piece = this.piece(start, count);      //@ apart
    const [a, b] = split(this.now, to);          //@ apart
    return this.save(join(join(a, piece), b));   //@ join
  }
  back(version) {
    this.now = this.versions[version];           //@ back
  }
  play(start, count) {
    const out = [], todo = [this.piece(start, count)];   //@ play
    while (todo.length) {
      const node = todo.pop();
      if (node && node.left) todo.push(node.right, node.left);
      else if (node) out.push(this.notes.substring(node.start, node.start + node.size));
    }
    return out.join('');                         //@ play
  }
}
`,
        java: `
import java.util.*;

class Song {
  private static class Node {
    int size, height, start;
    Node left, right;

    Node(int start, int size) { this.start = start; this.size = size; }

    Node(Node a, Node b) {
      left = a; right = b;
      size = a.size + b.size;
      height = 1 + Math.max(a.height, b.height);
    }
  }

  private final List<Node> versions = new ArrayList<>();
  private final String notes;
  private Node now;

  Song(String notes) {
    this.notes = notes;
    now = new Node(0, notes.length());           //@ begin
    versions.add(now);                           //@ begin
  }

  private static Node balance(Node a, Node b) {
    if (a.height > b.height + 1) {
      Node x = a.left, y = a.right;
      if (x.height >= y.height) return new Node(x, new Node(y, b));
      return new Node(new Node(x, y.left), new Node(y.right, b));
    }
    if (b.height > a.height + 1) {
      Node x = b.left, y = b.right;
      if (y.height >= x.height) return new Node(new Node(a, x), y);
      return new Node(new Node(a, x.left), new Node(x.right, y));
    }
    return new Node(a, b);
  }

  private static Node join(Node a, Node b) {
    if (a == null || b == null) return a == null ? b : a;
    if (a.height > b.height + 1) return balance(a.left, join(a.right, b));
    if (b.height > a.height + 1) return balance(join(a, b.left), b.right);
    return new Node(a, b);
  }

  private static Node[] split(Node t, int k) {
    if (t == null || k <= 0) return new Node[]{null, t};
    if (k >= t.size) return new Node[]{t, null};
    if (t.left == null)
      return new Node[]{new Node(t.start, k), new Node(t.start + k, t.size - k)};
    boolean low = k <= t.left.size;
    Node[] p = low ? split(t.left, k) : split(t.right, k - t.left.size);
    if (low) p[1] = join(p[1], t.right);
    else p[0] = join(t.left, p[0]);
    return p;
  }

  private int save(Node tree) {
    versions.add(tree);                          //@ save
    now = tree;                                  //@ save
    return tree == null ? 0 : tree.size;         //@ save
  }

  int cut(int start, int count) {
    Node a = split(now, start)[0], b = split(now, start + count)[1];   //@ apart
    return save(join(a, b));                     //@ join
  }

  int copy(int start, int count, int to) {
    Node piece = split(split(now, start + count)[0], start)[1];   //@ apart
    Node[] p = split(now, to);                   //@ apart
    return save(join(join(p[0], piece), p[1]));  //@ join
  }

  void back(int version) { now = versions.get(version); }   //@ back

  private void read(Node t, StringBuilder out) {
    if (t == null) return;
    if (t.left == null) out.append(notes, t.start, t.start + t.size);
    else { read(t.left, out); read(t.right, out); }
  }

  String play(int start, int count) {
    StringBuilder out = new StringBuilder();     //@ play
    read(split(split(now, start + count)[0], start)[1], out);   //@ play
    return out.toString();                       //@ play
  }
}
`,
        cpp: `
#include <algorithm>
#include <deque>
#include <string>
#include <utility>
#include <vector>
using namespace std;

class Song {
  struct Node { int size, height, start; const Node *left, *right; };
  typedef const Node* Tree;
  deque<Node> nodes;
  string notes;
  Tree now;
  vector<Tree> versions;

  Tree keep(Node node) { nodes.push_back(node); return &nodes.back(); }
  Tree make(Tree a, Tree b) {
    return keep({a->size + b->size, 1 + max(a->height, b->height), 0, a, b});
  }

  Tree balance(Tree a, Tree b) {
    if (a->height > b->height + 1) {
      Tree x = a->left, y = a->right;
      if (x->height >= y->height) return make(x, make(y, b));
      return make(make(x, y->left), make(y->right, b));
    }
    if (b->height > a->height + 1) {
      Tree x = b->left, y = b->right;
      if (y->height >= x->height) return make(make(a, x), y);
      return make(make(a, x->left), make(x->right, y));
    }
    return make(a, b);
  }

  Tree join(Tree a, Tree b) {
    if (!a || !b) return a ? a : b;
    if (a->height > b->height + 1) return balance(a->left, join(a->right, b));
    if (b->height > a->height + 1) return balance(join(a, b->left), b->right);
    return make(a, b);
  }

  pair<Tree, Tree> split(Tree t, int k) {
    if (!t || k <= 0) return {nullptr, t};
    if (k >= t->size) return {t, nullptr};
    if (!t->left) return {keep({k, 0, t->start, nullptr, nullptr}),
                          keep({t->size - k, 0, t->start + k, nullptr, nullptr})};
    if (k <= t->left->size) {
      auto [a, b] = split(t->left, k);
      return {a, join(b, t->right)};
    }
    auto [a, b] = split(t->right, k - t->left->size);
    return {join(t->left, a), b};
  }

  int save(Tree tree) {
    versions.push_back(tree);                    //@ save
    now = tree;                                  //@ save
    return tree ? tree->size : 0;                //@ save
  }

  Tree piece(int start, int count) {
    return split(split(now, start + count).first, start).second;
  }

  void read(Tree t, string& out) {
    if (t && t->left) { read(t->left, out); read(t->right, out); }
    else if (t) out += notes.substr(t->start, t->size);
  }

 public:
  Song(const string& notes) : notes(notes) {
    now = keep({(int)notes.size(), 0, 0, nullptr, nullptr});   //@ begin
    versions = {now};                            //@ begin
  }
  int cut(int start, int count) {
    Tree a = split(now, start).first, b = split(now, start + count).second;   //@ apart
    return save(join(a, b));                     //@ join
  }
  int copy(int start, int count, int to) {
    Tree middle = piece(start, count);           //@ apart
    auto [a, b] = split(now, to);                //@ apart
    return save(join(join(a, middle), b));       //@ join
  }
  void back(int version) { now = versions[version]; }   //@ back
  string play(int start, int count) {
    string out;                                  //@ play
    read(piece(start, count), out);              //@ play
    return out;                                  //@ play
  }
};
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Forgets later versions when going back',
      js: `
class Song {
  constructor(notes) { this.versions = [notes]; this.letters = 0; }
  save(notes) { if ((this.letters += notes.length) > 2e7) throw new Error('out of memory'); this.versions.push(notes); return notes.length; }
  cut(start, count) { const now = this.versions.at(-1); return this.save(now.slice(0, start) + now.slice(start + count)); }
  copy(start, count, to) { const now = this.versions.at(-1); return this.save(now.slice(0, to) + now.slice(start, start + count) + now.slice(to)); }
  back(version) { this.versions.length = Math.min(this.versions.length, version + 1); }
  play(start, count) { return this.versions.at(-1).slice(start, start + count); }
}
`,
    },
    {
      name: 'Counts going back as a version',
      js: `
class Song {
  constructor(notes) { this.versions = [notes]; this.letters = 0; }
  save(notes) { if ((this.letters += notes.length) > 2e7) throw new Error('out of memory'); this.versions.push(notes); return notes.length; }
  cut(start, count) { const now = this.versions.at(-1); return this.save(now.slice(0, start) + now.slice(start + count)); }
  copy(start, count, to) { const now = this.versions.at(-1); return this.save(now.slice(0, to) + now.slice(start, start + count) + now.slice(to)); }
  back(version) { this.save(this.versions[version]); }
  play(start, count) { return this.versions.at(-1).slice(start, start + count); }
}
`,
    },
    {
      name: 'Keeps the same list for all versions',
      js: `
class Song {
  constructor(notes) { this.now = [...notes]; this.versions = [this.now]; this.letters = 0; }
  save() { if ((this.letters += this.now.length) > 2e7) throw new Error('out of memory'); this.versions.push(this.now); return this.now.length; }
  cut(start, count) { this.now.splice(start, count); return this.save(); }
  copy(start, count, to) { this.now.splice(to, 0, ...this.now.slice(start, start + count)); return this.save(); }
  back(version) { this.now = this.versions[version]; }
  play(start, count) { return this.now.slice(start, start + count).join(''); }
}
`,
    },
    {
      name: 'Copies note by note while the song changes',
      js: `
class Song {
  constructor(notes) { this.now = [...notes]; this.versions = [this.now]; this.letters = 0; }
  save(list) { if ((this.letters += list.length) > 2e7) throw new Error('out of memory'); this.now = list; this.versions.push(list); return list.length; }
  cut(start, count) { const list = [...this.now]; list.splice(start, count); return this.save(list); }
  copy(start, count, to) {
    if (this.now.length * count > 1e8) throw new Error('takes too long');
    const list = [...this.now];
    for (let i = 0; i < count; i++) list.splice(to + i, 0, list[start + i]);
    return this.save(list);
  }
  back(version) { this.now = this.versions[version]; }
  play(start, count) { return this.now.slice(start, start + count).join(''); }
}
`,
    },
    {
      name: 'Moves the piece and does not copy it',
      js: `
class Song {
  constructor(notes) { this.now = notes; this.versions = [notes]; this.letters = 0; }
  save(notes) { if ((this.letters += notes.length) > 2e7) throw new Error('out of memory'); this.now = notes; this.versions.push(notes); return notes.length; }
  cut(start, count) { return this.save(this.now.slice(0, start) + this.now.slice(start + count)); }
  copy(start, count, to) {
    const piece = this.now.slice(start, start + count), rest = this.now.slice(0, start) + this.now.slice(start + count);
    const at = to <= start ? to : Math.max(start, to - count);
    return this.save(rest.slice(0, at) + piece + rest.slice(at));
  }
  back(version) { this.now = this.versions[version]; }
  play(start, count) { return this.now.slice(start, start + count); }
}
`,
    },
  ],
  mistakes: [
    { title: 'Throwing away what came later', text: 'In many editors, whoever undoes something and then types loses the way forward. Here every version keeps its number for ever. Going back only changes which one is the present one.', wrong: 'Forgets later versions when going back', shows: { notes: 'dab', calls: [['cut', 0, 2], ['back', 0], ['cut', 1, 1], ['back', 1], ['play', 0, 3]] } },
    { title: 'Changing a node that others use', text: 'If a cut changes the length in a node that is already there, all versions with this node change too. Never write into an old node. Make a new one and let it point at the old branches.', wrong: 'Keeps the same list for all versions', shows: { notes: 'bag', calls: [['cut', 1, 1], ['back', 0], ['play', 0, 3]] } },
    { title: 'Reading the piece while it moves', text: 'Who puts the copy in note by note shifts the notes that are still to be copied. Take the whole piece out first, and put it in afterwards.', wrong: 'Copies note by note while the song changes', shows: { notes: 'gab', calls: [['copy', 1, 2, 0], ['play', 0, 5]] } },
    { title: 'Random weights that are copied as well', text: 'A tree with a random weight in each node, a treap, can be split and joined too. But a pasted piece brings its weights along a second time. After 14 copies of everything thousands of nodes have the same weight, and the tree is no longer low. Then either let the sizes decide by lot at each joining, or join by height as here.' },
  ],
  questions: [
    { q: 'How much memory do a thousand versions need?', a: 'Only what is new in each of them. A change makes a few nodes for each level of the tree, often fewer than a hundred in all. Everything else is an arrow to a branch that an earlier version has already.' },
    { q: 'What if somebody types new notes as well?', a: 'Put the new notes at the end of one long text in which nothing is ever changed, and make a leaf that points there. Cutting and copying stay as they are. Editors that work like this call it a piece table.' },
    { q: 'Why are the letters not stored in the tree?', a: 'They could be, one in each leaf, and everything would work. But then version 0 has 100,000 leaves from the start. With pieces it has one, and the number of leaves grows only where somebody cuts.' },
    { q: 'How can a song with a billion notes fit in?', a: 'Because it is full of repetitions. A copy of the whole song is one new node with the same branch on both sides. Fourteen such nodes, one on top of the other, turn 100,000 notes into more than a billion.' },
    { q: 'Is this the same as going back with undo?', a: 'Undo remembers how to reverse each change, and can only go step by step. Here you jump to any version at once, and you can go on from several old ones side by side. That is how version control for programs works too.' },
  ],
  related: ['text-with-a-cursor', 'search-tree-with-all-its-versions', 'turn-round-any-stretch-many-times', 'undo-and-redo', 'stack-that-remembers-all-its-versions', 'row-with-inserts-at-any-place'],
}
