const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const ways = (n) => (n === 1 ? '1 way' : `${n} ways`)
const metres = (n) => (n === 1 ? '1 metre' : `${n} metres`)
// All ways for each length as texts: | is a slab across, == is a pair along.
const textsFor = (length) => range(0, length + 1).reduce((all, n) => [...all, n === 0 ? [''] : [...all[n - 1].map((t) => `${t}|`), ...(n > 1 ? all[n - 2].map((t) => `${t}==`) : [])]], [])
const pairsIn = (text) => (text.match(/==/g) ?? []).length
// The path seen from above, both halves of a slab with the same letter.
const fromAbove = (text, length) => {
  const rows = [Array(length).fill(''), Array(length).fill('')]
  let name = 0, c = 0
  for (const part of text.match(/\||==/g) ?? []) {
    const a = 'ABCDEFGH'[name++]
    if (part === '|') { rows[0][c] = rows[1][c] = a; c++ } else { const b = 'ABCDEFGH'[name++]; rows[0][c] = rows[0][c + 1] = a; rows[1][c] = rows[1][c + 1] = b; c += 2 }
  }
  return rows
}
// All calls as a tree: the metres each one asks for, and its two smaller questions.
const callsFor = (length) => {
  const left = [], kids = []
  const add = (n) => { const id = left.push(n) - 1; kids[id] = []; if (n > 2) kids[id] = [add(n - 1), add(n - 2)]; return id }
  add(length)
  return { left, kids }
}

