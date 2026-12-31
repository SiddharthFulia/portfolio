const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const many = (k, one) => (k === 1 ? `1 ${one}` : `${k} ${one}s`)
const sorted = (xs) => [...xs].sort()

const WORDS = ['barn', 'gate', 'shed', 'loft', 'safe', 'well', 'mill']
// A name of four or five letters for each number
const wordOf = (i) => { let t = ''; for (let k = 0; k < 4; k++) { t = 'abcdefghijklmnopqrstuvwxyz'[i % 26] + t; i = Math.floor(i / 26) } return t }

// Notes and keys as the points of one graph: first the notes, then the keys in the order in which they come up
function drawingOf(notes) {
  const keys = [...new Set(notes.flat())], nodes = [...notes.map((_, i) => i + 1), ...keys], at = (key) => notes.length + keys.indexOf(key)
  const first = JSON.stringify(notes) === '[["barn","gate"],["loft","safe"],["cart","shed"],["gate","shed"],["safe","well"]]'
  const pos = first ? [[0.5, 0.55], [0.95, 1.9], [2.5, 0.55], [1.5, 0.55], [2.05, 1.9], [0, 0], [1, 0], [0.4, 1.35], [1.5, 1.35], [3, 0], [2, 0], [2.6, 1.35]] : undefined
  const edges = (upTo) => notes.slice(0, upTo).flatMap((note, i) => note.map((key) => [i, at(key)]))
  return { keys, nodes, at, pos, edges }
}

