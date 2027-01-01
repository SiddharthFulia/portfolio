const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The notes of a queue, in its own order: the number in front and the number behind, 0 for nobody.
const notesOf = (queue) => queue.map((_, i) => [queue[i - 1] ?? 0, queue[i + 1] ?? 0])
// The queue as it fills, with the 0 in front and the 0 behind, and the jumps that were made.
const queueOf = (cells, jumps = [], tone = {}) => ({
  rows: [[0, ...cells.map((x) => x ?? ''), 0]], top: ['', ...range(0, cells.length), ''],
  arrows: jumps.map(([a, b]) => [[0, a + 1], [0, b + 1]]), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => [0, i + 1])])),
})
const notesView = (notes, tone = {}) => ({
  rows: [notes.map(([front]) => front), notes.map(([, behind]) => behind)], left: ['in front', 'behind'],
  tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.flatMap((i) => [[0, i], [1, i]])])),
})

export default {
  rank: 2004,
  title: 'Line up people who know their neighbours',
  also: ['restore a queue from pairs', 'rebuild a line from front and behind', 'queue from neighbour notes'],
  level: 'medium',
  sections: ['linked-lists'],
  parts: { hashing: 'duplicates-and-sets' },
  tags: ['hash map', 'hash set', 'linked list'],
  topics: ['hash-tables', 'linked-lists', 'queues'],
  about: 'Everybody noted who stood in front of them and who behind, but not who they are. Put the whole queue back in order.',

  task: [
    'At a ticket window people stand in a queue, each with a different number on the coat. Nobody can see their own number. So each one writes down two others: the number directly in front of them and the number directly behind them. Where nobody stands, they write 0.',
    'Then the `notes` are mixed up. Each note is a pair `[front, behind]`. Return the numbers of the whole queue, from the first person to the last.',
  ],
  call: {
    name: 'lineUp',
    takes: { notes: { type: 'int[][]', label: 'Notes: in front, behind', min: 0, max: 1000000, least: 2, upTo: 100000, most: 8 } },
    gives: 'int[]',
    valid: ({ notes }) => {
      const no = 'These notes do not come from one queue.'
      if (notes.some((note) => note.length !== 2)) return 'Each note needs two numbers: the one in front and the one behind.'
      const after = new Map(notes), later = new Set(notes.map(([, behind]) => behind)), starts = notes.filter(([front]) => !later.has(front))
      if (after.size !== notes.length || starts.length !== 1 || !after.has(0)) return no
      const queue = [starts[0][0], after.get(0)]
      while (queue.length < notes.length) queue.push(after.get(queue.at(-2)) ?? 0)
      return new Set(queue).size === notes.length && !queue.includes(0) && queue.every((_, i) => after.get(queue[i - 1] ?? 0) === (queue[i + 1] ?? 0)) ? undefined : no
    },
  },
  examples: [
    { in: { notes: [[24, 58], [0, 7], [12, 0], [31, 24], [7, 12]] }, out: [31, 7, 24, 12, 58], why: 'The one who wrote 31 and 24 stands between them, and that is 7. The note with 24 and 58 is from 12. All five notes fit this order.' },
    { in: { notes: [[0, 3], [8, 0]] }, out: [8, 3], why: 'The first person sees nobody in front and 3 behind. The second sees 8 in front and nobody behind.' },
    { in: { notes: [[0, 5], [9, 2], [5, 6], [2, 0]] }, out: [9, 5, 2, 6], why: 'Number 5 is second, because the first person sees it. Number 9 is never behind anybody, so it is first.' },
  ],
  limits: [
    { is: '2 to 100,000 people', so: 'Reading all notes again for each place would be 10 billion looks. Each note should be found in one step.' },
    { is: 'Numbers from 1 to 1,000,000, all different', so: 'A number leads to at most one note that has it in front, so a map has room for each.', met: ({ notes }) => notes.some((note) => note.includes(1000000)) && notes.some((note) => note.includes(1)) },
  ],
  hints: [
    'Whose note it is, you never learn. But what do you know about the two numbers on one note, when you think of the places in the queue?',
    'They stand two places apart. So from one number you get to the one after the next. Where can you begin with this, and which half of the people do you reach?',
    'The note with 0 in front gives the second person, and from there on every other place. The rest begins with the first person: the only number that nobody has behind them.',
  ],
  asks: {
    views: { notes: { type: 'grid', label: 'notes' }, queue: { type: 'grid', label: 'queue' } },
    *steps({ notes }) {
      const draw = (say, tone, cells, marks = {}) => ({ say, notes: notesView(notes, tone), queue: queueOf(cells, [], marks) })
      const empty = [null, null, null, null, null], whole = [31, 7, 24, 12, 58]
      yield draw('Five people stood in a queue. Each one wrote who was in front and who was behind.', {}, empty)
      yield draw('This note says 0 in front: its writer is the first. Behind them stands 7.', { now: [1] }, [null, 7, null, null, null], { now: [0], good: [1] })
      yield draw('The first person does not know their own number, so the note does not tell it.', { bad: [1] }, [null, 7, null, null, null], { bad: [0] })
      yield draw('This is the order that fits all notes. Number 7 has 31 in front and 24 behind, as one note says.', { good: [3] }, whole, { now: [1], good: [0, 2] })
      yield draw('You return the numbers from the first to the last: 31, 7, 24, 12, 58.', {}, whole, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'Two people', in: { notes: [[17, 0], [0, 4]] }, breaks: 'Taking the notes as they lie. Here the note of the last person comes first.', catches: ['Takes the notes to be in order'] },
    { name: 'Two people, the largest number', in: { notes: [[0, 1000000], [1, 0]] }, breaks: 'Beginning with a number that stands on one note only. In a queue of two that is true for both.', catches: ['Begins with a number that stands on one note'] },
    { name: 'Three people', in: { notes: [[0, 6], [9, 4], [6, 0]] }, breaks: 'Reading the rest from the back. From the 0 behind you come to 6 again, and 9 and 4 are never found.', catches: ['Reads the rest from the back', 'Writes the people two at a time'] },
    { name: 'Four people in order', in: { notes: [[0, 2], [1, 3], [2, 4], [3, 0]] }, breaks: 'Putting one half behind the other. The halves 1, 3 and 2, 4 have to be woven together.', catches: ['Puts one half behind the other'] },
    { name: 'The last person comes up early', in: { notes: [[7, 9], [6, 0], [8, 2], [0, 5], [2, 6], [5, 7]] }, breaks: 'Beginning with the 9. It stands on one note only, but behind somebody: it is the last one, not the first.', catches: ['Begins with a number that stands on one note'] },
    { name: 'Seven people, largest first', in: { notes: [[40, 20], [70, 50], [20, 0], [0, 60], [30, 10], [60, 40], [50, 30]] }, breaks: 'Writing two people in each round. With seven the last one stands alone and is forgotten.', catches: ['Writes the people two at a time', 'Reads the rest from the back'] },
    { name: 'Largest size, mixed by chance', size: 100000, make: 'random', breaks: 'Reading all notes again for each place: 10 billion looks.', catches: ['read-all-notes', 'Puts one half behind the other'] },
    { name: 'Largest size, last note first', size: 100000, make: 'worst', want: ({ notes }) => range(1, notes.length + 1), breaks: 'Searching the notes from the front each time. The very first one you need, with 0 in front, is the last of 100,000.', catches: ['read-all-notes', 'Takes the notes to be in order'] },
    { name: 'One less, an odd number', size: 99999, make: (r, n) => ({ notes: r.shuffle(notesOf(range(1, n + 1).map((i) => i * 10))) }), want: ({ notes }) => range(1, notes.length + 1).map((i) => i * 10), breaks: 'The same as with seven people, among many: the last person is number 999,990 and belongs to the longer half.', catches: ['read-all-notes', 'Writes the people two at a time', 'Reads the rest from the back'] },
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
      cost: 'Each of the n places needs one search through up to n notes, and finding the first person compares each front number with all numbers behind. The answer itself is the only list.',
      idea: [
        'The two numbers on a note stand two places apart, with the writer between them. So somebody who knows place 3 finds place 5: look for the note with this number in front, and take the one behind.',
        'Two people have to be known to begin with. The second one is on the note that has 0 in front. The first one is the number that stands in front of somebody and behind nobody.',
      ],
      right: 'Each place i from 2 on has exactly one note that leads to it, written by the person at place i − 1. That note has the person of place i − 2 in front, and no other note has, since only one person stands behind them. So each search finds the right note and nothing else.',
      use: 'With a dozen paper notes on a table this is what you would do by hand.',
      views: { notes: { type: 'grid', label: 'notes' }, queue: { type: 'grid', label: 'queue' } },
      *steps({ notes }) {
        const n = notes.length, queue = Array(n).fill(null), jumps = []
        yield { at: 'begin', say: `There are ${n} notes for ${n} places. The writer of each stands between the two numbers on it.`, vars: { n }, notes: notesView(notes), queue: queueOf(queue) }
        const find = (front) => notes.findIndex((note) => note[0] === front)
        const top = find(0)
        queue[1] = notes[top][1]; jumps.push([-1, 1])
        yield { at: 'second', say: `Note ${top + 1} has 0 in front, so the first person wrote it. Behind them stands ${queue[1]}, at place 1.`, vars: { n }, notes: notesView(notes, { gone: range(0, top), good: [top] }), queue: queueOf(queue, jumps, { good: [1] }) }
        const first = notes.findIndex(([front]) => notes.every(([, behind]) => behind !== front))
        queue[0] = notes[first][0]
        yield { at: 'first', say: `Compare each number in front with all numbers behind. Only ${queue[0]} is behind nobody, so it is the first.`, vars: { n }, notes: { ...notesView(notes), tone: { good: [[0, first]], gone: range(0, n).map((i) => [1, i]) } }, queue: queueOf(queue, jumps, { good: [0] }) }
        for (let i = 2; i < n; i++) {
          const j = find(queue[i - 2])
          queue[i] = notes[j][1]; jumps.push([i - 2, i])
          yield { at: 'next', say: `Place ${i}: who stands two behind ${queue[i - 2]}? Read from the start again. Note ${j + 1} says ${queue[i]}.`, vars: { n, i }, notes: notesView(notes, { gone: range(0, j), good: [j] }), queue: queueOf(queue, jumps, { now: [i - 2], good: [i] }) }
        }
        yield { at: 'end', say: `All ${n} places are filled.`, vars: { n }, notes: notesView(notes), queue: queueOf(queue, [], { good: range(0, n) }) }
        return queue
      },
      code: {
        python: `
def line_up(notes):
    def behind_of(person):
        for front, behind in notes:
            if front == person:
                return behind
        return 0

    n = len(notes)                                          #@ begin
    queue = [0] * n                                         #@ begin
    queue[1] = behind_of(0)                                 #@ second
    for front, _ in notes:                                  #@ first
        if all(behind != front for _, behind in notes):     #@ first
            queue[0] = front                                #@ first
    for i in range(2, n):                                   #@ next
        queue[i] = behind_of(queue[i - 2])                  #@ next
    return queue                                            #@ end
`,
        js: `
function behindOf(notes, person) {
  for (const [front, behind] of notes) {
    if (front === person) return behind;
  }
  return 0;
}

function lineUp(notes) {
  const n = notes.length;                                   //@ begin
  const queue = new Array(n).fill(0);                       //@ begin
  queue[1] = behindOf(notes, 0);                            //@ second
  for (const [front] of notes) {                            //@ first
    if (notes.every((note) => note[1] !== front)) {         //@ first
      queue[0] = front;                                     //@ first
    }
  }
  for (let i = 2; i < n; i++) {                             //@ next
    queue[i] = behindOf(notes, queue[i - 2]);               //@ next
  }
  return queue;                                             //@ end
}
`,
        java: `
class Solution {
  static int behindOf(int[][] notes, int person) {
    for (int[] note : notes) {
      if (note[0] == person) return note[1];
    }
    return 0;
  }

  static boolean isBehindNobody(int[][] notes, int person) {
    for (int[] note : notes) {
      if (note[1] == person) return false;
    }
    return true;
  }

  static int[] lineUp(int[][] notes) {
    int n = notes.length;                                   //@ begin
    int[] queue = new int[n];                               //@ begin
    queue[1] = behindOf(notes, 0);                          //@ second
    for (int[] note : notes) {                              //@ first
      if (isBehindNobody(notes, note[0])) {                 //@ first
        queue[0] = note[0];                                 //@ first
      }
    }
    for (int i = 2; i < n; i++) {                           //@ next
      queue[i] = behindOf(notes, queue[i - 2]);             //@ next
    }
    return queue;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int behindOf(const vector<vector<int>>& notes, int person) {
  for (const auto& note : notes) {
    if (note[0] == person) return note[1];
  }
  return 0;
}

bool isBehindNobody(const vector<vector<int>>& notes, int person) {
  for (const auto& note : notes) {
    if (note[1] == person) return false;
  }
  return true;
}

vector<int> lineUp(const vector<vector<int>>& notes) {
  int n = notes.size();                                     //@ begin
  vector<int> queue(n);                                     //@ begin
  queue[1] = behindOf(notes, 0);                            //@ second
  for (const auto& note : notes) {                          //@ first
    if (isBehindNobody(notes, note[0])) {                   //@ first
      queue[0] = note[0];                                   //@ first
    }
  }
  for (int i = 2; i < n; i++) {                             //@ next
    queue[i] = behindOf(notes, queue[i - 2]);               //@ next
  }
  return queue;                                             //@ end
}
`,
      },
    },
    {
      id: 'two-chains',
      name: 'Follow two chains through a map',
      time: 'O(n)', space: 'O(n)',
      cost: 'Writing the map and the set takes one look at each note. Every person is then found with one lookup, so 100,000 people take a few hundred thousand steps.',
      idea: [
        'Put each note into a map: from the number in front to the number behind. One lookup now jumps two places back in the queue.',
        'Jumps of two never mix the halves. From the 0 in front of the queue you land on the places 1, 3, 5 and so on. The places 0, 2, 4 make a chain of their own, and no note says where it begins.',
        'But it can be found. Everybody except the first person stands behind somebody. So collect all numbers that are behind, and look for the one in front that is missing there.',
      ],
      right: 'A note with a in front and b behind means that exactly one place lies between them, so the map takes you from a to the right place for b. The first chain starts at the 0 and the second at the first person, and each place belongs to one of them. The first person is found without doubt: all others were written down by the one in front of them as “behind”.',
      use: 'Whenever links come in any order and each thing has at most one that follows: turn them into a map and walk.',
      views: { notes: { type: 'grid', label: 'notes' }, after: { type: 'map', label: 'number → the one two places behind' }, queue: { type: 'grid', label: 'queue' } },
      *steps({ notes }) {
        const n = notes.length, queue = Array(n).fill(null), after = new Map(notes), jumps = [], pairs = [...after]
        yield { at: 'begin', say: 'The writer of a note stands between its two numbers. So each note is a jump over one place.', vars: { n }, notes: notesView(notes), after: { pairs: [] }, queue: queueOf(queue) }
        yield { at: 'link', say: 'Put all notes into a map, from the number in front to the one behind.', vars: { n }, notes: notesView(notes, { kept: range(0, n) }), after: { pairs, tone: { now: pairs.map(([front]) => front) } } }
        let person = 0
        for (let i = 1; i < n; i += 2) {
          const from = person
          person = after.get(from)
          queue[i] = person; jumps.push([i - 2, i])
          yield { at: 'odd', say: from ? `From ${from} the map jumps to ${person}, place ${i}.` : `In front of the queue is the 0. The map jumps from it to ${person}, and that is place 1.`, vars: { n, i, person }, notes: notesView(notes), after: { pairs, tone: { now: [from] } }, queue: queueOf(queue, jumps, { now: [i - 2], good: [i] }) }
        }
        const later = new Set(notes.map(([, behind]) => behind)), at = notes.findIndex(([front]) => !later.has(front))
        person = notes[at][0]
        queue[0] = person; jumps.length = 0
        yield { at: 'first', say: `Every second place is still open. ${person} stands in front of somebody, but on no note behind. So ${person} is the first person.`, vars: { n, person }, notes: { ...notesView(notes), tone: { good: [[0, at]], gone: range(0, n).map((i) => [1, i]) } }, after: { pairs, tone: { pair: [person] } }, queue: queueOf(queue, jumps, { good: [0] }) }
        for (let i = 2; i < n; i += 2) {
          const from = person
          person = after.get(from)
          queue[i] = person; jumps.push([i - 2, i])
          yield { at: 'even', say: `From ${from} to ${person}, place ${i}.${i + 2 >= n ? ' Now no place is open any more.' : ' The second chain fills the gaps of the first.'}`, vars: { n, i, person }, notes: notesView(notes), after: { pairs, tone: { now: [from] } }, queue: queueOf(queue, jumps, { now: [i - 2], good: [i] }) }
        }
        yield { at: 'end', say: `The two chains together are the queue: ${queue.join(', ')}.`, vars: { n }, notes: notesView(notes), after: { pairs }, queue: queueOf(queue, [], { good: range(0, n).filter((i) => i % 2), pair: range(0, n).filter((i) => i % 2 === 0) }) }
        return queue
      },
      code: {
        python: `
def line_up(notes):
    n = len(notes)                              #@ begin
    queue = [0] * n                             #@ begin
    after = {front: behind for front, behind in notes}   #@ link
    later = {behind for _, behind in notes}     #@ link
    person = 0
    for i in range(1, n, 2):                    #@ odd
        person = after[person]                  #@ odd
        queue[i] = person                       #@ odd
    for front, _ in notes:                      #@ first
        if front not in later:                  #@ first
            person = front                      #@ first
    queue[0] = person                           #@ first
    for i in range(2, n, 2):                    #@ even
        person = after[person]                  #@ even
        queue[i] = person                       #@ even
    return queue                                #@ end
`,
        js: `
function lineUp(notes) {
  const n = notes.length, queue = new Array(n).fill(0);   //@ begin
  const after = new Map(), later = new Set();             //@ begin
  for (const [front, behind] of notes) {                  //@ link
    after.set(front, behind);                             //@ link
    later.add(behind);                                    //@ link
  }
  let person = 0;
  for (let i = 1; i < n; i += 2) {                        //@ odd
    person = after.get(person);                           //@ odd
    queue[i] = person;                                    //@ odd
  }
  for (const [front] of notes) {                          //@ first
    if (!later.has(front)) person = front;                //@ first
  }
  queue[0] = person;                                      //@ first
  for (let i = 2; i < n; i += 2) {                        //@ even
    person = after.get(person);                           //@ even
    queue[i] = person;                                    //@ even
  }
  return queue;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] lineUp(int[][] notes) {
    int n = notes.length;                                 //@ begin
    int[] queue = new int[n];                             //@ begin
    Map<Integer, Integer> after = new HashMap<>();        //@ begin
    Set<Integer> later = new HashSet<>();                 //@ begin
    for (int[] note : notes) {                            //@ link
      after.put(note[0], note[1]);                        //@ link
      later.add(note[1]);                                 //@ link
    }
    int person = 0;
    for (int i = 1; i < n; i += 2) {                      //@ odd
      person = after.get(person);                         //@ odd
      queue[i] = person;                                  //@ odd
    }
    for (int[] note : notes) {                            //@ first
      if (!later.contains(note[0])) person = note[0];     //@ first
    }
    queue[0] = person;                                    //@ first
    for (int i = 2; i < n; i += 2) {                      //@ even
      person = after.get(person);                         //@ even
      queue[i] = person;                                  //@ even
    }
    return queue;                                         //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <unordered_set>
#include <vector>
using namespace std;

vector<int> lineUp(const vector<vector<int>>& notes) {
  int n = notes.size();                                   //@ begin
  vector<int> queue(n);                                   //@ begin
  unordered_map<int, int> after;                          //@ begin
  unordered_set<int> later;                               //@ begin
  for (const auto& note : notes) {                        //@ link
    after[note[0]] = note[1];                             //@ link
    later.insert(note[1]);                                //@ link
  }
  int person = 0;
  for (int i = 1; i < n; i += 2) {                        //@ odd
    person = after[person];                               //@ odd
    queue[i] = person;                                    //@ odd
  }
  for (const auto& note : notes) {                        //@ first
    if (!later.count(note[0])) person = note[0];          //@ first
  }
  queue[0] = person;                                      //@ first
  for (int i = 2; i < n; i += 2) {                        //@ even
    person = after[person];                               //@ even
    queue[i] = person;                                    //@ even
  }
  return queue;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Begins with a number that stands on one note',
      js: `
function lineUp(notes) {
  const n = notes.length, queue = new Array(n).fill(0);
  const after = new Map(notes), times = new Map();
  for (const note of notes) {
    for (const x of note) times.set(x, (times.get(x) ?? 0) + 1);
  }
  let person = 0;
  for (let i = 1; i < n; i += 2) {
    person = after.get(person) ?? 0;
    queue[i] = person;
  }
  for (const [x, often] of times) {
    if (often === 1) { person = x; break; }
  }
  queue[0] = person;
  for (let i = 2; i < n; i += 2) {
    person = after.get(person) ?? 0;
    queue[i] = person;
  }
  return queue;
}
`,
    },
    {
      name: 'Takes the notes to be in order',
      js: `
function lineUp(notes) {
  const queue = [];
  for (let i = 1; i < notes.length; i++) queue.push(notes[i][0]);
  queue.push(notes[notes.length - 2][1]);
  return queue;
}
`,
    },
    {
      name: 'Reads the rest from the back',
      js: `
function lineUp(notes) {
  const n = notes.length, queue = new Array(n).fill(0);
  const after = new Map(), before = new Map();
  for (const [front, behind] of notes) {
    after.set(front, behind);
    before.set(behind, front);
  }
  let person = 0;
  for (let i = 1; i < n; i += 2) {
    person = after.get(person) ?? 0;
    queue[i] = person;
  }
  person = 0;
  for (let i = n - 2; i >= 0; i -= 2) {
    person = before.get(person) ?? 0;
    queue[i] = person;
  }
  return queue;
}
`,
    },
    {
      name: 'Writes the people two at a time',
      js: `
function lineUp(notes) {
  const after = new Map(notes), later = new Set(notes.map((note) => note[1]));
  let one = notes.find((note) => !later.has(note[0]))[0], two = after.get(0);
  const queue = [];
  while (one && two) {
    queue.push(one, two);
    one = after.get(one);
    two = after.get(two);
  }
  return queue;
}
`,
    },
    {
      name: 'Puts one half behind the other',
      js: `
function lineUp(notes) {
  const after = new Map(notes), later = new Set(notes.map((note) => note[1]));
  const queue = [];
  let person = notes.find((note) => !later.has(note[0]))[0];
  while (person) {
    queue.push(person);
    person = after.get(person);
  }
  person = after.get(0);
  while (person) {
    queue.push(person);
    person = after.get(person);
  }
  return queue;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up the first and the last person', text: 'Both stand on one note only, all others on two. What tells them apart is the side: the first person is in front of somebody, the last one is behind somebody.', wrong: 'Begins with a number that stands on one note', shows: { notes: [[0, 9], [4, 0]] } },
    { title: 'Coming from the back for the second half', text: 'The note with 0 behind gives the last person but one. With an even number of people that is the other half. With an odd number it is the same half once more, and the other one stays unknown.', wrong: 'Reads the rest from the back', shows: { notes: [[0, 6], [9, 4], [6, 0]] } },
    { title: 'Writing pairs until one chain ends', text: 'With an odd number of people one chain is longer by one. Count the places, and let each chain run until its last place is filled.', wrong: 'Writes the people two at a time', shows: { notes: [[0, 6], [9, 4], [6, 0]] } },
    { title: 'Joining the chains end to end', text: 'The chains hold the places 0, 2, 4 and 1, 3, 5. They belong into each other like the teeth of a zip, not one behind the other.', wrong: 'Puts one half behind the other', shows: { notes: [[0, 2], [1, 3], [2, 4], [3, 0]] } },
  ],
  questions: [
    { q: 'Why can the order not be read in one single chain?', a: 'Because a note skips its own writer. Its two numbers are two places apart, so walking along the notes you only ever meet every other person. Two walks are needed, one for each half.' },
    { q: 'Is there always only one answer?', a: 'Yes. The second and the first person are fixed by the notes, and each later place follows from the one two before it. Nowhere is there a choice.' },
    { q: 'What about a queue with one person?', a: 'The only note would say 0 and 0. It tells nothing about the number of its writer, so the task begins with two people.' },
    { q: 'Do I need the set of numbers that stand behind?', a: 'You need some way to find the first person. Instead of the set you can add up all numbers in front and take away those behind: the difference is the first number minus the last. That helps only when the last one is known already, as it is for an even number of people.' },
  ],
  related: ['copy-a-list-with-extra-arrows', 'values-in-both-lists'],
}