export default {
  rank: 19007,
  title: 'Tile a narrow path',
  known: ['Fibonacci numbers'],
  also: ['domino tiling of a 2 by n board', 'tiling problem', 'ways to tile a 2xn floor'],
  level: 'easy',
  sections: ['dp-grids', 'dp-advanced'],
  parts: { 'dp-sequences': 'first-tables' },
  tags: ['dynamic programming', 'counting', 'recursion'],
  topics: [],
  about: 'A garden path is two metres wide and gets slabs of one by two metres. In how many ways can you lay them?',

  task: [
    'A garden path is 2 metres wide and `length` metres long. You cover it with stone slabs of 1 by 2 metres. Each slab lies either across the path or along it. The whole path has to be covered, no slab may lie on another one, and none may be cut or stick out.',
    'Return in how many ways the slabs can be laid. All slabs look the same, so only their places count. A way and its mirror image are two different ways, unless they look alike.',
  ],
  call: {
    name: 'waysToLay',
    takes: { length: { type: 'int', label: 'Length of the path in metres', min: 1, max: 75, most: 6 } },
    gives: 'long',
  },
  examples: [
    { in: { length: 6 }, out: 13, why: 'In one way all six slabs lie across, in another one all six lie along. The other eleven ways mix both.' },
    { in: { length: 5 }, out: 8, why: 'All five slabs across is one way. Four ways have two slabs along, and three ways have four slabs along.' },
  ],
  limits: [
    { is: 'The path is 1 to 75 metres long', so: 'For 75 metres there are about 3.4 million billion ways. They can’t be laid out one by one.' },
    { is: 'The answer has up to 16 digits', so: 'From 46 metres on it no longer fits into 32 bits. Java and C++ need a `long`.', met: ({ length }) => length === 75 },
  ],
  hints: [
    'Draw the far end of the path, the last metre. How can its two halves be covered?',
    'If a slab lies along the path at the end, the half beside it needs a slab too. Can that one lie across?',
    'So the end is either one slab across or a pair side by side. How long is the path that is left in both cases?',
  ],
  asks: {
    views: { path: { type: 'grid', label: 'the path from above, equal letters are one slab' } },
    *steps({ length }) {
      const draw = (say, text, tone = {}) => ({ say, path: { rows: fromAbove(text, length), tone } })
      yield draw('A path of 2 by 6 metres. It needs six slabs, because each one covers two fields.', '')
      yield draw('A slab can lie across the path, like A.', '|', { now: [[0, 0], [1, 0]] })
      yield draw('Or along it. B and C lie along, one beside the other.', '|==', { now: [[0, 1], [0, 2], [1, 1], [1, 2]] })
      yield draw('With three more across, the path is covered. That is one way.', '|==|||', { good: range(0, 6).flatMap((c) => [[0, c], [1, c]]) })
      yield draw('Its mirror image is another way.', '|||==|', { good: range(0, 6).flatMap((c) => [[0, c], [1, c]]) })
      yield draw('Here the end is open. A slab along would stick out by a metre, which is not allowed.', '==|==', { bad: [[0, 5], [1, 5]] })
      yield draw('In all there are 13 ways to cover 6 metres. Return 13.', '======', { good: range(0, 6).flatMap((c) => [[0, c], [1, c]]) })
    },
  },
  hidden: [
    { name: 'A single metre', in: { length: 1 }, breaks: 'Going on to a path of 2 metres without a look at the length. Here one slab is all there is.' },
    { name: 'Two metres', in: { length: 2 }, breaks: 'Starting the row of numbers one place too early. Both slabs across or both along, these are 2 ways.', catches: ['Is one metre behind', 'Counts a pair twice'] },
    { name: 'Three metres', in: { length: 3 }, breaks: 'Doubling with each metre. That fits for 1 and 2 metres, but 3 metres have 3 ways and not 4.', catches: ['Doubles with each metre', 'Counts a pair twice'] },
    { name: 'Four metres', in: { length: 4 }, breaks: 'Counting a way and its mirror image as one. A pair at the left end and a pair at the right end are two ways.', catches: ['Counts mirror images once'] },
    { name: 'Twenty metres', in: { length: 20 }, breaks: 'Taking the two slabs of a pair for different ones. They look the same, and with each pair the count would double.', catches: ['Counts a pair twice', 'Doubles with each metre', 'Counts mirror images once'] },
    { name: 'Forty-six metres', make: () => ({ length: 46 }), want: () => 2971215073, breaks: 'Adding up in 32 bits. 45 metres still fit, and this is the first length that does not.', catches: ['Adds up in 32 bits', 'end-by-end'] },
    { name: 'Sixty metres', make: () => ({ length: 60 }), want: () => 2504730781961, breaks: 'Working out each shorter path again and again. That takes over a million million calls here.', catches: ['end-by-end', 'Adds up in 32 bits'] },
    { name: 'The longest path', make: () => ({ length: 75 }), want: () => 3416454622906707, breaks: 'Every small slip, because all 16 digits have to be right. And a function that asks twice per metre never gets there.', catches: ['end-by-end', 'Adds up in 32 bits', 'Is one metre behind'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ length: Math.min(n, 75) }),
  worst: (n) => ({ length: n }),

  approaches: [
    {
      id: 'end-by-end',
      name: 'Cover the end and ask for the rest',
      time: 'O(1.62ⁿ)', space: 'O(n)',
      cost: 'Each call makes two more, for a path that is 1 and 2 metres shorter. The number of calls grows by 1.62 times with each metre: 1.6 million for 30 metres, 3 million million for 60.',
      idea: [
        'Look at the last metre of the path. Either one slab lies across it. Then a path that is 1 metre shorter is left.',
        'Or two slabs lie along, side by side. Then the path that is left is 2 metres shorter. Add up the ways of both cases.',
      ],
      right: 'The last metre has two halves. If one slab covers both, it lies across. If not, two slabs cover them, and both reach back by exactly one metre. So they end at the same place, and the rest is again a path with a straight edge. Each way belongs to one of the two cases and never to both.',
      use: 'To find the rule. It is quick enough up to about 30 metres.',
      views: { calls: { type: 'tree', label: 'metres in each call, with its ways below' } },
      *steps({ length }) {
        const { left, kids } = callsFor(length), count = textsFor(length).map((t) => t.length)
        const cells = left.map(() => ''), notes = {}, asked = new Map(), waiting = [], done = []
        const draw = (at, say, tone = {}) => ({ at, say, vars: {}, calls: { cells: [...cells], kids, notes: { ...notes }, tone: { kept: [...done], pair: [...waiting], ...tone } } })
        const give = (id) => { cells[id] = left[id]; notes[id] = count[left[id]]; done.push(id) }
        function* ask(id) {
          const n = left[id], [a, b] = kids[id], again = asked.has(n)
          cells[id] = n
          asked.set(n, (asked.get(n) ?? 0) + 1)
          if (n > 3) {
            yield draw('ask', again ? `${n} metres were counted before, but nobody wrote the number down. So the same calls come once more.` : `${n} metres: a slab across leaves ${n - 1}, and a pair along leaves ${n - 2}.`, { [again ? 'bad' : 'now']: [id] })
            waiting.push(id)
            for (const kid of kids[id]) if (left[kid] > 2) yield* ask(kid)
            waiting.pop()
          }
          for (const kid of kids[id]) if (left[kid] < 3) give(kid)
          notes[id] = count[n]
          yield draw(['ask', ...(n < 5 ? ['known'] : [])], n === 3 ? `3 metres${again ? ' again' : ''}: 2 ways with a slab across at the end and 1 with a pair along, together 3.` : `${n} metres have ${count[left[a]]} ways with a slab across at the end and ${count[left[b]]} with a pair along, so ${count[n]}.`, { good: [id], now: kids[id] })
          done.push(id)
        }
        if (length < 3) {
          give(0)
          yield draw('known', length === 1 ? 'Only one slab across fits on 1 metre, so there is 1 way.' : 'On 2 metres both slabs lie across or both lie along. That makes 2 ways.', { good: [0] })
          return length
        }
        yield* ask(0)
        const twice = [...asked].filter(([n, k]) => k > 1 && n > 2).sort((a, b) => b[1] - a[1])[0]
        yield draw([], `${ways(count[length])} for ${length} metres, after ${left.length} calls.${twice ? ` A path of ${twice[0]} metres was counted ${twice[1] === 2 ? 'twice' : `${twice[1]} times`}.` : ''}`, { good: [0] })
        return count[length]
      },
      code: {
        python: `
def ways_to_lay(length):
    if length < 3:
        return length                            #@ known
    return ways_to_lay(length - 1) + ways_to_lay(length - 2)  #@ ask
`,
        js: `
function waysToLay(length) {
  if (length < 3) return length;                 //@ known
  return waysToLay(length - 1) + waysToLay(length - 2);  //@ ask
}
`,
        java: `
class Solution {
  static long waysToLay(int length) {
    if (length < 3) return length;               //@ known
    return waysToLay(length - 1) + waysToLay(length - 2);  //@ ask
  }
}
`,
        cpp: `
long long waysToLay(int length) {
  if (length < 3) return length;                 //@ known
  return waysToLay(length - 1) + waysToLay(length - 2);  //@ ask
}
`,
      },
    },
    {
      id: 'by-pairs',
      name: 'Sort the ways by their number of pairs',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'The table of choices has a row for each number of things and a column for each number of pairs, about 1,400 cells for 75 metres.',
      idea: [
        'Slabs along the path always come as a pair. So a covered path is a row of things: slabs across, each 1 metre long, and pairs, each 2 metres long.',
        'With 2 pairs on 6 metres, 2 slabs lie across, and that makes 4 things. The only question is which 2 of the 4 things are the pairs, and there are 6 ways to choose them. Do this for each possible number of pairs and add up.',
        'How many ways there are to choose comes from a small table. The last thing is a pair or it is not, so each cell is the sum of two cells in the row above.',
      ],
      right: 'If you know for each thing in the row whether it is a pair, you know the whole path, and every such row fits exactly. So the ways with a certain number of pairs are as many as the choices. Two different numbers of pairs never give the same path, so the counts can be added.',
      use: 'When you also want to know how many ways have a certain number of pairs. For the total alone the next way is shorter.',
      views: { all: { type: 'set', label: 'all ways: | is a slab across, == is a pair along' } },
      *steps({ length }) {
        const list = textsFor(length)[length].sort((a, b) => pairsIn(a) - pairsIn(b)), most = length >> 1
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, all: { cells: list, tone } })
        yield draw(length > 2 ? 'choose' : [], 'Seen from above, each way is a row of slabs across and pairs along. Sort them by the number of pairs.', {})
        let total = 0
        for (let pairs = 0; pairs <= most; pairs++) {
          const group = list.filter((t) => pairsIn(t) === pairs), things = length - pairs
          total += group.length
          yield draw('add', `${pairs && pairs === things ? `${pairs === 1 ? 'One pair covers' : `${pairs} pairs cover`} the whole path. That is 1 way.` : `${pairs === 0 ? 'No pair' : pairs === 1 ? 'One pair' : `${pairs} pairs`}: `}${pairs === 0 ? `all ${things} slabs lie across. That is 1 way.` : pairs === things ? '' : `${things} things lie in a row, and ${pairs === 1 ? 'one of them is the pair' : `${pairs} of them are pairs`}. ${ways(group.length)} to choose.`}`.replace('all 1 slabs lie', 'the only slab lies'), { total }, { now: group, kept: list.filter((t) => pairsIn(t) < pairs) })
        }
        yield draw('end', `There is no room for more pairs. Together that makes ${ways(total)}.`, { total }, { good: list })
        return total
      },
      code: {
        python: `
def ways_to_lay(length):
    choose = [[1] * (length + 1) for _ in range(length + 1)]
    for things in range(1, length + 1):
        for pairs in range(1, min(things, length - things + 1)):
            above = choose[things - 1]
            choose[things][pairs] = above[pairs - 1] + above[pairs]  #@ choose
    total = 0
    for pairs in range(length // 2 + 1):
        total += choose[length - pairs][pairs]   #@ add
    return total                                 #@ end
`,
        js: `
function waysToLay(length) {
  const choose = Array.from({ length: length + 1 }, () => new Array(length + 1).fill(1));
  for (let things = 1; things <= length; things++) {
    for (let pairs = 1; pairs < things && pairs <= length - things; pairs++) {
      const above = choose[things - 1];
      choose[things][pairs] = above[pairs - 1] + above[pairs];  //@ choose
    }
  }
  let total = 0;
  for (let pairs = 0; 2 * pairs <= length; pairs++) {
    total += choose[length - pairs][pairs];      //@ add
  }
  return total;                                  //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static long waysToLay(int length) {
    long[][] choose = new long[length + 1][length + 1];
    for (long[] row : choose) Arrays.fill(row, 1);
    for (int things = 1; things <= length; things++) {
      for (int pairs = 1; pairs < things && pairs <= length - things; pairs++) {
        long[] above = choose[things - 1];
        choose[things][pairs] = above[pairs - 1] + above[pairs];  //@ choose
      }
    }
    long total = 0;
    for (int pairs = 0; 2 * pairs <= length; pairs++) {
      total += choose[length - pairs][pairs];    //@ add
    }
    return total;                                //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long waysToLay(int length) {
  vector<vector<long long>> choose(length + 1, vector<long long>(length + 1, 1));
  for (int things = 1; things <= length; things++) {
    for (int pairs = 1; pairs < things && pairs <= length - things; pairs++) {
      const auto& above = choose[things - 1];
      choose[things][pairs] = above[pairs - 1] + above[pairs];  //@ choose
    }
  }
  long long total = 0;
  for (int pairs = 0; 2 * pairs <= length; pairs++) {
    total += choose[length - pairs][pairs];      //@ add
  }
  return total;                                  //@ end
}
`,
      },
    },
    {
      id: 'metre-by-metre',
      name: 'Let the path grow metre by metre',
      time: 'O(n)', space: 'O(1)',
      cost: 'One addition for each metre, 75 at most. Only the last two counts are kept.',
      idea: [
        'The rule is the same: a path ends with a slab across or with a pair along. But begin with the shortest path and go up, so that both numbers you need are there already.',
        'Put a slab across behind each way for the length before, and a pair along behind each way for the length before that. This gives all ways for the new length, each one once.',
      ],
      right: 'The ways that end with a slab across are exactly the ways for 1 metre less, and those that end with a pair are the ways for 2 metres less. There is no third ending: a slab along at the end leaves half a metre of width beside it, and only another slab along fits there.',
      use: 'Always for this question. Whenever a count comes from a fixed number of older counts, keep just those.',
      views: { all: { type: 'set', label: 'all ways: | is a slab across, == is a pair along' } },
      *steps({ length }) {
        const all = textsFor(length)
        yield { at: 'begin', say: 'A path of 1 metre has one way, a slab across. Without any path there is one way as well: lay nothing.', vars: { ways: 1, before: 1 }, all: { cells: all[1], tone: { now: all[1] } } }
        for (let n = 2; n <= length; n++) {
          const across = all[n].filter((t) => t.endsWith('|')), along = all[n].filter((t) => t.endsWith('='))
          yield { at: 'grow', say: `${n} metres: ${ways(across.length)} with a slab across behind ${metres(n - 1)}, ${along.length} with a pair along behind ${n === 2 ? 'nothing' : metres(n - 2)}. Together ${all[n].length}.`, vars: { ways: all[n].length, before: all[n - 1].length }, all: { cells: all[n], tone: { now: across, pair: along } } }
        }
        yield { at: 'end', say: `The path is ${metres(length)} long now. Return ${all[length].length}.`, vars: { ways: all[length].length, before: length > 1 ? all[length - 1].length : 1 }, all: { cells: all[length], tone: { good: all[length] } } }
        return all[length].length
      },
      code: {
        python: `
def ways_to_lay(length):
    before, ways = 1, 1                          #@ begin
    for _ in range(2, length + 1):
        before, ways = ways, ways + before       #@ grow
    return ways                                  #@ end
`,
        js: `
function waysToLay(length) {
  let before = 1, ways = 1;                      //@ begin
  for (let metre = 2; metre <= length; metre++) {
    [before, ways] = [ways, ways + before];      //@ grow
  }
  return ways;                                   //@ end
}
`,
        java: `
class Solution {
  static long waysToLay(int length) {
    long before = 1, ways = 1;                   //@ begin
    for (int metre = 2; metre <= length; metre++) {
      long longer = ways + before;               //@ grow
      before = ways;                             //@ grow
      ways = longer;                             //@ grow
    }
    return ways;                                 //@ end
  }
}
`,
        cpp: `
long long waysToLay(int length) {
  long long before = 1, ways = 1;                //@ begin
  for (int metre = 2; metre <= length; metre++) {
    long long longer = ways + before;            //@ grow
    before = ways;                               //@ grow
    ways = longer;                               //@ grow
  }
  return ways;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Doubles with each metre',
      js: `
function waysToLay(length) {
  return 2 ** (length - 1);
}
`,
    },
    {
      name: 'Counts a pair twice',
      js: `
function waysToLay(length) {
  let before = 1, ways = 1;
  for (let metre = 2; metre <= length; metre++) {
    [before, ways] = [ways, ways + 2 * before];
  }
  return ways;
}
`,
    },
    {
      name: 'Counts mirror images once',
      js: `
function waysToLay(length) {
  const ways = [1, 1];
  for (let metre = 2; metre <= length; metre++) ways[metre] = ways[metre - 1] + ways[metre - 2];
  const half = length >> 1;
  const alike = length % 2 ? ways[half] : ways[half] + ways[half - 1];
  return (ways[length] + alike) / 2;
}
`,
    },
    {
      name: 'Is one metre behind',
      js: `
function waysToLay(length) {
  let before = 0, ways = 1;
  for (let metre = 2; metre <= length; metre++) {
    [before, ways] = [ways, ways + before];
  }
  return ways;
}
`,
    },
    {
      name: 'Adds up in 32 bits',
      js: `
function waysToLay(length) {
  let before = 1, ways = 1;
  for (let metre = 2; metre <= length; metre++) {
    [before, ways] = [ways, (ways + before) | 0];
  }
  return ways;
}
`,
    },
  ],
  mistakes: [
    { title: 'Guessing that it doubles', text: 'The first lengths give 1 and 2, which looks like doubling. But not every way can be made longer in two ways by one metre: a pair needs two metres of room. Check a guess at the third number at least.', wrong: 'Doubles with each metre', shows: { length: 3 } },
    { title: 'Counting the two slabs of a pair', text: 'Swapping the upper and the lower slab of a pair changes nothing you can see. So a pair is one way to cover two metres, not two.', wrong: 'Counts a pair twice', shows: { length: 2 } },
    { title: 'Forgetting the empty path', text: 'For 2 metres a pair stands behind nothing, and nothing counts as one way. If the row of numbers begins with 0 there, every answer belongs to a path that is 1 metre shorter.', wrong: 'Is one metre behind', shows: { length: 2 } },
    { title: 'An int for the answer', text: 'The counts grow by more than half with each metre. At 46 metres they pass 2,147,483,647, the largest number in 32 bits, and turn negative.' },
  ],
  questions: [
    { q: 'Are these the Fibonacci numbers?', a: 'Yes. Each count is the sum of the two before it, and the row begins with 1, 2, 3, 5, 8. The same numbers count the ways up a staircase with steps of one or two.' },
    { q: 'Can two slabs along the path be shifted against each other?', a: 'Not in a path of width 2. Take the first place where that happens. In front of the slab that begins later a single field stays open, with stone on all sides, and no slab is small enough for it.' },
    { q: 'What if the path is 3 metres wide?', a: 'Then slabs along can be shifted, and the rule gets longer. An odd length has no way at all, because the number of fields is odd. For any width you remember the shape of the edge.' },
    { q: 'What if the path is a billion metres long?', a: 'The count has over 200 million digits then, so only its remainder is asked for. The step from two counts to the next two can be written as a small table of four numbers, and multiplying such tables by themselves doubles the length each time. About 30 doublings are enough.' },
  ],
  related: ['ways-to-climb-the-stairs', 'fill-a-board-with-dominoes', 'each-number-is-the-sum-of-the-three-before', 'chains-without-three-alike-in-a-row'],
}
