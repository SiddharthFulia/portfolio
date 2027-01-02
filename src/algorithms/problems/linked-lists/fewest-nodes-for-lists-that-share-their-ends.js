const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const beads = (n) => `${n} ${n === 1 ? 'bead' : 'beads'}`

/** The curtain for the pictures. Each bead has a colour, the bead below it, and a place: the floor is on the right. */
function curtainOf() {
  const all = [], known = new Map(), rows = []
  return {
    all, known,
    /** Hangs up a thread, from its lowest bead up. Gives the beads it uses and how many of them are new. */
    hang(thread, name) {
      let below = -1
      const used = [], fresh = []
      for (const colour of [...thread].reverse()) {
        const key = `${colour} on ${below + 1}`
        if (!known.has(key)) {
          if (!rows.includes(name)) rows.push(name)
          fresh.push(all.length)
          known.set(key, all.length)
          all.push({ colour, below, pos: [-used.length, rows.indexOf(name)] })
        }
        below = known.get(key)
        used.push(below)
      }
      return { used, fresh, old: used.filter((b) => !fresh.includes(b)) }
    },
    draw(tone = {}, numbers) {
      return { nodes: all.length ? all.map((b) => `${b.colour}`) : [], edges: all.flatMap((b, i) => (b.below < 0 ? [] : [[i, b.below]])), pos: all.map((b) => b.pos), tone, ...(numbers ? { notes: Object.fromEntries(all.map((_, i) => [i, `#${i + 1}`])) } : {}) }
    },
    map(fresh = []) { return { pairs: [...known].map(([key, b]) => [key, b + 1]), tone: { now: [...known].filter(([, b]) => fresh.includes(b)).map(([key]) => key) } } },
  }
}
/** The threads as they are given. Those before number `i` hang already, and it is the turn of this one. */
const given = (threads, i) => ({ rows: threads, left: threads.map((_, t) => t + 1), tone: Object.fromEntries([['gone', (t) => t < i], ['now', (t) => t === i]].map(([name, is]) => [name, threads.flatMap((thread, t) => (is(t) ? thread.map((_, c) => [t, c]) : []))])) })
const CURTAIN = { type: 'graph', directed: true, label: 'the beads, an arrow leads to the one below' }

/** A right answer as a text, and the wrong ones are this text with one place changed. */
const KNOWN = `
function fewestBeads(threads) {
  const known = new Map();
  for (const thread of threads) {
    let below = 0;
    for (let i = thread.length - 1; i >= 0; i--) {
      const bead = below * 2 ** 30 + thread[i];
      if (!known.has(bead)) known.set(bead, known.size + 1);
      below = known.get(bead);
    }
  }
  return known.size;
}
`
const but = (...changes) => changes.reduce((text, [old, now]) => text.split(old).join(now), KNOWN)

