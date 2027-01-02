const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const shotsSaid = (list) => `${list.length === 1 ? 'shot' : 'shots'} ${words(list)}`
// The shots as bars, each in a row of its own, with their number
const wall = (shots, tone = {}) => ({ bars: shots.map(([left, right], i) => [left, right, String(i)]), row: shots.map((_, i) => i), tone })
const table = (shots, size, tone = {}) => ({ rows: [shots.map(([left]) => Math.floor(left / size)), shots.map(([, right]) => right)], top: range(0, shots.length), left: ['section', 'right'], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.flatMap((i) => [[0, i], [1, i]])])) })
// How far both edges of the frame move in this order, from one shot to the next
const moves = (shots, order) => order.slice(1).reduce((way, i, k) => way + Math.abs(shots[i][0] - shots[order[k]][0]) + Math.abs(shots[i][1] - shots[order[k]][1]), 0)

// Sorting by section and right edge once more, with one slip in it
const slip = ({ section = 'Math.floor(shots[i][0] / size)', rising = 'sa % 2 === 0', inside = 'shots[a][1] - shots[b][1]' }) => `
function orderShots(size, shots) {
  const section = (i) => ${section};
  return shots.map((_, i) => i).sort((a, b) => {
    const sa = section(a), sb = section(b);
    if (sa !== sb) return sa - sb;
    return ${rising} ? ${inside} : -(${inside});
  });
}
`

