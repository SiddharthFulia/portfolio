const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const ABC = 'abcdefghijklmnopqrstuvwxyz'
const FIRST = { letters: 'babaab', arrows: [[2, 4], [1, 0], [0, 2], [1, 2], [4, 3], [5, 3]] }
const spots = (letters) => (letters === FIRST.letters ? { pos: [[0.8, 0.9], [0, 0], [1.6, 0], [3.6, 0], [2.6, 0], [2.8, 0.9]] } : {})
const picture = ({ letters, arrows }) => ({ nodes: [...letters], edges: arrows, notes: Object.fromEntries(range(0, letters.length).map((x) => [x, String(x)])), ...spots(letters) })
// Only the letters that occur, so that the table stays small
const used = (letters) => [...new Set(letters)].sort()
const counts = (row, cols) => cols.filter((c) => row[c]).map((c) => `${row[c]} ${c}`)
// The best way with one line changed, for the wrong answers
const changed = ({ own = 'count[x][k]++; best = Math.max(best, count[x][k]);', pass = 'for (let c = 0; c < 26; c++) count[y][c] = Math.max(count[y][c], count[x][c]);', read = 'next[a].push(b); waits[b]++;', end = 'order.length < n ? -1 : best', order = 'for (let x = 0; x < n; x++) if (waits[x] === 0) order.push(x);', free = 'if (--waits[y] === 0) order.push(y);' }) => `
function mostEqualLetters(letters, arrows) {
  const n = letters.length, next = Array.from({ length: n }, () => []), waits = Array(n).fill(0), order = [];
  for (const [a, b] of arrows) { ${read} }
  ${order}
  const count = Array.from({ length: n }, () => Array(26).fill(0));
  let best = 0;
  for (const x of order) {
    const k = letters.charCodeAt(x) - 97;
    ${own}
    for (const y of next[x]) { ${pass} ${free} }
  }
  return ${end};
}
`

