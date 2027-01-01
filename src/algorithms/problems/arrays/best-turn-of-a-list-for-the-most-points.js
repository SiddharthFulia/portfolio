const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : `${xs[0]}`)
const others = (x) => (x === 0 ? 'nobody' : x === 1 ? '1 other' : `${x} others`)
const children = (x) => (x === 1 ? '1 child' : `${x} children`)
const is = (x) => `${children(x)} ${x === 1 ? 'is' : 'are'}`
// The row as it is read when a child begins, and the places at which somebody is content
const turned = (waits, start) => [...waits.slice(start), ...waits.slice(0, start)]
const content = (row) => row.flatMap((w, before) => (w <= before ? [before] : []))
// The children keep their cells while the row turns, so that one sees them move
const ids = (n, start) => range(0, n).map((i) => `c${(start + i) % n}`)
// The starts at which child i is content, in the order of the ring
const starts = (waits, i) => range(1, waits.length - waits[i] + 1).map((d) => (i + d) % waits.length)

export default {
  rank: 1011,
  title: 'Best turn of a list for the most points',
  also: ['smallest rotation with the highest score', 'rotate an array for the best score', 'best starting point in a circle'],
  level: 'hard',
  parts: { arrays: 'prefix-sums' },
  tags: ['difference array', 'remainders', 'prefix sums'],
  topics: ['arrays'],
  about: 'Children round a table read aloud in turn, and the shy ones want to hear some others first. Which child should begin?',

  task: [
    'Some children sit round a table, numbered from 0. They read aloud one after the other: one child begins, then the one with the next number, after the last child comes child 0, until each has read once.',
    'The list `waits` says for each child how many others it wants to hear before its own turn. A child is content if at least that many have read before it. If it wants to hear as many as there are children, or more, it can never be content.',
    'So the list is turned until the child who begins stands in front, and each content child is a point. Return the number of the child who has to begin for the most points. If several are equally good, return the smallest number.',
  ],
  call: {
    name: 'bestStart',
    takes: { waits: { type: 'int[]', label: 'Others each child wants to hear', min: 0, max: 1000000, least: 1, upTo: 200000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { waits: [2, 3, 2, 5, 4, 0] }, out: 4, why: 'If child 4 begins, the children read in the order 4, 5, 0, 1, 2, 3. Child 4 hears nobody before it, but wanted 4. The other five are content. With any other start there are four at most.' },
    { in: { waits: [3, 0, 3, 0] }, out: 1, why: 'With child 1 or child 3 at the beginning three children are content, with the other two only two. The smaller number counts.' },
    { in: { waits: [1, 5, 0] }, out: 1, why: 'Child 1 wants to hear 5 others, and there are only 2. So it may as well begin: then child 2 and child 0 are content. Child 2 as the first one gives two points as well.' },
  ],
  limits: [
    { is: '1 to 200,000 children', so: 'Every start with every child makes 40 billion comparisons.' },
    { is: 'Each wants to hear 0 to 1,000,000 others', so: 'Some wishes can never be kept, in no round. Watch what a remainder makes of them.' },
  ],
  hints: [
    'Look at one child alone. For which starts is it content, and how do these starts lie round the table?',
    'A child that wants to hear w others is content in n − w starts. The first of them is the child right after it, and the others follow in a row.',
    'Now you have a run of starts for each child, and some of them go on from 0 behind the last number. You want the start that lies in the most runs. How do you add up many runs without writing each of them out?',
  ],
  asks: {
    views: { order: { type: 'row', label: 'wishes, and above each how many have read before' } },
    *steps({ waits }) {
      const n = waits.length, draw = (say, start, tone = {}) => ({ say, order: { cells: turned(waits, start), ids: ids(n, start), tone } })
      yield draw('Six children and how many others each of them wants to hear first. Here child 0 begins.', 0)
      yield draw('The small numbers say how many have read before. The third child wants 2 and hears 2: content.', 0, { good: [2] })
      yield draw('The child before it wants to hear 3 others and hears only one. It gets no point.', 0, { good: [2], bad: [1] })
      yield draw('With child 0 at the beginning three children are content.', 0, { good: content(waits) })
      yield draw('Now child 1 begins, and child 0 reads last. That makes two points.', 1, { good: content(turned(waits, 1)) })
      yield draw('With child 4 at the beginning there are five. No other start gives as many, so return 4.', 4, { good: content(turned(waits, 4)) })
    },
  },
  hidden: [
    { name: 'One child who wants nothing', in: { waits: [0] }, breaks: 'Dividing the round into a part before and a part behind the child. Here both are empty, and the answer is 0.' },
    { name: 'Nobody can be content', in: { waits: [4, 5, 4] }, breaks: 'Taking the remainder of a wish that is too large. 4 others among 3 children becomes 1, as if a single one were enough.', catches: ['Takes a wish that is too large for a small one'] },
    { name: 'Everybody wants one before', in: { waits: [1, 1, 1, 1] }, breaks: 'Returning the last of several equal starts. Whoever begins is the only one who is not content.', catches: ['Takes the last of several equal starts'] },
    { name: 'Just enough have read', in: { waits: [0, 1, 2, 3, 0] }, breaks: 'Asking for more others than the child wants. Each of the first four hears exactly as many as it wished for.', catches: ['Wants to hear one more'] },
    { name: 'The run goes past the end', in: { waits: [3, 2, 1, 1] }, breaks: 'Cutting off a run of good starts at the last number. The last child is content for the starts 0, 1 and 2, and all three lie behind it.', catches: ['Cuts a run off at the end of the list'] },
    { name: 'Only one child can be content', in: { waits: [4, 3, 7, 7] }, breaks: 'Starting the search with a best of 1 point. No start has more than that, and only with child 2 in front there is one.', catches: ['Takes a wish that is too large for a small one'] },
    { name: 'The last child begins', in: { waits: [1, 2, 3, 0] }, breaks: 'Counting the turn in the other direction. One step to the right is three to the left, and here only three to the left is best.', catches: ['Counts the turn in the other direction', 'Returns how many are content'] },
    { name: 'Largest size, exactly one good start', size: 200000, make: (r, n) => ({ waits: range(0, n).map((i) => (i - (n - 3) + n) % n) }), want: ({ waits: { length: n } }) => n - 3, breaks: 'Trying every start. Everybody is content for one start only, and it comes near the end.', catches: ['each-start', 'Counts the turn in the other direction', 'Wants to hear one more'] },
    { name: 'Largest size, nobody wants to wait', size: 200000, make: (r, n) => ({ waits: Array(n).fill(0) }), want: () => 0, breaks: 'Returning the last best start. All of them are equally good, and every run goes once round the whole table.', catches: ['each-start', 'Takes the last of several equal starts'] },
    { name: 'Largest size, all want to read last', size: 200000, make: (r, n) => ({ waits: Array(n).fill(n - 1) }), want: () => 0, breaks: 'Runs of length 1. One child is content for every start, and a run that is one too short or too long changes that.', catches: ['each-start', 'Takes the last of several equal starts'] },
    { name: 'Largest size, wishes too large', size: 200000, make: (r, n) => ({ waits: range(0, n).map((i) => [n >> 1, 2 * n + ((i + n - (n >> 2)) % n), 1000000][i % 3]) }), breaks: 'Counting children who can never be content. Two out of three want to hear more others than there are.', catches: ['each-start', 'Takes a wish that is too large for a small one'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Trying every start. Two numbers a child are enough to add all the runs up.', catches: ['each-start', 'Cuts a run off at the end of the list'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ waits: r.list(n, () => (r.chance(0.12) ? r.int(n, n > 8 ? 1000000 : n + 2) : r.int(0, n - 1))) }),
  worst: (n) => ({ waits: range(0, n).map((i) => (i * 7) % n) }),

  approaches: [
    {
      id: 'each-start',
      name: 'Let every child begin once',
      time: 'O(n²)', space: 'O(1)',
      cost: 'n starts, and for each of them n children. For 200,000 children that is 40 billion comparisons.',
      idea: [
        'Choose who begins. Then the number of others who have read before is 0 for this child, 1 for the next one, and so on round the table. Compare it with the wish of each child and count.',
        'Do this for every start, from child 0 on. Take a new start only when it is better than the best one so far, then the smallest number wins among equals.',
      ],
      right: 'Each child is the first one exactly once, so no start is missing. For a start, the child at step `before` of the round hears exactly `before` others, and that is the number its wish is compared with.',
      use: 'For rounds of up to a few thousand, and as a test for the quick ways.',
      views: { order: { type: 'row', label: 'wishes, and above each how many have read before' } },
      *steps({ waits }) {
        const n = waits.length
        let best = -1, start = 0
        yield { at: 'begin', say: 'Above each child stands how many have read before it. It is content if its wish is not larger.', vars: { best }, order: { cells: waits, ids: ids(n, 0) } }
        for (let k = 0; k < n; k++) {
          const row = turned(waits, k), good = content(row), more = good.length > best
          if (more) { best = good.length; start = k }
          yield { at: ['count', ...(more ? ['best'] : [])], say: `Child ${k} begins: ${is(good.length)} content${more ? (k ? ', more than before.' : '.') : good.length === best ? `, as many as with child ${start}. The smaller number stays.` : `, fewer than ${best}.`}`, vars: { best, start }, order: { cells: row, ids: ids(n, k), tone: { good } } }
        }
        yield { at: 'end', say: `Everybody has begun once. Child ${start} is the best start.`, vars: { best, start }, order: { cells: turned(waits, start), ids: ids(n, start), tone: { good: content(turned(waits, start)) } } }
        return start
      },
      code: {
        python: `
def best_start(waits):
    n, best, start = len(waits), -1, 0                    #@ begin
    for k in range(n):
        content = 0                                       #@ count
        for before in range(n):                           #@ count
            if waits[(k + before) % n] <= before:         #@ count
                content += 1
        if content > best:                                #@ count
            best, start = content, k                      #@ best
    return start                                          #@ end
`,
        js: `
function bestStart(waits) {
  const n = waits.length;                                 //@ begin
  let best = -1, start = 0;                               //@ begin
  for (let k = 0; k < n; k++) {
    let content = 0;                                      //@ count
    for (let before = 0; before < n; before++) {          //@ count
      if (waits[(k + before) % n] <= before) content++;   //@ count
    }
    if (content > best) {                                 //@ count
      best = content;                                     //@ best
      start = k;                                          //@ best
    }
  }
  return start;                                           //@ end
}
`,
        java: `
class Solution {
  static int bestStart(int[] waits) {
    int n = waits.length, best = -1, start = 0;             //@ begin
    for (int k = 0; k < n; k++) {
      int content = 0;                                      //@ count
      for (int before = 0; before < n; before++) {          //@ count
        if (waits[(k + before) % n] <= before) content++;   //@ count
      }
      if (content > best) {                                 //@ count
        best = content;                                     //@ best
        start = k;                                          //@ best
      }
    }
    return start;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestStart(const vector<int>& waits) {
  int n = waits.size(), best = -1, start = 0;             //@ begin
  for (int k = 0; k < n; k++) {
    int content = 0;                                      //@ count
    for (int before = 0; before < n; before++) {          //@ count
      if (waits[(k + before) % n] <= before) content++;   //@ count
    }
    if (content > best) {                                 //@ count
      best = content;                                     //@ best
      start = k;                                          //@ best
    }
  }
  return start;                                           //@ end
}
`,
      },
    },
    {
      id: 'from-start-to-start',
      name: 'Only follow who changes sides',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk over the children to note when each of them loses its point, and one over the starts.',
      idea: [
        'Let child k begin, and then child k + 1. Child k moves from the front to the very end, and everybody else hears one other child less. No one else changes places.',
        'At the end a child hears all others, so it is content there unless its wish can never be kept. And of those who now hear one less, exactly the children lose their point who heard just as many as they wanted.',
        'Child i hears just its w others when the round begins w places before it. So note once, for each start, how many children are at their limit there. Then the points of the next start follow from those of the last one.',
      ],
      right: 'From one start to the next a child that stays in the row hears one less. So it can only lose its point, and only if it heard exactly as many as it wished for. Each child has one start where this is so, and the list holds it. A child that wants nobody is at its limit as the first one: it is taken off and put back at the end, which is right, since it is content everywhere.',
      use: 'When a window moves on by one place at a time and little changes. It needs no runs that have to be split at the end of the list.',
      views: { order: { type: 'row', label: 'wishes, and above each how many have read before' }, limit: { type: 'row', label: 'limit: how many lose a point after each start' } },
      *steps({ waits }) {
        const n = waits.length, limit = Array(n).fill(0)
        waits.forEach((w, i) => { if (w < n) limit[(i - w + n) % n]++ })
        let points = content(waits).length, best = points, start = 0
        const atLimit = (row) => row.flatMap((w, before) => (w === before ? [before] : []))
        yield { at: 'note', say: `Child 0 begins: ${is(points)} content. Those who hear exactly as many as they want are at their limit, here ${atLimit(waits).length}.`, vars: { points }, order: { cells: waits, ids: ids(n, 0), tone: { good: content(waits), now: atLimit(waits) } }, limit: { cells: limit } }
        for (let k = 0; k + 1 < n; k++) {
          const old = points, mine = waits[k] === 0 ? 1 : 0, lost = limit[k] - mine, won = (waits[k] < n ? 1 : 0) - mine
          points += (waits[k] < n ? 1 : 0) - limit[k]
          const more = points > best, row = turned(waits, k + 1), good = content(row)
          if (more) { best = points; start = k + 1 }
          yield {
            at: ['next', ...(more ? ['best'] : [])],
            say: `Child ${k} goes to the end${waits[k] >= n ? ', but even there it is not content' : won ? ' and is content there' : ', still content'}. The others hear one less, and ${lost ? `${lost} ${lost === 1 ? 'loses its point' : 'lose their points'}` : 'nobody loses a point'}: ${old}${won ? ' + 1' : ''} − ${lost} = ${points}.`,
            vars: { points, best, start }, order: { cells: row, ids: ids(n, k + 1), tone: { good, bad: row.flatMap((w, before) => (before < n - 1 && w === before + 1 ? [before] : [])) } }, limit: { cells: limit, tone: { now: [k] } },
          }
        }
        yield { at: 'end', say: `All starts are through. Child ${start} gives the most points, ${best}.`, vars: { best, start }, order: { cells: turned(waits, start), ids: ids(n, start), tone: { good: content(turned(waits, start)) } }, limit: { cells: limit, tone: {} } }
        return start
      },
      code: {
        python: `
def best_start(waits):
    n, points = len(waits), 0                             #@ note
    limit = [0] * n                                       #@ note
    for i, wish in enumerate(waits):                      #@ note
        if wish < n:                                      #@ note
            limit[(i - wish) % n] += 1                    #@ note
        if wish <= i:                                     #@ note
            points += 1                                   #@ note
    best, start = points, 0                               #@ note
    for k in range(n - 1):
        points -= limit[k]                                #@ next
        if waits[k] < n:                                  #@ next
            points += 1                                   #@ next
        if points > best:                                 #@ next
            best, start = points, k + 1                   #@ best
    return start                                          #@ end
`,
        js: `
function bestStart(waits) {
  const n = waits.length, limit = new Int32Array(n);      //@ note
  let points = 0;                                         //@ note
  for (let i = 0; i < n; i++) {                           //@ note
    if (waits[i] < n) limit[(i - waits[i] + n) % n]++;    //@ note
    if (waits[i] <= i) points++;                          //@ note
  }
  let best = points, start = 0;                           //@ note
  for (let k = 0; k < n - 1; k++) {
    points -= limit[k];                                   //@ next
    if (waits[k] < n) points++;                           //@ next
    if (points > best) {                                  //@ next
      best = points;                                      //@ best
      start = k + 1;                                      //@ best
    }
  }
  return start;                                           //@ end
}
`,
        java: `
class Solution {
  static int bestStart(int[] waits) {
    int n = waits.length, points = 0;                       //@ note
    int[] limit = new int[n];                               //@ note
    for (int i = 0; i < n; i++) {                           //@ note
      if (waits[i] < n) limit[(i - waits[i] + n) % n]++;    //@ note
      if (waits[i] <= i) points++;                          //@ note
    }
    int best = points, start = 0;                           //@ note
    for (int k = 0; k < n - 1; k++) {
      points -= limit[k];                                   //@ next
      if (waits[k] < n) points++;                           //@ next
      if (points > best) {                                  //@ next
        best = points;                                      //@ best
        start = k + 1;                                      //@ best
      }
    }
    return start;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestStart(const vector<int>& waits) {
  int n = waits.size(), points = 0;                       //@ note
  vector<int> limit(n);                                   //@ note
  for (int i = 0; i < n; i++) {                           //@ note
    if (waits[i] < n) limit[(i - waits[i] + n) % n]++;    //@ note
    if (waits[i] <= i) points++;                          //@ note
  }
  int best = points, start = 0;                           //@ note
  for (int k = 0; k < n - 1; k++) {
    points -= limit[k];                                   //@ next
    if (waits[k] < n) points++;                           //@ next
    if (points > best) {                                  //@ next
      best = points;                                      //@ best
      start = k + 1;                                      //@ best
    }
  }
  return start;                                           //@ end
}
`,
      },
    },
    {
      id: 'runs-of-starts',
      name: 'Add up the good starts of each child',
      time: 'O(n)', space: 'O(n)',
      cost: 'At most three marks for each child, then one walk over the n starts that adds the marks up.',
      idea: [
        'Turn the question round. Do not ask how many children a start makes content, ask for which starts one child is content.',
        'If the child right after it begins, a child reads last and hears all n − 1 others. With each later start it hears one less. So its good starts are a run: it begins right after the child and is n − w long. Behind the last number it goes on from 0.',
        'Put +1 where a run begins and −1 right behind its end. If a run goes past the last number, one more +1 at start 0 keeps it open there. Added up from left to right, the marks give the points of every start.',
      ],
      right: 'Child i hears (i − k) mod n others when child k begins. Over the starts i + 1, i + 2 and so on this number falls from n − 1 by one each time, so it is at least w for exactly the first n − w of them. Each child therefore adds 1 to all its good starts and to no other, and the sum at a start counts its content children.',
      use: 'The way to remember. Whenever each thing counts for a run of places, mark the ends of the runs and add up once.',
      views: { table: { type: 'grid', label: 'line: child and its wish, column: who begins' }, change: { type: 'row', label: 'change: marks at the starts' } },
      *steps({ waits }) {
        const n = waits.length, change = Array(n + 1).fill(0), rows = waits.map(() => Array(n).fill('')), done = []
        const top = range(0, n).map(String), left = waits.map((w, i) => `${i}: ${w}`)
        const grid = (tone = {}) => ({ rows: rows.map((r) => [...r]), top, left, tone })
        yield { at: 'begin', say: 'One line for each child, one column for each start. Nothing is marked yet.', vars: { n }, table: grid(), change: { cells: [...change] } }
        for (let i = 0; i < n; i++) {
          const good = n - waits[i], run = starts(waits, i), wrap = good > 0 && run[0] > run.at(-1)
          if (good > 0) {
            change[run[0]]++
            change[run.at(-1) + 1]--
            if (wrap) change[0]++
            for (const k of run) rows[i][k] = 1
          }
          yield {
            at: ['run', ...(good > 0 ? ['mark', ...(wrap ? ['wrap'] : [])] : ['never'])],
            say: good <= 0 ? `Child ${i} wants to hear ${others(waits[i])}. There are only ${n - 1}, so no start is good.` : `Child ${i} wants to hear ${others(waits[i])}, which leaves ${good} good ${good === 1 ? 'start' : 'starts'}: ${good === n ? 'all of them' : list(run)}.${wrap && good < n ? ' The run goes on from 0.' : ''}`,
            vars: { n, good: Math.max(0, good) }, table: grid({ now: run.map((k) => [i, k]), kept: [...done] }), change: { cells: [...change], tone: good > 0 ? { now: [...new Set([...(wrap ? [0] : []), run[0], run.at(-1) + 1])] } : {} },
          }
          done.push(...run.map((k) => [i, k]))
        }
        const points = range(0, n).map((k) => rows.filter((r) => r[k] === 1).length), best = Math.max(...points), start = points.indexOf(best)
        yield {
          at: ['sum', ...(best ? ['best'] : [])], say: `Add the marks up from left to right: ${list(points)} points. ${best ? `The first ${best} stands at start ${start}.` : 'Nobody can ever be content.'}`,
          vars: { best, start }, table: grid({ good: done.filter(([, k]) => best && k === start), kept: done.filter(([, k]) => k !== start) }), change: { cells: [...change], tone: { pair: range(0, start + 1) } },
        }
        yield { at: 'end', say: `Child ${start} should begin.`, vars: { best, start }, table: grid({ good: done.filter(([, k]) => k === start) }), change: { cells: [...change], tone: {} } }
        return start
      },
      code: {
        python: `
def best_start(waits):
    n = len(waits)                                        #@ begin
    change = [0] * (n + 1)                                #@ begin
    for i in range(n):
        good = n - waits[i]                               #@ run
        if good <= 0:                                     #@ run
            continue                                      #@ never
        first, last = (i + 1) % n, (i + good) % n         #@ mark
        change[first] += 1                                #@ mark
        change[last + 1] -= 1                             #@ mark
        if first > last:                                  #@ mark
            change[0] += 1                                #@ wrap
    points = best = start = 0                             #@ sum
    for k in range(n):                                    #@ sum
        points += change[k]                               #@ sum
        if points > best:                                 #@ sum
            best, start = points, k                       #@ best
    return start                                          #@ end
`,
        js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1); //@ begin
  for (let i = 0; i < n; i++) {
    const good = n - waits[i];                            //@ run
    if (good <= 0) continue;                              //@ run never
    const first = (i + 1) % n, last = (i + good) % n;     //@ mark
    change[first]++;                                      //@ mark
    change[last + 1]--;                                   //@ mark
    if (first > last) change[0]++;                        //@ mark wrap
  }
  let points = 0, best = 0, start = 0;                    //@ sum
  for (let k = 0; k < n; k++) {                           //@ sum
    points += change[k];                                  //@ sum
    if (points > best) {                                  //@ sum
      best = points;                                      //@ best
      start = k;                                          //@ best
    }
  }
  return start;                                           //@ end
}
`,
        java: `
class Solution {
  static int bestStart(int[] waits) {
    int n = waits.length;                                   //@ begin
    int[] change = new int[n + 1];                          //@ begin
    for (int i = 0; i < n; i++) {
      int good = n - waits[i];                              //@ run
      if (good <= 0) continue;                              //@ run never
      int first = (i + 1) % n, last = (i + good) % n;       //@ mark
      change[first]++;                                      //@ mark
      change[last + 1]--;                                   //@ mark
      if (first > last) change[0]++;                        //@ mark wrap
    }
    int points = 0, best = 0, start = 0;                    //@ sum
    for (int k = 0; k < n; k++) {                           //@ sum
      points += change[k];                                  //@ sum
      if (points > best) {                                  //@ sum
        best = points;                                      //@ best
        start = k;                                          //@ best
      }
    }
    return start;                                           //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestStart(const vector<int>& waits) {
  int n = waits.size();                                   //@ begin
  vector<int> change(n + 1);                              //@ begin
  for (int i = 0; i < n; i++) {
    int good = n - waits[i];                              //@ run
    if (good <= 0) continue;                              //@ run never
    int first = (i + 1) % n, last = (i + good) % n;       //@ mark
    change[first]++;                                      //@ mark
    change[last + 1]--;                                   //@ mark
    if (first > last) change[0]++;                        //@ mark wrap
  }
  int points = 0, best = 0, start = 0;                    //@ sum
  for (int k = 0; k < n; k++) {                           //@ sum
    points += change[k];                                  //@ sum
    if (points > best) {                                  //@ sum
      best = points;                                      //@ best
      start = k;                                          //@ best
    }
  }
  return start;                                           //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts the turn in the other direction',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - waits[i];
    if (good <= 0) continue;
    const first = (i + 1) % n, last = (i + good) % n;
    change[first]++;
    change[last + 1]--;
    if (first > last) change[0]++;
  }
  const points = [];
  let sum = 0;
  for (let k = 0; k < n; k++) points.push(sum += change[k]);
  let best = 0;
  for (let k = 1; k < n; k++) if (points[(n - k) % n] > points[(n - best) % n]) best = k;
  return best;
}
`,
    },
    {
      name: 'Takes the last of several equal starts',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - waits[i];
    if (good <= 0) continue;
    const first = (i + 1) % n, last = (i + good) % n;
    change[first]++;
    change[last + 1]--;
    if (first > last) change[0]++;
  }
  let points = 0, best = 0, start = 0;
  for (let k = 0; k < n; k++) {
    points += change[k];
    if (points >= best) { best = points; start = k; }
  }
  return start;
}
`,
    },
    {
      name: 'Wants to hear one more',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - waits[i] - 1;
    if (good <= 0) continue;
    const first = (i + 1) % n, last = (i + good) % n;
    change[first]++;
    change[last + 1]--;
    if (first > last) change[0]++;
  }
  let points = 0, best = 0, start = 0;
  for (let k = 0; k < n; k++) {
    points += change[k];
    if (points > best) { best = points; start = k; }
  }
  return start;
}
`,
    },
    {
      name: 'Cuts a run off at the end of the list',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(2 * n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - waits[i];
    if (good <= 0) continue;
    change[i + 1]++;
    change[i + good + 1]--;
  }
  let points = 0, best = 0, start = 0;
  for (let k = 0; k < n; k++) {
    points += change[k];
    if (points > best) { best = points; start = k; }
  }
  return start;
}
`,
    },
    {
      name: 'Takes a wish that is too large for a small one',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - (waits[i] % n);
    const first = (i + 1) % n, last = (i + good) % n;
    change[first]++;
    change[last + 1]--;
    if (first > last) change[0]++;
  }
  let points = 0, best = 0, start = 0;
  for (let k = 0; k < n; k++) {
    points += change[k];
    if (points > best) { best = points; start = k; }
  }
  return start;
}
`,
    },
    {
      name: 'Returns how many are content',
      js: `
function bestStart(waits) {
  const n = waits.length, change = new Int32Array(n + 1);
  for (let i = 0; i < n; i++) {
    const good = n - waits[i];
    if (good <= 0) continue;
    const first = (i + 1) % n, last = (i + good) % n;
    change[first]++;
    change[last + 1]--;
    if (first > last) change[0]++;
  }
  let points = 0, best = 0;
  for (let k = 0; k < n; k++) {
    points += change[k];
    if (points > best) best = points;
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning the wrong way', text: 'If child k begins, the children before it go to the end of the list. That is a turn to the left. Who thinks of a turn to the right gets n − k.', wrong: 'Counts the turn in the other direction', shows: { waits: [1, 2, 3, 0] } },
    { title: 'Forgetting that the table is round', text: 'The good starts of a child begin right after it, so for most children they go on from 0. If you cut the run off at the last number, the starts at the beginning of the list get too few points.', wrong: 'Cuts a run off at the end of the list', shows: { waits: [3, 2, 1, 1] } },
    { title: 'Asking for more than the wish', text: 'A child that wants to hear two others is content when exactly two have read. With a strict comparison each run of good starts is one too short.', wrong: 'Wants to hear one more', shows: { waits: [0, 1, 2, 3, 0] } },
    { title: 'Taking a remainder of the wish', text: 'The places go round in a ring, the wishes do not. With three children the wish for 4 others cannot be kept. Its remainder is 1, and that would be a wish which is easy to keep.', wrong: 'Takes a wish that is too large for a small one', shows: { waits: [4, 5, 4] } },
    { title: 'Returning the last best start', text: 'Among equal starts the smallest number is asked for. Going through them from 0 on, only a start that is really better may take the place of the best one.', wrong: 'Takes the last of several equal starts', shows: { waits: [1, 1, 1, 1] } },
  ],
  questions: [
    { q: 'Why are the good starts of a child side by side?', a: 'Move the start on by one child, and everybody except the old first one hears one other less. So from the best start, right after the child itself, the number only falls. Once it is below the wish, it stays below until the round has come back to the child.' },
    { q: 'What is a difference array?', a: 'A list that holds only the changes from one place to the next. To add 1 to a whole run you change two entries, the one where it begins and the one behind its end. Adding up from the left gives the values themselves.' },
    { q: 'I left out the extra mark at start 0, and the answer was still right. Why?', a: 'Because each missing mark makes all starts one point poorer, and the same amount everywhere does not change which one is best. The points themselves are wrong then. What you must not forget is the −1 behind the end of such a run.' },
    { q: 'What if the children have different weights?', a: 'Then a content child brings more than one point. Add and take off its weight instead of 1 at the two ends of its run, the rest stays as it is.' },
  ],
  related: ['add-to-many-ranges', 'rotate-a-list-by-k', 'fewest-strokes-for-walls-with-several-coats', 'largest-sum-in-a-ring'],
}
