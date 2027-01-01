const span = (a, size) => (size === 1 ? `${a}` : `${a}–${a + size - 1}`)
const say = (a, size) => (size === 1 ? `place ${a}` : `places ${a} to ${a + size - 1}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())

// All stored parts, the whole list first: where each begins, how long it is, its level
function allParts(n) {
  const out = []
  for (let size = n, level = 0; size >= 1; size /= 2, level++) for (let a = 0; a < n; a += size) out.push({ a, size, level })
  return out
}
// The picture of the tree: one bar per part, one line per level
function picture(n, first, last) {
  const all = allParts(n), find = (a, size) => all.findIndex((p) => p.a === a && p.size === size)
  return { all, find, view: (tone, marks = true) => ({ bars: all.map((p) => [p.a, p.a + p.size, span(p.a, p.size)]), row: all.map((p) => p.level), tone, at: marks ? { begins: first, ends: last + 1 } : {} }) }
}
const powerBelow = (n) => 2 ** Math.floor(Math.log2(n))

export default {
  rank: 172,
  title: 'Which parts of a segment tree make up a range',
  known: ['segment tree', 'canonical decomposition'],
  also: ['segment tree decomposition of a range', 'which nodes answer a range query', 'dyadic intervals'],
  level: 'easy',
  tags: ['segment tree', 'recursion', 'divide and conquer'],
  topics: ['segment-trees', 'divide-conquer'],
  about: 'A segment tree stores the whole list, its halves, quarters and so on. Name the stored parts that a question is made of.',

  task: [
    'A segment tree over `n` places keeps a prepared answer for the whole list, for its two halves, for its four quarters and so on, down to single places. `n` is a power of two, and places are counted from 0.',
    'Somebody asks for the places `first` to `last`, both included. Return the fewest stored parts that cover exactly this range: no place left out, none too many. Write each part as `[from, to]` and list them from left to right.',
  ],
  call: {
    name: 'partsOf',
    takes: {
      n: { type: 'int', label: 'Places, a power of two', min: 1, max: 1073741824, most: 8 },
      first: { type: 'int', label: 'First place of the range', min: 0, max: 1073741823 },
      last: { type: 'int', label: 'Last place of the range', min: 0, max: 1073741823 },
    },
    gives: 'int[][]',
    valid({ n, first, last }) {
      if (powerBelow(n) !== n) return 'Places: take a power of two, such as 1, 2, 4 or 8.'
      if (first > last) return 'The range ends before it begins.'
      if (last >= n) return `Last place of the range: with ${n} places the last one is ${n - 1}.`
      return undefined
    },
  },
  examples: [
    { in: { n: 8, first: 1, last: 6 }, out: [[1, 1], [2, 3], [4, 5], [6, 6]], why: 'The halves 0 to 3 and 4 to 7 both reach too far. The pairs 2 to 3 and 4 to 5 fit. Places 1 and 6 remain and stand alone.' },
    { in: { n: 8, first: 2, last: 7 }, out: [[2, 3], [4, 7]], why: 'The right half fits as a whole. Listing 4 to 5 and 6 to 7 instead would be one part too many.' },
    { in: { n: 4, first: 1, last: 2 }, out: [[1, 1], [2, 2]], why: 'Places 1 and 2 are neighbours, but no stored part holds just these two. The pairs are 0 to 1 and 2 to 3.' },
    { in: { n: 8, first: 0, last: 7 }, out: [[0, 7]], why: 'The whole list is a stored part itself.' },
  ],
  limits: [
    { is: '1 to 1,073,741,824 places, always a power of two', so: 'The tree has twice as many parts. Looking at each of them takes far too long.' },
    { is: 'The range lies inside of the list', so: 'At most two parts per level are needed. With 31 levels that is never more than 58.', met: ({ n, first, last }) => first === 1 && last === n - 2 && n === 1073741824 },
  ],
  hints: [
    'Write down all parts for 8 places: 0 to 7, then 0 to 3 and 4 to 7, then four pairs, then single places. Cross out what sticks out of the range.',
    'If a part lies in the range as a whole, do its halves still matter?',
    'Begin with the whole list and ask of each part: is it outside, is it inside, or does it stick out? Only in the last case do you have to look at its two halves.',
  ],
  asks: {
    views: { parts: { type: 'intervals', label: 'all stored parts for 8 places' } },
    *steps({ n, first, last }) {
      const { find, view } = picture(n, first, last)
      const draw = (say, tone = {}, marks = true) => ({ say, parts: view(tone, marks) })
      yield draw('A segment tree over 8 places. For each of these 15 parts an answer is ready, such as its sum.', {}, false)
      yield draw('The question asks for places 1 to 6, the boxes between the two dashed lines. This range has to be put together from such parts.')
      yield draw('Places 4 to 7 are a part, but 7 was not asked for. A part must not stick out.', { bad: [find(4, 4)] })
      yield draw('3 and 4 are neighbours and both in the range. Still there is no part that holds just these two.', { bad: [find(3, 1), find(4, 1)] })
      yield draw('Six single places would cover the range. But that is more than necessary.', { now: [1, 2, 3, 4, 5, 6].map((i) => find(i, 1)) })
      yield draw('These four are the fewest. From left to right: 1 to 1, 2 to 3, 4 to 5, 6 to 6.', { good: [find(1, 1), find(2, 2), find(4, 2), find(6, 1)] })
    },
  },
  cases: [
    { name: 'A single place in the list', in: { n: 1, first: 0, last: 0 } },
    { name: 'A pair that is stored', in: { n: 8, first: 4, last: 5 } },
    { name: 'A pair that is not stored', in: { n: 8, first: 3, last: 4 } },
    { name: 'Left half', in: { n: 8, first: 0, last: 3 } },
    { name: 'All but the last place', in: { n: 16, first: 0, last: 14 } },
    { name: 'All but the first place', in: { n: 16, first: 1, last: 15 } },
    { name: 'Two parts on every level', in: { n: 64, first: 1, last: 62 } },
    { name: 'Four places across the middle', in: { n: 32, first: 14, last: 17 } },
    { name: 'One place in a long list', in: { n: 1024, first: 700, last: 700 } },
  ],
  large: [1024, 1048576, 1073741824],
  random(r, size) {
    const n = size === undefined ? r.pick([1, 2, 4, 8, 8, 8]) : powerBelow(size), first = r.int(0, n - 1)
    return { n, first, last: r.int(first, n - 1) }
  },
  worst(size) { const n = powerBelow(size); return { n, first: 1, last: n - 2 } },

  approaches: [
    {
      id: 'all-parts-large-ones-first',
      name: 'Look at all parts, the large ones first',
      time: 'O(n log n)', space: 'O(log n)',
      cost: 'There are 2n − 1 parts. For each that lies in the range, the list of parts taken so far is searched, and that never holds more than two per level.',
      idea: [
        'Go through the levels from the top: the whole list, the halves, the quarters, down to single places. Take a part if it lies in the range as a whole and is not covered yet by a larger one that was taken before.',
        'At the end sort the parts by where they begin, because the large ones came first.',
      ],
      right: 'Every place of the range is a part on the lowest level at the latest, so nothing stays uncovered. A part is only taken when no larger one around it fits. Therefore no two parts could be replaced by one, and there are no fewer.',
      use: 'To see on paper what a segment tree does. For anything larger the other two ways find the parts directly.',
      views: { parts: { type: 'intervals', label: 'all stored parts, level by level' } },
      *steps({ n, first, last }) {
        const { all, view } = picture(n, first, last), taken = [], gone = []
        const draw = (at, text, tone) => ({ at, say: text, vars: { first, last, taken: taken.length }, parts: view({ gone, good: taken, ...tone }) })
        for (const [i, { a, size }] of all.entries()) {
          const b = a + size - 1, inside = first <= a && b <= last, over = taken.find((j) => all[j].a <= a && b < all[j].a + all[j].size)
          const now = inside && over === undefined
          if (now) taken.push(i)
          yield draw(now ? 'take' : 'look', `${big(say(a, size))}: ${now ? 'in the range, and nothing larger covers it. Take it.' : inside ? `covered already by ${say(all[over].a, all[over].size)}.` : b < first || a > last ? 'outside of the range.' : `${a < first && b > last ? 'reaches too far on both sides' : a < first ? 'begins too early' : 'goes on too long'}. Not this one.`}`, { now: [i], ...(over === undefined ? {} : { pair: [over] }) })
          if (!now) gone.push(i)
        }
        taken.sort((x, y) => all[x].a - all[y].a)
        yield draw('sort', `Sorted from left to right: ${taken.map((i) => `${all[i].a} to ${all[i].a + all[i].size - 1}`).join(', ')}.`, {})
        return taken.map((i) => [all[i].a, all[i].a + all[i].size - 1])
      },
      code: {
        python: `
def parts_of(n, first, last):
    parts = []
    size = n
    while size >= 1:
        for a in range(0, n, size):                     #@ look
            b = a + size - 1                            #@ look
            if first <= a and b <= last and not covered(parts, a):   #@ look
                parts.append([a, b])                    #@ take
        size //= 2
    return sorted(parts)                                #@ sort


def covered(parts, place):
    return any(a <= place <= b for a, b in parts)
`,
        js: `
function partsOf(n, first, last) {
  const parts = [];
  for (let size = n; size >= 1; size /= 2) {
    for (let a = 0; a < n; a += size) {                 //@ look
      const b = a + size - 1;                           //@ look
      if (first <= a && b <= last && !covered(parts, a)) {   //@ look
        parts.push([a, b]);                             //@ take
      }
    }
  }
  return parts.sort((x, y) => x[0] - y[0]);             //@ sort
}

function covered(parts, place) {
  return parts.some(([a, b]) => a <= place && place <= b);
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> partsOf(int n, int first, int last) {
    List<int[]> parts = new ArrayList<>();
    for (int size = n; size >= 1; size /= 2) {
      for (int a = 0; a <= n - size; a += size) {           //@ look
        int b = a + size - 1;                               //@ look
        if (first <= a && b <= last && !covered(parts, a)) {   //@ look
          parts.add(new int[]{a, b});                       //@ take
        }
      }
    }
    parts.sort((x, y) -> x[0] - y[0]);                      //@ sort
    return parts;                                           //@ sort
  }

  static boolean covered(List<int[]> parts, int place) {
    for (int[] p : parts) {
      if (p[0] <= place && place <= p[1]) return true;
    }
    return false;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool covered(const vector<vector<int>>& parts, int place) {
  for (const vector<int>& p : parts) {
    if (p[0] <= place && place <= p[1]) return true;
  }
  return false;
}

vector<vector<int>> partsOf(int n, int first, int last) {
  vector<vector<int>> parts;
  for (int size = n; size >= 1; size /= 2) {
    for (int a = 0; a <= n - size; a += size) {             //@ look
      int b = a + size - 1;                                 //@ look
      if (first <= a && b <= last && !covered(parts, a)) {  //@ look
        parts.push_back({a, b});                            //@ take
      }
    }
  }
  sort(parts.begin(), parts.end());                         //@ sort
  return parts;                                             //@ sort
}
`,
      },
    },
    {
      id: 'largest-from-the-left',
      name: 'Take the largest part that begins here',
      time: 'O(log² n)', space: 'O(1)',
      cost: 'There are at most two parts per level, and each is found by doubling its size, at most 30 times. Besides the answer only two numbers are in memory.',
      idea: [
        'Stand at the first place. Some part has to begin just here, so take the largest one that does not go past the end of the range. Then stand behind it and do the same again.',
        'Which parts begin at a place? One of length 1 always. One of length 2 only at an even place, one of length 4 only at a multiple of 4, and so on. So double the length as long as the place is a multiple of the new length and the range is long enough.',
      ],
      right: 'The place where you stand has to be covered, and nothing before it may be. So the next part begins right here. If you took a smaller one than possible, you would need further parts to fill the larger one, and that is never fewer. Taking the largest one leaves the least to do.',
      use: 'When you want the parts without a tree in memory. Networks do the same with addresses: a range is cut into blocks whose length is a power of two.',
      views: { parts: { type: 'intervals', label: 'all stored parts' } },
      *steps({ n, first, last }) {
        const { find, view } = picture(n, first, last), taken = [], parts = []
        let a = first
        const draw = (at, text, size, tone) => ({ at, say: text, vars: { a, ...(size ? { size } : {}) }, parts: view({ good: taken, ...tone }) })
        while (a <= last) {
          let size = 1
          yield draw('here', `${a === first ? 'Begin' : 'Go on'} at place ${a}. A part of length 1 begins at every place.`, size, { now: [find(a, 1)] })
          for (;;) {
            const next = 2 * size, begins = a % next === 0, fits = a + next - 1 <= last
            if (begins && fits) {
              size = next
              yield draw('double', `${a} is a multiple of ${size}, and ${say(a, size)} lie in the range. So length ${size} is possible.`, size, { now: [find(a, size)] })
              continue
            }
            taken.push(find(a, size))
            parts.push([a, a + size - 1])
            yield draw('take', `Take ${say(a, size)}. ${next > n ? 'There is nothing larger.' : begins ? `Length ${next} would go past ${last}.` : `Length ${next} does not begin at ${a}, which is no multiple of ${next}.`}`, size, {})
            break
          }
          a += size
        }
        yield draw('done', `Behind the range now. ${parts.length === 1 ? 'One part is' : `${parts.length} parts are`} enough, and they are in order already.`, 0, {})
        return parts
      },
      code: {
        python: `
def parts_of(n, first, last):
    parts, a = [], first
    while a <= last:
        size = 1                                        #@ here
        while a % (2 * size) == 0 and a + 2 * size - 1 <= last:   #@ double
            size *= 2                                   #@ double
        parts.append([a, a + size - 1])                 #@ take
        a += size                                       #@ take
    return parts                                        #@ done
`,
        js: `
function partsOf(n, first, last) {
  const parts = [];
  let a = first;
  while (a <= last) {
    let size = 1;                                       //@ here
    while (a % (2 * size) === 0 && a + 2 * size - 1 <= last) {   //@ double
      size *= 2;                                        //@ double
    }
    parts.push([a, a + size - 1]);                      //@ take
    a += size;                                          //@ take
  }
  return parts;                                         //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> partsOf(int n, int first, int last) {
    List<int[]> parts = new ArrayList<>();
    long a = first;
    while (a <= last) {
      long size = 1;                                        //@ here
      while (a % (2 * size) == 0 && a + 2 * size - 1 <= last) {   //@ double
        size *= 2;                                          //@ double
      }
      parts.add(new int[]{(int) a, (int) (a + size - 1)});  //@ take
      a += size;                                            //@ take
    }
    return parts;                                           //@ done
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> partsOf(int n, int first, int last) {
  vector<vector<int>> parts;
  long long a = first;
  while (a <= last) {
    long long size = 1;                                     //@ here
    while (a % (2 * size) == 0 && a + 2 * size - 1 <= last) {   //@ double
      size *= 2;                                            //@ double
    }
    parts.push_back({(int)a, (int)(a + size - 1)});         //@ take
    a += size;                                              //@ take
  }
  return parts;                                             //@ done
}
`,
      },
    },
    {
      id: 'down-from-the-top',
      name: 'Go down from the top, stop at whole parts',
      time: 'O(log n)', space: 'O(log n)',
      cost: 'On each level only the two parts at the ends of the range can stick out, so at most four parts per level are visited. For a billion places that is about 120 visits.',
      idea: [
        'Begin with the whole list and look at the two halves only where you must. A part outside of the range is dropped with all that is below it. A part inside of the range is taken, and you need not look below it either.',
        'A part that sticks out is cut in the middle, and both halves are treated in the same way, the left one first.',
      ],
      right: 'Cutting loses no place, so every place of the range ends up in some part that is taken. A part is taken as soon as it fits, before it is cut, so it is the largest one around its places. And since the left half always comes first, the parts appear in order.',
      use: 'This is how a segment tree answers questions. Put a sum or a minimum where the parts are listed here, and you have the answer.',
      views: { parts: { type: 'intervals', label: 'all stored parts, only some are visited' } },
      *steps({ n, first, last }) {
        const { find, view } = picture(n, first, last), taken = [], cut = [], gone = [], parts = []
        let visits = 0
        const draw = (at, text, a, b, tone) => ({ at, say: text, vars: a === undefined ? { parts: parts.length } : { a, b, parts: parts.length }, parts: view({ kept: cut, gone, good: taken, ...tone }) })
        function* visit(a, b) {
          const size = b - a + 1, i = find(a, size)
          visits++
          if (b < first || last < a) {
            yield draw('outside', `${big(say(a, size))}: outside. ${size > 1 ? 'Nothing below it matters either.' : 'Drop it.'}`, a, b, { now: [i] })
            gone.push(i)
          } else if (first <= a && b <= last) {
            taken.push(i); parts.push([a, b])
            yield draw('whole', `${big(say(a, size))}: inside${size > 1 ? ' as a whole. Take it and do not look below' : '. Take it'}.`, a, b, {})
          } else {
            const middle = (a + b - 1) / 2
            yield draw('cut', `${big(say(a, size))}: ${a < first && b > last ? 'sticks out on both sides' : a < first ? `begins before ${first}` : `goes past ${last}`}. Cut it behind place ${middle}.`, a, b, { now: [i], pair: [find(a, size / 2), find(middle + 1, size / 2)] })
            cut.push(i)
            yield* visit(a, middle)
            yield* visit(middle + 1, b)
          }
        }
        yield* visit(0, n - 1)
        yield draw('done', `${visits === 1 ? 'One part was' : `${visits} of ${2 * n - 1} parts were`} visited, and ${parts.length === 1 ? 'one makes' : `${parts.length} make`} up the range.`, undefined, undefined, {})
        return parts
      },
      code: {
        python: `
def parts_of(n, first, last):
    parts = []

    def visit(a, b):
        if b < first or last < a:
            return                                      #@ outside
        if first <= a and b <= last:
            parts.append([a, b])                        #@ whole
            return
        middle = (a + b) // 2                           #@ cut
        visit(a, middle)                                #@ cut
        visit(middle + 1, b)                            #@ cut

    visit(0, n - 1)
    return parts                                        #@ done
`,
        js: `
function partsOf(n, first, last) {
  const parts = [];

  function visit(a, b) {
    if (b < first || last < a) return;                  //@ outside
    if (first <= a && b <= last) {
      parts.push([a, b]);                               //@ whole
      return;
    }
    const middle = Math.floor((a + b) / 2);             //@ cut
    visit(a, middle);                                   //@ cut
    visit(middle + 1, b);                               //@ cut
  }

  visit(0, n - 1);
  return parts;                                         //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> partsOf(int n, int first, int last) {
    List<int[]> parts = new ArrayList<>();
    visit(0, n - 1, first, last, parts);
    return parts;                                           //@ done
  }

  static void visit(int a, int b, int first, int last, List<int[]> parts) {
    if (b < first || last < a) return;                      //@ outside
    if (first <= a && b <= last) {
      parts.add(new int[]{a, b});                           //@ whole
      return;
    }
    int middle = a + (b - a) / 2;                           //@ cut
    visit(a, middle, first, last, parts);                   //@ cut
    visit(middle + 1, b, first, last, parts);               //@ cut
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void visit(int a, int b, int first, int last, vector<vector<int>>& parts) {
  if (b < first || last < a) return;                        //@ outside
  if (first <= a && b <= last) {
    parts.push_back({a, b});                                //@ whole
    return;
  }
  int middle = a + (b - a) / 2;                             //@ cut
  visit(a, middle, first, last, parts);                     //@ cut
  visit(middle + 1, b, first, last, parts);                 //@ cut
}

vector<vector<int>> partsOf(int n, int first, int last) {
  vector<vector<int>> parts;
  visit(0, n - 1, first, last, parts);
  return parts;                                             //@ done
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Uses parts that are long enough but begin in the wrong place',
      js: `
function partsOf(n, first, last) {
  const parts = [];
  for (let a = first; a <= last;) {
    let size = 1;
    while (a + 2 * size - 1 <= last) size *= 2;
    parts.push([a, a + size - 1]);
    a += size;
  }
  return parts;
}
`,
    },
    {
      name: 'Goes down to single places every time',
      js: `
function partsOf(n, first, last) {
  const parts = [];
  for (let a = first; a <= last && parts.length < 5000; a++) parts.push([a, a]);
  return parts;
}
`,
    },
    {
      name: 'Lists the larger parts first',
      js: `
function partsOf(n, first, last) {
  const parts = [];
  for (let a = first; a <= last;) {
    let size = 1;
    while (a % (2 * size) === 0 && a + 2 * size - 1 <= last) size *= 2;
    parts.push([a, a + size - 1]);
    a += size;
  }
  return parts.sort((x, y) => (y[1] - y[0]) - (x[1] - x[0]) || x[0] - y[0]);
}
`,
    },
    {
      name: 'Forgets to look at the end of the range',
      js: `
function partsOf(n, first, last) {
  const parts = [];
  for (let a = first; a <= last;) {
    let size = 1;
    while (a % (2 * size) === 0 && 2 * size <= n) size *= 2;
    parts.push([a, a + size - 1]);
    a += size;
  }
  return parts;
}
`,
    },
  ],
  mistakes: [
    { title: 'Inventing parts that are not stored', text: 'A stored part of length 4 begins at 0, 4, 8 and so on, never at 1. That four places lie side by side in the range does not mean that an answer for them is ready.', wrong: 'Uses parts that are long enough but begin in the wrong place', shows: { n: 8, first: 1, last: 4 } },
    { title: 'Not stopping at a part that fits', text: 'If you go on to the single places, the answer is still a cover of the range, but not the shortest. And the work grows with the length of the range instead of the number of levels.', wrong: 'Goes down to single places every time', shows: { n: 4, first: 0, last: 1 } },
    { title: 'Taking a part that sticks out', text: 'A part has to be checked at both ends. Otherwise the answer also contains places behind the range. From a sum you could still subtract them, but from a minimum you cannot take them out again.', wrong: 'Forgets to look at the end of the range', shows: { n: 8, first: 0, last: 4 } },
    { title: 'Listing by size instead of by place', text: 'For a sum the order would not matter. For joining texts or tables it does, and the task asks for left to right.', wrong: 'Lists the larger parts first', shows: { n: 8, first: 1, last: 3 } },
  ],
  questions: [
    { q: 'Why are at most two parts per level needed?', a: 'If three parts of the same level lay side by side in the range, two of them would be the halves of one larger part, and that one would be taken instead. So on each level only one part at the left end and one at the right end remain.' },
    { q: 'What does this have to do with sums and minimums?', a: 'The tree has the sum or the minimum of each part ready. If you know which parts make up a range, you only join these few numbers. The search for the parts is the same for every such question.' },
    { q: 'What if n is not a power of two?', a: 'Then the halves differ by one place, and it still works: cut in the middle and go on. The parts are only less regular, so the rule with the multiples does not hold any more. Many programs fill the list up to a power of two instead.' },
    { q: 'Is the shortest list of parts always unique?', a: 'Yes. For each place there is exactly one largest stored part that contains it and fits into the range. These largest parts together are the answer.' },
  ],
  related: ['smallest-value-in-a-range-with-changes', 'cells-of-a-fenwick-tree-for-a-sum', 'add-to-a-range-ask-for-a-range'],
}