export default {
  rank: 15008,
  title: 'Most equal letters on a way through arrows',
  known: ['topological sort', 'dynamic programming on a DAG'],
  also: ['largest color value in a directed graph', 'most frequent label on a path', 'longest path with 26 counters'],
  level: 'hard',
  sections: ['dp-advanced'],
  parts: { 'graph-search': 'paths-in-a-dag', 'dp-advanced': 'dp-optimisation' },
  tags: ['topological order', 'dynamic programming', 'counting', 'graph'],
  topics: ['topological-sort', 'graphs'],
  about: 'One-way trails join huts, and each hut has a stamp with a letter. How many equal stamps can a single walk collect?',

  task: [
    'In a nature park `n` huts are joined by one-way trails. They are numbered from 0 to `n - 1`, and `letters[i]` is the small letter on the stamp of hut `i`. Each `[a, b]` in `arrows` is a trail from hut `a` to hut `b`.',
    'For a walk you pick any hut to begin with and follow trails for as long as you like, or stay where you are. You get the stamp of each hut on your way, the first and the last one included. The walk is worth as much as its most frequent letter occurs.',
    'Return the worth of the best walk. But if it is possible anywhere in the park to walk round in a circle, one could collect for ever. Return -1 then.',
  ],
  call: {
    name: 'mostEqualLetters',
    takes: {
      letters: { type: 'string', label: 'Letter of each hut', min: 'a', max: 'z', least: 1, upTo: 50000, most: 7 },
      arrows: { type: 'int[][]', label: 'Trails (from, to)', min: 0, max: 49999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ letters, arrows }) {
      if (arrows.some((x) => x.length !== 2)) return 'Each trail needs two huts, such as [1, 0].'
      const far = arrows.flat().find((x) => x >= letters.length)
      if (far !== undefined) return `There is no hut ${far}. With ${letters.length} letters the last hut is ${letters.length - 1}.`
    },
  },
  examples: [
    { in: FIRST, out: 3, why: 'The walk 1, 0, 2, 4, 3 collects a, b, b, a, a. That is three times an a. No walk has three times a b.' },
    { in: { letters: 'kkkkk', arrows: [[4, 2], [2, 0], [3, 1]] }, out: 3, why: 'All five stamps are alike, but no walk reaches them all. The longest one is 4, 2, 0.' },
    { in: { letters: 'xyxz', arrows: [[2, 3], [0, 2], [3, 1], [1, 2]] }, out: -1, why: 'From 2 over 3 and 1 back to 2: this can be walked for ever.' },
  ],
  limits: [
    { is: '1 to 50,000 huts', so: 'There can be far more walks than huts, so trying each of them is out of the question.' },
    { is: '0 to 100,000 trails', so: 'Each trail may be used once for every letter, but not once for every hut.' },
    { is: 'A trail may lead back to its own hut', met: ({ arrows }) => arrows.some(([a, b]) => a === b) },
  ],
  hints: [
    'First count a single letter only, such as the a. What do you have to know about the huts in front of a hut to find the best walk that ends there?',
    'A number may only be passed on when it is final. In which order do the huts become final?',
    'Is it enough to remember the most frequent letter at each hut? Think of a walk with two b at the beginning and three a at the end.',
  ],
  asks: {
    views: { park: { type: 'graph', directed: true, label: 'huts with their stamps and one-way trails' } },
    *steps(input) {
      const draw = (say, tone = {}, paths = {}) => ({ say, park: { ...picture(input), tone, paths } })
      yield draw('Six huts. Each has a stamp with a letter, and each arrow is a trail that leads one way.')
      yield draw('The walk 1, 2, 4 collects a, b and a. Its most frequent letter occurs twice, so it is worth 2.', { now: [1, 2, 4] }, { now: [[1, 2], [2, 4]] })
      yield draw('A longer one: 1, 0, 2, 4, 3 collects a, b, b, a, a. Three times an a, so this walk is worth 3.', { good: [1, 4, 3], kept: [0, 2] }, { good: [[1, 0], [0, 2], [2, 4], [4, 3]] })
      yield draw('There are three b as well, in huts 0, 2 and 5. But no trail leads to hut 5, and from there only 3 can be reached.', { bad: [5], pair: [0, 2] })
      yield draw('There is no way round in a circle, so the answer is a number of stamps: 3.', { good: [1, 4, 3], kept: [0, 2] }, { good: [[1, 0], [0, 2], [2, 4], [4, 3]] })
    },
  },
  hidden: [
    { name: 'One hut, no trail', in: { letters: 'q', arrows: [] }, breaks: 'Counting only at the end of a trail. Without any trail there is still a walk of one hut, and it is worth 1.', catches: ['Counts only where a trail ends'] },
    { name: 'A trail back to its own hut', in: { letters: 'ab', arrows: [[0, 1], [0, 0]] }, breaks: 'Leaving out a trail that begins and ends at the same hut. It is the shortest circle there is.', catches: ['Leaves out trails that lead to their own hut'] },
    { name: 'One hut with a trail round it', in: { letters: 'w', arrows: [[0, 0]] }, breaks: 'Dropping the trail as useless. It leads nowhere new, but it can be walked for ever, and each round brings another stamp.', catches: ['Leaves out trails that lead to their own hut'] },
    { name: 'The circle lies somewhere else', in: { letters: 'aaabb', arrows: [[0, 1], [1, 2], [3, 4], [4, 3]] }, breaks: 'Returning the best count of the huts that were reached. Huts 3 and 4 form a circle, and that alone decides.', catches: ['Forgets to look for a circle'] },
    { name: 'The other letter wins in the end', in: { letters: 'bbaaa', arrows: [[0, 1], [1, 2], [2, 3], [3, 4]] }, breaks: 'Remembering only the leading letter. At hut 2 the b leads with 2 to 1, and so the first a is forgotten.', catches: ['Remembers only the leading letter of each hut'] },
    { name: 'Two ways meet again', in: { letters: 'cddc', arrows: [[0, 1], [0, 2], [1, 3], [2, 3]] }, breaks: 'Adding up what comes in over two trails. Hut 0 would count twice at hut 3, although a walk passes it once.', catches: ['Adds up the walks that meet'] },
    { name: 'The same trail twice', in: { letters: 'ee', arrows: [[0, 1], [0, 1]] }, breaks: 'Adding up over all trails. Two trails from 0 to 1 make no second stamp at hut 0.', catches: ['Adds up the walks that meet'] },
    { name: 'Equal letters, two separate walks', in: { letters: 'ttttt', arrows: [[0, 1], [2, 3], [3, 4]] }, breaks: 'Counting how often a letter occurs in the whole park. Five times a t, but no walk has more than three.', catches: ['Counts the letters of the whole park'] },
    { name: 'Trails against the numbers', in: { letters: 'mmmm', arrows: [[3, 2], [2, 1], [1, 0]] }, breaks: 'Taking the huts in the order of their numbers. Hut 1 would pass on its count before anything has come from 2.', catches: ['Goes through the huts by their numbers'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Adding up where walks meet. Nearly every hut here has several trails that lead in.', catches: ['Adds up the walks that meet', 'Remembers only the leading letter of each hut'] },
    { name: 'Largest size, one long walk', size: 50000, make: 'worst', want: ({ letters }) => Math.ceil(letters.length / 26), breaks: 'Going through all trails again and again until nothing changes. They are listed in pieces of five from back to front, so a round gets only five huts further.', catches: ['repeat-the-trails'] },
    { name: 'Largest size, all letters alike', size: 50000, make: (r, n) => ({ letters: 'z'.repeat(n), arrows: range(0, n - 1).map((i) => [n - 1 - i, n - 2 - i]) }), want: ({ letters }) => letters.length, breaks: 'Recursion from hut to hut, 50,000 deep. And the trails lead against the numbers.', catches: ['Goes through the huts by their numbers'] },
    { name: 'Largest size, a loop at the very end', size: 50000, make: (r, n) => ({ letters: r.word(n, ABC), arrows: range(0, n).map((i) => [i, Math.min(i + 1, n - 1)]) }), want: () => -1, breaks: 'Dropping a trail from a hut to itself. Among 50,000 trails there is a single one, at the last hut, and it decides.', catches: ['Leaves out trails that lead to their own hut', 'repeat-the-trails'] },
    { name: 'Largest size, closed to a circle', size: 50000, make: (r, n) => ({ letters: r.word(n, ABC), arrows: range(0, n).map((i) => [n - 1 - i, (n - i) % n]) }), want: () => -1, breaks: 'Going round until nothing changes, without an end. Here the counts can grow for ever, and so the work has to stop by itself.', catches: ['Forgets to look for a circle', 'repeat-the-trails'] },
  ],
  random(r, n = r.int(1, 7)) {
    const few = n <= 7, letters = r.word(n, few ? 'abc'.slice(0, r.int(1, 3)) : ABC.slice(0, 6)), place = r.shuffle(range(0, n))
    // Trails follow an order thrown by chance. In small parks a few of them lead back.
    const arrows = r.list(few ? r.int(0, 8) : 2 * n, () => {
      let a = r.int(0, n - 1), b = few ? r.int(0, n - 1) : Math.min(n - 1, a + r.int(1, 40))
      if (a === b && !(few && r.chance(0.1))) { if (a) b = a - 1; else b = Math.min(1, n - 1) }
      if (a > b && !(few && r.chance(0.06))) [a, b] = [b, a]
      return [a, b]
    }).filter(([a, b]) => few || a < b)
    while (!few && arrows.length < 2 * n) { const a = r.int(0, n - 2); arrows.push([a, a + 1]) }
    if (!few) arrows.sort((x, y) => x[0] - y[0])
    return { letters, arrows: arrows.map(([a, b]) => [place[a], place[b]]) }
  },
  worst: (n) => ({ letters: range(0, n).map((i) => ABC[i % 26]).join(''), arrows: range(0, Math.ceil((n - 1) / 5)).reverse().flatMap((k) => range(5 * k, Math.min(5 * k + 5, n - 1)).map((i) => [i, i + 1])) }),

  approaches: [
    {
      id: 'repeat-the-trails',
      name: 'Repeat all trails until nothing changes',
      time: 'O(26 · n · m)', space: 'O(26 · n)',
      cost: 'One round looks at m trails with 26 letters each. If the trails are listed in a bad order, n rounds are needed: for 50,000 huts and as many trails that makes 65 billion comparisons.',
      idea: [
        'Keep a table with a row for each hut: how often can each letter occur at most on a walk that **ends here**? At first a hut knows only its own stamp.',
        'Go through the trails. What is known at the beginning of a trail, with the stamp of its end added, is possible at the end as well. Write down every count that gets larger by this.',
        'Repeat it until a whole round changes nothing. If even round n still changes something, there is a circle.',
      ],
      right: 'After k rounds all walks with up to k trails are taken into account. Without a circle no walk has more than n - 1 trails, so round n at the latest changes nothing. With a circle every round changes something: if all counts round the circle stood still, each would have to be larger than itself, as every hut adds a stamp.',
      use: 'For small parks, or when the trails are listed in a good order anyway. It is short and needs no second list.',
      views: { park: { type: 'graph', directed: true, label: 'huts, trails, and the number of each hut' }, table: { type: 'grid', look: 'table', label: 'best counts of walks that end here' } },
      *steps({ letters, arrows }) {
        const n = letters.length, cols = used(letters), rows = [...letters].map((own) => Object.fromEntries(cols.map((c) => [c, Number(c === own)])))
        const draw = (at, say, vars, tone = {}, cells = [], paths = {}) => ({ at, say, vars, park: { ...picture({ letters, arrows }), tone, paths }, table: { rows: rows.map((r) => cols.map((c) => r[c])), left: range(0, n).map(String), top: cols, tone: { now: cells } } })
        yield draw('own', 'At first each hut knows only its own stamp: a single 1 in every row.', {})
        for (let round = 1; round <= n; round++) {
          let hits = 0
          for (const [a, b] of arrows) {
            const cells = []
            for (const [k, c] of cols.entries()) { const more = rows[a][c] + Number(c === letters[b]); if (more > rows[b][c]) { rows[b][c] = more; cells.push([b, k]) } }
            if (!cells.length) continue
            hits++
            yield draw('better', `Round ${round}, trail from ${a} to ${b}: with its own ${letters[b]} hut ${b} can have ${list(counts(rows[b], cols))} now.`, { round }, { pair: [a], now: [b] }, cells, { now: [[a, b]] })
          }
          if (!hits) {
            const best = Math.max(...rows.flatMap((r) => Object.values(r)))
            const top = rows.flatMap((r, x) => cols.flatMap((c, k) => (r[c] === best ? [[x, k]] : [])))
            yield draw('still', `Round ${round} changes nothing, so the table is final. Its largest number is ${best}.`, { round }, {}, top)
            return best
          }
        }
        yield draw('circle', `Even round ${n} has changed something, and no walk without a circle is that long. So there is a circle.`, { round: n })
        return -1
      },
      code: {
        python: `
def most_equal_letters(letters, arrows):
    n = len(letters)
    own = [ord(c) - 97 for c in letters]
    count = [[0] * 26 for _ in range(n)]         #@ own
    for x in range(n):                           #@ own
        count[x][own[x]] = 1                     #@ own

    for _ in range(n):
        changed = False
        for a, b in arrows:
            for c in range(26):
                more = count[a][c] + (c == own[b])
                if more > count[b][c]:
                    count[b][c] = more           #@ better
                    changed = True               #@ better
        if not changed:
            return max(max(row) for row in count)    #@ still
    return -1                                    #@ circle
`,
        js: `
function mostEqualLetters(letters, arrows) {
  const n = letters.length;
  const own = Array.from(letters, (c) => c.charCodeAt(0) - 97);
  const count = Array.from({ length: n }, () => Array(26).fill(0));    //@ own
  for (let x = 0; x < n; x++) count[x][own[x]] = 1;                    //@ own

  for (let round = 0; round < n; round++) {
    let changed = false;
    for (const [a, b] of arrows) {
      for (let c = 0; c < 26; c++) {
        const more = count[a][c] + (c === own[b] ? 1 : 0);
        if (more > count[b][c]) {
          count[b][c] = more;                                          //@ better
          changed = true;                                              //@ better
        }
      }
    }
    if (!changed) {
      let best = 0;                                                    //@ still
      for (const row of count) best = Math.max(best, ...row);          //@ still
      return best;                                                     //@ still
    }
  }
  return -1;                                                           //@ circle
}
`,
        java: `
class Solution {
  static int mostEqualLetters(String letters, int[][] arrows) {
    int n = letters.length();
    int[][] count = new int[n][26];                                    //@ own
    for (int x = 0; x < n; x++) count[x][letters.charAt(x) - 'a'] = 1; //@ own

    for (int round = 0; round < n; round++) {
      boolean changed = false;
      for (int[] arrow : arrows) {
        int[] from = count[arrow[0]], to = count[arrow[1]];
        int own = letters.charAt(arrow[1]) - 'a';
        for (int c = 0; c < 26; c++) {
          int more = from[c] + (c == own ? 1 : 0);
          if (more > to[c]) {
            to[c] = more;                                              //@ better
            changed = true;                                            //@ better
          }
        }
      }
      if (!changed) {
        int best = 0;                                                  //@ still
        for (int[] row : count) for (int k : row) best = Math.max(best, k);    //@ still
        return best;                                                   //@ still
      }
    }
    return -1;                                                         //@ circle
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

int mostEqualLetters(const string& letters, const vector<vector<int>>& arrows) {
  const int n = letters.size();
  vector<array<int, 26>> count(n);                                     //@ own
  for (int x = 0; x < n; x++) {
    count[x].fill(0);                                                  //@ own
    count[x][letters[x] - 'a'] = 1;                                    //@ own
  }

  for (int round = 0; round < n; round++) {
    bool changed = false;
    for (const auto& arrow : arrows) {
      const int a = arrow[0], b = arrow[1], own = letters[b] - 'a';
      for (int c = 0; c < 26; c++) {
        int more = count[a][c] + (c == own ? 1 : 0);
        if (more > count[b][c]) {
          count[b][c] = more;                                          //@ better
          changed = true;                                              //@ better
        }
      }
    }
    if (!changed) {
      int best = 0;                                                    //@ still
      for (const auto& row : count) best = max(best, *max_element(row.begin(), row.end()));    //@ still
      return best;                                                     //@ still
    }
  }
  return -1;                                                           //@ circle
}
`,
      },
    },
    {
      id: 'pass-26-counts-on',
      name: 'Take huts in order, pass on 26 counts',
      time: 'O(26 · (n + m))', space: 'O(26 · n + m)',
      cost: 'Every hut is taken once and every trail used once, with 26 comparisons. For 50,000 huts and 100,000 trails that is under 4 million steps.',
      idea: [
        'For one letter this is a longest walk: each hut adds 1 if it has this letter and 0 if not. The best count at a hut is the best of all huts in front of it, and then its own stamp.',
        'So a hut may pass its count on only when all huts in front of it are done. Keep for each hut the number of trails that still lead in from open huts, and take one where this is 0.',
        'Which letter wins in the end cannot be known on the way, so **26 counts** travel side by side, one for each letter. Every one of them may belong to a different walk.',
      ],
      right: 'When a hut is taken, all huts in front of it have passed on their final counts. The best walk that ends here came through one of them, and its first part was the best there as well, for the same letter. So each entry is exact. A hut on a circle always waits for the one in front of it and is never taken, and without a circle some open hut is always free. So there is a circle if and only if some huts are left over.',
      use: 'For any question about the best walk along arrows without a circle where a few numbers describe a walk.',
      views: { park: { type: 'graph', directed: true, label: 'huts, trails, and the number of each hut' }, table: { type: 'grid', look: 'table', label: 'best counts of walks that end here' } },
      *steps({ letters, arrows }) {
        const n = letters.length, cols = used(letters), rows = [...letters].map(() => Object.fromEntries(cols.map((c) => [c, 0]))), waits = Array(n).fill(0), done = []
        for (const [, b] of arrows) waits[b]++
        const free = range(0, n).filter((x) => !waits[x])
        let best = 0
        const draw = (at, say, tone = {}, cells = {}, paths = {}) => ({ at, say, vars: { best }, park: { ...picture({ letters, arrows }), tone: { kept: done.filter((x) => !(tone.now ?? []).includes(x)), ...tone }, paths }, table: { rows: rows.map((r) => cols.map((c) => r[c])), left: range(0, n).map(String), top: cols, tone: cells } })
        yield draw('wait', free.length ? `No trail leads to ${list(free)}, so ${free.length > 1 ? 'these huts wait' : 'this hut waits'} for nobody and can be taken first.` : 'To every hut leads a trail, so each of them waits for another one.', { pair: free })
        for (const x of free) {
          const k = cols.indexOf(letters[x])
          rows[x][letters[x]]++
          done.push(x)
          const more = rows[x][letters[x]] > best
          best = Math.max(best, rows[x][letters[x]])
          yield draw('own', `${done.length > 1 ? `Hut ${x} is next. With its own stamp it has` : `Take hut ${x}: nothing more can come in. With its own stamp it has`} ${rows[x][letters[x]]} ${letters[x]}.${more && done.length > 1 ? ' That is a new best.' : ''}`, { now: [x] }, { now: [[x, k]] })
          const next = arrows.filter(([a]) => a === x).map(([, b]) => b)
          if (!next.length) continue
          const cells = [], opened = []
          for (const y of next) {
            for (const [i, c] of cols.entries()) if (rows[x][c] > rows[y][c]) { rows[y][c] = rows[x][c]; cells.push([y, i]) }
            if (--waits[y] === 0) { free.push(y); opened.push(y) }
          }
          const goals = [...new Set(next)].sort((a, b) => a - b)
          yield draw(opened.length ? ['pass', 'free'] : 'pass', `Hut ${x} passes its counts on to ${list(goals)}. ${cells.length ? 'The larger number stays.' : 'Nothing there is smaller.'}${opened.length ? ` Now ${list(opened.sort((a, b) => a - b))} ${opened.length > 1 ? 'wait' : 'waits'} for nobody.` : ''}`, { now: [x], pair: goals }, { kept: cols.map((_, i) => [x, i]), now: cells }, { now: goals.map((y) => [x, y]) })
        }
        const left = range(0, n).filter((x) => !done.includes(x))
        yield draw('end', left.length ? `${left.length === 1 ? `Hut ${left[0]} never becomes` : `${list(left)} never become`} free, as a circle keeps ${left.length === 1 ? 'it' : 'them'} waiting. The answer is −1.` : `All huts are taken, so there is no circle. The best count was ${best}.`, left.length ? { bad: left } : { good: range(0, n).filter((x) => rows[x][letters[x]] === best) }, left.length ? {} : { good: rows.flatMap((r, x) => cols.flatMap((c, i) => (r[c] === best ? [[x, i]] : []))) })
        return left.length ? -1 : best
      },
      code: {
        python: `
def most_equal_letters(letters, arrows):
    n = len(letters)
    following, waits = [[] for _ in range(n)], [0] * n
    for a, b in arrows:
        following[a].append(b)
        waits[b] += 1                            #@ wait
    order = [x for x in range(n) if waits[x] == 0]    #@ wait

    count = [[0] * 26 for _ in range(n)]
    best = 0
    for x in order:
        row, own = count[x], ord(letters[x]) - 97
        row[own] += 1                            #@ own
        best = max(best, row[own])               #@ own
        for y in following[x]:
            goal = count[y]                      #@ pass
            for c in range(26):                  #@ pass
                if row[c] > goal[c]:             #@ pass
                    goal[c] = row[c]             #@ pass
            waits[y] -= 1                        #@ pass
            if waits[y] == 0:
                order.append(y)                  #@ free
    return best if len(order) == n else -1       #@ end
`,
        js: `
function mostEqualLetters(letters, arrows) {
  const n = letters.length;
  const next = Array.from({ length: n }, () => []), waits = Array(n).fill(0);
  for (const [a, b] of arrows) {
    next[a].push(b);
    waits[b]++;                                                 //@ wait
  }
  const order = [];                                             //@ wait
  for (let x = 0; x < n; x++) if (waits[x] === 0) order.push(x);    //@ wait

  const count = Array.from({ length: n }, () => Array(26).fill(0));
  let best = 0;
  for (let i = 0; i < order.length; i++) {
    const x = order[i], row = count[x], own = letters.charCodeAt(x) - 97;
    row[own]++;                                                 //@ own
    best = Math.max(best, row[own]);                            //@ own
    for (const y of next[x]) {
      const goal = count[y];                                    //@ pass
      for (let c = 0; c < 26; c++) {                            //@ pass
        if (row[c] > goal[c]) goal[c] = row[c];                 //@ pass
      }
      waits[y]--;                                               //@ pass
      if (waits[y] === 0) order.push(y);                        //@ free
    }
  }
  return order.length === n ? best : -1;                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostEqualLetters(String letters, int[][] arrows) {
    int n = letters.length();
    List<List<Integer>> next = new ArrayList<>();
    for (int x = 0; x < n; x++) next.add(new ArrayList<>());
    int[] waits = new int[n], order = new int[n];
    for (int[] arrow : arrows) {
      next.get(arrow[0]).add(arrow[1]);
      waits[arrow[1]]++;                                        //@ wait
    }
    int size = 0, best = 0;
    for (int x = 0; x < n; x++) if (waits[x] == 0) order[size++] = x;    //@ wait

    int[][] count = new int[n][26];
    for (int i = 0; i < size; i++) {
      int x = order[i], own = letters.charAt(x) - 'a';
      int[] row = count[x];
      row[own]++;                                               //@ own
      best = Math.max(best, row[own]);                          //@ own
      for (int y : next.get(x)) {
        int[] goal = count[y];                                  //@ pass
        for (int c = 0; c < 26; c++) {                          //@ pass
          goal[c] = Math.max(goal[c], row[c]);                  //@ pass
        }
        waits[y]--;                                             //@ pass
        if (waits[y] == 0) order[size++] = y;                   //@ free
      }
    }
    return size == n ? best : -1;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <string>
#include <vector>
using namespace std;

int mostEqualLetters(const string& letters, const vector<vector<int>>& arrows) {
  const int n = letters.size();
  vector<vector<int>> next(n);
  vector<int> waits(n, 0), order;
  for (const auto& arrow : arrows) {
    next[arrow[0]].push_back(arrow[1]);
    waits[arrow[1]]++;                                          //@ wait
  }
  for (int x = 0; x < n; x++) if (waits[x] == 0) order.push_back(x);    //@ wait

  vector<array<int, 26>> count(n, array<int, 26>{});
  int best = 0;
  for (int i = 0; i < (int)order.size(); i++) {
    const int x = order[i], own = letters[x] - 'a';
    count[x][own]++;                                            //@ own
    best = max(best, count[x][own]);                            //@ own
    for (int y : next[x]) {
      for (int c = 0; c < 26; c++) {                            //@ pass
        count[y][c] = max(count[y][c], count[x][c]);            //@ pass
      }
      waits[y]--;                                               //@ pass
      if (waits[y] == 0) order.push_back(y);                    //@ free
    }
  }
  return (int)order.size() == n ? best : -1;                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Remembers only the leading letter of each hut',
      js: `
function mostEqualLetters(letters, arrows) {
  const n = letters.length, next = Array.from({ length: n }, () => []), waits = Array(n).fill(0), order = [];
  for (const [a, b] of arrows) { next[a].push(b); waits[b]++; }
  for (let x = 0; x < n; x++) if (waits[x] === 0) order.push(x);
  const lead = Array.from(letters, () => ['', 0]);
  let best = 0;
  for (const x of order) {
    if (lead[x][0] === letters[x]) lead[x] = [letters[x], lead[x][1] + 1];
    else if (lead[x][1] <= 1) lead[x] = [letters[x], 1];
    best = Math.max(best, lead[x][1]);
    for (const y of next[x]) {
      if (lead[x][1] > lead[y][1]) lead[y] = lead[x];
      if (--waits[y] === 0) order.push(y);
    }
  }
  return order.length < n ? -1 : best;
}
`,
    },
    { name: 'Adds up the walks that meet', js: changed({ pass: 'for (let c = 0; c < 26; c++) count[y][c] += count[x][c];' }) },
    { name: 'Forgets to look for a circle', js: changed({ end: 'best' }) },
    { name: 'Leaves out trails that lead to their own hut', js: changed({ read: 'if (a !== b) { next[a].push(b); waits[b]++; }' }) },
    { name: 'Goes through the huts by their numbers', js: changed({ order: 'for (let x = 0; x < n; x++) order.push(x);', free: 'waits[y]--;', end: 'waits.some((w) => w > 0) ? -1 : best' }) },
    { name: 'Counts only where a trail ends', js: changed({ own: 'count[x][k]++;', pass: 'for (let c = 0; c < 26; c++) count[y][c] = Math.max(count[y][c], count[x][c]); best = Math.max(best, count[y][letters.charCodeAt(y) - 97] + 1);' }) },
    {
      name: 'Counts the letters of the whole park',
      js: `
function mostEqualLetters(letters, arrows) {
  const n = letters.length, next = Array.from({ length: n }, () => []), waits = Array(n).fill(0), order = [], count = {};
  for (const [a, b] of arrows) { next[a].push(b); waits[b]++; }
  for (let x = 0; x < n; x++) if (waits[x] === 0) order.push(x);
  for (const x of order) for (const y of next[x]) if (--waits[y] === 0) order.push(y);
  for (const c of letters) count[c] = (count[c] ?? 0) + 1;
  return order.length < n ? -1 : Math.max(...Object.values(count));
}
`,
    },
  ],
  mistakes: [
    { title: 'Following the leader', text: 'The letter that leads at a hut need not win in the end. Two b in front do not help if three a follow. Since nobody knows the winner beforehand, all 26 counts have to travel along.', wrong: 'Remembers only the leading letter of each hut', shows: { letters: 'bbaaa', arrows: [[0, 1], [1, 2], [2, 3], [3, 4]] } },
    { title: 'Adding instead of comparing', text: 'Where two trails meet, a walk comes over one of them only. So the larger count stays, and the other one is forgotten.', wrong: 'Adds up the walks that meet', shows: { letters: 'cddc', arrows: [[0, 1], [0, 2], [1, 3], [2, 3]] } },
    { title: 'A circle that nobody notices', text: 'Huts on a circle are never free, and so the loop ends without having seen them. Nothing crashes. Count the huts that were taken and compare with n.', wrong: 'Forgets to look for a circle', shows: { letters: 'aab', arrows: [[1, 2], [2, 1]] } },
    { title: 'Trusting the numbers of the huts', text: 'A trail may lead from a large number to a small one. Then a hut passes on a count that is not final, and the rest of the walk is lost.', wrong: 'Goes through the huts by their numbers', shows: { letters: 'mmm', arrows: [[2, 1], [1, 0]] } },
  ],
  questions: [
    { q: 'Why does it suffice to look at the own letter for the best count?', a: 'A count of another letter was the same at the hut in front, and it was looked at there. Only the own stamp can make a count larger than all before.' },
    { q: 'Can I do one letter after the other?', a: 'Yes. Sort the huts once, then go through them 26 times with one number for each hut. That takes about the same time, but the table shrinks from 26 · n numbers to n.' },
    { q: 'What if a walk is worth the sum of its two most frequent letters?', a: 'Then 26 counts are not enough, because the two best counts at a hut may come from different walks. For each pair of letters a count of its own is needed, 325 in all. The order of the huts stays the same.' },
    { q: 'Would a search from the other side work too?', a: 'Yes, with the best walk that begins at a hut, found by depth-first search. It needs three states for each hut to notice a circle, and a stack of its own, because a walk can be 50,000 huts long.' },
    { q: 'How do I get the walk itself?', a: 'Remember for each hut and letter from which hut the count came. From the best entry go back along these notes, and turn the list round at the end.' },
  ],
  related: ['longest-way-through-arrows', 'fewest-rounds-for-all-tasks', 'is-there-a-circle-of-arrows', 'order-tasks-by-what-they-need'],
}
