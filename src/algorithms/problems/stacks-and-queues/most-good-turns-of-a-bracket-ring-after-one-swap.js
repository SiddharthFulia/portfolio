const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const nth = (i) => ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][i] ?? `${i + 1}th`
const t = (x) => `${x}`.replace('-', '−')

// The height of the path after 0, 1, 2 … brackets
const heightsOf = (row) => [...row].reduce((h, c) => [...h, h.at(-1) + (c === '(' ? 1 : -1)], [0])
const lowestOf = (ring) => heightsOf(ring).reduce((best, h, i, all) => (h < all[best] ? i : best), 0)
const balanced = (ring) => heightsOf(ring).at(-1) === 0
const swapped = (row, [a, b]) => [...row].map((c, i) => (i === a ? row[b] : i === b ? row[a] : c)).join('')
const goodTurns = (ring) => { const h = heightsOf(ring).slice(1); return balanced(ring) ? h.filter((x) => x === Math.min(...h)).length : 0 }
// The pairs of a row that is closed properly: [open, close, level, pairs directly inside]
function pairsOf(row) {
  const open = [], out = []
  ;[...row].forEach((c, i) => {
    if (c === '(') return open.push([i, 0])
    const [a, inside] = open.pop()
    if (open.length) open.at(-1)[1]++
    out.push([a, i, open.length, inside])
  })
  return out
}
// The swap that pays best, or null when nothing gets better
function bestSwap(row) {
  const pairs = pairsOf(row), outer = pairs.filter((p) => !p[2]).length
  return pairs.filter((p) => p[2] < 2).reduce((best, [a, b, level, inside]) => { const turns = inside + 1 + level * outer; return turns > (best?.turns ?? outer) ? { at: [a, b], level, turns } : best }, null)
}

// A wheel whose path never gets higher than `top` above its lowest point, standing anywhere
function wheel(r, n, top) {
  let depth = 0, row = ''
  for (let left = n - (n % 2); left > 0; left--) {
    const up = depth === 0 || (depth < top && depth < left && r.chance(0.5))
    depth += up ? 1 : -1
    row += up ? '(' : ')'
  }
  return turned(row + (n % 2 ? '(' : ''), r.int(0, n - 1))
}
const turned = (row, by) => row.slice(by) + row.slice(0, by)
const row2 = { row: { type: 'row', index: false, label: 'the rim, cut at the lowest point' } }