export default {
  rank: 438,
  title: 'Join groups that share a member',
  known: ['union-find', 'disjoint sets'],
  also: ['merge accounts', 'merge overlapping sets', 'merge lists with common elements'],
  level: 'medium',
  tags: ['union-find', 'hash map', 'graph', 'breadth-first search'],
  topics: ['dsu', 'hash-tables', 'graph-traversal'],
  about: 'Old notes tell which keys hang on one ring. Notes that share a key mean the same ring. Which rings are there, and what is on them?',

  task: [
    'A caretaker finds old notes. Each note names some keys that hang on the same ring, but hardly ever all of them. Every key hangs on exactly one ring.',
    'So two notes that name the same key are about the same ring. This also goes through a third note: if one note shares a key with the second, and the second shares another one with the third, all three describe one ring.',
    'Return the rings, each with all keys known to hang on it, in alphabetical order and without doubles. Order the rings by their first key.',
  ],
  call: {
    name: 'ringsFromNotes',
    takes: { notes: { type: 'string[][]', label: 'Notes (keys on one ring)', least: 1, upTo: 10000, most: 5 } },
    gives: 'string[][]',
    valid({ notes }) {
      if (notes.some((note) => !note.length || note.length > 4)) return 'Each note names 1 to 4 keys.'
      if (notes.flat().some((key) => !/^[a-z]{2,5}$/.test(key))) return 'A key has a name of 2 to 5 small letters, such as barn.'
      if (notes.some((note) => new Set(note).size < note.length)) return 'A note names each key only once.'
      if (notes.length < 6 && new Set(notes.flat()).size > 8) return 'The diagram shows up to 8 different keys.'
    },
  },
  examples: [
    { in: { notes: [['barn', 'gate'], ['loft', 'safe'], ['cart', 'shed'], ['gate', 'shed'], ['safe', 'well']] }, out: [['barn', 'cart', 'gate', 'shed'], ['loft', 'safe', 'well']], why: 'Note 4 shares gate with note 1 and shed with note 3, so these three describe one ring. Notes 2 and 5 share safe.' },
    { in: { notes: [['hen', 'coop'], ['mill'], ['coop', 'yard', 'hen']] }, out: [['coop', 'hen', 'yard'], ['mill']], why: 'Two shared keys are no more than one: the first and the last note mean the same ring. The mill key is alone on its ring.' },
    { in: { notes: [['pond', 'oak'], ['ford', 'dam'], ['dam', 'pond']] }, out: [['dam', 'ford', 'oak', 'pond']], why: 'The first two notes have no key in common. Only the third one shows that they belong together.' },
  ],
  limits: [
    { is: '1 to 10,000 notes', so: 'Holding each note against each other one would be 50 million comparisons of whole notes.' },
    { is: '1 to 4 keys on a note', met: ({ notes }) => notes.some((x) => x.length === 1) && notes.some((x) => x.length === 4) },
    { is: 'All notes can be about a single ring', met: ({ notes }) => notes.length > 100 && notes.every((x) => x.length === 2) && new Set(notes.flat()).size === notes.length + 1 },
  ],
  hints: [
    'Read the notes one after the other and keep the rings you know so far. What can a new note do to them? Try the last sample.',
    'Draw a point for each note and a point for each key, and a line where a note names a key. What is a ring in this picture?',
    'You need not compare notes with each other at all. It is enough to remember for each key which note has named it before.',
  ],
  asks: {
    views: { graph: { type: 'graph', label: 'numbers are notes, words are keys they name' }, rings: { type: 'map', label: 'the rings' } },
    *steps({ notes }) {
      const { nodes, at, pos, edges } = drawingOf(notes), all = edges(notes.length)
      const draw = (say, upTo, tone = {}, now = [], pairs = []) => ({ say, graph: { nodes, edges: all.slice(0, upTo), pos, tone, paths: { now } }, rings: { pairs, tone: { good: pairs.map(([k]) => k) } } })
      const [a, b] = [[0, 2, 3, at('barn'), at('gate'), at('cart'), at('shed')], [1, 4, at('loft'), at('safe'), at('well')]]
      yield draw('Five notes, 1 to 5, and seven keys. Note 1 names barn and gate, so these two hang on one ring.', 2, { now: [0], pair: [at('barn'), at('gate')] }, all.slice(0, 2))
      yield draw('Notes 2 and 3 name other keys. So far this looks like three rings.', 6, { now: [1, 2] }, all.slice(2, 6))
      yield draw('Note 4 names gate, as note 1 does. A key hangs on one ring only, so both notes mean the same ring.', 8, { now: [3, 0], pair: [at('gate')] }, [[3, at('gate')], [0, at('gate')]])
      yield draw('It also names shed, as note 3 does. So notes 1, 3 and 4 are about one ring, although 1 and 3 share no key.', 8, { now: [3, 2], pair: [at('shed')] }, [[3, at('shed')], [2, at('shed')]])
      yield draw('How many keys two notes share does not count. One is enough, and none is not yet a proof of two rings.', 10, { bad: [0, 2] })
      yield draw('Two rings are left. Return the keys of each in alphabetical order, first the ring whose first key comes first.', 10, { good: a, pair: b }, [], [['ring 1', 'barn, cart, gate, shed'], ['ring 2', 'loft, safe, well']])
    },
  },
  cases: [
    { name: 'One note with one key', in: { notes: [['door']] } },
    { name: 'No key is named twice', in: { notes: [['tap', 'sink'], ['bell'], ['vat', 'ark']] } },
    { name: 'The same note three times', in: { notes: [['ice', 'box'], ['ice', 'box'], ['box', 'ice']] } },
    { name: 'A note joins three rings at once', in: { notes: [['ant', 'bee'], ['cow', 'dog'], ['elk', 'fox'], ['fox', 'bee', 'dog']] } },
    { name: 'A chain, read from both ends', in: { notes: [['aa', 'bb'], ['ee', 'ff'], ['bb', 'cc'], ['dd', 'ee'], ['cc', 'dd']] } },
    { name: 'Joined, and joined again', in: { notes: [['hut', 'inn'], ['jar', 'keg'], ['inn', 'jar'], ['log', 'mug'], ['keg', 'log']] } },
    { name: 'One key is on all notes', in: { notes: [['sun', 'red'], ['sky', 'sun'], ['sun'], ['tan', 'sun', 'tea']] } },
    { name: 'Three notes in a circle', in: { notes: [['fig', 'oat'], ['oat', 'rye'], ['fig', 'rye']] } },
    { name: 'Four keys on a note', in: { notes: [['oar', 'net', 'rod', 'eel'], ['bay', 'eel'], ['tin', 'can']] } },
  ],
  large: [1000, 10000],
  random(r, n) {
    if (n) { const pool = r.int(2 * n, 3 * n); return { notes: r.list(n, () => [...new Set(r.list(r.pick([1, 2, 2, 2, 3, 4]), () => wordOf(r.int(0, pool) * 97)))]) } }
    return { notes: r.list(r.int(1, 5), () => r.shuffle(WORDS).slice(0, r.pick([1, 2, 2, 2, 3]))) }
  },
  // Many small rings first, then notes that tie them together to a single chain
  worst(n) {
    const half = Math.max(1, Math.ceil(n / 2)), notes = []
    for (let i = 0; i < half; i++) notes.push([wordOf(7 * i), wordOf(7 * i + 3)])
    for (let i = 0; notes.length < n; i++) notes.push([wordOf(7 * i + 3), wordOf(7 * (i + 1))])
    return { notes }
  },

  approaches: [
    {
      id: 'hold-against-every-ring',
      name: 'Hold each note against every ring so far',
      time: 'O(n · S)', space: 'O(S)',
      cost: 'With n notes and S names on all of them together: there can be as many rings as notes read so far, and each key of the new note is looked up in every one of them.',
      idea: [
        'Read the notes one by one and keep a list of the rings known so far. A new note begins as a small ring of its own.',
        'Then go through **all** rings. Each one that shares a key with the note is the same ring: pour its keys in. What shares nothing stays as it is. Do not stop at the first match, because one note can tie several rings together.',
      ],
      right: 'After each note the list holds the rings as the notes read so far describe them. A new note can only join rings that contain one of its keys, and all of those are found, because none is left out. The other rings are not touched by it. So the list is right again after this note, and after the last one it is the answer.',
      use: 'For a few hundred notes. It needs nothing but sets, and the rings can be read off at any time.',
      views: { graph: { type: 'graph', label: 'numbers are notes, words are keys they name' }, rings: { type: 'map', label: 'rings known so far: their notes, their keys' } },
      *steps({ notes }) {
        const { nodes, at, pos, edges } = drawingOf(notes)
        let rings = []
        const id = (r) => r.on.join(', ')
        const draw = (where, say, i, tone = {}, hot = [], look = {}) => ({ at: where, say, graph: { nodes, edges: edges(i + 1), pos, tone, paths: { now: hot } }, rings: { pairs: rings.map((r) => [id(r), r.keys.join(', ')]), tone: look } })
        for (const [i, note] of notes.entries()) {
          const mine = [i, ...note.map(at)], hot = note.map((key) => [i, at(key)])
          const met = rings.filter((r) => r.keys.some((key) => note.includes(key))), others = rings.filter((r) => !met.includes(r))
          if (!i) {
            rings = [{ on: [1], keys: [...note] }]
            yield draw('read', `Wanted are the rings. Read note 1: ${list(note)}. There is no ring yet, so this is the first one.`, i, { now: mine }, hot, { now: ['1'] })
            continue
          }
          if (met.length) yield draw(['read', 'look'], `Note ${i + 1}: ${list(note)}. ${met.length > 1 ? `The rings of notes ${list(met.map((r) => r.on[0]))} each share a key with it, so all of them are one ring.` : `The ring of note ${met[0].on[0]} shares a key with it, so both are the same ring.`}`, i, { now: mine }, hot, { pair: met.map(id) })
          const ring = { on: sorted([i + 1, ...met.flatMap((r) => r.on)]), keys: [...new Set([...note, ...met.flatMap((r) => r.keys)])] }
          rings = [...others, ring]
          if (met.length) yield draw('join', `Pour everything together, each key once. The ring has ${many(ring.keys.length, 'key')} now, and ${many(rings.length, 'ring')} ${rings.length > 1 ? 'are' : 'is'} left.`, i, { now: [...ring.on.map((k) => k - 1), ...ring.keys.map(at)] }, [], { now: [id(ring)] })
          else yield draw(['read', 'apart'], `Note ${i + 1}: ${list(note)}. No ring so far has ${note.length > 1 ? 'any of them' : 'this key'}, so for now this is a ring of its own.`, i, { now: mine }, hot, { now: [id(ring)] })
        }
        rings = rings.map((r) => ({ ...r, keys: sorted(r.keys) })).sort((a, b) => (a.keys[0] < b.keys[0] ? -1 : 1))
        yield draw('end', `All notes are read. Sort the keys on each ring, then the rings by their first key: ${list(rings.map((r) => r.keys[0]))}.`, notes.length - 1, {}, [], { good: rings.map(id) })
        return rings.map((r) => r.keys)
      },
      code: {
        python: `
def rings_from_notes(notes):
    rings = []
    for note in notes:
        ring = set(note)                       #@ read
        others = []
        for known in rings:
            if known.isdisjoint(note):         #@ look
                others.append(known)           #@ apart
            else:
                ring |= known                  #@ join
        rings = others + [ring]

    return sorted(sorted(ring) for ring in rings)        #@ end
`,
        js: `
function ringsFromNotes(notes) {
  let rings = [];
  for (const note of notes) {
    const ring = new Set(note);                //@ read
    const others = [];
    for (const known of rings) {
      if (note.some((key) => known.has(key))) {          //@ look
        for (const key of known) ring.add(key);          //@ join
      } else {
        others.push(known);                    //@ apart
      }
    }
    rings = [...others, ring];
  }

  return rings.map((ring) => [...ring].sort())           //@ end
    .sort((a, b) => (a[0] < b[0] ? -1 : 1));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[][] ringsFromNotes(String[][] notes) {
    List<TreeSet<String>> rings = new ArrayList<>();
    for (String[] note : notes) {
      TreeSet<String> ring = new TreeSet<>(Arrays.asList(note));   //@ read
      List<TreeSet<String>> others = new ArrayList<>();
      for (TreeSet<String> known : rings) {
        boolean shares = false;
        for (String key : note) shares |= known.contains(key);     //@ look
        if (shares) ring.addAll(known);        //@ join
        else others.add(known);                //@ apart
      }
      others.add(ring);
      rings = others;
    }

    rings.sort(Comparator.comparing((TreeSet<String> ring) -> ring.first()));   //@ end
    String[][] answer = new String[rings.size()][];
    for (int i = 0; i < answer.length; i++) answer[i] = rings.get(i).toArray(new String[0]);
    return answer;                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> ringsFromNotes(const vector<vector<string>>& notes) {
  vector<set<string>> rings;
  for (const auto& note : notes) {
    set<string> ring(note.begin(), note.end());          //@ read
    vector<set<string>> others;
    for (auto& known : rings) {
      bool shares = false;
      for (const auto& key : note) shares |= known.count(key) > 0;   //@ look
      if (shares) ring.insert(known.begin(), known.end());           //@ join
      else others.push_back(move(known));      //@ apart
    }
    others.push_back(ring);
    rings = move(others);
  }

  vector<vector<string>> answer;
  for (const auto& ring : rings) answer.emplace_back(ring.begin(), ring.end());
  sort(answer.begin(), answer.end());          //@ end
  return answer;                               //@ end
}
`,
      },
    },
    {
      id: 'walk-from-key-to-key',
      name: 'Walk from key to note to key',
      time: 'O(S log S)', space: 'O(S)',
      cost: 'S is the number of names on all notes together. Each note is read once and each key is reached once. The logarithm comes from sorting.',
      idea: [
        'Look at the picture: notes and keys are points, and a line joins a note with each key it names. A ring is everything that hangs together. So it can be collected on a walk.',
        'First write down for each key on which notes it stands. Then begin with some key, go to all its notes, from there to all their keys, and on from those, until nothing new turns up. This is one ring.',
        'Begin the walks in alphabetical order. Then the first key of each walk is the first of its ring, and the rings come out in the right order.',
      ],
      right: 'Whatever the walk reaches hangs on the same ring as its first key, because each step goes over a note, and all keys of a note hang together. And it reaches everything known to be on this ring: two notes that share a key are joined by that key, also through any number of notes in between.',
      use: 'When all notes are there from the beginning. It takes no more than a map and a list.',
      views: { graph: { type: 'graph', label: 'numbers are notes, words are keys they name' }, line: { type: 'queue', label: 'reached keys whose notes are still to be read' }, rings: { type: 'map', label: 'the rings' } },
      *steps({ notes }) {
        const { keys, nodes, at, pos, edges } = drawingOf(notes), all = edges(notes.length), read = new Set(), seen = new Set(), rings = [], used = []
        const draw = (where, say, line, tone = {}, hot = []) => ({
          at: where, say, graph: { nodes, edges: all, pos, tone: { kept: [...read, ...[...seen].map(at)], ...tone }, paths: { kept: used, now: hot } }, line: { cells: line },
          rings: { pairs: rings.map((r, k) => [`ring ${k + 1}`, r.join(', ')]), tone: where === 'end' ? { good: rings.map((_, k) => `ring ${k + 1}`) } : {} },
        })
        yield draw('index', 'Wanted are the parts that hang together. Write down for each key on which notes it stands: these are the lines at the key.', [])
        for (const start of sorted(keys)) {
          if (seen.has(start)) continue
          const ring = [start]
          seen.add(start)
          yield draw('start', `${start} is the first key in the alphabet that is on no ring yet. Begin a new ring with it.`, [start], { now: [at(start)] })
          for (let k = 0; k < ring.length; k++) {
            const key = ring[k], fresh = [], opened = [], known = []
            for (const [i, note] of notes.entries()) {
              if (!note.includes(key)) continue
              used.push([i, at(key)])
              if (read.has(i)) { known.push(i + 1); continue }
              read.add(i)
              opened.push(i)
              for (const other of note) { if (other !== key) used.push([i, at(other)]); if (!seen.has(other)) { seen.add(other); ring.push(other); fresh.push(other) } }
            }
            const word = (x) => `note${x.length > 1 ? 's' : ''} ${list(x)}`
            yield draw(['walk', ...(fresh.length ? ['reach'] : [])], opened.length ? `${key} stands on ${word(opened.map((i) => i + 1))}${known.length ? `, not counting ${word(known)}, read before` : ''}. ${fresh.length ? `New there: ${list(fresh)}.` : 'Nothing new there.'}` : `${key} stands only on ${word(known)}, and ${known.length > 1 ? 'those were' : 'that was'} read before. No need to read ${known.length > 1 ? 'them' : 'it'} again.`, ring.slice(k + 1), { now: [at(key), ...opened, ...fresh.map(at)] }, opened.flatMap((i) => notes[i].map((other) => [i, at(other)])))
          }
          rings.push(sorted(ring))
          yield draw('ring', `Nothing new is left to follow. ${ring.length > 1 ? `${list(sorted(ring))} hang` : `${start} hangs`} on one ring.`, [])
        }
        yield draw('end', `Every key is on a ring. ${many(rings.length, 'ring')}, already in the right order.`, [], { good: nodes.map((_, i) => i) })
        return rings
      },
      code: {
        python: `
def rings_from_notes(notes):
    notes_of = {}
    for i, note in enumerate(notes):
        for key in note:
            notes_of.setdefault(key, []).append(i)       #@ index

    read = [False] * len(notes)
    seen = set()
    rings = []
    for start in sorted(notes_of):
        if start in seen:
            continue
        seen.add(start)
        ring = [start]                         #@ start
        for key in ring:                       #@ walk
            for i in notes_of[key]:            #@ walk
                if read[i]:
                    continue
                read[i] = True
                for other in notes[i]:
                    if other not in seen:
                        seen.add(other)        #@ reach
                        ring.append(other)     #@ reach
        rings.append(sorted(ring))             #@ ring
    return rings                               #@ end
`,
        js: `
function ringsFromNotes(notes) {
  const notesOf = new Map();
  notes.forEach((note, i) => {
    for (const key of note) {
      if (!notesOf.has(key)) notesOf.set(key, []);
      notesOf.get(key).push(i);                //@ index
    }
  });

  const read = Array(notes.length).fill(false);
  const seen = new Set();
  const rings = [];
  for (const start of [...notesOf.keys()].sort()) {
    if (seen.has(start)) continue;
    seen.add(start);
    const ring = [start];                      //@ start
    for (const key of ring) {                  //@ walk
      for (const i of notesOf.get(key)) {      //@ walk
        if (read[i]) continue;
        read[i] = true;
        for (const other of notes[i]) {
          if (seen.has(other)) continue;
          seen.add(other);                     //@ reach
          ring.push(other);                    //@ reach
        }
      }
    }
    rings.push(ring.sort());                   //@ ring
  }
  return rings;                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static String[][] ringsFromNotes(String[][] notes) {
    Map<String, List<Integer>> notesOf = new TreeMap<>();
    for (int i = 0; i < notes.length; i++) {
      for (String key : notes[i]) {
        notesOf.computeIfAbsent(key, k -> new ArrayList<>()).add(i);   //@ index
      }
    }

    boolean[] read = new boolean[notes.length];
    Set<String> seen = new HashSet<>();
    List<String[]> rings = new ArrayList<>();
    for (String start : notesOf.keySet()) {
      if (!seen.add(start)) continue;
      List<String> ring = new ArrayList<>(List.of(start));   //@ start
      for (int k = 0; k < ring.size(); k++) {  //@ walk
        for (int i : notesOf.get(ring.get(k))) {   //@ walk
          if (read[i]) continue;
          read[i] = true;
          for (String other : notes[i]) {
            if (seen.add(other)) ring.add(other);  //@ reach
          }
        }
      }
      Collections.sort(ring);                  //@ ring
      rings.add(ring.toArray(new String[0]));  //@ ring
    }
    return rings.toArray(new String[0][]);     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <set>
#include <string>
#include <vector>
using namespace std;

vector<vector<string>> ringsFromNotes(const vector<vector<string>>& notes) {
  map<string, vector<int>> notesOf;
  for (int i = 0; i < (int)notes.size(); i++) {
    for (const auto& key : notes[i]) notesOf[key].push_back(i);   //@ index
  }

  vector<bool> read(notes.size(), false);
  set<string> seen;
  vector<vector<string>> rings;
  for (const auto& entry : notesOf) {
    if (!seen.insert(entry.first).second) continue;
    vector<string> ring{entry.first};          //@ start
    for (size_t k = 0; k < ring.size(); k++) { //@ walk
      for (int i : notesOf[ring[k]]) {         //@ walk
        if (read[i]) continue;
        read[i] = true;
        for (const auto& other : notes[i]) {
          if (seen.insert(other).second) ring.push_back(other);   //@ reach
        }
      }
    }
    sort(ring.begin(), ring.end());            //@ ring
    rings.push_back(ring);                     //@ ring
  }
  return rings;                                //@ end
}
`,
      },
    },
    {
      id: 'ask-who-named-it-first',
      name: 'Remember who named a key first',
      time: 'O(S log S)', space: 'O(S)',
      cost: 'With S names on all notes together, each costs one look into the map and at most one join, which takes a few steps. The logarithm comes from sorting.',
      idea: [
        'Two notes need not be compared at all. Keep a map that says for each key which note named it **first**. If a key comes up again, the map tells at once with which older note this one belongs together.',
        'Then the two notes have to become one group, and with them all notes that belong to either of them. For this each note points to another note of its group, its `parent`, and one note in each group points to itself: the top. To join two groups, let one top point to the other.',
        'At the end go through the keys in alphabetical order. The top of the note that named a key first says on which ring it hangs.',
      ],
      right: 'All notes that name a certain key are joined with the first one that did, so they all end up under one top. Groups are joined for no other reason. So two notes have the same top exactly when shared keys lead from one to the other, and then they describe the same ring.',
      use: 'When notes keep coming in: each one is worked in at once, and nothing has to be walked through again. This is the usual way to clean up lists of people who have several addresses.',
      views: { first: { type: 'map', label: 'for each key: the note that named it first' }, groups: { type: 'sets', label: 'notes that mean the same ring, the top above' }, rings: { type: 'map', label: 'the rings' } },
      *steps({ notes }) {
        const parent = notes.map((_, i) => i), names = notes.map((_, i) => i + 1), first = new Map()
        const top = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i] } return i }
        const draw = (where, say, tone = {}, hot = [], rings = []) => ({ at: where, say, first: { pairs: [...first].map(([k, i]) => [k, i + 1]), tone: { now: hot } }, groups: { parent, names, tone }, rings: { pairs: rings, tone: { good: rings.map(([k]) => k) } } })
        yield draw('begin', `Wanted are the rings. At first each of the ${many(notes.length, 'note')} is a group of its own, and no key has been named.`)
        for (const [i, note] of notes.entries()) {
          const fresh = note.filter((key) => !first.has(key))
          for (const key of note) {
            if (!first.has(key)) { first.set(key, i); continue }
            const j = first.get(key), [a, b] = [top(i), top(j)]
            if (a === b) { yield draw('look', `Note ${i + 1}: ${key} was named by note ${j + 1} before. Both are in one group already, so nothing changes.`, { gone: [i, j] }, [key]); continue }
            parent[a] = b
            yield draw(['look', 'join'], `Note ${i + 1}: ${key} was named by note ${j + 1} before, so both mean the same ring. ${j === b && i === a ? `Let ${a + 1} point to ${b + 1}.` : `Join their tops: ${a + 1} points to ${b + 1}.`}`, { now: [i], pair: [...new Set([j, b])].filter((x) => x !== i) }, [key])
          }
          if (fresh.length) yield draw('first', `Note ${i + 1} is the first to name ${list(fresh)}. Write that down for later.`, { now: [i] }, fresh)
        }
        const rings = new Map()
        for (const key of sorted(first.keys())) { const t = top(first.get(key)); rings.set(t, [...(rings.get(t) ?? []), key]) }
        const answer = [...rings.values()]
        yield draw(['collect', 'end'], `Go through the keys from a to z and put each on the ring of its top. ${many(answer.length, 'top')}, so ${many(answer.length, 'ring')}.`, { good: notes.map((_, i) => i) }, [], answer.map((r, k) => [`ring ${k + 1}`, r.join(', ')]))
        return answer
      },
      code: {
        python: `
def rings_from_notes(notes):
    parent = list(range(len(notes)))           #@ begin
    first = {}                                 #@ begin

    def top(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i, note in enumerate(notes):
        for key in note:
            if key in first:                   #@ look
                parent[top(i)] = top(first[key])         #@ join
            else:
                first[key] = i                 #@ first

    rings = {}
    for key in sorted(first):
        rings.setdefault(top(first[key]), []).append(key)          #@ collect
    return list(rings.values())                #@ end
`,
        js: `
function ringsFromNotes(notes) {
  const parent = notes.map((_, i) => i);       //@ begin
  const first = new Map();                     //@ begin

  function top(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }

  notes.forEach((note, i) => {
    for (const key of note) {
      if (first.has(key)) {                    //@ look
        parent[top(i)] = top(first.get(key));  //@ join
      } else {
        first.set(key, i);                     //@ first
      }
    }
  });

  const rings = new Map();
  for (const key of [...first.keys()].sort()) {
    const ring = top(first.get(key));
    if (!rings.has(ring)) rings.set(ring, []);
    rings.get(ring).push(key);                 //@ collect
  }
  return [...rings.values()];                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] parent;

  static int top(int i) {
    while (parent[i] != i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }

  static String[][] ringsFromNotes(String[][] notes) {
    parent = new int[notes.length];            //@ begin
    for (int i = 0; i < notes.length; i++) parent[i] = i;
    Map<String, Integer> first = new TreeMap<>();        //@ begin

    for (int i = 0; i < notes.length; i++) {
      for (String key : notes[i]) {
        if (first.containsKey(key)) {          //@ look
          parent[top(i)] = top(first.get(key));          //@ join
        } else {
          first.put(key, i);                   //@ first
        }
      }
    }

    Map<Integer, List<String>> rings = new LinkedHashMap<>();
    for (var entry : first.entrySet()) {
      int ring = top(entry.getValue());
      rings.computeIfAbsent(ring, k -> new ArrayList<>()).add(entry.getKey());   //@ collect
    }
    List<String[]> answer = new ArrayList<>();
    for (List<String> ring : rings.values()) answer.add(ring.toArray(new String[0]));
    return answer.toArray(new String[0][]);    //@ end
  }
}
`,
        cpp: `
#include <map>
#include <string>
#include <vector>
using namespace std;

int top(vector<int>& parent, int i) {
  while (parent[i] != i) {
    parent[i] = parent[parent[i]];
    i = parent[i];
  }
  return i;
}

vector<vector<string>> ringsFromNotes(const vector<vector<string>>& notes) {
  int n = notes.size();
  vector<int> parent(n);                       //@ begin
  for (int i = 0; i < n; i++) parent[i] = i;
  map<string, int> first;                      //@ begin

  for (int i = 0; i < n; i++) {
    for (const auto& key : notes[i]) {
      if (first.count(key)) {                  //@ look
        parent[top(parent, i)] = top(parent, first[key]);          //@ join
      } else {
        first[key] = i;                        //@ first
      }
    }
  }

  map<int, int> placeOf;
  vector<vector<string>> rings;
  for (const auto& [key, note] : first) {
    int ring = top(parent, note);
    if (!placeOf.count(ring)) {
      placeOf[ring] = rings.size();
      rings.push_back({});
    }
    rings[placeOf[ring]].push_back(key);       //@ collect
  }
  return rings;                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds a note only to the first ring that shares a key',
      js: `
function ringsFromNotes(notes) {
  const rings = [];
  for (const note of notes) {
    const ring = rings.find((r) => note.some((key) => r.has(key)));
    if (ring) for (const key of note) ring.add(key);
    else rings.push(new Set(note));
  }
  return rings.map((r) => [...r].sort()).sort((a, b) => (a.join() < b.join() ? -1 : 1));
}
`,
    },
    {
      name: 'Joins only notes that share a key directly',
      js: `
function ringsFromNotes(notes) {
  const used = new Set(), rings = [];
  notes.forEach((note, i) => {
    if (used.has(i)) return;
    const ring = new Set(note);
    notes.forEach((other, j) => {
      if (j > i && !used.has(j) && other.some((key) => note.includes(key))) { used.add(j); other.forEach((key) => ring.add(key)); }
    });
    rings.push([...ring].sort());
  });
  return rings.sort((a, b) => (a.join() < b.join() ? -1 : 1));
}
`,
    },
    {
      name: 'Points the note itself to the other one, not its top',
      js: `
function ringsFromNotes(notes) {
  const parent = notes.map((_, i) => i), first = new Map(), rings = new Map();
  const top = (i) => { while (parent[i] !== i) i = parent[i]; return i; };
  notes.forEach((note, i) => {
    for (const key of note) { if (first.has(key)) { if (top(first.get(key)) !== i) parent[i] = top(first.get(key)); } else first.set(key, i); }
  });
  for (const key of [...first.keys()].sort()) { const t = top(first.get(key)); rings.set(t, [...(rings.get(t) || []), key]); }
  return [...rings.values()];
}
`,
    },
    {
      name: 'Keeps shared keys twice when rings are poured together',
      js: `
function ringsFromNotes(notes) {
  let rings = [];
  for (const note of notes) {
    let ring = [...note];
    const others = [];
    for (const r of rings) { if (r.some((key) => note.includes(key))) ring = ring.concat(r); else others.push(r); }
    rings = [...others, ring];
  }
  return rings.map((r) => r.sort()).sort((a, b) => (a.join() < b.join() ? -1 : 1));
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the first ring that fits', text: 'A note can share one key with one ring and another key with a second ring. Then these two are the same ring as well. Look through all of them, and join every one that shares something.', wrong: 'Adds a note only to the first ring that shares a key', shows: { notes: [['ax'], ['saw'], ['saw', 'ax']] } },
    { title: 'Going only one step far', text: 'It is not enough to collect the notes that share a key with the first one. The keys you gain by that may lead to more notes. Go on until nothing new turns up.', wrong: 'Joins only notes that share a key directly', shows: { notes: [['ax', 'saw'], ['saw', 'rope'], ['rope', 'hook']] } },
    { title: 'Tearing a note out of its group', text: 'If a note already points to another one and you let it point somewhere else, the old group is lost. Always go up to the top first and join the tops.', wrong: 'Points the note itself to the other one, not its top', shows: { notes: [['ax'], ['saw'], ['ax', 'saw']] } },
    { title: 'Counting a shared key twice', text: 'The key that brings two notes together stands on both. In the joined ring it belongs only once, so use a set, or remove the doubles after sorting.', wrong: 'Keeps shared keys twice when rings are poured together', shows: { notes: [['ax', 'saw'], ['saw']] } },
  ],
  questions: [
    { q: 'What is union-find?', a: 'A way to keep groups that only ever grow together. Each member points to another one of its group, and the last in this line, the top, stands for all. Asking whether two belong together means comparing two tops, and joining two groups changes a single pointer.' },
    { q: 'Do I have to compare all pairs of lists?', a: 'No. A map from each member to the list that named it first finds the partner in one step. Lists that share nothing never meet, and those are nearly all pairs.' },
    { q: 'Should the notes or the keys be the points of the groups?', a: 'Both work. With notes the points are plain numbers from 0 to n - 1, which makes the parents a simple list. With keys you need a map for the parents, but can do without the second one.' },
    { q: 'What if two different people have the same name?', a: 'Then the name is no proof that two lists belong together. Join only by something that a single person has, such as a mail address or a customer number, and keep the name as extra information.' },
    { q: 'Can a wrong note be taken back later?', a: 'Not with union-find: after a join nobody knows any more which note it came from. Leave the note out and build the groups again, or keep the lines and walk through them anew.' },
  ],
  related: ['count-connected-groups', 'are-two-points-in-one-group', 'largest-group-after-each-link', 'group-words-with-the-same-letters'],
}
