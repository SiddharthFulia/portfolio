const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The notes of a trail, in its own order: the hut before and the hut after, 0 for none.
const notesOf = (trail) => trail.map((_, i) => [trail[i - 1] ?? 0, trail[i + 1] ?? 0])
// The trail as it fills, with a 0 at both ends, and the jumps that were made.
const trailOf = (cells, jumps = [], tone = {}) => ({
  rows: [[0, ...cells.map((x) => x ?? ''), 0]], top: ['', ...range(0, cells.length), ''],
  arrows: jumps.map(([a, b]) => [[0, a + 1], [0, b + 1]]), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => [0, i + 1])])),
})
const notesView = (notes, tone = {}) => ({
  rows: [notes.map(([before]) => before), notes.map(([, after]) => after)], left: ['before', 'after'],
  tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[0, i], [1, i]])])),
})

export default {
  rank: 2004,
  title: 'Huts on a trail from notes about both neighbours',
  also: ['restore an order from pairs', 'rebuild a line from both neighbours', 'order from neighbour notes'],
  level: 'medium',
  sections: ['linked-lists'],
  parts: { hashing: 'inside-other-methods' },
  tags: ['hash map', 'hash set', 'linked list'],
  topics: ['hash-tables', 'linked-lists'],
  about: 'Each hut had a note with the numbers of the huts before and after it, but not its own. Put the whole trail back in order.',

  task: [
    'Huts lie along a mountain trail, each with a different number. In every hut hangs a note for the walkers with two numbers: the hut before this one and the hut after it. At both ends of the trail, where no hut follows, the note says 0. The number of the hut itself is not on it.',
    'Somebody has collected all the `notes` and mixed them up. Each one is a pair `[before, after]`. Return the numbers of all huts, from the start of the trail to its end.',
  ],
  call: {
    name: 'orderHuts',
    takes: { notes: { type: 'int[][]', label: 'Notes: hut before, hut after', min: 0, max: 1000000, least: 2, upTo: 100000, most: 8 } },
    gives: 'int[]',
    valid: ({ notes }) => {
      const no = 'These notes do not come from one trail.'
      if (notes.some((note) => note.length !== 2)) return 'Each note needs two numbers: the hut before and the hut after.'
      const jump = new Map(notes), later = new Set(notes.map(([, after]) => after)), starts = notes.filter(([before]) => !later.has(before))
      if (jump.size !== notes.length || starts.length !== 1 || !jump.has(0)) return no
      const trail = [starts[0][0], jump.get(0)]
      while (trail.length < notes.length) trail.push(jump.get(trail.at(-2)) ?? 0)
      return new Set(trail).size === notes.length && !trail.includes(0) && trail.every((_, i) => jump.get(trail[i - 1] ?? 0) === (trail[i + 1] ?? 0)) ? undefined : no
    },
  },
  examples: [
    { in: { notes: [[15, 8], [40, 27], [62, 40], [0, 15], [8, 0]] }, out: [62, 15, 40, 8, 27], why: 'The note with 62 and 40 is from the hut between them, and that is 15. The note with 15 and 8 is from 40. All five notes fit this order.' },
    { in: { notes: [[0, 3], [8, 0]] }, out: [8, 3], why: 'The first hut has none before it and 3 after it. The second one has 8 before it and none after it.' },
    { in: { notes: [[0, 5], [6, 3], [9, 2], [14, 0], [5, 6], [2, 14]] }, out: [9, 5, 2, 6, 14, 3], why: 'Hut 5 is the second one, because it is on the note of the first. Hut 9 never comes after another one, so it is the first.' },
  ],
  limits: [
    { is: '2 to 100,000 huts', so: 'Reading all notes again for each place would be 10 billion looks. Each note should be found in one step.' },
    { is: 'Numbers from 1 to 1,000,000, all different', so: 'At most one note has a given number as the hut before, so a map has room for each.', met: ({ notes }) => notes.some((note) => note.includes(1000000)) && notes.some((note) => note.includes(1)) },
  ],
  hints: [
    'Which hut a note is from, it does not say. But what do you know about its two numbers, when you think of the places along the trail?',
    'They lie two places apart. So from one hut you get to the next but one. Where can you begin with this, and which half of the huts do you reach?',
    'The note with 0 before gives the second hut, and from there on every other one. The rest begins with the first hut: the only number that comes after no other.',
  ],
  asks: {
    views: { notes: { type: 'grid', label: 'notes' }, trail: { type: 'grid', label: 'trail' } },
    *steps({ notes }) {
      const draw = (say, tone, cells, marks = {}) => ({ say, notes: notesView(notes, tone), trail: trailOf(cells, [], marks) })
      const empty = [null, null, null, null, null], whole = [62, 15, 40, 8, 27]
      yield draw('Five huts lie on a trail. The note of each one names the hut before it and the hut after it.', {}, empty)
      yield draw('This note says 0 before, so it is from the first hut. The next one is 15.', { now: [3] }, [null, 15, null, null, null], { now: [0], good: [1] })
      yield draw('Which number the first hut has itself, its note does not tell.', { bad: [3] }, [null, 15, null, null, null], { bad: [0] })
      yield draw('This is the order that fits all notes. Hut 15 has 62 before it and 40 after it, as one note says.', { good: [2] }, whole, { now: [1], good: [0, 2] })
      yield draw('You return the numbers from the start of the trail to its end: 62, 15, 40, 8, 27.', {}, whole, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'Two huts', in: { notes: [[17, 0], [0, 4]] }, breaks: 'Taking the notes as they lie. Here the note of the last hut comes first.', catches: ['Takes the notes to be in order'] },
    { name: 'Two huts, the largest number', in: { notes: [[0, 1000000], [1, 0]] }, breaks: 'Beginning with a number that stands on one note only. On a trail of two that is true for both.', catches: ['Begins with a number that stands on one note'] },
    { name: 'Three huts', in: { notes: [[0, 6], [9, 4], [6, 0]] }, breaks: 'Reading the rest from the back. From the 0 at the far end you come to 6 again, and 9 and 4 are never found.', catches: ['Reads the rest from the back', 'Writes the huts two at a time'] },
    { name: 'Four huts in order', in: { notes: [[0, 2], [1, 3], [2, 4], [3, 0]] }, breaks: 'Putting one half after the other. The halves 1, 3 and 2, 4 have to be woven together.', catches: ['Puts one half after the other'] },
    { name: 'The last hut comes up early', in: { notes: [[7, 9], [6, 0], [8, 2], [0, 5], [2, 6], [5, 7]] }, breaks: 'Beginning with the 9. It stands on one note only, but after another hut: it is the last one, not the first.', catches: ['Begins with a number that stands on one note'] },
    { name: 'Seven huts, largest first', in: { notes: [[40, 20], [70, 50], [20, 0], [0, 60], [30, 10], [60, 40], [50, 30]] }, breaks: 'Writing two huts in each round. With seven the last one is left over and forgotten.', catches: ['Writes the huts two at a time', 'Reads the rest from the back'] },
    { name: 'Largest size, mixed by chance', size: 100000, make: 'random', breaks: 'Reading all notes again for each place: 10 billion looks.', catches: ['read-all-notes', 'Puts one half after the other'] },
    { name: 'Largest size, last note first', size: 100000, make: 'worst', want: ({ notes }) => range(1, notes.length + 1), breaks: 'Searching all the notes each time. The very first one you need, with 0 before, is the last of 100,000.', catches: ['read-all-notes', 'Takes the notes to be in order'] },
    { name: 'One less, an odd number', size: 99999, make: (r, n) => ({ notes: r.shuffle(notesOf(range(1, n + 1).map((i) => i * 10))) }), want: ({ notes }) => range(1, notes.length + 1).map((i) => i * 10), breaks: 'The same as with seven huts, among many: the last hut is number 999,990 and belongs to the longer half.', catches: ['read-all-notes', 'Writes the huts two at a time', 'Reads the rest from the back'] },
  ],
  random: (r, n = r.int(2, 8)) => {
    const room = n > 8 ? Math.floor(1000000 / n) : 9
    return { notes: r.shuffle(notesOf(r.shuffle(r.list(n, (i) => i * room + r.int(1, room))))) }
  },
  worst: (n) => ({ notes: notesOf(range(1, n + 1)).reverse() }),

  approaches: [
    {
      id: 'read-all-notes',
      name: 'Read all notes for each place',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n places needs one search through up to n notes, and finding the first hut compares each number before with all numbers after. The answer itself is the only list.',
      idea: [
        'The two numbers on a note lie two places apart, with its own hut between them. So if you know a hut, you find the one two places further on: look for the note that has it before, and take the one after.',
        'Two huts have to be known to begin with. The second one is on the note that has 0 before. The first one is the number that comes before some hut and after none.',
      ],
      right: 'Each place i from 2 on, counted from 0, has exactly one note that leads to it, the one from place i − 1. That note has the hut of place i − 2 before, and no other note has, since only one hut comes next to it on that side. So each search finds the right note and nothing else.',
      use: 'With a dozen paper notes on a table this is what you would do by hand.',
      views: { notes: { type: 'grid', label: 'notes' }, trail: { type: 'grid', label: 'trail' } },
      *steps({ notes }) {
        const n = notes.length, trail = Array(n).fill(null), jumps = []
        yield { at: 'begin', say: `There are ${n} notes for ${n} places. Each one is from the hut between its two numbers. The places count from 0.`, vars: { n }, notes: notesView(notes), trail: trailOf(trail) }
        const find = (before) => notes.findIndex((note) => note[0] === before)
        const top = find(0)
        trail[1] = notes[top][1]; jumps.push([-1, 1])
        yield { at: 'second', say: `Note ${top + 1} has 0 before, so it is from the first hut. The next one is ${trail[1]}, at place 1.`, vars: { n }, notes: notesView(notes, { gone: range(0, top), good: [top] }), trail: trailOf(trail, jumps, { good: [1] }) }
        const first = notes.findIndex(([before]) => notes.every(([, after]) => after !== before))
        trail[0] = notes[first][0]
        yield { at: 'first', say: `Compare each number before with all numbers after. Only ${trail[0]} comes after none, so it is the first.`, vars: { n }, notes: { ...notesView(notes), tone: { good: [[0, first]], gone: range(0, n).map((i) => [1, i]) } }, trail: trailOf(trail, jumps, { good: [0] }) }
        for (let i = 2; i < n; i++) {
          const j = find(trail[i - 2])
          trail[i] = notes[j][1]; jumps.push([i - 2, i])
          yield { at: 'next', say: `Place ${i}: which hut is two on from ${trail[i - 2]}? Read from the start again. Note ${j + 1} says ${trail[i]}.`, vars: { n, i }, notes: notesView(notes, { gone: range(0, j), good: [j] }), trail: trailOf(trail, jumps, { now: [i - 2], good: [i] }) }
        }
        yield { at: 'end', say: `All ${n} places are filled.`, vars: { n }, notes: notesView(notes), trail: trailOf(trail, [], { good: range(0, n) }) }
        return trail
      },
      code: {
        python: `
def order_huts(notes):
    def after_of(hut):
        for before, after in notes:
            if before == hut:
                return after
        return 0

    n = len(notes)                                          #@ begin
    trail = [0] * n                                         #@ begin
    trail[1] = after_of(0)                                  #@ second
    for before, _ in notes:                                 #@ first
        if all(after != before for _, after in notes):      #@ first
            trail[0] = before                               #@ first
    for i in range(2, n):                                   #@ next
        trail[i] = after_of(trail[i - 2])                   #@ next
    return trail                                            #@ end
`,
        js: `
function afterOf(notes, hut) {
  for (const [before, after] of notes) {
    if (before === hut) return after;
  }
  return 0;
}

function orderHuts(notes) {
  const n = notes.length;                                   //@ begin
  const trail = new Array(n).fill(0);                       //@ begin
  trail[1] = afterOf(notes, 0);                             //@ second
  for (const [before] of notes) {                           //@ first
    if (notes.every((note) => note[1] !== before)) {        //@ first
      trail[0] = before;                                    //@ first
    }
  }
  for (let i = 2; i < n; i++) {                             //@ next
    trail[i] = afterOf(notes, trail[i - 2]);                //@ next
  }
  return trail;                                             //@ end
}
`,
        java: `
class Solution {
  static int afterOf(int[][] notes, int hut) {
    for (int[] note : notes) {
      if (note[0] == hut) return note[1];
    }
    return 0;
  }

  static boolean isFirst(int[][] notes, int hut) {
    for (int[] note : notes) {
      if (note[1] == hut) return false;
    }
    return true;
  }

  static int[] orderHuts(int[][] notes) {
    int n = notes.length;                                   //@ begin
    int[] trail = new int[n];                               //@ begin
    trail[1] = afterOf(notes, 0);                           //@ second
    for (int[] note : notes) {                              //@ first
      if (isFirst(notes, note[0])) {                        //@ first
        trail[0] = note[0];                                 //@ first
      }
    }
    for (int i = 2; i < n; i++) {                           //@ next
      trail[i] = afterOf(notes, trail[i - 2]);              //@ next
    }
    return trail;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int afterOf(const vector<vector<int>>& notes, int hut) {
  for (const auto& note : notes) {
    if (note[0] == hut) return note[1];
  }
  return 0;
}

bool isFirst(const vector<vector<int>>& notes, int hut) {
  for (const auto& note : notes) {
    if (note[1] == hut) return false;
  }
  return true;
}

vector<int> orderHuts(const vector<vector<int>>& notes) {
  int n = notes.size();                                     //@ begin
  vector<int> trail(n);                                     //@ begin
  trail[1] = afterOf(notes, 0);                             //@ second
  for (const auto& note : notes) {                          //@ first
    if (isFirst(notes, note[0])) {                          //@ first
      trail[0] = note[0];                                   //@ first
    }
  }
  for (int i = 2; i < n; i++) {                             //@ next
    trail[i] = afterOf(notes, trail[i - 2]);                //@ next
  }
  return trail;                                             //@ end
}
`,
      },
    },
    {
      id: 'two-chains',
      name: 'Follow two chains through a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'Writing the map and the set takes one look at each note. Every hut is then found with one lookup, so 100,000 huts take a few hundred thousand steps.',
      idea: [
        'Put each note into a map: from the hut before to the hut after. One lookup now jumps two places along the trail.',
        'Jumps of two never mix the halves. From the 0 at the start of the trail you land on the second hut, the fourth, the sixth and so on. The first, the third and the fifth make a chain of their own, and no note says where it begins.',
        'But it can be found. Every hut except the first comes after another one. So collect all numbers that come after, and look for the number before that is missing there.',
      ],
      right: 'A note with a before and b after means that exactly one place lies between them, so the map takes you from a to the right place for b. The first chain starts at the 0 and the second at the first hut, and each place belongs to one of them. The first hut is found without doubt: every other one is on the note of the hut before it, as the one after.',
      use: 'Whenever links come in any order and each thing has at most one that follows: turn them into a map and walk.',
      views: { notes: { type: 'grid', label: 'notes' }, jump: { type: 'map', label: 'hut → the one two places on' }, trail: { type: 'grid', label: 'trail' } },
      *steps({ notes }) {
        const n = notes.length, trail = Array(n).fill(null), jump = new Map(notes), jumps = [], pairs = [...jump]
        yield { at: 'begin', say: 'A note is from the hut between its two numbers. So each note is a jump over one place. The places count from 0.', vars: { n }, notes: notesView(notes), jump: { pairs: [] }, trail: trailOf(trail) }
        yield { at: 'link', say: 'Put all notes into a map, from the hut before to the hut after.', vars: { n }, notes: notesView(notes, { kept: range(0, n) }), jump: { pairs, tone: { now: pairs.map(([before]) => before) } } }
        let hut = 0
        for (let i = 1; i < n; i += 2) {
          const from = hut
          hut = jump.get(from)
          trail[i] = hut; jumps.push([i - 2, i])
          yield { at: 'odd', say: from ? `From ${from} the map jumps to ${hut}, place ${i}.` : `The trail begins with the 0. The map jumps from it to ${hut}, and that is place 1.`, vars: { n, i, hut }, notes: notesView(notes), jump: { pairs, tone: { now: [from] } }, trail: trailOf(trail, jumps, { now: [i - 2], good: [i] }) }
        }
        const later = new Set(notes.map(([, after]) => after)), at = notes.findIndex(([before]) => !later.has(before))
        hut = notes[at][0]
        trail[0] = hut; jumps.length = 0
        yield { at: 'first', say: `Every second place is still open. ${hut} comes before another hut, but after none. So ${hut} is the first hut.`, vars: { n, hut }, notes: { ...notesView(notes), tone: { good: [[0, at]], gone: range(0, n).map((i) => [1, i]) } }, jump: { pairs, tone: { pair: [hut] } }, trail: trailOf(trail, jumps, { good: [0] }) }
        for (let i = 2; i < n; i += 2) {
          const from = hut
          hut = jump.get(from)
          trail[i] = hut; jumps.push([i - 2, i])
          yield { at: 'even', say: `From ${from} to ${hut}, place ${i}.${i + 2 >= n ? ' Now no place is open any more.' : ' The second chain fills the gaps of the first.'}`, vars: { n, i, hut }, notes: notesView(notes), jump: { pairs, tone: { now: [from] } }, trail: trailOf(trail, jumps, { now: [i - 2], good: [i] }) }
        }
        yield { at: 'end', say: `The two chains together are the trail: ${trail.join(', ')}.`, vars: { n }, notes: notesView(notes), jump: { pairs }, trail: trailOf(trail, [], { good: range(0, n).filter((i) => i % 2), pair: range(0, n).filter((i) => i % 2 === 0) }) }
        return trail
      },
      code: {
        python: `
def order_huts(notes):
    n = len(notes)                              #@ begin
    trail = [0] * n                             #@ begin
    jump = {before: after for before, after in notes}    #@ link
    later = {after for _, after in notes}       #@ link
    hut = 0
    for i in range(1, n, 2):                    #@ odd
        hut = jump[hut]                         #@ odd
        trail[i] = hut                          #@ odd
    for before, _ in notes:                     #@ first
        if before not in later:                 #@ first
            hut = before                        #@ first
    trail[0] = hut                              #@ first
    for i in range(2, n, 2):                    #@ even
        hut = jump[hut]                         #@ even
        trail[i] = hut                          #@ even
    return trail                                #@ end
`,
        js: `
function orderHuts(notes) {
  const n = notes.length, trail = new Array(n).fill(0);   //@ begin
  const jump = new Map(), later = new Set();              //@ begin
  for (const [before, after] of notes) {                  //@ link
    jump.set(before, after);                              //@ link
    later.add(after);                                     //@ link
  }
  let hut = 0;
  for (let i = 1; i < n; i += 2) {                        //@ odd
    hut = jump.get(hut);                                  //@ odd
    trail[i] = hut;                                       //@ odd
  }
  for (const [before] of notes) {                         //@ first
    if (!later.has(before)) hut = before;                 //@ first
  }
  trail[0] = hut;                                         //@ first
  for (let i = 2; i < n; i += 2) {                        //@ even
    hut = jump.get(hut);                                  //@ even
    trail[i] = hut;                                       //@ even
  }
  return trail;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] orderHuts(int[][] notes) {
    int n = notes.length;                                 //@ begin
    int[] trail = new int[n];                             //@ begin
    Map<Integer, Integer> jump = new HashMap<>();         //@ begin
    Set<Integer> later = new HashSet<>();                 //@ begin
    for (int[] note : notes) {                            //@ link
      jump.put(note[0], note[1]);                         //@ link
      later.add(note[1]);                                 //@ link
    }
    int hut = 0;
    for (int i = 1; i < n; i += 2) {                      //@ odd
      hut = jump.get(hut);                                //@ odd
      trail[i] = hut;                                     //@ odd
    }
    for (int[] note : notes) {                            //@ first
      if (!later.contains(note[0])) hut = note[0];        //@ first
    }
    trail[0] = hut;                                       //@ first
    for (int i = 2; i < n; i += 2) {                      //@ even
      hut = jump.get(hut);                                //@ even
      trail[i] = hut;                                     //@ even
    }
    return trail;                                         //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> orderHuts(const vector<vector<int>>& notes) {
  int n = notes.size();                                   //@ begin
  vector<int> trail(n);                                   //@ begin
  unordered_map<int, int> jump;                           //@ begin
  unordered_set<int> later;                               //@ begin
  for (const auto& note : notes) {                        //@ link
    jump[note[0]] = note[1];                              //@ link
    later.insert(note[1]);                                //@ link
  }
  int hut = 0;
  for (int i = 1; i < n; i += 2) {                        //@ odd
    hut = jump[hut];                                      //@ odd
    trail[i] = hut;                                       //@ odd
  }
  for (const auto& note : notes) {                        //@ first
    if (!later.count(note[0])) hut = note[0];             //@ first
  }
  trail[0] = hut;                                         //@ first
  for (int i = 2; i < n; i += 2) {                        //@ even
    hut = jump[hut];                                      //@ even
    trail[i] = hut;                                       //@ even
  }
  return trail;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with a number that stands on one note',
      js: `
function orderHuts(notes) {
  const n = notes.length, trail = new Array(n).fill(0);
  const jump = new Map(notes), times = new Map();
  for (const note of notes) {
    for (const x of note) times.set(x, (times.get(x) ?? 0) + 1);
  }
  let hut = 0;
  for (let i = 1; i < n; i += 2) {
    hut = jump.get(hut) ?? 0;
    trail[i] = hut;
  }
  for (const [x, often] of times) {
    if (often === 1) { hut = x; break; }
  }
  trail[0] = hut;
  for (let i = 2; i < n; i += 2) {
    hut = jump.get(hut) ?? 0;
    trail[i] = hut;
  }
  return trail;
}
`,
    },
    {
      name: 'Takes the notes to be in order',
      js: `
function orderHuts(notes) {
  const trail = [];
  for (let i = 1; i < notes.length; i++) trail.push(notes[i][0]);
  trail.push(notes[notes.length - 2][1]);
  return trail;
}
`,
    },
    {
      name: 'Reads the rest from the back',
      js: `
function orderHuts(notes) {
  const n = notes.length, trail = new Array(n).fill(0);
  const jump = new Map(), back = new Map();
  for (const [before, after] of notes) {
    jump.set(before, after);
    back.set(after, before);
  }
  let hut = 0;
  for (let i = 1; i < n; i += 2) {
    hut = jump.get(hut) ?? 0;
    trail[i] = hut;
  }
  hut = 0;
  for (let i = n - 2; i >= 0; i -= 2) {
    hut = back.get(hut) ?? 0;
    trail[i] = hut;
  }
  return trail;
}
`,
    },
    {
      name: 'Writes the huts two at a time',
      js: `
function orderHuts(notes) {
  const jump = new Map(notes), later = new Set(notes.map((note) => note[1]));
  let one = notes.find((note) => !later.has(note[0]))[0], two = jump.get(0);
  const trail = [];
  while (one && two) {
    trail.push(one, two);
    one = jump.get(one);
    two = jump.get(two);
  }
  return trail;
}
`,
    },
    {
      name: 'Puts one half after the other',
      js: `
function orderHuts(notes) {
  const jump = new Map(notes), later = new Set(notes.map((note) => note[1]));
  const trail = [];
  let hut = notes.find((note) => !later.has(note[0]))[0];
  while (hut) {
    trail.push(hut);
    hut = jump.get(hut);
  }
  hut = jump.get(0);
  while (hut) {
    trail.push(hut);
    hut = jump.get(hut);
  }
  return trail;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up the first and the last hut', text: 'Both stand on one note only, all others on two. What tells them apart is the side: the first hut comes before another one, the last hut comes after another one.', wrong: 'Begins with a number that stands on one note', shows: { notes: [[0, 9], [4, 0]] } },
    { title: 'Coming from the back for the second half', text: 'The note with 0 after gives the last hut but one. With an even number of huts that is the other half. With an odd number it is the same half once more, and the other one stays unknown.', wrong: 'Reads the rest from the back', shows: { notes: [[0, 6], [9, 4], [6, 0]] } },
    { title: 'Writing pairs until one chain ends', text: 'With an odd number of huts one chain is longer by one. Count the places, and let each chain run until its last place is filled.', wrong: 'Writes the huts two at a time', shows: { notes: [[0, 6], [9, 4], [6, 0]] } },
    { title: 'Joining the chains end to end', text: 'One chain holds the first, third and fifth hut, the other one those in between. They belong into each other like the teeth of a zip, not one after the other.', wrong: 'Puts one half after the other', shows: { notes: [[0, 2], [1, 3], [2, 4], [3, 0]] } },
  ],
  questions: [
    { q: 'Why can the order not be read in one single chain?', a: 'Because a note skips its own hut. Its two numbers are two places apart, so walking along the notes you only ever meet every other hut. Two walks are needed, one for each half.' },
    { q: 'Is there always only one answer?', a: 'Yes. The second and the first hut are fixed by the notes, and each later place follows from the one two before it. Nowhere is there a choice.' },
    { q: 'What about a trail with one hut?', a: 'The only note would say 0 and 0. It tells nothing about the number of its own hut, so the task begins with two huts.' },
    { q: 'Do I need the set of numbers that come after?', a: 'You need some way to find the first hut. Instead of the set you can add up all numbers before and take away those after: the difference is the first number minus the last. That helps only when the last one is known already, as it is for an even number of huts.' },
  ],
  related: ['copy-a-list-with-extra-arrows', 'values-in-both-lists'],
}
