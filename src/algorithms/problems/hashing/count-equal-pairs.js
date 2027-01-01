const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

// The guests on a circle, equal shirts side by side, so that the lines of two groups never cross.
const circle = (shirts) => {
  const n = shirts.length, order = range(0, n).sort((a, b) => shirts[a] - shirts[b] || a - b), pos = []
  order.forEach((guest, i) => { const a = (2 * Math.PI * i) / n - 2.4; pos[guest] = [1.5 * Math.cos(a), Math.sin(a)] })
  return pos
}
const linesAmong = (guests) => guests.flatMap((a, i) => guests.slice(i + 1).map((b) => [a, b]))

export default {
  rank: 679,
  title: 'Count equal pairs',
  known: ['handshake problem'],
  also: ['number of good pairs', 'count pairs of equal elements', 'count identical pairs'],
  level: 'easy',
  sections: ['arrays'],
  tags: ['hash map', 'counting'],
  topics: ['hash-tables'],
  about: 'Count how many pairs of places in a list hold the same value, told as handshakes between guests.',

  task: [
    'At a club evening each guest wears a shirt with a number on it. `shirts` lists these numbers in the order in which the guests came.',
    'Everybody shakes hands once with each guest who wears the same number, and with nobody else. Return how many handshakes there are. A handshake between two guests counts once, not once for each of them.',
  ],
  call: {
    name: 'handshakes',
    takes: { shirts: { type: 'int[]', label: 'Shirt numbers', min: 0, max: 1000000, least: 1, upTo: 100000, most: 9 } },
    gives: 'long',
  },
  examples: [
    { in: { shirts: [7, 4, 7, 9, 7, 4, 7] }, out: 7, why: 'The four guests with the 7 shake hands 6 times, the two with the 4 once. The 9 has nobody to greet.' },
    { in: { shirts: [12, 12, 12] }, out: 3, why: 'First with second, first with third, second with third.' },
    { in: { shirts: [6, 3, 1, 8, 2] }, out: 0, why: 'All numbers are different, so nobody shakes hands.' },
    { in: { shirts: [2, 5, 2, 5, 2, 5] }, out: 6, why: 'Two groups of three guests, and each group has 3 handshakes.' },
  ],
  limits: [
    { is: '1 to 100,000 guests', so: 'If all wear the same number, there are 4,999,950,000 handshakes. That is too many for 32 bits, and far too many to go through one by one.' },
    { is: 'Shirt numbers between 0 and 1,000,000', so: 'The size of a number does not matter. The only question is whether two are equal.' },
  ],
  hints: [
    'Think of the evening as it happens. A guest with a 7 comes in, and three others with a 7 are in the room. How many handshakes does that add?',
    'So a newcomer only needs one number: how many equal shirts are there already. Where can you keep it, so that nobody has to walk through the room and look?',
  ],
  asks: {
    views: { shirts: { type: 'row', label: 'shirts' }, room: { type: 'graph', label: 'the guests, a line for each handshake' } },
    *steps({ shirts }) {
      const pos = circle(shirts), four = [1, 5], seven = [0, 2, 4, 6]
      const draw = (say, tone, edges, vars = {}) => ({ say, vars, shirts: { cells: shirts, tone }, room: { nodes: shirts, pos, edges, tone, paths: { good: edges } } })
      yield draw('Seven guests come to the club. The list says which number each of them wears.', {}, [])
      yield draw('Two guests wear the 4. They shake hands, and that is one handshake.', { good: four }, linesAmong(four))
      yield draw('The 4 and the 9 are different numbers. These two do not shake hands.', { bad: [1, 3] }, linesAmong(four))
      yield draw('Four guests wear the 7. Each of them greets the three others.', { good: seven }, [...linesAmong(four), ...linesAmong(seven)])
      yield draw('4 guests with 3 greetings each sound like 12. But every handshake belongs to two guests, so there are 6 lines.', { good: seven }, [...linesAmong(four), ...linesAmong(seven)])
      yield draw('Asked for is the number of all handshakes: 1 + 6 = 7.', { good: [...four, ...seven] }, [...linesAmong(four), ...linesAmong(seven)], { answer: 7 })
    },
  },
  cases: [
    { name: 'A single guest', in: { shirts: [5] } },
    { name: 'Two equal guests', in: { shirts: [3, 3] } },
    { name: 'All the same', in: { shirts: [8, 8, 8, 8, 8] } },
    { name: 'Equal ones side by side', in: { shirts: [1, 1, 2, 2, 3, 3] } },
    { name: 'Equal ones far apart', in: { shirts: [6, 1, 2, 3, 4, 6] } },
    { name: 'The number 0', in: { shirts: [0, 5, 0, 0] } },
    { name: 'The largest number', in: { shirts: [1000000, 999999, 1000000] } },
  ],
  large: [1000, 100000],
  random: (r, n = r.int(1, 9)) => ({ shirts: r.ints(n, 1, n > 9 ? Math.max(6, n >> 3) : r.int(2, 5)) }),
  worst: (n) => ({ shirts: Array(n).fill(11) }),

  approaches: [
    {
      id: 'every-two-guests',
      name: 'Look at every two guests',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each guest is compared with everyone who came later. That makes n · (n − 1) / 2 comparisons, and only the counter is stored.',
      idea: 'Take the first guest and compare the shirt with that of each guest who came later. Then take the second guest, and so on. Count each time the two numbers are equal.',
      right: 'The other guest is always one who came later. So each two guests are compared once, and a handshake cannot be counted again from the other side.',
      use: 'For a few thousand values. Nothing has to be stored, so it is also a good check for the others.',
      views: { shirts: { type: 'row', label: 'shirts' } },
      *steps({ shirts }) {
        let hands = 0
        yield { at: 'begin', say: 'No handshake is counted yet.', vars: { hands }, shirts: { cells: shirts } }
        for (let i = 0; i < shirts.length; i++) {
          for (let j = i + 1; j < shirts.length; j++) {
            const same = shirts[i] === shirts[j]
            if (same) hands++
            yield { at: same ? ['look', 'hit'] : 'look', say: same ? `Guests ${i} and ${j} both wear the ${shirts[i]}. Handshake number ${hands}.` : `Guest ${i} wears the ${shirts[i]}, guest ${j} the ${shirts[j]}. They do not greet each other.`, vars: { hands, i, j }, shirts: { cells: shirts, at: { i, j }, tone: { gone: range(0, i), ...(same ? { good: [i, j] } : { now: [i], bad: [j] }) } } }
          }
        }
        yield { at: 'end', say: `Every two guests have been compared. That makes ${count(hands, 'handshake')}.`, vars: { hands }, shirts: { cells: shirts, tone: { gone: range(0, shirts.length) } } }
        return hands
      },
      code: {
        python: `
def handshakes(shirts):
    hands = 0                                #@ begin
    for i in range(len(shirts)):
        for j in range(i + 1, len(shirts)):
            if shirts[i] == shirts[j]:       #@ look
                hands += 1                   #@ hit
    return hands                             #@ end
`,
        js: `
function handshakes(shirts) {
  let hands = 0;                                 //@ begin
  for (let i = 0; i < shirts.length; i++) {
    for (let j = i + 1; j < shirts.length; j++) {
      if (shirts[i] === shirts[j]) {             //@ look
        hands++;                                 //@ hit
      }
    }
  }
  return hands;                                  //@ end
}
`,
        java: `
class Solution {
  static long handshakes(int[] shirts) {
    long hands = 0;                              //@ begin
    for (int i = 0; i < shirts.length; i++) {
      for (int j = i + 1; j < shirts.length; j++) {
        if (shirts[i] == shirts[j]) {            //@ look
          hands++;                               //@ hit
        }
      }
    }
    return hands;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long handshakes(const vector<int>& shirts) {
  int n = shirts.size();
  long long hands = 0;                           //@ begin
  for (int i = 0; i < n; i++) {
    for (int j = i + 1; j < n; j++) {
      if (shirts[i] == shirts[j]) {              //@ look
        hands++;                                 //@ hit
      }
    }
  }
  return hands;                                  //@ end
}
`,
      },
    },
    {
      id: 'whole-groups',
      name: 'Count each group, then work it out',
      time: 'O(n)', space: 'O(n)',
      cost: 'One note in the map for each guest, then one small calculation for each different number. If all numbers are different, the map has n entries.',
      idea: [
        'First count how many guests wear each number. The guests with one number form a group, and groups have nothing to do with each other.',
        'In a group of c guests each one greets the c − 1 others. That is c · (c − 1) greetings. Every handshake is in there twice, once from each side, so take half of it.',
        'Mind the surprise: a group twice as large has about four times as many handshakes. 10 guests in the same shirt shake hands 45 times, 20 guests 190 times.',
      ],
      right: 'A handshake needs two guests of the same group, so adding up the groups misses nothing. Inside a group every two guests shake hands, and there are c · (c − 1) / 2 ways to choose two of c.',
      use: 'When the counts are known already, or when all values are there before you begin.',
      views: { room: { type: 'graph', label: 'the guests, a line for each handshake' }, many: { type: 'map', label: 'many: number → how many wear it' } },
      *steps({ shirts }) {
        const many = new Map(), pos = circle(shirts), n = shirts.length
        let hands = 0
        const lines = []
        yield { at: 'begin', say: 'First count only. How many guests wear each number?', vars: {}, room: { nodes: shirts, pos, edges: [] }, many: { pairs: many } }
        for (const [i, shirt] of shirts.entries()) {
          many.set(shirt, (many.get(shirt) ?? 0) + 1)
          yield { at: 'sort', say: many.get(shirt) === 1 ? `Guest ${i} wears the ${shirt}. That is a new group.` : `Guest ${i} wears the ${shirt} too. This group has ${many.get(shirt)} guests now.`, vars: {}, room: { nodes: shirts, pos, edges: [], tone: { now: [i], kept: range(0, i) } }, many: { pairs: many, tone: { now: [shirt] } } }
        }
        for (const [shirt, c] of many) {
          const group = range(0, n).filter((i) => shirts[i] === shirt), fresh = linesAmong(group)
          lines.push(...fresh)
          hands += fresh.length
          yield { at: 'group', say: c === 1 ? `Only one guest wears the ${shirt}: 1 · 0 / 2 = 0 handshakes.` : `${c} guests wear the ${shirt}, each greets ${c - 1}. ${c} · ${c - 1} / 2 = ${count(fresh.length, 'handshake')}.`, vars: { hands, c }, room: { nodes: shirts, pos, edges: [...lines], tone: { [c === 1 ? 'now' : 'good']: group }, paths: { good: fresh } }, many: { pairs: many, tone: { [c === 1 ? 'now' : 'good']: [shirt] } } }
        }
        yield { at: 'end', say: `All groups are added up. That makes ${count(hands, 'handshake')}.`, vars: { hands }, room: { nodes: shirts, pos, edges: lines }, many: { pairs: many } }
        return hands
      },
      code: {
        python: `
def handshakes(shirts):
    many = {}                                    #@ begin
    for shirt in shirts:
        many[shirt] = many.get(shirt, 0) + 1     #@ sort
    hands = 0
    for c in many.values():
        hands += c * (c - 1) // 2                #@ group
    return hands                                 #@ end
`,
        js: `
function handshakes(shirts) {
  const many = new Map();                        //@ begin
  for (const shirt of shirts) {
    many.set(shirt, (many.get(shirt) ?? 0) + 1); //@ sort
  }
  let hands = 0;
  for (const c of many.values()) {
    hands += c * (c - 1) / 2;                    //@ group
  }
  return hands;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long handshakes(int[] shirts) {
    Map<Integer, Long> many = new HashMap<>();   //@ begin
    for (int shirt : shirts) {
      many.merge(shirt, 1L, Long::sum);          //@ sort
    }
    long hands = 0;
    for (long c : many.values()) {
      hands += c * (c - 1) / 2;                  //@ group
    }
    return hands;                                //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long handshakes(const vector<int>& shirts) {
  unordered_map<int, long long> many;            //@ begin
  for (int shirt : shirts) {
    many[shirt]++;                               //@ sort
  }
  long long hands = 0;
  for (auto& [shirt, c] : many) {
    hands += c * (c - 1) / 2;                    //@ group
  }
  return hands;                                  //@ end
}
`,
      },
    },
    {
      id: 'greet-on-arrival',
      name: 'Let each newcomer greet the equal ones',
      time: 'O(n)', space: 'O(n)',
      cost: 'One lookup and one note for each guest. The handshakes are never made one by one, only their number is added.',
      idea: [
        'Every handshake has one guest who came later. So give it to that guest, and let the evening run: the guests come in one after the other.',
        'A newcomer shakes hands with all who wear the same number and are already there. How many these are stands in a map. Add this number, then raise the count by one, because the newcomer now belongs to them.',
      ],
      right: 'Two guests with the same number are never both the later one. So their handshake is added exactly once, at the moment the second of them comes in. At that moment the map holds all equal guests who came before, and nobody else.',
      use: 'The usual way. It needs no formula, one walk is enough, and the count is right after each guest, also when more keep coming.',
      views: { shirts: { type: 'row', label: 'shirts, in the order of arrival' }, room: { type: 'graph', label: 'the room, a line for each handshake' }, here: { type: 'map', label: 'here: number → how many are in the room' } },
      *steps({ shirts }) {
        const here = new Map(), pos = circle(shirts), lines = [], n = shirts.length
        let hands = 0
        yield { at: 'begin', say: 'The room is empty and nobody has shaken hands. All guests are still outside.', vars: { hands }, shirts: { cells: shirts }, room: { nodes: shirts, pos, edges: [], tone: { gone: range(0, n) } }, here: { pairs: here } }
        for (const [i, shirt] of shirts.entries()) {
          const friends = range(0, i).filter((j) => shirts[j] === shirt), fresh = friends.map((j) => [j, i]), c = friends.length
          hands += c
          lines.push(...fresh)
          here.set(shirt, c + 1)
          yield {
            at: ['greet', 'note'],
            say: c ? `A guest with the ${shirt} comes in. ${c === 1 ? 'One other is' : `${c} others are`} here: ${count(c, 'more handshake')}. Now ${c + 1} wear the ${shirt}.` : `A guest with the ${shirt} comes in and finds no other ${shirt}. Nobody to greet, but noted for those who come later.`,
            vars: { hands, shirt }, shirts: { cells: shirts, at: { i }, tone: { now: [i], good: friends } }, room: { nodes: shirts, pos, edges: [...lines], tone: { now: [i], good: friends, gone: range(i + 1, n) }, paths: { good: fresh } }, here: { pairs: here, tone: { [c ? 'good' : 'now']: [shirt] } },
          }
        }
        yield { at: 'end', say: `Everybody is here. ${count(hands, 'handshake')} in all, one for each line.`, vars: { hands }, shirts: { cells: shirts }, room: { nodes: shirts, pos, edges: lines }, here: { pairs: here } }
        return hands
      },
      code: {
        python: `
def handshakes(shirts):
    here = {}                               #@ begin
    hands = 0                               #@ begin
    for shirt in shirts:
        hands += here.get(shirt, 0)         #@ greet
        here[shirt] = here.get(shirt, 0) + 1   #@ note
    return hands                            #@ end
`,
        js: `
function handshakes(shirts) {
  const here = new Map();                   //@ begin
  let hands = 0;                            //@ begin
  for (const shirt of shirts) {
    const equal = here.get(shirt) ?? 0;     //@ greet
    hands += equal;                         //@ greet
    here.set(shirt, equal + 1);             //@ note
  }
  return hands;                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long handshakes(int[] shirts) {
    Map<Integer, Integer> here = new HashMap<>();   //@ begin
    long hands = 0;                         //@ begin
    for (int shirt : shirts) {
      int equal = here.getOrDefault(shirt, 0);   //@ greet
      hands += equal;                       //@ greet
      here.put(shirt, equal + 1);           //@ note
    }
    return hands;                           //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <vector>
using namespace std;

long long handshakes(const vector<int>& shirts) {
  unordered_map<int, int> here;             //@ begin
  long long hands = 0;                      //@ begin
  for (int shirt : shirts) {
    int& equal = here[shirt];               //@ greet
    hands += equal;                         //@ greet
    equal++;                                //@ note
  }
  return hands;                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds one handshake for a newcomer, however many are there',
      js: `
function handshakes(shirts) {
  const here = new Set();
  let hands = 0;
  for (const shirt of shirts) {
    if (here.has(shirt)) hands++;
    here.add(shirt);
  }
  return hands;
}
`,
    },
    {
      name: 'Counts each handshake from both sides',
      js: `
function handshakes(shirts) {
  const many = new Map();
  for (const shirt of shirts) many.set(shirt, (many.get(shirt) ?? 0) + 1);
  let hands = 0;
  for (const c of many.values()) hands += c * (c - 1);
  return hands;
}
`,
    },
    {
      name: 'Counts the numbers that are worn more than once',
      js: `
function handshakes(shirts) {
  const many = new Map();
  for (const shirt of shirts) many.set(shirt, (many.get(shirt) ?? 0) + 1);
  return [...many.values()].filter((c) => c > 1).length;
}
`,
    },
    {
      name: 'Compares only guests who came directly one after the other',
      js: `
function handshakes(shirts) {
  let hands = 0;
  for (let i = 1; i < shirts.length; i++) if (shirts[i] === shirts[i - 1]) hands++;
  return hands;
}
`,
    },
  ],
  mistakes: [
    { title: 'One handshake for each newcomer', text: 'The third guest with a 7 greets two others, the fourth three. A set can only say that somebody is there. The number of them is needed, so take a map that counts.', wrong: 'Adds one handshake for a newcomer, however many are there', shows: { shirts: [7, 7, 7] } },
    { title: 'Counting from both sides', text: 'c guests with c − 1 greetings each make c · (c − 1). In there each handshake stands twice. Divide by 2.', wrong: 'Counts each handshake from both sides', shows: { shirts: [4, 4] } },
    { title: 'Counting groups, not pairs', text: 'Four equal numbers are one group, but six pairs. The question is about the pairs.', wrong: 'Counts the numbers that are worn more than once', shows: { shirts: [2, 2, 2] } },
    { title: 'Noting the newcomer too early', text: 'If the count goes up before it is added, every guest shakes his own hand once. For n guests the answer is n too large.' },
    { title: 'Working it out in 32 bits', text: 'With 100,000 equal guests, c · (c − 1) is nearly 10 billion. In Java and C++ an `int` runs over before the division by 2 can help. Let c be a 64-bit number.' },
  ],
  questions: [
    { q: 'Why do both quick ways give the same number?', a: 'In a group of four the newcomers add 0, then 1, then 2, then 3. That is 6, and 4 · 3 / 2 is 6 as well. The formula is the short form of 0 + 1 + 2 + … + (c − 1).' },
    { q: 'Can I sort the list instead of using a map?', a: 'Yes. After sorting, equal values stand side by side, and the length of each run is the c of the formula. That takes O(n log n) steps, and no map.' },
    { q: 'How do I count groups of three equal values?', a: 'With a formula it is c · (c − 1) · (c − 2) / 6. In one walk, a newcomer who finds m equal ones closes a trio with every two of them, so add m · (m − 1) / 2.' },
    { q: 'What if “fits” means something else than “is equal”?', a: 'Often you can turn it into “is equal”. Give each entry a key, such as its remainder or its sorted letters, so that two entries fit exactly when their keys are the same. Then count equal keys as here.' },
  ],
  related: ['does-a-value-occur-twice', 'count-pairs-with-given-difference', 'sort-by-how-often-values-occur'],
}