export default {
  rank: 29010,
  title: 'Order the ranges by blocks',
  known: ["Mo's algorithm"],
  also: ['sort order of Mo', 'odd even trick for Mo', 'square root ordering of queries', 'zigzag query order'],
  level: 'easy',
  sections: ['sorting'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['offline queries', 'square root blocks', 'sorting'],
  topics: ['sorting'],
  about: 'Sort ranges by the block in which they begin, and inside a block by their end: rising in one block, falling in the next, and so on.',

  task: [
    'A painting on a wall is many metres long. A camera films parts of it through a frame whose left and right edge are moved by two motors. `shots[i] = [left, right]` says at which metre the two edges stand for shot `i`.',
    'To spare the motors, the shots are put into another order. The wall is divided into sections of `size` metres. Section 0 has the metres 0 to `size - 1`, section 1 the next `size` metres, and so on. First come the shots whose **left** edge lies in section 0, then those of section 1, and so on.',
    'Inside sections 0, 2, 4 … the shots are sorted by their right edge from small to large, inside sections 1, 3, 5 … from large to small. Shots that agree in both keep the order of the list. Return the numbers of the shots in the new order, counted from 0.',
  ],
  call: {
    name: 'orderShots',
    takes: {
      size: { type: 'int', label: 'Metres in a section', min: 1, max: 1000000000 },
      shots: { type: 'int[][]', label: 'Shots: [left, right]', min: 0, max: 1000000000, least: 1, upTo: 200000, most: 7 },
    },
    gives: 'int[]',
    valid({ shots }) {
      for (const s of shots) {
        if (s.length !== 2) return 'Shots: each one needs two metres, for the left and the right edge.'
        if (s[0] > s[1]) return `Shots: the left edge ${s[0]} cannot stand to the right of ${s[1]}.`
      }
    },
  },
  examples: [
    { in: { size: 4, shots: [[5, 9], [1, 11], [6, 14], [2, 3], [9, 10], [4, 9]] }, out: [3, 1, 2, 0, 5, 4], why: 'Shots 1 and 3 begin in section 0, and 3 ends further left. In section 1 the right edges fall: 14, 9, 9. Shots 0 and 5 both end at 9, so 0 stays in front. Shot 4 is alone in section 2.' },
    { in: { size: 10, shots: [[7, 8], [0, 9], [3, 5]] }, out: [2, 0, 1], why: 'All three begin in section 0. So only the right edges count, and they rise: 5, 8, 9.' },
  ],
  limits: [
    { is: '1 to 200,000 shots', so: 'Looking for the next shot among all others each time takes up to 20 billion looks.' },
    { is: 'Metres from 0 to 1,000,000,000', so: 'There can be far more sections than shots, and most of them are empty.' },
    { is: 'Sections of 1 to 1,000,000,000 metres', so: 'Every shot can have a section of its own, or all share one.' },
  ],
  hints: [
    'In which section does metre 23 lie, if a section has 10 metres? One division tells you.',
    'Take two shots. When does the first one have to come before the second? Look at the sections first, and only if these are equal at the right edges.',
    'To turn the direction in every other section, compare the other way round there. What happens to two equal shots then?',
  ],
  asks: {
    views: { wall: { type: 'intervals', label: 'shots along the wall' }, table: { type: 'grid', look: 'table', label: 'section of the left edge, right edge' }, order: { type: 'row', label: 'new order' } },
    *steps({ size, shots }) {
      const section = (i) => Math.floor(shots[i][0] / size), all = range(0, shots.length), order = [], used = [...new Set(all.map(section))].sort((a, b) => a - b)
      yield { say: `${shots.length} shots, and sections of ${size} metres. Metres 0 to ${size - 1} are section 0, metres ${size} to ${2 * size - 1} are section 1.`, wall: wall(shots), table: table(shots, size), order: { cells: [] } }
      for (const s of used.slice(0, 5)) {
        const here = all.filter((i) => section(i) === s).sort((a, b) => (s % 2 ? shots[b][1] - shots[a][1] : shots[a][1] - shots[b][1]))
        order.push(...here)
        yield { say: `Section ${s}: ${here.length === 1 ? `only shot ${here[0]} begins here` : `the right edges ${s % 2 ? 'fall' : 'rise'}, ${here.map((i) => shots[i][1]).join(', ')}. That is ${shotsSaid(here)}`}.`, wall: wall(shots, { now: here }), table: table(shots, size, { now: here }), order: { cells: [...order], tone: { now: range(order.length - here.length, order.length) } } }
      }
      yield { say: `In the order of the list both edges move ${moves(shots, all)} metres from shot to shot, in the new one ${moves(shots, order)}.`, wall: wall(shots), table: table(shots, size), order: { cells: order } }
    },
  },
  hidden: [
    { name: 'A single shot', in: { size: 1, shots: [[0, 0]] }, breaks: 'Numbering the shots from 1. The only shot has the number 0.' },
    { name: 'Equal shots where the edges fall', in: { size: 4, shots: [[5, 9], [4, 9], [7, 12], [6, 9]] }, breaks: 'Sorting upwards and then reversing the section. The three shots that end at 9 would change their order.', catches: ['Reverses equal shots too'] },
    { name: 'An empty section in between', in: { size: 3, shots: [[7, 8], [1, 3], [6, 12], [0, 5]] }, breaks: 'Changing the direction after each section that has shots. Section 1 is empty, and in section 2 the right edges rise all the same.', catches: ['Turns round only after sections with shots'] },
    { name: 'The first metre of a section', in: { size: 4, shots: [[4, 6], [3, 9], [4, 9], [0, 4]] }, breaks: 'Counting metre 4 to section 0. Four metres from 0 are the metres 0 to 3.', catches: ['Ends a section one metre later'] },
    { name: 'Sections of one metre', in: { size: 1, shots: [[2, 5], [1, 4], [2, 9], [1, 7]] }, breaks: 'Sorting by the right edge before the section. Here the section is the left edge itself.', catches: ['Rises in every section'] },
    { name: 'The left edges do not count', in: { size: 50, shots: [[9, 20], [2, 30], [5, 10]] }, breaks: 'Sorting by the left edge inside a section. In section 0 only the right edges matter.', catches: ['Sorts by the left edge'] },
    { name: 'The far end of a long wall', in: { size: 1000000000, shots: [[1000000000, 1000000000], [5, 1000000000], [999999999, 1000000000]] }, breaks: 'A table with a place for every section or metre. And metre 1,000,000,000 is the first one of section 1.', catches: ['Ends a section one metre later'] },
    { name: 'All of them equal', size: 200000, make: (r, n) => ({ size: 7, shots: range(0, n).map(() => [7, 9]) }), want: ({ shots }) => shots.map((_, i) => i), breaks: 'Changing the order of equal shots. All lie in section 1 and end at 9, so nothing may move.', catches: ['Reverses equal shots too', 'search-the-next-shot'] },
    { name: 'Largest size, turned round completely', size: 200000, make: (r, n) => ({ size: 1000, shots: range(0, n).map((i) => [1000 + (i % 1000), 2000 + i]) }), want: ({ shots: { length: n } }) => range(0, n).map((i) => n - 1 - i), breaks: 'Searching the next shot among all others. Each right edge is larger than the one before, and in section 1 they have to fall.', catches: ['search-the-next-shot', 'Rises in every section', 'Counts the sections from 1'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Searching the next shot among all others. That is up to 20 billion looks.', catches: ['search-the-next-shot'] },
  ],
  random(r, size) {
    const far = size ? 1000000000 : 14
    return { size: size ? 2000000 : r.int(1, 6), shots: r.list(size ?? r.int(1, 7), () => { const a = r.int(0, far), b = r.int(0, far); return [Math.min(a, b), Math.max(a, b)] }) }
  },
  worst: (n) => ({ size: 50, shots: range(0, n).map((i) => [(i * 37) % 500, 500 + ((i * 71) % 1009)]) }),

  approaches: [
    {
      id: 'search-the-next-shot',
      name: 'Search the next shot again and again',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n places all shots that are left are looked at. With 200,000 shots that is about 20 billion looks.',
      idea: [
        'Which shot comes first? Go through all of them and keep the best so far. A shot is better if its section is smaller, or if the section is the same and its right edge lies further in the wished direction.',
        'Write it down and cross it out. Then search the next one among the rest, until none is left.',
      ],
      right: 'Each round finds the shot that has to come before all others that are left. The search goes along the list and changes its mind only for a shot that is really better. So among equal ones the first stays, as the task asks.',
      use: 'When only the first few shots of the order are needed.',
      views: { wall: { type: 'intervals', label: 'shots that are left' }, table: { type: 'grid', look: 'table', label: 'section of the left edge, right edge' }, order: { type: 'row', label: 'new order' } },
      *steps({ size, shots }) {
        const section = (i) => Math.floor(shots[i][0] / size), rest = range(0, shots.length), order = []
        yield { at: 'begin', say: 'All shots are still to be placed.', vars: {}, wall: wall(shots), table: table(shots, size), order: { cells: [] } }
        while (rest.length) {
          const s = Math.min(...rest.map(section)), here = rest.filter((i) => section(i) === s), edges = here.map((i) => shots[i][1]), want = s % 2 ? Math.max(...edges) : Math.min(...edges), best = here.find((i) => shots[i][1] === want), equal = here.filter((i) => shots[i][1] === want)
          const gone = [...order]
          order.push(best)
          rest.splice(rest.indexOf(best), 1)
          yield { at: ['search', 'keep'], say: `${here.length === 1 ? `Shot ${best} is the only one left in section ${s}` : `Section ${s} has ${shotsSaid(here)}. The ${s % 2 ? 'largest' : 'smallest'} right edge is ${want}`}${equal.length > 1 ? `, and shot ${best} is the first with it` : here.length > 1 ? `, of shot ${best}` : ''}.`, vars: { best }, wall: wall(shots, { now: [best], pair: here.filter((i) => i !== best), gone }), table: table(shots, size, { now: [best], pair: here.filter((i) => i !== best), gone }), order: { cells: [...order], tone: { now: [order.length - 1] } } }
        }
        yield { at: 'end', say: `All ${shots.length} shots are placed. Each search went through everything that was left.`, vars: {}, wall: wall(shots), table: table(shots, size), order: { cells: order, tone: { good: range(0, order.length) } } }
        return order
      },
      code: {
        python: `
def order_shots(size, shots):
    def key(i):
        section, right = shots[i][0] // size, shots[i][1]
        return section, right if section % 2 == 0 else -right

    rest, order = list(range(len(shots))), []         #@ begin
    while rest:
        best = rest[0]                                #@ search
        for i in rest:                                #@ search
            if key(i) < key(best):                    #@ search
                best = i
        rest.remove(best)                             #@ keep
        order.append(best)                            #@ keep
    return order                                      #@ end
`,
        js: `
function orderShots(size, shots) {
  const before = (a, b) => {
    const sa = Math.floor(shots[a][0] / size), sb = Math.floor(shots[b][0] / size);
    if (sa !== sb) return sa < sb;
    return sa % 2 === 0 ? shots[a][1] < shots[b][1] : shots[a][1] > shots[b][1];
  };
  const rest = shots.map((_, i) => i), order = [];    //@ begin
  while (rest.length) {
    let best = 0;                                     //@ search
    for (let k = 1; k < rest.length; k++) {           //@ search
      if (before(rest[k], rest[best])) best = k;      //@ search
    }
    order.push(rest[best]);                           //@ keep
    rest.splice(best, 1);                             //@ keep
  }
  return order;                                       //@ end
}
`,
        java: `
class Solution {
  static boolean before(int size, int[] a, int[] b) {
    int sa = a[0] / size, sb = b[0] / size;
    if (sa != sb) return sa < sb;
    return sa % 2 == 0 ? a[1] < b[1] : a[1] > b[1];
  }

  static int[] orderShots(int size, int[][] shots) {
    int n = shots.length;                             //@ begin
    boolean[] placed = new boolean[n];                //@ begin
    int[] order = new int[n];                         //@ begin
    for (int k = 0; k < n; k++) {
      int best = -1;                                  //@ search
      for (int i = 0; i < n; i++) {                   //@ search
        if (placed[i]) continue;                      //@ search
        if (best < 0 || before(size, shots[i], shots[best])) best = i;  //@ search
      }
      placed[best] = true;                            //@ keep
      order[k] = best;                                //@ keep
    }
    return order;                                     //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool before(int size, const vector<int>& a, const vector<int>& b) {
  int sa = a[0] / size, sb = b[0] / size;
  if (sa != sb) return sa < sb;
  return sa % 2 == 0 ? a[1] < b[1] : a[1] > b[1];
}

vector<int> orderShots(int size, const vector<vector<int>>& shots) {
  int n = shots.size();                               //@ begin
  vector<char> placed(n);                             //@ begin
  vector<int> order;                                  //@ begin
  while ((int)order.size() < n) {
    int best = -1;                                    //@ search
    for (int i = 0; i < n; i++) {                     //@ search
      if (placed[i]) continue;                        //@ search
      if (best < 0 || before(size, shots[i], shots[best])) best = i;  //@ search
    }
    placed[best] = 1;                                 //@ keep
    order.push_back(best);                            //@ keep
  }
  return order;                                       //@ end
}
`,
      },
    },
    {
      id: 'sort-by-two-keys',
      name: 'Sort by section, then by the signed right edge',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting 200,000 shots takes about 3.5 million comparisons, and each one looks at two numbers of both shots.',
      idea: [
        'Give every shot two numbers. The first is its section, the left edge divided by the size without the rest. The second is its right edge, with a minus sign if the section is odd.',
        'From small to large, −14 comes before −9. So with the sign one rule is enough for both directions: sort by the first number, and where it is equal by the second.',
        'Use a sort that leaves equal entries in their order.',
      ],
      right: 'Two shots of different sections are decided by the first number alone. In the same section both have the same sign, so a smaller second number means a smaller right edge in even sections and a larger one in odd sections. If both numbers are equal, the sort changes nothing.',
      use: 'Before moving a window over many ranges whose answers cannot be put together from parts.',
      views: { wall: { type: 'intervals', label: 'shots along the wall' }, keys: { type: 'grid', look: 'table', label: 'the two numbers of each shot' }, order: { type: 'row', label: 'new order' } },
      *steps({ size, shots }) {
        const section = shots.map(([left]) => Math.floor(left / size)), second = shots.map(([, right], i) => (section[i] % 2 ? -right : right)), all = range(0, shots.length), order = []
        const draw = (rows, tone = {}) => ({ rows, top: all, left: ['section', 'then by'], tone: Object.fromEntries(Object.entries(tone).map(([k, list]) => [k, list.flatMap((i) => [[0, i], [1, i]])])) })
        const odd = all.filter((i) => section[i] % 2)
        yield { at: 'key', say: `The first number is the section. Left edge ${shots[0][0]} divided by ${size} gives ${section[0]} for shot 0.`, vars: { size }, wall: wall(shots), keys: draw([section, all.map(() => '')]), order: { cells: [] } }
        yield { at: 'key', say: `The second number is the right edge. ${odd.length ? `In odd sections it gets a minus sign: ${shotsSaid(odd)}.` : 'No shot lies in an odd section, so none gets a minus sign.'}`, vars: { size }, wall: wall(shots, { pair: odd }), keys: draw([section, second], { pair: odd }), order: { cells: [] } }
        const sorted = [...all].sort((a, b) => section[a] - section[b] || second[a] - second[b])
        for (const s of [...new Set(sorted.map((i) => section[i]))]) {
          const here = sorted.filter((i) => section[i] === s)
          order.push(...here)
          yield { at: 'sort', say: here.length === 1 ? `Shot ${here[0]} is alone in section ${s}.` : `Section ${s}: sorted from small to large the second numbers are ${here.map((i) => String(second[i]).replace('-', '−')).join(', ')}. So the right edge moves to the ${s % 2 ? 'left' : 'right'} here.`, vars: {}, wall: wall(shots, { now: here, gone: order.slice(0, -here.length) }), keys: draw([section, second], { now: here, gone: order.slice(0, -here.length) }), order: { cells: [...order], tone: { now: range(order.length - here.length, order.length) } } }
        }
        yield { at: 'end', say: 'The left edge goes from section to section, and the right edge sweeps to and fro instead of jumping back.', vars: {}, wall: wall(shots), keys: draw([section, second]), order: { cells: order, tone: { good: range(0, order.length) } } }
        return order
      },
      code: {
        python: `
def order_shots(size, shots):
    def key(i):
        section, right = shots[i][0] // size, shots[i][1]  #@ key
        return section, right if section % 2 == 0 else -right  #@ key

    order = sorted(range(len(shots)), key=key)        #@ sort
    return order                                      #@ end
`,
        js: `
function orderShots(size, shots) {
  const section = shots.map(([left]) => Math.floor(left / size));  //@ key
  const second = shots.map(([, right], i) => (section[i] % 2 === 0 ? right : -right));  //@ key
  const order = shots.map((_, i) => i);               //@ sort
  order.sort((a, b) => section[a] - section[b] || second[a] - second[b]);  //@ sort
  return order;                                       //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[] orderShots(int size, int[][] shots) {
    int n = shots.length;                             //@ key
    int[] section = new int[n], second = new int[n];  //@ key
    Integer[] order = new Integer[n];                 //@ key
    for (int i = 0; i < n; i++) {                     //@ key
      section[i] = shots[i][0] / size;                //@ key
      second[i] = section[i] % 2 == 0 ? shots[i][1] : -shots[i][1];  //@ key
      order[i] = i;                                   //@ key
    }
    Arrays.sort(order, (a, b) -> section[a] != section[b]  //@ sort
        ? Integer.compare(section[a], section[b])     //@ sort
        : Integer.compare(second[a], second[b]));     //@ sort
    return Arrays.stream(order).mapToInt(i -> i).toArray();  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> orderShots(int size, const vector<vector<int>>& shots) {
  int n = shots.size();                               //@ key
  vector<int> section(n), second(n), order(n);        //@ key
  for (int i = 0; i < n; i++) {                       //@ key
    section[i] = shots[i][0] / size;                  //@ key
    second[i] = section[i] % 2 == 0 ? shots[i][1] : -shots[i][1];  //@ key
  }
  iota(order.begin(), order.end(), 0);                //@ sort
  stable_sort(order.begin(), order.end(), [&](int a, int b) {  //@ sort
    if (section[a] != section[b]) return section[a] < section[b];  //@ sort
    return second[a] < second[b];                     //@ sort
  });
  return order;                                       //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Rises in every section', js: slip({ rising: 'true' }) },
    {
      name: 'Reverses equal shots too',
      js: `
function orderShots(size, shots) {
  const lists = new Map();
  shots.forEach(([left], i) => {
    const s = Math.floor(left / size);
    if (!lists.has(s)) lists.set(s, []);
    lists.get(s).push(i);
  });
  return [...lists.keys()].sort((a, b) => a - b).flatMap((s) => {
    const list = lists.get(s).sort((a, b) => shots[a][1] - shots[b][1]);
    return s % 2 ? list.reverse() : list;
  });
}
`,
    },
    {
      name: 'Turns round only after sections with shots',
      js: `
function orderShots(size, shots) {
  const section = shots.map(([left]) => Math.floor(left / size));
  const turn = new Map([...new Set(section)].sort((a, b) => a - b).map((s, k) => [s, k % 2 ? -1 : 1]));
  return shots.map((_, i) => i).sort((a, b) => section[a] - section[b] || turn.get(section[a]) * (shots[a][1] - shots[b][1]));
}
`,
    },
    { name: 'Counts the sections from 1', js: slip({ rising: 'sa % 2 === 1' }) },
    { name: 'Ends a section one metre later', js: slip({ section: 'Math.ceil(shots[i][0] / size - 1)' }) },
    { name: 'Sorts by the left edge', js: slip({ inside: '(shots[a][0] - shots[b][0] || shots[a][1] - shots[b][1])' }) },
  ],
  mistakes: [
    { title: 'Always from small to large', text: 'Then the right edge runs back over the whole wall at the start of every section. Turning round in every other section is the point of this order. It saves the right edge about half of its way.', wrong: 'Rises in every section', shows: { size: 5, shots: [[6, 8], [5, 13]] } },
    { title: 'Sorting upwards and reversing', text: 'Reversing a sorted section gives the right direction, but it turns equal shots round as well. Compare the other way instead, or sort by the negative right edge.', wrong: 'Reverses equal shots too', shows: { size: 2, shots: [[2, 6], [3, 6]] } },
    { title: 'Which sections are odd', text: 'The number of the section decides, counted from 0. If you change direction after every section that has shots, an empty one in between puts all later sections the wrong way round.', wrong: 'Turns round only after sections with shots', shows: { size: 2, shots: [[0, 1], [4, 9], [5, 7]] } },
    { title: 'The border between two sections', text: 'With sections of 4 metres, metre 4 is the first one of section 1. Dividing without the rest gives just that: 3 / 4 is 0 and 4 / 4 is 1.', wrong: 'Ends a section one metre later', shows: { size: 3, shots: [[3, 9], [1, 10]] } },
  ],
  questions: [
    { q: 'What is this order good for?', a: 'It is one step of a method for many questions about ranges, such as how many different values a range holds. A window moves from one range to the next, and each step of an edge costs a little work. In this order the edges do not have to go far.' },
    { q: 'How large should a section be?', a: 'With n places and q ranges about n / √q places are a good choice. The left edge moves at most one section for each range, and the right edge crosses the whole length once for each section. At this size both ways are about equally long.' },
    { q: 'Why not sort by the left edge alone?', a: 'Then the left edge hardly moves, but the right one may jump from one end to the other at each range. Sections are the compromise: the left edge may wander a little, so that the right one can go in one direction.' },
  ],
  related: ['how-far-do-the-two-fingers-walk', 'sort-by-how-often-values-occur', 'different-values-in-a-range', 'most-frequent-value-in-a-range'],
}