export default {
  rank: 9015,
  title: 'Fewest nodes for lists that share their ends',
  known: ['trie of reversed lists', 'hash consing'],
  also: ['count distinct suffixes of lists', 'share common tails of linked lists', 'minimum nodes to store lists with shared suffixes'],
  level: 'medium',
  sections: ['hashing', 'search-trees'],
  parts: { 'linked-lists': 'lists-inside-structures', hashing: 'inside-other-methods', 'search-trees': 'tries' },
  tags: ['linked list', 'trie', 'hash map'],
  topics: ['linked-lists', 'hash-tables', 'tries'],
  about: 'Threads of beads hang from the ceiling. Where two of them end alike, they can be tied together. How many beads do you need?',

  task: [
    'You make a curtain from threads of beads. `threads` holds for each thread the colours of its beads from top to bottom, as numbers.',
    'From each bead the thread leads down to one single bead, or it ends there. But several beads may be tied to the **same** bead below them. So if two threads end with the same colours, one set of beads is enough for this end. A whole thread can also be the end of another one. Then it is only tied to the right bead and needs none of its own.',
    'Everybody who follows a thread from its top has to see exactly its colours. Return the fewest beads that you need for all threads.',
  ],
  call: {
    name: 'fewestBeads',
    takes: { threads: { type: 'int[][]', label: 'Threads, colours from the top', min: 1, max: 1000000000, least: 1, upTo: 10000, most: 8 } },
    gives: 'int',
    valid({ threads }) {
      if (threads.some((t) => t.length === 0)) return 'Each thread needs at least one bead.'
      const all = threads.reduce((sum, t) => sum + t.length, 0)
      if (all > 100000) return `All threads together may have 100,000 beads, and these have ${all}.`
    },
  },
  examples: [
    { in: { threads: [[4, 7, 2, 9], [5, 2, 9], [7, 2, 9], [5, 7, 2]] }, out: 8, why: 'The first thread needs four beads. The second one shares 2 9 and needs one more. The third one is the end of the first. In the last thread 7 2 is at the very bottom, without a 9 below, so all three beads are new.' },
    { in: { threads: [[6, 6, 6], [6, 6], [6, 6, 6]] }, out: 3, why: 'The three beads of the first thread serve all three. The second thread begins at the bead in the middle.' },
    { in: { threads: [[1, 3, 8], [1, 3, 5]] }, out: 6, why: 'The threads begin alike, but that does not help. A bead 3 leads down to one bead only, and here these are different.' },
  ],
  limits: [
    { is: '1 to 10,000 threads', so: 'Comparing each thread with each other one makes 50 million pairs.' },
    { is: '100,000 beads in all threads together', so: 'A single thread of this length has 100,000 ends. Written out they are 5 billion colours.', met: ({ threads }) => threads.reduce((sum, t) => sum + t.length, 0) === 100000 },
    { is: 'Colours from 1 to 1,000,000,000', so: 'A table with a place for each colour is too large. You need a map.' },
  ],
  hints: [
    'When can two beads in different threads be one and the same? It is not enough that they have the same colour.',
    'Begin at the floor. If two threads share a bead, what do you know about everything below it?',
    'Give each bead a number. Then a bead is described by only two numbers, and one of them is the number of another bead. Which ones?',
  ],
  asks: {
    views: { threads: { type: 'grid', look: 'table', label: 'the threads, each from the top to the floor' }, curtain: CURTAIN },
    *steps({ threads }) {
      const curtain = curtainOf()
      yield { say: `${threads.length} ${threads.length === 1 ? 'thread' : 'threads'} with ${beads(threads.reduce((sum, t) => sum + t.length, 0))} in all. Hang them up one by one, with the floor on the right.`, threads: given(threads, -1), curtain: curtain.draw() }
      for (const [i, thread] of threads.entries()) {
        const { used, fresh, old } = curtain.hang(thread, i)
        yield { say: `Thread ${i + 1}, ${thread.join(' ')}: ${!old.length ? `no end is there yet, so it needs ${beads(fresh.length)}.` : !fresh.length ? 'all of it hangs there already. Tie it to its first bead.' : `${thread.slice(-old.length).join(' ')} hangs there already, and ${beads(fresh.length)} more ${fresh.length === 1 ? 'is' : 'are'} needed.`}`, threads: given(threads, i), curtain: curtain.draw({ good: old, now: fresh.length === used.length ? used : fresh }) }
      }
      yield { say: `All threads are there. Return ${curtain.all.length}.`, threads: given(threads, threads.length), curtain: curtain.draw({ good: range(0, curtain.all.length) }) }
    },
  },
  hidden: [
    { name: 'One bead', in: { threads: [[12]] }, breaks: 'A loop that only counts pairs of beads and forgets the one at the floor.' },
    { name: 'The same thread again', in: { threads: [[3, 1, 2], [8], [3, 1, 2]] }, breaks: 'Giving each thread a first bead of its own. The third thread needs nothing new.', catches: ['Gives every thread a bead of its own'] },
    { name: 'Each one is the end of the one before', in: { threads: [[5, 6, 7, 1], [6, 7, 1], [7, 1], [1]] }, breaks: 'Counting a thread that is used up inside another one. All four fit into the first.', catches: ['Gives every thread a bead of its own', 'Shares equal beginnings'] },
    { name: 'Alike only in the middle', in: { threads: [[1, 8, 9, 2], [3, 8, 9, 4]] }, breaks: 'Sharing 8 and 9. They lead to different beads at the bottom, so they cannot be the same.', catches: ['Looks only at the colour of the next bead'] },
    { name: 'Alike, but one goes on', in: { threads: [[4, 2], [4, 2, 6], [2, 2]] }, breaks: 'Sharing 4 2 with a thread in which a 6 follows. Below the 2 there is nothing in one and a bead in the other.', catches: ['Shares equal beginnings'] },
    { name: 'The partner is not the neighbour', in: { threads: [[2, 5, 9], [3, 4], [7, 5, 9], [8, 4]] }, breaks: 'Comparing a thread only with the one before it. The first and the third belong together, and the second and the fourth.', catches: ['Compares only with the thread before'] },
    { name: 'One on eleven, eleven on one', in: { threads: [[1, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41], [11, 41]] }, breaks: 'Writing two numbers side by side as one. Colour 1 on bead 11 and colour 11 on bead 1 would both be 111.', catches: ['Writes two numbers side by side as one'] },
    { name: 'A thousand beads by chance', size: 1000, make: 'random', breaks: 'Any slip in a curtain in which ends of every length are shared.', catches: ['Shares equal beginnings', 'Compares only with the thread before'] },
    { name: 'Largest size, one long thread', size: 100000, make: 'worst', want: ({ threads }) => threads[0].length, breaks: 'Writing out every end of the thread. These are 100,000 ends with 50,000 colours on average.', catches: ['write-out-every-end'] },
    { name: 'Largest size, two that differ at the top', size: 100000, make(r, n) {
      const half = Math.max(2, n >> 1), same = r.ints(half - 1, 1, 1000000000)
      return { threads: [[1, ...same], [1000000000, ...same]] }
    }, want: ({ threads }) => threads[0].length + 1, breaks: 'Writing out the ends, and only to find that 49,999 of 50,000 are there already.', catches: ['write-out-every-end', 'Shares equal beginnings'] },
    { name: 'Largest size, ten thousand threads', size: 100000, make: 'random', breaks: 'Comparing every two threads. Most ends occur very often, because there are only three colours.', catches: ['Looks only at the colour of the next bead', 'Writes two numbers side by side as one'] },
  ],
  random(r, n = r.int(1, 14)) {
    const many = n > 14, threads = []
    for (let left = n; left > 0;) {
      const size = Math.min(left, many ? 10 : r.int(1, 5)), old = threads.length && r.chance(0.6) ? r.pick(threads) : [], keep = r.int(0, Math.min(size, old.length))
      threads.push([...r.list(size - keep, () => r.pick(many ? [1, 2, 12] : [1, 2, 3])), ...old.slice(old.length - keep)])
      left -= size
    }
    return { threads }
  },
  worst: (n) => ({ threads: [range(0, n).map((i) => 1 + ((i * 7) % 11))] }),

  approaches: [
    {
      id: 'write-out-every-end',
      name: 'Write out every end and count the different ones',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'For n beads in all threads: a thread of 100,000 beads has as many ends, with 50,000 colours on average. To write them down takes 5 billion numbers.',
      idea: [
        'What hangs below a bead, together with its own colour, is one **end** of a thread. Two beads can be the same if and only if their ends are alike, all the way to the floor.',
        'So go to each bead of each thread, take the colours from there to the floor and put them into a set. The set keeps equal ends once. Its size is the number of beads.',
      ],
      right: 'One bead shows exactly one end to somebody who follows it down. So different ends need different beads, and fewer is not possible. One bead for each end is also enough: below it hangs the bead of the end that is shorter by one.',
      use: 'For short threads, such as words. There it is two lines of code.',
      views: { curtain: CURTAIN, ends: { type: 'set', label: 'the different ends' } },
      *steps({ threads }) {
        const curtain = curtainOf(), ends = new Set()
        const set = (fresh = []) => ({ cells: [...ends], tone: { now: fresh } })
        yield { at: 'begin', say: 'A set for the ends. Nothing hangs there yet, and the floor will be on the right.', curtain: curtain.draw(), ends: set() }
        for (const [i, thread] of threads.entries()) {
          const own = thread.map((_, j) => thread.slice(j).join(' ')), fresh = own.filter((e) => !ends.has(e)), hung = curtain.hang(thread, i)
          own.forEach((e) => ends.add(e))
          yield { at: 'end', say: `Thread ${i + 1} has ${own.length} ${own.length === 1 ? 'end' : 'ends'}, from ${own[0]}${own.length > 1 ? ` to ${own[own.length - 1]}` : ''}. ${fresh.length === own.length ? 'All are new' : fresh.length ? `New ${fresh.length === 1 ? 'is' : 'are'} ${fresh.join(' and ')}` : 'None of them is new'}.`, vars: { ends: ends.size }, curtain: curtain.draw({ now: hung.fresh, good: hung.old }), ends: set(fresh) }
        }
        yield { at: 'count', say: `The set has ${ends.size} different ends, so ${beads(ends.size)} ${ends.size === 1 ? 'is' : 'are'} enough.`, vars: { ends: ends.size }, curtain: curtain.draw(), ends: set() }
        return ends.size
      },
      code: {
        python: `
def fewest_beads(threads):
    ends = set()                               #@ begin
    for thread in threads:
        for i in range(len(thread)):
            ends.add(tuple(thread[i:]))        #@ end
    return len(ends)                           #@ count
`,
        js: `
function fewestBeads(threads) {
  const ends = new Set();                      //@ begin
  for (const thread of threads) {
    for (let i = 0; i < thread.length; i++) {
      ends.add(thread.slice(i).join(' '));     //@ end
    }
  }
  return ends.size;                            //@ count
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBeads(int[][] threads) {
    Set<String> ends = new HashSet<>();        //@ begin
    for (int[] thread : threads) {
      for (int i = 0; i < thread.length; i++) {
        int[] end = Arrays.copyOfRange(thread, i, thread.length);   //@ end
        ends.add(Arrays.toString(end));        //@ end
      }
    }
    return ends.size();                        //@ count
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

int fewestBeads(vector<vector<int>>& threads) {
  set<vector<int>> ends;                       //@ begin
  for (auto& thread : threads) {
    for (size_t i = 0; i < thread.size(); i++) {
      ends.insert(vector<int>(thread.begin() + i, thread.end()));   //@ end
    }
  }
  return ends.size();                          //@ count
}
`,
      },
    },
    {
      id: 'colour-and-the-bead-below',
      name: 'Know a bead by its colour and the bead below it',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n beads in all threads: each one is looked up once in a map, with a key of two numbers. That is 100,000 looks.',
      idea: [
        'The colours to the floor need not be written out. If the bead below is known already, its **number** stands for everything that hangs there. So a bead is described by two numbers: its colour and the number of the bead below.',
        'Go through each thread from the floor to the top. Keep the number of the bead `below`, with 0 for the floor. Ask a map for the pair of colour and `below`. If it is there, go on with this bead. If not, make a new bead with the next number.',
      ],
      right: 'Two beads get the same number if they have the same colour and the same bead below. Seen from the floor up, that means the same colours all the way down, because the one below was found by the same rule. So each end gets exactly one number, and the last number given is the number of beads.',
      use: 'To store many lists, words or trees that have equal parts. Seen from the floor the beads form a tree of colours, and the map holds all its branches at once.',
      views: { curtain: CURTAIN, known: { type: 'map', label: 'colour on bead below, and its number' } },
      *steps({ threads }) {
        const curtain = curtainOf()
        yield { at: 'begin', say: 'An empty map. The floor has the number 0, and the beads get the numbers 1, 2, 3 and so on.', curtain: curtain.draw({}, true), known: curtain.map() }
        for (const [i, thread] of threads.entries()) {
          const { used, fresh, old } = curtain.hang(thread, i), names = (list) => list.map((b) => `#${b + 1}`).join(', ')
          const up = [...thread].reverse()
          yield {
            at: ['floor', ...(fresh.length ? ['make'] : []), 'step'],
            say: `Thread ${i + 1} from the floor up: ${up.join(', ')}. ${old.length ? `${old.length === used.length ? 'All are known' : `Known ${old.length === 1 ? 'is' : 'are'}`}: ${names(old)}.` : 'Nothing is known.'}${fresh.length ? ` New ${fresh.length === 1 ? 'is' : 'are'} ${names(fresh)}.` : ''}`,
            vars: { beads: curtain.all.length }, curtain: curtain.draw({ now: fresh, good: old }, true), known: curtain.map(fresh),
          }
        }
        yield { at: 'count', say: `The map has ${curtain.all.length} ${curtain.all.length === 1 ? 'entry' : 'entries'}, one for each bead.`, vars: { beads: curtain.all.length }, curtain: curtain.draw({}, true), known: curtain.map() }
        return curtain.all.length
      },
      code: {
        python: `
def fewest_beads(threads):
    known = {}                                 #@ begin
    for thread in threads:
        below = 0                              #@ floor
        for colour in reversed(thread):
            bead = (colour, below)
            if bead not in known:
                known[bead] = len(known) + 1   #@ make
            below = known[bead]                #@ step
    return len(known)                          #@ count
`,
        js: `
function fewestBeads(threads) {
  const known = new Map();                     //@ begin
  for (const thread of threads) {
    let below = 0;                             //@ floor
    for (let i = thread.length - 1; i >= 0; i--) {
      const bead = below * 2 ** 30 + thread[i];
      if (!known.has(bead)) {
        known.set(bead, known.size + 1);       //@ make
      }
      below = known.get(bead);                 //@ step
    }
  }
  return known.size;                           //@ count
}
`,
        java: `
import java.util.*;

class Solution {
  static int fewestBeads(int[][] threads) {
    Map<Long, Integer> known = new HashMap<>();   //@ begin
    for (int[] thread : threads) {
      int below = 0;                           //@ floor
      for (int i = thread.length - 1; i >= 0; i--) {
        long bead = ((long) below << 30) + thread[i];
        if (!known.containsKey(bead)) {
          known.put(bead, known.size() + 1);   //@ make
        }
        below = known.get(bead);               //@ step
      }
    }
    return known.size();                       //@ count
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

int fewestBeads(vector<vector<int>>& threads) {
  unordered_map<long long, int> known;         //@ begin
  for (auto& thread : threads) {
    int below = 0;                             //@ floor
    for (int i = (int)thread.size() - 1; i >= 0; i--) {
      long long bead = ((long long)below << 30) + thread[i];
      if (!known.count(bead)) {
        int number = known.size() + 1;
        known[bead] = number;                  //@ make
      }
      below = known[bead];                     //@ step
    }
  }
  return known.size();                         //@ count
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Shares equal beginnings', js: but(['for (let i = thread.length - 1; i >= 0; i--) {', 'for (let i = 0; i < thread.length; i++) {']) },
    { name: 'Looks only at the colour of the next bead', js: but(['below = known.get(bead);', 'below = thread[i];']) },
    { name: 'Gives every thread a bead of its own', js: but(['if (!known.has(bead))', 'if (i === 0) known.set(-known.size - 1, 0);\n      else if (!known.has(bead))'], ['below = known.get(bead);', 'below = known.get(bead) ?? 0;']) },
    { name: 'Compares only with the thread before', js: `
function fewestBeads(threads) {
  let beads = 0, last = [];
  for (const thread of threads) {
    let same = 0;
    while (same < thread.length && same < last.length && thread[thread.length - 1 - same] === last[last.length - 1 - same]) same++;
    beads += thread.length - same;
    last = thread;
  }
  return beads;
}
` },
    { name: 'Writes two numbers side by side as one', js: but(['below * 2 ** 30 + thread[i]', "'' + thread[i] + below"]) },
  ],
  mistakes: [
    { title: 'Sharing from the wrong side', text: 'Words are often stored in a tree that shares their beginnings. Here the arrows lead down, so only ends can be shared. A bead cannot lead to two different beads.', wrong: 'Shares equal beginnings', shows: { threads: [[4, 1, 5], [4, 1, 7]] } },
    { title: 'Looking only one bead ahead', text: 'Two beads with the same colour and the same colour below need not be the same. What comes after that can differ. The number of the bead below knows the whole rest, its colour does not.', wrong: 'Looks only at the colour of the next bead', shows: { threads: [[3, 6, 1], [3, 6, 2]] } },
    { title: 'Comparing only neighbours', text: 'The thread that ends in the same way can hang anywhere in the curtain. Comparing neighbours works only after the threads have been sorted by their colours from the floor up.', wrong: 'Compares only with the thread before', shows: { threads: [[1, 5], [4], [2, 5]] } },
    { title: 'A key that stands for two beads', text: 'If the colour and the number of the bead are written one behind the other, 1 and 23 look like 12 and 3. Put a sign between them, use a pair, or keep a fixed number of bits for one of the two.' },
  ],
  questions: [
    { q: 'How do I also build the lists?', a: 'Keep the bead itself in the map instead of its number: a node with a colour and an arrow to the one below. The last bead you come to in a thread is the head of its list. Two threads that end alike then really share these nodes.' },
    { q: 'What can go wrong if lists share nodes?', a: 'Whoever changes a node changes it for all lists that run through it. So shared nodes should never be changed. Languages in which lists cannot be changed share their ends all the time, and nobody notices.' },
    { q: 'Is it possible without a map?', a: 'Yes. Sort the threads by their colours from the floor up. Then those with the longest common end stand side by side, and each thread needs as many new beads as it does not share with the one before it. Sorting takes longer than the map.' },
  ],
  related: ['where-two-lists-join', 'word-store-as-a-tree-of-letters'],
}