export default {
  rank: 10027,
  title: 'Most good turns of a bracket ring after one swap',
  also: ['the world is just a programming task', 'cyclic shifts of a bracket sequence', 'beauty of a cyclic bracket sequence', 'correct bracket sequence rotations'],
  level: 'very hard',
  sections: ['strings'],
  parts: { 'stacks-and-queues': 'brackets-and-expressions' },
  tags: ['stack', 'prefix sums', 'tree', 'counting'],
  topics: ['stacks', 'arrays'],
  about: 'A wheel carries brackets on its rim. Swap two of them so that it reads as a valid row in as many positions as possible.',

  task: [
    'A wheel carries round brackets along its rim, and above it stands a mark. `ring` names the brackets clockwise, beginning at the mark. You can turn the wheel so that any of its brackets stands at the mark, and then read the rim once around from there.',
    'A turn is good when the row that you read is closed properly: each opening bracket has its closing one further right, and none is left over. A wheel with `n` brackets has `n` turns. Two turns count as two, even if they read the same.',
    'You may swap two brackets, wherever they are, but only once. You may also leave the wheel as it is. Return the largest number of good turns it can have then, 0 if no turn can be good.',
  ],
  call: {
    name: 'mostGoodTurns',
    takes: { ring: { type: 'string', label: 'Brackets on the rim', letters: '()', lettersSay: 'only round brackets', least: 1, upTo: 200000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { ring: '()))()(()(' }, out: 4, why: 'As it stands, two turns are good. Swap the third bracket and the last one, and the rim reads ()()()(()). Now four turns are good, one for each group.' },
    { in: { ring: '()()()' }, out: 3, why: 'Three turns are good already. Every swap of two different brackets makes it worse, so leave the wheel as it is.' },
    { in: { ring: ')(()()()' }, out: 4, why: 'One turn is good, the one that begins at the second bracket. Swap the first two, and the rim reads ()()()() with four good turns.' },
    { in: { ring: '(()((' }, out: 0, why: 'Four open and one closes. No swap changes that, so something is always left over.' },
  ],
  limits: [
    { is: '1 to 200,000 brackets', so: 'There are up to 10 billion swaps of two different brackets. Even one step for each would be far too slow.' },
    { is: 'Any number of each kind', so: 'If there are not as many that open as close, no turn can be good, and no swap helps.' },
  ],
  hints: [
    'Draw the wheel as a path: one step up for each opening bracket, one down for each closing one. From which points of the path can you begin so that it never gets below its start?',
    'Good turns begin at the lowest points, so cut the ring there. What does the path do between two brackets when you swap them?',
    'Everything between the two moves by 2. So points at height 1 can become the new lowest ones, or points at height 2 can join those at 0. Which piece should you take to win as many as possible?',
  ],
  asks: {
    views: { row: { type: 'row', index: false, label: 'the rim, read from the mark' } },
    *steps({ ring }) {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, row: { cells, tone } })
      yield draw('Ten brackets on the rim of a wheel, read clockwise from the mark.', ring)
      yield draw('Read like this, the third bracket closes nothing. This turn is not good.', ring, { bad: [2] })
      yield draw('Turn the wheel until its fifth bracket stands at the mark. Now everything is closed properly: a good turn.', turned(ring, 4), { good: range(0, 10) })
      yield draw('Two brackets further on there is another good turn. More there are not.', turned(ring, 6), { good: range(0, 10) })
      yield draw('Back to the start. Now swap two brackets, the third and the last one.', ring, { now: [2, 9] })
      yield draw('Four groups lie side by side. At each of them a good turn begins, so return 4.', swapped(ring, [2, 9]), { good: [0, 2, 4, 6] })
    },
  },
  hidden: [
    { name: 'A single bracket', in: { ring: '(' }, breaks: 'Looking for two brackets to swap. There is only one, it is never closed, and the answer is 0.' },
    { name: 'One pair, the wrong way round', in: { ring: ')(' }, breaks: 'Reading only from the mark. The wheel can be turned by one, and then the pair is closed properly.' },
    { name: 'One closing bracket too many', in: { ring: '))(())(' }, breaks: 'Forgetting to count both kinds. There are four that close and only three that open, so no turn can ever be good.', catches: ['Forgets to count both kinds'] },
    { name: 'Side by side already', in: { ring: '()()()()' }, breaks: 'Swapping in any case. Four turns are good, and after each swap of two different brackets there are fewer.', catches: ['Swaps even when that makes it worse'] },
    { name: 'One pair around many', in: { ring: '()()())(()' }, breaks: 'Only adding to the good turns that are there. Here it pays to give up the one good turn and take five new ones.', catches: ['Keeps the lowest points in any case', 'Never swaps anything'] },
    { name: 'Four pairs in each other', in: { ring: '(((())))' }, breaks: 'Swapping only an outer pair, which makes two good turns. The pair inside it makes three.', catches: ['Swaps outer pairs only'] },
    { name: 'The mark halfway up', in: { ring: ')()())((' }, breaks: 'Measuring heights from the mark. The lowest point lies two below it, and height 1 and 2 have to be counted from there.', catches: ['Measures heights from the mark'] },
    { name: 'A small hill before a large one', in: { ring: '()(()()()())' }, breaks: 'Carrying the count of one hill over to the next. The first has one point at height 1, the second five, and no swap lowers all six.', catches: ['Keeps the lowest points in any case'] },
    { name: 'Two hills, one swap', in: { ring: '((()))(())' }, breaks: 'Adding up what every hill could give. One swap lowers one piece only, here the one with two points at height 2.', catches: ['Adds up the points of all hills'] },
    { name: 'Largest size, all side by side', size: 200000, make: (r, n) => ({ ring: '()'.repeat(n >> 1) + (n % 2 ? '(' : '') }), want: ({ ring }) => (ring.length % 2 ? 0 : ring.length / 2), breaks: 'Trying the swaps one after the other. There are 10 billion of them here, and not one is any good.', catches: ['try-every-swap', 'Swaps even when that makes it worse'] },
    { name: 'Largest size, one high mountain', size: 200000, make: (r, n) => ({ ring: '('.repeat(n >> 1) + ')'.repeat(n >> 1) }), want: ({ ring }) => Math.min(3, ring.length / 2), breaks: 'Looking into the brackets by recursion. 100,000 pairs lie in each other here.', catches: ['try-every-swap', 'Swaps outer pairs only'] },
    { name: 'Largest size, one pair around all', size: 200000, make: (r, n) => ({ ring: turned(`(${'()'.repeat((n >> 1) - 1)})`, n >> 2) }), want: ({ ring }) => ring.length / 2, breaks: 'Keeping the one good turn. Swapping the outer pair gives 100,000 of them.', catches: ['try-every-swap', 'Keeps the lowest points in any case'] },
    { name: 'Largest size, two too many', size: 200000, make: (r, n) => ({ ring: r.shuffle(['(('.slice(n % 2), ...'()'.repeat((n >> 1) - 1)].join('').split('')).join('') }), want: () => 0, breaks: 'Forgetting to count both kinds at the end. In such a long ring two more that open are hard to see.', catches: ['Forgets to count both kinds', 'try-every-swap'] },
    { name: 'Largest size, low hills by chance', size: 200000, make: 'random', breaks: 'Small slips with the heights 0, 1 and 2. Each of them comes up tens of thousands of times here.', catches: ['try-every-swap', 'Never swaps anything', 'Swaps outer pairs only', 'Adds up the points of all hills'] },
    { name: 'Largest size, shuffled', size: 200000, make: (r, n) => ({ ring: r.shuffle([...'()'.repeat(n >> 1)]).join('') }), breaks: 'Beginning at the mark. The path wanders hundreds of steps up and down, and its lowest point lies somewhere.', catches: ['try-every-swap', 'Measures heights from the mark'] },
  ],
  random: (r, n = r.int(1, 10)) => ({ ring: r.chance(n > 10 ? 0 : 0.15) ? r.word(n, '()') : wheel(r, n, n > 10 ? 4 : r.pick([2, 3, 4])) }),
  worst: (n) => ({ ring: '()'.repeat(n >> 1) + (n % 2 ? '(' : '') }),

  approaches: [
    {
      id: 'try-every-swap',
      name: 'Try every swap and count the turns',
      time: 'O(n³)', space: 'O(n)',
      cost: 'A ring with as many opening as closing brackets has n² / 4 swaps of two different ones, and each takes a walk of n steps. For 200,000 brackets that makes 2,000,000 billion steps.',
      idea: [
        'The good turns of a ring can be counted in one walk. Take an opening bracket as a step up and a closing one as a step down. A turn is good when the path never gets below the point where it begins, so it has to begin at a lowest point. Count how often the lowest height is reached.',
        'Now try the swaps: change two different brackets, count again, and change them back. Keep the largest number. The count without any swap is the first one.',
      ],
      right: 'If the path comes back to its start after one round, all rounds look alike, and a beginning is as good as the path behind it is high. From a lowest point it never gets lower, from any other point it does. If it does not come back, the ring has more of one kind, and nothing is good. Every swap that is allowed is tried, and swapping two equal brackets changes nothing.',
      use: 'For rings of a hundred brackets or so, and to check the quick ways.',
      views: { row: { type: 'row', index: false, label: 'the rim, read from the mark' } },
      *steps({ ring }) {
        const n = ring.length
        let best = goodTurns(ring)
        yield { at: 'begin', say: best ? `As the wheel is, ${best === 1 ? '1 turn is' : `${best} turns are`} good.` : 'As the wheel is, no turn is good.', vars: { best }, row: { cells: ring } }
        for (let i = 0; i < n - 1; i++) {
          const others = range(i + 1, n).filter((j) => ring[j] !== ring[i])
          if (!others.length) continue
          const turns = others.map((j) => goodTurns(swapped(ring, [i, j]))), top = Math.max(...turns), j = others[turns.indexOf(top)], more = top > best
          if (more) best = top
          yield {
            at: ['swap', ...(more ? ['better'] : [])],
            say: `Swap the ${nth(i)} bracket with ${others.length === 1 ? `the ${nth(j)}` : 'each different one behind it'}: ${others.length === 1 ? '' : 'at best '}${top === 1 ? '1 turn is' : `${top} turns are`} good${others.length === 1 ? '' : `, with the ${nth(j)}`}. ${more ? 'That is more than before.' : 'That is not better.'}`,
            vars: { best }, row: { cells: swapped(ring, [i, j]), tone: { now: [i], [more ? 'good' : 'pair']: [j] } },
          }
        }
        yield { at: 'end', say: `All swaps are tried. The most is ${many(best, 'good turn')}.`, vars: { best }, row: { cells: ring } }
        return best
      },
      code: {
        python: `
def most_good_turns(ring):
    def good_turns(row):
        depth = low = count = 0
        for c in row:
            depth += 1 if c == "(" else -1
            if depth < low:
                low, count = depth, 0
            if depth == low:
                count += 1
        return count if depth == 0 else 0

    row = list(ring)
    best = good_turns(row)                         #@ begin
    for i in range(len(row)):
        for j in range(i + 1, len(row)):
            if row[i] != row[j]:
                row[i], row[j] = row[j], row[i]    #@ swap
                turns = good_turns(row)            #@ swap
                if turns > best:
                    best = turns                   #@ better
                row[i], row[j] = row[j], row[i]    #@ swap
    return best                                    #@ end
`,
        js: `
function goodTurns(row) {
  let depth = 0, low = 0, count = 0;
  for (const c of row) {
    depth += c === "(" ? 1 : -1;
    if (depth < low) {
      low = depth;
      count = 0;
    }
    if (depth === low) count++;
  }
  return depth === 0 ? count : 0;
}

function mostGoodTurns(ring) {
  const row = [...ring];
  let best = goodTurns(row);                       //@ begin
  for (let i = 0; i < row.length; i++) {
    for (let j = i + 1; j < row.length; j++) {
      if (row[i] !== row[j]) {
        [row[i], row[j]] = [row[j], row[i]];       //@ swap
        const turns = goodTurns(row);              //@ swap
        if (turns > best) best = turns;            //@ swap better
        [row[i], row[j]] = [row[j], row[i]];       //@ swap
      }
    }
  }
  return best;                                     //@ end
}
`,
        java: `
class Solution {
  static int goodTurns(char[] row) {
    int depth = 0, low = 0, count = 0;
    for (char c : row) {
      depth += c == '(' ? 1 : -1;
      if (depth < low) {
        low = depth;
        count = 0;
      }
      if (depth == low) count++;
    }
    return depth == 0 ? count : 0;
  }

  static int mostGoodTurns(String ring) {
    char[] row = ring.toCharArray();
    int best = goodTurns(row);                     //@ begin
    for (int i = 0; i < row.length; i++) {
      for (int j = i + 1; j < row.length; j++) {
        char a = row[i], b = row[j];
        if (a != b) {
          row[i] = b;                              //@ swap
          row[j] = a;                              //@ swap
          int turns = goodTurns(row);              //@ swap
          if (turns > best) best = turns;          //@ swap better
          row[i] = a;                              //@ swap
          row[j] = b;                              //@ swap
        }
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <string>
#include <utility>
using namespace std;

int goodTurns(const string& row) {
  int depth = 0, low = 0, count = 0;
  for (char c : row) {
    depth += c == '(' ? 1 : -1;
    if (depth < low) {
      low = depth;
      count = 0;
    }
    if (depth == low) count++;
  }
  return depth == 0 ? count : 0;
}

int mostGoodTurns(string row) {
  int best = goodTurns(row);                       //@ begin
  for (size_t i = 0; i < row.size(); i++) {
    for (size_t j = i + 1; j < row.size(); j++) {
      if (row[i] != row[j]) {
        swap(row[i], row[j]);                      //@ swap
        int turns = goodTurns(row);                //@ swap
        if (turns > best) best = turns;            //@ swap better
        swap(row[i], row[j]);                      //@ swap
      }
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'count-pairs-inside-pairs',
      name: 'Count the pairs inside each pair',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk finds the place to cut, a second one puts each opening bracket on the stack and takes it off again. Together 2 · n steps.',
      idea: [
        'Cut the ring at a lowest point, so that it becomes a row that is closed properly. It falls into outer pairs that lie side by side, and a good turn begins at each of them. So the number of outer pairs is the number of good turns.',
        'Swap the two brackets of an outer pair with `m` pairs directly inside. It opens, and these `m` become outer pairs. All other outer pairs disappear into one that closes around them. That makes m + 1 good turns.',
        'Or swap a pair one level further in, with `m` pairs directly inside. Its `m` pairs come out to the outer level, and the outer pair around it falls into two. That makes m + 1 good turns more than before.',
        'So each opening bracket waits on a stack with the number of pairs inside it. When it is closed, its level tells which of the two rules counts.',
      ],
      right: [
        'On the path the swap of an opening bracket with a closing one lowers everything from the one to the other by 2, going round clockwise. If a lowest point lies in between, it becomes the only level that counts, and no points are won. If not, the piece lies inside one outer pair.',
        'If its lowest points are at height 1, they become the new ground: the most there are in one outer pair, all of them, are its m + 1. If they are at height 2, they join the old ground, and again the whole pair at the second level gives the most. Points from height 3 on stay above the ground. So no other swap can be better than these two kinds.',
      ],
      use: 'When you think in brackets rather than heights. It also tells you at once which pair to swap.',
      views: { ...row2, kids: { type: 'stack', label: 'open pairs: how many lie directly inside' } },
      *steps({ ring }) {
        const start = lowestOf(ring), shownFrom = { cells: ring, tone: start < ring.length ? { now: [start] } : {} }
        if (!balanced(ring)) {
          yield { at: ['find', 'odd'], say: 'There are not as many that open as close. So no turn is good, whatever you swap.', vars: {}, row: { cells: ring }, kids: { cells: [] } }
          return 0
        }
        const row = turned(ring, start), kids = [], open = [], spans = {}
        let outer = 0, openOuter = 0, openInner = 0
        yield { at: 'find', say: start ? `The path is lowest after ${many(start, 'bracket')}. Cut the ring there.` : 'The path never gets below the mark. Cut the ring there.', vars: {}, row: shownFrom, kids: { cells: [] } }
        const draw = (at, say, tone) => ({ at, say, vars: { outer, openOuter, openInner }, row: { cells: row, tone, span: { ...spans } }, kids: { cells: [...kids], tone: kids.length ? { now: [kids.length - 1] } : {} } })
        yield draw('cut', 'From here the row is closed properly. Now look at the pairs.', {})
        for (let i = 0; i < row.length; i++) {
          if (row[i] === '(') {
            const first = i
            for (; row[i] === '('; i++) { kids.push(0); open.push(i) }
            i--
            yield draw('open', `${i > first ? `${i - first + 1} brackets open. They wait on the stack, each` : 'This bracket opens. It waits on the stack,'} with nothing inside so far.`, { now: range(first, i + 1) })
            continue
          }
          const a = open.pop(), inside = kids.pop(), level = kids.length, mine = [a, i], within = range(a + 1, i)
          if (!level) {
            outer++
            openOuter = Math.max(openOuter, inside + 1)
            spans[`${outer}`] = [a, i, 'kept']
            yield draw(['close', 'outer'], `An outer pair with ${many(inside, 'pair')} directly inside. Opened up, it alone would make ${many(inside + 1, 'good turn')}.`, { now: mine, pair: within })
          } else {
            kids[level - 1]++
            if (level === 1) openInner = Math.max(openInner, inside + 1)
            yield draw(['close', 'inner', ...(level === 1 ? ['second'] : [])], level === 1 ? `A pair at the second level with ${many(inside, 'pair')} directly inside. Opened up, it would add ${many(inside + 1, 'good turn')}.` : 'A pair further in. Opening it would win nothing, but the pair around it counts it.', { now: mine, pair: within })
          }
        }
        const best = Math.max(outer, openOuter, outer + openInner), swap = bestSwap(row)
        yield draw('end', `Leave it: ${outer}. Open an outer pair: ${openOuter}. Open one at the second level: ${outer} + ${openInner} = ${outer + openInner}.`, {})
        if (swap) {
          const after = swapped(row, swap.at), from = lowestOf(after), marks = pairsOf(turned(after, from)).filter((p) => !p[2]).map(([a]) => (a + from) % row.length)
          yield { at: [], say: `This is the ring after the best swap. At each of the ${best} marked brackets a good turn begins.`, vars: {}, row: { cells: after, tone: { good: marks }, span: {} }, kids: { cells: [] } }
        }
        return best
      },
      code: {
        python: `
def most_good_turns(ring):
    depth = low = start = 0
    for i, c in enumerate(ring):                   #@ find
        depth += 1 if c == "(" else -1             #@ find
        if depth < low:                            #@ find
            low, start = depth, i + 1
    if depth != 0:
        return 0                                   #@ odd

    row = ring[start:] + ring[:start]              #@ cut
    kids = []                                      #@ cut
    outer = open_outer = open_inner = 0            #@ cut
    for c in row:
        if c == "(":
            kids.append(0)                         #@ open
            continue
        inside = kids.pop()                        #@ close
        if not kids:
            outer += 1                             #@ outer
            open_outer = max(open_outer, inside + 1)   #@ outer
        else:
            kids[-1] += 1                          #@ inner
            if len(kids) == 1:
                open_inner = max(open_inner, inside + 1)   #@ second
    return max(outer, open_outer, outer + open_inner)   #@ end
`,
        js: `
function mostGoodTurns(ring) {
  let depth = 0, low = 0, start = 0;
  for (let i = 0; i < ring.length; i++) {          //@ find
    depth += ring[i] === "(" ? 1 : -1;             //@ find
    if (depth < low) {                             //@ find
      low = depth;
      start = i + 1;
    }
  }
  if (depth !== 0) return 0;                       //@ odd

  const row = ring.slice(start) + ring.slice(0, start);   //@ cut
  const kids = [];                                 //@ cut
  let outer = 0, openOuter = 0, openInner = 0;     //@ cut
  for (const c of row) {
    if (c === "(") {
      kids.push(0);                                //@ open
      continue;
    }
    const inside = kids.pop();                     //@ close
    if (kids.length === 0) {
      outer++;                                     //@ outer
      openOuter = Math.max(openOuter, inside + 1);   //@ outer
    } else {
      kids[kids.length - 1]++;                     //@ inner
      if (kids.length === 1) {
        openInner = Math.max(openInner, inside + 1);   //@ second
      }
    }
  }
  return Math.max(outer, openOuter, outer + openInner);   //@ end
}
`,
        java: `
class Solution {
  static int mostGoodTurns(String ring) {
    int depth = 0, low = 0, start = 0;
    for (int i = 0; i < ring.length(); i++) {      //@ find
      depth += ring.charAt(i) == '(' ? 1 : -1;     //@ find
      if (depth < low) {                           //@ find
        low = depth;
        start = i + 1;
      }
    }
    if (depth != 0) return 0;                      //@ odd

    String row = ring.substring(start) + ring.substring(0, start);   //@ cut
    int[] kids = new int[row.length()];            //@ cut
    int size = 0, outer = 0, openOuter = 0, openInner = 0;   //@ cut
    for (char c : row.toCharArray()) {
      if (c == '(') {
        kids[size++] = 0;                          //@ open
        continue;
      }
      int inside = kids[--size];                   //@ close
      if (size == 0) {
        outer++;                                   //@ outer
        openOuter = Math.max(openOuter, inside + 1);   //@ outer
      } else {
        kids[size - 1]++;                          //@ inner
        if (size == 1) {
          openInner = Math.max(openInner, inside + 1);   //@ second
        }
      }
    }
    return Math.max(Math.max(outer, openOuter), outer + openInner);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mostGoodTurns(const string& ring) {
  int depth = 0, low = 0, start = 0;
  for (int i = 0; i < (int)ring.size(); i++) {     //@ find
    depth += ring[i] == '(' ? 1 : -1;              //@ find
    if (depth < low) {                             //@ find
      low = depth;
      start = i + 1;
    }
  }
  if (depth != 0) return 0;                        //@ odd

  string row = ring.substr(start) + ring.substr(0, start);   //@ cut
  vector<int> kids;                                //@ cut
  int outer = 0, openOuter = 0, openInner = 0;     //@ cut
  for (char c : row) {
    if (c == '(') {
      kids.push_back(0);                           //@ open
      continue;
    }
    int inside = kids.back();                      //@ close
    kids.pop_back();                               //@ close
    if (kids.empty()) {
      outer++;                                     //@ outer
      openOuter = max(openOuter, inside + 1);      //@ outer
    } else {
      kids.back()++;                               //@ inner
      if (kids.size() == 1) {
        openInner = max(openInner, inside + 1);    //@ second
      }
    }
  }
  return max({outer, openOuter, outer + openInner});   //@ end
}
`,
      },
    },
    {
      id: 'heights-zero-one-and-two',
      name: 'Walk the path and count three heights',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two walks around the ring, and a handful of numbers. Nothing is stored for each bracket.',
      idea: [
        'The stack is only asked how high it is, so a path of heights does the same. Begin at the lowest point, height 0. Each time the path comes back to 0 is one good turn.',
        'A swap lowers one piece of the path by 2. If the piece touches height 1 and not 0, its points at 1 become the new lowest ones, and only they count. The best piece is a whole hill between two zeros.',
        'If the piece touches 2 and neither 0 nor 1, its points at 2 come down to 0 and are added to the zeros. The best piece is everything between two neighbouring points at height 1.',
        'So walk once and count: the zeros, the ones since the last zero, and the twos since the last one.',
      ],
      right: 'The piece that a swap lowers begins with a step up and ends with a step down, so all its points lie higher than the two points beside it. If it contained a zero, that point would sink to −2, and then only points that were zeros before count: no gain. Otherwise it lies between two zeros, or even between two neighbouring ones, and the longest such piece contains all points of the shorter ones. The walk looks at exactly these longest pieces.',
      use: 'Always when only the number is asked for. It needs no stack and no second copy of the ring.',
      views: { path: { type: 'plane', label: 'the path: bracket, height' } },
      *steps({ ring }) {
        const n = ring.length, curve = (h, tone = {}, bad = []) => ({ points: h.map((y, x) => [x, y]), lines: h.slice(1).map((_, i) => (bad.includes(i) ? [i, i + 1, 'bad'] : [i, i + 1])), tone })
        const wild = heightsOf(ring), start = lowestOf(ring)
        if (!balanced(ring)) {
          yield { at: ['find', 'odd'], say: `After one round the path is at ${t(wild.at(-1))} and not back at 0. So no turn is good, whatever you swap.`, vars: {}, path: curve(wild, { bad: [n] }) }
          return 0
        }
        yield { at: 'find', say: `Draw the ring from the mark: ( goes up, ) goes down. ${start ? `The lowest point comes after ${many(start, 'bracket')}, at ${t(wild[start])}.` : 'It never gets below its start.'}`, vars: {}, path: curve(wild, { now: [start] }) }
        const row = turned(ring, start), h = heightsOf(row), at = (x, a, b) => range(a, b + 1).filter((i) => h[i] === x)
        let zeros = 0, ones = 0, twos = 0, bestOnes = 0, bestTwos = 0, lastZero = 0, lastOne = 0
        yield { at: 'cut', say: `Begin the round there. Now nothing lies below 0. The last point is the first one again.`, vars: { zeros, bestOnes, bestTwos }, path: curve(h, { now: [0, n] }) }
        for (let i = 1; i <= n; i++) {
          if (h[i] === 0) {
            zeros++
            bestOnes = Math.max(bestOnes, ones)
            yield { at: 'zero', say: `Back at 0, one good turn more. This hill has ${many(ones, 'point')} at height 1. Lowered as a whole, it would leave ${many(ones, 'good turn')}.`, vars: { zeros, bestOnes, bestTwos }, path: curve(h, { now: [i], pair: at(1, lastZero, i), kept: at(0, 1, i - 1) }) }
            ones = 0
            lastZero = i
          } else if (h[i] === 1) {
            ones++
            const here = twos
            bestTwos = Math.max(bestTwos, twos)
            if (here) yield { at: 'one', say: `Back at 1. Since the last point here there ${here === 1 ? 'was 1 point' : `were ${here} points`} at height 2. Lowered, that piece would add ${many(here, 'good turn')}.`, vars: { zeros, bestOnes, bestTwos }, path: curve(h, { now: [lastOne, i], pair: at(2, lastOne, i), kept: at(0, 1, i - 1) }) }
            twos = 0
            lastOne = i
          } else if (h[i] === 2) twos++
        }
        const best = Math.max(zeros, bestOnes, zeros + bestTwos), swap = bestSwap(row)
        yield { at: 'end', say: `The largest of ${zeros}, ${bestOnes} and ${zeros} + ${bestTwos} is ${best}.${swap ? '' : ' Leave the wheel as it is.'}`, vars: { zeros, bestOnes, bestTwos }, path: curve(h, { kept: at(0, 1, n) }) }
        if (swap) {
          const after = heightsOf(swapped(row, swap.at)), low = Math.min(...after)
          yield { at: [], say: `The path after the best swap. The red piece lies 2 lower, and ${best} points are on the ground now.`, vars: {}, path: curve(after, { good: range(1, n + 1).filter((i) => after[i] === low) }, range(swap.at[0], swap.at[1] + 1)) }
        }
        return best
      },
      code: {
        python: `
def most_good_turns(ring):
    depth = low = start = 0
    for i, c in enumerate(ring):                   #@ find
        depth += 1 if c == "(" else -1             #@ find
        if depth < low:                            #@ find
            low, start = depth, i + 1
    if depth != 0:
        return 0                                   #@ odd

    zeros = ones = twos = best_ones = best_twos = 0   #@ cut
    for i in range(len(ring)):
        c = ring[(start + i) % len(ring)]
        depth += 1 if c == "(" else -1
        if depth == 0:
            zeros += 1                             #@ zero
            best_ones = max(best_ones, ones)       #@ zero
            ones = 0
        elif depth == 1:
            ones += 1
            best_twos = max(best_twos, twos)       #@ one
            twos = 0
        elif depth == 2:
            twos += 1
    return max(zeros, best_ones, zeros + best_twos)   #@ end
`,
        js: `
function mostGoodTurns(ring) {
  const n = ring.length;
  let depth = 0, low = 0, start = 0;
  for (let i = 0; i < n; i++) {                    //@ find
    depth += ring[i] === "(" ? 1 : -1;             //@ find
    if (depth < low) {                             //@ find
      low = depth;
      start = i + 1;
    }
  }
  if (depth !== 0) return 0;                       //@ odd

  let zeros = 0, ones = 0, twos = 0, bestOnes = 0, bestTwos = 0;   //@ cut
  for (let i = 0; i < n; i++) {
    depth += ring[(start + i) % n] === "(" ? 1 : -1;
    if (depth === 0) {
      zeros++;                                     //@ zero
      bestOnes = Math.max(bestOnes, ones);         //@ zero
      ones = 0;
    } else if (depth === 1) {
      ones++;
      bestTwos = Math.max(bestTwos, twos);         //@ one
      twos = 0;
    } else if (depth === 2) {
      twos++;
    }
  }
  return Math.max(zeros, bestOnes, zeros + bestTwos);   //@ end
}
`,
        java: `
class Solution {
  static int mostGoodTurns(String ring) {
    int n = ring.length(), depth = 0, low = 0, start = 0;
    for (int i = 0; i < n; i++) {                  //@ find
      depth += ring.charAt(i) == '(' ? 1 : -1;     //@ find
      if (depth < low) {                           //@ find
        low = depth;
        start = i + 1;
      }
    }
    if (depth != 0) return 0;                      //@ odd

    int zeros = 0, ones = 0, twos = 0, bestOnes = 0, bestTwos = 0;   //@ cut
    for (int i = 0; i < n; i++) {
      depth += ring.charAt((start + i) % n) == '(' ? 1 : -1;
      if (depth == 0) {
        zeros++;                                   //@ zero
        bestOnes = Math.max(bestOnes, ones);       //@ zero
        ones = 0;
      } else if (depth == 1) {
        ones++;
        bestTwos = Math.max(bestTwos, twos);       //@ one
        twos = 0;
      } else if (depth == 2) {
        twos++;
      }
    }
    return Math.max(Math.max(zeros, bestOnes), zeros + bestTwos);   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
using namespace std;

int mostGoodTurns(const string& ring) {
  int n = ring.size(), depth = 0, low = 0, start = 0;
  for (int i = 0; i < n; i++) {                    //@ find
    depth += ring[i] == '(' ? 1 : -1;              //@ find
    if (depth < low) {                             //@ find
      low = depth;
      start = i + 1;
    }
  }
  if (depth != 0) return 0;                        //@ odd

  int zeros = 0, ones = 0, twos = 0, bestOnes = 0, bestTwos = 0;   //@ cut
  for (int i = 0; i < n; i++) {
    depth += ring[(start + i) % n] == '(' ? 1 : -1;
    if (depth == 0) {
      zeros++;                                     //@ zero
      bestOnes = max(bestOnes, ones);              //@ zero
      ones = 0;
    } else if (depth == 1) {
      ones++;
      bestTwos = max(bestTwos, twos);              //@ one
      twos = 0;
    } else if (depth == 2) {
      twos++;
    }
  }
  return max({zeros, bestOnes, zeros + bestTwos});   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Never swaps anything', js: variant({ end: 'zeros' }) },
    { name: 'Swaps outer pairs only', js: variant({ end: 'Math.max(zeros, bestOnes)' }) },
    { name: 'Keeps the lowest points in any case', js: variant({ end: 'zeros + bestTwos' }) },
    { name: 'Measures heights from the mark', js: variant({ first: '0' }) },
    { name: 'Adds up the points of all hills', js: variant({ twos: 'bestTwos + twos' }) },
    { name: 'Swaps even when that makes it worse', js: variant({ end: 'Math.max(bestOnes, bestTwos ? zeros + bestTwos : 0)' }) },
    { name: 'Forgets to count both kinds', js: variant({ odd: '' }) },
  ],
  mistakes: [
    { title: 'Reading the row from the mark', text: 'The mark can stand anywhere on the path, also halfway up a hill. Heights only mean something from the lowest point on. Find it first, and begin the walk there.', wrong: 'Measures heights from the mark', shows: { ring: ')()())((' } },
    { title: 'Opening outer pairs only', text: 'An outer pair gives away all good turns that were there and starts anew. A pair one level further in keeps them and adds its own. Both have to be looked at, and either one can win.', wrong: 'Swaps outer pairs only', shows: { ring: '(((())))' } },
    { title: 'Holding on to what you have', text: 'If one outer pair holds many small ones, it is best to open it, even though the good turns from before are gone then. Five new ones are more than one old one.', wrong: 'Keeps the lowest points in any case', shows: { ring: '(()()()())' } },
    { title: 'Adding up over several hills', text: 'A swap lowers one piece of the path, without a gap. Points at height 2 on another hill, or behind a point at height 1, stay where they are. Take the best piece, not the sum.', wrong: 'Adds up the points of all hills', shows: { ring: '((()))(())' } },
    { title: 'Swapping because it is allowed', text: 'With all pairs side by side every swap costs good turns. The number without a swap belongs into the comparison too.', wrong: 'Swaps even when that makes it worse', shows: { ring: '()()()()' } },
  ],
  questions: [
    { q: 'Why does a swap move the path by 2 and not by 1?', a: 'The step up at the first place becomes a step down, so everything behind it is 2 lower. At the second place a step down becomes a step up, and from there on the path is where it was before.' },
    { q: 'What if the closing bracket comes first and the opening one later?', a: 'On a ring nothing comes first. Go clockwise from the opening bracket to the closing one, across the cut if need be. That piece is lowered by 2, and the rest keeps its height.' },
    { q: 'Could it pay to swap two brackets that are no pair?', a: 'It can be just as good, never better. Everything that such a swap lowers lies inside a pair at the first or the second level, and swapping that pair brings down the same points and maybe more.' },
    { q: 'How do I find out which two brackets to swap?', a: 'Keep the two ends of the best piece along with its number. In the walk over the heights that is the last point at height 0, or at height 1, and the point where you are now.' },
    { q: 'How many good turns can a ring have without a swap?', a: 'Half as many as it has brackets, when all pairs lie side by side. Every ring with equal numbers of both kinds has at least one, because its path has a lowest point.' },
  ],
  related: ['longest-stretch-of-valid-brackets', 'are-the-brackets-closed-properly', 'largest-depth-of-brackets', 'remove-the-outer-brackets', 'brackets-with-a-joker'],
}

// The last approach with one slip
function variant({ first = 'start', twos = 'Math.max(bestTwos, twos)', odd = 'if (depth !== 0) return 0;', end = 'Math.max(zeros, bestOnes, zeros + bestTwos)' }) {
  return `
function mostGoodTurns(ring) {
  const n = ring.length;
  let depth = 0, low = 0, start = 0;
  for (let i = 0; i < n; i++) {
    depth += ring[i] === "(" ? 1 : -1;
    if (depth < low) { low = depth; start = i + 1; }
  }
  ${odd}
  depth = 0;
  let zeros = 0, ones = 0, twos = 0, bestOnes = 0, bestTwos = 0;
  for (let i = 0; i < n; i++) {
    depth += ring[(${first} + i) % n] === "(" ? 1 : -1;
    if (depth === 0) {
      zeros++;
      bestOnes = Math.max(bestOnes, ones);
      ones = 0;
    } else if (depth === 1) {
      ones++;
      bestTwos = ${twos};
      twos = 0;
    } else if (depth === 2) {
      twos++;
    }
  }
  return ${end};
}
`
}
